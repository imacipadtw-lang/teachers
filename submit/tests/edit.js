// 管理員直接改字的測試：node submit/tests/edit.js（要 Playwright）。後端是模擬的，姓名、密碼都是假的，不連正式後端。
const { chromium } = require('playwright'), http = require('http'), path = require('path'), fs = require('fs');
let pass = 0; const bad = []; const check = (n, ok, d) => { if (ok) pass++; else { bad.push(n); console.log('  ✗ ' + n + (d === undefined ? '' : '\n      ' + JSON.stringify(d))); } };
const REPO = path.join(__dirname, '../..'), URL0 = 'http://localhost:8852/submit/';
const CFG = d => `window.HOME_CONFIG={unitName:"教務組",schoolName:"測試國民小學",term:"115 學年度第 1 學期",items:[
 {title:"校刊",sub:"運動會特刊",detail:"文稿、照片、得獎紀錄",deadline:"2026-12-31",url:"https://example.com/a/",color:"gold"},
 {title:"試卷繳交",sub:"期末評量",detail:"試卷、解答（Word 或 PDF）",deadline:"2027-01-05",url:"https://example.com/b/",color:"blue"},
 {title:"AI 自駕車",sub:"意願表繳交情形",detail:"查報名名單，可列印、存 Excel",deadline:"2027-01-05",url:"https://example.com/q/",action:"前往查詢",color:"violet"},
 {title:"作業繳交",sub:"第2次作業抽查",detail:"放在檔案室桌上，再到網頁打勾",deadline:"2027-01-14",url:"https://example.com/c/",color:"green"},
 {title:"簿本訂購",sub:"115 下學期用",detail:"選班級、點品名就能送出",deadline:"${d}",url:"https://example.com/d/",action:"前往訂購",color:"rose"}]};`;
