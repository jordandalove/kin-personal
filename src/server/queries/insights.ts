import { prisma } from "@/lib/prisma";
import { startOfWeek } from "@/lib/range";
import type { Range } from "@/lib/range";
import { detectBrand } from "@/lib/brand-detect";

const DAY_MS = 24 * 60 * 60 * 1000;

export type CategoryRollup = {
  categoryId: string;
  name: string;
  icon: string | null;
  color: string | null;
  amount: number;
  priorAmount: number;
  /** % change vs prior period; null if prior was 0 (or current is 0 with prior 0). */
  deltaPct: number | null;
  isIncome: boolean;
};

export type MerchantRollup = {
  key: string; // brand slug or normalized merchant
  brand: string | null; // brand slug if detected
  label: string;
  amount: number;
  count: number;
};

export type LargestTransaction = {
  id: string;
  amount: number;
  description: string | null;
  date: Date;
  category: { name: string; icon: string | null; color: string | null };
  brand: string | null;
};

export type TrendBucket = {
  label: string;
  income: number;
  expenses: number;
  start: Date;
};

export type InsightsData = {
  income: number;
  priorIncome: number;
  incomeDeltaPct: number | null;
  expenses: number;
  priorExpenses: number;
  expensesDeltaPct: number | null;
  net: number;
  priorNet: number;
  savingsRate: number | null; // 0..1, null if no income
  priorSavingsRate: number | null;
  trend: TrendBucket[];
  byCategory: CategoryRollup[];
  topMerchants: MerchantRollup[];
  largest: LargestTransaction[];
  txCount: number;
};

function pctChange(curr: number, prior: number): number | null {
  if (prior === 0) return curr === 0 ? null : null; // undefined either way
  return (curr - prior) / prior;
}

function fmtMonth(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
}
function fmtDay(d: Date): string {
  return d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
}
function fmtWeekRange(start: Date): string {
  const end = new Date(start.getTime() + 6 * DAY_MS);
  return `${start.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}–${end.toLocaleDateString("en-US", { day: "numeric", timeZone: "UTC" })}`;
}

/** Build trend buckets sized to the range kind. */
function buildBuckets(range: Range, weekStartDay: number): { start: Date; end: Date; label: string }[] {
  if (range.kind === "year") {
    // 12 monthly buckets in the calendar year of range.start.
    const year = range.start.getUTCFullYear();
    return Array.from({ length: 12 }, (_, m) => {
      const start = new Date(Date.UTC(year, m, 1));
      const end = new Date(Date.UTC(year, m + 1, 1));
      return { start, end, label: fmtMonth(start) };
    });
  }
  if (range.kind === "week") {
    // 7 daily buckets.
    return Array.from({ length: 7 }, (_, d) => {
      const start = new Date(range.start.getTime() + d * DAY_MS);
      const end = new Date(start.getTime() + DAY_MS);
      return { start, end, label: fmtDay(start) };
    });
  }
  // Month: weekly buckets aligned to the user's weekStartDay, clipped to month.
  const buckets: { start: Date; end: Date; label: string }[] = [];
  let cursor = startOfWeek(range.start, weekStartDay);
  // Start cursor at the first weekly boundary >= range.start.
  if (cursor.getTime() < range.start.getTime()) {
    // First (partial) bucket starts at range.start.
    const first = {
      start: range.start,
      end: new Date(cursor.getTime() + 7 * DAY_MS),
      label: fmtWeekRange(range.start),
    };
    if (first.end.getTime() > range.end.getTime()) first.end = range.end;
    buckets.push(first);
    cursor = new Date(cursor.getTime() + 7 * DAY_MS);
  }
  while (cursor.getTime() < range.end.getTime()) {
    const end = new Date(
      Math.min(cursor.getTime() + 7 * DAY_MS, range.end.getTime())
    );
    buckets.push({ start: cursor, end, label: fmtWeekRange(cursor) });
    cursor = new Date(cursor.getTime() + 7 * DAY_MS);
  }
  return buckets;
}

