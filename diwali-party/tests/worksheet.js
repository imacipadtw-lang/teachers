/* 課後學習單（115.12.17；115.12.26 重做：只練單字和 I want some ___.）
 *   在倉庫根目錄：python3 -m http.server 8791 &
 *   NODE_PATH=$(npm root -g) node diwali-party/tests/worksheet.js
 * 兩頁 A4 都放得下、每個框都裝得下；字夠大；沒有可數不可數的字眼；解答只在「顯示解答」時出現；下載的 Word／PDF 都在；手機不左右捲；沒有學生姓名。 */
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
  // every box holds what is inside it (a long word or a big picture would show up here)
  const out = await p.evaluate(() => [...document.querySelectorAll('.task,.self,.song,.wd,.mc,.ord')].map(t => { const tr = t.getBoundingClientRect(); let worst = 0; t.querySelectorAll('*').forEach(e => { if (e.closest('svg') && e.tagName !== 'svg') return; const r = e.getBoundingClientRect(); if (!r.width) return; worst = Math.max(worst, r.bottom - tr.bottom, r.right - tr.right, tr.left - r.left); }); return worst > 1.5 ? t.className + '+' + Math.round(worst) : null; }).filter(Boolean));
  ok(out.length === 0, 'nothing sticks out of its box ' + out.join(' '));
  ok(await p.$$eval('.ord', os => os.every(o => o.querySelector('.lines').getBoundingClientRect().left - o.querySelector('.chips').lastElementChild.getBoundingClientRect().right > 4)), 'word cards do not touch the writing lines');
  ok(await p.$eval('img.crest', i => i.complete && i.naturalWidth > 100), 'school crest is shown');
  ok(await p.$$eval('.wd svg.ch', s => s.length) === 11, 'eleven drawn food pictures to read and trace');
  ok(await p.$$eval('.task', s => s.length) === 5 && await p.$$eval('.lamps i', s => s.length) === 5, 'five missions, five numbers to colour in');
  // 115.12.26：只練單字和 I want some ___.，不提可數不可數、加不加 s、量詞
  const all = await p.evaluate(() => document.querySelector('.pages').innerText + ' ' + document.querySelector('.notes').innerText);
  const banned = all.match(/count|可數|數得出來|數不出來|加\s*s|量詞|bowl of|piece of|內鬼|apple|fish/gi);
  ok(!banned, 'no countability wording, no apple / fish ' + (banned || []).join(','));
  ok((all.match(/I want some/g) || []).length >= 6, 'the target sentence is all over the sheet');
  ok(await p.$$eval('.tr', t => t.every(e => parseFloat(getComputedStyle(e).fontSize) >= 21)) && await p.$$eval('.th p', t => t.every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)), 'big print: words to trace ≥ 16pt, instructions ≥ 12pt');
  ok(await p.$eval('#qr', q => !!q.querySelector('img,canvas')), 'QR code to the song page is drawn');
  const vis = () => p.$$eval('.ans', a => a.filter(e => getComputedStyle(e).visibility === 'visible').length);
  const keyLines = () => p.$$eval('.mk line', a => a.filter(e => getComputedStyle(e).visibility === 'visible').length);
  ok(await vis() === 0 && await keyLines() === 0, 'answers are hidden on the student version');
  await p.check('#key');
  ok(await vis() === 2 && await keyLines() === 5, 'answers appear with 「顯示解答」 (2 sentences, 5 matching lines)');
  ok(await p.$$eval('.ans', a => a.map(x => x.textContent).join('|')) === 'I want some cake.|I want some noodles.', 'answer sentences are right');
  // the matching answer lines really join each picture to its own word
  ok(await p.evaluate(() => { const L = [...document.querySelectorAll('.ml li')], R = [...document.querySelectorAll('.mr li')], ln = [...document.querySelectorAll('.mk line')]; const box = document.querySelector('.mk').getBoundingClientRect();
    return ln.every((l, i) => { const y2 = box.top + box.height * parseFloat(l.getAttribute('y2')) / 100; const hit = R.find(r => { const b = r.getBoundingClientRect(); return y2 > b.top && y2 < b.bottom; }); const y1 = box.top + box.height * parseFloat(l.getAttribute('y1')) / 100; const from = L.find(r => { const b = r.getBoundingClientRect(); return y1 > b.top && y1 < b.bottom; }); return hit && from === L[i]; }); }), 'answer lines land on a picture and a word');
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
  ok(await p.$eval('#printClass', el => el.hidden), 'no names on this device: 「印全班」 button is hidden');
  // names saved on the device (made-up names, never real ones): print 6 copies with 座號 and 姓名 filled in
  const c = await b.newPage({ viewport: { width: 1280, height: 900 } });
  await c.goto(BASE + '/worksheet.html');
  await c.evaluate(() => localStorage.setItem('lunchboxlab.names.v1', JSON.stringify({ 1: '王小明', 2: '李大華', 3: '張美', 4: '陳一二', 5: '林三四', 6: '吳五六' })));
  await c.reload({ waitUntil: 'networkidle' });
  ok(await c.$eval('#printClass', el => !el.hidden), 'names on this device: 「印全班」 button shows');
  ok(await c.evaluate(() => WSClass.prepare()) === 6, 'class set prepared for 6 seats');
  await c.emulateMedia({ media: 'print' });
  const set = await c.$$eval('.page', ps => ps.filter(x => getComputedStyle(x).display !== 'none').map(x => [...x.querySelectorAll('[data-f]')].map(f => f.textContent).join('|')));
  ok(set.length === 12, '12 printed pages (' + set.length + ')');
  ok(set[0] === '1|王小明' && set[1] === '1|王小明' && set[10] === '6|吳五六' && set[11] === '6|吳五六', 'each pair of pages carries its own seat and name ' + JSON.stringify(set));
  const pdf = await c.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
  const n = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  ok(n === 12, 'class-set PDF has 12 pages (' + n + ')');
  await c.emulateMedia({ media: 'screen' });
  await c.evaluate(() => WSClass.clear());
  ok(await c.$$eval('.page', ps => ps.length) === 2 && !(await c.$('.blank .fill')), 'after printing the page is back to the blank 2-page version');
  await c.close();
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
