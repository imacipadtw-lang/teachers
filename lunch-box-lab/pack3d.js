/* Pack the Box: the stage.
   LBLPack.stage(el, o) draws a festival kitchen with
     - a turntable of foods that really turns: drag it or flick it (it keeps turning, then comes to rest on a place);
       every food on it is a real button, so a tap, the keyboard and a screen reader all work;
     - a lunch box built with CSS 3D (floor, four walls, rim, a clear lid): drag it to look at it from any side.
   The game itself (which food is right, the stars, the voice) stays in app.html; this file only draws and moves things.
   o: { n: slots in the box, motion(): may things move, tick(): a place went past, later(fn, ms): a timer the page clears }
   No picture files and no library: SVG and CSS made here. */
(function () {
  'use strict';
  const RAD = Math.PI / 180, TILT = 0.42;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* the top of the turntable: a brass tray with a lotus painted on it */
  const TOP = (() => {
    let s = '<svg viewBox="-100 -100 200 200" focusable="false" aria-hidden="true"><defs>' +
      '<radialGradient id="pk-brass" cx="34%" cy="28%" r="85%"><stop offset="0" stop-color="#FFF3C4"/><stop offset=".5" stop-color="#F1B63A"/><stop offset="1" stop-color="#9A5D0C"/></radialGradient>' +
      '<radialGradient id="pk-plum" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#7A2A78"/><stop offset=".7" stop-color="#4A1558"/><stop offset="1" stop-color="#2C0C3A"/></radialGradient></defs>' +
      '<circle r="100" fill="url(#pk-brass)"/><circle r="91" fill="url(#pk-plum)"/><circle r="84" fill="none" stroke="#FFD98A" stroke-width="1.4" stroke-dasharray="1 5.6" stroke-linecap="round"/>';
    const outer = ['#19B5A5', '#F0457F', '#FFB627', '#8B7BFF'];
    for (let i = 0; i < 8; i++) s += `<g transform="rotate(${45 * i})"><path d="M0 30 C22 44 22 66 0 80 C-22 66 -22 44 0 30Z" fill="${outer[i % 4]}"/><path d="M0 40 C11 49 11 60 0 70 C-11 60 -11 49 0 40Z" fill="#fff" opacity=".2"/><circle cy="55" r="3.2" fill="#FFF3DC"/></g>`;
    for (let i = 0; i < 8; i++) s += `<path transform="rotate(${45 * i + 22.5})" d="M0 10 C9 17 9 28 0 36 C-9 28 -9 17 0 10Z" fill="${i % 2 ? '#FFE39A' : '#FF8A3D'}"/>`;
    for (let i = 0; i < 4; i++) s += `<circle transform="rotate(${90 * i + 22.5})" cy="-86" r="3.4" fill="#FFF3DC"/>`;   /* four studs: you can see it turn */
    return s + '<circle r="9" fill="url(#pk-brass)" stroke="#8A560F" stroke-width="1.2"/></svg>';
  })();
  const lights = () => {
    const n = 17; let d = 'M-2 4', s = '';
    for (let i = 0; i <= n; i++) { const x = (i / n) * 100, y = 5 + 7 * Math.sin((i / n) * Math.PI * 3) * (i % 2 ? 1 : .4) + (i % 2 ? 6 : 0); d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
      if (i > 0 && i < n) s += `<i class="pk-bulb" style="left:${x.toFixed(1)}%;top:${(y / 24 * 100).toFixed(1)}%;--c:${['#FFC233', '#FF8FB5', '#9FF0E2', '#FFE9C4'][i % 4]}"></i>`; }
    return `<svg viewBox="0 0 100 24" preserveAspectRatio="none" focusable="false" aria-hidden="true"><path d="${d}" fill="none" stroke="#FFD98A" stroke-width="1.5" opacity=".7" vector-effect="non-scaling-stroke"/></svg>${s}`;
  };

  /* textures for a food's body and back, drawn once from its picture: the body is the same shape a little darker,
     the back is the same shape seen from behind (mirrored) in the food's own colour, so the face does not show through.
     The picture is an inline SVG (clay characters), an <img> (photos) or an emoji. */
  const TEX = new Map(), PAD = 0.15, TW = 240, NS = 20, NX = 9, XS = Array.from({ length: NX }, (_, j) => (j / (NX - 1) - 0.5) * 0.76);
  function texture(html) {
    const key = html.replace(/\b(id|href|url\(#)[^\s>)]*/g, ''); if (TEX.has(key)) return TEX.get(key);
    const pr = new Promise(res => {
      try {
        const d = document.createElement('div'); d.innerHTML = html;
        const svg = d.querySelector('svg'), im = d.querySelector('img'), emo = d.querySelector('.emo');
        const cv = document.createElement('canvas'); cv.width = cv.height = TW; const x = cv.getContext('2d'); if (!x) return res(null);
        const make = draw => {
          let src0 = null; try { src0 = cv.toDataURL(); } catch (e) {}
          const plain = src => ({ body: Array.from({ length: NS }, (_, i) => ({ src, filter: `brightness(${(0.8 - 0.2 * i / NS).toFixed(2)}) saturate(1.15)` })), back: { src, filter: 'brightness(.62) saturate(1.1) blur(1.5px)' } });
          let px = null; try { px = x.getImageData(0, 0, TW, TW).data; } catch (e) {}
          if (!px || !src0) return res(src0 ? plain(src0) : null);
          let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < px.length; i += 16) if (px[i + 3] > 200) { r += px[i]; g += px[i + 1]; b += px[i + 2]; n++; }
          if (!n) return res(null); r /= n; g /= n; b /= n;
          const tint = (k, a) => `rgba(${(r * k) | 0},${(g * k) | 0},${(b * k) | 0},${a})`;
          /* The solid: every point (x, y) of the picture's outline, as deep (front to back) as the food is wide on that row, so it is round
             like the real thing.  It is drawn as slices: NS from front to back and NX from left to right, each the exact cut through that solid,
             in the food's own colour, lit from the upper left. */
          const base = () => { x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, TW, TW); draw(); const id = x.getImageData(0, 0, TW, TW), q = id.data;
            for (let i = 3; i < q.length; i += 4) q[i] = q[i] > 150 ? 255 : 0; return id; };   /* solid only: no steam or glow */
          const B = base(), q0 = B.data, R = [], IN = TW * (1 - 2 * PAD);
          for (let y = 0; y < TW; y++) { let a = -1, b = -1; for (let xx = 0; xx < TW; xx++) if (q0[(y * TW + xx) * 4 + 3]) { if (a < 0) a = xx; b = xx; } R.push(a < 0 ? 0 : Math.min(1, 1.1 * (b - a + 1) / IN)); }
          const paint = (id, g) => { x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, TW, TW); x.putImageData(id, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, TW, TW); return { src: cv.toDataURL() }; };
          const lit = k => { const gr = x.createRadialGradient(TW * 0.4, TW * 0.32, TW * 0.04, TW * 0.5, TW * 0.5, TW * 0.62); gr.addColorStop(0, tint(k * 1.15, 1)); gr.addColorStop(1, tint(k * 0.7, 1)); return gr; };
          const body = [];
          for (let i = 1; i <= NS; i++) { const d = Math.abs((0.5 - i / (NS + 1)) * 2), id = x.createImageData(TW, TW), q = id.data;
            for (let y = 0; y < TW; y++) if (R[y] >= d) for (let xx = 0; xx < TW; xx++) { const j = (y * TW + xx) * 4 + 3; q[j] = q0[j]; }
            body.push(paint(id, lit(0.98 - 0.3 * i / (NS + 1)))); }
          const side = [];
          for (let j = 0; j < NX; j++) { const X = Math.round(TW / 2 + XS[j] * IN), id = x.createImageData(TW, TW), q = id.data;
            for (let y = 0; y < TW; y++) if (q0[(y * TW + X) * 4 + 3]) { const hw = R[y] * IN / 2; for (let sx = Math.ceil(TW / 2 - hw); sx <= TW / 2 + hw; sx++) q[(y * TW + sx) * 4 + 3] = 255; }
            const gs = x.createLinearGradient(0, 0, TW, 0); gs.addColorStop(0.15, tint(0.62, 1)); gs.addColorStop(0.5, tint(0.85, 1)); gs.addColorStop(0.85, tint(1.02, 1)); side.push(paint(id, gs)); }
          /* the back: the outline seen from behind (mirrored) */
          x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, TW, TW); x.putImageData(B, 0, 0); const flip = document.createElement('canvas'); flip.width = flip.height = TW;
          const fx2 = flip.getContext('2d'); fx2.translate(TW, 0); fx2.scale(-1, 1); fx2.drawImage(cv, 0, 0); x.clearRect(0, 0, TW, TW); x.drawImage(flip, 0, 0);
          x.globalCompositeOperation = 'source-atop'; x.fillStyle = lit(0.8); x.fillRect(0, 0, TW, TW); const back = { src: cv.toDataURL() };
          res({ body, back, side });
        };
        const fromImg = (src, fit) => { const I = new Image(); I.onload = () => { const draw = () => { const p = TW * PAD, w = TW - 2 * p; if (fit) { const k = Math.min(w / (I.naturalWidth || w), w / (I.naturalHeight || w)), iw = (I.naturalWidth || w) * k, ih = (I.naturalHeight || w) * k; x.drawImage(I, p + (w - iw) / 2, p + w - ih, iw, ih); } else x.drawImage(I, 0, 0, TW, TW); }; draw(); make(draw); }; I.onerror = () => res(null); I.src = src; };
        if (svg) {
          const c = svg.cloneNode(true), vb = (c.getAttribute('viewBox') || '0 0 400 400').split(/[\s,]+/).map(Number), m = vb[2] * PAD / (1 - 2 * PAD);
          c.setAttribute('viewBox', `${vb[0] - m} ${vb[1] - m} ${vb[2] + 2 * m} ${vb[3] + 2 * m}`); c.setAttribute('width', TW); c.setAttribute('height', TW); c.removeAttribute('style');
          if (!c.getAttribute('xmlns')) c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
          fromImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)), false);
        } else if (im && im.getAttribute('src')) fromImg(im.getAttribute('src'), true);
        else if (emo) { const t = emo.textContent.trim(), draw = () => { x.font = `${TW * 0.56}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(t, TW / 2, TW * (1 - PAD) - TW * 0.1); }; draw(); make(draw); }
        else res(null);
      } catch (e) { res(null); }
    });
    TEX.set(key, pr); return pr;
  }

  function stage(el, o) {
    o = o || {};
    const N = o.n || 6, motion = () => (o.motion ? !!o.motion() : true), later = o.later || ((f, ms) => setTimeout(f, ms));
    el.classList.add('pk-stage'); el.classList.toggle('still', !motion());
    let motes = ''; for (let i = 0; i < 9; i++) motes += `<i style="left:${6 + i * 11}%;animation-duration:${9 + (i * 7) % 8}s;animation-delay:${-(i * 3.1) % 11}s"></i>`;
    let slots = '', seats = '';
    for (let k = 0; k < N; k++) { slots += `<div class="pslot"><span class="n">${k + 1}</span></div>`;
      seats += `<div class="lb3-seat" data-k="${k}" style="--x:calc(var(--bw)*${((k % 3 + .5) / 3).toFixed(4)});--y:calc(var(--bw)*${(((k / 3 | 0) + .58) / 3).toFixed(4)})"><div class="lb3-sprite" style="--k:${k}"></div></div>`; }
    el.innerHTML = `<div class="pk-bg" aria-hidden="true"><div class="pk-sky"></div><div class="pk-sun"></div><i class="pk-arch a0"></i><i class="pk-arch a1"></i><i class="pk-arch a2"></i><i class="pk-arch a3"></i><div class="pk-floor"></div><div class="pk-lights">${lights()}</div><div class="pk-motes">${motes}</div></div>
<div class="pk-zone" id="pk-zone"><div class="pk-spot" aria-hidden="true"></div><div class="pk-ped" aria-hidden="true"></div><div class="pk-rim" aria-hidden="true"></div><div class="pk-top" aria-hidden="true">${TOP}</div><div class="shelf" id="pk-shelf"></div></div>
<div class="lb3" id="pk-box" role="group" aria-label="便當盒，還是空的。可以拖著轉一圈看。"><div class="lb3-glow"></div><div class="lb3-shadow"></div><svg class="lb3-ring" viewBox="0 0 300 120" preserveAspectRatio="none" focusable="false" aria-hidden="true"><path d="M262 82 A140 44 0 1 1 286 52" fill="none" stroke="#FFD98A" stroke-width="3.5" stroke-dasharray="2 9" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="M276 38 L289 56 L268 58 Z" fill="#FFD98A"/></svg>
  <div class="lb3-cam"><div class="lb3-hop"><div class="lb3-body"><div class="lb3-floor"><div class="lb-in" id="pk-slots">${slots}</div></div>
    <i class="lb3-wall n"></i><i class="lb3-wall w"></i><i class="lb3-wall e"></i><i class="lb3-wall s"></i><i class="lb3-rim"></i>${seats}
    <div class="lb3-lid away"><i class="lt"></i><i class="ln"></i><i class="lw"></i><i class="le"></i><i class="ls"></i><i class="lk"></i></div></div></div></div></div>
<div class="pk-fx" aria-hidden="true"></div>` + (o.extra || '');
    el.querySelector('.lb3').insertAdjacentHTML('beforeend', `<div class="lb3-turn"><button type="button" class="lb3-arr" data-d="90" aria-label="便當盒向左轉">⟲</button><button type="button" class="lb3-360" data-d="360"><b>↻ 360°</b><span class="t">可以轉一圈，看食物的正面、側面、背面</span></button><button type="button" class="lb3-arr" data-d="-90" aria-label="便當盒向右轉">⟳</button></div>`);
    const zone = el.querySelector('.pk-zone'), top = el.querySelector('.pk-top'), shelf = el.querySelector('.shelf'), fx = el.querySelector('.pk-fx');
    const box = el.querySelector('.lb3'), hop = el.querySelector('.lb3-hop'), lid = el.querySelector('.lb3-lid');
    const pslots = [...el.querySelectorAll('.pslot')], sprites = [...el.querySelectorAll('.lb3-sprite')];

    /* ================= the turntable ================= */
    let btns = [], n = 0, step = 90, geo = { cx: 0, cy: 0, R: 0, Ri: 0 }, ang = 0, vel = 0, front = -1, mode = 'rest', anim = null, raf = 0, lastT = 0, lastStep = 0, lean = 0, hopT = 0;
    function measure() {
      const w = zone.clientWidth, h = zone.clientHeight; if (!w || !h) return;
      const R = Math.max(60, Math.min(w * 0.4, h * 0.46));
      geo = { cx: w / 2, cy: h * 0.56, R, Ri: R * 0.74 };
      zone.style.setProperty('--R', R.toFixed(1) + 'px'); zone.style.setProperty('--cx', geo.cx.toFixed(1) + 'px'); zone.style.setProperty('--cy', geo.cy.toFixed(1) + 'px');
      zone.style.setProperty('--sz', (R * 0.66).toFixed(1) + 'px');
      const bw = box.clientWidth, bh = box.clientHeight; if (bw && bh) box.style.setProperty('--bw', Math.max(110, Math.min(bw * 0.56, bh * 0.6)).toFixed(1) + 'px');
      layout();
    }
    function layout() {
      const { cx, cy, Ri } = geo; if (!Ri) return;
      top.style.transform = `scaleY(${TILT}) rotate(${(-ang).toFixed(2)}deg)`;
      let best = -1, bz = -2;
      for (let i = 0; i < n; i++) {
        const th = (i * step + ang) * RAD, z = Math.cos(th), s = 0.66 + 0.34 * ((z + 1) / 2);
        btns[i].style.transform = `translate3d(${(cx + Ri * Math.sin(th)).toFixed(1)}px,${(cy + Ri * TILT * z).toFixed(1)}px,0) scale(${s.toFixed(3)})`;
        btns[i].style.zIndex = String(100 + Math.round(z * 60));
        if (z > bz) { bz = z; best = i; }
      }
      if (best !== front) { if (btns[front]) btns[front].classList.remove('front'); front = best; if (btns[front]) btns[front].classList.add('front'); }
    }
    const nearest = () => Math.round(ang / step) * step;
    function frame(now) {
      raf = 0; if (!el.isConnected) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000)); lastT = now; const before = ang;
      if (mode === 'anim' && anim) {
        const pr = anim.ms ? Math.min(1, (now - anim.t0) / anim.ms) : 1; ang = anim.from + (anim.to - anim.from) * (1 - Math.pow(1 - pr, 3));
        if (pr >= 1) { const cb = anim.done; anim = null; mode = 'rest'; vel = 0; ang = Math.round(ang * 100) / 100; if (cb) cb(); }
      } else if (mode === 'coast') {
        ang += vel * dt; vel *= Math.exp(-dt * 1.9);
        if (Math.abs(vel) < 55) mode = 'settle';
      } else if (mode === 'attract') {
        ang += 16 * dt;                                   /* before the game: the foods ride round slowly */
      } else if (mode === 'settle') {
        const to = nearest(), d = to - ang; ang += d * Math.min(1, dt * 11); vel = 0;
        if (Math.abs(d) < 0.12) { ang = to; mode = 'rest'; }
      } else if (mode === 'rest' && autoTurn()) {
        ang += AUTO_V * dt;                               /* 115.12.26 管理者：「裝便當時盤子要轉」——沒人碰的時候，盤子自己慢慢轉 */
      }
      const st = Math.round(ang / step); if (st !== lastStep) { lastStep = st; if (o.tick && mode !== 'rest' && mode !== 'attract') o.tick(); }
      const want = mode === 'rest' ? 0 : clamp(-(ang - before) / dt / 30, -16, 16); lean += (want - lean) * 0.25; if (Math.abs(lean) < 0.05) lean = 0;
      shelf.style.setProperty('--lean', lean.toFixed(2) + 'deg');
      if (ang !== before || mode !== 'rest') layout();
      if (mode === 'rest' && motion() && (hopT += dt) > 2.8) { hopT = 0; const live = btns.filter(b => !b.disabled && !b.classList.contains('gone')); const b = live[(Math.random() * live.length) | 0];
        if (b) { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); } }
      boxFrame(dt);
      if (mode !== 'rest' || lean || boxBusy() || autoTurn()) raf = requestAnimationFrame(frame);
    }
    /* 盤子自己轉：自動測試（webdriver）底下不轉，要測就設 window.LBL_AUTOSPIN=true，和首頁的派對桌一樣；系統關掉動畫時也不轉 */
    const AUTO_V = 14;
    const autoTurn = () => motion() && !dragging && (window.LBL_AUTOSPIN === true || (window.LBL_AUTOSPIN !== false && !navigator.webdriver)) && !document.hidden;
    function kick() { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); } }
    function turnBy(deg, ms, done) { if (!motion()) { ang += deg; ang = nearest(); layout(); if (done) done(); return; } anim = { from: ang, to: ang + deg, t0: performance.now(), ms, done }; mode = 'anim'; kick(); }
    function toFront(i, ms, done) { let d = ((-i * step - ang) % 360 + 540) % 360 - 180; turnBy(d, ms == null ? 420 : ms, done); }
    /* by hand.  The finger may start on a food: only a real drag turns the table, a tap is still a tap */
    let pid = null, px = 0, pt = 0, moved = 0, dragging = false, dragged = 0;
    zone.addEventListener('pointerdown', e => { if (e.button != null && e.button > 0) return; pid = e.pointerId; px = e.clientX; pt = performance.now(); moved = 0; dragging = false; });
    zone.addEventListener('pointermove', e => {
      if (pid == null || e.pointerId !== pid || mode === 'anim') return;
      const dx = e.clientX - px, now = performance.now(), dt = Math.max(1, now - pt) / 1000; moved += Math.abs(dx);
      if (!dragging) { if (moved < 9 || !motion()) return; dragging = true; mode = 'drag'; zone.classList.add('grab'); try { zone.setPointerCapture(pid); } catch (err) {} }
      px = e.clientX; pt = now; const k = (zone.offsetWidth && zone.getBoundingClientRect().width / zone.offsetWidth) || 1;
      const dA = dx / k / (geo.Ri || 150) / RAD; ang += dA; vel = vel * 0.55 + (dA / dt) * 0.45; kick();
    });
    const up = e => { if (pid == null || (e.pointerId != null && e.pointerId !== pid)) return; try { zone.releasePointerCapture(pid); } catch (err) {} pid = null; zone.classList.remove('grab');
      if (!dragging) return; dragging = false; dragged = performance.now(); mode = Math.abs(vel) > 120 ? 'coast' : 'settle'; vel = clamp(vel, -1500, 1500); if (o.onSpin) o.onSpin(); kick(); };
    zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);
    const wasDrag = () => dragging || performance.now() - dragged < 280;

    /* put foods on the table.  items: [{ html, label, text }]; onPick(i, button) */
    function setFoods(items, onPick, done) {
      {
        n = items.length; step = 360 / Math.max(1, n); front = -1;
        shelf.innerHTML = items.map((it, i) => `<button type="button" class="opt in" data-i="${i}" aria-label="${esc(it.label)}" style="--i:${i}" disabled><span class="pk-plate"></span><span class="pk-in">${it.html}</span>${it.text ? `<span class="lbl">${esc(it.text)}</span>` : ''}</button>`).join('');
        btns = [...shelf.querySelectorAll('.opt')];
        btns.forEach((b, i) => { b.addEventListener('click', () => { if (wasDrag()) return; onPick(i, b); });
          b.addEventListener('focus', () => { if (mode === 'rest' && b.matches(':focus-visible')) toFront(i, 300); }); });
        ang = nearest(); layout();
        if (n && motion()) turnBy(360, 950, done); else { mode = 'rest'; if (done) done(); }
        later(() => btns.forEach(b => b.classList.remove('in')), 1000);
      }
    }
    function attract(on) { if (on && motion()) { mode = 'attract'; kick(); } else if (mode === 'attract') { mode = 'settle'; kick(); } }

    /* ================= the lunch box ================= */
    let yaw = -16, yv = 0, pitch = 52, PITCH = 52, bmode = 'idle', banim = null, bt = 0, bpid = null, bx = 0, by = 0, btm = 0;
    const paintBox = () => { box.style.setProperty('--yaw', yaw.toFixed(2) + 'deg'); box.style.setProperty('--pitch', pitch.toFixed(2) + 'deg'); };
    const boxBusy = () => motion() && el.isConnected;      /* it breathes: a slow sway shows it is solid */
    function boxFrame(dt) {
      if (!motion()) return;
      bt += dt;
      if (bmode === 'anim' && banim) { const pr = Math.min(1, (performance.now() - banim.t0) / banim.ms); yaw = banim.from + (banim.to - banim.from) * (1 - Math.pow(1 - pr, 3)); if (pr >= 1) { const cb = banim.done; banim = null; bmode = 'idle'; yv = 0; if (cb) cb(); } }
      else if (bmode === 'coast') { yaw += yv * dt; yv *= Math.exp(-dt * 1.6); if (Math.abs(yv) < 8) { bmode = 'idle'; yv = 0; } }
      else if (bmode === 'idle') { yaw += Math.cos(bt * 0.7) * 5 * dt; pitch += (PITCH - pitch) * Math.min(1, dt * 3); }
      paintBox();
    }
    box.addEventListener('pointerdown', e => { if (e.button != null && e.button > 0) return; bpid = e.pointerId; bx = e.clientX; by = e.clientY; btm = performance.now(); if (!motion()) return; bmode = 'drag'; yv = 0; box.classList.add('grab'); try { box.setPointerCapture(bpid); } catch (err) {} kick(); });
    box.addEventListener('pointermove', e => { if (bpid == null || e.pointerId !== bpid || bmode !== 'drag') return; const now = performance.now(), dt = Math.max(1, now - btm) / 1000, dx = e.clientX - bx, dy = e.clientY - by; bx = e.clientX; by = e.clientY; btm = now;
      const dY = -dx * 0.55; yaw += dY; yv = yv * 0.5 + (dY / dt) * 0.5; pitch = clamp(pitch - dy * 0.18, 34, 68); paintBox(); });
    const bup = e => { if (bpid == null || (e.pointerId != null && e.pointerId !== bpid)) return; try { box.releasePointerCapture(bpid); } catch (err) {} bpid = null; box.classList.remove('grab'); if (bmode === 'drag') { yv = clamp(yv, -900, 900); bmode = Math.abs(yv) > 30 ? 'coast' : 'idle'; kick(); } };
    box.addEventListener('pointerup', bup); box.addEventListener('pointercancel', bup);
    /* the label under the box: the arrows turn it a quarter, the middle turns it all the way round */
    box.querySelectorAll('.lb3-turn button').forEach(b => { b.addEventListener('pointerdown', e => e.stopPropagation());
      b.addEventListener('click', () => { const d = +b.dataset.d; if (!motion()) { yaw += d; paintBox(); return; } boxSpin(d, d === 360 ? 2200 : 700); }); });
    function boxSpin(deg, ms, done) { if (!motion()) { if (done) done(); return; } banim = { from: yaw, to: yaw + deg, t0: performance.now(), ms, done }; bmode = 'anim'; kick(); }
    function thud() { if (!motion() || !hop.animate) return; hop.animate([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(7%) scale(1.05,.93)', offset: .3 }, { transform: 'translateY(-4%) scale(.98,1.03)', offset: .62 }, { transform: 'translateY(0) scale(1)' }], { duration: 420, easing: 'ease-out' }); }
    const names = [];
    function solid(sp, html) {
      const tok = (sp.__fd = (sp.__fd || 0) + 1);
      texture(html).then(t => {
        if (!t || sp.__fd !== tok || !sp.isConnected) return;
        const img = (x, cls, st) => `<i class="${cls}" style="${st}"><img src="${x.src}" alt="" draggable="false" style="${x.filter ? 'filter:' + x.filter : ''}"></i>`;
        let v = '';
        for (let i = 1; i <= NS; i++) v += img(t.body[i - 1], 'fd3-s', `transform:translateZ(calc(var(--fd) * ${(0.5 - i / (NS + 1)).toFixed(3)}))`);
        if (t.side) for (let j = 0; j < NX; j++) v += img(t.side[j], 'fd3-c', `transform:translateX(calc(var(--ss) * ${XS[j].toFixed(3)})) rotateY(90deg)`);
        v += img(t.back, 'fd3-b', '');
        sp.insertAdjacentHTML('afterbegin', `<div class="fd3" aria-hidden="true">${v}</div>`); sp.classList.add('solid');
      });
    }
    function say() { box.setAttribute('aria-label', names.filter(Boolean).length ? `便當盒，已經裝了 ${names.filter(Boolean).length} 格：${names.filter(Boolean).join('、')}。可以拖著轉一圈看。` : '便當盒，還是空的。可以拖著轉一圈看。'); }
    /* a food lands in place k (html: its picture, name: what a screen reader says).
       It stands in the box as a solid: its picture in front, a rounded body behind it and its back, so turning the box shows every side. */
    function put(k, html, name, quiet) {
      if (!sprites[k]) return; names[k] = name || ''; say();
      sprites[k].innerHTML = `<div class="fd3-f">${html}</div>`; solid(sprites[k], html); pslots[k].classList.add('filled'); pslots[k].classList.remove('next');
      if (!quiet && motion() && names.filter(Boolean).length === 1) later(() => { if (bmode !== 'drag') boxSpin(360, 2400); }, 650);
      if (!quiet) { sprites[k].classList.remove('land'); void sprites[k].offsetWidth; sprites[k].classList.add('land'); thud(); sparks(pslots[k], 12); }
    }
    function mark(k) { pslots.forEach((p, i) => p.classList.toggle('next', i === k)); }
    function clearBox() { sprites.forEach(s => { s.innerHTML = ''; s.classList.remove('land', 'cheer'); }); pslots.forEach(p => p.classList.remove('filled', 'next')); names.length = 0; say(); lid.classList.add('away'); }
    /* the end: the lid comes down, the box turns twice, everybody in it cheers */
    function finish() {
      if (!motion()) { lid.classList.remove('away'); return; }
      later(() => { lid.classList.remove('away'); }, 250);
      later(() => { thud(); boxSpin(720, 2600); sprites.forEach(s => { s.classList.remove('cheer', 'land'); void s.offsetWidth; s.classList.add('cheer'); }); sparks(box, 26); }, 950);
    }

    /* ================= small effects ================= */
    function at(node) { const r = node.getBoundingClientRect(), s = el.getBoundingClientRect(), k = (el.offsetWidth && s.width / el.offsetWidth) || 1; return { x: (r.left + r.width / 2 - s.left) / k, y: (r.top + r.height / 2 - s.top) / k }; }
    function sparks(node, count) {
      if (!motion() || !fx.animate) return; const p0 = at(node), cols = ['#FFE39A', '#FFB13B', '#FF8FB5', '#9FF0E2', '#FFF3DC'];
      for (let i = 0; i < count; i++) { const p = document.createElement('i'); p.className = 'pk-p'; p.style.left = p0.x + 'px'; p.style.top = p0.y + 'px'; p.style.background = cols[i % cols.length]; fx.appendChild(p);
        const a = (Math.PI * 2 * i) / count + Math.random() * 0.6, d = 36 + Math.random() * 70;
        const an = p.animate([{ transform: 'translate(-50%,-50%) scale(.3)' }, { transform: `translate(calc(-50% + ${(Math.cos(a) * d).toFixed(1)}px),calc(-50% + ${(Math.sin(a) * d - 26).toFixed(1)}px)) scale(1)`, offset: .55 }, { transform: `translate(calc(-50% + ${(Math.cos(a) * d * 1.15).toFixed(1)}px),calc(-50% + ${(Math.sin(a) * d + 34).toFixed(1)}px)) scale(0)` }], { duration: 760 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.3,1)' });
        an.onfinish = () => p.remove(); setTimeout(() => p.remove(), 1600); }
    }
    /* "+3 ★" rises from where the food landed */
    function plus(node, text) {
      if (!motion() || !fx.animate) return; const p0 = at(node), p = document.createElement('i'); p.className = 'pk-plus'; p.textContent = text; p.style.left = p0.x + 'px'; p.style.top = p0.y + 'px'; fx.appendChild(p);
      const an = p.animate([{ transform: 'translate(-50%,-50%) scale(.4)' }, { transform: 'translate(-50%,-130%) scale(1.15)', offset: .3 }, { transform: 'translate(-50%,-190%) scale(1)', offset: .8 }, { transform: 'translate(-50%,-230%) scale(0)' }], { duration: 1100, easing: 'ease-out' });
      an.onfinish = () => p.remove(); setTimeout(() => p.remove(), 1500);
    }

    if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (el.isConnected) measure(); else ro.disconnect(); }); ro.observe(el); ro.observe(zone); ro.observe(box); }
    else { const onR = () => { if (el.isConnected) measure(); else removeEventListener('resize', onR); }; addEventListener('resize', onR); }
    measure(); paintBox(); kick();
    const look = y => { yaw = y; yv = 0; bmode = 'hold'; paintBox(); };   /* tests and screenshots: hold the box at one angle */
    el.__look = look;
    return { look, setFoods, attract, toFront, turnBy, buttons: () => btns, put, mark, clearBox, finish, boxSpin, sparks, plus, slot: k => pslots[k], sprite: k => sprites[k], zone, box,
      still: () => !motion(), refresh: () => { el.classList.toggle('still', !motion()); measure(); kick(); } };
  }

  window.LBLPack = { stage };
})();
