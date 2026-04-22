"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { startOfMonth, parseMonth, prevMonth } from "@/lib/month";
import { startOfWeek } from "@/lib/range";
import { getHouseholdSettings } from "@/lib/user-settings";

const DAY_MS = 24 * 60 * 60 * 1000;

const upsertSchema = z.object({
  categoryId: z.string().min(1),
  periodStart: z.coerce.date(),
  amount: z.coerce.number().min(0, "Amount cannot be negative"),
  scope: z.enum(["MONTHLY", "WEEKLY"]),
});

export type BudgetActionState = { error?: string } | undefined;

export async function upsertBudgetAction(
  _prev: BudgetActionState,
  formData: FormData
): Promise<BudgetActionState> {
  const { householdId } = await requireHousehold();
  const parsed = upsertSchema.safeParse({
    categoryId: formData.get("categoryId"),
    periodStart: formData.get("periodStart"),
    amount: formData.get("amount"),
    scope: formData.get("scope"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { categoryId, amount, scope } = parsed.data;

  let month: Date;
  if (scope === "WEEKLY") {
    const settings = await getHouseholdSettings(householdId);
    month = startOfWeek(parsed.data.periodStart, settings.weekStartDay);
  } else {
    month = startOfMonth(parsed.data.periodStart);
  }

  const category = await prisma.category.findFirst({
    where: { id: categoryId, householdId },
  });
  if (!category) return { error: "Category not found" };

  if (amount === 0) {
    await prisma.budget.deleteMany({
      where: { householdId, categoryId, month, scope },
    });
  } else {
    await prisma.budget.upsert({
      where: {
        householdId_categoryId_month_scope: {
          householdId,
          categoryId,
          month,
          scope,
        },
      },
      create: { householdId, categoryId, month, amount, scope },
      update: { amount },
    });
  }

  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  return undefined;
}

export type SuggestState =
  | { error?: string; applied?: number; message?: string }
  | undefined;

const INCOME_BUDGET_CAP = 0.9;

function formatMoney(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

export async function suggestBudgetsAction(
  _prev: SuggestState,
  formData: FormData
): Promise<SuggestState> {
  const { householdId } = await requireHousehold();
  const targetMonth = startOfMonth(parseMonth(String(formData.get("month"))));

  const lookbackStart = prevMonth(prevMonth(prevMonth(targetMonth)));

  const [expenseTxs, incomeAgg] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        householdId,
        type: "EXPENSE",
        date: { gte: lookbackStart, lt: targetMonth },
      },
      select: { categoryId: true, amount: true, date: true },
    }),
    prisma.transaction.aggregate({
      where: {
        householdId,
        type: "INCOME",
        date: { gte: lookbackStart, lt: targetMonth },
      },
      _sum: { amount: true },
    }),
  ]);

  if (expenseTxs.length === 0) {
    return {
      error:
        "Not enough history yet. Add some transactions in prior months first.",
    };
  }

  const totalIncome = Number(incomeAgg._sum.amount?.toString() ?? "0");
  const avgMonthlyIncome = totalIncome / 3;

  const perCategory = new Map<string, number>();
  const activeMonths = new Map<string, Set<string>>();
  for (const tx of expenseTxs) {
    const monthKey = `${tx.date.getUTCFullYear()}-${tx.date.getUTCMonth()}`;
    activeMonths.set(
      tx.categoryId,
      (activeMonths.get(tx.categoryId) ?? new Set()).add(monthKey)
    );
    perCategory.set(
      tx.categoryId,
      (perCategory.get(tx.categoryId) ?? 0) + Number(tx.amount.toString())
    );
  }
  let rawTotal = 0;
  for (const [catId, total] of perCategory) {
    const months = activeMonths.get(catId)?.size ?? 1;
    const avg = total / months;
    perCategory.set(catId, avg);
    rawTotal += avg;
  }

  let scale = 1;
  let cappedByIncome = false;
  const cap = avgMonthlyIncome * INCOME_BUDGET_CAP;
  if (avgMonthlyIncome > 0 && rawTotal > cap) {
    scale = cap / rawTotal;
    cappedByIncome = true;
  }

  const ops = [];
  for (const [categoryId, rawAvg] of perCategory) {
    const scaled = rawAvg * scale;
    const rounded = Math.max(5, Math.round(scaled / 5) * 5);
    ops.push(
      prisma.budget.upsert({
        where: {
          householdId_categoryId_month_scope: {
            householdId,
            categoryId,
            month: targetMonth,
            scope: "MONTHLY",
          },
        },
        create: {
          householdId,
          categoryId,
          month: targetMonth,
          amount: rounded,
          scope: "MONTHLY",
        },
        update: { amount: rounded },
      })
    );
  }

  await prisma.$transaction(ops);

  revalidatePath("/budgets");
  revalidatePath("/dashboard");

  const baseMsg = `Set budgets for ${ops.length} categor${ops.length === 1 ? "y" : "ies"} based on the past 3 months.`;
  let detail = "";
  if (cappedByIncome) {
    detail = ` Scaled to ${Math.round(INCOME_BUDGET_CAP * 100)}% of your average income (${formatMoney(avgMonthlyIncome)}/mo) to leave room for savings.`;
  } else if (avgMonthlyIncome === 0) {
    detail = " No income recorded yet — budgets reflect spending only.";
  } else {
    detail = ` You're spending ${formatMoney(rawTotal)}/mo out of ${formatMoney(avgMonthlyIncome)} income — plenty of room.`;
  }

  return { applied: ops.length, message: baseMsg + detail };
}

export type CopyWeekState =
  | { error?: string; copied?: number; message?: string }
  | undefined;

/**
 * Copy last week's WEEKLY budgets into the target week. Skips categories
 * that already have a budget for the target week, so it's safe to run
 * mid-week after you've started tweaking amounts.
 */
export async function copyPreviousWeekBudgetsAction(
  _prev: CopyWeekState,
  formData: FormData
): Promise<CopyWeekState> {
  const { householdId } = await requireHousehold();
  const target = new Date(String(formData.get("weekStart")));
  if (isNaN(target.getTime())) return { error: "Invalid week" };

  const previousWeekStart = new Date(target.getTime() - 7 * DAY_MS);

  const [prevBudgets, currentBudgets] = await Promise.all([
    prisma.budget.findMany({
      where: { householdId, scope: "WEEKLY", month: previousWeekStart },
    }),
    prisma.budget.findMany({
      where: { householdId, scope: "WEEKLY", month: target },
      select: { categoryId: true },
    }),
  ]);

  if (prevBudgets.length === 0) {
    return {
      error:
        "No weekly budgets set for last week. Set some amounts for this week first, then copy-forward next week.",
    };
  }

  const alreadySet = new Set(currentBudgets.map((b) => b.categoryId));
  const ops = prevBudgets
    .filter((b) => !alreadySet.has(b.categoryId))
    .map((b) =>
      prisma.budget.create({
        data: {
          householdId,
          categoryId: b.categoryId,
          amount: b.amount,
          month: target,
          scope: "WEEKLY",
        },
      })
    );

  if (ops.length === 0) {
    return {
      copied: 0,
      message: "Already up to date — every category from last week is already set.",
    };
  }

  await prisma.$transaction(ops);

  revalidatePath("/budgets");
  revalidatePath("/dashboard");

  return {
    copied: ops.length,
    message: `Copied ${ops.length} budget${ops.length === 1 ? "" : "s"} from last week.`,
  };
}
