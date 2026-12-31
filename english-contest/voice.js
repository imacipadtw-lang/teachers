/* 聲音遊戲：用自己的聲音控制雪橇，練四種聲音表情。聲音只在這台裝置上量大小和高低，不錄音、不上傳。
   大聲小聲用「比安靜時大多少」來算，每台裝置的麥克風不一樣也能玩；高低音用自相關法找基頻。 */
window.Voice = (function () {
'use strict';
var root, opt, AC, st, an, buf, raf = 0, alive = false, G, gi = 0, t0, V, bursts, cur, msg, msgAt, demoL = 0;
var $ = function (s) { return root.querySelector(s); }, now = function () { return performance.now() / 1000; };
var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
var GAMES = [
  { t: '越來越大聲', say: 'Here we go!（說三次）', how: '說三次 Here we go，一次比一次大聲。雪橇就會越滑越快。', init: function () { return { n: 0, pk: [], done: 0, d: 0 }; }, tick: function (s, dt) { s.v = (s.v || 0) + ([0, 110, 300, 720][s.pk.length] - (s.v || 0)) * Math.min(1, dt * 4); s.d += s.v * dt; }, burst: function (s, b) {
      if (s.done) return; var p = s.pk[s.pk.length - 1]; if (s.pk.length && b.db < p + 2) { tell(b.db < p - 1 ? '這一次比前面小。從最小聲再來一次。' : '差不多大。下一次要更大！再從小聲開始。'); s.pk = []; return; }
      s.pk.push(b.db); if (s.pk.length < 3) tell(s.pk.length === 1 ? '出發了！下一次再大一點。' : '更大了！最後一次最大！'); else { win(s, '一次比一次大聲，雪橇飛起來了！'); } },
    line: function (s, t) { var n = s.pk.length; return { bg: 'slope', dd: s.d, m: [[0, s.done ? 'go' : n ? 'slide' : 'rein']], g: [['sled', { x: 0, y: -102 - (s.done ? Math.abs(Math.sin((t - s.wt) * 4)) * 46 : 0), r: -9, fg: 1, td: 1, jog: n * .5, sp: n / 3, fa: s.done ? 1.1 : 0, ta: s.done ? 1.1 : 0 }], ['wind', { x: 60, y: -70, front: 1, a: n / 3 }], ['confetti', { abs: .5, y: 338, a: s.done ? 1 : 0, front: 1 }]] }; } },
  { t: '最大聲，最小聲', say: '{大}!　{小}.', how: '先用全篇最大的聲音說 {大}，把樹上的雪震下來。再很小聲說 {小}。', init: function () { return { ph: 0, e: 0, done: 0 }; }, tick: function (s, dt) { if (s.ph === 0) { s.e = clamp(s.e + (V.lv > .52 ? dt * 1.5 : -dt * .5), 0, 1); if (s.e >= 1) { s.ph = 1; s.at = now(); s.wait = now() + 1.6; tell('雪都掉下來了！現在小小聲地說 {小}。'); } } }, burst: function (s, b) {
      if (s.ph === 0) { if (s.e < .5) tell('再大聲一點，再久一點！'); return; } if (s.done || b.t0 < s.wait) return; if (b.lv > .42) tell('太大聲了，會把蟾蜍吵醒。再小聲一點。'); else { win(s, '一大一小，差很多！蟾蜍睡著了。'); } },
    line: function (s, t) { var bedT = s.ph && now() > s.wait - .3; if (bedT) return { bg: 'cozy', m: [[0, s.done ? 'sleepbed' : 'hugbed']], g: [['bed', { x: -5, up: 1, zz: s.done ? 1 : 0 }], ['confetti', { abs: .5, y: 338, a: s.done ? 1 : 0, front: 1 }]] }; var f = s.ph ? clamp((now() - s.at) / 1.3, 0, 1) : 0;
      return { bg: 'snow', m: [[0, V.lv > .3 || s.ph ? 'scream' : 'gulp']], g: [['tree', { x: -95, s: 1.35, shake: s.ph ? 0 : V.lv * 2, fall: f }], ['tree', { x: 100, s: 1.5, shake: s.ph ? 0 : V.lv * 2, fall: f }], ['rider', { c: 't', x: 0, shake: V.lv, arm: V.lv > .3 ? 1.1 : 0 }], ['bang', { x: 0, y: -186, u: clamp(V.lv * 1.4, 0, 1), s: 1.2, front: 1 }]] }; } },
  { t: '高音低音', say: 'Up, up, up!　Down, down, down.', how: '聲音越說越高，雪橇就往山上走。到山頂以後，聲音越說越低，雪橇就滑下來。', init: function () { return { ph: 0, h: 0, base: 0, hold: 0, done: 0 }; }, tick: function (s, dt) {
      if (V.hz && !s.done) { if (!s.base) { s.b0 = (s.b0 || []).concat(V.hz); if (s.b0.length > 5) { s.base = s.b0.sort(function (a, b) { return a - b; })[2]; } } else { var k = 12 * Math.log2(V.hz / s.base); if (s.ph === 0) { if (k < -1.5) s.base = V.hz; s.h += (clamp(k / 6, 0, 1) - s.h) * Math.min(1, dt * 6); if (k > 5.4) { s.hold += dt; if (s.hold > .1) { s.ph = 1; s.top = V.hz; s.h = 1; tell('到山頂了！青蛙的聲音就要這麼高。現在聲音越說越低。'); } } else s.hold = 0; } else { var q = 12 * Math.log2(V.hz / s.top); if (q > 0) s.top = V.hz; if (q < -4.5) { s.hold2 = (s.hold2 || 0) + dt; if (s.hold2 > .12) win(s, '咻！青蛙的聲音很高，蟾蜍的聲音很低！'); } } } } }, burst: function (s) { if (!s.done && s.base && s.ph === 0 && s.h < .5) tell('再高一點！像在問問題那樣往上。'); },
    line: function (s) { var u = s.done ? clamp((now() - s.dt) / 1.1, 0, 1) : 0, h = s.done ? 1 - u * u : s.h, P = [[-150, -16, -12], [-62, -104, -52], [-24, -160, -40], [40, -228, 0]], i = Math.min(2, Math.floor(h * 3)), f = h * 3 - i, q = P[i].map(function (v, k) { return v + (P[i + 1][k] - v) * f; });
      return { bg: 'snow', m: [[0, s.done ? 'cheer' : s.ph ? 'hillB' : V.hz ? 'hillA' : 'call']], g: [['hill', { x: 6 }], ['sled', { x: q[0], y: q[1], r: q[2], s: .5, fg: 1, td: 1, sp: s.done ? 1 : 0, jog: V.hz ? 1 : 0 }], ['confetti', { abs: .5, y: 338, a: s.done ? 1 : 0, front: 1 }]] }; } },
  { t: '停一秒', say: '', how: '說第一句，停一秒，再說第二句。停的時候慢慢轉頭看，身體不要動。', init: function () { return { ph: 0, v: 0, done: 0, d: 0 }; }, tick: function (s, dt, t) {
      s.d += dt * (s.done ? 40 : 150); if (s.done) return; if (V.on) { if (s.ph === 1 && t - s.q > .45) { var g = t - s.q; if (g < .75) { tell('太快了。心裡數「一」，再說第二句。'); s.ph = 0; s.v = 0; } else if (g <= 2) { win(s, '停了 ' + g.toFixed(1) + ' 秒，剛剛好！大家都在等你說。'); } else { tell('停太久了，大約一秒就好。'); s.ph = 0; s.v = 0; } } else { s.v += dt; s.ph = 0; } } else if (s.v > .45) { if (!s.ph) { s.ph = 1; s.q = t; } if (t - s.q > 4) { s.ph = 0; s.v = 0; tell('可以說第二句了。再從第一句開始。'); } } },
    line: function (s, t) { var q = s.ph ? t - s.q : 0; return { bg: 'slope', dd: s.d, m: [[0, s.done ? 'gone' : s.ph ? 'lookR' : V.on ? 'lookL' : 'rein']], g: [['sled', { x: 0, y: -102, r: -9, s: 1.12, td: 1, gh: 1, tht: s.ph || s.done ? 16 : 0, tsh: s.done ? .6 : 0 }], ['confetti', { abs: .5, y: 338, a: s.done ? 1 : 0, front: 1 }]], ring: s.ph && !s.done && q > .2 ? q : 0 }; } }
];
function ease(s, k, v) { s['_' + k] = s['_' + k] == null ? v : s['_' + k] + (v - s['_' + k]) * .12; return s['_' + k]; }
/* 句子從加密的講稿拿，這裡不寫故事的字 */
function fill(x) { return x.replace('{大}', opt.loud).replace('{小}', opt.soft); }
function tell(x) { x = fill(x); msg = x; msgAt = now(); var e = root && $('#vm'); if (e) e.textContent = x; }
function win(s, x) { s.done = 1; s.dt = now(); s.wt = V.t || 0; tell(x); opt.did(); var b = $('#vs'); if (b) b.textContent = '再玩一次'; }
function pitch(d, sr) { /* 自相關：先把取樣降到約 12 kHz，再找 85 到 600 Hz 的週期 */
  var k = Math.max(1, Math.round(sr / 12000)), n = Math.floor(d.length / k), x = new Float32Array(n), i, j, r = sr / k, m = 0; for (i = 0; i < n; i++) { for (j = 0, m = 0; j < k; j++) m += d[i * k + j]; x[i] = m / k; }
  var lo = Math.floor(r / 600), hi = Math.min(Math.floor(r / 85), n >> 1), best = 0, at = 0, c = [], N = n - hi, e0 = 0; for (i = 0; i < N; i++) e0 += x[i] * x[i];
  for (var L = lo; L <= hi; L++) { var s = 0, e = 0; for (i = 0; i < N; i++) { s += x[i] * x[i + L]; e += x[i + L] * x[i + L]; } c[L] = s / (Math.sqrt(e0 * e) + 1e-9); if (c[L] > best) best = c[L]; }
  if (best < .62) return 0; for (L = lo + 1; L < hi; L++) if (c[L] > best * .9 && c[L] >= c[L - 1] && c[L] >= c[L + 1]) { at = L; break; } return at ? r / at : 0;
}
function frame() {
  if (!alive) return; raf = requestAnimationFrame(frame); var t = now() - t0, dt = Math.min(.05, t - (V.t || t)); V.t = t; var c = $('#act'); if (!c) return;
  if (an) { an.getFloatTimeDomainData(buf); var s = 0, i; for (i = 0; i < buf.length; i++) s += buf[i] * buf[i]; var db = 20 * Math.log10(Math.sqrt(s / buf.length) + 1e-6);
    if (!V.warm || t - V.warm < .5) { if (!V.warm) { V.warm = t; V.floor = db; } V.floor = Math.max(V.floor, Math.min(db, -30)); } else V.floor = db < V.floor ? V.floor + (db - V.floor) * .1 : V.floor + dt * .25;
    var lv = clamp((db - Math.max(V.floor, -72) - 9) / 38, 0, 1); V.lv += (lv - V.lv) * (lv > V.lv ? .6 : .25); V.raw = lv; V.hz = lv > .12 ? pitch(buf, AC.sampleRate) : 0;
    if (lv > .14) { V.last = t; if (!V.on) { V.on = true; cur = { t0: t, t1: t, db: -99, lv: 0, hz: [] }; } } if (V.on) { cur.t1 = t; cur.db = Math.max(cur.db, db); cur.lv = Math.max(cur.lv, lv); if (V.hz) cur.hz.push(V.hz); if (t - V.last > .16) { V.on = false; cur.t1 = V.last; if (cur.t1 - cur.t0 > .05) { bursts.push(cur); if (bursts.length > 12) bursts.shift(); if (G.burst) G.burst(V.s, cur); } cur = null; } }
    if (G.tick) G.tick(V.s, dt, t); } else if (V.s.d != null) V.s.d += dt * (gi ? 150 : 40);
  var r = Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r); if (w < 3 || h < 3) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  var l = G.line(V.s, t), x = c.getContext('2d'); l.w = bursts.concat(cur ? [cur] : []).map(function (b) { var z = b.hz.slice().sort(function (a, b) { return a - b; })[b.hz.length >> 1] || 0, p = !z ? 2 : z < 190 ? 0 : z < 240 ? 1 : z < 300 ? 2 : z < 370 ? 3 : 4; return [b.t0, b.t1 + .06, Math.min(4, Math.floor(b.lv * 5)), p]; });
  /* 換姿勢要有過渡：記住上一個姿勢 */
  var key = JSON.stringify(l.m[0][1]); if (key !== V.pk) { V.pm = V.pc || l.m[0][1]; V.pc = l.m[0][1]; V.pt = t; V.pk = key; } l.m = [[0, V.pm], [V.pt, V.pc, .25]];
  Actor.draw(x, w, h, l, t, { mute: !an }); x.save(); var W = Math.max(600, w / h * 460), k = w / W; x.scale(k, k); x.translate(0, h / k - 460); meter(x, W); if (l.ring) ring(x, W, l.ring); x.restore();
}
function meter(x, W) { var X = W > 520 ? 62 : 50, Y = 400, Hh = 250, lv = V.lv || 0, i; x.save(); x.fillStyle = 'rgba(255,255,255,.92)'; x.strokeStyle = '#33211A'; x.lineWidth = 4; x.beginPath(); x.roundRect(X - 17, Y - Hh - 9, 34, Hh + 18, 17); x.fill(); x.stroke(); for (i = 0; i < 14; i++) { x.fillStyle = i / 14 < lv ? i < 5 ? '#2E86B8' : i < 10 ? '#E7912B' : '#D94F3A' : '#EADBC4'; x.beginPath(); x.roundRect(X - 10, Y - (i + 1) * Hh / 14 + 3, 20, Hh / 14 - 5, 5); x.fill(); } x.font = '900 23px "PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif'; x.textAlign = 'left'; x.lineWidth = 6; x.strokeStyle = '#fff'; x.fillStyle = '#33211A'; [['大聲', Y - Hh + 12], ['小聲', Y - 4]].forEach(function (q) { x.strokeText(q[0], X + 22, q[1]); x.fillText(q[0], X + 22, q[1]); }); x.restore(); }
function ring(x, W, q) { var X = W * (W > 700 ? .33 : .3), Y = 74, ok = q >= .75 && q <= 2; x.save(); x.beginPath(); x.arc(X, Y, 40, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 12; x.strokeStyle = '#EADBC4'; x.stroke(); x.beginPath(); x.arc(X, Y, 40, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(q, 0, 1)); x.strokeStyle = ok ? '#2F7A4B' : '#E7912B'; x.stroke(); x.fillStyle = '#33211A'; x.font = '900 30px "PingFang TC","Microsoft JhengHei",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ok ? '說' : '停', X, Y + 2); x.restore(); }
function reset() { t0 = now(); V = { lv: 0, s: G.init(), floor: V && V.floor, warm: 0 }; bursts = []; cur = null; }
function pick(i) { gi = i; G = GAMES[i]; reset(); root.querySelectorAll('.vt .b').forEach(function (b, j) { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', j === i); }); $('.vsay').textContent = i === 3 ? opt.line.en.replace(/\. /, '.　') : fill(G.say); tell(G.how); $('#vs').textContent = an ? '重新開始' : '打開麥克風'; }
async function start() {
  var b = $('#vs'); if (an) { reset(); tell(G.how); b.textContent = '重新開始'; return; } b.disabled = true;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); await AC.resume(); var s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); if (!alive) { s.getTracks().forEach(function (t) { t.stop(); }); return; } st = s; an = AC.createAnalyser(); an.fftSize = 2048; buf = new Float32Array(2048); an.src = AC.createMediaStreamSource(s); an.src.connect(an); reset(); b.textContent = '重新開始'; }
  catch (e) { tell(opt.bad); } b.disabled = false;
}
return {
  open: function (el, o) { root = el; opt = o; alive = true; V = null; el.innerHTML = '<div class="bar vt">' + GAMES.map(function (g) { return '<button class="b">' + g.t + '</button>'; }).join('') + '</div><div class="vg"><div class="act"><canvas id="act" role="img" aria-label="聲音遊戲畫面"></canvas></div></div><div class="cue vc"><b class="vsay" lang="en"></b><span id="vm" role="status"></span><button class="b p" id="vs">打開麥克風</button></div>'; el.querySelectorAll('.vt .b').forEach(function (b, i) { b.onclick = function () { pick(i); }; }); $('#vs').onclick = start; pick(gi); cancelAnimationFrame(raf); frame(); },
  close: function () { alive = false; cancelAnimationFrame(raf); if (st) { st.getTracks().forEach(function (t) { t.stop(); }); st = null; } an = null; },
  state: function () { return { s: V && V.s, lv: V && V.lv, n: bursts && bursts.length, floor: V && V.floor, hz: V && V.hz }; }
};
})();
