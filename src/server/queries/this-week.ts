import { prisma } from "@/lib/prisma";
import { startOfWeek } from "@/lib/range";

const DAY_MS = 24 * 60 * 60 * 1000;

export type ThisWeekCategory = {
  categoryId: string;
  name: string;
  icon: string | null;
  color: string | null;
  budget: number;
  spent: number;
};

export type ThisWeekData = {
  weekStart: Date;
  weekEnd: Date;
  elapsedDays: number;
  totalDays: number;
  remainingDays: number;
  totalBudget: number;
  totalSpent: number;
  totalRemaining: number;
  categories: ThisWeekCategory[];
  /** Categories with no weekly budget set but with spending this week. */
  uncategorizedSpend: number;
  recentTransactions: {
    id: string;
    amount: number;
    type: "INCOME" | "EXPENSE";
    date: Date;
    description: string | null;
    enteredByUserId: string | null;
    category: { name: string; icon: string | null; color: string | null };
  }[];
};

/**
 * Resolve the "This Week" snapshot: per-category weekly budgets with spend
 * progress, totals, and the last few transactions. Designed to power a
 * single-screen "what's left this week" view for non-admin users.
 */
export async function getThisWeek(
  householdId: string,
  weekStartDay: number
): Promise<ThisWeekData> {
  const now = new Date();
  const weekStart = startOfWeek(now, weekStartDay);
  const weekEnd = new Date(weekStart.getTime() + 7 * DAY_MS);

  const totalDays = 7;
  const elapsedMs = now.getTime() - weekStart.getTime();
  const elapsedDays = Math.max(
    1,
    Math.min(totalDays, Math.floor(elapsedMs / DAY_MS) + 1)
  );
  const remainingDays = Math.max(0, totalDays - elapsedDays);

  const [budgets, spendAgg, recent] = await Promise.all([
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
    prisma.transaction.findMany({
      where: { householdId, date: { gte: weekStart, lt: weekEnd } },
      include: { category: true },
      orderBy: { date: "desc" },
      take: 5,
    }),
  ]);

  const spentByCategory = new Map(
    spendAgg.map((s) => [
      s.categoryId,
      Number(s._sum.amount?.toString() ?? "0"),
    ])
  );

  const budgetCategoryIds = new Set(budgets.map((b) => b.categoryId));

  const categories: ThisWeekCategory[] = budgets
    .map((b) => ({
      categoryId: b.categoryId,
      name: b.category.name,
      icon: b.category.icon,
      color: b.category.color,
      budget: Number(b.amount.toString()),
      spent: spentByCategory.get(b.categoryId) ?? 0,
    }))
    // Put over-budget first, then closest-to-edge, then healthy.
    .sort((a, b) => {
      const ap = a.budget > 0 ? a.spent / a.budget : 0;
      const bp = b.budget > 0 ? b.spent / b.budget : 0;
      return bp - ap;
    });

  // Total spent this week across all categories, including ones without
  // a budget (those don't show in the per-category list but the big number
  // should reflect reality).
  const totalSpent = [...spentByCategory.values()].reduce((a, b) => a + b, 0);
  const uncategorizedSpend = [...spentByCategory.entries()]
    .filter(([id]) => !budgetCategoryIds.has(id))
    .reduce((sum, [, amount]) => sum + amount, 0);

  const totalBudget = categories.reduce((sum, c) => sum + c.budget, 0);
  const totalRemaining = totalBudget - totalSpent;

  return {
    weekStart,
    weekEnd,
    elapsedDays,
    totalDays,
    remainingDays,
    totalBudget,
    totalSpent,
    totalRemaining,
    categories,
    uncategorizedSpend,
    recentTransactions: recent.map((t) => ({
      id: t.id,
      amount: Number(t.amount.toString()),
      type: t.type,
      date: t.date,
      description: t.description,
      enteredByUserId: t.enteredByUserId,
      category: {
        name: t.category.name,
        icon: t.category.icon,
        color: t.category.color,
      },
    })),
  };
}
