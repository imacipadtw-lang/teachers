/* 115.12.27 這一份是 magic-pages/assets/stage3d.js 的複本（管理者：這個立體的動畫風格很可愛，12/28 觀課比較單調的頁面也要用）。
   只改了 three.js 的路徑，並多了 pause()／resume()。由 cutebg.js 載入，放在頁面最底下當背景。兩邊各自維護。
   Magic Pages 3D 舞台：小星球、魔法書、小精靈 Lumi（Three.js，即時立體）
   用法：const stage = createStage(canvas, { pose: 'hero' })
   stage.setPose('hero' | 'side' | 'play' | 'cheer' | 'center')、stage.cheer()、stage.oops()、stage.hop()、stage.setGlow(0–1)
   Copyright © 2026 imacipadtw-lang. All rights reserved. */
import * as THREE from './vendor/three.module.min.js';

const C = {
  ocean: 0x5ecbf6, land: [0x9be391, 0xb4ec9c, 0x86dba6], trunk: 0xc08a5c, leaf: [0x4fc47d, 0x6ad58c, 0x8fe3a0],
  roof: [0xff8f85, 0xffb84d, 0xb7a2ff], wall: 0xfff6e8, book: 0x8e7af5, bookDark: 0x6f5be2, page: 0xfffdf4, gold: 0xffd24a,
  head: 0xfff1c4, body: 0x8be6cd, cheek: 0xff9db6, eye: 0x2a2a48, glow: 0xffe45e, wing: 0xbfe6ff
};
const POSES = {
  hero: { planet: [0.5, -0.18, 1.12], book: [-0.02, -0.66, 0.92], lumi: [0.06, 0.34, 1.25] },
  cover: { planet: [0.56, -0.2, 1.1], book: [0.16, -0.7, 0.7], lumi: [0.22, 0.42, 1.2] },
  side: { planet: [0.8, -1.12, 1.0], book: [0.8, -1.6, 0.01], lumi: [0.8, -0.3, 1.05] },
  sideQR: { planet: [0.82, -1.55, 0.9], book: [0.8, -1.7, 0.01], lumi: [0.84, -0.64, 0.7] },
  low: { planet: [0.86, -1.42, 0.95], book: [0.8, -1.7, 0.01], lumi: [0.62, -0.78, 0.75] },
  plain: { planet: [0.6, -0.98, 1.3], book: [-0.55, -0.74, 0.62], lumi: [0.02, -0.4, 1.45] },
  sideQR2: { planet: [0.82, -1.6, 0.9], book: [0.8, -1.7, 0.01], lumi: [0.84, -0.52, 0.75] },
  play: { planet: [-1.0, -1.46, 0.85], book: [-0.9, -1.7, 0.01], lumi: [0.9, 0.8, 0.55] },
  cheer: { planet: [0.52, -1.05, 1.15], book: [0.52, -1.7, 0.01], lumi: [0.52, 0.12, 1.7] },
  center: { planet: [0, -0.36, 1.2], book: [0, -1.7, 0.01], lumi: [0.5, 0.0, 1.0] }
};

