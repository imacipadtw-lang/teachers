/* Diwali Party lesson pages: the copy a device keeps for when the network is down.
   WRITTEN BY make_offline.py. Do not edit by hand; edit make_offline.py and run it.
   With the network up, every page and sound still comes from the site exactly as before; the saved copy is used
   only when the site does not answer. Scope: this folder. To switch it off, replace this file with one that only
   unregisters itself:  self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister()));  */
const V = '0f74b5426b17', C = 'dp-offline-' + V, FONTS = 'lesson-fonts-v1';
const FILES = ["index.html","class.html","kids.html","record.html","talk.html","script.html","plan.html","collect.html","links.html","worksheet.html","song.html","live.html","boost.html","seatnames.js","crestmark.js","offlinekit.js","offlinesave.js","kids.webmanifest","icon-kids-180.png","icon-kids-192.png","icon-kids-512.png","cutebg.js","cutestage.js","roles3d.js","download/architecture.svg","download/architecture.pdf","manifest.webmanifest","icon-192.png","icon-512.png","welcome.mp4","welcome.jpg","song-data.js","video/boxy-sd.mp4","video/boxy.jpg","video/demo.mp4","video/demo.jpg","voice/a01.mp3","voice/a02.mp3","voice/a03.mp3","voice/a04.mp3","voice/a05.mp3","voice/b01.mp3","voice/b02.mp3","voice/b03.mp3","voice/b04.mp3","voice/b05.mp3","voice/c01.mp3","voice/c02.mp3","voice/c03.mp3","voice/c04.mp3","voice/c05.mp3","voice/c06.mp3","voice/c07.mp3","voice/c08.mp3","voice/c09.mp3","voice/c10.mp3","voice/c11.mp3","voice/c12.mp3","voice/c13.mp3","voice/c14.mp3","voice/c15.mp3","voice/c16.mp3","voice/c17.mp3","voice/c18.mp3","voice/c19.mp3","voice/c20.mp3","voice/c21.mp3","voice/c22.mp3","voice/d01.mp3","voice/d02.mp3","voice/d03.mp3","voice/d04.mp3","voice/d05.mp3","voice/d06.mp3","voice/d07.mp3","voice/d08.mp3","voice/e01.mp3","voice/e02.mp3","voice/e03.mp3","voice/e04.mp3","voice/e05.mp3","voice/e06.mp3","voice/e07.mp3","voice/f01.mp3","voice/f02.mp3","voice/f03.mp3","voice/f04.mp3","voice/f05.mp3","voice/f06.mp3","voice/f07.mp3","voice/f08.mp3","voice/g01.mp3","voice/g02.mp3","voice/g03.mp3","voice/g04.mp3","voice/h01.mp3","voice/h02.mp3","voice/h03.mp3","voice/h04.mp3","voice/h05.mp3","voice/h06.mp3","voice/h07.mp3","voice/h08.mp3","voice/i01.mp3","voice/i02.mp3","voice/i03.mp3","voice/i04.mp3","voice/i05.mp3","voice/i06.mp3","voice/s_apple.mp3","voice/s_cake.mp3","voice/s_chicken.mp3","voice/s_cream.mp3","voice/s_curry.mp3","voice/s_dumpling.mp3","voice/s_egg.mp3","voice/s_fish.mp3","voice/s_hamburger.mp3","voice/s_naan.mp3","voice/s_noodle.mp3","voice/s_rice.mp3","voice/s_samosa.mp3","voice/song.mp3","voice/thanks.mp3","voice/w_apple.mp3","voice/w_cake.mp3","voice/w_chicken.mp3","voice/w_cream.mp3","voice/w_curry.mp3","voice/w_dumpling.mp3","voice/w_egg.mp3","voice/w_fish.mp3","voice/w_hamburger.mp3","voice/w_naan.mp3","voice/w_noodle.mp3","voice/w_rice.mp3","voice/w_samosa.mp3","talk-assets/impostor.jpg","talk-assets/party.jpg","talk-assets/speed.jpg","talk-assets/spin.jpg","talk-assets/shots/book.jpg","talk-assets/shots/boost-play.jpg","talk-assets/shots/boost-setup.jpg","talk-assets/shots/kids.jpg","talk-assets/shots/me.jpg","talk-assets/shots/party.jpg","talk-assets/shots/record.jpg","talk-assets/shots/song.jpg","talk-assets/shots/speed.jpg","talk-assets/shots/worksheet.jpg","vendor/qrcode.min.js","vendor/three.module.min.js","../lunch-box-lab/handin.js","../lunch-box-lab/progress.js","../lunch-box-lab/bgm.js","../lunch-box-lab/chars.js","../lunch-box-lab/crest.webp","../pron/pron.js","../pron/lex-diwali.js","../pron/ort.wasm.min.js"];
const BASE = new URL('./', self.location.href).pathname, PRON = new URL('../pron/', self.location.href).pathname;
const abs = f => new URL(f, self.location.href).href;
/* one entry per file, whatever comes after "?"; the folder address is the entry page */
const key = u => u.origin + (u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname);

