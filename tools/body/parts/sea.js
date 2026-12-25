// An older head of hair: thin and brushed back in front, full at the sides and the neck, and on the crown behind a bald patch with hair all
// round it, like a sea between its coasts. And the sunglasses somebody has pushed up into long hair.
import { bone, mirror, smax, smin, smooth, union } from '../sdf.js';
import { cut, hairs, lock } from './hair.js';
import { skullOnly } from './head.js';
const C = [0, 1.49, -0.012],
  R = 0.114,
  LAT = 0.68; // the middle of the patch: this high up the back of the head, radians
/** the coast, in centimetres as seen from behind: right, up */
const COAST = [
    [-5.3, 0.1], [-4.2, 1.3], [-2.9, 1.9], [-1.7, 2.2], [-0.9, 1.5], [-0.1, 0.9], [0.5, 1.5], [1.1, 2.0], [2.2, 1.5], [3.3, 1.7],
    [4.6, 1.1], [5.3, 0.1], [5.0, -1.3], [3.6, -2.1], [2.1, -1.8], [0.9, -2.4], [-0.5, -2.1], [-1.3, -1.1], [-2.7, -1.0], [-4.4, -0.9],
  ].map((p) => p.map((v) => v / 93)), // prettier-ignore
  /** metres to the coast along the skin, negative on the bare side */
  shore = (x, y, z) => {
    const a = Math.atan2(-x, -(z - C[2])),
      q = Math.hypot(x, z - C[2]),
      lat = Math.atan2(y - C[1], q),
      u = R * a * Math.cos(Math.min(lat, 1.2)),
      v = R * (lat - LAT);
    if (Math.abs(a) > 1.9) return 0.09;
    let d = 1e9,
      odd = false;
    for (let i = 0, j = COAST.length - 1; i < COAST.length; j = i++) {
      const [x0, y0] = COAST[j],
        [x1, y1] = COAST[i],
        ex = x1 - x0,
        ey = y1 - y0,
        t = Math.max(0, Math.min(1, ((u - x0) * ex + (v - y0) * ey) / (ex * ex + ey * ey)));
      d = Math.min(d, Math.hypot(u - x0 - ex * t, v - y0 - ey * t));
      if (y0 > v !== y1 > v && u < ((x1 - x0) * (v - y0)) / (y1 - y0) + x0) odd = !odd;
    }
    return odd ? -d : d;
  };
/** the front of the hair: how far behind the hairline, metres */
const FRONT = [
    [-62, 1.488], [-54, 1.536], [-44, 1.578], [-30, 1.59], [-14, 1.581], [0, 1.577], [15, 1.583], [30, 1.592], [44, 1.58], [54, 1.538], [62, 1.488],
  ], // prettier-ignore
  brow = (x, z) => {
    const a = (Math.atan2(x, z - C[2]) * 180) / Math.PI;
    if (Math.abs(a) > 61) return 9;
    let i = 0;
    while (i < FRONT.length - 2 && a > FRONT[i + 1][0]) i++;
    const [p, q] = [FRONT[i], FRONT[i + 1]];
    return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]);
  };
