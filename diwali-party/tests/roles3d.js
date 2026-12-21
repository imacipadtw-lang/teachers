// 上課簡報第 6 頁：三個角色的 3D 小人（roles3d.js）
// 會畫、只在第 6 頁畫、按一下轉一圈但不換頁、拖著轉也不換頁、減少動態時不自己轉
// 用法：先在倉庫根目錄開 python3 -m http.server 8791，再 node diwali-party/tests/roles3d.js
const { chromium } = require('playwright');
const BASE = process.env.DP_URL || 'http://localhost:8791/diwali-party/class.html';
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };

async function open(b, opts = {}) {
  const ctx = await b.newContext(Object.assign({ viewport: { width: 1920, height: 1080 } }, opts));
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(BASE + '#s6');
  await p.waitForTimeout(1200);
  return { ctx, p, errs };
}
const slide = p => p.evaluate(() => [...document.querySelectorAll('section.slide')].findIndex(s => s.classList.contains('on')) + 1);
const st = p => p.evaluate(() => Object.assign({}, window.__roles3d));

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  {
    const { ctx, p, errs } = await open(b);
    ok(await slide(p) === 6, '打開 #s6 在第 6 頁');
    let s = await st(p);
    ok(s.ok === 3 && s.fail === 0, `三個角色都建好（ok ${s.ok}、fail ${s.fail}）`);
    const roles = await p.$$eval('.rfig', a => a.map(x => [x.dataset.role, x.getAttribute('aria-label'), x.classList.contains('gl')]));
    ok(roles.map(r => r[0]).join() === 'chef,announcer,detective', '順序：主廚、菜單主播、數數偵探');
    ok(roles.every(r => r[2]), '三個都換成 3D（不顯示備用圖示）');
    ok(roles[0][1].includes('主廚') && roles[1][1].includes('菜單主播') && roles[2][1].includes('數數偵探'), '每個按鈕的名稱寫角色名');
    ok(s.frames === 0, '角色卡還沒出現時不畫（frames 0）');
    for (let i = 0; i < 3; i++) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(350); }
    const f1 = (await st(p)).frames;
    await p.waitForTimeout(800);
    const f2 = (await st(p)).frames;
    ok(f2 > f1 && f1 > 0, `角色卡出現後一直在畫（${f1} → ${f2}）`);
    const shown = await p.$$eval('.role', a => a.every(x => x.classList.contains('show')));
    ok(shown, '三張角色卡都出現');
    // 按一下：轉一圈、不換頁
    const n = await slide(p);
    await p.click('.rfig[data-role=chef]');
    await p.waitForTimeout(300);
    ok(await slide(p) === n, '按角色不換頁');
    // 拖：不換頁
    const bx = await (await p.$('.rfig[data-role=detective]')).boundingBox();
    await p.mouse.move(bx.x + 40, bx.y + 100); await p.mouse.down();
    await p.mouse.move(bx.x + 150, bx.y + 100, { steps: 8 }); await p.mouse.up();
    await p.waitForTimeout(300);
    ok(await slide(p) === n, '拖著轉不換頁');
    // 卡片不超出畫面、不壓到下面的燈
    const box = await p.$$eval('.role', a => a.map(x => { const r = x.getBoundingClientRect(); return [r.left, r.right, r.bottom]; }));
    const lamps = await p.evaluate(() => { const l = document.querySelector('.lamps,#lamps,.lights'); return l ? l.getBoundingClientRect().top : 990; });
    ok(box.every(r => r[0] >= 0 && r[1] <= 1920 && r[2] < lamps), `角色卡在畫面裡、在下面那一列上方（最低 ${Math.round(Math.max(...box.map(r => r[2])))}，下面那一列 ${Math.round(lamps)}）`);
    // 離開第 6 頁就不畫
    await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(400);
    ok(await slide(p) !== 6, '往下按會離開第 6 頁');
    const g1 = (await st(p)).frames; await p.waitForTimeout(600); const g2 = (await st(p)).frames;
    ok(g1 === g2, '離開第 6 頁就停止畫（不耗電）');
    ok(errs.length === 0, '沒有錯誤' + (errs.length ? '：' + errs.join(' | ') : ''));
    await ctx.close();
  }
  {
    // 減少動態：不自己轉，畫面固定
    const { ctx, p } = await open(b, { reducedMotion: 'reduce' });
    for (let i = 0; i < 3; i++) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300); }
    await p.waitForTimeout(500);
    const a = await p.evaluate(() => document.querySelectorAll('.rfig canvas')[0].toDataURL());
    await p.waitForTimeout(700);
    const c = await p.evaluate(() => document.querySelectorAll('.rfig canvas')[0].toDataURL());
    ok(a === c, '減少動態：角色不自己轉');
    await ctx.close();
  }
  {
    // 沒有 WebGL：留著圖示，頁面照常
    const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
    await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/.test(t) ? null : g.call(this, t, ...r); }; });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE + '#s6'); await p.waitForTimeout(1200);
    const s = await st(p);
    const fb = await p.$$eval('.rfig .fb', a => a.filter(x => getComputedStyle(x).display !== 'none').length);
    ok(s.ok === 0 && fb === 3, `沒有 WebGL 時顯示原本的圖示（${fb} 個）`);
    ok(errs.length === 0, '沒有 WebGL 也沒有錯誤');
    await ctx.close();
  }
  await b.close();
  console.log(fail ? `\n${fail} FAILED` : '\nALL OK');
  process.exit(fail ? 1 : 0);
})();
