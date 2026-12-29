/**
 * 繳交主頁 — 管理員直接改字（Google Apps Script）
 * ============================================================================
 * 著作權所有 (c) 2026 imacipadtw-lang，保留一切權利。詳見倉庫 LICENSE。
 *
 * 放在和「程式碼.gs」（倉庫的 exam-papers/apps-script/Code.gs）同一個 Apps Script 專案，檔名建議「主頁設定」。
 * 網頁送來的請求由「程式碼.gs」的 doPost 轉過來（fn 以「home.」開頭）。
 *
 * ・管理員＝試卷繳交試算表「設定」分頁的「管理者」，用自己的個人密碼登入；錯 5 次停 10 分鐘（和試卷、作業的管理者登入共用次數）。
 * ・存的是「原本的字 → 改成的字」和主頁五個項目的內容，只有文字，不能放程式碼、圖片。
 * ・home.get 不用登入：回傳的本來就是要顯示在公開網頁上的字。改字、復原都要管理員的登入憑證。
 * ・資料存在指令碼屬性 HOME_<頁>，每一頁保留前 5 次，可以一次一次復原。
 * ・不需要新的授權。
 *
 * 查密碼（home.pw，115.12.29 管理者：「在主頁設定一個個人的密碼查詢功能…輸入自己的學校分機號碼即可」「有一個下拉選單」）：
 * ・老師選項目、輸入自己的分機號碼，畫面就出現密碼。分機號碼在試算表「老師分機」分頁（執行一次 homeExtSetup 會建立，姓名照命審題名單填好）；沒有填分機的老師查不到。
 * ・試卷繳交只存密碼的驗證碼，誰都看不到老師自己設的那一組。所以查詢時給的是「系統發的 6 位數密碼」：用姓名、分機和金鑰算出來，每次查都是同一組，不留存。
 *   老師原本自己設過的話，查了以後換成這一組（網頁會先說明，按了「是我」才換）。
 * ・管理者的密碼不能這樣查（那一組可以改全部網頁）；要用試算表選單「試卷繳交 → 重設老師的個人密碼」。
 * ・分機號碼輸入錯誤，全部合計 10 分鐘內 10 次就先停 10 分鐘。每次查到密碼，「上次查詢」那一欄會寫時間。
 */
