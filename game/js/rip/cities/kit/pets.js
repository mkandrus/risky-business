// Animals of a city, drawn: dogs that sit or lie, in parts so that heads turn and tails wag, and a flock of pigeons (or gulls) on the ground
// that flies up when somebody comes running and settles again. life.js moves them: L.dog(..), L.cat(..), L.flock(..).
import { lin } from '../../../map/shape.js';
import { HUE, tone } from './draw.js';
const { PI, sin, cos, hypot, max, min, abs, floor, sqrt, atan2 } = Math,
  TAU = PI * 2,
  INK = '#2b2547';
/** a smooth skin over f(u, v) -> [x, y, z], u and v from 0 to 1 */
export const skin = (out, f, nu, nv, c, o = {}) => {
  const g = out.mesh({ m: 'prop', s: null }),
    e = 1e-3,
    cc = lin(c),
    v = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = i / nu,
        w = min(0.998, max(0.002, j / nv)),
        a = f(u + e, w).map((q, k) => q - f(u - e, w)[k]),
        b = f(u, w + e).map((q, k) => q - f(u, w - e)[k]),
        n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        l = (hypot(...n) || 1) * (o.flip ? -1 : 1);
      v.push(out.vert(g, out.P(...f(u, j / nv)), out.N(...n.map((q) => q / l)), cc));
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        b = a + 1,
        d = a + nu + 1,
        q = o.flip ? [a, d + 1, b, a, d, d + 1] : [a, b, d + 1, a, d + 1, d];
      g.i.push(...q.map((k) => v[k]));
    }
};
/** a rounded lump: an egg with half sizes and a squareness k. S(t, e, up): the point at the angle t round it and e down from its top */
export const lump = ([x, y, z], [rx, ry, rz], k = 1) => {
  const p = (v) => Math.sign(v) * abs(v) ** k;
  return (t, e, up = 0) => [x + p(sin(e)) * p(sin(t)) * (rx + up), y + p(cos(e)) * (ry + up), z + p(sin(e)) * p(cos(t)) * (rz + up)]; // prettier-ignore
};
export const whole = (out, S, c, nu = 18, nv = 12) => skin(out, (u, v) => S(u * TAU, PI * (1 - v)), nu, nv, c);
/** a painted patch on a lump: a disc round (t, e), half sizes a and b in angles, turned by r */
export const patch = (out, S, t, e, a, b, c, up = 0.002, r = 0) =>
  skin(out, (u, v) => {
    const x = sin(u * TAU) * a * v, y = cos(u * TAU) * v * b;
    return S(t + x * cos(r) - y * sin(r), e - y * cos(r) - x * sin(r), up);
  }, 16, 3, c); // prettier-ignore
