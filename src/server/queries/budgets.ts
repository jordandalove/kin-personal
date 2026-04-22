import { prisma } from "@/lib/prisma";
import { startOfMonth, prevMonth } from "@/lib/month";
import type { Range } from "@/lib/range";
import { getHouseholdSettings } from "@/lib/user-settings";

export type BudgetRow = {
  categoryId: string;
  categoryName: string;
  icon: string | null;
  color: string | null;
  budget: number; // 0 if not set
  spent: number;
};

export type BudgetsSummary = {
  rows: BudgetRow[];
  totalBudget: number;
  totalSpent: number;
  /** Average monthly income from the past 3 months (baseline reference). */
  avgMonthlyIncome: number;
  /** Income recorded inside the current range. */
  rangeIncome: number;
  /** The avgMonthlyIncome prorated to the current range length (for Weekly comparison). */
  proratedIncome: number;
  /** Pace + projection — only meaningful for the current in-progress range. */
  pace: {
    isCurrentPeriod: boolean;
    totalDays: number;
    elapsedDays: number; // min 1 to avoid div/0
    remainingDays: number;
    dailySpendRate: number; // spent / elapsed
    projectedSpend: number; // extrapolated to end of period
    projectedSavings: number; // proratedIncome - projectedSpend
    savingsTargetForPeriod: number; // monthly target scaled to range
    savingsStatus: "none" | "ahead" | "on-track" | "at-risk" | "over-budget";
  };
};

export async function getBudgetsWithActuals(
  householdId: string,
  range: Range
): Promise<BudgetsSummary> {
  const rangeStart = range.start;
  const rangeEnd = range.end;
  // Budget scope = WEEKLY for week range, MONTHLY otherwise.
  const scope: "WEEKLY" | "MONTHLY" =
    range.kind === "week" ? "WEEKLY" : "MONTHLY";

  // Income baseline = last 3 months prior to the range's anchor month.
  const anchorMonthStart = startOfMonth(rangeStart);
  const incomeLookbackStart = prevMonth(prevMonth(prevMonth(anchorMonthStart)));

  const [categories, budgets, spent, incomeAgg, rangeIncomeAgg, settings] =
    await Promise.all([
      prisma.category.findMany({
        where: { householdId, isIncome: false },
        orderBy: { name: "asc" },
      }),
      prisma.budget.findMany({
        where: { householdId, month: rangeStart, scope },
      }),
      prisma.transaction.groupBy({
        by: ["categoryId"],
        where: {
          householdId,
          type: "EXPENSE",
          date: { gte: rangeStart, lt: rangeEnd },
        },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: {
          householdId,
          type: "INCOME",
          date: { gte: incomeLookbackStart, lt: anchorMonthStart },
        },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: {
          householdId,
          type: "INCOME",
          date: { gte: rangeStart, lt: rangeEnd },
        },
        _sum: { amount: true },
      }),
      getHouseholdSettings(householdId),
    ]);

  const budgetById = new Map(
    budgets.map((b) => [b.categoryId, Number(b.amount.toString())])
  );
  const spentById = new Map(
    spent.map((s) => [s.categoryId, Number(s._sum.amount?.toString() ?? "0")])
  );

  const rows: BudgetRow[] = categories.map((c) => ({
    categoryId: c.id,
    categoryName: c.name,
    icon: c.icon,
    color: c.color,
    budget: budgetById.get(c.id) ?? 0,
    spent: spentById.get(c.id) ?? 0,
  }));

  const totalBudget = rows.reduce((sum, r) => sum + r.budget, 0);
  const totalSpent = rows.reduce((sum, r) => sum + r.spent, 0);
  const avgMonthlyIncome =
    Number(incomeAgg._sum.amount?.toString() ?? "0") / 3;
  const rangeIncome = Number(rangeIncomeAgg._sum.amount?.toString() ?? "0");

  // Prorate monthly income to the range length so Week view compares apples
  // to apples (week budget vs ~1/4 of monthly income).
  const rangeDays = Math.max(
    1,
    Math.round((rangeEnd.getTime() - rangeStart.getTime()) / (24 * 60 * 60 * 1000))
  );
  const AVG_DAYS_PER_MONTH = 30.4375;
  let proratedIncome = avgMonthlyIncome;
  if (range.kind === "week") {
    proratedIncome = avgMonthlyIncome * (rangeDays / AVG_DAYS_PER_MONTH);
  } else if (range.kind === "year") {
    proratedIncome = avgMonthlyIncome * 12;
  }

  // Pace + projection — only meaningful if the range contains "today".
  const DAY_MS = 24 * 60 * 60 * 1000;
  const now = new Date();
  const isCurrentPeriod =
    now.getTime() >= rangeStart.getTime() && now.getTime() < rangeEnd.getTime();
  const totalDays = Math.max(
    1,
    Math.round((rangeEnd.getTime() - rangeStart.getTime()) / DAY_MS)
  );
  // +1 so "first day of the month" counts as 1 elapsed day, not 0.
  const elapsedRaw = isCurrentPeriod
    ? Math.floor((now.getTime() - rangeStart.getTime()) / DAY_MS) + 1
    : totalDays;
  const elapsedDays = Math.max(1, Math.min(elapsedRaw, totalDays));
  const remainingDays = Math.max(0, totalDays - elapsedDays);

  const dailySpendRate = totalSpent / elapsedDays;
  const projectedSpend = isCurrentPeriod
    ? totalSpent + dailySpendRate * remainingDays
    : totalSpent;
  const projectedSavings = proratedIncome - projectedSpend;

  // Scale monthly target to whatever range we're on.
  const monthlyTarget = settings.monthlySavingsTarget ?? 0;
  let savingsTargetForPeriod = monthlyTarget;
  if (range.kind === "week") {
    savingsTargetForPeriod = monthlyTarget * (7 / AVG_DAYS_PER_MONTH);
  } else if (range.kind === "year") {
    savingsTargetForPeriod = monthlyTarget * 12;
  }

  let savingsStatus: BudgetsSummary["pace"]["savingsStatus"] = "none";
  if (monthlyTarget > 0) {
    if (projectedSavings >= savingsTargetForPeriod) savingsStatus = "ahead";
    else if (projectedSavings >= savingsTargetForPeriod * 0.8)
      savingsStatus = "on-track";
    else if (projectedSavings >= 0) savingsStatus = "at-risk";
    else savingsStatus = "over-budget";
  }

  return {
    rows,
    totalBudget,
    totalSpent,
    avgMonthlyIncome,
    rangeIncome,
    proratedIncome,
    pace: {
      isCurrentPeriod,
      totalDays,
      elapsedDays,
      remainingDays,
      dailySpendRate,
      projectedSpend,
      projectedSavings,
      savingsTargetForPeriod,
      savingsStatus,
    },
  };
}
