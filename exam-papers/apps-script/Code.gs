/**
 * 定期評量試卷繳交 — 後端（Google Apps Script）
 * ==========================================================================
 * 著作權所有 (c) 2026 imacipadtw-lang，保留一切權利。詳見倉庫 LICENSE。
 *
 * ・這支程式不含任何密碼與教師姓名。登入密碼、命審題名單都寫在試算表的
 *   「設定」「命審題名單」兩個分頁，改了立即生效，不用重新部署。
 * ・登入：老師打開網頁就點選自己的姓名，第一次使用時自己設定個人密碼，以後都用那一組登入。
 *   「設定」分頁的「登入要共用密碼」寫「要」，就改成先輸入全校共用的密碼，才看得到姓名（115.12.22 的做法）。
 *   後端只認登入憑證上的姓名，不採用網頁送來的姓名；每位老師只拿得到自己那幾份試卷的檔名與備註，
 *   其他試卷只知道必交項目交了沒有。個人密碼不留存，試算表「老師登入」分頁只有無法還原的驗證碼。
 * ・老師上傳的檔案存進「部署者自己的雲端硬碟」的收件資料夾。
 *   老師在網頁上可以下載、列印自己命題的試卷（管理者每一份都可以），別人的拿不到；回給網頁的資料不含任何檔案連結。
 * ・命題自我檢核表、審題進度表是紙本，不上傳檔案：兩樣都放在教務組桌上綠色籃子內，審題進度表要簽名並勾選；完成後在網頁打勾。
 * ・管理者（115.12.28）：「設定」分頁的「管理者」填教務組的姓名（可以不只一位）。管理者用自己的個人密碼登入，
 *   多一個「統計管理」分頁：每份試卷的檔名與時間、每位老師的進度、重設老師的個人密碼、LINE 通知設定。
 * ・同一個專案裡可以再放兩個檔案（都可以不放，這支程式照常運作）：
 *   「作業繳交.gs」（倉庫的 homework-submit/apps-script/Homework.gs）＝作業繳交網頁的後端，和這裡共用老師的個人密碼；
 *   「LINE通知.gs」（倉庫的 exam-papers/apps-script/Notify.gs）＝有人繳交時用官方 LINE 通知管理者。
 * ・安裝步驟見同一個資料夾上一層的 README.md。
 *   改了這支程式要「部署 → 管理部署作業 → 編輯 → 新版本 → 部署」，存檔不等於部署。
 */

var BACKEND_VER = '2026.12.31';
var TZ = 'Asia/Taipei';

/* 試算表分頁（名稱請勿更改） */
var TAB = { CONFIG: '設定', ROSTER: '命審題名單', SUMMARY: '進度總表', LOG: '繳交紀錄', NOTE: '印製備註', ACCT: '老師登入' };
var LOG_HEAD = ['時間', '試卷代碼', '年級', '領域', '項目代碼', '項目', '繳交教師', '原始檔名', '存檔檔名', '大小', '版次', '檔案連結'];
var NOTE_HEAD = ['試卷代碼', '年級', '領域', '填寫教師', '備註', '更新時間'];
var ROSTER_HEAD = ['年級', '領域', '命題教師', '審題教師', '迴避情形'];
var ACCT_HEAD = ['教師', '個人密碼', '設定時間', '系統用（不用修改）'];
var ACCT_ON = '已設定';
var ACCT_OFF = '尚未設定';
var ACCT_TIP = '老師第一次登入時自己設定個人密碼；這裡看不到密碼，只看得到設定了沒有。老師忘記密碼時：選單「試卷繳交 → 重設老師的個人密碼」，他下次登入再設定一組。';

/* 每份試卷的繳交項目（115.12.30 起不收解答與其他附件）。hard: true＝紙本（放在教務組桌上綠色籃子內，再打勾，不上傳）；only＝只有領域名稱含這幾個字才有 */
var SLOTS = [
  { id: 'paper',  label: '試卷',           required: true },
  { id: 'check',  label: '命題自我檢核表', required: true, hard: true },
  { id: 'review', label: '審題進度表',     required: true, hard: true },
  { id: 'audio',  label: '聽力音檔',       required: false, only: '英語' }
];

var ALLOWED_EXT = ['doc', 'docx', 'odt', 'pdf', 'ppt', 'pptx', 'xls', 'xlsx', 'jpg', 'jpeg', 'png', 'mp3', 'm4a', 'wav', 'zip'];
var MIME = {
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  odt: 'application/vnd.oasis.opendocument.text',
  pdf: 'application/pdf',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
  mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav',
  zip: 'application/zip'
};

var GRADE_NAME = ['', '一', '二', '三', '四', '五', '六'];
var HARD_SIZE = '紙本';
var MARK_ON = '（紙本）已放綠色籃子內';
var MARK_WAS = '（紙本）已放教務組桌上';       // 115.12.30 下午以前的寫法：那時候打的勾照樣算數，不可以拿掉
var MARK_SIGN = '（紙本）已簽名並勾選';      // 審題進度表
var MARK_OFF = '（紙本）取消勾選';
var MAX_FAILS = 30;          // 全校合計：10 分鐘內共同密碼錯這麼多次，登入先暫停 10 分鐘
var MAX_NAME_FAILS = 5;      // 同一個姓名：10 分鐘內個人密碼錯這麼多次，這個姓名先暫停 10 分鐘（其他老師不受影響）
var FAIL_SECONDS = 600;
var LOBBY_MINUTES = 30;      // 輸入共同密碼之後，要在這段時間內選好姓名、輸入個人密碼
var PW_MIN = 6;              // 個人密碼最少、最多幾個字
var PW_MAX = 64;
var PW_ROUNDS = 100;         // 個人密碼做成驗證碼時重複運算的次數
var PW_KINDS = 4;            // 個人密碼至少要用到幾種不同的字
var EASY_PW = ['password', 'password1', 'password123', 'passw0rd', 'qwerty', 'qwerty123', 'qwertyuiop', 'asdfgh', 'asdfghjkl', 'zxcvbn', 'zxcvbnm',
  '1q2w3e', '1q2w3e4r', '1qaz2wsx', 'abc123', 'abc1234', 'abc12345', 'abcd1234', 'a123456', 'a1234567', 'a12345678', '123456a', '12345678a',
  'aa123456', '1234567890', '123321', '5201314', '1314520', 'iloveyou', 'teacher', 'teacher123', 'admin123', 'welcome1'];
var DEFAULT_FOLDER = '定期評量試卷（教務組收件・請勿分享）';
var NEW_SHEET_NAME = '定期評量試卷繳交_資料表';

var YES_RE = /^(要|需要|是|開|開啟|啟用|Y|YES|TRUE|ON|1)$/i;      // 「設定」分頁的「登入要共用密碼」寫這些＝要；其他（不用、留白、沒有這一列）＝不用
var LOGIN_ROW_TIP = '不用＝老師打開網頁就點選自己的姓名，第一次使用時自己設定個人密碼，以後都用那一組登入。要＝點選姓名之前，先輸入「登入密碼」那一列的共用密碼。改了立刻生效。';
var ADMIN_ROW_TIP = '教務組（管理者）的姓名，和名單上的寫法一樣；不只一位用「、」隔開。管理者用自己的個人密碼登入後，多一個「統計管理」分頁。留白＝不開放。改了立刻生效。';
var ADMIN_KEY = 'pf|#admin';     // 「管理者登入」按鈕輸入錯誤的次數（和每個姓名的次數分開算）
var NOT_READY = { ok: false, error: '系統還在準備中，請通知教務組。' };
var EXPIRED = { ok: false, expired: true, error: '登入已逾時或已失效，請重新登入。' };
var BUSY = { ok: false, error: '同一時間有其他老師正在繳交，請稍候幾秒再試一次。' };


/* ============================== 對外入口 ============================== */

var API = {
  login:  function (a) { return apiLogin_(a[0]); },
  enter:  function (a) { return apiEnter_(a[0], a[1]); },
  status: function (a) { return apiStatus_(a[0]); },
  upload: function (a) { return apiUpload_(a[0], a[1]); },
  mark:   function (a) { return apiMark_(a[0], a[1]); },
  note:   function (a) { return apiNote_(a[0], a[1]); },
  print:  function (a) { return apiPrint_(a[0], a[1]); },
  adminEnter: function (a) { return apiAdminEnter_(a[0], a[1]); },
  admin:  function (a) { return apiAdmin_(a[0], a[1]); }
};
var FAILED = { ok: false, error: '系統暫時無法處理，請稍後再試；若持續發生請通知教務組。' };

function doPost(e) {
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: '請求格式不正確。' }); }
  // 作業繳交：fn 以「hw.」開頭的，交給同一個專案裡的「作業繳交.gs」；繳交主頁的改字：「home.」開頭的，交給「主頁設定.gs」（沒有放那個檔案就當成不支援）
  var other = !body || typeof body !== 'object' || typeof body.fn !== 'string' ? null
    : body.fn.indexOf('hw.') === 0 && typeof hwPost_ === 'function' ? hwPost_
    : body.fn.indexOf('home.') === 0 && typeof homePost_ === 'function' ? homePost_
    : body.fn.indexOf('ec.') === 0 && typeof ecPost_ === 'function' ? ecPost_ : null;      // 英語比賽錄音：「英語錄音.gs」
  if (other) {
    try { return json_(other(body)); }
    catch (err) {
      try { console.error('[' + body.fn + '] ' + (err && err.stack || err)); } catch (e2) { }
      return json_(FAILED);
    }
  }
  if (!body || typeof body !== 'object' || typeof body.fn !== 'string' || !Object.prototype.hasOwnProperty.call(API, body.fn)) {
    return json_({ ok: false, error: '不支援的操作。' });
  }
  var args = Object.prototype.toString.call(body.args) === '[object Array]' ? body.args : [];
  try {
    return json_(API[body.fn](args));
  } catch (err) {
    // 細節只留在 Apps Script 的執行紀錄，不回給網頁
    try { console.error('[' + body.fn + '] ' + (err && err.stack || err)); } catch (e2) { }
    return json_(FAILED);
  }
}

