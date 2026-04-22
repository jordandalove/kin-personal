"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import type { TxActionState } from "@/server/actions/transactions";

const scheduledSchema = z.object({
  categoryId: z.string().min(1, "Pick a category"),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  type: z.enum(["INCOME", "EXPENSE"]),
  dueDate: z.coerce.date(),
  description: z.string().trim().max(200).optional().or(z.literal("")),
});

export type ScheduledActionState = TxActionState;

function parseForm(formData: FormData) {
  return scheduledSchema.safeParse({
    categoryId: formData.get("categoryId"),
    amount: formData.get("amount"),
    type: formData.get("type"),
    dueDate: formData.get("date"),
    description: formData.get("description") || undefined,
  });
}

export async function createScheduledAction(
  _prev: ScheduledActionState,
  formData: FormData
): Promise<ScheduledActionState> {
  const { householdId } = await requireHousehold();
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const category = await prisma.category.findFirst({
    where: { id: parsed.data.categoryId, householdId },
  });
  if (!category) return { error: "Category not found" };

  await prisma.scheduled.create({
    data: {
      householdId,
      categoryId: parsed.data.categoryId,
      amount: parsed.data.amount,
      type: parsed.data.type,
      dueDate: parsed.data.dueDate,
      description: parsed.data.description || null,
    },
  });

  revalidatePath("/upcoming");
  return undefined;
}

export async function updateScheduledAction(
  id: string,
  _prev: ScheduledActionState,
  formData: FormData
): Promise<ScheduledActionState> {
  const { householdId } = await requireHousehold();
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const existing = await prisma.scheduled.findFirst({
    where: { id, householdId },
  });
  if (!existing) return { error: "Not found" };

  await prisma.scheduled.update({
    where: { id },
    data: {
      categoryId: parsed.data.categoryId,
      amount: parsed.data.amount,
      type: parsed.data.type,
      dueDate: parsed.data.dueDate,
      description: parsed.data.description || null,
    },
  });

  revalidatePath("/upcoming");
  redirect("/upcoming");
}

export async function deleteScheduledAction(id: string) {
  const { householdId } = await requireHousehold();
  await prisma.scheduled.deleteMany({ where: { id, householdId } });
  revalidatePath("/upcoming");
}

export async function markScheduledPaidAction(id: string) {
  const { householdId, userId } = await requireHousehold();

  const scheduled = await prisma.scheduled.findFirst({
    where: { id, householdId },
  });
  if (!scheduled) return;

  await prisma.$transaction([
    prisma.transaction.create({
      data: {
        householdId,
        enteredByUserId: userId,
        categoryId: scheduled.categoryId,
        amount: scheduled.amount,
        type: scheduled.type,
        date: new Date(),
        description: scheduled.description,
      },
    }),
    prisma.scheduled.delete({ where: { id } }),
  ]);

  revalidatePath("/upcoming");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
}

const predictionConfirmSchema = z.object({
  categoryId: z.string().min(1),
  amount: z.coerce.number().positive(),
  type: z.enum(["INCOME", "EXPENSE"]),
  description: z.string().trim().max(200).optional().or(z.literal("")),
});

export async function confirmPredictionAction(formData: FormData) {
  const { householdId, userId } = await requireHousehold();
  const parsed = predictionConfirmSchema.safeParse({
    categoryId: formData.get("categoryId"),
    amount: formData.get("amount"),
    type: formData.get("type"),
    description: formData.get("description") || undefined,
  });
  if (!parsed.success) return;

  const category = await prisma.category.findFirst({
    where: { id: parsed.data.categoryId, householdId },
  });
  if (!category) return;

  await prisma.transaction.create({
    data: {
      householdId,
      enteredByUserId: userId,
      categoryId: parsed.data.categoryId,
      amount: parsed.data.amount,
      type: parsed.data.type,
      date: new Date(),
      description: parsed.data.description || null,
    },
  });

  revalidatePath("/upcoming");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
}
