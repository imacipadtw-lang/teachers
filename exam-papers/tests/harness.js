// 測試用：在 Node 的獨立環境裡執行 apps-script/Code.gs（搭配 gas-mock.js 模擬的 Google 服務）
// 測試資料全部是假的，不含任何真實姓名與密碼。
const fs = require('fs'), path = require('path'), vm = require('vm');
const makeGasEnv = require('./gas-mock.js');

const CODE = path.join(__dirname, '..', 'apps-script', 'Code.gs');
const PASSWORD = 'test-1234';

// 假的命審題名單
const ROSTER = [
  ['年級', '領域', '命題教師', '審題教師', '迴避情形'],
  ['一', '國語文', '王曉明', '李大華', '無'],
  ['一', '數學', '王曉明', '李大華', '無'],
  ['二', '國語文', '李大華', '王曉明', '無'],
  ['三', '英語文', '陳小美', '林志豪', '無'],
  ['三', '社會', '林志豪', '陳小美', '無'],
  ['五', '自然科學', '張雅婷', '黃建國', '無'],
  ['五', '英語文', '陳小美', '張雅婷', '無'],
  ['六', '數學', '黃建國', '張雅婷', '無']
];
const CONFIG = [
  ['項目', '內容', '說明'],
  ['登入密碼', PASSWORD, ''],
  ['學校名稱', '測試國民小學', ''],
  ['學期', '115學年度第1學期', ''],
  ['評量名稱', '第2次定期評量（期末評量）', ''],
  ['評量開始日', '2027-01-12', ''],
  ['評量結束日', '2027-01-13', ''],
  ['繳交期限', '2027-01-05', ''],
  ['試卷抬頭範例', '測試國民小學115學年度第1學期第2次學習定期評量（　）領域試卷', ''],
  ['收件資料夾名稱', '測試收件資料夾', ''],
  ['單檔上限MB', '20', ''],
  ['登入有效小時', '12', '']
];

function makeBackend(opt) {
  opt = opt || {};
  const env = makeGasEnv(opt);
  const errors = [];
  const ctx = Object.assign({}, env.globals, { console: { log() { }, error(m) { errors.push(String(m)); }, warn() { } } });
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(opt.code || CODE, 'utf8'), ctx, { filename: 'Code.gs' });
  const be = {
    env, ctx, errors,
    book() { return env.active || env.books[env.props.SHEET_ID]; },
    seed(config, roster) {
      const b = be.book();
      env.type(b, '設定', config || CONFIG);
      env.type(b, '命審題名單', roster || ROSTER);
      const first = b.getSheetByName('工作表1');
      if (first && b.getSheets().length > 1 && first.getLastRow() === 0) b.deleteSheet(first);
      return be;
    },
    post(fn, args) {
      const out = ctx.doPost({ postData: { contents: JSON.stringify({ fn, args }) } });
      return JSON.parse(out.getContent());
    },
    raw(body) { return JSON.parse(ctx.doPost({ postData: { contents: body } }).getContent()); },
    login(pw) { return be.post('login', [pw === undefined ? PASSWORD : pw]); },
    sheet(name) { return env.dump(be.book(), name); }
  };
  return be;
}

function b64(text) { return Buffer.from(text, 'utf8').toString('base64'); }

module.exports = { makeBackend, PASSWORD, ROSTER, CONFIG, b64, CODE };
