"use server";

import { revalidatePath } from "next/cache";
import { Products, CountryCode, type Transaction as PlaidTx } from "plaid";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { encrypt, decrypt } from "@/lib/encryption";
import {
  getPlaid,
  PLAID_CLIENT_NAME,
  PLAID_LANGUAGE,
  PLAID_COUNTRY_CODES,
} from "@/lib/plaid";
import { plaidCategoryToKin } from "@/lib/plaid-category-map";
import { evaluateRules } from "@/lib/rules";

type PlaidApiError = {
  response?: {
    data?: {
      error_code?: string;
      error_message?: string;
      display_message?: string | null;
      error_type?: string;
    };
  };
};

function plaidErrorMessage(e: unknown): string {
  const data = (e as PlaidApiError).response?.data;
  if (data?.error_code || data?.error_message) {
    const code = data.error_code ? `[${data.error_code}] ` : "";
    return `${code}${data.display_message || data.error_message || "Plaid request failed"}`;
  }
  if (e instanceof Error) return e.message;
  return "Plaid request failed";
}

export async function createLinkTokenAction(): Promise<{
  linkToken: string | null;
  error?: string;
}> {
  const { householdId } = await requireHousehold();
  if (!process.env.PLAID_CLIENT_ID || !process.env.PLAID_SECRET) {
    return {
      linkToken: null,
      error:
        "Plaid keys not configured. Set PLAID_CLIENT_ID and PLAID_SECRET in .env.",
    };
  }
  try {
    const res = await getPlaid().linkTokenCreate({
      user: { client_user_id: householdId },
      client_name: PLAID_CLIENT_NAME,
      products: [Products.Transactions],
      language: PLAID_LANGUAGE,
      country_codes: PLAID_COUNTRY_CODES as unknown as CountryCode[],
    });
    return { linkToken: res.data.link_token };
  } catch (e) {
    return { linkToken: null, error: plaidErrorMessage(e) };
  }
}

export async function exchangePublicTokenAction(
  publicToken: string,
  meta?: { institutionId?: string; institutionName?: string }
): Promise<{ ok: boolean; error?: string }> {
  const { householdId } = await requireHousehold();

  try {
    const plaid = getPlaid();
    const exchangeRes = await plaid.itemPublicTokenExchange({
      public_token: publicToken,
    });
    const accessToken = exchangeRes.data.access_token;
    const itemId = exchangeRes.data.item_id;

    const accountsRes = await plaid.accountsGet({ access_token: accessToken });
    const accountsSlim = accountsRes.data.accounts.map((a) => ({
      account_id: a.account_id,
      name: a.name,
      mask: a.mask,
      type: a.type,
      subtype: a.subtype,
    }));

    const linked = await prisma.linkedAccount.create({
      data: {
        householdId,
        plaidItemId: itemId,
        accessTokenCipher: encrypt(accessToken),
        institutionId: meta?.institutionId ?? null,
        institutionName: meta?.institutionName ?? null,
        accounts: accountsSlim,
      },
    });

    await syncLinkedAccount(linked.id);

    revalidatePath("/settings/accounts");
    revalidatePath("/transactions");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: plaidErrorMessage(e) };
  }
}

