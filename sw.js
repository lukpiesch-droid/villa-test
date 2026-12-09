// Villa Test – Offline-Speicher: Die Seite oeffnet sich auch ohne Internet,
// damit sie im WLAN "Villa Test" automatisch zur Villa (192.168.4.1) wechseln kann.
const SPEICHER = 'villatest-offline-v1';
const DATEIEN = ['./', './index.html', './manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SPEICHER).then(c => c.addAll(DATEIEN)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== SPEICHER) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request;
  const u = new URL(r.url);
  // Nur eigene Seite; Erreichbarkeits-Test (?ping) immer direkt ins Netz.
  if (r.method !== 'GET' || u.origin !== self.location.origin || u.searchParams.has('ping')) return;
  const schluessel = r.mode === 'navigate' ? './index.html' : r;
  e.respondWith((async () => {
    const c = await caches.open(SPEICHER);
    try {
      const ab = new AbortController();
      const t = setTimeout(() => ab.abort(), 4000);
      const antwort = await fetch(r, { signal: ab.signal });
      clearTimeout(t);
      if (antwort.ok) c.put(schluessel, antwort.clone());
      return antwort;
    } catch (x) {
      const alt = await c.match(schluessel, { ignoreSearch: true });
      return alt || Response.error();
    }
  })());
});
