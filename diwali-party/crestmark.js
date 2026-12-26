/* 土城國小校徽：每一頁左上角（表示著作權）。115.12.26
   <script src="crestmark.js" data-push="h1,.tip"></script>
   data-push  要往右讓開的元素（CSS 選擇器）
   data-flow  "1" = 跟著頁面捲動（長頁面）；沒寫 = 固定在畫面左上角
   data-size  校徽寬度（px）；data-label="0" 不寫字；data-dark="1" 深色頁面（白字）
   放在 iframe 裡（上課簡報開著這一頁）也照樣顯示。列印不印。 */
(function () {
  var me = document.currentScript; if (!me || document.getElementById('tcmark')) return;
  var src = new URL('../lunch-box-lab/crest.webp', me.src).href;
  var push = me.getAttribute('data-push') || '', flow = me.getAttribute('data-flow') === '1';
  var size = parseInt(me.getAttribute('data-size'), 10), label = me.getAttribute('data-label') !== '0', dark = me.getAttribute('data-dark') === '1';
  var css = ':root{--tc:' + (size ? size + 'px' : 'clamp(46px,8vmin,70px)') + '}' +
    '#tcmark{position:' + (flow ? 'absolute' : 'fixed') + ';left:max(8px,env(safe-area-inset-left,0px));top:max(6px,env(safe-area-inset-top,0px));z-index:45;width:var(--tc);pointer-events:none;text-align:center}' +
    '#tcmark img{display:block;width:100%;height:auto;filter:drop-shadow(0 2px 0 rgba(36,25,10,.28))}' +
    '#tcmark small{display:block;margin:1px -14px 0;font:900 clamp(9px,1.5vmin,12px)/1 system-ui,sans-serif;color:' + (dark ? '#fff;text-shadow:0 1px 2px #000' : '#24190A;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff') + ';white-space:nowrap}' +
    (push ? push + '{padding-left:calc(var(--tc) + 14px)!important}' : '') +
    '@media print{#tcmark{display:none}' + (push ? push + '{padding-left:0!important}' : '') + '}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var d = document.createElement('div'); d.id = 'tcmark'; d.setAttribute('aria-hidden', 'true');
  var im = document.createElement('img'); im.src = src; im.alt = ''; d.appendChild(im);
  if (label) { var sm = document.createElement('small'); sm.textContent = '© 土城國小'; d.appendChild(sm); } else im.title = '© 土城國小';
  (document.body || document.documentElement).appendChild(d);
})();
