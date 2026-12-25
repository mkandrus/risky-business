// Trousers. Straight in front, curved behind, one or two drawn wedges, and all the drama at the shoe.
import { bone, bump, egg, loft, shell, smax, smin, smooth, union } from '../sdf.js';
import { flesh } from './skin.js';
import { around, clear, folds } from './make.js';
const A = { a: [0.076, 0.94, 0], b: [0.0965, 0.0, -0.006] },
  t = (y) => (0.94 - y) / 0.94;
/** rows: [y, front, back, outside, inside, square, shift] */
const leg = (rows) =>
  loft({ ...A, rows: rows.map(([y, f, b, o, i, n = 2.2, s = 0]) => [t(y), f, b, o, i, n, s]), ends: [0.03, null] });
const seat = loft({
  a: [0, 0.76, 0],
  b: [0, 1.0, 0],
  rows: [
    [0, 0.08, 0.1, 0.115, 0.115, 2.4],
    [0.25, 0.092, 0.112, 0.148, 0.148, 2.4],
    [0.5, 0.09, 0.105, 0.146, 0.146, 2.4, 0.002],
    [0.75, 0.083, 0.09, 0.128, 0.128, 2.4, 0.004],
    [1, 0.078, 0.076, 0.112, 0.112, 2.4, 0.005],
  ],
  ends: [0.03, 0.004],
});
const legsOnly = (x, y, z) => (y > 0.96 || (Math.abs(x) > 0.18 && y > 0.68) ? 1 : flesh(x, y, z));
/** one roll of stacked cloth: hangs over its own underside. c: height, h: how far out, w: how tall, tip: slope, at: degrees where it is fullest */
const roll =
  ([c, h, w, tip, at, even = 0.55]) =>
  (x, y, z) => {
    const a = Math.atan2(Math.abs(x) - 0.094, z + 0.004) - (at * Math.PI) / 180,
      s = (y - c - tip * Math.cos(a)) / w,
      k = s < 0 ? smooth(-0.42, -0.02, s) : smooth(1, 0, s);
    // the inner side has the other leg next to it: hardly any roll there
    const inner = 1 - 0.85 * smooth(0.02, 0.055, 0.094 - Math.abs(x));
    return h * k * inner * (even + (1 - even) * (0.5 + 0.5 * Math.cos(a)));
  };
const path = (list) => list.map(([y, d, w, h]) => [t(y), d, w, h]);
function make(o) {
  const L = leg(o.rows),
    raw = (x, y, z) => {
      const l = L(Math.abs(x), y, z);
      return y < 0.64 ? l : smin(seat(x, y, z), l, 0.03);
    },
    base = clear(raw, (x, y, z) => (y < 0.12 ? 1 : legsOnly(x, y, z)), 0.007),
    w = around(A, (x, y, z) => (x < 0.004 ? 0.02 : base(x, y, z)), 0.2),
    [rl, rr] = [o.rolls, o.rollsR || o.rolls].map((l) => l.map(roll)),
    [fl, fr] = [o.folds || [], o.foldsR || o.folds || []].map((l) => folds(w, l)),
    solid = bump(base, (x, y, z) => {
      let h = (x > 0 ? fl : fr)(Math.abs(x), y, z);
      for (const g of x > 0 ? rl : rr) h = Math.max(h, g(x, y, z));
      return h;
    }),
    f0 = shell(solid, 0.009, [{ f: o.hem, deep: o.deep ?? 0.03, round: 0.005 }]),
    // the dark drawn under a roll, along its fullest part
    under = (rolls, s) =>
      rolls.slice(0, 2).map(([c, , wd, tip, at], i) => {
        const S = [];
        for (let k = 0; k <= 12; k++) {
          const u = k / 12,
            d = at - 95 + 190 * u,
            y = c + tip * Math.cos(((d - at) * Math.PI) / 180) - wd * 0.12,
            p = w(t(y), d);
          S.push([s * p[0], p[1], p[2], 0.03, 0.02 * Math.sin(Math.PI * (0.04 + 0.92 * u)) * (i ? 1 : 0.8)]);
        }
        return { S, lean: [0, -1, 0] };
      }),
    inkOf = (list, s) =>
      folds(w, list).lines.map(({ S, lean }) => ({
        S: S.map(([x, ...q]) => [s * x, ...q]),
        lean: [s * lean[0], lean[1], lean[2]],
      }));
  return {
    solid,
    plain: base,
    /** the point on the cloth at a height, some degrees round the leg (0 front, 90 outside), on the left or the right (s = -1) */
    on: (y, deg, s = 1) => {
      const p = w(t(y), deg);
      return [s * p[0], p[1], p[2]];
    },
    f: (x, y, z) => smax(f0(x, y, z), y - 0.965, 0.004),
    brush: [
      ...inkOf(o.ink || [], 1),
      ...inkOf(o.inkR || o.ink || [], -1),
      ...under(o.rolls, 1),
      ...under(o.rollsR || o.rolls, -1),
    ].map((l) => ({ ...l, on: (x, y, z) => o.hem(x, y, z) < -0.024 && y < 0.94 })),
    cover: (x, y, z, b) =>
      y < 0.94 && o.hem(x, y, z) < -0.03 && solid(x, y, z) < (b.slot === 'shoes' ? -0.005 : -0.0065),
  };
}
export { make as trousers };
export { sail, plain };
const DOWN = [0, -1, 0],
  IN = [-1, 0, 0];
