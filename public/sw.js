// Kin service worker — handles incoming Web Push notifications and clicks.
// Registered from the app layout; served from the root so it has scope "/".

self.addEventListener("install", (event) => {
  // Activate immediately on first install so pushes work without a reload.
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  // Claim all open clients so the SW takes over right away.
  event.waitUntil(self.clients.claim());
});

/**
 * Push handler. The server sends JSON like:
 *   { title, body, url?, tag? }
 * iOS requires userVisibleOnly subscriptions, so we always show a notification.
 */
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "Kin", body: event.data ? event.data.text() : "" };
  }

  const title = data.title || "Kin";
  const options = {
    body: data.body || "",
    icon: "/icon",
    badge: "/icon",
    tag: data.tag || undefined,
    data: { url: data.url || "/" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

/**
 * Click handler — focus an existing Kin tab if one is open, else open the
 * target URL in a new tab.
 */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      // Try to find an already-open Kin tab and focus it.
      for (const client of allClients) {
        const url = new URL(client.url);
        if (url.origin === self.location.origin) {
          await client.focus();
          if ("navigate" in client) {
            await client.navigate(targetUrl).catch(() => {});
          }
          return;
        }
      }
      // No Kin window open — open a new one.
      await self.clients.openWindow(targetUrl);
    })()
  );
});
