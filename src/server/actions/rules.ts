"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { evaluateRules } from "@/lib/rules";

const ruleSchema = z.object({
  name: z.string().trim().max(80).optional().or(z.literal("")),
  matchDescription: z
    .string()
    .trim()
    .max(120)
    .optional()
    .or(z.literal("")),
  matchMinAmount: z
    .union([z.coerce.number().nonnegative(), z.literal("")])
    .optional(),
  matchMaxAmount: z
    .union([z.coerce.number().nonnegative(), z.literal("")])
    .optional(),
  matchType: z.enum(["INCOME", "EXPENSE", ""]).optional(),
  setCategoryId: z.string().optional().or(z.literal("")),
  setDescription: z.string().trim().max(200).optional().or(z.literal("")),
  enabled: z.coerce.boolean().optional(),
  priority: z.coerce.number().int().optional(),
});

export type RuleActionState =
  | { error?: string; ok?: boolean; appliedCount?: number }
  | undefined;

function parseForm(formData: FormData) {
  return ruleSchema.safeParse({
    name: formData.get("name") || undefined,
    matchDescription: formData.get("matchDescription") || undefined,
    matchMinAmount:
      formData.get("matchMinAmount") !== null &&
      formData.get("matchMinAmount") !== ""
        ? formData.get("matchMinAmount")
        : undefined,
    matchMaxAmount:
      formData.get("matchMaxAmount") !== null &&
      formData.get("matchMaxAmount") !== ""
        ? formData.get("matchMaxAmount")
        : undefined,
    matchType: formData.get("matchType") || "",
    setCategoryId: formData.get("setCategoryId") || undefined,
    setDescription: formData.get("setDescription") || undefined,
    enabled: formData.get("enabled") === "on",
    priority: formData.get("priority") || 0,
  });
}

function ruleDataFromParsed(parsed: z.infer<typeof ruleSchema>) {
  const matchMin =
    typeof parsed.matchMinAmount === "number" ? parsed.matchMinAmount : null;
  const matchMax =
    typeof parsed.matchMaxAmount === "number" ? parsed.matchMaxAmount : null;
  return {
    name: parsed.name?.trim() || null,
    matchDescription: parsed.matchDescription?.trim() || null,
    matchMinAmount: matchMin,
    matchMaxAmount: matchMax,
    matchType:
      parsed.matchType === "INCOME" || parsed.matchType === "EXPENSE"
        ? parsed.matchType
        : null,
    setCategoryId: parsed.setCategoryId || null,
    setDescription: parsed.setDescription?.trim() || null,
    enabled: parsed.enabled ?? true,
    priority: parsed.priority ?? 0,
  };
}

function validateActions(parsed: z.infer<typeof ruleSchema>): string | null {
  if (!parsed.setCategoryId && !parsed.setDescription) {
    return "A rule needs at least one action — set a category or rename the description.";
  }
  if (
    !parsed.matchDescription &&
    typeof parsed.matchMinAmount !== "number" &&
    typeof parsed.matchMaxAmount !== "number" &&
    !parsed.matchType
  ) {
    return "Pick at least one match condition (description, amount, or type).";
  }
  if (
    typeof parsed.matchMinAmount === "number" &&
    typeof parsed.matchMaxAmount === "number" &&
    parsed.matchMinAmount > parsed.matchMaxAmount
  ) {
    return "Min amount must be less than max amount.";
  }
  return null;
}

export async function createRuleAction(
  _prev: RuleActionState,
  formData: FormData
): Promise<RuleActionState> {
  const userId = await requireUserId();
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const validation = validateActions(parsed.data);
  if (validation) return { error: validation };

  // Verify category ownership if specified.
  if (parsed.data.setCategoryId) {
    const cat = await prisma.category.findFirst({
      where: { id: parsed.data.setCategoryId, userId },
    });
    if (!cat) return { error: "Category not found" };
  }

  await prisma.transactionRule.create({
    data: { userId, ...ruleDataFromParsed(parsed.data) },
  });
  revalidatePath("/settings/rules");
  redirect("/settings/rules");
}

