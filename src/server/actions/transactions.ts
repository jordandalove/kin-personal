"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { evaluateRules } from "@/lib/rules";

const transactionSchema = z.object({
  categoryId: z.string().min(1, "Pick a category"),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  type: z.enum(["INCOME", "EXPENSE"]),
  date: z.coerce.date(),
  description: z.string().trim().max(200).optional().or(z.literal("")),
});

export type TxActionState = { error?: string; fieldErrors?: Record<string, string> } | undefined;

function parseForm(formData: FormData) {
  return transactionSchema.safeParse({
    categoryId: formData.get("categoryId"),
    amount: formData.get("amount"),
    type: formData.get("type"),
    date: formData.get("date"),
    description: formData.get("description") || undefined,
  });
}

export async function createTransactionAction(
  _prev: TxActionState,
  formData: FormData
): Promise<TxActionState> {
  const { householdId, userId } = await requireHousehold();
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const category = await prisma.category.findFirst({
    where: { id: parsed.data.categoryId, householdId },
  });
  if (!category) return { error: "Category not found" };

  const rules = await prisma.transactionRule.findMany({
    where: { householdId, enabled: true },
  });
  const evaluated = evaluateRules(
    {
      description: parsed.data.description || null,
      amount: parsed.data.amount,
      type: parsed.data.type,
    },
    rules
  );

  let finalCategoryId = parsed.data.categoryId;
  if (evaluated?.categoryId) {
    const owned = await prisma.category.findFirst({
      where: { id: evaluated.categoryId, householdId },
    });
    if (owned) finalCategoryId = owned.id;
  }
  const finalDescription =
    evaluated?.description ?? (parsed.data.description || null);

  await prisma.transaction.create({
    data: {
      householdId,
      enteredByUserId: userId,
      categoryId: finalCategoryId,
      amount: parsed.data.amount,
      type: parsed.data.type,
      date: parsed.data.date,
      description: finalDescription,
    },
  });

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  return undefined;
}

export async function updateTransactionAction(
  id: string,
  _prev: TxActionState,
  formData: FormData
): Promise<TxActionState> {
  const { householdId } = await requireHousehold();
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const existing = await prisma.transaction.findFirst({
    where: { id, householdId },
  });
  if (!existing) return { error: "Not found" };

  await prisma.transaction.update({
    where: { id },
    data: {
      categoryId: parsed.data.categoryId,
      amount: parsed.data.amount,
      type: parsed.data.type,
      date: parsed.data.date,
      description: parsed.data.description || null,
    },
  });

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  redirect("/transactions");
}

export async function deleteTransactionAction(id: string) {
  const { householdId } = await requireHousehold();
  await prisma.transaction.deleteMany({ where: { id, householdId } });
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
}