function doGet() {
  return ContentService
    .createTextOutput('定期評量試卷繳交：後端運作中（版本 ' + BACKEND_VER + '）。這個網址是給繳交網頁使用的，不需要直接開啟。')
    .setMimeType(ContentService.MimeType.TEXT);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}


/* ============================== 給教務組用（在試算表或編輯器執行） ============================== */

/** 打開試算表時加上「試卷繳交」選單 */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('試卷繳交')
    .addItem('第一次設定／檢查設定', 'setup')
    .addItem('開啟收件資料夾', 'showFolder')
    .addItem('重新整理進度總表', 'refreshSummary')
    .addItem('重設老師的個人密碼', 'resetTeacherPassword')
    .addSeparator()
    .addItem('開始新的一次評量（封存舊紀錄）', 'startNewExam')
    .addToUi();
}

/** 第一次使用請執行一次：完成授權、建立收件資料夾與紀錄分頁，並檢查設定。可以重複執行。 */
function setup() {
  var ss = ss_(true);
  var props = PropertiesService.getScriptProperties();
  props.setProperty('SHEET_ID', ss.getId());
  try { ss.setSpreadsheetTimeZone(TZ); } catch (err) { }
  ensureTabs_(ss);
  addLoginRow_(ss);
  addAdminRow_(ss);
  secret_();
  var c = { ss: ss, cfg: readConfig_(ss), papers: readPapers_(ss) };
  var acct = syncAccounts_(ss, c.papers);
  clearPauses_(c.papers);
  var folder = folder_(c.cfg);
  rebuildSummary_(c, latest_(ss, true));
  var warn = checkConfig_(c);
  var space = driveSpace_();
  if (space && space.low) warn.push('雲端硬碟剩餘空間只有約 ' + space.text + '，老師上傳檔案可能會失敗，請先清出空間。');
  var lines = [warn.length ? '設定還有地方要補：' : '設定完成，可以部署了。']
    .concat(warn.map(function (w) { return '・' + w; }))
    .concat(space && !space.low ? ['雲端硬碟剩餘空間：約 ' + space.text] : [])
    .concat([
      '名單：' + c.papers.length + ' 份試卷、' + acct.total + ' 位老師（已經設定個人密碼 ' + acct.set + ' 位）',
      '管理者：' + (c.cfg.admins.length ? c.cfg.admins.length + ' 位' : '還沒有指定（「設定」分頁的「管理者」）'),
      '收件資料夾：' + folder.getUrl(),
      '試算表：' + ss.getUrl()
    ]);
  var msg = lines.join('\n');
  Logger.log(msg);
  try { ss.toast(warn.length ? warn.join(' ') : '設定完成。名單 ' + c.papers.length + ' 份試卷。', '試卷繳交', 15); } catch (err) { }
  return msg;
}

/** 解除所有「密碼錯太多次，先暫停 10 分鐘」（共用密碼與每個姓名的個人密碼）。教務組執行「第一次設定／檢查設定」時會做。 */
function clearPauses_(papers) {
  try {
    var cache = CacheService.getScriptCache();
    cache.remove('fails');
    teacherNames_(papers).forEach(function (n) { cache.remove(nameKey_(n)); });
  } catch (err) { }
}

function showFolder() {
  var ss = ss_(false);
  var folder = folder_(readConfig_(ss));
  var html = '<p style="font:15px/1.7 sans-serif">老師上傳的檔案都在這個資料夾（依年級分開）：</p>' +
    '<p style="font:15px/1.7 sans-serif"><a href="' + attr_(folder.getUrl()) + '" target="_blank" rel="noopener">開啟「' + attr_(folder.getName()) + '」</a></p>' +
    '<p style="font:13px/1.7 sans-serif;color:#666">這個資料夾只有您看得到，請不要設定成「知道連結的人都能檢視」。</p>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(420).setHeight(190), '收件資料夾');
}

function refreshSummary() {
  var ss = ss_(false);
  var c = { ss: ss, cfg: readConfig_(ss), papers: readPapers_(ss) };
  rebuildSummary_(c, latest_(ss, true));
  try { ss.toast('進度總表已更新。', '試卷繳交', 5); } catch (err) { }
}

/** 下一次評量：把這次的繳交紀錄、印製備註封存成另一個分頁，並換一個新的收件資料夾。不會刪除任何檔案。 */
function startNewExam() {
  var ui = SpreadsheetApp.getUi();
  var ans = ui.alert('開始新的一次評量',
    '這次的「繳交紀錄」「印製備註」會改名封存（不會刪除），老師上傳的檔案也都留在原本的收件資料夾。老師設定的個人密碼會保留。\n\n' +
    '接著請到「設定」分頁更新評量名稱、日期、收件資料夾名稱，並更新「命審題名單」。\n\n要繼續嗎？', ui.ButtonSet.YES_NO);
  if (ans !== ui.Button.YES) return;
  var ss = ss_(false);
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var stamp = Utilities.formatDate(new Date(), TZ, 'yyyyMMdd-HHmm');
    [TAB.LOG, TAB.NOTE].forEach(function (name) {
      var sh = ss.getSheetByName(name);
      if (sh) sh.setName(name + '_封存_' + stamp);
    });
    PropertiesService.getScriptProperties().deleteProperty('FOLDER_ID');
    ensureTabs_(ss);
    var c = { ss: ss, cfg: readConfig_(ss), papers: readPapers_(ss) };
    rebuildSummary_(c, latest_(ss, true));
  } finally {
    lock.releaseLock();
  }
  ui.alert('已封存', '請到「設定」分頁更新評量名稱、日期與收件資料夾名稱，再更新「命審題名單」。\n\n改好後按選單「第一次設定／檢查設定」，新的收件資料夾就會建立。網址不變，不用重新部署。', ui.ButtonSet.OK);
}

/** 老師忘記個人密碼時：清掉他的設定，下次登入再設定一組。用舊密碼登入中的裝置會被登出。 */
function resetTeacherPassword() {
  var ui = SpreadsheetApp.getUi();
  var ans = ui.prompt('重設老師的個人密碼',
    '請輸入老師的姓名（和「' + TAB.ROSTER + '」分頁上的寫法一樣）。\n\n' +
    '重設以後，這位老師下次登入時再設定一組個人密碼；用舊密碼登入中的裝置會被登出。已經繳交的檔案與紀錄都不受影響。', ui.ButtonSet.OK_CANCEL);
  if (ans.getSelectedButton() !== ui.Button.OK) return;
  var typed = clean_(ans.getResponseText());
  if (!typed) return;
  var ss = ss_(false);
  var roster = teacherNames_(readPapers_(ss));
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  var name = typed, hit, known;
  try {
    var acct = readAccounts_(ss);
    var has = function (n) { return !!acct['n:' + n] || roster.indexOf(n) >= 0; };
    if (!has(name) && /老師$/.test(name)) name = name.replace(/\s*老師$/, '');   // 多打了「老師」兩個字
    known = has(name);
    hit = acct['n:' + name];
    if (hit && hit.hash) saveAccount_(ss, name, hit.row, '');
  } finally {
    lock.releaseLock();
  }
  if (!known) {
    ui.alert('找不到這位老師', '「' + TAB.ROSTER + '」和「' + TAB.ACCT + '」分頁裡都沒有「' + typed + '」。請確認姓名的寫法和名單上一樣。', ui.ButtonSet.OK);
    return;
  }
  try { CacheService.getScriptCache().remove(nameKey_(name)); } catch (err) { }
  if (!hit || !hit.hash) {
    ui.alert('不需要重設', '「' + name + '」目前沒有設定個人密碼，下次登入時設定一組就可以了。', ui.ButtonSet.OK);
    return;
  }
  ui.alert('已重設', '「' + name + '」老師下次登入時，會請他再設定一組個人密碼。', ui.ButtonSet.OK);
}


/* ============================== API ============================== */

