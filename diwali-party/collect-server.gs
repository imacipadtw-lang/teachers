/* Lunch Box Lab 收成果（自動收集）＋全班即時進度 — Google Apps Script（115.12.26 第 3 版）
 * 學生的 iPad 每有新成果就自動送來（不用按任何按鈕）；老師的「收成果」頁每 10 秒來取一次。
 * 存在老師自己的 Google 雲端硬碟資料夾「Lunch Box Lab 收成果」：一台裝置一個檔（最新的一次蓋掉舊的）。
 * 不收學生姓名（只有組別、座號、裝置代號）。
 *
 * 看成果要「老師密碼」：第一次打開收成果頁時由老師自己設定（至少 6 個字），之後任何一台電腦、iPad
 *   在收成果頁輸入密碼就能看全班。忘記密碼：在這個專案「專案設定 → 指令碼屬性」刪掉 PW_HASH，再到收成果頁重新設定。
 * LINE 通知（可不設定）：在收成果頁登入後，貼上老師自己官方帳號的 Channel access token 和自己的 LINE 使用者 ID。
 *   有新成果時，等最後一筆進來後安靜 3 分鐘，才把這一批整理成一則摘要傳到老師自己的 LINE（兩則至少隔 10 分鐘）；
 *   摘要只有組別、座號、句數與星星，不含姓名、不含錄音。token 和 ID 只存在這個專案的指令碼屬性，不在任何網頁裡。
 * 全班即時進度（115.12.26）：每台 iPad 每 5 秒送一次自己的進度（座號＋做到哪裡，不含姓名），順便問有沒有被歸零；
 *   管理員在任何一頁右下角的進度小卡按「管理員」、輸入數字密碼，就看到六位學生的即時進度，可以個別歸零或全部歸零。
 *   進度只放在這個專案的暫存區（6 小時自動消失），不寫進雲端硬碟。數字密碼只擋學生誤按，不是安全機制。
 * 安裝：script.google.com → 新專案 → 貼上這整份 → 部署 → 新增部署作業 → 網頁應用程式
 *       執行身分「我」、存取權「所有人」→ 部署 → 授權 → 複製網址貼到收成果頁。 */
