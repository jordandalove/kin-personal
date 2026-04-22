"use client";

import { useActionState } from "react";
import { Copy } from "lucide-react";
import {
  copyPreviousWeekBudgetsAction,
  type CopyWeekState,
} from "@/server/actions/budgets";

/**
 * "Copy last week's weekly budgets into this week" button.
 * Shown on /budgets when range=week. Skips categories that already have a
 * budget set for the current week (won't overwrite mid-week tweaks).
 */
export function CopyLastWeekButton({ weekStart }: { weekStart: string }) {
  const [state, formAction, pending] = useActionState<
    CopyWeekState,
    FormData
  >(copyPreviousWeekBudgetsAction, undefined);

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <form action={formAction}>
        <input type="hidden" name="weekStart" value={weekStart} />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-1.5 rounded-full border border-foreground/15 bg-surface px-3 py-1.5 text-xs font-semibold text-foreground transition-all hover:bg-hover active:scale-95 disabled:opacity-50"
        >
          <Copy size={12} aria-hidden />
          {pending ? "Copying…" : "Copy last week"}
        </button>
      </form>
      {state?.error && (
        <p className="text-xs text-terracotta">{state.error}</p>
      )}
      {state?.message && !state.error && (
        <p className="text-xs text-moss">{state.message}</p>
      )}
    </div>
  );
}
