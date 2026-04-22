import Link from "next/link";
import { Plus } from "lucide-react";
import { requireHousehold } from "@/lib/session";
import { parseRange, toRangeParams } from "@/lib/range";
import { getHouseholdSettings } from "@/lib/user-settings";
import { getTransactionBuckets } from "@/server/queries/transaction-buckets";
import { TransactionList } from "@/components/transaction-list";
import { TransactionColumns } from "@/components/transaction-columns";
import { RangeSwitcher } from "@/components/range-switcher";

type View = "columns" | "all";

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; value?: string; view?: string }>;
}) {
  const { householdId } = await requireHousehold();
  const [sp, settings] = await Promise.all([
    searchParams,
    getHouseholdSettings(householdId),
  ]);
  const range = parseRange(sp, settings.weekStartDay);
  const view: View = sp.view === "all" ? "all" : "columns";

  const buckets = await getTransactionBuckets(householdId, range);

  const { range: rangeKind, value: rangeValue } = toRangeParams(range);
  const baseQuery = `range=${rangeKind}&value=${rangeValue}`;
  const columnsHref = `/transactions?${baseQuery}`;
  const allHref = `/transactions?${baseQuery}&view=all`;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-foreground lg:text-4xl">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-foreground/60">
            Click any row to edit.
          </p>
        </div>
        <RangeSwitcher weekStartDay={settings.weekStartDay} />
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-full border border-foreground/10 bg-surface/80 p-1 backdrop-blur">
          <ViewTab
            href={columnsHref}
            label="Overview"
            active={view === "columns"}
          />
          <ViewTab
            href={allHref}
            label={`All (${buckets.all.length})`}
            active={view === "all"}
          />
        </div>
        <Link
          href="/transactions/new"
          className="inline-flex items-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-sm font-semibold text-cream shadow-sm transition-all hover:bg-terracotta/90 active:scale-[0.98]"
        >
          <Plus size={16} aria-hidden />
          New
        </Link>
      </div>

      {view === "columns" ? (
        <TransactionColumns
          recurring={buckets.recurring}
          big={buckets.big}
          other={buckets.other}
        />
      ) : (
        <TransactionList transactions={buckets.all} />
      )}
    </div>
  );
}

function ViewTab({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
        active
          ? "bg-foreground text-background"
          : "text-foreground/60 hover:text-foreground"
      }`}
    >
      {label}
    </Link>
  );
}