function apiLogin_(password) {
  var cache = CacheService.getScriptCache();
  var locked = { ok: false, locked: true, error: '密碼輸入錯誤的次數較多，登入先暫停 10 分鐘。需要協助請洽教務組。' };
  var c = ctx_();
  if (!c) return NOT_READY;
  // 「設定」分頁的「登入要共用密碼」＝不用（預設）：不用先輸入共用密碼，直接列出姓名；
  // 老師第一次點自己的姓名時設定個人密碼，之後都用那一組登入。
  if (!c.cfg.shared) return lobby_(c, { lobby: makeLobby_(c.cfg), open: true });
  var want = normPw_(c.cfg.password);
  if (!want) return NOT_READY;
  var got = normPw_(typeof password === 'string' ? password.slice(0, 200) : '');
  // 沒有輸入：只是網頁在問「要不要共用密碼」，不算輸入錯誤
  if (!got) return { ok: false, needPw: true, error: '請輸入全校共用的密碼。' };
  var fails = Number(cache.get('fails') || 0);
  if (fails >= MAX_FAILS) {
    return locked;
  }
  if (got !== want) {
    // 錯誤次數一筆一筆累計（排隊）：同時送來很多組錯的密碼，也是一組一組算，不會少算。
    // 只有密碼錯的時候才排隊；密碼正確的老師不用等。
    var over = false;
    var gate = LockService.getScriptLock();
    var held = gate.tryLock(5000);               // 等不到（有人正在上傳大檔案）也照樣累計，不會因此放行
    try {
      var seen = Number(cache.get('fails') || 0);
      if (seen >= MAX_FAILS) { over = true; } else { cache.put('fails', String(seen + 1), FAIL_SECONDS); }
    } finally {
      if (held) gate.releaseLock();
    }
    return over ? locked : { ok: false, error: '密碼不正確，請再試一次。' };
  }
  return lobby_(c, { lobby: makeLobby_(c.cfg) });
}

/**
 * 第一步拿得到的資料：老師姓名、是否已經設定個人密碼（要共用密碼時，另外有命題、審題各幾份）。
 * 這裡沒有命審題對照，也沒有任何繳交狀態；那些要用個人密碼進入之後才有。
 */
function lobby_(c, extra) {
  var acct = readAccounts_(c.ss);
  var out = {
    ok: true,
    backend: BACKEND_VER,
    names: teacherNames_(c.papers).map(function (n) {
      var one = { name: n, set: !!(acct['n:' + n] && acct['n:' + n].hash) };
      if (!c.cfg.shared) return one;                        // 不用共用密碼：姓名清單是公開的，不附命題、審題各幾份
      one.author = c.papers.filter(function (p) { return p.author === n; }).length;
      one.reviewer = c.papers.filter(function (p) { return p.reviewer === n && p.author !== n; }).length;
      return one;
    })
  };
  if (extra) Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
  return out;
}

/**
 * 第二步：點選姓名、輸入個人密碼。req.create 為 true＝第一次使用，設定個人密碼。
 * 成功才發給「這位老師」的登入憑證；之後每個動作都只認憑證上的姓名。
 */
function apiEnter_(lobby, req) {
  var c = ctx_();
  if (!c || !checkLobby_(lobby, c.cfg)) return EXPIRED;
  req = req && typeof req === 'object' ? req : {};
  var name = typeof req.name === 'string' ? clean_(req.name) : '';
  if (!name || teacherNames_(c.papers).indexOf(name) < 0) return lobby_(c, { ok: false, error: '名單上沒有這個姓名，請重新選擇。' });
  var pw = personalPw_(req.password);
  var acct = readAccounts_(c.ss)['n:' + name];
  var taken = { ok: false, taken: true, error: '這個姓名已經設定過個人密碼，直接輸入即可。如果不是您設定的，可以請教務組重設。' };

  if (req.create === true) {
    if (acct && acct.hash) return lobby_(c, taken);
    var problem = pwProblem_(pw, c.cfg);
    if (problem) return { ok: false, weak: true, error: problem };
    var hash;
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(25000)) return BUSY;
    try {
      var now = readAccounts_(c.ss)['n:' + name];              // 等候的這段時間，可能已經有人先設定了
      if (now && now.hash) return lobby_(c, taken);
      hash = packPw_(name, pw);
      saveAccount_(c.ss, name, now ? now.row : 0, hash);
    } finally {
      lock.releaseLock();
    }
    c.me = name;
    return bundle_(c, latest_(c.ss, false), { token: makeToken_(c.cfg, name, hash) });
  }

  if (!acct || !acct.hash) {
    return lobby_(c, { ok: false, unset: true, error: '這個姓名目前沒有個人密碼（可能是教務組剛重設），設定一組新的就可以進入。' });
  }
  var cache = CacheService.getScriptCache();
  var key = nameKey_(name);
  var paused = { ok: false, locked: true, error: '這個姓名的個人密碼輸入錯誤的次數較多，先暫停 10 分鐘。需要協助請洽教務組。' };
  if (Number(cache.get(key) || 0) >= MAX_NAME_FAILS) return paused;       // 已經暫停：不用排隊
  // 個人密碼一次只核對一組（排隊）：同時送來很多組，錯誤次數也是一組一組累計，不會少算
  var right = false;
  var gate = LockService.getScriptLock();
  if (!gate.tryLock(25000)) return BUSY;
  try {
    var fails = Number(cache.get(key) || 0);
    if (fails >= MAX_NAME_FAILS) return paused;
    right = !!pw && checkPw_(name, pw, acct.hash);
    // 主頁「查密碼」寄到信箱的那一組：第一次使用時，換成這一組
    var fresh = !right && pw && typeof homeIssued_ === 'function' ? homeIssued_(name, pw) : '';
    if (fresh) { right = true; saveAccount_(c.ss, name, acct.row, fresh); acct = { row: acct.row, hash: fresh }; }
    if (right) cache.remove(key); else cache.put(key, String(fails + 1), FAIL_SECONDS);
  } finally {
    gate.releaseLock();
  }
  if (!right) return { ok: false, error: '個人密碼不正確，請再試一次。忘記的話可以請教務組重設。' };
  c.me = name;
  return bundle_(c, latest_(c.ss, false), { token: makeToken_(c.cfg, name, acct.hash) });
}

function apiStatus_(token) {
  var c = auth_(token);
  if (!c) return EXPIRED;
  notifyNudge_();
  return bundle_(c, latest_(c.ss, false));
}

/** 上傳電子檔（試卷、聽力音檔）：只有這份試卷的命題老師可以。重新上傳會保留舊版，版次自動加一。 */
function apiUpload_(token, req) {
  var c = auth_(token);
  if (!c) return EXPIRED;
  req = req && typeof req === 'object' ? req : {};
  var paper = findPaper_(c.papers, req.paperId);
  if (!paper) return { ok: false, error: '找不到這份試卷的設定，請重新整理頁面。' };
  var slot = findSlot_(req.slot);
  if (!slot || !slotApplies_(slot, paper)) return { ok: false, error: '繳交項目不正確。' };
  if (slot.hard) return { ok: false, error: slot.label + '是紙本，不用上傳：完成後打勾即可。' };
  var teacher = c.me;                                        // 憑證上的姓名；網頁送來的姓名一律不採用
  if (!canUpload_(paper, teacher)) return { ok: false, error: '這份試卷的電子檔由命題老師上傳。' };

  var origName = fileSafe_(req.name);
  var dot = origName.lastIndexOf('.');
  var ext = dot > 0 ? origName.slice(dot + 1).toLowerCase() : '';
  if (origName.length > 120) origName = origName.slice(0, 119 - ext.length) + '.' + ext;   // 檔名太長：保留副檔名
  if (ALLOWED_EXT.indexOf(ext) < 0) return { ok: false, error: '目前可以上傳的檔案類型：' + ALLOWED_EXT.join('、') + '。' };

  var limit = c.cfg.maxMb * 1024 * 1024;
  var b64 = String(req.b64 == null ? '' : req.b64);
  if (b64.length > limit * 1.4 + 1024) return { ok: false, error: '檔案超過 ' + c.cfg.maxMb + ' MB。' };
  var bytes;
  try { bytes = Utilities.base64Decode(b64); } catch (err) { return { ok: false, error: '檔案內容讀不出來，請重新選擇檔案。' }; }
  if (!bytes || !bytes.length) return { ok: false, error: '這個檔案是空的，請重新選擇。' };
  if (bytes.length > limit) return { ok: false, error: '檔案超過 ' + c.cfg.maxMb + ' MB。' };

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(60000)) return BUSY;       // 上傳願意多等一下：前一位老師的大檔案可能要寫好幾秒
  try {
    var before = latest_(c.ss, false);
    var version = (before.maxV[paper.id + '|' + slot.id] || 0) + 1;
    var now = new Date();
    var grade = GRADE_NAME[paper.grade] + '年級';
    var saved = [grade, fileSafe_(paper.subject), slot.label, fileSafe_(teacher), 'v' + version, Utilities.formatDate(now, TZ, 'MMdd-HHmm')].join('_') + '.' + ext;
    var file;
    try {
      file = gradeFolder_(folder_(c.cfg), paper.grade).createFile(Utilities.newBlob(bytes, MIME[ext], saved));
    } catch (err) {
      // 最常見的原因是教務組的雲端硬碟空間不足；細節留在執行紀錄
      try { console.error('[upload／雲端硬碟] ' + (err && err.stack || err)); } catch (e2) { }
      return { ok: false, error: '檔案沒有存進教務組的雲端硬碟（可能是空間不足），這次沒有收到，請通知教務組。' };
    }
    logSheet_(c.ss).appendRow([
      nowStr_(now), paper.id, grade, paper.subject, slot.id, slot.label, teacher,
      origName, saved, sizeText_(bytes.length), String(version), file.getUrl()
    ].map(text_));
    var st = latest_(c.ss, true);
    safeSummary_(c, st);
    notify_('exam', teacher, grade + paper.subject + '：' + slot.label + '（第 ' + version + ' 版）');
    return bundle_(c, st, { version: version });
  } finally {
    lock.releaseLock();
  }
}

/**
 * 下載、列印試卷（115.12.30 管理者：試卷要有列印鈕，印成 A3；開放老師下載自己的考卷）：把最新一版試卷的內容交給網頁，網頁存成檔案，或排成 A3 後列印。
 * 只有這份試卷的命題老師本人和管理者拿得到；其他老師（包括審題老師）一律擋下。只給「試卷」這一項，不給檔案連結。
 */
