/* 動物拼字探險隊：兩支測試（play.js、teacher.js）共用的小工具。 */
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.argv[2] || '';
const count = { failed: 0, passed: 0 };
function ok(cond, msg) { if (cond) { count.passed++; } else { count.failed++; console.log('  ✗ ' + msg); } }
async function shot(page, name) { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } }

/* 這台測試機沒有設定語系時，Chromium 會把中文的下載檔名變成「download」，所以固定用 UTF-8 */
function launch(chromium, opts) {
  return chromium.launch(Object.assign({ env: Object.assign({}, process.env, { LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' }) }, opts || {}));
}
async function open(browser, url, vp) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(url);
  return { ctx, page, errors };
}
async function start(page, cls, seat) {
  await page.click('#clsChips button:has-text("' + cls + '")');
  await page.fill('#inSeat', seat);
  await page.click('#btnStart');
  await page.waitForSelector('#scrLearn.on');
}
/* 把目前這一題拼完。mode: perfect | wrong（每題先點錯一次）| hint（每題用一次提示）
   回傳這一題做了什麼：{ w, lv, wr: [[位置, 點錯的字母]], hp: [用提示的位置] } */
async function solve(page, mode) {
  await page.waitForFunction(() => window.__ASG.G && window.__ASG.G.q && !window.__ASG.G.q.done);
  let first = true;
  const log = await page.evaluate(() => ({ w: window.__ASG.G.q.w, lv: window.__ASG.G.q.lv, wr: [], hp: [] }));
  for (;;) {
    const st = await page.evaluate(() => { const q = window.__ASG.G.q; return q ? { done: q.done, at: q.done ? -1 : q.blanks[q.pos], need: q.done ? '' : q.w.charAt(q.blanks[q.pos]) } : null; });
    if (!st || st.done) break;
    if (first && mode === 'wrong') {
      const bad = await page.evaluate((need) => { const t = [...document.querySelectorAll('#tray .tile')].find((b) => !b.disabled && b.dataset.c !== need); return t ? t.dataset.c : null; }, st.need);
      ok(bad, '找不到可以點錯的字母');
      await page.click('#tray .tile:not([disabled])[data-c="' + bad + '"]');
      log.wr.push([st.at, bad]);
    }
    if (first && mode === 'hint') { await page.click('#btnHint'); log.hp.push(st.at); first = false; continue; }
    first = false;
    await page.click('#tray .tile:not([disabled])[data-c="' + st.need + '"]');
  }
  return log;
}
/* 從「先聽一聽」玩完三關。回傳成績頁的內容，log 是 24 題各做了什麼 */
async function playAll(page, mode) {
  await page.click('#btnGo');
  const log = await playLevels(page, mode);
  const r = await endInfo(page);
  r.log = log;
  return r;
}
async function playLevels(page, mode, each) {
  const log = [];
  for (let lv = 0; lv < 3; lv++) {
    await page.waitForSelector('#scrIntro.on');
    if (each) await each('intro', lv, 0);
    await page.click('#introGo');
    for (let i = 0; i < 8; i++) {
      log.push(await solve(page, mode));
      if (each) await each('done', lv, i);
      await page.click('#btnNext');
    }
  }
  await page.waitForSelector('#scrEnd.on');
  return log;
}
async function endInfo(page) {
  await page.waitForSelector('#scrEnd.on');
  await page.waitForTimeout(1500);
  return page.evaluate(() => ({ score: +document.getElementById('endScore').textContent, who: document.getElementById('endWho').textContent, rank: document.getElementById('endRank').textContent,
    perfect: document.getElementById('stPerfect').textContent, zoo: document.getElementById('zooCount').textContent, board: document.querySelectorAll('#board li').length,
    review: document.querySelectorAll('#review button').length, recs: window.__ASG.DB.records.length }));
}
/* 成績 QR Code 的畫布 → 用 jsQR 讀回文字（和老師專區用的是同一個元件） */
async function readQr(page, sel) {
  if (!(await page.evaluate(() => typeof window.jsQR === 'function'))) await page.addScriptTag({ path: path.join(ROOT, 'vendor', 'jsQR.js') });
  return page.evaluate((sel) => {
    const c = document.querySelector(sel); if (!c) return '';
    const im = c.getContext('2d').getImageData(0, 0, c.width, c.height), r = window.jsQR(im.data, im.width, im.height);
    return r ? r.data : '';
  }, sel);
}
/* 成績碼的編碼程式（shared.js）在 Node 裡也拿來用 */
function loadCodec() { return new Function(fs.readFileSync(path.join(ROOT, 'shared.js'), 'utf8') + '; return ASGC;')(); }
function done() {
  console.log(count.failed ? `\n${count.failed} 項失敗（${count.passed} 項通過）` : `\n全部通過（${count.passed} 項）`);
  process.exit(count.failed ? 1 : 0);
}
module.exports = { ROOT, SHOTS, ok, shot, launch, open, start, solve, playAll, playLevels, endInfo, readQr, loadCodec, done, count };
