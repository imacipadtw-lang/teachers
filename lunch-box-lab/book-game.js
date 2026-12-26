/* 立體繪本「找一找」＝抓寶（115.12.26 管理者定的玩法，只有這一個玩法）
   每一頁（第 2～6 頁）跳出一個線索 → 把東西找出來 → Can you count it? → 答對才抓得到這一頁的寶物（立體，可以轉 360 度），
   飛進上面的徽章空格，自動到下一頁。答錯：寶物跑走，提示說明該怎麼答，換一個線索再找。
   不答也可以翻頁，只是那一頁的空格還是空的。五格都抓到：跳出 YOU WIN!，遊戲結束。
   紀錄只在這一次打開的畫面裡，不寫進裝置。 */
window.BookGame = function (B) {
  'use strict';
  const $ = B.$, RM = matchMedia('(prefers-reduced-motion:reduce)').matches, PAGES = Object.keys(B.CLUES).map(Number);
  const FIRST = { 1: 0, 2: 1, 3: 2, 4: 1, 5: 2 };   /* 第一次各頁用哪一個線索：一個、三個、數不出來的輪著來 */
  const S = { got: {}, i: Object.assign({}, FIRST), won: false, lost: false, on: false }; let wait = 0, box = null, fly = null, dragT = 0;
  const n = () => Object.keys(S.got).length, all = () => n() === PAGES.length;
  const target = p => B.CLUES[p] && !S.got[p] ? B.CLUES[p][S.i[p] % 3] : null;

  /* 上面的徽章空格：空的是問號，點了翻到那一頁；抓到的點了可以再拿出來轉 */
  function paint(hide) {
    $('slots').innerHTML = PAGES.map(p => { const k = S.got[p], ok = k && p !== hide, c = B.CH(); return `<button type="button" class="slot${ok ? ' on' : ''}" data-p="${p}" aria-label="${ok ? '第 ' + (p + 1) + ' 頁的寶物，抓到了，點一下可以轉著看' : '第 ' + (p + 1) + ' 頁的寶物，還沒抓到'}">${ok ? (c ? `<img src="${c.snap(k)}" alt="">` : B.art(k)) : '<b aria-hidden="true">?</b>'}</button>`; }).join('');
    $('slots').querySelectorAll('button').forEach(b => b.onclick = () => { const p = +b.dataset.p; if (S.on) return; if (b.classList.contains('on')) look(S.got[p]); else if (p !== B.page()) B.goto(p); else B.sayClue(); });
  }
  const slot = p => $('slots').querySelector(`[data-p="${p}"]`);
  function place(w, h) { const top = $('panel').getBoundingClientRect().top, y0 = $('top').getBoundingClientRect().bottom, s = Math.round(Math.min(innerWidth * 0.98, Math.max(230, (top - y0) * 1.12), 900)); return { x: innerWidth / 2, y: Math.max(y0 - s * 0.05 + s / 2, top - s / 2 + 4), w: w || s, h: h || s }; }
  function veil(v, tap) { $('veil').hidden = !v; $('veil').classList.toggle('tap', !!tap); }
  /* 從徽章拿出來看 */
  function look(k) { const c = B.CH(); if (!c) return; B.quiet(); box = place(); veil(true, true); c.hold(k, box, false); B.fx.pop(4); }

  /* 答對：立體寶物跳出來；聲音都播完、也沒有人正在轉它，才飛進空格 */
  function caught(p, k) { S.got[p] = k; S.on = true; paint(p); veil(true); box = place(); const c = B.CH(); if (c) c.hold(k, box, true); }
  function stow(p) {
    clearTimeout(wait); const c = B.CH(); if (c && (c.dragging || performance.now() - c.touched < 1800)) { wait = setTimeout(() => stow(p), 300); return; }
    const end = () => { stopFly(); paint(); const s = slot(p); if (s) s.classList.add('bump'); B.fx.tick(); B.fx.bell(); wait = setTimeout(() => { S.on = false; if (all() && !S.won) win(); else B.goto(PAGES.find(x => x > p && !S.got[x]) || PAGES.find(x => !S.got[x]) || p + 1); }, 700); };
    if (!c || RM || !document.body.animate) { if (c) c.stop(); veil(false); end(); return; }
    const e = fly = document.createElement('img'), r = slot(p).getBoundingClientRect(), at = (x, y, s, a) => `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${a}deg) scale(${s})`; e.className = 'flyer'; e.alt = ''; e.src = c.snap(S.got[p]); e.style.width = box.h * 0.8 + 'px'; document.body.appendChild(e); c.stop(); veil(false); B.fx.whoosh();
    e.animate([{ transform: at(box.x, box.y, 1, 0) }, { transform: at(box.x, box.y - 20, 1.08, -12), offset: 0.25, easing: 'ease-in' }, { transform: at(r.left + r.width / 2, r.top + r.height / 2, r.width / (box.h * 0.8), 360) }], { duration: 950, fill: 'both' }).onfinish = () => { if (fly === e) end(); };
  }
  function stopFly() { if (fly) { fly.remove(); fly = null; } }
  /* 翻頁、換讀法、離開：收起來（已經抓到的不會不見） */
  function stop() { clearTimeout(wait); stopFly(); S.on = S.lost = false; veil(false); if (!$('win').hidden) $('win').hidden = true; paint(); }

  /* 全部過關 */
  function win() {
    S.won = true; S.on = true; B.quiet(); B.party(); B.fx.boom(); veil(false); $('win').hidden = false; const r = $('win-s').getBoundingClientRect(), c = B.CH(); $('win-s').innerHTML = '';
    if (c) c.line(PAGES.map(p => S.got[p]), { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }); else $('win-s').innerHTML = PAGES.map(p => B.art(S.got[p])).join('');
    B.play('cheer2', { end: () => { if (!$('win').hidden) B.play('win'); } }); $('win-again').focus({ preventScroll: true });
  }
  function again() { S.got = {}; S.won = false; PAGES.forEach(p => { S.i[p] = (S.i[p] + 1) % 3; }); B.quiet(); stop(); B.reset(); B.goto(PAGES[0]); }
  function close() { B.quiet(); stop(); B.clue(); }
  $('win-again').onclick = again; $('win-x').onclick = close; $('veil').onclick = () => { if (!S.on) { B.quiet(); veil(false); } }; paint();
  return { S, target, paint, caught, stow, stop, win, close, all, n, again, escape(p) { S.lost = true; S.i[p] = (S.i[p] + 1) % 3; }, back() { S.lost = false; } };
};
