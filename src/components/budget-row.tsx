"use client";

import { useActionState } from "react";
import {
  upsertBudgetAction,
  type BudgetActionState,
} from "@/server/actions/budgets";
import { formatCurrency } from "@/lib/money";
import { CategoryIcon } from "@/components/category-icon";

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export type BudgetRowProps = {
  categoryId: string;
  categoryName: string;
  icon: string | null;
  color: string | null;
  budget: number;
  spent: number;
  /** Start-of-period date for this row's budget (first-of-month or week-start). */
  periodStart: Date;
  scope: "MONTHLY" | "WEEKLY";
};

export function BudgetRow(props: BudgetRowProps) {
  const [state, formAction, pending] = useActionState<
    BudgetActionState,
    FormData
  >(upsertBudgetAction, undefined);

  const pct = props.budget > 0 ? (props.spent / props.budget) * 100 : 0;
  const tone =
    props.budget === 0
      ? "muted"
      : pct >= 100
        ? "over"
        : pct >= 80
          ? "warn"
          : "ok";

  const barColor =
    tone === "over"
      ? "bg-terracotta"
      : tone === "warn"
        ? "bg-clay"
        : tone === "ok"
          ? "bg-sage"
          : "bg-foreground/20";

  const remaining = props.budget - props.spent;

  return (
    <li className="rounded-2xl border border-foreground/10 bg-surface/80 p-4 backdrop-blur sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:gap-4">
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-full"
            style={{
              backgroundColor: props.color ? `${props.color}22` : "#f5e6c8",
              color: props.color ?? "#2A1F18",
            }}
          >
            <CategoryIcon name={props.icon} size={18} />
          </span>
          <div>
            <p className="font-display text-lg font-semibold text-foreground">
              {props.categoryName}
            </p>
            <p className="text-xs text-foreground/50">
              {formatCurrency(props.spent)} spent
              {props.budget > 0 && (
                <>
                  {" "}· {formatCurrency(props.budget)} {props.scope === "WEEKLY" ? "weekly" : "monthly"} budget
                </>
              )}
            </p>
          </div>
        </div>

        <form action={formAction} className="flex w-full items-center gap-2 sm:w-auto">
          <input type="hidden" name="categoryId" value={props.categoryId} />
          <input
            type="hidden"
            name="periodStart"
            value={toIsoDate(props.periodStart)}
          />
          <input type="hidden" name="scope" value={props.scope} />
          <div className="relative flex-1 sm:flex-none">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-foreground/50">
              $
            </span>
            <input
              type="number"
              name="amount"
              step="0.01"
              min="0"
              inputMode="decimal"
              defaultValue={props.budget || ""}
              placeholder="0.00"
              className="w-full rounded-xl border border-foreground/15 bg-input/50 py-2 pl-6 pr-3 text-sm outline-none transition focus:border-terracotta focus:bg-surface focus:ring-2 focus:ring-terracotta/20 sm:w-32"
            />
          </div>
          <button
            type="submit"
            disabled={pending}
            className="rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background transition-all hover:bg-foreground/90 active:scale-[0.98] disabled:opacity-50"
          >
            {pending ? "…" : "Save"}
          </button>
        </form>
      </div>

      {props.budget > 0 && (
        <div className="mt-4">
          <div className="h-2 overflow-hidden rounded-full bg-foreground/10">
            <div
              className={`h-full ${barColor} transition-all`}
              style={{ width: `${Math.min(pct, 100)}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-xs text-foreground/60">
            <span>{Math.round(pct)}% used</span>
            <span>
              {remaining >= 0
                ? `${formatCurrency(remaining)} left`
                : `${formatCurrency(-remaining)} over`}
            </span>
          </div>
        </div>
      )}

      {state?.error && (
        <p className="mt-2 text-sm text-terracotta">{state.error}</p>
      )}
    </li>
  );
}
