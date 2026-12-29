// 繳交主頁的測試：node submit/tests/test.js（要 Playwright；有 axe-core 會順便查無障礙）。不連網路服務，不送任何資料。
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
let pass = 0; const bad = [];
const check = (n, ok, d) => { if (ok) pass++; else { bad.push(n); console.log('  ✗ ' + n + (d === undefined ? '' : '\n      ' + JSON.stringify(d))); } };
const ROOT = path.join(__dirname, '..'), URL0 = 'file://' + ROOT + '/index.html';
const CFG = d => `window.HOME_CONFIG={unitName:"教務組",schoolName:"測試國民小學",term:"115 學年度第 1 學期",items:[
 {title:"校刊",sub:"運動會特刊",detail:"文稿、照片、得獎紀錄",deadline:"2026-12-31",url:"https://example.com/a/",color:"gold"},
 {title:"試卷繳交",sub:"期末評量",detail:"試卷、解答（Word 或 PDF）",deadline:"2027-01-05",url:"https://example.com/b/",color:"blue"},
 {title:"作業繳交",sub:"第2次作業抽查",detail:"放教務組桌上，再到網頁打勾",deadline:"2027-01-14",url:"https://example.com/c/",color:"green"},
 {title:"簿本訂購",sub:"115 下學期用",detail:"選班級、點品名就能送出",deadline:"${d}",url:"https://example.com/d/",action:"前往訂購",color:"rose"}]};`;
