import Link from "next/link";
import { redirect } from "next/navigation";
import { requireHousehold } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { parseRange } from "@/lib/range";
import { getHouseholdSettings } from "@/lib/user-settings";
import { formatCurrency, formatDay } from "@/lib/money";
import { getDashboardData } from "@/server/queries/dashboard";
import { RangeSwitcher } from "@/components/range-switcher";
import { SpendingPie, IncomeVsExpense } from "@/components/charts";
import { CategoryIcon } from "@/components/category-icon";
import { CategoryRing } from "@/components/category-ring";
import { BrandLogo } from "@/components/brand-logo";
import { detectBrand } from "@/lib/brand-detect";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; value?: string }>;
}) {
  const { householdId, userId } = await requireHousehold();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { showFullApp: true },
  });
  if (user?.showFullApp === false) redirect("/this-week");
  const [sp, settings] = await Promise.all([searchParams, getHouseholdSettings(householdId)]);
  const range = parseRange(sp, settings.weekStartDay);
  const data = await getDashboardData(
    householdId,
    range,
    settings.weekStartDay
  );

  const slices = data.byCategory.map((c) => ({
    name: c.name,
    amount: c.amount,
    color: c.color,
  }));

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight lg:text-4xl text-foreground">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-foreground/60">
            How things are going.
          </p>
        </div>
        <RangeSwitcher weekStartDay={settings.weekStartDay} showNav={false} />
      </header>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard title="Income" value={data.income} tone="sage" />
        <StatCard title="Expenses" value={data.expenses} tone="terracotta" />
        <StatCard title="Remaining" value={data.remaining} tone="ink" />
      </section>

      {data.progress.length > 0 && (
        <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-foreground">
              Budget progress
            </h2>
            <Link
              href="/budgets"
              className="text-sm font-semibold text-terracotta hover:underline"
            >
              Manage →
            </Link>
          </div>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {data.progress.map((p) => (
              <li key={p.categoryId}>
                <CategoryRing data={p} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Spending by category">
          <SpendingPie data={slices} />
          {data.byCategory.length > 0 && (
            <ul className="mt-4 space-y-1.5">
              {data.byCategory.slice(0, 5).map((c) => (
                <li
                  key={c.categoryId}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="flex items-center gap-2 text-foreground/80">
                    <span
                      aria-hidden
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ background: c.color ?? "#2A1F18" }}
                    />
                    <CategoryIcon
                      name={c.icon}
                      size={15}
                      className="text-foreground/60"
                    />
                    {c.name}
                  </span>
                  <span className="font-semibold text-foreground">
                    {formatCurrency(c.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>

        <ChartCard title="Income vs. expenses">
          <IncomeVsExpense income={data.income} expenses={data.expenses} />
        </ChartCard>
      </section>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-foreground">
            Recent activity
          </h2>
          <Link
            href="/transactions"
            className="text-sm font-semibold text-terracotta hover:underline"
          >
            View all →
          </Link>
        </div>
        {data.recent.length === 0 ? (
          <p className="py-6 text-center text-sm text-foreground/50">
            Nothing here yet.
          </p>
        ) : (
          <ul className="divide-y divide-foreground/10">
            {data.recent.map((tx) => {
              const brand = detectBrand(tx.description);
              return (
              <li key={tx.id} className="flex items-center gap-4 py-3">
                {brand ? (
                  <BrandLogo brand={brand} size={36} iconSize={16} />
                ) : (
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-full"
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
                <p
                  className={`font-display text-base font-medium ${
                    tx.type === "INCOME" ? "text-moss" : "text-foreground"
                  }`}
                >
                  {tx.type === "INCOME" ? "+" : "−"}
                  {formatCurrency(tx.amount)}
                </p>
              </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatCard({
  title,
  value,
  tone,
}: {
  title: string;
  value: number;
  tone: "sage" | "terracotta" | "ink";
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
        {formatCurrency(value)}
      </p>
    </div>
  );
}

function ChartCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
      <h2 className="font-display mb-4 text-xl font-semibold text-foreground">
        {title}
      </h2>
      {children}
    </div>
  );
}
