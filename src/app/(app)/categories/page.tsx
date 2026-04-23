import Link from "next/link";
import { Plus, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { CategoryIcon } from "@/components/category-icon";
import {
  CategoryGroupManager,
  type CategoryGroupRow,
} from "@/components/category-group-manager";
import { CategoryGroupSelector } from "@/components/category-group-selector";

export default async function CategoriesPage() {
  const { householdId } = await requireHousehold();
  const [categories, groups] = await Promise.all([
    prisma.category.findMany({
      where: { householdId },
      include: { _count: { select: { transactions: true } } },
      orderBy: [{ isIncome: "asc" }, { name: "asc" }],
    }),
    prisma.categoryGroup.findMany({
      where: { householdId },
      include: { _count: { select: { categories: true } } },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);

  const expense = categories.filter((c) => !c.isIncome);
  const income = categories.filter((c) => c.isIncome);

  const groupRows: CategoryGroupRow[] = groups.map((g) => ({
    id: g.id,
    name: g.name,
    color: g.color,
    categoryCount: g._count.categories,
  }));

  const groupOptions = groups.map((g) => ({ id: g.id, name: g.name }));

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-foreground lg:text-4xl">
            Categories
          </h1>
          <p className="mt-1 text-sm text-foreground/60">
            Tap any category for history, budget, and transactions.
          </p>
        </div>
        <Link
          href="/categories/new"
          className="inline-flex items-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-sm font-semibold text-cream shadow-sm transition-all hover:bg-terracotta/90 active:scale-[0.98]"
        >
          <Plus size={16} aria-hidden />
          New
        </Link>
      </header>

      <CategoryGroupManager groups={groupRows} />

      <CategoryList
        title="Expenses"
        rows={expense}
        groupOptions={groupOptions}
      />
      <CategoryList title="Income" rows={income} groupOptions={[]} />
    </div>
  );
}

function CategoryList({
  title,
  rows,
  groupOptions,
}: {
  title: string;
  rows: {
    id: string;
    name: string;
    icon: string | null;
    color: string | null;
    isIncome: boolean;
    groupId: string | null;
    _count: { transactions: number };
  }[];
  groupOptions: { id: string; name: string }[];
}) {
  return (
    <section>
      <h2 className="font-display mb-4 text-xl font-semibold text-foreground">
        {title}
      </h2>
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-foreground/20 bg-surface/40 px-6 py-8 text-center text-sm text-foreground/50">
          No categories yet.
        </p>
      ) : (
        <ul className="divide-y divide-foreground/10 overflow-hidden rounded-3xl border border-foreground/10 bg-surface/80 backdrop-blur">
          {rows.map((c) => (
            <li
              key={c.id}
              className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-hover/40 sm:gap-4 sm:px-5"
            >
              <Link
                href={`/categories/${c.id}`}
                className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4"
              >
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
                    {c._count.transactions} transaction
                    {c._count.transactions === 1 ? "" : "s"}
                  </p>
                </div>
              </Link>
              {!c.isIncome && groupOptions.length > 0 && (
                <CategoryGroupSelector
                  categoryId={c.id}
                  groups={groupOptions}
                  currentGroupId={c.groupId}
                />
              )}
              <Link
                href={`/categories/${c.id}`}
                aria-label={`Open ${c.name}`}
                className="shrink-0 rounded-full p-1 text-foreground/30 transition-colors hover:text-foreground/60"
              >
                <ChevronRight size={18} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
