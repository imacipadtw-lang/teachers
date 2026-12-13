// Speed Round, the festival night stage (speed3d.js): the lamps follow the turns, a right answer sends a rocket up,
// the last lamp sets off the finale once, an absent seat is left out, and with motion off nothing flies.
const { chromium } = require('playwright');
const f = process.env.LBL_URL || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const bad = []; const ok = (c, m) => { if (!c) bad.push(m); };
async function open(b, o, init) {
  const c = await b.newContext(Object.assign({ viewport: { width: 1288, height: 622 } }, o || {})); const p = await c.newPage(); const e = [];
  p.on('pageerror', x => e.push(x.message)); p.on('console', m => { if (m.type() === 'error') e.push(m.text()); });
  if (init) await p.addInitScript(init);
  await p.goto(f + '#speed'); await p.waitForTimeout(500); return { p, e, c };
}
const seatNo = async p => +(await p.textContent('#sr-seat')).trim().match(/^(\d)/)[1];
(async () => {
  const b = await chromium.launch();
  { // the ordinary round
    const { p, e, c } = await open(b);
    ok(await p.$('.speedstage.s3d'), 'the stage is dressed');
    ok(await p.$$eval('.s3-lamp', x => x.length) === 6 && await p.$$eval('.s3-lamp.on', x => x.length) === 0, 'six lamps, none lit at the start');
    ok(await p.$('.s3-plate > #sr-pic'), 'the picture stands on the tray');
    await p.keyboard.press('Space'); await p.waitForTimeout(250);
    const s1 = await seatNo(p);
    ok(await p.$$eval('.s3-lamp.now', x => x.map(l => +l.dataset.n).join()) === String(s1), 'the lamp of the seat that was drawn is the one that moves');
    ok(!(await p.$('.s3-sparkarm.idle')), 'the spark runs while the clock runs');
    await p.keyboard.press('1'); await p.waitForTimeout(200);
    ok(await p.$(`.s3-lamp.on[data-n="${s1}"]`), 'a turn lights that lamp');
    ok(await p.$$eval('.s3-p', x => x.length) > 0, 'a right answer sends a rocket up');
    ok(await p.$$eval('.s3-lamp.now', x => x.length) === 0 && await p.$('.s3-sparkarm.idle'), 'after the mark the lamp and the spark rest');
    for (let i = 0; i < 4; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(150); await p.keyboard.press(i % 2 ? '1' : '2'); await p.waitForTimeout(150); }
    ok(await p.$$eval('.s3-lamp.on', x => x.length) === 5 && !(await p.$('.s3-ribbon')), 'five lamps lit, no finale yet');
    await p.keyboard.press('Space'); await p.waitForTimeout(150); await p.keyboard.press('2'); await p.waitForTimeout(1000);
    ok(await p.$$eval('.s3-lamp.on', x => x.length) === 6, 'all six lamps lit');
    ok((await p.$$eval('.s3-ribbon', x => x.map(r => r.textContent).join('|'))) === '每個人都開口了！', 'the finale, once, when the last pupil has spoken (right or not)');
    const box = await p.evaluate(() => { const r = document.querySelector('.s3-ribbon').getBoundingClientRect(), s = document.querySelector('.speedstage').getBoundingClientRect(); return r.left >= s.left && r.right <= s.right && r.top >= s.top; });
    ok(box, 'the ribbon is inside the stage');
    await p.waitForTimeout(3600); ok(!(await p.$('.s3-ribbon')), 'the ribbon goes away');
    await p.keyboard.press('Space'); await p.waitForTimeout(150); await p.keyboard.press('1'); await p.waitForTimeout(1100);
    ok(!(await p.$('.s3-ribbon')), 'no second finale');
    await p.waitForTimeout(1800); ok(await p.$$eval('.s3-p', x => x.length) === 0, 'the sparks clear themselves away');
    await p.setViewportSize({ width: 390, height: 844 }); await p.goto(f + '#home'); await p.goto(f + '#speed'); await p.waitForTimeout(300);
    await p.click('#sr-draw'); await p.waitForTimeout(900);
    ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'a phone does not scroll sideways');
    ok(e.length === 0, 'no script error: ' + e.join(' / ')); await c.close();
  }
  { // seat 6 is away: five lamps are enough
    const { p, e, c } = await open(b, null, () => { try { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem('lunchboxlab.v1', JSON.stringify({ absent: [6] })); } } catch (x) {} });
    ok(await p.$('.s3-lamp.off[data-n="6"]'), 'the lamp of an absent seat is dimmed');
    for (let i = 0; i < 5; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(150); await p.keyboard.press('1'); await p.waitForTimeout(150); }
    await p.waitForTimeout(900); ok(await p.$('.s3-ribbon') && !(await p.$('.s3-lamp.on[data-n="6"]')), 'the finale comes when everyone who is present has spoken');
    ok(e.length === 0, 'no script error (absent): ' + e.join(' / ')); await c.close();
  }
  { // motion off: the lamps still tell the story, nothing flies
    const { p, e, c } = await open(b, { reducedMotion: 'reduce' });
    ok(await p.$('.speedstage.s3-still'), 'with motion off the stage stands still');
    await p.keyboard.press('Space'); await p.waitForTimeout(150); const s = await seatNo(p); await p.keyboard.press('1'); await p.waitForTimeout(300);
    ok(await p.$(`.s3-lamp.on[data-n="${s}"]`) && await p.$$eval('.s3-p', x => x.length) === 0, 'motion off: the lamp is lit and no rocket flies');
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.s3-disc svg')).animationName) === 'none', 'motion off: the tray does not turn');
    ok(e.length === 0, 'no script error (still): ' + e.join(' / ')); await c.close();
  }
  await b.close();
  if (bad.length) { bad.forEach(m => console.log('FAIL ' + m)); process.exit(1); }
  console.log('speed3d ok');
})();
