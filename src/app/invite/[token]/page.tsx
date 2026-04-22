import Link from "next/link";
import { notFound } from "next/navigation";
import { KinLogo } from "@/components/kin-logo";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { lookupInvite } from "@/lib/invites";
import { InviteAcceptPanel } from "@/components/invite-accept-panel";

export default async function InviteAcceptPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invite = await lookupInvite(token);
  if (!invite) notFound();

  const [household, inviter, session, existingUser] = await Promise.all([
    prisma.household.findUnique({
      where: { id: invite.householdId },
      select: { name: true },
    }),
    prisma.user.findUnique({
      where: { id: invite.invitedByUserId },
      select: { email: true, name: true },
    }),
    auth(),
    prisma.user.findUnique({
      where: { email: invite.email },
      select: { id: true, memberships: { select: { householdId: true } } },
    }),
  ]);

  const signedInAsRightUser =
    !!session?.user?.email &&
    session.user.email.toLowerCase() === invite.email.toLowerCase();
  const signedInAsWrongUser =
    !!session?.user?.email &&
    session.user.email.toLowerCase() !== invite.email.toLowerCase();
  const hasAccount = !!existingUser;
  const alreadyInHousehold =
    existingUser?.memberships.some(
      (m) => m.householdId === invite.householdId
    ) ?? false;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-8 flex flex-col items-center gap-2">
        <KinLogo variant="icon" size={56} />
        <h1 className="font-display text-3xl font-medium tracking-tight text-foreground">
          You&rsquo;re invited
        </h1>
        <p className="max-w-sm text-center text-sm text-foreground/60">
          <strong>{inviter?.name ?? inviter?.email ?? "Someone"}</strong>{" "}
          invited you to join{" "}
          <strong>{household?.name ?? "their household"}</strong> on Kin.
        </p>
      </div>

      <div className="w-full max-w-sm">
        {alreadyInHousehold ? (
          <div className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 text-center backdrop-blur">
            <p className="text-sm text-foreground/70">
              You&rsquo;re already in this household.
            </p>
            <Link
              href="/dashboard"
              className="mt-4 inline-block rounded-full bg-terracotta px-5 py-2 text-sm font-semibold text-cream transition hover:bg-terracotta/90"
            >
              Go to dashboard
            </Link>
          </div>
        ) : signedInAsWrongUser ? (
          <div className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
            <p className="text-sm text-foreground/70">
              This invite is for <strong>{invite.email}</strong>, but
              you&rsquo;re signed in as <strong>{session!.user!.email}</strong>.
            </p>
            <p className="mt-3 text-xs text-foreground/50">
              Sign out and use the invited email to accept.
            </p>
            <form action="/api/auth/signout" method="POST" className="mt-4">
              <button
                type="submit"
                className="w-full rounded-full border border-foreground/15 bg-surface px-5 py-2 text-sm font-semibold text-foreground/70 transition hover:bg-hover/60"
              >
                Sign out
              </button>
            </form>
          </div>
        ) : (
          <InviteAcceptPanel
            token={token}
            email={invite.email}
            alreadySignedIn={signedInAsRightUser}
            hasAccount={hasAccount}
          />
        )}
      </div>
    </div>
  );
}
