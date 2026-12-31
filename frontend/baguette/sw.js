// Startet immer aus dem Speicher (auch offline). Die Seite fragt beim Öffnen und beim Zurückkommen nach einer neuen
// Fassung; der Vergleich läuft über den Inhalt, eine vergessene Versionsnummer schadet also nicht.
const FACH = "baguette-training";
const BEIWERK = ["manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
const frisch = p => new Request(p, { cache: "reload" });
let laeuft = null;

async function pruefen() {
  const c = await caches.open(FACH);
  const neu = await fetch(new Request("./", { cache: "no-cache", signal: AbortSignal.timeout(10000) }));
  if (!neu.ok) throw new Error("Status " + neu.status);
  const text = await neu.clone().text(), alt = await c.match("./");
  if (alt && await alt.text() === text) return "aktuell";
  await c.put("./", neu);
  await c.addAll(BEIWERK.map(frisch)).catch(() => {});
  for (const f of await self.clients.matchAll()) f.postMessage("neu");
  return "neu";
}
const einmal = () => laeuft || (laeuft = pruefen().catch(() => "offline").finally(() => { laeuft = null; }));

self.addEventListener("install", e => e.waitUntil(caches.open(FACH).then(c => c.addAll(["./", ...BEIWERK].map(frisch))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("message", e => { if (e.data === "pruefen") e.waitUntil(einmal().then(r => e.ports[0].postMessage(r))); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const seite = e.request.mode === "navigate";
  e.respondWith(caches.open(FACH).then(c => c.match(seite ? "./" : e.request)).then(a => a || fetch(e.request)));
  // Sicherheitsnetz, falls eine fehlerhafte Seite selbst nicht mehr fragt
  if (seite) e.waitUntil(new Promise(r => setTimeout(r, 5000)).then(einmal));
});
