"use client";

import { useActionState, useState } from "react";
import type { RuleActionState } from "@/server/actions/rules";

export type RuleFormCategory = {
  id: string;
  name: string;
  isIncome: boolean;
};

type Defaults = {
  name?: string | null;
  matchDescription?: string | null;
  matchMinAmount?: number | null;
  matchMaxAmount?: number | null;
  matchType?: "INCOME" | "EXPENSE" | null;
  setCategoryId?: string | null;
  setDescription?: string | null;
  enabled?: boolean;
};

const inputCls =
  "w-full rounded-xl border border-foreground/15 bg-input/50 px-3 py-2 text-sm outline-none transition focus:border-terracotta focus:bg-surface focus:ring-2 focus:ring-terracotta/20";

const selectCls =
  inputCls +
  " appearance-none pr-9 bg-chevron bg-no-repeat bg-[length:1rem_1rem] bg-[right_0.625rem_center]";

export function RuleForm({
  mode,
  action,
  categories,
  defaults,
  submitLabel,
}: {
  mode: "create" | "edit";
  action: (
    prev: RuleActionState,
    formData: FormData
  ) => Promise<RuleActionState>;
  categories: RuleFormCategory[];
  defaults?: Defaults;
  submitLabel?: string;
}) {
  const [state, formAction, pending] = useActionState<RuleActionState, FormData>(
    action,
    undefined
  );

  const [enabled, setEnabled] = useState(defaults?.enabled ?? true);
  const [matchType, setMatchType] = useState<string>(defaults?.matchType ?? "");

  return (
    <form action={formAction} className="space-y-6">
      <div>
        <Label>Rule name (optional)</Label>
        <input
          type="text"
          name="name"
          defaultValue={defaults?.name ?? ""}
          maxLength={80}
          placeholder="e.g. Coffee shops to Coffee category"
          className={inputCls}
        />
        <p className="mt-1 text-xs text-foreground/50">
          Just for your reference. Helps when you have lots of rules.
        </p>
      </div>

      <fieldset className="space-y-3 rounded-2xl border border-foreground/10 bg-input/30 p-4">
        <legend className="px-2 text-xs font-semibold uppercase tracking-wider text-foreground/60">
          When a transaction…
        </legend>

        <div>
          <Label>Description contains</Label>
          <input
            type="text"
            name="matchDescription"
            defaultValue={defaults?.matchDescription ?? ""}
            maxLength={120}
            placeholder='e.g. "starbucks"'
            className={inputCls}
          />
          <p className="mt-1 text-xs text-foreground/50">
            Case-insensitive substring. Matches description OR merchant name.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Min amount</Label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-foreground/50">
                $
              </span>
              <input
                type="number"
                name="matchMinAmount"
                step="0.01"
                min="0"
                inputMode="decimal"
                defaultValue={defaults?.matchMinAmount ?? ""}
                placeholder="0.00"
                className={`${inputCls} pl-6`}
              />
            </div>
          </div>
          <div>
            <Label>Max amount</Label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-foreground/50">
                $
              </span>
              <input
                type="number"
                name="matchMaxAmount"
                step="0.01"
                min="0"
                inputMode="decimal"
                defaultValue={defaults?.matchMaxAmount ?? ""}
                placeholder="No max"
                className={`${inputCls} pl-6`}
              />
            </div>
          </div>
        </div>

        <div>
          <Label>Type</Label>
          <select
            name="matchType"
            value={matchType}
            onChange={(e) => setMatchType(e.target.value)}
            className={selectCls}
          >
            <option value="">Either income or expense</option>
            <option value="EXPENSE">Expense only</option>
            <option value="INCOME">Income only</option>
          </select>
        </div>
      </fieldset>

      <fieldset className="space-y-3 rounded-2xl border border-terracotta/20 bg-terracotta/5 p-4">
        <legend className="px-2 text-xs font-semibold uppercase tracking-wider text-terracotta">
          Then…
        </legend>

        <div>
          <Label>Set category</Label>
          <select
            name="setCategoryId"
            defaultValue={defaults?.setCategoryId ?? ""}
            className={selectCls}
          >
            <option value="">Don&rsquo;t change</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.isIncome ? " (income)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <Label>Rename description</Label>
          <input
            type="text"
            name="setDescription"
            defaultValue={defaults?.setDescription ?? ""}
            maxLength={200}
            placeholder='e.g. "Morning coffee"'
            className={inputCls}
          />
          <p className="mt-1 text-xs text-foreground/50">
            Leave blank to keep the original.
          </p>
        </div>
      </fieldset>

      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-foreground/10 bg-input/30 p-4">
        <input
          type="checkbox"
          name="enabled"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          className="mt-1 h-4 w-4 accent-terracotta"
        />
        <div>
          <p className="text-sm font-semibold text-foreground">Active</p>
          <p className="mt-0.5 text-xs text-foreground/60">
            Disabled rules don&rsquo;t fire on new transactions, but stay
            saved so you can re-enable later.
          </p>
        </div>
      </label>

      {state?.error && (
        <p className="rounded-xl border border-terracotta/30 bg-terracotta/10 px-3 py-2 text-sm text-terracotta">
          {state.error}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-terracotta px-5 py-2 text-sm font-semibold text-cream transition-all hover:bg-terracotta/90 active:scale-[0.98] disabled:opacity-50"
        >
          {pending
            ? "Saving…"
            : (submitLabel ?? (mode === "create" ? "Create rule" : "Save"))}
        </button>
      </div>
    </form>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-foreground/50">
      {children}
    </span>
  );
}
