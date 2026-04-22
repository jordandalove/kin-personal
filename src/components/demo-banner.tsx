"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { exitDemoAction } from "@/server/actions/demo";

export function DemoBanner({ hasRealSession }: { hasRealSession: boolean }) {
  const [pending, setPending] = useState(false);
  const exitLabel = hasRealSession
    ? "Back to my account"
    : "Create a real account";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/10 bg-terracotta/10 px-4 py-2.5 text-sm sm:gap-3 sm:px-6">
      <p className="flex items-center gap-2 text-xs font-semibold text-foreground/80 sm:text-sm">
        <Sparkles size={14} aria-hidden className="shrink-0 text-terracotta" />
        <span>
          <span className="hidden sm:inline">
            You&rsquo;re exploring Kin in demo mode. Play around — changes
            will be discarded.
          </span>
          <span className="sm:hidden">Demo mode — changes won&rsquo;t be saved.</span>
        </span>
      </p>
      <form
        action={async () => {
          setPending(true);
          try {
            await exitDemoAction();
          } finally {
            setPending(false);
          }
        }}
      >
        <button
          type="submit"
          disabled={pending}
          className="rounded-full border border-terracotta/30 bg-surface px-3 py-1 text-xs font-semibold text-terracotta transition hover:bg-terracotta hover:text-cream disabled:opacity-50"
        >
          {pending ? "Exiting…" : exitLabel}
        </button>
      </form>
    </div>
  );
}
