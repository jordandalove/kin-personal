"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { enterDemoAction } from "@/server/actions/demo";

export function TryDemoButton() {
  const [pending, setPending] = useState(false);

  return (
    <form
      action={async () => {
        setPending(true);
        try {
          await enterDemoAction();
        } finally {
          setPending(false);
        }
      }}
    >
      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-full border border-foreground/15 bg-surface/60 py-2.5 text-sm font-semibold text-foreground transition hover:bg-hover/60 disabled:opacity-50"
      >
        <Sparkles size={14} aria-hidden />
        {pending ? "Setting up demo…" : "Try the demo"}
      </button>
      <p className="mt-2 text-center text-xs text-foreground/50">
        Instant, no signup needed — pre-filled with 3 months of sample data.
      </p>
    </form>
  );
}
