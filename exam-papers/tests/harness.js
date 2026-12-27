// 測試用：在 Node 的獨立環境裡執行 apps-script/Code.gs（搭配 gas-mock.js 模擬的 Google 服務）
// 測試資料全部是假的，不含任何真實姓名與密碼。
const fs = require('fs'), path = require('path'), vm = require('vm');
const makeGasEnv = require('./gas-mock.js');

const CODE = path.join(__dirname, '..', 'apps-script', 'Code.gs');
const EXTRA = [path.join(__dirname, '..', 'apps-script', 'Notify.gs'), path.join(__dirname, '..', '..', 'homework-submit', 'apps-script', 'Homework.gs')];
const PASSWORD = 'test-1234';
// 測試用的個人密碼（每位假老師一組，照規則：6 個字以上、和共同密碼不相近）
const pwFor = name => 'pw-' + name + '-2468';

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
  ['登入有效小時', '12', ''],
  ['登入要共用密碼', '要', '']      // 這份假設定走「先輸入共用密碼」；不用共用密碼的假設定是下面的 CONFIG_OPEN
];

// 不用共用密碼的設定（115.12.27 起的預設）：沒有「登入要共用密碼」這一列，也沒有填共用密碼
const CONFIG_OPEN = CONFIG.filter(r => r[0] !== '登入要共用密碼').map(r => r[0] === '登入密碼' ? ['登入密碼', '', ''] : r);

function makeBackend(opt) {
  opt = opt || {};
  const env = makeGasEnv(opt);
  const errors = [];
  const ctx = Object.assign({}, env.globals, { console: { log() { }, error(m) { errors.push(String(m)); }, warn() { } } });
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(opt.code || CODE, 'utf8'), ctx, { filename: 'Code.gs' });
  // 同一個 Apps Script 專案裡的另外兩個檔案（LINE 通知、作業繳交）：opt.all 或環境變數 EXAM_ALL=1 時一起載入
  if (opt.all || (opt.all !== false && process.env.EXAM_ALL === '1')) EXTRA.forEach(f => vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: path.basename(f) }));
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
    shared: PASSWORD,      // 這個後端的共同密碼（測試換了設定就改這裡）
    login(pw) { return be.post('login', [pw === undefined ? be.shared : pw]); },
    /* 第二步：點選姓名、輸入個人密碼。o.create＝第一次設定；o.lobby 沒給就先用共同密碼登入一次 */
    enter(name, o) {
      o = o || {};
      const lobby = o.lobby !== undefined ? o.lobby : be.login(o.shared).lobby;
      return be.post('enter', [lobby, { name, password: o.password !== undefined ? o.password : pwFor(name), create: !!o.create }]);
    },
    /* 取得這位老師的登入憑證（還沒有個人密碼就先替他設定測試用的那一組） */
    as(name) {
      const first = be.login();
      if (!first.ok) throw new Error('共同密碼登入失敗：' + JSON.stringify(first));
      const who = first.names.filter(n => n.name === name)[0];
      const r = be.post('enter', [first.lobby, { name, password: pwFor(name), create: !(who && who.set) }]);
      if (!r.ok) throw new Error('「' + name + '」登入失敗：' + JSON.stringify(r));
      return r.token;
    },
    sheet(name) { return env.dump(be.book(), name); }
  };
  return be;
}

function b64(text) { return Buffer.from(text, 'utf8').toString('base64'); }

module.exports = { makeBackend, PASSWORD, ROSTER, CONFIG, CONFIG_OPEN, b64, CODE, EXTRA, pwFor };
