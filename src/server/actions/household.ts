"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { signIn } from "@/lib/auth";
import { generateInviteToken, INVITE_TTL_DAYS, lookupInvite } from "@/lib/invites";
import { sendEmail } from "@/lib/email";

const renameSchema = z.object({
  name: z.string().trim().min(1, "Name can't be empty").max(80),
});

export type HouseholdActionState =
  | { error?: string; ok?: boolean; inviteUrl?: string }
  | undefined;

export async function renameHouseholdAction(
  _prev: HouseholdActionState,
  formData: FormData
): Promise<HouseholdActionState> {
  const { householdId, role } = await requireHousehold();
  if (role !== "OWNER") return { error: "Only the owner can rename the household" };
  const parsed = renameSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid name" };
  }
  await prisma.household.update({
    where: { id: householdId },
    data: { name: parsed.data.name },
  });
  revalidatePath("/settings/household");
  return { ok: true };
}

const inviteSchema = z.object({
  email: z.string().email("Enter a valid email"),
});

export async function inviteMemberAction(
  _prev: HouseholdActionState,
  formData: FormData
): Promise<HouseholdActionState> {
  const { householdId, userId, role } = await requireHousehold();
  if (role !== "OWNER") return { error: "Only the owner can invite members" };

  const parsed = inviteSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid email" };
  }
  const email = parsed.data.email.toLowerCase();

  // Don't invite yourself.
  const me = await prisma.user.findUnique({ where: { id: userId } });
  if (me?.email.toLowerCase() === email) {
    return { error: "You're already in this household" };
  }

  // If the invitee already has an account AND belongs to a household, refuse
  // (they'd need to leave their current household first).
  const existingUser = await prisma.user.findUnique({
    where: { email },
    include: { memberships: true },
  });
  if (existingUser?.memberships.length) {
    if (existingUser.memberships[0].householdId === householdId) {
      return { error: "They're already in this household" };
    }
    return {
      error:
        "That email already belongs to another household. They'd need to leave it first.",
    };
  }

  const { raw, hash } = generateInviteToken();
  const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000);

  await prisma.householdInvite.create({
    data: {
      householdId,
      email,
      tokenHash: hash,
      invitedByUserId: userId,
      expiresAt,
    },
  });

  const baseUrl = process.env.AUTH_URL ?? "http://localhost:3000";
  const inviteUrl = `${baseUrl}/invite/${raw}`;

  const household = await prisma.household.findUnique({
    where: { id: householdId },
    select: { name: true },
  });
  const inviterName = me?.name ?? me?.email ?? "Someone";

  try {
    await sendEmail({
      to: email,
      subject: `${inviterName} invited you to ${household?.name ?? "their household"} on Kin`,
      text: `${inviterName} invited you to join "${household?.name}" on Kin — a shared family budgeting app.\n\nAccept the invite: ${inviteUrl}\n\nThis link expires in ${INVITE_TTL_DAYS} days.`,
      html: `<p><strong>${inviterName}</strong> invited you to join <strong>${household?.name}</strong> on Kin — a shared family budgeting app.</p><p><a href="${inviteUrl}" style="display:inline-block;padding:10px 16px;background:#c85a3c;color:#fbf4e8;text-decoration:none;border-radius:10px;font-weight:600;">Accept invite</a></p><p style="color:#666;font-size:12px;">Or copy this link: ${inviteUrl}<br/>This link expires in ${INVITE_TTL_DAYS} days.</p>`,
    });
  } catch {
    // Still return the URL so the owner can hand it off manually if SMTP fails.
  }

  revalidatePath("/settings/household");
  return { ok: true, inviteUrl };
}

export async function revokeInviteAction(inviteId: string) {
  const { householdId, role } = await requireHousehold();
  if (role !== "OWNER") return;
  await prisma.householdInvite.deleteMany({
    where: { id: inviteId, householdId, acceptedAt: null },
  });
  revalidatePath("/settings/household");
}

export async function removeMemberAction(memberId: string) {
  const { householdId, userId, role } = await requireHousehold();
  if (role !== "OWNER") return;
  const target = await prisma.householdMember.findFirst({
    where: { id: memberId, householdId },
  });
  if (!target) return;
  if (target.userId === userId) return; // owner can't remove self; use delete household
  await prisma.householdMember.delete({ where: { id: memberId } });
  revalidatePath("/settings/household");
}

/**
 * Accept an invite for a user who's already signed in. Moves them into the
 * invite's household (removing their current membership if empty).
 */
export async function acceptInviteAction(rawToken: string): Promise<
  { error?: string; ok?: boolean }
> {
  const { userId } = await requireHousehold();
  const me = await prisma.user.findUnique({ where: { id: userId } });
  if (!me) return { error: "User not found" };

  const invite = await lookupInvite(rawToken, me.email);
  if (!invite) return { error: "That invite is invalid or expired." };

  // Check the user's current household for data. Refuse if non-empty.
  const currentMembership = await prisma.householdMember.findUnique({
    where: { userId },
    include: {
      household: {
        include: {
          _count: {
            select: {
              transactions: true,
              linkedAccounts: true,
              members: true,
            },
          },
        },
      },
    },
  });

  if (currentMembership) {
    const h = currentMembership.household;
    // If you're the sole member and there's no data → safe to delete the old household.
    const hasData =
      h._count.transactions > 0 || h._count.linkedAccounts > 0;
    const soleMember = h._count.members === 1;
    if (hasData) {
      return {
        error:
          "You already have data in your current household. Export or delete it first before joining another.",
      };
    }
    if (soleMember) {
      await prisma.$transaction([
        prisma.householdMember.delete({ where: { userId } }),
        prisma.household.delete({ where: { id: h.id } }),
      ]);
    } else {
      await prisma.householdMember.delete({ where: { userId } });
    }
  }

  await prisma.$transaction([
    prisma.householdMember.create({
      data: { userId, householdId: invite.householdId, role: "MEMBER" },
    }),
    prisma.householdInvite.update({
      where: { id: invite.id },
      data: { acceptedAt: new Date() },
    }),
  ]);

  revalidatePath("/settings/household");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function leaveHouseholdAction() {
  const { householdId, userId, role } = await requireHousehold();
  if (role === "OWNER") {
    throw new Error(
      "The owner can't leave. Transfer ownership or delete the household first."
    );
  }
  await prisma.householdMember.delete({ where: { userId } });

  // Create a fresh household so the user still has a working app on next login.
  const { DEFAULT_CATEGORIES } = await import("@/server/default-categories");
  await prisma.$transaction(async (tx) => {
    const h = await tx.household.create({
      data: {
        name: "My Household",
        categories: { create: DEFAULT_CATEGORIES },
      },
    });
    await tx.householdMember.create({
      data: { userId, householdId: h.id, role: "OWNER" },
    });
  });

  // Suppress unused-var warning for householdId — referenced via route revalidation.
  void householdId;

  revalidatePath("/dashboard");
  revalidatePath("/settings/household");
  redirect("/dashboard");
}

// Used from /invite/[token] when the viewer isn't signed in — tells the login
// / register pages which token to attach on sign-up.
export async function signInAndAcceptAction(
  rawToken: string,
  email: string,
  password: string
): Promise<{ error?: string }> {
  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch {
    return { error: "Invalid email or password" };
  }
  const result = await acceptInviteAction(rawToken);
  if (result.error) return { error: result.error };
  return {};
}
