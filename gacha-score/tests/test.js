// 扭蛋機測試：node gacha-score/tests/test.js（要 Playwright）
const { chromium } = require('playwright'), path = require('path');
(async () => {
  let bad = 0; const ok = (n, c, d) => { if (!c) bad++; console.log((c ? '  ✓ ' : '  ✗ ') + n + (c || d === undefined ? '' : ' → ' + JSON.stringify(d))); };
  const b = await chromium.launch(), OUT = process.env.OUT;
  const sizes = [[1920, 1080], [1366, 650], [1280, 551], [1024, 768], [820, 1100], [390, 760], [360, 640], [760, 390]];
  await Promise.all(sizes.map(async ([w, h]) => { // 各種螢幕同時測
    const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }), errs = [];
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await p.goto('file://' + path.join(__dirname, '..', 'index.html'));
    const fit = sel => p.evaluate(sel => { const r = []; document.querySelectorAll(sel).forEach(e => { const q = e.getBoundingClientRect(); if (q.width && (q.left < -1 || q.top < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1)) r.push([e.className || e.id, q.left | 0, q.top | 0, q.right | 0, q.bottom | 0]); if (q.width && parseFloat(getComputedStyle(e).fontSize) < 17) r.push(['字太小', e.className]); });
      const R = s => document.querySelector(s).getBoundingClientRect(), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      if (hit(R('h1'), R('#snd')) || hit(R('h1'), R('.brand')) || hit(R('.pts'), R('#snd'))) r.push('疊在一起'); return r; }, sel);
    const f1 = await fit('.brand,.snd,h1,.pts,.pts li,.go,.log,#mach');
    if (OUT) await p.screenshot({ path: `${OUT}/g_${w}_0.png` });
    await p.click('#go'); await p.click('#mach', { force: true }); // 連按兩下只算一次
    if (OUT) { await p.waitForTimeout(600); await p.screenshot({ path: `${OUT}/g_${w}_1.png` }); }
    await p.waitForSelector('#show.on'); await p.waitForTimeout(1500);
    if (OUT) await p.screenshot({ path: `${OUT}/g_${w}_2.png` });
    const r = await p.evaluate(() => ({ got: __gacha.got.slice(), txt: document.getElementById('num').textContent }));
    const f2 = await fit('.num,#again,#snd');
    ok(`${w}×${h} 一個畫面、扭一次、數字相同`, !f1.length && !f2.length && !errs.length && r.got.length === 1 && [3, 5, 10, 15, 20].includes(r.got[0]) && r.txt === r.got[0] + '分', { f1, f2, errs, r });
    if (w === 1366) {
      await p.click('#again'); await p.waitForTimeout(300); ok('再扭一次：結果先收起來', !(await p.isVisible('#show')));
      await p.waitForSelector('#show.on'); ok('第二次有結果', await p.evaluate(() => __gacha.got.length) === 2);
      const N = 500000, c = await p.evaluate(N => { const c = {}; for (let i = 0; i < N; i++) { const s = __gacha.pick(); c[s] = (c[s] || 0) + 1; } return c; }, N);
      const chi = Object.values(c).reduce((a, v) => a + (v - N / 5) ** 2 / (N / 5), 0);
      console.log('    抽 ' + N + ' 次：', Object.entries(c).map(([k, v]) => k + '分 ' + (v / N * 100).toFixed(2) + '%').join('、'), '卡方', chi.toFixed(2));
      ok('五種分數機率平均（卡方 < 23.5）', Object.keys(c).length === 5 && chi < 23.5);
    }
    await p.close();
  }));
  await b.close(); console.log(bad ? bad + ' 項沒過' : '全部通過'); process.exit(bad ? 1 : 0);
})();
