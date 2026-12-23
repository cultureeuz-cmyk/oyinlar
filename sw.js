/* Internetsiz ishlash: barcha fayllar telefonda saqlanadi.
   Sahifa saqlangan nusxadan darhol ochiladi. Internet bo‘lsa, yangi nusxa orqada yuklanadi va keyingi ochilishda ko‘rinadi. */
const CACHE = "oyin-2";
const FILES = ["./", "index.html", "engine.js", "sprites.js", "savollar.js", "sozlama.js", "online.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable.png"];

self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));

self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("oyin-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const known = FILES.some(f => new URL(f, self.registration.scope).pathname === url.pathname);
  if (!known) return;
  const key = url.origin + url.pathname;
  const fresh = fetch(key, { cache: "no-cache" }).then(async r => { if (r.ok) await (await caches.open(CACHE)).put(key, r.clone()); return r; });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.match(key).then(hit => hit || fresh));
});
