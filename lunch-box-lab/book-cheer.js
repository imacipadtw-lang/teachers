/* 立體繪本「找一找」的答題回饋（115.12.26 管理者：答對給可愛的立體符號和歡呼聲，答錯也要有回饋和提示）
   抓到寶物：這節課的食物變成立體小寶物（眼睛、手腳、皇冠），自己慢慢轉，用手指拖可以轉 360 度；過關時五隻排在一起。
   其他答對：星星、愛心、小花輪流跳出來，拿著綠色打勾牌，彩色紙花散開。答錯：小燈泡歪頭想一想，然後亮起來（＝給提示）。
   全部用程式畫（three.js 基本形狀），畫在自己的一小塊透明畫布上，不擋點擊；沒有 WebGL 時 create 會丟出錯誤，book.js 改用平面符號。 */
import * as THREE from './vendor/three.module.min.js';
import { food } from './book3d.js';
const TAU = Math.PI * 2, clamp = v => Math.max(0, Math.min(1, v)), seg = (t, a, d) => clamp((t - a) / d), ease = v => v * v * (3 - 2 * v);
const spring = v => v <= 0 ? 0 : v >= 1 ? 1 : 1 - Math.exp(-6 * v) * Math.cos(v * 9.5);
export const LAST = { yes: 2.3, no: 2.7 };

