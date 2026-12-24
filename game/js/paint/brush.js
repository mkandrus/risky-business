// One hand paints everything: the sky, the leaves and the edges of every shadow come from the same brush, drawn here on a canvas.
import * as THREE from 'three';

/** small, repeatable random numbers */
export const dice = (seed) => {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
/** One stroke of a flat brush: a bundle of hairs that start and stop at slightly different places.
 *  o: { dry 0..1 how ragged the ends are, bend, hairs, taper, ink(i) colour of one hair } */
export function stroke(x, r, X, Y, len, wide, ang, o = {}) {
  const n = o.hairs || Math.max(5, Math.min(26, Math.round(wide / 1.6))),
    dry = o.dry ?? 0.35,
    bend = (o.bend ?? 0.12) * (r() - 0.5) * 2 * len,
    w = wide / n;
  x.save();
  x.translate(X, Y);
  x.rotate(ang);
  if (dry < 0.15 && !o.ink) {
    // a wet brush leaves one clean shape: blunt where it starts, thinner where it lifts
    const L = len / 2,
      W = wide * 0.66;
    x.fillStyle = x.strokeStyle;
    x.beginPath();
    x.moveTo(-L, bend * 0.2);
    x.bezierCurveTo(-L * 1.02, bend - W, L * 0.35, bend - W, L, -bend * 0.2);
    x.bezierCurveTo(L * 0.5, bend + W * 0.8, -L * 0.98, bend + W * 1.1, -L, bend * 0.2);
    x.fill();
    x.restore();
    return;
  }
  x.lineCap = 'butt';
  x.lineWidth = w * 1.5;
  let a = 0,
    b = 0;
  for (let i = 0; i < n; i++) {
    const v = (i + 0.5) / n - 0.5,
      round = Math.sqrt(Math.max(0, 1 - (v * 2) ** 2 * (o.taper ?? 0.55)));
    a = a * 0.55 + (r() - 0.35) * dry * 0.45 * len;
    b = b * 0.45 + (r() - 0.25) * dry * 0.8 * len;
    const L = (len / 2) * round,
      y = v * wide;
    if (o.ink) x.strokeStyle = o.ink(i, n);
    const at = -L + a * 0.6,
      to = L - b * 0.6;
    if (to - at < 1) continue;
    x.beginPath();
    x.moveTo(at, y);
    x.quadraticCurveTo(0, y + bend, to, y);
    x.stroke();
    // a hair that ran out of paint touches down once more
    if (dry > 0.2 && r() < dry * 0.5) {
      const g = to + (0.02 + r() * 0.06) * len;
      x.beginPath();
      x.moveTo(g, y);
      x.lineTo(g + (0.02 + r() * 0.08) * len, y);
      x.stroke();
    }
  }
  x.restore();
}
const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
};
/** The field that breaks every painted edge. Tiles. One texel answers "which stroke am I part of?":
 *  R a number that is the same all over one stroke, G the same per hair of the brush, B as R for much bigger strokes, A dry speckle */
