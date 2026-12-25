// What you see through the windows: a pale bright sky, bare trees, roofs of the neighbours, a fence. Painted on a ring round the house,
// quiet and light, so that the room stays the subject. One mesh, no light on it, no shadow.
import { Out } from '../../map/shape.js';
import { BOUNDS, ROOMS } from './plan.js';
import { dice, tone } from './kit.js';
const { PI, sin, cos, hypot } = Math;
export function garden() {
  const o = new Out({ id: 'garden', at: [0, 0, 0], surf: 'wood' }),
    { min, max } = BOUNDS,
    mx = (min[0] + max[0]) / 2,
    mz = (min[2] + max[2]) / 2,
    G = { m: 'glow', s: null, two: 1 },
    ring = (a, k, y) => [mx + cos(a) * (14 + k), y, mz + sin(a) * (17 + k)],
    N = 40,
    e = dice(19);
  // the sky: four steps, lightest above the roofs
  for (let i = 0; i < N; i++) {
    const a = (i / N) * PI * 2, b = ((i + 1) / N) * PI * 2; // prettier-ignore
    for (const [y0, y1, c] of [[-1, 4.2, '#fbf6ea'], [4.2, 7, '#f1f5f1'], [7, 11, '#e4eff3'], [11, 32, '#d6e8f1']]) o.poly([ring(a, 8, y0), ring(b, 8, y0), ring(b, 8, y1), ring(a, 8, y1)], { ...G, c }); // prettier-ignore
  }
  /** a flat piece of paper standing at angle a, k metres further out than the ring: its own x to the side, y up, d nearer to the house */
  const card = (a, k) => {
    const [x, , z] = ring(a, k, 0),
      n = [mx - x, mz - z],
      l = hypot(...n);
    return (u, y, d = 0) => [x - (n[1] / l) * u + (n[0] / l) * d, y, z + (n[0] / l) * u + (n[1] / l) * d];
  };
  // far off, a soft line of trees
  for (let i = 0; i < 46; i++) {
    const P = card((i / 46) * PI * 2, 7.5), r = e.in(1.6, 2.6), h = e.in(1.2, 2.4); // prettier-ignore
    o.poly(Array.from({ length: 12 }, (_, j) => P(cos((j / 12) * PI * 2) * r, h + sin((j / 12) * PI * 2) * r * 0.8)), { ...G, c: tone('#dfe3d8', e.in(-0.02, 0.03)) }); // prettier-ignore
  }
  // the neighbours: gables and long roofs in washed-out colours
  for (let i = 0; i < 9; i++) {
    const P = card((i / 9) * PI * 2 + e.in(-0.12, 0.12), e.in(4.5, 6)), w = e.in(2.2, 3.2), h = e.in(2.2, 3.0), t = h + e.in(1.2, 1.7), c = e.of(['#efe3d2', '#e6dfda', '#e3e4e0', '#ecd9cc']), roof = e.of(['#c3c2ca', '#c9b8b0', '#b9bfc8']); // prettier-ignore
    o.poly([P(-w, -0.2), P(w, -0.2), P(w, h), P(0.2 * w, t), P(-0.6 * w, t), P(-w, h)], { ...G, c });
    o.poly([P(-w - 0.3, h - 0.1, 0.06), P(-w + 0.05, h - 0.1, 0.06), P(-0.55 * w, t, 0.06), P(0.2 * w, t, 0.06), P(w - 0.0, h - 0.1, 0.06), P(w + 0.35, h - 0.1, 0.06), P(0.26 * w, t + 0.22, 0.06), P(-0.62 * w, t + 0.22, 0.06)], { ...G, c: roof }); // prettier-ignore
    o.poly([P(w * 0.4, t - 0.35, 0.12), P(w * 0.55, t - 0.55, 0.12), P(w * 0.55, t + 0.6, 0.12), P(w * 0.4, t + 0.6, 0.12)], { ...G, c: '#d3b3a4' }); // prettier-ignore
    for (const u of [-0.55, 0.15]) o.poly([P(w * u, h - 1.2, 0.06), P(w * u + 0.6, h - 1.2, 0.06), P(w * u + 0.6, h - 0.4, 0.06), P(w * u, h - 0.4, 0.06)], { ...G, c: '#fdf0cf' }); // prettier-ignore
  }
  // bare trees: a stem that divides again and again
  const twig = (P, x, y, a, l, w, n, c) => {
    const X = x + sin(a) * l, Y = y + cos(a) * l, s = cos(a), k = -sin(a), v = w * 0.62; // prettier-ignore
    o.poly([P(x - s * w, y - k * w), P(x + s * w, y + k * w), P(X + s * v, Y + k * v), P(X - s * v, Y - k * v)], { ...G, c }); // prettier-ignore
    if (!n) return;
    twig(P, X, Y, a + e.in(0.18, 0.5), l * e.in(0.68, 0.84), v, n - 1, c);
    twig(P, X, Y, a - e.in(0.18, 0.5), l * e.in(0.68, 0.84), v, n - 1, c);
    if (n > 2) twig(P, x + sin(a) * l * 0.6, y + cos(a) * l * 0.6, a + e.of([-1, 1]) * e.in(0.6, 0.9), l * 0.62, v * 0.7, n - 2, c); // prettier-ignore
  };
  for (let i = 0; i < 13; i++) {
    const k = e.in(0.5, 3.6);
    twig(card((i / 13) * PI * 2 + e.in(-0.12, 0.12), k), 0, -0.2, e.in(-0.08, 0.08), e.in(1.7, 2.3), 0.13, 5, tone('#b5a79f', k * 0.05)); // prettier-ignore
  }
  // the fence, and a few evergreen bushes before it
  for (let i = 0; i < 150; i++) {
    const P = card((i / 150) * PI * 2, 0.2 + (i % 2) * 0.06), h = 1.35; // prettier-ignore
    o.poly([P(-0.3, -0.2), P(0.3, -0.2), P(0.3, h), P(0, h + 0.1), P(-0.3, h)], { ...G, c: tone('#e2d2bd', i % 2 ? 0.05 : -0.02) }); // prettier-ignore
  }
  for (let i = 0; i < 24; i++) {
    const P = card((i / 24) * PI * 2 + e.in(-0.1, 0.1), -0.5 - (i % 3) * 0.08), r = e.in(0.5, 0.95), c = tone('#a9bf9d', e.in(-0.04, 0.08)); // prettier-ignore
    o.poly(Array.from({ length: 11 }, (_, j) => P(cos((j / 11) * PI * 2) * r, 0.25 + sin((j / 11) * PI * 2) * r * 0.85)), { ...G, c }); // prettier-ignore
  }
  // grass round the house
  const F = 26, y = -0.12, c = '#cfdab8'; // prettier-ignore
  for (const [a, b, p, q] of [[mx - F, ROOMS.piano.x[0], mz - F, mz + F], [max[0], mx + F, mz - F, mz + F], [min[0], max[0], mz - F, min[2]], [min[0], max[0], max[2], mz + F]]) o.poly([[a, y, q], [b, y, q], [b, y, p], [a, y, p]], { ...G, c }); // prettier-ignore
  return o;
}
