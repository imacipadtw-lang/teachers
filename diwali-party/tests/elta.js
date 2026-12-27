/* 外師（ELTA）前 20 分鐘的簡報：elta.html 單獨開、放在上課簡報裡（class.html#elta）、入口頁的按鈕。
   cd 倉庫根目錄 && python3 -m http.server 8791 &   NODE_PATH=$(npm root -g) node diwali-party/tests/elta.js */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const B = process.env.DP_URL || 'http://localhost:8791/diwali-party/';
let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : '  ' + JSON.stringify(x))); if (!c) bad++; };
(async () => {
  const dir = path.join(__dirname, '..', 'elta');
  const have = fs.readdirSync(dir);
  ok(have.filter(f => /^s\d\d\.jpg$/.test(f)).length === 50, '50 張畫面都在');
  const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1288, 622], [1920, 1080], [1024, 690]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto(B + 'elta.html', { waitUntil: 'load' });
    const g = await p.evaluate(() => { const r = document.querySelector('#frame').getBoundingClientRect(), d = document.documentElement; return { fit: r.left >= -1 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, scroll: d.scrollHeight > innerHeight + 1 || d.scrollWidth > innerWidth + 1, ratio: r.width / r.height, bar: document.querySelector('#bar').getBoundingClientRect().bottom <= r.top + 1 }; });
    ok(g.fit && !g.scroll && Math.abs(g.ratio - 16 / 9) < .02 && g.bar, `${w}×${h}：一個畫面看完、16:9、不捲`, g);
    if (w !== 1288) { await p.close(); continue; }
    const V = await p.evaluate(() => Object.keys(window.__elta.V).map(Number));
    ok(V.every(n => have.includes('v' + String(n).padStart(2, '0') + '.mp4')) && V.length === 13, '13 頁有影片，檔案都在', V);
    ok(await p.evaluate(() => window.__elta.n === 50 && window.__elta.cur === 1 && /第 1 頁/.test(document.querySelector('#pic').alt)), '50 頁，從第 1 頁開始，圖有文字說明');
    for (let i = 0; i < 6; i++) await p.keyboard.press('ArrowRight');
    ok(await p.evaluate(() => window.__elta.cur === 7 && /elta\/v07\.mp4$/.test(document.querySelector('#vid').src) && !document.querySelector('#vc').hidden && document.querySelector('#b-mute').hidden), '第 7 頁：影片（沒有聲音的不出現聲音鈕）');
    await p.keyboard.press('ArrowRight');
    ok(await p.evaluate(() => window.__elta.cur === 8 && /v08\.mp4$/.test(document.querySelector('#vid').src) && !document.querySelector('#b-mute').hidden), '第 8 頁：有聲音的影片有聲音鈕');
    await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft');
    ok(await p.evaluate(() => window.__elta.cur === 6 && !document.querySelector('#vid').getAttribute('src') && document.querySelector('#vc').hidden && location.hash === '#6'), '往回到第 6 頁：影片收起來，網址記頁碼');
    const fr = await p.evaluate(() => { const r = document.querySelector('#frame').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; });
    await p.mouse.click(fr.l + fr.w * .7, fr.t + fr.h * .5); const c1 = await p.evaluate(() => window.__elta.cur);
    await p.mouse.click(fr.l + fr.w * .1, fr.t + fr.h * .5); const c2 = await p.evaluate(() => window.__elta.cur);
    ok(c1 === 7 && c2 === 6, '點右邊下一頁、點最左邊上一頁', [c1, c2]);
    await p.keyboard.press('End'); await p.keyboard.press('ArrowRight');
    ok(await p.evaluate(() => !document.querySelector('#end').hidden && /class\.html$/.test(document.querySelector('#e-go').href) && /20 分鐘/.test(document.querySelector('#end').textContent)), '最後一頁再按下一頁：接到上課簡報的按鈕，寫出幾分鐘');
    await p.keyboard.press('ArrowLeft');
    ok(await p.evaluate(() => document.querySelector('#end').hidden && window.__elta.cur === 50), '再按上一頁回到第 50 頁');
    const sizes = await p.evaluate(async () => { const out = []; for (let i = 1; i <= 50; i++) { const im = new Image(); im.src = 'elta/s' + String(i).padStart(2, '0') + '.jpg'; await im.decode().catch(() => {}); out.push(im.naturalWidth + 'x' + im.naturalHeight); } return [...new Set(out)]; });
    ok(sizes.length === 1 && sizes[0] === '1920x1080', '每一張都是 1920×1080', sizes);
    ok(!/Author|Creator|Canva/i.test(fs.readFileSync(path.join(__dirname, '..', 'elta.html'), 'utf8')), '網頁裡沒有原始檔的中繼資料');
    await p.close();
  }
  /* 放在上課簡報裡 */
  const p = await (await b.newContext({ viewport: { width: 1288, height: 622 } })).newPage();
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto(B + 'class.html#elta', { waitUntil: 'load' });
  await p.waitForFunction(() => window.__deck && window.__deck.elta && document.querySelector('#elta iframe').dataset.ready === '1');
  const f = p.frames().find(x => /elta\.html\?embed=1/.test(x.url()));
  ok(!!f && await f.evaluate(() => document.body.classList.contains('bare') && getComputedStyle(document.querySelector('#bar')).display === 'none'), '入口頁的「外師」→ 上課簡報上面開外師簡報，只有畫面');
  ok(await p.evaluate(() => location.hash === '#s1' && window.__deck.cur === 0), '底下的上課簡報停在第 1 頁');
  await f.evaluate(() => window.__elta.show(49));
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(150);
  ok(await f.evaluate(() => window.__elta.cur) === 50 && await p.evaluate(() => window.__deck.elta && window.__deck.cur === 0 && window.__deck.step === 0), '按鍵是外師簡報在收，上課簡報沒有跟著動');
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => !window.__deck.elta && document.querySelector('#elta').hidden && window.__deck.cur === 0), '第 50 頁再按一下：外師簡報收起來，接到上課簡報第 1 頁');
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => window.__deck.cur > 0 || window.__deck.step > 0), '之後的按鍵是上課簡報在收');
  await p.evaluate(() => window.__deck.go(0, 0)); await p.keyboard.press('a'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => window.__deck.elta), '按 A 再打開');
  await p.keyboard.press('Escape'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => !window.__deck.elta), '按 Esc 關掉');
  await p.goto(B + 'index.html', { waitUntil: 'load' });
  ok(await p.evaluate(() => { const a = document.querySelector('a.go.g0'); const big = document.querySelector('.big').getBoundingClientRect(); return !!a && /class\.html#elta$/.test(a.href) && /20 分鐘/.test(a.textContent) && [...document.querySelectorAll('.big > *')].every(e => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 && r.width > 120; }) && big.bottom <= innerHeight + 1; }), '入口頁：有「外師」那一格，五格都在一個畫面裡');
  /* 全螢幕：第一下只做全螢幕、不換頁；放在上課簡報裡時全螢幕的是上課簡報的視窗（自動測試要 ELTA_FS=true 才做） */
  {
    const c = await b.newContext({ viewport: { width: 1288, height: 622 } }); await c.addInitScript(() => { window.ELTA_FS = true; });
    const q = await c.newPage(); q.on('pageerror', e => errs.push(String(e)));
    await q.goto(B + 'class.html#elta', { waitUntil: 'load' });
    await q.waitForFunction(() => window.__deck && window.__deck.elta && document.querySelector('#elta iframe').dataset.ready === '1');
    const g = q.frames().find(x => /elta\.html\?embed=1/.test(x.url()));
    const can = await g.evaluate(() => !!(parent.document.fullscreenEnabled));
    if (!can) console.log('     這個瀏覽器不能全螢幕：全螢幕那幾項沒有測');
    else {
      ok(await g.evaluate(() => !document.querySelector('#fshint').hidden && /全螢幕/.test(document.querySelector('#fshint').textContent)), '還沒全螢幕：第 1 頁下面有「按一下：全螢幕」');
      await q.mouse.click(900, 300); await q.waitForTimeout(600);
      ok(await q.evaluate(() => document.fullscreenElement === document.documentElement) && await g.evaluate(() => window.__elta.cur) === 1, '第一下：上課簡報的視窗全螢幕，外師簡報還在第 1 頁');
      ok(await g.evaluate(() => document.querySelector('#fshint').hidden), '全螢幕以後提示不見了');
      await q.mouse.click(900, 300); await q.waitForTimeout(200);
      ok(await g.evaluate(() => window.__elta.cur) === 2 && await q.evaluate(() => !!document.fullscreenElement), '第二下才是下一頁，仍然全螢幕');
      await g.evaluate(() => window.__elta.show(50)); await q.keyboard.press('ArrowRight'); await q.waitForTimeout(300);
      ok(await q.evaluate(() => !window.__deck.elta && !!document.fullscreenElement), '播完接到上課簡報：還是全螢幕');
    }
    await q.close();
    const q2 = await c.newPage(); q2.on('pageerror', e => errs.push(String(e)));
    await q2.goto(B + 'elta.html', { waitUntil: 'load' });
    if (can) {
      await q2.keyboard.press('ArrowRight'); await q2.waitForTimeout(600);
      ok(await q2.evaluate(() => !!document.fullscreenElement && window.__elta.cur === 1 && document.body.classList.contains('bare')), '單獨開：第一下（按鍵）全螢幕、上方列收起來、還在第 1 頁');
      await q2.keyboard.press('ArrowRight'); await q2.waitForTimeout(200);
      ok(await q2.evaluate(() => window.__elta.cur === 2), '單獨開：第二下才換頁');
    }
    await q2.goto(B + 'elta.html?fs=0', { waitUntil: 'load' }); await q2.keyboard.press('ArrowRight'); await q2.waitForTimeout(200);
    ok(await q2.evaluate(() => window.__elta.cur === 2 && !document.fullscreenElement && document.querySelector('#fshint').hidden), '?fs=0：不做全螢幕，第一下就換頁');
    await c.close();
  }
  ok(errs.length === 0, '沒有頁面錯誤', errs);
  await b.close();
  console.log(bad ? `\n${bad} FAILED` : '\nALL OK  elta'); process.exit(bad ? 1 : 0);
})();
