// 自動收集：學生的 iPad 不按任何按鈕，成果自己送到老師的 Apps Script（collect-server.gs 在這裡用模擬的 Google 服務真的執行），
// 老師的收成果頁每 10 秒取回、寫出形成性評量說明；看全班要老師密碼（第一次在收成果頁設定，之後任何裝置輸入密碼都能看），
// 密碼錯看不到；LINE 通知：測試訊息、安靜一段時間後傳一則摘要（不含姓名與錄音）、手動傳全班總表；清除會連雲端一起清。
// 需要：倉庫根目錄開 python3 -m http.server 8791
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const B = 'http://localhost:8791/diwali-party/';
const EP = 'https://script.google.com/macros/s/TESTdeploymentID_123/exec';
const bad = []; const ok = (c, m) => { if (!c) bad.push(m); };

/* ---- 模擬 Apps Script 的服務，執行真正的 collect-server.gs ---- */
function gas() {
  const props = {}, files = new Map(), cache = {}, pushes = [], triggers = []; let fid = 0;
  const mkFile = (name, text) => { const f = { id: 'f' + (++fid), name, text, trashed: false,
    getName: () => f.name, setContent: t => { f.text = t; }, getBlob: () => ({ getDataAsString: () => f.text }), setTrashed: v => { f.trashed = v; if (v) files.delete(f.id); } };
    files.set(f.id, f); return f; };
  const iter = arr => { let i = 0; return { hasNext: () => i < arr.length, next: () => arr[i++] }; };
  const folder = { getId: () => 'FOLDER', getUrl: () => 'drive://folder', getFiles: () => iter([...files.values()]),
    getFilesByName: n => iter([...files.values()].filter(f => f.name === n)), createFile: (n, t) => mkFile(n, t) };
  const ctx = {
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] == null ? null : cache[k], put: (k, v) => { cache[k] = v; } }) },
    UrlFetchApp: { fetch: (url, o) => { const body = JSON.parse(o.payload); const good = /^Bearer good/.test(o.headers.Authorization);
      if (good) pushes.push({ url, to: body.to, text: body.messages[0].text, retry: o.headers['X-Line-Retry-Key'] });
      return { getResponseCode: () => good ? 200 : 401, getContentText: () => good ? '{}' : '{"message":"Authentication failed"}' }; } },
    ScriptApp: { getProjectTriggers: () => triggers, deleteTrigger: t => { triggers.splice(triggers.indexOf(t), 1); },
      newTrigger: fn => ({ timeBased: () => ({ everyMinutes: m => ({ create: () => { const t = { fn, m, getHandlerFunction: () => fn }; triggers.push(t); return t; } }) }) }) },
    DriveApp: { getFolderById: () => folder, createFolder: () => folder },
    LockService: { getScriptLock: () => ({ waitLock() { }, tryLock() { return true; }, releaseLock() { } }) },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, computeDigest: (a, s) => [...crypto.createHash('sha256').update(s).digest()], base64Encode: a => Buffer.from(a).toString('base64'),
      getUuid: () => crypto.randomUUID(), formatDate: (d) => (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') },
    Logger: { log() { } }, JSON, Date, String, RegExp
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, '..', 'collect-server.gs'), 'utf8'), ctx);
  return { ctx, props, files, pushes, triggers };
}
const G = gas(); let posts = 0;
async function serve(route) {
  const req = route.request(), u = new URL(req.url());
  let res;
  if (req.method() === 'POST') { posts++; res = G.ctx.doPost({ postData: { contents: req.postData() || '' } }); }
  else { const p = {}; u.searchParams.forEach((v, k) => { p[k] = v; }); res = G.ctx.doGet({ parameter: p }); }
  await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: res.t });
}

