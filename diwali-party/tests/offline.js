/* The lesson with the network switched off (115.12.13).
 *   node diwali-party/tests/offline.js      (from the repository root; starts its own little server)
 * One visit to the entry page with the network up, one press of 「存好離線版」, then the network goes away:
 * every lesson page, Lunch Box Lab, the recorded sounds and the recording station's engine must still open.
 * Also fails when a page was changed and make_offline.py was not run again. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const REPO = path.resolve(__dirname, '../..');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4',
  '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream', '.css': 'text/css', '.pdf': 'application/pdf' };

(async () => {
  const chk = spawnSync('python3', [path.join(REPO, 'diwali-party/make_offline.py'), '--check'], { encoding: 'utf8' });
  ok(chk.status === 0, 'sw.js matches the pages as they are now: ' + (chk.stdout || '').trim());

  let broken = false;   // when on: sw.js is a new version, and one of its files cannot be fetched
  const srv = http.createServer((q, r) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    if (broken && u === '/diwali-party/voice/c19.mp3') { r.writeHead(500); r.end('down'); return; }
    if (broken && u === '/diwali-party/sw.js') { r.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' }); r.end(fs.readFileSync(path.join(REPO, u), 'utf8').replace(/const V = '[0-9a-f]+'/, "const V = 'feedfacefeed'")); return; }
    const f = path.join(REPO, u);
    if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('no'); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'content-length': fs.statSync(f).size, 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(done => srv.listen(0, '127.0.0.1', done));
  const ROOT = 'http://localhost:' + srv.address().port, DP = ROOT + '/diwali-party/';
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1280, height: 800 } }), p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(p.url().replace(ROOT, '') + ': ' + e.message));

  // 1. with the network up: open the entry page, press the button
  await p.goto(DP + 'index.html'); await p.waitForTimeout(600);
  await p.click('#skip', { timeout: 1500 }).catch(() => {});
  const openOff = () => p.evaluate(() => { const d = document.getElementById('offline'); if (d) d.open = true; });   // the offline section sits in a drawer since 115.12.26
  await openOff();
  ok(await p.$('link[rel=manifest]') !== null && await p.$('#off-save') !== null && await p.$('#off-install') !== null, 'entry page: offline section, two buttons, manifest');
  ok(await p.$eval('#off-mark', a => /\/diwali-party\/$/.test(a.href)), 'entry page: the bookmark link is the full address of this page');
  await p.waitForFunction(() => { const a = document.getElementById('off-a'); return a && !a.classList.contains('busy'); }, null, { timeout: 60000 });
  ok(/已存好/.test(await p.textContent('#off-a')), 'first visit: pages and sounds are saved without pressing anything (' + (await p.textContent('#off-a')) + ')');
  ok(/還沒下載/.test(await p.textContent('#off-c')), 'first visit: says the recording engine is not saved yet');
  await p.click('#off-save');
  await p.waitForSelector('#off-z', { timeout: 170000 });
  const rows = await p.$$eval('#off-list li', ls => ls.map(l => l.id + ' ' + l.className + ' | ' + l.textContent));
  const green = id => rows.some(r => r.startsWith(id + ' ok |'));
  ok(green('off-a') && green('off-b') && green('off-c'), 'after 「存好離線版」: pages, Lunch Box Lab and the recording engine are saved ' + JSON.stringify(rows));
  // fonts come from another site; when this machine cannot reach it the page must say so and the rest must still work
  const fontsOk = green('off-f');
  ok(rows.some(r => r.startsWith('off-f ')), 'after 「存好離線版」: a line about fonts (' + (fontsOk ? 'saved' : 'NOT saved here: the font site was not reachable, so the offline font check below is skipped') + ')');
  ok(green('off-z') === fontsOk, 'the last line is green only when everything is saved');
  // the install button, with and without an install prompt on offer
  await p.click('#off-install'); await p.waitForTimeout(150);
  ok(/Chrome/.test(await p.textContent('#off-i')), 'install: without a prompt the page says how to install from Chrome');
  await p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__p = (window.__p || 0) + 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); });
  await p.click('#off-install'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => window.__p) === 1 && /安裝好了/.test(await p.textContent('#off-i')), 'install: the prompt is shown once and the result is reported');
  const man = await p.evaluate(async () => { const m = await (await fetch('manifest.webmanifest')).json(); const out = []; for (const i of m.icons) out.push((await fetch(i.src)).status); return [m.name, m.display, m.start_url, out.join(',')]; });
  ok(man[1] === 'standalone' && man[3] === '200,200,200', 'manifest and icons load ' + JSON.stringify(man));

  // a new version whose download breaks half way must not replace the complete copy this device already has
  const state = () => p.evaluate(() => navigator.serviceWorker.ready.then(reg => new Promise(res => { const ch = new MessageChannel(); ch.port1.onmessage = e => res(e.data); reg.active.postMessage({ type: 'dp-offline' }, [ch.port2]); })));
  const before = await state();
  broken = true;
  await p.evaluate(() => navigator.serviceWorker.ready.then(reg => reg.update()).catch(() => {})); await p.waitForTimeout(6000);
  const after = await state(), names = await p.evaluate(() => caches.keys());
  ok(before.have === before.total && after.v === before.v && after.have === after.total && names.includes('dp-offline-' + before.v),
    'a new version that cannot finish downloading does not take over: still ' + after.v + ' with ' + after.have + '/' + after.total);
  broken = false;

  // 2. the network goes away
  await c.setOffline(true);
  const open = async (u, sel) => { let good = true; try { await p.goto(u, { timeout: 20000 }); } catch (e) { good = false; } await p.waitForTimeout(500); return good && await p.$(sel) !== null; };
  ok(await open(DP, '#off-save'), 'network off: the entry page (folder address)');
  await p.click('#skip', { timeout: 1500 }).catch(() => {}); await openOff();
  await p.waitForFunction(() => { const a = document.getElementById('off-c'); return a && !a.classList.contains('busy'); }, null, { timeout: 30000 });
  ok((await p.$$eval('#off-a.ok,#off-b.ok,#off-c.ok', l => l.length)) === 3 && (await p.$$eval('#off-f.ok', l => l.length)) === (fontsOk ? 1 : 0), 'network off: the entry page still reports what is saved');
  ok(await open(DP + 'class.html', '#labfr'), 'network off: the class deck');
  if (fontsOk) { await p.waitForTimeout(1500); const fl = await p.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/"/g, '')); });
    ok(fl.includes('Baloo 2') && fl.includes('Noto Sans TC'), 'network off: the class deck is drawn with its own fonts (' + fl.length + ' faces loaded)'); }
  ok(await open(DP + 'class.html#s5', '#labfr'), 'network off: the class deck opened at a slide');
  ok(await open(DP + 'kids.html', '#g1') && await p.$('#g2') !== null && await p.$('#g3') !== null, 'network off: the student entry with its three buttons');
  ok(await open(DP + 'song.html', '#vd'), 'network off: the music video page');
  const vid = await p.evaluate(async () => { const r = await fetch('video/boxy-sd.mp4', { headers: { Range: 'bytes=1000-1999' } }); const n = (await r.arrayBuffer()).byteLength; return { s: r.status, n, cr: r.headers.get('content-range') }; });
  ok(vid.s === 206 && vid.n === 1000 && /^bytes 1000-1999\//.test(vid.cr || ''), 'network off: the music video is saved and can be read in slices ' + JSON.stringify(vid));
  ok(await open(DP + 'talk.html', 'body'), 'network off: the talk deck');
  ok(await open(DP + 'talk.html?notes', 'body'), 'network off: the talk deck notes (address with ?notes)');
  ok(await open(DP + 'script.html', 'body'), 'network off: the teacher script');
  ok(await open(DP + 'plan.html', 'body'), 'network off: the lesson plan page');
  ok(await open(ROOT + '/lunch-box-lab/index.html#spin', '#sp-table .ti'), 'network off: Lunch Box Lab opens on Spin');
  ok(await open(ROOT + '/lunch-box-lab/', '#app'), 'network off: Lunch Box Lab by its folder address');
  // the recording station: page, engine and sounds
  ok(await open(DP + 'record.html', 'body'), 'network off: the recording station');
  const eng = await p.evaluate(async () => { if (!window.Pron) return 'no Pron'; try { await Promise.race([window.Pron.ready(), new Promise((_, n) => setTimeout(() => n(new Error('slow')), 60000))]); return window.Pron.state.status; } catch (e) { return 'error ' + e.message; } });
  ok(eng === 'ready', 'network off: the recording station\'s engine starts from the saved copy (' + eng + ')');
  ok(await p.evaluate(() => !!window.PronLex), 'network off: the word list for the engine is there');
  const snd = await p.evaluate(async () => {
    const full = await fetch('voice/c19.mp3'), n = (await full.arrayBuffer()).byteLength;
    const part = await fetch('voice/c19.mp3', { headers: { Range: 'bytes=0-99' } }), m = (await part.arrayBuffer()).byteLength;
    const tail = await fetch('voice/c19.mp3', { headers: { Range: 'bytes=100-' } }), t = (await tail.arrayBuffer()).byteLength;
    return { full: full.status, n, part: part.status, m, cr: part.headers.get('content-range'), tail: tail.status, t };
  });
  ok(snd.full === 200 && snd.n > 1000 && snd.part === 206 && snd.m === 100 && snd.cr === 'bytes 0-99/' + snd.n && snd.tail === 206 && snd.t === snd.n - 100, 'network off: a sound, whole and in slices ' + JSON.stringify(snd));
  const played = await p.evaluate(() => new Promise(res => { const a = new Audio('voice/s_apple.mp3'); a.muted = true; const t = setTimeout(() => res('timeout'), 8000); a.oncanplaythrough = () => { clearTimeout(t); res('can play ' + Math.round(a.duration * 10) / 10 + 's'); }; a.onerror = () => { clearTimeout(t); res('error'); }; a.load(); }));
  ok(/^can play/.test(played), 'network off: the audio player can load a saved sound (' + played + ')');
  await c.setOffline(false);
  ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 4)));
  await b.close(); srv.close();
  console.log(bad ? 'FAILED ' + bad : 'offline OK');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL crashed', e.message); process.exit(1); });
