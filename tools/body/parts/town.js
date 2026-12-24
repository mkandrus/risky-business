// The townsfolk of Valparaiso: nine invented people who look out of windows, sell, wait and mend. They wear what Mckane gave them, piece
// by piece and colour by colour: docs/overhaul/notes/wear.md. Few pieces and flat colour, and every pattern is cut into the cloth.
import { ball, blade, bone, box, cord, egg, loft, mirror, smax, smin, smooth, union } from '../sdf.js';
import { armhole, armS, leafy, make, neckline, onSleeve as onArm, onTrunk, sleeve, trunk } from './tops.js';
import { trousers } from './bottoms.js';
import { cut } from './hair.js';
import { down, flesh } from './skin.js';
const Z = -0.016,
  /** distance to a stripe pattern along v: every `step` metres one of width `w` */
  bands = (v, from, step, w = step / 2) => {
    const k = (((v - from) % step) + step) % step;
    return Math.abs(k - w / 2) - w / 2;
  };
/** a garment that remembers where it ends. Hem and cuffs are hollow for a finger's breadth only: a deep thin wall comes through itself */
const garment = (o) => ({ ...make({ deep: 0.012, ...o }), low: o.hem, end: o.end });
/** an area whose border is cut into the cloth, so it is one clean line. on: where it can be at all */
const edged = (id, f, on = () => true) => ({ id, cuts: [{ f, on }], f: (x, y, z) => (on(x, y, z) ? f(x, y, z) : 1) }),
  frontal = (x, y, z) => z > 0 && onTrunk(x, y),
  /** a pocket or a badge: four straight cuts. twice: one on either side */
  patch = (id, cx, cy, w, h, on, twice) => {
    const X = (x) => Math.abs((twice ? Math.abs(x) : x) - cx) - w,
      Y = (y) => Math.abs(y - cy) - h,
      m = 0.09;
    return {
      id,
      cuts: [
        { f: X, on: (x, y, z) => on(x, y, z) && Y(y) < m && X(x) < m },
        { f: (x, y) => Y(y), on: (x, y, z) => on(x, y, z) && X(x) < 0.004 },
      ],
      f: (x, y, z) => (on(x, y, z) ? Math.max(X(x), Y(y)) : 1),
    };
  };
/** where a line from c in direction d leaves the cloth */
const reach = (f, c, d) => {
    let a = 0,
      b = 0.3;
    for (let i = 0; i < 30; i++) {
      const m = (a + b) / 2;
      f(c[0] + d[0] * m, c[1] + d[1] * m, c[2] + d[2] * m) < 0 ? (a = m) : (b = m);
    }
    return c.map((v, k) => v + d[k] * a);
  },
  /** a grid of places, every second row moved over by half: [u, v] */
  scatter = (u0, u1, du, v0, v1, dv) => {
    const l = [];
    for (let j = 0, v = v0; v <= v1; v += dv, j++)
      for (let u = u0 + (j & 1 ? du / 2 : 0); u <= u1 + 1e-6; u += du) l.push([u, v]);
    return l;
  },
  /** hoops round the body and the sleeves, from one height, every `step` metres one that is half as wide */
  hoops = (step = 0.066, w = step / 2, y0 = 0.8, s0 = 0.02) => {
    const l = (a, b) => {
      const q = [];
      for (let v = a; v < b; v += step) q.push(v, v + w);
      return q;
    };
    return {
      id: 'stripe',
      cuts: [
        { f: armhole, on: () => true },
        ...l(s0, 0.44).map((v) => ({ f: (x, y) => armS(x, y) - v, on: onArm })),
        ...l(y0, 1.3).map((v) => ({ f: (x, y) => y - v, on: onTrunk })),
      ],
      f: (x, y) => (onArm(x, y) ? bands(armS(x, y), s0, step, w) : bands(y, y0, step, w)),
    };
  };
/**
 * A top as a piece. o: tris, areas, hem, sleeve (how loosely), over: it hangs over the trousers, edge: one more line to keep exact.
 * What lies under it is taken away by where it is, not by how deep it lies: nothing can come through that isn't there
 */
const top = (name, g, o) => ({
  name,
  f: g.f,
  brush: g.brush,
  solid: g.solid,
  cover: (x, y, z, b) =>
    g.cover(x, y, z, b) ||
    (b.slot === 'bottom'
      ? !!o.over && y > g.low + 0.03
      : onArm(x, y)
        ? armS(x, y) > 0.03 && armS(x, y) < g.end - 0.035
        : onTrunk(x, y) && y < 1.17 && y > g.low + 0.035),
  nf: g.plain,
  mixN: (x, y, z) => (g.solid(x, y, z) < -0.004 || g.collar?.(x, y, z) < 0.002 ? 0 : 0.85),
  box: [
    [-0.5, 0.72, -0.25],
    [0.5, 1.37, 0.27],
  ],
  cell: o.cell || 0.0062,
  tris: o.tris || 2600,
  weld: 0.0012,
  discs: o.discs,
  weight: (x, y, z) =>
    (onArm(x, y) ? armS(x, y) > g.end - 0.012 : y < g.low + 0.012) || (o.edge && Math.abs(o.edge(x, y, z)) < 0.01)
      ? 12
      : (onArm(x, y) ? armS(x, y) > g.end - 0.05 : y < g.low + 0.055)
        ? 5 // the turned-in side lies right behind this
        : y > 1.2 && Math.abs(x) < 0.09
          ? 4
          : 1,
  bind: { kind: 'cloth', hem: o.hem ?? 0.2, sleeve: o.sleeve ?? 0.25 },
  areas: [
    ...(o.areas || []),
    ...(g.collar && !o.plain ? [edged('trim', (x, y, z) => g.collar(x, y, z) - 0.0012)] : []),
  ],
});
/** shoulders and neck, the same for all of them. k: wider */
const SHOULDER = (k = 0) => [
    [1.2, 0.09 + k * 0.4, 0.093 + k * 0.5, 0.131 + k * 0.4, 2.4, -0.004],
    [1.232, 0.074 + k * 0.2, 0.082 + k * 0.3, 0.109 + k * 0.2, 2.2, -0.01],
    [1.26, 0.061, 0.066, 0.081, 2.1, -0.015],
    [1.284, 0.052, 0.054, 0.061, 2, -0.018],
    [1.32, 0.02, 0.022, 0.022, 2, -0.018],
  ],
  /** a sleeve that is r wide at the shoulder and w at its end, `end` metres down the arm */
  tube = (r, w, end, last = 1) =>
    sleeve(
      [
        [-0.05, r * 0.72, r * 0.72, r * 0.45, r * 0.72],
        [0, r * 0.9, r * 0.92, r * 0.68, r * 0.94],
        [end * 0.35, r, r * 1.03, r * 0.76, r * 1.1],
        [end * 0.75, (r + w) / 2, (r + w) / 2, (r + w) * 0.39, (r + w) * 0.53],
        [end * 0.95, w, w, w * 0.78, w * 1.02],
        [end + 0.015, w * last, w * last, w * 0.76 * last, w * last],
      ],
      [0.02, 0.004],
    ),
  puff = (r, end) =>
    sleeve(
      [
        [-0.05, 0.036, 0.036, 0.024, 0.036],
        [0, r * 0.85, r * 0.85, r * 0.72, r * 0.8],
        [end * 0.45, r, r, r * 0.85, r],
        [end * 0.8, r * 0.82, r * 0.82, r * 0.68, r * 0.85],
        [end, 0.041, 0.042, 0.033, 0.041],
        [end + 0.02, 0.043, 0.044, 0.035, 0.043],
      ],
      [0.02, 0.004],
    );
