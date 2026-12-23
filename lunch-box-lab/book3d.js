/* 互動繪本 I Want Some, Too! 的立體場景（115.12.23）
   一本攤開的立體書：翻頁時所有東西折下去，新的一頁再彈起來。全部用 three.js 的基本形狀當場捏出來，
   沒有外部模型、沒有圖檔，所以放到多大都是清楚的。故事、字和按鈕在 book.html；這裡只負責畫和動。
   每一頁的動作都是「這一頁過了幾秒」的函數（play(p, t)），所以可以停在任何一秒檢查畫面。
   故事的機關：大家圍著的「桌子」其實是睡著的便當盒 Boxy。桌巾一頁一頁往上縮，線索越來越多，第 7 頁才揭曉。 */
import * as THREE from './vendor/three.module.min.js';

const TAU = Math.PI * 2, V3 = THREE.Vector3;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const seg = (t, a, d) => clamp((t - a) / d);
const back = k => { k = clamp(k); const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const spring = k => { k = clamp(k); return k === 0 ? 0 : k === 1 ? 1 : 1 - Math.pow(2, -9 * k) * Math.cos(k * 15); };
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- 材質：像黏土，帶一點點手捏的起伏 ---------- */
function clayBump() {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 420; i++) {
    const r = 8 + rnd() * 26, px = rnd() * n, py = rnd() * n, up = rnd() > 0.5;
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
      if (px + dx < -r || px + dx > n + r || py + dy < -r || py + dy > n + r) continue;
      const g = x.createRadialGradient(px + dx, py + dy, 0, px + dx, py + dy, r);
      g.addColorStop(0, up ? 'rgba(255,255,255,.13)' : 'rgba(0,0,0,.13)'); g.addColorStop(1, up ? 'rgba(255,255,255,0)' : 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(px + dx - r, py + dy - r, r * 2, r * 2);
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
}
const BUMP = clayBump(), MATS = new Map();
function clay(color, o = {}) {
  const key = color + JSON.stringify(o); if (MATS.has(key)) return MATS.get(key);
  const m = new THREE.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.56, clearcoat: 0.28, clearcoatRoughness: 0.45, bumpMap: BUMP, bumpScale: 1.1 }, o));
  MATS.set(key, m); return m;
}
const gloss = (color, o = {}) => clay(color, Object.assign({ roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.15, bumpScale: 0.3 }, o));
const gold = () => clay('#f2b632', { roughness: 0.3, metalness: 0.65, bumpScale: 0.6 });
const glow = (color, k = 2) => { const key = 'glow' + color + k; if (!MATS.has(key)) MATS.set(key, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: true })); return MATS.get(key); };

const GEO = {};
const geo = (k, f) => GEO[k] || (GEO[k] = f());
const G = {
  sph: () => geo('sph', () => new THREE.SphereGeometry(1, 40, 28)),
  low: () => geo('low', () => new THREE.SphereGeometry(1, 14, 10)),
  cone: () => geo('cone', () => new THREE.ConeGeometry(1, 1, 40, 1)),
  cyl: () => geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 48)),
  tor: (r, a = TAU) => geo('tor' + r + '_' + a, () => new THREE.TorusGeometry(1, r, 14, 48, a)),
  cap: (r, l) => geo('cap' + r + '_' + l, () => new THREE.CapsuleGeometry(r, l, 8, 20))
};
function put(parent, g, m, p = [0, 0, 0], s = 1, r) {
  const o = new THREE.Mesh(g, m); o.position.set(...p); if (Array.isArray(s)) o.scale.set(...s); else o.scale.setScalar(s);
  if (r) o.rotation.set(...r); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
}
const grp = (parent, p = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...p); if (parent) parent.add(g); return g; };
/* 圓角的盒子；底在 y=0，中心在 x、z 的 0 */
function rbox(w, h, d, r) {
  const b = r, s = new THREE.Shape(), x = w / 2 - b, y = h - 2 * b, q = Math.min(r, x, y / 2);
  s.moveTo(-x + q, 0); s.lineTo(x - q, 0); s.quadraticCurveTo(x, 0, x, q); s.lineTo(x, y - q); s.quadraticCurveTo(x, y, x - q, y);
  s.lineTo(-x + q, y); s.quadraticCurveTo(-x, y, -x, y - q); s.lineTo(-x, q); s.quadraticCurveTo(-x, 0, -x + q, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 7, curveSegments: 10 });
  g.translate(0, b, -(d - 2 * b) / 2); return g;
}
const tube = (pts, r, n = 60) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), n, r, 12, false);
const lathe = (pts, n = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);

