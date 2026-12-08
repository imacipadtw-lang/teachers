/* 動物拼字探險隊：自動測試（要 Playwright）。
   用法：node animal-spelling/tests/play.js [輸出截圖的資料夾]
   會實際把三關玩完（全對、每題點錯一次、每題用一次提示）、玩極速挑戰、檢查音檔與各種螢幕尺寸的版面。 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const URL_ = 'file://' + path.resolve(__dirname, '..', 'index.html');
const SHOTS = process.argv[2] || '';
let failed = 0, passed = 0;
function ok(cond, msg) { if (cond) { passed++; } else { failed++; console.log('  ✗ ' + msg); } }
async function shot(page, name) { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } }

async function open(browser, vp) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(URL_);
  return { ctx, page, errors };
}
async function start(page, cls, seat) {
  await page.click('#clsChips button:has-text("' + cls + '")');
  if (seat) await page.fill('#inSeat', seat);
  await page.click('#btnStart');
  await page.waitForSelector('#scrLearn.on');
}
/* 把目前這一題拼完。mode: perfect | wrong（每題先點錯一次）| hint（每題用一次提示） */
async function solve(page, mode) {
  await page.waitForFunction(() => window.__ASG.G && window.__ASG.G.q && !window.__ASG.G.q.done);
  let first = true;
  for (;;) {
    const st = await page.evaluate(() => { const q = window.__ASG.G.q; return q ? { done: q.done, need: q.done ? '' : q.w.charAt(q.blanks[q.pos]), tiles: q.tiles } : null; });
    if (!st || st.done) break;
    if (first && mode === 'wrong') {
      const bad = await page.evaluate((need) => { const t = [...document.querySelectorAll('#tray .tile')].find((b) => !b.disabled && b.dataset.c !== need); return t ? t.dataset.c : null; }, st.need);
      ok(bad, '找不到可以點錯的字母');
      await page.click('#tray .tile:not([disabled])[data-c="' + bad + '"]');
    }
    if (first && mode === 'hint') { await page.click('#btnHint'); first = false; continue; }
    first = false;
    await page.click('#tray .tile:not([disabled])[data-c="' + st.need + '"]');
  }
}
async function playAll(page, mode) {
  await page.click('#btnGo');
  for (let lv = 0; lv < 3; lv++) {
    await page.waitForSelector('#scrIntro.on');
    await page.click('#introGo');
    for (let i = 0; i < 8; i++) {
      await solve(page, mode);
      await page.click('#btnNext');
    }
  }
  await page.waitForSelector('#scrEnd.on');
  await page.waitForTimeout(1500);
  return page.evaluate(() => ({ score: +document.getElementById('endScore').textContent, who: document.getElementById('endWho').textContent, rank: document.getElementById('endRank').textContent,
    perfect: document.getElementById('stPerfect').textContent, zoo: document.getElementById('zooCount').textContent, board: document.querySelectorAll('#board li').length,
    review: document.querySelectorAll('#review button').length, recs: window.__ASG.DB.records.length }));
}

