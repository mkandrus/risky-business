// Cars of no make: they stand in a row behind the low wall, noses to the sea. A car's length runs along x, its nose is +x.
import { tone, beam, flat, rect, disc } from '../kit/draw.js';
import { C } from './look.js';
const { PI, max } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  GLASS = '#4a6f88',
  SKY = '#a9d3e0';
/** a wheel at x on the side that looks to +z */
const wheel = (q, x, b, r = 0.32) => {
  flat(q, disc(x, r + 0.03, r + 0.1, 12).filter((p) => p[1] > 0.24), b + 0.004, '#4a3a50');
  q.in(x, r, b - 0.1, 0, (t) => t.lathe([0, 0, 0], [[r, -0.08], [r, 0.09], [r * 0.9, 0.12], [0, 0.11]], W('#3f3548', { seg: 10, tilt: [0, PI / 2, 0] }))); // prettier-ignore
  flat(q, disc(x, r, r * 0.6, 10), b + 0.03, '#d5dce0');
};
/** o: c colour, kind: 'sedan' 'wagon' 'pickup', far: 1 fewer parts and not solid, lights: 1 a bar of lamps on the roof */
export function car(out, o = {}) {
  // far ones throw no shadow of their own, they stand in rows
  const W = (c, e) => ({ m: o.far ? 'thin' : 'wall', c, s: null, ...e }),
    c = o.c || C.teal,
    k = o.kind || 'sedan',
    l = k === 'pickup' ? 5.0 : 4.4,
    a = l / 2,
    b = 0.88,
    mid = k === 'pickup' ? 1.02 : 0.92,
    top = k === 'pickup' ? 1.72 : k === 'wagon' ? 1.52 : 1.42,
    // the cabin: foot from x0 to x1, roof from r0 to r1
    [x0, r0, r1, x1] = { sedan: [-1.75, -1.05, 0.25, 0.95], wagon: [-2.1, -1.85, 0.3, 1.0], pickup: [-0.35, -0.22, 0.7, 1.3] }[k]; // prettier-ignore
  out.prism([[-a, 0.42], [-a + 0.1, 0.3], [a - 0.12, 0.3], [a, 0.44], [a - 0.03, mid - 0.2], [a - 0.25, mid - 0.09], [x1, mid], [-a + 0.05, mid]], -b, b, W(c)); // prettier-ignore
  out.prism([[x0, mid], [x1, mid], [r1, top - 0.03], [r1 - 0.12, top], [r0 + 0.1, top], [r0, top - 0.04]], -b + 0.1, b - 0.1, W(o.c2 || tone(c, 0.12))); // prettier-ignore
  for (const s of [1, -1])
    out.in(0, 0, 0, s > 0 ? 0 : PI, (q) => {
      const X = (p) => (s > 0 ? p : p.map(([x, y]) => [-x, y]).reverse()),
        z = b - 0.1 + 0.008,
        lo = mid + 0.05,
        hi = top - 0.1,
        at = (y, u, v) => u + ((v - u) * (y - mid)) / (top - mid), // along a slanted post
        L = (y) => at(y, x0, r0) + 0.09,
        R = (y) => at(y, x1, r1) - 0.09,
        m = k === 'pickup' ? null : (x0 + x1) / 2 + 0.05;
      const pane = (f, g) => flat(q, X([[f(lo), lo], [g(lo), lo], [g(hi), hi], [f(hi), hi]]), z, GLASS);
      if (m === null) pane(L, R);
      else pane(L, () => m - 0.04), pane(() => m + 0.04, R);
      if (!o.far) {
        flat(q, X([[R(lo) - 0.62, lo + 0.06], [R(lo) - 0.42, lo + 0.06], [R(hi) - 0.16, hi - 0.03], [R(hi) - 0.36, hi - 0.03]]), z + 0.004, SKY); // prettier-ignore
        for (const x of k === 'pickup' ? [x0 + 0.02, x1 - 0.25] : [m, x1 - 0.2, x0 + 0.55]) flat(q, X(rect(x - 0.01, 0.4, x + 0.01, mid - 0.03)), b + 0.005, tone(c, -0.3)); // prettier-ignore
        beam(q, [-a + 0.1, 0.5, b], [a - 0.1, 0.55, b + 0.02], tone(c, -0.2));
      }
      for (const x of [a - 0.85, -a + 0.88])
        if (o.far) flat(q, disc(s * x, 0.33, 0.38, 9).map(([u, v]) => [u, max(0.02, v)]), b + 0.02, '#3f3548'), flat(q, disc(s * x, 0.33, 0.18, 7), b + 0.03, '#d5dce0'); // prettier-ignore
        else wheel(q, s * x, b);
    });
  for (const [x, e, r] of [[a, 1, PI / 2], [-a, -1, -PI / 2]])
    out.in(x, 0, 0, r, (q) => {
      beam(q, [-b - 0.025, 0.32, -0.06], [b + 0.025, 0.5, 0.07], '#cfd8dc'); // wider than the body, or their sides lie in one plane
      for (const s of [-1, 1]) flat(q, e > 0 ? disc(s * 0.6, 0.64, 0.12, 12) : rect(s * 0.64 - 0.14, 0.58, s * 0.64 + 0.14, 0.72), 0.012, e > 0 ? '#fff3cf' : '#d8402f'); // prettier-ignore
    });
  // front and back window
  const g = (p, q, s) => {
    const n = [[p[0], p[1]], [q[0], q[1]]], w = b - 0.2, d = 0.012; // prettier-ignore
    out.poly(s > 0 ? [[n[0][0] + d, n[0][1] + d, w], [n[0][0] + d, n[0][1] + d, -w], [n[1][0] + d, n[1][1] + d, -w + 0.05], [n[1][0] + d, n[1][1] + d, w - 0.05]] : [[n[0][0] - d, n[0][1] + d, -w], [n[0][0] - d, n[0][1] + d, w], [n[1][0] - d, n[1][1] + d, w - 0.05], [n[1][0] - d, n[1][1] + d, -w + 0.05]], { m: 'mark', c: GLASS, s: null }); // prettier-ignore
  };
  const on = (u, v, t) => [u + (v - u) * t, mid + (top - mid) * t];
  g(on(x1, r1, 0.1), on(x1, r1, 0.86), 1), g(on(x0, r0, 0.14), on(x0, r0, 0.84), -1);
  if (k === 'pickup') {
    out.poly([[-a + 0.12, mid + 0.006, b - 0.1], [x0 - 0.05, mid + 0.006, b - 0.1], [x0 - 0.05, mid + 0.006, -b + 0.1], [-a + 0.12, mid + 0.006, -b + 0.1]], { m: 'mark', c: tone(c, -0.45), s: null }); // prettier-ignore
  }
  if (o.lights) beam(out, [0.0, top, -0.5], [0.24, top + 0.13, 0.5], '#e8452c');
  if (o.far) return;
  out.hardBox([0, mid / 2 + 0.05, 0], [l, mid - 0.1, b * 2], { s: 'van' });
  out.hardBox([(x0 + x1 + r0 + r1) / 4, (mid + top) / 2 - 0.05, 0], [(x1 - x0 + r1 - r0) / 2, top - mid + 0.1, b * 2 - 0.2], { s: 'van' }); // prettier-ignore
}
