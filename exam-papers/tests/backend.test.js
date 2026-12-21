// 後端測試：直接在 Node 執行 apps-script/Code.gs（模擬的 Google 服務），不開瀏覽器。
// 執行：node tests/backend.test.js
const crypto = require('crypto');
const { makeBackend, PASSWORD, ROSTER, CONFIG, b64 } = require('./harness.js');

let pass = 0, fail = 0;
const failed = [];
function check(name, cond, detail) {
  if (cond) { pass++; return; }
  fail++; failed.push(name);
  console.log('  ✗ ' + name + (detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
function group(name, fn) { console.log('• ' + name); fn(); }
const clone = x => JSON.parse(JSON.stringify(x));
const cfgWith = changes => CONFIG.map(r => (r[0] in changes ? [r[0], changes[r[0]], r[2]] : r.slice()));
const DOCX = b64('這是一份假的試卷內容'), PDF = b64('%PDF-1.4 fake'), MP3 = b64('ID3 fake audio');
const up = (be, token, paperId, slot, teacher, name, data) => be.post('upload', [token, { paperId, slot, teacher, name, b64: data === undefined ? DOCX : data }]);
const mark = (be, token, paperId, slot, teacher, done) => be.post('mark', [token, { paperId, slot, teacher, done }]);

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
});

group('第一次設定（程式綁在試算表上）', () => {
  const be = makeBackend().seed();
  const msg = be.ctx.setup();
  const names = be.book().getSheets().map(s => s.getName());
  check('建立五個分頁', ['設定', '命審題名單', '進度總表', '繳交紀錄', '印製備註'].every(n => names.includes(n)), names);
  check('設定完成訊息沒有待補事項', /設定完成，可以部署了/.test(msg) && !/・/.test(msg), msg);
  check('訊息列出 8 份試卷、6 位老師', /8 份試卷、6 位老師/.test(msg), msg);
  check('建立收件資料夾', Object.keys(be.env.drive.folders).length === 1 && be.env.props.FOLDER_ID);
  check('記下試算表與登入憑證金鑰', be.env.props.SHEET_ID === be.book().getId() && (be.env.props.TOKEN_SECRET || '').length > 40);
  check('時區設成臺北', be.book().getSpreadsheetTimeZone() === 'Asia/Taipei');
  const secret = be.env.props.TOKEN_SECRET;
  be.ctx.setup();
  check('重複執行不會多建資料夾、分頁，也不換金鑰', Object.keys(be.env.drive.folders).length === 1 && be.book().getSheets().length === 5 && be.env.props.TOKEN_SECRET === secret);
  check('設定完成時跳出提示', be.env.toasts.length === 2);
  const sum = be.sheet('進度總表');
  check('進度總表：標題列＋8 份試卷', sum[0][0] === '年級' && sum[0][7] === '命題自我檢核表（紙本）' && sum[0][8] === '審題表（紙本）' && sum.slice(1, 9).every(r => /年級$/.test(r[0])), sum[0]);
  check('進度總表：還沒收到的必交項目寫「尚未收到」', sum[1][5] === '尚未收到' && sum[1][8] === '尚未收到' && sum[1][11] === '0 / 4', sum[1]);
  check('進度總表：非英語文沒有聽力音檔（—）', sum[1][9] === '—' && sum[4][9] === '', [sum[1], sum[4]]);
});

group('第一次設定（獨立專案，沒有綁試算表）', () => {
  const be = makeBackend({ bound: false });
  const before = be.login();
  check('還沒設定時無法登入，也不會自己建立試算表', before.ok === false && /準備中/.test(before.error) && be.env.created.length === 0, before);
  const msg = be.ctx.setup();
  check('setup 自動建立試算表', be.env.created.length === 1 && !!be.env.props.SHEET_ID);
  const names = be.book().getSheets().map(s => s.getName());
  check('範本分頁齊全，預設的空白分頁已刪除', names.join() === '設定,命審題名單,進度總表,繳交紀錄,印製備註', names);
  check('提醒還沒填密碼與名單', /還沒有填登入密碼/.test(msg) && /命審題名單」還沒有資料/.test(msg), msg);
  check('setup 會寫出雲端硬碟剩餘空間', /雲端硬碟剩餘空間：約 10\.0 GB/.test(msg), msg);
  be.env.drive.used = be.env.drive.limit - 200 * 1048576;
  check('空間不到 500 MB 會提醒', /雲端硬碟剩餘空間只有約 200 MB/.test(be.ctx.setup()));
  be.env.drive.limit = 'throw';
  check('查不到容量時不寫這一行，也不會出錯', !/剩餘空間/.test(be.ctx.setup()));
  be.env.drive.limit = 0; be.env.drive.used = 123;
  check('沒有容量上限的帳號不寫這一行', !/剩餘空間/.test(be.ctx.setup()));
  be.env.drive.limit = 16106127360; be.env.drive.used = 5368709120;
  const blank = be.login('anything');
  check('密碼空白時無法登入', be.login('').ok === false && blank.ok === false);
  check('密碼還沒填：說明系統準備中，不算在輸入錯誤的次數裡', /準備中/.test(blank.error) && !be.env.cache.fails, [blank, be.env.cache]);
  const cfg = be.sheet('設定');
  check('範本的密碼欄是空白', cfg[1][0] === '登入密碼' && cfg[1][1] === '', cfg[1]);
  check('範本寫入時沒有任何一格被試算表自動轉換', be.env.parseLog.length === 0, be.env.parseLog);
  be.env.type(be.book(), '設定', [['登入密碼', 'abc-999']], 2);
  be.env.type(be.book(), '命審題名單', ROSTER);
  check('填好密碼與名單後就能登入', be.login('abc999').ok === true);
});

group('登入', () => {
  const be = makeBackend().seed();
  check('密碼錯誤', be.login('wrong').ok === false);
  check('空白密碼', be.login('').ok === false && be.login(null).ok === false && be.login({}).ok === false);
  ['test-1234', 'test1234', 'ＴＥＳＴ－１２３４', '  Test - 1234 ', 'TEST–1234', 'test\u30001234'].forEach(p => check('密碼寫法：' + JSON.stringify(p), be.login(p).ok === true));
  const r = be.login();
  check('登入回傳憑證、設定與狀態', typeof r.token === 'string' && /^\d{13}\.[\w-]+=*$/.test(r.token) && r.config.papers.length === 8 && !!r.status.files, r.token);
  check('回傳內容沒有密碼', !JSON.stringify(r).includes(PASSWORD) && !JSON.stringify(r).includes('test1234'));
  check('回傳的名單沒有迴避情形欄', r.config.papers.every(p => Object.keys(p).sort().join() === 'author,grade,id,reviewer,subject'));
  check('status 可以用憑證讀取', be.post('status', [r.token]).ok === true);
  [undefined, null, '', 'abc', '123.abc', r.token + 'x', r.token.replace(/^\d/, '9'), {}, [], 12345].forEach(t =>
    check('無效憑證被拒絕：' + JSON.stringify(t), be.post('status', [t]).expired === true));
  const old = be.ctx.makeToken_({ password: PASSWORD, hours: -1 });
  check('過期的憑證被拒絕', be.post('status', [old]).expired === true);
  be.env.type(be.book(), '設定', [['登入密碼', 'new-pass-777']], 2);
  check('改密碼後舊憑證失效', be.post('status', [r.token]).expired === true);
  check('新密碼可以登入、舊密碼不行', be.login('newpass777').ok === true && be.login(PASSWORD).ok === false);
});

group('密碼錯太多次', () => {
  const be = makeBackend().seed();
  for (let i = 0; i < 30; i++) be.login('wrong' + i);
  const locked = be.login();
  check('第 31 次起暫停登入（即使密碼正確）', locked.ok === false && locked.locked === true, locked);
  const good = makeBackend().seed(); const tk = good.login().token;
  for (let i = 0; i < 30; i++) good.login('x');
  check('已登入的老師不受影響', good.post('status', [tk]).ok === true);
  be.env.advance(601 * 1000);
  check('10 分鐘後恢復', be.login().ok === true);
});

group('只開放五個動作', () => {
  const be = makeBackend().seed();
  ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'valueOf', 'setup', 'startNewExam', 'showFolder', 'apiLogin_', 'secret_', '', 'LOGIN'].forEach(fn => {
    const r = be.post(fn, []);
    check('拒絕：' + JSON.stringify(fn), r.ok === false && r.error === '不支援的操作。', r);
  });
  check('不是 JSON', be.raw('not json').error === '請求格式不正確。');
  check('JSON 但不是物件', be.raw('"x"').ok === false && be.raw('null').ok === false && be.raw('[]').ok === false);
  check('fn 不是字串', be.raw('{"fn":123}').ok === false && be.raw('{"fn":{"a":1}}').ok === false);
  check('args 不是陣列時當成沒有參數', be.raw('{"fn":"status","args":"x"}').expired === true && be.raw('{"fn":"login"}').ok === false);
  check('沒有 postData', JSON.parse(be.ctx.doPost({}).getContent()).ok === false && JSON.parse(be.ctx.doPost().getContent()).ok === false);
  const get = be.ctx.doGet().getContent();
  check('doGet 只回一句說明', /後端運作中/.test(get) && !/王曉明|test/.test(get), get);
  check('以上都沒有引發程式錯誤', be.errors.length === 0, be.errors);
});

