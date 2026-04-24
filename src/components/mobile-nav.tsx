"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { KinLogo } from "@/components/kin-logo";
import { RefreshButton } from "@/components/refresh-button";

export type MobileNavItem = { href: string; label: string };

export function MobileNav({
  items,
  footer,
  homeHref = "/dashboard",
  theme,
}: {
  items: MobileNavItem[];
  footer: React.ReactNode;
  homeHref?: string;
  theme: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close on route change.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Lock body scroll while drawer is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {/* Top bar — visible only below lg */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-foreground/10 bg-surface/80 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          {theme}
          <RefreshButton />
        </div>
        <Link
          href={homeHref}
          className="flex items-center gap-2 transition-transform active:scale-95"
        >
          <KinLogo variant="icon" size={28} />
          <span className="font-display text-xl font-medium tracking-tight text-foreground">
            Kin
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-foreground/70 transition-all duration-200 hover:bg-hover/60 hover:text-foreground active:scale-90"
        >
          <Menu size={22} />
        </button>
      </div>

      {/* Drawer — always mounted so CSS transitions run on close too */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${
          open ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!open}
      >
        {/* Backdrop */}
        <button
          type="button"
          tabIndex={open ? 0 : -1}
          aria-label="Close menu"
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-foreground/40 backdrop-blur-sm transition-opacity duration-300 ease-out motion-reduce:transition-none ${
            open ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Panel */}
        <div
          className={`absolute right-0 top-0 flex h-full w-80 max-w-[85vw] flex-col border-l border-foreground/10 bg-surface shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
          role="dialog"
          aria-modal={open}
          aria-label="Navigation menu"
        >
          <div className="flex items-center justify-between border-b border-foreground/10 p-4">
            <Link
              href={homeHref}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 transition-transform active:scale-95"
            >
              <KinLogo variant="icon" size={28} />
              <span className="font-display text-xl font-medium tracking-tight text-foreground">
                Kin
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              tabIndex={open ? 0 : -1}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-foreground/70 transition-all duration-200 hover:bg-hover/60 hover:text-foreground active:scale-90"
            >
              <X size={22} />
            </button>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto p-4">
            {items.map((item, i) => {
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" &&
                  item.href !== "/this-week" &&
                  pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  tabIndex={open ? 0 : -1}
                  style={
                    open
                      ? { transitionDelay: `${100 + i * 30}ms` }
                      : undefined
                  }
                  className={`block rounded-xl px-4 py-3 text-base font-semibold transition-all duration-300 ease-out motion-reduce:transition-none active:scale-95 ${
                    active
                      ? "bg-hover text-foreground"
                      : "text-foreground/70 hover:bg-hover/60 hover:text-foreground"
                  } ${
                    open
                      ? "translate-x-0 opacity-100"
                      : "translate-x-4 opacity-0"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="space-y-2 border-t border-foreground/10 p-4">
            {footer}
          </div>
        </div>
      </div>
    </>
  );
}
