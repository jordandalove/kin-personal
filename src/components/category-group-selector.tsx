"use client";

import { useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { assignCategoryGroupAction } from "@/server/actions/category-groups";

type Option = { id: string; name: string };

/**
 * Inline <select> on a category row to assign it to a CategoryGroup.
 * "" = everythingElse. Calls the server action on change and refreshes the route.
 */
export function CategoryGroupSelector({
  categoryId,
  groups,
  currentGroupId,
}: {
  categoryId: string;
  groups: Option[];
  currentGroupId: string | null;
}) {
  const [value, setValue] = useState(currentGroupId ?? "");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    e.stopPropagation();
    const next = e.target.value;
    setValue(next);
    startTransition(async () => {
      await assignCategoryGroupAction(categoryId, next || null);
      router.refresh();
    });
  }

  return (
    <select
      value={value}
      onChange={handleChange}
      onClick={(e) => e.stopPropagation()}
      disabled={pending}
      aria-label="Assign group"
      className="rounded-full border border-foreground/15 bg-surface px-3 py-1 text-xs font-semibold text-foreground/70 hover:bg-hover/40 focus:outline-none focus:ring-2 focus:ring-terracotta/30 disabled:opacity-50"
    >
      <option value="">Everything Else</option>
      {groups.map((g) => (
        <option key={g.id} value={g.id}>
          {g.name}
        </option>
      ))}
    </select>
  );
}
