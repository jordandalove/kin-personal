"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  verifyOtpAction,
  type OtpActionState,
} from "@/server/actions/otp";

export default function VerifyOtpPage() {
  const [state, formAction, pending] = useActionState<OtpActionState, FormData>(
    verifyOtpAction,
    undefined
  );

  return (
    <div className="rounded-3xl border border-foreground/10 bg-surface p-8 shadow-sm">
      <h2 className="font-display mb-1 text-2xl font-semibold text-foreground">
        Check your email
      </h2>
      <p className="mb-6 text-sm text-foreground/60">
        We sent a 6-digit code. Enter it below to finish signing in.
      </p>

      <form action={formAction} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-foreground/80">
            Code
          </span>
          <input
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            minLength={6}
            autoFocus
            required
            placeholder="000000"
            className="font-display w-full rounded-xl border border-foreground/15 bg-input/50 px-3 py-3 text-center text-2xl tracking-[0.5em] outline-none transition focus:border-terracotta focus:bg-surface focus:ring-2 focus:ring-terracotta/20"
          />
        </label>

        {state?.error && (
          <p className="text-sm text-terracotta">{state.error}</p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-full bg-terracotta py-2.5 text-sm font-semibold text-cream transition-all hover:bg-terracotta/90 active:scale-[0.98] disabled:opacity-50"
        >
          {pending ? "Verifying…" : "Verify"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-foreground/60">
        Didn&rsquo;t get it?{" "}
        <Link
          href="/login"
          className="font-semibold text-terracotta hover:underline"
        >
          Try signing in again
        </Link>
      </p>
    </div>
  );
}
