"use client";

import { useActionState, useEffect, useRef } from "react";
import type { TxActionState } from "@/server/actions/transactions";

export type TransactionFormCategory = {
  id: string;
  name: string;
  icon: string | null;
  isIncome: boolean;
};

type Mode = "create" | "edit";

type Defaults = {
  categoryId?: string;
  amount?: string;
  type?: "INCOME" | "EXPENSE";
  date?: string; // YYYY-MM-DD
  description?: string;
};

export function TransactionForm({
  mode,
  categories,
  action,
  defaults,
  submitLabel,
}: {
  mode: Mode;
  categories: TransactionFormCategory[];
  action: (prev: TxActionState, formData: FormData) => Promise<TxActionState>;
  defaults?: Defaults;
  submitLabel?: string;
}) {
  const [state, formAction, pending] = useActionState<TxActionState, FormData>(
    action,
    undefined
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (mode === "create" && !pending && state === undefined) {
      formRef.current?.reset();
    }
  }, [mode, pending, state]);

  const today = new Date().toISOString().slice(0, 10);
  const defaultDate = defaults?.date ?? today;

  return (
    <form
      ref={formRef}
      action={formAction}
      className="grid grid-cols-1 gap-3 md:grid-cols-[auto_1fr_1fr_1fr_auto_auto]"
    >
      <div>
        <Label>Type</Label>
        <select
          name="type"
          defaultValue={defaults?.type ?? "EXPENSE"}
          className={selectCls}
        >
          <option value="EXPENSE">Expense</option>
          <option value="INCOME">Income</option>
        </select>
      </div>

      <div>
        <Label>Amount</Label>
        <input
          type="number"
          name="amount"
          step="0.01"
          min="0.01"
          inputMode="decimal"
          placeholder="0.00"
          defaultValue={defaults?.amount}
          required
          className={inputCls}
        />
      </div>

      <div>
        <Label>Category</Label>
        <select
          name="categoryId"
          defaultValue={defaults?.categoryId ?? ""}
          required
          className={selectCls}
        >
          <option value="" disabled>
            Choose…
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.isIncome ? " (income)" : ""}
            </option>
          ))}
        </select>
      </div>

      <div>
        <Label>Date</Label>
        <input
          type="date"
          name="date"
          defaultValue={defaultDate}
          required
          className={inputCls}
        />
      </div>

      <div className="md:col-span-2">
        <Label>Description</Label>
        <input
          type="text"
          name="description"
          placeholder="Optional note"
          defaultValue={defaults?.description}
          maxLength={200}
          className={inputCls}
        />
      </div>

      {state?.error && (
        <p className="col-span-full text-sm text-terracotta">{state.error}</p>
      )}

      <div className="col-span-full flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-terracotta px-5 py-2 text-sm font-semibold text-cream transition-all hover:bg-terracotta/90 active:scale-[0.98] disabled:opacity-50"
        >
          {pending
            ? "Saving…"
            : (submitLabel ?? (mode === "create" ? "Add" : "Save"))}
        </button>
      </div>
    </form>
  );
}

const inputCls =
  "w-full rounded-xl border border-foreground/15 bg-input/50 px-3 py-2 text-sm outline-none transition focus:border-terracotta focus:bg-surface focus:ring-2 focus:ring-terracotta/20";

const selectCls =
  inputCls +
  " appearance-none pr-9 bg-chevron bg-no-repeat bg-[length:1rem_1rem] bg-[right_0.625rem_center]";

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-foreground/50">
      {children}
    </span>
  );
}
