"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import {
  createCategoryGroupAction,
  updateCategoryGroupAction,
  deleteCategoryGroupAction,
  type GroupActionState,
} from "@/server/actions/category-groups";

export type CategoryGroupRow = {
  id: string;
  name: string;
  color: string | null;
  categoryCount: number;
};

const PALETTE = [
  "#C97B5B", // terracotta
  "#7B9C7A", // sage
  "#D4A24C", // clay/gold
  "#6F8AB7", // dusty blue
  "#A77FB0", // lilac
  "#B86A6A", // rose
];

export function CategoryGroupManager({ groups }: { groups: CategoryGroupRow[] }) {
  const [createState, createAction, creating] = useActionState<
    GroupActionState,
    FormData
  >(createCategoryGroupAction, undefined);
  const [color, setColor] = useState<string>(PALETTE[0]);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (createState?.ok) {
      formRef.current?.reset();
      setColor(PALETTE[0]);
      router.refresh();
    }
  }, [createState, router]);

  return (
    <section>
      <h2 className="font-display mb-1 text-xl font-semibold text-foreground">
        Groups
      </h2>
      <p className="mb-4 text-sm text-foreground/60">
        Bundle related categories so the dashboard can roll them up into one
        tile (e.g. Gas + Car Maintenance → Transport).
      </p>

      {groups.length > 0 && (
        <ul className="mb-4 divide-y divide-foreground/10 overflow-hidden rounded-3xl border border-foreground/10 bg-surface/80 backdrop-blur">
          {groups.map((g) => (
            <GroupRow key={g.id} group={g} />
          ))}
        </ul>
      )}

      <form
        ref={formRef}
        action={createAction}
        className="flex flex-wrap items-end gap-3 rounded-3xl border border-dashed border-foreground/15 bg-input/30 p-4"
      >
        <div className="flex-1 min-w-[140px]">
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-foreground/50">
            New group
          </label>
          <input
            type="text"
            name="name"
            required
            maxLength={40}
            placeholder="e.g. Transport"
            className="w-full rounded-full border border-foreground/15 bg-surface px-4 py-2 text-sm text-foreground placeholder:text-foreground/40 focus:outline-none focus:ring-2 focus:ring-terracotta/40"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-foreground/50">
            Color
          </label>
          <div className="flex items-center gap-1.5">
            {PALETTE.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setColor(c)}
                aria-label={`Pick color ${c}`}
                className={`h-7 w-7 rounded-full border transition ${
                  color === c
                    ? "border-foreground/60 ring-2 ring-foreground/20"
                    : "border-foreground/15"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <input type="hidden" name="color" value={color} />
        </div>
        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-sm font-semibold text-cream shadow-sm transition hover:bg-terracotta/90 disabled:opacity-50"
        >
          <Plus size={16} aria-hidden />
          {creating ? "Adding…" : "Add"}
        </button>
        {createState?.error && (
          <p className="w-full text-xs text-terracotta">{createState.error}</p>
        )}
      </form>
    </section>
  );
}

function GroupRow({ group }: { group: CategoryGroupRow }) {
  const [name, setName] = useState(group.name);
  const [color, setColor] = useState(group.color ?? PALETTE[0]);
  const [updateState, updateAction, updating] = useActionState<
    GroupActionState,
    FormData
  >(updateCategoryGroupAction.bind(null, group.id), undefined);
  const [deleting, startDelete] = useTransition();
  const router = useRouter();

  useEffect(() => {
    if (updateState?.ok) router.refresh();
  }, [updateState, router]);

  function commit() {
    if (name.trim() === group.name && color === (group.color ?? PALETTE[0])) {
      return;
    }
    const fd = new FormData();
    fd.set("name", name.trim());
    fd.set("color", color);
    updateAction(fd);
  }

  function remove() {
    if (
      group.categoryCount > 0 &&
      !confirm(
        `"${group.name}" still has ${group.categoryCount} categor${
          group.categoryCount === 1 ? "y" : "ies"
        }. They'll move to Everything Else. Delete anyway?`
      )
    )
      return;
    startDelete(async () => {
      await deleteCategoryGroupAction(group.id);
      router.refresh();
    });
  }

  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
      <div className="flex items-center gap-1">
        {PALETTE.map((c) => (
          <button
            type="button"
            key={c}
            onClick={() => {
              setColor(c);
              const fd = new FormData();
              fd.set("name", name.trim());
              fd.set("color", c);
              updateAction(fd);
            }}
            aria-label={`Pick color ${c}`}
            className={`h-5 w-5 rounded-full border transition ${
              color === c
                ? "border-foreground/60 ring-2 ring-foreground/20"
                : "border-foreground/10"
            }`}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLInputElement).blur();
          }
        }}
        disabled={updating}
        maxLength={40}
        className="min-w-0 flex-1 rounded-full border border-transparent bg-transparent px-3 py-1.5 text-sm font-semibold text-foreground hover:border-foreground/15 focus:border-foreground/30 focus:outline-none focus:ring-2 focus:ring-terracotta/30"
      />
      <span className="text-xs text-foreground/50">
        {group.categoryCount} categor{group.categoryCount === 1 ? "y" : "ies"}
      </span>
      <button
        type="button"
        onClick={remove}
        disabled={deleting}
        aria-label={`Delete ${group.name}`}
        className="rounded-full p-2 text-foreground/40 transition hover:bg-terracotta/10 hover:text-terracotta disabled:opacity-50"
      >
        <Trash2 size={16} />
      </button>
      {updateState?.error && (
        <p className="w-full text-xs text-terracotta">{updateState.error}</p>
      )}
    </li>
  );
}
