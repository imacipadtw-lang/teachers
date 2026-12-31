/* 會動的小演員和雪地場景：全部用程式畫（原創），沒有圖檔。故事裡的角色不畫臉，只畫穿外套、戴毛帽的背影（綠＝青蛙、橘＝蟾蜍）。
  每一句的動作時間表在加密的 pack.bin 裡，這裡只有「怎麼畫」。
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
var ZERO = { x: 0, y: 0, rot: 0, cr: 0, lean: 0, hx: 0, hy: 0, ht: 0, lx: -50, ly: 108, rx: 50, ry: 108, el: 1, er: 1, fl: -22, fly: 0, fr: 22, fry: 0, eye: 1, px: 0, py: 0, tn: 0, br: 0, ba: 0, mo: 0, mw: 1, ms: .7, ro: 0, pf: 0, tg: 0, ch: 0, sh: 0, hs: 1, bow: 0, spin: 0, swt: 0, tear: 0, zz: 0, brick: 0, big: 0, tth: 0, aim: 0, rp: 0, pp: 0,
  kshake: 0, krun: 0, klaugh: 0, ksnore: 0, kbounce: 0, kwave: 0, kwag: 0, kno: 0, kclimb: 0, kjump: 0, ksniff: 0, kpat: 0, kblow: 0 };
var REIN = { cr: 46, lx: -24, ly: 50, lh: 'f', rx: 24, ry: 50, rh: 'f', fl: -32, fr: 32, ms: .5, eye: 1.1, rp: 1 };                      /* rp：手上想像的繩子。坐在雪橇上抓繩子 */
function R(o) { return Object.assign({}, REIN, o); }
var POSE = {
  stand: {}, proud: { ms: 1, ch: .5, br: 3 }, relax: { ms: 1, lx: -56, ly: 104, rx: 56, ry: 104 },
  open: { lx: -106, ly: -22, rx: 106, ry: -22, ms: 1, ch: .8, eye: 1.1, br: 4 }, armsup: { lx: -78, ly: -78, rx: 78, ry: -78, ms: 1, mo: .3, eye: 1.05 },
  bow: { bow: 1, eye: 0, ms: .8, lx: -46, ly: 70, rx: 46, ry: 70 }, heart: { rx: 12, ry: 40, rh: 'h', ms: .7, br: 2 }, true: { ms: .55, br: 1, eye: 1 },
  akimbo: { lx: -40, ly: 74, lh: 'f', rx: 40, ry: 74, rh: 'f', el: 1.6, er: 1.6, ch: 1, ba: .55, ms: .35, eye: 1.05, hy: -4, fl: -30, fr: 30, y: -2 },
  run: { krun: 1, eye: 1.3, br: 6, ba: -.4, mo: .4, ms: -.2, swt: 1 },
  listen: { rx: 40, ry: 30, lx: -66, ly: -44, lh: 'h', ht: -9, eye: 1.15, br: 6, px: -.8, ms: .2 },
  knockA: { rx: 62, ry: -30, rh: 'f', tn: .4, px: .6, ms: .6 }, knockB: { rx: 96, ry: -24, rh: 'f', tn: .5, px: .8, ms: .6, lean: 4, big: .6 },
  doorA: { rx: 44, ry: 26, rh: 'o', tn: .4, px: .6, ms: .6 }, doorB: { rx: 106, ry: 8, rh: 'o', tn: .5, px: .7, ms: .8, br: 3, lean: 5 },
  /* 1 起床 */
  call: { lx: -27, ly: -20, lh: 'h', rx: 27, ry: -20, rh: 'h', tn: -.5, px: -.6, mo: .4, eye: 1.15, br: 4, ms: 1, y: -3 },
  wonder: { lx: -88, ly: -78, rx: 88, ry: -78, tn: -.2, ms: 1, mo: .4, eye: 1.2, br: 6, ch: .6, py: -.4, y: -4 },
  wontbed: { lx: 30, ly: 20, lh: 'h', rx: -30, ry: 26, rh: 'h', sh: .6, eye: .5, ms: -.4, ba: .3, cr: 8, tn: .5, px: .5, kno: 1 },
  hugbed: { lx: 30, ly: 20, lh: 'h', rx: -30, ry: 26, rh: 'h', sh: .8, eye: .4, ms: .9, cr: 10, ht: 9, tn: .3 },
  outside: { rx: 106, ry: -34, rh: 'o', tn: -.2, px: .5, ms: 1, ch: .4, br: 3 }, beckon: { rx: 72, ry: -36, rh: 'o', kwave: .8, tn: -.5, px: -.6, ms: 1, br: 3 },
  blahA: { lx: -30, ly: 6, lh: 'h', tn: .5, px: .5, eye: .5, ms: -.6, cr: 8, ba: .4 }, blah: { lx: -100, ly: 4, lh: 'o', tn: .5, px: .6, ht: 9, ms: -.7, mo: .3, eye: .5, ba: .5, cr: 8 },
  tugshirt: { lx: -28, ly: 58, lh: 'f', rx: 28, ry: 58, rh: 'f', tn: .3, py: .8, ms: -.6, ba: -.4, cr: 8, hy: 5 },
  /* 2 穿衣服 */
  present: { lx: -34, ly: 38, lh: 'h', rx: 34, ry: 38, rh: 'h', hs: 1.2, ms: 1, tn: -.4, px: -.4, br: 4 },
  coatA: { lx: -46, ly: -98, lh: 'f', rx: 46, ry: -98, rh: 'f', y: -6, py: -.8, ms: .6, br: 5 }, coatB: { lx: -46, ly: 64, lh: 'f', rx: 46, ry: 64, rh: 'f', cr: 36, py: .6, ba: .5, ms: .2, tth: 1, mo: .15, fl: -30, fr: 30 },
  pantsA: { lx: -30, ly: 112, lh: 'f', rx: 30, ry: 112, rh: 'f', cr: 60, hy: 12, py: .8, ba: .3, ms: .2, fl: -32, fr: 32 }, pantsB: { lx: -34, ly: 38, lh: 'f', rx: 34, ry: 38, rh: 'f', y: -12, ch: .9, ba: .5, eye: .7, ms: .6, tth: 1, mo: .15 },
  hatA: { lx: -44, ly: -108, lh: 'h', rx: 44, ry: -108, rh: 'h', ms: .9, py: -.7, br: 4 }, hatB: { lx: -48, ly: -82, lh: 'h', rx: 48, ry: -82, rh: 'h', ms: .9, cr: 12, hy: 4 },
  scarfA: { rx: -40, ry: 2, rh: 'f', lx: -54, ly: 60, lh: 'f', ms: .8, ht: -7 }, scarfB: { rx: 54, ry: -8, rh: 'f', lx: -54, ly: 50, lh: 'f', ms: .9, ht: 7 },
  tug: { lx: -52, ly: 0, lh: 'f', rx: 52, ry: 0, rh: 'f', kshake: .7, eye: 1.45, br: 9, ba: -.7, mo: .6, ms: -.4, swt: 1, hy: -7, cr: 10, tn: .2, fl: -30, fr: 30 },
  shrug: { lx: -88, ly: 22, rx: 88, ry: 22, sh: .9, ms: 1, ht: -9, tn: -.4, px: -.4, br: 6, eye: .9 },
  /* 3 上山 */
  trampR: { fr: 28, fry: -46, lx: -40, ly: 20, lh: 'f', rx: 50, ry: 66, rh: 'f', ba: .4, ms: -.2, lean: -4, y: -2 }, trampL: { fl: -28, fly: -46, rx: 40, ry: 20, rh: 'f', lx: -50, ly: 66, lh: 'f', ba: .4, ms: -.2, lean: 4, y: -2 }, trampD: { cr: 15, lx: -50, ly: 56, lh: 'f', rx: 50, ry: 56, rh: 'f', ba: .4, ms: -.3, eye: .8 },
  hillA: { rx: 74, ry: -98, rh: 'p', px: .7, py: -.8, tn: .3, ms: 1, eye: 1.2, br: 6, mo: .3 }, hillB: { rx: 104, ry: 50, rh: 'h', px: .8, py: .5, tn: .4, ms: 1, lean: 6, cr: 14 },
  notme: { lx: -44, ly: 34, lh: 'o', rx: 44, ry: 34, rh: 'o', hs: 1.45, x: -14, lean: -7, kno: 1, eye: 1.3, br: 7, ba: -.6, ms: -.6, cr: 12, sh: .6, tn: .2 },
  kind: { rx: 12, ry: 40, rh: 'h', ms: 1, tn: -.5, px: -.6, ht: -6, br: 2 }, patL: { lx: -98, ly: 2, lh: 'h', rx: 12, ry: 40, rh: 'h', ms: 1, tn: -.6, px: -.8, br: 2 },
  whooshA: { rx: -34, ry: 26, rh: 'h', lx: -54, ly: 84, ms: 1, tn: -.4, px: -.6, eye: 1.1 }, whooshB: { rx: 110, ry: 0, rh: 'h', lean: 8, ms: 1, mo: .4, px: .8, tn: .3, eye: 1.2, br: 5 },
  front: { rx: 32, ry: 70, rh: 'p', tn: -.5, px: -.5, ms: 1 }, back: { rx: 66, ry: -16, rh: 'b', ms: 1, tn: -.4, px: -.4, br: 5 },
  /* 4 滑下山、5 烏鴉：都坐在雪橇上 */
  rein: R({}), slide: R({ lean: 7, eye: 1.2, br: 3 }), go: R({ rp: 0, cr: 22, lx: -70, ly: -92, lh: 'o', rx: 70, ry: -92, rh: 'o', mo: .6, ms: 1, eye: 1.2, br: 6 }),
  bump: R({ rp: 0, cr: 0, y: -40, lx: -80, ly: -56, lh: 'o', rx: 80, ry: -56, rh: 'o', eye: 1.5, br: 10, mo: .6, ro: .6 }),
  secret: { rx: 54, ry: -14, rh: 'h', lean: 7, hy: 5, eye: 1.3, br: 7, ms: .1, cr: 8, lx: -50, ly: 88 },
  dodgeL: R({ lean: -12, rot: -9, eye: 1.35, br: 6, ms: -.2, ba: -.3 }), dodgeR: R({ lean: 12, rot: 9, eye: 1.35, br: 6, ms: -.2, ba: -.3 }),
  glad: R({ tn: 1, px: 1, ht: -8, ms: 1, eye: .85, br: 3 }), crouch: R({ cr: 68, eye: 1.2, ba: .4, ms: .2 }), leap: R({ cr: 10, y: -52, eye: 1.4, br: 9, mo: .4, ms: 1 }),
  steerL: R({ lx: -46, ly: 34, rx: 0, ry: 58, rot: -4, ms: .9 }), steerR: R({ rx: 46, ry: 34, lx: 0, ly: 58, rot: 4, ms: .9 }),
  cheer: R({ rp: 0, cr: 30, rx: 72, ry: -98, ms: 1, mo: .7, eye: .9, br: 5, klaugh: .5 }),
  wingA: { rx: -56, ry: -74, rh: 'h', px: -1, py: -.6, tn: -.6, ms: .5, br: 4 }, wingB: { rx: 24, ry: -110, rh: 'h', py: -1, ms: .6, br: 6, hy: -4 }, wingC: { rx: 106, ry: -58, rh: 'h', px: 1, py: -.5, tn: .6, ms: .6, br: 4 },
  hail: R({ rp: 0, cr: 24, rx: 80, ry: -90, rh: 'o', kwave: 1, px: .7, py: -1, hy: -6, ms: 1, mo: .6, br: 6 }), backT: R({ rp: 0, cr: 26, rx: 66, ry: -14, rh: 'b', ms: 1, px: .6, py: -.8, hy: -4, br: 5 }),
  boast: R({ rp: 0, cr: 24, lx: -36, ly: 46, rx: 36, ry: 46, ch: 1.6, ms: 1, ba: .3, eye: .7, hy: -6, br: 3 }), circle: R({ rp: 0, cr: 14, lx: -42, ly: -112, lh: 'o', rx: 42, ry: -112, rh: 'o', ch: 1, ms: 1, mo: .5, br: 6 }), worldP: R({ rp: 0, cr: 10, lx: -108, ly: -10, lh: 'o', rx: 108, ry: -10, rh: 'o', ch: 1.2, ms: 1, mo: .5, br: 6 }),
  crowP: { lean: 11, cr: 14, hy: 12, hx: 6, lx: -84, ly: 40, lh: 'h', rx: 84, ry: 40, rh: 'h', tn: -.5, px: -.8, py: .8, eye: .7, ba: .3, ms: -.2 }, crowOne: { lean: 11, cr: 14, hy: 12, hx: 6, lx: -84, ly: 40, lh: 'h', rx: 62, ry: -34, rh: 'p', tn: -.5, px: -.8, py: .8, eye: .75, br: 5, ms: -.2 },
  lookL: R({ tn: -1, px: -1, ms: .5, br: 2 }), lookR: R({ tn: 1, px: 1, ht: -7, ms: 0, br: 4 }), gone: R({ tn: 1, px: 1, ht: -7, eye: 1.45, br: 9, ba: -.6, ms: -.6, mo: .12 }), gulp: R({ eye: 1.5, br: 9, ba: -.7, ms: -.7, sh: .8, kshake: .3 }),
  scream: { lx: -62, ly: -56, lh: 'o', rx: 62, ry: -56, rh: 'o', mo: 1, ro: .3, mw: 1.25, ms: -.3, eye: 1.5, br: 10, ba: -.9, hy: -10, cr: 18, kshake: 1, fl: -32, fr: 32 },
  bangL: { lean: -18, rot: -11, x: -26, lx: -80, ly: 16, lh: 'o', rx: 16, ry: 30, rh: 'f', eye: .1, ba: .8, ms: -.6, tth: 1, mo: .3, cr: 12, fl: -34, fr: 34 }, thudR: { lean: 18, rot: 11, x: 26, rx: 80, ry: 30, rh: 'o', lx: -16, ly: 40, lh: 'f', eye: .1, ba: .8, ms: -.6, tth: 1, mo: .3, cr: 32, fl: -34, fr: 34 },
  plopA: { cr: 0, y: -26, lx: -60, ly: -80, rx: 60, ry: -80, eye: 1.5, br: 9, mo: .5, ro: .6 }, plop: { cr: 66, hy: 20, lx: -108, ly: 30, rx: 108, ry: 30, eye: 0, ro: .7, ms: 0, fl: -36, fr: 36 },
  /* 6 回家 */
  pullA: { cr: 46, lx: 10, ly: 104, lh: 'f', rx: 56, ry: 104, rh: 'f', lean: 12, py: .8, px: .4, ba: .4, ms: 0, fl: -30, fr: 34 }, pullB: { lean: -14, x: -18, cr: 16, lx: 6, ly: 44, lh: 'f', rx: 52, ry: 34, rh: 'f', ba: .7, eye: .35, tth: 1, mo: .2, ms: -.3, swt: 1, fl: -34, fr: 34 },
  saw: { rx: 30, ry: -46, rh: 'p', lx: -50, ly: 90, tn: -.3, px: -.4, ms: 1, eye: 1.25, br: 4 }, thumbs: { lx: -44, ly: 10, lh: 't', rx: 44, ry: 10, rh: 't', hs: 1.3, ms: 1, tn: -.4, px: -.4, br: 4 },
  brushA: { rx: -22, ry: 48, rh: 'h', lx: -54, ly: 92, tn: .4, px: .4, py: .4, ms: -.4, eye: .7, kno: .4 }, brushB: { lx: 22, ly: 48, lh: 'h', rx: 54, ry: 92, tn: .4, px: .4, py: .4, ms: -.4, eye: .7, kno: .4 },
  one: { rx: 62, ry: -58, rh: 'p', tn: .3, px: .3, ms: .4, br: 5, eye: 1.1 }, self: { rx: 12, ry: 40, rh: 'h', tn: .3, px: .3, ms: .8, ch: .5, br: 2 },
  ear: { rx: 67, ry: -44, rh: 'h', lean: -8, tn: -.5, px: -.7, ht: -8, eye: 1.25, br: 7, ms: .5 },
  gohome: { rx: 108, ry: -34, rh: 'p', ch: 1, tn: .5, px: .7, ms: .8, eye: .9, br: 3, lx: -38, ly: 74, lh: 'f', el: 1.6 },
  viewA: { lx: -104, ly: -30, lh: 'o', tn: -.5, px: -.9, ms: .6, br: 3 }, viewB: { lx: -60, ly: 30, lh: 'o', tn: 0, ms: .5, br: 2 },
  sleepbed: { lx: 30, ly: 20, lh: 'h', rx: -30, ry: 26, rh: 'h', sh: .8, eye: 0, ms: 1, cr: 12, ht: 17, hx: 4, ksnore: 1 }
};
/* 朗讀的姿勢：'u.h.big'＝抬頭、開心、大笑。只用眼睛、表情、頭和站姿，手一直拿著稿子（比賽評的是儀容、態度、表情） */
var RS = { d: { pp: 1, lx: -31, ly: 47, lh: 'f', rx: 31, ry: 47, rh: 'f', py: 1, hy: 8, eye: .72, fl: -24, fr: 24 }, u: { pp: 1, lx: -31, ly: 58, lh: 'f', rx: 31, ry: 58, rh: 'f', py: 0, hy: -3, eye: 1.08, fl: -24, fr: 24 } };
var RM = { c: { ms: .6 }, h: { ms: 1, br: 3 }, s: { ms: -.7, ba: -.65, ht: -6, br: 1 }, w: { ms: -.45, ba: -.6, br: 3 }, y: { ms: .9, br: 6, eye: 1.26, mo: .12 }, t: { ms: .9, ht: -5, br: 1 } };
var RX = { big: { ms: 1, br: 6, eye: .92, ht: 5, ch: .7, y: -3 }, smile: { ms: 1, br: 3 }, bright: { ms: 1, br: 5, eye: 1.18, y: -2 }, wide: { eye: 1.45, br: 10, mo: .25, hy: -6 }, nod: { hy: 9, eye: .9, ms: 1 }, no: { kno: .5 }, lean: { lean: 5, hy: 2, eye: 1.15 }, chest: { ch: 1.1, hy: -7, y: -3 }, tired: { hy: 7, cr: 7, eye: .55, ba: -.5, ms: -.5 }, lookL: { px: -1, tn: -.7, eye: 1.1 }, lookR: { px: 1, tn: .7, eye: 1.1 }, hear: { ht: -11, eye: 1.1, br: 4 } };
function RD(n) { var q = String(n).split('.'); return RS[q[0]] ? Object.assign({}, RS[q[0]], q[0] === 'd' ? Object.assign({}, RM[q[1]], { eye: RS.d.eye, mo: 0 }) : RM[q[1]], RX[q[2]]) : {}; }
var NUM = Object.keys(ZERO);
function full(p) { var o = {}, b = typeof p === 'string' ? POSE[p] || RD(p) : Object.assign({}, POSE[p.p] || {}, p); NUM.forEach(function (k) { o[k] = typeof b[k] === 'number' ? b[k] : ZERO[k]; }); o.lh = b.lh || 'o'; o.rh = b.rh || 'o'; o.c = b.c || ''; return o; }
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
    else if (type === 't' || type === 'b') { tube([[2, 0], [21, 0]], 8.5, col); ell(-1, 0, 13, 12.5, col, INK, 3.5); g.beginPath(); g.moveTo(3, 0); g.lineTo(20, 0); g.strokeStyle = col; g.lineWidth = 8.5; g.stroke(); }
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
  var col = SKIN;
  ell(0, 4, 66 - bounce * .6, 11, 'rgba(51,33,26,.2)', 0);
  g.save(); g.translate(sh, 0); g.scale(S, S); g.translate(0, o.y - bounce); g.rotate(o.rot * PI / 180); if (o.spin) g.scale(max(.12, abs(cos(o.spin))), 1);
  var hip = -88 + cr, nx = o.lean * 1.9, ny = hip - 82 + o.bow * 34 + br * .4 - o.ch * 3, ch = 1 + o.ch * .1;
  var top = ny + o.sh * -7;
  /* 腳 */
  [[-15, fl, -1], [15, fr, 1]].forEach(function (q) { var fx = q[1][0], fy = q[1][1] - 9, k = joint(q[0], hip, fx, fy, 40.5, 40.5, q[2] < 0 ? 1 : -1); tube([[q[0], hip], k, [fx, fy]], 17, col); var mx = lerp(q[0], k[0], .62), my = lerp(hip, k[1], .62); tube([[q[0], hip], [mx, my]], 26, '#2C5B94'); path(function () { var d = q[2]; g.moveTo(fx - 13, fy + 9); g.bezierCurveTo(fx - 15, fy - 12, fx + 10, fy - 13, fx + 10 + d * 4, fy - 4); g.bezierCurveTo(fx + 20 + d * 5, fy, fx + 18 + d * 4, fy + 9, fx + 14, fy + 9); g.closePath(); }, '#D94F3A', INK, 3.6); });
  /* 身體 */
  path(function () { var w = 37 * ch, hw = 31; g.moveTo(nx - 17, ny - 2); g.quadraticCurveTo(nx - w - 4, ny + 2, nx - w, ny + 26); g.lineTo(-hw, hip + 8); g.quadraticCurveTo(0, hip + 18, hw, hip + 8); g.lineTo(nx + w, ny + 26); g.quadraticCurveTo(nx + w + 4, ny + 2, nx + 17, ny - 2); g.closePath(); }, '#FFC94A');
  path(function () { g.moveTo(-31, hip - 4); g.quadraticCurveTo(0, hip + 6, 31, hip - 4); g.lineTo(31, hip + 10); g.quadraticCurveTo(0, hip + 20, -31, hip + 10); g.closePath(); }, '#2C5B94', INK, 3.6);
  if (!back) { at2(nx * .5, (ny + hip) / 2 + 2, 0, .62, function () { poly([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { var r = i % 2 ? 9 : 21, a = i * PI / 5 - PI / 2; return [cos(a) * r, sin(a) * r]; }), '#fff', INK, 4); }); }
  function arm(sd, x, y, h, el) { var sx = nx + sd * 33 * ch, sy = top + 15, tx = nx + x, ty = ny + y, d = Math.hypot(tx - sx, ty - sy), L = 55; if (d > L * 2 - 1) { tx = sx + (tx - sx) * (L * 2 - 1) / d; ty = sy + (ty - sy) * (L * 2 - 1) / d; }
    var k1 = joint(sx, sy, tx, ty, L, L, 1), k2 = joint(sx, sy, tx, ty, L, L, -1), k = sd * k1[0] + k1[1] * .4 > sd * k2[0] + k2[1] * .4 ? k1 : k2, hd = min(d, L * 2 - 1) / 2, mg = Math.sqrt(L * L - hd * hd) * .75, z = smooth((ny + 52 - ty) / 34);      /* 手肘往外；手舉高時手肘在下面 */
    k = [lerp(k[0], (sx + tx) / 2 + sd * mg * .62, z), lerp(k[1], (sy + ty) / 2 + mg * .78, z)];
    if (o.pp > .5 && h === 'f') k = [sx + sd * 13, sy + 38];      /* 拿稿子：手肘放在身體旁邊 */
    if (el > 1.2) { k[0] += sd * 8; } var hs = 1; tube([[sx, sy], k, [tx, ty]], 15, col); var q = [lerp(sx, k[0], .55), lerp(sy, k[1], .55)]; tube([[sx, sy], q], 24, '#FFC94A'); var an = Math.atan2(ty - k[1], tx - k[0]); if (h === 'p' && o.kwag) an = -PI / 2 + sin(t * 14) * .35; if (h === 'p' && ty < ny - 10 && abs(x) < 20) an = -PI / 2; if (h === 'p' && o.aim > .4) an = Math.atan2(top - 50 - ty, nx - tx); if (h === '3' || h === 't') an = -PI / 2; if (h === 'b') an = -.42; if (h === 'c') an = -PI / 2 + sd * .35; if (h === 'h' && o.brick > .4) an = sd < 0 ? 0 : PI; if (h === 'o' && o.hs > 1.2) an = sd < 0 ? -PI * .35 : -PI * .65; hand(tx, ty, an, h, o.hs, col, SKIN2, sd); return [tx, ty]; }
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
    path(function () { g.moveTo(tn * 1.2 - 3, 13); g.quadraticCurveTo(tn * 1.2 + 1, 16, tn * 1.2 + 4, 13); }, 0, SKIN2, 3.4);
    mouth(tn, 28, m);
    if (o.tg > .2) at2(tn + 6 + sin(t * 9) * 7, 34, 0, o.tg, function () { path(function () { g.moveTo(-7, -2); g.bezierCurveTo(-8, 16, 8, 16, 7, -2); g.closePath(); }, '#F0807A', INK, 3); });
    path(function () { g.moveTo(-54, 2); g.bezierCurveTo(-66, -70, 66, -70, 54, 2); g.bezierCurveTo(50, -14, 44, -24, 38, -29); g.bezierCurveTo(24, -22, 6, -24, -4, -33); g.bezierCurveTo(-14, -22, -32, -18, -42, -22); g.bezierCurveTo(-49, -14, -52, -8, -54, 2); g.closePath(); }, HAIR);
    path(function () { g.moveTo(-55, -22); g.bezierCurveTo(-40, -66, 40, -66, 55, -22); }, 0, INK, 12); path(function () { g.moveTo(-55, -22); g.bezierCurveTo(-40, -66, 40, -66, 55, -22); }, 0, '#D94F3A', 6.5);
    [-1, 1].forEach(function (s) { var x = s * 20 + tn, y = -21 - o.br * .8, i = y + o.ba * 6, q = y - o.ba * 4; path(function () { g.moveTo(x - s * 11, i); g.quadraticCurveTo(x, y - 4, x + s * 11, q); }, 0, '#24120C', 5.4); });      /* 眉毛：生氣時中間低、難過時中間高 */
    if (o.swt > .3) { var q = (t * 1.3) % 1; g.globalAlpha *= o.swt; path(function () { var x = -58, y = -30 + q * 26; g.moveTo(x, y - 10); g.bezierCurveTo(x + 9, y + 2, x + 6, y + 9, x, y + 9); g.bezierCurveTo(x - 6, y + 9, x - 9, y + 2, x, y - 10); }, '#8FD0F2', INK, 2.6); }
    if (o.tear > .3) [-1, 1].forEach(function (s) { for (i = 0; i < 2; i++) { var q = (t * 1.8 + i * .5) % 1; ell(s * (40 + q * 34), -2 - sin(q * PI) * 22 + q * 22, 4.5, 6, '#8FD0F2', INK, 2.4); } });
  });
  /* 稿子：一張紙，拿在胸口，不擋臉（觀眾看到的是背面） */
  if (o.pp > .3 && !behind) at2(nx + (lx + rx) / 2, ny + (ly + ry) / 2 - 7, 0, clamp(o.pp, 0, 1), function () { path(function () { g.moveTo(-33, -35); g.lineTo(33, -35); g.lineTo(36, 35); g.lineTo(-36, 35); g.closePath(); }, '#fff', INK, 3.6); g.beginPath(); for (i = 0; i < 6; i++) { g.moveTo(-23, -23 + i * 9.5); g.lineTo(i === 5 ? 4 : 23, -23 + i * 9.5); } g.strokeStyle = '#DCE6EE'; g.lineWidth = 3.4; g.stroke(); });
  if (!behind) { var L = ry < ly; if (L) { arm(1, rx, ry, o.rh, o.er); brick(); arm(-1, lx, ly, o.lh, o.el); } else { arm(-1, lx, ly, o.lh, o.el); brick(); arm(1, rx, ry, o.rh, o.er); } }
  if (o.rp > .3 && !behind) { g.save(); g.globalAlpha *= clamp(o.rp, 0, 1) * .85; g.setLineDash([7, 7]); path(function () { [[lx, ly], [rx, ry]].forEach(function (q) { g.moveTo(nx + q[0] * .8, ny + q[1] + 10); g.quadraticCurveTo(q[0] * .5, hip + 30, 0, 2); }); }, 0, '#A2512A', 4); g.restore(); }
  /* 用力的星星（敲、拍、踏） */
  if (o.big > .5) { var hx2 = nx + (abs(rx) > 60 ? rx + 18 : 0), hy2 = ny + (abs(rx) > 60 ? ry - 4 : -14); if (abs(rx) < 110) for (i = 0; i < 6; i++) { var an = i * TAU / 6 + .3; path(function () { g.moveTo(hx2 + cos(an) * 15, hy2 + sin(an) * 15); g.lineTo(hx2 + cos(an) * (15 + 15 * o.big), hy2 + sin(an) * (15 + 15 * o.big)); }, 0, '#E7912B', 5); } }
  g.restore();
  /* 說話的位置，給聲波用 */
  return { x: S * (cx + tn), y: S * (o.y - bounce + cy + 28), hx: S * cx, hy: S * (o.y - bounce + cy - 60) };
}

