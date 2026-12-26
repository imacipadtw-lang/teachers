/* 立體繪本 I Want Some, Too!（115.12.23）
   115.12.26 管理者：要像真的繪本，有故事（Once upon a time…）、有高低起伏，讓孩子想知道後面發生什麼事；一隻可愛的猴子一頁一頁走過去探險；
   故事裡每一句都要有字、有英文聲音。故事都在下面的 TALE，主句 I want some ___. 每頁一次，食物只用這一節課的 13 個字。三種讀法：
     聽故事：一句一句唸，正在唸的那一句放大、逐字亮；整頁唸完，這一頁的每一句都列出來，點哪一句就再唸那一句。點小猴子（或 ▶）到下一頁。
     一起唸：說到主句時故事停住、食物的字空著；孩子說出整句，老師按「說完了」，食物才飛過來。
     找一找：抓寶（book-game.js）。每頁跳出一個線索，把東西找出來，答對 Can you count it? 才抓得到那一頁的寶物，抓滿五頁就過關；
            抓到以後（和沒有寶物的頁）點什麼都問 Can you count it?。整本書可以拖著轉一圈，有的寶物藏在背面。
   中文對照（115.12.26 管理者：「要加注中文讓他們知道英中翻譯」）：聽故事、一起唸時，正在唸的那一句下面寫中文；整頁唸完列出來的每一句下面也寫中文（ZH、zhOf）。
     聲音仍然只有英文。下面的「中文」鈕可以先收起來；找一找（抓寶）不寫。改故事的句子時 ZH 要一起改。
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
  /* 每一頁的三個線索（一次只出一個，答錯就換下一個） [東西, 幾個（0＝數不出來）, 食物, 位置提示] */
  const CLUES = { 1: [['egg1', 1, 'egg', '雪人的頭上'], ['egg3', 3, 'egg', '把書轉到後面，雪屋的背後'], ['cream', 0, 'cream', '看天上的雲']],
    2: [['hamburger1', 1, 'hamburger', '把書轉到後面，樹叢的背後'], ['hamburger', 3, 'hamburger', '看地上的蘑菇'], ['chicken', 0, 'chicken', '右邊的草地上']],
    3: [['dumpling1', 1, 'dumpling', '右邊的沙地上'], ['dumpling3', 3, 'dumpling', '把書轉到後面，藏寶箱的背後'], ['cake', 0, 'cake', '看水母']],
    4: [['apple1', 1, 'apple', '旗桿的頂端'], ['apple3', 3, 'apple', '把書轉到後面，太空艙的背後'], ['rice', 0, 'rice', '右邊的坑洞裡']],
    5: [['samosa1', 1, 'samosa', '把書轉到後面，桌子的背後'], ['samosa3', 3, 'samosa', '看金字塔'], ['curry', 0, 'curry', '左邊的池塘']] };
  /* 答題回饋（115.12.26 管理者）：說出來的一律英文；答對的獎勵連字也用英文；中文只寫在提示裡，告訴孩子該怎麼答。 */
  const GOOD = ['Great job!', 'You got it!', 'Wow! Well done!'];   /* 和 book-voice/good1～3 一樣 */
  const Y = '答案是 👍 Yes。', N = '答案是 👎 No。';
  const HINT = {
    egg: '蛋可以一顆一顆數：一顆、兩顆、三顆。' + Y, hamburger: '漢堡可以一個一個數：一個、兩個、三個。' + Y, apple: '蘋果可以一顆一顆數：一顆、兩顆、三顆。' + Y,
    noodle: '麵條可以一條一條數：一條、兩條、三條。' + Y, dumpling: '水餃可以一顆一顆數：一顆、兩顆、三顆。' + Y, samosa: '咖哩角可以一個一個數：一個、兩個、三個。' + Y,
    rice: '飯粒又小又多，數不完。' + N, cream: '鮮奶油軟軟的黏在一起，沒辦法一個一個數。' + N, curry: '咖哩像濃湯一樣，沒辦法一個一個數。' + N,
    cake: '蛋糕是切一些來吃，我們說 some cake，不加 s。' + N, fish: '吃的魚肉是一些，我們說 some fish，不加 s。' + N, chicken: '吃的雞肉是一些，我們說 some chicken，不加 s。' + N,
    naan: '烤餅是撕一些來吃，我們說 some naan，不加 s。' + N, many: '可以用手指一個一個數：一個、兩個、三個。' + Y, some: '這麼多、這麼細，數不完。' + N
  };
  /* 故事。每一句 [畫面走到第幾秒才說, 誰說的（空的＝說故事的人）, 聲音檔, 字, 這一句說完以前畫面最多走到第幾秒]。
     畫面的秒數對照 book3d.js 的 play()：1.25 主角說話、3.35 大家嚇一跳、PEEP 的時間 Boxy 偷看、第 6 頁 6.3 秒地震、第 7 頁 1.7 秒掀開紅布。 */
  const TALE = [
    [[1.2, 'all', 'title', 'I want some, too!'], [1.3, '', 's1a', 'Once upon a time, there was a little monkey.'], [1.4, '', 's1b', 'It was the night of the big Diwali party.'], [1.5, '', 's1c', 'But his lunch box was gone!'], [1.6, 'monkey', 'm1', 'Boxy! Where are you?'], [1.7, '', 's1d', 'So the monkey put on his hat, and off he went!']],
    [[0.4, '', 's2a', 'First, he climbed a cold, white mountain.', 0.85], [1.25, 'mouse', 'mouse_rice'], [3.35, 'monkey', 'some_monkey', 'Some?!'], [6.15, 'mouse', 'mouse_yummy', 'Yummy!'], [7.1, '', 's2b', 'Two big eyes looked out of the snow!', 8.2], [8.3, 'monkey', 'm2', 'Who is it?', 8.6]],
    [[0.4, '', 's3a', 'Next, they walked into a deep, green jungle.', 0.85], [1.25, 'monkey', 'monkey_apple'], [3.35, 'mouse', 'some_mouse', 'Some?!'], [4.9, 'monkey', 'monkey_count', 'One, two, three… nine apples!', 7.6], [7.9, '', 's3b', 'Crack! Something moved in the trees.', 9.1], [9.2, 'monkey', 'm3', 'Boxy, is that you?', 9.6]],
    [[0.4, '', 's4a', 'Then they jumped into the big, blue sea.', 0.85], [1.25, 'cat', 'cat_fish'], [3.35, 'monkey', 'some_monkey', 'Some?!'], [4.0, '', 's4b', 'But the fish was too big, and too fast!'], [6.6, 'cat', 'cat_help', 'Help!'], [7.6, '', 's4c', 'Splash! Up, up, up they went!']],
    [[0.4, '', 's5a', 'They flew all the way to the moon!', 0.85], [1.25, 'dog', 'dog_noodle'], [3.35, 'cat', 'some_cat', 'Some?!'], [5.8, 'dog', 'dog_like', 'I like noodles!'], [7.6, '', 's5b', 'But there was no lunch box.', 8.6], [8.7, 'monkey', 'm4', 'I miss you, Boxy.', 9.2]],
    [[0.4, '', 's6a', 'Down, down, down they fell, into the hot desert.', 0.85], [1.25, 'elephant', 'elephant_samosa'], [3.35, 'dog', 'some_dog', 'Some?!'], [4.6, 'elephant', 'elephant_yummy', 'Yummy, yummy!', 6.2], [6.3, '', 's6b', 'Then the ground shook. Boom! Boom! Boom!', 7.4], [7.5, 'dog', 'all_uhoh', 'Uh-oh!'], [8.7, '', 's6c', 'Something was under the cloth!', 9.2]],
    [[0.3, '', 's7a', 'The monkey was scared. But he pulled the cloth away.', 1.55], [2.3, '', 's7b', 'It was Boxy!'], [3.6, 'monkey', 'm5', 'What do you want, Boxy?'], [4.4, 'boxy', 'boxy_too'], [5.6, '', 's7c', 'Boxy was not lost. He was hungry!']],
    [[0.6, '', 's8a', 'So everyone gave Boxy some food.']]
  ];
  const END = [[0, '', 's8b', 'And they all ate together.'], [0, 'boxy', 'boxy_diwali', 'Happy Diwali!'], [0, '', 's8c', 'The end.']];   /* 餵完三樣食物以後 */
  /* 中文對照：照聲音檔的名字查；主句（I want some ___.）和 Some?! 用算的。食物的中文和 Lunch Box Lab 的單字表一樣。 */
  const ZHF = { rice: '米飯', cream: '奶油', egg: '蛋', hamburger: '漢堡', cake: '蛋糕', apple: '蘋果', noodle: '麵', fish: '魚', dumpling: '水餃', chicken: '雞肉', naan: '印度烤餅', curry: '咖哩', samosa: '咖哩角' };
  const ZH = {
    s1a: '很久很久以前，有一隻小猴子。', s1b: '這天晚上，有一場盛大的排燈節派對。', s1c: '可是，他的便當盒不見了！', m1: 'Boxy！你在哪裡？', s1d: '於是，小猴子戴上帽子，出發了！',
    s2a: '首先，他爬上一座又冷又白的山。', mouse_yummy: '好好吃！', s2b: '兩隻大眼睛從雪裡往外看！', m2: '是誰？',
    s3a: '接著，他們走進一座又深又綠的叢林。', monkey_count: '一、二、三……九顆蘋果！', s3b: '喀嚓！樹叢裡有東西在動。', m3: 'Boxy，是你嗎？',
    s4a: '然後，他們跳進又大又藍的海裡。', s4b: '可是，那條魚太大、也太快了！', cat_help: '救命啊！', s4c: '嘩啦！他們一直往上、往上、往上飛！',
    s5a: '他們一路飛到了月球！', dog_like: '我喜歡麵！', s5b: '可是，那裡沒有便當盒。', m4: '我好想你，Boxy。',
    s6a: '他們一直往下、往下、往下掉，掉進炎熱的沙漠。', elephant_yummy: '好吃，好吃！', s6b: '接著，地面搖了起來。轟！轟！轟！', all_uhoh: '糟糕！', s6c: '那塊布的下面有東西！',
    s7a: '小猴子很害怕，可是他還是把布拉開了。', s7b: '是 Boxy！', m5: 'Boxy，你想要什麼？', s7c: 'Boxy 沒有走丟，他是肚子餓了！',
    s8a: '於是，大家都給了 Boxy 一些食物。', s8b: '然後，他們全都一起吃。', boxy_diwali: '排燈節快樂！', s8c: '故事說完了。'
  };
  const zhFood = k => '我想要一些' + ZHF[k] + '。';
  const zhCore = () => { const P = PAGES[page]; return P.food ? zhFood(P.food) : P.end ? (pick ? zhFood(pick) : '我想要一些＿＿。') : '我也想要一些！'; };
  const zhOf = c => ZH[c[2]] || (/^some_/.test(c[2]) ? '這叫一些？！' : isCore(c) ? zhCore() : '');
  let zhOn = true;
  function zhSet(t) { const e = $('zhl'), was = e.hidden; e.textContent = t || ''; e.hidden = !t; if (was !== e.hidden && api) size(); }
  const FACE = { mouse: '🐭', monkey: '🐵', cat: '🐱', dog: '🐶', elephant: '🐘', boxy: '🍱', all: '📖' };
  const art = k => window.CHAR ? window.CHAR(F[k].c || k, { size: 120 }) : '';
  const PAGES = [
    { say: 'too', cover: 1 }, { food: 'rice', who: 'mouse', zh: '老鼠', em: '🏔️🐭' }, { food: 'apple', who: 'monkey', zh: '猴子', em: '🌴🐵' }, { food: 'fish', who: 'cat', zh: '貓', em: '🌊🐱' },
    { food: 'noodle', who: 'dog', zh: '狗', em: '🚀🐶' }, { food: 'samosa', who: 'elephant', zh: '大象', em: '🏜️🐘' }, { say: 'too', who: 'boxy', em: '🍱' }, { end: 1, who: 'boxy', em: '🍱' }
  ];
  /* 三個層次的提問：指認、單字、句子 */
  const one = (zh, w, s) => [['指認', `請指給我看：${w} 在哪裡？`, '（用手指）'], ['單字', `${zh}拿的是什麼？`, w], ['句子', `${zh}怎麼說？`, s]];
  const HIDE = (zh, w) => ['找一找', `風景裡還藏著哪一種食物？（${zh}）`, w];
  const ASK = [
    [['指認', '桌上有哪些食物？指一個你知道的。', 'rice, apples, fish, noodles, samosas'], ['故事', '小猴子的什麼東西不見了？', 'his lunch box'], ['猜一猜', '書名是「我也要一些！」你猜是誰說的？', '（自由猜，不公布答案）']],
    one('老鼠', 'rice', 'I want some rice.').concat([['想一想', '下的雪是什麼做的？數得出來嗎？要不要加 s？', 'No. rice'], HIDE('看天上的雲', 'cream')]),
    one('猴子', 'apples', 'I want some apples.').concat([['想一想', 'apples 為什麼有 s？', 'Yes, I can count it. apples'], ['猜一猜', '樹叢裡是誰在動？', '（自由猜）'], HIDE('看地上的蘑菇', 'hamburgers')]),
    one('貓', 'fish', 'I want some fish.').concat([HIDE('看水母', 'cake'), ['故事', '魚太大、太快了！貓說什麼？', 'Help!'], ['猜一猜', '藏寶箱剛剛是不是偷看了我們一眼？', '（先不說破）']]),
    one('狗', 'noodles', 'I want some noodles.').concat([HIDE('看月亮', 'dumplings'), ['故事', '小猴子說 I miss you, Boxy. 他的心情怎麼樣？', '（用中文說也可以）'], ['猜一猜', '雪屋、樹叢、藏寶箱、太空艙，有哪裡一樣？', '（都有一雙眼睛，自由猜）']]),
    one('大象', 'samosas', 'I want some samosas.').concat([HIDE('看太陽、飛毯、池塘、仙人掌', 'eggs, naan, curry, chicken'), ['猜一猜', '紅布下面的東西在動。接下來誰會說話？', '（停在這裡，留懸念）']]),
    [['指認', '一路上躲著的是誰？指給我看。', 'Boxy'], ['句子', 'Boxy 怎麼說？', 'I want some, too!'], ['故事', '小猴子很害怕，他還是做了什麼？', 'He pulled the cloth away.'], ['想一想', 'Boxy 是走丟了嗎？他為什麼跟著大家？', 'He was hungry!']],
    [['句子', '你想給 Boxy 什麼？先說整句，再按食物。', 'I want some ___.'], ['想一想', '你選的食物數得出來嗎？要不要加 s？', 'cake／eggs'], ['留一題', '換你畫一頁：誰、在哪裡、要什麼？', 'I want some ___.']]
  ];

  let CH = null, chTry = false, nYes = 0;   /* 立體的答題回饋（book-cheer.js） */
  let api = null, mode = 'listen', page = 0, open = false, ready = false, fed = 0, pick = null, bubWho = null, bubT = 0;
  const lit = {};

  /* ---------- 聲音：只用一個播放器，iPad 按過「打開繪本」之後就都能播 ---------- */
  const V = new Audio(); V.preload = 'auto'; V.setAttribute('playsinline', '');
  /* 每句話是誰說的，和每個字開始的秒數（I / want / some / 食物） */
  const VOICE = {
    s1a:[0.1,0.34,0.66,0.98,1.62,1.78,1.94,2.1,2.42],s1b:[0.13,0.22,0.38,0.54,0.86,1.06,1.26,1.58,2.14],s1c:[0.16,0.26,0.5,0.82,1.14,1.38],s1d:[0.25,0.3,0.42,0.82,0.98,1.14,1.5,1.94,2.1,2.34,2.5],s2a:[0.13,0.93,1.09,1.49,1.65,2.29,2.61],s2b:[0.12,0.44,0.76,1.24,1.48,1.6,1.72,1.88],s3a:[0.16,0.96,1.16,1.48,1.72,2,2.32,2.72],s3b:[0.14,1.18,1.58,1.9,1.98,2.14],
    s4a:[0.12,0.36,0.76,1.2,1.44,1.64,2.04,2.6],s4b:[0.07,0.23,0.39,0.75,0.95,1.27,1.83,2.11,2.31],s4c:[0.16,1.28,1.68,2.08,2.32,2.48],s5a:[0.08,0.32,0.72,1.04,1.24,1.4,1.52,1.92],s5b:[0.19,0.3,0.5,0.74,0.9,1.42],s6a:[0.14,0.7,1.18,1.58,1.98,2.46,2.7,2.94,3.26],s6b:[0.1,0.34,0.62,0.98,1.79,2.5,3.24],s6c:[0.16,0.68,0.92,1.12,1.48],
    s7a:[0.11,0.27,0.67,0.95,1.95,2.15,2.31,2.59,2.83,3.07],s7b:[0.19,0.34,0.54],s7c:[0.33,0.54,0.82,1.02,1.82,1.98,2.22],s8a:[0.16,0.48,0.96,1.2,1.68,1.92],s8b:[0.06,0.34,0.62,1.02,1.26],s8c:[0.12,0.44],m1:[0.11,1.23,1.55,1.79],m2:[0.18,0.3,0.54],m3:[0.18,1.06,1.3,1.62],m4:[0.13,0.37,0.69,0.93],m5:[0.22,0.34,0.46,0.62,0.86],
    title: [0, 0.25, 0.48, 0.78], mouse_rice: [0.06, 0.25, 0.42, 0.67], monkey_apple: [0.03, 0.17, 0.49, 0.72], cat_fish: [0, 0.21, 0.54, 0.83], dog_noodle: [0.01, 0.28, 0.47, 0.75], elephant_samosa: [0, 0.27, 0.56, 0.78],
    boxy_too: [0.08, 0.26, 0.53, 0.78], boxy_rice: [0.01, 0.16, 0.39, 0.67], boxy_cream: [0, 0.16, 0.41, 0.63], boxy_egg: [0, 0.13, 0.36, 0.6], boxy_hamburger: [0, 0.14, 0.39, 0.58], boxy_cake: [0, 0.15, 0.36, 0.56], boxy_apple: [0.01, 0.17, 0.41, 0.63], boxy_noodle: [0, 0.18, 0.43, 0.66],
    boxy_fish: [0.01, 0.16, 0.41, 0.62], boxy_dumpling: [0.01, 0.18, 0.42, 0.67], boxy_chicken: [0, 0.19, 0.44, 0.67], boxy_naan: [0, 0.18, 0.42, 0.65], boxy_curry: [0, 0.15, 0.38, 0.64], boxy_samosa: [0, 0.16, 0.39, 0.58]
  };
  const blobs = {}, FILES = Object.keys(VOICE).concat(['some_monkey', 'some_mouse', 'some_cat', 'some_dog', 'boxy_diwali', 'count', 'mouse_yummy', 'monkey_count', 'cat_help', 'dog_like', 'elephant_yummy', 'all_uhoh', 'boxy_yummy', 'c_yes', 'c_no', 'c_1', 'c_123', 'cheer1', 'cheer2', 'cheer3', 'good1', 'good2', 'good3', 'again', 'tryagain', 'win'], [].concat(...Object.values(CLUES)).map(c => 'find_' + c[2] + c[1]));
  const src = n => blobs[n] || 'book-voice/' + n + '.mp3';
  function preload() { FILES.forEach(n => fetch('book-voice/' + n + '.mp3').then(r => r.ok ? r.blob() : null).then(b => { if (b) blobs[n] = URL.createObjectURL(b); }).catch(() => { })); }
  let after = null, words = null, playN = 0;
  function play(n, o) {
    o = o || {}; after = o.end || null; words = o.words ? VOICE[n] : null; log.push(n + (o.slow ? ':slow' : ''));
    V.src = src(n); V.defaultPlaybackRate = V.playbackRate = o.slow ? 0.72 : 1; V.preservesPitch = V.webkitPreservesPitch = true;
    const me = ++playN, p = V.play(); if (p) p.catch(() => { setTimeout(() => { if (me === playN && after === o.end && after) ended(); }, 1500); });   /* 瀏覽器不讓它播：等一下照樣往下走，故事不會卡住 */
  }
  const log = [];
  function hush() { playN++; clearTimeout(seqT); if (CH) CH.stop(); $('cheer-flat').hidden = $('cheer-w').hidden = true; after = null; words = null; try { V.pause(); } catch (e) { } mark(-1); }
  const ended = () => { mark(-1); words = null; duck(false); const f = after; after = null; if (f) f(); };
  V.addEventListener('ended', ended); V.addEventListener('error', ended); V.addEventListener('play', () => duck(true)); V.addEventListener('pause', () => duck(false));
  let lineEl = null;
  function mark(i) { if (lineEl) lineEl.classList.toggle('now', i >= 0); const s = $('sent').children; for (let j = 0; j < s.length; j++) s[j].classList.toggle('now', j === i); }
  function tick() { telling(); if (words && !V.paused) { let i = -1; words.forEach((t, j) => { if (V.currentTime >= t) i = j; }); mark(i); } bubble(); }

  let seqT = 0;
  /* 音效：用程式合成，音量比說話小很多 */
  let AC = null, out = null, ambOut = null, ambStop = null, ambK = '', sound = true; const calls = {}, callLog = [];
  /* 情境背景聲：八頁八種（book-voice/amb_*.mp3，音效檔，頭尾接得起來）；檔案沒讀到時用下面程式合成的：雪山的風、叢林的鳥和蟲、海底的泡泡、太空的嗡嗡聲、沙漠的風、院子裡的蟋蟀。說話的時候自動變小聲 */
  const AMB = ['court', 'snow', 'jungle', 'sea', 'space', 'desert', 'sneak', 'party'], ambB = {}, AG = { court: 2 };
  function loadAmb(k) { if (!AC || ambB[k] !== undefined) return; ambB[k] = null; fetch('book-voice/amb_' + k + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(b => b && AC.decodeAudioData(b, d => { ambB[k] = d; if (ambK === k && ambStop) { ambStop(); ambStop = ambStart(k); } }, () => { })).catch(() => { }); }
  let nzB = null; const nz = () => { if (!nzB) { nzB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const x = nzB.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } return nzB; };
  function ambStart(kind) {
    const g = AC.createGain(), t0 = AC.currentTime, nodes = [], tm = []; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(1, t0 + 1.2); g.connect(ambOut);
    if (ambB[kind]) { const s = AC.createBufferSource(), a = AC.createGain(); s.buffer = ambB[kind]; s.loop = true; s.loopStart = 0.1; s.loopEnd = 15.2; a.gain.value = 2.2 * (AG[kind] || 1); s.connect(a); a.connect(g); s.start(); nodes.push(s); }
    const wind = (f, q, lv, rate) => { const s = AC.createBufferSource(), b = AC.createBiquadFilter(), a = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain(), l2 = AC.createOscillator(), l2g = AC.createGain(); s.buffer = nz(); s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; a.gain.value = lv; l.frequency.value = rate; lg.gain.value = f * 0.45; l.connect(lg); lg.connect(b.frequency); l2.frequency.value = rate * 0.63; l2g.gain.value = lv * 0.5; l2.connect(l2g); l2g.connect(a.gain); s.connect(b); b.connect(a); a.connect(g); [s, l, l2].forEach(x => { x.start(); nodes.push(x); }); };
    const drone = (fs, lv) => fs.forEach((f, i) => { const o = AC.createOscillator(), a = AC.createGain(); o.frequency.value = f; a.gain.value = lv / (i + 1); o.connect(a); a.connect(g); o.start(); nodes.push(o); });
    const blip = (f0, f1, d, lv, type) => { const o = AC.createOscillator(), a = AC.createGain(), t = AC.currentTime; o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(lv, t + d * 0.2); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a); a.connect(g); o.start(t); o.stop(t + d + 0.05); };
    const R = Math.random, every = (ms, f) => tm.push(setInterval(() => { if (!document.hidden && R() < 0.6) f(); }, ms)), later = (f, ms) => tm.push(setTimeout(f, ms));
    if (ambB[kind]) kind = '';
    if (kind === 'snow') { wind(520, 0.7, 0.5, 0.11); wind(1400, 1.2, 0.12, 0.07); every(2600, () => blip(2400 + R() * 600, 2300, 0.5, 0.03)); }
    if (kind === 'jungle') { wind(2600, 0.5, 0.08, 0.2); every(520, () => { const f = 1900 + R() * 1700; blip(f, f * (1.15 + R() * 0.3), 0.09, 0.1); if (R() < 0.5) later(() => blip(f * 1.2, f * 0.95, 0.12, 0.09), 130); }); every(1700, () => { for (let i = 0; i < 5; i++) later(() => blip(5200, 5200, 0.04, 0.035), i * 70); }); every(3800, () => { blip(620, 900, 0.16, 0.07); later(() => blip(700, 980, 0.16, 0.07), 220); }); }
    if (kind === 'sea') { wind(170, 0.6, 1.4, 0.09); drone([58], 0.1); every(700, () => { const f = 260 + R() * 500; blip(f, f * 2.2, 0.11, 0.09); }); }
    if (kind === 'space') { drone([55, 82.4, 110.3, 164.6], 0.14); wind(900, 3, 0.03, 0.05); every(1500, () => { const f = [1318, 1568, 1976, 2637][R() * 4 | 0]; blip(f, f, 1.1, 0.035); }); }
    if (kind === 'desert') { wind(880, 0.9, 0.32, 0.13); wind(2300, 1.4, 0.07, 0.21); every(4200, () => blip(1100, 700, 0.5, 0.02, 'triangle')); }
    if (kind === 'court' || kind === 'sneak' || kind === 'party') { every(400, () => { for (let i = 0; i < 3; i++) later(() => blip(4300, 4300, 0.035, 0.03), i * 55); }); drone([146.8, 220], 0.05); every(2200, () => { const f = [587, 659, 784, 880][R() * 4 | 0]; blip(f, f, 0.9, 0.03, 'triangle'); }); }
    return () => { const t = AC.currentTime; try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8); } catch (e) { } tm.forEach(x => { clearInterval(x); clearTimeout(x); }); setTimeout(() => { nodes.forEach(x => { try { x.stop(); } catch (e) { } }); try { g.disconnect(); } catch (e) { } }, 900); };
  }
  function amb(p) { const k = sound && open ? AMB[p] : ''; if (k === ambK) return; if (ambStop) ambStop(); ambStop = null; ambK = k; if (k && AC) { ambStop = ambStart(k); loadAmb(k); if (AMB[p + 1]) loadAmb(AMB[p + 1]); } }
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
    bell() { [1047, 1568, 2093].forEach((f, i) => tone(f, f, 0.9, i * 0.05, 'sine', 0.35)); }, no() { tone(300, 210, 0.25, 0, 'triangle', 0.4); }, hmm() { tone(392, 392, 0.2, 0, 'triangle', 0.45); tone(330, 311, 0.34, 0.22, 'triangle', 0.45); }, wob() { [0, 1, 2, 3].forEach(i => tone(520 - i * 70, 300 - i * 40, 0.16, i * 0.13, 'triangle', 0.45)); }, tick() { tone(880, 1320, 0.09, 0, 'sine', 0.35); }, boom() { for (let i = 0; i < 6; i++) { noise(0.7, 1400, 160, 0.8, i * 0.42); tone(900 + i * 120, 2200, 0.2, i * 0.42, 'sine', 0.12); } }
  };

  /* ---------- 句子 ---------- */
  const sp = (t, c) => `<span${c ? ` class="${c}"` : ''}>${t}</span>`;
  const word = k => F[k].n ? `${F[k].say.slice(0, -1)}<b>s</b>` : F[k].say;
  function line(k, blank) {
    const end = blank ? sp(k ? `<i class="blank" aria-label="空格">${art(k)}</i>` : '<i class="blank" aria-label="空格"></i>') : sp(word(k) + '.', 'food');
    $('sent').innerHTML = sp('I') + sp('want') + sp('some') + end;
  }
  function lineToo(blank) { $('sent').innerHTML = sp('I') + sp('want') + sp('some,') + (blank ? sp('<i class="blank" aria-label="空格"></i>') : sp('too!', 'food')); }
  function text(blank) { const P = PAGES[page], c = hunting(); if (c) line(c[2], true); else if (P.food) line(P.food, blank); else if (P.end) line(pick, !pick); else lineToo(blank && !P.cover); zhSet(mode === 'find' ? '' : zhCore()); }

  /* ---------- 對話框 ---------- */
  function show(who, html, sec) { bubWho = who; bubT = performance.now() + sec * 1000; $('bub').innerHTML = html; $('bub').hidden = false; bubble(); }
  function bubble() {
    const b = $('bub'); if (b.hidden) return; if (performance.now() > bubT || !api || !bubWho) { b.hidden = true; return; }
    const p = api.headAt(bubWho), w = b.offsetWidth, h = b.offsetHeight, x = Math.max(8, Math.min(innerWidth - w - 8, p.x - w / 2)), y = Math.max($('top').getBoundingClientRect().height + 2, p.y - h - 16); b.style.transform = `translate(${x}px,${y}px)`;
  }

  /* ---------- 說故事 ---------- */
  const isCore = c => !c[3] || c[2] === 'title', wordsOf = c => c[3] || (PAGES[page].food ? `I want some ${F[PAGES[page].food].say}.` : 'I want some, too!');
  /* 把一句話放大寫在下面 */
  function write(c) { $('tale').hidden = true; $('sent').hidden = false; lineEl = null; const core = isCore(c); $('line').dataset.who = FACE[c[1]] || ''; $('sent').classList.toggle('nar', !core); if (core) text(false); else { $('sent').innerHTML = c[3].split(' ').map(w => sp(w)).join(''); zhSet(zhOf(c)); } size(); }
  function speak(c, o) {
    o = o || {}; const w = c[1]; if (!o.el) write(c); else { lineEl = o.el; } if (w && w !== 'all' && api) { api.talk(w); if (!o.el) show(w, isCore(c) && PAGES[page].food ? art(PAGES[page].food) : wordsOf(c), 2.2); }
    if (!w && !o.el) $('bub').hidden = true;
    if (c[2] === 's1d' && api.hatOn) api.hatOn(); if (c[2] === 's4c' && api.launch && !o.read) { api.launch(); fx.whoosh(); }
    play(c[2], { words: !o.el, slow: o.slow, end: o.end }); if (o.el) mark(0);
  }
  /* Q＝這一頁說到哪裡。聲音說完、畫面也走到那一秒，才說下一句 */
  let Q = null;
  function tell(p) { Q = { L: TALE[p], i: 0, busy: false, held: false, ok: false, t: 0 }; api.S.cap = Q.L[0][0]; }
  function telling() {
    if (!Q || !open || Q.busy || performance.now() < Q.t || (api.S.phase && api.S.phase !== 'in')) return; const c = Q.L[Q.i]; if (!c) return told(); if (api.S.pt < c[0] - 1e-6) return;
    if (mode === 'say' && !Q.ok && c[2] !== 'title' && isCore(c)) { if (!Q.held) { Q.held = true; $('tale').hidden = true; $('sent').hidden = false; $('sent').classList.remove('nar'); $('line').dataset.who = FACE[c[1]] || ''; text(true); $('reveal').hidden = false; size(); } return; }
    const q = Q, n = q.L[++q.i], open1 = () => { api.S.cap = n ? n[0] : 1e9; }; q.busy = true; if (c[4]) api.S.cap = c[4]; else open1();
    speak(c, { end: () => { if (Q !== q) return; q.busy = false; q.t = performance.now() + (T0 ? 0 : 260); open1(); } });
  }
  let T0 = false;   /* 測試用：句子中間不等 */
  function told() { Q = null; $('bub').hidden = true; api.S.cap = 1e9; if (PAGES[page].end) { $('line').dataset.who = ''; $('sent').classList.remove('nar'); $('tray').hidden = false; text(true); } else { page_(); if (api.leave) api.leave(); } setReady(true); size(); }
  /* 這一頁的每一句都列出來，點一句唸一句 */
  function page_() {
    const L = TALE[page].concat(PAGES[page].end ? END : []), e = $('tale'); lineEl = null; $('line').dataset.who = ''; $('sent').hidden = true; zhSet(''); e.hidden = false; $('acts').hidden = false; $('again').hidden = $('slow').hidden = false;
    e.innerHTML = L.map((c, i) => `<button type="button" class="${isCore(c) ? 'core' : ''}" data-i="${i}"><span class="ten">${c[1] && c[1] !== 'all' ? FACE[c[1]] + ' ' : ''}${isCore(c) && PAGES[page].food ? 'I want some <span class="food">' + word(PAGES[page].food) + '.</span>' : wordsOf(c)}</span><span class="tzh" lang="zh-Hant">${zhOf(c)}</span></button>`).join(' ');
    e.querySelectorAll('button').forEach(b => b.onclick = () => { hush(); speak(L[+b.dataset.i], { el: b }); }); size();
  }
  /* 一句接一句唸（慢慢聽、最後的結尾） */
  function read(L, slow, done) { let i = 0; const next = () => { const c = L[i++]; if (!c) return done && done(); speak(c, { slow, read: 1, end: () => { seqT = setTimeout(next, T0 ? 0 : slow ? 450 : 250); } }); }; next(); }

  /* ---------- 一頁 ---------- */
  function sentence(slow, cb) {
    const P = PAGES[page], k = P.food || (P.end ? pick : null); if (P.end && !k) return;
    text(false); if (P.who && api) api.talk(P.who); if (P.who && k) show(P.who, art(k), 1.9);
    play(P.food ? P.who + '_' + k : k ? 'boxy_' + k : P.cover ? 'title' : 'boxy_too', { words: 1, slow, end: cb });
  }
  const hunting = () => mode === 'find' && open ? GM.target(page) : null;
  function setReady(v) { ready = v; document.querySelector('button[data-mode=find]').classList.toggle('invite', v && mode !== 'find' && page >= 1 && page <= 5); $('next').classList.toggle('nudge', v && page < 7 && !hunting()); if (api) api.hint(v && mode === 'find' && !lit[page] && !CLUES[page]); }
  function enter(p) {
    page = p; hush(); GM.stop(); $('bub').hidden = true; $('count').hidden = true; setReady(false); pick = null; fed = 0; document.body.dataset.page = p; amb(p); clue(); cueOff(); if (api.front) api.front();
    $('tale').hidden = true; $('sent').hidden = false; $('sent').classList.remove('nar'); $('line').dataset.who = ''; $('reveal').hidden = true; $('again').hidden = $('slow').hidden = true; $('tray').hidden = !(PAGES[p].end && mode === 'find');
    if (mode === 'find') { Q = null; api.S.cap = 1e9; text(false); } else { $('sent').innerHTML = ''; zhSet(''); tell(p); } [...$('tray').children].forEach(b => b.classList.remove('used'));
    $('prev').disabled = p === 0; $('next').disabled = p === 7; $('pg').textContent = (p + 1) + ' / 8'; if (!$('ask').hidden) ask(); size();
    try { history.replaceState(null, '', '?p=' + (p + 1) + (mode === 'listen' ? '' : '&m=' + mode)); } catch (e) { }
  }
  function event(n) {
    if (!open) return; const P = PAGES[page];
    /* 抓寶：不講故事，一翻到這一頁就跳出線索 */
    if (mode === 'find' && CLUES[page]) { if (n === 'say' || (n === 'ready' && !ready)) { setReady(true); if (hunting()) clue(true); } else if (n === 'call' && P.who) call(P.who); return; }
    /* 故事的句子由 telling() 說；這裡只有音效 */
    if (n === 'take') fx.whoosh(); if (n === 'grow') fx.grow(); if (n === 'some') fx.pop(3);
    if (n === 'peek') { fx.pop(0); fx.pop(5); }
    if (n === 'rumble') fx.rumble(); if (n === 'reveal') fx.reveal();
    if (n === 'call' && P.who && P.who !== 'boxy') call(P.who);
    if (n === 'ready' && mode === 'find') setReady(true);
  }
  function reveal() { if (!Q || !Q.held || Q.ok) return; Q.ok = true; $('reveal').hidden = true; }
  function goto(n) { if (!open || n < 0 || n > 7) return; if (api.goto(n) && !api.flat) { hush(); GM.stop(); $('bub').hidden = true; $('count').hidden = true; $('clues').hidden = true; setReady(false); Q = null; } }
  function go(d) { if (GM.S.on && GM.all() && !GM.S.won) { hush(); GM.stop(); $('count').hidden = true; GM.win(); return; } goto(page + d); }
  function setMode(m, quiet) {
    mode = m; hush(); GM.stop(); document.body.dataset.mode = m; document.querySelectorAll('[data-mode]').forEach(b => { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.mode === m)); });
    $('slots').hidden = m !== 'find'; if (api && api.S) api.S.free = m === 'find'; if (m !== 'find' && api && api.front) api.front(); if (m === 'find' && open) loadCheer(); clue(); cueOff(); if (!quiet && api && open) api.goto(page, true); size();
  }
  function again(slow) { if (!open || !ready) return; hush(); if (slow) { const L = TALE[page].concat(PAGES[page].end ? END : []); read(L, true, page_); return; } setReady(false); $('tale').hidden = true; api.replay(); enter(page); }

  /* 找一找：這一頁的寶物還沒抓到時，要先把線索說的東西找出來；抓到以後點什麼都問 Can you count it? */
  function tap(o) {
    if (open && mode !== 'find' && ready && o.type === 'who' && o.id === 'monkey' && page < 7) { fx.pop(3); go(1); return; }   /* 小猴子在前面等：點他就一起往前走 */
    if (!open || mode !== 'find' || GM.S.on) return; const P = PAGES[page], c = hunting(); cueOff();
    if (o.type === 'diya') { if (!lit[page] && !CLUES[page]) light(); return; }
    if (!ready) return; if (GM.S.lost) { retry(); return; }
    if (c && o.id === c[0]) { fx.reveal(); $('toast').hidden = true; return count(o.id, o, c); }
    if (o.type === 'boxy') { api.bounce('boxy'); fx.pop(2); if (P.who === 'boxy') sentence(false); return; }
    if (o.type === 'cloth') { fx.pop(0); return; }
    if (o.type === 'who') { if (api.bounce) api.bounce(o.id); call(o.id); }
    if (c) { $('count').hidden = true; fx.pop(0); const w = label(o.type === 'food' ? o.id || P.food : o.id, o); if (w) toast(w, 1); sayClue(); return; }   /* 不是要找的：告訴他這是什麼，再說一次線索 */
    if (o.type === 'food') return count(o.id || P.food, o);
    if (o.type === 'who' || o.type === 'extra' || o.type === 'thing') count(o.id, o);
  }
  const foodOf = id => F[id] ? id : F[String(id).replace(/\d+$/, '')] ? String(id).replace(/\d+$/, '') : null;
  function label(id, o) { const k = foodOf(id), w = k ? (F[k].n ? [stem(k), F[k].say] : [F[k].say]) : T[id]; if (!w) return ''; const n = api.groupN ? api.groupN(o.type, o.id) : 0; return (k ? '' : EMO[id] + ' ') + (w.length < 2 ? 'some ' + w[0] : n === 1 ? '1 ' + w[0] : n > 1 ? n + ' ' + w[1] : w[1]); }
  function light() { lit[page] = 1; api.light(page); fx.bell(); api.hint(false); }
  let toastT = 0; function toast(t, en) { const e = $('toast'); e.textContent = t; e.lang = en ? 'en' : 'zh-Hant'; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 3200); }
  /* 線索牌：一次一個。剛跳出來時很大，再縮回上面；點它再聽一次，並看中文的位置提示 */
  const stem = k => F[k].n ? F[k].say.slice(0, -1) : F[k].say;
  function clue(pop) {
    const c = hunting(), e = $('clues'); e.hidden = !c || !ready; if (e.hidden) { e.innerHTML = ''; return; } const [, n, k, h] = c;
    e.innerHTML = `<button type="button" class="clue" lang="en" aria-describedby="cl-h"><i>${art(k)}</i><span>Find ${n === 1 ? '1 ' + stem(k) : n ? n + ' ' + stem(k) + '<u>s</u>' : 'some ' + F[k].say}!</span></button><span id="cl-h" class="sr">按一下看提示</span>`;
    const b = e.firstChild; b.onclick = () => { if (GM.S.on) return; sayClue(); toast('💡 ' + h); }; size(); if (!pop) return;
    b.classList.add('new'); fx.pop(4); sayClue();
  }
  function sayClue() { const c = hunting(); if (c && ready) { hush(); play('find_' + c[2] + c[1]); const b = $('clues').firstChild; if (b && !b.classList.contains('new')) { b.classList.remove('ping'); void b.offsetWidth; b.classList.add('ping'); } } }
  function retry() { GM.back(); hush(); $('count').hidden = true; if (api.redraw) api.redraw(); text(); clue(true); size(); }
  const GM = window.BookGame({ $, art, fx, play, CLUES, CH: () => CH, page: () => page, goto, sayClue, clue: () => clue(), party: () => api.party(), quiet() { hush(); $('count').hidden = true; $('bub').hidden = true; $('toast').hidden = true; cueOff(); }, reset() { Object.keys(lit).forEach(p => { if (CLUES[p]) delete lit[p]; }); if (api.setLit) api.setLit(lit); } });
  /* id＝食物或東西的名字；o＝被點到的那一個（沒有就只看字）；tr＝這是這一頁的寶物 */
  function count(id, o, tr) {
    o = o || { type: 'food', id }; const k = foodOf(id), w = k ? null : T[id]; if (!k && !w) return;
    const here = page, yes = k ? !!F[k].n : w.length > 1, c = $('count'), pic = k ? art(k) : `<em>${EMO[id]}</em>`; hush(); $('bub').hidden = true; play('count'); c.hidden = false;
    c.innerHTML = `<i class="pic">${pic}</i><span lang="en">Can you count it?</span><button type="button" class="b" data-y="1" lang="en">👍 Yes</button><button type="button" class="b" data-y="0" lang="en">👎 No</button>`; size();
    c.querySelectorAll('button').forEach(b => b.onclick = () => {
      const old = c.querySelector('.zh'); if (old) old.remove();
      if (+b.dataset.y !== (yes ? 1 : 0)) {   /* 答錯：小燈泡想一想，中文提示，另一個答案還可以按 */
        hush(); const hint = HINT[k || (yes ? 'many' : 'some')];
        if (tr) {   /* 答錯就抓不到：寶物跑走，換一個線索再找 */
          GM.escape(page); $('clues').hidden = true; c.innerHTML = `<p class="zh" role="status">${badge('no', 0)}<span>${hint}<br>寶物跑走了，再找一次！</span></p><button type="button" class="b gold" lang="en">🔎 Try again</button>`; c.querySelector('button').onclick = retry; size(); cheer('no', 0); fx.hmm(); seqT = setTimeout(() => play('tryagain'), 650); return;
        }
        b.disabled = true; c.insertAdjacentHTML('beforeend', `<p class="zh" role="status">${badge('no', 0)}<span>${hint}</span></p>`); size(); cheer('no', 0); fx.hmm(); seqT = setTimeout(() => play('again'), 650); return;
      }
      const n = Math.min(9, api.groupN ? api.groupN(o.type, id) : 0), one = k ? stem(k) : w[0], many = k ? F[k].say : w[1], who = nYes++ % 3; let h;
      if (!yes) h = `👎 some ${one}<i class="nos" aria-hidden="true"></i>`;
      else if (n === 1) h = `👍 <b class="n">1</b> ${one}`;
      else if (n > 1) h = `👍 <b class="n">${n}</b> ${many.slice(0, -1)}<b>s</b>`;
      else h = `👍 ${one} + <b>s</b> = ${many.slice(0, -1)}<b>s</b>`;
      hush(); c.innerHTML = `${badge('yes', who)}<i class="pic">${pic}</i><span class="rule${yes ? '' : ' no'}" lang="en">${h}</span>`; size();
      const show1 = () => { const m = api.count ? api.count(o.type, id, yes) : 0; if (!yes) fx.wob(); else for (let i = 0; i < m; i++) setTimeout(() => fx.pop(i), i * 420); };
      /* 歡呼 → Great job! → 回答，場景裡數給他看 → 躲著的 Boxy 說整句 */
      const boxy = () => { const fin = () => { if (tr) GM.stow(here); else text(false); }; if (!k || (n === 1 && !tr)) { fin(); return; } line(k); if (!tr) show('boxy', art(k), 2); play('boxy_' + k, { words: 1, end: fin }); };
      const answer = () => play(yes ? 'c_yes' : 'c_no', { end: () => { if (yes && (n === 1 || n === 3)) { play(n === 1 ? 'c_1' : 'c_123', { end: boxy }); } else boxy(); } });
      if (tr) { $('clues').hidden = true; light(); GM.caught(page, k); } cheer('yes', who, tr); api.bounce && ['mouse', 'monkey', 'cat', 'dog', 'elephant'].forEach(x => api.bounce(x)); fx.bell(); play('cheer' + (who + 1), { end: () => play('good' + (who + 1), { end: () => { show1(); answer(); } }) });
    });
  }
  /* 答題框裡留一個小徽章 */
  const badge = (kind, who) => CH ? `<img class="bdg" src="${CH.pics[kind + who]}" alt="">` : `<i class="bdg" aria-hidden="true">${kind === 'yes' ? '🌟' : '💡'}</i>`;
  /* 立體符號放在答題框上方看得到的地方 */
  let cwT = 0;
  function cheer(kind, who, tr) {
    const top = $('panel').getBoundingClientRect().top, size = Math.round(Math.min(innerWidth * 0.98, Math.max(230, top * 1.02), 900)), box = { x: innerWidth / 2, y: Math.max(size / 2, top - size / 2 + 6), size };
    const w = $('cheer-w'); clearTimeout(cwT); w.hidden = kind !== 'yes'; if (kind === 'yes') { w.textContent = GOOD[who]; w.style.top = Math.min(top - 14, box.y + size * 0.42) + 'px'; w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); cwT = setTimeout(() => { w.hidden = true; }, 2900); }
    if (tr && CH) return;   /* 抓到寶物：立體寶物由 book-game.js 放出來 */
    if (CH) { CH.play(kind, who, box); return; } const e = $('cheer-flat'); e.textContent = kind === 'yes' ? '🌟' : '💡'; e.style.fontSize = size * 0.5 + 'px'; e.style.top = box.y + 'px'; e.hidden = false; setTimeout(() => { e.hidden = true; }, 2000);
  }
  function loadCheer() { if (chTry) return; chTry = true; import(new URL('book-cheer.js', document.baseURI).href).then(m => { CH = m.create($('cheer')); GM.paint(GM.S.on ? page : 0); }).catch(() => { }); }

  /* 第 8 頁：孩子說整句，選食物給 Boxy */
  function feed(k, b) { pick = k; b.classList.add('used'); fed++; api.feed(k); fx.whoosh(); const n = fed; sentence(false, () => { fx.pop(4); if (n === 3) { api.party(); fx.boom(); if (mode === 'find') { play('boxy_diwali'); show('boxy', 'Happy Diwali!', 3); } else { $('tray').hidden = true; read(END, false, page_); } } else { play('boxy_yummy'); show('boxy', 'Yummy!', 1.5); } }); }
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
  function size() { const u = scale(), th = $('top').getBoundingClientRect().height / u; $('hud').style.top = th + 'px'; $('toast').style.top = (th + ($('clues').hidden ? 6 : $('hud').getBoundingClientRect().height / u + 8)) + 'px'; if (!api) return; const t = $('top').getBoundingClientRect().height, b = innerHeight - $('panel').getBoundingClientRect().top; open ? api.resize(innerWidth, innerHeight, b + 4, t - 12) : api.resize(innerWidth, innerHeight, innerHeight * 0.3, 0); }
  addEventListener('resize', size); if (window.ResizeObserver) new ResizeObserver(size).observe($('panel'));

  /* 小手：沒有人點的時候，自己找一樣東西點一下示範；一有人碰畫面就躲起來 */
  let cueT = 0, lastTouch = 0;
  function cueOff() { lastTouch = performance.now(); const h = $('hand'); h.hidden = true; h.classList.remove('tap'); }
  function cue() {
    if (!open || mode !== 'find' || GM.S.on || !ready || !api.cue || !$('count').hidden || !$('veil').hidden || document.hidden) return null; const h = $('hand'), t = hunting(); let c;
    if (t) {   /* 抓寶：找了一陣子還沒找到，才指出在哪裡；在背面就指「轉過去」的按鈕 */
      c = ['extra', 'thing'].map(y => api.spot(y, t[0])).find(x => x && x.seen); if (!c) { const r = $('rr').getBoundingClientRect(); c = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    } else c = api.cue(); if (!c) return null; h.hidden = false; h.style.transform = `translate(${c.x}px,${c.y}px)`; h.classList.remove('tap'); void h.offsetWidth; h.classList.add('tap'); setTimeout(() => { if (!h.hidden && api.count && !t) { api.count(c.type, c.id, true, true); fx.pop(1); } }, 650); return c;
  }
  setInterval(() => { if (performance.now() - lastTouch > (hunting() ? 12000 : 4500) && performance.now() - cueT > 2800) { cueT = performance.now(); cue(); } }, 400);
  addEventListener('pointerdown', cueOff, true);
  $('rl').onclick = () => api.turn && api.turn(-1); $('rr').onclick = () => api.turn && api.turn(1); $('tour').onclick = () => { if (api.tour) $('tour').setAttribute('aria-pressed', String(api.tour())); };
  $('snd').onclick = () => { sound = !sound; $('snd').textContent = sound ? '🔊' : '🔇'; $('snd').setAttribute('aria-label', sound ? '背景聲：開' : '背景聲：關'); amb(page); };
  $('prev').onclick = () => go(-1); $('next').onclick = () => go(1); $('again').onclick = () => again(false); $('slow').onclick = () => again(true); $('reveal').onclick = reveal;
  $('zhb').onclick = () => { zhOn = !zhOn; document.body.classList.toggle('nozh', !zhOn); $('zhb').setAttribute('aria-pressed', String(zhOn)); size(); };
  document.querySelectorAll('button[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest('input,textarea'))) return; const k = e.key, onB = e.target.tagName === 'BUTTON' || e.target.tagName === 'A';
    if (!open) return; if (!$('win').hidden) { if (k === 'Escape') GM.close(); return; } if (k === 'Escape' && !$('veil').hidden && !GM.S.on) { $('veil').click(); return; } if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !onB)) { e.preventDefault(); Q && Q.held && !Q.ok ? reveal() : go(1); } else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(-1); }
    else if (/^r$/i.test(k)) again(false); else if (/^t$/i.test(k)) $('ask-b').click(); else if (/^[123]$/.test(k)) setMode(['listen', 'say', 'find'][k - 1]); else if (k === ',' || k === '[') $('rl').click(); else if (k === '.' || k === ']') $('rr').click(); else if (/^o$/i.test(k)) $('tour').click(); else if (k === 'Escape') drawer('', false);
  });

  /* ---------- 沒有 3D 的裝置：同一個故事，平面圖 ---------- */
  function flat(host) {
    const S = { page: 0, lit: {}, manual: false, pt: 1e8 }; let ts = []; const el = document.createElement('div'); el.className = 'flat'; host.innerHTML = ''; host.appendChild(el);
    const clear = () => { ts.forEach(clearTimeout); ts = []; }, at = (n, s) => ts.push(setTimeout(() => event(n), s * 1000));
    const run = () => { clear(); const P = PAGES[S.page]; el.innerHTML = P.food ? `<span class="who">${P.em}</span>${art(P.food)}` : `<span class="who">${P.em || '🪔'}</span>`; hide(); at('ready', S.page && P.food ? 4 : 2.5); };
    const hide = () => { const c = hunting(), o = el.querySelector('.hid'); if (o) o.remove(); if (c) el.insertAdjacentHTML('beforeend', `<span class="hid">${art(c[2]).repeat(c[1] || 1)}</span>`); };
    el.onclick = e => tap(e.target.closest('.hid') ? { type: 'extra', id: hunting() ? hunting()[0] : '' } : e.target.closest('svg') ? { type: 'food' } : { type: 'who', id: PAGES[S.page].who });
    return { S, flat: true, goto(p, i) { if (p === S.page && !i) return false; S.page = p; enter(p); run(); return true; }, replay: run, bounce() { }, talk() { }, light(p) { S.lit[p] = 1; }, redraw: hide, hint() { }, feed() { }, party() { }, headAt() { return { x: innerWidth / 2, y: 180 }; }, resize() { } };
  }

  /* ---------- 開始 ---------- */
  $('defs').innerHTML = art('rice');   /* 食物圖共用的漸層放在一個不會隱藏的地方，藏起來時別張圖才不會變空白 */
  const first = Math.max(0, Math.min(7, (parseInt(q.get('p'), 10) || 1) - 1)), m0 = q.get('m');
  document.body.classList.add('closed'); setMode(['listen', 'say', 'find'].includes(m0) ? m0 : 'listen', true); preload();
  const cb = { event, page: p => { if (open) enter(p); }, flip: () => fx.flip(), tap, frame: tick };
  const boot = import(new URL('book3d.js', document.baseURI).href).then(m => { api = m.create($('stage'), cb); api.S.free = mode === 'find'; if (first && !open) api.goto(first, true); })
    .catch(e => { if (window.console) console.warn('改用平面圖：' + e.message); api = flat($('stage')); setInterval(tick, 60); }).then(() => { size(); window.BOOK.api = api; window.BOOK.loaded = true; });
  $('go').onclick = () => {
    ac(); if (AC && AC.state === 'suspended') AC.resume(); loadCalls();
    /* iPad：在按下的當下就讓播放器出聲一次，之後才能自己播 */
    V.src = src('count'); V.muted = true; const u = V.play(); if (u) u.then(() => { V.pause(); V.muted = false; }).catch(() => { V.muted = false; }); else V.muted = false;
    $('go').disabled = true;
    boot.then(() => { open = true; document.body.classList.remove('closed'); $('start').hidden = true; api.goto(first, true); amb(first); clue(); size(); if (mode === 'find') loadCheer(); $('next').focus({ preventScroll: true }); });
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); else if (Q && Q.busy) { Q.i--; Q.busy = false; }   if (AC) try { document.hidden ? AC.suspend() : open && AC.resume(); } catch (e) { } });
  cueOff();
  window.BOOK = { V, log, TALE, END, ZH, zhOf, tick, set quick(v) { T0 = v; }, get told() { return !Q; }, F, PAGES, get page() { return page; }, get mode() { return mode; }, get ready() { return ready; }, lit, callLog, CLUES, T, tap, event, go, setMode, cue, count, hunting, get amb() { return ambK; }, get cheer() { return CH; }, HINT, GOOD, game: GM, feed: k => $('tray').querySelector(`[data-f="${k}"]`).click() };
})();
