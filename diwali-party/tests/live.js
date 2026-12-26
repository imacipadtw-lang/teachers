// 全班即時進度（管理員數字密碼）：
//  1. 沒有設定同步：管理員只看得到這台平板；密碼錯進不去；歸零只清這一台。
//  2. 有設定同步（collect-server.gs 在這裡用模擬的 Google 服務真的執行）：學生的 iPad 自動送進度，管理員頁幾秒內看到；
//     管理員按某一位的「歸零」，那一台 iPad 幾秒內自己清掉。
// 需要：倉庫根目錄開 python3 -m http.server 8791。測試用的名字是假的。
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const B = 'http://localhost:8791/diwali-party/';
const EP = 'https://script.google.com/macros/s/TESTdeploymentID_123/exec';
const bad = []; const ok = (c, m) => { if (!c) bad.push(m); };
function gas() {
  const props = {}, cache = {};
  const ctx = {
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] == null ? null : cache[k], put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() { }, releaseLock() { } }) },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, computeDigest: (a, s) => [...crypto.createHash('sha256').update(s).digest()], base64Encode: a => Buffer.from(a).toString('base64'), getUuid: () => crypto.randomUUID(), formatDate: () => '' },
    UrlFetchApp: {}, ScriptApp: { getProjectTriggers: () => [] }, DriveApp: {}, Logger: { log() { } }, JSON, Date, String, RegExp, Math, Number, Object
  };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.resolve(__dirname, '..', 'collect-server.gs'), 'utf8'), ctx);
  return { ctx, cache };
}
const G = gas(); let posts = 0;
const serve = async route => { const rq = route.request(); let out;
  if (rq.method() === 'POST') { posts++; out = G.ctx.doPost({ postData: { contents: rq.postData() } }); } else out = G.ctx.doGet({ parameter: Object.fromEntries(new URL(rq.url()).searchParams) });
  await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: out.t }); };
