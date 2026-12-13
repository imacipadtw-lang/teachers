// The home page stage ("the party table"): turning the table, opening stations, lamps, the 40-minute strip.
// Lamps follow the lesson record (lunchboxlab.v1 → lamps); a station inside the app lights its lamp when it is opened,
// a station that opens in another tab (Wordwall, 錄音站) lights when its link is used.
const { chromium } = require('playwright');
(async () => {
  const f = (process.env.LBL_URL || 'file:///home/user/lunch-box-lab.html');
  const b = await chromium.launch();
  let bad = 0; const errs = [];
  const check = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
  const mk = async (opt) => { const c = await b.newContext(Object.assign({ viewport: { width: 1366, height: 768 } }, opt || {})); const p = await c.newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push('console: ' + m.text()); });
    await p.addInitScript(() => { window.__opened = []; window.open = u => { window.__opened.push(String(u)); return null; }; });
    return p; };
  const front = p => p.evaluate(() => { const x = document.querySelector('.fi.front'); return x ? x.dataset.k : null; });
  const lit = p => p.evaluate(() => [...document.querySelectorAll('.fi.lit')].map(e => e.dataset.k).join(','));
  const mid = (p, sel) => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);

  // 1) the stage, with motion
  let p = await mk();
  await p.goto(f + '#home'); await p.waitForTimeout(2800);
  check(await front(p) === 'spin', 'starts on Spin: ' + await front(p));
  check(await p.$eval('#fc-name', e => e.textContent) === 'Spin' && /20:45-22:00/.test(await p.$eval('#fc-time', e => e.textContent)), 'card shows Spin and its time');
  check(await p.$$eval('.fi', e => e.length) === 6 && await p.$$eval('.fi .fi-ch svg', e => e.length) === 6, 'six stations, each with its character');
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1300); check(await front(p) === 'wordwall', 'right arrow: ' + await front(p));
  await p.keyboard.press('5'); await p.waitForTimeout(1600); check(await front(p) === 'record', 'key 5: ' + await front(p));
  const box = await p.locator('#fest-scene').boundingBox(); const cx = box.x + box.width / 2, cy = box.y + box.height * 0.8;
  await p.mouse.move(cx, cy); await p.mouse.down(); for (let i = 1; i <= 12; i++) { await p.mouse.move(cx + i * 22, cy); await p.waitForTimeout(16); } await p.mouse.up(); await p.waitForTimeout(2800);
  check(await front(p) !== 'record', 'a drag turns the table');
  const tr = await p.$eval('#fest-top', e => e.style.transform); check(parseFloat(tr.match(/rotate\((-?[\d.]+)/)[1]) % 60 === 0, 'the table comes to rest on a station: ' + tr);
  const side = await p.evaluate(() => { const x = [...document.querySelectorAll('.fi:not(.front)')].sort((a, c) => c.style.zIndex - a.style.zIndex)[0]; const r = x.querySelector('.fi-ch').getBoundingClientRect(); return { k: x.dataset.k, x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await p.mouse.click(side.x, side.y); await p.waitForTimeout(1500); check(await front(p) === side.k, 'a tap on a side character brings it forward: ' + side.k + ' / ' + await front(p));
  await p.keyboard.press('3'); await p.waitForTimeout(1600);
  let m = await mid(p, '.fi.front .fi-ch'); await p.mouse.click(m.x, m.y); await p.waitForTimeout(700);
  check(await p.evaluate(() => location.hash) === '#impostor', 'a tap on the front character opens its station');
  await p.goto(f + '#home'); await p.waitForTimeout(1900);
  check(await lit(p) === 'impostor', 'back home its lamp is lit: ' + await lit(p));
  check(await front(p) === 'spin', 'the table shows the first station still dark');
  await p.keyboard.press('2'); await p.waitForTimeout(1500);
  m = await mid(p, '.fi.front .fi-ch'); await p.mouse.click(m.x, m.y); await p.waitForTimeout(1000);
  const opened = await p.evaluate(() => window.__opened); check(opened.length === 1 && /^https:\/\/wordwall\.net\//.test(opened[0]), 'Wordwall opens in a new tab: ' + JSON.stringify(opened));
  check(/wordwall/.test(await lit(p)), 'and its lamp is lit');
  check(await p.$eval('#fest-go', a => a.getAttribute('target') === '_blank' && /wordwall\.net/.test(a.href)), 'the card link of an outside station opens a new tab');
  for (const k of ['spin', 'party', 'record', 'speed']) { await p.click(`.lampb[data-k=${k}]`); await p.waitForTimeout(350); }
  await p.waitForTimeout(700);
  check(await p.$eval('.fest', e => e.classList.contains('party')) && /六盞燈都亮了/.test(await p.$eval('#fest-count', e => e.textContent)), 'six lamps: the party starts');
  check(await p.$$eval('.fest-fx i', e => e.length) > 0, 'fireworks are drawn');
  check(await p.$$eval('.gl-bulb.lit', e => e.length) === 12 && await p.$$eval('.tp-petal.lit', e => e.length) === 6, 'string lights and table petals follow the lamps');
  await p.waitForTimeout(5200); check(await p.$$eval('.fest-fx i', e => e.length) === 0, 'fireworks clean up after themselves');
  check(await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('lunchboxlab.v1')); return s.lamps && Object.keys(s.lamps.on).length; }) === 6, 'lamps are kept with the lesson record');
  await p.click('#fest-reset'); await p.waitForTimeout(300); check(await lit(p) === '', 'all lamps can be put out');
  await p.click('.tl-seg[data-i="5"]'); await p.waitForTimeout(1600); check(await front(p) === 'speed', 'a strip segment turns the table');
  await p.click('#fest-prev'); await p.waitForTimeout(1300); check(await front(p) === 'record' && /^(\.\.\/|https:\/\/imacipadtw-lang\.github\.io\/teachers\/)diwali-party\/record\.html$/.test(await p.$eval('#fest-go', a => a.getAttribute('href'))), 'the card follows the table');
  // a new lesson starts dark again (Spin itself stays lit: the class is on it)
  await p.click('.lampb[data-k=party]'); await p.goto(f + '#spin'); await p.click('#sp-new'); await p.click('#sp-new'); await p.waitForTimeout(300);
  await p.goto(f + '#home'); await p.waitForTimeout(1500); check(await lit(p) === 'spin', '新的一節課 clears the lamps: ' + await lit(p));
  // yesterday's lamps do not carry over
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('lunchboxlab.v1')); s.lamps = { d: '2020-1-1', on: { spin: 1, party: 1, speed: 1 }, fresh: [] }; localStorage.setItem('lunchboxlab.v1', JSON.stringify(s)); });
  await p.reload(); await p.waitForTimeout(1500); check(await lit(p) === '', 'lamps from another day are not shown: ' + await lit(p));
  // the lesson clock on the strip
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('lunchboxlab.v1')); s.timer = { idx: 4, left: 200, running: true, endAt: Date.now() + 200000 }; localStorage.setItem('lunchboxlab.v1', JSON.stringify(s)); });
  await p.reload(); await p.waitForTimeout(1500);
  const ph = await p.evaluate(() => { const e = document.getElementById('tl-ph'), s = document.querySelector('.tl-strip').getBoundingClientRect(), seg = document.querySelector('.tl-seg[data-i="3"]').getBoundingClientRect(), r = e.getBoundingClientRect(); return { hidden: e.hidden, in: r.left >= seg.left - 2 && r.right <= seg.right + 2, now: [...document.querySelectorAll('.road .now')].map(x => x.dataset.st).join(',') }; });
  check(!ph.hidden && ph.in && ph.now === 'party', 'with the timer in 組內共學 the strip marks Party Menu: ' + JSON.stringify(ph));
  await p.context().close();

  // 2) no motion wanted: everything still works, nothing moves
  p = await mk({ reducedMotion: 'reduce' });
  await p.goto(f + '#home'); await p.waitForTimeout(700);
  check(await p.$eval('.fest', e => e.classList.contains('still')), 'reduced motion: the stage holds still');
  check(await front(p) === 'spin', 'reduced motion: starts on Spin at once');
  await p.keyboard.press('4'); await p.waitForTimeout(120); check(await front(p) === 'party', 'reduced motion: the table jumps to the station');
  await p.click('.lampb[data-k=spin]'); await p.waitForTimeout(200); check(await p.$$eval('.fest-fx i', e => e.length) === 0, 'reduced motion: no sparks');
  check(await p.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.fest')).length) === 0, 'reduced motion: no running animation in the stage');
  await p.context().close();

  // 3) phone and tablet: fits, nothing wider than the screen
  for (const [w, h] of [[390, 844], [820, 1180], [1024, 768]]) {
    p = await mk({ viewport: { width: w, height: h }, hasTouch: true });
    await p.goto(f + '#home'); await p.waitForTimeout(2600);
    const g = await p.evaluate(() => { const s = document.getElementById('fest-scene').getBoundingClientRect(), fr = document.querySelector('.fi.front .fi-in').getBoundingClientRect(), root = document.querySelector('.fest').getBoundingClientRect();
      return { sw: document.documentElement.scrollWidth, iw: innerWidth, inScene: fr.left >= root.left && fr.right <= root.right, sceneH: Math.round(s.height), items: [...document.querySelectorAll('.fi-in')].every(e => { const r = e.getBoundingClientRect(); return r.left > root.left - 1 && r.right < root.right + 1; }) }; });
    check(g.sw <= g.iw && g.inScene && g.items && g.sceneH >= 280, `layout at ${w}: ` + JSON.stringify(g));
    await p.context().close();
  }
  console.log(bad ? 'HOME FAILED' : 'home ok', 'ERR', errs);
  await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
