"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";

export type MobileTab = { href: string; label: string; Icon: LucideIcon };

export function MobileTabBar({ tabs }: { tabs: MobileTab[] }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-foreground/10 bg-surface/95 backdrop-blur lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="flex items-stretch justify-around">
        {tabs.map(({ href, label, Icon }) => {
          const active =
            pathname === href ||
            (href !== "/dashboard" &&
              href !== "/this-week" &&
              pathname.startsWith(href));
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold transition-colors ${
                  active
                    ? "text-terracotta"
                    : "text-foreground/60 hover:text-foreground"
                }`}
              >
                <Icon
                  size={22}
                  aria-hidden
                  strokeWidth={active ? 2.5 : 2}
                  className="transition-transform active:scale-90"
                />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
