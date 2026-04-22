"use server";

import { z } from "zod";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { signIn } from "@/lib/auth";
import {
  OTP_COOKIE,
  verifyOtpCode,
} from "@/lib/otp";

const codeSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

export type OtpActionState = { error?: string } | undefined;

export async function verifyOtpAction(
  _prev: OtpActionState,
  formData: FormData
): Promise<OtpActionState> {
  const parsed = codeSchema.safeParse({
    code: String(formData.get("code") ?? "").trim(),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid code" };
  }

  const store = await cookies();
  const sessionToken = store.get(OTP_COOKIE)?.value;
  if (!sessionToken) {
    return { error: "Session expired — sign in again." };
  }

  const record = await prisma.otpCode.findUnique({
    where: { sessionToken },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return { error: "This code has expired. Sign in again." };
  }

  const match = await verifyOtpCode(parsed.data.code, record.codeHash);
  if (!match) {
    return { error: "That code didn't match. Try again." };
  }

  await prisma.otpCode.update({
    where: { id: record.id },
    data: { usedAt: new Date() },
  });

  // Clear the pending cookie — we're about to issue a full session.
  store.set(OTP_COOKIE, "", {
    path: "/",
    maxAge: 0,
  });

  try {
    await signIn("otp-token", { sessionToken, redirect: false });
  } catch {
    return { error: "Couldn't complete sign-in. Try again." };
  }
  redirect("/dashboard");
}
