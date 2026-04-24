"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

/**
 * Mobile header refresh — useful in the installed PWA where pull-to-
 * refresh is unreliable in standalone mode. Asks the service worker to
 * check for updates, then refreshes the React tree (router.refresh)
 * so server components re-render with fresh data. Falls back to a
 * full reload if the SW isn't registered yet.
 */
export function RefreshButton() {
  const [spinning, setSpinning] = useState(false);
  const router = useRouter();

  async function handleClick() {
    if (spinning) return;
    setSpinning(true);
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          // Fire-and-forget — update() resolves quickly even if no new SW
          // is found; we don't want to block the user-visible refresh on it.
          reg.update().catch(() => {});
        }
      }
      router.refresh();
      // Keep the spin visible long enough to read as feedback.
      setTimeout(() => setSpinning(false), 600);
    } catch {
      window.location.reload();
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Refresh"
      className="flex h-10 w-10 items-center justify-center rounded-xl text-foreground/70 transition-all duration-200 hover:bg-hover/60 hover:text-foreground active:scale-90 disabled:opacity-60"
      disabled={spinning}
    >
      <RefreshCw
        size={18}
        aria-hidden
        className={spinning ? "animate-spin" : undefined}
      />
    </button>
  );
}
