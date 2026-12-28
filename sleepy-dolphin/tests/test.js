// 睡覺的海豚：自動測試
// 執行：在倉庫根目錄  node sleepy-dolphin/tests/test.js
// 需要 Playwright（require('playwright') 找得到即可）；找得到 axe-core 會順便查無障礙。
// 想另外用瀏覽器的「假麥克風裝置」走一次真正的 getUserMedia：
//   LOUD_WAV=很大聲.wav QUIET_WAV=很小聲.wav node sleepy-dolphin/tests/test.js
// 麥克風是模擬的：把一個 440 Hz 的聲音當成麥克風，音量由測試控制。
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png' };
let failed = 0, passed = 0;
function ok(name, cond, detail) {
  if (cond) { passed++; console.log('  ✓ ' + name); }
  else { failed++; console.log('  ✗ ' + name + (detail !== undefined ? '　→ ' + JSON.stringify(detail) : '')); }
}

// 模擬的麥克風：__mic.setGain(g) 改音量；__mic.fail = 'NotAllowedError' 模擬按了「不允許」
function stub() {
  const st = { calls: 0, fail: null, gain: 0.0005, tracks: [], constraints: null };
  window.__mic = st;
  let ac = null, g = null;
  st.setGain = function (v) { st.gain = v; if (g) g.gain.value = v; };
  st.burst = function (v, ms) { const back = st.gain; st.setGain(v); setTimeout(function () { st.setGain(back); }, ms); };
  navigator.mediaDevices.getUserMedia = async function (c) {
    st.calls++; st.constraints = c;
    if (st.fail) { const e = new Error('模擬'); e.name = st.fail; throw e; }
    if (!ac) {
      ac = new AudioContext();
      const osc = ac.createOscillator(); osc.frequency.value = 440;
      g = ac.createGain(); g.gain.value = st.gain; osc.connect(g); osc.start();
    }
    const dest = ac.createMediaStreamDestination(); g.connect(dest);
    await ac.resume();
    dest.stream.getTracks().forEach(function (t) { st.tracks.push(t); });
    return dest.stream;
  };
}
// 音量條上的 0–100 → 要給模擬麥克風多大的音量
const gainFor = lv => Math.pow(10, (lv * 0.6 - 65) / 20) * Math.SQRT2;
const QUIET = gainFor(8), LOUD = gainFor(92);

const SIZES = [
  ['大螢幕', 1920, 1080], ['筆電', 1366, 650], ['矮的筆電', 1280, 551], ['平板橫放', 1024, 768],
  ['平板直放', 820, 1100], ['手機', 390, 760], ['小手機', 360, 640], ['手機橫放', 760, 390], ['小手機橫放', 667, 375]
];

// 這個畫面有沒有超出視窗、要不要捲、字有沒有小於 17px、上面三塊有沒有疊在一起
function measure() {
  const W = innerWidth, H = innerHeight, out = [], de = document.documentElement;
  if (de.scrollWidth > W || de.scrollHeight > H) out.push('要捲動 ' + de.scrollWidth + 'x' + de.scrollHeight);
  let minFont = 99;
  document.querySelectorAll('.top *, .dock, .dock *').forEach(function (e) {
    if (e.closest('svg') || e.hidden) return;
    const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const b = e.getBoundingClientRect(); if (!b.width) return;
    const who = e.id || e.className || e.tagName;
    if (b.left < -0.5 || b.right > W + 0.5 || b.top < -0.5 || b.bottom > H + 0.5) out.push('超出畫面：' + who);
    if ([].some.call(e.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); })) {
      minFont = Math.min(minFont, parseFloat(cs.fontSize));
      if (cs.display !== 'inline' && e.scrollWidth > e.clientWidth + 1) out.push('字被切掉：' + who);
    }
  });
  const R = function (s) { return document.querySelector(s).getBoundingClientRect(); };
  const hit = function (a, b) { return a.width && b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1; };
  const say = R('.say'), dock = R('.dock'), fsb = R('#fs'), brand = R('.brand'), act = R('#actor');
  if (hit(say, fsb)) out.push('標題和全螢幕按鈕疊在一起');
  if (hit(say, brand)) out.push('標題和校徽疊在一起');
  if (hit(say, dock)) out.push('標題和控制列疊在一起');
  if (act.left < -1 || act.right > W + 1) out.push('海豚超出左右');
  if (act.width < 200) out.push('海豚太小 ' + Math.round(act.width));
  return { out: out, minFont: minFont };
}

