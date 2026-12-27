// 115.12.27：cream 改成 ice cream（冰淇淋）。代號、圖、檔名還是 cream；畫面上的字、唸出來的聲音是 ice cream。
const { chromium } = require('playwright');
const URL = process.env.LBL_URL || 'file://' + require('path').resolve(__dirname, '..', 'index.html');
const DP = process.env.DP_BASE || 'http://127.0.0.1:8791';
(async () => {
  const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
  const b = await chromium.launch();
  /* 1. 新裝置 */
  let c = await b.newContext({ viewport: { width: 1288, height: 622 } }), p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL + '#party'); await p.waitForTimeout(900);
  ok(await p.evaluate(() => ['Ice cream.', 'I want some ice cream.', 'I like ice cream.'].every(t => /^data:audio/.test((window.LBL_CLIPS || {})[t] || ''))), '三句都有預錄的聲音，不會退回裝置語音');
  const tile = await p.evaluate(() => { const t = [...document.querySelectorAll('.pm-food')].find(e => /ice cream/i.test(e.textContent)); return t ? { svg: !!t.querySelector('svg'), txt: t.textContent.trim() } : null; });
  ok(tile && tile.svg, 'Party Menu 那一格寫 ice cream，圖還是原本那一張：' + JSON.stringify(tile));
  ok(await p.evaluate(() => ![...document.querySelectorAll('.pm-food')].some(e => /^\s*cream/i.test(e.textContent.trim()))), 'Party Menu 沒有單獨的 cream');
  await p.goto(URL + '#words'); await p.waitForTimeout(600);
  const w0 = await p.evaluate(() => [...document.querySelectorAll('[id^=w-en-]')].map((e, i) => e.value + '/' + (document.getElementById('w-zh-' + i) || {}).value).find(x => /cream/.test(x)));
  ok(w0 === 'ice cream/冰淇淋', '新裝置的單字表是 ice cream／冰淇淋：' + w0);
  await c.close();
  /* 2. 以前開過的裝置：存著 cream／奶油，改一次 */
  c = await b.newContext({ viewport: { width: 1288, height: 622 } }); p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { if (!localStorage.getItem('lunchboxlab.v1')) localStorage.setItem('lunchboxlab.v1', JSON.stringify({ wordsV: 2, planV: 7, iconsV: 3, words: [{ pic: '🍚', en: 'rice', zh: '米飯', count: false, pl: '' }, { pic: '🍦', en: 'cream', zh: '奶油', count: false, pl: '' }, { pic: '🥚', en: 'egg', zh: '蛋', count: true, pl: 'eggs' }], boxes: { cream: 2 }, party: { foods: ['rice', 'cream', 'egg'], at: Date.now() } })); });
  await p.goto(URL + '#party'); await p.waitForTimeout(900);
  await p.goto(URL + '#words'); await p.waitForTimeout(600); await p.click('#ic-clay'); await p.waitForTimeout(300);   /* 按一下會存檔 */
  const rd = () => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('lunchboxlab.v1')); return { w: s.words.map(x => x.en + '/' + x.zh), v: s.wordsV, b: s.boxes, f: s.party && s.party.foods }; });
  const m = await rd();
  ok(m.w.join() === 'rice/米飯,ice cream/冰淇淋,egg/蛋' && m.v === 3 && m.b['ice cream'] === 2 && !('cream' in m.b) && m.f.join() === 'rice,ice cream,egg', '舊裝置改一次：' + JSON.stringify(m));
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('lunchboxlab.v1')); s.words[1].en = 'cream'; s.words[1].zh = '鮮奶油'; localStorage.setItem('lunchboxlab.v1', JSON.stringify(s)); }); await p.reload(); await p.waitForTimeout(700); await p.click('#ic-clay'); await p.waitForTimeout(300);
  ok((await rd()).w[1] === 'cream/鮮奶油', '改過一次以後，老師自己再改回 cream 不會被蓋掉');
  await c.close();
  /* 3. 錄音站：菜單帶過去的是 ice cream 那一張卡 */
  c = await b.newContext({ viewport: { width: 1288, height: 622 } }); p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('dp.me', '"1"'); localStorage.setItem('dp.bgm', 'off'); localStorage.setItem('lunchboxlab.v1', JSON.stringify({ wordsV: 3, planV: 7, iconsV: 3, party: { foods: ['rice', 'ice cream', 'naan'], at: Date.now() } })); } catch (e) { } });
  let rec = true; await p.goto(DP + '/diwali-party/record.html', { timeout: 15000 }).catch(() => { rec = false; });
  if (rec) { await p.waitForTimeout(2500);
    const cards = await p.$$eval('.sent', x => x.map(e => e.textContent.trim()));
    ok(cards.includes('I want some ice cream.') && cards.length === 3, '錄音站三張卡片有 I want some ice cream.：' + cards.join('｜'));
    ok(/冰淇淋/.test(await p.textContent('body')), '錄音站寫冰淇淋');
  } else console.log('（沒有開本機伺服器，錄音站那一段沒有測）');
  await b.close();
  if (errs.length) bad.push('頁面錯誤：' + errs.slice(0, 3).join(' | '));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'icecream ok'); process.exit(bad.length ? 1 : 0);
})();
