// 網頁測試：用 Playwright 開真的瀏覽器操作網站；後端是 apps-script/Code.gs（在 Node 裡模擬 Google 的服務）。
// 資料全部是假的。執行：node tests/test.js（需要 Playwright；有 axe-core 會順便檢查無障礙）
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const { start } = require('./server.js');
const { PASSWORD, pwFor, CONFIG_OPEN } = require('./harness.js');

let pass = 0, fail = 0; const failed = [];
function check(name, cond, detail) {
  if (cond) { pass++; return; }
  fail++; failed.push(name);
  console.log('  ✗ ' + name + (detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const S = start({ site: 8801, api: 8802, echo: 8803 });
let browser;
const allErrors = [];
const NAMES = ['王曉明', '李大華', '陳小美', '林志豪', '張雅婷', '黃建國'];      // 假名單上的六位老師
const NAME_RE = new RegExp(NAMES.join('|'));
const TABS = ['設定', '命審題名單', '進度總表', '繳交紀錄', '印製備註', '老師登入'];
const STEP1 = '▶共用密碼 ·選姓名 ·個人密碼';

async function open(opt) {
  opt = opt || {};
  const ctx = await browser.newContext({ viewport: opt.viewport || { width: 1280, height: 900 }, deviceScaleFactor: 1, reducedMotion: opt.motion ? 'no-preference' : 'reduce' });      // motion＝不要「減少動態效果」（測校徽的動畫時用）
  const page = await ctx.newPage();
  page.errors = []; page.posts = []; page.bodies = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|ERR_/.test(m.text())) page.errors.push(m.text()); });
  page.on('pageerror', e => page.errors.push('PAGEERROR ' + e.message));
  page.on('request', r => { if (r.method() === 'POST') page.posts.push(r.postData() || ''); });               // 網頁送出去的每一個請求
  page.on('response', r => { if (/\/macros\/echo/.test(r.url())) r.text().then(t => page.bodies.push(t), () => { }); });   // 後端回給網頁的每一份資料
  page.done = async () => { allErrors.push(...page.errors); await ctx.close(); };
  await page.goto(S.url);
  await page.waitForFunction(() => document.getElementById('loginVer').textContent !== '');
  return page;
}
/* 第一步：全校共用的密碼 */
async function login(page, pw) {
  await page.fill('#pw', pw === undefined ? PASSWORD : pw);
  await page.click('#loginBtn');
}
/* 第二步：點選姓名 */
async function pick(page, name) {
  await page.waitForSelector('#whoStep:not([hidden])');
  await page.click(`#names button:has-text("${name}")`);
  await page.waitForSelector('#mineForm:not([hidden])');
}
/* 第三步：個人密碼（畫面是「設定」時兩格都填），送出後等到有結果 */
async function typeMine(page, pw, again) {
  await page.fill('#mine1', pw);
  if (await page.isVisible('#mine2')) await page.fill('#mine2', again === undefined ? pw : again);
  await page.click('#mineBtn');
  await page.waitForFunction(() => { const g = id => document.getElementById(id); return !g('app').hidden || g('mineForm').hidden || !g('mineBtn').disabled; }, null, { timeout: 9000 });
}
async function signIn(page, name, pw) {
  await login(page); await pick(page, name);
  await typeMine(page, pw === undefined ? pwFor(name) : pw);
  await page.waitForSelector('#app:not([hidden])');
}
async function enterAs(name, opt) { const page = await open(opt); await signIn(page, name); return page; }
const steps = page => page.$$eval('.steps li', ls => ls.map(l => (l.getAttribute('aria-current') ? '▶' : l.classList.contains('done') ? '✓' : '·') + l.querySelector('span').textContent).join(' '));
const mineForm = page => page.evaluate(() => {
  const g = id => document.getElementById(id);
  return { title: g('mineTitle').textContent, lead: g('mineLead').textContent, label: g('mine1Label').textContent, two: !g('mine2Box').hidden, btn: g('mineBtn').textContent, ac: g('mine1').getAttribute('autocomplete'), user: g('mineUser').value, hint: g('mineHint').textContent, err: g('mineErr').textContent, focus: document.activeElement.id };
});
const kept = page => page.evaluate(() => ({ s: Object.assign({}, sessionStorage), l: Object.assign({}, localStorage), cookie: document.cookie }));
const empty = page => page.evaluate(() => ['authorGrid', 'reviewGrid', 'people', 'matrix', 'matrixHead', 'names', 'whoName', 'mineTitle'].every(id => document.getElementById(id).textContent === '') && document.getElementById('toast').hidden);
const calls = fn => S.log.filter(l => l.fn === fn).length;
const pickLeft = page => page.evaluate(() => { const f = document.getElementById('filePick'); return f.files.length + '|' + f.value; });   // 隱藏的選檔欄位裡留著幾個檔案｜檔名
const acct = name => S.be.sheet('老師登入').find(r => r[0] === name) || [];
const allCells = () => TABS.map(t => JSON.stringify(S.be.sheet(t) || [])).join('\n');
async function bodies(page, from) {            // 等回覆都讀完，再回傳（from＝從第幾份開始）
  for (let i = 0; i < 40 && page.bodies.length < page.posts.length; i++) await page.waitForTimeout(25);
  return page.bodies.slice(from || 0);
}
const resetPw = name => { S.be.env.promptAnswer = { button: 'OK', text: name }; S.be.ctx.resetTeacherPassword(); };
const toastText = page => page.evaluate(() => { const t = document.getElementById('toast'); return t.hidden ? '' : t.textContent; });
async function waitToast(page, re) {
  await page.waitForFunction(src => { const t = document.getElementById('toast'); return !t.hidden && new RegExp(src).test(t.textContent); }, re.source, { timeout: 8000 });
  return toastText(page);
}
async function choose(page, aria, name, content) {
  const [ch] = await Promise.all([page.waitForEvent('filechooser'), page.click(`button[aria-label="${aria}"]`)]);
  await ch.setFiles({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(content === undefined ? '假的內容 ' + name : content) });
}
async function drop(page, cardText, files) {
  await page.evaluate(({ cardText, files }) => {
    const card = [...document.querySelectorAll('#authorGrid .paper')].find(c => c.querySelector('h3').textContent.replace(/\s/g, '') === cardText);
    const dt = new DataTransfer();
    files.forEach(f => dt.items.add(new File([f.content || 'x'], f.name)));
    card.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  }, { cardText, files });
}
const rowText = (page, key) => page.evaluate(k => { const e = document.querySelector(`[data-key="${k}"]`); return e ? e.closest('li').textContent : null; }, key);
const cards = (page, grid) => page.$$eval(`#${grid} .paper h3`, hs => hs.map(h => h.textContent.replace(/\s/g, '')).join());
const frames = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));   // 等兩個畫面更新（排在下一個畫面才做的事都做完了）
const ONLY = process.env.ONLY || '';      // 只跑名稱裡有這幾個字的那幾組（除錯用）：ONLY=管理者 node tests/test.js
const group = async (name, fn) => { if (ONLY && name.indexOf(ONLY) < 0) return; console.log('• ' + name); try { await fn(); } catch (e) { check(name + '（執行中斷）', false, String(e && e.stack || e).split('\n').slice(0, 14).join(' | ')); } };

