// Minimal service worker: just enough to receive Web Push and show a
// notification, plus focus/open the app when it's tapped. No offline
// caching — that's a separate concern this app doesn't need yet.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "Reminder", body: event.data ? event.data.text() : "" };
  }

  const title = data.title || "ARGUS reminder";
  const body = data.body || "";
  const options = {
    body,
    icon: "/pwa-icon?size=192",
    badge: "/pwa-icon?size=192",
    silent: false,
    vibrate: [200, 100, 200, 100, 200],
    requireInteraction: true,
    renotify: true,
    tag: data.tag || "argus-reminder",
    data: { url: data.url || "/todos" },
  };

  event.waitUntil(
    (async () => {
      await self.registration.showNotification(title, options);
      const windowClients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of windowClients) {
        client.postMessage({ type: "argus:reminder", title, body });
      }
    })()
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/todos";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(url) && "focus" in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(url);
      return undefined;
    })
  );
});
