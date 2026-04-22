import Link from "next/link";
import { formatCurrency, formatDay } from "@/lib/money";
import { CategoryIcon } from "@/components/category-icon";
import { BrandLogo } from "@/components/brand-logo";
import { detectBrand } from "@/lib/brand-detect";
import type { BucketTx } from "@/server/queries/transaction-buckets";

type Size = "sm" | "md";

export function TransactionItem({
  tx,
  size = "md",
}: {
  tx: BucketTx;
  size?: Size;
}) {
  const brand = detectBrand(tx.description);
  const iconBoxPx = size === "sm" ? 36 : 40;
  const iconPx = size === "sm" ? 16 : 18;
  const amountCls =
    size === "sm"
      ? "font-display text-base font-medium"
      : "font-display text-lg font-medium";

  return (
    <Link
      href={`/transactions/${tx.id}/edit`}
      className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-hover/40"
    >
      {brand ? (
        <BrandLogo brand={brand} size={iconBoxPx} iconSize={iconPx} />
      ) : (
        <span
          className="flex shrink-0 items-center justify-center rounded-full"
          style={{
            width: iconBoxPx,
            height: iconBoxPx,
            backgroundColor: tx.category.color
              ? `${tx.category.color}22`
              : "#f5e6c8",
            color: tx.category.color ?? "#2A1F18",
          }}
        >
          <CategoryIcon name={tx.category.icon} size={iconPx} />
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
        className={`${amountCls} ${
          tx.type === "INCOME" ? "text-moss" : "text-foreground"
        }`}
      >
        {tx.type === "INCOME" ? "+" : "−"}
        {formatCurrency(tx.amount)}
      </p>
    </Link>
  );
}
