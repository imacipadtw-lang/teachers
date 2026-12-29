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
  for (let i = 0; i < 6; i++) last = b.home('login', { password: 'wrong-' + i }); check('一直猜會暫停 10 分鐘，密碼對也不行', last.locked === true && b.home('login', { password: pwFor(ADMIN) }).locked === true, last);
  check('後端沒有錯誤', !b.errors.length, b.errors.slice(0, 2).map(e => e.slice(0, 200)));
  console.log(`主頁改字後端測試：${pass} 項通過` + (bad.length ? `，${bad.length} 項沒過` : '，全部通過')); process.exit(bad.length ? 1 : 0);
}
