"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { acceptInviteAction } from "@/server/actions/household";

/**
 * Three paths:
 *  1. Already signed in as the invited email → one "Accept invite" button.
 *  2. Has an account but not signed in → sign in then accept.
 *  3. No account yet → send to /register with the token preserved.
 */
export function InviteAcceptPanel({
  token,
  email,
  alreadySignedIn,
  hasAccount,
}: {
  token: string;
  email: string;
  alreadySignedIn: boolean;
  hasAccount: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function accept() {
    startTransition(async () => {
      setError(null);
      const res = await acceptInviteAction(token);
      if (res.error) {
        setError(res.error);
        return;
      }
      router.push("/dashboard");
    });
  }

  if (alreadySignedIn) {
    return (
      <div className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <p className="text-sm text-foreground/70">
          Signed in as <strong>{email}</strong>. Ready to join?
        </p>
        {error && <p className="mt-3 text-xs text-terracotta">{error}</p>}
        <button
          type="button"
          onClick={accept}
          disabled={pending}
          className="mt-4 w-full rounded-full bg-terracotta px-5 py-2.5 text-sm font-semibold text-cream transition hover:bg-terracotta/90 disabled:opacity-50"
        >
          {pending ? "Joining…" : "Accept invite"}
        </button>
      </div>
    );
  }

  if (hasAccount) {
    const loginUrl = `/login?invite=${encodeURIComponent(token)}`;
    return (
      <div className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <p className="text-sm text-foreground/70">
          You already have a Kin account. Sign in with <strong>{email}</strong>{" "}
          to accept.
        </p>
        <Link
          href={loginUrl}
          className="mt-4 block w-full rounded-full bg-terracotta px-5 py-2.5 text-center text-sm font-semibold text-cream transition hover:bg-terracotta/90"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const registerUrl = `/register?invite=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`;
  return (
    <div className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
      <p className="text-sm text-foreground/70">
        Create your account to join. We&rsquo;ll use <strong>{email}</strong> —
        it matches the invite.
      </p>
      <Link
        href={registerUrl}
        className="mt-4 block w-full rounded-full bg-terracotta px-5 py-2.5 text-center text-sm font-semibold text-cream transition hover:bg-terracotta/90"
      >
        Create account
      </Link>
      <p className="mt-3 text-center text-xs text-foreground/50">
        Already have an account?{" "}
        <Link
          href={`/login?invite=${encodeURIComponent(token)}`}
          className="font-semibold text-terracotta hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
