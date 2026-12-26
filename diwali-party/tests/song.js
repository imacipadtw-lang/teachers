/* 聽歌按答案／歌唱模式（song.html，115.12.26）
 *   倉庫根目錄開 python3 -m http.server 8791 之後：NODE_PATH=$(npm root -g) node diwali-party/tests/song.js
 * 一個畫面看完；大螢幕第一顆按鈕是歌唱模式、iPad 第一顆是靜音開始；歌唱模式不出題，動作提示和跟唱歌詞跟著時間換；
 * 答題模式照舊出 8 題、存結果；歌唱模式不動答題的結果。時間用假的時鐘（不靠影片真的播放）。 */
const { chromium } = require('playwright');
const B = process.env.DP_URL || 'http://localhost:8791/diwali-party/';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (vp, touch) => { const c = await b.newContext({ viewport: vp, hasTouch: touch }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('dp.me', '"3"'); } catch (e) {} }); await p.goto(B + 'song.html'); await p.waitForTimeout(700); return p; };
  const fits = p => p.evaluate(() => { const de = document.documentElement, out = []; if (de.scrollWidth > innerWidth + 1 || de.scrollHeight > innerHeight + 1) out.push('page scrolls');
    document.querySelectorAll('.quiz,.scr,#idle,.act,.ky,.pick,.cover:not([hidden]) .btn').forEach(e => { const r = e.getBoundingClientRect(); if (!r.width) return; if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1) out.push((e.id || e.className) + ' sticks out'); });
    const a = document.querySelector('.act'), i = document.querySelector('#idle'); if (a && i && !i.hidden) { const ar = a.getBoundingClientRect(), ir = i.getBoundingClientRect(); if (ar.bottom > ir.bottom + 1 || ar.right > ir.right + 1) out.push('action card bigger than its box'); } return out; });
  const at = async (p, t) => { await p.evaluate(t => { SONGQUIZ.seek(t); }, t); await p.waitForTimeout(140); };
  const act = p => p.evaluate(() => { const a = document.querySelector('#idle .act'); return a ? { em: a.querySelector('.em').textContent, ln: a.querySelector('.ln').textContent, mic: !!a.querySelector('.mic'), ky: [...a.querySelectorAll('.ky span')].map(s => s.textContent + (s.className ? '*' : '')).join(' '), hidden: document.querySelector('#idle').hidden } : null; });

  // ---- 大螢幕（上課簡報裡的大小）：歌唱模式
  let p = await open({ width: 1288, height: 558 }, false);
  ok(await p.$$eval('#startrow .btn', bs => bs.map(x => x.id).join(',')) === 'gosing,go,gomute', '大螢幕：第一顆按鈕是歌唱模式');
  ok(/boxy-hd\.mp4$/.test(await p.evaluate(() => SONGQUIZ.src)), '大螢幕用高畫質的影片檔');
  ok((await fits(p)).length === 0, '大螢幕：開始畫面放得下 ' + (await fits(p)).join('；'));
  ok(await p.$eval('.top .crest', i => i.complete && i.naturalWidth > 50), '左上角有校徽');
  await p.click('#gosing'); await p.evaluate(() => SONGQUIZ.fake());
  ok(await p.evaluate(() => SONGQUIZ.sing && document.body.classList.contains('sing')) && /一起唱/.test(await p.textContent('#ttl')), '按了以後是歌唱模式');
  await at(p, 25.5); let a = await act(p); ok(a && a.em === '💪' && /Don't give up/.test(a.ln) && !a.mic, '25 秒：握拳 Don\'t give up! ' + JSON.stringify(a));
  await at(p, 31.85); a = await act(p); ok(a && a.em === '🤲' && a.mic && /rice\.\*/.test(a.ky), '31 秒：大聲唱 I want some rice.，唱到的字亮起來 ' + JSON.stringify(a));
  ok(await p.$$eval('.pick', x => x.length) === 0 && await p.evaluate(() => SONGQUIZ.cur) === -1, '歌唱模式不出題');
  ok((await fits(p)).length === 0, '大螢幕：歌唱模式放得下 ' + (await fits(p)).join('；'));
  await at(p, 39.5); a = await act(p); ok(a && a.em === '😋', '39 秒：Yummy 摸摸肚子');
  await at(p, 92); a = await act(p); ok(a && a.em === '🤝' && /share/.test(a.ln), '92 秒：Let\'s share 擊掌');
  await at(p, 113.5); a = await act(p); ok(a && a.em === '🎤' && /Your turn/.test(a.ln), '113 秒：Your turn!');
  await at(p, 119.9); await p.waitForSelector('#end:not([hidden])', { timeout: 4000 });
  ok(/再唱一次/.test(await p.textContent('#end')) && await p.evaluate(() => !localStorage.getItem('dp.song.v1')), '歌唱模式結束：可以再唱一次，不寫答題結果');
  await p.close();

  // ---- iPad 橫的：答題模式（靜音，跟著大螢幕）
  p = await open({ width: 1024, height: 690 }, true);
  ok(await p.$$eval('#startrow .btn', bs => bs[0].id) === 'gomute', 'iPad：第一顆按鈕是靜音開始');
  ok(/boxy-sd\.mp4$/.test(await p.evaluate(() => SONGQUIZ.src)), 'iPad 用小一點的影片檔');
  await p.click('#gomute'); await p.evaluate(() => SONGQUIZ.fake());
  ok(await p.evaluate(() => !SONGQUIZ.sing), '靜音開始是答題模式');
  await at(p, 15); a = await act(p); ok(a && a.em === '👀' && !a.hidden, '沒有題目的時候，右邊是動作提示');
  await at(p, 30); ok(await p.$$eval('.pick .front .lbl', x => x.map(e => e.textContent).sort().join(',')) === 'cake,rice', '30 秒：出題 rice／cake');
  ok((await fits(p)).length === 0, 'iPad：出題的時候放得下 ' + (await fits(p)).join('；'));
  await p.click('.pick[data-k="rice"]'); ok(await p.evaluate(() => SONGQUIZ.right) === 1, '按 rice 答對');
  await at(p, 44); a = await act(p); ok(a && !a.hidden && await p.$eval('#two', e => e.hidden), '題目收走以後回到動作提示');
  await at(p, 119.9); await p.waitForSelector('#end:not([hidden])', { timeout: 4000 });
  const sv = await p.evaluate(() => JSON.parse(localStorage.getItem('dp.song.v1') || 'null'));
  ok(sv && sv.right === 1 && sv.total === 8, '答題模式結束：結果存起來 ' + JSON.stringify(sv && [sv.right, sv.total]));
  await p.close();

  // ---- iPad 直的
  p = await open({ width: 690, height: 1024 }, true); await p.click('#gosing'); await p.evaluate(() => SONGQUIZ.fake()); await at(p, 66.8);
  ok((await fits(p)).length === 0, 'iPad 直的：歌唱模式放得下 ' + (await fits(p)).join('；'));
  const txt = await p.evaluate(() => document.body.innerText);
  ok(!/可數|不可數|count it|加 s|量詞|真人|全英語/i.test(txt), '沒有不該出現的字');
  await p.close();
  ok(errs.length === 0, '沒有頁面錯誤 ' + errs.slice(0, 3).join(' | '));
  console.log(bad ? 'FAILED ' + bad : 'ALL OK  song'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
