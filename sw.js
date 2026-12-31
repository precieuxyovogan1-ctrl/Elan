const CACHE = "rise-v11";
const FICHIERS = ["./", "index.html", "style.css", "app.js", "config.js", "catalogue.js", "harada.js", "defi.js", "auth.js", "plus.js", "route.js", "salle.js", "v11.js",
  "manifest.webmanifest", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
    .then(() => self.clients.claim()));
});

// Réseau en priorité (toujours à jour), cache en secours hors ligne
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(fetch(r).then((rep) => {
    if (rep.ok) caches.open(CACHE).then((c) => c.put(r, rep.clone()));
    return rep;
  }).catch(() => caches.match(r).then((cached) => cached || caches.match("index.html"))));
});
