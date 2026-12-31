/* 英語比賽練習站。講稿、示範語音、動作時間表、學生的名字都在 pack.bin（用密碼加密），程式裡沒有講稿、沒有密碼、沒有名字。
   朗讀的三篇是公開的指定文章，在 read-data.js（不用加密），圖畫用 ../english-reading/art.js。
   actor.js＝會動的小演員；voice.js＝聲音遊戲。 */
(function () {
'use strict';
var URL_FULL = 'https://imacipadtw-lang.github.io/teachers/english-contest/', URL_SHORT = 'tinyurl.com/tc-pigs';
var FINAL = new Date(2027, 2, 6);
var $ = function (s, r) { return (r || document).querySelector(s); }, m = $('#m');
var P = null, clips = [], pos = 0, au = new Audio(), slow = false, chain = false, view = '';
var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
var store = { get: function (k, d) { try { var v = localStorage.getItem('ec.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem('ec.' + k, JSON.stringify(v)); } catch (e) { } } };
/* 換了故事（Down the Hill），背好的句子和老師指定的句子另外記，不沿用上一個故事的編號 */
var KN = 'known.hill', MS = 'msg.hill', known = store.get(KN, []), days = store.get('days', {});
function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function did(what) { var t = today(); days[t] = days[t] || {}; days[t][what] = (days[t][what] || 0) + 1; store.set('days', days); }
function head(t, tag, again) {
  $('#ttl').textContent = t; var g = $('#tag'), k = $('#pk'); g.hidden = !tag; g.textContent = tag || ''; k.hidden = !again; if (!again) return;
  k.innerHTML = [1, 2, 3].map(function (n) { return '<button class="b' + (n === dk ? ' on' : '') + '" aria-pressed="' + (n === dk) + '">第 ' + n + ' 篇</button>'; }).join('');
  k.querySelectorAll('button').forEach(function (b, i) { b.onclick = function () { stop(); endRec(true); rk = i + 1; store.set('rk', rk); deck(rk); again(); }; });
}

/* ---------- 現在練哪一份：0＝說故事，1 到 3＝朗讀第幾篇。Q 是那一份的句子，每一份各自記得練到第幾句 ---------- */
var Q = [], dk = 0, at0 = {}, rk = store.get('rk', 1), dataP = null, RP = '../english-reading/';
function deck(n) { at0[dk] = pos; dk = n; Q = n ? window.READ[n - 1].lines : P.lines; pos = Math.min(at0[n] || 0, Q.length - 1); }
function jump(n, i) { if (n === dk) pos = i; else at0[n] = i; if (n) { rk = n; store.set('rk', n); } }
function src(i) { return Q[i].au ? RP + Q[i].au : clips[i]; }
function js(u) { return new Promise(function (ok, no) { var e = document.createElement('script'); e.src = u; e.onload = ok; e.onerror = function () { e.remove(); no(new Error('net')); }; document.head.appendChild(e); }); }
/* 圖畫的動畫是練習內容，系統關掉「動畫效果」時也要動（和小演員一樣） */
function data() { return dataP || (dataP = Promise.all([window.READ || js('read-data.js?v=1'), window.drawScene || js(RP + 'art.js?v=3')]).then(function () { [].forEach.call(document.styleSheets, function (t) { try { for (var i = t.cssRules.length - 1; i >= 0; i--) if (/reduced-motion/.test(t.cssRules[i].conditionText || '') && /walkx/.test(t.cssRules[i].cssText)) t.deleteRule(i); } catch (e) { } }); }).catch(function (e) { dataP = null; throw e; })); }

/* ---------- 密碼與解密 ---------- */
var packP = null;
function getPack() { return packP || (packP = fetch('pack.bin?v=3').then(function (r) { if (!r.ok) throw new Error('net'); return r.arrayBuffer(); }).catch(function (e) { packP = null; throw new Error('net'); })); }
async function unlock(pw) {
  var buf = new Uint8Array(await getPack()), S = crypto.subtle;
  var base = await S.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  var key = await S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: buf.slice(0, 16), iterations: 600000 }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  var out; try { out = new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: buf.slice(16, 28) }, key, buf.slice(28))); } catch (e) { throw new Error('pw'); }
  var n = new DataView(out.buffer).getUint32(0), j = JSON.parse(new TextDecoder().decode(out.slice(4, 4 + n))), at = 4 + n;
  clips = j.sizes.map(function (z) { var b = new Blob([out.slice(at, at + z)], { type: 'audio/mpeg' }); at += z; return URL.createObjectURL(b); });
  P = j; P.meta = P.meta || {}; P.meta.names = P.meta.names || {}; store.set('pw', pw);
}
function gate(msg) {
  head('英語比賽練習站'); view = 'gate';
  m.innerHTML = '<form id="gate"><canvas id="act" class="gact" aria-hidden="true"></canvas><h2>請輸入密碼</h2><label for="pw">密碼在練習單上，QR Code 旁邊</label><input id="pw" inputmode="numeric" autocomplete="off" maxlength="12"><button class="b p">進入</button><div id="gmsg" role="status"></div></form>';
  $('#gmsg').textContent = msg || '';
  $('#gate').onsubmit = function (e) { e.preventDefault(); var v = $('#pw').value.trim(); if (v) tryPw(v); };
}
async function tryPw(v) {
  var b = $('#gate button'); if (b) b.disabled = true; if ($('#gmsg')) $('#gmsg').textContent = '打開中，請等一下。';
  try { await unlock(v); route(); }
  catch (e) { store.set('pw', null); gate(e.message === 'net' ? '網路沒有連上，請再試一次。' : '密碼不對，請再看一次練習單。'); }
}

/* ---------- 示範語音 ---------- */
function stop() { chain = false; au.pause(); restart(); }
function play(i, then) { on = true; tailT = 0; ct = 0; cn = performance.now(); cmp = null; au.onended = then || null; au.src = src(i); au.playbackRate = slow ? .78 : 1; au.preservesPitch = true; au.webkitPreservesPitch = true; return au.play().catch(function () { }); }

/* ---------- 首頁 ---------- */
function plan() {
  var d = today();
  if (d < '2027-01-18') return '這個階段：每天聽示範、跟著說，把發音唸準。';
  if (d < '2027-02-08') return '這個階段：一段一段背，背好再加動作。';
  if (d < '2027-02-22') return '這個階段：分清楚每個角色的聲音。';
  if (d < '2027-03-06') return '這個階段：每天完整上台一次，計時、錄音。';
  return '比賽加油！';
}
/* 背好一句，雪橇就往山下滑一格 */
function wall() {
  var n = P.lines.length, k = known.length, X = function (i) { return 22 + i / n * 566; }, Y = function (x) { return 35 + x / 620 * 12; }, s = '', i;
  for (i = 1; i <= n; i++) s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(X(i)).toFixed(1) + '" r="4.6" fill="' + (i <= k ? '#B9452F' : '#fff') + '" stroke="' + (i <= k ? '#8F301F' : '#8FB4CC') + '" stroke-width="2"/>';
  var x = X(k), y = Y(x); return '<svg id="wall" viewBox="0 0 620 54" role="img" aria-label="雪橇：已經背好 ' + k + ' 句，全部 ' + n + ' 句"><path d="M0 ' + Y(0) + 'L620 ' + Y(620) + 'V54H0Z" fill="#E4F1F9"/><path d="M0 ' + Y(0) + 'L620 ' + Y(620) + '" stroke="#8FB4CC" stroke-width="3"/>' + s +
    '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(1.1)"><path d="M-17 -3H14Q23 -3 21 -11" fill="none" stroke="#33211A" stroke-width="4" stroke-linecap="round"/><rect x="-15" y="-10" width="28" height="5" rx="2" fill="#D9634F" stroke="#33211A" stroke-width="1.6"/><path d="M-9 -10Q-11 -21 -2 -21Q7 -21 5 -10Z" fill="#E59D55" stroke="#33211A" stroke-width="1.6"/><path d="M-9 -20Q-8 -31 -2 -31Q4 -31 5 -20Z" fill="#A2512A" stroke="#33211A" stroke-width="1.6"/><circle cx="-2" cy="-31" r="2.6" fill="#fff" stroke="#33211A" stroke-width="1.4"/></g></svg>';
}
function home() {
  var left = Math.ceil((FINAL - new Date()) / 864e5), msg = store.get(MS, null), t = days[today()] || {}, c = Object.keys(t).reduce(function (a, k) { return a + t[k]; }, 0);
  head('英語比賽練習站', left > 0 ? '離比賽 ' + left + ' 天' : '3 月 6 日比賽');
  var note = msg ? '<span>老師的話：' + esc(msg.t || '請練習下面的句子。') + '</span>' + (msg.l || []).map(function (x) { var q = String(x).split('-').map(Number), n = q.length > 1 ? q[0] : 0, i = q[q.length - 1]; return n || P.lines[i] ? '<button class="b y" data-line="' + n + '-' + i + '">' + (n ? '朗讀第 ' + n + ' 篇，' : '') + '練第 ' + (i + 1) + ' 句</button>' : ''; }).join('') : '<span>' + plan() + (c ? '　今天練了 ' + c + ' 次。' : '') + '</span>';
  var N = P.meta.names, nm = function (x) { return x ? '<span class="nm">' + esc(x) + '</span>' : ''; };
  m.innerHTML = '<div class="home"><div class="note">' + note + '</div>' +
    '<section class="box"><h2>' + nm(N.s) + '說故事：Down the Hill</h2><div class="wl">' + wall() + '<p class="opt">背好一句，雪橇就往前滑一格。已經背好 ' + known.length + ' 句，全部 ' + P.lines.length + ' 句。</p></div><div class="four six">' +
    '<a class="b y" href="#listen">1 聽示範<small>看動畫，聽聲音</small></a><a class="b y" href="#mirror">2 學動作<small>照鏡子，跟著做</small></a><a class="b y" href="#voice">3 聲音遊戲<small>大聲、小聲、高音</small></a><a class="b y" href="#say">4 跟著說<small>錄音，聽自己</small></a><a class="b y" href="#memo">5 背起來<small>一句一句來</small></a><a class="b p" href="#stage">6 上台練習<small>計時和鈴聲</small></a></div></section>' +
    '<section class="box"><h2>' + nm(N.r) + '朗讀：三篇文章</h2><p class="opt rp">比賽前 9 分鐘才抽題，三篇都要會。上台看著稿子唸，手不用做動作，靠聲音、眼睛和表情。</p><div class="four six">' +
    '<a class="b y" href="#rlisten">1 聽示範<small>看動畫，聽聲音</small></a><a class="b y" href="#rmirror">2 學表情<small>照鏡子，跟著做</small></a><a class="b y" href="#voice">3 聲音遊戲<small>大聲、小聲、高音</small></a><a class="b y" href="#rsay">4 跟著說<small>錄音，聽自己</small></a><a class="b y" href="../english-reading/">5 聽力闖關<small>聽、選、填字</small></a><a class="b p" href="#read">6 抽題上台<small>準備 9 分，唸 3 分</small></a></div></section>' +
    '<div class="foot"><a class="b g" href="#hand" id="hd">把錄音交給老師</a><a class="b" href="#teacher">老師專用</a><a class="b" href="#print">列印練習單</a><a class="b" href="#a3">列印講稿 A3</a></div></div>';
  $('#hd').onclick = function () { auto = true; };
  m.querySelectorAll('[data-line]').forEach(function (b) { b.onclick = function () { var q = b.dataset.line.split('-'); jump(+q[0], +q[1]); location.hash = +q[0] ? '#rsay' : '#say'; }; });
}

/* ---------- 句子卡（聽示範、跟著說、背起來共用） ---------- */
function first(s) { return s.replace(/[A-Za-z']+/g, function (w) { return w[0] + '_'.repeat(Math.max(0, Math.min(5, w.length - 1))); }); }
/* 每個字的大小＝示範說得多大聲，高低＝聲音多高；示範停頓的地方寫「停」 */
var LV = [.8, .9, 1, 1.14, 1.3];
function sing(l) { return l.en.split(' ').map(function (x, i) { var q = (l.w || [])[i]; return q ? '<span class="w" style="font-size:max(15px,' + LV[q[2]] + 'em);top:' + ((2 - q[3]) * .075).toFixed(3) + 'em">' + esc(x) + '</span>' + (q[4] ? '<span class="ps">停</span>' : '') : esc(x); }).join(' '); }
/* 舞台：小演員畫在畫布上。朗讀的故事圖是會動的 SVG，放在畫布後面，畫布在那一塊挖空 */
function act(l) { return '<div class="act">' + (l.sc ? '<div id="pic" aria-hidden="true">' + window.drawScene(l.sc) + '</div>' : '') + '<canvas id="act" role="img" aria-label="小演員示範' + (l.sc ? '表情' : '動作') + '：' + esc(l.a) + '"></canvas></div>'; }
function setPic(c) { var p = $('#pic'), k = c.clientWidth + 'x' + c.clientHeight; if (!p || p.dataset.k === k) return; p.dataset.k = k; var r = Actor.frame(c.clientWidth, c.clientHeight); p.style.cssText = 'left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px'; }
function warm() { if (dk && Q[pos + 1]) fetch(src(pos + 1)).catch(function () { }); }
function card(l, en, opt) {
  opt = opt || {}; warm();
  return '<div class="card" id="card"><div class="txt"><div class="top"><span class="who" data-w="' + l.who + '">' + l.who + '</span><span class="sc">' + l.s + '</span>' + (opt.sing ? '<span class="lg">字大＝大聲　字高＝聲音高</span>' : '') + '</div><div class="en" lang="en">' + en + '</div>' + (opt.zh === 0 ? '' : '<div class="zh">' + esc(l.zh) + '</div>') +
    '<div class="hint"><div><b>聲音</b>' + esc(l.v) + '</div><div><b>' + (l.sc ? '眼睛和表情' : '動作') + '</b>' + esc(l.a) + '</div></div>' + (opt.say ? '<div class="say" id="say" role="status"></div>' : '') + '</div>' + act(l) + '</div>';
}
function fitCard() { var c = $('.txt'), e = $('.card .en'); if (!c || !e) return; var f = parseFloat(getComputedStyle(e).fontSize), z = 1; while (f > 17 && c.scrollHeight > c.clientHeight + 1) { f -= 1; e.style.fontSize = f + 'px'; } while (z > .93 && c.scrollHeight > c.clientHeight + 1) { z -= .04; c.style.setProperty('--h', z); } if (c.scrollHeight > c.clientHeight + 1) $('#card').classList.add('long'); }

/* ---------- 小演員：放示範時照著聲音的秒數動；沒放的時候安靜地重複做這一句的動作 ---------- */
var on = false, t0 = 0, ct = 0, cn = 0, tailT = 0, cmp = null, GATE = { bg: 'slope', d: 6, sp: [[0, 420]], m: [[0, 'cheer']], g: [['sled', { x: 0, y: -102, r: -9, fg: 1, td: 1, jog: 1, sp: 1, fa: 1.1 }, [[2.4, { y: -170 }, .3], [2.9, { y: -102 }, .3], [3.6, { ta: 1.1 }, .2], [5.2, { ta: 0 }, .2]]], ['wind', { x: 60, y: -70, a: .8, front: 1 }]] };
function restart() { on = false; tailT = 0; t0 = performance.now(); }
function clock(l) {
  var n = performance.now();
  if (on && !au.paused) { if (au.currentTime !== ct) { ct = au.currentTime; cn = n; } return min2(ct + (n - cn) / 1000 * au.playbackRate, ct + .3); }
  if (on && au.ended) { if (!tailT) tailT = n; var t = (isFinite(au.duration) ? au.duration : l.w[l.w.length - 1][1]) + (n - tailT) / 1000; if (t < l.d) return t; restart(); t0 = n + 900; }
  if (on) return ct;
  return Math.max(0, (n - t0) / 1000 % (l.d + .5));
}
function min2(a, b) { return a < b ? a : b; }
function size(c) { var r = Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return w > 2 && h > 2; }
(function loop() {
  requestAnimationFrame(loop); var c = $('#act'); if (!c || document.hidden || !size(c)) return; setPic(c); var x = c.getContext('2d');
  if (view === 'voice') return;
  if (cmp && view === 'say') { drawCmp(x, c.width, c.height); return; }
  var l = P && view !== 'gate' ? Q[pos] : GATE, t = view === 'gate' ? (performance.now() - t0) / 1000 % 6 : clock(l), talk = on && !au.ended;
  Actor.draw(x, c.width, c.height, l, t, { mute: !talk });
  if (view !== 'gate') { var W = m.querySelectorAll('.en .w'), k = -1; if (talk) l.w.forEach(function (q, i) { if (t >= q[0]) k = i; }); if (k !== loop.k || W[0] !== loop.e) { W.forEach(function (e, i) { e.classList.toggle('now', i === k); }); loop.k = k; loop.e = W[0]; } }
})();
function tagPos() { return (pos + 1) + '／' + Q.length; }
function go(d, f) { stop(); endRec(true); pos = (pos + d + Q.length) % Q.length; f(); }
function top(t, f) { head((dk ? '朗讀 ' : '') + t, tagPos(), dk ? f : null); }
function listen() {
  var l = Q[pos]; top('1 聽示範', listen);
  m.innerHTML = card(l, sing(l), { sing: 1 }) + '<div class="bar"><button class="b" id="pv">上一句</button><button class="b p" id="pl">聽這一句</button><button class="b g" id="al">' + (chain ? '停止' : '一直播') + '</button><button class="b' + (slow ? ' on' : '') + '" id="sl" aria-pressed="' + slow + '">慢一點</button><button class="b" id="nx">下一句</button></div>';
  $('#pv').onclick = function () { go(-1, listen); }; $('#nx').onclick = function () { go(1, listen); };
  $('#pl').onclick = function () { chain = false; $('#al').textContent = '一直播'; play(pos); did('聽'); };
  $('#sl').onclick = function () { slow = !slow; au.playbackRate = slow ? .78 : 1; this.classList.toggle('on', slow); this.setAttribute('aria-pressed', slow); };
  $('#al').onclick = function () { if (chain) { stop(); listen(); return; } chain = true; did('聽'); listen(); run(listen); };
  fitCard();
}
function run(show) { var v = view; play(pos, function () { if (!chain || view !== v) return; if (pos === Q.length - 1) { chain = false; pos = 0; restart(); show(); return; } var l = Q[pos], wait = l.q || (l.p || []).some(function (q) { return q[1] > l.w[l.w.length - 1][1]; }) ? 1000 : 60, at = pos; setTimeout(function () { if (!chain || view !== v || pos !== at) return; pos++; show(); run(show); }, wait); }); }

/* ---------- 學動作：左邊小演員、右邊自己（鏡頭），像照鏡子 ---------- */
var cam = null;
function camOff() { if (cam) { cam.getTracks().forEach(function (t) { t.stop(); }); cam = null; } }
function mirror() {
  var l = Q[pos]; top(dk ? '2 學表情' : '2 學動作', mirror); warm();
  m.innerHTML = '<div class="mir">' + act(l) + '<div class="cam"><video id="vd" playsinline muted autoplay hidden></video><div id="cm"><p>' + (dk ? '手上拿一張紙當稿子。打開鏡頭，跟小演員一樣看稿子、抬頭、做表情。' : '打開鏡頭，看著自己，跟小演員做一樣的動作。') + '</p><button class="b g" id="co">打開鏡頭</button><p class="sm">只有你看得到，不會錄影，也不會傳出去。</p></div></div></div>' +
    '<div class="cue"><span class="who" data-w="' + l.who + '">' + l.who + '</span><b>' + esc(l.a) + '</b><span class="en2" lang="en">' + esc(l.en) + '</span></div>' +
    '<div class="bar"><button class="b" id="pv">上一句</button><button class="b p" id="pl">有聲音做一次</button><button class="b g" id="al">' + (chain ? '停止' : '一直做') + '</button><button class="b' + (slow ? ' on' : '') + '" id="sl" aria-pressed="' + slow + '">慢一點</button><button class="b" id="nx">下一句</button></div>';
  $('#pv').onclick = function () { go(-1, mirror); }; $('#nx').onclick = function () { go(1, mirror); };
  $('#pl').onclick = function () { chain = false; $('#al').textContent = '一直做'; play(pos); did('動作'); };
  $('#sl').onclick = function () { slow = !slow; au.playbackRate = slow ? .78 : 1; this.classList.toggle('on', slow); this.setAttribute('aria-pressed', slow); };
  $('#al').onclick = function () { if (chain) { stop(); mirror(); return; } chain = true; did('動作'); mirror(); run(mirror); };
  var show = function () { var v = $('#vd'); if (!v || !cam) return; v.srcObject = cam; v.hidden = false; $('#cm').hidden = true; v.play().catch(function () { }); };
  if (cam) show();
  $('#co').onclick = async function () { this.disabled = true; try { var c = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 } }, audio: false }); if (view !== 'mirror') { c.getTracks().forEach(function (t) { t.stop(); }); return; } cam = c; show(); } catch (e) { $('#cm').innerHTML = '<p><b>鏡頭打不開。</b>請用 Safari 或 Chrome 打開（不要用 LINE 裡面的瀏覽器），再按「允許」。也可以站在家裡的鏡子前面做。</p>'; } };
}

/* ---------- 錄音 ---------- */
var MR = null, stream = null, chunks = [], recDone = null;
async function startRec(cb) {
  if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error('no');
  stream = await navigator.mediaDevices.getUserMedia({ audio: { autoGainControl: false } });
  var ty = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].filter(function (t) { return MediaRecorder.isTypeSupported(t); })[0];
  chunks = []; recDone = cb; var r = MR = new MediaRecorder(stream, ty ? { mimeType: ty, audioBitsPerSecond: 64000 } : { audioBitsPerSecond: 64000 }), st = stream;
  r.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
  r.onstop = function () { st.getTracks().forEach(function (t) { t.stop(); }); var b = new Blob(chunks, { type: r.mimeType || 'audio/mp4' }), f = recDone; MR = null; recDone = null; if (f) f(b); };
  r.start(500);
}
function endRec(drop) { if (drop) recDone = null; if (MR && MR.state !== 'inactive') MR.stop(); }
var NOMIC = '麥克風打不開。請用 Safari 或 Chrome 打開（不要用 LINE 裡面的瀏覽器），再按「允許」。';
var words = function (t) { return t.toLowerCase().replace(/[’']/g, '').match(/[a-z0-9]+/g) || []; };
function match(target, heard) {
  var a = words(target), b = words(heard), n = a.length, k = b.length, d = Array.from({ length: n + 1 }, function () { return new Array(k + 1).fill(0); }), i, j;
  for (i = n - 1; i >= 0; i--) for (j = k - 1; j >= 0; j--) d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  var hit = new Array(n).fill(false); i = j = 0; while (i < n && j < k) { if (a[i] === b[j]) { hit[i] = true; i++; j++; } else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++; }
  return hit;
}
var mine = null;
function sayv() {
  var l = Q[pos], SR = window.SpeechRecognition || window.webkitSpeechRecognition; mine = null; cmp = null; top('4 跟著說', sayv);
  m.innerHTML = card(l, sing(l), { say: 1, sing: 1 }) + '<div class="bar"><button class="b" id="pv">上一句</button><button class="b y" id="pl">聽示範</button><button class="b p" id="rc">開始錄音</button><button class="b g" id="me" disabled>聽自己</button>' + (SR ? '<button class="b" id="sr">檢查唸對幾個字</button>' : '') + '<button class="b" id="nx">下一句</button></div>';
  $('#say').textContent = '先聽示範，再錄自己，比比看。';
  $('#pv').onclick = function () { go(-1, sayv); }; $('#nx').onclick = function () { go(1, sayv); }; $('#pl').onclick = function () { play(pos); };
  $('#rc').onclick = async function () {
    var b = this; if (MR) { endRec(); return; } au.pause(); b.disabled = true;
    try { await startRec(function (blob) { if (view !== 'say') return; mine = URL.createObjectURL(blob); b.textContent = '再錄一次'; $('#me').disabled = false; $('#say').textContent = '錄好了，按「聽自己」。'; did('說'); compare(blob, pos); }); restart(); cmp = null; b.textContent = '錄好了，停'; $('#say').textContent = '錄音中，請大聲說。'; }
    catch (e) { $('#say').textContent = NOMIC; }
    b.disabled = false;
  };
  $('#me').onclick = function () { on = false; au.onended = null; au.src = mine; au.playbackRate = 1; au.play().catch(function () { }); };
  if (SR) $('#sr').onclick = function () {
    if (MR) return; au.pause(); var b = this, r = new SR(), got = ''; b.disabled = true; r.lang = 'en-US'; r.maxAlternatives = 3; $('#say').textContent = '請說這一句。';
    var at = pos, best = null;
    r.onresult = function (e) { for (var i = 0; i < e.results[0].length; i++) { var h = match(l.en, e.results[0][i].transcript), c = h.filter(Boolean).length; if (!best || c > best.c) best = { h: h, c: c }; } };
    r.onerror = function (e) { got = e.error; };
    r.onend = function () {
      if (view !== 'say' || pos !== at) return; b.disabled = false;
      if (!best || best.c / best.h.length < .3) { $('#say').textContent = got === 'not-allowed' ? NOMIC : '聽不清楚，請再大聲、清楚一點。'; return; }
      var k = 0; $('.en').innerHTML = esc(l.en).replace(/&quot;/g, '"').replace(/[A-Za-z']+/g, function (w) { return '<i class="' + (best.h[k++] ? 'ok' : 'no') + '">' + w + '</i>'; });
      $('#say').textContent = '聽到 ' + best.c + ' 個字，全部 ' + best.h.length + ' 個。紅色的再聽一次示範。'; did('說');
    };
    try { r.start(); } catch (e) { b.disabled = false; }
    setTimeout(function () { try { r.stop(); } catch (e) { } }, 12000);
  };
  fitCard();
}
/* 錄完以後，把示範和自己的大小聲畫成兩排，看得出哪裡要再大聲、再小聲 */
async function loud(ab) {
  ac(); var b = await AC.decodeAudioData(ab), d = b.getChannelData(0), n = Math.round(b.sampleRate * .04), e = [], i, j, s; for (i = 0; i + n <= d.length; i += n) { s = 0; for (j = 0; j < n; j++) s += d[i + j] * d[i + j]; e.push(20 * Math.log10(Math.sqrt(s / n) + 1e-6)); }
  var top = e.slice().sort(function (a, b) { return b - a; })[Math.floor(e.length * .03)], f = e.findIndex(function (x) { return x > top - 28; }), l = e.length - e.slice().reverse().findIndex(function (x) { return x > top - 28; }); e = e.slice(Math.max(0, f), l);
  var v = e.filter(function (x) { return x > top - 28; }).sort(function (a, b) { return a - b; }); return { e: e.map(function (x) { return Math.max(.03, Math.min(1, 1 + (x - top) / 30)); }), secs: e.length * .04, range: v[Math.floor(v.length * .92)] - v[Math.floor(v.length * .2)] };
}
async function compare(blob, at) {
  try { var A = await loud(await (await fetch(src(at))).arrayBuffer()), B = await loud(await blob.arrayBuffer()); if (view !== 'say' || pos !== at || MR || B.e.length < 5) return; cmp = { a: A, b: B };
    $('#say').textContent = B.secs < A.secs * .65 ? '比示範快很多。慢一點，該停的地方要停。' : B.range < A.range * .6 ? '大聲和小聲差不多。小聲的地方再小一點，大聲的地方再大一點。' : B.secs > A.secs * 1.7 ? '大小聲很清楚！可以再快一點點。' : '大小聲很清楚！按「聽自己」，再聽示範比比看。'; fitCard(); } catch (e) { }
}
function drawCmp(x, w, h) {
  x.fillStyle = '#FFF6E6'; x.fillRect(0, 0, w, h); var S = Math.max(cmp.a.secs, cmp.b.secs), k = h / 460, f = Math.max(26 * k, 15 * Math.min(2, window.devicePixelRatio || 1));
  [[cmp.a, '示範的大小聲', '#1F5FA8', .27], [cmp.b, '我的大小聲', '#D94F3A', .74]].forEach(function (r) { var y = h * r[3], n = r[0].e.length, W = w * .92 * r[0].secs / S, b = W / n; x.fillStyle = r[2]; r[0].e.forEach(function (v, i) { var H = v * v * h * .15 + 1; x.beginPath(); x.roundRect(w * .04 + i * b, y - H, Math.max(1.5, b * .72), H * 2, b * .3); x.fill(); }); x.font = '900 ' + f + 'px "PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText(r[1], w * .04, y - h * .17); });
}

/* ---------- 背起來 ---------- */
var lv = 0, open = false;
function memo() {
  var l = Q[pos], ok = known.indexOf(pos) > -1; head('5 背起來', tagPos());
  var en = open ? sing(l) : lv === 0 ? esc(first(l.en)) : '？';
  m.innerHTML = card(l, en) + '<div class="bar"><button class="b' + (lv ? '' : ' on') + '" id="l0" aria-pressed="' + !lv + '">看第一個字母</button><button class="b' + (lv ? ' on' : '') + '" id="l1" aria-pressed="' + !!lv + '">只看中文和動作</button><button class="b y" id="op">' + (open ? '蓋起來' : '看答案') + '</button></div>' +
    '<div class="bar"><button class="b" id="pv">上一句</button><button class="b" id="hr">聽示範</button><button class="b ' + (ok ? 'g' : 'p') + '" id="ok">' + (ok ? '已背好' : '我背好了') + '</button><button class="b" id="nx">下一句</button></div>';
  $('#l0').onclick = function () { lv = 0; open = false; memo(); }; $('#l1').onclick = function () { lv = 1; open = false; memo(); };
  $('#op').onclick = function () { open = !open; memo(); }; $('#hr').onclick = function () { play(pos); };
  $('#pv').onclick = function () { open = false; go(-1, memo); }; $('#nx').onclick = function () { open = false; go(1, memo); };
  $('#ok').onclick = function () { if (ok) { known.splice(known.indexOf(pos), 1); store.set(KN, known); memo(); return; } known.push(pos); store.set(KN, known); did('背'); open = false; if (pos < P.lines.length - 1) { stop(); pos++; } memo(); };
  fitCard();
}

/* ---------- 計時、鈴聲 ---------- */
var AC = null, tick = null, lock = null;
function ac() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } catch (e) { } }
function bell(n) { if (!AC) return; for (var k = 0; k < n; k++) [1180, 2360, 3190].forEach(function (f, i) { var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + k * .55; o.frequency.value = f; g.gain.setValueAtTime([.3, .12, .05][i], t); g.gain.exponentialRampToValueAtTime(.0005, t + 1.4); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 1.5); }); }
function mmss(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
async function awake(on) { try { if (on) lock = await navigator.wakeLock.request('screen'); else if (lock) { lock.release(); lock = null; } } catch (e) { } }
/* 說故事：3 到 4 分鐘，不足或超過每半分鐘扣 1 分，未滿半分鐘以半分鐘計 */
function minus(s) { return s < 180 ? Math.ceil((180 - s) / 30) : s > 240 ? Math.ceil((s - 240) / 30) : 0; }
function stage() {
  head('6 上台練習', '3 到 4 分鐘');
  m.innerHTML = '<div class="stage"><p><b>和比賽一樣：</b>3 分鐘響一聲鈴，4 分鐘響兩聲鈴。<br>不拿道具，不說自己的名字和學校，只說號碼。</p><div class="row"><label for="no">我是幾號？</label><input id="no" type="number" min="1" max="99" value="' + (1 + Math.floor(Math.random() * 20)) + '"></div><button class="b g" id="st" style="font-size:1.5em">上台</button><p id="sm" role="status"></p></div>';
  $('#st').onclick = async function () {
    var no = parseInt($('#no').value, 10) || 1; this.disabled = true; au.pause(); ac(); var withRec = true;
    try { await startRec(null); } catch (e) { withRec = false; }
    if (view !== 'stage') { endRec(true); return; }
    live({ kind: '說故事', who: P.meta.names.s || '', name: no + ' 號', rec: withRec, marks: [[180, 1], [240, 2]], done: function (s) { var k = minus(s); return k ? (s < 180 ? '時間太短，' : '時間太長，') + '比賽會扣 ' + k + ' 分。' + (s < 180 ? '多停頓，把動作做完整。' : '停頓短一點，動作快一點。') : '時間剛剛好，不扣分！'; } });
  };
}
function live(o) {
  awake(true); m.innerHTML = '<div class="stage"><p>' + o.name + (o.rec ? '，錄音中' : '，沒有錄音（' + '麥克風沒有打開）') + '</p><div class="clock go" id="ck">0:00</div><button class="b p" id="fin">說完了</button></div>';
  var t0 = Date.now(), rung = 0;
  tick = setInterval(function () { var s = (Date.now() - t0) / 1000; $('#ck').textContent = mmss(s); while (rung < o.marks.length && s >= o.marks[rung][0]) { bell(o.marks[rung][1]); rung++; if (rung === o.marks.length) $('#ck').className = 'clock end'; } if (s > 600) $('#fin').click(); }, 200);
  $('#fin').onclick = function () { clearInterval(tick); awake(false); var s = Math.round((Date.now() - t0) / 1000); did('上台'); if (o.rec && MR) { recDone = function (b) { save({ kind: o.kind, who: o.who, secs: s, at: Date.now(), blob: b }).then(function () { result(o, s, b); }); }; endRec(); } else result(o, s, null); };
}
function result(o, s, b) {
  if (view !== 'stage' && view !== 'read') return;
  m.innerHTML = '<div class="stage"><p>這次的時間</p><div class="clock">' + mmss(s) + '</div><p><b>' + o.done(s) + '</b></p>' + (b ? '<audio controls src="' + URL.createObjectURL(b) + '"></audio>' : '') + '<div class="row"><button class="b y" id="ag">再練一次</button>' + (b ? '<a class="b g" href="#hand" id="hd">交給老師</a>' : '') + '</div></div>';
  if (b) $('#hd').onclick = function () { auto = true; };
  $('#ag').onclick = function () { view === 'read' ? read() : stage(); };
}

/* ---------- 朗讀抽題 ---------- */
function texts() { return window.STORIES ? Promise.resolve(window.STORIES) : new Promise(function (ok, no) { var s = document.createElement('script'); s.src = '../english-reading/data.js'; s.onload = function () { ok(window.STORIES); }; s.onerror = no; document.head.appendChild(s); }); }
function read() {
  head('朗讀：抽題上台', '3 分鐘');
  m.innerHTML = '<div class="stage"><p><b>和比賽一樣：</b>先抽題，準備 9 分鐘，再上台唸 3 分鐘。<br>3 分鐘鈴響就下台，沒有唸完不扣分。</p><button class="b g" id="dr" style="font-size:1.5em">抽題</button><p id="sm" role="status"></p></div>';
  $('#dr').onclick = async function () { ac(); this.disabled = true; try { var S = await texts(); if (view === 'read') prep(S[Math.floor(Math.random() * S.length)]); } catch (e) { $('#sm').textContent = '文章沒有載入，請檢查網路。'; this.disabled = false; } };
}
function article(s) { return '<div class="text" lang="en" tabindex="0"><h2>' + esc(s.title) + '</h2>' + s.paragraphs.map(function (p) { return '<p>' + p.sentences.map(function (x) { return esc(x.en); }).join(' ') + '</p>'; }).join('') + '</div>'; }
/* 筆電、平板橫放：字縮到剛好一頁（最小 15px），還是放不下才捲動 */
function fitText() { var t = $('.text'); if (!t || innerWidth < 900) return; var f = parseFloat(getComputedStyle(t).fontSize); while (f > 15 && (t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1)) { f -= .5; t.style.fontSize = f + 'px'; } }
function prep(s) {
  awake(true); m.innerHTML = '<div class="stage reading"><div class="row"><span>抽到第 ' + s.no + ' 篇，準備時間</span><span class="clock" id="ck">9:00</span><button class="b g" id="up">上台</button></div>' + article(s) + '</div>'; fitText();
  var end = Date.now() + 540000; clearInterval(tick);
  tick = setInterval(function () { var k = (end - Date.now()) / 1000; if (k <= 0) { clearInterval(tick); bell(1); $('#ck').textContent = '0:00'; return; } $('#ck').textContent = mmss(Math.ceil(k)); }, 250);
  $('#up').onclick = async function () {
    clearInterval(tick); ac(); this.disabled = true; var rec = true; try { await startRec(null); } catch (e) { rec = false; } if (view !== 'read') { endRec(true); return; }
    var o = { kind: '朗讀第' + s.no + '篇', who: P.meta.names.r || '', rec: rec, done: function (t) { return t >= 180 ? '3 分鐘到了，下台。' : '唸完了。不到 3 分鐘不扣分。'; } };
    m.innerHTML = '<div class="stage reading"><div class="row"><span>' + (rec ? '錄音中' : '沒有錄音') + '</span><span class="clock go" id="ck">0:00</span><button class="b p" id="fin">唸完了</button></div>' + article(s) + '</div>'; fitText();
    var t0 = Date.now(), over = false, fin = function () { if (over) return; over = true; clearInterval(tick); awake(false); var t = Math.min(180, Math.round((Date.now() - t0) / 1000)); did('上台'); if (rec && MR) { recDone = function (b) { save({ kind: o.kind, who: o.who, secs: t, at: Date.now(), blob: b }).then(function () { result(o, t, b); }); }; endRec(); } else result(o, t, null); };
    tick = setInterval(function () { var t = (Date.now() - t0) / 1000; $('#ck').textContent = mmss(t); if (t >= 180) { bell(2); fin(); } }, 200); $('#fin').onclick = fin;
  };
}

/* ---------- 錄音存在這台裝置（最近 5 次） ---------- */
function db() { return new Promise(function (ok, no) { var r = indexedDB.open('english-contest', 1); r.onupgradeneeded = function () { r.result.createObjectStore('r', { keyPath: 'at' }); }; r.onsuccess = function () { ok(r.result); }; r.onerror = no; }); }
async function save(x) { try { var d = await db(), buf = await x.blob.arrayBuffer(), o = { at: x.at, kind: x.kind, who: x.who || '', sent: x.sent || 0, secs: x.secs, type: x.blob.type, buf: buf }; await new Promise(function (ok, no) { var t = d.transaction('r', 'readwrite'), s = t.objectStore('r'); s.put(o); var q = s.getAllKeys(); q.onsuccess = function () { q.result.slice(0, -5).forEach(function (k) { s.delete(k); }); }; t.oncomplete = ok; t.onerror = no; }); } catch (e) { } }
async function all() { try { var d = await db(); return await new Promise(function (ok, no) { var q = d.transaction('r').objectStore('r').getAll(); q.onsuccess = function () { ok(q.result.reverse()); }; q.onerror = no; }); } catch (e) { return []; } }
/* 交錄音：有老師的後端（apps-script/Voice.gs）就直接送到老師的雲端硬碟，老師的 LINE 會收到通知；後端還沒開、或沒有網路，就用平板的分享功能選 LINE。 */
var API = 'https://script.google.com/macros/s/AKfycbzxutLQa4JpiNw10oh7Sat0HP5qqhoW5tpPjxgE23jiIXyzK62frHDVSLzygfRgkVd7/exec', auto = false, hiP = null;
function call(fn, a) { var c = new AbortController(), t = setTimeout(function () { c.abort(); }, fn === 'ec.send' ? 90000 : 12000); return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: [a] }), signal: c.signal }).then(function (r) { return r.json(); }).finally(function () { clearTimeout(t); }); }
function hello() { return hiP || (hiP = !P.meta.key ? Promise.resolve(false) : call('ec.hello', { key: P.meta.key }).then(function (r) { return !!(r && r.ok); }, function () { hiP = null; return false; })); }
function toB64(buf) { return new Promise(function (ok, no) { var f = new FileReader(); f.onload = function () { ok(String(f.result).split(',')[1]); }; f.onerror = no; f.readAsDataURL(new Blob([buf])); }); }
async function mark(r) { r.sent = Date.now(); try { var d = await db(); await new Promise(function (ok, no) { var t = d.transaction('r', 'readwrite'); t.objectStore('r').put(r); t.oncomplete = ok; t.onerror = no; }); } catch (e) { } }
async function hand() {
  var go1 = auto; auto = false; head('把錄音交給老師'); m.innerHTML = '<div class="box" style="flex:1;overflow:auto"><p id="hm" role="status">請等一下。</p><div id="ls"></div></div>';
  var L = await all(); if (view !== 'hand') return;
  if (!L.length) { $('#hm').hidden = true; $('#ls').innerHTML = '<p><b>還沒有錄音。先去「上台練習」錄一次，再按「把錄音交給老師」。</b></p><a class="b p" href="#stage">說故事上台練習</a> <a class="b p" href="#read">朗讀抽題上台</a>'; return; }
  var api = await hello(); if (view !== 'hand') return;
  $('#hm').textContent = api ? '按「傳給老師」，老師的 LINE 就會收到。' : '按「傳給老師」，選 LINE，再選老師。錄音只存在這台裝置，你按了才會傳出去。';
  L.forEach(function (r, i) {
    var b = new Blob([r.buf], { type: r.type }), u = URL.createObjectURL(b), d = new Date(r.at), ext = /webm/.test(r.type) ? 'webm' : 'm4a', day = (d.getMonth() + 1) + '月' + d.getDate() + '日';
    var e = document.createElement('div'); e.className = 'rec'; e.innerHTML = '<b>' + (r.who ? esc(r.who) + '　' : '') + r.kind + '　' + mmss(r.secs) + '　' + day + '</b><audio controls preload="metadata" src="' + u + '"></audio><button class="b g">' + (r.sent ? '已經交了，再傳一次' : '傳給老師') + '</button>';
    var bt = e.querySelector('button');
    async function share() {
      var f = new File([b], 'english_' + today() + '_' + r.secs + 's.' + ext, { type: r.type.split(';')[0] }), txt = '英語比賽練習：' + (r.who ? r.who + ' ' : '') + r.kind + '，' + mmss(r.secs) + '，' + day;
      if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text: txt }); mark(r); bt.textContent = '已經交了，再傳一次'; } catch (x) { } }
      else { var a = document.createElement('a'); a.href = u; a.download = f.name; a.click(); bt.textContent = '已下載，請用 LINE 傳'; }
    }
    async function send() {
      bt.disabled = true; bt.textContent = '傳送中，請等一下'; $('#hm').textContent = '正在傳給老師，先不要離開這一頁。';
      try { var q = await call('ec.send', { key: P.meta.key, who: r.who || '', kind: r.kind, secs: r.secs, at: r.at, type: r.type.split(';')[0], data: await toB64(r.buf) }); if (!q || !q.ok) throw new Error(q && q.error || '');
        await mark(r); if (view !== 'hand') return; bt.textContent = '已經交了，再傳一次'; $('#hm').textContent = q.line ? '老師的 LINE 收到了！' : '已經交給老師了！'; e.classList.add('okk');
      } catch (x) { if (view !== 'hand') return; bt.textContent = '再傳一次'; $('#hm').textContent = '沒有傳成功' + (x.message && /[\u4e00-\u9fff]/.test(x.message) ? '：' + x.message : '，請檢查網路。') + '錄音還在這台裝置，再按一次就好。'; }
      bt.disabled = false;
    }
    bt.onclick = function () { api ? send() : share(); };
    $('#ls').appendChild(e); if (api && go1 && i === 0 && !r.sent) send();
  });
}

