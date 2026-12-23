/* 互學錄音站 record.html 的自動測試
 *   在倉庫根目錄：python3 -m http.server 8791 &
 *   node diwali-party/tests/record.js
 * 用 Chromium 的假麥克風（一直有聲音）＋假的語音辨識（說什麼由 window.__say 決定）。
 * 這一支測的是「沒有逐音回饋」時的兩條退路（網址加 ?pa=0 關掉 ../pron/）；逐音回饋本身測 tests/record-pa.js。
 * 檢查：評分規則、選 A 組 → ＋ 選食物 → 錄音 → 星星與回饋 → 重錄（第一次／最後分數）→ 播給另一組聽（同時算完成）→ 老師看結果；
 *       沒有語音辨識的瀏覽器改成只看音量；手機寬度不左右捲動。
 */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8791/diwali-party';
const fail = []; const ok = (c, m) => { if (!c) fail.push(m); };
const FAKE_SR = `window.__say='';window.SpeechRecognition=class{constructor(){this.lang='';}start(){this._t=setTimeout(()=>{const r=[{transcript:window.__say}];r.length=1;this.onresult&&this.onresult({results:[r]});},300);}
 stop(){setTimeout(()=>this.onend&&this.onend(),50);}abort(){this.stop();}};`;

// 假麥克風的聲音：3 秒、一直有聲音的 300 Hz 音（Chromium 預設的假聲音只有零星短嗶聲）
function toneWav() {
  const sr = 16000, n = sr * 3, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 300 * i / sr) * 0.3 * 32767), 44 + i * 2);
  const f = require('path').join(require('os').tmpdir(), 'dp-tone.wav'); require('fs').writeFileSync(f, buf); return f;
}
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + toneWav(), '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, permissions: ['microphone'] });
  await ctx.addInitScript(FAKE_SR);
  // 錄音鈕在錄音時會脈動，Playwright 要等它停下來才按；改成「減少動態」就不會脈動

  const p = await ctx.newPage(); await p.emulateMedia({ reducedMotion: 'reduce' }); const errs = [];
  p.on('pageerror', e => errs.push('' + e));
  await p.goto(BASE + '/record.html?pa=0', { waitUntil: 'networkidle' });

  // 1. 評分規則
  const r = await p.evaluate(() => { const F = Object.fromEntries(__rec.FOODS.map(f => [f.id, f]));
    const s = (t, id) => __rec.score([t], F[id]).pts;
    return { a: s('I want some apples', 'apple'), a1: s('I want some apple', 'apple'), rice: s('I want some rice', 'rice'), rices: s('I want some rices', 'rice'),
      none: s('', 'apple'), part: s('some apples', 'apple'), naan: s('I want some nan', 'naan'), other: __rec.scoreOne('I want some cake', F.apple).other && __rec.scoreOne('I want some cake', F.apple).other.id,
      fb: __rec.feedback(__rec.score(['I want some apple'], F.apple), F.apple, 'asr').t }; });
  ok(r.a === 100 && r.rice === 100 && r.naan === 100, '完整正確的句子應該 100 分：' + JSON.stringify(r));
  ok(r.a1 === 80 && r.rices === 80, '加 s 錯誤應該扣 20 分：' + JSON.stringify(r));
  ok(r.none === 0 && r.part === 75 && r.other === 'cake', '其他評分情況不對：' + JSON.stringify(r));
  ok(/Can you count it\?/.test(r.fb) && /apples/.test(r.fb), '少了 s 的回饋要問 Can you count it?：' + r.fb);

  // 2. 小組流程
  ok(await p.isDisabled('#add'), '還沒選組時 ＋ 應該不能按');
  await p.click('#tA');
  await p.click('#add'); await p.click('#grid [data-f="apple"]');
  ok(await p.textContent('.turn .sent') === 'I want some apples.', '選 apple 後句子應該是 I want some apples.');
  await p.evaluate(() => { window.__say = 'I want some apple'; });
  await p.click('.turn [data-a=rec]'); await p.waitForTimeout(1500); await p.click('.turn [data-a=rec]');
  await p.waitForSelector('.turn .res.show', { timeout: 8000 });
  let t = await p.textContent('.turn .res');
  ok(/錄了 1 次/.test(t) && /Can you count it/.test(t), '第一次錄音（少 s）應該提示 Can you count it：' + t);
  ok(await p.getAttribute('.turn .stars', 'aria-label') === '2 顆星', '80 分應該 2 顆星');
  ok(!(await p.isDisabled('.turn [data-a=me]')), '錄完應該能聽自己');
  await p.evaluate(() => { window.__say = 'I want some apples'; });
  await p.click('.turn [data-a=rec]'); await p.waitForTimeout(1200); await p.click('.turn [data-a=rec]');
  await p.waitForFunction(() => /錄了 2 次/.test(document.querySelector('.turn .res').textContent), null, { timeout: 8000 });
  ok(await p.getAttribute('.turn .stars', 'aria-label') === '3 顆星', '改對後應該 3 顆星');
  // 第二位：rice
  await p.click('#add'); await p.click('#grid [data-f="rice"]');
  await p.evaluate(() => { window.__say = 'I want some rice'; });
  await p.click('.turn[data-slot="2"] [data-a=rec]'); await p.waitForTimeout(1000); await p.click('.turn[data-slot="2"] [data-a=rec]');
  await p.waitForSelector('.turn[data-slot="2"] .res.show', { timeout: 8000 });
  await p.click('#playAll');
  ok(/完成 ✓/.test(await p.textContent('#status')) && /6 顆星（滿分 6）/.test(await p.textContent('#status')), 'Publish 後狀態不對：' + await p.textContent('#status'));
  // 重新整理後資料還在
  await p.reload({ waitUntil: 'networkidle' });
  ok((await p.$$('.turn')).length === 2, '重新整理後兩位的錄音應該還在');
  // 老師看結果
  await p.goto(BASE + '/record.html?pa=0#teacher'); await p.waitForTimeout(500);
  const tv = await p.textContent('#tvbody');
  ok(/80 分/.test(tv) && /100 分/.test(tv) && /A 組：完成/.test(tv), '老師畫面應該有第一次 80、最後 100、已發布：' + tv.slice(0, 200));
  ok((await p.$$('#tvbody .tbl tbody tr')).length === 2, '老師畫面應該有兩列');
  ok(errs.length === 0, '頁面錯誤：' + errs.join(' | '));

  // 3. 沒有語音辨識：只看音量
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, permissions: ['microphone'] });
  await c2.addInitScript('delete window.SpeechRecognition;delete window.webkitSpeechRecognition;window.webkitSpeechRecognition=undefined;window.SpeechRecognition=undefined;');
  const q = await c2.newPage(); await q.emulateMedia({ reducedMotion: 'reduce' }); const e2 = []; q.on('pageerror', e => e2.push('' + e));
  await q.goto(BASE + '/record.html?pa=0', { waitUntil: 'networkidle' });
  ok(/不能辨識英語/.test(await q.textContent('#mode')), '沒有辨識時要寫出只檢查有沒有說完整');
  await q.click('#tB'); await q.click('#add'); await q.click('#grid [data-f="samosa"]');
  await q.click('.turn [data-a=rec]'); await q.waitForTimeout(2200); await q.click('.turn [data-a=rec]');
  await q.waitForSelector('.turn .res.show', { timeout: 8000 });
  const t2 = await q.textContent('.turn .res');
  ok(/錄到了/.test(t2) && !/電腦聽到/.test(t2), '只看音量時應該回饋「錄到了」：' + t2);
  ok(await q.getAttribute('.turn .stars', 'aria-label') === '2 顆星', '只看音量、聲音夠長時應該 2 顆星');
  ok(await q.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, '手機寬度會左右捲動');
  ok(e2.length === 0, '頁面錯誤（無辨識）：' + e2.join(' | '));
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('ALL OK  record.html');
})();
