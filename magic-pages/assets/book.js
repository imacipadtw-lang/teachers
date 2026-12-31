/* Magic Pages：示範 QPP 繪本的畫面（簡報、遊戲、學習單共用）。
   畫面用 assets/jelly.js 的自畫插圖排版，資料在 data.js 的 MP.BOOK；d1–d5 越來越暗。Copyright © 2026 imacipadtw-lang. All rights reserved. */
(function () {
  var B = (window.MPB = window.MPB || {});
  var css = [
    '.bk-scene{position:relative;aspect-ratio:4/3;width:100%;border-radius:4%/5.3%;overflow:hidden;container-type:inline-size;box-shadow:inset 0 -.6em 1.6em rgba(0,40,90,.18);user-select:none;-webkit-user-select:none}',
    '.bk-scene.sea{background:linear-gradient(180deg,#c9efff 0%,#7fd0f5 42%,#3a9ddb 100%)}',
    '.bk-scene.sky{background:linear-gradient(180deg,#fff6d8 0%,#e6f6ff 21%,#9edcf7 22.2%,#58b4e8 60%,#2e88cc 100%)}',
    '.bk-scene.glow{background:radial-gradient(circle at 68% 42%,#fff7c2 0%,#9fe0ff 34%,#3a9ddb 100%)}',
    '.bk-scene.deep{background:linear-gradient(180deg,#5d86c0 0%,#2f5a96 55%,#1d3a6b 100%)}',
    '.bk-scene.sun{background:linear-gradient(180deg,#fff1c9 0%,#bfeaff 38%,#6fc6f0 100%)}',
    '.bk-scene.d1{background:linear-gradient(180deg,#a5d9f5 0%,#5fb0e2 42%,#2b83c4 100%)}.bk-scene.d1::after{filter:brightness(.92)}',
    '.bk-scene.d2{background:linear-gradient(180deg,#7bb6de 0%,#3f86c0 45%,#1f5f9e 100%)}.bk-scene.d2::after{filter:brightness(.8)}',
    '.bk-scene.d3{background:linear-gradient(180deg,#5586b8 0%,#2f6299 45%,#17437a 100%)}.bk-scene.d3::after{filter:brightness(.64)}',
    '.bk-scene.d4{background:linear-gradient(180deg,#355d8e 0%,#1f4271 45%,#0f2a54 100%)}.bk-scene.d4::after{filter:brightness(.48)}',
    '.bk-scene.d5{background:radial-gradient(circle at 80% 46%,#5a93c4 0%,#234a7c 26%,#0e2347 70%,#091833 100%)}.bk-scene.d5::after{filter:brightness(.4)}',
    '.bk-ln .who svg{width:1.25em!important;height:1.25em!important}',
    '.bk-scene::after{content:"";position:absolute;left:-5%;right:-5%;bottom:-6%;height:17%;border-radius:50% 50% 0 0;background:linear-gradient(180deg,#ffe3a3,#f2c674);z-index:1}',
    '.bk-scene.deep::after{background:linear-gradient(180deg,#b9a27a,#8f7a58)}',
    '.bk-it{position:absolute;transform:translate(-50%,-50%);line-height:1;z-index:3;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;filter:drop-shadow(0 .06em .05em rgba(0,40,90,.25))}',
    '.bk-it.fl{animation:bkfloat 3.2s ease-in-out infinite}.bk-it.fl2{animation:bkfloat 2.6s ease-in-out -1s infinite}',
    '@keyframes bkfloat{50%{margin-top:-1.6cqw}}',
    '.bk-it.hid{z-index:4;cursor:pointer}',
    '.bk-scene.find .bk-it.hid::before{content:"";position:absolute;inset:-70%}',
    '.bk-scene.find .bk-it.hid.found{z-index:6;animation:bkfound .6s both}',
    '.bk-scene.find .bk-it.hid.found::after{content:"";position:absolute;inset:-35%;border:.5cqw solid #ffe066;border-radius:50%;box-shadow:0 0 0 .4cqw rgba(255,255,255,.7)}',
    '@keyframes bkfound{50%{transform:translate(-50%,-50%) scale(1.8)}100%{transform:translate(-50%,-50%) scale(1.35)}}',
    '.bk-ttl{position:absolute;left:0;right:0;top:6%;text-align:center;z-index:5;font:700 9cqw/1 Fredoka,var(--font,sans-serif);color:#fff;text-shadow:0 .5cqw 0 #2b6fb0,0 1cqw 2cqw rgba(0,40,90,.35)}',
    '.bk-pno{position:absolute;right:2.2%;bottom:2.5%;z-index:5;font:700 4cqw Fredoka,sans-serif;color:#7a5a20;background:rgba(255,255,255,.75);border-radius:99px;padding:.2em .7em}',
    '.bk-lines{display:flex;flex-direction:column;gap:.45em}',
    '.bk-ln{display:flex;align-items:center;gap:.4em;background:#fff;border-radius:.8em;padding:.25em .6em;box-shadow:0 .12em 0 #d5e2f2;font-family:Fredoka,var(--font,sans-serif);font-weight:700;text-align:left;width:100%}',
    '.bk-ln .who{font-size:1.15em;flex:none}',
    '.bk-ln.twist{background:#fff2c4;box-shadow:0 .12em 0 #f0cf6a}'
  ].join('');
  if (!document.getElementById('bk-css')) { var st = document.createElement('style'); st.id = 'bk-css'; st.textContent = css; document.head.appendChild(st); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  B.esc = esc;
  B.ic = function (e) { return String(e).charAt(0) === '@' ? window.MPJ.art(e.slice(1)) : e; };
  /* 一頁的畫面。opt.find：點小魚；opt.num：顯示頁碼 */
  B.scene = function (pg, opt) {
    opt = opt || {};
    var it = pg.items.map(function (a) {
      var o = a[4] || {}, cls = 'bk-it' + (o.hid ? ' hid' : '') + (o.fl ? ' fl' : '') + (o.fl2 ? ' fl2' : '');
      var tf = (o.flip ? ' scaleX(-1)' : '') + (o.rot ? ' rotate(' + o.rot + 'deg)' : '');
      return '<span class="' + cls + '" style="left:' + a[1] + '%;top:' + a[2] + '%;font-size:' + a[3] + 'cqw;' + (tf ? 'transform:translate(-50%,-50%)' + tf + ';' : '') + (o.z ? 'z-index:' + o.z + ';' : '') + (o.op ? 'opacity:' + o.op + ';' : '') + '" data-s="' + a[3] + '"' + (o.hid ? ' data-hid="1"' : '') + '>' + B.ic(a[0]) + '</span>';
    }).join('');
    return '<div class="bk-scene ' + (pg.bg || 'sea') + (opt.find ? ' find' : '') + '" data-p="' + pg.p + '">' + it +
      (pg.kind === 'cover' ? '<div class="bk-ttl">' + esc(window.MP.BOOK.title) + '</div>' : '') +
      (opt.num ? '<span class="bk-pno">' + pg.p + '</span>' : '') + '</div>';
  };
  /* 這一頁的句子（封面不列） */
  B.lines = function (pg) {
    if (pg.kind === 'cover') return '';
    return '<div class="bk-lines">' + pg.lines.map(function (l) {
      return '<button class="bk-ln' + (pg.kind === 'twist' && l === pg.lines[pg.lines.length - 1] ? ' twist' : '') + '" data-say="' + esc(l[1]) + '"><span class="who">' + B.ic(l[0]) + '</span><span>' + esc(l[1]) + '</span></button>';
    }).join('') + '</div>';
  };
  B.text = function (pg) { return pg.kind === 'cover' ? window.MP.BOOK.title : pg.lines.map(function (l) { return l[1]; }).join(' '); };
  /* 不支援 cqw 的舊瀏覽器：用寬度換算 */
  B.fit = function (root) {
    if (window.CSS && CSS.supports && CSS.supports('width', '1cqw')) return;
    (root || document).querySelectorAll('.bk-scene').forEach(function (s) {
      var w = s.offsetWidth / 100;
      s.querySelectorAll('[data-s]').forEach(function (e) { e.style.fontSize = (e.dataset.s * w) + 'px'; });
    });
  };
})();