const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.62, metalness: 0 }, o));
const UP = new THREE.Vector3(0, 1, 0);
function onSurface(obj, n, r) { obj.position.copy(n).multiplyScalar(r); obj.quaternion.setFromUnitVectors(UP, n); return obj; }
function rnd(a, b) { return a + Math.random() * (b - a); }
/* 固定的亂數（每次開啟星球長得一樣） */
function seeded(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

function starTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,255,255,.9)';
  x.beginPath(); x.moveTo(32, 2); x.lineTo(36, 28); x.lineTo(62, 32); x.lineTo(36, 36); x.lineTo(32, 62); x.lineTo(28, 36); x.lineTo(2, 32); x.lineTo(28, 28); x.closePath(); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function buildPlanet() {
  const g = new THREE.Group(), R = 1.5, r = seeded(20261207);
  const ocean = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 48), new THREE.MeshPhysicalMaterial({ color: C.ocean, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.25 }));
  ocean.receiveShadow = true; g.add(ocean);
  const lands = [[0.2, 0.9, 0.45, 0.98], [-0.85, 0.3, 0.5, 0.82], [0.75, -0.15, 0.7, 0.88], [-0.3, -0.75, 0.6, 0.72], [0.5, 0.4, -0.8, 0.92], [-0.6, -0.3, -0.75, 0.78], [0.1, -0.9, -0.4, 0.62], [-0.9, 0.5, -0.25, 0.58]];
  const spots = [];
  lands.forEach((d, i) => {
    const n = new THREE.Vector3(d[0], d[1], d[2]).normalize(), lr = d[3];
    const m = new THREE.Mesh(new THREE.SphereGeometry(lr, 40, 28), std(C.land[i % 3], { roughness: 0.85 }));
    m.position.copy(n).multiplyScalar(R - lr * 0.8); m.receiveShadow = true; g.add(m);
    /* 在這塊陸地上撒幾個位置 */
    for (let k = 0; k < 7; k++) {
      const p = n.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(lr * 0.62)).normalize();
      const ang = p.angleTo(n), h = Math.max(0, lr * 0.2 * Math.cos(Math.min(1.5, ang * (R / lr) * 1.25)));
      spots.push({ n: p, r: R + h * 0.9 + 0.005 });
    }
  });
  const tree = (s) => {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.2, 10), std(C.trunk)); trunk.position.y = 0.1; t.add(trunk);
    const a = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), std(C.leaf[Math.floor(r() * 3)], { roughness: 0.75 })); a.position.y = 0.3; t.add(a);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 14), std(C.leaf[Math.floor(r() * 3)], { roughness: 0.75 })); b.position.set(0.05, 0.43, 0.02); t.add(b);
    t.traverse((o) => { if (o.isMesh) o.castShadow = true; }); t.scale.setScalar(s); return t;
  };
  const house = (ci) => {
    const h = new THREE.Group();
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.18), std(C.wall)); w.position.y = 0.075; h.add(w);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.14, 4), std(C.roof[ci % 3])); rf.position.y = 0.22; rf.rotation.y = Math.PI / 4; h.add(rf);
    const dr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.01), std(C.trunk)); dr.position.set(0, 0.04, 0.091); h.add(dr);
    h.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return h;
  };
  const blooms = [];
  spots.forEach((s, i) => {
    const k = i % 7;
    if (k < 3) g.add(onSurface(tree(0.5 + r() * 0.35), s.n, s.r));
    else if (k === 3 && i % 2 === 0) { const hh = onSurface(house(i), s.n, s.r); hh.scale.setScalar(1.25); g.add(hh); }
    else {
      const f = new THREE.Group();
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 6), std(0x58b56a)); stem.position.y = 0.035; f.add(stem);
      const col = [0xff8fb1, 0xffd54a, 0xffffff, 0xff9f6e, 0xc9a6ff][i % 5];
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), std(col, { emissive: col, emissiveIntensity: 0.15 })); hd.position.y = 0.085; f.add(hd);
      onSurface(f, s.n, s.r); g.add(f); blooms.push({ o: f, th: (blooms.length % 10) / 10, s: k === 4 ? 1 : 0 });
      f.scale.setScalar(k === 4 ? 1 : 0.001);
    }
  });
  /* 雲 */
  const clouds = [];
  for (let i = 0; i < 6; i++) {
    const piv = new THREE.Group(), cl = new THREE.Group(), m = std(0xffffff, { roughness: 0.95 });
    [[0, 0, 0, 0.17], [0.17, -0.02, 0.02, 0.13], [-0.16, -0.03, 0, 0.12], [0.03, 0.08, 0.02, 0.12]].forEach((p) => { const s = new THREE.Mesh(new THREE.SphereGeometry(p[3], 16, 12), m); s.position.set(p[0], p[1], p[2]); s.castShadow = true; cl.add(s); });
    cl.position.set(0, 0, 2.05 + r() * 0.25); cl.scale.setScalar(0.8 + r() * 0.5); piv.add(cl);
    piv.rotation.set(r() * 6.28, r() * 6.28, r() * 6.28); piv.userData.ax = new THREE.Vector3(r() - 0.5, r() - 0.2, r() - 0.5).normalize(); piv.userData.sp = 0.05 + r() * 0.08;
    g.add(piv); clouds.push(piv);
  }
  /* 繞著星球飛的書頁 */
  const ring = new THREE.Group(), pages = [];
  const pg = new THREE.PlaneGeometry(0.2, 0.27, 4, 1), pp = pg.attributes.position;
  for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin((pp.getX(i) / 0.2 + 0.5) * Math.PI) * 0.03);
  pg.computeVertexNormals();
  const pm = new THREE.MeshStandardMaterial({ color: C.page, side: THREE.DoubleSide, roughness: 0.7, emissive: 0xfff3c4, emissiveIntensity: 0.25 });
  for (let i = 0; i < 11; i++) {
    const p = new THREE.Mesh(pg, pm), a = (i / 11) * Math.PI * 2;
    p.position.set(Math.cos(a) * 2.42, Math.sin(a * 2) * 0.12, Math.sin(a) * 2.42); p.userData.a = a; p.castShadow = true; ring.add(p); pages.push(p);
  }
  ring.rotation.set(0.42, 0, 0.28); g.add(ring);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.16, 48, 32), new THREE.MeshBasicMaterial({ color: 0xd6f3ff, transparent: true, opacity: 0.2, side: THREE.BackSide, depthWrite: false }));
  g.add(atmo);
  return { g, clouds, ring, pages, blooms };
}

