"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, Hash } from "lucide-react";
import { toggleDashboardViewAction } from "@/server/actions/user-settings";

type DocWithViewTransition = Document & {
  startViewTransition?: (cb: () => void | Promise<void>) => {
    finished: Promise<void>;
  };
};

/**
 * Client wrapper around the dashboard's two views (single-hero vs grouped
 * grid). The toggle flips local state immediately and persists to the server
 * in the background. On browsers that support the View Transitions API the
 * swap is a smooth crossfade; elsewhere it falls back to an instant swap.
 */
export function DashboardView({
  initialGrouped,
  hasGroups,
  hero,
  grid,
}: {
  initialGrouped: boolean;
  hasGroups: boolean;
  hero: React.ReactNode;
  grid: React.ReactNode;
}) {
  const [grouped, setGrouped] = useState(initialGrouped && hasGroups);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function setView(next: boolean) {
    if (next === grouped) return;

    const apply = () => {
      setGrouped(next);
    };

    const doc =
      typeof document !== "undefined"
        ? (document as DocWithViewTransition)
        : null;
    if (doc?.startViewTransition) {
      doc.startViewTransition(apply);
    } else {
      apply();
    }

    // Persist to the server in the background. No router.refresh() — local
    // state is already the source of truth for the current session.
    startTransition(async () => {
      await toggleDashboardViewAction(next);
      // Refresh so other surfaces (nav, other tabs of the same user) pick
      // up the new preference on next load.
      router.refresh();
    });
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-foreground/50">
          This week
        </p>
        {hasGroups && (
          <div
            role="tablist"
            aria-label="Dashboard view"
            className="inline-flex items-center gap-1 rounded-full border border-foreground/10 bg-input/30 p-1 text-xs font-semibold"
          >
            <ViewTab
              active={!grouped}
              disabled={pending}
              icon={<Hash size={13} aria-hidden />}
              label="Total"
              onClick={() => setView(false)}
            />
            <ViewTab
              active={grouped}
              disabled={pending}
              icon={<LayoutGrid size={13} aria-hidden />}
              label="Groups"
              onClick={() => setView(true)}
            />
          </div>
        )}
      </div>

      <div className="dashboard-swap">{grouped && hasGroups ? grid : hero}</div>
    </>
  );
}

function ViewTab({
  active,
  disabled,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  disabled: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition disabled:opacity-50 ${
        active
          ? "bg-surface text-foreground shadow-sm"
          : "text-foreground/50 hover:text-foreground/80"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