(async () => {
  const browser = await chromium.launch();

  /* 1. 開始畫面、班級必填、先聽一聽、三關全對 = 100 分 */
  {
    console.log('1 全對');
    const { ctx, page, errors } = await open(browser, { width: 1024, height: 768 });
    await shot(page, '01-start');
    await page.click('#btnQr'); await page.waitForSelector('#ovQr.on');
    ok(await page.evaluate(() => { const i = document.getElementById('qrImg'); return i.complete && i.naturalWidth > 0; }), 'QR Code 圖要載入');
    await shot(page, '01b-qr'); await page.click('#qrClose');
    await page.click('#btnStart');
    ok(await page.isVisible('#scrStart.on'), '沒填班級不應該進入遊戲');
    ok((await page.textContent('#startMsg')).includes('班級'), '沒填班級要有提示');
    await page.fill('#inCls', '   ');
    await page.click('#btnStart');
    ok(await page.isVisible('#scrStart.on'), '只打空白不算有填班級');
    await page.fill('#inCls', '');
    await start(page, '五甲', '7');
    ok((await page.textContent('#learnWho')) === '五甲 7 號', '先聽一聽要顯示班級座號');
    await page.click('.lcard[data-w="zebra"]');
    ok(await page.evaluate(() => window.__ASG.said.slice(-1)[0] === 'zebra'), '點卡片要播放 zebra');
    ok(await page.evaluate(() => document.getElementById('voice').src === window.__ASG.src.zebra), '播放器的音檔要是 zebra');
    await shot(page, '02-learn');
    await page.click('#btnGo');
    await page.waitForSelector('#scrIntro.on');
    await shot(page, '03-intro1');
    await page.click('#introGo');
    await page.waitForFunction(() => window.__ASG.G.q);
    await page.waitForTimeout(600);
    ok(await page.evaluate(() => window.__ASG.said.slice(-1)[0] === window.__ASG.G.q.w), '出題要自動播放這一題的單字');
    await shot(page, '04-play-l1');
    /* 回到開始再重來，確認離開的對話框 */
    await page.click('#btnHome'); await page.waitForSelector('#ovAsk.on'); await shot(page, '05-ask');
    await page.click('#askNo'); ok(await page.isVisible('#scrPlay.on'), '按繼續玩要留在遊戲');
    await page.click('#btnHome'); await page.click('#askYes'); ok(await page.isVisible('#scrStart.on'), '按離開要回到開始畫面');
    ok((await page.inputValue('#inCls')) === '五甲', '班級要記住');
    await page.click('#btnStart'); await page.waitForSelector('#scrLearn.on');
    const r = await playAll(page, 'perfect');
    ok(r.score === 100, '全對應該 100 分，實際 ' + r.score);
    ok(r.who === '五甲 7 號', '成績單班級座號：' + r.who);
    ok(r.perfect === '24 / 24', '一次拼對：' + r.perfect);
    ok(r.zoo.includes('8 / 8'), '動物園：' + r.zoo);
    ok(r.review === 0, '全對不應該有要再練習的字');
    ok(r.board === 1 && r.recs === 1, '排行榜應該有 1 筆');
    await shot(page, '10-end-100');
    await page.click('#btnCredits2'); await page.waitForSelector('#ovCredits.on'); await shot(page, '11-credits');
    ok((await page.textContent('#crBody')).includes('Dvortygirl') && (await page.textContent('#crBody')).includes('ElevenLabs'), '來源表要列出錄音者與 ElevenLabs');
    await page.click('#crClose');
    ok(errors.length === 0, '不應該有錯誤：' + errors.join(' | '));
    await ctx.close();
  }

  /* 2. 每題點錯一次：(2+3+4)×8+4 = 76；每題用一次提示也是 76 */
  for (const mode of ['wrong', 'hint']) {
    console.log('2 ' + mode);
    const { ctx, page, errors } = await open(browser, { width: 768, height: 1024 });
    await start(page, '六甲', '');
    const r = await playAll(page, mode);
    ok(r.score === 76, mode + ' 應該 76 分，實際 ' + r.score);
    ok(r.who === '六甲', '沒填座號只顯示班級：' + r.who);
    ok(r.perfect === '0 / 24', '一次拼對應該 0：' + r.perfect);
    ok(r.zoo.includes('0 / 8'), '動物園應該 0 隻：' + r.zoo);
    ok(r.review === 8, '8 個字都要列在再練習：' + r.review);
    if (mode === 'wrong') await shot(page, '12-end-76-portrait');
    /* 再玩一次，排行榜兩筆 */
    if (mode === 'wrong') {
      await page.click('#btnAgain'); await page.waitForSelector('#scrIntro.on');
      for (let lv = 0; lv < 3; lv++) { await page.waitForSelector('#scrIntro.on'); if (lv === 1) await shot(page, '06-intro2'); await page.click('#introGo'); for (let i = 0; i < 8; i++) { await solve(page, 'perfect'); if (lv === 2 && i === 0) { await page.waitForTimeout(700); await shot(page, '09-l3-done'); } await page.click('#btnNext'); } }
      await page.waitForSelector('#scrEnd.on');
      const n = await page.evaluate(() => document.querySelectorAll('#board li').length);
      ok(n === 2, '排行榜應該 2 筆：' + n);
      ok(await page.evaluate(() => document.querySelector('#board li').classList.contains('me')), '100 分那筆要排第一並標示');
    }
    ok(errors.length === 0, '不應該有錯誤：' + errors.join(' | '));
    await ctx.close();
  }

  /* 3. 點錯很多次：分數最低 0、不會變負的；連錯兩次正確字母會亮 */
  {
    console.log('3 最低分');
    const { ctx, page, errors } = await open(browser, { width: 1024, height: 768 });
    await start(page, '四甲', '12');
    await page.click('#btnGo'); await page.click('#introGo');
    await page.waitForFunction(() => window.__ASG.G.q);
    const need = await page.evaluate(() => { const q = window.__ASG.G.q; return q.w.charAt(q.blanks[q.pos]); });
    for (let i = 0; i < 6; i++) await page.click('#tray .tile:not([data-c="' + need + '"])');
    ok(await page.evaluate((c) => !!document.querySelector('#tray .tile.glow[data-c="' + c + '"]'), need), '連錯兩次後正確字母要亮起來');
    await solve(page, 'perfect');
    ok(await page.evaluate(() => window.__ASG.G.score === 0 && window.__ASG.G.results[0].got === 0), '這一題應該 0 分');
    /* 鍵盤輸入 */
    await page.click('#btnNext');
    await page.waitForFunction(() => window.__ASG.G.q && !window.__ASG.G.q.done);
    for (;;) {
      const c = await page.evaluate(() => { const q = window.__ASG.G.q; return q && !q.done ? q.w.charAt(q.blanks[q.pos]) : ''; });
      if (!c) break;
      await page.keyboard.press(c);
    }
    ok(await page.evaluate(() => window.__ASG.G.results.length === 2 && window.__ASG.G.results[1].perfect), '用鍵盤可以拼字');
    ok(errors.length === 0, '不應該有錯誤：' + errors.join(' | '));
    await ctx.close();
  }

  /* 4. 極速挑戰 */
  {
    console.log('4 極速挑戰');
    const { ctx, page, errors } = await open(browser, { width: 1024, height: 768 });
    await start(page, '五甲', '3');
    await playAll(page, 'perfect');
    await page.click('#btnSpeed');
    await page.waitForFunction(() => window.__ASG.G && window.__ASG.G.mode === 'speed' && window.__ASG.G.q);
    ok(await page.isHidden('#btnHint'), '極速挑戰沒有提示');
    for (let i = 0; i < 3; i++) { await solve(page, 'perfect'); if (i === 0) { await page.waitForTimeout(300); await shot(page, '13-speed'); } await page.waitForFunction((n) => window.__ASG.G.count === n + 1 && window.__ASG.G.q && !window.__ASG.G.q.done, i, { timeout: 5000 }); }
    await page.evaluate(() => { window.__ASG.G.t0 -= 59000; });
    await page.waitForSelector('#ovSpeed.on', { timeout: 5000 });
    ok((await page.textContent('#spNum')) === '3', '極速挑戰應該 3 個字：' + await page.textContent('#spNum'));
    await shot(page, '14-speed-result');
    await page.click('#spBack');
    ok(await page.isVisible('#scrEnd.on'), '回成績單');
    ok((await page.textContent('#speedLine')).includes('3'), '成績單要顯示極速挑戰紀錄');
    ok((await page.textContent('#endScore')) === '100', '極速挑戰不影響得分');
    ok(errors.length === 0, '不應該有錯誤：' + errors.join(' | '));
    await ctx.close();
  }

  /* 5. 音檔：八個都能解碼、長度合理 */
  {
    console.log('5 音檔');
    const { ctx, page } = await open(browser, { width: 800, height: 600 });
    const durs = await page.evaluate(async () => {
      const out = {};
      for (const o of window.__ASG.words) {
        out[o.w] = await new Promise((res) => { const a = new Audio(); a.onloadedmetadata = () => res(a.duration); a.onerror = () => res(-1); a.src = window.__ASG.src[o.w]; });
      }
      return out;
    });
    for (const [w, d] of Object.entries(durs)) ok(d > 0.6 && d < 1.6, w + ' 音檔長度 ' + d);
    console.log('  ' + JSON.stringify(durs));
    ok(Object.keys(durs).length === 8, '要有 8 個音檔');
    await ctx.close();
  }

  /* 6. 出題規則（每個字每一關各 300 次） */
  {
    console.log('6 出題規則');
    const { ctx, page } = await open(browser, { width: 800, height: 600 });
    const bad = await page.evaluate(() => {
      const A = window.__ASG, V = 'aeiou', bad = [];
      for (const o of A.words) for (const lv of [1, 2, 3, 4]) for (let k = 0; k < 300; k++) {
        const q = A.makeQuestion(o.w, lv), w = o.w, n = w.length, need = q.blanks.map((i) => w[i]);
        const tiles = q.tiles.slice(), rest = tiles.slice();
        for (const c of need) { const i = rest.indexOf(c); if (i < 0) bad.push(w + lv + ' 缺字母 ' + c); else rest.splice(i, 1); }
        if (rest.some((c) => need.includes(c))) bad.push(w + lv + ' 干擾字母和答案重複');
        if (new Set(rest).size !== rest.length) bad.push(w + lv + ' 干擾字母重複');
        const nd = lv === 1 ? 3 : lv === 4 ? 1 : 2;
        if (rest.length !== nd) bad.push(w + lv + ' 干擾字母數 ' + rest.length);
        if (lv === 1) {
          if (q.blanks.length !== (n <= 5 ? 1 : 2)) bad.push(w + ' L1 空格數 ' + q.blanks.length);
          if (q.blanks.includes(0)) bad.push(w + ' L1 不該挖第一個字母');
          if (!q.blanks.every((i) => V.includes(w[i]) || (w[i] === 'y' && i === n - 1))) bad.push(w + ' L1 只挖母音');
          if (!rest.every((c) => V.includes(c))) bad.push(w + ' L1 干擾字母要是母音');
        }
        if (lv === 2) {
          if (q.blanks.length !== Math.ceil(n / 2)) bad.push(w + ' L2 空格數 ' + q.blanks.length);
          if (!q.blanks.some((i) => V.includes(w[i])) || !q.blanks.some((i) => !V.includes(w[i]))) bad.push(w + ' L2 要有母音和子音');
        }
        if (lv >= 3 && q.blanks.length !== n) bad.push(w + lv + ' 要全部空格');
        if (lv >= 3 && tiles.filter((c, i) => true).join('').startsWith(w) && rest.length) bad.push(w + lv + ' 字母順序就是答案');
        if (String(q.blanks) !== String(q.blanks.slice().sort((a, b) => a - b))) bad.push(w + lv + ' 空格沒排序');
      }
      return [...new Set(bad)];
    });
    ok(bad.length === 0, '出題規則：' + bad.join('；'));
    ok(await page.evaluate(() => window.__ASG.levels.reduce((s, L) => s + L.pts * 8, 0) + 4 === 100), '滿分要是 100');
    await ctx.close();
  }

  /* 7. 各種螢幕：不會左右捲動，最長的字（elephant，第 3 關 10 個字母）整個畫面放得下 */
  {
    console.log('7 版面');
    const sizes = [[1024, 768, 'ipad-l'], [768, 1024, 'ipad-p'], [1180, 820, 'ipad-air-l'], [390, 844, 'phone-p'], [844, 390, 'phone-l'], [360, 640, 'small-p'], [1366, 768, 'laptop'], [1920, 1080, 'board']];
    for (const [w, h, name] of sizes) {
      const { ctx, page, errors } = await open(browser, { width: w, height: h });
      let over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      ok(over <= 0, name + ' 開始畫面左右捲動 ' + over);
      await start(page, '五甲', '25');
      over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      ok(over <= 0, name + ' 先聽一聽左右捲動 ' + over);
      await shot(page, 'size-' + name + '-learn');
      await page.click('#btnGo'); await page.click('#introGo');
      for (const lv of [1, 3]) {
        await page.evaluate((lv) => { const A = window.__ASG, G = A.G; G.lv = lv - 1; G.qi = 0; G.combo = 12; G.score = 96; G.order = ['elephant', 'monkey', 'lion', 'koala', 'horse', 'tiger', 'turtle', 'zebra']; G.q = { done: true, w: 'lion' }; }, lv);
        await page.evaluate(() => { document.getElementById('btnNext').hidden = false; });
        await page.evaluate(() => { const G = window.__ASG.G; G.qi = -1; });
        await page.click('#btnNext');
        await page.waitForFunction(() => window.__ASG.G.q && window.__ASG.G.q.w === 'elephant' && !window.__ASG.G.q.done);
        await page.waitForTimeout(450);
        const res = await page.evaluate(() => {
          const W = window.innerWidth, H = window.innerHeight, out = [];
          const chk = (sel) => document.querySelectorAll(sel).forEach((e) => { if (e.hidden || e.offsetParent === null) return; const r = e.getBoundingClientRect(); if (r.left < -0.5 || r.right > W + 0.5 || r.top < -0.5 || r.bottom > H + 0.5) out.push(sel + ' ' + Math.round(r.left) + ',' + Math.round(r.top) + ',' + Math.round(r.right) + ',' + Math.round(r.bottom)); });
          ['#word .ltr', '#tray .tile', '#btnSay', '#btnSlow', '#pic', '#btnHint', '#btnPeek', '.hud > *', '#srcTag'].forEach(chk);
          const t = document.querySelector('#tray .tile').getBoundingClientRect(), l = document.querySelector('#word .ltr').getBoundingClientRect();
          return { out: [...new Set(out)], tile: Math.round(t.width), ltr: Math.round(l.width), scrollW: document.documentElement.scrollWidth - W, scrollH: document.documentElement.scrollHeight - H };
        });
        ok(res.out.length === 0, name + ' L' + lv + ' 超出畫面：' + res.out.join('；'));
        ok(res.scrollW <= 0, name + ' L' + lv + ' 左右捲動 ' + res.scrollW);
        ok(res.scrollH <= 0, name + ' L' + lv + ' 上下要捲動 ' + res.scrollH);
        ok(res.tile >= 36, name + ' L' + lv + ' 字母按鈕太小 ' + res.tile);
        await shot(page, 'size-' + name + '-l' + lv);
      }
      ok(errors.length === 0, name + ' 不應該有錯誤：' + errors.join(' | '));
      await ctx.close();
    }
  }

  await browser.close();
  console.log(failed ? `\n${failed} 項失敗（${passed} 項通過）` : `\n全部通過（${passed} 項）`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
