import Link from "next/link";
import { deleteTransactionAction } from "@/server/actions/transactions";
import { formatCurrency, formatDay } from "@/lib/money";
import { CategoryIcon } from "@/components/category-icon";
import { BrandLogo } from "@/components/brand-logo";
import { detectBrand } from "@/lib/brand-detect";
import type { Prisma } from "@prisma/client";

type TxWithCategory = {
  id: string;
  amount: Prisma.Decimal;
  type: "INCOME" | "EXPENSE";
  date: Date;
  description: string | null;
  category: { id: string; name: string; icon: string | null; color: string | null };
};

export function TransactionList({ transactions }: { transactions: TxWithCategory[] }) {
  if (transactions.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-foreground/20 bg-surface/40 px-8 py-12 text-center">
        <p className="font-display text-lg text-foreground/70">No transactions yet.</p>
        <p className="mt-1 text-sm text-foreground/50">
          Add your first one above to get started.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-foreground/10 overflow-hidden rounded-3xl border border-foreground/10 bg-surface/80 backdrop-blur">
      {transactions.map((tx) => {
        const brand = detectBrand(tx.description);
        return (
        <li
          key={tx.id}
          className="flex items-center gap-3 px-4 py-3 transition hover:bg-hover/40 sm:gap-4 sm:px-5"
        >
          {brand ? (
            <BrandLogo brand={brand} size={40} iconSize={18} />
          ) : (
            <span
              className="flex h-10 w-10 items-center justify-center rounded-full"
              style={{
                backgroundColor: tx.category.color
                  ? `${tx.category.color}22`
                  : "#f5e6c8",
                color: tx.category.color ?? "#2A1F18",
              }}
            >
              <CategoryIcon name={tx.category.icon} size={18} />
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

          <div className="text-right">
            <p
              className={`font-display text-base font-medium sm:text-lg ${
                tx.type === "INCOME" ? "text-moss" : "text-foreground"
              }`}
            >
              {tx.type === "INCOME" ? "+" : "−"}
              {formatCurrency(tx.amount)}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Link
              href={`/transactions/${tx.id}/edit`}
              aria-label="Edit transaction"
              className="rounded-full p-2 text-xs font-semibold text-foreground/60 hover:bg-hover/60 hover:text-foreground sm:px-3 sm:py-1"
            >
              <span className="hidden sm:inline">Edit</span>
              <svg
                className="h-4 w-4 sm:hidden"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </Link>
            <form
              action={async () => {
                "use server";
                await deleteTransactionAction(tx.id);
              }}
            >
              <button
                type="submit"
                aria-label="Delete transaction"
                className="rounded-full p-2 text-xs font-semibold text-foreground/50 hover:bg-terracotta/10 hover:text-terracotta sm:px-3 sm:py-1"
              >
                <span className="hidden sm:inline">Delete</span>
                <svg
                  className="h-4 w-4 sm:hidden"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M3 6h18" />
                  <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                </svg>
              </button>
            </form>
          </div>
        </li>
        );
      })}
    </ul>
  );
}
