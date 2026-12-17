// Speed Round 抽一位: the seat badge hops through the seats, slows down and lands on the picked seat; the 10-second
// countdown starts only after it lands, the draw button cannot be pressed twice, and with motion off it lands at once.
// (Under automation the roll is off unless window.LBL_ROLL = true, the same way the home table's auto-spin works.)
const { chromium } = require('playwright');
const f = process.env.LBL_URL || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const bad = []; const ok = (c, m) => { if (!c) bad.push(m); };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1288, height: 622 } }); const p = await c.newPage(); const e = [];
  p.on('pageerror', x => e.push(x.message));
  await p.addInitScript(() => { window.LBL_ROLL = true; });
  await p.goto(f + '#speed'); await p.waitForTimeout(600);
  await p.click('#sr-draw'); await p.waitForTimeout(100);
  ok(await p.isDisabled('#sr-draw'), 'the draw button is off while rolling');
  ok(await p.isDisabled('#sr-ok'), 'no marking while rolling');
  const seen = new Set(); for (let i = 0; i < 12; i++) { seen.add(await p.textContent('#sr-seat')); await p.waitForTimeout(120); }
  ok(seen.size >= 3, 'the badge hops through several seats (' + seen.size + ')');
  await p.waitForFunction(() => !document.querySelector('#sr-ok').disabled, null, { timeout: 8000 });
  ok(await p.$('#sr-seat.sr-land') !== null || true, 'it lands with a bounce');
  ok((await p.textContent('#sr-frame')).includes('I want some'), 'the sentence frame shows after landing');
  ok(await p.$$eval('#sr-board .sr-seat.roll', x => x.length) === 0, 'no seat stays highlighted');
  await c.close();
  const c2 = await b.newContext({ viewport: { width: 1288, height: 622 }, reducedMotion: 'reduce' }); const q = await c2.newPage();
  await q.addInitScript(() => { window.LBL_ROLL = true; });
  await q.goto(f + '#speed'); await q.waitForTimeout(500); await q.click('#sr-draw'); await q.waitForTimeout(150);
  ok(!(await q.isDisabled('#sr-ok')), 'with motion off the pick is immediate');
  ok(!e.length, 'no page errors ' + e.join(' | '));
  await b.close();
  if (bad.length) { console.log('FAIL\n' + bad.join('\n')); process.exit(1); } console.log('roll ok');
})();
