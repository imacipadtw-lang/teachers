// 調課表單欄位順序測試（示範模式，不碰正式資料）。115.12.8 管理者要求：
//   調課前、調課後都依「日期 → 節次 → 班級 → 科目 → 教師」排，有下拉選單，選了前面的欄位後面自動帶出。
// 用法（在倉庫根目錄）：cd daike-calendar && python3 -m http.server 8765 &  →  node daike-calendar/tests/swap-order.js
// 示範課表：乙老師＝科任，每天第 2 節四甲自然、第 3 節五甲自然；甲老師＝四甲導師；丙老師＝五甲導師；丁老師＝六甲導師（第 1～4 節）。
const {chromium} = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/index.html?demo=1';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if(!c) fails++; };
let AXE = null; try { AXE = require('fs').readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch(e) {}
const ORDER = ['日期', '節次', '班級', '科目', '教師'];

async function login(p){
  await p.goto(BASE); await p.waitForSelector('#name option:not([value=""])', {state:'attached'});
  await p.selectOption('#name', '王教務'); await p.fill('#pw', 'demo'); await p.click('#loginForm button[type=submit]');
  await p.waitForFunction(() => typeof state !== 'undefined' && state.cred && document.querySelectorAll('#pageTabs [data-pg]').length > 0);
}
const openSwap = p => p.evaluate(async () => { await openPlan('2026-11-17'); plan.kind = 'swap'; renderPlan(); });
const K = k => `#planBody [data-k="${k}"]`;
// 像使用者一樣操作：下拉選單用 selectOption、日期用 fill（都會觸發 change）
const pick = (p, k, v) => p.selectOption(K(k), v);
const val = (p, k) => p.$eval(K(k), el => el.value);
const swap = p => p.evaluate(() => JSON.parse(JSON.stringify(plan.swap)));

(async () => {
  const b = await chromium.launch();
  for (const [label, vp] of [['desk', {width:1440, height:900}], ['phone', {width:390, height:844}]]) {
    console.log(`\n[${label}]`);
    const ctx = await b.newContext({viewport: vp}); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
    await login(p); await openSwap(p); await p.waitForTimeout(200);

    // ── 1 欄位順序：兩邊都是 日期 → 節次 → 班級 → 科目 → 教師 ──
    const sides = await p.evaluate(() => [...document.querySelector('#planBody .rowc').querySelectorAll('.swside')].map(s => ({
      cap: s.querySelector('.swcap').firstChild.textContent.trim(),
      labels: [...s.querySelectorAll('.swf > div > label')].map(l => l.firstChild.textContent.trim()),
      keys: [...s.querySelectorAll('.swf [data-k]')].map(el => el.dataset.k.split('.')[2]),
      tags: [...s.querySelectorAll('.swf [data-k]')].map(el => el.tagName + (el.type === 'date' ? ':date' : '')),
      pos: [...s.querySelectorAll('.swf [data-k]')].map(el => { const r = el.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.left)]; })
    })));
    ok(sides.length === 2 && sides[0].cap === '調課前' && sides[1].cap === '調課後', '每一列有「調課前」「調課後」兩塊');
    ok(JSON.stringify(sides[0].labels) === JSON.stringify(ORDER), '調課前的欄位順序：' + sides[0].labels.join(' → '));
    ok(JSON.stringify(sides[1].labels) === JSON.stringify(ORDER), '調課後的欄位順序：' + sides[1].labels.join(' → '));
    ok(sides[0].keys.join() === 'fromDate,fromPeriod,cls,fromSubject,teacher', '調課前的欄位＝原日期、原節次、班級、原科目、申請人');
    ok(sides[1].keys.join() === 'toDate,toPeriod,toCls,toSubject,partner', '調課後的欄位＝調整後日期、節次、班級、科目、調(代)課教師');
    ok(sides.every(s => s.tags.join() === 'INPUT:date,SELECT,SELECT,SELECT,SELECT'), '日期用日曆，節次、班級、科目、教師都是下拉選單');
    const reading = pos => pos.every((x, i) => !i || x[0] > pos[i-1][0] + 8 || (Math.abs(x[0] - pos[i-1][0]) <= 8 && x[1] > pos[i-1][1]));
    ok(sides.every(s => reading(s.pos)), '畫面上由左到右、由上到下也是這個順序');
    if (label === 'desk') ok(sides[0].pos.every((x, i) => Math.abs(x[1] - sides[1].pos[i][1]) <= 1), '桌機：調課前、調課後的欄位上下對齊');

    // ── 2 照順序填（還沒選申請人）：日期 → 節次 → 班級，科目和教師自動帶出 ──
    ok(await val(p, 'r.0.fromDate') === '2026-11-17' && await val(p, 's.teacher') === '', '一開始：日期帶好，申請人還沒選');
    await pick(p, 'r.0.fromPeriod', '2');
    ok(/接著選「班級」/.test(await p.textContent('#planBody [data-hint="0"]')), '選了日期、節次：提示接著選班級');
    await pick(p, 'r.0.cls', '四甲');
    let S = await swap(p);
    ok(S.rows[0].fromSubject === '自然' && await val(p, 'r.0.fromSubject') === '自然', '選了班級：科目自動帶出「自然」');
    ok(S.teacher === '乙老師' && await val(p, 'r.0.teacher') === '乙老師' && await val(p, 's.teacher') === '乙老師', '教師（申請人）自動帶出「乙老師」，上面的申請人也一起帶出');
    await pick(p, 'r.0.fromPeriod', '1');
    S = await swap(p);
    ok(S.teacher === '甲老師' && S.rows[0].fromSubject === '國語' && await val(p, 'r.0.teacher') === '甲老師', '改成第 1 節：科目、教師跟著課表換成「國語、甲老師」');
    await pick(p, 'r.0.fromPeriod', '2');

    // ── 3 調課後：日期 → 節次，班級同一班，科目和教師自動帶出 ──
    ok(await val(p, 'r.0.toCls') === '四甲', '調課後的班級自動顯示同一班「四甲」');
    await p.fill(K('r.0.toDate'), '2026-11-18'); await pick(p, 'r.0.toPeriod', '1');
    S = await swap(p);
    ok(S.rows[0].toSubject === '國語' && await val(p, 'r.0.toSubject') === '國語', '調課後選了日期、節次：科目自動帶出「國語」');
    ok(S.rows[0].partner === '甲老師' && await val(p, 'r.0.partner') === '甲老師', '調課後的教師自動帶出「甲老師」');
    ok(/沒有衝堂/.test(await p.textContent('#planBody [data-chk="swap.0"]')) && !(await p.$eval('#planSave', el => el.disabled)), '檢查通過，可以儲存');
    ok((await p.textContent('#planBody .rowc .dow-tag')).includes('星期二'), '日期下面顯示星期');

    // ── 4 送出去的資料格式不變（後端不用改） ──
    const fd = await p.evaluate(() => formData().swaps[0]);
    ok(JSON.stringify(Object.keys(fd)) === JSON.stringify(['teacher','applyDate','reason','cls','fromDate','fromPeriod','fromSubject','toDate','toPeriod','toSubject','partner','pend']), '儲存的欄位和以前一樣');
    ok(fd.teacher === '乙老師' && fd.cls === '四甲' && fd.fromDate === '2026-11-17' && fd.fromPeriod === '2' && fd.fromSubject === '自然' && fd.toDate === '2026-11-18' && fd.toPeriod === '1' && fd.toSubject === '國語' && fd.partner === '甲老師' && fd.pend === false, '儲存的內容正確');

    // ── 5 科目下拉選單 ──
    const so = await p.$eval(K('r.0.fromSubject'), el => ({groups: [...el.querySelectorAll('optgroup')].map(g => g.label), first: [...el.querySelector('optgroup').children].map(o => o.value), last: el.options[el.options.length - 1].textContent}));
    ok(so.groups[0] === '四甲課表上的科目' && so.first.includes('自然') && so.first.includes('國語'), '科目選單先列這一班課表上的科目（' + so.first.join('、') + '）');
    ok(so.groups[1] === '其他科目' && /自己輸入/.test(so.last), '後面是其他科目，最後可以選「其他（自己輸入）」');
    await pick(p, 'r.0.fromSubject', '數學');
    ok((await swap(p)).rows[0].fromSubject === '數學', '科目可以用下拉選單改');
    await pick(p, 'r.0.fromSubject', '__free__'); await p.waitForTimeout(100);
    ok(await p.$eval(K('r.0.fromSubject'), el => el.tagName === 'INPUT' && el.value === '數學' && document.activeElement === el), '選「其他（自己輸入）」：變成可以打字，原本的科目留著');
    await p.fill(K('r.0.fromSubject'), '補救教學'); await p.keyboard.press('Tab');
    ok((await swap(p)).rows[0].fromSubject === '補救教學', '自己打的科目有存下來');
    await p.click('#planBody [data-unfree="0.fromSubject"]'); await p.waitForTimeout(100);
    ok(await p.$eval(K('r.0.fromSubject'), el => el.tagName === 'SELECT' && el.value === '補救教學'), '按「改用下拉選單」：變回選單，打好的字留在選單裡');
    await pick(p, 'r.0.fromSubject', '自然');

    // ── 6 兩邊的班級是同一班；每一列的教師（申請人）是同一位 ──
    await pick(p, 'r.0.toCls', '五甲'); await p.waitForTimeout(100);
    ok(await val(p, 'r.0.cls') === '五甲' && (await swap(p)).rows[0].cls === '五甲', '改調課後的班級，調課前的班級一起改');
    await pick(p, 'r.0.cls', '四甲'); await p.waitForTimeout(100);
    ok(await val(p, 'r.0.toCls') === '四甲', '改調課前的班級，調課後的班級一起改');
    await pick(p, 'r.0.fromSubject', '');                                       // 清掉科目 → 依課表重新帶出，選單要馬上顯示
    ok(await val(p, 'r.0.fromSubject') === '自然', '科目選成空白：依課表重新帶出，選單馬上顯示「自然」');
    await pick(p, 's.teacher', '乙老師');                                        // 自己選過申請人之後就不再自動換
    await p.click('#addRow'); await p.waitForTimeout(150);
    ok(await val(p, 'r.1.teacher') === '乙老師' && await val(p, 'r.1.cls') === '四甲', '再加一列：教師（申請人）、班級沿用');
    await pick(p, 'r.1.teacher', '甲老師'); await p.waitForTimeout(100);
    ok(await val(p, 's.teacher') === '甲老師' && await val(p, 'r.0.teacher') === '甲老師', '改任何一列的教師（申請人），整張單一起改');
    await pick(p, 's.teacher', '乙老師'); await p.waitForTimeout(100);
    ok(await val(p, 'r.0.teacher') === '乙老師' && await val(p, 'r.1.teacher') === '乙老師', '改上面的申請人，每一列的教師一起改');
    await p.click('#planBody [data-del="1"]'); await p.waitForTimeout(150);

    // ── 7 先選申請人也可以：日期、節次選好，班級、科目自動帶出 ──
    await p.evaluate(async () => { await openPlan('2026-11-17'); plan.kind = 'swap'; renderPlan(); });
    await pick(p, 's.teacher', '乙老師'); await pick(p, 'r.0.fromPeriod', '3');
    S = await swap(p);
    ok(S.rows[0].cls === '五甲' && S.rows[0].fromSubject === '自然' && await val(p, 'r.0.cls') === '五甲' && await val(p, 'r.0.toCls') === '五甲', '先選申請人：選了日期、節次，班級「五甲」、科目「自然」自動帶出');
    ok(!S.autoT, '自己選的申請人不會被自動換掉');
    await pick(p, 'r.0.fromPeriod', '2');
    ok((await swap(p)).rows[0].cls === '四甲' && (await swap(p)).teacher === '乙老師', '改節次：班級跟著課表換成四甲，申請人不變');

    // ── 7b 沒先選申請人、照順序填的單再加一列：新的一列選了節次，班級依申請人的課表換 ──
    await p.evaluate(async () => { await openPlan('2026-11-17'); plan.kind = 'swap'; renderPlan(); });
    await pick(p, 'r.0.fromPeriod', '2'); await pick(p, 'r.0.cls', '四甲');
    await p.click('#addRow'); await p.waitForTimeout(150);
    await pick(p, 'r.1.fromPeriod', '3');
    S = await swap(p);
    ok(S.teacher === '乙老師' && S.rows[1].cls === '五甲' && S.rows[1].fromSubject === '自然' && await val(p, 'r.1.cls') === '五甲', '再加一列選第 3 節：班級依申請人的課表換成「五甲」、科目「自然」，申請人不變');
    await p.click('#planBody [data-del="1"]'); await p.waitForTimeout(150);

    // ── 8 衝堂：跳警示、剛才的選擇取消，下拉選單回到原來的值 ──
    await p.fill(K('r.0.toDate'), '2026-11-18'); await pick(p, 'r.0.toPeriod', '3'); await p.waitForTimeout(200);
    ok(await p.isVisible('#blockModal') && /衝堂/.test(await p.textContent('#blockList')), '調到申請人自己有課的那一節：跳出衝堂警示');
    await p.click('#blockOk');
    ok(await val(p, 'r.0.toPeriod') === '' && (await swap(p)).rows[0].toPeriod === '', '剛才選的節次已取消');
    await pick(p, 'r.0.toPeriod', '1');

    // ── 9 待輸入：日期、節次、科目鎖住，教師可以先選 ──
    await p.check(K('r.0.pend')); await p.waitForTimeout(150);
    const pend = await p.evaluate(() => ['toDate','toPeriod','toSubject','toCls','partner'].map(f => document.querySelector(`#planBody [data-k="r.0.${f}"]`).disabled));
    ok(pend.join() === 'true,true,true,false,false', '勾（待輸入）：調課後的日期、節次、科目不能填，班級、教師還可以選');
    ok(!(await p.$eval('#planSave', el => el.disabled)) && (await p.evaluate(() => formData().swaps[0])).pend === true, '待輸入可以先存檔');
    await p.uncheck(K('r.0.pend')); await p.waitForTimeout(150);
    await p.fill(K('r.0.toDate'), '2026-11-18'); await pick(p, 'r.0.toPeriod', '1');

    // ── 10 版面：不左右捲；無障礙 ──
    const sw = await p.evaluate(() => { const el = document.querySelector('.plan-body'); return Math.max(el.scrollWidth - el.clientWidth, document.documentElement.scrollWidth - document.documentElement.clientWidth); });
    ok(sw <= 0, `排調代課視窗沒有左右捲動（多 ${sw}px）`);
    const clip = await p.evaluate(() => [...document.querySelectorAll('#planBody .swf select, #planBody .swf input')].filter(el => el.getBoundingClientRect().width < 76).map(el => el.dataset.k + ':' + Math.round(el.getBoundingClientRect().width)));
    ok(!clip.length, '每個欄位都夠寬 ' + clip.join(','));
    const h44 = await p.evaluate(() => [...document.querySelectorAll('#planBody .swf select, #planBody .swf input')].every(el => Math.round(el.getBoundingClientRect().height) >= 44));
    ok(h44, '欄位高度至少 44px（手指好點）');
    if (AXE) {
      await p.waitForTimeout(400);                                               // 等「儲存」按鈕的顏色轉場結束再量對比
      const v = await p.evaluate(async src => { if(!window.axe) eval(src); const r = await axe.run(document.querySelector('#planModal'), {resultTypes:['violations']});
        return r.violations.filter(x => x.impact === 'serious' || x.impact === 'critical').map(x => x.id + '(' + x.nodes.map(n => n.html.slice(0, 90)).join(' ／ ') + ')'); }, AXE);
      ok(!v.length, '調課表單無障礙無嚴重問題 ' + v.join(','));
    }

    // ── 11 儲存（示範模式）→ 存得進去 ──
    await p.click('#planSave'); await p.waitForTimeout(900);
    const saved = await p.evaluate(() => demoSaved.filter(e => e.type === 'swap').map(e => [e.dir, e.date, String(e.period), e.cls, e.who, e.other].join('|')));
    ok(saved.some(x => /^調出\|2026-11-17\|2\|四甲/.test(x)) && saved.some(x => /^調入\|2026-11-18\|1\|四甲/.test(x)), '儲存後有調出、調入兩筆（' + saved.length + ' 筆）');

    // ── 12 拍紙本辨識：申請人對不上名單就留空，不依課表猜；課表上沒有的科目照樣留著 ──
    await p.evaluate(async () => { await openPlan('2026-11-17'); plan.kind = 'swap';
      applyScan({records:[{type:'調課', teacher:'看不清楚', cls:'四甲', date:'2026-11-19', periods:['2'], subject:'自然科學', toDate:'2026-11-20', toPeriods:['1'], toSubject:'', other:'甲老師'}]}); });
    await p.waitForTimeout(150);
    S = await swap(p);
    ok(S.teacher === '' && await val(p, 'r.0.teacher') === '', '照片上的申請人對不上名單：留空請管理者選（不自動猜）');
    ok(await val(p, 'r.0.fromSubject') === '自然科學' && await p.$eval(K('r.0.fromSubject'), el => el.classList.contains('scanned')), '照片上的科目不在課表裡：照樣顯示在選單，並標黃框');
    await pick(p, 'r.0.fromPeriod', '2');
    ok((await swap(p)).teacher === '', '之後改其他欄位，申請人還是留空');
    await pick(p, 'r.0.teacher', '乙老師');
    ok((await swap(p)).teacher === '乙老師' && !/還沒填/.test(await p.textContent('#planBody [data-chk="swap.0"]')), '管理者自己選了申請人就可以繼續');
    await p.evaluate(() => { resetPlan(); closePlan(); });

    // ── 13 「修改」調課：同樣的順序 ──
    await p.evaluate(() => { const e = state.events.find(x => x.type === 'swap' && x.id === '調-001'); openFix(fixRef(e).key); });
    await p.waitForTimeout(250);
    const fxs = await p.evaluate(() => [...document.querySelectorAll('#fixBody .fx-side')].map(s => ({cap: s.querySelector('.fx-cap').firstChild.textContent.trim(),
      labels: [...s.querySelectorAll('.fix-grid > div > label')].map(l => l.textContent.trim()), keys: [...s.querySelectorAll('.fix-grid [data-fk]')].map(el => el.dataset.fk), tags: [...s.querySelectorAll('.fix-grid [data-fk]')].map(el => el.tagName + (el.type === 'date' ? ':date' : ''))})));
    ok(fxs.length === 2 && fxs[0].cap === '調課前' && fxs[1].cap === '調課後', '「修改」調課也分成調課前、調課後');
    ok(fxs[0].labels.join() === '日期,節次,班級,科目,教師（申請人）' && fxs[0].keys.join() === 'fromDate,fromPeriod,cls,fromSubject,teacher', '「修改」調課前：' + fxs[0].labels.join(' → '));
    ok(fxs[1].labels.join() === '日期,節次,班級,科目,教師（調(代)課教師）' && fxs[1].keys.join() === 'toDate,toPeriod,cls,toSubject,partner', '「修改」調課後：' + fxs[1].labels.join(' → '));
    ok(fxs.every(s => s.tags.join() === 'INPUT:date,SELECT,SELECT,SELECT,SELECT'), '「修改」的節次、班級、科目、教師都是下拉選單');
    ok(await p.$eval('#fx-toSubject', el => el.value === '自然') && await p.$eval('#fx-fromSubject', el => el.value === '國語') && await p.$eval('#fx-cls2', el => el.value === '四甲'), '「修改」帶出原本的內容');
    await p.selectOption('#fx-cls2', '五甲');
    ok(await p.$eval('#fx-cls', el => el.value === '五甲') && await p.evaluate(() => fx.cur.cls === '五甲'), '「修改」改調課後的班級，調課前的班級一起改');
    ok(await p.$eval('#fx-fromSubject', el => el.querySelector('optgroup').label === '五甲課表上的科目' && el.value === '國語'), '科目選單跟著換成五甲的科目，選好的值不變');
    await p.selectOption('#fx-cls', '四甲');
    await p.selectOption('#fx-toPeriod', '3'); await p.waitForTimeout(100);
    ok(await p.$eval('#fx-toSubject', el => el.value) === '社會' && await p.evaluate(() => fx.cur.toSubject === '社會'), '「修改」改調整後節次：科目跟著課表換成「社會」');
    await p.selectOption('#fx-fromSubject', '__free__'); await p.waitForTimeout(100);
    ok(await p.$eval('#fx-fromSubject', el => el.tagName === 'INPUT' && el.value === '國語'), '「修改」的科目也可以選「其他（自己輸入）」');
    await p.fill('#fx-fromSubject', '閱讀'); await p.click('#fixBody [data-fxunfree="fromSubject"]'); await p.waitForTimeout(100);
    ok(await p.$eval('#fx-fromSubject', el => el.tagName === 'SELECT' && el.value === '閱讀'), '「修改」按「改用下拉選單」：打好的字留在選單裡');
    await p.click('#fixActs [data-fxa="next"]'); await p.waitForTimeout(150);
    const diff = await p.$$eval('#fixBody .fix-diff tbody tr', rows => rows.map(r => [...r.cells].map(c => c.textContent).join('|')));
    ok(diff.join('；') === '原科目|國語|閱讀；調整後節次|第 2 節|第 3 節；調整後科目|自然|社會', '確認表列出改了什麼（' + diff.join('；') + '）');
    if (AXE) {
      await p.click('#fixActs [data-fxa="back"]'); await p.waitForTimeout(100);
      const v = await p.evaluate(async src => { if(!window.axe) eval(src); const r = await axe.run(document.querySelector('#fixModal'), {resultTypes:['violations']});
        return r.violations.filter(x => x.impact === 'serious' || x.impact === 'critical').map(x => x.id + '(' + x.nodes.map(n => n.html.slice(0, 90)).join(' ／ ') + ')'); }, AXE);
      ok(!v.length, '「修改」調課無障礙無嚴重問題 ' + v.join(','));
    }
    const fsw = await p.evaluate(() => { const c = document.querySelector('.fix-card'); return c.scrollWidth - c.clientWidth; });
    ok(fsw <= 0, `「修改」視窗沒有左右捲動（多 ${fsw}px）`);
    await p.evaluate(() => closeFix());

    // ── 14 代課的「修改」沒有被動到 ──
    await p.evaluate(() => { const e = state.events.find(x => x.type === 'sub'); openFix(fixRef(e).key); });
    await p.waitForTimeout(150);
    ok((await p.$$eval('#fixBody .fix-grid > div > label', ls => ls.map(l => l.textContent).join())) === '日期,節次,班級,科目,請假老師,假別,代課老師,備註' && !(await p.$('#fixBody .fx-side')), '代課的「修改」維持原樣');
    await p.evaluate(() => closeFix());

    ok(!errs.length, '沒有 JS 錯誤 ' + errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `\n✗ ${fails} 項沒過` : '\n✓ 全部通過');
  process.exit(fails ? 1 : 0);
})();
