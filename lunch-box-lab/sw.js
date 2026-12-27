/* Lunch Box Lab offline copy (115.12.13；立體繪本 115.12.23).  Network first; when the network does not answer, the copy saved on this device.
   Scope: this folder only.  To switch it off, replace this file with one that only unregisters itself.
   The opening film (welcome.mp4) is saved whole when this file is installed; a player asks for it in pieces (Range), so
   without a network the pieces are cut from the saved copy. */
const C = 'lbl-shell-v9', FILES = ['./', './index.html', './bgm.js', './crest.webp', './manifest.webmanifest', './icon-192.png', './icon-512.png', './welcome.jpg', './welcome.mp4'];
/* the picture book (book.html) is a page of its own: saved under its own name, so it never replaces the home page */
const BOOK = ['./book.html', './progress.js', './book.css', './book.js', './book3d.js', './book-cheer.js', './book-game.js', './chars.js', './vendor/three.module.min.js', './vendor/qrcode.min.js',
  ...['boxy_apple', 'boxy_cake', 'boxy_chicken', 'boxy_cream', 'boxy_curry', 'boxy_diwali', 'boxy_dumpling', 'boxy_egg', 'boxy_fish', 'boxy_hamburger', 'boxy_naan', 'boxy_noodle', 'boxy_rice', 'boxy_samosa', 'boxy_too', 'cat_fish', 'count', 'dog_noodle', 'elephant_samosa', 'monkey_apple', 'mouse_rice', 'some_cat', 'some_dog', 'title',
    's1a', 's1b', 's1c', 's1d', 's2a', 's2b', 's3a', 's3b', 's4a', 's4b', 's4c', 's5a', 's5b', 's6a', 's6b', 's6c', 's7a', 's7b', 's7c', 's8a', 's8b', 's8c', 'm1', 'm2', 'm3', 'm4', 'm5', 'some_monkey', 'some_mouse', 'mouse_yummy', 'monkey_count', 'cat_help', 'dog_like', 'elephant_yummy', 'all_uhoh', 'boxy_yummy', 'c_yes', 'c_no', 'c_1', 'c_123', 'cheer1', 'cheer2', 'cheer3', 'good1', 'good2', 'good3', 'again', 'tryagain', 'win', 'find_egg1', 'find_egg3', 'find_cream0', 'find_hamburger1', 'find_hamburger3', 'find_chicken0', 'find_dumpling1', 'find_dumpling3', 'find_cake0', 'find_apple1', 'find_apple3', 'find_rice0', 'find_samosa1', 'find_samosa3', 'find_curry0', 'amb_court', 'amb_snow', 'amb_jungle', 'amb_sea', 'amb_space', 'amb_desert', 'amb_sneak', 'amb_party', 'call_mouse', 'call_monkey', 'call_cat', 'call_dog', 'call_elephant'].map(n => './book-voice/' + n + '.mp3')];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES).then(() => Promise.all(BOOK.map(f => c.add(f).catch(() => {}))))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('lbl-shell-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
/* a page asks: is everything saved?  { type:'lbl-offline', fill:true } also fetches what is missing.
   Asked by ../diwali-party/offlinesave.js (the student page's "save to this iPad" button). */
self.addEventListener('message', e => {
  const d = e.data || {}; if (d.type !== 'lbl-offline') return;
  const port = e.ports && e.ports[0]; if (!port) return;
  e.waitUntil((async () => {
    const c = await caches.open(C), all = FILES.concat(BOOK), miss = []; let have = 0;
    for (const f of all) {
      const u = new URL(f, self.location.href).href;
      let hit = !!(await c.match(u, { ignoreSearch: true }));
      if (!hit && d.fill) { try { const r = await fetch(u, { cache: 'reload' }); if (r.ok) { await c.put(u, r); hit = true; } } catch (err) { } }
      if (hit) have++; else miss.push(f);
    }
    port.postMessage({ type: 'lbl-offline', v: C, have: have, total: all.length, miss: miss.slice(0, 6) });
  })());
});
/* the two font addresses: a saved copy first (the same address always gives the same file), else the network.
   The store is shared with the lesson pages (../diwali-party/sw.js), whose entry page fills it in one go. */
async function font(r) {
  const cache = await caches.open('lesson-fonts-v1'), hit = await cache.match(r.url);
  if (hit) return hit;
  try { const res = await fetch(r.url, { mode: 'cors', credentials: 'omit' }); if (res.ok) cache.put(r.url, res.clone()).catch(() => {}); return res; }
  catch (err) { return fetch(r); }
}
async function slice(hit, range) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(range || ''); if (!m) return hit;
  const buf = await hit.arrayBuffer(), size = buf.byteLength;
  let a = m[1] === '' ? Math.max(0, size - (+m[2] || 0)) : +m[1], b = m[1] === '' || m[2] === '' ? size - 1 : Math.min(+m[2], size - 1);
  if (a > b || a >= size) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { 'Content-Type': hit.headers.get('Content-Type') || 'application/octet-stream', 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url), base = new URL('./', self.location.href).pathname;
  if (u.origin === 'https://fonts.googleapis.com' || u.origin === 'https://fonts.gstatic.com') { e.respondWith(font(r)); return; }
  if (u.origin !== self.location.origin || !u.pathname.startsWith(base)) return;
  e.respondWith((async () => {
    const cache = await caches.open(C), page = r.mode === 'navigate', range = r.headers.get('range'), home = /\/book\.html$/.test(u.pathname) ? './book.html' : './index.html';
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
      const res = await fetch(r, { signal: ctl.signal }); clearTimeout(t);
      if (res && res.status === 200 && !range) cache.put(page ? home : r, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      const hit = (await cache.match(r.url, { ignoreSearch: true })) || (page ? await cache.match(home) : null);
      if (hit) return range ? slice(hit, range) : hit; throw err;
    }
  })());
});
