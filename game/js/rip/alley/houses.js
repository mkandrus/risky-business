// Japanese houses for the map kit, in the same manner as game/js/map/houses.js: one call draws and makes solid. Pure, runs in node.
// A house stands with the middle of its front at its origin, its front looking to +z and its body behind (z < 0).
//
//   item: { kind: 'jhouse', at, rot, size: [w, height of the walls, d],
//           recess    metres the ground floor stands open behind the front line (a shop)
//           lowH      height of the ground floor's ceiling
//           pent      { y, out, rise, back }: the small roof over the shop front. y: its outer edge
//           up        how far the upper floor stands back
//           roof      { kind: 'side' | 'front' | 'shed' | 'none', rise, over, ends }     side: the ridge runs along the street
//           front, upper    names in FRONTS: what is built onto the ground floor and the upper wall
//           wall, wood, tile, side    colours }
import { tone } from '../../map/shape.js';
import { C } from './look.js';
import { FRONTS } from './fronts.js';
const { PI, atan2, hypot, max, min, round } = Math;
/** an edge hands can hold: from (x0, y, z) to (x1, y, z) in the piece's own space, in front of it +z. See sim/holds.js */
export const holdOn = (out, x0, x1, y, z) => {
  const a = out.P(max(x0, x1), y, z),
    b = out.P(min(x0, x1), y, z),
    n = out.N(0, 0, 1);
  (out.holds ||= []).push([...a, ...b, n[0], n[2], 0]);
};
/**
 * One slope of a tiled roof. Its lower edge runs from x0 to x1 at y, z; it rises by `up` over `back` metres. Long calm ribs, a row of round
 * tile ends along the edge, boards and rafters below
 */
