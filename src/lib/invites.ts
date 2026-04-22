import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

export const INVITE_TTL_DAYS = 7;

/** Generate a raw token for email + its SHA-256 hash for DB storage. */
export function generateInviteToken() {
  const raw = randomBytes(24).toString("base64url");
  const hash = hashToken(raw);
  return { raw, hash };
}

export function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

/**
 * Look up an unaccepted, unexpired invite by raw token. Optional `emailMatch`
 * enforces that the accepting user's email matches the invited address.
 * Returns null if the token is invalid, expired, already used, or mismatched.
 */
export async function lookupInvite(rawToken: string, emailMatch?: string) {
  const tokenHash = hashToken(rawToken);
  const invite = await prisma.householdInvite.findUnique({
    where: { tokenHash },
    include: { household: { select: { id: true, name: true } } },
  });
  if (!invite) return null;
  if (invite.acceptedAt) return null;
  if (invite.expiresAt.getTime() < Date.now()) return null;
  if (emailMatch && invite.email.toLowerCase() !== emailMatch.toLowerCase()) {
    return null;
  }
  return invite;
}

/** Same as lookupInvite but returns null without surfacing the error path. */
export async function consumeInviteToken(rawToken: string, email: string) {
  return lookupInvite(rawToken, email);
}
