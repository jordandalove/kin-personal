import bcrypt from "bcryptjs";
import crypto from "node:crypto";

/** Generate a zero-padded 6-digit numeric code. */
export function generateOtpCode(): string {
  // crypto.randomInt is uniform — avoid modulo bias from Math.random.
  const n = crypto.randomInt(0, 1_000_000);
  return n.toString().padStart(6, "0");
}

/** Cryptographically random session token (64 hex chars = 32 bytes). */
export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export async function hashOtpCode(code: string): Promise<string> {
  return bcrypt.hash(code, 10);
}

export async function verifyOtpCode(
  code: string,
  codeHash: string
): Promise<boolean> {
  return bcrypt.compare(code, codeHash);
}

export const OTP_COOKIE = "kin-otp-pending";
export const OTP_TTL_SECONDS = 10 * 60; // 10 minutes