// ---- stack: far too much cloth, held up by the shoe
const stack = make({
  rows: [
    [0.94, 0.08, 0.095, 0.066, 0.07],
    [0.85, 0.088, 0.106, 0.08, 0.073],
    [0.74, 0.09, 0.103, 0.09, 0.073],
    [0.6, 0.096, 0.102, 0.108, 0.072],
    [0.48, 0.106, 0.112, 0.127, 0.074],
    [0.34, 0.113, 0.127, 0.138, 0.0765],
    [0.22, 0.117, 0.131, 0.139, 0.077, 2.3],
    [0.1, 0.12, 0.134, 0.139, 0.077, 2.4],
    [0.0, 0.126, 0.134, 0.139, 0.077, 2.4],
  ],
  hem: (x, y, z) => 0.022 + 0.098 * smooth(-0.03, 0.08, z) - y,
  rolls: [
    [0.33, 0.016, 0.1, 0.03, 70, 0.25],
    [0.23, 0.029, 0.09, -0.024, -25, 0.4],
    [0.14, 0.036, 0.085, 0.022, 45, 0.55],
    [0.06, 0.036, 0.075, -0.01, 0, 0.7],
  ],
  rollsR: [
    [0.3, 0.018, 0.1, -0.024, 10, 0.25],
    [0.2, 0.031, 0.09, 0.026, 80, 0.4],
    [0.115, 0.036, 0.085, -0.018, -10, 0.55],
    [0.05, 0.036, 0.075, 0.012, 40, 0.7],
  ],
  folds: [
    {
      p: path([
        [0.76, 30, 0.02, 0],
        [0.6, 24, 0.045, 0.012],
        [0.45, 14, 0.045, 0.011],
        [0.34, 6, 0.02, 0],
      ]),
      lean: IN,
    },
  ],
  ink: [
    {
      p: path([
        [0.8, -30, 0.02, 0],
        [0.755, 5, 0.045, 0.014],
        [0.7, 42, 0.03, 0],
      ]),
      lean: DOWN,
    },
    {
      p: path([
        [0.64, 16, 0.02, 0],
        [0.52, 10, 0.055, 0.015],
        [0.37, -4, 0.02, 0],
      ]),
      lean: IN,
    },
    {
      p: path([
        [0.53, 120, 0.02, 0],
        [0.485, 160, 0.045, 0.015],
        [0.5, 205, 0.02, 0],
      ]),
      lean: DOWN,
    },
    {
      p: path([
        [0.74, 215, 0.02, 0],
        [0.7, 180, 0.04, 0.013],
        [0.72, 135, 0.02, 0],
      ]),
      lean: DOWN,
    },
  ],
  inkR: [
    {
      p: path([
        [0.79, -30, 0.02, 0],
        [0.735, 0, 0.045, 0.014],
        [0.66, 30, 0.03, 0],
      ]),
      lean: DOWN,
    },
    {
      p: path([
        [0.49, 60, 0.02, 0],
        [0.45, 20, 0.05, 0.015],
        [0.47, -30, 0.02, 0],
      ]),
      lean: DOWN,
    },
    {
      p: path([
        [0.55, 130, 0.02, 0],
        [0.5, 170, 0.045, 0.015],
        [0.52, 210, 0.02, 0],
      ]),
      lean: DOWN,
    },
  ],
});
// a cargo pocket on the outside of each thigh, and the seams: what makes it a garment
const along = (y, z) => z + 0.012 + (y - 0.57) * 0.05,
  slab = (y0, y1, w) => (x, y, z) => Math.max(Math.abs(along(y, z)) - w, y0 - y, y - y1, 0.12 - Math.abs(x)),
  bag = slab(0.505, 0.63, 0.055),
  flap = slab(0.598, 0.642, 0.0585),
  form = (x, y, z) => 0.009 * smooth(0.004, -0.006, bag(x, y, z)) + 0.0045 * smooth(0.0015, -0.0015, lid(x, y, z)),
  cargo = (x, y, z) => stack.f(x, y, z) - (y > 0.48 && y < 0.67 ? form(x, y, z) : 0),
  onSide = (y, z, s) => {
    let x = 0.3;
    for (let i = 0; i < 60; i++) {
      const d = cargo(s * x, y, z);
      if (d < 1e-4) break;
      x -= d * 0.7;
    }
    return [s * x, y, z];
  },
  /** a drawn line on the outside of both legs. pts: [y, z] */
  seam = (pts, w = 0.0028) => {
    const [[y0, z0], [y1, z1]] = pts;
    return [1, -1].map((s) => ({
      S: Array.from({ length: 9 }, (_, k) => onSide(y0 + ((y1 - y0) * k) / 8, z0 + ((z1 - z0) * k) / 8, s)),
      up: Math.abs(y1 - y0) > Math.abs(z1 - z0) ? [0, 0, 1] : [0, 1, 0],
      w,
      id: 'seam',
    }));
  };
/** a drawn line on both legs through [y, degrees] points */
const trace = (g, pts, w = 0.0026, id = 'seam', up = [0, 0, 1]) =>
  [1, -1].map((s) => {
    const S = [];
    pts.forEach(([y, d], i) => {
      const [y1, d1] = pts[i + 1] || [];
      for (let k = 0; k < (y1 === undefined ? 1 : 5); k++)
        S.push(g.on(y + ((y1 - y || 0) * k) / 5, d + ((d1 - d || 0) * k) / 5, s));
    });
    return { S, up, w, id };
  });
const UP = [0, 1, 0],
  /** strokes everybody's trousers share: a pull at the crotch, the back of the knee */
  crotch = (y) => ({
    p: path([
      [y + 0.045, -30, 0.02, 0],
      [y, 5, 0.04, 0.013],
      [y - 0.06, 40, 0.03, 0],
    ]),
    lean: DOWN,
  }),
  hollow = (y) => ({
    p: path([
      [y + 0.035, 125, 0.02, 0],
      [y, 165, 0.042, 0.014],
      [y + 0.02, 205, 0.02, 0],
    ]),
    lean: DOWN,
  });
