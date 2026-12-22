// 用真的 Chromium（有畫面的模式）確認：分頁或瀏覽器關掉以後再還原，登入狀態不會跟著回來。
// tests/test.js 只能「模擬」（把時間往前撥、用上一頁做出同一種載入）；這一支是真的把分頁、瀏覽器關掉再還原。
// 資料全部是假的（tests/harness.js 的假名單、假密碼）。不在 run.sh 裡（要有畫面的瀏覽器，全部跑完約 4 分鐘）。
//
// 執行（在 exam-papers 資料夾）：
//   NODE_PATH=$(npm root -g) xvfb-run -a -s "-screen 0 1280x900x24" node tests/real-browser/restore.js
// 只跑其中幾種：在後面加名稱，例如 … restore.js tab-quick facts-tab
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const LONG = 70000, QUICK = 3000;                      // 超過一分鐘／馬上
const AWAY_RE = /這個分頁關閉或離開過，系統已經先登出/;
// how＝怎麼離開：close 關掉整個瀏覽器再打開（還原上次的分頁）｜tab 關掉分頁再「重新開啟已關閉的分頁」｜term 瀏覽器被系統結束再打開
//               back 同一個分頁換到別的網址再按上一頁｜away 同一個分頁換到別的網址再用網址開進來｜reload 重新整理
// expect＝回來以後應該是：in 還在登入狀態｜out 登入頁＋說明、分頁裡沒有登入憑證｜gone 登入頁、沒有說明｜notin 不是登入狀態、沒有登入憑證（有沒有說明都可以）
//                         facts 只看分頁的暫存（見下面）
// 每一種也核對瀏覽器回報的載入方式（NAV）：還原的分頁、上一頁是 back_forward，從別的網址開進來是 navigate，重新整理是 reload
const CASES = {
  'off-quick':    { how: 'close', wait: QUICK, off: true, expect: 'in', say: '對照：兩道檢查都關掉（awayMinutes、idleMinutes 都是 0）時，關掉瀏覽器再還原，登入會跟著回來' },
  'facts-close':  { how: 'close', wait: LONG, expect: 'facts', say: '關掉瀏覽器一分多鐘再還原，分頁的暫存：登入憑證還在、「網頁還開著」停在關掉以前、這一次載入是 back_forward' },
  'facts-tab':    { how: 'tab', wait: LONG, expect: 'facts', say: '關掉分頁一分多鐘再重新開啟，分頁的暫存：登入憑證還在、「網頁還開著」停在關掉以前、這一次載入是 back_forward' },
  'facts-term':   { how: 'term', wait: LONG, expect: 'facts', say: '瀏覽器被系統結束一分多鐘再還原，分頁的暫存：登入憑證還在、「網頁還開著」停在結束以前、這一次載入是 back_forward' },
  'close-long':   { how: 'close', wait: LONG, expect: 'out', say: '關掉瀏覽器，超過一分鐘才還原：回到登入頁' },
  'tab-long':     { how: 'tab', wait: LONG, expect: 'out', say: '關掉分頁，超過一分鐘才「重新開啟已關閉的分頁」：回到登入頁' },
  'term-long':    { how: 'term', wait: LONG, expect: 'out', say: '瀏覽器被系統結束（不是自己關的），超過一分鐘才還原：回到登入頁' },
  'close-quick':  { how: 'close', wait: QUICK, expect: 'out', say: '關掉瀏覽器，馬上還原：回到登入頁' },
  'tab-quick':    { how: 'tab', wait: QUICK, expect: 'out', say: '關掉分頁，馬上「重新開啟已關閉的分頁」：回到登入頁' },
  'back-quick':   { how: 'back', expect: 'out', say: '同一個分頁換到別的網址，馬上按「上一頁」回來：回到登入頁' },
  'away-quick':   { how: 'away', expect: 'out', say: '同一個分頁換到別的網址，馬上再用網址開進來：回到登入頁' },
  'reload-quick': { how: 'reload', expect: 'in', say: '重新整理：還在登入狀態（這一次載入是 reload）' },
  'logout-quick': { how: 'close', wait: QUICK, logout: true, expect: 'gone', say: '按了「登出」馬上關掉瀏覽器，再還原：不是登入狀態，分頁裡沒有登入憑證' },
  'logout-term':  { how: 'term', wait: QUICK, logout: true, expect: 'notin', say: '按了「登出」，瀏覽器馬上被系統結束，再還原：不是登入狀態，分頁裡沒有登入憑證' },
};
// 「看暫存」用的網頁：分頁被還原時，首頁先換成這一段，網站自己的程式不會執行，暫存就維持瀏覽器還原回來的樣子
const PROBE = '<!DOCTYPE html><meta charset="utf-8"><title>probe</title><body>probe<script>window.__facts = { tk: sessionStorage.getItem("tk") !== null, alive: Number(sessionStorage.getItem("alive")), seen: Number(sessionStorage.getItem("seen")), now: Date.now(), nav: (performance.getEntriesByType("navigation")[0] || {}).type };</script>';

