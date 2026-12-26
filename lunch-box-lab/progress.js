/* 學習進度小卡＋管理員的全班即時進度（115.12.26 管理者：「學生一開始會輸入他們的編號，進入後就會一直將學習進度記錄在右下角」
   「要多做一個管理員的按鈕…讓管理員可以看到每個學生的情況，也能讓哪一個學生重新歸零」「看到的狀況是即時的」）。

   每一個學生用的頁面（學生入口、繪本、聽歌按答案、Lunch Box Lab、錄音站）都載入這一支：
   - 角落一顆小牌子：幾號（有設定名字就加名字）＋完成了幾樣；點開看六樣的進度。
   - 學生入口第一次打開會先問「我是幾號？」。
   - 點開以後有「管理員」：輸入數字密碼，看六位學生的進度，可以個別歸零或全部歸零。
   進度存在這台裝置（localStorage）。老師設定了自動收集網址（Apps Script，見 diwali-party/collect-server.gs）以後，
   每台 iPad 每 5 秒把自己的進度（座號＋做到哪裡，不含姓名）送到老師自己的 Google，管理員畫面每 3 秒更新；
   沒有設定時，管理員畫面只看得到這一台自己的紀錄。名字只在裝置上（lunchboxlab.names.v1）。
   嵌在上課簡報裡（iframe）的時候不顯示。數字密碼只擋學生誤按，不是安全機制。 */
