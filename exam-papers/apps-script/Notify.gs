/**
 * LINE 通知 — 有老師繳交時，用學校的 LINE 官方帳號通知管理者（教務組）本人
 * ==========================================================================
 * 著作權所有 (c) 2026 imacipadtw-lang，保留一切權利。詳見倉庫 LICENSE。
 *
 * 放在和「程式碼.gs」（試卷繳交後端）同一個 Apps Script 專案，檔名建議「LINE通知」。
 * 「作業繳交.gs」的通知也走這裡。沒有放這個檔案，兩個繳交網頁照常運作，只是不會傳 LINE。
 *
 * ・這個檔案不含任何金鑰。Channel access token 與管理者自己的使用者 ID，由管理者登入網頁後在
 *   「統計管理 → LINE 通知」貼上；後端先傳一則測試訊息，LINE 收下了才存進這個專案的「指令碼屬性」
 *   （LINE_TOKEN、LINE_TO）。金鑰不在任何網頁、試算表、倉庫裡，也不會回傳給網頁。
 * ・只傳給 LINE_TO 這一位（push），不是群發；官方帳號的其他好友看不到。
 * ・省則數（官方帳號每個月的免費則數有限）：距離上一則超過 LINE_GAP_MIN 分鐘，有人繳交就馬上傳；
 *   這段時間內其他的繳交先記著，時間到了合併成一則（每 5 分鐘檢查一次）。
 * ・訊息只寫「哪位老師、哪一項」，不含檔名與檔案連結。
 * ・比原本多兩項權限：連到外部服務（UrlFetchApp）、定時執行（ScriptApp 的時間觸發條件）。
 *   第一次請在編輯器執行 lineAuthorize 完成授權，再部署新版本。
 */

var LINE_VER = '2026.12.28';
var LINE_GAP_MIN = 10;          // 兩則通知至少隔幾分鐘
var LINE_TICK_MIN = 5;          // 每幾分鐘檢查一次有沒有還沒傳的
var LINE_HOLD_MIN = 30;         // 沒有傳成功（例如這個月的則數用完）：隔這麼久再試
var LINE_MAX_PENDING = 25;      // 最多先記這麼多筆，超過的只算筆數
var LINE_PUSH_URL = 'https://api.line.me/v2/bot/message/push';
var LINE_TZ = 'Asia/Taipei';
var LINE_TITLE = { exam: '試卷繳交', hw: '作業繳交' };
var LINE_BUSY = { ok: false, error: '系統忙碌中，請稍候幾秒再試一次。' };

function lineProps_() { return PropertiesService.getScriptProperties(); }

/** 回給管理者網頁的狀態：設定好了沒有、開著還是關著、上一則什麼時候傳的。不含金鑰與使用者 ID */
function lineState_() {
  var p = lineProps_();
  var ready = !!(p.getProperty('LINE_TOKEN') && p.getProperty('LINE_TO'));
  var st = { installed: true, ver: LINE_VER, ready: ready, on: ready && p.getProperty('LINE_ON') !== 'off', gap: LINE_GAP_MIN, pending: linePending_(p).length, timer: p.getProperty('LINE_TIMER') !== 'off' };
  var last = Number(p.getProperty('LINE_LAST') || 0);
  if (last) st.last = Utilities.formatDate(new Date(last), LINE_TZ, 'yyyy-MM-dd HH:mm:ss');
  var err = p.getProperty('LINE_ERR');
  if (err) st.error = err;
  return st;
}

function linePending_(p) {
  try {
    var list = JSON.parse(p.getProperty('LINE_PENDING') || '[]');
    return Object.prototype.toString.call(list) === '[object Array]' ? list : [];
  } catch (err) { return []; }
}

/**
 * 有人繳交：先記下來，時間到了就傳。由「程式碼.gs」的 notify_ 呼叫（那時候已經在排隊鎖定裡，一次只有一筆）。
 * app＝exam（試卷）或 hw（作業）；who＝老師姓名；text＝交了什麼。
 */
function lineQueue_(app, who, text) {
  var p = lineProps_();
  if (!p.getProperty('LINE_TOKEN') || !p.getProperty('LINE_TO') || p.getProperty('LINE_ON') === 'off') return;
  var list = linePending_(p);
  if (list.length >= LINE_MAX_PENDING) {
    p.setProperty('LINE_MORE', String(Number(p.getProperty('LINE_MORE') || 0) + 1));
  } else {
    list.push([Date.now(), app === 'hw' ? 'hw' : 'exam', String(who == null ? '' : who).slice(0, 12), String(text == null ? '' : text).slice(0, 70)]);
    p.setProperty('LINE_PENDING', JSON.stringify(list));
  }
  lineFlush_(p, false);
}

