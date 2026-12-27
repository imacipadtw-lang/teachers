/* 課後學習單（115.12.17；115.12.26 晚上依音樂影片與 Wordwall 重做：五關；115.12.27 圖全部改成原創繪製）
 *   在倉庫根目錄：python3 -m http.server 8791 &
 *   NODE_PATH=$(npm root -g) node diwali-party/tests/worksheet.js
 * 兩頁 A4 都放得下、每個框都裝得下；字夠大；沒有可數不可數的字眼；解答只在「顯示解答」時出現、而且是對的（迷宮的路真的走得通）；
 * 下載的 Word／PDF 都在；手機不左右捲；沒有學生姓名。 */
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
  // every box holds what is inside it (a long word or a big picture would show up here); the round number badges hang over on purpose
  const out = await p.evaluate(() => [...document.querySelectorAll('.task,.self,.song,.sc,.st,.mrow,.wz li,.we li,.sb,.bk')].map(t => { const tr = t.getBoundingClientRect(); let worst = 0; t.querySelectorAll('*').forEach(e => { if (e.closest('svg') && e.tagName !== 'svg') return; if (e.tagName === 'I' && !e.className) return; const r = e.getBoundingClientRect(); if (!r.width) return; worst = Math.max(worst, r.right - tr.right, r.bottom - tr.bottom, tr.left - r.left, tr.top - r.top); }); return worst > 1.5 ? t.className + ':' + worst.toFixed(1) : null; }).filter(Boolean));
  ok(out.length === 0, 'nothing sticks out of its box ' + out.join(' '));
  ok(await p.$eval('img.crest', i => i.complete && i.naturalWidth > 100), 'school crest is shown');
  ok(await p.$$eval('.task', s => s.length) === 5 && await p.$$eval('.lamps i', s => s.length) === 5, 'five missions, five numbers to colour in');
  // 1 影片的五個蓋子
  ok(await p.$$eval('.sc .ph svg.scn', sv => sv.length === 5 && sv.every(x => x.querySelector('filter') && x.getBoundingClientRect().width > 150)), 'mission 1: five drawn scenes, each with a covered dish and the shadow of the food');
  // 115.12.27：所有圖都是程式畫的，沒有照片、沒有影片畫面（校徽和 QR code 以外沒有點陣圖）
  ok(await p.$$eval('.page img', im => im.every(i => i.classList.contains('crest') || !!i.closest('#qr'))) && !/data:image\/jpe?g/.test(await p.content()), 'original drawings only: no photos or video stills on the sheet');
  ok(await p.$$eval('.bento .cellb', c => c.length) === 3 && /原創繪製/.test(await p.$eval('.pg.two', e => e.textContent)), 'mission 5: a lunch box with three cells to draw in; the footer says the artwork is original');
  ok(await p.$$eval('.bankc .bk b', b => b.map(x => x.textContent).sort().join(',')) === 'cake,eggs,noodles,rice,samosas', 'mission 1: the word bank has the five foods of the song');
  // 2 Wordwall 的 10 個字
  ok(await p.$$eval('.we .w', w => w.map(x => x.textContent).join(',')) === 'rice,ice cream,egg,hamburger,cake,apple,noodles,fish,dumplings,chicken', 'mission 2: the ten Wordwall words, in the Wordwall order');
  ok(await p.$$eval('.wz li', l => l.length) === 10, 'mission 2: ten numbered pictures with the Chinese meaning');
  // 4 迷宮
  const mz = await p.evaluate(() => ({ foods: document.querySelectorAll('.mf svg').length, walls: (document.querySelector('.mz > svg path').getAttribute('d').match(/M/g) || []).length, key: document.querySelector('.mzkey').getAttribute('points').split(' ').length, ends: document.querySelectorAll('.mzend svg').length }));
  ok(mz.foods === 6 && mz.walls > 40 && mz.key > 25 && mz.ends === 2, 'mission 4: a maze with six foods, a start and an end ' + JSON.stringify(mz));
  // 115.12.26：只練單字和 I want some ___.，不提可數不可數、加不加 s、量詞
  const all = await p.evaluate(() => document.querySelector('.pages').innerText + ' ' + document.querySelector('.notes').innerText);
  const banned = all.match(/count|可數|數得出來|數不出來|加\s*s|量詞|bowl of|piece of|內鬼|真人/gi);
  ok(!banned, 'no countability wording ' + (banned || []).join(','));
  ok((all.match(/I want some/g) || []).length >= 4, 'the target sentence is on the sheet');
  ok(await p.$$eval('.th p', t => t.every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)) && await p.$$eval('.we .w,.st figcaption,.iws', t => t.every(e => parseFloat(getComputedStyle(e).fontSize) >= 19)), 'big print: instructions ≥ 12pt, words ≥ 14pt');
  ok(await p.$eval('#qr', q => !!q.querySelector('img,canvas')), 'QR code to the music video page is drawn');
  const vis = () => p.$$eval('.ans', a => a.filter(e => getComputedStyle(e).visibility === 'visible').length);
  const keyPath = () => p.$eval('.mzkey', e => getComputedStyle(e).visibility === 'visible');
  ok(await vis() === 0 && !(await keyPath()), 'answers are hidden on the student version');
  await p.check('#key');
  ok(await vis() === 4 + 10 + 5 + 3 && await keyPath(), 'answers appear with 「顯示解答」 (4 foods, 10 numbers, 5 letters, 3 ticks, the way through the maze): ' + await vis());
  ok(await p.$$eval('.sc .lines b', a => a.map(x => x.textContent).join('|')) === 'rice|eggs|cake|noodles|samosas', 'mission 1 answers follow the song');
  ok(await p.$$eval('.lb .ans', a => a.map(x => x.textContent).join('')) === 'SHARE', 'mission 3 spells SHARE');
  // every English word gets the number of its own picture
  ok(await p.evaluate(() => { const zh = {}; document.querySelectorAll('.wz li').forEach(l => { zh[l.querySelector('i').textContent] = l.querySelector('span').textContent; });
    const want = { rice: '米飯', 'ice cream': '冰淇淋', egg: '蛋', hamburger: '漢堡', cake: '蛋糕', apple: '蘋果', noodles: '麵', fish: '魚', dumplings: '水餃', chicken: '雞肉' };
    return [...document.querySelectorAll('.we li')].every(l => zh[l.querySelector('.ans').textContent] === want[l.querySelector('.w').textContent]); }), 'mission 2 answers: each word carries the number of its own meaning');
  // the answer path of the maze never crosses a wall, and the three ticked foods are the ones on it
  ok(await p.evaluate(() => { const mz = document.querySelector('.mz'), C = +getComputedStyle(mz).getPropertyValue('--mc'), R = +getComputedStyle(mz).getPropertyValue('--mr');
    const walls = new Set(); (mz.querySelector(':scope > svg path').getAttribute('d').match(/M[^M]+/g) || []).forEach(seg => { const m = /^M(\d+) (\d+)([VH])(\d+)$/.exec(seg); if (!m) return; const x = +m[1], y = +m[2], v = +m[4]; if (m[3] === 'V') walls.add('V' + x + ',' + Math.min(y, v)); else walls.add('H' + Math.min(x, v) + ',' + y); });
    const pts = mz.querySelector('.mzkey').getAttribute('points').split(' ').map(s => s.split(',').map(Number)).slice(1, -1); let okk = pts.length > 20;
    for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; if (Math.abs(ax - bx) + Math.abs(ay - by) !== 10) okk = false; if (ax !== bx) { const x = Math.max(ax, bx) - 5; if (walls.has('V' + x + ',' + (ay - 5))) okk = false; } else { const y = Math.max(ay, by) - 5; if (walls.has('H' + (ax - 5) + ',' + y)) okk = false; } }
    const on = new Set(pts.map(p => ((p[0] - 5) / 10) + ',' + ((p[1] - 5) / 10))); const foods = [...mz.querySelectorAll('.mf')].map(f => Math.round(parseFloat(f.style.left) * C / 100) + ',' + Math.round(parseFloat(f.style.top) * R / 100));
    return okk && walls.size > 40 && foods.slice(0, 3).every(f => on.has(f)) && foods.slice(3).every(f => !on.has(f)); }), 'maze: the answer path is open all the way, with three foods on it and three off it');
  ok(await p.$$eval('.mzlist li', l => l.filter(x => x.querySelector('.ans')).map(x => x.textContent.replace('✓', '').trim()).join(',')) === 'dumplings,chicken,naan', 'maze: the ticked foods are the three on the path');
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
