"use client";

import { useState, useTransition } from "react";
import { Copy, Check, RefreshCw } from "lucide-react";
import {
  generateShortcutTokenAction,
  revokeShortcutTokenAction,
} from "@/server/actions/shortcuts";

export function ShortcutTokenPanel({
  token,
  endpoint,
}: {
  token: string | null;
  endpoint: string;
}) {
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [copied, setCopied] = useState<"token" | "endpoint" | null>(null);
  const [pending, startTransition] = useTransition();

  const hasExistingToken = !!token && !freshToken;
  // Only show the actual value once — on generation. If the user re-loads the
  // page, we show "rotate" but never the stored value, since it's treated
  // like a password.
  const displayToken = freshToken ?? (hasExistingToken ? "•".repeat(24) : null);

  function copy(value: string, kind: "token" | "endpoint") {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(kind);
      setTimeout(() => setCopied(null), 1500);
    });
  }

  function generate() {
    startTransition(async () => {
      const { token: newToken } = await generateShortcutTokenAction();
      setFreshToken(newToken);
    });
  }

  function revoke() {
    startTransition(async () => {
      await revokeShortcutTokenAction();
      setFreshToken(null);
    });
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-foreground/10 bg-input/40 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-foreground/50">
          Endpoint URL
        </p>
        <div className="mt-2 flex items-center gap-2">
          <code className="flex-1 truncate rounded-lg bg-surface px-3 py-2 font-mono text-xs text-foreground">
            {endpoint}
          </code>
          <button
            type="button"
            onClick={() => copy(endpoint, "endpoint")}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/15 bg-surface text-foreground/60 transition hover:bg-hover/60 hover:text-foreground"
            aria-label="Copy endpoint"
          >
            {copied === "endpoint" ? <Check size={14} /> : <Copy size={14} />}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-foreground/10 bg-input/40 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-foreground/50">
          Bearer token
        </p>
        {displayToken ? (
          <>
            <div className="mt-2 flex items-center gap-2">
              <code className="flex-1 truncate rounded-lg bg-surface px-3 py-2 font-mono text-xs text-foreground">
                {displayToken}
              </code>
              {freshToken && (
                <button
                  type="button"
                  onClick={() => copy(freshToken, "token")}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/15 bg-surface text-foreground/60 transition hover:bg-hover/60 hover:text-foreground"
                  aria-label="Copy token"
                >
                  {copied === "token" ? <Check size={14} /> : <Copy size={14} />}
                </button>
              )}
            </div>
            {freshToken ? (
              <p className="mt-2 text-[11px] text-clay">
                Copy this now — once you leave this page, the value is hidden
                and you&rsquo;ll have to rotate to see a new one.
              </p>
            ) : (
              <p className="mt-2 text-[11px] text-foreground/50">
                Your existing token is active. If you lost it, rotate to
                generate a new one.
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={generate}
                disabled={pending}
                className="inline-flex items-center gap-1.5 rounded-full border border-foreground/15 bg-surface px-3 py-1.5 text-xs font-semibold text-foreground/70 transition hover:bg-hover/60 disabled:opacity-50"
              >
                <RefreshCw size={12} aria-hidden />
                Rotate token
              </button>
              <button
                type="button"
                onClick={revoke}
                disabled={pending}
                className="rounded-full border border-foreground/15 bg-surface px-3 py-1.5 text-xs font-semibold text-foreground/50 transition hover:bg-terracotta/10 hover:text-terracotta disabled:opacity-50"
              >
                Revoke
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-foreground/70">
              You don&rsquo;t have a token yet.
            </p>
            <button
              type="button"
              onClick={generate}
              disabled={pending}
              className="mt-3 rounded-full bg-terracotta px-4 py-2 text-xs font-semibold text-cream transition hover:bg-terracotta/90 disabled:opacity-50"
            >
              {pending ? "Generating…" : "Generate token"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
