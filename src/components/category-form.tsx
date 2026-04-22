"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import type { CategoryActionState } from "@/server/actions/categories";
import { CategoryIcon, ICON_NAMES } from "@/components/category-icon";
import { suggestIconsForName } from "@/lib/icon-suggest";

const PALETTE: { name: string; hex: string }[] = [
  { name: "Terracotta", hex: "#C85A3C" },
  { name: "Clay", hex: "#E8A07A" },
  { name: "Sage", hex: "#8BA583" },
  { name: "Moss", hex: "#556B48" },
  { name: "Butter", hex: "#F5E6C8" },
  { name: "Warm", hex: "#F7EBD9" },
  { name: "Ink", hex: "#2A1F18" },
  { name: "Slate", hex: "#6B7280" },
];

type Mode = "create" | "edit";

type Defaults = {
  name?: string;
  icon?: string;
  color?: string;
  isIncome?: boolean;
};

export function CategoryForm({
  mode,
  action,
  defaults,
  submitLabel,
}: {
  mode: Mode;
  action: (
    prev: CategoryActionState,
    formData: FormData
  ) => Promise<CategoryActionState>;
  defaults?: Defaults;
  submitLabel?: string;
}) {
  const [state, formAction, pending] = useActionState<
    CategoryActionState,
    FormData
  >(action, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  const [color, setColor] = useState(defaults?.color ?? PALETTE[0].hex);
  const [icon, setIcon] = useState(defaults?.icon ?? "");
  const [iconSearch, setIconSearch] = useState("");
  const [categoryName, setCategoryName] = useState(defaults?.name ?? "");

  const filteredIcons = useMemo(() => {
    const q = iconSearch.trim().toLowerCase();
    if (!q) return ICON_NAMES;
    return ICON_NAMES.filter((n) => n.toLowerCase().includes(q));
  }, [iconSearch]);

  const suggestions = useMemo(
    () => suggestIconsForName(categoryName),
    [categoryName]
  );

  useEffect(() => {
    if (mode === "create" && state?.ok) {
      formRef.current?.reset();
      setColor(PALETTE[0].hex);
      setIcon("");
      setIconSearch("");
      setCategoryName("");
    }
  }, [mode, state?.ok]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto]"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="md:col-span-2">
          <Label>Name</Label>
          <input
            type="text"
            name="name"
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
            required
            maxLength={40}
            placeholder="e.g. Coffee shops"
            className={inputCls}
          />
        </div>

        <div>
          <Label>Type</Label>
          <div className="flex gap-2">
            <Radio
              name="isIncome"
              value="false"
              label="Expense"
              defaultChecked={!defaults?.isIncome}
            />
            <Radio
              name="isIncome"
              value="true"
              label="Income"
              defaultChecked={!!defaults?.isIncome}
            />
          </div>
        </div>

        <div className="md:col-span-2">
          <Label>Color</Label>
          <input type="hidden" name="color" value={color} />
          <div className="flex flex-wrap gap-2">
            {PALETTE.map((p) => (
              <button
                type="button"
                key={p.hex}
                onClick={() => setColor(p.hex)}
                aria-label={p.name}
                className={`h-9 w-9 rounded-full border-2 transition ${
                  color === p.hex
                    ? "border-foreground scale-110"
                    : "border-transparent hover:border-foreground/30"
                }`}
                style={{ background: p.hex }}
              />
            ))}
          </div>
        </div>

        <div className="md:col-span-2">
          <Label>Icon</Label>
          <input type="hidden" name="icon" value={icon} />

          {suggestions.length > 0 && (
            <div className="mb-2 flex flex-wrap items-center gap-1 rounded-xl border border-terracotta/20 bg-terracotta/5 p-2">
              <span className="mr-1 px-1 text-xs font-semibold uppercase tracking-wider text-terracotta">
                ✨ Suggested
              </span>
              {suggestions.map((n) => {
                const selected = icon === n;
                return (
                  <button
                    type="button"
                    key={`sug-${n}`}
                    onClick={() => setIcon(n)}
                    title={n}
                    aria-label={n}
                    aria-pressed={selected}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
                      selected
                        ? "bg-terracotta text-cream"
                        : "text-foreground/70 hover:bg-surface hover:text-foreground"
                    }`}
                  >
                    <CategoryIcon name={n} size={18} />
                  </button>
                );
              })}
            </div>
          )}

          <input
            type="text"
            value={iconSearch}
            onChange={(e) => setIconSearch(e.target.value)}
            placeholder="Search icons…"
            className={`${inputCls} mb-2`}
          />
          <div className="grid max-h-60 grid-cols-6 gap-1 overflow-y-auto rounded-xl border border-foreground/10 bg-input/30 p-2 sm:grid-cols-8 md:grid-cols-12">
            {filteredIcons.map((n) => {
              const selected = icon === n;
              return (
                <button
                  type="button"
                  key={n}
                  onClick={() => setIcon(n)}
                  title={n}
                  aria-label={n}
                  aria-pressed={selected}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
                    selected
                      ? "bg-terracotta text-cream"
                      : "text-foreground/70 hover:bg-hover/80 hover:text-foreground"
                  }`}
                >
                  <CategoryIcon name={n} size={18} />
                </button>
              );
            })}
            {filteredIcons.length === 0 && (
              <p className="col-span-full py-4 text-center text-xs text-foreground/50">
                No icons match &ldquo;{iconSearch}&rdquo;
              </p>
            )}
          </div>
        </div>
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
            : (submitLabel ?? (mode === "create" ? "Add category" : "Save"))}
        </button>
      </div>
    </form>
  );
}

function Radio({
  name,
  value,
  label,
  defaultChecked,
}: {
  name: string;
  value: string;
  label: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-foreground/15 bg-input/50 px-3 py-2 text-sm transition has-checked:border-terracotta has-checked:bg-surface has-checked:text-foreground">
      <input
        type="radio"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        className="accent-terracotta"
      />
      <span className="font-semibold text-foreground/80">{label}</span>
    </label>
  );
}

const inputCls =
  "w-full rounded-xl border border-foreground/15 bg-input/50 px-3 py-2 text-sm outline-none transition focus:border-terracotta focus:bg-surface focus:ring-2 focus:ring-terracotta/20";

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-foreground/50">
      {children}
    </span>
  );
}
