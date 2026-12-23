/* 立體繪本 I Want Some, Too!（115.12.23）
   主句 I want some ___.，每一頁後面接一句不一樣的話（Yummy!／數一數／Help!／I like noodles!／Uh-oh!），食物只用這一節課的 13 個字。三種讀法：
     聽故事：從頭到尾只聽和看，畫面沒有可以點的東西（故事途中的小遊戲會讓孩子分心，Takacs 等人 2015）。
     一起唸：食物的字先空著、故事停住；孩子說出整句，老師按「說完了」，食物才飛過來。
     找一找：點什麼都問 Can you count it?（動物、食物、風景）；每頁三個線索（1 個／3 個／數不出來的），找齊了那一頁的油燈就亮；
            整本書可以拖著轉一圈，有的線索藏在背面。沒有人點的時候，小手會自己示範點一下。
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
  /* 風景和動物的名字：[一個, 很多]；只有一個字＝數不出來 */
  const T = { mountain: ['mountain', 'mountains'], tree: ['tree', 'trees'], snowman: ['snowman', 'snowmen'], rock: ['rock', 'rocks'], star: ['star', 'stars'], flag: ['flag', 'flags'], butterfly: ['butterfly', 'butterflies'], grass: ['grass'], sand: ['sand'], seaweed: ['seaweed'],
    cat: ['cat', 'cats'], dog: ['dog', 'dogs'], monkey: ['monkey', 'monkeys'], elephant: ['elephant', 'elephants'], mouse: ['mouse', 'mice'] };
  const EMO = { mountain: '🏔️', tree: '🌲', snowman: '⛄', rock: '🪨', star: '⭐', flag: '🚩', butterfly: '🦋', grass: '🌿', sand: '🏝️', seaweed: '🌿', cat: '🐱', dog: '🐶', monkey: '🐵', elephant: '🐘', mouse: '🐭' };
  /* 每一頁的三個線索 [東西, 幾個（0＝數不出來）, 食物, 提示] */
  const CLUES = { 1: [['egg1', 1, 'egg', '雪人的頭上'], ['egg3', 3, 'egg', '把書轉到後面，雪屋的背後'], ['cream', 0, 'cream', '看天上的雲']],
    2: [['hamburger1', 1, 'hamburger', '把書轉到後面，樹叢的背後'], ['hamburger', 3, 'hamburger', '看地上的蘑菇'], ['chicken', 0, 'chicken', '右邊的草地上']],
    3: [['dumpling1', 1, 'dumpling', '右邊的沙地上'], ['dumpling3', 3, 'dumpling', '把書轉到後面，藏寶箱的背後'], ['cake', 0, 'cake', '看水母']],
    4: [['apple1', 1, 'apple', '旗桿的頂端'], ['apple3', 3, 'apple', '把書轉到後面，太空艙的背後'], ['rice', 0, 'rice', '右邊的坑洞裡']],
    5: [['samosa1', 1, 'samosa', '把書轉到後面，桌子的背後'], ['samosa3', 3, 'samosa', '看金字塔'], ['curry', 0, 'curry', '左邊的池塘']] };
  /* 每一頁的第三句話 [誰, 聲音, 字] */
  const L3 = [null, ['mouse', 'mouse_yummy', 'Yummy!'], ['monkey', 'monkey_count', 'One, two, three… nine apples!'], ['cat', 'cat_help', 'Help!'], ['dog', 'dog_like', 'I like noodles!'], ['elephant', 'elephant_yummy', 'Yummy, yummy!'], ['mouse', 'mouse_boxy', 'Boxy?!'], null];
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
  const lit = {}, done = {};

  /* ---------- 聲音：只用一個播放器，iPad 按過「打開繪本」之後就都能播 ---------- */
  const V = new Audio(); V.preload = 'auto'; V.setAttribute('playsinline', '');
  /* 每句話是誰說的，和每個字開始的秒數（I / want / some / 食物） */
  const VOICE = {
    title: [0, 0.25, 0.48, 0.78], mouse_rice: [0.06, 0.25, 0.42, 0.67], monkey_apple: [0.03, 0.17, 0.49, 0.72], cat_fish: [0, 0.21, 0.54, 0.83], dog_noodle: [0.01, 0.28, 0.47, 0.75], elephant_samosa: [0, 0.27, 0.56, 0.78],
    boxy_too: [0.08, 0.26, 0.53, 0.78], boxy_rice: [0.01, 0.16, 0.39, 0.67], boxy_cream: [0, 0.16, 0.41, 0.63], boxy_egg: [0, 0.13, 0.36, 0.6], boxy_hamburger: [0, 0.14, 0.39, 0.58], boxy_cake: [0, 0.15, 0.36, 0.56], boxy_apple: [0.01, 0.17, 0.41, 0.63], boxy_noodle: [0, 0.18, 0.43, 0.66],
    boxy_fish: [0.01, 0.16, 0.41, 0.62], boxy_dumpling: [0.01, 0.18, 0.42, 0.67], boxy_chicken: [0, 0.19, 0.44, 0.67], boxy_naan: [0, 0.18, 0.42, 0.65], boxy_curry: [0, 0.15, 0.38, 0.64], boxy_samosa: [0, 0.16, 0.39, 0.58]
  };
  const ECHO = ['', 'cat', 'elephant', 'dog', 'cat', 'dog'];   /* 每一頁是誰嚇一跳說 Some?! */
  const blobs = {}, FILES = Object.keys(VOICE).concat(['some_cat', 'some_dog', 'some_elephant', 'boxy_diwali', 'count', 'mouse_yummy', 'mouse_boxy', 'monkey_count', 'cat_help', 'dog_like', 'elephant_yummy', 'all_uhoh', 'boxy_yummy', 'c_yes', 'c_no', 'c_1', 'c_123']);
  const src = n => blobs[n] || 'book-voice/' + n + '.mp3';
  function preload() { FILES.forEach(n => fetch('book-voice/' + n + '.mp3').then(r => r.ok ? r.blob() : null).then(b => { if (b) blobs[n] = URL.createObjectURL(b); }).catch(() => { })); }
  let after = null, words = null;
  function play(n, o) {
    o = o || {}; after = o.end || null; words = o.words ? VOICE[n] : null; log.push(n + (o.slow ? ':slow' : ''));
    V.src = src(n); V.defaultPlaybackRate = V.playbackRate = o.slow ? 0.72 : 1; V.preservesPitch = V.webkitPreservesPitch = true;
    const p = V.play(); if (p) p.catch(() => { });
  }
  const log = [];
  function hush() { clearTimeout(seqT); after = null; words = null; try { V.pause(); } catch (e) { } mark(-1); }
  const ended = () => { mark(-1); words = null; duck(false); const f = after; after = null; if (f) f(); };
  V.addEventListener('ended', ended); V.addEventListener('error', ended); V.addEventListener('play', () => duck(true)); V.addEventListener('pause', () => duck(false));
  function mark(i) { const s = $('sent').children; for (let j = 0; j < s.length; j++) s[j].classList.toggle('now', j === i); }
  function tick() { if (words && !V.paused) { let i = -1; words.forEach((t, j) => { if (V.currentTime >= t) i = j; }); mark(i); } bubble(); }

  let seqT = 0;
  /* 音效：用程式合成，音量比說話小很多 */
  let AC = null, out = null, ambOut = null, ambStop = null, ambK = '', sound = true; const calls = {}, callLog = [];
  /* 情境背景聲（程式合成，不是錄音）：雪山的風、叢林的鳥和蟲、海底的泡泡、太空的嗡嗡聲、沙漠的風、院子裡的蟋蟀。說話的時候自動變小聲 */
  const AMB = ['court', 'snow', 'jungle', 'sea', 'space', 'desert', 'court', 'court'];
  let nzB = null; const nz = () => { if (!nzB) { nzB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const x = nzB.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } return nzB; };
  function ambStart(kind) {
    const g = AC.createGain(), t0 = AC.currentTime, nodes = [], tm = []; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(1, t0 + 1.2); g.connect(ambOut);
    const wind = (f, q, lv, rate) => { const s = AC.createBufferSource(), b = AC.createBiquadFilter(), a = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain(), l2 = AC.createOscillator(), l2g = AC.createGain(); s.buffer = nz(); s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; a.gain.value = lv; l.frequency.value = rate; lg.gain.value = f * 0.45; l.connect(lg); lg.connect(b.frequency); l2.frequency.value = rate * 0.63; l2g.gain.value = lv * 0.5; l2.connect(l2g); l2g.connect(a.gain); s.connect(b); b.connect(a); a.connect(g); [s, l, l2].forEach(x => { x.start(); nodes.push(x); }); };
    const drone = (fs, lv) => fs.forEach((f, i) => { const o = AC.createOscillator(), a = AC.createGain(); o.frequency.value = f; a.gain.value = lv / (i + 1); o.connect(a); a.connect(g); o.start(); nodes.push(o); });
    const blip = (f0, f1, d, lv, type) => { const o = AC.createOscillator(), a = AC.createGain(), t = AC.currentTime; o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(lv, t + d * 0.2); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a); a.connect(g); o.start(t); o.stop(t + d + 0.05); };
    const R = Math.random, every = (ms, f) => tm.push(setInterval(() => { if (!document.hidden && R() < 0.6) f(); }, ms)), later = (f, ms) => tm.push(setTimeout(f, ms));
    if (kind === 'snow') { wind(520, 0.7, 0.5, 0.11); wind(1400, 1.2, 0.12, 0.07); every(2600, () => blip(2400 + R() * 600, 2300, 0.5, 0.03)); }
    if (kind === 'jungle') { wind(2600, 0.5, 0.08, 0.2); every(520, () => { const f = 1900 + R() * 1700; blip(f, f * (1.15 + R() * 0.3), 0.09, 0.1); if (R() < 0.5) later(() => blip(f * 1.2, f * 0.95, 0.12, 0.09), 130); }); every(1700, () => { for (let i = 0; i < 5; i++) later(() => blip(5200, 5200, 0.04, 0.035), i * 70); }); every(3800, () => { blip(620, 900, 0.16, 0.07); later(() => blip(700, 980, 0.16, 0.07), 220); }); }
    if (kind === 'sea') { wind(170, 0.6, 1.4, 0.09); drone([58], 0.1); every(700, () => { const f = 260 + R() * 500; blip(f, f * 2.2, 0.11, 0.09); }); }
    if (kind === 'space') { drone([55, 82.4, 110.3, 164.6], 0.14); wind(900, 3, 0.03, 0.05); every(1500, () => { const f = [1318, 1568, 1976, 2637][R() * 4 | 0]; blip(f, f, 1.1, 0.035); }); }
    if (kind === 'desert') { wind(880, 0.9, 0.32, 0.13); wind(2300, 1.4, 0.07, 0.21); every(4200, () => blip(1100, 700, 0.5, 0.02, 'triangle')); }
    if (kind === 'court') { every(400, () => { for (let i = 0; i < 3; i++) later(() => blip(4300, 4300, 0.035, 0.03), i * 55); }); drone([146.8, 220], 0.05); every(2200, () => { const f = [587, 659, 784, 880][R() * 4 | 0]; blip(f, f, 0.9, 0.03, 'triangle'); }); }
    return () => { const t = AC.currentTime; try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8); } catch (e) { } tm.forEach(x => { clearInterval(x); clearTimeout(x); }); setTimeout(() => { nodes.forEach(x => { try { x.stop(); } catch (e) { } }); try { g.disconnect(); } catch (e) { } }, 900); };
  }
  function amb(p) { const k = sound && open ? AMB[p] : ''; if (k === ambK) return; if (ambStop) ambStop(); ambStop = null; ambK = k; if (k && AC) ambStop = ambStart(k); }
  function duck(v) { if (ambOut) try { ambOut.gain.setTargetAtTime(v ? 0.07 : 0.2, AC.currentTime, 0.25); } catch (e) { } }
  /* 動物的叫聲（音效檔）：和說話分開播，不會打斷句子 */
  function loadCalls() { if (!AC) return; ['mouse', 'monkey', 'cat', 'dog', 'elephant'].forEach(k => fetch('book-voice/call_' + k + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(b => b && AC.decodeAudioData(b, d => { calls[k] = d; }, () => { })).catch(() => { })); }
  function call(k) { callLog.push(k); if (!AC || !sound) return; const d = calls[k]; if (!d) { fx.pop(3); return; } const s = AC.createBufferSource(), a = AC.createGain(); s.buffer = d; a.gain.value = 0.55; s.connect(a); a.connect(AC.destination); s.start(); }
  function ac() { if (AC) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { AC = new C(); out = AC.createGain(); out.gain.value = 0.22; out.connect(AC.destination); ambOut = AC.createGain(); ambOut.gain.value = 0.2; ambOut.connect(AC.destination); } catch (e) { AC = null; } }
  function tone(f0, f1, d, at, type, g) { if (!AC) return; const t = AC.currentTime + (at || 0), o = AC.createOscillator(), a = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g || 0.6, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a); a.connect(out); o.start(t); o.stop(t + d + 0.03); }
  function noise(d, f0, f1, g, at) { if (!AC) return; const t = AC.currentTime + (at || 0), n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + d * 0.3); a.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(a); a.connect(out); s.start(t); }
  const fx = {
    flip() { noise(0.55, 700, 3200, 0.7); }, whoosh() { noise(0.4, 400, 1800, 0.45); }, pop(i) { tone(300 + (i || 0) * 60, 760, 0.13, 0, 'sine', 0.6); }, grow() { tone(180, 720, 0.4, 0, 'triangle', 0.5); },
    rumble() { for (let i = 0; i < 7; i++) tone(62, 44, 0.12, i * 0.13, 'triangle', 0.9); }, reveal() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.4, i * 0.07, 'triangle', 0.4)); },
    bell() { [1047, 1568, 2093].forEach((f, i) => tone(f, f, 0.9, i * 0.05, 'sine', 0.35)); }, no() { tone(300, 210, 0.25, 0, 'triangle', 0.4); }, wob() { [0, 1, 2, 3].forEach(i => tone(520 - i * 70, 300 - i * 40, 0.16, i * 0.13, 'triangle', 0.45)); }, tick() { tone(880, 1320, 0.09, 0, 'sine', 0.35); }, boom() { for (let i = 0; i < 6; i++) { noise(0.7, 1400, 160, 0.8, i * 0.42); tone(900 + i * 120, 2200, 0.2, i * 0.42, 'sine', 0.12); } }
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
    const p = api.headAt(bubWho), w = b.offsetWidth, h = b.offsetHeight, x = Math.max(8, Math.min(innerWidth - w - 8, p.x - w / 2)), y = Math.max($('top').getBoundingClientRect().height + 2, p.y - h - 16); b.style.transform = `translate(${x}px,${y}px)`;
  }

  /* ---------- 一頁 ---------- */
  function sentence(slow, cb) {
    const P = PAGES[page], k = P.food || (P.end ? pick : null); sayN++; if (P.end && !k) return;
    text(false); if (P.who && api) api.talk(P.who); if (P.who && k) show(P.who, art(k), 1.9);
    play(P.food ? P.who + '_' + k : k ? 'boxy_' + k : P.cover ? 'title' : 'boxy_too', { words: 1, slow, end: cb });
  }
  function setReady(v) { ready = v; document.querySelector('button[data-mode=find]').classList.toggle('invite', v && mode !== 'find' && page >= 1 && page <= 5); $('next').classList.toggle('nudge', v && page < 7 && mode !== 'find'); if (api) api.hint(v && mode === 'find' && !lit[page]); }
  const holding = () => mode === 'say' && page >= 1 && page <= 6;
  function enter(p) {
    page = p; hush(); $('bub').hidden = true; $('count').hidden = true; setReady(false); pick = null; fed = 0; document.body.dataset.page = p; amb(p); clues(); cueOff(); if (api.front) api.front();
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
    if (n === 'call' && P.who && P.who !== 'boxy') call(P.who);
    if (n === 'line3' && L3[page]) { const l = L3[page]; play(l[1]); if (api.talk) api.talk(l[0]); show(l[0], l[2], 2.8); }
    if (n === 'uhoh') { play('all_uhoh'); show('dog', 'Uh-oh!', 1.8); }
    if (n === 'ready') setReady(true);
  }
  function reveal() { if (!holding() || !api.S.hold) return; api.S.hold = false; text(false); $('reveal').hidden = true; $('again').hidden = $('slow').hidden = false; }
  function go(d) { if (!open) return; const n = page + d; if (n < 0 || n > 7) return; if (api.goto(n)) { hush(); $('bub').hidden = true; $('count').hidden = true; setReady(false); } }
  function setMode(m, quiet) {
    mode = m; document.body.dataset.mode = m; document.querySelectorAll('[data-mode]').forEach(b => { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.mode === m)); });
    $('diyas').hidden = m !== 'find'; if (api && api.S) api.S.free = m === 'find'; if (m !== 'find' && api && api.front) api.front(); clues(); cueOff(); if (!quiet && api && open) api.goto(page, true); size();
  }
  function again(slow) { if (!open || (holding() && api.S.hold)) return; $('count').hidden = true; if (!slow && page >= 1 && page <= 6 && ready) { hush(); setReady(false); api.replay(); } else sentence(slow); }

  /* 找一找：點什麼都問 Can you count it? */
  function tap(o) {
    if (!open || mode !== 'find') return; const P = PAGES[page]; cueOff();
    if (o.type === 'diya') { if (lit[page]) return; if (CLUES[page]) { fx.pop(1); toast('🪔 找齊上面三個線索，這盞燈就會亮'); return; } light(); return; }
    if (!ready) return;
    if (o.type === 'boxy') { api.bounce('boxy'); fx.pop(2); if (P.who === 'boxy') sentence(false); return; }
    if (o.type === 'cloth') { fx.pop(0); return; }
    if (o.type === 'food') return count(o.id || P.food, o);
    if (o.type === 'who') { if (api.bounce) api.bounce(o.id); call(o.id); }
    if (o.type === 'who' || o.type === 'extra' || o.type === 'thing') count(o.id, o);
  }
  function light() { lit[page] = 1; api.light(page); fx.bell(); api.hint(false); diyas(); if (Object.keys(lit).length === 8) { api.party(); fx.boom(); hush(); play('boxy_diwali'); show('boxy', 'Happy Diwali!', 3); } }
  function diyas() { const n = Object.keys(lit).length; $('diyas').innerHTML = PAGES.map((x, i) => `<i class="${lit[i] ? 'on' : ''}"></i>`).join(''); $('diyas').setAttribute('aria-label', '點亮的油燈 ' + n + ' 盞'); }
  let toastT = 0; function toast(t) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 3200); }
  /* 線索 */
  const stem = k => F[k].n ? F[k].say.slice(0, -1) : F[k].say;
  function clues() {
    const c = CLUES[page], e = $('clues'); e.hidden = mode !== 'find' || !c || !open; if (e.hidden) return; const d = done[page] || {};
    e.innerHTML = '<b>🔎 找一找</b>' + c.map(([id, n, k, h]) => `<button type="button" class="clue${d[id] ? ' on' : ''}" data-h="${h}" lang="en">${d[id] ? '✓ ' : ''}<i>${art(k)}</i><span>${n === 1 ? '1 ' + stem(k) : n ? n + ' ' + stem(k) + '<u>s</u>' : 'some ' + F[k].say}</span></button>`).join('');
    e.querySelectorAll('button').forEach(b => b.onclick = () => { fx.pop(2); toast('💡 ' + b.dataset.h); });
  }
  function found(id) { const c = CLUES[page]; if (!c || !c.some(x => x[0] === id)) return; const d = done[page] = done[page] || {}; if (d[id]) return; d[id] = 1; clues(); fx.tick(); if (c.every(x => d[x[0]]) && !lit[page]) setTimeout(light, 900); }
  /* id＝食物或東西的名字；o＝被點到的那一個（沒有就只看字） */
  function count(id, o) {
    o = o || { type: 'food', id }; const k = F[id] ? id : F[String(id).replace(/\d+$/, '')] ? String(id).replace(/\d+$/, '') : null, w = k ? null : T[id]; if (!k && !w) return;
    const yes = k ? !!F[k].n : w.length > 1, c = $('count'), pic = k ? art(k) : `<em>${EMO[id]}</em>`; hush(); play('count'); c.hidden = false;
    c.innerHTML = `<i class="pic">${pic}</i><span lang="en">Can you count it?</span><button type="button" class="b" data-y="1" lang="en">👍 Yes</button><button type="button" class="b" data-y="0" lang="en">👎 No</button>`; size();
    c.querySelectorAll('button').forEach(b => b.onclick = () => {
      if (+b.dataset.y !== (yes ? 1 : 0)) { fx.no(); b.disabled = true; b.style.opacity = 0.35; return; }
      const n = api.count ? api.count(o.type, id, yes) : 0, one = k ? stem(k) : w[0], many = k ? F[k].say : w[1]; let h;
      if (!yes) { fx.wob(); h = `👎 some ${one}<i class="nos" aria-hidden="true"></i>`; }
      else if (n === 1) { fx.pop(0); h = `👍 <b class="n">1</b> ${one}`; }
      else if (n > 1) { for (let i = 0; i < n; i++) setTimeout(() => fx.pop(i), i * 420); h = `👍 <b class="n">${n}</b> ${many.slice(0, -1)}<b>s</b>`; }
      else { fx.bell(); h = `👍 ${one} + <b>s</b> = ${many.slice(0, -1)}<b>s</b>`; }
      c.innerHTML = `<i class="pic">${pic}</i><span class="rule${yes ? '' : ' no'}" lang="en">${h}</span>`; size(); if (o.type !== 'food') found(id);
      /* 先回答 Yes／No，數一數，再由躲著的 Boxy 說整句 */
      const boxy = () => { if (!k || n === 1) { text(false); return; } line(k); show('boxy', art(k), 2); play('boxy_' + k, { words: 1, end: () => text(false) }); };
      play(yes ? 'c_yes' : 'c_no', { end: () => { if (yes && (n === 1 || n === 3)) play(n === 1 ? 'c_1' : 'c_123', { end: boxy }); else boxy(); } });
    });
  }

  /* 第 8 頁：孩子說整句，選食物給 Boxy */
  function feed(k, b) { pick = k; b.classList.add('used'); fed++; api.feed(k); fx.whoosh(); const n = fed; sentence(false, () => { fx.pop(4); if (n === 3) { api.party(); fx.boom(); play('boxy_diwali'); show('boxy', 'Happy Diwali!', 3); } else { play('boxy_yummy'); show('boxy', 'Yummy!', 1.5); } }); }
  $('tray').innerHTML = Object.keys(F).map(k => `<button type="button" data-f="${k}" aria-label="${F[k].say}">${art(k)}</button>`).join('');
  $('tray').onclick = e => { const b = e.target.closest('button'); if (b) feed(b.dataset.f, b); };

  /* ---------- 老師提問、QR ---------- */
  function ask() { const c = CLUES[page], more = c ? [['單複數', `找一找：1 ${stem(c[0][2])} 和 3 ${F[c[1][2]].say} 差在哪裡？some ${F[c[2][2]].say} 呢？`, `一個不加 s；三個要加 s；${F[c[2][2]].say} 數不出來，不加 s`]] : [];
    $('ask').innerHTML = `<h2>第 ${page + 1} 頁可以問</h2><ol>` + ASK[page].concat(more).map(a => `<li><b>${a[0]}</b>${a[1]}<q>${a[2]}</q></li>`).join('') + '</ol>'; }
  function drawer(id, v) { ['ask', 'qr'].forEach(x => { const on = x === id && v; $(x).hidden = !on; $(x + '-b').setAttribute('aria-expanded', String(on)); }); }
  $('ask-b').onclick = () => { ask(); drawer('ask', $('ask').hidden); };
  $('qr-b').onclick = () => { if (!$('qr-img').firstChild && window.QRCode) new QRCode($('qr-img'), { text: 'https://imacipadtw-lang.github.io/teachers/lunch-box-lab/book.html', width: 440, height: 440, correctLevel: QRCode.CorrectLevel.M }); drawer('qr', $('qr').hidden); };
  if (document.fullscreenEnabled) { $('full').hidden = false; $('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }); }

  /* ---------- 版面：3D 畫面避開上下兩條 ---------- */
  /* 大螢幕（教室的電視、觸控螢幕）：工具列、字幕、按鈕整體放大，遠遠的也看得清楚 */
  function scale() { const u = innerWidth >= 1500 && innerHeight >= 800 ? Math.min(3, innerWidth / 1366, innerHeight / 720) : 1; document.documentElement.style.setProperty('--u', u.toFixed(3)); return u; }
  function size() { const u = scale(), th = $('top').getBoundingClientRect().height / u; $('clues').style.top = th + 'px'; $('toast').style.top = (th + ($('clues').hidden ? 6 : 52)) + 'px'; if (!api) return; const t = $('top').getBoundingClientRect().height, b = innerHeight - $('panel').getBoundingClientRect().top; open ? api.resize(innerWidth, innerHeight, b + 4, t - 12) : api.resize(innerWidth, innerHeight, innerHeight * 0.3, 0); }
  addEventListener('resize', size); if (window.ResizeObserver) new ResizeObserver(size).observe($('panel'));

  /* 小手：沒有人點的時候，自己找一樣東西點一下示範；一有人碰畫面就躲起來 */
  let cueT = 0, lastTouch = 0;
  function cueOff() { lastTouch = performance.now(); const h = $('hand'); h.hidden = true; h.classList.remove('tap'); }
  function cue() { if (!open || mode !== 'find' || !ready || !api.cue || !$('count').hidden || document.hidden) return null; const c = api.cue(); if (!c) return null; const h = $('hand'); h.hidden = false; h.style.transform = `translate(${c.x}px,${c.y}px)`; h.classList.remove('tap'); void h.offsetWidth; h.classList.add('tap'); setTimeout(() => { if (!h.hidden && api.count) { api.count(c.type, c.id, true, true); fx.pop(1); } }, 650); return c; }
  setInterval(() => { if (performance.now() - lastTouch > 4500 && performance.now() - cueT > 2800) { cueT = performance.now(); cue(); } }, 400);
  addEventListener('pointerdown', cueOff, true);
  $('rl').onclick = () => api.turn && api.turn(-1); $('rr').onclick = () => api.turn && api.turn(1); $('tour').onclick = () => { if (api.tour) $('tour').setAttribute('aria-pressed', String(api.tour())); };
  $('snd').onclick = () => { sound = !sound; $('snd').textContent = sound ? '🔊' : '🔇'; $('snd').setAttribute('aria-label', sound ? '背景聲：開' : '背景聲：關'); amb(page); };
  $('prev').onclick = () => go(-1); $('next').onclick = () => go(1); $('again').onclick = () => again(false); $('slow').onclick = () => again(true); $('reveal').onclick = reveal;
  document.querySelectorAll('button[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest('.hi-dlg,input,textarea'))) return; const k = e.key, onB = e.target.tagName === 'BUTTON' || e.target.tagName === 'A';
    if (!open) return; if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !onB)) { e.preventDefault(); holding() && api.S.hold ? reveal() : go(1); } else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(-1); }
    else if (/^r$/i.test(k)) again(false); else if (/^t$/i.test(k)) $('ask-b').click(); else if (/^[123]$/.test(k)) setMode(['listen', 'say', 'find'][k - 1]); else if (k === ',' || k === '[') $('rl').click(); else if (k === '.' || k === ']') $('rr').click(); else if (/^o$/i.test(k)) $('tour').click(); else if (k === 'Escape') drawer('', false);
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
    ac(); if (AC && AC.state === 'suspended') AC.resume(); loadCalls();
    /* iPad：在按下的當下就讓播放器出聲一次，之後才能自己播 */
    V.src = src('count'); V.muted = true; const u = V.play(); if (u) u.then(() => { V.pause(); V.muted = false; }).catch(() => { V.muted = false; }); else V.muted = false;
    $('go').disabled = true;
    boot.then(() => { open = true; document.body.classList.remove('closed'); $('start').hidden = true; api.goto(first, true); amb(first); clues(); size(); $('next').focus({ preventScroll: true }); });
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); if (AC) try { document.hidden ? AC.suspend() : open && AC.resume(); } catch (e) { } });
  cueOff();
  window.BOOK = { V, log, F, PAGES, get page() { return page; }, get mode() { return mode; }, get ready() { return ready; }, lit, done, callLog, CLUES, T, tap, event, go, setMode, cue, count, get amb() { return ambK; }, feed: k => $('tray').querySelector(`[data-f="${k}"]`).click() };
})();
