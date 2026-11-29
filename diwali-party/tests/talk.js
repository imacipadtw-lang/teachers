/* 說課簡報 talk.html 的自動測試
 *   在倉庫根目錄：python3 -m http.server 8791 &
 *   node diwali-party/tests/talk.js            （加 SHOTS=資料夾 會把每一頁存成圖）
 * 檢查：只按「下一步」能從第一頁走到最後一頁；每一頁的文字都在畫面內；
 * 第 7 頁的教具真的在簡報裡跑、而且示範不會寫進上課紀錄；QR code 有產生；
 * 講稿視窗每一頁都有內容，並且會跟著簡報換頁。
 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8791/diwali-party';
const SHOTS = process.env.SHOTS || '';
const fail = [];
const ok = (c, m) => { if (!c) fail.push(m); };

(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errs = [], audio = [];
  p.on('pageerror', e => errs.push('' + e));
  p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push('console: ' + m.text()); });
  p.on('request', r => { const u = r.url(); if (/\/voice\/.+\.mp3/.test(u)) audio.push(u.split('/').pop()); });
  await p.goto(BASE + '/talk.html', { waitUntil: 'networkidle' });
  await p.waitForTimeout(600);
  const n = await p.evaluate(() => window.__talk.n);
  ok(n === 15, `應該有 15 頁，實際 ${n}`);

  // 1. 一路按下一步
  let presses = 0, seen = new Set([0]);
  const labIndex = await p.evaluate(() => [...document.querySelectorAll('.slide')].findIndex(s => s.dataset.id === 'lab'));
  const before = await p.evaluate(() => JSON.stringify(Object.assign({}, localStorage)));
  for (let guard = 0; guard < 80; guard++) {
    const st = await p.evaluate(() => ({ cur: window.__talk.cur, step: window.__talk.step, max: window.__talk.max(window.__talk.cur) }));
    if (st.step === st.max) {
      // 這一頁走完了：檢查版面，存圖
      await p.waitForTimeout(st.cur === 0 || st.cur === n - 1 ? 2600 : 1700);
      const over = await p.evaluate(() => {
        const sl = document.querySelector('.slide.on'), R = document.getElementById('stage').getBoundingClientRect(), bad = [];
        sl.querySelectorAll('h1,h2,h3,p,span,b,figcaption,q,.col,.bt,.frame,#qr').forEach(e => {
          if (e.closest('aside') || e.classList.contains('sr')) return;
          const r = e.getBoundingClientRect(); if (!r.width || !r.height) return;
          if (getComputedStyle(e).opacity === '0') return;
          if (r.left < R.left - 2 || r.right > R.right + 2 || r.top < R.top - 2 || r.bottom > R.bottom + 2)
            bad.push((e.className || e.tagName) + ' ' + (e.textContent || '').trim().slice(0, 14));
        });
        return bad;
      });
      ok(!over.length, `第 ${st.cur + 1} 頁有東西超出畫面：${over.join(' | ')}`);
      if (st.cur === labIndex) {
        await p.waitForTimeout(4500);   // 轉盤轉完
        const lab = await p.evaluate(() => { const d = document.getElementById('labfr').contentWindow.document;
          return { live: window.__talk.lab, word: (d.querySelector('#sp-word') || {}).textContent || '' }; });
        ok(lab.live, '第 7 頁：教具沒有在簡報裡載入');
        ok(lab.word && lab.word !== 'Ready?', `第 7 頁：按下一步後轉盤沒有轉（畫面上是「${lab.word}」）`);
        const after = await p.evaluate(() => JSON.stringify(Object.assign({}, localStorage)));
        ok(after === before, '第 7 頁：示範的結果被寫進了上課紀錄（localStorage 變了）');
      }
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'talk-' + String(st.cur + 1).padStart(2, '0') + '.png') });
      if (st.cur === n - 1) break;
    }
    await p.keyboard.press('ArrowRight'); presses++;
    await p.waitForTimeout(st.cur === labIndex ? 900 : 420);
    seen.add(await p.evaluate(() => window.__talk.cur));
  }
  ok(seen.size === n, `只按下一步應該經過 ${n} 頁，實際 ${seen.size}`);
  ok(audio.includes('s_apple.mp3') && audio.includes('s_rice.mp3'), `第 4 頁沒有播 apples／rice：${audio.join(',')}`);
  ok(['zh_0.mp3', 'zh_1.mp3', 'zh_2.mp3', 'zh_3.mp3'].every(x => audio.includes(x)), '最後一頁沒有唸出「謝謝聆聽」');
  ok(await p.evaluate(() => !!document.querySelector('#qr img, #qr canvas')), 'QR code 沒有產生');
  ok(/lunch-box-lab\/index\.html#party$/.test(await p.textContent('#qurl')), 'QR code 的網址不是 Party Menu');
  // 往回按也回得去
  await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => window.__talk.cur) === n - 2, '按 ← 沒有回到前一頁');
  // ↓ 跳過一頁；5 分鐘版自動略過標了 data-long 的頁
  await p.evaluate(() => window.__talk.go(0)); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => window.__talk.cur) === 1, '按 ↓ 應該直接到下一頁');
  await p.evaluate(() => window.__talk.go(0)); await p.keyboard.press('s'); await p.waitForTimeout(200);
  const shortSeen = [0];
  for (let g = 0; g < 60; g++) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(120);
    const c = await p.evaluate(() => window.__talk.cur); if (shortSeen[shortSeen.length - 1] !== c) shortSeen.push(c);
    if (c === n - 1 && await p.evaluate(() => window.__talk.step === window.__talk.max(window.__talk.cur))) break; }
  ok(shortSeen.join(',') === '0,2,3,5,6,11,12,14', `5 分鐘版應該只講第 1、3、4、6、7、12、13、15 頁，實際走過 ${shortSeen.map(x => x + 1).join(',')}`);
  await p.keyboard.press('s'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => window.__talk.short) === false, '再按一次 S 應該回到完整版');
  ok(!errs.length, '簡報有錯誤：' + errs.join(' | '));
  console.log('walk ok  presses', presses);

  // 2. 講稿視窗
  const nt = await ctx.newPage(); const nerr = []; nt.on('pageerror', e => nerr.push('' + e));
  await nt.setViewportSize({ width: 560, height: 900 });
  await nt.goto(BASE + '/talk.html?notes', { waitUntil: 'networkidle' });
  const cards = await nt.$$eval('.nc', a => a.map(c => c.innerText.length));
  ok(cards.length === n && cards.every(x => x > 30), `講稿應該每一頁都有內容：${cards.join(',')}`);
  ok((await nt.$$eval('.qa', a => a.length)) >= 5, '講稿後面的「可能被問到的問題」不見了');
  ok((await nt.$$eval('#nskel li', a => a.length)) === n, '講稿最上面的骨架應該每一頁一行');
  await p.evaluate(() => window.__talk.go(3)); await nt.waitForTimeout(500);
  ok(await nt.evaluate(() => (document.querySelector('.nc.cur') || { dataset: {} }).dataset.i) === '3', '講稿沒有跟著簡報換頁');
  await nt.keyboard.press('ArrowRight'); await nt.waitForTimeout(400);
  ok(await p.evaluate(() => window.__talk.step) === 1, '在講稿視窗按 → 沒有帶動簡報');
  ok(await nt.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, '講稿在窄畫面會左右捲動');
  ok(!nerr.length, '講稿有錯誤：' + nerr.join(' | '));
  if (SHOTS) await nt.screenshot({ path: path.join(SHOTS, 'talk-notes.png') });

  // 3. 手機直接開，看到的是講稿
  const ph = await b.newPage({ viewport: { width: 390, height: 844 } });
  await ph.goto(BASE + '/talk.html', { waitUntil: 'networkidle' });
  ok(await ph.evaluate(() => document.body.classList.contains('notes')), '手機開啟時應該直接是講稿');
  ok(await ph.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, '手機上的講稿會左右捲動');
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('ALL OK  talk.html');
})();
