/* 「© IHC 製作」：每一個網頁最下面中間的小字（116.1.2 管理者要求）。
   用法：每個網頁 </body> 前面放一行（路徑依資料夾深度；沒有引號、沒有大括號，放進產生網頁的程式字串裡也不會壞）
       <script src=../ihc-mark.js defer></script>
   新增或重建網頁後執行 python3 ihc_mark.py 會自動補上。
   - 一個畫面的頁面：一直顯示在最下面中間。要往下捲的長頁面：捲到最下面才出現，不會蓋在內文上。
   - 不擋點擊（pointer-events:none）、不佔版面（position:fixed，不會讓頁面多出捲軸）、列印時不印。
   - 放在別的頁面裡（iframe）時不顯示，免得一個畫面出現兩次。
   - 某一頁不要顯示：在這一行之前寫 <script>window.IHC_MARK=false</script>；錄影、截圖時可在網址加 ?nomark。 */
(function () {
  'use strict';
  if (window.IHC_MARK === false || /[?&]nomark\b/.test(location.search)) return;
  try { if (window.top !== window.self) return; } catch (e) { return; }
  if (document.getElementById('ihc-mark')) return;

  var m = document.createElement('div');
  m.id = 'ihc-mark';
  m.setAttribute('aria-hidden', 'true');
  m.textContent = '\u00A9 IHC \u88FD\u4F5C';
  m.style.cssText = 'position:fixed;left:50%;bottom:2px;bottom:max(2px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);' +
    'z-index:2147483000;margin:0;padding:0 .5em;border:0;background:none;' +
    'font:600 12px/1.3 system-ui,-apple-system,"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:clamp(11px,.85vw,15px);' +
    'letter-spacing:.06em;color:#3b3b3b;text-shadow:0 0 2px #fff,0 0 2px #fff,0 0 5px #fff,0 0 5px #fff;' +
    'white-space:nowrap;pointer-events:none;user-select:none;-webkit-user-select:none;opacity:.92';

  function place() {
    var d = document.documentElement, b = document.body;
    var full = Math.max(d.scrollHeight, b ? b.scrollHeight : 0), y = window.pageYOffset || d.scrollTop || 0, lock = false;
    try {   /* 畫面鎖住不能捲的頁面（overflow:hidden）算一個畫面，一直顯示 */
      var oh = getComputedStyle(d).overflowY, ob = b ? getComputedStyle(b).overflowY : '';
      lock = /hidden|clip/.test(oh) || (oh === 'visible' && /hidden|clip/.test(ob));
    } catch (e) {}
    m.style.visibility = (lock || window.innerHeight + y >= full - 30) ? 'visible' : 'hidden';
  }
  function add() {
    if (!document.body) return;
    if (m.parentNode !== document.body) document.body.appendChild(m);
    place();
  }
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
  addEventListener('scroll', place, { passive: true });
  addEventListener('resize', place);
  addEventListener('load', add);
  setTimeout(add, 800); setTimeout(add, 3000);

  /* 有些頁面會把整個畫面重畫，小字被清掉時補回去 */
  if (window.MutationObserver) {
    var start = function () { new MutationObserver(function () { if (m.parentNode !== document.body) add(); }).observe(document.body, { childList: true }); };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  }

  /* 列印時不印 */
  var hide = function () { m.style.display = 'none'; }, show = function () { m.style.display = ''; };
  addEventListener('beforeprint', hide); addEventListener('afterprint', show);
  try {
    var q = window.matchMedia && matchMedia('print'), f = function (e) { if (e.matches) hide(); else show(); };
    if (q) { if (q.addEventListener) q.addEventListener('change', f); else if (q.addListener) q.addListener(f); }
    var s = document.createElement('style'); s.media = 'print'; s.textContent = '#ihc-mark{display:none!important}';
    (document.head || document.documentElement).appendChild(s);
  } catch (e) {}
})();
