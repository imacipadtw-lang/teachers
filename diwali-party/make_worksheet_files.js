/* 課後學習單的下載檔（make_worksheet.py --files 會呼叫這一支）
 *   download/diwali-worksheet.pdf       學生版（A4 兩頁，和網頁「列印」一樣）
 *   download/diwali-worksheet-key.pdf   解答版（紅字）
 *   以及 Word 用的圖（標了 data-png 的元素，透明背景、3 倍解析度）→ WS_ASSETS（預設 /tmp/ws-assets）
 *   NODE_PATH=$(npm root -g) node diwali-party/make_worksheet_files.js
 */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const HERE = __dirname;
const OUT = path.join(HERE, 'download');
const ASSETS = process.env.WS_ASSETS || '/tmp/ws-assets';
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(ASSETS, { recursive: true });
const url = 'file://' + path.join(HERE, 'worksheet.html');

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1100, height: 1400 }, deviceScaleFactor: 3 });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const over = await p.evaluate(() => [...document.querySelectorAll('.page')].map(pg => pg.scrollHeight - pg.clientHeight));
  if (over.some(x => x > 1)) throw new Error('a page overflows A4: ' + over);
  // 每一個框裡的東西都要在框裡（字太長、圖太大都會被抓到）
  const out = await p.evaluate(() => [...document.querySelectorAll('.task,.self,.song,.sc,.st,.mrow,.wz li,.we li,.sb,.bk')].map(t => { const tr = t.getBoundingClientRect(); let worst = 0, who = ''; t.querySelectorAll('*').forEach(e => { if (e.closest('svg') && e.tagName !== 'svg') return; if (e.tagName === 'I' && !e.className) return; const r = e.getBoundingClientRect(); if (!r.width) return; const d = Math.max(r.right - tr.right, r.bottom - tr.bottom, tr.left - r.left, tr.top - r.top); if (d > worst) { worst = d; who = e.tagName + '.' + e.className; } }); return worst > 1.5 ? (t.className + ' ← ' + who + ' ' + worst.toFixed(1)) : null; }).filter(Boolean));
  if (out.length) throw new Error('something sticks out of its box: ' + out.join(' | '));
  await p.emulateMedia({ media: 'print' });
  await p.pdf({ path: path.join(OUT, 'diwali-worksheet.pdf'), preferCSSPageSize: true, printBackground: true });
  await p.evaluate(() => document.body.classList.add('key'));
  await p.pdf({ path: path.join(OUT, 'diwali-worksheet-key.pdf'), preferCSSPageSize: true, printBackground: true });
  await p.evaluate(() => document.body.classList.remove('key'));
  await p.emulateMedia({ media: 'screen' });
  // 圖：拿掉頁面、卡片的底色，只留圖本身
  await p.addStyleTag({ content: 'html,body{background:transparent!important}.bar{display:none!important}.page,.task{background:transparent!important;box-shadow:none!important;border-color:transparent!important}.page::before{display:none!important}' });
  const names = await p.$$eval('[data-png]', els => els.map(e => e.dataset.png));
  const man = {};
  for (const n of names) {
    const el = await p.$(`[data-png="${n}"]`);
    const bb = await el.boundingBox();
    const file = path.join(ASSETS, n + '.png');
    await el.screenshot({ path: file, omitBackground: true });
    man[n] = { file, wmm: +(bb.width / 3.7795).toFixed(2), hmm: +(bb.height / 3.7795).toFixed(2) };
  }
  fs.writeFileSync(path.join(ASSETS, 'manifest.json'), JSON.stringify(man, null, 1));
  await b.close();
  console.log('PDF OK; images', Object.keys(man).length, '→', ASSETS);
})().catch(e => { console.error(e); process.exit(1); });
