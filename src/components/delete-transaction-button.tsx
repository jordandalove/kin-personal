"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteTransactionAction } from "@/server/actions/transactions";

/**
 * Confirm-then-delete button for a transaction. Two-tap: first tap arms the
 * button (turns red "Confirm delete?"), second tap fires the server action.
 * Auto-disarms after 4 seconds.
 */
export function DeleteTransactionButton({
  id,
  redirectTo = "/transactions",
}: {
  id: string;
  redirectTo?: string;
}) {
  const [armed, setArmed] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function onClick() {
    if (!armed) {
      setArmed(true);
      setTimeout(() => setArmed(false), 4000);
      return;
    }
    startTransition(async () => {
      await deleteTransactionAction(id);
      router.push(redirectTo);
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className={
        armed
          ? "inline-flex items-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-sm font-semibold text-cream transition-all hover:bg-terracotta/90 active:scale-95 disabled:opacity-50"
          : "inline-flex items-center gap-1.5 rounded-full border border-foreground/15 bg-surface px-4 py-2 text-sm font-semibold text-foreground/60 transition-all hover:bg-terracotta/10 hover:text-terracotta active:scale-95 disabled:opacity-50"
      }
    >
      <Trash2 size={14} aria-hidden />
      {pending ? "Deleting…" : armed ? "Tap again to confirm" : "Delete"}
    </button>
  );
}
