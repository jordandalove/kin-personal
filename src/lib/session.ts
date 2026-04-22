import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  return session.user.id;
}

export type HouseholdContext = {
  userId: string;
  householdId: string;
  role: "OWNER" | "MEMBER";
};

/**
 * Resolve the signed-in user's active household + role. Throws on
 * unauthorized or if the user has no membership (which shouldn't happen
 * after registration auto-creates a household, but defense in depth).
 */
export async function requireHousehold(): Promise<HouseholdContext> {
  const userId = await requireUserId();
  const membership = await prisma.householdMember.findUnique({
    where: { userId },
    select: { householdId: true, role: true },
  });
  if (!membership) throw new Error("No household for user");
  return {
    userId,
    householdId: membership.householdId,
    role: membership.role,
  };
}
