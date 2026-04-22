import Link from "next/link";
import { ArrowLeft, Plus, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { formatCurrency } from "@/lib/money";
import {
  deleteRuleAction,
  toggleRuleAction,
  applyRulesToExistingAction,
} from "@/server/actions/rules";
import { SubmitButton } from "@/components/submit-button";

export default async function RulesPage() {
  const { householdId } = await requireHousehold();
  const rules = await prisma.transactionRule.findMany({
    where: { householdId },
    include: { category: true },
    orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
  });

  async function applyAll() {
    "use server";
    await applyRulesToExistingAction();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="flex items-center justify-between gap-3">
        <Link
          href="/settings"
          aria-label="Back to settings"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-foreground/70 transition-all hover:bg-hover/60 hover:text-foreground active:scale-90"
        >
          <ArrowLeft size={20} />
        </Link>
        <h1 className="font-display flex-1 text-center text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
          Rules
        </h1>
        <Link
          href="/settings/rules/new"
          aria-label="New rule"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-terracotta text-cream shadow-sm transition-all hover:bg-terracotta/90 active:scale-90"
        >
          <Plus size={20} />
        </Link>
      </header>

      <p className="text-sm text-foreground/60">
        Rules automatically recategorize and rename transactions as they come in
        — manual adds, Plaid sync, and email-parsed all run through the rules
        engine. Higher-priority rules win, and the first match applies.
      </p>

      {rules.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-foreground/20 bg-surface/40 px-8 py-12 text-center text-sm text-foreground/60">
          No rules yet. Tap the <strong>+</strong> in the header to add your
          first one.
          <p className="mt-2 text-xs text-foreground/40">
            Examples: &ldquo;Anything with &lsquo;starbucks&rsquo; → Coffee&rdquo;
            or &ldquo;Charges over $1000 → Big Purchases.&rdquo;
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {rules.map((r) => (
            <li
              key={r.id}
              className={`rounded-2xl border border-foreground/10 bg-surface/80 p-4 backdrop-blur transition ${
                r.enabled ? "" : "opacity-60"
              } sm:p-5`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-base font-semibold text-foreground">
                      {r.name || conditionsLabel(r)}
                    </p>
                    {!r.enabled && (
                      <span className="rounded-full bg-foreground/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-foreground/50">
                        Disabled
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-foreground/60">
                    {ruleSummary(r)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Link
                    href={`/settings/rules/${r.id}/edit`}
                    className="rounded-full px-3 py-1.5 text-xs font-semibold text-foreground/60 hover:bg-hover/60 hover:text-foreground"
                  >
                    Edit
                  </Link>
                  <form
                    action={async () => {
                      "use server";
                      await toggleRuleAction(r.id);
                    }}
                  >
                    <SubmitButton
                      pendingChildren="…"
                      className="rounded-full px-3 py-1.5 text-xs font-semibold text-foreground/60 transition hover:bg-hover/60 hover:text-foreground disabled:opacity-50"
                    >
                      {r.enabled ? "Disable" : "Enable"}
                    </SubmitButton>
                  </form>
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
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {rules.length > 0 && (
        <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-5 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-foreground">
                Apply to existing transactions
              </h2>
              <p className="mt-0.5 text-xs text-foreground/60">
                Run all enabled rules over every transaction you have. Useful
                after creating a new rule.
              </p>
            </div>
            <form action={applyAll}>
              <SubmitButton
                pendingChildren={
                  <>
                    <Sparkles size={12} aria-hidden className="animate-spin motion-reduce:animate-none" />
                    Applying…
                  </>
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-foreground/15 bg-hover/60 px-3 py-1.5 text-xs font-semibold text-foreground transition-all hover:bg-hover active:scale-95 disabled:opacity-50"
              >
                <Sparkles size={12} aria-hidden />
                Apply now
              </SubmitButton>
            </form>
          </div>
        </section>
      )}
    </div>
  );
}

type RuleWithCategory = {
  matchDescription: string | null;
  matchMinAmount: { toString(): string } | null;
  matchMaxAmount: { toString(): string } | null;
  matchType: "INCOME" | "EXPENSE" | null;
  setDescription: string | null;
  category: { name: string } | null;
};

function conditionsLabel(r: RuleWithCategory): string {
  const parts: string[] = [];
  if (r.matchDescription) parts.push(`"${r.matchDescription}"`);
  if (r.matchMinAmount !== null && r.matchMaxAmount !== null) {
    parts.push(
      `$${r.matchMinAmount.toString()}–$${r.matchMaxAmount.toString()}`
    );
  } else if (r.matchMinAmount !== null) {
    parts.push(`≥ $${r.matchMinAmount.toString()}`);
  } else if (r.matchMaxAmount !== null) {
    parts.push(`≤ $${r.matchMaxAmount.toString()}`);
  }
  if (r.matchType) parts.push(r.matchType.toLowerCase());
  return parts.join(" · ") || "Any transaction";
}

function ruleSummary(r: RuleWithCategory): string {
  const condParts: string[] = [];
  if (r.matchDescription)
    condParts.push(`description contains "${r.matchDescription}"`);
  if (r.matchMinAmount !== null) {
    condParts.push(
      `amount ≥ ${formatCurrency(Number(r.matchMinAmount.toString()))}`
    );
  }
  if (r.matchMaxAmount !== null) {
    condParts.push(
      `amount ≤ ${formatCurrency(Number(r.matchMaxAmount.toString()))}`
    );
  }
  if (r.matchType) condParts.push(`type is ${r.matchType.toLowerCase()}`);
  const condStr = condParts.length
    ? `When ${condParts.join(" AND ")}`
    : "When anything matches";

  const actionParts: string[] = [];
  if (r.category) actionParts.push(`set category to ${r.category.name}`);
  if (r.setDescription)
    actionParts.push(`rename to "${r.setDescription}"`);
  const actionStr = actionParts.length
    ? actionParts.join(" and ")
    : "do nothing";

  return `${condStr}, ${actionStr}.`;
}
