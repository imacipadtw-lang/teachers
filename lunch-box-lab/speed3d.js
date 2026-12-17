/* Speed Round: the festival night stage.
   LBLSpeed.stage(el, o) dresses the stage that app.html's speed() has already drawn:
     - a dusk sky with a string of lights, and six oil lamps, one for each seat (A 組 left: 1, 3, 5; B 組 right: 2, 4, 6).
       A lamp is lit once that pupil has had a turn, and burns taller with every right answer: the round's goal
       ("everyone speaks at least once") is the row of lamps all lit;
     - a brass tray, tipped back, that turns under the food and spins when a seat is drawn;
     - the seat badge rolls over like a drum, a spark runs round the clock ring, a right answer sends a rocket up from
       that pupil's lamp, and when the last lamp is lit the whole sky goes off.
   The game itself (who is drawn, the sentence, the points, the voice) stays in app.html; this file only draws and moves things.
   o: { motion(): may things move, later(fn, ms): a timer the page clears, win(): the fanfare }
   No picture files and no library: SVG and CSS made here. */
(function () {
  'use strict';
  const WARM = ['#FFC83D', '#FF7A5C', '#FFE58A', '#FF9F1C'], COOL = ['#6FD3FF', '#7CF0C8', '#C9B6FF', '#9EC5FF'];
  const DEFS = '<svg width="0" height="0" style="position:absolute" focusable="false"><defs>' +
    '<radialGradient id="s3-glow"><stop offset="0" stop-color="#FFE58A" stop-opacity=".9"/><stop offset="1" stop-color="#FFE58A" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="s3-flame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3A6"/><stop offset=".55" stop-color="#FFB42A"/><stop offset="1" stop-color="#F0551E"/></linearGradient>' +
    '<linearGradient id="s3-clay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D8703A"/><stop offset="1" stop-color="#8E3A16"/></linearGradient>' +
    '<radialGradient id="s3-brass" cx="34%" cy="28%" r="85%"><stop offset="0" stop-color="#FFF3C4"/><stop offset=".5" stop-color="#F1B63A"/><stop offset="1" stop-color="#9A5D0C"/></radialGradient>' +
    '</defs></svg>';
  /* the string of lights: a wire that sags, and a bulb every so often along it */
  const WIRE = (() => {
    let s = '<div class="s3-wire"><svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false"><path d="M0 10Q50 150 100 10" fill="none" stroke="#C9A45A" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>';
    const cols = ['#FFC83D', '#FF7A5C', '#6FD3FF', '#7CF0C8', '#FFE58A', '#C9B6FF'];
    for (let i = 0; i < 13; i++) { const t = (i + .5) / 13; s += `<i style="left:${(100 * t).toFixed(1)}%;top:${(10 + 280 * t * (1 - t)).toFixed(1)}%;background:${cols[i % 6]};color:${cols[i % 6]}"></i>`; }
    return s + '</div>';
  })();
  const LAMP = n => `<span class="s3-lamp" data-n="${n}"><svg viewBox="0 0 40 58" focusable="false"><ellipse class="gl" cx="20" cy="22" rx="19" ry="21" fill="url(#s3-glow)"/>` +
    '<g class="fl"><path class="fl2" style="transform-origin:20px 30px" d="M20 4c7 9 9 14 9 19a9 9 0 0 1-18 0c0-5 2-10 9-19z" fill="url(#s3-flame)"/><path d="M20 15c3 4 4 7 4 9a4 4 0 0 1-8 0c0-2 1-5 4-9z" fill="#FFF6C9"/></g>' +
    '<path d="M3 34h34c0 11-7 17-17 17S3 45 3 34z" fill="url(#s3-clay)"/><ellipse cx="20" cy="34" rx="17" ry="4" fill="#7A2E12"/><ellipse cx="20" cy="34" rx="13" ry="2.4" fill="#F1B63A"/>' +
    `<text x="20" y="47" text-anchor="middle" font-size="11" font-weight="800" fill="#FFF3C4">${n}</text></svg></span>`;
  /* the tray: a rangoli painted on brass */
  const DISC = (() => {
    let s = '<svg viewBox="-100 -100 200 200" focusable="false"><circle r="100" fill="url(#s3-brass)"/><circle r="90" fill="#3A1150"/><circle r="82" fill="none" stroke="#FFD98A" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>';
    const cols = ['#FF7A5C', '#FFC83D', '#6FD3FF', '#7CF0C8'];
    for (let i = 0; i < 12; i++) s += `<path transform="rotate(${i * 30})" d="M0 -74C13 -56 13 -40 0 -26C-13 -40 -13 -56 0 -74z" fill="${cols[i % 4]}" stroke="#FFF3C4" stroke-width="1.5"/>`;
    for (let i = 0; i < 12; i++) s += `<circle transform="rotate(${i * 30 + 15})" cx="0" cy="-58" r="4" fill="#FFF3C4"/>`;
    return s + '<circle r="22" fill="url(#s3-brass)"/><circle r="12" fill="#B23A28"/></svg>';
  })();
  const restart = (n, c) => { if (!n) return; n.classList.remove(c); void n.offsetWidth; n.classList.add(c); };

  function stage(el, o) {
    o = o || {};
    const motion = () => !o.motion || !!o.motion(), later = o.later || ((f, ms) => setTimeout(f, ms));
    el.classList.add('s3d');
    const sky = document.createElement('div'); sky.className = 's3-sky'; sky.setAttribute('aria-hidden', 'true');
    sky.innerHTML = DEFS + WIRE + '<div class="s3-fx"></div><div class="s3-lamps a">' + [1, 3, 5].map(LAMP).join('') + '</div><div class="s3-lamps b">' + [2, 4, 6].map(LAMP).join('') + '</div>';
    el.insertBefore(sky, el.firstChild);
    const fx = sky.querySelector('.s3-fx'), lampEls = Array.from(sky.querySelectorAll('.s3-lamp')), lampOf = n => lampEls.find(L => +L.dataset.n === +n);
    /* the tray goes under the picture; the picture itself is still app.html's #sr-pic */
    const picEl = el.querySelector('.stage-pic'), plate = document.createElement('div'); plate.className = 's3-plate';
    const disc = document.createElement('div'); disc.className = 's3-disc'; disc.setAttribute('aria-hidden', 'true'); disc.innerHTML = '<div class="s3-spin">' + DISC + '</div>';
    picEl.parentNode.insertBefore(plate, picEl); plate.appendChild(disc); plate.appendChild(picEl);
    const spin = disc.firstChild;
    const ring = el.querySelector('.ringwrap'), arm = document.createElement('div'); arm.className = 's3-sparkarm idle'; arm.setAttribute('aria-hidden', 'true'); arm.innerHTML = '<i></i>'; ring.appendChild(arm);
    const still = () => el.classList.toggle('s3-still', !motion()); still();

    function burst(x, y, cols, n, r) {
      for (let i = 0; i < n; i++) {
        const p = document.createElement('i'), c = cols[i % cols.length]; p.className = 's3-p'; p.style.cssText = `left:0;top:0;background:${c};color:${c}`; fx.appendChild(p);
        if (!p.animate) { p.remove(); continue; }
        const a = i / n * 6.283 + Math.random() * .4, d = r * (.55 + Math.random() * .5);
        p.animate([{ transform: `translate(${x}px,${y}px) scale(1)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d + r * .22}px) scale(.25)`, opacity: 0 }],
          { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' }).onfinish = () => p.remove();
      }
    }
    /* a rocket from one lamp up into the sky, then it opens */
    function rocket(seat, big) {
      if (!motion()) return;
      const F = fx.getBoundingClientRect(), L = lampOf(seat); if (!L || !F.width) return;
      const R = L.getBoundingClientRect(), x0 = R.left + R.width / 2 - F.left, y0 = R.top - F.top, left = seat % 2 === 1;
      const x1 = F.width * (left ? .2 + Math.random() * .25 : .55 + Math.random() * .25), y1 = F.height * (.16 + Math.random() * .16);
      const cols = left ? WARM : COOL, r = Math.min(F.width, F.height) * (big ? .34 : .27);
      const k = document.createElement('i'); k.className = 's3-p rk'; k.style.cssText = `left:0;top:0;background:${cols[2]};color:${cols[2]}`; fx.appendChild(k);
      if (!k.animate) { k.remove(); return; }
      k.animate([{ transform: `translate(${x0}px,${y0}px)` }, { transform: `translate(${x1}px,${y1}px)` }], { duration: 420, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' })
        .onfinish = () => { k.remove(); burst(x1, y1, cols, big ? 26 : 18, r); };
    }
    function finale() {
      const present = lampEls.filter(L => !L.classList.contains('off'));
      const rb = document.createElement('div'); rb.className = 's3-ribbon'; rb.setAttribute('role', 'status'); rb.textContent = '每個人都開口了！'; el.appendChild(rb);
      later(() => rb.remove(), 3400);
      if (o.win) o.win();
      if (!motion()) return;
      present.forEach((L, i) => { restart(L, 'dance'); later(() => rocket(+L.dataset.n, true), 150 + i * 260); later(() => rocket(+L.dataset.n, true), 1500 + i * 200); });
    }
    return {
      /* list: [{ n, t: turns, ok: right answers, off: absent }] */
      lamps(list) { (list || []).forEach(s => { const L = lampOf(s.n); if (!L) return; L.classList.toggle('on', s.t > 0); L.classList.toggle('off', !!s.off); L.style.setProperty('--g', String(Math.min(2, s.ok || 0))); }); },
      /* 抽的時候：燈跟著座號牌一盞一盞亮 */
      peek(n) { lampEls.forEach(L => L.classList.toggle('now', n != null && +L.dataset.n === +n)); },
      draw(seat) {
        still(); lampEls.forEach(L => L.classList.toggle('now', +L.dataset.n === +seat)); arm.classList.remove('idle'); ring.classList.remove('s3-out'); disc.classList.remove('no');
        if (!motion()) return;
        restart(el.querySelector('.seatbadge'), 's3-roll');
        if (spin.animate) spin.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(720deg)' }], { duration: 1100, easing: 'cubic-bezier(.15,.75,.2,1)' });
      },
      /* p: the part of the time that is left, 1 → 0 */
      tick(p, reset) { if (reset) arm.style.transition = 'none'; arm.style.transform = `rotate(${(360 * p).toFixed(1)}deg)`; if (reset) { void arm.offsetWidth; arm.style.transition = ''; } },
      timeup() { arm.classList.add('idle'); if (motion()) restart(ring, 's3-out'); },
      mark(ok, seat, all) {
        lampEls.forEach(L => L.classList.remove('now')); arm.classList.add('idle');
        if (ok) rocket(seat); else if (motion()) restart(disc, 'no');
        if (all) later(finale, 700);
      }
    };
  }
  window.LBLSpeed = { stage };
})();