// ---- wide jeans: one clean column of denim from the hip, breaking twice on the shoe
const wide = make({
  rows: [
    [0.94, 0.079, 0.094, 0.066, 0.07],
    [0.85, 0.087, 0.105, 0.081, 0.073],
    [0.74, 0.091, 0.103, 0.093, 0.073],
    [0.6, 0.097, 0.103, 0.107, 0.073],
    [0.46, 0.103, 0.109, 0.117, 0.0745],
    [0.3, 0.108, 0.118, 0.124, 0.0765],
    [0.15, 0.114, 0.124, 0.129, 0.077, 2.3],
    [0.0, 0.12, 0.127, 0.132, 0.077, 2.4],
  ],
  hem: (x, y, z) => 0.026 + 0.082 * smooth(-0.03, 0.08, z) - y,
  rolls: [
    [0.19, 0.028, 0.1, -0.026, -20, 0.35],
    [0.088, 0.038, 0.088, 0.02, 40, 0.6],
    [0.29, 0.014, 0.1, 0.024, 60, 0.25],
  ],
  rollsR: [
    [0.17, 0.029, 0.1, 0.026, 60, 0.35],
    [0.075, 0.038, 0.082, -0.016, -10, 0.6],
    [0.27, 0.014, 0.1, -0.024, 0, 0.25],
  ],
  folds: [
    {
      p: path([
        [0.78, 28, 0.02, 0],
        [0.62, 22, 0.045, 0.011],
        [0.44, 12, 0.045, 0.01],
        [0.3, 4, 0.02, 0],
      ]),
      lean: IN,
    },
  ],
  ink: [
    crotch(0.755),
    {
      p: path([
        [0.62, 14, 0.02, 0],
        [0.48, 8, 0.05, 0.014],
        [0.32, -4, 0.02, 0],
      ]),
      lean: IN,
    },
    hollow(0.48),
  ],
  inkR: [
    crotch(0.735),
    {
      p: path([
        [0.5, 60, 0.02, 0],
        [0.465, 22, 0.045, 0.013],
        [0.485, -25, 0.02, 0],
      ]),
      lean: DOWN,
    },
    hollow(0.5),
  ],
});
// ---- straight jeans cut off above the ankle, with one big turn-up: sock and shoe stay in sight
const UPS = 0.292,
  straight = make({
    rows: [
      [0.94, 0.078, 0.093, 0.066, 0.07],
      [0.85, 0.086, 0.103, 0.077, 0.073],
      [0.74, 0.087, 0.098, 0.083, 0.073],
      [0.6, 0.083, 0.09, 0.083, 0.07],
      [0.46, 0.078, 0.087, 0.079, 0.067],
      [UPS + 0.012, 0.079, 0.09, 0.078, 0.066],
      [UPS - 0.004, 0.088, 0.099, 0.087, 0.0735],
      [0.17, 0.09, 0.101, 0.089, 0.0745],
      [0.0, 0.09, 0.101, 0.089, 0.0745],
    ],
    hem: (x, y, z) => 0.176 + 0.012 * smooth(-0.04, 0.08, z) - y,
    rolls: [[0.345, 0.008, 0.06, -0.014, -10, 0.3]],
    rollsR: [[0.355, 0.009, 0.06, 0.014, 50, 0.3]],
    folds: [
      {
        p: path([
          [0.76, 30, 0.02, 0],
          [0.62, 24, 0.04, 0.009],
          [0.5, 14, 0.02, 0],
        ]),
        lean: IN,
      },
    ],
    ink: [
      crotch(0.755),
      {
        p: path([
          [0.5, -30, 0.02, 0],
          [0.462, 12, 0.036, 0.012],
          [0.48, 58, 0.02, 0],
        ]),
        lean: DOWN,
      },
      hollow(0.47),
    ],
    inkR: [
      crotch(0.735),
      {
        p: path([
          [0.49, 55, 0.02, 0],
          [0.455, 15, 0.036, 0.012],
          [0.475, -25, 0.02, 0],
        ]),
        lean: DOWN,
      },
      hollow(0.5),
    ],
  });
// a pocket sewn on each side of the seat, a little lower on the outside
const seatPocket = (x, y, z) => {
    const u = Math.abs(x) - 0.083,
      v = y - 0.79 + u * 0.12;
    return Math.max(Math.abs(u) - 0.045, v - 0.05, -0.045 - v - 0.3 * (0.045 - Math.abs(u)), z + 0.03);
  },
  /** a stripe of cloth down the outside of each leg, w wide */
  braid = (g, w) => {
    const Y = Array.from({ length: 19 }, (_, i) => 0.08 + i * 0.045),
      Z = Y.map((y) => g.on(y, 92, 1)[2]),
      mid = (y) => {
        const k = Math.max(0, Math.min(17.999, (y - 0.08) / 0.045)),
          i = k | 0;
        return Z[i] + (Z[i + 1] - Z[i]) * (k - i);
      },
      out = (x, y, z) => Math.abs(x) > 0.12 && y < 0.92;
    return {
      id: 'stripe',
      cuts: [1, -1].map((k) => ({ f: (x, y, z) => z - mid(y) + (k * w) / 2, on: out })),
      f: (x, y, z) => (out(x, y, z) ? Math.abs(z - mid(y)) - w / 2 : 1),
    };
  },
  // sweat: soft trousers, no pockets behind. crease: a line pressed down the front. stripe: how wide, down the outside
  jeans = (name, g, o) => ({
    name,
    f: (x, y, z) => {
      const d = g.f(x, y, z);
      return !o.sweat && z < -0.03 && y > 0.7 && y < 0.87 ? d - 0.0035 * smooth(0.002, -0.002, seatPocket(x, y, z)) : d;
    },
    brush: g.brush,
    cover: g.cover,
    box: [
      [-0.27, 0, -0.2],
      [0.27, 0.99, 0.2],
    ],
    cell: 0.0046,
    tris: 3800,
    nf: g.plain,
    mixN: (x, y, z) => (g.solid(x, y, z) < -0.004 || y < o.low ? 0 : 0.75),
    bind: { kind: 'cloth', cuff: o.cuff },
    areas: [
      ...(o.areas || []),
      ...(o.sweat ? [] : [{ id: 'pocket', f: seatPocket }]),
      { id: 'seam', f: () => 1 },
      ...(o.stripe ? [braid(g, o.stripe)] : []),
    ],
    strips: [
      ...trace(g, [
        [0.89, 92],
        [0.6, 92],
        [o.end, 92],
      ]),
      ...(o.crease ? trace(g, o.crease, 0.0034, 'seam', [1, 0, 0]) : []),
      // the mouth of the front pocket
      ...trace(
        g,
        [
          [0.892, 22],
          [0.868, 34],
          [0.835, 52],
          [0.818, 76],
          [0.815, 92],
        ],
        0.003,
        'seam',
        UP,
      ),
    ],
  });