/** 把記著的繳交合併成一則傳出去。force＝不管間隔（管理者按「現在傳」） */
function lineFlush_(p, force) {
  var list = linePending_(p);
  var more = Number(p.getProperty('LINE_MORE') || 0);
  if (!list.length && !more) return { ok: true, sent: 0 };
  var token = p.getProperty('LINE_TOKEN'), to = p.getProperty('LINE_TO');
  if (!token || !to || p.getProperty('LINE_ON') === 'off') return { ok: true, sent: 0 };
  var now = Date.now();
  if (!force) {
    if (now - Number(p.getProperty('LINE_LAST') || 0) < LINE_GAP_MIN * 60000) return { ok: true, sent: 0, waiting: list.length };
    if (now < Number(p.getProperty('LINE_HOLD') || 0)) return { ok: true, sent: 0, waiting: list.length };
  }
  var r = linePush_(token, to, lineDigest_(p, list, more));
  if (!r.ok) {
    p.setProperty('LINE_ERR', r.error);
    p.setProperty('LINE_HOLD', String(now + LINE_HOLD_MIN * 60000));
    return r;
  }
  p.setProperty('LINE_LAST', String(now));
  p.deleteProperty('LINE_PENDING'); p.deleteProperty('LINE_MORE'); p.deleteProperty('LINE_ERR'); p.deleteProperty('LINE_HOLD');
  return { ok: true, sent: list.length + more };
}

/** 一則通知的文字：依網頁、老師分組 */
function lineDigest_(p, list, more) {
  var lines = ['繳交通知　' + Utilities.formatDate(new Date(), LINE_TZ, 'M/d HH:mm')];
  ['exam', 'hw'].forEach(function (app) {
    var mine = list.filter(function (e) { return e[1] === app; });
    if (!mine.length) return;
    lines.push('');
    lines.push('【' + LINE_TITLE[app] + '】');
    var order = [], by = {};
    mine.forEach(function (e) {
      var k = 'n:' + e[2];
      if (!by[k]) { by[k] = []; order.push(e[2]); }
      by[k].push(e[3]);
    });
    order.forEach(function (who) {
      lines.push(who + ' 老師：');
      by['n:' + who].forEach(function (t) { lines.push('・' + t); });
    });
    var site = p.getProperty('LINE_SITE_' + app);
    if (site) lines.push('統計管理：' + site);
  });
  if (more > 0) lines.push('', '另外還有 ' + more + ' 筆，請到網頁的「統計管理」看。');
  return lines.join('\n');
}

/** 傳一則文字給一個人。回傳 { ok } 或 { ok: false, error }；金鑰不會出現在任何紀錄裡 */
function linePush_(token, to, text) {
  var res;
  try {
    res = UrlFetchApp.fetch(LINE_PUSH_URL, {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + token },
      payload: JSON.stringify({ to: to, messages: [{ type: 'text', text: String(text).slice(0, 4800) }] }),
      muteHttpExceptions: true
    });
  } catch (err) {
    return { ok: false, error: '連不上 LINE，請稍後再試。' };
  }
  var code = res.getResponseCode();
  if (code === 200) return { ok: true };
  return {
    ok: false, code: code,
    error: code === 401 ? 'LINE 不接受這一組 Channel access token（可能少貼了幾個字，或已經重新發行）。'
      : code === 400 ? 'LINE 不接受這個使用者 ID：要是這個官方帳號的「Your user ID」（U 開頭），而且您已經把官方帳號加為好友。'
      : code === 429 ? 'LINE 官方帳號這個月的免費則數已經用完，下個月才能再傳。'
      : 'LINE 沒有收下訊息（代碼 ' + code + '）。'
  };
}

