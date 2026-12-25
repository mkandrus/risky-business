// Underfoot and far away: paving, kerbs, paths, the houses behind, hills. Pure, runs in node.
import { HUE, tone, dice, beam, flat, rect, floorOn } from './draw.js';
const { PI, sin, cos, hypot, max, round } = Math;
/** the ground itself, solid: a large plate. o: c, x0 z0 x1 z1, y */
export const ground = (out, o = {}) =>
  out.span([o.x0 ?? -45, (o.y || 0) - 0.5, o.z0 ?? -45], [o.x1 ?? 45, o.y || 0, o.z1 ?? 45], { m: 'ground', c: o.c || '#b18f88', s: o.s || 'ground', skip: 'XxyzZ' }); // prettier-ignore
/** flags or tiles over a rectangle. o: w, l size of one, gap, joint: colour between, cs: colours by turns, half: 1 every other row moved, a: turned, keep(x, z): false leaves one out */
export function paving(out, x0, z0, x1, z1, o = {}) {
  const w = o.w || 0.6,
    l = o.l || w,
    g = o.gap ?? 0.02,
    y = o.y || 0.004,
    r = dice(o.seed || 3),
    cs = o.cs || ['#d8b79c', '#d8b79c', '#dfc0a6', '#cfae94'],
    nz = max(1, round((z1 - z0) / l)),
    nx = max(1, round((x1 - x0) / w)),
    p = (x1 - x0) / nx,
    q = (z1 - z0) / nz;
  if (o.joint) floorOn(out, rect(x0, z0, x1, z1), o.joint, y);
  for (let j = 0; j < nz; j++)
    for (let i = o.half && j % 2 ? -1 : 0; i < nx; i++) {
      const s = o.half && j % 2 ? p / 2 : 0,
        a = max(x0, x0 + i * p + s),
        b = Math.min(x1, x0 + (i + 1) * p + s),
        z = z0 + j * q,
        c = o.check ? cs[(((i + j) % cs.length) + cs.length) % cs.length] : r.of(cs);
      if (o.keep && !o.keep((a + b) / 2, z + q / 2)) continue;
      floorOn(out, rect(a + g / 2, z + g / 2, b - g / 2, z + q - g / 2), c, y + 0.003);
    }
}
/** a band along a line of points [[x, z], ..]: a path, a painted line, a gutter. t: metres to the right of the line, from t0 to t1 */
export function strip(out, pts, t0, t1, c, o = {}) {
  const N = pts.map((p, i) => {
      const a = pts[max(0, i - 1)],
        b = pts[Math.min(pts.length - 1, i + 1)],
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    }),
    at = (i, t) => [pts[i][0] + N[i][0] * t, pts[i][1] + N[i][1] * t];
  for (let i = 0; i < pts.length - 1; i++) floorOn(out, [at(i, t0), at(i, t1), at(i + 1, t1), at(i + 1, t0)], c, o.y || 0.005); // prettier-ignore
}
/** a raised kerb round a bed or a pavement: pts [[x, z], ..], h high, w wide. closed: 1. Solid, low enough to step over */
export function kerb(out, pts, h = 0.12, w = 0.14, c = '#d8c2ae', o = {}) {
  const n = pts.length;
  for (let i = 0; i < (o.closed ? n : n - 1); i++) {
    const [a, b] = [pts[i], pts[(i + 1) % n]],
      L = hypot(b[0] - a[0], b[1] - a[1]);
    out.box([(a[0] + b[0]) / 2, h / 2, (a[1] + b[1]) / 2], [L + w * 0.3, h, w], { m: 'wall', c: tone(c, i % 2 ? 0.05 : -0.03), cap: tone(c, 0.12), s: o.s === undefined ? 'stone' : o.s, yaw: Math.atan2(-(b[1] - a[1]), b[0] - a[0]), skip: 'y', d: 1 }); // prettier-ignore
  }
}
/** points on a circle or a part of it, for kerb and strip. From +x towards +z */
export const circle = (x, z, r, n = 24, a0 = 0, a1 = PI * 2) =>
  Array.from({ length: n + (a1 - a0 < 6.28 ? 1 : 0) }, (_, i) => {
    const t = a0 + ((a1 - a0) * i) / n;
    return [x + cos(t) * r, z + sin(t) * r];
  });
