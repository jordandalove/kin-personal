"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  const onClick = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard not available */
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={copied ? "Copied" : "Copy"}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-foreground/60 transition-all hover:bg-hover/60 hover:text-foreground active:scale-90"
    >
      {copied ? (
        <Check size={14} className="text-moss" />
      ) : (
        <Copy size={14} />
      )}
    </button>
  );
}
