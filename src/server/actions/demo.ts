"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { signIn, signOut, auth } from "@/lib/auth";
import { isDemoEmail } from "@/lib/demo";
import { DEFAULT_CATEGORIES } from "@/server/default-categories";
import { seedDemoData } from "@/server/demo-seed";

// NextAuth v5 (Auth.js) session cookie names — dev uses the plain one,
// production over HTTPS uses the __Secure- prefix.
const SESSION_COOKIE_NAMES = [
  "authjs.session-token",
  "__Secure-authjs.session-token",
];
const RETURN_COOKIE = "kin-return-session";

const DEMO_EXTRA_CATEGORIES = [
  { name: "Coffee", icon: "Coffee", color: "#E8A07A", isIncome: false },
  { name: "Subscriptions", icon: "Receipt", color: "#C85A3C", isIncome: false },
  { name: "Gym", icon: "Dumbbell", color: "#8BA583", isIncome: false },
];

/**
 * Create a fresh demo account and sign the user into it.
 * If the caller already has a real session, that session's cookie value is
 * stashed under `kin-return-session` so the user can swap back later without
 * re-logging in. If the caller is anonymous, exit-demo will send them to
 * /register.
 */
export async function enterDemoAction() {
  const store = await cookies();

  for (const name of SESSION_COOKIE_NAMES) {
    const existing = store.get(name);
    if (existing?.value) {
      store.set(RETURN_COOKIE, existing.value, {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        // Short-lived: demo is a quick detour, not a parallel session.
        maxAge: 60 * 60 * 24, // 24h
      });
      break;
    }
  }

  const suffix = crypto.randomUUID().slice(0, 8);
  const email = `demo-${suffix}@kin.local`;
  const password = crypto.randomUUID();
  const passwordHash = await bcrypt.hash(password, 12);

  const household = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { email, name: "Demo", passwordHash, showFullApp: true },
    });
    const h = await tx.household.create({
      data: {
        name: "Demo Household",
        categories: {
          create: [...DEFAULT_CATEGORIES, ...DEMO_EXTRA_CATEGORIES],
        },
      },
    });
    await tx.householdMember.create({
      data: { userId: user.id, householdId: h.id, role: "OWNER" },
    });
    return h;
  });

  await seedDemoData(household.id);

  // This overwrites the session cookie with the demo JWT.
  await signIn("credentials", { email, password, redirect: false });
  redirect("/dashboard");
}

/**
 * Leave the demo.
 * - If a stashed real-user session exists, restore it → back to real account.
 * - Otherwise, sign out and send to /register so the visitor can create a
 *   real account.
 * In both cases the demo user record is deleted (cascade removes its data).
 */
export async function exitDemoAction() {
  const session = await auth();
  const store = await cookies();

  if (session?.user?.id && isDemoEmail(session.user.email)) {
    await prisma.user
      .delete({ where: { id: session.user.id } })
      .catch(() => {
        // ignore — if it's already gone, fine
      });
  }

  const returnSession = store.get(RETURN_COOKIE);
  if (returnSession?.value) {
    const restoreCookieName =
      process.env.NODE_ENV === "production"
        ? SESSION_COOKIE_NAMES[1]
        : SESSION_COOKIE_NAMES[0];
    store.set(restoreCookieName, returnSession.value, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30,
    });
    store.delete(RETURN_COOKIE);
    redirect("/dashboard");
  }

  await signOut({ redirect: false });
  redirect("/register");
}
