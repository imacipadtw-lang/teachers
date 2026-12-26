/* 立體繪本：打開以後八頁都有聲音檔、有英文字幕、有中文對照，沒有程式錯誤（115.12.26）
 *   node book-story.js      （自己開一個小網站）
 * 起因：115.12.26 把「找一找」的按鈕拿掉以後，book.js 還去找那顆按鈕，一翻頁就出錯——整本沒有聲音、沒有字幕，卻沒有測試發現。
 * 這裡用和 book.js 一樣的方法一格一格算（不等真的聲音播完），只看：每一頁說了幾句、每一句畫面上有沒有英文字、有沒有中文、左上角有沒有校徽和 HOME。 */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const DIR = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png' };
(async () => {
  const srv = http.createServer((r, s) => { const f = path.join(DIR, decodeURIComponent(r.url.split('?')[0])); if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = 'http://localhost:' + srv.address().port + '/book.html';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }), errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 640 } }); await p.route(/fonts\.g/, r => r.abort());
  p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
  await p.addInitScript(() => { try { localStorage.setItem('dp.me', '"1"'); } catch (e) { } });
  await p.goto(base, { timeout: 40000 }); await p.waitForFunction('window.BOOK&&BOOK.loaded', { timeout: 40000 });
  let bad = 0; const check = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
  check(await p.evaluate(() => { const h = document.getElementById('home'); return !!h && !!h.querySelector('img') && /HOME/.test(h.textContent) && /土城國小/.test(h.textContent); }), '左上角有校徽、© 土城國小和 HOME');
  check(await p.evaluate(() => !!document.querySelector('[data-bgm-btn]')), '有背景音樂的開關');
  await p.evaluate(() => { const B = BOOK.api; B.S.manual = true; BOOK.quick = true; window.step = s => { for (let i = 0; i < s * 20; i++) { B.update(0.05); BOOK.tick(); } }; window.fin = () => BOOK.V.dispatchEvent(new Event('ended'));
    window.story = () => { const o = []; let n = BOOK.log.length; for (let i = 0; i < 900 && !BOOK.ready; i++) { step(0.05); if (BOOK.log.length > n) { n = BOOK.log.length; const z = document.querySelector('#zhl'); o.push([BOOK.log[n - 1], [...document.querySelector('#sent').children].map(x => x.textContent).join(' ').trim(), z.hidden ? '' : z.textContent.trim()]); step(0.5); fin(); } } return o; }; });
  await p.evaluate(() => document.getElementById('go').click()); await p.waitForFunction(() => document.querySelector('#start').hidden, { timeout: 15000 });
  for (let pg = 0; pg < 8; pg++) {
    const o = await p.evaluate(pg => { if (pg) BOOK.api.goto(pg, true); BOOK.log.length = 0; return story(); }, pg);
    check(o.length > 0 && o.every(x => x[0] && x[1].length > 0), '第 ' + (pg + 1) + ' 頁：' + o.length + ' 句都有聲音檔和英文字幕（' + (o[0] ? o[0][1].slice(0, 40) : '沒有') + '）');
    check(o.some(x => /[\u4e00-\u9fff]/.test(x[2])), '第 ' + (pg + 1) + ' 頁：有中文對照');
  }
  check(!errs.length, '沒有程式錯誤 ' + errs.slice(0, 4).join(' ; '));
  await b.close(); srv.close(); console.log(bad ? 'FAILED ' + bad : 'book-story ok'); process.exit(bad ? 1 : 0);
})();