/** a skirt, or the lower half of a coat: one bell from the waist to y0. rows as in trunk(), but free in height */
const bell = (rows, { waves = 0, n = 9, from = 1 } = {}) => {
  const y0 = rows[0][0],
    y1 = rows[rows.length - 1][0],
    f = loft({
      a: [0, y0, 0],
      b: [0, y1, 0],
      rows: rows.map(([y, a, b, s, q = 2.3, sh = 0]) => [(y - y0) / (y1 - y0), a, b, s, s, q, sh]),
      ends: [0.004, 0.006],
    });
  return (x, y, z) => f(x, y, z) - waves * smooth(from, y0, y) * Math.cos(Math.atan2(x, z) * n + 0.6);
};
const skirt = (name, rows, o) => {
  const f = bell(rows, o),
    y0 = rows[0][0];
  return {
    name,
    // closed below: nobody looks up there, and a thin shell would cost more than the rest of the person
    f,
    box: [
      [-0.32, y0 - 0.02, -0.3],
      [0.32, rows[rows.length - 1][0] + 0.02, 0.32],
    ],
    cell: 0.0072,
    tris: o.tris || 1700,
    weld: 0.0012,
    weight: (x, y) => (y < y0 + 0.012 ? 8 : 4),
    aoR: 0.05,
    cover: (x, y, z, b) =>
      y > y0 + (o.short ?? 0.1) &&
      Math.abs(x) < 0.29 &&
      (b.slot !== 'shoes' ? y < rows[rows.length - 1][0] - 0.02 : f(x, y, z) < -0.005),
    bind: o.lap
      ? { kind: 'cloth', skirt: 1, lap: 1 }
      : { kind: 'cloth', skirt: 1, hem: o.swing ?? 0.5, hemTop: 0.8, hemLow: y0 },
    areas: o.areas || [],
  };
};
/** plain trousers. rows: [y, front, back, outside, inside] */
const legs = (name, rows, hem, o = {}) => {
  const g = trousers({ deep: 0.012, rows, hem: (x, y) => hem - y, rolls: o.rolls || [] });
  return {
    name,
    f: g.f,
    solid: g.solid,
    cover: (x, y, z, b) =>
      g.cover(x, y, z, b) || (b.slot === 'skin' && Math.abs(x) < 0.28 && y > hem + 0.045 && y < 0.93),
    brush: g.brush,
    nf: g.plain,
    mixN: (x, y, z) => (g.solid(x, y, z) < -0.004 ? 0 : 0.8),
    weight: (x, y) => (y < hem + 0.012 ? 10 : 1),
    box: [
      [-0.3, -0.01, -0.2],
      [0.3, 1.0, 0.22],
    ],
    cell: 0.0068,
    tris: o.tris || 1900,
    bind: { kind: 'cloth', cuff: 0.2 },
    areas: o.areas || [],
    discs: o.dots?.(g.on),
  };
};
// ---- Rosa keeps the snack stand: short puffed sleeves, one enormous apron from the chest to the shin
const ROSA = [
    [0.86, 0.118, 0.12, 0.158, 2.3],
    [0.94, 0.109, 0.105, 0.142, 2.3],
    [1.0, 0.105, 0.098, 0.136, 2.3],
    [1.07, 0.12, 0.099, 0.142, 2.3],
    [1.13, 0.124, 0.099, 0.145, 2.3],
    [1.175, 0.108, 0.098, 0.14, 2.3],
    ...SHOULDER(0.006),
  ],
  blouse = garment({
    trunk: trunk(ROSA),
    sleeve: puff(0.066, 0.205),
    hem: 0.93,
    end: 0.215,
  }),
  apronTop = (x, y, z) => Math.max(Math.abs(x) - 0.082 - 0.12 * smooth(1.06, 0.95, y), y - 1.165, 0.02 - z);
/** green pinstripes, straight down the front of the apron */
const PINS = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => i * 0.036),
  pins = (inside) => ({
    id: 'pin',
    cuts: PINS.flatMap((v) =>
      [-0.0034, 0.0034].map((w) => ({ f: (x) => x - v - w, on: (x, y, z) => inside(x, y, z) < 0.002 })),
    ),
    f: (x, y, z) => Math.max(inside(x, y, z), Math.min(...PINS.map((v) => Math.abs(x - v))) - 0.0034),
  });
// ---- Ines, eighty and small: a plum cardigan open over a cream blouse, and a scarf as thick as a cushion
const cardigan = garment({
    trunk: trunk([
      [0.76, 0.14, 0.142, 0.18, 2.3],
      [0.9, 0.125, 0.124, 0.16, 2.3],
      [1.05, 0.111, 0.104, 0.143, 2.3],
      [1.16, 0.103, 0.1, 0.14, 2.3],
      ...SHOULDER(),
    ]),
    sleeve: tube(0.052, 0.042, 0.43, 0.98),
    hem: 0.875,
    end: 0.44,
  }),
  /** hoops for three people: teal for Nico, red for Marta */
  breton = garment({
    trunk: trunk([
      [0.76, 0.124, 0.142, 0.184, 2.6],
      [0.9, 0.119, 0.127, 0.173, 2.6],
      [1.05, 0.104, 0.102, 0.144, 2.6],
      [1.16, 0.1, 0.098, 0.14, 2.5],
      ...SHOULDER(),
    ]),
    sleeve: tube(0.05, 0.041, 0.42, 0.98),
    hem: 0.79,
    end: 0.43,
  });
