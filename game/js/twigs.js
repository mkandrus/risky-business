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
/** a fir bough from above: the stick, side shoots with side shoots of their own, fine needles, and on some a little snow */
const bough = (seed, snowy) => (x, w, h) => {
  const r = rnd(seed),
    G = ['#1f301b', '#2a4023', '#354e2b', '#425c35', '#52703f'];
  x.lineCap = 'round';
  const shoot = (px, py, a, l, k) => {
    const n = Math.round(l / 2.6),
      bend = (r() - 0.5) * 0.5;
    for (let i = 0; i < n; i++) {
      const t = i / n,
        b = a + bend * t,
        cx = px + Math.sin(b) * l * t,
        cy = py - Math.cos(b) * l * t;
      for (const s of [-1, 1]) {
        const c = b + s * (0.6 + r() * 0.5),
          q = (8 + r() * 8) * (1 - t * 0.5) * k;
        x.strokeStyle = G[Math.min(4, (r() * 3.2 + t * 2.2) | 0)];
        x.lineWidth = 1.7;
        x.beginPath();
        x.moveTo(cx, cy);
        x.lineTo(cx + Math.sin(c) * q, cy - Math.cos(c) * q);
        x.stroke();
      }
      if (k > 0.9 && l > 60 && i % 9 === 5)
        for (const s of [-1, 1]) shoot(cx, cy, b + s * (0.75 + r() * 0.2), l * 0.36 * (1.1 - t), 0.8);
    }
  };
  x.strokeStyle = '#4a3a2a';
  x.lineWidth = 5;
  x.beginPath();
  x.moveTo(w / 2, h);
  x.lineTo(w / 2, h * 0.1);
  x.stroke();
  for (let i = 0; i < 17; i++) {
    const t = i / 17,
      y = h * (0.99 - t * 0.88);
    for (const s of [-1, 1])
      if (r() > 0.06)
        shoot(
          w / 2,
          y + (r() - 0.5) * 14,
          s * (1.1 - t * 0.55 + r() * 0.2),
          w * 0.5 * (1 - t * 0.7) * (0.62 + r() * 0.42),
          1,
        );
  }
  shoot(w / 2, h, 0, h * 0.97, 1.1);
  if (snowy)
    for (let i = 0; i < 90; i++) {
      const t = r(),
        s = (r() - 0.5) * w * 0.66 * (1 - t * 0.75);
      x.fillStyle = r() < 0.6 ? '#ffffff' : '#dfe9f8';
      x.beginPath();
      x.ellipse(
        w / 2 + s,
        h * (0.95 - t * 0.82) - Math.abs(s) * 0.4,
        5 + r() * 20,
        3 + r() * 8,
        (s > 0 ? -1 : 1) * 0.7,
        0,
        7,
      );
      x.fill();
    }
};
/** stems with leaves: a hedge that kept its brown ones, or sage. snowy: some lies on them */
const leafy = (seed, stem, cols, long, snowy) => (x, w, h) => {
  const r = rnd(seed);
  branch(seed, stem, 1.3, 0.7, 0.9)(x, w, h);
  for (let i = 0; i < (long ? 420 : 330); i++) {
    const t = Math.sqrt(r()),
      a = (r() - 0.5) * 1.5,
      px = w / 2 + Math.sin(a) * h * 0.92 * t,
      py = h - Math.cos(a) * h * 0.92 * t,
      q = (long ? 13 : 7) + r() * (long ? 11 : 9);
    x.save();
    x.translate(px, py);
    x.rotate(long ? a + (r() - 0.5) * 0.9 : r() * 6.3);
    x.fillStyle = snowy && r() < 0.5 ? (r() < 0.5 ? '#fff' : '#e3ecfa') : cols[(r() * cols.length) | 0];
    x.beginPath();
    x.ellipse(0, 0, long ? 2.6 : q * 0.42, q, 0, 0, 7);
    x.fill();
    x.fillStyle = 'rgba(0,0,0,.22)';
    x.beginPath();
    x.ellipse(q * 0.12, 0, long ? 1 : q * 0.12, q * 0.9, 0, 0, 7);
    x.fill();
    x.restore();
  }
};
const KIND = {
  fir: { tex: () => paint(448, 672, bough(5, 0)), w: 0.66, flat: 1 },
  firsnow: { tex: () => paint(448, 672, bough(9, 1)), w: 0.66, flat: 1 },
  twig: { tex: () => paint(384, 384, branch(4, ['#6a6050', '#7a705d', '#5a5243'], 1.5, 0.7, 0.8)), w: 1 },
  pale: { tex: () => paint(384, 384, branch(12, ['#b3a897', '#9c8f80', '#c6bcab'], 1.2, 0.5, 0.6)), w: 0.9 },
  whip: {
    tex: () => paint(384, 384, branch(21, ['#8a5236', '#9a6040', '#74452e', '#a87250', '#6a4634'], 0.95, 0.4, 0.75)),
    w: 0.95,
  },
  bush: { tex: () => paint(384, 384, branch(33, ['#7d5a48', '#6b4a3e', '#92705a'], 1.7, 0.8, 0.9)), w: 1.25 },
  hedge: {
    tex: () => paint(256, 256, leafy(3, ['#4a3a30'], ['#6e5040', '#8a6248', '#58402f', '#7d6a48', '#a07a58'], 0, 0)),
    w: 1.1,
  },
  hedgesnow: { tex: () => paint(256, 256, leafy(8, ['#4a3a30'], ['#6e5040', '#8a6248', '#7d6a48'], 0, 1)), w: 1.1 },
  sage: {
    tex: () => paint(384, 384, leafy(6, ['#6b6250'], ['#7d8a70', '#93a083', '#66745c', '#a3ad95', '#85866a'], 1, 1)),
    w: 1.1,
  },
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
    m.color.setRGB(
      ...(tint[kind] || k.flat
        ? [1.4, 1.15, 0.52]
        : kind.startsWith('hedge')
          ? [0.52, 0.45, 0.33]
          : kind === 'pale'
            ? [1.0, 0.98, 0.8]
            : [1.25, 1.05, 0.62]),
    );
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
    o.castShadow = !/pale|hedge|sage/.test(kind);
    o.receiveShadow = true;
    o.layers.set(1); /* the mirror in the ball leaves them out: nobody could see them there */
    o.computeBoundingSphere();
    all.add(o);
  }
  scene.add(all);
  return all;
}