var HOME = (function () {
  var PAGES = ['home', 'magazine', 'exam', 'homework', 'notebook', 'camp'];
  var KEEP = 5, MAX_BYTES = 8600, MAX_TEXTS = 80, MAX_ITEMS = 5, HOURS = 2;
  var COLORS = ['gold', 'blue', 'green', 'rose', 'violet'];
  var AGAIN = { ok: false, expired: true, error: '登入已逾時，請再登入一次管理員。' };

  function props() { return PropertiesService.getScriptProperties(); }
  function str(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max); }
  function bytes(s) { return encodeURIComponent(s).replace(/%../g, 'x').length; }
  function read(page) {
    var s = props().getProperty('HOME_' + page), d = null;
    try { d = s ? JSON.parse(s) : null; } catch (e) { d = null; }
    return d && typeof d === 'object' ? d : { rev: 0, texts: {}, items: null, old: [] };
  }
  function view(page, d) { return { ok: true, page: page, rev: d.rev, texts: d.texts || {}, items: d.items || null, base: d.base || '', undo: (d.old || []).length }; }

  function token(cfg, name, hash) {
    var exp = String(Date.now() + HOURS * 3600000);
    return 'HM:' + exp + ':' + encodeURIComponent(name) + ':' + sign_('HM|' + exp + '|' + name + '|' + hash, cfg);
  }
  /* 憑證有效而且那個姓名現在仍是管理者、密碼沒有被重設過 */
  function admin(t) {
    var c = ctx_(); if (!c || typeof t !== 'string') return false;
    var p = t.split(':');
    if (p.length !== 4 || p[0] !== 'HM' || !/^\d{10,16}$/.test(p[1]) || Number(p[1]) < Date.now()) return false;
    var name = ''; try { name = decodeURIComponent(p[2]); } catch (e) { return false; }
    if (c.cfg.admins.indexOf(name) < 0) return false;
    var a = readAccounts_(c.ss)['n:' + name];
    return !!(a && a.hash) && sign_('HM|' + p[1] + '|' + name + '|' + a.hash, c.cfg) === p[3];
  }

  function cleanItems(list) {
    if (Object.prototype.toString.call(list) !== '[object Array]') return null;
    var out = [];
    for (var i = 0; i < list.length && out.length < MAX_ITEMS; i++) {
      var x = list[i] || {}, o = {
        title: str(x.title, 12), sub: str(x.sub, 20), detail: str(x.detail, 40), deadline: str(x.deadline, 10),
        url: str(x.url, 300), action: str(x.action, 8), color: COLORS.indexOf(x.color) < 0 ? 'blue' : x.color
      };
      if (!o.title) return '每一項都要有名稱。';
      if (!/^https:\/\/[^\s"'<>]+$/.test(o.url)) return '「' + o.title + '」的網址要以 https:// 開頭。';
      if (o.deadline && !/^\d{4}-\d{2}-\d{2}$/.test(o.deadline)) return '「' + o.title + '」的截止日格式不正確。';
      out.push(o);
    }
    return out;
  }

  /** 改一次：change(d) 直接改 d，回傳錯誤文字或空字串。先把現在的內容放進「可以復原」的那一疊 */
  function write(page, change) {
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(15000)) return { ok: false, error: '系統忙碌，請稍候再按一次。' };
    try {
      var d = read(page), before = { texts: d.texts || {}, items: d.items || null, base: d.base || '' };
      var snap = JSON.parse(JSON.stringify(before));
      var bad = change(d); if (bad) return { ok: false, error: bad };
      d.old = [snap].concat(d.old || []).slice(0, KEEP); d.rev = (d.rev || 0) + 1;
      var s = JSON.stringify(d);
      while (bytes(s) > MAX_BYTES && d.old.length) { d.old.pop(); s = JSON.stringify(d); }
      if (bytes(s) > MAX_BYTES) return { ok: false, error: '這一頁改過的字太多，存不下了，請縮短一些。' };
      props().setProperty('HOME_' + page, s);
      return view(page, d);
    } finally { lock.releaseLock(); }
  }

  /* ---------- 查密碼 ---------- */
  var EXT_TAB = '老師分機', EXT_HEAD = ['教師', '分機號碼', '上次查詢'], EXT_FAILS = 'home|ext', EXT_MAX = 10;
  function extNo(v) { return half_(String(v == null ? '' : v)).replace(/[^0-9]/g, '').slice(0, 8); }
  function extRows(ss) {
    var sh = ss.getSheetByName(EXT_TAB), n = sh ? sh.getLastRow() : 0; if (n < 2) return [];
    return grid_(sh, 2, n, 3).map(function (r, i) { return { row: i + 2, name: clean_(r[0]), ext: extNo(cell_(r[1])) }; }).filter(function (r) { return r.name && r.ext; });
  }
  /* 系統發的密碼：同一位老師、同一個分機永遠算出同一組；分機改了就換一組 */
  function issued(name, ext, cfg) {
    for (var i = 0; i < 60; i++) {
      var b = Utilities.computeHmacSha256Signature('issue|' + name + '|' + ext + '|' + i, secret_(), Utilities.Charset.UTF_8), s = '';
      for (var k = 0; s.length < 6 && k < b.length; k++) { var x = b[k] & 255; if (x < 250) s += x % 10; }
      if (s.length === 6 && !pwProblem_(s, cfg)) return s;
    }
    return '';
  }
  function hwOpen() {
    if (typeof hwPost_ !== 'function') return false;
    var r = hwPost_({ fn: 'hw.login', args: [''] }); return !!(r && r.nopw);
  }
  function find(a) {
    if (a.item !== 'exam' && a.item !== 'homework') return { ok: false, error: '這一項沒有個人密碼。' };
    if (a.item === 'homework' && hwOpen()) return { ok: true, none: true };
    var ext = extNo(a.ext); if (!ext) return { ok: true, need: true };
    var c = ctx_(); if (!c) return NOT_READY;
    var cache = CacheService.getScriptCache(), paused = { ok: false, locked: true, error: '查詢錯誤的次數較多，先暫停 10 分鐘。' };
    if (Number(cache.get(EXT_FAILS) || 0) >= EXT_MAX) return paused;
    var rows = extRows(c.ss); if (!rows.length) return { ok: false, off: true, error: '分機號碼還在建立，暫時不能查。忘記密碼請洽教務組。' };
    var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return BUSY;
    try {
      var fails = Number(cache.get(EXT_FAILS) || 0); if (fails >= EXT_MAX) return paused;
      var roster = teacherNames_(c.papers), all = rows.filter(function (r) { return r.ext === ext && (roster.indexOf(r.name) >= 0 || c.cfg.admins.indexOf(r.name) >= 0); });
      if (!all.length) { cache.put(EXT_FAILS, String(fails + 1), FAIL_SECONDS); return { ok: false, error: '找不到這個分機號碼，請再看一次。' }; }
      var hits = all.filter(function (r) { return c.cfg.admins.indexOf(r.name) < 0; });
      if (!hits.length) return { ok: false, admin: true, error: '管理者的密碼不能在這裡查，請在試算表重設。' };
      var acct = readAccounts_(c.ss), state = function (r) {
        var h = acct['n:' + r.name]; if (!h || !h.hash) return 'none';
        return checkPw_(r.name, issued(r.name, ext, c.cfg), h.hash) ? 'issued' : 'own';
      };
      var pick = typeof a.name === 'string' ? clean_(a.name) : '';
      if (!pick) return { ok: true, names: hits.map(function (r) { return { name: r.name, state: state(r) }; }) };
      var me = hits.filter(function (r) { return r.name === pick; })[0]; if (!me) return { ok: false, error: '找不到這個分機號碼，請再看一次。' };
      var pw = issued(me.name, ext, c.cfg), was = state(me), old = acct['n:' + me.name]; if (!pw) return FAILED;
      if (was !== 'issued') saveAccount_(c.ss, me.name, old ? old.row : 0, packPw_(me.name, pw));
      cache.remove(nameKey_(me.name));
      c.ss.getSheetByName(EXT_TAB).getRange(me.row, 3).setValue(text_(nowStr_(new Date())));
      return { ok: true, name: me.name, password: pw, changed: was === 'own' };
    } finally { lock.releaseLock(); }
  }
  /* 建立「老師分機」分頁，或把名單上新增的老師補在最下面。不會改已經填好的分機 */
  function extSetup() {
    var c = ctx_(); if (!c) return '找不到試算表。';
    var sh = c.ss.getSheetByName(EXT_TAB);
    if (!sh) {
      sh = textSheet_(c.ss, EXT_TAB, EXT_HEAD); sh.setColumnWidth(1, 130); sh.setColumnWidth(2, 120); sh.setColumnWidth(3, 180);
      sh.getRange(1, 5).setValue(text_('老師在繳交主頁按「查密碼」，輸入自己的分機號碼就看得到試卷繳交的密碼。把每位老師的分機填在 B 欄；留白的老師查不到。管理者的分機不用填。'));
    }
    var n = sh.getLastRow(), has = n < 2 ? [] : grid_(sh, 2, n, 1).map(function (r) { return clean_(r[0]); });
    var add = teacherNames_(c.papers).filter(function (x) { return has.indexOf(x) < 0; });
    add.forEach(function (x) { sh.appendRow([x, '', ''].map(text_)); });
    return '「' + EXT_TAB + '」分頁：' + (has.length + add.length) + ' 位老師（這次加入 ' + add.length + ' 位），已填分機 ' + extRows(c.ss).length + ' 位。';
  }

  var API = {
    pw: find,
    get: function (a) { return view(a.page, read(a.page)); },
    login: function (a) {
      var c = ctx_(); if (!c) return NOT_READY;
      var hit = adminMatch_(c, personalPw_(a.password)); if (!hit.ok) return hit;
      return { ok: true, token: token(c.cfg, hit.name, hit.hash) };
    },
    /* from＝網頁原本的字；to＝改成什麼（留白或和原本一樣＝恢復原本的字） */
    text: function (a) {
      var from = str(a.from, 400), to = str(a.to, 400);
      if (!from) return { ok: false, error: '沒有選到要改的字。' };
      return write(a.page, function (d) {
        d.texts = d.texts || {};
        if (!to || to === from) { delete d.texts['t:' + from]; return ''; }
        if (!d.texts['t:' + from] && Object.keys(d.texts).length >= MAX_TEXTS) return '這一頁最多改 ' + MAX_TEXTS + ' 處。';
        d.texts['t:' + from] = to; return '';
      });
    },
    items: function (a) {
      if (a.page !== 'home') return { ok: false, error: '不支援的操作。' };
      return write('home', function (d) {
        var list = cleanItems(a.items); if (typeof list === 'string') return list;
        if (!list || !list.length) return '至少要留一項。';
        d.items = list; d.base = str(a.base, 40); return '';
      });
    },
    undo: function (a) {
      var lock = LockService.getScriptLock(); if (!lock.tryLock(15000)) return { ok: false, error: '系統忙碌，請稍候再按一次。' };
      try {
        var d = read(a.page); if (!(d.old || []).length) return { ok: false, error: '沒有可以復原的修改了。' };
        var o = d.old.shift(); d.texts = o.texts; d.items = o.items; d.base = o.base; d.rev += 1;
        props().setProperty('HOME_' + a.page, JSON.stringify(d)); return view(a.page, d);
      } finally { lock.releaseLock(); }
    }
  };
  return {
    extSetup: extSetup,
    post: function (body) {
      var fn = String(body.fn).slice(5), a = body.args && body.args[0];
      if (!Object.prototype.hasOwnProperty.call(API, fn) || !a || typeof a !== 'object') return { ok: false, error: '不支援的操作。' };
      if (fn !== 'login' && PAGES.indexOf(a.page) < 0) return { ok: false, error: '不支援的網頁。' };
      if (fn !== 'login' && fn !== 'get' && fn !== 'pw' && !admin(a.token)) return AGAIN;
      return API[fn](a);
    }
  };
})();
function homePost_(body) { return HOME.post(body); }
/** 在編輯器執行一次：建立「老師分機」分頁（名單有新老師時再執行一次） */
function homeExtSetup() { var m = HOME.extSetup(); Logger.log(m); return m; }
