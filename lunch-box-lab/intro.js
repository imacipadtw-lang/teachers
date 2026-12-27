/* Opening film and the cut into the home page.
   LBLIntro.start(o)   play welcome.mp4 over the whole window, then cut to the page underneath
   LBLIntro.arrive(o)  only the second half of the cut (the window is already gold: we came from the entry page's film)
   o = { src, poster, tone(seq), onReveal(), onDone(), after() }   after: called when the film ends by itself; return false to cut to the page as usual
   The cut: a spark flies to the silver plate in the film's last frame, the camera dives into the plate, the plate
   turns into a gold disc that fills the window, and the gold opens like an iris around the party table. */
(function () {
  'use strict';
  const I = window.LBLIntro = {};
  const SPARK = [0.81, 0.40], PLATE = [0.415, 0.725];           // on the last frame of the film, as fractions of the picture
  const PET = ['#FFB21E', '#FF8A1F', '#F26A1B', '#FFD23F', '#E8590C', '#FFE9A8'];
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, p) => a + (b - a) * p;
  const eio = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, ein = p => p * p * p, eout = p => 1 - Math.pow(1 - p, 3);
  let root = null, running = false, raf = 0, keyFn = null;
  I.running = () => running;

  function mk(tag, props, text) { const e = document.createElement(tag); if (props) for (const k in props) e.setAttribute(k, props[k]); if (text != null) e.textContent = text; return e; }
  function picRect(v) {                                          // the picture inside the <video> box (object-fit: contain)
    const W = v.clientWidth || innerWidth, H = v.clientHeight || innerHeight, vw = v.videoWidth || 16, vh = v.videoHeight || 9;
    const k = Math.min(W / vw, H / vh), w = vw * k, h = vh * k; return { x: (W - w) / 2, y: (H - h) / 2, w, h };
  }
  function tableSpot() {                                         // where the party table is on the page underneath
    let r = null; try { const t = document.getElementById('fest-top'); r = t && t.getBoundingClientRect(); } catch (e) {}
    if (r && r.width > 40 && r.top < innerHeight) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    return { x: innerWidth * .5, y: innerHeight * .5 };
  }
  function finish(o) {
    cancelAnimationFrame(raf); raf = 0;
    if (keyFn) { removeEventListener('keydown', keyFn, true); keyFn = null; }
    if (root) { try { const v = root.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } } catch (e) {} root.remove(); root = null; }
    document.body.classList.remove('intro-on'); document.documentElement.classList.remove('arriving');
    running = false; try { o && o.onDone && o.onDone(); } catch (e) {}
  }

  /* mode: 'film' (the whole cut), 'skip' (gold in a blink, then the iris), 'arrive' (already gold: only the iris) */
  function cut(o, mode) {
    if (!root) return;
    root.classList.add('going');
    const v = root.querySelector('video'), cv = root.querySelector('canvas');
    if (still() || !cv.getContext) { try { o.onReveal && o.onReveal(false); } catch (e) {} finish(o); return; }
    const T = mode === 'film' ? { a0: 0, a1: .55, b0: .5, b1: 1.45, d0: 1.7, d1: 2.95 } : mode === 'skip' ? { a0: -1, a1: -1, b0: 0, b1: .4, d0: .45, d1: 1.4 } : { a0: -1, a1: -1, b0: -1, b1: -.5, d0: .3, d1: 1.45 };
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5), ctx = cv.getContext('2d');
    let W = 0, H = 0; const size = () => { W = root.clientWidth || innerWidth; H = root.clientHeight || innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }; size();
    const pr = v && mode === 'film' ? picRect(v) : { x: 0, y: 0, w: W, h: H };
    const S = { x: pr.x + pr.w * SPARK[0], y: pr.y + pr.h * SPARK[1] }, P = mode === 'film' ? { x: pr.x + pr.w * PLATE[0], y: pr.y + pr.h * PLATE[1] } : { x: W / 2, y: H / 2 };
    const far = c => Math.max(Math.hypot(c.x, c.y), Math.hypot(W - c.x, c.y), Math.hypot(c.x, H - c.y), Math.hypot(W - c.x, H - c.y));
    const r0 = mode === 'film' ? pr.w * .075 : 8, RM = Math.hypot(W, H) * 1.08;
    const pets = []; for (let i = 0; i < 84; i++) pets.push({ a: Math.random() * 6.283, k: .16 + Math.random() * .95, w: 9 + Math.random() * 15, c: PET[i % PET.length], sp: 2.1 + Math.random() * 2.4, tw: Math.random() * 6.283 });
    const trail = []; let revealed = false, rang = false, chimed = false, spot = null, t0 = 0;
    if (v && mode === 'film') v.style.transformOrigin = (P.x) + 'px ' + (P.y) + 'px';

    function gold(c, R, t) {
      const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, Math.max(R, 1));
      g.addColorStop(0, '#FFF9E0'); g.addColorStop(.3, '#FFDC72'); g.addColorStop(.7, '#F4A82C'); g.addColorStop(1, '#D8780E');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, 6.2832); ctx.fill();
      /* a turning rangoli, so the gold reads as the top of a table and not as a flat wipe */
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(t * 1.5); ctx.lineWidth = Math.max(2, R * .006); ctx.strokeStyle = 'rgba(255,255,255,.42)';
      const base = Math.min(R, Math.hypot(W, H) * .6);
      for (let ring = 0; ring < 3; ring++) { const rr = base * [.2, .42, .68][ring], n = [8, 12, 16][ring], pl = base * [.1, .13, .16][ring];
        for (let i = 0; i < n; i++) { ctx.save(); ctx.rotate((6.2832 * i) / n + ring * .2); ctx.translate(rr, 0); ctx.beginPath(); ctx.ellipse(0, 0, pl, pl * .42, 0, 0, 6.2832); ctx.stroke(); ctx.restore(); } }
      ctx.beginPath(); ctx.arc(0, 0, base * .09, 0, 6.2832); ctx.stroke(); ctx.restore();
    }
    function petal(x, y, w, rot, col) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, w, w * .5, 0, 0, 6.2832); ctx.fill(); ctx.restore(); }
    function glow(x, y, r) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,226,130,.95)'); g.addColorStop(1, 'rgba(255,190,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); }

    function frame(now) {
      if (!root) return; if (!t0) t0 = now; const t = (now - t0) / 1000;
      if (cv.width !== Math.round((root.clientWidth || innerWidth) * dpr)) size();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      /* A: the spark leaves its place and flies to the plate */
      if (T.a1 > 0 && t < T.a1 + .25) {
        const p = eio(clamp((t - T.a0) / (T.a1 - T.a0), 0, 1)), cx2 = (S.x + P.x) / 2, cy2 = Math.min(S.y, P.y) - H * .22;
        const x = (1 - p) * (1 - p) * S.x + 2 * (1 - p) * p * cx2 + p * p * P.x, y = (1 - p) * (1 - p) * S.y + 2 * (1 - p) * p * cy2 + p * p * P.y;
        trail.push({ x, y }); if (trail.length > 18) trail.shift();
        trail.forEach((q, i) => glow(q.x, q.y, 4 + i * 1.3));
        glow(x, y, 30 + 10 * Math.sin(t * 40));
        if (p >= 1 && !chimed) { chimed = true; try { o.tone && o.tone([[1319, 0, .28, 'sine', .12], [1760, .07, .34, 'sine', .1], [2637, .14, .4, 'sine', .05]]); } catch (e) {} }
      }
      /* B: the plate turns gold and grows until it fills the window; the camera dives into it */
      const bp = clamp((t - T.b0) / (T.b1 - T.b0), 0, 1), dp = clamp((t - T.d0) / (T.d1 - T.d0), 0, 1);
      if (t >= T.b0) {
        if (!spot) spot = tableSpot();
        const mv = eio(clamp((t - T.b0) / (T.d0 - T.b0), 0, 1)), c = { x: lerp(P.x, spot.x, mv), y: lerp(P.y, spot.y, mv) }, R = lerp(r0, RM, ein(bp));
        if (v && mode === 'film' && bp < 1) v.style.transform = 'scale(' + (1 + 3.6 * ein(bp)).toFixed(3) + ') rotate(' + (9 * ein(bp)).toFixed(2) + 'deg)';
        gold(c, R, t);
        if (bp < .35 && mode === 'film') { ctx.strokeStyle = 'rgba(255,255,255,' + (1 - bp / .35).toFixed(2) + ')'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(c.x, c.y, R + 14 + bp * 260, 0, 6.2832); ctx.stroke(); }
        /* D: the iris */
        const hole = dp > 0 ? lerp(0, far(spot) + 60, eio(dp)) : 0;
        if (t >= T.d0 && !revealed) { revealed = true; root.classList.add('clear'); try { o.onReveal && o.onReveal(true); } catch (e) {}
          if (!rang) { rang = true; try { o.tone && o.tone([[784, 0, .5, 'sine', .09], [988, .09, .5, 'sine', .09], [1175, .18, .55, 'sine', .09], [1568, .27, .8, 'sine', .08]]); } catch (e) {} } }
        if (hole > 0) {
          ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(spot.x, spot.y, hole, 0, 6.2832); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
          ctx.lineWidth = 12; ctx.strokeStyle = '#FFF3C2'; ctx.beginPath(); ctx.arc(spot.x, spot.y, hole, 0, 6.2832); ctx.stroke();
          ctx.lineWidth = 4; ctx.strokeStyle = '#E8590C'; ctx.beginPath(); ctx.arc(spot.x, spot.y, hole + 12, 0, 6.2832); ctx.stroke();
        }
        /* marigold petals ride the growing disc, then the opening rim */
        for (const q of pets) { const a = q.a + t * q.sp, rho = Math.max(q.k * Math.min(R, RM * .62), hole > 0 ? hole + 10 + q.k * 46 : 0);
          petal(c.x + Math.cos(a) * rho, c.y + Math.sin(a) * rho * .92, q.w, a * 1.7 + q.tw, q.c); }
      }
      if (t >= T.d1) { finish(o); return; }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }

  I.start = function (o) {
    if (running) return; running = true; o = o || {};
    root = mk('div', { id: 'intro', role: 'dialog', 'aria-modal': 'true', 'aria-label': '開場影片' });
    const v = mk('video', { playsinline: '', preload: 'auto' }); if (o.poster) v.poster = o.poster;
    const cv = mk('canvas', { 'aria-hidden': 'true' }), tag = mk('span', { class: 'in-tag' }, 'AI 生成影片');
    const snd = mk('button', { class: 'in-b', id: 'intro-snd', type: 'button' }, '▶ 點一下：全螢幕＋開聲音'), skip = mk('button', { class: 'in-b', id: 'intro-skip', type: 'button' }, '略過 ✕');
    root.append(v, cv, tag, snd, skip); document.body.appendChild(root); document.body.classList.add('intro-on');
    let armed = false, gone = false, started = false;
    /* o.after(): the film played to its end and the page wants to go somewhere else (115.12.27: straight into the ELTA's slides).
       The film's last frame stays on the window until the next page is there.  Skipping, or no film, still cuts to the home page. */
    const go = mode => { if (gone) return; gone = true; clearTimeout(stall); try { v.pause(); } catch (e) {}
      if (mode === 'film' && typeof o.after === 'function') { let left = false; try { left = o.after() !== false; } catch (e) {} if (left) { snd.hidden = true; skip.hidden = true; return; } }
      cut(o, mode); };
    const fs = () => { const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen;
      try { if (f && !(document.fullscreenElement || document.webkitFullscreenElement)) { const r = f.call(d); if (r && r.catch) r.catch(() => {}); } } catch (e) {} };
    const full = () => { if (armed || gone) return; armed = true; snd.hidden = true; fs(); v.muted = false; try { v.currentTime = 0; } catch (e) {} const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    v.addEventListener('playing', () => { started = true; });
    v.addEventListener('ended', () => go('film'));
    v.addEventListener('error', () => go('skip'));
    const stall = setTimeout(() => { if (!started) go('skip'); }, 9000);       // no film after nine seconds (no network, no saved copy): go on without it
    root.addEventListener('click', e => { if (e.target === skip) return; full(); });
    skip.addEventListener('click', e => { e.stopPropagation(); go('skip'); });
    keyFn = e => { if (gone) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); go('skip'); }
      else if (e.key === 'Enter' || e.key === ' ' || e.key === 'f' || e.key === 'F') { if (document.activeElement === skip && e.key !== 'f' && e.key !== 'F') return; e.preventDefault(); e.stopPropagation(); full(); }
      else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === skip && !snd.hidden ? snd : skip).focus(); }
      else e.stopPropagation(); };
    addEventListener('keydown', keyFn, true);
    v.src = o.src || 'welcome.mp4';
    /* with sound if the browser lets us; if not, silently, and one tap starts it again with sound and full screen */
    v.muted = false; const p = v.play();
    if (p && p.then) p.then(() => { snd.textContent = '⛶ 點一下：全螢幕'; }, () => { v.muted = true; const q = v.play(); if (q && q.catch) q.catch(() => {}); });
    try { skip.focus({ preventScroll: true }); } catch (e) {}
  };

  I.arrive = function (o) {
    if (running) return; running = true; o = o || {};
    root = mk('div', { id: 'intro', class: 'clear', 'aria-hidden': 'true' }); root.appendChild(mk('canvas', { 'aria-hidden': 'true' }));
    document.body.appendChild(root);
    /* draw the first gold frame before the plain-gold curtain (html.arriving) is taken away, so nothing shows in between */
    cut(o, 'arrive'); requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('arriving')));
  };
  I.skip = function () { const b = document.getElementById('intro-skip'); if (b) b.click(); };
})();
