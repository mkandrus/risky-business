// The body under the clothes, and the hands. Narrow sloping shoulders, a short torso with a waist, legs full at the thigh that
// taper hard. One side of a limb is straight, the other curves.
import { bone, bell, egg, frame, loft, mirror, norm, smax, smin, smooth, union, ball } from '../sdf.js';
import { ARM } from '../../../game/js/anim/skeleton.js';
import { head, neck } from './head.js';
const S = Math.SQRT1_2;
/** arm space: s metres down the arm from the shoulder, n out of the back of the hand, z towards the thumb */
export const down = (s, n, z) => [ARM.x + S * (s + n), ARM.y + S * (n - s), z];
export const SH = down(0, 0, -0.01),
  WR = down(ARM.wrist, 0, 0);
/** the hand's own numbers: drawn with the wrist at s = .49, then moved to the end of the arm at its own size */
const K = ARM.hand,
  at = (s, n, z) => down(ARM.wrist + (s - 0.49) * K, n * K, z * K);
const armLoft = loft({
  a: SH,
  b: WR,
  rows: [
    // t, thumb side, little finger side, back (outside), inside
    [-0.06, 0.024, 0.026, 0.012, 0.026],
    [0, 0.034, 0.034, 0.026, 0.035],
    [0.16, 0.0345, 0.034, 0.03, 0.0315],
    [0.36, 0.029, 0.028, 0.0265, 0.0265],
    [0.5, 0.0255, 0.025, 0.026, 0.0235],
    [0.62, 0.0285, 0.0275, 0.0245, 0.0265],
    [0.8, 0.0235, 0.0225, 0.019, 0.0205],
    [0.95, 0.0195, 0.0185, 0.015, 0.016],
    [1.08, 0.0205, 0.02, 0.0145, 0.015],
  ],
  ends: [0.02, 0.01],
});
const elbow = egg(down(ARM.elbow + 0.003, 0.0205, -0.013), [0.0085, 0.014, 0.0105]);
const legLoft = loft({
  a: [0.0745, 0.88, 0.0],
  b: [0.083, 0.055, -0.014],
  rows: [
    // t, front, back, outside, inside
    [0, 0.066, 0.092, 0.066, 0.064],
    [0.1, 0.072, 0.09, 0.07, 0.067],
    [0.25, 0.068, 0.07, 0.063, 0.0635],
    [0.4, 0.055, 0.053, 0.0495, 0.0515],
    [0.5, 0.045, 0.0405, 0.041, 0.041],
    [0.58, 0.0405, 0.044, 0.041, 0.038],
    [0.68, 0.0365, 0.055, 0.0445, 0.0375],
    [0.82, 0.03, 0.0405, 0.0325, 0.03],
    [0.94, 0.0245, 0.029, 0.022, 0.022],
    [1, 0.027, 0.033, 0.024, 0.024],
  ],
  ends: [0.03, 0.01],
});
// the residents wear skirts: a leg with a calf and an ankle, to be read from across the street
const bareLoft = loft({
  a: [0.0745, 0.88, 0.0],
  b: [0.083, 0.055, -0.014],
  rows: [
    [0, 0.066, 0.092, 0.066, 0.064],
    [0.25, 0.068, 0.07, 0.063, 0.0635],
    [0.45, 0.052, 0.046, 0.046, 0.047],
    [0.54, 0.047, 0.045, 0.046, 0.044],
    [0.66, 0.042, 0.071, 0.058, 0.05],
    [0.78, 0.036, 0.058, 0.046, 0.04],
    [0.93, 0.027, 0.032, 0.0255, 0.0255],
    [1, 0.028, 0.036, 0.026, 0.026],
  ],
  ends: [0.03, 0.01],
});
const knee = egg([0.079, 0.474, 0.029], [0.021, 0.03, 0.0145]);
const foot = union(
  0.02,
  bone([0.0845, 0.05, -0.03], [0.089, 0.03, 0.095], 0.032, 0.025),
  egg([0.0845, 0.036, -0.048], [0.027, 0.033, 0.03]),
  egg([0.091, 0.019, 0.13], [0.037, 0.0175, 0.043]),
);
const torso = loft({
  a: [0, 0.76, 0],
  b: [0, 1.295, 0],
  rows: [
    [0, 0.055, 0.075, 0.098, 0.098, 2.3],
    [0.13, 0.07, 0.096, 0.13, 0.13, 2.3],
    [0.27, 0.069, 0.08, 0.116, 0.116, 2.3, 0.003],
    [0.46, 0.058, 0.057, 0.079, 0.079, 2.3, 0.005],
    [0.62, 0.067, 0.061, 0.087, 0.087, 2.4, 0.003],
    [0.76, 0.069, 0.068, 0.092, 0.092, 2.3, -0.003],
    [0.87, 0.057, 0.065, 0.086, 0.086, 2.1, -0.01],
    [0.95, 0.042, 0.05, 0.064, 0.064, 2, -0.018],
    [1, 0.033, 0.039, 0.04, 0.04, 2, -0.022],
  ],
  ends: [0.02, 0.01],
});
const yoke = bone([0.026, 1.252, -0.024], [0.096, 1.222, -0.012], 0.025, 0.026),
  collar = bone([0.016, 1.237, 0.024], [0.086, 1.24, 0.0095], 0.0055, 0.005);