// ---- Marta in her window: the same hoops in red, the sleeves full and pushed up
const pushed = garment({
  trunk: trunk([
    [0.76, 0.128, 0.137, 0.192, 2.5],
    [0.88, 0.123, 0.129, 0.178, 2.4],
    [0.95, 0.115, 0.118, 0.164, 2.4],
    [1.01, 0.105, 0.1, 0.141, 2.4],
    [1.1, 0.11, 0.098, 0.142, 2.4],
    [1.16, 0.104, 0.097, 0.138, 2.4],
    ...SHOULDER(),
  ]),
  sleeve: tube(0.055, 0.05, 0.33, 0.92),
  hem: 0.79,
  end: 0.34,
});
// ---- Lucho has fished here for sixty years: a navy jumper as thick as a mattress over a belly
const roll = garment({
  trunk: trunk([
    [0.76, 0.158, 0.158, 0.214, 2.6],
    [0.86, 0.166, 0.151, 0.21, 2.5],
    [0.95, 0.158, 0.132, 0.195, 2.6],
    [1.05, 0.131, 0.108, 0.161, 2.6],
    [1.12, 0.116, 0.106, 0.158, 2.6],
    [1.17, 0.107, 0.104, 0.156, 2.5],
    ...SHOULDER(0.016),
  ]),
  sleeve: tube(0.053, 0.046, 0.42, 0.74),
  hem: 0.815,
  end: 0.44,
});
// ---- Tito owns the hardware shop: a barrel in a blue check shirt behind a green apron
const BARREL = [
    // forward, not sideways
    [0.76, 0.19, 0.142, 0.188, 2.2],
    [0.88, 0.202, 0.137, 0.186, 2.2],
    [0.98, 0.19, 0.127, 0.176, 2.2],
    [1.07, 0.158, 0.114, 0.162, 2.3],
    [1.13, 0.13, 0.108, 0.158, 2.4],
    [1.17, 0.114, 0.105, 0.154, 2.4],
    ...SHOULDER(0.012),
  ],
  shirt = garment({
    trunk: trunk(BARREL),
    sleeve: tube(0.052, 0.049, 0.33, 0.96),
    hem: 0.83,
    end: 0.34,
  }),
  // the bib is narrow and widens to the hips; two cords go up from its corners
  bib = (x, y, z) => Math.max(Math.abs(x) - 0.088 - 0.14 * smooth(1.06, 0.97, y), y - 1.165, 0.015 - z),
  cords = (x, y, z) => Math.max(Math.abs(Math.abs(x) - 0.076) - 0.0055, 1.16 - y, y - 1.275, 0 - z),
  CHECK = 0.07,
  check = (v, o = 0) => bands(v, o, CHECK, CHECK / 2),
  // rows across, and columns that turn into rings along the sleeve
  rowOf = (x, y) => (onArm(x, y) ? armS(x, y) - 0.01 : y),
  colOf = (x, y, z) => (onArm(x, y) ? z + 0.02 : x + CHECK / 4),
  lines = (a, b) => {
    const q = [];
    for (let v = Math.ceil(a / (CHECK / 2)) * (CHECK / 2); v < b; v += CHECK / 2) q.push(v);
    return q;
  },
  checkCuts = [
    { f: armhole, on: () => true },
    ...lines(-0.09, 0.36).map((v) => ({ f: (x, y) => armS(x, y) - 0.01 - v, on: onArm })),
    ...lines(0.8, 1.3).map((v) => ({ f: (x, y) => y - v, on: onTrunk })),
    ...lines(-0.06, 0.08).map((v) => ({ f: (x, y, z) => z + 0.02 - v, on: onArm })),
    ...lines(-0.18, 0.2).map((v) => ({ f: (x) => x + CHECK / 4 - v, on: onTrunk })),
  ];
// ---- Carmen hangs the washing: a teal shirt with cream buttons, the sleeves rolled up in one fat turn
const buttoned = garment({
    trunk: trunk([
      [0.76, 0.132, 0.144, 0.186, 2.5],
      [0.86, 0.132, 0.14, 0.186, 2.5],
      [0.95, 0.118, 0.122, 0.17, 2.4],
      [1.0, 0.102, 0.1, 0.142, 2.4],
      [1.07, 0.11, 0.1, 0.144, 2.4],
      [1.16, 0.107, 0.1, 0.143, 2.4],
      ...SHOULDER(0.004),
    ]),
    sleeve: sleeve(
      [
        [-0.05, 0.036, 0.036, 0.023, 0.036],
        [0, 0.045, 0.046, 0.035, 0.047],
        [0.1, 0.052, 0.054, 0.041, 0.057],
        [0.24, 0.049, 0.051, 0.041, 0.053],
        [0.275, 0.048, 0.05, 0.04, 0.051],
        [0.287, 0.056, 0.058, 0.047, 0.059],
        [0.32, 0.056, 0.058, 0.047, 0.059],
        [0.345, 0.053, 0.055, 0.045, 0.056],
      ],
      [0.02, 0.006],
    ),
    hem: 0.79,
    end: 0.33,
  }),
  // ---- Raul drives the 802: pale blue shirt, navy collar, a belly the wheel knows well
  driver = garment({
    trunk: trunk([
      [0.76, 0.142, 0.146, 0.194, 2.5],
      [0.88, 0.142, 0.132, 0.177, 2.4],
      [1.0, 0.131, 0.113, 0.163, 2.4],
      [1.1, 0.12, 0.11, 0.168, 2.5],
      [1.16, 0.111, 0.107, 0.164, 2.5],
      ...SHOULDER(0.02),
    ]),
    sleeve: tube(0.053, 0.044, 0.42, 0.98),
    hem: 0.82,
    end: 0.43,
  }),
  // ---- Pilar has the lever of the cable car: red with one row of brass, a long grey skirt, straight as a post
  tunic = garment({
    trunk: trunk([
      [0.76, 0.14, 0.142, 0.186, 2.4],
      [0.88, 0.13, 0.133, 0.172, 2.4],
      [0.97, 0.103, 0.102, 0.139, 2.4],
      [1.08, 0.106, 0.1, 0.146, 2.5],
      [1.16, 0.103, 0.1, 0.144, 2.6],
      ...SHOULDER(0.008),
    ]),
    sleeve: tube(0.046, 0.039, 0.42, 1.02),
    hem: 0.895,
    end: 0.43,
  });
