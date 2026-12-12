/* Volley One Ghisalba - service worker: uso senza rete.
   Cambia il numero di versione qui sotto quando aggiorni i file, per forzare il rinnovo della copia salvata. */
var CACHE = "vog-v5";
var ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-180.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  if (u.origin !== location.origin) return; /* il live (Firebase) passa sempre dalla rete */
  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(r).then(function (res) {
        if (res && res.ok) {
          var cp = res.clone();
          caches.open(CACHE).then(function (c) { c.put(r.mode === "navigate" ? "./index.html" : r, cp); });
        }
        return res;
      }).catch(function () { return hit; });
      e.waitUntil(net.catch(function () {}));
      return hit || net;
    })
  );
});