/** 管理者在網頁上的設定動作。req.act＝set（貼上金鑰）、test（傳測試訊息）、on、off、flush（現在傳）、clear（移除金鑰） */
function lineAdmin_(req) {
  req = req && typeof req === 'object' ? req : {};
  var p = lineProps_();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return LINE_BUSY;
  try {
    lineSite_(p, req);
    var act = String(req.act == null ? '' : req.act);
    if (act === 'set') {
      var token = String(req.token == null ? '' : req.token).replace(/\s+/g, '');
      var to = String(req.to == null ? '' : req.to).replace(/\s+/g, '');
      if (!/^[A-Za-z0-9+\/=_\-.]{60,400}$/.test(token)) return { ok: false, error: 'Channel access token 看起來不完整（是很長的一串英文、數字和符號），請整段複製再貼一次。' };
      if (!/^U[0-9a-f]{32}$/.test(to)) return { ok: false, error: '使用者 ID 是 U 開頭、後面 32 個英文或數字（LINE Developers 的「Your user ID」），不是 LINE 的 ID 或暱稱。' };
      var r = linePush_(token, to, 'LINE 通知設定完成。\n之後有老師繳交試卷或作業，會傳到這裡（只有您收得到）。');
      if (!r.ok) return r;
      p.setProperty('LINE_TOKEN', token); p.setProperty('LINE_TO', to);
      p.deleteProperty('LINE_ON'); p.deleteProperty('LINE_ERR'); p.deleteProperty('LINE_HOLD');
      p.setProperty('LINE_LAST', String(Date.now()));
      lineTrigger_(true);
      return { ok: true, msg: '設定完成，已經傳一則測試訊息到您的 LINE。' };
    }
    var ready = !!(p.getProperty('LINE_TOKEN') && p.getProperty('LINE_TO'));
    if (act === 'clear') {
      ['LINE_TOKEN', 'LINE_TO', 'LINE_ON', 'LINE_PENDING', 'LINE_MORE', 'LINE_ERR', 'LINE_HOLD', 'LINE_LAST', 'LINE_TIMER'].forEach(function (k) { p.deleteProperty(k); });
      lineTrigger_(false);
      return { ok: true, msg: 'LINE 通知的設定已經移除。' };
    }
    if (!ready) return { ok: false, error: 'LINE 通知還沒有設定。' };
    if (act === 'test') {
      var t = linePush_(p.getProperty('LINE_TOKEN'), p.getProperty('LINE_TO'), '這是一則測試訊息：LINE 通知可以正常傳送。');
      if (!t.ok) { p.setProperty('LINE_ERR', t.error); return t; }
      p.deleteProperty('LINE_ERR'); p.deleteProperty('LINE_HOLD');
      return { ok: true, msg: '已經傳一則測試訊息到您的 LINE。' };
    }
    if (act === 'off') { p.setProperty('LINE_ON', 'off'); p.deleteProperty('LINE_PENDING'); p.deleteProperty('LINE_MORE'); lineTrigger_(false); return { ok: true, msg: 'LINE 通知已經關閉。' }; }
    if (act === 'on') { p.deleteProperty('LINE_ON'); p.deleteProperty('LINE_HOLD'); lineTrigger_(true); return { ok: true, msg: 'LINE 通知已經開啟。' }; }
    if (act === 'flush') {
      var f = lineFlush_(p, true);
      if (!f.ok) return f;
      return { ok: true, msg: f.sent ? '已經把還沒傳的 ' + f.sent + ' 筆傳到您的 LINE。' : '目前沒有還沒傳的通知。' };
    }
    return { ok: false, error: '不支援的操作。' };
  } finally {
    lock.releaseLock();
  }
}

/** 通知裡附的網址：管理者開啟「統計管理」時由網頁帶過來（只接受 https 的一般網址） */
function lineSite_(p, req) {
  var app = req.app === 'hw' ? 'hw' : req.app === 'exam' ? 'exam' : '';
  var site = typeof req.site === 'string' ? req.site : '';
  if (app && /^https:\/\/[\w.\-]+(\/[\w.\-\/]*)?$/.test(site) && site.length <= 200 && p.getProperty('LINE_SITE_' + app) !== site) p.setProperty('LINE_SITE_' + app, site);
}

/**
 * 時間觸發條件：每 LINE_TICK_MIN 分鐘把到時間的通知傳出去。on＝false 就拿掉。
 * 沒有「定時執行」的權限時不會出錯，只是沒有定時檢查：合併的通知改在下一次有人使用網頁時傳出（lineNudge_）。
 */
function lineTrigger_(on) {
  var p = lineProps_();
  try {
    var mine = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'lineTick'; });
    if (on) {
      if (!mine.length) ScriptApp.newTrigger('lineTick').timeBased().everyMinutes(LINE_TICK_MIN).create();
    } else {
      mine.forEach(function (t) { ScriptApp.deleteTrigger(t); });
    }
    p.deleteProperty('LINE_TIMER');
  } catch (err) {
    p.setProperty('LINE_TIMER', 'off');
    try { console.error('[LINE 通知／觸發條件] ' + (err && err.message || err)); } catch (e2) { }
  }
}

/** 有人讀取繳交狀態時順便看一下：有到時間還沒傳的通知就傳（沒有的話只讀一個屬性就結束）。定時檢查沒開的時候靠這個 */
function lineNudge_() {
  var p = lineProps_();
  if (!p.getProperty('LINE_PENDING') && !p.getProperty('LINE_MORE')) return;
  if (Date.now() - Number(p.getProperty('LINE_LAST') || 0) < LINE_GAP_MIN * 60000) return;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try { lineFlush_(p, false); } finally { lock.releaseLock(); }
}

/** 由時間觸發條件執行：沒有記著的繳交就馬上結束 */
function lineTick() {
  var p = lineProps_();
  if (!p.getProperty('LINE_PENDING') && !p.getProperty('LINE_MORE')) return;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  try { lineFlush_(p, false); } finally { lock.releaseLock(); }
}

/** 第一次使用：在編輯器執行這個函式完成授權（連到外部服務、定時執行）。不會傳任何訊息 */
function lineAuthorize() {
  var req = UrlFetchApp.getRequest(LINE_PUSH_URL);
  var n = ScriptApp.getProjectTriggers().length;
  var st = lineState_();
  var msg = '授權完成。' + (st.ready ? 'LINE 通知已經設定' + (st.on ? '、開啟中。' : '，目前關閉。') : 'LINE 通知還沒有設定：登入網頁的「統計管理 → LINE 通知」貼上金鑰。') +
    '（觸發條件 ' + n + ' 個' + (req && req.url ? '，可以連到 LINE' : '') + '）';
  Logger.log(msg);
  return msg;
}