(async () => {
  const b = await chromium.launch(); const errs = [];
  /* 學生的 iPad：掃 QR（帶 c=）進學生入口，再到錄音站有錄音 */
  const ipad = await b.newContext({ viewport: { width: 1024, height: 690 } });
  await ipad.route('https://script.google.com/**', serve);
  const p = await ipad.newPage(); p.on('pageerror', e => errs.push('ipad: ' + e.message));
  await p.goto(B + 'kids.html#c=' + encodeURIComponent(EP)); await p.waitForTimeout(600);
  ok((await p.evaluate(() => JSON.parse(localStorage.getItem('dp.links') || '{}').c)) === EP, 'the QR link stores the collection address on the iPad');
  await p.goto(B + 'record.html?pa=0'); await p.waitForTimeout(500);
  await p.evaluate(async () => {
    const W = (food, form) => ({ ok: true, words: [{ text: 'I', said: 'canon', phones: [{ g: 'I', s: 'good' }] }, { text: 'want', said: 'canon', phones: [{ g: 'w', s: 'good' }] }, { text: 'some', said: 'canon', phones: [{ g: 's', s: 'good' }] }, { text: food, said: form ? 'form' : 'canon', phones: [{ g: 'r', s: 'good' }] }] });
    const blob = new Blob([new Uint8Array(300)], { type: 'audio/wav' });
    const db = await new Promise(r => { const q = indexedDB.open('dp-recorder', 1); q.onupgradeneeded = () => q.result.createObjectStore('takes', { keyPath: 'key' }); q.onsuccess = () => r(q.result); });
    await new Promise(r => { const q = db.transaction('takes', 'readwrite').objectStore('takes').put({ key: 'A-1', team: 'A', slot: 1, food: 'rice', tries: 2, first: 60, pts: 95, stars: 3, blob, mode: 'pa', pa0: W('rices', true), pa: W('rice'), at: new Date().toISOString() }); q.onsuccess = r; });
    localStorage.setItem('dp.rec.team', '"A"');
  });
  await p.reload(); await p.waitForTimeout(4500);
  ok(posts >= 1, 'the iPad sends its results by itself (no button pressed): posts=' + posts);
  ok([...G.files.values()].some(f => /\.meta\.json$/.test(f.name)), 'the server keeps a summary file per device');
  const label = await p.textContent('#send').catch(() => '');
  const n1 = posts; await p.waitForTimeout(16000);
  ok(posts === n1, 'nothing new → nothing is sent again (posts ' + n1 + ' → ' + posts + ')');

  /* 老師的電腦：收成果頁 */
  const teach = await b.newContext({ viewport: { width: 1180, height: 900 } });
  await teach.route('https://script.google.com/**', serve);
  await teach.addInitScript(ep => { if (!localStorage.getItem('dp.links')) localStorage.setItem('dp.links', JSON.stringify({ c: ep })); }, EP);
  const q = await teach.newPage(); q.on('pageerror', e => errs.push('teacher: ' + e.message));
  await q.goto(B + 'collect.html'); await q.waitForTimeout(1500);
  ok(await q.isVisible('#gset') && !(await q.isVisible('#glogin')), 'first visit: the teacher is asked to set a password');
  ok(!(await q.locator('#out audio').count()), 'nothing from the cloud is shown before the password');
  await q.fill('#pw1', 'abc'); await q.fill('#pw2', 'abc'); await q.click('#setpw'); await q.waitForTimeout(300);
  ok(/至少要 6 個字/.test(await q.textContent('#gmsg')), 'a too-short password is refused');
  await q.fill('#pw1', 'teach2028'); await q.fill('#pw2', 'teach2028'); await q.click('#setpw'); await q.waitForTimeout(2500);
  ok(!(await q.isVisible('#gate')) && await q.isVisible('#me'), 'after setting the password the gate closes');
  ok(!!G.props.PW_HASH && !Object.values(G.props).some(v => String(v).includes('teach2028')), 'only a salted hash of the password is stored');
  ok(/自動收集中：1 台/.test(await q.textContent('#astate')), 'the teacher page shows live collection: ' + await q.textContent('#astate'));
  const out = await q.textContent('#out');
  ok(out.includes('現在在哪裡') && out.includes('經提醒後改對'), 'the formative write-up is built from the auto-collected data');
  ok(await q.locator('#out audio').count() === 1, 'the recording can be played on the teacher page');
  ok((await q.textContent('#subs')).includes('自動交出'), 'the device is listed as handed in automatically');
  ok(await q.locator('#theory li').count() === 7, 'the theory section lists seven grounds (SEL added 115.12.21)');
  ok((await q.textContent('#theory')).includes('社會情緒學習（SEL）'), 'the theory section names SEL');

  /* 別台裝置：沒有密碼看不到，輸入密碼就能看全班 */
  const other = await b.newContext(); await other.route('https://script.google.com/**', serve);
  await other.addInitScript(ep => localStorage.setItem('dp.links', JSON.stringify({ c: ep })), EP);
  const o = await other.newPage(); o.on('pageerror', e => errs.push('other: ' + e.message)); await o.goto(B + 'collect.html'); await o.waitForTimeout(2000);
  ok(await o.isVisible('#glogin') && !(await o.locator('#out audio').count()), 'another device sees a password box, not the recordings');
  const direct = G.ctx.doGet({ parameter: {} }); ok(/"err":"tok"/.test(direct.t), 'the server refuses to list results without a login');
  await o.fill('#pw', 'wrong-pass'); await o.click('#login'); await o.waitForTimeout(500);
  ok(/密碼不對/.test(await o.textContent('#gmsg')) && !(await o.locator('#out audio').count()), 'a wrong password shows nothing');
  await o.fill('#pw', 'teach2028'); await o.press('#pw', 'Enter'); await o.waitForTimeout(3000);
  ok(await o.locator('#out audio').count() === 1 && /自動收集中：1 台/.test(await o.textContent('#astate')), 'with the teacher password any device can see the whole class');

  /* LINE：測試訊息 */
  ok(await q.isVisible('#linebox') && await q.isDisabled('#lsum'), 'the LINE box shows after login; nothing to send before it is set up');
  await q.fill('#ltok', 'bad' + 'x'.repeat(40)); await q.fill('#lto', 'U' + 'a'.repeat(32)); await q.click('#lsave'); await q.waitForTimeout(500);
  ok(/沒有收下/.test(await q.textContent('#lstate')) && !G.props.LINE_TOKEN, 'a token LINE rejects is not saved: ' + await q.textContent('#lstate'));
  await q.fill('#ltok', 'good' + 'x'.repeat(40)); await q.fill('#lto', 'U1'); await q.click('#lsave'); await q.waitForTimeout(400);
  ok(/U 開頭/.test(await q.textContent('#lstate')), 'a malformed user ID is refused');
  await q.fill('#lto', 'U' + 'b'.repeat(32)); await q.click('#lsave'); await q.waitForTimeout(600);
  ok(G.pushes.length === 1 && G.pushes[0].to === 'U' + 'b'.repeat(32) && /設定好了/.test(G.pushes[0].text), 'a test message goes to the teacher\'s own LINE');
  ok(G.triggers.some(t => t.fn === 'lineTick'), 'a 5-minute check is set up so the last results still reach LINE');
  ok(!(await q.inputValue('#ltok')) && /已傳一則測試訊息/.test(await q.textContent('#lstate')), 'the token box is cleared after saving');
  ok(!(await q.content()).includes('good' + 'x'.repeat(40)), 'the token is not kept in the page');

  /* 新的錄音 → 老師頁 10 秒內更新 */
  await p.evaluate(async () => {
    const blob = new Blob([new Uint8Array(200)], { type: 'audio/wav' });
    const db = await new Promise(r => { const q = indexedDB.open('dp-recorder', 1); q.onsuccess = () => r(q.result); });
    await new Promise(r => { const x = db.transaction('takes', 'readwrite').objectStore('takes').put({ key: 'A-2', team: 'A', slot: 2, food: 'samosa', tries: 1, first: 80, pts: 80, stars: 2, blob, mode: 'asr', r: { said: true, text: 'I want some samosas', miss: [], plural: true }, at: new Date().toISOString() }); x.onsuccess = r; });
  });
  await p.waitForTimeout(16500);
  ok(Object.keys(JSON.parse(G.props.PENDING || '{}')).length === 1, 'the new results wait to be sent to LINE as one digest');
  ok(G.ctx.lineTick() === false && G.pushes.length === 1, 'no LINE message while results are still coming in');
  G.ctx.LINE_QUIET_MIN = 0; G.ctx.LINE_GAP_MIN = 0;
  await q.waitForTimeout(11000);
  ok(await q.locator('#out audio').count() === 2, 'a new recording reaches the teacher page by itself');
  ok(await q.locator('#live .kpi').count() === 5 && /錄音站/.test(await q.textContent('#livebody')) && /即時更新/.test(await q.textContent('#livenow')), 'the live class statistics show at the top: ' + (await q.textContent('#live .kpi')));
  ok(/句子完整/.test(await q.textContent('#live')) && !/NaN|undefined/.test(await q.textContent('#live')), 'the live statistics have no broken numbers');
  const dg = G.pushes.filter(x => /收到新成果/.test(x.text));
  ok(dg.length === 1 && /A 組：錄音 2 句/.test(dg[0].text) && /collect\.html/.test(dg[0].text), 'after a quiet spell one digest is sent: ' + (dg[0] && dg[0].text));
  ok(dg[0] && !/王|陳|林/.test(dg[0].text) && !/data:audio|base64/.test(dg[0].text), 'the digest has no names and no audio');
  ok(G.ctx.lineTick() === false && G.pushes.filter(x => /收到新成果/.test(x.text)).length === 1, 'the same results are not sent twice');
  await q.click('#lsum'); await q.waitForTimeout(600);
  ok(G.pushes.some(x => /全班成果總表/.test(x.text)) && /已把全班總表/.test(await q.textContent('#lstate')), 'the teacher can send the whole-class summary to LINE');
  new Set(G.pushes.map(x => x.retry)).size === G.pushes.length || bad.push('each LINE push has its own retry key');

  /* 登出 */
  await o.click('#logout'); await o.waitForTimeout(800);
  ok(await o.isVisible('#glogin'), 'a device can log out');

  /* 關閉 LINE */
  await q.click('#loff'); await q.click('#loff'); await q.waitForTimeout(500);
  ok(!G.props.LINE_TOKEN && !G.props.LINE_TO && !G.triggers.length, 'turning LINE off deletes the token and the check');
  /* 清除連雲端 */
  await q.click('#clear'); await q.click('#clear'); await q.waitForTimeout(1500);
  ok(![...G.files.values()].length, 'clearing also empties the cloud folder');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close();
  if (bad.length) { console.log('FAIL\n' + bad.join('\n')); process.exit(1); }
  console.log('ALL OK  collect (automatic)');
})();
