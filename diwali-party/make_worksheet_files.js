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
  await p.emulateMedia({ media: 'print' });
  await p.pdf({ path: path.join(OUT, 'diwali-worksheet.pdf'), preferCSSPageSize: true, printBackground: true });
  await p.evaluate(() => document.body.classList.add('key'));
  await p.pdf({ path: path.join(OUT, 'diwali-worksheet-key.pdf'), preferCSSPageSize: true, printBackground: true });
  await p.evaluate(() => document.body.classList.remove('key'));
  await p.emulateMedia({ media: 'screen' });
  // 圖：拿掉頁面、卡片的底色，只留圖本身
  await p.addStyleTag({ content: 'html,body{background:transparent!important}.bar{display:none!important}.page,.task,.selfc,.pair,.mw,.cmp td,.cmp th,.pic{background:transparent!important;box-shadow:none!important;border-color:transparent!important}.page::before{display:none!important}.page{box-shadow:none!important}' });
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
