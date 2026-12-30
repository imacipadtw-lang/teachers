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
 * ・改字不需要新的授權；查密碼要多一項「以您的身分傳送電子郵件」：在編輯器執行一次 homeMailSetup，按授權（方框要打勾）。
 *
 * 查密碼（home.pw；115.12.30 管理者：「不要公開讓其他人能查到其他老師的密碼，應該是請他們輸入 EMAIL，然後寄到 EMAIL」）：
 * ・老師輸入自己的電子信箱，密碼寄到那個信箱；網頁上不會出現密碼，也不會說這個信箱是哪一位老師的。
 * ・只寄到「老師信箱」分頁登記過的信箱。第一次用的老師選自己的姓名送出申請，管理者在主頁「管理員 → 老師信箱」確認後才算登記，確認時密碼會直接寄出。
 *   （如果填什麼信箱就寄什麼信箱，別人填自己的信箱一樣拿得到，所以一定要先確認。）
 * ・試卷繳交只存密碼的驗證碼，誰都看不到老師自己設的那一組。寄出去的是「系統發的 6 位數密碼」：用姓名、信箱和金鑰算出來，不留存。
 *   老師原本自己設過的話，兩組都能用；第一次用信裡的那一組登入以後，才換成這一組（homeIssued_，由試卷、作業的登入程式呼叫）。所以別人亂按不會害老師原本的密碼失效。信裡那一組 7 天內要用。
 * ・管理者的密碼不能這樣查（那一組可以改全部網頁）；要用試算表選單「試卷繳交 → 重設老師的個人密碼」。
 * ・同一個信箱一分鐘內只寄一次、6 小時最多 5 次；全部加起來 6 小時最多 60 封；申請登記 6 小時最多 30 次。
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

  /* ---------- 查密碼：寄到登記過的電子信箱 ---------- */
  var MAIL_TAB = '老師信箱', MAIL_HEAD = ['教師', '電子信箱', '上次寄出', '等候確認的信箱'], MAIL_DAYS = 7, SIX_HOURS = 21600;
  var EXAM_URL = 'https://imacipadtw-lang.github.io/teachers/exam-papers/', HOME_URL = 'https://imacipadtw-lang.github.io/teachers/submit/';
  function mailOf(v) { return half_(String(v == null ? '' : v)).replace(/[\s\u0000-\u001f\u007f\u200b-\u200d\ufeff]/g, '').toLowerCase().slice(0, 100); }
  function mailBad(m) { return !/^[a-z0-9._%+\-]+@[a-z0-9\-]+(\.[a-z0-9\-]+)*\.[a-z]{2,}$/.test(m) || /\.\./.test(m); }
  function mailRows(ss) {
    var sh = ss.getSheetByName(MAIL_TAB), n = sh ? sh.getLastRow() : 0, seen = {}; if (n < 2) return [];
    return grid_(sh, 2, n, 4).map(function (r, i) { return { row: i + 2, name: clean_(r[0]), mail: mailOf(cell_(r[1])), sent: cell_(r[2]), ask: mailOf(cell_(r[3])) }; })
      .filter(function (r) { if (!r.name || seen['n:' + r.name]) return false; seen['n:' + r.name] = 1; if (r.mail && mailBad(r.mail)) r.mail = ''; if (r.ask && mailBad(r.ask)) r.ask = ''; return true; });
  }
  function mailCell(ss, row, col, v) { ss.getSheetByName(MAIL_TAB).getRange(row, col).setValue(text_(v)); }
  function sentMap() { var o = null; try { o = JSON.parse(props().getProperty('PWSENT') || '{}'); } catch (e) { o = null; } return o && typeof o === 'object' ? o : {}; }
  /* 6 小時內的次數；滿了回 false */
  function count(key, max) { var cache = CacheService.getScriptCache(), k = ('hm|' + key).slice(0, 200), n = Number(cache.get(k) || 0); if (n >= max) return false; cache.put(k, String(n + 1), SIX_HOURS); return true; }
  /* 系統發的密碼：同一位老師、同一個信箱永遠算出同一組；換信箱就換一組 */
  function issued(name, mail, cfg) {
    for (var i = 0; i < 60; i++) {
      var b = Utilities.computeHmacSha256Signature('issue|' + name + '|' + mail + '|' + i, secret_(), Utilities.Charset.UTF_8), s = '';
      for (var k = 0; s.length < 6 && k < b.length; k++) { var x = b[k] & 255; if (x < 250) s += x % 10; }
      if (s.length === 6 && !pwProblem_(s, cfg)) return s;
    }
    return '';
  }
  /** 把密碼寄給一位老師（r＝mailRows 的一列）。呼叫前要先排好隊（LockService） */
  function mailPw(c, r) {
    var pw = issued(r.name, r.mail, c.cfg), acct = readAccounts_(c.ss)['n:' + r.name], own = !!(acct && acct.hash) && !checkPw_(r.name, pw, acct.hash); if (!pw) return FAILED;
    if (MailApp.getRemainingDailyQuota() < 1) return { ok: false, error: '今天能寄的信已經寄完了，請明天再試，或洽教務組。' };
    MailApp.sendEmail({ to: r.mail, name: '土城國小教務組', subject: '【土城國小教務組】您的試卷繳交密碼', body: [
      r.name + '老師，您好：', '', '您的「試卷繳交」密碼是：' + pw, '', '繳交網頁：' + EXAM_URL, '點您的姓名，再輸入這組密碼就可以進入。', '',
      own ? '您原本自己設定的密碼還可以用。用上面這一組登入以後，就改用這一組。這一組請在 ' + MAIL_DAYS + ' 天內使用，過期再查一次就好。' : '之後每次登入都用這一組。', '',
      '如果不是您本人查詢的，這封信可以不用理會。', '', '土城國小教務組'].join('\n') });
    if (!acct || !acct.hash) saveAccount_(c.ss, r.name, acct ? acct.row : 0, packPw_(r.name, pw));      // 還沒有密碼：直接設成這一組
    var m = sentMap(); m[r.name] = Date.now(); props().setProperty('PWSENT', JSON.stringify(m));
    CacheService.getScriptCache().remove(nameKey_(r.name)); mailCell(c.ss, r.row, 3, nowStr_(new Date()));
    return { ok: true, sent: true };
  }
  /** 登入時輸入的是不是信裡的那一組（7 天內）。是的話回傳新的驗證碼，由登入程式存起來 */
  function issuedOk(name, pw) {
    var c = ctx_(); if (!c || !/^\d{6}$/.test(String(pw)) || c.cfg.admins.indexOf(name) >= 0) return '';
    var at = Number(sentMap()[name] || 0); if (!at || Date.now() - at > MAIL_DAYS * 86400000) return '';
    var r = mailRows(c.ss).filter(function (x) { return x.name === name; })[0];
    return r && r.mail && issued(name, r.mail, c.cfg) === String(pw) ? packPw_(name, String(pw)) : '';
  }
  function hwOpen() {
    if (typeof hwPost_ !== 'function') return false;
    var r = hwPost_({ fn: 'hw.login', args: [''] }); return !!(r && r.nopw);
  }
  /* 還沒登記信箱的老師（不含管理者） */
  function open(c, rows) { var has = {}; rows.forEach(function (r) { if (r.mail) has['n:' + r.name] = 1; }); return teacherNames_(c.papers).filter(function (n) { return c.cfg.admins.indexOf(n) < 0 && !has['n:' + n]; }); }
  function find(a) {
    if (a.item !== 'exam' && a.item !== 'homework') return { ok: false, error: '這一項沒有個人密碼。' };
    if (a.item === 'homework' && hwOpen()) return { ok: true, none: true };
    var mail = mailOf(a.email); if (!mail) return { ok: true, need: true };
    if (mailBad(mail)) return { ok: false, error: '信箱看起來不完整，請再看一次。' };
    var c = ctx_(); if (!c) return NOT_READY;
    if (!c.ss.getSheetByName(MAIL_TAB)) return { ok: false, off: true, error: '查密碼還在設定中，忘記密碼請洽教務組。' };
    var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return BUSY;
    try {
      var rows = mailRows(c.ss), r = rows.filter(function (x) { return x.mail === mail; })[0], roster = teacherNames_(c.papers);
      if (r && c.cfg.admins.indexOf(r.name) >= 0) return { ok: false, admin: true, error: '管理者的密碼不能在這裡查，請在試算表重設。' };
      if (!r || roster.indexOf(r.name) < 0) {
        if (rows.some(function (x) { return x.ask === mail; })) return { ok: false, waiting: true, error: '這個信箱已經送給教務組確認了。確認以後，密碼會直接寄到這個信箱。' };
        return { ok: false, unknown: true, error: '這個信箱還沒有登記。', names: open(c, rows) };
      }
      var cache = CacheService.getScriptCache(), k = 'hm|1m|' + mail;
      if (cache.get(k)) return { ok: true, sent: true, again: true };
      if (!count('to|' + mail, 5)) return { ok: false, error: '這個信箱已經寄過好幾次了，請先找一下信箱和垃圾郵件，或洽教務組。' };
      if (!count('all', 60)) return { ok: false, error: '現在查詢的人比較多，請晚一點再試，或洽教務組。' };
      cache.put(k, '1', 60);
      var res; try { res = mailPw(c, r); } catch (e) { cache.remove(k); throw e; }
      if (!res.ok) cache.remove(k);
      return res;
    } finally { lock.releaseLock(); }
  }
  /** 第一次用：送出「姓名＋信箱」，等管理者確認。同一位老師再送一次，以後面那一次為準 */
  function ask(a) {
    var mail = mailOf(a.email), name = typeof a.name === 'string' ? clean_(a.name) : ''; if (!mail || mailBad(mail)) return { ok: false, error: '信箱看起來不完整，請再看一次。' };
    var c = ctx_(); if (!c || !c.ss.getSheetByName(MAIL_TAB)) return NOT_READY;
    var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return BUSY;
    try {
      var rows = mailRows(c.ss); if (open(c, rows).indexOf(name) < 0) return { ok: false, error: '請選您的姓名。要換信箱請洽教務組。' };
      if (rows.some(function (x) { return x.mail === mail; })) return { ok: false, error: '這個信箱已經登記過了，請直接查詢。' };
      if (!count('ask', 30)) return { ok: false, error: '現在申請的人比較多，請晚一點再試，或洽教務組。' };
      var r = rows.filter(function (x) { return x.name === name; })[0];
      if (r) mailCell(c.ss, r.row, 4, mail); else c.ss.getSheetByName(MAIL_TAB).appendRow([name, '', '', mail].map(text_));
      notify_('exam', name, '申請登記查密碼的信箱，請到繳交主頁按「管理員」→「老師信箱」確認');
      try {
        rows.filter(function (x) { return x.mail && c.cfg.admins.indexOf(x.name) >= 0; }).slice(0, 2).forEach(function (x) {
          MailApp.sendEmail({ to: x.mail, name: '繳交主頁', subject: '【繳交主頁】' + name + '老師申請登記查密碼的信箱', body: [
            name + '老師要用這個信箱收密碼：', mail, '', '確認是本人的信箱以後，請打開下面的網頁，用管理者密碼登入，按「儲存」就會把密碼寄給他：', HOME_URL + '#mail', '', '如果不是，把那一格清掉再儲存。'].join('\n') });
        });
      } catch (e) { try { console.error('[查密碼] ' + (e && e.stack || e)); } catch (e2) { } }
      return { ok: true, waiting: true };
    } finally { lock.releaseLock(); }
  }
  function mails() {
    var c = ctx_(); if (!c) return NOT_READY; if (!c.ss.getSheetByName(MAIL_TAB)) return { ok: false, error: '請先在 Apps Script 執行一次 homeMailSetup。' };
    var by = {}; mailRows(c.ss).forEach(function (r) { by['n:' + r.name] = r; });
    return { ok: true, list: teacherNames_(c.papers).map(function (n) { var r = by['n:' + n] || {}; return { name: n, mail: r.mail || '', ask: r.mail ? '' : r.ask || '', sent: r.sent || '', admin: c.cfg.admins.indexOf(n) >= 0 }; }) };
  }
  /** 管理者儲存老師的信箱。list＝[{ name, mail }]；申請中的信箱存進來＝確認，密碼直接寄出；清掉＝不登記 */
  function mailset(a) {
    var c = ctx_(); if (!c || !c.ss.getSheetByName(MAIL_TAB)) return NOT_READY; if (Object.prototype.toString.call(a.list) !== '[object Array]') return { ok: false, error: '不支援的操作。' };
    var roster = teacherNames_(c.papers), want = {}, used = {}, bad = '';
    a.list.slice(0, 200).forEach(function (x) {
      var n = clean_(x && x.name), m = mailOf(x && x.mail); if (bad || roster.indexOf(n) < 0) return;
      if (m && mailBad(m)) bad = n + '老師的信箱看起來不完整，請再看一次。'; else if (m && used['m:' + m]) bad = n + '老師和' + used['m:' + m] + '老師的信箱一樣，請再看一次。';
      if (m) used['m:' + m] = n; want['n:' + n] = m;
    });
    if (bad) return { ok: false, error: bad };
    var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return BUSY;
    try {
      var by = {}, sh = c.ss.getSheetByName(MAIL_TAB), done = [], fail = []; mailRows(c.ss).forEach(function (r) { by['n:' + r.name] = r; });
      roster.forEach(function (n) {
        var k = 'n:' + n, m = want[k], r = by[k]; if (m === undefined) return;
        if (!r) { if (!m) return; sh.appendRow([n, m, '', ''].map(text_)); return; }
        var yes = m && !r.mail && r.ask === m; if (r.mail !== m) mailCell(c.ss, r.row, 2, m); if (r.ask) mailCell(c.ss, r.row, 4, '');
        if (!yes || c.cfg.admins.indexOf(n) >= 0) return;
        var res; try { res = mailPw(c, { row: r.row, name: n, mail: m }); } catch (e) { try { console.error('[查密碼] ' + (e && e.stack || e)); } catch (e2) { } res = FAILED; }
        (res.ok ? done : fail).push(n);
      });
      return { ok: true, mailed: done, failed: fail };
    } finally { lock.releaseLock(); }
  }
  /* 建立「老師信箱」分頁，或把名單上新增的老師補在最下面。不會改已經填好的信箱 */
  function mailSetup() {
    var c = ctx_(); if (!c) return '找不到試算表。';
    var sh = c.ss.getSheetByName(MAIL_TAB);
    if (!sh) {
      sh = textSheet_(c.ss, MAIL_TAB, MAIL_HEAD); sh.setColumnWidth(1, 130); sh.setColumnWidth(2, 280); sh.setColumnWidth(3, 180); sh.setColumnWidth(4, 280);
      sh.getRange(1, 6).setValue(text_('老師在繳交主頁按「查密碼」，輸入自己的電子信箱，密碼會寄到那個信箱。只寄到 B 欄登記過的信箱。老師自己申請的先放在 D 欄，在主頁「管理員 → 老師信箱」確認後才會搬到 B 欄。'));
    }
    var n = sh.getLastRow(), has = n < 2 ? [] : grid_(sh, 2, n, 1).map(function (r) { return clean_(r[0]); });
    var add = teacherNames_(c.papers).filter(function (x) { return has.indexOf(x) < 0; }); add.forEach(function (x) { sh.appendRow([x, '', '', ''].map(text_)); });
    return '「' + MAIL_TAB + '」分頁：' + (has.length + add.length) + ' 位老師（這次加入 ' + add.length + ' 位），已登記信箱 ' + mailRows(c.ss).filter(function (r) { return r.mail; }).length + ' 位。今天還能寄 ' + MailApp.getRemainingDailyQuota() + ' 封信。';
  }

  var API = {
    pw: find, pwask: ask, mails: mails, mailset: mailset,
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
    mailSetup: mailSetup, issuedOk: issuedOk,
    post: function (body) {
      var fn = String(body.fn).slice(5), a = body.args && body.args[0];
      if (!Object.prototype.hasOwnProperty.call(API, fn) || !a || typeof a !== 'object') return { ok: false, error: '不支援的操作。' };
      if (fn !== 'login' && PAGES.indexOf(a.page) < 0) return { ok: false, error: '不支援的網頁。' };
      if (['login', 'get', 'pw', 'pwask'].indexOf(fn) < 0 && !admin(a.token)) return AGAIN;
      return API[fn](a);
    }
  };
})();
function homePost_(body) { return HOME.post(body); }
/** 試卷、作業的登入程式呼叫：輸入的是信裡寄的那一組就回傳新的驗證碼，不是就回空字串 */
function homeIssued_(name, pw) { try { return HOME.issuedOk(name, pw); } catch (e) { try { console.error('[查密碼] ' + (e && e.stack || e)); } catch (e2) { } return ''; } }
/** 在編輯器執行一次：第一次會跳出 Google 授權（傳送電子郵件，方框要打勾）；同時建立「老師信箱」分頁。名單有新老師時再執行一次 */
function homeMailSetup() { var m = HOME.mailSetup(); Logger.log(m); return m; }