group('設定分頁的各種寫法', () => {
  const be = makeBackend().seed();
  const c = be.login().config;
  check('基本欄位', c.school === '測試國民小學' && c.term === '115學年度第1學期' && c.exam === '第2次定期評量（期末評量）' && c.examStart === '2027-01-12' && c.examEnd === '2027-01-13' && c.deadline === '2027-01-05' && c.maxMb === 20, c);
  check('試卷抬頭範例', c.titleSample === '測試國民小學115學年度第1學期第2次學習定期評量（　）領域試卷');
  check('回傳後端版本與可上傳的副檔名', /^\d{4}\.\d{2}\.\d{2}/.test(c.backend) && c.allowedExt.includes('docx') && !c.allowedExt.includes('exe'));
  check('項目：檢核表與審題表是紙本', c.slots.filter(s => s.hard).map(s => s.id).join() === 'check,review');

  const tz = makeBackend({ sheetTz: 'Asia/Taipei' });
  // 教務組在儲存格裡輸入日期（試算表存成日期值：試算表時區的午夜）
  tz.seed(cfgWith({ '評量開始日': new Date('2027-01-11T16:00:00Z'), '評量結束日': '', '繳交期限': new Date('2027-01-04T16:00:00Z'), '單檔上限MB': 25, '登入有效小時': 2, '登入密碼': 1234567890 }));
  const t = tz.login('123-4567890');
  check('日期格式的儲存格、數字格式的密碼', t.ok && t.config.examStart === '2027-01-12' && t.config.deadline === '2027-01-05' && t.config.maxMb === 25, t.config || t);
  check('沒填結束日＝只有一天', t.config.examEnd === '2027-01-12');
  check('登入有效 2 小時', Math.abs(Number(t.token.split('.')[0]) - Date.now() - 2 * 3600000) < 5000);

  const roc = makeBackend().seed(cfgWith({ '評量開始日': '116/1/12', '評量結束日': '116年1月13日', '繳交期限': '１１６．１．５', '單檔上限MB': '999', '登入有效小時': 'abc' }));
  const r = roc.login().config;
  check('民國年、全形數字', r.examStart === '2027-01-12' && r.examEnd === '2027-01-13' && r.deadline === '2027-01-05', r);
  check('單檔上限超過範圍取 30、看不懂的數字用預設值', r.maxMb === 30);

  const bad = makeBackend().seed(cfgWith({ '評量開始日': '2027-02-30', '繳交期限': '下週二', '評量結束日': 46400, '單檔上限MB': 0 }));
  const b = bad.login().config;
  check('不存在或看不懂的日期當成沒填', b.examStart === '' && b.deadline === '' && b.examEnd === '', b);
  check('單檔上限最少 1', b.maxMb === 1);
  bad.ctx.setup();
  const warn = bad.env.logs.join('\n');
  check('setup 提醒日期沒填好', /繳交期限還沒填/.test(warn) && /評量開始日還沒填/.test(warn), warn);

  const loose = makeBackend();
  loose.env.type(loose.book(), '設定', [['  登入密碼：', " pw-55 "], ['學校名稱 ', '  某某國小  '], ['單檔上限ｍｂ', '８'], ['不認得的項目', 'x'], ['', ''], ['評量名稱', "'期末評量"]]);
  loose.env.type(loose.book(), '命審題名單', ROSTER);
  const l = loose.login('pw55');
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
  const p = be.login().config.papers;
  check('讀到 5 份', p.length === 5, p);
  check('標題列不在第一列、欄位順序不同也認得', p[0].id === 'g3-國語文' && p[0].author === '甲老師' && p[0].reviewer === '乙老師', p[0]);
  check('年級寫法：3、三年級、４、五、6年級', p.map(x => x.grade).join() === '3,3,4,5,6');
  check('名字與領域前後的空白、開頭的 \' 會去掉', p[1].subject === '數學' && p[1].author === '甲老師');
  check('沒有審題教師也可以', p[3].reviewer === '' && p[3].author === '戊老師');
  check('連續空白變成一個', p[4].subject === '自然 科學');
  check('重複的年級領域取第一列', p.filter(x => x.id === 'g3-國語文').length === 1 && p[0].author === '甲老師');
  be.ctx.setup();
  check('setup 提醒有試卷沒填審題教師', /有 1 份試卷沒有填審題教師/.test(be.env.logs.join('\n')));
  check('進度總表列出迴避情形', be.sheet('進度總表')[5][4] === '某某已迴避');

  const nohead = makeBackend();
  nohead.env.type(nohead.book(), '設定', CONFIG);
  nohead.env.type(nohead.book(), '命審題名單', [['一', '國語文', '甲', '乙', '無'], ['二', '數學', '丙', '丁', '無']]);
  const q = nohead.login().config.papers;
  check('沒有標題列時照預設欄位順序', q.length === 2 && q[0].author === '甲' && q[1].reviewer === '丁', q);

  const empty = makeBackend();
  empty.env.type(empty.book(), '設定', CONFIG);
  check('沒有名單分頁也能登入（0 份）', empty.login().config.papers.length === 0);
});

