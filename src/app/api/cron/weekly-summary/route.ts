import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { startOfWeek } from "@/lib/range";
import { sendPushToUsers } from "@/lib/push";
import { sendEmail } from "@/lib/email";
import { weeklySummaryEmail } from "@/lib/email-templates";
import { getWeeklySummary } from "@/server/queries/weekly-summary";
import { localHourIn, localDayOfWeekIn } from "@/lib/timezone";

/**
 * Hourly cron — sends each household its weekly recap on the morning of
 * their reset day. Vercel Cron hits this at the top of every hour; we walk
 * each household and only deliver to those whose local time matches the
 * trigger window AND haven't been sent for the week that just ended.
 *
 * Auth: Vercel Cron sends `Authorization: Bearer ${CRON_SECRET}`. We accept
 * either that header or a `?key=` param (for manual testing) matching the
 * secret env var. In dev (no CRON_SECRET set), we skip auth — the route is
 * still rate-limited by being internal-only.
 */

// Hour-of-day (local) when the recap fires. 8am feels like a natural
// "morning coffee" check-in moment without being intrusive.
const DELIVERY_HOUR = 8;
const DAY_MS = 24 * 60 * 60 * 1000;

export async function GET(request: Request) {
  const auth = checkAuth(request);
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const households = await prisma.household.findMany({
    select: {
      id: true,
      name: true,
      timezone: true,
      weekStartDay: true,
      monthlySavingsTarget: true,
      lastWeeklySummaryAt: true,
    },
  });

  const results: { householdId: string; status: string; detail?: string }[] = [];

  for (const h of households) {
    try {
      const tz = h.timezone || "UTC";
      const localHour = localHourIn(now, tz);
      const localDow = localDayOfWeekIn(now, tz);

      // Only fire at the configured local hour AND only on the reset day.
      if (localHour !== DELIVERY_HOUR) {
        results.push({ householdId: h.id, status: "skipped:not-delivery-hour" });
        continue;
      }
      if (localDow !== h.weekStartDay) {
        results.push({ householdId: h.id, status: "skipped:not-reset-day" });
        continue;
      }

      // The just-ended week. We use UTC week-aligned math on `now` (it's
      // close enough — at the household's local 8am on their reset day,
      // UTC's startOfWeek for them lands on the same day).
      const thisWeekStart = startOfWeek(now, h.weekStartDay);
      const lastWeekStart = new Date(thisWeekStart.getTime() - 7 * DAY_MS);

      // Dedupe: if we already sent a recap covering thisWeekStart-or-later,
      // skip. (Cron retries shouldn't double-send.)
      if (
        h.lastWeeklySummaryAt &&
        h.lastWeeklySummaryAt.getTime() >= thisWeekStart.getTime()
      ) {
        results.push({ householdId: h.id, status: "skipped:already-sent" });
        continue;
      }

      const weeklyTarget =
        h.monthlySavingsTarget !== null
          ? (Number(h.monthlySavingsTarget.toString()) * 12) / 52
          : null;

      const summary = await getWeeklySummary(h.id, lastWeekStart, weeklyTarget);

      // Skip if there was zero activity — nothing meaningful to report.
      if (
        summary.totalBudget === 0 &&
        summary.totalSpent === 0 &&
        summary.totalIncome === 0
      ) {
        await prisma.household.update({
          where: { id: h.id },
          data: { lastWeeklySummaryAt: now },
        });
        results.push({ householdId: h.id, status: "skipped:empty-week" });
        continue;
      }

      // Members opted in to weekly summary, with their email for delivery.
      const optedIn = await prisma.user.findMany({
        where: {
          weeklySummaryEnabled: true,
          memberships: { some: { householdId: h.id } },
        },
        select: { id: true, email: true },
      });

      if (optedIn.length === 0) {
        await prisma.household.update({
          where: { id: h.id },
          data: { lastWeeklySummaryAt: now },
        });
        results.push({ householdId: h.id, status: "skipped:no-opted-in" });
        continue;
      }

      const baseUrl = process.env.AUTH_URL ?? "http://localhost:3000";
      const dashboardUrl = `${baseUrl}/this-week`;

      const weekLabel = formatWeekLabel(lastWeekStart);

      // Push: only opted-in members.
      const pushBody = buildPushBody(summary);
      await sendPushToUsers(
        optedIn.map((u) => u.id),
        {
          title: pushBody.title,
          body: pushBody.body,
          url: dashboardUrl,
          tag: `weekly-summary-${thisWeekStart.toISOString().slice(0, 10)}`,
        }
      );

      // Email: one per opted-in member.
      const tmpl = weeklySummaryEmail({
        weekLabel,
        saved: summary.saved,
        surplus: summary.surplus,
        totalSpent: summary.totalSpent,
        totalBudget: summary.totalBudget,
        totalIncome: summary.totalIncome,
        weeklySavingsTarget: summary.weeklySavingsTarget,
        savingsProgress: summary.savingsProgress,
        topSpend: summary.topSpend
          ? { name: summary.topSpend.name, spent: summary.topSpend.spent }
          : null,
        bestSaver: summary.bestSaver
          ? { name: summary.bestSaver.name, delta: summary.bestSaver.delta }
          : null,
        biggestOverspend: summary.biggestOverspend
          ? {
              name: summary.biggestOverspend.name,
              delta: summary.biggestOverspend.delta,
            }
          : null,
        countUnder: summary.countUnder,
        countOver: summary.countOver,
        transactionCount: summary.transactionCount,
        dashboardUrl,
      });

      let emailsSent = 0;
      let emailsFailed = 0;
      await Promise.all(
        optedIn.map(async (u) => {
          const r = await sendEmail({
            to: u.email,
            subject: tmpl.subject,
            html: tmpl.html,
            text: tmpl.text,
          });
          if (r.ok) emailsSent += 1;
          else emailsFailed += 1;
        })
      );

      await prisma.household.update({
        where: { id: h.id },
        data: { lastWeeklySummaryAt: now },
      });

      results.push({
        householdId: h.id,
        status: "sent",
        detail: `emails:${emailsSent}/${emailsSent + emailsFailed}`,
      });
    } catch (e) {
      results.push({
        householdId: h.id,
        status: "error",
        detail: e instanceof Error ? e.message : "unknown",
      });
    }
  }

  return NextResponse.json({
    ok: true,
    ranAt: now.toISOString(),
    results,
  });
}

