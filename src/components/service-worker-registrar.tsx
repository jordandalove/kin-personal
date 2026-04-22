"use client";

import { useEffect } from "react";

/**
 * Registers /sw.js once on first mount. Idempotent — browser dedupes. No UI.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .catch((err) => {
        console.warn("[sw] registration failed", err);
      });
  }, []);
  return null;
}
