/* Lunch Box Lab offline copy (115.12.13).  Network first; when the network does not answer, the copy saved on this device.
   Scope: this folder only.  To switch it off, replace this file with one that only unregisters itself. */
const C = 'lbl-shell-v1', FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('lbl-shell-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
/* the two font addresses: a saved copy first (the same address always gives the same file), else the network.
   The store is shared with the lesson pages (../diwali-party/sw.js), whose entry page fills it in one go. */
async function font(r) {
  const cache = await caches.open('lesson-fonts-v1'), hit = await cache.match(r.url);
  if (hit) return hit;
  try { const res = await fetch(r.url, { mode: 'cors', credentials: 'omit' }); if (res.ok) cache.put(r.url, res.clone()).catch(() => {}); return res; }
  catch (err) { return fetch(r); }
}
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url), base = new URL('./', self.location.href).pathname;
  if (u.origin === 'https://fonts.googleapis.com' || u.origin === 'https://fonts.gstatic.com') { e.respondWith(font(r)); return; }
  if (u.origin !== self.location.origin || !u.pathname.startsWith(base)) return;
  e.respondWith((async () => {
    const cache = await caches.open(C), page = r.mode === 'navigate';
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
      const res = await fetch(r, { signal: ctl.signal }); clearTimeout(t);
      if (res && res.ok) cache.put(page ? './index.html' : r, res.clone());
      return res;
    } catch (err) {
      const hit = (await cache.match(r, { ignoreSearch: true })) || (page ? await cache.match('./index.html') : null);
      if (hit) return hit; throw err;
    }
  })());
});
