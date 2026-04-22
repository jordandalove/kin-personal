import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { prevMonth, startOfMonth } from "@/lib/month";
import type { Range } from "@/lib/range";

export type BucketTx = {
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

export type TransactionBuckets = {
  recurring: BucketTx[];
  big: BucketTx[];
  other: BucketTx[];
  all: BucketTx[];
};

const BIG_COUNT = 5;
const OTHER_COUNT = 5;
const RECURRING_COUNT = 8;

/**
 * Split the selected range's transactions into three useful buckets:
 *  - recurring: buckets that appeared in ≥2 of the prior 3 calendar months
 *    (rent, subscriptions, utilities). De-duplicated by bucket so "Netflix"
 *    shows once even if it was entered twice. Recurring detection always
 *    looks back 3 full calendar months regardless of range kind — the
 *    concept is inherently monthly, so weekly/yearly views still use the
 *    same signal.
 *  - big: the largest remaining transactions in the range.
 *  - other: everything else, most recent first.
 * Also returns `all` — the raw list, for the flat view.
 */
export async function getTransactionBuckets(
  householdId: string,
  range: Range
): Promise<TransactionBuckets> {
  const rangeStart = range.start;
  const rangeEnd = range.end;
  // Look back 3 full calendar months from the month that contains the
  // range's start. Keeps "recurring" signal consistent across view kinds.
  const anchorMonthStart = startOfMonth(rangeStart);
  const lookbackStart = prevMonth(prevMonth(prevMonth(anchorMonthStart)));

  const [current, prior] = await Promise.all([
    prisma.transaction.findMany({
      where: { householdId, date: { gte: rangeStart, lt: rangeEnd } },
      include: { category: true },
      orderBy: { date: "desc" },
    }),
    prisma.transaction.findMany({
      where: { householdId, date: { gte: lookbackStart, lt: anchorMonthStart } },
      select: { categoryId: true, description: true, date: true },
    }),
  ]);

  const monthKey = (d: Date) => `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
  const bucketKey = (tx: {
    categoryId: string;
    description: string | null;
  }) => `${tx.categoryId}|${(tx.description ?? "").trim().toLowerCase()}`;

  // For each bucket-key, collect the set of distinct prior months it appears
  // in. A bucket is "recurring" if it appeared in ≥2 of those months.
  const priorMonthsByKey = new Map<string, Set<string>>();
  for (const tx of prior) {
    const k = bucketKey(tx);
    const set = priorMonthsByKey.get(k) ?? new Set<string>();
    set.add(monthKey(tx.date));
    priorMonthsByKey.set(k, set);
  }

  const recurring: BucketTx[] = [];
  const seenRecurring = new Set<string>();
  const rest: BucketTx[] = [];

  for (const tx of current) {
    const k = bucketKey(tx);
    const priorMonthCount = priorMonthsByKey.get(k)?.size ?? 0;
    if (priorMonthCount >= 2 && !seenRecurring.has(k)) {
      recurring.push(tx);
      seenRecurring.add(k);
    } else {
      rest.push(tx);
    }
  }

  const big = [...rest]
    .sort(
      (a, b) =>
        Number(b.amount.toString()) - Number(a.amount.toString())
    )
    .slice(0, BIG_COUNT);

  const bigIds = new Set(big.map((t) => t.id));
  const other = rest.filter((t) => !bigIds.has(t.id)).slice(0, OTHER_COUNT);

  return {
    recurring: recurring.slice(0, RECURRING_COUNT),
    big,
    other,
    all: current,
  };
}
