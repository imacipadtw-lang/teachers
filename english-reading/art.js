// Cute, simple SVG illustrations drawn in code (original characters).
(function () {
  const C = {
    sky1: "#BFE6FF", sky2: "#E9F7FF", grass: "#9ED46B", grass2: "#86C255", tree: "#5DB85C", tree2: "#4CA84E",
    trunk: "#A9744F", water: "#6EC6F0", water2: "#A8DEF7", bear: "#B9824F", bear2: "#D9A877", rab: "#F7F3EE",
    rab2: "#F4B6C2", fox: "#F28C38", fox2: "#FFF4E6", wood: "#C68A55", wood2: "#9C6638", ink: "#3B2A20",
  };
  const g = (s, x = 0, y = 0, k = 1, flip = false) =>
    `<g transform="translate(${x},${y}) scale(${flip ? -k : k},${k})">${s}</g>`;


  let _ad = 0;
  const anim = (cls, inner, d) => `<g class="an ${cls}" style="animation-delay:-${(d != null ? d : ((_ad = (_ad * 7 + 3) % 17) / 6)).toFixed(2)}s">${inner}</g>`;
  const CH = (s, mood) => anim("ch m-" + (mood || "smile"), s);
  function eyes(mood, dx, y, r = 5) {
    if (mood === "happy") return `<path d="M${-dx - 6},${y} q6,-7 12,0 M${dx - 6},${y} q6,-7 12,0" stroke="${C.ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    if (mood === "tired") return `<path d="M${-dx - 6},${y} h12 M${dx - 6},${y} h12" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>`;
    let s = anim("blink", `<circle cx="${-dx}" cy="${y}" r="${r}" fill="${C.ink}"/><circle cx="${dx}" cy="${y}" r="${r}" fill="${C.ink}"/>` +
      `<circle cx="${-dx + 1.6}" cy="${y - 1.8}" r="${r * 0.38}" fill="#fff"/><circle cx="${dx + 1.6}" cy="${y - 1.8}" r="${r * 0.38}" fill="#fff"/>`);
    if (mood === "sad" || mood === "worried" || mood === "hurt")
      s += `<path d="M${-dx - 8},${y - 8} l12,-5 M${dx + 8},${y - 8} l-12,-5" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>`;
    return s;
  }
  function mouth(mood, y, w = 10) {
    if (mood === "happy") return `<path d="M${-w},${y - 2} q${w},${w * 1.3} ${2 * w},0 z" fill="#E35D6A" stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round"/>`;
    if (mood === "sad" || mood === "hurt") return `<path d="M${-w * 0.7},${y + 4} q${w * 0.7},-8 ${w * 1.4},0" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    if (mood === "worried" || mood === "tired") return `<path d="M${-w * 0.6},${y + 2} q${w * 0.3},-4 ${w * 0.6},0 t${w * 0.6},0" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    if (mood === "talk") return `<ellipse cx="0" cy="${y + 1}" rx="${w * 0.45}" ry="${w * 0.55}" fill="#E35D6A" stroke="${C.ink}" stroke-width="2.5"/>`;
    return `<path d="M${-w * 0.6},${y} q${w * 0.6},6 ${w * 1.2},0" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  }
  const blush = (dx, y, c = "#FF9AA8") => `<ellipse cx="${-dx}" cy="${y}" rx="8" ry="5" fill="${c}" opacity=".75"/><ellipse cx="${dx}" cy="${y}" rx="8" ry="5" fill="${c}" opacity=".75"/>`;
  const tear0 = (x, y) => `<path d="M${x},${y} q-6,10 0,14 q6,-4 0,-14z" fill="#7CC8F5" stroke="#3B8DC4" stroke-width="1.5"/>`;
  const tear = (...a) => anim("drip", tear0(...a));
  const sweat0 = (x, y) => `<path d="M${x},${y} q-7,11 0,15 q7,-4 0,-15z" fill="#BFE8FF" stroke="#4A9BD0" stroke-width="2"/>`;
  const sweat = (...a) => anim("drip", sweat0(...a));

  // ---------- characters (origin = feet center) ----------
  function bear(mood = "smile", o = {}) {
    let s = "";
    s += `<ellipse cx="0" cy="2" rx="62" ry="10" fill="#000" opacity=".12"/>`;
    // legs
    if (o.sit) {
      s += `<ellipse cx="-34" cy="-14" rx="26" ry="18" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/>`;
      s += `<ellipse cx="34" cy="-14" rx="26" ry="18" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/>`;
      s += `<ellipse cx="-50" cy="-12" rx="11" ry="13" fill="${C.bear2}"/>`;
      if (o.hurt) s += `<g><rect x="22" y="-30" width="34" height="30" rx="9" fill="#fff" stroke="${C.ink}" stroke-width="3"/><path d="M28,-21 h22 M28,-12 h22" stroke="#E57373" stroke-width="3"/></g>`;
      else s += `<ellipse cx="50" cy="-12" rx="11" ry="13" fill="${C.bear2}"/>`;
    } else {
      s += `<rect x="-38" y="-46" width="28" height="46" rx="13" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/>`;
      s += `<rect x="10" y="-46" width="28" height="46" rx="13" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/>`;
    }
    // body
    s += `<ellipse cx="0" cy="-74" rx="54" ry="52" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/>`;
    s += `<ellipse cx="0" cy="-66" rx="32" ry="33" fill="${C.bear2}"/>`;
    // arms
    if (o.arms === "up") {
      s += `<rect x="-78" y="-150" width="26" height="62" rx="13" transform="rotate(-18 -65 -96)" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/>`;
      s += `<rect x="52" y="-150" width="26" height="62" rx="13" transform="rotate(18 65 -96)" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/>`;
    } else if (o.arms === "hug") {
      s += `<rect x="-82" y="-108" width="70" height="26" rx="13" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/>`;
      s += `<rect x="12" y="-108" width="70" height="26" rx="13" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/>`;
    } else if (o.arms === "wave") {
      s += `<rect x="-72" y="-104" width="26" height="54" rx="13" transform="rotate(14 -59 -77)" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/>`;
      s += anim("wave", `<rect x="52" y="-164" width="26" height="62" rx="13" transform="rotate(24 65 -110)" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/>`, 0);
    } else {
      s += `<rect x="-72" y="-104" width="26" height="54" rx="13" transform="rotate(14 -59 -77)" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/>`;
      s += `<rect x="46" y="-104" width="26" height="54" rx="13" transform="rotate(-14 59 -77)" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/>`;
    }
    // head
    const hy = -160;
    s += `<circle cx="-46" cy="${hy - 40}" r="20" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/><circle cx="-46" cy="${hy - 40}" r="10" fill="${C.bear2}"/>`;
    s += `<circle cx="46" cy="${hy - 40}" r="20" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/><circle cx="46" cy="${hy - 40}" r="10" fill="${C.bear2}"/>`;
    s += `<ellipse cx="0" cy="${hy}" rx="62" ry="54" fill="${C.bear}" stroke="${C.ink}" stroke-width="4"/>`;
    s += `<ellipse cx="0" cy="${hy + 18}" rx="25" ry="19" fill="${C.bear2}"/>`;
    s += `<ellipse cx="0" cy="${hy + 8}" rx="9" ry="6.5" fill="${C.ink}"/>`;
    s += eyes(mood, 24, hy - 8, 6.5) + blush(36, hy + 14) + mouth(mood, hy + 24, 9);
    if (mood === "sad") s += tear(-34, hy + 2);
    if (o.sweat) s += sweat(56, hy - 32) + sweat(70, hy - 8);
    return CH(s, mood);
  }

  function rabbit(mood = "smile", o = {}) {
    let s = `<ellipse cx="0" cy="2" rx="36" ry="7" fill="#000" opacity=".12"/>`;
    s += `<ellipse cx="-16" cy="-8" rx="15" ry="9" fill="${C.rab}" stroke="${C.ink}" stroke-width="3.5"/><ellipse cx="16" cy="-8" rx="15" ry="9" fill="${C.rab}" stroke="${C.ink}" stroke-width="3.5"/>`;
    s += `<ellipse cx="0" cy="-36" rx="30" ry="30" fill="${C.rab}" stroke="${C.ink}" stroke-width="3.5"/>`;
    s += `<circle cx="28" cy="-24" r="9" fill="#fff" stroke="${C.ink}" stroke-width="3"/>`;
    const hy = -86;
    const droop = mood === "sad" || mood === "worried" || o.droop;
    if (droop) {
      s += `<ellipse cx="-30" cy="${hy - 26}" rx="11" ry="34" transform="rotate(-55 -30 ${hy - 26})" fill="${C.rab}" stroke="${C.ink}" stroke-width="3.5"/><ellipse cx="-30" cy="${hy - 26}" rx="5" ry="24" transform="rotate(-55 -30 ${hy - 26})" fill="${C.rab2}"/>`;
      s += `<ellipse cx="30" cy="${hy - 26}" rx="11" ry="34" transform="rotate(55 30 ${hy - 26})" fill="${C.rab}" stroke="${C.ink}" stroke-width="3.5"/><ellipse cx="30" cy="${hy - 26}" rx="5" ry="24" transform="rotate(55 30 ${hy - 26})" fill="${C.rab2}"/>`;
    } else {
      s += `<ellipse cx="-14" cy="${hy - 50}" rx="11" ry="34" transform="rotate(-8 -14 ${hy - 50})" fill="${C.rab}" stroke="${C.ink}" stroke-width="3.5"/><ellipse cx="-14" cy="${hy - 48}" rx="5" ry="24" transform="rotate(-8 -14 ${hy - 48})" fill="${C.rab2}"/>`;
      s += `<ellipse cx="14" cy="${hy - 50}" rx="11" ry="34" transform="rotate(8 14 ${hy - 50})" fill="${C.rab}" stroke="${C.ink}" stroke-width="3.5"/><ellipse cx="14" cy="${hy - 48}" rx="5" ry="24" transform="rotate(8 14 ${hy - 48})" fill="${C.rab2}"/>`;
    }
    s += `<ellipse cx="0" cy="${hy}" rx="36" ry="32" fill="${C.rab}" stroke="${C.ink}" stroke-width="3.5"/>`;
    s += eyes(mood, 14, hy - 4, 4.5) + blush(22, hy + 9) + `<ellipse cx="0" cy="${hy + 6}" rx="5" ry="3.5" fill="#F07C91"/>` + mouth(mood, hy + 14, 6);
    if (mood === "sad") s += tear(-20, hy + 2);
    if (o.arms === "up") s += `<ellipse cx="-30" cy="-58" rx="8" ry="18" transform="rotate(30 -30 -58)" fill="${C.rab}" stroke="${C.ink}" stroke-width="3"/><ellipse cx="30" cy="-58" rx="8" ry="18" transform="rotate(-30 30 -58)" fill="${C.rab}" stroke="${C.ink}" stroke-width="3"/>`;
    return CH(s, mood);
  }

  function fox(mood = "smile", o = {}) {
    let s = `<ellipse cx="0" cy="2" rx="44" ry="8" fill="#000" opacity=".12"/>`;
    s += anim("wag", `<path d="M24,-30 q60,-10 52,-62 q-26,10 -40,34 z" fill="${C.fox}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/><path d="M76,-92 q-14,4 -20,18 q14,0 20,-18z" fill="${C.fox2}"/>`);
    s += `<rect x="-26" y="-34" width="16" height="34" rx="8" fill="${C.fox}" stroke="${C.ink}" stroke-width="3.5"/><rect x="10" y="-34" width="16" height="34" rx="8" fill="${C.fox}" stroke="${C.ink}" stroke-width="3.5"/>`;
    s += `<ellipse cx="0" cy="-52" rx="32" ry="34" fill="${C.fox}" stroke="${C.ink}" stroke-width="3.5"/><ellipse cx="0" cy="-46" rx="18" ry="22" fill="${C.fox2}"/>`;
    const hy = -110;
    s += `<path d="M-38,${hy - 6} l4,-46 l26,26 z" fill="${C.fox}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/><path d="M38,${hy - 6} l-4,-46 l-26,26 z" fill="${C.fox}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>`;
    s += `<path d="M-30,${hy - 14} l2,-26 l14,14z M30,${hy - 14} l-2,-26 l-14,14z" fill="${C.ink}" opacity=".75"/>`;
    s += `<ellipse cx="0" cy="${hy}" rx="44" ry="36" fill="${C.fox}" stroke="${C.ink}" stroke-width="3.5"/>`;
    s += `<path d="M-40,${hy + 6} q20,30 40,30 q20,0 40,-30 q-20,8 -40,-4 q-20,12 -40,4z" fill="${C.fox2}"/>`;
    s += eyes(mood, 17, hy - 6, 5) + blush(28, hy + 8) + `<ellipse cx="0" cy="${hy + 12}" rx="6" ry="4.5" fill="${C.ink}"/>` + mouth(mood, hy + 20, 7);
    if (o.arms === "up") s += `<ellipse cx="-34" cy="-66" rx="8" ry="20" transform="rotate(35 -34 -66)" fill="${C.fox}" stroke="${C.ink}" stroke-width="3"/><ellipse cx="34" cy="-66" rx="8" ry="20" transform="rotate(-35 34 -66)" fill="${C.fox}" stroke="${C.ink}" stroke-width="3"/>`;
    return CH(s, mood);
  }

  // ---------- props & scenery ----------
  const cloud0 = (x, y, k = 1) => g(`<g fill="#fff" opacity=".95"><ellipse cx="0" cy="0" rx="44" ry="22"/><ellipse cx="-30" cy="6" rx="28" ry="17"/><ellipse cx="32" cy="6" rx="30" ry="18"/><ellipse cx="6" cy="-14" rx="26" ry="20"/></g>`, x, y, k);
  const cloud = (...a) => anim("drift", cloud0(...a));
  const sun = (x, y) => `<g transform="translate(${x},${y})">${anim("spin", Array.from({ length: 10 }, (_, i) => `<rect x="-4" y="-64" width="8" height="16" rx="4" fill="#FFC93C" transform="rotate(${i * 36})"/>`).join(""), 0)}<circle r="38" fill="#FFD95A" stroke="#F2B21B" stroke-width="4"/><circle cx="-12" cy="-4" r="4" fill="${C.ink}"/><circle cx="12" cy="-4" r="4" fill="${C.ink}"/><path d="M-10,10 q10,9 20,0" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="-22" cy="8" rx="6" ry="4" fill="#FF9AA8"/><ellipse cx="22" cy="8" rx="6" ry="4" fill="#FF9AA8"/></g>`;
  const tree0 = (x, y, k = 1) => g(`<rect x="-14" y="-70" width="28" height="74" rx="10" fill="${C.trunk}" stroke="${C.ink}" stroke-width="4"/><circle cx="0" cy="-120" r="60" fill="${C.tree}" stroke="${C.ink}" stroke-width="4"/><circle cx="-36" cy="-90" r="34" fill="${C.tree}" stroke="${C.ink}" stroke-width="4"/><circle cx="38" cy="-92" r="34" fill="${C.tree}" stroke="${C.ink}" stroke-width="4"/><circle cx="0" cy="-104" r="46" fill="${C.tree}"/><circle cx="-20" cy="-134" r="10" fill="#fff" opacity=".35"/><circle cx="24" cy="-100" r="6" fill="#E8505B"/><circle cx="-30" cy="-96" r="6" fill="#E8505B"/><circle cx="6" cy="-150" r="6" fill="#E8505B"/>`, x, y, k);
  const tree = (...a) => anim("sway", tree0(...a));
  const bush = (x, y, k = 1) => g(`<g fill="${C.grass2}" stroke="${C.ink}" stroke-width="3.5"><circle cx="-24" cy="-14" r="20"/><circle cx="24" cy="-14" r="20"/><circle cx="0" cy="-24" r="24"/></g><rect x="-40" y="-14" width="80" height="16" fill="${C.grass2}"/>`, x, y, k);
  const flower0 = (x, y, c = "#FF8FB1") => `<g transform="translate(${x},${y})"><path d="M0,0 v-18" stroke="#4E9A3E" stroke-width="3"/>${[0, 72, 144, 216, 288].map(a => `<circle cx="0" cy="-26" r="6" fill="${c}" transform="rotate(${a} 0 -20)"/>`).join("")}<circle cx="0" cy="-20" r="5" fill="#FFD95A"/></g>`;
  const flower = (...a) => anim("sway", flower0(...a));
  const heart0 = (x, y, k = 1, c = "#FF6B8B") => g(`<path d="M0,10 C-22,-4 -16,-24 0,-12 C16,-24 22,-4 0,10z" fill="${c}" stroke="${C.ink}" stroke-width="2.5"/>`, x, y, k);
  const heart = (...a) => anim("float", heart0(...a));
  const spark0 = (x, y, k = 1) => g(`<path d="M0,-16 L4,-4 L16,0 L4,4 L0,16 L-4,4 L-16,0 L-4,-4z" fill="#FFE066" stroke="#F2B21B" stroke-width="2"/>`, x, y, k);
  const spark = (...a) => anim("twinkle", spark0(...a));
  const log = (x, y, w = 120, r = 0) => `<g transform="translate(${x},${y}) rotate(${r})"><rect x="${-w / 2}" y="-14" width="${w}" height="28" rx="14" fill="${C.wood}" stroke="${C.ink}" stroke-width="3.5"/><ellipse cx="${w / 2 - 6}" cy="0" rx="10" ry="13" fill="#E7B98A" stroke="${C.ink}" stroke-width="3"/><circle cx="${w / 2 - 6}" cy="0" r="4" fill="none" stroke="${C.wood2}" stroke-width="2"/><path d="M${-w / 2 + 16},-4 h${w * 0.35} M${-w / 2 + 30},6 h${w * 0.3}" stroke="${C.wood2}" stroke-width="2.5" stroke-linecap="round"/></g>`;
  const vine0 = (x, y, k = 1) => g(`<path d="M0,0 c20,-30 -20,-50 0,-80" stroke="#3F8F3A" stroke-width="5" fill="none" stroke-linecap="round"/>${[[-8, -20], [10, -40], [-8, -62]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="10" ry="6" fill="#6CC060" stroke="#3F8F3A" stroke-width="2" transform="rotate(${a > 0 ? 30 : -30} ${a} ${b})"/>`).join("")}`, x, y, k);
  const vine = (...a) => anim("sway", vine0(...a));
  const basket = (x, y, k = 1) => g(`<circle cx="-22" cy="-44" r="14" fill="#E8505B" stroke="${C.ink}" stroke-width="3"/><circle cx="4" cy="-50" r="14" fill="#F7B733" stroke="${C.ink}" stroke-width="3"/><circle cx="28" cy="-42" r="13" fill="#E8505B" stroke="${C.ink}" stroke-width="3"/><path d="M-8,-56 l6,-10" stroke="#4E9A3E" stroke-width="3"/><path d="M-46,-34 h92 l-12,38 h-68z" fill="#E0A458" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-40,-20 h80 M-36,-6 h72" stroke="#B9783A" stroke-width="3"/><path d="M-34,-34 q34,-60 68,0" fill="none" stroke="${C.ink}" stroke-width="4"/>`, x, y, k);
  const bubble0 = (x, y, txt, w = 70) => `<g transform="translate(${x},${y})"><rect x="${-w / 2}" y="-34" width="${w}" height="56" rx="24" fill="#fff" stroke="${C.ink}" stroke-width="3.5"/><path d="M-8,20 l-8,18 l20,-18" fill="#fff" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/><rect x="-14" y="16" width="26" height="8" fill="#fff"/><text x="0" y="8" text-anchor="middle" font-size="34" font-weight="800" fill="${C.ink}" font-family="Arial Rounded MT Bold,Arial,sans-serif">${txt}</text></g>`;
  const bubble = (...a) => anim("pop", bubble0(...a));
  const thinkCloud = (x, y, inner) => `<g transform="translate(${x},${y})"><circle cx="-34" cy="54" r="7" fill="#fff" stroke="${C.ink}" stroke-width="3"/><circle cx="-22" cy="36" r="10" fill="#fff" stroke="${C.ink}" stroke-width="3"/><ellipse cx="20" cy="-6" rx="78" ry="40" fill="#fff" stroke="${C.ink}" stroke-width="3.5"/>${inner}</g>`;

  function base(kind) {
    let s = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky1}"/><stop offset="1" stop-color="${C.sky2}"/></linearGradient></defs>`;
    s += `<rect width="800" height="450" fill="url(#sky)"/>`;
    s += cloud(130, 70, 0.9) + cloud(560, 56, 0.75);
    s += `<path d="M0,300 q200,-40 400,-10 t400,-20 v180 h-800z" fill="${C.grass}"/>`;
    if (kind === "river" || kind === "riverFast") {
      s += `<path d="M330,282 q60,-6 120,0 l90,170 h-300z" fill="${C.water}" stroke="#3B8DC4" stroke-width="4"/>`;
      const lines = kind === "riverFast" ? 9 : 5;
      for (let i = 0; i < lines; i++) {
        const yy = 300 + i * 17, xx = 350 + i * 6 + (i % 2) * 30;
        s += anim(kind === "riverFast" ? "flow fast" : "flow", `<path d="M${xx},${yy} q12,-8 24,0 t24,0" stroke="${C.water2}" stroke-width="4" fill="none" stroke-linecap="round"/>`, i * 0.3);
        if (kind === "riverFast") s += anim("flow fast", `<path d="M${xx + 60},${yy + 6} h34" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".9"/>`, i * 0.2);
      }
    }
    return s;
  }
  function bridge(state) {
    // spans the river between x≈300 and x≈560 at y≈340
    let s = `<rect x="276" y="318" width="18" height="60" rx="6" fill="${C.wood2}" stroke="${C.ink}" stroke-width="3"/><rect x="566" y="318" width="18" height="60" rx="6" fill="${C.wood2}" stroke="${C.ink}" stroke-width="3"/>`;
    if (state === "broken") {
      s += `<path d="M284,334 h90 l14,10 l-12,8 h-92z" fill="${C.wood}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>`;
      s += `<path d="M576,334 h-82 l-16,12 l14,6 h84z" fill="${C.wood}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>`;
      s += `<path d="M300,342 h60 M500,342 h60" stroke="${C.wood2}" stroke-width="3"/>`;
      s += `<g transform="translate(430,392) rotate(18)"><rect x="-30" y="-8" width="60" height="16" rx="5" fill="${C.wood}" stroke="${C.ink}" stroke-width="3"/></g>`;
    } else {
      s += `<rect x="280" y="330" width="300" height="24" rx="8" fill="${C.wood}" stroke="${C.ink}" stroke-width="3.5"/>`;
      for (let i = 0; i < 9; i++) s += `<path d="M${300 + i * 32},332 v20" stroke="${C.wood2}" stroke-width="3"/>`;
      if (state === "fixed") s += `<path d="M330,330 q5,12 -2,24 M430,330 q5,12 -2,24 M530,330 q5,12 -2,24" stroke="#3F8F3A" stroke-width="5" fill="none"/>`;
    }
    return s;
  }
  const label = (txt, x = 400, y = 432) => "";

  // ---------- more characters for stories 1 & 3 ----------
  function girl(mood = "smile", o = {}) {
    const hair = o.hair || "#5A3A22", dress = o.dress || "#FF8FB1", skin = "#FFE0C7";
    let s = `<ellipse cx="0" cy="2" rx="40" ry="7" fill="#000" opacity=".12"/>`;
    if (o.sit) {
      s += `<rect x="-30" y="-30" width="60" height="22" rx="10" fill="${skin}" stroke="${C.ink}" stroke-width="3.5"/>`;
    } else {
      s += `<rect x="-20" y="-40" width="13" height="40" rx="6" fill="${skin}" stroke="${C.ink}" stroke-width="3.5"/><rect x="7" y="-40" width="13" height="40" rx="6" fill="${skin}" stroke="${C.ink}" stroke-width="3.5"/>`;
      s += `<ellipse cx="-14" cy="-2" rx="12" ry="6" fill="#7A4B2A" stroke="${C.ink}" stroke-width="3"/><ellipse cx="14" cy="-2" rx="12" ry="6" fill="#7A4B2A" stroke="${C.ink}" stroke-width="3"/>`;
    }
    s += `<path d="M-14,-104 h28 l26,74 q-40,12 -80,0z" fill="${dress}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>`;
    s += `<circle cx="-6" cy="-62" r="3" fill="#fff" opacity=".8"/><circle cx="8" cy="-48" r="3" fill="#fff" opacity=".8"/><circle cx="-12" cy="-40" r="3" fill="#fff" opacity=".8"/>`;
    const arm = (x, r) => `<rect x="${x}" y="-100" width="12" height="48" rx="6" transform="rotate(${r} ${x + 6} -100)" fill="${skin}" stroke="${C.ink}" stroke-width="3.5"/>`;
    if (o.arms === "up") s += arm(-26, 150) + arm(14, -150);
    else if (o.arms === "out") s += arm(-26, 60) + arm(14, -60);
    else if (o.arms === "front") s += arm(-26, -30) + arm(14, 30);
    else s += arm(-26, 18) + arm(14, -18);
    const hy = -140;
    s += `<circle cx="0" cy="${hy}" r="40" fill="${hair}" stroke="${C.ink}" stroke-width="3.5"/>`;
    if (o.pig) s += `<circle cx="-44" cy="${hy + 4}" r="15" fill="${hair}" stroke="${C.ink}" stroke-width="3.5"/><circle cx="44" cy="${hy + 4}" r="15" fill="${hair}" stroke="${C.ink}" stroke-width="3.5"/><circle cx="-32" cy="${hy - 2}" r="5" fill="#FF6B8B"/><circle cx="32" cy="${hy - 2}" r="5" fill="#FF6B8B"/>`;
    else s += `<path d="M-40,${hy} q-6,50 10,56 h60 q16,-6 10,-56z" fill="${hair}" stroke="${C.ink}" stroke-width="3.5"/>`;
    s += `<ellipse cx="0" cy="${hy + 6}" rx="32" ry="31" fill="${skin}" stroke="${C.ink}" stroke-width="3.5"/>`;
    s += `<path d="M-33,${hy - 2} q10,-32 33,-30 q24,-2 33,30 q-20,-14 -33,-12 q-14,-2 -33,12z" fill="${hair}"/>`;
    if (o.bow) s += `<path d="M10,${hy - 36} l-16,-10 v20z M10,${hy - 36} l16,-10 v20z" fill="${o.bow}" stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="10" cy="${hy - 36}" r="4" fill="${o.bow}" stroke="${C.ink}" stroke-width="2"/>`;
    s += eyes(mood, 12, hy + 4, 4.5) + blush(20, hy + 16) + mouth(mood, hy + 20, 6);
    if (mood === "sad") s += tear(-18, hy + 8);
    return CH(s, mood);
  }
  function elder(kind = "man", mood = "smile", o = {}) {
    const skin = "#FFE0C7";
    let s = `<ellipse cx="0" cy="2" rx="44" ry="7" fill="#000" opacity=".12"/>`;
    if (!o.sit) s += `<rect x="-22" y="-44" width="16" height="44" rx="7" fill="#7D6B5D" stroke="${C.ink}" stroke-width="3.5"/><rect x="6" y="-44" width="16" height="44" rx="7" fill="#7D6B5D" stroke="${C.ink}" stroke-width="3.5"/>`;
    const coat = kind === "man" ? "#8BA7C7" : "#C79BD8";
    s += `<path d="M-32,-112 h64 l8,74 h-80z" fill="${coat}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>`;
    if (kind === "man") s += `<path d="M44,0 v-84 q0,-12 -12,-12" stroke="#8B5A2B" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    s += `<rect x="-44" y="-108" width="14" height="50" rx="7" transform="rotate(12 -37 -108)" fill="${coat}" stroke="${C.ink}" stroke-width="3.5"/><rect x="28" y="-108" width="14" height="44" rx="7" transform="rotate(-20 35 -108)" fill="${coat}" stroke="${C.ink}" stroke-width="3.5"/>`;
    if (o.sit) s += [-1, 1].map(d => `<rect x="${d * 27 - 8}" y="-40" width="16" height="38" rx="7" fill="#7D6B5D" stroke="${C.ink}" stroke-width="3.5"/><ellipse cx="${d * 30}" cy="-3" rx="14" ry="7" fill="#5A4A3E" stroke="${C.ink}" stroke-width="3"/>`).join("") + `<rect x="-38" y="-50" width="76" height="24" rx="12" fill="#7D6B5D" stroke="${C.ink}" stroke-width="3.5"/>`;
    const hy = -146;
    if (kind === "grandma") s += `<circle cx="0" cy="${hy - 38}" r="16" fill="#E6E6E6" stroke="${C.ink}" stroke-width="3.5"/>`;
    s += `<ellipse cx="0" cy="${hy}" rx="34" ry="34" fill="${skin}" stroke="${C.ink}" stroke-width="3.5"/>`;
    s += kind === "grandma"
      ? `<path d="M-35,${hy} q0,-40 35,-38 q35,-2 35,38 q-14,-22 -35,-20 q-21,-2 -35,20z" fill="#E6E6E6" stroke="${C.ink}" stroke-width="3"/>`
      : `<path d="M-34,${hy - 8} q-8,-16 4,-22 M34,${hy - 8} q8,-16 -4,-22" stroke="#DADADA" stroke-width="10" stroke-linecap="round" fill="none"/>`;
    if (kind === "man") s += `<path d="M-26,${hy + 10} q26,50 52,0 q-26,12 -52,0z" fill="#F2F2F2" stroke="${C.ink}" stroke-width="3"/>`;
    s += `<circle cx="-12" cy="${hy - 2}" r="10" fill="none" stroke="${C.ink}" stroke-width="2.5"/><circle cx="12" cy="${hy - 2}" r="10" fill="none" stroke="${C.ink}" stroke-width="2.5"/><path d="M-2,${hy - 2} h4" stroke="${C.ink}" stroke-width="2.5"/>`;
    s += eyes(mood, 12, hy - 2, 3.5) + blush(22, hy + 10);
    if (kind !== "man") s += mouth(mood, hy + 16, 6);
    else s += mouth(mood === "happy" ? "happy" : mood, hy + 14, 5);
    return CH(s, mood);
  }
  function turtle(mood = "smile", o = {}) {
    let s = `<ellipse cx="0" cy="2" rx="70" ry="8" fill="#000" opacity=".12"/>`;
    s += `<ellipse cx="-40" cy="-10" rx="14" ry="12" fill="#9BD37A" stroke="${C.ink}" stroke-width="3.5"/><ellipse cx="34" cy="-10" rx="14" ry="12" fill="#9BD37A" stroke="${C.ink}" stroke-width="3.5"/>`;
    s += `<path d="M-64,-16 q4,-70 64,-72 q60,2 64,72z" fill="#5FA35A" stroke="${C.ink}" stroke-width="3.5"/>`;
    s += `<path d="M-30,-20 l10,-30 h40 l10,30 M-20,-50 l20,-22 l20,22" stroke="#3E7D3A" stroke-width="3" fill="none"/>`;
    s += `<rect x="-68" y="-22" width="136" height="12" rx="6" fill="#C9E6A8" stroke="${C.ink}" stroke-width="3"/>`;
    const hx = 76, hy = -46;
    s += `<rect x="48" y="-40" width="26" height="22" rx="10" fill="#9BD37A" stroke="${C.ink}" stroke-width="3.5"/>`;
    s += `<ellipse cx="${hx}" cy="${hy}" rx="28" ry="25" fill="#9BD37A" stroke="${C.ink}" stroke-width="3.5"/>`;
    s += `<circle cx="${hx - 10}" cy="${hy - 4}" r="9" fill="none" stroke="${C.ink}" stroke-width="2.5"/><circle cx="${hx + 10}" cy="${hy - 4}" r="9" fill="none" stroke="${C.ink}" stroke-width="2.5"/>`;
    s += g(eyes(mood, 10, -4, 3.5) + blush(17, 8) + mouth(mood, 12, 6), hx, hy);
    if (o.photo) s += `<g transform="translate(${hx + 28},${hy + 20}) rotate(-8)"><rect x="-22" y="-30" width="44" height="38" rx="3" fill="#fff" stroke="${C.ink}" stroke-width="3"/><rect x="-16" y="-24" width="32" height="24" fill="#BFE6FF"/><ellipse cx="0" cy="-6" rx="10" ry="6" fill="#5FA35A"/><circle cx="10" cy="-10" r="5" fill="#9BD37A"/></g>`;
    return CH(s, mood);
  }
  const bird0 = (x, y, k = 1, o = {}) => g(`<ellipse cx="0" cy="0" rx="34" ry="24" fill="#D9A06A" stroke="${C.ink}" stroke-width="3.5"/>${o.broken ? `<path d="M6,-2 l34,22 l-18,4z" fill="#B97A45" stroke="${C.ink}" stroke-width="3" transform="translate(8,26) rotate(40)"/>` : `<path d="M-4,-4 q22,-22 40,-4 q-18,12 -40,4z" fill="#B97A45" stroke="${C.ink}" stroke-width="3"/>`}<circle cx="-22" cy="-20" r="18" fill="#D9A06A" stroke="${C.ink}" stroke-width="3.5"/><path d="M-38,-22 l-14,5 l14,5z" fill="#F7B733" stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="-26" cy="-24" r="3.5" fill="${C.ink}"/><ellipse cx="-16" cy="-14" rx="4" ry="2.5" fill="#FF9AA8"/><path d="M28,-6 l22,-10 l-4,14z" fill="#B97A45" stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round"/>`, x, y, k);
  const bird = (...a) => anim("hop", bird0(...a));
  const notes0 = (x, y) => `<g font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#7B5BD6"><text x="${x}" y="${y}">♪</text><text x="${x + 36}" y="${y - 26}">♫</text><text x="${x + 76}" y="${y - 6}">♪</text></g>`;
  const notes = (...a) => anim("float", notes0(...a));
  const house = (x, y, k = 1) => g(`<rect x="-70" y="-90" width="140" height="90" rx="6" fill="#FFE9C7" stroke="${C.ink}" stroke-width="4"/><path d="M-86,-86 l86,-62 l86,62z" fill="#E8735A" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/><rect x="-16" y="-48" width="32" height="48" rx="4" fill="#B97A45" stroke="${C.ink}" stroke-width="3.5"/><rect x="-56" y="-70" width="30" height="26" rx="3" fill="#BFE6FF" stroke="${C.ink}" stroke-width="3"/><rect x="26" y="-70" width="30" height="26" rx="3" fill="#BFE6FF" stroke="${C.ink}" stroke-width="3"/>`, x, y, k);
  const school = (x, y, k = 1) => g(`<rect x="-150" y="-140" width="300" height="140" rx="6" fill="#FFF3D6" stroke="${C.ink}" stroke-width="4"/><path d="M-40,-140 v-30 h80 v30" fill="#F5C26B" stroke="${C.ink}" stroke-width="4"/><circle cx="0" cy="-156" r="10" fill="#fff" stroke="${C.ink}" stroke-width="3"/>${[-110, -60, 40, 90].map(a => `<rect x="${a}" y="-112" width="34" height="30" rx="3" fill="#BFE6FF" stroke="${C.ink}" stroke-width="3"/>`).join("")}<rect x="-20" y="-56" width="40" height="56" rx="4" fill="#4BA3E3" stroke="${C.ink}" stroke-width="3.5"/>`, x, y, k);
  const desk = (x, y) => `<g transform="translate(${x},${y})"><rect x="-150" y="-20" width="300" height="24" rx="6" fill="${C.wood}" stroke="${C.ink}" stroke-width="4"/><rect x="-130" y="4" width="20" height="90" fill="${C.wood2}" stroke="${C.ink}" stroke-width="3.5"/><rect x="110" y="4" width="20" height="90" fill="${C.wood2}" stroke="${C.ink}" stroke-width="3.5"/></g>`;
  const sandwich = (x, y, k = 1, half = false) => g(`<path d="M-30,10 L0,-26 L30,10z" fill="#F3D28E" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-24,4 h48" stroke="#7CC06A" stroke-width="5"/><path d="M-20,-1 h40" stroke="#E8505B" stroke-width="4"/>${half ? "" : `<path d="M30,10 L60,-26 L90,10z" fill="#F3D28E" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`}`, x, y, k);
  const box = (x, y, k = 1, open = false) => g(open
    ? `<rect x="-70" y="-50" width="140" height="64" rx="8" fill="${C.wood}" stroke="${C.ink}" stroke-width="4"/><path d="M-70,-50 l-10,-56 h140 l10,56" fill="#D9A06A" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/><rect x="-60" y="-60" width="120" height="14" fill="#7A4B2A"/>`
    : `<rect x="-70" y="-60" width="140" height="74" rx="8" fill="${C.wood}" stroke="${C.ink}" stroke-width="4"/><path d="M-70,-60 l12,-30 h116 l12,30" fill="#D9A06A" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/><rect x="-12" y="-44" width="24" height="26" rx="5" fill="#FFD95A" stroke="${C.ink}" stroke-width="3"/><circle cx="0" cy="-34" r="4" fill="${C.ink}"/>`, x, y, k);
  const key0 = (x, y, k = 1, r = 0) => `<g transform="translate(${x},${y}) rotate(${r}) scale(${k})"><circle cx="0" cy="0" r="22" fill="#FFD95A" stroke="#C9921B" stroke-width="5"/><circle cx="0" cy="0" r="9" fill="#FFF6D0" stroke="#C9921B" stroke-width="4"/><rect x="18" y="-6" width="70" height="12" rx="5" fill="#FFD95A" stroke="#C9921B" stroke-width="4"/><rect x="66" y="4" width="10" height="18" rx="3" fill="#FFD95A" stroke="#C9921B" stroke-width="3.5"/><rect x="80" y="4" width="8" height="12" rx="3" fill="#FFD95A" stroke="#C9921B" stroke-width="3.5"/></g>`;
  const key = (...a) => anim("wiggle", key0(...a));
  const bell0 = (x, y, k = 1) => g(`<path d="M-26,10 q0,-46 26,-46 q26,0 26,46z" fill="#DDE3EA" stroke="${C.ink}" stroke-width="3.5"/><rect x="-32" y="8" width="64" height="10" rx="5" fill="#C3CCD6" stroke="${C.ink}" stroke-width="3"/><circle cx="0" cy="24" r="7" fill="#C3CCD6" stroke="${C.ink}" stroke-width="3"/><circle cx="0" cy="-40" r="6" fill="none" stroke="${C.ink}" stroke-width="3"/><path d="M-12,-20 q-4,12 0,22" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`, x, y, k);
  const bell = (...a) => anim("swing", bell0(...a));
  const notebook = (x, y, k = 1) => g(`<rect x="-30" y="-40" width="60" height="78" rx="6" fill="#7CC8F5" stroke="${C.ink}" stroke-width="3.5"/><rect x="-30" y="-40" width="12" height="78" fill="#4BA3E3" stroke="${C.ink}" stroke-width="3"/><rect x="-8" y="-24" width="30" height="16" rx="3" fill="#fff"/>`, x, y, k);
  const photo = (x, y, k = 1, r = 0) => `<g transform="translate(${x},${y}) rotate(${r}) scale(${k})"><rect x="-34" y="-28" width="68" height="56" rx="4" fill="#fff" stroke="${C.ink}" stroke-width="3"/><rect x="-26" y="-20" width="52" height="34" fill="#BFE6FF"/><path d="M-26,14 l18,-16 l14,10 l12,-8 l8,14z" fill="#7CC06A"/><circle cx="14" cy="-10" r="5" fill="#FFD95A"/></g>`;
  const rock = (x, y, k = 1) => g(`<path d="M-80,0 q-6,-50 40,-60 q50,-14 90,20 q20,26 10,40z" fill="#B7BCC4" stroke="${C.ink}" stroke-width="4"/><path d="M-40,-40 q20,-10 40,-4" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/>`, x, y, k);
  const leaves0 = (x, y) => `<g transform="translate(${x},${y})">${[[-40, 0, -20, "#F2A541"], [-10, -6, 30, "#E8735A"], [22, 2, -40, "#F7C948"], [46, -4, 20, "#9ED46B"], [6, 8, 70, "#F2A541"]].map(([a, b, r, c]) => `<ellipse cx="${a}" cy="${b}" rx="22" ry="11" fill="${c}" stroke="${C.ink}" stroke-width="2.5" transform="rotate(${r} ${a} ${b})"/>`).join("")}</g>`;
  const leaves = (...a) => anim("twinkle", leaves0(...a));
  const gift = (x, y, k = 1) => g(`<rect x="-30" y="-50" width="60" height="50" rx="5" fill="#7CC8F5" stroke="${C.ink}" stroke-width="3.5"/><rect x="-36" y="-62" width="72" height="16" rx="4" fill="#4BA3E3" stroke="${C.ink}" stroke-width="3.5"/><rect x="-6" y="-62" width="12" height="62" fill="#FF6B8B"/><path d="M0,-62 q-24,-24 -26,-4z M0,-62 q24,-24 26,-4z" fill="#FF6B8B" stroke="${C.ink}" stroke-width="3"/>`, x, y, k);
  const rainbow = () => `<path d="M120,300 a280,240 0 0 1 560,0" fill="none" stroke="#FF8A8A" stroke-width="16"/><path d="M136,300 a264,226 0 0 1 528,0" fill="none" stroke="#FFC46B" stroke-width="16"/><path d="M152,300 a248,212 0 0 1 496,0" fill="none" stroke="#FFF07A" stroke-width="16"/><path d="M168,300 a232,198 0 0 1 464,0" fill="none" stroke="#8FD88F" stroke-width="16"/><path d="M184,300 a216,184 0 0 1 432,0" fill="none" stroke="#7CC8F5" stroke-width="16"/>`;
  const room = () => `<rect width="800" height="450" fill="#FFF1DC"/><rect y="330" width="800" height="120" fill="#E7C49A"/><path d="M0,330 h800" stroke="${C.ink}" stroke-width="3"/><g transform="translate(600,70)"><rect x="-80" y="0" width="160" height="120" rx="8" fill="#BFE6FF" stroke="${C.ink}" stroke-width="4"/><path d="M0,0 v120 M-80,60 h160" stroke="${C.ink}" stroke-width="3"/>${cloud(-20, 40, 0.4)}</g>`;
  const LILY = { hair: "#6B4226", dress: "#FF8FB1", bow: "#FF6B8B" }, ANNA = { hair: "#F2B33D", dress: "#7CC8F5", pig: true };

  // ---------- extra props for the sentence-by-sentence storyboard (story 2 theater) ----------
  const txt = (x, y, s, size = 30, fill = "#7A869A") => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="800" fill="${fill}" font-family="Arial Rounded MT Bold,Arial,sans-serif">${s}</text>`;
  const zoom = (inner, cx, cy, k) => `<rect width="800" height="450" fill="${C.grass}"/>` + g(inner, 400 - cx * k, 225 - cy * k, k);
  const hammer = (x, y, k = 1) => g(anim("hammer", `<rect x="-5" y="-70" width="10" height="70" rx="4" fill="#B9783A" stroke="${C.ink}" stroke-width="3"/><rect x="-26" y="-92" width="52" height="28" rx="6" fill="#9AA3AF" stroke="${C.ink}" stroke-width="3.5"/>`, 0), x, y, k);
  const warn = (x, y, k = 1) => g(anim("pop", `<path d="M0,-70 L62,40 H-62Z" fill="#FFD43B" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/><rect x="-6" y="-34" width="12" height="42" rx="6" fill="${C.ink}"/><circle cx="0" cy="24" r="7" fill="${C.ink}"/>`, 0), x, y, k);
  const bulb = (x, y, k = 1) => g(anim("twinkle", `<circle cx="0" cy="0" r="30" fill="#FFE066" stroke="#F2B21B" stroke-width="5"/><rect x="-13" y="26" width="26" height="18" rx="5" fill="#9AA3AF" stroke="${C.ink}" stroke-width="3"/><path d="M-8,-4 q8,-14 16,0" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>${[0, 45, 90, 135, 180].map(a => `<rect x="-3" y="-56" width="6" height="14" rx="3" fill="#FFC93C" transform="rotate(${a - 90})"/>`).join("")}`, 0), x, y, k);
  const xmark = (x, y, k = 1) => g(anim("pop", `<path d="M-28,-28 L28,28 M28,-28 L-28,28" stroke="#E5484D" stroke-width="14" stroke-linecap="round"/>`, 0), x, y, k);
  const ribbon = (s, w = 300) => `<g transform="translate(24,20)"><rect width="${w}" height="52" rx="16" fill="#FFF7E6" stroke="${C.ink}" stroke-width="3.5"/>${txt(w / 2, 36, s, 26, C.ink)}</g>`;
  const leafBoat = (x, y) => `<g transform="translate(${x},${y})">${anim("rush", `<ellipse cx="0" cy="0" rx="26" ry="11" fill="#7CC06A" stroke="${C.ink}" stroke-width="3" transform="rotate(20)"/><path d="M-20,-7 L20,7" stroke="#3F8F3A" stroke-width="3"/>`, 0)}</g>`;
  const whoosh = (x, y) => `<g transform="translate(${x},${y})" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".95">${[0, 1, 2].map(i => anim("flow fast", `<path d="M${i * 22},${i * 30} q30,-14 60,0 t60,0"/>`, i * 0.25)).join("")}</g>`;
  const dust = (x, y) => `<g transform="translate(${x},${y})" fill="#E9DFCF" stroke="${C.ink}" stroke-width="2.5">${anim("twinkle", `<circle cx="0" cy="0" r="12"/><circle cx="20" cy="-8" r="9"/><circle cx="36" cy="2" r="7"/>`, 0)}</g>`;
  const lookLine = (x1, y1, x2, y2) => `<path d="M${x1},${y1} L${x2},${y2}" stroke="${C.ink}" stroke-width="3.5" stroke-dasharray="4 12" stroke-linecap="round" opacity=".6"/>`;
  const tied = (x, y, k = 1) => g(`<circle cx="0" cy="0" r="92" fill="#fff" stroke="${C.ink}" stroke-width="4"/>${log(0, -22, 140, 0)}${log(0, 20, 140, 0)}<path d="M-34,-44 q14,44 0,88 M-18,-44 q14,44 0,88 M26,-44 q14,44 0,88 M42,-44 q14,44 0,88" stroke="#3F8F3A" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="4" cy="-52" rx="13" ry="7" fill="#6CC060" stroke="#3F8F3A" stroke-width="2.5" transform="rotate(-25 4 -52)"/>`, x, y, k);

  const SCENES = {
    // ---------- Story 1: The Little Wooden Bird ----------
    "1-1": () => base("forest") + sun(700, 80) + house(170, 330, 1) + tree(660, 320, 0.85) + flower(300, 400) + g(elder("grandma", "smile"), 300, 420, 0.8) + g(girl("sad", LILY), 470, 420, 1) + thinkCloud(560, 150, `<text x="20" y="10" text-anchor="middle" font-size="28" font-weight="800" fill="#7A869A" font-family="Arial,sans-serif">play…?</text>`),
    "1-2": () => base("forest") + tree(560, 330, 1.05) + bush(160, 380, 0.9) + g(elder("man", "tired"), 560, 430, 0.9) + thinkCloud(660, 150, `<text x="20" y="12" text-anchor="middle" font-size="30" font-weight="800" fill="#7A869A" font-family="Arial,sans-serif">hungry…</text>`) + g(girl("smile", Object.assign({ arms: "out" }, LILY)), 320, 430, 1) + anim("float", sandwich(420, 300, 1.3, true), 0),
    "1-3": () => base("forest") + sun(90, 80) + tree(660, 320, 0.95) + g(elder("man", "happy"), 520, 430, 0.95) + g(girl("happy", Object.assign({ arms: "front" }, LILY)), 300, 430, 1) + bird(410, 270, 0.9) + spark(410, 200) + spark(460, 230, 0.6),
    "1-4": () => room() + desk(330, 320) + bird(330, 270, 1.2) + notes(380, 190) + g(girl("happy", Object.assign({ arms: "up" }, LILY)), 560, 430, 1) + heart(220, 200, 1),
    "1-5": () => room() + g(girl("worried", LILY), 200, 430, 0.95) + g(girl("worried", Object.assign({ arms: "out" }, ANNA)), 560, 430, 0.95) + bird(390, 410, 0.9, { broken: true }) + bubble(390, 170, "Oops!", 140),
    "1-6": () => room() + desk(400, 330) + bird(330, 296, 1, { broken: true }) + g(girl("sad", Object.assign({ arms: "front" }, LILY)), 520, 430, 1),
    "1-7": () => base("forest") + school(400, 300, 0.9) + g(girl("sad", Object.assign({ sit: true }, ANNA)), 560, 430, 0.85) + g(girl("smile", Object.assign({ arms: "out" }, LILY)), 300, 430, 0.95) + bubble(300, 120, "Let's play!", 200),
    "1-8": () => base("forest") + sun(700, 80) + tree(90, 320, 0.9) + tree(710, 330, 0.8) + flower(240, 410) + flower(570, 410, "#B48CF2") + g(girl("happy", Object.assign({ arms: "up" }, LILY)), 300, 430, 1) + g(girl("happy", Object.assign({ arms: "up" }, ANNA)), 500, 430, 1) + anim("hop", `<g transform="translate(400,380)"><circle r="26" fill="#FF8A8A" stroke="${C.ink}" stroke-width="3.5"/><path d="M-26,0 h52 M0,-26 q-14,26 0,52" stroke="#fff" stroke-width="5" fill="none"/></g>`, 0) + bubble(250, 140, "Ha ha!", 130) + bubble(560, 120, "Let's talk!", 190),
    "1-9": () => base("forest") + sun(700, 80) + g(girl("happy", Object.assign({ arms: "out" }, LILY)), 330, 430, 1) + g(girl("happy", Object.assign({ arms: "out" }, ANNA)), 470, 430, 1) + heart(400, 140, 2.2),
    "1-10": () => base("forest") + sun(700, 80) + rainbow() + g(girl("happy", Object.assign({ arms: "up" }, LILY)), 330, 430, 1) + g(girl("happy", Object.assign({ arms: "up" }, ANNA)), 470, 430, 1) + spark(220, 160) + spark(590, 160) + heart(400, 110, 1.4),
    // ---------- Story 3: The Little Rabbit and the Golden Key ----------
    "3-1": () => base("forest") + sun(700, 80) + tree(110, 330) + tree(620, 320, 0.9) + tree(380, 290, 0.6) + flower(260, 400) + flower(520, 410, "#B48CF2") + g(rabbit("happy"), 400, 420, 1.1),
    "3-2": () => base("forest") + tree(520, 330, 1.2) + leaves(560, 400) + spark(560, 380, 0.9) + g(rabbit("smile", { arms: "up" }), 300, 420, 1.05) + bubble(300, 170, "!", 64),
    "3-3": () => base("forest") + sun(700, 80) + leaves(400, 400) + key(330, 250, 1.8, -8) + spark(260, 170) + spark(560, 190, 1.2) + spark(470, 320, 0.7),
    "3-4": () => base("forest") + tree(110, 320) + g(rabbit("smile", { arms: "up" }), 280, 420, 1.05) + key(250, 230, 0.6, -20) + thinkCloud(520, 160, `<g transform="translate(20,20) scale(.5)">${box(0, 0, 1)}</g>`),
    "3-5": () => base("river") + rock(600, 420, 1.2) + box(600, 380, 0.9, true) + spark(600, 260) + spark(660, 300, 0.7) + g(rabbit("happy", { arms: "up" }), 200, 420, 1) + key(560, 330, 0.5, 0),
    "3-6": () => base("forest") + box(400, 400, 1.6, true) + photo(330, 300, 0.9, -12) + notebook(420, 290, 0.8) + bell(500, 290, 0.9) + spark(330, 200) + spark(520, 200, 0.8) + g(rabbit("happy"), 150, 430, 0.8),
    "3-7": () => base("river") + tree(110, 320, 0.85) + g(turtle("worried"), 560, 420, 1) + bubble(640, 250, "?", 64) + g(rabbit("smile"), 200, 420, 0.85),
    "3-8": () => base("river") + g(rabbit("smile", { arms: "up" }), 280, 420, 1) + box(280, 270, 0.55) + g(turtle("worried"), 520, 420, 1),
    "3-9": () => base("river") + sun(700, 80) + g(rabbit("happy"), 230, 420, 0.95) + box(380, 420, 0.7) + g(turtle("happy"), 520, 420, 1) + bubble(560, 220, "This is my box!", 270),
    "3-10": () => base("forest") + g(turtle("happy", { photo: true }), 380, 420, 1.15) + photo(620, 220, 1.1, 8) + photo(170, 220, 1, -10) + heart(400, 160, 1.2),
    "3-11": () => base("river") + sun(90, 80) + g(rabbit("happy", { arms: "up" }), 230, 420, 1) + bell(300, 260, 0.7) + box(470, 420, 0.7) + g(turtle("happy"), 560, 420, 1) + heart(400, 160, 1),
    "3-12": () => base("forest") + sun(700, 80) + tree(110, 320) + g(rabbit("happy", { arms: "up" }), 400, 420, 1.15) + key(250, 230, 0.7, -20) + bell(560, 240, 0.9) + spark(400, 100) + spark(300, 140, 0.7) + spark(500, 150, 0.7),
    "3-13": () => base("forest") + sun(700, 80) + rainbow() + g(rabbit("happy", { arms: "up" }), 330, 420, 1) + g(turtle("happy"), 470, 420, 0.9) + heart(400, 120, 1.6) + bell(250, 240, 0.6) + spark(600, 170),

    // ---------- Story 2: A Friend in Need ----------
    "2-cover": () => base("river") + bridge("fixed") + tree(100, 330, 0.9) + tree(720, 320, 0.8) + g(bear("happy", { arms: "hug" }), 400, 420, 0.95) + g(rabbit("happy", { arms: "up" }), 250, 420, 0.95) + g(fox("happy", { arms: "up" }), 560, 420, 0.95) + heart(400, 120, 1.6) + spark(300, 100) + spark(510, 110),
    "2-1": () => base("forest") + sun(700, 80) + tree(110, 330) + tree(630, 320, 0.9) + tree(330, 300, 0.7) + bush(520, 340) + flower(200, 380) + flower(560, 400, "#B48CF2") + g(bear("sad", { arms: "down" }), 400, 420, 1) + thinkCloud(570, 150, `<text x="20" y="10" text-anchor="middle" font-size="30" font-weight="800" fill="#7A869A" font-family="Arial,sans-serif">alone…</text>`),
    "2-2": () => base("river") + bridge("broken") + tree(90, 320) + tree(710, 330, 0.85) + bush(660, 400, 0.8) + g(rabbit("worried"), 230, 410, 1.05) + bubble(240, 210, "?", 64) + g(bear("smile"), 690, 430, 0.55),
    "2-3": () => base("river") + bridge("broken") + tree(720, 320, 0.85) + g(bear("talk", { arms: "wave" }), 150, 430, 0.85) + g(rabbit("sad"), 280, 420, 0.95) + bubble(215, 150, "What's wrong?", 270),
    "2-4": () => base("riverFast") + bridge("broken") + tree(90, 320, 0.85) + g(bear("worried"), 180, 430, 0.85) + bubble(180, 160, "!!", 70) + g(rabbit("worried"), 690, 420, 0.75) + spark(470, 270, 0.6),
    "2-5": () => base("river") + bridge("broken") + tree(720, 320, 0.85) + g(bear("tired", { arms: "up", sweat: true }) + log(0, -270, 170, -4) + log(0, -238, 150, 3), 170, 430, 0.85) + log(620, 410, 110, 8) + log(560, 430, 90, -6),
    "2-6": () => base("river") + bridge("broken") + log(430, 300, 120, 0) + vine(470, 330, 0.7) + tree(720, 320, 0.85) + g(bear("happy"), 150, 430, 0.8) + g(fox("happy", { arms: "up" }) + vine(-60, -40, 0.6), 640, 430, 0.95) + bubble(620, 170, "I can help!", 220),
    "2-7": () => base("river") + bridge("fixed") + tree(90, 320, 0.85) + tree(730, 320, 0.8) + g(rabbit("happy", { arms: "up" }), 440, 334, 0.75) + g(bear("happy", { arms: "wave" }), 170, 430, 0.8) + g(fox("happy"), 650, 430, 0.85) + heart(440, 160, 1.2) + heart(500, 130, 0.8) + spark(380, 140, 0.8),
    "2-8": () => base("forest") + sun(700, 80) + tree(90, 320) + tree(720, 320, 0.8) + flower(250, 410) + flower(560, 405, "#FFD95A") + g(rabbit("happy", { arms: "up" }), 250, 420, 0.95) + g(bear("happy", { arms: "hug" }), 400, 425, 0.95) + g(fox("happy", { arms: "up" }), 560, 420, 0.95) + spark(260, 150) + spark(540, 140) + spark(400, 70, 1.2),
    "2-9": () => base("forest") + tree(110, 320) + tree(680, 310, 0.95) + bush(520, 360) + `<g transform="translate(560,400)"><path d="M0,0 l10,-24 l10,24z" fill="#9AA3AF" stroke="${C.ink}" stroke-width="3"/></g>` + g(bear("hurt", { sit: true, hurt: true }), 360, 430, 0.95) + bubble(530, 180, "Ouch!", 140),
    "2-10": () => base("forest") + sun(90, 80) + tree(700, 320, 0.85) + g(bear("smile", { sit: true, hurt: true }), 230, 430, 0.85) + g(rabbit("happy"), 470, 420, 0.9) + g(fox("happy"), 600, 425, 0.9) + basket(410, 430, 0.95) + heart(330, 150, 1) + heart(380, 120, 0.7),
    "2-11": () => base("forest") + sun(700, 80) + `<path d="M120,300 a280,240 0 0 1 560,0" fill="none" stroke="#FF8A8A" stroke-width="16"/><path d="M136,300 a264,226 0 0 1 528,0" fill="none" stroke="#FFC46B" stroke-width="16"/><path d="M152,300 a248,212 0 0 1 496,0" fill="none" stroke="#FFF07A" stroke-width="16"/><path d="M168,300 a232,198 0 0 1 464,0" fill="none" stroke="#8FD88F" stroke-width="16"/><path d="M184,300 a216,184 0 0 1 432,0" fill="none" stroke="#7CC8F5" stroke-width="16"/>` + g(rabbit("happy", { arms: "up" }), 270, 425, 0.95) + g(bear("happy", { arms: "hug" }), 400, 430, 0.95) + g(fox("happy", { arms: "up" }), 530, 425, 0.95) + heart(400, 110, 1.5) + spark(220, 160) + spark(590, 160),
    // ---------- Story 2 storyboard: one frame for each sentence (used by the theater) ----------
    "2s-01": () => base("forest") + sun(700, 80) + tree(110, 330) + tree(640, 320, 0.9) + tree(330, 300, 0.7) + bush(540, 345) + flower(200, 385) + flower(560, 400, "#B48CF2") + flower(300, 410, "#FFD95A") + g(bear("happy", { arms: "wave" }), 400, 425, 1) + spark(250, 150) + spark(570, 180, 0.8),
    "2s-02": () => base("forest") + tree(700, 325, 0.9) + bush(110, 350) + g(bear("smile", { arms: "up" }), 290, 430, 1.08) + spark(170, 190, 0.9) + spark(410, 190, 0.9) + txt(290, 70, "big &amp; strong", 34, "#E07A1F") + thinkCloud(560, 170, txt(20, 6, "friends?", 30)),
    "2s-03": () => SCENES["2-1"](),
    "2s-04": () => base("river") + bridge("broken") + sun(110, 90) + tree(730, 320, 0.8) + g(bear("smile"), 140, 430, 0.85) + bubble(215, 170, "Oh!", 96) + g(rabbit("worried"), 660, 415, 0.85),
    "2s-05": () => base("river") + bridge("broken") + g(rabbit("sad"), 400, 448, 1.9) + sweat(545, 205) + sweat(250, 215) + txt(610, 150, "sniff…", 34),
    "2s-06": () => SCENES["2-3"](),
    "2s-07": () => base("river") + bridge("broken") + house(690, 318, 0.72) + heart(690, 180, 0.9) + g(rabbit("sad"), 170, 420, 1) + thinkCloud(270, 140, house(20, 26, 0.4)) + xmark(432, 312, 1.1),
    "2s-08": () => zoom(base("river") + bridge("broken"), 430, 330, 1.85) + `<path d="M378,118 l22,34 l-26,14 l28,38" stroke="${C.ink}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` + txt(430, 92, "Broken!", 50, "#C8414E") + spark(520, 150, 0.9),
    "2s-09": () => base("river") + bridge("broken") + tree(730, 320, 0.8) + g(rabbit("worried"), 80, 420, 0.7) + g(bear("worried"), 210, 430, 0.95) + lookLine(262, 262, 420, 330) + bubble(300, 150, "Hmm…", 140),
    "2s-10": () => zoom(base("riverFast"), 435, 330, 1.75) + whoosh(250, 200) + whoosh(420, 290) + leafBoat(380, 250) + txt(400, 90, "Whoosh!", 54, "#1C7ED6"),
    "2s-11": () => base("riverFast") + bridge("broken") + warn(430, 245, 1.15) + g(bear("worried"), 80, 430, 0.7) + g(rabbit("worried"), 205, 420, 0.95) + bubble(250, 205, "Oh no!", 150),
    "2s-12": () => base("river") + bridge("broken") + g(rabbit("smile"), 95, 420, 0.7) + g(bear("happy", { arms: "up" }), 235, 430, 0.95) + bulb(235, 150, 1.05) + bubble(560, 150, "I will help!", 230),
    "2s-13": () => base("river") + bridge("broken") + tree(95, 335, 1.05) + log(170, 404, 110, 6) + log(150, 384, 96, -5) + anim("carry", g(bear("smile", { arms: "up" }) + log(0, -270, 170, -4) + log(0, -238, 150, 3), 215, 430, 0.8), 0),
    "2s-14": () => base("river") + bridge("broken") + log(432, 338, 150, 0) + g(bear("smile", { arms: "wave" }), 205, 430, 0.85) + hammer(282, 292, 0.95) + txt(400, 268, "Bang!", 38, "#E07A1F") + spark(350, 300, 0.7) + log(640, 415, 110, 8),
    "2s-15": () => SCENES["2-5"](),
    "2s-16": () => base("river") + bridge("broken") + log(432, 338, 150, 0) + g(bear("tired", { sweat: true }), 160, 430, 0.85) + `<g class="inR">` + g(fox("happy", { arms: "up" }), 650, 430, 0.98) + bubble(640, 195, "Hi!", 96) + `</g>`,
    "2s-17": () => SCENES["2-6"](),
    "2s-18": () => base("river") + bridge("fixed") + g(bear("happy"), 130, 430, 0.75) + g(fox("happy", { arms: "up" }) + vine(-58, -40, 0.6), 665, 430, 0.9) + vine(520, 332, 0.8) + vine(345, 336, 0.75) + tied(400, 150, 1),
    "2s-19": () => base("river") + bridge("fixed") + sun(700, 80) + g(bear("happy", { arms: "up" }), 150, 430, 0.85) + g(fox("happy", { arms: "up" }), 665, 430, 0.9) + txt(430, 205, "Ta-da!", 54, "#E07A1F") + spark(330, 285) + spark(535, 285) + spark(430, 130, 1.3),
    "2s-20": () => base("river") + bridge("fixed") + house(705, 318, 0.72) + heart(705, 178, 0.9) + g(bear("happy", { arms: "wave" }), 105, 432, 0.68) + g(fox("happy"), 215, 434, 0.66) + `<g class="walkx">` + g(rabbit("smile"), 400, 334, 0.72) + `</g>`,
    "2s-21": () => base("river") + bridge("fixed") + house(705, 318, 0.72) + g(bear("happy"), 110, 432, 0.72) + g(fox("happy"), 235, 434, 0.72) + g(rabbit("happy", { arms: "up" }), 612, 425, 1.02) + bubble(560, 150, "Thank you!", 220) + heart(690, 150, 0.8),
    "2s-22": () => base("forest") + sun(700, 80) + g(bear("happy", { arms: "up" }), 400, 478, 1.4) + heart(215, 150, 1.4) + heart(590, 190, 1.1) + heart(640, 300, 0.8) + spark(160, 270, 0.9),
    "2s-23": () => SCENES["2-8"](),
    "2s-24": () => SCENES["2-9"]() + ribbon("A few days later…", 290),
    "2s-25": () => base("forest") + house(690, 322, 0.72) + tree(90, 320, 0.9) + `<path d="M395,395 Q520,340 640,322" stroke="${C.ink}" stroke-width="4" stroke-dasharray="5 13" fill="none" stroke-linecap="round" opacity=".65"/>` + xmark(520, 352, 0.8) + g(bear("sad", { sit: true, hurt: true }), 290, 432, 0.95) + basket(470, 436, 0.62),
    "2s-26": () => base("forest") + tree(95, 320, 0.9) + g(bear("smile", { sit: true, hurt: true }), 215, 432, 0.85) + `<g class="inR">` + dust(700, 425) + g(rabbit("happy", { arms: "up" }), 490, 422, 0.95) + g(fox("happy", { arms: "up" }), 625, 428, 0.92) + bubble(560, 150, "We can help!", 250) + `</g>`,
    "2s-27": () => SCENES["2-10"](),
    "2s-28": () => base("forest") + sun(700, 80) + g(rabbit("happy"), 190, 430, 0.92) + g(fox("happy"), 615, 432, 0.92) + g(bear("happy", { sit: true, hurt: true, arms: "up" }), 400, 445, 1.2) + heart(300, 120, 1.1) + heart(505, 110, 1.3) + heart(400, 70, 0.9),
    "2s-29": () => SCENES["2-11"](),
    // ---------- Story 1 storyboard: one frame for each sentence (used by the contest practice site) ----------
    "1s-01": () => base("forest") + sun(700, 80) + house(170, 330, 1) + house(690, 316, 0.6) + tree(560, 320, 0.8) + flower(260, 410) + flower(610, 410, "#B48CF2") + g(elder("grandma", "happy"), 330, 425, 0.9) + g(girl("smile", Object.assign({ arms: "out" }, LILY)), 470, 425, 1),
    "1s-02": () => base("forest") + house(150, 330, 1) + tree(690, 320, 0.8) + g(girl("smile", LILY), 330, 430, 1.05) + thinkCloud(520, 160, `<g transform="translate(6,30)">${g(girl("smile", ANNA), 0, 0, 0.32)}${g(girl("smile", { hair: "#5A3A22", dress: "#8FD88F" }), 38, 0, 0.32)}</g>`) + xmark(545, 152, 0.9),
    "1s-03": () => SCENES["1-1"](),
    "1s-04": () => base("forest") + sun(110, 90) + house(680, 326, 0.85) + tree(120, 330, 0.9) + `<path d="M180,440 Q420,372 640,338" stroke="#F1DDB0" stroke-width="34" fill="none" stroke-linecap="round" opacity=".9"/>` + `<g class="walkx">` + g(girl("smile", LILY), 330, 425, 1) + `</g>`,
    "1s-05": () => base("forest") + tree(560, 335, 1.15) + bush(700, 385, 0.8) + g(rock(0, 0, 0.62), 556, 420) + g(elder("man", "tired", { sit: true }), 560, 440, 0.95) + g(girl("smile", Object.assign({ arms: "front" }, LILY)), 200, 430, 1) + bubble(250, 200, "Oh!", 96) + lookLine(262, 292, 490, 300),
    "1s-06": () => base("forest") + tree(640, 340, 1.1) + g(elder("man", "tired"), 360, 468, 1.6) + sweat(450, 200) + thinkCloud(560, 150, txt(20, 8, "hungry…", 30)),
    "1s-07": () => base("forest") + tree(620, 335, 1.05) + g(rock(0, 0, 0.62), 536, 420) + g(elder("man", "tired", { sit: true }), 540, 440, 0.98) + g(girl("smile", LILY), 250, 430, 1) + bubble(480, 170, "Some food, please?", 360),
    "1s-08": () => base("forest") + tree(640, 335, 1.05) + g(elder("man", "smile"), 560, 432, 0.98) + g(girl("happy", Object.assign({ arms: "out" }, LILY)), 220, 430, 1) + anim("float", sandwich(300, 250, 1.5, true), 0) + anim("hop", sandwich(430, 250, 1.5, true), 0) + txt(395, 160, "half &amp; half", 34, "#E07A1F"),
    "1s-09": () => base("forest") + sun(700, 80) + tree(130, 330, 0.9) + g(elder("man", "happy"), 400, 462, 1.5) + heart(250, 190, 1.2) + heart(560, 170, 1.4) + spark(290, 110) + spark(520, 260, 0.9),
    "1s-10": () => SCENES["1-3"](),
    "1s-11": () => base("forest") + tree(680, 320, 0.95) + g(elder("man", "smile"), 540, 430, 0.98) + g(girl("smile", Object.assign({ arms: "front" }, LILY)), 250, 430, 1) + bird(250, 345, 0.6) + bubble(480, 170, "Take good care of it.", 380),
    "1s-12": () => base("forest") + bird(400, 300, 2.3) + heart(180, 200, 1.5) + heart(620, 210, 1.7) + heart(560, 100, 1) + spark(250, 110, 1.1) + spark(400, 120, 1.3) + spark(660, 330),
    "1s-13": () => room() + desk(400, 320) + bird(400, 270, 1.15) + g(girl("smile", Object.assign({ arms: "out" }, LILY)), 180, 430, 1) + spark(470, 200, 0.7),
    "1s-14": () => room() + g(sun(0, 0), 560, 118, 0.6) + g(girl("smile", Object.assign({ arms: "up" }, LILY)), 330, 430, 1.1) + notes(470, 260) + notes(120, 200) + bubble(330, 130, "?", 64),
    "1s-15": () => room() + desk(400, 380) + bird(400, 300, 2.1) + notes(480, 180) + notes(170, 170) + spark(300, 110) + spark(560, 270),
    "1s-16": () => room() + desk(620, 340) + bird(620, 292, 0.95) + g(girl("happy", Object.assign({ arms: "up" }, LILY)), 340, 465, 1.55) + heart(180, 170, 1.4) + heart(500, 130, 1.2) + spark(230, 300, 0.8),
    "1s-17": () => SCENES["1-4"](),
    "1s-18": () => room() + g(girl("happy", Object.assign({ arms: "front" }, LILY)), 390, 465, 1.5) + bird(390, 350, 0.95) + heart(230, 170, 1.6) + heart(560, 200, 1.4) + notes(480, 120),
    "1s-19": () => room() + `<rect x="60" y="130" width="130" height="204" rx="6" fill="#B97A45" stroke="${C.ink}" stroke-width="4"/><circle cx="170" cy="236" r="7" fill="#FFD95A" stroke="${C.ink}" stroke-width="3"/>` + `<g class="inR">` + g(girl("happy", Object.assign({ arms: "up" }, ANNA)), 560, 430, 1.05) + bubble(560, 150, "Hello!", 130) + `</g>` + g(girl("happy", Object.assign({ arms: "out" }, LILY)), 300, 430, 1.05),
    "1s-20": () => room() + desk(330, 330) + bird(330, 280, 1.1) + notes(200, 180) + g(girl("happy", Object.assign({ arms: "out" }, ANNA)), 590, 430, 1.05) + bubble(560, 150, "Can I play?", 210),
    "1s-21": () => room() + g(girl("happy", Object.assign({ arms: "out" }, LILY)), 250, 430, 1.05) + g(girl("happy", Object.assign({ arms: "out" }, ANNA)), 550, 430, 1.05) + bird(400, 300, 1.05) + heart(400, 170, 1.3) + bubble(230, 150, "Sure!", 120),
    "1s-22": () => room() + g(girl("worried", LILY), 200, 430, 0.95) + g(girl("happy", Object.assign({ arms: "up" }, ANNA)), 540, 430, 1.1) + `<g transform="rotate(26 470 190)">` + bird(470, 190, 0.95) + `</g>` + bubble(225, 170, "Careful!", 170),
    "1s-23": () => SCENES["1-5"]() + `<path d="M390,250 v90" stroke="${C.ink}" stroke-width="5" stroke-dasharray="4 14" stroke-linecap="round"/>` + spark(320, 380, 1) + spark(460, 370, 0.9),
    "1s-24": () => room() + bird(400, 330, 2.1, { broken: true }) + `<g opacity=".5">` + notes0(140, 170) + `</g>` + xmark(192, 150, 1.1),
    "1s-25": () => room() + g(girl("sad", Object.assign({ arms: "front" }, LILY)), 380, 470, 1.65) + bird(610, 410, 0.9, { broken: true }) + txt(170, 220, "sniff…", 34),
    "1s-26": () => room() + desk(360, 330) + bird(300, 292, 1.05, { broken: true }) + hammer(420, 312, 0.7) + g(girl("worried", Object.assign({ arms: "out" }, LILY)), 590, 430, 1.05) + bubble(560, 170, "Oh no…", 150),
    "1s-27": () => base("forest") + school(300, 296, 0.85) + g(girl("sad", Object.assign({ sit: true }, ANNA)), 520, 432, 1.05) + txt(640, 250, "alone…", 32),
    "1s-28": () => base("forest") + school(600, 296, 0.7) + g(girl("smile", Object.assign({ arms: "front" }, LILY)), 330, 465, 1.5) + heart(330, 160, 1.5) + heart(500, 230, 0.9),
    "1s-29": () => SCENES["1-7"](),
    "1s-30": () => SCENES["1-8"](),
    "1s-31": () => base("forest") + sun(700, 80) + flower(130, 410) + flower(680, 410, "#B48CF2") + g(girl("happy", Object.assign({ arms: "up" }, LILY)), 290, 455, 1.35) + g(girl("happy", Object.assign({ arms: "up" }, ANNA)), 520, 455, 1.35) + spark(160, 160) + spark(405, 110, 1.3) + spark(640, 200),
    "1s-32": () => base("forest") + g(girl("smile", Object.assign({ arms: "out" }, LILY)), 360, 468, 1.5) + bulb(540, 130, 1.4) + spark(200, 170, 0.8),
    "1s-33": () => base("forest") + sun(90, 80) + g(girl("happy", Object.assign({ arms: "out" }, LILY)), 190, 430, 1) + g(girl("happy", Object.assign({ arms: "out" }, ANNA)), 330, 430, 1) + heart(260, 170, 2) + txt(470, 330, "&gt;", 90, "#E07A1F") + gift(620, 420, 1.5) + spark(700, 280, 0.7),
    "1s-34": () => SCENES["1-10"](),
    // ---------- Story 3 storyboard: one frame for each sentence ----------
    "3s-01": () => SCENES["3-1"](),
    "3s-02": () => base("forest") + tree(90, 330) + tree(250, 306, 0.75) + tree(560, 306, 0.75) + tree(710, 330) + bush(180, 400, 0.8) + bush(630, 400, 0.8) + house(400, 312, 0.6) + g(rabbit("smile"), 470, 430, 0.95) + txt(400, 120, "shh… quiet", 32),
    "3s-03": () => base("forest") + sun(110, 90) + tree(660, 325, 0.9) + flower(560, 410) + flower(610, 420, "#B48CF2") + flower(660, 410, "#FFD95A") + `<g class="walkx">` + g(rabbit("happy", { arms: "up" }), 330, 425, 1.1) + bubble(400, 190, "What's this?", 230) + `</g>`,
    "3s-04": () => base("forest") + sun(700, 80) + tree(480, 335, 1.3) + flower(120, 410) + `<g class="walkx">` + g(rabbit("smile"), 240, 425, 1.1) + `</g>`,
    "3s-05": () => SCENES["3-2"](),
    "3s-06": () => SCENES["3-3"](),
    "3s-07": () => base("forest") + tree(660, 330, 1) + leaves(400, 425) + g(rabbit("happy", { arms: "up" }), 400, 440, 1.5) + key(360, 170, 1, -8) + spark(270, 130) + spark(530, 150, 1.1),
    "3s-08": () => base("forest") + tree(90, 325, 0.9) + g(rabbit("smile", { arms: "up" }), 260, 440, 1.4) + key(180, 195, 0.75, -10) + thinkCloud(530, 170, `<g transform="translate(-18,18) scale(.34)">${house(0, 0, 1)}</g><g transform="translate(54,14) scale(.38)">${box(0, 0, 1)}</g>`) + bubble(400, 90, "?", 64),
    "3s-09": () => base("forest") + tree(110, 325, 0.95) + bush(640, 390, 1) + rock(560, 420, 0.6) + g(rabbit("worried"), 350, 430, 1.25) + lookLine(290, 300, 160, 340) + lookLine(420, 300, 560, 350) + bubble(380, 130, "Nothing…", 180),
    "3s-10": () => base("river") + rock(610, 420, 0.95) + g(rabbit("happy", { arms: "up" }), 190, 430, 1.15) + bulb(190, 150, 1) + thinkCloud(430, 150, `<g transform="translate(20,26) scale(.55)">${box(0, 0, 1)}</g>`),
    "3s-11": () => base("forest") + rock(400, 430, 1.6) + box(400, 360, 1.5) + g(rabbit("worried"), 130, 430, 0.9) + xmark(560, 210, 0.9) + txt(560, 130, "locked", 38, "#C8414E"),
    "3s-12": () => base("river") + tree(90, 325, 0.85) + `<g class="walkx">` + g(rabbit("happy", { arms: "up" }), 200, 425, 1.15) + dust(90, 418) + `</g>` + key(560, 130, 0.7, -10) + txt(600, 210, "Run!", 44, "#E07A1F"),
    "3s-13": () => base("river") + rock(560, 430, 1.35) + box(560, 420, 0.85) + g(rabbit("happy", { arms: "up" }), 200, 430, 1.1) + bubble(260, 190, "There!", 130) + lookLine(262, 300, 480, 370),
    "3s-14": () => base("forest") + box(500, 430, 2.4) + key(200, 330, 1.6, 0) + spark(420, 250) + spark(610, 230, 0.8) + txt(250, 220, "click…", 40, "#7A869A"),
    "3s-15": () => base("forest") + box(400, 420, 1.9, true) + spark(250, 170, 1.4) + spark(400, 120, 1.8) + spark(560, 180, 1.3) + txt(400, 210, "Wow!", 60, "#E07A1F") + g(rabbit("happy", { arms: "up" }), 120, 430, 0.95),
    "3s-16": () => SCENES["3-6"](),
    "3s-17": () => base("forest") + box(560, 425, 1, true) + g(rabbit("smile", { arms: "up" }), 280, 440, 1.4) + bubble(330, 130, "Whose box?", 210) + heart(140, 210, 0.9),
    "3s-18": () => base("river") + tree(720, 320, 0.8) + g(rabbit("smile"), 120, 425, 0.8) + box(220, 425, 0.55) + `<g class="inR">` + g(turtle("worried"), 540, 425, 1.2) + `</g>`,
    "3s-19": () => base("river") + rock(700, 420, 0.7) + g(turtle("worried"), 400, 440, 1.7) + sweat(590, 250) + bubble(560, 170, "Where is it?", 220),
    "3s-20": () => SCENES["3-8"](),
    "3s-21": () => SCENES["3-9"]() + spark(400, 300, 0.9),
    "3s-22": () => base("forest") + box(190, 420, 1.1) + g(turtle("smile"), 450, 430, 1.2) + thinkCloud(600, 170, `<g transform="translate(6,30) scale(.55)">${turtle("happy")}</g>`) + heart(700, 110, 0.9),
    "3s-23": () => SCENES["3-10"](),
    "3s-24": () => base("river") + g(rabbit("happy", { arms: "up" }), 210, 430, 1.1) + anim("carry", box(330, 330, 0.75), 0) + g(turtle("happy"), 540, 425, 1.1) + bubble(250, 170, "Here you are!", 240),
    "3s-25": () => base("forest") + sun(700, 80) + g(turtle("happy"), 370, 440, 1.8) + heart(200, 180, 1.5) + heart(420, 130, 1.2) + heart(640, 200, 1) + spark(290, 110),
    "3s-26": () => SCENES["3-11"]() + bubble(570, 210, "Thank you!", 210),
    "3s-27": () => base("forest") + sun(110, 90) + g(rabbit("happy", { arms: "up" }), 400, 455, 1.75) + bell(560, 230, 1) + spark(230, 210, 1.2) + spark(300, 100) + spark(520, 90, 1.1) + spark(640, 330),
    "3s-28": () => base("forest") + sun(700, 80) + g(rabbit("happy", { arms: "up" }), 270, 430, 1.15) + g(turtle("happy"), 500, 430, 1.05) + key(110, 200, 0.8, -15) + bell(660, 220, 0.8) + heart(390, 150, 1.6) + spark(250, 110),
    "3s-29": () => SCENES["3-13"](),
    // ---------- covers for the other two stories ----------
    "1-cover": () => base("forest") + sun(700, 80) + tree(120, 330) + tree(680, 320, 0.8) + flower(260, 410) + flower(540, 410, "#B48CF2") +
      g(`<ellipse cx="0" cy="0" rx="62" ry="44" fill="#D9A06A" stroke="${C.ink}" stroke-width="4"/><path d="M-10,-6 q40,-40 70,-6 q-30,20 -70,6z" fill="#B97A45" stroke="${C.ink}" stroke-width="4"/><circle cx="-38" cy="-40" r="34" fill="#D9A06A" stroke="${C.ink}" stroke-width="4"/><path d="M-70,-44 l-24,8 l24,8z" fill="#F7B733" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="-46" cy="-48" r="6" fill="${C.ink}"/><circle cx="-44" cy="-50" r="2.2" fill="#fff"/><ellipse cx="-30" cy="-30" rx="7" ry="4.5" fill="#FF9AA8"/><path d="M50,-10 l38,-20 l-6,26z" fill="#B97A45" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-6,44 v22 M14,44 v22" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>`, 400, 300, 1.2) +
      `<g font-family="Arial,sans-serif" font-size="40" fill="#7B5BD6">${["♪", "♫", "♪"].map((n, i) => `<text x="${250 + i * 50}" y="${150 - i * 25}">${n}</text>`).join("")}</g>` + heart(560, 170, 1.2),
    "3-cover": () => base("river") + tree(110, 320) + tree(720, 320, 0.8) + g(rabbit("happy", { arms: "up" }), 250, 420, 1.05) +
      `<g transform="translate(520,360)"><rect x="-80" y="-60" width="160" height="80" rx="10" fill="${C.wood}" stroke="${C.ink}" stroke-width="4"/><path d="M-80,-60 l20,-50 h120 l20,50" fill="#D9A06A" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/><rect x="-14" y="-40" width="28" height="30" rx="6" fill="#FFD95A" stroke="${C.ink}" stroke-width="3"/><circle cx="0" cy="-28" r="5" fill="${C.ink}"/></g>` +
      g(`<circle cx="0" cy="0" r="22" fill="#FFD95A" stroke="#C9921B" stroke-width="5"/><circle cx="0" cy="0" r="9" fill="#BFE6FF" stroke="#C9921B" stroke-width="4"/><rect x="18" y="-6" width="70" height="12" rx="5" fill="#FFD95A" stroke="#C9921B" stroke-width="4"/><rect x="66" y="4" width="10" height="18" rx="3" fill="#FFD95A" stroke="#C9921B" stroke-width="3.5"/><rect x="80" y="4" width="8" height="12" rx="3" fill="#FFD95A" stroke="#C9921B" stroke-width="3.5"/>`, 330, 170, 1.3) + spark(470, 140) + spark(300, 110, 0.7),
  };

  (function addCss() {
    if (typeof document === "undefined" || document.getElementById("artAnim")) return;
    const st = document.createElement("style"); st.id = "artAnim";
    st.textContent = `
.an{transform-box:fill-box;transform-origin:50% 100%;animation-timing-function:ease-in-out;animation-iteration-count:infinite}
.ch{animation-name:bob;animation-duration:2.4s}
.ch.m-happy{animation-name:hop;animation-duration:1.3s}
.ch.m-sad,.ch.m-hurt{animation-name:sadsway;animation-duration:3.6s}
.ch.m-worried{animation-name:shiver;animation-duration:1.4s}
.ch.m-tired{animation-name:breathe;animation-duration:2.8s}
.ch.m-talk{animation-name:nod;animation-duration:1s}
.blink{transform-origin:50% 50%;animation-name:blink;animation-duration:4.2s}
.wave{transform-origin:50% 100%;animation-name:wave;animation-duration:.9s;animation-direction:alternate}
.wag{transform-origin:0% 100%;animation-name:wag;animation-duration:1.1s;animation-direction:alternate}
.drift{animation-name:drift;animation-duration:16s;animation-direction:alternate}
.spin{transform-origin:50% 50%;animation-name:spin;animation-duration:20s;animation-timing-function:linear}
.sway{animation-name:sway;animation-duration:4s;animation-direction:alternate}
.float{transform-origin:50% 50%;animation-name:float;animation-duration:2.6s}
.twinkle{transform-origin:50% 50%;animation-name:twinkle;animation-duration:1.6s}
.twinkle2{transform-origin:50% 50%;animation-name:twinkle2;animation-duration:2s}
.drip{transform-origin:50% 0%;animation-name:drip;animation-duration:1.8s}
.hop{animation-name:hop;animation-duration:1s}
.wiggle{transform-origin:50% 50%;animation-name:wiggle;animation-duration:1.4s}
.swing{transform-origin:50% 0%;animation-name:swing;animation-duration:1.2s;animation-direction:alternate}
.pop{transform-origin:50% 100%;animation-name:pop;animation-duration:2s}
.flow{animation-name:flow;animation-duration:2.2s;animation-timing-function:linear}
.flow.fast{animation-duration:.9s}
@keyframes bob{50%{transform:translateY(-6px)}}
@keyframes hop{0%,100%{transform:translateY(0) scale(1,1)}15%{transform:translateY(0) scale(1.04,.96)}45%{transform:translateY(-16px) scale(.98,1.03)}75%{transform:translateY(0) scale(1.03,.97)}}
@keyframes sadsway{0%,100%{transform:rotate(-1.5deg)}50%{transform:rotate(1.5deg) translateY(2px)}}
@keyframes shiver{0%,100%{transform:translateX(0)}20%{transform:translateX(-2px)}40%{transform:translateX(2px)}60%{transform:translateX(-2px)}80%{transform:translateX(1px)}}
@keyframes breathe{50%{transform:scale(1.02,.97)}}
@keyframes nod{50%{transform:rotate(2deg) translateY(-3px)}}
@keyframes blink{0%,90%,100%{transform:scaleY(1)}94%{transform:scaleY(.08)}}
@keyframes wave{from{transform:rotate(-14deg)}to{transform:rotate(14deg)}}
@keyframes wag{from{transform:rotate(-8deg)}to{transform:rotate(12deg)}}
@keyframes drift{from{transform:translateX(-30px)}to{transform:translateX(40px)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes sway{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}
@keyframes float{0%{transform:translateY(6px) scale(.9);opacity:.3}50%{transform:translateY(-8px) scale(1.08);opacity:1}100%{transform:translateY(6px) scale(.9);opacity:.3}}
@keyframes twinkle{0%,100%{transform:scale(.5) rotate(0);opacity:.4}50%{transform:scale(1.2) rotate(45deg);opacity:1}}
@keyframes twinkle2{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px) rotate(2deg)}}
@keyframes drip{0%{transform:translateY(0);opacity:1}80%{transform:translateY(16px);opacity:0}100%{opacity:0}}
@keyframes wiggle{0%,100%{transform:rotate(0) scale(1)}25%{transform:rotate(-8deg) scale(1.05)}75%{transform:rotate(8deg) scale(1.05)}}
@keyframes swing{from{transform:rotate(-14deg)}to{transform:rotate(14deg)}}
@keyframes pop{0%,100%{transform:scale(1)}50%{transform:scale(1.06) translateY(-4px)}}
@keyframes flow{from{transform:translateX(-14px);opacity:.2}50%{opacity:1}to{transform:translateX(18px);opacity:.2}}
.hammer{transform-origin:50% 100%;animation-name:hammer;animation-duration:.45s;animation-direction:alternate}
.rush{animation-name:rush;animation-duration:1.3s;animation-timing-function:linear}
.carry{transform-origin:50% 100%;animation-name:carry;animation-duration:2.6s;animation-direction:alternate}
.walkx{animation:walkx 6.5s linear infinite}
.inR{animation:inR 1.3s cubic-bezier(.2,.8,.3,1) both}
@keyframes hammer{from{transform:rotate(-28deg)}to{transform:rotate(26deg)}}
@keyframes rush{from{transform:translate(-90px,-50px)}to{transform:translate(110px,70px)}}
@keyframes carry{from{transform:translateX(0) rotate(-1deg)}to{transform:translateX(46px) rotate(1deg)}}
@keyframes walkx{0%{transform:translateX(-95px)}80%,100%{transform:translateX(150px)}}
@keyframes inR{from{transform:translateX(260px)}to{transform:none}}
.coach .cbeak-l{transform:translateY(calc(var(--m,0) * 1.5px))}
.coach .cmouth{transform-box:fill-box;transform-origin:50% 0;transform:scaleY(calc(.2 + var(--m,0) * .22))}
.coach .cear{opacity:0;transition:opacity .2s}
.coach.listen .cear{opacity:1;animation:earpulse .9s ease-in-out infinite}
.coach .cbody{transform-box:fill-box;transform-origin:50% 100%;animation:bob 2.6s ease-in-out infinite}
.coach.cheer .cbody{animation:hop 1s ease-in-out infinite}
.coach .cwing{transform-box:fill-box;transition:transform .25s}
.coach.cheer .cwing.l{transform-origin:100% 0;transform:rotate(55deg)}
.coach.cheer .cwing.r{transform-origin:0 0;transform:rotate(-55deg)}
.coach.listen .cwing.r{transform-origin:0 0;transform:rotate(-70deg) translateY(-8px)}
@keyframes earpulse{50%{opacity:.35}}
.pbtn .an{animation-play-state:paused}
@media (prefers-reduced-motion:reduce){.an,.walkx,.inR,.coach .cbody{animation:none!important}}`;
    document.head.appendChild(st);
  })();
  window.SCENE_GROUP = {
    "1-1": "a", "1-2": "b", "1-3": "b", "1-4": "c", "1-5": "d", "1-6": "d", "1-7": "e", "1-8": "f", "1-9": "f", "1-10": "f",
    "2-1": "a", "2-2": "b", "2-3": "b", "2-4": "b", "2-5": "c", "2-6": "d", "2-7": "e", "2-8": "f", "2-11": "f", "2-9": "g", "2-10": "h",
    "3-1": "a", "3-2": "b", "3-3": "b", "3-4": "b", "3-5": "c", "3-6": "c", "3-7": "d", "3-8": "d", "3-9": "d", "3-10": "e", "3-11": "f", "3-12": "f", "3-13": "f",
  };
  // ---------- virtual reading coach (original owl character with a headset; beak follows the narration) ----------
  window.drawCoach = function () {
    const P = "#8B6FE8", P2 = "#6F52D6", B = "#F1EAFF";
    return `<svg class="coach" viewBox="0 0 200 210" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<ellipse cx="100" cy="200" rx="62" ry="8" fill="#000" opacity=".13"/>
<g class="cbody">
<path class="cwing l" d="M38,112 q-26,34 -6,70 q26,-18 26,-52z" fill="${P2}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>
<path class="cwing r" d="M162,112 q26,34 6,70 q-26,-18 -26,-52z" fill="${P2}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>
<path d="M44,58 l-8,-34 l34,18z M156,58 l8,-34 l-34,18z" fill="${P}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>
<ellipse cx="100" cy="118" rx="66" ry="78" fill="${P}" stroke="${C.ink}" stroke-width="4"/>
<ellipse cx="100" cy="146" rx="40" ry="44" fill="${B}"/>
<path d="M82,150 q6,8 12,0 M106,150 q6,8 12,0 M94,168 q6,8 12,0" stroke="${P}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
<circle cx="72" cy="92" r="28" fill="#fff" stroke="${C.ink}" stroke-width="4"/><circle cx="128" cy="92" r="28" fill="#fff" stroke="${C.ink}" stroke-width="4"/>
<g class="an blink" style="animation-delay:-1.3s"><circle cx="76" cy="94" r="12" fill="${C.ink}"/><circle cx="124" cy="94" r="12" fill="${C.ink}"/><circle cx="80" cy="89" r="4.5" fill="#fff"/><circle cx="128" cy="89" r="4.5" fill="#fff"/></g>
<ellipse cx="52" cy="122" rx="10" ry="6" fill="#FF9AA8" opacity=".8"/><ellipse cx="148" cy="122" rx="10" ry="6" fill="#FF9AA8" opacity=".8"/>
<ellipse class="cmouth" cx="100" cy="124" rx="9" ry="7" fill="#7A2E3B"/>
<path class="cbeak-l" d="M88,122 h24 l-12,13z" fill="#F29D1D" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M86,112 h28 l-14,15z" fill="#FFC93C" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M36,84 a64,64 0 0 1 128,0" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/>
<rect x="24" y="78" width="18" height="34" rx="8" fill="#FF8A3D" stroke="${C.ink}" stroke-width="4"/><rect x="158" y="78" width="18" height="34" rx="8" fill="#FF8A3D" stroke="${C.ink}" stroke-width="4"/>
<path d="M33,110 q4,34 44,30" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><circle cx="80" cy="139" r="7" fill="#FF8A3D" stroke="${C.ink}" stroke-width="3.5"/>
<g class="cear" fill="none" stroke="#FF8A3D" stroke-width="5" stroke-linecap="round"><path d="M184,80 q10,15 0,30"/><path d="M193,70 q18,25 0,50"/></g>
</g></svg>`;
  };
  window.drawScene = function (id) {
    const f = SCENES[id];
    return `<svg viewBox="0 0 800 450" xmlns="http://www.w3.org/2000/svg" role="img" preserveAspectRatio="xMidYMid meet">${f ? f() : base("forest")}</svg>`;
  };
})();
