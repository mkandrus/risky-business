// Noses. Each is its own small form set into the face, so a profile can be anybody's. The head itself has none.
import { bone, egg, mirror, smax, smin } from '../sdf.js';
import { bare, headLight } from './head.js';
/** bridge: [y, z, r] from the brow to [y, z, r] at the tip. tip: [y, z, rx, ry, rz]. wing: [x, y, z, rx, ry, rz] */
const nose = ({ bridge: [a, b], tip, wing, soft = 0.007 }) => {
  const t = egg([0, tip[0], tip[1]], tip.slice(2)),
    r = bone([0, a[0], a[1]], [0, b[0], b[1]], a[2], b[2]),
    w = wing && mirror(egg(wing.slice(0, 3), wing.slice(3)));
  return (x, y, z) => {
    const d = smin(t(x, y, z), r(x, y, z), soft);
    return w ? smin(d, w(x, y, z), 0.004) : d;
  };
};
export const NOSES = {
  // a small round tip on a short soft bridge
  button: nose({
    bridge: [
      [1.462, 0.0865, 0.005],
      [1.4365, 0.1035, 0.0095],
    ],
    tip: [1.4335, 0.1055, 0.0142, 0.0118, 0.0155],
    soft: 0.012,
  }),
  // a baby's: hardly a bridge, a tiny round tip that looks up
  baby: nose({
    bridge: [
      [1.45, 0.0895, 0.004],
      [1.439, 0.0968, 0.0068],
    ],
    tip: [1.4358, 0.1018, 0.0112, 0.0094, 0.0098],
    soft: 0.01,
  }),
  // a child's: low and short, round at the end
  child: nose({
    bridge: [
      [1.458, 0.088, 0.0045],
      [1.438, 0.0985, 0.008],
    ],
    tip: [1.4345, 0.1005, 0.0128, 0.0106, 0.0118],
    soft: 0.011,
  }),
  // low bridge, rounded, a little wide
  soft: nose({
    bridge: [
      [1.468, 0.0885, 0.005],
      [1.4355, 0.103, 0.0088],
    ],
    tip: [1.431, 0.1045, 0.0148, 0.0112, 0.0138],
    wing: [0.0112, 1.4275, 0.0965, 0.0068, 0.0062, 0.0075],
    soft: 0.01,
  }),
  // long and straight with a clear tip
  long: nose({
    bridge: [
      [1.488, 0.0895, 0.0052],
      [1.433, 0.1115, 0.0076],
    ],
    tip: [1.4285, 0.1125, 0.0118, 0.0098, 0.0125],
    wing: [0.0092, 1.4262, 0.1, 0.0062, 0.0058, 0.0085],
    soft: 0.009,
  }),
  // straight, rounded at the end
  straight: nose({
    bridge: [
      [1.484, 0.0895, 0.0056],
      [1.4345, 0.1075, 0.0084],
    ],
    tip: [1.4305, 0.1085, 0.0132, 0.0106, 0.013],
    wing: [0.0108, 1.4275, 0.0985, 0.0066, 0.006, 0.008],
    soft: 0.01,
  }),
  // straight with a broad foot
  broad: nose({
    bridge: [
      [1.486, 0.0895, 0.0074],
      [1.4335, 0.1095, 0.0096],
    ],
    tip: [1.429, 0.1095, 0.0152, 0.0112, 0.013],
    wing: [0.0136, 1.4265, 0.099, 0.0076, 0.0068, 0.0088],
    soft: 0.01,
  }),
  // a bend in the bridge, the tip a little down
  hook: nose({
    bridge: [
      [1.486, 0.0905, 0.006],
      [1.446, 0.1115, 0.0078],
    ],
    tip: [1.4275, 0.1125, 0.0122, 0.0118, 0.0118],
    wing: [0.0098, 1.4262, 0.1, 0.0064, 0.006, 0.0085],
    soft: 0.01,
  }),
};
/** a nose set into the face: its foot runs out into the cheek instead of standing on it. The drawing (relief.js) lies on the same form */
export const rooted = (f) => (x, y, z) => {
  const n = f(x, y, z);
  return n > 0.03 ? n : smin(n, bare(x, y, z) + 0.0007, 0.014);
};
export const noses = Object.entries(NOSES).map(([id, f]) => ({
  name: 'nose-' + id,
  // only what stands out of the face, rooted a little under the skin
  f: (x, y, z) => smax(smax(rooted(f)(x, y, z), f(x, y, z) - 0.009, 0.002), -bare(x, y, z) - 0.004, 0.001),
  box: [
    [-0.034, 1.402, 0.07],
    [0.034, 1.505, 0.142],
  ],
  cell: 0.0015,
  tris: 420,
  aoMin: 1,
  nf: headLight,
  mixN: () => 0.97,
  bind: { kind: 'skin' },
  // one small plane under the tip, a step darker, so the nose reads from below and from the side
  areas: [
    ...(['button', 'baby', 'child'].includes(id)
      ? []
      : [{ id: 'under', f: (x, y, z) => Math.max(y - 1.4225 + x * x * 14, 0.098 - z, f(x, y, z) - 0.0012) }]),
  ],
}));
