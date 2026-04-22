"use client";

import { useFormStatus } from "react-dom";

/**
 * Submit button that reads the parent <form>'s pending state via
 * useFormStatus. Drop into any server-action form and it automatically
 * disables + swaps to a loading label.
 */
export function SubmitButton({
  children,
  pendingChildren,
  className = "",
  disabled = false,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  pendingChildren?: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      {...rest}
      disabled={pending || disabled}
      className={className}
    >
      {pending && pendingChildren ? pendingChildren : children}
    </button>
  );
}

/**
 * Variant for icon-only buttons (e.g., the refresh icon). Spins the icon
 * via Tailwind animate-spin while pending.
 */
export function SubmitIconButton({
  icon,
  className = "",
  disabled = false,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      {...rest}
      disabled={pending || disabled}
      className={className}
    >
      <span
        className={pending ? "inline-block animate-spin motion-reduce:animate-none" : ""}
      >
        {icon}
      </span>
    </button>
  );
}
