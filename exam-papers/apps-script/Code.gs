/**
 * 定期評量試卷繳交 — 後端（Google Apps Script）
 * ==========================================================================
 * 著作權所有 (c) 2026 imacipadtw-lang，保留一切權利。詳見倉庫 LICENSE。
 *
 * ・這支程式不含任何密碼與教師姓名。登入密碼、命審題名單都寫在試算表的
 *   「設定」「命審題名單」兩個分頁，改了立即生效，不用重新部署。
 * ・老師上傳的檔案存進「部署者自己的雲端硬碟」的收件資料夾。
 *   繳交網頁沒有下載功能，回給網頁的資料也不含任何檔案連結。
 * ・命題自我檢核表、審題表是紙本：老師放到教務組桌上後在網頁打勾，不上傳檔案。
 * ・安裝步驟見同一個資料夾上一層的 README.md。
 *   改了這支程式要「部署 → 管理部署作業 → 編輯 → 新版本 → 部署」，存檔不等於部署。
 */

var BACKEND_VER = '2026.12.21';
var TZ = 'Asia/Taipei';

/* 試算表分頁（名稱請勿更改） */
var TAB = { CONFIG: '設定', ROSTER: '命審題名單', SUMMARY: '進度總表', LOG: '繳交紀錄', NOTE: '印製備註' };
var LOG_HEAD = ['時間', '試卷代碼', '年級', '領域', '項目代碼', '項目', '繳交教師', '原始檔名', '存檔檔名', '大小', '版次', '檔案連結'];
var NOTE_HEAD = ['試卷代碼', '年級', '領域', '填寫教師', '備註', '更新時間'];
var ROSTER_HEAD = ['年級', '領域', '命題教師', '審題教師', '迴避情形'];

/* 每份試卷的繳交項目。hard: true＝紙本（放教務組桌上後打勾，不上傳）；only＝只有領域名稱含這幾個字才有 */
var SLOTS = [
  { id: 'paper',  label: '試卷',           required: true },
  { id: 'answer', label: '解答',           required: true },
  { id: 'check',  label: '命題自我檢核表', required: true, hard: true },
  { id: 'review', label: '審題表',         required: true, hard: true },
  { id: 'audio',  label: '聽力音檔',       required: false, only: '英語' },
  { id: 'extra',  label: '其他附件',       required: false }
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
var MARK_ON = '（紙本）已放教務組桌上';
var MARK_OFF = '（紙本）取消勾選';
var MAX_FAILS = 30;          // 全校合計：10 分鐘內密碼錯這麼多次，登入先暫停 10 分鐘
var FAIL_SECONDS = 600;
var DEFAULT_FOLDER = '定期評量試卷（教務組收件・請勿分享）';
var NEW_SHEET_NAME = '定期評量試卷繳交_資料表';

var NOT_READY = { ok: false, error: '系統還在準備中，請通知教務組。' };
var EXPIRED = { ok: false, expired: true, error: '登入已逾時，請重新輸入密碼。' };
var BUSY = { ok: false, error: '同一時間有其他老師正在繳交，請稍候幾秒再試一次。' };


/* ============================== 對外入口 ============================== */

var API = {
  login:  function (a) { return apiLogin_(a[0]); },
  status: function (a) { return apiStatus_(a[0]); },
  upload: function (a) { return apiUpload_(a[0], a[1]); },
  mark:   function (a) { return apiMark_(a[0], a[1]); },
  note:   function (a) { return apiNote_(a[0], a[1]); }
};

function doPost(e) {
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: '請求格式不正確。' }); }
  if (!body || typeof body !== 'object' || typeof body.fn !== 'string' || !Object.prototype.hasOwnProperty.call(API, body.fn)) {
    return json_({ ok: false, error: '不支援的操作。' });
  }
  var args = Object.prototype.toString.call(body.args) === '[object Array]' ? body.args : [];
  try {
    return json_(API[body.fn](args));
  } catch (err) {
    // 細節只留在 Apps Script 的執行紀錄，不回給網頁
    try { console.error('[' + body.fn + '] ' + (err && err.stack || err)); } catch (e2) { }
    return json_({ ok: false, error: '系統暫時無法處理，請稍後再試；若持續發生請通知教務組。' });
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
  secret_();
  var c = { ss: ss, cfg: readConfig_(ss), papers: readPapers_(ss) };
  var folder = folder_(c.cfg);
  rebuildSummary_(c, latest_(ss, true));
  var warn = checkConfig_(c);
  var space = driveSpace_();
  if (space && space.low) warn.push('雲端硬碟剩餘空間只有約 ' + space.text + '，老師上傳檔案可能會失敗，請先清出空間。');
  var lines = [warn.length ? '設定還有地方要補：' : '設定完成，可以部署了。']
    .concat(warn.map(function (w) { return '・' + w; }))
    .concat(space && !space.low ? ['雲端硬碟剩餘空間：約 ' + space.text] : [])
    .concat([
      '名單：' + c.papers.length + ' 份試卷、' + teacherNames_(c.papers).length + ' 位老師',
      '收件資料夾：' + folder.getUrl(),
      '試算表：' + ss.getUrl()
    ]);
  var msg = lines.join('\n');
  Logger.log(msg);
  try { ss.toast(warn.length ? warn.join(' ') : '設定完成。名單 ' + c.papers.length + ' 份試卷。', '試卷繳交', 15); } catch (err) { }
  return msg;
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
    '這次的「繳交紀錄」「印製備註」會改名封存（不會刪除），老師上傳的檔案也都留在原本的收件資料夾。\n\n' +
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


/* ============================== API ============================== */

function apiLogin_(password) {
  var cache = CacheService.getScriptCache();
  var fails = Number(cache.get('fails') || 0);
  if (fails >= MAX_FAILS) {
    return { ok: false, locked: true, error: '密碼輸入錯誤的次數較多，登入先暫停 10 分鐘。需要協助請洽教務組。' };
  }
  var c = ctx_();
  if (!c) return NOT_READY;
  var want = normPw_(c.cfg.password);
  if (!want) return NOT_READY;
  var got = normPw_(String(password == null ? '' : password).slice(0, 200));
  if (!got || got !== want) {
    cache.put('fails', String(fails + 1), FAIL_SECONDS);
    return { ok: false, error: '密碼不正確，請再試一次。' };
  }
  return bundle_(c, latest_(c.ss, false), { token: makeToken_(c.cfg) });
}

function apiStatus_(token) {
  var c = auth_(token);
  if (!c) return EXPIRED;
  return bundle_(c, latest_(c.ss, false));
}

/** 上傳電子檔（試卷、解答、聽力音檔、其他附件）。重新上傳會保留舊版，版次自動加一。 */
function apiUpload_(token, req) {
  var c = auth_(token);
  if (!c) return EXPIRED;
  req = req && typeof req === 'object' ? req : {};
  var paper = findPaper_(c.papers, req.paperId);
  if (!paper) return { ok: false, error: '找不到這份試卷的設定，請重新整理頁面。' };
  var slot = findSlot_(req.slot);
  if (!slot || !slotApplies_(slot, paper)) return { ok: false, error: '繳交項目不正確。' };
  if (slot.hard) return { ok: false, error: slot.label + '是紙本：放到教務組桌上後打勾即可，不用上傳。' };
  var teacher = clean_(req.teacher);
  if (!isMember_(paper, teacher)) return { ok: false, error: '這份試卷由命題、審題老師繳交。' };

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
    return bundle_(c, st, { version: version });
  } finally {
    lock.releaseLock();
  }
}

