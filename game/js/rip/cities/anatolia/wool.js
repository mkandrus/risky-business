// Carpets and cushions. The patterns are our own: steps, diamonds, combs and stripes, as flat-woven wool likes them. Pure, runs in node.
import { HUE, tone, floorOn, rect } from '../kit/draw.js';
import { C } from './look.js';
const { cos, sin, round, max, min } = Math;
/** rectangles that lie on one another, as pieces side by side: [[x0, y0, x1, y1, colour, how high it lies], ..] gives [[x0, y0, x1, y1, colour], ..] */
const inlay = (L) => {
  const S = (k) => [...new Set(L.flatMap((r) => [r[k], r[k + 2]]).map((v) => round(v * 1e4) / 1e4))].sort((a, b) => a - b), X = S(0), Y = S(1), out = [], by = [...L].sort((a, b) => b[5] - a[5]); // prettier-ignore
  for (let j = 0; j < Y.length - 1; j++)
    for (let i = 0, on = null; i < X.length - 1; i++) {
      const u = (X[i] + X[i + 1]) / 2, v = (Y[j] + Y[j + 1]) / 2, c = by.find((r) => u > r[0] && u < r[2] && v > r[1] && v < r[3])?.[4]; // prettier-ignore
      if (c && on?.[4] === c) on[2] = X[i + 1];
      else if (((on = c ? [X[i], Y[j], X[i + 1], Y[j + 1], c] : null), on)) out.push(on);
    }
  return out;
};
/** field, border, and three colours of the pattern */
export const WOOL = [
  [C.madder, C.indigo, C.saffron, C.cream, C.sea],
  [C.indigo, C.madder, C.cream, C.rose, C.saffron],
  [C.sea, C.cream, C.madder, C.saffron, C.indigo],
  [C.saffron, C.madder, C.indigo, C.cream, C.sea],
  [C.cream, C.indigo, C.madder, C.sea, C.saffron],
];
/** a flat-woven carpet: x, z its middle, w long by l wide, y how high it lies, k which one. o: m, two: how many medallions,
 * hang: 1 it hangs over a rail and looks to its +z: y is the rail, x along it. Then a second, shorter part hangs behind */