/* ---------- 食物：單位大小約 1，底在 y=0 ---------- */
const plate = (g, c = '#fff4e2', r = 1) => { put(g, geo('plate', () => lathe([[0, 0], [0.55, 0], [0.62, 0.03], [1, 0.13], [1.02, 0.17], [0.98, 0.18], [0.6, 0.08], [0, 0.07]])), gloss(c), [0, 0, 0], r); };
const bowl = (g, c) => {
  put(g, geo('bowl', () => lathe([[0, 0], [0.36, 0], [0.38, 0.07], [0.33, 0.1], [0.62, 0.22], [0.86, 0.5], [0.95, 0.78], [0.97, 0.82], [0.9, 0.82], [0.8, 0.52], [0.56, 0.3], [0, 0.24]])), gloss(c));
  put(g, G.tor(0.035), gold(), [0, 0.81, 0], [0.945, 0.945, 0.945], [Math.PI / 2, 0, 0]);
};
const FOOD = {
  rice(g) {
    bowl(g, '#2f6fd0'); put(g, G.sph(), clay('#fffdf6', { roughness: 0.8 }), [0, 0.72, 0], [0.86, 0.62, 0.86]);
    const n = 260, im = new THREE.InstancedMesh(G.low(), clay('#ffffff', { roughness: 0.7 }), n), d = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, u = Math.sqrt((i + 0.5) / n), th = u * 1.45;
      d.position.set(Math.sin(th) * Math.cos(a) * 0.87, 0.72 + Math.cos(th) * 0.63, Math.sin(th) * Math.sin(a) * 0.87);
      d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); d.scale.set(0.036, 0.036, 0.082); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    }
    im.castShadow = true; g.add(im);
  },
  apple(g, c = '#e2262f') {
    put(g, geo('apple', () => lathe([[0, 0.1], [0.14, 0.03], [0.34, 0.02], [0.62, 0.22], [0.8, 0.58], [0.83, 0.92], [0.7, 1.22], [0.46, 1.36], [0.2, 1.3], [0.07, 1.18], [0, 1.12]].map(p => p), 48)), gloss(c));
    put(g, tubeG('stem', [[0, 1.12, 0], [0.02, 1.35, 0], [0.1, 1.55, 0]], 0.045), clay('#6b4226'));
    put(g, G.sph(), clay('#57b947'), [0.33, 1.5, 0], [0.26, 0.04, 0.13], [0, 0.3, 0.35]);
  },
  noodle(g) {
    bowl(g, '#d8342c'); put(g, G.cyl(), gloss('#c9782a'), [0, 0.66, 0], [0.86, 0.06, 0.86]);
    for (let i = 0; i < 9; i++) {
      const pts = [], o = i * 0.7; for (let j = 0; j <= 26; j++) { const a = j * 0.62 + o, r = 0.26 + 0.36 * Math.abs(Math.sin(j * 0.45 + i)); pts.push([Math.cos(a) * r, 0.74 + 0.05 * Math.sin(j * 1.3 + i) + (0.62 - r) * 0.42 + i * 0.008, Math.sin(a) * r]); }
      put(g, tube(pts, 0.05, 130), gloss('#ffd56b', { roughness: 0.35 }));
    }
    put(g, G.sph(), clay('#fffaf0'), [0.3, 1, 0.22], [0.27, 0.12, 0.27], [0.2, 0, -0.2]); put(g, G.sph(), gloss('#ffab1f'), [0.32, 1.08, 0.24], [0.13, 0.09, 0.13]);
    [[-0.3, 0.98, 0.3], [-0.1, 1.04, 0.42], [-0.42, 0.95, 0.05]].forEach(p => put(g, G.tor(0.32), clay('#5bbf4a'), p, 0.06, [1.3, 0.3, 0]));
    [0, 0.13].forEach(k => put(g, G.cyl(), clay('#7a4a2b'), [0.42 + k, 1.16, -0.4], [0.03, 1.9, 0.03], [0.5, 0, -0.85]));
  },
  dumpling(g) {
    plate(g, '#fff', 1.05);
    [[-0.45, 0.13, 0.12, 0.3], [0.42, 0.13, 0.2, -0.4], [0, 0.13, -0.42, 1.4], [0, 0.5, 0.02, 0.1]].forEach(([x, y, z, r]) => {
      const d = grp(g, [x, y, z]); d.rotation.y = r; d.scale.setScalar(0.46);
      put(d, G.sph(), clay('#fff3dc', { roughness: 0.4 }), [0, 0.4, 0], [1, 0.52, 0.56]);
      for (let i = -4; i <= 4; i++) put(d, G.sph(), clay('#ffeccb', { roughness: 0.4 }), [i * 0.2, 0.9 - Math.abs(i) * 0.075, 0], [0.13, 0.2, 0.11], [0, 0, -i * 0.13]);
    });
  },
  egg(g) {
    plate(g, '#f7d9e8', 1.05);
    [[-0.38, 0], [0.4, 0.12]].forEach(([x, z]) => { put(g, G.sph(), gloss('#ffffff'), [x, 0.15, z], [0.56, 0.1, 0.5]); put(g, G.sph(), gloss('#ffb11f'), [x, 0.24, z], [0.24, 0.19, 0.24]); });
  },
  hamburger(g) {
    put(g, G.sph(), clay('#d98a3d'), [0, 0.24, 0], [0.92, 0.24, 0.92]); put(g, G.cyl(), clay('#6b3820'), [0, 0.45, 0], [0.92, 0.2, 0.92]);
    put(g, geo('cheese', () => rbox(1.62, 0.09, 1.62, 0.04)), gloss('#ffc531'), [0, 0.54, 0], 1, [0, 0.5, 0]);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; put(g, G.sph(), clay('#6ac04b'), [Math.cos(a) * 0.86, 0.68 + (i % 2) * 0.05, Math.sin(a) * 0.86], [0.23, 0.06, 0.23]); }
    put(g, G.cyl(), gloss('#e83d32'), [0, 0.76, 0], [0.8, 0.1, 0.8]);
    put(g, geo('bun', () => new THREE.SphereGeometry(1, 40, 24, 0, TAU, 0, Math.PI / 2)), clay('#e39a48'), [0, 0.8, 0], [0.98, 0.66, 0.98]);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, th = Math.sqrt(i / 26) * 1.05; put(g, G.low(), clay('#fff1cf'), [Math.sin(th) * Math.cos(a) * 0.98, 0.8 + Math.cos(th) * 0.67, Math.sin(th) * Math.sin(a) * 0.98], [0.05, 0.03, 0.07], [0, a, 0]); }
  },
  cake(g) {
    plate(g, '#fff', 1.06); put(g, G.cyl(), clay('#ffd7a0'), [0, 0.42, 0], [0.8, 0.6, 0.8]); put(g, G.cyl(), gloss('#ff9ec4'), [0, 0.76, 0], [0.83, 0.16, 0.83]);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; put(g, G.sph(), gloss('#ff9ec4'), [Math.cos(a) * 0.79, 0.64 - (i % 3) * 0.06, Math.sin(a) * 0.79], [0.1, 0.17, 0.07]); put(g, G.sph(), clay('#fffaf2'), [Math.cos(a) * 0.62, 0.9, Math.sin(a) * 0.62], [0.13, 0.12, 0.13]); }
    put(g, G.sph(), gloss('#e8263a'), [0, 1.0, 0], [0.2, 0.24, 0.2]);
  },
  cream(g) {
    put(g, geo('cup', () => lathe([[0, 0], [0.42, 0], [0.46, 0.05], [0.12, 0.14], [0.12, 0.36], [0.5, 0.5], [0.78, 0.86], [0.8, 0.9], [0.72, 0.9], [0.44, 0.58], [0, 0.5]])), gloss('#7fd4e8'));
    [[0.72, 0.92], [0.6, 1.1], [0.44, 1.28], [0.27, 1.44]].forEach(([r, y], i) => put(g, G.tor(0.36), clay('#fffaf0', { roughness: 0.45 }), [0, y, 0], [r * 0.76, r * 0.76, 0.52], [Math.PI / 2 + 0.05, 0, i]));
    put(g, G.sph(), clay('#fffaf0', { roughness: 0.45 }), [0, 1.05, 0], [0.5, 0.4, 0.5]); put(g, G.cone(), clay('#fffaf0', { roughness: 0.45 }), [0.02, 1.68, 0], [0.18, 0.36, 0.18]);
  },
  fish(g) {
    plate(g, '#eaf6ff', 1.25);
    const f = grp(g, [0, 0.34, 0]);
    const B = gloss('#ff9838'), F = gloss('#f26a1c');
    put(f, G.sph(), B, [0, 0, 0], [0.86, 0.36, 0.42]);
    put(f, G.sph(), clay('#ffe0ae'), [0.02, -0.07, 0.05], [0.72, 0.3, 0.4]);
    f.tail = grp(f, [-0.8, 0, 0]); put(f.tail, G.sph(), F, [-0.2, 0.2, 0], [0.31, 0.15, 0.08], [0, 0, -0.75]); put(f.tail, G.sph(), F, [-0.2, -0.17, 0], [0.31, 0.15, 0.08], [0, 0, 0.75]);
    put(f, G.sph(), F, [0, 0.33, 0], [0.4, 0.2, 0.07]); put(f, G.sph(), F, [0.1, -0.05, 0.41], [0.2, 0.11, 0.06], [0, 0, 0.5]);
    [-0.12, -0.34, 0.1].forEach(x => put(f, G.tor(0.09, Math.PI), clay('#d9651c'), [x, 0.06, 0.38 - Math.abs(x) * 0.12], 0.1, [0, 0, -Math.PI / 2]));
    put(f, G.sph(), gloss('#ffffff'), [0.52, 0.09, 0.27], 0.12); put(f, G.sph(), gloss('#20162b'), [0.56, 0.09, 0.36], 0.065);
    g.fish = f;
  },
  chicken(g) {
    plate(g, '#fff', 1.06); const c = grp(g, [0.05, 0.5, 0]); c.rotation.set(0, 0.3, 0.32);
    put(c, G.sph(), clay('#c9772b', { roughness: 0.75, bumpScale: 4 }), [-0.2, 0, 0], [0.62, 0.46, 0.48]); put(c, G.cone(), clay('#c9772b', { roughness: 0.75, bumpScale: 4 }), [0.36, 0, 0], [0.34, 0.7, 0.34], [0, 0, -Math.PI / 2]);
    put(c, G.cyl(), clay('#fff3df'), [0.8, 0, 0], [0.085, 0.42, 0.085], [0, 0, Math.PI / 2]); [0.08, -0.08].forEach(y => put(c, G.sph(), clay('#fff3df'), [1.02, y, 0], 0.12));
    for (let i = 0; i < 34; i++) { const a = rnd() * TAU, h = rnd() * 2 - 1, q = Math.sqrt(1 - h * h); put(c, G.low(), clay('#e29642', { roughness: 0.8 }), [-0.2 + h * 0.6, Math.cos(a) * q * 0.45, Math.sin(a) * q * 0.47], 0.05 + rnd() * 0.05); }
  },
  naan(g) {
    plate(g, '#fff', 1.15);
    [[0, 0.15, 0, 0.2], [0.08, 0.27, 0.05, -0.35]].forEach(([x, y, z, r]) => { const n = grp(g, [x, y, z]); n.rotation.y = r;
      put(n, G.sph(), clay('#f6cf8c', { roughness: 0.8, bumpScale: 3 }), [-0.12, 0, 0], [0.76, 0.1, 0.58]); put(n, G.sph(), clay('#f6cf8c', { roughness: 0.8, bumpScale: 3 }), [0.42, 0, 0], [0.5, 0.085, 0.34]);
      for (let i = 0; i < 9; i++) put(n, G.low(), clay('#c4843b', { roughness: 0.9 }), [-0.5 + rnd() * 1.05, 0.085, (rnd() - 0.5) * 0.6], [0.09 + rnd() * 0.05, 0.018, 0.07]); });
  },
  curry(g) {
    bowl(g, '#e9a21a'); put(g, G.cyl(), gloss('#e87a12'), [0, 0.7, 0], [0.88, 0.08, 0.88]);
    [[-0.35, 0.2, '#ffce6b'], [0.3, 0.3, '#ff7b2e'], [0.1, -0.35, '#ffce6b'], [-0.2, -0.3, '#d8551b'], [0.45, -0.12, '#ffce6b']].forEach(([x, z, c]) => put(g, geo('cube', () => rbox(0.3, 0.26, 0.3, 0.07)), gloss(c), [x, 0.66, z], 1, [0.2, x * 5, 0.2]));
    [[0, 0.05], [0.13, 0.12], [-0.1, 0.14]].forEach(([x, z]) => put(g, G.sph(), clay('#4fae43'), [x, 0.79, z], [0.11, 0.03, 0.07], [0, x * 9, 0]));
  },
  samosa(g) { samosaOne(g); }
};
function tubeG(k, pts, r) { return geo('t_' + k, () => tube(pts, r, 16)); }
function samosaOne(g) {
  const m = clay('#e0983c', { roughness: 0.72, bumpScale: 3 });
  put(g, geo('sam', () => { const s = new THREE.Shape(); s.moveTo(-0.62, 0); s.quadraticCurveTo(0, -0.1, 0.62, 0); s.quadraticCurveTo(0.8, 0.06, 0.7, 0.24); s.quadraticCurveTo(0.36, 0.66, 0.1, 1.12); s.quadraticCurveTo(0, 1.26, -0.1, 1.12); s.quadraticCurveTo(-0.36, 0.66, -0.7, 0.24); s.quadraticCurveTo(-0.8, 0.06, -0.62, 0);
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.24, bevelSize: 0.1, bevelSegments: 8, curveSegments: 14 }); e.translate(0, 0.1, -0.08); return e; }), m);
  for (let i = -5; i <= 5; i++) put(g, G.sph(), clay('#f0b257', { roughness: 0.7 }), [i * 0.125, 0.09, 0.1], [0.085, 0.1, 0.24]);
}
export function food(kind) { const g = grp(); (FOOD[kind] || FOOD.rice)(g); return g; }
/* 桌上的一盤 */
function serving(kind) {
  if (kind === 'apple') { const g = grp(); plate(g, '#fff', 1.1); [[-0.42, 0.12, 0.2], [0.42, 0.12, 0.2], [0, 0.12, -0.42], [0, 0.72, 0]].forEach((p, i) => { const a = grp(g, p); a.scale.setScalar(0.52); a.rotation.y = i * 1.7; FOOD.apple(a); }); return g; }
  if (kind === 'samosa') { const g = grp(); plate(g, '#fff', 1.15); [[-0.45, 0.1, 0.15, 0.3], [0.45, 0.1, 0.15, -0.3], [0, 0.1, -0.35, 0], [0, 0.55, 0.05, 0.1]].forEach(p => { const a = grp(g, p.slice(0, 3)); a.scale.setScalar(0.6); a.rotation.y = p[3]; samosaOne(a); }); return g; }
  return food(kind);
}