export function slope(out, x0, x1, y, z, up, back, o = {}) {
  const c = o.c || C.tile,
    w = x1 - x0,
    L = hypot(up, back),
    a = atan2(up, back),
    s = o.s === undefined ? 'roof' : o.s,
    n = max(2, round(w / (o.pitch || 0.3))),
    p = w / n,
    t = o.thick || 0.1,
    // along the slope: u metres up it, h off it
    P = (x, u, h) => [x, y + (u * up) / L + (h * back) / L, z - (u * back) / L + (h * up) / L];
  out.with({ m: 'wall', s: null }, () => {
    out.poly([P(x0, 0, 0), P(x1, 0, 0), P(x1, L, 0), P(x0, L, 0)], { c });
    const hi = tone(c, 0.16);
    if (!o.tin)
      for (let i = 0; i <= n; i++) {
        const x = x0 + min(max(i * p, 0.05), w - 0.05),
          r = 0.052;
        // m mark: the ribs throw no shadow, or every eave would have a comb for an edge
        out.poly([P(x - r, 0, 0), P(x - r * 0.5, 0, r), P(x - r * 0.5, L, r), P(x - r, L, 0)], { c, m: 'mark' });
        out.poly([P(x - r * 0.5, 0, r), P(x + r * 0.5, 0, r), P(x + r * 0.5, L, r), P(x - r * 0.5, L, r)], { c: hi, m: 'mark' });
        out.poly([P(x + r * 0.5, 0, r), P(x + r, 0, 0), P(x + r, L, 0), P(x + r * 0.5, L, r)], { c, m: 'mark' });
        // the round end of the row
        const q = P(x, -0.012, -0.005);
        out.poly(
          Array.from({ length: 8 }, (_, k) => [
            q[0] + 0.075 * Math.cos((k * PI) / 4),
            q[1] + 0.075 * Math.sin((k * PI) / 4),
            q[2] + 0.02,
          ]),
          { c: hi, m: 'mark' },
        );
      }
    else
      for (let i = 1; i < n; i++)
        out.poly([P(x0 + i * p - 0.03, 0, 0.012), P(x0 + i * p + 0.03, 0, 0.012), P(x0 + i * p + 0.03, L, 0.012), P(x0 + i * p - 0.03, L, 0.012)], { c: hi }); // prettier-ignore
    // the edge, the ends, and the boards you see from the street
    const w2 = o.wood || C.beam;
    out.poly([P(x0, 0, -t), P(x1, 0, -t), P(x1, 0, 0), P(x0, 0, 0)], { c: o.tin ? tone(c, -0.2) : tone(c, -0.12) });
    out.poly([P(x0, L, -t), P(x0, 0, -t), P(x0, 0, 0), P(x0, L, 0)], { c: tone(c, -0.1) });
    out.poly([P(x1, 0, -t), P(x1, L, -t), P(x1, L, 0), P(x1, 0, 0)], { c: tone(c, -0.1) });
    out.poly([P(x0, L, -t), P(x1, L, -t), P(x1, 0, -t), P(x0, 0, -t)], { c: tone(w2, 0.18) });
    if (o.back) out.poly([P(x1, L, -t), P(x0, L, -t), P(x0, L, 0), P(x1, L, 0)], { c });
    if (o.rafters !== 0) {
      const m = max(2, round(w / 0.45)),
        l = min(L, o.rafters || 0.8);
      for (let i = 0; i < m; i++) {
        const x = x0 + ((i + 0.5) * w) / m,
          mid = P(x, l / 2 + 0.05, -t - 0.035);
        out.box(mid, [0.06, 0.07, l], { m: 'mark', c: w2, pitch: a, skip: 'Yz' });
      }
    }
  });
  const m = P((x0 + x1) / 2, L / 2, -t / 2 + 0.02);
  if (s) {
    out.hardBox(m, [w, t + 0.05, L], { pitch: a, s, d: 1 });
    if (o.hold !== 0) holdOn(out, x0 + 0.1, x1 - 0.1, y + 0.03, z + 0.02);
  }
}
/** the ridge: a low bar with a rounded top and a tile at each end */
export function ridge(out, x0, x1, y, z, o = {}) {
  const c = o.c || C.tile,
    k = o.k || 1;
  out.with({ m: 'wall', s: 'roof', d: 1 }, () => {
    out.span([x0, y - 0.06, z - 0.13 * k], [x1, y + 0.1 * k, z + 0.13 * k], { c: tone(c, -0.08) });
    out.span([x0 - 0.03, y + 0.1 * k, z - 0.08 * k], [x1 + 0.03, y + 0.2 * k, z + 0.08 * k], { c: tone(c, 0.18) });
    for (const x of [x0, x1]) out.box([x, y + 0.08 * k, z], [0.09, 0.42 * k, 0.4 * k], { c: tone(c, 0.05) });
  });
}
/** a whole roof over a body from x -w/2..w/2 and z -d..0, walls h high */
export function roof(out, w, d, h, o = {}) {
  const c = o.c || C.tile,
    over = o.over ?? 0.55,
    e = o.ends ?? 0.25,
    q = { c, wood: o.wood, tin: o.tin, pitch: o.pitch };
  if (o.kind === 'shed') {
    const r = o.rise ?? 0.6,
      k = r / d;
    slope(out, -w / 2 - e, w / 2 + e, h - over * k, over, r + 2 * over * k, d + 2 * over, { ...q, back: 1 });
    return;
  }
  if (o.kind === 'front') {
    // the gable looks at the street: the same roof, turned
    out.in(0, 0, -d / 2, PI / 2, (z) =>
      z.in(0, 0, w / 2, 0, (n) => roof(n, d, w, h, { ...o, kind: 'side', ends: over, over: e, gable: 0 })),
    );
    return;
  }
  const r = o.rise ?? 1.2,
    k = r / (d / 2);
  slope(out, -w / 2 - e, w / 2 + e, h - over * k, over, r + over * k, d / 2 + over, q);
  out.in(0, 0, -d, PI, (z) => slope(z, -w / 2 - e, w / 2 + e, h - over * k, over, r + over * k, d / 2 + over, q));
  ridge(out, -w / 2 - e, w / 2 + e, h + r + 0.03, -d / 2, { c });
}
/** the three-cornered wall under a gable, at both ends of a body whose ridge runs along x */
export function gables(out, w, d, h, r, c, s) {
  for (const q of [-1, 1])
    out.poly(
      q > 0
        ? [[w / 2, h, 0], [w / 2, h, -d], [w / 2, h + r - 0.05, -d / 2]]
        : [[-w / 2, h, -d], [-w / 2, h, 0], [-w / 2, h + r - 0.05, -d / 2]],
      { c, s, d: 1 },
    ); // prettier-ignore
}
export const HOUSE = {
  jhouse: {
    label: 'Japanese house',
    defaults: { size: [4.5, 4.8, 4.5], wall: C.plaster, wood: C.wood, tile: C.tile, surf: 'house' },
    options: { wall: [C.plaster, 'color', 'Walls'], wood: [C.wood, 'color', 'Wood'], tile: [C.tile, 'color', 'Roof'] },
    build(it, out) {
      const [w, h, d] = it.size,
        rec = it.recess || 0,
        low = it.lowH || (it.pent ? it.pent.y + 0.25 : h),
        up = it.up || 0,
        R = it.roof || {},
        W = it.wall,
        S = it.side || W;
      out.with({ m: 'wall', s: 'house' }, () => {
        // the ground floor. An open shop is a real room behind the front line
        if (rec) {
          const t = 0.12;
          out.span([-w / 2, 0, -d], [w / 2, low, -rec], { c: S, skip: 'Yy' });
          for (const q of [-1, 1])
            out.span([(q * w) / 2 - (q > 0 ? t : 0), 0, -rec], [(q * w) / 2 + (q > 0 ? 0 : t), low, 0], {
              c: S,
              skip: 'Yyz',
              cap: S,
            });
          out.span([-w / 2 + t, low - 0.12, -rec], [w / 2 - t, low, -0.015], { c: tone(it.wood, -0.15), skip: 'zYXx' });
        } else out.span([-w / 2, 0, -d], [w / 2, low, 0], { c: W, skip: 'Yy' });
        if (h > low + 0.05) out.span([-w / 2, low - 0.02, -d], [w / 2, h, -up], { c: S, skip: 'Yy' });
        if (R.kind !== 'none' && R.kind !== 'shed') {
          if (R.kind === 'front')
            out.in(0, 0, -(up + d) / 2, PI / 2, (z) =>
              z.in(0, 0, w / 2, 0, (n) => gables(n, d - up, w, h, R.rise ?? 1.2, S, 'house')),
            );
          else out.in(0, 0, -up, 0, (z) => gables(z, w, d - up, h, R.rise ?? 1.2, S, 'house'));
        }
      });
      if (it.pent) {
        const { y, out: o, rise = 0.5, back = up, ends = 0.12 } = it.pent;
        slope(out, -w / 2 - ends, w / 2 + ends, y, o, rise, o + back, {
          c: it.pent.c || it.tile,
          wood: it.wood,
          tin: it.pent.tin,
        });
      }
      if (R.kind !== 'none') out.in(0, 0, -up, 0, (z) => roof(z, w, d - up, h, { c: it.tile, wood: it.wood, ...R }));
      FRONTS[it.front]?.(out, w, low, it);
      if (it.upper) out.in(0, 0, -up, 0, (z) => FRONTS[it.upper]?.(z, w, h, it, low));
    },
  },
};
