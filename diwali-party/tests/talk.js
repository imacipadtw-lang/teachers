// 說課簡報（115.12.26 重做）：一頁一頁按、每頁都放得下、講稿頁列出每一頁。
//   倉庫根目錄開 python3 -m http.server 8791 之後：node diwali-party/tests/talk.js
const { chromium } = require('playwright');
const B = process.env.DP_URL || 'http://localhost:8791/diwali-party/';
const bad = []; const ok = (c, m) => { if (!c) bad.push(m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const vp of [{ width: 1280, height: 720 }, { width: 1024, height: 768 }, { width: 1920, height: 1080 }]) {
    const p = await (await b.newContext({ viewport: vp })).newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto(B + 'talk.html?slides'); await p.waitForTimeout(900);
    const n = await p.evaluate(() => window.__talk.n); ok(n === 23, '應該 23 頁，實際 ' + n);
    for (let i = 0; i < n; i++) {
      ok(await p.evaluate(() => window.__talk.cur) === i, vp.width + '：第 ' + (i + 1) + ' 下應該在第 ' + (i + 1) + ' 頁');
      const o = await p.evaluate(() => { const st = document.querySelector('#stage').getBoundingClientRect(), nav = document.querySelector('#nav').getBoundingClientRect(), sl = document.querySelector('.slide.on'), out = [];
        const br = document.querySelector('#brand').getBoundingClientRect();
        sl.querySelectorAll('h1,h2,p,li,.card,.fact,.watch div,.data,.tile,.map>div,.stat strong,.sel .tag,.fxk,.fxc,.fxrow,.fxs small,.fxs .tag,.fxref').forEach(e => { if (e.closest('aside')) return; const r = e.getBoundingClientRect(); if (!r.width) return;
          if (r.top < br.bottom - 1 && r.left < br.right) out.push('壓到校徽：' + (e.className || e.tagName));
          if (r.right > st.right - 8 || r.bottom > st.bottom - 4 || r.left < st.left) out.push('超出畫面：' + (e.className || e.tagName));
          if (r.bottom > nav.top + 2 && r.right > nav.left + 2) out.push('壓到按鈕：' + (e.className || e.tagName)); });
        return out; });
      ok(!o.length, vp.width + ' 第 ' + (i + 1) + ' 頁 ' + o.slice(0, 3).join('；'));
      if (i < n - 1) await p.keyboard.press('ArrowRight');
    }
    ok(await p.evaluate(() => { const i = document.querySelector('#brand img'), r = i.getBoundingClientRect(), s = document.querySelector('#stage').getBoundingClientRect(); return i.complete && i.naturalWidth > 0 && r.left - s.left < s.width * .06 && r.top - s.top < s.height * .06; }), vp.width + '：每一頁左上角要有校徽');
    ok(await p.evaluate(() => { const cards = [...document.querySelectorAll('.slide')].filter(s => /SEL/.test(s.dataset.t) || /SDG/.test(s.dataset.t) || /參考文獻/.test(s.dataset.t)); return cards.length === 3; }), '要有 SEL、SDG、參考文獻三頁');
    /* 115.12.27：畫面截圖頁（九張）、先故事再句型再單字那一頁、在簡報裡打開實際畫面 */
    const sh = await p.evaluate(async () => { const im = [...document.querySelectorAll('.slide.shot .ss')]; await Promise.all(im.map(i => { i.loading = 'eager'; return i.decode ? i.decode().catch(() => { }) : null; })); return { n: im.length, ok: im.every(i => i.naturalWidth >= 1900), live: [...document.querySelectorAll('.slide.shot')].every(s => s.dataset.live && s.querySelector('.liveb')), story: !!document.querySelector('.slide[data-t^="先故事"]') }; });
    ok(sh.n === 10 && sh.ok && sh.live && sh.story, vp.width + '：十張畫面截圖（含課後學習單）都要載入（1920 寬），每一頁有「實際畫面」按鈕，還要有「先故事，再句型，再單字」那一頁：' + JSON.stringify(sh));
    if (vp.width === 1280) {
      const at = await p.evaluate(() => { const i = [...document.querySelectorAll('.slide')].findIndex(s => /^繪本/.test(s.dataset.t)); window.__talk.show(i); return i; }); await p.waitForTimeout(300);
      const big = await p.evaluate(() => { const r = document.querySelector('.slide.on .ss').getBoundingClientRect(), st = document.querySelector('#stage').getBoundingClientRect(); return r.width / st.width; });
      ok(big > .74, '截圖要夠大（寬度佔畫面七成半以上）：' + big.toFixed(2));
      await p.click('.slide.on .liveb'); await p.waitForTimeout(500);
      ok(await p.evaluate(() => !document.querySelector('#live').hidden && /lunch-box-lab\/book\.html\?p=5$/.test(document.querySelector('#lvf').src)) && await p.evaluate(() => window.__talk.cur) === at, '按「實際畫面」：繪本那一頁直接開在簡報裡，簡報不換頁');
      await p.keyboard.press('ArrowRight'); ok(await p.evaluate(() => window.__talk.cur) === at, '實際畫面開著的時候，按右鍵不會換頁');
      await p.click('#lvx'); await p.waitForTimeout(200); ok(await p.evaluate(() => document.querySelector('#live').hidden && document.querySelector('#lvf').src === 'about:blank'), '按「回到簡報」：關掉，頁面也停掉');
      await p.keyboard.press('l'); await p.waitForTimeout(300); ok(await p.evaluate(() => !document.querySelector('#live').hidden), '按 L 也能打開'); await p.evaluate(() => document.querySelector('#lvx').focus()); await p.keyboard.press('Escape'); await p.waitForTimeout(200); ok(await p.evaluate(() => document.querySelector('#live').hidden), '按 Esc 關掉');
      await p.evaluate(() => window.__talk.show(window.__talk.n - 1)); await p.waitForTimeout(200);
    }
    ok(await p.evaluate(() => document.querySelector('#nx').disabled), '最後一頁「下一頁」要停用');
    await p.click('#pv'); ok(await p.evaluate(() => window.__talk.cur) === n - 2, '「上一頁」按鈕要能用');
    /* HOME：在校徽下面、回觀課入口頁、不會換頁 */
    { const hb = await p.evaluate(() => { const a = document.querySelector('#homeb'), r = a.getBoundingClientRect(), br = document.querySelector('#brand').getBoundingClientRect(); return { href: a.getAttribute('href'), txt: a.textContent.trim(), w: r.width, h: r.height, below: r.top >= document.querySelector('#brand small').getBoundingClientRect().bottom - 2, left: Math.abs(r.left - document.querySelector('#brand p').getBoundingClientRect().left), vis: getComputedStyle(a).display !== 'none' }; });
      ok(hb.vis && hb.href === 'index.html' && /HOME/.test(hb.txt) && hb.below && hb.left < 12 && hb.h >= 14 && hb.w >= 48, '校徽下面有 HOME，回觀課入口頁 ' + JSON.stringify(hb)); }
    /* 全螢幕按鈕：右上角看得到、按了全螢幕、全螢幕以後收起來、按 F 離開又出現 */
    if (await p.evaluate(() => !!document.fullscreenEnabled)) {
      const fb = await p.evaluate(() => { const b = document.querySelector('#fsb'), r = b.getBoundingClientRect(); return { hid: b.hidden, txt: b.textContent.trim(), w: r.width, h: r.height, right: innerWidth - r.right, top: r.top }; });
      ok(!fb.hid && fb.txt === '全螢幕' && fb.h >= 44 && fb.w >= 90 && fb.right >= 8 && fb.right < 60 && fb.top >= 8 && fb.top < 60, '右上角有「全螢幕」按鈕 ' + JSON.stringify(fb));
      const c0 = await p.evaluate(() => window.__talk.cur);
      await p.click('#fsb'); await p.waitForTimeout(500);
      ok(await p.evaluate(() => !!document.fullscreenElement && document.querySelector('#fsb').hidden) && await p.evaluate(() => window.__talk.cur) === c0, '按了以後全螢幕、按鈕收起來、沒有換頁');
      await p.keyboard.press('f'); await p.waitForTimeout(500);
      ok(await p.evaluate(() => !document.fullscreenElement && !document.querySelector('#fsb').hidden), '按 F 離開全螢幕，按鈕又出現');
    } else console.log('     這個瀏覽器不能全螢幕：全螢幕按鈕沒有測');
    const txt = await p.evaluate(() => [...document.querySelectorAll('.slide')].map(s => s.textContent).join(' '));
    ok(!/count it|可數|不可數|數得出來|加 s|量詞|全英語|不用紙本|真人|預演|ElevenLabs|Suno|Claude/i.test(txt), '簡報裡有不該出現的字');
    await p.close();
  }
  const p = await (await b.newContext({ viewport: { width: 390, height: 800 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(B + 'talk.html'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => document.body.classList.contains('notes')), '手機直接開要是講稿');
  ok(await p.evaluate(() => document.querySelectorAll('#nlist section').length) === 23, '講稿要有 23 頁');
  ok(/\d+ 分/.test(await p.textContent('#ntotal')), '講稿要估時間'); const tt = await p.textContent('#ntotal'); console.log('講稿大約', tt); { const m = /(\d+) 分 (\d+) 秒/.exec(tt) || [0, 99, 0]; ok(+m[1] * 60 + +m[2] <= 9 * 60 + 30, '說課只有 10 分鐘：講稿 9 分 30 秒內（示範短片那一頁約 1 分 12 秒，時間不夠可以跳過）：' + tt); }
  ok(await p.evaluate(() => { const b = document.querySelector('#brand img'); return !b || getComputedStyle(document.querySelector('#brand')).display === 'none'; }), '講稿頁不用校徽');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '講稿不可以左右捲');
  if (errs.length) bad.push('頁面錯誤：' + errs.slice(0, 3).join(' | '));
  console.log(bad.length ? 'FAILED\n' + bad.join('\n') : 'ALL OK'); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
