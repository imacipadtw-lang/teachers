// One screen.  On a landscape screen the home page and every game must show whole inside the window, in every state of the game:
// nothing below the bottom edge, nothing off to the side, and not shrunk so far that it is hard to read.
// (The teacher asked for this on 115.12.13: scrolling and zooming in the middle of a lesson is what went wrong.)
// Sizes: a classroom laptop, the same laptop inside the lesson slides (no menu bar), two iPads lying down, a projector.
// A phone held upright keeps the ordinary scrolling page; there the only rule is no sideways scrolling.
const { chromium } = require('playwright');
const base = (process.env.LBL_URL || 'file://' + require('path').resolve(__dirname, '..', 'index.html'));
const SIZES = [[1288, 622, false], [1288, 558, true], [1180, 740, false], [1024, 690, false], [1920, 940, false]];
const MIN_SCALE = 0.72;
async function walk(b, W, H, embedded) {
  const ctx = await b.newContext({ viewport: { width: W, height: H } }); const p = await ctx.newPage();
  const errs = [], rows = []; let bad = 0; p.on('pageerror', e => errs.push(e.message));
  const tag = `${W}x${H}${embedded ? ' in slides' : ''}`;
  const snap = async (view, state, extra) => {
    await p.waitForTimeout(350);
    const m = await p.evaluate(() => {
      const v = document.querySelector('#app .view'), app = document.getElementById('app'); let low = 0;
      v.querySelectorAll('*').forEach(e => { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || c.position === 'fixed') return; const q = e.getBoundingClientRect();
        if (q.width && q.height && q.bottom > low && !e.closest('.fest-bg,.fest-fx,.tt-bg,.tt-fx,.pk-bg,.pk-fx,.pk-stage,.sronly,.fc-live,.tl-sr,[hidden]')) low = q.bottom; });
      const st = document.querySelector('#pk-stage'); if (st) low = Math.max(low, st.getBoundingClientRect().bottom);
      return { s: +(app.dataset.scale || 1), fit: document.body.classList.contains('fit'), over: document.body.classList.contains('fit-over'), bottom: Math.round(low), ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth, sh: document.documentElement.scrollHeight };
    });
    const why = [];
    if (!m.fit) why.push('not in one-screen mode'); if (m.over) why.push('too tall even when shrunk');
    if (m.bottom > m.ih + 1 || m.sh > m.ih + 1) why.push(`cut off at the bottom (${Math.max(m.bottom, m.sh)} > ${m.ih})`);
    if (m.sw > m.iw + 1) why.push('runs off the side'); if (m.s < MIN_SCALE) why.push(`shrunk to ${m.s.toFixed(2)}`);
    if (extra) { const x = await extra(); if (x) why.push(x); }
    if (why.length) { bad++; rows.push(`FAIL ${tag} ${view} ${state}: ${why.join('; ')}`); }
  };
  const go = async v => { await p.goto(base + '#' + v); await p.waitForTimeout(500); if (embedded) await p.evaluate(() => { document.body.classList.add('embedded'); window.LBLFit && LBLFit.now(); }); };
  // home: the stage, then each drawer
  await go('home'); await p.waitForTimeout(500); await snap('home', 'stage');
  for (const k of ['road', 'more']) { await p.click(`#home-tabs [data-sheet="${k}"]`); await snap('home', 'drawer ' + k, async () => p.$eval(`.hsheet[data-sheet="${k}"]`, e => e.scrollHeight > e.clientHeight + 2 ? `the drawer itself scrolls (${e.scrollHeight} > ${e.clientHeight})` : ''));
    await p.keyboard.press('Escape'); await p.waitForTimeout(100); if (await p.$eval('#app .view', v => !!v.dataset.sheet)) { bad++; rows.push(`FAIL ${tag} home: Escape did not close the drawer`); } }
  // Spin
  await go('spin'); await snap('spin', 'start');
  for (let i = 0; i < 3; i++) { await p.click('#sp-go'); await p.waitForTimeout(4700); if (i === 0) await snap('spin', 'a word came up'); await p.keyboard.press(String(1 + i)); await p.waitForTimeout(200); }
  await snap('spin', 'three boxes filled');
  // Impostor
  await go('impostor'); await snap('impostor', 'question'); await p.click('.tok >> nth=3'); await snap('impostor', 'explanation');
  for (let i = 0; i < 7; i++) { await p.click('#i-next'); await p.waitForTimeout(150); await p.click('#i-none'); await p.waitForTimeout(150); }
  await p.click('#i-next'); await snap('impostor', 'result');
  // Party Menu
  await p.goto(base + '#home'); await p.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('lunchboxlab.v1') || '{}'); delete s.party; localStorage.setItem('lunchboxlab.v1', JSON.stringify(s)); } catch (e) {} });
  await go('party'); await snap('party', 'choosing');
  for (const en of ['egg', 'hamburger', 'apple']) { await p.click(`.pm-food:has(.lbl:text-is("${en}"))`); await p.waitForTimeout(120); }
  // three foods and none from India: a small window says so; it must sit whole inside the screen, and closing it leaves the page as it was
  { await p.waitForTimeout(350); const pop = await p.evaluate(() => { const c = document.querySelector('#popup .pp-card'); if (!c) return null; const r = c.getBoundingClientRect(); return { t: c.querySelector('.pp-t').textContent, top: r.top, bottom: r.bottom, left: r.left, right: r.right, ih: innerHeight, iw: innerWidth }; });
    if (!pop || pop.t !== '請至少選一種印度食物') { bad++; rows.push(`FAIL ${tag} party: no reminder window after three foods with none from India`); }
    else if (pop.top < 0 || pop.bottom > pop.ih || pop.left < 0 || pop.right > pop.iw) { bad++; rows.push(`FAIL ${tag} party: the reminder window is cut off`); }
    await p.click('#pp-ok'); await p.waitForTimeout(150); if (await p.$('#popup')) { bad++; rows.push(`FAIL ${tag} party: the reminder window did not close`); } }
  await snap('party', 'three chosen, none from India');
  // the big QR code for iPads (the button is in the bar, which the slides hide)
  if (!embedded) { await p.click('#qrchip'); await p.waitForTimeout(300); const q = await p.evaluate(() => { const c = document.querySelector('#popup .pp-card'); if (!c) return null; const r = c.getBoundingClientRect(), g = c.querySelector('.qr-big').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, ih: innerHeight, iw: innerWidth, side: g.width, sc: c.scrollHeight - c.clientHeight }; });
    if (!q) { bad++; rows.push(`FAIL ${tag} party: the QR window did not open`); }
    else if (q.top < 0 || q.bottom > q.ih || q.left < 0 || q.right > q.iw || q.sc > 2) { bad++; rows.push(`FAIL ${tag} party: the QR window is cut off or scrolls`); }
    else if (q.side < Math.min(q.ih, q.iw) * 0.42) { bad++; rows.push(`FAIL ${tag} party: the big QR code is small (${Math.round(q.side)}px)`); }
    await p.keyboard.press('Escape'); await p.waitForTimeout(120); }
  await p.click('.pm-food:has(.lbl:text-is("apple"))'); await p.click('.pm-food:has(.lbl:text-is("curry"))'); await p.waitForTimeout(150); await snap('party', 'ready');
  await p.click('#pm-next'); await snap('party', 'which sentence');
  for (let k = 0; k < 3; k++) { await (await p.$$('[data-o]'))[0].click(); await p.waitForTimeout(200);
    if (!(await p.$('#pm-go'))) { if (k === 0) await snap('party', 'hint after a miss'); await (await p.$$('[data-o]:not([disabled])'))[0].click(); await p.waitForTimeout(200); }
    if (k === 0) await snap('party', 'right sentence'); await p.click('#pm-go'); await p.waitForTimeout(250); }
  await p.waitForTimeout(600); await snap('party', 'finished menu');
  // Speed Round
  await go('speed'); await snap('speed', 'start'); await p.click('#sr-draw'); await snap('speed', 'a seat is drawn'); await p.click('#sr-ok'); await snap('speed', 'marked');
  // Catch
  await go('catch'); await snap('catch', 'start'); await p.click('#c-start'); await p.waitForTimeout(1700); await snap('catch', 'playing'); await p.click('.opt >> nth=0', { force: true }); await snap('catch', 'answered');
  // Pack the Box
  await go('pack'); await snap('pack', 'start'); await p.click('#pk-start'); await p.waitForTimeout(1900); await snap('pack', 'playing');
  for (let r = 0; r < 6; r++) { for (let k = 0; k < 4; k++) { const d = await p.$$eval('.shelf .opt', x => x.map(y => y.disabled)); if (d.every(y => y)) break; await p.click('.shelf .opt >> nth=' + k, { force: true }); await p.waitForTimeout(130); }
    if (r === 0) { await p.waitForTimeout(1100); await snap('pack', 'one food in the box'); await p.waitForTimeout(900); } else await p.waitForTimeout(2400); }
  await p.waitForTimeout(600); await snap('pack', 'finished box');
  // Build It
  await go('build'); await snap('build', 'question'); for (let i = 0; i < 3; i++) { await p.click('[data-in] >> nth=0'); await p.waitForTimeout(80); } await snap('build', 'cards placed'); await p.click('#b-check'); await snap('build', 'explanation');
  // Check
  await go('check'); await snap('check', 'count it?'); await p.click('[data-a] >> nth=0'); await snap('check', 'explanation');
  for (let i = 0; i < 2; i++) { await p.click('#k-next'); await p.waitForTimeout(100); await p.click('[data-a] >> nth=0'); } await p.click('#k-next'); await p.waitForTimeout(150);
  await snap('check', 'choose a sentence'); await p.click('[data-o] >> nth=0'); await snap('check', 'explanation 2');
  await ctx.close(); return { tag, rows, bad, errs };
}
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [];
  const res = await Promise.all(SIZES.map(([w, h, e]) => walk(b, w, h, e).catch(err => ({ tag: `${w}x${h}`, rows: ['FAIL ' + w + 'x' + h + ' the walk stopped: ' + String(err).split('\n')[0]], bad: 1, errs: [] }))));
  res.forEach(r => { bad += r.bad; errs.push(...r.errs); r.rows.forEach(x => console.log(x)); console.log(r.bad ? `   ${r.tag}: ${r.bad} problem(s)` : `   ${r.tag}: every screen and state shows whole`); });
  // a phone held upright: the ordinary scrolling page, with every section there and nothing off the side
  { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
    for (const v of ['home', 'spin', 'party', 'speed', 'pack', 'impostor']) { await p.goto(base + '#' + v); await p.waitForTimeout(400);
      const m = await p.evaluate(() => ({ fit: document.body.classList.contains('fit'), side: document.documentElement.scrollWidth - innerWidth }));
      if (m.fit || m.side > 0) { bad++; console.log(`FAIL phone ${v}: ${m.fit ? 'one-screen mode should be off' : 'runs off the side by ' + m.side}`); } }
    await p.goto(base + '#home'); await p.waitForTimeout(400);
    const h = await p.evaluate(() => ({ tabs: getComputedStyle(document.getElementById('home-tabs')).display, road: !!document.querySelector('.road a[data-st]') && document.querySelector('.road a[data-st]').getBoundingClientRect().height > 0, rack: document.querySelector('.rack .cell').getBoundingClientRect().height > 0 }));
    if (h.tabs !== 'none' || !h.road || !h.rack) { bad++; console.log('FAIL phone home: the timetable and the lower sections should simply be on the page ' + JSON.stringify(h)); }
    await p.close(); }
  console.log(bad ? 'FIT CHECKS FAILED' : 'fit checks ok', 'ERR', errs.slice(0, 5)); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