/* ---------- 動物 ---------- */
function animal(o) {
  const g = grp(), S = clay(o.skin), B = clay(o.belly || o.skin), D = clay(o.dark || '#4a3226');
  const body = grp(g, [0, 0.72, 0]); put(body, G.sph(), S, [0, 0, 0], [0.55, 0.62, 0.5]); put(body, G.sph(), B, [0, -0.02, 0.13], [0.42, 0.5, 0.42]);
  [-1, 1].forEach(s => put(g, G.sph(), S, [s * 0.27, 0.13, 0.14], [0.22, 0.14, 0.3]));
  const scarf = clay(o.scarf); put(body, G.tor(0.26), scarf, [0, 0.47, 0.02], [0.36, 0.36, 0.4], [Math.PI / 2, 0, 0]); put(body, G.cone(), scarf, [0.1, 0.27, 0.45], [0.15, 0.34, 0.08], [0.25, 0, Math.PI + 0.2]); put(body, G.sph(), gold(), [0.08, 0.43, 0.46], 0.075);
  const arm = s => { const a = grp(g, [s * 0.46, 1.02, 0.05]); put(a, G.cap(0.13, 0.36), S, [0, -0.25, 0]); put(a, G.sph(), S, [0, -0.5, 0.02], 0.165); a.s = s; return a; };
  const armL = arm(-1), armR = arm(1);
  const head = grp(g, [0, 1.62, 0.02]); put(head, G.sph(), S, [0, 0, 0], o.head || [0.68, 0.6, 0.58]);
  const eyes = [-1, 1].map(s => { const e = grp(head, [s * 0.25, 0.08, 0.5]); put(e, G.sph(), gloss('#ffffff'), [0, 0, 0], [0.15, 0.17, 0.09]); const p = grp(e, [0, 0, 0.055]); put(p, G.sph(), gloss('#1d1428'), [0, 0, 0], [0.105, 0.125, 0.06]); put(p, G.low(), glow('#ffffff', 1.4), [0.035, 0.045, 0.05], 0.032); e.p = p; return e; });
  const brows = [-1, 1].map(s => put(head, G.cap(0.026, 0.13), D, [s * 0.25, 0.33, 0.49], 1, [0, 0, Math.PI / 2]));
  [-1, 1].forEach(s => put(head, G.sph(), clay('#ff8fa6', { transparent: true, opacity: 0.75 }), [s * 0.44, -0.13, 0.4], [0.13, 0.08, 0.06], [0, s * 0.7, 0]));
  const mouth = put(head, G.sph(), clay('#7c1f35'), [0, -0.27, 0.55], [0.13, 0.03, 0.05]);
  const tongue = put(head, G.sph(), clay('#ff7f8f'), [0, -0.31, 0.58], [0.07, 0.02, 0.04]);
  let tail = null, trunk = null;
  const ear = (s, geoK, m, p, sc, r) => { const e = grp(head, [s * p[0], p[1], p[2]]); put(e, geoK, S, [0, 0, 0], sc, r ? [r[0], r[1] * s, r[2] * s] : undefined); if (m) put(e, geoK, clay(m), [0, -0.01, sc[2] * 0.75], [sc[0] * 0.66, sc[1] * 0.66, sc[2] * 0.6], r ? [r[0], r[1] * s, r[2] * s] : undefined); e.s = s; return e; };
  let ears = [];
  const mz = (c, p = [0, -0.17, 0.5], s = [0.29, 0.2, 0.17]) => put(head, G.sph(), clay(c), p, s);
  if (o.kind === 'mouse') { ears = [-1, 1].map(s => ear(s, G.sph(), '#ffb9c9', [0.52, 0.52, -0.02], [0.4, 0.4, 0.09])); mz(o.belly, [0, -0.15, 0.52], [0.2, 0.14, 0.17]); put(head, G.sph(), gloss('#ff6f91'), [0, -0.09, 0.7], [0.075, 0.06, 0.06]); tail = put(g, tube([[0, 0.3, -0.45], [0.35, 0.18, -0.75], [0.75, 0.35, -0.7], [0.95, 0.75, -0.55]], 0.045), clay('#ffb9c9')); }
  if (o.kind === 'cat') { ears = [-1, 1].map(s => ear(s, G.cone(), '#ffd0d8', [0.4, 0.55, 0], [0.25, 0.42, 0.13], [0, 0, -0.28])); mz(o.belly); put(head, G.sph(), gloss('#ff6f91'), [0, -0.07, 0.67], [0.07, 0.05, 0.05]); [-0.17, 0, 0.17].forEach(x => put(head, G.cap(0.035, 0.2), D, [x, 0.5, 0.3], 1, [-0.9, 0, x * 1.2]));
    [-1, 1].forEach(s => [-0.05, 0.06].forEach(y => put(head, G.cap(0.012, 0.36), clay('#fff7ea'), [s * 0.5, -0.17 + y, 0.5], 1, [0, s * 0.4, Math.PI / 2 + s * y * 2.4]))); tail = put(g, tube([[0, 0.35, -0.42], [0.3, 0.4, -0.75], [0.62, 0.8, -0.7], [0.55, 1.25, -0.6], [0.75, 1.45, -0.55]], 0.09), S); }
  if (o.kind === 'dog') { ears = [-1, 1].map(s => ear(s, G.sph(), null, [0.6, 0.22, 0], [0.17, 0.42, 0.24], [0, 0, 0.3])); ears.forEach(e => { e.children[0].material = D; }); mz(o.belly, [0, -0.15, 0.52], [0.32, 0.23, 0.22]); put(head, G.sph(), gloss('#2b1b22'), [0, -0.02, 0.73], [0.11, 0.08, 0.07]); put(head, G.sph(), D, [0.27, 0.12, 0.42], [0.25, 0.25, 0.14]); tail = put(g, G.cap(0.1, 0.36), D, [0, 0.75, -0.58], 1, [-0.8, 0, 0]); }
  if (o.kind === 'monkey') { ears = [-1, 1].map(s => ear(s, G.sph(), o.belly, [0.7, 0.05, -0.02], [0.23, 0.26, 0.1])); put(head, G.sph(), B, [0, 0.07, 0.14], [0.52, 0.42, 0.47]); mz(o.belly, [0, -0.22, 0.42], [0.37, 0.24, 0.25]); [-1, 1].forEach(s => put(head, G.low(), D, [s * 0.05, -0.12, 0.665], 0.022)); [-0.1, 0.05, 0.18].forEach((x, i) => put(head, G.cap(0.05, 0.14), S, [x, 0.63, 0.02], 1, [0, 0, -x * 3])); tail = put(g, tube([[0, 0.35, -0.42], [-0.4, 0.3, -0.8], [-0.9, 0.7, -0.75], [-0.85, 1.25, -0.65], [-0.5, 1.2, -0.62], [-0.55, 0.95, -0.62]], 0.075), S); }
  if (o.kind === 'elephant') {
    ears = [-1, 1].map(s => ear(s, G.sph(), '#f6a9bd', [0.86, 0.05, -0.12], [0.5, 0.56, 0.09], [0, -0.35, 0]));
    trunk = []; for (let i = 0; i < 11; i++) trunk.push(put(head, G.sph(), S, [0, 0, 0], 0.2 - i * 0.0095));
    [-1, 1].forEach(s => put(head, G.cone(), clay('#fffbee'), [s * 0.27, -0.34, 0.5], [0.065, 0.3, 0.065], [Math.PI - 0.7, 0, 0]));
    put(head, geo('cap', () => new THREE.SphereGeometry(1, 40, 20, 0, TAU, 0, 1.02)), clay('#d81b7a'), [0, 0.03, -0.01], [0.71, 0.63, 0.61], [0.12, 0, 0]);
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.12 + i / 8 * 0.76); put(head, G.sph(), gold(), [Math.cos(a) * 0.62, 0.36 - Math.sin(a) * 0.06, Math.sin(a) * 0.5 + 0.02], 0.055); }
    put(head, G.sph(), gloss('#35c9a5'), [0, 0.43, 0.46], [0.1, 0.12, 0.06]); put(head, G.sph(), gold(), [0, 0.68, 0], 0.1);
    mouth.position.set(0, -0.4, 0.46); tongue.position.set(0, -0.43, 0.48); tail = put(g, G.cap(0.04, 0.4), S, [0, 0.55, -0.55], 1, [0.5, 0, 0]);
  }
  const A = { kind: o.kind, g, body, head, armL, armR, eyes, brows, mouth, tongue, ears, tail, trunk, size: o.size, my: mouth.position.y };
  g.traverse(m => { if (m.isMesh) m.userData.pick = { type: 'who', id: o.kind }; });
  return A;
}
function curlTrunk(A, k, t) { /* k 0＝垂下，1＝舉高 */
  let x = 0, y = -0.13, z = 0.55, a = mix(-0.35, 0.25, k);
  A.trunk.forEach((m, i) => { m.position.set(x, y, z); a += mix(i < 6 ? -0.18 : 0.36, 0.24, k); y += Math.sin(a) * 0.145; z += Math.cos(a) * 0.145 * mix(0.8, 1, k); x += Math.sin(t * 1.7 + i * 0.45) * 0.009; });
}

/* ---------- 故事 ---------- */
export const STORY = [
  { k: 'cover' }, { k: 'rice', who: 'mouse', food: 'rice' }, { k: 'apple', who: 'monkey', food: 'apple' }, { k: 'fish', who: 'cat', food: 'fish' },
  { k: 'noodle', who: 'dog', food: 'noodle' }, { k: 'samosa', who: 'elephant', food: 'samosa' }, { k: 'too', who: 'boxy' }, { k: 'end', who: 'boxy' }
];
const CAST = {
  mouse: { kind: 'mouse', skin: '#b9a7d6', belly: '#f3e9ff', dark: '#6d5a8a', scarf: '#ff9d2e', size: 0.62 },
  monkey: { kind: 'monkey', skin: '#9a5b35', belly: '#f3c99a', dark: '#4a2917', scarf: '#1fa38a', size: 0.92 },
  cat: { kind: 'cat', skin: '#f59b3a', belly: '#fff1dc', dark: '#c4681a', scarf: '#3b7de0', size: 0.9 },
  dog: { kind: 'dog', skin: '#f4e1c4', belly: '#fffaf0', dark: '#a2683c', scarf: '#e23d5b', size: 0.96 },
  elephant: { kind: 'elephant', skin: '#8fa9cf', belly: '#c4d5ec', dark: '#5a7198', scarf: '#ffb52e', size: 1.42 }
};
/* 每一頁大家站的地方 [x, z, 轉身]；hero＝這一頁說話的 */
const HOME = { mouse: [-3.1, 2.5, 0.35], monkey: [-4.5, 0.7, 0.45], cat: [3.35, 2.35, -0.35], dog: [4.7, 0.9, -0.5], elephant: [6.1, -1.5, -0.4] };
const HERO = { mouse: [-1.7, 3.0, 0.25], monkey: [-1.5, 2.6, 0.2], cat: [-1.75, 2.7, 0.3], dog: [0, 2.7, 0], elephant: [-2.4, 2.1, 0.3] };
/* 藏起來的小油燈：每一頁一盞 */
const DIYA = [[-5.7, 0, 1.9], [5.75, 0, 1.5], [-6.1, 0, 1.3], [5.7, 0, 2.2], [-5.6, 0, 2.6], [4.0, 0, 3.05], [-6.2, 0, 1.7], [5.6, 0, 2.9]];
/* 桌巾：每一頁露出多少（1＝整塊蓋住） */
const DRAPE = [1, 1, 0.9, 0.8, 0.66, 0.5, 0, 0], ORDER = ['rice', 'apple', 'fish', 'noodle', 'samosa'], TABLE_X = { rice: -2.05, apple: -1.0, fish: 0.15, noodle: 1.25, samosa: 2.2 };
const SAY = 1.25;            /* 進到這一頁幾秒後說話 */
const TOP = 2.72;            /* 桌面的高度 */

