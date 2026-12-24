// Fine foliage that would be too much to draw as geometry: fir boughs, bare twigs and willow whips, each a small painted card, many times over.
// A place lists them in its file as `cards`: { kind: [[x, y, z, dx, dy, dz, length, colour 0..1], ...] }. See card() in assets-src/winterkit.py.
// Balls pass between the twigs; branches, trunks and the inside of a fir are solid like everything else.
import * as THREE from 'three';
const rnd = (s) => () => ((s = (s * 16807) % 2147483647), s / 2147483647);
const paint = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  /* smaller copies of thin lines fade away: so the cut-off follows the size (see material) */
  return t;
};
/** a bare branch that forks and forks. Grows from the middle of the bottom edge */
const branch = (seed, col, wide, curl, up) => (x, w, h) => {
  const r = rnd(seed);
  x.lineCap = 'round';
  const go = (px, py, a, l, t, n) => {
    x.strokeStyle = col[(r() * col.length) | 0];
    x.lineWidth = t;
    x.beginPath();
    x.moveTo(px, py);
    const b = a + (r() - 0.5) * curl,
      qx = px + Math.sin(a) * l * 0.5,
      qy = py - Math.cos(a) * l * 0.5,
      ex = qx + Math.sin(b) * l * 0.5,
      ey = qy - Math.cos(b) * l * 0.5;
    x.quadraticCurveTo(qx, qy, ex, ey);
    x.stroke();
    if (n <= 0) return;
    for (let i = 0; i < (n > 2 ? 4 : 3); i++) {
      const k = 0.35 + 0.65 * r();
      go(
        px + (ex - px) * k,
        py + (ey - py) * k,
        b * up + (r() - 0.5) * wide,
        l * (0.5 + r() * 0.35),
        Math.max(1.1, t * 0.6),
        n - 1,
      );
    }
  };
  for (let i = 0; i < 3; i++) go(w / 2, h, (i - 1) * 0.32 * wide, h * 0.42, 4, 3);
};
/** a fir bough from above: the stick, side shoots, needles, and on some a little snow */
const bough = (seed, snowy) => (x, w, h) => {
  const r = rnd(seed),
    G = ['#24361f', '#2f4527', '#3a5230', '#48613a', '#56703f'];
  const shoot = (px, py, a, l, k) => {
    const n = Math.round(l / 2.2);
    for (let i = 0; i < n; i++) {
      const t = i / n,
        cx = px + Math.sin(a) * l * t,
        cy = py - Math.cos(a) * l * t + t * t * l * 0.1;
      for (const s of [-1, 1]) {
        const b = a + s * (0.75 + r() * 0.35),
          q = (9 + r() * 7) * (1 - t * 0.45) * k;
        x.strokeStyle = G[Math.min(4, (r() * 3 + t * 2.4) | 0)];
        x.lineWidth = 2;
        x.beginPath();
        x.moveTo(cx, cy);
        x.lineTo(cx + Math.sin(b) * q, cy - Math.cos(b) * q);
        x.stroke();
      }
    }
  };
  for (let i = 0; i < 15; i++) {
    const t = i / 15,
      y = h * (0.99 - t * 0.86);
    for (const s of [-1, 1])
      shoot(w / 2, y, s * (1.12 - t * 0.55 + r() * 0.16), w * 0.5 * (1 - t * 0.66) * (0.78 + r() * 0.26), 1);
  }
  shoot(w / 2, h, 0, h * 0.97, 1.1);
  if (snowy)
    for (let i = 0; i < 46; i++) {
      const t = r(),
        s = (r() - 0.5) * w * 0.62 * (1 - t * 0.7);
      x.fillStyle = r() < 0.5 ? '#ffffff' : '#e6eefb';
      x.beginPath();
      x.ellipse(
        w / 2 + s,
        h * (0.95 - t * 0.8) - Math.abs(s) * 0.4,
        5 + r() * 13,
        3 + r() * 6,
        (s > 0 ? -1 : 1) * 0.7,
        0,
        7,
      );
      x.fill();
    }
};
const KIND = {
  fir: { tex: () => paint(256, 384, bough(5, 0)), w: 0.66, flat: 1 },
  firsnow: { tex: () => paint(256, 384, bough(9, 1)), w: 0.66, flat: 1 },
  twig: { tex: () => paint(384, 384, branch(4, ['#6a5c50', '#7a6b5d', '#5a4d43'], 1.5, 0.7, 0.8)), w: 1 },
  pale: { tex: () => paint(384, 384, branch(12, ['#b3a897', '#9c8f80', '#c6bcab'], 1.2, 0.5, 0.6)), w: 0.9 },
  whip: {
    tex: () => paint(384, 384, branch(21, ['#a4582f', '#b86a3a', '#8e4a28', '#c47c48'], 0.95, 0.4, 0.75)),
    w: 0.95,
  },
  bush: { tex: () => paint(384, 384, branch(33, ['#7d5a48', '#6b4a3e', '#92705a'], 1.7, 0.8, 0.9)), w: 1.25 },
};
/** two sheets that cross, or for a bough one that hangs over and a low ridge along it */
const sheet = (w, flat) => {
  const P = [],
    N = [],
    U = [],
    I = [],
    seg = flat ? 4 : 1;
  for (const turn of flat ? [0, 1] : [0, 1]) {
    const b = P.length / 3;
    for (let i = 0; i <= seg; i++)
      for (const s of [-1, 1]) {
        const t = i / seg,
          a = (s * w) / 2;
        if (flat) {
          const lift = 0.2 * t - 0.42 * t * t;
          P.push(turn ? a * 0.42 : a, t, turn ? lift - Math.abs(a) * 0.9 * s + 0.02 : lift - Math.abs(a) * 0.22);
          N.push(s * 0.35, 0.25, 0.9);
        } else {
          P.push(turn ? 0 : a, t, turn ? a : 0);
          N.push(turn ? 0.3 : s * 0.3, 0.5, turn ? s * 0.3 : 0.4);
        }
        U.push(s * 0.5 + 0.5, t);
      }
    for (let i = 0; i < seg; i++) {
      const k = b + i * 2;
      I.push(k, k + 1, k + 3, k, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
};
export function growTwigs(cards, scene, tint = {}) {
  const all = new THREE.Group();
  for (const [kind, list] of Object.entries(cards || {})) {
    const k = KIND[kind];
    if (!k || !list.length) continue;
    const m = new THREE.MeshStandardMaterial({
      map: k.tex(),
      alphaTest: k.flat ? 0.4 : 0.34,
      side: THREE.DoubleSide,
      roughness: 0.9,
      envMapIntensity: 0.8,
    });
    m.alphaToCoverage = true;
    /* thin things catch more sun than sky, and the sky is very blue */
    m.color.setRGB(...(tint[kind] || kind === 'pale' ? [1.08, 0.98, 0.76] : [1.25, 1.05, 0.62]));
    /* both sides lit alike: a leaf has no back */
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\n normal=normalize(vNormal);',
      );
    };
    const o = new THREE.InstancedMesh(sheet(k.w, k.flat), m, list.length),
      M = new THREE.Matrix4(),
      X = new THREE.Vector3(),
      Y = new THREE.Vector3(),
      Z = new THREE.Vector3(),
      c = new THREE.Color();
    list.forEach((q, i) => {
      Y.set(q[3], q[4], q[5]).normalize();
      Z.set(0, 1, 0).addScaledVector(Y, -Y.y);
      if (Z.lengthSq() < 0.01) Z.set(Math.sin(i * 7.1), 0, Math.cos(i * 7.1)).addScaledVector(Y, -Y.dot(Z));
      Z.normalize();
      X.crossVectors(Y, Z);
      if (!k.flat) X.applyAxisAngle(Y, i * 1.7), Z.applyAxisAngle(Y, i * 1.7);
      M.makeBasis(X.multiplyScalar(q[6]), Y.multiplyScalar(q[6]), Z.multiplyScalar(q[6])).setPosition(q[0], q[1], q[2]);
      o.setMatrixAt(i, M);
      const g = 0.72 + 0.5 * (q[7] ?? 0.5);
      o.setColorAt(i, c.setRGB(g, g, g));
    });
    o.castShadow = o.receiveShadow = true;
    o.computeBoundingSphere();
    all.add(o);
  }
  scene.add(all);
  return all;
}
