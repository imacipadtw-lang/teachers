/* 離線版按鈕與下載（115.12.27）
   用法：<script src="offlinekit.js"></script>
     data-pos   br（預設）、bl、tr：浮動小按鈕的位置；none＝不放浮動按鈕
     data-flow  1＝跟著頁面捲走（不固定在畫面上；入口頁、總覽頁右上角）
     data-bind  現成按鈕的選擇器：按了也會開「離線版」視窗
     data-q     只有網址 ? 後面符合這個正規式時才出現（說課簡報只在講稿、演講者視窗出現）
   做的事：把 offline-zip.json（make_offline.py 產生）列的每個檔案抓下來，在瀏覽器裡包成一個不壓縮的 ZIP 讓老師存。
   壓縮檔永遠是網站上現在這一版；倉庫裡不放壓縮檔。壓縮檔裡有 START.bat（Windows）與 START-Mac.command（Mac）（offline-kit/），在那台電腦開 http://localhost:28128/。
   離線版裡（localhost:28128 或 file://）不放按鈕，只把壓縮檔帶來的設定（offline-settings.js）放回這台電腦。
   嵌在別的頁面裡（iframe）、學生版的再練一次（body.stu）、列印時都不出現。 */
(function () {
  'use strict';
  if (window.DPOfflineKit) return;
  var me = document.currentScript, ds = (me && me.dataset) || {};
  var BASE = new URL('./', (me && me.src) || location.href).href;
  var KIT = location.protocol === 'file:' || location.port === '28128';
  var KEYS = ['lunchboxlab.names.v1', 'dp.links'];
  var ZIPNAME = 'diwali-party-offline.zip', TOP = 'diwali-party-offline/';

  if (KIT) {
    window.DPOfflineKit = { kit: true };
    try {
      if (!sessionStorage.getItem('dp.kit.in')) {
        var s = document.createElement('script');
        s.src = BASE + 'offline-settings.js';
        s.onload = function () {
          var o = window.DP_OFFLINE_SETTINGS || {}, n = 0;
          KEYS.forEach(function (k) { try { if (typeof o[k] === 'string' && localStorage.getItem(k) === null) { localStorage.setItem(k, o[k]); n++; } } catch (e) {} });
          try { sessionStorage.setItem('dp.kit.in', '1'); } catch (e) {}
          if (n) location.reload();
        };
        document.head.appendChild(s);
      }
    } catch (e) {}
    return;
  }
  var inFrame = false; try { inFrame = window.top !== window; } catch (e) { inFrame = true; }
  if (inFrame) return;
  if (ds.q) { try { if (!new RegExp(ds.q).test(location.search)) return; } catch (e) { return; } }

  /* ---------- ZIP（只存不壓縮：裡面幾乎都是已經壓過的聲音、影片、圖片） ---------- */
  var CRC = null;
  function crc32(u8) {
    if (!CRC) { CRC = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); CRC[n] = c >>> 0; } }
    var crc = -1; for (var i = 0, L = u8.length; i < L; i++) crc = CRC[(crc ^ u8[i]) & 255] ^ (crc >>> 8);
    return (crc ^ -1) >>> 0;
  }
  var enc = new TextEncoder();
  function dos(d) { return { t: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), d: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() }; }
  function getBuf(url) {
    var tries = 0;
    function once() {
      return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok || r.status !== 200) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
        .catch(function (err) { if (++tries < 3) return new Promise(function (res) { setTimeout(res, 700 * tries); }).then(once); throw err; });
    }
    return once();
  }
  function settings(withThem) {
    var o = {}; if (withThem) KEYS.forEach(function (k) { try { var v = localStorage.getItem(k); if (v !== null) o[k] = v; } catch (e) {} });
    return o;
  }
  function hasSettings() { return Object.keys(settings(true)).length > 0; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* opts.settings：把這台電腦存的座號名字、連結一起放進去。onProg(已抓位元組, 全部位元組, 已抓檔數, 全部檔數) */
  function build(opts, onProg) {
    opts = opts || {};
    var ROOT = new URL('../', BASE).href, now = new Date(), dt = dos(now);
    return fetch(BASE + 'offline-zip.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('offline-zip.json'); return r.json(); }).then(function (man) {
      var items = man.files.map(function (f) { return { url: ROOT + f[0], name: TOP + 'site/' + f[0], size: f[1] }; });
      man.kit.forEach(function (k) { items.push({ url: BASE + k[0], name: TOP + k[1], size: k[2] }); });
      var set = settings(!!opts.settings), kept = Object.keys(set).length;
      items.push({ data: enc.encode('window.DP_OFFLINE_SETTINGS=' + JSON.stringify(set) + ';\n'), name: TOP + 'site/diwali-party/offline-settings.js' });
      items.push({ readme: BASE + man.readme, name: TOP + 'README.txt', size: 2000 });
      var total = 0; items.forEach(function (it) { total += it.size || (it.data ? it.data.length : 0); });
      var parts = [], central = [], offset = 0, got = 0, i = 0, AHEAD = 4, pending = {};
      function load(it) {
        if (it.data) return Promise.resolve(it.data);
        if (it.readme) return fetch(it.readme, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('README'); return r.text(); }).then(function (t) {
          var when = now.getFullYear() + '/' + pad(now.getMonth() + 1) + '/' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes());
          t = t.replace(/^\uFEFF/, '').replace('{{WHEN}}', when).replace('{{SETTINGS}}', kept ? '這一份已經帶著下載那台電腦存的設定（含學生名字時，請只放在自己的電腦或隨身碟，不要傳給別人）。' : '要在離線版的入口頁再設定一次。');
          return enc.encode('\uFEFF' + t.replace(/\r?\n/g, '\r\n'));
        });
        return getBuf(it.url).then(function (b) { return new Uint8Array(b); });
      }
      function ahead() { for (var j = i; j < Math.min(items.length, i + AHEAD); j++) if (!pending[j]) { pending[j] = load(items[j]); pending[j].catch(function () {}); } }
      function step() {
        if (i >= items.length) return null;
        ahead();
        var it = items[i], p = pending[i]; delete pending[i];
        return p.then(function (u8) {
          var name = enc.encode(it.name), crc = crc32(u8), h = new DataView(new ArrayBuffer(30));
          h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, dt.t, true); h.setUint16(12, dt.d, true);
          h.setUint32(14, crc, true); h.setUint32(18, u8.length, true); h.setUint32(22, u8.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
          parts.push(new Blob([h.buffer, name, u8]));
          var c = new DataView(new ArrayBuffer(46));
          c.setUint32(0, 0x02014b50, true); c.setUint16(4, (3 << 8) | 20, true); /* 3＝Unix：Mac 解壓縮時才會照下面的權限，START-Mac.command 才點得開 */ c.setUint32(38, ((/\.(command|pl)$/.test(it.name) ? 0x81ED : 0x81A4) << 16) >>> 0, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, dt.t, true); c.setUint16(14, dt.d, true);
          c.setUint32(16, crc, true); c.setUint32(20, u8.length, true); c.setUint32(24, u8.length, true); c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
          central.push(c.buffer, name);
          offset += 30 + name.length + u8.length; got += u8.length; i++;
          if (onProg) onProg(got, Math.max(total, got), i, items.length);
          return step();
        }, function (err) { err.file = it.name.replace(TOP, ''); throw err; });
      }
      return Promise.resolve(step()).then(function () {
        var cd = new Blob(central), e = new DataView(new ArrayBuffer(22)), n = central.length / 2;
        e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, cd.size, true); e.setUint32(16, offset, true);
        return { blob: new Blob(parts.concat([cd, e.buffer]), { type: 'application/zip' }), files: n, bytes: got, v: man.v, settings: kept };
      });
    });
  }
  function save(blob) {
    var a = document.createElement('a'), u = URL.createObjectURL(blob);
    a.href = u; a.download = ZIPNAME; a.style.display = 'none'; document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 60000);
  }

  /* ---------- 畫面 ---------- */
  var css = '.ofk-pill{position:fixed;z-index:2147482000;display:inline-flex;align-items:center;gap:6px;padding:8px 13px;border-radius:999px;border:1.5px solid #1f3a5f;background:#fff;color:#1f3a5f;font:700 14px/1.2 system-ui,"Noto Sans TC","Microsoft JhengHei",sans-serif;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.2)}' +
    '.ofk-pill.br{right:max(12px,env(safe-area-inset-right,0px));bottom:max(12px,env(safe-area-inset-bottom,0px))}.ofk-pill.bl{left:max(12px,env(safe-area-inset-left,0px));bottom:max(12px,env(safe-area-inset-bottom,0px))}.ofk-pill.tr{right:max(12px,env(safe-area-inset-right,0px));top:max(12px,env(safe-area-inset-top,0px))}' +
    '.ofk-pill.flow{position:absolute}@media (max-width:640px){.ofk-pill.flow{position:static;display:flex;width:max-content;margin:10px 12px 0 auto}}.ofk-pill:hover{background:#eef4fb}.ofk-pill:focus-visible,.ofk-box button:focus-visible,.ofk-box a:focus-visible{outline:3px solid #f2a900;outline-offset:2px}' +
    '.ofk-back{position:fixed;inset:0;z-index:2147483000;background:rgba(10,20,35,.6);display:flex;align-items:center;justify-content:center;padding:16px}' +
    '.ofk-box{box-sizing:border-box;background:#fff;color:#1b2430;max-width:540px;width:100%;max-height:calc(100vh - 32px);overflow:auto;border-radius:16px;padding:18px 18px 16px;font:15px/1.65 system-ui,"Noto Sans TC","Microsoft JhengHei",sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.4);text-align:left}' +
    '.ofk-box h2{margin:0 0 4px;font:800 20px/1.3 system-ui,"Noto Sans TC","Microsoft JhengHei",sans-serif;color:#1b2430;border:0;padding:0;background:none;letter-spacing:0;text-align:left}.ofk-box h3{margin:14px 0 2px;font:800 16px/1.4 system-ui,"Noto Sans TC","Microsoft JhengHei",sans-serif;color:#1f3a5f;border:0;padding:0;background:none;letter-spacing:0;text-align:left}.ofk-box p{margin:4px 0;color:#1b2430;font:15px/1.65 system-ui,"Noto Sans TC","Microsoft JhengHei",sans-serif;text-indent:0}.ofk-box .ofk-small{font-size:13px;color:#4a5665}' +
    '.ofk-go{display:inline-block;margin-top:8px;padding:11px 16px;border-radius:10px;border:0;background:#1f3a5f;color:#fff;font:700 15px/1.2 system-ui,"Noto Sans TC","Microsoft JhengHei",sans-serif;cursor:pointer;text-decoration:none}.ofk-go[disabled]{background:#d5dce4;color:#33404f;cursor:default}' +
    '.ofk-go.ghost{background:#fff;color:#1f3a5f;border:1.5px solid #1f3a5f}.ofk-x{float:right;border:1.5px solid #8794a3;background:#fff;color:#1b2430;border-radius:10px;padding:6px 10px;font:700 14px/1 system-ui,"Noto Sans TC","Microsoft JhengHei",sans-serif;cursor:pointer}' +
    '.ofk-bar{height:10px;border-radius:6px;background:#e3e9f0;overflow:hidden;margin-top:10px}.ofk-bar i{display:block;height:100%;width:0;background:#2f7d4f}.ofk-chk{display:flex;gap:8px;align-items:flex-start;margin-top:8px}.ofk-chk input{margin-top:5px;width:18px;height:18px;flex:none}' +
    '.ofk-box .ofk-msg{margin-top:8px;font-weight:700}.ofk-box .ofk-msg.bad{color:#a32020}.ofk-box .ofk-msg.ok{color:#1d6b3d}' +
    'body.stu .ofk-pill{display:none}@media print{.ofk-pill,.ofk-back{display:none!important}}';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var back = null, busy = false, lastFocus = null;
  function close() { if (busy || !back) return; back.remove(); back = null; if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {} }
  function open() {
    if (back) return;
    lastFocus = document.activeElement;
    back = el('div', 'ofk-back');
    var box = el('div', 'ofk-box'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'ofk-h');
    var x = el('button', 'ofk-x', '✕ 關閉'); x.type = 'button'; x.onclick = close;
    var h = el('h2', null, '離線版'); h.id = 'ofk-h';
    box.append(x, h, el('p', 'ofk-small', '怕上課時網路不通，先準備好。Wordwall 一定要有網路。'));
    box.append(el('h3', null, '電腦：下載離線版'));
    var size = el('span', null, '');
    var intro = el('p', null, '把整堂課的網頁、聲音、影片和錄音站的發音引擎包成一個壓縮檔'); intro.append(size, '。解壓縮後，Windows 點兩下 START.bat，Mac 點兩下 START-Mac.command，沒有網路也能上課。'); box.append(intro);
    fetch(BASE + 'offline-zip.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (m) { size.textContent = '（約 ' + Math.round(m.bytes / 1048576) + ' MB）'; }).catch(function () {});
    var small = false; try { small = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches; } catch (e) {}
    if (small) { var warn = el('p', 'ofk-msg bad', '你現在用的是平板或手機：壓縮檔請到電腦上下載。'); warn.id = 'ofk-warn'; box.append(warn); }
    var chk = null;
    if (hasSettings()) {
      var lab = el('label', 'ofk-chk'); chk = el('input'); chk.type = 'checkbox'; chk.id = 'ofk-set';
      lab.append(chk, el('span', null, '把這台電腦存的座號名字、連結一起帶走（勾了以後，壓縮檔請只放在自己的電腦或隨身碟，不要傳給別人）'));
      box.append(lab);
    }
    var go = el('button', 'ofk-go' + (small ? ' ghost' : ''), '⬇ 下載離線版'); go.type = 'button'; go.id = 'ofk-go';
    var bar = el('div', 'ofk-bar'), fill = el('i'); bar.append(fill); bar.hidden = true;
    var msg = el('p', 'ofk-msg'); msg.id = 'ofk-msg'; msg.setAttribute('aria-live', 'polite');
    box.append(go, bar, msg);
    go.onclick = function () {
      if (busy) return; busy = true; go.disabled = true; x.disabled = true; bar.hidden = false; fill.style.width = '0'; msg.className = 'ofk-msg'; msg.textContent = '準備中…';
      build({ settings: !!(chk && chk.checked) }, function (a, b, n, N) {
        fill.style.width = (b ? Math.round(a / b * 100) : 0) + '%';
        msg.textContent = '打包中：' + n + ' / ' + N + ' 個檔案（' + Math.round(a / 1048576) + ' / ' + Math.round(b / 1048576) + ' MB）。請不要關這一頁。';
      }).then(function (r) {
        save(r.blob); fill.style.width = '100%'; msg.className = 'ofk-msg ok';
        msg.textContent = '好了：' + ZIPNAME + '（' + r.files + ' 個檔案，' + Math.round(r.bytes / 1048576) + ' MB）。到「下載」資料夾解壓縮，再點兩下 START.bat（Windows）或 START-Mac.command（Mac）。瀏覽器若問要不要保留檔案，請選保留。';
      }, function (err) {
        msg.className = 'ofk-msg bad';
        msg.textContent = '沒有完成：' + (err && err.file ? '「' + err.file + '」抓不到。' : '') + '請確認網路後再按一次。';
      }).then(function () { busy = false; go.disabled = false; x.disabled = false; go.textContent = '⬇ 再下載一次'; });
    };
    box.append(el('h3', null, '學生的 iPad：存在平板，放到桌面'));
    box.append(el('p', null, '平板、手機不能用壓縮檔。有網路時，在每一台 iPad 打開學生入口，按上面的「📥 存到這台 iPad」，等四樣都打勾，再照畫面按「分享」、「加入主畫面」。之後從桌面的圖示打開一次，出現「✓ 離線可用」就好了。'));
    var a = el('a', 'ofk-go' + (small ? '' : ' ghost'), '到學生入口「存到這台 iPad」'); a.href = BASE + 'kids.html#save'; a.id = 'ofk-store';
    box.append(a);
    back.append(box); document.body.append(back);
    back.addEventListener('mousedown', function (e) { if (e.target === back) close(); });
    back.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = box.querySelectorAll('button:not([disabled]),a[href],input'); if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    go.focus();
  }
  function init() {
    var st = el('style'); st.textContent = css; document.head.append(st);
    var pos = ds.pos || 'br';
    if (pos !== 'none') {
      var b = el('button', 'ofk-pill ' + pos + (ds.flow ? ' flow' : ''), '⬇ 離線版'); b.type = 'button'; b.id = 'ofk-pill'; b.onclick = open;
      if (ds.flow) document.body.prepend(b); else document.body.append(b);   /* 手機寬度時排在最上面一列，不蓋到標題 */
    }
    if (ds.bind) Array.prototype.forEach.call(document.querySelectorAll(ds.bind), function (n) { n.addEventListener('click', function (e) { e.preventDefault(); open(); }); });
    if (/^#offlinezip\b/.test(location.hash || '')) open();
  }
  window.DPOfflineKit = { open: open, close: close, build: build };
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
