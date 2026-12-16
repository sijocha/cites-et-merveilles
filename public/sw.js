// Service worker minimal : rend le jeu installable et jouable hors ligne, sans jamais bloquer une mise à jour.
// - Pages et fichiers non versionnés : réseau d'abord, copie locale seulement si le réseau manque.
// - Fichiers de build versionnés (assets/…-<hash>.*) : cache d'abord, leur nom change à chaque version.
const CACHE = 'cm-v2';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // polices Google, etc. : le navigateur s'en charge

  const hashed = /\/assets\/.+-[\w-]{8,}\.\w+$/.test(url.pathname);
  event.respondWith(hashed ? cacheFirst(req) : networkFirst(req));
});

async function cacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
  return res;
}

async function networkFirst(req) {
  try {
    const res = await fetch(req, { cache: 'no-cache' });
    if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (hit) return hit;
    throw err;
  }
}

// Notifications « à ton tour » (parties en ligne) : envoyées par l'arbitre quand ton ami a joué ou a rejoint.
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  const base = self.registration.scope;
  event.waitUntil(
    self.registration.showNotification(data.title || 'Cités & Merveilles', {
      body: data.body || 'À toi de jouer !',
      icon: `${base}icon-192.png`,
      badge: `${base}icon-192.png`,
      tag: data.code ? `partie-${data.code}` : 'cites',
      renotify: true,
      data: { url: data.code ? `${base}?ouvrir=${data.code}` : base },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || self.registration.scope;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
      const open = wins.find((w) => w.url.startsWith(self.registration.scope));
      if (open) {
        open.postMessage({ type: 'ouvrir', url });
        return open.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
