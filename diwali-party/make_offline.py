#!/usr/bin/env python3
"""Writes sw.js: the copy of this lesson that a device keeps for when the network is down.

Run it after any page, sound or picture in this folder changes (build.py and make_script.py call it for you):
    python3 make_offline.py
The version inside sw.js is taken from the contents of every file on the list, so a device that already holds
a copy fetches the new one the next time it opens any page here with the network up.

What the copy covers: the entry page, the class deck, the student entry, the recording station, the talk deck,
the teacher script, the lesson plan page, every recorded sound, and the three small scripts of ../pron/.
What it leaves alone: the recording station's speech engine (about 49 MB; ../pron/pron.js keeps its own copy the
first time the station is opened), Lunch Box Lab (its own ../lunch-box-lab/sw.js) and Wordwall (needs the network).
"""
import hashlib, json, os, sys
here = os.path.dirname(os.path.abspath(__file__))
PAGES = ['index.html', 'class.html', 'kids.html', 'record.html', 'talk.html', 'script.html', 'plan.html', 'collect.html', 'links.html', 'worksheet.html', 'song.html', 'live.html', 'boost.html']
ONE = ['seatnames.js', 'crestmark.js', 'roles3d.js', 'download/architecture.svg', 'download/architecture.pdf', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'welcome.mp4', 'welcome.jpg',
       'song-data.js', 'video/boxy-sd.mp4', 'video/boxy.jpg', 'video/demo.mp4', 'video/demo.jpg']   # 音樂影片：存 iPad 用的小檔（大螢幕的高畫質檔 video/boxy-hd.mp4 不存，沒網路時自動改播小檔）
DIRS = {'voice': ('.mp3',), 'talk-assets': ('.jpg', '.png', '.webp'), 'talk-assets/shots': ('.jpg',), 'vendor': ('.js',)}   # talk-assets/shots＝說課簡報的畫面截圖
PRON = ['../lunch-box-lab/handin.js', '../lunch-box-lab/progress.js', '../lunch-box-lab/bgm.js', '../lunch-box-lab/chars.js', '../lunch-box-lab/crest.webp', '../pron/pron.js', '../pron/lex-diwali.js', '../pron/ort.wasm.min.js']

files = [f for f in PAGES + ONE if os.path.isfile(os.path.join(here, f))]
missing = [f for f in PAGES + ONE if f not in files]
assert not missing, 'not found: %s' % missing
for d, exts in DIRS.items():
    files += sorted('%s/%s' % (d, n) for n in os.listdir(os.path.join(here, d)) if n.lower().endswith(exts))
for f in PRON:
    assert os.path.isfile(os.path.join(here, f)), f
files += PRON
h = hashlib.sha256()
size = 0
for f in files:
    b = open(os.path.join(here, f), 'rb').read(); size += len(b)
    h.update(f.encode()); h.update(b'\0'); h.update(hashlib.sha256(b).digest())
version = h.hexdigest()[:12]

SW = r'''/* Diwali Party lesson pages: the copy a device keeps for when the network is down.
   WRITTEN BY make_offline.py. Do not edit by hand; edit make_offline.py and run it.
   With the network up, every page and sound still comes from the site exactly as before; the saved copy is used
   only when the site does not answer. Scope: this folder. To switch it off, replace this file with one that only
   unregisters itself:  self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister()));  */
const V = '__V__', C = 'dp-offline-' + V, FONTS = 'lesson-fonts-v1';
const FILES = __FILES__;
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
'''
out = SW.replace('__V__', version).replace('__FILES__', json.dumps(files, ensure_ascii=False, separators=(',', ':')))
dst = os.path.join(here, 'sw.js')
if '--check' in sys.argv:
    # used by tests/offline.js: fails when a page changed and this script was not run again
    same = os.path.isfile(dst) and open(dst, encoding='utf-8').read() == out
    print('sw.js is up to date (%d files, version %s)' % (len(files), version) if same else 'sw.js is STALE: run python3 make_offline.py')
    sys.exit(0 if same else 1)
open(dst, 'w', encoding='utf-8').write(out)
print('wrote sw.js: %d files, %.1f MB, version %s' % (len(files), size / 1e6, version))
