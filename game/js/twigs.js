// Fine foliage that would be too much to draw as geometry: fir boughs, bare twigs and willow whips, each a small painted card, many times over.
// A place lists them in its file as `cards`: { kind: [[x, y, z, dx, dy, dz, length, colour 0..1], ...] }. See card() in assets-src/winterkit.py.
// Balls pass between the twigs; branches, trunks and the inside of a fir are solid like everything else.
import * as THREE from 'three';
const rnd = (s) => () => ((s = (s * 16807) % 2147483647), s / 2147483647);
const paint = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  draw(x, w, h);
  /* the colour under see-through pixels counts too once a picture shrinks: without this, thin twigs get a black rim */
  const D = x.getImageData(0, 0, w, h).data,
    m = [0, 0, 0, 0];
  for (let i = 0; i < D.length; i += 4) if (D[i + 3] > 200) for (let k = 0; k < 4; k++) m[k] += k < 3 ? D[i + k] : 1;
  const o = new Uint8Array(D.length);
  for (let y = 0; y < h; y++)
    for (let q = 0; q < w; q++) {
      const i = (y * w + q) * 4,
        j = ((h - 1 - y) * w + q) * 4,
        seen = D[i + 3] > 24;
      for (let k = 0; k < 3; k++) o[j + k] = seen ? D[i + k] : m[k] / (m[3] || 1);
      o[j + 3] = D[i + 3];
    }
  const t = new THREE.DataTexture(o, w, h);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
};
/** a branch as it grows, from the middle of the bottom edge: a stem that gets thinner all the way, shoots left and right by turns, theirs again.
 *  o: stems, wide (how far shoots stand off), every (shoots a stem), up (how much they turn back up), thick, leaf [length, width, how many], leaves, snow */