function buildBook() {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const cover = std(C.book, { roughness: 0.42 }), paper = std(C.page, { roughness: 0.9 });
  const half = (side) => {
    const piv = new THREE.Group();
    const cv = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.07, 1.42), cover); cv.position.set(side * 0.5, 0, 0); cv.castShadow = true; piv.add(cv);
    const pg = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.13, 1.3), paper); pg.position.set(side * 0.48, 0.1, 0); piv.add(pg);
    /* 幾條「文字線」 */
    for (let i = 0; i < 5; i++) { const ln = new THREE.Mesh(new THREE.BoxGeometry(0.6 - (i % 2) * 0.16, 0.004, 0.05), std(i === 0 ? 0xffb3c7 : 0xcfd8ea)); ln.position.set(side * 0.48, 0.168, -0.42 + i * 0.2); piv.add(ln); }
    piv.rotation.z = side * 0.22; return piv;
  };
  inner.add(half(-1), half(1));
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.42, 16), std(C.bookDark)); spine.rotation.x = Math.PI / 2; spine.position.y = -0.02; inner.add(spine);
  const fl = new THREE.Group(), fgeo = new THREE.PlaneGeometry(0.9, 1.28, 8, 1), fp = fgeo.attributes.position;
  for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin((fp.getX(i) / 0.9 + 0.5) * Math.PI) * 0.09);
  fgeo.computeVertexNormals();
  const fm = new THREE.Mesh(fgeo, new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.8, emissive: 0xfff0b0, emissiveIntensity: 0.35 }));
  fm.rotation.x = -Math.PI / 2; fm.position.set(0.45, 0, 0); fl.add(fm); fl.position.y = 0.18; inner.add(fl);
  const bc = document.createElement('canvas'); bc.width = 4; bc.height = 128; const bx = bc.getContext('2d'), bg = bx.createLinearGradient(0, 0, 0, 128);
  bg.addColorStop(0, 'rgba(255,236,150,0)'); bg.addColorStop(0.55, 'rgba(255,232,140,.38)'); bg.addColorStop(1, 'rgba(255,226,120,.85)'); bx.fillStyle = bg; bx.fillRect(0, 0, 4, 128);
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.42, 1.5, 40, 1, true), new THREE.MeshBasicMaterial({ map: bt, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  beam.position.y = 0.92; inner.add(beam);
  const light = new THREE.PointLight(0xffe9a0, 3, 4, 1.8); light.position.set(0, 0.7, 0); inner.add(light);
  inner.rotation.set(0.62, -0.32, 0.04);
  return { g, inner, flip: fl, beam, light };
}

function buildLumi() {
  const g = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt);
  const clay = (c, o) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4 }, o || {}));
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24), clay(C.body)); body.scale.set(1, 1.1, 0.95); body.position.set(0, -0.24, -0.02); tilt.add(body);
  const tailM = new THREE.MeshStandardMaterial({ color: C.glow, emissive: C.glow, emissiveIntensity: 1.6, roughness: 0.4 });
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.16, 28, 20), tailM); tail.position.set(0, -0.4, -0.1); tilt.add(tail);
  const tlight = new THREE.PointLight(0xffe66b, 1.5, 2.6, 2); tlight.position.copy(tail.position); tilt.add(tlight);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTexture(), color: 0xffe27a, transparent: true, opacity: 0.5, depthWrite: false }));
  halo.position.copy(tail.position); halo.scale.setScalar(0.95); tilt.add(halo);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 40, 30), clay(C.head)); head.position.y = 0.08; tilt.add(head);
  const eyeM = new THREE.MeshPhysicalMaterial({ color: C.eye, roughness: 0.15, clearcoat: 1 }), eyes = [];
  [-1, 1].forEach((s) => {
    const e = new THREE.Group();
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 16), eyeM); e.add(b);
    const h1 = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); h1.position.set(0.016, 0.02, 0.042); e.add(h1);
    const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); h2.position.set(-0.014, -0.014, 0.046); e.add(h2);
    e.position.set(s * 0.105, 0.1, 0.235); tilt.add(e); eyes.push(e);
    const ck = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), std(C.cheek, { roughness: 0.9 })); ck.scale.set(1, 0.6, 0.3); ck.position.set(s * 0.175, 0.02, 0.2); tilt.add(ck);
    /* 觸角 */
    const an = new THREE.Group();
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.2, 8), std(0x6b5a4a)); st.position.y = 0.1; an.add(st);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 10), new THREE.MeshStandardMaterial({ color: C.gold, emissive: C.gold, emissiveIntensity: 0.7 })); tip.position.y = 0.21; an.add(tip);
    an.position.set(s * 0.09, 0.31, 0.02); an.rotation.z = -s * 0.42; an.userData.s = s; tilt.add(an); eyes.push(null); g.userData['an' + s] = an;
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 8, 20, Math.PI), std(0x7a4a3a)); smile.rotation.z = Math.PI; smile.position.set(0, 0.035, 0.262); tilt.add(smile);
  const wings = [];
  [-1, 1].forEach((s) => {
    const piv = new THREE.Group();
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), new THREE.MeshPhysicalMaterial({ color: C.wing, transparent: true, opacity: 0.78, roughness: 0.2, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }));
    w.scale.set(1, 0.55, 0.08); w.position.set(s * 0.2, 0.04, 0); piv.add(w); piv.position.set(s * 0.1, -0.12, -0.14); piv.rotation.y = s * 0.5; tilt.add(piv); wings.push({ piv, s });
  });
  /* 小手拿著一本小書 */
  const bk = new THREE.Group();
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.02, 0.11), std(C.book)); bk.add(b1);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.02, 0.1), std(C.page)); b2.position.y = 0.016; bk.add(b2);
  bk.position.set(0, -0.2, 0.2); bk.rotation.x = 0.9; tilt.add(bk);
  g.traverse((o) => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
  return { g, tilt, eyes: eyes.filter(Boolean), wings, tailM, tlight, halo, an: [g.userData['an-1'], g.userData.an1], head };
}

