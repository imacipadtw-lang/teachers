/* 小組三個角色的 3D 小人（上課簡報第 6 頁的角色卡；115.12.21 管理者：「新名稱分別畫上可愛的 3D 360 度旋轉的人物動畫」）
   🍳 主廚：高帽子、粉紅領巾、平底鍋上跳著一個 samosa
   🔍 數數偵探：獵鹿帽、披風、放大鏡，頭上繞著 1 2 3
   🎤 菜單主播：兩個包包頭、手拿麥克風和菜單，聲波一圈一圈出去
   全部用 three.js 的基本形狀（球、圓柱、膠囊、圓環）組起來，沒有用別人的圖或模型。
   會自己慢慢轉一圈又一圈；按一下轉一圈；可以拖著轉。只在第 6 頁、角色卡出現時才畫，別的頁不耗電。
   系統設成「減少動態效果」時不自己轉（按、拖照樣可以）。WebGL 不能用時，按鈕裡留著原本的圖示。 */
import * as THREE from './vendor/three.module.min.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = (window.__roles3d = { ok: 0, frames: 0, fail: 0 });
const TAU = Math.PI * 2;

const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.62, metalness: 0 }, o));
const sph = (r, m, w = 32, h = 24) => new THREE.Mesh(new THREE.SphereGeometry(r, w, h), typeof m === 'string' ? mat(m) : m);
function put(parent, mesh, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) {
  mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); parent.add(mesh); return mesh;
}
/* 拿東西：把物件掛在手上，但方向和身體一樣（不跟著手臂歪） */
function holder(arm) {
  const g = new THREE.Group(); g.position.set(0, -0.7, 0);
  arm.updateMatrix(); g.quaternion.copy(arm.quaternion).invert(); arm.add(g); return g;
}

/* 共同的小孩：大頭、圓身體、短手短腳（頭的半徑 1） */
function kid(o) {
  const g = new THREE.Group();
  const head = new THREE.Group(); head.position.y = 0.15; g.add(head);
  const skin = mat(o.skin, { roughness: 0.55 });
  put(head, sph(1, skin, 48, 32), 0, 0, 0, 1, 0.94, 0.96);
  [-1, 1].forEach(s => put(head, sph(0.2, skin), s * 0.97, -0.06, 0, 0.55, 1, 0.8));
  const hair = mat(o.hair, { roughness: 0.82 });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1.05, 48, 32, 0, TAU, 0, Math.PI * 0.52), hair);
  cap.rotation.x = -0.34; head.add(cap);
  [-0.44, 0, 0.44].forEach(x => put(head, sph(0.33, hair), x, 0.6, 0.6, 1, 0.55, 0.62));
  const eye = mat('#2a1d3a', { roughness: 0.25 });
  const shine = mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.7 });
  [-1, 1].forEach(s => {
    put(head, sph(0.15, eye), s * 0.36, 0.02, 0.85, 1, 1.18, 0.55);
    put(head, sph(0.05, shine), s * 0.36 + 0.05, 0.1, 0.93);
  });
  const blush = mat('#ff8fb1', { transparent: true, opacity: 0.8, roughness: 0.9 });
  [-1, 1].forEach(s => { const b = put(head, sph(0.16, blush), s * 0.6, -0.24, 0.7, 1, 0.6, 0.32); b.rotation.y = s * 0.6; });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 10, 24, Math.PI), mat('#9c2f4a'));
  smile.rotation.z = Math.PI; smile.position.set(0, -0.25, 0.92); head.add(smile);

  const body = put(g, sph(0.78, o.outfit, 40, 28), 0, -1.36, 0, 1, 1.05, 0.9);
  const sleeve = mat(o.sleeve || o.outfit);
  const arm = s => {
    const a = new THREE.Group(); a.position.set(s * 0.7, -1.02, 0); g.add(a);
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.4, 8, 16), sleeve); up.position.y = -0.28; a.add(up);
    put(a, sph(0.19, skin), 0, -0.62, 0);
    a.rotation.z = s * 0.5; return a;
  };
  const armL = arm(-1), armR = arm(1);
  const shoe = mat(o.shoe || '#3b2f52', { roughness: 0.5 });
  [-1, 1].forEach(s => put(g, sph(0.28, shoe), s * 0.32, -2.2, 0.12, 1, 0.62, 1.25));
  return { g, head, body, armL, armR };
}

