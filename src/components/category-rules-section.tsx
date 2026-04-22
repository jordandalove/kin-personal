import Link from "next/link";
import { Wand2, Plus } from "lucide-react";
import { formatCurrency } from "@/lib/money";
import {
  createSimpleRuleAction,
  deleteRuleAction,
} from "@/server/actions/rules";
import { SubmitButton } from "@/components/submit-button";

type Decimalish = { toString(): string } | null;

export type CategoryRule = {
  id: string;
  matchDescription: string | null;
  matchMinAmount: Decimalish;
  matchMaxAmount: Decimalish;
  matchType: "INCOME" | "EXPENSE" | null;
  setDescription: string | null;
  enabled: boolean;
};

export function CategoryRulesSection({
  categoryId,
  categoryName,
  rules,
}: {
  categoryId: string;
  categoryName: string;
  rules: CategoryRule[];
}) {
  return (
    <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-5 backdrop-blur sm:p-6">
      <div className="mb-3 flex items-center gap-2">
        <Wand2 size={18} aria-hidden className="text-foreground/60" />
        <h2 className="font-display text-lg font-semibold text-foreground">
          Auto-categorize
        </h2>
      </div>
      <p className="mb-4 text-sm text-foreground/60">
        Anything matching these rules will be tagged as{" "}
        <span className="font-semibold text-foreground">{categoryName}</span>{" "}
        automatically — manual entries, Plaid sync, and email parsing all run
        through them.
      </p>

      {rules.length > 0 && (
        <ul className="mb-4 divide-y divide-foreground/10 overflow-hidden rounded-2xl border border-foreground/10 bg-surface">
          {rules.map((r) => (
            <li
              key={r.id}
              className="flex flex-wrap items-center gap-2 px-4 py-3 sm:gap-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {ruleHeadline(r)}
                </p>
                {ruleSubtitle(r) && (
                  <p className="mt-0.5 text-xs text-foreground/50">
                    {ruleSubtitle(r)}
                  </p>
                )}
              </div>
              {!r.enabled && (
                <span className="rounded-full bg-foreground/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-foreground/50">
                  Off
                </span>
              )}
              <Link
                href={`/settings/rules/${r.id}/edit`}
                className="rounded-full px-3 py-1.5 text-xs font-semibold text-foreground/60 hover:bg-hover/60 hover:text-foreground"
              >
                Edit
              </Link>
              <form
                action={async () => {
                  "use server";
                  await deleteRuleAction(r.id);
                }}
              >
                <SubmitButton
                  pendingChildren="…"
                  className="rounded-full px-3 py-1.5 text-xs font-semibold text-foreground/50 transition hover:bg-terracotta/10 hover:text-terracotta disabled:opacity-50"
                >
                  Delete
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      )}

      <form
        action={createSimpleRuleAction}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input type="hidden" name="categoryId" value={categoryId} />
        <input
          type="text"
          name="matchDescription"
          placeholder='e.g. "starbucks" — case-insensitive substring'
          maxLength={120}
          required
          className="flex-1 rounded-xl border border-foreground/15 bg-input/50 px-3 py-2 text-sm outline-none transition focus:border-terracotta focus:bg-surface focus:ring-2 focus:ring-terracotta/20"
        />
        <SubmitButton
          pendingChildren={
            <>
              <Plus size={14} aria-hidden className="animate-spin motion-reduce:animate-none" />
              Adding…
            </>
          }
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-sm font-semibold text-cream transition-all hover:bg-terracotta/90 active:scale-[0.98] disabled:opacity-50"
        >
          <Plus size={14} aria-hidden />
          Add rule
        </SubmitButton>
      </form>

      <p className="mt-3 text-xs text-foreground/40">
        Need amount ranges or income/expense filters?{" "}
        <Link
          href="/settings/rules/new"
          className="font-semibold text-terracotta hover:underline"
        >
          Open the full rule editor →
        </Link>
      </p>
    </section>
  );
}

function ruleHeadline(r: CategoryRule): string {
  if (r.matchDescription) return `"${r.matchDescription}"`;
  if (r.matchMinAmount !== null && r.matchMaxAmount !== null) {
    return `${formatCurrency(Number(r.matchMinAmount.toString()))}–${formatCurrency(Number(r.matchMaxAmount.toString()))}`;
  }
  if (r.matchMinAmount !== null) {
    return `≥ ${formatCurrency(Number(r.matchMinAmount.toString()))}`;
  }
  if (r.matchMaxAmount !== null) {
    return `≤ ${formatCurrency(Number(r.matchMaxAmount.toString()))}`;
  }
  if (r.matchType) return `Any ${r.matchType.toLowerCase()}`;
  return "Any transaction";
}

function ruleSubtitle(r: CategoryRule): string | null {
  const extras: string[] = [];
  if (r.matchType) extras.push(r.matchType.toLowerCase());
  if (r.setDescription) extras.push(`renames to "${r.setDescription}"`);
  return extras.length ? extras.join(" · ") : null;
}
