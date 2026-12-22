// 用真的 Chromium（有畫面的模式）確認：分頁或瀏覽器關掉以後再還原，登入狀態會不會跟著回來。
// tests/test.js 只能把分頁裡記的時間往前撥來「模擬」；這一支是真的把瀏覽器關掉、等一分多鐘、再還原。
// 資料全部是假的（tests/harness.js 的假名單、假密碼）。不在 run.sh 裡（要有畫面的瀏覽器，全部跑完約 2 分鐘）。
//
// 執行（在 exam-papers 資料夾）：
//   NODE_PATH=$(npm root -g) xvfb-run -a -s "-screen 0 1280x900x24" node tests/real-browser/restore.js
// 只跑其中一種：在後面加名稱，例如 … restore.js tab-long
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const LONG = 70000, QUICK = 3000;                      // 超過一分鐘／馬上
const AWAY_RE = /這個分頁關閉或離開了一段時間，系統已經先登出/;
// 名稱：做法-多久以後還原。expect＝還原以後應該是不是登入狀態
const CASES = {
  'off-quick':    { say: '對照：兩項檢查都關掉時，關掉瀏覽器再還原，登入會跟著回來（所以才需要檢查）', expect: true },
  'close-quick':  { say: '關掉瀏覽器，馬上還原：還是登入狀態（共用的電腦用完要按「登出」）', expect: true },
  'close-long':   { say: '關掉瀏覽器，超過一分鐘才還原：回到登入頁', expect: false },
  'term-long':    { say: '瀏覽器被系統結束（不是自己關的），超過一分鐘才還原：回到登入頁', expect: false },
  'tab-quick':    { say: '關掉分頁，馬上「重新開啟已關閉的分頁」：還是登入狀態', expect: true },
  'tab-long':     { say: '關掉分頁，超過一分鐘才「重新開啟已關閉的分頁」：回到登入頁', expect: false },
  'logout-quick': { say: '按了「登出」馬上關掉瀏覽器，再還原：不是登入狀態，分頁裡沒有登入憑證', expect: false },
};

if (process.argv[2] === '--one') one(process.argv[3], Number(process.argv[4])).catch(e => { console.log(JSON.stringify({ ERR: String(e && e.message || e).slice(0, 300) })); process.exit(1); });
else all(process.argv.slice(2));

function all(only) {
  const names = Object.keys(CASES).filter(n => !only.length || only.includes(n));
  let left = names.length, bad = 0;
  console.log('真的瀏覽器：關掉以後再還原（' + names.length + ' 種，同時進行，約 2 分鐘）');
  names.forEach((name, i) => {
    cp.execFile(process.execPath, [__filename, '--one', name, String(8871 + i * 10)], { timeout: 240000 }, (err, stdout) => {
      let r = null; try { r = JSON.parse(String(stdout).trim().split('\n').pop()); } catch (e) { }
      const c = CASES[name];
      let ok = false, why = '';
      if (!r || r.ERR) why = '沒有跑完：' + (r && r.ERR || (err && err.message) || '').slice(0, 200);
      else if (!r.restored) why = '瀏覽器沒有把分頁還原回來，這一種無法判斷';
      else if (c.expect) { ok = r.res.loggedIn && /老師$/.test(r.res.who); why = ok ? '' : JSON.stringify(r.res); }
      else if (name === 'logout-quick') { ok = !r.res.loggedIn && !/\btk\b/.test(r.res.keys) && r.afterLogout === ''; why = ok ? '' : JSON.stringify(r); }
      else { ok = !r.res.loggedIn && AWAY_RE.test(r.res.msg) && r.res.keys === '' && r.res.who === ''; why = ok ? '' : JSON.stringify(r.res); }
      if (!ok) bad++;
      console.log((ok ? '  ✓ ' : '  ✗ ') + c.say + (ok ? '' : '\n      ' + why));
      if (--left === 0) { console.log(bad ? '\n有 ' + bad + ' 種和預期不一樣' : '\n全部和預期一樣'); process.exit(bad ? 1 : 0); }
    });
  });
}

async function one(label, port) {
  const { chromium } = require('playwright');
  const { start } = require('../server.js');
  const { PASSWORD, pwFor } = require('../harness.js');
  const S = start({ site: port, api: port + 1, echo: port + 2 });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'exam-restore-'));
  const EXT = path.join(__dirname, 'ext');
  const [kind, speed] = label.split('-');                // off｜close｜term｜tab｜logout - quick｜long
  const launch = ext => chromium.launchPersistentContext(dir, { headless: false, viewport: null, args: ['--restore-last-session'].concat(ext ? ['--disable-extensions-except=' + EXT, '--load-extension=' + EXT] : []) });
  const sitePage = async ctx => { for (let i = 0; i < 80; i++) { const p = ctx.pages().find(x => x.url().startsWith(S.url)); if (p) return p; await sleep(250); } return null; };
  const out = { label };
  try {
    await S.ready; S.reset();
    if (kind === 'off') { S.away = 0; S.idle = 0; }      // config.js 的 awayMinutes、idleMinutes 都寫 0
    let ctx = await launch(kind === 'tab');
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
    const wait = speed === 'long' ? LONG : QUICK;
    if (kind === 'tab') {
      const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker', { timeout: 15000 });
      await sleep(500);
      out.closed = await sw.evaluate(async url => { const t = (await chrome.tabs.query({})).find(x => (x.url || '').startsWith(url)); if (!t) return 'no-tab'; await chrome.tabs.remove(t.id); return 'closed'; }, S.url);
      await sleep(wait);
      out.reopen = await sw.evaluate(async () => { try { const s = await chrome.sessions.restore(); return s && s.tab ? 'tab' : 'other'; } catch (e) { return 'ERR ' + e.message; } });
    } else {
      if (kind === 'logout') { await page.click('#logoutBtn'); await page.waitForSelector('#loginForm:not([hidden])'); out.afterLogout = await page.evaluate(() => Object.keys(sessionStorage).sort().join(',')); }
      if (kind === 'term') {
        await sleep(7000);                               // 讓「網頁還開著」的時間至少再記一次
        const line = cp.execSync('ps -eo pid,args').toString().split('\n').find(l => l.includes('--user-data-dir=' + dir) && !l.includes('--type='));
        const pid = Number(line.trim().split(/\s+/)[0]);
        process.kill(pid, 'SIGTERM');
        for (let i = 0; i < 100; i++) { try { process.kill(pid, 0); } catch (e) { break; } await sleep(100); }
        try { await ctx.close(); } catch (e) { }
      } else await ctx.close();                          // 關掉整個瀏覽器
      await sleep(wait);
      ctx = await launch(false);                         // 再打開：還原上次的分頁
    }
    const back = await sitePage(ctx);
    out.restored = !!back;
    if (back) {
      await back.waitForFunction(() => { const g = id => document.getElementById(id); return g('loginVer') && g('loginVer').textContent !== '' && (!g('app').hidden || !g('loginBtn').disabled); }, null, { timeout: 20000 }).catch(() => { });
      out.res = await back.evaluate(() => ({ loggedIn: !document.getElementById('app').hidden, who: document.getElementById('whoName').textContent, msg: document.getElementById('loginErr').textContent, keys: Object.keys(sessionStorage).sort().join(',') }));
    }
    try { await ctx.close(); } catch (e) { }
  } finally {
    try { await S.close(); } catch (e) { }
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(JSON.stringify(out));
  process.exit(0);
}