function apiPrint_(token, req) {
  var c = auth_(token);
  if (!c) return EXPIRED;
  req = req && typeof req === 'object' ? req : {};
  var paper = findPaper_(c.papers, req.paperId);
  if (!paper) return { ok: false, error: '找不到這份試卷的設定，請重新整理頁面。' };
  if (!canUpload_(paper, c.me) && !isAdmin_(c)) return { ok: false, error: '這份試卷由命題老師本人或教務組下載、列印。' };
  var f = latest_(c.ss, true).files[paper.id], e = f && f.paper;
  if (!e) return { ok: false, error: '這份試卷還沒有上傳，上傳後就可以下載、列印。' };
  var m = /\/d\/([\w-]+)/.exec(e.url || '');
  try {
    if (!m) throw new Error('紀錄裡沒有檔案編號');
    var file = DriveApp.getFileById(m[1]);
    if (file.isTrashed()) throw new Error('檔案已經在垃圾桶');
    return { ok: true, name: e.name, v: e.v, b64: Utilities.base64Encode(file.getBlob().getBytes()) };
  } catch (err) {
    try { console.error('[print] ' + (err && err.stack || err)); } catch (e2) { }
    return { ok: false, error: '在教務組的雲端硬碟找不到這個檔案，請重新上傳，或通知教務組。' };
  }
}

/** 紙本項目：完成後打勾；可以取消。命題自我檢核表由命題老師勾，審題進度表由命題或審題老師其中一位勾。 */
function apiMark_(token, req) {
  var c = auth_(token);
  if (!c) return EXPIRED;
  req = req && typeof req === 'object' ? req : {};
  var paper = findPaper_(c.papers, req.paperId);
  if (!paper) return { ok: false, error: '找不到這份試卷的設定，請重新整理頁面。' };
  var slot = findSlot_(req.slot);
  if (!slot || !slot.hard || !slotApplies_(slot, paper)) return { ok: false, error: '這個項目不是用打勾的方式繳交。' };
  var teacher = c.me;
  if (!canMark_(paper, slot, teacher)) {
    return { ok: false, error: slot.id === 'review' ? '審題進度表由這份試卷的命題或審題老師打勾。' : slot.label + '由這份試卷的命題老師打勾。' };
  }
  if (typeof req.done !== 'boolean') return { ok: false, error: '請求格式不正確。' };

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return BUSY;
  try {
    var before = latest_(c.ss, false);
    var isOn = !!(before.files[paper.id] && before.files[paper.id][slot.id]);
    if (isOn === req.done) return bundle_(c, before);          // 狀態沒變：不重複記錄
    logSheet_(c.ss).appendRow([
      nowStr_(new Date()), paper.id, GRADE_NAME[paper.grade] + '年級', paper.subject, slot.id, slot.label, teacher,
      req.done ? (slot.id === 'review' ? MARK_SIGN : MARK_ON) : MARK_OFF, '', HARD_SIZE, '', ''
    ].map(text_));
    var st = latest_(c.ss, true);
    safeSummary_(c, st);
    if (req.done) notify_('exam', teacher, GRADE_NAME[paper.grade] + '年級' + paper.subject + '：' + slot.label + (slot.id === 'review' ? '（紙本，已簽名並勾選）' : '（紙本，已放在綠色籃子內）'));
    return bundle_(c, st);
  } finally {
    lock.releaseLock();
  }
}