/** where the front of a garment is, at this height */
const front = (f, x, y) => {
    let a = 0,
      b = 0.3;
    for (let i = 0; i < 30; i++) {
      const m = (a + b) / 2;
      f(x, y, m) < 0 ? (a = m) : (b = m);
    }
    return a;
  },
  /** one row of round buttons down the middle: a little piece of its own */
  row = (name, g, ys, r) => ({
    name,
    f: union(0.0005, ...ys.map((y) => egg([0, y, front(g.f, 0, y) + 0.001], [r, r, r * 0.55]))),
    box: [
      [-0.03, ys[0] - 0.03, 0.02],
      [0.03, ys[ys.length - 1] + 0.03, 0.22],
    ],
    cell: 0.0032,
    tris: 200,
    bind: { kind: 'cloth', hem: 0.1 },
    areas: [{ id: 'button', f: () => -1 }],
  }),
  every = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
const apronBell = bell(
  [
    [0.56, 0.196, 0.2, 0.226],
    [0.7, 0.198, 0.19, 0.22],
    [0.88, 0.21, 0.165, 0.2],
    [0.98, 0.197, 0.14, 0.183],
    [1.0, 0.191, 0.135, 0.177],
  ],
  { waves: 0.004, n: 7, from: 0.8 },
);
const NECK = egg([0, 1.13, -0.014], [0.16, 0.16, 0.11]);
/** a shirt collar turned down: a skin of cloth lying on the shoulders, with two short points in front. Its own piece, so its edge is clean */
const collar = (name, g) => {
  // how far out it reaches, by the angle from the front: a notch, a point, then the same all the way round
  const out = (a) => (a < 0.46 ? 0.084 + (a / 0.46) * 0.034 : 0.118 - 0.026 * smooth(0.46, 1.2, a)),
    edge = (x, y, z) => {
      const q = z + 0.014;
      return Math.hypot(x, q) + Math.max(0, 1.27 - y) * 0.8 - out(Math.atan2(Math.abs(x), q));
    },
    f = (x, y, z) =>
      smax(
        smax(Math.abs(g.solid(x, y, z) - 0.0065) - 0.0045, Math.max(edge(x, y, z) * 0.8, y - 1.294), 0.003),
        0.051 - Math.hypot(x, (z + 0.017) * 0.92),
        0.002,
      );
  return {
    name,
    f,
    box: [
      [-0.14, 1.14, -0.15],
      [0.14, 1.33, 0.15],
    ],
    cell: 0.0034,
    tris: 800,
    // shaded as one plain curve, or the shadow of the chin tears on its folds
    nf: NECK,
    mixN: () => 1,
    weight: (x, y, z) => (Math.abs(edge(x, y, z)) < 0.008 ? 8 : 1),
    bind: { kind: 'cloth' },
    areas: [{ id: 'trim', f: () => -1 }],
  };
};
/** a band round the neck, or a scarf: its own piece too. rings: [thickness, how it lies] as neckline() takes them */
const neckband = (name, g, tris, ...rings) => {
  const l = rings.map(([r, o]) => neckline(g.solid, r, o));
  return {
    name,
    f: (x, y, z) => l.reduce((d, q) => smin(d, q(x, y, z), 0.004), 1),
    box: [
      [-0.13, 1.18, -0.14],
      [0.13, 1.37, 0.14],
    ],
    cell: 0.0036,
    tris,
    nf: NECK,
    mixN: () => 1,
    bind: { kind: 'cloth' },
    areas: [{ id: 'trim', f: () => -1 }],
  };
};
// Rosa's dots: on the front and the back of her, and round each sleeve. None under the apron or across a seam
const blouseDots = [
  ...scatter(-0.124, 0.124, 0.062, 0.955, 1.235, 0.047).flatMap(([x, y]) =>
    [1, -1]
      .filter((k) => armhole(x, y) < -0.016 && !(k > 0 && apronTop(x, y, 0.1) < 0.016))
      .map((k) => reach(blouse.f, [x, y, 0.0], [0, 0, k])),
  ),
  ...scatter(0, 300, 60, 0.035, 0.19, 0.047).flatMap(([a, v]) => {
    const q = (a * Math.PI) / 180,
      c = down(v, 0, -0.01),
      n = down(v, 1, -0.01).map((e, i) => e - c[i]),
      p = reach(blouse.solid, c, [n[0] * Math.cos(q), n[1] * Math.cos(q), Math.sin(q)]);
    return armhole(p[0], p[1]) > 0.014 ? [p, [-p[0], p[1], p[2]]] : [];
  }),
];
const plainTrim = { tris: 2600, over: 1 };
export const townTops = [
  neckband('blouse-neck', blouse, 400, [0.0105, { drop: 0.025 }]),
  neckband('breton-neck', breton, 400, [0.0095, { rx: 0.059, rz: 0.056, drop: 0.016, lift: 0.004 }]),
  neckband(
    'scarf',
    cardigan,
    900,
    [0.025, { rx: 0.069, rz: 0.066, drop: 0.022, lift: 0 }],
    [0.0205, { rx: 0.061, rz: 0.058, drop: 0.016, lift: 0.021 }],
  ),
  neckband(
    'rollneck-neck',
    roll,
    600,
    [0.0155, { rx: 0.061, rz: 0.066, drop: 0.03, lift: -0.006 }],
    [0.015, { rx: 0.059, rz: 0.06, drop: 0.016, lift: 0.0 }],
    [0.0145, { rx: 0.058, rz: 0.055, drop: 0.006, lift: 0.004 }],
    [0.0115, { rx: 0.054, rz: 0.052, drop: 0.004, lift: 0.017 }],
  ),
  collar('pushed-collar', pushed),
  collar('check-collar', shirt),
  collar('buttoned-collar', buttoned),
  collar('driver-collar', driver),
  collar('tunic-collar', tunic),
  row('tunic-row', tunic, every(0.93, 1.175, 5), 0.0115),
  row('buttoned-row', buttoned, every(0.87, 1.175, 6), 0.0115),
  top('blouse', blouse, {
    tris: 2400,
    discs: { id: 'dot', r: 0.0125, at: blouseDots },
    areas: [
      {
        id: 'apron',
        cuts: [
          { f: armhole, on: () => true },
          { f: apronTop, on: onTrunk },
        ],
        f: (x, y, z) => (onTrunk(x, y) ? apronTop(x, y, z) : 1),
      },
      pins((x, y, z) => (onTrunk(x, y) ? apronTop(x, y, z) : 1)),
    ],
  }),
  top('cardigan', cardigan, {
    tris: 2600,
    over: 1,
    hem: 0.1,
    areas: [edged('blouse', (x) => Math.abs(x) - 0.036, frontal)],
  }),
  top('breton', breton, { ...plainTrim, areas: [hoops()] }),
  top('pushed', pushed, { ...plainTrim, areas: [hoops()] }),
  top('rollneck', roll, { ...plainTrim, areas: [] }),
  top('checkshirt', shirt, {
    tris: 1900,
    over: 1,
    areas: [
      { id: 'pale', cuts: checkCuts, f: (x, y, z) => Math.min(check(rowOf(x, y)), check(colOf(x, y, z))) },
      { id: 'cream', cuts: [], f: (x, y, z) => Math.max(check(rowOf(x, y)), check(colOf(x, y, z))) },
      edged('apron', bib, onTrunk),
      {
        id: 'apron',
        cuts: [
          ...[-0.0055, 0.0055].map((w) => ({
            f: (x) => Math.abs(x) - 0.076 - w,
            on: (x, y, z) => onTrunk(x, y) && y > 1.16 && z > 0,
          })),
          { f: (x, y) => y - 1.165, on: (x, y, z) => onTrunk(x, y) && z > 0 && Math.abs(x) < 0.09 },
        ],
        f: (x, y, z) => (onTrunk(x, y) ? cords(x, y, z) : 1),
      },
    ],
  }),
  {
    // the lower half of the apron goes round to the sides and leaves the seat free
    name: 'shopapron',
    f: (x, y, z) => {
      const d = apronBell(x, y, z);
      return smax(Math.abs(d + 0.006) - 0.0055, 0.0 - z, 0.003);
    },
    box: [
      [-0.3, 0.52, -0.06],
      [0.3, 1.02, 0.3],
    ],
    cell: 0.0056,
    tris: 1300,
    weight: (x, y, z) => (y < 0.575 || z < 0.02 ? 8 : 1),
    aoR: 0.05,
    bind: { kind: 'cloth', skirt: 1, hem: 0.4, hemTop: 0.8, hemLow: 0.56 },
    areas: [{ id: 'apron', f: () => -1 }],
  },
  top('buttoned', buttoned, plainTrim),
  top('driver', driver, plainTrim),
  top('tunic', tunic, { ...plainTrim, hem: 0.1 }),
];
const apronLow = (x, y, z) => Math.max(Math.abs(x) - 0.17, 0.41 - y, 0.03 - z),
  // Ines: a blue check. columns go round her, so they close behind
  COLS = 10,
  ROW = 0.07,
  colS = (x, y, z) => (Math.sin(Math.atan2(x, z) * COLS) * 0.17) / COLS,
  rowS = (y) => Math.abs((((y % ROW) + ROW) % ROW) - ROW / 2) - ROW / 4;
