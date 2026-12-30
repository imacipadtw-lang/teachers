// 後端測試：直接在 Node 執行 apps-script/Code.gs（模擬的 Google 服務），不開瀏覽器。
// 執行：node tests/backend.test.js
// 測試資料全部是假的：姓名、共同密碼、個人密碼都不是真的。
const crypto = require('crypto');
const { makeBackend, PASSWORD, ROSTER, CONFIG, CONFIG_OPEN, b64, pwFor } = require('./harness.js');

let pass = 0, fail = 0;
const failed = [];
function check(name, cond, detail) {
  if (cond) { pass++; return; }
  fail++; failed.push(name);
  console.log('  ✗ ' + name + (detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
function group(name, fn) { console.log('• ' + name); fn(); }
const cfgWith = changes => CONFIG.map(r => (r[0] in changes ? [r[0], changes[r[0]], r[2]] : r.slice()));
const DOCX = b64('這是一份假的試卷內容'), PDF = b64('%PDF-1.4 fake'), MP3 = b64('ID3 fake audio');

// 每個動作只帶登入憑證；extra 用來測試「網頁多送別的欄位」
const up = (be, token, paperId, slot, name, data, extra) => be.post('upload', [token, Object.assign({ paperId, slot, name, b64: data === undefined ? DOCX : data }, extra || {})]);
const mark = (be, token, paperId, slot, done, extra) => be.post('mark', [token, Object.assign({ paperId, slot, done }, extra || {})]);
const note = (be, token, paperId, text, extra) => be.post('note', [token, Object.assign({ paperId, text }, extra || {})]);
const statusOf = (be, token) => be.post('status', [token]);
const acctRow = (be, name) => be.sheet('老師登入').find(r => r[0] === name);
const ready = (opt, config, roster) => { const be = makeBackend(opt).seed(config, roster); be.ctx.setup(); return be; };
const setNames = be => be.login().names.filter(n => n.set).map(n => n.name).join();
const ON3 = '{"paper":{"on":true},"check":{"on":true},"review":{"on":true}}';
const reset = (be, text, button) => { be.env.promptAnswer = { button: button || 'OK', text }; be.ctx.resetTeacherPassword(); return be.env.alerts[be.env.alerts.length - 1]; };

group('模擬環境本身', () => {
  const be = makeBackend();
  const cases = [['', ''], ['abc', 'key'], ['1767225600000', 'a'.repeat(80) + '|test1234'], ['中文訊息', '中文金鑰🔑'], ['x'.repeat(200), 'k']];
  cases.forEach(([m, k]) => {
    const mine = Buffer.from(be.env._hmac(be.env._utf8(m), be.env._utf8(k))).toString('hex');
    const ref = crypto.createHmac('sha256', Buffer.from(k, 'utf8')).update(Buffer.from(m, 'utf8')).digest('hex');
    check('HMAC-SHA256 和 Node 內建的一致（' + m.slice(0, 8) + '）', mine === ref, { mine, ref });
  });
  const f = be.env.globals.Utilities.formatDate;
  check('formatDate 用臺北時區', f(new Date('2027-01-04T16:30:05Z'), 'Asia/Taipei', 'yyyy-MM-dd HH:mm:ss') === '2027-01-05 00:30:05');
  check('formatDate MMdd-HHmm', f(new Date('2027-01-04T01:02:03Z'), 'Asia/Taipei', 'MMdd-HHmm') === '0104-0902');
  // 個人密碼的驗證碼：照 Code.gs 寫的算法，用 Node 內建的 HMAC 另外算一次
  be.seed(); be.ctx.setup();
  const secret = be.env.props.TOKEN_SECRET;
  let h = 'SALT|王曉明|some-pw-2468';
  for (let i = 0; i < 100; i++) h = crypto.createHmac('sha256', Buffer.from(secret, 'utf8')).update(Buffer.from(h, 'utf8')).digest('base64').replace(/\+/g, '-').replace(/\//g, '_');
  check('驗證碼＝HMAC-SHA256 重複 100 次（和 Node 內建的算出來一樣）', be.ctx.hashPw_('王曉明', 'some-pw-2468', 'SALT') === h, [be.ctx.hashPw_('王曉明', 'some-pw-2468', 'SALT'), h]);
});

group('第一次設定（程式綁在試算表上）', () => {
  const be = makeBackend().seed();
  const msg = be.ctx.setup();
  const names = be.book().getSheets().map(s => s.getName());
  check('建立六個分頁', ['設定', '命審題名單', '進度總表', '繳交紀錄', '印製備註', '老師登入'].every(n => names.includes(n)) && names.length === 6, names);
  check('設定完成訊息沒有待補事項', /設定完成，可以部署了/.test(msg) && !/・/.test(msg), msg);
  check('訊息列出 8 份試卷、6 位老師、幾位設定了個人密碼', /8 份試卷、6 位老師（已經設定個人密碼 0 位）/.test(msg), msg);
  check('建立收件資料夾', Object.keys(be.env.drive.folders).length === 1 && be.env.props.FOLDER_ID);
  check('記下試算表與登入憑證金鑰', be.env.props.SHEET_ID === be.book().getId() && (be.env.props.TOKEN_SECRET || '').length > 40);
  check('時區設成臺北', be.book().getSpreadsheetTimeZone() === 'Asia/Taipei');
  const acct = be.sheet('老師登入');
  check('「老師登入」分頁：名單上的 6 位老師，都還沒設定', acct[0].slice(0, 4).join() === '教師,個人密碼,設定時間,系統用（不用修改）' && acct.slice(1).map(r => r.slice(0, 4).join('|')).join() === '王曉明|尚未設定||,李大華|尚未設定||,陳小美|尚未設定||,林志豪|尚未設定||,張雅婷|尚未設定||,黃建國|尚未設定||', acct);
  check('「老師登入」分頁有一段給教務組看的說明', /重設老師的個人密碼/.test(acct[0][5]), acct[0]);
  const secret = be.env.props.TOKEN_SECRET;
  be.as('王曉明');
  const msg2 = be.ctx.setup();
  check('重複執行不會多建資料夾、分頁、老師那一列，也不換金鑰', Object.keys(be.env.drive.folders).length === 1 && be.book().getSheets().length === 6 && be.sheet('老師登入').length === 7 && be.env.props.TOKEN_SECRET === secret);
  check('重複執行不會動到已經設定的個人密碼', /已經設定個人密碼 1 位/.test(msg2) && acctRow(be, '王曉明')[1] === '已設定' && be.enter('王曉明').ok === true, msg2);
  check('設定完成時跳出提示', be.env.toasts.length === 2);
  const sum = be.sheet('進度總表');
  check('進度總表：標題列＋8 份試卷', sum[0][0] === '年級' && sum[0].indexOf('解答') < 0 && sum[0][6] === '命題自我檢核表（紙本）' && sum[0][7] === '審題進度表（紙本）' && sum.slice(1, 9).every(r => /年級$/.test(r[0])), sum[0]);
  check('進度總表：還沒收到的必交項目寫「尚未收到」', sum[1][5] === '尚未收到' && sum[1][7] === '尚未收到' && sum[1][9] === '0 / 3', sum[1]);
  check('進度總表：非英語文沒有聽力音檔（—）', sum[1][8] === '—' && sum[4][8] === '', [sum[1], sum[4]]);
  check('沒有任何一格被試算表自動轉換', be.env.parseLog.length === 0, be.env.parseLog);
});

group('第一次設定（獨立專案，沒有綁試算表）', () => {
  const be = makeBackend({ bound: false });
  const before = be.login();
  check('還沒設定時無法登入，也不會自己建立試算表', before.ok === false && /準備中/.test(before.error) && be.env.created.length === 0, before);
  check('還沒設定時第二步也進不去', be.post('enter', ['L:9999999999999:x', { name: '王曉明', password: 'abcd-9876', create: true }]).expired === true && be.env.created.length === 0);
  const msg = be.ctx.setup();
  check('setup 自動建立試算表', be.env.created.length === 1 && !!be.env.props.SHEET_ID);
  const names = be.book().getSheets().map(s => s.getName());
  check('範本分頁齊全，預設的空白分頁已刪除', names.join() === '設定,命審題名單,進度總表,繳交紀錄,印製備註,老師登入', names);
  check('提醒還沒填名單；範本預設不用共用密碼，所以不提醒密碼', !/登入密碼/.test(msg) && /命審題名單」還沒有資料/.test(msg), msg);
  check('setup 會寫出雲端硬碟剩餘空間', /雲端硬碟剩餘空間：約 10\.0 GB/.test(msg), msg);
  be.env.drive.used = be.env.drive.limit - 200 * 1048576;
  check('空間不到 500 MB 會提醒', /雲端硬碟剩餘空間只有約 200 MB/.test(be.ctx.setup()));
  be.env.drive.limit = 'throw';
  check('查不到容量時不寫這一行，也不會出錯', !/剩餘空間/.test(be.ctx.setup()));
  be.env.drive.limit = 0; be.env.drive.used = 123;
  check('沒有容量上限的帳號不寫這一行', !/剩餘空間/.test(be.ctx.setup()));
  be.env.drive.limit = 16106127360; be.env.drive.used = 5368709120;
  const cfg = be.sheet('設定');
  const last = cfg[cfg.length - 2], lastRow = cfg[cfg.length - 1];
  check('範本最後一列：管理者（留白），說明寫出管理者用自己的個人密碼登入', lastRow[0] === '管理者' && lastRow[1] === '' && /個人密碼/.test(lastRow[2]) && /統計管理/.test(lastRow[2]), lastRow);
  check('範本的密碼欄是空白', cfg[1][0] === '登入密碼' && cfg[1][1] === '', cfg[1]);
  check('範本倒數第二列：登入要共用密碼＝不用，說明寫出老師第一次使用時自己設定個人密碼', last[0] === '登入要共用密碼' && last[1] === '不用' && /第一次使用時自己設定個人密碼/.test(last[2]) && /要＝/.test(last[2]), last);
  const open0 = be.login('');
  check('範本預設不用共用密碼：第一步直接回姓名清單（名單還沒放，所以是空的）', open0.ok === true && open0.open === true && open0.names.length === 0 && !be.env.cache.fails, open0);
  be.env.type(be.book(), '設定', [['登入要共用密碼', '要']], cfg.length);
  const blank = be.login('anything');
  check('改成要共用密碼、密碼還沒填：無法登入', be.login('').ok === false && blank.ok === false);
  check('密碼還沒填：說明系統準備中，不算在輸入錯誤的次數裡', /準備中/.test(blank.error) && !be.env.cache.fails, [blank, be.env.cache]);
  check('要共用密碼卻還沒填：setup 會提醒', /寫了登入要共用密碼，但還沒有填登入密碼/.test(be.ctx.setup()));
  check('範本寫入時沒有任何一格被試算表自動轉換', be.env.parseLog.length === 0, be.env.parseLog);
  be.env.type(be.book(), '設定', [['登入密碼', 'abc-999']], 2);
  be.env.type(be.book(), '命審題名單', ROSTER);
  be.shared = 'abc-999';
  check('填好密碼與名單後就能登入第一步', be.login('abc999').ok === true && be.login().names.length === 6);
  check('老師可以設定個人密碼並進入', statusOf(be, be.as('王曉明')).me === '王曉明');
});

group('登入第一步：全校共用的密碼', () => {
  const be = ready();
  check('密碼錯誤', be.login('wrong').ok === false);
  check('空白密碼', be.login('').ok === false && be.login(null).ok === false && be.login({}).ok === false);
  ['test-1234', 'test1234', 'ＴＥＳＴ－１２３４', '  Test - 1234 ', 'TEST–1234', 'test\u30001234'].forEach(p => check('密碼寫法：' + JSON.stringify(p), be.login(p).ok === true));
  const r = be.login();
  check('只回傳：後端版本、老師姓名、第一步的憑證', Object.keys(r).sort().join() === 'backend,lobby,names,ok' && /^L:\d{13}:[\w-]{43}=$/.test(r.lobby) && /^\d{4}\.\d{2}\.\d{2}/.test(r.backend), r);
  check('姓名清單：6 位，照名單順序', r.names.map(n => n.name).join() === '王曉明,李大華,陳小美,林志豪,張雅婷,黃建國', r.names);
  check('每位只有姓名、設定了沒有、命題與審題各幾份', r.names.every(n => Object.keys(n).sort().join() === 'author,name,reviewer,set' && n.set === false) && JSON.stringify(r.names.map(n => [n.author, n.reviewer])) === '[[2,1],[1,2],[2,1],[1,1],[1,2],[1,1]]', r.names);
  const s = JSON.stringify(r);
  check('回傳內容沒有密碼', !s.includes(PASSWORD) && !s.includes('test1234'));
  check('第一步拿不到命審題對照、評量設定與繳交狀態', !('config' in r) && !('status' in r) && !('token' in r) && !('me' in r) && !/g1-|國語文|papers|測試國民小學|2027/.test(s), s);
  check('第一步的憑證不能讀寫繳交資料', statusOf(be, r.lobby).expired === true && up(be, r.lobby, 'g1-國語文', 'paper', 'a.docx').expired === true && mark(be, r.lobby, 'g1-國語文', 'check', true).expired === true && note(be, r.lobby, 'g1-國語文', 'x').expired === true && be.env.drive.files.length === 0 && be.sheet('繳交紀錄').length === 1);
  const req = { name: '王曉明', password: pwFor('王曉明'), create: true };
  [undefined, null, '', 'abc', 'L:123:abc', 'L:' + r.lobby.split(':')[1], r.lobby + 'x', r.lobby.replace(/^L:\d/, 'L:9'), r.lobby.replace(/^L/, 'T'), {}, [], 12345].forEach(t =>
    check('無效的第一步憑證被拒絕：' + String(JSON.stringify(t)).slice(0, 40), be.post('enter', [t, req]).expired === true));
  check('以上都沒有替任何人設定密碼', setNames(be) === '' && be.sheet('老師登入').length === 7);
  check('沒有引發程式錯誤', be.errors.length === 0, be.errors);
});

group('登入第二步：選姓名、個人密碼', () => {
  const be = ready();
  const lob = be.login().lobby;
  const mine = pwFor('王曉明');
  const a = be.post('enter', [lob, { name: '王曉明', password: mine, create: true }]);
  check('第一次使用：設定個人密碼後直接進入', a.ok === true && a.me === '王曉明' && /^T:\d{13}:[^:]+:[\w-]{43}=$/.test(a.token) && a.config.papers.length === 8 && !!a.status.files, a);
  check('回傳的名單沒有迴避情形欄', a.config.papers.every(p => Object.keys(p).sort().join() === 'author,grade,id,reviewer,subject'));
  const row = acctRow(be, '王曉明');
  check('試算表記下「已設定」、時間與驗證碼', row[1] === '已設定' && /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(row[2]) && /^v1\$[\w-]{8}\$[0-9a-f]{32}\$[\w-]{43}=$/.test(row[3]), row);
  check('整份試算表裡找不到個人密碼本身', !JSON.stringify(be.book().getSheets().map(sh => be.sheet(sh.getName()))).includes(mine));
  check('指令碼屬性與快取裡也沒有個人密碼', !JSON.stringify(be.env.props).includes(mine) && !JSON.stringify(be.env.cache).includes(mine));
  check('回覆裡沒有共同密碼、個人密碼與驗證碼', (s => !s.includes(PASSWORD) && !s.includes('test1234') && !s.includes(mine) && !s.includes('v1$') && !s.includes(row[3].split('$')[3]) && !s.includes(row[3].split('$')[2]))(JSON.stringify(a)));
  check('姓名清單：這位老師變成已設定，其他人還沒', setNames(be) === '王曉明');
  check('之後用個人密碼進入', (r => r.ok === true && r.me === '王曉明' && !!r.token && r.config.papers.length === 8)(be.enter('王曉明', { lobby: lob })));
  const wrong = be.enter('王曉明', { password: 'not-my-pw-13' });
  check('個人密碼不對：進不去，也拿不到任何資料', wrong.ok === false && Object.keys(wrong).sort().join() === 'error,ok' && /個人密碼不正確/.test(wrong.error), wrong);
  check('沒填、或不是文字的個人密碼：進不去', ['', '   ', null, undefined, 123, {}, [], true].every(pw => { be.env.cache = {}; const r = be.post('enter', [lob, { name: '王曉明', password: pw }]); return r.ok === false && !r.token && !r.config; }));
  be.env.cache = {};
  check('大小寫不同就不是同一組', be.enter('王曉明', { password: mine.toUpperCase() }).ok === false);
  check('全形、前後多打空白都認得', be.enter('王曉明', { password: '\u3000ｐｗ－王曉明－２４６８ ' }).ok === true);
  check('姓名前後多了空白也認得', be.enter(' 王曉明 ', { password: mine }).me === '王曉明');

  // 已經設定過的姓名，別人不能再設定一次
  const steal = be.post('enter', [lob, { name: '王曉明', password: 'another-pw-9753', create: true }]);
  check('已經設定過的姓名不能再設定（別人搶不走）', steal.ok === false && steal.taken === true && !steal.token && !steal.config && !steal.status && !steal.me, steal);
  check('原本的個人密碼照常可用，對方想設的那一組沒有生效', be.enter('王曉明').ok === true && be.enter('王曉明', { password: 'another-pw-9753' }).ok === false && acctRow(be, '王曉明')[3] === row[3] && acctRow(be, '王曉明')[2] === row[2]);
  check('回覆附上最新的姓名清單（網頁可以改成請他輸入個人密碼）', steal.names.find(n => n.name === '王曉明').set === true && steal.names.length === 6);
  be.env.cache = {};

  // 還沒設定的姓名
  const un = be.enter('李大華', { password: 'whatever-2468' });
  check('還沒設定的姓名：請他先設定，不發憑證', un.ok === false && un.unset === true && !un.token && !un.config && un.names.find(n => n.name === '李大華').set === false, un);
  check('還沒設定的姓名不會被記成輸入錯誤', !be.env.cache['pf|李大華'], be.env.cache);
  check('create 一定要是 true 才算設定', ['true', 1, 'yes', {}, null].every(v => be.post('enter', [lob, { name: '李大華', password: 'whatever-2468', create: v }]).unset === true) && acctRow(be, '李大華')[1] === '尚未設定');

  ['路人甲', '', '   ', null, undefined, 123, {}, [], ['王曉明'], '王曉明老師', '王 曉明', 'constructor', '__proto__', 'toString', 'n:王曉明'].forEach(n => {
    const r = be.post('enter', [lob, { name: n, password: 'abcd-9876', create: true }]);
    check('名單上沒有的姓名不能設定：' + String(JSON.stringify(n)), r.ok === false && !r.token && !r.config && /名單上沒有/.test(r.error), r);
  });
  check('沒帶參數', [[lob], [lob, null], [lob, 'x'], [lob, 5], [lob, []]].every(args => { const r = be.post('enter', args); return r.ok === false && !r.token; }));
  check('以上都沒有多出任何一列', be.sheet('老師登入').length === 7, be.sheet('老師登入'));

  // 設定個人密碼時的檢查
  const tryPw = pw => be.post('enter', [lob, { name: '李大華', password: pw, create: true }]);
  [['12345', /至少 6 個字/], ['', /至少 6 個字/], ['      ', /至少 6 個字/], ['x1y2z'.repeat(13), /最多 64 個字/],
    ['test-1234', /太接近/], ['TEST1234', /太接近/], ['ＴＥＳＴ－１２３４', /太接近/], ['xxtest1234yy', /太接近/], ['est123', /太接近/], ['t e s t 1 2 3 4', /太接近/],
    ['111111', /容易被猜到/], ['aaaaaaaa', /容易被猜到/], ['121212', /容易被猜到/], ['aabbcc', /容易被猜到/], ['AaAaAa1', /容易被猜到/],
    ['123456', /容易被猜到/], ['abcdefgh', /容易被猜到/], ['987654', /容易被猜到/], ['Password', /容易被猜到/], ['QWERTY123', /容易被猜到/], ['iloveyou', /容易被猜到/], ['1q2w3e4r', /容易被猜到/]
  ].forEach(([pw, why]) => {
    const r = tryPw(pw);
    check('不收的個人密碼：' + JSON.stringify(pw.slice(0, 18)), r.ok === false && r.weak === true && why.test(r.error) && !r.token, r);
  });
  check('被退回的都沒有存起來', acctRow(be, '李大華')[1] === '尚未設定' && acctRow(be, '李大華')[3] === '');
  [['李大華', 'Tu-2468!'], ['陳小美', '我的密碼真的很長喔'], ['林志豪', 'ab12cd'], ['張雅婷', 'ab12'.repeat(16)]].forEach(([n, pw]) => {
    const r = be.post('enter', [lob, { name: n, password: pw, create: true }]);
    check('可以用的個人密碼（' + pw.length + ' 個字）', r.ok === true && r.me === n && be.post('enter', [lob, { name: n, password: pw }]).ok === true, r.error);
  });
  check('沒有引發程式錯誤', be.errors.length === 0, be.errors);
});

group('兩個人同時設定同一個姓名', () => {
  const be = ready();
  const lob = be.login().lobby;
  const real = be.ctx.LockService;
  let fired = 0;
  // 模擬：後到的人在等鎖定的時候，先到的人剛好設定完成
  be.ctx.LockService = {
    getScriptLock: () => ({
      tryLock() { if (!fired++) be.ctx.saveAccount_(be.book(), '王曉明', 2, be.ctx.packPw_('王曉明', 'first-comer-8642')); return true; },
      waitLock() { }, releaseLock() { }
    })
  };
  const second = be.post('enter', [lob, { name: '王曉明', password: 'second-comer-7531', create: true }]);
  be.ctx.LockService = real;
  check('後到的人拿到「已經設定過」，沒有憑證', fired === 1 && second.ok === false && second.taken === true && !second.token && !second.config, second);
  check('先設定的那一組有效，後到的那一組沒有蓋過去', be.enter('王曉明', { password: 'first-comer-8642' }).ok === true && be.enter('王曉明', { password: 'second-comer-7531' }).ok === false);
  const weakTaken = be.enter('王曉明', { password: 'ab12', create: true });
  check('已經設定過的姓名再送「設定」：先回「已經設定過」（不是先挑密碼的毛病），網頁才會改成請他輸入', weakTaken.ok === false && weakTaken.taken === true && !weakTaken.weak && !weakTaken.token && Array.isArray(weakTaken.names), weakTaken);
  be.env.lockBusy = true;
  const busyTaken = be.enter('王曉明', { password: 'third-comer-6420', create: true });
  check('已經設定過的姓名再送「設定」：有人正在繳交時也是直接回「已經設定過」', busyTaken.ok === false && busyTaken.taken === true && !busyTaken.token, busyTaken);
  const busy = be.enter('李大華', { create: true });
  be.env.lockBusy = false;
  check('拿不到鎖定（有人正在繳交）：請稍候，不會設定到一半', busy.ok === false && /稍候/.test(busy.error) && !busy.token && acctRow(be, '李大華')[1] === '尚未設定', busy);
  check('稍後再試就可以', be.enter('李大華', { create: true }).ok === true);
  check('沒有引發程式錯誤', be.errors.length === 0, be.errors);
});

group('登入憑證', () => {
  const be = ready();
  const lob = be.login().lobby;
  const tk = be.as('王曉明'), tk2 = be.as('李大華');
  check('憑證上的姓名就是這次登入的老師', statusOf(be, tk).me === '王曉明' && statusOf(be, tk2).me === '李大華' && tk !== tk2);
  const p = tk.split(':'), q = tk2.split(':');
  [undefined, null, '', 'abc', '123.abc', 'T:1:2:3', 'T:' + p[1] + ':' + p[2], tk + 'x', tk + ':x', tk.replace(/^T:\d/, 'T:9'), tk.replace(/^T/, 'L'), {}, [], 12345, lob].forEach(t =>
    check('無效憑證被拒絕：' + String(JSON.stringify(t)).slice(0, 40), statusOf(be, t).expired === true));
  check('把憑證上的姓名換成別人：無效', statusOf(be, ['T', p[1], q[2], p[3]].join(':')).expired === true);
  check('拿別人的簽章配自己的姓名：無效', statusOf(be, ['T', q[1], p[2], q[3]].join(':')).expired === true);
  check('姓名不是正確的編碼：無效，也不會出錯', statusOf(be, ['T', p[1], '%E0%A4%A', p[3]].join(':')).expired === true && be.errors.length === 0, be.errors);
  check('老師的憑證不能拿來當第一步的憑證', be.post('enter', [tk, { name: '李大華', password: pwFor('李大華') }]).expired === true);
  const hash = acctRow(be, '王曉明')[3];
  const cfg = { password: PASSWORD, hours: 12 };
  check('（對照）照同樣方法做出來、還沒過期的憑證有效', statusOf(be, be.ctx.makeToken_(cfg, '王曉明', hash)).ok === true);
  check('過期的憑證被拒絕', statusOf(be, be.ctx.makeToken_({ password: PASSWORD, hours: -1 }, '王曉明', hash)).expired === true);
  check('憑證簽的是「這位老師現在的個人密碼」：驗證碼不同就無效', statusOf(be, be.ctx.makeToken_(cfg, '王曉明', acctRow(be, '李大華')[3])).expired === true && statusOf(be, be.ctx.makeToken_(cfg, '王曉明', '')).expired === true);
  check('還沒設定個人密碼的老師，憑證做得再像也無效', statusOf(be, be.ctx.makeToken_(cfg, '陳小美', '')).expired === true);
  const lobbyAt = ms => { const exp = String(Date.now() + ms); return 'L:' + exp + ':' + be.ctx.sign_('L|' + exp, cfg); };
  const req = { name: '陳小美', password: pwFor('陳小美'), create: true };
  check('過期的第一步憑證被拒絕', be.post('enter', [lobbyAt(-1000), req]).expired === true && acctRow(be, '陳小美')[1] === '尚未設定');
  check('（對照）還沒過期的第一步憑證有效', be.post('enter', [lobbyAt(60000), req]).ok === true);
  check('第一步的憑證有效 30 分鐘', Math.abs(Number(lob.split(':')[1]) - Date.now() - 30 * 60000) < 5000);
  check('老師的憑證有效時間照設定（12 小時）', Math.abs(Number(p[1]) - Date.now() - 12 * 3600000) < 5000);

  be.env.type(be.book(), '設定', [['登入密碼', 'new-pass-777']], 2);
  check('教務組改了共同密碼：老師的憑證與第一步的憑證都失效', statusOf(be, tk).expired === true && statusOf(be, tk2).expired === true && be.post('enter', [lob, { name: '王曉明', password: pwFor('王曉明') }]).expired === true);
  be.shared = 'new-pass-777';
  check('新的共同密碼可以登入、舊的不行', be.login().ok === true && be.login(PASSWORD).ok === false);
  check('個人密碼保留，不用重新設定', setNames(be) === '王曉明,李大華,陳小美' && be.enter('王曉明').ok === true && be.enter('李大華').me === '李大華');
  check('沒有引發程式錯誤', be.errors.length === 0, be.errors);
});

group('共同密碼錯太多次', () => {
  const be = ready();
  for (let i = 0; i < 30; i++) be.login('wrong' + i);
  const locked = be.login();
  check('第 31 次起暫停登入（即使密碼正確）', locked.ok === false && locked.locked === true && !locked.lobby && !locked.names, locked);
  const good = ready(); const tk = good.as('王曉明'); const lob = good.login().lobby;
  for (let i = 0; i < 30; i++) good.login('x');
  check('已登入的老師不受影響', statusOf(good, tk).ok === true);
  check('已經通過第一步的老師可以繼續第二步', good.post('enter', [lob, { name: '王曉明', password: pwFor('王曉明') }]).ok === true);
  be.env.advance(601 * 1000);
  check('10 分鐘後恢復', be.login().ok === true);

  // 錯誤次數一筆一筆累計（排隊）：同時送來很多組錯的密碼也不會少算
  const queue = () => {
    const q = ready();
    const real = q.ctx.LockService;
    return {
      q,
      cnt: () => Number((q.env.cache.fails || {}).v || 0),
      put: v => q.ctx.CacheService.getScriptCache().put('fails', String(v), 600),
      fake(hook, ok) { const n = { got: 0, back: 0 }; q.ctx.LockService = { getScriptLock: () => ({ tryLock() { n.got++; if (hook) hook(); return ok !== false; }, waitLock() { }, releaseLock() { n.back++; } }) }; return n; },
      unfake() { q.ctx.LockService = real; }
    };
  };
  const a = queue();
  for (let i = 0; i < 3; i++) a.q.login('bad' + i);
  check('錯 3 次：記 3 次', a.cnt() === 3, a.cnt());
  let n = a.fake();
  check('密碼正確：不用排隊（不拿鎖定），也不會把次數歸零', a.q.login().ok === true && n.got === 0 && a.cnt() === 3, [n, a.cnt()]);
  const one = a.q.login('bad-x');
  check('密碼錯：排隊記一次，鎖定有借有還', one.ok === false && !one.locked && /密碼不正確/.test(one.error) && a.cnt() === 4 && n.got === 1 && n.back === 1, [one, n, a.cnt()]);
  n = a.fake(() => a.put(29));                                                          // 排隊的時候，別的請求已經把次數記到 29
  const next = a.q.login('bad-y');
  check('排隊時別的請求也記了：接著算（29 → 30），不會蓋回比較小的數字', next.ok === false && !next.locked && a.cnt() === 30 && n.got === 1 && n.back === 1, [next, a.cnt(), n]);
  n = a.fake();
  const full = [a.q.login('bad-z'), a.q.login()];
  check('已經暫停：直接回覆暫停，不去拿鎖定，次數也不再增加', full.every(r => r.locked === true && !r.lobby) && n.got === 0 && a.cnt() === 30, [full, n, a.cnt()]);
  a.unfake();

  const b = queue();
  for (let i = 0; i < 3; i++) b.q.login('bad' + i);
  n = b.fake(() => b.put(30));                                                          // 輪到的時候，次數剛好被別的請求用完
  const late = b.q.login('bad-late');
  check('輪到的時候次數已經用完：回覆暫停，次數停在 30（暫停時間不會被拉長）', late.ok === false && late.locked === true && /暫停 10 分鐘/.test(late.error) && b.cnt() === 30 && n.got === 1 && n.back === 1, [late, b.cnt(), n]);
  b.unfake();

  const c = queue();
  n = c.fake(null, false);                                                              // 拿不到鎖定（有人正在上傳大檔案）
  const noLock = [c.q.login('bad-1'), c.q.login('bad-2')];
  check('拿不到鎖定：照樣說密碼不正確、照樣記次數，不會因此放行', noLock.every(r => r.ok === false && !r.locked && !r.lobby && /密碼不正確/.test(r.error)) && c.cnt() === 2 && n.got === 2 && n.back === 0, [noLock, c.cnt(), n]);
  c.unfake();
  check('以上都沒有引發程式錯誤', [a, b, c].every(x => x.q.errors.length === 0) && be.errors.length === 0 && good.errors.length === 0);
});

group('教務組按「第一次設定／檢查設定」可以解除暫停', () => {
  const be = ready();
  const tk = be.as('王曉明'); be.as('李大華');
  for (let i = 0; i < 5; i++) be.enter('王曉明', { password: 'guess-' + i + '-xyz' });
  for (let i = 0; i < 5; i++) be.enter('李大華', { password: 'guess-' + i + '-xyz' });
  check('（解除前）兩個姓名都暫停', be.enter('王曉明').locked === true && be.enter('李大華').locked === true);
  for (let i = 0; i < 30; i++) be.login('wrong' + i);
  check('（解除前）第一步也暫停', be.login().locked === true);
  const rows = JSON.stringify(be.sheet('老師登入'));
  be.ctx.setup();
  check('執行後：第一步恢復', be.login().ok === true);
  check('執行後：每個姓名都恢復，個人密碼還是原來那一組', be.enter('王曉明').ok === true && be.enter('李大華').ok === true && be.enter('王曉明', { password: 'guess-0-xyz' }).ok === false);
  check('「老師登入」分頁原封不動，已登入的裝置不受影響', JSON.stringify(be.sheet('老師登入')) === rows && statusOf(be, tk).ok === true && setNames(be) === '王曉明,李大華');
  check('這個動作不在網頁可以呼叫的範圍內', be.post('setup', []).error === '不支援的操作。' && be.post('clearPauses_', []).error === '不支援的操作。');
  check('沒有引發程式錯誤', be.errors.length === 0, be.errors);
});

group('個人密碼錯太多次', () => {
  const be = ready();
  const tk = be.as('王曉明'); be.as('李大華');
  const guess = i => be.enter('王曉明', { password: 'guess-' + i + '-xyz' });
  const first4 = [0, 1, 2, 3].map(guess);
  check('前 4 次：說明密碼不正確', first4.every(r => r.ok === false && !r.locked && /個人密碼不正確/.test(r.error)));
  check('錯 4 次後輸入正確的：可以進入', be.enter('王曉明').ok === true);
  check('成功之後次數重新計算', [0, 1, 2, 3].map(guess).every(r => !r.locked) && be.enter('王曉明').ok === true);
  for (let i = 0; i < 5; i++) guess(i);
  const locked = be.enter('王曉明');
  check('同一個姓名連續錯 5 次：先暫停（即使密碼正確）', locked.ok === false && locked.locked === true && !locked.token && !locked.config && /暫停 10 分鐘/.test(locked.error), locked);
  check('暫停期間再猜也不會延長', guess(9).locked === true && guess(9).locked === true);
  check('其他老師不受影響', be.enter('李大華').ok === true);
  check('還沒設定的老師不受影響', be.enter('陳小美', { create: true }).ok === true);
  check('這位老師已經登入的裝置不受影響', statusOf(be, tk).ok === true && up(be, tk, 'g1-國語文', 'paper', 'a.docx').ok === true);
  check('共同密碼的登入不受影響', be.login().ok === true);
  be.env.advance(599 * 1000);
  check('還沒滿 10 分鐘：仍然暫停', be.enter('王曉明').locked === true);
  be.env.advance(2 * 1000);
  check('10 分鐘後恢復', be.enter('王曉明').ok === true);
  check('沒有引發程式錯誤', be.errors.length === 0, be.errors);
});

group('個人密碼一次只核對一組（排隊）', () => {
  const be = ready();
  const tk = be.as('王曉明'); be.as('李大華');
  const key = be.ctx.nameKey_('王曉明');
  const fails = () => Number((be.env.cache[key] || {}).v || 0);
  const real = be.ctx.LockService;
  // 會計數的鎖定：每拿到一次都要還一次
  const counting = hook => {
    const n = { got: 0, back: 0 };
    be.ctx.LockService = { getScriptLock: () => ({ tryLock() { n.got++; if (hook) hook(); return true; }, waitLock() { }, releaseLock() { n.back++; } }) };
    return n;
  };
  let n = counting();
  const wrong = be.enter('王曉明', { password: 'guess-a-xyz' });
  const right = be.enter('王曉明');
  check('核對密碼時會先拿鎖定，核對完（對或錯）都會還回去', wrong.ok === false && right.ok === true && n.got === 2 && n.back === 2, n);
  be.ctx.LockService = real;

  // 拿不到鎖定：請稍候；這一次沒有核對，所以不算錯，也不會放行
  be.env.lockBusy = true;
  const busyWrong = be.enter('王曉明', { password: 'guess-b-xyz' });
  const busyRight = be.enter('王曉明');
  be.env.lockBusy = false;
  check('拿不到鎖定（同時有人在繳交）：請稍候，不給憑證', [busyWrong, busyRight].every(r => r.ok === false && /稍候/.test(r.error) && !r.locked && !r.token && !r.config), [busyWrong, busyRight]);
  check('沒有核對到的那幾次不算錯誤次數', fails() === 0, fails());
  check('稍後再試就可以', be.enter('王曉明').ok === true);

  // 等鎖定的時候，別的請求剛好把次數用完：輪到的時候要重新看一次次數
  for (let i = 0; i < 4; i++) be.enter('王曉明', { password: 'guess-' + i + '-xyz' });
  check('已經錯 4 次', fails() === 4, fails());
  n = counting(() => be.ctx.CacheService.getScriptCache().put(key, '5', 600));       // 另一組同時送來的猜測先被核對，剛好是第 5 次
  const late = be.enter('王曉明');
  be.ctx.LockService = real;
  check('輪到的時候次數已經用完：即使密碼正確也先暫停（同時送很多組也不會多猜到）', late.ok === false && late.locked === true && !late.token && !late.config && /先暫停 10 分鐘/.test(late.error), late);
  check('這種情況鎖定一樣會還回去', n.got === 1 && n.back === 1, n);

  // 已經暫停的姓名：直接回覆，不用排隊（也不佔用鎖定）
  n = counting();
  const paused = be.enter('王曉明');
  check('已經暫停：直接回覆暫停，不去拿鎖定', paused.locked === true && n.got === 0, [paused, n]);
  be.ctx.LockService = real;
  be.env.lockBusy = true;
  const pausedBusy = be.enter('王曉明', { password: 'guess-z-xyz' });
  be.env.lockBusy = false;
  check('已經暫停、又剛好拿不到鎖定：回覆的是暫停（不是請稍候）', pausedBusy.locked === true && /先暫停 10 分鐘/.test(pausedBusy.error), pausedBusy);
  check('其他老師、已經登入的裝置都不受影響', be.enter('李大華').ok === true && statusOf(be, tk).ok === true);

  // 一口氣送很多組：一組一組核對，最多核對 5 組
  const be2 = ready(); be2.as('陳小美');
  let checked = 0;
  const realCheck = be2.ctx.checkPw_;
  be2.ctx.checkPw_ = function () { checked++; return realCheck.apply(this, arguments); };
  const lob = be2.login().lobby;
  const many = [];
  for (let i = 0; i < 40; i++) many.push(be2.post('enter', [lob, { name: '陳小美', password: 'burst-' + i + '-xyz' }]));
  be2.ctx.checkPw_ = realCheck;
  check('連續送 40 組：只有前 5 組真的被核對，其餘直接回覆暫停', checked === 5 && many.slice(0, 5).every(r => !r.locked && /個人密碼不正確/.test(r.error)) && many.slice(5).every(r => r.locked === true), { checked, kinds: many.map(r => r.locked ? 'L' : 'x').join('') });
  check('沒有引發程式錯誤', be.errors.length === 0 && be2.errors.length === 0, be.errors.concat(be2.errors));
});

group('教務組重設老師的個人密碼', () => {
  const be = ready();
  const tk = be.as('王曉明'), other = be.as('李大華');
  up(be, tk, 'g1-國語文', 'paper', 'a.docx');
  reset(be, '王曉明', 'CANCEL');
  check('按取消：什麼都不變', statusOf(be, tk).ok === true && be.env.alerts.length === 0 && be.env.prompts.length === 1 && /和「命審題名單」分頁上的寫法一樣/.test(be.env.prompts[0].msg));
  reset(be, '   ');
  check('沒輸入姓名：什麼都不變', statusOf(be, tk).ok === true && be.env.alerts.length === 0);
  const nf = reset(be, '路人甲');
  check('找不到這位老師', be.env.alerts.length === 1 && nf.title === '找不到這位老師' && /路人甲/.test(nf.msg) && statusOf(be, tk).ok === true, nf);
  const un = reset(be, '陳小美');
  check('還沒設定的老師：不需要重設', be.env.alerts.length === 2 && un.title === '不需要重設' && /陳小美/.test(un.msg), un);
  for (let i = 0; i < 5; i++) be.enter('王曉明', { password: 'wrong-guess-' + i });
  check('（重設前）這個姓名因為錯太多次而暫停', be.enter('王曉明').locked === true);
  const done = reset(be, ' 王曉明 老師 ');
  check('重設（姓名後面多打「老師」也認得）', be.env.alerts.length === 3 && done.title === '已重設' && /「王曉明」老師下次登入時/.test(done.msg), done);
  check('試算表：改回「尚未設定」，時間與驗證碼清掉', (r => r[1] === '尚未設定' && r[2] === '' && r[3] === '')(acctRow(be, '王曉明')), acctRow(be, '王曉明'));
  check('用舊密碼登入中的裝置被登出', statusOf(be, tk).expired === true && up(be, tk, 'g1-國語文', 'paper', 'b.docx').expired === true);
  check('其他老師不受影響', statusOf(be, other).ok === true && setNames(be) === '李大華');
  const old = be.enter('王曉明');
  check('舊密碼不能再用：請他重新設定', old.ok === false && old.unset === true && !old.locked, old);
  const fresh = be.enter('王曉明', { create: true, password: 'brand-new-8642' });
  check('老師重新設定一組新的就能進入', fresh.ok === true && fresh.me === '王曉明');
  check('舊的憑證仍然無效，新的可以用', statusOf(be, tk).expired === true && statusOf(be, fresh.token).ok === true);
  check('已經繳交的檔案與紀錄都還在', fresh.status.files['g1-國語文'].paper.name === 'a.docx' && be.env.drive.files.length === 1);
  check('重設也解除了暫停：新密碼馬上可以用，舊密碼不行', be.enter('王曉明', { password: 'brand-new-8642' }).ok === true && (r => r.ok === false && !r.locked)(be.enter('王曉明')));
  check('再重設一次（這次用新密碼登入的裝置也被登出）', reset(be, '王曉明').title === '已重設' && statusOf(be, fresh.token).expired === true);

  // 名單上有、但「老師登入」分頁還沒有這一列（名單剛改、還沒執行 setup）
  be.env.type(be.book(), '命審題名單', [['六', '國語文', '新來的老師', '王曉明', '無']], 10);
  const fresh2 = reset(be, '新來的老師');
  check('名單上剛新增的老師：不需要重設', fresh2.title === '不需要重設' && /新來的老師/.test(fresh2.msg), fresh2);
  be.env.lockBusy = true;
  let threw = false;
  try { reset(be, '李大華'); } catch (err) { threw = true; }
  be.env.lockBusy = false;
  check('拿不到鎖定時不會重設到一半', threw === true && statusOf(be, other).ok === true && acctRow(be, '李大華')[1] === '已設定');
  check('沒有引發程式錯誤', be.errors.length === 0, be.errors);
});

group('金鑰換了（例如整份試算表被複製到另一個專案）', () => {
  const be = ready();
  const tk = be.as('王曉明'); be.as('李大華');
  const before = acctRow(be, '王曉明')[3];
  be.env.props.TOKEN_SECRET = 'another-project-secret-' + 'z'.repeat(40);
  check('舊的憑證失效', statusOf(be, tk).expired === true);
  check('舊的驗證碼不認：兩位都當成還沒設定', setNames(be) === '');
  check('舊的個人密碼不能直接用', be.enter('王曉明').unset === true);
  check('可以重新設定', be.enter('王曉明', { create: true }).ok === true && acctRow(be, '王曉明')[3] !== before && acctRow(be, '王曉明')[3].split('$')[1] !== before.split('$')[1]);
  const msg = be.ctx.setup();
  check('setup 把「個人密碼」那一欄整理成實際狀態', /已經設定個人密碼 1 位/.test(msg) && acctRow(be, '王曉明')[1] === '已設定' && (r => r[1] === '尚未設定' && r[2] === '' && r[3] === '')(acctRow(be, '李大華')), [msg, be.sheet('老師登入')]);
  check('沒有引發程式錯誤', be.errors.length === 0, be.errors);
});

group('「老師登入」分頁的各種狀況', () => {
  const be = ready();
  const tk = be.as('王曉明'), li = be.as('李大華');
  const allText = () => be.sheet('老師登入').every(r => r.every(c => typeof c === 'string'));
  check('每一格都是文字，沒有被試算表自動轉換', allText() && be.env.parseLog.filter(x => x.sheet === '老師登入').length === 0, be.env.parseLog);
  // 同一個姓名出現兩列：只認第一列
  be.env.type(be.book(), '老師登入', [['王曉明', '已設定', '2027-01-01 00:00:00', be.ctx.packPw_('王曉明', 'second-row-pw-97')]], 8);
  check('同一個姓名有兩列：只認第一列', be.enter('王曉明').ok === true && be.enter('王曉明', { password: 'second-row-pw-97' }).ok === false && statusOf(be, tk).ok === true);
  // 把別人的驗證碼貼到另一位老師那一列（第 4 列＝陳小美）
  be.env.type(be.book(), '老師登入', [[acctRow(be, '李大華')[3]]], 4, 4);
  check('把別人的驗證碼貼到另一列：那位老師的密碼開不了這個姓名', be.login().names.find(n => n.name === '陳小美').set === true && be.enter('陳小美', { password: pwFor('李大華') }).ok === false);
  // 驗證碼被改壞（第 3 列＝李大華）
  be.env.type(be.book(), '老師登入', [['亂打的內容']], 3, 4);
  check('驗證碼被改壞：當成還沒設定，他的舊憑證失效，別人不受影響', be.login().names.find(n => n.name === '李大華').set === false && statusOf(be, li).expired === true && statusOf(be, tk).ok === true);
  check('他可以重新設定', be.enter('李大華', { create: true }).ok === true);
  // 只改顯示用的那一欄
  be.env.type(be.book(), '老師登入', [['尚未設定']], 2, 2);
  check('只改「個人密碼」那一欄的字不影響登入', be.enter('王曉明').ok === true && be.login().names[0].set === true);
  const msg = be.ctx.setup();
  check('setup 把顯示改回實際狀態，重複的那一列改成尚未設定，不刪任何一列', acctRow(be, '王曉明')[1] === '已設定' && acctRow(be, '陳小美')[1] === '已設定' && be.sheet('老師登入')[7].slice(0, 4).join('|') === '王曉明|尚未設定||' && be.sheet('老師登入').length === 8 && /已經設定個人密碼 3 位/.test(msg), [msg, be.sheet('老師登入')]);
  check('setup 之後原本的個人密碼照常可用', be.enter('王曉明').ok === true && be.enter('李大華').ok === true && statusOf(be, tk).ok === true);
  check('教務組重設被貼錯驗證碼的那位老師', reset(be, '陳小美').title === '已重設' && be.enter('陳小美', { create: true }).ok === true);
  // 名單新增老師、還沒重新執行 setup
  be.env.type(be.book(), '命審題名單', [['六', '國語文', '新來的老師', '王曉明', '無']], 10);
  check('名單上新增的老師：不用先執行 setup 也能設定個人密碼', be.login().names.some(n => n.name === '新來的老師' && !n.set && n.author === 1) && be.enter('新來的老師', { create: true }).me === '新來的老師' && acctRow(be, '新來的老師')[1] === '已設定');
  // 有人正在繳交時執行 setup
  be.env.type(be.book(), '命審題名單', [['六', '社會', '第二位新老師', '王曉明', '無']], 11);
  be.env.lockBusy = true;
  const busyMsg = be.ctx.setup();
  be.env.lockBusy = false;
  check('有人正在繳交時執行 setup：先不整理這個分頁，人數照樣算得出來', /10 份試卷、8 位老師（已經設定個人密碼 4 位）/.test(busyMsg) && !acctRow(be, '第二位新老師'), busyMsg);
  be.ctx.setup();
  check('之後再執行 setup：補上新老師那一列', acctRow(be, '第二位新老師')[1] === '尚未設定');
  check('到這裡仍然每一格都是文字', allText() && be.env.parseLog.filter(x => x.sheet === '老師登入').length === 0, be.env.parseLog.filter(x => x.sheet === '老師登入'));
  // 分頁的欄被刪到剩兩欄（試算表會把那幾欄的內容一起刪掉）
  const sh = be.book().getSheetByName('老師登入');
  Object.keys(sh.cells).forEach(k => { if (+k.split(',')[1] > 2) delete sh.cells[k]; });
  sh.maxCols = 2;
  check('欄被刪到剩兩欄：都當成還沒設定，不會出錯', setNames(be) === '' && statusOf(be, tk).expired === true && be.errors.length === 0, be.errors);
  check('老師重新設定時自己把欄補回來', be.enter('王曉明', { create: true }).ok === true && sh.getMaxColumns() >= 4 && acctRow(be, '王曉明')[1] === '已設定' && setNames(be) === '王曉明');
  // 整個分頁被刪掉
  be.book().deleteSheet(sh);
  check('分頁被刪掉：都當成還沒設定，不會出錯', setNames(be) === '' && be.errors.length === 0, be.errors);
  check('老師重新設定時自動重建分頁', be.enter('李大華', { create: true }).ok === true && be.sheet('老師登入')[0][0] === '教師' && acctRow(be, '李大華')[1] === '已設定');
  check('setup 把其他老師補回分頁', /已經設定個人密碼 1 位/.test(be.ctx.setup()) && be.sheet('老師登入').length === 9);
  check('沒有引發程式錯誤', be.errors.length === 0, be.errors);
});

group('只開放六個動作', () => {
  const be = ready();
  ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'valueOf', 'setup', 'startNewExam', 'showFolder', 'resetTeacherPassword', 'apiLogin_', 'apiEnter_', 'secret_', 'saveAccount_', 'syncAccounts_', 'packPw_', '', 'LOGIN', 'enter ', 'reset'].forEach(fn => {
    const r = be.post(fn, []);
    check('拒絕：' + JSON.stringify(fn), r.ok === false && r.error === '不支援的操作。', r);
  });
  check('後端開放的動作就是這九個，沒有別的', Object.keys(be.ctx.API).sort().join() === 'admin,adminEnter,enter,login,mark,note,print,status,upload', Object.keys(be.ctx.API));
  check('不是 JSON', be.raw('not json').error === '請求格式不正確。');
  check('JSON 但不是物件', be.raw('"x"').ok === false && be.raw('null').ok === false && be.raw('[]').ok === false);
  check('fn 不是字串', be.raw('{"fn":123}').ok === false && be.raw('{"fn":{"a":1}}').ok === false);
  check('args 不是陣列時當成沒有參數', be.raw('{"fn":"status","args":"x"}').expired === true && be.raw('{"fn":"enter","args":{"0":"x"}}').expired === true && be.raw('{"fn":"login"}').ok === false);
  check('沒有 postData', JSON.parse(be.ctx.doPost({}).getContent()).ok === false && JSON.parse(be.ctx.doPost().getContent()).ok === false);
  const get = be.ctx.doGet().getContent();
  check('doGet 只回一句說明', /後端運作中/.test(get) && !/王曉明|test/.test(get), get);
  check('以上都沒有引發程式錯誤', be.errors.length === 0, be.errors);
});

group('不用共用密碼（115.12.27 起的預設）：老師第一次登入時自己設定個人密碼', () => {
  const be = ready({}, CONFIG_OPEN);
  const first = be.login('');
  check('第一步不用密碼：直接回姓名清單與第一步的憑證', first.ok === true && first.open === true && /^L:\d{13}:[\w-]{43}=$/.test(first.lobby) && first.names.length === 6, first);
  check('第一步只回傳：後端版本、姓名清單、憑證、不用共用密碼', Object.keys(first).sort().join() === 'backend,lobby,names,ok,open', Object.keys(first));
  check('姓名清單是公開的：只有姓名與設定了沒有，不附命題、審題各幾份', first.names.every(n => Object.keys(n).sort().join() === 'name,set' && n.set === false), first.names[0]);
  check('第一步沒有命審題對照、繳交狀態與登入憑證', !/"config"|"status"|"papers"|"token"|"files"|"notes"|"author"|"reviewer"/.test(JSON.stringify(first)));
  check('隨便打什麼、沒有打、打成別的型別，第一步都一樣通過', [undefined, null, 'whatever', 123, {}, []].every(v => be.post('login', [v]).ok === true) && be.post('login', []).ok === true);
  check('不算在輸入錯誤的次數裡', !be.env.cache.fails, be.env.cache);
  check('第一步的憑證不能拿來讀繳交資料', statusOf(be, first.lobby).expired === true);

  const mine = 'my-own-97531';
  const made = be.post('enter', [first.lobby, { name: '王曉明', password: mine, create: true }]);
  check('第一次：點選姓名、自己設定個人密碼，設好就進入', made.ok === true && made.me === '王曉明' && /^T:/.test(made.token) && made.config.shared === false, made.error || Object.keys(made));
  check('「老師登入」分頁記下已設定與時間，看不到密碼', acctRow(be, '王曉明')[1] === '已設定' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(acctRow(be, '王曉明')[2]) && JSON.stringify(be.sheet('老師登入')).indexOf(mine) < 0, acctRow(be, '王曉明'));
  check('登入後拿得到自己的資料', statusOf(be, made.token).me === '王曉明');
  const again = be.login('');
  check('再開一次：這個姓名標示已設定，其他人還沒', again.names.filter(n => n.set).map(n => n.name).join() === '王曉明');
  check('之後登入：用自己設定的那一組', be.post('enter', [again.lobby, { name: '王曉明', password: mine }]).me === '王曉明');
  check('別人不能再替這個姓名設定一組新的', be.post('enter', [again.lobby, { name: '王曉明', password: 'other-86420', create: true }]).taken === true);
  check('個人密碼不對：進不去', /個人密碼不正確/.test(be.post('enter', [again.lobby, { name: '王曉明', password: 'wrong-11111' }]).error));
  for (let i = 0; i < 4; i++) be.post('enter', [again.lobby, { name: '王曉明', password: 'wrong-' + i }]);
  check('同一個姓名錯五次：這個姓名先暫停，正確的密碼也要等', be.post('enter', [again.lobby, { name: '王曉明', password: mine }]).locked === true);
  check('其他老師不受影響', be.post('enter', [again.lobby, { name: '李大華', password: 'li-own-24680', create: true }]).me === '李大華');
  check('還沒設定的姓名不能直接進入', be.post('enter', [again.lobby, { name: '陳小美', password: 'anything-1' }]).unset === true);
  check('設定時一樣要 6 個字以上、不能太好猜', /至少 6 個字/.test(be.post('enter', [again.lobby, { name: '陳小美', password: 'ab12', create: true }]).error) && /容易被猜到/.test(be.post('enter', [again.lobby, { name: '陳小美', password: '123456', create: true }]).error));
  check('名單上沒有的姓名不能設定', /名單上沒有這個姓名/.test(be.post('enter', [again.lobby, { name: '路人甲', password: 'abcd-97531', create: true }]).error));
  check('沒有第一步的憑證、亂拼的憑證都不能設定', be.post('enter', ['', { name: '陳小美', password: 'abcd-97531', create: true }]).expired === true && be.post('enter', ['L:9999999999999:x', { name: '陳小美', password: 'abcd-97531', create: true }]).expired === true);
  check('教務組重設以後，老師再設定一組新的', /再設定一組個人密碼/.test(reset(be, '李大華').msg) && be.post('enter', [be.login('').lobby, { name: '李大華', password: 'li-new-13579', create: true }]).me === '李大華', be.env.alerts);

  // 試算表裡留著以前的共用密碼、但寫「不用」：個人密碼不會被拿去和它比
  const left = ready({}, cfgWith({ '登入要共用密碼': '不用' }));
  check('寫「不用」：就算「登入密碼」那一列有字，第一步也不用密碼', left.login('').open === true && left.login('wrong').ok === true && !left.env.cache.fails);
  check('寫「不用」：個人密碼不會被說和共用密碼太接近', left.post('enter', [left.login('').lobby, { name: '王曉明', password: 'xxtest1234yy', create: true }]).me === '王曉明');
  left.env.cache.fails = { v: '30', exp: Date.now() + 600000 };
  check('共用密碼那邊的暫停不影響', left.login('').ok === true);

  // 教務組隨時可以改回「要」
  ['要', ' 要 ', '需要', '是', 'Ｙ', 'yes', 'TRUE', '1'].forEach(v => {
    const b = ready({}, cfgWith({ '登入要共用密碼': v }));
    const probe = b.login('');
    check('「登入要共用密碼」寫 ' + JSON.stringify(v) + '：第一步要共用密碼', probe.ok === false && probe.needPw === true && !('names' in probe) && b.login().ok === true && !('open' in b.login()), probe);
  });
  ['不用', '', '否', 'no', '不要', '0', '關'].forEach(v => {
    const b = ready({}, cfgWith({ '登入要共用密碼': v }));
    check('「登入要共用密碼」寫 ' + JSON.stringify(v) + '：第一步不用密碼', b.login('').open === true);
  });
  const sw = ready({}, cfgWith({ '登入要共用密碼': '不用' }));
  const tk = sw.post('enter', [sw.login('').lobby, { name: '王曉明', password: mine, create: true }]).token;
  sw.env.type(sw.book(), '設定', [['登入要共用密碼', '要']], CONFIG.length);
  const asked = sw.login('');
  check('改成「要」立刻生效：沒有輸入只會被告知要共用密碼，拿不到姓名，也不算錯誤次數', asked.needPw === true && !asked.names && !asked.lobby && !sw.env.cache.fails, asked);
  check('改成「要」以後：共用密碼錯了照樣累計', sw.login('wrong').ok === false && sw.env.cache.fails.v === '1', sw.env.cache);
  check('改成「要」以後：已經設定的個人密碼照舊可以用', sw.post('enter', [sw.login().lobby, { name: '王曉明', password: mine }]).me === '王曉明' && statusOf(sw, tk).config.shared === true);

  // 舊的「設定」分頁沒有這一列：setup 補在最下面，寫「不用」
  const old = makeBackend().seed(CONFIG_OPEN);
  const rowsBefore = old.sheet('設定').length;
  const bare = old.login('');
  check('設定分頁沒有「登入要共用密碼」這一列時（還沒執行 setup）：照預設，不用共用密碼', bare.ok === true && bare.open === true && bare.names.length === 6, bare);
  old.ctx.setup(); old.ctx.setup();
  const rows = old.sheet('設定');
  check('舊的設定分頁：setup 補上「登入要共用密碼｜不用」「管理者｜（留白）」兩列，只補一次', rows.length === rowsBefore + 2 && rows[rows.length - 2][0] === '登入要共用密碼' && rows[rows.length - 2][1] === '不用' && /第一次使用時自己設定個人密碼/.test(rows[rows.length - 2][2]) && rows[rows.length - 1][0] === '管理者' && rows[rows.length - 1][1] === '', rows.slice(-3));
  check('補上以後沒有任何一格被試算表自動轉換', old.env.parseLog.length === 0, old.env.parseLog);
});

group('設定分頁的各種寫法', () => {
  const be = ready();
  const c = statusOf(be, be.as('王曉明')).config;
  check('基本欄位', c.school === '測試國民小學' && c.term === '115學年度第1學期' && c.exam === '第2次定期評量（期末評量）' && c.examStart === '2027-01-12' && c.examEnd === '2027-01-13' && c.deadline === '2027-01-05' && c.maxMb === 20, c);
  check('試卷抬頭範例', c.titleSample === '測試國民小學115學年度第1學期第2次學習定期評量（　）領域試卷');
  check('回傳後端版本與可上傳的副檔名', /^\d{4}\.\d{2}\.\d{2}/.test(c.backend) && c.allowedExt.includes('docx') && !c.allowedExt.includes('exe'));
  check('項目：檢核表與審題進度表是紙本，沒有解答', c.slots.filter(s => s.hard).map(s => s.id).join() === 'check,review' && !c.slots.some(s => s.id === 'answer'));
  check('設定裡沒有共同密碼', !JSON.stringify(c).includes(PASSWORD) && !JSON.stringify(c).includes('test1234') && !('password' in c));

  const tz = makeBackend({ sheetTz: 'Asia/Taipei' });
  // 教務組在儲存格裡輸入日期（試算表存成日期值：試算表時區的午夜）
  tz.seed(cfgWith({ '評量開始日': new Date('2027-01-11T16:00:00Z'), '評量結束日': '', '繳交期限': new Date('2027-01-04T16:00:00Z'), '單檔上限MB': 25, '登入有效小時': 2, '登入密碼': 1234567890 }));
  tz.shared = '123-4567890';
  const t = tz.enter('王曉明', { create: true });
  check('日期格式的儲存格、數字格式的密碼', t.ok && t.config.examStart === '2027-01-12' && t.config.deadline === '2027-01-05' && t.config.maxMb === 25, t.config || t);
  check('沒填結束日＝只有一天', t.config.examEnd === '2027-01-12');
  check('登入有效 2 小時', Math.abs(Number(t.token.split(':')[1]) - Date.now() - 2 * 3600000) < 5000);
  check('個人密碼不能和數字格式的共同密碼太接近', /太接近/.test(tz.enter('李大華', { create: true, password: 'a1234567890z' }).error));

  const roc = makeBackend().seed(cfgWith({ '評量開始日': '116/1/12', '評量結束日': '116年1月13日', '繳交期限': '１１６．１．５', '單檔上限MB': '999', '登入有效小時': 'abc' }));
  const r = statusOf(roc, roc.as('王曉明')).config;
  check('民國年、全形數字', r.examStart === '2027-01-12' && r.examEnd === '2027-01-13' && r.deadline === '2027-01-05', r);
  check('單檔上限超過範圍取 30、看不懂的數字用預設值', r.maxMb === 30);

  const bad = makeBackend().seed(cfgWith({ '評量開始日': '2027-02-30', '繳交期限': '下週二', '評量結束日': 46400, '單檔上限MB': 0 }));
  const b = statusOf(bad, bad.as('王曉明')).config;
  check('不存在或看不懂的日期當成沒填', b.examStart === '' && b.deadline === '' && b.examEnd === '', b);
  check('單檔上限最少 1', b.maxMb === 1);
  bad.ctx.setup();
  const warn = bad.env.logs.join('\n');
  check('setup 提醒日期沒填好', /繳交期限還沒填/.test(warn) && /評量開始日還沒填/.test(warn), warn);

  const loose = makeBackend();
  loose.env.type(loose.book(), '設定', [['  登入密碼：', " pw-55 "], ['學校名稱 ', '  某某國小  '], ['單檔上限ｍｂ', '８'], ['不認得的項目', 'x'], ['', ''], ['評量名稱', "'期末評量"]]);
  loose.env.type(loose.book(), '命審題名單', ROSTER);
  check('項目名稱前後有空白、冒號也認得（共同密碼）', loose.login('pw55').ok === true);
  loose.shared = 'pw55';
  const l = loose.enter('王曉明', { create: true });
  check('項目名稱前後有空白、冒號、全形字也認得', l.ok && l.config.school === '某某國小' && l.config.maxMb === 8 && l.config.exam === '期末評量', l.config || l);
});

group('命審題名單的各種寫法', () => {
  const be = makeBackend();
  be.env.type(be.book(), '設定', CONFIG);
  be.env.type(be.book(), '命審題名單', [
    ['115學年度第1學期定期評量命審題教師', '', '', '', ''],
    ['', '', '', '', ''],
    ['年級', '領域/科目', '審題教師', '命題教師', '迴避情形', '備註'],
    [3, '國語文', ' 乙老師 ', '甲老師', '無', ''],
    ['三年級', ' 數學 ', '乙老師', "'甲老師", '無', ''],
    ['４', '英語文', '丁老師', '丙老師', '', ''],
    ['', '', '', '', '', ''],
    ['五', '社會', '', '戊老師', '', ''],
    ['七', '國語文', 'x', 'y', '', ''],
    [10, '數學', 'x', 'y', '', ''],
    ['六', '', 'x', 'y', '', ''],
    ['六', '自然科學', 'x', '', '', ''],
    [3, '國語文', '重複', '重複', '', ''],
    ['6年級', '自然  科學', '乙老師', '己老師', '某某已迴避', '']
  ]);
  const first = be.login();
  check('第一步的姓名清單：6 位，沒有被略過的那幾列', first.names.map(n => n.name + n.author + n.reviewer).join() === '甲老師20,乙老師03,丙老師10,丁老師01,戊老師10,己老師10', first.names);
  const p = statusOf(be, be.as('甲老師')).config.papers;
  check('讀到 5 份', p.length === 5, p);
  check('標題列不在第一列、欄位順序不同也認得', p[0].id === 'g3-國語文' && p[0].author === '甲老師' && p[0].reviewer === '乙老師', p[0]);
  check('年級寫法：3、三年級、４、五、6年級', p.map(x => x.grade).join() === '3,3,4,5,6');
  check('名字與領域前後的空白、開頭的 \' 會去掉', p[1].subject === '數學' && p[1].author === '甲老師');
  check('沒有審題教師也可以', p[3].reviewer === '' && p[3].author === '戊老師');
  check('連續空白變成一個', p[4].subject === '自然 科學');
  check('重複的年級領域取第一列', p.filter(x => x.id === 'g3-國語文').length === 1 && p[0].author === '甲老師');
  check('被略過的那幾列上的名字不能登入', ['x', 'y', '重複'].every(n => /名單上沒有/.test(be.enter(n, { create: true }).error)));
  be.ctx.setup();
  check('setup 提醒有試卷沒填審題教師', /有 1 份試卷沒有填審題教師/.test(be.env.logs.join('\n')));
  check('進度總表列出迴避情形', be.sheet('進度總表')[5][4] === '某某已迴避');
  check('名單上的姓名本來就以「老師」結尾：重設時照原樣比對', reset(be, '甲老師').title === '已重設' && be.enter('甲老師').unset === true);

  const nohead = makeBackend();
  nohead.env.type(nohead.book(), '設定', CONFIG);
  nohead.env.type(nohead.book(), '命審題名單', [['一', '國語文', '甲', '乙', '無'], ['二', '數學', '丙', '丁', '無']]);
  const q = statusOf(nohead, nohead.as('甲')).config.papers;
  check('沒有標題列時照預設欄位順序', q.length === 2 && q[0].author === '甲' && q[1].reviewer === '丁', q);

  const empty = makeBackend();
  empty.env.type(empty.book(), '設定', CONFIG);
  const e = empty.login();
  check('沒有名單分頁：第一步可以登入，但沒有任何姓名可以選', e.ok === true && e.names.length === 0 && /名單上沒有/.test(empty.enter('王曉明', { create: true }).error), e);
});

group('上傳電子檔', () => {
  const be = ready();
  const wang = be.as('王曉明'), li = be.as('李大華'), chen = be.as('陳小美'), lin = be.as('林志豪');
  const a = up(be, wang, 'g1-國語文', 'paper', '一年級國語期末.docx');
  check('命題老師上傳試卷：第 1 版', a.ok && a.version === 1 && a.me === '王曉明', a);
  const e = a.status.files['g1-國語文'].paper;
  check('狀態有檔名、大小、版次、老師、時間', e.name === '一年級國語期末.docx' && /KB$/.test(e.size) && e.v === 1 && e.by === '王曉明' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(e.at), e);
  const f1 = be.env.drive.files[0];
  check('存進「收件資料夾／一年級」', f1.path.startsWith('測試收件資料夾/一年級/'), f1.path);
  check('存檔檔名：年級_領域_項目_教師_版次_時間', /^一年級_國語文_試卷_王曉明_v1_\d{4}-\d{4}\.docx$/.test(f1.name), f1.name);
  check('檔案內容完整', Buffer.from(f1.bytes.map(x => x & 255)).toString('utf8') === '這是一份假的試卷內容' && f1.mime.includes('wordprocessingml'));
  const b = up(be, wang, 'g1-國語文', 'paper', '修正版.pdf', PDF);
  check('重新上傳：第 2 版，舊檔保留', b.ok && b.version === 2 && be.env.drive.files.length === 2 && b.status.files['g1-國語文'].paper.name === '修正版.pdf', b.version);
  const byRev = up(be, li, 'g1-國語文', 'paper', '附件.pdf', PDF);
  check('審題老師不能上傳電子檔', byRev.ok === false && byRev.error === '這份試卷的電子檔由命題老師上傳。', byRev);
  check('不是這份試卷的老師不能上傳', up(be, chen, 'g1-國語文', 'paper', '附件.pdf', PDF).ok === false && up(be, lin, 'g1-國語文', 'paper', '附件.pdf', PDF).ok === false);
  check('被擋下的上傳沒有留下檔案與紀錄', be.env.drive.files.length === 2 && be.sheet('繳交紀錄').length === 3);
  check('.exe 不收', up(be, wang, 'g1-國語文', 'paper', 'virus.exe').ok === false);
  check('沒有副檔名不收', up(be, wang, 'g1-國語文', 'paper', '試卷').ok === false && up(be, wang, 'g1-國語文', 'paper', '.docx').ok === false);
  check('雙重副檔名看最後一個', up(be, wang, 'g1-國語文', 'paper', 'a.docx.exe').ok === false);
  check('空檔案不收', up(be, wang, 'g1-國語文', 'paper', 'a.docx', '').ok === false);
  check('內容不是 base64 不收', up(be, wang, 'g1-國語文', 'paper', 'a.docx', '***').ok === false);
  check('紙本項目不能上傳', /紙本/.test(up(be, wang, 'g1-國語文', 'check', '檢核表.docx').error) && /紙本/.test(up(be, li, 'g1-國語文', 'review', '審題表.pdf', PDF).error));
  check('沒有「其他附件」這一項（115.12.30 拿掉）', up(be, wang, 'g1-國語文', 'extra', '附件.pdf', PDF).ok === false && !statusOf(be, wang).config.slots.some(x => x.id === 'extra'));
  check('非英語文沒有聽力音檔', up(be, lin, 'g3-社會', 'audio', 'a.mp3', MP3).ok === false);
  check('英語文可以上傳聽力音檔', up(be, chen, 'g3-英語文', 'audio', '聽力.mp3', MP3).ok === true);
  check('試卷代碼或項目不對', up(be, wang, 'g9-國語文', 'paper', 'a.docx').ok === false && up(be, wang, 'g1-國語文', 'nope', 'a.docx').ok === false && up(be, wang, '__proto__', 'paper', 'a.docx').ok === false);
  check('沒帶參數', be.post('upload', [wang]).ok === false && be.post('upload', [wang, null]).ok === false && be.post('upload', [wang, 'x']).ok === false);
  check('沒有憑證不能上傳', up(be, 'bad', 'g1-國語文', 'paper', 'a.docx').expired === true && up(be, undefined, 'g1-國語文', 'paper', 'a.docx').expired === true);
  const n = be.env.drive.files.length;
  const weird = up(be, wang, 'g1-國語文', 'paper', '..\\..//evil:*?"<>|name.docx');
  check('檔名裡的路徑符號會被換掉', weird.ok && weird.status.files['g1-國語文'].paper.name === '.._..__evil_______name.docx', weird.status && weird.status.files['g1-國語文'].paper);
  const long = up(be, wang, 'g1-國語文', 'paper', '長'.repeat(300) + '.docx');
  check('檔名太長會截短但保留副檔名', long.ok && long.status.files['g1-國語文'].paper.name.length === 120 && /\.docx$/.test(long.status.files['g1-國語文'].paper.name));
  check('上面兩個檔都存進去了', be.env.drive.files.length === n + 2);
  be.env.lockBusy = true;
  check('同時有人在繳交：請稍候', /稍候/.test(up(be, wang, 'g1-國語文', 'paper', 'a.docx').error));
  be.env.lockBusy = false;
  const LEAK = /https?:|drive\.google|docs\.google|FILE\d|FOLDER\d|BOOK\d|_v\d_/;
  const body = r => JSON.stringify(Object.assign({}, r, { token: '', lobby: '' }));   // 憑證是隨機字元，不列入比對
  const replies = {
    '讀取狀態': statusOf(be, wang),
    '第二步登入': be.enter('王曉明'),
    '上傳': up(be, li, 'g2-國語文', 'paper', '二年級國語.docx'),
    '打勾': mark(be, li, 'g2-國語文', 'check', true),
    '備註': note(be, li, 'g2-國語文', '備註'),
    '別的老師讀取狀態': statusOf(be, chen)
  };
  Object.keys(replies).forEach(k => {
    const st = body(replies[k]);
    check('回給網頁的資料沒有任何連結與雲端檔名（' + k + '）', replies[k].ok === true && !LEAK.test(st), st.match(/https?:[^"]*|_v\d_[^"]*|(FILE|FOLDER|BOOK)\d+/));
    check('每個項目只有白名單欄位（' + k + '）', Object.keys(replies[k].status.files).every(pid => Object.keys(replies[k].status.files[pid]).every(sid => {
      const keys = Object.keys(replies[k].status.files[pid][sid]).sort().join();
      return keys === 'at,by,hard' || keys === 'at,by,name,size,v' || keys === 'on';
    })));
    check('回覆最外層只有固定的幾個欄位（' + k + '）', Object.keys(replies[k]).every(x => ['ok', 'me', 'config', 'status', 'token', 'version'].includes(x)), Object.keys(replies[k]));
  });
  check('第一步登入的回覆也沒有任何連結', !LEAK.test(body(be.login())));
  check('沒有引發程式錯誤', be.errors.length === 0, be.errors);

  const small = makeBackend().seed(cfgWith({ '單檔上限MB': '1' }));
  const tk2 = small.as('王曉明');
  const big = Buffer.alloc(1024 * 1024 + 10, 65).toString('base64');
  check('超過單檔上限不收', /超過 1 MB/.test(up(small, tk2, 'g1-國語文', 'paper', 'big.docx', big).error) && small.env.drive.files.length === 0);
  const ok1mb = Buffer.alloc(1024 * 1024, 65).toString('base64');
  const r1 = up(small, tk2, 'g1-國語文', 'paper', 'ok.docx', ok1mb);
  check('剛好 1 MB 可以', r1.ok && r1.status.files['g1-國語文'].paper.size === '1.0 MB', r1.error);
});

group('紙本項目打勾', () => {
  const be = ready();
  const wang = be.as('王曉明'), li = be.as('李大華'), chen = be.as('陳小美');
  const a = mark(be, wang, 'g1-國語文', 'check', true);
  const e = a.ok && a.status.files['g1-國語文'].check;
  check('命題老師勾「命題自我檢核表」', a.ok && e.hard === true && e.by === '王曉明' && /^\d{4}-\d{2}-\d{2} /.test(e.at) && !('name' in e), a);
  const rows = () => be.sheet('繳交紀錄').length;
  const n = rows();
  check('重複打勾不會多一筆紀錄', mark(be, wang, 'g1-國語文', 'check', true).ok && rows() === n);
  const off = mark(be, wang, 'g1-國語文', 'check', false);
  check('取消勾選', off.ok && !(off.status.files['g1-國語文'] || {}).check && rows() === n + 1);
  check('重複取消不會多一筆紀錄', mark(be, wang, 'g1-國語文', 'check', false).ok && rows() === n + 1);
  check('審題老師勾「審題進度表」', mark(be, li, 'g1-國語文', 'review', true).status.files['g1-國語文'].review.by === '李大華');
  check('命題老師看得到是審題老師勾的', statusOf(be, wang).status.files['g1-國語文'].review.by === '李大華');
  check('命題老師也可以替這份試卷勾「審題進度表」', mark(be, wang, 'g1-數學', 'review', true).ok === true && statusOf(be, li).status.files['g1-數學'].review.by === '王曉明');
  const revCheck = mark(be, li, 'g1-國語文', 'check', true);
  check('審題老師不能勾「命題自我檢核表」', revCheck.ok === false && revCheck.error === '命題自我檢核表由這份試卷的命題老師打勾。', revCheck);
  const outsider = mark(be, chen, 'g1-國語文', 'review', false);
  check('不是這份試卷的老師不能勾、也不能取消', mark(be, chen, 'g1-國語文', 'check', true).ok === false && outsider.ok === false && outsider.error === '審題進度表由這份試卷的命題或審題老師打勾。' && statusOf(be, wang).status.files['g1-國語文'].review.by === '李大華', outsider);
  check('電子檔項目不能用打勾的', mark(be, wang, 'g1-國語文', 'paper', true).ok === false && mark(be, wang, 'g1-國語文', 'audio', true).ok === false);
  check('done 必須是 true 或 false', mark(be, wang, 'g1-國語文', 'check', 'yes').ok === false && mark(be, wang, 'g1-國語文', 'check', 1).ok === false && be.post('mark', [wang, {}]).ok === false);
  check('沒有憑證不能勾', mark(be, 'bad', 'g1-國語文', 'check', true).expired === true);
  check('打勾不會產生任何檔案', be.env.drive.files.length === 0);
  const log = be.sheet('繳交紀錄');
  check('紀錄寫明紙本', log[1][7] === '（紙本）已放綠色籃子內' && log[1][9] === '紙本' && log[2][7] === '（紙本）取消勾選', log.slice(1, 3));
  // 115.12.30 下午以前打的勾，紀錄寫的是「已放教務組桌上」：照樣算數
  be.env.type(be.book(), '繳交紀錄', [['2026-12-30 11:07:15', 'g1-數學', '一年級', '數學', 'check', '命題自我檢核表', '王曉明', '（紙本）已放教務組桌上', '', '紙本'], ['2026-12-30 11:07:16', 'g1-數學', '一年級', '數學', 'review', '審題表', '王曉明', '（紙本）已放教務組桌上', '', '紙本']], be.sheet('繳交紀錄').length + 1);
  check('改寫法以前打的勾照樣算數', (f => f && f.check.hard === true && f.check.by === '王曉明' && f.review.hard === true)(statusOf(be, wang).status.files['g1-數學']), statusOf(be, wang).status.files['g1-數學']);
  // 有人手動在紀錄裡補了一筆「上傳」到紙本項目：不算數
  be.env.type(be.book(), '繳交紀錄', [['2027-01-01 08:00:00', 'g2-國語文', '二年級', '國語文', 'check', '命題自我檢核表', '李大華', 'x.docx', 'y.docx', '12 KB', '1', 'https://example.com']], be.sheet('繳交紀錄').length + 1);
  check('紙本項目只認打勾的紀錄', !(statusOf(be, li).status.files['g2-國語文'] || {}).check);
  // 三個必交項目都完成
  up(be, li, 'g2-國語文', 'paper', '試卷.docx');
  mark(be, li, 'g2-國語文', 'check', true); mark(be, wang, 'g2-國語文', 'review', true);
  const sum = be.sheet('進度總表');
  const row = sum.find(r => r[0] === '二年級' && r[1] === '國語文');
  check('進度總表：三項都到齊', row[9] === '3 / 3　已交齊', row);
  check('進度總表：電子檔是可以點的連結', typeof row[5] === 'object' && /^=HYPERLINK\("https:\/\/drive\.google\.com\/file\/d\/FILE\d+\/view\?usp=drivesdk","✓ 二年級_國語文_試卷_李大華_v1_\d{4}-\d{4}\.docx"\)$/.test(row[5].f) && row[5].v.startsWith('✓ 二年級_國語文_試卷'), row[5]);
  check('進度總表：紙本寫誰在什麼時候放的', /^✓ 已放籃子內（李大華　\d\d-\d\d \d\d:\d\d）$/.test(row[6]) && /^✓ 已簽名勾選（王曉明/.test(row[7]), [row[6], row[7]]);
  check('進度總表下方有更新時間與說明', sum[sum.length - 1][0].startsWith('更新時間：') && sum.length === 11, sum[sum.length - 1]);
  check('沒有引發程式錯誤', be.errors.length === 0, be.errors);
});

group('印製備註', () => {
  const be = ready();
  const wang = be.as('王曉明'), li = be.as('李大華'), chen = be.as('陳小美');
  check('命題老師寫備註', note(be, wang, 'g1-國語文', '需彩色，35 份').status.notes['g1-國語文'] === '需彩色，35 份');
  check('像公式的內容照原樣存成文字', note(be, wang, 'g1-數學', '=HYPERLINK("http://evil","x")').status.notes['g1-數學'] === '=HYPERLINK("http://evil","x")');
  ['+1+1', '-2', '@SUM(A1)', '2027-01-05', '4 / 4', '00123', '中間有\'引號'].forEach(t =>
    check('備註原樣保存：' + t, note(be, wang, 'g1-數學', t).status.notes['g1-數學'] === t));
  check('開頭的 \' 會去掉（它在試算表裡是「當成文字」的記號）', note(be, wang, 'g1-數學', "''引號開頭").status.notes['g1-數學'] === '引號開頭');
  const sh = be.sheet('印製備註');
  check('同一份試卷只留一列', sh.length === 3, sh);
  check('試算表裡的備註是文字不是公式', sh.every(r => r.every(c => typeof c === 'string')), sh);
  check('填寫教師是憑證上的姓名', sh[1][3] === '王曉明' && sh[2][3] === '王曉明', sh);
  check('換行與控制字元變成空白、最多 300 字', note(be, wang, 'g1-國語文', 'a\nb\tc' + 'x'.repeat(400)).status.notes['g1-國語文'].length === 300 && note(be, wang, 'g1-國語文', 'a\nb\u0000c').status.notes['g1-國語文'] === 'a b c');
  const byRev = note(be, li, 'g1-國語文', '審題老師想寫');
  check('審題老師不能寫，也看不到', byRev.ok === false && byRev.error === '印製備註由這份試卷的命題老師填寫。' && !('g1-國語文' in statusOf(be, li).status.notes), byRev);
  check('不是這份試卷的老師不能寫，也看不到', note(be, chen, 'g1-國語文', 'x').ok === false && Object.keys(statusOf(be, chen).status.notes).length === 0);
  check('被擋下的沒有改到備註', statusOf(be, wang).status.notes['g1-國語文'] === 'a b c');
  check('清空備註', note(be, wang, 'g1-國語文', '').status.notes['g1-國語文'] === '');
  check('沒有憑證不能寫', note(be, 'bad', 'g1-國語文', 'x').expired === true);
  check('找不到試卷、沒帶參數', note(be, wang, 'g9-國語文', 'x').ok === false && be.post('note', [wang]).ok === false);
  note(be, wang, 'g1-數學', '=1+1');
  const row = be.sheet('進度總表').find(r => r[0] === '一年級' && r[1] === '數學');
  check('進度總表裡的備註也是文字', row[10] === '=1+1', row[10]);
});

group('每位老師只拿得到自己的資料', () => {
  const be = ready();
  const wang = be.as('王曉明'), li = be.as('李大華'), chen = be.as('陳小美'), huang = be.as('黃建國'), zhang = be.as('張雅婷');
  up(be, wang, 'g1-國語文', 'paper', '一年級國語-機密檔名.docx');
  const lin = be.as('林志豪');
  up(be, chen, 'g3-英語文', 'paper', '三年級英語-密件.docx');
  up(be, chen, 'g3-英語文', 'audio', '聽力-密件.mp3', MP3);
  mark(be, wang, 'g1-國語文', 'check', true);
  mark(be, li, 'g1-國語文', 'review', true);
  note(be, wang, 'g1-國語文', '彩色列印-機密備註');
  up(be, chen, 'g5-英語文', 'audio', '只有選交-密件.mp3', MP3);
  const mine = statusOf(be, wang).status, rev = statusOf(be, li).status, other = statusOf(be, huang).status, rl = statusOf(be, lin).status;
  const f = mine.files['g1-國語文'];
  check('命題老師：每個項目的檔名、大小、版次、時間，以及備註', f.paper.name === '一年級國語-機密檔名.docx' && f.paper.v === 1 && /KB$/.test(f.paper.size) && f.check.hard === true && f.check.by === '王曉明' && f.review.by === '李大華' && mine.notes['g1-國語文'] === '彩色列印-機密備註', mine);
  const g = rev.files['g1-國語文'];
  check('審題老師：審題進度表看得到時間與勾選人', g.review.hard === true && g.review.by === '李大華' && /^\d{4}-\d\d-\d\d /.test(g.review.at), g);
  check('審題老師：其他必交項目只知道交了', JSON.stringify([g.paper, g.check]) === '[{"on":true},{"on":true}]' && Object.keys(g).join() === 'paper,check,review', g);
  check('審題老師拿不到檔名、選交音檔與印製備註', JSON.stringify(rl.files['g3-英語文']) === '{"paper":{"on":true}}' && !('g1-國語文' in rev.notes) && !/機密|密件/.test(JSON.stringify([rev, rl])), [rev, rl]);
  check('其他老師：這份試卷只有三個必交項目「交了」', JSON.stringify(other.files['g1-國語文']) === ON3, other.files['g1-國語文']);
  check('其他老師的狀態裡沒有檔名、大小、時間、姓名與備註', Object.keys(other.notes).length === 0 && !/機密|docx|pdf|KB|王曉明|李大華|黃建國|\d{4}-\d\d-\d\d/.test(JSON.stringify(other)), other);
  check('只交了選交項目的試卷：別人那邊不列', !('g5-英語文' in other.files) && !('g5-英語文' in statusOf(be, zhang).status.files) && statusOf(be, chen).status.files['g5-英語文'].audio.name === '只有選交-密件.mp3');
  check('還沒交的項目不會出現', Object.keys(statusOf(be, huang).status.files).join() === 'g1-國語文,g3-英語文' && !('paper' in statusOf(be, chen).status.files['g5-英語文']));
  const replies = {
    '第二步登入': be.enter('陳小美'), '讀取狀態': statusOf(be, chen),
    '上傳': up(be, chen, 'g3-英語文', 'paper', '三年級英語.docx'), '打勾': mark(be, chen, 'g3-英語文', 'check', true), '備註': note(be, chen, 'g3-英語文', '我的備註')
  };
  Object.keys(replies).forEach(k => check('每一種回覆都只給自己的（' + k + '）', replies[k].ok === true && replies[k].me === '陳小美' && !/機密/.test(JSON.stringify(replies[k])) && JSON.stringify(replies[k].status.files['g1-國語文']) === ON3, replies[k]));
  const refused = [up(be, chen, 'g1-國語文', 'paper', 'x.docx'), mark(be, chen, 'g1-國語文', 'check', false), note(be, chen, 'g1-國語文', 'x'), be.enter('王曉明', { password: 'wrong-guess-135' }),
    be.post('enter', [be.login().lobby, { name: '王曉明', password: 'new-one-97531', create: true }]), be.login()];
  check('被拒絕的動作、第一步登入，都不會帶出別人的資料', refused.every(r => !/機密/.test(JSON.stringify(r)) && !r.status && !r.config && !r.token), refused);

  // 名單改了：這份試卷換人命題（一年級國語文：王曉明 → 陳小美）
  be.env.type(be.book(), '命審題名單', [['一', '國語文', '陳小美', '李大華', '無']], 2);
  const after = statusOf(be, wang);
  check('試卷換人命題後：原本的老師只剩「交了沒有」', after.ok === true && JSON.stringify(after.status.files['g1-國語文']) === ON3 && !('g1-國語文' in after.status.notes) && !/機密/.test(JSON.stringify(after)), after.status);
  check('原本的老師不能再上傳、寫備註、勾檢核表', up(be, wang, 'g1-國語文', 'paper', 'again.docx').ok === false && note(be, wang, 'g1-國語文', 'x').ok === false && mark(be, wang, 'g1-國語文', 'check', false).ok === false);
  check('新的命題老師接手：看得到已經交的檔名與備註', (s => s.files['g1-國語文'].paper.name === '一年級國語-機密檔名.docx' && s.notes['g1-國語文'] === '彩色列印-機密備註')(statusOf(be, chen).status));
  // 名單上已經沒有這位老師（六年級數學整列清掉；五年級自然科學的審題教師清掉）
  be.env.type(be.book(), '命審題名單', [['', '', '', '', '']], 9);
  be.env.type(be.book(), '命審題名單', [['五', '自然科學', '張雅婷', '', '無']], 7);
  check('名單上已經沒有這位老師：憑證失效，姓名清單沒有他，也不能再登入', statusOf(be, huang).expired === true && up(be, huang, 'g6-數學', 'paper', 'x.docx').expired === true && !be.login().names.some(n => n.name === '黃建國') && /名單上沒有/.test(be.enter('黃建國').error));
  check('其他老師不受影響', statusOf(be, zhang).ok === true && statusOf(be, chen).ok === true);
  check('沒有引發程式錯誤', be.errors.length === 0, be.errors);
});

group('下載、列印試卷：只有命題老師本人和管理者拿得到檔案內容', () => {
  const be = ready();
  const wang = be.as('王曉明'), li = be.as('李大華'), chen = be.as('陳小美');
  const pr = (tk, id, more) => be.post('print', [tk, Object.assign({ paperId: id }, more || {})]);
  check('還沒上傳：說明還沒有檔案', /還沒有上傳/.test(pr(wang, 'g1-國語文').error));
  up(be, wang, 'g1-國語文', 'paper', '第一版.pdf', Buffer.from('%PDF-one').toString('base64'));
  up(be, wang, 'g1-國語文', 'paper', '第二版-機密檔名.pdf', Buffer.from('%PDF-two-é').toString('base64'));
  const mine = pr(wang, 'g1-國語文');
  check('命題老師：拿到最新一版，內容和上傳的一樣', mine.ok === true && mine.v === 2 && mine.name === '第二版-機密檔名.pdf' && Buffer.from(mine.b64, 'base64').toString() === '%PDF-two-é', mine);
  check('回覆裡沒有檔案連結與檔案編號', !/https?:|drive\.google|FILE\d/.test(JSON.stringify(mine)) && Object.keys(mine).sort().join() === 'b64,name,ok,v', mine);
  const no = [pr(li, 'g1-國語文'), pr(chen, 'g1-國語文'), pr(li, 'g1-國語文', { teacher: '王曉明', me: '王曉明', admin: true })];
  check('審題老師、其他老師都拿不到（多帶別人的姓名也沒用）', no.every(r => r.ok === false && !r.b64 && r.error === '這份試卷由命題老師本人或教務組下載、列印。') && !/機密/.test(JSON.stringify(no)), no);
  check('沒有憑證、亂編的憑證、第一步的憑證都拿不到', [pr('', 'g1-國語文'), pr('T:9999999999:x:y', 'g1-國語文'), pr(be.login().lobby, 'g1-國語文')].every(r => r.expired === true && !r.b64));
  check('試卷代碼不對、沒帶參數', pr(wang, '__proto__').ok === false && be.post('print', [wang]).ok === false && be.post('print', [wang, 'x']).ok === false);
  check('以上都沒有引發程式錯誤', be.errors.length === 0, be.errors);
  be.env.drive.files[1].trashed = true;
  const gone = pr(wang, 'g1-國語文');
  check('檔案被丟到垃圾桶：請老師重新上傳，細節留在執行紀錄', gone.ok === false && !gone.b64 && /重新上傳/.test(gone.error) && be.errors.length === 1, gone);
  const ad = ready({}, CONFIG.concat([['管理者', '陳小美', '']]));
  const w2 = ad.as('王曉明'), boss = ad.as('陳小美'), l2 = ad.as('李大華');
  up(ad, w2, 'g1-國語文', 'paper', 'a.pdf', Buffer.from('%PDF-x').toString('base64'));
  const b = ad.post('print', [boss, { paperId: 'g1-國語文' }]);
  check('管理者可以下載、列印每一份試卷；一般老師仍然不行', b.ok === true && b.b64.length > 0 && ad.post('print', [l2, { paperId: 'g1-國語文' }]).ok === false, b);
});

group('只認登入憑證上的姓名', () => {
  const be = ready();
  const li = be.as('李大華'), chen = be.as('陳小美');
  be.as('王曉明');
  // 舊版網頁會多送一個 teacher 欄位；後端一律不採用
  const r1 = up(be, chen, 'g1-國語文', 'paper', '附件.pdf', PDF, { teacher: '王曉明' });
  check('上傳時自稱是命題老師：不採用', r1.ok === false && /命題老師上傳/.test(r1.error) && be.env.drive.files.length === 0, r1);
  const r2 = mark(be, chen, 'g1-國語文', 'check', true, { teacher: '王曉明' });
  check('打勾時自稱是命題老師：不採用', r2.ok === false && /命題老師打勾/.test(r2.error) && be.sheet('繳交紀錄').length === 1, r2);
  const r3 = note(be, chen, 'g1-國語文', '我來寫', { teacher: '王曉明' });
  check('寫備註時自稱是命題老師：不採用', r3.ok === false && /命題老師填寫/.test(r3.error) && be.sheet('印製備註').length === 1, r3);
  const r4 = up(be, chen, 'g3-英語文', 'paper', '英語.docx', DOCX, { teacher: '王曉明', me: '王曉明', by: '王曉明' });
  check('自己的試卷：紀錄上的繳交教師是憑證上的姓名', r4.ok === true && r4.me === '陳小美' && r4.status.files['g3-英語文'].paper.by === '陳小美' && be.sheet('繳交紀錄')[1][6] === '陳小美' && /_陳小美_v1_/.test(be.env.drive.files[0].name), r4);
  const r5 = mark(be, li, 'g1-國語文', 'review', true, { teacher: '王曉明' });
  check('審題老師勾審題進度表：勾選人是他自己', r5.ok === true && r5.status.files['g1-國語文'].review.by === '李大華' && be.sheet('繳交紀錄')[2][6] === '李大華', r5);
  const r6 = note(be, chen, 'g3-英語文', '備註', { teacher: '王曉明' });
  check('備註的填寫教師是憑證上的姓名', r6.ok === true && be.sheet('印製備註')[1][3] === '陳小美');
  check('status 多帶別人的姓名也沒有用', be.post('status', [chen, '王曉明']).me === '陳小美' && be.post('status', [chen, { teacher: '王曉明' }]).me === '陳小美');
  const wang = be.as('王曉明');
  up(be, wang, 'g1-數學', 'paper', '王老師的機密試卷.docx'); note(be, wang, 'g1-數學', '王老師的備註');
  const plain = JSON.stringify(statusOf(be, chen));
  const tries = [[chen, { teacher: '王曉明' }], [chen, { me: '王曉明', name: '王曉明', as: '王曉明' }], [chen, '王曉明'], [chen, wang.replace(/^T:/, '')], [chen, null, '王曉明']].map(a => JSON.stringify(be.post('status', a)));
  check('status 多帶別人的姓名：拿到的內容和平常一模一樣，沒有別人的檔名與備註', tries.every(t => t === plain) && !/機密試卷|王老師的備註/.test(plain) && /"g1-數學":\{"paper":\{"on":true\}\}/.test(plain), tries.find(t => t !== plain) || plain.slice(0, 300));
  check('沒有引發程式錯誤', be.errors.length === 0, be.errors);
});

group('試算表不會被自動轉換', () => {
  const be = ready();
  const tk = be.as('王曉明');
  up(be, tk, 'g1-國語文', 'paper', '2027-01-05.docx');
  up(be, tk, 'g1-國語文', 'paper', '123.pdf', PDF);
  up(be, tk, 'g1-國語文', 'paper', '=cmd.docx');
  mark(be, tk, 'g1-國語文', 'check', true);
  note(be, tk, 'g1-國語文', '12/25');
  const kinds = be.env.parseLog.map(p => p.kind + '@' + p.sheet);
  check('被解讀成數字或日期的寫入：0 筆', be.env.parseLog.filter(p => p.kind !== 'formula').length === 0, be.env.parseLog.filter(p => p.kind !== 'formula'));
  check('公式只出現在進度總表，而且都是雲端硬碟連結', be.env.parseLog.length > 0 && be.env.parseLog.every(p => p.kind === 'formula' && p.sheet === '進度總表' && /^=HYPERLINK\("https:\/\/drive\.google\.com\/file\/d\//.test(p.input)), kinds);
  const log = be.sheet('繳交紀錄');
  check('繳交紀錄每一格都是文字', log.every(r => r.every(c => typeof c === 'string')), log);
  check('時間是 yyyy-MM-dd HH:mm:ss 的文字', log.slice(1).every(r => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(r[0])));
  const st = statusOf(be, tk).status.files['g1-國語文'];
  check('像日期、公式、數字的檔名都原樣保存', st.paper.name === '=cmd.docx' && log.some(r => r[7] === '2027-01-05.docx') && log.some(r => r[7] === '123.pdf'), st);
  const sum = be.sheet('進度總表').find(r => r[0] === '一年級' && r[1] === '國語文');
  check('進度總表「2 / 3」是文字', sum[9] === '2 / 3', sum[9]);

  // 假設試算表「不會」把開頭的 ' 吃掉：整個流程仍然要正常（包含個人密碼的驗證碼）
  const keep = ready({ keepApostrophe: true });
  const tk2 = keep.as('王曉明');
  const a = up(keep, tk2, 'g1-國語文', 'paper', 'a.docx'), b = up(keep, tk2, 'g1-國語文', 'paper', 'b.docx');
  mark(keep, tk2, 'g1-國語文', 'check', true);
  note(keep, tk2, 'g1-國語文', '備註');
  const ks = statusOf(keep, tk2).status;
  check('即使 \' 被當成一般字元保存，狀態仍然正確', a.version === 1 && b.version === 2 && ks.files['g1-國語文'].paper.name === 'b.docx' && ks.files['g1-國語文'].paper.v === 2 && ks.files['g1-國語文'].check.hard === true && ks.notes['g1-國語文'] === '備註' && /^\d{4}-/.test(ks.files['g1-國語文'].paper.at), ks);
  check('取消勾選也正確', !mark(keep, tk2, 'g1-國語文', 'check', false).status.files['g1-國語文'].check);
  check('個人密碼照常可用、姓名清單正確、setup 不會弄亂', keep.enter('王曉明').ok === true && setNames(keep) === '王曉明' && /已經設定個人密碼 1 位/.test(keep.ctx.setup()) && keep.enter('王曉明').ok === true && keep.sheet('老師登入').length === 7 && statusOf(keep, tk2).ok === true, keep.sheet('老師登入'));
  check('重設也照常', reset(keep, '王曉明').title === '已重設' && keep.enter('王曉明').unset === true && keep.enter('王曉明', { create: true }).ok === true);

  // 紀錄超出事先設成純文字的列數（新增的列沒有格式）
  const tiny = ready({ maxRowsFor: { '繳交紀錄': 2, '印製備註': 1, '老師登入': 1 } });
  const tk3 = tiny.as('王曉明');
  tiny.as('黃建國');
  for (let i = 0; i < 4; i++) up(tiny, tk3, 'g1-國語文', 'paper', '00' + i + '.docx');
  note(tiny, tk3, 'g1-國語文', '007');
  note(tiny, tk3, 'g1-數學', '1/2');
  const ts = statusOf(tiny, tk3).status;
  check('超出純文字格式範圍的列也不會被轉換', ts.files['g1-國語文'].paper.v === 4 && ts.files['g1-國語文'].paper.name === '003.docx' && ts.notes['g1-國語文'] === '007' && ts.notes['g1-數學'] === '1/2' && tiny.env.parseLog.every(p => p.kind === 'formula'), ts);
  check('「老師登入」超出格式範圍的列也都是文字', tiny.sheet('老師登入').every(r => r.every(c => typeof c === 'string')) && setNames(tiny) === '王曉明,黃建國', tiny.sheet('老師登入'));

  // 教務組把時間欄改成日期格式、版次改成數字
  const edited = ready();
  edited.env.type(edited.book(), '繳交紀錄', [[new Date('2027-01-03T06:05:09Z'), 'g1-國語文', '一年級', '國語文', 'paper', '試卷', '王曉明', 'a.docx', 's.docx', '12 KB', 3, 'https://drive.google.com/file/d/X/view']], 2);
  const etk = edited.as('王曉明');
  const es = statusOf(edited, etk).status.files['g1-國語文'].paper;
  check('時間欄變成日期值、版次變成數字也讀得懂', es.at === '2027-01-03 14:05:09' && es.v === 3, es);
  check('下一次上傳接著編第 4 版', up(edited, etk, 'g1-國語文', 'paper', 'b.docx').version === 4);
});

group('教務組的選單功能', () => {
  const be = makeBackend().seed();
  be.ctx.onOpen();
  check('選單有五個功能', be.env.menus.length === 1 && be.env.menus[0].name === '試卷繳交' && be.env.menus[0].added && be.env.menus[0].items.map(i => i[1]).join() === 'setup,showFolder,refreshSummary,resetTeacherPassword,startNewExam', be.env.menus);
  check('選單指到的函式都存在', be.env.menus[0].items.every(i => typeof be.ctx[i[1]] === 'function'));
  be.ctx.setup();
  be.ctx.showFolder();
  const firstFolder = be.env.props.FOLDER_ID;
  check('開啟收件資料夾的對話框有連結', be.env.dialogs[0].html.includes('https://drive.google.com/drive/folders/' + firstFolder), be.env.dialogs[0]);
  const tk = be.as('王曉明');
  up(be, tk, 'g1-國語文', 'paper', 'a.docx');
  mark(be, tk, 'g1-國語文', 'check', true);
  note(be, tk, 'g1-國語文', '備註');
  be.ctx.refreshSummary();
  check('重新整理進度總表', be.sheet('進度總表')[1][5].v.startsWith('✓ '));

  be.env.alertAnswer = 'NO';
  be.ctx.startNewExam();
  check('開始新評量：按「否」什麼都不變', be.env.props.FOLDER_ID === firstFolder && be.sheet('繳交紀錄').length === 3);
  check('確認視窗寫明個人密碼會保留', /老師設定的個人密碼會保留/.test(be.env.alerts[0].msg), be.env.alerts[0]);
  be.env.alertAnswer = 'YES';
  be.ctx.startNewExam();
  const names = be.book().getSheets().map(s => s.getName());
  check('開始新評量：舊紀錄改名封存', names.filter(n => /^繳交紀錄_封存_\d{8}-\d{4}$/.test(n)).length === 1 && names.filter(n => /^印製備註_封存_/.test(n)).length === 1, names);
  check('新的紀錄分頁是空的', be.sheet('繳交紀錄').length === 1 && be.sheet('印製備註').length === 1);
  const st = statusOf(be, tk);
  check('老師看到的狀態清空、登入仍有效', st.ok && Object.keys(st.status.files).length === 0 && Object.keys(st.status.notes).length === 0, st.status);
  check('「老師登入」分頁沒有被封存，個人密碼保留', names.filter(n => /老師登入/.test(n)).join() === '老師登入' && acctRow(be, '王曉明')[1] === '已設定' && be.enter('王曉明').ok === true);
  check('舊檔案還在', be.env.drive.files.length === 1 && be.env.props.FOLDER_ID === undefined);
  be.env.type(be.book(), '設定', [['收件資料夾名稱', '下一次評量的資料夾']], 10);
  up(be, tk, 'g1-國語文', 'paper', 'b.docx');
  check('下一次上傳放進新的收件資料夾，版次從 1 開始', be.env.props.FOLDER_ID !== firstFolder && be.env.drive.files[1].path.startsWith('下一次評量的資料夾/一年級/') && /_v1_/.test(be.env.drive.files[1].name), be.env.drive.files[1].path);

  const cur = be.env.props.FOLDER_ID;
  be.env.drive.folders[cur].trashed = true;
  up(be, tk, 'g1-國語文', 'paper', 'c.docx');
  check('收件資料夾被丟進垃圾桶：自動建立新的', be.env.props.FOLDER_ID !== cur && be.env.drive.files[2].folderId !== be.env.drive.files[1].folderId);
  be.env.props.FOLDER_ID = 'NOPE';
  check('收件資料夾的編號失效：自動建立新的', up(be, tk, 'g1-數學', 'paper', 'd.docx').ok === true && be.env.props.FOLDER_ID !== 'NOPE');

  const odd = makeBackend().seed(cfgWith({ '收件資料夾名稱': '<b>"資料夾"</b> & co' }));
  odd.ctx.setup(); odd.ctx.showFolder();
  check('資料夾名稱裡的特殊符號不會變成網頁標籤', !/<b>/.test(odd.env.dialogs[0].html) && /開啟「_b__資料夾___b_ &amp; co」/.test(odd.env.dialogs[0].html), odd.env.dialogs[0].html);
  check('對話框文字的跳脫', odd.ctx.attr_('<a href="x">&\'') === '&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
  check('沒有引發程式錯誤', be.errors.length === 0 && odd.errors.length === 0, be.errors.concat(odd.errors));
});

group('其他', () => {
  const be = makeBackend();
  be.env.type(be.book(), '設定', CONFIG);
  be.env.type(be.book(), '命審題名單', [ROSTER[0], ['四', '國語文', '同一人', '同一人', '無'], ['四', '英語', '英語甲', '英語乙', '無']]);
  check('命題與審題是同一位：姓名清單只算命題 1 份', (n => n.author === 1 && n.reviewer === 0)(be.login().names.find(x => x.name === '同一人')));
  const tk = be.as('同一人'), eng = be.as('英語甲');
  const both = mark(be, tk, 'g4-國語文', 'review', true);
  check('命題與審題是同一位', both.ok === true && both.status.files['g4-國語文'].review.by === '同一人');
  check('領域寫「英語」也有聽力音檔', up(be, eng, 'g4-英語', 'audio', 'a.mp3', MP3).ok === true);
  note(be, tk, 'g4-國語文', '先寫一筆');
  be.book().deleteSheet(be.book().getSheetByName('印製備註'));
  be.book().deleteSheet(be.book().getSheetByName('進度總表'));
  check('分頁被刪掉會自動重建', note(be, tk, 'g4-國語文', 'x').status.notes['g4-國語文'] === 'x' && be.sheet('進度總表')[0][0] === '年級');
  // 進度總表畫不出來（例如分頁被保護）：老師的繳交照樣成功，細節只留在執行紀錄
  const realSummary = be.ctx.rebuildSummary_;
  be.ctx.rebuildSummary_ = function () { throw new Error('SUMMARY-DETAIL https://docs.google.com/spreadsheets/d/XYZ'); };
  const r1 = up(be, tk, 'g4-國語文', 'paper', 'a.docx');
  check('進度總表重畫失敗不影響上傳', r1.ok === true && r1.version === 1 && r1.status.files['g4-國語文'].paper.name === 'a.docx' && !/SUMMARY|docs\.google/.test(JSON.stringify(r1)) && be.errors.length === 1 && /SUMMARY-DETAIL/.test(be.errors[0]), [r1.ok, be.errors]);
  const r2 = mark(be, tk, 'g4-國語文', 'check', true);
  check('進度總表重畫失敗不影響打勾', r2.ok === true && r2.status.files['g4-國語文'].check.hard === true && be.errors.length === 2);
  be.ctx.rebuildSummary_ = realSummary; be.errors.length = 0;
  // 程式內部出錯時：只回一句話，細節留在執行紀錄
  const realLog = be.ctx.logSheet_;
  be.ctx.logSheet_ = function () { throw new Error('SECRET-DETAIL https://docs.google.com/spreadsheets/d/XYZ'); };
  const r = up(be, tk, 'g4-國語文', 'paper', 'b.docx');
  check('程式出錯時不把細節回給網頁', r.ok === false && /系統暫時無法處理/.test(r.error) && !/SECRET|docs\.google/.test(JSON.stringify(r)) && be.errors.length === 1 && /SECRET-DETAIL/.test(be.errors[0]), r);
  be.ctx.logSheet_ = realLog; be.errors.length = 0;
  check('出錯的那一次沒有留下半筆紀錄', !be.sheet('繳交紀錄').some(row => row[7] === 'b.docx') && statusOf(be, tk).status.files['g4-國語文'].paper.name === 'a.docx');
  // 登入時內部出錯（例如試算表暫時讀不到）：同樣只回一句話，不發憑證
  const lobby = be.login().lobby;
  const realRead = be.ctx.readAccounts_;
  be.ctx.readAccounts_ = function () { throw new Error('ACCT-DETAIL https://docs.google.com/spreadsheets/d/XYZ'); };
  const le = be.post('enter', [lobby, { name: '同一人', password: pwFor('同一人') }]);
  check('登入第二步內部出錯：不發憑證，也不把細節回給網頁', le.ok === false && !le.token && !le.config && /系統暫時無法處理/.test(le.error) && !/ACCT|docs\.google/.test(JSON.stringify(le)) && be.errors.length === 1 && /ACCT-DETAIL/.test(be.errors[0]), [le, be.errors]);
  const l1 = be.login(), s1 = statusOf(be, tk);
  check('同樣狀況下的第一步登入與讀取狀態：也只回一句話', l1.ok === false && !l1.lobby && !l1.names && /系統暫時無法處理/.test(l1.error) && s1.ok === false && !s1.status && /系統暫時無法處理/.test(s1.error) && !/ACCT|docs\.google/.test(JSON.stringify([l1, s1])), [l1, s1]);
  be.ctx.readAccounts_ = realRead; be.errors.length = 0;
  check('恢復後原本的憑證照常可用', statusOf(be, tk).ok === true);
  // 教務組的雲端硬碟滿了：老師看到可以處理的說明，沒有留下紀錄
  be.env.drive.full = true;
  const before = be.env.drive.files.length;
  const rf = up(be, tk, 'g4-國語文', 'paper', 'full.docx');
  check('雲端硬碟存不進去時有清楚的說明', rf.ok === false && /沒有存進教務組的雲端硬碟（可能是空間不足）/.test(rf.error) && !/配額|模擬|drive\.google/.test(JSON.stringify(rf)) && be.errors.length === 1 && /配額/.test(be.errors[0]), rf);
  check('存不進去的那一次沒有檔案也沒有紀錄', be.env.drive.files.length === before && !be.sheet('繳交紀錄').some(row => row[7] === 'full.docx'));
  be.env.drive.full = false; be.errors.length = 0;
  check('空間清出來以後可以再上傳，版次接著上一次成功的', (r0 => r0.ok === true && r0.version === 2)(up(be, tk, 'g4-國語文', 'paper', 'ok.docx')));
  // 教務組把分頁的欄刪到剩很少：讀取不會出錯，總表會自己把欄補回來
  be.book().getSheetByName('命審題名單').maxCols = 3;
  be.book().getSheetByName('設定').maxCols = 2;
  be.book().getSheetByName('進度總表').maxCols = 4;
  be.book().getSheetByName('進度總表').maxRows = 2;
  const narrow = statusOf(be, tk);
  check('名單只剩三欄也讀得到（審題教師當成沒填）', narrow.ok === true && narrow.config.papers.length === 2 && narrow.config.papers.every(p => p.reviewer === ''), narrow.config && narrow.config.papers);
  check('審題教師那一欄不見了：只當審題的老師不在姓名清單上', be.login().names.map(n => n.name).join() === '同一人,英語甲');
  const r3 = up(be, tk, 'g4-國語文', 'paper', 'c.pdf', PDF);
  check('總表的欄、列不夠時自己補上', r3.ok === true && be.errors.length === 0 && be.sheet('進度總表')[0].length === 11 && be.sheet('進度總表').length >= 4, [r3.ok, be.errors, be.sheet('進度總表')[0]]);
});

group('管理者：登入、統計管理、重設老師的個人密碼', () => {
  const withAdmin = v => CONFIG_OPEN.concat([['管理者', v, '']]);
  // 沒有指定管理者
  const none = ready({ all: false }, CONFIG_OPEN);
  const tk0 = none.as('王曉明');
  const st0 = statusOf(none, tk0);
  check('沒有指定管理者：登入的老師沒有管理者記號', st0.ok === true && !('admin' in st0) && !('adminData' in st0), Object.keys(st0));
  const ae0 = none.post('adminEnter', [none.login('').lobby, { password: pwFor('王曉明') }]);
  check('沒有指定管理者：「管理者登入」進不去，也拿不到憑證', ae0.ok === false && ae0.noAdmin === true && !ae0.token && /管理者/.test(ae0.error), ae0);
  const ad0 = none.post('admin', [tk0, { op: 'data' }]);
  check('不是管理者：統計管理的資料拿不到', ad0.ok === false && !ad0.adminData && /只有管理者/.test(ad0.error), ad0);

  // 指定了管理者（其中一位不在命審題名單上）
  const be = ready({ all: false }, withAdmin('王曉明 老師、周主任'));
  const names = be.login('').names.map(n => n.name);
  check('不在命審題名單上的管理者，不會出現在姓名清單', names.indexOf('周主任') < 0 && names.length === 6, names);
  const early = be.post('adminEnter', [be.login('').lobby, { password: 'whatever-9731' }]);
  check('管理者還沒有設定個人密碼：「管理者登入」請他先用姓名登入一次', early.ok === false && early.unset === true && !early.token, early);
  const tk = be.as('王曉明'), other = be.as('李大華');
  const mine = statusOf(be, tk), theirs = statusOf(be, other);
  check('管理者用姓名登入：多一個管理者記號；其他老師沒有', mine.admin === true && !('admin' in theirs), [mine.admin, theirs.admin]);
  check('平常的回覆不夾帶統計管理的資料', !('adminData' in mine) && !('adminData' in theirs));
  const ae = be.post('adminEnter', [be.login('').lobby, { password: pwFor('王曉明') }]);
  check('「管理者登入」：只輸入密碼就進得去，身分是那位管理者', ae.ok === true && ae.me === '王曉明' && ae.admin === true && typeof ae.token === 'string' && statusOf(be, ae.token).me === '王曉明', [ae.ok, ae.me, ae.admin]);
  check('「管理者登入」要先有第一步的憑證', be.post('adminEnter', ['', { password: pwFor('王曉明') }]).expired === true && be.post('adminEnter', ['L:1:x', { password: pwFor('王曉明') }]).expired === true);
  const notAdminPw = be.post('adminEnter', [be.login('').lobby, { password: pwFor('李大華') }]);
  check('別的老師的個人密碼不能當管理者密碼', notAdminPw.ok === false && !notAdminPw.token && /不正確/.test(notAdminPw.error), notAdminPw);
  // 統計管理的資料
  up(be, tk, 'g1-國語文', 'paper', '一年級國語試卷.docx');
  up(be, other, 'g2-國語文', 'paper', '二年級試卷.pdf', PDF);
  mark(be, other, 'g2-國語文', 'check', true);
  note(be, other, 'g2-國語文', '需要彩色印 2 份');
  const d = be.post('admin', [tk, { op: 'data' }]);
  const p2 = d.adminData && d.adminData.papers.find(p => p.id === 'g2-國語文');
  check('統計管理：看得到每份試卷的檔名、版次、時間、勾選人與印製備註', d.ok === true && d.adminData.papers.length === 8 && p2.slots.paper.name === '二年級試卷.pdf' && p2.slots.paper.v === 1 && /^\d{4}-\d\d-\d\d /.test(p2.slots.paper.at) && p2.slots.paper.by === '李大華' && p2.slots.check.hard === true && p2.note === '需要彩色印 2 份', p2);
  check('統計管理：每位老師的個人密碼設定了沒有（沒有密碼本身、沒有驗證碼）', d.adminData.accounts.length === 6 && d.adminData.accounts.filter(a => a.set).map(a => a.name).join() === '王曉明,李大華' && /^\d{4}-/.test(d.adminData.accounts[0].at) && !/v1\$/.test(JSON.stringify(d)) && JSON.stringify(d).indexOf(pwFor('王曉明')) < 0, d.adminData.accounts);
  check('統計管理：有試算表與收件資料夾的網址；沒有個別檔案的連結', /^https:\/\/docs\.google\.com\/spreadsheets\//.test(d.adminData.links.sheet) && /^https:\/\/drive\.google\.com\/drive\/folders\//.test(d.adminData.links.folder) && !/drive\.google\.com\/file/.test(JSON.stringify(d)), d.adminData.links);
  check('統計管理：沒有放 LINE 通知的程式時，寫明還沒安裝', d.adminData.line.installed === false && d.adminData.line.ready === false, d.adminData.line);
  check('一般老師的回覆仍然沒有檔案連結，也看不到別人的檔名', !/drive\.google|docs\.google/.test(JSON.stringify(statusOf(be, other))) && JSON.stringify(statusOf(be, other)).indexOf('一年級國語試卷') < 0);
  const dOther = be.post('admin', [other, { op: 'data' }]);
  check('其他老師呼叫統計管理：被擋下，沒有資料', dOther.ok === false && !dOther.adminData && !dOther.config, dOther);
  check('沒有憑證呼叫統計管理：逾時', be.post('admin', ['', { op: 'data' }]).expired === true);
  check('統計管理：不認得的動作', be.post('admin', [tk, { op: 'drop' }]).ok === false && /不支援/.test(be.post('admin', [tk, {}]).error));
  const ln = be.post('admin', [tk, { op: 'line', act: 'test' }]);
  check('沒有放 LINE 通知的程式：設定動作回報還沒放進專案', ln.ok === false && /LINE通知\.gs/.test(ln.error), ln);
  // 重設老師的個人密碼
  const rs = be.post('admin', [tk, { op: 'reset', name: '李大華' }]);
  check('管理者重設老師的個人密碼：那位老師變成尚未設定，原本的憑證失效', rs.ok === true && rs.reset.name === '李大華' && rs.reset.was === true && acctRow(be, '李大華')[1] === '尚未設定' && acctRow(be, '李大華')[3] === '' && statusOf(be, other).expired === true && rs.adminData.accounts.find(a => a.name === '李大華').set === false, [rs.reset, acctRow(be, '李大華')]);
  check('重設以後，那位老師可以再設定一組', be.enter('李大華', { create: true, lobby: be.login('').lobby }).ok === true);
  const self = be.post('admin', [tk, { op: 'reset', name: '王曉明' }]);
  check('管理者不能在網頁上重設自己的個人密碼', self.ok === false && /試算表/.test(self.error) && acctRow(be, '王曉明')[1] === '已設定' && statusOf(be, tk).ok === true, self);
  check('重設名單上沒有的姓名：說明找不到', be.post('admin', [tk, { op: 'reset', name: '不存在' }]).ok === false && be.post('admin', [tk, { op: 'reset', name: '' }]).ok === false);
  check('其他老師不能重設別人的密碼', be.post('admin', [be.as('李大華'), { op: 'reset', name: '陳小美' }]).ok === false);
  // 管理者密碼輸入錯誤：次數另外算，不影響用姓名登入
  for (let i = 0; i < 5; i++) be.post('adminEnter', [be.login('').lobby, { password: 'wrong-' + i + '-xyz' }]);
  const locked = be.post('adminEnter', [be.login('').lobby, { password: pwFor('王曉明') }]);
  check('管理者密碼錯 5 次：「管理者登入」先暫停，正確的密碼也進不去', locked.ok === false && locked.locked === true && !locked.token, locked);
  check('這時候管理者仍然可以點自己的姓名登入', be.enter('王曉明', { lobby: be.login('').lobby }).ok === true);
  be.ctx.setup();
  check('教務組執行「檢查設定」不會改動管理者那一列', be.sheet('設定').filter(r => r[0] === '管理者').length === 1 && be.sheet('設定').find(r => r[0] === '管理者')[1] === '王曉明 老師、周主任');
  // 管理者被拿掉：原本的憑證不再是管理者
  be.env.type(be.book(), '設定', [['管理者', '周主任', '']], be.sheet('設定').findIndex(r => r[0] === '管理者') + 1);
  const after = statusOf(be, tk);
  check('把姓名從「管理者」拿掉：立刻不再是管理者', after.ok === true && !('admin' in after) && be.post('admin', [tk, { op: 'data' }]).ok === false, after.admin);
  // 沒有放作業繳交的程式：hw. 開頭的動作一律不支援
  const hw = be.post('hw.login', []);
  check('沒有放「作業繳交.gs」：hw. 開頭的動作回「不支援的操作」', hw.ok === false && /不支援的操作/.test(hw.error) && !hw.names, hw);
});


console.log('\n後端測試：' + pass + ' 項通過' + (fail ? '，' + fail + ' 項沒過：\n  - ' + failed.join('\n  - ') : '，全部通過'));
process.exit(fail ? 1 : 0);
