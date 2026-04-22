import Link from "next/link";
import { Plus } from "lucide-react";
import { requireHousehold } from "@/lib/session";
import { parseRange } from "@/lib/range";
import { getHouseholdSettings } from "@/lib/user-settings";
import { getUpcoming } from "@/server/queries/upcoming";
import { RangeSwitcher } from "@/components/range-switcher";
import { UpcomingItem } from "@/components/upcoming-item";

export default async function UpcomingPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; value?: string }>;
}) {
  const { householdId } = await requireHousehold();
  const [sp, settings] = await Promise.all([
    searchParams,
    getHouseholdSettings(householdId),
  ]);
  const range = parseRange(sp, settings.weekStartDay);
  const { scheduled, predicted } = await getUpcoming(householdId, range);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-foreground lg:text-4xl">
            Upcoming
          </h1>
          <p className="mt-1 text-sm text-foreground/60">
            What&rsquo;s expected to hit — predicted from history or scheduled
            by you.
          </p>
        </div>
        <RangeSwitcher weekStartDay={settings.weekStartDay} />
      </header>

      <div className="flex justify-end">
        <Link
          href="/upcoming/new"
          className="inline-flex items-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-sm font-semibold text-cream shadow-sm transition-all hover:bg-terracotta/90 active:scale-[0.98]"
        >
          <Plus size={16} aria-hidden />
          Schedule
        </Link>
      </div>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-foreground">
              Scheduled by you
            </h2>
            <p className="text-xs text-foreground/50">
              {scheduled.length === 0
                ? "Nothing scheduled in this range."
                : `${scheduled.length} item${scheduled.length === 1 ? "" : "s"} coming up`}
            </p>
          </div>
        </div>
        {scheduled.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-foreground/20 bg-surface/40 px-6 py-10 text-center text-sm text-foreground/50">
            Nothing scheduled in this range.{" "}
            <Link
              href="/upcoming/new"
              className="font-semibold text-terracotta hover:underline"
            >
              Schedule one
            </Link>
            .
          </div>
        ) : (
          <ul className="divide-y divide-foreground/10 overflow-hidden rounded-3xl border border-foreground/10 bg-surface/80 backdrop-blur">
            {scheduled.map((item) => (
              <UpcomingItem key={item.id} item={item} />
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-4">
          <h2 className="font-display text-xl font-semibold text-foreground">
            Predicted from your history
          </h2>
          <p className="text-xs text-foreground/50">
            Recurring charges we&rsquo;ve seen in prior months that
            haven&rsquo;t hit yet in this range.
          </p>
        </div>
        {predicted.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-foreground/20 bg-surface/40 px-6 py-10 text-center text-sm text-foreground/50">
            Nothing predicted yet — either everything&rsquo;s already posted or
            we need a couple more months of history.
          </div>
        ) : (
          <ul className="divide-y divide-foreground/10 overflow-hidden rounded-3xl border border-foreground/10 bg-surface/80 backdrop-blur">
            {predicted.map((item) => (
              <UpcomingItem key={item.id} item={item} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
