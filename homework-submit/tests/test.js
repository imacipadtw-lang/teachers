// 網頁測試：用 Playwright 開真的瀏覽器操作作業繳交網站；後端是同一個 Apps Script 專案的三個 .gs 檔（在 Node 裡模擬 Google 的服務）。
// 資料全部是假的。執行：node tests/test.js（需要 Playwright；exam-papers/tests 裡有 axe-core 會順便檢查無障礙）
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const { start } = require('./server.js');
const { pwFor, ADMIN, HW_CONFIG_OPEN } = require('./harness.js');

let pass = 0, fail = 0; const failed = [];
function check(name, cond, detail) {
  if (cond) { pass++; return; }
  fail++; failed.push(name);
  console.log('  ✗ ' + name + (detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const S = start({ site: 8811, api: 8812, echo: 8813 });
let browser;
const allErrors = [];

// 貼近實際形狀的假名單：6 班、54 項、12 位假老師（其中一位 8 項），量「一個畫面看完」用
const BIG = [['班級', '類別', '項目', '繳交教師', '應交本數', '座號（可留白）']];
const T = ['王曉明', '李大華', '陳小美', '林志豪', '張雅婷', '黃建國', '趙科任', '周美玲', '吳國華', '鄭淑芬', '孫志明', '錢怡君'];
const sizes = { 一甲: 2, 二甲: 2, 三甲: 8, 四甲: 5, 五甲: 6, 六甲: 5 };
Object.keys(sizes).forEach((c, gi) => {
  const g = gi + 1, home = T[gi];
  const who = s => s === '英語' ? (g <= 4 ? T[6] : T[11]) : s === '社會' ? (g === 3 ? T[11] : g === 4 ? home : T[7]) : s === '自然' ? (g === 5 ? T[7] : T[8 + (g % 3)]) : s === '生活' ? (g === 2 ? T[7] : home) : home;
  (g <= 2 ? ['國語', '數學', '英語', '生活'] : ['國語', '數學', '英語', '社會', '自然']).forEach(s => BIG.push([c, '習作', s + '習作', who(s), String(sizes[c]), '']));
  (g <= 2 ? ['國語', '數學', '生活'] : ['國語', '數學', '英語', '社會', '自然']).forEach(s => BIG.push([c, '考卷', s + '考卷', who(s), String(sizes[c]), '']));
});

async function open(opt) {
  opt = opt || {};
  const ctx = await browser.newContext({ viewport: opt.viewport || { width: 1280, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.errors = []; page.posts = []; page.bodies = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|ERR_/.test(m.text())) page.errors.push(m.text()); });
  page.on('pageerror', e => page.errors.push('PAGEERROR ' + e.message));
  page.on('request', r => { if (r.method() === 'POST') page.posts.push(r.postData() || ''); });
  page.on('response', r => { if (/\/macros\/echo/.test(r.url())) r.text().then(t => page.bodies.push(t), () => { }); });
  page.done = async () => { allErrors.push(...page.errors); await ctx.close(); };
  await page.goto(S.url);
  await page.waitForFunction(() => document.getElementById('loginVer').textContent !== '');
  return page;
}
/* 選姓名 → 個人密碼（第一次是設定，兩格都填） */
async function pick(page, name) {
  await page.waitForSelector('#names button');
  await page.click(`#names button:has-text("${name}")`);
  await page.waitForSelector('#mineForm:not([hidden])');
}
async function typeMine(page, pw, again) {
  await page.fill('#mine1', pw);
  if (await page.isVisible('#mine2')) await page.fill('#mine2', again === undefined ? pw : again);
  await page.click('#mineBtn');
  await page.waitForFunction(() => { const g = id => document.getElementById(id); return !g('app').hidden || g('mineForm').hidden || !g('mineBtn').disabled; }, null, { timeout: 9000 });
}
async function enterAs(name, opt) {
  const page = await open(opt);
  await pick(page, name); await typeMine(page, pwFor(name));
  await page.waitForSelector('#app:not([hidden])');
  return page;
}
async function adminIn(opt) {
  const page = await open(opt);
  await page.waitForSelector('#adminBtn:not([hidden])');
  await page.click('#adminBtn'); await page.fill('#mine1', pwFor(ADMIN)); await page.click('#mineBtn');
  await page.waitForSelector('#app:not([hidden])');
  return page;
}
const text = (page, sel) => page.$eval(sel, e => e.textContent.replace(/\s+/g, ' ').trim());
const fits = page => page.evaluate(() => ({ over: document.documentElement.scrollHeight - innerHeight, wide: document.documentElement.scrollWidth - innerWidth, font: parseFloat(getComputedStyle(document.documentElement).fontSize), zoom: Number((document.getElementById('app').hidden ? document.getElementById('login') : document.getElementById('app')).style.zoom || 1) }));
async function group(name, fn) {
  console.log('• ' + name);
  S.reset(); S.config = 'ok';
  try { await fn(); } catch (e) { fail++; failed.push(name + '（中斷）'); console.log('  ✗ 測試中斷：' + (e && e.stack || e)); }
}

(async () => {
  await S.ready;
  browser = await chromium.launch();

  await group('還沒設定後端網址', async () => {
    S.config = 'empty';
    const page = await open();
    check('顯示準備中，沒有姓名可以選', /系統準備中/.test(await text(page, '#loginNotice')) && (await page.$$('#names button')).length === 0);
    check('沒有對外送出任何請求', page.posts.length === 0);
    await page.done();
  });

  await group('登入：選姓名、第一次設定個人密碼、之後用同一組', async () => {
    S.be.hwAs(ADMIN);                                    // 管理者先有個人密碼
    const page = await open();
    await page.waitForSelector('#names button');
    const names = await page.$$eval('#names button', bs => bs.map(b => b.textContent.replace(/\s+/g, ' ').trim()));
    check('姓名清單是繳交名單上的老師', names.length === 5 && names.some(n => n.indexOf('陳小美') === 0), names);
    check('登入頁有期限那一句、有「管理者登入」', /1\/14/.test(await text(page, '#loginSay')) && await page.isVisible('#adminBtn'));
    await pick(page, '陳小美');
    check('第一次：請他設定個人密碼（兩格）', await page.isVisible('#mine2') && /設定/.test(await text(page, '#mineForm')), await text(page, '#mineForm'));
    await typeMine(page, 'abc', 'abc');
    check('太短的密碼不收', await page.isHidden('#app') && (await text(page, '#mineErr')).length > 0);
    await typeMine(page, pwFor('陳小美'), pwFor('陳小美') + 'x');
    check('兩次不一樣不收', await page.isHidden('#app') && /不一樣|不同|一致/.test(await text(page, '#mineErr')), await text(page, '#mineErr'));
    await typeMine(page, pwFor('陳小美'));
    await page.waitForSelector('#app:not([hidden])');
    check('進到「我的繳交」，上方只有自己的姓名', /陳小美/.test(await text(page, 'header.top')) && (await page.$$('#myList .item')).length === 2);
    check('不是管理者：沒有「統計管理」', await page.isHidden('#tab-admin'));
    check('密碼沒有出現在網址、分頁暫存', await page.evaluate(pw => location.href.indexOf(pw) < 0 && JSON.stringify(Object.assign({}, sessionStorage, localStorage)).indexOf(pw) < 0, pwFor('陳小美')));
    await page.click('#logoutBtn');
    await page.waitForSelector('#names button');
    check('登出後畫面上沒有作業資料', (await page.$$('#myList .item')).length === 0 && await page.isHidden('#app'));
    await pick(page, '陳小美');
    check('第二次：只要輸入個人密碼（一格）', await page.isHidden('#mine2'));
    await typeMine(page, 'wrong-password-1');
    check('密碼不對進不去', await page.isHidden('#app') && (await text(page, '#mineErr')).length > 0);
    await typeMine(page, pwFor('陳小美'));
    await page.waitForSelector('#app:not([hidden])');
    check('用自己設定的那一組可以登入', (await page.$$('#myList .item')).length === 2);
    await page.done();
  });

  await group('不用密碼：點姓名就進入', async () => {
    S.be.hwAs(ADMIN); S.be.hwSeed(HW_CONFIG_OPEN);
    let page = await open();
    await page.waitForSelector('#names button');
    check('登入頁寫明不用密碼，沒有「個人密碼」那一步', /不用密碼/.test(await text(page, '#whoLead')) && await page.isHidden('#loginSteps') && !/個人密碼/.test(await text(page, '#login .pitch')) && !/個人密碼/.test(await text(page, '#loginPriv')), await text(page, '#loginPriv'));
    await page.click('#names button:has-text("李大華")');
    await page.waitForSelector('#app:not([hidden])');
    check('點了就進入，右上角是「換姓名」，沒有統計管理', /李大華/.test(await text(page, '#whoName')) && await text(page, '#logoutBtn') === '換姓名' && await page.isHidden('#tab-admin'));
    await page.click('#myList .item button.btn'); await page.waitForSelector('dialog[open]');
    await page.selectOption('dialog[open] .seat:nth-child(3) select', '請假');
    await page.fill('#missNote', '3 號下週一補交');
    await page.click('dialog[open] .dlgbtns .btn.primary');
    await page.waitForSelector('#myList .misstxt');
    check('自己剛填的，畫面上看得到；實交少一本', /3 號（請假）/.test(await text(page, '#myList .item')) && /實交 7 本/.test(await text(page, '#myList .item')), await text(page, '#myList .item'));
    await page.click('#myList .tick'); await page.waitForSelector('#myList .item.done');
    check('打勾以後，沒交的登記照舊', /3 號（請假）/.test(await text(page, '#myList .item')));
    check('後端回來的資料沒有原因與補充說明', !page.bodies.some(b => /下週一補交|"3":"請假"/.test(b)));
    await page.click('#logoutBtn'); await page.waitForSelector('#names button');
    await page.click('#names button:has-text("李大華")'); await page.waitForSelector('#app:not([hidden])');
    check('換一個人再點同一個姓名：只看到幾位', /沒交\s*1 位/.test(await text(page, '#myList .item')) && !/3 號|請假|下週一/.test(await text(page, '#myList .item')), await text(page, '#myList .item'));
    await page.click('#myList .item button.btn'); await page.waitForSelector('dialog[open]');
    check('對話框說明之前登記過、內容只有教務組看得到', /1 位沒交/.test(await text(page, 'dialog[open]')) && /教務組/.test(await text(page, 'dialog[open]')));
    await page.click('dialog[open] .dlgbtns .btn.primary'); await page.waitForFunction(() => !document.querySelector('dialog[open]'));
    check('沒有選就按儲存：之前的登記不會被清掉', /沒交\s*1 位/.test(await text(page, '#myList .item')));
    await page.click('#myList .item button.btn'); await page.waitForSelector('dialog[open]');
    await page.click('dialog[open] .dlgbtns button:has-text("都補交了")'); await page.waitForFunction(() => !document.querySelector('#myList .misstxt'));
    check('按「都補交了」：清掉登記，實交回到 8 本', /實交 8 本/.test(await text(page, '#myList .item')) && await page.$('#myList .item.done') !== null);
    await page.click('#tab-rules');
    check('繳交說明換成不用密碼的寫法', /不用密碼/.test(await text(page, '#ruleLogin')) && /30 分鐘/.test(await text(page, '#ruleLogin')) && !/輸入個人密碼/.test(await text(page, '#p-rules')), await text(page, '#ruleLogin'));
    await page.done();
    page = await adminIn();
    check('管理者登入照樣要密碼，進去有統計管理', await page.isVisible('#tab-admin') && await text(page, '#logoutBtn') === '登出');
    await page.done();
  });

  await group('回主頁', async () => {
    for (const vp of [{ width: 1280, height: 551 }, { width: 390, height: 760 }]) {
      const page = await open({ viewport: vp });
      await page.waitForSelector('#names button');
      const at = sel => page.$eval(sel, e => { const r = e.getBoundingClientRect(); return { href: e.getAttribute('href'), in: r.left >= 0 && r.right <= innerWidth && r.top >= 0, h: r.height, t: e.textContent.trim() }; });
      let a = await at('.homelink');
      const hit = await page.evaluate(() => { const r = document.querySelector('.homelink').getBoundingClientRect(), g = document.querySelector('.gate').getBoundingClientRect(); return !(r.right <= g.left || r.left >= g.right || r.bottom <= g.top || r.top >= g.bottom); });
      check(vp.width + '：登入頁有「回主頁」，不蓋到登入框', a.href === '../submit/' && a.in && a.h >= 36 && a.t === '回主頁' && !hit, [a, hit]);
      await pick(page, '陳小美'); await typeMine(page, pwFor('陳小美')); await page.waitForSelector('#app:not([hidden])');
      a = await at('#homeLink');
      check(vp.width + '：登入後也有「回主頁」', a.href === '../submit/' && a.in && a.h >= 32 && a.t === '回主頁', a);
      await page.done(); S.be.hw('login');
    }
  });

  await group('我的繳交：打勾、登記沒交的學生、全部打勾', async () => {
    const page = await enterAs('王曉明');
    check('三項都列出、進度 0 / 3', (await page.$$('#myList .item')).length === 3 && /0\s*\/\s*3/.test(await text(page, '#myCount')), await text(page, '#myCount'));
    await page.click('#myList .item:nth-child(1) button.btn');
    await page.waitForSelector('dialog[open]');
    check('對話框一個座號一格（這一班 2 位）', (await page.$$('dialog[open] select')).length === 2);
    await page.selectOption('dialog[open] select', { index: 2 });
    await page.fill('#missNote', '1 號下週一補交');
    await page.click('dialog[open] .dlgbtns .btn.primary');
    await page.waitForSelector('#myList .item:nth-child(1) .misstxt');
    check('這一列寫出誰沒交、原因與補充', /1 號/.test(await text(page, '#myList .item:nth-child(1)')) && /下週一補交/.test(await text(page, '#myList .item:nth-child(1)')));
    check('實交本數跟著少一本', /實交 1 本/.test(await text(page, '#myList .item:nth-child(1)')), await text(page, '#myList .item:nth-child(1)'));
    await page.click('#myList .item:nth-child(1) .tick input');
    await page.waitForSelector('#myList .item:nth-child(1).done');
    check('打勾後這一列變成已交、進度 1 / 3', /1\s*\/\s*3/.test(await text(page, '#myCount')));
    const log = S.be.hwSheet('繳交紀錄');
    check('後端的繳交紀錄多了紀錄，登記的人是自己', log.length >= 3 && log.slice(1).every(r => r.join('|').indexOf('王曉明') >= 0), log.length);
    await page.click('#allBtn');
    await page.waitForFunction(() => /3\s*\/\s*3/.test(document.getElementById('myCount').textContent));
    check('「全部打勾」把剩下的一次勾完，按鈕收起來', await page.isHidden('#allBtn') && (await page.$$('#myList .item.done')).length === 3);
    await page.click('#myList .item:nth-child(2) .tick input');
    await page.waitForFunction(() => /2\s*\/\s*3/.test(document.getElementById('myCount').textContent));
    check('勾錯了可以取消', (await page.$$('#myList .item.done')).length === 2);
    await page.reload(); await page.waitForSelector('#myList .item');
    check('重新整理後還在、資料也還在', /2\s*\/\s*3/.test(await text(page, '#myCount')) && /1 號/.test(await text(page, '#myList .item:nth-child(1)')));
    await page.done();
  });

  await group('繳交進度：大家看得到交了沒有，看不到別人班上沒交的學生', async () => {
    const tk = S.be.hwAs('王曉明');
    S.be.hw('save', [tk, { id: '一甲|國語習作', done: true, miss: { 1: '忘了帶' }, note: '只有王老師該看到的補充' }]);
    const page = await enterAs('陳小美');
    await page.click('#tab-all'); await page.waitForSelector('#matrix tr');
    check('各班一覽看得到那一格已交', (await page.$$('#matrix td.full')).length === 1);
    check('老師格：每位只寫尚待繳交或已交齊', (await page.$$eval('#people .person .st', es => es.every(e => /^(尚待繳交|已交齊)/.test(e.textContent.trim())))));
    await page.click('#people .person:has-text("王曉明") .peek');
    check('展開看得到還有哪些項目（只有項目名稱）', /數學習作/.test(await text(page, '#people .person.open .todo')));
    const all = page.bodies.join('\n');
    const seen = page.bodies.map(b => { try { return JSON.parse(b); } catch (e) { return {}; } }).filter(b => b.status).map(b => b.status['一甲|國語習作']).filter(Boolean);
    check('後端回給別的老師的資料：那一項只有交了沒有，沒有沒交的學生、原因與補充', seen.length > 0 && seen.every(x => Object.keys(x).sort().join() === 'on') && all.indexOf('只有王老師該看到的補充') < 0, seen[0]);
    check('畫面上也沒有', !/忘了帶|只有王老師/.test(await page.evaluate(() => document.body.innerText)));
    await page.keyboard.press('Escape');
    check('按 Esc 收起展開的項目', (await page.$$('#people .person.open')).length === 0);
    await page.click('#tab-rules');
    check('繳交說明寫出期限', /1\/14|1 月 14 日/.test(await text(page, '#p-rules')));
    await page.done();
  });

  await group('管理者登入、統計管理', async () => {
    S.be.hwAs(ADMIN);
    const lz = S.be.hwAs('李大華');
    S.be.hw('save', [lz, { id: '三甲|國語習作', done: true, miss: { 3: '請假', 5: '未寫完' }, note: '' }]);
    let page = await open();
    await page.waitForSelector('#adminBtn:not([hidden])');
    await page.click('#adminBtn');
    check('管理者登入只問密碼（一格）', await page.isVisible('#mine1') && await page.isHidden('#mine2') && /管理者/.test(await text(page, '#mineTitle')));
    await page.fill('#mine1', pwFor('李大華')); await page.click('#mineBtn');
    await page.waitForFunction(() => document.getElementById('mineErr').textContent.trim() !== '' || !document.getElementById('app').hidden);
    check('一般老師的密碼不能當管理者登入', await page.isHidden('#app'));
    await page.fill('#mine1', pwFor(ADMIN)); await page.click('#mineBtn');
    await page.waitForSelector('#app:not([hidden])');
    check('管理者：多一個「統計管理」分頁', await page.isVisible('#tab-admin'));
    await page.click('#tab-admin'); await page.waitForSelector('#adBody tr');
    const bar = await text(page, '#adBar');
    check('數字：已交 1 / 8 項、沒交的學生 2 人次', /已交\s*1 \/ 8 項/.test(bar) && /沒交的學生\s*2 人次/.test(bar), bar);
    check('已交的格子寫「✓ 實交/應交」，還沒交的只寫應交幾本', /✓ 6\/8/.test(await text(page, '#adBody')) && /應 2/.test(await text(page, '#adBody')), await text(page, '#adBody'));
    await page.click('#adBody td.full .cellbtn'); await page.waitForSelector('dialog[open]');
    check('格子的名稱包含看得到的字，也說得出是哪一班哪一項', await page.$eval('#adBody td.full .cellbtn', b => /三甲 國語習作，李大華 老師：已放桌上/.test(b.textContent) && /6\/8/.test(b.textContent) && !b.hasAttribute('aria-label')));
    const dlg = await text(page, 'dialog[open]');
    check('點一格：看得到沒交的座號與原因', /3 號/.test(dlg) && /請假/.test(dlg) && /5 號/.test(dlg) && /未寫完/.test(dlg), dlg);
    await page.click('dialog[open] .dlgbtns .btn:text-is("關閉")');
    await page.waitForFunction(() => !document.querySelector('dialog[open]'));
    const people = await text(page, '#adPeople');
    check('老師清單寫出每位交了幾項、密碼設定了沒有', /李大華\s*已交 1 \/ 1 項\s*密碼已設定/.test(people) && /陳小美\s*已交 0 \/ 2 項\s*密碼未設定/.test(people), people);
    check('自己那一列不能重設（要到試算表選單）', await page.$eval('#adPeople li:has-text("王曉明") button', b => b.disabled));
    await page.click('#adPeople li:has-text("李大華") button'); await page.waitForSelector('dialog[open]');
    check('重設前先問一次', /李大華/.test(await text(page, 'dialog[open]')));
    await page.click('dialog[open] .dlgbtns .btn.primary');
    await page.waitForFunction(() => /李大華\s*已交 1 \/ 1 項\s*密碼未設定/.test(document.getElementById('adPeople').textContent.replace(/\s+/g, ' ')));
    check('重設後那位老師變成未設定（下次登入重新設定）', true);
    await page.click('#adLine'); await page.waitForSelector('dialog[open]');
    check('LINE 通知：token 那一格是密碼格、有兩步說明', await page.$eval('#lnToken', i => i.type === 'password') && /Messaging API/.test(await text(page, 'dialog[open]')));
    const sent0 = S.be.env.fetches.length;
    await page.fill('#lnToken', 'T'.repeat(120)); await page.fill('#lnTo', 'U' + 'a1'.repeat(16));
    await page.click('dialog[open] .dlgbtns .btn.primary');
    await page.waitForFunction(() => /LINE 通知：開啟中/.test(document.getElementById('adBar').textContent));
    check('存檔時先傳一則測試訊息，成功才開啟', S.be.env.fetches.length === sent0 + 1);
    check('token 沒有回到網頁、也沒有留在分頁暫存', page.bodies.slice(-3).join('').indexOf('T'.repeat(60)) < 0 && await page.evaluate(() => JSON.stringify(Object.assign({}, sessionStorage, localStorage)).indexOf('TTTTTTTTTT') < 0));
    await page.done();
    // 老師打勾 → 管理者的 LINE 收到
    S.be.env.props.LINE_LAST = '0';
    page = await enterAs('陳小美');
    const n0 = S.be.env.fetches.length;
    await page.click('#myList .item:nth-child(1) .tick input');
    await page.waitForSelector('#myList .item:nth-child(1).done');
    const last = S.be.env.fetches[S.be.env.fetches.length - 1];
    check('有老師打勾：傳一則 LINE 給管理者（寫誰、哪一項）', S.be.env.fetches.length === n0 + 1 && /陳小美/.test(last.payload) && /英語習作/.test(last.payload), last && last.payload);
    await page.done();
  });

  await group('沒有指定管理者時', async () => {
    S.reset({ admin: '' });
    const page = await open();
    await page.waitForSelector('#names button');
    await page.click('#adminBtn'); await page.fill('#mine1', pwFor(ADMIN)); await page.click('#mineBtn');
    await page.waitForFunction(() => document.getElementById('mineErr').textContent.trim() !== '');
    check('管理者登入進不去，並說明原因', await page.isHidden('#app') && (await text(page, '#mineErr')).length > 4, await text(page, '#mineErr'));
    await page.done();
  });

  await group('後端沒有回應時', async () => {
    const page = await enterAs('王曉明');
    S.apiMode = 'down';
    await page.click('#myList .item:nth-child(1) .tick input');
    await page.waitForSelector('#toast:not([hidden])');
    check('打勾沒存成功：有提示，那一列回到沒勾', (await text(page, '#toast')).length > 0 && (await page.$$('#myList .item.done')).length === 0 && !(await page.$eval('#myList .item:nth-child(1) .tick input', i => i.checked)));
    S.apiMode = 'ok';
    await page.done();
  });

  await group('一個畫面看完（不用往下捲）、字夠大', async () => {
    const views = [['矮的筆電 1280×551', 1280, 551], ['筆電 1366×650', 1366, 650], ['大螢幕 1920×1080', 1920, 1080], ['平板 820×1100', 820, 1100]];
    for (const [label, w, h] of views) {
      S.reset(); S.be.hwSeed(undefined, BIG); S.be.hwAs(ADMIN);
      const page = await open({ viewport: { width: w, height: h } });
      const ok = async what => { await page.waitForTimeout(200); const m = await fits(page); check(label + '：' + what + '一個畫面', m.over <= 1 && m.wide <= 1 && m.font >= 17 && m.zoom >= 0.85, m); };
      await page.waitForSelector('#names button'); await ok('選姓名');
      await pick(page, '周美玲'); await ok('設定個人密碼');
      await typeMine(page, pwFor('周美玲')); await page.waitForSelector('#myList .item'); await ok('我的繳交（8 項）');
      await page.click('#myList .item button.btn'); await page.waitForSelector('dialog[open]'); await ok('登記沒交的學生');
      await page.click('dialog[open] .dlgbtns .btn:not(.primary)');
      await page.click('#tab-all'); await page.waitForSelector('#matrix tr'); await ok('繳交進度');
      await page.click('.peek'); await ok('繳交進度（展開一位老師）');
      await page.keyboard.press('Escape');
      await page.click('#tab-rules'); await ok('繳交說明');
      await page.click('#logoutBtn'); await page.waitForSelector('#adminBtn:not([hidden])');
      await page.click('#adminBtn'); await page.fill('#mine1', pwFor(ADMIN)); await ok('管理者登入');
      await page.click('#mineBtn'); await page.waitForSelector('#app:not([hidden])');
      await page.click('#tab-admin'); await page.waitForSelector('#adBody tr'); await ok('統計管理');
      await page.done();
    }
  });

  await group('手機畫面', async () => {
    S.be.hwAs(ADMIN);
    const page = await open({ viewport: { width: 390, height: 760 } });
    await page.waitForSelector('#names button');
    let m = await fits(page);
    check('選姓名：一個畫面、不左右捲', m.over <= 1 && m.wide <= 1 && m.font >= 17, m);
    await pick(page, '陳小美'); await typeMine(page, pwFor('陳小美')); await page.waitForSelector('#myList .item');
    m = await fits(page);
    check('我的繳交（2 項）：一個畫面、不左右捲', m.over <= 1 && m.wide <= 1, m);
    await page.click('#tab-all'); await page.waitForSelector('#matrix tr');
    m = await fits(page);
    check('繳交進度：整頁不會左右捲（表格在自己的框裡滑）', m.wide <= 1, m);
    await page.click('#tab-rules');
    m = await fits(page);
    check('繳交說明：不左右捲', m.wide <= 1, m);
    await page.done();
  });

  await group('新版面「黑板與書桌」：圖示、打勾的動畫、網址列圖示、底色上的字', async () => {
    // 字放在漸層底色上，axe 量不到對比，所以這裡自己算：黑板取最亮的地方、書桌取最深的地方
    const ratios = (page, pairs) => page.evaluate(pairs => {
      const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
      const lum = c => { const m = c.match(/[\d.]+/g).slice(0, 3).map(Number); return .2126 * lin(m[0]) + .7152 * lin(m[1]) + .0722 * lin(m[2]); };
      const hex = h => 'rgb(' + [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)).join(',') + ')';
      return pairs.map(p => { const e = document.querySelector(p[0]); if (!e) return [p[0], 0]; const a = lum(getComputedStyle(e).color), b = lum(hex(p[1])); return [p[0], Math.round((Math.max(a, b) + .05) / (Math.min(a, b) + .05) * 100) / 100]; });
    }, pairs);
    const BOARD = '#345c4a', DESK = '#e4cfa7', TABS = '#d6c199';
    const page = await open();
    await page.waitForSelector('#names button');
    const head = await page.evaluate(() => {
      const q = s => document.querySelector(s), ic = q('link[rel=icon]'), sub = q('#loginSub').getBoundingClientRect();
      return { theme: q('meta[name=theme-color]').content, icon: ic ? ic.type + ' ' + ic.href.slice(0, 22) : '', icons: document.querySelectorAll('link[rel=icon]').length, date: q('#bDate').textContent, dateHidden: q('#bDate').getAttribute('aria-hidden'),
        subW: Math.round(sub.width), subH: Math.round(sub.height), h1: q('#login h1').textContent.trim(), board: getComputedStyle(q('#login')).backgroundImage.indexOf('gradient') >= 0, ledge: !!q('#login .ledge[aria-hidden=true]'),
        missing: [].slice.call(document.querySelectorAll('use')).map(u => u.getAttribute('href')).filter(h => !document.querySelector(h)) };
    });
    check('網址列圖示是這一頁自己畫的（小黑板與勾），只有一個', /^image\/png data:image\/png;base64/.test(head.icon) && head.icons === 1, head);
    check('瀏覽器的主題色是黑板綠', head.theme === '#1e4235', head.theme);
    check('黑板左上角寫今天的日期（裝飾，報讀軟體不讀）', /^\d{1,2} 月 \d{1,2} 日　星期[日一二三四五六]$/.test(head.date) && head.dateHidden === 'true', head.date);
    check('登入框的標題、副標沒有被圖示的樣式擠壞（類別名稱沒有撞名）', head.h1 === '作業 習作檢閱' && head.subW > 100 && head.subH < 60, head);
    check('登入頁是黑板，下面有粉筆槽（裝飾）', head.board && head.ledge, head);
    check('登入頁每個圖示都找得到圖', head.missing.length === 0, head.missing);
    let r = await ratios(page, [['.bdate', BOARD], ['.pitch-line', BOARD], ['.pitch-steps b', BOARD], ['.pitch-steps span', BOARD]]);
    check('黑板上的字對比都有 4.5 以上', r.every(x => x[1] >= 4.5), r);
    await pick(page, '王曉明'); await typeMine(page, pwFor('王曉明')); await page.waitForSelector('#myList .item');
    const rows = await page.$$eval('#myList .item', a => a.map(e => { const t = e.querySelector('.subj'), u = t && t.querySelector('use'); return [e.querySelector('h3').textContent, t ? t.className : '', t ? t.getAttribute('aria-hidden') : '', !!(u && document.querySelector(u.getAttribute('href')))]; }));
    const want = { 國語習作: 'subj hw sj-zh', 數學習作: 'subj hw sj-ma', 國語考卷: 'subj ex sj-zh' };
    check('每一列有科目圖示：習作是書、考卷是紙，顏色跟著科目；圖示只是裝飾', rows.length === 3 && rows.every(x => want[x[0]] === x[1] && x[2] === 'true' && x[3]), rows);
    r = await ratios(page, [['.brand small', BOARD], ['.brand h1', BOARD], ['#whoName', BOARD], ['#logoutBtn', BOARD], ['#p-mine > h2', DESK], ['#p-mine .lead', DESK], ['.upd', DESK], ['.legend', DESK], ['#foot', DESK], ['#tab-all', TABS]]);
    check('抬頭（黑板）與書桌上的字對比都有 4.5 以上', r.every(x => x[1] >= 4.5), r);
    await page.click('#myList .item:nth-child(1) .tick input');
    await page.waitForSelector('#myList .item:nth-child(1).done');
    let st = await page.evaluate(() => ({ fresh: [].slice.call(document.querySelectorAll('#myList .item')).map(e => /\bfresh\b/.test(e.className)), on: document.querySelector('#myList .item:nth-child(1) .cbx input').checked, ck: !!document.querySelector('#myList .item:nth-child(1) .cbx .ck path'), sparks: document.querySelectorAll('.spark').length }));
    check('打勾：只有剛按的那一列播動畫，方框裡有畫出來的勾', st.fresh.join() === 'true,false,false' && st.on && st.ck && st.sparks === 0, st);
    await page.click('#myList .item:nth-child(2) .tick input');
    await page.waitForSelector('#myList .item:nth-child(2).done');
    st = await page.$$eval('#myList .item', a => a.map(e => /\bfresh\b/.test(e.className)).join());
    check('畫面重畫以後，先前那一列不會再播一次', st === 'false,true,false', st);
    await page.click('#allBtn');
    await page.waitForSelector('.overall.full');
    st = await page.evaluate(() => ({ sparks: document.querySelectorAll('.overall .spark').length, hidden: [].slice.call(document.querySelectorAll('.spark')).every(v => v.getAttribute('aria-hidden') === 'true'), fresh: [].slice.call(document.querySelectorAll('#myList .item')).map(e => /\bfresh\b/.test(e.className)).join() }));
    check('全部交齊的那一刻冒出幾顆星星（裝飾），只有剛勾的那一列播動畫', st.sparks === 6 && st.hidden && st.fresh === 'false,false,true', st);
    await page.waitForTimeout(2200);
    let m = await fits(page);
    check('星星自己收掉，版面沒有被撐開', (await page.$$('.spark')).length === 0 && m.over <= 1 && m.wide <= 1, m);
    await page.reload(); await page.waitForSelector('#myList .item');
    await page.waitForTimeout(300);
    st = await page.evaluate(() => ({ sparks: document.querySelectorAll('.spark').length, fresh: document.querySelectorAll('.item.fresh').length, full: !!document.querySelector('.overall.full') }));
    check('重新整理（本來就交齊）：不放星星、不重播打勾', st.sparks === 0 && st.fresh === 0 && st.full, st);
    await page.click('#tab-all'); await page.waitForSelector('#matrix tr');
    st = await page.evaluate(() => ({ kinds: [].slice.call(document.querySelectorAll('#matrixHead th.grp')).map(t => t.textContent + (t.querySelector('use') || { getAttribute() { return ''; } }).getAttribute('href')).join(), dots: document.querySelectorAll('#matrixHead2 th .sdot').length, cols: document.querySelectorAll('#matrixHead2 th').length, ok: !!document.querySelector('.person.full .st use'),
      missing: [].slice.call(document.querySelectorAll('use')).map(u => u.getAttribute('href')).filter(h => !document.querySelector(h)) }));
    check('各班一覽的表頭：習作、考卷各有圖示，每個科目一個顏色點；「已交齊」有打勾圖示', st.kinds === '習作#k-hw,考卷#k-ex' && st.dots === st.cols && st.cols > 0 && st.ok, st);
    check('登入後每個圖示都找得到圖', st.missing.length === 0, st.missing);
    await page.done();
    const phone = await open({ viewport: { width: 390, height: 760 } });
    await phone.waitForSelector('#names button');
    await pick(phone, '王曉明'); await typeMine(phone, pwFor('王曉明')); await phone.waitForSelector('#myList .item');
    st = await phone.evaluate(() => { const vis = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none'; }; return { second: vis('.brand h1 span + span'), stripIcon: vis('.strip .ic'), tabIcon: vis('.tabs button .ic'), tile: vis('#myList .item .subj'), board: getComputedStyle(document.querySelector('.top')).backgroundImage.indexOf('gradient') >= 0 }; });
    check('手機：抬頭仍是黑板、每一列仍有科目圖示；放不下的（抬頭第二段、分頁與期限的小圖示）收起來', !st.second && !st.stripIcon && !st.tabIcon && st.tile && st.board, st);
    await phone.done();
  });

  await group('文字語氣', async () => {
    S.be.hwAs(ADMIN);
    const page = await adminIn();
    const words = [];
    for (const t of ['mine', 'all', 'rules', 'admin']) { await page.click('#tab-' + t); await page.waitForTimeout(120); words.push(await page.evaluate(() => document.getElementById('app').innerText)); }
    await page.click('#logoutBtn'); await page.waitForSelector('#names button');
    words.push(await page.evaluate(() => document.getElementById('login').innerText));
    const allText = words.join('\n');
    const bad = ['請勿', '務必', '逾期', '嚴禁', '不得', '完成度', '排名', '%', '遲交'].filter(w => allText.indexOf(w) >= 0);
    check('沒有命令或比較口氣的字、沒有百分比', bad.length === 0, bad);
    const cfg = fs.readFileSync(path.join(__dirname, '..', 'config.js'), 'utf8');
    const notice = (cfg.match(/notice:\s*"((?:[^"\\]|\\.)*)"/) || [])[1] || '';
    check('正式設定的那一句也沒有命令口氣的字', notice.length > 0 && notice.length <= 80 && !/請勿|務必|逾期|嚴禁|不得/.test(notice), notice);
    check('公開的設定檔沒有密碼、權杖一類的欄位', !/password|token|secret|密碼/i.test(cfg.replace(/\/\/.*$/gm, '').replace(/^\s*noPassword: (true|false),$/m, '')), cfg);
    await page.done();
  });

  const axePath = [path.join(__dirname, 'node_modules/axe-core/axe.min.js'), path.join(__dirname, '../../exam-papers/tests/node_modules/axe-core/axe.min.js')].filter(p => fs.existsSync(p))[0];
  if (axePath) await group('無障礙（axe-core：WCAG 2.1 AA＋最佳實務）', async () => {
    S.be.hwAs(ADMIN);
    const run = async (page, label) => {
      await page.addScriptTag({ path: axePath });
      const r = await page.evaluate(async () => { const x = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }); return x.violations.map(v => v.id + '×' + v.nodes.length + ' ' + (v.nodes[0] && v.nodes[0].html.slice(0, 90))); });
      check(label + '：0 項問題', r.length === 0, r);
    };
    let page = await open();
    await page.waitForSelector('#names button'); await run(page, '選姓名');
    await pick(page, '陳小美'); await run(page, '設定個人密碼');
    await typeMine(page, pwFor('陳小美')); await page.waitForSelector('#myList .item'); await run(page, '我的繳交');
    await page.click('#myList .item button.btn'); await page.waitForSelector('dialog[open]'); await run(page, '登記沒交的學生');
    await page.click('dialog[open] .dlgbtns .btn:not(.primary)');
    await page.click('#tab-all'); await page.waitForSelector('#matrix tr'); await page.click('.peek'); await run(page, '繳交進度');
    await page.keyboard.press('Escape');
    await page.click('#tab-rules'); await run(page, '繳交說明');
    await page.done();
    page = await adminIn();
    await page.click('#tab-admin'); await page.waitForSelector('#adBody tr'); await run(page, '統計管理');
    await page.click('#adLine'); await page.waitForSelector('dialog[open]'); await run(page, 'LINE 通知設定');
    await page.done();
  });
  else console.log('（沒有 axe-core：略過無障礙檢查。在 exam-papers/tests 資料夾執行 npm i axe-core --no-save 後會一起檢查）');

  check('整個過程瀏覽器主控台沒有錯誤', allErrors.length === 0, allErrors.slice(0, 5));
  await browser.close(); await S.close();
  console.log('\n作業繳交網頁測試：' + pass + ' 項通過' + (fail ? '，' + fail + ' 項沒過：\n  - ' + failed.join('\n  - ') : '，全部通過'));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