group('上傳電子檔', () => {
  const be = makeBackend().seed();
  be.ctx.setup();
  const tk = be.login().token;
  const a = up(be, tk, 'g1-國語文', 'paper', '王曉明', '一年級國語期末.docx');
  check('命題老師上傳試卷：第 1 版', a.ok && a.version === 1, a);
  const e = a.status.files['g1-國語文'].paper;
  check('狀態有檔名、大小、版次、老師、時間', e.name === '一年級國語期末.docx' && /KB$/.test(e.size) && e.v === 1 && e.by === '王曉明' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(e.at), e);
  const f1 = be.env.drive.files[0];
  check('存進「收件資料夾／一年級」', f1.path.startsWith('測試收件資料夾/一年級/'), f1.path);
  check('存檔檔名：年級_領域_項目_教師_版次_時間', /^一年級_國語文_試卷_王曉明_v1_\d{4}-\d{4}\.docx$/.test(f1.name), f1.name);
  check('檔案內容完整', Buffer.from(f1.bytes.map(x => x & 255)).toString('utf8') === '這是一份假的試卷內容' && f1.mime.includes('wordprocessingml'));
  const b = up(be, tk, 'g1-國語文', 'paper', '王曉明', '修正版.pdf', PDF);
  check('重新上傳：第 2 版，舊檔保留', b.ok && b.version === 2 && be.env.drive.files.length === 2 && b.status.files['g1-國語文'].paper.name === '修正版.pdf', b.version);
  check('審題老師也可以上傳', up(be, tk, 'g1-國語文', 'answer', '李大華', '解答.pdf', PDF).ok === true);
  check('不是這份試卷的老師不能上傳', up(be, tk, 'g1-國語文', 'answer', '陳小美', '解答.pdf', PDF).ok === false);
  check('名單上沒有的名字不能上傳', up(be, tk, 'g1-國語文', 'answer', '路人甲', '解答.pdf', PDF).ok === false && up(be, tk, 'g1-國語文', 'answer', '', 'a.pdf', PDF).ok === false);
  check('.exe 不收', up(be, tk, 'g1-國語文', 'extra', '王曉明', 'virus.exe').ok === false);
  check('沒有副檔名不收', up(be, tk, 'g1-國語文', 'extra', '王曉明', '試卷').ok === false && up(be, tk, 'g1-國語文', 'extra', '王曉明', '.docx').ok === false);
  check('雙重副檔名看最後一個', up(be, tk, 'g1-國語文', 'extra', '王曉明', 'a.docx.exe').ok === false);
  check('空檔案不收', up(be, tk, 'g1-國語文', 'extra', '王曉明', 'a.docx', '').ok === false);
  check('內容不是 base64 不收', up(be, tk, 'g1-國語文', 'extra', '王曉明', 'a.docx', '***').ok === false);
  check('紙本項目不能上傳', /紙本/.test(up(be, tk, 'g1-國語文', 'check', '王曉明', '檢核表.docx').error) && up(be, tk, 'g1-國語文', 'review', '李大華', '審題表.pdf', PDF).ok === false);
  check('非英語文沒有聽力音檔', up(be, tk, 'g3-社會', 'audio', '林志豪', 'a.mp3', MP3).ok === false);
  check('英語文可以上傳聽力音檔', up(be, tk, 'g3-英語文', 'audio', '陳小美', '聽力.mp3', MP3).ok === true);
  check('試卷代碼或項目不對', up(be, tk, 'g9-國語文', 'paper', '王曉明', 'a.docx').ok === false && up(be, tk, 'g1-國語文', 'nope', '王曉明', 'a.docx').ok === false && up(be, tk, '__proto__', 'paper', '王曉明', 'a.docx').ok === false);
  check('沒帶參數', be.post('upload', [tk]).ok === false && be.post('upload', [tk, null]).ok === false && be.post('upload', [tk, 'x']).ok === false);
  check('沒有憑證不能上傳', up(be, 'bad', 'g1-國語文', 'paper', '王曉明', 'a.docx').expired === true);
  const n = be.env.drive.files.length;
  const weird = up(be, tk, 'g1-國語文', 'extra', '王曉明', '..\\..//evil:*?"<>|name.docx');
  check('檔名裡的路徑符號會被換掉', weird.ok && weird.status.files['g1-國語文'].extra.name === '.._..__evil_______name.docx', weird.status && weird.status.files['g1-國語文'].extra);
  const long = up(be, tk, 'g1-國語文', 'extra', '王曉明', '長'.repeat(300) + '.docx');
  check('檔名太長會截短但保留副檔名', long.ok && long.status.files['g1-國語文'].extra.name.length === 120 && /\.docx$/.test(long.status.files['g1-國語文'].extra.name));
  check('上面兩個檔都存進去了', be.env.drive.files.length === n + 2);
  be.env.lockBusy = true;
  check('同時有人在繳交：請稍候', /稍候/.test(up(be, tk, 'g1-國語文', 'paper', '王曉明', 'a.docx').error));
  be.env.lockBusy = false;
  const LEAK = /https?:|drive\.google|docs\.google|FILE\d|FOLDER\d|BOOK\d|_v\d_/;
  const replies = {
    status: be.post('status', [tk]),
    login: be.login(),
    upload: up(be, tk, 'g2-國語文', 'paper', '李大華', '二年級國語.docx'),
    mark: mark(be, tk, 'g2-國語文', 'check', '李大華', true),
    note: be.post('note', [tk, { paperId: 'g2-國語文', teacher: '李大華', text: '備註' }])
  };
  Object.keys(replies).forEach(k => {
    const st = JSON.stringify(replies[k]);
    check('回給網頁的資料沒有任何連結與雲端檔名（' + k + '）', replies[k].ok === true && !LEAK.test(st), st.match(/https?:[^"]*|_v\d_[^"]*|(FILE|FOLDER|BOOK)\d+/));
    check('每個項目只有白名單欄位（' + k + '）', Object.keys(replies[k].status.files).every(pid => Object.keys(replies[k].status.files[pid]).every(sid => {
      const keys = Object.keys(replies[k].status.files[pid][sid]).sort().join();
      return keys === 'at,by,hard' || keys === 'at,by,name,size,v';
    })));
  });
  check('沒有引發程式錯誤', be.errors.length === 0, be.errors);

  const small = makeBackend().seed(cfgWith({ '單檔上限MB': '1' }));
  const tk2 = small.login().token;
  const big = Buffer.alloc(1024 * 1024 + 10, 65).toString('base64');
  check('超過單檔上限不收', /超過 1 MB/.test(up(small, tk2, 'g1-國語文', 'paper', '王曉明', 'big.docx', big).error) && small.env.drive.files.length === 0);
  const ok1mb = Buffer.alloc(1024 * 1024, 65).toString('base64');
  const r1 = up(small, tk2, 'g1-國語文', 'paper', '王曉明', 'ok.docx', ok1mb);
  check('剛好 1 MB 可以', r1.ok && r1.status.files['g1-國語文'].paper.size === '1.0 MB', r1.error);
});

