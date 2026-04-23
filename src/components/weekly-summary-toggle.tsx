"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";
import { toggleWeeklySummaryAction } from "@/server/actions/user-settings";

/**
 * Settings card that lets the user opt into / out of the weekly summary
 * (push + email recap that fires on the household's reset day).
 */
export function WeeklySummaryToggle({ initialEnabled }: { initialEnabled: boolean }) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function toggle() {
    const next = !enabled;
    setEnabled(next);
    startTransition(async () => {
      await toggleWeeklySummaryAction(next);
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      className="flex w-full items-start gap-3 rounded-2xl border border-foreground/10 bg-input/30 p-4 text-left transition hover:bg-hover/40 disabled:opacity-50"
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
          enabled ? "bg-sage/15 text-moss" : "bg-hover/60 text-foreground/50"
        }`}
      >
        <Mail size={18} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-foreground">
          Weekly recap
        </span>
        <span className="block text-xs text-foreground/60">
          {enabled
            ? "On — you'll get a push and email each week with your spending and savings."
            : "Off — the weekly summary won't be sent to you."}
        </span>
      </span>
      <span
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
          enabled ? "bg-sage" : "bg-foreground/20"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
            enabled ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </span>
    </button>
  );
}
