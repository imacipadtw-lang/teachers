/* 立體繪本 book.html（115.12.23）
 *   node book.js [圖檔資料夾]      （自己開一個小網站，不用先開伺服器；給了資料夾就存畫面）
 * 1. 三種讀法、8 頁走完：每頁的句子、聲音檔、事件順序都對，用字只在這一節課的 13 個字內。
 * 2. 聽故事沒有可以點的東西；一起唸會停住等孩子說；找一找：點食物、風景、動物都問 Can you count it?，
 *    每頁三個線索（1 個／3 個／數不出來）找得到、找齊了燈才亮；書可以轉一整圈，擋在鏡頭前的高東西會壓平；小手會示範。
 * 3. 一頁一個畫面：筆電、iPad 橫放和直放、手機、1080p 到 4K 的大螢幕都不捲動、上下兩條不重疊、句子不超出；大螢幕整體放大。
 * 4. 打開和看完都不寫 localStorage；沒有 3D 的裝置改用平面圖也走得完。 */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const DIR = path.resolve(__dirname, '..'), OUT = process.argv[2];
let bad = 0; const check = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png' };
const BOOK_T = k => /^[1-5](rice|mountain|tree|snowman|grass|butterfly|sand|rock|seaweed|star|flag|samosa3|egg1|egg3|hamburger1|chicken|dumpling1|dumpling3|apple1|apple3|samosa1)$/.test(k);
const COUNT = { rice: 0, apple: 1, fish: 0, noodle: 1, samosa: 1 }, SENT = ['I want some, too!', 'I want some rice.', 'I want some apples.', 'I want some fish.', 'I want some noodles.', 'I want some samosas.', 'I want some, too!'];