group('紙本項目打勾', () => {
  const be = makeBackend().seed();
  be.ctx.setup();
  const tk = be.login().token;
  const a = mark(be, tk, 'g1-國語文', 'check', '王曉明', true);
  const e = a.ok && a.status.files['g1-國語文'].check;
  check('命題老師勾「命題自我檢核表」', a.ok && e.hard === true && e.by === '王曉明' && /^\d{4}-\d{2}-\d{2} /.test(e.at) && !('name' in e), a);
  const rows = () => be.sheet('繳交紀錄').length;
  const n = rows();
  check('重複打勾不會多一筆紀錄', mark(be, tk, 'g1-國語文', 'check', '王曉明', true).ok && rows() === n);
  const off = mark(be, tk, 'g1-國語文', 'check', '王曉明', false);
  check('取消勾選', off.ok && !off.status.files['g1-國語文'].check && rows() === n + 1);
  check('重複取消不會多一筆紀錄', mark(be, tk, 'g1-國語文', 'check', '王曉明', false).ok && rows() === n + 1);
  check('審題老師勾「審題表」', mark(be, tk, 'g1-國語文', 'review', '李大華', true).status.files['g1-國語文'].review.by === '李大華');
  check('命題老師也可以替這份試卷勾「審題表」', mark(be, tk, 'g1-數學', 'review', '王曉明', true).ok === true);
  check('不是這份試卷的老師不能勾', mark(be, tk, 'g1-國語文', 'check', '陳小美', true).ok === false);
  check('電子檔項目不能用打勾的', mark(be, tk, 'g1-國語文', 'paper', '王曉明', true).ok === false && mark(be, tk, 'g1-國語文', 'audio', '王曉明', true).ok === false);
  check('done 必須是 true 或 false', mark(be, tk, 'g1-國語文', 'check', '王曉明', 'yes').ok === false && mark(be, tk, 'g1-國語文', 'check', '王曉明', 1).ok === false && be.post('mark', [tk, {}]).ok === false);
  check('沒有憑證不能勾', mark(be, 'bad', 'g1-國語文', 'check', '王曉明', true).expired === true);
  check('打勾不會產生任何檔案', be.env.drive.files.length === 0);
  const log = be.sheet('繳交紀錄');
  check('紀錄寫明紙本', log[1][7] === '（紙本）已放教務組桌上' && log[1][9] === '紙本' && log[2][7] === '（紙本）取消勾選', log.slice(1, 3));
  // 有人手動在紀錄裡補了一筆「上傳」到紙本項目：不算數
  be.env.type(be.book(), '繳交紀錄', [['2027-01-01 08:00:00', 'g2-國語文', '二年級', '國語文', 'check', '命題自我檢核表', '李大華', 'x.docx', 'y.docx', '12 KB', '1', 'https://example.com']], log.length + 1);
  check('紙本項目只認打勾的紀錄', !(be.post('status', [tk]).status.files['g2-國語文'] || {}).check);
  // 四個必交項目都完成
  up(be, tk, 'g2-國語文', 'paper', '李大華', '試卷.docx'); up(be, tk, 'g2-國語文', 'answer', '李大華', '解答.docx');
  mark(be, tk, 'g2-國語文', 'check', '李大華', true); mark(be, tk, 'g2-國語文', 'review', '王曉明', true);
  const sum = be.sheet('進度總表');
  const row = sum.find(r => r[0] === '二年級' && r[1] === '國語文');
  check('進度總表：四項都到齊', row[11] === '4 / 4　已交齊', row);
  check('進度總表：電子檔是可以點的連結', typeof row[5] === 'object' && /^=HYPERLINK\("https:\/\/drive\.google\.com\/file\/d\/FILE\d+\/view\?usp=drivesdk","✓ 二年級_國語文_試卷_李大華_v1_\d{4}-\d{4}\.docx"\)$/.test(row[5].f) && row[5].v.startsWith('✓ 二年級_國語文_試卷'), row[5]);
  check('進度總表：紙本寫誰在什麼時候放的', /^✓ 已放桌上（李大華　\d\d-\d\d \d\d:\d\d）$/.test(row[7]) && /^✓ 已放桌上（王曉明/.test(row[8]), [row[7], row[8]]);
  check('進度總表下方有更新時間與說明', sum[sum.length - 1][0].startsWith('更新時間：') && sum.length === 11, sum[sum.length - 1]);
  check('沒有引發程式錯誤', be.errors.length === 0, be.errors);
});

