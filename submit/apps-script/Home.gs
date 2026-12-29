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

  var API = {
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
    post: function (body) {
      var fn = String(body.fn).slice(5), a = body.args && body.args[0];
      if (!Object.prototype.hasOwnProperty.call(API, fn) || !a || typeof a !== 'object') return { ok: false, error: '不支援的操作。' };
      if (fn !== 'login' && PAGES.indexOf(a.page) < 0) return { ok: false, error: '不支援的網頁。' };
      if (fn !== 'login' && fn !== 'get' && !admin(a.token)) return AGAIN;
      return API[fn](a);
    }
  };
})();
function homePost_(body) { return HOME.post(body); }
