// Helpers every garment uses: drawing folds on a form by angle, and checking that cloth stays outside the body.
import { add, cross, dot, norm, pleat, smin, sub } from '../sdf.js';
const rad = Math.PI / 180;
/**
 * Coordinates around a line: at(t, degrees) finds the point on the surface of f, looking in from outside. 0 degrees is the front,
 * 90 the outside (their left on the left side of the body), 180 the back.
 */
export function around({ a, b, front = [0, 0, 1] }, f, R = 0.26) {
  const w0 = sub(b, a),
    w = norm(w0),
    u = norm(add(front, w, -dot(front, w))),
    v = cross(u, w);
  return (t, deg) => {
    const c = Math.cos(deg * rad),
      s = Math.sin(deg * rad),
      d = [0, 1, 2].map((i) => u[i] * c + v[i] * s),
      o = add(a, w0, t);
    let r = R;
    for (let i = 0; i < 60; i++) {
      const p = add(o, d, r),
        k = f(...p);
      if (k < 1e-4 || r < 0.004) break;
      r -= k * 0.7;
    }
    return add(o, d, r);
  };
}
/** folds: [[t, deg, width, height], ...] or { p: [...], lean: [x, y, z] }. Returns the height to add */
export function folds(where, list) {
  const L = list.map((q) =>
    pleat(
      (q.p || q).map(([t, d, w, h]) => [...where(t, d), w, h]),
      q.lean || [0, -1, 0],
      9,
    ),
  );
  const f = (x, y, z) => {
    let s = 0;
    for (const g of L) {
      const h = g(x, y, z);
      if (h > 0) s = Math.max(s, h) + Math.min(s, h) * 0.35;
      else s += h;
    }
    return s;
  };
  f.lines = L.map((g) => g.line);
  return f;
}
/** cloth never closer to the body than `gap` */
export const clear = (f, body, gap) => (x, y, z) => {
  const d = f(x, y, z);
  if (d < -0.03 || d > 0.05) return d;
  return smin(d, body(x, y, z) - gap, 0.008);
};
/** a flat window on the front or back of a garment that shows a drawing. box: [x0, x1, y0, y1] */
export const panel =
  ([x0, x1, y0, y1], back) =>
  (x, y, z) =>
    Math.max(x0 - x, x - x1, y0 - y, y - y1, (back ? z : -z) + 0.02);
