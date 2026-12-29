/* Magic Pages：五本範例電子書（給美術教師參考畫材與構圖）。
   每一本用一種畫材的效果畫成：粉蠟筆排水、色鉛筆描邊、撕貼拓印、廣告顏料平塗、自然物拼貼與海綿蓋印。
   圖全部由程式畫成（沒有使用他人的圖），只示範構圖、留字區、小祕密與笑點；孩子的書一律手繪。
   Copyright © 2026 imacipadtw-lang. All rights reserved. */
(function () {
  var S = (window.MPS = window.MPS || {});
  var W = 800, H = 600, BAND = 486;

  /* ───── 共用的濾鏡與花紋（放在頁面上一次） ───── */
  S.defs = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    '<filter id="fx-wob" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".025" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>' +
    '<filter id="fx-crayon" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.75" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in" result="g"/><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="2" result="w"/><feDisplacementMap in="g" in2="w" scale="6"/></filter>' +
    '<filter id="fx-wash" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="3" seed="11" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.6 -.15" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>' +
    '<filter id="fx-torn" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="3" seed="5" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9" result="d"/><feDropShadow in="d" dx="2" dy="3" stdDeviation="1.6" flood-color="#3a2a10" flood-opacity=".35"/></filter>' +
    '<filter id="fx-brush" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".05 .4" numOctaves="2" seed="9" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3"/></filter>' +
    '<filter id="fx-sponge" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".35" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3 2.1" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>' +
    '<filter id="fx-paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="1"/><feColorMatrix type="matrix" values="0 0 0 0 .45  0 0 0 0 .38  0 0 0 0 .3  0 0 0 .16 0"/></filter>' +
    '<pattern id="pt-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="7" height="7" fill="none"/><line x1="0" y1="0" x2="0" y2="7" stroke="#fff" stroke-width="2.6" opacity=".55"/></pattern>' +
    '<pattern id="pt-dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.4" fill="#fff" opacity=".45"/><circle cx="11" cy="11" r="1.6" fill="#fff" opacity=".35"/></pattern>' +
    '<pattern id="pt-stripe" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)"><rect width="12" height="5" fill="#fff" opacity=".28"/></pattern>' +
    '<pattern id="pt-bark" width="26" height="18" patternUnits="userSpaceOnUse"><path d="M0 9 Q6 3 13 9 T26 9" fill="none" stroke="#000" stroke-width="1.6" opacity=".22"/><path d="M0 16 Q6 11 13 16 T26 16" fill="none" stroke="#fff" stroke-width="1.2" opacity=".25"/></pattern>' +
    '<pattern id="pt-check" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fff" opacity=".22"/><rect x="8" y="8" width="8" height="8" fill="#fff" opacity=".22"/></pattern>' +
    '<radialGradient id="gr-glow"><stop offset="0" stop-color="#fff6b0" stop-opacity=".95"/><stop offset="1" stop-color="#fff6b0" stop-opacity="0"/></radialGradient>' +
    '</defs></svg>';

  /* ───── 小工具 ───── */
  function g(inner, tf, extra) { return '<g' + (tf ? ' transform="' + tf + '"' : '') + (extra || '') + '>' + inner + '</g>'; }
  function c(x, y, r, f, o) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (o || '') + '/>'; }
  function e(x, y, rx, ry, f, o) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + (o || '') + '/>'; }
  function p(d, f, o) { return '<path d="' + d + '" fill="' + f + '"' + (o || '') + '/>'; }
  function r(x, y, w, h, f, rx, o) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + f + '"' + (o || '') + '/>'; }
  function ln(d, col, w) { return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + (w || 4) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  var K = '#2b2b3a'; /* 描邊與眼睛 */
  var OUT = ' stroke="' + K + '" stroke-width="4" stroke-linejoin="round"';

  /* 表情：mood ＝ happy｜sad｜wow｜tired｜scared｜excited｜calm */
  function face(m, x, y, s) {
    s = s || 1; var dx = 11 * s, ey = y - 3 * s, out = '';
    if (m === 'happy' || m === 'excited') out += ln('M' + (x - dx - 5 * s) + ' ' + ey + ' q5 -7 10 0', K, 3.4) + ln('M' + (x + dx - 5 * s) + ' ' + ey + ' q5 -7 10 0', K, 3.4);
    else if (m === 'tired') out += ln('M' + (x - dx - 5 * s) + ' ' + ey + ' h10', K, 3.4) + ln('M' + (x + dx - 5 * s) + ' ' + ey + ' h10', K, 3.4);
    else if (m === 'wow' || m === 'scared') out += c(x - dx, ey, 6.5 * s, '#fff', OUT.replace('4', '2.5')) + c(x + dx, ey, 6.5 * s, '#fff', OUT.replace('4', '2.5')) + c(x - dx, ey, 3 * s, K) + c(x + dx, ey, 3 * s, K);
    else out += c(x - dx, ey, 4 * s, K) + c(x + dx, ey, 4 * s, K) + c(x - dx + 1.5, ey - 1.5, 1.3 * s, '#fff') + c(x + dx + 1.5, ey - 1.5, 1.3 * s, '#fff');
    var my = y + 9 * s;
    if (m === 'happy' || m === 'calm') out += ln('M' + (x - 7 * s) + ' ' + my + ' q' + 7 * s + ' ' + 7 * s + ' ' + 14 * s + ' 0', K, 3.2);
    else if (m === 'excited') out += p('M' + (x - 9 * s) + ' ' + my + ' q' + 9 * s + ' ' + 14 * s + ' ' + 18 * s + ' 0 z', '#e8546b', OUT.replace('4', '2.5'));
    else if (m === 'sad') out += ln('M' + (x - 7 * s) + ' ' + (my + 5 * s) + ' q' + 7 * s + ' -' + 7 * s + ' ' + 14 * s + ' 0', K, 3.2) + p('M' + (x + dx + 2) + ' ' + (ey + 6) + ' q4 8 0 12 q-4 -4 0 -12z', '#5bb8ff');
    else if (m === 'wow') out += e(x, my + 2 * s, 5 * s, 7 * s, K);
    else if (m === 'scared') out += ln('M' + (x - 9 * s) + ' ' + (my + 2) + ' l4 -3 l4 3 l4 -3 l4 3', K, 3);
    else if (m === 'tired') out += e(x, my + 2, 4 * s, 3 * s, K);
    out += e(x - 19 * s, y + 4 * s, 6 * s, 3.5 * s, '#ff8fa3', ' opacity=".55"') + e(x + 19 * s, y + 4 * s, 6 * s, 3.5 * s, '#ff8fa3', ' opacity=".55"');
    return out;
  }

  /* ───── 角色（用基本形狀組成，像營隊「形狀變動物」的做法）。原點在腳底中間 ───── */
  var HERO = {
    bird: function (m, col) { col = col || '#ff9f1c'; return p('M-46 -48 l-26 -14 l6 28z', col, OUT) + e(0, -48, 44, 38, col, OUT) + e(8, -38, 26, 20, '#ffe8b3') + e(-14, -50, 22, 13, '#e8790c', OUT + ' transform="rotate(-20 -14 -50)"') + p('M40 -58 l26 8 l-26 9z', '#ffc233', OUT) + face(m, 18, -60, .9) + ln('M-8 -12 v12 M8 -12 v12', '#e8790c', 4); },
    bear: function (m, col) { col = col || '#a0673e'; return e(0, -55, 50, 56, col, OUT) + e(0, -44, 30, 32, '#e2b98d') + c(-30, -152, 15, col, OUT) + c(30, -152, 15, col, OUT) + c(-30, -152, 7, '#e2b98d') + c(30, -152, 7, '#e2b98d') + c(0, -118, 40, col, OUT) + e(0, -104, 18, 13, '#e2b98d') + e(0, -110, 6, 4.5, K) + face(m, 0, -122, 1) + e(-44, -66, 12, 26, col, OUT + ' transform="rotate(25 -44 -66)"') + e(44, -66, 12, 26, col, OUT + ' transform="rotate(-25 44 -66)"') + e(-22, -4, 18, 9, col, OUT) + e(22, -4, 18, 9, col, OUT); },
    turtle: function (m, col) { col = col || '#3fae5a'; return e(-40, -10, 14, 9, '#9bd16b', OUT) + e(40, -10, 14, 9, '#9bd16b', OUT) + c(64, -40, 22, '#9bd16b', OUT) + face(m, 70, -44, .8) + p('M-60 -14 a60 52 0 0 1 120 0z', col, OUT) + c(-24, -34, 9, '#2c8a45') + c(6, -44, 9, '#2c8a45') + c(32, -30, 9, '#2c8a45') + ln('M-60 -14 h120', K, 4); },
    rabbit: function (m, col) { col = col || '#f4f1ea'; return e(-16, -150, 11, 34, col, OUT + ' transform="rotate(-10 -16 -150)"') + e(16, -150, 11, 34, col, OUT + ' transform="rotate(10 16 -150)"') + e(-16, -150, 5, 24, '#ffb3c2', ' transform="rotate(-10 -16 -150)"') + e(16, -150, 5, 24, '#ffb3c2', ' transform="rotate(10 16 -150)"') + e(0, -48, 38, 48, col, OUT) + c(0, -108, 33, col, OUT) + e(0, -98, 4, 3, '#ff7f9c') + face(m, 0, -110, .9) + c(36, -30, 11, '#fff', OUT) + e(-16, -4, 16, 8, col, OUT) + e(16, -4, 16, 8, col, OUT); },
    elephant: function (m, col) { col = col || '#8fa3bf'; var tr = 'M12 -100 q36 10 30 50 q-2 16 14 14'; return r(-46, -40, 22, 40, col, 6, OUT) + r(24, -40, 22, 40, col, 6, OUT) + e(-6, -62, 66, 50, col, OUT) + ln(tr, K, 27) + ln(tr, col, 19) + e(-50, -112, 38, 44, '#b5c4d9', OUT) + e(-50, -112, 22, 28, '#ffc2cf', ' opacity=".7"') + c(-6, -118, 40, col, OUT) + face(m, -8, -126, .9); },
    monkey: function (m, col) { col = col || '#b5773f'; return ln('M30 -30 q40 -10 30 -50 q-6 -20 -20 -10', K, 14) + ln('M30 -30 q40 -10 30 -50 q-6 -20 -20 -10', col, 8) + e(0, -40, 30, 38, col, OUT) + c(-34, -102, 12, '#f0c9a0', OUT) + c(34, -102, 12, '#f0c9a0', OUT) + c(0, -98, 32, col, OUT) + e(0, -92, 23, 20, '#f0c9a0') + face(m, 0, -98, .8); },
    fish: function (m, col) { col = col || '#ff6b6b'; return p('M-34 0 l-22 -18 v36z', col, OUT) + e(0, 0, 36, 22, col, OUT) + ln('M-6 -16 q6 16 0 32', '#fff', 3) + face(m, 16, -4, .55); },
    owl: function (m) { return e(0, -46, 36, 44, '#8a6a4a', OUT) + p('M-30 -80 l8 -20 l14 14z', '#8a6a4a', OUT) + p('M30 -80 l-8 -20 l-14 14z', '#8a6a4a', OUT) + e(0, -40, 22, 26, '#d8c29d') + c(-13, -66, 12, '#fff', OUT.replace('4', '3')) + c(13, -66, 12, '#fff', OUT.replace('4', '3')) + c(-13, -66, 5, K) + c(13, -66, 5, K) + p('M-5 -54 l5 9 l5 -9z', '#ffb020'); }
  };
  function hero(k, x, y, s, m, flip, col) { return g(HERO[k](m || 'calm', col), 'translate(' + x + ' ' + y + ') scale(' + (flip ? -s : s) + ' ' + s + ')'); }

  /* ───── 東西 ───── */
  var OBJ = {
    tree: function (col) { col = col || '#55b74e'; return r(-12, -70, 24, 70, '#8a5a35', 4, OUT) + c(0, -110, 52, col, OUT) + c(-42, -84, 32, col, OUT) + c(42, -84, 32, col, OUT) + c(-18, -120, 9, '#ff6b81') + c(22, -96, 9, '#ff6b81'); },
    flower: function (col) { col = col || '#ff7fb0'; var pet = ''; for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3; pet += c(Math.cos(a) * 18, -70 + Math.sin(a) * 18, 13, col, OUT.replace('4', '3')); } return ln('M0 0 v-60', '#3d9b4a', 6) + e(-14, -28, 14, 7, '#55b74e', OUT.replace('4', '2.5') + ' transform="rotate(-30 -14 -28)"') + pet + c(0, -70, 11, '#ffd23f', OUT.replace('4', '3')); },
    cloud: function () { return c(-36, -10, 26, '#fff', OUT) + c(0, -26, 34, '#fff', OUT) + c(38, -10, 26, '#fff', OUT) + r(-60, -10, 120, 24, '#fff', 12) + ln('M-58 14 h116', K, 4); },
    sun: function () { var rays = ''; for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5; rays += ln('M' + Math.cos(a) * 46 + ' ' + Math.sin(a) * 46 + ' L' + Math.cos(a) * 64 + ' ' + Math.sin(a) * 64, '#ffb703', 7); } return rays + c(0, 0, 38, '#ffd23f', OUT); },
    moon: function (m) { return p('M10 -40 a42 42 0 1 0 30 70 a34 34 0 1 1 -30 -70z', '#ffe7a0', OUT) + (m ? face(m, 4, 2, .55) : ''); },
    bottle: function (col) { col = col || '#8fd3f4'; return r(-14, -62, 28, 62, col, 9, OUT + ' opacity=".95"') + r(-7, -80, 14, 20, col, 4, OUT) + r(-9, -90, 18, 10, '#ff6b6b', 3, OUT) + r(-10, -46, 20, 14, '#fff', 3, ' opacity=".8"'); },
    bag: function (col) { col = col || '#f7f7f2'; return p('M-30 0 l6 -58 h48 l6 58z', col, OUT) + ln('M-14 -58 q14 -30 28 0', K, 4) + p('M-18 -36 h36', 'none', ' stroke="#ff9fb2" stroke-width="5"'); },
    paper: function () { return p('M-30 -6 l10 -34 l22 8 l18 -12 l14 28 l-8 20 l-26 4z', '#fff', OUT) + ln('M-16 -24 l24 6 M-12 -12 l20 4', '#9aa7c2', 3); },
    bike: function (col) { col = col || '#ff5d8f'; return c(-40, -26, 24, 'none', OUT) + c(40, -26, 24, 'none', OUT) + ln('M-40 -26 L-6 -26 L14 -60 L-20 -60 Z M14 -60 L40 -26 M-20 -60 l-6 -14 h14 M14 -60 l4 -16 h12', col, 6); },
    bus: function (col) { col = col || '#ffc233'; return r(-90, -96, 180, 84, col, 18, OUT) + r(-74, -82, 36, 30, '#bfe9ff', 6, OUT.replace('4', '3')) + r(-30, -82, 36, 30, '#bfe9ff', 6, OUT.replace('4', '3')) + r(14, -82, 36, 30, '#bfe9ff', 6, OUT.replace('4', '3')) + r(58, -82, 22, 52, '#bfe9ff', 6, OUT.replace('4', '3')) + c(-52, -10, 16, '#555', OUT) + c(52, -10, 16, '#555', OUT); },
    lamp: function (on) { return (on ? c(0, -150, 70, 'url(#gr-glow)') : '') + r(-5, -140, 10, 140, '#556', 3, OUT) + p('M-24 -138 h48 l-10 -26 h-28z', '#556', OUT) + c(0, -134, 12, on ? '#fff2a0' : '#9aa3b8', OUT.replace('4', '3')); },
    house: function (col, wcol) { col = col || '#ff9b85'; return r(-50, -100, 100, 100, col, 4, OUT) + r(-34, -80, 24, 24, wcol || '#fff2b0', 3, OUT.replace('4', '3')) + r(10, -80, 24, 24, wcol || '#fff2b0', 3, OUT.replace('4', '3')) + r(-12, -40, 24, 40, '#8a5a35', 3, OUT.replace('4', '3')); },
    crab: function () { return e(0, -10, 16, 11, '#ff5a3c', OUT.replace('4', '2.5')) + c(-20, -22, 6, '#ff5a3c', OUT.replace('4', '2.5')) + c(20, -22, 6, '#ff5a3c', OUT.replace('4', '2.5')) + c(-5, -16, 2, K) + c(5, -16, 2, K); },
    star: function (col) { return p('M0 -18 L5 -6 L18 -6 L8 2 L12 15 L0 7 L-12 15 L-8 2 L-18 -6 L-5 -6 Z', col || '#ffe066', OUT.replace('4', '2.5')); },
    seaweed: function () { return ln('M0 0 q-14 -30 0 -60 q14 -30 0 -60', '#2fa36b', 12) + ln('M24 0 q12 -24 0 -48 q-12 -24 0 -48', '#43c27f', 10); },
    plate: function () { return e(0, 0, 54, 14, '#fff', OUT) + e(0, -2, 34, 7, '#eef2f7'); },
    sapling: function () { return r(-16, -26, 32, 26, '#c97b4a', 5, OUT) + ln('M0 -26 v-40', '#3d9b4a', 6) + e(-14, -62, 16, 9, '#55b74e', OUT.replace('4', '3') + ' transform="rotate(-30 -14 -62)"') + e(14, -54, 16, 9, '#55b74e', OUT.replace('4', '3') + ' transform="rotate(30 14 -54)"'); },
    leaf: function (col) { col = col || '#7cbf4a'; return p('M0 0 C-26 -20 -24 -62 0 -86 C24 -62 26 -20 0 0z', col, ' stroke="#3f6b23" stroke-width="2.5"') + ln('M0 -4 V-78 M0 -24 l-12 -10 M0 -40 l12 -10 M0 -56 l-10 -9', '#3f6b23', 2.2); },
    trashMonster: function () { return p('M-110 0 q-10 -90 40 -120 q40 -40 80 -10 q60 -10 70 60 q20 40 10 70z', '#7a8a6a', OUT) + g(OBJ.bottle('#9be0c0'), 'translate(-60 -60) rotate(-25)') + g(OBJ.bag('#ffe9f0'), 'translate(40 -70) rotate(15) scale(.9)') + g(OBJ.paper(), 'translate(-10 -110) scale(.9)') + c(-30, -70, 18, '#fff', OUT) + c(26, -74, 18, '#fff', OUT) + c(-26, -68, 8, K) + c(30, -72, 8, K) + p('M-40 -30 q40 30 80 0 q-40 12 -80 0z', '#5a2a2a', OUT.replace('4', '3')) + r(-18, -28, 10, 10, '#fff', 2) + r(8, -28, 10, 10, '#fff', 2); }
  };
  function obj(k, x, y, s, a, rot) { return g(OBJ[k](a), 'translate(' + x + ' ' + y + ')' + (rot ? ' rotate(' + rot + ')' : '') + ' scale(' + s + ')'); }

  /* ───── 背景 ───── */
  var BG = {
    park: function (st) { return r(0, 0, W, H, st === 'pencil' ? '#d9f0ff' : '#bfe6ff') + p('M0 380 Q200 320 400 360 T800 340 V600 H0z', '#8fd36b') + p('M0 430 Q260 400 520 430 T800 420 V600 H0z', '#6cc24a'); },
    forest: function (st) { var t = ''; for (var i = 0; i < 9; i++) t += p('M' + (i * 100 - 20) + ' 380 l50 -150 l50 150z', i % 2 ? '#5aa860' : '#4b9a54', ' opacity=".55"'); return r(0, 0, W, H, '#dff4ff') + t + p('M0 380 Q400 350 800 380 V600 H0z', '#8bcf6a') + p('M470 600 Q520 400 800 376 V600z', '#7cc4ec'); },
    sea: function () { return r(0, 0, W, H, '#7fcff3') + r(0, 0, W, 70, '#c9efff') + p('M0 70 q50 -16 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 V90 H0z', '#fff', ' opacity=".6"') + p('M0 440 Q200 410 420 440 T800 430 V600 H0z', '#f3d38a'); },
    city: function () { var b = ''; [['#9db7e8', 40, 160], ['#c3a4e8', 150, 210], ['#ffb3a7', 260, 140], ['#a6dcc5', 560, 190], ['#ffd59e', 680, 150]].forEach(function (a) { b += r(a[1], 380 - a[2], 96, a[2], a[0], 4, ' opacity=".85"'); for (var y = 380 - a[2] + 18; y < 360; y += 34) b += r(a[1] + 16, y, 22, 18, '#fff', 3, ' opacity=".8"') + r(a[1] + 58, y, 22, 18, '#fff', 3, ' opacity=".8"'); }); return r(0, 0, W, H, '#cfeaff') + b + r(0, 380, W, 220, '#b7c0cc') + r(0, 380, W, 16, '#e6e6e6') + ln('M0 480 h80 M140 480 h80 M280 480 h80 M420 480 h80 M560 480 h80 M700 480 h80', '#fff', 8); },
    night: function () { var s = ''; [[80, 60], [190, 120], [300, 50], [520, 90], [640, 40], [730, 130], [420, 150]].forEach(function (a, i) { s += g(OBJ.star(i % 2 ? '#ffe066' : '#fff6c2'), 'translate(' + a[0] + ' ' + a[1] + ') scale(' + (i % 3 ? .8 : 1.1) + ')'); }); return r(0, 0, W, H, '#1f2b5c') + r(0, 0, W, 260, '#2a3a78', 0, ' opacity=".6"') + s + p('M0 410 Q300 370 560 400 T800 390 V600 H0z', '#2f6b4a'); }
  };

  /* ───── 五種畫材的外觀 ───── */
  S.STYLES = {
    crayon: { zh: '粉蠟筆＋排水', bgFx: 'fx-wash', fx: 'fx-crayon', over: '' },
    pencil: { zh: '色鉛筆＋黑筆描邊', bgFx: '', fx: 'fx-wob', over: 'hatch' },
    collage: { zh: '撕貼＋紋理拓印', bgFx: 'fx-torn', fx: 'fx-torn', over: 'tex' },
    tempera: { zh: '廣告顏料平塗', bgFx: 'fx-brush', fx: 'fx-brush', over: '' },
    nature: { zh: '自然物拼貼＋海綿蓋印', bgFx: '', fx: 'fx-wob', over: '' }
  };
  function paint(st, bgSvg, fgSvg, extra) {
    var S0 = S.STYLES[st], out = '';
    out += r(0, 0, W, H, st === 'nature' ? '#1f2b5c' : '#fffdf6');
    out += g(bgSvg, '', S0.bgFx ? ' filter="url(#' + S0.bgFx + ')"' : '');
    if (st === 'crayon') out += g(ln('M30 40 q20 -12 40 0 t40 0 M640 70 q16 -10 32 0 t32 0 M90 300 l14 -14 M120 300 l14 -14 M700 260 l10 -10 M730 262 l10 -10', '#ffffff', 6), '', ' filter="url(#fx-crayon)" opacity=".9"');
    out += g(fgSvg, '', S0.fx ? ' filter="url(#' + S0.fx + ')"' : '');
    if (S0.over === 'hatch') out += g(fgSvg, '', ' class="ov-hatch"');
    if (S0.over === 'tex') out += g(fgSvg, '', ' class="ov-tex" filter="url(#fx-torn)"');
    if (extra) out += extra;
    out += r(0, 0, W, H, '#000', 0, ' filter="url(#fx-paper)" opacity=".9" style="mix-blend-mode:multiply" pointer-events="none"');
    return out;
  }
  /* 留字區（排版時才放字，原畫不寫字） */
  function band(lines, big) {
    var out = r(0, BAND, W, H - BAND, '#ffffff', 0, ' opacity=".94"') + ln('M0 ' + BAND + ' H' + W, '#e3e6ef', 2);
    var n = lines.length, fs = big ? 52 : n > 1 ? 34 : 38, y0 = BAND + (H - BAND) / 2 - (n - 1) * fs * .62;
    lines.forEach(function (t, i) { out += '<text x="400" y="' + (y0 + i * fs * 1.24 + fs * .36) + '" text-anchor="middle" font-size="' + fs + '" font-weight="700" fill="' + (t.tw ? '#e8546b' : '#2b3f6b') + '" font-family="Fredoka, Nunito, \'Arial Rounded MT Bold\', \'Noto Sans TC\', sans-serif">' + esc(t.t || t) + '</text>'; });
    return out;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  S.esc = esc;
  function title(t, col) { return '<text x="400" y="96" text-anchor="middle" font-size="64" font-weight="800" fill="' + (col || '#fff') + '" stroke="#2b3f6b" stroke-width="10" paint-order="stroke" font-family="Fredoka, Nunito, \'Arial Rounded MT Bold\', sans-serif">' + esc(t) + '</text>'; }

  /* ───── 五本書 ───── */
  S.BOOKS = [
    { k: 'bird', title: 'What Do You See?', zh: '你看到什麼？', st: 'crayon', hero: 'bird', sdg: [15], pat: 'What do you see? — I see a ___.', fresh: [],
      story: '小鳥一路飛、一路說它看到了什麼，卻一直沒發現：每一頁都有一隻大象躲在後面。第 7 頁小鳥終於看到大象，第 8 頁兩個一起種樹，問讀者：你看到什麼？',
      mats: [['厚畫紙', 'A4 橫式，220 磅以上（顏料刷上去不皺）'], ['粉蠟筆 24 色', '要有白色：白蠟筆畫雲邊、星星，刷顏料後才會浮出來'], ['廣告顏料（加水調淡）', '天空藍、草地綠兩色就夠；調得像茶一樣淡'], ['大號平刷', '一筆刷過整個背景，刷一次就好'], ['調色盤、筆洗、抹布', '每桌一組'], ['報紙或塑膠墊', '墊在桌上，刷顏料會超出紙'], ['2B 鉛筆、軟橡皮', '打稿要輕'], ['黑色防水簽字筆', '乾了以後再描眼睛']],
      steps: ['鉛筆輕輕打稿（主角放大）', '粉蠟筆用力塗滿主角與東西，塗得厚才擋得住顏料', '白色蠟筆畫雲邊、光線、小星星', '整張刷一層淡顏料，蠟筆的地方會把顏料「推」開', '完全乾了再用黑筆描眼睛和嘴巴'],
      tips: ['蠟筆塗太淡，顏料會蓋過去；請孩子「塗到手指覺得滑」', '顏料太濃會蓋住蠟筆，先在小紙片上試', '翻拍時蠟筆會反光，燈從斜上方照、不要正對'],
      pages: [
        { bg: 'park', fg: function () { return hero('bird', 400, 380, 1.5, 'happy') + obj('tree', 640, 470, 1, '#55b74e') + hero('elephant', 150, 480, .8, 'calm'); }, cover: 1, lines: ['by 小作家的名字'], note: ['封面', '主角大大的放中間；書名留在上方空白處。大象已經躲在左下角：封面就埋下小祕密。'] },
        { bg: 'park', fg: function () { return hero('elephant', 700, 470, .85, 'calm', true) + obj('tree', 590, 470, 1.25) + hero('bird', 250, 300, 1, 'happy'); }, lines: ['What do you see?', 'I see a tree.'], note: ['讀者知道、主角不知道', '大象躲在樹後面，只露出鼻子和耳朵。小鳥沒看到，讀者看到了，會忍不住大喊。'] },
        { bg: 'park', fg: function () { return hero('elephant', 520, 470, .85, 'calm', true) + obj('flower', 560, 480, 1.7, '#ff7fb0') + obj('flower', 470, 480, 1.3, '#ffa63d') + hero('bird', 230, 280, 1, 'happy', false, '#ff9f1c'); }, lines: ['What do you see?', 'I see a flower.'], note: ['誇張', '大象躲在小小的花後面，根本躲不住：大的東西躲在小的東西後面最好笑。'] },
        { bg: 'park', fg: function () { return obj('cloud', 560, 170, 1.9) + hero('elephant', 560, 210, .6, 'calm') + hero('bird', 250, 330, 1, 'wow'); }, lines: ['What do you see?', 'I see a cloud.'], note: ['三次再打破', '第三次了，大象竟然在雲上。重複的句子不變，只有圖越來越離譜。'] },
        { bg: 'park', fg: function () { return hero('elephant', 610, 470, .85, 'calm', true) + hero('rabbit', 520, 470, 1.3, 'happy') + hero('bird', 220, 300, 1, 'happy'); }, lines: ['What do you see?', 'I see a rabbit.'], note: ['角色表情', '兔子知道大象在後面，對讀者眨眼。眉毛和嘴巴就能說話，不用多一個字。'] },
        { bg: 'park', fg: function () { return hero('turtle', 420, 470, 1.4, 'calm') + hero('bird', 220, 290, 1, 'happy') + g(hero('elephant', 0, 0, .9, 'calm'), 'translate(830 470)'); }, lines: ['What do you see?', 'I see a turtle.'], note: ['翻頁的停頓', '大象只露出半個身體在右邊，好像要走進下一頁。右邊露出一角，讀者就想翻頁。'] },
        { bg: 'park', fg: function () { return hero('elephant', 470, 470, 1.9, 'excited') + hero('bird', 200, 260, 1.1, 'wow'); }, lines: [{ t: 'I see an ELEPHANT!', tw: 1 }], note: ['第 7 頁：轉折', '整頁只有大象，主角放到最大。前面每一頁都藏著它，讀者一翻開就「哇」。'] },
        { bg: 'park', fg: function () { return obj('sapling', 420, 470, 1.6) + hero('elephant', 600, 470, 1, 'happy') + hero('bird', 260, 430, .9, 'happy'); }, lines: ['What do you see?'], note: ['第 8 頁：問讀者', '兩個角色一起種樹，看著讀者。結尾用問句，讓讀者說出自己看到的（SDG 15）。'] }
      ] },
    { k: 'bear', title: 'How Do You Feel?', zh: '你覺得怎麼樣？', st: 'pencil', hero: 'bear', sdg: [6, 14], pat: 'How do you feel? — I feel ___.', fresh: [],
      story: '小熊一整天心情一直變：開心、興奮、肚子餓、口渴、好累；第 7 頁到海邊想喝水，卻看到海裡都是瓶子，第一次說 I feel sad.。第 8 頁問讀者：你覺得怎麼樣？可以幫忙嗎？',
      mats: [['厚畫紙（細紋）', 'A4 橫式，220 磅以上；細紋紙色鉛筆比較好上色'], ['色鉛筆 24 色', '塗的時候要用力、往同一個方向；淡淡的掃描會不見'], ['2B 鉛筆、軟橡皮', '打稿要輕，描邊後擦乾淨'], ['防水黑色簽字筆 0.5 與 0.8', '粗的描外框、細的畫表情；等墨水乾了再上色'], ['英雄描版', '用卡紙剪一個小熊的外形，每一頁沿著描，角色才會一樣大'], ['削鉛筆機', '每桌一個']],
      steps: ['用描版把小熊描在每一頁同一個位置', '鉛筆補上表情和背景', '0.8 黑筆描外框、0.5 畫眼睛嘴巴', '色鉛筆用力塗滿，從淺色塗到深色', '最後擦掉鉛筆線'],
      tips: ['表情是這本的重點：眉毛、嘴巴每一頁都不一樣', '空白處不要留太多，色鉛筆要塗滿', '掃描或翻拍前，用衛生紙把色鉛筆屑擦掉'],
      pages: [
        { bg: 'forest', fg: function () { return hero('bear', 400, 470, 1.55, 'happy') + hero('bird', 640, 200, .5, 'happy'); }, cover: 1, lines: ['by 小作家的名字'], note: ['封面', '小熊在中間、看著讀者。小鳥是這本的小祕密，從封面就跟著小熊。'] },
        { bg: 'forest', fg: function () { return hero('bear', 300, 470, 1.25, 'happy') + obj('flower', 520, 470, 1.4) + obj('flower', 600, 470, 1.1, '#ffd23f') + hero('bird', 680, 280, .45, 'happy'); }, lines: ['How do you feel?', 'I feel happy.'], note: ['魔法句第 1 次', '小熊固定在左邊，每一頁換旁邊的東西。讀者很快就知道「下一頁換什麼」。'] },
        { bg: 'forest', fg: function () { return g(hero('bear', 0, 0, 1.25, 'excited'), 'translate(300 420) rotate(-8)') + ln('M240 470 q-20 20 -40 10 M360 470 q20 20 40 10', '#9aa7c2', 4) + hero('bird', 120, 200, .45, 'excited'); }, lines: ['How do you feel?', 'I feel excited.'], note: ['動作線', '小熊跳起來，腳下畫兩條動作線。小鳥也跟著跳：讀者會開始找小鳥。'] },
        { bg: 'forest', fg: function () { return hero('bear', 300, 470, 1.25, 'sad') + obj('plate', 520, 460, 1.3) + '<text x="200" y="230" font-size="40" font-weight="800" fill="#e8546b" font-family="Fredoka, sans-serif">Grrr…</text>' + hero('bird', 560, 420, .45, 'wow'); }, lines: ['How do you feel?', 'I feel hungry.'], note: ['狀聲詞與大字', '空盤子旁邊寫一個 Grrr…（肚子叫）。狀聲詞是好笑又不用新句型的小魔法字。'] },
        { bg: 'forest', fg: function () { return hero('bear', 300, 470, 1.25, 'tired') + ln('M380 300 q30 -20 60 0', '#9aa7c2', 4) + hero('bird', 470, 260, .45, 'calm'); }, lines: ['How do you feel?', 'I feel thirsty.'], note: ['角色表情', '舌頭、垂下的眼睛就說明口渴。這一頁小熊開始往右看：右下角露出一點藍色的海。'] },
        { bg: 'forest', fg: function () { return hero('bear', 360, 470, 1.25, 'tired', true) + '<text x="470" y="250" font-size="44" font-weight="800" fill="#5b8cff" font-family="Fredoka, sans-serif">Zzz…</text>' + hero('bird', 300, 260, .45, 'tired'); }, lines: ['How do you feel?', 'I feel tired.'], note: ['為轉折鋪路', '連小鳥都睡著了。第 6 頁慢下來，第 7 頁的轉折會更明顯。'] },
        { bg: 'forest', fg: function () { var b = ''; [[600, 440], [650, 420], [700, 450], [745, 418], [770, 462], [640, 470]].forEach(function (a, i) { b += obj('bottle', a[0], a[1], .7, i % 2 ? '#8fd3f4' : '#bde8c8', i * 25 - 40); }); return b + hero('bear', 300, 470, 1.35, 'sad') + hero('bird', 200, 230, .45, 'sad'); }, lines: [{ t: 'I feel sad.', tw: 1 }], note: ['第 7 頁：情感轉折', '前面都是好心情，這一頁突然難過：海裡都是瓶子。顏色變暗、留白變少。'] },
        { bg: 'forest', fg: function () { return hero('bear', 400, 470, 1.5, 'calm') + obj('bag', 540, 470, 1.2) + hero('bird', 260, 420, .5, 'happy'); }, lines: ['How do you feel?', 'Can you help?'], note: ['第 8 頁：問讀者', '小熊拿著袋子看著讀者。最後一頁問讀者的心情，也邀請讀者行動（SDG 6、14）。'] }
      ] },
    { k: 'turtle', title: 'Oh No, Turtle!', zh: '糟了，小烏龜！', st: 'collage', hero: 'turtle', sdg: [14, 12], pat: 'Oh no! ___ in the sea!', fresh: ['yes'],
      story: '小烏龜在海裡游，一頁比一頁誇張：瓶子、袋子、紙，接著連腳踏車、公車都掉進海裡。第 7 頁角色反轉：小烏龜和朋友把東西撿起來，Oh yes! A clean sea!。第 8 頁回到公園：輪到讀者了。',
      mats: [['色紙、圖畫紙（素色）', '藍、綠、黃、紅幾種就夠；只用素色紙'], ['紋理紙', 'Day 1 校園拓印的樹皮、葉脈、地磚紙，剪下來當烏龜殼、沙子'], ['口紅膠', '每人一支；要整片抹平，掃描才不會有陰影'], ['兒童安全剪刀', '細的地方才剪，其他用撕的'], ['厚畫紙（當底）', 'A4 橫式，220 磅以上'], ['黑色簽字筆', '最後畫眼睛']],
      steps: ['先撕大塊的海和沙子，貼滿整張底紙', '撕出主角（烏龜殼用拓印紙）', '撕小東西：瓶子、袋子、公車', '先排好不要黏，拍一張照片確認構圖，再黏', '黑筆畫眼睛和表情'],
      tips: ['撕的邊緣比剪的有趣，也比較快', '不要用印有圖案的雜誌、包裝紙（別人的圖，出版會有著作權問題）', '紙不要疊太多層，掃描會有陰影；貼完壓一下書'],
      pages: [
        { bg: 'sea', fg: function () { return hero('turtle', 400, 400, 2.1, 'happy') + obj('crab', 120, 470, 1.1) + obj('seaweed', 700, 470, 1.3); }, cover: 1, lines: ['by 小作家的名字'], note: ['封面', '烏龜殼用拓印的紋理紙撕成。小螃蟹是小祕密，每一頁都藏在不一樣的地方。'] },
        { bg: 'sea', fg: function () { return hero('turtle', 260, 380, 1.3, 'wow') + obj('bottle', 520, 360, 1.2, '#8fd3f4', -20) + obj('bottle', 600, 400, 1, '#bde8c8', 30) + obj('crab', 700, 470, .9); }, lines: [{ t: 'Oh no!' }, 'Bottles in the sea!'], note: ['魔法句第 1 次', '烏龜固定在左邊、看著右邊。東西放在右邊，眼睛跟著看過去。'] },
        { bg: 'sea', fg: function () { return hero('turtle', 260, 380, 1.3, 'wow') + obj('bag', 520, 330, 1.2, '#fff', -10) + obj('bag', 620, 390, 1, '#ffe9f0', 20) + obj('crab', 360, 470, .9); }, lines: [{ t: 'Oh no!' }, 'Bags in the sea!'], note: ['小祕密', '螃蟹換了位置，跑到烏龜腳邊。讀者每一頁都會先找螃蟹。'] },
        { bg: 'sea', fg: function () { return hero('turtle', 260, 380, 1.3, 'scared') + obj('paper', 520, 320, 1.4) + obj('paper', 640, 380, 1.1) + obj('paper', 470, 420, .9) + obj('crab', 740, 200, .9); }, lines: [{ t: 'Oh no!' }, 'Paper in the sea!'], note: ['三次', '第三次了，讀者已經會跟著說 Oh no!。下一頁要開始誇張。'] },
        { bg: 'sea', fg: function () { return hero('turtle', 240, 380, 1.3, 'scared') + obj('bike', 560, 400, 1.6, '#ff5d8f', -12) + obj('crab', 560, 470, .9); }, lines: [{ t: 'Oh no!' }, 'Bikes in the sea!'], note: ['誇張', '海裡竟然有腳踏車！句型不變，東西越來越不可能，孩子會笑出來。'] },
        { bg: 'sea', fg: function () { return hero('turtle', 200, 380, 1.1, 'scared') + obj('bus', 600, 400, 1.6, '#ffc233', -8) + obj('crab', 360, 160, .8); }, lines: [{ t: 'Oh no!' }, 'A bus in the sea!'], note: ['翻頁的停頓', '公車大到超出右邊的頁面。第 6 頁最誇張，讀者會想：還能更糟嗎？'] },
        { bg: 'sea', fg: function () { return hero('turtle', 280, 400, 1.4, 'excited') + hero('fish', 470, 300, 1.2, 'happy') + hero('fish', 600, 360, 1, 'happy', true, '#ffa63d') + obj('bag', 360, 250, .8) + obj('crab', 650, 470, 1); }, lines: [{ t: 'Oh yes! A clean sea!', tw: 1 }], note: ['第 7 頁：角色反轉', '一直說 Oh no 的烏龜，第一次說 Oh yes!。烏龜和魚把袋子撿起來，海變乾淨了。'] },
        { bg: 'park', fg: function () { return obj('tree', 640, 470, 1) + obj('bottle', 420, 470, .8, '#8fd3f4', 70) + obj('paper', 500, 470, .8) + hero('turtle', 260, 470, 1.2, 'calm') + obj('crab', 120, 470, .9); }, lines: ['Oh no! Trash in the park!', 'Can you help?'], note: ['第 8 頁：回呼', '回到讀者身邊的公園，同樣的句子，換成問讀者。讀完書就想去撿垃圾（SDG 14、12）。'] }
      ] },
    { k: 'rabbit', title: "Let's Go, Rabbit!", zh: '出發吧，小兔子！', st: 'tempera', hero: 'rabbit', sdg: [11, 13], pat: "Let's ___! — OK!", fresh: ['sleep'],
      story: '小兔子在城市裡一直提議：走路、騎腳踏車、撿垃圾、種樹、關燈，小猴子每一頁都躲在旁邊學它的動作。第 7 頁大家都睡著了，只有小猴子醒著。第 8 頁小兔子問讀者：你可以做什麼？',
      mats: [['廣告顏料 12 色', '顏色鮮豔、蓋得住，掃描最漂亮'], ['平頭筆與圓頭筆', '大號塗背景、中號塗主角、小號點眼睛'], ['調色盤、筆洗、抹布', '每桌一組；洗筆水常換'], ['厚畫紙', 'A4 橫式，220 磅以上，最好 300 磅（顏料多不會皺）'], ['黑色粗簽字筆或黑色顏料', '全部乾了以後描外框'], ['晾乾夾繩與報紙', '一頁畫完就晾，乾了才能疊']],
      steps: ['鉛筆輕輕打稿', '先塗最大的面：天空、馬路', '乾了再塗大樓、主角（由淺到深）', '最後點窗戶、眼睛、亮點', '全部乾了再用黑筆描外框'],
      tips: ['顏料加一點點水就好，太稀會透出鉛筆線', '同一個顏色一次塗完 8 頁的同一個地方（像工廠一樣），顏色才一樣', '一層乾了才畫下一層，不然會混成灰色'],
      pages: [
        { bg: 'city', fg: function () { return hero('rabbit', 400, 470, 1.6, 'excited') + hero('monkey', 640, 470, .8, 'happy'); }, cover: 1, lines: ['by 小作家的名字'], note: ['封面', '平塗的大色塊讓主角很跳。小猴子躲在右邊：它會一路模仿小兔子。'] },
        { bg: 'city', fg: function () { return hero('rabbit', 330, 470, 1.25, 'happy') + hero('monkey', 560, 470, .9, 'happy'); }, lines: ["Let's walk!", 'OK!'], note: ['魔法句第 1 次', '小兔子在左、說話；右邊的角色回答 OK!。左邊說、右邊回應，讀者的眼睛跟著走。'] },
        { bg: 'city', fg: function () { return hero('rabbit', 300, 420, 1, 'excited') + obj('bike', 300, 470, 1.3, '#ff5d8f') + hero('monkey', 590, 420, .7, 'excited') + obj('bike', 590, 470, .9, '#5b8cff'); }, lines: ["Let's ride a bike!", 'OK!'], note: ['讀者知道、主角不知道', '小猴子也騎著一台小腳踏車跟在後面，小兔子沒發現。'] },
        { bg: 'city', fg: function () { return hero('rabbit', 300, 470, 1.25, 'calm') + obj('bag', 420, 470, 1) + obj('bottle', 500, 470, .8, '#8fd3f4', 80) + hero('monkey', 650, 470, .9, 'happy') + obj('paper', 700, 400, .7); }, lines: ["Let's pick up trash!", 'OK!'], note: ['小祕密', '小猴子撿的東西比小兔子還多。每一頁讓躲著的角色做一件好笑的事。'] },
        { bg: 'city', fg: function () { return hero('rabbit', 300, 470, 1.25, 'happy') + obj('sapling', 440, 470, 1.4) + hero('monkey', 620, 470, .9, 'happy') + obj('tree', 720, 470, .6); }, lines: ["Let's plant a tree!", 'OK!'], note: ['誇張', '小兔子種一棵小樹苗，小猴子種的那棵已經長得很大。'] },
        { bg: 'city', fg: function () { return r(0, 0, W, H, '#1c2550', 0, ' opacity=".55"') + obj('lamp', 520, 470, 1.2, false) + hero('rabbit', 300, 470, 1.25, 'calm') + hero('monkey', 650, 470, .9, 'wow'); }, lines: ["Let's turn off the light!", 'OK!'], note: ['翻頁的停頓', '燈關了，畫面變暗。第 6 頁用顏色告訴讀者：要發生事情了。'] },
        { bg: 'city', fg: function () { return r(0, 0, W, H, '#141a3a', 0, ' opacity=".7"') + hero('rabbit', 280, 470, 1.25, 'tired') + '<text x="210" y="240" font-size="46" font-weight="800" fill="#fff6c2" font-family="Fredoka, sans-serif">Zzz…</text>' + hero('monkey', 600, 470, 1.1, 'excited') + obj('lamp', 690, 470, 1, true); }, lines: [{ t: "Let's sleep! — Zzz…", tw: 1 }], note: ['第 7 頁：轉折', '大家都睡著了，只有小猴子醒著，還偷偷把燈打開。讀者一定會大叫：Turn off the light!'] },
        { bg: 'city', fg: function () { return hero('rabbit', 400, 470, 1.5, 'happy') + hero('monkey', 600, 470, .9, 'happy'); }, lines: ["Let's go!", 'What can you do?'], note: ['第 8 頁：問讀者', '小兔子轉過來看著讀者。最後一句把行動交給讀者（SDG 11、13）。'] }
      ] },
    { k: 'elephant', title: 'Are You a Monster?', zh: '你是怪獸嗎？', st: 'nature', hero: 'elephant', sdg: [11, 12], pat: 'Are you a monster? — No, I am a ___.', fresh: ['monster'],
      story: '晚上的公園，小象有點害怕，看到黑黑的影子就問：Are you a monster? 結果是樹、腳踏車、鳥、路燈、雲。第 7 頁有一個真的回答 Yes!：是一隻用垃圾做成的垃圾怪獸。第 8 頁小象問讀者：你可以幫忙嗎？',
      mats: [['落葉', '前一天在校園撿掉在地上的，夾在舊書裡壓一晚'], ['海綿', '剪成圓形、雲形、星形，蓋月亮、雲和星星'], ['廣告顏料', '深藍、紫畫夜空；白、黃蓋星星'], ['深色厚畫紙', '或先把白紙刷成深藍色，乾了再貼葉子'], ['白膠或口紅膠', '葉子背面薄薄塗一層'], ['白色粉蠟筆', '畫月光、眼睛的亮點'], ['iPad 俯拍架', '葉子幾天後會變色，貼好就要先翻拍']],
      steps: ['把紙刷成深藍色夜空，晾乾', '用海綿蓋月亮、雲、星星', '把壓平的葉子排成樹、影子、怪獸的毛', '黏好後用白蠟筆畫眼睛的亮點', '當天就翻拍保存'],
      tips: ['只撿落下的葉子，不摘花草', '葉子不要太厚，太厚會翹起來、掃描有陰影', '自然物會乾、會變色：原畫要盡快翻拍或掃描'],
      pages: [
        { bg: 'night', fg: function () { return obj('moon', 650, 110, 1.3, 'calm') + hero('elephant', 400, 470, 1.4, 'scared') + obj('leaf', 150, 470, 1.4) + obj('leaf', 190, 470, 1.1, '#a6c94a'); }, cover: 1, lines: ['by 小作家的名字'], note: ['封面', '深色的夜空讓月亮和角色很亮。月亮有表情：它是這本的小祕密，每一頁表情都不一樣。'] },
        { bg: 'night', fg: function () { var t = ''; for (var i = 0; i < 7; i++) t += obj('leaf', 560 + (i % 3) * 40 - 40, 360 - Math.floor(i / 3) * 50, 1.2, i % 2 ? '#7cbf4a' : '#5aa13a', (i - 3) * 18); return obj('moon', 680, 100, 1, 'calm') + r(548, 360, 24, 110, '#6b4a2a', 6, OUT) + t + hero('elephant', 260, 470, 1.15, 'scared'); }, lines: ['Are you a monster?', 'No, I am a tree.'], note: ['好笑的猜錯', '用葉子拼成的樹，晚上看起來像怪獸的毛。小象猜錯，讀者看得出來是樹。'] },
        { bg: 'night', fg: function () { return obj('moon', 680, 100, 1, 'happy') + obj('bike', 560, 470, 1.6, '#c3a4e8') + hero('elephant', 260, 470, 1.15, 'scared'); }, lines: ['Are you a monster?', 'No, I am a bike.'], note: ['海綿蓋印', '腳踏車的輪子用圓形海綿蓋兩下。月亮在偷笑。'] },
        { bg: 'night', fg: function () { return obj('moon', 680, 100, 1, 'happy') + r(600, 260, 12, 210, '#6b4a2a', 4, OUT) + hero('owl', 606, 262, 1.1) + hero('elephant', 260, 470, 1.15, 'scared'); }, lines: ['Are you a monster?', 'No, I am a bird.'], note: ['三次', '樹上的鳥只有兩隻大眼睛。第三次了，讀者會搶著說 No!'] },
        { bg: 'night', fg: function () { return obj('moon', 680, 100, 1, 'calm') + obj('lamp', 560, 470, 1.6, true) + hero('elephant', 260, 470, 1.15, 'wow'); }, lines: ['Are you a monster?', 'No, I am a light.'], note: ['光', '路燈的光用黃色海綿輕輕蓋一圈。小象的表情從害怕變成驚訝。'] },
        { bg: 'night', fg: function () { return obj('cloud', 640, 120, 1.5) + g(OBJ.moon('wow'), 'translate(700 80) scale(.6)') + hero('elephant', 260, 470, 1.15, 'calm') + obj('leaf', 790, 470, 1.6, '#6b7a5a', -20); }, lines: ['Are you a monster?', 'No, I am a cloud.'], note: ['翻頁的停頓', '右下角露出一團灰灰的葉子，好像有東西要出來。讀者的眼睛停在右邊，就想翻頁。'] },
        { bg: 'night', fg: function () { return obj('trashMonster', 500, 470, 1.5) + hero('elephant', 180, 470, 1, 'scared') + g(OBJ.moon('scared'), 'translate(700 90) scale(.9)'); }, lines: [{ t: 'Yes! I am a TRASH monster!', tw: 1 }], note: ['第 7 頁：轉折', '一直回答 No，終於有一個回答 Yes!：用瓶子、袋子、紙堆成的垃圾怪獸。嚇人又好笑。'] },
        { bg: 'night', fg: function () { return obj('moon', 680, 100, 1, 'happy') + obj('bag', 520, 470, 1.4) + obj('bottle', 600, 470, .8, '#9be0c0', 70) + hero('elephant', 320, 470, 1.3, 'happy'); }, lines: ['Can you help?'], note: ['第 8 頁：問讀者', '怪獸不見了，只剩一袋垃圾。小象看著讀者：怪獸是我們丟的垃圾，你可以幫忙嗎？（SDG 11、12）'] }
      ] }
  ];

  /* 一頁的畫 */
  S.page = function (b, i) {
    var pg = b.pages[i], bgSvg = BG[pg.bg](b.st), fg = pg.fg();
    var extra = (pg.cover ? title(b.title) : '') + band(pg.lines, false) + '<text x="772" y="' + (BAND - 14) + '" text-anchor="end" font-size="20" font-weight="700" fill="#fff" stroke="#2b3f6b" stroke-width="5" paint-order="stroke" font-family="Fredoka, sans-serif">' + (i + 1) + '</text>';
    return '<svg class="bk" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(b.title + ' 第 ' + (i + 1) + ' 頁') + '">' + paint(b.st, bgSvg, fg, extra) + '</svg>';
  };
  /* 同一頁不放字：給美術教師看原畫要留哪裡 */
  S.raw = function (b, i) {
    var pg = b.pages[i];
    return '<svg class="bk" viewBox="0 0 ' + W + ' ' + H + '">' + paint(b.st, BG[pg.bg](b.st), pg.fg(), r(0, BAND, W, H - BAND, 'none', 0, ' stroke="#ff7f9c" stroke-width="5" stroke-dasharray="16 10"') + '<text x="400" y="' + (BAND + 64) + '" text-anchor="middle" font-size="30" font-weight="700" fill="#ff7f9c" font-family="Noto Sans TC, sans-serif">留字區（原畫不寫字，排版時放英文句子）</text>') + '</svg>';
  };
})();