async function fill(c) {
  let have = 0; const miss = [];
  for (const f of FILES) {
    const k = abs(f);
    if (await c.match(k)) { have++; continue; }
    try { const r = await fetch(new Request(k, { cache: 'reload' })); if (!r.ok || r.status !== 200) throw 0; await c.put(k, r); have++; } catch (e) { miss.push(f); }
  }
  return { have, total: FILES.length, miss };
}
/* A new version takes over only when every file is saved. If the network drops half way, the install fails, the
   version already on the device stays in charge with its complete copy, and the browser tries again next time
   (what was fetched so far is kept, so the next try only fetches the rest). */
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(fill).then(r => { if (r.miss.length) throw new Error('offline copy incomplete: ' + r.miss.length + ' of ' + r.total + ' missing'); return self.skipWaiting(); }));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dp-offline-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* a page asks: is everything saved?  { type:'dp-offline', fill:true } also fetches what is missing */
self.addEventListener('message', e => {
  const d = e.data || {}; if (d.type !== 'dp-offline') return;
  const port = e.ports && e.ports[0]; if (!port) return;
  e.waitUntil((async () => {
    const c = await caches.open(C); let out;
    if (d.fill) out = await fill(c);
    else { let have = 0; const miss = []; for (const f of FILES) { if (await c.match(abs(f))) have++; else miss.push(f); } out = { have, total: FILES.length, miss }; }
    port.postMessage({ type: 'dp-offline', v: V, have: out.have, total: out.total, miss: out.miss.slice(0, 6) });
  })());
});

/* sound and video ask for a slice of the file; cut it from the saved copy */
async function slice(res, range) {
  const buf = await res.arrayBuffer(), n = buf.byteLength, m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let s = m[1] ? +m[1] : 0, t = m[2] ? +m[2] : n - 1;
  if (!m[1] && m[2]) { s = Math.max(0, n - (+m[2])); t = n - 1; }
  t = Math.min(t, n - 1);
  if (s > t || s >= n) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + n } });
  return new Response(buf.slice(s, t + 1), { status: 206, statusText: 'Partial Content', headers: {
    'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream', 'Content-Range': 'bytes ' + s + '-' + t + '/' + n, 'Content-Length': String(t - s + 1), 'Accept-Ranges': 'bytes' } });
}
async function own(r, u) {
  const cache = await caches.open(C), k = key(u), range = r.headers.get('range');
  if (range) {
    try { return await fetch(r); }
    catch (err) { const hit = await cache.match(k); if (hit) return slice(hit, range); throw err; }
  }
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), r.mode === 'navigate' ? 5000 : 8000);
  try {
    const res = await fetch(r, { signal: ctl.signal }); clearTimeout(timer);
    if (res.ok && res.status === 200) cache.put(k, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    clearTimeout(timer);
    const hit = await cache.match(k);
    if (hit) return hit;
    if (ctl.signal.aborted) return fetch(r);   /* slow, not down, and nothing saved yet: keep waiting */
    throw err;
  }
}
/* the two font addresses: a saved copy first (the same address always gives the same file), else the network */
async function font(r) {
  const cache = await caches.open(FONTS), hit = await cache.match(r.url);
  if (hit) return hit;
  try { const res = await fetch(r.url, { mode: 'cors', credentials: 'omit' }); if (res.ok) cache.put(r.url, res.clone()).catch(() => {}); return res; }
  catch (err) { return fetch(r); }
}
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === 'https://fonts.googleapis.com' || u.origin === 'https://fonts.gstatic.com') { e.respondWith(font(r)); return; }
  if (u.origin !== self.location.origin) return;
  const here = u.pathname.startsWith(BASE), pron = u.pathname.startsWith(PRON) && /\.js$/.test(u.pathname);
  if (!here && !pron) return;          /* the speech engine's big files, Lunch Box Lab and everything else: not ours */
  e.respondWith(own(r, u));
});
