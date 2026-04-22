import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseBankEmail } from "@/lib/inbound-email";
import { evaluateRules } from "@/lib/rules";

/**
 * Inbound email webhook. Designed to accept POST from CloudMailin (default
 * format), Postmark, or Mailgun. The address that received the email is
 * extracted from the recipient field; we look up the user by their
 * inboundEmailToken (the `kin-XXXX` part).
 *
 * Auth: provider should be configured to send an `Authorization: Bearer`
 * header matching INBOUND_EMAIL_SECRET. The endpoint refuses requests without
 * a valid token to prevent random POSTs from creating transactions.
 */

type CloudMailinPayload = {
  envelope?: { to?: string; from?: string };
  headers?: { Subject?: string; From?: string };
  plain?: string;
  html?: string;
};

type PostmarkPayload = {
  ToFull?: { Email: string }[];
  From?: string;
  Subject?: string;
  TextBody?: string;
  HtmlBody?: string;
};

type GenericPayload = CloudMailinPayload & PostmarkPayload;

function unauthorized() {
  return NextResponse.json({ error: "unauthorized" }, { status: 401 });
}

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

function ok(body: object = { ok: true }) {
  return NextResponse.json(body);
}

function extractToFromPayload(p: GenericPayload): string | null {
  if (p.envelope?.to) return p.envelope.to;
  if (p.ToFull && p.ToFull[0]?.Email) return p.ToFull[0].Email;
  return null;
}

function tokenFromAddress(address: string | null): string | null {
  if (!address) return null;
  // Looks for `kin-XXXX@anything`
  const match = address.toLowerCase().match(/kin-([a-f0-9]{16})@/);
  return match ? match[1] : null;
}

export async function POST(req: Request) {
  const expected = process.env.INBOUND_EMAIL_SECRET;
  if (expected) {
    const auth = req.headers.get("authorization") ?? "";
    if (auth !== `Bearer ${expected}`) return unauthorized();
  }

  let payload: GenericPayload;
  try {
    payload = (await req.json()) as GenericPayload;
  } catch {
    return badRequest("invalid json");
  }

  const to = extractToFromPayload(payload);
  const token = tokenFromAddress(to);
  if (!token) return badRequest("no recipient token");

  const user = await prisma.user.findUnique({
    where: { inboundEmailToken: token },
    include: { categories: true },
  });
  if (!user) return badRequest("unknown recipient");

  const subject = payload.headers?.Subject ?? payload.Subject ?? "";
  const body = payload.plain ?? payload.TextBody ?? payload.html ?? payload.HtmlBody ?? "";
  const fromAddress = payload.envelope?.from ?? payload.From ?? null;

  const parsed = parseBankEmail({ subject, body });

  // Always log the attempt — successful or not — so the user can review.
  if (!parsed) {
    await prisma.emailParseAttempt.create({
      data: {
        userId: user.id,
        fromAddress,
        subject,
        rawBody: body,
        status: "FAILED",
      },
    });
    return ok({ status: "failed_to_parse" });
  }

  // Pick a category — fall back to "Other" if there's no smart hint.
  const fallback =
    user.categories.find((c) => c.name.toLowerCase() === "other") ??
    user.categories.find((c) => !c.isIncome);
  if (!fallback) return badRequest("no fallback category");

  // Run user rules to override the fallback category / rename description.
  const rules = await prisma.transactionRule.findMany({
    where: { userId: user.id, enabled: true },
  });
  const ownsCategory = (id: string) => user.categories.some((c) => c.id === id);
  const initialDescription = parsed.merchant ?? subject.slice(0, 80);
  const ruleHit = evaluateRules(
    {
      description: initialDescription,
      merchantName: parsed.merchant ?? null,
      amount: parsed.amount,
      type: "EXPENSE",
    },
    rules
  );
  const finalCategoryId =
    ruleHit?.categoryId && ownsCategory(ruleHit.categoryId)
      ? ruleHit.categoryId
      : fallback.id;
  const finalDescription = ruleHit?.description ?? initialDescription;

  const transaction = await prisma.transaction.create({
    data: {
      userId: user.id,
      categoryId: finalCategoryId,
      amount: parsed.amount,
      type: "EXPENSE",
      date: new Date(),
      description: finalDescription,
      merchantName: parsed.merchant,
      source: "EMAIL",
      pending: true,
    },
  });

  await prisma.emailParseAttempt.create({
    data: {
      userId: user.id,
      fromAddress,
      subject,
      rawBody: body,
      parsedAmount: parsed.amount,
      parsedMerchant: parsed.merchant,
      parsedDate: new Date(),
      status: "PARSED",
      transactionId: transaction.id,
    },
  });

  return ok({ status: "parsed", transactionId: transaction.id });
}
