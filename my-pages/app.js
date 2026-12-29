'use strict';
{
const $ = s => document.querySelector(s);
const IDLE = 15 * 60 * 1000;            // 15 分鐘沒有操作就自動上鎖
let D = null, view = null, timer = 0, seen = 0;
const FAV = 'mp.fav';
let fav = new Set();
try { fav = new Set(JSON.parse(localStorage.getItem(FAV) || '[]')); } catch {}

/* ---------- 解密：密碼錯就解不開，網頁裡沒有任何可比對的密碼 ---------- */
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function open(pw) {
  const r = await fetch('data.enc.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('net');
  const e = await r.json();
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.normalize('NFKC').trim()), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-512', salt: un64(e.salt), iterations: e.iter },
    raw, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let buf;
  try { buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(e.iv) }, key, un64(e.data)); }
  catch { throw new Error('pw'); }
  return JSON.parse(new TextDecoder().decode(buf));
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
    start(d);
  } catch (e) {
    $('#msg').textContent = e.message === 'pw' ? '密碼不對，再試一次。' : '讀不到資料，檢查網路後再試一次。';
    $('#pw').select();
  }
  b.disabled = false;
};
function lock() {
  D = null; view = null; clearInterval(timer);
  $('#app').replaceChildren(); $('#app').hidden = true;
  $('#gate').hidden = false; $('#pw').value = '';
  $('#pw').type = 'password'; $('#eye').textContent = '顯示';
  document.body.className = 'locked';
}
function start(d) {
  D = d;
  D.cats.forEach(c => c.g.forEach(g => g.i.forEach(i => { i.c = c; i.g = g.n; })));
  D.all = D.cats.flatMap(c => c.g.flatMap(g => g.i));
  document.body.className = ''; $('#gate').hidden = true; $('#app').hidden = false;
  seen = Date.now();
  timer = setInterval(() => { if (Date.now() - seen > IDLE) lock(); }, 5000);
  history.replaceState({ v: null }, '');
  go(null, true);
}
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => {
  if (D && Date.now() - seen > IDLE) lock(); else seen = Date.now();
}, true);
document.addEventListener('visibilitychange', () => { if (D && !document.hidden && Date.now() - seen > IDLE) lock(); });
addEventListener('pageshow', e => { if (e.persisted) lock(); });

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
  view = v;
  if (!silent) history.pushState({ v: v && v.cat ? { c: v.cat === LATEST ? -1 : D.cats.indexOf(v.cat) } : v && 'q' in v ? { q: 1 } : null }, '');
  draw();
}
addEventListener('popstate', e => {
  if (!D) return;
  const v = e.state && e.state.v;
  view = v && 'c' in v ? { cat: v.c < 0 ? LATEST : D.cats[v.c], tab: v.c < 0 ? 0 : firstTab(), page: 0 } : null;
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
  if (cat || q) head.append(el('button', { className: 'hb', onclick: () => go(null) }, '← 首頁'));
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
      old.before(el('button', { className: 'hb', onclick: () => go(null) }, '← 首頁'));
      old.after(el('button', { className: 'hb', onclick: lock }, '上鎖'));
      return body();
    }
    head.append(box);
  }
  head.append(el('button', { className: 'hb', onclick: lock }, '上鎖'));
  app.replaceChildren(head, el('main'));
  body();
}