(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (q, o) => {
    o = o || {}; const ctx = await b.newContext({ viewport: o.vp || { width: 1280, height: 551 }, reducedMotion: o.rm || 'no-preference' }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/config.js', r => o.real ? r.continue() : r.fulfill({ contentType: 'text/javascript', body: CFG(o.d || '') }));
    await p.route('https://example.com/**', r => r.fulfill({ contentType: 'text/html', body: '<title>ok</title>到了' }));
    await p.goto(URL0 + (q || '')); await p.waitForTimeout(350); return p;
  };
  const rows = p => p.$$eval('.row', rs => rs.map(r => [r.querySelector('.title').textContent, r.querySelector('.date').textContent, r.querySelector('.left').textContent].join('|')));
  // 順序與天數
  let p = await open('?today=2026-12-29');
  check('依截止日排列，沒有日期的排在有日期的後面', (await rows(p)).join() === '校刊|12/31|還有 2 天,試卷繳交|1/5|還有 7 天,作業繳交|1/14|還有 16 天,簿本訂購|截止日|日期待公告', await rows(p));
  check('最近的一項是實心按鈕，只有一個', await p.$$eval('.row.is-next', e => e.length) === 1); await p.context().close();
  p = await open('?today=2027-01-04', { d: '2027-01-08' });
  check('過了的排最後；明天截止；有了日期就排進去', (await rows(p)).join() === '試卷繳交|1/5|明天截止,簿本訂購|1/8|還有 4 天,作業繳交|1/14|還有 10 天,校刊|12/31|已截止', await rows(p)); await p.context().close();
  p = await open('?today=2027-01-14'); check('當天寫今天截止', /作業繳交\|1\/14\|今天截止/.test((await rows(p))[0]), await rows(p)); await p.context().close();
  // 點下去
  p = await open('?today=2026-12-29&time=day');
  await p.click('.row >> nth=1'); await p.waitForTimeout(250);
  check('按下去：紙飛機起飛', await p.$$eval('.fly', e => e.length) === 1); await p.waitForURL('https://example.com/b/', { timeout: 3000 });
  check('打開那一項的網頁', true); await p.goBack(); await p.waitForTimeout(400);
  check('回來以後畫面正常，沒有留下飛機', await p.$$eval('.fly', e => e.length) === 0 && (await rows(p)).length === 4);
  const pos = () => p.$$eval('.plane', e => e.map(x => x.style.transform).join()); let a = await pos(); await p.waitForTimeout(400);
  check('四架紙飛機在飛', await p.$$eval('.plane', e => e.length) === 4 && a !== await pos());
  await p.waitForSelector('#say.on', { timeout: 6000 }); check('麻雀會說話', (await p.textContent('#say')).length > 3);
  await p.click('#calm'); a = await pos(); await p.waitForTimeout(400); check('「暫停動畫」停得住，並變成「播放動畫」', a === await pos() && await p.textContent('#calm') === '播放動畫');
  await p.reload(); await p.waitForTimeout(400); check('重新打開仍是停住', await p.textContent('#calm') === '播放動畫'); await p.click('#calm'); a = await pos(); await p.waitForTimeout(400); check('再按就動', a !== await pos()); await p.context().close();
  p = await open('', { rm: 'reduce' }); await p.click('.row >> nth=0'); await p.waitForURL('https://example.com/a/', { timeout: 1500 }); check('減少動態效果時直接打開，不等動畫', true); await p.context().close();
  // 一個畫面、字夠大
  for (const [w, h] of [[1280, 551], [1366, 650], [1366, 768], [1920, 1080], [1024, 768], [768, 1024], [820, 1100], [430, 860], [390, 760], [390, 664], [375, 553], [360, 640], [844, 390]]) for (const d of ['', '2027-01-08']) {
    p = await open('?today=2026-12-29&time=night', { vp: { width: w, height: h }, d });
    const m = await p.evaluate(() => { const q = [...document.querySelectorAll('.app span,.app b,.app p,.app button')].filter(e => e.offsetParent && e.textContent.trim() && !e.children.length); const A = document.getElementById('app'), P = document.querySelector('.panel').getBoundingClientRect(); return { v: Math.max(A.scrollHeight - A.clientHeight, document.documentElement.scrollHeight - innerHeight), x: document.documentElement.scrollWidth - innerWidth, min: Math.min(...q.map(e => parseFloat(getComputedStyle(e).fontSize))), panel: P.top >= 0 && P.bottom <= innerHeight, cut: [...document.querySelectorAll('.row')].some(r => r.scrollWidth > r.clientWidth + 1), hero: document.querySelector('.hero').getBoundingClientRect().bottom, stage: document.getElementById('stage').clientHeight, wrap: [...document.querySelectorAll('.title,.sub,.date,.panel-head > span')].filter(e => e.offsetParent && e.getBoundingClientRect().height > parseFloat(getComputedStyle(e).fontSize) * 2).map(e => e.textContent) }; });
    check(`${w}×${h}${d ? '（四項都有日期）' : ''}：一個畫面、字至少 ${w < 850 && h < 1000 ? 15 : 16}px`, m.v <= 1 && m.x <= 0 && m.panel && !m.cut && m.min >= (w === 844 ? 15 : 16) && m.stage > 50 && m.wrap.length === 0, m); await p.context().close();
  }
  // 正式設定檔
  p = await open('', { real: true }); const real = await p.evaluate(() => window.HOME_CONFIG.items.map(i => i.url)); check('正式設定：四項、都指到這個倉庫裡真的有的網頁', real.length === 4 && real.every(u => { const m = /^https:\/\/imacipadtw-lang\.github\.io\/teachers\/([\w-]+)\/$/.exec(u); return m && fs.existsSync(path.join(ROOT, '..', m[1], 'index.html')); }), real); await p.context().close();
  let axe = ''; for (const f of [path.join(ROOT, '../exam-papers/tests/node_modules/axe-core/axe.min.js')]) if (fs.existsSync(f)) axe = f;
  if (axe) for (const t of ['day', 'dusk', 'night']) for (const q of ['2026-12-29', '2027-01-20']) { p = await open('?today=' + q + '&time=' + t, { vp: { width: 1280, height: 800 } }); await p.addScriptTag({ path: axe }); const r = await p.evaluate(() => axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })); check('無障礙 ' + t + ' ' + q, r.violations.length === 0, r.violations.map(v => [v.id, v.nodes.slice(0, 2).map(n => n.target + ' ' + (n.any[0] || {}).message)])); await p.context().close(); }
  else console.log('（沒有 axe-core，略過無障礙）');
  check('沒有程式錯誤', errs.length === 0, errs);
  await b.close(); console.log(`繳交主頁測試：${pass} 項通過` + (bad.length ? `，${bad.length} 項沒過` : '，全部通過')); process.exit(bad.length ? 1 : 0);
})();
