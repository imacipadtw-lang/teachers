// 衝堂警示詳情測試（示範模式，不碰正式資料）。115.12.8 管理者要求：
//   「任何設定之後出現一定要衝堂警示，例如這位老師有課、或已經跟其他老師代調課；顯示時顯示詳情」
// 用法（在倉庫根目錄）：cd daike-calendar && python3 -m http.server 8765 &  →  node daike-calendar/tests/clash-detail.js
// 示範課表：乙老師＝科任，每天第 2 節四甲自然、第 3 節五甲自然；甲老師＝四甲導師；丙老師＝五甲導師；丁老師＝六甲導師（第 1～4 節）。
// 測試用紀錄（固定日期，不跟著今天的日期變）：
//   代-11511001　11/17（二）第 1 節 六甲 國語：丁老師請事假，甲老師代
//   調-11511002　甲老師 11/18（三）第 1 節 四甲 國語 ⇄ 乙老師 11/19（四）第 2 節 自然
//   假-11511003　丙老師 11/20（五）上午 公假（請假登記）
const {chromium} = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/index.html?demo=1';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if(!c) fails++; };
let AXE = null; try { AXE = require('fs').readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch(e) {}
const K = k => `#planBody [data-k="${k}"]`;

async function login(p){
  await p.goto(BASE); await p.waitForSelector('#name option:not([value=""])', {state:'attached'});
  await p.selectOption('#name', '王教務'); await p.fill('#pw', 'demo'); await p.click('#loginForm button[type=submit]');
  await p.waitForFunction(() => typeof state !== 'undefined' && state.cred && document.querySelectorAll('#pageTabs [data-pg]').length > 0);
}
const seed = p => p.evaluate(async () => {
  await ensureMeta();
  const sw = {type:'swap', id:'調-11511002', teacher:'甲老師', partner:'乙老師', cls:'四甲', fromDate:'2026-11-18', fromPeriod:'1', fromSubject:'國語', toDate:'2026-11-19', toPeriod:'2', toSubject:'自然', who:'甲老師', other:'乙老師', subject:'', note:''};
  const b = {date:'2026-11-17', period:'1', cls:'六甲', subject:'國語', leaveType:'事假', note:'', id:'代-11511001'};
  const EV = [{...b, type:'sub', who:'甲老師', other:'丁老師'}, {...b, type:'leave', who:'丁老師', other:'甲老師'},
    {...sw, date:'2026-11-18', period:'1', dir:'調出'}, {...sw, date:'2026-11-19', period:'2', dir:'調入'},
    {type:'absent', who:'丙老師', other:'', date:'2026-11-20', scope:'上午', periods:[], leaveType:'公假', id:'假-11511003', note:''}];
  state.meta.ev = EV; state.events = EV.map(e => Object.assign({}, e)); state.school = [];
});
const open = (p, kind, date) => p.evaluate(async ([kind, date]) => { await openPlan(date); plan.kind = kind; renderPlan(); }, [kind, date]);
// 目前跳出的警示：標題、說明、每一則訊息和它下面的詳情
const block = p => p.evaluate(() => $('#blockModal').hidden ? null : {title: $('#blockTitle').textContent, sub: $('#blockSub').textContent, tip: $('.block-tip').textContent,
  items: [...document.querySelectorAll('#blockList > li')].map(li => ({m: li.firstChild.textContent, more: [...li.querySelectorAll('.bl-more li')].map(x => x.textContent)}))});
const closeBlock = async p => { await p.click('#blockOk'); await p.waitForTimeout(80); };

(async () => {
  const b = await chromium.launch();
  for (const [label, vp] of [['desk', {width:1440, height:900}], ['phone', {width:390, height:844}]]) {
    console.log(`\n[${label}]`);
    const ctx = await b.newContext({viewport: vp}); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
    await login(p); await seed(p);

    // ── 1 代課：選的老師那一節有課、又已經代別人的課 → 警示＋詳情，選擇取消 ──
    await open(p, 'sub', '2026-11-17');
    await p.selectOption(K('u.leaver'), '丙老師'); await p.waitForTimeout(200);
    await p.selectOption(K('r.0.sub'), '甲老師'); await p.waitForTimeout(150);
    let B = await block(p);
    ok(B && /衝堂警示/.test(B.title) && B.items.length === 1 && /^衝堂：代課老師甲老師在11\/17（二）第1節已經有/.test(B.items[0].m), '代課選了那一節有課的老師：跳出衝堂警示');
    ok(B && B.items[0].more.includes('四甲 國語：課表上 甲老師 這一節本來就有課'), '詳情：課表上是哪一班、什麼課（' + (B && B.items[0].more[0]) + '）');
    ok(B && B.items[0].more.includes('六甲 國語：甲老師 這一節已經代 丁老師 的課（丁老師請事假）（序號 代-11511001）'), '詳情：已經代誰的課、假別、序號（' + (B && B.items[0].more[1]) + '）');
    await closeBlock(p);
    ok(await p.$eval(K('r.0.sub'), el => el.value) === '' && await p.evaluate(() => plan.sub.rows[0].sub === ''), '剛才的選擇已經取消');

    // ── 2 一次填好：跳過的那幾節也跳出警示＋詳情 ──
    await p.selectOption('#fillAll', '甲老師'); await p.waitForTimeout(200);
    B = await block(p);
    const filled = await p.evaluate(() => plan.sub.rows.map(r => r.period + ':' + r.sub).join(','));
    ok(B && /沒有填/.test(B.sub) && B.items.length >= 2 && B.items.every(x => x.more.length >= 1), `「一次填好」跳過的節：跳出警示，每一則都有詳情（${B ? B.items.length : 0} 則）`);
    ok(/2:甲老師/.test(filled) && /1:(,|$)/.test(filled), '有空的那一節填好、會衝堂的沒填（' + filled + '）');
    await closeBlock(p);

    // ── 3 代課：選的老師那一節已經和別人調課 → 詳情寫出和誰調、哪兩節、序號 ──
    await open(p, 'sub', '2026-11-18');
    await p.selectOption(K('u.leaver'), '丙老師'); await p.waitForTimeout(200);
    await p.selectOption(K('r.0.sub'), '乙老師'); await p.waitForTimeout(150);
    B = await block(p);
    ok(B && /調課（調-11511002）/.test(B.items[0].m) && B.items[0].more[0] === '四甲：乙老師 已經和 甲老師 調課，這一節改由 乙老師 上（甲老師 11/18（三）第1節 國語 ⇄ 乙老師 11/19（四）第2節 自然）（序號 調-11511002）', '已經和別人調課：詳情寫出和誰調、哪兩節、序號（' + (B && B.items[0].more[0]) + '）');
    ok(B && /有空/.test(B.tip), '代課的提示：改請這一節有空的老師');
    await closeBlock(p);

    // ── 4 代課：這一節已經登記過 → 重複登錄＋那一筆的內容 ──
    await open(p, 'sub', '2026-11-17');
    await p.selectOption(K('u.leaver'), '丁老師'); await p.waitForTimeout(200);
    await p.click('#addRow'); await p.waitForTimeout(100);
    const last = await p.evaluate(() => plan.sub.rows.length - 1);
    await p.selectOption(K(`r.${last}.period`), '1'); await p.waitForTimeout(150);
    B = await block(p);
    ok(B && /重複登錄/.test(B.title) && /已經登記過（代-11511001，甲老師代）/.test(B.items[0].m) && B.items[0].more[0] === '第1節 六甲 國語：丁老師 請事假，由 甲老師 代課（序號 代-11511001）', '已經登記過的節：重複登錄警示＋原本那一筆的內容（' + (B && B.items[0].more[0]) + '）');
    await closeBlock(p);

    // ── 5 調課：對調老師那天有請假登記 → 詳情寫假別、範圍、序號 ──
    await open(p, 'swap', '2026-11-20');
    await p.selectOption(K('s.teacher'), '乙老師'); await p.selectOption(K('r.0.fromPeriod'), '3');
    await p.fill(K('r.0.toDate'), '2026-11-19'); await p.selectOption(K('r.0.toPeriod'), '1'); await p.waitForTimeout(150);
    B = await block(p);
    ok(B && B.items[0].m === '丙老師在11/20（五）有請假紀錄（請假登記：上午）' && B.items[0].more[0] === '請假登記：丙老師 請公假，上午（序號 假-11511003）', '調課的對調老師那天請假：詳情寫假別、範圍、序號（' + (B && B.items[0].more[0]) + '）');
    ok(B && /日期、節次/.test(B.tip), '調課的提示：改選其他日期、節次或換一位老師');
    await closeBlock(p);
    ok(await p.$eval(K('r.0.toPeriod'), el => el.value) === '', '調課：剛才選的節次已經取消');

    // ── 6 調課：老師那天只有別節請假（代課單）→ 寫出是哪一節請假、誰代，並說明整天都不能排 ──
    await open(p, 'swap', '2026-11-18');
    await p.selectOption(K('s.teacher'), '丁老師'); await p.selectOption(K('r.0.fromPeriod'), '2');
    await p.fill(K('r.0.toDate'), '2026-11-17'); await p.selectOption(K('r.0.toPeriod'), '3'); await p.waitForTimeout(150);
    B = await block(p);
    ok(B && B.items[0].m === '丁老師在11/17（二）有請假紀錄' && B.items[0].more[0] === '第1節 六甲 國語：丁老師 請事假，由 甲老師 代課（序號 代-11511001）', '只寫「有請假紀錄」的也有詳情：哪一節、哪一班、請什麼假、誰代、序號');
    ok(B && /整天請假/.test(B.items[0].more[1] || '') && /第3節也不能排/.test(B.items[0].more[1] || ''), '另一節才請假：說明代課單上的請假整天都算（' + (B && B.items[0].more[1]) + '）');
    await closeBlock(p);

    // ── 7 調課：申請人調過去的那一節自己有課 → 詳情 ──
    await open(p, 'swap', '2026-11-17');
    await p.selectOption(K('s.teacher'), '乙老師'); await p.selectOption(K('r.0.fromPeriod'), '2');
    await p.fill(K('r.0.toDate'), '2026-11-18'); await p.selectOption(K('r.0.toPeriod'), '3'); await p.waitForTimeout(150);
    B = await block(p);
    ok(B && /^衝堂：乙老師在11\/18（三）第3節已經有 五甲（課表上的課）/.test(B.items[0].m) && B.items[0].more[0] === '五甲 自然：課表上 乙老師 這一節本來就有課', '調課調到自己有課的那一節：詳情寫哪一班什麼課');
    await closeBlock(p);

    // ── 8 代導師：代導師那天請假 → 詳情 ──
    await open(p, 'tutor', '2026-11-20');
    await p.selectOption(K('t.leaver'), '甲老師'); await p.waitForTimeout(150);
    await p.selectOption(K('t.sub'), '丙老師'); await p.waitForTimeout(150);
    B = await block(p);
    ok(B && /代導師丙老師在11\/20（五）有請假紀錄/.test(B.items[0].m) && B.items[0].more[0] === '請假登記：丙老師 請公假，上午（序號 假-11511003）', '代導師那天請假：警示＋詳情');
    await closeBlock(p);

    // ── 9 照片辨識帶進來就衝堂：一樣跳出警示；那一列的紅框也有詳情；不能儲存 ──
    await p.evaluate(async () => { await openPlan('2026-11-17'); applyScan({records:[{type:'代課', teacher:'丙老師', date:'2026-11-17', periods:['1'], cls:'五甲', subject:'國語', leaveType:'公假', other:'甲老師'}]}); });
    await p.waitForTimeout(200);
    B = await block(p);
    ok(B && /照片上的安排/.test(B.sub) && B.items[0].more.length === 2, '照片辨識的安排會衝堂：填好以後跳出警示＋詳情');
    await closeBlock(p);
    const box = await p.evaluate(() => { const el = document.querySelector('#planBody [data-chk="sub.0"] .chk.stop'); return el ? {more: [...el.querySelectorAll('.bl-more li')].map(x => x.textContent), dis: $('#planSave').disabled, sub: plan.sub.rows[0].sub} : null; });
    ok(box && box.more.length === 2 && /已經代 丁老師 的課/.test(box.more.join()) && box.dis && box.sub === '甲老師', '那一列下面的紅框也列出詳情，欄位留著給管理者改，不能儲存');
    await p.evaluate(() => $('#planSave').onclick()); await p.waitForTimeout(150);
    B = await block(p);
    ok(B && /不能儲存/.test(B.sub) && B.items[0].more.length === 2, '硬要儲存：再跳一次警示（附詳情）');
    await closeBlock(p);

    // ── 10 版面、無障礙 ──
    await p.selectOption(K('r.0.sub'), '乙老師'); await p.waitForTimeout(100);       // 乙老師第 1 節有空 → 不衝堂
    ok(await p.evaluate(() => $('#blockModal').hidden && !document.querySelector('#planBody .chk.stop')), '改選有空的老師：沒有警示，紅框消失');
    await p.selectOption(K('r.0.sub'), '甲老師'); await p.waitForTimeout(450);
    const fit = await p.evaluate(() => { const c = document.querySelector('.block-card'), r = c.getBoundingClientRect(); return {w: c.scrollWidth - c.clientWidth, inside: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1}; });
    ok(fit.w <= 0 && fit.inside, '警示視窗在畫面內、沒有左右捲動');
    if (AXE) {
      const v = await p.evaluate(async src => { if(!window.axe) eval(src); const r = await axe.run(document.querySelector('#blockModal'), {resultTypes:['violations']});
        return r.violations.filter(x => x.impact === 'serious' || x.impact === 'critical').map(x => x.id + '(' + x.nodes.map(n => n.html.slice(0, 80)).join(' ／ ') + ')'); }, AXE);
      ok(!v.length, '警示視窗無障礙無嚴重問題 ' + v.join(','));
    }
    await closeBlock(p);
    await p.evaluate(() => { resetPlan(); closePlan(); });

    // ── 11 「修改」：改了會衝堂 → 一樣跳出警示＋詳情；確認前再列一次；沒有改到衝堂的不跳 ──
    await p.evaluate(() => { const e = state.events.find(x => x.type === 'swap' && x.id === '調-11511002'); openFix(fixRef(e).key); });
    await p.waitForTimeout(200);
    await p.selectOption('#fx-fromSubject', '數學'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => $('#blockModal').hidden), '「修改」只改科目：不會跳警示');
    await p.selectOption('#fx-toPeriod', '1'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => $('#blockModal').hidden), '「修改」改到沒有衝堂的節：不會跳警示');
    await p.fill('#fx-toDate', '2026-11-17'); await p.dispatchEvent('#fx-toDate', 'change'); await p.waitForTimeout(150);
    B = await block(p);
    ok(B && /這樣修改會衝堂/.test(B.sub) && /^衝堂：甲老師在11\/17（二）第1節已經有 六甲（代 丁老師 的課）/.test(B.items[0].m) && /已經代 丁老師 的課（丁老師請事假）（序號 代-11511001）/.test(B.items[0].more[0] || ''), '「修改」改到會衝堂的日期：跳出警示＋詳情（' + (B && B.items[0].more[0]) + '）');
    await closeBlock(p);
    await p.click('#fixActs [data-fxa="next"]'); await p.waitForTimeout(150);
    const cf = await p.evaluate(() => { const el = document.querySelector('#fixBody .fix-now.bad'); return {txt: el ? el.textContent : '', more: el ? el.querySelectorAll('.bl-more li').length : 0, btn: document.querySelector('#fixActs [data-fxa="save"]').textContent}; });
    ok(/這樣改會衝堂/.test(cf.txt) && cf.more >= 1 && /仍要修改/.test(cf.btn), '「修改」確認前再列一次衝堂與詳情，按鈕改成「仍要修改」');
    if (AXE) {
      const v = await p.evaluate(async src => { if(!window.axe) eval(src); const r = await axe.run(document.querySelector('#fixModal'), {resultTypes:['violations']});
        return r.violations.filter(x => x.impact === 'serious' || x.impact === 'critical').map(x => x.id + '(' + x.nodes.map(n => n.html.slice(0, 80)).join(' ／ ') + ')'); }, AXE);
      ok(!v.length, '「修改」確認畫面無障礙無嚴重問題 ' + v.join(','));
    }
    await p.click('#fixActs [data-fxa="back"]'); await p.waitForTimeout(100);
    await p.fill('#fx-toDate', '2026-11-19'); await p.dispatchEvent('#fx-toDate', 'change'); await p.selectOption('#fx-toPeriod', '2'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => $('#blockModal').hidden), '「修改」改回原本的時間：沒有警示');
    await p.click('#fixActs [data-fxa="next"]'); await p.waitForTimeout(150);
    ok(!(await p.$('#fixBody .fix-now.bad')) && (await p.textContent('#fixActs [data-fxa="save"]')) === '確認修改', '沒有衝堂時確認畫面照舊');
    await p.evaluate(() => closeFix());
    // 代課的「修改」：把代課老師改成那一節有課的人
    await p.evaluate(() => { const e = state.events.find(x => x.type === 'sub' && x.id === '代-11511001'); openFix(fixRef(e).key); });
    await p.waitForTimeout(200);
    await p.selectOption('#fx-sub', '丙老師'); await p.waitForTimeout(150);
    B = await block(p);
    ok(B && /^衝堂：代課老師丙老師在11\/17（二）第1節已經有 五甲（課表上的課）/.test(B.items[0].m) && B.items[0].more[0] === '五甲 國語：課表上 丙老師 這一節本來就有課', '代課的「修改」把代課老師改成有課的人：警示＋詳情');
    await closeBlock(p);
    await p.evaluate(() => closeFix());

    ok(!errs.length, '沒有 JS 錯誤 ' + errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `\n✗ ${fails} 項沒過` : '\n✓ 全部通過');
  process.exit(fails ? 1 : 0);
})();
