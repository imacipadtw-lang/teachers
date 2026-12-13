// Pack the Box on its stage: a turntable that turns and a lunch box in 3D.
// A tap picks a food; a drag turns the table (even when the finger starts on a food) and never picks;
// a flick keeps turning and comes to rest on a place; the box can be dragged round; two misses bring the right food to the front;
// the finished box gets its lid; it all still works with reduced motion and on a phone.
const { chromium } = require('playwright');
const f = (process.env.LBL_URL || 'file://' + require('path').resolve(__dirname, '..', 'index.html'));
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [];
  const check = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
  const open = async (opt, w, h) => { const c = await b.newContext(Object.assign({ viewport: { width: w || 1280, height: h || 720 } }, opt || {})); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); return p; };
  const pos = p => p.$$eval('.shelf .opt', els => els.map(e => { const r = e.getBoundingClientRect(); return Math.round(r.left + r.width / 2) + ',' + Math.round(r.top + r.height / 2); }).join(' '));
  const yaw = p => p.$eval('#pk-box', e => parseFloat(e.style.getPropertyValue('--yaw')));
  const begin = async p => { await p.goto(f + '#pack'); await p.waitForTimeout(400); await p.click('#pk-start'); await p.waitForTimeout(2300); };

  // ---------- 1. the stage, and a drag is not a tap ----------
  {
    const p = await open();
    await p.goto(f + '#pack'); await p.waitForTimeout(600);
    check(await p.isVisible('#pk-stage .pk-zone') && await p.isVisible('#pk-box'), 'stage: turntable and lunch box are drawn');
    check(await p.$$eval('#pk-slots .pslot', e => e.length) === 6, 'six places in the box');
    const a0 = await pos(p); await p.waitForTimeout(700); const a1 = await pos(p);
    check(a0 !== a1, 'before the game the foods ride round (attract)');
    await p.click('#pk-start'); await p.waitForTimeout(2300);
    check((await p.textContent('.hud')).includes('第 1/6'), 'round 1 starts: ' + await p.textContent('.hud'));
    check(await p.$$eval('.shelf .opt', e => e.length === 4 && e.every(x => !x.disabled && x.getAttribute('aria-label'))), 'four foods, enabled, each with a name for screen readers');
    const s0 = await pos(p); await p.waitForTimeout(500); check(s0 === await pos(p), 'at rest the foods stand still (a tap cannot miss)');
    // drag the table, starting on a food: it turns, nothing is picked
    const bb = await (await p.$('.shelf .opt >> nth=0')).boundingBox(); const x0 = bb.x + bb.width / 2, y0 = bb.y + bb.height * 0.6;
    await p.mouse.move(x0, y0); await p.mouse.down(); for (let i = 1; i <= 6; i++) { await p.mouse.move(x0 + i * 22, y0, { steps: 2 }); await p.waitForTimeout(16); } await p.mouse.up();
    await p.waitForTimeout(120);
    check(await p.$$eval('.shelf .opt', e => e.every(x => !x.disabled && !x.classList.contains('wrong') && !x.classList.contains('right'))), 'a drag that starts on a food does not pick it');
    check(s0 !== await pos(p), 'the drag turned the table');
    await p.waitForTimeout(2600); const s1 = await pos(p); await p.waitForTimeout(400); check(s1 === await pos(p), 'after the drag the table comes to rest');
    // a flick keeps going on its own
    const z = await (await p.$('#pk-zone')).boundingBox(); const fx = z.x + z.width * 0.5, fy = z.y + z.height * 0.62;
    await p.mouse.move(fx - 120, fy); await p.mouse.down(); for (let i = 1; i <= 5; i++) { await p.mouse.move(fx - 120 + i * 50, fy); await p.waitForTimeout(12); } await p.mouse.up();
    const f0 = await pos(p); await p.waitForTimeout(250); const f1 = await pos(p); check(f0 !== f1, 'a flick keeps the table turning after the finger lets go');
    await p.waitForTimeout(4200); const f2 = await pos(p); await p.waitForTimeout(400); check(f2 === await pos(p), 'and it stops by itself');
    // the lunch box turns when dragged
    const bx = await (await p.$('#pk-box')).boundingBox(); const y0b = await yaw(p);
    await p.mouse.move(bx.x + bx.width * 0.5, bx.y + bx.height * 0.55); await p.mouse.down(); await p.mouse.move(bx.x + bx.width * 0.5 + 160, bx.y + bx.height * 0.55, { steps: 6 }); await p.mouse.up();
    check(Math.abs(await yaw(p) - y0b) > 40, 'dragging the lunch box turns it (' + y0b + ' -> ' + await yaw(p) + ')');
    // two misses: the right food comes to the front and is marked
    let wrongs = 0; for (let k = 0; k < 4 && wrongs < 2; k++) { await p.click(`.shelf .opt >> nth=${k}`); await p.waitForTimeout(200); if (await p.$$eval('.shelf .opt', e => e.every(x => x.disabled))) break; wrongs++; }
    if (wrongs === 2) { await p.waitForTimeout(700); check(await p.$$eval('.shelf .opt', e => e.filter(x => x.classList.contains('right')).length) === 1, 'after two misses the right food is shown');
      const fr = await p.$$eval('.shelf .opt', e => { const r = e.find(x => x.classList.contains('right')), all = e.map(x => x.getBoundingClientRect().top + x.getBoundingClientRect().height); return r.getBoundingClientRect().top + r.getBoundingClientRect().height >= Math.max(...all) - 2; });
      check(fr, 'and it has come round to the front'); await p.click('.shelf .opt.right'); await p.waitForTimeout(200); }
    check(await p.$$eval('.shelf .opt', e => e.every(x => x.disabled)), 'the round is answered');
    await p.waitForTimeout(1300);
    check(await p.$$eval('#pk-slots .pslot.filled', e => e.length) === 1 && await p.$$eval('.lb3-sprite', e => e.filter(x => x.children.length).length) === 1, 'the food is standing in place 1 of the box');
    check(/已經裝了 1 格/.test(await p.getAttribute('#pk-box', 'aria-label')), 'the box says what is in it: ' + await p.getAttribute('#pk-box', 'aria-label'));
    await p.close();
  }
  // ---------- 2. a whole game with the keyboard, the finish, and again ----------
  {
    const p = await open(); await begin(p);
    for (let r = 0; r < 6; r++) {
      for (let k = 0; k < 4; k++) { const d = await p.$$eval('.shelf .opt', x => x.map(y => y.disabled)); if (d.every(y => y)) break; await p.focus(`.shelf .opt >> nth=${k}`); await p.keyboard.press('Enter'); await p.waitForTimeout(140); }
      await p.waitForTimeout(2400);
    }
    check((await p.textContent('h1')).includes('便當完成'), 'the game finishes: ' + await p.textContent('h1'));
    check(await p.$$eval('#pk-side .menu-item', e => e.length) === 6, 'six sentences to say');
    check(await p.$$eval('.lb3-sprite', e => e.filter(x => x.children.length).length) === 6, 'six foods in the box');
    await p.waitForTimeout(1200); check(await p.$eval('.lb3-lid', e => !e.classList.contains('away')), 'the lid is on');
    const yA = await yaw(p); await p.waitForTimeout(500); check(Math.abs(await yaw(p) - yA) > 20, 'the finished box turns round');
    check(await p.isHidden('#pk-zone'), 'the turntable has left the finished screen');
    await p.click('#pk-re'); await p.waitForTimeout(2300);
    check((await p.textContent('.hud')).includes('第 1/6') && (await p.textContent('h1')).includes('Pack the Box'), 'again: back to round 1');
    check(await p.$$eval('.lb3-sprite', e => e.every(x => !x.children.length)) && await p.$eval('.lb3-lid', e => e.classList.contains('away')), 'again: the box is empty and open');
    check(await p.$$eval('.shelf .opt', e => e.length === 4 && e.every(x => !x.disabled)), 'again: four new foods');
    await p.close();
  }
  // ---------- 3. reduced motion: nothing moves by itself, the game still works ----------
  {
    const p = await open({ reducedMotion: 'reduce' });
    await p.goto(f + '#pack'); await p.waitForTimeout(500);
    const a0 = await pos(p), y0 = await yaw(p); await p.waitForTimeout(600); check(a0 === await pos(p) && y0 === await yaw(p), 'reduced motion: the stage stands still');
    await p.click('#pk-start'); await p.waitForTimeout(1900);
    for (let r = 0; r < 6; r++) { for (let k = 0; k < 4; k++) { const d = await p.$$eval('.shelf .opt', x => x.map(y => y.disabled)); if (d.every(y => y)) break; await p.click('.shelf .opt >> nth=' + k, { force: true }); await p.waitForTimeout(130); } await p.waitForTimeout(2300); }
    check((await p.textContent('h1')).includes('便當完成') && await p.$$eval('.lb3-sprite', e => e.filter(x => x.children.length).length) === 6, 'reduced motion: the game finishes with six foods');
    await p.close();
  }
  // ---------- 4. a phone held upright: the stage stacks, nothing runs off the side ----------
  {
    const p = await open(null, 390, 844); await begin(p);
    check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone: no sideways scrolling');
    const g = await p.evaluate(() => { const z = document.querySelector('#pk-zone').getBoundingClientRect(), x = document.querySelector('#pk-box').getBoundingClientRect(), s = document.querySelector('#pk-stage').getBoundingClientRect(); return { zb: z.bottom, xt: x.top, xb: x.bottom, sb: s.bottom, zw: z.width, sw: s.width }; });
    check(g.zw > g.sw * 0.9 && g.xt > g.zb - 40 && g.xb <= g.sb + 1, 'phone: turntable above, lunch box below ' + JSON.stringify(g));
    const inside = await p.$$eval('.shelf .opt', e => e.every(x => { const r = x.getBoundingClientRect(); return r.left >= -2 && r.right <= innerWidth + 2; })); check(inside, 'phone: every food is on the screen');
    await p.close();
  }
  console.log(bad ? 'PACK3D CHECKS FAILED' : 'pack3d checks ok', 'ERR', errs.slice(0, 5)); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