(function () {
  'use strict';
  var inFrame = false; try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
  if (inFrame || window.DPProgress) return;
  var cs = document.currentScript, ASK = !!(cs && cs.dataset.ask === '1'), TOP = !!(cs && cs.dataset.pos === 'top'), LEFT = !!(cs && cs.dataset.pos === 'left'), ADMIN_PAGE = !!(cs && cs.dataset.admin === '1');
  var SYNC_DEFAULT = '';   /* 老師部署好自動收集以後，把網址填在這裡，學生的 iPad 就不用另外設定（網址不是密碼） */
  var PIN_H = 'Zut1z+9HztZ/MUw1LJl+F1/Fa+cbAzlC8KSA/sx9O1c=';   /* 管理員數字密碼的雜湊 */
  var CRX = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
  var F = '"Baloo 2","Noto Sans TC","PingFang TC",system-ui,sans-serif';
  /* Lunch Box Lab 裡老師用大螢幕的頁面（首頁、Speed Round、教師工具…）不放小卡，學生自己練習的頁面才放 */
  function wanted() { if (ADMIN_PAGE) return false; if (!/\/lunch-box-lab\/(index\.html)?$/.test(location.pathname)) return true; return /^#(spin|party|self|catch|pack|build|impostor)\b/.test(location.hash || ''); }
  function get(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function del(k) { try { localStorage.removeItem(k); } catch (e) { } }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nameOf(n) { var o = get('lunchboxlab.names.v1', {}) || {}, v = String(o[n] || '').replace(/[<>&"'`\\\s]/g, '').slice(0, 6); return v.length >= 3 ? v.slice(-2) : v; }
  function me() { var v = String(get('dp.me', '') || ''); return /^[1-6]$/.test(v) ? v : ''; }
  function EP() { var o = get('dp.links', {}) || {}; return CRX.test(o.c || '') ? o.c : CRX.test(SYNC_DEFAULT) ? SYNC_DEFAULT : ''; }
  function devId() { var d = get('dp.handin.dev', ''); if (!d) { d = Math.random().toString(36).slice(2, 10); set('dp.handin.dev', d); } return d; }

  /* 這台裝置的進度（精簡成一小包，送給老師的也是這一包）：從各頁自己存的紀錄讀出來，這裡不另外算分 */
  function snap() {
    var L = get('lunchboxlab.v1', {}) || {}, bk = get('dp.book.v1', null), sg = get('dp.song.v1', null), rc = get('dp.rec.sum', null), ww = get('dp.ww', null);
    var words = Array.isArray(L.words) && L.words.length ? L.words.length : 11, bx = L.boxes || {}, rated = 0, okN = 0;
    Object.keys(bx).forEach(function (k) { if (bx[k]) rated++; if (bx[k] >= 2) okN++; });
    var party = L.party && Array.isArray(L.party.foods) && L.party.foods.length >= 3;
    return { b: bk && bk.page ? bk.page | 0 : 0, g: sg ? [sg.right | 0, sg.total | 0] : null, p: party ? L.party.foods.slice(0, 3).map(String) : null, r: rc && rc.n ? [rc.n | 0, rc.stars | 0, rc.max | 0] : null, w: [okN, rated, words], f: String(L.self || ''), ww: ww && ww.at ? 1 : 0 };
  }
  function itemsOf(s) {
    s = s || {}; var w = s.w || [0, 0, 11];
    return [
      { ic: '📖', t: '繪本', v: s.b ? '讀到第 ' + s.b + ' 頁' : '', done: s.b >= 8 },
      { ic: '🧩', t: 'Wordwall', v: s.ww ? '已經開始（成績看 Wordwall 結果頁）' : '', done: !!s.ww },
      { ic: '🎵', t: '聽歌按答案', v: s.g ? '答對 ' + s.g[0] + '／' + s.g[1] : '', done: !!s.g },
      { ic: '🎉', t: 'Party Menu', v: s.p ? s.p.join('、') : '', done: !!s.p },
      { ic: '🎤', t: '錄音站', v: s.r ? '錄了 ' + s.r[0] + ' 句　★ ' + s.r[1] + '／' + s.r[2] : '', done: !!(s.r && s.r[0] >= 3) },
      { ic: '🎡', t: '轉一轉', v: w[1] ? w[0] + '／' + w[2] + ' 個字有點熟以上' : '', done: w[1] > 0 && w[0] >= w[2] },
      { ic: '🚦', t: '我學會了嗎', v: { '✔': '🟢 我會說了', '△': '🟡 有點會', '?': '🔴 還需要幫忙' }[s.f] || '', done: !!s.f }
    ];
  }
  function items() { return itemsOf(snap()); }
  /* 老師的電腦：Speed Round 的分數 */
  function speedSnap() { var L = get('lunchboxlab.v1', {}) || {}, sp = L.speed || {}, o = {}, any = false; [1, 2, 3, 4, 5, 6].forEach(function (n) { var x = sp[n]; if (x && x.t) { o[n] = [x.ok | 0, x.t | 0]; any = true; } }); var c = L.catch || {}, ca = (c.A || []).length, cb = (c.B || []).length; return any || ca || cb ? { sp: o, c: [ca, cb] } : null; }

  var css = '.dpp{position:fixed;right:calc(8px + env(safe-area-inset-right,0px));bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:95;font:800 15px/1.2 ' + F + ';color:#24190A}' +
    '.dpp-pill{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:5px 12px;border-radius:999px;border:3px solid #24190A;background:#fff;color:#24190A;font:inherit;cursor:pointer;box-shadow:0 4px 0 #24190A}' +
    '.dpp-pill b{background:#FFC531;border-radius:999px;padding:1px 9px;border:2px solid #24190A}' +
    '.dpp-pill .dots{letter-spacing:1px;font-size:12px}' +
    '.dpp-box{position:absolute;right:0;bottom:calc(100% + 8px);width:min(340px,88vw);background:#fff;border:4px solid #24190A;border-radius:20px;box-shadow:0 6px 0 #24190A;padding:10px 12px}' +
    '.dpp-box h2{margin:0 0 6px;font:800 20px/1.2 ' + F + ';color:#4B1FA6}' +
    '.dpp-box ul{list-style:none;margin:0;padding:0}.dpp-box li{display:grid;grid-template-columns:1.6em 1fr auto;gap:4px;align-items:center;padding:5px 0;border-top:2px dashed #E6DDF5;font:700 16px/1.25 "Noto Sans TC","PingFang TC",system-ui,sans-serif}' +
    '.dpp-box li small{display:block;color:#5B4A7A;font-size:13.5px}.dpp-box li .ok{color:#0F6B3A;font-weight:900}.dpp-box li .no{color:#6F6887}' +
    '.dpp-foot{display:flex;gap:8px;justify-content:space-between;margin-top:8px}.dpp-foot button{font:800 14px/1 ' + F + ';padding:9px 12px;border-radius:999px;border:2px solid #24190A;background:#F3EEFF;color:#24190A;cursor:pointer}' +
    '.dpp-foot .adm{background:#FFE27A}' +
    '.dpp-ask,.dpa{position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(10px,2.4vh,22px);padding:16px;text-align:center;background:linear-gradient(160deg,#FFF6D6,#FFE1EE 55%,#E3F7FF);font:800 20px/1.3 ' + F + ';color:#2A1746}' +
    '.dpp-ask h2,.dpa h2{margin:0;font:800 clamp(34px,8vmin,84px)/1.05 ' + F + ';color:#4B1FA6}.dpp-ask p{margin:0;font-size:clamp(16px,3vmin,26px)}' +
    '.dpp-seats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(10px,2.4vmin,22px);width:min(94vw,860px)}' +
    '.dpp-seats button{min-height:clamp(90px,22vh,200px);border-radius:clamp(20px,4vmin,36px);border:5px solid #24190A;box-shadow:0 8px 0 #24190A;font:800 clamp(40px,10vmin,96px)/1 ' + F + ';color:#24190A;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}' +
    '.dpp-seats button small{font:900 clamp(16px,3.4vmin,30px)/1.1 "Noto Sans TC","PingFang TC",system-ui,sans-serif}' +
    '.dpp-seats button:nth-child(1){background:#FFC531}.dpp-seats button:nth-child(2){background:#FF8AC0}.dpp-seats button:nth-child(3){background:#5FE6D2}.dpp-seats button:nth-child(4){background:#B9A2FF}.dpp-seats button:nth-child(5){background:#9BE36B}.dpp-seats button:nth-child(6){background:#FFB07A}' +
    '.dpp-seats button:active{transform:translateY(5px);box-shadow:0 3px 0 #24190A}' +
    '.dpp.top{bottom:auto;top:calc(8px + env(safe-area-inset-top,0px))}.dpp.top .dpp-box{bottom:auto;top:calc(100% + 8px)}.dpp.left{right:auto;left:calc(8px + env(safe-area-inset-left,0px))}.dpp.left .dpp-box{right:auto;left:0}.dpp[hidden]{display:none}' +
    /* 管理員：數字密碼 */
    '.dpa{z-index:100}.dpa h2{font-size:clamp(28px,6vmin,56px)}.dpa-dots{display:flex;gap:14px}.dpa-dots i{width:26px;height:26px;border-radius:50%;border:4px solid #24190A;background:#fff}.dpa-dots i.on{background:#4B1FA6}' +
    '.dpa-dots.bad{animation:dpaShake .4s}@keyframes dpaShake{25%{transform:translateX(-12px)}75%{transform:translateX(12px)}}' +
    '.dpa-keys{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;width:min(78vw,330px)}' +
    '.dpa-keys button{min-height:clamp(52px,10vh,76px);border-radius:18px;border:4px solid #24190A;box-shadow:0 5px 0 #24190A;background:#fff;font:800 clamp(26px,5vmin,40px)/1 ' + F + ';color:#24190A;cursor:pointer}.dpa-keys button:active{transform:translateY(4px);box-shadow:0 1px 0 #24190A}.dpa-keys .x{background:#F3EEFF;font-size:clamp(16px,3vmin,22px)}' +
    /* 管理員：全班即時進度 */
    '.dpv{position:fixed;inset:0;z-index:100;display:flex;flex-direction:column;gap:clamp(6px,1.2vh,12px);padding:clamp(8px,1.6vh,16px) max(12px,env(safe-area-inset-right,0px)) clamp(8px,1.6vh,14px) max(12px,env(safe-area-inset-left,0px));background:linear-gradient(160deg,#FFF6D6,#FFE1EE 55%,#E3F7FF);font:800 16px/1.3 ' + F + ';color:#24190A;overflow:hidden}' +
    '.dpv-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.dpv-top h2{margin:0;font:800 clamp(22px,4.4vmin,40px)/1.1 ' + F + ';color:#4B1FA6}' +
    '.dpv-live{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:999px;border:3px solid #24190A;background:#fff;font-size:clamp(13px,2.2vmin,18px)}.dpv-live i{width:12px;height:12px;border-radius:50%;background:#9A93AD}.dpv-live.on i{background:#17B26A;animation:dpvBlink 1.2s ease-in-out infinite}.dpv-live.bad i{background:#D92D20}@keyframes dpvBlink{50%{opacity:.3}}' +
    '.dpv-top .sp{flex:1}.dpv button{font:800 clamp(14px,2.4vmin,19px)/1 ' + F + ';padding:10px 16px;border-radius:999px;border:3px solid #24190A;background:#fff;color:#24190A;cursor:pointer;box-shadow:0 4px 0 #24190A}.dpv button:active{transform:translateY(3px);box-shadow:0 1px 0 #24190A}.dpv .rs{background:#FFE1DC}.dpv .cl{background:#FFC531}' +
    '.dpv-note{margin:0;padding:6px 12px;border-radius:14px;background:#FFF1B8;border:3px solid #24190A;font:800 clamp(13px,2.2vmin,17px)/1.35 "Noto Sans TC","PingFang TC",system-ui,sans-serif;text-align:left}' +
    '.dpv-grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:clamp(6px,1.2vmin,12px)}@media (orientation:portrait){.dpv-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
    '.dpv-card{display:flex;flex-direction:column;min-height:0;background:#fff;border:4px solid #24190A;border-radius:20px;box-shadow:0 5px 0 #24190A;padding:6px 10px 8px;overflow:hidden;text-align:left}' +
    '.dpv-card.none{background:rgba(255,255,255,.6)}' +
    '.dpv-card h3{margin:0;display:flex;align-items:center;gap:8px;font:800 clamp(18px,3.4vmin,30px)/1.1 ' + F + '}.dpv-card h3 b{background:#FFC531;border:3px solid #24190A;border-radius:999px;padding:0 10px}.dpv-card h3 small{margin-left:auto;font:800 clamp(11px,1.8vmin,14px)/1 "Noto Sans TC",system-ui,sans-serif;color:#5B4A7A}' +
    '.dpv-card ul{list-style:none;margin:4px 0 0;padding:0;flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-evenly}' +
    '.dpv-card li{display:grid;grid-template-columns:1.5em minmax(0,1fr) auto;gap:4px;align-items:center;font:800 clamp(13px,2.3vmin,19px)/1.15 "Noto Sans TC","PingFang TC",system-ui,sans-serif}.dpv-card li span:nth-child(2){white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.dpv-card li em{font-style:normal;color:#5B4A7A;font-weight:700;margin-left:6px}.dpv-card li .ok{color:#0F6B3A}.dpv-card li .ing{color:#B54708}.dpv-card li .no{color:#8A83A0}' +
    '.dpv-card .rs{align-self:flex-end;padding:6px 12px;font-size:clamp(12px,2vmin,16px);box-shadow:0 3px 0 #24190A}' +
    '.dpv-sp{margin:0;font:800 clamp(13px,2.3vmin,18px)/1.3 "Noto Sans TC","PingFang TC",system-ui,sans-serif;text-align:left}' +
    '@media (prefers-reduced-motion:reduce){.dpv-live.on i,.dpa-dots.bad{animation:none}}' +
    '@media print{.dpp,.dpp-ask,.dpa,.dpv{display:none!important}}';
  var root = null, open = false;
  function ensure() {
    if (root) return; var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    root = document.createElement('div'); root.className = 'dpp' + (TOP ? ' top' : '') + (LEFT ? ' left' : ''); document.body.appendChild(root);
    root.addEventListener('click', function (e) { e.stopPropagation(); });   /* 小卡裡面的按鈕會重畫，點它們不算「點到外面」 */
    document.addEventListener('click', function (e) { if (open && root && !root.contains(e.target)) { open = false; paint(); } });
  }
  function paint() {
    ensure(); root.hidden = !wanted(); var m = me(), it = items(), n = it.filter(function (x) { return x.done; }).length, nm = m ? nameOf(m) : '';
    var pill = '<button type="button" class="dpp-pill" aria-expanded="' + open + '" aria-label="我的學習進度，完成 ' + n + ' 樣，共 6 樣">' + (m ? '<b>' + m + ' 號</b>' + (nm ? esc(nm) : '') : '<b>?</b>我是幾號') + '<span class="dots" aria-hidden="true">' + it.map(function (x) { return x.done ? '🟢' : '⚪'; }).join('') + '</span></button>';
    var box = '';
    if (open) box = '<div class="dpp-box" role="dialog" aria-label="我的學習進度"><h2>' + (m ? m + ' 號' + (nm ? ' ' + esc(nm) : '') + '的進度' : '還沒選座號') + '</h2><ul>' + it.map(function (x) { return '<li><span aria-hidden="true">' + x.ic + '</span><span>' + x.t + (x.v ? '<small>' + esc(x.v) + '</small>' : '') + '</span><span class="' + (x.done ? 'ok' : 'no') + '">' + (x.done ? '✓ 完成' : x.v ? '進行中' : '還沒') + '</span></li>'; }).join('') +
      '</ul><div class="dpp-foot"><button type="button" class="chg">換座號</button><button type="button" class="adm">👩‍🏫 管理員</button></div></div>';
    root.innerHTML = box + pill;
    root.querySelector('.dpp-pill').onclick = function (e) { e.stopPropagation(); if (!me()) { ask(); return; } open = !open; paint(); };
    var c = root.querySelector('.chg'); if (c) c.onclick = function () { open = false; ask(); };
    var a = root.querySelector('.adm'); if (a) a.onclick = function () { open = false; paint(); pinPad(); };
  }
  /* 我是幾號？ */
  function ask() {
    ensure(); if (document.querySelector('.dpp-ask')) return;
    var d = document.createElement('div'); d.className = 'dpp-ask'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', '我是幾號');
    d.innerHTML = '<h2>我是幾號？</h2><p>按自己的座號。按錯了，可以點角落的小牌子換。</p><div class="dpp-seats">' + [1, 2, 3, 4, 5, 6].map(function (n) { var nm = nameOf(n); return '<button type="button" data-n="' + n + '">' + n + (nm ? '<small>' + esc(nm) + '</small>' : '') + '</button>'; }).join('') + '</div>';
    document.body.appendChild(d);
    [].forEach.call(d.querySelectorAll('[data-n]'), function (b) { b.onclick = function () { set('dp.me', b.dataset.n); try { var L = get('lunchboxlab.v1', null); if (L && typeof L === 'object') { L.seat = b.dataset.n; set('lunchboxlab.v1', L); } } catch (e) { } d.remove(); paint(); syncSoon(); }; });
  }
  /* 歸零（這台裝置這節課的紀錄；單字設定和名字留著） */
  function wipe() {
    ['dp.me', 'dp.book.v1', 'dp.song.v1', 'dp.ww', 'dp.rec.sum', 'dp.rec.team', 'dp.rec.pub.A', 'dp.rec.pub.B', 'dp.rec.menu.A', 'dp.rec.menu.B', 'dp.handin.who'].forEach(del);
    try { var L = get('lunchboxlab.v1', null); if (L && typeof L === 'object') { L.boxes = {}; L.post = {}; L.speed = {}; L.stamps = {}; L.scores = {}; L.groups = [0, 0]; L.catch = { A: [], B: [] }; L.srTurn = 'A'; L.rubric = {}; L.party = null; L.self = ''; L.next = ''; L.seat = ''; L.mywords = []; L.lamps = null; L.mode = 'pre'; set('lunchboxlab.v1', L); } } catch (e) { }
  }
  function reset(stay) {
    wipe(); lastSent = '';
    var go = function () { open = false; if (stay) { paint(); return; } if (/kids\.html/.test(location.pathname)) location.reload(); else { var k = /\/lunch-box-lab\//.test(location.pathname) ? '../diwali-party/kids.html' : 'kids.html'; location.href = k; } };
    try { var rq = indexedDB.deleteDatabase('dp-recorder'); rq.onsuccess = rq.onerror = rq.onblocked = go; setTimeout(go, 800); } catch (e) { go(); }
  }
  /* 老師的電腦被「全部歸零」：Speed Round 的分數歸零 */
  function resetSpeed() { try { var L = get('lunchboxlab.v1', null); if (L && typeof L === 'object') { L.speed = {}; L.groups = [0, 0]; L.catch = { A: [], B: [] }; L.srTurn = 'A'; set('lunchboxlab.v1', L); } } catch (e) { } lastSent = ''; if (/#speed\b/.test(location.hash || '')) location.reload(); }

  /* ---------- 和老師的 Google 同步（有設定才做） ---------- */
  var lastSent = '', syncBusy = false, syncAt = 0, soonT = 0;
  function post(body, ms) {
    var ep = EP(); if (!ep) return Promise.reject(new Error('no endpoint'));
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) { } }, ms || 9000);
    return fetch(ep, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined }).then(function (r) { clearTimeout(t); return r.json(); }, function (e) { clearTimeout(t); throw e; });
  }
  function syncTick() {
    if (!EP() || syncBusy || document.hidden || ADMIN_PAGE) return;
    var m = me(), sp = m ? null : speedSnap(), seat = m || (sp ? 'T' : ''); if (!seat) return;
    var st = m ? snap() : sp, sig = seat + JSON.stringify(st), body = { op: 'prog', seat: seat, dev: devId() }; if (sig !== lastSent) body.st = st;
    syncBusy = true;
    post(body).then(function (j) {
      syncBusy = false; if (!j || !j.ok) return; syncAt = Date.now(); if (body.st) lastSent = sig;
      var sy = get('dp.sync', {}) || {}, ts = +j.reset || 0;
      if (sy.seat !== seat) { set('dp.sync', { seat: seat, seen: ts }); return; }   /* 剛選這個座號：以前的歸零不算 */
      if (ts > (+sy.seen || 0)) { set('dp.sync', { seat: '', seen: ts }); if (seat === 'T') resetSpeed(); else reset(); }
    }, function () { syncBusy = false; });
  }
  function syncSoon() { clearTimeout(soonT); soonT = setTimeout(syncTick, 400); }

  /* ---------- 管理員 ---------- */
  function sha(s) { try { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) { var a = new Uint8Array(b), t = ''; for (var i = 0; i < a.length; i++) t += String.fromCharCode(a[i]); return btoa(t); }); } catch (e) { return Promise.resolve(''); } }
  var adminOk = false;
  function pinPad() {
    ensure(); if (adminOk) { admin(); return; } if (document.querySelector('.dpa')) return;
    var d = document.createElement('div'), pin = ''; d.className = 'dpa'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', '管理員密碼');
    d.innerHTML = '<h2>管理員密碼</h2><div class="dpa-dots" aria-hidden="true"><i></i><i></i><i></i></div><p role="status" style="margin:0;min-height:1.3em"></p><div class="dpa-keys">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button type="button" data-k="' + n + '">' + n + '</button>'; }).join('') + '<button type="button" class="x" data-k="x">取消</button><button type="button" data-k="0">0</button><button type="button" class="x" data-k="b">⌫</button></div>';
    document.body.appendChild(d);
    var dots = d.querySelectorAll('.dpa-dots i'), box = d.querySelector('.dpa-dots'), msg = d.querySelector('p');
    function show() { [].forEach.call(dots, function (x, i) { x.className = i < pin.length ? 'on' : ''; }); }
    function key(k) {
      if (k === 'x') { off(); d.remove(); return; } if (k === 'b') { pin = pin.slice(0, -1); show(); return; } if (pin.length >= 3) return;
      pin += k; show(); if (pin.length < 3) return;
      sha('dp-admin:' + pin).then(function (h) { if (h === PIN_H) { adminOk = true; off(); d.remove(); admin(); } else { pin = ''; show(); msg.textContent = '密碼不對，再試一次。'; box.classList.remove('bad'); void box.offsetWidth; box.classList.add('bad'); } });
    }
    function onKey(e) { if (/^[0-9]$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('b'); else if (e.key === 'Escape') key('x'); }
    function off() { removeEventListener('keydown', onKey, true); }
    addEventListener('keydown', onKey, true);
    [].forEach.call(d.querySelectorAll('[data-k]'), function (b) { b.onclick = function () { key(b.dataset.k); }; });
  }
  var av = null, avT = 0, avData = null, avErr = '', avAt = 0, avArm = '', avSkew = 0;
  function ago(ms) { var s = Math.max(0, Math.round(ms / 1000)); return s < 5 ? '剛剛' : s < 60 ? s + ' 秒前' : s < 3600 ? Math.round(s / 60) + ' 分鐘前' : '很久以前'; }
  function adminDraw() {
    if (!av) return; var ep = EP(), m = me(), seats = (avData && avData.seats) || {}, now = Date.now() + avSkew;
    var cards = [1, 2, 3, 4, 5, 6].map(function (n) {
      var k = String(n), mine = m === k, rec = mine ? { at: now, st: snap() } : seats[k], nm = nameOf(n), it = rec ? itemsOf(rec.st) : null;
      return '<div class="dpv-card' + (rec ? '' : ' none') + '"><h3><b>' + n + ' 號</b>' + (nm ? esc(nm) : '') + '<small>' + (mine ? '這台平板' : rec ? ago(now - rec.at) : ep ? '還沒有資料' : '在別台平板') + '</small></h3><ul>' +
        (it || itemsOf({})).map(function (x) { return '<li><span aria-hidden="true">' + x.ic + '</span><span>' + x.t + (x.v ? '<em>' + esc(x.v) + '</em>' : '') + '</span><span class="' + (x.done ? 'ok' : x.v ? 'ing' : 'no') + '">' + (x.done ? '✓' : x.v ? '…' : '—') + '</span></li>'; }).join('') +
        '</ul>' + (rec || ep ? '<button type="button" class="rs" data-rs="' + k + '">' + (avArm === k ? '再按一次：' + n + ' 號歸零' : '歸零') + '</button>' : '') + '</div>';
    }).join('');
    var T = seats.T && seats.T.st, mineSp = speedSnap(), sp = T || mineSp, spTxt = '';
    if (sp) spTxt = '<p class="dpv-sp">⚡ Speed Round：A 隊抓到 ' + ((sp.c || [0, 0])[0]) + ' 隻、B 隊 ' + ((sp.c || [0, 0])[1]) + ' 隻　｜　說對／輪到：' + [1, 2, 3, 4, 5, 6].map(function (n) { var x = (sp.sp || {})[n]; return n + ' 號 ' + (x ? x[0] + '／' + x[1] : '—'); }).join('　') + '</p>';
    var live = !ep ? '<span class="dpv-live"><i></i>只有這台的紀錄</span>' : avErr ? '<span class="dpv-live bad"><i></i>連不上：' + esc(avErr) + '</span>' : '<span class="dpv-live on"><i></i>即時　' + (avAt ? ago(Date.now() - avAt) + '更新' : '連線中…') + '</span>';
    av.innerHTML = '<div class="dpv-top"><h2>全班即時進度</h2>' + live + '<span class="sp"></span><button type="button" class="rs" data-rs="all">' + (avArm === 'all' ? '再按一次：全部歸零' : '全部歸零') + '</button><button type="button" class="cl" data-x="1">✕ 關閉</button></div>' +
      (ep ? '' : '<p class="dpv-note">還沒有設定「全班同步」，所以這裡只看得到這一台平板自己的紀錄。要在一個畫面即時看六位學生：請老師做一次 Google 的設定（觀課入口 →「收成果」頁有步驟，約 3 分鐘），之後每台平板每 5 秒自動更新。</p>') +
      '<div class="dpv-grid">' + cards + '</div>' + spTxt;
    av.querySelector('[data-x]').onclick = adminClose;
    [].forEach.call(av.querySelectorAll('[data-rs]'), function (b) { b.onclick = function () { adminReset(b.dataset.rs); }; });
  }
  function adminPoll() {
    if (!av) return; var ep = EP(); if (!ep) { adminDraw(); return; }
    post({ op: 'progall', pin: PIN_H }, 8000).then(function (j) { if (!av) return; if (j && j.ok) { avData = j; avErr = ''; avAt = Date.now(); avSkew = (+j.now || Date.now()) - Date.now(); } else avErr = j && j.err === 'pin' ? '密碼和老師的設定不一樣' : j && j.err === 'wait' ? '試太多次，15 分鐘後再試' : '程式要更新（請重新部署第 3 版）'; adminDraw(); }, function () { if (!av) return; avErr = '網路不通'; adminDraw(); });
  }
  function adminReset(who) {
    if (avArm !== who) { avArm = who; adminDraw(); setTimeout(function () { if (avArm === who) { avArm = ''; adminDraw(); } }, 4000); return; }
    avArm = ''; var m = me(), local = who === 'all' || who === m;
    var done = function () { if (local) { if (who === 'all') resetSpeed(); reset(true); } adminPoll(); adminDraw(); };
    if (EP()) post({ op: 'progreset', pin: PIN_H, seat: who }, 8000).then(function (j) { if (j && j.ok) { avData = j; avAt = Date.now(); } done(); }, done); else done();
  }
  function admin() {
    ensure(); if (av) return; av = document.createElement('div'); av.className = 'dpv'; av.setAttribute('role', 'dialog'); av.setAttribute('aria-label', '全班即時進度'); document.body.appendChild(av);
    adminDraw(); adminPoll(); avT = setInterval(function () { if (!document.hidden) adminPoll(); }, 3000);
  }
  function adminClose() { clearInterval(avT); if (av) av.remove(); av = null; avArm = ''; if (ADMIN_PAGE) { try { history.length > 1 ? history.back() : (location.href = './'); } catch (e) { } } else paint(); }

  /* 繪本：記下讀到第幾頁（繪本自己不存東西，由這裡看） */
  function watchBook() { if (!window.BOOK || !/book\.html/.test(location.pathname)) return; try { var p = (window.BOOK.page | 0) + 1, o = get('dp.book.v1', {}) || {}; if (window.BOOK.mode !== undefined && p > (o.page || 0)) set('dp.book.v1', { page: p, at: Date.now() }); } catch (e) { } }
  var last = '';
  function tick() { watchBook(); var sig = me() + '|' + JSON.stringify(items().map(function (x) { return [x.v, x.done]; })) + '|' + nameOf(me()); if (sig !== last) { last = sig; if (!open) paint(); syncSoon(); if (av) adminDraw(); } }
  function start() {
    paint(); if (ADMIN_PAGE) pinPad(); else if (ASK && !me()) ask();
    setInterval(tick, 1500); setInterval(syncTick, 5000); syncSoon();
    addEventListener('hashchange', function () { open = false; paint(); }); addEventListener('storage', tick); document.addEventListener('visibilitychange', function () { tick(); if (!document.hidden) syncSoon(); }); addEventListener('pageshow', function () { last = ''; tick(); });
    if (/[#&]admin\b/.test(location.hash || '')) pinPad();
  }
  window.DPProgress = { items: items, me: me, ask: ask, reset: reset, paint: paint, admin: pinPad, snap: snap, endpoint: EP };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
