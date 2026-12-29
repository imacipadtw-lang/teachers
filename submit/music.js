/* 繳交主頁用的複本：來源是 ../lunch-box-lab/bgm.js，只改三處——記在自己的 submitHome.music（和上課網頁的開關分開）、
   打開網頁時先試著播（瀏覽器不准就等第一次點畫面）、按鈕由主頁自己畫（不自動放 🎵 按鈕）。兩邊各自維護。 */
/* 背景輕音樂（115.12.26 管理者：「每一個背景都要有輕音樂，每一頁面都有適合的輕音樂」）

   <script src="bgm.js" data-theme="kids"></script>
   data-theme   這一頁的曲子：home（節慶夜晚）kids（明亮）party（溫暖）spin（俏皮）speed（輕快）record（很安靜）song（夢幻）book（故事書）calm（平靜）
                "lbl" = Lunch Box Lab：跟著現在是哪一站換曲子；老師的工具、說明這些頁面沒有音樂
   data-while   CSS 選擇器：畫面符合時才有音樂（繪本只有封面有，翻開以後是每一頁自己的情境聲；聽歌頁影片開始就停）
   data-mic     "stop" = 這一頁用過麥克風以後就不再放音樂（錄音站：錄音要安靜，AI 才聽得準）

   音樂是這支程式用 Web Audio 現場合成的（音樂盒、卡林巴的音色），沒有音檔、不用網路、沒有版權問題；每一首照固定的和弦和節奏走，旋律每次略有不同。
   - 第一次點畫面才會開始（瀏覽器的規定）。
   - 有人在說話、播示範語音、播影片、開麥克風時自動變小聲或停，結束後再回來。
   - 🎵 按鈕：開／關，記在這台裝置（localStorage dp.bgm），關了每一頁都不放。
   - 分頁切到背景就停。列印不印按鈕。
   window.BGM = { on(), set(bool), theme(name), hold(name, level|null), pulse(level, ms) } */
