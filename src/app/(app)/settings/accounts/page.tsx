import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, RefreshCw, Building2, Mail, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { signOut } from "@/lib/auth";
import { generateInboundToken, inboundAddress } from "@/lib/inbound-email";
import { PlaidLinkButton } from "@/components/plaid-link-button";
import { CopyButton } from "@/components/copy-button";
import { SubmitButton, SubmitIconButton } from "@/components/submit-button";
import {
  syncLinkedAccountAction,
  syncAllLinkedAccountsAction,
  disconnectLinkedAccountAction,
} from "@/server/actions/plaid";
import {
  regenerateInboundEmailTokenAction,
  disableInboundEmailAction,
} from "@/server/actions/inbound-email";

export default async function AccountsPage() {
  const { householdId, role } = await requireHousehold();

  // Auto-issue an inbound email token on first visit (OWNER only) so the
  // household always has a forwarding address.
  let household = await prisma.household.findUnique({
    where: { id: householdId },
    select: { inboundEmailToken: true },
  });
  if (!household) {
    await signOut({ redirect: false });
    redirect("/login");
  }
  if (!household.inboundEmailToken && role === "OWNER") {
    household = await prisma.household.update({
      where: { id: householdId },
      data: { inboundEmailToken: generateInboundToken() },
      select: { inboundEmailToken: true },
    });
  }

  const linkedAccounts = await prisma.linkedAccount.findMany({
    where: { householdId },
    orderBy: { createdAt: "desc" },
  });

  const recentParseAttempts = await prisma.emailParseAttempt.findMany({
    where: { householdId },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  const inboundEmail = household!.inboundEmailToken
    ? inboundAddress(household!.inboundEmailToken)
    : null;

  async function syncAll() {
    "use server";
    await syncAllLinkedAccountsAction();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="flex items-center justify-between gap-3">
        <Link
          href="/settings"
          aria-label="Back to settings"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-foreground/70 transition-all hover:bg-hover/60 hover:text-foreground active:scale-90"
        >
          <ArrowLeft size={20} />
        </Link>
        <h1 className="font-display flex-1 text-center text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
          Connected accounts
        </h1>
        <div className="w-10" />
      </header>

      {/* === Bank connections === */}
      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display flex items-center gap-2 text-xl font-semibold text-foreground">
              <Building2 size={20} aria-hidden className="text-foreground/60" />
              Banks
            </h2>
            <p className="mt-1 text-sm text-foreground/60">
              Connect via Plaid. Transactions sync automatically and update
              throughout the day.
            </p>
          </div>
          <PlaidLinkButton />
        </div>

        {linkedAccounts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-foreground/20 bg-input/30 px-6 py-8 text-center text-sm text-foreground/60">
            No banks connected yet. Click <strong>Connect a bank</strong> to
            link your first one.
            <p className="mt-2 text-xs text-foreground/40">
              Sandbox testing? Use username <code>user_good</code> + password{" "}
              <code>pass_good</code> at any &ldquo;bank.&rdquo;
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-foreground/10 overflow-hidden rounded-2xl border border-foreground/10 bg-surface">
              {linkedAccounts.map((acct) => {
                const accounts = acct.accounts as Array<{
                  account_id: string;
                  name: string;
                  mask: string | null;
                  type: string;
                }>;
                return (
                  <li
                    key={acct.id}
                    className="flex flex-wrap items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-hover/60 text-foreground/70">
                      <Building2 size={18} aria-hidden />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {acct.institutionName ?? "Connected bank"}
                      </p>
                      <p className="truncate text-xs text-foreground/50">
                        {accounts.length} account
                        {accounts.length === 1 ? "" : "s"}
                        {acct.lastSyncedAt && (
                          <>
                            {" · "}
                            Last synced {timeAgo(acct.lastSyncedAt)}
                          </>
                        )}
                      </p>
                    </div>
                    <form
                      action={async () => {
                        "use server";
                        await syncLinkedAccountAction(acct.id);
                      }}
                    >
                      <SubmitIconButton
                        aria-label="Sync now"
                        title="Sync now"
                        icon={<RefreshCw size={16} aria-hidden />}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-foreground/60 transition-all hover:bg-hover/60 hover:text-foreground active:scale-90 disabled:opacity-50"
                      />
                    </form>
                    <form
                      action={async () => {
                        "use server";
                        await disconnectLinkedAccountAction(acct.id);
                      }}
                    >
                      <SubmitButton
                        pendingChildren="…"
                        className="rounded-full px-3 py-1.5 text-xs font-semibold text-foreground/50 transition hover:bg-terracotta/10 hover:text-terracotta disabled:opacity-50"
                      >
                        Disconnect
                      </SubmitButton>
                    </form>
                  </li>
                );
              })}
            </ul>
            <form action={syncAll} className="mt-3 flex justify-end">
              <SubmitButton
                pendingChildren={
                  <>
                    <RefreshCw size={12} aria-hidden className="animate-spin motion-reduce:animate-none" />
                    Syncing…
                  </>
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-foreground/15 bg-hover/60 px-3 py-1.5 text-xs font-semibold text-foreground transition-all hover:bg-hover active:scale-95 disabled:opacity-50"
              >
                <RefreshCw size={12} aria-hidden />
                Sync all
              </SubmitButton>
            </form>
          </>
        )}
      </section>

      {/* === Email instant notifications === */}
      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <div className="mb-4">
          <h2 className="font-display flex items-center gap-2 text-xl font-semibold text-foreground">
            <Mail size={20} aria-hidden className="text-foreground/60" />
            Email — instant notifications
            <span className="rounded-full bg-clay/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-clay">
              Beta
            </span>
          </h2>
          <p className="mt-1 text-sm text-foreground/60">
            Forward bank-charge emails to your unique address and Kin parses
            them in seconds — long before Plaid would catch up.
          </p>
        </div>

        <div className="rounded-2xl border border-foreground/10 bg-input/40 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-foreground/50">
            Household forwarding address
          </p>
          {inboundEmail ? (
            <>
              <div className="mt-2 flex items-center gap-2">
                <code className="flex-1 truncate rounded-lg bg-surface px-3 py-2 font-mono text-sm text-foreground">
                  {inboundEmail}
                </code>
                <CopyButton value={inboundEmail} />
              </div>
              {role === "OWNER" ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <form action={regenerateInboundEmailTokenAction}>
                    <SubmitButton
                      pendingChildren="Generating…"
                      className="rounded-full border border-foreground/15 bg-surface px-3 py-1 text-xs font-semibold text-foreground/70 transition hover:bg-hover/60 disabled:opacity-50"
                    >
                      Generate new address
                    </SubmitButton>
                  </form>
                  <form action={disableInboundEmailAction}>
                    <SubmitButton
                      pendingChildren="…"
                      className="rounded-full border border-foreground/15 bg-surface px-3 py-1 text-xs font-semibold text-foreground/50 transition hover:bg-terracotta/10 hover:text-terracotta disabled:opacity-50"
                    >
                      Disable
                    </SubmitButton>
                  </form>
                </div>
              ) : (
                <p className="mt-3 text-xs text-foreground/50">
                  Only the household owner can rotate or disable this address.
                </p>
              )}
            </>
          ) : (
            <p className="mt-2 text-sm text-foreground/60">
              The owner hasn&rsquo;t enabled email notifications for this
              household yet.
            </p>
          )}
        </div>

        <details className="mt-4 rounded-2xl border border-foreground/10 bg-input/30 p-4 text-sm text-foreground/70">
          <summary className="cursor-pointer font-semibold text-foreground">
            How to set this up (Gmail)
          </summary>
          <ol className="mt-3 list-inside list-decimal space-y-1.5 pl-1 text-xs leading-relaxed text-foreground/60">
            <li>
              Open Gmail → ⚙️ Settings → <strong>Forwarding and POP/IMAP</strong> →{" "}
              <em>Add a forwarding address</em>. Paste the address above.
            </li>
            <li>
              Gmail emails the address a confirmation code. The code arrives
              here as an unparsed email — copy it from the &ldquo;recent
              emails&rdquo; list below and paste back into Gmail.
            </li>
            <li>
              Back in Gmail → <strong>Filters and Blocked Addresses</strong> →{" "}
              <em>Create new filter</em>. Set <code>From:</code> to your bank
              (e.g. <code>alerts@bank.com</code>) and choose{" "}
              <em>Forward it to</em> your Kin address.
            </li>
            <li>
              Make a charge. Within seconds the transaction appears in Kin
              marked <em>pending</em> until you confirm or your bank sync (Plaid)
              upgrades it.
            </li>
          </ol>
          <p className="mt-3 text-xs text-foreground/40">
            We need an inbound email service (CloudMailin, Postmark, or
            Mailgun) configured with your domain to actually receive
            forwarded emails. The hostname above (
            <code>{process.env.INBOUND_EMAIL_DOMAIN ?? "kin.local"}</code>)
            comes from <code>INBOUND_EMAIL_DOMAIN</code> in env.
          </p>
        </details>

        {recentParseAttempts.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-foreground/50">
              Recent emails
            </p>
            <ul className="divide-y divide-foreground/10 overflow-hidden rounded-2xl border border-foreground/10 bg-surface">
              {recentParseAttempts.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-hover/60 text-foreground/60">
                    {a.status === "PARSED" ? (
                      <Sparkles size={16} className="text-moss" aria-hidden />
                    ) : (
                      <Mail size={16} aria-hidden />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {a.subject || "(no subject)"}
                    </p>
                    <p className="truncate text-xs text-foreground/50">
                      {a.fromAddress ?? "unknown sender"} ·{" "}
                      {timeAgo(a.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      a.status === "PARSED"
                        ? "bg-sage/20 text-moss"
                        : a.status === "FAILED"
                          ? "bg-terracotta/15 text-terracotta"
                          : "bg-clay/20 text-clay"
                    }`}
                  >
                    {a.status.toLowerCase()}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
