'use strict';
{
const $ = s => document.querySelector(s);
const IDLE = 15 * 60 * 1000;            // 15 分鐘沒有操作就自動上鎖
let D = null, base = null, ops = [], view = null, ask = null, work = null, timer = 0, seen = 0;
const FAV = 'mp.fav';
let fav = new Set();
try { fav = new Set(JSON.parse(localStorage.getItem(FAV) || '[]')); } catch {}

/* ---------- 解密：密碼錯就解不開，網頁裡沒有任何可比對的密碼 ---------- */
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const KEY = 'mp.key';                    // 這台裝置記住的鑰匙：有它就不用輸入密碼，按「上鎖」會清掉
const kept = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
let link = (location.hash.match(/^#k=([\w-]{43})$/) || [])[1] || '';
if (link) history.replaceState(null, '', location.pathname + location.search);   // 專用連結的鑰匙不留在網址列
async function open(pw, saved, quiet) {
  const r = await fetch('data.enc.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('net');
  const e = await r.json();
  let ck = saved;
  if (!saved) {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.normalize('NFKC').trim()), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-512', salt: un64(e.salt), iterations: e.iter },
    raw, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  try { ck = MP.to64(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(e.wiv) }, key, un64(e.wrap))); }
  catch { throw new Error('pw'); }
  }
  let buf;
  try { buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(e.iv) },
    await crypto.subtle.importKey('raw', MP.u64(ck), 'AES-GCM', false, ['decrypt']), un64(e.data)); }
  catch { throw new Error('pw'); }
  if (!quiet) try { localStorage.setItem(KEY, ck); } catch {}
  const d = JSON.parse(new TextDecoder().decode(buf));
  try {                                   // 自動加入的新作品；讀不到就先不加，不影響原本的清單
    const n = await fetch('new.enc.json', { cache: 'no-cache' });
    if (n.ok && d.priv) await MP.addNew(d, await n.json());
  } catch {}
  return d;
}
$('#eye').onclick = () => {
  const show = $('#pw').type === 'password';
  $('#pw').type = show ? 'text' : 'password';
  $('#eye').textContent = show ? '隱藏' : '顯示';
  $('#eye').setAttribute('aria-pressed', show);
  $('#pw').focus();
};
$('#gate').onsubmit = async ev => {
  ev.preventDefault();
  const b = $('#go');
  b.disabled = true; $('#msg').textContent = '正在解鎖…';
  await new Promise(r => setTimeout(r, 30));
  try {
    const d = await open($('#pw').value);
    $('#pw').value = ''; $('#msg').textContent = '';
    await start(d);
  } catch (e) {
    $('#msg').textContent = e.message === 'pw' ? '密碼不對，再試一次。' : '讀不到資料，檢查網路後再試一次。';
    $('#pw').select();
  }
  b.disabled = false;
};
/* ---------- 開著的時候自動換成最新清單：回到這一頁、看完作品回來、每 5 分鐘 ---------- */
let asked = 0, mark = '';
const stamp = async () => (await Promise.all(['data.enc.json', 'new.enc.json'].map(async f => {
  const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok) throw new Error('net'); return r.text(); }))).join('\n');
const calm = d => D && base === d && kept() && !document.hidden && !work && !ask && !($('#cmd') && $('#cmd').value);   // 正在看作品、選項目、打指令時不動畫面
async function refresh() {
  const was = base;
  if (!calm(was) || Date.now() - asked < 20000) return;
  asked = Date.now();
  try {
    const s = await stamp(); if (s === mark) return;
    const first = !mark, d = await open('', kept(), true);
    if (!calm(was)) { asked = 0; return; }
    mark = s;
    const old = new Set(D.all.map(i => i.id));
    base = d; build();
    const n = D.all.filter(i => !old.has(i.id));
    if (first && !n.length) return;
    draw();
    if (n.length && $('#say').hidden) say(n.length === 1 ? `新加入「${n[0].t}」` : `新加入 ${n.length} 件`);
  } catch {}                              // 沒有網路：維持原本的清單，下次再看
}
setInterval(refresh, 5 * 60 * 1000);
document.addEventListener('visibilitychange', refresh);
addEventListener('pageshow', refresh);
function lock() {
  try { localStorage.removeItem(KEY); } catch {}
  D = base = view = ask = null; ops = []; mark = ''; clearInterval(timer);
  $('#app').replaceChildren(); $('#app').hidden = true;
  $('#gate').hidden = false; $('#pw').value = '';
  $('#pw').type = 'password'; $('#eye').textContent = '顯示';
  document.body.className = 'locked';
}
function build() {
  D = MP.build(base, ops);
  D.cats.forEach(c => c.g.forEach(g => g.i.forEach(i => { i.c = c; i.g = g.n; i.col = g.c || c.c; })));
  D.all = D.cats.flatMap(c => c.g.flatMap(g => g.i));
  if (view && view.cat && !view.cat.special) { const c = D.cats.find(c => c.x === view.cat.x); view = c ? { ...view, cat: c, tab: Math.min(view.tab, c.g.length) } : null; }
}
const idle = () => !kept() && Date.now() - seen > IDLE;      // 記住的裝置不會自動上鎖
async function start(d) {
  base = d; ops = await load(); build();
  $('#app').replaceChildren(foot());
  document.body.className = ''; $('#gate').hidden = true; $('#app').hidden = false;
  seen = Date.now();
  timer = setInterval(() => { if (idle()) lock(); }, 5000);
  history.replaceState({ v: null }, '');
  go(null, true);
}
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => {
  if (D && idle()) lock(); else seen = Date.now();
}, true);
document.addEventListener('visibilitychange', () => { if (D && !document.hidden && idle()) lock(); });
addEventListener('pageshow', e => { if (e.persisted && !kept()) lock(); });

