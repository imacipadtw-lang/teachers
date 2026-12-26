/* 再練一次（boost.html）：貼上 Wordwall 結果 → 自動挑出錯最多的字 → 聽聲音戳氣球（115.12.26）
 *   倉庫根目錄開 python3 -m http.server 8791 之後：NODE_PATH=$(npm root -g) node diwali-party/tests/boost.js [存畫面的資料夾]
 * 貼上的字是照 Wordwall 結果頁「Results by question」的樣子自己打的（題號、中文、答對人數、答錯人數）。 */
const { chromium } = require('playwright');
const B = process.env.DP_URL || 'http://localhost:8791/diwali-party/', OUT = process.argv[2];
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const PASTE = 'Question\tCorrect\tIncorrect\n1\t\n米飯\t5\t1\n2\t\n奶油\t2\t4\n3\t\n蛋\t6\t0\n4\t\n漢堡\t4\t2\n5\t\n蛋糕\t6\t0\n6\t\n蘋果\t3\t3\n7\t\n麵\t5\t1\n8\t\n魚\t1\t5\n9\t\n水餃\t4\t2\n10\t\n雞肉\t6\t0\n';
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  for (const [w, h, n] of [[1288, 622, '筆電'], [1024, 690, 'iPad 橫'], [768, 950, 'iPad 直'], [1288, 558, '簡報裡']]) {
    const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { try { localStorage.setItem('dp.bgm', 'off'); } catch (e) { } });
    await p.goto(B + 'boost.html', { waitUntil: 'load' }); await p.waitForTimeout(500);
    const fit = () => p.evaluate(() => document.scrollingElement.scrollHeight <= innerHeight + 1 && document.scrollingElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('main:not([hidden]) *')].every(e => { const r = e.getBoundingClientRect(); return !r.width || (r.bottom <= innerHeight + 2 && r.right <= innerWidth + 2); }));
    ok(await fit(), n + '：選字那一頁一個畫面看完');
    ok(await p.isDisabled('#start'), n + '：還沒選字不能開始');
    await p.fill('#paste', PASTE); await p.waitForTimeout(200);
    const st = await p.evaluate(() => ({ sel: BOOST.state().sel, msg: document.getElementById('pmsg').textContent, tags: [...document.querySelectorAll('.w em:not([hidden])')].map(e => e.parentNode.dataset.id + e.textContent).join(' '), qr: !!document.querySelector('#qr img,#qr canvas') }));
    if (n === '筆電') { ok(JSON.stringify(st.sel) === JSON.stringify(['fish', 'cream', 'apple']), '貼上以後照答錯人數挑出前三個：' + st.sel.join(',')); ok(/讀到 10 題/.test(st.msg) && /fish錯 5 人/.test(st.tags) && !/egg/.test(st.tags), '每個字標出錯幾人，沒人錯的不標：' + st.tags); ok(st.qr, '有給平板掃的 QR code');
      ok(await p.evaluate((P) => { const t = document.getElementById('paste'); t.value = '米飯 1 5\n奶油 2 4\n蛋 3 3\n漢堡 3 3\n蛋糕 6 0'; t.dispatchEvent(new Event('input')); const a = BOOST.state().sel.join(','); t.value = P; t.dispatchEvent(new Event('input')); return a === 'rice,cream,egg,hamburger' && BOOST.state().sel.join(',') === 'fish,cream,apple'; }, PASTE), '第三名同分的一起選（最多四個）');
      ok(await p.evaluate(() => { const r = BOOST.parse('1 米飯 0 1\n3 蛋 2 4\n5 蛋糕 6 0'); return r.egg.no === 4 && r.cake.no === 0 && r.rice.no === 1; }), '「蛋」和「蛋糕」不會讀混'); }
    ok(await fit(), n + '：貼上以後還是一個畫面');
    if (OUT) await p.screenshot({ path: OUT + '/boost-setup-' + w + '.png' });
    await p.click('#start'); await p.waitForSelector('#play:not([hidden])'); await p.waitForTimeout(500);
    ok(/#w=fish,cream,apple$/.test(p.url()), n + '：遊戲的字寫在網址裡');
    ok(await fit(), n + '：遊戲一個畫面看完'); if (OUT) await p.screenshot({ path: OUT + '/boost-play-' + w + '.png' });
    if (n === '筆電') {
      const s0 = await p.evaluate(() => BOOST.state()); ok(s0.n === 6 && await p.$$eval('.bl', x => x.length) === 3, '三個字各出兩次，一次三個氣球');
      /* 先戳錯一個：不加分、可以再選；再戳對的 */
      const wrongId = await p.evaluate(() => [...document.querySelectorAll('.bl')].map(x => x.dataset.id).find(id => id !== BOOST.state().cur));
      await p.click('.bl[data-id="' + wrongId + '"]', { force: true }); await p.waitForTimeout(150); ok(/再聽一次/.test(await p.textContent('#cheer')) && (await p.evaluate(() => BOOST.state().right)) === 0, '戳錯：提示再聽一次、不加分');
      for (let i = 0; i < 6; i++) { const id = await p.evaluate(() => BOOST.state().cur); await p.click('.bl[data-id="' + id + '"]', { force: true }); await p.waitForTimeout(1300); }
      await p.waitForSelector('#done:not([hidden])', { timeout: 4000 }); ok(/第一次就戳對 5 ／ 6/.test(await p.textContent('#dttl')), '結束：第一次就對的有幾題（' + (await p.textContent('#dttl')) + '）'); ok(await fit(), '結束那一頁一個畫面');
      ok(await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('dp.boost.v1')); return o.right === 5 && o.total === 6; }), '成績記在這台裝置');
      await p.click('#again'); await p.waitForSelector('#play:not([hidden])'); ok((await p.evaluate(() => BOOST.state().qi)) === 0, '再玩一次從頭開始');
    }
    await c.close();
  }
  ok(!errs.length, '沒有頁面錯誤 ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(bad ? 'FAILED ' + bad : 'ALL OK  boost'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
