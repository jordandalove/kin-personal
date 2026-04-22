import Link from "next/link";
import { ArrowLeft, Users, UserPlus, X } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { HouseholdInviteForm } from "@/components/household-invite-form";
import { HouseholdRenameForm } from "@/components/household-rename-form";
import { SubmitButton } from "@/components/submit-button";
import {
  revokeInviteAction,
  removeMemberAction,
  leaveHouseholdAction,
} from "@/server/actions/household";

export default async function HouseholdSettingsPage() {
  const { householdId, userId, role } = await requireHousehold();

  const household = await prisma.household.findUnique({
    where: { id: householdId },
    include: {
      members: {
        include: { user: { select: { email: true, name: true } } },
        orderBy: { joinedAt: "asc" },
      },
      invites: {
        where: { acceptedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!household) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="flex items-center justify-between gap-3">
        <Link
          href="/settings"
          aria-label="Back to settings"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-foreground/70 transition-all hover:bg-hover/60 hover:text-foreground active:scale-90"
        >
          <ArrowLeft size={20} />
        </Link>
        <h1 className="font-display flex-1 text-center text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
          Household
        </h1>
        <div className="w-10" />
      </header>

      <p className="text-sm text-foreground/60">
        Everyone in your household shares the same budgets, transactions, and
        connected accounts. Invite your partner so you both see the same thing
        — and both get notified when either of you spends.
      </p>

      {/* === Name === */}
      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <h2 className="font-display mb-4 text-lg font-semibold text-foreground">
          Name
        </h2>
        {role === "OWNER" ? (
          <HouseholdRenameForm initialName={household.name} />
        ) : (
          <p className="text-sm text-foreground/70">{household.name}</p>
        )}
      </section>

      {/* === Members === */}
      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
          <Users size={18} aria-hidden className="text-foreground/60" />
          Members
          <span className="rounded-full bg-hover/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-foreground/60">
            {household.members.length}
          </span>
        </h2>

        <ul className="divide-y divide-foreground/10 overflow-hidden rounded-2xl border border-foreground/10 bg-surface">
          {household.members.map((m) => (
            <li
              key={m.id}
              className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-hover/60 text-sm font-semibold text-foreground/60">
                {(m.user.name ?? m.user.email).charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {m.user.name ?? m.user.email}
                  {m.userId === userId && (
                    <span className="ml-2 text-xs font-normal text-foreground/50">
                      (you)
                    </span>
                  )}
                </p>
                <p className="truncate text-xs text-foreground/50">
                  {m.user.email}
                </p>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  m.role === "OWNER"
                    ? "bg-terracotta/15 text-terracotta"
                    : "bg-sage/15 text-moss"
                }`}
              >
                {m.role.toLowerCase()}
              </span>
              {role === "OWNER" && m.userId !== userId && (
                <form
                  action={async () => {
                    "use server";
                    await removeMemberAction(m.id);
                  }}
                >
                  <SubmitButton
                    pendingChildren="…"
                    className="rounded-full px-3 py-1 text-xs font-semibold text-foreground/50 transition hover:bg-terracotta/10 hover:text-terracotta disabled:opacity-50"
                  >
                    Remove
                  </SubmitButton>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* === Invite === */}
      {role === "OWNER" && (
        <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
          <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
            <UserPlus size={18} aria-hidden className="text-foreground/60" />
            Invite someone
          </h2>
          <p className="mb-4 text-sm text-foreground/60">
            We&rsquo;ll email them a link. The link expires in 7 days.
          </p>
          <HouseholdInviteForm />

          {household.invites.length > 0 && (
            <>
              <p className="mt-6 mb-2 text-xs font-semibold uppercase tracking-wider text-foreground/50">
                Pending invites
              </p>
              <ul className="divide-y divide-foreground/10 overflow-hidden rounded-2xl border border-foreground/10 bg-surface">
                {household.invites.map((inv) => (
                  <li
                    key={inv.id}
                    className="flex items-center gap-3 px-4 py-3 sm:px-5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {inv.email}
                      </p>
                      <p className="text-xs text-foreground/50">
                        Expires{" "}
                        {inv.expiresAt.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <form
                      action={async () => {
                        "use server";
                        await revokeInviteAction(inv.id);
                      }}
                    >
                      <SubmitButton
                        pendingChildren="…"
                        aria-label="Revoke invite"
                        className="flex h-8 w-8 items-center justify-center rounded-full text-foreground/40 transition hover:bg-terracotta/10 hover:text-terracotta disabled:opacity-50"
                      >
                        <X size={16} aria-hidden />
                      </SubmitButton>
                    </form>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {/* === Leave (members only) === */}
      {role !== "OWNER" && (
        <section className="rounded-3xl border border-dashed border-foreground/15 bg-input/30 p-5 text-sm text-foreground/70">
          <p className="mb-3 font-semibold text-foreground">Leave household</p>
          <p className="mb-4 text-xs text-foreground/60">
            You&rsquo;ll lose access to this household&rsquo;s data. A fresh
            personal household will be created for you so the app keeps working.
          </p>
          <form action={leaveHouseholdAction}>
            <SubmitButton
              pendingChildren="Leaving…"
              className="rounded-full border border-foreground/15 bg-surface px-4 py-2 text-xs font-semibold text-terracotta transition hover:bg-terracotta/10 disabled:opacity-50"
            >
              Leave this household
            </SubmitButton>
          </form>
        </section>
      )}
    </div>
  );
}