// ---- parachute trousers: a balloon from the hip to the shin that hangs over a cuff drawn in tight round the ankle
const chute = make({
  rows: [
    [0.94, 0.081, 0.096, 0.067, 0.07],
    [0.85, 0.094, 0.111, 0.09, 0.073],
    [0.74, 0.107, 0.117, 0.113, 0.074],
    [0.6, 0.121, 0.124, 0.138, 0.0755],
    [0.46, 0.134, 0.134, 0.157, 0.077],
    [0.33, 0.142, 0.142, 0.165, 0.078],
    [0.25, 0.139, 0.139, 0.157, 0.0775],
    [0.2, 0.122, 0.124, 0.131, 0.075],
    [0.168, 0.09, 0.094, 0.088, 0.064],
    [0.15, 0.063, 0.066, 0.053, 0.051],
    [0.13, 0.0565, 0.06, 0.0465, 0.046],
    [0.0, 0.0565, 0.06, 0.0465, 0.046],
  ],
  hem: (x, y, z) => 0.114 + 0.01 * smooth(-0.03, 0.08, z) - y,
  rolls: [
    [0.35, 0.014, 0.12, 0.026, 60, 0.3],
    [0.225, 0.016, 0.08, -0.014, -10, 0.6],
  ],
  rollsR: [
    [0.37, 0.015, 0.12, -0.024, 0, 0.3],
    [0.23, 0.016, 0.08, 0.014, 60, 0.6],
  ],
  folds: [
    {
      p: path([
        [0.8, 40, 0.02, 0],
        [0.68, 32, 0.045, 0.012],
        [0.55, 24, 0.02, 0],
      ]),
      lean: IN,
    },
  ],
  ink: [
    crotch(0.765),
    {
      p: path([
        [0.42, 10, 0.02, 0],
        [0.33, 4, 0.05, 0.014],
        [0.24, -8, 0.02, 0],
      ]),
      lean: IN,
    },
    hollow(0.5),
  ],
});
const pull = (y, deg, len) =>
    [1, -1].map((s) => {
      const p = chute.on(y, deg, s),
        l = Math.hypot(Math.abs(p[0]) - 0.09, p[2]) || 1,
        o = [(s * (Math.abs(p[0]) - 0.09)) / l, 0, p[2] / l],
        a = p.map((v, i) => v + o[i] * 0.004);
      return union(
        0,
        egg([a[0] + o[0] * 0.004, a[1], a[2] + o[2] * 0.004], [0.009, 0.0115, 0.009]),
        bone([a[0], a[1] - 0.008, a[2]], [a[0] + o[0] * 0.01, a[1] - len, a[2] + o[2] * 0.01], 0.0032),
      );
    }),
  toggles = union(0, ...pull(0.142, 62, 0.05)),
  chuteF = (x, y, z) => Math.min(chute.f(x, y, z), y < 0.18 ? toggles(x, y, z) : 1);
// ---- cargos: a straight roomy leg, and on each thigh a pocket that is really a bag: a box with folded sides and a heavy flap
const haul = make({
    rows: [
      [0.94, 0.08, 0.095, 0.066, 0.07],
      [0.85, 0.087, 0.105, 0.079, 0.073],
      [0.74, 0.09, 0.102, 0.088, 0.073],
      [0.6, 0.094, 0.1, 0.096, 0.072],
      [0.48, 0.097, 0.102, 0.099, 0.072],
      [0.36, 0.097, 0.107, 0.1, 0.073],
      [0.24, 0.099, 0.112, 0.104, 0.075],
      [0.12, 0.106, 0.118, 0.109, 0.0765, 2.3],
      [0.0, 0.112, 0.12, 0.111, 0.077, 2.4],
    ],
    hem: (x, y, z) => 0.034 + 0.076 * smooth(-0.03, 0.08, z) - y,
    rolls: [
      [0.2, 0.024, 0.09, -0.024, -20, 0.4],
      [0.105, 0.03, 0.08, 0.018, 45, 0.55],
      [0.32, 0.013, 0.09, 0.02, 60, 0.25],
    ],
    rollsR: [
      [0.18, 0.025, 0.09, 0.024, 70, 0.4],
      [0.09, 0.03, 0.078, -0.016, -10, 0.55],
      [0.3, 0.014, 0.09, -0.02, 10, 0.25],
    ],
    folds: [
      {
        p: path([
          [0.78, 26, 0.02, 0],
          [0.64, 20, 0.042, 0.011],
          [0.5, 12, 0.042, 0.01],
          [0.38, 4, 0.02, 0],
        ]),
        lean: IN,
      },
    ],
    ink: [
      crotch(0.755),
      // the cloth pulls round the weight of the pocket
      {
        p: path([
          [0.665, 52, 0.02, 0],
          [0.7, 34, 0.036, 0.012],
          [0.715, 8, 0.02, 0],
        ]),
        lean: DOWN,
      },
      {
        p: path([
          [0.47, 128, 0.02, 0],
          [0.435, 150, 0.04, 0.013],
          [0.44, 188, 0.02, 0],
        ]),
        lean: DOWN,
      },
      {
        p: path([
          [0.48, 58, 0.02, 0],
          [0.442, 34, 0.045, 0.015],
          [0.45, -14, 0.02, 0],
        ]),
        lean: DOWN,
      },
      hollow(0.48),
    ],
    inkR: [
      crotch(0.735),
      {
        p: path([
          [0.46, 44, 0.02, 0],
          [0.425, 10, 0.045, 0.014],
          [0.445, -32, 0.02, 0],
        ]),
        lean: DOWN,
      },
      hollow(0.5),
    ],
  }),
  // the pocket leans with the leg. its own axes: out, up, forward
  PC = [0.188, 0.548, -0.008],
  PA = [
    [0.985, 0.13, 0.1],
    [-0.13, 0.991, 0.02],
    [-0.1, -0.03, 0.994],
  ],
  inP = (x, y, z) => {
    const q = [Math.abs(x) - PC[0], y - PC[1], z - PC[2]];
    return PA.map((a) => a[0] * q[0] + a[1] * q[1] + a[2] * q[2]);
  },
  /** a flat bag: hw wide, from y0 to y1, corners rounded by r below and by q above, h thick, edges softened by e */
  slabP = (u, v, w, hw, y0, y1, r, q, h, e) => {
    const m = (y0 + y1) / 2,
      k = v < m ? r : q,
      a = Math.abs(w) - hw + k,
      b = Math.abs(v - m) - (y1 - y0) / 2 + k,
      flat = Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - k,
      c = flat + e,
      d = Math.abs(u) - h + e;
    return Math.min(Math.max(c, d), 0) + Math.hypot(Math.max(c, 0), Math.max(d, 0)) - e;
  },
  sack = (x, y, z) => {
    const [u, v, w] = inP(x, y, z);
    // fuller at the bottom, where the things in it lie
    return slabP(u, v, w, 0.064, -0.08, 0.075, 0.034, 0.012, 0.0185 + 0.009 * smooth(0.05, -0.04, v), 0.013);
  },
  lidP = (x, y, z) => {
    const [u, v, w] = inP(x, y, z);
    return slabP(u, v, w, 0.0675, 0.036, 0.083, 0.02, 0.01, 0.0245, 0.008);
  },
  haulF = (x, y, z) => {
    const d = haul.f(x, y, z);
    return y < 0.43 || y > 0.67 || Math.abs(x) < 0.12 ? d : smin(smin(d, sack(x, y, z), 0.014), lidP(x, y, z), 0.0035);
  },
  snap = (x, y, z) => {
    const [u, v, w] = inP(x, y, z);
    return Math.max(Math.hypot(v - 0.052, w) - 0.0075, 0.012 - u);
  };