export function strokeTexture(n = 512, seed = 7) {
  const layer = (count, len, wide, spread, o = {}) => {
    const [c, x] = canvas(n, n),
      r = dice(seed + count);
    x.fillStyle = '#808080';
    x.fillRect(0, 0, n, n);
    // values are dealt like cards, so every part of the range covers the same area
    for (let i = 0; i < count; i++) {
      const v = (i * 0.61803398875) % 1,
        X = r() * n,
        Y = r() * n,
        a = (r() + r() - 1) * spread + (o.lean || 0),
        L = len * n * (0.65 + r() * 0.7),
        W = wide * n * (0.6 + r() * 0.8),
        s = (r() * 1e9) | 0,
        R = L * 0.75;
      for (const dx of [-n, 0, n])
        for (const dy of [-n, 0, n]) {
          if (X + dx < -R || X + dx > n + R || Y + dy < -R || Y + dy > n + R) continue;
          const q = dice(s),
            g = Math.round(v * 255);
          const h = dice(s + 1);
          stroke(x, q, X + dx, Y + dy, L, W, a, {
            dry: o.dry ?? 0.4,
            ink: () => {
              const k = o.hair ? Math.round(h() * 255) : g;
              return `rgb(${k},${k},${k})`;
            },
          });
        }
    }
    return x.getImageData(0, 0, n, n).data;
  };
  // the big field is mostly nothing (mid grey), with a few long strokes well apart. The lighter or darker, the sooner one shows
  const accents = () => {
    const [, x] = canvas(n, n),
      r = dice(seed + 77),
      put = [];
    x.fillStyle = '#808080';
    x.fillRect(0, 0, n, n);
    for (let i = 0; i < 400 && put.length < 15; i++) {
      const X = r(),
        Y = r(),
        gap = (a, b) => Math.min(Math.abs(a - b), 1 - Math.abs(a - b));
      if (put.some((q) => gap(q[0], X) * 0.62 + gap(q[1], Y) < 0.17)) continue;
      const k = put.push([X, Y]),
        s = (r() * 1e9) | 0,
        big = k % 5 < 3,
        g = k % 2 ? 255 - k * 3 : k * 3,
        a = -0.22 + (r() - 0.5) * 0.7,
        L = n * (big ? 0.3 + r() * 0.16 : 0.13),
        W = n * (big ? 0.075 + r() * 0.045 : 0.035);
      for (const dx of [-n, 0, n])
        for (const dy of [-n, 0, n]) {
          const q = dice(s),
            o = { dry: 0.45, taper: 0.5, ink: () => `rgb(${g},${g},${g})` };
          stroke(x, q, X * n + dx, Y * n + dy, L, W, a, o);
          if (big) stroke(x, q, X * n + dx + L * 0.2, Y * n + dy + W * 0.8, L * 0.6, W * 0.8, a + 0.12, o);
        }
    }
    return x.getImageData(0, 0, n, n).data;
  };
  const R = layer(420, 0.17, 0.052, 1.0),
    G = layer(420, 0.17, 0.052, 1.0, { hair: 1 }),
    B = accents();
  const [, x] = canvas(n, n),
    r = dice(seed + 5);
  x.fillStyle = '#000';
  x.fillRect(0, 0, n, n);
  for (let i = 0; i < 2600; i++) {
    const v = Math.round(255 * r() ** 0.5),
      w = 1.2 + r() * 5,
      X = r() * n,
      Y = r() * n;
    x.fillStyle = `rgb(${v},${v},${v})`;
    for (const dx of [0, -n]) x.fillRect(X + dx, Y, w, 1 + r() * 1.6);
  }
  const A = x.getImageData(0, 0, n, n).data,
    d = new Uint8Array(n * n * 4);
  // stroke numbers are flattened to an even spread, so "the lower half" really is half of the wall
  const cum = new Uint32Array(257);
  for (let i = 0; i < R.length; i += 4) cum[R[i] + 1]++;
  for (let i = 1; i < 257; i++) cum[i] += cum[i - 1];
  for (let i = 0; i < n * n * 4; i += 4) {
    d[i] = (255 * (cum[R[i]] + cum[R[i] + 1])) / (2 * cum[256]);
    d[i + 1] = G[i];
    d[i + 2] = B[i];
    d[i + 3] = A[i];
  }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
/** Four dabs side by side, white on nothing: 0 a leaf, 1 two leaves, 2 a spray of three, 3 blades of grass */
export function dabTexture(n = 256) {
  const [c, x] = canvas(n * 4, n),
    r = dice(91);
  const cell = (i, f) => {
    x.save();
    x.beginPath();
    x.rect(i * n + 3, 3, n - 6, n - 6);
    x.clip();
    x.translate(i * n + n / 2, n / 2);
    f();
    x.restore();
  };
  /** one leaf, clean edged, its tip up */
  const leaf = (X, Y, L, W, a) => {
    x.save();
    x.translate(X * n, Y * n);
    x.rotate(a);
    x.fillStyle = '#fff';
    x.beginPath();
    x.moveTo(0, (L / 2) * n);
    x.bezierCurveTo(-W * n, L * 0.22 * n, -W * 0.8 * n, -L * 0.2 * n, W * 0.1 * n, (-L / 2) * n);
    x.bezierCurveTo(W * 0.95 * n, -L * 0.12 * n, W * 0.85 * n, L * 0.3 * n, 0, (L / 2) * n);
    x.fill();
    x.restore();
  };
  cell(0, () => leaf(0, 0, 0.92, 0.33, 0));
  cell(1, () => {
    leaf(-0.12, 0.04, 0.84, 0.26, -0.3);
    leaf(0.14, 0.1, 0.72, 0.24, 0.42);
  });
  cell(2, () => {
    leaf(-0.2, 0.05, 0.7, 0.18, -0.62);
    leaf(0, -0.03, 0.9, 0.2, 0);
    leaf(0.2, 0.05, 0.7, 0.18, 0.62);
  });
  cell(3, () => {
    x.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) {
      const b = (i / 5 - 0.5) * n * 0.46,
        t = b * 1.75 + (r() - 0.5) * n * 0.1,
        h = n * (0.62 + r() * 0.32) * (1 - Math.abs(i - 2.5) * 0.09),
        w = n * (0.045 + r() * 0.02);
      x.beginPath();
      x.moveTo(b - w, n * 0.5);
      x.quadraticCurveTo(b - w * 0.9, n * 0.5 - h * 0.55, t, n * 0.5 - h);
      x.quadraticCurveTo(b + w * 1.3, n * 0.5 - h * 0.5, b + w, n * 0.5);
      x.fill();
    }
  });
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  return t;
}
