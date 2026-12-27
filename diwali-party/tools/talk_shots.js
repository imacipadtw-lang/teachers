// 說課簡報用的畫面截圖：把上課會用到的每個畫面真的打開、操作到要說明的那一步，再截下來。
// 產生 diwali-party/talk-assets/shots/*.jpg（1920×1080）。頁面改了就重跑一次，再跑 python3 build.py。
//
//   cd 倉庫根目錄 && python3 -m http.server 8791 &
//   NODE_PATH=$(npm root -g) node diwali-party/tools/talk_shots.js            （全部）
//   NODE_PATH=$(npm root -g) node diwali-party/tools/talk_shots.js party speed （只重拍這幾張）
//
// 這台裝置沒有設定學生名字，所以畫面上只有座號（公開倉庫不放學生姓名）。
// 錄音站那一張要有一段「I want some rice.」的聲音當麥克風輸入：SAY_WAV=某個.wav（16 kHz 單聲道）；沒有就跳過那一張。
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8791', OUT = path.join(__dirname, '..', 'talk-assets', 'shots');
const WAV = process.env.SAY_WAV || '/tmp/reel/say.wav', only = process.argv.slice(2), want = n => !only.length || only.includes(n);
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const args = ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'];
  if (fs.existsSync(WAV)) args.push('--use-file-for-fake-audio-capture=' + WAV + '%noloop');
  const b = await chromium.launch({ args });
  const ctx = async seed => { const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, permissions: ['microphone'] }); await c.addInitScript(() => { try { localStorage.setItem('dp.bgm', 'off'); } catch (e) { } }); if (seed) await c.addInitScript(seed); return c; };
  const snap = async (p, name) => { await p.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 86 }); console.log('ok', name); };
  const me = () => { try { localStorage.setItem('dp.me', '"1"'); } catch (e) { } };

  if (want('me')) { const c = await ctx(), p = await c.newPage(); await p.goto(BASE + '/diwali-party/kids.html'); await wait(1200); await snap(p, 'me'); await c.close(); }

  if (want('kids')) {
    const c = await ctx(() => { try { localStorage.setItem('dp.me', '"1"'); localStorage.setItem('dp.book.v1', JSON.stringify({ page: 8 })); localStorage.setItem('dp.ww', JSON.stringify({ at: 1 })); localStorage.setItem('dp.song.v1', JSON.stringify({ right: 6, total: 8 })); localStorage.setItem('dp.rec.sum', JSON.stringify({ n: 3, stars: 9, max: 9 })); localStorage.setItem('lunchboxlab.v1', JSON.stringify({ party: { foods: ['rice', 'naan', 'cake'], at: Date.now() }, boxes: { rice: 2, cake: 3, egg: 1 } })); } catch (e) { } });
    const p = await c.newPage(); await p.goto(BASE + '/diwali-party/kids.html'); await wait(3200); await snap(p, 'kids'); await c.close();
  }

  if (want('book')) { const c = await ctx(me), p = await c.newPage(); await p.goto(BASE + '/lunch-box-lab/book.html?p=5'); await wait(3500); const op = await p.$('#go'); if (op) await op.click({ force: true }).catch(() => { }); await wait(7000); await snap(p, 'book'); await c.close(); }

  if (want('boost')) {
    const c = await ctx(me), p = await c.newPage();
    /* 示意資料：六個人裡，cream 錯 3 人、fish 錯 2 人、apple 錯 2 人 */
    await p.goto(BASE + '/diwali-party/boost.html#r=rice.6.0,cream.3.3,egg.5.1,hamburger.6.0,cake.6.0,apple.4.2,noodle.6.0,fish.4.2,dumpling.5.1,chicken.6.0'); await wait(1500); await snap(p, 'boost-setup');
    await p.click('#start'); await p.waitForSelector('#play:not([hidden])'); await wait(1500);
    const hit = async () => { const id = await p.evaluate(() => BOOST.state().cur); await p.click('.bl[data-id="' + id + '"]', { force: true }); };
    await hit(); await wait(2600); await snap(p, 'boost-play'); await c.close();
  }

  if (want('song')) {
    /* 這個測試用的瀏覽器不能播影片檔，所以把影片同一秒的那一格（ffmpeg 取出）放在影片的位置，再讓頁面走到那一題 */
    const T = 31.5, tmp = path.join(require('os').tmpdir(), 'talk-shot-song.jpg');
    require('child_process').execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(T), '-i', path.join(__dirname, '..', 'video', 'boxy-hd.mp4'), '-frames:v', '1', '-q:v', '3', tmp]);
    const frame = 'data:image/jpeg;base64,' + fs.readFileSync(tmp).toString('base64');
    const c = await ctx(me), p = await c.newPage(); await p.goto(BASE + '/diwali-party/song.html'); await wait(1500);
    await p.click('#gomute', { force: true }); await p.evaluate(() => SONGQUIZ.fake()); await p.evaluate(u => { const v = document.getElementById('vd'), im = new Image(); im.className = 'poster'; im.alt = ''; im.src = u; im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:1;border-radius:inherit'; v.parentNode.insertBefore(im, v.nextSibling); return im.decode ? im.decode().catch(() => { }) : null; }, frame);
    await p.evaluate(t => SONGQUIZ.seek(t), T); await wait(1200); await snap(p, 'song'); await c.close();
  }

  if (want('party') || want('record')) {
    const c = await ctx(me), p = await c.newPage(); await p.goto(BASE + '/lunch-box-lab/index.html#party'); await wait(1800);
    for (const w of ['rice', 'dumpling', 'naan']) { const hs = await p.$$('.pm-food'); for (const h of hs) { if ((await h.textContent()).toLowerCase().includes(w)) { await h.click({ force: true }); await wait(900); break; } } }
    await wait(1500); if (want('party')) await snap(p, 'party');
    await p.click('#pm-next', { force: true }); await wait(2200);
    if (want('record') && fs.existsSync(WAV)) {
      await Promise.all([p.waitForNavigation({ waitUntil: 'load', timeout: 20000 }).catch(() => { }), p.click('#pm-rec', { force: true })]); await wait(800);
      await p.waitForFunction(() => window.Pron && Pron.state && Pron.state.status === 'ready', null, { timeout: 90000 }).catch(() => console.log('發音引擎沒有準備好'));
      const mic = await p.$('.turn [data-a=rec], .turn .btn.mic'); if (mic) { await mic.click({ force: true }); await wait(3300); const stop = await p.$('.turn [data-a=rec].go, .turn .btn.mic.on, .turn [data-a=stop]'); if (stop) await stop.click({ force: true }); }
      await wait(6500); await snap(p, 'record');
    } else if (want('record')) console.log('skip record：沒有 SAY_WAV');
    await c.close();
  }

  if (want('speed')) {
    const c = await ctx(me), p = await c.newPage(); await p.addInitScript(() => { window.LBL_ROLL = true; });
    await p.goto(BASE + '/lunch-box-lab/index.html#speed'); await wait(2200);
    await p.click('#sr-draw', { force: true }); await wait(5900); await snap(p, 'speed'); await c.close();
  }
  await b.close(); console.log('done →', OUT);
})().catch(e => { console.error(e); process.exit(1); });