/** 給教務組的印製備註（例如：需彩色、特殊紙張、份數）：只有這份試卷的命題老師可以寫、看得到 */
function apiNote_(token, req) {
  var c = auth_(token);
  if (!c) return EXPIRED;
  req = req && typeof req === 'object' ? req : {};
  var paper = findPaper_(c.papers, req.paperId);
  if (!paper) return { ok: false, error: '找不到這份試卷的設定，請重新整理頁面。' };
  var teacher = c.me;
  if (!canUpload_(paper, teacher)) return { ok: false, error: '印製備註由這份試卷的命題老師填寫。' };
  var text = clean_(req.text).slice(0, 300);

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return BUSY;
  try {
    var sh = noteSheet_(c.ss);
    var n = sh.getLastRow();
    var ids = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(function (r) { return cell_(r[0]); }) : [];
    var row = [paper.id, GRADE_NAME[paper.grade] + '年級', paper.subject, teacher, text, nowStr_(new Date())].map(text_);
    var i = ids.indexOf(paper.id);
    if (i >= 0) sh.getRange(i + 2, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
    var st = latest_(c.ss, true);
    safeSummary_(c, st);
    if (text) notify_('exam', teacher, GRADE_NAME[paper.grade] + '年級' + paper.subject + '　印製備註：' + (text.length > 60 ? text.slice(0, 60) + '…' : text));
    return bundle_(c, st);
  } finally {
    lock.releaseLock();
  }
}


/* ============================== 管理者（教務組） ============================== */

/** 有人繳交時通知管理者：專案裡有「LINE通知.gs」而且設定好了才會傳；這裡出任何錯都不影響老師的繳交 */
function notify_(app, who, text) {
  try { if (typeof lineQueue_ === 'function') lineQueue_(app, who, text); }
  catch (err) { try { console.error('[通知] ' + (err && err.stack || err)); } catch (e2) { } }
}

/** 有老師讀取狀態時順便看一下有沒有到時間還沒傳的通知（很快；沒有 LINE 通知的程式就什麼都不做） */
function notifyNudge_() {
  try { if (typeof lineNudge_ === 'function') lineNudge_(); }
  catch (err) { try { console.error('[通知] ' + (err && err.stack || err)); } catch (e2) { } }
}

function isAdmin_(c) { return !!c.me && c.cfg.admins.indexOf(c.me) >= 0; }

/**
 * 登入頁的「管理者登入」按鈕：只輸入密碼，和「設定」分頁「管理者」那幾位的個人密碼比對（試卷繳交、作業繳交共用）。
 * 回傳 { ok, name, hash } 或 { ok: false, error … }。管理者一樣可以點自己的姓名登入，效果相同。
 */
function adminMatch_(c, pw) {
  var admins = c.cfg.admins;
  if (!admins.length) return { ok: false, noAdmin: true, error: '還沒有指定管理者，請教務組在試算表「設定」分頁的「管理者」填上姓名。' };
  var acct = readAccounts_(c.ss);
  var ready = admins.filter(function (n) { return acct['n:' + n] && acct['n:' + n].hash; });
  if (!ready.length) return { ok: false, unset: true, error: '管理者還沒有設定個人密碼：先點選自己的姓名登入一次、設定密碼，之後就可以用這個按鈕。' };
  var cache = CacheService.getScriptCache();
  var paused = { ok: false, locked: true, error: '管理者密碼輸入錯誤的次數較多，先暫停 10 分鐘。' };
  if (Number(cache.get(ADMIN_KEY) || 0) >= MAX_NAME_FAILS) return paused;
  var hit = '';
  var gate = LockService.getScriptLock();
  if (!gate.tryLock(25000)) return BUSY;
  try {
    var fails = Number(cache.get(ADMIN_KEY) || 0);
    if (fails >= MAX_NAME_FAILS) return paused;
    if (pw) ready.forEach(function (n) { if (!hit && checkPw_(n, pw, acct['n:' + n].hash)) hit = n; });
    if (hit) cache.remove(ADMIN_KEY); else cache.put(ADMIN_KEY, String(fails + 1), FAIL_SECONDS);
  } finally {
    gate.releaseLock();
  }
  if (!hit) return { ok: false, error: '管理者密碼不正確，請再試一次。' };
  return { ok: true, name: hit, hash: acct['n:' + hit].hash };
}

function apiAdminEnter_(lobby, req) {
  var c = ctx_();
  if (!c || !checkLobby_(lobby, c.cfg)) return EXPIRED;
  req = req && typeof req === 'object' ? req : {};
  var hit = adminMatch_(c, personalPw_(req.password));
  if (!hit.ok) return hit;
  c.me = hit.name;
  return bundle_(c, latest_(c.ss, false), { token: makeToken_(c.cfg, hit.name, hit.hash) });
}

/** 每位老師的個人密碼設定了沒有、什麼時候設定的（看不到密碼） */
function acctList_(ss, names) {
  var sh = ss.getSheetByName(TAB.ACCT);
  var n = sh ? sh.getLastRow() : 0;
  var when = {};
  var acct = readAccounts_(ss);
  if (n > 1) grid_(sh, 2, n, ACCT_HEAD.length).forEach(function (r, i) {
    var name = clean_(r[0]);
    if (name && acct['n:' + name] && acct['n:' + name].row === i + 2) when['n:' + name] = timeStr_(r[2]);
  });
  return names.map(function (name) {
    var a = acct['n:' + name], set = !!(a && a.hash);
    return { name: name, set: set, at: set ? (when['n:' + name] || '') : '' };
  });
}

/** 管理者替老師重設個人密碼（和試算表選單「重設老師的個人密碼」同一件事）。自己的不能在網頁上重設 */
function adminReset_(c, name) {
  name = clean_(name);
  if (!name) return { ok: false, error: '請選擇要重設的老師。' };
  if (name === c.me) return { ok: false, error: '自己的個人密碼請在試算表的選單「試卷繳交 → 重設老師的個人密碼」重設。' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return BUSY;
  var hit;
  try {
    hit = readAccounts_(c.ss)['n:' + name];
    if (hit && hit.hash) saveAccount_(c.ss, name, hit.row, '');
  } finally {
    lock.releaseLock();
  }
  if (!hit) return { ok: false, error: '名單上沒有這位老師。' };
  try { CacheService.getScriptCache().remove(nameKey_(name)); } catch (err) { }
  return { ok: true, was: !!hit.hash };
}

/** LINE 通知的狀態與設定（試卷繳交、作業繳交共用）。專案裡沒有「LINE通知.gs」時回報還沒安裝 */
function lineInfo_() {
  if (typeof lineState_ !== 'function') return { installed: false, ready: false, on: false };
  try { return lineState_(); } catch (err) { return { installed: true, ready: false, on: false, error: '讀不到 LINE 通知的設定。' }; }
}
/** 通知裡附的「統計管理」網址：管理者打開統計管理時，由網頁帶過來記下 */
function lineSiteNote_(app, site) {
  try { if (typeof lineSite_ === 'function' && typeof lineProps_ === 'function') lineSite_(lineProps_(), { app: app, site: site }); } catch (err) { }
}
function adminLine_(req) {
  if (typeof lineAdmin_ !== 'function') return { ok: false, error: 'LINE 通知的程式還沒有放進這個專案（LINE通知.gs）。' };
  return lineAdmin_(req);
}

/** 管理者才看得到的資料：每份試卷每個項目的檔名、時間、版次、備註，每位老師的個人密碼狀態，試算表與收件資料夾的網址 */
function adminData_(c) {
  var st = latest_(c.ss, false);
  var folderUrl = '';
  try { folderUrl = folder_(c.cfg).getUrl(); } catch (err) { }
  return {
    papers: c.papers.map(function (p) {
      var f = st.files[p.id] || {}, slots = {};
      SLOTS.forEach(function (s) {
        var e = f[s.id];
        if (!e || !slotApplies_(s, p)) return;
        slots[s.id] = e.hard ? { hard: true, at: e.at, by: e.by } : { at: e.at, by: e.by, name: e.name, size: e.size, v: e.v };
      });
      return { id: p.id, grade: p.grade, subject: p.subject, author: p.author, reviewer: p.reviewer, recusal: p.recusal, slots: slots, note: st.notes[p.id] || '' };
    }),
    accounts: acctList_(c.ss, teacherNames_(c.papers)),
    admins: c.cfg.admins,
    links: { sheet: c.ss.getUrl(), folder: folderUrl },
    line: lineInfo_()
  };
}

/** 管理者的動作：op＝data（統計資料）、reset（重設老師的個人密碼）、line（LINE 通知設定） */
function apiAdmin_(token, req) {
  var c = auth_(token);
  if (!c) return EXPIRED;
  if (!isAdmin_(c)) return { ok: false, error: '這一頁只有管理者可以使用。' };
  req = req && typeof req === 'object' ? req : {};
  lineSiteNote_('exam', req.site);
  var extra = {};
  if (req.op === 'reset') {
    var r = adminReset_(c, req.name);
    if (!r.ok) return r;
    extra.reset = { name: clean_(req.name), was: r.was };
  } else if (req.op === 'line') {
    var l = adminLine_(req);
    if (!l.ok) return l;
    extra.lineMsg = l.msg || '';
  } else if (req.op !== 'data') {
    return { ok: false, error: '不支援的操作。' };
  }
  var out = bundle_(c, latest_(c.ss, false), extra);
  out.adminData = adminData_(c);
  return out;
}


/* ============================== 登入憑證與個人密碼 ============================== */

function secret_() {
  var props = PropertiesService.getScriptProperties();
  var s = props.getProperty('TOKEN_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('TOKEN_SECRET', s); }
  return s;
}
/** 簽章裡含共同密碼：教務組改了共同密碼，已經發出去的憑證就全部失效 */
function sign_(text, cfg) {
  var key = secret_() + '|' + normPw_(cfg.password);
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(text, key, Utilities.Charset.UTF_8));
}

/** 可以登入了沒有：不用共用密碼時隨時可以；要共用密碼時，「設定」分頁要先填好那一組 */
function ready_(cfg) {
  return !cfg.shared || !!normPw_(cfg.password);
}

/** 第一步的憑證：只能拿來選姓名、輸入個人密碼，不能讀寫任何繳交資料（要共用密碼時，另外證明「知道共用密碼」） */
function makeLobby_(cfg) {
  var exp = String(Date.now() + LOBBY_MINUTES * 60000);
  return 'L:' + exp + ':' + sign_('L|' + exp, cfg);
}
function checkLobby_(token, cfg) {
  if (typeof token !== 'string' || !ready_(cfg)) return false;
  var p = token.split(':');
  if (p.length !== 3 || p[0] !== 'L' || !/^\d{10,16}$/.test(p[1])) return false;
  if (Number(p[1]) < Date.now()) return false;
  return sign_('L|' + p[1], cfg) === p[2];
}

/**
 * 老師的登入憑證：到期時間、姓名、簽章。
 * 簽章裡含這位老師個人密碼的驗證碼：教務組重設（或他重新設定）之後，舊憑證就失效。
 */
function makeToken_(cfg, name, hash) {
  var exp = String(Date.now() + cfg.hours * 3600000);
  return 'T:' + exp + ':' + encodeURIComponent(name) + ':' + sign_('T|' + exp + '|' + name + '|' + hash, cfg);
}
/** 憑證有效：回傳上面的姓名；無效、過期、姓名已不在名單上、個人密碼已重設：回傳空字串 */
function tokenName_(token, c) {
  if (typeof token !== 'string' || !ready_(c.cfg)) return '';
  var p = token.split(':');
  if (p.length !== 4 || p[0] !== 'T' || !/^\d{10,16}$/.test(p[1])) return '';
  if (Number(p[1]) < Date.now()) return '';
  var name = '';
  try { name = decodeURIComponent(p[2]); } catch (err) { return ''; }
  if (!name || (teacherNames_(c.papers).indexOf(name) < 0 && c.cfg.admins.indexOf(name) < 0)) return '';
  var acct = readAccounts_(c.ss)['n:' + name];
  if (!acct || !acct.hash) return '';
  return sign_('T|' + p[1] + '|' + name + '|' + acct.hash, c.cfg) === p[3] ? name : '';
}
/** 每個要登入才能做的動作都先經過這裡；c.me＝憑證上的老師姓名 */
function auth_(token) {
  var c = ctx_();
  if (!c) return null;
  var me = tokenName_(token, c);
  if (!me) return null;
  c.me = me;
  return c;
}

/** 個人密碼：全形英數轉成半形、去掉頭尾空白；大小寫有分別 */
function personalPw_(v) {
  return half_(typeof v === 'string' ? v.slice(0, 200) : '').replace(/^\s+|\s+$/g, '');
}
/** 設定個人密碼時的檢查；沒有問題回傳空字串 */
function pwProblem_(pw, cfg) {
  if (pw.length < PW_MIN) return '個人密碼至少 ' + PW_MIN + ' 個字。';
  if (pw.length > PW_MAX) return '個人密碼最多 ' + PW_MAX + ' 個字。';
  var mine = normPw_(pw), shared = cfg.shared ? normPw_(cfg.password) : '';
  if (mine && shared && (shared.indexOf(mine) >= 0 || mine.indexOf(shared) >= 0)) return '個人密碼和全校共用的密碼太接近，換一組比較安心。';
  if (easyPw_(pw)) return '這組密碼比較容易被猜到（例如 123456，或只用兩三種字重複），換一組比較安心。';
  return '';
}
/** 用到的字不到 4 種（888888、121212、aabbcc）、連號（123456、abcdef、654321）、最常見的幾組 */
function easyPw_(pw) {
  var low = pw.toLowerCase();
  if (EASY_PW.indexOf(low) >= 0) return true;
  var seen = {}, kinds = 0, up = true, down = true;
  for (var i = 0; i < low.length; i++) {
    var k = 'c' + low.charAt(i);
    if (!seen[k]) { seen[k] = true; kinds++; }
    if (i) {
      var d = low.charCodeAt(i) - low.charCodeAt(i - 1);
      if (d !== 1) up = false;
      if (d !== -1) down = false;
    }
  }
  return kinds < PW_KINDS || up || down;
}

/**
 * 個人密碼不留存，只存「驗證碼」：v1$金鑰代號$隨機值$運算結果。
 * 運算要用到指令碼屬性裡的 TOKEN_SECRET，所以只拿到試算表的人也無法反推密碼。
 */
function hashPw_(name, pw, salt) {
  var key = secret_();
  var h = salt + '|' + name + '|' + pw;
  for (var i = 0; i < PW_ROUNDS; i++) {
    h = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(h, key, Utilities.Charset.UTF_8));
  }
  return h;
}
/** 金鑰代號：試算表被複製到別的專案（金鑰不同）時，舊的驗證碼認不得，就當成還沒設定 */
function kid_() {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature('kid', secret_(), Utilities.Charset.UTF_8)).slice(0, 8);
}
function packPw_(name, pw) {
  var salt = Utilities.getUuid().replace(/-/g, '');
  return ['v1', kid_(), salt, hashPw_(name, pw, salt)].join('$');
}
function checkPw_(name, pw, stored) {
  var p = String(stored).split('$');
  return p.length === 4 && hashPw_(name, pw, p[2]) === p[3];
}
function nameKey_(name) { return ('pf|' + name).slice(0, 200); }