export const townBottoms = [
  skirt(
    'apronskirt',
    [
      [0.3, 0.21, 0.205, 0.25],
      [0.5, 0.193, 0.19, 0.236],
      [0.75, 0.168, 0.166, 0.21],
      [0.9, 0.14, 0.136, 0.178],
      [0.985, 0.116, 0.108, 0.147],
      [1.012, 0.114, 0.106, 0.145],
    ],
    {
      waves: 0.009,
      n: 9,
      from: 0.8,
      tris: 1800,
      areas: [{ id: 'apron', cuts: [apronLow], f: apronLow }, pins(apronLow)],
    },
  ),
  skirt(
    'checkskirt',
    [
      [0.2, 0.2, 0.2, 0.226],
      [0.4, 0.182, 0.182, 0.214],
      [0.75, 0.148, 0.148, 0.19],
      [0.86, 0.114, 0.115, 0.152],
      [0.95, 0.092, 0.09, 0.122],
    ],
    {
      lap: 1,
      tris: 900,
      areas: [
        {
          id: 'mid',
          cuts: [
            { f: colS, on: (x, y, z) => y > 0.206 },
            ...every(0, 1, 2).flatMap((h) =>
              Array.from({ length: 13 }, (_, i) => ({
                f: (x, y) => y - (i + 3 + 0.25 + h * 0.5) * ROW,
                on: () => true,
              })),
            ),
          ],
          f: (x, y, z) => Math.min(colS(x, y, z), rowS(y)),
        },
        { id: 'dark', cuts: [], f: (x, y, z) => Math.max(colS(x, y, z), rowS(y)) },
      ],
    },
  ),
  skirt(
    'longskirt',
    [
      [0.3, 0.176, 0.18, 0.214],
      [0.5, 0.165, 0.17, 0.206],
      [0.75, 0.145, 0.152, 0.192],
      [0.88, 0.108, 0.112, 0.148],
      [0.98, 0.084, 0.084, 0.118],
    ],
    { tris: 1300, swing: 0.2 },
  ),
  legs(
    'cords',
    [
      [0.94, 0.12, 0.12, 0.112, 0.08],
      [0.8, 0.118, 0.12, 0.118, 0.078],
      [0.6, 0.106, 0.108, 0.112, 0.077],
      [0.4, 0.099, 0.102, 0.104, 0.077],
      [0.25, 0.1, 0.106, 0.104, 0.077],
      [0, 0.106, 0.114, 0.11, 0.08],
    ],
    0.1,
  ),
  legs(
    'thin',
    [
      [0.94, 0.084, 0.095, 0.068, 0.068],
      [0.8, 0.08, 0.09, 0.076, 0.068],
      [0.6, 0.068, 0.074, 0.07, 0.062],
      [0.45, 0.062, 0.066, 0.068, 0.056],
      [0.25, 0.055, 0.062, 0.066, 0.052],
      [0, 0.052, 0.058, 0.056, 0.05],
    ],
    0.115,
    { tris: 1800 },
  ),
  // jeans that open over the shoe
  legs(
    'flares',
    [
      [0.94, 0.09, 0.098, 0.074, 0.07],
      [0.8, 0.09, 0.1, 0.086, 0.072],
      [0.6, 0.076, 0.082, 0.08, 0.066],
      [0.45, 0.072, 0.076, 0.076, 0.062],
      [0.25, 0.082, 0.09, 0.086, 0.07],
      [0, 0.108, 0.12, 0.108, 0.082],
    ],
    0.05,
    { tris: 1800 },
  ),
  legs(
    'slacks',
    [
      // the waist stays inside the shirt, so its hem is one clean line
      [0.94, 0.084, 0.084, 0.07, 0.07],
      [0.87, 0.093, 0.098, 0.084, 0.072],
      [0.78, 0.1, 0.108, 0.1, 0.074],
      [0.6, 0.088, 0.092, 0.094, 0.071],
      [0.4, 0.08, 0.085, 0.085, 0.07],
      [0.2, 0.077, 0.084, 0.081, 0.069],
      [0, 0.08, 0.084, 0.081, 0.069],
    ],
    0.05,
  ),
  legs(
    'dotted',
    [
      [0.94, 0.09, 0.098, 0.076, 0.072],
      [0.8, 0.094, 0.104, 0.094, 0.074],
      [0.6, 0.084, 0.09, 0.09, 0.07],
      [0.4, 0.078, 0.084, 0.083, 0.068],
      [0.2, 0.076, 0.083, 0.08, 0.067],
      [0, 0.076, 0.083, 0.08, 0.067],
    ],
    0.175,
    {
      dots: (on) => ({
        id: 'dot',
        r: 0.0155,
        at: scatter(-180, 120, 60, 0.215, 0.82, 0.062).flatMap(([a, y]) => [on(y, a, 1), on(y, a, -1)]),
      }),
    },
  ),
];
// ---- on their feet: one low shoe, one boot
const foot = (w, long, high) =>
    union(
      0.03,
      egg([0.092, high * 0.42, long * 0.36], [w, high * 0.55, long * 0.56]),
      egg([0.087, high * 0.55, -0.028], [w * 0.88, high * 0.66, 0.064]),
    ),
  low = foot(0.054, 0.165, 0.086),
  lowSole = (x, y, z) => smax(low(x, y, z) - 0.006, y - 0.021, 0.004),
  shaft = loft({
    a: [0.086, 0.03, -0.014],
    b: [0.0865, 0.16, -0.016],
    rows: [
      [0, 0.05, 0.05, 0.047, 0.045],
      [0.5, 0.051, 0.052, 0.049, 0.046],
      [0.85, 0.053, 0.054, 0.051, 0.048],
      [1, 0.056, 0.057, 0.054, 0.051],
    ],
    ends: [0.01, 0.006],
  }),
  ankleShoe = (x, y, z) => smax(smin(smin(low(x, y, z), shaft(x, y, z), 0.03), lowSole(x, y, z), 0.002), -y, 0.005),
  // the pale toe and the edge of the sole they all have
  pale = (x, y, z) => Math.min(Math.max(lowSole(x, y, z) - 0.0012, y - 0.026), Math.max(y - 0.05, 0.132 - z)),
  // Ines wears thick stockings
  stocking = mirror((x, y, z) => smax(smax(flesh(x, y, z) - 0.0045, y - 0.4, 0.004), 0.1 - y, 0.004)),
  shoe = (name, f, o) => ({
    name,
    cover: (x, y) => y < o.high && y > -1,
    f: mirror(f),
    box: [
      [-0.2, -0.012, -0.14],
      [0.2, o.top, 0.24],
    ],
    cell: 0.0052,
    tris: o.tris,
    bind: { kind: 'cloth', foot: 0.13 },
    aoR: 0.03,
    areas: [{ id: 'sole', cuts: [mirror(pale)], f: mirror(pale) }, ...(o.areas || [])],
  });