var FOLDER_NAME = 'Lunch Box Lab 收成果';
var MAX_BYTES = 9000000;
var PAGE_URL = 'https://imacipadtw-lang.github.io/teachers/diwali-party/collect.html';
var LINE_QUIET_MIN = 3;    // 最後一筆成果進來後安靜幾分鐘才傳
var LINE_GAP_MIN = 10;     // 兩則 LINE 至少隔幾分鐘（官方帳號每則都算訊息數）
var TOKEN_DAYS = 180;      // 輸入一次密碼，這台裝置可以看多久
var VER = 3;
var ADMIN_PIN_HASH = 'Zut1z+9HztZ/MUw1LJl+F1/Fa+cbAzlC8KSA/sx9O1c=';   // 管理員數字密碼的雜湊（要換密碼：在指令碼屬性加 ADMIN_PIN_HASH）
var PROG_TTL = 21600;      // 進度在暫存區留 6 小時
var PROG_SEATS = ['1', '2', '3', '4', '5', '6', 'T'];   // T＝老師的電腦（Speed Round 的分數）

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function props_() { return PropertiesService.getScriptProperties(); }
function prop_(k) { return props_().getProperty(k); }
function setProp_(k, v) { if (v == null) props_().deleteProperty(k); else props_().setProperty(k, String(v)); }
function hash_(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s))); }
function folder_() {
  var id = prop_('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { } }
  var f = DriveApp.createFolder(FOLDER_NAME); setProp_('FOLDER_ID', f.getId()); return f;
}
function file_(name) { var it = folder_().getFilesByName(name); return it.hasNext() ? it.next() : null; }
function put_(name, text) { var f = file_(name); if (f) f.setContent(text); else folder_().createFile(name, text, 'application/json'); }
function json_(k, dflt) { try { var v = JSON.parse(prop_(k) || 'null'); return v == null ? dflt : v; } catch (e) { return dflt; } }

/* ---------- 老師密碼與登入 ---------- */
function pwHash_(pw, salt) { var h = salt + '|' + pw; for (var i = 0; i < 300; i++) h = hash_(salt + h); return h; }
function failKey_() { return 'pwfail'; }
function tooMany_() { var c = CacheService.getScriptCache().get(failKey_()); return Number(c || 0) >= 20; }
function failed_() { var ca = CacheService.getScriptCache(); ca.put(failKey_(), String(Number(ca.get(failKey_()) || 0) + 1), 900); }
function newTok_() {
  var t = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  var all = json_('TOKENS', {}), now = Date.now(), keep = {};
  Object.keys(all).filter(function (h) { return all[h] > now; }).sort(function (a, b) { return all[b] - all[a]; }).slice(0, 19)
    .forEach(function (h) { keep[h] = all[h]; });
  keep[hash_(t)] = now + TOKEN_DAYS * 864e5;
  setProp_('TOKENS', JSON.stringify(keep));
  return t;
}
function tokOk_(t) {
  if (!t || String(t).length < 32) return false;
  var all = json_('TOKENS', {}), exp = all[hash_(t)];
  return !!exp && exp > Date.now();
}
function dropTok_(t) { var all = json_('TOKENS', {}); delete all[hash_(t)]; setProp_('TOKENS', JSON.stringify(all)); }

/* ---------- LINE ---------- */
function lineOn_() { return !!(prop_('LINE_TOKEN') && prop_('LINE_TO')); }
function push_(text, token, to) {
  token = token || prop_('LINE_TOKEN'); to = to || prop_('LINE_TO');
  if (!token || !to) return { ok: false, code: 0 };
  try {
    var r = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + token, 'X-Line-Retry-Key': Utilities.getUuid() },
      payload: JSON.stringify({ to: to, messages: [{ type: 'text', text: String(text).slice(0, 4900) }] })
    });
    var code = r.getResponseCode();
    return { ok: code === 200, code: code, body: String(r.getContentText() || '').slice(0, 200) };
  } catch (e) { return { ok: false, code: -1, body: String(e).slice(0, 200) }; }
}
function ensureTick_() {
  try {
    var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'lineTick'; });
    if (!has) ScriptApp.newTrigger('lineTick').timeBased().everyMinutes(5).create();
    return true;
  } catch (e) { return false; }
}
function dropTick_() {
  try { ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'lineTick') ScriptApp.deleteTrigger(t); }); } catch (e) { }
}
function whoTxt_(w) { return w === 'A' || w === 'B' ? w + ' 組' : w === 'T' ? '老師電腦' : /^[1-6]$/.test(String(w)) ? w + ' 號' : 'iPad'; }
function starsOf_(p) { return p >= 90 ? 3 : p >= 60 ? 2 : p >= 30 ? 1 : 0; }
/* 一台裝置的成果寫成一行（不含姓名、不含錄音） */
function lineOf_(m) {
  var parts = [], takes = m.takes || [];
  if (takes.length) {
    var st = [0, 0, 0, 0]; takes.forEach(function (t) { st[starsOf_(Number(t.pts) || 0)]++; });
    var s = [3, 2, 1, 0].filter(function (k) { return st[k]; }).map(function (k) { return (k ? '★'.repeat(k) + '☆'.repeat(3 - k) : '沒有星星') + ' ' + st[k]; });
    var whole = takes.filter(function (t) { return t.j1 && t.j1.complete === true; }).length;
    parts.push('錄音 ' + takes.length + ' 句（' + s.join('、') + (whole ? '；句子完整 ' + whole + ' 句' : '') + '）');
  }
  var l = m.lbl || {};
  var sp = l.speed || {}, seats = Object.keys(sp).filter(function (n) { return sp[n] && sp[n].t > 0; });
  if (seats.length) {
    var ok = 0, tt = 0; seats.forEach(function (n) { ok += sp[n].ok || 0; tt += sp[n].t || 0; });
    parts.push('Speed Round ' + seats.length + ' 人開口、說對 ' + ok + '／' + tt + ' 次');
  }
  if (l.party && l.party.foods && l.party.foods.length) parts.push('菜單 ' + l.party.foods.join('、'));
  if (l.seat && l.self) parts.push(l.seat + ' 號自評 ' + l.self);
  return whoTxt_(m.who) + '：' + (parts.length ? parts.join('；') : '有交來，還沒有成果');
}
function metas_(devs) {
  var list = [], it = folder_().getFiles();
  while (it.hasNext()) {
    var x = it.next(), n = x.getName(); if (!/\.meta\.json$/.test(n)) continue;
    if (devs && devs.indexOf(n.replace(/\.meta\.json$/, '')) < 0) continue;
    try { list.push(JSON.parse(x.getBlob().getDataAsString())); } catch (er) { }
  }
  var order = { A: 1, B: 2, T: 9 };
  return list.sort(function (a, b) { return (order[a.who] || (Number(a.who) ? 3 + Number(a.who) : 10)) - (order[b.who] || (Number(b.who) ? 3 + Number(b.who) : 10)); });
}
function stamp_() { return Utilities.formatDate(new Date(), 'Asia/Taipei', 'M/d HH:mm'); }
function digest_(title, list) {
  return title + '（' + stamp_() + '）\n' + list.map(lineOf_).join('\n') + '\n全班的說明和錄音（要輸入老師密碼）：\n' + PAGE_URL;
}
/* 每 5 分鐘（觸發條件），以及老師的收成果頁每次來取資料時，都看一下要不要傳 */
function lineTick() {
  if (!lineOn_()) return false;
  var pend = json_('PENDING', {}), devs = Object.keys(pend); if (!devs.length) return false;
  var now = Date.now(), last = Number(prop_('LAST_SUB') || 0), sent = Number(prop_('LAST_PUSH') || 0);
  if (now - last < LINE_QUIET_MIN * 6e4 || now - sent < LINE_GAP_MIN * 6e4) return false;
  var lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) return false;
  try {
    pend = json_('PENDING', {}); devs = Object.keys(pend); if (!devs.length) return false;
    var list = metas_(devs); if (!list.length) { setProp_('PENDING', '{}'); return false; }
    var r = push_(digest_('📥 五甲收到新成果', list));
    if (r.ok) { setProp_('PENDING', '{}'); setProp_('LAST_PUSH', Date.now()); }
    setProp_('LINE_LAST', JSON.stringify({ at: Date.now(), ok: r.ok, code: r.code }));
    return r.ok;
  } finally { lock.releaseLock(); }
}

