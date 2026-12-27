/* 學生入口的「📥 存到這台 iPad」（115.12.27）。
 *   node diwali-party/tests/kidsave.js      （在倉庫根目錄；自己開一個小伺服器）
 * 一台新的裝置：按一下 → 四樣都存好 → 關掉網路，學生入口、繪本、聽歌、錄音站、再練一次都還打得開。
 * iPad：畫面教他「分享 → 加入主畫面」，網址帶著這台的設定（座號、Wordwall 連結、名字）；
 * 從桌面打開（另一個存放區）：自己存好、顯示「✓ 離線可用」。名字一律用假的。 */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '../..');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4',
  '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream', '.css': 'text/css', '.pdf': 'application/pdf' };
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

(async () => {
  const srv = http.createServer((q, r) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    const f = path.join(REPO, u);
    if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('no'); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(res => srv.listen(0, '127.0.0.1', res));
  const BASE = 'http://localhost:' + srv.address().port + '/', DP = BASE + 'diwali-party/';
  const b = await chromium.launch();
  const errs = [];

  /* 0. 「我是幾號？」那個畫面也有同一顆按鈕（115.12.28）：還沒選座號就能先存、放到桌面 */
  for (const [w, h, name] of [[1024, 690, '橫的 iPad'], [768, 954, '直的 iPad'], [390, 760, '手機']]) {
    const c = await b.newContext({ viewport: { width: w, height: h } }); const p = await c.newPage();
    p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
    await p.addInitScript(() => { try { localStorage.setItem('lunchboxlab.names.v1', JSON.stringify({ 1: '小明', 2: '阿花', 3: '大華', 4: '小美', 5: '阿福', 6: '小玉' })); } catch (e) { } });
    await p.goto(DP + 'kids.html', { waitUntil: 'load' });
    await p.waitForSelector('.dpp-ask #sv2', { timeout: 20000 });
    const g = await p.evaluate(() => { const a = document.querySelector('.dpp-ask'), b2 = document.querySelector('#sv2').getBoundingClientRect();
      const seats = [...a.querySelectorAll('.dpp-seats button')].map(x => x.getBoundingClientRect());
      const h2 = a.querySelector('h2').getBoundingClientRect();
      return { top: Math.round(b2.top), bottom: Math.round(b2.bottom), left: Math.round(b2.left), right: Math.round(b2.right), ih: innerHeight, iw: innerWidth, seatBottom: Math.round(Math.max(...seats.map(r => r.bottom))), h2top: Math.round(h2.top), n: seats.length, txt: document.querySelector('#sv2').textContent }; });
    ok(g.n === 6 && /存到這台/.test(g.txt), name + '：我是幾號的畫面有「存到這台…」 ' + g.txt);
    ok(g.h2top >= 0 && g.bottom <= g.ih && g.left >= 0 && g.right <= g.iw && g.top >= g.seatBottom - 1, name + '：按鈕在六個座號下面、整個畫面看得完 ' + JSON.stringify(g));
    if (w === 1024) { await p.click('#sv2'); ok(await p.isVisible('#svp'), '在我是幾號的畫面按了，打開「存到這台…」');
      await p.click('#svx'); await p.click('.dpp-seats button[data-n="2"]'); await p.waitForTimeout(300);
      ok(!(await p.$('.dpp-ask')) && !(await p.$('#sv2')), '選了座號，那一顆跟著畫面收起來'); ok(await p.isVisible('#sv'), '學生入口上面那一顆還在'); }
    await c.close();
  }

  /* 1. 新的裝置（電腦）：按一下，四樣都存好 */
  {
    const c = await b.newContext({ viewport: { width: 1024, height: 690 } }); const p = await c.newPage();
    p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
    await p.addInitScript(() => { try { if (!localStorage.getItem('dp.me')) localStorage.setItem('dp.me', '"3"'); } catch (e) { } });
    await p.goto(DP + 'kids.html', { waitUntil: 'load' });
    await p.waitForSelector('#sv:not([hidden])', { timeout: 20000 });
    await p.waitForFunction(() => !/檢查中/.test(document.querySelector('#svl').textContent) && document.querySelector('#sv-c').className !== '' && document.querySelector('#sv-c').className !== 'busy', null, { timeout: 120000 });
    ok(/存到這台/.test(await p.textContent('#sv')), '還沒存好：按鈕寫「存到這台…」 ' + (await p.textContent('#sv')));
    const fit = await p.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
    ok(fit.h <= fit.ih + 1 && fit.w <= fit.iw + 1, '多了按鈕，橫的 iPad 還是一個畫面 ' + JSON.stringify(fit));
    await p.click('#sv');
    ok(await p.isVisible('#svp'), '按了打開「存到這台…」');
    await p.waitForFunction(() => /ok|no/.test(document.querySelector('#svz').className), null, { timeout: 420000 });
    const rows = await p.$$eval('#svl li', ls => ls.map(l => l.className + ':' + l.textContent));
    ok(rows.length === 4 && rows.every(x => /^ok:/.test(x)), '四樣都存好 ' + JSON.stringify(rows));
    ok(/存好了/.test(await p.textContent('#svz')) && /放到桌面|離線可用/.test(await p.textContent('#sv')), '寫出「存好了」，按鈕變綠 ' + (await p.textContent('#sv')));
    const box = await p.evaluate(() => { const r = document.querySelector('.svbox').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, ih: innerHeight, sh: document.querySelector('.svbox').scrollHeight, ch: document.querySelector('.svbox').clientHeight }; });
    ok(box.top >= 0 && box.bottom <= box.ih && box.sh <= box.ch + 1, '視窗一個畫面看完，不用捲 ' + JSON.stringify(box));
    await p.keyboard.press('Escape'); ok(!(await p.isVisible('#svp')), 'Esc 關掉');
    /* 沒有網路：學生會開的每一頁都打得開 */
    await c.setOffline(true);
    for (const [u, sel] of [[DP + 'kids.html', '#g1'], [DP + 'song.html', 'body'], [DP + 'record.html', 'body'], [DP + 'boost.html#s', 'body'], [BASE + 'lunch-box-lab/book.html', 'body'], [BASE + 'lunch-box-lab/index.html#party', 'body']]) {
      let good = false; try { const r = await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 20000 }); good = !!r && r.status() === 200 && !!(await p.$(sel)); } catch (e) { }
      ok(good, '沒有網路也打得開：' + u.replace(BASE, ''));
    }
    await p.goto(DP + 'kids.html', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => /存好了|離線可用/.test(document.querySelector('#sv').textContent), null, { timeout: 60000 });
    ok(true, '沒有網路時回到學生入口，按鈕仍是「存好了」');
    const eng = await p.evaluate(async () => { const c = await caches.open('pron-v1'); return (await c.keys()).map(k => k.url.split('/').pop()); });
    ok(eng.some(x => /\.onnx\?v=/.test(x)) && eng.some(x => /\.wasm\?v=/.test(x)) && eng.some(x => /scorer\.json\?v=/.test(x)), '發音引擎三個檔都在（網址和 pron.js 用的一樣） ' + eng.join(' '));
    await c.close();
  }

  /* 2. iPad 的 Safari：教他放到桌面，網址帶著這台的設定 */
  {
    const c = await b.newContext({ viewport: { width: 768, height: 954 }, userAgent: IPAD, hasTouch: true }); const p = await c.newPage();
    p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
    await p.addInitScript(() => { try { localStorage.setItem('dp.me', '"4"'); localStorage.setItem('lunchboxlab.names.v1', JSON.stringify({ 1: '小明', 4: '阿花' })); localStorage.setItem('dp.links', JSON.stringify({ w: 'https://wordwall.net/play/1/2/3' })); } catch (e) { } });
    await p.goto(DP + 'kids.html', { waitUntil: 'load' });
    await p.waitForSelector('#sv:not([hidden])', { timeout: 20000 });
    const fit = await p.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
    ok(fit.h <= fit.ih + 1 && fit.w <= fit.iw + 1, '直的 iPad 也是一個畫面 ' + JSON.stringify(fit));
    ok(/iPad/.test(await p.textContent('#sv')), 'iPad 上按鈕寫「存到這台 iPad」');
    await p.click('#sv');
    const steps = await p.textContent('#svhome');
    ok(/分享/.test(steps) && /加入主畫面/.test(steps) && /加入/.test(steps) && (await p.$$('#svhome .svsteps li')).length === 3, '三步：分享 → 加入主畫面 → 加入');
    const hash = await p.evaluate(() => location.hash);
    ok(/me=4/.test(hash) && /w=https%3A%2F%2Fwordwall\.net/.test(hash) && /n=[\w-]+/.test(hash), '網址帶著座號、Wordwall 連結、名字 ' + hash.slice(0, 60) + '…');
    const box = await p.evaluate(() => { const e = document.querySelector('.svbox'), r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, ih: innerHeight, sh: e.scrollHeight, ch: e.clientHeight }; });
    ok(box.top >= 0 && box.bottom <= box.ih && box.sh <= box.ch + 1, '直的 iPad 視窗也不用捲 ' + JSON.stringify(box));
    /* 3. 從桌面打開：全新的存放區，只有那一條網址 */
    const c2 = await b.newContext({ viewport: { width: 1024, height: 690 }, userAgent: IPAD, hasTouch: true }); const q = await c2.newPage();
    q.on('pageerror', e => errs.push(String(e).slice(0, 160)));
    await q.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { get: () => true }); });
    await q.goto(DP + 'kids.html' + hash, { waitUntil: 'load' });
    const got = await q.evaluate(() => ({ me: localStorage.getItem('dp.me'), n: JSON.parse(localStorage.getItem('lunchboxlab.names.v1') || '{}'), w: (JSON.parse(localStorage.getItem('dp.links') || '{}') || {}).w, href: document.querySelector('#g2').href }));
    ok(got.me === '"4"' && got.n[4] === '阿花' && got.n[1] === '小明' && got.w === 'https://wordwall.net/play/1/2/3' && got.href === got.w, '桌面那一份拿到座號、名字、Wordwall 連結');
    ok(!(await q.isVisible('.dpp-ask, .dpp-seats').catch(() => false)), '座號帶過去了，不用再問「我是幾號」');
    await q.waitForFunction(() => /離線可用/.test(document.querySelector('#sv').textContent), null, { timeout: 420000 });
    ok(true, '從桌面打開：自己存好，按鈕寫「✓ 離線可用」');
    await q.click('#sv'); ok(/已經在桌面上/.test(await q.textContent('#svhome')), '桌面那一份的視窗寫「已經在桌面上了」');
    await c2.close(); await c.close();
  }

  /* 4. 手機寬度：按鈕在、不左右捲 */
  {
    const c = await b.newContext({ viewport: { width: 390, height: 760 }, userAgent: IPAD.replace('iPad', 'iPhone'), hasTouch: true }); const p = await c.newPage();
    await p.addInitScript(() => { try { localStorage.setItem('dp.me', '"2"'); } catch (e) { } });
    await p.goto(DP + 'kids.html', { waitUntil: 'load' }); await p.waitForSelector('#sv:not([hidden])', { timeout: 20000 });
    const fit = await p.evaluate(() => ({ w: document.documentElement.scrollWidth, iw: innerWidth }));
    ok(fit.w <= fit.iw + 1, '手機不左右捲 ' + JSON.stringify(fit));
    await c.close();
  }

  ok(errs.length === 0, '沒有程式錯誤 ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.close();
  console.log(bad ? 'FAILED ' + bad : 'ALL OK  kidsave');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
