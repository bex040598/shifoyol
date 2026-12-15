// Oflayn ishlash: sayt qobigʻi va triaj dvigateli keshlanadi. /api soʻrovlari keshlanmaydi (shaxsiy maʼlumot).
const CACHE = "shifoyol-v8";
const SHELL = ["/", "/css/site.css", "/js/main.js", "/js/core.js", "/js/views/home.js", "/js/views/auth.js", "/js/views/check.js", "/js/views/cabinet.js", "/js/views/admin.js", "/js/views/pages.js", "/js/views/mentor.js", "/js/prefs.js", "/i18n/ru.js", "/i18n/en.js",
  "/shared/kb.js", "/shared/engine.js", "/shared/translit.js", "/shared/regions.js", "/data/clinics.json", "/icons/icon.svg", "/icons/icon-192.png", "/manifest.webmanifest"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  const isPage = e.request.mode === "navigate";
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok && !isPage) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(isPage ? "/" : e.request).then(r => r || caches.match("/"))));
});
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil(self.clients.openWindow("/kabinet/dorilar")); });