// ---- barrel jeans: the leg bows out to the knee and comes back in over the shoe
const barrel = make({
  rows: [
    [0.94, 0.08, 0.095, 0.066, 0.07],
    [0.85, 0.09, 0.107, 0.085, 0.073],
    [0.74, 0.099, 0.109, 0.107, 0.074],
    [0.6, 0.108, 0.111, 0.133, 0.0755],
    [0.46, 0.115, 0.117, 0.147, 0.0765],
    [0.34, 0.114, 0.119, 0.141, 0.0765],
    [0.22, 0.106, 0.113, 0.118, 0.076],
    [0.12, 0.1, 0.108, 0.098, 0.0745],
    [0.0, 0.1, 0.108, 0.094, 0.0745],
  ],
  hem: (x, y, z) => 0.052 + 0.056 * smooth(-0.03, 0.08, z) - y,
  rolls: [
    [0.155, 0.017, 0.08, -0.018, -20, 0.35],
    [0.27, 0.012, 0.09, 0.022, 70, 0.25],
  ],
  rollsR: [
    [0.145, 0.018, 0.08, 0.018, 50, 0.35],
    [0.25, 0.012, 0.09, -0.02, 0, 0.25],
  ],
  folds: [
    {
      p: path([
        [0.8, 40, 0.02, 0],
        [0.66, 36, 0.045, 0.012],
        [0.5, 26, 0.045, 0.01],
        [0.36, 14, 0.02, 0],
      ]),
      lean: IN,
    },
  ],
  ink: [
    crotch(0.745),
    {
      p: path([
        [0.4, 56, 0.02, 0],
        [0.355, 18, 0.045, 0.014],
        [0.38, -28, 0.02, 0],
      ]),
      lean: DOWN,
    },
    hollow(0.47),
  ],
  inkR: [
    crotch(0.73),
    {
      p: path([
        [0.6, 20, 0.02, 0],
        [0.47, 14, 0.05, 0.014],
        [0.34, 0, 0.02, 0],
      ]),
      lean: IN,
    },
    hollow(0.5),
  ],
});
// ---- slim jeans: close to the leg, bunched where they land on a boot
const slim = make({
  rows: [
    [0.94, 0.076, 0.092, 0.066, 0.07],
    [0.85, 0.082, 0.101, 0.075, 0.073],
    [0.74, 0.081, 0.093, 0.075, 0.072],
    [0.6, 0.0725, 0.079, 0.067, 0.063],
    [0.46, 0.066, 0.072, 0.061, 0.058],
    [0.3, 0.064, 0.076, 0.061, 0.057],
    [0.0, 0.066, 0.076, 0.063, 0.059],
  ],
  hem: (x, y, z) => 0.142 + 0.02 * smooth(-0.03, 0.06, z) - y,
  rolls: [
    [0.255, 0.012, 0.06, 0.014, 30, 0.45],
    [0.195, 0.016, 0.055, -0.01, -10, 0.6],
    [0.32, 0.007, 0.06, -0.014, 60, 0.35],
  ],
  rollsR: [
    [0.27, 0.012, 0.06, -0.014, 0, 0.45],
    [0.2, 0.016, 0.055, 0.01, 60, 0.6],
    [0.335, 0.007, 0.06, 0.014, 20, 0.35],
  ],
  folds: [],
  ink: [
    crotch(0.76),
    {
      p: path([
        [0.52, -30, 0.02, 0],
        [0.487, 10, 0.03, 0.01],
        [0.5, 50, 0.02, 0],
      ]),
      lean: DOWN,
    },
    hollow(0.47),
  ],
  inkR: [
    crotch(0.745),
    {
      p: path([
        [0.45, 45, 0.02, 0],
        [0.42, 5, 0.03, 0.01],
        [0.435, -35, 0.02, 0],
      ]),
      lean: DOWN,
    },
    hollow(0.49),
  ],
});
// ---- plain soft trousers with an elastic waist: straight, a little long
const plain = make({
  rows: [
    [0.94, 0.077, 0.094, 0.066, 0.07],
    [0.85, 0.085, 0.104, 0.079, 0.073],
    [0.74, 0.087, 0.099, 0.084, 0.073],
    [0.6, 0.083, 0.09, 0.083, 0.07],
    [0.46, 0.079, 0.086, 0.08, 0.068],
    [0.3, 0.079, 0.089, 0.08, 0.068],
    [0.15, 0.08, 0.092, 0.081, 0.069],
    [0.0, 0.08, 0.092, 0.081, 0.069],
  ],
  hem: (x, y, z) => 0.078 + 0.034 * smooth(-0.03, 0.08, z) - y,
  rolls: [
    [0.175, 0.016, 0.075, -0.014, -15, 0.45],
    [0.26, 0.009, 0.07, 0.016, 60, 0.3],
  ],
  rollsR: [
    [0.165, 0.016, 0.075, 0.014, 50, 0.45],
    [0.245, 0.009, 0.07, -0.016, 0, 0.3],
  ],
  folds: [],
  ink: [
    crotch(0.755),
    {
      p: path([
        [0.52, -30, 0.02, 0],
        [0.48, 12, 0.036, 0.012],
        [0.5, 55, 0.02, 0],
      ]),
      lean: DOWN,
    },
    hollow(0.47),
  ],
  inkR: [
    crotch(0.74),
    {
      p: path([
        [0.44, 50, 0.02, 0],
        [0.405, 10, 0.036, 0.012],
        [0.425, -30, 0.02, 0],
      ]),
      lean: DOWN,
    },
    hollow(0.49),
  ],
});
// ---- cropped skate trousers: a bell of stiff cloth that stops at the shin
const crop = make({
  rows: [
    [0.94, 0.081, 0.096, 0.067, 0.07],
    [0.85, 0.091, 0.108, 0.086, 0.073],
    [0.74, 0.1, 0.111, 0.104, 0.074],
    [0.6, 0.112, 0.117, 0.124, 0.0755],
    [0.46, 0.123, 0.127, 0.141, 0.077],
    [0.32, 0.133, 0.137, 0.156, 0.078, 2.3],
    [0.2, 0.139, 0.143, 0.165, 0.078, 2.3],
    [0.0, 0.142, 0.146, 0.168, 0.078, 2.3],
  ],
  hem: (x, y, z) => 0.262 + 0.01 * Math.sin(Math.atan2(Math.abs(x) - 0.095, z) * 2 + 0.6) - y,
  rolls: [],
  folds: [
    {
      p: path([
        [0.72, 34, 0.02, 0],
        [0.56, 30, 0.045, 0.012],
        [0.4, 24, 0.055, 0.016],
        [0.22, 20, 0.055, 0.017],
      ]),
      lean: IN,
    },
    {
      p: path([
        [0.6, 150, 0.02, 0],
        [0.44, 145, 0.05, 0.013],
        [0.22, 140, 0.055, 0.016],
      ]),
      lean: IN,
    },
  ],
  ink: [
    crotch(0.75),
    {
      p: path([
        [0.55, 28, 0.02, 0.002],
        [0.42, 23, 0.05, 0.013],
        [0.27, 20, 0.055, 0.017],
      ]),
      lean: IN,
    },
    {
      p: path([
        [0.5, 148, 0.02, 0.002],
        [0.38, 144, 0.05, 0.013],
        [0.27, 141, 0.055, 0.017],
      ]),
      lean: IN,
    },
  ],
});
// ---- pleated trousers: full at the hip, a sharp crease, falling straight to the shoe
const pleated = make({
  rows: [
    [0.94, 0.08, 0.097, 0.067, 0.07],
    [0.86, 0.094, 0.108, 0.082, 0.073],
    [0.76, 0.105, 0.109, 0.099, 0.074],
    [0.6, 0.102, 0.105, 0.102, 0.074],
    [0.46, 0.098, 0.102, 0.1, 0.0735],
    [0.3, 0.096, 0.1, 0.099, 0.073],
    [0.15, 0.097, 0.101, 0.1, 0.073],
    [0, 0.097, 0.101, 0.1, 0.073],
  ],
  hem: (x, y, z) => 0.05 + 0.045 * smooth(-0.03, 0.08, z) - y,
  rolls: [[0.135, 0.013, 0.07, -0.014, -10, 0.35]],
  rollsR: [[0.125, 0.013, 0.07, 0.014, 40, 0.35]],
  folds: [
    {
      p: path([
        [0.9, 34, 0.012, 0.004],
        [0.8, 30, 0.03, 0.01],
        [0.66, 22, 0.03, 0.004],
      ]),
      lean: IN,
    },
    {
      p: path([
        [0.9, 58, 0.012, 0.004],
        [0.81, 54, 0.03, 0.009],
        [0.7, 46, 0.03, 0.003],
      ]),
      lean: IN,
    },
  ],
  ink: [
    crotch(0.75),
    {
      p: path([
        [0.53, -30, 0.02, 0],
        [0.495, 10, 0.036, 0.012],
        [0.515, 50, 0.02, 0],
      ]),
      lean: DOWN,
    },
    hollow(0.47),
  ],
  inkR: [
    crotch(0.735),
    {
      p: path([
        [0.475, 50, 0.02, 0],
        [0.44, 10, 0.036, 0.012],
        [0.46, -35, 0.02, 0],
      ]),
      lean: DOWN,
    },
    hollow(0.49),
  ],
});
// ---- tapered trousers: a deep seat, wide thighs, narrow at the ankle where a cord pulls them in
const sail = make({
  rows: [
    [0.94, 0.08, 0.097, 0.067, 0.07],
    [0.86, 0.094, 0.109, 0.085, 0.073],
    [0.76, 0.105, 0.113, 0.103, 0.0745],
    [0.6, 0.113, 0.12, 0.12, 0.0755],
    [0.46, 0.12, 0.126, 0.132, 0.0765],
    [0.3, 0.128, 0.134, 0.145, 0.0775],
    [0.15, 0.137, 0.142, 0.156, 0.078],
    [0, 0.145, 0.148, 0.164, 0.078],
  ],
  hem: (x, y, z) => 0.03 + 0.05 * smooth(-0.03, 0.1, z) - y,
  rolls: [[0.11, 0.012, 0.08, -0.014, -10, 0.3]],
  rollsR: [[0.1, 0.012, 0.08, 0.014, 40, 0.3]],
  folds: [
    {
      p: path([
        [0.84, 34, 0.015, 0.003],
        [0.6, 28, 0.045, 0.013],
        [0.34, 24, 0.055, 0.015],
        [0.1, 22, 0.055, 0.015],
      ]),
      lean: IN,
    },
    {
      p: path([
        [0.7, 150, 0.015, 0.003],
        [0.45, 156, 0.05, 0.013],
        [0.1, 160, 0.055, 0.016],
      ]),
      lean: IN,
    },
  ],
  ink: [
    crotch(0.75),
    {
      p: path([
        [0.6, 26, 0.02, 0.002],
        [0.34, 22, 0.045, 0.012],
        [0.09, 20, 0.055, 0.017],
      ]),
      lean: IN,
    },
    hollow(0.47),
  ],
});
const taper = make({
  rows: [
    [0.94, 0.081, 0.097, 0.067, 0.07],
    [0.86, 0.094, 0.11, 0.085, 0.073],
    [0.74, 0.107, 0.114, 0.11, 0.0745],
    [0.62, 0.106, 0.11, 0.113, 0.0745],
    [0.48, 0.096, 0.102, 0.1, 0.073],
    [0.34, 0.083, 0.09, 0.085, 0.068],
    [0.22, 0.071, 0.077, 0.07, 0.061],
    [0.185, 0.062, 0.067, 0.057, 0.053],
    [0, 0.061, 0.066, 0.056, 0.052],
  ],
  hem: (x, y, z) => 0.15 + 0.012 * smooth(-0.03, 0.08, z) - y,
  rolls: [
    [0.215, 0.012, 0.06, 0.014, 30, 0.45],
    [0.29, 0.011, 0.07, -0.018, 0, 0.3],
  ],
  rollsR: [
    [0.225, 0.012, 0.06, -0.014, 10, 0.45],
    [0.305, 0.011, 0.07, 0.018, 50, 0.3],
  ],
  folds: [
    {
      p: path([
        [0.82, 38, 0.02, 0],
        [0.7, 34, 0.045, 0.013],
        [0.55, 24, 0.045, 0.01],
        [0.42, 14, 0.02, 0],
      ]),
      lean: IN,
    },
  ],
  ink: [
    crotch(0.74),
    {
      p: path([
        [0.435, -50, 0.02, 0],
        [0.4, -10, 0.036, 0.012],
        [0.42, 35, 0.02, 0],
      ]),
      lean: DOWN,
    },
    hollow(0.47),
  ],
  inkR: [
    crotch(0.725),
    {
      p: path([
        [0.495, 50, 0.02, 0],
        [0.46, 10, 0.036, 0.012],
        [0.48, -35, 0.02, 0],
      ]),
      lean: DOWN,
    },
    hollow(0.5),
  ],
});
// ---- track trousers: straight and easy, elastic at the ankle, a broad stripe down the outside
const track = make({
  rows: [
    [0.94, 0.079, 0.096, 0.067, 0.07],
    [0.86, 0.088, 0.106, 0.082, 0.073],
    [0.74, 0.093, 0.103, 0.092, 0.074],
    [0.6, 0.089, 0.097, 0.09, 0.0725],
    [0.46, 0.085, 0.093, 0.085, 0.07],
    [0.3, 0.085, 0.094, 0.085, 0.07],
    [0.17, 0.083, 0.093, 0.083, 0.069],
    [0.135, 0.066, 0.072, 0.06, 0.055],
    [0.115, 0.06, 0.065, 0.053, 0.05],
    [0, 0.06, 0.065, 0.053, 0.05],
  ],
  hem: (x, y, z) => 0.09 + 0.022 * smooth(-0.03, 0.08, z) - y,
  rolls: [
    [0.165, 0.016, 0.075, -0.012, -10, 0.55],
    [0.255, 0.01, 0.07, 0.016, 60, 0.3],
  ],
  rollsR: [
    [0.17, 0.016, 0.075, 0.012, 40, 0.55],
    [0.27, 0.01, 0.07, -0.016, 0, 0.3],
  ],
  folds: [],
  ink: [
    crotch(0.75),
    {
      p: path([
        [0.515, -50, 0.02, 0],
        [0.48, -10, 0.036, 0.012],
        [0.5, 35, 0.02, 0],
      ]),
      lean: DOWN,
    },
    hollow(0.47),
  ],
  inkR: [
    crotch(0.735),
    {
      p: path([
        [0.455, 50, 0.02, 0],
        [0.42, 10, 0.036, 0.012],
        [0.44, -35, 0.02, 0],
      ]),
      lean: DOWN,
    },
    hollow(0.49),
  ],
});
// ---- flares: high and close to the knee, then opening like a bell over the shoe
const flare = make({
  rows: [
    [0.94, 0.077, 0.093, 0.066, 0.07],
    [0.86, 0.081, 0.1, 0.074, 0.073],
    [0.74, 0.082, 0.093, 0.079, 0.0725],
    [0.6, 0.076, 0.084, 0.073, 0.068],
    [0.47, 0.074, 0.082, 0.071, 0.066],
    [0.34, 0.085, 0.095, 0.083, 0.071],
    [0.2, 0.105, 0.115, 0.106, 0.077],
    [0.08, 0.122, 0.131, 0.125, 0.08],
    [0, 0.13, 0.138, 0.132, 0.08],
  ],
  hem: (x, y, z) => 0.022 + 0.06 * smooth(-0.02, 0.1, z) - y,
  rolls: [],
  folds: [
    {
      p: path([
        [0.36, 38, 0.02, 0],
        [0.22, 34, 0.045, 0.013],
        [0.06, 30, 0.055, 0.018],
      ]),
      lean: IN,
    },
    {
      p: path([
        [0.36, 140, 0.02, 0],
        [0.22, 142, 0.045, 0.013],
        [0.06, 144, 0.055, 0.018],
      ]),
      lean: IN,
    },
  ],
  ink: [
    crotch(0.76),
    {
      p: path([
        [0.33, 37, 0.02, 0.002],
        [0.215, 33, 0.05, 0.013],
        [0.1, 30, 0.05, 0.0156],
      ]),
      lean: IN,
    },
    hollow(0.47),
  ],
  inkR: [
    crotch(0.745),
    {
      p: path([
        [0.35, 37, 0.02, 0.002],
        [0.225, 33, 0.05, 0.013],
        [0.1, 30, 0.05, 0.0156],
      ]),
      lean: IN,
    },
    hollow(0.48),
  ],
});
// ---- balloon trousers sewn from four cloths: one leg red, the other blue, charcoal down the outside and behind, black pocket tops with a cord
const quilt = make({
    rows: [
      [0.94, 0.081, 0.096, 0.067, 0.07],
      [0.85, 0.095, 0.111, 0.092, 0.073],
      [0.74, 0.108, 0.116, 0.115, 0.074],
      [0.6, 0.119, 0.121, 0.135, 0.0755],
      [0.46, 0.127, 0.128, 0.147, 0.0765],
      [0.33, 0.129, 0.131, 0.147, 0.077],
      [0.25, 0.123, 0.126, 0.137, 0.0765],
      [0.205, 0.108, 0.111, 0.115, 0.073],
      [0.18, 0.09, 0.094, 0.088, 0.066],
      [0.165, 0.077, 0.082, 0.07, 0.06],
      [0.0, 0.074, 0.079, 0.067, 0.058],
    ],
    hem: (x, y) => 0.128 - y,
    rolls: [[0.37, 0.013, 0.12, 0.024, 60, 0.3]],
    rollsR: [[0.39, 0.014, 0.12, -0.022, 0, 0.3]],
    folds: [
      {
        p: path([
          [0.8, 34, 0.02, 0],
          [0.68, 28, 0.045, 0.012],
          [0.5, 20, 0.02, 0],
        ]),
        lean: IN,
      },
    ],
    ink: [
      crotch(0.765),
      {
        p: path([
          [0.42, 10, 0.02, 0],
          [0.31, 4, 0.05, 0.014],
          [0.21, -8, 0.02, 0],
        ]),
        lean: IN,
      },
      hollow(0.5),
    ],
  }),
  // charcoal: a panel down their left side, and behind on both
  coal = (x, y, z) => (x > 0 ? 0.158 - x : Math.max(0.152 + x, z + 0.012)),
  // the pocket top: a slanted flap over the hip
  FLAP = [
    [0.795, 14],
    [0.752, 44],
    [0.735, 84],
  ],
  flapLow = (x, z) => 0.735 + 0.06 * smooth(0.16, 0.075, Math.abs(x)),
  lid = (x, y, z) => Math.max(flapLow(x, z) - y, 0.07 - Math.abs(x), 0.004 - z);
