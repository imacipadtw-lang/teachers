/* 動物拼字探險隊：老師專區（teacher.html）的自動測試（要 Playwright 和 ffmpeg）。
   用法：node animal-spelling/tests/teacher.js [輸出截圖的資料夾]
   1 真的玩一場（每題點錯一次）→ 成績 QR Code → 同一台裝置開老師專區會自動帶入，逐題核對「錯在哪個字母」
   2 另一台裝置：從照片讀取、貼上成績碼、手動登記
   3 用 Chromium 的模擬相機實際掃描那個 QR Code（畫面故意弄歪、弄糊一點）
   4 全班錯在哪裡、每人顯示哪一次、下載 CSV、刪除、清除
   5 手機、平板、電腦三種螢幕的版面
   沒有用真的 iPad 相機測過；模擬相機只能確認程式流程和辨識元件是通的。 */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const T = require('./lib');
const { ok, shot, start, playAll } = T;
const ASGC = T.loadCodec();

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'asg-teacher-'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.css': 'text/css' };
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
      const file = path.join(T.ROOT, p);
      if (!file.startsWith(T.ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' }); res.end(fs.readFileSync(file));
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

/* ---------- 人工做的成績（用和遊戲同一份編碼程式），用來測統計 ---------- */
const DEF1 = { elephant: [2, 5], horse: [1], lion: [1], monkey: [1, 4], tiger: [1], turtle: [1, 5], zebra: [1], koala: [1] };
const DEF2 = { elephant: [1, 3, 5, 7], horse: [0, 2, 4], lion: [0, 2], monkey: [0, 2, 4], tiger: [0, 2, 4], turtle: [0, 2, 4], zebra: [0, 2, 4], koala: [0, 2, 4] };
function mkCode(o) {
  const results = [];
  for (let lv = 1; lv <= 3; lv++) ASGC.W.forEach((w) => {
    const e = (o.errs || []).find((x) => x.w === w && x.lv === lv) || {};
    const wr = e.wr || [], hp = e.hp || [], miss = e.miss != null ? e.miss : wr.length, peek = !!e.peek;
    let blanks = lv === 3 ? [...w].map((_, i) => i) : (lv === 1 ? DEF1 : DEF2)[w].slice();
    wr.forEach((p) => { if (!blanks.includes(p[0])) blanks.push(p[0]); }); hp.forEach((p) => { if (!blanks.includes(p)) blanks.push(p); });
    blanks.sort((a, b) => a - b);
    const pts = ASGC.PTS[lv - 1], got = Math.max(0, pts - miss - hp.length - (peek ? 1 : 0));
    results.push({ w, lv, blanks, wr, miss, hp, peek, got });
  });
  const score = results.reduce((s, r) => s + r.got, 0) + ASGC.BONUS;
  return { score, code: ASGC.encode({ cls: o.cls, seat: String(o.seat), score, sec: o.sec || 300, at: o.at, q: ASGC.packQ(results) }) };
}
const rowsOf = (page) => page.evaluate(() => [...document.querySelectorAll('#tblBody tr')].map((tr) => [...tr.children].map((c) => c.textContent.trim())));
const kpis = (page) => page.evaluate(() => [...document.querySelectorAll('#kpis .kpi')].map((k) => k.textContent.trim()));
async function paste(page, text) {
  await page.click('#btnPaste'); await page.waitForSelector('#ovPaste.on');
  await page.fill('#psText', text); await page.click('#psAdd');
  const msg = await page.textContent('#psMsg');
  await page.click('#psClose');
  return msg;
}
function csvParse(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else if (c !== '\r') cur += c;
  }
  return rows;
}

(async () => {
  const srv = await serve();
  const BASE = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await T.launch(chromium);
  let realCode = '', realLog = null;
  const QR_PNG = path.join(TMP, 'qr.png'), SCREEN_PNG = path.join(TMP, 'screen.png'), BLANK_PNG = path.join(TMP, 'blank.png');

  /* 1. 真的玩一場 → QR Code → 同一台裝置的老師專區 */
  {
    console.log('1 玩一場 → 老師專區自動帶入');
    const { ctx, page, errors } = await T.open(browser, BASE, { width: 1024, height: 768 });
    await start(page, '五甲', '7');
    const r = await playAll(page, 'wrong');
    realLog = r.log;
    ok(r.score === 76, '每題點錯一次應該 76 分：' + r.score);
    await page.click('#btnHand'); await page.waitForSelector('#ovHand.on');
    realCode = await page.evaluate(() => window.__ASG.handCode);
    fs.writeFileSync(QR_PNG, Buffer.from((await page.evaluate(() => document.querySelector('#hqBox canvas').toDataURL('image/png'))).split(',')[1], 'base64'));
    await page.screenshot({ path: SCREEN_PNG });                       /* 學生把整個畫面截圖下來的樣子 */
    fs.writeFileSync(BLANK_PNG, Buffer.from((await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#9cf'; g.fillRect(0, 0, 300, 200); return c.toDataURL('image/png'); })).split(',')[1], 'base64'));
    await page.click('#hqClose');
    await page.click('#btnSwitch'); await page.waitForSelector('#scrStart.on');
    await Promise.all([page.waitForURL('**/teacher.html'), page.click('#lnkTeacher')]);
    await page.waitForSelector('#tblBody tr');
    ok((await page.textContent('#pageMsg')).includes('已帶入這台裝置上玩過的 1 筆成績'), '同一台裝置玩過的成績要自動帶入：' + await page.textContent('#pageMsg'));
    const rows = await rowsOf(page);
    ok(rows.length === 1 && rows[0][0] === '7 號' && rows[0][1] === '76', '成績總表：7 號 76 分 ' + JSON.stringify(rows[0] && rows[0].slice(0, 2)));
    ok(rows[0].slice(2, 8).join() === '16,24,32,0,24,0', '各關 16／24／32、一次拼對 0、點錯 24、提示 0：' + rows[0].slice(2, 8));
    ok(rows[0][9] === '1' && rows[0].slice(10).every((c) => c === '△△△'), '玩了 1 次，8 個字三關都是 △：' + rows[0].slice(9));
    ok(String(await kpis(page)) === '1 人已登記,76 分平均,76 分最高,76 分最低,0 人滿分', '上面的數字：' + await kpis(page));
    /* 個人明細：每一題錯在哪個字母，要和實際點的一樣 */
    await page.click('#tblBody .seat button'); await page.waitForSelector('#ovStu.on');
    ok((await page.textContent('#stTitle')).replace(/\s+/g, ' ') === '五甲 7 號 76 分', '明細標題：' + await page.textContent('#stTitle'));
    const det = await page.evaluate(() => [...document.querySelectorAll('#stBody table.det tbody tr')].map((tr) => ({ w: tr.children[1].firstChild.textContent, got: tr.children[3].textContent.trim(), why: tr.children[4].textContent.trim(),
      red: [...tr.querySelectorAll('.sp span.x')].map((s) => [...s.parentNode.children].indexOf(s)), blanks: tr.querySelectorAll('.sp span.b, .sp span.x, .sp span.t').length })));
    ok(det.length === 24, '明細要有 24 題：' + det.length);
    const bad = det.map((d, i) => {
      const g = realLog[i], p = g.wr[0][0], want = '第 ' + (p + 1) + ' 個字母 ' + g.w.charAt(p) + ' 點成 ' + g.wr[0][1];
      return d.w === g.w && d.why === want && String(d.red) === String([p]) && d.got === '△ ' + (g.lv + 1) + '／' + (g.lv + 2) ? '' : (i + 1) + ': ' + JSON.stringify(d) + ' 應該 ' + want;
    }).filter(Boolean);
    ok(bad.length === 0, '明細每一題的單字、得分、錯的字母要和實際操作一樣：' + bad.slice(0, 3).join(' ｜ '));
    await shot(page, 't01-detail');
    await page.click('#stClose');
    /* 全班錯在哪裡（只有一個人）：每個字 1 人中 1 人有錯 */
    ok((await page.textContent('#analysis .lead')).startsWith('最需要再練習的字：') && (await page.locator('#analysis .wcard').count()) === 8, '全班錯在哪裡要有 8 張字卡');
    /* 刪掉之後重新整理，不會又被自動帶回來 */
    await page.click('#tblBody .seat button'); await page.click('#stDel'); await page.waitForSelector('#ovAsk.on');
    ok((await page.textContent('#askMsg')).includes('五甲 7 號 76 分'), '刪除要先確認：' + await page.textContent('#askMsg'));
    await page.click('#askYes');
    ok(await page.isVisible('#empty') && await page.isHidden('#ovStu'), '刪掉唯一一筆後回到空白畫面');
    await page.reload();
    ok(await page.isVisible('#empty') && (await page.textContent('#pageMsg')) === '', '刪掉的成績重新整理後不會再自動帶入');
    /* 但老師再掃一次（或貼上）還是可以加回來 */
    ok((await paste(page, realCode)).includes('登記了 1 筆'), '刪掉的成績可以重新登記');
    ok((await rowsOf(page)).length === 1, '重新登記後又有 1 列');
    ok(errors.length === 0, '不應該有錯誤：' + errors.join(' | '));
    await ctx.close();
  }

  /* 2. 另一台裝置（老師的）：照片、成績碼、手動登記 */
  {
    console.log('2 照片、成績碼、手動登記');
    const { ctx, page, errors } = await T.open(browser, BASE + 'teacher.html', { width: 1280, height: 800 });
    ok(await page.isVisible('#empty') && await page.isHidden('#data'), '一開始沒有成績');
    ok((await page.textContent('#ver')).startsWith('v2026'), '頁尾要有版本');
    await shot(page, 't02-empty');
    await page.setInputFiles('#filePhoto', [BLANK_PNG]);
    await page.waitForFunction(() => document.getElementById('pageMsg').textContent.includes('找不到成績 QR Code'));
    ok(await page.isVisible('#empty'), '不是 QR Code 的照片不會登記');
    await page.setInputFiles('#filePhoto', [SCREEN_PNG]);
    await page.waitForSelector('#tblBody tr');
    ok((await page.textContent('#pageMsg')).includes('登記了 1 筆'), '從整張畫面截圖讀到成績：' + await page.textContent('#pageMsg'));
    ok((await rowsOf(page))[0].slice(0, 2).join() === '7 號,76', '照片讀到的是 7 號 76 分');
    await page.setInputFiles('#filePhoto', [QR_PNG, BLANK_PNG]);
    await page.waitForFunction(() => document.getElementById('pageMsg').textContent.includes('已經登記過'));
    ok((await page.textContent('#pageMsg')).includes('1 筆已經登記過') && (await page.textContent('#pageMsg')).includes('1 張照片找不到'), '一次選兩張：一張重複、一張不是：' + await page.textContent('#pageMsg'));
    /* 貼上成績碼 */
    ok((await paste(page, realCode)).includes('1 筆已經登記過'), '同一筆貼兩次只算一次');
    ok((await paste(page, 'hello')).includes('找不到成績碼'), '亂貼文字要說找不到');
    const tampered = realCode.replace('|76|', '|96|');
    ok(tampered !== realCode && (await paste(page, tampered)).includes('不完整'), '改過分數的成績碼不能登記');
    /* 自己做的怪成績碼（檢查碼是對的）：班級太長、座號 07、超過 100 分，都不收 */
    for (const [what, rec] of [['班級 30 個字', { cls: '五'.repeat(30), seat: '7', score: 50 }], ['座號 07', { cls: '五甲', seat: '07', score: 50 }], ['150 分', { cls: '五甲', seat: '7', score: 150 }], ['班級有換行', { cls: '五\n甲', seat: '7', score: 50 }]])
      ok((await paste(page, ASGC.encode(Object.assign({ sec: 10, at: Date.now() }, rec)))).includes('不完整'), '不合理的成績碼不收：' + what);
    const other = mkCode({ cls: '五甲', seat: 12, at: Date.now() - 5e6 });
    ok(other.score === 100 && (await paste(page, '老師好，這是我的成績\n' + other.code + '\n' + realCode + '\n')).includes('登記了 1 筆'), '一次貼好幾行，只登記新的那一筆');
    ok((await rowsOf(page)).map((r) => r[0] + r[1]).join() === '7 號76,12 號100', '依座號排：7 號、12 號');
    /* 手動登記 */
    await page.click('#btnManual'); await page.waitForSelector('#ovManual.on');
    ok((await page.inputValue('#mnCls')) === '五甲', '手動登記預設目前的班級');
    await page.click('#mnAdd');
    ok((await page.textContent('#mnMsg')).includes('座號'), '沒填座號要提示');
    await page.fill('#mnSeat', '3'); await page.fill('#mnScore', '101'); await page.click('#mnAdd');
    ok((await page.textContent('#mnMsg')).includes('0 到 100'), '超過 100 分要提示');
    await page.fill('#mnScore', '8a8'); ok((await page.inputValue('#mnScore')) === '88', '分數只能打數字');
    await page.keyboard.press('Enter');
    ok((await page.textContent('#mnMsg')).includes('已登記：五甲 3 號　88 分') && await page.isVisible('#ovManual.on'), '登記後留在視窗繼續輸入下一位：' + await page.textContent('#mnMsg'));
    ok((await page.inputValue('#mnSeat')) === '' && (await page.inputValue('#mnCls')) === '五甲', '座號清空、班級留著');
    await page.fill('#mnSeat', '20'); await page.fill('#mnScore', '0'); await page.click('#mnAdd');
    await shot(page, 't03-manual');
    await page.click('#mnClose');
    const rows = await rowsOf(page);
    ok(rows.map((r) => r[0] + ' ' + r[1]).join() === '3 號手動 88,7 號 76,12 號 100,20 號手動 0', '手動登記的排進總表並標「手動」：' + rows.map((r) => r[0] + ' ' + r[1]));
    ok(rows[0].slice(2, 9).every((c) => c === '—') && rows[0].slice(10).every((c) => c === '—'), '手動登記只有總分，其他是 —');
    ok(String(await kpis(page)) === '4 人已登記,66 分平均,100 分最高,0 分最低,1 人滿分', '4 人平均 66：' + await kpis(page));
    ok((await page.textContent('#tblNote')).includes('4 人（其中 2 人只有總分）'), '總表註明幾個人只有總分：' + await page.textContent('#tblNote'));
    await page.click('#tblBody tr:first-child .seat button'); await page.waitForSelector('#ovStu.on');
    ok((await page.textContent('#stBody')).includes('手動登記的，只有總分'), '手動登記的明細要說明只有總分');
    await page.click('#stClose');
    /* 重新整理後資料還在 */
    await page.reload(); await page.waitForSelector('#tblBody tr');
    ok((await rowsOf(page)).length === 4, '重新整理後 4 筆都還在');
    ok(errors.length === 0, '不應該有錯誤：' + errors.join(' | '));
    await ctx.close();
  }

  /* 3. 模擬相機掃描 */
  {
    console.log('3 相機掃描');
    const cam = path.join(TMP, 'cam.y4m');
    /* 學生平板的畫面：縮小、轉 4 度、弄糊、調暗，放在灰色背景上（1280×720） */
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-loop', '1', '-i', SCREEN_PNG, '-frames:v', '4', '-r', '10',
      '-vf', 'scale=-2:600,rotate=4*PI/180:fillcolor=gray,gblur=sigma=1.1,eq=brightness=-0.06:contrast=0.88,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=gray,format=yuv420p', cam]);
    const b2 = await T.launch(chromium, { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-file-for-fake-video-capture=' + cam] });
    const { ctx, page, errors } = await T.open(b2, BASE + 'teacher.html', { width: 820, height: 1180 });
    await page.click('#btnScan'); await page.waitForSelector('#ovScan.on');
    let scanned = true;
    try { await page.waitForSelector('#scList li', { timeout: 20000 }); } catch (e) { scanned = false; }
    ok(scanned, '模擬相機要掃得到 QR Code：' + await page.textContent('#scMsg'));
    if (scanned) {
      ok((await page.textContent('#scMsg')) === '✓ 已登記：五甲 7 號　76 分', '掃到後的訊息：' + await page.textContent('#scMsg'));
      ok((await page.textContent('#scList li')).replace(/\s+/g, '') === '五甲7號76分', '這次掃描到的名單');
      const v = await page.evaluate(() => { const v = document.getElementById('video'); return { w: v.videoWidth, h: v.videoHeight, bd: 'BarcodeDetector' in window }; });
      console.log('  相機畫面 ' + v.w + '×' + v.h + '，內建條碼辨識：' + (v.bd ? '有' : '沒有（用 jsQR）'));
      await shot(page, 't04-scan');
      await page.waitForFunction(() => document.getElementById('scMsg').textContent.includes('已經登記過'), null, { timeout: 8000 }).catch(() => {});
      ok((await page.textContent('#scMsg')).includes('這一筆已經登記過了：五甲 7 號'), '同一個 QR Code 一直對著相機：過幾秒提醒已登記過，不會重複：' + await page.textContent('#scMsg'));
      ok((await page.locator('#scList li').count()) === 1 && (await page.evaluate(() => window.__TCH.T.recs.length)) === 1, '重複掃不會多一筆');
      await page.click('#scClose');
      ok(await page.isHidden('#ovScan') && await page.evaluate(() => document.getElementById('video').srcObject === null), '按完成要關掉相機');
      ok((await page.textContent('#pageMsg')) === '這次掃描登記了 1 位。', '關掉後寫出登記了幾位：' + await page.textContent('#pageMsg'));
      const rows = await rowsOf(page);
      ok(rows.length === 1 && rows[0].slice(0, 5).join() === '7 號,76,16,24,32', '掃描進來的成績有各關分數：' + (rows[0] || []).slice(0, 5));
      await page.click('#tblBody .seat button');
      ok((await page.textContent('#stTries')).includes('掃描'), '明細註明是掃描來的');
      await page.click('#stClose');
    }
    ok(errors.length === 0, '不應該有錯誤：' + errors.join(' | '));
    await ctx.close(); await b2.close();
    /* 沒有相機的裝置：要說清楚並指到其他方法 */
    const { ctx: c3, page: p3, errors: e3 } = await T.open(browser, BASE + 'teacher.html', { width: 390, height: 844 });
    await p3.click('#btnScan');
    await p3.waitForFunction(() => document.getElementById('scMsg').className.includes('err'), null, { timeout: 10000 });
    ok(/找不到相機|相機沒有打開|相機打不開/.test(await p3.textContent('#scMsg')) && (await p3.textContent('#scMsg')).includes('手動登記總成績'), '沒有相機時的說明：' + await p3.textContent('#scMsg'));
    await shot(p3, 't05-nocam-phone');
    await p3.keyboard.press('Escape');
    ok(await p3.isHidden('#ovScan'), 'Esc 關掉掃描視窗');
    ok(e3.length === 0, '沒有相機也不應該有程式錯誤：' + e3.join(' | '));
    await c3.close();
  }

  /* 4. 全班統計、每人顯示哪一次、CSV、刪除、清除 */
  {
    console.log('4 全班錯在哪裡、CSV');
    const { ctx, page, errors } = await T.open(browser, BASE + 'teacher.html', { width: 1280, height: 800 });
    const t0 = Date.now() - 3600e3;
    const s1 = mkCode({ cls: '五甲', seat: 1, at: t0, sec: 301, errs: [{ w: 'elephant', lv: 2, wr: [[2, 'a']] }, { w: 'elephant', lv: 3, wr: [[2, 'a'], [5, 'e']] }, { w: 'monkey', lv: 3, hp: [4] }] });
    const s2 = mkCode({ cls: '五甲', seat: 2, at: t0 + 1000, sec: 299, errs: [{ w: 'elephant', lv: 3, wr: [[2, 'a']] }, { w: 'koala', lv: 3, peek: true }] });
    const s3 = mkCode({ cls: '五甲', seat: 3, at: t0 + 2000, sec: 240 });
    const s4 = mkCode({ cls: '五甲', seat: 4, at: t0 + 3000, sec: 360, errs: [{ w: 'turtle', lv: 3, wr: [[4, 'e'], [4, 'r'], [4, 't'], [4, 'u'], [4, 'k']], miss: 7 }] });
    ok([s1.score, s2.score, s3.score, s4.score].join() === '96,98,100,95', '人工成績的分數：' + [s1.score, s2.score, s3.score, s4.score]);
    /* 5 號玩了三次：第一次 80、第二次 100、第三次 99 */
    const a1 = mkCode({ cls: '五甲', seat: 5, at: t0 + 4000, errs: ASGC.W.map((w) => ({ w, lv: 1, hp: [DEF1[w][0]], wr: [[DEF1[w][0], 'u']] })) });
    const a2 = mkCode({ cls: '五甲', seat: 5, at: t0 + 600e3 });
    const a3 = mkCode({ cls: '五甲', seat: 5, at: t0 + 1200e3, errs: [{ w: 'zebra', lv: 2, wr: [[0, 's']] }] });
    ok([a1.score, a2.score, a3.score].join() === '84,100,99', '5 號三次的分數：' + [a1.score, a2.score, a3.score]);
    const b1 = mkCode({ cls: '六甲', seat: 1, at: t0 + 5000 });
    const msg = await paste(page, [s4, s2, a3, s1, b1, s3, a1, a2].map((x) => x.code).join('\n'));
    ok(msg.includes('登記了 8 筆'), '一次貼 8 筆：' + msg);
    ok(String(await page.evaluate(() => [...document.querySelectorAll('#clsBar button')].map((b) => b.textContent + b.getAttribute('aria-pressed')))) === '五甲true,六甲false', '有兩個班，停在最後登記的那一班（五甲）');
    await page.click('#clsBar button:has-text("六甲")');
    ok((await rowsOf(page)).map((r) => r[0] + r[1]).join() === '1 號100' && String(await kpis(page)).startsWith('1 人已登記'), '切到六甲只看到六甲的 1 個人');
    await page.click('#clsBar button:has-text("五甲")');
    let rows = await rowsOf(page);
    ok(rows.map((r) => r[0] + ':' + r[1] + ':' + r[9]).join() === '1 號:96:1,2 號:98:1,3 號:100:1,4 號:95:1,5 號:100:3', '五甲 5 個人，5 號顯示最高分 100、玩了 3 次：' + rows.map((r) => r[0] + ':' + r[1] + ':' + r[9]));
    ok(String(await kpis(page)) === '5 人已登記,97.8 分平均,100 分最高,95 分最低,2 人滿分', '五甲的數字：' + await kpis(page));
    const head = await page.evaluate(() => [...document.querySelectorAll('#tblHead th')].map((h) => h.firstChild.textContent));
    ok(head.join() === '座號,總分,第 1 關,第 2 關,第 3 關,一次拼對,點錯,提示,時間,玩了,' + ASGC.W.join(), '表頭：' + head);
    const col = (w) => 10 + ASGC.W.indexOf(w);
    ok(rows[0].slice(2, 9).join() === '24,31,37,21,3,1,5:01', '1 號各關 24／31／37、一次拼對 21、點錯 3、提示 1、5:01：' + rows[0].slice(2, 9));
    ok(rows[0][col('elephant')] === '✓△△' && rows[0][col('monkey')] === '✓✓△' && rows[0][col('lion')] === '✓✓✓', '1 號 elephant ✓△△、monkey ✓✓△');
    ok(rows[3][col('turtle')] === '✓✓✗' && rows[1][col('koala')] === '✓✓△', '4 號 turtle 第 3 關 ✗（0 分）、2 號 koala 看圖片 △');
    const foot = await page.evaluate(() => [...document.querySelectorAll('#tblFoot tr > *')].map((c) => c.textContent.trim()));
    ok(foot[0] === '全班平均' && foot[1] === '97.8' && foot[col('elephant')] === '2 人有錯' && foot[col('lion')] === '0 人有錯', '最下面一列：' + foot.slice(0, 2) + ' ' + foot[col('elephant')]);
    await shot(page, 't06-table');
    /* 全班錯在哪裡 */
    ok((await page.textContent('#analysis .lead')) === '最需要再練習的字：elephant（5 人中 2 人有錯）、monkey（5 人中 1 人有錯）、turtle（5 人中 1 人有錯）', '最需要再練習的字：' + await page.textContent('#analysis .lead'));
    const card = page.locator('#analysis .wcard').first();
    const ctext = (await card.textContent()).replace(/\s+/g, ' ');
    ok(ctext.startsWith('elephant大象5 人中 2 人有錯'), '第一張卡是 elephant：' + ctext.slice(0, 40));
    ok(ctext.includes('有錯的人數：第 1 關 0 人、第 2 關 1 人、第 3 關 2 人'), 'elephant 各關有錯的人數：' + ctext);
    ok(ctext.includes('第 3 個字母 e 點成 a（2 人）') && ctext.includes('第 6 個字母 a 點成 e（1 人）'), 'elephant 哪個字母點成什麼：' + ctext);
    const heat = await card.evaluate((c) => [...c.querySelectorAll('.ltrs span')].map((s) => s.firstChild.textContent + ':' + (s.className || '-') + ':' + s.querySelector('i').textContent));
    ok(heat.join() === 'e:-:,l:-:,e:h2:2 人,p:-:,h:-:,a:h1:1 人,n:-:,t:-:', 'elephant 每個字母幾個人錯：' + heat);
    const all = (await page.textContent('#analysis')).replace(/\s+/g, ' ');
    ok(all.includes('第 5 個字母 l 點成 e（1 人）、k（1 人）、r（1 人）、t（1 人）、u（1 人）'), 'turtle 的 l 被點成 5 種字母：' + all.slice(all.indexOf('turtle'), all.indexOf('turtle') + 160));
    ok(all.includes('沒有點錯字母，是用了提示或看圖片。') && all.includes('用過提示 1 人'), '只用提示／看圖片的字要說明');
    ok((await page.locator('#analysis .wcard h3 em.fine').count()) === 4, '4 個字沒有人錯（horse、lion、tiger、zebra）');
    await shot(page, 't07-analysis');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await shot(page, 't07b-analysis-bottom'); await page.evaluate(() => window.scrollTo(0, 0));
    /* 個人明細：4 號 turtle 第 3 關 */
    await page.click('#tblBody tr:nth-child(4) .seat button'); await page.waitForSelector('#ovStu.on');
    const why = await page.evaluate(() => [...document.querySelectorAll('#stBody table.det')][2].querySelector('tbody tr:nth-child(6)').textContent.replace(/\s+/g, ' '));
    ok(why.includes('turtle烏龜') && why.includes('✗ 0／5') && why.includes('第 5 個字母 l 點成 e、r、t、u、k；另外還點錯 2 次'), '4 號 turtle 明細：' + why);
    ok((await page.textContent('#stBody .sumline')).includes('第 3 關 35／40') && (await page.textContent('#stBody .sumline')).includes('點錯 7 次'), '4 號明細的小計');
    await shot(page, 't08-detail-4');
    await page.click('#stClose');
    /* 每人顯示哪一次 */
    await page.selectOption('#selShow', 'last'); rows = await rowsOf(page);
    ok(rows[4][1] === '99' && rows[4][col('zebra')] === '✓△✓', '最近的一次：5 號 99 分、zebra 第 2 關 △');
    await page.selectOption('#selShow', 'first'); rows = await rowsOf(page);
    ok(rows[4][1] === '84' && rows[4][6] === '8' && rows[4][7] === '8', '第一次：5 號 84 分、點錯 8、提示 8');
    ok((await page.textContent('#analysis .lead')).includes('（5 人中 2 人有錯）'), '改成第一次後，全班統計跟著換');
    await page.reload(); await page.waitForSelector('#tblBody tr');
    ok((await page.inputValue('#selShow')) === 'first' && (await page.getAttribute('#clsBar button:has-text("五甲")', 'aria-pressed')) === 'true', '重新整理後記得選的班級和顯示方式');
    await page.selectOption('#selShow', 'best');
    await page.click('#tblBody tr:nth-child(5) .seat button'); await page.waitForSelector('#ovStu.on');
    const tries = await page.evaluate(() => [...document.querySelectorAll('#stTries button')].map((b) => b.textContent.split('　')[0] + b.textContent.split('　')[1] + b.getAttribute('aria-pressed')));
    ok(tries.join() === '第 1 次84 分false,第 2 次100 分true,第 3 次99 分false', '5 號三次都列出來，停在最高分那次：' + tries);
    await page.click('#stTries button:nth-child(1)');
    ok((await page.textContent('#stTitle')).includes('84 分') && (await page.textContent('#stBody')).includes('用提示：第 3 個字母 e'), '切到第 1 次看那一次的明細');
    await page.click('#stClose');
    /* 手動登記 5 號 100 分：一樣高分時，顯示有每一題資料的那一次 */
    await page.click('#btnManual'); await page.fill('#mnSeat', '5'); await page.fill('#mnScore', '100'); await page.click('#mnAdd'); await page.click('#mnClose');
    rows = await rowsOf(page);
    ok(rows[4][1] === '100' && rows[4][9] === '4' && rows[4][2] === '24', '同分時優先顯示有逐題資料的那一次');
    /* CSV */
    const csv = await page.evaluate(() => window.__TCH.buildCsv());
    ok(csv.charCodeAt(0) === 0xFEFF && csv.includes('\r\n'), 'CSV 開頭要有 BOM（Excel 才不會亂碼）');
    const c = csvParse(csv.slice(1));
    ok(c.length === 6 && c.every((r) => r.length === 38), 'CSV：表頭＋5 人，每列 38 欄：' + c.length + ' / ' + c.map((r) => r.length));
    ok(c[0].slice(0, 5).join() === '班級,座號,總分,第1關(24),第2關(32)' && c[0][14] === 'elephant 第1關' && c[0][37] === 'koala 第3關', 'CSV 表頭');
    ok(c[1].slice(0, 11).join() === '五甲,1,96,24,31,37,21,3,1,0,301' && c[1][12] === '1' && c[1][13] === '成績碼', 'CSV 1 號：' + c[1].slice(0, 14));
    ok(c[1][16] === '△ 第3個字母e點成a；第6個字母a點成e' && c[1][14] === '✓', 'CSV 1 號 elephant 第 3 關：' + c[1][16]);
    ok(c[4][14 + 5 * 3 + 2] === '✗ 第5個字母l點成e；第5個字母l點成r；第5個字母l點成t；第5個字母l點成u；第5個字母l點成k；另外點錯2次', 'CSV 4 號 turtle 第 3 關：' + c[4][31]);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#btnCsv')]);
    ok(/^動物拼字成績_五甲_\d{8}\.csv$/.test(dl.suggestedFilename()), '下載的檔名：' + dl.suggestedFilename());
    ok(fs.readFileSync(await dl.path(), 'utf8') === csv, '下載的檔案內容和畫面一致');
    /* 班級名稱以 = 開頭：不能被試算表當成公式 */
    await page.click('#btnManual'); await page.fill('#mnCls', '=1+1'); await page.fill('#mnSeat', '1'); await page.fill('#mnScore', '50'); await page.click('#mnAdd'); await page.click('#mnClose');
    ok(csvParse((await page.evaluate(() => window.__TCH.buildCsv())).slice(1))[1][0] === "'=1+1", '= 開頭的班級名稱在 CSV 前面加上單引號');
    await page.click('#btnManual'); await page.fill('#mnCls', '5/A 班'); await page.fill('#mnSeat', '2'); await page.fill('#mnScore', '70'); await page.click('#mnAdd'); await page.click('#mnClose');
    const [dl2] = await Promise.all([page.waitForEvent('download'), page.click('#btnCsv')]);
    ok(/^動物拼字成績_5_A_班_\d{8}\.csv$/.test(dl2.suggestedFilename()), '班級名稱有斜線、空白時檔名改成底線：' + dl2.suggestedFilename());
    /* 列印版面 */
    await page.click('#clsBar button:has-text("五甲")');
    await page.emulateMedia({ media: 'print' });
    ok(await page.isHidden('#btnScan') && await page.isHidden('#btnCsv') && await page.isVisible('#tbl') && await page.isVisible('#analysis'), '列印時不印按鈕，只印表格和分析');
    await page.emulateMedia({ media: 'screen' });
    /* 清除一班 */
    await page.click('#clsBar button:has-text("=1+1")'); await page.click('#btnClear'); await page.waitForSelector('#ovAsk.on');
    ok((await page.textContent('#askMsg')).includes('「=1+1」全部 1 筆'), '清除前確認：' + await page.textContent('#askMsg'));
    await page.click('#askNo'); ok((await page.locator('#clsBar button').count()) === 4, '按取消不會清除');
    await page.click('#btnClear'); await page.click('#askYes');
    ok(String(await page.evaluate(() => [...document.querySelectorAll('#clsBar button')].map((b) => b.textContent))) === '五甲,六甲,5/A 班', '清除後剩五甲、六甲、5/A 班');
    ok((await page.evaluate(() => window.__TCH.T.recs.length)) === 10, '其他班的 10 筆都還在');
    ok(errors.length === 0, '不應該有錯誤：' + errors.join(' | '));
    await ctx.close();
  }

  /* 5. 版面：手機、平板、電腦 */
  {
    console.log('5 版面');
    const codes = [];
    for (let s = 1; s <= 26; s++) codes.push(mkCode({ cls: '五甲', seat: s, at: Date.now() - 9e5 + s * 1000, errs: s % 3 ? [{ w: ASGC.W[s % 8], lv: 3, wr: [[1, 'x'], [2, 'q']] }, { w: 'elephant', lv: 2, hp: [3] }] : [] }).code);
    for (const [w, h, name] of [[390, 844, 'phone'], [820, 1180, 'ipad-p'], [1180, 820, 'ipad-l'], [1280, 800, 'laptop']]) {
      const { ctx, page, errors } = await T.open(browser, BASE + 'teacher.html', { width: w, height: h });
      let over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      ok(over <= 0, name + ' 空白畫面左右捲動 ' + over);
      ok((await paste(page, codes.join('\n'))).includes('登記了 26 筆'), name + ' 貼 26 筆');
      over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      ok(over <= 0, name + ' 有 26 人時整頁不會左右捲動（表格自己捲）：' + over);
      const small = await page.evaluate(() => [...document.querySelectorAll('.tools .btn, #clsBar button, #tblBody .seat button, .acts .btn')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 30).map((b) => b.textContent.trim() + Math.round(b.getBoundingClientRect().height)));
      ok(small.length === 0, name + ' 按鈕太小：' + small.slice(0, 4));
      await shot(page, 't10-' + name);
      for (const [btn, ov] of [['#btnManual', '#ovManual'], ['#btnPaste', '#ovPaste'], ['#tblBody tr:nth-child(2) .seat button', '#ovStu']]) {
        await page.click(btn); await page.waitForSelector(ov + '.on');
        const r = await page.evaluate((ov) => { const b = document.querySelector(ov + ' .box').getBoundingClientRect(); return { in: b.left >= 0 && b.right <= innerWidth + 0.5 && b.top >= 0 && b.bottom <= innerHeight + 0.5, sw: document.querySelector(ov + ' .box').scrollWidth - document.querySelector(ov + ' .box').clientWidth }; }, ov);
        ok(r.in && r.sw <= 0, name + ' ' + ov + ' 要整個在畫面裡、不左右捲動：' + JSON.stringify(r));
        if (ov === '#ovStu') await shot(page, 't11-' + name + '-detail');
        await page.keyboard.press('Escape');
        ok(await page.isHidden(ov), name + ' ' + ov + ' Esc 可以關');
      }
      ok(errors.length === 0, name + ' 不應該有錯誤：' + errors.join(' | '));
      await ctx.close();
    }
  }

  await browser.close();
  srv.close();
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
  T.done();
})().catch((e) => { console.error(e); process.exit(1); });