export async function getInsightsData(
  householdId: string,
  range: Range,
  weekStartDay: number = 1
): Promise<InsightsData> {
  const rangeStart = range.start;
  const rangeEnd = range.end;
  const rangeMs = rangeEnd.getTime() - rangeStart.getTime();
  const priorStart = new Date(rangeStart.getTime() - rangeMs);
  const priorEnd = rangeStart;

  const [allTxs, priorTxs, categories] = await Promise.all([
    prisma.transaction.findMany({
      where: { householdId, date: { gte: rangeStart, lt: rangeEnd } },
      include: { category: true },
      orderBy: { date: "asc" },
    }),
    prisma.transaction.findMany({
      where: { householdId, date: { gte: priorStart, lt: priorEnd } },
      select: { categoryId: true, type: true, amount: true },
    }),
    prisma.category.findMany({ where: { householdId } }),
  ]);

  // ---- Totals ----
  let income = 0;
  let expenses = 0;
  for (const t of allTxs) {
    const n = Number(t.amount.toString());
    if (t.type === "INCOME") income += n;
    else expenses += n;
  }
  let priorIncome = 0;
  let priorExpenses = 0;
  for (const t of priorTxs) {
    const n = Number(t.amount.toString());
    if (t.type === "INCOME") priorIncome += n;
    else priorExpenses += n;
  }
  const net = income - expenses;
  const priorNet = priorIncome - priorExpenses;
  const savingsRate = income > 0 ? net / income : null;
  const priorSavingsRate = priorIncome > 0 ? priorNet / priorIncome : null;

  // ---- Trend buckets ----
  const buckets = buildBuckets(range, weekStartDay);
  const trend: TrendBucket[] = buckets.map((b) => ({
    label: b.label,
    income: 0,
    expenses: 0,
    start: b.start,
  }));
  for (const t of allTxs) {
    const ts = t.date.getTime();
    const idx = trend.findIndex(
      (b, i) =>
        ts >= b.start.getTime() &&
        ts < (buckets[i].end.getTime())
    );
    if (idx === -1) continue;
    const n = Number(t.amount.toString());
    if (t.type === "INCOME") trend[idx].income += n;
    else trend[idx].expenses += n;
  }

  // ---- By category (with prior-period delta) ----
  const catMeta = new Map(categories.map((c) => [c.id, c]));
  const currentByCat = new Map<string, number>();
  for (const t of allTxs) {
    if (t.type !== "EXPENSE") continue;
    const n = Number(t.amount.toString());
    currentByCat.set(t.categoryId, (currentByCat.get(t.categoryId) ?? 0) + n);
  }
  const priorByCat = new Map<string, number>();
  for (const t of priorTxs) {
    if (t.type !== "EXPENSE") continue;
    const n = Number(t.amount.toString());
    priorByCat.set(t.categoryId, (priorByCat.get(t.categoryId) ?? 0) + n);
  }
  const catIds = new Set([...currentByCat.keys(), ...priorByCat.keys()]);
  const byCategory: CategoryRollup[] = [];
  for (const id of catIds) {
    const meta = catMeta.get(id);
    if (!meta) continue;
    const amount = currentByCat.get(id) ?? 0;
    const priorAmount = priorByCat.get(id) ?? 0;
    byCategory.push({
      categoryId: id,
      name: meta.name,
      icon: meta.icon,
      color: meta.color,
      amount,
      priorAmount,
      deltaPct: pctChange(amount, priorAmount),
      isIncome: meta.isIncome,
    });
  }
  byCategory.sort((a, b) => b.amount - a.amount);

  // ---- Top merchants (brand detection + merchantName fallback) ----
  type MerchantAcc = {
    brand: string | null;
    label: string;
    amount: number;
    count: number;
  };
  const merchants = new Map<string, MerchantAcc>();
  for (const t of allTxs) {
    if (t.type !== "EXPENSE") continue;
    const brand = detectBrand(t.description) ?? detectBrand(t.merchantName);
    const fallback = (t.merchantName ?? t.description ?? "")
      .trim()
      .toLowerCase();
    const key = brand ?? (fallback || "unknown");
    const label = brand
      ? brand.charAt(0).toUpperCase() + brand.slice(1)
      : t.merchantName ?? t.description ?? "Unknown";
    const acc = merchants.get(key) ?? {
      brand,
      label,
      amount: 0,
      count: 0,
    };
    acc.amount += Number(t.amount.toString());
    acc.count += 1;
    merchants.set(key, acc);
  }
  const topMerchants: MerchantRollup[] = [...merchants.entries()]
    .map(([key, m]) => ({ key, ...m }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);

  // ---- Largest single transactions ----
  const expensesOnly = allTxs.filter((t) => t.type === "EXPENSE");
  const largest: LargestTransaction[] = [...expensesOnly]
    .sort(
      (a, b) =>
        Number(b.amount.toString()) - Number(a.amount.toString())
    )
    .slice(0, 5)
    .map((t) => ({
      id: t.id,
      amount: Number(t.amount.toString()),
      description: t.description,
      date: t.date,
      category: {
        name: t.category.name,
        icon: t.category.icon,
        color: t.category.color,
      },
      brand: detectBrand(t.description) ?? detectBrand(t.merchantName),
    }));

  return {
    income,
    priorIncome,
    incomeDeltaPct: pctChange(income, priorIncome),
    expenses,
    priorExpenses,
    expensesDeltaPct: pctChange(expenses, priorExpenses),
    net,
    priorNet,
    savingsRate,
    priorSavingsRate,
    trend,
    byCategory,
    topMerchants,
    largest,
    txCount: allTxs.length,
  };
}