/* ---------- 畫面 ---------- */
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k in n ? n[k] = v : n.setAttribute(k, v);
  n.append(...kids.filter(x => x != null));
  return n;
}
const LATEST = { n: '常用與最近', s: '加星號・剛更新', c: '#16233a', special: true };
const count = c => c.g.reduce((s, g) => s + g.i.length, 0);
const recent = () => D.all.filter(i => i.c.n !== '舊版備存').sort((a, b) => b.d.localeCompare(a.d)).slice(0, 24);

// view：null＝首頁；{cat, tab, page}；{q, page}。分類記在瀏覽紀錄裡，手機的「返回」可以用（只記編號，不記名稱）
function go(v, silent) {
  view = v; ask = null;
  if (!silent) history.pushState({ v: v && v.cat ? { c: v.cat === LATEST ? -1 : v.cat.x } : v && 'q' in v ? { q: 1 } : null }, '');
  draw();
}
addEventListener('popstate', e => {
  if (work) { closeWork(() => {}); return; }   // 按「返回」：回到剛才那一頁清單
  if (!D) return;
  ask = null;
  const v = e.state && e.state.v;
  view = v && 'c' in v ? { cat: v.c === -1 ? LATEST : D.cats.find(c => c.x === v.c), tab: v.c === -1 ? 0 : firstTab(D.cats.find(c => c.x === v.c)), page: 0 } : null;
  if (view && !view.cat) view = null;
  draw();
});

function draw() {
  if (!D) return;
  const app = $('#app');
  const q = view && 'q' in view;
  const cat = view && view.cat;
  const old = $('#q');
  const head = el('header', { className: cat ? 'in' : 'athome' });
  if (cat) head.style.setProperty('--c', cat.c);
  if (cat || q) head.append(el('button', { className: 'hb', onclick: () => go(null) }, '← 回主頁'));
  if (cat) head.append(el('h1', {}, cat.n, el('small', {}, cat.s)));
  else if (!q) head.append(el('h1', {}, '個人首頁', el('small', {}, `共 ${D.all.length} 件`)));
  head.append(el('div', { className: 'sp' }));
  // 搜尋框一直用同一個，注音輸入到一半才不會被打斷
  const box = old || el('input', { id: 'q', type: 'search', placeholder: '搜尋', 'aria-label': '搜尋名稱', autocomplete: 'off',
    oninput: () => {
      const s = $('#q').value.trim();
      if (!s) { if (view && 'q' in view) go(null); return; }
      if (view && 'q' in view) { view.q = s; view.page = 0; body(); } else go({ q: s, page: 0 });
    } });
  if (!q) box.value = '';
  if (!cat) {
    if (old && q) { // 原地換抬頭，不移動輸入框
      const h = old.parentElement;
      [...h.children].forEach(x => x !== old && x.remove());
      h.className = 'athome';
      old.before(el('button', { className: 'hb', onclick: () => go(null) }, '← 回主頁'));
      old.after(el('button', { className: 'hb', onclick: lock }, '上鎖'));
      return body();
    }
    head.append(box);
  }
  head.append(el('button', { className: 'hb', onclick: lock }, '上鎖'));
  $('header')?.remove(); $('main')?.remove(); app.prepend(head, el('main'));
  body();
}

