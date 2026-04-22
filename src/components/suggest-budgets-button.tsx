"use client";

import { useActionState } from "react";
import {
  suggestBudgetsAction,
  type SuggestState,
} from "@/server/actions/budgets";
import { toMonthParam } from "@/lib/month";

export function SuggestBudgetsButton({ month }: { month: Date }) {
  const [state, formAction, pending] = useActionState<SuggestState, FormData>(
    suggestBudgetsAction,
    undefined
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="month" value={toMonthParam(month)} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-full border border-foreground/15 bg-hover/60 px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-hover disabled:opacity-50"
      >
        {pending ? "Analyzing…" : "✨ Auto-suggest from last 3 months"}
      </button>
      {state?.error && (
        <p className="text-xs text-terracotta">{state.error}</p>
      )}
      {state?.message && (
        <p className="text-xs text-moss">{state.message}</p>
      )}
    </form>
  );
}