/** a soft bar through points, round at its end. r: one radius, or from and to */
export const soft = (out, pts, r, c, nu = 10, nv = 14) => {
  const n = pts.length - 1,
    [r0, r1] = [r].flat().length > 1 ? r : [r, r],
    at = (v) => {
      const q = min(n - 1e-6, max(0, v * n)),
        i = floor(q),
        t = q - i,
        P = [-1, 0, 1, 2].map((k) => pts[min(n, max(0, i + k))]);
      return [0, 1, 2].map((k) => {
        const [a, b, d, e] = P.map((p) => p[k]);
        return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)));
      });
    };
  skin(out, (u, v) => {
    const p = at(v), q = at(v + 0.02).map((k, i) => k - at(v - 0.02)[i]), l = hypot(...q) || 1, d = q.map((k) => k / l),
      s = hypot(d[1], d[2]) > 0.2 ? [0, -d[2], d[1]] : [d[2], 0, -d[0]], m = hypot(...s) || 1, a = s.map((k) => k / m),
      b = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]],
      w = (r0 + (r1 - r0) * v) * sqrt(max(0, 1 - max(0, (v - 0.93) / 0.07) ** 2));
    return p.map((k, i) => k + (a[i] * cos(u * TAU) + b[i] * sin(u * TAU)) * w);
  }, nu, nv, c, { flip: true }); // prettier-ignore
};
/** o: c fur, c2 chest and muzzle, c3 ears and patches, up: 1 pointed ears, lie: 1 lying, collar */
export const DOG = {
  body(out, o) {
    const { c, c2 = HUE.cream, c3 = tone(c, -0.3) } = o;
    if (o.lie) {
      const B = lump([0, 0.125, -0.05], [0.135, 0.125, 0.29], 0.86);
      whole(out, B, c, 22, 14);
      patch(out, B, 0, 1.75, 0.5, 0.45, c2);
      if (o.spots) patch(out, B, 1.9, 0.8, 0.55, 0.5, c3), patch(out, B, -2.6, 0.7, 0.4, 0.4, c3);
      for (const q of [-1, 1]) {
        soft(out, [[q * 0.085, 0.08, 0.12], [q * 0.085, 0.035, 0.24], [q * 0.08, 0.032, 0.38]], 0.036, c2); // prettier-ignore
        whole(out, lump([q * 0.125, 0.09, -0.2], [0.065, 0.09, 0.115], 0.9), c, 14, 9);
        whole(out, lump([q * 0.16, 0.028, -0.08], [0.035, 0.028, 0.08]), c2, 10, 7);
      }
    } else {
      const S = (t, e, up = 0) => {
        const y = (1 - cos(e)) / 2,
          r = sin(e) ** 0.62;
        return [sin(t) * r * (0.095 + 0.055 * y + up), max(0, 0.45 * (1 - y) + (e < 1 ? up : 0)), 0.07 - 0.15 * y ** 0.9 + cos(t) * r * (0.1 + 0.09 * y + up)]; // prettier-ignore
      };
      whole(out, S, c, 24, 16);
      patch(out, S, 0, 1.35, 0.62, 0.85, c2, 0.003);
      if (o.spots) patch(out, S, 2.4, 1.2, 0.6, 0.5, c3, 0.003);
      for (const q of [-1, 1]) {
        whole(out, lump([q * 0.115, 0.1, -0.03], [0.065, 0.1, 0.125], 0.9), c, 14, 9);
        whole(out, lump([q * 0.135, 0.028, 0.08], [0.04, 0.028, 0.065]), c2, 10, 7);
        soft(out, [[q * 0.06, 0.28, 0.1], [q * 0.062, 0.14, 0.145], [q * 0.06, 0.02, 0.15]], [0.045, 0.034], c); // prettier-ignore
        whole(out, lump([q * 0.06, 0.03, 0.175], [0.042, 0.03, 0.058]), c2, 10, 7);
      }
    }
    if (o.collar) {
      const [y, z, r] = o.lie ? [0.235, 0.17, 0.09] : [0.4, 0.085, 0.095];
      skin(out, (u, v) => { const m = (v - 0.5) * PI, k = r + 0.014 * cos(m); return [sin(u * TAU) * k, y + 0.018 * sin(m) - cos(u * TAU) * 0.02, z + cos(u * TAU) * k]; }, 18, 4, o.collar); // prettier-ignore
      whole(out, lump([0, y - 0.05, z + r + 0.012], [0.02, 0.02, 0.008]), '#ffc93f', 10, 6);
    }
  },
  /** its neck is at 0, 0, 0. Open eyes with a light in them, and a mouth that is glad */
  head(out, o) {
    const { c, c2 = HUE.cream, c3 = tone(c, -0.3) } = o,
      H = lump([0, 0.1, 0.03], [0.108, 0.1, 0.112], 0.94),
      M = lump([0, 0.066, 0.145], [0.058, 0.048, 0.072], 0.9);
    whole(out, H, c, 24, 16);
    if (o.blaze !== 0) patch(out, H, 0, 0.95, 0.22, 0.7, c2, 0.002);
    if (o.eyepatch) patch(out, H, 0.55, 1.35, 0.42, 0.42, c3, 0.0015);
    whole(out, M, c2, 18, 12);
    whole(out, lump([0, 0.1, 0.208], [0.024, 0.017, 0.016]), INK, 10, 7);
    for (const q of [-1, 1]) {
      patch(out, H, q * 0.5, 1.36, 0.155, 0.19, INK, 0.004);
      patch(out, H, q * 0.5 - 0.045, 1.28, 0.05, 0.06, '#ffffff', 0.007);
      // a smile: two short lines from under the nose
      skin(out, (u, v) => M(q * (0.06 + u * 0.75), 1.72 + 0.32 * sin(u * 2.6) + (v - 0.5) * 0.1, 0.0015), 8, 1, INK, { flip: q < 0 }); // prettier-ignore
      if (o.up)
        skin(out, (u, v) => { const r = (1 - v ** 1.4) ** 0.8; return [q * (0.066 + 0.03 * v) + sin(u * TAU) * 0.04 * r, 0.165 + v * 0.11, 0.012 + cos(u * TAU) * 0.02 * r]; }, 12, 6, c3); // prettier-ignore
      else whole(out, lump([q * 0.112, 0.095, 0.012], [0.026, 0.078, 0.05], 0.9), c3, 12, 9);
    }
    if (o.tongue !== 0) whole(out, lump([0, 0.022, 0.185], [0.022, 0.01, 0.032]), '#f0688a', 10, 6);
  },
  tail(out, o) {
    soft(out, o.lie ? [[0, 0.02, 0], [0.03, 0.03, -0.1], [0.1, 0.05, -0.2]] : [[0, 0.0, 0], [0, 0.02, -0.1], [0, 0.12, -0.18], [0, 0.22, -0.17]], [0.026, 0.016], o.tip || o.c); // prettier-ignore
  },
  /** where the head and the tail belong */
  at: (o) =>
    o.lie ? { head: [0, 0.2, 0.2], tail: [0, 0.09, -0.32] } : { head: [0, 0.4, 0.075], tail: [0, 0.05, -0.2] },
};
/** one bird as plain corners: a body in two tones, two wings. Gives { p, c, w: 0 body, -1 left wing, 1 right wing, i } */
export function birdShape(o = {}) {
  const c = o.c || '#8f8fb5',
    p = [],
    k = [],
    w = [],
    ix = [],
    put = (q, col, f) => (p.push(...q), k.push(...lin(col)), w.push(f), w.length - 1),
    quad = (a, b, d, e, col, f = 0) => {
      const [x, y, z, u] = [a, b, d, e].map((q) => put(q, col, f));
      ix.push(x, y, z, x, z, u);
    },
    R = [
      [0, 0.055, -0.15],
      [0.04, 0.075, -0.07],
      [0.058, 0.1, 0.01],
      [0.045, 0.13, 0.07],
      [0.028, 0.18, 0.095],
      [0.03, 0.215, 0.11],
      [0, 0.225, 0.145],
    ], // half width, middle height, z
    H = [0.008, 0.035, 0.055, 0.052, 0.034, 0.03, 0.004],
    n = 7;
  for (let i = 0; i < R.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const q = (r, h, t) => [sin(t) * r[0], r[1] + cos(t) * h, r[2]],
        [a, b] = [(j / n) * TAU, ((j + 1) / n) * TAU],
        m = cos((a + b) / 2),
        col = i > 3 ? o.head || '#5f6f8f' : i === 3 ? o.neck || '#6fa08f' : m > 0.2 ? c : m > -0.5 ? tone(c, -0.14) : tone(c, 0.35); // prettier-ignore
      quad(q(R[i], H[i], a), q(R[i], H[i], b), q(R[i + 1], H[i + 1], b), q(R[i + 1], H[i + 1], a), col);
    }
  quad([-0.03, 0.06, -0.12], [0.03, 0.06, -0.12], [0.045, 0.045, -0.24], [-0.045, 0.045, -0.24], tone(c, -0.25));
  quad([-0.01, 0.212, 0.135], [0.01, 0.212, 0.135], [0.002, 0.2, 0.175], [-0.002, 0.2, 0.175], o.beak || '#e2b04a');
  for (const s of [-1, 1]) {
    quad([s * 0.045, 0.125, 0.05], [s * 0.17, 0.125, 0.04], [s * 0.18, 0.125, -0.07], [s * 0.05, 0.12, -0.08], tone(c, 0.12), s); // prettier-ignore
    quad([s * 0.17, 0.125, 0.04], [s * 0.31, 0.125, -0.03], [s * 0.27, 0.125, -0.09], [s * 0.18, 0.125, -0.07], o.tips || tone(c, -0.3), s); // prettier-ignore
    quad([s * 0.018, 0, 0.0], [s * 0.026, 0, 0.0], [s * 0.026, 0.06, 0.0], [s * 0.018, 0.06, 0.0], '#e07a5a');
  }
  return { p, c: k, w, i: ix };
}
export { atan2 };
