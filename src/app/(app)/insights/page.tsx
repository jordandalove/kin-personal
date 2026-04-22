import Link from "next/link";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { requireUserId } from "@/lib/session";
import { parseRange } from "@/lib/range";
import { getUserSettings } from "@/lib/user-settings";
import { formatCurrency, formatDay } from "@/lib/money";
import { getInsightsData } from "@/server/queries/insights";
import { RangeSwitcher } from "@/components/range-switcher";
import { CategoryIcon } from "@/components/category-icon";
import { BrandLogo } from "@/components/brand-logo";
import { InsightsTrendChart } from "@/components/insights-trend-chart";

export default async function InsightsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; value?: string }>;
}) {
  const userId = await requireUserId();
  const [sp, settings] = await Promise.all([
    searchParams,
    getUserSettings(userId),
  ]);
  // Default to year view for insights — trends matter most over time.
  const sanitized = sp.range
    ? sp
    : { range: "year", value: String(new Date().getUTCFullYear()) };
  const range = parseRange(sanitized, settings.weekStartDay);
  const data = await getInsightsData(userId, range, settings.weekStartDay);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-foreground lg:text-4xl">
            Insights
          </h1>
          <p className="mt-1 text-sm text-foreground/60">
            Trends, top categories, and where your money is actually going.
          </p>
        </div>
        <RangeSwitcher weekStartDay={settings.weekStartDay} />
      </header>

      {/* === Trend chart === */}
      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <h2 className="font-display mb-4 text-xl font-semibold text-foreground">
          Income vs. expenses over time
        </h2>
        <InsightsTrendChart data={data.trend} />
      </section>

      {/* === Summary === */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SummaryCard
          title="Income"
          amount={data.income}
          deltaPct={data.incomeDeltaPct}
          tone="sage"
          higherIsBetter
        />
        <SummaryCard
          title="Expenses"
          amount={data.expenses}
          deltaPct={data.expensesDeltaPct}
          tone="terracotta"
          higherIsBetter={false}
        />
        <SummaryCard
          title="Saved"
          amount={data.net}
          deltaPct={
            data.priorNet === 0
              ? null
              : (data.net - data.priorNet) / Math.abs(data.priorNet)
          }
          tone={data.net >= 0 ? "ink" : "terracotta"}
          higherIsBetter
          subtitle={
            data.savingsRate !== null
              ? `${Math.round(data.savingsRate * 100)}% of income`
              : undefined
          }
        />
      </section>

      {/* === Top categories with deltas === */}
      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <h2 className="font-display mb-4 text-xl font-semibold text-foreground">
          Where you spent the most
        </h2>
        {data.byCategory.length === 0 ? (
          <p className="rounded-xl border border-dashed border-foreground/15 bg-input/30 px-4 py-6 text-center text-sm text-foreground/60">
            No expense activity in this range.
          </p>
        ) : (
          <ul className="divide-y divide-foreground/10">
            {data.byCategory.slice(0, 8).map((c) => (
              <li
                key={c.categoryId}
                className="flex items-center gap-3 py-3 sm:gap-4"
              >
                <Link
                  href={`/categories/${c.categoryId}`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all hover:scale-105 active:scale-95"
                  style={{
                    backgroundColor: c.color ? `${c.color}22` : "#f5e6c8",
                    color: c.color ?? "#2A1F18",
                  }}
                  aria-label={c.name}
                >
                  <CategoryIcon name={c.icon} size={18} />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/categories/${c.categoryId}`}
                    className="block truncate text-sm font-semibold text-foreground hover:underline"
                  >
                    {c.name}
                  </Link>
                  <p className="text-xs text-foreground/50">
                    Was {formatCurrency(c.priorAmount)} prior
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-base font-medium text-foreground">
                    {formatCurrency(c.amount)}
                  </p>
                  <DeltaBadge
                    pct={c.deltaPct}
                    higherIsBetter={false}
                    isNew={c.priorAmount === 0 && c.amount > 0}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* === Top merchants === */}
        <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
          <h2 className="font-display mb-4 text-xl font-semibold text-foreground">
            Top merchants
          </h2>
          {data.topMerchants.length === 0 ? (
            <p className="rounded-xl border border-dashed border-foreground/15 bg-input/30 px-4 py-6 text-center text-sm text-foreground/60">
              No merchant data yet.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {data.topMerchants.map((m) => (
                <li
                  key={m.key}
                  className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-hover/40"
                >
                  {m.brand ? (
                    <BrandLogo brand={m.brand} size={36} iconSize={16} />
                  ) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-hover/60 text-sm font-semibold text-foreground/60">
                      {m.label.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {m.label}
                    </p>
                    <p className="text-xs text-foreground/50">
                      {m.count} transaction{m.count === 1 ? "" : "s"}
                    </p>
                  </div>
                  <p className="font-display text-base font-medium text-foreground">
                    {formatCurrency(m.amount)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* === Largest single transactions === */}
        <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
          <h2 className="font-display mb-4 text-xl font-semibold text-foreground">
            Biggest expenses
          </h2>
          {data.largest.length === 0 ? (
            <p className="rounded-xl border border-dashed border-foreground/15 bg-input/30 px-4 py-6 text-center text-sm text-foreground/60">
              No expenses logged in this range.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {data.largest.map((tx) => (
                <li
                  key={tx.id}
                  className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-hover/40"
                >
                  {tx.brand ? (
                    <BrandLogo brand={tx.brand} size={36} iconSize={16} />
                  ) : (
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
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {tx.description || tx.category.name}
                    </p>
                    <p className="text-xs text-foreground/50">
                      {tx.category.name} · {formatDay(tx.date)}
                    </p>
                  </div>
                  <p className="font-display text-base font-medium text-foreground">
                    {formatCurrency(tx.amount)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {data.txCount === 0 && (
        <p className="rounded-3xl border border-dashed border-foreground/20 bg-surface/40 px-8 py-12 text-center text-sm text-foreground/50">
          Nothing to analyze in this range yet. Try a wider window or add some
          transactions.
        </p>
      )}
    </div>
  );
}

function SummaryCard({
  title,
  amount,
  deltaPct,
  tone,
  higherIsBetter,
  subtitle,
}: {
  title: string;
  amount: number;
  deltaPct: number | null;
  tone: "sage" | "terracotta" | "ink";
  higherIsBetter: boolean;
  subtitle?: string;
}) {
  const toneClass =
    tone === "sage"
      ? "text-moss"
      : tone === "terracotta"
        ? "text-terracotta"
        : "text-foreground";

  return (
    <div className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
      <p className="text-xs font-semibold uppercase tracking-wider text-foreground/50">
        {title}
      </p>
      <p className={`font-display mt-2 text-3xl font-medium ${toneClass}`}>
        {formatCurrency(amount)}
      </p>
      <div className="mt-2 flex items-center gap-2">
        <DeltaBadge pct={deltaPct} higherIsBetter={higherIsBetter} />
        {subtitle && (
          <span className="text-xs text-foreground/50">{subtitle}</span>
        )}
      </div>
    </div>
  );
}

function DeltaBadge({
  pct,
  higherIsBetter,
  isNew = false,
}: {
  pct: number | null;
  higherIsBetter: boolean;
  isNew?: boolean;
}) {
  if (isNew) {
    return (
      <span className="rounded-full bg-clay/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-clay">
        New
      </span>
    );
  }
  if (pct === null) {
    return (
      <span className="text-[10px] font-semibold uppercase tracking-wider text-foreground/40">
        — no prior
      </span>
    );
  }
  if (pct === 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold uppercase tracking-wider text-foreground/40">
        <Minus size={10} aria-hidden /> 0%
      </span>
    );
  }

  const isUp = pct > 0;
  const good = higherIsBetter ? isUp : !isUp;
  const cls = good
    ? "text-moss bg-sage/15"
    : "text-terracotta bg-terracotta/15";
  const Icon = isUp ? TrendingUp : TrendingDown;
  const display = `${isUp ? "+" : ""}${Math.round(pct * 100)}%`;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${cls}`}
    >
      <Icon size={10} aria-hidden />
      {display}
    </span>
  );
}