export const townShoes = [
  shoe('ankleshoe', ankleShoe, { top: 0.2, tris: 1200, high: 0.115 }),
  {
    name: 'stocking',
    f: stocking,
    // the whole calf below the knee is wool
    cover: (x, y, z, b) => b.slot === 'skin' && y < 0.37,
    box: [
      [-0.2, 0.08, -0.12],
      [0.2, 0.43, 0.12],
    ],
    cell: 0.0056,
    tris: 600,
    bind: { kind: 'cloth' },
    areas: [{ id: 'stocking', f: () => -1 }],
  },
];
// ---- hair
const bunBall = (c, r) => egg(c, r),
  hood = { ears: true, cell: 0.0046, tris: 900, flat: 0.55 };
/** drawn back from the face all round, the ears free */
const BACK = [
  [-180, 1.352],
  [-140, 1.37],
  [-112, 1.4],
  [-100, 1.462],
  [-80, 1.475],
  [-62, 1.505],
  [-45, 1.552],
  [-20, 1.578],
  [0, 1.583],
  [20, 1.578],
  [45, 1.552],
  [62, 1.505],
  [80, 1.475],
  [100, 1.462],
  [112, 1.4],
  [140, 1.37],
  [180, 1.352],
];
const FRINGE = [-46, -34, -22, -10, 2, 14, 26, 38, 48].map((a, i) => [a, i % 2 ? 1.564 : 1.536]);
const withBall = (h, ...balls) => {
  const b = union(0.004, ...balls);
  return { ...h, f: (x, y, z) => smin(h.f(x, y, z), b(x, y, z), 0.005) };
};
const big = (list) => list.map(([c, r]) => ball(c, r));
export const townHair = [
  // a cloud of curls, nine fat ones to a side
  withBall(
    cut('cloud', {
      edge: BACK,
      ...hood,
      tris: 1800,
      box: [
        [-0.24, 1.22, -0.24],
        [0.24, 1.76, 0.17],
      ],
    }),
    ...big(
      [1, -1].flatMap((s) => [
        [[s * 0.058, 1.632, 0.048], 0.052],
        [[s * 0.112, 1.592, 0.022], 0.053],
        [[s * 0.142, 1.52, -0.012], 0.055],
        [[s * 0.15, 1.44, -0.03], 0.056],
        [[s * 0.132, 1.362, -0.045], 0.054],
        [[s * 0.075, 1.33, -0.112], 0.056],
        [[s * 0.085, 1.44, -0.13], 0.062],
        [[s * 0.078, 1.56, -0.115], 0.062],
        [[s * 0.05, 1.65, -0.04], 0.056],
      ]),
    ),
  ),
  // pulled back into a low knot
  withBall(cut('lowbun', { edge: BACK, ...hood }), bunBall([0, 1.418, -0.165], [0.052, 0.046, 0.042])),
  // the same, the knot high on the back of the head, where it can be seen from the front
  withBall(
    cut('bun', {
      edge: BACK,
      ...hood,
      tris: 1000,
      box: [
        [-0.17, 1.27, -0.23],
        [0.17, 1.74, 0.17],
      ],
    }),
    bunBall([0.012, 1.625, -0.105], [0.05, 0.046, 0.046]),
  ),
  // one braid as thick as an arm, over their left shoulder
  withBall(
    cut('braid', {
      // a short fringe, cut at home
      edge: BACK.filter(([a]) => Math.abs(a) > 50)
        .concat(FRINGE)
        .sort((a, b) => a[0] - b[0]),
      ...hood,
      tris: 1400,
      box: [
        [-0.2, 1.0, -0.24],
        [0.22, 1.7, 0.2],
      ],
    }),
    ...[
      [0.075, 1.372, -0.085, 0.043],
      [0.112, 1.322, -0.035, 0.042],
      [0.125, 1.268, 0.03, 0.041],
      [0.118, 1.213, 0.085, 0.039],
      [0.108, 1.16, 0.112, 0.037],
      [0.102, 1.11, 0.122, 0.033],
      [0.1, 1.066, 0.126, 0.026],
      [0.1, 1.028, 0.127, 0.017],
    ].map(([x, y, z, r]) => egg([x, y, z], [r, r * 0.86, r * 0.84])),
  ),
  // short back and sides
  cut('crew', {
    // high over the ears, or a pressed ear comes through
    edge: BACK.map(([a, y]) => [a, Math.abs(a) > 105 ? y + 0.035 : Math.abs(a) > 75 ? 1.508 : y - 0.004]),
    ...hood,
    tris: 700,
    lift: (e, y) => 0.003 + 0.006 * smooth(1.52, 1.58, y),
  }),
];
townHair.find((h) => h.name === 'braid').bind = { kind: 'head', hair: 0.2, long: 1 };
// ---- on their heads. rows as in hats.js
const dome = (rows) =>
    loft({
      a: [0, 1.46, Z],
      b: [0, 1.76, Z],
      rows: rows.map(([y, f, b, s, n = 2, sh = 0]) => [(y - 1.46) / 0.3, f, b, s, s, n, sh]),
      ends: [null, null],
    }),
  tilt = (y, z, at, k) => y - at - k * (z - Z),
  hollow = (f, inner, edge) => (x, y, z) =>
    smax(f(x, y, z), -smax(inner(x, y, z) + 0.007, edge(x, y, z) - 0.035, 0.004), 0.003);
