// 115.12.17 管理員標示測試（示範模式）：登入名單、上方身分、問候語、查看哪位老師、密碼狀態，管理員的名字後面都有「（管理員）」，選單的值仍是姓名
// 用法同 smoke.js：先在 daike-calendar 開 python3 -m http.server 8765，再 node daike-calendar/tests/admin-label.js
const {chromium} = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/index.html?demo=1';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if(!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({viewport:{width:1280,height:900}})).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
  await p.goto(BASE); await p.waitForSelector('#name option:not([value=""])', {state:'attached'});
  await p.waitForFunction(() => (state.admins || []).length > 0);
  const opts = await p.$$eval('#name option', os => os.map(o => ({v: o.value, t: o.textContent})));
  ok(opts.some(o => o.v === '王教務' && o.t === '王教務（管理員）'), '登入名單：管理員寫「王教務（管理員）」，值仍是「王教務」');
  ok(opts.filter(o => /管理員/.test(o.t)).length === 1 && opts.some(o => o.v === '甲老師' && o.t === '甲老師'), '一般老師沒有標示');
  await p.selectOption('#name', '王教務'); await p.fill('#pw', 'demo'); await p.click('#loginForm button[type=submit]');
  await p.waitForFunction(() => typeof state !== 'undefined' && state.cred && document.querySelectorAll('#pageTabs [data-pg]').length > 0);
  ok(/王教務（管理員）/.test(await p.textContent('#who')), '上方身分：王教務（管理員）');
  const va = await p.$$eval('#viewAsTop option', os => os.map(o => ({v: o.value, t: o.textContent})));
  ok(va.some(o => o.v === '王教務' && o.t === '王教務（管理員）') && va.some(o => o.v === '乙老師' && o.t === '乙老師'), '查看哪位老師：管理員有標示、值仍是姓名');
  await p.selectOption('#viewAsTop', '乙老師');
  await p.waitForFunction(() => state.viewing === '乙老師');
  ok(true, '用選單切換老師照常');
  const g = await p.evaluate(() => { const s = state.admins.slice(); const a = replyText({teacher:'甲老師', id:'R1', time:'2026/12/17 10:00'}, '好的');
    state.admins = ['別人', ...s]; const c = replyText({teacher:'甲老師', id:'R1', time:'2026/12/17 10:00'}, '好的'); state.admins = s; return {a, c}; });
  ok(/教務組回覆/.test(g.a) && /教務組 王教務$/.test(g.a), '回覆老師：教務組本人署名「教務組」');
  ok(/管理員回覆/.test(g.c) && /王教務（管理員）$/.test(g.c), '回覆老師：其他管理員署名「（管理員）」');
  ok(!errs.length, '沒有程式錯誤' + (errs.length ? '：' + errs.join(' | ') : ''));
  await b.close();
  console.log(fails ? `✗ ${fails} 項沒過` : '全部通過'); process.exit(fails ? 1 : 0);
})();
