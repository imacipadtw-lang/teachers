// 管理員直接改字的測試：node submit/tests/edit.js（要 Playwright）。後端是模擬的，姓名、密碼都是假的，不連正式後端。
const { chromium } = require('playwright'), http = require('http'), path = require('path'), fs = require('fs');
let pass = 0; const bad = []; const check = (n, ok, d) => { if (ok) pass++; else { bad.push(n); console.log('  ✗ ' + n + (d === undefined ? '' : '\n      ' + JSON.stringify(d))); } };
const REPO = path.join(__dirname, '../..'), URL0 = 'http://localhost:8852/submit/';
const CFG = d => `window.HOME_CONFIG={unitName:"教務組",schoolName:"測試國民小學",term:"115 學年度第 1 學期",items:[
 {title:"校刊",sub:"運動會特刊",detail:"文稿、照片、得獎紀錄",deadline:"2026-12-31",url:"https://example.com/a/",color:"gold"},
 {title:"試卷繳交",sub:"期末評量",detail:"試卷、解答（Word 或 PDF）",deadline:"2027-01-05",url:"https://example.com/b/",color:"blue"},
 {title:"AI 自駕車",sub:"意願表繳交情形",detail:"查報名名單，可列印、存 Excel",deadline:"2027-01-05",url:"https://example.com/q/",action:"前往查詢",color:"violet"},
 {title:"作業繳交",sub:"第2次作業抽查",detail:"放在檔案室桌上，再到網頁打勾",deadline:"2027-01-14",url:"https://example.com/c/",color:"green"},
 {title:"簿本訂購",sub:"115(下)學期的簿本",detail:"訂的是下學期要用的，選班級就能送出",deadline:"${d}",url:"https://example.com/d/",action:"前往訂購",color:"rose"}]};`;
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
  // 查密碼：用真的後端程式（模擬的 Google 服務、假的姓名）
  {
    const vm = require('vm'), S = f => vm.runInContext(f, B.ctx); S('homeExtSetup()'); const names = S('teacherNames_(ctx_().papers)').filter(n => n !== ADMIN);
    const put = (n, v) => S(`(function(){var sh=ctx_().ss.getSheetByName("老師分機"),l=sh.getLastRow();for(var i=2;i<=l;i++)if(sh.getRange(i,1).getValue()===${JSON.stringify(n)})sh.getRange(i,2).setValue("${v}")})()`); put(names[0], '101'); put(names[1], '102'); put(names[2], '102');
    B.home('undo', {}); const cfg = CFG('').replace(/https:\/\/example\.com\/(\w)\//g, (m, k) => 'https://imacipadtw-lang.github.io/teachers/' + { a: 'school-magazine', b: 'exam-papers', q: 'camp-list', c: 'homework-submit', d: 'notebook-order' }[k] + '/');
    Object.keys(B.env.props).filter(k => /^HOME_/.test(k)).forEach(k => delete B.env.props[k]);
    for (const vp of [{ width: 1280, height: 551 }, { width: 390, height: 664 }, { width: 844, height: 390 }]) {
      const W = vp.width + '：', c = await b.newContext({ viewport: vp }), g = await c.newPage(); g.on('pageerror', e => errs.push(e.message)); const sent = [];
      await g.route(u => !/localhost/.test(u.host), r => { if (!/script\.google\.com/.test(r.request().url())) return r.abort(); sent.push(r.request().postData()); return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(B.raw(r.request().postData())) }); });
      await g.route('**/submit/config.js', r => r.fulfill({ contentType: 'text/javascript', body: cfg })); await g.goto(URL0 + '?today=2026-12-29&time=day'); await g.waitForTimeout(500);
      const out = () => g.innerText('#pwOut'), fits = () => g.evaluate(() => { const r = document.getElementById('pwBox').getBoundingClientRect(), d = document.getElementById('pwBox'); return r.top >= 0 && r.bottom <= innerHeight && d.scrollHeight <= d.clientHeight + 1 && document.documentElement.scrollWidth <= innerWidth; });
      await g.click('#pwOpen'); check(W + '下拉選單列出五項', (await g.$$eval('#pwItem option', o => o.map(x => x.textContent))).join() === '請選擇,校刊,試卷繳交,AI 自駕車,作業繳交,簿本訂購' && await g.isHidden('#pwExt'));
      for (const [t, re] of [['校刊', /交件不用密碼/], ['AI 自駕車', /不用密碼/], ['簿本訂購', /不用密碼/]]) { await g.selectOption('#pwItem', { label: t }); check(W + t + '：直接寫不用密碼，不用輸入分機', re.test(await out()) && await g.isHidden('#pwExt') && await g.isVisible('#pwGo'), await out()); }
      const before = sent.length; await g.selectOption('#pwItem', { label: '作業繳交' }); await g.waitForTimeout(300); check(W + '作業繳交：問後端現在要不要密碼', sent.length === before + 1 && (/不用密碼/.test(await out()) || await g.isVisible('#pwExt')), await out());
      await g.selectOption('#pwItem', { label: '試卷繳交' }); check(W + '分機欄位寫：請輸入查詢密碼的分機、各導師請輸入教室分機', /請輸入查詢密碼的分機[\s\S]*各導師請輸入教室分機/.test(await g.textContent('#pwExtRow')) && await g.isVisible('.pwtip') && await fits()); await g.screenshot({ path: '/tmp/nb/pw-' + vp.width + '.png' }); await g.click('#pwAsk'); check(W + '沒有輸入分機會提醒', /請輸入分機號碼/.test(await out()));
      await g.fill('#pwExt', '999'); await g.keyboard.press('Enter'); await g.waitForTimeout(300); check(W + '分機不對：有說明', /找不到這個分機/.test(await out()) && await fits(), await out());
      await g.fill('#pwExt', '１０１'); await g.keyboard.press('Enter'); await g.waitForTimeout(400); check(W + '分機對：先確認姓名', (await out()).includes(names[0] + '老師，是您嗎') && !/\d{6}/.test(await out()) && await fits(), await out()); if (vp.width === 390) await g.screenshot({ path: '/tmp/pw-ask.png' });
      await g.click('#pwOut button.main'); await g.waitForTimeout(400); const code = ((await out()).match(/\d{6}/) || [''])[0]; check(W + '顯示密碼，而且真的能登入試卷繳交', !!code && B.enter(names[0], { password: code }).ok && await fits(), await out()); await g.screenshot({ path: '/tmp/pw-' + vp.width + '.png' });
      check(W + '密碼沒有存在裝置裡', !(await g.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage) + location.href)).includes(code)); await g.click('#pwClose'); await g.waitForTimeout(150); check(W + '關掉就清掉', !(await g.content()).includes(code)); 
      await g.click('#pwOpen'); await g.selectOption('#pwItem', { label: '試卷繳交' }); await g.fill('#pwExt', '102'); await g.click('#pwAsk'); await g.waitForTimeout(400); check(W + '共用分機：點自己的姓名', (await g.$$eval('#pwOut button', e => e.map(x => x.textContent))).join() === names[1] + ',' + names[2]); await g.click('#pwOut button >> nth=1'); await g.waitForTimeout(400); check(W + '給的是那一位的密碼', (await out()).includes(names[2] + '老師的「試卷繳交」密碼'), await out());
      const axeF = path.join(REPO, 'exam-papers/tests/node_modules/axe-core/axe.min.js'); if (fs.existsSync(axeF)) { await g.addScriptTag({ path: axeF }); const r = await g.evaluate(() => axe.run('#pwBox', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })); check(W + '無障礙', !r.violations.length, r.violations.map(v => [v.id, v.nodes.slice(0, 2).map(n => n.html.slice(0, 120))])); }
      await c.close();
    }
    B.env.now = undefined;
  }
  check('沒有程式錯誤', !errs.length, errs); await b.close(); srv.close(); console.log(`管理員改字測試：${pass} 項通過` + (bad.length ? `，${bad.length} 項沒過` : '，全部通過')); process.exit(bad.length ? 1 : 0);
})();