export const bottoms = [
  {
    name: 'quilt',
    f: (x, y, z) => quilt.f(x, y, z) - 0.0028 * smooth(0.0015, -0.0015, lid(x, y, z)),
    brush: quilt.brush,
    cover: quilt.cover,
    box: [
      [-0.31, 0, -0.21],
      [0.31, 0.99, 0.21],
    ],
    cell: 0.0046,
    tris: 3600,
    nf: quilt.plain,
    mixN: (x, y, z) => (quilt.solid(x, y, z) < -0.004 || y < 0.18 ? 0 : 0.7),
    bind: { kind: 'cloth', cuff: 0.12 },
    areas: [
      { id: 'left', cuts: [{ f: (x) => -x, on: () => true }], f: (x) => -x },
      { id: 'side', cuts: [{ f: coal, on: () => true }], f: coal },
      { id: 'flap', cuts: [{ f: lid, on: (x, y, z) => z > -0.02 && y > 0.7 }], f: lid },
      { id: 'seam', f: () => 1 },
      { id: 'cord', f: () => 1 },
    ],
    strips: [
      ...trace(quilt, FLAP, 0.0062, 'cord', UP),
      // two pleats under the waist on each leg
      ...trace(
        quilt,
        [
          [0.72, 6],
          [0.6, 8],
        ],
        0.0034,
        'seam',
        [1, 0, 0],
      ),
      ...trace(
        quilt,
        [
          [0.71, 30],
          [0.6, 27],
        ],
        0.0034,
        'seam',
        [1, 0, 0],
      ),
    ],
  },
  jeans('pleated', pleated, {
    low: 0.07,
    cuff: 0.3,
    end: 0.16,
    crease: [
      [0.8, 12],
      [0.5, 7],
      [0.13, 6],
    ],
  }),
  jeans('sail', sail, {
    low: 0.06,
    cuff: 0.45,
    end: 0.14,
    crease: [
      [0.8, 8],
      [0.5, 3],
      [0.13, 0],
    ],
  }),
  jeans('taper', taper, { low: 0.17, cuff: 0.4, end: 0.24, sweat: 1 }),
  jeans('track', track, { low: 0.13, cuff: 0.3, end: 0.15, sweat: 1, stripe: 0.026 }),
  jeans('flare', flare, {
    low: 0.05,
    cuff: 0.35,
    end: 0.09,
    crease: [
      [0.8, 10],
      [0.5, 5],
      [0.11, 4],
    ],
  }),
  {
    name: 'stack',
    f: cargo,
    brush: stack.brush,
    cover: stack.cover,
    box: [
      [-0.3, 0, -0.21],
      [0.3, 0.99, 0.2],
    ],
    cell: 0.0046,
    tris: 4400,
    // light falls on the plain shape of the leg, so shadow has one long smooth edge. The folds are drawn on it
    nf: stack.plain,
    mixN: (x, y, z) => (stack.solid(x, y, z) < -0.004 || y < 0.06 ? 0 : 0.7),
    bind: { kind: 'cloth', cuff: 0.35 },
    areas: [
      { id: 'pocket', f: (x, y, z) => bag(x, y, z) - 0.001 },
      { id: 'flap', f: flap },
      {
        id: 'button',
        fine: 0.008,
        f: (x, y, z) => Math.max(Math.hypot(along(y, z), y - 0.611) - 0.0065, 0.12 - Math.abs(x)),
      },
      { id: 'seam', f: () => 1 },
    ],
    strips: [
      ...seam([
        [0.88, -0.004],
        [0.645, -0.012],
      ]),
      ...seam([
        [0.5, -0.012],
        [0.35, -0.01],
      ]),
      ...seam(
        [
          [0.596, 0.044],
          [0.596, -0.068],
        ],
        0.0036,
      ),
    ],
  },
  {
    name: 'cargo',
    f: haulF,
    brush: haul.brush.map((l) => ({
      ...l,
      on: (x, y, z) => l.on(x, y, z) && (Math.abs(x) < 0.14 || y > 0.65 || y < 0.44),
    })),
    cover: haul.cover,
    box: [
      [-0.3, 0, -0.2],
      [0.3, 0.99, 0.2],
    ],
    cell: 0.0046,
    tris: 4300,
    nf: haul.plain,
    mixN: (x, y, z) =>
      haul.solid(x, y, z) < -0.004 || y < 0.06 || Math.min(sack(x, y, z), lidP(x, y, z)) < 0.003 ? 0 : 0.7,
    bind: { kind: 'cloth', cuff: 0.3 },
    areas: [
      { id: 'pocket', f: (x, y, z) => sack(x, y, z) - 0.0012 },
      { id: 'flap', f: (x, y, z) => lidP(x, y, z) - 0.0012 },
      { id: 'button', fine: 0.006, f: snap },
      { id: 'seam', f: () => 1 },
    ],
    strips: [
      ...trace(haul, [
        [0.89, 92],
        [0.635, 92],
      ]),
      ...trace(haul, [
        [0.44, 92],
        [0.23, 92],
      ]),
      // a seam across the knee
      ...trace(
        haul,
        [
          [0.44, 70],
          [0.425, 30],
          [0.425, -10],
        ],
        0.003,
        'seam',
        UP,
      ),
    ],
  },
  jeans('jeans', wide, { low: 0.06, cuff: 0.35, end: 0.33 }),
  jeans('plain', plain, { low: 0.1, cuff: 0.15, end: 0.22, sweat: 1 }),
  jeans('crop', crop, { low: 0, cuff: 0.35, end: 0.29 }),
  jeans('barrel', barrel, { low: 0.1, cuff: 0.25, end: 0.2 }),
  jeans('slim', slim, { low: 0.16, cuff: 0.05, end: 0.3 }),
  jeans('turnup', straight, {
    low: UPS + 0.02,
    cuff: 0.1,
    end: UPS + 0.03,
    areas: [{ id: 'cuff', f: (x, y) => y - UPS + 0.001 }],
  }),
  {
    name: 'chute',
    f: chuteF,
    brush: chute.brush,
    cover: chute.cover,
    box: [
      [-0.31, 0, -0.21],
      [0.31, 0.99, 0.21],
    ],
    cell: 0.0046,
    tris: 4000,
    weight: (x, y, z) => (y < 0.18 && toggles(x, y, z) < 0.003 ? 4 : 1),
    nf: chute.plain,
    mixN: (x, y, z) => (chute.solid(x, y, z) < -0.004 || y < 0.17 ? 0 : 0.7),
    bind: { kind: 'cloth', cuff: 0.12 },
    areas: [
      { id: 'cuff', f: (x, y) => y - 0.158 },
      { id: 'toggle', f: (x, y, z) => Math.max(toggles(x, y, z) - 0.001, y - 0.18) },
      { id: 'seam', f: () => 1 },
      { id: 'zip', f: () => 1 },
    ],
    strips: [
      ...trace(chute, [
        [0.89, 95],
        [0.6, 95],
        [0.24, 95],
      ]),
      // two pleats over each knee
      ...[
        [0.6, 0.55, 0.52],
        [0.45, 0.455, 0.47],
      ].flatMap(([a, b, c]) =>
        trace(
          chute,
          [
            [a, 92],
            [b, 55],
            [c, 10],
          ],
          0.0034,
          'seam',
          UP,
        ),
      ),
      // a slanted zip on the thigh
      ...trace(
        chute,
        [
          [0.79, 42],
          [0.69, 66],
        ],
        0.0062,
        'zip',
        [1, 1, 0],
      ),
    ],
  },
];
