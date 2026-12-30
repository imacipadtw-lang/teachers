// 簿本訂購網頁的自動測試（後端是模擬的，不會連到 Google；資料全部是假的）。
// 執行：在倉庫根目錄 `python3 -m http.server 8799 &`，再 `node notebook-order/tests/test.js`
// 需要 Playwright；瀏覽器用這台機器的 Chrome（CHROME 可以指定路徑）。截圖存到 /tmp/nbo/。
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.NBO_URL || 'http://127.0.0.1:8799/notebook-order/';
const SHOT = '/tmp/nbo';
const PREFIX = '簿本115下-';

let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; return; }
  fail++;
  console.log('  ✗ ' + name + (detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}

// 模擬 drinks/Code.gs：POST 依「姓名」新增或覆蓋，GET 回全部
function backend(opt) {
  opt = opt || {};
  const be = {
    rows: [
      { time: '2026-10-22T18:44:00.000Z', name: '王小明', drink: '水果茶', temp: '冷', note: '無糖' },
      { time: '2026-10-22T19:16:00.000Z', name: PREFIX + '不存在的班', drink: '{"q":{"a1":99}}', temp: 'x', note: '' },
      { time: '2026-12-29T02:00:00.000Z', name: PREFIX + '五甲', drink: JSON.stringify({ v: 1, c: '五甲', q: { a8: 6, b8: 6, zz: 5 }, ver: { b8: '翰' }, note: '另外要 2 本圖畫簿', t: '2026-12-29T09:30:00+08:00' }), temp: '簿本訂購', note: '' }
    ],
    posts: [], gets: 0, failGet: false, corsPostFails: !!opt.corsPostFails, dropPost: false
  };
  be.handle = async route => {
    const req = route.request();
    const hd = { 'access-control-allow-origin': '*', 'content-type': 'application/json; charset=utf-8' };
    if (req.method() === 'GET') {
      be.gets++;
      if (be.failGet) return route.abort();
      return route.fulfill({ status: 200, headers: hd, body: JSON.stringify({ ok: true, rows: be.rows }) });
    }
    const d = JSON.parse(req.postData() || '{}');
    be.posts.push(d);
    if (be.dropPost) return route.abort();
    const i = be.rows.findIndex(r => r.name === d.name);
    const row = { time: new Date().toISOString(), name: d.name, drink: d.drink, temp: d.temp, note: d.note };
    if (i >= 0) be.rows[i] = row; else be.rows.push(row);
    if (be.corsPostFails && be.posts.length % 2 === 1) return route.abort();   // 第一次（一般模式）讀不到回應，第二次（no-cors）才通
    return route.fulfill({ status: 200, headers: hd, body: JSON.stringify({ ok: true, updated: i >= 0 }) });
  };
  return be;
}

async function open(browser, vw, vh, opt) {
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, hasTouch: vw < 800 });
  const page = await ctx.newPage();
  const be = backend(opt);
  await page.route(/script\.google\.com\/macros\//, be.handle); await page.route(/submit\/edit\.js/, r => r.fulfill({ contentType: 'text/javascript', body: '' }));
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  await page.goto(BASE + ((opt && opt.hash) || ''));
  await page.waitForFunction(() => document.querySelectorAll('#classes button').length === 6);
  return { ctx, page, be, errs };
}
const cls = (page, c) => page.locator('#classes button', { hasText: c }).click();
const row = (page, id) => page.locator('.row[data-id="' + id + '"]');
const qty = async (page, id) => Number(await row(page, id).locator('.n').textContent());

