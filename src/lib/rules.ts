import type { TransactionRule } from "@prisma/client";

/** Minimal shape of a transaction needed to evaluate rules against it. */
export type RuleEvaluable = {
  description: string | null;
  merchantName?: string | null;
  amount: number;
  type: "INCOME" | "EXPENSE";
};

export type RuleActions = {
  categoryId?: string;
  description?: string;
  /** Which rule id matched, useful for telemetry / "auto-categorized by" UI. */
  matchedRuleId?: string;
};

function matches(tx: RuleEvaluable, rule: TransactionRule): boolean {
  if (rule.matchType && tx.type !== rule.matchType) return false;

  if (rule.matchDescription) {
    const needle = rule.matchDescription.toLowerCase();
    const haystacks = [tx.description, tx.merchantName ?? null]
      .filter((s): s is string => !!s)
      .map((s) => s.toLowerCase());
    if (!haystacks.some((h) => h.includes(needle))) return false;
  }

  if (rule.matchMinAmount !== null) {
    const min = Number(rule.matchMinAmount.toString());
    if (tx.amount < min) return false;
  }

  if (rule.matchMaxAmount !== null) {
    const max = Number(rule.matchMaxAmount.toString());
    if (tx.amount > max) return false;
  }

  return true;
}

/**
 * Evaluate rules in priority order (highest first, ties broken by createdAt
 * ascending). Returns the actions of the first matching rule, or null.
 *
 * Rules are first-match-wins to keep behavior predictable. If a user wants
 * stacking effects they can compose rules with priorities.
 */
export function evaluateRules(
  tx: RuleEvaluable,
  rules: TransactionRule[]
): RuleActions | null {
  const sorted = [...rules]
    .filter((r) => r.enabled)
    .sort((a, b) => {
      if (a.priority !== b.priority) return b.priority - a.priority;
      return a.createdAt.getTime() - b.createdAt.getTime();
    });

  for (const r of sorted) {
    if (!matches(tx, r)) continue;
    return {
      categoryId: r.setCategoryId ?? undefined,
      description: r.setDescription ?? undefined,
      matchedRuleId: r.id,
    };
  }
  return null;
}