group('印製備註', () => {
  const be = makeBackend().seed();
  be.ctx.setup();
  const tk = be.login().token;
  const note = (paperId, teacher, text) => be.post('note', [tk, { paperId, teacher, text }]);
  check('命題老師寫備註', note('g1-國語文', '王曉明', '需彩色，35 份').status.notes['g1-國語文'] === '需彩色，35 份');
  check('像公式的內容照原樣存成文字', note('g1-數學', '王曉明', '=HYPERLINK("http://evil","x")').status.notes['g1-數學'] === '=HYPERLINK("http://evil","x")');
  ['+1+1', '-2', '@SUM(A1)', '2027-01-05', '4 / 4', '00123', '中間有\'引號'].forEach(t =>
    check('備註原樣保存：' + t, note('g1-數學', '王曉明', t).status.notes['g1-數學'] === t));
  check('開頭的 \' 會去掉（它在試算表裡是「當成文字」的記號）', note('g1-數學', '王曉明', "''引號開頭").status.notes['g1-數學'] === '引號開頭');
  const sh = be.sheet('印製備註');
  check('同一份試卷只留一列', sh.length === 3, sh);
  check('試算表裡的備註是文字不是公式', sh.every(r => r.every(c => typeof c === 'string')), sh);
  check('換行與控制字元變成空白、最多 300 字', note('g1-國語文', '王曉明', 'a\nb\tc' + 'x'.repeat(400)).status.notes['g1-國語文'].length === 300 && note('g1-國語文', '王曉明', 'a\nb\u0000c').status.notes['g1-國語文'] === 'a b c');
  check('清空備註', note('g1-國語文', '王曉明', '').status.notes['g1-國語文'] === '');
  check('不是這份試卷的老師不能寫', note('g1-國語文', '陳小美', 'x').ok === false);
  check('沒有憑證不能寫', be.post('note', ['bad', { paperId: 'g1-國語文', teacher: '王曉明', text: 'x' }]).expired === true);
  note('g1-數學', '王曉明', '=1+1');
  const row = be.sheet('進度總表').find(r => r[0] === '一年級' && r[1] === '數學');
  check('進度總表裡的備註也是文字', row[12] === '=1+1', row[12]);
});

