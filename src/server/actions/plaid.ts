"use server";

import { revalidatePath } from "next/cache";
import { Products, CountryCode, type Transaction as PlaidTx } from "plaid";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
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

/** Generate a short-lived link_token for the Plaid Link UI. */
export async function createLinkTokenAction(): Promise<{
  linkToken: string | null;
  error?: string;
}> {
  const userId = await requireUserId();
  if (!process.env.PLAID_CLIENT_ID || !process.env.PLAID_SECRET) {
    return {
      linkToken: null,
      error:
        "Plaid keys not configured. Set PLAID_CLIENT_ID and PLAID_SECRET in .env.",
    };
  }
  try {
    const res = await getPlaid().linkTokenCreate({
      user: { client_user_id: userId },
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

/**
 * Exchange the public_token returned by Plaid Link for a long-lived
 * access_token, store the encrypted token + metadata, then run an initial
 * sync so the user sees data immediately.
 */
export async function exchangePublicTokenAction(
  publicToken: string,
  meta?: { institutionId?: string; institutionName?: string }
): Promise<{ ok: boolean; error?: string }> {
  const userId = await requireUserId();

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
        userId,
        plaidItemId: itemId,
        accessTokenCipher: encrypt(accessToken),
        institutionId: meta?.institutionId ?? null,
        institutionName: meta?.institutionName ?? null,
        accounts: accountsSlim,
      },
    });

    // Initial sync so the page shows transactions right away.
    await syncLinkedAccount(linked.id);

    revalidatePath("/settings/accounts");
    revalidatePath("/transactions");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: plaidErrorMessage(e) };
  }
}

/** Pull new/updated/removed transactions via Plaid's incremental sync. */
async function syncLinkedAccount(linkedAccountId: string) {
  const linked = await prisma.linkedAccount.findUnique({
    where: { id: linkedAccountId },
  });
  if (!linked) return;

  const accessToken = decrypt(linked.accessTokenCipher);
  const plaid = getPlaid();

  // Plaid's /transactions/sync may return paged results — loop until done.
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

  // Get user's categories so we can map Plaid → Kin by name.
  const userCategories = await prisma.category.findMany({
    where: { userId: linked.userId },
  });
  const categoryByName = new Map(
    userCategories.map((c) => [c.name.toLowerCase(), c])
  );
  const categoryById = new Map(userCategories.map((c) => [c.id, c]));
  const fallbackCategory =
    categoryByName.get("other") ??
    userCategories.find((c) => !c.isIncome) ??
    null;
  if (!fallbackCategory) return; // shouldn't happen — defaults are seeded

  const resolveCategory = (kinName: string) => {
    return (
      categoryByName.get(kinName.toLowerCase()) ?? fallbackCategory
    ).id;
  };

  // User-defined rules take precedence over Plaid's auto-categorization.
  const userRules = await prisma.transactionRule.findMany({
    where: { userId: linked.userId, enabled: true },
  });

  // Apply added + modified.
  for (const tx of [...added, ...modified]) {
    const kinName = plaidCategoryToKin(
      tx.personal_finance_category?.primary,
      tx.personal_finance_category?.detailed
    );
    let categoryId = resolveCategory(kinName);
    let description = tx.name ?? tx.merchant_name ?? null;

    // Plaid amounts are positive for outflows, negative for inflows.
    // Our model uses positive amounts + a type discriminator.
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
      userRules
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
        userId: linked.userId,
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
        // Honor the rule's category on updates too — but only if the rule
        // matched. Otherwise keep whatever the user set manually.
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
  const userId = await requireUserId();
  const linked = await prisma.linkedAccount.findFirst({
    where: { id: linkedAccountId, userId },
  });
  if (!linked) return;
  await syncLinkedAccount(linked.id);
  revalidatePath("/settings/accounts");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
}

export async function syncAllLinkedAccountsAction() {
  const userId = await requireUserId();
  const links = await prisma.linkedAccount.findMany({
    where: { userId },
    select: { id: true },
  });
  await Promise.all(links.map((l) => syncLinkedAccount(l.id)));
  revalidatePath("/settings/accounts");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
}

export async function disconnectLinkedAccountAction(linkedAccountId: string) {
  const userId = await requireUserId();
  const linked = await prisma.linkedAccount.findFirst({
    where: { id: linkedAccountId, userId },
  });
  if (!linked) return;

  // Best-effort revoke at Plaid; if it fails (already revoked, etc.) we still
  // remove our record locally.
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
