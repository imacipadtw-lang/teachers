/* 管理員直接改字（115.12.29 管理者：「在主頁頁面直接設定一個管理員，按進去就可以直接更改…包含按進去的所有網站跟平台」）

   <script src="../submit/edit.js" data-page="exam"></script>      放在 </body> 前面
   data-page：home 主頁、magazine 校刊、exam 試卷、homework 作業、notebook 簿本、camp 自駕車

   ・平常：向後端要這一頁改過的字（「原本的字 → 改成的字」），換到畫面上。上一次拿到的先記在這台裝置，所以打開就是新的字。
   ・管理員：在主頁按「管理員」輸入密碼，這個分頁裡的每一個網站左下角都會出現「改這一頁的字」；按下去，再點要改的字。
   ・只換文字（nodeValue），不會把任何內容當成 HTML 或程式。
   ・只能改網頁本身寫好的字。姓名、日期、數字這類從試算表來的資料不能在這裡改（改了也只是畫面，資料不會變），而且姓名不該存進公開讀得到的地方。
   window.DPEdit = { login(), on(), form(標題, 欄位, 選項), send(fn, 內容), hook, bar } */
(function(){
'use strict';
if(window.DPEdit) return;
var me = document.currentScript, PAGE = (me && me.dataset.page) || 'home';
var API = 'https://script.google.com/macros/s/AKfycbzxutLQa4JpiNw10oh7Sat0HP5qqhoW5tpPjxgE23jiIXyzK62frHDVSLzygfRgkVd7/exec';
var CKEY = 'dp.edit.' + PAGE, TKEY = 'dp.admin', T = {}, data = null, editing = false, source = null, watching = false;

function norm(s){ return String(s).replace(/\s+/g, ' ').trim(); }
function load(k, box){ try{ return JSON.parse((box || localStorage).getItem(k)); }catch(e){ return null; } }
function save(k, v, box){ try{ if(v === null) (box || localStorage).removeItem(k); else (box || localStorage).setItem(k, JSON.stringify(v)); }catch(e){} }
function token(){ var o = load(TKEY, sessionStorage); return o && o.until > Date.now() ? o.t : ''; }

/* ---------- 換字 ---------- */
function skip(n){ var e = n.nodeType === 1 ? n : n.parentElement; return !e || e.closest('script,style,noscript,textarea,[data-noedit]'); }
function original(n){ return n.__dpe && n.nodeValue === n.__dpe.shown ? n.__dpe.raw : n.nodeValue; }
function one(n){
  var raw = original(n), key = norm(raw); if(!key) return false;
  var to = T['t:' + key], want = to ? raw.replace(/^(\s*)[\s\S]*?(\s*)$/, function(m, a, b){ return a + to + b; }) : raw;
  if(n.nodeValue === want){ return false; }
  if(skip(n)) return false;
  n.nodeValue = want; n.__dpe = to ? { raw:raw, shown:want } : null; return true;
}
function apply(root){
  var ch = false, w, n; if(root.nodeType === 3) return one(root); if(root.nodeType !== 1 && root.nodeType !== 9) return false;
  w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while((n = w.nextNode())) if(one(n)) ch = true;
  return ch;
}
var ob = window.MutationObserver ? new MutationObserver(function(ms){ ms.forEach(function(m){ if(m.type === 'characterData') one(m.target); else Array.prototype.forEach.call(m.addedNodes, apply); }); }) : null;
function refresh(){
  if(Object.keys(T).length && ob && !watching){ watching = true; ob.observe(document.body, { childList:true, characterData:true, subtree:true }); }
  if(apply(document.body)) window.dispatchEvent(new Event('resize'));       // 字變長變短，各頁自己重新排版
}
function take(r){
  data = { rev:r.rev, texts:r.texts || {}, items:r.items || null, base:r.base || '', undo:r.undo || 0 }; T = data.texts; save(CKEY, { rev:data.rev, texts:data.texts, items:data.items, base:data.base });
  refresh(); if(api.ondata) api.ondata(data); paintBar();
}

/* ---------- 後端 ---------- */
function send(fn, a){
  a = a || {}; a.page = PAGE; if(fn !== 'get' && fn !== 'login') a.token = token();
  return fetch(API, { method:'POST', headers:{ 'Content-Type':'text/plain;charset=utf-8' }, body:JSON.stringify({ fn:'home.' + fn, args:[a] }), redirect:'follow' })
    .then(function(r){ return r.json(); }, function(){ throw new Error('連不上網路，請再試一次。'); })
    .then(function(j){ if(j.ok) return j; if(j.expired){ save(TKEY, null, sessionStorage); editing = false; paintBar(); } throw new Error(j.error === '不支援的操作。' ? '後端還沒有更新，暫時不能改字。' : j.error || '沒有存成功，請再試一次。'); });
}

/* ---------- 畫面：放在 shadow DOM，不會和各頁的樣式互相影響 ---------- */
var host = document.createElement('div'); host.id = 'dpe'; host.setAttribute('data-noedit', ''); var R = host.attachShadow({ mode:'open' });
R.innerHTML = '<style>' +
':host{all:initial}*{box-sizing:border-box;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif}[hidden]{display:none !important}' +
'.bar{position:fixed;z-index:2147483000;left:max(12px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;gap:8px;align-items:center;max-width:calc(100vw - 24px);background:#123a52;color:#fff;border-radius:18px;padding:8px 10px 8px 16px;font-size:17px;font-weight:700;box-shadow:0 8px 24px rgba(10,30,45,.35)}' +
'button{font-size:17px;font-weight:700;line-height:1.3;min-height:42px;padding:6px 16px;border-radius:99px;border:2px solid #123a52;background:#fff;color:#123a52;cursor:pointer;white-space:nowrap}' +
'button.main{background:#123a52;color:#fff}button.warn{border-color:#a23a24;color:#a23a24}button:disabled{background:#e3ebf0;border-color:#e3ebf0;color:#51636f;cursor:default}' +
'.bar button{border-color:#fff}.bar button.ghost{background:transparent;color:#fff;border-color:rgba(255,255,255,.55)}' +
':focus-visible{outline:3px solid #f6b93f;outline-offset:2px}' +
'.pick{position:fixed;z-index:2147482999;pointer-events:none;border:3px dashed #f6b93f;border-radius:8px;box-shadow:0 0 0 2px #123a52}' +
'dialog{border:0;border-radius:22px;padding:20px 22px;width:min(520px,calc(100vw - 24px));max-height:calc(100dvh - 20px);color:#123a52;background:#fff;box-shadow:0 20px 60px rgba(10,30,45,.4)}dialog::backdrop{background:rgba(18,58,82,.45)}' +
'h2{margin:0 0 10px;font-size:22px;line-height:1.3}label{display:block;margin:0 0 10px;font-size:17px;font-weight:700}label.half{display:inline-block;width:calc(50% - 5px)}label.half+label.half{margin-left:10px}dialog.wide{width:min(1060px,calc(100vw - 24px))}label.col{display:inline-block;width:calc(33.33% - 10px);margin:0 10px 8px 0}@media (max-width:900px){label.col{width:calc(50% - 10px)}}@media (max-width:640px){label.col{width:100%;margin-right:0}}' +
'input,textarea,select{display:block;width:100%;margin-top:4px;font-size:18px;color:#123a52;background:#fff;border:2px solid #c3d6e2;border-radius:12px;padding:8px 12px;min-height:46px;font-weight:500}textarea{resize:vertical;min-height:84px;line-height:1.5}' +
'p{margin:0 0 10px;font-size:16px;line-height:1.5;color:#3f5b6c;overflow-wrap:anywhere}.err{color:#a23a24;font-weight:700;min-height:1.5em;margin:4px 0}.acts{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}.acts .left{margin-right:auto}' +
'@media print{.bar,.pick,dialog{display:none !important}}@media (max-width:480px){.bar{font-size:16px;padding-left:12px}button{font-size:16px;padding:6px 13px}dialog{padding:16px}}' +
'</style><div class="pick" hidden></div><div class="bar" role="group" aria-label="管理員" hidden></div><dialog></dialog>';
var bar = R.querySelector('.bar'), pick = R.querySelector('.pick'), dlg = R.querySelector('dialog');
function el(t, x, c){ var e = document.createElement(t); if(x != null) e.textContent = x; if(c) e.className = c; return e; }
function btn(x, c, fn){ var b = el('button', x, c); b.type = 'button'; b.addEventListener('click', fn); return b; }
var note = '';
function paintBar(){
  bar.textContent = ''; bar.hidden = !token(); document.documentElement.classList.toggle('dpe-on', editing); if(!editing) pick.hidden = true; if(bar.hidden) return;
  if(!editing){ bar.appendChild(btn('改這一頁的字', '', function(){ on(true); })); bar.appendChild(btn('登出管理員', 'ghost', function(){ save(TKEY, null, sessionStorage); paintBar(); })); return; }
  bar.appendChild(el('span', note || '點一下要改的字'));
  if(api.bar) api.bar(bar, btn);
  var u = btn('復原上一次', 'ghost', function(){ u.disabled = true; say('復原中…'); send('undo').then(function(r){ take(r); say('已復原'); }, function(e){ say(e.message); }); }); u.disabled = !(data && data.undo); bar.appendChild(u);
  bar.appendChild(btn('完成', '', function(){ on(false); }));
}
var nt = 0; function say(t){ note = t; paintBar(); clearTimeout(nt); nt = setTimeout(function(){ note = ''; if(editing) paintBar(); }, 3500); }
function on(v){ editing = !!v && !!token(); note = ''; if(editing && !source) learn(); paintBar(); }

/* 表單：fields＝[{ k, label, type, value, max, options, half }]；opt＝{ intro, ok, extra:[{ t, cls, fn }], run(values) 回傳 Promise } */
function form(title, fields, opt){
  dlg.textContent = ''; dlg.className = opt.wide ? 'wide' : ''; var f = el('form'), box = {}; f.setAttribute('novalidate', ''); f.appendChild(el('h2', title));
  if(opt.intro) f.appendChild(el('p', opt.intro));
  fields.forEach(function(x){
    var l = el('label', x.label, x.half ? 'half' : x.col ? 'col' : ''), i = el(x.type === 'area' ? 'textarea' : x.type === 'select' ? 'select' : 'input');
    if(x.type === 'select') x.options.forEach(function(o){ var q = el('option', o[1]); q.value = o[0]; i.appendChild(q); }); else if(x.type !== 'area') i.type = x.type || 'text';
    if(x.max) i.maxLength = x.max; if(x.type === 'password') i.autocomplete = 'current-password'; i.value = x.value || ''; box[x.k] = i; l.appendChild(i); f.appendChild(l);
  });
  var err = el('p', '', 'err'); err.setAttribute('role', 'alert'); f.appendChild(err);
  var acts = el('div', null, 'acts'), ok = el('button', opt.ok || '儲存', 'main'); ok.type = 'submit';
  function run(p, b){ var was = b.textContent; b.disabled = ok.disabled = true; b.textContent = '處理中…'; err.textContent = ''; p.then(function(){ dlg.close(); }, function(e){ err.textContent = e.message; b.textContent = was; b.disabled = ok.disabled = false; }); }
  (opt.extra || []).forEach(function(x){ var b = btn(x.t, 'left ' + (x.cls || ''), function(){ run(x.fn(), b); }); acts.appendChild(b); });
  acts.appendChild(btn('取消', '', function(){ dlg.close(); })); acts.appendChild(ok); f.appendChild(acts);
  f.addEventListener('submit', function(e){ e.preventDefault(); var v = {}; Object.keys(box).forEach(function(k){ v[k] = box[k].value; }); run(opt.run(v), ok); });
  dlg.appendChild(f); if(!dlg.open) dlg.showModal(); var first = box[(opt.focus && box[opt.focus]) ? opt.focus : fields[0].k]; first.focus(); if(first.select && fields[0].type !== 'date') first.select();
}
/* then＝登入後接著做的事（可以不給） */
function login(then){
  function next(){ on(true); if(typeof then === 'function') setTimeout(then, 30); }
  if(token()){ next(); return; }
  form('管理員登入', [{ k:'password', label:'密碼', type:'password', max:64 }], { intro:'用試卷繳交、作業繳交的管理者密碼。登入後，主頁和按進去的每個網站都可以直接改字。', ok:'登入',
    run:function(v){ return send('login', { password:v.password }).then(function(r){ save(TKEY, { t:r.token, until:Date.now() + 115 * 60000 }, sessionStorage); next(); }); } });
}

/* ---------- 點要改的字 ---------- */
/* 網頁自己寫好的字：讀這一頁的原始檔和設定檔來比對 */
function learn(){
  var list = [location.pathname].concat(Array.prototype.map.call(document.querySelectorAll('script[src]'), function(s){ return s.src; }).filter(function(u){ return u.indexOf(location.origin) === 0 && !/edit\.js|vendor/.test(u); }));
  source = Promise.all(list.map(function(u){ return fetch(u).then(function(r){ return r.ok ? r.text() : ''; }, function(){ return ''; }); })).then(function(a){
    var set = {}, d = new DOMParser().parseFromString(a[0], 'text/html'), w = document.createTreeWalker(d.body, NodeFilter.SHOW_TEXT), n, js = a.slice(1).join('\n'); d.querySelectorAll('script').forEach(function(s){ js += '\n' + s.textContent; });
    while((n = w.nextNode())) if(!n.parentElement.closest('script,style')) set[norm(n.nodeValue)] = 1;
    return function(k){ return Object.prototype.hasOwnProperty.call(set, k) || js.indexOf(k) >= 0; };
  });
  return source;
}
function rectOf(n){ var r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); }
function find(x, y, t){
  var n = null, p = document.caretPositionFromPoint ? document.caretPositionFromPoint(x, y) : null; if(p) n = p.offsetNode; else if(document.caretRangeFromPoint){ p = document.caretRangeFromPoint(x, y); n = p && p.startContainer; }
  function hit(m){ if(!m || m.nodeType !== 3 || !norm(m.nodeValue) || skip(m)) return false; var r = rectOf(m); return x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6; }
  if(hit(n)) return n; if(!t || t.nodeType !== 1 || t === document.body || t === document.documentElement) return null;
  var w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT), best = null, bd = 1e9; while((n = w.nextNode())){ if(!norm(n.nodeValue) || skip(n)) continue; var r = rectOf(n); if(!r.width) continue; var d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if(d < bd){ bd = d; best = n; } }
  return bd < 60 ? best : null;
}
function mine(e){ return e.composedPath && e.composedPath().indexOf(host) >= 0; }
function edit(n){
  var from = norm(original(n)), now = norm(n.nodeValue);
  (source || learn()).then(function(known){
    if(!known(from)){ say('這是資料，請到試算表改'); return; }
    form('改這一段字', [{ k:'to', label:'改成', type:'area', value:now, max:400 }], { intro: now !== from ? '原本是：' + from : '這一頁一樣的字會一起改。', ok:'儲存',
      extra: now !== from ? [{ t:'恢復原本的字', fn:function(){ return put(from, ''); } }] : [], run:function(v){ var to = norm(v.to); if(!to) return Promise.reject(new Error('請寫上要改成的字。')); return put(from, to); } });
  });
}
function put(from, to){ return send('text', { from:from, to:to }).then(function(r){ take(r); say('已更新，大家看到的就是新的'); }); }
['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'touchstart', 'touchend', 'dblclick', 'change', 'input'].forEach(function(t){ window.addEventListener(t, function(e){ if(editing && !mine(e)) e.stopImmediatePropagation(); }, { capture:true, passive:true }); });
window.addEventListener('submit', function(e){ if(editing && !mine(e)){ e.preventDefault(); e.stopImmediatePropagation(); } }, true);
window.addEventListener('click', function(e){
  if(!editing || mine(e)) return; e.preventDefault(); e.stopImmediatePropagation();
  if(api.hook && api.hook(e.target)) return;
  var n = find(e.clientX, e.clientY, e.target); if(n) edit(n); else say('這裡沒有可以改的字');
}, true);
window.addEventListener('mousemove', function(e){
  if(!editing || dlg.open || mine(e)){ pick.hidden = true; return; } var n = find(e.clientX, e.clientY, e.target), r = n && rectOf(n); pick.hidden = !r; if(!r) return;
  pick.style.left = r.left - 6 + 'px'; pick.style.top = r.top - 5 + 'px'; pick.style.width = r.width + 12 + 'px'; pick.style.height = r.height + 10 + 'px';
}, { capture:true, passive:true });
document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && editing && !dlg.open) on(false); });

/* ---------- 開始 ---------- */
var api = window.DPEdit = { login:login, on:on, form:form, send:send, take:take, say:say, hook:null, bar:null, ondata:null, data:function(){ return data; }, editing:function(){ return editing; } };
function begin(){
  document.body.appendChild(host); paintBar();
  var c = load(CKEY); if(c && c.texts){ data = c; T = c.texts; refresh(); if(api.ondata) api.ondata(data); }
  send('get').then(function(r){ if(!data || r.rev !== data.rev || token()) take(r); }, function(){ /* 連不上：先用這台裝置記得的字，或網頁原本的字 */ });
}
if(document.body) setTimeout(begin, 0); else document.addEventListener('DOMContentLoaded', begin);
})();
