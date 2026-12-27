/* 再練一次（boost.html）：貼上 Wordwall 結果 → 自動挑出錯最多的字 → 聽聲音戳破氣球
 *   115.12.27：刺破的效果、戳錯的字會再出現、都熟悉才結束、最多 1 分鐘
 *   倉庫根目錄開 python3 -m http.server 8791 之後：NODE_PATH=$(npm root -g) node diwali-party/tests/boost.js [存畫面的資料夾]
 * 貼上的字是照 Wordwall 結果頁「Results by question」的樣子自己打的（題號、中文、答對人數、答錯人數）。 */
const { chromium } = require('playwright');
const B = process.env.DP_URL || 'http://localhost:8791/diwali-party/', OUT = process.argv[2];
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } else console.log('ok  ', m); };
const PASTE = 'Question\tCorrect\tIncorrect\n1\t\n米飯\t5\t1\n2\t\n奶油\t2\t4\n3\t\n蛋\t6\t0\n4\t\n漢堡\t4\t2\n5\t\n蛋糕\t6\t0\n6\t\n蘋果\t3\t3\n7\t\n麵\t5\t1\n8\t\n魚\t1\t5\n9\t\n水餃\t4\t2\n10\t\n雞肉\t6\t0\n';
const fit = p => p.evaluate(() => document.scrollingElement.scrollHeight <= innerHeight + 1 && document.scrollingElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('main:not([hidden]) *')].every(e => { const r = e.getBoundingClientRect(); return !r.width || (r.bottom <= innerHeight + 2 && r.right <= innerWidth + 2); }));
const st = p => p.evaluate(() => BOOST.state());
const pop = async (p, id) => { await p.click('.bl[data-id="' + id + '"]', { force: true }); };
const nextRound = async (p, turn) => { await p.waitForFunction(t => { const s = BOOST.state(); return s.over || s.turn > t; }, turn, { timeout: 5000 }); await p.waitForTimeout(60); };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  for (const [w, h, n] of [[1288, 622, '筆電'], [1024, 690, 'iPad 橫'], [768, 950, 'iPad 直'], [1288, 558, '簡報裡']]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: n === 'iPad 橫' ? 'reduce' : 'no-preference' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { try { localStorage.setItem('dp.bgm', 'off'); } catch (e) { } });
    await p.goto(B + 'boost.html', { waitUntil: 'load' }); await p.waitForTimeout(500);
    ok(await fit(p), n + '：選字那一頁一個畫面看完');
    ok(await p.isDisabled('#start'), n + '：還沒選字不能開始');
    await p.fill('#paste', PASTE); await p.waitForTimeout(200);
    const s0 = await p.evaluate(() => ({ sel: BOOST.state().sel, msg: document.getElementById('pmsg').textContent, tags: [...document.querySelectorAll('.w em:not([hidden])')].map(e => e.parentNode.dataset.id + e.textContent).join(' '), qr: !!document.querySelector('#qr img,#qr canvas') }));
    if (n === '筆電') {
      ok(JSON.stringify(s0.sel) === JSON.stringify(['fish', 'cream', 'apple']), '貼上以後照答錯人數挑出前三個：' + s0.sel.join(','));
      ok(/讀到 10 題/.test(s0.msg) && /fish錯 5 人/.test(s0.tags) && !/egg/.test(s0.tags), '每個字標出錯幾人，沒人錯的不標：' + s0.tags); ok(s0.qr, '有給平板掃的 QR code');
      ok(await p.evaluate((P) => { const t = document.getElementById('paste'); t.value = '米飯 1 5\n奶油 2 4\n蛋 3 3\n漢堡 3 3\n蛋糕 6 0'; t.dispatchEvent(new Event('input')); const a = BOOST.state().sel.join(','); t.value = P; t.dispatchEvent(new Event('input')); return a === 'rice,cream,egg,hamburger' && BOOST.state().sel.join(',') === 'fish,cream,apple'; }, PASTE), '第三名同分的一起選（最多四個）');
      ok(await p.evaluate(() => { const r = BOOST.parse('1 米飯 0 1\n3 蛋 2 4\n5 蛋糕 6 0'); return r.egg.no === 4 && r.cake.no === 0 && r.rice.no === 1; }), '「蛋」和「蛋糕」不會讀混');
    }
    ok(await fit(p), n + '：貼上以後還是一個畫面');
    if (OUT) await p.screenshot({ path: OUT + '/boost-setup-' + w + '.png' });
    await p.click('#start'); await p.waitForSelector('#play:not([hidden])'); await p.waitForTimeout(600);
    ok(/#w=fish,cream,apple$/.test(p.url()), n + '：遊戲的字寫在網址裡');
    ok(await fit(p), n + '：遊戲一個畫面看完'); if (OUT) await p.screenshot({ path: OUT + '/boost-play-' + w + '.png' });
    ok(await p.evaluate(() => { const a = document.querySelector('.ask').getBoundingClientRect(), c = document.getElementById('cheer').getBoundingClientRect(); return [...document.querySelectorAll('.bl')].every(e => { const r = e.getBoundingClientRect(); return r.top >= a.bottom - 2 && r.bottom <= c.top + 14 && r.width >= 90; }); }), n + '：氣球不蓋到上面的英文字，也不壓到下面那一行');
    ok(await p.evaluate(() => !document.querySelector('#done:not([hidden])') && document.querySelectorAll('#fx>*').length === 0), n + '：還沒戳以前畫面上沒有殘留的特效');
    let s = await st(p);
    ok(s.secs >= 58 && s.secs <= 60 && /^(5[89]|60)$/.test(await p.textContent('#secs')), n + '：一開始倒數 60 秒');

    /* 刺破的那一下：針、碎片、POP!、掉出來的食物（「減少動態」的裝置也要有） */
    await pop(p, s.cur); await p.waitForTimeout(170);
    const fx = await p.evaluate(() => ({ pin: document.querySelectorAll('#fx .pin').length, shard: document.querySelectorAll('#fx .shard').length, txt: (document.querySelector('#fx .poptxt') || {}).textContent, food: !!document.querySelector('#fx .dropfood svg'), popped: !!document.querySelector('.bl.pop'), away: document.querySelectorAll('.bl.away').length, anim: (() => { const e = document.querySelector('#fx .shard'); return e ? getComputedStyle(e).animationName : ''; })() }));
    ok(fx.pin === 1 && fx.shard >= 12 && fx.txt === 'POP!' && fx.food && fx.popped && fx.away === 2 && fx.anim === 'shard', n + '：戳對＝針刺下去、氣球爆開（碎片 ' + fx.shard + ' 片、POP!、食物掉出來），另外兩顆飄走');
    if (OUT) await p.screenshot({ path: OUT + '/boost-pop-' + w + '.png' });
    await nextRound(p, s.turn); await p.waitForTimeout(400);
    ok((await p.$$eval('#fx>*', x => x.length)) <= 20 && await fit(p), n + '：爆開以後畫面還是一個畫面');

    if (n === '筆電') {
      /* 第一題已經第一次就戳對：那個字一顆星 */
      const firstId = s.cur; s = await st(p);
      ok(s.need[firstId] === 1 && s.right === 1 && s.cur !== firstId, '第一次就戳對：那個字得一顆星，下一題換別的字');
      ok(await p.$$eval('.mc', x => x.length) === 3 && await p.$$eval('.mc i.on', x => x.length) === 1, '上面每個字兩顆星，拿到幾顆看得到');
      /* 戳錯：不加星、提示再聽一次；再戳對也不算，這個字隔一題再出現 */
      const missId = s.cur, wrongId = await p.evaluate(() => [...document.querySelectorAll('.bl')].map(x => x.dataset.id).find(id => id !== BOOST.state().cur));
      await pop(p, wrongId); await p.waitForTimeout(150);
      ok(/再聽一次/.test(await p.textContent('#cheer')) && (await st(p)).need[missId] === 2 && !(await p.$('.bl.pop')), '戳錯：氣球不破、提示再聽一次、不給星');
      await pop(p, missId); await p.waitForTimeout(200);
      ok((await st(p)).need[missId] === 2 && /等一下再來一次/.test(await p.textContent('#cheer')), '戳錯以後再戳對：這一題不算，這個字等一下再來');
      /* 之後全部第一次就戳對，記下出題順序 */
      const seq = [firstId, missId]; let guard = 0;
      for (;;) { const t = (await st(p)).turn; await nextRound(p, t); const x = await st(p); if (x.over) break; seq.push(x.cur); await pop(p, x.cur); if (++guard > 20) break; }
      await p.waitForSelector('#done:not([hidden])', { timeout: 4000 });
      const cnt = id => seq.filter(x => x === id).length, other = ['fish', 'cream', 'apple'].filter(x => x !== missId);
      ok(cnt(missId) === 3 && other.every(x => cnt(x) === 2) && seq.length === 7, '戳錯的字多出現一次（共 3 次），別的字各 2 次：' + seq.join(' '));
      ok(seq.every((x, i) => !i || x !== seq[i - 1]), '同一個字不會連著出');
      ok(seq.indexOf(missId, seq.indexOf(missId) + 1) - seq.indexOf(missId) === 2, '戳錯的字隔一題就再出現');
      ok(/全部熟悉了/.test(await p.textContent('#dttl')) && (await p.textContent('#dstars')) === '★★☆' && /用了 \d+ 秒/.test(await p.textContent('#dmsg')), '都熟悉才結束：' + (await p.textContent('#dttl')) + ' ' + (await p.textContent('#dmsg')));
      ok(await fit(p), '結束那一頁一個畫面'); if (OUT) await p.screenshot({ path: OUT + '/boost-done-' + w + '.png' });
      ok(await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('dp.boost.v1')); return o.done === true && o.mastered.length === 3 && o.left.length === 0 && o.secs >= 1 && o.secs <= 60; }), '結果記在這台裝置');

      /* 太久：滿 1 分鐘不管做到哪裡都結束，列出還要再練的字；「再練還沒熟的字」只練那幾個 */
      await p.click('#again'); await p.waitForSelector('#play:not([hidden])'); await p.waitForTimeout(400);
      let x = await st(p); const doneId = x.cur; await pop(p, x.cur); await nextRound(p, x.turn);
      /* 同一個字要第一次就戳對兩次：再輪到它時再戳對 */
      for (let i = 0; i < 6; i++) { x = await st(p); if (x.need[doneId] === 0) break; if (x.cur === doneId) { await pop(p, x.cur); await p.waitForTimeout(150); x = await st(p); break; } const wr = await p.evaluate(() => [...document.querySelectorAll('.bl')].map(e => e.dataset.id).find(id => id !== BOOST.state().cur)); await pop(p, wr); await p.waitForTimeout(80); await pop(p, x.cur); await nextRound(p, x.turn); }
      ok((await st(p)).need[doneId] === 0, '同一個字第一次就戳對兩次＝熟悉了');
      await p.evaluate(() => BOOST._skip(45200)); await p.waitForTimeout(350);
      ok(await p.evaluate(() => document.getElementById('clock').classList.contains('hot') && +document.getElementById('secs').textContent <= 15), '剩 15 秒以內，時間會變色');
      await p.evaluate(() => BOOST._skip(16000)); await p.waitForSelector('#done:not([hidden])', { timeout: 3000 });
      const left = ['fish', 'cream', 'apple'].filter(id => id !== doneId).map(id => ({ fish: 'fish', cream: 'ice cream', apple: 'apple' })[id]);
      const dl = await p.textContent('#dleft'), dm = await p.textContent('#dmsg');
      ok(/時間到/.test(await p.textContent('#dttl')) && left.every(e => dl.includes(e)) && !dl.includes(doneId) && dm.includes(doneId), '滿 1 分鐘就結束：' + dm + '｜' + dl);
      ok((await p.$$eval('#fx>*', x => x.length)) === 0, '結束的畫面沒有殘留的特效');
      ok(/再練還沒熟的字/.test(await p.textContent('#again')) && await fit(p), '時間到那一頁一個畫面，可以只再練還沒熟的字'); if (OUT) await p.screenshot({ path: OUT + '/boost-timeup-' + w + '.png' });
      ok(await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('dp.boost.v1')); return o.done === false && o.left.length === 2 && o.secs === 60; }), '時間到的結果也記下來（60 秒、還沒熟的兩個字）');
      await p.click('#again'); await p.waitForSelector('#play:not([hidden])'); await p.waitForTimeout(300);
      ok(JSON.stringify(Object.keys((await st(p)).need).sort()) === JSON.stringify(['fish', 'cream', 'apple'].filter(id => id !== doneId).sort()) && (await st(p)).secs >= 58, '再練：只有還沒熟的字，重新倒數 60 秒');
    }
    await c.close();
  }
  /* 掃 QR code 直接進來的平板：先看到「開始」，按了才出題（聲音才放得出來） */
  { const c = await b.newContext({ viewport: { width: 1024, height: 690 }, hasTouch: true }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { try { localStorage.setItem('dp.bgm', 'off'); } catch (e) { } });
    await p.goto(B + 'boost.html#w=cream,fish', { waitUntil: 'load' }); await p.waitForTimeout(500);
    ok(await p.isVisible('#ready') && /cream/.test(await p.textContent('#rttl')) && (await st(p)).over && await fit(p), '直接開遊戲網址：先看到要練的字和「▶ 開始」');
    if (OUT) await p.screenshot({ path: OUT + '/boost-ready.png' });
    await p.click('#go2'); await p.waitForSelector('#play:not([hidden])'); await p.waitForTimeout(300);
    const s = await st(p); ok(!s.over && s.left.length === 2 && await p.$$eval('.bl', x => x.length) === 3, '按開始才出題；只選兩個字也有三顆氣球');
    await c.close(); }
  /* 學生的平板：學生入口 2 號下面按「再練一次」進來（#s）。沒有老師的字 → 點和大螢幕一樣的字；練過（或掃過 QR）→ 直接是「開始」 */
  { const c = await b.newContext({ viewport: { width: 1024, height: 690 }, hasTouch: true }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { try { localStorage.setItem('dp.bgm', 'off'); if (!localStorage.getItem('dp.me')) localStorage.setItem('dp.me', '"1"'); } catch (e) { } });
    await p.goto(B + 'kids.html', { waitUntil: 'load' }); await p.waitForTimeout(500);
    ok(await p.isVisible('#g2b') && /再練一次/.test(await p.textContent('#g2b')) && await fit(p) && await p.evaluate(() => { const a = document.getElementById('g2').getBoundingClientRect(), b = document.getElementById('g2b').getBoundingClientRect(), c = document.getElementById('g3').getBoundingClientRect(); return b.top >= a.bottom - 1 && b.bottom <= c.bottom + 2 && b.height >= 30 && a.height >= 90; }), '學生入口：2 號 Wordwall 下面有「再練一次」，還是一個畫面');
    if (OUT) await p.screenshot({ path: OUT + '/boost-kids.png' });
    await Promise.all([p.waitForNavigation(), p.click('#g2b')]); await p.waitForTimeout(500);
    ok(/boost\.html#s$/.test(p.url()) && await p.isVisible('#setup') && await p.evaluate(() => document.body.classList.contains('stu') && getComputedStyle(document.getElementById('imp')).display === 'none' && getComputedStyle(document.getElementById('qr')).display === 'none') && /老師選了哪幾個字/.test(await p.textContent('#h2a')) && await fit(p), '學生按進來：只有十個字可以點（沒有貼上、QR code），說明是「點和大螢幕一樣的字」');
    if (OUT) await p.screenshot({ path: OUT + '/boost-stu-pick.png' });
    await p.click('.w[data-id=cream]'); await p.click('.w[data-id=fish]'); await p.click('#start'); await p.waitForSelector('#play:not([hidden])'); await p.waitForTimeout(300);
    ok((await st(p)).left.length === 2 && await p.evaluate(() => JSON.parse(localStorage.getItem('dp.boost.set')).w.join(',') === 'cream,fish'), '點好就開始；這台平板記住這次練哪幾個字');
    await p.goto(B + 'kids.html', { waitUntil: 'load' }); await p.waitForTimeout(300); await Promise.all([p.waitForNavigation(), p.click('#g2b')]); await p.waitForTimeout(400);
    ok(await p.isVisible('#ready') && /cream/.test(await p.textContent('#rttl')) && await p.isVisible('#chg'), '第二次按「再練一次」：直接是「▶ 開始」（同樣那幾個字），也可以換別的字');
    await p.click('#chg'); await p.waitForTimeout(200); ok(await p.isVisible('#setup') && await p.evaluate(() => document.body.classList.contains('stu')), '「換別的字」回到選字');
    await p.click('.w[data-id=apple]'); await p.click('#start'); await p.waitForSelector('#play:not([hidden])'); await p.evaluate(() => BOOST._skip(61000)); await p.waitForSelector('#done:not([hidden])');
    await p.click('#back'); await p.waitForTimeout(300); ok(await p.isVisible('#setup') && await p.evaluate(() => document.body.classList.contains('stu')) && /#s$/.test(p.url()), '學生玩完按「換別的字」還是學生的選字畫面');
    await p.goto(B + 'kids.html', { waitUntil: 'load' }); await p.waitForTimeout(400); ok(/還要練 3 個字/.test(await p.textContent('#sc2b')), '學生入口那一條標出結果：' + (await p.textContent('#sc2b')));
    await c.close(); }

  /* 老師放進錯最多的字的另外幾種方式：截圖、Excel／CSV、書籤 */
  { const fs = require('fs'), path = require('path'); const c = await b.newContext({ viewport: { width: 1288, height: 622 } }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { try { localStorage.setItem('dp.bgm', 'off'); } catch (e) { } });
    await p.goto(B + 'boost.html', { waitUntil: 'load' }); await p.waitForTimeout(400);
    ok(await p.isVisible('#pickf') && await p.isVisible('#bm') && await fit(p), '選字頁有「選截圖／Excel 檔」和書籤，還是一個畫面');
    /* 截圖：照 Wordwall 結果頁的樣子畫一張（藍色表頭 Question／Correct／Incorrect，下面每一列 題號 ▸ … 答對 答錯） */
    const mk = (scale, sorted) => p.evaluate(([k, sorted]) => { const okN = [5, 2, 6, 4, 6, 3, 5, 1, 4, 6], Wd = 1422 * k, cv = document.createElement('canvas'); cv.width = Wd; cv.height = 760 * k; const x = cv.getContext('2d'); x.scale(k, k); x.fillStyle = '#fff'; x.fillRect(0, 0, 1422, 760);
      x.fillStyle = '#3F91D6'; x.fillRect(0, 8, 1422, 60);                                     /* 上面的藍色橫幅 */
      x.fillStyle = '#fff'; x.font = 'bold 16px Arial'; x.fillText('We would love your quick feedback', 430, 44);
      x.fillStyle = '#3F91D6'; x.fillRect(80, 110, 1257, 27); x.fillStyle = '#fff'; x.font = 'bold 15px Arial'; x.fillText('Student', 249, 129); x.fillText('Submitted', 571, 129); x.fillText('Correct', 894, 129); x.fillText('Incorrect', 1065, 129); x.fillText('Time', 1244, 129);
      x.fillStyle = '#222'; x.font = '15px Arial'; x.fillText('test', 264, 156); x.fillText('3', 916, 156); x.fillText('7', 1093, 156);
      x.font = 'bold 17px Arial'; x.fillText('Results by question', 80, 215);
      x.fillStyle = '#3F91D6'; x.fillRect(80, 240, 1257, 27); x.fillStyle = '#fff'; x.font = 'bold 15px Arial'; x.fillText('Question', 529, 259); x.fillText('Correct', 921, 259); x.fillText('Incorrect', 1175, 259);
      let order = okN.map((v, i) => i); if (sorted) order.sort((a, b) => okN[a] - okN[b] || a - b);
      order.forEach((q, r) => { const y = 267 + r * 48; x.fillStyle = r % 2 ? '#E5E5E5' : '#EFEFEF'; x.fillRect(80, y, 1257, 48); x.fillStyle = '#222'; x.font = '15px Arial'; x.fillText(String(q + 1), q + 1 > 9 ? 175 : 179, y + 30);
        x.beginPath(); x.moveTo(199, y + 20); x.lineTo(205, y + 25); x.lineTo(199, y + 30); x.fill();
        x.fillStyle = ['#C9B38A', '#8FB56A', '#D08A4A'][q % 3]; x.fillRect(512, y + 4, 60, 40); x.fillStyle = '#222'; x.fillText(['米飯', '奶油', '蛋', '漢堡', '蛋糕', '蘋果', '麵', '魚', '水餃', '雞肉'][q], 584, y + 30);
        x.fillText(String(okN[q]), 943, y + 30); x.fillText(String(6 - okN[q]), 1202, y + 30); });
      return cv.toDataURL('image/png').split(',')[1]; }, [scale, sorted]);
    const want = { rice: 1, cream: 4, hamburger: 2, apple: 3, noodle: 1, fish: 5, dumpling: 2 };
    for (const [k, sorted, nm] of [[1, false, '原尺寸'], [1.5, false, '放大 1.5 倍'], [0.8, false, '縮小 0.8 倍'], [1, true, '照答對人數排序']]) {
      await p.setInputFiles('#file', { name: 'shot.png', mimeType: 'image/png', buffer: Buffer.from(await mk(k, sorted), 'base64') });
      await p.waitForFunction(() => /^msg (ok|bad)/.test(document.getElementById('pmsg').className), null, { timeout: 60000 });
      const w = await p.evaluate(() => BOOST.wrong()), sel = (await st(p)).sel, msg = await p.textContent('#pmsg');
      const right = JSON.stringify(Object.keys(w).sort().map(k2 => k2 + w[k2])) === JSON.stringify(Object.keys(want).sort().map(k2 => k2 + want[k2])) && sel.join(',') === 'fish,cream,apple' && /^截圖：讀到 10 題/.test(msg);
      /* 排序過的圖：題號要每一個都讀對才對得上；讀不齊時要明講、不可以給出錯的結果 */
      if (sorted) ok(right || /題號讀不齊.*SORT BY 選 Number/.test(msg), '截圖（' + nm + '）：對得上就照題號，題號讀不齊就請老師改回照題號排，不亂猜　' + msg.slice(0, 22));
      else ok(right, '截圖（' + nm + '）：讀出每一題答錯幾人，選出錯最多的三個字　' + msg.slice(0, 24) + ' ' + JSON.stringify(w));
      await p.evaluate(() => { document.getElementById('pmsg').className = 'msg'; }); }
    if (OUT) await p.screenshot({ path: OUT + '/boost-shot.png' });
    await p.setInputFiles('#file', { name: 'x.png', mimeType: 'image/png', buffer: Buffer.from(await p.evaluate(() => { const c2 = document.createElement('canvas'); c2.width = 600; c2.height = 300; const x = c2.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 300); x.fillStyle = '#222'; x.font = '20px Arial'; x.fillText('hello 12 34', 40, 80); return c2.toDataURL('image/png').split(',')[1]; }), 'base64') });
    await p.waitForFunction(() => /bad/.test(document.getElementById('pmsg').className), null, { timeout: 20000 }); ok(/找不到.*藍色表頭/.test(await p.textContent('#pmsg')), '不是結果頁的圖：說找不到表頭，不亂猜');
    /* 真的 Wordwall 結果頁截圖（只在這台機器上有，不進倉庫） */
    const REAL = process.env.WW_SHOT || '/mnt/user-data/uploads/42a6af19-image.png';
    if (fs.existsSync(REAL)) { await p.setInputFiles('#file', REAL); await p.waitForFunction(() => /^msg (ok|bad)/.test(document.getElementById('pmsg').className), null, { timeout: 60000 }); const w = await p.evaluate(() => BOOST.wrong());
      ok(Object.keys(w).length === 9 && !('noodle' in w) && Object.keys(w).every(k2 => w[k2] === 1), '真的結果頁截圖：九個字各錯 1 人、noodles 沒有人錯　' + JSON.stringify(w)); } else console.log('（沒有真的截圖，略過）');
    /* Excel：每一題一列；每位學生一列（格子裡是學生選的字） */
    for (const f of ['by-question.xlsx', 'by-student.xlsx']) { await p.setInputFiles('#file', path.join(__dirname, 'fixtures', f)); await p.waitForFunction(() => /^msg (ok|bad)/.test(document.getElementById('pmsg').className) && /^(檔案|這個)/.test(document.getElementById('pmsg').textContent), null, { timeout: 20000 });
      const w = await p.evaluate(() => BOOST.wrong()); ok(w.fish === 5 && w.cream === 4 && w.apple === 3 && !w.egg && (await st(p)).sel.join(',') === 'fish,cream,apple', 'Excel（' + f + '）：' + JSON.stringify(w)); }
    await p.setInputFiles('#file', { name: 'r.csv', mimeType: 'text/csv', buffer: Buffer.from('\uFEFFQuestion,Correct,Incorrect\n"米飯",5,1\n"奶油",1,5\n"蛋",6,0\n"蛋糕",2,4\n"魚",3,3\n', 'utf8') });
    await p.waitForFunction(() => /^檔案：讀到 5 題/.test(document.getElementById('pmsg').textContent), null, { timeout: 20000 }); ok((await st(p)).sel.join(',') === 'cream,cake,fish', 'CSV 也可以：' + (await st(p)).sel.join(','));
    await p.setInputFiles('#file', { name: 'bad.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b\n1,2\n', 'utf8') }); await p.waitForFunction(() => /找不到每一題/.test(document.getElementById('pmsg').textContent), null, { timeout: 20000 }); ok(true, '看不懂的檔案：說找不到，不亂猜');
    /* 書籤：在 Wordwall 結果頁執行，只帶十個字的人數過來（不帶學生名字） */
    const bm = await p.getAttribute('#bm', 'href'); ok(/^javascript:/.test(bm), '書籤是一段可以拖到書籤列的程式');
    const p2 = await c.newPage(); await p2.setContent('<h2>Results by student</h2><table><tr><th>Student</th><th>Correct</th><th>Incorrect</th></tr><tr><td>王小明</td><td>3</td><td>7</td></tr></table><h2>Results by question</h2><table><tr><th></th><th>Question</th><th>Correct</th><th>Incorrect</th></tr>' + ['米飯', '奶油', '蛋', '漢堡', '蛋糕', '蘋果', '麵', '魚', '水餃', '雞肉'].map((z, i) => '<tr><td>' + (i + 1) + ' ▸</td><td><img alt="">' + z + '</td><td>' + [5, 2, 6, 4, 6, 3, 5, 1, 4, 6][i] + '</td><td>' + (6 - [5, 2, 6, 4, 6, 3, 5, 1, 4, 6][i]) + '</td></tr>').join('') + '</table>');
    const opened = await p2.evaluate(code => { let u = ''; window.open = x => { u = x; }; (0, eval)(decodeURIComponent(code.slice(11))); return u; }, bm);
    ok(/boost\.html#r=rice\.5\.1,cream\.2\.4,egg\.6\.0,hamburger\.4\.2,cake\.6\.0,apple\.3\.3,noodle\.5\.1,fish\.1\.5,dumpling\.4\.2,chicken\.6\.0$/.test(opened) && !/王小明|%E7%8E%8B/.test(opened), '書籤在結果頁算出每一題的人數，網址裡沒有學生名字：' + opened.replace(/^.*#/, '#'));
    await p.goto(opened, { waitUntil: 'load' }); await p.waitForTimeout(500); const w2 = await p.evaluate(() => BOOST.wrong());
    ok(w2.fish === 5 && w2.cream === 4 && (await st(p)).sel.join(',') === 'fish,cream,apple' && /^Wordwall 結果頁：讀到 10 題/.test(await p.textContent('#pmsg')) && !/#r=/.test(p.url()), '書籤帶過來：直接選好錯最多的三個字');
    await c.close(); }
  ok(!errs.length, '沒有頁面錯誤 ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(bad ? 'FAILED ' + bad : 'ALL OK  boost'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
