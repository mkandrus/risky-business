// Glasses. A frame and its arms; no lenses, so the eyes behind stay as clear as without.
import { bone, mirror, smin, smax, union } from '../sdf.js';
const EX = 0.0405;
/** w, h: half size of a lens. sq: how square. y: middle. r: thickness of the frame. top: extra weight on the upper edge */
const frame = ({ w, h, sq, y, r, top = 0, taper = 0, z0 = 0.1165 }) => {
  const curve = (x) => z0 - 2.4 * x * x,
    ring = (x, Y) => {
      const v = (Y - y) / h,
        u = (x - EX) / (w * (1 + taper * v)),
        k = Math.pow(Math.pow(Math.abs(u), sq) + Math.pow(Math.abs(v), sq), 1 / sq);
      return (k - 1) * Math.min(w, h);
    },
    rim = (x, Y, z) => {
      const d = ring(x, Y),
        t = r + top * Math.max(0, (Y - y) / h);
      return Math.max(Math.hypot(d, (z - curve(x)) * 0.85) - t, -0.02);
    },
    ex = EX + w,
    hy = y + h * 0.42,
    arm = union(
      0.003,
      bone([ex, hy, curve(ex)], [0.099, hy + 0.001, curve(ex) - 0.012], r * 1.15, r * 1.05),
      bone([0.099, hy + 0.001, curve(ex) - 0.012], [0.1065, hy - 0.004, -0.004], r * 1.05, r),
    ),
    nose = bone([0, y + h * 0.38, curve(0) + 0.0015], [EX - w, y + h * 0.3, curve(EX - w)], r * 0.95, r);
  return mirror((x, Y, z) => smin(smin(rim(x, Y, z), arm(x, Y, z), 0.002), nose(x, Y, z), 0.002));
};
const piece = (name, o) => ({
  name,
  f: frame(o),
  box: [
    [-0.118, 1.42, -0.02],
    [0.118, 1.52, 0.13],
  ],
  cell: 0.0019,
  tris: 1500,
  aoMin: 1,
  bind: { kind: 'head' },
  areas: [
    // one highlight on the upper outer side of each lens
    {
      id: 'glint',
      f: (x, y, z) => {
        const s = Math.sign(x) || 1,
          a = Math.atan2((y - o.y) / o.h, ((x - s * EX) / o.w) * (s > 0 ? 1 : 1));
        return Math.max(Math.abs(a - 2.25) - 0.42, 0.085 - z);
      },
    },
  ],
});
void smax;
export const glasses = [
  piece('glasses-round', { w: 0.0335, h: 0.0305, sq: 2.35, y: 1.4655, r: 0.0027, taper: 0.05 }),
  piece('glasses-square', { w: 0.0355, h: 0.0215, sq: 5, y: 1.4665, r: 0.0026, top: 0.0014, taper: 0.06 }),
];