/**
 * Houses nobody walks up to: a body, windows, a flat roof with something on it, or a pitched one. In one piece with cell: 'far' they are one draw.
 * list: [[x, z, w, d, h, rot in degrees, colour, { floors, trim, roof: colour of a pitched roof, rise, lit }], ..]
 */
export function farHouses(out, list) {
  list.forEach(([x, z, w, d, h, rot, c, o = {}], i) =>
    out.in(x, 0, z, (rot * PI) / 180, (q) => {
      const n = o.floors || max(1, round(h / 3)),
        t = o.trim || tone(c, 0.4),
        k = { m: 'wall', s: null };
      q.span([-w / 2, 0, -d / 2], [w / 2, h, d / 2], { ...k, c, cap: tone(c, -0.1), skip: 'y' });
      if (o.roof) {
        const r = o.rise || 1.6;
        for (const a of [0, PI]) q.in(0, 0, 0, a, (p) => p.poly([[-w / 2 - 0.3, h - 0.2, d / 2 + 0.4], [w / 2 + 0.3, h - 0.2, d / 2 + 0.4], [w / 2 + 0.3, h + r, 0], [-w / 2 - 0.3, h + r, 0]], { ...k, c: o.roof, two: 1 })); // prettier-ignore
        for (const a of [-1, 1]) q.poly([[(a * w) / 2, h, (a * d) / 2], [(a * w) / 2, h, (-a * d) / 2], [(a * w) / 2, h + r, 0]], { ...k, c }); // prettier-ignore
      } else beam(q, [-w / 2 - 0.1, h - 0.1, -d / 2 - 0.1], [w / 2 + 0.1, h + 0.25, d / 2 + 0.1], t);
      for (const s of [0, 1, 2, 3])
        q.in(0, 0, 0, (s * PI) / 2, (p) => {
          // windows only where somebody in the middle could see them
          const e = p.N(0, 0, 1),
            at = p.P(0, 0, (s % 2 ? w : d) / 2);
          if (e[0] * at[0] + e[2] * at[2] > 0) return;
          const f = (s % 2 ? w : d) / 2,
            l = s % 2 ? d : w,
            m = max(1, round(l / 2));
          for (let j = 0; j < n; j++)
            for (let e = 0; e < m; e++) {
              const a = -l / 2 + ((e + 0.5) * l) / m,
                y = (h / n) * j + (h / n) * 0.3,
                on = o.lit && (i * 3 + s * 2 + e + j) % 4 < o.lit;
              flat(p, rect(a - 0.42, y, a + 0.42, y + (h / n) * 0.5), f + 0.012, on ? '#ffd58a' : tone(c, -0.42), { m: on ? 'glow' : 'wall' }); // prettier-ignore
              beam(p, [a - 0.52, y - 0.1, f], [a + 0.52, y, f + 0.08], t, { m: 'mark', skip: 'zyxX' });
            }
        });
    }),
  );
}
/** rows of hills all round, unlit, in the colour of the air. list: [[distance, height, colour, seed], ..] from far to near. o: x, z, a0 a1: only from there to there */
export function hills(out, list, o = {}) {
  const n = 72,
    A = o.a0 ?? 0,
    B = o.a1 ?? PI * 2;
  for (const [R, h, c, s] of list) {
    const y = (a) => h * (0.55 + 0.25 * sin(a * 3 + s) + 0.14 * sin(a * 7 + s * 2) + 0.08 * sin(a * 13 + s));
    for (let i = 0; i < n; i++) {
      const a = A + ((B - A) * i) / n,
        b = A + ((B - A) * (i + 1)) / n,
        q = (t, v) => [(o.x || 0) + cos(t) * R, v, (o.z || 0) + sin(t) * R];
      out.poly([q(a, -6), q(b, -6), q(b, y(b)), q(a, y(a))], { m: 'glow', c, s: null, two: 1 });
    }
  }
}
export { HUE };
