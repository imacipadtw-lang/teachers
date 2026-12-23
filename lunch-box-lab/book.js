/* 立體繪本 I Want Some, Too!（115.12.23）
   重複句型 I want some ___.，食物只用這一節課的 13 個字。三種讀法：
     聽故事：從頭到尾只聽和看，畫面沒有可以點的東西（故事途中的小遊戲會讓孩子分心，Takacs 等人 2015）。
     一起唸：食物的字先空著、故事停住；孩子說出整句，老師按「說完了」，食物才飛過來。
     找一找：每頁藏一盞油燈；點角色再說一次；點大食物玩 Can you count it?；點藏在風景裡的食物，躲著的 Boxy 會說那一句。
   每個角色有自己的聲音（VOICE）。
   3D 場景在 book3d.js；聲音在 book-voice/（示範語音）。這一頁打開時不寫入任何紀錄。 */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), q = new URLSearchParams(location.search);
  /* say：寫法；n：數得出來要加 s；c：chars.js 的圖名 */
  const F = {
    rice: { say: 'rice' }, cream: { say: 'cream' }, egg: { say: 'eggs', n: 1 }, hamburger: { say: 'hamburgers', n: 1 }, cake: { say: 'cake' }, apple: { say: 'apples', n: 1 },
    noodle: { say: 'noodles', n: 1, c: 'noodles' }, fish: { say: 'fish' }, dumpling: { say: 'dumplings', n: 1, c: 'dumplings' }, chicken: { say: 'chicken' }, naan: { say: 'naan' }, curry: { say: 'curry' }, samosa: { say: 'samosas', n: 1 }
  };
  const art = k => window.CHAR ? window.CHAR(F[k].c || k, { size: 120 }) : '';
  const PAGES = [
    { say: 'too', cover: 1 }, { food: 'rice', who: 'mouse', zh: '老鼠', em: '🏔️🐭' }, { food: 'apple', who: 'monkey', zh: '猴子', em: '🌴🐵' }, { food: 'fish', who: 'cat', zh: '貓', em: '🌊🐱' },
    { food: 'noodle', who: 'dog', zh: '狗', em: '🚀🐶' }, { food: 'samosa', who: 'elephant', zh: '大象', em: '🏜️🐘' }, { say: 'too', who: 'boxy', em: '🍱' }, { end: 1, who: 'boxy', em: '🍱' }
  ];
  /* 三個層次的提問：指認、單字、句子 */
  const one = (zh, w, s) => [['指認', `請指給我看：${w} 在哪裡？`, '（用手指）'], ['單字', `${zh}拿的是什麼？`, w], ['句子', `${zh}怎麼說？`, s]];
  const HIDE = (zh, w) => ['找一找', `風景裡還藏著哪一種食物？（${zh}）`, w];
  const ASK = [
    [['指認', '桌上有哪些食物？指一個你知道的。', 'rice, apples, fish, noodles, samosas'], ['猜一猜', '書名是「我也要一些！」你猜是誰說的？', '（自由猜，不公布答案）']],
    one('老鼠', 'rice', 'I want some rice.').concat([['想一想', '下的雪是什麼做的？數得出來嗎？要不要加 s？', 'No. rice'], HIDE('看天上的雲', 'cream')]),
    one('猴子', 'apples', 'I want some apples.').concat([['想一想', 'apples 為什麼有 s？', 'Yes, I can count it. apples'], HIDE('看地上的蘑菇', 'hamburgers')]),
    one('貓', 'fish', 'I want some fish.').concat([HIDE('看水母', 'cake'), ['猜一猜', '藏寶箱剛剛是不是偷看了我們一眼？', '（先不說破）']]),
    one('狗', 'noodles', 'I want some noodles.').concat([HIDE('看月亮', 'dumplings'), ['猜一猜', '雪屋、樹叢、藏寶箱、太空艙，有哪裡一樣？', '（都有一雙眼睛，自由猜）']]),
    one('大象', 'samosas', 'I want some samosas.').concat([HIDE('看太陽、飛毯、池塘、仙人掌', 'eggs, naan, curry, chicken'), ['猜一猜', '紅布下面的東西在動。接下來誰會說話？', '（停在這裡，留懸念）']]),
    [['指認', '一路上躲著的是誰？指給我看。', 'Boxy'], ['句子', 'Boxy 怎麼說？', 'I want some, too!'], ['想一想', '大家都拿到食物了，Boxy 為什麼這樣說？', '（用中文說也可以）']],
    [['句子', '你想給 Boxy 什麼？先說整句，再按食物。', 'I want some ___.'], ['想一想', '你選的食物數得出來嗎？要不要加 s？', 'cake／eggs'], ['留一題', '換你畫一頁：誰、在哪裡、要什麼？', 'I want some ___.']]
  ];

  let api = null, mode = 'listen', page = 0, open = false, ready = false, fed = 0, pick = null, bubWho = null, bubT = 0, sayN = 0;
  const lit = {};

  /* ---------- 聲音：只用一個播放器，iPad 按過「打開繪本」之後就都能播 ---------- */
  const V = new Audio(); V.preload = 'auto'; V.setAttribute('playsinline', '');
  /* 每句話是誰說的，和每個字開始的秒數（I / want / some / 食物） */
  const VOICE = {
    title: [0, 0.25, 0.48, 0.78], mouse_rice: [0.06, 0.25, 0.42, 0.67], monkey_apple: [0.03, 0.17, 0.49, 0.72], cat_fish: [0, 0.21, 0.54, 0.83], dog_noodle: [0.01, 0.28, 0.47, 0.75], elephant_samosa: [0, 0.27, 0.56, 0.78],
    boxy_too: [0.08, 0.26, 0.53, 0.78], boxy_rice: [0.01, 0.16, 0.39, 0.67], boxy_cream: [0, 0.16, 0.41, 0.63], boxy_egg: [0, 0.13, 0.36, 0.6], boxy_hamburger: [0, 0.14, 0.39, 0.58], boxy_cake: [0, 0.15, 0.36, 0.56], boxy_apple: [0.01, 0.17, 0.41, 0.63], boxy_noodle: [0, 0.18, 0.43, 0.66],
    boxy_fish: [0.01, 0.16, 0.41, 0.62], boxy_dumpling: [0.01, 0.18, 0.42, 0.67], boxy_chicken: [0, 0.19, 0.44, 0.67], boxy_naan: [0, 0.18, 0.42, 0.65], boxy_curry: [0, 0.15, 0.38, 0.64], boxy_samosa: [0, 0.16, 0.39, 0.58]
  };
  const ECHO = ['', 'cat', 'elephant', 'dog', 'cat', 'dog'];   /* 每一頁是誰嚇一跳說 Some?! */
  const blobs = {}, FILES = Object.keys(VOICE).concat(['some_cat', 'some_dog', 'some_elephant', 'boxy_diwali', 'count']);
  const src = n => blobs[n] || 'book-voice/' + n + '.mp3';
  function preload() { FILES.forEach(n => fetch('book-voice/' + n + '.mp3').then(r => r.ok ? r.blob() : null).then(b => { if (b) blobs[n] = URL.createObjectURL(b); }).catch(() => { })); }
  let after = null, words = null;
  function play(n, o) {
    o = o || {}; after = o.end || null; words = o.words ? VOICE[n] : null; log.push(n + (o.slow ? ':slow' : ''));
    V.src = src(n); V.defaultPlaybackRate = V.playbackRate = o.slow ? 0.72 : 1; V.preservesPitch = V.webkitPreservesPitch = true;
    const p = V.play(); if (p) p.catch(() => { });
  }
  const log = [];
  function hush() { after = null; words = null; try { V.pause(); } catch (e) { } mark(-1); }
  V.addEventListener('ended', () => { mark(-1); words = null; const f = after; after = null; if (f) f(); });
  function mark(i) { const s = $('sent').children; for (let j = 0; j < s.length; j++) s[j].classList.toggle('now', j === i); }
  function tick() { if (words && !V.paused) { let i = -1; words.forEach((t, j) => { if (V.currentTime >= t) i = j; }); mark(i); } bubble(); }

  /* 音效：用程式合成，音量比說話小很多 */
  let AC = null, out = null;
  function ac() { if (AC) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { AC = new C(); out = AC.createGain(); out.gain.value = 0.22; out.connect(AC.destination); } catch (e) { AC = null; } }
  function tone(f0, f1, d, at, type, g) { if (!AC) return; const t = AC.currentTime + (at || 0), o = AC.createOscillator(), a = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g || 0.6, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a); a.connect(out); o.start(t); o.stop(t + d + 0.03); }
  function noise(d, f0, f1, g, at) { if (!AC) return; const t = AC.currentTime + (at || 0), n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + d * 0.3); a.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(a); a.connect(out); s.start(t); }
  const fx = {
    flip() { noise(0.55, 700, 3200, 0.7); }, whoosh() { noise(0.4, 400, 1800, 0.45); }, pop(i) { tone(300 + (i || 0) * 60, 760, 0.13, 0, 'sine', 0.6); }, grow() { tone(180, 720, 0.4, 0, 'triangle', 0.5); },
    rumble() { for (let i = 0; i < 7; i++) tone(62, 44, 0.12, i * 0.13, 'triangle', 0.9); }, reveal() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.4, i * 0.07, 'triangle', 0.4)); },
    bell() { [1047, 1568, 2093].forEach((f, i) => tone(f, f, 0.9, i * 0.05, 'sine', 0.35)); }, no() { tone(300, 210, 0.25, 0, 'triangle', 0.4); }, boom() { for (let i = 0; i < 6; i++) { noise(0.7, 1400, 160, 0.8, i * 0.42); tone(900 + i * 120, 2200, 0.2, i * 0.42, 'sine', 0.12); } }
  };

  /* ---------- 句子 ---------- */
  const sp = (t, c) => `<span${c ? ` class="${c}"` : ''}>${t}</span>`;
  const word = k => F[k].n ? `${F[k].say.slice(0, -1)}<b>s</b>` : F[k].say;
  function line(k, blank) {
    const end = blank ? sp(k ? `<i class="blank" aria-label="空格">${art(k)}</i>` : '<i class="blank" aria-label="空格"></i>') : sp(word(k) + '.', 'food');
    $('sent').innerHTML = sp('I') + sp('want') + sp('some') + end;
  }
  function lineToo(blank) { $('sent').innerHTML = sp('I') + sp('want') + sp('some,') + (blank ? sp('<i class="blank" aria-label="空格"></i>') : sp('too!', 'food')); }
  function text(blank) { const P = PAGES[page]; if (P.food) line(P.food, blank); else if (P.end) line(pick, !pick); else lineToo(blank && !P.cover); }

  /* ---------- 對話框 ---------- */
  function show(who, html, sec) { bubWho = who; bubT = performance.now() + sec * 1000; $('bub').innerHTML = html; $('bub').hidden = false; bubble(); }
  function bubble() {
    const b = $('bub'); if (b.hidden) return; if (performance.now() > bubT || !api || !bubWho) { b.hidden = true; return; }
    const p = api.headAt(bubWho), w = b.offsetWidth, h = b.offsetHeight, x = Math.max(8, Math.min(innerWidth - w - 8, p.x - w / 2)), y = Math.max($('top').offsetHeight + 2, p.y - h - 16); b.style.transform = `translate(${x}px,${y}px)`;
  }

  /* ---------- 一頁 ---------- */
  function sentence(slow, cb) {
    const P = PAGES[page], k = P.food || (P.end ? pick : null); sayN++; if (P.end && !k) return;
    text(false); if (P.who && api) api.talk(P.who); if (P.who && k) show(P.who, art(k), 1.9);
    play(P.food ? P.who + '_' + k : k ? 'boxy_' + k : P.cover ? 'title' : 'boxy_too', { words: 1, slow, end: cb });
  }
  function setReady(v) { ready = v; $('next').classList.toggle('nudge', v && page < 7 && mode !== 'find'); if (api) api.hint(v && mode === 'find' && !lit[page]); }
  const holding = () => mode === 'say' && page >= 1 && page <= 6;
  function enter(p) {
    page = p; hush(); $('bub').hidden = true; $('count').hidden = true; setReady(false); pick = null; fed = 0; document.body.dataset.page = p;
    const h = holding(); api.S.hold = h; text(h); $('reveal').hidden = !h; $('again').hidden = $('slow').hidden = h || !!PAGES[p].end;
    $('tray').hidden = !PAGES[p].end; [...$('tray').children].forEach(b => b.classList.remove('used'));
    $('prev').disabled = p === 0; $('next').disabled = p === 7; $('pg').textContent = (p + 1) + ' / 8'; if (!$('ask').hidden) ask(); size();
    try { history.replaceState(null, '', '?p=' + (p + 1) + (mode === 'listen' ? '' : '&m=' + mode)); } catch (e) { }
  }
  function event(n) {
    if (!open) return; const P = PAGES[page];
    if (n === 'title' || n === 'say') sentence(false);
    if (n === 'take') fx.whoosh(); if (n === 'grow') { fx.grow(); }
    if (n === 'some') { fx.pop(3); play('some_' + ECHO[page]); show(ECHO[page], 'Some?!', 1.5); }
    if (n === 'peek') { fx.pop(0); fx.pop(5); }
    if (n === 'rumble') fx.rumble(); if (n === 'reveal') fx.reveal();
    if (n === 'ready') setReady(true);
  }
  function reveal() { if (!holding() || !api.S.hold) return; api.S.hold = false; text(false); $('reveal').hidden = true; $('again').hidden = $('slow').hidden = false; }
  function go(d) { if (!open) return; const n = page + d; if (n < 0 || n > 7) return; if (api.goto(n)) { hush(); $('bub').hidden = true; $('count').hidden = true; setReady(false); } }
  function setMode(m, quiet) {
    mode = m; document.body.dataset.mode = m; document.querySelectorAll('[data-mode]').forEach(b => { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.mode === m)); });
    $('diyas').hidden = m !== 'find'; if (!quiet && api && open) api.goto(page, true); size();
  }
  function again(slow) { if (!open || (holding() && api.S.hold)) return; $('count').hidden = true; if (!slow && page >= 1 && page <= 6 && ready) { hush(); setReady(false); api.replay(); } else sentence(slow); }

  /* 找一找 */
  function tap(o) {
    if (!open || mode !== 'find') return; const P = PAGES[page];
    if (o.type === 'diya') { if (lit[page]) return; lit[page] = 1; api.light(page); fx.bell(); api.hint(false); diyas(); if (Object.keys(lit).length === 8) { api.party(); fx.boom(); play('boxy_diwali'); show('boxy', 'Happy Diwali!', 3); } return; }
    if (!ready) return;
    if (o.type === 'food' && P.food) return count(P.food);
    if (o.type === 'who' || o.type === 'boxy') { api.bounce(o.id || 'boxy'); fx.pop(2); if ((o.id || 'boxy') === P.who) sentence(false); return; }
    if (o.type === 'extra') { const k = o.id; hush(); $('count').hidden = true; size(); api.bounce('x_' + k); fx.pop(4); line(k); show('boxy', art(k), 2); play('boxy_' + k, { words: 1, end: () => text(false) }); return; }
    if (o.type === 'cloth') fx.pop(0);
  }
  function diyas() { const n = Object.keys(lit).length; $('diyas').innerHTML = PAGES.map((x, i) => `<i class="${lit[i] ? 'on' : ''}"></i>`).join(''); $('diyas').setAttribute('aria-label', '點亮的油燈 ' + n + ' 盞'); }
  function count(k) {
    const c = $('count'), f = F[k]; hush(); play('count'); c.hidden = false;
    c.innerHTML = `<span lang="en">Can you count it?</span><button type="button" class="b" data-y="1" lang="en">👍 Yes</button><button type="button" class="b" data-y="0" lang="en">👎 No</button>`; size();
    c.querySelectorAll('button').forEach(b => b.onclick = () => {
      if (+b.dataset.y !== (f.n ? 1 : 0)) { fx.no(); b.disabled = true; b.style.opacity = 0.35; return; }
      fx.bell(); c.innerHTML = `<span class="rule" lang="en">${f.n ? `👍 ${f.say.slice(0, -1)} + <b>s</b> = ${f.say.slice(0, -1)}<b>s</b>` : `👎 ${f.say}`}</span>`; size(); sentence(false);
    });
  }

  /* 第 8 頁：孩子說整句，選食物給 Boxy */
  function feed(k, b) { pick = k; b.classList.add('used'); fed++; api.feed(k); fx.whoosh(); const n = fed; sentence(false, () => { fx.pop(4); if (n === 3) { api.party(); fx.boom(); play('boxy_diwali'); show('boxy', 'Happy Diwali!', 3); } }); }
  $('tray').innerHTML = Object.keys(F).map(k => `<button type="button" data-f="${k}" aria-label="${F[k].say}">${art(k)}</button>`).join('');
  $('tray').onclick = e => { const b = e.target.closest('button'); if (b) feed(b.dataset.f, b); };

  /* ---------- 老師提問、QR ---------- */
  function ask() { $('ask').innerHTML = `<h2>第 ${page + 1} 頁可以問</h2><ol>` + ASK[page].map(a => `<li><b>${a[0]}</b>${a[1]}<q>${a[2]}</q></li>`).join('') + '</ol>'; }
  function drawer(id, v) { ['ask', 'qr'].forEach(x => { const on = x === id && v; $(x).hidden = !on; $(x + '-b').setAttribute('aria-expanded', String(on)); }); }
  $('ask-b').onclick = () => { ask(); drawer('ask', $('ask').hidden); };
  $('qr-b').onclick = () => { if (!$('qr-img').firstChild && window.QRCode) new QRCode($('qr-img'), { text: 'https://imacipadtw-lang.github.io/teachers/lunch-box-lab/book.html', width: 440, height: 440, correctLevel: QRCode.CorrectLevel.M }); drawer('qr', $('qr').hidden); };
  if (document.fullscreenEnabled) { $('full').hidden = false; $('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }); }

  /* ---------- 版面：3D 畫面避開上下兩條 ---------- */
  function size() { if (!api) return; const t = $('top').offsetHeight, b = innerHeight - $('panel').getBoundingClientRect().top; open ? api.resize(innerWidth, innerHeight, b + 4, t - 12) : api.resize(innerWidth, innerHeight, innerHeight * 0.3, 0); }
  addEventListener('resize', size); if (window.ResizeObserver) new ResizeObserver(size).observe($('panel'));

  $('prev').onclick = () => go(-1); $('next').onclick = () => go(1); $('again').onclick = () => again(false); $('slow').onclick = () => again(true); $('reveal').onclick = reveal;
  document.querySelectorAll('button[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest('.hi-dlg,input,textarea'))) return; const k = e.key, onB = e.target.tagName === 'BUTTON' || e.target.tagName === 'A';
    if (!open) return; if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !onB)) { e.preventDefault(); holding() && api.S.hold ? reveal() : go(1); } else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(-1); }
    else if (/^r$/i.test(k)) again(false); else if (/^t$/i.test(k)) $('ask-b').click(); else if (/^[123]$/.test(k)) setMode(['listen', 'say', 'find'][k - 1]); else if (k === 'Escape') drawer('', false);
  });

  /* ---------- 沒有 3D 的裝置：同一個故事，平面圖 ---------- */
  function flat(host) {
    const S = { page: 0, lit: {}, manual: false, hold: false }; let ts = []; const el = document.createElement('div'); el.className = 'flat'; host.innerHTML = ''; host.appendChild(el);
    const clear = () => { ts.forEach(clearTimeout); ts = []; }, at = (n, s) => ts.push(setTimeout(() => { if (S.hold) { at(n, 0.2); return; } if (n) event(n); }, s * 1000));
    const run = () => { clear(); const P = PAGES[S.page]; el.innerHTML = P.food ? `<span class="who">${P.em}</span>${art(P.food)}` : `<span class="who">${P.em || '🪔'}</span>`; if (S.page === 0) at('title', 0.8); else if (S.page < 7) { at('say', 0.9); if (P.food) at('some', 3); } at('ready', S.page && P.food ? 4 : 2.5); };
    el.onclick = e => tap(e.target.closest('svg') ? { type: 'food' } : { type: 'who', id: PAGES[S.page].who });
    return { S, flat: true, goto(p, i) { if (p === S.page && !i) return false; S.page = p; enter(p); run(); return true; }, replay: run, bounce() { }, talk() { }, light(p) { S.lit[p] = 1; }, hint(v) { if (v) { lit[S.page] = 1; diyas(); } }, feed() { }, party() { }, headAt() { return { x: innerWidth / 2, y: 180 }; }, resize() { } };
  }

  /* ---------- 開始 ---------- */
  $('defs').innerHTML = art('rice');   /* 食物圖共用的漸層放在一個不會隱藏的地方，藏起來時別張圖才不會變空白 */
  const first = Math.max(0, Math.min(7, (parseInt(q.get('p'), 10) || 1) - 1)), m0 = q.get('m');
  document.body.classList.add('closed'); diyas(); setMode(['listen', 'say', 'find'].includes(m0) ? m0 : 'listen', true); preload();
  const cb = { event, page: p => { if (open) enter(p); }, flip: () => fx.flip(), tap, frame: tick };
  const boot = import(new URL('book3d.js', document.baseURI).href).then(m => { api = m.create($('stage'), cb); if (first && !open) api.goto(first, true); })
    .catch(e => { if (window.console) console.warn('改用平面圖：' + e.message); api = flat($('stage')); setInterval(tick, 60); }).then(() => { size(); window.BOOK.api = api; window.BOOK.loaded = true; });
  $('go').onclick = () => {
    ac(); if (AC && AC.state === 'suspended') AC.resume();
    /* iPad：在按下的當下就讓播放器出聲一次，之後才能自己播 */
    V.src = src('count'); V.muted = true; const u = V.play(); if (u) u.then(() => { V.pause(); V.muted = false; }).catch(() => { V.muted = false; }); else V.muted = false;
    $('go').disabled = true;
    boot.then(() => { open = true; document.body.classList.remove('closed'); $('start').hidden = true; api.goto(first, true); size(); $('next').focus({ preventScroll: true }); });
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
  window.BOOK = { V, log, F, PAGES, get page() { return page; }, get mode() { return mode; }, get ready() { return ready; }, lit, tap, event, go, setMode, feed: k => $('tray').querySelector(`[data-f="${k}"]`).click() };
})();
