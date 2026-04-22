"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { toggleViewModeAction } from "@/server/actions/user-settings";

export function ViewModeToggle({
  initialValue,
}: {
  initialValue: boolean;
}) {
  const [showFull, setShowFull] = useState(initialValue);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function toggle() {
    const next = !showFull;
    setShowFull(next);
    startTransition(async () => {
      await toggleViewModeAction(next);
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      className="flex w-full items-center gap-3 rounded-2xl border border-foreground/10 bg-input/30 p-4 text-left transition hover:bg-hover/40 disabled:opacity-50"
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition ${
          showFull ? "bg-terracotta/15 text-terracotta" : "bg-sage/15 text-moss"
        }`}
      >
        {showFull ? (
          <Eye size={18} aria-hidden />
        ) : (
          <EyeOff size={18} aria-hidden />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-foreground">
          {showFull ? "Showing everything" : "Focused view"}
        </span>
        <span className="block text-xs text-foreground/60">
          {showFull
            ? "Full app — dashboard, insights, categories, and admin."
            : "Just This Week + transactions. Tap to see the full app."}
        </span>
      </span>
      <span
        className={`relative inline-flex h-7 w-12 items-center rounded-full transition ${
          showFull ? "bg-terracotta" : "bg-foreground/20"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
            showFull ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </span>
    </button>
  );
}
