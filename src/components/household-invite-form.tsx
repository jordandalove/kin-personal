"use client";

import { useActionState, useState } from "react";
import { Copy, Check } from "lucide-react";
import {
  inviteMemberAction,
  type HouseholdActionState,
} from "@/server/actions/household";

const inputCls =
  "w-full rounded-xl border border-foreground/15 bg-input/50 px-3 py-2 text-sm outline-none transition focus:border-terracotta focus:bg-surface focus:ring-2 focus:ring-terracotta/20";

export function HouseholdInviteForm() {
  const [state, formAction, pending] = useActionState<
    HouseholdActionState,
    FormData
  >(inviteMemberAction, undefined);
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!state?.inviteUrl) return;
    await navigator.clipboard.writeText(state.inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <form action={formAction} className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          name="email"
          type="email"
          required
          placeholder="partner@example.com"
          className={`${inputCls} sm:flex-1`}
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-terracotta px-4 py-2 text-sm font-semibold text-cream transition hover:bg-terracotta/90 disabled:opacity-40"
        >
          {pending ? "Sending…" : "Send invite"}
        </button>
      </div>
      {state?.error && (
        <p className="text-xs text-terracotta">{state.error}</p>
      )}
      {state?.ok && state.inviteUrl && (
        <div className="rounded-xl border border-sage/30 bg-sage/10 p-3 text-xs text-foreground/80">
          <p className="font-semibold text-moss">Invite sent.</p>
          <p className="mt-1 text-foreground/60">
            Email&rsquo;s on the way. If it doesn&rsquo;t arrive, share this
            link directly:
          </p>
          <div className="mt-2 flex items-center gap-2">
            <code className="flex-1 truncate rounded-lg bg-surface px-2 py-1.5 font-mono text-[11px] text-foreground">
              {state.inviteUrl}
            </code>
            <button
              type="button"
              onClick={copy}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-foreground/15 bg-surface text-foreground/60 transition hover:bg-hover/60 hover:text-foreground"
              aria-label="Copy link"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
