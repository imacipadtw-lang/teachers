// 調課「調整後（待輸入）」測試（示範模式，不碰正式資料）。115.12.13 管理者：
//   「待輸入就是代表還不知道調哪一節課，所以勾待輸入的時候，必須要允許儲存；只要稍微做個記號，警示一下那一節還沒有說明要調哪一節課」
// 用法（在倉庫根目錄）：cd daike-calendar && python3 -m http.server 8765 &  →  node daike-calendar/tests/swap-pend.js
// 示範課表：乙老師＝科任，每天第 2 節四甲自然。
const {chromium} = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/index.html?demo=1';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if(!c) fails++; };
let AXE = null; try { AXE = require('fs').readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch(e) {}
const K = k => `#planBody [data-k="${k}"]`;

(async () => {
  const b = await chromium.launch();
  for (const [label, vp] of [['desk', {width:1440, height:900}], ['phone', {width:390, height:844}]]) {
    console.log(`\n[${label}]`);
    const ctx = await b.newContext({viewport: vp}); const p = await ctx.newPage();
    await p.clock.setFixedTime(new Date('2026-11-16T09:00:00+08:00'));   // 固定日期，不跟著今天變
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
    await p.goto(BASE); await p.waitForSelector('#name option:not([value=""])', {state:'attached'});
    await p.selectOption('#name', '王教務'); await p.fill('#pw', 'demo'); await p.click('#loginForm button[type=submit]');
    await p.waitForFunction(() => typeof state !== 'undefined' && state.cred && document.querySelectorAll('#pageTabs [data-pg]').length > 0);

    // ── 1 填調課前，勾（待輸入），對調老師先不選 ──
    await p.evaluate(async () => { await openPlan('2026-11-17'); plan.kind = 'swap'; renderPlan(); });
    await p.waitForTimeout(200);
    await p.selectOption(K('r.0.fromPeriod'), '2'); await p.selectOption(K('r.0.cls'), '四甲'); await p.waitForTimeout(150);
    await p.check(K('r.0.pend')); await p.waitForTimeout(200);
    const note = await p.$eval('#planBody .pendnote', el => el.textContent).catch(() => '');
    ok(/⚠ 調整後節次待定/.test(note) && /可以直接存檔/.test(note), '勾（待輸入）：出現明顯的警示「⚠ 調整後節次待定」，說明可以先存檔');
    const fd = await p.evaluate(() => formData().swaps[0]);
    ok(fd.pend === true && fd.toDate === '' && fd.toPeriod === '' && fd.partner === '', '送出的資料：pend＝true，調整後日期、節次、對調老師都空白');
    ok(!(await p.$eval('#planSave', el => el.disabled)), '對調老師還沒選也可以存檔');

    // ── 2 存檔 → 年曆格子標「待定」、明細寫待輸入 ──
    await p.click('#planSave');
    await p.waitForFunction(() => state.events.some(e => e.type === 'swap' && e.pend && e.date === '2026-11-17'), null, {timeout: 8000}).catch(() => {});
    const ev = await p.evaluate(() => { const e = state.events.find(x => x.type === 'swap' && x.pend && x.date === '2026-11-17'); return e ? {id: e.id, d: describe(e)} : null; });
    ok(!!ev, '存檔成功，讀回來是「待輸入」的調課');
    ok(ev && /待輸入/.test(ev.d.f), '這筆的說明寫「調整後的日期、節次待輸入」');
    await p.evaluate(() => { if (typeof showPage === 'function') showPage('cal'); });
    await p.waitForTimeout(300);
    const badge = await p.evaluate(() => [...document.querySelectorAll('.d .cell-ev .cpend')].map(x => x.textContent));
    ok(badge.includes('待定'), '年曆格子上有「待定」小標記');
    const flag = await p.evaluate(() => shortFlag({flags: ['調整後的日期、節次還沒定（待輸入），定了請按這筆的「修改」補上']}));
    ok(flag === '⚠ 調整後節次待定', '資料檢查的提醒在年曆／清單顯示「⚠ 調整後節次待定」（不是「日期請確認」）');

    // ── 3 一般調課（沒勾）還是要填調整後 ──
    await p.evaluate(async () => { await openPlan('2026-11-18'); plan.kind = 'swap'; renderPlan(); });
    await p.waitForTimeout(200);
    await p.selectOption(K('r.0.fromPeriod'), '2'); await p.selectOption(K('r.0.cls'), '四甲'); await p.waitForTimeout(150);
    ok(await p.$eval('#planSave', el => el.disabled), '沒勾（待輸入）、調整後沒填：不能存檔（和以前一樣）');

    if (AXE && label === 'desk') {
      await p.check(K('r.0.pend')); await p.waitForTimeout(150);
      await p.addScriptTag({content: AXE});
      const v = await p.evaluate(async () => (await axe.run(document.querySelector('#planModal'), {resultTypes: ['violations']})).violations.filter(x => x.impact === 'critical' || x.impact === 'serious').map(x => x.id + ':' + x.nodes.length));
      ok(!v.length, '無障礙（警示框）：沒有嚴重問題 ' + v.join(','));
    }
    ok(!errs.length, '沒有程式錯誤 ' + errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `\n${fails} 項沒通過` : '\n全部通過');
  process.exit(fails ? 1 : 0);
})();
