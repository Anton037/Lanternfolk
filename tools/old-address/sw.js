// Replaces the old game's service worker at the old address: it removes the old offline copy, unregisters itself
// and sends any open tab of the old game to the new address.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      const scope = encodeURIComponent(self.registration.scope);
      for (const key of await caches.keys())
        if (key.startsWith("riftline") || key.includes(scope)) await caches.delete(key);
      await self.registration.unregister();
      for (const client of await self.clients.matchAll({ type: "window" }))
        client.navigate("https://anton037.github.io/Lanternfolk/");
    })(),
  );
});
