import { prisma } from "@/lib/prisma";

const DAY_MS = 24 * 60 * 60 * 1000;

export type WeeklySummaryCategoryLine = {
  categoryId: string;
  name: string;
  color: string | null;
  budget: number;
  spent: number;
  /** budget - spent (positive = under, negative = over). */
  delta: number;
};

export type WeeklySummary = {
  /** Inclusive UTC start of the week being summarized. */
  weekStart: Date;
  /** Exclusive UTC end. */
  weekEnd: Date;
  totalBudget: number;
  totalSpent: number;
  totalIncome: number;
  /** totalBudget - totalSpent. Negative = overspent. */
  surplus: number;
  /** True surplus capped at zero — money actually available to save. */
  saved: number;
  /** Prorated weekly target (monthlySavingsTarget * 12 / 52). Null if no target. */
  weeklySavingsTarget: number | null;
  /** saved / weeklySavingsTarget, 0..1+ . Null if no target. */
  savingsProgress: number | null;
  categories: WeeklySummaryCategoryLine[];
  /** Highest-spend category (regardless of budget). Null if no spend. */
  topSpend: WeeklySummaryCategoryLine | null;
  /** Largest under-budget category (most positive delta with budget>0). */
  bestSaver: WeeklySummaryCategoryLine | null;
  /** Largest over-budget category (most negative delta). Null if none over. */
  biggestOverspend: WeeklySummaryCategoryLine | null;
  countUnder: number;
  countOver: number;
  transactionCount: number;
};

/**
 * Build the just-ended week's recap for a household. Inputs are the bounds
 * already computed by the caller (the cron resolves these from the
 * household's weekStartDay + timezone). Pure read — no side effects.
 */
export async function getWeeklySummary(
  householdId: string,
  weekStart: Date,
  weeklySavingsTarget: number | null
): Promise<WeeklySummary> {
  const weekEnd = new Date(weekStart.getTime() + 7 * DAY_MS);

  const [budgets, expenseAgg, incomeAgg, txCount] = await Promise.all([
    prisma.budget.findMany({
      where: { householdId, scope: "WEEKLY", month: weekStart },
      include: { category: true },
    }),
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        householdId,
        type: "EXPENSE",
        date: { gte: weekStart, lt: weekEnd },
      },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: {
        householdId,
        type: "INCOME",
        date: { gte: weekStart, lt: weekEnd },
      },
      _sum: { amount: true },
    }),
    prisma.transaction.count({
      where: { householdId, date: { gte: weekStart, lt: weekEnd } },
    }),
  ]);

  const spentByCategory = new Map(
    expenseAgg.map((s) => [
      s.categoryId,
      Number(s._sum.amount?.toString() ?? "0"),
    ])
  );

  const categories: WeeklySummaryCategoryLine[] = budgets
    .map((b) => {
      const spent = spentByCategory.get(b.categoryId) ?? 0;
      const budget = Number(b.amount.toString());
      return {
        categoryId: b.categoryId,
        name: b.category.name,
        color: b.category.color,
        budget,
        spent,
        delta: budget - spent,
      };
    })
    .sort((a, b) => b.spent - a.spent);

  const totalBudget = categories.reduce((sum, c) => sum + c.budget, 0);
  const totalSpent = [...spentByCategory.values()].reduce((a, b) => a + b, 0);
  const totalIncome = Number(incomeAgg._sum.amount?.toString() ?? "0");
  const surplus = totalBudget - totalSpent;
  const saved = Math.max(0, surplus);

  const savingsProgress =
    weeklySavingsTarget && weeklySavingsTarget > 0
      ? saved / weeklySavingsTarget
      : null;

  const topSpend = categories.length > 0 && categories[0].spent > 0
    ? categories[0]
    : null;

  const budgeted = categories.filter((c) => c.budget > 0);
  const bestSaver =
    budgeted.length > 0
      ? budgeted.reduce((a, b) => (b.delta > a.delta ? b : a))
      : null;
  const biggestOverspend =
    budgeted.length > 0
      ? budgeted.reduce((a, b) => (b.delta < a.delta ? b : a))
      : null;

  return {
    weekStart,
    weekEnd,
    totalBudget,
    totalSpent,
    totalIncome,
    surplus,
    saved,
    weeklySavingsTarget,
    savingsProgress,
    categories,
    topSpend,
    bestSaver: bestSaver && bestSaver.delta > 0 ? bestSaver : null,
    biggestOverspend:
      biggestOverspend && biggestOverspend.delta < 0 ? biggestOverspend : null,
    countUnder: budgeted.filter((c) => c.delta >= 0).length,
    countOver: budgeted.filter((c) => c.delta < 0).length,
    transactionCount: txCount,
  };
}