function body() {
  const m = $('main');
  m.replaceChildren();
  if (!view) return home(m);
  let items, tabs = null, color = '#1f4e8c', showCat = false;
  if ('q' in view) {
    const ws = view.q.normalize('NFKC').toLowerCase().split(/\s+/);
    items = D.all.filter(i => { const s = `${i.t} ${i.c.n} ${i.g} ${i.k}`.normalize('NFKC').toLowerCase(); return ws.every(w => s.includes(w)); });
    showCat = true;
  } else {
    const c = view.cat; color = c.c;
    if (c.special) {
      const f = D.all.filter(i => fav.has(i.id));
      tabs = [['最近更新', recent()], ['常用', f]];
      showCat = true;
    } else tabs = [['全部', c.g.flatMap(g => g.i)], ...c.g.map(g => [g.n, g.i])];
    items = tabs[view.tab][1];
  }
  m.style.setProperty('--c', color);
  if (tabs) m.append(el('div', { className: 'tabs' }, ...tabs.map(([n, l], k) =>
    el('button', { 'aria-pressed': k === view.tab, onclick: () => { view.tab = k; view.page = 0; body(); } }, `${n} ${l.length}`))));
  if (!items.length) {
    m.append(el('p', { className: 'empty' }, 'q' in view ? '找不到符合的名稱，換個字試試。' : '還沒有常用項目。在任何一張卡片上按星號，就會收到這裡。'));
    return;
  }
  const list = el('div', { className: 'list' });
  const pager = el('div', { className: 'pager' });
  m.append(list, pager);
  // 依畫面大小算出一頁放幾張，不用捲動
  const u = parseFloat(getComputedStyle(document.body).fontSize);
  const fit = () => {
    const w = list.clientWidth - 20, h = list.clientHeight - 16;
    const cols = Math.max(1, Math.min(4, Math.floor((w + 10) / (u * 14.5 + 10))));
    const rows = Math.max(1, Math.floor((h + 10) / ((compact() ? u * 2.7 + 8 : u * 2.6 + 42) + 10)));
    return [cols, rows];
  };
  pager.hidden = true;
  let [cols, rows] = fit();
  if (items.length > cols * rows) { pager.hidden = false; pager.append(el('button', {}, '…')); [cols, rows] = fit(); pager.replaceChildren(); }
  const per = cols * rows, pages = Math.ceil(items.length / per);
  view.page = Math.min(view.page, pages - 1);
  const used = pages > 1 ? rows : Math.min(rows, Math.max(Math.ceil(items.length / cols), Math.min(rows, 4)));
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
const firstTab = () => compact() ? 1 : 0;

function home(m) {
  const g = el('div', { className: 'home' });
  for (const c of [LATEST, ...D.cats]) {
    const b = el('button', { className: 'tile', onclick: () => go({ cat: c, tab: c.special ? (fav.size ? 1 : 0) : firstTab(), page: 0 }) },
      el('span', { className: 'top' }, el('b', {}, c.n), el('span', { className: 'n' }, String(c.special ? (fav.size || recent().length) : count(c)))),
      el('span', { className: 's' }, ...(c.special ? recent().slice(0, 3).map(i => i.t) : c.g.map(g => g.n)).map(t => el('i', {}, t))));
    b.style.setProperty('--c', c.c);
    g.append(b);
  }
  m.append(g);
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
      el('span', {}, el('em', {}, showCat ? i.c.n : i.k), `　${i.d.slice(5).replace('-', '/')}　${src === 'Claude' ? (pub ? 'Claude 公開' : 'Claude 私人') : src}`)),
    el('div', { className: 'side' }, st,
      i.l[1] ? el('a', { className: 'alt', href: ok(i.l[1][1]), target: '_blank', rel: 'noopener noreferrer', title: `${i.t}：另一個版本（${i.l[1][0]}）`, 'aria-label': `${i.t}：另一個版本（${i.l[1][0]}）` }, '另版') : null));
  n.style.setProperty('--c', i.c.c);
  if (showCat) n.classList.add('tag');
  return n;
}
addEventListener('keydown', e => {
  if (!D || !view || e.target.id === 'q') return;
  const b = document.querySelectorAll('.pager button');
  if (e.key === 'ArrowLeft' && b[0] && !b[0].disabled) b[0].click();
  if (e.key === 'ArrowRight' && b[1] && !b[1].disabled) b[1].click();
  if (e.key === 'Escape') go(null);
});
let rz = 0, lastW = innerWidth, lastH = innerHeight;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => {
  if (D && view && (innerWidth !== lastW || innerHeight !== lastH)) body();
  lastW = innerWidth; lastH = innerHeight;
}, 120); });
$('#pw').focus();
}
