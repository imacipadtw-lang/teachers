/* 土城國小校徽徽章：每一頁左上角，立體 360 度慢慢轉，按下去回到 Magic Pages 首頁（115.12.29 管理者要求）。
   <script src="assets/crest.js" data-push="nav.bar"></script>
   data-push  要往右讓開的元素（CSS 選擇器，可以多個，用逗號分開）
   data-size  徽章寬度（px），沒寫＝依畫面大小
   data-dark  "1"＝深色頁面（字改白色）
   這一頁就是首頁時，按了會跳一下、回到最上面。放在 iframe 裡不顯示。列印不印。 */
(function () {
  var me = document.currentScript; if (!me || document.getElementById('mpcrest')) return;
  var inFrame = false; try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
  if (inFrame || /[?&]shot=1/.test(location.search)) return;
  var img = new URL('crest.webp', me.src).href, home = new URL('../index.html', me.src).href;
  var path = location.pathname.replace(/\/+$/, '/');
  var isHome = /\/magic-pages\/(index\.html)?$/.test(path) || me.getAttribute('data-home') === 'self';
  var push = me.getAttribute('data-push') || '', size = parseInt(me.getAttribute('data-size'), 10), dark = me.getAttribute('data-dark') === '1';
  var rim = '', n = 7;
  for (var i = 0; i < n; i++) rim += '<i class="mpc-rim" style="transform:translateZ(' + (-3 + i) + 'px)"></i>';
  var css = ':root{--mpc:' + (size ? size + 'px' : 'clamp(56px,8.6vmin,84px)') + '}' +
    '#mpcrest{position:fixed;left:max(10px,env(safe-area-inset-left,0px));top:max(8px,env(safe-area-inset-top,0px));z-index:80;width:var(--mpc);display:flex;flex-direction:column;align-items:center;gap:3px;text-decoration:none;-webkit-tap-highlight-color:transparent}' +
    '#mpcrest .mpc-stage{display:block;width:100%;height:var(--mpc);perspective:420px}' +
    '#mpcrest .mpc-coin{display:block;position:relative;width:100%;height:100%;transform-style:preserve-3d;animation:mpSpin 7s linear infinite}' +
    '#mpcrest:hover .mpc-coin,#mpcrest:focus-visible .mpc-coin{animation-duration:1.6s}' +
    '#mpcrest .mpc-face,#mpcrest .mpc-rim,#mpcrest .mpc-shine{display:block;position:absolute;inset:0;border-radius:50%;margin:0;padding:0;width:auto;height:auto}' +
    '#mpcrest .mpc-face{background:#fff url(' + img + ') center/88% no-repeat;box-shadow:inset 0 0 0 3px #f4c542,inset 0 0 0 5px #fff6cf,0 0 0 2px #c9921b;backface-visibility:hidden}' +
    '#mpcrest .mpc-face.f{transform:translateZ(4px)}#mpcrest .mpc-face.b{transform:rotateY(180deg) translateZ(4px)}' +
    '#mpcrest .mpc-rim{background:linear-gradient(90deg,#b07a12,#ffd96a 45%,#c9921b)}' +
    '#mpcrest .mpc-shine{position:absolute;inset:0;border-radius:50%;transform:translateZ(4.5px);background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.55) 45%,transparent 60%);background-size:250% 100%;animation:mpShine 3.5s ease-in-out infinite;pointer-events:none}' +
    '#mpcrest .mpc-lab{display:inline-flex;align-items:center;gap:2px;padding:2px 8px 2px 6px;border-radius:999px;border:2.5px solid #24190A;background:linear-gradient(180deg,#FFF3B0,#FFC93C);box-shadow:0 3px 0 #24190A;font:900 clamp(10px,1.6vmin,13px)/1.1 "Fredoka","Noto Sans TC",system-ui,sans-serif;color:#24190A;white-space:nowrap}' +
    '#mpcrest small{font:800 clamp(8px,1.25vmin,11px)/1 "Noto Sans TC",system-ui,sans-serif;color:' + (dark ? '#fff;text-shadow:0 1px 2px #000' : '#5b4a1f;text-shadow:0 0 3px #fff,0 0 3px #fff') + ';white-space:nowrap}' +
    '#mpcrest:active .mpc-lab{transform:translateY(2px);box-shadow:0 1px 0 #24190A}' +
    '#mpcrest:focus-visible{outline:3px solid #4B1FA6;outline-offset:3px;border-radius:14px}' +
    '#mpcrest.boing .mpc-stage{animation:mpBoing .55s cubic-bezier(.3,1.6,.5,1)}' +
    '@keyframes mpSpin{from{transform:rotateY(0)}to{transform:rotateY(360deg)}}' +
    '@keyframes mpShine{0%,100%{background-position:120% 0}50%{background-position:-20% 0}}' +
    '@keyframes mpBoing{0%{transform:scale(1)}40%{transform:scale(1.2,.85)}100%{transform:scale(1)}}' +
    (push ? push + '{padding-left:calc(var(--mpc) + 22px)!important}' : '') +
    '@media print{#mpcrest{display:none}' + (push ? push + '{padding-left:0!important}' : '') + '}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var a = document.createElement('a'); a.id = 'mpcrest'; a.href = isHome ? '#' : home;
  a.setAttribute('aria-label', isHome ? '土城國小校徽：這一頁就是 Magic Pages 首頁' : '土城國小校徽：回 Magic Pages 首頁');
  a.innerHTML = '<span class="mpc-stage" aria-hidden="true"><span class="mpc-coin">' + rim + '<i class="mpc-face b"></i><i class="mpc-face f"></i><i class="mpc-shine"></i></span></span><span class="mpc-lab" aria-hidden="true">🏠 HOME</span><small aria-hidden="true">© 土城國小</small>';
  if (isHome) a.addEventListener('click', function (e) { e.preventDefault(); a.classList.remove('boing'); void a.offsetWidth; a.classList.add('boing'); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (x) { window.scrollTo(0, 0); } });
  (document.body || document.documentElement).appendChild(a);
})();
