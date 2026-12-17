/* Lunch Box Lab 收成果（自動收集）— Google Apps Script（115.12.17）
 * 學生的 iPad 每有新成果就自動送來（不用按任何按鈕）；老師的「收成果」頁每 10 秒來取一次。
 * 存在老師自己的 Google 雲端硬碟資料夾「Lunch Box Lab 收成果」：一台裝置一個檔（最新的一次蓋掉舊的）。
 * 不收學生姓名（只有組別、座號、裝置代號）。
 * 讀取要「讀取碼」：第一台來讀的裝置（老師的收成果頁）自動設定，之後只有那台讀得到。
 *   要換一台電腦看：在這個專案「專案設定 → 指令碼屬性」刪掉 READ_HASH，再用新電腦打開收成果頁。
 * 安裝：script.google.com → 新專案 → 貼上這整份 → 部署 → 新增部署作業 → 網頁應用程式
 *       執行身分「我」、存取權「所有人」→ 部署 → 授權 → 複製網址貼到收成果頁。 */
var FOLDER_NAME = 'Lunch Box Lab 收成果';
var MAX_BYTES = 9000000;

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function props_() { return PropertiesService.getScriptProperties(); }
function hash_(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s))); }
function folder_() {
  var id = props_().getProperty('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { } }
  var f = DriveApp.createFolder(FOLDER_NAME); props_().setProperty('FOLDER_ID', f.getId()); return f;
}
/* 讀取碼：第一次來讀的就設定（老師的收成果頁），之後要一樣才讀得到 */
function keyOk_(k) {
  if (!k || String(k).length < 16) return false;
  var h = props_().getProperty('READ_HASH');
  if (!h) { props_().setProperty('READ_HASH', hash_(k)); return true; }
  return h === hash_(k);
}
function file_(name) { var it = folder_().getFilesByName(name); return it.hasNext() ? it.next() : null; }
function put_(name, text) { var f = file_(name); if (f) f.setContent(text); else folder_().createFile(name, text, 'application/json'); }

function doPost(e) {
  var raw = e && e.postData && e.postData.contents || '';
  if (!raw || raw.length > MAX_BYTES) return out_({ ok: false, err: 'size' });
  var d; try { d = JSON.parse(raw); } catch (x) { return out_({ ok: false, err: 'json' }); }
  if (d.op === 'clear') {
    if (!keyOk_(d.key)) return out_({ ok: false, err: 'key' });
    var it = folder_().getFiles(); while (it.hasNext()) it.next().setTrashed(true);
    return out_({ ok: true });
  }
  if (!d.dev || !/^[a-z0-9]{4,16}$/.test(d.dev) || !d.v) return out_({ ok: false, err: 'bad' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var meta = {};
    for (var k in d) if (k !== 'takes') meta[k] = d[k];
    meta.takes = (d.takes || []).map(function (t) { var o = {}; for (var j in t) if (j !== 'audio') o[j] = t[j]; o.hasAudio = !!t.audio; return o; });
    meta.got = new Date().toISOString();
    put_(d.dev + '.json', raw);
    put_(d.dev + '.meta.json', JSON.stringify(meta));
  } finally { lock.releaseLock(); }
  return out_({ ok: true });
}

function doGet(e) {
  var p = e && e.parameter || {};
  if (p.ping) return out_({ ok: true, app: 'lbl-collect', v: 1, locked: !!props_().getProperty('READ_HASH') });
  if (!keyOk_(p.key)) return out_({ ok: false, err: 'key' });
  if (p.dev) {
    if (!/^[a-z0-9]{4,16}$/.test(p.dev)) return out_({ ok: false, err: 'bad' });
    var f = file_(p.dev + '.json');
    return ContentService.createTextOutput(f ? f.getBlob().getDataAsString() : '{}').setMimeType(ContentService.MimeType.JSON);
  }
  var list = [], it = folder_().getFiles();
  while (it.hasNext()) {
    var x = it.next(); if (!/\.meta\.json$/.test(x.getName())) continue;
    try { list.push(JSON.parse(x.getBlob().getDataAsString())); } catch (er) { }
  }
  return out_({ ok: true, subs: list });
}

/* 在編輯器按「執行」可以先授權（第一次會跳出權限確認） */
function 授權() { folder_(); Logger.log('資料夾：' + folder_().getUrl()); }
