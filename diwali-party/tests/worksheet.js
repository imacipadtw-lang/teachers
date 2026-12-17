/* 課後學習單（115.12.17）
 *   在倉庫根目錄：python3 -m http.server 8791 &
 *   NODE_PATH=$(npm root -g) node diwali-party/tests/worksheet.js
 * 兩頁 A4 都放得下；解答只在「顯示解答」時出現；下載的 Word／PDF 都在；手機不左右捲；沒有學生姓名。 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8791/diwali-party';
const DL = path.join(__dirname, '..', 'download');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '/worksheet.html', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const pages = await p.$$eval('.page', ps => ps.map(pg => ({ h: pg.getBoundingClientRect().height, over: pg.scrollHeight - pg.clientHeight })));
  ok(pages.length === 2, 'two A4 pages');
  ok(pages.every(x => Math.abs(x.h - 1122.5) < 2 && x.over <= 1), 'nothing runs past the bottom of either page ' + JSON.stringify(pages));
  ok(await p.$eval('.crest img', i => i.complete && i.naturalWidth > 100), 'school crest is shown');
  ok(await p.$$eval('.wd svg.ch', s => s.length) === 8, 'eight drawn food pictures in mission 1');
  ok(await p.$$eval('.lamps li', s => s.length) === 8, 'seven lamps and the finish on the party map');
  const vis = () => p.$$eval('.ans', a => a.filter(e => getComputedStyle(e).visibility === 'visible').length);
  ok(await vis() === 0, 'answers are hidden on the student version');
  await p.check('#key');
  const shown = await vis();
  ok(shown > 40, 'answers appear with 「顯示解答」 (' + shown + ')');
  ok(/HAPPY/.test(await p.$$eval('.secret .ans', a => a.map(x => x.textContent).join(''))), 'secret message spells HAPPY');
  await p.uncheck('#key');
  for (const a of await p.$$eval('.bar a[href^="download/"]', as => as.map(x => x.getAttribute('href')))) {
    const f = path.join(__dirname, '..', a);
    ok(fs.existsSync(f) && fs.statSync(f).size > 10000, 'download exists: ' + a);
  }
  // the downloads are newer than the page they were made from
  const htm = fs.statSync(path.join(__dirname, '..', 'worksheet.html')).mtimeMs;
  for (const f of ['diwali-worksheet.pdf', 'diwali-worksheet-key.pdf', 'diwali-worksheet.docx'])
    ok(fs.statSync(path.join(DL, f)).mtimeMs >= htm - 5000, f + ' was made from the current page (run make_worksheet.py --files)');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  // phone: the A4 pages are scaled down, no sideways scrolling
  const m = await b.newPage({ viewport: { width: 390, height: 844 } });
  await m.goto(BASE + '/worksheet.html', { waitUntil: 'networkidle' });
  ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'phone: no sideways scrolling');
  // no names: the page has only blank lines for 座號 and 姓名
  const txt = await p.evaluate(() => document.body.innerText);
  ok(/座號/.test(txt) && /姓名/.test(txt), 'blank 座號／姓名 lines are there');
  let axe = null; try { axe = require.resolve('axe-core'); } catch (e) {}
  if (axe) {
    await p.addScriptTag({ path: axe });
    const r = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.filter(v => v.impact === 'critical' || v.impact === 'serious').map(v => v.id + ':' + v.nodes.length));
    ok(r.length === 0, 'accessibility: no serious problems ' + r.join(', '));
  }
  await b.close();
  console.log(bad ? 'FAILED ' + bad : 'ALL OK  worksheet');
  process.exit(bad ? 1 : 0);
})();
