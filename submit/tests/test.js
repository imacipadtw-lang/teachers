// 繳交主頁的測試：node submit/tests/test.js（要 Playwright；有 axe-core 會順便查無障礙）。不連網路服務，不送任何資料。
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
let pass = 0; const bad = [];
const check = (n, ok, d) => { if (ok) pass++; else { bad.push(n); console.log('  ✗ ' + n + (d === undefined ? '' : '\n      ' + JSON.stringify(d))); } };
const ROOT = path.join(__dirname, '..'), URL0 = 'file://' + ROOT + '/index.html';
const CFG = d => `window.HOME_CONFIG={unitName:"教務組",schoolName:"測試國民小學",term:"115 學年度第 1 學期",items:[
 {title:"校刊",sub:"運動會特刊",detail:"文稿、照片、得獎紀錄",deadline:"2026-12-31",url:"https://example.com/a/",color:"gold"},
 {title:"試卷繳交",sub:"期末評量",detail:"試卷、解答（Word 或 PDF）",deadline:"2027-01-05",url:"https://example.com/b/",color:"blue"},
 {title:"AI 自駕車",sub:"意願表繳交情形",detail:"查報名名單，可列印、存 Excel",deadline:"2027-01-05",url:"https://example.com/q/",action:"前往查詢",color:"violet"},
 {title:"作業繳交",sub:"第2次作業抽查",detail:"放在檔案室桌上，再到網頁打勾",deadline:"2027-01-14",url:"https://example.com/c/",color:"green"},
 {title:"簿本訂購",sub:"115(下)學期的簿本",detail:"訂的是下學期要用的，選班級就能送出",deadline:"${d}",url:"https://example.com/d/",action:"前往訂購",color:"rose"}]};`;
