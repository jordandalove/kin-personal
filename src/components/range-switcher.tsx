"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  parseRange,
  toRangeParams,
  prev,
  next,
  currentRange,
  formatRangeLabel,
  type RangeKind,
  type Range,
} from "@/lib/range";

const KINDS: { key: RangeKind; label: string }[] = [
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
];

export function RangeSwitcher({
  weekStartDay = 1,
  allowedKinds,
  showNav = true,
}: {
  weekStartDay?: number;
  allowedKinds?: RangeKind[];
  /** Hide the prev/label/next bar. The kind tabs always show. */
  showNav?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const visibleKinds = allowedKinds
    ? KINDS.filter((k) => allowedKinds.includes(k.key))
    : KINDS;

  const current = parseRange(
    {
      range: params.get("range") ?? undefined,
      value: params.get("value") ?? undefined,
    },
    weekStartDay
  );

  const pushRange = (r: Range) => {
    const nextParams = new URLSearchParams(params.toString());
    const { range, value } = toRangeParams(r);
    nextParams.set("range", range);
    nextParams.set("value", value);
    router.push(`${pathname}?${nextParams.toString()}`);
  };

  const setKind = (kind: RangeKind) => {
    if (kind === current.kind) return;
    pushRange(currentRange(kind, weekStartDay));
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        role="tablist"
        aria-label="Range kind"
        className="inline-flex items-center gap-1 rounded-full border border-foreground/10 bg-surface/80 p-1 backdrop-blur"
      >
        {visibleKinds.map((k) => {
          const active = current.kind === k.key;
          return (
            <button
              key={k.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setKind(k.key)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-all active:scale-95 ${
                active
                  ? "bg-foreground text-background"
                  : "text-foreground/60 hover:text-foreground"
              }`}
            >
              {k.label}
            </button>
          );
        })}
      </div>

      {showNav && (
        <div className="inline-flex items-center gap-1 rounded-full border border-foreground/10 bg-surface/80 p-1 backdrop-blur">
          <button
            type="button"
            onClick={() => pushRange(prev(current, weekStartDay))}
            className="flex h-8 w-8 items-center justify-center rounded-full text-foreground/60 transition-all hover:bg-hover/60 hover:text-foreground active:scale-90"
            aria-label={`Previous ${current.kind}`}
          >
            ‹
          </button>
          <span className="font-display whitespace-nowrap px-2 text-xs font-semibold text-foreground sm:px-3 sm:text-sm">
            {formatRangeLabel(current)}
          </span>
          <button
            type="button"
            onClick={() => pushRange(next(current, weekStartDay))}
            className="flex h-8 w-8 items-center justify-center rounded-full text-foreground/60 transition-all hover:bg-hover/60 hover:text-foreground active:scale-90"
            aria-label={`Next ${current.kind}`}
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}
