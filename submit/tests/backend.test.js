// 主頁改字的後端測試：node submit/tests/backend.test.js。Google 的服務是模擬的，姓名、密碼都是假的。
const fs = require('fs'), path = require('path'), vm = require('vm'); const { makeHw, ADMIN } = require('../../homework-submit/tests/harness.js'); const { pwFor } = require('../../exam-papers/tests/harness.js');
let pass = 0; const bad = []; const check = (n, ok, d) => { if (ok) pass++; else { bad.push(n); console.log('  ✗ ' + n + (d === undefined ? '' : '\n      ' + JSON.stringify(d))); } };
function be() { const b = makeHw(); vm.runInContext(fs.readFileSync(path.join(__dirname, '../apps-script/Home.gs'), 'utf8'), b.ctx, { filename: 'Home.gs' }); b.hwAs(ADMIN); b.home = (fn, a) => b.post('home.' + fn, [a]); return b; }
module.exports = { be };
if (require.main === module) {
  const b = be(), IT = { title: '校刊', sub: '特刊', detail: '文稿', deadline: '2026-12-31', url: 'https://example.com/a/', action: '前往繳交', color: 'gold' };
  check('一開始沒有改過的字', (r => r.ok && r.rev === 0 && !Object.keys(r.texts).length && r.items === null)(b.home('get', { page: 'home' })));
  check('沒有登入不能改字、改項目、復原', ['text', 'items', 'undo'].every(f => b.home(f, { page: 'home', from: 'a', to: 'b', items: [IT] }).expired === true) && b.home('get', { page: 'home' }).rev === 0);
  const wrong = b.home('login', { password: 'nope-nope' }); check('密碼不對', !wrong.ok && /不正確/.test(wrong.error), wrong);
  const other = b.home('login', { password: pwFor('李大華') }); check('一般老師的密碼不能登入管理員', !other.ok, other);
  const t = b.home('login', { password: pwFor(ADMIN) }); check('管理員登入', t.ok && /^HM:/.test(t.token), t);
  check('登入憑證不能拿去試卷、作業用；老師的憑證不能拿來改字', !b.post('status', [t.token]).ok && !b.hw('status', [t.token]).ok && b.home('text', { page: 'home', token: b.hwAs(ADMIN), from: 'a', to: 'b' }).expired === true);
  check('憑證改一個字就失效', b.home('text', { page: 'home', token: t.token.slice(0, -2) + 'xx', from: 'a', to: 'b' }).expired === true);
  let r = b.home('text', { page: 'exam', token: t.token, from: '試卷繳交', to: '期末試卷' }); check('改字：存下來，不用登入就讀得到', r.ok && b.home('get', { page: 'exam' }).texts['t:試卷繳交'] === '期末試卷', r);
  check('各頁分開', !Object.keys(b.home('get', { page: 'homework' }).texts).length);
  r = b.home('text', { page: 'exam', token: t.token, from: '__proto__', to: 'x' }); check('奇怪的字不會弄壞資料', r.ok && b.home('get', { page: 'exam' }).texts['t:__proto__'] === 'x');
  r = b.home('undo', { page: 'exam', token: t.token }); check('復原上一次', r.ok && !r.texts['t:__proto__'] && r.texts['t:試卷繳交'] === '期末試卷', r);
  r = b.home('text', { page: 'exam', token: t.token, from: '試卷繳交', to: '' }); check('留白＝恢復原本的字', r.ok && !Object.keys(r.texts).length, r);
  r = b.home('items', { page: 'home', token: t.token, items: [IT], base: 'v1' }); check('改主頁項目', r.ok && r.items[0].title === '校刊' && r.base === 'v1', r);
  check('網址只能 https', !b.home('items', { page: 'home', token: t.token, items: [Object.assign({}, IT, { url: 'javascript:alert(1)' })] }).ok && !b.home('items', { page: 'home', token: t.token, items: [Object.assign({}, IT, { url: 'http://a.b/' })] }).ok);
  check('日期格式、名稱空白、全部刪光都擋下', [[Object.assign({}, IT, { deadline: '1/5' })], [Object.assign({}, IT, { title: ' ' })], [], 'x'].every(x => !b.home('items', { page: 'home', token: t.token, items: x }).ok));
  r = b.home('items', { page: 'home', token: t.token, items: Array(9).fill(IT) }); check('最多五項', r.ok && r.items.length === 5);
  check('不認得的頁、動作', !b.home('get', { page: 'x' }).ok && !b.home('nope', { page: 'home' }).ok && !b.post('home.get', []).ok && !b.home('constructor', { page: 'home' }).ok);
  let last; for (let i = 0; i < 90; i++) last = b.home('text', { page: 'camp', token: t.token, from: '字' + i, to: '改成很長很長的一段字' + i }); const c = b.home('get', { page: 'camp' }); check('改太多處會說明，不會壞掉', !last.ok && Object.keys(c.texts).length <= 80 && Object.keys(c.texts).length > 40, [last, Object.keys(c.texts).length]);
  check('存的資料不超過 Google 的上限', Object.keys(b.env.props).filter(k => /^HOME_/.test(k)).every(k => Buffer.byteLength(b.env.props[k]) <= 9000));
  // 查密碼：密碼寄到登記過的電子信箱
  {
    const S = f => vm.runInContext(f, b.ctx), J = JSON.stringify, M = b.env.mails, q = (email, item) => b.home('pw', { page: 'home', item: item || 'exam', email }), ask = (name, email) => b.home('pwask', { page: 'home', name, email }), later = m => b.env.advance(m * 60000), own = n => S(`(function(){var c=ctx_(),a=readAccounts_(c.ss)['n:${n}'];saveAccount_(c.ss,'${n}',a?a.row:0,packPw_('${n}','my-own-77x'))})()`);
    let x = q('a@school.tw'); check('查密碼：還沒有「老師信箱」分頁時說明清楚', x.off === true && !x.ok, x);
    S('homeMailSetup()'); S('homeMailSetup()'); const all = S('teacherNames_(ctx_().papers)'), names = all.filter(n => n !== ADMIN), [A, B2, C, D4] = names, row = n => S(`(function(){var sh=ctx_().ss.getSheetByName("老師信箱"),l=sh.getLastRow();for(var i=2;i<=l;i++)if(sh.getRange(i,1).getValue()===${J(n)})return sh.getRange(i,1,1,4).getValues()[0];return null})()`);
    check('建立分頁：名單上的老師都在，再執行一次不會重複加', S('ctx_().ss.getSheetByName("老師信箱").getLastRow()') === all.length + 1);
    const tk = b.home('login', { password: pwFor(ADMIN) }).token, set = list => b.home('mailset', { page: 'home', token: tk, list });
    check('沒有登入：看不到、改不了老師的信箱', [undefined, 'x', b.hwAs(ADMIN)].every(t => b.home('mails', { page: 'home', token: t }).expired === true && b.home('mailset', { page: 'home', token: t, list: [{ name: A, mail: 'z@z.tw' }] }).expired === true) && row(A)[1] === '');
    check('沒有輸入、格式不對', q('').need === true && [' ', 'abc', 'a@b', 'a b@', '<x>@a.tw', 'a@b.tw,c@d.tw', 'a..b@c.tw'].every(m => !q(m).sent) && !M.length);
    x = set([{ name: ADMIN, mail: 'boss@school.tw' }, { name: A, mail: ' Teacher.A@School.TW ' }]); own(A); check('管理者登記信箱：不會因此寄信', x.ok && !x.mailed.length && !M.length && row(A)[1] === 'teacher.a@school.tw', [x, row(A)]);
    x = q('ＴＥＡＣＨＥＲ.a@school.tw'); check('輸入登記過的信箱：寄出，畫面拿不到密碼和姓名', x.ok && x.sent && M.length === 1 && M[0].to === 'teacher.a@school.tw' && !J(x).match(/\d{6}/) && !J(x).includes(A), x);
    const code = m => (m.body.match(/密碼是：(\d{6})\n/) || [])[1], P1 = code(M[0]); check('信裡有姓名、6 位數密碼、繳交網頁', M[0].body.includes(A + '老師') && !!P1 && M[0].body.includes('/exam-papers/') && !M[0].subject.includes(P1), M[0]);
    x = q('teacher.a@school.tw'); check('一分鐘內再按：不重複寄', x.again === true && M.length === 1, x);
    check('原本自己設的密碼還能用（別人亂按不會害他進不去）', b.enter(A, { password: 'my-own-77x' }).ok && /還可以用/.test(M[0].body)); check('信裡的那一組也能登入', b.enter(A, { password: P1 }).ok);
    check('用過以後就改用這一組，舊的不能用', !b.enter(A, { password: 'my-own-77x' }).ok && b.enter(A, { password: P1 }).ok); later(11); x = q('teacher.a@school.tw'); check('再查一次：同一組', x.sent && code(M[M.length - 1]) === P1 && /之後每次登入都用這一組/.test(M[M.length - 1].body)); check('別人的姓名不能用這一組登入', !b.enter(B2, { password: P1 }).ok);
    let n0 = M.length; x = q('stranger@gmail.com'); check('沒登記的信箱：不寄，請他選姓名申請（清單沒有管理者和已登記的）', x.unknown === true && M.length === n0 && !x.names.includes(ADMIN) && !x.names.includes(A) && x.names.includes(B2), x);
    x = ask(B2, 'b2@school.tw'); check('第一次使用：送出申請，等確認，還沒有寄密碼', x.waiting === true && row(B2)[1] === '' && row(B2)[3] === 'b2@school.tw' && !M.slice(n0).some(m => m.to === 'b2@school.tw'), [x, row(B2)]); check('申請時寄信通知管理者，信裡沒有密碼', M.length === n0 + 1 && M[n0].to === 'boss@school.tw' && M[n0].body.includes('b2@school.tw') && M[n0].body.includes('#mail') && !/\d{6}/.test(M[n0].body));
    check('還沒確認：查不到，也不能拿別人的姓名、管理者來登記', q('b2@school.tw').waiting === true && !ask(A, 'evil@x.tw').ok && !ask(ADMIN, 'evil@x.tw').ok && !ask('外面的人', 'evil@x.tw').ok && !ask(C, 'teacher.a@school.tw').ok && row(A)[1] === 'teacher.a@school.tw');
    x = b.home('mails', { page: 'home', token: tk }); check('管理者看得到申請', x.ok && x.list.length === all.length && x.list.filter(r => r.ask).map(r => r.name + r.ask).join() === B2 + 'b2@school.tw', x); n0 = M.length;
    x = set([{ name: B2, mail: 'b2@school.tw' }]); check('按儲存＝確認：密碼直接寄給他，而且能登入', x.mailed.join() === B2 && M.length === n0 + 1 && M[n0].to === 'b2@school.tw' && row(B2)[1] === 'b2@school.tw' && row(B2)[3] === '' && b.enter(B2, { password: code(M[n0]) }).ok, [x, row(B2)]);
    ask(C, 'fake@x.tw'); n0 = M.length; x = set([{ name: C, mail: '' }]); check('不是本人：清掉就不登記、不寄', x.ok && M.length === n0 && row(C)[1] === '' && row(C)[3] === '' && q('fake@x.tw').unknown === true, row(C));
    x = set([{ name: C, mail: 'teacher.a@school.tw' }, { name: A, mail: 'teacher.a@school.tw' }]); check('兩位老師同一個信箱、格式不對：擋下，都不存', !x.ok && !set([{ name: C, mail: 'abc' }]).ok && row(C)[1] === '', x);
    x = q('boss@school.tw'); check('管理者的密碼不能這樣查', !x.ok && x.admin === true && M.length === n0, x);
    check('老師被重設（還沒有密碼）：寄出就能用這一組登入', (() => { S(`(function(){var c=ctx_(),a=readAccounts_(c.ss)['n:${D4}'];saveAccount_(c.ss,'${D4}',a?a.row:0,'')})()`); set([{ name: D4, mail: 'd4@school.tw' }]); const r = q('d4@school.tw'), m = M[M.length - 1]; return r.sent && m.to === 'd4@school.tw' && b.enter(D4, { password: code(m) }).ok; })());
    check('信裡的那一組 7 天內沒用就失效，原本的照常', (() => { const E = names[4]; own(E); set([{ name: E, mail: 'e@school.tw' }]); q('e@school.tw'); const c = code(M[M.length - 1]); const o = JSON.parse(b.env.props.PWSENT); o[E] -= 7 * 86400000 + 5000; b.env.props.PWSENT = J(o); return /^\d{6}$/.test(c) && !b.enter(E, { password: c }).ok && b.enter(E, { password: 'my-own-77x' }).ok; })());
    check('換了信箱，密碼跟著換一組', (() => { const t2 = b.home('login', { password: pwFor(ADMIN) }).token; b.home('mailset', { page: 'home', token: t2, list: [{ name: A, mail: 'a2@school.tw' }] }); q('a2@school.tw'); return code(M[M.length - 1]) !== P1 && q('teacher.a@school.tw').unknown === true; })());
    n0 = M.length; for (let i = 0; i < 8; i++) { later(2); x = q('b2@school.tw'); } check('同一個信箱 6 小時最多寄 5 次', M.length === n0 + 5 && !x.ok && /垃圾郵件/.test(x.error), [M.length - n0, x]); check('寄信有上限，不影響登入', b.enter(A, { password: 'x' }).locked !== true);
    later(400); b.env.mailDown = true; n0 = b.errors.length; x = q('b2@school.tw'); b.env.mailDown = false; const y = q('b2@school.tw'); check('寄不出去：說沒有成功，馬上可以再試', !x.ok && y.sent === true && !y.again, [x, y]); b.errors.splice(n0);
    b.env.mailQuota = 0; later(2); x = q('b2@school.tw'); check('今天的信寄完了：說明清楚', !x.ok && /明天/.test(x.error), x); b.env.mailQuota = 100;
    check('作業繳交：依「登入要個人密碼」的設定回答', (() => { const r = q('', 'homework'); return r.ok && (r.none === true || r.need === true); })()); check('校刊、簿本這些沒有個人密碼', !q('b2@school.tw', 'magazine').ok && !q('b2@school.tw', '__proto__').ok);
    check('試算表、指令碼屬性、執行紀錄裡都沒有密碼原文', (() => { const g = J(S('(function(){var o=[];ctx_().ss.getSheets().forEach(function(s){var r=s.getLastRow();if(r)o.push(s.getRange(1,1,r,Math.max(1,s.getLastColumn())).getValues())});return o})()')) + J(b.env.props) + J(b.env.logs) + J(b.env.cache); return M.map(code).filter(Boolean).every(c => !g.includes('"' + c + '"') && !g.includes(c + '老') && !J(b.env.logs).includes(c)) && /20\d\d-\d\d-\d\d \d\d:\d\d/.test(row(B2)[2]); })(), row(B2));
    check('舊的查法（分機）已經關掉', (r => r.need === true && !r.names && !r.password)(b.home('pw', { page: 'home', item: 'exam', ext: '101', name: A })));
  }
  for (let i = 0; i < 6; i++) last = b.home('login', { password: 'wrong-' + i }); check('一直猜會暫停 10 分鐘，密碼對也不行', last.locked === true && b.home('login', { password: pwFor(ADMIN) }).locked === true, last);
  check('後端沒有錯誤', !b.errors.length, b.errors.slice(0, 2).map(e => e.slice(0, 200)));
  console.log(`主頁改字後端測試：${pass} 項通過` + (bad.length ? `，${bad.length} 項沒過` : '，全部通過')); process.exit(bad.length ? 1 : 0);
}