function body() {
  const m = $('main');
  m.replaceChildren();
  if (ask) return drawAsk(m);
  if (!view) return home(m);
  let items, tabs = null, color = '#1f4e8c', showCat = false, les = null;
  if ('q' in view) {
    const f = x => MP.fold(MP.nk(x)), ws = f(view.q).split(/\s+/);       // 打繁體、簡體都找得到
    items = D.all.filter(i => { const s = f(`${i.t} ${i.c.n} ${i.g} ${i.k}`); return ws.every(w => s.includes(w)); });
    showCat = true;
  } else {
    const c = view.cat; color = c.c;
    if (c.board) {
      if (view.tab) { les = c.g[view.tab - 1]; color = les.c || c.c; }
      $('header').style.setProperty('--c', color);
      if (!les && c.g.length) return board(m, c);
    }
    if (c.special) {
      const f = D.all.filter(i => fav.has(i.id));
      tabs = [['最近更新', recent()], ['常用', f]];
      showCat = true;
    } else tabs = [['全部', c.g.flatMap(g => g.i)], ...c.g.map(g => [g.n, g.i])];
    items = tabs[view.tab][1];
  }
  m.style.setProperty('--c', color);
  if (tabs) m.append(el('div', { className: 'tabs' }, ...tabs.map(([n, l], k) =>
    el('button', { 'aria-pressed': k === view.tab, onclick: () => { view.tab = k; view.page = 0; body(); } }, les ? n : `${n} ${l.length}`)), les && les.s ? el('span', { className: 'u' }, les.s) : null));
  if (!items.length) {
    m.append(el('p', { className: 'empty' }, 'q' in view ? '找不到符合的名稱，換個字試試。' : !view.cat.special ? '這裡還沒有東西。可以在下面打「把 ○○ 移到這裡」。' : '還沒有常用項目。在任何一張卡片上按星號，就會收到這裡。'));
    return;
  }
  const big = les && !compact() && items.length <= 8;            // 一課的東西不多：卡片放大
  const list = el('div', { className: big ? 'list big' : 'list' });
  const pager = el('div', { className: 'pager' });
  m.append(list, pager);
  // 依畫面大小算出一頁放幾張，不用捲動
  const u = parseFloat(getComputedStyle(document.body).fontSize);
  const fit = () => {
    const w = list.clientWidth - 20, h = list.clientHeight - 16;
    const cols = big ? (w > u * 34 ? 2 : 1) : Math.max(1, Math.min(4, Math.floor((w + 10) / (u * 14.5 + 10))));
    const rows = Math.max(1, Math.floor((h + 10) / ((compact() ? u * 2.7 + 8 : u * 2.6 + 42) + 10)));
    return [cols, rows];
  };
  pager.hidden = true;
  let [cols, rows] = fit();
  if (items.length > cols * rows) { pager.hidden = false; pager.append(el('button', {}, '…')); [cols, rows] = fit(); pager.replaceChildren(); }
  const per = cols * rows, pages = Math.ceil(items.length / per);
  view.page = Math.min(view.page, pages - 1);
  const used = pages > 1 ? rows : Math.min(rows, Math.max(Math.ceil(items.length / cols), Math.min(rows, big ? 3 : 4)));
  list.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`;
  list.style.gridTemplateRows = `repeat(${used},minmax(0,1fr))`;
  list.append(...items.slice(view.page * per, (view.page + 1) * per).map(i => card(i, showCat)));
  if (pages > 1) {
    const mv = d => () => { view.page += d; body(); };
    pager.append(el('button', { disabled: view.page === 0, onclick: mv(-1) }, '上一頁'),
      el('span', {}, `${view.page + 1} / ${pages}`),
      el('button', { disabled: view.page === pages - 1, onclick: mv(1) }, '下一頁'));
  }
}

// 手機一頁放得少，直接從第一個小分類開始
const compact = () => matchMedia('(max-width:600px),(max-height:480px)').matches;
const firstTab = c => compact() && !(c && c.board) ? 1 : 0;

// 依課次分開的分類（清單裡 board:1）：一課一格，點進去只看那一課；小分類的 s 是單元名稱、c 是顏色
function board(m, c) {
  const w = el('div', { className: 'home board' });
  c.g.forEach((g, k) => {
    const b = el('button', { className: 'tile', onclick: () => go({ cat: c, tab: k + 1, page: 0 }) },
      el('span', { className: 'top' }, el('b', {}, g.n), el('span', { className: 'n' }, String(g.i.length))),
      g.s ? el('span', { className: 'u' }, g.s) : null,
      el('span', { className: 's' }, ...g.i.map(i => el('i', {}, i.t))));
    b.style.setProperty('--c', g.c || c.c);
    w.append(b);
  });
  m.append(w);
}

function home(m) {
  const g = el('div', { className: 'home' });
  for (const c of [LATEST, ...D.cats]) {
    const b = el('button', { className: 'tile', onclick: () => go({ cat: c, tab: c.special ? (fav.size ? 1 : 0) : firstTab(c), page: 0 }) },
      el('span', { className: 'top' }, el('b', {}, c.n), el('span', { className: 'n' }, String(c.special ? (fav.size || recent().length) : count(c)))),
      el('span', { className: 's' }, ...(c.special ? recent().slice(0, 3).map(i => i.t) : c.g.map(g => g.n)).map(t => el('i', {}, t))));
    b.style.setProperty('--c', c.c);
    g.append(b);
  }
  m.append(g);
}

/* ---------- 作品直接在主頁裡面打開，左上角固定有「回主頁」 ---------- */
const inside = u => { try { return new URL(u).origin === location.origin; } catch { return false; } };   // 別的網站不讓人嵌入，只能開新分頁
function openWork(t, url) {
  const f = el('iframe', { title: t, src: url });
  f.setAttribute('allow', 'microphone; camera; autoplay; fullscreen; clipboard-write; clipboard-read; web-share; screen-wake-lock');
  f.setAttribute('allowfullscreen', '');
  work = el('div', { id: 'work' },
    el('div', { className: 'bar' }, el('button', { className: 'hb', onclick: () => closeWork(() => D ? go(null) : 0) }, '← 回主頁'),
      el('b', {}, t), el('a', { className: 'hb', href: url, target: '_blank', rel: 'noopener noreferrer' }, '新分頁')), f);
  f.addEventListener('load', () => { try {
    const d = f.contentDocument;
    d.querySelectorAll('base[target]').forEach(b => b.removeAttribute('target'));
    for (const k of ['pointerdown', 'keydown']) d.addEventListener(k, () => { seen = Date.now(); }, true);
    d.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
      if (/^https?:/.test(a.href) && !inside(a.href)) { a.target = '_blank'; a.rel = 'noopener'; }
      else if (/^_(top|parent)$/i.test(a.target)) a.removeAttribute('target');
    }, true);
  } catch {} });
  document.body.append(work); $('#app').inert = true;
  history.pushState({ v: { w: 1 } }, '');
  f.focus();
}
function closeWork(then) {
  const w = work, f = w.querySelector('iframe');
  const end = () => { if (work !== w) return; work = null; w.remove(); $('#app').inert = false; if (!D) $('#pw').focus(); then(); refresh(); };
  let blank = false;
  f.addEventListener('load', () => { if (blank) end(); });
  try { blank = true; f.contentWindow.location.replace('about:blank'); } catch { end(); }   // 有還沒存的內容時，作品自己的提醒會先跳出來
}

/* ---------- 更改紀錄：用清單裡的鑰匙加密後存在這台裝置 ---------- */
const OPS = 'mp.ops';
async function load() {
  let s; try { s = localStorage.getItem(OPS); } catch {}
  if (!s || !base.k) return [];
  try { return await MP.unseal(base.k, s); } catch { return []; }
}
async function save() {
  try { ops.length ? localStorage.setItem(OPS, await MP.seal(base.k, ops)) : localStorage.removeItem(OPS); return true; } catch { return false; }
}
const rid = () => MP.to64(crypto.getRandomValues(new Uint8Array(9)));
const live = () => { const d = new Set(base.done || []); return ops.filter(b => !d.has(b.b)); };
async function commit(o, s, to) {
  ops = await load(); ops.push({ b: rid(), at: Date.now(), s, o });
  const kept = await save(); build(); ask = null;
  if (to) go(to()); else draw();
  say(s + (kept ? '' : '（這台裝置不讓網頁存資料，關掉就會不見）'), [['復原', undo], ['同步', sync]]);
}
async function undo() {
  ops = await load(); const l = live(), b = l[l.length - 1];
  if (!b) return say('沒有可以復原的更改。');
  ops = ops.filter(x => x !== b); await save(); build(); draw();
  say(`已復原：${b.s}`, l.length > 1 ? [['再復原', undo]] : []);
}

/* ---------- 指令框 ---------- */
function foot() {
  const i = el('input', { id: 'cmd', type: 'text', placeholder: '下指令：把 ○○ 移到 ○○', 'aria-label': '下指令', autocomplete: 'off', enterkeyhint: 'go' });
  i.setAttribute('autocorrect', 'off'); i.setAttribute('spellcheck', 'false');
  return el('form', { id: 'foot', onsubmit: e => { e.preventDefault(); run(i.value); } },
    el('div', { id: 'say', role: 'status', hidden: true }),
    el('div', { className: 'cmd' }, i, el('button', { className: 'hb', type: 'submit' }, '執行'), el('button', { className: 'hb q', type: 'button', 'aria-label': '指令的寫法', onclick: help }, '？')));
}
function say(t, btns = []) {
  const b = $('#say'); if (!b) return;
  const was = b.hidden; b.hidden = !t;
  b.replaceChildren(el('span', {}, t || ''), ...btns.map(([n, f]) => el('button', { type: 'button', onclick: f }, n)), el('button', { type: 'button', 'aria-label': '關閉訊息', onclick: () => say('') }, '✕'));
  if (was !== b.hidden && (view || ask)) body();
}
const done = () => { $('#cmd').value = ''; $('#cmd').blur(); };
const EX = ['把 ○○ 移到 △△', '把 ○○ 移到最前面', '把 ○○ 改名為 △△', '把 ○○ 加到常用', '隱藏 ○○', '看隱藏的', '新增小分類 ○○ 到 △△', '新增分類 ○○', '新增 名稱 網址 到 △△', '找 ○○', '復原', '同步'];
function help() {
  say('');
  pick('可以這樣寫（點一個，再把 ○○、△△ 換成名稱）', EX.map(t => ({ t, v: t })), v => {
    ask = null; draw();
    if (!/[○△]/.test(v)) return run(v);
    const c = $('#cmd'); c.value = v; c.focus(); const k = v.search(/○○|△△/); c.setSelectionRange(k, k + 2);
  });
}
// 請本人點選：multi＝可以選好幾個
function pick(title, opts, ok, multi, pre) { ask = { title, opts, ok, multi, on: new Set(pre ? opts : []), page: 0 }; if (view && 'q' in view) { view = null; draw(); } else body(); }
function drawAsk(m) {
  const a = ask, close = () => { ask = null; draw(); };
  m.style.setProperty('--c', '#1f4e8c');
  const list = el('div', { className: 'list ask' }), pager = el('div', { className: 'pager' });
  m.append(el('h2', { className: 'askh' }, a.title), list, pager);
  const yes = el('button', { className: 'yes', onclick: () => a.ok(a.opts.filter(o => a.on.has(o)).map(o => o.v)) });
  const mark = () => { yes.textContent = `確定（${a.on.size}）`; yes.disabled = !a.on.size; };
  pager.append(el('button', { className: 'no', onclick: close }, '取消'));
  const u = parseFloat(getComputedStyle(document.body).fontSize), h = Math.max(52, u * 2.9);
  const cols = Math.max(1, Math.min(4, Math.floor((list.clientWidth - 10) / (u * 13.5 + 10)))), rows = Math.max(1, Math.floor((list.clientHeight - 6) / (h + 10)));
  const per = cols * rows, pages = Math.ceil(a.opts.length / per); a.page = Math.min(a.page, pages - 1);
  list.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`; list.style.gridTemplateRows = `repeat(${rows},${h}px)`;
  list.append(...a.opts.slice(a.page * per, (a.page + 1) * per).map(o => {
    const b = el('button', { className: 'opt', title: o.t, onclick: () => {
      if (!a.multi) return a.ok(o.v);
      a.on.has(o) ? a.on.delete(o) : a.on.add(o); b.setAttribute('aria-pressed', a.on.has(o)); mark();
    } }, el('b', {}, o.t), o.s ? el('small', {}, o.s) : null);
    if (a.multi) b.setAttribute('aria-pressed', a.on.has(o));
    return b;
  }));
  if (pages > 1) {
    const mv = d => () => { a.page += d; body(); };
    pager.prepend(el('button', { disabled: !a.page, onclick: mv(-1), 'aria-label': '上一頁' }, '◀'), el('span', {}, `${a.page + 1} / ${pages}`), el('button', { disabled: a.page === pages - 1, onclick: mv(1), 'aria-label': '下一頁' }, '▶'));
  }
  if (a.multi) { mark(); pager.append(yes); }
}
const optI = i => ({ t: i.t, s: `${i.c.n}・${i.g}`, v: { i } });
const optC = c => ({ t: c.n, s: '大分類', v: { c } }), optG = z => ({ t: z.g.n, s: `${z.c.n} 的小分類`, v: { c: z.c, g: z.g } });
const nm = e => e.i ? e.i.t : e.g ? e.g.n : e.c.n;
const names = l => l.length === 1 ? `「${nm(l[0])}」` : `「${nm(l[0])}」等 ${l.length} 件`;
// 找出指令說的是哪幾個；不只一個可能、或只是有點像，就請本人點選
function who(x, verb, next, kinds = 'icg') {
  const w = MP.what(D, x), o = [...(kinds.includes('i') ? w.items.map(optI) : []), ...(kinds.includes('c') ? w.cats.map(optC) : []), ...(kinds.includes('g') ? w.groups.map(optG) : [])];
  if (!o.length) return say(`找不到「${x.replace(/^(?:所有|全部)的?/, '')}」。可以打名稱裡的一段字，或按右邊的「？」看寫法。`);
  if ((w.sure || w.all && !w.guess) && (o.length === 1 || w.many)) return next(o.map(z => z.v));
  const multi = !w.cats.length && !w.groups.length && verb !== '改名';
  say('');
  pick(w.guess ? `沒有完全一樣的名稱，要${verb}的是哪一個？` : `名稱有「${x}」的有 ${o.length} 個，要${verb}${multi ? '哪幾個' : '哪一個'}？`, o, v => { ask = null; next(multi ? v : [v]); }, multi, w.all && !w.guess);
}
function place(y, next) {
  const l = MP.where(D, y);
  if (l.length === 1) return next(l[0]);
  say('');
  const o = l.length ? l : D.cats.map(c => ({ c, g: null }));
  pick(l.length ? `「${y}」有 ${l.length} 個地方，要放哪裡？` : `沒有叫「${y}」的分類，要放哪裡？`, o.map(z => z.g ? optG(z) : optC(z.c)), v => { ask = null; next({ c: v.c, g: v.g || null }); });
}
const see = (x, g) => () => { const c = D.cats.find(c => c.x === x); return c ? { cat: c, tab: g ? c.g.findIndex(z => z.n === g) + 1 : firstTab(c), page: 0 } : null; };
const END = /^(?:的)?\s*(?:最)?(?:前面|上面|前|上|第一個|第一个|第1個|第1个|第一)$|^(?:的)?\s*最?(?:後面|后面|下面|後|后|底)$|^最(?:後|后)(?:一個|一个|面)?$|^置頂$|^置顶$/;
const isEnd = s => /[後后下底]/.test(s) ? 'l' : 'f';
const NEW = '新移入';

