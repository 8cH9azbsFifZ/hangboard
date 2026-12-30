// Zeigt die gespeicherte Fassung sofort und holt im Hintergrund die neue für den nächsten Start.
const FACH = "baguette-training";
const DATEIEN = ["./", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(FACH).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const ziel = e.request.mode === "navigate" ? "./" : e.request;
  e.respondWith(caches.open(FACH).then(async c => {
    const alt = await c.match(ziel);
    const neu = fetch(ziel, { cache: "no-cache" }).then(a => { if (a.ok) return c.put(ziel, a.clone()).then(() => a); return a; });
    if (!alt) return neu;
    e.waitUntil(neu.catch(() => {}));
    return alt;
  }));
});
