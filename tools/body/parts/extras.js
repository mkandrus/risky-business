// Small things: the low sling.
import { ball, blade, bone, box, cord, egg, frame, mirror, norm, smax, smin, union } from '../sdf.js';
import { gradient } from '../mesh.js';
import { around } from './make.js';
import { flesh } from './skin.js';
import { tops } from './tops.js';
// ---- sling: a green strap over their left shoulder, a little orange bag riding on the right hip
const chest = tops.find((q) => q.name === 'tee').solid,
  ring = around({ a: [0, 0.76, 0], b: [0, 1.32, 0] }, (x, y, z) => (Math.abs(x) > 0.2 ? 0.05 : chest(x, y, z)), 0.24),
  over = (x, z) => {
    let y = 1.4;
    for (let i = 0; i < 60; i++) {
      const d = chest(x, y, z);
      if (d < 1e-4) break;
      y -= d * 0.7;
    }
    return [x, y + 0.004, z];
  },
  h = (y) => (y - 0.76) / 0.56,
  lift = (p, k = 0.0075) => {
    const l = Math.hypot(p[0], p[2]) || 1;
    return [p[0] + (p[0] / l) * k, p[1], p[2] + (p[2] / l) * k];
  },
  // [height, degrees] down the chest and down the back, filled in so the strap follows the cloth
  trail = (list, n = 3) => {
    const out = [];
    list.forEach(([y, a], i) => {
      const [y1, a1] = list[i + 1] || [];
      for (let k = 0; k < (y1 === undefined ? 1 : n); k++)
        out.push(lift(ring(h(y + ((y1 - y || 0) * k) / n), a + ((a1 - a || 0) * k) / n)));
    });
    return out;
  },
  path = [
    [-0.18, 0.874, 0.02],
    ...trail([
      [0.915, 80],
      [0.95, 68],
      [1.0, 47],
      [1.07, 18],
      [1.13, -6],
      [1.19, -25],
    ]),
    over(0.058, 0.026),
    over(0.062, -0.012),
    over(0.058, -0.052),
    ...trail([
      [1.185, -143],
      [1.14, -139],
      [1.09, -150],
      [1.04, -177],
      [0.99, -206],
      [0.95, -226],
      [0.915, -240],
    ]),
    [-0.168, 0.874, -0.086],
  ],
  // no kinks, and never inside the cloth
  smoothed = [0, 1, 2, 3].reduce(
    (l) =>
      l.map((p, i) => {
        if (!l[i - 1] || !l[i + 1]) return p;
        const q = p.map((v, k) => (l[i - 1][k] + 2 * v + l[i + 1][k]) / 4),
          n = gradient(chest, ...q, 0.004),
          d = Math.max(0, 0.0065 - chest(...q));
        return q.map((v, k) => v + n[k] * d);
      }),
    path,
  ),
  strapF = blade(
    smoothed.map((p) => [...p, 0.0165, 0.0055]),
    { from: [0.02, 1.05, -0.005], n: 72, ridge: 0 },
  ),
  ax = frame(norm([-0.96, 0, -0.18]), [0, 1, 0.05]),
  C = [-0.192, 0.8, -0.032],
  at = (a, b, c) => [0, 1, 2].map((i) => C[i] + ax[0][i] * a + ax[1][i] * b + ax[2][i] * c),
  pouch = box(C, [0.066, 0.05, 0.024], 0.018, ax),
  lid = box(at(0, 0.02, 0.003), [0.068, 0.032, 0.0265], 0.014, ax),
  clip = box(at(0, -0.01, 0.0285), [0.013, 0.0125, 0.004], 0.003, ax),
  charm = union(
    0,
    ball(at(0.05, -0.062, 0.022), 0.0165),
    bone(at(0.046, -0.02, 0.026), at(0.05, -0.05, 0.024), 0.0022),
  ),
  hang = union(
    0,
    bone(at(-0.05, 0.045, 0), [-0.165, 0.876, -0.086], 0.007),
    bone(at(0.045, 0.045, 0), [-0.176, 0.876, 0.026], 0.007),
  ),
  bagF = (x, y, z) =>
    Math.min(
      smin(smin(smin(pouch(x, y, z), lid(x, y, z), 0.0015), clip(x, y, z), 0.001), hang(x, y, z), 0.004),
      charm(x, y, z),
    );
// ---- pendant: a garnet on a thin gold chain, lying on the skin in an open collar
const chestAt = (x, y, up) => {
    let z = 0.2;
    for (let k = 0; k < 60; k++) {
      const d = flesh(x, y, z);
      if (d < 2e-4) break;
      z -= d * 0.7;
    }
    return [x, y, z + up];
  },
  chainF = mirror(
    cord(
      [
        [0.05, 1.27],
        [0.043, 1.243],
        [0.03, 1.215],
        [0.015, 1.192],
        [0, 1.182],
      ].map(([x, y]) => [...chestAt(x, y, 0.0016), 0.0019]),
      0,
      8,
    ),
  ),
  stoneF = egg(chestAt(0, 1.168, 0.004), [0.0082, 0.0125, 0.006]);
export const extras = [
  {
    name: 'pendant',
    f: (x, y, z) => Math.min(chainF(x, y, z), stoneF(x, y, z)),
    box: [
      [-0.07, 1.14, 0],
      [0.07, 1.29, 0.13],
    ],
    cell: 0.0014,
    tris: 700,
    bind: { kind: 'skin' },
    areas: [{ id: 'stone', f: (x, y, z) => stoneF(x, y, z) - 0.0006 }],
  },
  {
    name: 'strap',
    f: strapF,
    box: [
      [-0.25, 0.8, -0.18],
      [0.15, 1.36, 0.18],
    ],
    cell: 0.0032,
    tris: 1100,
    bind: { kind: 'cloth' },
    areas: [{ id: 'strap', f: () => -1 }],
  },
  {
    name: 'pouch',
    f: bagF,
    box: [
      [-0.27, 0.7, -0.14],
      [-0.12, 0.9, 0.08],
    ],
    cell: 0.0029,
    tris: 1000,
    bind: { kind: 'cloth', bag: 1 },
    areas: [
      { id: 'lid', f: (x, y, z) => lid(x, y, z) - 0.0012 },
      { id: 'clip', f: (x, y, z) => clip(x, y, z) - 0.0008 },
      { id: 'charm', f: (x, y, z) => charm(x, y, z) - 0.001 },
      { id: 'strap', f: (x, y, z) => hang(x, y, z) - 0.001 },
    ],
  },
];