/** 紙本項目（命題自我檢核表、審題表）：老師放到教務組桌上後打勾；可以取消。 */
function apiMark_(token, req) {
  var c = auth_(token);
  if (!c) return EXPIRED;
  req = req && typeof req === 'object' ? req : {};
  var paper = findPaper_(c.papers, req.paperId);
  if (!paper) return { ok: false, error: '找不到這份試卷的設定，請重新整理頁面。' };
  var slot = findSlot_(req.slot);
  if (!slot || !slot.hard || !slotApplies_(slot, paper)) return { ok: false, error: '這個項目不是用打勾的方式繳交。' };
  var teacher = clean_(req.teacher);
  if (!isMember_(paper, teacher)) return { ok: false, error: '這份試卷由命題、審題老師打勾。' };
  if (typeof req.done !== 'boolean') return { ok: false, error: '請求格式不正確。' };

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return BUSY;
  try {
    var before = latest_(c.ss, false);
    var isOn = !!(before.files[paper.id] && before.files[paper.id][slot.id]);
    if (isOn === req.done) return bundle_(c, before);          // 狀態沒變：不重複記錄
    logSheet_(c.ss).appendRow([
      nowStr_(new Date()), paper.id, GRADE_NAME[paper.grade] + '年級', paper.subject, slot.id, slot.label, teacher,
      req.done ? MARK_ON : MARK_OFF, '', HARD_SIZE, '', ''
    ].map(text_));
    var st = latest_(c.ss, true);
    safeSummary_(c, st);
    return bundle_(c, st);
  } finally {
    lock.releaseLock();
  }
}

/** 給教務組的印製備註（例如：需彩色、特殊紙張、份數） */
function apiNote_(token, req) {
  var c = auth_(token);
  if (!c) return EXPIRED;
  req = req && typeof req === 'object' ? req : {};
  var paper = findPaper_(c.papers, req.paperId);
  if (!paper) return { ok: false, error: '找不到這份試卷的設定，請重新整理頁面。' };
  var teacher = clean_(req.teacher);
  if (!isMember_(paper, teacher)) return { ok: false, error: '這份試卷由命題、審題老師填寫備註。' };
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
    return bundle_(c, st);
  } finally {
    lock.releaseLock();
  }
}


/* ============================== 登入憑證 ============================== */

