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
  // 查密碼：輸入分機號碼
  {
    const roster = b.home('pw', { page: 'home', item: 'exam', ext: '101' }); check('查密碼：還沒有「老師分機」分頁時說明清楚', roster.off === true && !roster.ok, roster);
    vm.runInContext('homeExtSetup()', b.ctx); const S = f => vm.runInContext(f, b.ctx), names = S('teacherNames_(ctx_().papers)').filter(n => n !== ADMIN), [A, B2, C] = names;
    check('建立分頁：名單上的老師都在，分機留白', S('ctx_().ss.getSheetByName("老師分機").getLastRow()') === S('teacherNames_(ctx_().papers).length') + 1 && b.home('pw', { page: 'home', item: 'exam', ext: '101' }).off === true);
    const setExt = (n, v) => S(`(function(){var sh=ctx_().ss.getSheetByName("老師分機");var l=sh.getLastRow();for(var i=2;i<=l;i++)if(sh.getRange(i,1).getValue()===${JSON.stringify(n)}){sh.getRange(i,2).setValue(${JSON.stringify(v)});return i}sh.appendRow([${JSON.stringify(n)},${JSON.stringify(v)},""]);return l+1})()`);
    setExt(A, '101'); setExt(B2, '１０２'); setExt(C, '102'); setExt(ADMIN, '199'); setExt('外面的人', '150'); S('homeExtSetup()'); 
    const q = (ext, name, item) => b.home('pw', { page: 'home', item: item || 'exam', ext, name });
    check('再執行一次不會改掉填好的分機、不會重複加老師', q('101').ok && S('ctx_().ss.getSheetByName("老師分機").getLastRow()') <= S('teacherNames_(ctx_().papers).length') + 3);
    let x = q('101'); check('輸入分機：先問是不是這位老師，還沒有給密碼', x.ok && x.names.length === 1 && x.names[0].name === A && !JSON.stringify(x).includes('password'), x);
    const st0 = x.names[0].state; x = q('101', A); const P1 = x.password; check('按「是我」：給 6 位數密碼', x.ok && /^\d{6}$/.test(P1) && x.name === A && x.changed === (st0 === 'own'), x);
    check('這組密碼真的能登入試卷繳交', (() => { const e = b.enter(A, { password: P1 }); return e.ok && !!e.token; })());
    x = q(' 1 0 1 ', A); check('再查一次：同一組，不會換掉', x.password === P1 && x.changed === false && q('101').names[0].state === 'issued', x);
    x = q('102'); check('兩位老師共用分機：兩個姓名都列出來選', x.names.length === 2 && q('102', B2).password !== q('102', C).password, x);
    check('輸入別人的姓名拿不到密碼', !q('101', B2).ok && !JSON.stringify(q('101', B2)).match(/\d{6}/));
    x = q('199'); check('管理者的密碼查不到', !x.ok && x.admin === true && !q('199', ADMIN).ok && b.home('login', { password: pwFor(ADMIN) }).ok, x);
    check('不在名單上的人查不到', !q('150').ok);
    check('老師自己設過密碼：先說明會換，換了以後舊的不能用', (() => { const n = names[3]; setExt(n, '104'); S(`(function(){var c=ctx_(),a=readAccounts_(c.ss)['n:${n}'];saveAccount_(c.ss,'${n}',a?a.row:0,packPw_('${n}','my-own-77x'))})()`); const s = q('104').names[0].state, r = q('104', n); return s === 'own' && r.changed === true && !b.enter(n, { password: 'my-own-77x' }).ok && b.enter(n, { password: r.password }).ok; })());
    check('分機改了，密碼跟著換一組', (() => { setExt(A, '111'); const r = q('111', A); setExt(A, '101'); return r.ok && r.password !== P1; })());
    check('作業繳交：依「登入要個人密碼」的設定回答', (() => { const r = q('', undefined, 'homework'); return r.ok && (r.none === true || r.need === true); })(), q('', undefined, 'homework'));
    check('校刊、簿本這些沒有個人密碼', !q('101', A, 'magazine').ok && !q('101', A, '__proto__').ok);
    check('試算表裡沒有密碼原文，查詢時間有記下來', (() => { const g = JSON.stringify(b.env.sheets ? b.env.sheets : S('(function(){var o=[];ctx_().ss.getSheets().forEach(function(s){var r=s.getLastRow();if(r)o.push(s.getRange(1,1,r,Math.max(1,s.getLastColumn())).getValues())});return o})()')); const now = q('101', A).password; return !g.includes(now) && /20\d\d-\d\d-\d\d \d\d:\d\d/.test(JSON.stringify(S('ctx_().ss.getSheetByName("老師分機").getRange(2,3,8,1).getValues()'))); })());
    for (let i = 0; i < 10; i++) x = q('9' + (10 + i)); check('一直猜分機會暫停 10 分鐘', q('101').locked === true && !q('101', A).ok, q('101')); check('暫停只影響查密碼，登入照常', b.enter(A, { password: 'x' }).locked !== true);
  }
  for (let i = 0; i < 6; i++) last = b.home('login', { password: 'wrong-' + i }); check('一直猜會暫停 10 分鐘，密碼對也不行', last.locked === true && b.home('login', { password: pwFor(ADMIN) }).locked === true, last);
  check('後端沒有錯誤', !b.errors.length, b.errors.slice(0, 2).map(e => e.slice(0, 200)));
  console.log(`主頁改字後端測試：${pass} 項通過` + (bad.length ? `，${bad.length} 項沒過` : '，全部通過')); process.exit(bad.length ? 1 : 0);
}