const NAMES = { 1: '王小明', 2: '陳小華', 3: '林小美', 4: '張小安', 5: '李小宇', 6: '黃小晴' };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async (sync) => { const c = await b.newContext({ viewport: { width: 1024, height: 690 } }); await c.route(EP + '**', serve);
    await c.addInitScript(([n, ep]) => { try { if (!localStorage.getItem('lunchboxlab.names.v1')) localStorage.setItem('lunchboxlab.names.v1', JSON.stringify(n)); if (ep && !localStorage.getItem('dp.links')) localStorage.setItem('dp.links', JSON.stringify({ c: ep })); } catch (e) { } }, [NAMES, sync ? EP : '']);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); return p; };
  const pin = async (p, s) => { for (const ch of s) await p.click('.dpa-keys [data-k="' + ch + '"]'); await p.waitForTimeout(250); };

  /* 1. 沒有同步 */
  let p = await mk(false); await p.goto(B + 'kids.html'); await p.waitForSelector('.dpp-seats'); await p.click('.dpp-seats [data-n="3"]');
  await p.evaluate(() => { const L = JSON.parse(localStorage.getItem('lunchboxlab.v1') || '{}'); L.self = '✔'; L.party = { foods: ['rice', 'cake', 'naan'], at: Date.now() }; localStorage.setItem('lunchboxlab.v1', JSON.stringify(L)); localStorage.setItem('dp.song.v1', JSON.stringify({ right: 6, total: 8 })); });
  await p.waitForTimeout(1800); await p.click('.dpp-pill'); await p.click('.dpp-foot .adm'); await p.waitForSelector('.dpa');
  await pin(p, '111'); ok(await p.$('.dpa') && !(await p.$('.dpv')), '密碼錯不可以進去'); ok(/密碼不對/.test(await p.textContent('.dpa')), '密碼錯要說明');
  await pin(p, '255'); await p.waitForSelector('.dpv', { timeout: 3000 });
  let t = (await p.textContent('.dpv')).replace(/\s+/g, ' ');
  ok(/全班即時進度/.test(t) && /只有這台的紀錄/.test(t) && /還沒有設定「全班同步」/.test(t), '沒有同步時要照實寫只看得到這一台：' + t.slice(0, 120));
  ok(/3 號.*小美.*這台平板/.test(t) && /答對 6／8/.test(t) && /rice、cake、naan/.test(t) && /我會說了/.test(t), '這台的進度要列出來：' + t.slice(0, 400));
  ok(await p.evaluate(() => { window.scrollTo(0, 200); const y = scrollY; scrollTo(0, 0); const g = document.querySelector('.dpv').getBoundingClientRect(); return y === 0 && g.bottom <= innerHeight + 1; }), '管理員畫面要一個畫面看完');
  await p.screenshot({ path: '/tmp/shots/live-local.png' });
  await p.click('.dpv-card [data-rs="3"]'); await p.click('.dpv-card [data-rs="3"]'); await p.waitForTimeout(1300);
  ok(await p.evaluate(() => !localStorage.getItem('dp.me') && !localStorage.getItem('dp.song.v1') && !JSON.parse(localStorage.getItem('lunchboxlab.v1')).party), '歸零要把這台的紀錄清掉');
  ok(await p.evaluate(() => !!localStorage.getItem('lunchboxlab.names.v1')), '歸零不可以清掉名字');
  await p.context().close();

  /* 2. 有同步：一台學生 iPad、一台管理員 */
  const kid = await mk(true); await kid.goto(B + 'kids.html'); await kid.waitForSelector('.dpp-seats'); await kid.click('.dpp-seats [data-n="5"]');
  await kid.evaluate(() => { localStorage.setItem('dp.book.v1', JSON.stringify({ page: 4, at: Date.now() })); localStorage.setItem('dp.rec.sum', JSON.stringify({ n: 2, stars: 5, max: 6 })); });
  const adm = await mk(true); await adm.goto(B + 'live.html'); await adm.waitForSelector('.dpa'); await pin(adm, '255'); await adm.waitForSelector('.dpv');
  await adm.waitForFunction(() => /讀到第 4 頁/.test(document.querySelector('.dpv').textContent), null, { timeout: 15000 }).catch(() => { });
  t = (await adm.textContent('.dpv')).replace(/\s+/g, ' ');
  ok(/5 號.*小宇/.test(t) && /讀到第 4 頁/.test(t) && /錄了 2 句/.test(t), '管理員要看到 5 號的進度：' + t.slice(0, 500)); ok(/即時/.test(t), '要標示即時');
  ok(!/小宇|小美|王|李/.test(JSON.stringify(G.cache)), '送到老師 Google 的資料不可以有姓名：' + JSON.stringify(G.cache).slice(0, 200));
  await adm.screenshot({ path: '/tmp/shots/live-sync.png' });
  await kid.evaluate(() => localStorage.setItem('dp.book.v1', JSON.stringify({ page: 8, at: Date.now() })));
  await adm.waitForFunction(() => /讀到第 8 頁/.test(document.querySelector('.dpv').textContent), null, { timeout: 15000 }).catch(() => { });
  ok(/讀到第 8 頁/.test(await adm.textContent('.dpv')), '學生往下做，管理員畫面要跟著變');
  await adm.click('.dpv-card [data-rs="5"]'); await adm.click('.dpv-card [data-rs="5"]');
  await kid.waitForFunction(() => !localStorage.getItem('dp.me') && !localStorage.getItem('dp.book.v1'), null, { timeout: 15000 }).catch(() => { });
  /* 那台 iPad 清掉以後會自己重新載入：等它載入完再看（不然剛好撞上換頁） */
  await kid.waitForTimeout(900); await kid.waitForLoadState('load').catch(() => { });
  ok(await kid.evaluate(() => !localStorage.getItem('dp.me') && !localStorage.getItem('dp.book.v1') && !localStorage.getItem('dp.rec.sum')), '管理員按 5 號歸零，那台 iPad 要自己清掉');
  await kid.waitForSelector('.dpp-seats', { timeout: 8000 }).catch(() => { }); ok(await kid.$('.dpp-seats'), '歸零後那台回到「我是幾號？」');
  await kid.click('.dpp-seats [data-n="5"]'); await kid.waitForTimeout(7000);
  ok(await kid.evaluate(() => localStorage.getItem('dp.me') === '"5"'), '重新選 5 號以後不可以又被舊的歸零清掉');
  const wrong = G.ctx.doPost({ postData: { contents: JSON.stringify({ op: 'progall', pin: 'nope' }) } }); ok(JSON.parse(wrong.t).err === 'pin', '密碼不對，伺服器不給資料');
  if (errs.length) bad.push('頁面錯誤：' + errs.slice(0, 3).join(' | '));
  console.log(bad.length ? 'FAILED\n' + bad.join('\n') : 'ALL OK（送出 ' + posts + ' 次）'); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
