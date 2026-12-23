/* 當天走的那一條路，從頭走一次（115.12.13 管理者：「走看看有沒有什麼問題」）
 *   在倉庫根目錄：python3 -m http.server 8791 &
 *   node diwali-party/tests/path.js
 * 檢查：
 *   老師的 Lunch Box Lab 首頁 1 → 6 和上課簡報、教案、學生入口是同一條路（Spin、Wordwall、Impostor、Party Menu、錄音站、Speed Round）
 *   Impostor 只出這節課教的句子（I want some ___.、-s 用錯），前兩句剛好是規則的兩面
 *   小組的 iPad：學生入口 2 → Party Menu → 「去錄音站」→ 錄音站已經帶入這一組的三樣食物
 *   iPad 上留著舊東西也不會出錯：課前試錄的卡片會被當天的菜單換掉；練習課留下的舊菜單不會讓小組跳過任務、也不會被帶進錄音站；
 *   下課後再打開，錄好的卡片還在；老師看結果那一頁不會動到資料
 * 不放任何學生姓名。
 */
const { chromium, devices } = require('playwright');
const ROOT = process.env.ROOT || 'http://127.0.0.1:8791';
const fail = []; const ok = (c, m) => { if (!c) { fail.push(m); console.log('FAIL', m); } };

async function doMenu(p, group, foods, sentences) {
  await p.goto(ROOT + '/lunch-box-lab/index.html#home'); await p.goto(ROOT + '/lunch-box-lab/index.html#party'); await p.waitForTimeout(500);
  await p.click(`.seg [data-g="${group}"]`);
  const all = await p.$$eval('.pm-food', x => x.map(e => e.querySelector('.lbl').textContent));
  for (const f of foods) { await p.click(`.pm-food:nth-of-type(${all.indexOf(f) + 1})`); await p.waitForTimeout(120); }
  await p.click('#pm-next'); await p.waitForTimeout(250);
  const hud = await p.textContent('.hud');
  for (const s of sentences) { await p.click(`[data-o]:has-text("${s}")`); await p.waitForTimeout(220); await p.click('#pm-go'); await p.waitForTimeout(220); }
  return hud;
}
const cards = p => p.$$eval('#turns > *', x => x.map(e => e.querySelector('.say, b, h3, .en') ? e.textContent.replace(/\s+/g, ' ') : e.textContent));
const setLab = (p, fn) => p.evaluate(src => { const s = JSON.parse(localStorage.getItem('lunchboxlab.v1') || '{}'); (new Function('s', src))(s); localStorage.setItem('lunchboxlab.v1', JSON.stringify(s)); }, fn);