/** 讀「老師登入」分頁 → { 'n:姓名': { row: 第幾列, hash: 驗證碼 } }。還沒設定、或不是這把金鑰做的，hash 是空字串；同一個姓名只認第一列 */
function readAccounts_(ss) {
  var out = {};
  var sh = ss.getSheetByName(TAB.ACCT);
  var n = sh ? sh.getLastRow() : 0;
  if (n < 2) return out;
  var kid = kid_();
  grid_(sh, 2, n, ACCT_HEAD.length).forEach(function (r, i) {
    var name = clean_(r[0]);
    if (!name || out['n:' + name]) return;
    var h = cell_(r[3]), p = h.split('$');
    out['n:' + name] = { row: i + 2, hash: p.length === 4 && p[0] === 'v1' && p[1] === kid && p[2] && p[3] ? h : '' };
  });
  return out;
}

function acctSheet_(ss) {
  var sh = ss.getSheetByName(TAB.ACCT);
  if (!sh) {
    sh = textSheet_(ss, TAB.ACCT, ACCT_HEAD);
    sh.setColumnWidth(1, 130); sh.setColumnWidth(2, 110); sh.setColumnWidth(3, 170); sh.setColumnWidth(4, 220);
    sh.getRange(1, 6).setValue(text_(ACCT_TIP));
  }
  if (sh.getMaxColumns() < ACCT_HEAD.length) sh.insertColumnsAfter(sh.getMaxColumns(), ACCT_HEAD.length - sh.getMaxColumns());
  return sh;
}
/** 寫一位老師的那一列；hash 是空字串＝清掉（尚未設定）。row 是 0＝加在最後 */
function saveAccount_(ss, name, row, hash) {
  var sh = acctSheet_(ss);
  var line = [name, hash ? ACCT_ON : ACCT_OFF, hash ? nowStr_(new Date()) : '', hash].map(text_);
  if (row) sh.getRange(row, 1, 1, line.length).setValues([line]); else sh.appendRow(line);
}
/**
 * 把名單上的老師補進「老師登入」分頁，並讓「個人密碼」那一欄和實際狀態一致
 *（例如有人手動清掉驗證碼、或整份試算表是從別的專案複製來的）。不會刪除任何一列。
 */
function syncAccounts_(ss, papers) {
  var sh = acctSheet_(ss);
  var names = teacherNames_(papers);
  var count = function (acct) { return names.filter(function (n) { return acct['n:' + n] && acct['n:' + n].hash; }).length; };
  var lock = LockService.getScriptLock(), locked = false;
  try { locked = lock.tryLock(15000); } catch (err) { }
  if (!locked) return { total: names.length, set: count(readAccounts_(ss)) };   // 有老師正在繳交：這次先不整理，避免蓋掉他剛設定的密碼
  try {
    var acct = readAccounts_(ss);
    var n = sh.getLastRow();
    if (n > 1) {
      grid_(sh, 2, n, ACCT_HEAD.length).forEach(function (r, i) {
        var name = clean_(r[0]);
        if (!name) return;
        var a = acct['n:' + name];
        var on = !!(a && a.row === i + 2 && a.hash);
        if (on) { if (cell_(r[1]) !== ACCT_ON) sh.getRange(i + 2, 2).setValue(text_(ACCT_ON)); return; }
        if (cell_(r[1]) !== ACCT_OFF || cell_(r[2]) || cell_(r[3])) sh.getRange(i + 2, 1, 1, ACCT_HEAD.length).setValues([[name, ACCT_OFF, '', ''].map(text_)]);
      });
    }
    names.forEach(function (name) { if (!acct['n:' + name]) sh.appendRow([name, ACCT_OFF, '', ''].map(text_)); });
    return { total: names.length, set: count(acct) };
  } finally {
    lock.releaseLock();
  }
}


/* ============================== 讀設定與名單 ============================== */

function ctx_() {
  var ss = ss_(false);
  if (!ss) return null;
  return { ss: ss, cfg: readConfig_(ss), papers: readPapers_(ss) };
}

/** 綁在試算表上的專案：用那一份試算表。獨立專案：用 setup 記下的那一份（第一次執行 setup 時自動建立）。 */
function ss_(create) {
  var ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (err) { }
  if (ss) return ss;
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (err) { } }
  if (!create) return null;
  ss = SpreadsheetApp.create(NEW_SHEET_NAME);
  props.setProperty('SHEET_ID', ss.getId());
  return ss;
}

