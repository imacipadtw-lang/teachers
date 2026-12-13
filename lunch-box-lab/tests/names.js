// Seat names (teacher tools → 抽座號 → 座號的名字): shown next to the seat number in Speed Round and the seat picker,
// kept only in this browser's localStorage, never in the page source. Uses made-up names.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch(); let bad = 0; const check = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
  const f = (process.env.LBL_URL || 'file:///home/user/lunch-box-lab.html');
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const want = { 1: '小明', 2: '小華', 3: '王安', 4: '小美', 5: '阿寶', 6: '小玉' };   // what is written beside the seat number
  const whole = { 1: '林小明', 2: '陳小華', 3: '王安', 4: '歐陽小美', 5: '李阿寶', 6: '張小玉' };   // what the teacher saves (made-up names)
  // no names yet: seat number only
  await p.goto(f + '#speed'); await p.waitForTimeout(500); await p.keyboard.press('Space'); await p.waitForTimeout(300);
  check(/^[1-6] 號・[AB] 組$/.test((await p.textContent('#sr-seat')).trim()), 'without names the badge is the seat only');
  await p.keyboard.press('1');
  // one-time set-up link
  const link = f + '#names=' + encodeURIComponent(Object.entries(whole).map(([k, v]) => k + ':' + v).join(','));
  await p.goto('about:blank'); await p.goto(link); await p.waitForTimeout(700);
  check(p.url().endsWith('#teacher'), 'set-up link opens teacher tools and drops the names from the address');
  check((await p.inputValue('#nm-2')) === '陳小華' && (await p.inputValue('#nm-4')) === '歐陽小美' && (await p.textContent('#sn-5')) === '阿寶' && (await p.textContent('#sn-3')) === '王安', 'the editor holds whole names; the seat buttons show two characters');
  check(await p.evaluate(() => !document.querySelector('#nm-box').open), 'editor is folded once names exist');
  // Speed Round
  await p.goto(f + '#speed'); await p.waitForTimeout(400); const seen = new Set();
  for (let i = 0; i < 6; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(250); seen.add((await p.textContent('#sr-seat')).trim()); await p.keyboard.press('1'); await p.waitForTimeout(120); }
  check(seen.size >= 5 && [...seen].every(t => { const m = /^([1-6]) 號 (\S{2})・([AB]) 組$/.exec(t); return m && want[m[1]] === m[2] && (m[1] % 2 ? 'A' : 'B') === m[3]; }), 'badge shows the right name for each seat: ' + [...seen].join(' | '));
  check((await p.textContent('#sr-board')).includes('4 號・B 組小美'), 'board lists seat and name (name in big type under the seat)');
  { const tm = (await p.textContent('#sr-teams')).replace(/\s+/g, ' '); check(tm.includes('A 組 1 小明・3 王安・5 阿寶') && tm.includes('B 組 2 小華・4 小美・6 小玉'), 'the score line names each seat: ' + tm); }
  // result card: the whole name
  await p.goto(f + '#card'); await p.waitForTimeout(300); await p.selectOption('#cd-seat', '4'); await p.waitForTimeout(150);
  check((await p.textContent('#cd-name')) === '歐陽小美' && (await p.$eval('#cd-seat', e => e.options[e.selectedIndex].textContent)) === '4 號 歐陽小美', 'the result card shows the whole name');
  await p.selectOption('#cd-seat', ''); 
  // seat picker
  await p.goto(f + '#teacher'); await p.waitForTimeout(300); await p.click('#s-pick'); await p.waitForTimeout(2600);
  check(/^[1-6] 號 \S{2}（[AB] 組）$/.test((await p.textContent('#s-out')).trim()), 'picker result has the name');
  // editing: markup and spaces are stripped, clearing falls back to the number
  await p.evaluate(() => document.querySelector('#nm-box').open = true);
  await p.fill('#nm-1', ' <b>大 '); await p.dispatchEvent('#nm-1', 'change');
  { const v = await p.inputValue('#nm-1'); check(v.length > 0 && !/[<>\s&"']/.test(v) && (await p.textContent('#sn-1')) === v, 'typed markup is stripped: ' + v); }
  await p.fill('#nm-1', '大雄'); await p.fill('#nm-6', '');
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem('lunchboxlab.names.v1')));
  check(st['1'] === '大雄' && !('6' in st) && st['2'] === '陳小華', 'saved under its own key: ' + JSON.stringify(st));
  check(!(await p.evaluate(() => localStorage.getItem('lunchboxlab.v1') || '')).includes('小華'), 'names stay out of the lesson records');
  await p.goto(f + '#speed'); await p.waitForTimeout(300);
  { const t = await p.textContent('#sr-board'); check(/6 號・B 組✓/.test(t) && t.includes('1 號・A 組大雄'), 'a cleared seat shows the number only'); }
  // phone width
  const q = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await q.goto(link); await q.waitForTimeout(500);
  for (const v of ['teacher', 'speed']) { await q.goto(f + '#' + v); await q.waitForTimeout(300); if (v === 'speed') { await q.click('#sr-draw'); await q.waitForTimeout(300); } const o = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) { bad++; console.log('FAIL page wider than screen 390', v, o); } }
  // the page file itself holds no names
  if (f.startsWith('file://')) { const s = fs.readFileSync(decodeURIComponent(f.replace('file://', '')), 'utf8'); check(!/lunchboxlab\.names\.v1['"]\s*[:,]\s*\{/.test(s) && !/NAMES\s*=\s*\{\s*['"]?1/.test(s), 'no names are written into the page file'); }
  console.log(bad ? 'NAMES FAILED' : 'names ok', 'ERR', errs);
  await b.close();
})();