(function () {
  'use strict';
  if (window.BGM) return;
  var cs = document.currentScript || {}, ds = cs.dataset || {};
  var THEME = ds.theme || 'kids', WHILE = ds.while || '', MICSTOP = ds.mic === 'stop', KEY = 'submitHome.music';
  var isOn = function () { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } };

  /* 曲子：bpm、主音（MIDI）、和弦進行（每小節一個，[根音半音, 大/小]）、音色、旋律多密、要不要輕輕的拍子、整體音量 */
  var T = {
    home:   { bpm: 92,  root: 62, prog: [[0, 1], [7, 1], [9, 0], [5, 1]], lead: 'box', dens: .62, tick: 0,  vol: 1 },
    kids:   { bpm: 100, root: 60, prog: [[0, 1], [5, 1], [0, 1], [7, 1]], lead: 'kal', dens: .70, tick: 0,  vol: 1 },
    party:  { bpm: 88,  root: 65, prog: [[0, 1], [9, 0], [5, 1], [7, 1]], lead: 'box', dens: .58, tick: 0,  vol: 1 },
    spin:   { bpm: 112, root: 67, prog: [[0, 1], [5, 1], [7, 1], [0, 1]], lead: 'mar', dens: .72, tick: .5, vol: 1 },
    speed:  { bpm: 124, root: 57, prog: [[0, 1], [7, 1], [9, 0], [5, 1]], lead: 'mar', dens: .78, tick: 1,  vol: .95 },
    record: { bpm: 66,  root: 63, prog: [[0, 1], [5, 1]],                 lead: 'box', dens: .30, tick: 0,  vol: .55 },
    song:   { bpm: 80,  root: 58, prog: [[0, 1], [4, 0], [5, 1], [7, 1]], lead: 'box', dens: .50, tick: 0,  vol: .9 },
    book:   { bpm: 84,  root: 60, prog: [[0, 1], [9, 0], [2, 0], [7, 1]], lead: 'box', dens: .55, tick: 0,  vol: .9 },
    calm:   { bpm: 72,  root: 64, prog: [[0, 1], [5, 1], [9, 0], [7, 1]], lead: 'kal', dens: .36, tick: 0,  vol: .8 }
  };
  var LBL = { home: 'home', spin: 'spin', party: 'party', speed: 'speed', pack: 'spin', 'catch': 'spin', build: 'party', impostor: 'spin', check: 'party', self: 'calm', card: 'calm' };
  function lblTheme() { var h = (location.hash || '#home').slice(1).split(/[?&=]/)[0] || 'home'; return LBL[h] || ''; }
  var PENTA = [0, 2, 4, 7, 9], GAIN = 1.2;   /* 整體音量：算出來大約比說話聲小 10 分貝（平均 −30 dBFS、最大 0.2） */

  var AC = null, bus = null, master = null, cur = null, curName = '', timer = 0, nextT = 0, bar = 0, motif = null, motifB = null, lastIdx = 7, holds = {}, started = false, seed = 1;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  var hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  function level() { var l = 1; for (var k in holds) if (holds[k] != null) l = Math.min(l, holds[k]); return l; }
  function apply(fast) { if (!master) return; var want = (isOn() && cur && !document.hidden) ? GAIN * cur.vol * level() : 0; try { master.gain.cancelScheduledValues(AC.currentTime); master.gain.setTargetAtTime(want, AC.currentTime, fast ? 0.05 : 0.22); } catch (e) { } }

  function build() {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    bus = AC.createGain(); bus.gain.value = 1;
    var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
    master = AC.createGain(); master.gain.value = 0;
    var dl = AC.createDelay(1), fb = AC.createGain(), wet = AC.createGain(), dlp = AC.createBiquadFilter();
    dl.delayTime.value = 0.31; fb.gain.value = 0.26; wet.gain.value = 0.2; dlp.type = 'lowpass'; dlp.frequency.value = 2400;
    bus.connect(lp); lp.connect(master); bus.connect(dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(wet); wet.connect(master);
    master.connect(AC.destination);
  }
  /* 一個音：音樂盒／卡林巴／木琴，都是正弦波加一點泛音，很快出聲、慢慢消失 */
  function note(kind, f, t, v) {
    var g = AC.createGain(), o = AC.createOscillator(), o2 = AC.createOscillator(), g2 = AC.createGain();
    var dec = kind === 'box' ? 1.5 : kind === 'kal' ? 0.95 : 0.5;
    o.type = 'sine'; o.frequency.value = f; o2.type = 'sine';
    o2.frequency.value = f * (kind === 'box' ? 2 : kind === 'kal' ? 4 : 3); g2.gain.value = kind === 'box' ? 0.22 : kind === 'kal' ? 0.12 : 0.16;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    g2.gain.setValueAtTime(g2.gain.value, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + dec * 0.35);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(bus); o.start(t); o2.start(t); o.stop(t + dec + 0.05); o2.stop(t + dec + 0.05);
  }
  /* 墊在下面的長音（很小聲）和低音 */
  function pad(f, t, len, v) { var o = AC.createOscillator(), g = AC.createGain(), lp = AC.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 900; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + len * 0.35); g.gain.linearRampToValueAtTime(v * 0.8, t + len * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.5); o.connect(lp); lp.connect(g); g.connect(bus); o.start(t); o.stop(t + len + 0.6); }
  function bass(f, t, len, v) { var o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + 0.05); }
  var nzB = null;
  function tick(t, v) { if (!nzB) { nzB = AC.createBuffer(1, AC.sampleRate * 0.05, AC.sampleRate); var x = nzB.getChannelData(0); for (var i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length); } var s = AC.createBufferSource(), g = AC.createGain(), hp = AC.createBiquadFilter(); s.buffer = nzB; hp.type = 'highpass'; hp.frequency.value = 5200; g.gain.value = v; s.connect(hp); hp.connect(g); g.connect(bus); s.start(t); }

  /* 兩小節的小樂句（哪幾拍出聲、往上還是往下走），重複 A A B A，聽起來像一首曲子而不是亂彈 */
  function makeMotif(d) { var m = []; for (var i = 0; i < 16; i++) { var strong = i % 4 === 0, mid = i % 2 === 0; if (i === 0 || rnd() < (strong ? 1 : mid ? d : d * 0.42)) m.push({ s: i, d: Math.round((rnd() * 2 - 1) * 2.2), long: rnd() < 0.3 }); } return m; }
  function chordIdx(ch) { /* 這個和弦的三個音，落在五聲音階的哪幾格（旋律強拍往這裡靠） */ var out = [], tones = [ch[0] % 12, (ch[0] + (ch[1] ? 4 : 3)) % 12, (ch[0] + 7) % 12]; for (var o = 0; o < 4; o++) PENTA.forEach(function (p, i) { if (tones.indexOf(p) >= 0) out.push(o * 5 + i); }); return out; }
  function scheduleBar(t0) {
    var th = cur, spb = 60 / th.bpm, s16 = spb / 4, ch = th.prog[bar % th.prog.length], rootM = th.root + ch[0] - 12;
    /* 長音：根音、三度、五度 */
    [0, ch[1] ? 4 : 3, 7].forEach(function (iv, i) { pad(hz(rootM + 12 + iv), t0, spb * 4, 0.016); });
    bass(hz(rootM), t0, spb * 1.8, 0.07); if (th.tick) bass(hz(rootM + 7), t0 + spb * 2, spb * 1.2, 0.04);
    if (th.tick) for (var b = 0; b < 4; b++) { tick(t0 + (b + 0.5) * spb, 0.018 * th.tick); }
    /* 旋律 */
    var phrase = Math.floor(bar / 2) % 4, mo = phrase === 2 ? motifB : motif, half = bar % 2, tones = chordIdx(ch);
    mo.forEach(function (n) {
      if ((n.s >> 3) !== half) return; var st = n.s & 7, strong = st % 4 === 0;
      var idx = lastIdx + n.d; if (strong) { var best = idx, bd = 99; tones.forEach(function (c) { var dd = Math.abs(c - idx); if (dd < bd) { bd = dd; best = c; } }); idx = best; }
      idx = Math.max(5, Math.min(13, idx)); lastIdx = idx;
      var midi = th.root + 12 * Math.floor(idx / 5) + PENTA[idx % 5] - 12;
      note(th.lead, hz(midi), t0 + st * s16 * 2 + (st % 2 ? s16 * 0.08 : 0), (strong ? 0.085 : 0.06) * (0.85 + rnd() * 0.3));
    });
    bar++; if (bar % 8 === 0) { motifB = makeMotif(th.dens); if (rnd() < 0.5) lastIdx = 7 + Math.round(rnd() * 3); }
  }
  function pump() { if (!AC || !cur || AC.state !== 'running' || document.hidden || !isOn()) return; var spb = 60 / cur.bpm; if (nextT < AC.currentTime + 0.05) nextT = AC.currentTime + 0.12; while (nextT < AC.currentTime + 0.9) { scheduleBar(nextT); nextT += spb * 4; } }
  function setTheme(name) {
    if (name === curName) return; curName = name; var th = T[name] || null;
    if (!AC) { cur = th; return; }
    /* 換曲子：先收小聲，等前一首排好的音放完，再開始新的 */
    try { master.gain.cancelScheduledValues(AC.currentTime); master.gain.setTargetAtTime(0, AC.currentTime, 0.12); } catch (e) { }
    cur = null; clearTimeout(setTheme.t); setTheme.t = setTimeout(function () { cur = th; if (!th) return; seed = (name.charCodeAt(0) * 131 + name.length * 977 + (Date.now() & 0xffff)) >>> 0; motif = makeMotif(th.dens); motifB = makeMotif(th.dens); bar = 0; lastIdx = 7; nextT = 0; apply(); pump(); }, 950);
  }
  function start() {
    if (started || !isOn()) return; if (!(window.AudioContext || window.webkitAudioContext)) return;
    try { build(); } catch (e) { return; } started = true;
    var name = curName; curName = ''; cur = null; setTheme(name || pickTheme());
    timer = setInterval(function () { whileCheck(); scan(); pump(); }, 200);
  }
  function resume() { if (!started) { start(); return; } if (AC && AC.state !== 'running') { try { AC.resume(); } catch (e) { } } }
  function pickTheme() { return THEME === 'lbl' ? lblTheme() : THEME; }

  /* ---------- 自動變小聲 ---------- */
  function hold(name, lv) { if (lv == null) { if (!(name in holds)) return; delete holds[name]; } else { if (holds[name] === lv) return; holds[name] = lv; } apply(lv != null && lv < 0.3); }
  var pulseT = 0; function pulse(lv, ms) { hold('pulse', lv); clearTimeout(pulseT); pulseT = setTimeout(function () { hold('pulse', null); }, ms || 1500); }
  /* 這一頁的 <audio>、<video>：在播就變小聲（影片在播就全停） */
  var media = [];
  function watch(el) { if (!el || el.__bgm) return; el.__bgm = 1; media.push(el); ['playing', 'play', 'pause', 'ended', 'emptied', 'error', 'volumechange'].forEach(function (ev) { el.addEventListener(ev, mediaCheck); }); }
  function mediaCheck() { var lv = 1; media.forEach(function (el) { if (!el.paused && !el.ended && !el.muted && el.volume > 0.01 && el.readyState > 0) lv = Math.min(lv, el.tagName === 'VIDEO' ? 0 : 0.14); }); if (lv < 1) { clearTimeout(mediaCheck.t); mediaCheck.t = 0; hold('media', lv); } else if (holds.media != null && !mediaCheck.t) { mediaCheck.t = setTimeout(function () { mediaCheck.t = 0; hold('media', null); }, 700); } }
  function scan() { try { var l = document.querySelectorAll('audio,video'); for (var i = 0; i < l.length; i++) watch(l[i]); if (window.speechSynthesis) hold('tts', speechSynthesis.speaking ? 0.14 : null); } catch (e) { } mediaCheck(); }
  try { var mp = HTMLMediaElement.prototype, op = mp.play; mp.play = function () { watch(this); var r = op.apply(this, arguments); setTimeout(mediaCheck, 60); return r; }; } catch (e) { }
  /* 麥克風開著：全停 */
  try {
    var md = navigator.mediaDevices; if (md && md.getUserMedia) { var og = md.getUserMedia.bind(md); md.getUserMedia = function (c) { var p = og(c); if (c && c.audio) { hold('mic', 0); p.then(function (s) { var tr = s.getAudioTracks(), left = tr.length; if (!left) { hold('mic', null); return; } var done = function () { if (--left <= 0) setTimeout(function () { hold('mic', MICSTOP ? 0 : null); }, 900); };
      tr.forEach(function (t) { var fired = false, one = function () { if (!fired) { fired = true; done(); } }, os = t.stop.bind(t); t.stop = function () { os(); one(); }; t.addEventListener('ended', one); }); }, function () { hold('mic', null); }); } return p; }; }
  } catch (e) { }
  function whileCheck() { if (!WHILE) return; var ok = false; try { ok = !!document.querySelector(WHILE); } catch (e) { ok = true; } hold('while', ok ? null : 0); }

  /* ---------- 🎵 按鈕 ---------- */
  var btn = null;
  function paintBtn() { if (!btn) return; var o = isOn(); btn.setAttribute('aria-pressed', String(o)); btn.setAttribute('aria-label', o ? '背景音樂：開（按一下關掉）' : '背景音樂：關（按一下打開）'); btn.title = o ? '背景音樂：開' : '背景音樂：關'; btn.classList.toggle('off', !o); btn.textContent = o ? '🎵' : '🔇'; }
  function mountBtn() {
    if (btn) return; btn = document.querySelector('[data-bgm-btn]');
    if (!btn) { btn = document.createElement('button'); btn.type = 'button'; btn.id = 'bgm-b';
      if (window.TCMark && TCMark.row) { btn.className = 'tcbtn'; btn.style.cssText = 'padding:0;width:clamp(26px,4.6vmin,34px);font-size:clamp(13px,2.2vmin,17px)'; TCMark.row.appendChild(btn); if (TCMark.measure) setTimeout(TCMark.measure, 0); }
      else { btn.style.cssText = 'position:fixed;left:calc(8px + env(safe-area-inset-left,0px));bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:44;width:40px;height:40px;border-radius:50%;border:3px solid #24190A;background:#fff;box-shadow:0 3px 0 #24190A;font-size:18px;line-height:1;cursor:pointer;padding:0'; document.body.appendChild(btn); } }
    var st = document.createElement('style'); st.textContent = '#bgm-b.off,[data-bgm-btn].off{filter:grayscale(1);opacity:.75}@media print{#bgm-b{display:none!important}}'; document.head.appendChild(st);
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(!isOn()); }); paintBtn();
  }
  function set(v) { try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (e) { } paintBtn(); if (v) { resume(); if (AC && AC.state !== 'running') try { AC.resume(); } catch (e) { } } apply(true); }

  /* ---------- 開始 ---------- */
  curName = pickTheme();
  var kick = function () { resume(); };
  ['pointerdown', 'touchend', 'keydown', 'click'].forEach(function (ev) { window.addEventListener(ev, kick, { capture: true, passive: true }); });
  document.addEventListener('visibilitychange', function () { apply(true); if (!document.hidden) { nextT = 0; resume(); } });
  window.addEventListener('pagehide', function () { try { if (master) master.gain.value = 0; } catch (e) { } });
  window.addEventListener('storage', function (e) { if (e.key === KEY) { paintBtn(); apply(true); } });
  if (THEME === 'lbl') window.addEventListener('hashchange', function () { setTheme(lblTheme()); });
  setTimeout(start, 400);
  window.BGM = { on: isOn, set: set, theme: setTheme, hold: hold, pulse: pulse, themes: T, _state: function () { return { started: started, ac: AC ? AC.state : '', theme: curName, playing: !!cur, level: level(), holds: Object.keys(holds).join(','), bar: bar }; },
    /* 測試用：把某一首算成一段聲音，量大小（不出聲） */
    _render: function (name, sec) { var Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, sv = { AC: AC, bus: bus, master: master, cur: cur, bar: bar, nextT: nextT, motif: motif, motifB: motifB, lastIdx: lastIdx, nz: nzB }; var oc = new Off(1, 44100 * sec, 44100);
      AC = oc; nzB = null; bus = oc.createGain(); master = oc.createGain(); master.gain.value = GAIN * T[name].vol; var lp = oc.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; var dl = oc.createDelay(1), fb = oc.createGain(), wet = oc.createGain(), dlp = oc.createBiquadFilter(); dl.delayTime.value = 0.31; fb.gain.value = 0.26; wet.gain.value = 0.2; dlp.type = 'lowpass'; dlp.frequency.value = 2400; bus.connect(lp); lp.connect(master); bus.connect(dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(wet); wet.connect(master); master.connect(oc.destination);
      cur = T[name]; seed = 12345; motif = makeMotif(cur.dens); motifB = makeMotif(cur.dens); bar = 0; lastIdx = 7; var t = 0.05, spb = 60 / cur.bpm; while (t < sec - 1) { scheduleBar(t); t += spb * 4; }
      var p = oc.startRendering(); AC = sv.AC; bus = sv.bus; master = sv.master; cur = sv.cur; bar = sv.bar; nextT = sv.nextT; motif = sv.motif; motifB = sv.motifB; lastIdx = sv.lastIdx; nzB = sv.nz; return p; } };
})();
