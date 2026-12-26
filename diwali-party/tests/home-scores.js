/* 學生入口的成績標示、每一頁校徽下面的 HOME、背景音樂的開關（115.12.26）
 *   倉庫根目錄開 python3 -m http.server 8791 之後：NODE_PATH=$(npm root -g) node diwali-party/tests/home-scores.js
 * 1. 學生入口：做過的每一格右上角寫出成績（繪本讀到第幾頁、Wordwall 做過了、聽歌答對幾題、錄音站幾顆星、轉一轉幾個字），沒做的不寫；
 *    四種大小都一個畫面看完，成績不壓到字，HOME 不壓到第一格。
 * 2. 每一頁左上角校徽下面有 HOME：學生的頁面回學生入口，老師的頁面回觀課入口頁；不壓到別的字和按鈕；學生入口自己那一顆按了不會跳走。
 * 3. 背景音樂：有 🎵 開關，點畫面以後開始，播示範語音時變小聲、播完回來；關掉會記住。九首都算一次，不可以破音、不可以沒聲音。
 * 名字用假的。 */
const { chromium } = require('playwright');
const B = process.env.DP_URL || 'http://localhost:8791/diwali-party/';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  const seed = () => { try { localStorage.setItem('dp.me', '"1"'); localStorage.setItem('dp.book.v1', JSON.stringify({ page: 8 })); localStorage.setItem('dp.ww', JSON.stringify({ at: 1 })); localStorage.setItem('dp.song.v1', JSON.stringify({ right: 6, total: 8 }));
    localStorage.setItem('dp.rec.sum', JSON.stringify({ n: 3, stars: 9, max: 9 })); localStorage.setItem('lunchboxlab.v1', JSON.stringify({ party: { foods: ['rice', 'naan', 'cake'], at: Date.now() }, boxes: { rice: 2, cake: 3, egg: 1 } })); localStorage.setItem('lunchboxlab.names.v1', JSON.stringify({ 1: '測試甲' })); } catch (e) { } };
  /* 1. 學生入口 */
  for (const [w, h, n] of [[1288, 622, '筆電'], [1024, 690, 'iPad 橫'], [768, 950, 'iPad 直'], [390, 760, '手機']]) {
    const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(seed);
    await p.goto(B + 'kids.html', { waitUntil: 'load' }); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { const R = e => e.getBoundingClientRect(), hit = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom), o = {};
      o.fit = document.scrollingElement.scrollHeight <= innerHeight && document.scrollingElement.scrollWidth <= innerWidth; o.home = R(document.getElementById('tchome')).bottom <= R(document.getElementById('g1')).top + 1 && R(document.getElementById('tchome')).left >= 0;
      o.sc = [1, 2, 3, 4, 5].map(i => { const e = document.getElementById('sc' + i); return e.hidden ? '' : e.textContent; });
      o.over = [1, 2, 3, 4, 5].some(i => { const e = R(document.getElementById('sc' + i)); return ['i', 'b', 'span'].some(t => { const el = document.querySelector('#g' + i + ' ' + t); if (t === 'i') return hit(e, R(el)); const g = document.createRange(); g.selectNodeContents(el); return [...g.getClientRects()].some(x => hit(e, x)); }); }); return o; });
    ok(r.fit, n + '：一個畫面看完'); ok(r.home, n + '：HOME 在畫面裡、不壓到第一格'); ok(!r.over, n + '：成績不壓到號碼和字');
    if (n === '筆電') { ok(/讀完了/.test(r.sc[0]) && /做過了.*Wordwall/.test(r.sc[1]) && /6／8/.test(r.sc[2]) && /★ 9／9.*3 句/.test(r.sc[3]) && /2／11/.test(r.sc[4]), '五格的成績都寫出來：' + r.sc.join('｜'));
      ok(await p.evaluate(() => { localStorage.removeItem('dp.song.v1'); KidsScores(); return document.getElementById('sc3').hidden; }), '沒做的那一格不寫成績');
      const u = p.url(); await p.click('#tchome'); await p.waitForTimeout(300); ok(p.url() === u && await p.getAttribute('#tchome', 'aria-current') === 'page', '學生入口的 HOME 按了不會跳走');
      ok(await p.evaluate(() => sessionStorage.getItem('dp.home')) === 'kids', '這個分頁記得主頁是學生入口');
      /* 3. 背景音樂 */
      ok(await p.evaluate(() => { const x = document.getElementById('bgm-b'); return !!x && !!x.closest('#tcmark') && x.getAttribute('aria-pressed') === 'true'; }), '🎵 開關排在 HOME 旁邊，預設是開');
      const lv = await p.evaluate(async () => { const o = {}; for (const k of Object.keys(BGM.themes)) { const x = (await BGM._render(k, 10)).getChannelData(0); let pk = 0, s = 0, q = 1; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > pk) pk = a; s += x[i] * x[i]; } for (let j = 1; j < 9; j++) { let e = 0; for (let i = j * 44100; i < (j + 1) * 44100; i++) e += x[i] * x[i]; q = Math.min(q, Math.sqrt(e / 44100)); } o[k] = [pk, 20 * Math.log10(Math.sqrt(s / x.length)), q]; } return o; });
      ok(Object.keys(lv).length === 9 && Object.values(lv).every(v => v[0] < 0.5 && v[1] > -45 && v[1] < -24 && v[2] > 0.002), '九首都有聲音、不破音、比說話小聲：' + Object.entries(lv).map(([k, v]) => k + ' ' + v[1].toFixed(0) + 'dB').join(' '));
      await p.mouse.click(900, 40); await p.waitForTimeout(2300); let s = await p.evaluate(() => BGM._state()); ok(s.started && s.ac === 'running' && s.playing && s.level === 1, '點畫面以後開始放（' + s.theme + '）');
      await p.evaluate(() => { window.__a = new Audio('voice/c17.mp3'); return __a.play().catch(() => { }); }); await p.waitForTimeout(450); s = await p.evaluate(() => BGM._state()); ok(s.level < 0.3, '播示範語音時變小聲');
      await p.evaluate(() => __a.pause()); await p.waitForTimeout(1300); s = await p.evaluate(() => BGM._state()); ok(s.level === 1, '語音停了就回來');
      await p.click('#bgm-b'); ok(await p.evaluate(() => localStorage.getItem('dp.bgm') === 'off' && !BGM.on()), '按 🎵 關掉，會記住'); await p.click('#bgm-b'); }
    await c.close();
  }
  /* 2. 每一頁的 HOME */
  for (const [pg, to, w, h] of [['record.html', 'kids.html', 1024, 690], ['song.html', 'kids.html', 1024, 690], ['links.html', 'index.html', 1024, 690], ['collect.html', 'index.html', 1024, 690], ['live.html', 'index.html', 1024, 690], ['script.html', 'index.html', 1288, 622], ['index.html', '#', 1024, 690]]) {
    const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); p.on('pageerror', e => errs.push(pg + ' ' + e.message)); await p.addInitScript(() => { try { localStorage.setItem('dp.me', '"1"'); } catch (e) { } });
    await p.goto(B + pg, { waitUntil: 'load' }); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { const h = document.getElementById('tchome'); if (!h) return null; const hr = h.getBoundingClientRect(), hits = [];
      document.querySelectorAll('h1,h2,p,a,button,li,span,b,input,select').forEach(e => { if (e === h || h.contains(e) || e.contains(h) || e.closest('#tcmark')) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return; const g = document.createRange(); g.selectNodeContents(e);
        [...g.getClientRects()].concat(/^(BUTTON|A|INPUT|SELECT)$/.test(e.tagName) ? [e.getBoundingClientRect()] : []).forEach(x => { if (x.width && x.height && !(x.right <= hr.left || x.left >= hr.right || x.bottom <= hr.top || x.top >= hr.bottom)) hits.push((e.textContent || '').trim().slice(0, 10)); }); });
      return { href: h.getAttribute('href'), text: h.textContent, in: hr.left >= 0 && hr.top >= 0 && hr.right <= innerWidth, hits: [...new Set(hits)].slice(0, 3), sx: document.scrollingElement.scrollWidth > innerWidth }; });
    ok(r && /HOME/.test(r.text) && (r.href || '').endsWith(to) && r.in, pg + '：有 HOME，回 ' + to); ok(r && !r.hits.length && !r.sx, pg + '：HOME 不壓到別的東西' + (r && r.hits.length ? '（' + r.hits.join('、') + '）' : ''));
    await c.close();
  }
  ok(!errs.length, '沒有頁面錯誤 ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(bad ? 'FAILED ' + bad : 'ALL OK  home-scores'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
