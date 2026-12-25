// What stands about in a city: tables, chairs, parasols, benches, lamps, trees, hedges, flowers. Pure, runs in node.
// x, z: where it stands, yaw: which way its front looks (radians, 0 is +z), in the space of the piece you are in.
import { HUE, tone, dice, beam, flat, rect, disc, cable, cloth } from './draw.js';
export { planter, bicycle, bottles } from '../../alley/small.js';
const { PI, sin, cos, max, min, round, hypot, atan2, sqrt } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  // small things that throw no shadow: nobody would see it, and it is drawn three times
  S = (c, o) => ({ m: 'thin', c, s: null, ...o });
/** a small table. o: r, h, c its top, foot: colour, square: 1 */
export function table(out, x, z, o = {}) {
  const r = o.r || 0.36,
    h = o.h || 0.73,
    c = o.c || HUE.cream,
    f = o.foot || HUE.iron;
  if (o.square) out.box([x, h - 0.02, z], [r * 2, 0.04, r * 2], W(c));
  else out.lathe([x, h - 0.04, z], [[r - 0.02, 0], [r, 0.01], [r, 0.04], [0, 0.04, tone(c, 0.2)]], W(c, { seg: 18 })); // prettier-ignore
  out.lathe([x, 0, z], [[r * 0.6, 0], [r * 0.55, 0.03], [0.035, 0.07], [0.03, h - 0.04]], W(f, { seg: 10 })); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(x, h / 2, z), r, h: h / 2 }, { s: o.s || 'wood' });
}
/** a café chair. Whoever sits on it looks along yaw. h: 0.45 for the seat */
export function chair(out, x, z, yaw, o = {}) {
  const c = o.c || '#c98a4c',
    f = o.frame || c,
    h = 0.45;
  out.in(x, 0, z, yaw, (q) => {
    q.box([0, h - 0.02, 0], [0.4, 0.04, 0.4], W(c));
    for (const a of [-0.17, 0.17]) {
      q.rod([a, 0, 0.18], [a * 0.95, h - 0.03, 0.16], 0.014, W(f, { seg: 5 }));
      q.rod([a * 1.1, 0, -0.21], [a, 0.88, -0.2], 0.014, W(f, { seg: 5 }));
    }
    // the back: two bent slats
    for (const [y, k] of [[0.62, 0.1], [0.79, 0.13]]) q.box([0, y, -0.205], [0.38, k, 0.025], W(tone(c, 0.06))); // prettier-ignore
    q.hardBox([0, h / 2, 0], [0.4, h, 0.4], { s: 'wood' });
    q.hardBox([0, 0.68, -0.2], [0.38, 0.44, 0.05], { s: 'wood', d: 1 });
  });
}
export function stool(out, x, z, c = HUE.red, h = 0.45) {
  out.drum([x, h - 0.05, z], 0.17, 0.05, W(c, { seg: 14 }));
  for (let i = 0; i < 4; i++) out.rod([x + cos(i * 1.57 + 0.8) * 0.17, 0, z + sin(i * 1.57 + 0.8) * 0.17], [x + cos(i * 1.57 + 0.8) * 0.11, h - 0.05, z + sin(i * 1.57 + 0.8) * 0.11], 0.012, W(tone(c, -0.2), { seg: 4 })); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(x, h / 2, z), r: 0.17, h: h / 2 }, { s: 'wood' });
}
/** a parasol. o: r, h the height of its edge (over 2 m: nobody bumps their head), cols by turns, n sides, c2 pole */
export function parasol(out, x, z, o = {}) {
  const r = o.r || 1.25,
    h = o.h || 2.1,
    k = o.cols || [HUE.cream, HUE.red],
    n = o.n || 8,
    up = o.up || 0.5,
    p = (i, q, y) => [x + cos((i / n) * 2 * PI) * q, y, z + sin((i / n) * 2 * PI) * q];
  for (let i = 0; i < n; i++) {
    const c = k[i % k.length];
    out.poly([p(i + 1, r, h), p(i, r, h), [x, h + up, z]], W(c, { two: 1, back: tone(c, -0.2) }));
    cloth(out, [p(i + 1, r, h), p(i, r, h), p(i, r * 1.01, h - 0.14), p(i + 1, r * 1.01, h - 0.14)], tone(c, -0.06), { amp: 0.02, n: [1, 1], ph: i }); // prettier-ignore
  }
  out.rod([x, 0, z], [x, h + up + 0.06, z], 0.022, { m: 'wall', c: o.c2 || HUE.cream, s: 'wood', d: 1 });
  out.lathe([x, 0, z], [[0.24, 0], [0.24, 0.05], [0.05, 0.1]], W(o.foot || HUE.iron, { seg: 12 })); // prettier-ignore
}
/** a bench to sit on, w wide, its seat h high. o: back: 0 without a back, c wood, c2 legs (iron) */
export function bench(out, x, z, yaw, o = {}) {
  const w = o.w || 1.6,
    h = o.h || 0.43,
    c = o.c || '#b2653f',
    f = o.c2 || HUE.iron;
  out.in(x, 0, z, yaw, (q) => {
    for (let i = 0; i < 3; i++) q.box([0, h - 0.02, 0.14 - i * 0.14], [w, 0.04, 0.12], W(tone(c, [0, 0.08, -0.05][i])));
    if (o.back !== 0) for (const [y, k] of [[0.62, 0], [0.79, 0.08]]) q.box([0, y, -0.25 - (y - 0.6) * 0.2], [w, 0.12, 0.03], W(tone(c, k), { pitch: -0.12 })); // prettier-ignore
    for (const a of [-w / 2 + 0.14, w / 2 - 0.14]) {
      q.box([a, h / 2 - 0.02, 0.14], [0.05, h - 0.04, 0.05], W(f));
      q.box([a, h / 2 - 0.02, -0.2], [0.05, h - 0.04, 0.05], W(f));
      if (o.back !== 0) q.rod([a, h - 0.05, -0.2], [a, 0.86, -0.31], 0.02, W(f, { seg: 5 })), q.rod([a, 0.62, 0.16], [a, 0.62, -0.25], 0.018, W(f, { seg: 5 })), q.rod([a, h, 0.16], [a, 0.62, 0.16], 0.016, W(f, { seg: 5 })); // prettier-ignore
    }
    q.hardBox([0, h / 2, -0.02], [w, h, 0.42], { s: 'wood' });
    if (o.back !== 0) q.hardBox([0, 0.66, -0.27], [w, 0.4, 0.07], { s: 'wood', d: 1 });
  });
}
/** an iron street lamp with one, two or no arms. o: h, c, globe: colour of its glass, arms */
export function lampPost(out, x, z, o = {}) {
  const h = o.h || 3.2,
    c = o.c || HUE.iron,
    g = o.globe || '#fff0cf';
  out.lathe([x, 0, z], [[0.15, 0], [0.13, 0.25], [0.07, 0.4], [0.05, 0.6], [0.04, h], [0, h]], { m: 'wall', c, s: 'metal', seg: 10, as: 'none' }); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(x, h / 2, z), r: 0.1, h: h / 2 }, { s: 'metal' });
  const bulb = (a, y, b) => {
    out.lathe(
      [a, y - 0.03, b],
      [
        [0.05, 0],
        [0.09, 0.05],
        [0.06, 0.08],
      ],
      W(c, { seg: 8 }),
    );
    out.ball([a, y + 0.19, b], 0.14, { m: 'glow', c: g, s: null, seg: 12, rings: 8 });
    out.lathe(
      [a, y + 0.31, b],
      [
        [0.08, 0],
        [0.03, 0.05],
        [0, 0.1],
      ],
      W(c, { seg: 8 }),
    );
  };
  const n = o.arms || 0;
  if (!n) return bulb(x, h, z);
  for (let i = 0; i < n; i++) {
    const t = (o.yaw || 0) + (i / n) * 2 * PI,
      a = [x + sin(t) * 0.4, z + cos(t) * 0.4];
    out.tube([[x, h - 0.35, z], [x + sin(t) * 0.28, h - 0.3, z + cos(t) * 0.28], [a[0], h - 0.12, a[1]]], 0.022, W(c)); // prettier-ignore
    bulb(a[0], h - 0.1, a[1]);
  }
}
/** a pot or a trough. o: r, h, c, square: [w, d], rim: colour. Gives the height of its earth. Put a plant on it */
export function pot(out, x, z, o = {}) {
  const h = o.h || 0.4,
    c = o.c || '#c4673f',
    y = o.y || 0;
  if (o.square) {
    const [w, d] = o.square;
    out.span([x - w / 2, y, z - d / 2], [x + w / 2, y + h, z + d / 2], {
      m: 'wall',
      c,
      cap: '#5a3040',
      s: o.s || 'stone',
    });
    for (const [a, b, e, f] of [[-w / 2, -d / 2, w / 2, -d / 2 + 0.05], [-w / 2, d / 2 - 0.05, w / 2, d / 2], [-w / 2, -d / 2, -w / 2 + 0.05, d / 2], [w / 2 - 0.05, -d / 2, w / 2, d / 2]]) beam(out, [x + a, y + h, z + b], [x + e, y + h + 0.04, z + f], o.rim || tone(c, 0.15)); // prettier-ignore
  } else {
    const r = o.r || 0.2;
    out.lathe([x, y, z], [[r * 0.68, 0], [r * 0.95, h * 0.82], [r * 1.08, h * 0.82, o.rim || tone(c, 0.12)], [r * 1.08, h], [r * 0.9, h, '#5a3040'], [0, h * 0.95]], { m: 'wall', c, s: null, seg: 12 }); // prettier-ignore
    if (o.s !== null) out.hard({ t: 'cyl', c: out.P(x, y + h / 2, z), r, h: h / 2 }, { s: o.s || 'stone' });
  }
  return y + h;
}
/** a round bush of leaves, light: one lump. o: c, bloom: colour of its flowers, flat, tufts, dabs, hard: 1 solid */
export function bush(out, x, y, z, r, o = {}) {
  const seed = round((x + z) * 7) + 3;
  out.leaves([x, y, z], r, { m: r < 0.22 ? 'thin' : 'leaf', c: HUE.leaf, tufts: r < 0.22 ? 5 : 7, dabs: r < 0.22 ? 3 : 7, seg: r < 0.22 ? 6 : 8, rings: 4, d: 1, seed, ...o, s: o.hard ? 'plant' : null }); // prettier-ignore
  if (!o.bloom) return;
  // its flowers sit on the outside, a few together
  const q = dice(seed + 5),
    n = o.n ?? max(6, min(21, round(r * 60))),
    k = o.k || max(0.022, min(0.05, r * 0.13));
  for (let i = 0; i < n; i++) {
    const e = 0.15 + 1.35 * sqrt((i + q()) / n),
      t = ((i / 3) | 0) * 2.4 + (i % 3) * 0.26 + q() * 0.2,
      l = r * 1.01;
    out.ball([x + sin(e) * cos(t) * l, y + cos(e) * l * (o.flat || 1), z + sin(e) * sin(t) * l], k * (0.8 + q() * 0.4), { m: 'thin', c: i % 3 ? o.bloom : tone(o.bloom, 0.25), s: null, seg: 5, rings: 3 }); // prettier-ignore
  }
}
/** a clipped hedge along a line [[x, z], ..]. h, w. Solid */
export function hedge(out, pts, h = 0.5, w = 0.36, c = HUE.leaf, o = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]],
      L = hypot(b[0] - a[0], b[1] - a[1]),
      yaw = atan2(-(b[1] - a[1]), b[0] - a[0]),
      m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    out.box([m[0], h / 2, m[1]], [L + w * 0.4, h, w], {
      m: 'wall',
      c: tone(c, -0.1),
      cap: tone(c, 0.14),
      s: 'plant',
      yaw,
    });
    out.in(m[0], 0, m[1], yaw, (q) => {
      const n = max(2, round(L / 0.34)),
        r = dice(i * 7 + round(L * 10));
      for (let j = 0; j < n; j++) q.leaves([-L / 2 + ((j + 0.5) * L) / n, h - 0.03, (r() - 0.5) * w * 0.4], w * 0.52, { m: 'thin', c, flat: 0.45, tufts: 3, dabs: 2, seg: 6, rings: 4, s: null, seed: j + i * 9, bloom: o.bloom }); // prettier-ignore
    });
  }
}
/** one flowering plant: stems with a head of petals each. kind: 'daisy' | 'ball' | 'spike' | 'big'. y: where the earth is */
export function flower(out, x, y, z, h, c, kind = 'daisy', o = {}) {
  const a = o.lean ?? ((x * 53 + z * 31) % 1) * 0.5,
    t = o.dir ?? ((x * 17 + z * 41) % 1) * 6.3,
    e = [x + cos(t) * a * h * 0.5, y + h, z + sin(t) * a * h * 0.5],
    k = (o.k || 1) * 0.06;
  out.rod([x, y, z], e, 0.006, { m: 'thin', c: '#6f8f45', s: null, seg: 3, open: 1 });
  if (kind === 'ball') out.ball(e, k * 1.1, S(c, { seg: 6, rings: 4 }));
  else if (kind === 'spike')
    out.lathe([e[0], e[1] - k * 2.4, e[2]], [[0, 0], [k * 0.6, k * 0.6], [k * 0.45, k * 2.6], [0, k * 4]], S(c, { seg: 5 })); // prettier-ignore
  else {
    const n = kind === 'big' ? 9 : 6,
      r = k * (kind === 'big' ? 1.7 : 1.1);
    for (let i = 0; i < n; i++) {
      const p = (i / n) * 2 * PI,
        w = PI / n,
        q = (u, l, v) => [e[0] + cos(u) * l, e[1] + v, e[2] + sin(u) * l];
      out.poly([e, q(p + w, r * 0.7, r * 0.22), q(p, r, r * 0.12), q(p - w, r * 0.7, r * 0.22)], { m: 'thin', c: i % 2 ? c : tone(c, 0.12), s: null }); // prettier-ignore
    }
    out.ball([e[0], e[1] + r * 0.12, e[2]], r * 0.28, S(o.eye || '#f0b23e', { seg: 5, rings: 3 }));
  }
}
/** a bucket full of cut flowers for a stall: n heads of one kind, close together */
export function bunch(out, x, y, z, c, o = {}) {
  const h = o.h || 0.32,
    r = o.r || 0.13,
    n = o.n || 9;
  if (o.pot !== 0) out.lathe([x, y, z], [[r * 0.75, 0], [r, h], [r * 0.9, h, '#3a4a5e'], [0, h * 0.9]], W(o.pot || '#7f8fae', { seg: 10 })); // prettier-ignore
  out.leaves([x, y + h + 0.03, z], r * 1.12, {
    m: 'thin',
    c: '#6f8f45',
    tufts: 5,
    seg: 6,
    rings: 4,
    s: null,
    seed: x * 9,
  });
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      q = r * 1.35 * Math.sqrt((i + 0.4) / n);
    flower(out, x + cos(a) * q * 0.6, y + h * 0.9, z + sin(a) * q * 0.6, (o.up || 0.26) * (1.15 - (q / r) * 0.22), i % 4 === 3 && o.c2 ? o.c2 : c, o.kind, { lean: (q / r) * (o.wide || 0.75), dir: a, k: o.k || 1, eye: o.eye }); // prettier-ignore
  }
}
/** a tree for a painted crown: size [w, h]. A piece of its own, so that it fades before the camera: treeAt('id', x, z, w, h, colour, colour2, { seed, share, far }) */
export const treeAt = (id, x, z, w, h, c = '#6f8a45', c2 = '#a9a04a', o = {}) => ({ id, kind: 'tree', at: [x, o.y || 0, z], size: [w, h, o.d || w], color: c, color2: c2, share: 0.2, seed: 5, surf: 'palm', ...o }); // prettier-ignore
/** small bulbs on a string: from, to in the piece's own space */
export function bulbs(out, a, b, sag, n, cols = ['#fff0bf']) {
  const at = cable(out, a, b, sag, { r: 0.009 });
  for (let i = 0; i < n; i++) {
    const p = at((i + 0.5) / n);
    out.rod(p, [p[0], p[1] - 0.05, p[2]], 0.016, { m: 'thin', c: HUE.iron, s: null, seg: 5 });
    out.ball([p[0], p[1] - 0.1, p[2]], 0.05, { m: 'glow', c: cols[i % cols.length], s: null, seg: 8, rings: 6 });
  }
}
/** a wooden crate, open or closed. o: c, fill: colour of a heap of round things in it */
export function crate(out, x, z, w, h, d, o = {}) {
  const c = o.c || '#c98a4c',
    y = o.y || 0;
  out.in(x, y, z, o.yaw || 0, (q) => {
    const k = max(1, round(h / 0.2));
    q.box([0, h / 2, 0], [w - 0.03, h - 0.02, d - 0.03], W(tone(c, -0.35)));
    for (let j = 0; j < k; j++) q.box([0, (h * (j + 0.5)) / k, 0], [w, h / k - 0.03, d], W(tone(c, j % 2 ? 0.08 : 0), { skip: 'y' })); // prettier-ignore
    for (const a of [-1, 1]) for (const b of [-1, 1]) q.box([a * (w / 2 - 0.022), h / 2, b * (d / 2 - 0.01)], [0.074, h, 0.05], W(tone(c, 0.15))); // prettier-ignore
    if (o.fill) {
      const f = [o.fill].flat(),
        r = o.r || 0.07,
        nx = max(1, Math.floor((w - 0.06) / (r * 1.8))),
        nz = max(1, Math.floor((d - 0.06) / (r * 1.8)));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) q.ball([-w / 2 + 0.03 + ((i + 0.5) * (w - 0.06)) / nx, h + r * 0.35 + ((i * 7 + j * 5) % 3) * 0.018, -d / 2 + 0.03 + ((j + 0.5) * (d - 0.06)) / nz], r, W(f[(i + j * 2) % f.length], { seg: 8, rings: 5 })); // prettier-ignore
    }
    if (o.s !== null) q.hardBox([0, h / 2, 0], [w, h, d], { s: o.s || 'wood' });
  });
}
/** a board on two legs that says something: sign(q) draws on its front, whose middle is at 0, h/2 */
export function easel(out, x, z, yaw, w, h, c, draw) {
  out.in(x, 0, z, yaw, (o) => {
    for (const q of [-1, 1]) {
      const a = [[-w / 2, 0.02, q * 0.22], [w / 2, 0.02, q * 0.22], [w / 2, h, q * 0.02], [-w / 2, h, q * 0.02]]; // prettier-ignore
      o.poly(q > 0 ? a : [a[1], a[0], a[3], a[2]], W(c));
    }
    o.hardBox([0, h / 2, 0], [w, h, 0.4], { s: 'wood' });
    draw?.(o, (y) => 0.02 + 0.2 * (1 - y / h) + 0.012);
  });
}
export { flat, rect, disc, min };
