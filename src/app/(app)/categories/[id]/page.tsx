import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { parseRange } from "@/lib/range";
import { getHouseholdSettings } from "@/lib/user-settings";
import { formatCurrency } from "@/lib/money";
import { getCategoryDetail } from "@/server/queries/category-detail";
import { deleteCategoryAction } from "@/server/actions/categories";
import { CategoryIcon } from "@/components/category-icon";
import { CategoryHistoryChart } from "@/components/category-history-chart";
import { CategoryRulesSection } from "@/components/category-rules-section";
import { TransactionList } from "@/components/transaction-list";
import { RangeSwitcher } from "@/components/range-switcher";

export default async function CategoryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ range?: string; value?: string }>;
}) {
  const { id } = await params;
  const { householdId } = await requireHousehold();
  const [sp, settings] = await Promise.all([
    searchParams,
    getHouseholdSettings(householdId),
  ]);
  const range = parseRange(sp, settings.weekStartDay);

  const [detail, rules] = await Promise.all([
    getCategoryDetail(householdId, id, range.start),
    prisma.transactionRule.findMany({
      where: { householdId, setCategoryId: id },
      orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
      select: {
        id: true,
        matchDescription: true,
        matchMinAmount: true,
        matchMaxAmount: true,
        matchType: true,
        setDescription: true,
        enabled: true,
      },
    }),
  ]);
  if (!detail) notFound();

  const { category, history, currentSpent, currentBudget, transactions } =
    detail;

  const remaining = currentBudget - currentSpent;
  const pct = currentBudget > 0 ? (currentSpent / currentBudget) * 100 : 0;
  const barColor =
    pct >= 100 ? "bg-terracotta" : pct >= 80 ? "bg-clay" : "bg-sage";

  async function boundDelete() {
    "use server";
    await deleteCategoryAction(id);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex items-center justify-between gap-3">
        <Link
          href="/categories"
          aria-label="Back to categories"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-foreground/70 transition-all hover:bg-hover/60 hover:text-foreground active:scale-90"
        >
          <ArrowLeft size={20} />
        </Link>

        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-full"
            style={{
              backgroundColor: category.color
                ? `${category.color}22`
                : "#f5e6c8",
              color: category.color ?? "#2A1F18",
            }}
          >
            <CategoryIcon name={category.icon} size={18} />
          </span>
          <h1 className="font-display truncate text-xl font-medium text-foreground sm:text-2xl">
            {category.name}
          </h1>
        </div>

        <Link
          href={`/categories/${id}/edit`}
          aria-label="Edit category"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-foreground/70 transition-all hover:bg-hover/60 hover:text-foreground active:scale-90"
        >
          <Pencil size={18} />
        </Link>
      </header>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-5 backdrop-blur sm:p-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-foreground">
            6-month history
          </h2>
          {category.isIncome && (
            <span className="rounded-full bg-sage/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-moss">
              Income
            </span>
          )}
        </div>
        <CategoryHistoryChart data={history} accentColor={category.color} />
      </section>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-5 backdrop-blur sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-foreground/50">
              {range.label}
            </p>
            {currentBudget > 0 ? (
              <>
                <p className="font-display mt-1 text-3xl font-medium text-foreground">
                  {formatCurrency(remaining)}
                  <span className="ml-2 text-sm font-normal text-foreground/40">
                    left to spend
                  </span>
                </p>
                <p className="mt-1 text-xs text-foreground/50">
                  {formatCurrency(currentSpent)} of{" "}
                  {formatCurrency(currentBudget)} budget
                </p>
              </>
            ) : (
              <>
                <p className="font-display mt-1 text-3xl font-medium text-foreground">
                  {formatCurrency(currentSpent)}{" "}
                  <span className="text-sm font-normal text-foreground/40">
                    spent
                  </span>
                </p>
                <p className="mt-1 text-xs text-foreground/50">
                  No budget set.{" "}
                  <Link
                    href="/budgets"
                    className="font-semibold text-terracotta hover:underline"
                  >
                    Set one
                  </Link>
                  .
                </p>
              </>
            )}
          </div>
          <RangeSwitcher
            weekStartDay={settings.weekStartDay}
            allowedKinds={["month", "year"]}
          />
        </div>
        {currentBudget > 0 && (
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-foreground/10">
            <div
              className={`h-full transition-all ${barColor}`}
              style={{ width: `${Math.min(pct, 100)}%` }}
            />
          </div>
        )}
      </section>

      <CategoryRulesSection
        categoryId={category.id}
        categoryName={category.name}
        rules={rules}
      />

      <section>
        <h2 className="font-display mb-3 text-lg font-semibold text-foreground">
          Transactions
          <span className="ml-2 text-sm font-normal text-foreground/50">
            {transactions.length}
          </span>
        </h2>
        {transactions.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-foreground/20 bg-surface/40 px-6 py-10 text-center text-sm text-foreground/50">
            No transactions for this category in {range.label}.
          </div>
        ) : (
          <TransactionList transactions={transactions} />
        )}
      </section>

      <section className="flex justify-end">
        <form action={boundDelete}>
          <button
            type="submit"
            disabled={category.transactionCount > 0}
            title={
              category.transactionCount > 0
                ? "Category has transactions — reassign first"
                : "Delete"
            }
            className="rounded-full px-4 py-2 text-sm font-semibold text-foreground/50 transition-all enabled:hover:bg-terracotta/10 enabled:hover:text-terracotta disabled:cursor-not-allowed disabled:opacity-30"
          >
            Delete category
          </button>
        </form>
      </section>
    </div>
  );
}
