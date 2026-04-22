"use client";

import { useState } from "react";
import { Sparkles, LogOut } from "lucide-react";
import { enterDemoAction, exitDemoAction } from "@/server/actions/demo";

export function DemoModeButton({ isDemo }: { isDemo: boolean }) {
  const [pending, setPending] = useState(false);

  const action = isDemo ? exitDemoAction : enterDemoAction;
  const Icon = isDemo ? LogOut : Sparkles;
  const idleLabel = isDemo ? "Exit demo" : "Try demo";
  const pendingLabel = isDemo ? "Exiting…" : "Starting demo…";

  return (
    <form
      action={async () => {
        setPending(true);
        try {
          await action();
        } finally {
          setPending(false);
        }
      }}
    >
      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-foreground/70 transition hover:bg-hover/60 hover:text-foreground disabled:opacity-50"
      >
        <Icon size={16} aria-hidden />
        <span>{pending ? pendingLabel : idleLabel}</span>
      </button>
    </form>
  );
}
