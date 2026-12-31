/**
 * 英語比賽錄音：學生在練習站按「把錄音交給老師」，錄音存進老師自己的雲端硬碟，老師的 LINE 收到通知（附聽錄音的連結）。
 * 著作權所有 (c) 2026 imacipadtw-lang，保留一切權利。詳見倉庫 LICENSE。
 *
 * 放在「定期評量試卷繳交_後端程式」同一個 Apps Script 專案，檔名「英語錄音」。LINE 用「LINE通知.gs」已經設定好的金鑰
 * （統計管理 → LINE 通知），授權也沿用原本的（雲端硬碟、連線到外部服務），不用再按一次。
 * 「程式碼.gs」的 doPost 要有一行：fn 以「ec.」開頭的，交給 ecPost_。
 *
 * ・錄音檔只有老師本人打得開（不開共用），資料夾第一次有人交的時候自動建立。
 * ・要帶練習站加密檔裡的鑰匙才收（這裡只有鑰匙的 SHA-256，看不出鑰匙）；一天最多 EC_DAY_MAX 個檔、單檔最多 EC_MAX_MB。
 * ・這裡不寫學生姓名；姓名由練習站（輸入密碼解開以後）送來，只寫在檔名和老師的 LINE。
 */
var EC_VER = '2026.12.31';
var EC_KEY_SHA = '56a3791eaf300c4f1143907db188d66fe425e6c226e67df75a00bfaf34f147e9';
var EC_FOLDER = '英語比賽錄音（學生交的）';
var EC_MAX_MB = 12;
var EC_DAY_MAX = 40;
var EC_TZ = 'Asia/Taipei';
var EC_EXT = { 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/mpeg': 'mp3', 'audio/webm': 'webm', 'audio/ogg': 'ogg' };

function ecPost_(body) {
  var a = body.args && body.args[0] || {};
  if (!ecKey_(a.key)) return { ok: false, error: '請從練習站重新輸入密碼。' };
  if (body.fn === 'ec.hello') return { ok: true, ver: EC_VER, line: ecLine_() };
  if (body.fn === 'ec.send') return ecSend_(a);
  return { ok: false, error: '不支援的操作。' };
}

function ecKey_(k) {
  if (typeof k !== 'string' || k.length < 20 || k.length > 100) return false;
  var hex = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, k, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
  return hex === EC_KEY_SHA;
}

/** LINE 通知設定好了沒有（金鑰存在指令碼屬性，不會回給網頁） */
function ecLine_() {
  var p = PropertiesService.getScriptProperties();
  return typeof linePush_ === 'function' && !!(p.getProperty('LINE_TOKEN') && p.getProperty('LINE_TO'));
}

function ecText_(v, n) { return String(v == null ? '' : v).replace(/[^\u4e00-\u9fffA-Za-z0-9 ]/g, '').trim().slice(0, n); }

function ecSend_(a) {
  var type = String(a.type || '').split(';')[0].toLowerCase(), ext = EC_EXT.hasOwnProperty(type) ? EC_EXT[type] : '';
  if (!ext) return { ok: false, error: '這種錄音檔收不到，請用 Safari 或 Chrome 再錄一次。' };
  if (typeof a.data !== 'string' || a.data.length < 200) return { ok: false, error: '錄音是空的，請再錄一次。' };
  if (a.data.length > EC_MAX_MB * 1048576 * 4 / 3) return { ok: false, error: '錄音太長了。' };
  var secs = Math.max(0, Math.min(3600, Math.round(Number(a.secs) || 0))), at = Math.round(Number(a.at) || 0), now = Date.now();
  if (!(at > now - 30 * 86400000 && at < now + 86400000)) at = now;
  var who = ecText_(a.who, 12), kind = ecText_(a.kind, 12) || '錄音';
  var p = PropertiesService.getScriptProperties(), lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: '老師那邊正在收別的錄音，請等幾秒再按一次。' };
  try {
    var day = Utilities.formatDate(new Date(now), EC_TZ, 'yyyyMMdd'), used = String(p.getProperty('EC_DAY') || '').split(':'), n = used[0] === day ? Number(used[1]) || 0 : 0;
    if (n >= EC_DAY_MAX) return { ok: false, error: '今天收到的錄音已經很多了，明天再傳。' };
    var name = Utilities.formatDate(new Date(at), EC_TZ, 'yyyyMMdd-HHmmss') + '_' + (who ? who + '_' : '') + kind + '_' + Math.floor(secs / 60) + '分' + ('0' + secs % 60).slice(-2) + '秒.' + ext;
    var dir = ecFolder_(p), same = dir.getFilesByName(name), file;
    if (same.hasNext()) file = same.next();                                      // 同一個錄音再傳一次：不重複存，只再通知
    else file = dir.createFile(Utilities.newBlob(Utilities.base64Decode(a.data), type, name));
    p.setProperty('EC_DAY', day + ':' + (n + 1));
    var line = false;
    if (ecLine_()) {
      var r = linePush_(p.getProperty('LINE_TOKEN'), p.getProperty('LINE_TO'), '英語比賽錄音\n' + (who ? who + '　' : '') + kind + '　' + Math.floor(secs / 60) + ' 分 ' + secs % 60 + ' 秒\n' + Utilities.formatDate(new Date(at), EC_TZ, 'M/d HH:mm') + ' 錄的\n\n聽錄音：\n' + file.getUrl());
      line = !!r.ok; if (!r.ok) console.error('[ec.send] ' + r.error);
    }
    return { ok: true, line: line };
  } finally { lock.releaseLock(); }
}

function ecFolder_(p) {
  var id = p.getProperty('EC_FOLDER_ID');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (err) { } }
  var nf = DriveApp.createFolder(EC_FOLDER); p.setProperty('EC_FOLDER_ID', nf.getId()); return nf;
}
