import Link from "next/link";
import { ArrowLeft, Smartphone, ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { ShortcutTokenPanel } from "@/components/shortcut-token-panel";

export default async function ShortcutsSettingsPage() {
  const { userId } = await requireHousehold();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { shortcutToken: true, email: true },
  });

  const baseUrl = process.env.AUTH_URL ?? "http://localhost:3000";
  const endpoint = `${baseUrl}/api/shortcut-ingest`;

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
          Phone shortcut
        </h1>
        <div className="w-10" />
      </header>

      <p className="text-sm text-foreground/60">
        Until your bank sync is live, log transactions from your phone the
        instant they happen. Every household member can set this up once on
        their own device — the shortcut sends the charge to Kin and shows how
        much budget you have left.
      </p>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
          <Smartphone size={18} aria-hidden className="text-foreground/60" />
          Your personal token
        </h2>
        <p className="mb-4 text-sm text-foreground/60">
          This token tells Kin the transaction came from <strong>you</strong>,
          not your partner. Keep it private — treat it like a password. Anyone
          with this token can log transactions to your household.
        </p>

        <ShortcutTokenPanel
          token={user?.shortcutToken ?? null}
          endpoint={endpoint}
        />
      </section>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <h2 className="font-display mb-4 text-lg font-semibold text-foreground">
          iOS Shortcut — setup
        </h2>

        <p className="mb-4 text-sm text-foreground/60">
          You can trigger the shortcut two ways: tap it from the share sheet
          when a charge alert arrives, or set up a personal automation so it
          runs the moment the notification lands. Pick the flow that fits how
          you use your phone.
        </p>

        <details className="group mb-3 rounded-2xl border border-foreground/10 bg-input/30 p-4 text-sm text-foreground/80">
          <summary className="cursor-pointer font-semibold text-foreground">
            Step 1 — Generate your token above
          </summary>
          <p className="mt-2 text-xs text-foreground/60">
            Hit &ldquo;Generate token&rdquo; and copy it. You&rsquo;ll paste it
            into the Shortcut&rsquo;s Authorization header.
          </p>
        </details>

        <details className="group mb-3 rounded-2xl border border-foreground/10 bg-input/30 p-4 text-sm text-foreground/80">
          <summary className="cursor-pointer font-semibold text-foreground">
            Step 2 — Create the shortcut on your phone
          </summary>
          <ol className="mt-3 list-inside list-decimal space-y-2 pl-1 text-xs leading-relaxed text-foreground/70">
            <li>
              Open the <strong>Shortcuts</strong> app on your iPhone. Tap{" "}
              <strong>+</strong> to create a new one. Name it{" "}
              <em>&ldquo;Log to Kin&rdquo;</em>.
            </li>
            <li>
              Add action <strong>Ask for Input</strong>. Prompt:{" "}
              <em>&ldquo;Amount?&rdquo;</em> · Input type: <em>Number</em>.
            </li>
            <li>
              Add action <strong>Ask for Input</strong>. Prompt:{" "}
              <em>&ldquo;Merchant? (optional)&rdquo;</em> · Input type:{" "}
              <em>Text</em> · Allow empty.
            </li>
            <li>
              Add action <strong>Get Contents of URL</strong>. Expand the
              arrow:
              <ul className="mt-1 ml-4 list-inside list-disc space-y-0.5">
                <li>
                  <strong>URL</strong>: <code>{endpoint}</code>
                </li>
                <li>
                  <strong>Method</strong>: <em>POST</em>
                </li>
                <li>
                  <strong>Headers</strong>: add{" "}
                  <code>Authorization</code> →{" "}
                  <code>Bearer YOUR_TOKEN_HERE</code>
                </li>
                <li>
                  <strong>Request Body</strong>: <em>JSON</em>
                </li>
                <li>
                  Add fields:
                  <ul className="ml-4 list-inside list-disc">
                    <li>
                      <code>amount</code> (Number) → the first{" "}
                      <em>Provided Input</em> variable
                    </li>
                    <li>
                      <code>merchant</code> (Text) → the second{" "}
                      <em>Provided Input</em> variable
                    </li>
                  </ul>
                </li>
              </ul>
            </li>
            <li>
              Add action <strong>Get Dictionary Value</strong>. Key:{" "}
              <code>message</code>. Dictionary: the output of the previous
              URL action.
            </li>
            <li>
              Add action <strong>Show Notification</strong>. Body: the message
              from step 5. Title: <em>&ldquo;Kin&rdquo;</em>.
            </li>
            <li>
              Tap done. Test it by running the shortcut manually — enter{" "}
              <em>5</em> for amount and <em>Test</em> for merchant. You should
              get a notification like &ldquo;Spent $5 at Test — $XX
              left…&rdquo; and see the transaction appear in Kin.
            </li>
          </ol>
        </details>

        <details className="group mb-3 rounded-2xl border border-foreground/10 bg-input/30 p-4 text-sm text-foreground/80">
          <summary className="cursor-pointer font-semibold text-foreground">
            Step 3a — Fast path: trigger from a OnePay notification
          </summary>
          <ol className="mt-3 list-inside list-decimal space-y-2 pl-1 text-xs leading-relaxed text-foreground/70">
            <li>
              Open <strong>Shortcuts</strong> → <em>Automation</em> tab → tap{" "}
              <strong>+</strong>.
            </li>
            <li>
              Pick <strong>App</strong> (or &ldquo;Notification&rdquo; on
              newer iOS). Choose <strong>OnePay</strong>.
            </li>
            <li>
              Trigger on <em>Is Opened</em> OR, if iOS offers it,{" "}
              <em>Notification Received</em>.
            </li>
            <li>
              &ldquo;Run Immediately&rdquo; → on. Next screen, add your{" "}
              <em>Log to Kin</em> shortcut.
            </li>
          </ol>
          <p className="mt-3 rounded-xl border border-foreground/15 bg-surface px-3 py-2 text-[11px] text-foreground/50">
            Note: if iOS only offers &ldquo;When App is Opened&rdquo; and not
            a notification-based trigger, use Step 3b instead. Apple restricts
            which triggers can run without confirmation on older iOS versions.
          </p>
        </details>

        <details className="group rounded-2xl border border-foreground/10 bg-input/30 p-4 text-sm text-foreground/80">
          <summary className="cursor-pointer font-semibold text-foreground">
            Step 3b — Reliable path: tap the OnePay notification to share
          </summary>
          <ol className="mt-3 list-inside list-decimal space-y-2 pl-1 text-xs leading-relaxed text-foreground/70">
            <li>
              When OnePay sends a charge alert, long-press the notification.
            </li>
            <li>
              Copy the amount (and merchant, if shown). Open the shortcut from
              your home screen or via Siri: <em>&ldquo;Hey Siri, Log to
              Kin.&rdquo;</em>
            </li>
            <li>
              Enter the amount and merchant. Tap done. The notification
              confirms the transaction was logged and shows budget remaining.
            </li>
          </ol>
          <p className="mt-3 rounded-xl border border-foreground/15 bg-surface px-3 py-2 text-[11px] text-foreground/50">
            Once Plaid production approval lands, this whole flow becomes
            automatic — OnePay → Plaid webhook → Kin → both phones buzz.
          </p>
        </details>
      </section>

      <section className="rounded-3xl border border-clay/30 bg-clay/10 p-5 text-sm text-foreground/80">
        <div className="flex items-start gap-3">
          <ShieldAlert size={18} className="mt-0.5 shrink-0 text-clay" aria-hidden />
          <div>
            <p className="font-semibold text-foreground">
              Treat the token like a password
            </p>
            <p className="mt-1 text-xs text-foreground/60">
              Don&rsquo;t paste it in chats or cloud clipboards you share. If
              anyone else gets it, revoke and generate a new one — the old
              token stops working instantly.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