async function run(raw) {
  raw = raw.trim(); if (!raw || !D) return;
  if (/^MP1\./.test(raw)) {               // 另一台裝置的更改碼
    try {
      const b = await MP.unseal(base.k, raw); ops = await load();
      const have = new Set(ops.map(x => x.b)), n = b.filter(x => !have.has(x.b));
      ops = [...ops, ...n].sort((p, q) => p.at - q.at); await save(); build(); done(); go(null);
      return say(n.length ? `已帶入 ${n.length} 次更改。` : '這些更改這台已經有了。');
    } catch { return say('這串更改碼不完整，請重新複製一次。'); }
  }
  const p = MP.parse(raw);
  const mv = (x, y) => {
    const t = MP.nk(y).trim();
    if (/^(?:我的)?常用(?:的|項目|项目|裡|里)?$/.test(t)) return star(x, true);
    const rel = !END.test(t) && MP.nk(y).match(/^(.+?)\s*的?\s*(前面|後面|后面|之前|之後|之后|最前面|最後面|最后面|最前|最後|最后)$/);
    who(x, '移動', es => {
      const h = es[0];
      if (END.test(t)) {
        const e = isEnd(t);
        if (h.i) return end(es.map(z => ({ o: 'pos', id: z.i.id, p: e })), es, `已把${names(es)}移到最${e === 'f' ? '前' : '後'}面`, see(h.i.c.x, h.i.g), e);
        return end([h.g ? { o: 'gp', c: h.c.x, g: h.g.n, r: e } : { o: 'cp', c: h.c.x, r: e }], es, `已把「${nm(h)}」移到最${e === 'f' ? '前' : '後'}面`, h.g ? see(h.c.x, h.g.n) : () => null);
      }
      if (rel && !h.i) {
        const l = MP.where(D, rel[1]).filter(z => h.g ? z.g && z.c === h.c : !z.g), after = /[後后]/.test(rel[2]);
        if (l.length && (l[0].g || l[0].c) !== (h.g || h.c)) return end([h.g ? { o: 'gp', c: h.c.x, g: h.g.n, r: l[0].g.n, a: after } : { o: 'cp', c: h.c.x, r: l[0].c.x, a: after }], es, `已把「${nm(h)}」移到「${nm(l[0])}」${after ? '後' : '前'}面`, h.g ? see(h.c.x, h.g.n) : () => null);
      }
      const e = rel ? isEnd(rel[2]) : 'f';
      place(rel && h.i ? rel[1] : y, z => {
        if (h.g) return z.c === h.c ? say(`「${h.g.n}」已經在「${z.c.n}」裡。`) : end([{ o: 'gm', c: h.c.x, g: h.g.n, t: z.c.x }], es, `已把小分類「${h.g.n}」移到「${z.c.n}」`, see(z.c.x, h.g.n));
        if (h.c) return say('大分類不能放進別的分類裡；可以移動它裡面的項目或小分類。');
        const o = es.filter(q => z.g ? q.i.g !== z.g.n || q.i.c !== z.c : q.i.c !== z.c);
        if (!o.length) return say(`${names(es)}已經在「${z.g ? z.g.n : z.c.n}」裡。`);
        const g = z.g ? z.g.n : NEW;
        end(o.map(q => ({ o: 'mv', id: q.i.id, c: z.c.x, g, p: e })), o, `已把${names(o)}移到「${z.c.n}・${g}」`, see(z.c.x, g), e);
      });
    }, );
  };
  const end = (o, es, s, to, e) => { done(); return commit(e === 'f' ? o.reverse() : o, s, to); };
  const star = (x, on) => who(x, on ? '加到常用' : '從常用拿掉', es => {
    es.forEach(z => on ? fav.add(z.i.id) : fav.delete(z.i.id));
    try { localStorage.setItem(FAV, JSON.stringify([...fav])); } catch {}
    done(); go({ cat: LATEST, tab: 1, page: 0 }); say(on ? `已把${names(es)}加到常用（只在這台裝置）。` : `已把${names(es)}從常用拿掉。`);
  }, 'i');
  // 句子有好幾個斷點時，選名稱對得上的那一個
  const best = t => t.map(([x, y]) => [x.replace(/\s*[從从].+$/, '') || x, y]).find(([x]) => { const w = MP.what(D, x); return !w.guess && w.items.length + w.cats.length + w.groups.length; }) || t[0];
  switch (p.a) {
    case 'move': { const [x, y] = best(p.t); return mv(x, y); }
    case 'rename': {
      const [x, n] = best(p.t);
      if (n.length > 80) return say('名稱太長，請在 80 個字以內。');
      return who(x, '改名', ([h]) => {
        if (h.i) return end([{ o: 'rn', id: h.i.id, t: n }], 0, `已改名為「${n}」`, see(h.i.c.x, h.i.g));
        if (h.g ? h.c.g.some(g => g !== h.g && g.n === n) : D.cats.some(c => c !== h.c && c.n === n)) return say(`已經有叫「${n}」的分類了。`);
        end([h.g ? { o: 'gn', c: h.c.x, g: h.g.n, n } : { o: 'cn', c: h.c.x, n }], 0, `已把分類改名為「${n}」`, h.g ? see(h.c.x, n) : () => null);
      });
    }
    case 'hide': return who(p.x, '隱藏', es => {
      const h = es[0];
      if (h.i) return end(es.map(z => ({ o: 'hd', id: z.i.id })), es, `已隱藏${names(es)}，打「看隱藏的」可以找回`);
      const n = h.g ? h.g.i.length : count(h.c);
      if (n) return say(`「${nm(h)}」裡還有 ${n} 件，移走或隱藏後才能拿掉這個分類。`);
      if (!h.g && D.cats.length < 2) return say('至少要留一個分類。');
      end([h.g ? { o: 'gd', c: h.c.x, g: h.g.n } : { o: 'cd', c: h.c.x }], es, `已拿掉空的分類「${nm(h)}」`, h.g ? see(h.c.x) : () => null);
    });
    case 'gone': case 'show': {
      if (!D.gone.length) return say('目前沒有隱藏的項目。');
      const k = p.x && MP.key(p.x), l = k ? D.gone.filter(z => MP.key(z.i.t).includes(k)) : D.gone;
      if (!l.length) return say(`隱藏的項目裡沒有「${p.x}」。打「看隱藏的」可以看全部。`);
      const back = v => end(v.map(i => ({ o: 'sh', id: i.id })), v.map(i => ({ i })), `已找回${names(v.map(i => ({ i })))}`, () => null);
      if (k && l.length === 1) return back([l[0].i]);
      say(''); return pick('要找回哪幾個？', l.map(z => ({ t: z.i.t, s: z.g, v: z.i })), back, true);
    }
    case 'newc':
      if (D.cats.some(c => MP.key(c.n) === MP.key(p.n))) return say(`已經有「${p.n}」這個分類了。`);
      if (D.cats.length >= 15) return say('主頁最多放 15 個大分類，才能一個畫面看完。可以改用小分類。');
      return end([{ o: 'ca', c: 'n' + rid(), n: p.n }], 0, `已新增分類「${p.n}」`, () => null);
    case 'newg': {
      const add = z => z.c.g.some(g => g.n === p.n) ? say(`「${z.c.n}」裡已經有「${p.n}」了。`) : end([{ o: 'ga', c: z.c.x, g: p.n }], 0, `已在「${z.c.n}」新增小分類「${p.n}」`, see(z.c.x, p.n));
      return !p.y && view && view.cat && !view.cat.special ? add({ c: view.cat }) : place(p.y || '（未指定）', add);
    }
    case 'add': {
      let u; try { u = new URL(p.u); } catch { return say('網址看起來不完整，請再貼一次。'); }
      if (u.protocol !== 'https:') return say('只能加入 https:// 開頭的網址。');
      if (!p.t) return say('請在網址前面寫上名稱，例如：新增 校網 https://… 到 某個分類');
      const had = D.all.find(i => i.l.some(l => l[1] === u.href)); if (had) return say(`這個網址已經在清單裡，名稱是「${had.t}」。`);
      const d = new Date(), day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
      return place(p.y || '（未指定）', z => { const g = z.g ? z.g.n : NEW; end([{ o: 'ad', id: 'u' + rid(), t: p.t, u: u.href, d: day, c: z.c.x, g }], 0, `已把「${p.t}」加到「${z.c.n}・${g}」`, see(z.c.x, g)); });
    }
    case 'fav': return star(p.x, true);
    case 'unfav': return star(p.x, false);
    case 'find': done(); go({ q: p.x, page: 0 }); $('#q').value = p.x; return;
    case 'undo': done(); return undo();
    case 'reset': {
      const n = live().length; if (!n) return say('沒有可以復原的更改。');
      say(''); return pick(`這台裝置上的 ${n} 次更改都要復原嗎？`, [{ t: `復原全部 ${n} 次更改`, v: 1 }], async () => { const d = new Set(live()); ops = ops.filter(b => !d.has(b)); await save(); build(); done(); go(null); say('已經全部復原。'); });
    }
    case 'sync': done(); return sync();
    case 'help': done(); return help();
  }
  say('這句看不懂。可以寫「把 ○○ 移到 △△」或「把 ○○ 改名為 △△」。', [['看寫法', help]]);
}
async function sync() {
  const l = live(); if (!l.length) return say('這台裝置沒有需要同步的更改。');
  const code = await MP.seal(base.k, l);
  say(`${l.length} 次更改存在這台。複製更改碼貼給 Claude，每台就都一樣；貼到另一台的指令框也可以。`, [['複製', async e => {
    const b = e.target;
    try { await navigator.clipboard.writeText(code); b.textContent = '已複製'; }
    catch { const c = $('#cmd'); c.value = code; c.focus(); c.select(); say('更改碼放在下面的框裡了，請長按或用 Ctrl+C 複製。'); }
  }]]);
}