if (process.argv[2] === '--one') one(process.argv[3], Number(process.argv[4])).catch(e => { console.log(JSON.stringify({ ERR: String(e && e.message || e).slice(0, 300) })); process.exit(1); });
else all(process.argv.slice(2));

function judge(name, r) {
  const c = CASES[name];
  if (!r || r.ERR) return [false, '沒有跑完：' + (r && r.ERR || '').slice(0, 200)];
  if (!r.restored) return [false, '瀏覽器沒有把分頁還原回來，這一種無法判斷'];
  if (c.expect === 'facts') {
    // 瀏覽器不是每寫一次就存到硬碟：被系統結束時，最後一兩次記的時間可能沒有存到，還原回來的會更舊一點（所以只要求不比最後讀到的舊太多）
    const f = r.facts || {}, age = f.now - f.alive, behind = r.lastAlive - f.alive;
    const ok = f.tk === true && f.nav === 'back_forward' && age > 60000 && behind <= 15000 && f.alive <= r.closedAt + 1500;
    return [ok, ok ? '「網頁還開著」停在 ' + Math.round(age / 1000) + ' 秒前' + (behind > 0 ? '；結束前最後 ' + Math.round(behind / 1000) + ' 秒記的沒有存到' : '') : JSON.stringify(r)];
  }
  const s = r.res || {};
  const nav = c.how === 'reload' ? 'reload' : c.how === 'away' || (c.how === 'back' && s.mark) ? 'navigate' : 'back_forward';   // 畫面被瀏覽器留著、原樣拿出來時沒有重新載入，回報的還是原本那一次
  if (s.nav !== nav) return [false, '瀏覽器回報的載入方式是 ' + s.nav + '，預期 ' + nav + '：' + JSON.stringify(s)];
  if (c.expect === 'in') { const ok = s.loggedIn && /老師$/.test(s.who); return [ok, ok ? '' : JSON.stringify(s)]; }
  if (c.expect === 'gone') { const ok = !s.loggedIn && !/\btk\b/.test(s.keys) && r.afterLogout === '' && s.msg === ''; return [ok, ok ? '' : JSON.stringify(r)]; }
  if (c.expect === 'notin') {
    const ok = !s.loggedIn && !/\btk\b/.test(s.keys) && s.who === '' && r.afterLogout === '';
    return [ok, ok ? (AWAY_RE.test(s.msg) ? '「登出」那一刻來不及存到硬碟，還原回來的暫存裡登入憑證又出現了；被「載入方式」那一道擋下' : '還原回來的暫存裡沒有登入憑證') : JSON.stringify(r)];
  }
  const ok = !s.loggedIn && AWAY_RE.test(s.msg) && s.keys === '' && s.who === '';
  return [ok, ok ? (c.how === 'back' ? (s.mark ? '瀏覽器把畫面留著、原樣拿出來的那一種' : '重新載入的那一種') : '') : JSON.stringify(s)];
}

