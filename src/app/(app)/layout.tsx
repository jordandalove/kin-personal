import Link from "next/link";
import { cookies } from "next/headers";
import {
  LayoutDashboard,
  Home,
  Receipt,
  CalendarClock,
  Target,
  type LucideIcon,
} from "lucide-react";
import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { KinLogo } from "@/components/kin-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { DemoModeButton } from "@/components/demo-mode-button";
import { DemoBanner } from "@/components/demo-banner";
import { MobileNav } from "@/components/mobile-nav";
import { MobileTabBar, type MobileTab } from "@/components/mobile-tab-bar";
import { ServiceWorkerRegistrar } from "@/components/service-worker-registrar";
import { getTheme } from "@/lib/theme";
import { isDemoEmail } from "@/lib/demo";

type NavItem = { href: string; label: string };

const FULL_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/transactions", label: "Transactions" },
  { href: "/upcoming", label: "Upcoming" },
  { href: "/budgets", label: "Budgets" },
  { href: "/categories", label: "Categories" },
  { href: "/insights", label: "Insights" },
  { href: "/settings", label: "Settings" },
];

const FOCUSED_NAV: NavItem[] = [
  { href: "/this-week", label: "This Week" },
  { href: "/transactions", label: "Transactions" },
  { href: "/budgets", label: "Budgets" },
  { href: "/settings", label: "Settings" },
];

const FULL_TABS: MobileTab[] = [
  { href: "/dashboard", label: "Home", Icon: LayoutDashboard },
  { href: "/transactions", label: "Activity", Icon: Receipt },
  { href: "/upcoming", label: "Upcoming", Icon: CalendarClock },
  { href: "/budgets", label: "Budgets", Icon: Target },
];

const FOCUSED_TABS: MobileTab[] = [
  { href: "/this-week", label: "This Week", Icon: Home },
  { href: "/transactions", label: "Activity", Icon: Receipt },
  { href: "/budgets", label: "Budgets", Icon: Target },
];

async function signOutAction() {
  "use server";
  await signOut({ redirectTo: "/login" });
}

function NavFooter({
  email,
  theme,
  isDemo,
}: {
  email: string | null | undefined;
  theme: "light" | "dark";
  isDemo: boolean;
}) {
  return (
    <>
      <p className="px-3 text-xs text-foreground/50">{email}</p>
      <DemoModeButton isDemo={isDemo} />
      <ThemeToggle initialTheme={theme} />
      <form action={signOutAction}>
        <button
          type="submit"
          className="w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-foreground/70 transition hover:bg-hover/60 hover:text-foreground"
        >
          Sign out
        </button>
      </form>
      <div className="flex flex-wrap gap-x-3 gap-y-1 px-3 pt-2 text-[10px] text-foreground/40">
        <Link href="/privacy" className="hover:text-foreground/70">
          Privacy
        </Link>
        <Link href="/terms" className="hover:text-foreground/70">
          Terms
        </Link>
      </div>
      <p className="px-3 text-[10px] leading-snug text-foreground/30">
        Brand logos are trademarks of their respective owners, shown for
        identification only.
      </p>
    </>
  );
}

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, theme, cookieStore] = await Promise.all([
    auth(),
    getTheme(),
    cookies(),
  ]);

  const isDemo = isDemoEmail(session?.user?.email);
  const hasRealSession = !!cookieStore.get("kin-return-session")?.value;

  // Resolve the user's view preference. Fall back to full view if we can't
  // load the user record for any reason (shouldn't happen post-registration).
  let showFullApp = true;
  if (session?.user?.id) {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { showFullApp: true },
    });
    if (user) showFullApp = user.showFullApp;
  }

  const nav = showFullApp ? FULL_NAV : FOCUSED_NAV;
  const tabs = showFullApp ? FULL_TABS : FOCUSED_TABS;
  const homeHref = showFullApp ? "/dashboard" : "/this-week";

  const footer = (
    <NavFooter email={session?.user?.email} theme={theme} isDemo={isDemo} />
  );

  return (
    <div className="flex min-h-screen flex-col lg:h-screen lg:overflow-hidden">
      {isDemo && <DemoBanner hasRealSession={hasRealSession} />}
      <MobileNav items={nav} footer={footer} homeHref={homeHref} />
      <div className="flex flex-1 lg:overflow-hidden">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-foreground/10 bg-surface/60 p-5 backdrop-blur lg:flex lg:overflow-y-auto">
          <Link href={homeHref} className="mb-8 flex items-center gap-2 px-1">
            <KinLogo variant="icon" size={32} />
            <span className="font-display text-2xl font-medium tracking-tight text-foreground">
              Kin
            </span>
          </Link>

          <nav className="space-y-1">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block rounded-xl px-3 py-2 text-sm font-semibold text-foreground/70 transition hover:bg-hover/60 hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-auto space-y-2 border-t border-foreground/10 pt-4">
            {footer}
          </div>
        </aside>

        <main className="flex-1 px-4 pb-28 pt-6 lg:overflow-y-auto lg:px-10 lg:py-10">
          {children}
        </main>
      </div>
      <MobileTabBar tabs={tabs} />
      <ServiceWorkerRegistrar />
    </div>
  );
}
