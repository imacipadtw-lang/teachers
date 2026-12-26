// Speed Round 扭蛋抽一位（115.12.26 深夜：抽的時候要隨機跑動跳動）
// The machine hops, the capsules inside tumble along random paths, the name tag and the seat cards jump between the
// seats of the team whose turn it is; the capsule that drops out runs around before it opens on the picked seat.
// The 10-second countdown starts only after that, the draw button cannot be pressed twice, and with motion off the
// pick is immediate. (Under automation the animation is off unless window.LBL_ROLL = true.)
const { chromium } = require('playwright');
const f = process.env.LBL_URL || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const bad = []; const ok = (c, m) => { if (!c) bad.push(m); };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1288, height: 622 } }); const p = await c.newPage(); const e = [];
  p.on('pageerror', x => e.push(x.message));
  await p.addInitScript(() => { window.LBL_ROLL = true; try { localStorage.setItem('lunchboxlab.names.v1', JSON.stringify({ 1: '測試甲', 2: '測試乙', 3: '測試丙', 4: '測試丁', 5: '測試戊', 6: '測試己' })); } catch (err) {} });
  await p.goto(f + '#speed'); await p.waitForTimeout(700);
  await p.click('#sr-draw'); await p.waitForTimeout(90);
  ok(await p.isDisabled('#sr-draw'), 'the draw button is off while the machine runs');
  ok(await p.isDisabled('#sr-ok'), 'no marking while the machine runs');
  ok(await p.$('#sr-over .gc.crank') !== null, 'the machine is on screen and hopping');
  // crank phase: name tag, seat cards and the capsules inside all move
  const tags = new Set(), cards = new Set(), balls = new Set();
  for (let i = 0; i < 9; i++) {
    const s = await p.evaluate(() => ({ t: (document.querySelector('#gc-tk') || {}).textContent, r: [...document.querySelectorAll('#sr-board .sr-seat')].findIndex(x => x.classList.contains('roll')) + 1,
      b: [...document.querySelectorAll('.gc-b')].slice(0, 3).map(g => { const r = g.getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.top); }).join(' ') }));
    tags.add(s.t); if (s.r) cards.add(s.r); balls.add(s.b); await p.waitForTimeout(110);
  }
  ok(tags.size >= 3, 'the name tag jumps between seats (' + [...tags].join('/') + ')');
  ok(cards.size >= 2 && [...cards].every(n => n % 2 === 1), 'the seat cards of the team whose turn it is light up in turn (' + [...cards].join(',') + ')');
  ok(balls.size >= 5, 'the capsules inside tumble (' + balls.size + ' different positions)');
  // the capsule that dropped out runs around
  await p.waitForSelector('#sr-over .gc.out', { timeout: 3000 }); await p.waitForTimeout(750);
  const spots = new Set(); for (let i = 0; i < 8; i++) { spots.add(await p.evaluate(() => { const r = document.querySelector('.gc-cap').getBoundingClientRect(); return Math.round((r.left + r.width / 2) / 20) + ',' + Math.round((r.top + r.height / 2) / 20); })); await p.waitForTimeout(110); }
  ok(spots.size >= 4, 'the capsule runs around before it opens (' + spots.size + ' places)');
  ok(await p.evaluate(() => { const o = document.querySelector('#sr-over').getBoundingClientRect(), r = document.querySelector('.gc').getBoundingClientRect(); return r.top >= o.top - 2 && r.bottom <= o.bottom + 2; }), 'the machine fits inside the stage');
  await p.waitForSelector('#sr-over .gc.open', { timeout: 4000 }); await p.waitForTimeout(500);
  const who = await p.textContent('.gc-who b');
  await p.waitForFunction(() => !document.querySelector('#sr-ok').disabled, null, { timeout: 8000 });
  ok((await p.textContent('#sr-seat')).trim() === who.trim() && /^[135] 號/.test(who), 'the capsule opens on the picked seat, and the badge shows the same (' + who + ')');
  ok((await p.textContent('#sr-frame')).includes('I want some'), 'the sentence frame shows after the capsule opens');
  ok(await p.$$eval('#sr-board .sr-seat.roll', x => x.length) === 0, 'no seat card stays highlighted');
  ok(await p.$eval('#sr-over', o => o.hidden), 'the machine is gone');
  ok(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), 'still one screen');
  await c.close();
  const c2 = await b.newContext({ viewport: { width: 1288, height: 622 }, reducedMotion: 'reduce' }); const q = await c2.newPage();
  await q.addInitScript(() => { window.LBL_ROLL = true; });
  await q.goto(f + '#speed'); await q.waitForTimeout(500); await q.click('#sr-draw'); await q.waitForTimeout(150);
  ok(!(await q.isDisabled('#sr-ok')), 'with motion off the pick is immediate');
  ok(!e.length, 'no page errors ' + e.join(' | '));
  await b.close();
  if (bad.length) { console.log('FAIL\n' + bad.join('\n')); process.exit(1); } console.log('roll ok');
})();