function secret_() {
  var props = PropertiesService.getScriptProperties();
  var s = props.getProperty('TOKEN_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('TOKEN_SECRET', s); }
  return s;
}
/** 簽章裡含密碼：教務組改了密碼，已經發出去的登入憑證就全部失效 */
function sign_(text, cfg) {
  var key = secret_() + '|' + normPw_(cfg.password);
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(text, key, Utilities.Charset.UTF_8));
}
function makeToken_(cfg) {
  var exp = String(Date.now() + cfg.hours * 3600000);
  return exp + '.' + sign_(exp, cfg);
}
function checkToken_(token, cfg) {
  if (!normPw_(cfg.password)) return false;
  var parts = String(token == null ? '' : token).split('.');
  if (parts.length !== 2 || !/^\d{10,16}$/.test(parts[0])) return false;
  if (Number(parts[0]) < Date.now()) return false;
  return sign_(parts[0], cfg) === parts[1];
}
function auth_(token) {
  var c = ctx_();
  return c && checkToken_(token, c.cfg) ? c : null;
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
  var cfg = { password: '', school: '', term: '', exam: '', examStart: '', examEnd: '', deadline: '', titleSample: '', folder: DEFAULT_FOLDER, maxMb: 20, hours: 12 };
  var sh = ss.getSheetByName(TAB.CONFIG);
  var n = sh ? sh.getLastRow() : 0;
  if (!n) return cfg;
  var tz = TZ;
  try { tz = ss.getSpreadsheetTimeZone() || TZ; } catch (err) { }
  grid_(sh, 1, n, 2).forEach(function (r) {
    var key = half_(cell_(r[0])).replace(/[\s:：]/g, '').toUpperCase();
    var v = r[1];
    switch (key) {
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
  if (!normPw_(c.cfg.password)) w.push('「設定」分頁還沒有填登入密碼，老師目前無法登入。');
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
function isMember_(paper, teacher) { return !!teacher && (teacher === paper.author || teacher === paper.reviewer); }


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
        if (cell_(r[7]) === MARK_ON) f[sid] = { hard: true, at: timeStr_(r[0]), by: cell_(r[6]) };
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

/** 回給網頁的狀態：只列白名單欄位，沒有檔案連結、沒有雲端硬碟裡的檔名 */
function publicStatus_(st) {
  var out = { files: {}, notes: {} };
  Object.keys(st.files).forEach(function (pid) {
    var o = {};
    Object.keys(st.files[pid]).forEach(function (sid) {
      var e = st.files[pid][sid];
      o[sid] = e.hard ? { hard: true, at: e.at, by: e.by } : { at: e.at, by: e.by, name: e.name, size: e.size, v: e.v };
    });
    out.files[pid] = o;
  });
  Object.keys(st.notes).forEach(function (pid) { out.notes[pid] = st.notes[pid]; });
  return out;
}

function publicConfig_(c) {
  var f = c.cfg;
  return {
    backend: BACKEND_VER,
    school: f.school, term: f.term, exam: f.exam,
    examStart: f.examStart, examEnd: f.examEnd, deadline: f.deadline, titleSample: f.titleSample,
    maxMb: f.maxMb, allowedExt: ALLOWED_EXT, slots: SLOTS,
    papers: c.papers.map(function (p) { return { id: p.id, grade: p.grade, subject: p.subject, author: p.author, reviewer: p.reviewer }; })
  };
}

function bundle_(c, st, extra) {
  var out = { ok: true, config: publicConfig_(c), status: publicStatus_(st) };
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
      if (s.hard) { row.push(text_('✓ 已放桌上（' + hit.by + '　' + hit.at.slice(5, 16) + '）')); return; }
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

function ensureTabs_(ss) {
  var existing = ss.getSheets();
  var blank = existing.length === 1 && existing[0].getLastRow() === 0 && !isOurTab_(existing[0].getName()) ? existing[0] : null;
  if (!ss.getSheetByName(TAB.CONFIG)) {
    var cf = ss.insertSheet(TAB.CONFIG);
    cf.getRange(1, 1, cf.getMaxRows(), 3).setNumberFormat('@');
    var rows = [
      ['項目', '內容', '說明'],
      ['登入密碼', '', '老師登入用的共同密碼。比對時不分全形半形，也不看空白和「-」。改了以後，已經登入的老師要重新登入。'],
      ['學校名稱', '', '顯示在網頁上方。'],
      ['學期', '', '例：115學年度第1學期'],
      ['評量名稱', '', '例：第2次定期評量（期末評量）'],
      ['評量開始日', '', '例：2027-01-12（也可以寫 116/1/12）'],
      ['評量結束日', '', '只有一天可以留白。'],
      ['繳交期限', '', '例：2027-01-05'],
      ['試卷抬頭範例', '', '顯示在網頁的「繳交說明」，可以留白。'],
      ['收件資料夾名稱', DEFAULT_FOLDER, '老師上傳的檔案會放進您雲端硬碟裡這個名稱的資料夾。'],
      ['單檔上限MB', '20', '1 到 30。'],
      ['登入有效小時', '12', '登入後多久要重新輸入密碼（1 到 168）。']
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
  if (blank) { try { ss.deleteSheet(blank); } catch (err) { } }
}
function isOurTab_(name) {
  return name === TAB.CONFIG || name === TAB.ROSTER || name === TAB.SUMMARY || name === TAB.LOG || name === TAB.NOTE;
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
