// Offline-Cache: zeigt die gespeicherte Version sofort und aktualisiert im Hintergrund.
const CACHE = "heimtraining-v25";
// 3D-Figur (~4 MB) in eigenem Speicher: bleibt bei App-Updates liegen; nur erhöhen, wenn sich 3d/ ändert
const CACHE3D = "heimtraining-3d-v1";
const CORE3D = ["3d/figur3d.js", "3d/koerper.bin"];
const CORE = ["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)));
  e.waitUntil(caches.open(CACHE3D).then((c) => c.keys().then((k) => k.length >= CORE3D.length ? null : c.addAll(CORE3D))).catch(() => {})); // ohne 3D läuft die App auch
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== CACHE3D).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  if (CORE3D.some((p) => e.request.url.endsWith("/" + p))) { // unverändert: einmal laden, dann immer aus dem Speicher
    e.respondWith(caches.open(CACHE3D).then(async (c) => {
      const hit = await c.match(e.request); if (hit) return hit;
      const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r;
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then((r) => {
      if (r && (r.ok || r.type === "opaque")) c.put(e.request, r.clone());
      return r;
    }).catch(() => hit);
    return hit || net;
  }));
});
