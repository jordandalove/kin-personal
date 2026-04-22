import Link from "next/link";
import { formatCurrency, formatDay } from "@/lib/money";
import { CategoryIcon } from "@/components/category-icon";
import { BrandLogo } from "@/components/brand-logo";
import { detectBrand } from "@/lib/brand-detect";
import {
  markScheduledPaidAction,
  deleteScheduledAction,
  confirmPredictionAction,
} from "@/server/actions/scheduled";
import type { UpcomingItem as UpcomingItemType } from "@/server/queries/upcoming";

export function UpcomingItem({ item }: { item: UpcomingItemType }) {
  const brand = detectBrand(item.description);
  const isOverdue =
    item.dueDate.getTime() < Date.now() && item.kind !== "predicted";

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 transition hover:bg-hover/40 sm:gap-x-4 sm:px-5">
      {brand ? (
        <BrandLogo brand={brand} size={40} iconSize={18} />
      ) : (
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          style={{
            backgroundColor: item.category.color
              ? `${item.category.color}22`
              : "#f5e6c8",
            color: item.category.color ?? "#2A1F18",
          }}
        >
          <CategoryIcon name={item.category.icon} size={18} />
        </span>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-semibold text-foreground">
            {item.description || item.category.name}
          </p>
          {item.kind === "predicted" && (
            <span className="rounded-full bg-clay/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-clay">
              Predicted
            </span>
          )}
          {isOverdue && (
            <span className="rounded-full bg-terracotta/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-terracotta">
              Overdue
            </span>
          )}
        </div>
        <p className="text-xs text-foreground/50">
          {item.category.name} · Due {formatDay(item.dueDate)}
        </p>
      </div>

      <p
        className={`font-display text-base font-medium sm:text-lg ${
          item.type === "INCOME" ? "text-moss" : "text-foreground"
        }`}
      >
        {item.type === "INCOME" ? "+" : "−"}
        {formatCurrency(item.amount)}
      </p>

      <div className="flex w-full shrink-0 items-center justify-end gap-1 sm:w-auto">
        {item.kind === "scheduled" ? (
          <>
            <form
              action={async () => {
                "use server";
                await markScheduledPaidAction(item.id);
              }}
            >
              <button
                type="submit"
                className="rounded-full bg-foreground px-3 py-1.5 text-xs font-semibold text-background transition-all hover:bg-foreground/90 active:scale-[0.98]"
              >
                Mark paid
              </button>
            </form>
            <Link
              href={`/upcoming/${item.id}/edit`}
              aria-label="Edit"
              className="rounded-full p-2 text-xs font-semibold text-foreground/60 hover:bg-hover/60 hover:text-foreground sm:px-3 sm:py-1.5"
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
                await deleteScheduledAction(item.id);
              }}
            >
              <button
                type="submit"
                aria-label="Delete"
                className="rounded-full p-2 text-xs font-semibold text-foreground/50 hover:bg-terracotta/10 hover:text-terracotta sm:px-3 sm:py-1.5"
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
          </>
        ) : (
          <form action={confirmPredictionAction}>
            <input type="hidden" name="categoryId" value={item.category.id} />
            <input type="hidden" name="amount" value={item.amount} />
            <input type="hidden" name="type" value={item.type} />
            <input
              type="hidden"
              name="description"
              value={item.description ?? ""}
            />
            <button
              type="submit"
              className="rounded-full bg-foreground px-3 py-1.5 text-xs font-semibold text-background transition-all hover:bg-foreground/90 active:scale-[0.98]"
            >
              Mark paid
            </button>
          </form>
        )}
      </div>
    </li>
  );
}
