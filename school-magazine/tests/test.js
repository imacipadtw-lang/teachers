// 校刊「交件不用密碼」的測試：node school-magazine/tests/test.js（要 Playwright）。後端是模擬的，姓名、檔名、密碼都是假的。
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
let pass = 0; const bad = []; const check = (n, ok, d) => { if (ok) pass++; else { bad.push(n); console.log('  ✗ ' + n + (d === undefined ? '' : '\n      ' + JSON.stringify(d))); } };
const REPO = path.join(__dirname, '../..'), PW = 'fake-pw', OPEN_OPS = ['start', 'chunk', 'awards_save', 'mark_done', 'ocr', 'awards_get', 'list'];
function backend(old) {
  const B = { ops: [], files: [{ id: 'f1', name: '小魚的心得_三甲_測試師.docx', size: 1000, at: 1, time: '12/20 10:00', teacher: '測試師' }], aw: { teacher: '測試師', time: '12/20', none: false, rows: [{ name: '假名甲', contest: '朗讀', award: '優等', date: '' }] } };
  const st = () => ({ 三甲: { 閱讀心得: { count: B.files.length, doc: B.files.length }, 得獎紀錄表: { count: 1, form: B.aw.rows.length } } }), T = [['導師', '測試師', '三甲導師', '三甲']];
  B.go = (m, url, body) => {
    const p = m === 'GET' ? Object.fromEntries(new URL(url).searchParams) : JSON.parse(body), full = p.pass === PW; B.ops.push((full ? '*' : '') + (p.op || p.action));
    if (!full && (old || p.pass)) return { ok: false, error: '密碼錯誤' };
    if (p.action === 'status') return Object.assign({ ok: true, open: !full, status: st(), teachers: T }, full ? { folder: 'https://drive.google.com/drive/folders/x' } : {});
    if (!full && !OPEN_OPS.includes(p.op)) return { ok: false, locked: true, error: '要輸入密碼' };
    if (p.op === 'list') return p.item !== '閱讀心得' ? { ok: true, files: [], locked: !full, count: 0 } : full ? { ok: true, files: B.files } : { ok: true, files: [], locked: true, count: B.files.length };
    if (p.op === 'awards_get') return { ok: true, data: full ? B.aw : { locked: true, none: false, count: B.aw.rows.length, teacher: B.aw.teacher, time: B.aw.time } };
    if (p.op === 'awards_save') { B.aw.rows = full ? p.rows : B.aw.rows.concat(p.rows); return { ok: true, data: full ? B.aw : { locked: true, none: false, count: B.aw.rows.length, teacher: p.teacher, time: '12/29' } }; }
    if (p.op === 'start') { if (B.down) return { ok: false, error: '測試斷線' }; if (p.unit === '校長' || p.unit === '家長會長') { (B.art = B.art || []).push({ unit: p.unit, item: p.item, section: p.section, name: p.name, teacher: p.teacher }); return { ok: true, session: 'a' }; } B.files.push({ id: 'f2', name: p.name, size: p.size, at: 2, time: '12/29', teacher: p.teacher }); return { ok: true, session: 's' }; }
    if (p.op === 'chunk' && p.session === 'a') { B.art[B.art.length - 1].data = p.data; return { ok: true, done: true }; } if (p.op === 'chunk') return { ok: true, done: true }; if (p.op === 'preview') return { ok: true, text: '文章內容' }; return { ok: true };
  }; return B;
}
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(REPO, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', /\.js$/.test(f) ? 'text/javascript' : /\.html$/.test(f) ? 'text/html; charset=utf-8' : 'application/octet-stream'); r.end(fs.readFileSync(f)); });
  await new Promise(k => srv.listen(8861, '127.0.0.1', k)); const b = await chromium.launch(), errs = [];
  const open = async B => { const c = await b.newContext({ viewport: { width: 1280, height: 800 } }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.route(u => !/localhost/.test(u.host), r => /script\.google/.test(r.request().url()) ? r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(B.go(r.request().method(), r.request().url(), r.request().postData())) }) : r.abort()); await p.route('**/submit/edit.js', r => r.fulfill({ contentType: 'text/javascript', body: '' })); await p.goto('http://localhost:8861/school-magazine/'); await p.waitForTimeout(600); return p; };
  const text = p => p.evaluate(() => document.body.innerText);
  let B = backend(), p = await open(B);
  check('打開就能用，不用密碼', await p.isHidden('#gate') && await p.isVisible('#mgr')); const cl = p.locator('#cloud-link'); check('廠商用的雲端按鈕看得到，但還沒有網址', await cl.isVisible() && /一次下載/.test(await cl.textContent()) && !/drive\.google/.test(await cl.getAttribute('href')) && !/folders\/x/.test(await p.content()));
  await p.locator('.u', { hasText: '三甲' }).first().click(); await p.waitForTimeout(300); await p.locator('.item', { hasText: '閱讀心得' }).first().click(); await p.waitForTimeout(400);
  check('已交的檔案只寫幾個，看不到檔名', /已經收到 1 個檔案/.test(await p.textContent('#upl-l')) && !/小魚/.test(await text(p)), await p.textContent('#upl-l'));
  check('沒有改名、刪除的按鈕', await p.locator('#upl-l [data-a]').count() === 0);
  const slot = p.locator('#zones button.sl.on').first(); if (await slot.count()) { await slot.click({ force: true }); await p.waitForTimeout(300); check('點版面上已交的格子：說明要密碼，看不到內容', /要看內容，請/.test(await p.textContent('#lb-body')) && !/假名甲|文章內容/.test(await text(p)), await p.textContent('#lb-body')); await p.keyboard.press('Escape'); }
  await p.locator('.item', { hasText: '得獎紀錄' }).first().click(); await p.waitForTimeout(400); check('得獎紀錄：只寫共幾筆，看不到學生姓名', /共 1 筆/.test(await p.textContent('#aw-st')) && !/假名甲/.test(await p.innerHTML('#aw')), await p.textContent('#aw-st'));
  await p.selectOption('#teacher', { index: 1 }).catch(() => { }); await p.fill('#aw-rows [data-f=name]', '假名乙'); await p.fill('#aw-rows [data-f=contest]', '作文'); await p.fill('#aw-rows [data-f=award]', '佳作'); await p.click('#aw-save'); await p.waitForTimeout(500);
  check('不用密碼可以交得獎紀錄，之前的不會被蓋掉', B.aw.rows.length === 2 && B.aw.rows[0].name === '假名甲', [B.aw.rows, await p.textContent('#aw-st')]); if (await p.isVisible('#m-ok')) await p.click('#m-ok');
  check('整個過程沒有用到要密碼的動作', B.ops.every(o => ['status'].concat(OPEN_OPS).includes(o)), B.ops);
  await p.click('#mgr'); check('按「看已交的檔案」：輸入密碼，也可以直接回去交件', await p.isVisible('#gate') && await p.isVisible('#g-later')); await p.click('#g-later'); check('回去交件', await p.isHidden('#gate')); await p.click('#mgr');
  await p.fill('#gpass', 'nope'); await p.click('#gbtn'); await p.waitForTimeout(300); check('密碼不對', /不正確/.test(await p.textContent('#gerr'))); await p.click('#g-later'); await p.locator('.item', { hasText: '閱讀心得' }).first().click(); await p.waitForTimeout(300); check('密碼打錯以後還是可以交件', /已經收到 1 個/.test(await p.textContent('#upl-l')), await p.textContent('#upl-l'));
  await p.click('#mgr'); await p.fill('#gpass', PW); await p.click('#gbtn'); await p.waitForTimeout(600); check('輸入密碼後：看得到檔名、可以改名刪除、雲端資料夾', await p.isHidden('#gate') && /小魚的心得/.test(await p.textContent('#upl-l')) && await p.locator('#upl-l [data-a=del]').count() === 1 && /folders\/x$/.test(await p.getAttribute('#cloud-link', 'href')) && await p.isHidden('#mgr'), await p.textContent('#upl-l'));
  await p.reload(); await p.waitForTimeout(700); check('重新整理：這個分頁不用再輸入', await p.isHidden('#gate') && /folders\/x$/.test(await p.getAttribute('#cloud-link', 'href'))); await p.context().close();
  // 廠商：按雲端按鈕 → 輸入密碼 → 直接打開雲端資料夾
  B = backend(); p = await open(B); await p.route('https://drive.google.com/**', r => r.fulfill({ contentType: 'text/html', body: '<title>drive</title>' }));
  await p.click('#cloud-link'); check('廠商按雲端按鈕：請他輸入密碼', await p.isVisible('#gate') && /廠商下載/.test(await p.textContent('#g-t')) && await p.evaluate(() => document.activeElement.id === 'gpass'));
  await p.fill('#gpass', 'nope'); await p.click('#gbtn'); await p.waitForTimeout(300); check('廠商密碼不對：說明清楚，沒有打開雲端', /不正確/.test(await p.textContent('#gerr')) && /localhost/.test(p.url()));
  await p.fill('#gpass', PW); await p.click('#gbtn'); await p.waitForURL('https://drive.google.com/drive/folders/x', { timeout: 4000 }).catch(() => { }); check('廠商密碼對：直接打開雲端資料夾', p.url() === 'https://drive.google.com/drive/folders/x', p.url()); await p.context().close();
  B = backend(); p = await open(B); await p.click('#cloud-link'); await p.click('#g-later'); await p.click('#mgr'); await p.fill('#gpass', PW); await p.click('#gbtn'); await p.waitForTimeout(500); check('按了雲端又取消，之後輸入密碼看檔案：不會跳走', /localhost/.test(p.url()) && await p.isHidden('#gate')); await p.context().close();
  B = backend(true); p = await open(B); check('後端還是舊版時：照舊先輸入密碼', await p.isVisible('#gate') && await p.isHidden('#g-later')); await p.fill('#gpass', PW); await p.click('#gbtn'); await p.waitForTimeout(500); check('舊版後端：密碼對就進得去', await p.isHidden('#gate')); await p.context().close();
  // 校長的話、家長會長的話：直接貼文字
  B = backend(); p = await open(B); const say = []; p.on('dialog', d => { say.push(d.message()); d.accept(); }); const unit = async u => { await p.locator('#c-head .chip', { hasText: u }).click(); await p.waitForTimeout(150); await p.locator('.item').first().click(); await p.waitForTimeout(250); };
  const xml = a => { const z = Buffer.from(a.data, 'base64'), i = z.indexOf('word/document.xml'); return z.slice(i).toString('utf8'); };
  await p.locator('#c-class .chip', { hasText: '三甲' }).click(); await p.locator('.item', { hasText: '閱讀心得' }).first().click(); check('別的項目沒有貼文字的欄位', await p.isHidden('#pbx'));
  await unit('校長'); check('校長的話：有貼文字的欄位', await p.isVisible('#pbx-tx') && await p.isDisabled('#go')); await p.selectOption('#teacher', { index: 1 });
  await p.fill('#pbx-tx', '校長的文章'); check('貼好就可以按確認上傳', await p.isEnabled('#go') && /約 5 字/.test(await p.textContent('#pbx-c')));
  await unit('家長會長'); check('換到家長會長：校長的文章不會跟過來', await p.inputValue('#pbx-tx') === '' && await p.isDisabled('#go')); await unit('校長'); check('換回校長：文章還在', await p.inputValue('#pbx-tx') === '校長的文章'); await p.fill('#pbx-tx', ''); await unit('家長會長');
  const paste = (sel, t, file) => p.evaluate(([sel, t, file]) => { const d = new DataTransfer(); if (t) d.setData('text/plain', t); if (file) d.items.add(new File(['x'], file, { type: 'image/png' })); (sel ? document.querySelector(sel) : document.body).dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }, [sel, t, file]);
  await paste('', '家長會長的話\r\n\r\n　　各位家長 & 老師大家好：\r\n第二段 <謝謝>', 'word.png'); check('沒先點欄位就貼上也收得到，以文字為主', /各位家長/.test(await p.inputValue('#pbx-tx')) && await p.locator('#files li').count() === 0, await p.inputValue('#pbx-tx'));
  B.down = true; await p.click('#go'); await p.waitForTimeout(500); check('沒有傳成功：說明原因，文章還在', say.length === 1 && /測試斷線/.test(say[0]) && /文章還在/.test(say[0]) && /各位家長/.test(await p.inputValue('#pbx-tx')) && await p.locator('#files li').count() === 0 && await p.isEnabled('#go'), say); B.down = false;
  await p.click('#go'); await p.waitForTimeout(600); const a = (B.art || [])[0] || {}, x = a.data ? xml(a) : '';
  check('存成 Word 檔，放在家長會長那一項', B.art && B.art.length === 1 && a.unit === '家長會長' && a.item === '家長會長的話' && a.section === '版面一 行政處室' && a.name === '家長會長的話_家長會長_' + a.teacher + '.docx', B.art && B.art.map(o => o.name));
  check('Word 裡標題只有一次、段落和符號都對', x.split('家長會長的話').length === 2 && /各位家長 &amp; 老師大家好：<\/w:t>/.test(x) && /第二段 &lt;謝謝&gt;/.test(x), x.slice(0, 900));
  check('上傳完成：欄位清空，畫面說已收到', await p.isVisible('#modal.show') && await p.inputValue('#pbx-tx') === '' && await p.isDisabled('#go')); await p.click('#m-ok');
  await paste('', '', 'photo.png'); check('貼上圖片：放進上傳清單', await p.locator('#files li').count() === 1); fs.writeFileSync('/tmp/ac_paste.docx', Buffer.from(a.data || '', 'base64')); await p.context().close();
  check('沒有程式錯誤', !errs.length, errs); await b.close(); srv.close(); console.log(`校刊免密碼測試：${pass} 項通過` + (bad.length ? `，${bad.length} 項沒過` : '，全部通過')); process.exit(bad.length ? 1 : 0);
})();