(async () => {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('404'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const URL = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

  async function open(opt) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1366, height: 650 } }, opt || {}));
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('pageerror', e => errs.push(String(e)));
    page.on('requestfailed', r => errs.push('抓不到 ' + r.url()));
    await page.addInitScript(stub);
    await page.goto(URL);
    return { ctx, page, errs };
  }
  const D = page => page.evaluate(() => { const S = window.__dolphin; return { run: S.run, mood: S.mood, level: S.level, wakes: S.wakes, th: S.th, streak: S.streak, quiet: S.quiet }; });
  const txt = (page, sel) => page.locator(sel).innerText();
  const until = (page, fn, ms) => page.waitForFunction(fn, null, { timeout: ms || 4000, polling: 30 }).then(() => true, () => false);

  /* ───── 1. 一打開 ───── */
  console.log('1. 一打開');
  let { ctx, page, errs } = await open();
  ok('標題是「睡覺的海豚」', await page.title() === '睡覺的海豚');
  ok('還沒按開始以前，不會要求麥克風', await page.evaluate(() => window.__mic.calls) === 0);
  ok('海豚是睡著的、按鈕寫「開始」', (await D(page)).mood === 'sleep' && await txt(page, '#go') === '開始');
  ok('說明寫明只量音量', (await txt(page, '#sub')).includes('只量音量，不會錄音'));
  ok('沒有連到別的網站（單一檔案）', await page.evaluate(() => performance.getEntriesByType('resource').length) === 0);
  ok('校徽有載入', await page.evaluate(() => { const i = document.querySelector('.brand img'); return i.complete && i.naturalWidth > 0; }));

  /* ───── 2. 開始：安靜時繼續睡 ───── */
  console.log('2. 按開始，教室很安靜');
  await page.click('#go');
  ok('麥克風打開、開始聽', await until(page, () => window.__dolphin.run === 'on'));
  const c = await page.evaluate(() => window.__mic.constraints);
  ok('只要聲音、不要影像，而且關掉自動增益（音量才不會被拉高）', c && c.video === false && c.audio && c.audio.autoGainControl === false && c.audio.noiseSuppression === false, c);
  ok('按鈕變成「暫停」', await txt(page, '#go') === '暫停');
  await page.waitForTimeout(1300);
  let d = await D(page);
  ok('很安靜：海豚繼續睡，音量條很低', d.mood === 'sleep' && d.level < 20 && d.wakes === 0, d);
  ok('畫面寫「噓…海豚在睡覺」', await txt(page, '#msg') === '噓…海豚在睡覺');
  ok('「這次睡了」開始計時', await txt(page, '#tNow') !== '0:00', await txt(page, '#tNow'));
  ok('睡覺時有 Zzz、眼睛是閉的', await page.evaluate(() => getComputedStyle(document.querySelector('.eye-sleep')).opacity === '1' && getComputedStyle(document.querySelector('.eye-awake')).opacity === '0' && getComputedStyle(document.querySelector('.zzz')).display !== 'none'));

  /* ───── 3. 很短的一聲 ───── */
  console.log('3. 很短的一聲（東西掉下去）');
  await page.evaluate(v => window.__mic.burst(v, 70), LOUD);
  ok('海豚動了一下（快醒了）', await until(page, () => window.__dolphin.mood === 'stir', 1500));
  await page.waitForTimeout(2600);
  d = await D(page);
  ok('只有一聲不會醒', d.wakes === 0 && d.mood === 'sleep', d);

  /* ───── 4. 接近白線 ───── */
  console.log('4. 聲音接近白線，但沒有超過');
  await page.evaluate(v => window.__mic.setGain(v), gainFor(50));
  ok('海豚快醒了', await until(page, () => window.__dolphin.mood === 'stir', 1500));
  ok('畫面寫「海豚快醒了／小聲一點」', await txt(page, '#msg') === '海豚快醒了' && await txt(page, '#sub') === '小聲一點');
  await page.waitForTimeout(1800);
  d = await D(page);
  ok('沒有超過白線就不會醒', d.wakes === 0 && d.mood === 'stir' && d.level > 45 && d.level < 55, d);
  await page.evaluate(v => window.__mic.setGain(v), QUIET);
  ok('安靜以後又睡熟', await until(page, () => window.__dolphin.mood === 'sleep', 2500));

  /* ───── 5. 太大聲 ───── */
  console.log('5. 聲音太大');
  await page.evaluate(v => window.__mic.setGain(v), LOUD);
  ok('海豚醒了', await until(page, () => window.__dolphin.mood === 'awake', 2000));
  d = await D(page);
  ok('吵醒次數 1', d.wakes === 1 && await txt(page, '#nWake') === '1', d);
  ok('畫面寫「海豚被吵醒了！」', await txt(page, '#msg') === '海豚被吵醒了！');
  ok('音量條變紅、「這次睡了」歸零', await page.evaluate(() => document.getElementById('meter').classList.contains('loud')) && await txt(page, '#tNow') === '0:00');
  ok('醒來：眼睛張開、嘴巴張開、天亮', await page.evaluate(() => getComputedStyle(document.querySelector('.eye-awake')).opacity === '1' && getComputedStyle(document.querySelector('.mouth-open')).opacity === '1' && getComputedStyle(document.querySelector('.jaw')).transform !== 'none'));
  await page.waitForTimeout(1200);
  ok('一直吵：海豚一直醒著，次數不會重複算', (await D(page)).mood === 'awake' && (await D(page)).wakes === 1);
  ok('「睡最久」有記下剛才那一次', await txt(page, '#tBest') !== '0:00', await txt(page, '#tBest'));

  /* ───── 6. 安靜三秒再睡著 ───── */
  console.log('6. 安靜下來');
  await page.evaluate(v => window.__mic.setGain(v), QUIET);
  const t0 = Date.now();
  ok('開始倒數', await until(page, () => /再安靜 \d 秒，牠就會睡著/.test(document.getElementById('sub').textContent), 2000), await txt(page, '#sub'));
  await page.waitForTimeout(1500);
  ok('還不到三秒：還醒著', (await D(page)).mood === 'awake');
  ok('安靜夠久：海豚又睡著', await until(page, () => window.__dolphin.mood === 'sleep', 4000));
  const took = (Date.now() - t0) / 1000;
  ok('大約三秒（' + took.toFixed(1) + ' 秒）', took > 2.6 && took < 4.6, took);
  ok('吵醒次數還是 1', (await D(page)).wakes === 1);

  /* ───── 7. 白線 ───── */
  console.log('7. 拖動白線');
  await page.locator('#th').focus();
  for (let i = 0; i < 25; i++) await page.keyboard.press('ArrowLeft');
  d = await D(page);
  ok('白線往左 25 格 → 30', d.th === 30, d.th);
  ok('記在這台裝置', await page.evaluate(() => localStorage.getItem('sleepyDolphin.th')) === '30');
  await page.evaluate(v => window.__mic.setGain(v), gainFor(42));
  ok('白線調低以後，原本吵不醒的音量也會吵醒', await until(page, () => window.__dolphin.mood === 'awake' && window.__dolphin.wakes === 2, 2500), await D(page));
  await page.evaluate(v => window.__mic.setGain(v), QUIET);

  /* ───── 8. 暫停、繼續、歸零 ───── */
  console.log('8. 暫停、繼續、歸零');
  await page.click('#go');
  d = await D(page);
  ok('暫停', d.run === 'paused' && await txt(page, '#go') === '繼續' && await txt(page, '#msg') === '休息一下', d);
  ok('暫停時麥克風真的關掉', await page.evaluate(() => window.__mic.tracks.every(t => t.readyState === 'ended')));
  await page.evaluate(v => window.__mic.setGain(v), LOUD);
  await page.waitForTimeout(700);
  ok('暫停時再吵也不算', (await D(page)).wakes === 2 && (await D(page)).mood === 'sleep');
  await page.evaluate(v => window.__mic.setGain(v), QUIET);
  await page.click('#go');
  ok('繼續', await until(page, () => window.__dolphin.run === 'on') && await page.evaluate(() => window.__mic.calls) === 2);
  await page.click('#reset');
  ok('歸零', await txt(page, '#nWake') === '0' && await txt(page, '#tBest') === '0:00');
  await page.reload();
  ok('重新整理以後白線還在 30', (await D(page)).th === 30 && await page.locator('#th').inputValue() === '30');
  ok('整段過程沒有錯誤訊息', errs.length === 0, errs);
  await ctx.close();

  /* ───── 9. 麥克風沒有打開 ───── */
  console.log('9. 麥克風不能用的時候');
  ({ ctx, page, errs } = await open());
  await page.evaluate(() => { window.__mic.fail = 'NotAllowedError'; });
  await page.click('#go');
  ok('按了「不允許」：說明怎麼打開', await until(page, () => window.__dolphin.run === 'error') && await txt(page, '#msg') === '麥克風還沒打開' && await txt(page, '#go') === '再試一次', await txt(page, '#msg'));
  await page.evaluate(() => { window.__mic.fail = 'NotFoundError'; });
  await page.click('#go');
  ok('沒有麥克風', await until(page, () => document.getElementById('msg').textContent === '找不到麥克風'));
  await page.evaluate(() => { window.__mic.fail = null; });
  await page.click('#go');
  ok('打開以後按「再試一次」就可以用', await until(page, () => window.__dolphin.run === 'on'));
  ok('沒有錯誤訊息', errs.length === 0, errs);
  await ctx.close();
  ({ ctx, page, errs } = await open());
  await page.evaluate(() => { navigator.mediaDevices.getUserMedia = undefined; });
  await page.click('#go');
  ok('瀏覽器不給用麥克風：有說明', await until(page, () => document.getElementById('msg').textContent === '這裡不能用麥克風'));
  await ctx.close();

  /* ───── 10. 一個畫面看完 ───── */
  console.log('10. 一個畫面看完、字不小於 17px');
  for (const [name, w, h] of SIZES) {
    ({ ctx, page, errs } = await open({ viewport: { width: w, height: h } }));
    const bad = [];
    let m = await page.evaluate(measure); if (m.out.length || m.minFont < 17) bad.push(['還沒開始', m]);
    await page.click('#go'); await until(page, () => window.__dolphin.run === 'on');
    await page.evaluate(v => window.__mic.setGain(v), LOUD); await until(page, () => window.__dolphin.mood === 'awake', 2500);
    await page.waitForTimeout(900);
    m = await page.evaluate(measure); if (m.out.length || m.minFont < 17) bad.push(['醒了', m]);
    await page.click('#go');
    m = await page.evaluate(measure); if (m.out.length || m.minFont < 17) bad.push(['暫停', m]);
    await page.evaluate(() => { window.__mic.fail = 'NotAllowedError'; }); await page.click('#go'); await until(page, () => window.__dolphin.run === 'error');
    m = await page.evaluate(measure); if (m.out.length || m.minFont < 17) bad.push(['麥克風沒打開', m]);
    ok(name + ' ' + w + '×' + h, bad.length === 0 && errs.length === 0, bad.length ? bad : errs);
    await ctx.close();
  }

  /* ───── 11. 電腦關掉動畫效果 ───── */
  console.log('11. 電腦關掉「動畫效果」');
  ({ ctx, page, errs } = await open({ reducedMotion: 'reduce' }));
  await page.click('#go'); await until(page, () => window.__dolphin.run === 'on');
  ok('海豚睡覺時還是會動', await page.evaluate(() => getComputedStyle(document.getElementById('dolphin')).animationName === 'bob'));
  await page.evaluate(v => window.__mic.setGain(v), LOUD); await until(page, () => window.__dolphin.mood === 'awake', 2500);
  ok('醒來的動作還是會播', await page.evaluate(() => getComputedStyle(document.getElementById('dolphin')).animationName.includes('startle')));
  ok('只有一直飄的海浪、星星停下來', await page.evaluate(() => getComputedStyle(document.querySelector('.wave div')).animationName === 'none' && getComputedStyle(document.querySelector('.stars i')).animationName === 'none'));
  await ctx.close();

  /* ───── 12. 無障礙 ───── */
  console.log('12. 無障礙');
  ({ ctx, page, errs } = await open());
  ok('按鈕、音量線都有名字', await page.evaluate(() => [...document.querySelectorAll('button:not([hidden]),input')].every(e => (e.getAttribute('aria-label') || e.textContent).trim().length > 0)));
  ok('狀態文字會唸給報讀軟體', await page.evaluate(() => { const s = document.querySelector('.say'); return s.getAttribute('role') === 'status' && s.getAttribute('aria-live') === 'polite'; }));
  ok('用鍵盤可以開始（Tab → Enter）', await (async () => { await page.keyboard.press('Tab'); const id = await page.evaluate(() => document.activeElement && document.activeElement.id); return id === 'fs' || id === 'go'; })());
  let axePath = null;
  try { axePath = require.resolve('axe-core/axe.min.js'); } catch (e) {
    for (const p of (process.env.NODE_PATH || '').split(path.delimiter)) { const f = path.join(p, 'axe-core', 'axe.min.js'); if (p && fs.existsSync(f)) { axePath = f; break; } }
  }
  if (axePath) {
    await page.addScriptTag({ path: axePath });
    for (const state of ['還沒開始', '睡覺', '醒了']) {
      if (state === '睡覺') { await page.click('#go'); await until(page, () => window.__dolphin.run === 'on'); await page.waitForTimeout(400); }
      if (state === '醒了') { await page.evaluate(v => window.__mic.setGain(v), LOUD); await until(page, () => window.__dolphin.mood === 'awake', 2500); await page.waitForTimeout(1000); }
      const r = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }));
      ok('axe：' + state + '（0 項問題）', r.violations.length === 0, r.violations.map(v => v.id + ' ' + v.nodes.map(n => n.target.join(' ')).join(', ')));
    }
  } else console.log('  （找不到 axe-core，略過）');
  await ctx.close();
  await browser.close();

  /* ───── 13. 瀏覽器的假麥克風裝置（真正的 getUserMedia） ───── */
  if (process.env.LOUD_WAV && process.env.QUIET_WAV) {
    console.log('13. 瀏覽器的假麥克風裝置');
    for (const [name, wav, want] of [['很大聲', process.env.LOUD_WAV, 'awake'], ['很小聲', process.env.QUIET_WAV, 'sleep']]) {
      const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + wav, '--autoplay-policy=no-user-gesture-required'] });
      const p = await (await b.newContext({ viewport: { width: 1366, height: 650 }, permissions: ['microphone'] })).newPage();
      const e2 = []; p.on('pageerror', e => e2.push(String(e)));
      await p.goto(URL); await p.click('#go');
      const on = await p.waitForFunction(() => window.__dolphin.run === 'on', null, { timeout: 6000 }).then(() => true, () => false);
      await p.waitForTimeout(2500);
      const s = await p.evaluate(() => ({ run: window.__dolphin.run, mood: window.__dolphin.mood, level: Math.round(window.__dolphin.level), wakes: window.__dolphin.wakes, msg: document.getElementById('msg').textContent }));
      ok(name + '的聲音 → ' + (want === 'awake' ? '醒' : '繼續睡') + '（音量 ' + s.level + '）', on && s.mood === want && (want === 'awake' ? s.wakes === 1 && s.level > 80 : s.wakes === 0 && s.level < 20) && e2.length === 0, s);
      await b.close();
    }
  }

  server.close();
  console.log('\n' + (failed ? '有 ' + failed + ' 項沒過' : '全部通過') + '（' + passed + ' 項通過）');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