/* 🍳 主廚 */
function chef() {
  const k = kid({ skin: '#f5cba7', hair: '#4a2c1d', outfit: '#ffffff', sleeve: '#f6f3ff' });
  const W = mat('#ffffff', { roughness: 0.78 });
  put(k.head, new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.86, 0.44, 40), W), 0, 0.8, -0.05);
  const top = new THREE.Group(); top.position.set(0, 1.36, -0.08); k.head.add(top);
  put(top, sph(0.62, W), 0, 0.02, 0, 1, 0.85, 1);
  [[0.5, 0.05, 0.18], [-0.5, 0.05, 0.18], [0, 0.1, 0.48], [0, 0.12, -0.45], [0.32, 0.32, -0.18], [-0.32, 0.32, -0.18]]
    .forEach(p => put(top, sph(0.42, W), ...p));
  const P = mat('#D81B7A', { roughness: 0.5 });
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.12, 12, 32), P);
  scarf.rotation.x = Math.PI / 2; scarf.position.set(0, -0.72, 0); k.g.add(scarf);
  const knot = put(k.g, new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.36, 3), P), 0, -0.96, 0.6); knot.rotation.x = Math.PI;
  [-0.2, 0.2].forEach(x => [-1.2, -1.5].forEach(y => put(k.g, sph(0.06, P), x, y, 0.66)));
  /* 右手拿平底鍋，鍋上一個會跳的 samosa */
  k.armR.rotation.set(-1.1, 0, 0.35);
  const pan = holder(k.armR);
  const iron = mat('#3a3550', { roughness: 0.4, metalness: 0.35 });
  put(pan, new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.5), mat('#8a5a35')), 0, 0, 0.18);
  const disc = put(pan, new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.4, 0.1, 32), iron), 0, 0.02, 0.72);
  const samosa = put(pan, new THREE.Mesh(new THREE.TetrahedronGeometry(0.24), mat('#e8a33c', { roughness: 0.7 })), 0, 0.25, 0.72, 1, 0.75, 1);
  /* 左手輕輕揮 */
  return {
    k, tick(t) {
      const hop = RM ? 0 : Math.abs(Math.sin(t * 3.2));
      samosa.position.y = 0.25 + hop * 0.42; samosa.rotation.y = t * 4; samosa.rotation.x = hop * 1.4;
      disc.rotation.x = RM ? 0 : Math.sin(t * 3.2) * 0.08;
      k.armL.rotation.z = -(0.5 + (RM ? 0 : 0.3 * Math.sin(t * 2.6)));
    }
  };
}