function all(only) {
  const unknown = only.filter(n => !CASES[n]);
  if (unknown.length) { console.log('沒有這幾種：' + unknown.join('、') + '\n可以用的名稱：' + Object.keys(CASES).join('、')); process.exit(1); }
  const names = Object.keys(CASES).filter(n => !only.length || only.includes(n));
  const lines = {}; let next = 0, running = 0, bad = 0;
  console.log('真的瀏覽器：關掉以後再還原（' + names.length + ' 種，最多同時 6 種，約 4 分鐘）');
  const done = () => {
    names.forEach(n => console.log(lines[n]));
    console.log(bad ? '\n有 ' + bad + ' 種和預期不一樣' : '\n全部和預期一樣');
    process.exit(bad ? 1 : 0);
  };
  const pump = () => {
    while (running < 6 && next < names.length) {
      const i = next++, name = names[i]; running++;
      cp.execFile(process.execPath, [__filename, '--one', name, String(8871 + i * 10)], { timeout: 240000 }, (err, stdout) => {
        let r = null; try { r = JSON.parse(String(stdout).trim().split('\n').pop()); } catch (e) { r = { ERR: (err && err.message) || '沒有結果' }; }
        const [ok, note] = judge(name, r);
        if (!ok) bad++;
        lines[name] = (ok ? '  ✓ ' : '  ✗ ') + CASES[name].say + (note ? (ok ? '（' + note + '）' : '\n      ' + note) : '');
        running--;
        if (next >= names.length && running === 0) done(); else pump();
      });
    }
  };
  pump();
}