(async () => {
  const b = await chromium.launch(); const errs = [], hits = [];
  const open = async (q, o) => {
    o = o || {}; const ctx = await b.newContext({ viewport: o.vp || { width: 1280, height: 551 }, reducedMotion: o.rm || 'no-preference' }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/config.js', r => o.real ? r.continue() : r.fulfill({ contentType: 'text/javascript', body: CFG(o.d || '') }));
    await p.route('https://api.open-meteo.com/**', r => { hits.push(r.request().url()); return o.wx ? r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ current: { temperature_2m: o.wx[1], weather_code: o.wx[0] } }) }) : r.abort(); });
    await p.route('https://script.google.com/**', r => o.api ? r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(o.api(r.request().postData())) }) : r.abort());
    await p.route('https://example.com/**', r => r.fulfill({ contentType: 'text/html', body: '<title>ok</title>到了' }));
    await p.goto(URL0 + (q || '')); await p.waitForTimeout(350); return p;
  };
  const rows = p => p.$$eval('.row', rs => rs.map(r => [r.querySelector('.title').textContent, r.querySelector('.date').textContent, r.querySelector('.left').textContent].join('|')));
  // 順序與天數
  let p = await open('?today=2026-12-29');
  check('依截止日排列，沒有日期的排在有日期的後面', (await rows(p)).join() === '校刊|12/31|還有 2 天,試卷繳交|1/5|還有 7 天,AI 自駕車|1/5|還有 7 天,作業繳交|1/14|還有 16 天,簿本訂購|截止日|日期待公告', await rows(p));
  check('最近的一項是實心按鈕，只有一個', await p.$$eval('.row.is-next', e => e.length) === 1); await p.context().close();
  p = await open('?today=2027-01-04', { d: '2027-01-08' });
  check('過了的排最後；明天截止；有了日期就排進去', (await rows(p)).join() === '試卷繳交|1/5|明天截止,AI 自駕車|1/5|明天截止,簿本訂購|1/8|還有 4 天,作業繳交|1/14|還有 10 天,校刊|12/31|已截止', await rows(p)); await p.context().close();
  p = await open('?today=2027-01-14'); check('當天寫今天截止', /作業繳交\|1\/14\|今天截止/.test((await rows(p))[0]), await rows(p)); await p.context().close();
  // 點下去
  p = await open('?today=2026-12-29&time=day');
  await p.click('.row >> nth=1'); await p.waitForTimeout(250);
  check('按下去：紙飛機起飛', await p.$$eval('.fly', e => e.length) === 1); await p.waitForURL('https://example.com/b/', { timeout: 3000 });
  check('打開那一項的網頁', true); await p.goBack(); await p.waitForTimeout(400);
  check('回來以後畫面正常，沒有留下飛機', await p.$$eval('.fly', e => e.length) === 0 && (await rows(p)).length === 5);
  const pos = () => p.$$eval('.plane', e => e.map(x => x.style.transform).join()); let a = await pos(); await p.waitForTimeout(400);
  check('五架紙飛機在飛', await p.$$eval('.plane', e => e.length) === 5 && a !== await pos());
  await p.waitForSelector('#say.on', { timeout: 6000 }); check('麻雀會說話', (await p.textContent('#say')).length > 3);
  await p.click('#calm'); a = await pos(); await p.waitForTimeout(400); check('「暫停動畫」停得住，並變成「播放動畫」', a === await pos() && await p.textContent('#calm') === '播放動畫');
  await p.reload(); await p.waitForTimeout(400); check('重新打開仍是停住', await p.textContent('#calm') === '播放動畫'); await p.click('#calm'); a = await pos(); await p.waitForTimeout(400); check('再按就動', a !== await pos()); await p.context().close();
  p = await open('', { rm: 'reduce' }); await p.click('.row >> nth=0'); await p.waitForURL('https://example.com/a/', { timeout: 1500 }); check('減少動態效果時直接打開，不等動畫', true); await p.context().close();
  // 一個畫面、字夠大
  for (const [w, h] of [[1280, 551], [1366, 650], [1366, 768], [1920, 1080], [1024, 768], [768, 1024], [820, 1100], [430, 860], [390, 760], [390, 664], [375, 553], [360, 640], [844, 390]]) for (const d of ['', '2027-01-08']) {
    p = await open('?today=2026-12-29&time=night', { vp: { width: w, height: h }, d, wx: [1, 28] });
    const m = await p.evaluate(() => { const q = [...document.querySelectorAll('.app span,.app b,.app p,.app button')].filter(e => e.offsetParent && e.textContent.trim() && !e.children.length); const A = document.getElementById('app'), P = document.querySelector('.panel').getBoundingClientRect(); return { v: Math.max(A.scrollHeight - A.clientHeight, document.documentElement.scrollHeight - innerHeight), x: document.documentElement.scrollWidth - innerWidth, min: Math.min(...q.map(e => parseFloat(getComputedStyle(e).fontSize))), panel: P.top >= 0 && P.bottom <= innerHeight, cut: [...document.querySelectorAll('.row')].some(r => r.scrollWidth > r.clientWidth + 1), hero: document.querySelector('.hero').getBoundingClientRect().bottom, stage: document.getElementById('stage').clientHeight, wrap: [...document.querySelectorAll('.title,.sub,.date,.panel-head > span:not(.hd-r),#term,.look span,.tune span')].filter(e => e.offsetParent && e.getBoundingClientRect().height > parseFloat(getComputedStyle(e).fontSize) * 2).map(e => e.textContent) }; });
    check(`${w}×${h}${d ? '（五項都有日期）' : ''}：一個畫面、字至少 ${w < 850 && h < 1000 ? 15 : 16}px`, m.v <= 1 && m.x <= 0 && m.panel && !m.cut && m.min >= (w === 844 ? 15 : 16) && m.stage > 50 && m.wrap.length === 0, m); await p.context().close();
  }
  for (const [w, h] of [[1280, 551], [1920, 1080], [1024, 768], [768, 1024], [430, 860], [390, 664], [375, 553], [360, 640], [844, 390]]) { p = await open('?today=2026-12-29&time=day', { vp: { width: w, height: h }, wx: [1, 18] }); await p.waitForTimeout(150);
    const m = await p.evaluate(() => { const q = e => e.getBoundingClientRect(), k = q(document.getElementById('pwOpen')), txt = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }; const o = [...document.querySelectorAll('.brand b,.brand span,h1,.lead,.src,#calm,#admin,.row,.panel-head')].filter(e => e.offsetParent).map(e => [e.className || e.id || e.tagName, txt(e)]).filter(([, r]) => r.width && r.left < k.right - 1 && r.right > k.left + 1 && r.top < k.bottom - 1 && r.bottom > k.top + 1).map(x => x[0]); return { o, w: k.width, h: k.height, l: k.left, r: innerWidth - k.right, t: k.top, b: innerHeight - k.bottom }; });
    check(`${w}×${h}：「查密碼」看得到、沒有壓到別的字`, !m.o.length && m.w > 60 && m.h >= 29 && m.l >= 0 && m.r >= 0 && m.t >= 0 && m.b >= 0, m); await p.context().close(); }
  // 天空：時間、天氣
  const sky = async (q, o) => { const p = await open(q, o); await p.waitForTimeout(150); const r = await p.evaluate(() => { const s = document.documentElement, v = k => getComputedStyle(s).getPropertyValue(k).trim(), n = c => c.match(/[\d.]+/g).slice(0, 3).map(Number), vis = q => [...document.querySelectorAll(q)].some(e => getComputedStyle(e).display !== 'none'); return { a: n(v('--sky-a')), b: n(v('--sky-b')), ink: n(v('--hero-ink')), sub: n(v('--hero-sub')), time: s.dataset.time, wx: s.dataset.wx, sun: s.dataset.sun, rain: vis('.rain'), sunV: vis('.sun'), moon: vis('.moon'), stars: vis('.stars'), umb: vis('.umb'), mist: vis('.mist'), text: document.getElementById('wx').textContent, src: !document.getElementById('src').hidden, greet: document.getElementById('greet').textContent }; }); await p.context().close(); return r; };
  let k = await sky('?today=2026-12-29&clock=12:00&sky=clear'); check('中午：藍天、沒有夕陽', k.time === 'day' && k.a[2] > k.a[0] + 30 && !k.sunV && !k.rain, k);
  k = await sky('?today=2026-12-29&clock=16:50&sky=clear'); check('傍晚：橘色的天空、太陽往山邊落下', k.b[0] > k.b[2] + 60 && k.sunV && k.sun === 'set', k);
  k = await sky('?today=2026-06-21&clock=16:50&sky=clear'); check('夏天日落晚：同樣 16:50 天空還沒那麼橘', k.b[0] - k.b[2] < 80, k);
  k = await sky('?today=2026-12-29&clock=21:00&sky=clear'); check('晚上：月亮和星星', k.time === 'night' && k.moon && k.stars && /晚安/.test(k.greet), k);
  k = await sky('?today=2026-12-29&clock=21:00&sky=storm'); check('晚上打雷下雨：沒有月亮星星，麻雀和貓撐傘', k.rain && !k.moon && !k.stars && k.umb, k);
  k = await sky('?today=2026-12-29&clock=09:00', { wx: [61, 18.6] }); check('讀到天氣：下雨、氣溫、資料來源都顯示', k.wx === 'rain' && k.rain && k.text === '草屯現在 19°C，下雨。' && k.src, k);
  k = await sky('?today=2026-12-29&clock=09:00', { wx: [45, 15] }); check('起霧', k.mist && !k.rain, k);
  k = await sky('?today=2026-12-29&clock=09:00'); check('讀不到天氣：照樣跟著時間變，不顯示天氣也不出錯', k.wx === 'clear' && k.text === '' && !k.src && k.time === 'day', k);
  check('只向氣象網站要學校附近的天氣，沒有帶別的資料', hits.length > 0 && hits.every(h => /^https:\/\/api\.open-meteo\.com\/v1\/forecast\?latitude=23\.98&longitude=120\.73&current=temperature_2m,weather_code&timezone=Asia%2FTaipei$/.test(h)), hits.slice(0, 2));
  p = await open('?today=2026-12-29'); const low = await p.evaluate(() => { const L = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, R = (x, y) => { const a = L(x), b = L(y); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }, S = document.documentElement.style, n = k => S.getPropertyValue(k).match(/[\d.]+/g).slice(0, 3).map(Number), out = []; for (const wx of ['clear', 'cloudy', 'overcast', 'fog', 'rain', 'storm']) { Sky._set(wx); for (const [m, d] of [[12, 29], [6, 21], [3, 20]]) for (let t = 0; t < 1440; t += 5) { Sky.paint({ y: 2026, m, d, h: Math.floor(t / 60), i: t % 60 }); const r = Math.min(R(n('--hero-ink'), n('--sky-a')), R(n('--hero-ink'), n('--sky-b')), R(n('--hero-sub'), n('--sky-a')), R(n('--hero-sub'), n('--sky-b'))); if (r < 4.5) out.push([wx, m, t, +r.toFixed(2)]); } } return out; }); check('一整天每 5 分鐘 × 六種天氣 × 三個季節：標題的字都看得清楚（4.5 以上）', !low.length, low.slice(0, 8)); await p.context().close();
  p = await open('?today=2026-12-29', { wx: [3, 20], vp: { width: 390, height: 664 } }); check('資料來源在卡片裡，連到 Open-Meteo', await p.evaluate(() => { const a = document.querySelector('.panel-foot #src'); return !!a && a.offsetParent && a.href === 'https://open-meteo.com/' && /Open-Meteo\.com/.test(a.textContent); })); await p.context().close();
  // 輕音樂
  p = await open('?today=2026-12-29&time=day'); const tune = () => p.textContent('#tune'); const ac = () => p.evaluate(() => BGM._state());
  if (await tune() === '關掉音樂') { await p.click('#tune'); await p.waitForTimeout(900); }
  await p.click('#tune'); await p.waitForTimeout(1500); check('按「播放音樂」：音樂開始，按鈕變「關掉音樂」，麻雀冒音符', await tune() === '關掉音樂' && (await ac()).ac === 'running' && (await ac()).playing && await p.evaluate(() => document.documentElement.classList.contains('music')), [await tune(), await ac()]);
  await p.click('#tune'); await p.waitForTimeout(500); check('按「關掉音樂」：停下來', await tune() === '播放音樂' && !(await p.evaluate(() => BGM.on())), await tune());
  await p.reload(); await p.waitForTimeout(900); await p.click('.brand'); await p.waitForTimeout(700); check('關掉以後記得住，重新打開不會自己播', await tune() === '播放音樂' && !(await p.evaluate(() => BGM.on()))); await p.context().close();
  p = await open('?today=2026-12-29&time=day'); await p.click('.brand'); await p.waitForTimeout(1500); check('第一次打開：點一下畫面任何地方就有音樂', await tune() === '關掉音樂', await tune());
  const lv = await p.evaluate(async () => { const b = await BGM._render('home', 12), d = b.getChannelData(0); let m = 0, q = 0; for (const v of d) { m = Math.max(m, Math.abs(v)); q += v * v; } return { max: m, rms: Math.sqrt(q / d.length) }; }); check('音量：很輕、沒有破音', lv.max < .5 && lv.max > .02 && lv.rms < .1, lv); await p.context().close();
  // 下學期要用的東西：畫螢光筆提醒（右上角寫的是第 1 學期）
  p = await open('?today=2026-12-29'); const nx = await p.$$eval('.sub.nx', e => e.map(x => x.textContent)); check('只有下學期的簿本畫螢光筆', nx.join() === '115(下)學期的簿本', nx); await p.context().close();
  // 正式設定檔
  p = await open('', { real: true }); const real = await p.evaluate(() => window.HOME_CONFIG.items.map(i => i.url)); check('正式設定：五項（含 AI 自駕車查詢）、都指到這個倉庫裡真的有的網頁', real.length === 5 && real.some(u => /camp-list/.test(u)) && real.every(u => { const m = /^https:\/\/imacipadtw-lang\.github\.io\/teachers\/([\w-]+)\/$/.exec(u); return m && fs.existsSync(path.join(ROOT, '..', m[1], 'index.html')); }), real); await p.context().close();
  let axe = ''; for (const f of [path.join(ROOT, '../exam-papers/tests/node_modules/axe-core/axe.min.js')]) if (fs.existsSync(f)) axe = f;
  if (axe) for (const t of ['day', 'dusk', 'night']) for (const q of ['2026-12-29', '2027-01-20']) { p = await open('?today=' + q + '&time=' + t, { vp: { width: 1280, height: 800 } }); await p.addScriptTag({ path: axe }); const r = await p.evaluate(() => axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })); check('無障礙 ' + t + ' ' + q, r.violations.length === 0, r.violations.map(v => [v.id, v.nodes.slice(0, 2).map(n => n.target + ' ' + (n.any[0] || {}).message)])); await p.context().close(); }
  else console.log('（沒有 axe-core，略過無障礙）');
  check('沒有程式錯誤', errs.length === 0, errs);
  await b.close(); console.log(`繳交主頁測試：${pass} 項通過` + (bad.length ? `，${bad.length} 項沒過` : '，全部通過')); process.exit(bad.length ? 1 : 0);
})();
