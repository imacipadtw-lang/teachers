/* 教案 AI 修改網頁（ai_editor）測試：用假的 window.claude（sample／db／downloads）在本機跑一遍
 *   python3 diwali-party/ai_editor/build_editor.py /tmp/editor.html
 *   NODE_PATH=$(npm root -g) node diwali-party/tests/ai_editor.js /tmp/editor.html [docx 的 index.iife.js]
 * 檢查：12 段都畫出來、AI 回覆只採用範圍內的段落、清單外課綱代碼會警告、採用／還原／全部還原會寫進 db、
 *       下載 Word 與網頁檔、手機寬度不左右捲動、深色模式。
 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const FILE = process.argv[2] || '/tmp/editor.html';
const DOCX = process.argv[3] || '';
const OUT = path.join(path.dirname(FILE), 'ai_editor_test');
fs.mkdirSync(OUT, { recursive: true });
const page0 = fs.readFileSync(FILE, 'utf8');
const html = '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + page0 + '</body></html>';
let fails = 0;
const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fails++; };

const MOCK = () => {
  const store = {}, subs = [];
  const notify = col => subs.filter(s => s.col === col).forEach(s => s.fire());
  const coll = (col, q = {}) => ({
    path: col,
    doc: id => ({ id, set: async v => { (store[col] = store[col] || {})[id] = JSON.parse(JSON.stringify(v)); notify(col); },
      delete: async () => { if (store[col]) delete store[col][id]; notify(col); } }),
    add: async v => { const id = 'h' + Math.random().toString(36).slice(2); (store[col] = store[col] || {})[id] = JSON.parse(JSON.stringify(v)); notify(col); return { id }; },
    orderBy: (f, d) => coll(col, { ...q, f, d }), limit: n => coll(col, { ...q, n }),
    onSnapshot: next => {
      const fire = () => { let docs = Object.entries(store[col] || {}).map(([id, v]) => ({ id, exists: true, data: () => JSON.parse(JSON.stringify(v)), metadata: {} }));
        if (q.f) docs.sort((a, b) => (q.d === 'desc' ? -1 : 1) * (a.data()[q.f] - b.data()[q.f]));
        if (q.n) docs = docs.slice(0, q.n);
        next({ docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: {} }); };
      subs.push({ col, fire }); setTimeout(fire, 30); return () => {};
    }
  });
  const db = { collection: c => coll(c) };
  window.__store = store; window.__prompts = [];
  const sample = async () => ({ text: '' });
  sample.json = async (input, opts) => {
    window.__prompts.push({ input, tier: opts && opts.modelTier });
    if (opts && opts.onText) opts.onText({ text: '{"changes":[', delta: '' });
    await new Promise(r => setTimeout(r, 150));
    return window.__answer(input);
  };
  sample.limits = async () => ({});
  const downloads = { save: async ({ filename, data }) => {
    const buf = data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : new TextEncoder().encode(data);
    let s = ''; for (let i = 0; i < buf.length; i += 32768) s += String.fromCharCode.apply(null, buf.subarray(i, i + 32768));
    window.__saved = { filename, b64: btoa(s), size: buf.length }; return { status: 'saved' }; } };
  window.claude = { use: async n => ({ sample, db, downloads }[n] || null) };
};

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  if (DOCX) await ctx.route('https://cdn.jsdelivr.net/npm/docx@9.5.1/dist/index.iife.js', r => r.fulfill({ path: DOCX, contentType: 'application/javascript' }));
  await ctx.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(MOCK);
  const local = path.join(OUT, 'page.html'); fs.writeFileSync(local, html);
  await p.goto('file://' + local, { waitUntil: 'load' });
  await p.waitForTimeout(400);
  ok(await p.locator('#paper .sec').count() === 12, '教案 12 段都畫出來');
  ok((await p.textContent('#saveState')).includes('原始教案'), '一開始顯示「目前是原始教案」');
  ok(await p.locator('#scope option').count() === 13, '修改範圍有整份＋12 段');
  ok((await p.textContent('#paper')).includes('115-1-G5-EN-01'), '教案內碼顯示在教案上');
  ok(await p.locator('#sec-s01 span#tcell').count() === 1, '授課教師欄的 tcell 保留（plan.html 列印姓名要用）');

  // 1) 只改伍、學習目標；AI 另外回了範圍外的段落和一個清單外的代碼
  await p.evaluate(() => {
    window.__answer = input => {
      const m = input.match(/<section id="s05">\n([\s\S]*?)\n<\/section>/);
      const after = m[1].replace('學習目標', '學習目標（修訂）').replace(/<\/p>/, '（可由觀課教師直接觀察。）</p>') + '<p>對應 1-Ⅲ-99。</p>';
      return { changes: [{ id: 's05', html: after, why: '目標寫得更具體' }, { id: 's01', html: '<h2>壹</h2><p>x</p>', why: '範圍外' }], note: '測試說明' };
    };
  });
  await p.click('#paper [data-pick="s05"]');
  ok(await p.inputValue('#scope') === 's05', '按「改這一段」會選好範圍');
  await p.fill('#instr', '學習目標寫成可觀察、可評量的具體行為');
  await p.click('#go');
  await p.waitForSelector('.prop');
  const prompt = await p.evaluate(() => window.__prompts[0]);
  ok(prompt.input.includes('只能修改這些段落：s05') && prompt.input.includes('1-Ⅲ-6：') && prompt.tier === 'default', '指令有寫範圍、課綱清單，用標準模式');
  ok(!prompt.input.includes('紙本」以外') && prompt.input.includes('不要提到「紙本」'), '指令要求不提紙本');
  ok(await p.locator('.prop').count() === 1, '範圍外的段落沒有採用');
  ok((await p.textContent('#status')).includes('略過'), '有說明略過幾段');
  ok(await p.locator('.prop .diff ins').count() > 0, '改了哪裡：新增的字用底線標出');
  ok((await p.textContent('.prop .warn')).includes('1-Ⅲ-99'), '清單外的課綱代碼會警告');
  ok((await p.textContent('#props')).includes('測試說明'), 'AI 的說明有顯示');
  ok(await p.locator('#sec-s05.pending').count() === 1, '教案上標出有待確認的段落');
  await p.screenshot({ path: path.join(OUT, 'desk.png') });
  await p.click('.prop [data-view="new"]');
  ok(await p.locator('.prop .mini h2').count() === 1, '可以切換看改好的樣子');
  await p.click('.prop [data-acc]');
  await p.waitForTimeout(200);
  let st = await p.evaluate(() => window.__store);
  ok(st.sections && st.sections.s05 && st.sections.s05.html.includes('（修訂）'), '採用後寫進 db 的 sections');
  ok(st.history && Object.keys(st.history).length === 1, '修改紀錄多一筆');
  ok((await p.textContent('#sec-s05 h2')).includes('（修訂）') && await p.locator('#sec-s05 .tag').count() === 1, '教案上換成新版並標「已修改」');
  ok((await p.textContent('#saveState')).includes('已修改 1 段'), '上方顯示已修改 1 段');

  // 2) 從修改紀錄還原（按兩下）
  await p.click('#histBox summary');
  await p.click('#hist [data-undo]');
  ok((await p.textContent('#hist [data-undo]')).includes('再按一次'), '還原要按第二次確認');
  await p.click('#hist [data-undo]');
  await p.waitForTimeout(200);
  st = await p.evaluate(() => window.__store);
  ok(!st.sections.s05, '還原成原文時把 db 那一段刪掉');
  ok(!(await p.textContent('#sec-s05 h2')).includes('（修訂）'), '教案改回原文');

  // 3) 整份教案：一次改兩段，全部採用；再全部還原
  await p.evaluate(() => {
    window.__answer = input => {
      const g = id => input.match(new RegExp('<section id="' + id + '">\\n([\\s\\S]*?)\\n</section>'))[1];
      return { changes: [{ id: 's02', html: g('s02').replace('學生', '本班學生'), why: 'a' }, { id: 's07', html: g('s07').replace('20:00–20:45', '20:00-20:45').replace('揭示任務', '揭示學習任務'), why: 'b' }], note: '' };
    };
  });
  await p.selectOption('#scope', 'all');
  await p.fill('#instr', '整份改得更正式');
  await p.click('#go');
  await p.waitForSelector('[data-all]');
  ok(await p.locator('.prop').count() === 2, '整份教案：兩段修改');
  await p.click('[data-all]');
  await p.waitForTimeout(400);
  st = await p.evaluate(() => window.__store);
  ok(st.sections.s02 && st.sections.s07, '全部採用：兩段都存了');
  await p.click('#resetAll'); await p.click('#resetAll');
  await p.waitForTimeout(300);
  st = await p.evaluate(() => window.__store);
  ok(Object.keys(st.sections).length === 0 && (await p.textContent('#saveState')).includes('原始教案'), '全部還原成原始教案');

  // 4) 下載
  if (DOCX) {
    await p.click('#dlWord');
    await p.waitForFunction(() => window.__saved, null, { timeout: 30000 });
    const sv = await p.evaluate(() => window.__saved);
    ok(/\.docx$/.test(sv.filename) && sv.size > 10000, 'Word 檔產生：' + sv.filename + ' ' + sv.size);
    fs.writeFileSync(path.join(OUT, 'editor.docx'), Buffer.from(sv.b64, 'base64'));
  }
  await p.evaluate(() => { window.__saved = null; });
  await p.click('#dlHtml');
  await p.waitForFunction(() => window.__saved);
  const sh = await p.evaluate(() => window.__saved);
  const hs = Buffer.from(sh.b64, 'base64').toString('utf8');
  ok(/\.html$/.test(sh.filename) && hs.includes('柒、教學活動設計') && hs.includes('教案內碼'), '網頁檔產生');
  fs.writeFileSync(path.join(OUT, 'editor-export.html'), hs);

  // 5) 錯誤：使用者不允許
  await p.evaluate(() => { window.__answer = () => { throw { code: 'not_granted', message: 'x' }; }; });
  await p.fill('#instr', '再改一次');
  await p.click('#go');
  await p.waitForFunction(() => document.querySelector('#status').textContent.includes('允許'));
  ok(await p.locator('#status.err').count() === 1, '不允許使用 Claude 時有說明');

  // 6) 手機與深色
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= 390), '手機寬度沒有左右捲動');
  await p.screenshot({ path: path.join(OUT, 'phone.png'), fullPage: false });
  await p.setViewportSize({ width: 1280, height: 900 });
  await p.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await p.waitForTimeout(100);
  await p.screenshot({ path: path.join(OUT, 'dark.png') });
  ok(errs.length === 0, '沒有程式錯誤' + (errs.length ? '：' + errs.join(' | ') : ''));
  await b.close();
  console.log(fails ? `${fails} 項沒有通過` : '全部通過');
  process.exit(fails ? 1 : 0);
})();
