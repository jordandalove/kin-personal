import crypto from "node:crypto";

/**
 * Construct the user's unique inbound email address.
 * Domain is configurable via INBOUND_EMAIL_DOMAIN; defaults to a dev value.
 */
export function inboundAddress(token: string): string {
  const domain = process.env.INBOUND_EMAIL_DOMAIN ?? "kin.local";
  return `kin-${token}@${domain}`;
}

export function generateInboundToken(): string {
  return crypto.randomBytes(8).toString("hex");
}

/**
 * Best-effort regex parser for common bank notification emails.
 * Returns null if no amount could be extracted.
 *
 * Examples we try to handle:
 *   "A purchase of $24.50 was made at STARBUCKS"
 *   "You made a $24.50 charge with Chase Sapphire at STARBUCKS STORE 1234"
 *   "Card ending 1234 — $24.50 at STARBUCKS"
 *   "STARBUCKS $24.50 04/21/2026"
 */
export type ParsedEmail = {
  amount: number;
  merchant: string | null;
};

export function parseBankEmail(input: {
  subject: string;
  body: string;
}): ParsedEmail | null {
  const text = `${input.subject}\n${input.body}`;
  // Strip HTML tags + collapse whitespace.
  const flat = text
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const amount = extractAmount(flat);
  if (amount === null) return null;
  const merchant = extractMerchant(flat);
  return { amount, merchant };
}

function extractAmount(text: string): number | null {
  // Look for `$X.XX` or `$X,XXX.XX`. Take the largest reasonable match —
  // skips things like "balance of $0.00" appearing alongside the charge.
  const matches = Array.from(text.matchAll(/\$\s?([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?)/g));
  if (matches.length === 0) return null;
  const numbers = matches
    .map((m) => Number(m[1].replace(/,/g, "")))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (numbers.length === 0) return null;
  // Most charge emails have the charge amount as the LARGEST $ figure.
  return Math.max(...numbers);
}

function extractMerchant(text: string): string | null {
  // "at MERCHANT" pattern is most reliable.
  const at = text.match(/\bat\s+([A-Za-z0-9 &'\-\.,]{2,40})/);
  if (at) return cleanMerchant(at[1]);
  // "from MERCHANT"
  const from = text.match(/\bfrom\s+([A-Za-z0-9 &'\-\.,]{2,40})/);
  if (from) return cleanMerchant(from[1]);
  return null;
}

function cleanMerchant(raw: string): string {
  return raw
    .replace(/\s+/g, " ")
    .replace(/[.,]+$/, "")
    .trim()
    .slice(0, 60);
}
