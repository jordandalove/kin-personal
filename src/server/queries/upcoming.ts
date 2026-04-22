import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { prevMonth, startOfMonth } from "@/lib/month";
import type { Range } from "@/lib/range";

export type UpcomingItem = {
  id: string; // scheduled.id OR synthetic `pred-{bucketKey}`
  kind: "scheduled" | "predicted";
  amount: number;
  type: "INCOME" | "EXPENSE";
  dueDate: Date;
  description: string | null;
  category: {
    id: string;
    name: string;
    icon: string | null;
    color: string | null;
  };
  /** For predictions, raw `amount` Decimal & the inferred description are on
   * the form when "Mark paid" is clicked. */
};

export type UpcomingData = {
  scheduled: UpcomingItem[];
  predicted: UpcomingItem[];
};

const RECURRING_PRIOR_THRESHOLD = 2; // months out of the prior 3

/**
 * Build the upcoming view for a given range:
 *  - scheduled: the user's manually-entered Scheduled rows whose dueDate
 *    falls within the range.
 *  - predicted: recurring buckets from the prior 3 calendar months that
 *    haven't yet appeared within the range. Predicted due date = same
 *    day-of-month as the most recent occurrence. If that day doesn't fall
 *    inside the range window, the prediction is skipped.
 */
export async function getUpcoming(
  householdId: string,
  range: Range
): Promise<UpcomingData> {
  const rangeStart = range.start;
  const rangeEnd = range.end;
  // Recurring history: always look back 3 full calendar months prior to the
  // month that contains the range's start.
  const anchorMonthStart = startOfMonth(rangeStart);
  const lookbackStart = prevMonth(prevMonth(prevMonth(anchorMonthStart)));

  const [scheduledRows, currentTxs, priorTxs, categories] = await Promise.all([
    prisma.scheduled.findMany({
      where: {
        householdId,
        dueDate: { gte: rangeStart, lt: rangeEnd },
      },
      include: { category: true },
      orderBy: { dueDate: "asc" },
    }),
    prisma.transaction.findMany({
      where: { householdId, date: { gte: rangeStart, lt: rangeEnd } },
      select: { categoryId: true, description: true },
    }),
    prisma.transaction.findMany({
      where: { householdId, date: { gte: lookbackStart, lt: anchorMonthStart } },
      select: {
        categoryId: true,
        description: true,
        amount: true,
        date: true,
        type: true,
      },
    }),
    prisma.category.findMany({ where: { householdId } }),
  ]);

  const catById = new Map(categories.map((c) => [c.id, c]));

  const bucketKey = (tx: {
    categoryId: string;
    description: string | null;
  }) => `${tx.categoryId}|${(tx.description ?? "").trim().toLowerCase()}`;
  const monthKey = (d: Date) => `${d.getUTCFullYear()}-${d.getUTCMonth()}`;

  // Bucket index for prior months.
  type BucketStats = {
    months: Set<string>;
    amounts: number[];
    days: number[];
    type: "INCOME" | "EXPENSE";
    categoryId: string;
    description: string | null;
  };
  const priorByKey = new Map<string, BucketStats>();
  for (const tx of priorTxs) {
    const k = bucketKey(tx);
    const stats = priorByKey.get(k) ?? {
      months: new Set<string>(),
      amounts: [],
      days: [],
      type: tx.type,
      categoryId: tx.categoryId,
      description: tx.description,
    };
    stats.months.add(monthKey(tx.date));
    stats.amounts.push(Number(tx.amount.toString()));
    stats.days.push(tx.date.getUTCDate());
    priorByKey.set(k, stats);
  }

  // Range-scoped bucket satisfaction set: a recurring charge "already hit"
  // only if it hit within this range window (so e.g. a week view predicts
  // it if it hasn't happened *this week* yet).
  const satisfiedBuckets = new Set<string>();
  for (const tx of currentTxs) satisfiedBuckets.add(bucketKey(tx));

  const predicted: UpcomingItem[] = [];
  for (const [key, stats] of priorByKey) {
    if (stats.months.size < RECURRING_PRIOR_THRESHOLD) continue;
    if (satisfiedBuckets.has(key)) continue;
    const cat = catById.get(stats.categoryId);
    if (!cat) continue;

    const avgAmount =
      stats.amounts.reduce((a, b) => a + b, 0) / stats.amounts.length;
    // Predicted day = day-of-month of the most recent occurrence. Scan
    // month-by-month across the range; include a prediction for every
    // month whose predicted day falls inside the window.
    const predictedDay = stats.days[stats.days.length - 1];

    for (
      let cursor = anchorMonthStart;
      cursor.getTime() < rangeEnd.getTime();
      cursor = new Date(
        Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1)
      )
    ) {
      const daysInCursorMonth = new Date(
        Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 0)
      ).getUTCDate();
      const dayClamped = Math.min(predictedDay, daysInCursorMonth);
      const dueDate = new Date(
        Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), dayClamped)
      );
      if (
        dueDate.getTime() >= rangeStart.getTime() &&
        dueDate.getTime() < rangeEnd.getTime()
      ) {
        predicted.push({
          id: `pred-${key}-${cursor.getUTCFullYear()}-${cursor.getUTCMonth()}`,
          kind: "predicted",
          amount: Math.round(avgAmount * 100) / 100,
          type: stats.type,
          dueDate,
          description: stats.description,
          category: {
            id: cat.id,
            name: cat.name,
            icon: cat.icon,
            color: cat.color,
          },
        });
      }
    }
  }
  predicted.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());

  const scheduled: UpcomingItem[] = scheduledRows.map((s) => ({
    id: s.id,
    kind: "scheduled",
    amount: Number((s.amount as Prisma.Decimal).toString()),
    type: s.type,
    dueDate: s.dueDate,
    description: s.description,
    category: {
      id: s.category.id,
      name: s.category.name,
      icon: s.category.icon,
      color: s.category.color,
    },
  }));

  return { scheduled, predicted };
}
