"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { startOfMonth, parseMonth, prevMonth } from "@/lib/month";
import { startOfWeek } from "@/lib/range";
import { getUserSettings } from "@/lib/user-settings";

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
  const userId = await requireUserId();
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

  // Normalize period start to the canonical boundary for the scope.
  let month: Date;
  if (scope === "WEEKLY") {
    const settings = await getUserSettings(userId);
    month = startOfWeek(parsed.data.periodStart, settings.weekStartDay);
  } else {
    month = startOfMonth(parsed.data.periodStart);
  }

  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId },
  });
  if (!category) return { error: "Category not found" };

  if (amount === 0) {
    await prisma.budget.deleteMany({
      where: { userId, categoryId, month, scope },
    });
  } else {
    await prisma.budget.upsert({
      where: {
        userId_categoryId_month_scope: {
          userId,
          categoryId,
          month,
          scope,
        },
      },
      create: { userId, categoryId, month, amount, scope },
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

/** Reserve 10% of income for savings — never budget above this fraction. */
const INCOME_BUDGET_CAP = 0.9;

function formatMoney(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

/**
 * Auto-suggest monthly budgets from the past 3 months.
 * Always produces MONTHLY-scope budgets; auto-suggest is only offered
 * for month views.
 */
export async function suggestBudgetsAction(
  _prev: SuggestState,
  formData: FormData
): Promise<SuggestState> {
  const userId = await requireUserId();
  const targetMonth = startOfMonth(parseMonth(String(formData.get("month"))));

  const lookbackStart = prevMonth(prevMonth(prevMonth(targetMonth)));

  const [expenseTxs, incomeAgg] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        userId,
        type: "EXPENSE",
        date: { gte: lookbackStart, lt: targetMonth },
      },
      select: { categoryId: true, amount: true, date: true },
    }),
    prisma.transaction.aggregate({
      where: {
        userId,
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
          userId_categoryId_month_scope: {
            userId,
            categoryId,
            month: targetMonth,
            scope: "MONTHLY",
          },
        },
        create: {
          userId,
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
