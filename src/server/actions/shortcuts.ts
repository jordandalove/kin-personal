"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

/**
 * Generate a new iOS-Shortcut token for the current user. Replaces any
 * existing token (rotates). The raw token is only ever returned on
 * generation — it's stored in the DB as-is (not hashed) because it's used
 * as Bearer auth and we need to match exact-value on every request. This
 * matches how API keys are typically handled.
 */
export async function generateShortcutTokenAction() {
  const userId = await requireUserId();
  // 32 bytes base64url = 43 chars. Plenty of entropy.
  const token = randomBytes(32).toString("base64url");
  await prisma.user.update({
    where: { id: userId },
    data: { shortcutToken: token },
  });
  revalidatePath("/settings/shortcuts");
  return { token };
}

export async function revokeShortcutTokenAction() {
  const userId = await requireUserId();
  await prisma.user.update({
    where: { id: userId },
    data: { shortcutToken: null },
  });
  revalidatePath("/settings/shortcuts");
}
