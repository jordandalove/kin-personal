"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { analyzePayHistory } from "@/server/queries/pay-analysis";

// Household-wide settings (budgeting cadence, savings target).
const householdSettingsSchema = z.object({
  weekStartDay: z.coerce.number().int().min(0).max(6),
  cycleKind: z.enum(["WEEKLY", "BIWEEKLY", "SEMIMONTHLY", "MONTHLY"]),
  cycleAnchorDate: z.union([z.coerce.date(), z.literal("")]).optional(),
  monthlySavingsTarget: z.union([z.coerce.number().nonnegative(), z.literal("")]).optional(),
  timezone: z.string().min(1).max(64),
});

// Per-user settings (just OTP for now).
const userSettingsSchema = z.object({
  otpEnabled: z.coerce.boolean().optional(),
});

export type SettingsActionState = { error?: string; ok?: boolean } | undefined;

export async function updateSettingsAction(
  _prev: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const { householdId, userId } = await requireHousehold();

  const householdParsed = householdSettingsSchema.safeParse({
    weekStartDay: formData.get("weekStartDay"),
    cycleKind: formData.get("cycleKind"),
    cycleAnchorDate: formData.get("cycleAnchorDate") || undefined,
    monthlySavingsTarget:
      formData.get("monthlySavingsTarget") !== null &&
      formData.get("monthlySavingsTarget") !== ""
        ? formData.get("monthlySavingsTarget")
        : undefined,
    timezone: formData.get("timezone") ?? "America/Los_Angeles",
  });
  const userParsed = userSettingsSchema.safeParse({
    otpEnabled: formData.get("otpEnabled") === "on",
  });
  if (!householdParsed.success) {
    return { error: householdParsed.error.issues[0]?.message ?? "Invalid input" };
  }
  if (!userParsed.success) {
    return { error: userParsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const anchor =
    householdParsed.data.cycleAnchorDate instanceof Date
      ? householdParsed.data.cycleAnchorDate
      : null;

  const target =
    typeof householdParsed.data.monthlySavingsTarget === "number"
      ? householdParsed.data.monthlySavingsTarget
      : null;

  await prisma.$transaction([
    prisma.household.update({
      where: { id: householdId },
      data: {
        weekStartDay: householdParsed.data.weekStartDay,
        cycleKind: householdParsed.data.cycleKind,
        cycleAnchorDate: anchor,
        monthlySavingsTarget: target,
        timezone: householdParsed.data.timezone,
      },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { otpEnabled: userParsed.data.otpEnabled ?? false },
    }),
  ]);

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/upcoming");
  revalidatePath("/budgets");
  return { ok: true };
}

/** Returns suggested settings without saving. UI can preview + let the user accept. */
export async function analyzeSettingsAction() {
  const { householdId } = await requireHousehold();
  return await analyzePayHistory(householdId);
}

/** Toggle the current user's view mode. Called from /settings. */
export async function toggleViewModeAction(showFullApp: boolean) {
  const { userId } = await requireHousehold();
  await prisma.user.update({
    where: { id: userId },
    data: { showFullApp },
  });
  revalidatePath("/settings");
  revalidatePath("/", "layout");
}

/** Toggle the current user's dashboard layout: hero vs grouped grid. */
export async function toggleDashboardViewAction(showGroupedDashboard: boolean) {
  const { userId } = await requireHousehold();
  await prisma.user.update({
    where: { id: userId },
    data: { showGroupedDashboard },
  });
  revalidatePath("/this-week");
  revalidatePath("/dashboard");
}

/** Toggle whether the current user receives the weekly recap (push + email). */
export async function toggleWeeklySummaryAction(weeklySummaryEnabled: boolean) {
  const { userId } = await requireHousehold();
  await prisma.user.update({
    where: { id: userId },
    data: { weeklySummaryEnabled },
  });
  revalidatePath("/settings");
}
