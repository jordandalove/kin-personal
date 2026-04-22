import { prisma } from "@/lib/prisma";

export type PayCycleKind = "WEEKLY" | "BIWEEKLY" | "SEMIMONTHLY" | "MONTHLY";

export type PayAnalysis = {
  detected: boolean;
  cycleKind: PayCycleKind;
  suggestedWeekStartDay: number; // 0=Sun..6=Sat
  suggestedAnchorDate: Date | null;
  lastPayDate: Date | null;
  sampleSize: number;
  /** Human-readable explanation surfaced in the UI. */
  note: string;
};

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/** Look at the largest, most regular income stream and classify its cadence. */
export async function analyzePayHistory(householdId: string): Promise<PayAnalysis> {
  const since = new Date();
  since.setUTCMonth(since.getUTCMonth() - 6);

  const incomeTxs = await prisma.transaction.findMany({
    where: { householdId, type: "INCOME", date: { gte: since } },
    select: { date: true, amount: true, description: true, categoryId: true },
    orderBy: { date: "asc" },
  });

  if (incomeTxs.length < 2) {
    return {
      detected: false,
      cycleKind: "MONTHLY",
      suggestedWeekStartDay: 1,
      suggestedAnchorDate: null,
      lastPayDate: null,
      sampleSize: incomeTxs.length,
      note: "Not enough income history yet. Add a few paychecks, then try again.",
    };
  }

  // Focus on the most frequent bucket (largest regular stream).
  const bucketCounts = new Map<string, number>();
  for (const tx of incomeTxs) {
    const k = `${tx.categoryId}|${(tx.description ?? "").toLowerCase().trim()}`;
    bucketCounts.set(k, (bucketCounts.get(k) ?? 0) + 1);
  }
  const topBucket = [...bucketCounts.entries()].sort(
    (a, b) => b[1] - a[1]
  )[0][0];
  const bucketTxs = incomeTxs.filter(
    (tx) =>
      `${tx.categoryId}|${(tx.description ?? "").toLowerCase().trim()}` ===
      topBucket
  );

  if (bucketTxs.length < 2) {
    return {
      detected: false,
      cycleKind: "MONTHLY",
      suggestedWeekStartDay: 1,
      suggestedAnchorDate: null,
      lastPayDate: incomeTxs[incomeTxs.length - 1].date,
      sampleSize: bucketTxs.length,
      note: "Need at least two paychecks in one stream to detect a cadence.",
    };
  }

  // Compute diffs in days between consecutive pay dates.
  const diffs: number[] = [];
  for (let i = 1; i < bucketTxs.length; i++) {
    const d = bucketTxs[i].date.getTime() - bucketTxs[i - 1].date.getTime();
    diffs.push(Math.round(d / (1000 * 60 * 60 * 24)));
  }
  const med = median(diffs);
  const lastPayDate = bucketTxs[bucketTxs.length - 1].date;

  let cycleKind: PayCycleKind;
  if (med <= 8) cycleKind = "WEEKLY";
  else if (med <= 17) {
    // Semimonthly (1st/15th ≈ 14–16 day diffs, alternating) vs biweekly (14 days).
    // Semimonthly has uneven diffs (14, 16, 14, 16...); biweekly is consistent ~14.
    const dayOfMonth = new Set(bucketTxs.map((t) => t.date.getUTCDate()));
    cycleKind = dayOfMonth.size <= 3 ? "SEMIMONTHLY" : "BIWEEKLY";
  } else if (med <= 32) cycleKind = "MONTHLY";
  else cycleKind = "MONTHLY";

  // Week-start suggestion = day AFTER the last pay date (so the budget week
  // begins the day after payday).
  const lastPayDow = lastPayDate.getUTCDay(); // 0=Sun..6=Sat
  const suggestedWeekStartDay = (lastPayDow + 1) % 7;

  return {
    detected: true,
    cycleKind,
    suggestedWeekStartDay,
    suggestedAnchorDate: lastPayDate,
    lastPayDate,
    sampleSize: bucketTxs.length,
    note: `Detected from ${bucketTxs.length} paychecks (median ${Math.round(med)} days apart).`,
  };
}
