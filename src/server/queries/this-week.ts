import { prisma } from "@/lib/prisma";
import { startOfWeek } from "@/lib/range";
import { localDayOfWeekIn } from "@/lib/timezone";

const DAY_MS = 24 * 60 * 60 * 1000;

export type ThisWeekCategory = {
  categoryId: string;
  name: string;
  icon: string | null;
  color: string | null;
  budget: number;
  spent: number;
  groupId: string | null;
};

export type ThisWeekGroup = {
  /** null id = the synthesized "Everything Else" tile holding category-less budgets. */
  groupId: string | null;
  name: string;
  color: string | null;
  budget: number;
  spent: number;
  /**
   * What's actually left to spend on this tile. For named groups this is
   * simply `budget - spent` (can be negative if overspent). For the
   * "Everything Else" tile this additionally subtracts any overage from
   * other groups, so the number reflects the true spendable surplus for
   * the household — not a per-group promise that ignores overdraw.
   */
  remaining: number;
  /**
   * Only set on the Everything Else tile when it has absorbed overage
   * from other groups. Drives a small explanatory caption in the UI so
   * the user understands why `remaining` is less than `budget - spent`.
   */
  overageAbsorbed?: number;
  categoryCount: number;
};

export type ThisWeekSpendSlice = {
  categoryId: string;
  name: string;
  amount: number;
  color: string | null;
  icon: string | null;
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
  groups: ThisWeekGroup[];
  /** Every category with non-zero expense this week. Drives the pie chart. */
  spendBreakdown: ThisWeekSpendSlice[];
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
  weekStartDay: number,
  timezone: string = "UTC"
): Promise<ThisWeekData> {
  const now = new Date();
  const weekStart = startOfWeek(now, weekStartDay);
  const weekEnd = new Date(weekStart.getTime() + 7 * DAY_MS);

  // Days math is timezone-aware: compute elapsed from the household's local
  // day-of-week so a 6pm Saturday in Pacific (= Sunday UTC) still counts as
  // day 1 of a Saturday-start week. `remainingDays` includes today so the UI
  // reads "1 day left" on the final day, not "0".
  const totalDays = 7;
  const localDow = localDayOfWeekIn(now, timezone);
  const elapsedDays = ((localDow - weekStartDay + 7) % 7) + 1;
  const remainingDays = totalDays - elapsedDays + 1;

  const [budgets, spendAgg, recent, groupsList, allCategories] =
    await Promise.all([
      prisma.budget.findMany({
        where: { householdId, scope: "WEEKLY", month: weekStart },
        include: { category: { include: { group: true } } },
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
      prisma.categoryGroup.findMany({
        where: { householdId },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      }),
      // Needed so the group rollup can include unbudgeted-but-spent
      // categories (otherwise their spend disappears from group tiles).
      // Also drives the spend-breakdown pie chart — needs name + color
      // for slices regardless of whether the category has a budget.
      prisma.category.findMany({
        where: { householdId },
        select: { id: true, name: true, color: true, icon: true, groupId: true },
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
      groupId: b.category.groupId,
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

  // Roll category-level budget+spend up to the group level. Categories with
  // no group land in a synthetic "Everything Else" tile (groupId: null) so the
  // grouped dashboard view never silently drops a budget.
  //
  // Important: we walk every Category (not just the budgeted ones) so that an
  // unbudgeted category with spend this week still contributes its spend to
  // the right tile. Otherwise e.g. a "Shopping" category with no weekly
  // budget would have its spend invisible in the grouped view, even though
  // it shows up in the totals.
  const groupAccum = new Map<
    string | null,
    { budget: number; spent: number; categoryCount: number }
  >();
  const budgetByCategory = new Map(
    categories.map((c) => [c.categoryId, c])
  );
  for (const cat of allCategories) {
    const budgeted = budgetByCategory.get(cat.id);
    const budget = budgeted?.budget ?? 0;
    const spent = budgeted?.spent ?? spentByCategory.get(cat.id) ?? 0;
    // Skip categories that have neither a budget nor any spend this week —
    // they shouldn't pad the categoryCount on a tile.
    if (budget === 0 && spent === 0) continue;
    const key = cat.groupId;
    const cur = groupAccum.get(key) ?? {
      budget: 0,
      spent: 0,
      categoryCount: 0,
    };
    cur.budget += budget;
    cur.spent += spent;
    cur.categoryCount += 1;
    groupAccum.set(key, cur);
  }
  // Raw per-group aggregates — before any "Everything Else absorbs overage"
  // adjustments. Needed twice: once to sum overage, once to emit tiles.
  type RawGroup = {
    groupId: string | null;
    name: string;
    color: string | null;
    budget: number;
    spent: number;
    categoryCount: number;
  };
  const rawGroups: RawGroup[] = [
    ...groupsList.map((g) => {
      const agg = groupAccum.get(g.id) ?? {
        budget: 0,
        spent: 0,
        categoryCount: 0,
      };
      return {
        groupId: g.id,
        name: g.name,
        color: g.color,
        budget: agg.budget,
        spent: agg.spent,
        categoryCount: agg.categoryCount,
      };
    }),
    ...(groupAccum.has(null)
      ? [
          {
            groupId: null,
            name: "Everything Else",
            color: null,
            budget: groupAccum.get(null)!.budget,
            spent: groupAccum.get(null)!.spent,
            categoryCount: groupAccum.get(null)!.categoryCount,
          } as RawGroup,
        ]
      : []),
  ].filter((g) => g.categoryCount > 0);

  // If any named (non-EE) group is overspent, that overage effectively came
  // out of the household's "other" money — so pull it off the Everything
  // Else tile's remaining. This keeps the EE tile honest: the number it
  // shows is what the user can actually still spend without making things
  // worse, rather than a per-group promise that ignores overdraw elsewhere.
  const overageFromNamedGroups = rawGroups.reduce(
    (sum, g) =>
      g.groupId !== null ? sum + Math.max(0, g.spent - g.budget) : sum,
    0
  );

  const groups: ThisWeekGroup[] = rawGroups.map((g) => {
    const baseRemaining = g.budget - g.spent;
    if (g.groupId === null && overageFromNamedGroups > 0) {
      return {
        ...g,
        remaining: baseRemaining - overageFromNamedGroups,
        overageAbsorbed: overageFromNamedGroups,
      };
    }
    return { ...g, remaining: baseRemaining };
  });

  // Spend breakdown for the pie chart: every category with non-zero expense
  // this week, biggest first. Independent of budget so unbudgeted spending
  // (e.g. one-off Shopping charges) still gets a slice.
  const spendBreakdown: ThisWeekSpendSlice[] = allCategories
    .map((c) => ({
      categoryId: c.id,
      name: c.name,
      amount: spentByCategory.get(c.id) ?? 0,
      color: c.color,
      icon: c.icon,
    }))
    .filter((s) => s.amount > 0)
    .sort((a, b) => b.amount - a.amount);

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
    groups,
    spendBreakdown,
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
