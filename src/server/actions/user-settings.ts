"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { analyzePayHistory } from "@/server/queries/pay-analysis";

const settingsSchema = z.object({
  weekStartDay: z.coerce.number().int().min(0).max(6),
  cycleKind: z.enum(["WEEKLY", "BIWEEKLY", "SEMIMONTHLY", "MONTHLY"]),
  cycleAnchorDate: z.union([z.coerce.date(), z.literal("")]).optional(),
  otpEnabled: z.coerce.boolean().optional(),
  monthlySavingsTarget: z.union([z.coerce.number().nonnegative(), z.literal("")]).optional(),
});

export type SettingsActionState = { error?: string; ok?: boolean } | undefined;

export async function updateSettingsAction(
  _prev: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const userId = await requireUserId();
  const parsed = settingsSchema.safeParse({
    weekStartDay: formData.get("weekStartDay"),
    cycleKind: formData.get("cycleKind"),
    cycleAnchorDate: formData.get("cycleAnchorDate") || undefined,
    otpEnabled: formData.get("otpEnabled") === "on",
    monthlySavingsTarget:
      formData.get("monthlySavingsTarget") !== null &&
      formData.get("monthlySavingsTarget") !== ""
        ? formData.get("monthlySavingsTarget")
        : undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const anchor =
    parsed.data.cycleAnchorDate instanceof Date
      ? parsed.data.cycleAnchorDate
      : null;

  const target =
    typeof parsed.data.monthlySavingsTarget === "number"
      ? parsed.data.monthlySavingsTarget
      : null;

  await prisma.user.update({
    where: { id: userId },
    data: {
      weekStartDay: parsed.data.weekStartDay,
      cycleKind: parsed.data.cycleKind,
      cycleAnchorDate: anchor,
      otpEnabled: parsed.data.otpEnabled ?? false,
      monthlySavingsTarget: target,
    },
  });

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/upcoming");
  revalidatePath("/budgets");
  return { ok: true };
}

/** Returns suggested settings without saving. UI can preview + let the user accept. */
export async function analyzeSettingsAction() {
  const userId = await requireUserId();
  return await analyzePayHistory(userId);
}