// 量版面：都在視窗裡、沒有被切掉
async function measure(page) {
  return page.evaluate(() => {
    const vw = innerWidth, vh = innerHeight, bad = [];
    const app = document.getElementById('app').getBoundingClientRect();
    const scale = app.width / document.getElementById('app').offsetWidth;
    const inside = (r, box, what) => { if (r.width && (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1)) bad.push(what + ' 超出 ' + JSON.stringify([Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)])); };
    const view = { left: 0, top: 0, right: vw, bottom: vh };
    inside(app, view, '#app');
    if (app.width < vw - 2 || app.height < vh - 2) bad.push('沒有用滿視窗 ' + Math.round(app.width) + 'x' + Math.round(app.height));
    document.querySelectorAll('header.top, .classes, .hint, .tabs, main, footer:not([hidden])').forEach(e => { const r = e.getBoundingClientRect(); if (r.width) inside(r, app, e.tagName + '.' + e.className); });
    document.querySelectorAll('.pane').forEach(p => {
      const pr = p.getBoundingClientRect(); if (!pr.width) return;
      p.querySelectorAll('.row, tr').forEach((e, i) => inside(e.getBoundingClientRect(), pr, '第 ' + (i + 1) + ' 列（' + p.dataset.g + '）'));
      p.querySelectorAll('.row button').forEach(b => { const r = b.getBoundingClientRect(), rr = b.closest('.row').getBoundingClientRect(); if (r.top < rr.top - 0.5 || r.bottom > rr.bottom + 0.5) bad.push('按鈕超出那一列：' + b.textContent); });
      p.querySelectorAll('.nm').forEach(n => { if (n.scrollWidth > n.clientWidth + 1) bad.push('品名被切掉：' + n.textContent); });
      p.querySelectorAll('td.nmc, th.nmc, td.c, td.t, td.a').forEach(n => { if (n.offsetWidth && (n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1)) bad.push('表格的字被切掉：' + n.textContent); });
    });
    document.querySelectorAll('footer:not([hidden]) *, .classes button, .modes button, .tabs button').forEach(e => { if (e.offsetWidth && e.scrollWidth > e.clientWidth + 1 && !e.matches('.restx, .note, footer, .acts')) bad.push('字被切掉：' + (e.textContent || e.id)); });
    if (document.scrollingElement.scrollHeight > vh + 1 || document.scrollingElement.scrollWidth > vw + 1) bad.push('整頁會捲動');
    const px = sel => { const e = document.querySelector(sel); return e ? Math.round(parseFloat(getComputedStyle(e).fontSize) * scale * 10) / 10 : null; };
    const hit = sel => { const e = [...document.querySelectorAll(sel)].find(x => x.offsetWidth); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; };
    return { bad, scale: Math.round(scale * 1000) / 1000, lay: document.body.dataset.lay, name: px('.nm b'), cell: px('.res td.q'), plus: hit('.st .p'), chip: hit('.vs button') };
  });
}

