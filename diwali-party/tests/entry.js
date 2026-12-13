// The entry page's film ends by going on to the Lunch Box Lab home page (gold over the window, then that page opens out of the gold).
//   cd <repo root> && python3 -m http.server 8791 &   then   node diwali-party/tests/entry.js
// 略過 stays on the entry page.  The film itself is not played to its end here (the test server cannot seek): its "ended" is sent by hand.
const { chromium } = require('playwright');
const BASE = process.env.DP_URL || 'http://localhost:8791/diwali-party/';
let bad = 0; const check = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  let p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + 'index.html'); await p.waitForTimeout(800);
  check(await p.$eval('#iv', v => /welcome\.mp4$/.test(v.currentSrc || v.src)), 'the film is welcome.mp4');
  check(await p.$eval('#intro .aitag', e => e.textContent) === 'AI 生成影片', 'the film is labelled as AI-generated');
  await p.click('#skip'); await p.waitForTimeout(900);
  check(/diwali-party\/index\.html$/.test(p.url()) && await p.$eval('#intro', e => e.classList.contains('out')), '略過: stays on the entry page');
  await p.close();
  p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + 'index.html'); await p.waitForTimeout(800);
  await p.$eval('#iv', v => v.dispatchEvent(new Event('ended')));
  await p.waitForTimeout(450);
  const mid = await p.evaluate(() => { const g = document.getElementById('gold'); return g ? { go: g.classList.contains('go'), dive: document.getElementById('intro').classList.contains('dive'), mark: !!sessionStorage.getItem('lbl.arrive') } : null; });
  check(mid && mid.go && mid.dive && mid.mark, 'the film ends: gold grows over the window and the visit is marked ' + JSON.stringify(mid));
  await p.waitForURL(/lunch-box-lab\/#home$/, { timeout: 6000 }).catch(() => {});
  check(/lunch-box-lab\/#home$/.test(p.url()), 'then the Lunch Box Lab home page opens (' + p.url() + ')');
  check(await p.evaluate(() => document.documentElement.classList.contains('arriving') || !!document.querySelector('#intro canvas') || !!document.getElementById('fest')), 'it arrives under the gold');
  await p.waitForTimeout(2800);
  check(await p.evaluate(() => !document.getElementById('intro') && !document.documentElement.classList.contains('arriving') && !!document.getElementById('fest-top')), 'the gold opens and the home page is there, with no second film');
  await p.goBack(); await p.waitForTimeout(1200);
  check(await p.evaluate(() => !document.getElementById('gold') && document.getElementById('intro').classList.contains('out')), 'back: the entry page shows, without the film starting over');
  check(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? 'FAILED ' + bad : 'ALL OK  entry'); await b.close(); process.exit(bad ? 1 : 0);
})();