/* ---------- 網址進來的要求 ---------- */
function doPost(e) {
  var raw = e && e.postData && e.postData.contents || '';
  if (!raw || raw.length > MAX_BYTES) return out_({ ok: false, err: 'size' });
  var d; try { d = JSON.parse(raw); } catch (x) { return out_({ ok: false, err: 'json' }); }
  if (d.op) return op_(d);
  /* 學生 iPad 送來的成果 */
  if (!d.dev || !/^[a-z0-9]{4,16}$/.test(d.dev) || !d.v) return out_({ ok: false, err: 'bad' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var meta = {};
    for (var k in d) if (k !== 'takes') meta[k] = d[k];
    meta.takes = (d.takes || []).map(function (t) { var o = {}; for (var j in t) if (j !== 'audio') o[j] = t[j]; o.hasAudio = !!t.audio; return o; });
    meta.got = new Date().toISOString();
    put_(d.dev + '.json', raw);
    put_(d.dev + '.meta.json', JSON.stringify(meta));
    if (lineOn_()) { var pend = json_('PENDING', {}); pend[d.dev] = Date.now(); setProp_('PENDING', JSON.stringify(pend)); setProp_('LAST_SUB', Date.now()); }
  } finally { lock.releaseLock(); }
  return out_({ ok: true });
}
function pinOk_(h) { return String(h || '') === (prop_('ADMIN_PIN_HASH') || ADMIN_PIN_HASH); }
function progAll_() {
  var ca = CacheService.getScriptCache(), seats = {};
  PROG_SEATS.forEach(function (k) { var v = ca.get('P' + k); if (v) { try { seats[k] = JSON.parse(v); } catch (e) { } } });
  return seats;
}
function op_(d) {
  var op = d.op;
  /* ---- 全班即時進度 ---- */
  if (op === 'prog') {
    var seat = String(d.seat || ''); if (PROG_SEATS.indexOf(seat) < 0) return out_({ ok: false, err: 'seat' });
    var ca = CacheService.getScriptCache(), now = Date.now();
    if (d.st && typeof d.st === 'object') { var js = JSON.stringify(d.st); if (js.length <= 4000) ca.put('P' + seat, JSON.stringify({ at: now, dev: String(d.dev || '').replace(/[^a-z0-9]/g, '').slice(0, 16), st: d.st }), PROG_TTL); }
    return out_({ ok: true, now: now, reset: Math.max(Number(ca.get('R' + seat) || 0), Number(ca.get('Rall') || 0)) });
  }
  if (op === 'progall' || op === 'progreset') {
    if (tooMany_()) return out_({ ok: false, err: 'wait' });
    if (!pinOk_(d.pin)) { failed_(); return out_({ ok: false, err: 'pin' }); }
    var cb = CacheService.getScriptCache(), t = Date.now();
    if (op === 'progreset') {
      var who = String(d.seat || '');
      if (who === 'all') { cb.put('Rall', String(t), PROG_TTL); PROG_SEATS.forEach(function (k) { cb.remove('P' + k); }); }
      else if (PROG_SEATS.indexOf(who) >= 0) { cb.put('R' + who, String(t), PROG_TTL); cb.remove('P' + who); }
      else return out_({ ok: false, err: 'seat' });
    }
    return out_({ ok: true, now: t, seats: progAll_() });
  }
  if (op === 'setpw') {
    if (prop_('PW_HASH')) return out_({ ok: false, err: 'set' });
    var pw = String(d.pw || ''); if (pw.length < 6) return out_({ ok: false, err: 'short' });
    var salt = Utilities.getUuid(); setProp_('PW_SALT', salt); setProp_('PW_HASH', pwHash_(pw, salt)); setProp_('TOKENS', '{}');
    return out_({ ok: true, tok: newTok_() });
  }
  if (op === 'login') {
    if (!prop_('PW_HASH')) return out_({ ok: false, err: 'nopw' });
    if (tooMany_()) return out_({ ok: false, err: 'wait' });
    if (pwHash_(String(d.pw || ''), prop_('PW_SALT') || '') !== prop_('PW_HASH')) { failed_(); return out_({ ok: false, err: 'pw' }); }
    return out_({ ok: true, tok: newTok_() });
  }
  if (!tokOk_(d.tok)) return out_({ ok: false, err: prop_('PW_HASH') ? 'tok' : 'nopw' });
  if (op === 'logout') { dropTok_(d.tok); return out_({ ok: true }); }
  if (op === 'clear') {
    var it = folder_().getFiles(); while (it.hasNext()) it.next().setTrashed(true);
    setProp_('PENDING', '{}');
    return out_({ ok: true });
  }
  if (op === 'line') {
    var token = String(d.token || '').trim(), to = String(d.to || '').trim();
    if (token.length < 20 || token.length > 400 || /\s/.test(token)) return out_({ ok: false, err: 'token' });
    if (!/^U[0-9a-f]{32}$/.test(to)) return out_({ ok: false, err: 'to' });
    var r = push_('✓ 收成果的 LINE 通知設定好了。學生有新成果時，會整理成一則摘要傳到這裡（不含姓名與錄音）。\n' + PAGE_URL, token, to);
    if (!r.ok) return out_({ ok: false, err: 'line', code: r.code });
    setProp_('LINE_TOKEN', token); setProp_('LINE_TO', to); setProp_('PENDING', '{}');
    return out_({ ok: true, tick: ensureTick_() });
  }
  if (op === 'lineoff') { setProp_('LINE_TOKEN', null); setProp_('LINE_TO', null); setProp_('PENDING', null); dropTick_(); return out_({ ok: true }); }
  if (op === 'linesum') {
    if (!lineOn_()) return out_({ ok: false, err: 'noline' });
    var list = metas_(null); if (!list.length) return out_({ ok: false, err: 'empty' });
    var s = push_(digest_('📋 五甲全班成果總表', list));
    if (s.ok) { setProp_('PENDING', '{}'); setProp_('LAST_PUSH', Date.now()); }
    return out_(s.ok ? { ok: true, n: list.length } : { ok: false, err: 'line', code: s.code });
  }
  return out_({ ok: false, err: 'op' });
}

function doGet(e) {
  var p = e && e.parameter || {};
  if (p.ping) return out_({ ok: true, app: 'lbl-collect', v: VER, pw: !!prop_('PW_HASH') });
  if (!tokOk_(p.tok)) return out_({ ok: false, err: prop_('PW_HASH') ? 'tok' : 'nopw' });
  if (p.dev) {
    if (!/^[a-z0-9]{4,16}$/.test(p.dev)) return out_({ ok: false, err: 'bad' });
    var f = file_(p.dev + '.json');
    return ContentService.createTextOutput(f ? f.getBlob().getDataAsString() : '{}').setMimeType(ContentService.MimeType.JSON);
  }
  try { lineTick(); } catch (er) { }
  return out_({ ok: true, subs: metas_(null), line: lineOn_(), lineLast: json_('LINE_LAST', null), pending: Object.keys(json_('PENDING', {})).length });
}

/* 在編輯器按「執行」可以先授權（第一次會跳出權限確認） */
function 授權() { folder_(); Logger.log('資料夾：' + folder_().getUrl()); }
