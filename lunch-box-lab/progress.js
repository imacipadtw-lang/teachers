/* 學習進度小卡（115.12.26 管理者：「學生一開始會輸入他們的編號，進入後就會一直將學習進度記錄在右下角」
   「讓同學跟老師參考」「並且能讓老師重新歸零設定，以便測試」）。

   每一個學生用的頁面（學生入口、繪本、聽歌按答案、Lunch Box Lab、錄音站）都載入這一支：
   - 右下角一顆小牌子：幾號（有設定名字就加名字）＋完成了幾樣；點開看六樣的進度。
   - 學生入口第一次打開會先問「我是幾號？」。
   - 點開以後最下面有「老師：重新歸零」（按兩次），把這台裝置這節課的紀錄清掉，回到「我是幾號？」。
   進度只存在這台裝置（localStorage），不上傳、不含姓名以外的資料；名字只在裝置上（lunchboxlab.names.v1）。
   嵌在上課簡報裡（iframe）的時候不顯示。 */
(function () {
  'use strict';
  var inFrame = false; try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
  if (inFrame || window.DPProgress) return;
  var cs = document.currentScript, ASK = !!(cs && cs.dataset.ask === '1');
  var TOP = !!(cs && cs.dataset.pos === 'top');
  /* Lunch Box Lab 裡老師用大螢幕的頁面（首頁、Speed Round、教師工具…）不放小卡，學生自己練習的頁面才放 */
  var EMB = false; try { EMB = window.self !== window.top; } catch (e) { EMB = true; }
  function wanted() { if (EMB) return false; if (!/\/lunch-box-lab\/(index\.html)?$/.test(location.pathname)) return true; return /^#(spin|party|self|catch|pack|build|impostor)\b/.test(location.hash || ''); }
  function get(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function del(k) { try { localStorage.removeItem(k); } catch (e) { } }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nameOf(n) { var o = get('lunchboxlab.names.v1', {}) || {}, v = String(o[n] || '').replace(/[<>&"'`\\\s]/g, '').slice(0, 6); return v.length >= 3 ? v.slice(-2) : v; }
  function me() { var v = String(get('dp.me', '') || ''); return /^[1-6]$/.test(v) ? v : ''; }

  /* 六樣進度：從各頁自己存的紀錄讀出來，這裡不另外算分 */
  function items() {
    var L = get('lunchboxlab.v1', {}) || {}, bk = get('dp.book.v1', null), sg = get('dp.song.v1', null), rc = get('dp.rec.sum', null);
    var words = Array.isArray(L.words) && L.words.length ? L.words.length : 11, bx = L.boxes || {}, rated = 0, okN = 0;
    Object.keys(bx).forEach(function (k) { if (bx[k]) rated++; if (bx[k] >= 2) okN++; });
    var party = L.party && Array.isArray(L.party.foods) && L.party.foods.length >= 3;
    return [
      { ic: '📖', t: '繪本', v: bk && bk.page ? '讀到第 ' + bk.page + ' 頁' : '', done: !!(bk && bk.page >= 8) },
      { ic: '🎵', t: '聽歌按答案', v: sg ? '答對 ' + sg.right + '／' + sg.total : '', done: !!sg },
      { ic: '🎉', t: 'Party Menu', v: party ? L.party.foods.join('、') : '', done: !!party },
      { ic: '🎤', t: '錄音站', v: rc && rc.n ? '錄了 ' + rc.n + ' 句　★ ' + rc.stars + '／' + rc.max : '', done: !!(rc && rc.n >= 3) },
      { ic: '🎡', t: '轉一轉', v: rated ? okN + '／' + words + ' 個字有點熟以上' : '', done: rated > 0 && okN >= words },
      { ic: '🚦', t: '我學會了嗎', v: { '✔': '🟢 我會說了', '△': '🟡 有點會', '?': '🔴 還需要幫忙' }[L.self] || '', done: !!L.self }
    ];
  }

  var css = '.dpp{position:fixed;right:calc(8px + env(safe-area-inset-right,0px));bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:95;font:800 15px/1.2 "Baloo 2","Noto Sans TC","PingFang TC",system-ui,sans-serif;color:#24190A}' +
    '.dpp-pill{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:5px 12px;border-radius:999px;border:3px solid #24190A;background:#fff;color:#24190A;font:inherit;cursor:pointer;box-shadow:0 4px 0 #24190A}' +
    '.dpp-pill b{background:#FFC531;border-radius:999px;padding:1px 9px;border:2px solid #24190A}' +
    '.dpp-pill .dots{letter-spacing:1px;font-size:12px}' +
    '.dpp-box{position:absolute;right:0;bottom:calc(100% + 8px);width:min(320px,86vw);background:#fff;border:4px solid #24190A;border-radius:20px;box-shadow:0 6px 0 #24190A;padding:10px 12px}' +
    '.dpp-box h2{margin:0 0 6px;font:800 19px/1.2 "Baloo 2","Noto Sans TC","PingFang TC",system-ui,sans-serif;color:#4B1FA6}' +
    '.dpp-box ul{list-style:none;margin:0;padding:0}.dpp-box li{display:grid;grid-template-columns:1.6em 1fr auto;gap:4px;align-items:center;padding:4px 0;border-top:2px dashed #E6DDF5;font:700 15px/1.25 "Noto Sans TC","PingFang TC",system-ui,sans-serif}' +
    '.dpp-box li small{display:block;color:#5B4A7A;font-size:13px}.dpp-box li .ok{color:#0F6B3A;font-weight:900}.dpp-box li .no{color:#8A83A0}' +
    '.dpp-foot{display:flex;gap:8px;justify-content:space-between;margin-top:8px}.dpp-foot button{font:800 13px/1 "Baloo 2","Noto Sans TC","PingFang TC",system-ui,sans-serif;padding:8px 10px;border-radius:999px;border:2px solid #24190A;background:#F3EEFF;color:#24190A;cursor:pointer}' +
    '.dpp-foot .rst{background:#FFE1DC}' +
    '.dpp-ask{position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(10px,2.4vh,22px);padding:16px;text-align:center;background:linear-gradient(160deg,#FFF6D6,#FFE1EE 55%,#E3F7FF);font:800 20px/1.3 "Baloo 2","Noto Sans TC","PingFang TC",system-ui,sans-serif;color:#2A1746}' +
    '.dpp-ask h2{margin:0;font:800 clamp(34px,8vmin,84px)/1.05 "Baloo 2","Noto Sans TC","PingFang TC",system-ui,sans-serif;color:#4B1FA6}.dpp-ask p{margin:0;font-size:clamp(16px,3vmin,26px)}' +
    '.dpp-seats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(10px,2.4vmin,22px);width:min(94vw,860px)}' +
    '.dpp-seats button{min-height:clamp(90px,22vh,200px);border-radius:clamp(20px,4vmin,36px);border:5px solid #24190A;box-shadow:0 8px 0 #24190A;font:800 clamp(40px,10vmin,96px)/1 "Baloo 2","Noto Sans TC","PingFang TC",system-ui,sans-serif;color:#24190A;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}' +
    '.dpp-seats button small{font:900 clamp(16px,3.4vmin,30px)/1.1 "Noto Sans TC","PingFang TC",system-ui,sans-serif}' +
    '.dpp-seats button:nth-child(1){background:#FFC531}.dpp-seats button:nth-child(2){background:#FF8AC0}.dpp-seats button:nth-child(3){background:#5FE6D2}.dpp-seats button:nth-child(4){background:#B9A2FF}.dpp-seats button:nth-child(5){background:#9BE36B}.dpp-seats button:nth-child(6){background:#FFB07A}' +
    '.dpp-seats button:active{transform:translateY(5px);box-shadow:0 3px 0 #24190A}' +
    '.dpp.top{bottom:auto;top:calc(8px + env(safe-area-inset-top,0px))}.dpp.top .dpp-box{bottom:auto;top:calc(100% + 8px)}.dpp[hidden]{display:none}' +
    '@media print{.dpp,.dpp-ask{display:none!important}}';
  var root = null, open = false, armed = 0;
  function ensure() {
    if (root) return; var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    root = document.createElement('div'); root.className = 'dpp' + (TOP ? ' top' : ''); document.body.appendChild(root);
    root.addEventListener('click', function (e) { e.stopPropagation(); });   /* 小卡裡面的按鈕會重畫，點它們不算「點到外面」 */
    document.addEventListener('click', function (e) { if (open && root && !root.contains(e.target)) { open = false; paint(); } });
  }
  function paint() {
    ensure(); root.hidden = !wanted(); var m = me(), it = items(), n = it.filter(function (x) { return x.done; }).length, nm = m ? nameOf(m) : '';
    var pill = '<button type="button" class="dpp-pill" aria-expanded="' + open + '" aria-label="我的學習進度，完成 ' + n + ' 樣，共 6 樣">' + (m ? '<b>' + m + ' 號</b>' + (nm ? esc(nm) : '') : '<b>?</b>我是幾號') + '<span class="dots" aria-hidden="true">' + it.map(function (x) { return x.done ? '🟢' : '⚪'; }).join('') + '</span></button>';
    var box = '';
    if (open) box = '<div class="dpp-box" role="dialog" aria-label="我的學習進度"><h2>' + (m ? m + ' 號' + (nm ? ' ' + esc(nm) : '') + '的進度' : '還沒選座號') + '</h2><ul>' + it.map(function (x) { return '<li><span aria-hidden="true">' + x.ic + '</span><span>' + x.t + (x.v ? '<small>' + esc(x.v) + '</small>' : '') + '</span><span class="' + (x.done ? 'ok' : 'no') + '">' + (x.done ? '✓ 完成' : x.v ? '進行中' : '還沒') + '</span></li>'; }).join('') +
      '</ul><div class="dpp-foot"><button type="button" class="chg">換座號</button><button type="button" class="rst">' + (armed ? '再按一次：全部歸零' : '老師：重新歸零') + '</button></div></div>';
    root.innerHTML = box + pill;
    root.querySelector('.dpp-pill').onclick = function (e) { e.stopPropagation(); if (!me()) { ask(); return; } open = !open; armed = 0; paint(); };
    var c = root.querySelector('.chg'); if (c) c.onclick = function () { open = false; ask(); };
    var r = root.querySelector('.rst'); if (r) r.onclick = function () { if (!armed) { armed = 1; paint(); setTimeout(function () { if (armed) { armed = 0; if (open) paint(); } }, 4000); return; } reset(); };
  }
  /* 我是幾號？ */
  function ask() {
    ensure(); if (document.querySelector('.dpp-ask')) return;
    var d = document.createElement('div'); d.className = 'dpp-ask'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', '我是幾號');
    d.innerHTML = '<h2>我是幾號？</h2><p>按自己的座號。按錯了，可以在右下角換。</p><div class="dpp-seats">' + [1, 2, 3, 4, 5, 6].map(function (n) { var nm = nameOf(n); return '<button type="button" data-n="' + n + '">' + n + (nm ? '<small>' + esc(nm) + '</small>' : '') + '</button>'; }).join('') + '</div>';
    document.body.appendChild(d);
    [].forEach.call(d.querySelectorAll('[data-n]'), function (b) { b.onclick = function () { set('dp.me', b.dataset.n); try { var L = get('lunchboxlab.v1', null); if (L && typeof L === 'object') { L.seat = b.dataset.n; set('lunchboxlab.v1', L); } } catch (e) { } d.remove(); paint(); }; });
  }
  /* 老師：重新歸零（這台裝置這節課的紀錄；單字設定和名字留著） */
  function reset() {
    ['dp.me', 'dp.book.v1', 'dp.song.v1', 'dp.rec.sum', 'dp.rec.team', 'dp.rec.pub.A', 'dp.rec.pub.B', 'dp.rec.menu.A', 'dp.rec.menu.B', 'dp.handin.who'].forEach(del);
    try { var L = get('lunchboxlab.v1', null); if (L && typeof L === 'object') { L.boxes = {}; L.post = {}; L.speed = {}; L.stamps = {}; L.scores = {}; L.groups = [0, 0]; L.catch = { A: [], B: [] }; L.srTurn = 'A'; L.rubric = {}; L.party = null; L.self = ''; L.next = ''; L.seat = ''; L.mywords = []; L.lamps = null; L.mode = 'pre'; set('lunchboxlab.v1', L); } } catch (e) { }
    var go = function () { armed = 0; open = false; if (/kids\.html/.test(location.pathname)) location.reload(); else { var k = /\/lunch-box-lab\//.test(location.pathname) ? '../diwali-party/kids.html' : 'kids.html'; location.href = k; } };
    try { var rq = indexedDB.deleteDatabase('dp-recorder'); rq.onsuccess = rq.onerror = rq.onblocked = go; setTimeout(go, 800); } catch (e) { go(); }
  }
  /* 繪本：記下讀到第幾頁（繪本自己不存東西，由這裡看） */
  function watchBook() { if (!window.BOOK || !/book\.html/.test(location.pathname)) return; try { var p = (window.BOOK.page | 0) + 1, o = get('dp.book.v1', {}) || {}; if (window.BOOK.mode !== undefined && p > (o.page || 0)) set('dp.book.v1', { page: p, at: Date.now() }); } catch (e) { } }
  var last = '';
  function tick() { watchBook(); var sig = me() + '|' + JSON.stringify(items().map(function (x) { return [x.v, x.done]; })) + '|' + nameOf(me()); if (sig !== last) { last = sig; if (!open) paint(); } }
  function start() { paint(); if (ASK && !EMB && !me()) ask(); setInterval(tick, 1500); addEventListener('hashchange', function () { open = false; paint(); }); addEventListener('storage', tick); document.addEventListener('visibilitychange', tick); addEventListener('pageshow', function () { last = ''; tick(); }); }
  window.DPProgress = { items: items, me: me, ask: ask, reset: reset, paint: paint };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