const full = cut('ebb', {
  nape: true,
  tris: 3400,
  edge: [
    [-180, 1.345], [-160, 1.342], [-140, 1.352], [-124, 1.388], [-112, 1.434], [-100, 1.462], [-88, 1.452], [-78, 1.434], [-70, 1.436],
    ...FRONT,
    [70, 1.436], [78, 1.434], [88, 1.452], [100, 1.462], [112, 1.434], [124, 1.388], [140, 1.352], [160, 1.342], [180, 1.345],
  ], // prettier-ignore
  lift: (e, y, x, z) => 0.0035 + 0.0095 * smooth(0, 0.045, e) * (1 - 0.45 * smooth(1.57, 1.61, y) * smooth(-0.04, 0.02, z)),
  join: 0.0035,
  melt: 0.007,
  lock: { ridge: 0.14, n: 14 },
  locks: [
    // the temples, back over the ears
    ...[1, -1].flatMap((s) => [
      [
        [s * 56, 32, 0.006, 0.014, 0.008],
        [s * 78, 24, 0.0185, 0.024, 0.0125],
        [s * 104, 10, 0.021, 0.025, 0.013],
        [s * 126, -6, 0.021, 0.018, 0.011],
        [s * 140, -18 - s * 3, 0.03, 0.002, 0.003],
      ],
      [
        [s * 68, 12, 0.006, 0.012, 0.008],
        [s * 80, 6, 0.0165, 0.017, 0.0105],
        [s * 94, 3, 0.0225, 0.014, 0.01],
        [s * 108, -3, 0.029, 0.002, 0.003],
      ],
    ]),
    // over the collar
    [
      [0.052, 1.47, -0.114, 0.026, 0.01, 1],
      [0.05, 1.41, -0.103, 0.03, 0.013, 1],
      [0.04, 1.362, -0.08, 0.022, 0.012, 1],
      [0.05, 1.326, -0.09, 0.002, 0.003, 1],
    ],
    [
      [-0.02, 1.47, -0.128, 0.03, 0.01, 1],
      [-0.024, 1.41, -0.112, 0.033, 0.013, 1],
      [-0.022, 1.358, -0.085, 0.024, 0.012, 1],
      [-0.036, 1.322, -0.096, 0.002, 0.003, 1],
    ],
  ],
  top: [
    // what is left on top, brushed straight back and never reaching the patch
    [
      [4, 53, 0.003, 0.016, 0.006],
      [3, 66, 0.0075, 0.024, 0.0075],
      [0, 80, 0.0085, 0.024, 0.0075],
      [180, 88, 0.006, 0.004, 0.004],
    ],
    [
      [-24, 53, 0.003, 0.012, 0.006],
      [-34, 66, 0.0075, 0.019, 0.0075],
      [-66, 74, 0.008, 0.02, 0.0075],
      [-112, 70, 0.006, 0.003, 0.004],
    ],
    [
      [28, 53, 0.003, 0.012, 0.006],
      [38, 66, 0.0075, 0.019, 0.0075],
      [70, 73, 0.008, 0.02, 0.0075],
      [112, 69, 0.006, 0.003, 0.004],
    ],
    // three that will not lie down
    [
      [-16, 66, 0.006, 0.006, 0.0045],
      [-0.04, 1.63, 0.022, 0.0058, 0.0042, 1],
      [-0.062, 1.64, 0.002, 0.0046, 0.0036, 1],
      [-0.08, 1.637, -0.016, 0.001, 0.002, 1],
    ],
    [
      [-4, 70, 0.006, 0.006, 0.0045],
      [-0.012, 1.638, 0.012, 0.0056, 0.0042, 1],
      [-0.028, 1.651, -0.012, 0.0044, 0.0036, 1],
      [-0.044, 1.652, -0.032, 0.001, 0.002, 1],
    ],
    [
      [20, 70, 0.006, 0.006, 0.0045],
      [0.034, 1.633, 0.004, 0.0056, 0.0042, 1],
      [0.05, 1.638, -0.022, 0.001, 0.002, 1],
    ],
  ],
  shine: [
    [0, 0.25, 0.65, 0.28],
    [2, 0.25, 0.65, 0.28],
  ],
  // it thins out towards the bare skin: behind, and at the hairline in front
  tint: (x, y, z) => {
    const s = shore(x, y, z),
      f = z > 0.045 ? y - brow(x, z) + 0.011 * smooth(0.055, 0.075, Math.abs(x)) : 1;
    return Math.max(smooth(0.0135, 0.001, s), 0.8 * smooth(0.011, 0, f));
  },
});
const ebb = {
  ...full,
  f: (x, y, z) => {
    const d = full.f(x, y, z);
    if (z > 0 || y < 1.5 || d > 0.03) return d;
    // the hair goes down into the skin over a finger's breadth, and under it where the head is bare
    return smax(d, skullOnly(x, y, z) - Math.max(-0.006, Math.min(0.03, shore(x, y, z) * 0.75 - 0.0012)), 0.004);
  },
  weight: (x, y, z) => (z < 0 && y > 1.5 && shore(x, y, z) < 0.017 && shore(x, y, z) > -0.004 ? 5 : 1),
  meta: { bare: 1 },
};
export const seaHair = [ebb];
// ---- sunglasses, pushed up: they lie on the hair just behind the fringe, the arms go down into it over the ears
const lob = hairs.find((h) => h.name === 'lob').f,
  N = [0, 0.8, 0.6], // where the lenses look
  V = [0, 0.6, -0.8], // up along them, that is back over the head
  O = (() => {
    let q = 0.2;
    const c = [0, 1.5, 0.0];
    for (let i = 0; i < 60; i++) {
      const d = lob(c[0] + N[0] * q, c[1] + N[1] * q, c[2] + N[2] * q);
      if (d < 2e-4) break;
      q -= d * 0.7;
    }
    return c.map((v, k) => v + N[k] * (q + 0.004));
  })(),
  EX = 0.041,
  plate = (x, y, z) => {
    const p = [x - O[0], y - O[1], z - O[2]],
      v = p[1] * V[1] + p[2] * V[2],
      n = p[1] * N[1] + p[2] * N[2] + 3.1 * x * x + 2.2 * v * v;
    return [v, n];
  },
  oval = (x, v, w, h) => {
    const a = (Math.abs(x) - EX) / (w * (1 + (0.14 * -v) / h)),
      b = v / h;
    return (Math.pow(Math.pow(Math.abs(a), 2.7) + Math.pow(Math.abs(b), 2.7), 1 / 2.7) - 1) * h;
  },
  lens = (x, y, z) => {
    const [v, n] = plate(x, y, z);
    return smax(oval(x, v, 0.0325, 0.0225), Math.abs(n - 0.001) - 0.0026, 0.0015);
  },
  rim = (x, y, z) => {
    const [v, n] = plate(x, y, z);
    return smax(Math.abs(oval(x, v, 0.0345, 0.0245)) - 0.0031, Math.abs(n) - 0.0042, 0.0015);
  },
  on = (x, v, n = 0) => [0, 1, 2].map((k) => O[k] + (k ? 0 : x) + V[k] * v + N[k] * (n - 3.1 * x * x - 2.2 * v * v)),
  arms = mirror(
    union(
      0,
      bone(on(0.074, 0.012), on(0.09, 0.012, -0.004), 0.0036, 0.0036),
      bone(on(0.09, 0.012, -0.004), [0.118, 1.5, -0.03], 0.0036, 0.003),
    ),
  ),
  bridge = mirror(bone(on(0, 0.006, 0.001), on(0.0105, 0.004), 0.0032, 0.0032)),
  shades = (x, y, z) =>
    Math.min(smin(smin(rim(x, y, z), bridge(x, y, z), 0.002), arms(x, y, z), 0.002), lens(x, y, z));
export const seaExtras = [
  {
    name: 'shades',
    f: shades,
    box: [
      [-0.14, 1.48, -0.06],
      [0.14, 1.72, 0.15],
    ],
    cell: 0.0021,
    tris: 1500,
    aoMin: 1,
    bind: { kind: 'head' },
    areas: [
      {
        id: 'glint',
        f: (x, y, z) => {
          const [v] = plate(x, y, z),
            s = Math.sign(x) || 1,
            u = x - s * EX;
          return lens(x, y, z) > 0.001 ? 1 : Math.max(Math.abs(u * 0.8 + v * 0.6 + 0.007) - 0.0042, oval(x, v, 0.027, 0.017));
        },
      },
      { id: 'lens', f: (x, y, z) => lens(x, y, z) - 0.0006 },
    ],
  },
];
void lock;
