"use client";

import { useEffect, useState, useTransition } from "react";
import { Moon, Sun } from "lucide-react";
import { setThemeAction } from "@/server/actions/theme";
import type { Theme } from "@/lib/theme";

type DocumentWithVT = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

export function ThemeToggle({ initialTheme, mobile }: { initialTheme: Theme; mobile?: boolean }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [, startTransition] = useTransition();

  useEffect(() => {
    const actual = document.documentElement.classList.contains("dark")
      ? "dark"
      : "light";
    if (actual !== theme) setTheme(actual);
  }, [theme]);

  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    const apply = () => {
      setTheme(next);
      document.documentElement.classList.toggle("dark", next === "dark");
    };

    const doc = document as DocumentWithVT;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!doc.startViewTransition || prefersReduced) {
      apply();
      startTransition(() => setThemeAction(next));
      return;
    }

    // Circular reveal from the click point.
    const x = event.clientX;
    const y = event.clientY;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const root = document.documentElement;
    root.style.setProperty("--reveal-x", `${x}px`);
    root.style.setProperty("--reveal-y", `${y}px`);
    root.style.setProperty("--reveal-r", `${endRadius}px`);

    const transition = doc.startViewTransition(apply);
    transition.finished.finally(() => {
      startTransition(() => setThemeAction(next));
    });
  };

  const isDark = theme === "dark";
  const Icon = isDark ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={toggle}
      className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-foreground/70 transition hover:bg-hover/60 hover:text-foreground ${mobile ? "lg:hidden" : ""}`}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      <Icon size={16} aria-hidden />
      {!mobile && <span>{isDark ? "Light mode" : "Dark mode"}</span>}
    </button>
  );
}