const hat = (name, f, o) => ({
  name,
  f,
  box: [
    [-0.18, 1.42, -0.22],
    [0.18, 1.8, 0.24],
  ],
  cell: 0.0046,
  tris: o.tris || 700,
  bind: { kind: 'head' },
  nf: egg([0, 1.55, Z], [0.125, 0.125, 0.128]),
  mixN: () => o.flat ?? 0.6,
  weight: o.weight,
  aoMin: 0.62,
  meta: {
    press: {
      y: o.press ?? 1.533,
      z: Z,
      r: [0.1155, 0.13, 0.1205],
      tilt: 0.13,
      ease: 0.016,
      ...(o.keep && { crown: false }),
    },
  },
  areas: o.areas || [],
  discs: o.discs,
});
const skullcap = dome([
    [1.46, 0.124, 0.123, 0.119],
    [1.54, 0.1255, 0.1245, 0.1205],
    [1.59, 0.119, 0.1225, 0.1155],
    [1.63, 0.1, 0.112, 0.1],
    [1.66, 0.074, 0.09, 0.076, 2, -0.006],
    [1.685, 0.035, 0.05, 0.036, 2, -0.01],
    [1.76, 0.01, 0.01, 0.01, 2, -0.012],
  ]),
  // Rosa's band: broad, over the hairline, with two ears of cloth standing up at the knot
  bandF = (x, y, z) => smax(skullcap(x, y, z) - 0.008, Math.abs(tilt(y, z, 1.585, -0.28)) - 0.026, 0.006),
  ears = mirror(
    blade(
      [
        [0.004, 1.606, 0.112, 0.008, 0.008],
        [0.035, 1.645, 0.122, 0.024, 0.008],
        [0.07, 1.672, 0.116, 0.002, 0.004],
      ],
      { from: [0, 1.56, 0] },
    ),
  ),
  kerchief = (x, y, z) =>
    smin(
      smax(bandF(x, y, z), -(skullcap(x, y, z) + 0.004), 0.002),
      Math.min(ears(x, y, z), egg([0, 1.602, 0.11], [0.02, 0.017, 0.015])(x, y, z)),
      0.004,
    ),
  // Lucho's wool: tall, a turned-up edge, tipped back
  woolEdge = (x, y, z) => tilt(y, z, 1.522, 0.2),
  wool = dome([
    [1.46, 0.126, 0.126, 0.121],
    [1.54, 0.129, 0.129, 0.124],
    [1.6, 0.121, 0.131, 0.12],
    [1.66, 0.108, 0.124, 0.108, 2, -0.006],
    [1.71, 0.08, 0.098, 0.08, 2, -0.012],
    [1.735, 0.03, 0.045, 0.032, 2, -0.024],
    [1.76, 0.01, 0.01, 0.01, 2, -0.024],
  ]),
  woolCuff = (x, y, z) => smax(wool(x, y, z) - 0.0115, Math.abs(woolEdge(x, y, z) - 0.024) - 0.024, 0.01),
  woolly = hollow(
    (x, y, z) =>
      smin(smax(smax(wool(x, y, z), y - 1.712, 0.022), 0.01 - woolEdge(x, y, z), 0.004), woolCuff(x, y, z), 0.002),
    skullcap,
    woolEdge,
  ),
  // a peak in front of a cap. flat: how it lies
  peak = (w, long, y0, fall) => (x, y, z) => {
    const u = x / w,
      v = (z - 0.066) / long;
    return smax(
      Math.abs(y - y0 - fall * (z - 0.1) + 3.2 * x * x) - 0.0055,
      Math.max((Math.pow(Math.pow(Math.abs(u), 2.4) + Math.pow(Math.abs(v), 2.4), 1 / 2.4) - 1) * 0.08, 0.05 - z),
      0.004,
    );
  },
  // Tito's: a flat pancake that sags over its short peak
  flatF = union(0.02, egg([0, 1.592, -0.014], [0.15, 0.048, 0.162]), smaxed(skullcap, 1.6)),
  flatcap = hollow(
    (x, y, z) =>
      smin(smax(flatF(x, y, z), 0.0 - tilt(y, z, 1.53, 0.13), 0.004), peak(0.088, 0.085, 1.548, -0.12)(x, y, z), 0.006),
    skullcap,
    (x, y, z) => tilt(y, z, 1.53, 0.13),
  ),
  // a driver's cap: a broad band, a wide stiff plate, a peak. Raul's is blue, Pilar's red
  plate = (x, y, z) =>
    smax(egg([0, 1.625, -0.01], [0.16, 0.1, 0.164])(x, y, z), Math.abs(y - 1.645 - 0.2 * (z - Z)) - 0.023, 0.012),
  capBand = (x, y, z) =>
    smax(
      skullcap(x, y < 1.575 ? y : 1.575, z) - 0.005,
      Math.max(-tilt(y, z, 1.53, 0.13), tilt(y, z, 1.65, 0.18)),
      0.004,
    ),
  stiff = hollow(
    (x, y, z) => smin(smin(capBand(x, y, z), plate(x, y, z), 0.004), peak(0.094, 0.105, 1.547, -0.34)(x, y, z), 0.003),
    skullcap,
    (x, y, z) => tilt(y, z, 1.53, 0.13),
  ),
  // Nico's: round and high, with a peak in the other colour
  highcap = dome([
    [1.46, 0.127, 0.126, 0.122],
    [1.54, 0.13, 0.128, 0.1245],
    [1.6, 0.128, 0.128, 0.122],
    [1.645, 0.112, 0.118, 0.11],
    [1.675, 0.085, 0.095, 0.086, 2, -0.004],
    [1.697, 0.045, 0.055, 0.046, 2, -0.008],
    [1.76, 0.01, 0.01, 0.01, 2, -0.01],
  ]),
  trucker = hollow(
    (x, y, z) =>
      smin(
        smax(smax(highcap(x, y, z), y - 1.69, 0.016), -tilt(y, z, 1.528, 0.13), 0.004),
        peak(0.1, 0.165, 1.552, -0.24)(x, y, z),
        0.003,
      ),
    skullcap,
    (x, y, z) => tilt(y, z, 1.528, 0.13),
  );
