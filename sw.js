const CACHE = "rise-objectifs";
const FICHIERS = ["./", "index.html", "style.css", "app.js", "config.js", "catalogue.js", "visions.js", "harada.js", "route.js", "defi.js", "auth.js",
  "plus.js", "salle.js", "v11.js", "v12.js", "invites.js", "regles.js", "visions-objectifs.js", "pushup-ui.js", "pushup-core.js", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FICHIERS.map((f) => c.add(new Request(f, { cache: "reload" })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
// Affichage immédiat depuis le cache, mise à jour en arrière-plan
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  const reseau = fetch(r).then(async (rep) => {
    if (rep.ok) await (await caches.open(CACHE)).put(r, rep.clone());
    return rep;
  });
  e.respondWith(caches.match(r).then((copie) => copie || reseau.catch(() => caches.match("index.html"))));
  e.waitUntil(reseau.catch(() => {}));
});