/* 🔍 數數偵探 */
function numSprite(n, color) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.font = '900 100px "Fredoka", "Nunito", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineJoin = 'round'; x.lineWidth = 18; x.strokeStyle = '#ffffff'; x.strokeText(n, 64, 70);
  x.fillStyle = color; x.fillText(n, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(0.62, 0.62, 0.62);
  return s;
}
function detective() {
  const k = kid({ skin: '#eab48c', hair: '#6b4630', outfit: '#0B8F7F', sleeve: '#0a7a6c', shoe: '#5b3a22' });
  const H = mat('#9a6a3e', { roughness: 0.85 }), H2 = mat('#6d4426', { roughness: 0.8 });
  const hat = new THREE.Mesh(new THREE.SphereGeometry(1.1, 48, 32, 0, TAU, 0, Math.PI * 0.5), H);
  hat.position.y = 0.2; hat.rotation.x = -0.12; k.head.add(hat);
  const bf = put(k.head, sph(0.6, H2), 0, 0.36, 0.86, 1, 0.12, 0.62); bf.rotation.x = 0.35;
  const bb = put(k.head, sph(0.6, H2), 0, 0.3, -0.92, 1, 0.12, 0.62); bb.rotation.x = -0.35;
  put(k.head, sph(0.13, H2), 0, 1.3, -0.1);
  [-1, 1].forEach(s => put(k.head, sph(0.3, H), s * 1.02, 0.16, 0, 0.35, 0.7, 0.62));
  const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 1.02, 0.78, 40, 1, true), mat('#0d6f63', { side: THREE.DoubleSide, roughness: 0.7 }));
  cape.position.y = -0.98; k.g.add(cape);
  const bow = mat('#f2b632', { roughness: 0.45 });
  [-1, 1].forEach(s => { const w = put(k.g, new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 12), bow), s * 0.13, -0.74, 0.55); w.rotation.z = s * Math.PI / 2; });
  put(k.g, sph(0.07, bow), 0, -0.74, 0.58);
  /* 右手舉放大鏡 */
  k.armR.rotation.set(-1.9, 0, 0.25);
  const mg = holder(k.armR);
  const ring = put(mg, new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 14, 40), mat('#f2b632', { metalness: 0.45, roughness: 0.32 })), 0.22, 0.62, 0.18);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.38, 40),
    new THREE.MeshStandardMaterial({ color: '#c9efff', transparent: true, opacity: 0.38, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.copy(ring.position); mg.add(glass);
  put(mg, new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.5, 16), H2), 0.2, 0.17, 0.18);
  /* 頭上繞著 1 2 3 */
  const orbit = new THREE.Group(); orbit.position.y = 1.55; k.g.add(orbit);
  const nums = ['1', '2', '3'].map((n, i) => { const s = numSprite(n, ['#0B8F7F', '#E06400', '#D81B7A'][i]); orbit.add(s); return s; });
  return {
    k, tick(t) {
      const a = RM ? 0.6 : t * 1.4;
      nums.forEach((s, i) => { const b = a + i * TAU / 3; s.position.set(Math.cos(b) * 1.45, Math.sin(t * 2 + i) * (RM ? 0 : 0.12), Math.sin(b) * 1.45); });
      mg.rotation.z = RM ? 0 : Math.sin(t * 2.2) * 0.12;
    }
  };
}

/* 🎤 菜單主播 */
function star() {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.09 : 0.21, a = Math.PI / 2 + i * Math.PI / 5; i ? sh.lineTo(r * Math.cos(a), r * Math.sin(a)) : sh.moveTo(r * Math.cos(a), r * Math.sin(a)); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  g.center(); return g;
}
function announcer() {
  const k = kid({ skin: '#f7d4b5', hair: '#5a3424', outfit: '#E06400', sleeve: '#c95600' });
  const hair = mat('#5a3424', { roughness: 0.82 });
  [-1, 1].forEach(s => put(k.head, sph(0.34, hair), s * 0.7, 0.8, -0.12));
  const yel = mat('#ffd23f', { roughness: 0.4, emissive: '#5a3a00', emissiveIntensity: 0.15 });
  [-1, 1].forEach(s => put(k.head, sph(0.1, yel), s * 0.52, 0.98, 0.1));
  const badge = new THREE.Mesh(star(), yel); badge.position.set(0, -1.18, 0.7); k.g.add(badge);
  /* 右手麥克風在嘴邊 */
  k.armR.rotation.set(-1.7, 0, 0.55);
  const mic = holder(k.armR);
  const d = new THREE.Vector3(-0.6, 0.75, 0.3).normalize();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.5, 16), mat('#2d2840', { roughness: 0.4, metalness: 0.2 }));
  stick.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); stick.position.copy(d.clone().multiplyScalar(0.22)); mic.add(stick);
  const head = sph(0.17, mat('#c9c7d6', { roughness: 0.3, metalness: 0.6 }));
  head.position.copy(d.clone().multiplyScalar(0.52)); mic.add(head);
  /* 聲波 */
  const waves = [0, 1].map(i => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.22 + i * 0.16, 0.025, 8, 24, Math.PI * 0.7), mat('#ffd23f', { emissive: '#ffb300', emissiveIntensity: 0.4, transparent: true }));
    w.position.set(0.95, -0.15, 0.75); w.rotation.z = -Math.PI * 0.35; k.g.add(w); return w;
  });
  /* 左手拿菜單 */
  k.armL.rotation.set(-1.0, 0, -0.35);
  const menu = holder(k.armL);
  const card = new THREE.Group(); card.position.set(-0.1, 0.28, 0.12); card.rotation.set(-0.15, 0.25, 0.08); menu.add(card);
  put(card, new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.8, 0.04), mat('#fff4d6', { roughness: 0.9 })), 0, 0, 0);
  put(card, new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.02), mat('#E06400')), 0, 0.28, 0.03);
  ['#0B8F7F', '#D81B7A', '#7a5cc7'].forEach((c, i) => put(card, new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.02), mat(c)), 0, 0.08 - i * 0.14, 0.03));
  return {
    k, tick(t) {
      waves.forEach((w, i) => {
        const p = RM ? 0.5 : (t * 1.2 + i * 0.5) % 1;
        w.scale.setScalar(0.7 + p * 0.7); w.material.opacity = RM ? 0.9 : 1 - p;
      });
      card.rotation.z = 0.08 + (RM ? 0 : Math.sin(t * 2.4) * 0.08);
    }
  };
}