/* ---------- 雪地場景 ---------- */
var RID = { f: ['#5DB075', '#2F7A4B', '#2F7A4B', '#FFC94A'], t: ['#E59D55', '#B9622A', '#A2512A', '#5C9BDD'] };
function hat(K) { path(function () { g.moveTo(-29, 0); g.bezierCurveTo(-31, -48, 31, -48, 29, 0); g.closePath(); }, K[2]); for (var i = -1; i < 2; i++) path(function () { g.moveTo(i * 13, -6); g.quadraticCurveTo(i * 12, -24, i * 6, -34); }, 0, 'rgba(255,255,255,.35)', 3); rr(-34, -9, 68, 17, 8.5, '#fff', INK, 3.6); ell(0, -42, 11, 11, '#fff', INK, 3.6); }
/* 穿外套、戴毛帽的背影。c＝f 青蛙（綠）、t 蟾蜍（橘）；sit 坐著；dp、dc、dh＝褲子、外套、帽子離原位多遠（穿衣服那幾句） */
function rider(o, t) {
  var K = RID[o.c || 'f'], ph = o.c === 't' ? 1.5 : 0, run = o.run || 0, a = sin(t * 16 + ph) * run, tk = (o.talk || 0) * abs(sin(t * 12)), u = o.arm || 0, ul = o.al2 == null ? u : o.al2, pa = '#4A6A9C', A = function (v, y, f) { if (v != null && v < .02) return; g.save(); if (v != null) g.globalAlpha *= clamp(v, 0, 1); g.translate(0, y || 0); f(); g.restore(); };
  g.translate((o.shake || 0) * sin(t * 58 + ph) * 2.6, -abs(a) * 7 - (o.hop || 0) * abs(sin(t * 8 + ph)) * 13);
  if (o.rack) { tube([[0, -4], [0, -118]], 8, '#C08A55'); tube([[-26, -2], [26, -2]], 8, '#C08A55'); tube([[-30, -84], [30, -84]], 8, '#C08A55'); ell(0, -128, 17, 17, '#E9CFA6'); }
  A(o.ap, o.dp, function () {
    if (o.sit) { tube([[2, -14], [-34, -11]], 19, pa); ell(-44, -14, 9, 13, '#6B4433'); }
    else { tube([[-13, -36], [-14 - a * 17, -10 - max(0, a) * 14]], 20, pa); tube([[13, -36], [14 + a * 17, -10 - max(0, -a) * 14]], 20, pa); ell(-17 - a * 17, -6 - max(0, a) * 14, 15, 8, '#6B4433'); ell(17 + a * 17, -6 - max(0, -a) * 14, 15, 8, '#6B4433'); }
  });
  A(o.ac, o.dc, function () {
    path(function () { g.moveTo(-24, -86); g.bezierCurveTo(-46, -66, -42, -34, -34, -26); g.quadraticCurveTo(0, -16, 34, -26); g.bezierCurveTo(42, -34, 46, -66, 24, -86); g.closePath(); }, K[0]);
    path(function () { g.moveTo(-41, -56); g.quadraticCurveTo(0, -46, 41, -56); g.moveTo(-36, -37); g.quadraticCurveTo(0, -27, 36, -37); }, 0, K[1], 3.4);
    var L = o.reins ? [-46, -42] : [-46 - ul * 8, -36 - ul * 74], Q = o.reins ? [-30, -38] : [46 + u * 8, -36 - u * 74]; if (o.wave) Q = [56 + sin(t * 12) * 12, -112]; if (o.hold) { L = [-30, -56]; Q = [30, -56]; }
    tube([[-28, -72], L], 15, K[0]); tube([[28, -72], Q], 15, K[0]); ell(L[0], L[1], 9.5, 9.5, K[3], INK, 3.2); ell(Q[0], Q[1], 9.5, 9.5, K[3], INK, 3.2);
  });
  if (o.hold) { rr(-34, -76, 68, 22, 8, '#E59D55', INK, 3.4); rr(-28, -94, 56, 20, 8, '#4A6A9C', INK, 3.4); at2(0, -98, 0, .7, function () { hat(RID.t); }); }
  A(o.ah, (o.dh || 0) - tk * 6, function () { g.rotate((o.ht || 0) * PI / 180 + tk * .05); path(function () { g.moveTo(10, -84); g.lineTo(30, -52); g.lineTo(16, -48); g.lineTo(2, -80); g.closePath(); }, K[3], INK, 3.4); rr(-30, -99, 60, 21, 10, K[3], INK, 3.6); at2(0, -103, 0, 1, function () { hat(K); }); });
}
function bed(o, t) {
  var b = sin(t * 2.2) * 2.5, up = o.up || 0, s = (o.shake || 0) * sin(t * 52) * 2.4;
  rr(78, -128, 17, 128, 7, '#9A6236'); rr(-112, -78, 15, 78, 6, '#9A6236'); rr(-102, -42, 184, 24, 4, '#B9824E'); rr(-98, -58, 178, 20, 9, '#fff'); ell(46, -70, 35, 16, '#fff', INK, 3.6);
  if (o.hat !== 0) at2(42 + s, -74 + b * .5 + up * 8 - (o.talk || 0) * abs(sin(t * 12)) * 6, -.5 + (o.kno ? sin(t * 8) * .16 : 0), .92, function () { hat(RID.t); });
  g.save(); path(function () { g.moveTo(-102, -34); g.lineTo(-102, -64); g.bezierCurveTo(-70, -112 - b, -8, -122 - b - up * 14, 26 + up * 22, -78 - up * 22); g.quadraticCurveTo(38 + up * 26, -60, 30 + up * 20, -34); g.closePath(); }, '#D9634F'); g.clip();
  for (var i = 0; i < 6; i++) for (var j = 0; j < 4; j++) if ((i + j) % 2) rr(-108 + i * 29, -132 + j * 29 - b, 29, 29, 2, ['#FFC94A', '#6FB3DE', '#F4E3C3'][(i + j * 2) % 3], 0); g.restore();
  path(function () { g.moveTo(-102, -34); g.lineTo(-102, -64); g.bezierCurveTo(-70, -112 - b, -8, -122 - b - up * 14, 26 + up * 22, -78 - up * 22); g.quadraticCurveTo(38 + up * 26, -60, 30 + up * 20, -34); g.closePath(); }, 0, INK, 4);
  if (o.zz) zzz(56, -124, t, o.zz);
}
function cottage(o, t) {
  var i; g.rotate((o.wob || 0) * sin(t * 44) * .02); rr(34, -166, 24, 52, 3, '#B9563F'); rr(29, -174, 34, 13, 5, '#fff'); if (o.smoke !== 0) for (i = 0; i < 3; i++) { var q = (t * .45 + i / 3) % 1; g.save(); g.globalAlpha *= .8 * (1 - q); ell(46 + sin(q * 6) * 9, -188 - q * 44, 8 + q * 12, 7 + q * 10, '#fff', '#B9D2E3', 2); g.restore(); }
  rr(-70, -94, 140, 94, 4, '#EBC795'); poly([[-92, -88], [0, -160], [92, -88]], '#A2512A'); path(function () { g.moveTo(-96, -92); g.lineTo(0, -168); g.lineTo(96, -92); g.quadraticCurveTo(84, -78, 70, -98); g.quadraticCurveTo(52, -96, 44, -114); g.quadraticCurveTo(22, -108, 0, -140); g.quadraticCurveTo(-18, -112, -40, -118); g.quadraticCurveTo(-52, -92, -72, -98); g.quadraticCurveTo(-84, -78, -96, -92); g.closePath(); }, '#fff');
  rr(-22, -66, 44, 66, [22, 22, 0, 0], '#7A4A2C'); ell(12, -30, 3.4, 3.4, '#FFC94A', INK, 2); [-49, 49].forEach(function (x) { rr(x - 14, -66, 28, 27, 5, o.lit === 0 ? '#CDE8F6' : '#FFE27A', INK, 3.4); path(function () { g.moveTo(x, -66); g.lineTo(x, -39); g.moveTo(x - 14, -52); g.lineTo(x + 14, -52); }, 0, INK, 2.4); });
  path(function () { g.moveTo(-104, 2); g.quadraticCurveTo(-60, -16, -26, 0); g.moveTo(26, 0); g.quadraticCurveTo(66, -16, 104, 2); }, '#fff', '#B9D2E3', 3);
}
/* 雪橇往左邊滑。f、t＝青蛙、蟾蜍在不在上面；gh＝空位子的虛線 */
function sled(o, t) {
  var j = (o.jog || 0) * sin(t * 30) * 2.4; g.translate(0, j);
  if (o.fg > .02) { g.save(); g.globalAlpha *= clamp(o.fg, 0, 1); at2(38, -25, 0, .8, function () { rider({ c: 'f', sit: 1, reins: 0, arm: o.fa || 0, talk: o.ftk || 0 }, t); }); g.restore(); }
  if (o.gh > .02) { g.save(); g.globalAlpha *= clamp(o.gh, 0, 1); g.setLineDash([9, 8]); path(function () { g.moveTo(14, -30); g.bezierCurveTo(-2, -80, 14, -124, 42, -124); g.bezierCurveTo(70, -124, 86, -80, 68, -30); }, 'rgba(255,255,255,.65)', '#1F5FA8', 4); g.setLineDash([]); g.fillStyle = '#1F5FA8'; g.font = '900 46px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('?', 41, -58); g.restore(); }
  if (o.td > .02) { g.save(); g.globalAlpha *= clamp(o.td, 0, 1); at2(-16, -25, 0, .8, function () { rider({ c: 't', sit: 1, reins: o.ta ? 0 : 1, arm: o.ta || 0, al2: o.ta || 0, talk: o.ttk || 0, ht: o.tht || 0, shake: o.tsh || 0 }, t); }); g.restore(); path(function () { g.moveTo(-78, -30); g.quadraticCurveTo(-66, -44, -50, -54); }, 0, INK, 3); }
  [[INK, 13], ['#D9634F', 6.5]].forEach(function (c) { g.beginPath(); g.moveTo(-66, -26); g.quadraticCurveTo(-98, -34, -90, -14); g.quadraticCurveTo(-84, -4, -62, -4); g.lineTo(78, -4); g.strokeStyle = c[0]; g.lineWidth = c[1]; g.stroke(); });
  [-44, 8, 58].forEach(function (x) { tube([[x, -20], [x, -7]], 6, '#B9824E'); }); rr(-68, -31, 146, 14, 6, '#E2B07A');
  if (o.sp) for (var i = 0; i < 9; i++) { var q = (t * 2.4 + rnd(i)) % 1; g.save(); g.globalAlpha *= (1 - q) * o.sp; ell(78 + q * 78, -4 - sin(q * PI) * (14 + rnd(i + 4) * 34), 5 + rnd(i + 9) * 6, 5 + rnd(i + 9) * 5, '#fff', '#9CC3DC', 2.2); g.restore(); }
}
function tree(o, t) { g.rotate((o.shake || 0) * sin(t * 46) * .05); rr(-9, -26, 18, 28, 3, '#8A5930'); [[0, 58, 52], [-38, 47, 48], [-74, 35, 46]].forEach(function (k) { poly([[-k[1], -20 + k[0]], [0, -20 + k[0] - k[2] - 18], [k[1], -20 + k[0]]], '#4F9A78'); path(function () { var y = -20 + k[0] - k[2] - 18, w = k[1] * .5; g.moveTo(0, y); g.lineTo(w, y + (k[2] + 18) * .5); g.quadraticCurveTo(w * .5, y + (k[2] + 18) * .42, w * .28, y + (k[2] + 18) * .56); g.quadraticCurveTo(0, y + (k[2] + 18) * .38, -w * .4, y + (k[2] + 18) * .56); g.quadraticCurveTo(-w * .7, y + (k[2] + 18) * .4, -w, y + (k[2] + 18) * .5); g.closePath(); }, '#fff', INK, 2.8); });
  var u = o.fall || 0; if (u > .01 && u < .99) for (var i = 0; i < 12; i++) { g.save(); g.globalAlpha *= clamp(2 - u * 2, 0, 1); ell(-58 + rnd(i) * 116, -120 + rnd(i + 8) * 50 + u * u * 150, 6 + rnd(i + 3) * 8, 5 + rnd(i + 3) * 6, '#fff', '#9CC3DC', 2.4); g.restore(); } }
function rock() { path(function () { g.moveTo(-52, 0); g.lineTo(-44, -34); g.lineTo(-16, -56); g.lineTo(22, -50); g.lineTo(48, -24); g.lineTo(54, 0); g.closePath(); }, '#8C98A6'); path(function () { g.moveTo(-46, -30); g.lineTo(-16, -60); g.lineTo(24, -54); g.lineTo(46, -28); g.quadraticCurveTo(30, -34, 20, -26); g.quadraticCurveTo(6, -40, -8, -28); g.quadraticCurveTo(-28, -36, -46, -30); g.closePath(); }, '#fff', INK, 3); path(function () { g.moveTo(-8, -18); g.lineTo(4, -6); g.moveTo(26, -16); g.lineTo(20, -6); }, 0, '#6E7A88', 3); }
function bank(o) { path(function () { g.moveTo(-96, 2); g.bezierCurveTo(-70, -30, -44, -70, 4, -70); g.bezierCurveTo(44, -70, 70, -24, 100, 2); g.closePath(); }, '#fff', '#8FB4CC', 4); path(function () { g.moveTo(-30, -34); g.quadraticCurveTo(0, -48, 28, -36); g.moveTo(10, -18); g.quadraticCurveTo(34, -26, 56, -12); }, 0, '#C4DCEA', 4); }
/* 栽進雪裡：雪橇尾巴、毛帽露在外面 */
function pile(o, t) { if (o.sled !== 0) at2(-34, -18, 1.05, .86, function () { sled({}, t); }); var k = o.out || 0; if (k < .98) { [-1, 1].forEach(function (d) { at2(44 + d * 15, -50, d * .22 + sin(t * 9 + d) * .1, 1 - k, function () { tube([[0, 8], [0, -26]], 18, '#4A6A9C'); ell(3, -34, 13, 9, '#6B4433'); }); }); } bank(o); }
function crow(o, t) {
  var f = o.fold ? .2 : sin(t * 10), C = '#4A4E63', D = '#2F3242'; g.translate(0, f * 4);
  path(function () { g.moveTo(-4, -4); g.quadraticCurveTo(-26, -34 * f - 8, -46, -44 * f - 4); g.quadraticCurveTo(-24, 0, 6, 4); g.closePath(); }, D); poly([[-26, 0], [-60, -9], [-56, 3], [-62, 13], [-24, 9]], C);
  ell(0, 2, 32, 18, C); ell(29, -11, 17, 15, C); var m = (o.talk || 0) * abs(sin(t * 11)) * 9; poly([[43, -15], [66, -9 - m * .4], [43, -6]], '#F2A33A', INK, 3); if (m > 1) poly([[42, -6], [62, -2 + m], [40, -1]], '#F2A33A', INK, 3);
  ell(33, -14, 5.6, 6.4, '#fff', INK, 2.4); ell(35, -13, 2.6, 3, INK, 0); path(function () { g.moveTo(10, -6); g.quadraticCurveTo(-14, -52 * f - 10, -34, -62 * f - 6); g.quadraticCurveTo(-34, -8, -12, 7); g.closePath(); }, C);
}
function hill(o, t) { path(function () { g.moveTo(-230, 4); g.bezierCurveTo(-150, -20, -90, -120, 20, -232); g.quadraticCurveTo(62, -262, 104, -226); g.bezierCurveTo(150, -150, 200, -60, 240, 4); g.closePath(); }, '#fff', '#8FB4CC', 4.5); path(function () { g.moveTo(104, -222); g.bezierCurveTo(130, -150, 150, -60, 236, 2); g.lineTo(150, 2); g.bezierCurveTo(110, -80, 110, -160, 104, -222); }, '#DCEBF4', 0); g.save(); g.setLineDash([4, 15]); path(function () { g.moveTo(40, -238); g.bezierCurveTo(-60, -170, -50, -60, -190, -14); }, 0, '#1F5FA8', 6); g.restore(); }
function zzz(x, y, t, a) { for (var i = 0; i < 3; i++) { var q = (t * .45 + i / 3) % 1; g.save(); g.globalAlpha *= a * sin(q * PI); g.font = '900 ' + (15 + q * 22) + 'px Arial, sans-serif'; g.lineWidth = 5; g.strokeStyle = '#fff'; g.fillStyle = '#1F5FA8'; g.strokeText('Z', x + q * 42 + sin(q * 7) * 6, y - q * 46); g.fillText('Z', x + q * 42 + sin(q * 7) * 6, y - q * 46); g.restore(); } }
var SPR = {
  rider: rider, bed: bed, home: cottage, sled: sled, tree: tree, rock: rock, bank: bank, pile: pile, crow: crow, hill: hill,
  sun: function (o, t) { at2(0, 0, t * .35, 1, function () { for (var i = 0; i < 12; i++) { var a = i * TAU / 12; path(function () { g.moveTo(cos(a) * 36, sin(a) * 36); g.lineTo(cos(a) * 52, sin(a) * 52); }, 0, '#F2A33A', 7); } }); ell(0, 0, 29, 29, '#FFD34E', '#E7912B', 4); },
  moon: function () { g.save(); path(function () { g.arc(0, 0, 32, 0, TAU); }, '#FFF0B8', '#E9CF7C', 3); ell(-8, -8, 6, 5, '#EBD58C', 0); ell(11, 7, 8, 6, '#EBD58C', 0); g.restore(); },
  cloud: function (o) { var c = o.dark ? '#7F90A3' : '#fff'; path(function () { g.moveTo(-56, 12); g.bezierCurveTo(-80, 8, -72, -24, -46, -20); g.bezierCurveTo(-38, -48, 4, -48, 14, -26); g.bezierCurveTo(46, -38, 66, -12, 52, 2); g.bezierCurveTo(60, 14, 40, 14, 40, 12); g.closePath(); }, c, o.dark ? '#5E6B7A' : '#B9D6E6', 3.4); },
  wind: function (o, t) { var a = o.a || 0; if (a < .02) return; for (var i = 0; i < 9; i++) { var q = (t * 1.7 + rnd(i)) % 1, x = 130 - q * 330, y = -30 - i * 17 + sin(q * 5 + i) * 8, L = 58 + rnd(i + 5) * 50; g.save(); g.globalAlpha *= a * sin(q * PI); path(function () { g.moveTo(x + L, y); g.quadraticCurveTo(x + L * .5, y - 10, x, y); g.bezierCurveTo(x - 18, y + 4, x - 16, y - 15, x - 5, y - 9); }, 0, '#fff', 9); path(function () { g.moveTo(x + L, y); g.quadraticCurveTo(x + L * .5, y - 10, x, y); g.bezierCurveTo(x - 18, y + 4, x - 16, y - 15, x - 5, y - 9); }, 0, '#5DA9D6', 4); g.restore(); } },
  puff: function (o, t) { var u = o.u || 0; if (u <= .01 || u >= .99) return; g.globalAlpha *= 1 - u; for (var i = 0; i < 3; i++) ell(-u * 46 - i * 8, sin(i * 2) * 5 - u * 9, 5 + u * 6 - i, 4 + u * 5 - i, '#fff', '#8EA3B5', 2.6); },
  notes: function (o, t) { var a = o.a || 0; if (a < .02) return; for (var i = 0; i < 4; i++) { var q = (t * .55 + i / 4) % 1; g.save(); g.globalAlpha *= a * sin(q * PI); g.translate(-60 + i * 42 + sin(q * 6 + i) * 9, -20 - q * 80); ell(0, 0, 8, 6, ['#D94F3A', '#1F5FA8', '#2F7A4B', '#8E55AB'][i], INK, 2.6, -.3); path(function () { g.moveTo(7, -2); g.lineTo(7, -28); g.quadraticCurveTo(18, -22, 17, -13); }, 0, INK, 3.6); g.restore(); } },
  bang: function (o, t) { var u = o.u || 0; if (u < .02) return; for (var i = 0; i < 8; i++) { var a = i * TAU / 8; path(function () { g.moveTo(cos(a) * 20, sin(a) * 20); g.lineTo(cos(a) * (24 + 24 * u), sin(a) * (24 + 24 * u)); }, 0, '#F2742E', 6); } },
  thump: function (o) { var u = o.u || 0; if (u <= .01 || u >= .99) return; g.globalAlpha *= 1 - u; [1, .66].forEach(function (k) { path(function () { g.ellipse(0, 0, 30 + u * 78 * k, 7 + u * 13 * k, 0, 0, TAU); }, 0, '#8F301F', 5); }); },
  bubble: function (o, t) { ell(-70, 56, 7, 6, '#fff', INK, 3); ell(-54, 40, 11, 9, '#fff', INK, 3); path(function () { g.moveTo(-56, 24); g.bezierCurveTo(-96, 14, -88, -40, -50, -38); g.bezierCurveTo(-36, -74, 28, -74, 40, -42); g.bezierCurveTo(84, -46, 88, 12, 52, 20); g.bezierCurveTo(30, 44, -34, 42, -56, 24); }, '#fff'); },
  heart: function (o, t) { var s = 1 + sin(t * 6) * .08; g.scale(s, s); path(function () { g.moveTo(0, 22); g.bezierCurveTo(-46, -8, -26, -40, 0, -18); g.bezierCurveTo(26, -40, 46, -8, 0, 22); }, '#E9576B'); },
  star: function (o, t) { var N = 14; for (var i = 0; i < N; i++) { var a = .35 + .65 * abs(sin(t * 1.6 + i * 1.9)); g.save(); g.globalAlpha *= a * (o.a == null ? 1 : o.a); ell(-270 + rnd(i) * 540, -300 + rnd(i + 40) * 170, 2.6, 2.6, '#FFF6C9', 0); g.restore(); } },
  confetti: function (o, t) { var a = o.a || 0; if (a < .02) return; for (var i = 0; i < 40; i++) { var q = (t * .35 + rnd(i)) % 1; g.save(); g.globalAlpha *= a; g.translate(-330 + rnd(i + 11) * 660 + sin(q * 9 + i) * 14, -330 + q * 340); g.rotate(q * 12 + i); g.fillStyle = ['#D94F3A', '#FFC94A', '#2F7A4B', '#1F5FA8', '#B77FD1'][i % 5]; g.fillRect(-6, -3, 12, 6 * abs(cos(q * 15 + i)) + 1); g.restore(); } }
};
function spAt(s, t) { var o = {}, k, b = s[1], tr = s[2] || []; for (k in b) o[k] = b[k]; for (var i = 0; i < tr.length; i++) { if (tr[i][0] > t) break; var u = smooth((t - tr[i][0]) / (tr[i][2] || .3)), q = tr[i][1]; for (k in q) o[k] = typeof q[k] === 'number' && typeof (o[k] == null ? 0 : o[k]) === 'number' ? lerp(o[k] == null ? (k === 's' || k === 'al' ? 1 : 0) : o[k], q[k], u) : q[k]; } return o; }

/* ---------- 舞台 ---------- */
function flakes(W, t, n, y1, v) { for (var i = 0; i < n; i++) { var q = (rnd(i + 60) + t * (.06 + rnd(i) * .08)) % 1, x = (rnd(i) * W + sin(t * .9 + i) * 12 + q * (v || 0)) % W; ell(x, q * y1, 2.4 + rnd(i + 7) * 3, 2.4 + rnd(i + 7) * 3, '#fff', '#A9C8DC', 1.4); } }
/* 滑了多遠：sp＝[[秒, 每秒幾格], …]，中間用直線接起來，所以加速、停住都是連續的 */
function dist(sp, t) { if (!sp) return t * 260; var d = 0; for (var i = 0; i < sp.length; i++) { var a = sp[i], b = sp[i + 1]; if (t <= a[0]) break; var e = b ? min(t, b[0]) : t, v = b ? lerp(a[1], b[1], (e - a[0]) / max(.001, b[0] - a[0])) : a[1]; d += (a[1] + v) / 2 * (e - a[0]); } return d; }
function backdrop(W, bg, t, nt, up, l) {
  up = up || 0;
  var i, x, sky = g.createLinearGradient(0, 0, 0, GROUND);
  if (bg === 'hall') { sky.addColorStop(0, '#FCE3B4'); sky.addColorStop(1, '#FFF3D8'); } else if (bg === 'room' || bg === 'cozy') { sky.addColorStop(0, nt ? '#8F6A5A' : '#F3D3A2'); sky.addColorStop(1, nt ? '#C08B68' : '#FBE7C6'); } else { sky.addColorStop(0, nt ? '#1D2B4F' : '#9CCBE8'); sky.addColorStop(1, nt ? '#48608F' : '#EAF5FB'); }
  g.fillStyle = sky; g.fillRect(0, -up, W, H + up);
  if (bg === 'hall') return;
  if (bg === 'room' || bg === 'cozy') {
    g.save(); g.globalAlpha = nt ? .1 : .3; for (i = 0; i < W / 46; i++) { g.fillStyle = '#fff'; g.fillRect(i * 46, -up, 18, GROUND + up); } g.restore();
    x = W * .52; rr(x - 52, 66, 104, 112, 8, nt ? '#2A3B66' : '#A9D3EC', INK, 6); g.save(); g.beginPath(); g.rect(x - 48, 70, 96, 104); g.clip(); g.translate(x - 48, 66); path(function () { g.moveTo(-6, 90); g.quadraticCurveTo(40, 62, 110, 92); g.lineTo(110, 120); g.lineTo(-6, 120); g.closePath(); }, nt ? '#C6D5EA' : '#fff', 0); if (nt) ell(72, 24, 12, 12, '#FFF0B8', 0); flakes(100, t, 12, 100); g.restore();
    path(function () { g.moveTo(x, 68); g.lineTo(x, 176); g.moveTo(x - 50, 122); g.lineTo(x + 50, 122); }, 0, INK, 5); rr(x - 60, 174, 120, 13, 5, '#fff', INK, 4); g.fillStyle = nt ? '#6E4A38' : '#C98F56'; g.fillRect(0, GROUND - 16, W, 22); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(0, GROUND - 16); g.lineTo(W, GROUND - 16); g.stroke(); return;
  }
  var far = nt ? '#4A5F8C' : '#D5E6F1', line = nt ? '#33456E' : '#A9C8DC', d = bg === 'slope' ? l && l.dd != null ? l.dd : dist(l && l.sp, t) : 0, k = function (y, a, q, o) { path(function () { g.moveTo(-10, GROUND + 6); for (var x = -10; x <= W + 20; x += 20) g.lineTo(x, y + sin((x - o) / q) * a + sin((x - o) / q * 2.3) * a * .3); g.lineTo(W + 20, GROUND + 6); g.closePath(); }, far, line, 3); };
  k(214, 26, 118, d * .08); far = nt ? '#5F76A6' : '#EDF5FA'; if (bg !== 'slope') { k(272, 14, 96, 40); [.08, .2, .47, .93].forEach(function (q, i) { at2(W * q, 290 - (i % 2) * 14, 0, .5, function () { tree({}, t); }); }); path(function () { g.moveTo(-6, 312); g.quadraticCurveTo(W * .4, 292, W + 6, 314); g.lineTo(W + 6, GROUND + 8); g.lineTo(-6, GROUND + 8); g.closePath(); }, nt ? '#B9C9E4' : '#fff', line, 3); flakes(W, t, 40, GROUND); return; }
  /* 斜坡：左低右高，樹和石頭往右上方退 */
  var Y = function (x) { return 322 - x / W * 128; }, gap = 178, n = Math.ceil(W / gap) + 3, b = Math.floor(d / gap); for (i = -1; i < n; i++) { x = i * gap + d % gap - 40; var id = i - b, z = .62 + .3 * rnd(id + 300); at2(x, Y(x) + 2, 0, z, function () { rnd(id + 500) > .34 ? tree({}, t) : rock(); }); }
  path(function () { g.moveTo(-10, Y(-10)); g.lineTo(W + 10, Y(W + 10)); g.lineTo(W + 10, GROUND + 8); g.lineTo(-10, GROUND + 8); g.closePath(); }, '#fff', line, 4); g.save(); g.beginPath(); g.rect(0, 0, W, GROUND + 4); g.clip(); for (i = 0; i < 16; i++) { x = (rnd(i) * (W + 240) + d * 1.25) % (W + 240) - 120; var y = Y(x) + 26 + rnd(i + 20) * 120; path(function () { g.moveTo(x, y); g.lineTo(x + 46 + rnd(i + 5) * 50, y - (46 + rnd(i + 5) * 50) * 128 / W); }, 0, '#CFE2EE', 4); } g.restore(); flakes(W, t, 36, GROUND, 160);
}
function floor(W) { g.fillStyle = '#C98F56'; g.fillRect(0, GROUND + 4, W, H - GROUND); g.strokeStyle = '#A9713F'; g.lineWidth = 3; g.beginPath(); for (var i = 1; i < 4; i++) { g.moveTo(0, GROUND + 4 + i * i * 7 + 14 * i); g.lineTo(W, GROUND + 4 + i * i * 7 + 14 * i); } g.stroke(); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(0, GROUND + 4); g.lineTo(W, GROUND + 4); g.stroke(); }
function curtain(W, up) {
  up = up || 0; [0, 1].forEach(function (s) { g.save(); if (s) { g.translate(W, 0); g.scale(-1, 1); } path(function () { g.moveTo(-6, -6 - up); g.lineTo(46, -6 - up); g.lineTo(46, -6); g.quadraticCurveTo(40, 150, 16, 236); g.quadraticCurveTo(34, 300, 24, GROUND + 26); g.lineTo(-6, GROUND + 26); }, '#B9342E'); path(function () { g.moveTo(14, -up); g.lineTo(14, 0); g.quadraticCurveTo(16, 130, 4, 226); g.moveTo(31, -up); g.lineTo(31, 0); g.quadraticCurveTo(30, 140, 11, 230); }, 0, '#8C201D', 3.6); rr(-8, 226, 32, 13, 5, '#FFC94A', INK, 3); g.restore(); }); var n = Math.ceil(W / 58); for (var i = 0; i < n; i++) path(function () { g.moveTo(i * W / n, -4 - up); g.lineTo((i + 1) * W / n, -4 - up); g.quadraticCurveTo((i + .5) * W / n, 44 - up, i * W / n, -4 - up); }, i % 2 ? '#B9342E' : '#CF453C', INK, 3); }
var LV = [.62, .8, 1, 1.28, 1.6];
function wave(m, w, t) { /* 從嘴巴出來的聲波：越大聲越大、越高音越往上、顏色越紅 */
  var c = ['#1F5FA8', '#2E86B8', '#2F9A5B', '#E7912B', '#D94F3A']; (w || []).forEach(function (q) { var u = (t - q[0]) / .55; if (u <= 0 || u >= 1) return; for (var i = 0; i < 1 + q[2]; i++) { var r = 20 + (u * 46 + i * 12) * LV[q[2]], a = (q[3] - 2) * -.34; g.save(); g.globalAlpha *= (1 - u) * (1 - i * .14); g.beginPath(); g.arc(m.x + 12, m.y, r, a - .5, a + .5); g.strokeStyle = '#fff'; g.lineWidth = 9 * LV[q[2]]; g.lineCap = 'round'; g.stroke(); g.strokeStyle = c[q[3]]; g.lineWidth = 4.6 * LV[q[2]]; g.stroke(); g.restore(); } });
}
/* 朗讀的舞台：左邊小演員，右邊一大張故事圖。圖是網頁放在畫布後面的動畫（art.js），這裡把那一塊挖空、畫上木框 */
function lay(w, h) {
  var k = h / H, W = w / k, up = 0; if (W < 600) { k = w / 600; W = 600; up = max(0, h / k - H); } var y0 = 56 - up, y1 = GROUND - 14, top = h / k < H ? h / k - H : up, fw, gx, cx;
  if (up > 170) { fw = min(W - 100, (up + 34) * 16 / 9); return { k: k, W: W, up: up, top: top, cx: W / 2, x: (W - fw) / 2, y: 92 - fw * 9 / 16, w: fw, h: fw * 9 / 16 }; }      /* 直的舞台：圖在小演員上面 */
  gx = 28 + clamp((W - 600) * .13, 0, 50); fw = min(W - 50 - gx - 168, (y1 - y0) * 16 / 9); gx = max(gx, (W - fw - 186) / 2 - 10); cx = gx + 84; return { k: k, W: W, up: up, top: top, cx: cx, x: max(cx + 84, min(cx + 100, W - 50 - fw)), y: y0 + (y1 - y0 - fw * 9 / 16) * .55, w: fw, h: fw * 9 / 16 };
}
function frame(w, h) { var q = lay(w, h); return { x: q.x * q.k, y: (q.y + q.top) * q.k, w: q.w * q.k, h: q.h * q.k }; }
function board(q, up) { g.clearRect(q.x, q.y, q.w, q.h); g.strokeStyle = '#A9713F'; g.lineWidth = 5; g.beginPath(); [.18, .82].forEach(function (u) { g.moveTo(q.x + q.w * u, q.y); g.lineTo(q.x + q.w * u, -up - 4); }); g.stroke(); rr(q.x - 5, q.y - 5, q.w + 10, q.h + 10, 12, 0, INK, 15); rr(q.x - 5, q.y - 5, q.w + 10, q.h + 10, 12, 0, '#C98F56', 8); }
function badge(x, y, txt, u) { g.save(); g.translate(x, y); g.scale(ease(u * 4), ease(u * 4)); g.font = '900 25px "PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif'; var w = g.measureText(txt).width + 34; rr(-w / 2, -21, w, 42, 21, '#1F5FA8'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 2); g.restore(); }
/* 名牌：現在演誰。箭頭＝臉要轉向哪一邊（青蛙看左邊、蟾蜍看右邊） */
var WHO = { '我': '#1F5FA8', '說故事': '#1F5FA8', '青蛙': '#2F7A4B', '蟾蜍': '#A2512A', '烏鴉': '#3B3F4F', '平靜': '#1F5FA8', '開心': '#B2491A', '難過': '#4A5A86', '擔心': '#6B4A8E', '驚喜': '#B9452F', '溫柔': '#2F7A4B' };
function plate(x, y, w) { g.save(); g.font = '900 23px "PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif'; var d = w === '青蛙' || w === '烏鴉' ? -1 : w === '蟾蜍' ? 1 : 0, k = g.measureText(w).width / 2, h = k + 17 + (d ? 14 : 0); rr(x - h, y - 17, h * 2, 34, 17, WHO[w], INK, 3); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w, x - d * 11, y + 1.5); if (d) poly([[x + d * (k + 2), y - 9], [x + d * (k + 2), y + 9], [x + d * (k + 16), y]], '#fff', 0); g.restore(); }
var cache = new WeakMap();
function tracks(l) { var c = cache.get(l); if (!c) { c = { a: compile(l.m && l.m.length ? l.m : [[0, 'stand']]) }; cache.set(l, c); } return c; }
/* 選項：solo＝只畫小演員（置中）、mute＝沒有聲音（嘴巴不動、沒有聲波）、clear＝透明背景 */
function draw(ctx, w, h, l, t, o) {
  o = o || {}; g = ctx; var k = h / H, W = w / k, solo = !!o.solo, up = 0; if (!solo && W < 600) { k = w / 600; W = 600; up = Math.max(0, h / k - H); } var cx = solo ? W / 2 : W * (W > 700 ? .33 : .3), sx = W * (W > 700 ? .735 : .75), ss = W > 700 ? 1.06 : .9; if (solo && W < 300) { k = w / 300; W = 300; }
  if (solo && W === 300) up = Math.max(0, h / k - H); g.save(); g.scale(k, k); g.translate(0, h / k < H ? h / k - H : up); g.lineCap = g.lineJoin = 'round';
  var RQ = l.sc && !solo ? lay(w, h) : null; if (RQ) cx = RQ.cx; var sc = l.g || [], bg = l.sc ? 'hall' : l.bg || 'day', nt = bg === 'night' || bg === 'cozy' ? 1 : 0;
  backdrop(W, bg, t, nt, up, l); if (nt && bg === 'night') at2(W * .5, GROUND, 0, 1, function () { SPR.star({}, t); });
  var late = [], sp = function (s) { var q = spAt(s, t); g.save(); if (s[1].abs) g.translate(W * s[1].abs, q.y || 0); else g.translate(sx + (q.x || 0) * ss, GROUND + (q.y || 0) * ss); g.globalAlpha *= q.al == null ? 1 : clamp(q.al, 0, 1); var z = ss * (q.s == null ? 1 : q.s); g.scale(q.f ? -z : z, z); if (q.r) g.rotate(q.r * PI / 180); SPR[s[0]](q, t); g.restore(); };
  if (!solo) sc.forEach(function (s) { if (s[1].front) late.push(s); else sp(s); });
  floor(W); if (!solo) late.forEach(sp); curtain(W, up);
  var st = at(tracks(l).a, t), wd = null, i, W2 = l.w || [];
  if (!o.mute) for (i = 0; i < W2.length; i++) if (t >= W2[i][0] && t < W2[i][1]) { var ph = (t - W2[i][0]) / max(.12, W2[i][1] - W2[i][0]); wd = { o: (.24 + W2[i][2] * .15) * (.55 + .45 * abs(sin(ph * PI * max(1, Math.round((W2[i][1] - W2[i][0]) / .22))))) }; }
  /* 聚光燈 */
  g.save(); g.globalAlpha = .28; path(function () { g.moveTo(cx - 34, -10 - up); g.lineTo(cx + 34, -10 - up); g.lineTo(cx + 132, FLOOR + 6); g.quadraticCurveTo(cx, FLOOR + 34, cx - 132, FLOOR + 6); }, '#FFF6C9', 0); g.restore();
  if (RQ) board(RQ, up);
  var m; g.save(); g.translate(cx + st.x, FLOOR); m = child(st, t, wd); if (st.zz > .4) zzz(m.hx + 40, m.hy, t, st.zz); g.restore();
  if (!o.mute) { g.save(); g.translate(cx + st.x, FLOOR); wave(m, W2, t); g.restore(); }
  if (l.who && WHO[l.who]) plate(cx, H - 19, l.who);
  (l.p || []).forEach(function (q) { if (t >= q[0] && t < q[1]) badge(cx + (solo ? 0 : 0), 62, q[2] || '停！', min(1, (t - q[0]))); });
  g.restore();
}
return { draw: draw, frame: frame, H: H, POSE: POSE, SPR: SPR, LV: LV, set: function (c) { g = c; }, at2: at2, backdrop: backdrop, floor: floor, GROUND: GROUND, badge: badge };
})();
