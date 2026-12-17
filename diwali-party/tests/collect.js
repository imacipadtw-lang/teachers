// 自動收集：學生的 iPad 不按任何按鈕，成果自己送到老師的 Apps Script（collect-server.gs 在這裡用模擬的 Google 服務真的執行），
// 老師的收成果頁每 10 秒取回、寫出形成性評量說明；讀取碼由第一台來讀的裝置設定，別台讀不到；清除會連雲端一起清。
// 需要：倉庫根目錄開 python3 -m http.server 8791
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const B = 'http://localhost:8791/diwali-party/';
const EP = 'https://script.google.com/macros/s/TESTdeploymentID_123/exec';
const bad = []; const ok = (c, m) => { if (!c) bad.push(m); };

/* ---- 模擬 Apps Script 的服務，執行真正的 collect-server.gs ---- */
function gas() {
  const props = {}, files = new Map(); let fid = 0;
  const mkFile = (name, text) => { const f = { id: 'f' + (++fid), name, text, trashed: false,
    getName: () => f.name, setContent: t => { f.text = t; }, getBlob: () => ({ getDataAsString: () => f.text }), setTrashed: v => { f.trashed = v; if (v) files.delete(f.id); } };
    files.set(f.id, f); return f; };
  const iter = arr => { let i = 0; return { hasNext: () => i < arr.length, next: () => arr[i++] }; };
  const folder = { getId: () => 'FOLDER', getUrl: () => 'drive://folder', getFiles: () => iter([...files.values()]),
    getFilesByName: n => iter([...files.values()].filter(f => f.name === n)), createFile: (n, t) => mkFile(n, t) };
  const ctx = {
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = v; } }) },
    DriveApp: { getFolderById: () => folder, createFolder: () => folder },
    LockService: { getScriptLock: () => ({ waitLock() { }, releaseLock() { } }) },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, computeDigest: (a, s) => [...crypto.createHash('sha256').update(s).digest()], base64Encode: a => Buffer.from(a).toString('base64') },
    Logger: { log() { } }, JSON, Date, String, RegExp
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, '..', 'collect-server.gs'), 'utf8'), ctx);
  return { ctx, props, files };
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
  await q.goto(B + 'collect.html'); await q.waitForTimeout(2500);
  ok(/自動收集中：1 台/.test(await q.textContent('#astate')), 'the teacher page shows live collection: ' + await q.textContent('#astate'));
  const out = await q.textContent('#out');
  ok(out.includes('現在在哪裡') && out.includes('經提醒後改對'), 'the formative write-up is built from the auto-collected data');
  ok(await q.locator('#out audio').count() === 1, 'the recording can be played on the teacher page');
  ok((await q.textContent('#subs')).includes('自動交出'), 'the device is listed as handed in automatically');
  ok(await q.locator('#theory li').count() === 6, 'the theory section lists six grounds');

  /* 別台裝置讀不到 */
  const other = await b.newContext(); await other.route('https://script.google.com/**', serve);
  await other.addInitScript(ep => localStorage.setItem('dp.links', JSON.stringify({ c: ep })), EP);
  const o = await other.newPage(); await o.goto(B + 'collect.html'); await o.waitForTimeout(2000);
  ok(/另一台裝置讀取/.test(await o.textContent('#astate')), 'another device cannot read the children’s recordings');

  /* 新的錄音 → 老師頁 10 秒內更新 */
  await p.evaluate(async () => {
    const blob = new Blob([new Uint8Array(200)], { type: 'audio/wav' });
    const db = await new Promise(r => { const q = indexedDB.open('dp-recorder', 1); q.onsuccess = () => r(q.result); });
    await new Promise(r => { const x = db.transaction('takes', 'readwrite').objectStore('takes').put({ key: 'A-2', team: 'A', slot: 2, food: 'samosa', tries: 1, first: 80, pts: 80, stars: 2, blob, mode: 'asr', r: { said: true, text: 'I want some samosas', miss: [], plural: true }, at: new Date().toISOString() }); x.onsuccess = r; });
  });
  await p.waitForTimeout(16500); await q.waitForTimeout(11000);
  ok(await q.locator('#out audio').count() === 2, 'a new recording reaches the teacher page by itself');

  /* 清除連雲端 */
  await q.click('#clear'); await q.click('#clear'); await q.waitForTimeout(1500);
  ok(![...G.files.values()].length, 'clearing also empties the cloud folder');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close();
  if (bad.length) { console.log('FAIL\n' + bad.join('\n')); process.exit(1); }
  console.log('ALL OK  collect (automatic)');
})();
