"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(40),
  icon: z.string().trim().max(8).optional().or(z.literal("")),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Pick a color")
    .optional()
    .or(z.literal("")),
  isIncome: z.coerce.boolean(),
});

export type CategoryActionState =
  | { error?: string; ok?: boolean }
  | undefined;

function parseForm(formData: FormData) {
  return categorySchema.safeParse({
    name: formData.get("name"),
    icon: formData.get("icon") || undefined,
    color: formData.get("color") || undefined,
    isIncome: formData.get("isIncome") === "true",
  });
}

export async function createCategoryAction(
  _prev: CategoryActionState,
  formData: FormData
): Promise<CategoryActionState> {
  const userId = await requireUserId();
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  try {
    await prisma.category.create({
      data: {
        userId,
        name: parsed.data.name,
        icon: parsed.data.icon || null,
        color: parsed.data.color || null,
        isIncome: parsed.data.isIncome,
      },
    });
  } catch (e) {
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === "P2002"
    ) {
      return { error: "You already have a category with that name" };
    }
    throw e;
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  return { ok: true };
}

export async function updateCategoryAction(
  id: string,
  _prev: CategoryActionState,
  formData: FormData
): Promise<CategoryActionState> {
  const userId = await requireUserId();
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const existing = await prisma.category.findFirst({
    where: { id, userId },
  });
  if (!existing) return { error: "Category not found" };

  try {
    await prisma.category.update({
      where: { id },
      data: {
        name: parsed.data.name,
        icon: parsed.data.icon || null,
        color: parsed.data.color || null,
        isIncome: parsed.data.isIncome,
      },
    });
  } catch (e) {
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === "P2002"
    ) {
      return { error: "You already have a category with that name" };
    }
    throw e;
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  redirect("/categories");
}

export async function deleteCategoryAction(id: string) {
  const userId = await requireUserId();

  const existing = await prisma.category.findFirst({
    where: { id, userId },
    include: { _count: { select: { transactions: true } } },
  });
  if (!existing) return;

  if (existing._count.transactions > 0) {
    throw new Error(
      `Can't delete "${existing.name}" — it has transactions. Reassign them first.`
    );
  }

  await prisma.$transaction([
    prisma.budget.deleteMany({ where: { userId, categoryId: id } }),
    prisma.category.delete({ where: { id } }),
  ]);

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
}
