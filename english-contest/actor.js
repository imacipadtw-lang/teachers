/* 會動的小演員和故事場景：全部用程式畫（原創），沒有圖檔。每一句的動作時間表在加密的 pack.bin 裡，這裡只有「怎麼畫」。
   Actor.draw(ctx, 寬, 高, 句子資料, 秒數, 選項) 只看秒數，同一個秒數一定畫出同一格，所以也能一格一格輸出成影片。
   畫面像鏡子：畫面左邊＝學生的左邊。 */
window.Actor = (function () {
'use strict';
var INK = '#33211A', SKIN = '#FFD7B5', SKIN2 = '#F2B78F', HAIR = '#4A2C20', TAU = Math.PI * 2, H = 460, FLOOR = 412, GROUND = 338;
var sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, PI = Math.PI;
function lerp(a, b, u) { return a + (b - a) * u; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function rnd(i) { var x = sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
function ease(u) { u = clamp(u, 0, 1); var s = 1.25, v = u - 1; return v * v * ((s + 1) * v + s) + 1; }        /* 到位時稍微過頭再回來，動作才有力 */
function smooth(u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }

/* ---------- 姿勢 ----------
   lx,ly／rx,ry：左手、右手的位置（從脖子算）；lh,rh：手型 o 張開 f 握拳 p 食指 c 爪子 3 三根手指 h 手掌側面
   cr 蹲低、lean 身體斜、hx,hy,ht 頭、px,py 看哪裡、tn 臉轉哪邊、eye 眼睛大小、br 眉毛高低、ba 眉毛生氣(+)難過(-)
   mo 嘴巴張開、mw 嘴巴寬、ms 笑(+)不笑(-)、ro 嘟嘴、pf 鼓臉頰、tg 舌頭、ch 挺胸、sh 縮肩膀、hs 手靠近鏡頭（變大）
   k 開頭：一直重複的動作（發抖、跑、笑、打呼…），0 到 1 */
var ZERO = { x: 0, y: 0, rot: 0, cr: 0, lean: 0, hx: 0, hy: 0, ht: 0, lx: -50, ly: 108, rx: 50, ry: 108, el: 1, er: 1, fl: -22, fly: 0, fr: 22, fry: 0, eye: 1, px: 0, py: 0, tn: 0, br: 0, ba: 0, mo: 0, mw: 1, ms: .7, ro: 0, pf: 0, tg: 0, ch: 0, sh: 0, hs: 1, bow: 0, spin: 0, swt: 0, tear: 0, zz: 0, brick: 0, big: 0, tth: 0, aim: 0,
  kshake: 0, krun: 0, klaugh: 0, ksnore: 0, kbounce: 0, kwave: 0, kwag: 0, kno: 0, kclimb: 0, kjump: 0, ksniff: 0, kpat: 0, kblow: 0 };
var POSE = {
  stand: {}, proud: { ms: 1, ch: .5, br: 3 },
  shh: { rx: 9, ry: -22, rh: 'p', lx: -66, ly: -42, lh: 'h', ms: .1, ro: .7, eye: 1.1, br: 4, cr: 6, hy: 3 },
  listen: { rx: 40, ry: 30, lx: -66, ly: -44, lh: 'h', ht: -9, eye: 1.15, br: 6, px: -.8, ms: .2 },
  stepUp: { fr: 34, fry: -40, lx: -62, ly: 40, lh: 'f', rx: 62, ry: 40, rh: 'f', ba: .3, eye: 1.15, ms: -.1, y: -4 },
  stepUpL: { fl: -34, fly: -40, lx: -62, ly: 40, lh: 'f', rx: 62, ry: 40, rh: 'f', ba: .3, eye: 1.15, ms: -.1, y: -4 },
  stepDn: { fr: 32, cr: 12, lx: -66, ly: 62, lh: 'f', rx: 66, ry: 62, rh: 'f', ba: .3, eye: 1.2, ms: -.2 },
  claws: { lx: -74, ly: -34, lh: 'c', rx: 74, ry: -34, rh: 'c', ba: .9, eye: 1.25, ms: -.3, mo: .5, tth: 1, cr: 10, fl: -34, fr: 34 },
  relax: { ms: 1, lx: -56, ly: 104, rx: 56, ry: 104 },
  three: { rx: 66, ry: -52, rh: '3', ms: 1, br: 3 },
  pat: { rx: 94, ry: 22, rh: 'h', tn: .5, px: .7, py: .4, ms: .8, ht: 6, kpat: 1 },
  wag: { rx: 60, ry: -34, rh: 'p', ba: .45, ms: -.2, eye: 1.1, kwag: 1, tn: .3, px: .4 },
  yawn: { rx: 26, ry: -8, rh: 'o', lx: -72, ly: -86, lh: 'f', eye: 0, mo: 1, ro: .5, ms: -.2, ht: -10, hy: -4, br: 6 },
  lazy: { eye: .45, ms: .1, ht: 8, cr: 8, lx: -52, ly: 104, rx: 52, ry: 104 },
  tossA: { eye: .55, ms: .5, ht: -6, rx: 24, ry: 46, rh: 'f', cr: 8 }, tossB: { eye: .55, ms: .5, ht: 8, rx: 104, ry: -26, rh: 'o', cr: 2, lean: 4 },
  sleep: { eye: 0, ht: 24, hx: 6, rx: 44, ry: -6, rh: 'h', lx: 26, ly: 4, lh: 'h', ms: .5, cr: 6, ksnore: 1, zz: 1 },
  dance: { lx: -88, ly: -40, rx: 88, ry: -40, ms: 1, kbounce: 1, eye: 1.05, br: 3 },
  stickA: { lx: -16, ly: 20, lh: 'p', rx: 26, ry: 30, rh: 'p', ms: 1, eye: 1.15, py: .4, kbounce: .4 }, stickB: { lx: -26, ly: 2, lh: 'p', rx: 14, ry: 12, rh: 'p', ms: 1, eye: 1.15, py: .4, kbounce: .4 },
  armsup: { lx: -78, ly: -78, rx: 78, ry: -78, ms: 1, mo: .3, eye: 1.05 },
  liftLow: { cr: 58, lx: -22, ly: 92, lh: 'h', rx: 22, ry: 92, rh: 'h', brick: 1, py: .8, ms: -.2, fl: -34, fr: 34, ba: .3, hy: 6 },
  liftMid: { cr: 26, lx: -24, ly: 62, lh: 'h', rx: 24, ry: 62, rh: 'h', brick: 1, eye: .5, ba: .5, ms: -.5, mw: 1.2, tth: 1, mo: .16, swt: 1, fl: -32, fr: 32, kshake: .35 },
  brickLow: { cr: 20, lx: -24, ly: 70, lh: 'h', rx: 24, ry: 70, rh: 'h', brick: 1, py: .7, ms: .3 },
  brickMid: { cr: 4, lx: -24, ly: 34, lh: 'h', rx: 24, ry: 34, rh: 'h', brick: 1, py: .3, ms: .4 },
  brickHigh: { lx: -26, ly: -70, lh: 'h', rx: 26, ry: -70, rh: 'h', brick: 1, py: -.8, ms: .5, br: 3, y: -3 },
  mock: { lx: -96, ly: -4, lh: 'p', rx: 14, ry: 62, rh: 'h', tn: -.6, px: -.8, ms: 1, mo: .5, eye: .5, klaugh: 1, ht: -6 },
  wipe: { rx: 26, ry: -84, rh: 'h', eye: .4, ms: -.3, swt: 1, ht: -5 },
  rainhat: { lx: -34, ly: -104, lh: 'h', rx: 34, ry: -104, rh: 'h', sh: .6, eye: .55, ms: -.3, cr: 10 },
  no: { ba: .7, ms: -.1, eye: 1.05, lx: -36, ly: 40, lh: 'f', rx: 36, ry: 40, rh: 'f', ch: .3 },
  open: { lx: -106, ly: -22, rx: 106, ry: -22, ms: 1, ch: .8, eye: 1.1, br: 4 },
  back: { lx: -60, ly: 40, rx: 60, ry: 40, ms: .6, py: -.5, eye: 1.2, br: 5, x: -10, lean: -4 },
  small: { cr: 30, sh: 1, lx: -28, ly: 26, lh: 'f', rx: 28, ry: 26, rh: 'f', px: 1, tn: .5, eye: 1.3, br: 6, ba: -.4, ms: -.3, hy: 6 },
  sniff: { hy: -8, ht: -10, eye: .5, ms: .1, ksniff: 1, lx: -50, ly: 40, lh: 'c', rx: 50, ry: 40, rh: 'c', py: -.4, lean: 4 },
  lick: { tg: 1, ms: 1, mo: .25, eye: .6, ba: .7, lx: -34, ly: 24, lh: 'c', rx: 34, ry: 24, rh: 'c', px: .6 },
  knockA: { rx: 62, ry: -30, rh: 'f', tn: .4, px: .6, ms: .6, ba: .3 }, knockB: { rx: 96, ry: -24, rh: 'f', tn: .5, px: .8, ms: .6, ba: .3, lean: 4, big: .6 },
  sweet: { ht: 14, ms: 1, eye: .55, br: 7, ba: -.3, lx: 12, ly: 6, lh: 'h', rx: 36, ry: 2, rh: 'h', mw: 1.15, tth: 1, tn: .3 },
  chinA: { rx: 14, ry: 10, rh: 'f', sh: .9, tn: -.5, px: -.5, eye: 1.3, br: 7, ba: -.7, ms: -.5, cr: 14, kshake: 1, lx: -30, ly: 34, lh: 'f' }, chinB: { rx: 12, ry: 30, rh: 'f', sh: .9, tn: -.5, px: -.5, eye: 1.3, br: 7, ba: -.7, ms: -.5, cr: 14, kshake: 1, lx: -30, ly: 34, lh: 'f' },
  inA: { ch: 1, sh: .5, pf: .5, lx: -64, ly: 46, lh: 'f', rx: 64, ry: 46, rh: 'f', hy: -5, ba: .6, eye: 1.1, ms: 0, lean: -4 }, inB: { ch: 1.9, sh: .9, pf: 1, lx: -82, ly: 14, lh: 'f', rx: 82, ry: 14, rh: 'f', hy: -10, ba: .8, eye: 1.3, ms: 0, lean: -8, y: -4 },
  blow: { lean: 15, hx: 12, ro: 1, mo: .45, eye: .25, ba: .8, lx: -34, ly: -16, lh: 'h', rx: 42, ry: -16, rh: 'h', cr: 14, kblow: 1, fl: -36, fr: 36, tn: .4 },
  bye: { rx: 78, ry: -56, rh: 'o', ms: 1, eye: .8, kwave: 1, ht: 6 },
  run: { krun: 1, eye: 1.3, br: 6, ba: -.4, mo: .4, ms: -.2, swt: 1 },
  runback: { krun: 1, tn: -1, px: -1, eye: 1.4, br: 7, ba: -.6, mo: .4, ms: -.4, swt: 1 },
  hug: { lx: 34, ly: 40, lh: 'h', rx: 62, ry: 8, rh: 'h', kshake: 1, eye: 1.35, br: 7, ba: -.7, ms: -.6, sh: 1, cr: 16, tn: .4, ht: 10 },
  clapA: { lx: -50, ly: 6, rx: 50, ry: 6, eye: 1.2, ms: .6 }, clapB: { lx: -9, ly: 8, lh: 'h', rx: 9, ry: 8, rh: 'h', eye: 1.3, br: 6, ms: .4, big: 1 },
  bangA: { lx: 42, ly: -44, lh: 'f', rx: 66, ry: -40, rh: 'f', tn: .6, px: .8, eye: 1.4, br: 7, ba: -.6, mo: .5, ms: -.4, swt: 1 }, bangB: { lx: 72, ly: -10, lh: 'f', rx: 98, ry: -8, rh: 'f', tn: .6, px: .8, eye: 1.4, br: 7, ba: -.6, mo: .5, ms: -.4, swt: 1, lean: 6, big: .5 },
  look: { eye: 1.1, ms: 0, br: 3 }, shakeno: { eye: .9, ms: .15, kno: 1, br: 2 },
  doorA: { rx: 44, ry: 26, rh: 'f', tn: .4, px: .6, ms: .4 }, doorB: { rx: 104, ry: 22, rh: 'f', tn: .5, px: .7, ms: .7, br: 3 },
  welcome: { lx: -98, ly: 6, rx: 40, ry: 30, rh: 'h', ms: 1, ht: -6, tn: .2, eye: .95, br: 3 },
  heart: { rx: 12, ry: 40, rh: 'h', ms: .7, br: 2 },
  bigA: { rx: 72, ry: -92, rh: 'f', lx: -60, ly: 40, lh: 'f', ba: 1, eye: 1.2, mo: .6, tth: 1, ms: -.7, lean: -6, ch: .6, tn: .3 }, bigB: { rx: 98, ry: -4, rh: 'f', lx: -66, ly: 46, lh: 'f', ba: 1, eye: 1.2, mo: .7, tth: 1, ms: -.7, lean: 10, cr: 10, tn: .5, big: 1 },
  angry: { ba: 1, eye: 1.2, mo: .5, tth: 1, ms: -.7, lx: -70, ly: 0, lh: 'c', rx: 70, ry: 0, rh: 'c', ch: .4, cr: 8, fl: -34, fr: 34 },
  akimbo: { lx: -40, ly: 74, lh: 'f', rx: 40, ry: 74, rh: 'f', el: 1.6, er: 1.6, ch: 1, ba: .55, ms: .35, eye: 1.05, hy: -4, fl: -30, fr: 30, y: -2 },
  wide: { eye: 1.45, br: 9, mo: .4, ro: .5, ms: -.1, lx: -52, ly: 50, rx: 52, ry: 50, tn: .4, px: .8 },
  scratch: { eye: 1.3, br: 7, ba: -.3, ms: -.4, rx: 44, ry: -78, rh: 'h', tn: .4, px: .8, ht: 8 },
  flop: { cr: 34, hy: 16, ht: -12, eye: .3, lx: -44, ly: 104, rx: 44, ry: 104, sh: -.6, ms: -.6, mo: .12, lean: 5, br: -2, tg: .6 },
  flopback: { cr: 22, hy: 9, eye: .4, lx: -48, ly: 100, rx: 48, ry: 100, sh: -.5, ms: -.4 },
  lookup: { eye: 1.35, py: -1, px: .4, hy: -6, br: 8, ms: .7, lx: -52, ly: 84, rx: 52, ry: 84 },
  pointup: { rx: 52, ry: -100, rh: 'p', py: -1, px: .4, eye: 1.4, br: 9, ms: 1, mo: .4, hy: -5, tth: 1, ba: .4 },
  climb: { kclimb: 1, py: -1, eye: 1.1, ms: .5, hy: -5, tth: 1, y: -6 },
  fall: { cr: 62, lx: -58, ly: -84, rx: 58, ry: -84, py: .6, eye: 1.45, br: 9, ba: -.5, mo: .6, ro: .7, ms: -.3, fl: -32, fr: 32 },
  splash: { lx: -112, ly: -44, rx: 112, ry: -44, eye: 1.4, br: 9, mo: .9, ms: .3, y: -14, fl: -40, fr: 40, big: 1 },
  tail: { lx: -26, ly: 92, lh: 'h', rx: 26, ry: 92, rh: 'h', el: 1.7, er: 1.7, kjump: 1, eye: .12, ba: -.9, br: 6, mo: .9, ms: -.5, tear: 1 },
  shy: { hy: 10, eye: .55, py: .9, lx: -9, ly: 62, lh: 'f', rx: 9, ry: 62, rh: 'f', ms: -.1, br: 4, ba: -.6, ht: -5, sh: .4 },
  shyup: { eye: 1.2, py: -.2, lx: -9, ly: 58, lh: 'f', rx: 9, ry: 58, rh: 'f', ms: .35, br: 6, ba: -.6, ht: -7 },
  give: { lx: -26, ly: 40, lh: 'h', rx: 26, ry: 40, rh: 'h', brick: 1, hs: 1.45, ms: 1, br: 3, lean: 0, hy: 2 },
  giveall: { lx: -46, ly: 34, rx: 46, ry: 34, hs: 1.5, ms: 1, br: 4, eye: 1.05 },
  true: { ms: .55, br: 1, eye: 1 },
  headwolf: { aim: 1, rx: 97, ry: -62, rh: 'p', lx: -62, ly: -10, lh: 'c', ba: .5, ms: .3, eye: .8, ht: -8, tth: 1, mo: .2 },
  chinBraveA: { rx: 14, ry: 10, rh: 'f', ms: 1, ch: .6, ba: .3, br: 2 }, chinBraveB: { rx: 12, ry: 30, rh: 'f', ms: 1, ch: .6, ba: .3, br: 2 },
  bow: { bow: 1, eye: 0, ms: .8, lx: -46, ly: 70, rx: 46, ry: 70 }
};
var NUM = Object.keys(ZERO);
function full(p) { var o = {}, b = typeof p === 'string' ? POSE[p] || {} : Object.assign({}, POSE[p.p] || {}, p); NUM.forEach(function (k) { o[k] = typeof b[k] === 'number' ? b[k] : ZERO[k]; }); o.lh = b.lh || 'o'; o.rh = b.rh || 'o'; o.c = b.c || ''; return o; }
function mix(a, b, u) { var o = {}, e = ease(u), s = smooth(u); NUM.forEach(function (k) { o[k] = k[0] === 'k' ? lerp(a[k], b[k], clamp(u * 1.5, 0, 1)) : lerp(a[k], b[k], /^(eye|mo|tth|tg|brick|zz|swt|tear|spin)$/.test(k) ? s : e); }); var d = u > .35 ? b : a; o.lh = d.lh; o.rh = d.rh; o.c = d.c; o.hat = a.c === b.c ? 1 : u > .35 ? clamp((u - .35) / .5, 0, 1) : clamp(1 - u / .35, 0, 1); return o; }
/* 時間表：[[秒, 姿勢, 幾秒做到], …]。動作換得比 0.22 秒快時，從當時的姿勢接著做 */
function compile(keys) { var out = [], prev = null; keys.forEach(function (k) { var to = full(k[1]), d = k[2] || .24, from = prev ? mix(prev.from, prev.to, (k[0] - prev.t) / prev.d) : to; if (prev) from.c = prev.to.c; prev = { t: k[0], d: d, from: from, to: to }; out.push(prev); }); return out; }
function at(tr, t) { var k = tr[0]; for (var i = 0; i < tr.length && tr[i].t <= t; i++) k = tr[i]; return mix(k.from, k.to, (t - k.t) / k.d); }

/* ---------- 小工具 ---------- */
var g;                                                                                                          /* 目前的 2D 畫筆 */
function P(f, s, w) { if (f) { g.fillStyle = f; g.fill(); } if (s !== 0) { g.strokeStyle = s || INK; g.lineWidth = w || 4; g.lineJoin = g.lineCap = 'round'; g.stroke(); } }
function ell(x, y, a, b, f, s, w, r) { g.beginPath(); g.ellipse(x, y, max(.1, a), max(.1, b), r || 0, 0, TAU); P(f, s, w); }
function path(d, f, s, w) { g.beginPath(); d(); P(f, s, w); }
function poly(a, f, s, w, shut) { g.beginPath(); a.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); if (shut !== false) g.closePath(); P(f, s, w); }
function rr(x, y, w, h, r, f, s, l) { g.beginPath(); g.roundRect(x, y, w, h, r); P(f, s, l); }
function tube(pts, w, col) { g.lineJoin = g.lineCap = 'round'; [[INK, w + 7], [col, w]].forEach(function (c) { g.beginPath(); pts.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.strokeStyle = c[0]; g.lineWidth = c[1]; g.stroke(); }); }
function joint(x1, y1, x2, y2, a, b, bend) { var dx = x2 - x1, dy = y2 - y1, d = clamp(Math.hypot(dx, dy), 1, a + b - .5), k = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), t = Math.atan2(dy, dx) + Math.acos(k) * (bend < 0 ? -1 : 1); return [x1 + cos(t) * a, y1 + sin(t) * a]; }
function at2(x, y, r, s, f) { g.save(); g.translate(x, y); if (r) g.rotate(r); if (s) g.scale(s, s); f(); g.restore(); }

function hand(x, y, ang, type, s, col, dark, side) {
  at2(x, y, ang, s, function () {
    var i, a;
    if (type === 'o') { for (i = -2; i < 2; i++) { a = i * .36 + .18; tube([[4, 0], [4 + cos(a) * 17, sin(a) * 17]], 7, col); } tube([[0, 0], [cos(1.35 * side) * 15, sin(1.35 * side) * 15]], 7, col); ell(0, 0, 11, 11, col, INK, 3.5); g.beginPath(); for (i = -2; i < 2; i++) { a = i * .36 + .18; g.moveTo(4, 0); g.lineTo(4 + cos(a) * 16, sin(a) * 16); } g.strokeStyle = col; g.lineWidth = 7; g.stroke(); ell(0, 0, 9.4, 9.4, col, 0); }
    else if (type === 'p' || type === '3') { var n = type === 'p' ? [0] : [-.42, 0, .42]; n.forEach(function (b) { tube([[4, 0], [4 + cos(b) * 21, sin(b) * 21]], 7, col); }); ell(0, 0, 12, 12, col, INK, 3.5); n.forEach(function (b) { g.beginPath(); g.moveTo(3, 0); g.lineTo(3 + cos(b) * 20, sin(b) * 20); g.strokeStyle = col; g.lineWidth = 7; g.stroke(); }); }
    else if (type === 'c') { for (i = -1; i < 2; i++) { a = i * .55; path(function () { g.moveTo(4 * cos(a), 8 * sin(a)); g.quadraticCurveTo(20 * cos(a), 20 * sin(a) - 7, 21 * cos(a), 21 * sin(a) + 5); }, 0, INK, 12); path(function () { g.moveTo(4 * cos(a), 8 * sin(a)); g.quadraticCurveTo(20 * cos(a), 20 * sin(a) - 7, 21 * cos(a), 21 * sin(a) + 5); }, 0, col, 6); } ell(0, 0, 12, 12, col, INK, 3.5); ell(3, 0, 9, 9, col, 0); }
    else if (type === 'h') { rr(-9, -9, 28, 18, 9, col, INK, 3.5); tube([[-1, -4 * side], [7, -13 * side]], 6, col); rr(-7, -7, 24, 14, 7, col, 0); }
    else { ell(1, 0, 13, 12.5, col, INK, 3.5); g.beginPath(); g.moveTo(6, -6); g.lineTo(6, 6); g.moveTo(0, -7); g.lineTo(0, 5); g.strokeStyle = dark; g.lineWidth = 2.2; g.stroke(); }
  });
}
function eye(x, y, s, o, white) {
  var e = o.eye; if (e < .16) { path(function () { g.moveTo(x - 11, y + (o.ba < -.6 ? -5 * (x < 0 ? 1 : -1) * 0 : 0)); g.quadraticCurveTo(x, y + (o.tear > .3 ? -9 : 8), x + 11, y); }, 0, INK, 4); return; }
  g.save(); ell(x, y, 12.5, 15 * min(1.45, e), white || '#fff', INK, 3); g.clip(); ell(x + o.px * 5, y + o.py * 6 + (e < .6 ? 2 : 0), 8.4, 10.4, INK, 0); ell(x + o.px * 5 - 2.6, y + o.py * 6 - 4, 2.7, 3.1, '#fff', 0); g.restore();
}
function mouth(x, y, o, k) {
  var op = max(0, o.mo), w = 15 * o.mw * (1 - .5 * o.ro) * (k || 1), hh = 25 * op * (1 + .25 * o.ro), s = o.ms * (1 - o.ro);
  if (op < .07) { if (o.ro > .5) ell(x, y, 5, 6, '#7E2420', INK, 3); else path(function () { g.moveTo(x - w, y - s * 3); g.quadraticCurveTo(x, y + s * 11, x + w, y - s * 3); }, 0, INK, 4); return; }
  g.save(); g.beginPath(); g.moveTo(x - w, y - s * 5); g.quadraticCurveTo(x, y - s * 2 - (o.ro ? hh * .45 : s < 0 ? 9 : 1), x + w, y - s * 5); g.bezierCurveTo(x + w * 1.05, y + hh, x - w * 1.05, y + hh, x - w, y - s * 5); P('#7E2420', INK, 3.6); g.clip();
  ell(x, y + hh * .8, w * .72, hh * .42, '#F0807A', 0);
  if (o.tth > .3) { for (var i = -2; i < 3; i++) poly([[x + i * w * .4 - w * .2, y - 9], [x + i * w * .4 + w * .2, y - 9], [x + i * w * .4, y + 3]], '#fff', 0); }
  g.restore();
  if (o.tth > .3 && op < .3) { g.save(); g.restore(); }
}

/* ---------- 小演員 ---------- */
var COS = { w: ['#8693A3', '#66727F'], p: ['#FFB9C0', '#EE8E9B'], m: ['#FFB9C0', '#EE8E9B'] };
function child(o, t, wd) {
  var S = 1.06, back = cos(o.spin) < 0, sh = o.kshake * sin(t * 62) * 2.4, i;
  var run = t * 17, bounce = o.kbounce * abs(sin(t * 9)) * 13 + o.kjump * abs(sin(t * 10.5)) * 24 + o.krun * abs(sin(run)) * 8 + o.klaugh * abs(sin(t * 15)) * 4;
  var br = sin(t * 2.4) * 1.2, cr = o.cr, lx = o.lx, ly = o.ly, rx = o.rx, ry = o.ry, fl = [o.fl, o.fly], fr = [o.fr, o.fry], ht = o.ht, hy = o.hy, hx = o.hx, mo = o.mo;
  if (o.krun) { var a = sin(run), b = -a; fl = [lerp(fl[0], -16, o.krun), -max(0, a) * 40 * o.krun]; fr = [lerp(fr[0], 16, o.krun), -max(0, b) * 40 * o.krun]; lx = lerp(lx, -48, o.krun); ly = lerp(ly, 34 + b * 34, o.krun); rx = lerp(rx, 48, o.krun); ry = lerp(ry, 34 + a * 34, o.krun); }
  if (o.kclimb) { var c = sin(t * 9); lx = lerp(lx, -40, o.kclimb); rx = lerp(rx, 40, o.kclimb); ly = lerp(ly, -62 - c * 42, o.kclimb); ry = lerp(ry, -62 + c * 42, o.kclimb); fl[1] = -max(0, -c) * 26 * o.kclimb; fr[1] = -max(0, c) * 26 * o.kclimb; }
  if (o.kwave) rx += sin(t * 13) * 17 * o.kwave; if (o.kwag) rx += sin(t * 14) * 9 * o.kwag; if (o.kpat) ry += abs(sin(t * 7)) * 12 * o.kpat;
  if (o.kno) hx += sin(t * 7.5) * 9 * o.kno; if (o.ksniff) hy -= abs(sin(t * 8)) * 6 * o.ksniff; if (o.ksnore) { hy += sin(t * 3) * 3 * o.ksnore; } if (o.klaugh) hy += sin(t * 15) * 3 * o.klaugh; if (o.kblow) { hx += sin(t * 55) * 1.3 * o.kblow; }
  if (o.kbounce) { fl[1] -= abs(sin(t * 9)) * 6 * o.kbounce; fr[1] -= abs(sin(t * 9)) * 6 * o.kbounce; }
  /* 嘴巴跟著示範語音：正在說的字越大聲，嘴巴張越大 */
  var m = {}; for (i in o) m[i] = o[i]; if (wd) { m.mo = max(mo * .75, wd.o); m.ro = max(o.ro * .8, 0); } if (o.eye > .3 && o.eye < 1.15 && m.mo < .3 && (t % 3.7) > 3.58) m.eye = .1;
  var col = SKIN, hat = o.c && o.hat || 0;
  ell(0, 4, 66 - bounce * .6, 11, 'rgba(51,33,26,.2)', 0);
  g.save(); g.translate(sh, 0); g.scale(S, S); g.translate(0, o.y - bounce); g.rotate(o.rot * PI / 180); if (o.spin) g.scale(max(.12, abs(cos(o.spin))), 1);
  var hip = -88 + cr, nx = o.lean * 1.9, ny = hip - 82 + o.bow * 34 + br * .4 - o.ch * 3, ch = 1 + o.ch * .1;
  var top = ny + o.sh * -7;
  /* 尾巴（演大野狼、小豬時才出現） */
  if (hat > .05 && !back) at2(18, hip + 2, 0, hat, function () { if (o.c === 'w') { var w = sin(t * 5) * 9; path(function () { g.moveTo(0, 0); g.bezierCurveTo(30, 14, 52 + w, -6, 58 + w, -44); g.bezierCurveTo(78 + w, -10, 60, 34, 4, 20); g.closePath(); }, COS.w[0]); } else path(function () { g.moveTo(4, 0); g.bezierCurveTo(34, -10, 34, 14, 22, 8); g.bezierCurveTo(14, 2, 34, -14, 42, 2); }, 0, '#EE8E9B', 6); });
  /* 腳 */
  [[-15, fl, -1], [15, fr, 1]].forEach(function (q) { var fx = q[1][0], fy = q[1][1] - 9, k = joint(q[0], hip, fx, fy, 40.5, 40.5, q[2] < 0 ? 1 : -1); tube([[q[0], hip], k, [fx, fy]], 17, col); var mx = lerp(q[0], k[0], .62), my = lerp(hip, k[1], .62); tube([[q[0], hip], [mx, my]], 26, '#2C5B94'); path(function () { var d = q[2]; g.moveTo(fx - 13, fy + 9); g.bezierCurveTo(fx - 15, fy - 12, fx + 10, fy - 13, fx + 10 + d * 4, fy - 4); g.bezierCurveTo(fx + 20 + d * 5, fy, fx + 18 + d * 4, fy + 9, fx + 14, fy + 9); g.closePath(); }, '#D94F3A', INK, 3.6); });
  /* 身體 */
  path(function () { var w = 37 * ch, hw = 31; g.moveTo(nx - 17, ny - 2); g.quadraticCurveTo(nx - w - 4, ny + 2, nx - w, ny + 26); g.lineTo(-hw, hip + 8); g.quadraticCurveTo(0, hip + 18, hw, hip + 8); g.lineTo(nx + w, ny + 26); g.quadraticCurveTo(nx + w + 4, ny + 2, nx + 17, ny - 2); g.closePath(); }, '#FFC94A');
  path(function () { g.moveTo(-31, hip - 4); g.quadraticCurveTo(0, hip + 6, 31, hip - 4); g.lineTo(31, hip + 10); g.quadraticCurveTo(0, hip + 20, -31, hip + 10); g.closePath(); }, '#2C5B94', INK, 3.6);
  if (!back) { at2(nx * .5, (ny + hip) / 2 + 2, 0, .62, function () { poly([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { var r = i % 2 ? 9 : 21, a = i * PI / 5 - PI / 2; return [cos(a) * r, sin(a) * r]; }), '#fff', INK, 4); }); }
  function arm(sd, x, y, h, el) { var sx = nx + sd * 33 * ch, sy = top + 15, tx = nx + x, ty = ny + y, d = Math.hypot(tx - sx, ty - sy), L = 55; if (d > L * 2 - 1) { tx = sx + (tx - sx) * (L * 2 - 1) / d; ty = sy + (ty - sy) * (L * 2 - 1) / d; }
    var k1 = joint(sx, sy, tx, ty, L, L, 1), k2 = joint(sx, sy, tx, ty, L, L, -1), k = sd * k1[0] + k1[1] * .4 > sd * k2[0] + k2[1] * .4 ? k1 : k2, hd = min(d, L * 2 - 1) / 2, mg = Math.sqrt(L * L - hd * hd) * .75, z = smooth((ny + 52 - ty) / 34);      /* 手肘往外；手舉高時手肘在下面 */
    k = [lerp(k[0], (sx + tx) / 2 + sd * mg * .62, z), lerp(k[1], (sy + ty) / 2 + mg * .78, z)];
    if (el > 1.2) { k[0] += sd * 8; } var hs = 1; tube([[sx, sy], k, [tx, ty]], 15, col); var q = [lerp(sx, k[0], .55), lerp(sy, k[1], .55)]; tube([[sx, sy], q], 24, '#FFC94A'); var an = Math.atan2(ty - k[1], tx - k[0]); if (h === 'p' && o.kwag) an = -PI / 2 + sin(t * 14) * .35; if (h === 'p' && ty < ny - 10 && abs(x) < 20) an = -PI / 2; if (h === 'p' && o.aim > .4) an = Math.atan2(top - 50 - ty, nx - tx); if (h === '3') an = -PI / 2; if (h === 'c') an = -PI / 2 + sd * .35; if (h === 'h' && o.brick > .4) an = sd < 0 ? 0 : PI; if (h === 'o' && o.hs > 1.2) an = sd < 0 ? -PI * .35 : -PI * .65; hand(tx, ty, an, h, o.hs, col, SKIN2, sd); return [tx, ty]; }
  function brick() { if (o.brick < .3) return; at2(nx + (lx + rx) / 2, ny + (ly + ry) / 2 - 1, 0, o.brick * (o.hs > 1 ? 1.35 : 1), function () { g.globalAlpha *= .92; rr(-20, -13, 40, 26, 4, '#D9694F', INK, 3.6); g.beginPath(); g.moveTo(-20, 0); g.lineTo(20, 0); g.moveTo(-5, -13); g.lineTo(-5, 0); g.moveTo(8, 0); g.lineTo(8, 13); g.strokeStyle = '#F6C9B2'; g.lineWidth = 2.4; g.stroke(); }); }
  var behind = o.bow > .5; if (behind) { arm(-1, lx, ly, o.lh, o.el); arm(1, rx, ry, o.rh, o.er); }
  /* 頭 */
  var cx = nx + hx, cy = top - 47 + hy + o.sh * 6 + o.bow * 40, tn = o.tn * 13;
  tube([[nx, ny + 2], [cx * .7 + nx * .3, cy + 40]], 16, col);
  at2(cx, cy, ht * PI / 180, 0, function () {
    path(function () { g.moveTo(-60, 30); g.bezierCurveTo(-76, -20, -58, -66, 0, -66); g.bezierCurveTo(58, -66, 76, -20, 60, 30); g.bezierCurveTo(56, 46, 36, 44, 30, 34); g.lineTo(-30, 34); g.bezierCurveTo(-36, 44, -56, 46, -60, 30); g.closePath(); }, HAIR);
    if (back) { path(function () { g.moveTo(-58, 30); g.bezierCurveTo(-66, -60, 66, -60, 58, 30); g.quadraticCurveTo(0, 52, -58, 30); g.closePath(); }, HAIR); return; }
    if (o.bow > .5) { ell(0, 12, 50, 36, col); mouth(0, 38, m, .7); eye(-20, 24, 1, { eye: 0, tear: 0, ba: 0 }); eye(20, 24, 1, { eye: 0, tear: 0, ba: 0 }); path(function () { g.moveTo(-60, 14); g.bezierCurveTo(-66, -66, 66, -66, 60, 14); g.bezierCurveTo(30, 26, -30, 26, -60, 14); g.closePath(); }, HAIR); path(function () { g.moveTo(-6, -46); g.quadraticCurveTo(2, -20, -4, 18); }, 0, '#6B4433', 3); return; }
    ell(-52 + tn * .4, 6, 9, 11, col, INK, 3.4); ell(52 + tn * .4, 6, 9, 11, col, INK, 3.4);
    path(function () { g.moveTo(-51, -8); g.bezierCurveTo(-54, 34, -30, 47, 0, 47); g.bezierCurveTo(30, 47, 54, 34, 51, -8); g.bezierCurveTo(48, -58, -48, -58, -51, -8); g.closePath(); }, col);
    if (o.pf > .05) [-1, 1].forEach(function (s) { var r = 15 + 11 * o.pf; g.beginPath(); g.ellipse(s * 38 + tn * .6, 24, r, r * .9, 0, 0, TAU); g.fillStyle = col; g.fill(); path(function () { g.ellipse(s * 38 + tn * .6, 24, r, r * .9, 0, s < 0 ? PI * .42 : -PI * .22, s < 0 ? PI * 1.22 : PI * .58); }, 0, INK, 3.6); });
    ell(-33 + tn, 19, 9, 6, 'rgba(240,110,100,.45)', 0); ell(33 + tn, 19, 9, 6, 'rgba(240,110,100,.45)', 0);
    eye(-20 + tn, 0, 1, m); eye(20 + tn, 0, 1, m);
    if (hat > .3 && (o.c === 'p' || o.c === 'm')) at2(tn * 1.25, 14, 0, hat, function () { ell(0, 0, 13, 9.5, '#FFA5AF', INK, 3.2); ell(-4.5, 0, 2, 3.2, INK, 0); ell(4.5, 0, 2, 3.2, INK, 0); });
    else if (hat > .3 && o.c === 'w') at2(tn * 1.25, 11, 0, hat, function () { ell(0, 0, 9, 6.5, INK, 0); ell(-2.5, -2, 2.6, 1.6, '#fff', 0); });
    else path(function () { g.moveTo(tn * 1.2 - 3, 13); g.quadraticCurveTo(tn * 1.2 + 1, 16, tn * 1.2 + 4, 13); }, 0, SKIN2, 3.4);
    mouth(tn, 28, m);
    if (o.tg > .2) at2(tn + 6 + sin(t * 9) * 7, 34, 0, o.tg, function () { path(function () { g.moveTo(-7, -2); g.bezierCurveTo(-8, 16, 8, 16, 7, -2); g.closePath(); }, '#F0807A', INK, 3); });
    path(function () { g.moveTo(-54, 2); g.bezierCurveTo(-66, -70, 66, -70, 54, 2); g.bezierCurveTo(50, -14, 44, -24, 38, -29); g.bezierCurveTo(24, -22, 6, -24, -4, -33); g.bezierCurveTo(-14, -22, -32, -18, -42, -22); g.bezierCurveTo(-49, -14, -52, -8, -54, 2); g.closePath(); }, HAIR);
    path(function () { g.moveTo(-55, -22); g.bezierCurveTo(-40, -66, 40, -66, 55, -22); }, 0, INK, 12); path(function () { g.moveTo(-55, -22); g.bezierCurveTo(-40, -66, 40, -66, 55, -22); }, 0, '#D94F3A', 6.5);
    [-1, 1].forEach(function (s) { var x = s * 20 + tn, y = -21 - o.br * .8, i = y + o.ba * 6, q = y - o.ba * 4; path(function () { g.moveTo(x - s * 11, i); g.quadraticCurveTo(x, y - 4, x + s * 11, q); }, 0, '#24120C', 5.4); });      /* 眉毛：生氣時中間低、難過時中間高 */
    if (hat > .05) [-1, 1].forEach(function (s) { at2(s * 34, -48, s * .32, hat, function () { if (o.c === 'w') { poly([[-17, 8], [0, -42], [17, 8]], COS.w[0]); poly([[-8, 4], [0, -24], [8, 4]], '#F0B7B7', 0); } else { path(function () { g.moveTo(-17, 8); g.quadraticCurveTo(-12, -30, s * 14, -30); g.quadraticCurveTo(20, -8, 17, 8); g.closePath(); }, COS.p[0]); path(function () { g.moveTo(-8, 4); g.quadraticCurveTo(-5, -16, s * 9, -18); g.quadraticCurveTo(11, -6, 9, 4); g.closePath(); }, COS.p[1], 0); } }); });
    if (hat > .3 && o.c === 'm') at2(48, -40, 0, hat, function () { for (var i = 0; i < 5; i++) ell(cos(i * TAU / 5) * 9, sin(i * TAU / 5) * 9, 7, 7, '#fff', INK, 2.6); ell(0, 0, 6, 6, '#FFC94A', INK, 2.6); });
    if (o.swt > .3) { var q = (t * 1.3) % 1; g.globalAlpha *= o.swt; path(function () { var x = -58, y = -30 + q * 26; g.moveTo(x, y - 10); g.bezierCurveTo(x + 9, y + 2, x + 6, y + 9, x, y + 9); g.bezierCurveTo(x - 6, y + 9, x - 9, y + 2, x, y - 10); }, '#8FD0F2', INK, 2.6); }
    if (o.tear > .3) [-1, 1].forEach(function (s) { for (i = 0; i < 2; i++) { var q = (t * 1.8 + i * .5) % 1; ell(s * (40 + q * 34), -2 - sin(q * PI) * 22 + q * 22, 4.5, 6, '#8FD0F2', INK, 2.4); } });
  });
  if (!behind) { var L = ry < ly; if (L) { arm(1, rx, ry, o.rh, o.er); brick(); arm(-1, lx, ly, o.lh, o.el); } else { arm(-1, lx, ly, o.lh, o.el); brick(); arm(1, rx, ry, o.rh, o.er); } }
  /* 用力的星星（敲、拍、踏） */
  if (o.big > .5) { var hx2 = nx + (abs(rx) > 60 ? rx + 18 : 0), hy2 = ny + (abs(rx) > 60 ? ry - 4 : -14); if (abs(rx) < 110) for (i = 0; i < 6; i++) { var an = i * TAU / 6 + .3; path(function () { g.moveTo(hx2 + cos(an) * 15, hy2 + sin(an) * 15); g.lineTo(hx2 + cos(an) * (15 + 15 * o.big), hy2 + sin(an) * (15 + 15 * o.big)); }, 0, '#E7912B', 5); } }
  g.restore();
  /* 說話的位置，給聲波用 */
  return { x: S * (cx + tn), y: S * (o.y - bounce + cy + 28), hx: S * cx, hy: S * (o.y - bounce + cy - 60) };
}

/* ---------- 場景裡的角色 ---------- */
function wolf(o, t) {
  var run = o.run || 0, a = sin(t * 17) * run, sh = (o.shake || 0) * sin(t * 60) * 2.5, pf = o.puff || 0, mo = max(o.mo || 0, 0), an = o.an == null ? .6 : o.an, C = '#7C8A9B', D = '#5E6B7A', L = '#D5DCE3';
  g.translate(sh, -abs(a) * 7 - (o.jump || 0) * abs(sin(t * 10.5)) * 22);
  var w = sin(t * 4.4) * 8;
  path(function () { g.moveTo(18, -52); g.bezierCurveTo(52, -46, 66, -66 + w, 78, -100 + w); g.bezierCurveTo(98, -62 + w, 70, -24, 18, -34); g.closePath(); }, C); path(function () { g.moveTo(62, -76 + w); g.quadraticCurveTo(70, -86 + w, 78, -100 + w); g.quadraticCurveTo(86, -84 + w, 80, -66 + w); g.quadraticCurveTo(72, -72 + w, 62, -76 + w); }, L, INK, 3);
  tube([[-12, -50], [-14 - a * 20, -8 - max(0, a) * 16]], 17, D); tube([[12, -50], [14 + a * 20, -8 - max(0, -a) * 16]], 17, D);
  ell(-20 - a * 20, -5 - max(0, a) * 16, 16, 8, D); ell(8 + a * 20, -5 - max(0, -a) * 16, 16, 8, D);
  ell(0, -86, 34 + pf * 13, 48 + pf * 5, C); ell(-10, -82, 21 + pf * 11, 36 + pf * 4, L, 0);
  path(function () { g.moveTo(-31, -66); g.quadraticCurveTo(0, -54, 32, -66); g.quadraticCurveTo(32, -38, 20, -36); g.lineTo(-20, -36); g.quadraticCurveTo(-32, -40, -31, -66); }, '#3F6E8C'); rr(4, -58, 15, 14, 2, '#E7B14A', INK, 2.6);
  var ax = o.ax == null ? -40 : o.ax, ay = o.ay == null ? -72 : o.ay, k = joint(-6, -112, ax, ay, 38, 38, 1); 
  at2(-4, -150 - pf * 5, (o.ht || 0) * PI / 180, 0, function () {
    [[6, -1], [24, 1]].forEach(function (q) { poly([[q[0] - 13, -18], [q[0] + 4 + q[1] * 2, -62], [q[0] + 15, -14]], C); poly([[q[0] - 5, -20], [q[0] + 4 + q[1] * 2, -46], [q[0] + 8, -18]], '#F0B7B7', 0); });
    ell(4, 0, 35, 32, C);
    var r = o.ro || 0; if (r > .5) { path(function () { g.moveTo(-14, -14); g.quadraticCurveTo(-46, -12, -56, 0); g.quadraticCurveTo(-48, 20, -10, 22); g.closePath(); }, L); ell(-56, 4, 7, 10, '#7E2420'); if (pf > .3) ell(-22, 8, 17, 16, L, INK, 3); }
    else { if (mo > .08) path(function () { g.moveTo(-10, 6); g.lineTo(-56, 6); g.quadraticCurveTo(-56, 12 + mo * 26, -36, 12 + mo * 28); g.quadraticCurveTo(-12, 16 + mo * 24, -6, 10); g.closePath(); }, '#7E2420');
      if (mo > .08) path(function () { g.moveTo(-6, 12); g.quadraticCurveTo(-30, 10 + mo * 24, -54, 8 + mo * 24); g.quadraticCurveTo(-50, 22 + mo * 26, -30, 22 + mo * 26); g.quadraticCurveTo(-4, 24 + mo * 18, 2, 18); g.closePath(); }, L);
      path(function () { g.moveTo(-14, -16); g.quadraticCurveTo(-52, -18, -66, -6); g.quadraticCurveTo(-68, 8, -52, 9); g.quadraticCurveTo(-26, 14, 0, 12); g.closePath(); }, L);
      if (mo > .08) [-50, -38, -26].forEach(function (x) { poly([[x - 5, 8], [x + 5, 9], [x, 18]], '#fff', INK, 2); }); else path(function () { g.moveTo(-52, 9); g.quadraticCurveTo(-28, 16, -8, 6); }, 0, INK, 3.4); }
    if (r <= .5) ell(-64, -8, 9, 7.5, INK, 0); else ell(-54, -8, 8, 6.5, INK, 0);
    var e = o.eye == null ? 1 : o.eye; if (e < .15) path(function () { g.moveTo(-18, -14); g.quadraticCurveTo(-10, -8, -2, -14); }, 0, INK, 4); else { g.save(); ell(-9, -14, 9, 11 * e, '#FFE27A', INK, 3); g.clip(); ell(-12 + (o.px || 0) * 4, -13 + (o.py || 0) * 6, 4, 5.5, INK, 0); g.restore(); }
    path(function () { g.moveTo(-22, -26 + an * 4 - (o.br || 0)); g.lineTo(2, -28 - an * 5 - (o.br || 0)); }, 0, INK, 5);
    if (o.tg) at2(-34 + sin(t * 9) * 12, 12, 0, 1, function () { path(function () { g.moveTo(-6, 0); g.bezierCurveTo(-7, 15, 7, 15, 6, 0); g.closePath(); }, '#F0807A', INK, 2.6); });
  });
  tube([[-6, -112], k, [ax, ay]], 14, D); if (o.point) hand(ax, ay, -PI / 2, 'p', .9, D, INK, 1); else hand(ax, ay, Math.atan2(ay - k[1], ax - k[0]), o.fist ? 'f' : 'c', .85, D, INK, -1);
}
var PIG = { 1: ['#F2C84B', '#D9A32B'], 2: ['#B77FD1', '#8E55AB'], 3: ['#3D7DC4', '#2C5B94'], 4: ['#F4F0E6', '#D94F3A'] };
function pig(o, t) {
  var n = o.n || 1, K = PIG[n], C = '#FFC2C8', D = '#F092A0', run = o.run || 0, a = sin(t * 18 + n) * run, d = o.dance || 0, la = o.laugh || 0, sh = (o.shake || 0) * sin(t * 58 + n) * 2.6, y = abs(a) * 8 + d * abs(sin(t * 8)) * 14 + la * abs(sin(t * 15 + n)) * 5, sl = o.sleep || 0, i;
  if (n === 4) g.scale(1.22, 1.22);
  g.translate(sh, -y); g.rotate(d * sin(t * 8) * .1 + sl * -1.35); if (sl) g.translate(sl * 34, sl * -2);
  path(function () { g.moveTo(34, -44); g.bezierCurveTo(56, -56, 54, -30, 46, -38); g.bezierCurveTo(40, -46, 58, -56, 62, -42); }, 0, D, 5);
  tube([[-14, -20], [-15 - a * 8, -6 - max(0, a) * 12]], 14, C); tube([[14, -20], [15 + a * 8, -6 - max(0, -a) * 12]], 14, C);
  ell(0, -44, 37, 34, C);
  if (n === 3 || n === 1) { path(function () { g.moveTo(-35, -48); g.quadraticCurveTo(0, -38, 35, -48); g.quadraticCurveTo(38, -10, 0, -10); g.quadraticCurveTo(-38, -10, -35, -48); }, K[0]); if (n === 3) { rr(-14, -58, 28, 22, 4, K[0], INK, 3); path(function () { g.moveTo(-13, -56); g.lineTo(-22, -72); g.moveTo(13, -56); g.lineTo(22, -72); }, 0, INK, 7); path(function () { g.moveTo(-13, -56); g.lineTo(-22, -72); g.moveTo(13, -56); g.lineTo(22, -72); }, 0, K[0], 3.4); } }
  else path(function () { g.moveTo(-32, -56); g.quadraticCurveTo(0, -46, 32, -56); g.lineTo(44, -18); g.quadraticCurveTo(0, -4, -44, -18); g.closePath(); }, K[0]);
  if (n === 4) for (i = -1; i < 2; i++) ell(i * 18, -28 + abs(i) * -3, 4, 4, K[1], 0);
  var up = o.arm || 0, lh = [-46 + (o.fwd || 0) * 24, -40 - up * 56], rh = [46 - (o.fwd || 0) * 24, -40 - up * 56]; if (d) { lh = [-50, -78 + sin(t * 8) * 20]; rh = [50, -78 - sin(t * 8) * 20]; } if (la > .3) rh = [o.pt ? 62 : 16, o.pt ? -64 : -42];
  tube([[-28, -58], lh], 12, C); tube([[28, -58], rh], 12, C);
  if (o.brick) at2((lh[0] + rh[0]) / 2, (lh[1] + rh[1]) / 2 - 4, 0, 1, function () { rr(-24, -11, 48, 22, 4, '#D9694F', INK, 3.4); });
  at2(0, -92 + (o.hy || 0), (o.ht || 0) * PI / 180, 0, function () {
    [-1, 1].forEach(function (s) { path(function () { g.moveTo(s * 10, -28); g.quadraticCurveTo(s * 18, -52, s * 38, -46); g.quadraticCurveTo(s * 40, -26, s * 30, -14); g.closePath(); }, D); });
    ell(0, 0, 37, 33, C); var e = sl > .5 ? 0 : o.eye == null ? 1 : o.eye;
    [-1, 1].forEach(function (s) { if (e < .2) path(function () { g.moveTo(s * 15 - 7, -6); g.quadraticCurveTo(s * 15, la > .3 ? -14 : 0, s * 15 + 7, -6); }, 0, INK, 3.6); else { ell(s * 15 + (o.px || 0) * 2, -6 + (o.py || 0) * 2, 5 * min(1.2, e), 6.4 * e, INK, 0); ell(s * 15 - 1.5 + (o.px || 0) * 2, -9 + (o.py || 0) * 2, 1.9, 2.1, '#fff', 0); } if (o.sad) path(function () { g.moveTo(s * 23, -15); g.lineTo(s * 9, -20); }, 0, INK, 3); if (o.brave) path(function () { g.moveTo(s * 23, -21); g.lineTo(s * 9, -16); }, 0, INK, 3.6); ell(s * 26, 6, 6, 4, 'rgba(230,80,90,.4)', 0); });
    ell(0, 6, 14, 10, D, INK, 3.2); ell(-5, 6, 2, 3.4, INK, 0); ell(5, 6, 2, 3.4, INK, 0);
    var mo = max(o.mo || 0, la > .3 ? .6 + .3 * sin(t * 15) : 0); if (mo > .1) ell(0, 21, 7, 2 + mo * 7, '#7E2420', INK, 2.8); else path(function () { g.moveTo(-8, 19); g.quadraticCurveTo(0, o.sad ? 15 : 25, 8, 19); }, 0, INK, 3);
    if (n === 1) { ell(0, -29, 44, 10, K[0]); path(function () { g.moveTo(-25, -31); g.quadraticCurveTo(-22, -60, 0, -60); g.quadraticCurveTo(22, -60, 25, -31); g.closePath(); }, K[0]); path(function () { g.moveTo(-25, -36); g.quadraticCurveTo(0, -28, 25, -36); }, 0, '#D94F3A', 6); }
    if (n === 2) at2(22, -34, .3, 1, function () { poly([[0, 0], [-20, -13], [-20, 13]], K[0]); poly([[0, 0], [20, -13], [20, 13]], K[0]); ell(0, 0, 6, 6, K[1]); });
    if (n === 3) path(function () { g.moveTo(-34, -14); g.quadraticCurveTo(-26, -44, 0, -44); g.quadraticCurveTo(26, -44, 34, -14); g.quadraticCurveTo(0, -28, -34, -14); }, '#D94F3A');
    if (n === 4) { ell(-24, -30, 9, 9, '#fff', INK, 2.8); ell(-24, -30, 4, 4, '#FFC94A', INK, 2); }
  });
  if (sl > .6) zzz(20, -120, t, 1);
}
function house(o, t) {
  var n = o.n || 1, b = o.b == null ? 1 : o.b, fly = o.fly || 0, wob = (o.wob || 0) * sin(t * 42) * .035, i, W = 128, HH = 92; if (b <= .01) return;
  if (fly > .02 && n < 3) { var N = 26; for (i = 0; i < N; i++) { var u = clamp(fly * 1.35 - rnd(i) * .3, 0, 1), x0 = (rnd(i + 50) - .5) * W, y0 = -rnd(i + 90) * 130, dx = -(140 + rnd(i + 7) * 300) * u, dy = -(60 + rnd(i + 21) * 190) * sin(u * PI * .8) * 1; g.save(); g.translate(x0 + dx, y0 + dy); g.rotate(rnd(i + 3) * 6 + u * 13 * (rnd(i) - .3)); g.globalAlpha *= clamp(1.6 - u * 1.4, 0, 1); if (n === 1) rr(-22, -3.5, 44, 7, 3, i % 2 ? '#F2C84B' : '#E0AE35', INK, 2.4); else rr(-26, -5, 52, 10, 5, i % 2 ? '#A9713F' : '#8A5930', INK, 2.8); g.restore(); } return; }
  g.save(); g.rotate(wob + (o.tilt || 0) * -.13); if (b < 1) { g.beginPath(); g.rect(-120, -190 * b, 240, 400); g.clip(); }
  var c = n === 1 ? ['#F2C84B', '#D9A32B', '#E0AE35'] : n === 2 ? ['#B9824E', '#8A5930', '#A06C3C'] : ['#D9694F', '#B9452F', '#9C3825'];
  if (n === 3) { rr(28, -168, 26, 50, 3, c[1]); rr(24, -174, 34, 12, 3, c[2]); if (o.smoke) for (i = 0; i < 3; i++) { var q = (t * .5 + i / 3) % 1; g.globalAlpha = .75 * (1 - q); ell(42 + sin(q * 6) * 9, -184 - q * 44, 8 + q * 12, 7 + q * 10, '#fff', 0); g.globalAlpha = 1; } }
  rr(-W / 2, -HH, W, HH, 4, c[0]);
  g.save(); g.beginPath(); g.rect(-W / 2 + 2, -HH + 2, W - 4, HH - 4); g.clip();
  if (n === 1) for (i = 0; i < 26; i++) { var x = -W / 2 + i * 5.2; path(function () { g.moveTo(x, -HH); g.lineTo(x + (rnd(i) - .5) * 9, 0); }, 0, c[1], 2.4); }
  if (n === 2) for (i = 0; i < 6; i++) { rr(-W / 2 - 4, -HH + i * 16, W + 8, 16, 7, i % 2 ? c[0] : c[2], c[1], 2.6); }
  if (n === 3) for (i = 0; i < 6; i++) { path(function () { g.moveTo(-W / 2, -HH + i * 16); g.lineTo(W / 2, -HH + i * 16); for (var j = 0; j < 5; j++) { var x = -W / 2 + j * 30 + (i % 2 ? 15 : 0); g.moveTo(x, -HH + i * 16); g.lineTo(x, -HH + i * 16 + 16); } }, 0, '#F6C9B2', 2.6); }
  g.restore();
  poly([[-W / 2 - 18, -HH + 4], [0, -HH - 62], [W / 2 + 18, -HH + 4]], n === 3 ? '#5E6B7A' : c[2]);
  if (n < 3) for (i = -4; i < 5; i++) path(function () { g.moveTo(i * 3, -HH - 52 + abs(i) * 5); g.lineTo(i * 17, -HH); }, 0, c[1], 2.6); else for (i = 0; i < 3; i++) path(function () { var y = -HH - 8 - i * 17, w = 62 - i * 21; g.moveTo(-w, y); g.lineTo(w, y); }, 0, '#46515E', 2.6);
  var dr = o.door || 0; rr(-18, -56, 36, 56, [16, 16, 0, 0], dr > .1 ? '#FFE9A8' : '#7A4A2C'); if (dr > .1) { g.save(); g.translate(-18, 0); g.scale(max(.12, 1 - dr * .85), 1); rr(0, -56, 36, 56, [16, 16, 0, 0], '#7A4A2C'); g.restore(); } else ell(10, -28, 3, 3, '#FFC94A', INK, 2);
  if (o.win !== 0) [-44, 44].forEach(function (x) { rr(x - 13, -64, 26, 24, 4, o.lit ? '#FFE27A' : '#CDE8F6', INK, 3.2); if (o.peek) { ell(x, -46, 10, 9, '#FFC2C8', INK, 2.6); ell(x - 4, -49, 1.7, 2.2, INK, 0); ell(x + 4, -49, 1.7, 2.2, INK, 0); ell(x, -44, 3.6, 2.6, '#F092A0', INK, 1.8); } });
  g.restore();
}
function zzz(x, y, t, a) { for (var i = 0; i < 3; i++) { var q = (t * .45 + i / 3) % 1; g.save(); g.globalAlpha *= a * sin(q * PI); g.font = '900 ' + (15 + q * 22) + 'px Arial, sans-serif'; g.lineWidth = 5; g.strokeStyle = '#fff'; g.fillStyle = '#1F5FA8'; g.strokeText('Z', x + q * 42 + sin(q * 7) * 6, y - q * 46); g.fillText('Z', x + q * 42 + sin(q * 7) * 6, y - q * 46); g.restore(); } }
var SPR = {
  wolf: wolf, pig: pig, house: house,
  pot: function (o, t) { ell(0, -4, 56, 12, 'rgba(0,0,0,.25)', 0); for (var i = 0; i < 5; i++) path(function () { var x = -34 + i * 17, h = 15 + sin(t * 11 + i * 2) * 6; g.moveTo(x - 9, 0); g.quadraticCurveTo(x - 6, -h * .5, x, -h); g.quadraticCurveTo(x + 7, -h * .5, x + 9, 0); g.closePath(); }, i % 2 ? '#FFB13B' : '#F2742E', 0); path(function () { g.moveTo(-58, -62); g.quadraticCurveTo(-62, -10, -30, -9); g.lineTo(30, -9); g.quadraticCurveTo(62, -10, 58, -62); g.closePath(); }, '#4A545F'); ell(0, -62, 60, 13, '#4A545F'); ell(0, -61, 51, 9, '#F2A33A', INK, 3); for (i = 0; i < 3; i++) { var q = (t * 1.4 + i / 3) % 1; ell(-26 + i * 26, -61, 6 * q, 4 * q, '#FFD27A', INK, 1.6); } },
  splash: function (o, t) { var u = o.u || 0; if (u <= .01 || u >= .99) return; for (var i = 0; i < 22; i++) { var a = -PI * (.12 + .76 * rnd(i)), v = 120 + rnd(i + 30) * 170, x = cos(a) * v * u, y = sin(a) * v * u * 1.25 + 190 * u * u; g.globalAlpha = clamp(2 - u * 2, 0, 1); ell(x, y, 6 + rnd(i + 9) * 9, 7 + rnd(i + 9) * 11, i % 3 ? '#F2A33A' : '#FFD27A', INK, 3); } g.globalAlpha = 1; },
  sun: function (o, t) { at2(0, 0, t * .35, 1, function () { for (var i = 0; i < 12; i++) { var a = i * TAU / 12; path(function () { g.moveTo(cos(a) * 36, sin(a) * 36); g.lineTo(cos(a) * 52, sin(a) * 52); }, 0, '#F2A33A', 7); } }); ell(0, 0, 29, 29, '#FFD34E', '#E7912B', 4); },
  moon: function () { g.save(); path(function () { g.arc(0, 0, 32, 0, TAU); }, '#FFF0B8', '#E9CF7C', 3); ell(-8, -8, 6, 5, '#EBD58C', 0); ell(11, 7, 8, 6, '#EBD58C', 0); g.restore(); },
  cloud: function (o) { var c = o.dark ? '#7F90A3' : '#fff'; path(function () { g.moveTo(-56, 12); g.bezierCurveTo(-80, 8, -72, -24, -46, -20); g.bezierCurveTo(-38, -48, 4, -48, 14, -26); g.bezierCurveTo(46, -38, 66, -12, 52, 2); g.bezierCurveTo(60, 14, 40, 14, 40, 12); g.closePath(); }, c, o.dark ? '#5E6B7A' : '#B9D6E6', 3.4); },
  rain: function (o, t) { var a = o.a || 0; if (a < .02) return; g.globalAlpha *= a; for (var i = 0; i < 44; i++) { var x = -230 + rnd(i) * 460, y = -300 + ((rnd(i + 60) + t * 1.9) % 1) * 300; path(function () { g.moveTo(x, y); g.lineTo(x - 5, y + 19); }, 0, '#3F8FC4', 3.6); } },
  wind: function (o, t) { var a = o.a || 0; if (a < .02) return; for (var i = 0; i < 9; i++) { var q = (t * 1.7 + rnd(i)) % 1, x = 130 - q * 330, y = -30 - i * 17 + sin(q * 5 + i) * 8, L = 58 + rnd(i + 5) * 50; g.save(); g.globalAlpha *= a * sin(q * PI); path(function () { g.moveTo(x + L, y); g.quadraticCurveTo(x + L * .5, y - 10, x, y); g.bezierCurveTo(x - 18, y + 4, x - 16, y - 15, x - 5, y - 9); }, 0, '#fff', 9); path(function () { g.moveTo(x + L, y); g.quadraticCurveTo(x + L * .5, y - 10, x, y); g.bezierCurveTo(x - 18, y + 4, x - 16, y - 15, x - 5, y - 9); }, 0, '#5DA9D6', 4); g.restore(); } },
  puff: function (o, t) { var u = o.u || 0; if (u <= .01 || u >= .99) return; g.globalAlpha *= 1 - u; for (var i = 0; i < 3; i++) ell(-u * 46 - i * 8, sin(i * 2) * 5 - u * 9, 5 + u * 6 - i, 4 + u * 5 - i, '#fff', '#8EA3B5', 2.6); },
  notes: function (o, t) { var a = o.a || 0; if (a < .02) return; for (var i = 0; i < 4; i++) { var q = (t * .55 + i / 4) % 1; g.save(); g.globalAlpha *= a * sin(q * PI); g.translate(-60 + i * 42 + sin(q * 6 + i) * 9, -20 - q * 80); ell(0, 0, 8, 6, ['#D94F3A', '#1F5FA8', '#2F7A4B', '#8E55AB'][i], INK, 2.6, -.3); path(function () { g.moveTo(7, -2); g.lineTo(7, -28); g.quadraticCurveTo(18, -22, 17, -13); }, 0, INK, 3.6); g.restore(); } },
  bang: function (o, t) { var u = o.u || 0; if (u < .02) return; for (var i = 0; i < 8; i++) { var a = i * TAU / 8; path(function () { g.moveTo(cos(a) * 20, sin(a) * 20); g.lineTo(cos(a) * (24 + 24 * u), sin(a) * (24 + 24 * u)); }, 0, '#F2742E', 6); } },
  thump: function (o) { var u = o.u || 0; if (u <= .01 || u >= .99) return; g.globalAlpha *= 1 - u; [1, .66].forEach(function (k) { path(function () { g.ellipse(0, 0, 30 + u * 78 * k, 7 + u * 13 * k, 0, 0, TAU); }, 0, '#8F301F', 5); }); },
  bubble: function (o, t) { ell(-70, 56, 7, 6, '#fff', INK, 3); ell(-54, 40, 11, 9, '#fff', INK, 3); path(function () { g.moveTo(-56, 24); g.bezierCurveTo(-96, 14, -88, -40, -50, -38); g.bezierCurveTo(-36, -74, 28, -74, 40, -42); g.bezierCurveTo(84, -46, 88, 12, 52, 20); g.bezierCurveTo(30, 44, -34, 42, -56, 24); }, '#fff'); },
  wall: function (o) { var n = Math.floor((o.b == null ? 1 : o.b) * 30 + .001); for (var i = 0; i < n; i++) { var r = Math.floor(i / 6), c = i % 6; rr(-108 + c * 36 + (r % 2 ? 18 : 0), -(r + 1) * 19, 34, 17, 3, ['#D9694F', '#C9573D', '#E07C61'][(i * 7) % 3], INK, 2.8); } },
  heart: function (o, t) { var s = 1 + sin(t * 6) * .08; g.scale(s, s); path(function () { g.moveTo(0, 22); g.bezierCurveTo(-46, -8, -26, -40, 0, -18); g.bezierCurveTo(26, -40, 46, -8, 0, 22); }, '#E9576B'); },
  star: function (o, t) { var N = 14; for (var i = 0; i < N; i++) { var a = .35 + .65 * abs(sin(t * 1.6 + i * 1.9)); g.save(); g.globalAlpha *= a * (o.a == null ? 1 : o.a); ell(-270 + rnd(i) * 540, -300 + rnd(i + 40) * 170, 2.6, 2.6, '#FFF6C9', 0); g.restore(); } },
  confetti: function (o, t) { var a = o.a || 0; if (a < .02) return; for (var i = 0; i < 40; i++) { var q = (t * .35 + rnd(i)) % 1; g.save(); g.globalAlpha *= a; g.translate(-330 + rnd(i + 11) * 660 + sin(q * 9 + i) * 14, -330 + q * 340); g.rotate(q * 12 + i); g.fillStyle = ['#D94F3A', '#FFC94A', '#2F7A4B', '#1F5FA8', '#B77FD1'][i % 5]; g.fillRect(-6, -3, 12, 6 * abs(cos(q * 15 + i)) + 1); g.restore(); } }
};
function spAt(s, t) { var o = {}, k, b = s[1], tr = s[2] || []; for (k in b) o[k] = b[k]; for (var i = 0; i < tr.length; i++) { if (tr[i][0] > t) break; var u = smooth((t - tr[i][0]) / (tr[i][2] || .3)), q = tr[i][1]; for (k in q) o[k] = typeof q[k] === 'number' && typeof (o[k] == null ? 0 : o[k]) === 'number' ? lerp(o[k] == null ? (k === 's' || k === 'al' ? 1 : 0) : o[k], q[k], u) : q[k]; } return o; }

/* ---------- 舞台 ---------- */
function backdrop(W, bg, t, nt, up) {
  up = up || 0;
  var i, sky = g.createLinearGradient(0, 0, 0, GROUND);
  if (bg === 'hall') { sky.addColorStop(0, '#FCE3B4'); sky.addColorStop(1, '#FFF3D8'); } else { sky.addColorStop(0, nt > .5 ? '#1D2B4F' : '#8FD0F2'); sky.addColorStop(1, nt > .5 ? '#48608F' : '#E4F5FC'); }
  g.fillStyle = sky; g.fillRect(0, -up, W, H + up);
  if (bg === 'inside') { g.fillStyle = '#B9563F'; g.fillRect(0, -up, W, H + up); g.strokeStyle = '#D8886F'; g.lineWidth = 3; for (i = 0; i < 16; i++) { g.beginPath(); g.moveTo(0, i * 24); g.lineTo(W, i * 24); for (var j = 0; j < W / 52 + 1; j++) { var x = j * 52 + (i % 2 ? 26 : 0); g.moveTo(x, i * 24); g.lineTo(x, i * 24 + 24); } g.stroke(); } }
  else if (bg !== 'hall') { path(function () { g.moveTo(0, 268); g.quadraticCurveTo(W * .25, 196, W * .5, 262); g.quadraticCurveTo(W * .78, 200, W, 256); g.lineTo(W, GROUND + 4); g.lineTo(0, GROUND + 4); }, nt > .5 ? '#2C4A50' : '#A7D99B', 0); path(function () { g.moveTo(0, 312); g.quadraticCurveTo(W * .4, 280, W, 308); g.lineTo(W, GROUND + 6); g.lineTo(0, GROUND + 6); }, nt > .5 ? '#34594E' : '#7CC47A', 0); }
}
function floor(W) { g.fillStyle = '#C98F56'; g.fillRect(0, GROUND + 4, W, H - GROUND); g.strokeStyle = '#A9713F'; g.lineWidth = 3; g.beginPath(); for (var i = 1; i < 4; i++) { g.moveTo(0, GROUND + 4 + i * i * 7 + 14 * i); g.lineTo(W, GROUND + 4 + i * i * 7 + 14 * i); } g.stroke(); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(0, GROUND + 4); g.lineTo(W, GROUND + 4); g.stroke(); }
function curtain(W, up) {
  up = up || 0; [0, 1].forEach(function (s) { g.save(); if (s) { g.translate(W, 0); g.scale(-1, 1); } path(function () { g.moveTo(-6, -6 - up); g.lineTo(46, -6 - up); g.lineTo(46, -6); g.quadraticCurveTo(40, 150, 16, 236); g.quadraticCurveTo(34, 300, 24, GROUND + 26); g.lineTo(-6, GROUND + 26); }, '#B9342E'); path(function () { g.moveTo(14, -up); g.lineTo(14, 0); g.quadraticCurveTo(16, 130, 4, 226); g.moveTo(31, -up); g.lineTo(31, 0); g.quadraticCurveTo(30, 140, 11, 230); }, 0, '#8C201D', 3.6); rr(-8, 226, 32, 13, 5, '#FFC94A', INK, 3); g.restore(); }); var n = Math.ceil(W / 58); for (var i = 0; i < n; i++) path(function () { g.moveTo(i * W / n, -4 - up); g.lineTo((i + 1) * W / n, -4 - up); g.quadraticCurveTo((i + .5) * W / n, 44 - up, i * W / n, -4 - up); }, i % 2 ? '#B9342E' : '#CF453C', INK, 3); }
var LV = [.62, .8, 1, 1.28, 1.6];
function wave(m, w, t) { /* 從嘴巴出來的聲波：越大聲越大、越高音越往上、顏色越紅 */
  var c = ['#1F5FA8', '#2E86B8', '#2F9A5B', '#E7912B', '#D94F3A']; (w || []).forEach(function (q) { var u = (t - q[0]) / .55; if (u <= 0 || u >= 1) return; for (var i = 0; i < 1 + q[2]; i++) { var r = 20 + (u * 46 + i * 12) * LV[q[2]], a = (q[3] - 2) * -.34; g.save(); g.globalAlpha *= (1 - u) * (1 - i * .14); g.beginPath(); g.arc(m.x + 12, m.y, r, a - .5, a + .5); g.strokeStyle = '#fff'; g.lineWidth = 9 * LV[q[2]]; g.lineCap = 'round'; g.stroke(); g.strokeStyle = c[q[3]]; g.lineWidth = 4.6 * LV[q[2]]; g.stroke(); g.restore(); } });
}
function badge(x, y, txt, u) { g.save(); g.translate(x, y); g.scale(ease(u * 4), ease(u * 4)); g.font = '900 25px "PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif'; var w = g.measureText(txt).width + 34; rr(-w / 2, -21, w, 42, 21, '#1F5FA8'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 2); g.restore(); }
var cache = new WeakMap();
function tracks(l) { var c = cache.get(l); if (!c) { c = { a: compile(l.m && l.m.length ? l.m : [[0, 'stand']]) }; cache.set(l, c); } return c; }
/* 選項：solo＝只畫小演員（置中）、mute＝沒有聲音（嘴巴不動、沒有聲波）、clear＝透明背景 */
function draw(ctx, w, h, l, t, o) {
  o = o || {}; g = ctx; var k = h / H, W = w / k, solo = !!o.solo, up = 0; if (!solo && W < 600) { k = w / 600; W = 600; up = Math.max(0, h / k - H); } var cx = solo ? W / 2 : W * (W > 700 ? .33 : .3), sx = W * (W > 700 ? .735 : .75), ss = W > 700 ? 1.06 : .9; if (solo && W < 300) { k = w / 300; W = 300; }
  if (solo && W === 300) up = Math.max(0, h / k - H); g.save(); g.scale(k, k); g.translate(0, h / k < H ? h / k - H : up); g.lineCap = g.lineJoin = 'round';
  var sc = l.g || [], bg = l.bg || 'day', nt = bg === 'night' ? 1 : 0;
  backdrop(W, bg, t, nt, up); if (nt) at2(W * .5, GROUND, 0, 1, function () { SPR.star({}, t); });
  var late = [], sp = function (s) { var q = spAt(s, t); g.save(); if (s[1].abs) g.translate(W * s[1].abs, q.y || 0); else g.translate(sx + (q.x || 0) * ss, GROUND + (q.y || 0) * ss); g.globalAlpha *= q.al == null ? 1 : clamp(q.al, 0, 1); var z = ss * (q.s == null ? 1 : q.s); g.scale(q.f ? -z : z, z); if (q.r) g.rotate(q.r * PI / 180); SPR[s[0]](q, t); g.restore(); };
  if (!solo) sc.forEach(function (s) { if (s[1].front) late.push(s); else sp(s); });
  floor(W); if (!solo) late.forEach(sp); curtain(W, up);
  var st = at(tracks(l).a, t), wd = null, i, W2 = l.w || [];
  if (!o.mute) for (i = 0; i < W2.length; i++) if (t >= W2[i][0] && t < W2[i][1]) { var ph = (t - W2[i][0]) / max(.12, W2[i][1] - W2[i][0]); wd = { o: (.24 + W2[i][2] * .15) * (.55 + .45 * abs(sin(ph * PI * max(1, Math.round((W2[i][1] - W2[i][0]) / .22))))) }; }
  /* 聚光燈 */
  g.save(); g.globalAlpha = .28; path(function () { g.moveTo(cx - 34, -10 - up); g.lineTo(cx + 34, -10 - up); g.lineTo(cx + 132, FLOOR + 6); g.quadraticCurveTo(cx, FLOOR + 34, cx - 132, FLOOR + 6); }, '#FFF6C9', 0); g.restore();
  var m; g.save(); g.translate(cx + st.x, FLOOR); m = child(st, t, wd); if (st.zz > .4) zzz(m.hx + 40, m.hy, t, st.zz); g.restore();
  if (!o.mute) { g.save(); g.translate(cx + st.x, FLOOR); wave(m, W2, t); g.restore(); }
  (l.p || []).forEach(function (q) { if (t >= q[0] && t < q[1]) badge(cx + (solo ? 0 : 0), 62, q[2] || '停！', min(1, (t - q[0]))); });
  g.restore();
}
return { draw: draw, H: H, POSE: POSE, SPR: SPR, LV: LV, set: function (c) { g = c; }, at2: at2, backdrop: backdrop, floor: floor, GROUND: GROUND, badge: badge };
})();