export function create(canvas) {
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const R = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.1, 40); cam.position.set(0, 0, 9.6);
  { const e = new THREE.Scene(), pm = new THREE.PMREMGenerator(R), bx = (c, k, p, s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); e.add(m); };
    bx('#b9a7d6', 0.8, [0, 0, 0], [20, 20, 20]); bx('#ffffff', 7, [-4, 8, 4], [6, 0.2, 5]); bx('#ffd0a0', 3, [9, 2, 2], [0.2, 6, 6]); bx('#bcd0ff', 2.6, [-9, 3, 0], [0.2, 6, 6]); scene.environment = pm.fromScene(e, 0.04).texture; scene.environmentIntensity = 0.62; pm.dispose(); }
  scene.add(new THREE.HemisphereLight('#ffffff', '#a07090', 0.5)); { const s = new THREE.DirectionalLight('#fff2d8', 2.2); s.position.set(-3, 5, 6); scene.add(s); }

  const gloss = (c, o) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.18 }, o));
  const SPH = new THREE.SphereGeometry(1, 28, 20), INK = gloss('#2c0c3a', { roughness: 0.12 }), WHITE = new THREE.MeshBasicMaterial({ color: '#ffffff' }), CHEEK = gloss('#ff7f9f', { roughness: 0.6, clearcoat: 0 }), GLOVE = gloss('#ffffff');
  const put = (g, geo, m, p, s, r) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); if (s) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); if (r) o.rotation.set(...r); g.add(o); return o; };
  /* 胖胖的形狀：rad(角度)＝那個方向有多遠，像抱枕一樣鼓起來 */
  function puffy(rad, depth) {
    const W = 120, H = 40, g = new THREE.SphereGeometry(1, W, H); g.rotateX(Math.PI / 2); const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), s = Math.hypot(x, y), k = rad(Math.atan2(y, x)) * Math.pow(s, 0.9) / (s || 1); a.setXYZ(i, x * k, y * k, a.getZ(i) * depth); }
    g.computeVertexNormals(); const n = g.attributes.normal, v = new THREE.Vector3(); for (let j = 0; j <= H; j++) { const p = j * (W + 1), q = p + W; v.set(n.getX(p) + n.getX(q), n.getY(p) + n.getY(q), n.getZ(p) + n.getZ(q)).normalize(); n.setXYZ(p, v.x, v.y, v.z); n.setXYZ(q, v.x, v.y, v.z); } return g;
  }
  const limb = (g, m, a, b, r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = new THREE.Mesh(new THREE.CapsuleGeometry(r, A.distanceTo(B), 6, 14), m); o.position.copy(A).lerp(B, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); g.add(o); return o; };
  const mouthG = (() => { const s = new THREE.Shape(); s.moveTo(-1, 0); s.quadraticCurveTo(0, 0.12, 1, 0); s.bezierCurveTo(0.92, -1.25, -0.92, -1.25, -1, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.05, curveSegments: 20 }); })();
  function face(g, z, happy) {
    const eyes = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(s * 0.36, 0.14, z); g.add(e); put(e, SPH, INK, [0, 0, 0], [0.15, 0.21, 0.09]); put(e, SPH, WHITE, [-0.045, 0.08, 0.075], [0.055, 0.06, 0.03]); put(e, SPH, WHITE, [0.05, -0.06, 0.08], 0.025); put(g, SPH, CHEEK, [s * 0.66, -0.17, z - 0.09], [0.14, 0.09, 0.07]); return e; });
    let mouth; if (happy) { mouth = new THREE.Group(); mouth.position.set(0, -0.13, z - 0.04); mouth.scale.setScalar(0.27); g.add(mouth); put(mouth, mouthG, gloss('#7a1230'), [0, 0, 0]); put(mouth, SPH, gloss('#ff6f8a'), [0, -0.66, 0.16], [0.46, 0.24, 0.08]); } else mouth = put(g, SPH, gloss('#7a3a10'), [0.04, -0.2, z], [0.09, 0.1, 0.05]);
    return { eyes, mouth };
  }
  /* 打勾牌 */
  function tick() { const g = new THREE.Group(), c = new THREE.CylinderGeometry(0.46, 0.46, 0.16, 48); c.rotateX(Math.PI / 2); put(g, c, gloss('#17a85a'), [0, 0, 0]); put(g, new THREE.TorusGeometry(0.46, 0.075, 16, 48), GLOVE, [0, 0, 0]); limb(g, GLOVE, [-0.2, 0, 0.12], [-0.05, -0.17, 0.12], 0.06); limb(g, GLOVE, [-0.05, -0.17, 0.12], [0.23, 0.18, 0.12], 0.06); return g; }
  /* 三個得獎的小人 */
  const star = a => 0.66 + 0.62 * Math.pow(0.5 + 0.5 * Math.cos(5 * (a - Math.PI / 2)), 1.5), heart = a => { const s = Math.sin(a); return 0.62 * (2 - 2 * s + s * Math.sqrt(Math.abs(Math.cos(a))) / (s + 1.4)) * 0.62 + 0.34; }, flower = a => 0.98 + 0.17 * Math.cos(6 * a);
  const buddies = [[star, '#ffc42e', '#f29b12'], [heart, '#ff5f86', '#e23a66'], [flower, '#ff9b3d', '#e9741a']].map(([f, c, d], i) => {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const m = put(body, puffy(f, 0.5), gloss(c), [0, i === 1 ? 0.3 : 0, 0]); if (i === 2) put(body, puffy(() => 0.8, 0.56), gloss('#ffd65a'), [0, 0, 0.03]);
    const F = face(body, i === 1 ? 0.47 : 0.52, true), arms = [-1, 1].map(s => { const h = new THREE.Group(); h.position.set(s * 0.78, -0.12, 0.1); body.add(h); limb(h, gloss(d), [0, 0, 0], [s * 0.42, 0.42, 0.1], 0.085); put(h, SPH, GLOVE, [s * 0.5, 0.52, 0.12], 0.17); return h; });
    [-1, 1].forEach(s => put(body, SPH, gloss(d), [s * 0.36, -1.02, 0.14], [0.24, 0.16, 0.3])); const t = tick(); t.position.set(0.62, 0.82, 0.3); arms[1].add(t); g.visible = false; scene.add(g); return { g, body, m, F, arms, t };
  });
  /* 小燈泡 */
  const bulb = (() => {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const pts = [[0.001, 1.12], [0.42, 1.03], [0.76, 0.78], [0.94, 0.4], [0.95, 0.06], [0.82, -0.28], [0.58, -0.56], [0.44, -0.78], [0.4, -0.9]], c = new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(40);
    const glass = gloss('#8fb4e8', { emissive: new THREE.Color('#ffb400'), emissiveIntensity: 0, roughness: 0.14 }); put(body, new THREE.LatheGeometry(c.reverse(), 56), glass, [0, 0.1, 0]); const metal = gloss('#a9b2c4', { metalness: 0.5 }); [0, 1, 2].forEach(i => put(body, new THREE.TorusGeometry(0.36 - i * 0.03, 0.09, 14, 40), metal, [0, -0.88 - i * 0.14, 0], null, [Math.PI / 2, 0, 0])); put(body, SPH, INK, [0, -1.24, 0], [0.2, 0.1, 0.2]);
    const F = face(body, 0.9, false), arm = new THREE.Group(); arm.position.set(0.62, -0.5, 0.36); body.add(arm); limb(arm, metal, [0, 0, 0], [0.3, 0.02, 0.3], 0.08); put(arm, SPH, GLOVE, [0.38, 0.06, 0.34], 0.17); const brow = [-1, 1].map(s => { const b = limb(body, INK, [s * 0.34 - 0.11, 0.5, 0.88], [s * 0.34 + 0.11, 0.5, 0.88], 0.032); b.rotation.z -= s * 0.28; return b; });
    g.visible = false; scene.add(g); return { g, body, glass, F, arm, brow };
  })();
  /* 光芒、紙花、問號 */
  const rays = new THREE.Group(); { const m = new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), s = new THREE.Shape(); s.moveTo(0, 0.5); s.lineTo(0.27, 2.1); s.quadraticCurveTo(0, 2.3, -0.27, 2.1); const g = new THREE.ShapeGeometry(s); for (let i = 0; i < 10; i++) { const r = new THREE.Mesh(g, m); r.rotation.z = i / 10 * TAU; rays.add(r); } rays.userData.m = m; rays.position.z = -1; scene.add(rays); }
  const COL = ['#ff5f86', '#ffc42e', '#2fc6a5', '#6aa9ff', '#b57bff', '#ff9b3d'], bits = [], bitG = [puffy(star, 0.35), new THREE.BoxGeometry(1.5, 0.9, 0.12), SPH, puffy(heart, 0.4)]; for (let i = 0; i < 44; i++) { const b = put(scene, bitG[i % 4], gloss(COL[i % 6]), [0, 0, 0]), a = i * 2.399, v = 2.6 + (i * 37 % 17) / 9; b.userData = { v: [Math.cos(a) * v * 0.8, Math.sin(a) * v * 0.7 + 2.1, Math.sin(i * 5.1) * 1.1], r: [i % 5 + 2, i % 7 + 1, i % 3], s: (i % 4 === 1 ? 0.085 : 0.095) + (i % 3) * 0.018, at: 0.12 + (i % 4) * 0.04 }; bits.push(b); }
  const qs = [0, 1].map(i => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '900 112px "Baloo 2",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = '#2c0c3a'; x.strokeText('?', 64, 70); x.fillStyle = i ? '#ffe27a' : '#ffffff'; x.fillText('?', 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); scene.add(s); return s; });

  /* ---------- 寶物：把 3D 食物加上臉、手腳和皇冠 ---------- */
  /* 平平的食物（盤子裝的）往前傾，才看得到上面；[前傾, 眼睛的高度] */
  const LOOK = { egg: [1.25, 0], fish: [0.9, 0], chicken: [0.2, 0], naan: [1.05, 0], rice: [0.42, -0.2], cream: [0.12, -0.02], cake: [0.36, -0.22], apple: [0.1, 0], dumpling: [0.1, -0.12], curry: [0.62, -0.1], hamburger: [0.2, 0.22], samosa: [0, -0.12], noodle: [0.5, -0.2] };
  const ONE = { egg: 2, dumpling: 1, chicken: 1 };   /* 只留一個（不要盤子），看得出來是什麼 */
  const crownG = (() => { const g = new THREE.Group(), m = gloss('#ffc42e', { metalness: 0.35 }); put(g, new THREE.CylinderGeometry(0.3, 0.27, 0.16, 32), m, [0, 0.06, 0]); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; put(g, new THREE.ConeGeometry(0.1, 0.26, 14), m, [Math.sin(a) * 0.23, 0.24, Math.cos(a) * 0.23]); put(g, SPH, gloss(['#ff5f86', '#6aa9ff', '#2fc6a5', '#b57bff', '#ff9b3d'][i]), [Math.sin(a) * 0.23, 0.39, Math.cos(a) * 0.23], 0.06); } return g; })();
  const made = {}, ray = new THREE.Raycaster();
  function make(kind) {
    if (made[kind]) return made[kind]; const L = LOOK[kind] || [0.4, 0], g = new THREE.Group(), body = new THREE.Group(), f = food(kind), tilt = new THREE.Group(); g.add(body); body.add(tilt); tilt.add(f); tilt.rotation.x = L[0];
    f.traverse(o => { if (o.isSprite) o.visible = false; }); const keep = ONE[kind]; if (keep) f.children.slice(0, -keep).forEach(o => f.remove(o)); const bx = new THREE.Box3(), sz = new THREE.Vector3(), ct = new THREE.Vector3(); g.updateMatrixWorld(true); bx.setFromObject(tilt); bx.getSize(sz); const k = Math.min(2.1 / sz.x, 1.9 / sz.y); tilt.scale.setScalar(k); g.updateMatrixWorld(true); bx.setFromObject(tilt); bx.getCenter(ct); tilt.position.sub(ct); g.updateMatrixWorld(true); bx.setFromObject(tilt); bx.getSize(sz);
    const hit = (x, y, z, dx, dy, dz, d) => { ray.set(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, dy, dz)); const h = ray.intersectObject(tilt, true).find(q => q.object.visible); return h ? h.point : { x: x, y: dy ? d : y, z: dz ? d : z }; };
    const z = Math.max(...[[-0.36, 0.14], [0.36, 0.14], [0, -0.2], [0, 0]].map(q => hit(q[0], q[1] + L[1], 6, 0, 0, -1, 0).z)), fc = new THREE.Group(); fc.position.y = L[1]; body.add(fc); const F = face(fc, z + 0.03, true);
    const skin = gloss('#ff9b3d'), wx = sz.x / 2, arms = [-1, 1].map(s => { const h = new THREE.Group(); h.position.set(s * wx * 0.9, -0.12, Math.min(0.25, z * 0.4)); body.add(h); limb(h, skin, [0, 0, 0], [s * 0.36, 0.36, 0.08], 0.085); put(h, SPH, GLOVE, [s * 0.44, 0.46, 0.1], 0.17); return h; });
    [-1, 1].forEach(s => put(body, SPH, skin, [s * 0.36, -sz.y / 2 - 0.06, 0.16], [0.24, 0.15, 0.32])); const c = crownG.clone(); c.position.set(0, hit(0, 6, 0, 0, -1, 0, sz.y / 2).y - 0.05, 0); c.rotation.z = -0.12; body.add(c);
    g.visible = false; scene.add(g); return made[kind] = { g, body, F, arms, h: sz.y };
  }
  const allOff = () => { buddies.forEach(x => { x.g.visible = false; }); bulb.g.visible = false; Object.values(made).forEach(x => { x.g.visible = false; }); qs.forEach(q => { q.visible = false; }); rays.visible = false; bits.forEach(m => { m.visible = false; }); };
  /* 一隻寶物，或過關時排在一起的五隻；t＝出場幾秒 */
  let yaw = 0, pitch = 0, vy = 0, drag = null, touched = -1e9; const HT = 2 * 9.6 * Math.tan(14 * Math.PI / 180);
  function view(w, h) { cam.aspect = w / h; cam.updateProjectionMatrix(); }
  function poseBuddy(kind, t, x, y, s, ph) {
    const m = make(kind), k = RM ? 1 : spring(seg(t, ph * 0.12, 0.75)); m.g.visible = true; m.g.scale.setScalar(Math.max(0.001, k * s)); m.g.position.set(x, y + (RM ? 0 : Math.sin(t * 2.4 + ph) * 0.07 * s), 0); m.g.rotation.set(pitch, yaw + (RM ? 0 : (1 - ease(seg(t, 0, 0.9))) * -TAU), RM ? 0 : Math.sin(t * 2.2 + ph) * 0.05);
    const b = RM ? 1 : 1 - 0.9 * Math.max(0, 1 - Math.abs((t + ph * 0.5) % 3 - 1.25) / 0.09); m.F.eyes.forEach(e => { e.scale.y = b; }); m.arms.forEach((a, i) => { a.rotation.z = RM ? 0 : (i ? 1 : -1) * Math.sin(t * 7 + ph) * 0.16; });
  }
  const confetti = t => bits.forEach(m => { const u = m.userData, q = t - u.at; m.visible = !RM && q > 0 && t < 2.6; if (!m.visible) return; m.position.set(u.v[0] * q, u.v[1] * q - 2.5 * q * q, 0.9 + u.v[2] * q); m.rotation.set(u.r[0] * q, u.r[1] * q, u.r[2] * q); m.scale.setScalar(Math.max(0.001, u.s * (1 - ease(seg(t, 1.8, 0.7))))); });
  function poseHold(kind, t, party) { allOff(); poseBuddy(kind, t, 0, -0.12, 1.12, 0); if (party) confetti(t); rays.visible = true; rays.rotation.z = RM ? 0 : t * 0.5; rays.scale.setScalar(1.05); rays.userData.m.color.set('#ffe27a'); rays.userData.m.opacity = 0.62; R.render(scene, cam); }
  function poseLine(ks, t, w, h) {
    allOff(); const W = HT * w / h, rows = W < 8.5 ? [3, 2] : [5], cell = Math.min(W / rows[0], HT / rows.length), s = cell / 2.75; let i = 0;
    rows.forEach((c, r) => { for (let j = 0; j < c; j++, i++) poseBuddy(ks[i], t, (j - (c - 1) / 2) * cell * 1.0, (rows.length - 1) / 2 * cell - r * cell - 0.12 * s, s, i); }); confetti(t); R.render(scene, cam);
  }
  const snaps = {};
  function snap(kind) {   /* 徽章用的小圖 */
    if (snaps[kind]) return snaps[kind]; const pr = R.getPixelRatio(), z = R.getSize(new THREE.Vector2()), y = yaw, p = pitch, on = raf; R.setPixelRatio(1); R.setSize(256, 256, false); view(1, 1); yaw = pitch = 0; allOff(); const m = make(kind); m.g.visible = true; m.g.scale.setScalar(1.3); m.g.position.set(0, -0.18, 0); m.g.rotation.set(0, 0.12, 0); m.F.eyes.forEach(e => { e.scale.y = 1; }); m.arms.forEach(a => { a.rotation.z = 0; }); R.render(scene, cam);
    snaps[kind] = canvas.toDataURL('image/png'); R.setPixelRatio(pr); R.setSize(z.x, z.y, false); view(z.x || 1, z.y || 1); yaw = y; pitch = p; if (!on) canvas.hidden = true; return snaps[kind];
  }
  function area(b) { canvas.hidden = false; canvas.style.width = b.w + 'px'; canvas.style.height = b.h + 'px'; canvas.style.left = b.x - b.w / 2 + 'px'; canvas.style.top = b.y - b.h / 2 + 'px'; R.setPixelRatio(Math.min(2, devicePixelRatio || 1, Math.sqrt(2.4e6 / (b.w * b.h)))); R.setSize(b.w, b.h, false); view(b.w, b.h); }
  function show3(b, draw) { stop(); area(b); canvas.classList.add('grab'); yaw = 0.12; pitch = 0; vy = 0; touched = -1e9; t0 = performance.now(); let last = t0; const go = () => { const n = performance.now(), dt = Math.min(0.05, (n - last) / 1000); last = n; if (!drag) { vy += ((RM || n - touched < 1500 ? 0 : 1.15) - vy) * Math.min(1, dt * 2.5); yaw += vy * dt; pitch *= Math.exp(-dt * 1.5); } draw((n - t0) / 1000); raf = requestAnimationFrame(go); }; go(); }
  canvas.addEventListener('pointerdown', e => { if (!canvas.classList.contains('grab')) return; drag = { x: e.clientX, y: e.clientY }; touched = performance.now(); try { canvas.setPointerCapture(e.pointerId); } catch (x) { } });
  canvas.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; yaw += dx * 0.013; pitch = Math.max(-0.7, Math.min(0.7, pitch + dy * 0.008)); vy = Math.max(-8, Math.min(8, dx * 0.5)); touched = performance.now(); });
  const up = () => { drag = null; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  function pose(kind, who, t) {
    Object.values(made).forEach(x => { x.g.visible = false; });
    const L = LAST[kind], yes = kind === 'yes', b = yes ? buddies[who % 3] : bulb; buddies.forEach(x => { x.g.visible = x === b; }); bulb.g.visible = b === bulb;
    const grow = RM ? 1 : spring(seg(t, 0, 0.75)), out = RM ? 0 : ease(seg(t, L - 0.32, 0.32)), k = Math.max(0.001, grow * (1 - out)); b.g.scale.setScalar(k); b.g.position.set(0, -out * 1.6, 0); b.g.rotation.set(0, 0, 0); b.body.position.y = 0;
    bits.forEach(m => { const u = m.userData, q = t - u.at; m.visible = yes && !RM && q > 0; if (!m.visible) return; m.position.set(u.v[0] * q, u.v[1] * q - 2.5 * q * q, 0.9 + u.v[2] * q); m.rotation.set(u.r[0] * q, u.r[1] * q, u.r[2] * q); m.scale.setScalar(Math.max(0.001, u.s * (1 - ease(seg(t, L - 0.7, 0.6))))); });
    const blink = RM ? 1 : 1 - 0.9 * Math.max(0, 1 - Math.abs(t - 1.25) / 0.09); b.F.eyes.forEach(e => { e.scale.y = blink; });
    if (yes) {
      const j = RM ? 0 : Math.abs(Math.sin(Math.max(0, t - 0.75) * 6.2)) * 0.26 * (t < 2.02 ? 1 : 0); b.body.position.y = j; b.g.rotation.y = RM ? 0.12 : (1 - ease(seg(t, 0, 0.8))) * -TAU + Math.sin(t * 3) * 0.2; b.g.rotation.z = RM ? 0 : Math.sin(t * 6.2) * 0.06;
      b.arms.forEach((a, i) => { a.rotation.z = RM ? 0 : (i ? 1 : -1) * Math.sin(t * 12) * 0.13; }); b.t.scale.setScalar(Math.max(0.001, RM ? 1 : spring(seg(t, 0.45, 0.6)))); qs.forEach(q => { q.visible = false; });
      rays.visible = true; rays.rotation.z = RM ? 0 : t * 0.7; rays.scale.setScalar(Math.max(0.001, RM ? 1 : ease(seg(t, 0.1, 0.4)) * (1 - out))); rays.userData.m.color.set('#ffe27a'); rays.userData.m.opacity = 0.62;
    } else {
      const on = RM ? 1 : ease(seg(t, 1.35, 0.35)), th = 1 - on; b.g.rotation.z = RM ? 0 : Math.sin(t * 3.4) * 0.17 * th; b.g.rotation.y = 0.1 + (RM ? 0 : Math.sin(t * 1.7) * 0.22); b.body.position.y = RM ? 0 : Math.sin(on * Math.PI) * 0.3;
      b.glass.emissiveIntensity = on * 0.55; b.glass.color.set('#a9c4ea').lerp(new THREE.Color('#ffd84a'), on); b.F.eyes.forEach(e => { e.position.y = 0.14 + th * 0.05; }); b.F.mouth.scale.set(0.09 + on * 0.09, 0.1 - on * 0.02, 0.05); b.arm.rotation.z = on * 0.9;
      qs.forEach((q, i) => { const u = seg(t, 0.35 + i * 0.35, 0.4); q.visible = !RM && u > 0 && th > 0; q.scale.setScalar(0.85 * spring(u) * th + 0.001); q.position.set(i ? 1.35 : -1.3, 0.95 + i * 0.25 + Math.sin(t * 4 + i) * 0.08, 0.6); });
      rays.visible = on > 0; rays.rotation.z = RM ? 0 : t * 0.3; rays.scale.setScalar(Math.max(0.001, on * 0.92 * (1 - out))); rays.userData.m.color.set('#fff1b0'); rays.userData.m.opacity = 0.5;
    }
    R.render(scene, cam);
  }
  let raf = 0, t0 = 0, now = null;
  const stop = () => { cancelAnimationFrame(raf); raf = 0; now = null; drag = null; canvas.hidden = true; canvas.classList.remove('grab'); };
  function loop() { const t = (performance.now() - t0) / 1000; if (!now || t > LAST[now[0]]) return stop(); pose(now[0], now[1], t); raf = requestAnimationFrame(loop); }
  /* 停在一個好看的瞬間拍下來，放在答題框裡當小徽章 */
  const pics = {}; R.setPixelRatio(1); R.setSize(176, 176, false); [['yes', 0], ['yes', 1], ['yes', 2], ['no', 0]].forEach(([k, i]) => { pose(k, i, 1.62); bits.forEach(m => { m.visible = false; }); rays.visible = false; R.render(scene, cam); pics[k + i] = canvas.toDataURL('image/png'); }); canvas.hidden = true;
  return {
    pics, pose, stop, snap, poseHold, poseLine, area, get now() { return now; }, get yaw() { return yaw; }, set yaw(v) { yaw = v; }, get dragging() { return !!drag; }, get touched() { return touched; }, get live() { return raf; },
    hold(kind, b, party) { snap(kind); show3(b, t => poseHold(kind, t, party)); now = ['hold', kind]; },
    line(ks, b) { show3(b, t => poseLine(ks, t, b.w, b.h)); now = ['line', ks]; },
    play(kind, who, box) { stop(); view(1, 1); canvas.hidden = false; canvas.style.width = canvas.style.height = box.size + 'px'; canvas.style.left = box.x - box.size / 2 + 'px'; canvas.style.top = box.y - box.size / 2 + 'px'; R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.setSize(box.size, box.size, false); now = [kind, who]; t0 = performance.now(); loop(); }
  };
}
