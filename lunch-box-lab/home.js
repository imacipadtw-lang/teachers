/* Lunch Box Lab home — "the party table": the lesson drawn as a table of lights  (2026-12-13)
   ---------------------------------------------------------------------------------------------
   The teacher asked for a home page that is formal and professional yet new, with the liveliness of the
   sports-day site but its own style and its own pictures.  The idea here: the six stations of the lesson sit
   round a turning party table; a station the class has been to lights its lamp, the string lights and the
   sky brighten with it, and when all six lamps burn the party starts.  So the page is at once the map of the
   lesson (four-learning stage, time, what the pupils do, what evidence is left) and its story.

   Original work, drawn in code (SVG + CSS).  No picture file, no library, nothing taken from another site.
   The food characters are the app's own clay characters (chars.js).
   Everything in the stage is an extra: the real links are the cards under it (.bento a.cell), which also
   serve keyboard, screen-reader and reduced-motion users.  Per-frame script runs only while the table turns. */
(function () {
  'use strict';
  const RAD = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TILT = 0.44;            // how flat the table top looks (1 = seen from above)
  const STEP = 60;              // six stations
  const FOUR = {
    lead: { name: '教師導學', gloss: '老師帶全班' },
    self: { name: '學生自學', gloss: '每人一台平板，照自己的速度練' },
    team: { name: 'AI 共學', gloss: 'AI 陪你讀：AI 唸一句，你跟一句' },
    cross: { name: 'AI 互學', gloss: '說給 AI 聽，AI 馬上回饋，再改一次' }
  };

  /* ---------- drawings ---------- */
  const DEFS = `<svg class="fest-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
<radialGradient id="ft-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".95"/><stop offset=".35" stop-color="#FFB13B" stop-opacity=".55"/><stop offset="1" stop-color="#FF7A18" stop-opacity="0"/></radialGradient>
<linearGradient id="ft-flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FF6A1A"/><stop offset=".55" stop-color="#FFB326"/><stop offset="1" stop-color="#FFF0A6"/></linearGradient>
<linearGradient id="ft-clay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9733A"/><stop offset="1" stop-color="#8E3B1E"/></linearGradient>
<linearGradient id="ft-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE39A"/><stop offset=".5" stop-color="#E2A53A"/><stop offset="1" stop-color="#9A6412"/></linearGradient>
<linearGradient id="ft-brass2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8A560F"/><stop offset=".3" stop-color="#E9B24A"/><stop offset=".55" stop-color="#FFE7A6"/><stop offset=".8" stop-color="#D99A2E"/><stop offset="1" stop-color="#7A4A0C"/></linearGradient>
<radialGradient id="ft-top" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8E1C57"/><stop offset=".7" stop-color="#5E1146"/><stop offset="1" stop-color="#4A0D3A"/></radialGradient>
<linearGradient id="ft-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#D5DEE8"/><stop offset="1" stop-color="#8E9DB0"/></linearGradient>
</defs></svg>`;

  /* a small clay lamp (diya); the flame and the glow show only when its holder has the class .lit */
  const LAMP = `<svg class="ft-lamp" viewBox="0 0 60 64" focusable="false"><circle class="lm-glow" cx="30" cy="22" r="26" fill="url(#ft-glow)"/>
<g class="lm-fire"><path class="lm-f1" d="M30 2 C40 14 39 26 30 31 C21 26 20 14 30 2Z" fill="url(#ft-flame)"/><path class="lm-f2" d="M30 13 C34.5 19 34 26 30 28.5 C26 26 25.5 19 30 13Z" fill="#FFF6C4"/></g>
<path d="M30 31 v-4" stroke="#3A1B10" stroke-width="2" stroke-linecap="round"/>
<path d="M6 34 Q30 28 54 34 Q51 56 30 57 Q9 56 6 34Z" fill="url(#ft-clay)"/>
<path d="M6 34 Q30 41 54 34 Q30 28 6 34Z" fill="#F0A55E"/><path d="M12 34.5 Q30 39 48 34.5 Q30 31 12 34.5Z" fill="#7A2E12" opacity=".55"/>
<g fill="#FFD98A"><circle cx="16" cy="44" r="1.9"/><circle cx="23" cy="48" r="1.9"/><circle cx="30" cy="49.5" r="1.9"/><circle cx="37" cy="48" r="1.9"/><circle cx="44" cy="44" r="1.9"/></g></svg>`;

  /* what each station's character holds — one drawing per station, each with its own little movement */
  const PROP = {
    spin: `<svg viewBox="0 0 100 100" focusable="false"><rect x="47" y="46" width="6" height="52" rx="3" fill="#8A5A2B"/>
<g class="pr-turn"><path d="M50 46 L50 8 Q76 12 74 40 Z" fill="#FFC233"/><path d="M50 46 L88 46 Q84 72 56 70 Z" fill="#F0457F"/><path d="M50 46 L50 84 Q24 80 26 52 Z" fill="#19B5A5"/><path d="M50 46 L12 46 Q16 20 44 22 Z" fill="#7C6BF2"/>
<path d="M50 46 L50 8 Q58 22 56 40 Z" fill="#fff" opacity=".28"/><path d="M50 46 L88 46 Q74 54 56 52 Z" fill="#fff" opacity=".22"/></g><circle cx="50" cy="46" r="7" fill="#FFF3DC" stroke="#8A5A2B" stroke-width="3"/></svg>`,
    wordwall: `<svg viewBox="0 0 100 100" focusable="false"><g class="pr-cardA"><rect x="8" y="26" width="46" height="58" rx="8" fill="#FFF8EA" stroke="#19B5A5" stroke-width="4"/><rect x="17" y="40" width="28" height="6" rx="3" fill="#0F6E66"/><rect x="17" y="52" width="20" height="6" rx="3" fill="#7FD6CB"/><rect x="17" y="64" width="24" height="6" rx="3" fill="#7FD6CB"/></g>
<g class="pr-cardB"><rect x="46" y="14" width="46" height="58" rx="8" fill="#FFF8EA" stroke="#F5A623" stroke-width="4"/><circle cx="69" cy="46" r="13" fill="#F0457F"/><path d="M69 33 q5 -8 11 -6" fill="none" stroke="#2E9E5B" stroke-width="4" stroke-linecap="round"/></g>
<g class="pr-ok"><circle cx="50" cy="80" r="13" fill="#2E9E5B" stroke="#FFF8EA" stroke-width="3"/><path d="M43.5 80 l5 5 l9 -10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`,
    impostor: `<svg viewBox="0 0 100 100" focusable="false"><rect x="6" y="56" width="88" height="30" rx="10" fill="#FFF8EA" stroke="#3A1B4D" stroke-width="3"/><rect x="14" y="67" width="20" height="8" rx="4" fill="#C9B8E8"/><rect x="38" y="67" width="26" height="8" rx="4" fill="#C9B8E8"/><text x="79" y="78" text-anchor="middle" font-family="Baloo 2,system-ui,sans-serif" font-weight="800" font-size="20" fill="#E0304F">s</text>
<g class="pr-lens"><rect x="60" y="48" width="9" height="34" rx="4.5" fill="#8A5A2B" transform="rotate(-38 64 50)"/><circle cx="46" cy="34" r="25" fill="#BFEFFF" fill-opacity=".5" stroke="url(#ft-brass)" stroke-width="7"/><path d="M31 27 q6 -11 18 -11" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/><text x="46" y="45" text-anchor="middle" font-family="Baloo 2,system-ui,sans-serif" font-weight="800" font-size="30" fill="#E0304F">s?</text></g></svg>`,
    party: `<svg viewBox="0 0 100 100" focusable="false"><ellipse cx="50" cy="82" rx="44" ry="10" fill="url(#ft-brass2)"/><ellipse cx="50" cy="79" rx="38" ry="7" fill="#FFF3DC"/>
<g class="pr-food"><circle cx="36" cy="73" r="9" fill="#F5A623"/><circle cx="52" cy="70" r="10" fill="#E8457F"/><circle cx="66" cy="74" r="8" fill="#2E9E5B"/></g>
<g class="pr-lid"><path d="M12 78 Q12 30 50 30 Q88 30 88 78 Z" fill="url(#ft-steel)"/><path d="M24 70 Q24 42 46 38" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/><rect x="43" y="19" width="14" height="13" rx="6" fill="url(#ft-brass)"/><rect x="10" y="74" width="80" height="7" rx="3.5" fill="#B7C3D1"/></g>
<g class="pr-steam" fill="none" stroke="#FFF3DC" stroke-width="4" stroke-linecap="round" opacity=".9"><path d="M38 24 q-6 -8 0 -16"/><path d="M52 20 q6 -8 0 -16"/><path d="M66 24 q-6 -8 0 -16"/></g></svg>`,
    record: `<svg viewBox="0 0 100 100" focusable="false"><g class="pr-wave" fill="none" stroke="#FFD27A" stroke-width="5" stroke-linecap="round"><path class="w1" d="M22 28 q-12 14 0 30"/><path class="w1" d="M78 28 q12 14 0 30"/><path class="w2" d="M11 20 q-18 22 0 46"/><path class="w2" d="M89 20 q18 22 0 46"/></g>
<path d="M30 46 q0 22 20 22 q20 0 20 -22" fill="none" stroke="#3A1B4D" stroke-width="6" stroke-linecap="round"/><rect x="46" y="66" width="8" height="18" fill="#3A1B4D"/><rect x="32" y="82" width="36" height="9" rx="4.5" fill="#3A1B4D"/>
<rect x="36" y="8" width="28" height="50" rx="14" fill="#7C6BF2"/><rect x="36" y="8" width="28" height="50" rx="14" fill="none" stroke="#3A1B4D" stroke-width="4"/><path d="M36 26 h28 M36 36 h28 M36 46 h28" stroke="#3A1B4D" stroke-width="3" opacity=".55"/><path d="M43 14 q-3 4 -3 12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></svg>`,
    speed: `<svg viewBox="0 0 100 100" focusable="false"><rect x="43" y="4" width="14" height="12" rx="4" fill="url(#ft-brass)"/><rect x="70" y="16" width="14" height="9" rx="4" fill="url(#ft-brass)" transform="rotate(42 77 20)"/>
<circle cx="50" cy="56" r="38" fill="url(#ft-brass)"/><circle cx="50" cy="56" r="30" fill="#FFF8EA"/>
<g stroke="#3A1B4D" stroke-width="3" stroke-linecap="round"><path d="M50 30 v6"/><path d="M50 76 v6"/><path d="M24 56 h6"/><path d="M70 56 h6"/></g>
<path d="M50 56 L50 26 A30 30 0 0 1 76 71 Z" fill="#F5A623" opacity=".5"/>
<g class="pr-hand"><path d="M50 60 L47 56 L50 29 L53 56 Z" fill="#E0304F"/></g><circle cx="50" cy="56" r="5" fill="#3A1B4D"/></svg>`,
    book: `<svg viewBox="0 0 100 100" focusable="false"><path d="M50 26 Q30 14 8 20 V80 Q30 74 50 86 Z" fill="#FFF8EA" stroke="#3A1B4D" stroke-width="4" stroke-linejoin="round"/><path d="M50 26 Q70 14 92 20 V80 Q70 74 50 86 Z" fill="#FFF8EA" stroke="#3A1B4D" stroke-width="4" stroke-linejoin="round"/><g stroke="#19B5A5" stroke-width="4" stroke-linecap="round"><path d="M18 36 q12 -3 22 2"/><path d="M18 50 q12 -3 22 2"/><path d="M18 64 q12 -3 22 2"/></g><g class="pr-ok"><path d="M71 34 l4 9 l10 1 l-7.5 6.5 l2.5 9.5 l-9 -5 l-9 5 l2.5 -9.5 l-7.5 -6.5 l10 -1 Z" fill="#FFC233" stroke="#3A1B4D" stroke-width="2.5" stroke-linejoin="round"/></g></svg>`,
    song: `<svg viewBox="0 0 100 100" focusable="false"><g class="pr-ok"><path d="M38 70 V24 L78 14 V60" fill="none" stroke="#3A1B4D" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="28" cy="72" rx="13" ry="10" fill="#F0457F" stroke="#3A1B4D" stroke-width="4"/><ellipse cx="68" cy="62" rx="13" ry="10" fill="#19B5A5" stroke="#3A1B4D" stroke-width="4"/></g><circle cx="84" cy="84" r="11" fill="#2E9E5B" stroke="#FFF8EA" stroke-width="3"/><path d="M78.5 84 l4 4 l7 -8" fill="none" stroke="#FFF8EA" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    self: `<svg viewBox="0 0 100 100" focusable="false"><rect x="6" y="30" width="88" height="40" rx="20" fill="#FFF8EA" stroke="#3A1B4D" stroke-width="4"/><circle cx="26" cy="50" r="12" fill="#2E9E5B"/><g class="pr-ok"><circle cx="50" cy="50" r="12" fill="#F5B921"/></g><circle cx="74" cy="50" r="12" fill="#E0453A"/></svg>`,
    mission: `<svg viewBox="0 0 100 100" focusable="false"><path d="M22 92 V10" stroke="#8A5A2B" stroke-width="7" stroke-linecap="round"/><path d="M25 14 Q46 4 60 16 T92 16 V54 Q76 44 60 56 T25 54 Z" fill="#F5A623"/><path d="M25 14 Q46 4 60 16 V56 Q44 46 25 54 Z" fill="#FFC233"/><circle cx="52" cy="35" r="9" fill="#FFF8EA"/><circle cx="52" cy="35" r="4" fill="#E0304F"/></svg>`,
    exit: `<svg viewBox="0 0 100 100" focusable="false"><path d="M10 20 Q10 8 22 8 H78 Q90 8 90 20 V56 Q90 68 78 68 H46 L26 88 V68 H22 Q10 68 10 56 Z" fill="#FFF8EA" stroke="#E8457F" stroke-width="5" stroke-linejoin="round"/><path d="M50 55 C28 42 30 24 41 24 C46 24 49 28 50 31 C51 28 54 24 59 24 C70 24 72 42 50 55Z" fill="#E8457F"/></svg>`
  };

  /* the top of the table, seen from above: a rangoli.  Six big petals, one per station, in the colour of its stage */
  function tableTop(stations) {
    let s = `<svg class="ft-top" viewBox="-100 -100 200 200" focusable="false"><circle r="100" fill="url(#ft-brass)"/><circle r="94" fill="url(#ft-top)"/>`;
    for (let i = 0; i < 24; i++) { const a = i * 15 * RAD; s += `<circle cx="${(86 * Math.sin(a)).toFixed(1)}" cy="${(86 * Math.cos(a)).toFixed(1)}" r="5.6" fill="${i % 2 ? '#FFC233' : '#FF8A3D'}"/>`; }
    s += `<circle r="77" fill="none" stroke="#FFD98A" stroke-width="1.6"/>`;
    for (let i = 0; i < 6; i++) s += `<g transform="rotate(${-60 * i + 30})"><path d="M0 36 C13 46 13 62 0 73 C-13 62 -13 46 0 36Z" fill="#1E8F86"/><path d="M0 44 V66" stroke="#9FE8DD" stroke-width="1.6" stroke-linecap="round"/></g>`;
    stations.forEach((st, i) => { s += `<g transform="rotate(${-60 * i})"><path class="tp-petal p-${st.four}" data-k="${st.k}" d="M0 22 C27 36 27 60 0 76 C-27 60 -27 36 0 22Z"/><path d="M0 32 C15 42 15 56 0 66 C-15 56 -15 42 0 32Z" fill="#fff" opacity=".16"/><circle cy="49" r="4.4" fill="#FFF3DC"/></g>`; });
    for (let i = 0; i < 12; i++) s += `<path transform="rotate(${30 * i})" d="M0 6 C6 11 6 18 0 24 C-6 18 -6 11 0 6Z" fill="${i % 2 ? '#FFE39A' : '#FFC233'}"/>`;
    return s + `<circle r="7" fill="#E8457F" stroke="#FFF3DC" stroke-width="2"/></svg>`;
  }
  /* what does not turn: the thickness of the table, its foot and its shadow (the table is round, so its side looks the same at every angle) */
  const TABLE_BASE = (() => {
    const ry = 100 * TILT, th = 13, pr = 62, ph = 30;
    return `<svg class="ft-base" viewBox="-130 -50 260 135" focusable="false">
<ellipse cx="0" cy="${th + 32}" rx="124" ry="${(ry * 0.84).toFixed(1)}" fill="#12030E" opacity=".46"/>
<path d="M${-pr} ${th} V${th + ph} A${pr} ${(pr * TILT).toFixed(1)} 0 0 0 ${pr} ${th + ph} V${th} Z" fill="url(#ft-brass2)"/>
<path d="M${-pr} ${th + ph} A${pr} ${(pr * TILT).toFixed(1)} 0 0 0 ${pr} ${th + ph}" fill="none" stroke="#5E3A08" stroke-width="2" opacity=".7"/>
<path d="M-100 0 A100 ${ry} 0 0 0 100 0 V${th} A100 ${ry} 0 0 1 -100 ${th} Z" fill="url(#ft-brass2)"/>
<path d="M-100 ${th} A100 ${ry} 0 0 0 100 ${th}" fill="none" stroke="#5E3A08" stroke-width="2" opacity=".6"/>
<path d="M-96 ${th * 0.55} A96 ${(ry * 0.97).toFixed(1)} 0 0 0 96 ${th * 0.55}" fill="none" stroke="#FFF3C4" stroke-width="1.6" opacity=".55" stroke-dasharray="2 5" stroke-linecap="round"/></svg>`;
  })();
  /* the pattern on the courtyard floor under the table (gold line work, turning very slowly) */
  const FLOOR = (() => {
    let s = `<svg class="ft-floor" viewBox="-100 -100 200 200" focusable="false"><g fill="none" stroke="#FFD27A" stroke-linecap="round">`;
    s += `<circle r="98" stroke-width="1.2"/><circle r="90" stroke-width=".7" stroke-dasharray="1 4.2"/><circle r="64" stroke-width=".9"/>`;
    for (let i = 0; i < 16; i++) s += `<path transform="rotate(${22.5 * i})" d="M0 66 C12 74 12 84 0 90 C-12 84 -12 74 0 66Z" stroke-width="1"/>`;
    for (let i = 0; i < 8; i++) s += `<path transform="rotate(${45 * i})" d="M0 0 C20 22 20 46 0 62 C-20 46 -20 22 0 0Z" stroke-width=".9"/>`;
    return s + `</g></svg>`;
  })();

  /* far behind: the roof line of a festival town against the last light — plain shapes, no real building */
  const SKYLINE = (() => {
    const dome = (x, w, h) => `M${x - w / 2} 200 V${200 - h * .45} C${x - w * .62} ${200 - h * .78} ${x - w * .2} ${200 - h * .9} ${x} ${200 - h} C${x + w * .2} ${200 - h * .9} ${x + w * .62} ${200 - h * .78} ${x + w / 2} ${200 - h * .45} V200Z M${x - 1.6} ${200 - h} v-12 h3.2 v12Z`;
    const tower = (x, w, h) => `M${x - w / 2} 200 V${200 - h} h${w} V200Z M${x - w * .8} ${200 - h} h${w * 1.6} v-5 h-${w * 1.6}Z M${x - w / 2} ${200 - h - 5} Q${x} ${200 - h - 26} ${x + w / 2} ${200 - h - 5}Z`;
    let far = '', near = '', win = '';
    [[90, 150, 70], [300, 110, 96], [520, 170, 84], [760, 120, 104], [980, 160, 74], [1130, 90, 92]].forEach(d => far += dome(d[0], d[1], d[2]));
    [[190, 22, 120], [420, 20, 136], [650, 24, 126], [870, 20, 140], [1060, 22, 116]].forEach(d => far += tower(d[0], d[1], d[2]));
    near = `M0 200 V168 h60 v-14 h36 v14 h70 v-26 Q196 122 226 142 v26 h84 v-18 h30 v18 h50 V146 Q420 118 450 146 v22 h110 v-30 h44 v30 h60 V140 Q700 108 736 140 v28 h96 v-16 h34 v16 h72 V150 Q968 126 998 150 v18 h80 v-22 h40 v22 h82 V200Z`;
    [[72, 176], [112, 180], [262, 178], [330, 172], [402, 176], [470, 178], [574, 166], [640, 178], [716, 170], [800, 180], [884, 174], [948, 176], [1012, 178], [1096, 168], [1160, 180]].forEach((p, i) => win += `<rect class="sk-win w${i % 4}" x="${p[0]}" y="${p[1]}" width="7" height="10" rx="2"/>`);
    return `<svg class="ft-skyline" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMax slice" focusable="false"><path d="${far}" fill="#3A0F3F"/><path d="${near}" fill="#240827"/><g fill="#FFC857">${win}</g></svg>`;
  })();
  /* across the top: marigold garlands and a string of lights; one more bulb lights for every lamp on the table */
  const GARLAND = (() => {
    const q = (p0, p1, p2, t) => [(1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]];
    const swags = [[[-20, 0], [150, 84], [320, 14]], [[320, 14], [460, 66], [600, 24]], [[600, 24], [740, 66], [880, 14]], [[880, 14], [1050, 84], [1220, 0]]];
    let beads = '', bulbs = '', line = '', n = 0;
    swags.forEach(sw => {
      line += `M${sw[0][0]} ${sw[0][1]} Q${sw[1][0]} ${sw[1][1]} ${sw[2][0]} ${sw[2][1]} `;
      for (let i = 1; i < 16; i++) { const p = q(sw[0], sw[1], sw[2], i / 16); beads += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i % 2 ? 8.2 : 7}" fill="${i % 2 ? '#FFB300' : '#FF7A1A'}"/><circle cx="${(p[0] - 2).toFixed(1)}" cy="${(p[1] - 2.4).toFixed(1)}" r="2.4" fill="#FFE39A" opacity=".7"/>`; }
      for (let i = 0; i < 3; i++) { const p = q(sw[0], sw[1], sw[2], (i * 2 + 1) / 6), len = 12 + (i % 2) * 9; bulbs += `<g class="gl-bulb b${n % 6}" data-n="${n}"><path d="M${p[0].toFixed(1)} ${p[1].toFixed(1)} v${len}" stroke="#F2C66D" stroke-width="1.6"/><circle class="gb-glow" cx="${p[0].toFixed(1)}" cy="${(p[1] + len + 8).toFixed(1)}" r="22" fill="url(#ft-glow)"/><path class="gb-glass" d="M${(p[0] - 6).toFixed(1)} ${(p[1] + len + 2).toFixed(1)} q6 -5 12 0 q3 10 -6 15 q-9 -5 -6 -15Z"/></g>`; n++; }
    });
    const knots = [[320, 14], [600, 24], [880, 14]].map(p => `<path d="M${p[0]} ${p[1]} l-9 26 l9 -7 l9 7Z" fill="#E8457F"/><circle cx="${p[0]}" cy="${p[1]}" r="9" fill="#FFC233" stroke="#B5651D" stroke-width="2"/>`).join('');
    return `<svg class="ft-garland" viewBox="0 0 1200 112" preserveAspectRatio="xMidYMin slice" focusable="false"><path d="${line}" fill="none" stroke="#2E9E5B" stroke-width="3"/><g class="gl-sway">${beads}${bulbs}</g>${knots}</svg>`;
  })();

  /* ---------- the stage ---------- */
  const Home = { el: null, seen: false };

  Home.mount = function (root, api) {
    const ST = api.stations, N = ST.length;
    const motion = () => !api.reduce && api.animOn();
    const lit = () => api.lit();
    const litCount = () => ST.filter(s => lit()[s.k]).length;
    const hasChar = k => { try { return !!(window.CHAR && (window.CHARS || []).includes(k)); } catch (e) { return false; } };
    const char = (k, happy) => { try { return hasChar(k) ? window.CHAR(k, { size: 400, face: happy ? { mouth: 'open' } : {} }) : ''; } catch (e) { return ''; } };

    const stars = Array.from({ length: 26 }, (_, i) => `<i class="st${i % 3}" style="left:${((i * 37.7 + 5) % 100).toFixed(1)}%;top:${((i * 23.3 + 3) % 40).toFixed(1)}%"></i>`).join('');
    const motes = Array.from({ length: 12 }, (_, i) => `<i style="left:${((i * 53.1 + 7) % 96).toFixed(1)}%;--d:${((i * 1.7) % 9).toFixed(1)}s;--t:${(10 + (i * 2.3) % 8).toFixed(1)}s;--s:${6 + (i * 5) % 8}px"></i>`).join('');
    root.className = 'fest' + (motion() ? '' : ' still');
    root.setAttribute('aria-label', '派對桌：六個學習站，每到一站點亮一盞燈');
    root.innerHTML = DEFS + `
<div class="fest-bg" aria-hidden="true"><div class="fb-sky"><div class="fb-glow"></div></div><div class="fb-stars">${stars}</div>${SKYLINE}<div class="fb-floor">${FLOOR}</div><div class="fb-halo"></div><div class="fb-motes">${motes}</div>${GARLAND}</div>
<div class="fest-copy">
  <p class="fest-eyebrow">五年甲班英語課<span lang="en">Food for Ankita’s Diwali party</span></p>
  <h1>Lunch Box Lab</h1>
  <p class="fest-lede">每到一站，點亮一盞燈。<br>六盞都亮，派對開始。</p>
  <p class="fest-cta"><a class="fest-btn" href="${esc(api.missionHref)}"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><path d="M5 3 L17 10 L5 17 Z" fill="currentColor"/></svg>今天的任務</a><span class="fest-count" id="fest-count"></span></p>
  <div class="fest-prog"><div class="fest-lamps" role="group" aria-label="點燈進度">
    ${ST.map(s => `<button type="button" class="lampb" data-k="${s.k}" aria-pressed="false" aria-label="第 ${s.no} 站 ${esc(s.name)} 的燈">${LAMP}<b>${s.no}</b></button>`).join('')}
    </div><button type="button" class="lampb-reset" id="fest-reset" hidden>全部熄燈</button></div>
</div>
<div class="fest-scene" id="fest-scene" aria-hidden="true">
  <div class="fs-spot"></div>
  <div class="fs-base">${TABLE_BASE}</div>
  <div class="fs-top" id="fest-top">${tableTop(ST)}</div>
  <div class="fs-items" id="fest-items">${ST.map((s, i) => `<div class="fi" data-i="${i}" data-k="${s.k}" style="--i:${i}"><div class="fi-in"><span class="fi-pool"></span><span class="fi-plate"></span><span class="fi-ch">${char(s.ch, false)}</span><span class="fi-prop pr-${s.k}">${PROP[s.k] || ''}</span><span class="fi-lamp">${LAMP}</span><span class="fi-no">${s.no}</span><span class="fi-tag">${esc(s.name)}</span></div></div>`).join('')}</div>
  <p class="fs-hint" id="fest-hint">拖一下，桌子會轉。點最前面的角色就出發。</p>
</div>
<div class="fest-card" id="fest-card" role="group" aria-label="最前面這一站的說明">
  <div class="fc-head"><span class="fc-no" id="fc-no"></span><div class="fc-title"><h2 id="fc-name"></h2><p id="fc-four"></p></div></div>
  <div class="fc-f f-time"><span class="fc-k">時間</span><span class="fc-v" id="fc-time"></span></div>
  <div class="fc-f f-where"><span class="fc-k">使用</span><span class="fc-v" id="fc-where"></span></div>
  <div class="fc-f f-does"><span class="fc-k">學生做什麼</span><span class="fc-v" id="fc-does"></span></div>
  <div class="fc-f f-proof"><span class="fc-k">留下的學習表現紀錄</span><span class="fc-v" id="fc-proof"></span></div>
  <div class="fc-act"><button type="button" class="fc-nav" id="fest-prev" aria-label="上一站"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><path d="M13 3 L6 10 L13 17" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button><a class="fc-go" id="fest-go" href="#"></a><button type="button" class="fc-nav" id="fest-next" aria-label="下一站"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><path d="M7 3 L14 10 L7 17" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
  <p class="fc-live" id="fest-live" role="status" aria-live="polite"></p>
</div>
<div class="fest-fx" id="fest-fx" aria-hidden="true"></div>`;
    Home.el = root;
    const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
    const scene = $('#fest-scene'), top = $('#fest-top'), itemsBox = $('#fest-items'), items = $$('.fi'), fx = $('#fest-fx');
    let geo = { cx: 0, cy: 0, R: 0, Ri: 0 };
    let ang = 0, vel = 0, target = null, stiff = 9, raf = 0, lastT = 0, front = -1, dragging = false, moved = 0, userSpin = false, lastStepSeen = 0;
    /* left alone, the table keeps turning slowly so every station comes to the front in turn.  A touch, a key or the mouse over the
       table stops it; it starts again a few seconds after the last one.  Never under reduced motion, never while out of sight. */
    const AUTO_V = 9, AUTO_IDLE = 4200;          /* degrees a second (one round in 40 s); wait after the last touch */
    let autoOn = false, autoT = 0, hover = false, inView = true;
    const autoWanted = () => window.LBL_AUTOSPIN === true || (window.LBL_AUTOSPIN !== false && !navigator.webdriver);
    const autoOK = () => autoWanted() && motion() && !dragging && !hover && inView && !document.hidden && root.isConnected;
    const happy = {};

    /* start on the first station whose lamp is still dark */
    const firstDark = ST.findIndex(s => !lit()[s.k]);
    ang = (firstDark < 0 ? 0 : firstDark) * STEP;

    function measure() {
      const w = scene.clientWidth, h = scene.clientHeight; if (!w || !h) return;
      const R = Math.max(60, Math.min(w * 0.43, h * 0.56));
      geo = { cx: w / 2, cy: h * 0.47, R, Ri: R * 0.8 };
      scene.style.setProperty('--R', R.toFixed(1) + 'px'); scene.style.setProperty('--cx', geo.cx.toFixed(1) + 'px'); scene.style.setProperty('--cy', geo.cy.toFixed(1) + 'px');
      /* the backdrop (horizon, floor pattern, glow) is hung on the table, wherever the layout puts it */
      const rr = root.getBoundingClientRect(), sr = scene.getBoundingClientRect(), k = (root.offsetWidth && rr.width / root.offsetWidth) || 1;   /* k: the page may be drawn scaled (fit.js) */
      root.style.setProperty('--tx', ((sr.left - rr.left) / k + geo.cx).toFixed(1) + 'px'); root.style.setProperty('--ty', ((sr.top - rr.top) / k + geo.cy).toFixed(1) + 'px'); root.style.setProperty('--tr', R.toFixed(1) + 'px');
      layout();
    }
    function layout() {
      const { cx, cy, Ri } = geo; if (!Ri) return;
      top.style.transform = `scaleY(${TILT}) rotate(${ang.toFixed(2)}deg)`;
      let best = 0, bestZ = -2;
      for (let i = 0; i < N; i++) {
        const th = (i * STEP - ang) * RAD, z = Math.cos(th), x = cx + Ri * Math.sin(th), y = cy + Ri * TILT * z;
        const s = 0.58 + 0.42 * ((z + 1) / 2);      /* the one in front is drawn at its full size, so it stays sharp */
        const el = items[i];
        el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(3)})`;
        el.style.zIndex = String(100 + Math.round(z * 60));
        if (z > bestZ) { bestZ = z; best = i; }
      }
      if (best !== front) { if (front >= 0) items[front].classList.remove('front'); front = best; items[front].classList.add('front'); paintCard(); }
    }
    const nearest = a => Math.round(a / STEP) * STEP;
    function settle() {
      userSpin = false; stiff = 9; itemsBox.style.setProperty('--lean', '0deg');
      autoArm();
      const s = ST[front]; if (s) $('#fest-live').textContent = `第 ${s.no} 站 ${s.name}，${FOUR[s.four].name}，${s.time}，共 ${s.dur}。`;
    }
    function loop(t) {
      raf = 0; const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016); lastT = t;
      if (autoOn && !autoOK()) { autoOn = false; if (!dragging) target = nearest(ang); }
      if (autoOn) { ang += AUTO_V * dt; vel = 0; }
      else if (!dragging) {
        if (target == null) { ang += vel * dt; vel *= Math.exp(-dt * 2.4); if (Math.abs(vel) < 45) target = nearest(ang + vel * 0.12); }
        if (target != null) { const d = target - ang; ang += d * (1 - Math.exp(-dt * stiff)); vel = d * stiff * 0.5; if (Math.abs(d) < 0.06) { ang = target; target = null; vel = 0; } }
      }
      if (userSpin) { const stepNow = Math.round(ang / STEP); if (stepNow !== lastStepSeen) { lastStepSeen = stepNow; api.tick(); } }
      itemsBox.style.setProperty('--lean', clamp(-vel * 0.028, -12, 12).toFixed(2) + 'deg');
      layout();
      if (autoOn || dragging || target != null || Math.abs(vel) > 0.5) kick(); else settle();
    }
    function autoArm() {
      clearTimeout(autoT); if (!root.isConnected) return;
      autoT = setTimeout(() => { if (!root.isConnected) return; if (autoOK() && target == null && Math.abs(vel) < 0.5) { autoOn = true; userSpin = false; kick(); } else autoArm(); }, AUTO_IDLE);
    }
    const autoStop = () => { autoOn = false; autoArm(); };
    function kick() { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); } }
    function turnTo(i, user) {
      const cur = Math.round(ang / STEP), want = ((i % N) + N) % N; let diff = want - (((cur % N) + N) % N);
      if (diff > N / 2) diff -= N; if (diff < -N / 2) diff += N;
      const to = (cur + diff) * STEP;
      if (!motion()) { ang = to; target = null; vel = 0; layout(); settle(); return; }
      autoOn = false; userSpin = !!user; lastStepSeen = Math.round(ang / STEP); stiff = 9; target = to; kick();
    }
    Home.turnTo = (i, user) => turnTo(i, user);
    /* a push from outside (the cut from the opening film): the table whirls, slows down and settles like after a flick */
    Home.whirl = v => { if (!motion()) return; autoOn = false; clearTimeout(autoT); userSpin = false; target = null; vel = clamp(v, -1600, 1600); kick(); };
    Home.front = () => front;

    /* ----- the card of the station in front ----- */
    function paintCard() {
      const s = ST[front]; if (!s) return;
      root.setAttribute('data-four', s.four);
      $('#fc-no').textContent = s.no; $('#fc-name').textContent = s.name;
      $('#fc-four').innerHTML = `<span class="four four-${s.four}">${esc(FOUR[s.four].name)}</span>${s.sub ? `<span class="fc-sub">${esc(s.sub)}</span>` : ''}`;
      $('#fc-time').innerHTML = `${esc(s.time)}<small>共 ${esc(s.dur)}</small>`;
      $('#fc-where').textContent = s.where; $('#fc-does').textContent = s.does; $('#fc-proof').textContent = s.proof;
      const go = $('#fest-go'); go.setAttribute('href', s.href); go.setAttribute('data-st', s.k);
      if (s.ext) { go.setAttribute('target', '_blank'); go.setAttribute('rel', 'noopener'); } else { go.removeAttribute('target'); go.removeAttribute('rel'); }
      go.textContent = `開始第 ${s.no} 站`;
      if (api.onFront) api.onFront(front);
    }

    /* ----- lamps ----- */
    function paintLamps(justLit) {
      const L = lit(), n = litCount();
      root.setAttribute('data-lit', String(n)); root.style.setProperty('--lit', String(n));
      items.forEach((el, i) => {
        const on = !!L[ST[i].k]; el.classList.toggle('lit', on);
        if (happy[i] !== on && hasChar(ST[i].ch)) { happy[i] = on; el.querySelector('.fi-ch').innerHTML = char(ST[i].ch, on); }   /* a lit station's character cheers up */
      });
      $$('.lampb').forEach(b => { const on = !!L[b.dataset.k]; b.classList.toggle('lit', on); b.setAttribute('aria-pressed', String(on)); });
      $$('.tp-petal').forEach(p => p.classList.toggle('lit', !!L[p.getAttribute('data-k')]));
      $$('.gl-bulb').forEach(b => b.classList.toggle('lit', +b.getAttribute('data-n') < n * 2));
      $('#fest-count').textContent = n >= N ? '六盞燈都亮了，派對開始' : `已點亮 ${n}／${N} 盞燈`;
      $('#fest-reset').hidden = n === 0;
      root.classList.toggle('party', n >= N);
      if (justLit && justLit.length && motion()) justLit.forEach((k, j) => { const el = items[ST.findIndex(s => s.k === k)]; if (el) api.later(() => { el.classList.remove('justlit'); void el.offsetWidth; el.classList.add('justlit'); sparkAt(el, 12); }, 250 + j * 260); });
      if (api.onLamps) api.onLamps(L, n);
    }
    function sparkAt(el, n, colors) {
      if (!el || !motion() || !root.isConnected) return;
      const r = el.querySelector('.fi-lamp').getBoundingClientRect(), b = fx.getBoundingClientRect();
      burst(r.left + r.width * 0.5 - b.left, r.top + r.height * 0.3 - b.top, n, colors);
    }
    function burst(x, y, n, colors, reach) {
      if (!motion() || !fx.animate) return;
      colors = colors || ['#FFE39A', '#FFB13B', '#FF7A3D', '#FFF3DC'];
      for (let i = 0; i < n; i++) {
        const p = document.createElement('i'); p.className = 'fx-p'; p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.background = colors[i % colors.length];
        fx.appendChild(p);
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.4, d = (reach || 46) * (0.6 + Math.random() * 0.7);
        const an = p.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(calc(-50% + ${(Math.cos(a) * d).toFixed(1)}px),calc(-50% + ${(Math.sin(a) * d).toFixed(1)}px)) scale(1)`, opacity: 1, offset: 0.6 }, { transform: `translate(calc(-50% + ${(Math.cos(a) * d * 1.2).toFixed(1)}px),calc(-50% + ${(Math.sin(a) * d * 1.2 + 16).toFixed(1)}px)) scale(.2)`, opacity: 0 }], { duration: 620 + Math.random() * 380, easing: 'cubic-bezier(.2,.7,.3,1)' });
        an.onfinish = () => p.remove(); setTimeout(() => p.remove(), 1500);
      }
    }
    /* all six lamps: fireworks over the roofs.  A rocket climbs, then two rings of streaks open and sink a little as they fade */
    function firework(x, y, cols, reach) {
      if (!motion() || !fx.animate || !root.isConnected) return;
      const rocket = document.createElement('i'); rocket.className = 'fx-r'; rocket.style.left = x + 'px'; rocket.style.top = y + 'px'; fx.appendChild(rocket);
      const climb = Math.max(90, reach * 1.5);
      const ra = rocket.animate([{ transform: `translate(-50%,${climb}px) scaleY(1.6)`, opacity: .9 }, { transform: 'translate(-50%,0) scaleY(.6)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.7,.4,1)' });
      const open = () => {
        rocket.remove(); if (!root.isConnected) return;
        const flash = document.createElement('i'); flash.className = 'fx-f'; flash.style.left = x + 'px'; flash.style.top = y + 'px'; flash.style.width = flash.style.height = reach * 1.5 + 'px'; fx.appendChild(flash);
        const fa = flash.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: .95 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], { duration: 520, easing: 'ease-out' }); fa.onfinish = () => flash.remove(); setTimeout(() => flash.remove(), 900);
        [[22, 1, cols[0]], [12, 0.55, cols[1]]].forEach(([n, k, col], ring) => {
          for (let i = 0; i < n; i++) {
            const s = document.createElement('i'); s.className = 'fx-s'; s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.background = `linear-gradient(180deg,${ring ? '#FFFFFF' : cols[2]},${col} 45%,rgba(255,255,255,0))`; fx.appendChild(s);
            const a = (360 / n) * i + (ring ? 14 : 0) + Math.random() * 6, d = reach * k * (0.86 + Math.random() * 0.28), drop = reach * 0.28;
            const an = s.animate([
              { transform: `translate(-50%,-50%) rotate(${a.toFixed(1)}deg) translateY(${(-d * 0.08).toFixed(1)}px) scaleY(.3)`, opacity: 1 },
              { transform: `translate(-50%,-50%) translate(0,${(drop * 0.25).toFixed(1)}px) rotate(${a.toFixed(1)}deg) translateY(${(-d).toFixed(1)}px) scaleY(1.2)`, opacity: 1, offset: 0.55 },
              { transform: `translate(-50%,-50%) translate(0,${drop.toFixed(1)}px) rotate(${a.toFixed(1)}deg) translateY(${(-d * 1.08).toFixed(1)}px) scaleY(.5)`, opacity: 0 }
            ], { duration: 1050 + Math.random() * 350, easing: 'cubic-bezier(.12,.72,.3,1)' });
            an.onfinish = () => s.remove(); setTimeout(() => s.remove(), 1800);
          }
        });
      };
      ra.onfinish = open; setTimeout(() => { if (rocket.isConnected) open(); }, 700);
    }
    function fireworks() {
      if (!motion()) return;
      const cols = [['#FFB13B', '#FFE39A', '#FFF3DC'], ['#F0457F', '#FFB3CF', '#FFF3DC'], ['#19B5A5', '#A5F3E8', '#FFF3DC'], ['#8B7BFF', '#D6CFFF', '#FFF3DC'], ['#FF7A3D', '#FFD27A', '#FFF3DC']];
      const spots = [[.5, .2], [.2, .26], [.8, .22], [.36, .14], [.66, .3], [.12, .16], [.9, .34], [.5, .12], [.3, .3], [.74, .14]];
      spots.forEach((sp, k) => api.later(() => { if (!root.isConnected) return; const b = fx.getBoundingClientRect(); firework(b.width * (sp[0] + (Math.random() - .5) * .06), b.height * (sp[1] + (Math.random() - .5) * .05), cols[k % cols.length], clamp(b.width * 0.09, 54, 128)); }, 150 + k * 290));
    }
    /* justLit: the lamps that came on since the stage was last painted.  sound = the change came from a tap on this page */
    Home.refresh = function (justLit, sound) {
      justLit = justLit || []; paintLamps(justLit);
      if (justLit.length && litCount() >= N) { fireworks(); if (sound) api.win(); } else if (justLit.length && sound) api.chime();
    };

    /* ----- controls ----- */
    $('#fest-prev').onclick = () => turnTo(front - 1, true);
    $('#fest-next').onclick = () => turnTo(front + 1, true);
    $$('.lampb').forEach(b => b.onclick = () => { const k = b.dataset.k, on = !lit()[k]; api.setLit(k, on); if (on) turnTo(ST.findIndex(s => s.k === k), false); Home.refresh(on ? [k] : [], true); });
    $('#fest-reset').onclick = () => { api.resetLit(); Home.refresh([]); };

    /* turn the table with a finger or the mouse.  A tap on a character brings it to the front; a tap on the one in front opens its station */
    let pid = null, lastX = 0, lastMoveT = 0, downItem = null, openOnClick = null;
    scene.addEventListener('pointerdown', e => {
      if (e.button != null && e.button > 0) return;
      autoOn = false; clearTimeout(autoT);
      pid = e.pointerId; lastX = e.clientX; lastMoveT = performance.now(); moved = 0; dragging = true; vel = 0; target = null; userSpin = true; lastStepSeen = Math.round(ang / STEP); openOnClick = null;
      downItem = (e.target.closest && e.target.closest('.fi')) || null;
      try { scene.setPointerCapture(pid); } catch (err) {}
      const h = $('#fest-hint'); if (h) h.classList.add('gone');
      const b = fx.getBoundingClientRect(); burst(e.clientX - b.left, e.clientY - b.top, 6, ['#FFF3DC', '#FFD27A', '#FF9AC0'], 26);
      kick();
    });
    scene.addEventListener('pointermove', e => {
      if (!dragging || e.pointerId !== pid) return;
      const dx = e.clientX - lastX, now = performance.now(), dt = Math.max(1, now - lastMoveT) / 1000; lastX = e.clientX; lastMoveT = now; moved += Math.abs(dx);
      const dA = -dx / (geo.Ri || 200) / RAD;      /* the rim follows the finger */
      if (motion()) { ang += dA; vel = vel * 0.6 + (dA / dt) * 0.4; kick(); }
    });
    scene.addEventListener('pointerup', e => {
      if (!dragging || e.pointerId !== pid) return;
      dragging = false; try { scene.releasePointerCapture(pid); } catch (err) {}
      if (moved < 8) {           /* a tap, not a drag */
        vel = 0;
        if (downItem) {
          const i = +downItem.dataset.i, wasFront = i === front && Math.abs(ang - nearest(ang)) < 6;
          if (wasFront) { downItem.classList.remove('poke'); void downItem.offsetWidth; downItem.classList.add('poke'); if (ST[i].ext) openOnClick = ST[i]; else api.open(ST[i]); }
          else turnTo(i, true);
        }
        if (target == null) target = nearest(ang);
      } else if (!motion()) { target = null; ang = nearest(ang); vel = 0; layout(); }
      else if (Math.abs(vel) < 70) target = nearest(ang + vel * 0.1);
      else { vel = clamp(vel, -820, 820); target = null; }
      kick();
    });
    scene.addEventListener('pointercancel', e => { if (!dragging || e.pointerId !== pid) return; dragging = false; vel = 0; target = nearest(ang); kick(); });
    /* a page that opens in a new tab is opened from the click itself, which every browser accepts as the user's own action */
    scene.addEventListener('click', () => { const s = openOnClick; openOnClick = null; if (s) api.open(s); });
    /* a little depth: the far layers lean with the pointer (mouse only — a finger is busy turning the table) */
    let pmRaf = 0, px = 0, py = 0;
    root.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || !motion()) return;
      const r = root.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - 0.5; py = (e.clientY - r.top) / r.height - 0.5;
      if (!pmRaf) pmRaf = requestAnimationFrame(() => { pmRaf = 0; root.style.setProperty('--px', px.toFixed(3)); root.style.setProperty('--py', py.toFixed(3)); });
    });

    scene.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hover = true; } });
    scene.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hover = false; autoArm(); } });
    if (window.IntersectionObserver) { const io = new IntersectionObserver(es => { if (!root.isConnected) { io.disconnect(); return; } inView = es[es.length - 1].isIntersecting; if (inView) autoArm(); }, { threshold: 0.25 }); io.observe(scene); }
    Home.auto = () => autoOn;
    Home.keys = function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft') { turnTo(front - 1, true); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { turnTo(front + 1, true); e.preventDefault(); }
      else if (/^[1-6]$/.test(e.key)) turnTo(+e.key - 1, true);
    };

    if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (root.isConnected) measure(); else ro.disconnect(); }); ro.observe(scene); ro.observe(root); }
    else { const onR = () => { if (root.isConnected) measure(); else removeEventListener('resize', onR); }; addEventListener('resize', onR); }
    measure(); paintLamps([]); settle(); $('#fest-live').textContent = '';
    /* the way in: the table turns once round and comes to rest (only the first time on this page load) */
    if (motion() && !Home.seen) { Home.seen = true; const to = ang; ang = to - 240; layout(); stiff = 2.6; api.later(() => { target = to; userSpin = false; kick(); }, 320); }
    Home.seen = true;
    return Home;
  };

  /* ---------- the 40-minute strip under the stage ---------- */
  const PRE = 14;     /* the first twenty minutes are drawn short (per cent of the strip); the second twenty to scale */
  Home.timeline = function (stations, extras) {
    const total = 1200;
    const segs = [{ kind: 'x', four: 'lead', sec: extras.mission.sec, label: '任務', title: `${extras.mission.time}（共 ${extras.mission.dur}）${extras.mission.name}` }]
      .concat(stations.map((s, i) => ({ kind: 's', i, four: s.four, sec: s.sec, label: String(s.no), name: s.name, more: `${s.time}，共 ${s.dur}，${FOUR[s.four].name}`, title: `第 ${s.no} 站 ${s.name}：${s.time}（共 ${s.dur}）${FOUR[s.four].name}` })))
      .concat([{ kind: 'x', four: 'lead', sec: extras.exit.sec, label: '回顧', title: `${extras.exit.time}（共 ${extras.exit.dur}）${extras.exit.name}` }]);
    const html = segs.map(g => { const style = `flex:${g.sec} 1 0`;
      return g.kind === 's' ? `<button type="button" class="tl-seg four-${g.four}" style="${style}" data-i="${g.i}" title="${esc(g.title)}"><b>${esc(g.label)}</b> <span class="tl-nm">${esc(g.name)}</span><span class="tl-sr">，${esc(g.more)}</span></button>`
        : `<span class="tl-seg tl-x four-${g.four}" style="${style}" title="${esc(g.title)}"><b>${esc(g.label)}</b></span>`; }).join('');
    const marks = [['20:00', 0, 0], ['22:00', 120, 1], ['26:00', 360, 0], ['28:00', 480, 1], ['32:00', 720, 0], ['35:00', 900, 1], ['38:30', 1110, 1], ['40:00', 1200, 0]];
    const pos = sec => (PRE + (100 - PRE) * sec / total).toFixed(3);
    return `<div class="tl" id="tl">
  <div class="tl-strip"><span class="tl-seg tl-pre" style="flex:0 0 ${PRE}%" title="${esc(extras.pre.time)}（共 ${esc(extras.pre.dur)}）${esc(extras.pre.name)}"><b>Ankita</b></span><div class="tl-run">${html}</div><i class="tl-ph" id="tl-ph" hidden></i></div>
  <div class="tl-ticks" aria-hidden="true"><span class="first" style="left:0">0:00</span>${marks.map(m => `<span class="${m[2] ? 'tk-o' : ''}${m[1] === total ? ' last' : ''}" style="left:${pos(m[1])}%">${m[0]}</span>`).join('')}</div>
  <ul class="tl-legend">${Object.keys(FOUR).map(k => `<li><span class="four four-${k}">${FOUR[k].name}</span>${FOUR[k].gloss}</li>`).join('')}</ul>
</div>`;
  };
  /* where the lesson clock stands on that strip (elapsed = seconds since the start of the 40-minute lesson, or null when the timer is not running) */
  Home.clock = function (elapsed) {
    const ph = document.getElementById('tl-ph'); if (!ph) return;
    const on = elapsed != null && elapsed >= 0 && elapsed <= 2400;
    ph.hidden = !on;
    if (on) ph.style.left = (elapsed <= 1200 ? PRE * elapsed / 1200 : PRE + (100 - PRE) * (elapsed - 1200) / 1200).toFixed(2) + '%';
    document.querySelectorAll('.road [data-t0]').forEach(r => r.classList.toggle('now', on && elapsed >= +r.getAttribute('data-t0') && elapsed < +r.getAttribute('data-t1')));
  };
  /* ---------- the same table on a station page (Spin): any number of things stand on it, and it really turns ----------
     el: the box to draw in.  o.items: one piece of HTML per thing (a food character).  o.tick(): a step went past the front.
     o.onFlick(): the table was flicked by hand.  Returns { spinTo(i, done), busy() }.  The thing in front is the chosen one. */
  const PLAIN_TOP = (() => {
    let s = `<svg class="ft-top" viewBox="-100 -100 200 200" focusable="false"><circle r="100" fill="url(#ft-brass)"/><circle r="94" fill="url(#ft-top)"/>`;
    for (let i = 0; i < 24; i++) { const a = i * 15 * RAD; s += `<circle cx="${(86 * Math.sin(a)).toFixed(1)}" cy="${(86 * Math.cos(a)).toFixed(1)}" r="5.6" fill="${i % 2 ? '#FFC233' : '#FF8A3D'}"/>`; }
    s += `<circle r="77" fill="none" stroke="#FFD98A" stroke-width="1.6"/>`;
    const cols = ['#FFB627', '#19B5A5', '#F0457F', '#8B7BFF'];
    for (let i = 0; i < 12; i++) s += `<g transform="rotate(${30 * i})"><path d="M0 26 C17 38 17 58 0 74 C-17 58 -17 38 0 26Z" fill="${cols[i % 4]}"/><path d="M0 36 C9 44 9 54 0 62 C-9 54 -9 44 0 36Z" fill="#fff" opacity=".18"/><circle cy="49" r="3.4" fill="#FFF3DC"/></g>`;
    for (let i = 0; i < 12; i++) s += `<path transform="rotate(${30 * i + 15})" d="M0 6 C6 11 6 18 0 24 C-6 18 -6 11 0 6Z" fill="${i % 2 ? '#FFE39A' : '#FFC233'}"/>`;
    return s + `</svg>`;
  })();
  Home.table = function (el, o) {
    const n = o.items.length, STEPN = 360 / Math.max(1, n);
    const motion = () => !o.reduce && (o.animOn ? o.animOn() : true);
    el.classList.add('tt'); el.classList.toggle('still', !motion());
    el.innerHTML = DEFS + `<div class="tt-bg" aria-hidden="true"><div class="tt-sky"></div>${SKYLINE}<div class="tt-floor"></div>${GARLAND}</div>
<div class="tt-spot" aria-hidden="true"></div><div class="tt-base" aria-hidden="true">${TABLE_BASE}</div><div class="tt-top" aria-hidden="true" id="${o.topId || 'tt-top'}">${PLAIN_TOP}</div>
<div class="tt-items" aria-hidden="true">${o.items.map((h, i) => `<div class="ti" data-i="${i}" style="--i:${i}"><div class="ti-in"><span class="ti-pool"></span><span class="ti-plate"></span><span class="ti-ch">${h}</span></div></div>`).join('')}</div>
<div class="tt-mark" aria-hidden="true"></div><div class="tt-fx" aria-hidden="true"></div>` + (o.extra || '');
    const top = el.querySelector('.tt-top'), box = el.querySelector('.tt-items'), items = [...el.querySelectorAll('.ti')], fx = el.querySelector('.tt-fx');
    let geo = { cx: 0, cy: 0, Ri: 0 }, ang = 0, front = -1, busy = false, raf = 0;
    function measure() {
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
      const R = Math.max(50, Math.min(w * 0.46, h * 0.56));
      geo = { cx: w / 2, cy: h * 0.5, Ri: R * 0.83, R };
      el.style.setProperty('--R', R.toFixed(1) + 'px'); el.style.setProperty('--cx', geo.cx.toFixed(1) + 'px'); el.style.setProperty('--cy', geo.cy.toFixed(1) + 'px');
      el.style.setProperty('--sz', (R * clamp(4.6 / Math.max(1, n), 0.38, 0.6)).toFixed(1) + 'px');
      layout();
    }
    function layout() {
      const { cx, cy, Ri } = geo; if (!Ri) return;
      top.style.transform = `scaleY(${TILT}) rotate(${ang.toFixed(2)}deg)`;
      let best = 0, bz = -2;
      for (let i = 0; i < n; i++) {
        const th = (i * STEPN - ang) * RAD, z = Math.cos(th), s = 0.5 + 0.5 * ((z + 1) / 2);
        items[i].style.transform = `translate3d(${(cx + Ri * Math.sin(th)).toFixed(1)}px,${(cy + Ri * TILT * z).toFixed(1)}px,0) scale(${s.toFixed(3)})`;
        items[i].style.zIndex = String(100 + Math.round(z * 60));
        if (z > bz) { bz = z; best = i; }
      }
      if (best !== front) { if (front >= 0) items[front].classList.remove('front'); front = best; if (items[front]) items[front].classList.add('front'); }
    }
    function sparks(x, y, k) {
      if (!motion() || !fx.animate) return;
      const cols = ['#FFE39A', '#FFB13B', '#FF8FB5', '#9FF0E2', '#FFF3DC'];
      for (let i = 0; i < k; i++) { const p = document.createElement('i'); p.className = 'fx-p'; p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.background = cols[i % cols.length]; fx.appendChild(p);
        const a = (Math.PI * 2 * i) / k + Math.random() * 0.5, d = 40 + Math.random() * 60;
        const an = p.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(calc(-50% + ${(Math.cos(a) * d).toFixed(1)}px),calc(-50% + ${(Math.sin(a) * d - 20).toFixed(1)}px)) scale(1)`, opacity: 1, offset: 0.6 }, { transform: `translate(calc(-50% + ${(Math.cos(a) * d * 1.2).toFixed(1)}px),calc(-50% + ${(Math.sin(a) * d * 1.2 + 14).toFixed(1)}px)) scale(.2)`, opacity: 0 }], { duration: 700 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.3,1)' });
        an.onfinish = () => p.remove(); setTimeout(() => p.remove(), 1500); }
    }
    /* the speed climbs evenly for the first sixth, then falls away to nothing: no jerk at the start, none at the stop */
    const spinEase = p => { const a = 0.16, k = 1 / (a / 2 + (1 - a) / 2.5);
      if (p < a) return k * (p * p) / (2 * a);
      const q = (p - a) / (1 - a); return k * (a / 2 + (1 - a) * (1 - Math.pow(1 - q, 2.5)) / 2.5); };
    function spinTo(idx, done) {
      if (!n) { done && done(); return; }
      items.forEach(x => x.classList.remove('win'));
      /* the turn is the draw itself, so it is shown even when the system asks for less motion: then one slower turn, no lean */
      const calm = !motion(), turns = calm ? 1 : (o.turns == null ? 3 : o.turns);
      const start = ang, delta = (((idx * STEPN - start) % 360) + 360) % 360, total = start + 360 * turns + delta;
      const dur = calm ? 2200 : (o.dur || 4200), t0 = performance.now(); let last = Math.round(start / STEPN), prev = start;
      busy = true; el.classList.add('spinning');
      const frame = now => {
        if (!el.isConnected) { busy = false; return; }
        const pr = dur ? Math.min(1, (now - t0) / dur) : 1; ang = start + (total - start) * spinEase(pr);
        box.style.setProperty('--lean', calm ? '0deg' : clamp(-(ang - prev) * 1.6, -14, 14).toFixed(2) + 'deg'); prev = ang;
        const st = Math.round(ang / STEPN); if (st !== last) { last = st; o.tick && o.tick(); }
        layout();
        if (pr < 1) raf = requestAnimationFrame(frame);
        else { ang = total; layout(); busy = false; el.classList.remove('spinning'); box.style.setProperty('--lean', '0deg');
          const w = items[((idx % n) + n) % n]; if (w) { w.classList.add('win'); sparks(geo.cx, geo.cy + geo.Ri * TILT - geo.R * 0.2, 16); }
          done && done(); }
      };
      raf = requestAnimationFrame(frame);
    }
    /* by hand: the table follows the finger; let go slowly and it settles on the nearest place, flick it and the station takes over */
    let pid = null, lx = 0, lt = 0, vel = 0, drag = false, moved = 0, settle = 0;
    const settleTo = to => { cancelAnimationFrame(settle); const step = () => { if (!el.isConnected || busy || drag) return; const d = to - ang; if (Math.abs(d) < 0.1) { ang = to; layout(); return; } ang += d * 0.2; layout(); settle = requestAnimationFrame(step); }; settle = requestAnimationFrame(step); };
    el.addEventListener('pointerdown', e => { if (busy || (e.button != null && e.button > 0) || (e.target.closest && e.target.closest('button'))) return; pid = e.pointerId; lx = e.clientX; lt = performance.now(); vel = 0; moved = 0; drag = true; cancelAnimationFrame(settle); try { el.setPointerCapture(pid); } catch (err) {} });
    el.addEventListener('pointermove', e => { if (!drag || e.pointerId !== pid || busy) return; const dx = e.clientX - lx, now = performance.now(), dt = Math.max(1, now - lt) / 1000; lx = e.clientX; lt = now; moved += Math.abs(dx);
      const dA = -dx / (geo.Ri || 200) / RAD; if (motion()) { ang += dA; vel = vel * 0.6 + (dA / dt) * 0.4; layout(); } });
    const end = e => { if (!drag || (e.pointerId != null && e.pointerId !== pid)) return; drag = false; try { el.releasePointerCapture(pid); } catch (err) {}
      if (busy) return; if (moved > 24 && Math.abs(vel) > 260 && o.onFlick) { o.onFlick(); if (!busy) settleTo(Math.round(ang / STEPN) * STEPN); } else settleTo(Math.round(ang / STEPN) * STEPN); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (el.isConnected) measure(); else ro.disconnect(); }); ro.observe(el); }
    measure();
    return { spinTo, busy: () => busy, front: () => front, angle: () => ang };
  };

  Home.FOUR = FOUR;
  window.LBLHome = Home;
})();
