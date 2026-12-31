/* node english-contest/tests/backend.test.js：用模擬的 Google、LINE 執行真正的 Code.gs＋Notify.gs＋Voice.gs（名字、鑰匙都是假的） */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const { makeBackend } = require('../../exam-papers/tests/harness.js');
let n = 0, bad = 0; const ok = (c, t) => { n++; if (!c) { bad++; console.log('✗', t); } };
const be = makeBackend({ all: true }), U = be.ctx.Utilities, KEY = 'test-key-0123456789-abcdefgh', sha = s => crypto.createHash('sha256').update(s).digest('hex');
if (!U.computeDigest) { U.DigestAlgorithm = { SHA_256: 1 }; U.computeDigest = (a, s) => [...crypto.createHash('sha256').update(s, 'utf8').digest()].map(b => b > 127 ? b - 256 : b); }
if (!U.Charset) U.Charset = { UTF_8: 'utf8' };
vm.runInContext(fs.readFileSync(path.join(__dirname, '../apps-script/Voice.gs'), 'utf8'), be.ctx, { filename: 'Voice.gs' });
ok(/^[0-9a-f]{64}$/.test(be.ctx.EC_KEY_SHA), '倉庫裡只有鑰匙的雜湊'); be.ctx.EC_KEY_SHA = sha(KEY);
const D = be.ctx.DriveApp, dirs = []; const mk = D.createFolder; D.createFolder = nm => { const f = mk(nm); f.kept = []; const cf = f.createFile.bind(f); f.createFile = b => { const x = cf(b); f.kept.push([b._name, x, b._bytes.length]); return x; }; f.getFilesByName = q => { const l = f.kept.filter(z => z[0] === q); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++][1] }; }; dirs.push(f); return f; };
D.getFolderById = (o => id => dirs.find(f => f.getId() === id) || o(id))(D.getFolderById);
const data = Buffer.alloc(3000, 7).toString('base64'), at = Date.now() - 60000, send = x => be.post('ec.send', [Object.assign({ key: KEY, who: '小明', kind: '說故事', secs: 205, at, type: 'audio/mp4', data }, x)]);
ok(!be.post('ec.hello', [{ key: 'wrong-key-wrong-key-wrong' }]).ok, '鑰匙不對不收'); ok(!be.post('ec.hello', []).ok, '沒有鑰匙不收'); ok(!send({ key: undefined }).ok && !dirs.length, '沒有鑰匙不會存檔');
let r = be.post('ec.hello', [{ key: KEY }]); ok(r.ok && r.line === false, 'LINE 還沒設定也說得出來');
r = send(); ok(r.ok && r.line === false, 'LINE 還沒設定：照樣收下'); ok(dirs.length === 1 && dirs[0].kept.length === 1 && dirs[0].kept[0][2] === 3000, '存進雲端硬碟');
ok(/^\d{8}-\d{6}_小明_說故事_3分25秒\.m4a$/.test(dirs[0].kept[0][0]), '檔名 ' + dirs[0].kept[0][0]);
be.env.props.LINE_TOKEN = 'T'.repeat(80); be.env.props.LINE_TO = 'U' + 'a'.repeat(32); const f0 = be.env.fetches.length;
r = send({ at: at + 1000, type: 'audio/webm;codecs=opus', kind: '朗讀第2篇', who: '小華' }); ok(r.ok && r.line === true, 'LINE 收到'); ok(be.env.fetches.length === f0 + 1, '只傳一則');
const f = be.env.fetches[f0], pl = JSON.stringify(f); ok(pl.includes('小華') && pl.includes('朗讀第2篇') && pl.includes('drive.google.com/file/d/'), 'LINE 寫出誰、哪一項、連結'); ok(!JSON.stringify(r).includes('TTTT'), '金鑰不回給網頁'); ok(dirs[0].kept[1][0].endsWith('.webm'), 'webm 檔名');
r = send({ at: at + 1000, type: 'audio/webm', kind: '朗讀第2篇', who: '小華' }); ok(r.ok && dirs[0].kept.length === 2, '同一個錄音再傳不重複存');
be.env.fetchCode = 429; r = send({ at: at + 2000 }); ok(r.ok && r.line === false && dirs[0].kept.length === 3, 'LINE 則數用完：錄音還是收下'); be.env.fetchCode = 200;
ok(!send({ type: 'text/html' }).ok, '不是錄音不收'); ok(!send({ data: '' }).ok, '空的不收'); ok(!send({ data: 'A'.repeat(17 * 1048576) }).ok, '太大不收');
r = send({ at: at + 3000, who: '../<b>小"明', kind: '=cmd|x' }); ok(r.ok && !/[<>"\/=|]/.test(dirs[0].kept[3][0]), '檔名清乾淨 ' + dirs[0].kept[3][0]);
let last; for (let i = 0; i < 45; i++) last = send({ at: at + 5000 + i * 1000 }); ok(!last.ok && dirs[0].kept.length <= 40, '一天有上限');
ok(!be.post('ec.other', [{ key: KEY }]).ok, '不認得的動作'); ok(be.post('login', ['x']) !== undefined && !be.post('nothing', []).ok, '原本的後端照常');
console.log(`${n - bad}/${n} 通過`); process.exit(bad ? 1 : 0);