(async () => {
  fs.mkdirSync(SHOT, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });

  console.log('• 每一種畫面大小都一個畫面看完');
  const sizes = [[1366, 650], [1920, 969], [1288, 622], [1024, 690], [1180, 820], [768, 954], [430, 739], [412, 780], [390, 664], [360, 640], [375, 553]];
  for (const [vw, vh] of sizes) {
    const { ctx, page, errs } = await open(browser, vw, vh);
    const tag = vw + 'x' + vh;
    await page.screenshot({ path: `${SHOT}/${tag}-0-start.png` });
    let m = await measure(page);
    check(tag + ' 還沒選班級', m.bad.length === 0, m.bad);
    await cls(page, '三甲');
    // 填一些大的數字，讓最寬的情形出現
    await row(page, 'a1').locator('.nm').click(); await row(page, 'a1').locator('.nm').click();
    await row(page, 'a12').locator('.nm').click();
    if (m.lay === 'tall') await page.locator('#tabs button').nth(1).click();
    await row(page, 'b6').locator('.vs button', { hasText: '翰' }).click();
    await row(page, 'b6').locator('.nm').click();
    await row(page, 'b1').locator('.p').click();
    m = await measure(page);
    check(tag + ' 填寫（第二區）', m.bad.length === 0, m.bad);
    await page.screenshot({ path: `${SHOT}/${tag}-2-formB.png` });
    if (m.lay === 'tall') { await page.locator('#tabs button').nth(0).click(); const a = await measure(page); check(tag + ' 填寫（簿本）', a.bad.length === 0, a.bad); await page.screenshot({ path: `${SHOT}/${tag}-1-formA.png` }); }
    console.log(`    ${tag}　排法 ${m.lay}　縮放 ${m.scale}　品名字 ${m.name}px　＋鈕 ${m.plus}　版本鈕 ${m.chip}`);
    // 很矮的手機（高度不到 600）整頁會再縮小一點，字也跟著小
    check(tag + ' 品名字夠大', m.name >= (vh < 600 ? 14.5 : 16), m.name);
    check(tag + ' ＋ 鈕高度至少 ' + (vh < 600 ? 24 : 27) + 'px', m.plus && m.plus[1] >= (vh < 600 ? 24 : 27), m.plus);
    // 補上版本後送出 → 自動到全校結果
    if (m.lay === 'tall') await page.locator('#tabs button').nth(1).click();
    await row(page, 'b1').locator('.vs button', { hasText: '南' }).click();
    await page.locator('#go').click();
    await page.waitForFunction(() => document.getElementById('app').dataset.mode === 'result' && document.querySelector('table.res'));
    let r = await measure(page);
    check(tag + ' 全校結果（第二區）', r.bad.length === 0, r.bad);
    await page.screenshot({ path: `${SHOT}/${tag}-4-resB.png` });
    if (r.lay === 'tall') { await page.locator('#tabs button').nth(0).click(); r = await measure(page); check(tag + ' 全校結果（簿本）', r.bad.length === 0, r.bad); await page.screenshot({ path: `${SHOT}/${tag}-3-resA.png` }); }
    check(tag + ' 沒有程式錯誤', errs.length === 0, errs);
    await ctx.close();
  }

  console.log('• 點品名、＋－、歸零、版本');
  {
    const { ctx, page, be, errs } = await open(browser, 1366, 650);
    check('抬頭標明 115(下)學期', /土城國小 簿本訂購單\s*115\(下\)學期/.test(await page.textContent('h1')) && await page.title() === '土城國小 簿本訂購單 115(下)學期' && await page.locator('h1 .term').isVisible(), [await page.textContent('h1'), await page.title()]);
    check('還沒選班級：說明訂的是下學期的簿本', /下學期 115\(下\) 要用的簿本/.test(await page.textContent('.lock')));
    check('還沒選班級：送出鈕不能按', await page.locator('#go').isDisabled());
    check('還沒選班級：有提示蓋住品項', await page.locator('.lock').isVisible());
    await cls(page, '三甲');
    await row(page, 'a1').locator('.nm').click();
    check('點品名＝全班 8 本', await qty(page, 'a1') === 8);
    await row(page, 'a1').locator('.nm').click();
    check('再點一次＝16 本', await qty(page, 'a1') === 16);
    await row(page, 'a1').locator('.m').click();
    check('－ 少 1 本', await qty(page, 'a1') === 15);
    await row(page, 'a1').locator('.p').click(); await row(page, 'a1').locator('.p').click();
    check('＋ 多 1 本', await qty(page, 'a1') === 17);
    await row(page, 'a1').locator('.n').click();
    check('點數字歸零', await qty(page, 'a1') === 0 && !(await row(page, 'a1').getAttribute('class')).includes('on'));
    check('0 本時 － 不能按', await row(page, 'a1').locator('.m').isDisabled());
    await row(page, 'b8').locator('.vs button', { hasText: '康' }).click();
    check('點版本＝全班 8 本＋選好版本', await qty(page, 'b8') === 8 && await row(page, 'b8').locator('.vs button.on').textContent() === '康');
    await row(page, 'b8').locator('.vs button', { hasText: '翰' }).click();
    check('換版本，數量不變', await qty(page, 'b8') === 8 && await row(page, 'b8').locator('.vs button.on').textContent() === '翰');
    await row(page, 'b8').locator('.vs button', { hasText: '翰' }).click();
    check('再點同一個版本＝取消這一項', await qty(page, 'b8') === 0 && await row(page, 'b8').locator('.vs button.on').count() === 0);

    console.log('• 沒點版本不能送');
    await row(page, 'b3').locator('.nm').click();
    await row(page, 'a8').locator('.nm').click();
    check('有數量沒版本：那一列標出來', (await row(page, 'b3').getAttribute('class')).includes('need'));
    await page.locator('#go').click();
    await page.waitForSelector('#toast.bad:not([hidden])');
    check('提示還有幾項沒點版本', /1 項沒點版本/.test(await page.locator('#toast').textContent()));
    check('沒有送到後端', be.posts.length === 0);
    await row(page, 'b3').locator('.vs button', { hasText: '南' }).click();
    await page.locator('#note').fill('另外要 <b>圖畫紙</b> 10 張');

    console.log('• 送出、全校結果');
    check('送出鈕寫本數與金額', /8 本.*\$120|16 本.*\$760/.test(await page.locator('#sumtx').textContent()), await page.locator('#sumtx').textContent());
    await page.locator('#go').click();
    await page.waitForFunction(() => document.getElementById('app').dataset.mode === 'result' && document.querySelector('table.res'));
    const p = be.posts[0], o = JSON.parse(p.drink);
    check('送出的資料：一班一列、名稱有前綴', be.posts.length === 1 && p.name === PREFIX + '三甲' && p.temp === '簿本訂購');
    check('送出的資料：數量與版本', JSON.stringify(o.q) === '{"a8":8,"b3":8}' && JSON.stringify(o.ver) === '{"b3":"南"}' && o.c === '三甲', o);
    check('送出的資料：試算表看得懂的摘要', /英語作業簿×8、生字甲乙簿\(南\)×8；共16本 760元；備註：另外要/.test(p.note), p.note);
    check('送出的資料：有這台裝置的時間', /^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/.test(o.t), o.t);
    check('跳出已送出', /三甲 已送出/.test(await page.locator('#toast').textContent()));
    const cell = (id, col) => page.evaluate(([id, col]) => {
      const names = { a8: '英語作業簿', b3: '生字甲乙簿', b8: '國語卷', a1: '國語作業簿(低)6*10' };
      const tr = [...document.querySelectorAll('table.res tbody tr')].find(t => t.firstChild.firstChild.textContent === names[id]);
      return tr.children[col].textContent;
    }, [id, col]);
    check('結果表：三年級 英語作業簿 8', await cell('a8', 3) === '8');
    check('結果表：五年級 英語作業簿 6（別班原本的）', await cell('a8', 5) === '6');
    check('結果表：合計 14、金額 $210', await cell('a8', 7) === '14' && await cell('a8', 8) === '$210');
    check('結果表：版本寫在數量前面', await cell('b3', 3) === '南8' && await cell('b8', 5) === '翰6');
    check('結果表：不認識的班、不認識的品項不算', !/99/.test(await page.locator('main').textContent()));
    check('結果表：別的資料（飲料訂單）不出現', !/王小明|水果茶/.test(await page.content()));
    check('下方：全校本數、金額、還沒送的班', /全校 28 本.*\$1,150.*已送 2／6 班，還沒：一甲、二甲、四甲、六甲/.test(await page.locator('#restx').textContent()), await page.locator('#restx').textContent());
    check('各班金額那一列', /各班金額（元）760390/.test((await page.locator('tr.sum').textContent()).replace(/\s/g, '')), await page.locator('tr.sum').textContent());
    check('備註用文字顯示，不會變成網頁標籤', /三甲：另外要 <b>圖畫紙<\/b> 10 張/.test(await page.locator('#hint').textContent()) && await page.locator('#hint b', { hasText: '圖畫紙' }).count() === 0);
    await page.locator('#hint').click();
    check('點備註那一行：跳出全部備註', /五甲：另外要 2 本圖畫簿/.test(await page.locator('.sheet').textContent()));
    await page.locator('.sheet button').click();
    check('關閉備註視窗', await page.locator('.sheet').count() === 0);
    check('班級列：已送的寫金額，沒送的寫還沒送', /三甲\$760/.test((await page.locator('#classes').textContent())) && /一甲還沒送/.test(await page.locator('#classes').textContent()), await page.locator('#classes').textContent());

    console.log('• 送出後修改');
    await page.locator('#mForm').click();
    check('回到填寫：帶入剛剛送的、按鈕寫已送出', await qty(page, 'a8') === 8 && /已送出/.test(await page.locator('#go').textContent()) && await page.locator('#go').isDisabled());
    await row(page, 'a8').locator('.p').click();
    check('改了以後按鈕變成送出修改', /送出修改/.test(await page.locator('#go').textContent()) && await page.locator('#go').isEnabled());
    await page.locator('#go').click();
    await page.waitForFunction(() => document.getElementById('app').dataset.mode === 'result');
    check('修改是覆蓋同一列', be.rows.filter(r => r.name === PREFIX + '三甲').length === 1 && JSON.parse(be.posts[1].drink).q.a8 === 9);

    console.log('• 換班級、別班已送的會帶進來');
    await page.locator('#mForm').click();
    await cls(page, '五甲');
    check('五甲：帶入後端已有的訂單與備註', await qty(page, 'a8') === 6 && await qty(page, 'b8') === 6 && await page.locator('#note').inputValue() === '另外要 2 本圖畫簿');
    await cls(page, '一甲');
    check('一甲：空白、人數 2', await qty(page, 'a8') === 0);
    await row(page, 'a10').locator('.nm').click();
    check('一甲點品名＝2 本', await qty(page, 'a10') === 2);

    console.log('• 還沒送出的內容，重新整理不會不見');
    await page.reload();
    await page.waitForFunction(() => document.querySelectorAll('#classes button').length === 6);
    check('重新整理後：班級、數量都還在', await page.locator('#classes button.me').textContent().then(t => /一甲/.test(t)) && await qty(page, 'a10') === 2);
    await row(page, 'a10').locator('.n').click();
    check('全部歸零：按鈕寫這次都不訂', /這次都不訂，送出/.test(await page.locator('#go').textContent()));
    await page.locator('#go').click();
    await page.waitForFunction(() => document.getElementById('app').dataset.mode === 'result');
    check('不訂也算送出：班級列寫不訂', /一甲不訂/.test(await page.locator('#classes').textContent()), await page.locator('#classes').textContent());

    console.log('• 複製、列印');
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.locator('#bCopy').click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    check('複製的文字', /土城國小 簿本訂購單 115\(下\)學期\n【簿本】\n英語作業簿（15元）：三9、五6　共 15 本\n【註明版本】\n生字甲乙簿（80元）：三\(南\)8　共 8 本\n國語卷（50元）：五\(翰\)6　共 6 本\n合計 29 本，1165 元/.test(copied) && /還沒送出：二甲、四甲、六甲/.test(copied), copied);
    await page.evaluate(() => { window.print = () => { window.__printed = true; }; });
    await page.locator('#bPrint').click();
    const pr = await page.evaluate(() => ({ ok: window.__printed, rows: document.querySelectorAll('#print tr').length, t: document.querySelector('#print').textContent }));
    check('列印：23 個品項＋表頭＋分區＋合計共 26 列', pr.ok && pr.rows === 26, pr.rows);
    check('列印：標題、版本、書局電話、備註', /土城國小　簿本訂購單　115\(下\)學期/.test(pr.t) && /\(南\)8/.test(pr.t) && /文學書局　電話 049-2319299　傳真 049-2357077/.test(pr.t) && /備註　五甲：另外要 2 本圖畫簿/.test(pr.t));
    await page.emulateMedia({ media: 'print' });
    const pdf = await page.pdf({ format: 'A4' });
    fs.writeFileSync(`${SHOT}/print.pdf`, pdf);
    check('列印：一張 A4', (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length === 1, (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length);
    await page.emulateMedia({ media: 'screen' });
    check('沒有程式錯誤', errs.length === 0, errs);
    await ctx.close();
  }

  console.log('• 讀不到後端的回應時：改用另一種方式送，再讀回來確認');
  {
    const { ctx, page, be } = await open(browser, 390, 664, { corsPostFails: true });
    await cls(page, '二甲');
    await row(page, 'a7').locator('.nm').click();
    await page.locator('#go').click();
    await page.waitForFunction(() => document.getElementById('app').dataset.mode === 'result', null, { timeout: 15000 });
    check('送了兩次（第二次不讀回應），讀回來確認後算成功', be.posts.length === 2 && /二甲 已送出/.test(await page.locator('#toast').textContent()));
    await ctx.close();
  }
  console.log('• 完全送不出去');
  {
    const { ctx, page, be } = await open(browser, 390, 664);
    await cls(page, '四甲');
    await row(page, 'a7').locator('.nm').click();
    be.dropPost = true;
    await page.locator('#go').click();
    await page.waitForSelector('#toast.bad:not([hidden])', { timeout: 15000 });
    check('告訴老師沒有送成功、留在填寫畫面、數量還在', /沒有送成功/.test(await page.locator('#toast').textContent()) && await page.evaluate(() => document.getElementById('app').dataset.mode) === 'form' && await qty(page, 'a7') === 5);
    check('按鈕可以再按', await page.locator('#go').isEnabled() && /送出/.test(await page.locator('#go').textContent()));
    be.dropPost = false;
    await page.locator('#go').click();
    await page.waitForFunction(() => document.getElementById('app').dataset.mode === 'result', null, { timeout: 15000 });
    check('再按一次就送出了', /四甲 已送出/.test(await page.locator('#toast').textContent()));
    await ctx.close();
  }
  console.log('• 一開始就讀不到資料');
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 650 } });
    const page = await ctx.newPage();
    const be = backend(); be.failGet = true;
    await page.route(/script\.google\.com\/macros\//, be.handle); await page.route(/submit\/edit\.js/, r => r.fulfill({ contentType: 'text/javascript', body: '' }));
    await page.goto(BASE + '#result');
    await page.waitForSelector('.msgbox button');
    check('全校結果：說明讀不到、有再試一次', /讀不到資料/.test(await page.locator('.msgbox').textContent()));
    be.failGet = false;
    await page.locator('.msgbox button').click();
    await page.waitForSelector('table.res');
    check('再試一次就出現結果表（#result 直接開結果）', await page.locator('table.res').count() === 2);
    await ctx.close();
  }

  await browser.close();
  console.log(`\n${fail ? '有 ' + fail + ' 項沒過' : '全部通過'}（${pass} 項通過）`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
