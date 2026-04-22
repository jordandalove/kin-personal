import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { evaluateRules } from "@/lib/rules";
import { startOfMonth } from "@/lib/month";
import { startOfWeek } from "@/lib/range";
import { sendPushToHousehold } from "@/lib/push";

/**
 * iOS Shortcut → transaction ingest.
 *
 * POST /api/shortcut-ingest
 * Headers: Authorization: Bearer <user.shortcutToken>
 * Body: { amount: string|number, merchant?: string, description?: string, date?: string }
 *
 * Response on success:
 *   200 { ok, amount, category, categoryColor, merchant, remainingBudget, remainingBudgetLabel, message }
 *
 * The response shape is what the Shortcut displays back to the user as an
 * iOS notification: "Spent $15.42 at Starbucks — $42 left this week in Coffee."
 */

const bodySchema = z.object({
  amount: z.coerce.number().positive(),
  merchant: z.string().trim().max(120).optional().or(z.literal("")),
  description: z.string().trim().max(200).optional().or(z.literal("")),
  // ISO string; defaults to now
  date: z.string().optional(),
});

function unauthorized() {
  return NextResponse.json({ error: "unauthorized" }, { status: 401 });
}

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

function formatMoney(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: n < 10 ? 2 : 0,
  }).format(n);
}

export async function POST(req: Request) {
  const authHeader = req.headers.get("authorization") ?? "";
  const m = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!m) return unauthorized();
  const token = m[1].trim();
  if (!token) return unauthorized();

  const user = await prisma.user.findUnique({
    where: { shortcutToken: token },
    include: { memberships: { take: 1 } },
  });
  if (!user || user.memberships.length === 0) return unauthorized();
  const householdId = user.memberships[0].householdId;

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return badRequest("invalid json");
  }
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return badRequest(parsed.error.issues[0]?.message ?? "invalid body");
  }

  const { amount, merchant, description, date } = parsed.data;
  const txDate = date ? new Date(date) : new Date();
  if (isNaN(txDate.getTime())) return badRequest("invalid date");

  // Load categories for rule resolution + fallback.
  const categories = await prisma.category.findMany({ where: { householdId } });
  const fallback =
    categories.find((c) => c.name.toLowerCase() === "other") ??
    categories.find((c) => !c.isIncome);
  if (!fallback) return badRequest("no fallback category");

  const initialDescription = (merchant || description || "").trim() || null;

  const rules = await prisma.transactionRule.findMany({
    where: { householdId, enabled: true },
  });
  const ruleHit = evaluateRules(
    {
      description: initialDescription,
      merchantName: merchant || null,
      amount,
      type: "EXPENSE",
    },
    rules
  );
  const ownsCategory = (id: string) => categories.some((c) => c.id === id);
  const categoryId =
    ruleHit?.categoryId && ownsCategory(ruleHit.categoryId)
      ? ruleHit.categoryId
      : fallback.id;
  const finalDescription =
    ruleHit?.description ?? initialDescription ?? fallback.name;

  const category = categories.find((c) => c.id === categoryId) ?? fallback;

  const tx = await prisma.transaction.create({
    data: {
      householdId,
      enteredByUserId: user.id,
      categoryId,
      amount,
      type: "EXPENSE",
      date: txDate,
      description: finalDescription,
      merchantName: merchant || null,
      source: "MANUAL",
      pending: false,
    },
  });

  // Compute budget remaining for this category, this period.
  // We try weekly first (since the user's OnePay use case is weekly); if no
  // weekly budget, fall back to monthly.
  const household = await prisma.household.findUnique({
    where: { id: householdId },
    select: { weekStartDay: true },
  });
  const weekStartDay = household?.weekStartDay ?? 1;

  const weekStart = startOfWeek(txDate, weekStartDay);
  const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
  const monthStart = startOfMonth(txDate);
  const monthEnd = new Date(
    Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 1)
  );

  const [weeklyBudget, monthlyBudget, weekSpend, monthSpend] =
    await Promise.all([
      prisma.budget.findFirst({
        where: {
          householdId,
          categoryId,
          scope: "WEEKLY",
          month: weekStart,
        },
      }),
      prisma.budget.findFirst({
        where: {
          householdId,
          categoryId,
          scope: "MONTHLY",
          month: monthStart,
        },
      }),
      prisma.transaction.aggregate({
        where: {
          householdId,
          categoryId,
          type: "EXPENSE",
          date: { gte: weekStart, lt: weekEnd },
        },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: {
          householdId,
          categoryId,
          type: "EXPENSE",
          date: { gte: monthStart, lt: monthEnd },
        },
        _sum: { amount: true },
      }),
    ]);

  let remainingBudget: number | null = null;
  let remainingBudgetLabel: string | null = null;
  if (weeklyBudget) {
    const spent = Number(weekSpend._sum.amount?.toString() ?? "0");
    remainingBudget = Number(weeklyBudget.amount.toString()) - spent;
    remainingBudgetLabel = "this week";
  } else if (monthlyBudget) {
    const spent = Number(monthSpend._sum.amount?.toString() ?? "0");
    remainingBudget = Number(monthlyBudget.amount.toString()) - spent;
    remainingBudgetLabel = "this month";
  }

  const merchantLabel = merchant || category.name;
  let message = `Logged ${formatMoney(amount)} at ${merchantLabel} → ${category.name}.`;
  if (remainingBudget !== null && remainingBudgetLabel) {
    if (remainingBudget >= 0) {
      message = `Spent ${formatMoney(amount)} at ${merchantLabel} — ${formatMoney(
        remainingBudget
      )} left ${remainingBudgetLabel} in ${category.name}.`;
    } else {
      message = `Spent ${formatMoney(amount)} at ${merchantLabel} — ${formatMoney(
        Math.abs(remainingBudget)
      )} over ${remainingBudgetLabel} in ${category.name}.`;
    }
  }

  // Fan out a Web Push to other household members (not the sender — their
  // phone already shows a native iOS notification from the Shortcut itself).
  const pushTitle = `${user.name ?? "Someone"} spent ${formatMoney(amount)}`;
  const pushBody =
    remainingBudget !== null && remainingBudgetLabel
      ? `at ${merchantLabel} · ${
          remainingBudget >= 0
            ? `${formatMoney(remainingBudget)} left ${remainingBudgetLabel} in ${category.name}`
            : `${formatMoney(Math.abs(remainingBudget))} over ${remainingBudgetLabel} in ${category.name}`
        }`
      : `at ${merchantLabel} → ${category.name}`;

  sendPushToHousehold(
    householdId,
    {
      title: pushTitle,
      body: pushBody,
      url: "/this-week",
      tag: `tx-${tx.id}`,
    },
    { excludeUserId: user.id }
  ).catch(() => {
    // Best-effort — never block the response on push failure.
  });

  return NextResponse.json({
    ok: true,
    transactionId: tx.id,
    amount,
    category: category.name,
    categoryColor: category.color,
    merchant: merchant || null,
    remainingBudget,
    remainingBudgetLabel,
    message,
  });
}
