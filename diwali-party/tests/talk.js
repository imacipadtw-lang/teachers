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
    const n = await p.evaluate(() => window.__talk.n); ok(n === 12, '應該 12 頁，實際 ' + n);
    for (let i = 0; i < n; i++) {
      ok(await p.evaluate(() => window.__talk.cur) === i, vp.width + '：第 ' + (i + 1) + ' 下應該在第 ' + (i + 1) + ' 頁');
      const o = await p.evaluate(() => { const st = document.querySelector('#stage').getBoundingClientRect(), nav = document.querySelector('#nav').getBoundingClientRect(), sl = document.querySelector('.slide.on'), out = [];
        const br = document.querySelector('#brand').getBoundingClientRect();
        sl.querySelectorAll('h1,h2,p,li,.card,.fact,.watch div,.data,.tile,.map>div,.stat strong,.sel .tag').forEach(e => { if (e.closest('aside')) return; const r = e.getBoundingClientRect(); if (!r.width) return;
          if (r.top < br.bottom - 1 && r.left < br.right) out.push('壓到校徽：' + (e.className || e.tagName));
          if (r.right > st.right - 8 || r.bottom > st.bottom - 4 || r.left < st.left) out.push('超出畫面：' + (e.className || e.tagName));
          if (r.bottom > nav.top + 2 && r.right > nav.left + 2) out.push('壓到按鈕：' + (e.className || e.tagName)); });
        return out; });
      ok(!o.length, vp.width + ' 第 ' + (i + 1) + ' 頁 ' + o.slice(0, 3).join('；'));
      if (i < n - 1) await p.keyboard.press('ArrowRight');
    }
    ok(await p.evaluate(() => { const i = document.querySelector('#brand img'), r = i.getBoundingClientRect(), s = document.querySelector('#stage').getBoundingClientRect(); return i.complete && i.naturalWidth > 0 && r.left - s.left < s.width * .06 && r.top - s.top < s.height * .06; }), vp.width + '：每一頁左上角要有校徽');
    ok(await p.evaluate(() => { const cards = [...document.querySelectorAll('.slide')].filter(s => /SEL/.test(s.dataset.t) || /SDG/.test(s.dataset.t) || /參考文獻/.test(s.dataset.t)); return cards.length === 3; }), '要有 SEL、SDG、參考文獻三頁');
    ok(await p.evaluate(() => document.querySelector('#nx').disabled), '最後一頁「下一頁」要停用');
    await p.click('#pv'); ok(await p.evaluate(() => window.__talk.cur) === n - 2, '「上一頁」按鈕要能用');
    const txt = await p.evaluate(() => [...document.querySelectorAll('.slide')].map(s => s.textContent).join(' '));
    ok(!/count it|可數|不可數|數得出來|加 s|量詞|全英語|不用紙本|真人|預演|ElevenLabs|Suno|Claude/i.test(txt), '簡報裡有不該出現的字');
    await p.close();
  }
  const p = await (await b.newContext({ viewport: { width: 390, height: 800 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(B + 'talk.html'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => document.body.classList.contains('notes')), '手機直接開要是講稿');
  ok(await p.evaluate(() => document.querySelectorAll('#nlist section').length) === 12, '講稿要有 12 頁');
  ok(/\d+ 分/.test(await p.textContent('#ntotal')), '講稿要估時間'); const tt = await p.textContent('#ntotal'); console.log('講稿大約', tt); ok(+(/(\d+) 分/.exec(tt) || [0, 99])[1] <= 7, '說課只有 10 分鐘：講稿 8 分鐘內（另外示範短片約 1 分 15 秒，合計 10 分鐘內）：' + tt);
  ok(await p.evaluate(() => { const b = document.querySelector('#brand img'); return !b || getComputedStyle(document.querySelector('#brand')).display === 'none'; }), '講稿頁不用校徽');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '講稿不可以左右捲');
  if (errs.length) bad.push('頁面錯誤：' + errs.slice(0, 3).join(' | '));
  console.log(bad.length ? 'FAILED\n' + bad.join('\n') : 'ALL OK'); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
