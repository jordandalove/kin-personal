"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Thin top-of-page progress bar that fires immediately on any internal
 * link click, trickles up while the new route loads, and snaps to 100%
 * (then fades) once the new pathname commits. Per-route loading.tsx
 * skeletons still do their job for the page body — this is the
 * "something's happening" cue that appears the instant a link is tapped,
 * before any server work begins.
 *
 * Implementation notes:
 * - Listens to clicks at the document level so it works for every Link
 *   without wrapping each one. Skips external/anchor/mailto/tel hrefs.
 * - The pathname/search-params useEffect ends the animation when the
 *   navigation actually commits.
 */
export function NavProgress() {
  const pathname = usePathname();
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(false);
  const trickleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fadeRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Start: any same-origin internal link click.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      // Ignore modifier-clicks (open in new tab etc.)
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
        return;
      const link = (e.target as HTMLElement | null)?.closest("a");
      if (!link) return;
      if (link.target && link.target !== "_self") return;
      const href = link.getAttribute("href");
      if (!href) return;
      if (
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("javascript:")
      )
        return;
      // External link?
      try {
        const url = new URL(link.href);
        if (url.origin !== window.location.origin) return;
        // Same path + same search → no navigation, no progress.
        if (
          url.pathname === window.location.pathname &&
          url.search === window.location.search
        )
          return;
      } catch {
        return;
      }
      start();
    }
    document.addEventListener("click", onClick, { capture: true });
    return () =>
      document.removeEventListener("click", onClick, { capture: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function start() {
    if (fadeRef.current) {
      clearTimeout(fadeRef.current);
      fadeRef.current = null;
    }
    setActive(true);
    setProgress(15);
    if (trickleRef.current) clearInterval(trickleRef.current);
    trickleRef.current = setInterval(() => {
      setProgress((p) => Math.min(p + (90 - p) * 0.08, 90));
    }, 180);
  }

  function finish() {
    if (trickleRef.current) {
      clearInterval(trickleRef.current);
      trickleRef.current = null;
    }
    setProgress(100);
    fadeRef.current = setTimeout(() => {
      setActive(false);
      setProgress(0);
      fadeRef.current = null;
    }, 240);
  }

  // End: when the pathname actually changes, complete + hide.
  useEffect(() => {
    if (!active) return;
    finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      if (trickleRef.current) clearInterval(trickleRef.current);
      if (fadeRef.current) clearTimeout(fadeRef.current);
    };
  }, []);

  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-x-0 top-0 z-60 h-0.5 transition-opacity duration-200 ${
        active ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        className="h-full bg-terracotta shadow-[0_0_8px_rgba(200,90,60,0.6)] transition-[width] duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
