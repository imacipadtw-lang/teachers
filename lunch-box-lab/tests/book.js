/* 立體繪本 book.html（115.12.23）
 *   node book.js [圖檔資料夾]      （自己開一個小網站，不用先開伺服器；給了資料夾就存畫面）
 * 1. 故事（book.js 的 TALE）8 頁走完：每一句都有字、有聲音檔，照順序說；整頁說完，每一句都列出來、可以再點；主句的食物只在這一節課的 13 個字內。
 * 2. 聽故事：點小猴子就到下一頁，其他東西不能點；一起唸會停住等孩子說；找一找＝抓寶：線索 → 找到 → Can you count it? → 答對才有立體寶物（可以轉）、
 *    飛進五個空格、自動翻頁；答錯抓不到、有中文提示、換一個線索；五頁抓滿 YOU WIN!；不答也能翻頁。書可以轉一整圈。
 *    中文對照：正在唸的那一句、整頁列出來的每一句下面都有中文；「中文」鈕可以收起來；找一找不寫中文。
 * 3. 一頁一個畫面：筆電、iPad 橫放和直放、手機、1080p 到 4K 的大螢幕都不捲動、上下兩條不重疊、句子不超出；大螢幕整體放大。
 * 4. 打開和看完都不寫 localStorage；沒有 3D 的裝置改用平面圖也走得完。 */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const DIR = path.resolve(__dirname, '..'), OUT = process.argv[2], ONLY = process.env.ONLY;   /* ONLY=size：只測大小和沒有 3D */
let bad = 0; const check = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png' };
const BOOK_T = k => /^[1-5](rice|mountain|tree|snowman|grass|butterfly|sand|rock|seaweed|star|flag|samosa3|egg1|egg3|hamburger1|chicken|dumpling1|dumpling3|apple1|apple3|samosa1)$/.test(k);
const CJK = /[\u4e00-\u9fff]/;
const COUNT = { rice: 0, apple: 1, fish: 0, noodle: 1, samosa: 1 }, SENT = ['I want some, too!', 'I want some rice.', 'I want some apples.', 'I want some fish.', 'I want some noodles.', 'I want some samosas.', 'I want some, too!'];

