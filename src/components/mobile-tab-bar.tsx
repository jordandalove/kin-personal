"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Home,
  Receipt,
  CalendarClock,
  Target,
  type LucideIcon,
} from "lucide-react";

type Tab = { href: string; label: string; Icon: LucideIcon };

const FULL_TABS: Tab[] = [
  { href: "/dashboard", label: "Home", Icon: LayoutDashboard },
  { href: "/transactions", label: "Activity", Icon: Receipt },
  { href: "/upcoming", label: "Upcoming", Icon: CalendarClock },
  { href: "/budgets", label: "Budgets", Icon: Target },
];

const FOCUSED_TABS: Tab[] = [
  { href: "/this-week", label: "This Week", Icon: Home },
  { href: "/transactions", label: "Activity", Icon: Receipt },
  { href: "/budgets", label: "Budgets", Icon: Target },
];

export function MobileTabBar({ mode }: { mode: "full" | "focused" }) {
  const pathname = usePathname();
  const tabs = mode === "full" ? FULL_TABS : FOCUSED_TABS;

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
