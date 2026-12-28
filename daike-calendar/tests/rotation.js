// 代導師輪值提醒測試（示範模式）。先 python3 -m http.server 8765，再 node daike-calendar/tests/rotation.js
const {chromium} = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/index.html?demo=1';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if(!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({viewport:{width:1280,height:900}})).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
  await p.goto(BASE); await p.waitForSelector('#name option:not([value=""])', {state:'attached'});
  await p.selectOption('#name', '王教務'); await p.fill('#pw', 'demo'); await p.click('#loginForm button[type=submit]');
  await p.waitForFunction(() => typeof state !== 'undefined' && state.cred && document.querySelectorAll('#pageTabs [data-pg]').length > 0);
  // 1 沒有設定：顯示設定入口
  await p.evaluate(() => { localStorage.removeItem(K + 'rotList2'); localStorage.removeItem(K + 'rotAnchor2'); });
  const r1 = await p.evaluate(() => rotHint('t', '', ''));
  ok(/設定輪值順序/.test(r1), '沒設定、名單上也沒有內建順序的老師時有「設定輪值順序」入口');
  // 1b 程式內建的順序（115.12.11 校長排定；姓名雜湊）：用代稱測，換掉 ROT_DEFAULT 的雜湊
  const bi = await p.evaluate(() => {
    const keep = ROT_DEFAULT.order, keepT = state.teachers, keepS = state.school, keepE = state.events;
    ROT_DEFAULT.order = [[nameHash('甲師')], [nameHash('乙師')], [nameHash('丙師')], [nameHash('丁師')]];
    TUTOR_FEE_T.add(nameHash('甲師'));
    localStorage.setItem(K + 'rotList', JSON.stringify(['子', '丑']));      // 11/16 舊版存的：不再使用
    state.teachers = ['丁師', '甲師', '乙師', '丙師', '戊師']; state.school = [];
    state.events = [{type:'tutor', who:'乙師', date:'2026-10-16'}];        // 起算前的不算
    const a = ROT.next();
    state.events.push({type:'tutor', who:'甲師', date:'2026-11-17'}, {type:'tutor', who:'戊師', date:'2026-11-20'});   // 戊師不在輪值裡，不影響
    const b = ROT.next();
    state.events.push({type:'tutor', who:'乙師', date:'2026-12-14'});
    const c = ROT.next(), h = rotHint('t', '', ''), line = rotLine(), local = ROT.isLocal();
    ROT.save(['丙師', '甲師'], {name:'丙師', date:'2026-12-01'}); const d = ROT.next().name, ed = rotEditor();
    ROT.save(null); const e = ROT.next().name;
    localStorage.removeItem(K + 'rotList');
    ROT_DEFAULT.order = keep; state.teachers = keepT; state.school = keepS; state.events = keepE; TUTOR_FEE_T.delete(nameHash('甲師'));
    return {a: a.name, aLast: a.last, b: b.name, c: c.name, after: c.after.join(','), h, line, local, d, ed, e};
  });
  ok(bi.a === '甲師' && !bi.aLast, '內建順序 11/17 起第 1 輪是甲師（' + bi.a + '），舊版存的順序不用');
  ok(bi.b === '乙師', '甲師 11/17 代了 → 輪到乙師；不在輪值裡的人代導不影響（' + bi.b + '）');
  ok(bi.c === '丙師' && bi.after === '丁師,甲師,乙師', '乙師 12/14 代了 → 下次丙師，之後 丁師→甲師→乙師（' + bi.c + '；' + bi.after + '）');
  ok(/這一次輪到 丙師<\/b>（無代導費用）/.test(bi.h) && /甲師（133 元）/.test(bi.h), '提示寫出代導費：丙師無代導費、甲師 133 元');
  ok(/下次輪到 <b>丙師<\/b>（無代導費用），之後 丁師 → 甲師 → 乙師。上一次是 12\/14（一）乙師/.test(bi.line), '工作台那一行：' + bi.line.replace(/<\/?b>/g, ''));
  ok(!bi.local && bi.d === '甲師' && /改回校長排定的順序/.test(bi.ed) && bi.e === '丙師', '這台電腦另存順序會優先，「改回校長排定的順序」就回到內建（' + bi.d + '→' + bi.e + '）');
  // 2 起算點＝甲（11/17），之後沒有紀錄 → 下一位乙
  const t = await p.evaluate(() => {
    ROT.save(['甲','乙','丙','丁','戊'], {name:'甲', date:'2026-11-17'}); state.school = []; state.events = [];
    const a = ROT.next().name;
    // 乙之後輪到丙；丙那天有事，改由下一位丁代 → 兩人調換（115.12.28）：下次仍是丙，丙代完跳過丁
    state.events = [{type:'tutor', who:'乙', date:'2026-11-20'}, {type:'tutor', who:'乙', date:'2026-11-23'}, {type:'tutor', who:'丁', date:'2026-12-01'}];
    const b2 = ROT.next().name;
    state.events.push({type:'tutor', who:'丙', date:'2026-12-02'});
    const c = ROT.next().name;
    state.events.push({type:'tutor', who:'丁', date:'2026-12-03'}, {type:'tutor', who:'戊', date:'2026-12-04'}, {type:'tutor', who:'甲', date:'2026-12-05'});
    const d = ROT.next().name;
    state.events = [{type:'tutor', who:'乙', date:'2026-11-10'}];   // 起算日之前的不算
    const e2 = ROT.next().name;
    return [a, b2, c, d, e2];
  });
  ok(t[0] === '乙', '11/17 甲之後輪到乙（' + t[0] + '）');
  ok(t[1] === '丙', '乙連代兩天算一次，下一位丁先代＝調換，仍輪到丙（' + t[1] + '）');
  ok(t[2] === '戊', '丙代了以後跳過已經先代的丁，輪到戊（' + t[2] + '）');
  ok(t[3] === '乙', '丁、戊、甲都照順序，下一位回到乙（' + t[3] + '）');
  ok(t[4] === '乙', '起算日以前的紀錄不算（' + t[4] + '）');
  // 115.12.28 調換：輪到的人請假 → 提示改選下一位；別人（不是下一位）代，輪到的人不變
  const sw = await p.evaluate(() => {
    ROT.save(['甲','乙','丙','丁','戊'], {name:'甲', date:'2026-11-17'}); state.school = [];
    state.events = [{type:'absent', who:'乙', date:'2026-12-10', scope:'全天'}];
    const h1 = rotHint('t', '', '2026-12-10'), h2 = rotHint('t', '丙', '2026-12-10');
    state.events = [{type:'tutor', who:'丙', date:'2026-12-10'}];
    const R = ROT.next(), line = rotLine();
    state.events.push({type:'absent', who:'乙', date:'2026-12-10', scope:'全天'});
    const h3 = rotHint('t', '丙', '2026-12-10');          // 登記 12/10 本身：那天的紀錄不算「上一次」
    state.events = state.events.filter(e => e.type === 'tutor');
    state.events.push({type:'tutor', who:'乙', date:'2026-12-11'});
    const R2 = ROT.next();
    state.events = [{type:'tutor', who:'戊', date:'2026-12-10'}];
    const R3 = ROT.next();
    state.events = [];
    return {h1, h2, h3, a: R.name, after: R.after.join(','), line, b: R2.name, after2: R2.after.join(','), c: R3.name};
  });
  ok(/這一次輪到 丙/.test(sw.h1) && /原本輪到 乙，他這天請假/.test(sw.h1) && /下一次輪到 乙/.test(sw.h1) && /data-name="丙"/.test(sw.h1), '輪到的乙請假：提示直接寫「這一次輪到 丙」、下一次輪到乙，按鈕選丙');
  ok(/之後依序：乙（[^）]*） → 丁（[^）]*）/.test(sw.h1), '調換時「之後依序」從乙開始、跳過丙（' + (sw.h1.match(/之後依序：[^<]*/) || [''])[0] + '）');
  ok(/目前選的就是他/.test(sw.h2), '選了丙：顯示 ✓');
  ok(/這一次輪到 丙/.test(sw.h3) && !/上一次是 12\/10/.test(sw.h3) && /目前選的就是他/.test(sw.h3), '看 12/10 這一天：那天已登記的丙不算「上一次」，仍寫「這一次輪到 丙」✓');
  ok(sw.a === '乙' && sw.after === '丁,戊,甲,丙', '丙先代＝調換：下次仍是乙，之後 丁→戊→甲→丙（' + sw.a + '；' + sw.after + '）');
  ok(/和乙調換/.test(sw.line), '工作台那一行寫出調換：' + sw.line.replace(/<\/?b>/g, ''));
  ok(sw.b === '丁' && sw.after2 === '戊,甲,乙,丙', '乙代完跳過丙 → 輪到丁（' + sw.b + '；' + sw.after2 + '）');
  ok(sw.c === '乙', '不是下一位的人（戊）代：輪到的人不變（' + sw.c + '）');
  // 3 畫面：代導師分頁有提醒、一鍵選人
  await p.evaluate(() => { state.events = []; state.school = []; openPlan && 0; });
  await p.evaluate(() => { const b = document.querySelector('[data-open-plan],#planBtn,#openPlan'); if(b) b.click(); else if(typeof openPlan === 'function') openPlan(); });
  await p.waitForTimeout(300);
  await p.evaluate(() => { plan.kind = 'tutor'; renderPlan(); });
  const hint = await p.textContent('.rot-hint');
  ok(/這一次輪到 乙/.test(hint), '代導師分頁顯示「這一次輪到 乙」');
  ok(await p.isVisible('.rot-set'), '有輪值順序設定');
  await p.click('[data-rotpick="t"]');
  ok(await p.evaluate(() => plan.tutor.sub) === '乙', '按「選 乙」會填進代導師');
  ok(/目前選的就是他/.test(await p.textContent('.rot-hint')), '選了輪到的人顯示 ✓');
  await p.evaluate(() => { plan.tutor.sub = '丁'; renderPlan(); });
  ok(/下一次仍然輪到 乙/.test(await p.textContent('.rot-hint')), '改選別人會說明下次仍輪到乙');
  // 4 儲存設定
  await p.evaluate(() => { document.querySelector('.rot-set').open = true; });
  await p.fill('#rotList', '子\n丑\n寅'); await p.fill('#rotLast', '丑'); await p.fill('#rotDate', '2026-11-18'); await p.click('#rotSave');
  ok(await p.evaluate(() => ROT.next().name) === '寅', '重新儲存順序後輪到寅');
  // 5 假日：週六、週日預設不列，勾選後列出；只選一天（週六）直接列
  const wk = await p.evaluate(() => { plan.tutor.from = '2026-11-20'; plan.tutor.to = '2026-11-23'; plan.tutor.weekend = false; const a = tutDays().length;
    plan.tutor.weekend = true; const b = tutDays().length; plan.tutor.weekend = false; plan.tutor.from = '2026-11-21'; plan.tutor.to = ''; const c = tutDays().length; return [a, b, c]; });
  ok(wk[0] === 2 && wk[1] === 4 && wk[2] === 1, '代導師：預設跳過週末(' + wk[0] + ')、勾選後列出(' + wk[1] + ')、只選週六一天直接列(' + wk[2] + ')');
  // 6 年曆週六、週日格子也有「＋」，請假也能列單日週末
  await p.evaluate(() => { const m = document.getElementById('planModal'); if(!m.hidden && typeof closePlan === 'function') closePlan(); showPage('cal'); });
  await p.waitForTimeout(300);
  const plus = await p.evaluate(() => [...document.querySelectorAll('#year .d.we:not(.out):not(.empty)')].filter(c => c.querySelector('.addp')).length);
  ok(plus > 0, '年曆週六、週日格子有「＋」可補登（' + plus + ' 格）');
  const ab = await p.evaluate(() => { plan.absent.from = '2026-11-21'; plan.absent.to = ''; const a = absDays().length; plan.absent.from = '2026-11-20'; plan.absent.to = '2026-11-23'; plan.absent.weekend = false; const b = absDays().length; plan.absent.weekend = true; const c = absDays().length; return [a, b, c]; });
  ok(ab[0] === 1 && ab[1] === 2 && ab[2] === 4, '請假：只選週六一天直接列(' + ab[0] + ')、預設跳週末(' + ab[1] + ')、勾選列出(' + ab[2] + ')');
  ok(errs.length === 0, '沒有 JS 錯誤 ' + errs.join(';'));
  await b.close(); console.log(fails ? `\n✗ ${fails} 項失敗` : '\n✓ 全部通過'); process.exit(fails ? 1 : 0);
})();
