/* 土城國小校徽：每一頁左上角（表示著作權）。115.12.26
   <script src="crestmark.js" data-push="h1,.tip"></script>
   data-push  要往右讓開的元素（CSS 選擇器）
   data-flow  "1" = 跟著頁面捲動（長頁面）；沒寫 = 固定在畫面左上角
   data-size  校徽寬度（px）；data-label="0" 不寫字；data-dark="1" 深色頁面（白字）
   放在 iframe 裡（上課簡報開著這一頁）也照樣顯示。列印不印。

   校徽下面的 HOME 按鈕（115.12.26 管理者：「每一頁都要在土城國小下面做一個 HOME 回主頁可愛按鈕」）
   data-home  要回到哪一頁（相對於這支程式）；沒寫 = 學生入口 kids.html；"self" = 這一頁就是主頁（按了只會跳一下）；"0" = 不放
   data-home-side="1"  按鈕放在校徽右邊（上方列很矮的頁面）
   嵌在上課簡報的 iframe 裡不放 HOME（簡報自己有關閉鈕）。
   背景音樂的 🎵 開關（lunch-box-lab/bgm.js）會自己排在 HOME 旁邊。 */
(function () {
  var me = document.currentScript; if (!me || document.getElementById('tcmark')) return;
  var src = new URL('../lunch-box-lab/crest.webp', me.src).href;
  var push = me.getAttribute('data-push') || '', flow = me.getAttribute('data-flow') === '1';
  var size = parseInt(me.getAttribute('data-size'), 10), label = me.getAttribute('data-label') !== '0', dark = me.getAttribute('data-dark') === '1';
  var homeAttr = me.getAttribute('data-home'), side = me.getAttribute('data-home-side') === '1';
  var inFrame = false; try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
  var wantHome = homeAttr !== '0' && !inFrame, isHome = homeAttr === 'self';
  var homeUrl = isHome ? '#' : new URL(homeAttr || 'kids.html', me.src).href;
  var F = '"Baloo 2","Noto Sans TC","PingFang TC",system-ui,sans-serif';
  var css = ':root{--tc:' + (size ? size + 'px' : 'clamp(46px,8vmin,70px)') + '}' +
    '#tcmark{position:' + (flow ? 'absolute' : 'fixed') + ';left:max(8px,env(safe-area-inset-left,0px));top:max(6px,env(safe-area-inset-top,0px));z-index:45;width:var(--tc);pointer-events:none;text-align:center}' +
    '#tcmark img{display:block;width:100%;height:auto;filter:drop-shadow(0 2px 0 rgba(36,25,10,.28))}' +
    '#tcmark small{display:block;margin:1px -14px 0;font:900 clamp(9px,1.5vmin,12px)/1 system-ui,sans-serif;color:' + (dark ? '#fff;text-shadow:0 1px 2px #000' : '#24190A;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff') + ';white-space:nowrap}' +
    /* HOME：圓圓的小牌子，會輕輕搖，按下去會壓扁 */
    '#tcmark .tcrow{display:flex;gap:4px;justify-content:flex-start;align-items:center;width:max-content;margin:4px 0 0;pointer-events:none}' +
    '#tcmark.side{width:auto;display:flex;align-items:center;gap:6px}#tcmark.side img{width:var(--tc)}#tcmark.side .tcrow{margin:0}' +
    '#tchome,#tcmark .tcbtn{pointer-events:auto;display:inline-flex;align-items:center;justify-content:center;gap:3px;height:clamp(26px,4.6vmin,34px);padding:0 9px 0 7px;border-radius:999px;border:3px solid #24190A;background:linear-gradient(180deg,#FFF3B0,#FFC531);color:#24190A;box-shadow:0 3px 0 #24190A;font:800 clamp(12px,2.1vmin,15px)/1 ' + F + ';letter-spacing:.03em;text-decoration:none;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent}' +
    '#tchome i{font-style:normal;font-size:1.15em;line-height:1;display:inline-block;transform-origin:50% 90%;animation:tcWag 2.6s ease-in-out infinite}' +
    '#tchome:hover{background:linear-gradient(180deg,#FFFBE0,#FFD95E)}#tchome:active,#tcmark .tcbtn:active{transform:translateY(3px);box-shadow:0 0 0 #24190A}' +
    '#tchome:focus-visible,#tcmark .tcbtn:focus-visible{outline:3px solid #4B1FA6;outline-offset:2px}' +
    '#tchome.here{background:linear-gradient(180deg,#E9FFF1,#9BE36B)}#tchome.boing{animation:tcBoing .5s cubic-bezier(.3,1.6,.5,1)}' +
    '@keyframes tcWag{0%,86%,100%{transform:rotate(0)}90%{transform:rotate(-14deg)}94%{transform:rotate(12deg)}98%{transform:rotate(-6deg)}}' +
    '@keyframes tcBoing{0%{transform:scale(1)}40%{transform:scale(1.18,.84)}100%{transform:scale(1)}}' +
    '@media (prefers-reduced-motion:reduce){#tchome i,#tchome.boing{animation:none}}' +
    (push ? push + '{padding-left:max(calc(var(--tc) + 14px),calc(var(--tcW,0px) + 6px))!important}' : '') +
    '@media print{#tcmark{display:none}' + (push ? push + '{padding-left:0!important}' : '') + '}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var d = document.createElement('div'); d.id = 'tcmark'; if (side) d.className = 'side';
  var im = document.createElement('img'); im.src = src; im.alt = ''; im.setAttribute('aria-hidden', 'true'); d.appendChild(im);
  if (label) { var sm = document.createElement('small'); sm.textContent = '© 土城國小'; sm.setAttribute('aria-hidden', 'true'); d.appendChild(sm); } else im.title = '© 土城國小';
  var row = document.createElement('div'); row.className = 'tcrow'; d.appendChild(row);
  if (wantHome) {
    var a = document.createElement('a'); a.id = 'tchome'; a.href = homeUrl; a.innerHTML = '<i aria-hidden="true">🏠</i>HOME';
    a.setAttribute('aria-label', isHome ? 'HOME：這一頁就是主頁' : 'HOME：回主頁');
    if (isHome) { a.className = 'here'; a.setAttribute('aria-current', 'page'); a.addEventListener('click', function (e) { e.preventDefault(); a.classList.remove('boing'); void a.offsetWidth; a.classList.add('boing'); try { window.scrollTo(0, 0); window.dispatchEvent(new Event('tc-home')); } catch (x) { } }); }
    row.appendChild(a);
  }
  (document.body || document.documentElement).appendChild(d);
  /* 整塊（校徽＋字＋按鈕）有多高、多寬：頁面要讓開時用 var(--tcH)、var(--tcW) */
  var measure = function () { try { var r = d.getBoundingClientRect(), w = Math.max(r.width, row.getBoundingClientRect().width); document.documentElement.style.setProperty('--tcH', Math.ceil(r.height + 8) + 'px'); document.documentElement.style.setProperty('--tcW', Math.ceil(w + 10) + 'px'); } catch (e) { } };
  measure(); im.addEventListener('load', measure); window.addEventListener('resize', measure); setTimeout(measure, 400);
  window.TCMark = { row: row, measure: measure };
})();
