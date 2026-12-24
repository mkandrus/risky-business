// Beards and moustaches: one clean flat shape each, laid on the face like a cut-out. No hairs.
import { smax, smooth } from '../sdf.js';
import { bare, headLight } from './head.js';
/** height of the line between beard and cheek, by distance from the middle */
const line = (P) => (x) => {
  let i = 0;
  while (i < P.length - 2 && x > P[i + 1][0]) i++;
  const [a, b] = [P[i], P[i + 1]];
  return a[1] + (b[1] - a[1]) * smooth(a[0], b[0], x);
};
const front = line([
    [0, 1.4135],
    [0.016, 1.4125],
    [0.034, 1.3995],
    [0.046, 1.387],
    [0.07, 1.387],
  ]),
  // seen from the side: from the corner of the mouth up to a point in front of the ear
  side = line([
    [0.002, 1.452],
    [0.014, 1.43],
    [0.032, 1.405],
    [0.055, 1.391],
    [0.08, 1.387],
  ]),
  cheekLine = (X, z) => {
    const k = smooth(0.042, 0.058, X);
    return front(X) * (1 - k) + side(z) * k;
  },
  /** the lips stay free */
  lips = (x, y) => (Math.hypot(x / 0.03, (y - 1.3915) / 0.0098) - 1) * 0.0098;
/** where a beard can grow, as a flat drawing: negative inside. Its back edge runs along the jaw to the chin, not straight down */
export const jawZone = (x, y, z) =>
  Math.max(y - cheekLine(Math.abs(x), z), -lips(x, y), 0.007 + Math.max(0, 1.4 - y) * 1.1 - z, 1.337 - y);
export const lipZone = (x, y, z) =>
  Math.max(jawZone(x, y, z), 1.391 - y - Math.max(0, Math.abs(x) - 0.028) * 0.9, Math.abs(x) - 0.041);
const laid = (zone, thick, o = {}) => ({
  f: (x, y, z) => {
    const s = bare(x, y, z);
    return smax(smax(s - thick(x, y, z), zone(x, y, z), 0.004), -s - 0.004, 0.001);
  },
  box: [
    [-0.115, 1.28, -0.07],
    [0.115, 1.475, 0.13],
  ],
  cell: 0.0024,
  tris: 900,
  aoMin: 0.7,
  nf: headLight,
  mixN: () => 0.6,
  bind: { kind: 'head' },
  ...o,
});
const chinOnly = (x, y, z) =>
    Math.max(
      Math.abs(x) - 0.031 - 0.25 * Math.max(0, 1.372 - y),
      y - 1.3745 + Math.abs(x) * 0.12,
      0.03 - z,
      1.318 - y,
      -lips(x, y),
    ),
  tash = (x, y, z) => {
    const X = Math.abs(x);
    // under the nose, over the lip, down past the corners of the mouth
    return Math.max(
      y - (1.4145 - 5.5 * x * x),
      X - 0.0445,
      1.3835 - y,
      0.04 - z, // only on the face, not on the back of the neck
      -(Math.hypot(x / 0.034, (y - 1.387) / 0.0135) - 1) * 0.0135,
    );
  };
const wings = (x, y, z) => {
  const X = Math.abs(x);
  return Math.max(
    Math.abs(y - 1.4085 + 0.35 * X - 9 * X * X) - 0.0066 * (1 - Math.pow(Math.min(1, X / 0.038), 1.7)) - 0.0008,
    X - 0.0375,
    0.04 - z,
  );
};
export const beards = [
  {
    name: 'beard-short',
    ...laid(jawZone, (x, y) => 0.004 + 0.004 * smooth(1.39, 1.35, y)),
  },
  {
    name: 'beard-full',
    ...laid(jawZone, (x, y) => 0.006 + 0.016 * smooth(1.41, 1.34, y), { tris: 1100 }),
  },
  // Lucho's: sixty years of it
  {
    name: 'beard-bush',
    ...laid(jawZone, (x, y) => 0.01 + 0.024 * smooth(1.42, 1.35, y), {
      tris: 1100,
      box: [
        [-0.13, 1.27, -0.08],
        [0.13, 1.475, 0.16],
      ],
    }),
  },
  { name: 'goatee', ...laid(chinOnly, (x, y) => 0.0035 + 0.0085 * smooth(1.376, 1.346, y), { tris: 420 }) },
  { name: 'stache', ...laid(tash, () => 0.0036, { tris: 420, cell: 0.002 }) },
  // two short wings, the tips up: a friendly one
  { name: 'stache-up', ...laid(wings, () => 0.0036, { tris: 420, cell: 0.002 }) },
];
