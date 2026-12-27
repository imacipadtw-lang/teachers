// The opening film (welcome.mp4) and the cut into the home page.
//  - only on the home page, opened fresh, in its own window, from a web address; never in the other test suites (a robot browser
//    gets no film unless window.LBL_INTRO === true, which this suite sets)
//  - 略過 and Esc end it at once; the film's own end runs the whole cut; either way the film is gone and the home page is there
//  - after the cut the party table is turning (the whirl)
//  - coming from the entry page's film (sessionStorage lbl.arrive): no second film, only the gold opening
//  - with "less motion" asked for: no cut, the film simply goes away
// A small server with Range support is started here: a <video> cannot seek without it.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const DIR = path.resolve(__dirname, '..');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json' };
let bad = 0; const check = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
(async () => {
  const srv = http.createServer((q, s) => {
    let f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep) || f === DIR) f = path.join(DIR, 'index.html');
    if (!f.startsWith(DIR) || !fs.existsSync(f) || /sw\.js$/.test(f)) { s.writeHead(404); s.end(); return; }
    const size = fs.statSync(f).size, type = T[path.extname(f)] || 'application/octet-stream', m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
    if (m) { const a = m[1] === '' ? size - +m[2] : +m[1], z = m[1] === '' || m[2] === '' ? size - 1 : Math.min(+m[2], size - 1);
      s.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${a}-${z}/${size}`, 'Content-Length': z - a + 1, 'Accept-Ranges': 'bytes' }); fs.createReadStream(f, { start: a, end: z }).pipe(s); return; }
    s.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes' }); fs.createReadStream(f).pipe(s);
  }); await new Promise(r => srv.listen(0, r)); const base = `http://localhost:${srv.address().port}/`;
  check(fs.existsSync(path.join(DIR, 'welcome.mp4')) && fs.statSync(path.join(DIR, 'welcome.mp4')).size > 1e6, 'welcome.mp4 sits next to the page');
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  const mk = async (opt, init) => { const c = await b.newContext(Object.assign({ viewport: { width: 1288, height: 622 } }, opt || {})); await c.addInitScript(init || (() => { window.LBL_INTRO = true; })); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); return p; };
  const gone = p => p.waitForFunction(() => !document.getElementById('intro') && !document.body.classList.contains('intro-on'), null, { timeout: 9000 }).then(() => true, () => false);

  // 1. the film plays, with its two buttons and the "AI 生成影片" label
  let p = await mk(); await p.goto(base); await p.waitForTimeout(1800);
  check(await p.$('#intro video') !== null, 'home, fresh: the film is on');
  const st = await p.$eval('#intro video', v => ({ w: v.videoWidth, d: v.duration, paused: v.paused, t: v.currentTime }));
  check(st.w >= 1280 && st.d > 5 && !st.paused && st.t > 0.3, 'the film is playing ' + JSON.stringify(st));
  check(await p.$eval('#intro .in-tag', e => e.textContent) === 'AI 生成影片', 'the film is labelled as AI-generated');
  check(await p.$eval('#intro', e => e.getAttribute('role') === 'dialog' && e.getAttribute('aria-modal') === 'true'), 'it is a modal dialog');
  check(await p.$('#fest-top') !== null, 'the home page is already there underneath');
  // 2. 略過: the short cut, then nothing left
  await p.click('#intro-skip'); check(await gone(p), '略過: the film goes away');
  check(await p.evaluate(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!e && !!e.closest('#app'); }), 'the home page is on top again');
  await p.close();
  // 3. Esc does the same
  p = await mk(); await p.goto(base + '#home'); await p.waitForTimeout(1200); check(await p.$('#intro') !== null, '#home, fresh: the film is on');
  await p.keyboard.press('Escape'); check(await gone(p), 'Esc: the film goes away'); await p.close();
  // 4. the film's own end: the whole cut (gold over the window, then the opening), and the table whirls
  //    (the page now leaves for the ELTA's slides when the film ends; LBL_AFTER = '' keeps the cut into the home page)
  p = await mk(); await p.addInitScript(() => { window.LBL_AUTOSPIN = false; window.LBL_AFTER = ''; }); await p.goto(base); await p.waitForTimeout(1500);
  await p.$eval('#intro video', v => { v.currentTime = v.duration - 0.5; });
  await p.waitForFunction(() => document.querySelector('#intro.going'), null, { timeout: 9000 }).catch(() => check(false, 'the cut did not start at the end of the film'));
  await p.waitForTimeout(1500);
  const mid = await p.evaluate(() => { const c = document.querySelector('#intro canvas'); if (!c) return null; const x = c.getContext('2d'), d = x.getImageData(Math.round(c.width * .08), Math.round(c.height * .9), 1, 1).data; return [d[0], d[1], d[2], d[3]]; });
  check(mid && mid[3] > 200 && mid[0] > 180 && mid[1] > 90 && mid[2] < 150, 'in the middle of the cut the window is gold ' + JSON.stringify(mid));
  const a0 = await p.$eval('#fest-top', e => e.style.transform);
  check(await gone(p), 'the cut ends and the film is gone');
  const a1 = await p.$eval('#fest-top', e => e.style.transform); await p.waitForTimeout(400); const a2 = await p.$eval('#fest-top', e => e.style.transform);
  check(a0 !== a1 || a1 !== a2, 'the party table is turning after the cut');
  await p.close();
  // 4b. by default the film's own end goes straight to the ELTA's slides (the class deck's #elta); skipping stays on the home page
  p = await mk(); await p.goto(base); await p.waitForTimeout(1500);
  await p.$eval('#intro video', v => { v.currentTime = v.duration - 0.5; });
  check(await p.waitForURL(/\/diwali-party\/class\.html#elta$/, { timeout: 9000 }).then(() => true, () => false), 'the film ends: on to the ELTA slides ' + p.url().replace(base, '/'));
  await p.close();
  p = await mk(); await p.goto(base); await p.waitForTimeout(1200); await p.click('#intro-skip'); check(await gone(p) && !/diwali-party/.test(p.url()), '略過: stays on the home page');
  await p.close();
  // 5. not on other pages, not after "back", not inside another page
  p = await mk(); await p.goto(base + '#spin'); await p.waitForTimeout(800); check(await p.$('#intro') === null, '#spin: no film'); await p.close();
  p = await mk(null, () => {}); await p.goto(base); await p.waitForTimeout(800); check(await p.$('#intro') === null, 'a robot browser without the switch: no film (the other suites depend on this)'); await p.close();
  p = await mk(); await p.setContent(`<iframe src="${base}" style="width:1200px;height:600px"></iframe>`); await p.waitForTimeout(1500);
  check(await p.frames()[1].$('#intro') === null, 'inside another page: no film'); await p.close();
  // 6. arriving from the entry page's film: gold at first, no second film, then the page
  p = await mk(); await p.goto(base + '#spin'); await p.evaluate(() => sessionStorage.setItem('lbl.arrive', String(Date.now())));
  await p.goto(base + 'index.html#home'); await p.waitForTimeout(150);
  check(await p.$('#intro video') === null, 'arriving: no second film');
  check(await p.evaluate(() => document.documentElement.classList.contains('arriving') || !!document.querySelector('#intro canvas')), 'arriving: the gold curtain or the opening is on');
  await p.waitForTimeout(2600);
  check(await p.evaluate(() => !document.documentElement.classList.contains('arriving') && !document.getElementById('intro') && sessionStorage.getItem('lbl.arrive') === null), 'arriving: it opens, and the mark is used up');
  await p.close();
  // 7. less motion: no cut
  p = await mk({ reducedMotion: 'reduce' }); await p.goto(base); await p.waitForTimeout(1200); check(await p.$('#intro') !== null, 'less motion: the film still plays');
  await p.click('#intro-skip'); await p.waitForTimeout(250); check(await p.$('#intro') === null, 'less motion: it goes away at once'); await p.close();
  console.log(bad ? 'INTRO FAILED' : 'intro ok', 'ERR', errs.slice(0, 5)); await b.close(); srv.close(); process.exit(bad || errs.length ? 1 : 0);
})();
