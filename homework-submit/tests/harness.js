// 測試用：在 Node 的獨立環境裡，把同一個 Apps Script 專案的三個檔案一起執行——
//   試卷繳交（exam-papers/apps-script/Code.gs）、LINE 通知（Notify.gs）、作業繳交（apps-script/Homework.gs）。
// Google 的服務是模擬的（exam-papers/tests/gas-mock.js），不會連到 Google 或 LINE。測試資料全部是假的。
const path = require('path');
const exam = require('../../exam-papers/tests/harness.js');
const { CONFIG_OPEN, pwFor } = exam;

// 假的作業繳交設定與名單（老師姓名沿用試卷測試的假名單，另外多一位只教作業的假老師）
const HW_CONFIG = [
  ['項目', '內容', '說明'],
  ['學校名稱', '測試國民小學', ''],
  ['學期', '115學年度第1學期', ''],
  ['抽查名稱', '第2次作業抽查', ''],
  ['繳交期限', '2027-01-14', ''],
  ['登入有效小時', '12', ''],
  ['登入要個人密碼', '要', '']
];
// 「不用密碼」的設定（115.12.29 起正式網站用這一種）
const HW_CONFIG_OPEN = HW_CONFIG.map(r => r[0] === '登入要個人密碼' ? [r[0], '不用', ''] : r);
const HW_ROSTER = [
  ['班級', '類別', '項目', '繳交教師', '應交本數', '座號（可留白）'],
  ['一甲', '習作', '國語習作', '王曉明', '2', ''],
  ['一甲', '習作', '數學習作', '王曉明', '2', ''],
  ['一甲', '考卷', '國語考卷', '王曉明', '2', ''],
  ['三甲', '習作', '國語習作', '李大華', '8', ''],
  ['三甲', '習作', '英語習作', '陳小美', '8', ''],
  ['三甲', '考卷', '英語考卷', '陳小美', '8', ''],
  ['五甲', '習作', '社會習作', '林志豪', '6', '1,2,4,5,6,7'],
  ['五甲', '習作', '自然習作', '趙科任', '6', '']
];
const ADMIN = '王曉明';

/* opt.admin：「管理者」那一格要寫什麼（預設是 ADMIN；空字串＝沒有指定）；opt.seed === false＝先不放作業名單 */
function makeHw(opt) {
  opt = opt || {};
  const be = exam.makeBackend(Object.assign({ all: true }, opt));
  be.seed(CONFIG_OPEN.concat([['管理者', opt.admin === undefined ? ADMIN : opt.admin, '']]));
  be.ctx.setup();
  be.hwBook = () => be.env.books[be.env.props.HW_SHEET_ID];
  be.hwSeed = (config, roster) => {
    if (!be.hwBook()) be.ctx.hwSetup();
    be.env.type(be.hwBook(), '設定', config || HW_CONFIG);
    const sh = be.hwBook().getSheetByName('繳交名單');
    const rows = roster || HW_ROSTER;
    be.env.type(be.hwBook(), '繳交名單', rows.map(r => r.concat(['', '', '', '', '', '']).slice(0, 6)));
    for (let r = rows.length + 1; r <= 60; r++) for (let c = 1; c <= 6; c++) { const cell = sh._cell(r, c); if (cell) { cell.v = ''; cell.f = null; } }
    return be.ctx.hwSetup();
  };
  be.hw = (fn, args) => be.post('hw.' + fn, args || []);
  be.hwSheet = name => be.env.dump(be.hwBook(), name);
  /* 取得這位老師的作業繳交登入憑證（還沒有個人密碼就先設定測試用的那一組） */
  be.hwAs = name => {
    const first = be.hw('login');
    if (!first.ok) throw new Error('作業繳交第一步失敗：' + JSON.stringify(first));
    const who = first.names.filter(n => n.name === name)[0];
    const r = be.hw('enter', [first.lobby, { name, password: pwFor(name), create: !(who && who.set) }]);
    if (!r.ok) throw new Error('「' + name + '」登入失敗：' + JSON.stringify(r));
    return r.token;
  };
  if (opt.seed !== false) be.hwSeed();
  return be;
}

module.exports = { makeHw, HW_CONFIG, HW_CONFIG_OPEN, HW_ROSTER, ADMIN, pwFor, CONFIG_OPEN, CODE: path.join(__dirname, '..', 'apps-script', 'Homework.gs') };