function readConfig_(ss) {
  var cfg = { shared: false, admins: [], password: '', school: '', term: '', exam: '', examStart: '', examEnd: '', deadline: '', titleSample: '', folder: DEFAULT_FOLDER, maxMb: 20, hours: 12 };
  var sh = ss.getSheetByName(TAB.CONFIG);
  var n = sh ? sh.getLastRow() : 0;
  if (!n) return cfg;
  var tz = TZ;
  try { tz = ss.getSpreadsheetTimeZone() || TZ; } catch (err) { }
  grid_(sh, 1, n, 2).forEach(function (r) {
    var key = half_(cell_(r[0])).replace(/[\s:：]/g, '').toUpperCase();
    var v = r[1];
    switch (key) {
      case '登入要共用密碼': cfg.shared = YES_RE.test(half_(cell_(v)).replace(/\s/g, '')); break;
      case '管理者': cfg.admins = adminList_(v); break;
      case '登入密碼': cfg.password = isDate_(v) ? '' : String(v == null ? '' : v).replace(/^'/, ''); break;
      case '學校名稱': cfg.school = cell_(v); break;
      case '學期': cfg.term = cell_(v); break;
      case '評量名稱': cfg.exam = cell_(v); break;
      case '評量開始日': cfg.examStart = dateStr_(v, tz); break;
      case '評量結束日': cfg.examEnd = dateStr_(v, tz); break;
      case '繳交期限': cfg.deadline = dateStr_(v, tz); break;
      case '試卷抬頭範例': cfg.titleSample = cell_(v); break;
      case '收件資料夾名稱': cfg.folder = fileSafe_(cell_(v)).slice(0, 80) || DEFAULT_FOLDER; break;
      case '單檔上限MB': cfg.maxMb = clampNum_(v, 1, 30, 20); break;
      case '登入有效小時': cfg.hours = clampNum_(v, 1, 168, 12); break;
    }
  });
  if (cfg.examStart && !cfg.examEnd) cfg.examEnd = cfg.examStart;
  return cfg;
}

/** 「管理者」那一格：姓名用頓號、逗號或空白隔開；多打的「老師」兩個字會去掉；最多 10 位 */
function adminList_(v) {
  var seen = {}, out = [];
  clean_(v).split(/[、,，;；\/\s]+/).forEach(function (n) {
    n = n.replace(/老師$/, '');
    if (n && !seen['n:' + n] && out.length < 10) { seen['n:' + n] = true; out.push(n); }
  });
  return out;
}

/** 讀「命審題名單」：年級｜領域｜命題教師｜審題教師｜迴避情形。空白列、看不懂年級的列會略過；同年級同領域重複時取第一列。 */
function readPapers_(ss) {
  var sh = ss.getSheetByName(TAB.ROSTER);
  var n = sh ? sh.getLastRow() : 0;
  if (!n) return [];
  var rows = grid_(sh, 1, n, Math.max(5, sh.getLastColumn()));
  var col = null, start = 0;
  for (var i = 0; i < rows.length && i < 10 && !col; i++) {
    col = headerCols_(rows[i]);
    if (col) start = i + 1;
  }
  if (!col) col = { grade: 0, subject: 1, author: 2, reviewer: 3, recusal: 4 };   // 沒有標題列：照預設的欄位順序
  var out = [], seen = {};
  for (var j = start; j < rows.length; j++) {
    var r = rows[j];
    var grade = gradeNum_(r[col.grade]);
    var subject = clean_(r[col.subject]);
    var author = clean_(r[col.author]);
    if (!grade || !subject || !author) continue;
    var id = 'g' + grade + '-' + subject;
    if (seen[id]) continue;
    seen[id] = true;
    out.push({
      id: id, grade: grade, subject: subject, author: author,
      reviewer: col.reviewer >= 0 ? clean_(r[col.reviewer]) : '',
      recusal: col.recusal >= 0 ? clean_(r[col.recusal]) : ''
    });
  }
  return out;
}

function headerCols_(row) {
  var c = { grade: -1, subject: -1, author: -1, reviewer: -1, recusal: -1 };
  for (var i = 0; i < row.length; i++) {
    var t = cell_(row[i]);
    if (!t) continue;
    if (c.grade < 0 && t.indexOf('年級') >= 0) c.grade = i;
    else if (c.subject < 0 && (t.indexOf('領域') >= 0 || t.indexOf('科目') >= 0)) c.subject = i;
    else if (c.author < 0 && t.indexOf('命題') >= 0) c.author = i;
    else if (c.reviewer < 0 && t.indexOf('審題') >= 0) c.reviewer = i;
    else if (c.recusal < 0 && t.indexOf('迴避') >= 0) c.recusal = i;
  }
  return c.grade >= 0 && c.subject >= 0 && c.author >= 0 ? c : null;
}

function gradeNum_(v) {
  if (typeof v === 'number') return v >= 1 && v <= 6 && Math.floor(v) === v ? v : 0;
  var s = half_(cell_(v)).replace(/\s/g, '');
  if (!s) return 0;
  var m = s.match(/\d+/);
  if (m) return m[0].length === 1 && +m[0] >= 1 && +m[0] <= 6 ? +m[0] : 0;
  for (var i = 0; i < s.length; i++) {
    var k = '一二三四五六'.indexOf(s.charAt(i));
    if (k >= 0) return k + 1;
  }
  return 0;
}

function teacherNames_(papers) {
  var seen = {}, out = [];
  papers.forEach(function (p) {
    [p.author, p.reviewer].forEach(function (n) { if (n && !seen['n:' + n]) { seen['n:' + n] = true; out.push(n); } });
  });
  return out;
}

function checkConfig_(c) {
  var w = [];
  if (c.cfg.shared && !normPw_(c.cfg.password)) w.push('「設定」分頁寫了登入要共用密碼，但還沒有填登入密碼，老師目前無法登入。');
  if (!c.papers.length) w.push('「命審題名單」還沒有資料。');
  if (!c.cfg.deadline) w.push('「設定」分頁的繳交期限還沒填，或寫法看不懂（請寫成 2027-01-05）。');
  if (!c.cfg.examStart) w.push('「設定」分頁的評量開始日還沒填，或寫法看不懂（請寫成 2027-01-12）。');
  var noReviewer = c.papers.filter(function (p) { return !p.reviewer; }).length;
  if (noReviewer) w.push('名單裡有 ' + noReviewer + ' 份試卷沒有填審題教師。');
  return w;
}

function findPaper_(papers, id) {
  id = String(id == null ? '' : id);
  for (var i = 0; i < papers.length; i++) if (papers[i].id === id) return papers[i];
  return null;
}
function findSlot_(id) {
  for (var i = 0; i < SLOTS.length; i++) if (SLOTS[i].id === id) return SLOTS[i];
  return null;
}
function slotApplies_(slot, paper) { return !slot.only || paper.subject.indexOf(slot.only) >= 0; }
/** 電子檔與印製備註：只有命題老師。紙本打勾：命題老師；審題進度表另外開放給審題老師 */
function canUpload_(paper, me) { return !!me && me === paper.author; }
function canMark_(paper, slot, me) { return !!me && (me === paper.author || (slot.id === 'review' && me === paper.reviewer)); }


/* ============================== 讀寫紀錄 ============================== */

/**
 * 每份試卷、每個項目「目前」的狀態：電子檔取最新一筆，紙本取最後一次打勾／取消。
 * withLinks 只給進度總表用；回給網頁的一律不含檔案連結（見 publicStatus_）。
 */
function latest_(ss, withLinks) {
  var out = { files: {}, notes: {}, maxV: {} };
  var log = ss.getSheetByName(TAB.LOG);
  var n = log ? log.getLastRow() : 0;
  if (n > 1) {
    grid_(log, 2, n, LOG_HEAD.length).forEach(function (r) {
      var pid = cell_(r[1]), sid = cell_(r[4]);
      var slot = findSlot_(sid);
      if (!pid || !slot) return;
      var isMark = cell_(r[9]) === HARD_SIZE;
      if (!!slot.hard !== isMark) return;
      var f = out.files[pid] || (out.files[pid] = {});
      if (isMark) {
        if ([MARK_ON, MARK_SIGN, MARK_WAS].indexOf(cell_(r[7])) >= 0) f[sid] = { hard: true, at: timeStr_(r[0]), by: cell_(r[6]) };
        else delete f[sid];
        return;
      }
      var v = Number(cell_(r[10])) || 1;
      var key = pid + '|' + sid;
      if (!(out.maxV[key] >= v)) out.maxV[key] = v;
      var e = { at: timeStr_(r[0]), by: cell_(r[6]), name: cell_(r[7]), size: cell_(r[9]), v: v };
      if (withLinks) { e.saved = cell_(r[8]); e.url = cell_(r[11]); }
      f[sid] = e;
    });
  }
  var note = ss.getSheetByName(TAB.NOTE);
  var m = note ? note.getLastRow() : 0;
  if (m > 1) {
    grid_(note, 2, m, NOTE_HEAD.length).forEach(function (r) {
      var pid = cell_(r[0]);
      if (pid) out.notes[pid] = cell_(r[4]);
    });
  }
  return out;
}

/**
 * 回給網頁的狀態：只列白名單欄位，沒有檔案連結、沒有雲端硬碟裡的檔名。依登入的老師（c.me）決定給多少：
 *   自己命題的試卷：每個項目的檔名、大小、版次、時間，以及印製備註；
 *   自己審題的試卷：只有「審題進度表」那一項的時間與勾選人；
 *   其他：只有必交項目「交了沒有」（給「繳交進度」用），沒有檔名、時間、備註。
 */
function publicStatus_(st, c) {
  var out = { files: {}, notes: {} };
  c.papers.forEach(function (p) {
    var mine = p.author === c.me, rev = p.reviewer === c.me;
    var f = st.files[p.id];
    if (f) {
      var o = {};
      SLOTS.forEach(function (s) {
        var e = f[s.id];
        if (!e || !slotApplies_(s, p)) return;
        if (mine || (rev && s.id === 'review')) o[s.id] = e.hard ? { hard: true, at: e.at, by: e.by } : { at: e.at, by: e.by, name: e.name, size: e.size, v: e.v };
        else if (s.required) o[s.id] = { on: true };
      });
      if (Object.keys(o).length) out.files[p.id] = o;
    }
    if (mine && Object.prototype.hasOwnProperty.call(st.notes, p.id)) out.notes[p.id] = st.notes[p.id];
  });
  return out;
}

function publicConfig_(c) {
  var f = c.cfg;
  return {
    backend: BACKEND_VER,
    school: f.school, term: f.term, exam: f.exam,
    examStart: f.examStart, examEnd: f.examEnd, deadline: f.deadline, titleSample: f.titleSample,
    shared: !!f.shared, maxMb: f.maxMb, allowedExt: ALLOWED_EXT, slots: SLOTS,
    papers: c.papers.map(function (p) { return { id: p.id, grade: p.grade, subject: p.subject, author: p.author, reviewer: p.reviewer }; })
  };
}

function bundle_(c, st, extra) {
  var out = { ok: true, me: c.me, config: publicConfig_(c), status: publicStatus_(st, c) };
  if (isAdmin_(c)) out.admin = true;
  if (extra) Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
  return out;
}

/** 重畫「進度總表」：教務組送印前一眼看完，電子檔可以直接點連結開啟 */
function rebuildSummary_(c, st) {
  var sh = c.ss.getSheetByName(TAB.SUMMARY) || summarySheet_(c.ss);
  var head = ROSTER_HEAD
    .concat(SLOTS.map(function (s) { return s.label + (s.hard ? '（紙本）' : ''); }))
    .concat(['必交項目', '印製備註']);
  var values = [head.map(text_)];
  c.papers.forEach(function (p) {
    var f = st.files[p.id] || {};
    var row = [GRADE_NAME[p.grade] + '年級', p.subject, p.author, p.reviewer, p.recusal].map(text_);
    var need = 0, done = 0;
    SLOTS.forEach(function (s) {
      if (!slotApplies_(s, p)) { row.push(text_('—')); return; }
      var hit = f[s.id];
      if (s.required) { need++; if (hit) done++; }
      if (!hit) { row.push(s.required ? text_('尚未收到') : ''); return; }
      if (s.hard) { row.push(text_((s.id === 'review' ? '✓ 已簽名勾選（' : '✓ 已放籃子內（') + hit.by + '　' + hit.at.slice(5, 16) + '）')); return; }
      var label = '✓ ' + hit.saved;
      row.push(/^https:\/\/[^\s"]+$/.test(hit.url)
        ? '=HYPERLINK("' + hit.url + '","' + label.replace(/"/g, '""') + '")'
        : text_(label));
    });
    row.push(text_(done + ' / ' + need + (done === need ? '　已交齊' : '')));
    row.push(text_(st.notes[p.id] || ''));
    values.push(row);
  });
  var needRows = values.length + 2;
  if (sh.getMaxColumns() < head.length) sh.insertColumnsAfter(sh.getMaxColumns(), head.length - sh.getMaxColumns());
  if (sh.getMaxRows() < needRows) sh.insertRowsAfter(sh.getMaxRows(), needRows - sh.getMaxRows());
  sh.clearContents();
  sh.getRange(1, 1, values.length, head.length).setValues(values);
  sh.getRange(values.length + 2, 1).setValue(text_(
    '更新時間：' + nowStr_(new Date()) + '。這張表由系統自動重畫，請不要在這裡修改；要調整名單請到「' + TAB.ROSTER + '」分頁。'));
}

/** 繳交已經記錄完成後才重畫總表；總表畫不出來（例如分頁被保護）不影響老師的繳交，只留在執行紀錄 */
function safeSummary_(c, st) {
  try { rebuildSummary_(c, st); }
  catch (err) { try { console.error('[進度總表] ' + (err && err.stack || err)); } catch (e2) { } }
}

function summarySheet_(ss) {
  var sh = ss.insertSheet(TAB.SUMMARY);
  var n = ROSTER_HEAD.length + SLOTS.length + 2;
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, n).setFontWeight('bold');
  sh.setColumnWidths(ROSTER_HEAD.length + 1, SLOTS.length, 250);
  sh.setColumnWidth(n, 260);
  return sh;
}

function logSheet_(ss) { return ss.getSheetByName(TAB.LOG) || textSheet_(ss, TAB.LOG, LOG_HEAD); }
function noteSheet_(ss) { return ss.getSheetByName(TAB.NOTE) || textSheet_(ss, TAB.NOTE, NOTE_HEAD); }

/** 建立整欄都是「純文字」格式的紀錄分頁：時間、版次、檔名都照寫進去的樣子保存，不會被試算表自動轉成日期或數字 */
function textSheet_(ss, name, head) {
  var sh = ss.insertSheet(name);
  sh.getRange(1, 1, sh.getMaxRows(), head.length).setNumberFormat('@');
  sh.getRange(1, 1, 1, head.length).setValues([head.map(text_)]).setFontWeight('bold');
  sh.setFrozenRows(1);
  return sh;
}

/** 舊的「設定」分頁沒有「登入要共用密碼」這一列：補在最下面（寫「不用」），教務組才看得到、改得到 */
function addLoginRow_(ss) {
  var sh = ss.getSheetByName(TAB.CONFIG);
  var n = sh ? sh.getLastRow() : 0;
  if (!n) return;
  var has = grid_(sh, 1, n, 1).some(function (r) { return half_(cell_(r[0])).replace(/[\s:：]/g, '') === '登入要共用密碼'; });
  if (has) return;
  sh.appendRow(['登入要共用密碼', '不用', LOGIN_ROW_TIP].map(text_));
}

/** 舊的「設定」分頁沒有「管理者」這一列：補在最下面（留白），教務組才看得到、填得到 */
function addAdminRow_(ss) {
  var sh = ss.getSheetByName(TAB.CONFIG);
  var n = sh ? sh.getLastRow() : 0;
  if (!n) return;
  var has = grid_(sh, 1, n, 1).some(function (r) { return half_(cell_(r[0])).replace(/[\s:：]/g, '') === '管理者'; });
  if (has) return;
  sh.appendRow(['管理者', '', ADMIN_ROW_TIP].map(text_));
}

function ensureTabs_(ss) {
  var existing = ss.getSheets();
  var blank = existing.length === 1 && existing[0].getLastRow() === 0 && !isOurTab_(existing[0].getName()) ? existing[0] : null;
  if (!ss.getSheetByName(TAB.CONFIG)) {
    var cf = ss.insertSheet(TAB.CONFIG);
    cf.getRange(1, 1, cf.getMaxRows(), 3).setNumberFormat('@');
    var rows = [
      ['項目', '內容', '說明'],
      ['登入密碼', '', '全校老師共用的密碼：最下面「登入要共用密碼」寫「要」才會用到，寫「不用」可以留白。比對時不分全形半形，也不看空白和「-」。改了以後，已經登入的老師要重新登入。'],
      ['學校名稱', '', '顯示在網頁上方。'],
      ['學期', '', '例：115學年度第1學期'],
      ['評量名稱', '', '例：第2次定期評量（期末評量）'],
      ['評量開始日', '', '例：2027-01-12（也可以寫 116/1/12）'],
      ['評量結束日', '', '只有一天可以留白。'],
      ['繳交期限', '', '例：2027-01-05'],
      ['試卷抬頭範例', '', '顯示在網頁的「繳交說明」，可以留白。'],
      ['收件資料夾名稱', DEFAULT_FOLDER, '老師上傳的檔案會放進您雲端硬碟裡這個名稱的資料夾。'],
      ['單檔上限MB', '20', '1 到 30。'],
      ['登入有效小時', '12', '登入後多久要重新輸入密碼（1 到 168）。'],
      ['登入要共用密碼', '不用', LOGIN_ROW_TIP],
      ['管理者', '', ADMIN_ROW_TIP]
    ];
    cf.getRange(1, 1, rows.length, 3).setValues(rows.map(function (r) { return r.map(text_); }));
    cf.getRange(1, 1, 1, 3).setFontWeight('bold');
    cf.setFrozenRows(1);
    cf.setColumnWidth(1, 150); cf.setColumnWidth(2, 340); cf.setColumnWidth(3, 560);
  }
  if (!ss.getSheetByName(TAB.ROSTER)) {
    var rs = ss.insertSheet(TAB.ROSTER);
    rs.getRange(1, 1, rs.getMaxRows(), ROSTER_HEAD.length).setNumberFormat('@');
    rs.getRange(1, 1, 1, ROSTER_HEAD.length).setValues([ROSTER_HEAD.map(text_)]).setFontWeight('bold');
    rs.setFrozenRows(1);
  }
  if (!ss.getSheetByName(TAB.SUMMARY)) summarySheet_(ss);
  logSheet_(ss);
  noteSheet_(ss);
  acctSheet_(ss);
  if (blank) { try { ss.deleteSheet(blank); } catch (err) { } }
}
function isOurTab_(name) {
  return name === TAB.CONFIG || name === TAB.ROSTER || name === TAB.SUMMARY || name === TAB.LOG || name === TAB.NOTE || name === TAB.ACCT;
}


/* ============================== 收件資料夾 ============================== */

function folder_(cfg) {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('FOLDER_ID');
  if (id) {
    try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (err) { }
  }
  var nf = DriveApp.createFolder(cfg.folder || DEFAULT_FOLDER);
  props.setProperty('FOLDER_ID', nf.getId());
  return nf;
}
/** 雲端硬碟還剩多少空間；查不到（例如沒有容量上限的帳號）回傳 null。不到 500 MB 算偏少 */
function driveSpace_() {
  try {
    var limit = Number(DriveApp.getStorageLimit()), used = Number(DriveApp.getStorageUsed());
    if (!(limit > 0) || !(used >= 0)) return null;
    var free = Math.max(0, limit - used);
    return { low: free < 500 * 1048576, text: free >= 1073741824 ? (free / 1073741824).toFixed(1) + ' GB' : Math.round(free / 1048576) + ' MB' };
  } catch (err) { return null; }
}
function gradeFolder_(root, grade) {
  var name = GRADE_NAME[grade] + '年級';
  var it = root.getFoldersByName(name);
  return it.hasNext() ? it.next() : root.createFolder(name);
}


/* ============================== 小工具 ============================== */

/** 讀一塊儲存格（從第 1 欄起）。分頁的欄被刪到不夠時，只讀到有的欄，不會出錯 */
function grid_(sh, firstRow, lastRow, cols) {
  if (!sh || lastRow < firstRow) return [];
  return sh.getRange(firstRow, 1, lastRow - firstRow + 1, Math.max(1, Math.min(cols, sh.getMaxColumns()))).getValues();
}

function isDate_(v) { return Object.prototype.toString.call(v) === '[object Date]'; }
function pad2_(n) { return (n < 10 ? '0' : '') + n; }

/** 全形英數符號 → 半形 */
function half_(s) {
  return String(s == null ? '' : s)
    .replace(/[\uFF01-\uFF5E]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); })
    .replace(/\u3000/g, ' ');
}

