"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type ActionState } from "@/server/actions/auth";
import { TryDemoButton } from "@/components/try-demo-button";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    loginAction,
    undefined
  );

  return (
    <div className="rounded-3xl border border-foreground/10 bg-surface p-8 shadow-sm">
      <h2 className="font-display mb-1 text-2xl font-semibold text-foreground">
        Welcome back
      </h2>
      <p className="mb-6 text-sm text-foreground/60">Sign in to your account</p>

      <form action={formAction} className="space-y-4">
        <Field label="Email" name="email" type="email" required />
        <Field label="Password" name="password" type="password" required />

        {state?.error && <p className="text-sm text-terracotta">{state.error}</p>}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-full bg-terracotta py-2.5 text-sm font-semibold text-cream transition-all hover:bg-terracotta/90 active:scale-[0.98] disabled:opacity-50"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-foreground/40">
        <span className="h-px flex-1 bg-foreground/10" />
        or
        <span className="h-px flex-1 bg-foreground/10" />
      </div>

      <TryDemoButton />

      <p className="mt-6 text-center text-sm text-foreground/60">
        No account?{" "}
        <Link
          href="/register"
          className="font-semibold text-terracotta hover:underline"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}

function Field({
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-foreground/80">
        {label}
      </span>
      <input
        {...props}
        className="w-full rounded-xl border border-foreground/15 bg-input/50 px-3 py-2 text-sm outline-none transition focus:border-terracotta focus:bg-surface focus:ring-2 focus:ring-terracotta/20"
      />
    </label>
  );
}
