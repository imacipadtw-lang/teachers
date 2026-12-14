// The QR code for iPads on every page, the Party Menu reminder window, and the measure-word line in the counting scene.
//  - every page has the code in the bar; a game page's code opens that page on the site, the other pages' code opens the pupils' entry page
//  - the codes are read back with a QR reader (jsQR), so what a camera would get is what we check
//  - seat names stored on this device travel inside the entry-page link (made-up names here)
//  - Party Menu: three foods with none from India opens a window that says 請至少選一種印度食物; with one from India it does not
//  - a thing you cannot count shows its measure word after an answer (a bowl of rice 一碗飯)
const { chromium } = require('playwright');
const path = require('path');
const base = process.env.LBL_URL || 'file://' + path.resolve(__dirname, '..', 'index.html');
const JSQR = path.resolve(__dirname, '..', '..', 'animal-spelling', 'vendor', 'jsQR.js');
const SITE = 'https://imacipadtw-lang.github.io/teachers/';
let bad = 0; const check = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 1288, height: 622 } }); p.on('pageerror', e => errs.push(e.message));
  const read = async sel => p.evaluate(async sel => {
    const svg = document.querySelector(sel + ' svg'); if (!svg) return null;
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" '));
    await im.decode(); const c = document.createElement('canvas'); c.width = c.height = 480; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 480, 480); x.drawImage(im, 0, 0, 480, 480);
    const d = x.getImageData(0, 0, 480, 480), r = window.jsQR(d.data, 480, 480); return r ? r.data : null; }, sel);
  await p.goto(base + '#home'); await p.waitForTimeout(600); await p.addScriptTag({ path: JSQR });
  const views = await p.$$eval('#nav a', as => as.map(a => a.getAttribute('href').slice(1)));
  check(views.length >= 12, 'views ' + views.length);
  const GAME = ['spin', 'impostor', 'party', 'speed', 'catch', 'pack', 'build', 'check', 'card'];
  for (const v of views) {
    await p.evaluate(v => { location.hash = v; }, v); await p.waitForTimeout(250);
    const vis = await p.$eval('#qrchip', e => { const r = e.querySelector('.qr-card').getBoundingClientRect(); return !e.hidden && r.width >= 40 && r.right <= innerWidth && r.top >= 0; });
    check(vis, v + ': the QR code is in the bar');
    const got = await read('#qr-mini'), want = GAME.includes(v) ? SITE + 'lunch-box-lab/?p=' + v + '#' + v : SITE + 'diwali-party/kids.html';
    check(got === want, `${v}: the code reads ${got}, wanted ${want}`);
  }
  // the big one
  await p.evaluate(() => { location.hash = 'party'; }); await p.waitForTimeout(250); await p.click('#qrchip'); await p.waitForTimeout(250);
  check(await read('#popup .qr-big') === SITE + 'lunch-box-lab/?p=party#party', 'the big code reads the same address');
  check(/Party Menu/.test(await p.$eval('#popup .pp-s', e => e.textContent)), 'the window says which page opens');
  await p.keyboard.press('Escape'); await p.waitForTimeout(120); check(await p.$('#popup') === null, 'Escape closes the QR window');
  // names (made up) and a Wordwall link of the teacher's own ride along to the entry page
  await p.evaluate(() => { localStorage.setItem('lunchboxlab.names.v1', JSON.stringify({ 1: '王小明', 2: '林美', 4: '陳大文' })); localStorage.setItem('dp.links', JSON.stringify({ wordwall: 'https://wordwall.net/play/1/2/3' })); });
  await p.goto(base + '#home'); await p.reload(); await p.waitForTimeout(600); await p.addScriptTag({ path: JSQR });
  const link = await read('#qr-mini');
  check(!!link && link.startsWith(SITE + 'diwali-party/kids.html#'), 'home: the code opens the entry page (' + link + ')');
  const q = {}; ((link || '').split('#')[1] || '').split('&').forEach(kv => { const i = kv.indexOf('='); q[kv.slice(0, i)] = kv.slice(i + 1); });
  check(decodeURIComponent(q.w || '') === 'https://wordwall.net/play/1/2/3', 'the Wordwall link is in the code');
  const names = q.n ? Buffer.from(q.n.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8') : '';
  check(names === '王小明,林美,,陳大文,,', 'the seat names are in the code: ' + names);
  await p.evaluate(() => { localStorage.removeItem('lunchboxlab.names.v1'); localStorage.removeItem('dp.links'); });

  // Party Menu: the reminder window
  await p.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('lunchboxlab.v1') || '{}'); delete s.party; localStorage.setItem('lunchboxlab.v1', JSON.stringify(s)); } catch (e) {} });
  await p.goto(base + '#home'); await p.goto(base + '#party'); await p.waitForTimeout(400);
  const pick = async en => { await p.click(`.pm-food:has(.lbl:text-is("${en}"))`); await p.waitForTimeout(160); };
  await pick('egg'); await pick('apple'); check(await p.$('#popup') === null, 'two foods: no window yet');
  await pick('hamburger'); await p.waitForTimeout(250);
  check(await p.$eval('#popup .pp-t', e => e.textContent).catch(() => '') === '請至少選一種印度食物', 'three foods, none from India: the window says 請至少選一種印度食物');
  check(await p.$eval('#popup .pp-card', e => e.getAttribute('role')) === 'alertdialog', 'it is an alert dialog');
  check((await p.$$eval('#popup .pp-foods>span', x => x.map(e => e.textContent.replace('INDIA', '').trim()))).join() === 'naan,curry,samosa', 'it shows the three foods from India');
  check(await p.evaluate(() => document.activeElement && document.activeElement.id) === 'pp-ok', 'the 好 button has the focus');
  await p.keyboard.press('Enter'); await p.waitForTimeout(150); check(await p.$('#popup') === null, 'Enter closes it');
  check(await p.$eval('#pm-next', e => e.disabled), 'the next button stays off');
  await pick('cake'); await p.waitForTimeout(200); check(await p.$('#popup') !== null, 'a fourth food with none from India: the window again'); await p.click('#pp-ok');
  await pick('hamburger'); await pick('curry'); await p.waitForTimeout(250);
  check(await p.$('#popup') === null && !(await p.$eval('#pm-next', e => e.disabled)), 'with a food from India: no window, and the next button is on');

  // the measure word after an answer
  await p.goto(base + '#home'); await p.goto(base + '#check'); await p.waitForTimeout(400);
  let seen = 0, mw = '';
  for (let k = 0; k < 6; k++) { await p.click('.k-opts button >> nth=0'); await p.waitForTimeout(250);
    const r = await p.evaluate(() => { const no = document.querySelector('#k-fb .cx-no'), m = document.querySelector('#k-fb .cx-mw'); return { no: !!no, yes: !!document.querySelector('#k-fb .cx-yes'), mw: m ? m.textContent : '' }; });
    if (r.no) { seen++; mw = r.mw; check(/^要數，就加量詞：a (bowl|cup|piece) of [a-z]+ 一[碗杯塊片]/.test(r.mw), 'a thing you cannot count shows its measure word: ' + r.mw); }
    if (r.yes) check(r.mw === '', 'a thing you can count shows no measure word');
    await p.click('#k-next'); await p.waitForTimeout(200); }
  check(seen > 0, 'at least one question about a thing you cannot count');
  console.log(bad ? 'QRPOP FAILED' : 'qrpop ok', mw, 'ERR', errs.slice(0, 5)); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
