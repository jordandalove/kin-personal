import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireHousehold } from "@/lib/session";
import { getHouseholdSettings } from "@/lib/user-settings";
import { getThisWeek } from "@/server/queries/this-week";
import { formatCurrency, formatDay } from "@/lib/money";
import { CategoryIcon } from "@/components/category-icon";
import { PushPermissionCard } from "@/components/push-permission-card";

export default async function ThisWeekPage() {
  const { householdId } = await requireHousehold();
  const settings = await getHouseholdSettings(householdId);
  const data = await getThisWeek(householdId, settings.weekStartDay);

  const remainingClass =
    data.totalRemaining < 0
      ? "text-terracotta"
      : data.totalRemaining < data.totalBudget * 0.2
        ? "text-clay"
        : "text-moss";

  const noBudgets = data.categories.length === 0;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PushPermissionCard />

      {/* Big number */}
      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-8 backdrop-blur">
        <p className="text-xs font-semibold uppercase tracking-wider text-foreground/50">
          Left to spend this week
        </p>
        <p
          className={`font-display mt-2 text-6xl font-medium tracking-tight sm:text-7xl ${remainingClass}`}
        >
          {formatCurrency(data.totalRemaining)}
        </p>
        <div className="mt-3 flex flex-wrap gap-4 text-sm text-foreground/60">
          <span>
            <span className="font-semibold text-foreground">
              {formatCurrency(data.totalSpent)}
            </span>{" "}
            spent of{" "}
            <span className="font-semibold text-foreground">
              {formatCurrency(data.totalBudget)}
            </span>
          </span>
          <span className="text-foreground/40">·</span>
          <span>
            <span className="font-semibold text-foreground">
              {data.remainingDays}
            </span>{" "}
            day{data.remainingDays === 1 ? "" : "s"} left
          </span>
        </div>

        {data.totalBudget > 0 && (
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-foreground/10">
            <div
              className={`h-full transition-all ${
                data.totalSpent > data.totalBudget
                  ? "bg-terracotta"
                  : data.totalSpent / data.totalBudget > 0.8
                    ? "bg-clay"
                    : "bg-sage"
              }`}
              style={{
                width: `${Math.min(100, (data.totalSpent / Math.max(1, data.totalBudget)) * 100)}%`,
              }}
            />
          </div>
        )}
      </section>

      {/* Per-category breakdown */}
      {noBudgets ? (
        <section className="rounded-3xl border border-dashed border-foreground/20 bg-surface/40 px-6 py-8 text-center text-sm text-foreground/60">
          No weekly budgets set yet.{" "}
          <Link
            href="/budgets?range=week"
            className="font-semibold text-terracotta hover:underline"
          >
            Set them up
          </Link>{" "}
          to see per-category progress here.
        </section>
      ) : (
        <section>
          <h2 className="font-display mb-4 text-xl font-semibold text-foreground">
            By category
          </h2>
          <ul className="space-y-3">
            {data.categories.map((c) => {
              const pct = c.budget > 0 ? (c.spent / c.budget) * 100 : 0;
              const remaining = c.budget - c.spent;
              const over = remaining < 0;
              const bar =
                pct >= 100
                  ? "bg-terracotta"
                  : pct >= 80
                    ? "bg-clay"
                    : "bg-sage";
              return (
                <li
                  key={c.categoryId}
                  className="rounded-2xl border border-foreground/10 bg-surface/80 p-4 backdrop-blur"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: c.color ? `${c.color}22` : "#f5e6c8",
                        color: c.color ?? "#2A1F18",
                      }}
                    >
                      <CategoryIcon name={c.icon} size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {c.name}
                      </p>
                      <p className="text-xs text-foreground/50">
                        {formatCurrency(c.spent)} of {formatCurrency(c.budget)}
                      </p>
                    </div>
                    <p
                      className={`font-display text-lg font-medium ${
                        over ? "text-terracotta" : "text-foreground"
                      }`}
                    >
                      {over
                        ? `-${formatCurrency(-remaining)}`
                        : formatCurrency(remaining)}
                    </p>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-foreground/10">
                    <div
                      className={`h-full transition-all ${bar}`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          {data.uncategorizedSpend > 0 && (
            <p className="mt-3 rounded-xl border border-dashed border-foreground/15 bg-input/30 px-4 py-3 text-xs text-foreground/60">
              +{formatCurrency(data.uncategorizedSpend)} spent this week in
              categories without a weekly budget (included in the total
              above).
            </p>
          )}
        </section>
      )}

      {/* Recent activity */}
      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-foreground">
            Recent
          </h2>
          <Link
            href="/transactions"
            className="inline-flex items-center gap-1 text-sm font-semibold text-terracotta hover:underline"
          >
            All
            <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
        {data.recentTransactions.length === 0 ? (
          <p className="py-4 text-center text-sm text-foreground/50">
            Nothing logged this week yet.
          </p>
        ) : (
          <ul className="divide-y divide-foreground/10">
            {data.recentTransactions.map((tx) => (
              <li key={tx.id} className="flex items-center gap-3 py-3">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: tx.category.color
                      ? `${tx.category.color}22`
                      : "#f5e6c8",
                    color: tx.category.color ?? "#2A1F18",
                  }}
                >
                  <CategoryIcon name={tx.category.icon} size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {tx.description || tx.category.name}
                  </p>
                  <p className="text-xs text-foreground/50">
                    {tx.category.name} · {formatDay(tx.date)}
                  </p>
                </div>
                <p
                  className={`font-display text-base font-medium ${
                    tx.type === "INCOME" ? "text-moss" : "text-foreground"
                  }`}
                >
                  {tx.type === "INCOME" ? "+" : "−"}
                  {formatCurrency(tx.amount)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