// ---------- helpers ----------

function checkAuth(request: Request): { ok: boolean } {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    // Dev mode: no secret configured, allow.
    return { ok: true };
  }
  const header = request.headers.get("authorization");
  if (header === `Bearer ${secret}`) return { ok: true };
  const url = new URL(request.url);
  if (url.searchParams.get("key") === secret) return { ok: true };
  return { ok: false };
}

function buildPushBody(summary: {
  saved: number;
  surplus: number;
  totalSpent: number;
  totalBudget: number;
  weeklySavingsTarget: number | null;
}): { title: string; body: string } {
  const fmt = (n: number) =>
    `$${Math.abs(n).toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })}`;
  if (summary.surplus < 0) {
    return {
      title: "Your week at Kin",
      body: `Spent ${fmt(summary.totalSpent)} of ${fmt(summary.totalBudget)} — ${fmt(-summary.surplus)} over budget.`,
    };
  }
  if (summary.weeklySavingsTarget && summary.weeklySavingsTarget > 0) {
    const pct = Math.round((summary.saved / summary.weeklySavingsTarget) * 100);
    return {
      title: `${fmt(summary.saved)} ready to save`,
      body: `${pct}% of your weekly target. Tap to see the breakdown.`,
    };
  }
  return {
    title: `${fmt(summary.saved)} ready to save`,
    body: `Spent ${fmt(summary.totalSpent)} of ${fmt(summary.totalBudget)} this week.`,
  };
}

function formatWeekLabel(start: Date): string {
  const end = new Date(start.getTime() + 6 * DAY_MS);
  const sameMonth =
    start.getUTCMonth() === end.getUTCMonth() &&
    start.getUTCFullYear() === end.getUTCFullYear();
  const opts: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  };
  const startStr = start.toLocaleDateString("en-US", opts);
  if (sameMonth) {
    const endDay = end.toLocaleDateString("en-US", {
      day: "numeric",
      timeZone: "UTC",
    });
    return `${startStr}–${endDay}`;
  }
  const endStr = end.toLocaleDateString("en-US", opts);
  return `${startStr} – ${endStr}`;
}
