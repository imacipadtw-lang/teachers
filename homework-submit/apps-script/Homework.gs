/**
 * 作業繳交 — 後端（Google Apps Script）
 * ==========================================================================
 * 著作權所有 (c) 2026 imacipadtw-lang，保留一切權利。詳見倉庫 LICENSE。
 *
 * 放在和「程式碼.gs」（試卷繳交後端，倉庫的 exam-papers/apps-script/Code.gs）同一個 Apps Script 專案，
 * 檔名建議「作業繳交」。網頁送來的請求由「程式碼.gs」的 doPost 轉過來（fn 以 hw. 開頭）。
 *
 * ・這支程式不含任何密碼、教師姓名與學生資料。作業抽查的名稱、截止日、哪一班哪一項由哪位老師繳交，
 *   都寫在另一份試算表「作業繳交_資料表」的「設定」「繳交名單」分頁，改了立即生效，不用重新部署。
 * ・登入和試卷繳交網頁一樣：點選自己的姓名，用同一組個人密碼（第一次使用時自己設定）。
 *   個人密碼、管理者名單都沿用試卷繳交那一份試算表（「老師登入」分頁、「設定」分頁的「管理者」），這裡不另外存。
 * ・作業是紙本：老師把習作、考卷放到檔案室桌上後在網頁打勾；有學生沒交，點那個座號選原因。
 *   網頁與後端都只有座號，沒有學生姓名。
 * ・每位老師只拿得到自己那幾項的未交座號、原因與補充說明；其他項目只知道交了沒有。
 * ・第一次使用：在編輯器執行 hwSetup（會建立試算表與分頁），填好「設定」「繳交名單」後再執行一次檢查。
 */

var HW_VER = '2026.12.30';