(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const errs = [];

  /* ---- 老師的首頁與 Impostor ---- */
  const t = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); t.on('pageerror', e => errs.push('lab: ' + e.message));
  await t.goto(ROOT + '/lunch-box-lab/index.html#home'); await t.waitForTimeout(600);
  const path = await t.$$eval('.bento a.cell', as => as.filter(a => a.querySelector('.no')).map(a => a.querySelector('.no').textContent + ' ' + a.querySelector('h2').textContent.replace(/^\d/, '').trim() + ' → ' + a.getAttribute('href')));
  ok(path.length === 6 && /Spin → #spin/.test(path[0]) && /Wordwall → https:\/\/wordwall\.net\//.test(path[1]) && /Impostor → #impostor/.test(path[2]) && /Party Menu → #party/.test(path[3]) && /錄音站 → \.\.\/diwali-party\/record\.html/.test(path[4]) && /Speed Round → #speed/.test(path[5]), '首頁 1 → 6：' + path.join(' | '));
  ok(await t.$$eval('.bento a.cell', as => as.some(a => !a.querySelector('.no') && /Catch/.test(a.textContent) && /延伸/.test((a.closest('.bento').previousElementSibling || {}).textContent || ''))), 'Catch 在延伸練習那一區');
  ok(await t.$$eval('.bento a.cell', as => as.filter(a => /教案/.test(a.querySelector('h2').textContent)).every(a => /diwali-plan-nantou\.(pdf|docx)$/.test(a.getAttribute('href')))), '教案兩格開的是南投縣公版');
  const nav = await t.$$eval('#nav a', as => as.map(a => a.getAttribute('href')).join(' '));
  ok(nav.indexOf('#spin') < nav.indexOf('#impostor') && nav.indexOf('#impostor') < nav.indexOf('#party') && nav.indexOf('#party') < nav.indexOf('#speed') && nav.indexOf('#speed') < nav.indexOf('#catch'), '上方選單照上課順序：' + nav);
  for (const w of [1280, 390]) { await t.setViewportSize({ width: w, height: 900 }); await t.waitForTimeout(150); ok(await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '首頁 ' + w + ' 寬不左右捲'); }
  await t.setViewportSize({ width: 1280, height: 900 });
  let like = 0, art = 0; const firsts = [];
  for (let k = 0; k < 5; k++) {
    await t.goto(ROOT + '/lunch-box-lab/index.html#home'); await t.goto(ROOT + '/lunch-box-lab/index.html#impostor'); await t.waitForTimeout(250);
    for (let r = 0; r < 8; r++) {
      const toks = await t.$$eval('.tok', x => x.map(e => e.textContent));
      if (toks[1] === 'like') like++; if (toks.some(x => /^an?$/.test(x))) art++;
      if (r < 2) firsts.push(toks.join(' '));
      await t.click('#i-none'); await t.waitForTimeout(50); await t.click('#i-next'); await t.waitForTimeout(50);
    }
  }
  ok(like === 0 && art === 0, 'Impostor 只出 I want some ___.，沒有 I like、沒有 a/an');
  ok(firsts.every((s, i) => i % 2 === 0 ? /^I want some (egg|hamburger|apple|noodle|dumpling|samosa)$/.test(s) : /(rice|cream|cake|fish|chicken|naan|curry)s$/.test(s)), 'Impostor 第 1 句＝可數的漏了 s，第 2 句＝不可數的多了 s：' + firsts.join(' | '));

  /* ---- 小組的 iPad：留著課前試錄（A 組一張有分數的卡、已發布）與 B 組一張舊卡 ---- */
  const ctx = await b.newContext({ ...devices['iPad (gen 7)'], permissions: ['microphone'] }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push('ipad: ' + e.message));
  await p.goto(ROOT + '/diwali-party/record.html'); await p.waitForTimeout(500);
  await p.evaluate(() => new Promise(res => {
    localStorage.setItem('dp.rec.team', JSON.stringify('A')); localStorage.setItem('dp.rec.pub.B', JSON.stringify({ ok: true, at: '08:00', stars: 3, max: 3 }));
    const r = indexedDB.open('dp-recorder', 1); r.onsuccess = () => { const s = r.result.transaction('takes', 'readwrite').objectStore('takes');
      s.put({ key: 'A-1', team: 'A', slot: 1, food: 'cake', tries: 1, first: 90, blob: null, stars: 3, pts: 90 });
      s.put({ key: 'B-1', team: 'B', slot: 1, food: 'fish', tries: 2, first: 60, blob: null, stars: 2, pts: 60 }).onsuccess = () => res(); };
  }));
  /* 練習課留下的舊菜單（兩小時前）：按 2 要重新選，不可以直接跳到菜單頁 */
  await p.goto(ROOT + '/lunch-box-lab/index.html#home'); await p.waitForTimeout(300);
  await setLab(p, `s.party={group:'A',foods:['egg','cake','curry'],first:3,at:Date.now()-2*3600*1000};`);
  await p.goto(ROOT + '/diwali-party/kids.html'); await p.waitForTimeout(400); await p.click('#g2'); await p.waitForTimeout(900);
  ok(/#party$/.test(p.url()), '學生入口 2 開 Party Menu');
  ok(await p.$('.pm-food') !== null && await p.$('#pm-rec') === null, '舊菜單（兩小時前）不會讓小組跳過選食物');
  await p.goto(ROOT + '/diwali-party/record.html'); await p.waitForTimeout(700);
  ok((await cards(p)).length === 1 && await p.getAttribute('#tA', 'aria-pressed') === 'true', '舊菜單不帶進錄音站，原本的卡片不動');

  /* 當天：B 組選菜單 → 去錄音站 */
  const hud = await doMenu(p, 'B', ['apple', 'rice', 'samosa'], ['I want some apples.', 'I want some rice.', 'I want some samosas.']);
  ok(/第 \d 位點/.test(hud) && hud.includes('一起問') && !/主廚|偵探|主播/.test(hud), 'Party Menu 寫輪到第幾位點、大家一起問，沒有角色');
  ok((await p.textContent('.view')).includes('第一次就選對：3/3'), '菜單頁有第一次答對數');
  ok(await p.$('#pm-rec') !== null && !(await p.textContent('.view')).includes('唸給另一組聽'), '菜單頁的下一步是錄音站');
  await p.reload(); await p.waitForTimeout(600);
  ok(await p.$('#pm-rec') !== null, '剛選好的菜單，重新整理還在');
  await p.click('#pm-rec'); await p.waitForTimeout(1200);
  ok(/record\.html/.test(p.url()), '「去錄音站」開錄音站');
  let c = await cards(p);
  ok(c.length === 3 && /apples/.test(c[0]) && /rice/.test(c[1]) && /samosas/.test(c[2]), '錄音站帶入這一組的三樣食物（舊卡片換掉）：' + c.map(x => x.slice(0, 24)).join(' | '));
  ok(await p.getAttribute('#tB', 'aria-pressed') === 'true', '組別跟著剛選菜單的那一組（原本記的是 A）');
  ok(!(await p.textContent('#status')).includes('完成 ✓'), '舊的「完成」不留著');
  ok((await p.textContent('#hint')).includes('一人按一個'), '提示：一人按一個麥克風');
  await p.click('#tA'); await p.waitForTimeout(300); c = await cards(p);
  ok(c.length === 1 && /cake/.test(c[0]), 'A 組的卡片沒有被 B 組的菜單動到');
  await p.click('#tB'); await p.waitForTimeout(300);
  /* 學生刪掉一張 → 重新整理不會跑回來 */
  const d = await p.$('[data-a=del]'); await d.click(); await p.waitForTimeout(150); await d.click().catch(() => {}); await p.waitForTimeout(300);
  await p.reload(); await p.waitForTimeout(800);
  ok((await cards(p)).length === 2, '刪掉的卡片不會被菜單再帶回來');
  /* 下課後（菜單已經是兩小時前的）再打開：卡片還在；老師看結果不動資料 */
  await setLab(p, `s.party.at=Date.now()-2*3600*1000;`);
  await p.reload(); await p.waitForTimeout(800);
  ok((await cards(p)).length === 2, '下課後再打開，卡片還在');
  /* 同一組重新選一次菜單 → 換成新的三樣 */
  await doMenu(p, 'B', ['egg', 'naan', 'curry'], ['I want some eggs.', 'I want some naan.', 'I want some curry.']);
  await p.goto(ROOT + '/diwali-party/record.html#teacher'); await p.waitForTimeout(800);
  ok(await p.evaluate(() => !/egg/.test(localStorage.getItem('dp.rec.menu.B') || '')), '老師看結果那一頁不會帶入菜單、不動資料');
  await p.goto(ROOT + '/diwali-party/kids.html'); await p.waitForTimeout(400); await p.click('#g3'); await p.waitForTimeout(1200);
  c = await cards(p);
  ok(c.length === 3 && /eggs/.test(c[0]) && /naan/.test(c[1]) && /curry/.test(c[2]), '重新選過菜單，從學生入口 3 進去也換成新的：' + c.map(x => x.slice(0, 22)).join(' | '));

  /* 沒有菜單的裝置（大螢幕示範）：照舊先選組、按 ＋ */
  const q = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(); q.on('pageerror', e => errs.push('big: ' + e.message));
  await q.goto(ROOT + '/diwali-party/record.html'); await q.waitForTimeout(600);
  ok((await q.textContent('#hint')).includes('先按'), '沒有菜單時先選組');
  await q.click('#tA'); await q.waitForTimeout(200);
  ok((await q.textContent('#hint')).includes('＋') && await q.isEnabled('#add'), '沒有菜單時按 ＋ 選食物');

  ok(errs.length === 0, '沒有程式錯誤 ' + JSON.stringify(errs));
  await b.close();
  console.log(fail.length ? 'FAILED ' + fail.length : 'ALL OK  path');
  process.exit(fail.length ? 1 : 0);
})();