group('試算表不會被自動轉換', () => {
  const be = makeBackend().seed();
  be.ctx.setup();
  const tk = be.login().token;
  up(be, tk, 'g1-國語文', 'paper', '王曉明', '2027-01-05.docx');
  up(be, tk, 'g1-國語文', 'answer', '王曉明', '=cmd.docx');
  up(be, tk, 'g1-國語文', 'extra', '王曉明', '123.pdf', PDF);
  mark(be, tk, 'g1-國語文', 'check', '王曉明', true);
  be.post('note', [tk, { paperId: 'g1-國語文', teacher: '王曉明', text: '12/25' }]);
  const kinds = be.env.parseLog.map(p => p.kind + '@' + p.sheet);
  check('被解讀成數字或日期的寫入：0 筆', be.env.parseLog.filter(p => p.kind !== 'formula').length === 0, be.env.parseLog.filter(p => p.kind !== 'formula'));
  check('公式只出現在進度總表，而且都是雲端硬碟連結', be.env.parseLog.length > 0 && be.env.parseLog.every(p => p.kind === 'formula' && p.sheet === '進度總表' && /^=HYPERLINK\("https:\/\/drive\.google\.com\/file\/d\//.test(p.input)), kinds);
  const log = be.sheet('繳交紀錄');
  check('繳交紀錄每一格都是文字', log.every(r => r.every(c => typeof c === 'string')), log);
  check('時間是 yyyy-MM-dd HH:mm:ss 的文字', log.slice(1).every(r => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(r[0])));
  const st = be.post('status', [tk]).status.files['g1-國語文'];
  check('像日期、公式、數字的檔名都原樣保存', st.paper.name === '2027-01-05.docx' && st.answer.name === '=cmd.docx' && st.extra.name === '123.pdf', st);
  const sum = be.sheet('進度總表').find(r => r[0] === '一年級' && r[1] === '國語文');
  check('進度總表「3 / 4」是文字', sum[11] === '3 / 4', sum[11]);

  // 假設試算表「不會」把開頭的 ' 吃掉：整個流程仍然要正常
  const keep = makeBackend({ keepApostrophe: true }).seed();
  keep.ctx.setup();
  const tk2 = keep.login().token;
  const a = up(keep, tk2, 'g1-國語文', 'paper', '王曉明', 'a.docx'), b = up(keep, tk2, 'g1-國語文', 'paper', '王曉明', 'b.docx');
  mark(keep, tk2, 'g1-國語文', 'check', '王曉明', true);
  keep.post('note', [tk2, { paperId: 'g1-國語文', teacher: '王曉明', text: '備註' }]);
  const ks = keep.post('status', [tk2]).status;
  check('即使 \' 被當成一般字元保存，狀態仍然正確', a.version === 1 && b.version === 2 && ks.files['g1-國語文'].paper.name === 'b.docx' && ks.files['g1-國語文'].paper.v === 2 && ks.files['g1-國語文'].check.hard === true && ks.notes['g1-國語文'] === '備註' && /^\d{4}-/.test(ks.files['g1-國語文'].paper.at), ks);
  check('取消勾選也正確', !mark(keep, tk2, 'g1-國語文', 'check', '王曉明', false).status.files['g1-國語文'].check);

  // 紀錄超出事先設成純文字的列數（新增的列沒有格式）
  const tiny = makeBackend({ maxRowsFor: { '繳交紀錄': 2, '印製備註': 1 } }).seed();
  tiny.ctx.setup();
  const tk3 = tiny.login().token;
  for (let i = 0; i < 4; i++) up(tiny, tk3, 'g1-國語文', 'paper', '王曉明', '00' + i + '.docx');
  tiny.post('note', [tk3, { paperId: 'g1-國語文', teacher: '王曉明', text: '007' }]);
  tiny.post('note', [tk3, { paperId: 'g1-數學', teacher: '王曉明', text: '1/2' }]);
  const ts = tiny.post('status', [tk3]).status;
  check('超出純文字格式範圍的列也不會被轉換', ts.files['g1-國語文'].paper.v === 4 && ts.files['g1-國語文'].paper.name === '003.docx' && ts.notes['g1-國語文'] === '007' && ts.notes['g1-數學'] === '1/2' && tiny.env.parseLog.every(p => p.kind === 'formula'), ts);

  // 教務組把時間欄改成日期格式、版次改成數字
  const edited = makeBackend().seed();
  edited.ctx.setup();
  edited.env.type(edited.book(), '繳交紀錄', [[new Date('2027-01-03T06:05:09Z'), 'g1-國語文', '一年級', '國語文', 'paper', '試卷', '王曉明', 'a.docx', 's.docx', '12 KB', 3, 'https://drive.google.com/file/d/X/view']], 2);
  const es = edited.login().status.files['g1-國語文'].paper;
  check('時間欄變成日期值、版次變成數字也讀得懂', es.at === '2027-01-03 14:05:09' && es.v === 3, es);
  check('下一次上傳接著編第 4 版', up(edited, edited.login().token, 'g1-國語文', 'paper', '王曉明', 'b.docx').version === 4);
});

group('教務組的選單功能', () => {
  const be = makeBackend().seed();
  be.ctx.onOpen();
  check('選單有四個功能', be.env.menus.length === 1 && be.env.menus[0].name === '試卷繳交' && be.env.menus[0].added && be.env.menus[0].items.map(i => i[1]).join() === 'setup,showFolder,refreshSummary,startNewExam', be.env.menus);
  check('選單指到的函式都存在', be.env.menus[0].items.every(i => typeof be.ctx[i[1]] === 'function'));
  be.ctx.setup();
  be.ctx.showFolder();
  const firstFolder = be.env.props.FOLDER_ID;
  check('開啟收件資料夾的對話框有連結', be.env.dialogs[0].html.includes('https://drive.google.com/drive/folders/' + firstFolder), be.env.dialogs[0]);
  const tk = be.login().token;
  up(be, tk, 'g1-國語文', 'paper', '王曉明', 'a.docx');
  mark(be, tk, 'g1-國語文', 'check', '王曉明', true);
  be.post('note', [tk, { paperId: 'g1-國語文', teacher: '王曉明', text: '備註' }]);
  be.ctx.refreshSummary();
  check('重新整理進度總表', be.sheet('進度總表')[1][5].v.startsWith('✓ '));

  be.env.alertAnswer = 'NO';
  be.ctx.startNewExam();
  check('開始新評量：按「否」什麼都不變', be.env.props.FOLDER_ID === firstFolder && be.sheet('繳交紀錄').length === 3);
  be.env.alertAnswer = 'YES';
  be.ctx.startNewExam();
  const names = be.book().getSheets().map(s => s.getName());
  check('開始新評量：舊紀錄改名封存', names.filter(n => /^繳交紀錄_封存_\d{8}-\d{4}$/.test(n)).length === 1 && names.filter(n => /^印製備註_封存_/.test(n)).length === 1, names);
  check('新的紀錄分頁是空的', be.sheet('繳交紀錄').length === 1 && be.sheet('印製備註').length === 1);
  const st = be.post('status', [tk]);
  check('老師看到的狀態清空、登入仍有效', st.ok && Object.keys(st.status.files).length === 0 && Object.keys(st.status.notes).length === 0, st.status);
  check('舊檔案還在', be.env.drive.files.length === 1 && be.env.props.FOLDER_ID === undefined);
  be.env.type(be.book(), '設定', [['收件資料夾名稱', '下一次評量的資料夾']], 10);
  up(be, tk, 'g1-國語文', 'paper', '王曉明', 'b.docx');
  check('下一次上傳放進新的收件資料夾，版次從 1 開始', be.env.props.FOLDER_ID !== firstFolder && be.env.drive.files[1].path.startsWith('下一次評量的資料夾/一年級/') && /_v1_/.test(be.env.drive.files[1].name), be.env.drive.files[1].path);

  const cur = be.env.props.FOLDER_ID;
  be.env.drive.folders[cur].trashed = true;
  up(be, tk, 'g1-國語文', 'answer', '王曉明', 'c.docx');
  check('收件資料夾被丟進垃圾桶：自動建立新的', be.env.props.FOLDER_ID !== cur && be.env.drive.files[2].folderId !== be.env.drive.files[1].folderId);
  be.env.props.FOLDER_ID = 'NOPE';
  check('收件資料夾的編號失效：自動建立新的', up(be, tk, 'g1-數學', 'paper', '王曉明', 'd.docx').ok === true && be.env.props.FOLDER_ID !== 'NOPE');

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
  const tk = be.login().token;
  check('命題與審題是同一位', mark(be, tk, 'g4-國語文', 'review', '同一人', true).ok === true);
  check('領域寫「英語」也有聽力音檔', up(be, tk, 'g4-英語', 'audio', '英語甲', 'a.mp3', MP3).ok === true);
  be.post('note', [tk, { paperId: 'g4-國語文', teacher: '同一人', text: '先寫一筆' }]);
  be.book().deleteSheet(be.book().getSheetByName('印製備註'));
  be.book().deleteSheet(be.book().getSheetByName('進度總表'));
  check('分頁被刪掉會自動重建', be.post('note', [tk, { paperId: 'g4-國語文', teacher: '同一人', text: 'x' }]).status.notes['g4-國語文'] === 'x' && be.sheet('進度總表')[0][0] === '年級');
  // 進度總表畫不出來（例如分頁被保護）：老師的繳交照樣成功，細節只留在執行紀錄
  const realSummary = be.ctx.rebuildSummary_;
  be.ctx.rebuildSummary_ = function () { throw new Error('SUMMARY-DETAIL https://docs.google.com/spreadsheets/d/XYZ'); };
  const r1 = up(be, tk, 'g4-國語文', 'paper', '同一人', 'a.docx');
  check('進度總表重畫失敗不影響上傳', r1.ok === true && r1.version === 1 && r1.status.files['g4-國語文'].paper.name === 'a.docx' && !/SUMMARY|docs\.google/.test(JSON.stringify(r1)) && be.errors.length === 1 && /SUMMARY-DETAIL/.test(be.errors[0]), [r1.ok, be.errors]);
  const r2 = mark(be, tk, 'g4-國語文', 'check', '同一人', true);
  check('進度總表重畫失敗不影響打勾', r2.ok === true && r2.status.files['g4-國語文'].check.hard === true && be.errors.length === 2);
  be.ctx.rebuildSummary_ = realSummary; be.errors.length = 0;
  // 程式內部出錯時：只回一句話，細節留在執行紀錄
  const realLog = be.ctx.logSheet_;
  be.ctx.logSheet_ = function () { throw new Error('SECRET-DETAIL https://docs.google.com/spreadsheets/d/XYZ'); };
  const r = up(be, tk, 'g4-國語文', 'answer', '同一人', 'b.docx');
  check('程式出錯時不把細節回給網頁', r.ok === false && /系統暫時無法處理/.test(r.error) && !/SECRET|docs\.google/.test(JSON.stringify(r)) && be.errors.length === 1 && /SECRET-DETAIL/.test(be.errors[0]), r);
  be.ctx.logSheet_ = realLog; be.errors.length = 0;
  check('出錯的那一次沒有留下半筆紀錄', !be.sheet('繳交紀錄').some(row => row[7] === 'b.docx') && be.post('status', [tk]).status.files['g4-國語文'].answer === undefined);
  // 教務組的雲端硬碟滿了：老師看到可以處理的說明，沒有留下紀錄
  be.env.drive.full = true;
  const before = be.env.drive.files.length;
  const rf = up(be, tk, 'g4-國語文', 'answer', '同一人', 'full.docx');
  check('雲端硬碟存不進去時有清楚的說明', rf.ok === false && /沒有存進教務組的雲端硬碟（可能是空間不足）/.test(rf.error) && !/配額|模擬|drive\.google/.test(JSON.stringify(rf)) && be.errors.length === 1 && /配額/.test(be.errors[0]), rf);
  check('存不進去的那一次沒有檔案也沒有紀錄', be.env.drive.files.length === before && !be.sheet('繳交紀錄').some(row => row[7] === 'full.docx'));
  be.env.drive.full = false; be.errors.length = 0;
  check('空間清出來以後可以再上傳，版次照舊從 1 開始', (r0 => r0.ok === true && r0.version === 1)(up(be, tk, 'g4-國語文', 'answer', '同一人', 'ok.docx')));
  // 教務組把分頁的欄刪到剩很少：讀取不會出錯，總表會自己把欄補回來
  be.book().getSheetByName('命審題名單').maxCols = 3;
  be.book().getSheetByName('設定').maxCols = 2;
  be.book().getSheetByName('進度總表').maxCols = 4;
  be.book().getSheetByName('進度總表').maxRows = 2;
  const narrow = be.post('status', [tk]);
  check('名單只剩三欄也讀得到（審題教師當成沒填）', narrow.ok === true && narrow.config.papers.length === 2 && narrow.config.papers.every(p => p.reviewer === ''), narrow.config && narrow.config.papers);
  const r3 = up(be, tk, 'g4-國語文', 'answer', '同一人', 'c.pdf', PDF);
  check('總表的欄、列不夠時自己補上', r3.ok === true && be.errors.length === 0 && be.sheet('進度總表')[0].length === 13 && be.sheet('進度總表').length >= 4, [r3.ok, be.errors, be.sheet('進度總表')[0]]);
});

console.log('\n後端測試：' + pass + ' 項通過' + (fail ? '，' + fail + ' 項沒過：\n  - ' + failed.join('\n  - ') : '，全部通過'));
process.exit(fail ? 1 : 0);
