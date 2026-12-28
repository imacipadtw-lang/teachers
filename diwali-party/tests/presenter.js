/* 說課的演講者視窗（talk.html?presenter，115.12.26）
 *   倉庫根目錄開 python3 -m http.server 8791 之後：NODE_PATH=$(npm root -g) node diwali-party/tests/presenter.js
 * 演講者視窗看得到講稿、現在這一頁、下一頁、計時；簡報視窗只有簡報、看不到講稿；兩邊哪一邊換頁，另一邊都跟著；
 * 簡報視窗晚開、演講者視窗晚開都會對上同一頁；演講者視窗一個畫面看完。 */
const { chromium } = require('playwright');
const B = process.env.DP_URL || 'http://localhost:8791/diwali-party/';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const vp of [{ width: 1366, height: 680 }, { width: 1280, height: 600 }]) {
    const c = await b.newContext({ viewport: vp });
    const P = await c.newPage(); P.on('pageerror', e => errs.push('presenter: ' + e.message));
    await P.goto(B + 'talk.html?presenter'); await P.waitForTimeout(1500);
    ok(await P.evaluate(() => document.body.classList.contains('presenter') && getComputedStyle(document.querySelector('#stage')).display === 'none'), vp.width + '：演講者視窗不顯示大簡報');
    ok(/第 1 \/ 24 頁/.test(await P.textContent('#p-pg')) && (await P.textContent('#p-notes')).includes('各位老師好'), '演講者視窗有第 1 頁的講稿');
    ok(await P.evaluate(() => { const de = document.documentElement; return de.scrollHeight <= innerHeight + 1 && de.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('#pres .ph,#pres .pvw,#pres .pr,#pres .pf button:not([hidden])')].every(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1; }); }), vp.width + '×' + vp.height + '：一個畫面看完');
    ok(/還沒開/.test(await P.textContent('#p-link')), '簡報視窗還沒開的時候會寫出來');
    // 開簡報視窗（按鈕會開新視窗）
    const [A] = await Promise.all([c.waitForEvent('page'), P.click('#p-open')]); A.on('pageerror', e => errs.push('slides: ' + e.message));
    await A.waitForLoadState(); await A.waitForTimeout(900);
    ok(/[?&]slides/.test(A.url()) && /aud=1/.test(A.url()), '開出來的是只有簡報的視窗');
    ok(await A.$('#fsask') !== null, '簡報視窗先請你按一下全螢幕'); await A.evaluate(() => { const f = document.querySelector('#fsask'); if (f) f.remove(); });
    ok(await A.evaluate(() => getComputedStyle(document.querySelector('#pres')).display === 'none' && [...document.querySelectorAll('.slide aside')].every(a => getComputedStyle(a).display === 'none') && getComputedStyle(document.querySelector('#notes')).display === 'none'), '簡報視窗看不到講稿');
    await P.waitForTimeout(2300); ok(/已連線/.test(await P.textContent('#p-link')), '演講者視窗知道簡報視窗開著');
    // 演講者視窗換頁 → 簡報視窗跟著
    await P.keyboard.press('ArrowRight'); await P.waitForTimeout(400);
    ok(await A.evaluate(() => window.__talk.cur) === 1 && /第 2 \/ 24 頁/.test(await P.textContent('#p-pg')) && (await P.textContent('#p-notes')).includes('六位孩子'), '在演講者視窗按下一頁：兩邊都到第 2 頁，講稿也換');
    await P.click('#p-next'); await P.waitForTimeout(400);
    ok(await A.evaluate(() => window.__talk.cur) === 2, '按「下一頁」按鈕也一樣');
    // 簡報視窗換頁 → 演講者視窗跟著
    await A.keyboard.press('ArrowRight'); await P.waitForTimeout(400);
    ok(/第 4 \/ 24 頁/.test(await P.textContent('#p-pg')) && (await P.textContent('#p-notes')).includes('一共七段'), '在簡報視窗按下一頁：演講者視窗跟到第 4 頁');
    // 兩個小預覽：現在這一頁、下一頁
    const fr = P.frames().filter(f => /embed=1/.test(f.url())); await P.waitForTimeout(300);
    const idx = await Promise.all(fr.map(f => f.evaluate(() => window.__talk.cur)));
    ok(fr.length === 2 && idx.sort().join() === '3,4', '小預覽是現在這一頁和下一頁（' + idx.join() + '）');
    ok(await fr[0].evaluate(() => getComputedStyle(document.querySelector('#nav')).display === 'none'), '小預覽裡沒有按鈕');
    ok((await P.textContent('#p-nt')).includes('為什麼照這個順序'), '寫出下一頁的標題');
    // 計時：第一次按下一頁就開始
    await P.waitForTimeout(1300); ok(/^00:0[1-9]$/.test(await P.textContent('#p-timer')), '計時開始了 ' + await P.textContent('#p-timer'));
    await P.click('#p-lg'); ok(await P.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#p-notes p')).fontSize)) >= 27, '講稿的字可以放大');
    // 演講者視窗重開：對上簡報視窗現在的頁
    await P.reload(); await P.waitForTimeout(1600);
    ok(/第 4 \/ 24 頁/.test(await P.textContent('#p-pg')), '演講者視窗重開以後，對上簡報視窗現在的第 4 頁');
    // 最後一頁：下一頁的預覽寫「最後一頁了」
    /* 115.12.27：有實際畫面的那幾頁，演講者視窗可以請大螢幕直接打開那一頁，再按一次關掉 */
    { const i = await A.evaluate(() => [...document.querySelectorAll('.slide')].findIndex(s => /^繪本/.test(s.dataset.t)));
      ok(await P.isHidden('#p-live'), '沒有實際畫面的頁：演講者視窗不出現「大螢幕開實際畫面」');
      await A.evaluate(i => window.__talk.show(i), i); await P.waitForTimeout(500);
      ok(await P.isVisible('#p-live') && /開實際畫面/.test(await P.textContent('#p-live')), '繪本那一頁：演講者視窗有「大螢幕開實際畫面」');
      await P.click('#p-live'); await P.waitForTimeout(600);
      ok(await A.evaluate(() => !document.querySelector('#live').hidden && /book\.html\?p=5$/.test(document.querySelector('#lvf').src)) && /回到簡報/.test(await P.textContent('#p-live')), '按了以後：大螢幕那個視窗打開繪本，演講者視窗的按鈕變成「回到簡報」');
      await P.click('#p-live'); await P.waitForTimeout(400);
      ok(await A.evaluate(() => document.querySelector('#live').hidden), '再按一次：大螢幕回到簡報');
      await P.click('#p-live'); await P.waitForTimeout(400); await P.click('#p-next'); await P.waitForTimeout(500);
      ok(await A.evaluate(() => document.querySelector('#live').hidden) && await A.evaluate(() => window.__talk.cur) === i + 1, '實際畫面開著時按下一頁：大螢幕關掉實際畫面，到下一頁'); }
    await P.keyboard.press('End'); await P.waitForTimeout(500);
    const fr2 = P.frames().filter(f => /off=1/.test(f.url()));
    ok(await A.evaluate(() => window.__talk.cur) === 23 && await fr2[0].evaluate(() => document.body.classList.contains('past')) && await P.isDisabled('#p-next'), '最後一頁：簡報視窗到第 24 頁，下一頁的預覽是空的');
    await c.close();
  }
  // 講稿頁有進演講者模式的按鈕；一般的簡報按 P 會開演講者視窗
  const c = await b.newContext({ viewport: { width: 1280, height: 720 } }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(B + 'talk.html?notes'); ok(await p.$('a.pbtn[href="talk.html?presenter"]') !== null, '講稿頁有「演講者模式」');
  await p.goto(B + 'talk.html?slides#3'); await p.waitForTimeout(500);
  ok(await p.$('#fsask') === null && await p.evaluate(() => getComputedStyle(document.querySelector('#pres')).display === 'none'), '平常開簡報不受影響');
  const [pp] = await Promise.all([c.waitForEvent('page'), p.keyboard.press('p')]); await pp.waitForLoadState(); await pp.waitForTimeout(1200);
  ok(/presenter/.test(pp.url()) && /第 3 \/ 24 頁/.test(await pp.textContent('#p-pg')), '簡報按 P：開出演講者視窗，同一頁');
  ok(errs.length === 0, '沒有頁面錯誤 ' + errs.slice(0, 3).join(' | '));
  console.log(bad ? 'FAILED ' + bad : 'ALL OK  presenter'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