(async () => {
  const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png' };
  const srv = http.createServer((q, r) => { let f = path.join(REPO, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (q.url.startsWith('/submit/config.js')) { r.setHeader('Content-Type', TYPE['.js']); return r.end(CFG('')); } if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', TYPE[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
  await new Promise(k => srv.listen(8852, '127.0.0.1', k)); const b = await chromium.launch(), errs = []; let p;
  const open = async (q, o) => { const c = await b.newContext({ viewport: o.vp }), p = await c.newPage(); p.on('pageerror', e => errs.push(p.url() + ' ' + e.message)); await p.route(u => !/localhost/.test(u.host), r => /script\.google\.com/.test(r.request().url()) ? r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(o.api(r.request().postData() || '{}')) }) : r.abort()); await p.goto(URL0 + q); await p.waitForTimeout(400); return p; };
  const rows = p => p.$$eval('.row', rs => rs.map(r => [r.querySelector('.title').textContent, r.querySelector('.date').textContent, r.querySelector('.left').textContent].join('|')));
  // 管理員直接改字
  const { be } = require('./backend.test.js'), { pwFor } = require('../../exam-papers/tests/harness.js'), { ADMIN } = require('../../homework-submit/tests/harness.js'), B = be(), api = b => B.raw(b), box = p => p.locator('#dpe'), PWD = pwFor(ADMIN);
    p = await open('?today=2026-12-29&time=day', { api, vp: { width: 1280, height: 800 } }); check('還沒登入：沒有改字的按鈕', await box(p).locator('.bar').isHidden());
    await p.click('#admin'); await box(p).locator('input').fill('wrong-pass'); await box(p).locator('button[type=submit]').click(); await p.waitForTimeout(300); check('密碼不對：有說明，進不去', /不正確/.test(await box(p).locator('.err').textContent()) && await box(p).locator('dialog').isVisible());
    await box(p).locator('input').fill(PWD); await box(p).locator('button[type=submit]').click(); await p.waitForTimeout(400); check('登入後可以點字', /點一下要改的字/.test(await box(p).locator('.bar').textContent()), await box(p).locator('.bar').textContent());
    await p.click('h1', { position: { x: 60, y: 30 } }); await p.waitForTimeout(300); check('點標題：跳出那一段字', await box(p).locator('textarea').inputValue() === '要交的，', await box(p).locator('textarea').inputValue().catch(e => String(e)));
    await box(p).locator('textarea').fill('<b>這學期</b>要交的，'); await box(p).locator('button[type=submit]').click(); await p.waitForTimeout(400); check('改好馬上換；角括號當成一般文字，不會變成程式', /^<b>這學期<\/b>要交的，/.test(await p.textContent('h1')) && await p.$$eval('h1 b', e => e.length) === 0, await p.textContent('h1'));
    await p.click('.row >> nth=1'); await p.waitForTimeout(300); check('點一項：改那一項，不會打開網頁', p.url().includes('submit') && /修改「試卷繳交」/.test(await box(p).locator('h2').textContent()));
    await box(p).locator('input').nth(0).fill('期末試卷'); await box(p).locator('input[type=date]').fill('2027-01-20'); await box(p).locator('button[type=submit]').click(); await p.waitForTimeout(500); check('改名稱和截止日：存好、重新排順序', (await rows(p)).slice(-2)[0] === '期末試卷|1/20|還有 22 天', await rows(p));
    await box(p).locator('button', { hasText: '復原上一次' }).click(); await p.waitForTimeout(400); check('復原上一次', /試卷繳交\|1\/5/.test((await rows(p)).join()), await rows(p));
    await p.click('.row >> nth=0'); await p.waitForTimeout(200); await box(p).locator('button', { hasText: '刪除這一項' }).click(); await p.waitForTimeout(400); check('刪除一項', (await rows(p)).length === 4 && !/校刊/.test((await rows(p)).join()));
    await box(p).locator('button', { hasText: '新增一項' }).click(); await box(p).locator('input').nth(0).fill('測試'); await box(p).locator('input[type=url]').fill('http://bad/'); await box(p).locator('button[type=submit]').click(); await p.waitForTimeout(300); check('新增：網址不對會說明', /https/.test(await box(p).locator('.err').textContent()));
    await box(p).locator('input[type=url]').fill('https://example.com/new/'); await box(p).locator('button[type=submit]').click(); await p.waitForTimeout(400); check('新增一項', /測試\|截止日/.test((await rows(p)).join()), await rows(p));
    await p.click('.date >> nth=0'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.screenshot({ path: '/tmp/hub-edit.png' }); await box(p).locator('button', { hasText: '完成' }).click(); check('按完成：回到平常，點得開網頁', await box(p).locator('button', { hasText: '改這一頁的字' }).isVisible());
    const P2 = await open('?today=2026-12-29&time=day', { api, vp: { width: 1280, height: 800 } }); await P2.waitForTimeout(400); check('別人打開：看到改過的字和項目，沒有改字的按鈕', /這學期/.test(await P2.textContent('h1')) && /測試/.test((await rows(P2)).join()) && await box(P2).locator('.bar').isHidden(), [await P2.textContent('h1'), await rows(P2)]); await P2.context().close();
    // 按進去的網站：同一個分頁不用再登入
    for (const [dir, key, text] of [['camp-list', 'camp', '管理者密碼'], ['homework-submit', 'homework', '管理者登入'], ['notebook-order', 'notebook', '全校結果'], ['exam-papers', 'exam', '管理者登入'], ['school-magazine', 'magazine', '先看徵稿辦法']]) {
      await p.goto(URL0.replace(/submit\/$/, dir + '/')); await p.waitForTimeout(900); await box(p).locator('button', { hasText: '改這一頁的字' }).click(); await p.waitForTimeout(200);
      const pt = await p.evaluate(t => { const w = document.createTreeWalker(document.body, 4); let n; while ((n = w.nextNode())) if (n.nodeValue.includes(t) && !n.parentElement.closest('script,style')) { const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (b.width > 5 && b.top > 0 && b.bottom < innerHeight) return [b.left + b.width / 2, b.top + b.height / 2]; } return null; }, text);
      if (!pt) { check(dir + '：找得到要改的字', false, text); continue; } await p.mouse.click(pt[0], pt[1]); await p.waitForTimeout(400); const v = await box(p).locator('textarea').inputValue({ timeout: 2000 }).catch(() => ''); check(dir + '：點字就能改', v.includes(text), v);
      if (v) { await box(p).locator('textarea').fill('改過了' + key); await box(p).locator('button[type=submit]').click(); await p.waitForTimeout(500); check(dir + '：改好就換了、存在那一頁', (await p.evaluate(() => document.body.innerText)).includes('改過了' + key) && Object.values(B.home('get', { page: key }).texts).includes('改過了' + key)); }
    }
    await p.context().close();
  check('沒有程式錯誤', !errs.length, errs); await b.close(); srv.close(); console.log(`管理員改字測試：${pass} 項通過` + (bad.length ? `，${bad.length} 項沒過` : '，全部通過')); process.exit(bad.length ? 1 : 0);
})();
