import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { getHouseholdSettings } from "@/lib/user-settings";
import { getThisWeek, type ThisWeekGroup } from "@/server/queries/this-week";
import { formatCurrency, formatDay } from "@/lib/money";
import { CategoryIcon } from "@/components/category-icon";
import { PushPermissionCard } from "@/components/push-permission-card";
import { DashboardView } from "@/components/dashboard-view";
import { SpendingPie } from "@/components/charts";

export default async function ThisWeekPage() {
  const { householdId, userId } = await requireHousehold();
  const settings = await getHouseholdSettings(householdId);
  const [data, user] = await Promise.all([
    getThisWeek(householdId, settings.weekStartDay, settings.timezone),
    prisma.user.findUnique({
      where: { id: userId },
      select: { showGroupedDashboard: true },
    }),
  ]);
  const grouped = user?.showGroupedDashboard ?? false;

  const remainingClass = remainingTone(data.totalRemaining, data.totalBudget);

  const noBudgets = data.categories.length === 0;
  const hasGroups = data.groups.length > 0;

  const heroView = (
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
        <ProgressBar spent={data.totalSpent} budget={data.totalBudget} />
      )}
    </section>
  );

  const gridView = (
    <section className="grid grid-cols-2 gap-4">
      {data.groups.map((g) => (
        <GroupTile
          key={g.groupId ?? "everythingElse"}
          group={g}
          days={data.remainingDays}
        />
      ))}
    </section>
  );

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PushPermissionCard dismissible hideWhenEnabled />

      <DashboardView
        initialGrouped={grouped}
        hasGroups={hasGroups}
        hero={heroView}
        grid={gridView}
      />

      {/* Spend distribution — donut + ranked list. Every category with
          non-zero spend this week, regardless of whether it has a budget. */}
      {data.spendBreakdown.length > 0 && (
        <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
          <h2 className="font-display mb-4 text-xl font-semibold text-foreground">
            Where it went
          </h2>
          <SpendingPie
            data={data.spendBreakdown}
            centerLabel="Total spent this week"
            centerAmount={data.totalSpent}
          />
          <ul className="mt-6 divide-y divide-foreground/10">
            {data.spendBreakdown.map((s) => {
              const pct = data.totalSpent > 0
                ? (s.amount / data.totalSpent) * 100
                : 0;
              return (
                <li key={s.categoryId} className="flex items-center gap-3 py-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: s.color ? `${s.color}22` : "#f5e6c8",
                      color: s.color ?? "#2A1F18",
                    }}
                  >
                    <CategoryIcon name={s.icon} size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {s.name}
                    </p>
                    <p className="text-xs text-foreground/50">
                      {pct.toFixed(pct < 10 ? 1 : 0)}% of spend
                    </p>
                  </div>
                  <p className="font-display text-base font-medium text-foreground">
                    {formatCurrency(s.amount)}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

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

function remainingTone(remaining: number, budget: number) {
  if (remaining < 0) return "text-terracotta";
  if (budget > 0 && remaining < budget * 0.2) return "text-clay";
  return "text-moss";
}

function ProgressBar({ spent, budget }: { spent: number; budget: number }) {
  const ratio = spent / Math.max(1, budget);
  const tone =
    spent > budget
      ? "bg-terracotta"
      : ratio > 0.8
        ? "bg-clay"
        : "bg-sage";
  return (
    <div className="mt-5 h-2 overflow-hidden rounded-full bg-foreground/10">
      <div
        className={`h-full transition-all ${tone}`}
        style={{ width: `${Math.min(100, ratio * 100)}%` }}
      />
    </div>
  );
}

function GroupTile({ group, days }: { group: ThisWeekGroup; days: number }) {
  const tone = remainingTone(group.remaining, group.budget);
  return (
    <article className="rounded-3xl border border-foreground/10 bg-surface/80 p-4 backdrop-blur">
      <div className="flex items-center gap-2">
        {group.color && (
          <span
            aria-hidden
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: group.color }}
          />
        )}
        <p className="text-xs font-semibold uppercase tracking-wider text-foreground/50">
          {group.name}
        </p>
      </div>
      <p
        className={`font-display mt-2 text-4xl font-medium tracking-tight sm:text-5xl ${tone}`}
      >
        {formatCurrency(group.remaining)}
      </p>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-foreground/60">
        <span>
          <span className="font-semibold text-foreground">
            {formatCurrency(group.spent)}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-foreground">
            {formatCurrency(group.budget)}
          </span>
        </span>
        <span className="text-foreground/40">·</span>
        <span>
          {days} day{days === 1 ? "" : "s"} left
        </span>
      </div>
      {group.budget > 0 && (
        <ProgressBar spent={group.spent} budget={group.budget} />
      )}
      {group.overageAbsorbed !== undefined && group.overageAbsorbed > 0 && (
        <p className="mt-2 text-[11px] leading-snug text-foreground/50">
          Minus {formatCurrency(group.overageAbsorbed)} absorbed from over-budget
          groups.
        </p>
      )}
    </article>
  );
}
