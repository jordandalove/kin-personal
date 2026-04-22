"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { usePlaidLink } from "react-plaid-link";
import { Plus } from "lucide-react";
import {
  createLinkTokenAction,
  exchangePublicTokenAction,
} from "@/server/actions/plaid";

export function PlaidLinkButton() {
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [exchanging, setExchanging] = useState(false);

  const fetchLinkToken = useCallback(() => {
    setError(null);
    startTransition(async () => {
      const result = await createLinkTokenAction();
      if (result.error) setError(result.error);
      setLinkToken(result.linkToken);
    });
  }, []);

  useEffect(() => {
    fetchLinkToken();
  }, [fetchLinkToken]);

  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess: async (publicToken, metadata) => {
      setExchanging(true);
      const result = await exchangePublicTokenAction(publicToken, {
        institutionId: metadata.institution?.institution_id,
        institutionName: metadata.institution?.name,
      });
      setExchanging(false);
      if (result.error) {
        setError(result.error);
      } else {
        // Refresh link token for next click.
        fetchLinkToken();
      }
    },
    onExit: (err) => {
      if (err) setError(err.display_message || err.error_message || "Exit.");
    },
  });

  const disabled = !ready || pending || exchanging;
  const label = pending
    ? "Preparing…"
    : exchanging
      ? "Connecting…"
      : "Connect a bank";

  return (
    <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
      <button
        type="button"
        onClick={() => open()}
        disabled={disabled}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-sm font-semibold text-cream shadow-sm transition-all hover:bg-terracotta/90 active:scale-[0.98] disabled:opacity-50 sm:w-auto"
      >
        <Plus size={16} aria-hidden />
        {label}
      </button>
      {error && (
        <p className="rounded-xl border border-terracotta/30 bg-terracotta/10 px-3 py-2 text-left text-xs leading-snug text-terracotta sm:max-w-sm sm:text-right">
          {error}
        </p>
      )}
    </div>
  );
}
