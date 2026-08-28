import { Router } from "express";
import { CountryCode, Products } from "plaid";
import { plaidClient } from "../plaid.js";
import { prisma } from "../db.js";

export const plaidRouter = Router();

// 1. iOS app calls this to get a link_token, then hands it to Plaid Link SDK.
plaidRouter.post("/link-token", async (req, res) => {
  try {
    const response = await plaidClient.linkTokenCreate({
      user: { client_user_id: "billtracker-single-user" },
      client_name: "Bill Tracker",
      products: [Products.Transactions],
      country_codes: [CountryCode.Us],
      language: "en",
    });
    res.json({ linkToken: response.data.link_token });
  } catch (err) {
    console.error(err.response?.data || err);
    res.status(500).json({ error: "failed to create link token" });
  }
});

// 2. After the user finishes Plaid Link, the app sends back the public_token.
// Exchange it for a permanent access_token and store it server-side (never on device).
plaidRouter.post("/exchange", async (req, res) => {
  const { publicToken } = req.body;
  if (!publicToken) return res.status(400).json({ error: "publicToken required" });

  try {
    const exchange = await plaidClient.itemPublicTokenExchange({
      public_token: publicToken,
    });
    const { access_token: accessToken, item_id: itemId } = exchange.data;

    let institution = null;
    try {
      const itemResp = await plaidClient.itemGet({ access_token: accessToken });
      const institutionId = itemResp.data.item.institution_id;
      if (institutionId) {
        const instResp = await plaidClient.institutionsGetById({
          institution_id: institutionId,
          country_codes: [CountryCode.Us],
        });
        institution = instResp.data.institution.name;
      }
    } catch {
      // institution name is a nice-to-have; ignore failures
    }

    const item = await prisma.plaidItem.upsert({
      where: { itemId },
      update: { accessToken, institution },
      create: { itemId, accessToken, institution },
    });

    res.json({ id: item.id, institution: item.institution });
  } catch (err) {
    console.error(err.response?.data || err);
    res.status(500).json({ error: "failed to exchange public token" });
  }
});

// 3. Pull new/updated transactions for every connected item using Plaid's
// cursor-based sync (handles adds/modifies/removes since the last sync).
plaidRouter.post("/sync", async (req, res) => {
  try {
    const items = await prisma.plaidItem.findMany();
    let added = 0;

    for (const item of items) {
      let cursor = item.syncCursor ?? undefined;
      let hasMore = true;

      while (hasMore) {
        const resp = await plaidClient.transactionsSync({
          access_token: item.accessToken,
          cursor,
        });
        const data = resp.data;

        for (const t of [...data.added, ...data.modified]) {
          await prisma.transaction.upsert({
            where: { id: t.transaction_id },
            update: {
              name: t.name,
              amount: t.amount,
              date: new Date(t.date),
              pending: t.pending,
              category: t.personal_finance_category?.primary ?? t.category?.[0] ?? null,
            },
            create: {
              id: t.transaction_id,
              plaidItemId: item.id,
              accountId: t.account_id,
              name: t.name,
              amount: t.amount,
              date: new Date(t.date),
              pending: t.pending,
              category: t.personal_finance_category?.primary ?? t.category?.[0] ?? null,
            },
          });
          added++;
        }

        for (const removed of data.removed) {
          await prisma.transaction.deleteMany({ where: { id: removed.transaction_id } });
        }

        cursor = data.next_cursor;
        hasMore = data.has_more;
      }

      await prisma.plaidItem.update({ where: { id: item.id }, data: { syncCursor: cursor } });
    }

    res.json({ syncedItems: items.length, transactionsTouched: added });
  } catch (err) {
    console.error(err.response?.data || err);
    res.status(500).json({ error: "failed to sync transactions" });
  }
});

plaidRouter.get("/items", async (_req, res) => {
  const items = await prisma.plaidItem.findMany({
    select: { id: true, institution: true, createdAt: true },
  });
  res.json(items);
});
