"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { generateInboundToken } from "@/lib/inbound-email";

export async function regenerateInboundEmailTokenAction() {
  const userId = await requireUserId();
  await prisma.user.update({
    where: { id: userId },
    data: { inboundEmailToken: generateInboundToken() },
  });
  revalidatePath("/settings/accounts");
}

export async function disableInboundEmailAction() {
  const userId = await requireUserId();
  await prisma.user.update({
    where: { id: userId },
    data: { inboundEmailToken: null },
  });
  revalidatePath("/settings/accounts");
}