async function one(label, port) {
  const { chromium } = require('playwright');
  const { start } = require('../server.js');
  const { PASSWORD, pwFor } = require('../harness.js');
  const c = CASES[label];
  const S = start({ site: port, api: port + 1, echo: port + 2 });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'exam-restore-'));
  const EXT = path.join(__dirname, 'ext');
  const launch = () => chromium.launchPersistentContext(dir, {
    headless: false, viewport: null,
    args: ['--restore-last-session'].concat(c.how === 'tab' ? ['--disable-extensions-except=' + EXT, '--load-extension=' + EXT] : []),
    ignoreDefaultArgs: c.how === 'back' ? ['--disable-back-forward-cache'] : [],     // 「上一頁」那一種：讓瀏覽器照平常的做法把畫面留著
  });
  const sitePage = async ctx => { for (let i = 0; i < 80; i++) { const p = ctx.pages().find(x => x.url().startsWith(S.url)); if (p) return p; await sleep(250); } return null; };
  const settled = page => page.waitForFunction(() => { const g = id => document.getElementById(id); return g('loginVer') && g('loginVer').textContent !== '' && (!g('app').hidden || !g('loginBtn').disabled); }, null, { timeout: 20000 }).catch(() => { });
  const READ = '(() => { const g = id => document.getElementById(id); if (!g("loginVer") || g("loginVer").textContent === "" || (g("app").hidden && g("loginBtn").disabled)) return null; return JSON.stringify({ loggedIn: !g("app").hidden, who: g("whoName").textContent, msg: g("loginErr").textContent, keys: Object.keys(sessionStorage).sort().join(","), nav: (performance.getEntriesByType("navigation")[0] || {}).type, mark: window.__mark === 1 }); })()';
  const ask = async cdp => {                             // 直接問瀏覽器畫面上是什麼（不經過 Playwright 對「載入完成」的等待）
    await sleep(1500);
    for (let i = 0; i < 80; i++) {
      try { const r = await cdp.send('Runtime.evaluate', { expression: READ, returnByValue: true }); if (r.result && typeof r.result.value === 'string') return JSON.parse(r.result.value); } catch (e) { }
      await sleep(250);
    }
    return {};
  };
  const out = { label };
  try {
    await S.ready; S.reset();
    if (c.off) { S.away = 0; S.idle = 0; }               // config.js 的 awayMinutes、idleMinutes 都寫 0
    if (c.how === 'back') S.cache = true;                // 和 GitHub Pages 一樣不加 no-store
    let ctx = await launch();
    const page = await ctx.newPage();
    await page.goto(S.url);
    await page.waitForFunction(() => document.getElementById('loginVer').textContent !== '');
    await page.fill('#pw', PASSWORD); await page.click('#loginBtn');
    await page.waitForSelector('#whoStep:not([hidden])');
    await page.click('#names button:has-text("陳小美")');
    await page.waitForSelector('#mineForm:not([hidden])');
    await page.fill('#mine1', pwFor('陳小美')); await page.fill('#mine2', pwFor('陳小美'));
    await page.click('#mineBtn');
    await page.waitForSelector('#app:not([hidden])');
    await page.mouse.move(200, 200); await sleep(1200); await page.mouse.move(260, 240);
    out.before = await page.evaluate(() => Object.keys(sessionStorage).sort().join(','));
    let back = page;
    if (c.expect === 'facts' || c.how === 'term') await sleep(7000);     // 讓「網頁還開著」的時間至少再記一次
    if (c.expect === 'facts') { out.lastAlive = Number(await page.evaluate(() => sessionStorage.getItem('alive'))); S.swap = PROBE; }
    if (c.how === 'reload') {
      await page.reload();
    } else if (c.how === 'back') {
      await page.evaluate(() => { window.__mark = 1; });
      await page.goto('http://127.0.0.1:' + S.ports.api + '/exec');       // 別的網址（另一個來源）
      // 瀏覽器把畫面留著、原樣拿出來時不會有「載入完成」，Playwright 的 goBack 會一直等，所以這一種直接請瀏覽器回上一頁、直接問結果
      const cdp = await ctx.newCDPSession(page);
      const h = await cdp.send('Page.getNavigationHistory');
      await cdp.send('Page.navigateToHistoryEntry', { entryId: h.entries[h.currentIndex - 1].id });
      out.res = await ask(cdp);
      back = null;
    } else if (c.how === 'away') {
      await page.goto('http://127.0.0.1:' + S.ports.api + '/exec');
      await page.goto(S.url);
    } else if (c.how === 'tab') {
      const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker', { timeout: 15000 });
      await sleep(500);
      out.closed = await sw.evaluate(async url => { const t = (await chrome.tabs.query({})).find(x => (x.url || '').startsWith(url)); if (!t) return 'no-tab'; await chrome.tabs.remove(t.id); return 'closed'; }, S.url);
      out.closedAt = Date.now();
      await sleep(c.wait);
      out.reopen = await sw.evaluate(async () => { try { const s = await chrome.sessions.restore(); return s && s.tab ? 'tab' : 'other'; } catch (e) { return 'ERR ' + e.message; } });
      back = await sitePage(ctx);
    } else {
      if (c.logout) { await page.click('#logoutBtn'); await page.waitForSelector('#loginForm:not([hidden])'); out.afterLogout = await page.evaluate(() => Object.keys(sessionStorage).sort().join(',')); }
      if (c.how === 'term') {
        const line = cp.execSync('ps -eo pid,args').toString().split('\n').find(l => l.includes('--user-data-dir=' + dir) && !l.includes('--type='));
        const pid = Number(line.trim().split(/\s+/)[0]);
        process.kill(pid, 'SIGTERM');
        for (let i = 0; i < 100; i++) { try { process.kill(pid, 0); } catch (e) { break; } await sleep(100); }
        try { await ctx.close(); } catch (e) { }
      } else await ctx.close();                          // 關掉整個瀏覽器
      out.closedAt = Date.now();
      await sleep(c.wait);
      ctx = await launch();                              // 再打開：還原上次的分頁
      back = await sitePage(ctx);
    }
    out.restored = !!back || !!out.res;
    if (back && c.expect === 'facts') {
      await back.waitForFunction(() => !!window.__facts, null, { timeout: 20000 });
      out.facts = await back.evaluate(() => window.__facts);
    } else if (back) {
      await settled(back);
      out.res = await back.evaluate(() => ({ loggedIn: !document.getElementById('app').hidden, who: document.getElementById('whoName').textContent, msg: document.getElementById('loginErr').textContent, keys: Object.keys(sessionStorage).sort().join(','), nav: (performance.getEntriesByType('navigation')[0] || {}).type, mark: window.__mark === 1 }));
    }
    try { await ctx.close(); } catch (e) { }
  } finally {
    try { await S.close(); } catch (e) { }
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(JSON.stringify(out));
  process.exit(0);
}