function smaxed(f, y0) {
  return (x, y, z) => smax(f(x, y, z), y - y0, 0.006);
}
export const townHats = [
  hat('kerchief', kerchief, {
    keep: 1,
    press: 9,
    discs: {
      id: 'dot',
      r: 0.0085,
      at: scatter(-180, 157.5, 22.5, 1.576, 1.6, 0.022).map(([a, y]) => {
        const q = (a * Math.PI) / 180,
          Y = y - 0.28 * Math.cos(q) * 0.12 - 0.005;
        return reach((x, b, z) => skullcap(x, b, z) - 0.008, [0, Y, Z], [Math.sin(q), 0, Math.cos(q)]);
      }),
    },
  }),
  hat('woolly', woolly, { tris: 900, areas: [{ id: 'cuff', f: (x, y, z) => woolCuff(x, y, z) - 0.0012 }] }),
  hat('trucker', trucker, {
    weight: (x, y, z) => (tilt(y, z, 1.528, 0.13) < 0.012 ? 8 : 1),
    tris: 900,
    areas: [{ id: 'brim', f: (x, y, z) => peak(0.1, 0.165, 1.552, -0.24)(x, y, z) - 0.001 }],
  }),
  hat('flatcap', flatcap, {
    tris: 800,
    areas: [
      {
        // broad diagonal bands of tweed
        id: 'stripe',
        cuts: [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map((i) => ({
          f: (x, y, z) => x * 0.8 + z * 0.6 - i * 0.034,
          on: () => true,
        })),
        f: (x, y, z) => bands(x * 0.8 + z * 0.6, 0, 0.068, 0.034),
      },
      { id: 'brim', f: (x, y, z) => peak(0.088, 0.085, 1.548, -0.12)(x, y, z) - 0.001 },
    ],
  }),
  hat('stiffcap', stiff, {
    tris: 1000,
    areas: [
      {
        id: 'band',
        cuts: [(x, y, z) => tilt(y, z, 1.548, 0.135), (x, y, z) => tilt(y, z, 1.612, 0.18)],
        f: (x, y, z) => Math.max(1.548 - y + 0.135 * (z - Z), tilt(y, z, 1.612, 0.18)),
      },
      { id: 'brim', f: (x, y, z) => peak(0.094, 0.105, 1.547, -0.34)(x, y, z) - 0.001 },
    ],
  }),
];
// ---- what they carry on them
const pack = union(
    0.02,
    box([0, 1.08, -0.175], [0.108, 0.135, 0.052], 0.03),
    box([0, 1.02, -0.232], [0.078, 0.06, 0.02], 0.015),
  ),
  strapAt = [
    ...[1.2, 1.12, 1.04, 0.98].map((y, i) => [0.078 + i * 0.009, y]),
    // from above the shoulder forward and down
  ].map(([x, y]) => [x, y, front(breton.f, x, y) + 0.004, 0.0125]),
  packStrap = mirror(
    cord(
      [
        [0.066, 1.19, -0.135, 0.0125],
        [0.074, reach(breton.f, [0.074, 1.1, -0.07], [0, 1, 0])[1] + 0.004, -0.07, 0.0125],
        [0.076, reach(breton.f, [0.076, 1.1, -0.01], [0, 1, 0])[1] + 0.004, -0.01, 0.0125],
        [0.077, reach(breton.f, [0.077, 1.1, 0.045], [0, 1, 0])[1] + 0.003, 0.045, 0.0125],
        ...strapAt,
        [0.138, 0.95, 0.055, 0.0115],
        [0.15, 0.945, -0.02, 0.0115],
        [0.115, 0.96, -0.125, 0.0115],
      ],
      0.002,
      28,
    ),
  );
export const townExtras = [
  {
    name: 'backpack',
    f: (x, y, z) => Math.min(pack(x, y, z), packStrap(x, y, z)),
    box: [
      [-0.19, 0.9, -0.29],
      [0.19, 1.32, 0.15],
    ],
    cell: 0.0056,
    tris: 900,
    bind: { kind: 'cloth', hem: 0 },
    areas: [
      { id: 'pocket', f: (x, y, z) => box([0, 1.02, -0.232], [0.078, 0.06, 0.02], 0.015)(x, y, z) - 0.001 },
      { id: 'strap', f: (x, y, z) => packStrap(x, y, z) - 0.0015 },
    ],
  },
];
