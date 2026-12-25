// What people have built onto the rock: fronts of cut blocks, walls to lean on, iron rails. Pure, runs in node.
import { dice, tone, beam } from '../kit/draw.js';
import { wallWith, railing } from '../kit/build.js';
import { C } from './look.js';
const { hypot, atan2, max, min, round, sin } = Math;
/** cut blocks on a front from x0, y0 to x1, y1, round its holes: only the stones that stand out a little in colour. o: z, h: a course, seed, much: 0..1 */
export function blocks(out, x0, y0, x1, y1, holes = [], o = {}) {
  const r = dice(o.seed || 3),
    H = o.h || 0.3,
    n = max(1, round((y1 - y0) / H)),
    h = (y1 - y0) / n,
    z = (o.z || 0) + 0.008,
    g = 0.011;
  for (let j = 0; j < n; j++) {
    const a = y0 + j * h,
      b = a + h;
    for (let x = x0 - r() * 0.4; x < x1; ) {
      const w = 0.42 + r() * 0.42,
        c = C.blocks[(r() * 4) | 0],
        show = r() < (o.much ?? 0.72);
      let L = [[max(x, x0), min(x + w, x1)]];
      for (const [p, q, e, f] of holes)
        if (b > q + 0.01 && a < f - 0.01) L = L.flatMap(([s, t]) => [[s, min(t, p - 0.1)], [max(s, e + 0.1), t]].filter(([s, t]) => t - s > 0.07)); // prettier-ignore
      if (show) for (const [s, t] of L) if (t - s > 0.07) out.poly([[s + g, a + g, z], [t - g, a + g, z], [t - g, b - g, z], [s + g, b - g, z]], { m: 'mark', c, s: null }); // prettier-ignore
      x += w;
    }
  }
}
/** a front of laid stone. It looks towards +z, its middle at 0. holes as for wallWith. Only drawn */
export function front(out, w, y0, y1, holes = [], o = {}) {
  wallWith(out, -w / 2, y0, w / 2, y1, holes, { c: C.stone, depth: 0.28, inner: C.stone2, ...o });
  blocks(out, -w / 2, y0, w / 2, y1, holes, o);
}
/** a moulding along the upper edge of a front: a row of small teeth under a slab */
export function cornice(out, x0, x1, y, o = {}) {
  beam(out, [x0 - 0.06, y - 0.12, 0], [x1 + 0.06, y, 0.16], tone(C.stone, 0.3), { skip: 'z' });
  beam(out, [x0 - 0.02, y - 0.2, 0], [x1 + 0.02, y - 0.12, 0.07], C.stone2, { skip: 'z' });
  if (o.teeth !== 0) for (let i = 0, n = round((x1 - x0) / 0.32); i < n; i++) beam(out, [x0 + 0.08 + (i * (x1 - x0)) / n, y - 0.31, 0], [x0 + 0.22 + (i * (x1 - x0)) / n, y - 0.2, 0.08], C.blocks[0], { skip: 'zY' }); // prettier-ignore
}
/** goes along pts [[x, z], ..]: draw(q, length, i) with x along it, its middle at 0 */
export const alongLine = (out, pts, y, draw) => {
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    out.in((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, atan2(-(b[1] - a[1]), b[0] - a[0]), (q) => draw(q, hypot(b[0] - a[0], b[1] - a[1]), i)); // prettier-ignore
  }
};
/** a wall of laid stones to lean on, with slabs on it that nobody has cut twice the same. Solid */
export function parapet(out, pts, y, h = 0.5, w = 0.36, o = {}) {
  const r = dice(o.seed || 7);
  alongLine(out, pts, y, (q, L) => {
    const e = w * 0.5,
      t = 0.1;
    q.box([0, (h - t) / 2, 0], [L, h - t, w], { m: 'wall', c: C.stone, s: null, skip: 'yY' });
    q.hardBox([0, h / 2, 0], [L + 0.1, h, w], { s: 'rock' });
    for (const s of [0, Math.PI]) q.in(0, 0, 0, s, (f) => blocks(f, -L / 2, 0, L / 2, h - t, [], { z: w / 2, h: 0.2, seed: 5 + round(r() * 90), much: 0.6 })); // prettier-ignore
    for (let x = -L / 2 - 0.03; x < L / 2; ) {
      const l = min(0.55 + r() * 0.5, L / 2 + 0.03 - x),
        d = 0.03 + r() * 0.04;
      if (l > 0.05) q.box([x + l / 2, h - t / 2 + r() * 0.018, (r() - 0.5) * 0.02], [l - 0.016, t, 2 * e + d * 2], { m: 'wall', c: tone(C.blocks[(r() * 4) | 0], 0.18), s: null, skip: 'y' }); // prettier-ignore
      x += l;
    }
  });
}
/** iron between posts of stone. o: h, posts: 0 none */
export function rail(out, pts, y, o = {}) {
  const h = o.h || 0.95;
  alongLine(out, pts, y, (q, L, i) => {
    railing(q, -L / 2, L / 2, 0, 0, { h, c: C.iron, pitch: 0.2, rings: o.rings });
    if (o.posts !== 0)
      for (const x of i ? [L / 2] : [-L / 2, L / 2]) {
        q.box([x, (h + 0.08) / 2, 0], [0.3, h + 0.08, 0.3], { m: 'wall', c: C.blocks[2], s: 'rock', skip: 'y' });
        q.box([x, h + 0.12, 0], [0.38, 0.09, 0.38], { m: 'wall', c: tone(C.blocks[0], 0.2), s: null });
      }
  });
}
export { sin };
