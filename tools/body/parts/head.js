// The head, the way a poster painter builds one: a low round skull, a full cheek, a short soft chin, one large simple ear. Noses are parts of their own (noses.js). No eye sockets and no lips: those are drawn on by game/js/body/face.js.
import { add, cross, dot, sub, egg, loft, mirror, norm, smin, smooth, smax } from '../sdf.js';
const Y0 = 1.344,
  H = 0.236;
// [y, front, back, side, square]
const face = loft({
  a: [0, Y0, 0],
  b: [0, Y0 + H, 0],
  rows: [
    [1.344, 0.07, 0.006, 0.02, 2.1],
    [1.351, 0.083, 0.012, 0.037, 2.1],
    [1.361, 0.0895, 0.024, 0.052, 2.1],
    [1.374, 0.0925, 0.042, 0.065, 2.1],
    [1.389, 0.0965, 0.06, 0.0765, 2.1],
    [1.402, 0.098, 0.073, 0.0845, 2.1],
    [1.414, 0.098, 0.081, 0.0895, 2.15],
    [1.43, 0.0975, 0.09, 0.095, 2.2],
    [1.452, 0.095, 0.095, 0.1015, 2.25],
    [1.474, 0.0945, 0.098, 0.102, 2.25],
    [1.5, 0.099, 0.1, 0.102, 2.2],
    [1.54, 0.098, 0.1, 0.101, 2.1],
    [1.58, 0.085, 0.092, 0.09, 2],
  ].map(([y, f, b, s, n]) => [(y - Y0) / H, f, b, s, s, n]),
  ends: [0.01, 0.03],
});
const cranium = egg([0, 1.508, -0.016], [0.108, 0.108, 0.118]);
export const skullOnly = (x, y, z) => smin(face(x, y, z), cranium(x, y, z), 0.03);
const cheek = mirror(egg([0.05, 1.427, 0.0585], [0.0385, 0.0295, 0.0365])),
  // the lips stand a little forward and the mouth wraps round them, so it still shows from the side
  muzzle = egg([0, 1.394, 0.0655], [0.041, 0.025, 0.0375]),
  // round and soft, just behind the lips, running into the jaw without a step
  chin = egg([0, 1.3615, 0.0715], [0.027, 0.0165, 0.0215]);
// The ear: a leaf lying on the diagonal, round end up and back, a small lobe where it leaves the corner of the jaw, standing well off
// the head. u runs from lobe to tip, n is where its open side looks, w runs across, towards the front.
const EAR = { root: [0.0855, 1.406, -0.002], u: norm([0.42, 0.77, -0.6]), n: norm([0.819, 0, 0.573]), long: 0.088 };
EAR.w = cross(EAR.n, EAR.u);
const wide = [
    [0, 0.009],
    [0.16, 0.0125],
    [0.4, 0.0205],
    [0.62, 0.025],
    [0.8, 0.0245],
    [1, 0.0165],
  ],
  leaf = loft({
    a: EAR.root,
    b: add(EAR.root, EAR.u, EAR.long),
    front: EAR.n,
    rows: wide.map(([t, r]) => [t, 0.0052, 0.0052, r, r, 2.6]),
    ends: [0.006, 0.016],
  }),
  half = (t) => {
    let i = 0;
    while (i < wide.length - 2 && t > wide[i + 1][0]) i++;
    const [p, q] = [wide[i], wide[i + 1]];
    return p[1] + (q[1] - p[1]) * smooth(p[0], q[0], t);
  },
  /** one soft crescent inside the front and top of the rim */
  crescent = (x, y, z) => {
    const p = sub([x, y, z], EAR.root),
      s = dot(p, EAR.u),
      q = dot(p, EAR.w);
    return smax(
      smax(Math.abs(q) - half(s / EAR.long) + 0.006, smax(0.022 - s, s - EAR.long + 0.0085, 0.006), 0.006),
      0.0215 - Math.hypot((s - 0.034) * 0.8, q + 0.0125),
      0.003,
    );
  },
  off = (x, y, z) => dot(sub([x, y, z], EAR.root), EAR.n);
export const ear = mirror((x, y, z) => {
  const d = leaf(x, y, z);
  return d > 0.02 ? d : smax(d, -smax(crescent(x, y, z), 0.0022 - off(x, y, z), 0.002), 0.002);
});
export const earIn = mirror((x, y, z) => Math.max(crescent(x, y, z), -off(x, y, z), leaf(x, y, z) - 0.002));
/** the room hair must leave: everything in front of the ear's back, straight out from it, so the whole leaf shows */
export const earRoom = mirror((x, y, z) => {
  const o = off(x, y, z);
  if (o < -0.03 || o > 0.06) return 0.03;
  const p = add([x, y, z], EAR.n, -o);
  return Math.max(leaf(...p) - 0.0012, -0.004 - o);
});
export const neck = loft({
  a: [0, 1.21, -0.03],
  b: [0, 1.41, -0.004],
  rows: [
    [0, 0.042, 0.044, 0.055, 0.055],
    [0.25, 0.036, 0.0385, 0.041, 0.041],
    [0.5, 0.032, 0.0355, 0.034, 0.034],
    [0.75, 0.0325, 0.038, 0.0345, 0.0345],
    [1, 0.04, 0.048, 0.044, 0.044],
  ],
  ends: [0.01, 0.01],
});
/** the face without a nose, and without ears: what beards and noses are set on */
export function bare(x, y, z) {
  let d = smin(skullOnly(x, y, z), cheek(x, y, z), 0.03);
  d = smin(d, muzzle(x, y, z), 0.024);
  return smin(d, chin(x, y, z), 0.026);
}
export function head(x, y, z) {
  let d = skullOnly(x, y, z);
  if (d > 0.05) return Math.min(d, neck(x, y, z));
  d = smin(bare(x, y, z), neck(x, y, z), 0.01);
  return smin(d, ear(x, y, z), 0.004);
}
/**
 * What the light sees: a face as flat as a playing card, and a side plane. The line between them runs down in front of the ear and
 * along the jaw, never through the cheek, so the area round the mouth is one clean tone. The nose is modelled by drawing (face.js).
 */
const turn = (y) => 0.03 - 26 * Math.max(0, 1.398 - y) ** 2;
export const headLight = (x, y, z) => smax(z + x * x * 1.1, Math.abs(x) - turn(y), 0.012);
export const headMix = (x, y, z) => 0.97 * smooth(-0.045, 0.02, z) * smooth(1.344, 1.355, y);