export function createStage(canvas, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxDpr || 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const FOV = 34, CAMZ = 9.5, cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60); cam.position.set(0, 0, CAMZ);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xbfe6ff, 1.75));
  const sun = new THREE.DirectionalLight(0xfff3da, 2.5); sun.position.set(4.5, 7, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -4; sun.shadow.camera.right = 4; sun.shadow.camera.top = 4; sun.shadow.camera.bottom = -4; sun.shadow.camera.near = 1; sun.shadow.camera.far = 24; sun.shadow.bias = -0.0015; sun.shadow.radius = 5;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xa9dcff, 1.1); rim.position.set(-5, 2, -4); scene.add(rim);

  const planet = buildPlanet(), book = buildBook(), lumi = buildLumi();
  scene.add(planet.g, book.g, lumi.g);
  planet.g.rotation.set(0.25, 0.6, -0.12);

  /* 星星亮點 */
  const tex = starTexture(), twinkles = [];
  for (let k = 0; k < 3; k++) {
    const n = 26, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = rnd(-6.5, 6.5); pos[i * 3 + 1] = rnd(-3.4, 3.4); pos[i * 3 + 2] = rnd(-4, 1.5); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: tex, size: 0.2 + k * 0.07, transparent: true, depthWrite: false, color: [0xffd66a, 0xff9fc6, 0xffffff][k], opacity: 0.8 }));
    scene.add(pts); twinkles.push(pts);
  }
  const burstPool = [];
  for (let i = 0; i < 44; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, color: [0xffd04a, 0xff8fbd, 0x7fd8ff, 0xb79bff][i % 4] }));
    s.visible = false; s.userData = { v: new THREE.Vector3(), life: 0 }; scene.add(s); burstPool.push(s);
  }
  function burst(at, n = 26, power = 2.6) {
    let c = 0;
    for (const s of burstPool) {
      if (s.userData.life > 0) continue;
      s.position.copy(at); s.userData.v.set(rnd(-1, 1), rnd(-0.3, 1.3), rnd(-1, 1)).normalize().multiplyScalar(rnd(0.5, 1) * power);
      s.userData.life = s.userData.max = rnd(0.7, 1.25); s.visible = true; if (++c >= n) break;
    }
  }

  let W = 1, H = 1, halfW = 1, halfH = 1;
  function resize() {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    if (w === W && h === H) return; W = w; H = h; renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    halfH = Math.tan((FOV * Math.PI) / 360) * CAMZ; halfW = halfH * cam.aspect;
  }
  const cur = { planet: [0.5, -0.18, 1.1], book: [0, -1.6, 0.01], lumi: [0.1, 0.4, 1.2] };
  let pose = POSES[opts.pose] || POSES.hero; cur.planet = pose.planet.slice(); cur.book = pose.book.slice(); cur.lumi = pose.lumi.slice();
  const st = { t: 0, spin: 0, drag: null, cheer: 0, oops: 0, hop: 0, glow: 0, glowT: 0, blink: 2, px: 0, py: 0, tx: 0, ty: 0, flipT: 0.8, bloom: 0 };
  const lumiPos = new THREE.Vector3(), tmp = new THREE.Vector3();
  const narrow = () => cam.aspect < 0.9;

  function frame(dt) {
    st.t += dt; const t = st.t; resize();
    const k = 1 - Math.pow(0.0025, dt);
    for (const key of ['planet', 'book', 'lumi']) for (let i = 0; i < 3; i++) cur[key][i] += (pose[key][i] - cur[key][i]) * k;
    const sc = narrow() ? 0.62 : Math.min(1, halfW / 4.2);
    planet.g.position.set(cur.planet[0] * halfW, cur.planet[1] * halfH, 0); planet.g.scale.setScalar(cur.planet[2] * sc);
    const kb = (CAMZ - 0.6) / CAMZ; book.g.position.set(cur.book[0] * halfW * kb, cur.book[1] * halfH * kb, 0.6); book.g.scale.setScalar(Math.max(0.001, cur.book[2] * sc)); book.g.visible = cur.book[2] > 0.03;
    /* 星球自轉＋拖曳 */
    planet.g.rotation.y += dt * 0.16 + st.spin * dt; st.spin *= Math.pow(0.12, dt);
    planet.clouds.forEach((c) => c.rotateOnAxis(c.userData.ax, c.userData.sp * dt));
    planet.ring.rotation.y -= dt * 0.22;
    planet.pages.forEach((p, i) => { p.rotation.set(Math.sin(t * 1.3 + i) * 0.5, t * 0.6 + i, Math.cos(t * 1.1 + i * 2) * 0.4); p.position.y = Math.sin(t * 0.9 + p.userData.a * 2) * 0.16; });
    /* 聲音越大，花開越多 */
    st.glow += (st.glowT - st.glow) * (1 - Math.pow(0.001, dt)); st.bloom = Math.max(st.bloom - dt * 0.05, st.glow);
    planet.blooms.forEach((b) => { const target = b.s || st.bloom > b.th + 0.08 ? 1 : 0.001; const s = b.o.scale.x + (target - b.o.scale.x) * Math.min(1, dt * 7); b.o.scale.setScalar(s); });
    /* 魔法書翻頁 */
    if (book.g.visible) {
      st.flipT += dt; const cyc = st.flipT % 3.4, a = 0.22, u = Math.min(1, cyc / 1.5), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      book.flip.rotation.z = a + e * (Math.PI - 2 * a);
      book.g.position.y += Math.sin(t * 1.2) * 0.06; book.inner.rotation.y = -0.32 + Math.sin(t * 0.5) * 0.08;
      book.beam.material.opacity = 0.42 + Math.sin(t * 2.2) * 0.1 + st.glow * 0.4; book.light.intensity = 2.6 + Math.sin(t * 2.2) * 0.6 + st.glow * 5;
      if (Math.random() < dt * 5) { tmp.set(rnd(-0.4, 0.4), 0.3, rnd(-0.3, 0.3)).multiplyScalar(book.g.scale.x).add(book.g.position); burst(tmp, 1, 1.1); }
    }
    /* Lumi */
    const ls = cur.lumi[2] * (narrow() ? 0.8 : Math.min(1, halfW / 3.6));
    const kl = (CAMZ - 1.6) / CAMZ; lumiPos.set(cur.lumi[0] * halfW * kl + Math.sin(t * 0.9) * 0.16 * ls, cur.lumi[1] * halfH * kl + Math.sin(t * 1.8) * 0.08 * ls, 1.6);
    let jump = 0, rotY = 0, shake = 0;
    if (st.cheer > 0) { st.cheer -= dt; const u = 1 - Math.max(0, st.cheer) / 1.1; jump = Math.sin(u * Math.PI) * 0.55; rotY = u * Math.PI * 2; }
    if (st.hop > 0) { st.hop -= dt; const u = 1 - Math.max(0, st.hop) / 0.45; jump = Math.max(jump, Math.sin(u * Math.PI) * 0.22); }
    if (st.oops > 0) { st.oops -= dt; shake = Math.sin(st.oops * 34) * 0.16 * (st.oops / 0.6); }
    lumi.g.position.copy(lumiPos); lumi.g.position.y += jump * ls; lumi.g.position.x += shake; lumi.g.scale.setScalar(ls);
    lumi.g.rotation.set(Math.sin(t * 1.4) * 0.07 - st.py * 0.25, rotY + st.px * 0.45 + Math.sin(t * 0.7) * 0.18, Math.sin(t * 1.1) * 0.08 + shake * 1.5);
    lumi.wings.forEach((w) => { w.piv.rotation.z = w.s * (0.35 + Math.sin(t * 26) * 0.5); });
    lumi.an.forEach((a, i) => { if (a) a.rotation.x = Math.sin(t * 3 + i) * 0.12; });
    st.blink -= dt; if (st.blink < -0.12) st.blink = rnd(2.2, 4.5);
    const ey = st.blink < 0 ? 0.12 : st.cheer > 0 ? 0.35 : 1; lumi.eyes.forEach((e) => { e.scale.y += (ey - e.scale.y) * Math.min(1, dt * 30); });
    const gl = 1.4 + Math.sin(t * 3.2) * 0.5 + st.glow * 4; lumi.tailM.emissiveIntensity = gl; lumi.tlight.intensity = 0.8 + gl * 0.5; lumi.halo.scale.setScalar(0.6 + gl * 0.1); lumi.halo.material.opacity = 0.35 + Math.min(0.45, gl * 0.06);
    if (Math.random() < dt * (2 + st.glow * 20)) { tmp.copy(lumi.g.position); tmp.y -= 0.4 * ls; burst(tmp, 1, 0.8); }
    /* 星星閃爍 */
    twinkles.forEach((p, i) => { p.material.opacity = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(t * (1.1 + i * 0.5) + i * 2)); p.rotation.z = Math.sin(t * 0.05 + i) * 0.05; });
    for (const s of burstPool) {
      const u = s.userData; if (u.life <= 0) continue; u.life -= dt; if (u.life <= 0) { s.visible = false; continue; }
      u.v.y -= 2.2 * dt; s.position.addScaledVector(u.v, dt); const f = u.life / u.max; s.scale.setScalar(0.08 + f * 0.26); s.material.opacity = Math.min(1, f * 1.6);
    }
    /* 視差（滑鼠、手指、傾斜） */
    st.px += (st.tx - st.px) * Math.min(1, dt * 4); st.py += (st.ty - st.py) * Math.min(1, dt * 4);
    cam.position.set(st.px * 0.5, st.py * 0.32, CAMZ); cam.lookAt(st.px * 0.12, st.py * 0.08, 0);
    renderer.render(scene, cam);
  }

  let raf = 0, last = performance.now(), running = true;
  function loop(now) { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (running) frame(dt); }
  raf = requestAnimationFrame(loop);
  let held = false;
  const onVis = () => { running = !document.hidden && !held; last = performance.now(); };
  document.addEventListener('visibilitychange', onVis);

  /* 互動：拖曳星球、點 Lumi */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(x, y) {
    const r = canvas.getBoundingClientRect(); ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam);
    if (ray.intersectObject(lumi.g, true).length) return 'lumi';
    tmp.copy(planet.g.position); const d = ray.ray.distanceToPoint(tmp); if (d < 1.6 * planet.g.scale.x) return 'planet';
    return null;
  }
  const hit = opts.hitEl || canvas;
  const down = (e) => { const p = pick(e.clientX, e.clientY); if (p === 'planet') { st.drag = { x: e.clientX }; api.dragging = true; } else if (p === 'lumi') { api.cheer(); api.onLumi && api.onLumi(); api.dragging = true; setTimeout(() => (api.dragging = false), 250); } };
  const move = (e) => { st.tx = (e.clientX / window.innerWidth) * 2 - 1; st.ty = -((e.clientY / window.innerHeight) * 2 - 1); if (st.drag) { const dx = e.clientX - st.drag.x; st.drag.x = e.clientX; planet.g.rotation.y += dx * 0.008; st.spin = dx * 0.5; } };
  const up = () => { if (st.drag) { st.drag = null; setTimeout(() => (api.dragging = false), 60); } };
  hit.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  const tiltFn = (e) => { if (e.gamma == null) return; st.tx = Math.max(-1, Math.min(1, e.gamma / 28)); st.ty = Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / 28)); };

  const api = {
    dragging: false,
    setPose(name) { if (POSES[name]) pose = POSES[name]; },
    cheer() { st.cheer = 1.1; tmp.copy(lumi.g.position); burst(tmp, 30, 3); },
    hop() { st.hop = 0.45; },
    oops() { st.oops = 0.6; },
    spin(v = 6) { st.spin += v; },
    setGlow(v) { st.glowT = Math.max(0, Math.min(1, v)); },
    sparkle(nx, ny, n = 24) { tmp.set(nx * halfW, ny * halfH, 1.2); burst(tmp, n, 3); },
    async enableTilt() {
      try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') return false; } window.addEventListener('deviceorientation', tiltFn); return true; } catch (e) { return false; }
    },
    pick,
    pause() { held = true; running = false; }, resume() { held = false; running = !document.hidden; last = performance.now(); },
    destroy() { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('deviceorientation', tiltFn); renderer.dispose(); }
  };
  return api;
}