// ---- the hand: palm, thumb, index, and three fingers that travel together
const digit = (pts) => {
  const q = pts.map(([s, n, z, r]) => [...at(s, n, z), r]),
    seg = [];
  for (let i = 0; i < q.length - 1; i++) seg.push(bone(q[i], q[i + 1], q[i][3], q[i + 1][3]));
  return union(0.002, ...seg);
};
export const TIPS = {
  index: [0.6655, -0.004, 0.0262],
  middle: [0.678, -0.0035, 0.0068],
  ring: [0.667, -0.0045, -0.0112],
  pinky: [0.641, -0.005, -0.0275],
  thumb: [0.594, -0.0075, 0.0665],
};
// long fingers in clear groups: the index a little apart, the other three held together
const index = digit([
    [0.566, 0.0005, 0.0245, 0.0122],
    [0.606, 0.003, 0.0272, 0.0106],
    [0.64, 0.0005, 0.0272, 0.0082],
    [0.6675, -0.004, 0.0262, 0.0042],
  ]),
  three = union(
    0.0025,
    digit([
      [0.57, 0.0018, 0.0068, 0.0124],
      [0.612, 0.0042, 0.0074, 0.0108],
      [0.65, 0.001, 0.0071, 0.0084],
      [0.68, -0.0035, 0.0068, 0.0043],
    ]),
    digit([
      [0.566, 0.0008, -0.0108, 0.0118],
      [0.606, 0.003, -0.0112, 0.0103],
      [0.641, 0, -0.0113, 0.0079],
      [0.669, -0.0045, -0.0112, 0.004],
    ]),
    digit([
      [0.556, -0.001, -0.0272, 0.0108],
      [0.59, 0.0005, -0.028, 0.0092],
      [0.619, -0.002, -0.0278, 0.007],
      [0.643, -0.005, -0.0275, 0.0037],
    ]),
  ),
  thumb = digit([
    [0.512, -0.006, 0.0215, 0.0155],
    [0.534, -0.0055, 0.039, 0.0128],
    [0.561, -0.005, 0.0545, 0.0108],
    [0.596, -0.0075, 0.067, 0.0047],
  ]);
const palm = loft({
  a: at(0.474, 0, 0),
  b: at(0.588, 0, 0),
  rows: [
    // t, thumb side, little side, back, palm
    [0, 0.0235, 0.0235, 0.017, 0.017, 2.3],
    [0.2, 0.0265, 0.0285, 0.0155, 0.0175, 2.7],
    [0.5, 0.0335, 0.0375, 0.0155, 0.018, 3],
    [0.8, 0.0365, 0.0395, 0.0145, 0.016, 3],
    [1, 0.0355, 0.0375, 0.0115, 0.0115, 2.7],
  ],
  ends: [0.004, 0.006],
});
const F = frame(
  norm([S * 0.88, -S * 0.88, 0.475]),
  at(0, 1, 0).map((v, i) => v - at(0, 0, 0)[i]),
);
const thenar = egg(at(0.5255, -0.0105, 0.0195), [0.0145, 0.0115, 0.0275], F),
  heel = egg(at(0.527, -0.0115, -0.0215), [0.0255, 0.011, 0.014], frame([0, 0, 1], [S, S, 0])),
  web = bone(at(0.532, -0.003, 0.03), at(0.556, -0.002, 0.0275), 0.0085, 0.0065),
  hollow = egg(
    at(0.553, -0.0205, 0.0005),
    [0.018, 0.0085, 0.024],
    [
      [S, -S, 0],
      [S, S, 0],
      [0, 0, 1],
    ],
  );