(async () => {
  await S.ready;
  browser = await chromium.launch({ env: Object.assign({}, process.env, { LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' }) });      // 沒有設語系的機器，中文檔名會變成 download

  const axeFile = [path.join(__dirname, 'node_modules/axe-core/axe.min.js'), path.join(process.env.NODE_PATH || '', 'axe-core/axe.min.js')].find(p => fs.existsSync(p));
  await group('還沒設定後端網址', async () => {
    for (const [mode, text] of [['empty', '系統準備中'], ['missing', '系統準備中'], ['bad', '後端網址格式不對']]) {
      S.config = mode; S.log.length = 0;
      const page = await open();
      const st = await page.evaluate(() => ({ notice: document.getElementById('loginNotice').textContent, hidden: document.getElementById('loginNotice').hidden, pw: document.getElementById('pw').disabled, btn: document.getElementById('loginBtn').disabled }));
      check(`${mode}：顯示「${text}」而且不能登入`, st.notice.includes(text) && !st.hidden && st.pw && st.btn, st);
      check(`${mode}：不會對任何後端發出請求`, S.log.length === 0, S.log);
      await page.done();
    }
    S.config = 'ok';
  });

  await group('登入頁：校徽與校徽旁邊的一句話', async () => {
    const SAY0 = S.notice;
    const say = page => page.evaluate(() => { const e = document.getElementById('loginSay'); return { hidden: e.hidden, shown: !!e.offsetParent, text: e.textContent, kids: e.children.length }; });
    const withSay = async (v, opt) => { S.notice = v; return open(opt); };
    let page = await open();
    const c = await page.evaluate(() => {
      const c = document.getElementById('crest'), r = c.getBoundingClientRect(), gate = document.querySelector('.gate').getBoundingClientRect(), h = document.querySelector('#login h1').getBoundingClientRect();
      return {
        seal: !!document.querySelector('.seal'), stamp: [...document.querySelectorAll('#login *')].some(e => e.textContent.replace(/\s/g, '') === '試卷密件'),
        hidden: c.getAttribute('aria-hidden'), faces: c.querySelectorAll('svg.crest-front, svg.crest-back').length, layers: c.querySelectorAll('.crest-coin > i').length,
        missing: ['.cr-far', '.cr-mid', '.cr-near', '.cr-pop', '.cr-gloss'].filter(s => !c.querySelector('.crest-front ' + s)), glyphs: document.querySelectorAll('#crT path').length,
        w: Math.round(r.width), h: Math.round(r.height), inside: r.left >= gate.left && r.right <= gate.right && r.top >= gate.top, above: r.bottom <= h.top + 1,
        focusable: c.querySelectorAll('a[href], button, input, select, textarea, [tabindex]').length,
        twice: [...document.querySelectorAll('[id]')].map(e => e.id).filter((id, i, a) => a.indexOf(id) !== i),
        still: getComputedStyle(c.querySelector('.crest-coin')).animationName
      };
    });
    check('原本的「試卷密件」圖章已經拿掉', !c.seal && !c.stamp, c);
    check('換成校徽：正面、背面各一張圖，中間七層厚度；山、校舍、「土城」兩個字、葉子、反光都在', c.faces === 2 && c.layers === 7 && c.missing.length === 0 && c.glyphs === 2, c);
    check('校徽在登入框裡、標題上方，寬高一樣、100px 以上', c.inside && c.above && c.w >= 100 && c.w === c.h, c);
    check('校徽是裝飾：報讀軟體略過，裡面沒有鍵盤會停留的東西；網頁上沒有重複的 id', c.hidden === 'true' && c.focusable === 0 && c.twice.length === 0, c);
    await page.mouse.move(900, 600); await page.mouse.move(200, 200); await page.click('#crest'); await frames(page);
    check('系統設定「減少動態效果」時：校徽不擺動、不跟著游標傾斜、點了也不轉', c.still === 'none' && await page.$eval('#crest', e => e.style.getPropertyValue('--tx') === '' && !e.querySelector('.crest-tilt').classList.contains('spin')), c.still);
    await page.done();

    const RAW = '請於 1/5 繳交 $& $1 \\n <b>測試</b> <img src=x onerror="window.__x=1">';      // 錢字號、反斜線、標記都要原樣顯示
    page = await withSay(RAW);
    let s = await say(page);
    check('校徽旁邊的一句話：照 config.js 的 notice 顯示', !s.hidden && s.shown && s.text === RAW, s);
    check('只當成文字，不會變成網頁標記、也不會執行', s.kids === 0 && await page.evaluate(() => window.__x === undefined && !document.querySelector('#loginSay b, #loginSay img')), s);
    const place = p => p.evaluate(() => {
      const b = q => document.querySelector(q).getBoundingClientRect(), g = b('.gate'), c = b('#crest'), y = b('#loginSay'), h = b('#login h1');
      return { over: document.documentElement.scrollWidth - window.innerWidth, crest: c.left >= g.left && c.right <= g.right, beside: y.left >= c.right - 16 && y.right <= g.right - 8 && y.width > 60, above: y.bottom <= h.top + 1 && c.bottom <= h.top + 1 };
    });
    let at = await place(page);
    check('那一句話在校徽右邊、標題上方，沒有超出登入框', at.over === 0 && at.crest && at.beside && at.above, at);
    await page.done();
    for (const [label, v] of [['空字串', ''], ['只有空白', '  \n '], ['不是文字（null）', null]]) {
      page = await withSay(v); s = await say(page);
      check(`沒有這一句話（${label}）：不顯示對話框`, s.hidden && !s.shown && s.text === '', s);
      await page.done();
    }
    page = await withSay('  請於 1/5\n  繳交   期末試卷  '); s = await say(page);
    check('前後的空白拿掉，中間的換行與連續空白變成一個空白', s.text === '請於 1/5 繳交 期末試卷', s);
    await page.done();
    page = await withSay('公告'.repeat(100), { viewport: { width: 320, height: 760 } }); s = await say(page); at = await place(page);
    check('太長的只顯示前 80 個字；最窄的手機（320px）也不會左右捲動、不超出登入框', s.text === '公告'.repeat(40) && at.over === 0 && at.crest && at.beside && at.above, { n: s.text.length, at });
    await page.done();
    for (const w of [390, 320]) {
      page = await withSay(SAY0, { viewport: { width: w, height: 760 } }); at = await place(page);
      check(`手機寬度 ${w}px：校徽與那一句話左右並排，都在登入框裡，不會左右捲動`, at.over === 0 && at.crest && at.beside && at.above, at);
      await page.done();
    }
    S.config = 'empty'; page = await withSay(SAY0); s = await say(page);
    check('系統準備中的時候，那一句話和「系統準備中」都看得到', !s.hidden && s.text === SAY0 && await page.$eval('#loginNotice', e => !e.hidden && e.textContent.includes('系統準備中')), s);
    await page.done(); S.config = 'ok';

    /* 動畫與互動（這一段不設「減少動態效果」） */
    S.reset(); S.notice = SAY0;
    const mv = await open({ motion: true });
    const vars = () => mv.$eval('#crest', e => [e.style.getPropertyValue('--tx'), e.style.getPropertyValue('--ty')].map(Number));
    const mid = await mv.$eval('#crest', e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    check('平常會慢慢擺動、浮動', await mv.$eval('.crest-coin', e => getComputedStyle(e).animationName.replace(/\s/g, '') === 'crSway,crFloat'));
    await mv.mouse.move(mid.x + 110, mid.y + 55); await frames(mv);
    let v = await vars();
    check('滑鼠移到校徽右下方：校徽往那邊傾斜（越遠越斜）', Math.abs(v[0] - 0.5) < 0.02 && Math.abs(v[1] - 0.25) < 0.02, v);
    await mv.mouse.move(4, 4); await frames(mv); v = await vars();
    check('滑鼠移到左上角：往另一邊傾斜，而且有上限', v[0] === -1 && v[1] < 0 && v[1] >= -1, v);
    await mv.mouse.move(mid.x, 896); await frames(mv); v = await vars();
    check('上下方向也有上限', Math.abs(v[0]) < 0.02 && v[1] === 1, v);
    await mv.evaluate(() => document.documentElement.dispatchEvent(new PointerEvent('pointerleave'))); await frames(mv); v = await vars();
    check('滑鼠離開網頁：校徽回正', v[0] === 0 && v[1] === 0, v);
    await mv.evaluate(({ x, y }) => document.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'touch', clientX: x + 200, clientY: y + 200, bubbles: true })), mid); await frames(mv); v = await vars();
    check('用手指滑動畫面不會讓校徽傾斜', v[0] === 0 && v[1] === 0, v);
    await mv.click('#crest');
    check('點一下校徽：開始轉一圈', await mv.$eval('.crest-tilt', e => e.classList.contains('spin') && getComputedStyle(e).animationName === 'crSpin'));
    await mv.waitForFunction(() => !document.querySelector('.crest-tilt').classList.contains('spin'), null, { timeout: 5000 });
    await mv.click('#crest');
    check('轉完會恢復，可以再點一次', await mv.$eval('.crest-tilt', e => e.classList.contains('spin')));
    await signIn(mv, '王曉明'); await frames(mv);
    const was = (await vars()).join();
    await mv.mouse.move(900, 700); await mv.mouse.move(300, 300); await frames(mv);
    check('登入以後（登入頁已經收起來）校徽不再跟著游標動', (await vars()).join() === was, was);
    await mv.done();
    S.notice = SAY0;
  });

  await group('登入第一步：全校共用的密碼', async () => {
    S.reset();
    const page = await open();
    check('登入頁顯示學校與版本', /測試國民小學・教務組/.test(await page.textContent('#loginSub')) && /版本 \d{4}\.\d{2}\.\d{2}/.test(await page.textContent('#loginVer')));
    check('登入頁沒有任何老師姓名', !NAME_RE.test(await page.content()));
    check('標示三個步驟，現在在第一步', await steps(page) === STEP1, await steps(page));
    await login(page, 'wrong');
    await page.waitForFunction(() => document.getElementById('loginErr').textContent !== '');
    check('共用密碼錯誤有說明，停在第一步', /密碼不正確/.test(await page.textContent('#loginErr')) && await page.isVisible('#loginForm') && !(await page.isVisible('#whoStep')) && !(await page.isVisible('#app')));
    await page.click('#pwToggle');
    check('可以顯示密碼', await page.getAttribute('#pw', 'type') === 'text' && await page.textContent('#pwToggle') === '隱藏');
    S.log.length = 0;
    await page.fill('#pw', 'ＴＥＳＴ １２３４'); await page.press('#pw', 'Enter');
    await page.waitForSelector('#whoStep:not([hidden])');
    check('全形、沒有連接號的共用密碼也能通過（按 Enter 送出），進到「選姓名」', await steps(page) === '✓共用密碼 ▶選姓名 ·個人密碼' && !(await page.isVisible('#loginForm')), await steps(page));
    check('已完成的步驟有文字說明（不是只靠顏色）', await page.$eval('#st-pw .sr', e => e.textContent) === '（已完成）' && await page.$eval('#st-who .sr', e => e.textContent) === '');
    check('只通過共用密碼：還看不到任何繳交畫面', !(await page.isVisible('#app')) && await page.evaluate(() => ['authorGrid', 'reviewGrid', 'people', 'matrix'].every(id => document.getElementById(id).textContent === '')));
    const k = await kept(page);
    check('只通過共用密碼：瀏覽器還沒有存任何登入憑證', Object.keys(k.s).length === 0 && Object.keys(k.l).length === 0 && k.cookie === '', k);
    const got = (await bodies(page)).pop() || '';
    check('只通過共用密碼：後端只給姓名與份數，沒有命審題對照、繳交狀態與登入憑證', /"names"/.test(got) && /"lobby"/.test(got) && !/"config"|"status"|"papers"|"token"|"files"|"notes"/.test(got), got.slice(0, 300));
    check('共用密碼送出後，欄位清空並改回不顯示', await page.inputValue('#pw') === '' && await page.getAttribute('#pw', 'type') === 'password' && await page.textContent('#pwToggle') === '顯示');
    const post = S.log.find(l => l.method === 'POST'), get = S.log.find(l => l.method === 'GET');
    check('用 text/plain 的 POST（不需要預檢請求）', post && /^text\/plain/.test(post.type) && post.origin === 'http://127.0.0.1:8801' && !S.log.some(l => l.method === 'OPTIONS'), S.log);
    check('像 Google 一樣轉址到另一個網域後拿到結果', !!get && get.origin === 'null', S.log);
    check('密碼不在網址裡', S.log.every(l => !/test|1234/i.test(l.url)), S.log.map(l => l.url));
    const names = await page.$$eval('#names button', bs => bs.map(b => b.firstChild.textContent));
    check('列出名單上的六位老師（照名單順序）', names.join() === NAMES.join(), names);
    check('每位老師下面寫命題、審題幾份', (await page.textContent('#names button:has-text("陳小美")')).replace(/\s/g, '') === '陳小美命題2份審題1份');
    check('焦點移到「請問您是哪一位老師？」', await page.evaluate(() => document.activeElement.id) === 'whoTitle' && await page.textContent('#whoTitle') === '請問您是哪一位老師？');
    await page.click('#whoCancel');
    check('「取消，回到第一步」：回到共用密碼，畫面上不留姓名', await steps(page) === STEP1 && await page.isVisible('#loginForm') && !NAME_RE.test(await page.content()) && await page.evaluate(() => document.activeElement.id) === 'pw');
    await login(page); await page.waitForSelector('#whoStep:not([hidden])');
    await page.reload(); await page.waitForFunction(() => document.getElementById('loginVer').textContent !== '');
    check('在「選姓名」重新整理：回到第一步，要再輸入共用密碼', await page.isVisible('#loginForm') && !(await page.isVisible('#whoStep')) && !(await page.isVisible('#app')) && !NAME_RE.test(await page.content()));
    await page.done();
  });

  await group('第一次使用：設定個人密碼', async () => {
    S.reset();
    const page = await open();
    await login(page); await pick(page, '陳小美');
    let f = await mineForm(page);
    check('還沒有個人密碼的姓名：請老師設定（輸入兩次）', f.title === '陳小美 老師' && f.two && f.btn === '設定並進入' && f.label === '設定個人密碼' && /還沒有個人密碼/.test(f.lead) && /至少 6 個字/.test(f.hint) && /其他人就不能用您的名字登入/.test(f.hint), f);
    check('第三步的標示與焦點', await steps(page) === '✓共用密碼 ✓選姓名 ▶個人密碼' && f.focus === 'mine1' && f.ac === 'new-password' && f.user === '陳小美', [await steps(page), f.focus, f.ac, f.user]);
    S.log.length = 0;
    await typeMine(page, 'abc-246810', 'abc-246811');
    f = await mineForm(page);
    check('兩次輸入不一樣：先提醒，不送出', /兩次輸入的不一樣/.test(f.err) && calls('enter') === 0 && f.focus === 'mine2', [f.err, calls('enter'), f.focus]);
    await typeMine(page, 'ab12');
    check('太短：說明至少 6 個字，沒有設定進去', /個人密碼至少 6 個字/.test((await mineForm(page)).err) && acct('陳小美')[1] === '尚未設定' && !(await page.isVisible('#app')), [(await mineForm(page)).err, acct('陳小美')]);
    await typeMine(page, '123456');
    check('容易被猜到的密碼：建議換一組', /比較容易被猜到/.test((await mineForm(page)).err) && acct('陳小美')[1] === '尚未設定', (await mineForm(page)).err);
    await typeMine(page, 'test-1234');
    check('和全校共用的密碼一樣：建議換一組', /和全校共用的密碼太接近/.test((await mineForm(page)).err) && acct('陳小美')[1] === '尚未設定', (await mineForm(page)).err);
    await page.click('#mineToggle');
    check('「顯示」同時顯示兩格', await page.getAttribute('#mine1', 'type') === 'text' && await page.getAttribute('#mine2', 'type') === 'text' && await page.textContent('#mineToggle') === '隱藏' && await page.getAttribute('#mineToggle', 'aria-pressed') === 'true');
    await page.fill('#mine1', 'half-typed-97');
    await page.click('#mineBack');
    check('「重新選擇姓名」回到第二步，密碼清空並改回不顯示', await steps(page) === '✓共用密碼 ▶選姓名 ·個人密碼' && await page.inputValue('#mine1') === '' && await page.inputValue('#mine2') === '' && await page.getAttribute('#mine1', 'type') === 'password' && await page.evaluate(() => document.activeElement.id) === 'whoTitle');
    await page.click('#names button:has-text("陳小美")');
    await page.fill('#mine1', pwFor('陳小美')); await page.fill('#mine2', pwFor('陳小美')); await page.press('#mine2', 'Enter');
    await page.waitForSelector('#app:not([hidden])');
    check('設定成功後直接進入「我的繳交」', await page.textContent('#whoName') === '陳小美 老師' && await cards(page, 'authorGrid') === '三年級英語文,五年級英語文' && !(await page.isVisible('#login')), [await page.textContent('#whoName'), await cards(page, 'authorGrid')]);
    check('焦點移到「我的繳交」分頁', await page.evaluate(() => document.activeElement.id) === 'tab-mine');
    const top = await page.evaluate(() => ({ tag: document.getElementById('whoName').tagName, btns: [...document.querySelectorAll('header.top button')].map(b => b.textContent), all: document.getElementById('app').textContent, old: !!document.getElementById('whoBtn') || !!document.getElementById('whoDlg') }));
    check('上方只有姓名與「登出」，沒有切換老師的按鈕', top.tag === 'SPAN' && top.btns.join() === '登出' && !/切換|選擇老師/.test(top.all) && !top.old, top);
    const k = await kept(page);
    check('瀏覽器只記登入憑證與兩個時間（網頁還開著、最近一次操作），不記密碼、不記是哪位老師', Object.keys(k.s).sort().join() === 'alive,seen,tk' && /^\d{13}$/.test(k.s.seen) && Math.abs(Date.now() - Number(k.s.seen)) < 8000 && /^\d{13}$/.test(k.s.alive) && Math.abs(Date.now() - Number(k.s.alive)) < 8000 && Object.keys(k.l).length === 0 && k.cookie === '' && /^T:\d{10,16}:[^:]+:[\w+/=-]{20,}$/.test(k.s.tk) && !k.s.tk.includes(pwFor('陳小美')) && !k.s.tk.includes('2468'), k);
    check('登入後密碼欄位都是空的', await page.inputValue('#mine1') === '' && await page.inputValue('#mine2') === '' && await page.inputValue('#pw') === '');
    check('登入後，收起來的登入區塊裡不留「選姓名」的清單', await page.$eval('#names', e => e.children.length === 0 && e.textContent === ''), await page.$eval('#names', e => e.textContent));
    const row = acct('陳小美');
    check('試算表「老師登入」只記「已設定」與時間，整份試算表找不到個人密碼', row[1] === '已設定' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(row[2]) && !allCells().includes(pwFor('陳小美')) && acct('王曉明')[1] === '尚未設定', row);
    check('頁面標題與抬頭', /第2次定期評量 試卷繳交/.test(await page.title()) && /測試國民小學　115學年度第1學期/.test(await page.textContent('#hSchool')) && (await page.textContent('.brand h1')) === '第2次定期評量（期末評量）試卷繳交');
    check('期限與評量日', /1\/5（二）/.test(await page.textContent('#sDeadline')) && /1\/12（二） – 1\/13（三）/.test(await page.textContent('#sExam')) && /還有 \d+ 天|今天|期限已過 \d+ 天/.test(await page.textContent('#sLeft')));
    check('預覽模式的提示平常不出現', !(await page.isVisible('#demoBar')));
    await page.done();
  });

  await group('之後登入要輸入個人密碼，別人進不了我的帳號', async () => {
    S.reset(); S.be.as('陳小美'); S.be.as('王曉明');                 // 這兩位已經設定過個人密碼
    const page = await open();
    await login(page); await pick(page, '陳小美');
    let f = await mineForm(page);
    check('設定過的姓名：只要輸入個人密碼（一格）', f.title === '陳小美 老師' && !f.two && f.btn === '進入' && f.label === '個人密碼' && f.ac === 'current-password' && /請教務組重設/.test(f.hint) && !(await page.isVisible('#mine2')), f);
    const from = (await bodies(page)).length;
    await typeMine(page, pwFor('王曉明'));                          // 別的老師拿自己的密碼來試
    f = await mineForm(page);
    check('用別人的密碼進不去：說明密碼不正確，停在同一步', /個人密碼不正確/.test(f.err) && !(await page.isVisible('#app')) && await page.isVisible('#mineForm') && f.focus === 'mine1', f);
    const k = await kept(page), got = (await bodies(page, from)).join('\n');
    check('沒有進去：瀏覽器沒有登入憑證，後端也沒有回任何繳交資料', Object.keys(k.s).length === 0 && !/"token"|"config"|"status"|"papers"/.test(got) && /個人密碼不正確/.test(got), [k, got.slice(0, 200)]);
    await typeMine(page, pwFor('陳小美'));
    await page.waitForSelector('#app:not([hidden])');
    check('本人的密碼可以進入', await page.textContent('#whoName') === '陳小美 老師');
    await page.click('#logoutBtn');
    const html = await page.content();
    check('登出後：回到第一步，畫面上沒有留下任何老師姓名與試卷', await page.isVisible('#loginForm') && await steps(page) === STEP1 && !NAME_RE.test(html) && await empty(page) && Object.keys((await kept(page)).s).length === 0, (html.match(NAME_RE) || [])[0]);
    const from2 = (await bodies(page)).length;
    await signIn(page, '王曉明');
    const mine = (await bodies(page, from2)).join('\n');
    check('同一台電腦換另一位老師登入：只列出他自己的試卷', await page.textContent('#whoName') === '王曉明 老師' && await cards(page, 'authorGrid') === '一年級國語文,一年級數學' && /"me":"王曉明"/.test(mine), [await page.textContent('#whoName'), await cards(page, 'authorGrid')]);
    await page.done();

    // 畫面停在「設定」的時候，本人已經在別的裝置設定好了
    S.reset();
    const slow = await open();
    await login(slow); await pick(slow, '林志豪');
    S.be.as('林志豪');
    await typeMine(slow, 'other-9753');
    f = await mineForm(slow);
    check('這個姓名已經被設定：不會蓋掉，畫面改成請他輸入個人密碼', /已經設定過個人密碼/.test(f.err) && /請教務組重設/.test(f.err) && !f.two && f.btn === '進入' && !(await slow.isVisible('#app')), f);
    check('原本設定的個人密碼仍然有效，後來那一組沒有用', S.be.enter('林志豪').ok === true && S.be.enter('林志豪', { password: 'other-9753' }).ok === false);
    await slow.done();

    // 連續輸入錯誤：這個姓名先暫停，其他老師不受影響
    S.reset(); S.be.as('張雅婷'); S.be.as('黃建國');
    const p3 = await open();
    await login(p3); await pick(p3, '張雅婷');
    for (let i = 0; i < 5; i++) await typeMine(p3, 'guess-' + i + '-xyz');
    check('前五次都說明密碼不正確', /個人密碼不正確/.test((await mineForm(p3)).err) && calls('enter') === 5, [(await mineForm(p3)).err, calls('enter')]);
    await typeMine(p3, pwFor('張雅婷'));
    check('錯了五次：這個姓名先暫停 10 分鐘，這時連正確的密碼也進不去', /先暫停 10 分鐘/.test((await mineForm(p3)).err) && !(await p3.isVisible('#app')), (await mineForm(p3)).err);
    await p3.click('#mineBack'); await p3.click('#names button:has-text("黃建國")');
    await typeMine(p3, pwFor('黃建國'));
    await p3.waitForSelector('#app:not([hidden])');
    check('其他老師不受影響', await p3.textContent('#whoName') === '黃建國 老師');
    await p3.done();

    // 教務組重設個人密碼
    S.reset();
    const p4 = await enterAs('李大華');
    resetPw('李大華');
    await p4.click('#tab-all');
    await p4.waitForSelector('#login:not([hidden])');
    check('教務組重設後：原本登入中的畫面回到登入頁並說明', /登入已逾時或已失效/.test(await p4.textContent('#loginErr')) && !(await p4.isVisible('#app')) && await p4.evaluate(() => sessionStorage.getItem('tk')) === null && acct('李大華')[1] === '尚未設定', [await p4.textContent('#loginErr'), acct('李大華')]);
    await login(p4); await pick(p4, '李大華');
    check('重設後：請老師重新設定一組', (await mineForm(p4)).two && (await mineForm(p4)).btn === '設定並進入');
    await typeMine(p4, 'new-pass-8642');
    await p4.waitForSelector('#app:not([hidden])');
    check('重設後：舊的個人密碼不能用，新的可以', S.be.enter('李大華').ok === false && S.be.enter('李大華', { password: 'new-pass-8642' }).ok === true && await p4.textContent('#whoName') === '李大華 老師');
    await p4.done();
    const p5 = await open();
    await login(p5); await pick(p5, '李大華');                       // 畫面停在「輸入個人密碼」
    resetPw('李大華');                                               // 這時教務組重設
    await typeMine(p5, 'new-pass-8642');
    f = await mineForm(p5);
    check('畫面停在輸入時被重設：說明原因，改成請他設定新的', /目前沒有個人密碼/.test(f.err) && f.two && f.btn === '設定並進入' && !(await p5.isVisible('#app')), f);
    await p5.done();

    // 名單改了、等太久
    S.reset();
    const p6 = await open();
    await login(p6); await pick(p6, '黃建國');
    S.be.env.type(S.be.book(), '命審題名單', [['五', '自然科學', '張雅婷', '', ''], ['', '', '', '', ''], ['', '', '', '', '']], 7);   // 黃建國不在名單上了
    await typeMine(p6, pwFor('黃建國'));
    await p6.waitForSelector('#whoStep:not([hidden])');
    const left = await p6.$$eval('#names button', bs => bs.map(b => b.firstChild.textContent));
    check('選的姓名已經不在名單上：回到選姓名並說明，名單換成新的', /名單上沒有這個姓名/.test(await p6.textContent('#whoErr')) && !left.includes('黃建國') && left.includes('張雅婷') && !S.be.sheet('老師登入').some(r => r[0] === '黃建國' && r[1] === '已設定'), [await p6.textContent('#whoErr'), left]);
    await p6.click('#names button:has-text("王曉明")');
    S.be.env.props.TOKEN_SECRET = 'rotated';                         // 第一步拿到的通行證失效（等於等太久）
    await typeMine(p6, pwFor('王曉明'));
    await p6.waitForSelector('#loginForm:not([hidden])');
    check('選姓名的時間過了：回到第一步並說明', /登入已逾時或已失效/.test(await p6.textContent('#loginErr')) && await steps(p6) === STEP1 && !NAME_RE.test(await p6.content()), await p6.textContent('#loginErr'));
    await p6.done();

    // 後端還是舊版（只有共用密碼那一版）：不會把人放進去
    S.reset();
    const p7 = await open();
    await p7.route('**/exec', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ ok: true, token: 'old', config: { papers: [] }, status: {} }) }));
    await login(p7);
    await p7.waitForFunction(() => document.getElementById('loginErr').textContent !== '');
    check('後端是舊版時：說明要請教務組更新，不會進入', /後端程式的版本比較舊/.test(await p7.textContent('#loginErr')) && !(await p7.isVisible('#app')) && await p7.isVisible('#loginForm') && Object.keys((await kept(p7)).s).length === 0, await p7.textContent('#loginErr'));
    await p7.evaluate(() => { sessionStorage.setItem('tk', 'old-session'); for (const k of ['alive', 'seen']) sessionStorage.setItem(k, String(Date.now())); });    // 分頁裡留著舊的登入紀錄（時間是剛剛的，所以會去問後端）
    const askedOld = p7.posts.length;
    await p7.reload();
    await p7.waitForFunction(() => document.getElementById('loginVer').textContent !== '' && (sessionStorage.getItem('tk') === null || !document.getElementById('app').hidden));
    check('後端是舊版時：重新整理也不會進入（後端沒有說是哪位老師），舊的登入紀錄被清掉', !(await p7.isVisible('#app')) && await p7.isVisible('#loginForm') && Object.keys((await kept(p7)).s).length === 0 && await empty(p7) && p7.posts.length === askedOld + 1 && /"fn":"status"/.test(p7.posts[p7.posts.length - 1]), [await kept(p7), p7.posts.length - askedOld]);
    await p7.done();

    // 驗證還沒回來時又送了一次：只算一次（不會多算一次錯誤，也不會重複設定）
    S.reset();
    const p8 = await open();
    await login(p8); await pick(p8, '王曉明');
    S.apiMode = 'slow';
    const before = calls('enter');
    await p8.fill('#mine1', pwFor('王曉明')); await p8.fill('#mine2', pwFor('王曉明'));
    await p8.click('#mineBtn');
    await p8.waitForFunction(() => document.getElementById('mineBtn').disabled);
    await p8.evaluate(() => { const f = document.getElementById('mineForm'); for (let i = 0; i < 2; i++) f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    await p8.waitForTimeout(400);
    const sent = calls('enter') - before;
    const busy = await p8.evaluate(() => ({ btn: document.getElementById('mineBtn').textContent, back: document.getElementById('mineBack').disabled }));
    S.release();
    await p8.waitForSelector('#app:not([hidden])');
    check('驗證還沒回來時又送了一次：只送出一次；等候時按鈕停用並寫「設定中…」', sent === 1 && busy.btn === '設定中…' && busy.back === true && await p8.textContent('#whoName') === '王曉明 老師' && acct('王曉明')[1] === '已設定', [sent, busy]);
    await p8.done();
  });

  await group('我的繳交：電子檔上傳', async () => {
    S.reset();
    const page = await enterAs('陳小美');
    check('列出我命題的兩份試卷', await cards(page, 'authorGrid') === '三年級英語文,五年級英語文', await cards(page, 'authorGrid'));
    check('列出我審題的一份試卷', await cards(page, 'reviewGrid') === '三年級社會');
    const rows = await page.$$eval('#authorGrid .paper:first-child .slot', ls => ls.map(l => ({ name: l.querySelector('b').firstChild.textContent, hard: l.classList.contains('hard'), btn: !!l.querySelector('button'), cb: !!l.querySelector('input[type=checkbox]') })));
    check('英語文有四個項目，沒有解答與其他附件', rows.map(r => r.name).join() === '試卷,命題自我檢核表,審題進度表,聽力音檔', rows);
    check('命題自我檢核表、審題進度表只有打勾，沒有上傳按鈕', rows.filter(r => r.hard).map(r => r.name).join() === '命題自我檢核表,審題進度表' && rows.filter(r => r.hard).every(r => r.cb && !r.btn) && rows.filter(r => !r.hard).every(r => r.btn && !r.cb), rows);
    const rv = await page.evaluate(() => { const c = document.querySelector('#reviewGrid .paper'); return { slots: [...c.querySelectorAll('.slot b')].map(b => b.firstChild.textContent).join(), btns: c.querySelectorAll('button').length, note: !!c.querySelector('form.note') }; });
    check('審題的卡片只有審題進度表可以打勾，沒有上傳按鈕與印製備註', rv.slots === '審題進度表' && rv.btns === 0 && !rv.note, rv);

    S.log.length = 0;
    await choose(page, '三年級英語文 試卷：選擇檔案', '三年級英語期末試卷.docx');
    check('上傳成功的提示', /已收到 三年級英語文「試卷」（第 1 版）/.test(await waitToast(page, /已收到/)));
    let t = await rowText(page, 'g3-英語文|paper');
    check('顯示檔名、時間與版次', /三年級英語期末試卷\.docx/.test(t) && /\d{1,2}\/\d{1,2} \d{2}:\d{2}　第 1 版/.test(t) && /重新上傳/.test(t) && !/老師上傳/.test(t), t);
    check('上傳完焦點回到同一個按鈕', await page.evaluate(() => document.activeElement.getAttribute('data-key')) === 'g3-英語文|paper');
    check('網頁送出的上傳請求沒有帶老師姓名（是誰由後端依登入憑證決定）', S.log.filter(l => l.fn === 'upload').map(l => l.keys).join() === 'b64,name,paperId,slot' && !page.posts.some(p => /"teacher"/.test(p)), S.log.filter(l => l.fn === 'upload'));
    check('上傳之後，選好的檔案不留在選檔欄位裡（同一台電腦換人使用時拿不到上一位的試卷）', await pickLeft(page) === '0|', await pickLeft(page));
    await choose(page, '三年級英語文 試卷：重新上傳', '三年級英語期末試卷_修正.docx');
    await waitToast(page, /第 2 版/);
    t = await rowText(page, 'g3-英語文|paper');
    check('重新上傳變成第 2 版', /_修正\.docx/.test(t) && /第 2 版/.test(t), t);
    check('兩個版本都存進教務組的資料夾', S.be.env.drive.files.length === 2 && S.be.env.drive.files.every(f => f.path.startsWith('測試收件資料夾/三年級/三年級_英語文_試卷_陳小美_v')), S.be.env.drive.files.map(f => f.path));
    check('送到後端的內容和原檔一樣', Buffer.from(S.be.env.drive.files[0].bytes.map(b => b & 255)).toString('utf8') === '假的內容 三年級英語期末試卷.docx');
    await choose(page, '三年級英語文 聽力音檔：選擇檔案', 'virus.exe');
    check('收不了的檔案類型有說明', /這種檔案目前收不了/.test(await waitToast(page, /收不了/)) && S.be.env.drive.files.length === 2);
    check('收不了的檔案也不留在選檔欄位裡', await pickLeft(page) === '0|', await pickLeft(page));
    await choose(page, '三年級英語文 聽力音檔：選擇檔案', 'empty.docx', '');
    check('空檔案有說明', /空的檔案/.test(await waitToast(page, /空的/)) && S.be.env.drive.files.length === 2);
    await choose(page, '三年級英語文 聽力音檔：選擇檔案', '聽力.mp3');
    await waitToast(page, /聽力音檔/);
    check('我的命題：選交項目不算在必交數量裡', /已交 1 \/ 6 項/.test(await page.textContent('#myCount')), await page.textContent('#myCount'));
    check('頁面上沒有任何下載或開啟檔案的連結（只有「回主頁」）', await page.$$eval('#app a', as => as.map(a => a.getAttribute('href')).join()) === '../submit/' && !/drive\.google|https?:\/\//.test(await page.evaluate(() => document.getElementById('app').innerHTML)));
    check('後端回給網頁的資料裡沒有任何檔案連結', !(await bodies(page)).some(b => /https?:\/\/|drive\.google|"url"|"link"/i.test(b)));
    await page.click('#logoutBtn'); await page.waitForSelector('#loginForm:not([hidden])');
    check('登出後，選檔欄位裡沒有檔案', await pickLeft(page) === '0|', await pickLeft(page));
    await page.done();

    // 選檔視窗還開著就登出、換另一位老師登入：之後才選的檔案不會用下一位老師的身分送出
    S.reset();
    const q = await enterAs('陳小美');
    const [held] = await Promise.all([q.waitForEvent('filechooser'), q.click('button[aria-label="三年級英語文 試卷：選擇檔案"]')]);
    await q.click('#logoutBtn'); await q.waitForSelector('#loginForm:not([hidden])');
    await signIn(q, '王曉明');
    const sentBefore = calls('upload');
    await held.setFiles({ name: '上一位老師選的試卷.docx', mimeType: 'application/octet-stream', buffer: Buffer.from('上一位老師的試卷內容') });
    await q.waitForTimeout(500);
    check('選檔視窗還開著就換人登入：之後選的檔案不會送出，也不留在欄位裡', calls('upload') === sentBefore && S.be.env.drive.files.length === 0 && await toastText(q) === '' && await pickLeft(q) === '0|' && await q.textContent('#whoName') === '王曉明 老師', [calls('upload') - sentBefore, await toastText(q), await pickLeft(q)]);
    await q.done();
  });

  await group('我的繳交：紙本打勾', async () => {
    S.reset();
    const page = await enterAs('陳小美');
    const cb = 'input[aria-label="三年級英語文 命題自我檢核表：已放籃子內"]';
    // 放哪裡寫在勾選方框上方（115.12.30 管理者）：打勾前後都看得到
    const above = k => page.evaluate(key => { const cb = document.querySelector('input[data-key="' + key + '"]'), li = cb.closest('.slot'), n = li.querySelector('.putat'), a = n.getBoundingClientRect(), b = cb.closest('.tick').getBoundingClientRect(); return { t: n.textContent, up: a.bottom <= b.top + 1 && a.height > 10, px: parseFloat(getComputedStyle(n).fontSize) }; }, k);
    const w1 = await above('g3-英語文|check'), w2 = await above('g3-英語文|review');
    check('命題自我檢核表：方框上方寫「放在教務組桌上綠色籃子內」', w1.t === '放在教務組桌上綠色籃子內' && w1.up && w1.px >= 14, w1);
    check('審題進度表：方框上方寫「審題進度表放在教務組桌上綠色籃子內，請簽名並勾選」', w2.t === '審題進度表放在教務組桌上綠色籃子內，請簽名並勾選' && w2.up && w2.px >= 14, w2);
    S.log.length = 0;
    await page.check(cb);
    check('打勾後的提示', /已記下：三年級英語文「命題自我檢核表」已放在教務組桌上綠色籃子內/.test(await waitToast(page, /已記下/)));
    let t = await rowText(page, 'g3-英語文|check');
    check('打勾後仍寫放在哪裡，並顯示時間', /放在教務組桌上綠色籃子內/.test(t) && /\d{1,2}\/\d{1,2} \d{2}:\d{2}/.test(t) && !/老師勾選/.test(t), t);
    check('勾選狀態保留、焦點還在同一格', await page.isChecked(cb) && await page.evaluate(() => document.activeElement.getAttribute('data-key')) === 'g3-英語文|check');
    check('打勾不會上傳任何檔案', S.be.env.drive.files.length === 0);
    check('後端記下紙本，記的是登入的那位老師', S.be.sheet('繳交紀錄')[1][7] === '（紙本）已放綠色籃子內' && S.be.sheet('繳交紀錄')[1][6] === '陳小美' && S.log.filter(l => l.fn === 'mark').map(l => l.keys).join() === 'done,paperId,slot', [S.be.sheet('繳交紀錄')[1], S.log.filter(l => l.fn === 'mark')]);
    await page.uncheck(cb);
    await waitToast(page, /已取消/);
    check('可以取消打勾', !(await page.isChecked(cb)) && !/\d{2}:\d{2}/.test(await rowText(page, 'g3-英語文|check')));
    // 三項到齊
    await page.check(cb); await waitToast(page, /已記下/);
    await choose(page, '三年級英語文 試卷：選擇檔案', 'a.docx'); await waitToast(page, /「試卷」/);
    check('還差一項時沒有「已交齊」', !(await page.$('#authorGrid .paper:first-child .stamp')) && /已交 2 \/ 3/.test(await page.textContent('#authorGrid .paper:first-child .cnt')));
    await page.check('input[aria-label="三年級英語文 審題進度表：已簽名勾選完畢"]'); await waitToast(page, /審題進度表/);
    check('三項到齊蓋上「已交齊」', await page.textContent('#authorGrid .paper:first-child .stamp') === '已交齊' && /已交 3 \/ 6 項/.test(await page.textContent('#myCount')));
    // 同一時間有別人在寫入
    S.be.env.lockBusy = true;
    await page.click('input[aria-label="五年級英語文 審題進度表：已簽名勾選完畢"]');
    check('後端忙碌時有說明，勾選回到原本的狀態', /請稍候/.test(await waitToast(page, /稍候/)) && !(await page.isChecked('input[aria-label="五年級英語文 審題進度表：已簽名勾選完畢"]')));
    S.be.env.lockBusy = false;
    await page.done();

    // 審題老師看到命題老師已經勾好
    const rv = await enterAs('林志豪');
    t = await rowText(rv, 'g3-英語文|review');
    check('審題老師看到「陳小美 老師勾選」', /已簽名勾選完畢/.test(t) && /陳小美 老師勾選/.test(t) && await rv.textContent('#reviewGrid .paper .stamp') === '已完成', t);
    await rv.uncheck('input[aria-label="三年級英語文 審題進度表：已簽名勾選完畢"]'); await waitToast(rv, /已取消/);
    await rv.check('input[aria-label="三年級英語文 審題進度表：已簽名勾選完畢"]'); await waitToast(rv, /已記下/);
    check('審題老師自己勾：不寫別人勾選', !/老師勾選/.test(await rowText(rv, 'g3-英語文|review')));
    const seen = (await bodies(rv)).join('\n');
    check('審題老師拿不到命題老師的檔名（a.docx、b.pdf）', !/a\.docx|b\.pdf/.test(seen) && !/a\.docx|b\.pdf/.test(await rv.content()), (seen.match(/.{30}(a\.docx|b\.pdf).{10}/) || [])[0]);
    await rv.done();
  });

  await group('繳交進度：每位老師都看得到，但看不到別人的檔名與備註', async () => {
    S.reset();
    const page = await enterAs('王曉明');
    await page.click('#tab-all');
    check('標題是「繳交進度」', await page.textContent('#p-all h2') === '繳交進度' && await page.textContent('#tab-all') === '繳交進度');
    const people = () => page.$$eval('#people .person', ps => ps.map(p => ({ name: p.querySelector('header b').textContent, me: !!p.querySelector('.me'), st: p.querySelector('.st').textContent, todo: [...p.querySelectorAll('.todo li')].map(l => l.textContent.replace(/\s+/g, ' ').trim()) })));
    let ps = await people();
    check('六位老師照名單順序列出', ps.map(p => p.name).join() === NAMES.map(n => n + ' 老師').join(), ps.map(p => p.name));
    check('自己那一張有「我」', ps.filter(p => p.me).map(p => p.name).join() === '王曉明 老師');
    check('狀態只有「已交齊」或「尚待繳交」', ps.every(p => p.st === '尚待繳交' || p.st === '已交齊'), ps.map(p => p.st));
    check('列出還沒交的項目（命題在前、審題在後）', ps[0].todo.join('|') === '命題一年級國語文試卷、命題自我檢核表（紙本）、審題進度表（紙本）|命題一年級數學試卷、命題自我檢核表（紙本）、審題進度表（紙本）|審題二年級國語文審題進度表（紙本）', ps[0].todo);
    const txt = await page.textContent('#people');
    check('每位老師那一區沒有分數、比例或百分比', !/\d+\s*\/\s*\d+|%|％/.test(txt), (txt.match(/\d+\s*\/\s*\d+|%/) || [])[0]);
    check('說明寫清楚：別人只看得到交了沒有', /只列出各個項目交了沒有/.test(await page.textContent('#p-all .lead')) && /檔名與印製備註只有命題老師本人和教務組看得到/.test(await page.textContent('#p-all .lead')));
    // 王曉明把自己的都交齊，再寫一則印製備註
    await page.click('#tab-mine');
    for (const paper of ['一年級國語文', '一年級數學']) {
      await choose(page, `${paper} 試卷：選擇檔案`, paper + '機密試卷.docx'); await waitToast(page, new RegExp(paper + '「試卷」'));
      await page.check(`input[aria-label="${paper} 命題自我檢核表：已放籃子內"]`); await waitToast(page, new RegExp(paper + '「命題自我檢核表」'));
      await page.check(`input[aria-label="${paper} 審題進度表：已簽名勾選完畢"]`); await waitToast(page, new RegExp(paper + '「審題進度表」'));
    }
    await page.fill('input[aria-label="一年級國語文 印製備註"]', '彩色列印三十份');
    await page.click('button[aria-label="儲存 一年級國語文 的印製備註"]'); await waitToast(page, /備註已經送給教務組/);
    await page.check('input[aria-label="二年級國語文 審題進度表：已簽名勾選完畢"]'); await waitToast(page, /二年級國語文「審題進度表」/);
    await page.click('#tab-all');
    await page.waitForFunction(() => document.querySelector('#people .person .st').textContent === '已交齊');
    ps = await people();
    check('交齊的老師顯示「已交齊」，下面不再列項目', ps[0].st === '已交齊' && ps[0].todo.length === 0, ps[0]);
    check('另一位老師少了對方幫忙勾的審題進度表', ps[1].todo.join('|') === '命題二年級國語文試卷、命題自我檢核表（紙本）', ps[1].todo);
    check('上方顯示全校已收的項目數', await page.textContent('#sAll') === '7 / 24 項', await page.textContent('#sAll'));
    // 一覽表
    const head = await page.$$eval('#matrixHead th', ts => ts.map(t => t.textContent));
    check('一覽表的領域由名單決定', head.join() === '年級,國語文,數學,自然科學,社會,英語文', head);
    const cell = await page.$eval('#matrix tr:first-child td', td => ({ t: td.textContent, full: td.classList.contains('full'), aria: td.querySelector('.pips').getAttribute('aria-label'), on: td.querySelectorAll('.pips i.on').length }));
    check('一覽表：交齊的格子三個小方塊都亮', cell.full && cell.on === 3 && cell.aria === '試卷已收到、命題自我檢核表已收到、審題進度表已收到', cell);
    check('沒有排評量的領域是「—」', await page.$eval('#matrix tr:first-child td:nth-child(4)', td => td.textContent) === '—');
    check('有「更新」按鈕與更新時間', /更新於 \d{1,2}:\d{2}/.test(await page.textContent('#updAt')) && await page.isEnabled('#refreshBtn'));
    await page.done();

    // 另一位老師登入：進度一樣看得到，但拿不到別人的檔名、時間、備註
    const other = await enterAs('黃建國');
    await other.click('#tab-all');
    await other.waitForFunction(() => document.querySelectorAll('#people .person').length === 6);
    const o = await other.$$eval('#people .person', ps => ps.map(p => p.querySelector('header b').textContent + ':' + p.querySelector('.st').textContent));
    check('別的老師登入也看得到誰交齊、誰還有項目', o[0] === '王曉明 老師:已交齊' && o.slice(1).every(x => /尚待繳交$/.test(x)), o);
    const oc = await other.$eval('#matrix tr:first-child td', td => ({ full: td.classList.contains('full'), on: td.querySelectorAll('.pips i.on').length }));
    check('別的老師的一覽表同樣顯示交齊', oc.full && oc.on === 3 && await other.textContent('#sAll') === '7 / 24 項', oc);
    await other.click('#refreshBtn'); await other.waitForFunction(() => !document.getElementById('refreshBtn').disabled);
    const got = (await bodies(other)).join('\n'), dom = await other.content();
    check('別的老師拿到的資料裡：沒有別人的檔名、上傳時間、版次與印製備註', !/機密試卷|彩色列印三十份/.test(got) && !/"at":|"by":|"size":|"v":/.test(got) && /"g1-國語文":\{"paper":\{"on":true\},"check":\{"on":true\},"review":\{"on":true\}\}/.test(got), (got.match(/.{40}("at"|"by"|"size"|"v"|機密|彩色).{40}/) || [got.slice(0, 400)])[0]);
    check('別的老師的畫面原始碼裡也找不到', !/機密試卷|彩色列印三十份/.test(dom));
    // 教務組在試算表改了名單：按「更新」就看到
    S.be.env.type(S.be.book(), '命審題名單', [['四', '國語文', '黃建國', '王曉明', '無']], 10);
    await other.click('#refreshBtn');
    await other.waitForFunction(() => document.querySelectorAll('#matrix tr').length === 6);
    await other.click('#tab-mine');
    check('名單更新後出現新的試卷', (await cards(other, 'authorGrid')).split(',').includes('四年級國語文'));
    // 名單裡拿掉目前登入的老師：這個登入就失效了
    S.be.env.type(S.be.book(), '命審題名單', [['五', '自然科學', '張雅婷', '', ''], ['', '', '', '', ''], ['', '', '', '', ''], ['', '', '', '', '']], 7);
    await other.click('#tab-all');
    await other.waitForSelector('#login:not([hidden])');
    check('登入的老師已經不在名單上：回到登入頁並說明', /登入已逾時或已失效/.test(await other.textContent('#loginErr')) && !(await other.isVisible('#app')) && await other.evaluate(() => sessionStorage.getItem('tk')) === null);
    await login(other); await other.waitForSelector('#whoStep:not([hidden])');
    check('重新登入時，名單上已經沒有這位老師', !(await other.$$eval('#names button', bs => bs.map(b => b.firstChild.textContent))).includes('黃建國'));
    await other.done();
  });

  await group('把檔案拖到卡片上', async () => {
    S.reset();
    const page = await enterAs('陳小美');
    await drop(page, '五年級英語文', [{ name: '五英期末試卷.docx' }, { name: '五英解答.pdf' }, { name: '五英審題表.pdf' }, { name: '命題自我檢核紀錄表.docx' }, { name: 'listening.mp3' }, { name: '五英試卷_審題後修正.docx' }]);
    check('紙本項目和解答的檔案不上傳，並說明原因', (m => /命題自我檢核表、審題進度表是紙本.*這 2 個檔案沒有上傳.*解答不用交，這 1 個檔案沒有上傳/.test(m))(await waitToast(page, /紙本/)));
    const files = S.be.env.drive.files.map(f => f.name.replace(/_\d{4}-\d{4}/, ''));
    check('依檔名自動歸類', files.join() === '五年級_英語文_試卷_陳小美_v1.docx,五年級_英語文_聽力音檔_陳小美_v1.mp3,五年級_英語文_試卷_陳小美_v2.docx', files);
    check('紙本項目沒有被勾起來', !(await page.isChecked('input[aria-label="五年級英語文 審題進度表：已簽名勾選完畢"]')) && !(await page.isChecked('input[aria-label="五年級英語文 命題自我檢核表：已放籃子內"]')));
    await drop(page, '五年級英語文', [{ name: 'mystery.docx' }]);
    await page.waitForSelector('#pickDlg[open]');
    const choices = await page.$$eval('#pickChoices button', bs => bs.map(b => b.textContent));
    check('猜不出來時請老師選，選項沒有紙本項目', choices.join() === '試卷,聽力音檔（選交）' && await page.textContent('#pickName') === 'mystery.docx', choices);
    await page.click('#pickChoices button:has-text("聽力音檔")');
    await waitToast(page, /聽力音檔/);
    check('選了以後上傳到那一項', /mystery\.docx/.test(await rowText(page, 'g5-英語文|audio')));
    const n0 = S.be.env.drive.files.length;
    await drop(page, '五年級英語文', [{ name: '五英雙向細目表.docx' }, { name: '聽力稿.docx' }]);
    check('細目表、聽力稿不用交：不上傳，並說明', /細目表、聽力稿這類附件不用交，這 2 個檔案沒有上傳/.test(await waitToast(page, /附件不用交/)) && S.be.env.drive.files.length === n0);
    await drop(page, '五年級英語文', [{ name: '五英期末試卷（含解答）.pdf' }]);
    check('「試卷（含解答）」照試卷收', /「試卷」（第 3 版）/.test(await waitToast(page, /第 3 版/)));
    await drop(page, '五年級英語文', [{ name: 'what.pdf' }]);
    await page.waitForSelector('#pickDlg[open]');
    const n = S.be.env.drive.files.length;
    await page.click('#pickSkip');
    await page.waitForSelector('#pickDlg:not([open])', { state: 'attached' });
    check('可以先不上傳', S.be.env.drive.files.length === n);
    // 選到一半登出：視窗關掉，剩下的檔案不再處理
    await drop(page, '五年級英語文', [{ name: 'later.pdf' }, { name: '五英解答_新版.pdf' }]);
    await page.waitForSelector('#pickDlg[open]');
    await page.evaluate(() => document.getElementById('logoutBtn').click());
    await page.waitForSelector('#login:not([hidden])');
    await page.waitForTimeout(300);
    check('選到一半登出：視窗關掉，後面的檔案沒有上傳', !(await page.evaluate(() => document.getElementById('pickDlg').open)) && S.be.env.drive.files.length === n && await page.textContent('#pickName') === '');
    check('選到一半登出：等著歸類的檔案不留在網頁裡（視窗的按鈕不再連著那些檔案）', await page.evaluate(() => document.getElementById('pickSkip').onclick === null && document.getElementById('pickDlg').oncancel === null && document.getElementById('pickChoices').children.length === 0));
    await page.done();
  });

  await group('列印試卷：排成 A3', async () => {
    const L = require('../vendor/pdf-lib.min.js');
    const pdf = async (n, size, more) => { const d = await L.PDFDocument.create(), f = await d.embedFont('Helvetica'); for (let i = 0; i < n; i++) { const p = d.addPage(size); p.drawText('Page ' + (i + 1), { x: 50, y: size[1] - 80, size: 30, font: f }); if (more) more(p, d); } return Buffer.from(await d.save()); };
    const A4 = [595.28, 841.89], sizes = async b => (await L.PDFDocument.load(b)).getPages().map(p => Math.round(p.getWidth()) + 'x' + Math.round(p.getHeight())).join();
    S.reset();
    const page = await enterAs('陳小美');
    // 測試用的瀏覽器沒有列印視窗：記下網頁做出來的 PDF、按「列印」時打開的框
    await page.evaluate(() => { window.__pdf = []; const f = URL.createObjectURL; URL.createObjectURL = b => { window.__pdf.push(b); return f.call(URL, b); }; });
    const last = async () => Buffer.from(await page.evaluate(async () => { const b = window.__pdf[window.__pdf.length - 1], u = new Uint8Array(await b.arrayBuffer()); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(t); }), 'base64');
    const ready = () => page.waitForFunction(() => { const d = document.getElementById('adDlg'), b = d.querySelector('.dlgbtns .primary'); return d.open && b && !b.disabled; }, null, { timeout: 15000 });
    const btn0 = 'button[data-key="g3-英語文|print"]';
    check('還沒上傳試卷時沒有列印鈕', !(await page.$(btn0)));
    await choose(page, '三年級英語文 試卷：選擇檔案', '三英期末.pdf', await pdf(4, A4)); await waitToast(page, /已收到/);
    const l = await page.$eval(btn0, b => ({ t: b.textContent, a: b.getAttribute('aria-label'), same: b.parentNode.querySelectorAll('button').length }));
    check('上傳以後，「重新上傳」旁邊多了「列印 A3 給審題老師修正用」「下載」', l.t === '列印 A3 給審題老師修正用' && l.a === '三年級英語文 試卷：列印 A3 給審題老師修正用' && l.same === 3 && await page.textContent('button[data-key="g3-英語文|save"]') === '下載', l);
    S.log.length = 0;
    await page.click(btn0); await ready();
    check('只向後端要自己這一份', S.log.filter(x => x.fn).map(x => x.fn + ':' + x.keys).join() === 'print:paperId', S.log);
    let info = await page.$eval('#adDlgBody', e => e.textContent), b = await last();
    check('A4 四頁：兩頁併成一面 A3 橫式，雙面印一張', await sizes(b) === '1191x842,1191x842' && /原檔 4 頁，印出來是 A3 2 面，雙面印 1 張/.test(info), [await sizes(b), info]);
    check('寫出列印視窗要選什麼', /紙張 A3、雙面、沿短邊翻頁/.test(info), info);
    await page.check('input[name="prhow"][value="one"]'); await ready();
    info = await page.$eval('#adDlgBody', e => e.textContent); b = await last();
    check('可以改成一頁放大成一面 A3', await sizes(b) === '842x1191,842x1191,842x1191,842x1191' && /A3 4 面，雙面印 2 張/.test(info) && /沿長邊翻頁/.test(info), [await sizes(b), info]);
    const sv = await page.$eval('#adDlgBtns a', a => [a.getAttribute('download'), a.getAttribute('href').slice(0, 5), a.textContent].join('|'));
    check('可以存成 PDF', sv === '三年級英語文_試卷_A3.pdf|blob:|存成 PDF', sv);
    await page.click('#adDlgBtns .primary');
    check('按「列印」：在同一頁打開列印（用剛排好的 A3）', await page.$eval('#prFrame', f => f.src) === await page.$eval('#adDlgBtns a', a => a.href));
    await page.click('#adDlgBtns .btn:text-is("關閉")');
    check('關閉以後不留檔案', !(await page.$('#prFrame')) && !(await page.isVisible('#adDlg')) && await page.$eval('#adDlgBtns', e => e.children.length) === 0);
    // 本來就是 A3：照原樣；單頁、橫式：放大；Word：說明改用 PDF；有密碼的 PDF：說明
    const again = async (name, content, re) => { await choose(page, '三年級英語文 試卷：重新上傳', name, content); await waitToast(page, re); };
    const a3 = await pdf(2, [1190.55, 841.89]);
    await again('a3.pdf', a3, /第 2 版/); await page.click(btn0); await ready();
    check('原檔就是 A3：一個位元都不改，也不用選排法', (await last()).equals(a3) && !(await page.$('input[name="prhow"]')) && /A3，照原樣印/.test(await page.$eval('#adDlgBody', e => e.textContent)));
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.getElementById('adDlg').open);
    await again('b4.pdf', await pdf(2, [1031.8, 728.5]), /第 3 版/); await page.click(btn0); await ready();
    check('B4 橫式：放大成 A3 橫式', await sizes(await last()) === '1191x842,1191x842');
    await page.click('#adDlgBtns .btn:text-is("關閉")');
    await again('三英.docx', undefined, /第 4 版/); S.log.length = 0; await page.click(btn0); await page.waitForSelector('#adDlg[open]');
    const w = await page.$eval('#adDlgBody', e => e.textContent);
    check('Word 檔：說明換成 PDF 的三個步驟，不去拿檔案', /Word 檔，請換成 PDF 再列印，版面才不會跑掉/.test(w) && /另存新檔/.test(w) && /重新上傳/.test(w) && /直接從 Word 列印/.test(w) && !S.log.some(x => x.fn === 'print'), w);
    const [wd] = await Promise.all([page.waitForEvent('download'), page.click('#adDlgBtns .btn:text-is("下載 Word 檔")')]);
    check('Word 檔的說明裡可以直接下載原檔', wd.suggestedFilename() === '三英.docx' && !(await page.isVisible('#adDlg')), wd.suggestedFilename());
    await again('broken.pdf', '這不是 PDF', /第 5 版/); await page.click(btn0);
    check('打不開的檔案有說明，按鈕恢復', /打不開/.test(await waitToast(page, /打不開/)) && await page.isEnabled(btn0));
    await page.done();
    // 審題老師沒有列印鈕
    const rv = await enterAs('林志豪');
    check('審題的試卷沒有列印鈕、下載鈕', !(await rv.$('#reviewGrid button')) && !(await rv.$(btn0)) && !(await rv.$('button[data-key="g3-英語文|save"]')));
    await rv.done();
  });

  await group('下載自己的試卷', async () => {
    S.reset();
    const page = await enterAs('陳小美'), sv = 'button[data-key="g3-英語文|save"]';
    check('還沒上傳試卷時沒有下載鈕', !(await page.$(sv)));
    const raw = Buffer.from([0x50, 0x4b, 3, 4, 0, 255, 128, 10, 13, 200]);
    await choose(page, '三年級英語文 試卷：選擇檔案', '115-1三英期末(定稿).docx', raw); await waitToast(page, /已收到/);
    check('下載鈕的名稱', await page.getAttribute(sv, 'aria-label') === '三年級英語文 試卷：下載' && await page.textContent(sv) === '下載');
    S.log.length = 0;
    const [d] = await Promise.all([page.waitForEvent('download'), page.click(sv)]);
    check('檔名和上傳時一樣，內容一個位元都沒變', d.suggestedFilename() === '115-1三英期末(定稿).docx' && fs.readFileSync(await d.path()).equals(raw), d.suggestedFilename());
    check('只向後端要自己這一份', S.log.filter(x => x.fn).map(x => x.fn + ':' + x.keys).join() === 'print:paperId', S.log);
    check('提示在哪裡、共用電腦要記得刪', /已下載，在這台裝置的「下載」資料夾。共用電腦用完，記得把檔案刪掉/.test(await waitToast(page, /已下載/)));
    check('下載完按鈕恢復，網頁裡不留連結', await page.isEnabled(sv) && !(await page.$('body > a[download]')));
    S.be.env.drive.files[0].trashed = true; await page.click(sv);
    check('檔案不在了：說明，按鈕恢復', /請重新上傳/.test(await waitToast(page, /找不到這個檔案/)) && await page.isEnabled(sv) && S.be.errors.length === 1); S.be.errors.length = 0;
    await page.done();
  });

  await group('印製備註、重新整理、登出', async () => {
    S.reset();
    const page = await enterAs('陳小美');
    S.log.length = 0;
    await page.fill('input[aria-label="三年級英語文 印製備註"]', '=1+1 需彩色');
    await page.click('button[aria-label="儲存 三年級英語文 的印製備註"]');
    check('備註存好的提示', /備註已經送給教務組/.test(await waitToast(page, /備註/)));
    check('試算表裡是文字，記的是登入的那位老師', S.be.sheet('印製備註')[1][4] === '=1+1 需彩色' && S.be.sheet('印製備註')[1][3] === '陳小美' && S.be.env.parseLog.every(p => p.sheet === '進度總表') && S.log.filter(l => l.fn === 'note').map(l => l.keys).join() === 'paperId,text', S.be.sheet('印製備註')[1]);
    await page.check('input[aria-label="三年級英語文 命題自我檢核表：已放籃子內"]'); await waitToast(page, /已記下/);
    await page.reload();
    await page.waitForSelector('#authorGrid .paper');
    check('重新整理不用再打密碼，老師與資料都在', await page.textContent('#whoName') === '陳小美 老師' && await page.inputValue('input[aria-label="三年級英語文 印製備註"]') === '=1+1 需彩色' && await page.isChecked('input[aria-label="三年級英語文 命題自我檢核表：已放籃子內"]') && !(await page.isVisible('#login')));
    // 正在打備註時，背景更新不會把字洗掉
    await page.fill('input[aria-label="五年級英語文 印製備註"]', '打到一半');
    await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await page.click('#tab-all'); await page.click('#tab-mine');
    check('切換分頁後打到一半的備註還在', await page.inputValue('input[aria-label="五年級英語文 印製備註"]') === '打到一半');
    // 一邊上傳一邊打備註：上傳完成重畫時，字和游標都還在
    S.apiMode = 'slow';
    await choose(page, '五年級英語文 試卷：選擇檔案', '慢慢傳.docx');
    await page.waitForFunction(() => /上傳中/.test(document.querySelector('[data-key="g5-英語文|paper"]').closest('li').textContent));
    await page.click('input[aria-label="五年級英語文 印製備註"]');
    await page.keyboard.press('End'); await page.keyboard.type('，再補幾個字');
    S.release();
    await waitToast(page, /已收到 五年級英語文「試卷」/);
    const typing = await page.evaluate(() => { const a = document.activeElement; return { key: a.getAttribute('data-key'), v: a.value, s: a.selectionStart }; });
    check('上傳完成時，正在打的備註和游標都還在', typing.key === 'g5-英語文|note' && typing.v === '打到一半，再補幾個字' && typing.s === typing.v.length, typing);
    await page.keyboard.type('！');
    await page.click('button[aria-label="儲存 五年級英語文 的印製備註"]'); await waitToast(page, /備註已經送給教務組/);
    check('接著存檔，存進去的是完整的字', S.be.sheet('印製備註').some(r => r[0] === 'g5-英語文' && r[4] === '打到一半，再補幾個字！'), S.be.sheet('印製備註'));
    // 教務組在試算表改了期限：按「更新」後抬頭與說明都跟著換
    S.be.env.type(S.be.book(), '設定', [['2027/1/6']], S.be.sheet('設定').findIndex(r => r[0] === '繳交期限') + 1, 2);
    await page.click('#tab-all'); await page.click('#refreshBtn');
    await page.waitForFunction(() => /1\/6/.test(document.getElementById('sDeadline').textContent));
    check('期限改了以後，上方與繳交說明都更新', /1\/6（三）/.test(await page.textContent('#sDeadline')) && /1\/6（三）/.test(await page.textContent('#rDeadline')));
    check('期限不是評量日的七天前時，不寫「一週前」', await page.textContent('#ruleDeadline') === '繳交期限：1/6（三）。教務組收齊後還需要時間排版送印。', await page.textContent('#ruleDeadline'));
    S.be.env.type(S.be.book(), '設定', [['2027/1/5']], S.be.sheet('設定').findIndex(r => r[0] === '繳交期限') + 1, 2);
    await page.click('#refreshBtn');
    await page.waitForFunction(() => /1\/5/.test(document.getElementById('sDeadline').textContent));
    await page.click('#tab-mine');
    // 鍵盤操作分頁
    await page.focus('#tab-mine'); await page.keyboard.press('ArrowRight');
    check('方向鍵切換分頁', await page.getAttribute('#tab-all', 'aria-selected') === 'true' && await page.isVisible('#p-all') && !(await page.isVisible('#p-mine')));
    await page.keyboard.press('End');
    check('End 鍵到最後一個分頁', await page.getAttribute('#tab-rules', 'aria-selected') === 'true' && await page.isVisible('#p-rules'));
    const rules = await page.textContent('#p-rules');
    check('繳交說明的內容', /每份試卷有三個項目/.test(rules) && !/解答/.test(rules) && /審題進度表放在教務組桌上綠色籃子內，請簽名並勾選/.test(rules) && /1\/5（二），也就是評量日的一週前/.test(rules) && /測試國民小學115學年度第1學期第2次學習定期評量（　）領域試卷/.test(rules) && /A3 雙面一張/.test(rules) && /上限 20 MB/.test(rules), rules);
    check('繳交說明寫出登入方式、誰來繳交、別人看得到什麼', /個人密碼在第一次使用時自己設定（至少 6 個字）/.test(rules) && /忘記的話可以請教務組重設/.test(rules) && /電子檔、命題自我檢核表與印製備註由命題老師處理；審題進度表由命題或審題老師其中一位打勾即可/.test(rules) && /其他老師只看得到各個項目交了沒有，看不到檔名與內容/.test(rules) && /超過 30 分鐘沒有操作，系統也會自動登出/.test(rules) && /用完先按「登出」再關掉分頁，瀏覽器詢問要不要儲存密碼時選「不儲存」，會比較安心/.test(rules), rules);
    // 登出，換另一位老師用同一台電腦
    await page.click('#logoutBtn');
    let html = await page.content();
    check('登出後回到登入頁第一步，密碼欄是空的', await page.isVisible('#loginForm') && !(await page.isVisible('#app')) && await page.inputValue('#pw') === '' && await page.evaluate(() => sessionStorage.getItem('tk')) === null && await page.evaluate(() => document.activeElement.id) === 'pw');
    check('登出後畫面上沒有留下老師姓名、試卷、檔名與備註', !NAME_RE.test(html) && !/需彩色|打到一半|慢慢傳/.test(html) && await empty(page) && await page.title() === '定期評量試卷繳交', (html.match(/.{20}(需彩色|打到一半|慢慢傳).{20}/) || [])[0]);
    await page.reload(); await page.waitForFunction(() => document.getElementById('loginVer').textContent !== '');
    check('登出後重新整理仍在登入頁', await page.isVisible('#login') && !(await page.isVisible('#app')));
    const from = (await bodies(page)).length;
    await signIn(page, '張雅婷');
    html = await page.content();
    const got = (await bodies(page, from)).join('\n');
    check('換另一位老師登入：只列出他的試卷，拿不到上一位老師的檔名與備註', await page.textContent('#whoName') === '張雅婷 老師' && await cards(page, 'authorGrid') === '五年級自然科學' && await cards(page, 'reviewGrid') === '五年級英語文,六年級數學' && !/需彩色|打到一半|慢慢傳/.test(html) && !/需彩色|打到一半|慢慢傳/.test(got), [await cards(page, 'authorGrid'), await cards(page, 'reviewGrid'), (got.match(/.{20}(需彩色|打到一半|慢慢傳).{20}/) || [])[0]]);
    check('上一位老師打到一半沒存的備註不會跑到這一位', await page.inputValue('input[aria-label="五年級自然科學 印製備註"]') === '');
    // 登入逾時
    S.be.env.props.TOKEN_SECRET = 'rotated';
    await page.click('input[aria-label="五年級自然科學 命題自我檢核表：已放籃子內"]');
    await page.waitForSelector('#login:not([hidden])');
    check('登入逾時回到登入頁並說明', /登入已逾時/.test(await page.textContent('#loginErr')) && !(await page.isVisible('#app')) && await page.evaluate(() => sessionStorage.getItem('tk')) === null);
    await signIn(page, '張雅婷');
    check('重新登入後回到自己的頁面', await page.textContent('#whoName') === '張雅婷 老師' && await cards(page, 'authorGrid') === '五年級自然科學');
    // 自己拼出來的登入憑證：重新整理時失效就回登入頁，不會卡住
    await page.evaluate(() => { sessionStorage.setItem('tk', 'T:9999999999999:' + encodeURIComponent('陳小美') + ':AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='); for (const k of ['alive', 'seen']) sessionStorage.setItem(k, String(Date.now())); });
    const askedForged = calls('status');
    await page.reload(); await page.waitForFunction(() => document.getElementById('loginVer').textContent !== '' && !document.getElementById('loginBtn').disabled && sessionStorage.getItem('tk') === null);
    check('自己拼出來的登入憑證沒有用：後端不認，停在登入頁，分頁裡的紀錄清掉', await page.isVisible('#loginForm') && !(await page.isVisible('#app')) && Object.keys((await kept(page)).s).length === 0 && calls('status') === askedForged + 1 && !NAME_RE.test(await page.content()), [await kept(page), calls('status') - askedForged]);
    await page.done();
  });

  /* 分頁關掉以後又被開回來（瀏覽器的「重新開啟已關閉的分頁」「啟動時還原上次的分頁」）：分頁裡的暫存（含登入憑證）原樣回來。網頁有兩道檢查：
     ① 載入方式：只有重新整理（reload）可以沿用。還原的分頁、按上一頁回來，瀏覽器回報的是 back_forward——這裡用「換到別的網址再按上一頁」做出同一種載入（awayAndBack）；
        從別的網址再開進來是 navigate（awayAndOpen）。
     ② 時間：重新載入時，在網頁自己的程式執行之前，把暫存裡記的時間往前撥（comeBack；這裡用的是重新整理，所以只會驗到 ②）。
     真的把分頁、瀏覽器關掉再還原，另外用有畫面的瀏覽器試（tests/real-browser/restore.js，見 README）。
     shift.alive＝網頁最後一次記「還開著」是幾毫秒前；shift.seen＝最後一次操作是幾毫秒前；null＝這個時間沒有記到；負數＝時間在未來 */
  const comeBack = async (page, shift) => {
    await page.addInitScript(sh => {
      if (window.__shifted || sessionStorage.getItem('tk') === null) return;
      window.__shifted = true;
      for (const k of ['alive', 'seen']) {
        if (sh[k] === null) sessionStorage.removeItem(k); else if (sh[k] !== undefined) sessionStorage.setItem(k, String(Date.now() - sh[k]));
      }
    }, shift);
    await page.reload();
    await page.waitForFunction(() => { const g = id => document.getElementById(id); return g('loginVer').textContent !== '' && (!g('app').hidden || (!g('loginBtn').disabled && sessionStorage.getItem('tk') === null)); });
  };
  const AWAY_RE = /這個分頁關閉或離開過，系統已經先登出/;
  const navType = page => page.evaluate(() => (performance.getEntriesByType('navigation')[0] || {}).type);
  const settled = page => page.waitForFunction(() => { const g = id => document.getElementById(id); return !!g('loginVer') && g('loginVer').textContent !== '' && (!g('app').hidden || (!g('loginBtn').disabled && sessionStorage.getItem('tk') === null)); });
  const awayAndBack = async page => {                              // 同一個分頁換到別的網址，再按「上一頁」回來（前後不到一秒）
    await page.goto(S.url + 'config.js');
    await page.goBack();
    await settled(page);
  };
  const awayAndOpen = async page => {                              // 同一個分頁換到別的網址，再用網址開進來（前後不到一秒）
    await page.goto(S.url + 'config.js');
    await page.goto(S.url);
    await settled(page);
  };
  const shown = (page, sel) => page.waitForSelector(sel, { timeout: 3000 }).catch(() => { });   // 等不到就往下，讓後面的檢查說明哪裡不對
  const out = async page => await page.isVisible('#loginForm') && !(await page.isVisible('#app')) && await steps(page) === STEP1 && Object.keys((await kept(page)).s).length === 0 && await empty(page) && !NAME_RE.test(await page.content());
  const ss = (page, k) => page.evaluate(k => sessionStorage.getItem(k), k);
  const afterIdle = async () => {
    await group('分頁關掉以後又開回來', async () => {
      S.reset();
      const a = await enterAs('陳小美');
      await choose(a, '三年級英語文 試卷：選擇檔案', '機密試卷.docx'); await waitToast(a, /已收到/);
      const asked = calls('status');
      await comeBack(a, { alive: 61000 });
      check('關掉超過一分鐘才開回來：要重新登入並說明，畫面與分頁裡都不留上一位老師的資料，也沒有再向後端要資料', await out(a) && AWAY_RE.test(await a.textContent('#loginErr')) && !/機密試卷/.test(await a.content()) && calls('status') === asked, [await a.textContent('#loginErr'), await kept(a), calls('status') - asked]);
      await signIn(a, '陳小美');
      check('重新登入就可以繼續，之前交的檔案還在', await a.textContent('#whoName') === '陳小美 老師' && /機密試卷\.docx/.test(await rowText(a, 'g3-英語文|paper') || ''));
      await a.done();

      const b = await enterAs('王曉明');
      const a0 = Number(await ss(b, 'alive')), s0 = Number(await ss(b, 'seen'));
      await b.waitForTimeout(5600);                                // 完全不碰網頁
      const a1 = Number(await ss(b, 'alive')), s1 = Number(await ss(b, 'seen'));
      check('登入中沒有操作：每隔幾秒記一次「網頁還開著」；「最近一次操作」的時間不動', a1 > a0 && Math.abs(Date.now() - a1) < 5600 && s1 === s0, [a0, a1, s0, s1]);
      await b.mouse.move(300, 300); await b.mouse.move(320, 330);
      const s2 = Number(await ss(b, 'seen'));
      check('有操作時，「最近一次操作」的時間跟著更新', s2 > s1 && Math.abs(Date.now() - s2) < 3000, [s1, s2]);
      const left = await b.evaluate(() => { sessionStorage.setItem('alive', '1'); window.dispatchEvent(new PageTransitionEvent('pagehide')); return Number(sessionStorage.getItem('alive')); });
      check('離開網頁（重新整理、換到別的網址）前再記一次', Math.abs(Date.now() - left) < 5000, left);
      await b.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false })));   // 一般的載入完成，不是「回到這一頁」
      await b.waitForTimeout(150);
      check('一般的載入完成：不受影響', await b.isVisible('#app') && await b.textContent('#whoName') === '王曉明 老師');
      await b.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));    // 瀏覽器把畫面留著，按「上一頁」時原樣拿出來
      await shown(b, '#loginForm:not([hidden])');
      check('按「上一頁」回到瀏覽器留著的畫面（才離開一下子）：登出並說明，畫面不留資料', await out(b) && AWAY_RE.test(await b.textContent('#loginErr')), [await b.textContent('#loginErr'), await kept(b)]);
      await signIn(b, '王曉明');
      await b.click('#logoutBtn'); await b.waitForSelector('#loginForm:not([hidden])');
      await b.evaluate(() => { window.dispatchEvent(new PageTransitionEvent('pagehide')); window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
      await b.waitForTimeout(5400);
      check('已經登出：分頁裡不再記任何時間，回到這一頁也不會跳出說明', await b.evaluate(() => sessionStorage.length) === 0 && await b.textContent('#loginErr') === '' && await steps(b) === STEP1, [await kept(b), await b.textContent('#loginErr')]);
      await b.done();

      const h = await enterAs('林志豪');
      const askedH = calls('status');
      await awayAndBack(h);
      check('換到別的網址再按「上一頁」回來（才離開一下子）：要重新登入並說明，沒有再向後端要資料', await navType(h) === 'back_forward' && await out(h) && AWAY_RE.test(await h.textContent('#loginErr')) && calls('status') === askedH, [await navType(h), await h.textContent('#loginErr'), await kept(h), calls('status') - askedH]);
      await signIn(h, '林志豪');
      await h.reload(); await h.waitForSelector('#app:not([hidden])');
      check('重新登入後馬上重新整理：不用再登入', await navType(h) === 'reload' && await h.textContent('#whoName') === '林志豪 老師' && Object.keys((await kept(h)).s).sort().join() === 'alive,seen,tk', [await navType(h), await kept(h)]);
      await h.done();

      const k = await enterAs('張雅婷');
      const askedK = calls('status');
      await awayAndOpen(k);
      check('換到別的網址，再用網址開進來（才離開一下子）：要重新登入並說明，沒有再向後端要資料', await navType(k) === 'navigate' && await out(k) && AWAY_RE.test(await k.textContent('#loginErr')) && calls('status') === askedK, [await navType(k), await k.textContent('#loginErr'), await kept(k), calls('status') - askedK]);
      await k.done();

      // 瀏覽器沒有回報這一次的載入方式（很舊的瀏覽器），或讀的時候出錯：不擋重新整理，照時間判斷
      const old1 = await enterAs('黃建國');
      await old1.addInitScript(() => { performance.getEntriesByType = () => []; });
      await old1.reload(); await settled(old1);
      check('瀏覽器沒有回報載入方式：重新整理不用再登入', await navType(old1) === undefined && await old1.isVisible('#app') && await old1.textContent('#whoName') === '黃建國 老師', [await navType(old1), await kept(old1)]);
      await comeBack(old1, { alive: 61000 });
      check('瀏覽器沒有回報載入方式：網頁停了超過一分鐘，仍然要重新登入', await out(old1) && AWAY_RE.test(await old1.textContent('#loginErr')), [await old1.textContent('#loginErr'), await kept(old1)]);
      await old1.done();
      const old2 = await enterAs('李大華');
      await old2.addInitScript(() => { Object.defineProperty(performance, 'getEntriesByType', { value: undefined }); });
      await old2.reload(); await settled(old2);
      check('瀏覽器不能讀載入方式（讀的時候出錯）：重新整理不用再登入', await old2.evaluate(() => typeof performance.getEntriesByType) === 'undefined' && await old2.isVisible('#app') && await old2.textContent('#whoName') === '李大華 老師', await kept(old2));
      await old2.done();

      const c = await enterAs('李大華');
      await comeBack(c, { alive: 30000 });
      check('重新整理，網頁停了不到一分鐘：不用再登入', await navType(c) === 'reload' && await c.isVisible('#app') && await c.textContent('#whoName') === '李大華 老師' && Math.abs(Date.now() - Number(await ss(c, 'alive'))) < 8000, await kept(c));
      await c.done();
      const cases = [
        ['林志豪', { alive: null }, '沒有記到「網頁還開著」的時間：不沿用登入'],
        ['張雅婷', { seen: null }, '沒有記到「最近一次操作」的時間：不沿用登入'],
        ['黃建國', { alive: 2000, seen: 31 * 60000 }, '距離上一次操作超過 30 分鐘：不沿用登入'],
        ['林志豪', { alive: -10 * 60000 }, '「網頁還開著」的時間在未來（不合理）：不沿用登入'],
        ['張雅婷', { seen: -31 * 60000 }, '「最近一次操作」的時間在未來（不合理）：不沿用登入'],
      ];
      for (const [name, sh, title] of cases) {
        const p = await enterAs(name);
        await comeBack(p, sh);
        check(title, await out(p) && AWAY_RE.test(await p.textContent('#loginErr')), [await p.textContent('#loginErr'), await kept(p)]);
        await p.done();
      }
      const d = await enterAs('黃建國');
      await comeBack(d, { alive: 2000, seen: 29 * 60000 });
      const sd = Number(await ss(d, 'seen'));
      check('距離上一次操作不到 30 分鐘：不用再登入，時間從現在重新算', await d.isVisible('#app') && await d.textContent('#whoName') === '黃建國 老師' && Math.abs(Date.now() - sd) < 8000, sd);
      await d.done();

      S.away = 0;                                                  // config.js 寫 awayMinutes: 0＝不檢查分頁是不是關掉過（只看上一次操作的時間）
      try {
        const e = await enterAs('張雅婷');
        await comeBack(e, { alive: null, seen: 10 * 60000 });
        check('awayMinutes 設成 0：關掉 10 分鐘再開回來也不用重新登入（仍然看上一次操作的時間）', await e.isVisible('#app') && await e.textContent('#whoName') === '張雅婷 老師');
        await e.done();
        const e2 = await enterAs('李大華');
        await awayAndBack(e2);
        check('awayMinutes 設成 0：換到別的網址再按「上一頁」回來，不用重新登入', await navType(e2) === 'back_forward' && await e2.isVisible('#app') && await e2.textContent('#whoName') === '李大華 老師', [await navType(e2), await kept(e2)]);
        await awayAndOpen(e2);
        check('awayMinutes 設成 0：換到別的網址再用網址開進來，不用重新登入', await navType(e2) === 'navigate' && await e2.isVisible('#app') && await e2.textContent('#whoName') === '李大華 老師', [await navType(e2), await kept(e2)]);
        await e2.evaluate(() => { sessionStorage.setItem('alive', '1'); window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
        await e2.waitForTimeout(150);
        check('awayMinutes 設成 0：回到瀏覽器留著的畫面，還在登入狀態，時間從現在接著記', await e2.isVisible('#app') && Math.abs(Date.now() - Number(await ss(e2, 'alive'))) < 3000, await kept(e2));
        await e2.evaluate(() => { sessionStorage.setItem('seen', String(Date.now() - 31 * 60000)); window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
        await shown(e2, '#loginForm:not([hidden])');
        check('awayMinutes 設成 0：回到瀏覽器留著的畫面，距離上一次操作超過 30 分鐘就登出並說明', await out(e2) && AWAY_RE.test(await e2.textContent('#loginErr')), [await e2.textContent('#loginErr'), await kept(e2)]);
        await e2.done();
      } finally { S.away = null; }
      S.idle = 0;                                                  // config.js 寫 idleMinutes: 0＝不自動登出
      try {
        const f = await enterAs('黃建國');
        await comeBack(f, { alive: 2000, seen: null });
        check('idleMinutes 設成 0：不看上一次操作的時間', await f.isVisible('#app') && await f.textContent('#whoName') === '黃建國 老師');
        await f.done();
        const g = await open(); await signIn(g, '黃建國');
        await comeBack(g, { alive: 61000 });
        check('idleMinutes 設成 0：關掉超過一分鐘才開回來，仍然要重新登入', await out(g) && AWAY_RE.test(await g.textContent('#loginErr')));
        await g.done();
      } finally { S.idle = null; }
    });
  };

  await group('一段時間沒有操作會自動登出', async () => {
    S.reset(); S.idle = 0.025;                                       // 測試時縮短成 1.5 秒
    try {
      const page = await enterAs('陳小美');
      for (let i = 0; i < 8; i++) { await page.keyboard.press('Shift'); await page.waitForTimeout(300); }
      check('還在操作時不會被登出', await page.isVisible('#app') && await page.evaluate(() => sessionStorage.getItem('tk')) !== null);
      await page.waitForSelector('#login:not([hidden])', { timeout: 7000 });
      check('沒有操作一段時間：自動登出並說明，畫面不留資料', /一段時間沒有操作，系統已經先登出/.test(await page.textContent('#loginErr')) && await page.evaluate(() => sessionStorage.getItem('tk')) === null && !(await page.isVisible('#app')) && !NAME_RE.test(await page.content()) && await empty(page), await page.textContent('#loginErr'));
      await login(page); await page.waitForSelector('#whoStep:not([hidden])');
      await page.waitForSelector('#loginForm:not([hidden])', { timeout: 7000 });
      check('停在「選姓名」一段時間：回到第一步，畫面上不留姓名', /畫面已經回到第一步/.test(await page.textContent('#loginErr')) && await steps(page) === STEP1 && !NAME_RE.test(await page.content()), await page.textContent('#loginErr'));
      await login(page); await pick(page, '李大華');
      await page.fill('#mine1', 'half-typed-9753'); await page.fill('#mine2', 'half-typed-9753');
      await page.waitForSelector('#loginForm:not([hidden])', { timeout: 7000 });
      const left = await page.evaluate(() => ['pw', 'mine1', 'mine2', 'mineUser'].map(id => document.getElementById(id).value).join('|'));
      check('個人密碼打到一半就離開：回到第一步，欄位裡不留打到一半的密碼與選的姓名', /畫面已經回到第一步/.test(await page.textContent('#loginErr')) && left === '|||' && await steps(page) === STEP1 && await empty(page) && !NAME_RE.test(await page.content()) && acct('李大華')[1] === '尚未設定', left);
      await signIn(page, '陳小美');
      check('重新登入就可以繼續', await page.textContent('#whoName') === '陳小美 老師');
      // 上傳到一半不會被登出
      S.apiMode = 'slow';
      await choose(page, '三年級英語文 試卷：選擇檔案', '大檔案.docx');
      await page.waitForFunction(() => /上傳中/.test(document.querySelector('[data-key="g3-英語文|paper"]').closest('li').textContent));
      await page.waitForTimeout(2600);
      check('檔案上傳到一半不會被登出', await page.isVisible('#app') && /上傳中/.test(await rowText(page, 'g3-英語文|paper') || ''));
      S.release();
      check('上傳完成時還在登入狀態，看得到結果', /已收到 三年級英語文「試卷」/.test(await waitToast(page, /已收到 三年級英語文「試卷」/)) && await page.isVisible('#app'));
      await page.done();
    } finally { S.idle = null; S.apiMode = 'ok'; }
    await afterIdle();
    const p2 = await enterAs('王曉明');                              // 平常的設定：30 分鐘
    await p2.click('#tab-rules');
    check('平常是 30 分鐘，寫在繳交說明裡；共用的電腦用完先登出、不儲存密碼也寫在裡面', /超過 30 分鐘沒有操作/.test(await p2.textContent('#p-rules')) && await p2.isVisible('#rIdleBox') && /在多人共用的電腦上，用完先按「登出」再關掉分頁，瀏覽器詢問要不要儲存密碼時選「不儲存」/.test(await p2.textContent('#p-rules')));
    await p2.done();
  });

  await group('後端沒有回應或出錯時', async () => {
    S.reset();
    const page = await open();
    for (const [mode, re] of [['html', /伺服器的回應看不懂/], ['500', /伺服器沒有正常回應（500）/], ['down', /連不上伺服器/], ['hang', /等了很久沒有回應/]]) {
      S.apiMode = mode;
      await login(page);
      await page.waitForFunction(src => new RegExp(src).test(document.getElementById('loginErr').textContent), re.source, { timeout: 9000 });
      check(`${mode}：登入頁說明原因，按鈕可以再按`, re.test(await page.textContent('#loginErr')) && await page.isEnabled('#loginBtn') && await page.textContent('#loginBtn') === '下一步' && await page.isVisible('#loginForm'), await page.textContent('#loginErr'));
      if (mode === 'hang') S.unhang();
    }
    S.apiMode = 'ok';
    await login(page); await pick(page, '陳小美');
    for (const [mode, re] of [['down', /連不上伺服器/], ['500', /伺服器沒有正常回應（500）/]]) {
      S.apiMode = mode;
      await typeMine(page, pwFor('陳小美'));
      const f = await mineForm(page);
      check(`${mode}：設定個人密碼時說明原因，按鈕可以再按，停在同一步`, re.test(f.err) && await page.isEnabled('#mineBtn') && f.btn === '設定並進入' && await page.isVisible('#mineForm') && await page.isEnabled('#mineBack'), f);
    }
    S.apiMode = 'ok';
    check('沒有送到後端的那幾次，個人密碼沒有被設定', acct('陳小美')[1] === '尚未設定', acct('陳小美'));
    await typeMine(page, pwFor('陳小美'));
    await page.waitForSelector('#app:not([hidden])');
    S.apiMode = 'down';
    await choose(page, '三年級英語文 試卷：選擇檔案', 'a.docx');
    check('上傳途中斷線：說明沒有成功，按鈕恢復', /上傳沒有成功：連不上伺服器/.test(await waitToast(page, /沒有成功/)) && await page.isEnabled('button[aria-label="三年級英語文 試卷：選擇檔案"]'));
    await page.click('input[aria-label="三年級英語文 審題進度表：已簽名勾選完畢"]');
    check('打勾途中斷線：說明沒有存好，勾選回到原狀', /沒有存好/.test(await waitToast(page, /沒有存好/)) && !(await page.isChecked('input[aria-label="三年級英語文 審題進度表：已簽名勾選完畢"]')));
    await page.click('#tab-all'); await page.click('#refreshBtn');
    check('更新失敗有說明，仍然留在登入狀態', /進度沒有更新成功/.test(await waitToast(page, /進度沒有更新成功/)) && await page.isEnabled('#refreshBtn') && await page.isVisible('#app'));
    S.apiMode = 'ok';
    await page.done();

    S.reset();
    const p2 = await open();
    for (let i = 0; i < 30; i++) S.be.login('nope' + i);
    await login(p2);
    await p2.waitForFunction(() => document.getElementById('loginErr').textContent !== '');
    check('共用密碼錯太多次：說明暫停 10 分鐘', /登入先暫停 10 分鐘/.test(await p2.textContent('#loginErr')) && await p2.isVisible('#loginForm'));
    await p2.done();
  });

  /* ---------- 115.12.27：不用共用密碼（預設）；一個畫面看完 ---------- */
  const stepsShown = page => page.$$eval('.steps li', ls => ls.filter(l => !l.hidden).map(l => (l.getAttribute('aria-current') ? '▶' : '') + l.querySelector('i').textContent + l.querySelector('span').textContent).join(' '));
  await group('不用共用密碼（預設）：打開就選姓名，第一次使用自己設定個人密碼', async () => {
    S.shared = false; S.reset({}, 'open');
    try {
      const page = await open();
      await page.waitForSelector('#names button');
      check('一打開就是「選姓名」，沒有共用密碼那一格', await page.isVisible('#whoStep') && !(await page.isVisible('#loginForm')) && !(await page.isVisible('#pw')));
      check('只有兩個步驟：1 選姓名、2 個人密碼', await stepsShown(page) === '▶1選姓名 2個人密碼', await stepsShown(page));
      const lead = await page.textContent('#whoLead');
      check('首頁寫出怎麼登入：第一次使用不用密碼，自己設定一組，以後都用這一組', /第一次使用不用密碼/.test(lead) && /設定一組自己的密碼/.test(lead) && /以後都用這一組登入/.test(lead), lead);
      const names = await page.$$eval('#names button', bs => bs.map(b => b.textContent));
      check('列出名單上的六位老師，只有姓名（不寫命題、審題幾份）', names.join() === NAMES.join(), names);
      check('沒有「取消，回到第一步」', !(await page.isVisible('#whoCancel')));
      check('網頁向後端要姓名時沒有送任何密碼', page.posts[0] === '{"fn":"login","args":[""]}', page.posts[0]);
      const k0 = await kept(page);
      check('還沒登入：瀏覽器沒有存任何登入憑證', Object.keys(k0.s).length === 0 && Object.keys(k0.l).length === 0 && k0.cookie === '', k0);
      check('還沒登入：看不到任何繳交畫面', !(await page.isVisible('#app')) && await page.evaluate(() => ['authorGrid', 'reviewGrid', 'people', 'matrix'].every(id => document.getElementById(id).textContent === '')));
      await pick(page, '陳小美');
      let f = await mineForm(page);
      check('第一次點姓名：請老師設定個人密碼（兩格）', f.title === '陳小美 老師' && f.two && /第一次使用/.test(f.lead) && f.label === '設定個人密碼' && f.btn === '設定並進入' && f.ac === 'new-password', f);
      check('步驟走到第 2 步', await stepsShown(page) === '✓選姓名 ▶2個人密碼', await stepsShown(page));
      await typeMine(page, 'abc-97531', 'abc-97530');
      check('兩次輸入不一樣：先提醒', /兩次輸入的不一樣/.test((await mineForm(page)).err) && !(await page.isVisible('#app')));
      await typeMine(page, pwFor('陳小美'));
      await page.waitForSelector('#app:not([hidden])');
      check('設定好就進入自己的畫面，試算表記下已設定', await page.textContent('#whoName') === '陳小美 老師' && acct('陳小美')[1] === '已設定', acct('陳小美'));
      await page.click('#tab-rules');
      const rules = await page.innerText('#p-rules');
      check('繳交說明寫的是新的登入方式，沒有提到共用密碼', /第一次使用不用密碼/.test(rules) && !/共用密碼|共用的密碼/.test(rules), rules.slice(0, 120));
      await page.click('#logoutBtn');
      await page.waitForSelector('#names button');
      check('登出後回到「選姓名」，焦點在標題上，沒有留下登入憑證', await page.isVisible('#whoStep') && !(await page.isVisible('#app')) && await page.evaluate(() => document.activeElement.id) === 'whoTitle' && Object.keys((await kept(page)).s).length === 0);
      await pick(page, '陳小美');
      f = await mineForm(page);
      check('第二次點姓名：輸入自己設定的那一組（一格）', !f.two && f.label === '個人密碼' && f.btn === '進入', f);
      await typeMine(page, 'wrong-00000');
      check('密碼不對進不去', /個人密碼不正確/.test((await mineForm(page)).err) && !(await page.isVisible('#app')));
      await typeMine(page, pwFor('陳小美'));
      await page.waitForSelector('#app:not([hidden])');
      check('用自己設定的密碼登入', await page.textContent('#whoName') === '陳小美 老師');
      await page.reload(); await page.waitForSelector('#app:not([hidden])');
      check('同一個分頁重新整理：不用再登入', await page.textContent('#whoName') === '陳小美 老師');
      await page.done();

      const p2 = await open(); await p2.waitForSelector('#names button');
      await pick(p2, '陳小美');
      check('別台電腦點同一個姓名：要輸入密碼，不能再設定一組', !(await mineForm(p2)).two);
      await p2.click('#mineBack'); await p2.waitForSelector('#whoStep:not([hidden])');
      check('「重新選擇姓名」回到姓名清單', (await p2.$$('#names button')).length === 6);
      await p2.done();

      S.be.env.type(S.be.book(), '設定', [['登入密碼', PASSWORD], ['登入要共用密碼', '要']], S.be.sheet('設定').length + 1);
      const p3 = await open();
      await p3.waitForSelector('#loginForm:not([hidden])');
      check('教務組把設定改成「要」：網頁自動改回先輸入共用密碼（三個步驟），畫面上沒有姓名', await steps(p3) === STEP1 && !(await p3.isVisible('#whoStep')) && !NAME_RE.test(await p3.content()), await steps(p3));
      await login(p3); await p3.waitForSelector('#whoStep:not([hidden])');
      check('改成「要」以後：輸入共用密碼才看得到姓名', (await p3.$$('#names button')).length === 6 && await p3.isVisible('#whoCancel'));
      await p3.done();

      S.reset({}, 'open'); S.apiMode = 'down';
      const p4 = await open();
      await p4.waitForSelector('#whoRetry:not([hidden])', { timeout: 20000 });
      check('連不上後端：有說明與「再試一次」', (await p4.textContent('#whoErr')).length > 0 && !(await p4.isVisible('#loginForm')), await p4.textContent('#whoErr'));
      S.apiMode = 'ok';
      await p4.click('#whoRetry'); await p4.waitForSelector('#names button');
      check('再試一次：列出姓名，錯誤說明收起來', (await p4.$$('#names button')).length === 6 && !(await p4.isVisible('#whoRetry')) && (await p4.textContent('#whoErr')) === '');
      p4.errors.length = 0;
      await p4.done();

      S.config = 'empty'; S.log.length = 0;
      const p5 = await open();
      check('後端還沒設定：顯示「系統準備中」與登入方式，不發出任何請求', /系統準備中/.test(await p5.textContent('#loginNotice')) && await p5.isVisible('#whoStep') && /第一次使用不用密碼/.test(await p5.textContent('#whoLead')) && !(await p5.isVisible('#loginForm')) && S.log.length === 0, S.log);
      await p5.done();
    } finally { S.config = 'ok'; S.apiMode = 'ok'; S.shared = true; }
  });

  await group('一個畫面看完（不用往下捲）、字夠大', async () => {
    // 假名單的形狀照實際：12 位老師、26 份試卷（115.12.31 起含一、二年級生活）；第 7 位命題 3 份、審題 2 份，第 6 位命題 4 份、審題 4 份（最多的那一種）
    const N12 = ['王曉明', '李大華', '陳小美', '林志豪', '張雅婷', '黃建國', '吳佩珊', '劉家豪', '蔡宜君', '楊淑芬', '許文傑', '鄭美玲'];
    const BIG = [['年級', '領域', '命題教師', '審題教師', '迴避情形']].concat([
      ['一', '國語文', 0, 1], ['一', '數學', 0, 1], ['一', '生活', 0, 5], ['二', '國語文', 1, 0], ['二', '數學', 1, 0], ['二', '生活', 5, 1],
      ['三', '國語文', 2, 3], ['三', '數學', 2, 3], ['三', '自然科學', 4, 5], ['三', '社會', 6, 5], ['三', '英語文', 7, 6],
      ['四', '國語文', 3, 2], ['四', '數學', 3, 2], ['四', '自然科學', 8, 4], ['四', '社會', 3, 5], ['四', '英語文', 7, 6],
      ['五', '國語文', 9, 10], ['五', '數學', 9, 10], ['五', '自然科學', 5, 11], ['五', '社會', 5, 8], ['五', '英語文', 6, 7],
      ['六', '國語文', 10, 9], ['六', '數學', 10, 9], ['六', '自然科學', 11, 8], ['六', '社會', 5, 4], ['六', '英語文', 6, 7]
    ].map(r => [r[0], r[1], N12[r[2]], N12[r[3]], '無']));
    const ME = N12[6];
    const fitOf = page => page.evaluate(() => {
      const box = document.getElementById('app').hidden ? document.getElementById('login') : document.getElementById('app');
      const z = Number(box.style.zoom || 1), rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      return { over: document.documentElement.scrollHeight - innerHeight, overX: document.documentElement.scrollWidth - innerWidth, z, rem, text: Math.round(rem * z * 10) / 10 };
    });
    const one = m => m.over <= 1 && m.overX <= 0 && m.z >= 0.85 && m.rem >= 17 && m.text >= 14.4;      // 一個畫面、不左右捲、最多縮到 0.85、字至少 17px（縮小後不小於 14.4px）
    const inView = (page, sel) => page.$$eval(sel, es => es.length > 0 && es.every(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1; }));
    S.shared = false;
    try {
      const VIEWS = [['矮的筆電 1280×551', { width: 1280, height: 551 }, ['mine', 'all', 'rules']], ['筆電 1366×650', { width: 1366, height: 650 }, ['mine', 'all', 'rules']], ['大螢幕 1920×1080', { width: 1920, height: 1080 }, ['mine', 'all', 'rules']],
        ['平板直放 820×1100', { width: 820, height: 1100 }, ['mine', 'all', 'rules']], ['平板橫放 1024×700', { width: 1024, height: 700 }, ['mine', 'rules']], ['手機 390×760', { width: 390, height: 760 }, []]];
      for (const [tag, vp, tabs] of VIEWS) {
        S.reset({}, false); S.be.seed(CONFIG_OPEN, BIG); S.be.ctx.setup();
        const page = await open({ viewport: vp });
        await page.waitForSelector('#names button');
        let m = await fitOf(page);
        check(`${tag}：選姓名（12 位老師）整頁一個畫面，每個姓名都在畫面內`, one(m) && (await page.$$('#names button')).length === 12 && await inView(page, '#names button'), m);
        await pick(page, ME);
        m = await fitOf(page);
        check(`${tag}：設定個人密碼整頁一個畫面，兩格與按鈕都在畫面內`, one(m) && await inView(page, '#mine1, #mine2, #mineBtn, #mineBack'), m);
        await typeMine(page, pwFor(ME));
        await page.waitForSelector('#app:not([hidden])');
        const NAME = { mine: '我的繳交（命題 3 份、審題 2 份）', all: '繳交進度（12 位老師、26 份試卷）', rules: '繳交說明' };
        for (const t of tabs) {
          await page.click('#tab-' + t);
          m = await fitOf(page);
          check(`${tag}：${NAME[t]}整頁一個畫面`, one(m), m);
        }
        if (/筆電|橫放/.test(tag)) {      // 三份都交了（檔名、時間、列印 A3 都出來）以後，仍然一個畫面
          await page.click('#tab-mine');
          for (const sj of ['三年級社會', '五年級英語文', '六年級英語文']) {
            await choose(page, sj + ' 試卷：選擇檔案', '115-1第2次定期評量_' + sj + '_試卷_列印版.pdf'); await waitToast(page, new RegExp(sj + '「試卷」'));
            await page.check(`input[aria-label="${sj} 命題自我檢核表：已放籃子內"]`); await waitToast(page, new RegExp(sj + '「命題自我檢核表」'));
            await page.check(`input[aria-label="${sj} 審題進度表：已簽名勾選完畢"]`); await waitToast(page, new RegExp(sj + '「審題進度表」'));
          }
          await page.waitForFunction(() => document.getElementById('toast').hidden, null, { timeout: 9000 });
          m = await fitOf(page);
          check(`${tag}：三份都交齊以後，整頁仍然一個畫面，「列印 A3」「下載」「重新上傳」都看得到、字沒有被切`, one(m) && await inView(page, '#authorGrid .btns2 button') && await page.$$eval('#authorGrid .btns2 button', bs => bs.length === 9 && bs.every(b => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= b.closest('.slot').getBoundingClientRect().right + 1)), m);
        }
        if (tag.startsWith('大螢幕')) check('大螢幕：字跟著放大（20px 以上），不用縮小', m.rem >= 20 && m.z === 1, m);
        if (tag.startsWith('筆電')) {
          await page.click('#tab-mine');
          check('電腦上每一份試卷都展開，沒有「展開／收起」按鈕；六個項目排成一列', !(await page.isVisible('#authorGrid .fold')) && await page.$$eval('#authorGrid .paper', ps => ps.length === 3 && ps.every(p => new Set([...p.querySelectorAll('.slot')].map(s => Math.round(s.getBoundingClientRect().top))).size === 1)));
          await page.click('#tab-all');
          const cols = await page.$$eval('#matrixHead th', ts => ts.map(t => t.textContent)), row = n => page.$$eval(`#matrix tr:nth-child(${n}) td:nth-child(4) .n`, e => e.map(x => x.textContent).join());
          check('低年級的「生活」和中高年級的「自然科學」排在同一欄', cols.join() === '年級,國語文,數學,生活／自然,社會,英語文' && await row(1) === N12[0] && await row(2) === N12[5] && await row(3) === N12[4], cols);
          check('繳交進度：每位老師一格，還有哪些項目點開才看', await page.$$eval('#people .person', ps => ps.length === 12 && ps.every(p => { const d = p.querySelector('details'); return d && !d.open && d.querySelector('summary').textContent === '還有哪些項目'; })));
          await page.click('#people .person:first-child summary');
          check('點開以後列出那位老師還有哪些項目', await page.isVisible('#people .person:first-child .todo li') && /一年級國語文/.test(await page.textContent('#people .person:first-child .todo')));
        }
        if (tag.startsWith('手機')) {
          m = await fitOf(page);
          check('手機：我的繳交不左右捲、字不會縮到小於 0.85', m.overX <= 0 && m.z >= 0.85 && m.text >= 14.4, m);
          const cards = () => page.$$eval('#authorGrid .paper', ps => ps.map(p => ({ t: p.querySelector('h3').textContent.replace(/\s/g, ''), shut: p.classList.contains('shut'), slots: !!p.querySelector('.slots').offsetParent, ex: p.querySelector('.fold').getAttribute('aria-expanded'), btn: p.querySelector('.fold').textContent })));
          let cs = await cards();
          check('手機：一次展開一份試卷（第一份還沒交齊的），其他收成一行', cs.length === 3 && cs.map(c => c.shut).join() === 'false,true,true' && cs.map(c => c.slots).join() === 'true,false,false' && cs.map(c => c.ex + c.btn).join() === 'true收起,false展開,false展開', cs);
          await page.click('#authorGrid .paper:nth-child(2) .fold');
          cs = await cards();
          check('手機：按「展開」換成那一份，焦點留在那顆按鈕上', cs.map(c => c.slots).join() === 'false,true,false' && await page.evaluate(() => (document.activeElement.getAttribute('data-key') || '').endsWith('|fold') && document.activeElement.getAttribute('aria-expanded') === 'true'), cs);
          const small = await page.$$eval('#app button, #app label.tick', es => es.filter(e => e.offsetParent).map(e => ({ t: e.textContent.slice(0, 6), h: Math.round(e.getBoundingClientRect().height) })).filter(x => x.h < 36));
          check('手機：按鈕與打勾的地方高度至少 36px', small.length === 0, small);
        }
        await page.done();
        // 份數最多的老師：命題 4 份、審題 4 份
        if (tabs.includes('mine')) {
          const most = await open({ viewport: vp });
          await most.waitForSelector('#names button'); await pick(most, N12[5]); await typeMine(most, pwFor(N12[5])); await most.waitForSelector('#app:not([hidden])');
          m = await fitOf(most);
          const cnt = await most.$$eval('#authorGrid .paper h3', es => es.map(e => e.textContent.replace(/\s/g, '')));
          check(`${tag}：命題 4 份、審題 4 份的老師，整頁一個畫面`, one(m) && cnt.length === 4 && /二年級生活/.test(cnt[0]), { m, cnt });
          await most.done();
        }
      }
    } finally { S.shared = true; }
  });

  await group('手機畫面', async () => {
    S.reset();
    const page = await open({ viewport: { width: 390, height: 844 } });
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const oneLine = () => page.$$eval('.steps li', ls => new Set(ls.map(l => Math.round(l.getBoundingClientRect().top))).size === 1 && ls.every(l => l.scrollWidth <= l.clientWidth + 1));
    check('登入第一步：不會左右捲動，三個步驟排成一行', await over() === 0 && await oneLine());
    await login(page); await page.waitForSelector('#whoStep:not([hidden])');
    check('選姓名：不會左右捲動，姓名按鈕都在畫面內而且夠大', await over() === 0 && await page.$$eval('#names button', bs => bs.every(b => b.getBoundingClientRect().right <= window.innerWidth && b.getBoundingClientRect().left >= 0 && b.getBoundingClientRect().height >= 44)));
    await page.click('#names button:has-text("陳小美")');
    check('設定個人密碼：不會左右捲動，按鈕夠大', await over() === 0 && await oneLine() && await page.$$eval('#mineForm button', bs => bs.every(b => b.getBoundingClientRect().height >= 40 && b.getBoundingClientRect().right <= window.innerWidth)));
    await typeMine(page, pwFor('陳小美'));
    await page.waitForSelector('#app:not([hidden])');
    check('我的繳交：不會左右捲動', await over() === 0);
    check('上方的姓名與「登出」都在畫面內', await page.$eval('header.top .who', w => w.getBoundingClientRect().right <= window.innerWidth && w.getBoundingClientRect().left >= 0) && await page.isVisible('#logoutBtn') && await page.isVisible('#whoName'));
    const small = await page.$$eval('#app button, #app input[type=checkbox]', es => es.filter(e => e.offsetParent && e.type !== 'checkbox').map(e => ({ t: e.textContent.slice(0, 8), h: e.getBoundingClientRect().height })).filter(x => x.h < 32));
    check('按鈕高度至少 32px', small.length === 0, small);
    await page.click('#tab-all');
    check('繳交進度：不會左右捲動（一覽表在自己的框裡捲）', await over() === 0);
    await page.click('#tab-rules');
    check('繳交說明：不會左右捲動', await over() === 0);
    await page.done();
  });

  await group('文字語氣', async () => {
    S.reset(); S.be.as('李大華');
    const page = await open();
    const seen = async () => page.evaluate(() => document.body.innerText);
    let all = await seen();
    await login(page, 'wrong'); await page.waitForFunction(() => document.getElementById('loginErr').textContent !== ''); all += await seen();
    await login(page); await page.waitForSelector('#whoStep:not([hidden])'); all += await seen();
    await page.click('#names button:has-text("李大華")'); await typeMine(page, 'wrong-guess-1'); all += await seen();
    await page.click('#mineBack'); await page.click('#names button:has-text("王曉明")');
    for (const pw of ['ab12', '123456', 'test-1234']) { await typeMine(page, pw); all += await seen(); }
    await typeMine(page, pwFor('王曉明')); await page.waitForSelector('#app:not([hidden])'); all += await seen();
    for (const t of ['all', 'rules']) { await page.click('#tab-' + t); all += await seen(); }
    await page.click('#logoutBtn'); all += await seen();
    const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').replace(/<style>[\s\S]*?<\/style>/, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/;\s+\/\/ .*$/gm, ';');
    const words = ['完成度', '逾期', '請勿', '務必', '必須', '不得', '嚴禁', '排名', '名次', '落後', '最慢', '尚未完成的老師', '催', '禁止', '不可以', '違規', '警告'];
    check('畫面上沒有比較或命令口氣的用語（含登入的每一步與錯誤訊息）', all.length > 2000 && words.every(w => !all.includes(w)), words.filter(w => all.includes(w)));
    check('網頁原始碼裡的文字也沒有', words.every(w => !src.includes(w)), words.filter(w => src.includes(w)));
    const realSay = (fs.readFileSync(path.join(__dirname, '..', 'config.js'), 'utf8').match(/^\s*notice:\s*"((?:[^"\\]|\\.)*)"/m) || [])[1] || '';
    check('config.js 裡校徽旁邊的那一句話也沒有', words.every(w => !realSay.includes(w)), realSay);
    const gs = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8');
    const said = (gs.match(/error: '[^']*'/g) || []).concat(gs.match(/return '(?:個人密碼|這組密碼)[^']*'/g) || []).join('\n');
    check('後端回給老師看的訊息也沒有', said.length > 200 && words.every(w => !said.includes(w)), words.filter(w => said.includes(w)));
    await page.done();
  });

  await group('管理者登入、統計管理、有人繳交時的 LINE 通知', async () => {
    const ADMIN = '王曉明', ADMIN_CFG = CONFIG_OPEN.concat([['管理者', ADMIN, '']]);
    S.shared = false;
    try {
      S.reset({ all: true }, false); S.be.seed(ADMIN_CFG); S.be.ctx.setup(); S.be.shared = '';
      S.be.as(ADMIN); const li = S.be.as('李大華');
      const seeded = S.be.post('upload', [li, { paperId: 'g2-國語文', slot: 'paper', name: '二年級國語.docx', b64: Buffer.from('PK\u0003\u0004 假的內容').toString('base64') }]);
      check('（準備）李大華先交一份試卷', seeded.ok === true, seeded.error);
      let page = await open();
      await page.waitForSelector('#names button');
      check('選姓名那一步有「管理者登入」', await page.isVisible('#adminBtn'));
      await page.click('#names button:has-text("李大華")'); await page.waitForSelector('#mineForm:not([hidden])');
      await typeMine(page, pwFor('李大華')); await page.waitForSelector('#app:not([hidden])');
      check('一般老師登入：沒有「統計管理」分頁', await page.isHidden('#tab-admin'));
      check('回給一般老師的資料沒有管理者的內容', page.bodies.join('').indexOf('"accounts"') < 0 && page.bodies.join('').indexOf('"links"') < 0);
      await page.click('#logoutBtn'); await page.waitForSelector('#names button');
      await page.click('#adminBtn');
      check('管理者登入只問密碼', await page.isVisible('#mine1') && await page.isHidden('#mine2') && /管理者登入/.test(await page.$eval('#mineTitle', e => e.textContent)));
      await page.fill('#mine1', pwFor('李大華')); await page.click('#mineBtn');
      await page.waitForFunction(() => document.getElementById('mineErr').textContent.trim() !== '');
      check('一般老師的密碼不能當管理者登入', await page.isHidden('#app'));
      await page.fill('#mine1', pwFor(ADMIN)); await page.click('#mineBtn');
      await page.waitForSelector('#app:not([hidden])');
      check('管理者：上方是自己的姓名、多一個「統計管理」分頁', await page.isVisible('#tab-admin') && /王曉明/.test(await page.$eval('header.top', e => e.textContent)));
      await page.click('#tab-admin'); await page.waitForSelector('#adBody tr');
      const bar = (await page.$eval('#adBar', e => e.textContent)).replace(/\s+/g, ' ');
      check('數字列：已交齊、已收、已設定密碼', /已交齊\s*0 \/ \d+ 份/.test(bar) && /已收\s*1 \/ \d+ 項/.test(bar) && /已設定密碼\s*2 \/ \d+ 位/.test(bar), bar);
      await page.click('#adBody .cellbtn[data-key="ad|g2-國語文"]'); await page.waitForSelector('dialog[open]');
      const dlg = (await page.$eval('dialog[open]', e => e.textContent)).replace(/\s+/g, ' ');
      check('點一格看明細：寫得出檔名、第幾版、誰交的', /二年級國語\.docx/.test(dlg) && /第 1 版/.test(dlg) && /李大華/.test(dlg), dlg);
      check('明細裡沒有檔案連結；有「列印 A3」', (await page.$$('dialog[open] a[href]')).length === 0 && await page.isVisible('dialog[open] .dlgbtns .btn:text-is("列印 A3")'));
      await page.click('dialog[open] .dlgbtns .btn:text-is("關閉")');
      check('自己那一列不能在網頁重設', await page.$eval('#adPeople li:has-text("王曉明") button', b => b.disabled));
      await page.click('#adPeople li:has-text("李大華") button'); await page.waitForSelector('dialog[open]');
      await page.click('dialog[open] .dlgbtns .btn.primary');
      await page.waitForFunction(() => /李大華[^重]*密碼未設定/.test(document.getElementById('adPeople').textContent.replace(/\s+/g, ' ')));
      check('重設老師的個人密碼：那位老師變成未設定', S.be.post('enter', [S.be.login('').lobby, { name: '李大華', password: pwFor('李大華') }]).ok !== true);
      await page.click('#adLine'); await page.waitForSelector('dialog[open]');
      check('LINE 通知：token 那一格是密碼格', await page.$eval('#lnToken', i => i.type === 'password'));
      const sent0 = S.be.env.fetches.length, TK = 'T'.repeat(118) + '+/', UID = 'U' + 'b2'.repeat(16);
      const paste = s => page.evaluate(s => { const d = new DataTransfer(); d.setData('text/plain', s); (document.activeElement || document.body).dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }, s);
      const lnErr = () => page.$eval('dialog[open] .err', e => e.textContent), vals = () => page.evaluate(() => [document.getElementById('lnToken').value, document.getElementById('lnTo').value]);
      await paste('0123456789abcdef'.repeat(2));
      check('LINE 通知：貼到 Channel secret 會說是哪一欄', /是 Channel secret/.test(await lnErr()) && (await vals()).join('') === '', await lnErr());
      await page.fill('#lnToken', '1234567890'); await page.fill('#lnTo', UID); await page.click('dialog[open] .dlgbtns .btn.primary');
      check('LINE 通知：第一格不對就不送出，兩格都留著', /第一格是 Channel ID/.test(await lnErr()) && (await vals()).join('|') === '1234567890|' + UID && S.be.env.fetches.length === sent0, await lnErr());
      await page.fill('#lnToken', ''); await page.fill('#lnTo', '');
      await paste('Channel access token (long-lived)\n' + TK + '\nReissue\n');
      check('LINE 通知：整段貼上會認出 token 放進第一格，還不送出', (await vals()).join('|') === TK + '|' && S.be.env.fetches.length === sent0, await vals());
      S.be.env.fetchCode = 401; await paste('Your user ID ' + UID);
      await page.waitForFunction(() => /不接受這一組/.test(document.querySelector('dialog[open] .err').textContent));
      check('LINE 通知：兩樣到齊就自動送出；LINE 沒收下時兩格都留著、沒有存', (await vals()).join('|') === TK + '|' + UID && !S.be.env.props.LINE_TOKEN && S.be.env.fetches.length === sent0 + 1);
      S.be.env.fetchCode = 200;
      await page.click('dialog[open] .dlgbtns .btn.primary');
      await page.waitForFunction(() => /LINE 通知：開啟中/.test(document.getElementById('adBar').textContent));
      check('設定時先傳一則測試訊息，成功才開啟', S.be.env.fetches.length === sent0 + 2 && S.be.env.props.LINE_TOKEN === TK && S.be.env.props.LINE_TO === UID);
      check('token 沒有回到網頁', page.bodies.join('').indexOf('T'.repeat(60)) < 0);
      await page.click('dialog[open] .dlgbtns .btn:text-is("關閉")');
      const m = await page.evaluate(() => ({ over: document.documentElement.scrollHeight - innerHeight, wide: document.documentElement.scrollWidth - innerWidth }));
      check('統計管理：一個畫面看完（1280×900）', m.over <= 1 && m.wide <= 1, m);
      await page.done();
      // 老師上傳 → 管理者的 LINE 收到一則（寫誰、哪一份、哪一項；沒有檔名）
      S.be.env.props.LINE_LAST = '0';
      page = await open();
      await page.waitForSelector('#names button');
      await page.click('#names button:has-text("陳小美")'); await page.waitForSelector('#mineForm:not([hidden])');
      await typeMine(page, pwFor('陳小美')); await page.waitForSelector('#app:not([hidden])');
      const n0 = S.be.env.fetches.length;
      await choose(page, '三年級英語文 試卷：選擇檔案', '機密檔名.docx'); await waitToast(page, /已收到/);
      const last = S.be.env.fetches[S.be.env.fetches.length - 1];
      check('有老師上傳：傳一則 LINE（誰、哪一份、哪一項）', S.be.env.fetches.length === n0 + 1 && /陳小美/.test(last.payload) && /三年級英語文/.test(JSON.parse(last.payload).messages[0].text), { n0, now: S.be.env.fetches.length, props: Object.keys(S.be.env.props).filter(k => /^LINE/.test(k) && k !== 'LINE_TOKEN').map(k => k + '=' + String(S.be.env.props[k]).slice(0, 60)), last: last && last.payload });
      check('LINE 訊息裡沒有檔名', last.payload.indexOf('機密檔名') < 0);
      await page.done();
      // 很矮的筆電
      const sp = await open({ viewport: { width: 1280, height: 551 } });
      await sp.waitForSelector('#adminBtn:not([hidden])'); await sp.click('#adminBtn'); await sp.fill('#mine1', pwFor(ADMIN)); await sp.click('#mineBtn');
      await sp.waitForSelector('#app:not([hidden])'); await sp.click('#tab-admin'); await sp.waitForSelector('#adBody tr'); await sp.waitForTimeout(250);
      const m2 = await sp.evaluate(() => ({ over: document.documentElement.scrollHeight - innerHeight, wide: document.documentElement.scrollWidth - innerWidth, zoom: Number(document.getElementById('app').style.zoom || 1) }));
      check('統計管理：矮的筆電 1280×551 一個畫面', m2.over <= 1 && m2.wide <= 1 && m2.zoom >= 0.85, m2);
      if (axeFile) {
        await sp.addScriptTag({ path: axeFile });
        const r = await sp.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } })).violations.map(v => v.id + '：' + v.nodes.length + ' 處 ' + v.nodes[0].html.slice(0, 90)));
        check('統計管理：無障礙 0 項問題', r.length === 0, r);
        await sp.click('#adLine'); await sp.waitForSelector('dialog[open]');
        const r2 = await sp.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } })).violations.map(v => v.id + '：' + v.nodes.length + ' 處 ' + v.nodes[0].html.slice(0, 90)));
        check('LINE 通知對話框：無障礙 0 項問題', r2.length === 0, r2);
      }
      await sp.done();
      // 沒有指定管理者
      S.reset({ all: true }, 'open'); S.be.shared = ''; S.be.as(ADMIN);
      const np = await open();
      await np.waitForSelector('#adminBtn:not([hidden])'); await np.click('#adminBtn'); await np.fill('#mine1', pwFor(ADMIN)); await np.click('#mineBtn');
      await np.waitForFunction(() => document.getElementById('mineErr').textContent.trim() !== '');
      check('試算表沒有指定管理者：進不去，並說明原因', await np.isHidden('#app') && /管理者/.test(await np.$eval('#mineErr', e => e.textContent)), await np.$eval('#mineErr', e => e.textContent));
      await np.done();
    } finally { S.shared = true; }
  });

  const axePath = [path.join(__dirname, 'node_modules/axe-core/axe.min.js'), path.join(process.env.NODE_PATH || '', 'axe-core/axe.min.js')].find(p => fs.existsSync(p));
  if (axePath) await group('無障礙（axe-core：WCAG 2.1 AA＋最佳實務）', async () => {
    S.reset(); S.be.as('李大華');
    const run = async (page, label) => {
      await page.addScriptTag({ path: axePath });
      const r = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } })).violations.map(v => v.id + '：' + v.nodes.length + ' 處 ' + v.nodes[0].html.slice(0, 90)));
      check(label + '：0 項問題', r.length === 0, r);
    };
    const lp = await open(); await run(lp, '登入第一步');
    await login(lp, 'wrong'); await lp.waitForFunction(() => document.getElementById('loginErr').textContent !== ''); await run(lp, '登入第一步（有錯誤訊息）');
    await login(lp); await lp.waitForSelector('#whoStep:not([hidden])'); await run(lp, '第二步：選姓名');
    await lp.click('#names button:has-text("李大華")'); await run(lp, '第三步：輸入個人密碼');
    await typeMine(lp, 'wrong-guess-1'); await run(lp, '第三步：輸入個人密碼（有錯誤訊息）');
    await lp.click('#mineBack'); await lp.click('#names button:has-text("陳小美")'); await run(lp, '第三步：設定個人密碼');
    await typeMine(lp, 'ab12'); await run(lp, '第三步：設定個人密碼（有錯誤訊息）');
    await typeMine(lp, pwFor('陳小美')); await lp.waitForSelector('#app:not([hidden])');
    await choose(lp, '三年級英語文 試卷：選擇檔案', 'a.docx'); await waitToast(lp, /已收到/);
    await lp.check('input[aria-label="三年級英語文 命題自我檢核表：已放籃子內"]'); await waitToast(lp, /已記下/);
    await run(lp, '我的繳交');
    await lp.click('#tab-all'); await run(lp, '繳交進度');
    await lp.click('#tab-rules'); await run(lp, '繳交說明');
    await lp.done();
    S.config = 'empty'; const ep = await open(); await run(ep, '登入頁（系統準備中）'); await ep.done(); S.config = 'ok';
    const mp = await open({ viewport: { width: 390, height: 844 } });
    await login(mp); await mp.waitForSelector('#whoStep:not([hidden])'); await run(mp, '手機：選姓名');
    await mp.click('#names button:has-text("陳小美")'); await run(mp, '手機：輸入個人密碼');
    await typeMine(mp, pwFor('陳小美')); await mp.waitForSelector('#app:not([hidden])');
    await run(mp, '手機：我的繳交'); await mp.click('#tab-all'); await run(mp, '手機：繳交進度'); await mp.done();
  });
  else console.log('（沒有安裝 axe-core，略過無障礙檢查：cd tests && npm i axe-core）');

  check('整個過程瀏覽器沒有出現程式錯誤', allErrors.length === 0, allErrors.slice(0, 5));
  check('整個過程後端沒有出現程式錯誤', S.be.errors.length === 0, S.be.errors);
  await browser.close(); await S.close();
  console.log('\n網頁測試：' + pass + ' 項通過' + (fail ? '，' + fail + ' 項沒過：\n  - ' + failed.join('\n  - ') : '，全部通過'));
  process.exit(fail ? 1 : 0);
})().catch(async e => { console.error(e); try { await browser.close(); } catch (x) { } process.exit(1); });