export function create(host, cb = {}) {
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; host.appendChild(R.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
  scene.fog = new THREE.Fog('#5a2a66', 24, 52);

  /* 環境光：一個小房間的燈箱，讓黏土有柔和的反光 */
  { const e = new THREE.Scene(), pm = new THREE.PMREMGenerator(R), bx = (c, k, p, s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); e.add(m); };
    bx('#59407a', 0.75, [0, 0, 0], [20, 20, 20]); bx('#ffe2bd', 7, [-4, 8, 4], [6, 0.2, 5]); bx('#ffb27a', 3.2, [9, 2, 2], [0.2, 6, 6]); bx('#9bb4ff', 2.4, [-9, 3, -2], [0.2, 6, 6]); bx('#ffd9a0', 1.6, [0, 2, 9.5], [9, 4, 0.2]);
    scene.environment = pm.fromScene(e, 0.04).texture; pm.dispose(); }
  const hemi = new THREE.HemisphereLight('#ffe9d2', '#6b3a78', 0.85); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe4bd', 2.5); sun.position.set(-6, 12, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 9, bottom: -7, near: 2, far: 34 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 6; scene.add(sun);
  const rim = new THREE.DirectionalLight('#8fa2ff', 1.1); rim.position.set(7, 6, -9); scene.add(rim);
  const warm = new THREE.PointLight('#ff9a3d', 14, 13, 1.8); warm.position.set(0, 1.2, 5.2); scene.add(warm);

  /* 天空 */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { k: { value: 0 } },
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;uniform float k;void main(){float h=p.y;vec3 a=vec3(.98,.55,.33),b=vec3(.62,.22,.45),c=vec3(.13,.07,.27);vec3 q=mix(a,b,smoothstep(-.03,.16,h));q=mix(q,c,smoothstep(.1,.5,h));q=mix(q,q*vec3(.28,.24,.45),k);gl_FragColor=vec4(pow(q,vec3(1.12)),1.);}' })); scene.add(sky);
  { const n = 240, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = rnd() * TAU, h = 0.2 + rnd() * 0.75, q = Math.sqrt(1 - h * h); a.set([Math.cos(u) * q * 55, h * 55, Math.sin(u) * q * 55], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffeccc', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.8, fog: false }))); }

  /* 光暈的貼圖 */
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const shine = (parent, color, s, p, o = 0.8) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.position.set(...p); m.scale.setScalar(s); parent.add(m); return m; };

  /* 書：桌面、封皮、書頁、曼荼羅圖案 */
  const set = grp(scene);
  { const t = put(set, new THREE.CircleGeometry(46, 64), new THREE.MeshStandardMaterial({ color: '#48204f', roughness: 0.9 }), [0, -0.86, 0], 1, [-Math.PI / 2, 0, 0]); t.castShadow = false; }
  put(set, rbox(17.2, 0.3, 11, 0.13), clay('#8e1539'), [0, -0.82, 0]);
  const W = 8.1, DEP = 10.2;
  function pageTex(side) {
    const w = 1024, h = 1290, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.fillStyle = '#fff3da'; x.fillRect(0, 0, w, h);
    const e = side < 0 ? w : 0, g = x.createLinearGradient(e, 0, e + side * w * 0.16, 0); g.addColorStop(0, 'rgba(140,80,40,.42)'); g.addColorStop(1, 'rgba(140,80,40,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.save(); x.translate(e, h * 0.55); const P = ['#e23d5b', '#ff9d2e', '#8a3fd1', '#1fa38a', '#f2b632'];
    for (let r = 0; r < 7; r++) { const n = 12 + r * 6, rad = 150 + r * 92; for (let i = 0; i < n; i++) { x.save(); x.rotate(i / n * TAU + (r % 2) * Math.PI / n); x.translate(rad, 0); x.globalAlpha = 0.3 - r * 0.022; x.fillStyle = P[(r + (i % 2)) % 5]; x.beginPath(); x.ellipse(0, 0, 40, 17 + r * 1.2, 0, 0, TAU); x.fill(); x.restore(); } x.globalAlpha = 0.24; x.strokeStyle = P[r % 5]; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, rad + 47, 0, TAU); x.stroke(); }
    x.restore(); x.globalAlpha = 0.75; x.strokeStyle = '#d9992a'; x.lineWidth = 6; x.strokeRect(side < 0 ? 34 : -20, 34, w - 14, h - 68); x.lineWidth = 2; x.strokeRect(side < 0 ? 50 : -20, 50, w - 30, h - 100);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  const TL = pageTex(-1), TR = pageTex(1), paper = m => new THREE.MeshStandardMaterial({ map: m, roughness: 0.88, side: THREE.DoubleSide });
  const curve = u => 0.0 - 0.34 * Math.exp(-u * 1.9) + 0.02; /* 靠近書脊的地方凹下去一點 */
  [-1, 1].forEach(s => { const g = new THREE.PlaneGeometry(W, DEP, 40, 1); g.rotateX(-Math.PI / 2); g.translate(s * W / 2, 0, 0); const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, curve(Math.abs(a.getX(i)))); g.computeVertexNormals(); const m = new THREE.Mesh(g, paper(s < 0 ? TL : TR)); m.receiveShadow = true; set.add(m);
    for (let i = 1; i <= 5; i++) put(set, rbox(W, 0.09, DEP - 0.02, 0.03), clay(i % 2 ? '#f3dfba' : '#fff0d2', { bumpScale: 0 }), [s * (W / 2 + 0.02 * i), -0.03 - i * 0.095, 0]); });
  /* 翻的那一張紙 */
  const LN = 36, leafG = new THREE.PlaneGeometry(W, DEP, LN, 1); leafG.rotateX(-Math.PI / 2); const leaf = new THREE.Mesh(leafG, paper(TR)); leaf.castShadow = true; leaf.visible = false; set.add(leaf);
  function bendLeaf(k) { /* k 0→1：從右翻到左 */
    const a = leafG.attributes.position, base = Math.PI * smooth(k), bend = Math.sin(k * Math.PI) * 1.15;
    for (let j = 0; j < 2; j++) { let x = 0, y = 0.02, L = W / LN; for (let i = 0; i <= LN; i++) { const n = j * (LN + 1) + i; a.setX(n, x); a.setY(n, Math.max(0.03, y)); const th = base - bend * (1 - i / LN) * 0.5 + bend * (i / LN) * 0.42 * (k < 0.5 ? -1 : 0.4); x += Math.cos(th) * L; y += Math.sin(th) * L; } }
    a.needsUpdate = true; leafG.computeVertexNormals();
  }

  /* 後面的拱門、燈串、金盞花 */
  const bg = grp(scene); const bulbs = [], bulbAt = [];
  { const arch = geo('arch', () => { const s = new THREE.Shape(); s.moveTo(-1.55, 0); s.lineTo(1.55, 0); s.lineTo(1.55, 5.3); s.lineTo(-1.55, 5.3); s.closePath(); const h = new THREE.Path(); h.moveTo(-1.02, 0.02); h.lineTo(-1.02, 2.6); h.bezierCurveTo(-1.25, 3.5, -0.4, 3.75, 0, 4.55); h.bezierCurveTo(0.4, 3.75, 1.25, 3.5, 1.02, 2.6); h.lineTo(1.02, 0.02); h.closePath(); s.holes.push(h); return new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 18 }); });
    for (let i = -4; i <= 4; i++) { const a = i * 0.225, r = 14.5, p = grp(bg, [Math.sin(a) * r, -0.8, 5.2 - Math.cos(a) * r]); p.rotation.y = -a; put(p, arch, clay('#a13a63', { bumpScale: 2 })); put(p, rbox(3.4, 0.36, 0.95, 0.12), clay('#f0a94a'), [0, 5.3, 0.25]);
      [-1.05, 0, 1.05].forEach(x => put(p, G.sph(), clay('#ffcf6b'), [x, 5.85, 0.25], [0.26, 0.34, 0.26])); const b = put(p, new THREE.PlaneGeometry(2.6, 4.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 2 ? '#ffb350' : '#ff8d4a').multiplyScalar(0.95), fog: false }), [0, 2.4, -0.06]); b.castShadow = false; shine(p, '#ffb04a', 6.5, [0, 2.5, 0.7], 0.34); }
    const pts = []; [[-9.5, 6.6, 9.5, 6.6, 1.5, -6.4], [-10, 7.9, 10, 7.9, 2.0, -7.2]].forEach(([x0, y0, x1, y1, d, z]) => { for (let k = 0; k < 4; k++) { const a = mix(x0, x1, k / 4), b = mix(x0, x1, (k + 1) / 4), w = []; for (let i = 0; i <= 14; i++) { const u = i / 14, x = mix(a, b, u), y = mix(y0, y1, u) - d * 4 * u * (1 - u) * 0.5; w.push([x, y, z]); if (i && i < 14) pts.push([x, y - 0.13, z]); } put(bg, tube(w, 0.022, 40), clay('#3c1c44')).castShadow = false; } });
    const COL = ['#ffd257', '#ff6f91', '#6be3c0', '#ff9b3d', '#b58cff']; COL.forEach((c, ci) => { const l = pts.filter((_, i) => i % 5 === ci), im = new THREE.InstancedMesh(G.low(), new THREE.MeshBasicMaterial({ color: c, fog: false }), l.length), d = new THREE.Object3D(); l.forEach((p, i) => { d.position.set(...p); d.scale.set(0.1, 0.13, 0.1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); bg.add(im); const sp = l.map(p => shine(bg, c, 0.8, p, 0.55)); bulbs.push({ im, sp, c: new THREE.Color(c) }); });
    const n = 230, fl = new THREE.InstancedMesh(geo('mari', () => new THREE.IcosahedronGeometry(1, 1)), clay('#ffffff', { roughness: 0.8 }), n), d = new THREE.Object3D(), c = new THREE.Color(); let i = 0;
    for (let s = 0; s < 5 && i < n; s++) for (let k = 0; k < 46 && i < n; k++, i++) { const u = k / 45, x = -9 + s * 3.6 + u * 3.6; d.position.set(x, 5.25 - 4 * u * (1 - u) * 0.95, -6.9 + Math.abs(x) * 0.02); d.rotation.set(k, k * 2, 0); d.scale.setScalar(0.125 + 0.03 * (k % 3)); d.updateMatrix(); fl.setMatrixAt(i, d.matrix); fl.setColorAt(i, c.set(['#ff9a1f', '#ffc42e', '#f7641c'][k % 3])); } bg.add(fl); }

  /* 立體書裡會折起來的東西都放在 pop */
  const pop = grp(scene);

  /* ---------- Boxy（大家以為是桌子） ---------- */
  const boxy = grp(pop, [0, 0, -1.35]), bx = grp(boxy);
  const P = clay('#8f5cf7'), PD = clay('#6b34dc'), M = clay('#3fe0ad'), MD = clay('#17a97e');
  [-1, 1].forEach(s => put(bx, G.sph(), PD, [s * 1.55, 0.17, 0.75], [0.52, 0.24, 0.62]));
  put(bx, rbox(6, 2.05, 2.75, 0.3), P, [0, 0.2, 0]);
  const mouthIn = put(bx, rbox(5.3, 0.2, 2.2, 0.08), clay('#4a1f9c'), [0, 2.12, 0]);
  const lid = grp(bx, [0, 2.16, -1.36]);
  const lidIn = grp(lid, [0, 0, 1.36]); put(lidIn, rbox(6.3, 0.52, 3.02, 0.2), M); put(lidIn, rbox(6.36, 0.13, 3.08, 0.05), MD, [0, 0.0, 0]);
  const earB = [-1, 1].map(s => { const e = grp(lidIn, [s * 2.25, 0.42, -0.55]); put(e, G.cone(), M, [0, 0.5, 0], [0.72, 1.25, 0.42], [0, 0, -s * 0.2]); put(e, G.cone(), clay('#ffe3f2'), [s * 0.02, 0.42, 0.2], [0.42, 0.8, 0.27], [0, 0, -s * 0.2]); e.s = s; return e; });
  const crest = put(lidIn, new THREE.CircleGeometry(0.42, 48), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.5 }), [0, 0.3, 1.56]); put(lidIn, G.tor(0.09), MD, [0, 0.3, 1.55], 0.43);
  new THREE.TextureLoader().load('crest.webp', t => { t.colorSpace = THREE.SRGBColorSpace; crest.material.map = t; crest.material.needsUpdate = true; });
  const chop = grp(lidIn, [2.95, 0.3, -0.8]); [0, 0.24].forEach((x, i) => { put(chop, G.cyl(), clay('#c98a4b'), [x + 0.42, 0.85, 0], [0.07, 2, 0.07], [0, 0, -0.42 - i * 0.1]); put(chop, G.cyl(), gloss('#e0405a'), [x + 0.78 + i * 0.09, 1.62, 0], [0.078, 0.34, 0.078], [0, 0, -0.42 - i * 0.1]); });
  const Z = 1.4, bEyes = [-1, 1].map(s => { const e = grp(bx, [s * 1.02, 1.5, Z]); const open = grp(e); put(open, G.sph(), gloss('#fff'), [0, 0, 0], [0.4, 0.46, 0.13]); const p = grp(open, [0, 0, 0.08]); put(p, G.sph(), gloss('#1b1028'), [0, 0, 0], [0.28, 0.34, 0.09]); put(p, G.sph(), glow('#fff', 1.3), [0.09, 0.13, 0.08], [0.09, 0.1, 0.03]); put(p, G.sph(), glow('#fff', 1.2), [-0.09, -0.12, 0.08], 0.04); const shut = put(e, G.tor(0.16, Math.PI), clay('#33146e'), [0, 0.02, 0.05], 0.3, [0, 0, Math.PI]); e.open = open; e.p = p; e.shut = shut; return e; });
  [-1, 1].forEach(s => put(bx, G.sph(), clay('#ff8fc0'), [s * 1.75, 1.02, Z - 0.02], [0.32, 0.18, 0.07]));
  const bSmile = put(bx, G.tor(0.17, Math.PI), clay('#33146e'), [0, 1.0, Z + 0.03], [0.32, 0.26, 0.3], [0, 0, Math.PI]);
  const bMouth = grp(bx, [0, 0.93, Z]); put(bMouth, G.sph(), clay('#4a0f2e'), [0, 0, 0], [0.62, 0.5, 0.11]); put(bMouth, G.sph(), clay('#ff7a95'), [0, -0.24, 0.06], [0.4, 0.2, 0.08]); [-0.2, 0.2].forEach(x => put(bMouth, G.sph(), gloss('#fff'), [x, 0.34, 0.08], [0.15, 0.13, 0.05]));
  const whisk = [-1, 1].map(s => { const w = grp(bx, [s * 2.42, 1.1, Z]); [-0.16, 0.1].forEach(y => put(w, G.cap(0.026, 0.72), clay('#33146e'), [s * 0.16, y, 0.02], 1, [0, 0, Math.PI / 2 + s * y * 1.4])); return w; });
  const bArm = [-1, 1].map(s => { const a = grp(bx, [s * 2.95, 1.45, 0.35]); put(a, G.cap(0.24, 0.85), clay('#ad82ff'), [s * 0.5, 0, 0], 1, [0, 0, Math.PI / 2]); put(a, G.sph(), clay('#fff6e9'), [s * 1.15, 0, 0], 0.34); a.s = s; return a; });
  bx.traverse(m => { if (m.isMesh) m.userData.pick = { type: 'boxy' }; });
  /* 桌巾 */
  const cloth = grp(boxy), CR = clay('#d81b4f', { side: THREE.DoubleSide, roughness: 0.8 }), top = grp(cloth, [0, 0, 0]); put(top, rbox(6.62, 0.11, 3.36, 0.05), CR, [0, 2.63, 0]);
  const bumps = [-1, 1].map(s => put(cloth, G.sph(), CR, [s * 2.25, 2.7, -0.55], [0.8, 0.95, 0.5]));
  function drapePanel(w, p, ry) {
    const d = grp(cloth, p); d.rotation.y = ry; const n = Math.round(w / 0.82), sw = w / n, H = 2.36, s = new THREE.Shape(); s.moveTo(-w / 2, 0); const edge = [];
    s.lineTo(-w / 2, -H); for (let i = 0; i < n; i++) { const x = -w / 2 + i * sw; for (let j = 1; j <= 10; j++) { const u = j / 10; s.lineTo(x + u * sw, -H - Math.sin(u * Math.PI) * 0.2); } } s.lineTo(w / 2, 0); s.closePath();
    /* 直接做一片有皺褶的布 */
    const g = new THREE.PlaneGeometry(1, 1, 110, 14), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) + 0.5, v = 0.5 - a.getY(i), sc = Math.abs(Math.sin(u * n * Math.PI)); a.setXYZ(i, (u - 0.5) * w, -v * (H + sc * 0.2), Math.sin(u * n * TAU) * 0.075 * v + 0.05 * v); if (i % 111 === 0) { } } g.computeVertexNormals();
    const inner = grp(d); put(inner, g, CR); for (let i = 0; i <= 110; i++) { const u = i / 110, sc = Math.abs(Math.sin(u * n * Math.PI)); edge.push([(u - 0.5) * w, -(H + sc * 0.2), Math.sin(u * n * TAU) * 0.075 + 0.06]); }
    put(inner, tube(edge, 0.05, 200), gold()); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * sw; put(inner, G.sph(), clay('#ffc42e'), [x, -H - 0.3, 0.07], [0.1, 0.1, 0.1]); const q = grp(inner, [x, -H * 0.62, 0.1]); for (let k = 0; k < 6; k++) put(q, G.low(), clay('#ffc42e'), [Math.cos(k / 6 * TAU) * 0.13, Math.sin(k / 6 * TAU) * 0.13, 0], [0.065, 0.065, 0.03]); put(q, G.low(), clay('#35c9a5'), [0, 0, 0.01], [0.075, 0.075, 0.04]); }
    d.inner = inner; return d;
  }
  const dr = [drapePanel(6.6, [0, 2.7, 1.66], 0), drapePanel(3.32, [3.3, 2.7, 0], Math.PI / 2), drapePanel(3.32, [-3.3, 2.7, 0], -Math.PI / 2)];
  cloth.traverse(m => { if (m.isMesh) m.userData.pick = { type: 'cloth' }; });

  /* ---------- 動物、食物 ---------- */
  const A = {}; Object.keys(CAST).forEach(k => { A[k] = animal(CAST[k]); pop.add(A[k].g); });
  const onTable = {}; ORDER.forEach(k => { const f = serving(k); f.scale.setScalar(k === 'fish' ? 0.42 : 0.46); f.position.set(TABLE_X[k], TOP, -0.85 + (ORDER.indexOf(k) % 2) * -0.35); pop.add(f); onTable[k] = f; f.traverse(m => { if (m.isMesh) m.userData.pick = { type: 'food', id: k }; }); });
  const big = {}; /* 變大的那一份 */
  const tagFood = (g, id) => g.traverse(m => { if (m.isMesh) m.userData.pick = { type: 'food', id }; });
  big.rice = food('rice'); big.fish = food('fish'); big.noodle = food('noodle'); ['rice', 'fish', 'noodle'].forEach(k => { pop.add(big[k]); tagFood(big[k], k); });
  big.fish.children[0].visible = false;
  big.apple = []; for (let i = 0; i < 9; i++) { const a = grp(pop); FOOD.apple(a, i % 3 === 1 ? '#f04a3a' : '#e2262f'); big.apple.push(a); tagFood(a, 'apple'); }
  big.samosa = []; for (let i = 0; i < 10; i++) { const a = grp(pop); samosaOne(a); big.samosa.push(a); tagFood(a, 'samosa'); }
  /* 掛在狗狗身上的麵 */
  const wig = grp(A.dog.head, [0, 0.5, 0]); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, front = Math.sin(a) > 0.5, l = front ? 0.2 : 0.95 + (i % 4) * 0.2, r = 0.62; put(wig, tube([[Math.cos(a) * 0.1, 0.18, Math.sin(a) * 0.1], [Math.cos(a) * 0.42, 0.17, Math.sin(a) * 0.38], [Math.cos(a) * r, -0.12, Math.sin(a) * r * 0.92], [Math.cos(a + 0.12) * (r + 0.05), -0.12 - l * 0.55, Math.sin(a + 0.12) * r], [Math.cos(a - 0.1) * (r + 0.02), -0.12 - l, Math.sin(a - 0.1) * r]], 0.052, 34), gloss('#ffd56b', { roughness: 0.35 })); }
  tagFood(wig, 'noodle');
  /* 餵 Boxy 的食物 */
  const flyers = [], bits = [];
  /* 小油燈 */
  const diya = grp(pop); { const c = clay('#c65a2a'); put(diya, geo('diya', () => lathe([[0, 0], [0.24, 0], [0.42, 0.15], [0.46, 0.3], [0.4, 0.3], [0.3, 0.15], [0, 0.1]])), c); put(diya, G.sph(), c, [0.42, 0.25, 0], [0.18, 0.07, 0.12]); [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => put(diya, G.low(), gold(), [Math.cos(i / 8 * TAU) * 0.44, 0.24, Math.sin(i / 8 * TAU) * 0.44], 0.045)); }
  const flame = grp(diya, [0.3, 0.32, 0]); put(flame, G.sph(), glow('#ffb52e', 1.7), [0, 0.17, 0], [0.09, 0.2, 0.09]).castShadow = false; put(flame, G.sph(), glow('#fff3c0', 1.8), [0, 0.12, 0.02], [0.05, 0.1, 0.08]).castShadow = false; const flameHalo = shine(flame, '#ffab3a', 2.6, [0, 0.2, 0], 0.85);
  const hit = put(diya, G.low(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), [0, 0.3, 0], 0.62); hit.castShadow = false; diya.traverse(m => { if (m.isMesh) m.userData.pick = { type: 'diya' }; });
  /* 煙火 */
  const FW = []; for (let i = 0; i < 6; i++) { const n = 90, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const d = []; for (let j = 0; j < n; j++) { const h = 1 - 2 * (j + 0.5) / n, q = Math.sqrt(1 - h * h), a = j * 2.39996; d.push([Math.cos(a) * q, h, Math.sin(a) * q]); } const m = new THREE.Points(g, new THREE.PointsMaterial({ map: halo, color: ['#ffd257', '#ff6f91', '#6be3c0', '#ff9b3d', '#b58cff', '#8fd3ff'][i], size: 0.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.visible = false; m.frustumCulled = false; scene.add(m); FW.push({ m, d, t0: -9, p: [0, 0, 0] }); }

  /* ---------- 狀態 ---------- */
  const S = { page: 0, t: 0, time: 0, phase: 'in', pt: 0, next: 0, dir: 1, lit: {}, fed: [], feedT: -9, party: -9, yaw: 0, pitch: 0, vyaw: 0, taps: {}, events: {}, talkT: -9, hint: false, frames: 0, manual: false };
  const talkers = {};
  function lookAt(a, x, y) { a.eyes.forEach(e => e.p.position.set(clamp(x, -1, 1) * 0.045, clamp(y, -1, 1) * 0.05, 0.055)); }
  function pose(a, o) {
    /* o: x z ry s(大小) up(折起 0-1) hop arm(L,R) mouth wow look [x,y] tilt */
    const s = a.size * (o.s || 1), up = o.up == null ? 1 : o.up; a.g.visible = up > 0.01; a.g.position.set(o.x, (o.y || 0) + (o.hop || 0), o.z); a.g.rotation.set(-(1 - up) * 1.4, o.ry || 0, o.tilt || 0);
    const br = Math.sin(S.time * 2.4 + a.size * 9) * 0.014, sq = o.sq || 0; a.g.scale.set(s * (1 + sq * 0.5 - br), s * Math.max(0.02, up) * (1 - sq + br * 1.4), s * (1 + sq * 0.5 - br));
    a.armL.rotation.set(o.armX || 0, 0, -(o.arm ? o.arm[0] : 0.28)); a.armR.rotation.set(o.armX || 0, 0, o.arm ? o.arm[1] : 0.28);
    const m = o.mouth || 0, w = o.wow || 0; a.mouth.scale.set(mix(0.13, 0.17, m) * (1 - w * 0.25), 0.028 + m * 0.13, 0.055); a.tongue.scale.set(0.09 * m + 0.001, 0.05 * m + 0.001, 0.04); a.mouth.position.y = a.my - m * 0.035; a.tongue.position.y = a.my - 0.085 * m - 0.02;
    const bl = ((S.time + a.size * 7) % 3.7) < 0.13 && w < 0.3 ? 0.08 : 1; a.eyes.forEach(e => e.scale.set(1 + w * 0.38, (1 + w * 0.42) * bl, 1)); a.brows.forEach((b, i) => { b.position.y = 0.33 + w * 0.12; b.rotation.z = Math.PI / 2 + (i ? -1 : 1) * (0.12 + w * 0.2); });
    a.head.rotation.set((o.nod || 0), o.turn || 0, Math.sin(S.time * 1.3 + a.size * 5) * 0.03 + (o.roll || 0)); lookAt(a, o.look ? o.look[0] : 0, o.look ? o.look[1] : 0);
    a.ears.forEach(e => { e.rotation.z = e.s * (w * -0.12 + Math.sin(S.time * 2 + a.size * 4) * 0.03); e.rotation.y = a.kind === 'elephant' ? e.s * (Math.sin(S.time * 1.8) * 0.16 + w * 0.3) : 0; });
    if (a.tail) a.tail.rotation.y = Math.sin(S.time * (a.kind === 'dog' ? 9 : 2.2)) * (a.kind === 'dog' ? 0.5 : 0.16);
    if (a.trunk) curlTrunk(a, o.trunk || 0, S.time);
  }
  /* 說話時嘴巴的開合 */
  const mouthAt = (t, at, dur = 1.15) => { const k = t - at; return k < 0 || k > dur ? 0 : clamp(0.25 + 0.75 * Math.abs(Math.sin(k * 11.5)) * (1 - smooth((k - dur + 0.2) / 0.2))); };
  const jump = (t, at, h = 0.55, d = 0.5) => { const k = (t - at) / d; return k < 0 || k > 1 ? 0 : 4 * h * k * (1 - k); };
  const popUp = (t, i) => RM ? clamp(t / 0.2) : spring(seg(t, 0.05 + i * 0.09, 1.05));

  function play(p, t) {
    const st = STORY[p], hero = st.who, eatAt = SAY + 1.35, wowAt = eatAt + 0.75, T = S.time;
    const talk = Math.max(mouthAt(t, SAY), mouthAt(T, S.talkT));
    const pu = popUp(t, 0);
    /* --- Boxy／桌子 --- */
    const reveal = p === 6 ? seg(t, 1.7, 0.7) : p === 7 ? 1 : 0, rumble = (p === 5 ? smooth(seg(t, 5.2, 0.4)) * (1 - smooth(seg(t, 7.4, 0.5))) : p === 6 ? 1 - smooth(seg(t, 1.6, 0.3)) : 0) * (RM ? 0 : 1);
    boxy.scale.set(1, Math.max(0.02, pu), 1); boxy.position.x = rumble * Math.sin(T * 47) * 0.045; boxy.position.y = rumble * Math.abs(Math.sin(T * 31)) * 0.05; boxy.rotation.z = rumble * Math.sin(T * 39) * 0.008;
    const bigK = p === 6 ? 1 + 0.2 * spring(seg(t, 1.95, 1.1)) : p === 7 ? 1.08 : 1, breathe = 1 + Math.sin(T * 1.6) * 0.008 * (p > 1 ? 1 : 0.4), hopB = p === 6 ? jump(t, 2.0, 0.9, 0.55) : 0;
    bx.scale.set(bigK * (2 - breathe), bigK * breathe, bigK); bx.position.y = hopB;
    cloth.visible = reveal < 1 && p < 7; cloth.position.set(0, reveal * reveal * 9, -reveal * 5); cloth.rotation.set(-reveal * 1.6, reveal * 0.7, reveal * 0.8);
    const dk = Math.max(0.02, DRAPE[p]), sway = Math.sin(T * 1.6) * 0.01 + rumble * 0.04 * Math.sin(T * 40); dr.forEach((d, i) => { d.inner.scale.y = clamp((i ? Math.max(dk, 0.75) : dk) + sway, 0.02, 1.05); d.inner.rotation.x = -sway * 1.4; });
    const tap = S.taps.cloth ? Math.max(0, 1 - (T - S.taps.cloth) / 1.1) : 0; if (tap && cloth.visible) dr[0].inner.scale.y *= 1 - 0.12 * Math.sin(tap * Math.PI);
    bumps.forEach((b, i) => { b.visible = p < 3; }); earB.forEach((e, i) => { e.visible = p >= 3; e.scale.setScalar(p < 6 ? 0.72 : 1); const tw = ((T + i * 1.7) % 2.9); e.rotation.z = (tw < 0.25 ? Math.sin(tw / 0.25 * TAU) * 0.13 : 0) * (p >= 3 ? 1 : 0); });
    chop.visible = p >= 6; const awake = p >= 6 ? smooth(seg(t, p === 6 ? 2.1 : 0, 0.15)) : 0, peek = p === 5 ? smooth(seg(t, 5.7, 0.15)) * (1 - smooth(seg(t, 8.6, 0.15))) : 0; const bb = awake > 0.5 && (T % 4.3) < 0.14 ? 0.1 : 1;
    bEyes.forEach((e, i) => { const o = Math.max(awake, peek * (i ? 1 : 0.9)); e.open.visible = o > 0.05; e.open.scale.set(1 + 0.12 * (p === 6 ? 1 - seg(t, 2.4, 1.2) : 0), Math.max(0.02, o * bb), 1); e.shut.visible = o <= 0.05; e.p.position.set(peek ? Math.sin(T * 1.9) * 0.11 : Math.sin(T * 0.7) * 0.05, p === 7 ? -0.04 : 0, 0.08); });
    const fedK = T - S.feedT, chew = p === 7 && fedK > 0.75 && fedK < 1.7 ? Math.abs(Math.sin((fedK - 0.75) * 13)) : null;
    const say6 = p === 6 ? mouthAt(t, 2.45, 1.4) : 0, bm = p === 6 ? Math.max(say6, talk, seg(t, 2.3, 0.2) * 0.35) : p === 7 ? (chew != null ? chew * 0.5 : Math.max(0.55 + 0.1 * Math.sin(T * 3), mouthAt(T, S.talkT))) : 0;
    bMouth.visible = bm > 0.02; bMouth.scale.set(0.8 + bm * 0.35, 0.15 + bm, 1); bSmile.visible = !bMouth.visible;
    lid.rotation.x = p === 7 ? -(0.16 + 0.03 * Math.sin(T * 2.2)) * (chew != null ? 0.3 : 1) - (fedK > 0.2 && fedK < 0.8 ? 0.5 : 0) : p === 6 ? -0.25 * say6 : 0;
    bArm.forEach(a => { a.visible = p >= 6; const k = p === 6 ? spring(seg(t, 2.05, 0.8)) : p === 7 ? 1 : 0; a.scale.setScalar(Math.max(0.01, k)); a.rotation.z = a.s * (p === 6 ? 0.55 + Math.sin(T * 9) * 0.12 * (1 - seg(t, 4, 1)) : S.party > 0 && T - S.party < 9 ? 0.7 + Math.sin(T * 8) * 0.3 : 0.12 + Math.sin(T * 2) * 0.08); });
    whisk.forEach((w, i) => { w.rotation.z = Math.sin(T * 2.4 + i) * 0.05; w.visible = p > 4; });
    /* --- 桌上還剩下的食物：拿走了就不會再出現 --- */
    ORDER.forEach((k, i) => { const f = onTable[k], taken = p > i + 1 || (p === i + 1 && t > SAY + 0.9); f.visible = p < 6 && !taken; const u = popUp(t, 1 + i * 0.5); f.scale.setScalar((k === 'fish' ? 0.42 : 0.46) * Math.max(0.01, u) * (p === 0 ? 1.12 : 1)); f.position.y = TOP + rumble * Math.abs(Math.sin(T * 29 + i)) * 0.12; });
    /* --- 動物 --- */
    const fright = p === 6 ? seg(t, 2.0, 0.25) : 0, happy = p === 7;
    Object.keys(A).forEach((k, i) => {
      const a = A[k], isH = k === hero, h = isH ? HERO[k] : HOME[k], wow = p >= 1 && p <= 5 && !isH ? smooth(seg(t, wowAt - 0.2, 0.2)) * (1 - smooth(seg(t, wowAt + 2.4, 0.5))) : 0;
      const tp = S.taps[k] ? jump(T, S.taps[k], 0.5, 0.5) : 0;
      const dx = isH ? 0 : ((p >= 1 && p <= 5 ? HERO[hero][0] + 1.2 : 0) - h[0]) * 0.16;
      const o = { x: h[0], z: h[1], ry: h[2], up: popUp(t, i + 1), hop: tp + (p === 6 ? jump(t, 2.0 + i * 0.05, 1.6, 0.75) : jump(t, wowAt + i * 0.05, wow ? 0.45 : 0, 0.42)), wow: Math.max(wow, fright), look: [clamp(dx, -1, 1), 0.1], turn: clamp(dx * 0.5, -0.5, 0.5), mouth: Math.max(wow * 0.75, fright * 0.9, T - (talkers[k] || -9) < 1.2 ? mouthAt(T, talkers[k]) : 0) };
      if (p === 0) { o.arm = [2.3 + Math.sin(T * 5 + i) * 0.22, 0.5]; o.mouth = 0.4; }
      if (rumble > 0.1 && p === 5) { o.look = [clamp(-h[0] * 0.3, -1, 1), 0.2]; o.wow = Math.max(o.wow, rumble); o.mouth = Math.max(o.mouth, 0.3); }
      if (p === 6) { const run = smooth(seg(t, 2.05, 0.7)); o.x = h[0] * mix(1, 1.12, run); if (k === 'mouse') o.x = mix(h[0], -4.1, run); if (k === 'cat') o.x = mix(h[0], 4.4, run); o.z = h[1] + run * 0.25; o.arm = [mix(0.3, 2.6 + Math.sin(T * 14) * 0.12, fright), mix(0.3, 2.6 + Math.sin(T * 14 + 1) * 0.12, fright)]; o.ry = h[2] * mix(1, 0.4, run); o.turn = h[0] < 0 ? 0.55 : -0.55; o.trunk = fright; }
      if (happy) { const P2 = { mouse: [-3.35, 2.75, 0.45], monkey: [-5.0, 1.0, 0.5], cat: [3.5, 2.7, -0.45], dog: [5.1, 1.2, -0.5], elephant: [6.5, -1.4, -0.4] }[k]; const party = S.party > 0 && T - S.party < 9; o.x = P2[0]; o.z = P2[1]; o.ry = P2[2]; o.hop = tp + (party ? Math.abs(Math.sin(T * 5 + i)) * 0.4 : Math.abs(Math.sin(T * 2.2 + i * 1.3)) * 0.05); o.arm = party ? [2.5 + Math.sin(T * 9) * 0.3, 2.5 + Math.sin(T * 9 + 1) * 0.3] : [0.4, 1.0 + Math.sin(T * 3 + i) * 0.1]; o.mouth = Math.max(o.mouth, party ? 0.75 : 0.35); o.trunk = 0.6; o.turn = h[0] < 0 ? 0.35 : -0.35; }
      if (isH) heroMove(k, o, t, talk, eatAt);
      pose(a, o);
    });
    /* --- 變大的食物 --- */
    const g0 = seg(t, SAY + 0.9, 0.55), g1 = spring(seg(t, eatAt, 1.0));
    const from = (id, to, arc = 2.2) => { const f = onTable[id].position, k = smooth(g0); return [mix(f.x, to[0], k), mix(TOP, to[1], k) + 4 * arc * k * (1 - k) * 0.5, mix(f.z, to[2], k)]; };
    big.rice.visible = p === 1 && t > SAY + 0.9; if (big.rice.visible) { big.rice.position.set(...from('rice', [1.35, 0, 2.7])); big.rice.scale.setScalar(mix(0.46, 1.95, g1)); big.rice.rotation.y = g0 * TAU; }
    big.apple.forEach((a, i) => { const at = SAY + 0.9 + i * 0.17, k = seg(t, at, 0.5); a.visible = p === 2 && t > at; if (!a.visible) return; const col = i % 3, row = Math.floor(i / 3), tx = i < 4 ? 0.35 + i * 0.92 : i < 7 ? 0.81 + (i - 4) * 0.92 : i < 9 ? 1.27 + (i - 7) * 0.92 : 0, ty = i < 4 ? 0 : i < 7 ? 0.74 : 1.48; const y = mix(7.5 + row, ty, k * k); const land = t - at - 0.5, sq = land > 0 && land < 0.3 ? Math.sin(land / 0.3 * Math.PI) * 0.16 : 0; a.position.set(tx, y, 2.75 + (i % 2) * 0.05); a.scale.set(0.58 * (1 + sq * 0.5), 0.58 * (1 - sq), 0.58 * (1 + sq * 0.5)); a.rotation.set(0, i * 1.9, (1 - k) * 2); });
    big.fish.visible = p === 3 && t > SAY + 0.9; if (big.fish.visible) { const w = Math.sin(T * 9); big.fish.position.set(...from('fish', [1.25, 0.55, 2.9])); big.fish.position.y += g1 * 0.22 + Math.abs(w) * 0.1 * g1; big.fish.scale.setScalar(mix(0.42, 2.3, g1)); big.fish.rotation.set(0, mix(0, Math.PI, 0), w * 0.055 * g1); big.fish.fish.tail.rotation.y = Math.sin(T * 13) * 0.55; }
    big.noodle.visible = p === 4 && t > SAY + 0.9; if (big.noodle.visible) { const fl = smooth(seg(t, eatAt + 0.1, 0.5)); big.noodle.position.set(...from('noodle', [2.15, 0, 2.95])); big.noodle.scale.setScalar(mix(0.46, 1.3, g1)); big.noodle.rotation.set(0, 0, -Math.sin(fl * Math.PI) * 0.7); }
    wig.visible = p === 4 && t > eatAt + 0.35; if (wig.visible) { const k = back(seg(t, eatAt + 0.35, 0.5)); wig.scale.set(k, k, k); wig.rotation.set(Math.sin(T * 3) * 0.03, Math.sin(T * 6) * 0.09, Math.sin(T * 4.4) * 0.04); }
    big.samosa.forEach((a, i) => { const at = SAY + 0.9 + i * 0.12, k = smooth(seg(t, at, 0.75)); a.visible = p === 5 && t > at; if (!a.visible) return; const tx = i < 4 ? 0.2 + i * 1.02 : i < 7 ? 0.71 + (i - 4) * 1.02 : i < 9 ? 1.22 + (i - 7) * 1.02 : 1.73, ty = i < 4 ? 0 : i < 7 ? 0.8 : i < 9 ? 1.6 : 2.4; const f = onTable.samosa.position, sp = (1 - k) * k * 4; a.position.set(mix(f.x, tx, k) + Math.sin(k * TAU) * 0.9, mix(TOP, ty, k) + sp * 1.7 + rumble * Math.abs(Math.sin(T * 27 + i)) * 0.09, mix(f.z, 2.85, k) + sp * 0.4); a.rotation.set(0, (1 - k) * 9 + Math.sin(i) * 0.12, 0); a.scale.setScalar(mix(0.35, 0.72, k)); });
    /* --- 油燈 --- */
    { const d = DIYA[p]; diya.position.set(...d); diya.scale.setScalar(Math.max(0.01, popUp(t, 6)) * 0.92); const on = !!S.lit[p]; flame.visible = on; const k = 1 + Math.sin(T * 13) * 0.08 + Math.sin(T * 29) * 0.05; flame.scale.set(1, k, 1); flameHalo.material.opacity = 0.75 + 0.12 * Math.sin(T * 17); diya.rotation.y = d[0] > 0 ? Math.PI : 0; if (S.hint && !on) diya.position.y = Math.abs(Math.sin(T * 5)) * 0.25; }
    /* --- 光：第 7 頁先暗下來，再打亮 --- */
    const dim = p === 6 ? smooth(seg(t, 0.3, 0.8)) * (1 - smooth(seg(t, 1.9, 0.25))) : p === 5 ? 0.45 * rumble : 0, night = p === 7 ? 0.55 : dim; sun.intensity = 2.5 * (1 - dim * 0.8) * (p === 7 ? 0.86 : 1); hemi.intensity = 0.85 * (1 - dim * 0.65); sky.material.uniforms.k.value = Math.max(night, dim); warm.intensity = 14 + (p === 7 ? 9 : 0); scene.environmentIntensity = 1 - dim * 0.6; R.toneMappingExposure = 1.12 * (1 - dim * 0.35);
    /* --- 大家送給 Boxy 的食物 --- */
    flyers.forEach(f => { const k = clamp((T - f.t0) / 0.75), e = k * k * (3 - 2 * k); f.g.visible = p === 7 && k < 1; f.g.position.set(mix(f.x, 0, e), mix(1.2, 2.55, e) + 4 * 2.1 * k * (1 - k), mix(4.2, -0.6, e)); f.g.scale.setScalar(mix(0.95, 0.5, e)); f.g.rotation.y = T * 7; });
    /* --- 事件（聲音） --- */
    const ev = (n, at) => { if (t >= at && !S.events[n]) { S.events[n] = 1; if (t < at + 0.7 && cb.event) cb.event(n, p); } };
    if (p === 0) ev('title', 1.2); if (p >= 1 && p <= 5) { ev('say', SAY); ev('take', SAY + 0.9); ev('grow', eatAt); ev('some', wowAt); } if (p === 5) { ev('rumble', 5.2); } if (p === 6) { ev('rumble', 0.25); ev('reveal', 1.75); ev('say', 2.45); } if (p === 7) ev('ask', 1.0);
    ev('ready', p === 0 ? 2.6 : p === 5 ? 8.6 : p === 6 ? 4.6 : p === 7 ? 1.6 : wowAt + 1.2);
  }
  function heroMove(k, o, t, talk, eatAt) {
    const T = S.time, near = smooth(seg(t, SAY + 0.6, 0.4)); o.mouth = Math.max(talk, t > eatAt + 0.3 ? 0.5 : 0.15); o.arm = [0.35, mix(0.3, 2.1, smooth(seg(t, SAY - 0.2, 0.3)) * (1 - near))]; o.look = [0.4, 0.2]; o.hop += jump(t, SAY - 0.15, 0.35, 0.4);
    if (k === 'mouse') { const k2 = smooth(seg(t, eatAt + 0.7, 0.7)); o.s = 1.5; o.x = mix(o.x, 1.35, k2); o.y = mix(0, 2.55, k2) + Math.sin(k2 * Math.PI) * 1.2; o.z = mix(o.z, 2.6, k2); if (k2 > 0.95) { o.arm = [2.5 + Math.sin(T * 7) * 0.25, 2.5 + Math.sin(T * 7 + 1) * 0.25]; o.mouth = 0.85; o.ry = 0; o.s = 1.5; } }
    if (k === 'monkey') { o.s = 1.18; o.look = [0.8, 0.5 - near * 0.4]; if (t > eatAt) { o.arm = [2.4 + Math.sin(T * 8) * 0.2, 1.7]; o.hop += Math.abs(Math.sin(T * 4)) * 0.16; o.mouth = 0.8; } }
    if (k === 'cat') { o.s = 1.22; if (t > eatAt) { const w = Math.sin(T * 9); o.x = -1.05; o.arm = [1.0, 1.55 + w * 0.1]; o.armX = -0.6; o.tilt = -w * 0.06; o.ry = 0.65; o.wow = 0.5; o.mouth = 0.75; } }
    if (k === 'dog') { o.s = 1.36; o.x = mix(-0.6, 0, near); if (t > eatAt + 0.3) { o.arm = [1.4 + Math.sin(T * 9) * 0.2, 1.4 - Math.sin(T * 9) * 0.2]; o.mouth = 0.8; o.hop += Math.abs(Math.sin(T * 5)) * 0.09; o.look = [Math.sin(T * 2) * 0.6, 0.6]; } }
    if (k === 'elephant') { o.s = 1.12; o.trunk = clamp(near * 0.9 + 0.1 + Math.sin(T * 3) * 0.08); if (t > eatAt && t < 5.2) { o.arm = [1.8, 1.8]; o.mouth = 0.8; } }
  }

  /* ---------- 攝影機：可以拖著轉 ---------- */
  const CAMS = [[0, 1.75, 15.6], [0, 1.85, 14.2], [0.2, 1.75, 14.4], [0, 1.75, 14.4], [0, 1.8, 14.4], [0.4, 1.9, 15], [0, 2.15, 15.4], [0, 2.1, 15.8]];
  const camS = { x: 0, y: 1.8, d: 15.5 }; let vw = 1, vh = 1, padB = 0, padT = 0;
  function place(dt) {
    const c = CAMS[S.phase === 'in' ? S.page : S.next], k = dt == null ? 1 : 1 - Math.exp(-dt * 3); camS.x += (c[0] - camS.x) * k; camS.y += (c[1] - camS.y) * k; camS.d += (c[2] - camS.d) * k;
    const asp = vw / Math.max(1, vh - padB - padT), fit = asp < 1.75 ? Math.pow(1.75 / asp, 0.92) : 1, d = camS.d * fit, shake = S.phase === 'in' && S.page === 6 && S.pt > 2 && S.pt < 2.7 && !RM ? (2.7 - S.pt) * 0.22 : 0;
    const yaw = S.yaw, el = clamp(0.235 + S.pitch, 0.06, 0.95); cam.position.set(camS.x + Math.sin(yaw) * Math.cos(el) * d + Math.sin(S.time * 60) * shake, camS.y + Math.sin(el) * d + Math.cos(S.time * 53) * shake, Math.cos(yaw) * Math.cos(el) * d); cam.lookAt(camS.x, camS.y, 0);
    cam.aspect = vw / vh; cam.fov = 30 * (vh / Math.max(120, vh - padB - padT)); cam.fov = Math.min(cam.fov, 62); cam.setViewOffset(vw, vh, 0, (padB - padT) / 2, vw, vh); cam.updateProjectionMatrix();
  }
  function resize(w, h, bottom, topP) { vw = w; vh = h; padB = bottom || 0; padT = topP || 0; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, S.pr || 2)); R.setSize(w, h, false); place(); }
  function update(dt) {
    S.time += dt; if (!S.drag) { S.yaw += S.vyaw * dt; S.vyaw *= Math.exp(-dt * 4); S.yaw *= Math.exp(-dt * (S.idle > 2.5 ? 0.9 : 0)); S.pitch *= Math.exp(-dt * (S.idle > 2.5 ? 0.9 : 0)); S.idle = (S.idle || 0) + dt; } S.yaw = clamp(S.yaw, -0.95, 0.95);
    let fold = 1; S.t += dt;
    if (S.phase === 'out') { const d = RM ? 0.05 : 0.32; fold = 1 - smooth(S.t / d); if (S.t >= d) { S.phase = 'flip'; S.t = 0; if (cb.flip) cb.flip(); } }
    if (S.phase === 'flip') { const d = RM ? 0.05 : 0.85, k = clamp(S.t / d); fold = 0; leaf.visible = !RM; bendLeaf(S.dir > 0 ? k : 1 - k); if (k >= 1) { leaf.visible = false; S.phase = 'in'; S.page = S.next; S.pt = 0; S.events = {}; S.talkT = -9; if (cb.page) cb.page(S.page); } }
    if (S.phase === 'in') { S.pt += dt; fold = 1; const h = S.hold ? (S.page >= 1 && S.page <= 5 ? SAY - 0.2 : S.page === 6 ? 2.4 : 0) : 0; if (h && S.pt > h) S.pt = h; }   /* 一起唸：停在說話前，等孩子說 */
    pop.scale.y = Math.max(0.004, fold); pop.visible = S.phase !== 'flip'; play(S.page, S.pt);
    bulbs.forEach((b, i) => { const k = 0.55 + 0.45 * Math.sin(S.time * 2.2 + i * 1.3); b.im.material.color.copy(b.c).multiplyScalar(0.75 + k * 0.6); b.sp.forEach(s => { s.material.opacity = 0.25 + k * 0.4; }); });
    FW.forEach(f => { const k = (S.time - f.t0) / 1.9; f.m.visible = k > 0 && k < 1; if (!f.m.visible) return; const a = f.m.geometry.attributes.position, r = 3.1 * (1 - Math.pow(1 - k, 3)); f.d.forEach((d, j) => a.setXYZ(j, f.p[0] + d[0] * r, f.p[1] + d[1] * r - k * k * 1.6, f.p[2] + d[2] * r)); a.needsUpdate = true; f.m.material.opacity = 1 - k * k; f.m.material.size = 0.62 * (1 - k * 0.5); });
    place(dt);
  }
  const render = () => { R.render(scene, cam); S.frames++; };
  let last = 0, slow = 0, running = true;
  function loop(now) { requestAnimationFrame(loop); if (S.manual || document.hidden || !running) { last = now; return; } const dt = Math.min(0.05, (now - last) / 1000 || 0.016); if (now - last > 40 && last) slow++; else slow = Math.max(0, slow - 0.5); last = now; if (slow > 40 && (S.pr || 2) > 1) { S.pr = Math.max(1, (S.pr || Math.min(2, devicePixelRatio)) - 0.5); slow = 0; resize(vw, vh, padB, padT); } update(dt); render(); if (cb.frame) cb.frame(); }

  /* ---------- 點 ---------- */
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  function pick(cx, cy) {
    const b = R.domElement.getBoundingClientRect(); v2.set((cx - b.left) / b.width * 2 - 1, -((cy - b.top) / b.height * 2 - 1)); ray.setFromCamera(v2, cam);
    for (const h of ray.intersectObjects(pop.children, true)) { let o = h.object, vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false; if (vis && o.userData.pick) return Object.assign({ point: h.point }, o.userData.pick); }
    return null;
  }
  let dn = null; const el = R.domElement; el.style.touchAction = 'none';
  el.addEventListener('pointerdown', e => { dn = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, m: 0, t: performance.now() }; try { el.setPointerCapture(e.pointerId); } catch (x) { } S.drag = true; S.idle = 0; S.vyaw = 0; });
  el.addEventListener('pointermove', e => { if (!dn) return; const dx = e.clientX - dn.lx, dy = e.clientY - dn.ly; dn.m = Math.max(dn.m, Math.hypot(e.clientX - dn.x, e.clientY - dn.y)); dn.lx = e.clientX; dn.ly = e.clientY; if (dn.m > 8) { S.yaw = clamp(S.yaw - dx * 0.0055, -0.95, 0.95); S.pitch = clamp(S.pitch + dy * 0.004, -0.17, 0.6); S.vyaw = -dx * 0.12; } });
  const upF = e => { if (!dn) return; const d = dn; dn = null; S.drag = false; if (e.type === 'pointerup' && d.m <= 8 && S.phase === 'in') { const p = pick(e.clientX, e.clientY); if (p && cb.tap) cb.tap(p); } }; el.addEventListener('pointerup', upF); el.addEventListener('pointercancel', upF);

  const head = new V3();
  const api = {
    S, STORY,
    goto(p, instant) { p = clamp(p, 0, STORY.length - 1); if (instant) { S.page = S.next = p; S.phase = 'in'; S.pt = 0; S.t = 0; S.events = {}; S.talkT = -9; pop.visible = true; if (cb.page) cb.page(p); return true; } if (S.phase !== 'in' || p === S.page) return false; S.dir = p > S.page ? 1 : -1; S.next = p; S.phase = 'out'; S.t = 0; return true; },
    replay() { if (S.phase !== 'in') return; S.pt = 0.9; S.events = {}; }, mute(names) { names.forEach(n => { S.events[n] = 1; }); },
    bounce(id) { S.taps[id] = S.time; }, talk(id) { if (!id || id === STORY[S.page].who) S.talkT = S.time; else talkers[id] = S.time; },
    light(p) { S.lit[p] = 1; }, setLit(o) { S.lit = Object.assign({}, o); }, hint(v) { S.hint = v; },
    feed(kind) { const g = food(kind); pop.add(g); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); flyers.push({ g, t0: S.time, x: (rnd() - 0.5) * 3 }); S.feedT = S.time; if (flyers.length > 8) { const o = flyers.shift(); pop.remove(o.g); } },
    party() { S.party = S.time; FW.forEach((f, i) => { f.t0 = S.time + i * 0.42; f.p = [-6.5 + (i * 5.3) % 13, 6.4 + (i % 3) * 0.7, -6]; }); },
    /* 角色頭上的位置（畫對話框用） */
    headAt(id) { const b = R.domElement.getBoundingClientRect(); if (id === 'boxy') head.set(0, 3.4, 0); else { A[id].head.getWorldPosition(head); head.y += 0.95 * A[id].size; } head.project(cam); return { x: b.left + (head.x + 1) / 2 * b.width, y: b.top + (1 - head.y) / 2 * b.height }; },
    diyaAt() { const b = R.domElement.getBoundingClientRect(); diya.getWorldPosition(head); head.y += 0.25; head.project(cam); return { x: b.left + (head.x + 1) / 2 * b.width, y: b.top + (1 - head.y) / 2 * b.height }; },
    resize, render, update, pick, pause(v) { running = !v; },
    /* 測試用：停住時鐘，跳到這一頁的第 t 秒 */
    still(p, t, yaw = 0) { S.manual = true; S.phase = 'in'; S.page = S.next = p; S.pt = 0; S.events = { title: 1, say: 1, take: 1, grow: 1, some: 1, rumble: 1, reveal: 1, ask: 1, ready: 1 }; S.time = 20; S.yaw = yaw; S.idle = 0; S.vyaw = 0; leaf.visible = false; for (let i = 0; i < 5; i++) update(0); S.time = 20; S.pt = t; S.time += t; update(0); place(); render(); },
    flipStill(k) { S.manual = true; pop.visible = false; leaf.visible = true; bendLeaf(k); place(); render(); }, info: R.info
  };
  requestAnimationFrame(loop); return api;
}