const handBall = ball(at(0.57, 0, 0.005), 0.14);
export function hand(x, y, z) {
  let d = palm(x, y, z);
  d = smin(d, thenar(x, y, z), 0.012);
  d = smin(d, heel(x, y, z), 0.012);
  d = smax(d, -hollow(x, y, z), 0.01);
  d = smin(d, web(x, y, z), 0.012);
  d = smin(d, thumb(x, y, z), 0.006);
  return Math.min(smin(d, index(x, y, z), 0.006), smin(d, three(x, y, z), 0.006));
}
const arm = (x, y, z) => {
  const a = smin(armLoft(x, y, z), elbow(x, y, z), 0.016);
  return handBall(x, y, z) > 0.02 ? a : smin(a, hand(x, y, z), 0.012);
};
const legOf = (loft) => (x, y, z) => smin(smin(loft(x, y, z), knee(x, y, z), 0.022), foot(x, y, z), 0.024),
  leg = legOf(legLoft),
  bareLeg = legOf(bareLoft);
export const skinLight = (x, y, z) => (y <= 0.6 ? bareLeg(Math.abs(x), y, z) : skin(x, y, z));
export function flesh(x, y, z) {
  const X = Math.abs(x),
    a = y > 0.72 ? arm(X, y, z) : 1e9;
  if (y <= 0.66) return leg(X, y, z);
  let b = torso(X, y, z);
  b = smin(b, yoke(X, y, z), 0.03);
  b = smin(b, neck(x, y, z), 0.03);
  b = smin(b, collar(X, y, z), 0.008);
  b = smin(b, a, 0.026);
  return y < 1.0 ? smin(b, leg(X, y, z), 0.028 * smooth(0.56, 0.81, y) + 0.001) : b;
}
export function skin(x, y, z) {
  if (y > 1.36) return head(x, y, z);
  const b = flesh(x, y, z);
  return y > 1.18 ? Math.min(b, head(x, y, z)) : b;
}
/** metres along the arm, or -1 when not near one */
export const along = (x, y) => (Math.abs(x) > 0.18 && y > 0.7 ? (Math.abs(x) - ARM.x) * S - (y - ARM.y) * S : -1);
/** warmth: where blood shows. 0..1 per corner, mixed towards the blush colour by the game */
export function flush(x, y, z) {
  const X = Math.abs(x);
  if (y > 1.32) return 0;
  const s = 0.49 + ((X - ARM.x) * S - (y - ARM.y) * S - ARM.wrist) / K,
    n = ((X - ARM.x) * S + (y - ARM.y) * S) / K;
  if (along(x, y) > 0.17) {
    const kn = bell(s - 0.59, 0.016) * smooth(0.002, 0.008, n) * 0.7,
      tp = smooth(0.63, 0.665, s + Math.max(0, z - 0.045) * 1.6) * 0.7,
      el = bell(along(x, y) - ARM.elbow, 0.03) * smooth(0.012, 0.026, n) * 0.7;
    return Math.min(1, el + kn + tp);
  }
  if (y < 0.66) return bell(y - 0.475, 0.035) * smooth(0.018, 0.038, z) * 0.7;
  return 0;
}
/** finger nails, for a paler touch */
const nail = ([s, n, z], w, l, dir = 0) => {
  const c = at(s - 0.006, n + 0.0052, z),
    f = [S * Math.cos(dir), -S * Math.cos(dir), Math.sin(dir)],
    u = [S, S, 0];
  return egg(
    c,
    [w, 0.0036, l],
    [[u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]], u, f],
  );
};
export const nails = mirror(
  union(
    0,
    nail(TIPS.index, 0.0042, 0.0062, 0.05),
    nail(TIPS.middle, 0.0043, 0.0064, 0.02),
    nail(TIPS.ring, 0.0041, 0.006, -0.03),
    nail(TIPS.pinky, 0.0035, 0.0052, -0.09),
    nail(TIPS.thumb, 0.0052, 0.007, 0.47),
  ),
);