export function kilim(out, x, z, w, l, yaw, y, k = 0, o = {}) {
  const [f, b, p, q, r] = WOOL[k % WOOL.length],
    e = o.m && !o.hang ? 0.007 : 0.003;
  out.in(x, 0, z, yaw, (g) => {
    const F = o.hang
        ? (pts, c, n) => { let A = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; }); const q = A > 0 ? [...pts].reverse() : pts; g.poly(q.map(([u, v]) => [u, y - v - l / 2, 0.045 + n * e]), { m: 'mark', c, s: null }); if (n < 5) g.poly(q.map(([u, v]) => [-u, y - v * 0.7 - l * 0.35, -0.047 - n * e]), { m: 'mark', c: tone(c, -0.08), s: null }); } // prettier-ignore
        : (pts, c, n) => floorOn(g, pts, c, y + n * e, { m: o.m || 'mark' }),
      // in lamplight nothing can be painted on: there the colours are cut out of one another
      cut = o.m && !o.hang ? [] : null,
      R = (a, c, d, t, col, n) => (cut ? cut.push([min(a, d), min(c, t), max(a, d), max(c, t), col, n]) : F(rect(a, c, d, t), col, n)),
      [a, c] = [w / 2, l / 2],
      // a diamond whose edges are steps
      gem = (u, v, s, col, n, wide = 1) => { for (let i = 0; i < 3; i++) R(u - s * wide * (1 - i / 3), v - (s * (i + 1)) / 3, u + s * wide * (1 - i / 3), v + (s * (i + 1)) / 3, col, n); }; // prettier-ignore
    R(-a, -c, a, c, b, 0);
    if (o.hang) g.box([0, y + 0.012, 0], [w, 0.035, 0.1], { m: 'wall', c: b, s: null }); // prettier-ignore
    const t = Math.min(0.26, l * 0.12);
    // teeth along the border
    for (const s of [-1, 1]) {
      const n = max(4, round(w / 0.3));
      for (let i = 0; i < n; i++) { const u = -a + ((i + 0.5) * w) / n; F([[u - w / n / 2, s * c], [u + w / n / 2, s * c], [u, s * (c - t * 0.8)]], i % 2 ? q : p, 1); } // prettier-ignore
    }
    R(-a + t, -c + t, a - t, c - t, f, 2);
    const n = o.two || max(1, round((w - 2 * t) / (l * 0.72))),
      s = Math.min((w - 2 * t) / n / 2, c - t) * 0.92;
    for (let i = 0; i < n; i++) {
      const u = -a + t + ((i + 0.5) * (w - 2 * t)) / n;
      gem(u, 0, s, i % 2 ? r : p, 3);
      gem(u, 0, s * 0.68, q, 4);
      gem(u, 0, s * 0.4, i % 2 ? p : b, 5);
      gem(u, 0, s * 0.14, q, 6);
      if (i) for (const v of [-1, 1]) gem(u - (w - 2 * t) / n / 2, v * (c - t) * 0.72, s * 0.2, q, 3);
    }
    // stripes at both ends, then the fringe
    for (const v of [-1, 1]) {
      R(v * (a - t * 0.35) - 0.03, -c, v * (a - t * 0.35) + 0.03, c, q, 3);
      const m = round(l / 0.11);
      for (let i = 0; i < m; i++) { const z = -c + ((i + 0.5) * l) / m; F(rect(min(v * a, v * (a + 0.09)), z - 0.018, max(v * a, v * (a + 0.09)), z + 0.018), HUE.cream, 0); } // prettier-ignore
    }
    if (cut) for (const [x0, y0, x1, y1, c] of inlay(cut)) F(rect(x0, y0, x1, y1), c, 0);
  });
}
/** a square cushion that leans against something behind it. x, y, z the middle of its foot, s its size */
export function cushion(out, x, y, z, s, c, c2, o = {}) {
  const m = o.m || 'thin',
    h = s * 0.62,
    d = 0.17,
    n = o.lean || 0,
    P = (u, v, t) => [x + (u * s) / 2, y + v * h, z + t * d + v * h * n],
    q = (p, k) => out.poly(p, { m, c: k, s: null });
  // fat in the middle, four soft corners. It looks towards -z
  q(
    [P(1, 0.03, 0), P(-1, 0.03, 0), P(-0.94, 0.97, 0), P(0.94, 0.97, 0)].map((p, i) => (i, p)),
    c,
  );
  q([P(0.86, 0.12, -0.5), P(-0.86, 0.12, -0.5), P(-0.8, 0.88, -0.5), P(0.8, 0.88, -0.5)], tone(c, 0.08));
  q([P(1, 0.03, 0), P(0.94, 0.97, 0), P(0.8, 0.88, -0.5), P(0.86, 0.12, -0.5)].reverse(), tone(c, -0.12));
  q([P(-1, 0.03, 0), P(-0.94, 0.97, 0), P(-0.8, 0.88, -0.5), P(-0.86, 0.12, -0.5)], tone(c, -0.05));
  q([P(-0.94, 0.97, 0), P(0.94, 0.97, 0), P(0.8, 0.88, -0.5), P(-0.8, 0.88, -0.5)], tone(c, 0.25));
  // one diamond of steps
  for (let i = 0; i < 3; i++) { const a = 0.5 * (1 - i / 3), b = 0.28 * ((i + 1) / 3); q([P(a, 0.5 - b, -0.53), P(-a, 0.5 - b, -0.53), P(-a, 0.5 + b, -0.53), P(a, 0.5 + b, -0.53)], c2); } // prettier-ignore
}
export { cos, sin };
