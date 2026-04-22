"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  parseMonth,
  toMonthParam,
  prevMonth,
  nextMonth,
  formatMonthLong,
} from "@/lib/month";

export function MonthSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const current = parseMonth(params.get("month"));

  const go = (d: Date) => {
    const next = new URLSearchParams(params.toString());
    next.set("month", toMonthParam(d));
    router.push(`${pathname}?${next.toString()}`);
  };

  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-foreground/10 bg-surface/80 p-1 backdrop-blur">
      <button
        type="button"
        onClick={() => go(prevMonth(current))}
        className="flex h-8 w-8 items-center justify-center rounded-full text-foreground/60 hover:bg-hover/60 hover:text-foreground"
        aria-label="Previous month"
      >
        ‹
      </button>
      <span className="font-display px-3 text-sm font-semibold text-foreground">
        {formatMonthLong(current)}
      </span>
      <button
        type="button"
        onClick={() => go(nextMonth(current))}
        className="flex h-8 w-8 items-center justify-center rounded-full text-foreground/60 hover:bg-hover/60 hover:text-foreground"
        aria-label="Next month"
      >
        ›
      </button>
    </div>
  );
}
