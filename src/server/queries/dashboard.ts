import { prisma } from "@/lib/prisma";
import { startOfMonth } from "@/lib/month";
import { startOfWeek } from "@/lib/range";
import type { Range } from "@/lib/range";

export type CategoryTotal = {
  categoryId: string;
  name: string;
  icon: string | null;
  color: string | null;
  amount: number;
};

export type CategoryBudgetProgress = {
  categoryId: string;
  name: string;
  icon: string | null;
  color: string | null;
  budget: number;
  spent: number;
};

export type DashboardData = {
  income: number;
  expenses: number;
  remaining: number;
  byCategory: CategoryTotal[];
  /** Categories that have a budget set for this period — with spent. */
  progress: CategoryBudgetProgress[];
  recent: {
    id: string;
    amount: number;
    type: "INCOME" | "EXPENSE";
    date: Date;
    description: string | null;
    category: { name: string; icon: string | null; color: string | null };
  }[];
};

export async function getDashboardData(
  householdId: string,
  range: Range,
  weekStartDay: number = 1
): Promise<DashboardData> {
  const gte = range.start;
  const lt = range.end;

  // Rings only make sense for week/month ranges (since budgets are weekly or
  // monthly). For yearly range we skip the budget fetch — no rings.
  const budgetScope: "WEEKLY" | "MONTHLY" | null =
    range.kind === "week"
      ? "WEEKLY"
      : range.kind === "month"
        ? "MONTHLY"
        : null;
  const budgetPeriodStart = budgetScope
    ? range.kind === "week"
      ? startOfWeek(range.start, weekStartDay)
      : startOfMonth(range.start)
    : null;

  const [income, expenses, byCategoryRaw, recent, budgets] = await Promise.all(
    [
      prisma.transaction.aggregate({
        where: { householdId, type: "INCOME", date: { gte, lt } },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: { householdId, type: "EXPENSE", date: { gte, lt } },
        _sum: { amount: true },
      }),
      prisma.transaction.groupBy({
        by: ["categoryId"],
        where: { householdId, type: "EXPENSE", date: { gte, lt } },
        _sum: { amount: true },
      }),
      prisma.transaction.findMany({
        where: { householdId, date: { gte, lt } },
        include: { category: true },
        orderBy: { date: "desc" },
        take: 5,
      }),
      budgetScope && budgetPeriodStart
        ? prisma.budget.findMany({
            where: { householdId, month: budgetPeriodStart, scope: budgetScope },
            include: { category: true },
          })
        : Promise.resolve(
            [] as Awaited<
              ReturnType<
                typeof prisma.budget.findMany<{
                  include: { category: true };
                }>
              >
            >
          ),
    ]
  );

  const categoryIds = byCategoryRaw.map((r) => r.categoryId);
  const categoryMeta = categoryIds.length
    ? await prisma.category.findMany({
        where: { id: { in: categoryIds } },
        select: { id: true, name: true, icon: true, color: true },
      })
    : [];
  const metaById = new Map(categoryMeta.map((c) => [c.id, c]));

  const spentByCategory = new Map(
    byCategoryRaw.map((r) => [
      r.categoryId,
      Number(r._sum.amount?.toString() ?? "0"),
    ])
  );

  const byCategory: CategoryTotal[] = byCategoryRaw
    .map((r) => {
      const m = metaById.get(r.categoryId);
      return {
        categoryId: r.categoryId,
        name: m?.name ?? "Unknown",
        icon: m?.icon ?? null,
        color: m?.color ?? null,
        amount: Number(r._sum.amount?.toString() ?? "0"),
      };
    })
    .sort((a, b) => b.amount - a.amount);

  const progress: CategoryBudgetProgress[] = budgets
    .map((b) => ({
      categoryId: b.categoryId,
      name: b.category.name,
      icon: b.category.icon,
      color: b.category.color,
      budget: Number(b.amount.toString()),
      spent: spentByCategory.get(b.categoryId) ?? 0,
    }))
    .sort((a, b) => {
      // Put over-budget first (most attention-worthy), then closest-to-edge.
      const ap = a.budget > 0 ? a.spent / a.budget : 0;
      const bp = b.budget > 0 ? b.spent / b.budget : 0;
      return bp - ap;
    });

  const incomeNum = Number(income._sum.amount?.toString() ?? "0");
  const expensesNum = Number(expenses._sum.amount?.toString() ?? "0");

  return {
    income: incomeNum,
    expenses: expensesNum,
    remaining: incomeNum - expensesNum,
    byCategory,
    progress,
    recent: recent.map((t) => ({
      id: t.id,
      amount: Number(t.amount.toString()),
      type: t.type,
      date: t.date,
      description: t.description,
      category: {
        name: t.category.name,
        icon: t.category.icon,
        color: t.category.color,
      },
    })),
  };
}
