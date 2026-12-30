// 後端測試：作業繳交（Homework.gs）與 LINE 通知（Notify.gs），和試卷繳交（Code.gs）放在同一個模擬的專案裡執行。
// 執行：node tests/backend.test.js　　測試資料全部是假的。
const { makeHw, HW_CONFIG_OPEN, HW_CONFIG, HW_ROSTER, ADMIN, pwFor } = require('./harness.js');

let pass = 0, fail = 0;
const failed = [];
function check(name, cond, detail) {
  if (cond) { pass++; return; }
  fail++; failed.push(name);
  console.log('  ✗ ' + name + (detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
function group(name, fn) { console.log('• ' + name); fn(); }
const save = (be, token, id, done, miss, note, extra) => be.hw('save', [token, Object.assign({ id, done, miss: miss || {}, note: note || '' }, extra || {})]);
const status = (be, token) => be.hw('status', [token]);
const TOKEN = 'A'.repeat(172), UID = 'U' + '0123456789abcdef'.repeat(2);
const lineSet = (be, tk, over) => be.post('admin', [tk, Object.assign({ op: 'line', act: 'set', token: TOKEN, to: UID, app: 'exam', site: 'https://example.github.io/teachers/exam-papers/' }, over || {})]);
const lastPush = be => { const f = be.env.fetches[be.env.fetches.length - 1]; return f ? JSON.parse(f.payload) : null; };

group('第一次設定', () => {
  const be = makeHw({ seed: false });
  const before = be.hw('login');
  check('還沒執行 hwSetup：作業繳交顯示準備中，不給姓名', before.ok === false && !before.names && /準備中/.test(before.error), before);
  const msg0 = be.ctx.hwSetup();
  check('hwSetup 建立另一份試算表，記在指令碼屬性', !!be.hwBook() && be.hwBook() !== be.book() && /作業繳交_資料表/.test(be.hwBook().getName()), be.env.props.HW_SHEET_ID);
  check('建立四個分頁，沒有留下空白的預設分頁', be.hwBook().getSheets().map(s => s.getName()).join() === '設定,繳交名單,進度總表,繳交紀錄', be.hwBook().getSheets().map(s => s.getName()));
  check('名單還沒填：說明還要補什麼', /繳交名單」還沒有資料/.test(msg0) && /繳交期限還沒填/.test(msg0) && /抽查名稱還沒填/.test(msg0), msg0);
  const empty = be.hw('login');
  check('名單還沒填：可以開啟，但沒有姓名', empty.ok === true && empty.names.length === 0 && empty.open === true, empty);
  const msg = be.hwSeed();
  check('填好以後：設定完成，8 項作業、5 位老師', /^設定完成。/.test(msg) && /8 項作業、5 位老師（已經設定個人密碼 0 位）/.test(msg), msg);
  check('只教作業、不在命審題名單上的老師，補進「老師登入」分頁（尚未設定）', (r => r && r[1] === '尚未設定' && r[3] === '')(be.sheet('老師登入').find(r => r[0] === '趙科任')), be.sheet('老師登入'));
  const rowsA = be.sheet('老師登入').length;
  be.ctx.hwSetup(); be.ctx.hwSetup();
  check('重複執行 hwSetup 不會重複加人，也不會再建一份試算表', be.sheet('老師登入').length === rowsA && be.env.created.length === 1, [be.sheet('老師登入').length, be.env.created]);
  const sum = be.hwSheet('進度總表');
  check('進度總表：一項一列，預設實交＝應交、尚未繳交', sum.length >= 9 && sum[1].join('|') === '一甲|習作|國語習作|王曉明|2|2|||尚未繳交' && sum[7].slice(0, 6).join('|') === '五甲|習作|社會習作|林志豪|6|6', sum[1]);
  check('沒有任何一格被試算表自動轉換（數字、日期都照文字存）', be.env.parseLog.length === 0, be.env.parseLog);
  check('試卷繳交的試算表沒有多出作業的分頁', be.book().getSheets().map(s => s.getName()).join() === '設定,命審題名單,進度總表,繳交紀錄,印製備註,老師登入', be.book().getSheets().map(s => s.getName()));
});

group('繳交名單的各種寫法', () => {
  const be = makeHw({ seed: false });
  be.hwSeed(HW_CONFIG, [
    ['班級', '類別', '項目', '繳交教師', '應交本數', '座號（可留白）'],
    ['二甲', '習作', '國語習作', '王曉明 老師', 3, ''],
    ['二甲', '', '數學考卷', '王曉明', '', '1-3、5'],
    ['二甲', '習作', '國語習作', '李大華', '3', ''],
    ['', '習作', '生活習作', '李大華', '3', ''],
    ['二甲', '習作', '生活習作', '', '3', ''],
    ['二甲', '習作', '英語習作', '陳小美', '', ''],
    ['四甲', '習作', '自然習作', '林志豪', '５', '']
  ]);
  const cfg = status(be, be.hwAs('王曉明')).config;
  check('多打的「老師」去掉；數字格式的本數也讀得到', cfg.items[0].teacher === '王曉明' && cfg.items[0].count === 3 && cfg.items[0].seats.join() === '1,2,3', cfg.items[0]);
  check('座號寫 1-3、5：應交本數跟著座號算（4 本）；類別留白時看項目名稱', cfg.items[1].seats.join() === '1,2,3,5' && cfg.items[1].count === 4 && cfg.items[1].kind === '考卷', cfg.items[1]);
  check('同一班同一個項目重複：取第一列；缺班級、缺教師、沒有本數也沒有座號的列略過', cfg.items.map(i => i.id).join() === '二甲|國語習作,二甲|數學考卷,四甲|自然習作', cfg.items.map(i => i.id));
  check('全形數字的本數', cfg.items[2].count === 5);
  const be2 = makeHw({ seed: false });
  be2.hwSeed([['項目', '內容', '說明'], ['學校名稱', '測試國民小學', ''], ['學期', '', ''], ['抽查名稱', '第2次作業抽查', ''], ['繳交期限', '116/1/14', ''], ['登入有效小時', '999', '']]);
  const c2 = status(be2, be2.hwAs('李大華')).config;
  check('繳交期限寫民國年也可以；登入有效小時超過上限時取上限', c2.deadline === '2027-01-14', c2.deadline);
});

group('登入：和試卷繳交同一組個人密碼', () => {
  const be = makeHw();
  const first = be.hw('login');
  check('第一步：不用密碼，列出作業名單上的老師與「設定了沒有」', first.ok === true && first.open === true && first.names.map(n => n.name).join() === '王曉明,李大華,陳小美,林志豪,趙科任' && first.names.every(n => n.set === false && Object.keys(n).sort().join() === 'name,set') && /^HL:\d+:/.test(first.lobby), first);
  check('第一步沒有任何繳交資料', !first.config && !first.status && !first.token);
  const weak = be.hw('enter', [first.lobby, { name: '李大華', password: '123456', create: true }]);
  check('太容易猜的密碼：請他換一組', weak.ok === false && weak.weak === true && !weak.token, weak);
  const made = be.hw('enter', [first.lobby, { name: '李大華', password: pwFor('李大華'), create: true }]);
  check('第一次使用：設定個人密碼後進入，身分是自己', made.ok === true && made.me === '李大華' && /^H:\d+:/.test(made.token) && made.config.round === '第2次作業抽查' && !('admin' in made), [made.ok, made.me]);
  check('密碼存在試卷繳交那一份的「老師登入」分頁（只有驗證碼）', (r => r[1] === '已設定' && /^v1\$/.test(r[3]) && r[3].indexOf(pwFor('李大華')) < 0)(be.sheet('老師登入').find(r => r[0] === '李大華')));
  const examIn = be.enter('李大華', { lobby: be.login('').lobby });
  check('同一組密碼可以登入試卷繳交', examIn.ok === true && examIn.me === '李大華', examIn.error);
  be.as('陳小美');
  const viaExam = be.hw('enter', [be.hw('login').lobby, { name: '陳小美', password: pwFor('陳小美') }]);
  check('在試卷繳交設定的密碼，作業繳交直接可以用', viaExam.ok === true && viaExam.me === '陳小美' && be.hw('login').names.find(n => n.name === '陳小美').set === true, viaExam.error);
  const again = be.hw('enter', [be.hw('login').lobby, { name: '陳小美', password: 'another-pw-8642', create: true }]);
  check('已經設定過的姓名不能再「設定」一次（說明是同一組）', again.ok === false && again.taken === true && !again.token && /同一組/.test(again.error) && be.hw('enter', [be.hw('login').lobby, { name: '陳小美', password: pwFor('陳小美') }]).ok === true, again);
  const wrong = be.hw('enter', [be.hw('login').lobby, { name: '陳小美', password: 'not-this-one-11' }]);
  check('密碼不對：進不去', wrong.ok === false && !wrong.token && /不正確/.test(wrong.error), wrong);
  const notHere = be.hw('enter', [be.hw('login').lobby, { name: '張雅婷', password: pwFor('張雅婷'), create: true }]);
  check('不在作業名單上的老師（只在命審題名單）：不能登入作業繳交', notHere.ok === false && !notHere.token && /名單上沒有/.test(notHere.error), notHere);
  check('沒有第一步的憑證、或拿試卷繳交第一步的憑證：都不行', be.hw('enter', ['', { name: '陳小美', password: pwFor('陳小美') }]).expired === true && be.hw('enter', [be.login('').lobby, { name: '陳小美', password: pwFor('陳小美') }]).expired === true);
  check('還沒設定的姓名直接輸入密碼：請他先設定', be.hw('enter', [be.hw('login').lobby, { name: '林志豪', password: pwFor('林志豪') }]).unset === true);
  // 憑證不能互用
  const hwTk = made.token, examTk = examIn.token;
  check('作業繳交的憑證不能用在試卷繳交，反過來也不行', be.post('status', [hwTk]).expired === true && status(be, examTk).expired === true && status(be, hwTk).ok === true && be.post('status', [examTk]).ok === true);
  check('亂寫的憑證、過期的憑證', status(be, 'H:1:x:y').expired === true && status(be, '').expired === true && status(be, hwTk.replace(/^H:\d+/, 'H:1000000000000')).expired === true);
  // 錯太多次：這個姓名先暫停（和試卷繳交算在一起）
  for (let i = 0; i < 5; i++) be.hw('enter', [be.hw('login').lobby, { name: '陳小美', password: 'bad-' + i + '-pw-zz' }]);
  const paused = be.hw('enter', [be.hw('login').lobby, { name: '陳小美', password: pwFor('陳小美') }]);
  check('同一個姓名密碼錯 5 次：先暫停，兩個網頁都一樣', paused.locked === true && be.enter('陳小美', { lobby: be.login('').lobby }).locked === true && be.hw('enter', [be.hw('login').lobby, { name: '李大華', password: pwFor('李大華') }]).ok === true, paused);
  // 教務組重設
  be.env.promptAnswer = { button: 'OK', text: '李大華' }; be.ctx.resetTeacherPassword();
  check('教務組在試算表重設以後：作業繳交的憑證也失效，下次登入重新設定', status(be, hwTk).expired === true && be.hw('login').names.find(n => n.name === '李大華').set === false);
});

group('打勾、未交學生與原因', () => {
  const be = makeHw();
  const tk = be.hwAs('陳小美'), other = be.hwAs('李大華');
  const st0 = status(be, tk);
  check('一開始：只有自己的兩項，都還沒打勾', st0.ok === true && Object.keys(st0.status).join() === '三甲|英語習作,三甲|英語考卷' && Object.keys(st0.status).every(k => st0.status[k].done === false && st0.status[k].at === '') && st0.config.items.length === 8 && st0.config.reasons.indexOf('請假') >= 0, st0.status);
  const a = save(be, tk, '三甲|英語習作', true);
  check('打勾：記下已放桌上與時間', a.ok === true && a.status['三甲|英語習作'].done === true && /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(a.status['三甲|英語習作'].at) && JSON.stringify(a.status['三甲|英語習作'].miss) === '{}', a.status);
  const log1 = be.hwSheet('繳交紀錄');
  check('繳交紀錄多一列：誰、哪一項、應交 8 實交 8', log1.length === 2 && log1[1].slice(1, 9).join('|') === '三甲|英語習作|三甲|習作|英語習作|陳小美|已放檔案室桌上|8|8', log1[1]);
  save(be, tk, '三甲|英語習作', true);
  check('內容沒變再存一次：不重複記錄', be.hwSheet('繳交紀錄').length === 2);
  const b = save(be, tk, '三甲|英語習作', true, { '3': '請假', '7': '未寫完' }, '3 號下週一補交');
  check('有學生沒交：記下座號、原因與補充說明，實交本數跟著算', b.ok === true && b.status['三甲|英語習作'].miss['3'] === '請假' && b.status['三甲|英語習作'].note === '3 號下週一補交' && (r => r[6] === '更新未交學生或補充說明' && r[8] === '6' && r[9] === '3 號：請假；7 號：未寫完' && r[10] === '3 號下週一補交')(be.hwSheet('繳交紀錄')[2]), be.hwSheet('繳交紀錄')[2]);
  check('打勾的時間不因為後來補資料而改變', b.status['三甲|英語習作'].at === a.status['三甲|英語習作'].at);
  const sum = be.hwSheet('進度總表').find(r => r[0] === '三甲' && r[2] === '英語習作');
  check('進度總表跟著更新：實交 6、未交學生及原因、已放桌上', sum[5] === '6' && sum[6] === '3 號：請假；7 號：未寫完' && sum[7] === '3 號下週一補交' && /^✓ 已放桌上（\d\d-\d\d \d\d:\d\d）$/.test(sum[8]), sum);
  // 其他老師看到什麼
  const seen = status(be, other);
  check('其他老師只看得到「交了沒有」，看不到未交座號、原因、補充說明、時間', JSON.stringify(seen.status['三甲|英語習作']) === '{"on":true}' && !/請假|未寫完|下週一補交|\d{4}-\d\d-\d\d/.test(JSON.stringify(seen.status)) && Object.keys(seen.status).sort().join() === '三甲|國語習作,三甲|英語習作', seen.status);
  // 擋下不合規定的內容
  check('別人的項目不能登記', save(be, other, '三甲|英語習作', false).ok === false && /陳小美 老師登記/.test(save(be, other, '三甲|英語習作', false).error) && status(be, tk).status['三甲|英語習作'].done === true);
  check('名單上沒有的項目', save(be, tk, '九甲|不存在', true).ok === false);
  check('done 不是 true／false', be.hw('save', [tk, { id: '三甲|英語考卷', done: 'yes' }]).ok === false && be.hw('save', [tk, { id: '三甲|英語考卷' }]).ok === false);
  check('名單上沒有的座號、不認得的原因、不是物件的 miss：整筆不存', save(be, tk, '三甲|英語考卷', true, { '9': '請假' }).ok === false && save(be, tk, '三甲|英語考卷', true, { '3': '<b>自己寫的</b>' }).ok === false && be.hw('save', [tk, { id: '三甲|英語考卷', done: true, miss: ['請假'] }]).ok === false && status(be, tk).status['三甲|英語考卷'].done === false && be.hwSheet('繳交紀錄').every(r => r[4] !== '英語考卷'), status(be, tk).status);
  const longNote = save(be, tk, '三甲|英語考卷', false, {}, '=HYPERLINK("http://x")' + '字'.repeat(300));
  check('補充說明最多 200 個字，寫進試算表不會變成公式', longNote.ok === true && longNote.status['三甲|英語考卷'].note.length === 200 && be.env.parseLog.length === 0, [longNote.status['三甲|英語考卷'].note.length, be.env.parseLog]);
  // 取消打勾
  const c = save(be, tk, '三甲|英語習作', false, { '3': '請假', '7': '未寫完' }, '3 號下週一補交');
  check('取消打勾：回到尚未繳交，未交學生的紀錄留著', c.status['三甲|英語習作'].done === false && c.status['三甲|英語習作'].at === '' && c.status['三甲|英語習作'].miss['7'] === '未寫完' && !status(be, other).status['三甲|英語習作'] && be.hwSheet('進度總表').find(r => r[2] === '英語習作')[8] === '尚未繳交');
  // 有空號的班
  const lin = be.hwAs('林志豪');
  check('座號有空號的班：只接受名單上的座號', save(be, lin, '五甲|社會習作', true, { '3': '請假' }).ok === false && save(be, lin, '五甲|社會習作', true, { '7': '遺失' }).ok === true && be.hwSheet('進度總表').find(r => r[2] === '社會習作')[5] === '5');
  // 教務組把座號從名單拿掉以後
  const idx = be.hwSheet('繳交名單').findIndex(r => r[2] === '社會習作');
  be.env.type(be.hwBook(), '繳交名單', [['1,2,4,5,6']], idx + 1, 6);
  const trimmed = status(be, lin);
  check('名單改了（少了 7 號）：原本記的 7 號不再算', trimmed.config.items.find(i => i.id === '五甲|社會習作').count === 5 && JSON.stringify(trimmed.status['五甲|社會習作'].miss) === '{}');
  check('整個過程沒有任何一格被試算表自動轉換', be.env.parseLog.length === 0, be.env.parseLog);
  check('登出、登入後狀態還在（都讀自試算表）', status(be, be.hwAs('陳小美')).status['三甲|英語考卷'].note.length === 200);
});

group('全部打勾', () => {
  const be = makeHw();
  const tk = be.hwAs('王曉明'), other = be.hwAs('陳小美');
  save(be, tk, '一甲|數學習作', false, { '2': '請假' }, '下週補');
  save(be, tk, '一甲|國語考卷', true);
  const rows0 = be.hwSheet('繳交紀錄').length;
  const all = be.hw('tickAll', [tk]);
  check('一次把自己還沒打勾的都記成已放桌上（已經打勾的不重複記）', all.ok === true && all.ticked === 2 && Object.keys(all.status).every(k => all.status[k].done === true) && be.hwSheet('繳交紀錄').length === rows0 + 2, [all.ticked, be.hwSheet('繳交紀錄').length - rows0]);
  check('原本登記的未交學生與補充說明照舊', all.status['一甲|數學習作'].miss['2'] === '請假' && all.status['一甲|數學習作'].note === '下週補' && be.hwSheet('進度總表').find(r => r[2] === '數學習作')[5] === '1');
  check('別人的項目不受影響', Object.keys(status(be, other).status).filter(k => k.indexOf('三甲') === 0).every(k => !status(be, other).status[k].done));
  check('都打勾了再按一次：沒有新的紀錄', be.hw('tickAll', [tk]).ticked === 0 && be.hwSheet('繳交紀錄').length === rows0 + 2);
  check('沒有憑證不能用', be.hw('tickAll', ['']).expired === true);
});

group('管理者：登入、統計管理、代為登記', () => {
  const be = makeHw();
  const early = be.hw('adminEnter', [be.hw('login').lobby, { password: pwFor(ADMIN) }]);
  check('管理者還沒設定個人密碼：先用姓名登入一次', early.ok === false && early.unset === true && !early.token, early);
  const adminTk = be.hwAs(ADMIN), tk = be.hwAs('陳小美');
  const viaBtn = be.hw('adminEnter', [be.hw('login').lobby, { password: pwFor(ADMIN) }]);
  check('「管理者登入」：只輸入密碼，身分是管理者本人', viaBtn.ok === true && viaBtn.me === ADMIN && viaBtn.admin === true && /^H:/.test(viaBtn.token), [viaBtn.ok, viaBtn.me, viaBtn.admin]);
  check('用姓名登入的管理者一樣有管理者記號；其他老師沒有', status(be, adminTk).admin === true && !('admin' in status(be, tk)));
  check('「管理者登入」不接受別的老師的密碼、也要先有第一步的憑證', be.hw('adminEnter', [be.hw('login').lobby, { password: pwFor('陳小美') }]).ok === false && be.hw('adminEnter', ['', { password: pwFor(ADMIN) }]).expired === true);
  save(be, tk, '三甲|英語習作', true, { '2': '忘了帶' }, '明天補');
  const d = be.hw('admin', [adminTk, { op: 'data' }]);
  const it = d.adminData.items.find(i => i.id === '三甲|英語習作');
  check('統計管理：每一項的打勾時間、未交座號與原因、補充說明', d.ok === true && d.adminData.items.length === 8 && it.done === true && it.by === '陳小美' && it.miss['2'] === '忘了帶' && it.note === '明天補' && /^\d{4}-/.test(it.at), it);
  check('統計管理：每位老師的個人密碼狀態（含只教作業的老師），沒有密碼與驗證碼', d.adminData.accounts.map(a => a.name + (a.set ? '✓' : '')).join() === '王曉明✓,李大華,陳小美✓,林志豪,趙科任' && !/v1\$/.test(JSON.stringify(d)), d.adminData.accounts);
  check('統計管理：有作業繳交試算表的網址、LINE 通知的狀態（沒有金鑰）', /^https:\/\/docs\.google\.com\/spreadsheets\//.test(d.adminData.links.sheet) && d.adminData.line.installed === true && d.adminData.line.ready === false, [d.adminData.links, d.adminData.line]);
  const no = be.hw('admin', [tk, { op: 'data' }]);
  check('其他老師拿不到統計管理的資料', no.ok === false && !no.adminData && /只有管理者/.test(no.error) && be.hw('admin', ['', { op: 'data' }]).expired === true, no);
  const onBehalf = save(be, adminTk, '五甲|自然習作', true, { '1': '請假' });
  check('管理者可以代老師登記：紀錄寫是誰登記的', onBehalf.ok === true && onBehalf.adminData.items.find(i => i.id === '五甲|自然習作').done === true && be.hwSheet('繳交紀錄').slice(-1)[0][5] === ADMIN && be.hwSheet('繳交紀錄').slice(-1)[0][2] === '五甲', be.hwSheet('繳交紀錄').slice(-1)[0]);
  check('一般老師存檔的回覆不夾帶統計管理的資料', !('adminData' in save(be, tk, '三甲|英語考卷', true)));
  const rs = be.hw('admin', [adminTk, { op: 'reset', name: '陳小美' }]);
  check('管理者在作業繳交重設老師的個人密碼：兩個網頁的憑證都失效', rs.ok === true && rs.reset.was === true && status(be, tk).expired === true && be.login('').names.find(n => n.name === '陳小美').set === false, rs.reset);
  check('不能重設自己的；不認得的動作', be.hw('admin', [adminTk, { op: 'reset', name: ADMIN }]).ok === false && be.hw('admin', [adminTk, { op: 'x' }]).ok === false);
  const off = makeHw({ admin: '' });
  check('沒有指定管理者：誰都沒有管理者記號，「管理者登入」進不去', !('admin' in status(off, off.hwAs('王曉明'))) && off.hw('adminEnter', [off.hw('login').lobby, { password: pwFor('王曉明') }]).noAdmin === true);
  check('不認得的 hw 動作', be.hw('nothing').ok === false && be.post('hw.', []).ok === false);
});

group('LINE 通知：設定', () => {
  const be = makeHw();
  const tk = be.as(ADMIN), teacher = be.as('李大華');
  check('一開始：已安裝、還沒設定；狀態裡沒有金鑰', (l => l.installed === true && l.ready === false && l.on === false)(be.post('admin', [tk, { op: 'data' }]).adminData.line));
  check('不是管理者不能設定', lineSet(be, teacher).ok === false && be.env.fetches.length === 0 && !be.env.props.LINE_TOKEN);
  check('金鑰不完整、使用者 ID 格式不對：不會連到 LINE', lineSet(be, tk, { token: 'short' }).ok === false && lineSet(be, tk, { to: '@myid' }).ok === false && lineSet(be, tk, { to: 'U123' }).ok === false && be.env.fetches.length === 0);
  be.env.fetchCode = 401;
  const bad = lineSet(be, tk);
  check('LINE 不接受這一組金鑰：說明原因，不存起來', bad.ok === false && /Channel access token/.test(bad.error) && !be.env.props.LINE_TOKEN, bad);
  be.env.fetchCode = 400;
  check('LINE 不接受這個使用者 ID：說明要加好友、用 Your user ID', /Your user ID/.test(lineSet(be, tk).error) && !be.env.props.LINE_TO);
  be.env.fetchDown = true;
  check('連不上 LINE：說明，不存起來', /連不上 LINE/.test(lineSet(be, tk).error) && !be.env.props.LINE_TOKEN);
  be.env.fetchDown = false; be.env.fetchCode = 200; be.env.fetches.length = 0;
  const ok = lineSet(be, tk, { token: ' ' + TOKEN.slice(0, 80) + '\n' + TOKEN.slice(80) + ' ' });
  const f = be.env.fetches[0];
  check('貼上以後先傳一則測試訊息，LINE 收下才存', ok.ok === true && /測試訊息/.test(ok.lineMsg) && be.env.fetches.length === 1 && f.url === 'https://api.line.me/v2/bot/message/push' && f.method === 'post' && f.headers.Authorization === 'Bearer ' + TOKEN && JSON.parse(f.payload).to === UID && JSON.parse(f.payload).messages.length === 1 && be.env.props.LINE_TOKEN === TOKEN && be.env.props.LINE_TO === UID, [ok, f && f.url]);
  check('設定好以後：開啟中；還沒有定時檢查時狀態照實寫', ok.adminData.line.ready === true && ok.adminData.line.on === true && ok.adminData.line.timer === false, ok.adminData.line);
  check('程式不自己建立觸發條件（不需要「定時執行」那一項授權）', be.env.triggers.length === 0 && !/ScriptApp/.test(require('fs').readFileSync(require('path').join(__dirname, '../../exam-papers/apps-script/Notify.gs'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')));
  be.ctx.lineTick();
  check('定時檢查執行過以後：狀態寫出有定時檢查', be.post('admin', [tk, { op: 'data' }]).adminData.line.timer === true && Number(be.env.props.LINE_TICK) > 0);
  be.env.props.LINE_TICK = String(Date.now() - 20 * 60000);
  check('定時檢查超過 15 分鐘沒有執行：狀態寫出沒有', be.post('admin', [tk, { op: 'data' }]).adminData.line.timer === false);
  const all = JSON.stringify([ok, be.post('admin', [tk, { op: 'data' }]), be.post('status', [tk]), be.hw('admin', [be.hwAs(ADMIN), { op: 'data' }])]);
  check('回給網頁的資料裡沒有金鑰、沒有使用者 ID', all.indexOf(TOKEN) < 0 && all.indexOf(UID) < 0 && all.indexOf(TOKEN.slice(0, 30)) < 0);
  check('金鑰沒有寫進試算表、也沒有進執行紀錄', JSON.stringify([be.sheet('設定'), be.sheet('繳交紀錄'), be.hwSheet('設定'), be.env.logs, be.errors]).indexOf(TOKEN.slice(0, 30)) < 0);
  check('通知裡附的網址：只記 https 的一般網址', be.env.props.LINE_SITE_exam === 'https://example.github.io/teachers/exam-papers/' && (be.post('admin', [tk, { op: 'data', site: 'javascript:alert(1)' }]), be.env.props.LINE_SITE_exam === 'https://example.github.io/teachers/exam-papers/') && (be.hw('admin', [be.hwAs(ADMIN), { op: 'data', site: 'https://example.github.io/teachers/homework-submit/' }]), be.env.props.LINE_SITE_hw === 'https://example.github.io/teachers/homework-submit/'), [be.env.props.LINE_SITE_exam, be.env.props.LINE_SITE_hw]);
  be.env.fetches.length = 0;
  const t = be.post('admin', [tk, { op: 'line', act: 'test' }]);
  check('傳測試訊息', t.ok === true && be.env.fetches.length === 1 && /測試訊息/.test(lastPush(be).messages[0].text));
  const off = be.post('admin', [tk, { op: 'line', act: 'off' }]);
  check('暫停：不再通知；金鑰留著', off.adminData.line.on === false && off.adminData.line.ready === true && be.env.props.LINE_TOKEN === TOKEN);
  const on = be.post('admin', [tk, { op: 'line', act: 'on' }]);
  check('恢復', on.adminData.line.on === true);
  const clr = be.post('admin', [tk, { op: 'line', act: 'clear' }]);
  check('移除設定：金鑰、使用者 ID 都清掉', clr.adminData.line.ready === false && !be.env.props.LINE_TOKEN && !be.env.props.LINE_TO);
  check('還沒設定時按測試：說明還沒有設定', /還沒有設定/.test(be.post('admin', [tk, { op: 'line', act: 'test' }]).error) && be.post('admin', [tk, { op: 'line', act: 'what' }]).ok === false);
  check('lineAuthorize 可以執行，不會傳訊息', /授權完成/.test(be.ctx.lineAuthorize()) && be.env.fetches.length === 1);
});

group('LINE 通知：有人繳交時', () => {
  const be = makeHw();
  const adminTk = be.as(ADMIN), li = be.as('李大華'), hwTk = be.hwAs('陳小美'), hwAdmin = be.hwAs(ADMIN);
  const b64 = Buffer.from('fake').toString('base64');
  const up = (tk, paperId, slot, name) => be.post('upload', [tk, { paperId, slot, name, b64 }]);
  up(li, 'g2-國語文', 'paper', '二年級國語試卷.docx');
  check('還沒設定 LINE：繳交照常，不會連出去', be.env.fetches.length === 0 && !be.env.props.LINE_PENDING);
  lineSet(be, adminTk); be.hw('admin', [hwAdmin, { op: 'data', site: 'https://example.github.io/teachers/homework-submit/' }]);
  be.env.fetches.length = 0;
  const r1 = up(li, 'g2-國語文', 'paper', '機密檔名.docx');
  check('剛設定完 10 分鐘內：先記著，不馬上傳', r1.ok === true && be.env.fetches.length === 0 && JSON.parse(be.env.props.LINE_PENDING).length === 1);
  be.env.props.LINE_LAST = String(Date.now() - 11 * 60000);
  const r2 = be.post('mark', [li, { paperId: 'g2-國語文', slot: 'check', done: true }]);
  const m1 = lastPush(be);
  check('距離上一則超過 10 分鐘：有人繳交就馬上傳，連同先前記著的合併成一則', r2.ok === true && be.env.fetches.length === 1 && m1.to === UID && m1.messages.length === 1 && !be.env.props.LINE_PENDING, be.env.fetches.length);
  const text1 = m1.messages[0].text;
  check('訊息寫出哪位老師、哪一項；沒有檔名', /^繳交通知　\d+\/\d+ \d\d:\d\d\n/.test(text1) && /【試卷繳交】\n李大華 老師：\n・二年級國語文：試卷（第 2 版）\n・二年級國語文：命題自我檢核表（紙本，已放在綠色籃子內）/.test(text1) && text1.indexOf('機密檔名') < 0 && /統計管理：https:\/\/example\.github\.io\/teachers\/exam-papers\/$/.test(text1), text1);
  be.post('mark', [li, { paperId: 'g2-國語文', slot: 'check', done: false }]);
  check('取消打勾不通知', !be.env.props.LINE_PENDING && be.env.fetches.length === 1);
  be.post('note', [li, { paperId: 'g2-國語文', text: '需要彩色' }]);
  save(be, hwTk, '三甲|英語習作', true, { '3': '請假' });
  save(be, hwTk, '三甲|英語習作', true, { '3': '請假', '4': '遺失' });
  save(be, hwAdmin, '五甲|自然習作', true);
  check('10 分鐘內的其他繳交：先記著（補資料不另外通知）', be.env.fetches.length === 1 && JSON.parse(be.env.props.LINE_PENDING).length === 3, be.env.props.LINE_PENDING);
  be.ctx.lineTick();
  check('時間還沒到：定時檢查不會傳', be.env.fetches.length === 1);
  be.env.props.LINE_LAST = String(Date.now() - 10 * 60000 - 1000);
  be.ctx.lineTick();
  const text2 = lastPush(be).messages[0].text;
  check('時間到了：定時檢查把記著的合併成一則，依網頁、老師分組', be.env.fetches.length === 2 && !be.env.props.LINE_PENDING && /【試卷繳交】\n李大華 老師：\n・二年級國語文　印製備註：需要彩色\n統計管理：.*exam-papers\/\n\n【作業繳交】\n陳小美 老師：\n・三甲 英語習作（實交 7／8；未交 3 號 請假）\n王曉明 老師：\n・五甲 自然習作（實交 6／6）〔代 趙科任 老師登記〕\n統計管理：.*homework-submit\/$/.test(text2), text2);
  be.ctx.lineTick();
  check('沒有記著的繳交：定時檢查什麼都不做', be.env.fetches.length === 2);
  // 這個月的則數用完
  be.env.props.LINE_LAST = '0'; be.env.fetchCode = 429;
  const r3 = up(li, 'g2-國語文', 'paper', 'v2.docx');
  check('LINE 沒有收下（例如這個月的則數用完）：老師的繳交不受影響，通知先留著', r3.ok === true && r3.version === 3 && JSON.parse(be.env.props.LINE_PENDING).length === 1 && /免費則數已經用完/.test(be.env.props.LINE_ERR) && be.errors.length === 0, [r3.ok, be.env.props.LINE_ERR]);
  const n = be.env.fetches.length;
  up(li, 'g2-國語文', 'paper', 'v3.docx'); be.ctx.lineTick();
  check('沒有傳成功以後先隔 30 分鐘再試，不會每一筆都去敲 LINE', be.env.fetches.length === n && JSON.parse(be.env.props.LINE_PENDING).length === 2);
  check('管理者看得到最近一次沒有傳成功的原因', /免費則數/.test(be.post('admin', [adminTk, { op: 'data' }]).adminData.line.error));
  be.env.fetchCode = 200;
  const fl = be.post('admin', [adminTk, { op: 'line', act: 'flush' }]);
  check('管理者按「現在傳」：把留著的傳出去，錯誤訊息清掉', fl.ok === true && /2 筆/.test(fl.lineMsg) && !be.env.props.LINE_PENDING && !be.env.props.LINE_ERR && !fl.adminData.line.error);
  // 連不上 LINE
  be.env.props.LINE_LAST = '0'; be.env.fetchDown = true;
  check('連不上 LINE：繳交照常完成', save(be, hwTk, '三甲|英語考卷', true).ok === true && /連不上 LINE/.test(be.env.props.LINE_ERR) && be.errors.length === 0);
  be.env.fetchDown = false; delete be.env.props.LINE_HOLD; delete be.env.props.LINE_PENDING;
  // 一次很多筆
  be.env.props.LINE_LAST = String(Date.now());
  for (let i = 0; i < 30; i++) be.ctx.lineQueue_('exam', '李大華', '第 ' + i + ' 筆' + '長'.repeat(200));
  const pend = JSON.parse(be.env.props.LINE_PENDING);
  check('記著的最多 25 筆、每筆最多 70 個字，其餘只算筆數', pend.length === 25 && pend.every(e => e[3].length <= 70) && be.env.props.LINE_MORE === '5' && be.env.props.LINE_PENDING.length < 9000, [pend.length, be.env.props.LINE_MORE, be.env.props.LINE_PENDING.length]);
  be.env.props.LINE_LAST = '0'; be.ctx.lineTick();
  check('合併的那一則寫出另外還有幾筆，長度在 LINE 的限制內', /另外還有 5 筆/.test(lastPush(be).messages[0].text) && lastPush(be).messages[0].text.length <= 4800 && !be.env.props.LINE_MORE);
  // 沒有定時檢查（還沒在編輯器加觸發條件）：合併的通知改在有人讀取狀態時傳出
  be.errors.length = 0;
  be.env.props.LINE_LAST = String(Date.now());
  up(li, 'g2-國語文', 'paper', 'v6.docx');
  const n0 = be.env.fetches.length;
  be.post('status', [li]);
  check('時間還沒到：讀取狀態不會傳', be.env.fetches.length === n0 && !!be.env.props.LINE_PENDING);
  be.env.props.LINE_LAST = String(Date.now() - 11 * 60000);
  status(be, hwTk);
  check('時間到了：有人讀取狀態（任何一個網頁）時順便傳出去', be.env.fetches.length === n0 + 1 && !be.env.props.LINE_PENDING && /第 \d+ 版/.test(lastPush(be).messages[0].text));
  be.post('status', [li]);
  check('沒有記著的通知：讀取狀態不會連到 LINE', be.env.fetches.length === n0 + 1);
  // 關閉以後
  be.post('admin', [adminTk, { op: 'line', act: 'off' }]);
  const before = be.env.fetches.length;
  be.env.props.LINE_LAST = '0';
  up(li, 'g2-國語文', 'paper', 'v4.docx');
  check('關閉以後：繳交不記、不傳', be.env.fetches.length === before && !be.env.props.LINE_PENDING);
  // 通知程式本身出錯
  be.post('admin', [adminTk, { op: 'line', act: 'on' }]);
  const realQ = be.ctx.lineQueue_;
  be.ctx.lineQueue_ = function () { throw new Error('LINE-BOOM'); };
  const r5 = up(li, 'g2-國語文', 'paper', 'v5.docx');
  check('通知的程式出錯：老師的繳交照常完成，錯誤只留在執行紀錄', r5.ok === true && be.errors.length === 1 && /LINE-BOOM/.test(be.errors[0]));
  be.ctx.lineQueue_ = realQ;
});

group('不用密碼：點姓名就進入', () => {
  const be = makeHw(); be.hwSeed(HW_CONFIG_OPEN);
  const first = be.hw('login');
  check('第一步告訴網頁不用密碼', first.nopw === true && first.names.length === 5, first);
  const inn = be.hw('enter', [first.lobby, { name: '李大華', open: true }]);
  check('點姓名就進入，身分是那位老師，不是管理者', inn.ok === true && inn.me === '李大華' && inn.nopw === true && !('admin' in inn) && /^HO:/.test(inn.token), inn);
  const boss = be.hw('enter', [first.lobby, { name: ADMIN, open: true }]);
  check('點管理者的姓名：可以交自己的作業，但不是管理者', boss.ok === true && boss.me === ADMIN && !('admin' in boss) && be.hw('admin', [boss.token, { op: 'data' }]).ok === false, boss);
  check('不能重設密碼、不能改 LINE 設定、不能代別人登記', be.hw('admin', [boss.token, { op: 'reset', name: '李大華' }]).ok === false && be.hw('admin', [boss.token, { op: 'line', act: 'off' }]).ok === false && save(be, boss.token, '三甲|國語習作', true).ok === false);
  const a = save(be, inn.token, '三甲|國語習作', true, { 3: '請假', 5: '未寫完' }, '3 號下週補交');
  check('可以打勾、登記沒交的學生；回傳只有幾位，沒有座號、原因、補充說明', a.ok === true && a.status['三甲|國語習作'].done === true && a.status['三甲|國語習作'].kept === 2 && a.status['三甲|國語習作'].hasNote === true && !/請假"|3 號下週補交/.test(JSON.stringify(a.status)) && Object.keys(a.status['三甲|國語習作'].miss).length === 0, a.status);
  const again = be.hw('enter', [be.hw('login').lobby, { name: '李大華', open: true }]);
  check('別人再用同一個姓名進來，也看不到內容', again.status['三甲|國語習作'].kept === 2 && !/3 號下週補交/.test(JSON.stringify(again)) && Object.keys(again.status['三甲|國語習作'].miss).length === 0, again.status);
  const off = save(be, inn.token, '三甲|國語習作', false, {}, '', { keep: true }), on = save(be, inn.token, '三甲|國語習作', true, {}, '', { keep: true });
  check('只取消、再打勾：之前登記的照舊', off.ok && on.ok && on.status['三甲|國語習作'].kept === 2 && on.status['三甲|國語習作'].hasNote === true, on.status);
  const adm = be.hw('admin', [be.hwAs(ADMIN), { op: 'data' }]);
  const it = adm.adminData && adm.adminData.items.find(x => x.id === '三甲|國語習作');
  check('管理者用密碼登入：看得到座號、原因、補充說明', !!it && it.miss['3'] === '請假' && it.miss['5'] === '未寫完' && it.note === '3 號下週補交', it);
  check('管理者登入照樣要密碼', be.hw('adminEnter', [be.hw('login').lobby, { password: 'not-this-one-11' }]).ok === false);
  const all = be.hw('tickAll', [be.hw('enter', [be.hw('login').lobby, { name: '陳小美', open: true }]).token]);
  check('全部打勾', all.ok === true && all.ticked === 2, all.ticked);
  check('名單上沒有的姓名不行；沒有第一步的憑證不行', be.hw('enter', [be.hw('login').lobby, { name: '沒有這個人', open: true }]).ok === false && be.hw('enter', ['', { name: '李大華', open: true }]).expired === true);
  check('這種憑證不能用在試卷繳交；改了姓名就無效', be.post('status', [inn.token]).expired === true && status(be, inn.token.replace(encodeURIComponent('李大華'), encodeURIComponent('王曉明'))).expired === true);
  be.hwSeed(HW_CONFIG);
  check('設定改回「要」：原本不用密碼的憑證立刻失效，也不能再點姓名就進入', status(be, inn.token).expired === true && (r => r.ok === false && r.needPw === true && !r.token)(be.hw('enter', [be.hw('login').lobby, { name: '李大華', open: true }])) && be.hw('login').nopw === false);
});

group('「登入要個人密碼」那一列', () => {
  const be = makeHw(); const sh = be.hwBook().getSheetByName('設定');
  for (let c = 1; c <= 3; c++) { const cell = sh._cell(7, c); if (cell) { cell.v = ''; cell.f = null; } }
  check('沒有這一列：照舊要個人密碼', be.hw('login').nopw === false && be.hw('enter', [be.hw('login').lobby, { name: '李大華', open: true }]).needPw === true);
  const msg = be.ctx.hwSetup();
  const rows = be.hwSheet('設定').filter(r => r[0] === '登入要個人密碼');
  check('執行 hwSetup：補上這一列（不用），並寫在結果裡', rows.length === 1 && rows[0][1] === '不用' && be.hw('login').nopw === true && /不用密碼/.test(msg), [rows, msg]);
  be.ctx.hwSetup();
  check('重複執行不會多一列', be.hwSheet('設定').filter(r => r[0] === '登入要個人密碼').length === 1);
});

console.log('\n作業繳交後端測試：' + pass + ' 項通過' + (fail ? '，' + fail + ' 項沒過：\n  - ' + failed.join('\n  - ') : '，全部通過'));
process.exit(fail ? 1 : 0);
