// Twist & Turn — Service Worker
// Caches the app shell so the site opens (with cached content) even offline,
// while always trying the network first so live data (results, FAQ, etc.) stays fresh.

const CACHE_NAME = "tt-cache-v3";
const APP_SHELL = [
  "./index.html",
  "./compititions/index.html",
  "./timer/index.html",
  "./Avg%20calculator/index.html",
  "./learnalgs/index.html",
  "./T%26T%20records/records.html",
  "./T%26T%20live/index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./script.js",
  "./style.css",
  "./firebase-config.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => Promise.allSettled(APP_SHELL.map((u) => cache.add(u)))).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;

  // Only handle GET requests for our own origin — let Firestore/Google APIs pass straight through.
  if (req.method !== "GET" || !req.url.startsWith(self.location.origin)) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const resClone = res.clone(); caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone)); }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match("./index.html")))
  );
});
