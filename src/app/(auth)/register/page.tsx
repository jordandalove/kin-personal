"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { registerAction, type ActionState } from "@/server/actions/auth";
import { TryDemoButton } from "@/components/try-demo-button";

export default function RegisterPage() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    registerAction,
    undefined
  );
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("invite") ?? "";
  const prefillEmail = searchParams.get("email") ?? "";
  const joiningInvite = !!inviteToken;

  return (
    <div className="rounded-3xl border border-foreground/10 bg-surface p-8 shadow-sm">
      <h2 className="font-display mb-1 text-2xl font-semibold text-foreground">
        {joiningInvite ? "Join the household" : "Create your account"}
      </h2>
      <p className="mb-6 text-sm text-foreground/60">
        {joiningInvite
          ? "Create your Kin account to accept the invite."
          : "Start tracking with your people"}
      </p>

      <form action={formAction} className="space-y-4">
        {inviteToken && (
          <input type="hidden" name="inviteToken" value={inviteToken} />
        )}
        <Field label="Name" name="name" type="text" />
        <Field
          label="Email"
          name="email"
          type="email"
          required
          defaultValue={prefillEmail}
          readOnly={joiningInvite}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          minLength={10}
          required
        />

        {state?.error && <p className="text-sm text-terracotta">{state.error}</p>}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-full bg-terracotta py-2.5 text-sm font-semibold text-cream transition-all hover:bg-terracotta/90 active:scale-[0.98] disabled:opacity-50"
        >
          {pending ? "Creating…" : "Create account"}
        </button>
      </form>

      {!joiningInvite && (
        <>
          <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-foreground/40">
            <span className="h-px flex-1 bg-foreground/10" />
            or
            <span className="h-px flex-1 bg-foreground/10" />
          </div>

          <TryDemoButton />
        </>
      )}

      <p className="mt-6 text-center text-sm text-foreground/60">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-terracotta hover:underline"
        >
          Sign in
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
