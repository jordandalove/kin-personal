"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { generateInboundToken } from "@/lib/inbound-email";

export async function regenerateInboundEmailTokenAction() {
  const { householdId, role } = await requireHousehold();
  if (role !== "OWNER") throw new Error("Only the household owner can rotate the inbound address");
  await prisma.household.update({
    where: { id: householdId },
    data: { inboundEmailToken: generateInboundToken() },
  });
  revalidatePath("/settings/accounts");
}

export async function disableInboundEmailAction() {
  const { householdId, role } = await requireHousehold();
  if (role !== "OWNER") throw new Error("Only the household owner can disable the inbound address");
  await prisma.household.update({
    where: { id: householdId },
    data: { inboundEmailToken: null },
  });
  revalidatePath("/settings/accounts");
}
