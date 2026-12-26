// Party Menu 的立體便當盒（115.12.27 管理者：「便當盒要像一點，並且 3D 可旋轉」）
// A CSS-3D bento on a place mat: four walls, two dividers, a lid leaning back, clips, chopsticks. Picked foods stand in
// their compartments and always face the front. Drag turns it (left/right) and tilts it (up/down); the three buttons
// under it turn it a quarter or all the way round. The angle survives the redraw that every pick causes.
// The rules of the game are unchanged: three foods, one of them from India.
const { chromium } = require('playwright');
const f = process.env.LBL_URL || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const bad = []; const ok = (c, m) => { if (!c) bad.push(m); };
(async () => {
  const b = await chromium.launch(); const e = [];
  for (const [w, h, n] of [[1288, 622, 'laptop'], [1288, 558, 'in the class deck'], [1024, 690, 'iPad']]) {
    const c = await b.newContext({ viewport: { width: w, height: h } }); const p = await c.newPage(); p.on('pageerror', x => e.push(x.message));
    await p.addInitScript(() => { try { sessionStorage.setItem('lbl.intro', '1'); localStorage.setItem('dp.bgm', 'off'); } catch (x) { } });
    await p.goto(f + '#party'); await p.waitForTimeout(900);
    const skip = await p.$('#intro-skip'); if (skip && await skip.isVisible()) { await skip.click().catch(() => { }); await p.waitForTimeout(500); }
    const yaw = () => p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.bento3')).getPropertyValue('--yaw')));
    const pitch = () => p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.bento3')).getPropertyValue('--pitch')));
    const fits = () => p.evaluate(() => { const s = document.scrollingElement, r = document.querySelector('.bento3').getBoundingClientRect(), m = document.getElementById('pm-msg'), g = m ? m.getBoundingClientRect() : null; return s.scrollHeight <= innerHeight + 1 && s.scrollWidth <= innerWidth + 1 && r.width > 200 && r.height > 120 && r.bottom <= innerHeight && (!g || g.top >= r.bottom - 2); });
    ok(await p.$('.bento3 .b3-body .b3-lid') !== null && (await p.$$('.bento3 .b3-wall')).length === 4 && (await p.$$('.bento3 .b3-div')).length === 2 && (await p.$$('.bento3 .pslot')).length === 3, n + ': the box has walls, dividers, a lid and three compartments');
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.b3-body')).transformStyle === 'preserve-3d' && /matrix3d/.test(getComputedStyle(document.querySelector('.b3-body')).transform)), n + ': it is drawn in 3D');
    ok(await fits(), n + ': the empty box fits on one screen and the message sits under it');
    ok((await p.$$('.b3-sprite.sign')).length === 1 && /INDIA/.test(await p.textContent('.b3-sprite.sign')), n + ': the last compartment shows it is kept for a food from India');
    // drag: left/right turns, up/down tilts
    const bx = await (await p.$('.bento3')).boundingBox(), y0 = await yaw(), p0 = await pitch();
    await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height * .45); await p.mouse.down(); await p.mouse.move(bx.x + bx.width / 2 - 90, bx.y + bx.height * .45 + 30, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(120);
    const y1 = await yaw(), p1 = await pitch(); ok(Math.abs(y1 - y0) > 30 && p1 < p0 - 3, n + ': dragging turns and tilts the box (' + y0 + '→' + y1.toFixed(0) + ', ' + p0 + '→' + p1.toFixed(0) + ')');
    await p.waitForTimeout(2600); const y1b = await yaw();   // let it coast to a stop after the drag
    // picks: the food stands in its compartment; the angle survives the redraw
    await p.click('.pm-food:not(.pm-india):not(.on) >> nth=0'); await p.waitForTimeout(300);
    ok((await p.$$('.b3-seat .b3-sprite:not(.sign)')).length === 1 && (await p.$$('.bento3 .pslot.filled')).length === 1 && await p.$('.b3-sprite.land') !== null, n + ': a picked food drops into the first compartment');
    ok(Math.abs((await yaw()) - y1b) < 3, n + ': the box keeps its angle when a food is picked');
    ok(await p.evaluate(() => { const s = document.querySelector('.b3-seat'); return /rotateZ|matrix3d/.test(s.style.transform + getComputedStyle(s).transform); }), n + ': the food is turned back to face the front');
    await p.click('.pm-food:not(.pm-india):not(.on) >> nth=0'); await p.waitForTimeout(300);
    await p.click('.pm-food.pm-india >> nth=0', { force: true }); await p.waitForTimeout(500);
    ok((await p.$$('.b3-seat .b3-sprite:not(.sign)')).length === 3 && (await p.$$('.b3-sprite.sign')).length === 0 && !(await p.isDisabled('#pm-next')), n + ': three foods in the box, the menu can go on');
    ok(await fits(), n + ': the full box fits on one screen');
    // the turn buttons
    const y2 = await yaw(); await p.click('.b3-turn [data-d="90"]'); await p.waitForTimeout(900); ok(Math.abs((await yaw()) - y2 - 90) < 12, n + ': › turns it a quarter');
    const y3 = await yaw(); await p.click('.b3-turn [data-d="360"]'); await p.waitForTimeout(700); const mid = await yaw(); await p.waitForTimeout(1700); ok(mid > y3 + 60 && Math.abs((await yaw()) - y3 - 360) < 14, n + ': 360° turns it all the way round');
    if (n === 'laptop') { await p.click('#pm-next'); await p.waitForTimeout(900);
      ok((await p.$$('.pm-menu .bento3 .b3-sprite.cheer')).length === 3 && Math.abs((await yaw()) - y3 - 360) < 30, 'the finished menu shows the same box with the three foods cheering');
      ok(await p.evaluate(() => { const s = document.scrollingElement; return s.scrollHeight <= innerHeight + 1; }), 'the finished menu still fits on one screen'); }
    await c.close(); }
  // 減少動態：不自己擺，但拖還是會轉
  { const c = await b.newContext({ viewport: { width: 1288, height: 622 }, reducedMotion: 'reduce' }); const p = await c.newPage(); p.on('pageerror', x => e.push(x.message)); await p.addInitScript(() => { window.LBL_AUTOSPIN = true; try { sessionStorage.setItem('lbl.intro', '1'); } catch (x) { } });
    await p.goto(f + '#party'); await p.waitForTimeout(900); const yaw = () => p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.bento3')).getPropertyValue('--yaw')));
    const a = await yaw(); await p.waitForTimeout(600); ok(Math.abs((await yaw()) - a) < .01, 'reduced motion: the box does not sway by itself');
    const bx = await (await p.$('.bento3')).boundingBox(); await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height * .45); await p.mouse.down(); await p.mouse.move(bx.x + bx.width / 2 + 80, bx.y + bx.height * .45, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(100);
    ok(Math.abs((await yaw()) - a) > 25, 'reduced motion: dragging still turns it'); await c.close(); }
  { const c = await b.newContext({ viewport: { width: 1288, height: 622 } }); const p = await c.newPage(); await p.addInitScript(() => { window.LBL_AUTOSPIN = true; try { sessionStorage.setItem('lbl.intro', '1'); } catch (x) { } });
    await p.goto(f + '#party'); await p.waitForTimeout(900); const yaw = () => p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.bento3')).getPropertyValue('--yaw')));
    const a = await yaw(); await p.waitForTimeout(700); ok(Math.abs((await yaw()) - a) > .3, 'left alone, the box sways gently'); await c.close(); }
  ok(!e.length, 'no page errors: ' + e.slice(0, 2).join(' | '));
  await b.close();
  if (bad.length) { console.log('FAIL ' + bad.join('\nFAIL ')); console.log('bento3d FAILED'); process.exit(1); }
  console.log('bento3d ok');
})().catch(x => { console.error('bento3d FAILED', x.message); process.exit(1); });