const STAR = 'M12 3l2.8 5.9 6.2.8-4.6 4.4 1.2 6.4L12 17.4 6.4 20.5l1.2-6.4L3 9.7l6.2-.8z';
function star() {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', STAR); s.append(p);
  return s;
}
const ok = u => /^https:\/\//.test(u) ? u : '#';
function card(i, showCat) {
  const [src, url, pub] = i.l[0];
  const st = el('button', { className: 'star', 'aria-pressed': fav.has(i.id), 'aria-label': `常用：${i.t}`, onclick: () => {
    fav.has(i.id) ? fav.delete(i.id) : fav.add(i.id);
    try { localStorage.setItem(FAV, JSON.stringify([...fav])); } catch {}
    st.setAttribute('aria-pressed', fav.has(i.id));
  } }, star());
  const n = el('div', { className: 'card' },
    el('a', { className: 'm', href: ok(url), target: '_blank', rel: 'noopener noreferrer', title: i.t },
      el('b', {}, i.t),
      el('span', {}, el('em', {}, showCat ? (i.c.board ? i.g : i.c.n) : i.k), `　${i.d.slice(5).replace('-', '/')}　${src === 'Claude' ? (pub ? 'Claude 公開' : 'Claude 私人') : src}`)),
    el('div', { className: 'side' }, st,
      i.l[1] ? el('a', { className: 'alt', href: ok(i.l[1][1]), target: '_blank', rel: 'noopener noreferrer', title: `${i.t}：另一個版本（${i.l[1][0]}）`, 'aria-label': `${i.t}：另一個版本（${i.l[1][0]}）` }, '另版') : null));
  n.querySelectorAll('a').forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || !inside(a.href)) return;
    e.preventDefault(); openWork(i.t, a.href);
  }));
  n.style.setProperty('--c', i.col);
  if (showCat) n.classList.add('tag');
  return n;
}
addEventListener('keydown', e => {
  if (!D || !(view || ask) || work || e.target.tagName === 'INPUT') return;
  const b = document.querySelectorAll('.pager button');
  if (e.key === 'ArrowLeft' && b[0] && !b[0].disabled) b[0].click();
  if (e.key === 'ArrowRight' && b[1] && !b[1].disabled) b[1].click();
  if (e.key === 'Escape') { if (ask) { ask = null; draw(); } else go(null); }
});
let rz = 0, lastW = innerWidth, lastH = innerHeight;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => {
  if (D && (view || ask) && (innerWidth !== lastW || innerHeight !== lastH)) body();
  lastW = innerWidth; lastH = innerHeight;
}, 120); });
// 專用連結或記住的裝置：直接打開；鑰匙不合才顯示密碼
(async () => {
  for (const k of [link, kept()]) if (k) {
    $('#msg').textContent = '正在打開…'; $('#gate').classList.add('auto');
    try { await start(await open('', k)); $('#msg').textContent = ''; $('#gate').classList.remove('auto'); link = ''; return; }
    catch (e) { $('#msg').textContent = e.message === 'pw' ? '' : '讀不到資料，檢查網路後重新整理。'; }
    $('#gate').classList.remove('auto');
  }
  $('#pw').focus();
})();
}