export async function updateRuleAction(
  id: string,
  _prev: RuleActionState,
  formData: FormData
): Promise<RuleActionState> {
  const userId = await requireUserId();
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const validation = validateActions(parsed.data);
  if (validation) return { error: validation };

  const existing = await prisma.transactionRule.findFirst({
    where: { id, userId },
  });
  if (!existing) return { error: "Rule not found" };

  if (parsed.data.setCategoryId) {
    const cat = await prisma.category.findFirst({
      where: { id: parsed.data.setCategoryId, userId },
    });
    if (!cat) return { error: "Category not found" };
  }

  await prisma.transactionRule.update({
    where: { id },
    data: ruleDataFromParsed(parsed.data),
  });
  revalidatePath("/settings/rules");
  redirect("/settings/rules");
}

export async function deleteRuleAction(id: string) {
  const userId = await requireUserId();
  const rule = await prisma.transactionRule.findFirst({
    where: { id, userId },
    select: { setCategoryId: true },
  });
  await prisma.transactionRule.deleteMany({ where: { id, userId } });
  revalidatePath("/settings/rules");
  if (rule?.setCategoryId) {
    revalidatePath(`/categories/${rule.setCategoryId}`);
  }
}

/**
 * Quick-add path used from the category detail page. Creates a rule that
 * routes anything matching `matchDescription` to the given category. Pre-set
 * category ownership and description trim are checked.
 */
const simpleRuleSchema = z.object({
  categoryId: z.string().min(1),
  matchDescription: z.string().trim().min(1).max(120),
});

export async function createSimpleRuleAction(formData: FormData) {
  const userId = await requireUserId();
  const parsed = simpleRuleSchema.safeParse({
    categoryId: formData.get("categoryId"),
    matchDescription: formData.get("matchDescription"),
  });
  if (!parsed.success) return;

  const cat = await prisma.category.findFirst({
    where: { id: parsed.data.categoryId, userId },
  });
  if (!cat) return;

  await prisma.transactionRule.create({
    data: {
      userId,
      matchDescription: parsed.data.matchDescription,
      setCategoryId: parsed.data.categoryId,
      enabled: true,
    },
  });

  revalidatePath("/settings/rules");
  revalidatePath(`/categories/${parsed.data.categoryId}`);
}

export async function toggleRuleAction(id: string) {
  const userId = await requireUserId();
  const rule = await prisma.transactionRule.findFirst({
    where: { id, userId },
  });
  if (!rule) return;
  await prisma.transactionRule.update({
    where: { id },
    data: { enabled: !rule.enabled },
  });
  revalidatePath("/settings/rules");
}

/**
 * Apply all enabled rules to every existing transaction, mutating where
 * matched. Useful after creating a new rule that should retroactively
 * categorize older entries. Returns the number of changed rows.
 */
export async function applyRulesToExistingAction(): Promise<{
  changedCount: number;
}> {
  const userId = await requireUserId();
  const [rules, txs] = await Promise.all([
    prisma.transactionRule.findMany({
      where: { userId, enabled: true },
    }),
    prisma.transaction.findMany({ where: { userId } }),
  ]);

  let changed = 0;
  for (const tx of txs) {
    const actions = evaluateRules(
      {
        description: tx.description,
        merchantName: tx.merchantName,
        amount: Number(tx.amount.toString()),
        type: tx.type,
      },
      rules
    );
    if (!actions) continue;
    const update: { categoryId?: string; description?: string } = {};
    if (actions.categoryId && actions.categoryId !== tx.categoryId) {
      update.categoryId = actions.categoryId;
    }
    if (actions.description && actions.description !== tx.description) {
      update.description = actions.description;
    }
    if (Object.keys(update).length === 0) continue;
    await prisma.transaction.update({ where: { id: tx.id }, data: update });
    changed += 1;
  }

  revalidatePath("/settings/rules");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  return { changedCount: changed };
}
