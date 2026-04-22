import { Repeat, TrendingUp, Sparkles } from "lucide-react";
import { TransactionItem } from "@/components/transaction-item";
import type { BucketTx } from "@/server/queries/transaction-buckets";

type ColumnProps = {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  transactions: BucketTx[];
  emptyMessage: string;
};

function Column({
  title,
  subtitle,
  icon,
  transactions,
  emptyMessage,
}: ColumnProps) {
  return (
    <section className="flex flex-col rounded-3xl border border-foreground/10 bg-surface/80 p-5 backdrop-blur">
      <header className="mb-3 flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-hover/60 text-foreground/70">
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-semibold text-foreground">
            {title}
          </h2>
          <p className="text-xs text-foreground/50">{subtitle}</p>
        </div>
        <span className="rounded-full bg-hover/60 px-2 py-0.5 text-xs font-semibold text-foreground/70">
          {transactions.length}
        </span>
      </header>

      {transactions.length === 0 ? (
        <p className="flex-1 rounded-xl border border-dashed border-foreground/15 bg-input/30 px-4 py-6 text-center text-xs text-foreground/50">
          {emptyMessage}
        </p>
      ) : (
        <ul className="space-y-0.5">
          {transactions.map((tx) => (
            <li key={tx.id}>
              <TransactionItem tx={tx} size="sm" />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function TransactionColumns({
  recurring,
  big,
  other,
}: {
  recurring: BucketTx[];
  big: BucketTx[];
  other: BucketTx[];
}) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Column
        title="Recurring"
        subtitle="Same charge for 2+ months"
        icon={<Repeat size={16} aria-hidden />}
        transactions={recurring}
        emptyMessage="Nothing recurring detected yet. Come back after a couple months."
      />
      <Column
        title="Big"
        subtitle="Largest transactions this month"
        icon={<TrendingUp size={16} aria-hidden />}
        transactions={big}
        emptyMessage="No large transactions this month."
      />
      <Column
        title="Other"
        subtitle="Everything else"
        icon={<Sparkles size={16} aria-hidden />}
        transactions={other}
        emptyMessage="Nothing else to show."
      />
    </div>
  );
}
