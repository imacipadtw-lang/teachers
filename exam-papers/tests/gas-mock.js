/*
 * 測試用：模擬 Google Apps Script 的服務（試算表、雲端硬碟、指令碼屬性、快取、鎖定…），
 * 讓 apps-script/Code.gs 可以在 Node 或瀏覽器裡原封不動地執行。不會連到 Google，也不含任何真實資料。
 *
 * 試算表的部分故意「不友善」：寫進去的字串會像在畫面上打字一樣被解讀——
 *   「=…」變公式、「123」變數字、「2027-01-05」「4 / 4」變日期，開頭的 ' 則把內容固定成文字。
 * 凡是被自動轉換的寫入都記在 parseLog，測試據此確認後端沒有任何一格被轉掉。
 *
 * 用法：var env = makeGasEnv({ bound: true }); 把 env.globals 的每個成員放進執行 Code.gs 的環境。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.makeGasEnv = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- SHA-256 / HMAC（純 JavaScript；Node 測試會和內建 crypto 互相核對） ---------- */
  var K = [], H0 = [];
  (function () {
    var n = 2, count = 0;
    function frac(x) { return Math.floor((x - Math.floor(x)) * 4294967296) >>> 0; }
    while (count < 64) {
      var prime = true;
      for (var d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
      if (prime) { if (count < 8) H0.push(frac(Math.pow(n, 1 / 2))); K.push(frac(Math.pow(n, 1 / 3))); count++; }
      n++;
    }
  })();
  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
  function sha256(bytes) {
    var H = H0.slice(), msg = bytes.slice(), bits = bytes.length * 8;
    msg.push(0x80);
    while (msg.length % 64 !== 56) msg.push(0);
    var hi = Math.floor(bits / 4294967296), lo = bits >>> 0;
    msg.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255, (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    var w = new Array(64);
    for (var i = 0; i < msg.length; i += 64) {
      var t;
      for (t = 0; t < 16; t++) w[t] = (msg[i + 4 * t] << 24) | (msg[i + 4 * t + 1] << 16) | (msg[i + 4 * t + 2] << 8) | msg[i + 4 * t + 3];
      for (t = 16; t < 64; t++) {
        var s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        var s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[t] + w[t]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var mj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + mj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = [];
    for (var j = 0; j < 8; j++) out.push((H[j] >>> 24) & 255, (H[j] >>> 16) & 255, (H[j] >>> 8) & 255, H[j] & 255);
    return out;
  }
  function utf8(s) {
    var u = new TextEncoder().encode(String(s)), out = new Array(u.length);
    for (var i = 0; i < u.length; i++) out[i] = u[i];
    return out;
  }
  function hmacSha256(msgBytes, keyBytes) {
    if (keyBytes.length > 64) keyBytes = sha256(keyBytes);
    var ik = [], ok = [];
    for (var i = 0; i < 64; i++) { var k = keyBytes[i] || 0; ik.push(k ^ 0x36); ok.push(k ^ 0x5c); }
    return sha256(ok.concat(sha256(ik.concat(msgBytes))));
  }
  function signed(bytes) { return bytes.map(function (b) { return b > 127 ? b - 256 : b; }); }
  function unsigned(bytes) { var out = new Array(bytes.length); for (var i = 0; i < bytes.length; i++) out[i] = bytes[i] & 255; return out; }

  /* ---------- Base64 ---------- */
  function b64decode(str) {
    str = String(str);
    if (str.length % 4 !== 0 || !/^[A-Za-z0-9+\/]*={0,2}$/.test(str)) throw new Error('Could not decode string.');
    var bin = atob(str), out = new Array(bin.length);
    for (var i = 0; i < bin.length; i++) { var b = bin.charCodeAt(i); out[i] = b > 127 ? b - 256 : b; }
    return out;
  }
  function b64encodeWebSafe(bytes) {
    var u = unsigned(bytes), s = '';
    for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_');
  }

  /* ---------- Utilities.formatDate ---------- */
  function formatDate(date, tz, fmt) {
    if (Object.prototype.toString.call(date) !== '[object Date]' || isNaN(date.getTime())) throw new Error('formatDate: 不是日期');
    var parts = {};
    new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(date).forEach(function (p) { parts[p.type] = p.value; });
    var map = { yyyy: parts.year, MM: parts.month, dd: parts.day, HH: parts.hour === '24' ? '00' : parts.hour, mm: parts.minute, ss: parts.second,
      M: String(+parts.month), d: String(+parts.day), H: String(+parts.hour % 24) };
    return String(fmt).replace(/yyyy|MM|dd|HH|mm|ss|M|d|H|[A-Za-z]+/g, function (t) {
      if (!Object.prototype.hasOwnProperty.call(map, t)) throw new Error('formatDate: 模擬環境不支援的格式 ' + t);
      return map[t];
    });
  }

  function isDate(v) { return Object.prototype.toString.call(v) === '[object Date]'; }

  /* ================================================================== */
  function makeGasEnv(opt) {
    opt = opt || {};
    var env = {
      opt: opt, props: {}, cache: {}, skew: 0, parseLog: [], toasts: [], menus: [], alerts: [], dialogs: [], logs: [], prompts: [],
      lockBusy: false, alertAnswer: 'YES', promptAnswer: null, fetches: [], fetchCode: 200, fetchDown: false, mails: [], mailQuota: 100, mailDown: false, triggers: [], drive: { folders: {}, files: [], seq: 0, limit: 16106127360, used: 5368709120, full: false }, books: {}, active: null, created: []
    };
    var now = function () { return Date.now() + env.skew; };
    env.advance = function (ms) { env.skew += ms; };

    /* ---------- 試算表 ---------- */
    function parseNumber(s) {
      if (!/^\s*[-+]?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?%?\s*$/.test(s)) return null;
      var n = parseFloat(s.replace(/[,\s%]/g, ''));
      return /%\s*$/.test(s) ? n / 100 : n;
    }
    function parseDate(s) {
      var m;
      if ((m = s.match(/^\s*(\d{4})\s*[-\/]\s*(\d{1,2})\s*[-\/]\s*(\d{1,2})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?\s*$/))) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
      if ((m = s.match(/^\s*(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{2,4}))?\s*$/))) return new Date(m[3] ? +m[3] : new Date().getFullYear(), +m[1] - 1, +m[2]);
      if ((m = s.match(/^\s*(\d{1,2})\s*-\s*(\d{1,2})\s*$/)) && +m[1] <= 12 && +m[2] <= 31) return new Date(new Date().getFullYear(), +m[1] - 1, +m[2]);
      return null;
    }
    function evalFormula(f) {
      var m = f.match(/^=HYPERLINK\("((?:[^"]|"")*)"\s*,\s*"((?:[^"]|"")*)"\)$/);
      return m ? m[2].replace(/""/g, '"') : '#ERROR!';
    }

    function Sheet(book, name) {
      this.book = book; this.name = name; this.cells = {}; this.fmt = [];
      this.maxRows = (opt.maxRowsFor && opt.maxRowsFor[name]) || 1000; this.maxCols = 26; this.frozen = 0; this.widths = {};
    }
    Sheet.prototype._cell = function (r, c, make) {
      var k = r + ',' + c, x = this.cells[k];
      if (!x && make) x = this.cells[k] = { v: '', f: null };
      return x;
    };
    Sheet.prototype._fmtAt = function (r, c) {
      for (var i = this.fmt.length - 1; i >= 0; i--) { var q = this.fmt[i]; if (r >= q.r1 && r <= q.r2 && c >= q.c1 && c <= q.c2) return q.f; }
      return null;
    };
    /* 後端寫入：像在畫面上打字一樣解讀 */
    Sheet.prototype._enter = function (r, c, input) {
      var cell = this._cell(r, c, true);
      cell.f = null;
      if (input === null || input === undefined || input === '') { cell.v = ''; return; }
      if (typeof input === 'number' || typeof input === 'boolean') { cell.v = input; return; }
      if (isDate(input)) { cell.v = new Date(input.getTime()); return; }
      var s = String(input);
      if (s.charAt(0) === "'") { cell.v = opt.keepApostrophe ? s : s.slice(1); return; }
      if (this._fmtAt(r, c) === '@') { cell.v = s; return; }
      var where = { sheet: this.name, r: r, c: c, input: s };
      if (s.charAt(0) === '=') { cell.f = s; cell.v = evalFormula(s); where.kind = 'formula'; env.parseLog.push(where); return; }
      var n = parseNumber(s);
      if (n !== null) { cell.v = n; where.kind = 'number'; env.parseLog.push(where); return; }
      var d = parseDate(s);
      if (d) { cell.v = d; where.kind = 'date'; env.parseLog.push(where); return; }
      cell.v = s;
    };
    Sheet.prototype._display = function (r, c) {
      var x = this._cell(r, c);
      if (!x) return '';
      if (isDate(x.v)) return (x.v.getMonth() + 1) + '/' + x.v.getDate() + '/' + x.v.getFullYear() + ' ' + x.v.getHours() + ':' + ('0' + x.v.getMinutes()).slice(-2) + ':' + ('0' + x.v.getSeconds()).slice(-2);
      return String(x.v);
    };
    Sheet.prototype._extent = function () {
      var R = 0, C = 0, k;
      for (k in this.cells) {
        var x = this.cells[k];
        if (x.v === '' && !x.f) continue;
        var p = k.split(','); if (+p[0] > R) R = +p[0]; if (+p[1] > C) C = +p[1];
      }
      return { r: R, c: C };
    };
    Sheet.prototype.getName = function () { return this.name; };
    Sheet.prototype.setName = function (n) {
      n = String(n);
      if (this.book.sheets.some(function (s) { return s.name === n; })) throw new Error('已有名稱為「' + n + '」的工作表');
      this.name = n; return this;
    };
    Sheet.prototype.getLastRow = function () { return this._extent().r; };
    Sheet.prototype.getLastColumn = function () { return this._extent().c; };
    Sheet.prototype.getMaxRows = function () { return this.maxRows; };
    Sheet.prototype.getMaxColumns = function () { return this.maxCols; };
    Sheet.prototype.insertColumnsAfter = function (after, n) { if (after !== this.maxCols) throw new Error('模擬環境只支援加在最後一欄後面'); this.maxCols += n; return this; };
    Sheet.prototype.insertRowsAfter = function (after, n) { if (after !== this.maxRows) throw new Error('模擬環境只支援加在最後一列後面'); this.maxRows += n; return this; };
    Sheet.prototype.setFrozenRows = function (n) { this.frozen = n; };
    Sheet.prototype.setColumnWidth = function (c, w) { this.widths[c] = w; return this; };
    Sheet.prototype.setColumnWidths = function (c, n, w) { for (var i = 0; i < n; i++) this.widths[c + i] = w; return this; };
    Sheet.prototype.clearContents = function () { this.cells = {}; return this; };
    Sheet.prototype.appendRow = function (arr) {
      if (Object.prototype.toString.call(arr) !== '[object Array]') throw new Error('appendRow 需要陣列');
      var r = this.getLastRow() + 1;
      if (r > this.maxRows) this.maxRows = r;           // 新增的列沒有任何格式
      if (arr.length > this.maxCols) this.maxCols = arr.length;
      for (var i = 0; i < arr.length; i++) this._enter(r, i + 1, arr[i]);
      return this;
    };
    Sheet.prototype.getRange = function (r, c, nr, nc) {
      if (typeof r === 'string') throw new Error('模擬環境只支援 getRange(列, 欄, 列數, 欄數)');
      nr = nr === undefined ? 1 : nr; nc = nc === undefined ? 1 : nc;
      if (!(r >= 1) || !(c >= 1)) throw new Error('範圍的起始列或欄太小');
      if (!(nr >= 1) || !(nc >= 1)) throw new Error('範圍的列數與欄數至少要 1');
      if (r + nr - 1 > this.maxRows || c + nc - 1 > this.maxCols) throw new Error('範圍超出工作表的格線（' + this.name + '）');
      return new Range(this, r, c, nr, nc);
    };

    function Range(sh, r, c, nr, nc) { this.sh = sh; this.r = r; this.c = c; this.nr = nr; this.nc = nc; }
    Range.prototype._map = function (fn) {
      var out = [];
      for (var i = 0; i < this.nr; i++) { var row = []; for (var j = 0; j < this.nc; j++) row.push(fn.call(this, this.r + i, this.c + j)); out.push(row); }
      return out;
    };
    Range.prototype.getValues = function () {
      return this._map(function (r, c) { var x = this.sh._cell(r, c); return !x ? '' : isDate(x.v) ? new Date(x.v.getTime()) : x.v; });
    };
    Range.prototype.getDisplayValues = function () { return this._map(function (r, c) { return this.sh._display(r, c); }); };
    Range.prototype.getFormulas = function () { return this._map(function (r, c) { var x = this.sh._cell(r, c); return x && x.f ? x.f : ''; }); };
    Range.prototype.getValue = function () { return this.getValues()[0][0]; };
    Range.prototype.setValues = function (v) {
      if (Object.prototype.toString.call(v) !== '[object Array]' || v.length !== this.nr) throw new Error('資料的列數（' + (v && v.length) + '）和範圍的列數（' + this.nr + '）不一致');
      for (var i = 0; i < this.nr; i++) {
        if (!v[i] || v[i].length !== this.nc) throw new Error('資料的欄數（' + (v[i] && v[i].length) + '）和範圍的欄數（' + this.nc + '）不一致');
        for (var j = 0; j < this.nc; j++) this.sh._enter(this.r + i, this.c + j, v[i][j]);
      }
      return this;
    };
    Range.prototype.setValue = function (x) {
      for (var i = 0; i < this.nr; i++) for (var j = 0; j < this.nc; j++) this.sh._enter(this.r + i, this.c + j, x);
      return this;
    };
    Range.prototype.setNumberFormat = function (f) { this.sh.fmt.push({ r1: this.r, c1: this.c, r2: this.r + this.nr - 1, c2: this.c + this.nc - 1, f: f }); return this; };
    Range.prototype.setFontWeight = function () { return this; };

    function Book(id, name) { this.id = id; this.name = name; this.sheets = []; this.tz = opt.sheetTz || 'America/Los_Angeles'; }
    Book.prototype.getId = function () { return this.id; };
    Book.prototype.getName = function () { return this.name; };
    Book.prototype.getUrl = function () { return 'https://docs.google.com/spreadsheets/d/' + this.id + '/edit'; };
    Book.prototype.getSheets = function () { return this.sheets.slice(); };
    Book.prototype.getSheetByName = function (n) { for (var i = 0; i < this.sheets.length; i++) if (this.sheets[i].name === n) return this.sheets[i]; return null; };
    Book.prototype.insertSheet = function (n) {
      n = String(n);
      if (this.getSheetByName(n)) throw new Error('已有名稱為「' + n + '」的工作表');
      var s = new Sheet(this, n); this.sheets.push(s); return s;
    };
    Book.prototype.deleteSheet = function (s) {
      if (this.sheets.length <= 1) throw new Error('不能刪除唯一的工作表');
      var i = this.sheets.indexOf(s); if (i < 0) throw new Error('找不到工作表'); this.sheets.splice(i, 1);
    };
    Book.prototype.getSpreadsheetTimeZone = function () { return this.tz; };
    Book.prototype.setSpreadsheetTimeZone = function (tz) { this.tz = tz; };
    Book.prototype.toast = function (msg, title) { env.toasts.push({ msg: String(msg), title: title }); };

    function newBook(name) {
      var id = 'BOOK' + (Object.keys(env.books).length + 1);
      var b = new Book(id, name); b.sheets.push(new Sheet(b, '工作表1')); env.books[id] = b;
      return b;
    }
    if (opt.bound !== false) env.active = newBook('（測試用試算表）');

    /* 模擬「教務組自己在試算表裡打字」：直接放值，不經過自動解讀也不記錄 */
    env.type = function (book, sheetName, rows, startRow, startCol) {
      var sh = book.getSheetByName(sheetName) || book.insertSheet(sheetName);
      rows.forEach(function (row, i) {
        row.forEach(function (v, j) {
          var cell = sh._cell((startRow || 1) + i, (startCol || 1) + j, true);
          cell.f = null; cell.v = v === null || v === undefined ? '' : v;
        });
      });
      return sh;
    };
    env.dump = function (book, sheetName) {
      var sh = book.getSheetByName(sheetName);
      if (!sh) return null;
      var e = sh._extent(), out = [];
      for (var r = 1; r <= e.r; r++) {
        var row = [];
        for (var c = 1; c <= e.c; c++) { var x = sh._cell(r, c); row.push(!x ? '' : x.f ? { f: x.f, v: x.v } : isDate(x.v) ? { date: x.v.toISOString() } : x.v); }
        out.push(row);
      }
      return out;
    };

    /* ---------- 雲端硬碟 ---------- */
    function Folder(name, parent) {
      this.id = 'FOLDER' + (++env.drive.seq); this.name = String(name); this.parent = parent || null; this.trashed = false; this.children = []; this.files = [];
      env.drive.folders[this.id] = this;
    }
    Folder.prototype.getId = function () { return this.id; };
    Folder.prototype.getName = function () { return this.name; };
    Folder.prototype.getUrl = function () { return 'https://drive.google.com/drive/folders/' + this.id; };
    Folder.prototype.isTrashed = function () { return this.trashed; };
    Folder.prototype.createFolder = function (n) { var f = new Folder(n, this); this.children.push(f); return f; };
    Folder.prototype.getFoldersByName = function (n) {
      var list = this.children.filter(function (f) { return f.name === n && !f.trashed; }), i = 0;
      return { hasNext: function () { return i < list.length; }, next: function () { return list[i++]; } };
    };
    Folder.prototype.createFile = function (blob) {
      if (!blob || !blob._bytes) throw new Error('createFile 需要 Blob');
      if (env.drive.full) throw new Error('使用者的雲端硬碟儲存空間配額已用盡（模擬）');
      var id = 'FILE' + (++env.drive.seq), folder = this;
      var rec = { id: id, name: blob._name, mime: blob._mime, size: blob._bytes.length, bytes: blob._bytes, folder: folder.name, folderId: folder.id,
        path: (folder.parent ? folder.parent.name + '/' : '') + folder.name + '/' + blob._name };
      env.drive.files.push(rec); this.files.push(rec);
      return { getId: function () { return id; }, getName: function () { return rec.name; }, getUrl: function () { return 'https://drive.google.com/file/d/' + id + '/view?usp=drivesdk'; } };
    };

    env.fileById = function (id) {
      var rec = env.drive.files.filter(function (x) { return x.id === id; })[0];
      if (!rec) throw new Error('找不到檔案（模擬）：' + id);
      return { getId: function () { return rec.id; }, isTrashed: function () { return !!rec.trashed; }, getBlob: function () { return { getBytes: function () { return rec.bytes; } }; } };
    };

    /* ---------- 介面（選單、對話框） ---------- */
    var ui = {
      Button: { YES: 'YES', NO: 'NO', OK: 'OK', CANCEL: 'CANCEL', CLOSE: 'CLOSE' }, ButtonSet: { YES_NO: 'YES_NO', OK: 'OK', OK_CANCEL: 'OK_CANCEL' },
      alert: function (title, msg) { env.alerts.push({ title: title, msg: msg }); return env.alertAnswer; },
      /* 輸入框：測試先設定 env.promptAnswer = { button: 'OK', text: '…' }；沒設定＝按了取消 */
      prompt: function (title, msg, buttons) {
        if (buttons !== 'OK_CANCEL') throw new Error('模擬環境只支援 ui.ButtonSet.OK_CANCEL 的輸入框');
        var a = env.promptAnswer || { button: 'CANCEL', text: '' };
        env.prompts.push({ title: title, msg: msg });
        return { getSelectedButton: function () { return a.button; }, getResponseText: function () { return String(a.text); } };
      },
      createMenu: function (name) {
        var m = { name: name, items: [] }; env.menus.push(m);
        var b = { addItem: function (t, f) { m.items.push([t, f]); return b; }, addSeparator: function () { return b; }, addToUi: function () { m.added = true; } };
        return b;
      },
      showModalDialog: function (h, title) { env.dialogs.push({ html: h._html, title: title }); }
    };

    env.globals = {
      SpreadsheetApp: {
        getActiveSpreadsheet: function () { return env.active; },
        openById: function (id) { if (!env.books[id]) throw new Error('找不到試算表'); return env.books[id]; },
        create: function (name) { var b = newBook(name); env.created.push(b.id); return b; },
        getUi: function () { return ui; }
      },
      DriveApp: {
        getStorageLimit: function () { if (env.drive.limit === 'throw') throw new Error('查不到容量'); return env.drive.limit; },
        getStorageUsed: function () { return env.drive.used; },
        createFolder: function (n) { return new Folder(n, null); },
        getFileById: function (id) { return env.fileById(id); },
        getFolderById: function (id) { if (!env.drive.folders[id]) throw new Error('找不到資料夾'); return env.drive.folders[id]; }
      },
      PropertiesService: { getScriptProperties: function () {
        return {
          getProperty: function (k) { return Object.prototype.hasOwnProperty.call(env.props, k) ? env.props[k] : null; },
          setProperty: function (k, v) { env.props[k] = String(v); },
          deleteProperty: function (k) { delete env.props[k]; }
        };
      } },
      CacheService: { getScriptCache: function () {
        return {
          get: function (k) { var e = env.cache[k]; return e && e.exp > now() ? e.v : null; },
          put: function (k, v, sec) { env.cache[k] = { v: String(v), exp: now() + (sec || 600) * 1000 }; },
          remove: function (k) { delete env.cache[k]; }
        };
      } },
      LockService: { getScriptLock: function () {
        return { tryLock: function () { return !env.lockBusy; }, waitLock: function () { if (env.lockBusy) throw new Error('無法取得鎖定'); }, releaseLock: function () { } };
      } },
      Utilities: {
        Charset: { UTF_8: 'UTF_8' },
        getUuid: function () { return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (ch) { var r = Math.random() * 16 | 0; return (ch === 'x' ? r : (r & 3 | 8)).toString(16); }); },
        formatDate: formatDate,
        base64Decode: b64decode,
        base64Encode: function (bytes) { return Buffer.from(bytes.map(function (b) { return b & 255; })).toString('base64'); },
        base64EncodeWebSafe: b64encodeWebSafe,
        computeHmacSha256Signature: function (value, key, charset) {
          if (typeof value !== 'string' || typeof key !== 'string') throw new Error('模擬環境只支援字串');
          if (charset !== 'UTF_8') throw new Error('請指定 Utilities.Charset.UTF_8');
          return signed(hmacSha256(utf8(value), utf8(key)));
        },
        newBlob: function (bytes, mime, name) { return { _bytes: bytes, _mime: mime, _name: name }; }
      },
      ContentService: {
        MimeType: { JSON: 'JSON', TEXT: 'TEXT' },
        createTextOutput: function (t) { return { _text: String(t), _mime: null, setMimeType: function (m) { this._mime = m; return this; }, getContent: function () { return this._text; } }; }
      },
      HtmlService: { createHtmlOutput: function (h) { return { _html: String(h), setWidth: function () { return this; }, setHeight: function () { return this; } }; } },
      Logger: { log: function (m) { env.logs.push(String(m)); } },
      /* 連到外部服務（LINE 通知用）：不會真的連出去，只記下送了什麼。env.fetchCode＝要回的狀態碼；env.fetchDown＝模擬連不上 */
      UrlFetchApp: {
        fetch: function (url, o) {
          o = o || {};
          if (env.fetchDown) throw new Error('連線逾時（模擬）');
          var rec = { url: String(url), method: o.method, headers: o.headers || {}, contentType: o.contentType, payload: o.payload, mute: !!o.muteHttpExceptions };
          env.fetches.push(rec);
          var code = typeof env.fetchCode === 'function' ? env.fetchCode(rec) : env.fetchCode;
          if (code !== 200 && !o.muteHttpExceptions) throw new Error('HTTP ' + code);
          return { getResponseCode: function () { return code; }, getContentText: function () { return code === 200 ? '{}' : '{"message":"error"}'; } };
        },
        getRequest: function (url) { return { url: String(url) }; }
      },
      /* 寄信（查密碼用）：不會真的寄，只記下寄給誰、寫什麼。env.mailQuota＝今天還能寄幾封；env.mailDown＝模擬寄不出去 */
      MailApp: {
        getRemainingDailyQuota: function () { return env.mailQuota; },
        sendEmail: function (o) { if (env.mailDown) throw new Error('寄不出去（模擬）'); if (env.mailQuota < 1) throw new Error('Service invoked too many times for one day: email.'); env.mailQuota--; env.mails.push({ to: String(o.to), subject: String(o.subject), body: String(o.body), name: o.name }); }
      },
      /* 時間觸發條件 */
      ScriptApp: {
        getProjectTriggers: function () { return env.triggers.slice(); },
        newTrigger: function (fn) {
          var t = { fn: String(fn), every: 0, getHandlerFunction: function () { return t.fn; } };
          var b = { timeBased: function () { return b; }, everyMinutes: function (n) { t.every = n; return b; }, create: function () { env.triggers.push(t); return t; } };
          return b;
        },
        deleteTrigger: function (t) { env.triggers = env.triggers.filter(function (x) { return x !== t; }); }
      }
    };
    env._sha256 = sha256; env._hmac = hmacSha256; env._utf8 = utf8;
    return env;
  }
  return makeGasEnv;
});
