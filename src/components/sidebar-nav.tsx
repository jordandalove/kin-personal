"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string };

/**
 * Desktop sidebar nav — client component so it can read the current
 * pathname and highlight the active item. Adds a small hover nudge +
 * animated left accent bar that's stronger on the active item.
 */
export function SidebarNav({ items }: { items: Item[] }) {
  const pathname = usePathname();

  return (
    <nav className="space-y-1">
      {items.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/dashboard" &&
            item.href !== "/this-week" &&
            pathname.startsWith(item.href));

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`group relative block rounded-xl px-3 py-2 text-sm font-semibold transition-all duration-200 ease-out motion-reduce:transition-none ${
              active
                ? "bg-hover/80 text-foreground"
                : "text-foreground/70 hover:translate-x-0.5 hover:bg-hover/40 hover:text-foreground"
            }`}
          >
            <span
              aria-hidden
              className={`absolute left-0 top-1/2 w-0.5 -translate-y-1/2 rounded-r-full bg-terracotta transition-all duration-200 ease-out motion-reduce:transition-none ${
                active
                  ? "h-5 opacity-100"
                  : "h-0 opacity-0 group-hover:h-4 group-hover:opacity-70"
              }`}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
