// 網頁測試：用 Playwright 開真的瀏覽器操作網站；後端是 apps-script/Code.gs（在 Node 裡模擬 Google 的服務）。
// 資料全部是假的。執行：node tests/test.js（需要 Playwright；有 axe-core 會順便檢查無障礙）
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const { start } = require('./server.js');
const { PASSWORD } = require('./harness.js');

let pass = 0, fail = 0; const failed = [];
function check(name, cond, detail) {
  if (cond) { pass++; return; }
  fail++; failed.push(name);
  console.log('  ✗ ' + name + (detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const S = start({ site: 8801, api: 8802, echo: 8803 });
let browser;
const allErrors = [];

async function open(opt) {
  opt = opt || {};
  const ctx = await browser.newContext({ viewport: opt.viewport || { width: 1280, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|ERR_/.test(m.text())) page.errors.push(m.text()); });
  page.on('pageerror', e => page.errors.push('PAGEERROR ' + e.message));
  page.done = async () => { allErrors.push(...page.errors); await ctx.close(); };
  await page.goto(S.url);
  await page.waitForFunction(() => document.getElementById('loginVer').textContent !== '');
  return page;
}
async function login(page, pw) {
  await page.fill('#pw', pw === undefined ? PASSWORD : pw);
  await page.click('#loginBtn');
}
async function enterAs(name, opt) {
  const page = await open(opt);
  await login(page);
  await page.waitForSelector('#whoDlg[open]');
  await page.click(`#names button:has-text("${name}")`);
  await page.waitForSelector('#whoDlg:not([open])', { state: 'attached' });
  return page;
}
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
const group = async (name, fn) => { console.log('• ' + name); try { await fn(); } catch (e) { check(name + '（執行中斷）', false, String(e && e.stack || e).split('\n').slice(0, 14).join(' | ')); } };

(async () => {
  await S.ready;
  browser = await chromium.launch();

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

  await group('登入', async () => {
    S.reset();
    const page = await open();
    check('登入頁顯示學校與版本', /測試國民小學・教務組/.test(await page.textContent('#loginSub')) && /版本 \d{4}\.\d{2}\.\d{2}/.test(await page.textContent('#loginVer')));
    check('登入頁沒有任何老師姓名', !/王曉明|李大華|陳小美|林志豪|張雅婷|黃建國/.test(await page.content()));
    await login(page, 'wrong');
    await page.waitForFunction(() => document.getElementById('loginErr').textContent !== '');
    check('密碼錯誤有說明', /密碼不正確/.test(await page.textContent('#loginErr')) && await page.isVisible('#login'));
    await page.click('#pwToggle');
    check('可以顯示密碼', await page.getAttribute('#pw', 'type') === 'text' && await page.textContent('#pwToggle') === '隱藏');
    S.log.length = 0;
    await login(page, 'ＴＥＳＴ １２３４');
    await page.waitForSelector('#whoDlg[open]');
    check('全形、沒有連接號的密碼也能登入', await page.isVisible('#app'));
    const post = S.log.find(l => l.method === 'POST'), get = S.log.find(l => l.method === 'GET');
    check('用 text/plain 的 POST（不需要預檢請求）', post && /^text\/plain/.test(post.type) && post.origin === 'http://127.0.0.1:8801' && !S.log.some(l => l.method === 'OPTIONS'), S.log);
    check('像 Google 一樣轉址到另一個網域後拿到結果', !!get && get.origin === 'null', S.log);
    check('密碼不在網址裡', S.log.every(l => !/test|1234/i.test(l.url)), S.log.map(l => l.url));
    const names = await page.$$eval('#names button', bs => bs.map(b => b.firstChild.textContent));
    check('列出名單上的六位老師（照名單順序）', names.join() === '王曉明,李大華,陳小美,林志豪,張雅婷,黃建國', names);
    check('每位老師下面寫命題、審題幾份', (await page.textContent('#names button:has-text("陳小美")')).replace(/\s/g, '') === '陳小美命題2份審題1份');
    await page.keyboard.press('Escape');
    check('還沒選老師時不能用 Esc 關掉', await page.isVisible('#whoDlg[open]'));
    await page.click('#names button:has-text("陳小美")');
    check('上方顯示目前的老師', /陳小美 老師（切換）/.test(await page.textContent('#whoBtn')));
    const store = await page.evaluate(() => ({ s: Object.assign({}, sessionStorage), l: Object.assign({}, localStorage), cookie: document.cookie }));
    check('瀏覽器只記登入憑證與選的老師，不記密碼', Object.keys(store.s).sort().join() === 'me,tk' && Object.keys(store.l).length === 0 && store.cookie === '' && !/1234/.test(store.s.tk.split('.')[1] || ''), store);
    check('頁面標題與抬頭', /第2次定期評量 試卷繳交/.test(await page.title()) && /測試國民小學　115學年度第1學期/.test(await page.textContent('#hSchool')) && (await page.textContent('.brand h1')) === '第2次定期評量（期末評量）試卷繳交');
    check('期限與評量日', /1\/5（二）/.test(await page.textContent('#sDeadline')) && /1\/12（二） – 1\/13（三）/.test(await page.textContent('#sExam')) && /還有 \d+ 天|今天|期限已過 \d+ 天/.test(await page.textContent('#sLeft')));
    check('預覽模式的提示平常不出現', !(await page.isVisible('#demoBar')));
    await page.done();
  });

  await group('我的繳交：電子檔上傳', async () => {
    S.reset();
    const page = await enterAs('陳小美');
    const cards = await page.$$eval('#authorGrid .paper h3', hs => hs.map(h => h.textContent.replace(/\s/g, '')));
    check('列出我命題的兩份試卷', cards.join() === '三年級英語文,五年級英語文', cards);
    check('列出我審題的一份試卷', (await page.$$eval('#reviewGrid .paper h3', hs => hs.map(h => h.textContent.replace(/\s/g, '')))).join() === '三年級社會');
    const rows = await page.$$eval('#authorGrid .paper:first-child .slot', ls => ls.map(l => ({ name: l.querySelector('b').firstChild.textContent, hard: l.classList.contains('hard'), btn: !!l.querySelector('button'), cb: !!l.querySelector('input[type=checkbox]') })));
    check('英語文有六個項目', rows.map(r => r.name).join() === '試卷,解答,命題自我檢核表,審題表,聽力音檔,其他附件', rows);
    check('命題自我檢核表、審題表只有打勾，沒有上傳按鈕', rows.filter(r => r.hard).map(r => r.name).join() === '命題自我檢核表,審題表' && rows.filter(r => r.hard).every(r => r.cb && !r.btn) && rows.filter(r => !r.hard).every(r => r.btn && !r.cb), rows);
    check('審題的卡片只有審題表', (await page.$$eval('#reviewGrid .paper .slot b', bs => bs.map(b => b.firstChild.textContent))).join() === '審題表');

    await choose(page, '三年級英語文 試卷：選擇檔案', '三年級英語期末試卷.docx');
    check('上傳成功的提示', /已收到 三年級英語文「試卷」（第 1 版）/.test(await waitToast(page, /已收到/)));
    let t = await rowText(page, 'g3-英語文|paper');
    check('顯示檔名、時間與版次', /三年級英語期末試卷\.docx/.test(t) && /\d{1,2}\/\d{1,2} \d{2}:\d{2}　第 1 版/.test(t) && /重新上傳/.test(t), t);
    check('上傳完焦點回到同一個按鈕', await page.evaluate(() => document.activeElement.getAttribute('data-key')) === 'g3-英語文|paper');
    await choose(page, '三年級英語文 試卷：重新上傳', '三年級英語期末試卷_修正.docx');
    await waitToast(page, /第 2 版/);
    t = await rowText(page, 'g3-英語文|paper');
    check('重新上傳變成第 2 版', /_修正\.docx/.test(t) && /第 2 版/.test(t), t);
    check('兩個版本都存進教務組的資料夾', S.be.env.drive.files.length === 2 && S.be.env.drive.files.every(f => f.path.startsWith('測試收件資料夾/三年級/三年級_英語文_試卷_陳小美_v')), S.be.env.drive.files.map(f => f.path));
    check('送到後端的內容和原檔一樣', Buffer.from(S.be.env.drive.files[0].bytes.map(b => b & 255)).toString('utf8') === '假的內容 三年級英語期末試卷.docx');
    await choose(page, '三年級英語文 解答：選擇檔案', 'virus.exe');
    check('不能上傳的檔案類型有說明', /這種檔案目前收不了/.test(await waitToast(page, /收不了/)) && S.be.env.drive.files.length === 2);
    await choose(page, '三年級英語文 解答：選擇檔案', 'empty.docx', '');
    check('空檔案有說明', /空的檔案/.test(await waitToast(page, /空的/)) && S.be.env.drive.files.length === 2);
    await choose(page, '三年級英語文 聽力音檔：選擇檔案', '聽力.mp3');
    await waitToast(page, /聽力音檔/);
    check('我的命題：選交項目不算在必交數量裡', /已交 1 \/ 8 項/.test(await page.textContent('#myCount')), await page.textContent('#myCount'));
    check('頁面上沒有任何下載或開啟檔案的連結', (await page.$$('#app a')).length === 0 && !/drive\.google|https?:\/\//.test(await page.evaluate(() => document.getElementById('app').innerHTML)));
    await page.done();
  });

  await group('我的繳交：紙本打勾', async () => {
    S.reset();
    const page = await enterAs('陳小美');
    const cb = 'input[aria-label="三年級英語文 命題自我檢核表：已放桌上"]';
    check('還沒打勾時的說明', /放到教務組桌上後，在右邊打勾（不用上傳）/.test(await rowText(page, 'g3-英語文|check')));
    await page.check(cb);
    check('打勾後的提示', /已記下：三年級英語文「命題自我檢核表」放在教務組桌上/.test(await waitToast(page, /已記下/)));
    let t = await rowText(page, 'g3-英語文|check');
    check('顯示已放教務組桌上與時間', /已放教務組桌上/.test(t) && /\d{1,2}\/\d{1,2} \d{2}:\d{2}/.test(t) && !/老師勾選/.test(t), t);
    check('勾選狀態保留、焦點還在同一格', await page.isChecked(cb) && await page.evaluate(() => document.activeElement.getAttribute('data-key')) === 'g3-英語文|check');
    check('打勾不會上傳任何檔案', S.be.env.drive.files.length === 0);
    check('後端記下紙本', S.be.sheet('繳交紀錄')[1][7] === '（紙本）已放教務組桌上' && S.be.sheet('繳交紀錄')[1][6] === '陳小美');
    await page.uncheck(cb);
    await waitToast(page, /已取消/);
    check('可以取消打勾', !(await page.isChecked(cb)) && /放到教務組桌上後/.test(await rowText(page, 'g3-英語文|check')));
    // 四項到齊
    await page.check(cb); await waitToast(page, /已記下/);
    await choose(page, '三年級英語文 試卷：選擇檔案', 'a.docx'); await waitToast(page, /「試卷」/);
    await choose(page, '三年級英語文 解答：選擇檔案', 'b.pdf'); await waitToast(page, /「解答」/);
    check('還差一項時沒有「已交齊」', !(await page.$('#authorGrid .paper:first-child .stamp')) && /已交 3 \/ 4/.test(await page.textContent('#authorGrid .paper:first-child .cnt')));
    await page.check('input[aria-label="三年級英語文 審題表：已放桌上"]'); await waitToast(page, /審題表/);
    check('四項到齊蓋上「已交齊」', await page.textContent('#authorGrid .paper:first-child .stamp') === '已交齊' && /已交 4 \/ 8 項/.test(await page.textContent('#myCount')));
    // 同一時間有別人在寫入
    S.be.env.lockBusy = true;
    await page.click('input[aria-label="五年級英語文 審題表：已放桌上"]');
    check('後端忙碌時有說明，勾選回到原本的狀態', /請稍候/.test(await waitToast(page, /稍候/)) && !(await page.isChecked('input[aria-label="五年級英語文 審題表：已放桌上"]')));
    S.be.env.lockBusy = false;
    await page.done();

    // 審題老師看到命題老師已經勾好
    const rv = await enterAs('林志豪');
    t = await rowText(rv, 'g3-英語文|review');
    check('審題老師看到「陳小美 老師勾選」', /已放教務組桌上/.test(t) && /陳小美 老師勾選/.test(t) && await rv.textContent('#reviewGrid .paper .stamp') === '已完成', t);
    await rv.uncheck('input[aria-label="三年級英語文 審題表：已放桌上"]'); await waitToast(rv, /已取消/);
    await rv.check('input[aria-label="三年級英語文 審題表：已放桌上"]'); await waitToast(rv, /已記下/);
    check('審題老師自己勾：不寫別人勾選', !/老師勾選/.test(await rowText(rv, 'g3-英語文|review')));
    await rv.done();
  });

  await group('繳交進度：每位老師都看得到', async () => {
    S.reset();
    const page = await enterAs('王曉明');
    await page.click('#tab-all');
    check('標題是「繳交進度」', await page.textContent('#p-all h2') === '繳交進度' && await page.textContent('#tab-all') === '繳交進度');
    const people = () => page.$$eval('#people .person', ps => ps.map(p => ({ name: p.querySelector('header b').textContent, me: !!p.querySelector('.me'), st: p.querySelector('.st').textContent, todo: [...p.querySelectorAll('.todo li')].map(l => l.textContent.replace(/\s+/g, ' ').trim()) })));
    let ps = await people();
    check('六位老師照名單順序列出', ps.map(p => p.name).join() === '王曉明 老師,李大華 老師,陳小美 老師,林志豪 老師,張雅婷 老師,黃建國 老師', ps.map(p => p.name));
    check('自己那一張有「我」', ps.filter(p => p.me).map(p => p.name).join() === '王曉明 老師');
    check('狀態只有「已交齊」或「尚待繳交」', ps.every(p => p.st === '尚待繳交' || p.st === '已交齊'), ps.map(p => p.st));
    check('列出還沒交的項目（命題在前、審題在後）', ps[0].todo.join('|') === '命題一年級國語文試卷、解答、命題自我檢核表（紙本）、審題表（紙本）|命題一年級數學試卷、解答、命題自我檢核表（紙本）、審題表（紙本）|審題二年級國語文審題表（紙本）', ps[0].todo);
    const txt = await page.textContent('#people');
    check('每位老師那一區沒有分數、比例或百分比', !/\d+\s*\/\s*\d+|%|％/.test(txt), (txt.match(/\d+\s*\/\s*\d+|%/) || [])[0]);
    // 王曉明把自己的都交齊
    await page.click('#tab-mine');
    for (const paper of ['一年級國語文', '一年級數學']) {
      await choose(page, `${paper} 試卷：選擇檔案`, paper + '試卷.docx'); await waitToast(page, new RegExp(paper + '「試卷」'));
      await choose(page, `${paper} 解答：選擇檔案`, paper + '解答.pdf'); await waitToast(page, new RegExp(paper + '「解答」'));
      await page.check(`input[aria-label="${paper} 命題自我檢核表：已放桌上"]`); await waitToast(page, new RegExp(paper + '「命題自我檢核表」'));
      await page.check(`input[aria-label="${paper} 審題表：已放桌上"]`); await waitToast(page, new RegExp(paper + '「審題表」'));
    }
    await page.check('input[aria-label="二年級國語文 審題表：已放桌上"]'); await waitToast(page, /二年級國語文「審題表」/);
    await page.click('#tab-all');
    await page.waitForFunction(() => document.querySelector('#people .person .st').textContent === '已交齊');
    ps = await people();
    check('交齊的老師顯示「已交齊」，下面不再列項目', ps[0].st === '已交齊' && ps[0].todo.length === 0, ps[0]);
    check('另一位老師少了對方幫忙勾的審題表', ps[1].todo.join('|') === '命題二年級國語文試卷、解答、命題自我檢核表（紙本）', ps[1].todo);
    check('上方顯示全校已收的項目數', await page.textContent('#sAll') === '9 / 32 項', await page.textContent('#sAll'));
    // 一覽表
    const head = await page.$$eval('#matrixHead th', ts => ts.map(t => t.textContent));
    check('一覽表的領域由名單決定', head.join() === '年級,國語文,數學,自然科學,社會,英語文', head);
    const cell = await page.$eval('#matrix tr:first-child td', td => ({ t: td.textContent, full: td.classList.contains('full'), aria: td.querySelector('.pips').getAttribute('aria-label'), on: td.querySelectorAll('.pips i.on').length }));
    check('一覽表：交齊的格子四個小方塊都亮', cell.full && cell.on === 4 && cell.aria === '試卷已收到、解答已收到、命題自我檢核表已收到、審題表已收到', cell);
    check('沒有排評量的領域是「—」', await page.$eval('#matrix tr:first-child td:nth-child(4)', td => td.textContent) === '—');
    check('有「更新」按鈕與更新時間', /更新於 \d{1,2}:\d{2}/.test(await page.textContent('#updAt')) && await page.isEnabled('#refreshBtn'));
    await page.done();

    // 另一位老師登入：看到一樣的進度
    const other = await enterAs('黃建國');
    await other.click('#tab-all');
    const o = await other.$$eval('#people .person', ps => ps.map(p => p.querySelector('header b').textContent + ':' + p.querySelector('.st').textContent));
    check('別的老師登入也看得到誰交齊、誰還有項目', o[0] === '王曉明 老師:已交齊' && o.slice(1).every(x => /尚待繳交$/.test(x)), o);
    // 教務組在試算表改了名單：按「更新」就看到
    S.be.env.type(S.be.book(), '命審題名單', [['四', '國語文', '黃建國', '王曉明', '無']], 10);
    await other.click('#refreshBtn');
    await other.waitForFunction(() => document.querySelectorAll('#matrix tr').length === 6);
    await other.click('#tab-mine');
    check('名單更新後出現新的試卷', (await other.$$eval('#authorGrid .paper h3', hs => hs.map(h => h.textContent.replace(/\s/g, '')))).includes('四年級國語文'));
    // 名單裡拿掉目前選的老師：請他重新選
    S.be.env.type(S.be.book(), '命審題名單', [['五', '自然科學', '張雅婷', '', ''], ['', '', '', '', ''], ['', '', '', '', ''], ['', '', '', '', '']], 7);
    await other.click('#tab-all'); await other.waitForSelector('#whoDlg[open]');
    check('原本選的名字不在名單上時，請老師重新選', !(await other.$$eval('#names button', bs => bs.map(b => b.firstChild.textContent))).includes('黃建國'));
    await other.done();
  });

  await group('把檔案拖到卡片上', async () => {
    S.reset();
    const page = await enterAs('陳小美');
    await drop(page, '五年級英語文', [{ name: '五英期末試卷.docx' }, { name: '五英解答.pdf' }, { name: '五英審題表.pdf' }, { name: '命題自我檢核紀錄表.docx' }, { name: 'listening.mp3' }, { name: '五英試卷_審題後修正.docx' }]);
    check('紙本項目的檔案不上傳，並說明原因', /命題自我檢核表、審題表是紙本.*這 2 個檔案沒有上傳/.test(await waitToast(page, /紙本/)));
    const files = S.be.env.drive.files.map(f => f.name.replace(/_\d{4}-\d{4}/, ''));
    check('依檔名自動歸類', files.join() === '五年級_英語文_試卷_陳小美_v1.docx,五年級_英語文_解答_陳小美_v1.pdf,五年級_英語文_聽力音檔_陳小美_v1.mp3,五年級_英語文_試卷_陳小美_v2.docx', files);
    check('紙本項目沒有被勾起來', !(await page.isChecked('input[aria-label="五年級英語文 審題表：已放桌上"]')) && !(await page.isChecked('input[aria-label="五年級英語文 命題自我檢核表：已放桌上"]')));
    await drop(page, '五年級英語文', [{ name: 'mystery.docx' }]);
    await page.waitForSelector('#pickDlg[open]');
    const choices = await page.$$eval('#pickChoices button', bs => bs.map(b => b.textContent));
    check('猜不出來時請老師選，選項沒有紙本項目', choices.join() === '試卷,解答,聽力音檔（選交）,其他附件（選交）' && await page.textContent('#pickName') === 'mystery.docx', choices);
    await page.click('#pickChoices button:has-text("其他附件")');
    await waitToast(page, /其他附件/);
    check('選了以後上傳到那一項', /mystery\.docx/.test(await rowText(page, 'g5-英語文|extra')));
    await drop(page, '五年級英語文', [{ name: '五英期末試卷（含解答）.pdf' }]);
    await page.waitForSelector('#pickDlg[open]');
    check('「試卷（含解答）」分不出是哪一項：請老師選', await page.textContent('#pickName') === '五英期末試卷（含解答）.pdf');
    await page.click('#pickChoices button:has-text("試卷")');
    await waitToast(page, /「試卷」（第 3 版）/);
    await drop(page, '五年級英語文', [{ name: 'what.pdf' }]);
    await page.waitForSelector('#pickDlg[open]');
    const n = S.be.env.drive.files.length;
    await page.click('#pickSkip');
    await page.waitForSelector('#pickDlg:not([open])', { state: 'attached' });
    check('可以先不上傳', S.be.env.drive.files.length === n);
    await page.done();
  });

  await group('印製備註、重新整理、登出', async () => {
    S.reset();
    const page = await enterAs('陳小美');
    await page.fill('input[aria-label="三年級英語文 印製備註"]', '=1+1 需彩色');
    await page.click('button[aria-label="儲存 三年級英語文 的印製備註"]');
    check('備註存好的提示', /備註已經送給教務組/.test(await waitToast(page, /備註/)));
    check('試算表裡是文字', S.be.sheet('印製備註')[1][4] === '=1+1 需彩色' && S.be.env.parseLog.every(p => p.sheet === '進度總表'));
    await page.check('input[aria-label="三年級英語文 命題自我檢核表：已放桌上"]'); await waitToast(page, /已記下/);
    await page.reload();
    await page.waitForSelector('#authorGrid .paper');
    check('重新整理不用再打密碼，老師與資料都在', /陳小美 老師/.test(await page.textContent('#whoBtn')) && await page.inputValue('input[aria-label="三年級英語文 印製備註"]') === '=1+1 需彩色' && await page.isChecked('input[aria-label="三年級英語文 命題自我檢核表：已放桌上"]'));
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
    check('繳交說明的內容', /命題自我檢核紀錄表、審題表是紙本/.test(rules) && /1\/5（二），也就是評量日的一週前/.test(rules) && /測試國民小學115學年度第1學期第2次學習定期評量（　）領域試卷/.test(rules) && /A3 雙面一張/.test(rules) && /上限 20 MB/.test(rules), rules);
    // 切換老師
    await page.click('#whoBtn'); await page.waitForSelector('#whoDlg[open]');
    await page.click('#names button:has-text("張雅婷")');
    await page.click('#tab-mine');
    check('切換老師後列出他的試卷', (await page.$$eval('#authorGrid .paper h3', hs => hs.map(h => h.textContent.replace(/\s/g, '')))).join() === '五年級自然科學');
    // 登入逾時
    S.be.env.props.TOKEN_SECRET = 'rotated';
    await page.click('input[aria-label="五年級自然科學 命題自我檢核表：已放桌上"]');
    await page.waitForSelector('#login:not([hidden])');
    check('登入逾時回到登入頁並說明', /登入已逾時/.test(await page.textContent('#loginErr')) && !(await page.isVisible('#app')) && await page.evaluate(() => sessionStorage.getItem('tk')) === null);
    await login(page);
    await page.waitForSelector('#authorGrid .paper');
    check('重新登入後還記得選的老師', /張雅婷 老師/.test(await page.textContent('#whoBtn')));
    await page.click('#logoutBtn');
    check('登出後回到登入頁，密碼欄是空的', await page.isVisible('#login') && await page.inputValue('#pw') === '' && await page.evaluate(() => sessionStorage.getItem('tk')) === null);
    await page.reload(); await page.waitForFunction(() => document.getElementById('loginVer').textContent !== '');
    check('登出後重新整理仍在登入頁', await page.isVisible('#login') && !(await page.isVisible('#app')));
    await page.done();
  });

  await group('後端沒有回應或出錯時', async () => {
    S.reset();
    const page = await open();
    for (const [mode, re] of [['html', /伺服器的回應看不懂/], ['500', /伺服器沒有正常回應（500）/], ['down', /連不上伺服器/], ['hang', /等了很久沒有回應/]]) {
      S.apiMode = mode;
      await login(page);
      await page.waitForFunction(src => new RegExp(src).test(document.getElementById('loginErr').textContent), re.source, { timeout: 9000 });
      check(`${mode}：登入頁說明原因，按鈕可以再按`, re.test(await page.textContent('#loginErr')) && await page.isEnabled('#loginBtn') && await page.textContent('#loginBtn') === '登入', await page.textContent('#loginErr'));
      if (mode === 'hang') S.unhang();
    }
    S.apiMode = 'ok';
    await login(page); await page.waitForSelector('#whoDlg[open]');
    await page.click('#names button:has-text("陳小美")');
    S.apiMode = 'down';
    await choose(page, '三年級英語文 試卷：選擇檔案', 'a.docx');
    check('上傳途中斷線：說明沒有成功，按鈕恢復', /上傳沒有成功：連不上伺服器/.test(await waitToast(page, /沒有成功/)) && await page.isEnabled('button[aria-label="三年級英語文 試卷：選擇檔案"]'));
    await page.click('input[aria-label="三年級英語文 審題表：已放桌上"]');
    check('打勾途中斷線：說明沒有存好，勾選回到原狀', /沒有存好/.test(await waitToast(page, /沒有存好/)) && !(await page.isChecked('input[aria-label="三年級英語文 審題表：已放桌上"]')));
    await page.click('#tab-all'); await page.click('#refreshBtn');
    check('更新失敗有說明', /進度沒有更新成功/.test(await waitToast(page, /進度沒有更新成功/)) && await page.isEnabled('#refreshBtn'));
    S.apiMode = 'ok';
    await page.done();

    S.reset();
    const p2 = await open();
    for (let i = 0; i < 30; i++) S.be.login('nope' + i);
    await login(p2);
    await p2.waitForFunction(() => document.getElementById('loginErr').textContent !== '');
    check('密碼錯太多次：說明暫停 10 分鐘', /登入先暫停 10 分鐘/.test(await p2.textContent('#loginErr')));
    await p2.done();
  });

  await group('手機畫面', async () => {
    S.reset();
    const page = await enterAs('陳小美', { viewport: { width: 390, height: 844 } });
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check('我的繳交：不會左右捲動', await over() === 0);
    const small = await page.$$eval('#app button, #app input[type=checkbox]', es => es.filter(e => e.offsetParent && e.type !== 'checkbox').map(e => ({ t: e.textContent.slice(0, 8), h: e.getBoundingClientRect().height })).filter(x => x.h < 32));
    check('按鈕高度至少 32px', small.length === 0, small);
    await page.click('#tab-all');
    check('繳交進度：不會左右捲動（一覽表在自己的框裡捲）', await over() === 0);
    await page.click('#tab-rules');
    check('繳交說明：不會左右捲動', await over() === 0);
    await page.click('#whoBtn');
    check('選老師的視窗不超出畫面', await page.$eval('#whoDlg', d => d.getBoundingClientRect().right <= window.innerWidth && d.getBoundingClientRect().left >= 0));
    await page.done();
  });

  await group('文字語氣', async () => {
    S.reset();
    const page = await enterAs('王曉明');
    let all = await page.evaluate(() => document.body.innerText);
    for (const t of ['all', 'rules']) { await page.click('#tab-' + t); all += await page.evaluate(() => document.body.innerText); }
    await page.click('#logoutBtn'); all += await page.evaluate(() => document.body.innerText);
    const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').replace(/<style>[\s\S]*?<\/style>/, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/;\s+\/\/ .*$/gm, ';');
    const words = ['完成度', '逾期', '請勿', '務必', '必須', '不得', '嚴禁', '排名', '名次', '落後', '最慢', '尚未完成的老師', '催'];
    check('畫面上沒有比較或命令口氣的用語', words.every(w => !all.includes(w)), words.filter(w => all.includes(w)));
    check('網頁原始碼裡的文字也沒有', words.every(w => !src.includes(w)), words.filter(w => src.includes(w)));
    await page.done();
  });

  const axePath = [path.join(__dirname, 'node_modules/axe-core/axe.min.js'), path.join(process.env.NODE_PATH || '', 'axe-core/axe.min.js')].find(p => fs.existsSync(p));
  if (axePath) await group('無障礙（axe-core：WCAG 2.1 AA＋最佳實務）', async () => {
    S.reset();
    const run = async (page, label) => {
      await page.addScriptTag({ path: axePath });
      const r = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } })).violations.map(v => v.id + '：' + v.nodes.length + ' 處 ' + v.nodes[0].html.slice(0, 90)));
      check(label + '：0 項問題', r.length === 0, r);
    };
    const lp = await open(); await run(lp, '登入頁');
    await login(lp, 'wrong'); await lp.waitForFunction(() => document.getElementById('loginErr').textContent !== ''); await run(lp, '登入頁（有錯誤訊息）');
    await login(lp); await lp.waitForSelector('#whoDlg[open]'); await run(lp, '選老師視窗');
    await lp.click('#names button:has-text("陳小美")');
    await choose(lp, '三年級英語文 試卷：選擇檔案', 'a.docx'); await waitToast(lp, /已收到/);
    await lp.check('input[aria-label="三年級英語文 命題自我檢核表：已放桌上"]'); await waitToast(lp, /已記下/);
    await run(lp, '我的繳交');
    await lp.click('#tab-all'); await run(lp, '繳交進度');
    await lp.click('#tab-rules'); await run(lp, '繳交說明');
    await lp.done();
    S.config = 'empty'; const ep = await open(); await run(ep, '登入頁（系統準備中）'); await ep.done(); S.config = 'ok';
    const mp = await enterAs('陳小美', { viewport: { width: 390, height: 844 } }); await run(mp, '手機：我的繳交'); await mp.click('#tab-all'); await run(mp, '手機：繳交進度'); await mp.done();
  });
  else console.log('（沒有安裝 axe-core，略過無障礙檢查：cd tests && npm i axe-core）');

  check('整個過程瀏覽器沒有出現程式錯誤', allErrors.length === 0, allErrors.slice(0, 5));
  check('整個過程後端沒有出現程式錯誤', S.be.errors.length === 0, S.be.errors);
  await browser.close(); await S.close();
  console.log('\n網頁測試：' + pass + ' 項通過' + (fail ? '，' + fail + ' 項沒過：\n  - ' + failed.join('\n  - ') : '，全部通過'));
  process.exit(fail ? 1 : 0);
})().catch(async e => { console.error(e); try { await browser.close(); } catch (x) { } process.exit(1); });