(async () => {
  const srv = http.createServer((r, s) => { const f = path.join(DIR, decodeURIComponent(r.url.split('?')[0])); if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = 'http://localhost:' + srv.address().port + '/book.html';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }), errs = [];
  const load = async (w, h, qs) => {
    const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); await p.route(/fonts\.g/, r => r.abort());
    p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
    await p.goto(base + (qs || '')); await p.waitForFunction('window.BOOK&&BOOK.loaded', { timeout: 40000 });
    await p.evaluate(() => { const B = BOOK.api; if (B.flat) return; B.S.manual = true; BOOK.quick = true; window.step = s => { for (let i = 0; i < s * 20; i++) { B.update(0.05); BOOK.tick(); } }; window.fin = () => BOOK.V.dispatchEvent(new Event('ended'));
      /* 把這一頁的故事說完；回傳每一句說的時候畫面上的字 */
      window.story = () => { const o = []; let n = BOOK.log.length; for (let i = 0; i < 900 && !BOOK.ready; i++) { step(0.05); if (BOOK.log.length > n) { n = BOOK.log.length; o.push([...document.querySelector('#sent').children].map(x => x.textContent).join(' ')); const z = document.querySelector('#zhl'); (window.ZHL = window.ZHL || []).push(z.hidden || !z.offsetHeight ? '' : z.textContent); step(0.5); fin(); } } return o; }; window.turn = d => { BOOK.go(d); step(1.5); }; }); return p;
  };
  const shot = async (p, n) => { if (!OUT) return; await p.evaluate(() => new Promise(r => requestAnimationFrame(() => { BOOK.api.render(); requestAnimationFrame(r); }))); await p.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 85 }); };
  const sent = p => p.$eval('#sent', e => [...e.children].map(x => x.textContent).join(' '));
  const fit = (p, w) => p.evaluate(() => {
    const r = s => document.querySelector(s).getBoundingClientRect(), t = r('#top'), m = r('#panel'), l = r('#line'), d = document.scrollingElement, out = [];
    if (d.scrollHeight > innerHeight + 1 || d.scrollWidth > innerWidth + 1) out.push('scroll'); if (t.bottom > m.top) out.push('bars overlap'); if (l.left < 0 || l.right > innerWidth) out.push('sentence out'); if (m.bottom > innerHeight) out.push('panel out');
    const v = [...document.querySelectorAll('#top .b,#slots button,#clues button,#panel button')].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map(e => [e, e.getBoundingClientRect()]).filter(x => x[1].width);
    v.forEach(([e, a]) => { if (a.left < -1 || a.right > innerWidth + 1) out.push('off: ' + e.textContent); if (a.height < 34) out.push('small: ' + (e.id || e.textContent || e.dataset.f) + a.height); }); for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { const a = v[i][1], c = v[j][1]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) out.push('overlap: ' + v[i][0].textContent + '|' + v[j][0].textContent); }
    return [...new Set(out)];
  });

  /* 聽故事 */
  let p = await load(1288, 622); const TALE = await p.evaluate(() => BOOK.TALE.map((L, i) => L.map(c => [c[2], c[3], c[1]]))), END = await p.evaluate(() => BOOK.END.map(c => c[2])), mp3 = f => fs.existsSync(path.join(DIR, 'book-voice', f + '.mp3'));
  if (ONLY !== 'size') { await shot(p, 'start');
  await p.click('#go'); await p.waitForFunction(() => document.querySelector('#start').hidden);
  check(TALE.length === 8 && TALE.flat().map(c => c[0]).concat(END).every(mp3), '故事每一句都有聲音檔');
  for (let i = 0; i <= 6; i++) {
    if (i) { await p.evaluate(() => { BOOK.log.length = 0; turn(1); }); await shot(p, 'l' + i + 'a'); }
    const said = await p.evaluate(() => story()), log = await p.evaluate(() => BOOK.log.join()), want = TALE[i].map(c => c[1] || SENT[i]), list = await p.$$eval('#tale button .ten', x => x.map(e => e.textContent.replace(/^[^A-Za-z]+/, ''))), zhs = await p.evaluate(() => [[...document.querySelectorAll('#tale button')].map(b => { const z = b.querySelector('.tzh'); return z && z.offsetHeight ? z.textContent : ''; }), ZHL.splice(0), BOOK.TALE[BOOK.page].map(c => BOOK.zhOf(c))]);
    check(await p.evaluate(() => BOOK.page) === i && log.endsWith(TALE[i].map(c => c[0]).join()) && said.slice(-want.length).join('|') === want.join('|'), `第 ${i + 1} 頁：一句一句說，字和聲音一樣 ${log}`);
    check(list.join('|') === want.join('|') && want.includes(SENT[i]), `第 ${i + 1} 頁：說完，${list.length} 句都列出來`);
    check(zhs[0].length === want.length && zhs[0].every(z => CJK.test(z)) && zhs[0].join('|') === zhs[2].join('|') && zhs[1].slice(-want.length).join('|') === zhs[2].join('|') && !zhs[0].some(z => /[A-Za-z]/.test(z.replace(/Boxy/g, ''))), `第 ${i + 1} 頁：唸的時候、列出來的每一句下面都有中文 ${zhs[0].join(' ')}`); await p.evaluate(() => step(3)); await shot(p, 'l' + i);
  }
  check(await p.evaluate(() => BOOK.callLog.join()) === 'mouse,monkey,cat,dog,elephant' && await p.evaluate(() => BOOK.amb) === 'sneak', '每個動物出場叫一聲；背景聲跟著場景換');
  await p.evaluate(() => { turn(-1); story(); BOOK.log.length = 0; BOOK.tap({ type: 'food' }); BOOK.tap({ type: 'who', id: 'elephant' }); BOOK.tap({ type: 'diya' }); });
  check(await p.evaluate(() => BOOK.page === 5 && BOOK.log.length === 0 && !Object.keys(BOOK.lit).length && document.querySelector('#count').hidden), '聽故事：點別的東西沒有反應');
  await p.click('#tale button:nth-child(2)'); check(await p.evaluate(() => BOOK.log.join()) === TALE[5][1][0], '點哪一句，再唸那一句');
  /* 中文可以收起來 */
  await p.click('#zhb'); check(await p.evaluate(() => document.querySelector('#zhb').getAttribute('aria-pressed') === 'false' && [...document.querySelectorAll('#tale .tzh')].every(z => !z.offsetHeight) && document.querySelectorAll('#tale .ten').length === 7), '按「中文」：中文收起來，英文還在');
  await p.click('#zhb'); check(await p.evaluate(() => document.querySelector('#zhb').getAttribute('aria-pressed') === 'true' && [...document.querySelectorAll('#tale .tzh')].every(z => z.offsetHeight > 8)), '再按一次：中文回來');
  await p.click('#slow'); check(await p.evaluate(() => BOOK.V.playbackRate < 0.8 && BOOK.V.preservesPitch), '慢慢聽：放慢、音高不變');
  /* 結尾：餵 Boxy */
  await p.evaluate(() => { fin(); BOOK.tap({ type: 'who', id: 'monkey' }); step(1.6); }); check(await p.evaluate(() => BOOK.page) === 6, '點小猴子，一起走到下一頁'); await p.evaluate(() => { story(); turn(1); story(); BOOK.log.length = 0; });
  check((await sent(p)).trim() === 'I want some' && await p.$$eval('#tray button', x => x.length) === 13, '第 8 頁：句子留空，13 種食物'); check(await p.$eval('#zhl', e => !e.hidden && e.textContent) === '我想要一些＿＿。', '第 8 頁：中文也留空'); await shot(p, 'l7');
  for (const [k, s] of [['cake', 'cake'], ['egg', 'eggs'], ['curry', 'curry']]) { await p.click(`#tray [data-f="${k}"]`); check(await sent(p) === `I want some ${s}.` && CJK.test(await p.$eval('#zhl', e => e.hidden ? '' : e.textContent)), '餵 Boxy：' + s + ' ' + await p.$eval('#zhl', e => e.textContent)); await p.evaluate(() => { step(0.4); BOOK.V.dispatchEvent(new Event('ended')); }); }
  check(await p.evaluate(() => BOOK.log.join()) === 'boxy_cake,boxy_yummy,boxy_egg,boxy_yummy,boxy_curry,s8b', '餵 Boxy：Yummy!，三樣 → 結尾'); await p.evaluate(() => step(0.9)); await shot(p, 'l7party'); for (let i = 0; i < 3; i++) { await p.waitForTimeout(400); await p.evaluate(() => fin()); } await p.waitForTimeout(300); check((await p.evaluate(() => BOOK.log.join())).endsWith(END.join()) && /So everyone.*Happy Diwali! .*The end\.$/.test(await p.$$eval('#tale .ten', x => x.map(e => e.textContent).join(' ').trim())) && (await p.$$eval('#tale .tzh', x => x.map(e => e.textContent).join(''))) === '於是，大家都給了 Boxy 一些食物。然後，他們全都一起吃。排燈節快樂！故事說完了。', '結尾：They all ate together. Happy Diwali! The end.');
  /* 一起唸 */
  await p.click('[data-mode=say]'); await p.evaluate(() => { BOOK.api.goto(1, true); BOOK.log.length = 0; story(); });
  check(await p.evaluate(() => BOOK.page === 1 && !BOOK.ready && !document.querySelector('#reveal').hidden && document.querySelector('#again').hidden) && !/rice/.test(await sent(p)) && await p.evaluate(() => BOOK.log.join()) === 's2a', '一起唸：說到主句停住等孩子說，字先空著'); check(await p.$eval('#zhl', e => !e.hidden && e.textContent) === '我想要一些米飯。', '一起唸：停住的時候下面有中文'); await shot(p, 's1');
  await p.click('#reveal'); await p.evaluate(() => story()); check(await p.evaluate(() => BOOK.log.join()) === TALE[1].map(c => c[0]).join() && await p.evaluate(() => BOOK.ready), '一起唸：說完才出現食物，故事接下去');
  /* 找一找＝抓寶 */
  const zh = /[\u4e00-\u9fff]/, press = y => p.click(`#count [data-y="${y}"]`), typeOf = id => p.evaluate(id => (BOOK.api.things[BOOK.page] || {})[id] ? 'thing' : 'extra', id), tapT = async () => { const c = await p.evaluate(() => BOOK.hunting()), type = await typeOf(c[0]); await p.evaluate(o => BOOK.tap(o), { type, id: c[0] }); return c; };
  const got = () => p.evaluate(() => Object.keys(BOOK.game.S.got).join()), wait = (f, a) => p.waitForFunction(f, a, { timeout: 40000 });
  await p.click('[data-mode=find]'); await wait('BOOK.cheer'); await p.evaluate(() => { while (BOOK.page > 1) turn(-1); BOOK.log.length = 0; turn(1); step(3); });
  check(await p.$eval('#zhl', e => e.hidden), '找一找：句子下面不寫中文');
  check(await p.$$eval('#slots .slot', x => x.length) === 5 && await p.$$eval('#slots .on', x => x.length) === 0 && await p.evaluate(() => getComputedStyle(document.querySelector('#acts')).display) === 'none', '找一找：上面五個空格');
  check(/Find 3 hamburgers!/.test(await p.textContent('#clues')) && await p.evaluate(() => BOOK.log.join()) === 'find_hamburger3', '一翻到這一頁就跳出一個線索，唸英文'); await shot(p, 'f-clue');
  await p.evaluate(() => BOOK.tap({ type: 'thing', id: 'tree' })); check(await p.textContent('#toast') === '🌲 5 trees' && await p.$eval('#count', e => e.hidden), '點到別的：說出是什麼，再說一次線索'); await p.click('#clues .clue'); check(zh.test(await p.textContent('#toast')), '點線索：中文位置提示');
  await tapT(); check(/Can you count it/.test(await p.textContent('#count')), '找到了：Can you count it?'); await press(0);
  check(await p.evaluate(() => document.querySelector('#count .zh').textContent.includes(BOOK.HINT.hamburger) && /Yes/.test(BOOK.HINT.hamburger) && !document.querySelector('#count [data-y]') && BOOK.cheer.now[0] === 'no') && await got() === '', '答錯：抓不到寶物，中文提示說該怎麼答'); await shot(p, 'f-wrong');
  await wait(() => BOOK.log.includes('tryagain')); await p.click('#count .gold'); check(/Find some chicken!/.test(await p.textContent('#clues')), '再找一次：換一個線索');
  await tapT(); await press(0); check(await got() === '2' && await p.evaluate(() => BOOK.cheer.now.join() === 'hold,chicken' && !document.querySelector('#veil').hidden) && !zh.test(await p.textContent('#count') + await p.textContent('#cheer-w')), '答對：立體寶物跳出來，字都是英文'); await p.waitForTimeout(900); await shot(p, 'f-catch');
  { const c = await p.$eval('#cheer', e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }), y0 = await p.evaluate(() => BOOK.cheer.yaw); await p.mouse.move(c[0] - 150, c[1]); await p.mouse.down(); for (let i = 1; i <= 25; i++) await p.mouse.move(c[0] - 150 + i * 20, c[1]); const y1 = await p.evaluate(() => BOOK.cheer.yaw); await p.mouse.up(); check(y1 - y0 > 6, '拖著寶物可以轉 360 度 ' + (y1 - y0).toFixed(1)); }
  await wait(() => { step(0.1); return BOOK.page === 3 && BOOK.ready; }); check(await p.$$eval('#slots .on img', x => x.length) === 1 && /^find_hamburger3,find_hamburger3,find_hamburger3,count,tryagain,find_chicken0,count,cheer(\d),good\1,c_no,boxy_chicken/.test(await p.evaluate(() => BOOK.log.join())), '寶物飛進空格，自動翻到下一頁 ' + await p.evaluate(() => BOOK.log.join()));
  await p.click('#slots .on'); check(await p.evaluate(() => BOOK.cheer.now[0] === 'hold' && !document.querySelector('#veil').hidden), '點空格裡的寶物，可以再拿出來轉'); await p.click('#veil', { position: { x: 30, y: 300 } }); check(await p.$eval('#veil', e => e.hidden), '點旁邊收起來');
  await p.evaluate(() => { turn(1); step(3); }); check(await p.evaluate(() => BOOK.page) === 4 && await got() === '2', '不答也能翻頁，那一頁的空格還是空的');
  /* 線索說的東西都找得到 */
  const seen = (id, yaw) => p.evaluate(([id, yaw]) => { const S = BOOK.api.S; S.yaw = yaw; S.yawTo = null; S.tour = 0; step(0.6); BOOK.api.render(); const c = document.querySelector('canvas').getBoundingClientRect(); let n = 0; for (let x = 8; x < c.width; x += 10) for (let y = 50; y < c.height; y += 8) { const h = BOOK.api.pick(c.left + x, c.top + y); if (h && h.id === id && document.elementFromPoint(c.left + x, c.top + y).tagName === 'CANVAS') n++; } return n; }, [id, yaw]);
  const BACKS = ['egg3', 'hamburger1', 'dumpling3', 'apple3', 'samosa1'];
  for (let i = 1; i <= 5; i++) { await p.evaluate(i => { BOOK.api.goto(i, true); step(11); }, i); for (const [id, n] of await p.evaluate(() => BOOK.CLUES[BOOK.page])) { const back = BACKS.includes(id), f = await seen(id, 0), bk = back ? await seen(id, Math.PI) : 0, g = await p.evaluate(([t, id]) => BOOK.api.groupN(t, id), [await typeOf(id), id]); check((back ? f === 0 && bk >= 3 : f >= 3) && (!n || g === n), `線索 ${id}：${back ? `轉到後面看得到（${bk} 點）` : `正面點得到（${f} 點）`}${n ? '，' + g + ' 個' : ''}`); } }
  /* 其他四頁都抓到 → YOU WIN! */
  for (const i of [1, 3, 4, 5]) { await p.evaluate(i => { BOOK.api.goto(i, true); step(3); }, i); const c = await tapT(); await press(c[1] ? 1 : 0); const rule = await p.textContent('#count .rule'), w = await p.evaluate(k => BOOK.F[k].say, c[2]); check(rule === (c[1] === 1 ? '👍 1 ' + w.slice(0, -1) : c[1] ? '👍 ' + c[1] + ' ' + w : '👎 some ' + w), `第 ${i + 1} 頁：${rule}`); if (i === 5) await wait(() => !document.querySelector('#win').hidden); else await wait(i => { step(0.1); return BOOK.page !== i; }, i); }
  await wait(() => BOOK.log.includes('win')); check(await got() === '1,2,3,4,5' && await p.textContent('#win h2') === 'YOU WIN!' && !zh.test(await p.textContent('#win')) && await p.evaluate(() => BOOK.cheer.now[0] === 'line'), '五頁抓滿：YOU WIN!，五隻寶物排在一起'); await shot(p, 'f-win');
  await p.click('#win-again'); await wait(() => { step(0.2); return BOOK.page === 1 && BOOK.ready; }); check(await got() === '' && /Find 3 eggs!/.test(await p.textContent('#clues')), '再玩一次：空格清空，換另一個線索');
  await p.evaluate(() => { BOOK.game.S.got = { 1: 'egg', 2: 'hamburger', 3: 'cake', 4: 'apple' }; BOOK.api.goto(6, true); step(9); BOOK.tap({ type: 'food', id: 'rice' }); }); check(await p.evaluate(() => BOOK.page === 6), '第 7 頁沒有寶物，也能看');
  /* 抓到以後（和沒有寶物的頁）點什麼都問；答錯可以再答 */
  await p.evaluate(() => { BOOK.api.goto(1, true); step(11); }); const answer = async (o, yes) => { await p.evaluate(o => BOOK.tap(o), o); await press(yes ? 0 : 1); const wrong = await p.$('#count .rule') === null && await p.$('#count .zh') !== null; await press(yes ? 1 : 0); return [wrong, await p.textContent('#count .rule')]; };
  for (const [o, y, t] of [[{ type: 'thing', id: 'tree' }, 1, '👍 5 trees'], [{ type: 'thing', id: 'mountain' }, 1, '👍 6 mountains'], [{ type: 'thing', id: 'rice' }, 0, '👎 some rice'], [{ type: 'who', id: 'cat' }, 1, '👍 1 cat']]) { const r = await answer(o, y); check(r[0] && r[1] === t && await p.evaluate(() => BOOK.page === 1 && document.querySelector('#veil').hidden), '抓到以後隨便點：' + r[1]); }
  const names = await p.evaluate(() => { const o = {}; for (const pg in BOOK.api.things) for (const id in BOOK.api.things[pg]) o[pg + id] = BOOK.api.things[pg][id].length; return o; });
  check(names['1mountain'] === 6 && names['1tree'] === 5 && names['1snowman'] === 1 && names['2tree'] === 5 && names['2butterfly'] === 4 && names['3rock'] === 3 && names['3star'] === 3 && names['3seaweed'] === 11 && names['4rock'] === 3 && names['4flag'] === 1 && names['5samosa3'] === 3 && Object.keys(names).every(k => BOOK_T(k)), '每樣東西的名字和數量都對 ' + JSON.stringify(names));
  { const c = await p.evaluate(() => { document.querySelector('#count').hidden = true; step(3); BOOK.api.render(); const c = BOOK.cue(); return c && [c.x > 40 && c.x < innerWidth - 40 && c.y > 40 && c.y < innerHeight - 100, !document.querySelector('#hand').hidden, c.type]; }); check(c && c[0] && c[1], '小手會找一樣點得到的東西示範 ' + c);
    await p.mouse.move(600, 300); await p.mouse.down(); await p.mouse.up(); check(await p.$eval('#hand', e => e.hidden), '一碰畫面，小手就躲起來');
    const y = await p.evaluate(() => { const A = BOOK.api, o = []; A.turn(1); step(1.5); o.push(A.yaw); A.turn(1); A.turn(1); A.turn(1); step(2); o.push(A.yaw, Math.max(...A.folds.map(f => f.k))); A.tour(); step(9); o.push(A.yaw); step(4); o.push(A.yaw, Math.max(...A.folds.map(f => f.k))); return o; });
    check(Math.abs(y[0] - Math.PI / 4) < 0.02 && Math.abs(Math.abs(y[1]) - Math.PI) < 0.02 && y[2] > 0.95 && Math.abs(Math.abs(y[3]) - Math.PI) < 0.05 && Math.abs(Math.abs(y[4]) - Math.PI) < 0.05, '可以轉一整圈，擋住鏡頭的高東西壓平 ' + y.map(v => v.toFixed(2)));
    check(await p.evaluate(() => { BOOK.api.front(); step(2); return Math.abs(BOOK.api.yaw) < 0.02 && Math.max(...BOOK.api.folds.map(f => f.k)) < 0.02; }), '回到正面，風景都站回來'); }
  await p.click('[data-mode=listen]'); check(await p.evaluate(() => { const A = BOOK.api; step(3); A.S.yaw = 2; A.S.idle = 0; step(1); const a = A.yaw; step(9); return a > 1 && Math.abs(A.yaw) < 0.05 && document.querySelector('#clues').hidden && document.querySelector('#slots').hidden; }), '聽故事：轉了以後會自己回到正面，沒有線索和空格');
  await p.keyboard.press('t'); check(await p.$eval('#ask', e => !e.hidden && e.querySelectorAll('li').length >= 3), '按 T 打開老師提問'); await shot(p, 'ask');
  await p.click('#qr-b'); check(await p.$eval('#qr', e => !e.hidden && !!e.querySelector('img,canvas')) && await p.$eval('#ask', e => e.hidden), 'QR 打開、提問收起'); await p.keyboard.press('Escape');
  check(!/交給老師/.test(await p.textContent('body')) && await p.$('.hi-fab') === null, '沒有交給老師'); check(await p.evaluate(() => Object.keys(localStorage).join()) === '', '沒有寫入紀錄');
  }
  await p.close();

  /* 大小：筆電、簡報裡、iPad 橫放和直放、手機、大螢幕 */
  for (const [w, h] of [[1288, 622], [1288, 558], [1180, 820], [1024, 768], [1024, 690], [820, 1180], [390, 760], [1920, 940], [1920, 1080], [2560, 1440], [3840, 2160]]) {
    p = await load(w, h, '?p=6&m=say'); await p.click('#go'); await p.waitForFunction(() => document.querySelector('#start').hidden); await p.evaluate(() => story()); const a = await fit(p); await p.click('#reveal'); await p.evaluate(() => { story(); step(3); }); await shot(p, `z${w}x${h}`);
    const c = await fit(p), ls = [], zs = []; await p.click('[data-mode=listen]'); for (let i = 0; i < 7; i++) { await p.evaluate(i => { BOOK.api.goto(i, true); step(0.7); }, i); ls.push(...await fit(p)); await p.evaluate(() => { fin(); story(); });   /* 第一句已經在唸了，先讓它唸完，story() 才接得下去 */
      ls.push(...await fit(p)); zs.push(await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), z = [...document.querySelectorAll('#tale .tzh')], t = r('#tale'), l = r('#line'); return [BOOK.ready && !document.querySelector('#tale').hidden && z.length === BOOK.TALE[BOOK.page].length && z.every(e => e.offsetHeight >= 12 && e.getBoundingClientRect().bottom <= l.bottom + 1 && e.getBoundingClientRect().right <= innerWidth) ? 1 : 0, (r('#panel').top - r('#top').bottom) / innerHeight]; })); } check(!ls.length, `${w}×${h} 故事每一頁都放得下 ${[...new Set(ls)].join(' / ')}`);
    check(zs.every(z => z[0]) && Math.min(...zs.map(z => z[1])) >= 0.24, `${w}×${h} 每一頁列出來的中文都看得到，3D 畫面最少還有 ${Math.round(Math.min(...zs.map(z => z[1])) * 100)}% 的高度`); await p.click('[data-mode=find]'); const f = await fit(p); await p.evaluate(() => { BOOK.api.goto(7, true); step(3); }); const e = await fit(p); await shot(p, `z${w}x${h}_8`);
    await p.waitForFunction('BOOK.cheer', { timeout: 40000 }); await p.evaluate(() => { BOOK.api.goto(1, true); step(3); }); await p.waitForTimeout(2700); const f2 = await fit(p); await p.evaluate(() => BOOK.tap({ type: 'extra', id: 'egg1' })); const g0 = await fit(p); await p.click('#count [data-y="0"]'); const g = f2.concat(g0, await fit(p)), k = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), t = r('#top'), m = r('#panel'), b = r('#rl'), u = +getComputedStyle(document.documentElement).getPropertyValue('--u'); document.querySelector('#count .gold').click(); const q = r('#clues'); return [q.top >= t.bottom - 2 && q.right <= innerWidth + 1 && q.bottom < m.top && b.width >= 40, u, r('#next').height, r('#tale').height || r('#sent').height]; }); await shot(p, `z${w}x${h}_f`);
    const wn = await p.evaluate(() => { BOOK.game.S.got = { 1: 'egg', 2: 'hamburger', 3: 'cake', 4: 'apple', 5: 'curry' }; BOOK.game.win(); const e = document.querySelector('#win'), a = document.querySelector('#win-again').getBoundingClientRect(), c = document.querySelector('#win-s').getBoundingClientRect(), t = document.querySelector('#win h2'); return e.scrollHeight <= innerHeight + 1 && a.bottom <= innerHeight && c.height > 150 && t.scrollWidth <= innerWidth; }); await p.waitForTimeout(1200); await shot(p, `z${w}x${h}_w`); check(wn, `${w}×${h} 過關畫面放得下`);
    check(!a.length && !c.length && !e.length && !f.length && !g.length && k[0], `${w}×${h} 一個畫面 ${[a, c, f, e, g].join(' / ')} ${k}`);
    if (w >= 1900) check(k[1] > 1.25 && k[2] >= 72 * k[1] - 2 && k[3] >= 60, `${w}×${h} 大螢幕整體放大 ${k[1]} 倍，翻頁鍵 ${Math.round(k[2])}px、句子 ${Math.round(k[3])}px`); else check(k[1] === 1, `${w}×${h} 不放大`);
    await p.close();
  }

  /* 沒有 3D */
  { const c = await b.newContext({ viewport: { width: 1180, height: 820 } }); await c.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    p = await c.newPage(); await p.route(/fonts\.g/, r => r.abort()); p.on('pageerror', e => errs.push('flat: ' + e.message)); await p.goto(base + '?p=2'); await p.waitForFunction('window.BOOK&&BOOK.loaded'); check(await p.evaluate(() => !!BOOK.api.flat), '沒有 3D：改用平面圖'); await p.click('#go'); await p.waitForFunction(() => BOOK.ready, { timeout: 60000 });
    check(await p.evaluate(() => BOOK.log.join()) === TALE[1].map(c => c[0]).join(), '沒有 3D：故事照走'); await p.evaluate(() => document.querySelector('#next').click()); await p.waitForFunction(() => BOOK.log.includes('monkey_apple'), { timeout: 20000 }); check(await sent(p) === SENT[2], '沒有 3D：翻頁'); if (OUT) await p.screenshot({ path: path.join(OUT, 'flat.jpg'), type: 'jpeg' }); await c.close(); }

  check(errs.length === 0, '沒有錯誤 ' + [...new Set(errs)].slice(0, 5).join(' | '));
  await b.close(); srv.close(); console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