/* ---------- 老師專用：寫一句話、選句子，產生連結傳給學生 ---------- */
function b64(s) { return btoa(String.fromCharCode.apply(null, new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unb64(s) { return new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), function (c) { return c.charCodeAt(0); })); }
function teacher() {
  head('老師專用'); var N = P.meta.names, grp = function (t, L, n) { return '<optgroup label="' + esc(t) + '">' + L.map(function (l, i) { return '<option value="' + (n ? n + '-' : '') + i + '">' + (i + 1) + '. ' + esc(l.en.slice(0, 46)) + '</option>'; }).join('') + '</optgroup>'; };
  var opt = '<option value="">不指定</option>' + grp((N.s || '') + ' 說故事', P.lines, 0) + (window.READ || []).map(function (r) { return grp((N.r || '') + ' 朗讀第 ' + r.no + ' 篇', r.lines, r.no); }).join('');
  m.innerHTML = '<div class="two"><section class="box"><h2>寫給學生的話</h2><textarea id="tx" maxlength="80" aria-label="寫給學生的話" placeholder="例如：撞到樹那一句很好笑！蟾蜍的聲音再低一點。"></textarea></section><section class="box"><h2>請他再練這幾句</h2>' + [0, 1, 2].map(function (i) { return '<select aria-label="要再練的句子 ' + (i + 1) + '">' + opt + '</select>'; }).join('') + '<button class="b g" id="mk">產生連結，傳給學生</button><p id="tm" role="status">學生點開連結，首頁就會出現您的話和要練的句子。</p></section></div>';
  $('#mk').onclick = async function () {
    var l = []; m.querySelectorAll('select').forEach(function (s) { var v = /-/.test(s.value) ? s.value : +s.value; if (s.value !== '' && l.indexOf(v) < 0) l.push(v); });
    var t = $('#tx').value.trim(); if (!t && !l.length) { $('#tm').textContent = '請先寫一句話，或選一個句子。'; return; }
    var u = URL_FULL + '#m=' + b64(JSON.stringify({ t: t, l: l }));
    if (navigator.share) { try { await navigator.share({ text: '老師的話和今天要練的句子：', url: u }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(u); $('#tm').textContent = '連結已複製，請貼到 LINE 傳給學生。'; } catch (e) { $('#tm').innerHTML = '<input readonly style="width:100%" value="' + u + '">'; $('#tm input').select(); }
  };
}

/* ---------- 練習單 ---------- */
var sheet = 's';
function print() {
  var N = P.meta.names, rd = sheet === 'r'; head('列印練習單'); var pw = store.get('pw', ''), q = qrcode(0, 'M'); q.addData(URL_FULL + '#k=' + encodeURIComponent(pw)); q.make(); var n = q.getModuleCount(), pth = '';
  for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) pth += 'M' + c + ' ' + r + 'h1v1h-1z';
  var d = new Date(), wk = '日一二三四五六';
  m.innerHTML = '<div class="bar"><button class="b' + (rd ? '' : ' on') + '" id="s1" aria-pressed="' + !rd + '">' + esc(N.s || '') + ' 說故事</button><button class="b' + (rd ? ' on' : '') + '" id="s2" aria-pressed="' + rd + '">' + esc(N.r || '') + ' 朗讀</button><button class="b p" id="pr">列印，或存成 PDF</button></div><div class="pv" tabindex="0" aria-label="練習單預覽"><div id="sheet"><div class="h"><img src="../lunch-box-lab/crest.webp" alt=""><h1>英語比賽回家練習單<small>' + (rd ? '朗讀：三篇文章' : '說故事：Down the Hill') + '</small></h1></div>' +
    '<div class="n"><span>姓名：<b>' + esc((rd ? N.r : N.s) || '') + '</b></span><span>座號：</span><span>日期：' + (d.getFullYear() - 1911) + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日（' + wk[d.getDay()] + '）</span></div>' +
    '<div class="q"><svg viewBox="-2 -2 ' + (n + 4) + ' ' + (n + 4) + '" shape-rendering="crispEdges" role="img" aria-label="QR Code"><rect x="-2" y="-2" width="100%" height="100%" fill="#fff"/><path d="' + pth + '"/></svg><div><p>用手機或平板的相機掃描就能打開。</p><p>也可以打網址：</p><p class="u">' + URL_SHORT + '</p><p style="margin-top:4mm">密碼</p><p class="k">' + esc(pw) + '</p></div></div>' +
    '<h2>每天練 15 分鐘</h2><ol>' + (rd ? '<li>聽示範：每天一篇，看動畫，聽哪裡大聲、哪裡停。</li><li>學表情、跟著說：手上拿一張紙，看著鏡頭裡的自己練。</li><li>抽題上台：準備 9 分鐘，再站好，看著文章唸 3 分鐘。</li><li>聽自己的錄音，找一個明天要唸得更好的地方。</li>' : '<li>聽示範：看動畫，聽每個角色的聲音。</li><li>學動作、玩聲音遊戲：看著鏡頭裡的自己，跟著做。</li><li>跟著說、背起來：背好一句，網站上的雪橇就往前滑一格。</li><li>上台練習：站好，從頭說一次，要說 3 到 4 分鐘。</li>') + '<li>按綠色按鈕「把錄音交給老師」。</li></ol>' +
    '<h2>這個星期的紀錄（做到了就打勾）</h2><table><tr><th></th>' + '一二三四五六日'.split('').map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr>' + (rd ? ['聽示範', '學表情', '跟著說', '抽題上台'] : ['聽示範', '學動作', '跟著說', '上台練習']).map(function (x) { return '<tr><th>' + x + '</th>' + '<td></td>'.repeat(7) + '</tr>'; }).join('') + '</table>' +
    '<h2>給家長</h2><ul><li>請用 Safari 或 Chrome 打開，LINE 裡面的瀏覽器不能錄音。</li><li>第一次使用，畫面會問能不能用麥克風和鏡頭，請按「允許」。</li><li>錄音只存在您的裝置，孩子按了「把錄音交給老師」才會傳出去。鏡頭只是鏡子，不會錄影。</li></ul></div></div>';
  var z = function () { var p = $('.pv'); if (p) p.style.setProperty('--z', Math.max(.42, Math.min(1, (p.clientWidth - 24) / 718, Math.max(.42, (p.clientHeight - 24) / 1028))).toFixed(3)); }; z(); $('#pr').onclick = function () { window.print(); }; $('#s1').onclick = function () { sheet = 's'; print(); }; $('#s2').onclick = function () { sheet = 'r'; print(); };
}

/* ---------- 講稿放大到 A3：英文、中文、聲音、動作，每一張都重複表頭 ---------- */
var a3k = 0;
function a3() {
  var rd = a3k ? window.READ[a3k - 1] : null, L = rd ? rd.lines : P.lines, sel = function (n) { return '<option value="' + n + '"' + (n === a3k ? ' selected' : '') + '>' + (n ? '朗讀第 ' + n + ' 篇' : '說故事') + '</option>'; };
  head('列印講稿 A3');
  m.innerHTML = '<div class="bar a3b"><select id="ak" aria-label="選講稿">' + [0].concat(window.READ ? [1, 2, 3] : []).map(sel).join('') + '</select><button class="b p" id="pr">列印 A3</button><p id="a3n"></p></div><div class="pv a3v" tabindex="0" aria-label="講稿預覽"></div>';
  $('#ak').onchange = function () { a3k = +this.value; a3(); };
  var pv = $('.a3v'), N = rd ? P.meta.names.r : P.meta.names.s, max = rd ? 3 : 4, best, fs, mm = document.createElement('div');
  var ttl = '<div class="ah"><b>' + (N ? esc(N) + '　' : '') + (rd ? '朗讀第 ' + rd.no + ' 篇：' + esc(rd.title) : '說故事：Down the Hill') + '</b><span>第 000 張，共 0 張</span></div>', thd = '<colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"></colgroup><thead><tr><th>英文</th><th>中文</th><th>聲音</th><th>' + (rd ? '眼睛和表情' : '動作') + '</th></tr></thead>';
  var row = L.map(function (l, i) { return '<tr><td class="ae"><i>' + (i + 1) + '</i>' + esc(l.en.replace(/(^|\s)"/g, '$1\u201c').replace(/"/g, '\u201d').replace(/'/g, '\u2019')) + '</td><td>' + esc(l.zh.replace('（）', ' ___ ')) + '</td><td>' + esc(l.v) + '</td><td>' + esc(l.a) + '</td></tr>'; });
  mm.className = 'a3m'; document.body.appendChild(mm);
  mm.innerHTML = '<div class="a3p' + (rd ? ' rd' : '') + '">' + ttl + '<table>' + thd + '<tbody>' + row.join('') + '</tbody></table></div>';
  var pg = mm.firstChild, H = pg.clientHeight, slack = H * .012, fill = [], room;      // 印表機的字型排法差一點點也放得下
  for (fs = 30; fs >= 12; fs -= .5) {                                 // 4 張放得下的最大字
    pg.style.setProperty('--fs', fs + 'pt'); var top = pg.querySelector('tbody').getBoundingClientRect().top - pg.getBoundingClientRect().top, y = 0, ps = [[]]; room = H - top - slack; fill = [];
    pg.querySelectorAll('tbody tr').forEach(function (r, i) { var h = r.getBoundingClientRect().height; if (y + h > room) { ps.push([]); y = 0; } y += h; ps[ps.length - 1].push(i); fill[ps.length - 1] = y; });
    best = ps; if (ps.length <= max) break;
  }
  mm.remove(); var n = best.length;                                 // 每張剩下的空白平均分到每一列
  var pad = best.map(function (q, k) { return Math.min(14, Math.max(0, (room - fill[k]) / q.length / 2 - .5)).toFixed(1); });
  pv.innerHTML = best.map(function (q, k) { return '<div class="a3w"><div class="a3p' + (rd ? ' rd' : '') + '" style="--fs:' + fs + 'pt;--pad:' + pad[k] + 'px">' + ttl.replace(/第 000 張.*?張/, '第 ' + (k + 1) + ' 張，共 ' + n + ' 張') + '<table>' + thd + '<tbody>' + q.map(function (i) { return row[i]; }).join('') + '</tbody></table></div></div>'; }).join('');
  $('#a3n').textContent = '共 ' + n + ' 張。列印時，紙張大小請選 A3。';
  var W = pv.clientWidth - 24, V = pv.clientHeight - 24, p0 = pv.querySelector('.a3p'), z = 0, w = p0.offsetWidth, h = p0.offsetHeight;
  for (var c = 1; c <= n; c++) z = Math.max(z, Math.min((W - 12 * (c - 1)) / c / w, (V - 12 * (Math.ceil(n / c) - 1)) / Math.ceil(n / c) / h));
  pv.style.setProperty('--z', z.toFixed(4)); pv.style.setProperty('--w', Math.floor(w * z) + 'px'); pv.style.setProperty('--h', Math.floor(h * z) + 'px');
  $('#pr').onclick = function () { if (window.top !== window && navigator.maxTouchPoints > 1 && /iPad|iPhone|Mac/.test(navigator.userAgent)) window.open(location.pathname + '#a3' + (a3k ? '-' + a3k : ''), '_blank'); else window.print(); };   // 平板在主頁裡面打開時，另開一頁才印得到
}

/* ---------- 換頁 ---------- */
function quote(i) { return P.lines[i].en.replace(/^"|[.!]?".*$/g, ''); }
var V = { home: home, listen: listen, mirror: mirror, voice: function () { head('聲音遊戲'); Voice.open(m, { bad: NOMIC, line: P.lines[29], loud: quote(30), soft: quote(40).replace(/^.*but b/, 'B'), bell: function () { ac(); }, did: function () { did('聲音'); } }); }, say: sayv, memo: memo, stage: stage, read: read, hand: hand, teacher: teacher, print: print, a3: a3 };
function route() {
  var h = location.hash.slice(1), k;
  if ((k = /^m=(.+)/.exec(h))) { try { var x = JSON.parse(unb64(k[1])); store.set(MS, { t: String(x.t || '').slice(0, 80), l: (Array.isArray(x.l) ? x.l : []).filter(function (v) { return Number.isInteger(v) || /^[1-3]-\d{1,2}$/.test(v); }).slice(0, 3) }); } catch (e) { } history.replaceState(null, '', '#home'); h = 'home'; }
  if (!P) { var pw = store.get('pw', null); if (view !== 'gate') gate(); if (pw) tryPw(pw); else getPack().catch(function () { }); return; }
  stop(); endRec(true); clearInterval(tick); awake(false); camOff(); Voice.close(); cmp = null; var rd = /^r(listen|mirror|say)$/.exec(h), full = h;
  if ((k = /^a3-([1-3])$/.exec(h))) { a3k = +k[1]; h = 'a3'; }
  if (rd) h = rd[1]; view = V[h] ? h : 'home'; document.getElementById('pgs').textContent = view === 'a3' ? '@page{size:A3 portrait;margin:10mm}' : '';
  var open = function () { deck(rd ? rk : 0); V[view](); };
  if (!rd && view !== 'a3' && view !== 'teacher' || window.READ && window.drawScene) { open(); return; }
  view = 'wait'; head('請等一下'); m.innerHTML = '<div class="stage"><p id="wt" role="status">文章和動畫載入中。</p></div>';
  data().then(function () { return true; }, function () { return false; }).then(function (ok) {
    if (view !== 'wait' || location.hash.slice(1) !== full) return;
    if (!ok && rd) { $('#wt').textContent = '沒有載入，請檢查網路。'; m.firstChild.insertAdjacentHTML('beforeend', '<button class="b y" id="rt">再試一次</button>'); $('#rt').onclick = route; return; }
    view = h; open();
  });
}
window.addEventListener('hashchange', route);
var k = /^#k=(.+)/.exec(location.hash);
if (k) { store.set('pw', decodeURIComponent(k[1])); history.replaceState(null, '', location.pathname); }
route();
})();
