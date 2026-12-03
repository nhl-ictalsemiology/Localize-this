// Le "service worker" : il garde une copie de l'appli sur l'appareil
// pour qu'elle s'ouvre même sans réseau.
// IMPORTANT : quand tu modifies un fichier (par exemple questions.js),
// change le numéro de VERSION, sinon l'appareil garde l'ancienne copie.
const VERSION = "v1";
const FICHIERS = [
  "./", "./index.html", "./style.css", "./app.js", "./questions.js",
  "./manifest.json", "./icone-192.png", "./icone-512.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FICHIERS); }));
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  // Supprime les copies des anciennes versions
  e.waitUntil(caches.keys().then(function (noms) {
    return Promise.all(noms.filter(function (n) { return n !== VERSION; })
      .map(function (n) { return caches.delete(n); }));
  }));
  self.clients.claim();
});

self.addEventListener("fetch", function (e) {
  // D'abord la copie locale ; sinon, le réseau.
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (r) {
    return r || fetch(e.request);
  }));
});
