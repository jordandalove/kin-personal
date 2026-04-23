"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";

const groupSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(40),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Pick a color")
    .optional()
    .or(z.literal("")),
});

export type GroupActionState = { error?: string; ok?: boolean } | undefined;

function parseForm(formData: FormData) {
  return groupSchema.safeParse({
    name: formData.get("name"),
    color: formData.get("color") || undefined,
  });
}

function revalidate() {
  revalidatePath("/categories");
  revalidatePath("/this-week");
  revalidatePath("/dashboard");
}

export async function createCategoryGroupAction(
  _prev: GroupActionState,
  formData: FormData
): Promise<GroupActionState> {
  const { householdId } = await requireHousehold();
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  // Append new groups to the end of the sort order so existing ordering
  // doesn't shift around.
  const max = await prisma.categoryGroup.aggregate({
    where: { householdId },
    _max: { sortOrder: true },
  });
  const sortOrder = (max._max.sortOrder ?? -1) + 1;

  try {
    await prisma.categoryGroup.create({
      data: {
        householdId,
        name: parsed.data.name,
        color: parsed.data.color || null,
        sortOrder,
      },
    });
  } catch (e) {
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === "P2002"
    ) {
      return { error: "Your household already has a group with that name" };
    }
    throw e;
  }

  revalidate();
  return { ok: true };
}

export async function updateCategoryGroupAction(
  id: string,
  _prev: GroupActionState,
  formData: FormData
): Promise<GroupActionState> {
  const { householdId } = await requireHousehold();
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const existing = await prisma.categoryGroup.findFirst({
    where: { id, householdId },
  });
  if (!existing) return { error: "Group not found" };

  try {
    await prisma.categoryGroup.update({
      where: { id },
      data: {
        name: parsed.data.name,
        color: parsed.data.color || null,
      },
    });
  } catch (e) {
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === "P2002"
    ) {
      return { error: "Your household already has a group with that name" };
    }
    throw e;
  }

  revalidate();
  return { ok: true };
}

export async function deleteCategoryGroupAction(id: string) {
  const { householdId } = await requireHousehold();
  const existing = await prisma.categoryGroup.findFirst({
    where: { id, householdId },
  });
  if (!existing) return;
  // Member categories' groupId is set null automatically by the FK ON DELETE.
  await prisma.categoryGroup.delete({ where: { id } });
  revalidate();
}

export async function assignCategoryGroupAction(
  categoryId: string,
  groupId: string | null
) {
  const { householdId } = await requireHousehold();

  const category = await prisma.category.findFirst({
    where: { id: categoryId, householdId },
  });
  if (!category) return;

  if (groupId) {
    const group = await prisma.categoryGroup.findFirst({
      where: { id: groupId, householdId },
    });
    if (!group) return;
  }

  await prisma.category.update({
    where: { id: categoryId },
    data: { groupId },
  });

  revalidate();
}
