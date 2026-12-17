/* 錄音站「逐音回饋」的自動測試（真的在瀏覽器裡跑 ../pron/ 的模型）
 *   在倉庫根目錄：python3 -m http.server 8791 &
 *   node diwali-party/tests/record-pa.js
 * 假麥克風播 ../pron/tests/ 裡的合成語音（Kokoro，音素由我們指定，所以知道哪裡說錯）：
 *   apples_ok.wav        I want some apples.               → 三顆星、沒有紅字
 *   eggs_no_s.wav        I want some egg.                  → Can you count it?、最多兩顆星
 *   cake_extra_s.wav     I want some cakes.（cake 不加 s）   → Can you count it?、不用加 s
 *   apples_no_some.wav   I want apples.                    → 少了 some
 *   noodles_not_eggs.wav I want some noodles.（選的是 eggs）→ 聽起來像 noodles
 *   rice_r_w.wav         I want some wice.                 → rice 開頭的 r 被標成紅色
 *   沒有聲音                                                 → 沒有聽到聲音
 */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const BASE = process.env.BASE || 'http://127.0.0.1:8791/diwali-party';
const WAV = f => path.join(__dirname, '..', '..', 'pron', 'tests', f);
const fail = []; const ok = (c, m) => { if (!c) fail.push(m); };
function silence() { const sr = 16000, n = sr * 2, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); const f = path.join(os.tmpdir(), 'dp-silence.wav'); fs.writeFileSync(f, b); return f; }

async function run(wav, food, check) {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + wav + '%noloop', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, permissions: ['microphone'] });
  const p = await ctx.newPage(); await p.emulateMedia({ reducedMotion: 'reduce' }); const errs = []; p.on('pageerror', e => errs.push('' + e));
  await p.goto(BASE + '/record.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => /聽你的發音/.test(document.querySelector("#mode").textContent), null, { timeout: 120000 });
  await p.click('#tA'); await p.click('#add'); await p.click('#grid [data-f="' + food + '"]');
  await p.click('.turn [data-a=rec]'); await p.waitForTimeout(3600); await p.click('.turn [data-a=rec]');
  await p.waitForSelector('.turn .res.show', { timeout: 60000 });
  const res = { text: await p.textContent('.turn .res'), stars: await p.getAttribute('.turn .stars', 'aria-label'),
    bad: await p.$$eval('.turn .pa .bad', a => a.map(x => x.textContent)), warn: await p.$$eval('.turn .pa .warn', a => a.map(x => x.textContent)),
    take: await p.evaluate(async () => { const r = indexedDB.open('dp-recorder'); const db = await new Promise(s => r.onsuccess = () => s(r.result)); const q = db.transaction('takes').objectStore('takes').getAll(); const all = await new Promise(s => q.onsuccess = () => s(q.result)); return all.map(t => ({ mode: t.mode, pts: t.pts, pa: t.pa }))[0]; }) };
  await check(res, p);
  ok(errs.length === 0, path.basename(wav) + ' 頁面錯誤：' + errs.join(' | '));
  await b.close(); return res;
}
(async () => {
  let r = await run(WAV('apples_ok.wav'), 'apple', async (r, p) => {
    ok(r.take.mode === 'pa', 'apples_ok：應該用逐音回饋，實際 ' + r.take.mode);
    ok(r.stars === '3 顆星' && r.bad.length === 0, 'apples_ok：應該三顆星、沒有紅字：' + r.stars + ' ' + JSON.stringify(r.bad) + ' ' + r.text);
    ok(/\d+ 分/.test(r.text) && (await p.$$('.turn .pa .w')).length === 4, 'apples_ok：要有分數和四個字的格子');
    await p.goto(BASE + '/record.html#teacher'); await p.waitForTimeout(600);
    ok(/逐音回饋已就緒/.test(await p.textContent('#tvEng')) && (await p.$$('#tvbody .tbl tbody tr')).length === 1, 'apples_ok：老師畫面要有一列與引擎狀態');
  });
  console.log('apples_ok       ', r.stars, r.take.pts, r.text.replace(/\s+/g, ' ').slice(0, 90));
  r = await run(WAV('eggs_no_s.wav'), 'egg', async r => { ok(/Can you count it\?/.test(r.text) && /eggs/.test(r.text), 'eggs_no_s：要問 Can you count it?：' + r.text); ok(r.stars !== '3 顆星', 'eggs_no_s：不該三顆星'); });
  console.log('eggs_no_s       ', r.stars, r.take.pts, r.text.replace(/\s+/g, ' ').slice(0, 90));
  r = await run(WAV('cake_extra_s.wav'), 'cake', async r => { ok(/Can you count it\?/.test(r.text) && /不用加 s/.test(r.text), 'cake_extra_s：要說不用加 s：' + r.text); ok(r.stars !== '3 顆星', 'cake_extra_s：不該三顆星'); });
  console.log('cake_extra_s    ', r.stars, r.take.pts, r.text.replace(/\s+/g, ' ').slice(0, 90));
  r = await run(WAV('apples_no_some.wav'), 'apple', async r => { ok(/少了 some/.test(r.text), 'apples_no_some：要說少了 some：' + r.text); });
  console.log('apples_no_some  ', r.stars, r.take.pts, r.text.replace(/\s+/g, ' ').slice(0, 90));
  r = await run(WAV('noodles_not_eggs.wav'), 'egg', async r => { ok(/noodles/.test(r.text) && /你選的是 eggs/.test(r.text), 'noodles_not_eggs：要說聽起來像 noodles：' + r.text); });
  console.log('noodles_not_eggs', r.stars, r.take.pts, r.text.replace(/\s+/g, ' ').slice(0, 90));
  r = await run(WAV('rice_r_w.wav'), 'rice', async r => { ok(r.bad.includes('r') && /rice 開頭的 r 聽起來像 w/.test(r.text), 'rice_r_w：要標出 rice 開頭的 r：' + JSON.stringify(r.bad) + r.text); ok(r.stars === '2 顆星', 'rice_r_w：有紅字最多兩顆星，實際 ' + r.stars); });
  console.log('rice_r_w        ', r.stars, r.take.pts, r.text.replace(/\s+/g, ' ').slice(0, 110));
  r = await run(silence(), 'cake', async r => { ok(/沒有聽到聲音/.test(r.text) && r.stars === '0 顆星', '沒有聲音：' + r.stars + r.text); });
  console.log('silence         ', r.stars, r.text.replace(/\s+/g, ' ').slice(0, 60));
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('ALL OK  record.html 逐音回饋');
})();