/** 密碼比對用：不分全形半形、大小寫，不看空白與各種連接號 */
function normPw_(v) {
  return half_(v).replace(/[\s\-\u2010-\u2015\u2212\uFE58\uFE63\u30FC\uFF70]/g, '').toLowerCase();
}

/** 把儲存格內容變成乾淨的文字（日期會轉成時間字串；去掉開頭的 ' 與頭尾空白） */
function cell_(v) {
  if (v == null) return '';
  if (isDate_(v)) return timeStr_(v);
  return String(v).replace(/^'/, '').replace(/^\s+|\s+$/g, '');
}

/** 使用者輸入的文字：去掉控制字元與開頭的 '、把連續空白變成一個 */
function clean_(v) {
  return cell_(v).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s']+|\s+$/g, '');
}

/** 可以放進檔名的文字 */
function fileSafe_(v) {
  return clean_(v).replace(/[\\\/:*?"<>|]/g, '_');
}

/** 寫進試算表的文字一律加上開頭的 '：試算表就不會把它當成公式、數字或日期 */
function text_(v) {
  v = String(v == null ? '' : v);
  return v === '' ? '' : "'" + v;
}

/** 放進對話框 HTML 屬性或文字的內容 */
function attr_(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function nowStr_(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd HH:mm:ss'); }

function timeStr_(v) {
  if (isDate_(v)) return isNaN(v.getTime()) ? '' : Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm:ss');
  return String(v == null ? '' : v).replace(/^'/, '').replace(/^\s+|\s+$/g, '');
}

/** 日期欄：接受日期格式的儲存格，或 2027-01-05、2027/1/5、116/1/5、116年1月5日 這類文字；回傳 yyyy-MM-dd，看不懂回傳空字串 */
function dateStr_(v, tz) {
  if (v === '' || v == null) return '';
  if (isDate_(v)) return isNaN(v.getTime()) ? '' : Utilities.formatDate(v, tz || TZ, 'yyyy-MM-dd');
  var m = half_(cell_(v)).match(/^(\d{2,4})\s*[-\/.年]\s*(\d{1,2})\s*[-\/.月]\s*(\d{1,2})/);
  if (!m) return '';
  var y = +m[1], mo = +m[2], d = +m[3];
  if (y < 1911) y += 1911;                       // 民國年
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
  var t = new Date(Date.UTC(y, mo - 1, d));
  if (t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return '';   // 2/30 這類不存在的日期
  return y + '-' + pad2_(mo) + '-' + pad2_(d);
}

function clampNum_(v, min, max, dflt) {
  var n = typeof v === 'number' ? v : parseFloat(half_(cell_(v)));
  if (isNaN(n)) return dflt;
  n = Math.round(n);
  return n < min ? min : n > max ? max : n;
}

function sizeText_(n) {
  return n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
}
