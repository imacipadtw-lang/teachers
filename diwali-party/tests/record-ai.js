/* 錄音站（115.12.26 新版：AI 互學、不分組、字尾的 s 不判、開頭的 I 不誤判）的自動測試。
 *   在倉庫根目錄：python3 -m http.server 8791 &
 *   node diwali-party/tests/record-ai.js [只跑第幾個]
 * 假麥克風播 ../pron/tests/ 裡的合成語音（音素由我們指定，所以知道哪裡說錯）。 */
const { chromium } = require('playwright');
const path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8791/diwali-party';
const WAV = f => path.join(__dirname, '..', '..', 'pron', 'tests', f);
const fail = []; const ok = (c, m) => { if (!c) fail.push(m); };
async function run(wav, food) {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + wav + '%noloop', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, permissions: ['microphone'] });
  const p = await ctx.newPage(); await p.emulateMedia({ reducedMotion: 'reduce' }); const errs = []; p.on('pageerror', e => errs.push('' + e));
  await p.goto(BASE + '/record.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => /聽你的發音/.test(document.querySelector('#mode').textContent), null, { timeout: 90000 });
  await p.click('#add'); await p.click('#grid [data-f="' + food + '"]');
  await p.click('.turn [data-a=rec]'); await p.waitForTimeout(120);
  const t0 = await p.textContent('.turn [data-a=rec]'); await p.waitForTimeout(700); const t1 = await p.textContent('.turn [data-a=rec]');
  await p.waitForTimeout(2900); await p.click('.turn [data-a=rec]');
  await p.waitForSelector('.turn .res.show', { timeout: 60000 });
  const res = { prep: t0, go: t1, text: (await p.textContent('.turn .res')).replace(/\s+/g, ' '), stars: await p.getAttribute('.turn .stars', 'aria-label'),
    bad: await p.$$eval('.turn .pa .bad', a => a.map(x => x.textContent)), words: await p.$$eval('.turn .pa .w', a => a.map(x => x.textContent + (x.className.replace('w', '').trim() ? '[' + x.className.replace(/^w ?/, '') + ']' : ''))) };
  ok(errs.length === 0, path.basename(wav) + ' 頁面錯誤：' + errs.join(' | '));
  await b.close(); return res;
}
const CASES = [
  ['eggs_no_s.wav', 'egg', r => { ok(/預備/.test(r.prep) && /說完按我/.test(r.go), '按下去要先「預備…」再「說完按我」：' + r.prep + ' → ' + r.go);
    ok(r.stars === '3 顆星', 'I want some egg.（沒有 s）要照樣三顆星：' + r.stars + ' ' + r.text); ok(!/字尾|加 s|count it/i.test(r.text), '回饋不可以提 s：' + r.text); ok(r.bad.length === 0, '不可以有紅字：' + JSON.stringify(r.bad)); }],
  ['noodles_not_eggs.wav', 'egg', r => { ok(/noodles/.test(r.text) && /AI 聽到/.test(r.text), '說成別的食物要說 AI 聽到的像 noodles：' + r.text); ok(r.stars !== '3 顆星', '說成別的食物不能三顆星：' + r.stars); }],
  ['rice_r_w.wav', 'rice', r => { ok(/rice/.test(r.words.join(' ')), '要有 rice 的格子：' + r.words.join(' ')); ok(!/少了 I/.test(r.text), '不可以誤判少了 I：' + r.text); }]
];
(async () => {
  const only = process.argv[2] ? [CASES[+process.argv[2] - 1]] : CASES;
  for (const [w, f, chk] of only) { const r = await run(WAV(w), f); chk(r); console.log(w.padEnd(22), r.stars, '｜', r.words.join(' '), '｜', r.text.slice(0, 90)); }
  console.log(fail.length ? 'FAILED\n' + fail.join('\n') : 'ALL OK'); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
