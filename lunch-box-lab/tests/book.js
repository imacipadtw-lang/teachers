/* 立體繪本 book.html（115.12.23）
 *   node book.js [圖檔資料夾]      （自己開一個小網站，不用先開伺服器；給了資料夾就存畫面）
 * 1. 三種讀法、8 頁走完：每頁的句子、聲音檔、事件順序都對，用字只在這一節課的 13 個字內。
 * 2. 聽故事沒有可以點的東西；一起唸會停住等孩子說；找一找的油燈和 Can you count it? 判斷正確。
 * 3. 一頁一個畫面：四種大小不捲動、上下兩條不重疊、句子不超出。
 * 4. 打開和看完都不寫 localStorage；沒有 3D 的裝置改用平面圖也走得完。 */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const DIR = path.resolve(__dirname, '..'), OUT = process.argv[2];
let bad = 0; const check = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png' };
const COUNT = { rice: 0, apple: 1, fish: 0, noodle: 1, samosa: 1 }, SENT = ['I want some, too!', 'I want some rice.', 'I want some apples.', 'I want some fish.', 'I want some noodles.', 'I want some samosas.', 'I want some, too!'];

(async () => {
  const srv = http.createServer((r, s) => { const f = path.join(DIR, decodeURIComponent(r.url.split('?')[0])); if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = 'http://localhost:' + srv.address().port + '/book.html';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }), errs = [];
  const load = async (w, h, qs) => {
    const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); await p.route(/fonts\.g/, r => r.abort());
    p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
    await p.goto(base + (qs || '')); await p.waitForFunction('window.BOOK&&BOOK.loaded', { timeout: 40000 });
    await p.evaluate(() => { const B = BOOK.api; if (B.flat) return; B.S.manual = true; window.step = s => { for (let i = 0; i < s * 20; i++) B.update(0.05); }; window.turn = d => { BOOK.go(d); step(1.5); }; }); return p;
  };
  const shot = async (p, n) => { if (!OUT) return; await p.evaluate(() => new Promise(r => requestAnimationFrame(() => { BOOK.api.render(); requestAnimationFrame(r); }))); await p.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 85 }); };
  const sent = p => p.$eval('#sent', e => [...e.children].map(x => x.textContent).join(' '));
  const fit = (p, w) => p.evaluate(() => {
    const r = s => document.querySelector(s).getBoundingClientRect(), t = r('#top'), m = r('#panel'), l = r('#line'), d = document.scrollingElement, out = [];
    if (d.scrollHeight > innerHeight + 1 || d.scrollWidth > innerWidth + 1) out.push('scroll'); if (t.bottom > m.top) out.push('bars overlap'); if (l.left < 0 || l.right > innerWidth) out.push('sentence out'); if (m.bottom > innerHeight) out.push('panel out');
    const v = [...document.querySelectorAll('#top .b,#panel button,.hi-fab')].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map(e => [e, e.getBoundingClientRect()]).filter(x => x[1].width);
    v.forEach(([e, a]) => { if (a.left < -1 || a.right > innerWidth + 1) out.push('off: ' + e.textContent); if (a.height < 34) out.push('small: ' + (e.id || e.textContent || e.dataset.f) + a.height); }); for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { const a = v[i][1], c = v[j][1]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) out.push('overlap: ' + v[i][0].textContent + '|' + v[j][0].textContent); }
    return [...new Set(out)];
  });

  /* 聽故事 */
  let p = await load(1288, 622); await shot(p, 'start');
  await p.click('#go'); await p.waitForFunction(() => document.querySelector('#start').hidden);
  await p.evaluate(() => step(2)); check(await sent(p) === SENT[0], '封面的句子'); await shot(p, 'l0');
  for (let i = 1; i <= 6; i++) {
    await p.evaluate(() => { BOOK.log.length = 0; turn(1); step(1.2); });
    check(await p.evaluate(() => BOOK.page) === i && await sent(p) === SENT[i], `第 ${i + 1} 頁：${SENT[i]}`);
    await p.evaluate(() => step(1.4)); await shot(p, 'l' + i + 'a'); await p.evaluate(() => step(6)); const log = await p.evaluate(() => BOOK.log.join());
    check(log === ['', 'mouse_rice,some_cat', 'monkey_apple,some_elephant', 'cat_fish,some_dog', 'dog_noodle,some_cat', 'elephant_samosa,some_dog', 'boxy_too'][i] && await p.evaluate(() => BOOK.ready), `第 ${i + 1} 頁：聲音 ${log}`); await shot(p, 'l' + i);
  }
  await p.evaluate(() => { BOOK.go(-1); step(8); BOOK.log.length = 0; BOOK.tap({ type: 'food' }); BOOK.tap({ type: 'who', id: 'elephant' }); BOOK.tap({ type: 'diya' }); });
  check(await p.evaluate(() => BOOK.log.length === 0 && !Object.keys(BOOK.lit).length && document.querySelector('#count').hidden), '聽故事：畫面沒有可以點的東西');
  await p.click('#slow'); check(await p.evaluate(() => BOOK.V.playbackRate < 0.8 && BOOK.V.preservesPitch), '慢慢聽：放慢、音高不變');
  /* 結尾：餵 Boxy */
  await p.evaluate(() => { turn(1); step(2); turn(1); step(3); BOOK.log.length = 0; });
  check((await sent(p)).trim() === 'I want some' && await p.$$eval('#tray button', x => x.length) === 13, '第 8 頁：句子留空，13 種食物'); await shot(p, 'l7');
  for (const [k, s] of [['cake', 'cake'], ['egg', 'eggs'], ['curry', 'curry']]) { await p.click(`#tray [data-f="${k}"]`); check(await sent(p) === `I want some ${s}.`, '餵 Boxy：' + s); await p.evaluate(() => { step(0.4); BOOK.V.dispatchEvent(new Event('ended')); }); }
  check(await p.evaluate(() => BOOK.log.join()) === 'boxy_cake,boxy_egg,boxy_curry,boxy_diwali', '餵三樣 → Happy Diwali!'); await p.evaluate(() => step(0.9)); await shot(p, 'l7party');
  /* 一起唸 */
  await p.click('[data-mode=say]'); await p.evaluate(() => { for (let i = 0; i < 6; i++) { BOOK.go(-1); step(2); } step(9); BOOK.log.length = 0; });
  check(await p.evaluate(() => BOOK.page === 1 && !BOOK.ready && !document.querySelector('#reveal').hidden && document.querySelector('#again').hidden) && !/rice/.test(await sent(p)), '一起唸：停住等孩子說，字先空著'); await shot(p, 's1');
  await p.click('#reveal'); await p.evaluate(() => step(4.6)); check(await sent(p) === SENT[1] && await p.evaluate(() => BOOK.log.join()) === 'mouse_rice,some_cat', '一起唸：說完才出現食物和聲音');
  /* 找一找 */
  await p.click('[data-mode=find]'); await p.evaluate(() => { BOOK.go(-1); step(4); });
  for (let i = 0; i < 8; i++) {
    const food = Object.keys(COUNT)[i - 1];
    const d = await p.evaluate(() => { step(9); BOOK.api.render(); const a = BOOK.api.diyaAt(), h = BOOK.api.pick(a.x, a.y), t = document.elementFromPoint(a.x, a.y); return [h && h.type, t && t.tagName]; }); check(d[0] === 'diya' && d[1] === 'CANVAS', `第 ${i + 1} 頁的油燈點得到 ${d}`); if (i === 2) await shot(p, 'f2');
    if (food) { await p.evaluate(() => BOOK.tap({ type: 'food' })); const y = COUNT[food]; await p.click(`#count [data-y="${1 - y}"]`); check(await p.$('#count .rule') === null, food + '：答錯可以再想'); await p.click(`#count [data-y="${y}"]`); const r = await p.textContent('#count .rule'); check(y ? /\+ s = .*s$/.test(r) : /👎/.test(r), food + '：' + r); if (i === 2) { await shot(p, 'f2c'); check((await fit(p)).length === 0, '數一數的列不重疊'); } }
    const hid = [[], ['cream'], ['hamburger'], ['cake'], ['dumpling'], ['egg', 'naan', 'curry', 'chicken'], [], []][i];
    for (const k of hid) { const r = await p.evaluate(k => { BOOK.log.length = 0; const c = document.querySelector('canvas').getBoundingClientRect(); let n = 0; for (let x = 8; x < c.width; x += 12) for (let y = 60; y < 460; y += 10) { const h = BOOK.api.pick(c.left + x, c.top + y); if (h && h.id === k && document.elementFromPoint(c.left + x, c.top + y).tagName === 'CANVAS') n++; } BOOK.tap({ type: 'extra', id: k }); return [n, BOOK.log.join(), document.querySelector('#sent').textContent]; }, k); check(r[0] >= 4 && r[1] === 'boxy_' + k && new RegExp(k).test(r[2]), `藏在風景裡的 ${k} 點得到、Boxy 說那一句（${r[0]} 點）`); }
    await p.evaluate(() => { BOOK.tap({ type: 'diya' }); if (BOOK.page < 7) turn(1); });
  }
  check(await p.evaluate(() => Object.keys(BOOK.lit).length === 8 && BOOK.log.includes('boxy_diwali')), '8 盞燈都亮 → Happy Diwali!');
  await p.keyboard.press('t'); check(await p.$eval('#ask', e => !e.hidden && e.querySelectorAll('li').length >= 3), '按 T 打開老師提問'); await shot(p, 'ask');
  await p.click('#qr-b'); check(await p.$eval('#qr', e => !e.hidden && !!e.querySelector('img,canvas')) && await p.$eval('#ask', e => e.hidden), 'QR 打開、提問收起'); await p.keyboard.press('Escape');
  check(await p.$('.hi-fab') !== null, '有交給老師'); check(await p.evaluate(() => Object.keys(localStorage).join()) === '', '沒有寫入紀錄');
  await p.close();

  /* 大小 */
  for (const [w, h] of [[1288, 622], [1288, 558], [1180, 820], [1024, 690], [1920, 940], [390, 760]]) {
    p = await load(w, h, '?p=6&m=say'); await p.click('#go'); await p.waitForFunction(() => document.querySelector('#start').hidden); await p.evaluate(() => step(4)); const a = await fit(p); await p.click('#reveal'); await p.evaluate(() => step(3)); await shot(p, `z${w}x${h}`);
    const c = await fit(p); await p.click('[data-mode=find]'); const f = await fit(p); await p.evaluate(() => { step(9); turn(1); step(3); turn(1); step(3); }); const e = await fit(p); await shot(p, `z${w}x${h}_8`); check(!a.length && !c.length && !e.length && !f.length, `${w}×${h} 一個畫面 ${[a, c, f, e].join(' / ')}`); await p.close();
  }

  /* 沒有 3D */
  { const c = await b.newContext({ viewport: { width: 1180, height: 820 } }); await c.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    p = await c.newPage(); await p.route(/fonts\.g/, r => r.abort()); p.on('pageerror', e => errs.push('flat: ' + e.message)); await p.goto(base + '?p=2'); await p.waitForFunction('window.BOOK&&BOOK.loaded'); check(await p.evaluate(() => !!BOOK.api.flat), '沒有 3D：改用平面圖'); await p.click('#go'); await p.waitForFunction(() => BOOK.ready, { timeout: 15000 });
    check(await p.evaluate(() => BOOK.log.join()) === 'mouse_rice,some_cat', '沒有 3D：故事照走'); await p.evaluate(() => document.querySelector('#next').click()); await p.waitForTimeout(200); check(await sent(p) === SENT[2], '沒有 3D：翻頁'); if (OUT) await p.screenshot({ path: path.join(OUT, 'flat.jpg'), type: 'jpeg' }); await c.close(); }

  check(errs.length === 0, '沒有錯誤 ' + [...new Set(errs)].slice(0, 5).join(' | '));
  await b.close(); srv.close(); console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