(async () => {
  const srv = http.createServer((r, s) => { const f = path.join(DIR, decodeURIComponent(r.url.split('?')[0])); if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = 'http://localhost:' + srv.address().port + '/book.html';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }), errs = [];
  const load = async (w, h, qs) => {
    const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); await p.route(/fonts\.g/, r => r.abort());
    p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
    await p.goto(base + (qs || '')); await p.waitForFunction('window.BOOK&&BOOK.loaded', { timeout: 40000 });
    await p.evaluate(() => { const B = BOOK.api; if (B.flat) return; B.S.manual = true; window.step = s => { for (let i = 0; i < s * 20; i++) B.update(0.05); }; window.turn = d => { BOOK.go(d); step(1.5); }; }); return p;
  };
  const shot = async (p, n) => { if (!OUT) return; await p.evaluate(() => new Promise(r => requestAnimationFrame(() => { BOOK.api.render(); requestAnimationFrame(r); }))); await p.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 85 }); };
  const sent = p => p.$eval('#sent', e => [...e.children].map(x => x.textContent).join(' '));
  const fit = (p, w) => p.evaluate(() => {
    const r = s => document.querySelector(s).getBoundingClientRect(), t = r('#top'), m = r('#panel'), l = r('#line'), d = document.scrollingElement, out = [];
    if (d.scrollHeight > innerHeight + 1 || d.scrollWidth > innerWidth + 1) out.push('scroll'); if (t.bottom > m.top) out.push('bars overlap'); if (l.left < 0 || l.right > innerWidth) out.push('sentence out'); if (m.bottom > innerHeight) out.push('panel out');
    const v = [...document.querySelectorAll('#top .b,#panel button,.hi-fab')].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map(e => [e, e.getBoundingClientRect()]).filter(x => x[1].width);
    v.forEach(([e, a]) => { if (a.left < -1 || a.right > innerWidth + 1) out.push('off: ' + e.textContent); if (a.height < 34) out.push('small: ' + (e.id || e.textContent || e.dataset.f) + a.height); }); for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { const a = v[i][1], c = v[j][1]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) out.push('overlap: ' + v[i][0].textContent + '|' + v[j][0].textContent); }
    return [...new Set(out)];
  });

  /* 聽故事 */
  let p = await load(1288, 622); await shot(p, 'start');
  await p.click('#go'); await p.waitForFunction(() => document.querySelector('#start').hidden);
  await p.evaluate(() => step(2)); check(await sent(p) === SENT[0], '封面的句子'); await shot(p, 'l0');
  for (let i = 1; i <= 6; i++) {
    await p.evaluate(() => { BOOK.log.length = 0; turn(1); step(1.2); });
    check(await p.evaluate(() => BOOK.page) === i && await sent(p) === SENT[i], `第 ${i + 1} 頁：${SENT[i]}`);
    await p.evaluate(() => step(1.4)); await shot(p, 'l' + i + 'a'); await p.evaluate(() => step(8.5)); const log = await p.evaluate(() => BOOK.log.join());
    check(log === ['', 'mouse_rice,some_cat,mouse_yummy', 'monkey_apple,some_elephant,monkey_count', 'cat_fish,some_dog,cat_help', 'dog_noodle,some_cat,dog_like', 'elephant_samosa,some_dog,elephant_yummy,all_uhoh', 'boxy_too,mouse_boxy'][i] && await p.evaluate(() => BOOK.ready), `第 ${i + 1} 頁：聲音 ${log}`); await shot(p, 'l' + i);
  }
  check(await p.evaluate(() => BOOK.callLog.join()) === 'mouse,monkey,cat,dog,elephant' && await p.evaluate(() => BOOK.amb) === 'court', '每個動物出場叫一聲；背景聲跟著場景換');
  await p.evaluate(() => { BOOK.go(-1); step(11); BOOK.log.length = 0; BOOK.tap({ type: 'food' }); BOOK.tap({ type: 'who', id: 'elephant' }); BOOK.tap({ type: 'diya' }); });
  check(await p.evaluate(() => BOOK.log.length === 0 && !Object.keys(BOOK.lit).length && document.querySelector('#count').hidden), '聽故事：畫面沒有可以點的東西');
  await p.click('#slow'); check(await p.evaluate(() => BOOK.V.playbackRate < 0.8 && BOOK.V.preservesPitch), '慢慢聽：放慢、音高不變');
  /* 結尾：餵 Boxy */
  await p.evaluate(() => { turn(1); step(2); turn(1); step(3); BOOK.log.length = 0; });
  check((await sent(p)).trim() === 'I want some' && await p.$$eval('#tray button', x => x.length) === 13, '第 8 頁：句子留空，13 種食物'); await shot(p, 'l7');
  for (const [k, s] of [['cake', 'cake'], ['egg', 'eggs'], ['curry', 'curry']]) { await p.click(`#tray [data-f="${k}"]`); check(await sent(p) === `I want some ${s}.`, '餵 Boxy：' + s); await p.evaluate(() => { step(0.4); BOOK.V.dispatchEvent(new Event('ended')); }); }
  check(await p.evaluate(() => BOOK.log.join()) === 'boxy_cake,boxy_yummy,boxy_egg,boxy_yummy,boxy_curry,boxy_diwali', '餵 Boxy：Yummy!，三樣 → Happy Diwali!'); await p.evaluate(() => step(0.9)); await shot(p, 'l7party');
  /* 一起唸 */
  await p.click('[data-mode=say]'); await p.evaluate(() => { for (let i = 0; i < 6; i++) { BOOK.go(-1); step(2); } step(9); BOOK.log.length = 0; });
  check(await p.evaluate(() => BOOK.page === 1 && !BOOK.ready && !document.querySelector('#reveal').hidden && document.querySelector('#again').hidden) && !/rice/.test(await sent(p)), '一起唸：停住等孩子說，字先空著'); await shot(p, 's1');
  await p.click('#reveal'); await p.evaluate(() => step(4.6)); check(await sent(p) === SENT[1] && await p.evaluate(() => BOOK.log.join()) === 'mouse_rice,some_cat', '一起唸：說完才出現食物和聲音');
  /* 找一找 */
  await p.click('[data-mode=find]'); await p.evaluate(() => { BOOK.go(-1); step(4); });
  /* 在畫面上找得到這樣東西的點有幾個（yaw＝把書轉到哪裡） */
  const seen = (id, yaw) => p.evaluate(([id, yaw]) => { const S = BOOK.api.S; S.yaw = yaw; S.yawTo = null; S.tour = 0; step(0.6); BOOK.api.render(); const c = document.querySelector('canvas').getBoundingClientRect(); let n = 0; for (let x = 8; x < c.width; x += 10) for (let y = 50; y < c.height - 150; y += 8) { const h = BOOK.api.pick(c.left + x, c.top + y); if (h && h.id === id && document.elementFromPoint(c.left + x, c.top + y).tagName === 'CANVAS') n++; } return n; }, [id, yaw]);
  const answer = async (o, yes) => { await p.evaluate(o => BOOK.tap(o), o); await p.click(`#count [data-y="${yes ? 0 : 1}"]`); const wrong = await p.$('#count .rule') === null; await p.click(`#count [data-y="${yes ? 1 : 0}"]`); return [wrong, await p.textContent('#count .rule')]; };
  const BACKS = ['egg3', 'hamburger1', 'dumpling3', 'apple3', 'samosa1'];
  for (let i = 0; i < 8; i++) {
    const food = Object.keys(COUNT)[i - 1];
    const d = await p.evaluate(() => { step(11); BOOK.api.render(); const a = BOOK.api.diyaAt(), h = BOOK.api.pick(a.x, a.y), t = document.elementFromPoint(a.x, a.y); return [h && h.type, t && t.tagName]; }); check(d[0] === 'diya' && d[1] === 'CANVAS', `第 ${i + 1} 頁的油燈點得到 ${d}`); if (i === 2) await shot(p, 'f2');
    if (food) { const y = COUNT[food], r = await answer({ type: 'food' }, y); check(r[0] && (y ? /\+ s = .*s$/.test(r[1]) : /👎 some /.test(r[1])), food + '：答錯可以再想；' + r[1]); if (i === 2) { await shot(p, 'f2c'); check((await fit(p)).length === 0, '數一數的列不重疊'); } }
    const cl = await p.evaluate(() => BOOK.CLUES[BOOK.page] || null);
    if (cl) {
      check(await p.$$eval('#clues .clue', x => x.length) === 3 && await p.evaluate(() => { BOOK.tap({ type: 'diya' }); return !BOOK.lit[BOOK.page] && !document.querySelector('#toast').hidden; }), `第 ${i + 1} 頁：三個線索；還沒找齊，燈點不亮`);
      for (const [id, n, k] of cl) {
        const back = BACKS.includes(id), f = await seen(id, 0), bk = back ? await seen(id, Math.PI) : 0; if (back && OUT) await shot(p, 'back' + i);
        check(back ? f === 0 && bk >= 3 : f >= 3, `線索 ${id}：${back ? `正面看不到（${f}），轉到後面看得到（${bk} 點）` : `正面點得到（${f} 點）`}`);
        const type = await p.evaluate(id => (BOOK.api.things[BOOK.page] || {})[id] ? 'thing' : 'extra', id), r = await answer({ type, id }, n > 0), w = await p.evaluate(k => BOOK.F[k].say, k);
        check(r[0] && (n === 1 ? r[1] === '👍 1 ' + w.slice(0, -1) : n === 3 ? r[1] === '👍 3 ' + w : r[1] === '👎 some ' + w), `線索 ${id}：${r[1]}`);
      }
      await p.evaluate(() => { BOOK.api.S.yaw = 0; step(0.3); }); await p.waitForTimeout(1100);
      check(await p.evaluate(() => !!BOOK.lit[BOOK.page] && document.querySelectorAll('#clues .clue.on').length === 3), `第 ${i + 1} 頁：三個線索找齊，燈亮了`);
    } else await p.evaluate(() => BOOK.tap({ type: 'diya' }));
    if (i === 1) {   /* 風景和動物也可以點 */
      let r = await answer({ type: 'thing', id: 'tree' }, true); check(r[1] === '👍 5 trees', '點樹：' + r[1]); await p.evaluate(() => step(0.5)); await shot(p, 'count5');
      r = await answer({ type: 'thing', id: 'mountain' }, true); check(r[1] === '👍 6 mountains', '點山：' + r[1]);
      r = await answer({ type: 'thing', id: 'rice' }, false); check(r[1] === '👎 some rice', '點雪地（是米飯）：' + r[1]); await p.evaluate(() => step(0.5)); await shot(p, 'countno');
      r = await answer({ type: 'who', id: 'cat' }, true); check(r[1] === '👍 1 cat' && await p.evaluate(() => BOOK.callLog.slice(-1)[0]) === 'cat', '點貓：' + r[1] + '，貓叫一聲');
      const names = await p.evaluate(() => { const o = {}; for (const pg in BOOK.api.things) for (const id in BOOK.api.things[pg]) o[pg + id] = BOOK.api.things[pg][id].length; return o; });
      check(names['1mountain'] === 6 && names['1tree'] === 5 && names['1snowman'] === 1 && names['2tree'] === 5 && names['2butterfly'] === 4 && names['3rock'] === 3 && names['3star'] === 3 && names['3seaweed'] === 11 && names['4rock'] === 3 && names['4flag'] === 1 && names['5samosa3'] === 3 && Object.keys(names).every(k => BOOK_T(k)), '每樣東西的名字和數量都對 ' + JSON.stringify(names));
      /* 小手示範 */
      const c = await p.evaluate(() => { document.querySelector('#count').hidden = true; step(3); BOOK.api.render(); const c = BOOK.cue(); return c && [c.x > 40 && c.x < innerWidth - 40 && c.y > 40 && c.y < innerHeight - 100, !document.querySelector('#hand').hidden, c.type]; }); check(c && c[0] && c[1], '小手會找一樣點得到的東西示範 ' + c); await shot(p, 'hand');
      await p.mouse.move(600, 300); await p.mouse.down(); await p.mouse.up(); check(await p.$eval('#hand', e => e.hidden), '一碰畫面，小手就躲起來');
      /* 轉一整圈 */
      const y = await p.evaluate(() => { const A = BOOK.api, o = []; A.turn(1); step(1.5); o.push(A.yaw); A.turn(1); A.turn(1); A.turn(1); step(2); o.push(A.yaw, Math.max(...A.folds.map(f => f.k))); A.tour(); step(9); o.push(A.yaw); step(4); o.push(A.yaw, Math.max(...A.folds.map(f => f.k))); return o; });
      check(Math.abs(y[0] - Math.PI / 4) < 0.02 && Math.abs(Math.abs(y[1]) - Math.PI) < 0.02 && y[2] > 0.95 && Math.abs(Math.abs(y[3]) - Math.PI) < 0.05 && Math.abs(Math.abs(y[4]) - Math.PI) < 0.05, '找一找：可以轉一整圈、停在轉到的地方，擋住鏡頭的高東西壓平 ' + y.map(v => v.toFixed(2)));
      await shot(p, 'yawback'); await p.evaluate(() => { BOOK.api.S.yaw = Math.PI / 2; step(1); }); await shot(p, 'yawside');
      check(await p.evaluate(() => { BOOK.api.front(); step(2); return Math.abs(BOOK.api.yaw) < 0.02 && Math.max(...BOOK.api.folds.map(f => f.k)) < 0.02; }), '回到正面，風景都站回來');
    }
    await p.evaluate(() => { if (BOOK.page < 7) turn(1); });
  }
  check(await p.evaluate(() => Object.keys(BOOK.lit).length === 8 && BOOK.log.includes('boxy_diwali')), '8 盞燈都亮 → Happy Diwali!');
  await p.click('[data-mode=listen]'); check(await p.evaluate(() => { const A = BOOK.api; step(3); A.S.yaw = 2; A.S.idle = 0; step(1); const a = A.yaw; step(9); return a > 1 && Math.abs(A.yaw) < 0.05 && document.querySelector('#clues').hidden; }), '聽故事：轉了以後會自己回到正面，沒有線索列'); await p.click('[data-mode=find]');
  await p.keyboard.press('t'); check(await p.$eval('#ask', e => !e.hidden && e.querySelectorAll('li').length >= 3), '按 T 打開老師提問'); await shot(p, 'ask');
  await p.click('#qr-b'); check(await p.$eval('#qr', e => !e.hidden && !!e.querySelector('img,canvas')) && await p.$eval('#ask', e => e.hidden), 'QR 打開、提問收起'); await p.keyboard.press('Escape');
  check(await p.$('.hi-fab') !== null, '有交給老師'); check(await p.evaluate(() => Object.keys(localStorage).join()) === '', '沒有寫入紀錄');
  await p.close();

  /* 大小：筆電、簡報裡、iPad 橫放和直放、手機、大螢幕 */
  for (const [w, h] of [[1288, 622], [1288, 558], [1180, 820], [1024, 768], [1024, 690], [820, 1180], [390, 760], [1920, 940], [1920, 1080], [2560, 1440], [3840, 2160]]) {
    p = await load(w, h, '?p=6&m=say'); await p.click('#go'); await p.waitForFunction(() => document.querySelector('#start').hidden); await p.evaluate(() => step(4)); const a = await fit(p); await p.click('#reveal'); await p.evaluate(() => step(3)); await shot(p, `z${w}x${h}`);
    const c = await fit(p); await p.click('[data-mode=find]'); const f = await fit(p); await p.evaluate(() => { step(9); turn(1); step(3); turn(1); step(3); }); const e = await fit(p); await shot(p, `z${w}x${h}_8`);
    await p.evaluate(() => { BOOK.api.goto(1, true); step(11); BOOK.tap({ type: 'thing', id: 'tree' }); }); const g = await fit(p), k = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), q = r('#clues'), t = r('#top'), m = r('#panel'), b = r('#rl'), u = +getComputedStyle(document.documentElement).getPropertyValue('--u'); return [q.top >= t.bottom - 2 && q.right <= innerWidth + 1 && q.bottom < m.top && b.width >= 40, u, r('#next').height, r('#sent').height]; }); await shot(p, `z${w}x${h}_f`);
    check(!a.length && !c.length && !e.length && !f.length && !g.length && k[0], `${w}×${h} 一個畫面 ${[a, c, f, e, g].join(' / ')} ${k}`);
    if (w >= 1900) check(k[1] > 1.25 && k[2] >= 72 * k[1] - 2 && k[3] >= 60, `${w}×${h} 大螢幕整體放大 ${k[1]} 倍，翻頁鍵 ${Math.round(k[2])}px、句子 ${Math.round(k[3])}px`); else check(k[1] === 1, `${w}×${h} 不放大`);
    await p.close();
  }

  /* 沒有 3D */
  { const c = await b.newContext({ viewport: { width: 1180, height: 820 } }); await c.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    p = await c.newPage(); await p.route(/fonts\.g/, r => r.abort()); p.on('pageerror', e => errs.push('flat: ' + e.message)); await p.goto(base + '?p=2'); await p.waitForFunction('window.BOOK&&BOOK.loaded'); check(await p.evaluate(() => !!BOOK.api.flat), '沒有 3D：改用平面圖'); await p.click('#go'); await p.waitForFunction(() => BOOK.ready, { timeout: 15000 });
    check(await p.evaluate(() => BOOK.log.join()) === 'mouse_rice,some_cat', '沒有 3D：故事照走'); await p.evaluate(() => document.querySelector('#next').click()); await p.waitForTimeout(200); check(await sent(p) === SENT[2], '沒有 3D：翻頁'); if (OUT) await p.screenshot({ path: path.join(OUT, 'flat.jpg'), type: 'jpeg' }); await c.close(); }

  check(errs.length === 0, '沒有錯誤 ' + [...new Set(errs)].slice(0, 5).join(' | '));
  await b.close(); srv.close(); console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
