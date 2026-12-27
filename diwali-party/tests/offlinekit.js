/* 離線版壓縮檔：按鈕 → 在瀏覽器裡包 ZIP → 解壓縮 → 逐檔和倉庫比對 → 用壓縮檔裡的 server.ps1（要 PWSH）與 server.pl（要 perl）開 localhost:28128 → 每一頁走一遍。
   用法（倉庫根目錄先開 python3 -m http.server 8791）：
     NODE_PATH=$(npm root -g) PWSH=/path/to/pwsh node diwali-party/tests/offlinekit.js
   沒有 PWSH（PowerShell 7，只用來在 Linux 上跑同一支 server.ps1）就只做到解壓縮比對，並說明沒有測到伺服器。
   名字一律用假名。Windows 內建的 PowerShell 5.1、Windows 的解壓縮與 SmartScreen 這裡測不到。 */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), cp = require('child_process'), http = require('http'), crypto = require('crypto');
const REPO = path.resolve(__dirname, '..', '..'), DEV = 'http://localhost:8791/diwali-party/', OUT = process.env.OFK_OUT || '/tmp/ofk', KITURL = 'http://localhost:28128/';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  ✗ ' + m); } else console.log('  ✓ ' + m); };
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const req = (p, h = {}, method = 'GET') => new Promise((res, rej) => { const r = http.request(KITURL.replace(/\/$/, '') + p, { method, headers: h }, x => { let n = 0; x.on('data', d => n += d.length); x.on('end', () => res({ s: x.statusCode, h: x.headers, n })); }); r.on('error', rej); r.setTimeout(15000, () => r.destroy(new Error('timeout'))); r.end(); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  /* 1 按鈕、視窗、下載 */
  console.log('1 下載');
  const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1288, height: 622 } }), pg = await ctx.newPage();
  await pg.goto(DEV + 'links.html');
  await pg.evaluate(() => { localStorage.setItem('lunchboxlab.names.v1', JSON.stringify({ 1: '測試甲', 2: '測試乙' })); localStorage.setItem('dp.links', JSON.stringify({ w: 'https://wordwall.net/play/1/2/3' })); });
  await pg.reload(); await pg.click('#ofk-pill');
  ok(await pg.isVisible('.ofk-box[role=dialog]'), '按「離線版」出現視窗');
  ok(await pg.evaluate(() => { const c = document.getElementById('ofk-set'); return !!c && c.checked === false; }), '帶走名字的勾選框預設不勾');
  await pg.keyboard.press('Escape'); ok(!(await pg.$('.ofk-back')), 'Esc 關掉');
  await pg.click('#ofk-pill'); await pg.check('#ofk-set');
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 240000 }), pg.click('#ofk-go')]);
  const zip = path.join(OUT, 'kit.zip'); await dl.saveAs(zip);
  ok(dl.suggestedFilename() === 'diwali-party-offline.zip', '檔名 diwali-party-offline.zip');
  await pg.waitForSelector('#ofk-msg.ok', { timeout: 20000 }); ok(true, '畫面寫「好了」：' + (await pg.textContent('#ofk-msg')).slice(0, 44));
  await ctx.close();
  /* 2 解壓縮、逐檔比對 */
  console.log('2 解壓縮與比對（' + Math.round(fs.statSync(zip).size / 1048576) + ' MB）');
  ok(cp.spawnSync('unzip', ['-tq', zip]).status === 0, 'unzip -t 通過');
  cp.execFileSync('unzip', ['-q', zip, '-d', path.join(OUT, 'x')]);
  const TOP = path.join(OUT, 'x', 'diwali-party-offline'), man = JSON.parse(fs.readFileSync(path.join(REPO, 'diwali-party', 'offline-zip.json'), 'utf8'));
  let diff = 0; for (const [f] of man.files) { const a = path.join(TOP, 'site', f); if (!fs.existsSync(a) || sha(a) !== sha(path.join(REPO, f))) { diff++; if (diff < 4) console.log('    不同：' + f); } }
  ok(diff === 0, man.files.length + ' 個網站檔案和倉庫逐一相同');
  for (const [src, dst] of man.kit) ok(fs.existsSync(path.join(TOP, dst)) && sha(path.join(TOP, dst)) === sha(path.join(REPO, 'diwali-party', src)), dst + ' 在壓縮檔裡');
  const rd = fs.readFileSync(path.join(TOP, 'README.txt'));
  ok(rd[0] === 0xEF && rd[1] === 0xBB && rd[2] === 0xBF && /\r\n/.test(rd.toString()) && /20\d\d\/\d\d\/\d\d \d\d:\d\d/.test(rd.toString()) && !/\{\{/.test(rd.toString()), 'README.txt：UTF-8 BOM、CRLF、寫了下載時間');
  const bat = fs.readFileSync(path.join(TOP, 'START.bat')); ok(/\r\n/.test(bat.toString()) && bat.every(c => c < 128), 'START.bat：CRLF、只有英數');
  const ps = fs.readFileSync(path.join(TOP, 'kit', 'server.ps1')); ok(ps[0] === 0xEF && ps[1] === 0xBB && ps[2] === 0xBF, 'server.ps1：UTF-8 BOM（PowerShell 5.1 才讀得懂中文）');
  const mac = fs.readFileSync(path.join(TOP, 'START-Mac.command')), macSt = fs.statSync(path.join(TOP, 'START-Mac.command'));
  ok(!/\r/.test(mac.toString()) && mac.every(c => c < 128) && /^#!\/bin\/bash\n/.test(mac.toString()), 'START-Mac.command：LF、只有英數、第一行是 #!/bin/bash');
  ok((macSt.mode & 0o111) === 0o111, 'START-Mac.command 解壓縮後可以執行（權限 ' + (macSt.mode & 0o777).toString(8) + '）');
  ok((fs.statSync(path.join(TOP, 'START.bat')).mode & 0o111) === 0 && (fs.statSync(path.join(TOP, 'site/diwali-party/index.html')).mode & 0o777) === 0o644, '其他檔案是一般權限（644）');
  ok(!/\r/.test(fs.readFileSync(path.join(TOP, 'kit', 'server.pl'), 'utf8')), 'server.pl：LF');
  ok(/測試甲/.test(fs.readFileSync(path.join(TOP, 'site/diwali-party/offline-settings.js'), 'utf8')), '勾了以後，設定檔帶著名字');
  /* 3 壓縮檔裡的伺服器 */
  let srv = null;
  const SERVERS = [];
  if (process.env.PWSH) SERVERS.push({ name: 'server.ps1（PowerShell 7，Linux）', cmd: process.env.PWSH, args: ['-NoProfile', '-File', path.join(TOP, 'kit', 'server.ps1'), '-NoBrowser'], cap: true });
  else console.log('  沒有 PWSH：Windows 的 server.ps1 沒有測');
  if (cp.spawnSync('perl', ['-v']).status === 0) SERVERS.push({ name: 'server.pl（Perl，Mac 用的那一支；這裡是 Linux 的 Perl）', cmd: 'perl', args: [path.join(TOP, 'kit', 'server.pl'), '-NoBrowser'], cap: false });
  for (const S of SERVERS) {
    console.log('3 ' + S.name);
    srv = cp.spawn(S.cmd, S.args, { env: Object.assign({}, process.env, { DOTNET_SYSTEM_GLOBALIZATION_INVARIANT: '1' }), stdio: 'ignore' });
    let up = false; for (let i = 0; i < 40 && !up; i++) { await sleep(500); try { up = (await req('/diwali-party/index.html')).s === 200; } catch (e) {} }
    ok(up, '啟動，入口頁 200');
    if (up) {
      let r = await req('/diwali-party/index.html'); ok(/text\/html/.test(r.h['content-type']), 'html 的類型');
      r = await req('/pron/ort-wasm-simd.wasm', {}, 'HEAD'); ok(r.h['content-type'] === 'application/wasm' && +r.h['content-length'] === fs.statSync(path.join(REPO, 'pron/ort-wasm-simd.wasm')).size, 'wasm 的類型與長度');
      const L = fs.statSync(path.join(REPO, 'diwali-party/video/boxy-hd.mp4')).size;
      r = await req('/diwali-party/video/boxy-hd.mp4', { Range: 'bytes=0-' });
      if (S.cap) ok(r.s === 206 && r.h['content-range'] === 'bytes 0-4194303/' + L && r.n === 4194304, '影片分段：一次 4 MB（' + r.h['content-range'] + '）');
      else ok(r.s === 206 && r.h['content-range'] === 'bytes 0-' + (L - 1) + '/' + L && r.n === L, '影片分段：從頭要到尾（' + r.h['content-range'] + '）');
      r = await req('/diwali-party/video/boxy-hd.mp4', { Range: 'bytes=100-299' }); ok(r.s === 206 && r.n === 200 && r.h['content-range'] === 'bytes 100-299/' + L, '影片中間一段');
      r = await req('/diwali-party/video/boxy-hd.mp4', { Range: 'bytes=' + (L - 180) + '-' }); ok(r.s === 206 && r.n === 180, '影片最後一段');
      r = await req('/diwali-party/video/boxy-hd.mp4', { Range: 'bytes=-100' }); ok(r.s === 206 && r.n === 100, '影片倒數 100 位元組');
      r = await req('/diwali-party/video/boxy-hd.mp4', { Range: 'bytes=999999999-' }); ok(r.s === 416, '超出範圍回 416');
      r = await req('/diwali-party/nope.html'); ok(r.s === 404, '沒有的檔案回 404');
      r = await req('/..%2f..%2f..%2f..%2fetc%2fpasswd'); ok(r.s === 404 || r.s === 400, '不能讀到資料夾外面（' + r.s + '）');
      r = await req('/diwali-party'); ok(r.s === 302 && r.h.location === '/diwali-party/', '資料夾補上斜線');
      /* 4 每一頁走一遍 */
      console.log('4 離線版裡每一頁');
      const c2 = await b.newContext({ viewport: { width: 1288, height: 622 } }), p2 = await c2.newPage(), fails = [], errs = [];
      p2.on('response', x => { if (x.url().startsWith(KITURL) && x.status() >= 400) fails.push(x.status() + ' ' + x.url().replace(KITURL, '')); });
      p2.on('requestfailed', x => { if (x.url().startsWith(KITURL) && !/\.mp4|\.mp3/.test(x.url())) fails.push('failed ' + x.url().replace(KITURL, '')); });
      p2.on('pageerror', e => errs.push(String(e).slice(0, 120)));
      await p2.goto(KITURL + 'diwali-party/index.html'); await sleep(1500);
      ok(await p2.evaluate(() => /測試乙/.test(localStorage.getItem('lunchboxlab.names.v1') || '')), '第一次開：名字放回這台電腦');
      ok(/^https:\/\/imacipadtw-lang\.github\.io\/teachers\/diwali-party\/kids\.html/.test(await p2.textContent('#kidurl')), 'QR code 給線上版的網址');
      ok(!(await p2.$('#ofk-pill')), '離線版裡沒有「離線版」按鈕');
      for (const u of ['diwali-party/class.html', 'diwali-party/kids.html', 'diwali-party/talk.html', 'diwali-party/talk.html?notes', 'diwali-party/script.html', 'diwali-party/plan.html', 'diwali-party/worksheet.html', 'diwali-party/song.html', 'diwali-party/boost.html', 'diwali-party/live.html', 'diwali-party/collect.html', 'diwali-party/links.html', 'diwali-party/padlet.html', 'lunch-box-lab/index.html', 'lunch-box-lab/index.html#speed', 'lunch-box-lab/book.html?p=2']) { await p2.goto(KITURL + u); await sleep(1300); }
      ok(await p2.evaluate(() => !!document.querySelector('canvas')), '立體繪本畫得出來（有 canvas）');
      const eng = p2.waitForResponse(x => /phones-en\.q8\.onnx/.test(x.url()), { timeout: 40000 }).then(x => x.status(), () => 0);
      await p2.goto(KITURL + 'diwali-party/record.html'); const st = await eng; ok(st === 200 || st === 206, '錄音站抓得到發音引擎的模型（' + st + '）'); await sleep(2500);
      const b4 = fails.filter(x => !/favicon\.ico/.test(x));
      ok(b4.length === 0, '沒有抓不到的檔案' + (b4.length ? '：' + b4.slice(0, 8).join('、') : '')); ok(errs.length === 0, '沒有程式錯誤' + (errs.length ? '：' + errs.slice(0, 3).join(' | ') : ''));
      await c2.close();
    }
    srv.kill(); await sleep(900);
  }
  if (!SERVERS.length) console.log('3、4 沒有 PWSH 也沒有 Perl：伺服器沒有測');
  /* 5 不用伺服器的開法（file://） */
  console.log('5 file://');
  const c3 = await b.newContext({ viewport: { width: 1288, height: 622 } }), p3 = await c3.newPage(), e3 = [];
  p3.on('pageerror', e => e3.push(String(e).slice(0, 120)));
  await p3.goto('file://' + path.join(TOP, 'OPEN-without-START.html')); await p3.click('a.go'); await sleep(900);
  ok(/site\/diwali-party\/index\.html/.test(p3.url()), 'OPEN-without-START.html 的按鈕開到入口頁');
  for (const u of ['class.html', 'kids.html', 'song.html', 'boost.html']) { await p3.goto('file://' + path.join(TOP, 'site/diwali-party', u)); await sleep(900); }
  await p3.goto('file://' + path.join(TOP, 'site/lunch-box-lab/index.html') + '#spin'); await sleep(900);
  ok(e3.length === 0, '上課簡報、學生入口、聽歌、再練一次、Lunch Box Lab 用檔案開沒有程式錯誤' + (e3.length ? '：' + e3.slice(0, 3).join(' | ') : ''));
  await c3.close();
  /* 6 按鈕在哪些頁、有沒有蓋到別的按鈕 */
  console.log('6 按鈕位置');
  const YES = ['index.html', 'links.html', 'plan.html', 'collect.html', 'live.html', 'padlet.html', 'boost.html', 'script.html', 'worksheet.html', 'talk.html?notes'], NO = ['talk.html?presenter', 'kids.html', 'record.html', 'song.html', 'class.html', 'talk.html', 'boost.html#s'];
  for (const vp of [{ width: 1288, height: 622 }, { width: 390, height: 800 }]) {
    const c4 = await b.newContext({ viewport: vp }), p4 = await c4.newPage();
    for (const u of YES) {
      await p4.goto(DEV + u); await sleep(700);
      const r = await p4.evaluate(() => { const p = document.getElementById('ofk-pill'); if (!p) return { none: 1 }; const q = p.getBoundingClientRect(), vis = getComputedStyle(p).display !== 'none' && q.width > 0;
        p.style.visibility = 'hidden'; const hit = []; for (const [x, y] of [[q.left + 3, q.top + 3], [q.right - 3, q.top + 3], [q.left + 3, q.bottom - 3], [q.right - 3, q.bottom - 3], [(q.left + q.right) / 2, (q.top + q.bottom) / 2]]) { const e = document.elementFromPoint(x, y), t = e && e.closest('button,a[href],input,select,textarea,summary,label,[role=button],[onclick],audio,video'); if (t) hit.push((t.id ? '#' + t.id : t.tagName) + ' ' + (t.textContent || '').trim().slice(0, 12)); }
        p.style.visibility = ''; return { vis, inside: q.left >= 0 && q.top >= 0 && q.right <= innerWidth && q.bottom <= innerHeight, hit: [...new Set(hit)] }; });
      ok(!r.none && r.vis && r.inside && r.hit.length === 0, vp.width + ' ' + u + (r.none ? '：沒有按鈕' : r.hit && r.hit.length ? '：蓋到 ' + r.hit.join('、') : !r.inside ? '：跑出畫面' : ''));
    }
    for (const u of NO) { await p4.goto(DEV + u); await sleep(500); const v = await p4.evaluate(() => { const p = document.getElementById('ofk-pill'); return !!p && getComputedStyle(p).display !== 'none'; }); ok(!v, vp.width + ' ' + u + ' 沒有按鈕（學生畫面、投影畫面）'); }
    await c4.close();
  }
  await b.close();
  console.log(bad ? '\n' + bad + ' 項沒過' : '\nALL OK');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
