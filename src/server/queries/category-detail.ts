import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { startOfMonth, endOfMonth } from "@/lib/month";

export type CategoryHistoryPoint = {
  label: string; // e.g., "Apr 26"
  amount: number;
  isCurrent: boolean;
};

export type CategoryDetailTransaction = {
  id: string;
  amount: Prisma.Decimal;
  type: "INCOME" | "EXPENSE";
  date: Date;
  description: string | null;
  category: {
    id: string;
    name: string;
    icon: string | null;
    color: string | null;
  };
};

export type CategoryDetail = {
  category: {
    id: string;
    name: string;
    icon: string | null;
    color: string | null;
    isIncome: boolean;
    transactionCount: number;
  };
  history: CategoryHistoryPoint[];
  currentSpent: number;
  currentBudget: number; // 0 if not set for this month
  transactions: CategoryDetailTransaction[];
};

const HISTORY_MONTHS = 6;

export async function getCategoryDetail(
  householdId: string,
  categoryId: string,
  month: Date
): Promise<CategoryDetail | null> {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, householdId },
    include: { _count: { select: { transactions: true } } },
  });
  if (!category) return null;

  const monthStart = startOfMonth(month);
  const monthEnd = endOfMonth(month);

  const historyStart = new Date(
    Date.UTC(
      monthStart.getUTCFullYear(),
      monthStart.getUTCMonth() - (HISTORY_MONTHS - 1),
      1
    )
  );

  const [txs, budget] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        householdId,
        categoryId,
        date: { gte: historyStart, lt: monthEnd },
      },
      orderBy: { date: "desc" },
    }),
    prisma.budget.findFirst({
      where: {
        householdId,
        categoryId,
        month: monthStart,
        scope: "MONTHLY",
      },
    }),
  ]);

  // Bucket transactions by calendar month.
  const byMonth = new Map<string, number>();
  for (const tx of txs) {
    const k = `${tx.date.getUTCFullYear()}-${tx.date.getUTCMonth()}`;
    byMonth.set(k, (byMonth.get(k) ?? 0) + Number(tx.amount.toString()));
  }

  const history: CategoryHistoryPoint[] = [];
  for (let i = HISTORY_MONTHS - 1; i >= 0; i--) {
    const d = new Date(
      Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() - i, 1)
    );
    const k = `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
    history.push({
      label: d.toLocaleDateString("en-US", {
        month: "short",
        year: "2-digit",
        timeZone: "UTC",
      }),
      amount: byMonth.get(k) ?? 0,
      isCurrent: i === 0,
    });
  }

  const currentKey = `${monthStart.getUTCFullYear()}-${monthStart.getUTCMonth()}`;
  const currentSpent = byMonth.get(currentKey) ?? 0;

  const categoryRef = {
    id: category.id,
    name: category.name,
    icon: category.icon,
    color: category.color,
  };
  const transactions: CategoryDetailTransaction[] = txs
    .filter((t) => t.date >= monthStart && t.date < monthEnd)
    .map((t) => ({
      id: t.id,
      amount: t.amount,
      type: t.type,
      date: t.date,
      description: t.description,
      category: categoryRef,
    }));

  return {
    category: {
      id: category.id,
      name: category.name,
      icon: category.icon,
      color: category.color,
      isIncome: category.isIncome,
      transactionCount: category._count.transactions,
    },
    history,
    currentSpent,
    currentBudget: budget ? Number(budget.amount.toString()) : 0,
    transactions,
  };
}