async function syncLinkedAccount(linkedAccountId: string) {
  const linked = await prisma.linkedAccount.findUnique({
    where: { id: linkedAccountId },
  });
  if (!linked) return;

  const accessToken = decrypt(linked.accessTokenCipher);
  const plaid = getPlaid();

  let cursor: string | null = linked.syncCursor ?? null;
  let added: PlaidTx[] = [];
  let modified: PlaidTx[] = [];
  let removed: { transaction_id: string }[] = [];
  let hasMore = true;

  while (hasMore) {
    const res = await plaid.transactionsSync({
      access_token: accessToken,
      cursor: cursor ?? undefined,
      count: 500,
    });
    added = added.concat(res.data.added);
    modified = modified.concat(res.data.modified);
    removed = removed.concat(res.data.removed);
    cursor = res.data.next_cursor;
    hasMore = res.data.has_more;
  }

  const householdCategories = await prisma.category.findMany({
    where: { householdId: linked.householdId },
  });
  const categoryByName = new Map(
    householdCategories.map((c) => [c.name.toLowerCase(), c])
  );
  const categoryById = new Map(householdCategories.map((c) => [c.id, c]));
  const fallbackCategory =
    categoryByName.get("other") ??
    householdCategories.find((c) => !c.isIncome) ??
    null;
  if (!fallbackCategory) return;

  const resolveCategory = (kinName: string) => {
    return (
      categoryByName.get(kinName.toLowerCase()) ?? fallbackCategory
    ).id;
  };

  const householdRules = await prisma.transactionRule.findMany({
    where: { householdId: linked.householdId, enabled: true },
  });

  for (const tx of [...added, ...modified]) {
    const kinName = plaidCategoryToKin(
      tx.personal_finance_category?.primary,
      tx.personal_finance_category?.detailed
    );
    let categoryId = resolveCategory(kinName);
    let description = tx.name ?? tx.merchant_name ?? null;

    const isIncome = tx.amount < 0;
    const amount = Math.abs(tx.amount);
    const date = new Date(tx.date);

    const ruleHit = evaluateRules(
      {
        description,
        merchantName: tx.merchant_name ?? null,
        amount,
        type: isIncome ? "INCOME" : "EXPENSE",
      },
      householdRules
    );
    if (ruleHit?.categoryId && categoryById.has(ruleHit.categoryId)) {
      categoryId = ruleHit.categoryId;
    }
    if (ruleHit?.description) {
      description = ruleHit.description;
    }

    await prisma.transaction.upsert({
      where: { plaidTransactionId: tx.transaction_id },
      create: {
        householdId: linked.householdId,
        categoryId,
        amount,
        type: isIncome ? "INCOME" : "EXPENSE",
        date,
        description,
        merchantName: tx.merchant_name ?? null,
        source: "PLAID",
        pending: tx.pending,
        plaidTransactionId: tx.transaction_id,
        linkedAccountId: linked.id,
      },
      update: {
        amount,
        type: isIncome ? "INCOME" : "EXPENSE",
        date,
        description,
        merchantName: tx.merchant_name ?? null,
        pending: tx.pending,
        ...(ruleHit?.categoryId && categoryById.has(ruleHit.categoryId)
          ? { categoryId }
          : {}),
      },
    });
  }

  if (removed.length > 0) {
    await prisma.transaction.deleteMany({
      where: {
        plaidTransactionId: { in: removed.map((r) => r.transaction_id) },
      },
    });
  }

  await prisma.linkedAccount.update({
    where: { id: linked.id },
    data: { syncCursor: cursor, lastSyncedAt: new Date() },
  });
}

export async function syncLinkedAccountAction(linkedAccountId: string) {
  const { householdId } = await requireHousehold();
  const linked = await prisma.linkedAccount.findFirst({
    where: { id: linkedAccountId, householdId },
  });
  if (!linked) return;
  await syncLinkedAccount(linked.id);
  revalidatePath("/settings/accounts");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
}

export async function syncAllLinkedAccountsAction() {
  const { householdId } = await requireHousehold();
  const links = await prisma.linkedAccount.findMany({
    where: { householdId },
    select: { id: true },
  });
  await Promise.all(links.map((l) => syncLinkedAccount(l.id)));
  revalidatePath("/settings/accounts");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
}

export async function disconnectLinkedAccountAction(linkedAccountId: string) {
  const { householdId } = await requireHousehold();
  const linked = await prisma.linkedAccount.findFirst({
    where: { id: linkedAccountId, householdId },
  });
  if (!linked) return;

  try {
    const accessToken = decrypt(linked.accessTokenCipher);
    await getPlaid().itemRemove({ access_token: accessToken });
  } catch {
    /* ignore */
  }

  await prisma.linkedAccount.delete({ where: { id: linked.id } });

  revalidatePath("/settings/accounts");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
}
