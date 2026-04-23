import Link from "next/link";
import { Building2, ChevronRight, Wand2, Users, Smartphone } from "lucide-react";
import { requireHousehold } from "@/lib/session";
import { getHouseholdSettings } from "@/lib/user-settings";
import { prisma } from "@/lib/prisma";
import { SettingsForm } from "@/components/settings-form";
import { ViewModeToggle } from "@/components/view-mode-toggle";
import { PushPermissionCard } from "@/components/push-permission-card";
import { WeeklySummaryToggle } from "@/components/weekly-summary-toggle";

export default async function SettingsPage() {
  const { householdId, userId } = await requireHousehold();
  const [householdSettings, user] = await Promise.all([
    getHouseholdSettings(householdId),
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        otpEnabled: true,
        showFullApp: true,
        weeklySummaryEnabled: true,
      },
    }),
  ]);
  const settings = {
    ...householdSettings,
    otpEnabled: user?.otpEnabled ?? false,
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <h1 className="font-display text-3xl font-medium tracking-tight text-foreground lg:text-4xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-foreground/60">
          Tune how Kin bucketizes your money. If you get paid on Fridays and
          want your budget week to start on Saturday, set it up here.
        </p>
      </header>

      <div className="space-y-3">
        <Link
          href="/settings/household"
          className="flex items-center gap-3 rounded-3xl border border-foreground/10 bg-surface/80 p-5 backdrop-blur transition hover:bg-hover/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-hover/60 text-foreground/70">
            <Users size={18} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">
              Household
            </p>
            <p className="text-xs text-foreground/50">
              Invite your partner · Manage members · Household name
            </p>
          </div>
          <ChevronRight size={18} className="text-foreground/30" aria-hidden />
        </Link>

        <Link
          href="/settings/accounts"
          className="flex items-center gap-3 rounded-3xl border border-foreground/10 bg-surface/80 p-5 backdrop-blur transition hover:bg-hover/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-hover/60 text-foreground/70">
            <Building2 size={18} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">
              Connected accounts
            </p>
            <p className="text-xs text-foreground/50">
              Link bank accounts via Plaid · Email instant notifications
            </p>
          </div>
          <ChevronRight size={18} className="text-foreground/30" aria-hidden />
        </Link>

        <Link
          href="/settings/shortcuts"
          className="flex items-center gap-3 rounded-3xl border border-foreground/10 bg-surface/80 p-5 backdrop-blur transition hover:bg-hover/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-hover/60 text-foreground/70">
            <Smartphone size={18} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">
              Phone shortcut
            </p>
            <p className="text-xs text-foreground/50">
              Log OnePay charges from your phone while Plaid approval is pending
            </p>
          </div>
          <ChevronRight size={18} className="text-foreground/30" aria-hidden />
        </Link>

        <Link
          href="/settings/rules"
          className="flex items-center gap-3 rounded-3xl border border-foreground/10 bg-surface/80 p-5 backdrop-blur transition hover:bg-hover/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-hover/60 text-foreground/70">
            <Wand2 size={18} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">
              All rules
            </p>
            <p className="text-xs text-foreground/50">
              Manage every auto-categorization rule. Add quick rules from any
              category page.
            </p>
          </div>
          <ChevronRight size={18} className="text-foreground/30" aria-hidden />
        </Link>
      </div>

      <section>
        <h2 className="font-display mb-3 text-lg font-semibold text-foreground">
          Your view
        </h2>
        <ViewModeToggle initialValue={user?.showFullApp ?? true} />
      </section>

      <section>
        <h2 className="font-display mb-3 text-lg font-semibold text-foreground">
          Notifications
        </h2>
        <div className="space-y-3">
          <PushPermissionCard />
          <WeeklySummaryToggle
            initialEnabled={user?.weeklySummaryEnabled ?? true}
          />
        </div>
      </section>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <SettingsForm initial={settings} />
      </section>

      <section className="rounded-3xl border border-dashed border-foreground/15 bg-input/30 p-5 text-sm text-foreground/70">
        <p className="mb-1 font-semibold text-foreground">How this is used</p>
        <ul className="list-inside list-disc space-y-1 text-foreground/60">
          <li>
            Week ranges everywhere (dashboard, transactions, upcoming) start on
            your chosen day.
          </li>
          <li>
            Weekly budgets (on the Budgets page) use the same week boundaries.
          </li>
          <li>
            &ldquo;Auto-detect&rdquo; looks at your most frequent income stream
            over the past 6 months to guess your cadence.
          </li>
        </ul>
      </section>
    </div>
  );
}