var HW = (function () {
  var T = { CONFIG: '設定', ROSTER: '繳交名單', SUMMARY: '進度總表', LOG: '繳交紀錄' };
  var ROSTER_HEAD = ['班級', '類別', '項目', '繳交教師', '應交本數', '座號（可留白）'];
  var LOG_HEAD = ['時間', '項目代碼', '班級', '類別', '項目', '繳交教師', '動作', '應交本數', '實交本數', '未交學生及原因', '補充說明', '系統用（不用修改）'];
  var SUMMARY_HEAD = ['班級', '類別', '項目', '繳交教師', '應交本數', '實交本數', '未交學生及原因', '補充說明', '繳交情形'];
  var REASONS = ['未寫完', '無法完成', '家長未簽名', '忘了帶', '遺失', '未訂正', '請假', '新轉入（尚未發）', '其他'];
  var SHEET_NAME = '作業繳交_資料表（教務組專用・請勿分享）';
  var MAX_ITEMS = 400, MAX_SEATS = 60;
  var DONE_ON = '已放檔案室桌上', DONE_OFF = '取消打勾', EDITED = '更新未交學生或補充說明';
  var NOT_SET = { ok: false, error: '作業繳交還在準備中，請通知教務組。' };

  /* ---------- 試算表 ---------- */

  function book_(create) {
    var props = PropertiesService.getScriptProperties();
    var id = props.getProperty('HW_SHEET_ID');
    if (id) { try { return SpreadsheetApp.openById(id); } catch (err) { } }
    if (!create) return null;
    var ss = SpreadsheetApp.create(SHEET_NAME);
    props.setProperty('HW_SHEET_ID', ss.getId());
    try { ss.setSpreadsheetTimeZone(TZ); } catch (err) { }
    return ss;
  }

  /**
   * 「設定」分頁的這一列決定老師要不要輸入個人密碼。沒有這一列、或寫「要」＝要；寫「不用」＝點自己的姓名就進入。
   * 不用密碼時，後端不把沒交的學生座號、原因、補充說明回給網頁（只回幾位），統計管理仍然要管理者的密碼。
   */
  var PW_KEY = '登入要個人密碼', PW_NOTE = '不用＝點自己的姓名就進入；要＝輸入個人密碼（和試卷繳交同一組）。改了立刻生效。';
  function ensurePwRow_(ss) {
    var cf = ss.getSheetByName(T.CONFIG), n = cf ? cf.getLastRow() : 0;
    if (!n) return;
    var rows = grid_(cf, 1, n, 1), has = rows.some(function (r) { return half_(cell_(r[0])).replace(/[\s:：]/g, '') === PW_KEY; });
    if (has) return;
    cf.getRange(n + 1, 1, 1, 3).setNumberFormat('@').setValues([[PW_KEY, '不用', PW_NOTE].map(text_)]);
  }

  function ensureTabs_(ss) {
    var existing = ss.getSheets();
    var blank = existing.length === 1 && existing[0].getLastRow() === 0 && !ours_(existing[0].getName()) ? existing[0] : null;
    if (!ss.getSheetByName(T.CONFIG)) {
      var cf = ss.insertSheet(T.CONFIG);
      cf.getRange(1, 1, cf.getMaxRows(), 3).setNumberFormat('@');
      var rows = [
        ['項目', '內容', '說明'],
        ['學校名稱', '', '顯示在網頁上方。'],
        ['學期', '', '例：115學年度第1學期'],
        ['抽查名稱', '', '例：第2次作業抽查'],
        ['繳交期限', '', '例：2027-01-14（也可以寫 116/1/14）'],
        ['登入有效小時', '12', '登入後多久要重新輸入密碼（1 到 168）。'],
        [PW_KEY, '不用', PW_NOTE]
      ];
      cf.getRange(1, 1, rows.length, 3).setValues(rows.map(function (r) { return r.map(text_); }));
      cf.getRange(1, 1, 1, 3).setFontWeight('bold');
      cf.setFrozenRows(1);
      cf.setColumnWidth(1, 150); cf.setColumnWidth(2, 340); cf.setColumnWidth(3, 560);
      cf.getRange(rows.length + 2, 1).setValue(text_('老師的個人密碼、管理者名單都和試卷繳交共用（在「定期評量試卷繳交_資料表」的「老師登入」「設定」分頁），這裡不用另外設定。'));
    }
    if (!ss.getSheetByName(T.ROSTER)) {
      var rs = ss.insertSheet(T.ROSTER);
      rs.getRange(1, 1, rs.getMaxRows(), ROSTER_HEAD.length).setNumberFormat('@');
      rs.getRange(1, 1, 1, ROSTER_HEAD.length).setValues([ROSTER_HEAD.map(text_)]).setFontWeight('bold');
      rs.setFrozenRows(1);
      rs.getRange(1, ROSTER_HEAD.length + 2).setValue(text_('一列是一項要繳交的作業（一個班的一種習作或考卷）。類別寫「習作」或「考卷」；應交本數＝這一班的人數；座號留白＝1 號到應交本數那一號，有空號時寫成 1,2,4,5 或 1-3,5。這次不收的項目把那一列刪掉即可。'));
    }
    if (!ss.getSheetByName(T.SUMMARY)) {
      var sm = ss.insertSheet(T.SUMMARY);
      sm.setFrozenRows(1);
      sm.getRange(1, 1, 1, SUMMARY_HEAD.length).setFontWeight('bold');
      sm.setColumnWidth(7, 320); sm.setColumnWidth(8, 260); sm.setColumnWidth(9, 220);
    }
    if (!ss.getSheetByName(T.LOG)) textSheet_(ss, T.LOG, LOG_HEAD);
    if (blank) { try { ss.deleteSheet(blank); } catch (err) { } }
  }
  function ours_(name) { return name === T.CONFIG || name === T.ROSTER || name === T.SUMMARY || name === T.LOG; }

  function readCfg_(ss) {
    var cfg = { school: '', term: '', round: '', deadline: '', hours: 12, nopw: false };
    var sh = ss.getSheetByName(T.CONFIG);
    var n = sh ? sh.getLastRow() : 0;
    if (!n) return cfg;
    var tz = TZ;
    try { tz = ss.getSpreadsheetTimeZone() || TZ; } catch (err) { }
    grid_(sh, 1, n, 2).forEach(function (r) {
      var key = half_(cell_(r[0])).replace(/[\s:：]/g, '');
      var v = r[1];
      if (key === '學校名稱') cfg.school = cell_(v);
      else if (key === '學期') cfg.term = cell_(v);
      else if (key === '抽查名稱') cfg.round = cell_(v);
      else if (key === '繳交期限') cfg.deadline = dateStr_(v, tz);
      else if (key === '登入有效小時') cfg.hours = clampNum_(v, 1, 168, 12);
      else if (key === PW_KEY) cfg.nopw = /^(不用|不要|否)$/.test(cell_(v));
    });
    return cfg;
  }

  /** 座號那一格：留白＝1 到 count；「1,2,4」「1-3,5」「1、2、4」都可以。看不懂的部分略過 */
  function seats_(v, count) {
    var s = half_(cell_(v)).replace(/[號\s]/g, '');
    var out = [], seen = {};
    var add = function (k) { if (k >= 1 && k <= 99 && !seen[k] && out.length < MAX_SEATS) { seen[k] = true; out.push(k); } };
    if (s) s.split(/[,、;；.]+/).forEach(function (part) {
      var m = /^(\d{1,2})[-~～至到](\d{1,2})$/.exec(part);
      if (m) { for (var k = +m[1]; k <= +m[2]; k++) add(k); }
      else if (/^\d{1,2}$/.test(part)) add(+part);
    });
    if (!out.length) for (var i = 1; i <= count; i++) add(i);
    out.sort(function (a, b) { return a - b; });
    return out;
  }

  /** 讀「繳交名單」：班級｜類別｜項目｜繳交教師｜應交本數｜座號。空白列、缺欄位的列略過；同一班同一個項目重複時取第一列 */
  function readItems_(ss) {
    var sh = ss.getSheetByName(T.ROSTER);
    var n = sh ? sh.getLastRow() : 0;
    if (!n) return [];
    var rows = grid_(sh, 1, n, ROSTER_HEAD.length);
    var col = null, start = 0;
    for (var i = 0; i < rows.length && i < 10 && !col; i++) {
      col = headerCols_(rows[i]);
      if (col) start = i + 1;
    }
    if (!col) col = { cls: 0, kind: 1, name: 2, teacher: 3, count: 4, seats: 5 };
    var out = [], seen = {};
    for (var j = start; j < rows.length && out.length < MAX_ITEMS; j++) {
      var r = rows[j];
      var cls = clean_(r[col.cls]).slice(0, 12), name = clean_(r[col.name]).slice(0, 30), teacher = clean_(r[col.teacher]).replace(/\s*老師$/, '');
      if (!cls || !name || !teacher) continue;
      var id = cls + '|' + name;
      if (seen['i:' + id]) continue;
      var count = col.count >= 0 ? clampNum_(r[col.count], 0, MAX_SEATS, 0) : 0;
      var seats = seats_(col.seats >= 0 ? r[col.seats] : '', count);
      if (!seats.length) continue;                      // 應交本數沒填、座號也沒填
      seen['i:' + id] = true;
      var kind = col.kind >= 0 ? clean_(r[col.kind]).slice(0, 8) : '';
      out.push({ id: id, cls: cls, kind: kind || (name.indexOf('考卷') >= 0 ? '考卷' : '習作'), name: name, teacher: teacher, count: seats.length, seats: seats });
    }
    return out;
  }
  function headerCols_(row) {
    var c = { cls: -1, kind: -1, name: -1, teacher: -1, count: -1, seats: -1 };
    for (var i = 0; i < row.length; i++) {
      var t = cell_(row[i]);
      if (!t) continue;
      if (c.cls < 0 && t.indexOf('班') >= 0) c.cls = i;
      else if (c.kind < 0 && t.indexOf('類別') >= 0) c.kind = i;
      else if (c.name < 0 && (t.indexOf('項目') >= 0 || t.indexOf('作業') >= 0)) c.name = i;
      else if (c.teacher < 0 && t.indexOf('教師') >= 0) c.teacher = i;
      else if (c.count < 0 && (t.indexOf('本數') >= 0 || t.indexOf('人數') >= 0)) c.count = i;
      else if (c.seats < 0 && t.indexOf('座號') >= 0) c.seats = i;
    }
    return c.cls >= 0 && c.name >= 0 && c.teacher >= 0 ? c : null;
  }
  function names_(items) {
    var seen = {}, out = [];
    items.forEach(function (it) { if (!seen['n:' + it.teacher]) { seen['n:' + it.teacher] = true; out.push(it.teacher); } });
    return out;
  }
  function find_(items, id) {
    id = String(id == null ? '' : id);
    for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i];
    return null;
  }

  /** hw＝作業繳交的試算表；ex＝試卷繳交的試算表（老師的個人密碼、管理者名單在那裡） */
  function ctx_() {
    var hw = book_(false), ex = ss_(false);
    if (!hw || !ex) return null;
    var c = { hw: hw, ss: ex, cfg: readCfg_(hw), items: readItems_(hw) };
    c.admins = readConfig_(ex).admins;
    c.names = names_(c.items);
    return c;
  }
  /** 沒有輸入密碼進來的（c.open），就算點的是管理者的姓名也不是管理者 */
  function isAdmin_(c) { return !c.open && !!c.me && c.admins.indexOf(c.me) >= 0; }

  /* ---------- 登入憑證（和試卷繳交的不能互用） ---------- */

  function sig_(text) {
    return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(text, secret_() + '|作業繳交', Utilities.Charset.UTF_8));
  }
  function makeLobby_() {
    var exp = String(Date.now() + LOBBY_MINUTES * 60000);
    return 'HL:' + exp + ':' + sig_('HL|' + exp);
  }
  function checkLobby_(token) {
    if (typeof token !== 'string') return false;
    var p = token.split(':');
    if (p.length !== 3 || p[0] !== 'HL' || !/^\d{10,16}$/.test(p[1])) return false;
    if (Number(p[1]) < Date.now()) return false;
    return sig_('HL|' + p[1]) === p[2];
  }
  /** 簽章裡含這位老師個人密碼的驗證碼：重設（或重新設定）之後，舊憑證就失效 */
  function makeToken_(c, name, hash) {
    var exp = String(Date.now() + c.cfg.hours * 3600000);
    return 'H:' + exp + ':' + encodeURIComponent(name) + ':' + sig_('H|' + exp + '|' + name + '|' + hash);
  }
  function tokenName_(token, c) {
    if (typeof token !== 'string') return '';
    var p = token.split(':');
    if (p.length !== 4 || p[0] !== 'H' || !/^\d{10,16}$/.test(p[1])) return '';
    if (Number(p[1]) < Date.now()) return '';
    var name = '';
    try { name = decodeURIComponent(p[2]); } catch (err) { return ''; }
    if (!name || (c.names.indexOf(name) < 0 && c.admins.indexOf(name) < 0)) return '';
    var acct = readAccounts_(c.ss)['n:' + name];
    if (!acct || !acct.hash) return '';
    return sig_('H|' + p[1] + '|' + name + '|' + acct.hash) === p[3] ? name : '';
  }
  /** 不用密碼時的憑證（HO: 開頭）：只有「設定」寫不用密碼時才有效，改回要密碼就立刻失效 */
  function makeOpenToken_(c, name) {
    var exp = String(Date.now() + c.cfg.hours * 3600000);
    return 'HO:' + exp + ':' + encodeURIComponent(name) + ':' + sig_('HO|' + exp + '|' + name);
  }
  function openName_(token, c) {
    if (!c.cfg.nopw || typeof token !== 'string') return '';
    var p = token.split(':');
    if (p.length !== 4 || p[0] !== 'HO' || !/^\d{10,16}$/.test(p[1]) || Number(p[1]) < Date.now()) return '';
    var name = '';
    try { name = decodeURIComponent(p[2]); } catch (err) { return ''; }
    if (!name || c.names.indexOf(name) < 0) return '';
    return sig_('HO|' + p[1] + '|' + name) === p[3] ? name : '';
  }
  function auth_(token) {
    var c = ctx_();
    if (!c) return null;
    var guest = openName_(token, c);
    if (guest) { c.me = guest; c.open = true; return c; }
    var me = tokenName_(token, c);
    if (!me) return null;
    c.me = me;
    return c;
  }

  /* ---------- 目前的繳交狀態 ---------- */

  /** 每一項「目前」的狀態：取紀錄裡最後一筆。at＝打勾的時間（中間沒有取消過就不變） */
  function latest_(hw) {
    var out = {};
    var log = hw.getSheetByName(T.LOG);
    var n = log ? log.getLastRow() : 0;
    if (n < 2) return out;
    grid_(log, 2, n, LOG_HEAD.length).forEach(function (r) {
      var id = cell_(r[1]);
      if (!id) return;
      var d;
      try { d = JSON.parse(cell_(r[11])); } catch (err) { return; }
      if (!d || typeof d !== 'object') return;
      var when = timeStr_(r[0]), prev = out['i:' + id];
      var miss = {};
      if (d.m && typeof d.m === 'object') Object.keys(d.m).forEach(function (k) { if (/^\d{1,2}$/.test(k)) miss[k] = String(d.m[k]); });
      out['i:' + id] = { done: !!d.d, at: d.d ? (prev && prev.done ? prev.at : when) : '', by: cell_(r[5]), miss: miss, note: typeof d.n === 'string' ? d.n : '', upd: when };
    });
    return out;
  }
  /** 只留名單上還有的座號、認得的原因 */
  function tidy_(it, e) {
    var miss = {};
    if (e) it.seats.forEach(function (k) { var v = e.miss[String(k)]; if (v && REASONS.indexOf(v) >= 0) miss[String(k)] = v; });
    return { done: !!(e && e.done), at: e ? e.at : '', by: e ? e.by : '', miss: miss, note: e ? e.note : '', upd: e ? e.upd : '' };
  }
  function missText_(it, s) {
    return it.seats.filter(function (k) { return s.miss[String(k)]; }).map(function (k) { return k + ' 號：' + s.miss[String(k)]; }).join('；');
  }
  function missCount_(s) { return Object.keys(s.miss).length; }

  /** 回給網頁的狀態：自己的項目有未交座號、原因、補充說明；別人的只有「交了沒有」 */
  function publicStatus_(c, st) {
    var out = {};
    c.items.forEach(function (it) {
      var s = tidy_(it, st['i:' + it.id]);
      if (it.teacher === c.me && c.open) out[it.id] = { done: s.done, at: s.at, miss: {}, note: '', kept: missCount_(s), hasNote: !!s.note };
      else if (it.teacher === c.me) out[it.id] = { done: s.done, at: s.at, miss: s.miss, note: s.note };
      else if (s.done) out[it.id] = { on: true };
    });
    return out;
  }
  function publicConfig_(c) {
    return {
      backend: HW_VER, school: c.cfg.school, term: c.cfg.term, round: c.cfg.round, deadline: c.cfg.deadline, reasons: REASONS,
      items: c.items.map(function (it) { return { id: it.id, cls: it.cls, kind: it.kind, name: it.name, teacher: it.teacher, count: it.count, seats: it.seats }; })
    };
  }
  function bundle_(c, st, extra) {
    var out = { ok: true, me: c.me, config: publicConfig_(c), status: publicStatus_(c, st) };
    if (isAdmin_(c)) out.admin = true;
    if (c.open) out.nopw = true;
    if (extra) Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
    return out;
  }

  /** 重畫「進度總表」 */
  function rebuild_(c, st) {
    var sh = c.hw.getSheetByName(T.SUMMARY);
    if (!sh) return;
    var values = [SUMMARY_HEAD.map(text_)];
    c.items.forEach(function (it) {
      var s = tidy_(it, st['i:' + it.id]);
      values.push([it.cls, it.kind, it.name, it.teacher, String(it.count), String(it.count - missCount_(s)), missText_(it, s), s.note,
        s.done ? '✓ 已放桌上（' + s.at.slice(5, 16) + '）' : '尚未繳交'].map(text_));
    });
    var need = values.length + 2;
    if (sh.getMaxColumns() < SUMMARY_HEAD.length) sh.insertColumnsAfter(sh.getMaxColumns(), SUMMARY_HEAD.length - sh.getMaxColumns());
    if (sh.getMaxRows() < need) sh.insertRowsAfter(sh.getMaxRows(), need - sh.getMaxRows());
    sh.clearContents();
    sh.getRange(1, 1, values.length, SUMMARY_HEAD.length).setValues(values);
    sh.getRange(values.length + 2, 1).setValue(text_('更新時間：' + nowStr_(new Date()) + '。這張表由系統自動重畫，請不要在這裡修改；要調整名單請到「' + T.ROSTER + '」分頁。'));
  }
  function safeRebuild_(c, st) {
    try { rebuild_(c, st); }
    catch (err) { try { console.error('[作業進度總表] ' + (err && err.stack || err)); } catch (e2) { } }
  }

  /* ---------- API ---------- */

  function lobby_(c, extra) {
    var acct = readAccounts_(c.ss);
    var out = { ok: true, backend: HW_VER, open: true, nopw: c.cfg.nopw, names: c.names.map(function (n) { return { name: n, set: !!(acct['n:' + n] && acct['n:' + n].hash) }; }) };
    if (extra) Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
    return out;
  }
  function apiLogin_() {
    var c = ctx_();
    if (!c) return NOT_SET;
    return lobby_(c, { lobby: makeLobby_() });
  }

  /** 點選姓名、輸入個人密碼（和試卷繳交同一組）。req.create＝這個姓名還沒有個人密碼，設定一組 */
  function apiEnter_(lobby, req) {
    var c = ctx_();
    if (!c || !checkLobby_(lobby)) return EXPIRED;
    req = req && typeof req === 'object' ? req : {};
    var name = typeof req.name === 'string' ? clean_(req.name) : '';
    if (!name || c.names.indexOf(name) < 0) return lobby_(c, { ok: false, error: '名單上沒有這個姓名，請重新選擇。' });
    if (req.open === true) {
      if (!c.cfg.nopw) return lobby_(c, { ok: false, needPw: true, error: '現在要輸入個人密碼才能進入。' });
      c.me = name; c.open = true;
      return bundle_(c, latest_(c.hw), { token: makeOpenToken_(c, name) });
    }
    var pw = personalPw_(req.password);
    var acct = readAccounts_(c.ss)['n:' + name];
    var taken = { ok: false, taken: true, error: '這個姓名已經設定過個人密碼（和試卷繳交網頁是同一組），直接輸入即可。如果不是您設定的，可以請教務組重設。' };

    if (req.create === true) {
      if (acct && acct.hash) return lobby_(c, taken);
      var problem = pwProblem_(pw, { shared: false, password: '' });
      if (problem) return { ok: false, weak: true, error: problem };
      var hash;
      var lock = LockService.getScriptLock();
      if (!lock.tryLock(25000)) return BUSY;
      try {
        var now = readAccounts_(c.ss)['n:' + name];
        if (now && now.hash) return lobby_(c, taken);
        hash = packPw_(name, pw);
        saveAccount_(c.ss, name, now ? now.row : 0, hash);
      } finally {
        lock.releaseLock();
      }
      c.me = name;
      return bundle_(c, latest_(c.hw), { token: makeToken_(c, name, hash) });
    }

    if (!acct || !acct.hash) return lobby_(c, { ok: false, unset: true, error: '這個姓名目前沒有個人密碼（可能是教務組剛重設），設定一組新的就可以進入。' });
    var cache = CacheService.getScriptCache();
    var key = nameKey_(name);
    var paused = { ok: false, locked: true, error: '這個姓名的個人密碼輸入錯誤的次數較多，先暫停 10 分鐘。需要協助請洽教務組。' };
    if (Number(cache.get(key) || 0) >= MAX_NAME_FAILS) return paused;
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
    return bundle_(c, latest_(c.hw), { token: makeToken_(c, name, acct.hash) });
  }

  function apiAdminEnter_(lobby, req) {
    var c = ctx_();
    if (!c || !checkLobby_(lobby)) return EXPIRED;
    req = req && typeof req === 'object' ? req : {};
    var hit = adminMatch_({ cfg: { admins: c.admins }, ss: c.ss }, personalPw_(req.password));
    if (!hit.ok) return hit;
    c.me = hit.name;
    return bundle_(c, latest_(c.hw), { token: makeToken_(c, hit.name, hit.hash) });
  }

  function apiStatus_(token) {
    var c = auth_(token);
    if (!c) return EXPIRED;
    notifyNudge_();
    return bundle_(c, latest_(c.hw));
  }

  /**
   * 儲存一項的繳交情形：done＝已放到檔案室桌上；miss＝{ 座號: 原因 }（沒交的學生）；note＝補充說明。
   * 這一項的繳交老師本人才能存（管理者可以代為登記）。和目前的一樣就不重複記錄。
   */
  function apiSave_(token, req) {
    var c = auth_(token);
    if (!c) return EXPIRED;
    req = req && typeof req === 'object' ? req : {};
    var it = find_(c.items, req.id);
    if (!it) return { ok: false, error: '找不到這一項的設定，請重新整理頁面。' };
    if (it.teacher !== c.me && !isAdmin_(c)) return { ok: false, error: '這一項由 ' + it.teacher + ' 老師登記。' };
    if (typeof req.done !== 'boolean') return { ok: false, error: '請求格式不正確。' };
    var miss = {}, bad = false;
    if (req.miss != null) {
      if (typeof req.miss !== 'object' || Object.prototype.toString.call(req.miss) === '[object Array]') return { ok: false, error: '請求格式不正確。' };
      Object.keys(req.miss).forEach(function (k) {
        var v = req.miss[k];
        if (!/^\d{1,2}$/.test(k) || it.seats.indexOf(+k) < 0 || typeof v !== 'string' || REASONS.indexOf(v) < 0) { bad = true; return; }
        miss[String(+k)] = v;
      });
    }
    if (bad) return { ok: false, error: '未交學生的座號或原因不正確，請重新整理頁面再試一次。' };
    var note = clean_(req.note).slice(0, 200);

    var lock = LockService.getScriptLock();
    if (!lock.tryLock(25000)) return BUSY;
    try {
      var st = latest_(c.hw);
      var was = tidy_(it, st['i:' + it.id]);
      if (req.keep === true) { miss = was.miss; note = was.note; }     // 只打勾或取消打勾：沒交的學生與補充說明照舊
      var same = was.done === req.done && was.note === note && JSON.stringify(sorted_(was.miss)) === JSON.stringify(sorted_(miss));
      if (same) return bundle_(c, st, isAdmin_(c) ? { adminData: adminData_(c, st) } : null);
      var now = { done: req.done, miss: miss, note: note };
      var act = req.done && !was.done ? DONE_ON : !req.done && was.done ? DONE_OFF : EDITED;
      var left = it.count - Object.keys(miss).length;
      var logSh = c.hw.getSheetByName(T.LOG) || textSheet_(c.hw, T.LOG, LOG_HEAD);
      logSh.appendRow([
        nowStr_(new Date()), it.id, it.cls, it.kind, it.name, c.me, act, String(it.count), String(left), missText_(it, now), note,
        JSON.stringify(mark_(c, { d: req.done ? 1 : 0, m: sorted_(miss), n: note }))
      ].map(text_));
      st = latest_(c.hw);
      safeRebuild_(c, st);
      if (act === DONE_ON) {
        notify_('hw', c.me, it.cls + ' ' + it.name + '（實交 ' + left + '／' + it.count + (left < it.count ? '；未交 ' + missText_(it, now).replace(/ 號：/g, ' 號 ') : '') + '）' + (it.teacher !== c.me ? '〔代 ' + it.teacher + ' 老師登記〕' : ''));
      }
      return bundle_(c, st, isAdmin_(c) ? { adminData: adminData_(c, st) } : null);
    } finally {
      lock.releaseLock();
    }
  }
  /** 「全部打勾」：把自己還沒打勾的項目一次記成已放桌上（未交學生與補充說明照舊） */
  function apiTickAll_(token) {
    var c = auth_(token);
    if (!c) return EXPIRED;
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(25000)) return BUSY;
    try {
      var st = latest_(c.hw), todo = [];
      c.items.forEach(function (it) {
        if (it.teacher !== c.me) return;
        var was = tidy_(it, st['i:' + it.id]);
        if (!was.done) todo.push({ it: it, was: was });
      });
      if (!todo.length) return bundle_(c, st, { ticked: 0 });
      var logSh = c.hw.getSheetByName(T.LOG) || textSheet_(c.hw, T.LOG, LOG_HEAD);
      var when = nowStr_(new Date());
      todo.forEach(function (x) {
        var left = x.it.count - missCount_(x.was);
        logSh.appendRow([
          when, x.it.id, x.it.cls, x.it.kind, x.it.name, c.me, DONE_ON, String(x.it.count), String(left), missText_(x.it, x.was), x.was.note,
          JSON.stringify(mark_(c, { d: 1, m: sorted_(x.was.miss), n: x.was.note }))
        ].map(text_));
      });
      st = latest_(c.hw);
      safeRebuild_(c, st);
      todo.forEach(function (x) {
        var left = x.it.count - missCount_(x.was);
        notify_('hw', c.me, x.it.cls + ' ' + x.it.name + '（實交 ' + left + '／' + x.it.count + (left < x.it.count ? '；未交 ' + missText_(x.it, x.was).replace(/ 號：/g, ' 號 ') : '') + '）');
      });
      return bundle_(c, st, { ticked: todo.length });
    } finally {
      lock.releaseLock();
    }
  }
  /** 沒有輸入密碼登記的，紀錄裡多記一個 o（查核用） */
  function mark_(c, d) { if (c.open) d.o = 1; return d; }
  function sorted_(m) {
    var out = {};
    Object.keys(m).sort(function (a, b) { return a - b; }).forEach(function (k) { out[k] = m[k]; });
    return out;
  }

  /** 管理者才看得到：每一項的實交本數、未交座號與原因、補充說明、打勾時間，每位老師的個人密碼狀態 */
  function adminData_(c, st) {
    return {
      items: c.items.map(function (it) {
        var s = tidy_(it, st['i:' + it.id]);
        return { id: it.id, done: s.done, at: s.at, by: s.by, miss: s.miss, note: s.note, upd: s.upd };
      }),
      accounts: acctList_(c.ss, c.names),
      admins: c.admins,
      links: { sheet: c.hw.getUrl() },
      line: lineInfo_()
    };
  }
  function apiAdmin_(token, req) {
    var c = auth_(token);
    if (!c) return EXPIRED;
    if (!isAdmin_(c)) return { ok: false, error: '這一頁只有管理者可以使用。' };
    req = req && typeof req === 'object' ? req : {};
    lineSiteNote_('hw', req.site);
    var extra = {};
    if (req.op === 'reset') {
      var r = adminReset_({ ss: c.ss, me: c.me }, req.name);
      if (!r.ok) return r;
      extra.reset = { name: clean_(req.name), was: r.was };
    } else if (req.op === 'line') {
      var l = adminLine_(req);
      if (!l.ok) return l;
      extra.lineMsg = l.msg || '';
    } else if (req.op !== 'data') {
      return { ok: false, error: '不支援的操作。' };
    }
    var st = latest_(c.hw);
    extra.adminData = adminData_(c, st);
    return bundle_(c, st, extra);
  }

  var API = {
    'hw.login': function () { return apiLogin_(); },
    'hw.enter': function (a) { return apiEnter_(a[0], a[1]); },
    'hw.adminEnter': function (a) { return apiAdminEnter_(a[0], a[1]); },
    'hw.status': function (a) { return apiStatus_(a[0]); },
    'hw.save': function (a) { return apiSave_(a[0], a[1]); },
    'hw.tickAll': function (a) { return apiTickAll_(a[0]); },
    'hw.admin': function (a) { return apiAdmin_(a[0], a[1]); }
  };
  function post(body) {
    if (!body || typeof body.fn !== 'string' || !Object.prototype.hasOwnProperty.call(API, body.fn)) return { ok: false, error: '不支援的操作。' };
    var args = Object.prototype.toString.call(body.args) === '[object Array]' ? body.args : [];
    return API[body.fn](args);
  }

  /* ---------- 給教務組用（在編輯器執行） ---------- */

  /** 第一次使用、或改了名單以後執行：建立試算表與分頁、把名單上的老師補進「老師登入」、檢查設定、重畫進度總表。可以重複執行 */
  function setup() {
    var hw = book_(true);
    ensureTabs_(hw);
    ensurePwRow_(hw);
    var ex = ss_(false);
    var lines = [];
    if (!ex) lines.push('找不到試卷繳交的試算表：這支程式要和「程式碼.gs」放在同一個專案（綁在那一份試算表上）。');
    var c = { hw: hw, ss: ex, cfg: readCfg_(hw), items: readItems_(hw) };
    c.names = names_(c.items);
    var set = 0;
    if (ex) {
      var lock = LockService.getScriptLock(), locked = false;
      try { locked = lock.tryLock(15000); } catch (err) { }
      try {
        var acct = readAccounts_(ex);
        if (locked) c.names.forEach(function (n) { if (!acct['n:' + n]) saveAccount_(ex, n, 0, ''); });
        set = c.names.filter(function (n) { return acct['n:' + n] && acct['n:' + n].hash; }).length;
      } finally {
        if (locked) lock.releaseLock();
      }
    }
    rebuild_(c, latest_(hw));
    var warn = [];
    if (!c.items.length) warn.push('「' + T.ROSTER + '」還沒有資料。');
    if (!c.cfg.deadline) warn.push('「' + T.CONFIG + '」分頁的繳交期限還沒填，或寫法看不懂（請寫成 2027-01-14）。');
    if (!c.cfg.round) warn.push('「' + T.CONFIG + '」分頁的抽查名稱還沒填。');
    lines = lines.concat([warn.length ? '設定還有地方要補：' : '設定完成。'])
      .concat(warn.map(function (w) { return '・' + w; }))
      .concat(['名單：' + c.items.length + ' 項作業、' + c.names.length + ' 位老師（已經設定個人密碼 ' + set + ' 位）', '老師登入：' + (c.cfg.nopw ? '不用密碼，點姓名就進入' : '要個人密碼'), '試算表：' + hw.getUrl()]);
    var msg = lines.join('\n');
    Logger.log(msg);
    return msg;
  }
  function refresh() {
    var c = ctx_();
    if (!c) return '還沒有執行過 hwSetup。';
    rebuild_(c, latest_(c.hw));
    return '進度總表已更新。';
  }
  /** 下一次作業抽查：把這次的「繳交紀錄」改名封存（不會刪除），再到「設定」「繳交名單」更新內容 */
  function newRound() {
    var hw = book_(false);
    if (!hw) return '還沒有執行過 hwSetup。';
    var lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      var sh = hw.getSheetByName(T.LOG);
      if (sh && sh.getLastRow() > 1) sh.setName(T.LOG + '_封存_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd-HHmm'));
      ensureTabs_(hw);
    } finally {
      lock.releaseLock();
    }
    return '已封存這次的繳交紀錄。請到「' + T.CONFIG + '」「' + T.ROSTER + '」分頁更新內容，再執行 hwSetup 檢查。\n' + refresh();
  }

  return { post: post, setup: setup, refresh: refresh, newRound: newRound, REASONS: REASONS };
})();

/* 「程式碼.gs」的 doPost 把 fn 以 hw. 開頭的請求轉到這裡 */
function hwPost_(body) { return HW.post(body); }
/* 在編輯器執行：第一次設定／檢查設定 */
function hwSetup() { return HW.setup(); }
/* 在編輯器執行：重畫進度總表 */
function hwRefreshSummary() { return HW.refresh(); }
/* 在編輯器執行：開始新的一次作業抽查（封存這次的繳交紀錄） */
function hwStartNewRound() { return HW.newRound(); }
