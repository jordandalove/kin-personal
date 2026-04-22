"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { signIn } from "@/lib/auth";
import { DEFAULT_CATEGORIES } from "@/server/default-categories";
import {
  generateOtpCode,
  generateSessionToken,
  hashOtpCode,
  OTP_COOKIE,
  OTP_TTL_SECONDS,
} from "@/lib/otp";
import { sendEmail } from "@/lib/email";

const registerSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(10, "Password must be at least 10 characters"),
  name: z.string().trim().min(1).max(80).optional(),
  inviteToken: z.string().trim().min(1).optional(),
});

export type ActionState = { error?: string; otpRequired?: boolean } | undefined;

export async function registerAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    name: formData.get("name") || undefined,
    inviteToken: formData.get("inviteToken") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { email, password, name, inviteToken } = parsed.data;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return {
      error: "Couldn't create that account. Try signing in instead.",
    };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  // If an invite token was provided, join that household as MEMBER.
  // Otherwise create a new household with the user as OWNER and seed defaults.
  if (inviteToken) {
    const { lookupInvite } = await import("@/lib/invites");
    const invite = await lookupInvite(inviteToken, email);
    if (!invite) {
      return { error: "That invite is invalid or expired." };
    }
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { email, name, passwordHash } });
      await tx.householdMember.create({
        data: {
          userId: user.id,
          householdId: invite.householdId,
          role: "MEMBER",
        },
      });
      await tx.householdInvite.update({
        where: { id: invite.id },
        data: { acceptedAt: new Date() },
      });
    });
  } else {
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { email, name, passwordHash } });
      const household = await tx.household.create({
        data: {
          name: name ? `${name}'s Household` : "My Household",
          categories: { create: DEFAULT_CATEGORIES },
        },
      });
      await tx.householdMember.create({
        data: { userId: user.id, householdId: household.id, role: "OWNER" },
      });
    });
  }

  await signIn("credentials", { email, password, redirect: false });
  redirect("/dashboard");
}

/**
 * Login flow:
 *  - Verify email + password manually (so we can branch).
 *  - If user has OTP enabled: generate code, store hashed in DB, email it,
 *    set short-lived cookie, redirect to /login/verify.
 *  - Otherwise: signIn via credentials (no-op for OTP users — the provider's
 *    authorize() refuses them).
 */
export async function loginAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Invalid email or password" };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return { error: "Invalid email or password" };

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return { error: "Invalid email or password" };

  if (user.otpEnabled) {
    await issueOtpChallenge(user.id, user.email);
    redirect("/login/verify");
  }

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch {
    return { error: "Invalid email or password" };
  }
  redirect("/dashboard");
}

async function issueOtpChallenge(userId: string, email: string) {
  const code = generateOtpCode();
  const sessionToken = generateSessionToken();
  const codeHash = await hashOtpCode(code);

  await prisma.otpCode.deleteMany({
    where: { userId, usedAt: null },
  });

  await prisma.otpCode.create({
    data: {
      userId,
      codeHash,
      sessionToken,
      expiresAt: new Date(Date.now() + OTP_TTL_SECONDS * 1000),
    },
  });

  const store = await cookies();
  store.set(OTP_COOKIE, sessionToken, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: OTP_TTL_SECONDS,
  });

  await sendEmail({
    to: email,
    subject: "Your Kin sign-in code",
    text: `Your Kin sign-in code is ${code}. It expires in 10 minutes. If you didn't try to sign in, you can ignore this email.`,
    html: `<p>Your Kin sign-in code is:</p><p style="font-size:28px;letter-spacing:4px;font-family:monospace;"><strong>${code}</strong></p><p>It expires in 10 minutes. If you didn't try to sign in, you can ignore this email.</p>`,
  });
}