const MAKERS = { chef, detective, announcer };

function shadowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(40,20,70,.38)'); g.addColorStop(1, 'rgba(40,20,70,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

const figs = [];
function setup(btn, i) {
  const make = MAKERS[btn.dataset.role]; if (!make) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) { S.fail++; return; }
  const W = 180, H = 200;
  renderer.setPixelRatio(2); renderer.setSize(W, H, false);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  btn.appendChild(renderer.domElement); btn.classList.add('gl');
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(28, W / H, 0.1, 50);
  cam.position.set(0, 0.3, 10.4); cam.lookAt(0, -0.12, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8f7fc4, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffe2b8, 0.8); rim.position.set(-4, 2, -5); scene.add(rim);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1.25, 32), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = -2.42; scene.add(sh);
  const who = make();
  const rig = new THREE.Group(); rig.add(who.k.g); scene.add(rig);
  const f = { btn, renderer, scene, cam, rig, who, base: RM ? -0.45 : i * 2.1, user: 0, spin: null, card: btn.closest('.role'), sec: btn.closest('section') };
  /* 按一下＝轉一圈；拖＝自己轉 */
  let down = null;
  btn.addEventListener('pointerdown', e => { down = { x: e.clientX, u: f.user, moved: 0 }; try { btn.setPointerCapture(e.pointerId); } catch (_) { } });
  btn.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down.x; down.moved = Math.max(down.moved, Math.abs(dx)); f.user = down.u + dx * 0.025; });
  btn.addEventListener('pointerup', () => { if (down && down.moved > 6) btn.dataset.dragged = '1'; down = null; });
  btn.addEventListener('click', e => {
    e.stopPropagation();
    if (btn.dataset.dragged) { delete btn.dataset.dragged; return; }
    f.spin = { t0: performance.now(), from: f.user };
  });
  figs.push(f); S.ok++;
}

/* 數字用的字型載入好再畫（最多等 1.5 秒） */
const fontsReady = document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
fontsReady.then(() => document.querySelectorAll('.rfig[data-role]').forEach(setup));

const t0 = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (document.visibilityState !== 'visible') return;
  const t = (now - t0) / 1000;
  const lab = document.getElementById('lab');
  if (lab && !lab.hidden) return; /* 簡報裡開著遊戲時不畫 */
  for (const f of figs) {
    if (!f.sec || !f.sec.classList.contains('on') || !f.card.classList.contains('show')) continue;
    if (f.spin) {
      const p = Math.min(1, (now - f.spin.t0) / 900), e = 1 - Math.pow(1 - p, 3);
      f.user = f.spin.from + e * TAU; if (p >= 1) f.spin = null;
    }
    f.rig.rotation.y = f.base + (RM ? 0 : t * (TAU / 9)) + f.user;
    f.rig.position.y = RM ? 0 : Math.abs(Math.sin(t * 2.4 + f.base)) * 0.12;
    f.who.tick(t);
    f.renderer.render(f.scene, f.cam);
    S.frames++;
  }
}
requestAnimationFrame(frame);