const branch = (seed, col, o) => (x, w, h) => {
  const r = rnd(seed),
    tips = [];
  x.lineCap = 'round';
  const go = (px, py, a, l, t, n) => {
    const seg = Math.max(4, Math.round(l / 9)),
      side = r() < 0.5 ? 1 : -1,
      bend = (r() - 0.5) * 0.05;
    let next = 0.16 + r() * 0.1,
      k = 0;
    x.strokeStyle = col[(r() * col.length) | 0];
    const own = x.strokeStyle;
    for (let i = 0; i < seg; i++) {
      const u = i / seg,
        q = Math.max(0.75, t * (1 - u * 0.82));
      a += bend + (r() - 0.5) * 0.09 - a * 0.012 * o.up;
      const ex = px + (Math.sin(a) * l) / seg,
        ey = py - (Math.cos(a) * l) / seg;
      x.strokeStyle = own;
      x.lineWidth = q;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(ex, ey);
      x.stroke();
      px = ex;
      py = ey;
      if (n > 0 && u > next) {
        next += (0.8 / o.every) * (0.7 + r() * 0.6);
        k++;
        const b = a + (k % 2 ? side : -side) * o.wide * (0.65 + r() * 0.6);
        go(px, py, b, l * (0.62 - 0.36 * u) * (0.7 + r() * 0.5), q * 0.68, n - 1);
      }
      if (n < 2 || u > 0.6) tips.push([px, py, a]);
    }
  };
  for (let i = 0; i < o.stems; i++)
    go(w / 2, h, (i - (o.stems - 1) / 2) * 0.42 + (r() - 0.5) * 0.12, h * (0.72 + r() * 0.18), o.thick, 3);
  for (const [px, py, a] of tips) {
    if (o.leaf && r() < o.leaf[2])
      for (const s of [-1, 1]) {
        const b = a + s * (0.5 + r() * 0.6),
          q = o.leaf[0] * (0.6 + r() * 0.7);
        x.fillStyle = o.leaves[(r() * o.leaves.length) | 0];
        x.beginPath();
        x.ellipse(px + Math.sin(b) * q, py - Math.cos(b) * q, o.leaf[1], q, b, 0, 7);
        x.fill();
      }
    if (o.snow && r() < o.snow) {
      x.fillStyle = r() < 0.6 ? '#ffffff' : '#dfe8f6';
      x.beginPath();
      x.ellipse(px, py - 1, 3 + r() * 6, 1.8 + r() * 3, (r() - 0.5) * 0.8, 0, 7);
      x.fill();
    }
  }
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
/** a hedge that kept its brown leaves. snowy: some lies on them */
const leafy = (seed, snowy) => (x, w, h) => {
  const r = rnd(seed),
    cols = ['#6e5040', '#8a6248', '#58402f', '#7d6a48', '#a07a58'];
  branch(seed, ['#4a3a30'], { stems: 3, wide: 0.7, every: 6, up: 0.4, thick: 4 })(x, w, h);
  for (let i = 0; i < 330; i++) {
    const t = Math.sqrt(r()),
      a = (r() - 0.5) * 1.5,
      q = 7 + r() * 9;
    x.save();
    x.translate(w / 2 + Math.sin(a) * h * 0.92 * t, h - Math.cos(a) * h * 0.92 * t);
    x.rotate(r() * 6.3);
    x.fillStyle = snowy && r() < 0.5 ? (r() < 0.5 ? '#fff' : '#e3ecfa') : cols[(r() * cols.length) | 0];
    x.beginPath();
    x.ellipse(0, 0, q * 0.42, q, 0, 0, 7);
    x.fill();
    x.fillStyle = 'rgba(0,0,0,.22)';
    x.beginPath();
    x.ellipse(q * 0.12, 0, q * 0.12, q * 0.9, 0, 0, 7);
    x.fill();
    x.restore();
  }
};
/* thin: fine twigs, which fade into the sky as they shrink instead of clotting */
const bare = (seed, col, o, w = 0.9, px = 512) => ({
  tex: () => paint(px, px, branch(seed, col, { stems: 1, wide: 0.7, every: 7, up: 1, thick: 4.4, ...o })),
  w,
  thin: 1,
});
const KIND = {
  fir: { tex: () => paint(448, 672, bough(5, 0)), w: 0.66, flat: 1 },
  firsnow: { tex: () => paint(448, 672, bough(9, 1)), w: 0.66, flat: 1 },
  twig: bare(4, ['#6a6050', '#7a705d', '#5a5243'], { every: 8 }),
  pale: bare(12, ['#857a6a', '#6f6456', '#978b79'], { wide: 0.5, every: 9, up: 2 }, 0.8),
  whip: bare(
    21,
    ['#7c4a30', '#8f5a3a', '#643d28', '#9c6a48'],
    { stems: 2, wide: 0.42, every: 6, up: 1.6, thick: 3.6 },
    0.85,
  ),
  bush: bare(33, ['#7d5a48', '#6b4a3e', '#92705a'], { stems: 2, wide: 0.75, snow: 0.006 }),
  sage: bare(6, ['#6b6250', '#7a7060'], {
    stems: 2,
    wide: 0.6,
    every: 9,
    leaf: [4.5, 1.3, 0.42],
    leaves: ['#8a917a', '#747c66', '#9ea48e', '#666c58'],
    snow: 0.05,
  }),
  seed: bare(17, ['#8a7a5e', '#75674f', '#9d8d70'], {
    stems: 3,
    wide: 0.34,
    every: 6,
    up: 2,
    thick: 3,
    leaf: [3, 1.5, 0.3],
    leaves: ['#6f5f48', '#a3947a'],
    snow: 0.035,
  }),
  rose: bare(25, ['#4a4636', '#5a5442'], {
    stems: 2,
    wide: 0.5,
    every: 9,
    up: 1.4,
    leaf: [6, 1.2, 0.8],
    leaves: ['#46543a', '#3a4832', '#5a6848', '#647252'],
    snow: 0.04,
  }),
  dark: bare(
    29,
    ['#23241f'],
    {
      stems: 2,
      wide: 0.6,
      every: 8,
      leaf: [6.5, 1.8, 0.9],
      leaves: ['#20251e', '#2a3026', '#171a16', '#343b2e'],
      snow: 0.004,
    },
    1,
    256,
  ),
  hedge: { tex: () => paint(256, 256, leafy(3, 0)), w: 1.1 },
  hedgesnow: { tex: () => paint(256, 256, leafy(8, 1)), w: 1.1 },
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
    m.customProgramCacheKey = () => 'card' + !!k.thin;
    /* thin things catch more sun than sky, and the sky is very blue */
    m.color.setRGB(
      ...(tint[kind] || k.flat
        ? [1.4, 1.15, 0.52]
        : kind.startsWith('hedge')
          ? [0.52, 0.45, 0.33]
          : /sage|seed|rose/.test(kind)
            ? [0.8, 0.78, 0.62]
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
      if (k.thin)
        /* how much of a pixel a twig covers, kept up a little as the picture shrinks */
        s.fragmentShader = s.fragmentShader.replace(
          '#include <alphatest_fragment>',
          'vec2 tq=vMapUv*vec2(textureSize(map,0)); float mp=max(0.,.5*log2(max(dot(dFdx(tq),dFdx(tq)),dot(dFdy(tq),dFdy(tq))))); diffuseColor.a=min(1.,diffuseColor.a*(1.05+mp*.20)); if(diffuseColor.a<.07) discard;',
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
    o.castShadow = !/pale|hedge|sage|seed|rose|dark/.test(kind);
    o.receiveShadow = true;
    o.layers.set(1); /* the mirror in the ball leaves them out: nobody could see them there */
    o.computeBoundingSphere();
    all.add(o);
  }
  scene.add(all);
  return all;
}
