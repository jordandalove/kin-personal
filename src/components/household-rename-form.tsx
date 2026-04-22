"use client";

import { useActionState, useState } from "react";
import {
  renameHouseholdAction,
  type HouseholdActionState,
} from "@/server/actions/household";

const inputCls =
  "w-full rounded-xl border border-foreground/15 bg-input/50 px-3 py-2 text-sm outline-none transition focus:border-terracotta focus:bg-surface focus:ring-2 focus:ring-terracotta/20";

export function HouseholdRenameForm({ initialName }: { initialName: string }) {
  const [state, formAction, pending] = useActionState<
    HouseholdActionState,
    FormData
  >(renameHouseholdAction, undefined);
  const [name, setName] = useState(initialName);
  const dirty = name.trim() !== initialName.trim();

  return (
    <form action={formAction} className="space-y-3">
      <input
        name="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={80}
        className={inputCls}
        placeholder="My Household"
      />
      {state?.error && (
        <p className="text-xs text-terracotta">{state.error}</p>
      )}
      {state?.ok && (
        <p className="text-xs text-moss">Saved.</p>
      )}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={!dirty || pending}
          className="rounded-full bg-terracotta px-4 py-2 text-xs font-semibold text-cream transition hover:bg-terracotta/90 disabled:opacity-40"
        >
          {pending ? "Saving…" : "Save name"}
        </button>
      </div>
    </form>
  );
}
