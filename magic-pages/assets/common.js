/* Magic Pages 共用工具：發音、音效、QR Code、麥克風音量、星星、彩帶
   © 2026 imacipadtw-lang */
(function () {
  var U = (window.MPU = {});
  var V = window.MP_VOICES || {};

  /* ── 音效（Web Audio 合成，不用音檔） ── */
  var ac = null;
  function ctx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
  function tone(f, t0, d, type, vol, f2) {
    var c = ctx(); if (!c) return; var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.05);
  }
  U.mute = false;
  U.sfx = function (n) {
    if (U.mute) return;
    if (n === 'pop') tone(520, 0, 0.12, 'sine', 0.22, 900);
    else if (n === 'flip') tone(380, 0, 0.08, 'triangle', 0.16, 560);
    else if (n === 'ding') { tone(880, 0, 0.18, 'triangle', 0.22); tone(1318, 0.1, 0.3, 'triangle', 0.2); }
    else if (n === 'oops') tone(240, 0, 0.22, 'sine', 0.2, 170);
    else if (n === 'win') [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * 0.1, 0.32, 'triangle', 0.2); });
    else if (n === 'tick') tone(1000, 0, 0.04, 'square', 0.05);
    else if (n === 'time') [0, 0.25, 0.5].forEach(function (t) { tone(1175, t, 0.18, 'triangle', 0.22); });
    else if (n === 'magic') [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, i * 0.06, 0.4, 'sine', 0.14); });
  };
  U.unlock = function () { ctx(); };
  document.addEventListener('pointerdown', U.unlock, { once: true });

  /* ── 發音：單字播放真人錄音；片語與句子（或連不上時）用裝置語音，並在畫面標示 ── */
  var cache = {}, badge = null, badgeT = 0;
  function showBadge() {
    if (!badge) { badge = document.createElement('div'); badge.id = 'ttsBadge'; badge.textContent = '電腦語音'; document.body.appendChild(badge); }
    badge.classList.add('on'); clearTimeout(badgeT); badgeT = setTimeout(function () { badge.classList.remove('on'); }, 2200);
  }
  /* iPad 的 Safari 只讓「被手指點過一次」的播放器自己出聲，所以全站共用一個播放器，第一次點畫面時先解鎖 */
  var player = null, SIL = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  function getPlayer() { if (!player) { player = new Audio(); player.preload = 'auto'; } return player; }
  document.addEventListener('pointerdown', function () { var a = getPlayer(); if (a.dataset.ok) return; a.dataset.ok = '1'; try { a.src = SIL; var p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }, { once: true, capture: true });
  function playUrl(u) {
    return new Promise(function (res, rej) {
      var a = getPlayer(), done = false, to = setTimeout(function () { fin(rej, 'timeout'); }, 4500);
      function fin(f, v) { if (done) return; done = true; clearTimeout(to); a.onended = a.onerror = a.onplaying = null; if (f === rej) { try { a.pause(); } catch (e) {} } f(v); }
      a.onplaying = function () { clearTimeout(to); to = setTimeout(function () { fin(res); }, 6000); };
      a.onended = function () { fin(res); }; a.onerror = function () { fin(rej, 'error'); };
      try { a.src = u; a.currentTime = 0; } catch (e) {}
      var p = a.play(); if (p && p.catch) p.catch(function (e) { fin(rej, e && e.name === 'NotAllowedError' ? 'blocked' : 'error'); });
    });
  }
  var voice = null;
  function pickVoice() { try { var vs = speechSynthesis.getVoices(); voice = vs.filter(function (v) { return /en[-_]US/i.test(v.lang) && /Samantha|Ava|Allison|Google US|Aria|Jenny/i.test(v.name); })[0] || vs.filter(function (v) { return /en[-_]US/i.test(v.lang); })[0] || null; } catch (e) {} }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function tts(text) {
    return new Promise(function (res) {
      if (!window.speechSynthesis) return res(false);
      var u = new SpeechSynthesisUtterance(text.replace(/_+/g, ' ')); u.lang = 'en-US'; u.rate = 0.82; if (voice) u.voice = voice;
      var done = false, fin = function () { if (!done) { done = true; res(true); } };
      u.onend = fin; u.onerror = fin; setTimeout(fin, 6000);
      try { speechSynthesis.cancel(); speechSynthesis.speak(u); showBadge(); } catch (e) { fin(); }
    });
  }
  /* 句型裡有空格（___）時唸一個例句；多句用 | 分開，一句一句唸 */
  U.say = function (text) {
    text = (window.MP && MP.PATEX && MP.PATEX[text]) || String(text);
    if (text.indexOf('|') >= 0) return text.split('|').reduce(function (p, t) { return p.then(function (r) { return r === 'blocked' ? r : U.say(t); }); }, Promise.resolve());
    var v = V[String(text).toLowerCase()];
    if (v && navigator.onLine !== false) return playUrl(v.u).then(function () { return 'human'; }, function (why) { if (why === 'blocked') return 'blocked'; return tts(text).then(function () { return 'tts'; }); });
    return tts(text).then(function () { return 'tts'; });
  };
  U.preload = function (words) { words.forEach(function (w) { var v = V[w.toLowerCase()]; if (v && !cache[v.u]) { var a = (cache[v.u] = new Audio()); a.preload = 'auto'; a.src = v.u; } }); };

  /* ── 真實照片（photos/，每個字兩張）與自畫插圖 ── */
  U.photo = function (w, n, cls) { return '<img class="pho' + (cls ? ' ' + cls : '') + '" src="photos/' + w + (n || (Math.random() < .5 ? 1 : 2)) + '.jpg" alt="" draggable="false">'; };
  U.art = function (e) { return String(e).charAt(0) === '@' && window.MPJ ? '<span class="jart">' + MPJ.art(e.slice(1)) + '</span>' : e; };

  /* ── QR Code（vendor/qrcode.js，MIT） ── */
  U.abs = function (rel) { return new URL(rel, location.href).href; };
  U.qr = function (el, text) {
    try { var q = window.qrcode(0, 'M'); q.addData(text); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); var s = el.querySelector('svg'); if (s) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'QR Code'); s.style.width = '100%'; s.style.height = '100%'; } } catch (e) { el.textContent = text; }
  };

  /* ── 星星（存在這台裝置） ── */
  U.stars = function (add) { var n = 0; try { n = +localStorage.getItem('mp.stars') || 0; if (add) { n += add; localStorage.setItem('mp.stars', n); } } catch (e) {} return n; };

  /* ── 老師姓名（只存在這台裝置，不進網站） ── */
  U.names = function () { try { return JSON.parse(localStorage.getItem('mp.names') || '{}'); } catch (e) { return {}; } };
  U.tname = function (k, long) { var t = window.MP.T[k], n = U.names()[k]; return (long ? t.role : t.short) + (n ? '｜' + n : ''); };

  /* ── 彩帶 ── */
  U.confetti = function (x, y, n) {
    var E = ['⭐', '✨', '🌟', '💫', '🎉', '🌸', '💛'];
    x = x == null ? innerWidth / 2 : x; y = y == null ? innerHeight / 2 : y;
    for (var i = 0; i < (n || 14); i++) {
      var s = document.createElement('span'); s.className = 'confetti emoji'; s.textContent = E[i % E.length];
      s.style.left = x + 'px'; s.style.top = y + 'px'; var a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 260;
      s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d - 80 + 'px'); s.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
      document.body.appendChild(s); (function (el) { setTimeout(function () { el.remove(); }, 1600); })(s);
    }
  };

  /* ── 麥克風音量（聲音魔法）：只量音量，不錄音、不上傳 ── */
  var mic = { stream: null, raf: 0 };
  U.mic = {
    on: false,
    start: function (cb) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('nomic'));
      return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (stream) {
        var c = ctx(), src = c.createMediaStreamSource(stream), an = c.createAnalyser(); an.fftSize = 1024; src.connect(an);
        var buf = new Float32Array(an.fftSize), lv = 0; mic.stream = stream; U.mic.on = true;
        (function loop() {
          mic.raf = requestAnimationFrame(loop); an.getFloatTimeDomainData(buf); var s = 0; for (var i = 0; i < buf.length; i++) s += buf[i] * buf[i];
          var rms = Math.sqrt(s / buf.length), t = Math.max(0, Math.min(1, (rms - 0.012) / 0.16)); lv += (t - lv) * (t > lv ? 0.5 : 0.12); cb(lv);
        })();
      });
    },
    stop: function () { cancelAnimationFrame(mic.raf); if (mic.stream) mic.stream.getTracks().forEach(function (t) { t.stop(); }); mic.stream = null; U.mic.on = false; }
  };

  U.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  U.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  U.sdgChip = function (n, long) { var s = window.MP.SDG[n - 1]; return '<span class="sdg' + (n === 7 ? ' dk' : '') + '" style="background:' + s.color + '"><b>' + n + '</b>' + (long === false ? '' : s.zh) + '</span>'; };
})();
