"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, Check, X } from "lucide-react";

type Status = "unknown" | "unsupported" | "not-installed" | "denied" | "default" | "granted" | "working";

const DISMISS_STORAGE_KEY = "kin:push-banner-dismissed";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

// Convert a base64 URL-safe VAPID public key into a Uint8Array suitable
// for the PushManager.subscribe applicationServerKey field.
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const output = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) output[i] = rawData.charCodeAt(i);
  return output;
}

function isStandalonePWA(): boolean {
  if (typeof window === "undefined") return false;
  // iOS
  type NavigatorWithStandalone = Navigator & { standalone?: boolean };
  if ((window.navigator as NavigatorWithStandalone).standalone === true) return true;
  // Chrome/Android
  if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches)
    return true;
  return false;
}

/**
 * Self-contained card that walks the user through granting notification
 * permission and registering a push subscription with the server. Shows
 * different states: unsupported browser, requires PWA install, permission
 * denied, ready to enable, already enabled.
 */
export function PushPermissionCard({
  dismissible = false,
  hideWhenEnabled = false,
}: {
  dismissible?: boolean;
  hideWhenEnabled?: boolean;
} = {}) {
  const [status, setStatus] = useState<Status>("unknown");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!dismissible || typeof window === "undefined") return;
    setDismissed(window.localStorage.getItem(DISMISS_STORAGE_KEY) === "1");
  }, [dismissible]);

  function dismiss() {
    setDismissed(true);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, "1");
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (typeof window === "undefined") return;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        if (!cancelled) setStatus("unsupported");
        return;
      }

      // iOS Safari requires the PWA be installed to the home screen before
      // push subscription is allowed. Detect and prompt accordingly.
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
      if (isIOS && !isStandalonePWA()) {
        if (!cancelled) setStatus("not-installed");
        return;
      }

      const perm = Notification.permission;
      if (perm === "denied") {
        if (!cancelled) setStatus("denied");
        return;
      }
      if (perm === "default") {
        if (!cancelled) setStatus("default");
        return;
      }

      // Permission is granted. Make sure we have a live subscription in the SW.
      try {
        const reg = await navigator.serviceWorker.ready;
        const existing = await reg.pushManager.getSubscription();
        if (!cancelled) setStatus(existing ? "working" : "granted");
      } catch {
        if (!cancelled) setStatus("default");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function enable() {
    setBusy(true);
    setError(null);
    try {
      if (!VAPID_PUBLIC_KEY) throw new Error("VAPID key not configured");
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setStatus(perm === "denied" ? "denied" : "default");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(
            VAPID_PUBLIC_KEY
          ) as BufferSource,
        });
      }
      const subJson = sub.toJSON();
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          endpoint: subJson.endpoint,
          keys: subJson.keys,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Server returned ${res.status}`);
      }
      setStatus("working");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        const { endpoint } = sub.toJSON();
        await fetch(
          `/api/push/subscribe?endpoint=${encodeURIComponent(endpoint ?? "")}`,
          { method: "DELETE" }
        );
        await sub.unsubscribe();
      }
      setStatus("default");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (status === "unknown") return null;
  if (hideWhenEnabled && status === "working") return null;
  if (dismissible && dismissed) return null;

  const onDismiss = dismissible ? dismiss : undefined;

  if (status === "unsupported") {
    return (
      <Card icon={<BellOff size={18} />} tone="muted" title="Notifications not supported" onDismiss={onDismiss}>
        Your browser doesn&rsquo;t support Web Push. Try Chrome, Edge, Firefox,
        or Safari on iOS 16.4+ after adding Kin to your home screen.
      </Card>
    );
  }

  if (status === "not-installed") {
    return (
      <Card icon={<Bell size={18} />} tone="warn" title="Add Kin to your home screen first" onDismiss={onDismiss}>
        To enable notifications on iPhone, tap the <strong>Share</strong>{" "}
        button in Safari, then <strong>Add to Home Screen</strong>. Open Kin
        from the new icon and you&rsquo;ll see this option again.
      </Card>
    );
  }

  if (status === "denied") {
    return (
      <Card icon={<BellOff size={18} />} tone="warn" title="Notifications blocked" onDismiss={onDismiss}>
        You&rsquo;ve denied notification permission. On iOS, you&rsquo;ll need
        to remove Kin from your home screen and re-add it, then allow when
        prompted. On desktop, reset the site permission in your browser.
      </Card>
    );
  }

  if (status === "working") {
    return (
      <Card icon={<Check size={18} />} tone="ok" title="Notifications are on">
        You&rsquo;ll get a push whenever someone in your household logs a
        transaction.
        <div className="mt-3">
          <button
            type="button"
            onClick={disable}
            disabled={busy}
            className="rounded-full border border-foreground/15 bg-surface px-3 py-1 text-xs font-semibold text-foreground/60 transition hover:bg-terracotta/10 hover:text-terracotta disabled:opacity-50"
          >
            {busy ? "Turning off…" : "Turn off on this device"}
          </button>
        </div>
      </Card>
    );
  }

  // default or granted-but-no-subscription
  return (
    <Card icon={<Bell size={18} />} tone="cta" title="Get notified when anyone spends" onDismiss={onDismiss}>
      Turn on push notifications to see real-time updates on this device when
      your partner makes a purchase — no opening the app required.
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={enable}
          disabled={busy}
          className="rounded-full bg-terracotta px-4 py-2 text-xs font-semibold text-cream transition hover:bg-terracotta/90 disabled:opacity-50"
        >
          {busy ? "Turning on…" : "Turn on notifications"}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-terracotta">{error}</p>}
    </Card>
  );
}

function Card({
  icon,
  tone,
  title,
  children,
  onDismiss,
}: {
  icon: React.ReactNode;
  tone: "cta" | "ok" | "warn" | "muted";
  title: string;
  children: React.ReactNode;
  onDismiss?: () => void;
}) {
  const toneClass =
    tone === "cta"
      ? "border-terracotta/20 bg-clay/10"
      : tone === "ok"
        ? "border-sage/30 bg-sage/10"
        : tone === "warn"
          ? "border-clay/30 bg-clay/10"
          : "border-foreground/15 bg-input/30";
  const iconClass =
    tone === "cta"
      ? "bg-terracotta/15 text-terracotta"
      : tone === "ok"
        ? "bg-sage/15 text-moss"
        : tone === "warn"
          ? "bg-clay/20 text-clay"
          : "bg-hover/60 text-foreground/60";
  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border p-4 text-sm text-foreground/70 ${toneClass}`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${iconClass}`}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="mb-1 font-semibold text-foreground">{title}</p>
        {children}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-foreground/40 transition hover:bg-foreground/5 hover:text-foreground/70"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
