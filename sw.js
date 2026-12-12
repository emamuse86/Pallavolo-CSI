/* Volley One Ghisalba - service worker: uso senza rete.
   Cambia il numero di versione qui sotto quando aggiorni i file, per forzare il rinnovo della copia salvata. */
var CACHE = "vog-v6";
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

  if (r.mode === "navigate") {
    /* pagina dell'app: prima la rete (cosi' gli aggiornamenti arrivano subito);
       se manca la rete o e' troppo lenta usa la copia salvata */
    e.respondWith(
      new Promise(function (resolve, reject) {
        var t = setTimeout(function () { reject(new Error("timeout")); }, 4000);
        fetch(r.url, { cache: "reload" }).then(
          function (res) { clearTimeout(t); resolve(res); },
          function (err) { clearTimeout(t); reject(err); }
        );
      }).then(function (res) {
        if (res && res.ok) {
          var cp = res.clone();
          caches.open(CACHE).then(function (c) { c.put("./index.html", cp); });
        }
        return res;
      }).catch(function () {
        return caches.match("./index.html").then(function (hit) { return hit || caches.match("./"); });
      })
    );
    return;
  }

  /* icone e manifest: copia salvata subito, aggiornata in background */
  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(r).then(function (res) {
        if (res && res.ok) {
          var cp = res.clone();
          caches.open(CACHE).then(function (c) { c.put(r, cp); });
        }
        return res;
      }).catch(function () { return hit; });
      e.waitUntil(net.catch(function () {}));
      return hit || net;
    })
  );
});
