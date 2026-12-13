/* The offline copy (115.12.13).
 *   node offline.js          (LBL_URL=file:///…/index.html to test another build; sw.js, the manifest and the icons must sit next to it)
 * 1. Opened as a saved file: every station still opens, links to the lesson's other pages point at the site,
 *    and the page does not offer to install or download itself again.
 * 2. Served from a web address: the install button, the download link and the bookmark link are there,
 *    the manifest and its icons load, and after one visit the page opens with the network switched off. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const URL_ = process.env.LBL_URL || 'file://' + path.resolve(__dirname, '../index.html');
const FILE = URL_.replace(/^file:\/\//, ''), DIR = path.dirname(FILE), NAME = path.basename(FILE);
let bad = 0; const check = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json', '.css': 'text/css' };

(async () => {
  const b = await chromium.launch();
  const errs = [];

  // 1. the saved file
  {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 } }), p = await c.newPage();
    p.on('pageerror', e => errs.push('file: ' + e.message));
    await p.goto(URL_ + '#home'); await p.waitForTimeout(1500);
    check(await p.$('#off-h') !== null, 'saved file: the offline section is on the home page');
    check(await p.$('#off-install') === null && await p.$('#off-file') === null, 'saved file: no install button, no second download');
    check(/你現在開的就是離線檔/.test(await p.$eval('.offline', e => e.textContent)), 'saved file: says this is the offline copy');
    const mark = await p.$eval('#off-mark', a => a.href);
    check(mark.startsWith('file://') && !mark.includes('#'), 'saved file: the bookmark link is this file');
    const outs = await p.$$eval('a[href*="diwali-party"]', as => as.map(a => a.getAttribute('href')));
    check(outs.length >= 3 && outs.every(h => h.startsWith('https://imacipadtw-lang.github.io/teachers/diwali-party/')), 'saved file: links to the other lesson pages point at the site (' + outs.length + ')');
    for (const h of ['spin', 'impostor', 'party', 'speed', 'catch']) {
      await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(500);
      check(await p.evaluate(() => document.querySelector('#app .view') && document.querySelector('#app .view').children.length > 0), 'saved file: #' + h + ' opens');
    }
    await c.close();
  }

  // 2. served from a web address
  const srv = http.createServer((q, r) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += NAME;
    const f = path.join(DIR, u.replace(/^\/lbl\//, ''));
    if (!u.startsWith('/lbl/') || !f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('no'); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const base = 'http://localhost:' + srv.address().port + '/lbl/';
  {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 } }), p = await c.newPage();
    p.on('pageerror', e => errs.push('web: ' + e.message));
    await p.goto(base + NAME + '#home'); await p.waitForTimeout(1500);
    check(await p.$('#off-install') !== null, 'web: install button');
    const dl = await p.$eval('#off-file', a => [a.getAttribute('href'), a.getAttribute('download')]);
    check(dl[0] === './index.html' && /\.html$/.test(dl[1]), 'web: download link saves one html file (' + dl[1] + ')');
    check(await p.$eval('#off-mark', a => /^https:\/\//.test(a.href)), 'web: bookmark link is a full address');
    check(await p.$eval('a[href*="diwali-party/record.html"]', a => a.getAttribute('href')) === '../diwali-party/record.html', 'web: links to the other lesson pages stay inside the site');
    const man = await p.evaluate(async () => {
      const l = document.querySelector('link[rel=manifest]'); if (!l) return null;
      const m = await (await fetch(l.href)).json(), out = { name: m.name, start: m.start_url, display: m.display, icons: [] };
      for (const i of m.icons) { const r = await fetch(new URL(i.src, l.href)); out.icons.push(r.status + ' ' + r.headers.get('content-type')); }
      return out;
    });
    check(man && man.name === 'Lunch Box Lab' && man.display === 'standalone' && man.icons.length >= 2 && man.icons.every(s => s === '200 image/png'), 'web: manifest and icons load ' + JSON.stringify(man));
    // with no install prompt on offer the button explains what to do
    /* on a one-screen home the offline section is in a drawer: open it first */
    if (await p.isVisible('#home-tabs [data-sheet="more"]')) { await p.click('#home-tabs [data-sheet="more"]'); await p.waitForTimeout(150); }
    await p.click('#off-install'); await p.waitForTimeout(200);
    check(/Chrome/.test(await p.textContent('#off-msg')), 'web: without an install prompt the button says how to install from Chrome');
    // with one, it is used once
    await p.evaluate(() => { window.__used = 0; window.__lblInstall = { prompt() { window.__used++; }, userChoice: Promise.resolve({ outcome: 'accepted' }) }; });
    await p.click('#off-install'); await p.waitForTimeout(200);
    check(await p.evaluate(() => window.__used) === 1 && /安裝好了/.test(await p.textContent('#off-msg')), 'web: the install prompt is shown and the result is reported');
    // one visit is enough to open it again with the network off
    const ready = await p.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(r => !!r.active), new Promise(r => setTimeout(() => r(false), 8000))]));
    check(ready, 'web: the offline copy is saved after the first visit');
    await p.waitForTimeout(600);
    await c.setOffline(true);
    let opened = true; try { await p.goto(base + NAME + '#home', { timeout: 15000 }); } catch (e) { opened = false; }
    await p.waitForTimeout(900);
    check(opened && await p.$('#fest') !== null, 'network off: the home page opens');
    await p.evaluate(() => { location.hash = 'spin'; }); await p.waitForTimeout(900);
    check(await p.$('#sp-table .ti') !== null, 'network off: Spin opens with its table');
    let dir = true; try { await p.goto(base, { timeout: 15000 }); } catch (e) { dir = false; }
    await p.waitForTimeout(600);
    check(dir && await p.$('#app') !== null, 'network off: the folder address opens too');
    // the opening film was saved whole; a player asks for pieces of it, and they are cut from the saved copy
    const film = await p.evaluate(async () => { try { const a = await fetch('welcome.mp4', { headers: { Range: 'bytes=0-99' } }), b = await fetch('welcome.mp4', { headers: { Range: 'bytes=1000-' } }), w = await fetch('welcome.mp4');
      return { s1: a.status, n1: (await a.arrayBuffer()).byteLength, cr: a.headers.get('content-range'), s2: b.status, n2: (await b.arrayBuffer()).byteLength, n: (await w.arrayBuffer()).byteLength, ok: w.status }; } catch (e) { return { err: String(e) }; } });
    check(film.s1 === 206 && film.n1 === 100 && /^bytes 0-99\/\d+$/.test(film.cr || '') && film.s2 === 206 && film.n2 === film.n - 1000 && film.ok === 200 && film.n > 1e6, 'network off: the opening film plays from the saved copy ' + JSON.stringify(film));
    await c.setOffline(false);
    await c.close();
  }
  srv.close();
  check(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close();
  console.log(bad ? 'FAILED ' + bad : 'offline OK');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL crashed', e.message); process.exit(1); });
