/**
 * Range helpers — a unified window abstraction for week / month / year views.
 * All dates are UTC; `start` is inclusive, `end` is exclusive (matches how
 * month.ts works so Prisma `{ gte: start, lt: end }` filters compose cleanly).
 *
 * URL schema:
 *   ?range=week&value=YYYY-MM-DD   — start-of-week, user's configured weekday
 *   ?range=month&value=YYYY-MM
 *   ?range=year&value=YYYY
 *
 * The week's start day is user-configurable (stored as User.weekStartDay,
 * 0=Sun..6=Sat). Functions that do week math accept a `weekStartDay`
 * parameter; defaults to 1 (Monday) for callers that don't care.
 */

import {
  parseMonth,
  toMonthParam,
  startOfMonth,
  endOfMonth,
  prevMonth,
  nextMonth,
  formatMonthLong,
} from "@/lib/month";

export type RangeKind = "week" | "month" | "year";

export type Range = {
  kind: RangeKind;
  /** Inclusive lower bound (UTC). */
  start: Date;
  /** Exclusive upper bound (UTC). */
  end: Date;
  label: string;
};

type SearchParamsInput = {
  range?: string | string[];
  value?: string | string[];
};

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_WEEK_START = 1; // Monday

function firstString(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v;
}

// ---------- Week ----------

/**
 * Start of the week containing `d`, aligned to `weekStartDay` (0=Sun..6=Sat).
 * Returns UTC midnight at the aligned day.
 */
export function startOfWeek(
  d: Date,
  weekStartDay: number = DEFAULT_WEEK_START
): Date {
  const day = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
  );
  const dow = day.getUTCDay(); // 0=Sun..6=Sat
  const offset = (dow - weekStartDay + 7) % 7;
  return new Date(day.getTime() - offset * DAY_MS);
}

export function endOfWeek(
  d: Date,
  weekStartDay: number = DEFAULT_WEEK_START
): Date {
  return new Date(startOfWeek(d, weekStartDay).getTime() + 7 * DAY_MS);
}

function prevWeek(d: Date, weekStartDay: number): Date {
  return new Date(startOfWeek(d, weekStartDay).getTime() - 7 * DAY_MS);
}

function nextWeek(d: Date, weekStartDay: number): Date {
  return new Date(startOfWeek(d, weekStartDay).getTime() + 7 * DAY_MS);
}

/** Serialize a week's start date to YYYY-MM-DD (no alignment — caller already aligned). */
function toWeekParam(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseWeek(
  input: string | undefined,
  weekStartDay: number
): Date {
  if (input && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [y, m, d] = input.split("-").map(Number);
    const parsed = new Date(Date.UTC(y, m - 1, d));
    if (!Number.isNaN(parsed.getTime()))
      return startOfWeek(parsed, weekStartDay);
  }
  return startOfWeek(new Date(), weekStartDay);
}

function formatWeekLabel(start: Date): string {
  const end = new Date(start.getTime() + 6 * DAY_MS);
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const sameMonth = sameYear && start.getUTCMonth() === end.getUTCMonth();
  const startFmt = start.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  if (sameMonth) {
    const endDay = end.toLocaleDateString("en-US", {
      day: "numeric",
      timeZone: "UTC",
    });
    return `${startFmt}–${endDay}, ${start.getUTCFullYear()}`;
  }
  if (sameYear) {
    const endFmt = end.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    return `${startFmt} – ${endFmt}, ${start.getUTCFullYear()}`;
  }
  const endFmt = end.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  return `${startFmt}, ${start.getUTCFullYear()} – ${endFmt}`;
}

// ---------- Year ----------

export function startOfYear(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
}

export function endOfYear(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear() + 1, 0, 1));
}

function prevYear(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear() - 1, 0, 1));
}

function nextYear(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear() + 1, 0, 1));
}

function toYearParam(d: Date): string {
  return String(d.getUTCFullYear());
}

function parseYear(input: string | undefined): Date {
  if (input && /^\d{4}$/.test(input)) {
    const y = Number(input);
    return new Date(Date.UTC(y, 0, 1));
  }
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
}

// ---------- Range ----------

function buildRange(
  kind: RangeKind,
  anchor: Date,
  weekStartDay: number
): Range {
  if (kind === "week") {
    const start = startOfWeek(anchor, weekStartDay);
    return {
      kind: "week",
      start,
      end: endOfWeek(anchor, weekStartDay),
      label: formatWeekLabel(start),
    };
  }
  if (kind === "year") {
    const start = startOfYear(anchor);
    return {
      kind: "year",
      start,
      end: endOfYear(anchor),
      label: String(start.getUTCFullYear()),
    };
  }
  const start = startOfMonth(anchor);
  return {
    kind: "month",
    start,
    end: endOfMonth(anchor),
    label: formatMonthLong(start),
  };
}

export function parseRange(
  searchParams: SearchParamsInput,
  weekStartDay: number = DEFAULT_WEEK_START
): Range {
  const rangeRaw = firstString(searchParams.range);
  const valueRaw = firstString(searchParams.value);

  const kind: RangeKind =
    rangeRaw === "week" || rangeRaw === "year" ? rangeRaw : "month";

  if (kind === "week")
    return buildRange("week", parseWeek(valueRaw, weekStartDay), weekStartDay);
  if (kind === "year")
    return buildRange("year", parseYear(valueRaw), weekStartDay);
  return buildRange("month", parseMonth(valueRaw), weekStartDay);
}

export function toRangeParams(range: Range): {
  range: RangeKind;
  value: string;
} {
  if (range.kind === "week") {
    return { range: "week", value: toWeekParam(range.start) };
  }
  if (range.kind === "year") {
    return { range: "year", value: toYearParam(range.start) };
  }
  return { range: "month", value: toMonthParam(range.start) };
}

export function prev(
  range: Range,
  weekStartDay: number = DEFAULT_WEEK_START
): Range {
  if (range.kind === "week")
    return buildRange("week", prevWeek(range.start, weekStartDay), weekStartDay);
  if (range.kind === "year")
    return buildRange("year", prevYear(range.start), weekStartDay);
  return buildRange("month", prevMonth(range.start), weekStartDay);
}

export function next(
  range: Range,
  weekStartDay: number = DEFAULT_WEEK_START
): Range {
  if (range.kind === "week")
    return buildRange("week", nextWeek(range.start, weekStartDay), weekStartDay);
  if (range.kind === "year")
    return buildRange("year", nextYear(range.start), weekStartDay);
  return buildRange("month", nextMonth(range.start), weekStartDay);
}

/** Build a range of the given kind anchored to "today". */
export function currentRange(
  kind: RangeKind,
  weekStartDay: number = DEFAULT_WEEK_START
): Range {
  return buildRange(kind, new Date(), weekStartDay);
}

export function formatRangeLabel(range: Range): string {
  return range.label;
}
