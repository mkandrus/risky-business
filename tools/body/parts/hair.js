// Hair: one mass with a designed outline, a few big separate locks, two flat values. Never strands.
import { bone, blade, curve, egg, loft, smax, smin, smooth, union } from '../sdf.js';
import { cloth, lay, toBody } from './over.js';
import { earRoom, neck, skullOnly } from './head.js';
const C = [0, 1.49, -0.012]; // the middle of the head
/** a point on the head: longitude (0 front, 90 their left, 180 back), latitude (90 crown), lifted r metres off the skull */
export const on = (lon, lat, r = 0.012) => {
  const a = (lon * Math.PI) / 180,
    b = (lat * Math.PI) / 180,
    d = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
  let q = 0.2;
  for (let i = 0; i < 40; i++) {
    const k = skullOnly(C[0] + d[0] * q, C[1] + d[1] * q, C[2] + d[2] * q);
    if (k < 1e-4) break;
    q -= k * 0.8;
  }
  q += r;
  return [C[0] + d[0] * q, C[1] + d[1] * q, C[2] + d[2] * q];
};
const place = (p) => (p.length > 5 ? p.slice(0, 5) : [...on(p[0], p[1], p[2]), p[3], p[4]]);
/** pts: [lon, lat, lift, width, thickness] or [x, y, z, width, thickness, 1] for a free point */
export const lock = (pts, o = {}) => blade(pts.map(place), { from: [0, 1.46, -0.02], n: 11, ridge: 0.45, ...o });
/** a flat streak of shine lying on a lock, between a and b along it */
const gleam = (pts, a = 0.2, b = 0.7, w = 0.32) => {
  const q = pts.map(place),
    n = q.length - 1,
    pick = (t) => {
      const s = t * n,
        i = Math.min(n - 1, s | 0),
        f = s - i;
      return q[i].map((v, k) => v + (q[i + 1][k] - v) * f);
    };
  return blade(
    [a, (a + b) / 2, b].map((t, i) => {
      const p = pick(t);
      return [p[0], p[1], p[2], i === 1 ? p[3] * w : 0.0012, 0.05];
    }),
    { from: [0, 1.46, -0.02], n: 5, ridge: 0 },
  );
};
/** the drawn edge of the hair: [degrees round the head, height], straight between points, so every tooth is meant */
const outline = (P) => (x, z) => {
  const a = (Math.atan2(x, z - C[2]) * 180) / Math.PI;
  let i = 0;
  while (i < P.length - 2 && a > P[i + 1][0]) i++;
  const [p, q] = [P[i], P[i + 1]];
  return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]);
};
/**
 * A haircut. edge: the outline (see above). bell: the biggest outside form. lift: how thick over the skull, (e, y, x, z) => metres, e is
 * the height above the edge. locks: big flat pieces lying on it. top: pieces only seen without a hat. shine: which locks get a flat
 * streak, [index, from, to, width]. melt: how softly the pieces on top run into each other. ears: room is cut for them. long: it falls past the neck and has to lie on the shoulders
 */
function cut(name, o) {
  const edge = outline(o.edge),
    lift = o.lift || ((e, y) => 0.0035 + 0.0085 * smooth(0, 0.03, e) + 0.012 * smooth(1.56, 1.61, y)),
    hood = (x, y, z) => {
      const e = y - edge(x, z);
      let form = o.nape ? smin(skullOnly(x, y, z), y < 1.46 ? neck(x, y, z) : 1, 0.05) : skullOnly(x, y, z);
      form -= lift(e, y, x, z);
      if (o.bell) form = Math.min(form, o.bell(x, y, z));
      return smax(form, -e * 0.45, 0.0015);
    },
    L = (o.locks || []).map((p) => lock(p, o.lock)),
    T = (o.top || []).map((p) => lock(p, o.lock)),
    g = union(o.join ?? 0.002, ...L),
    top = union(o.melt ?? 0.002, ...T),
    raw = (x, y, z) => {
      let d = hood(x, y, z);
      if (L.length) d = smin(d, g(x, y, z), o.join ?? 0.002);
      if (T.length) d = smin(d, top(x, y, z), o.melt ?? 0.004);
      if (o.ears !== false) d = smax(d, -earRoom(x, y, z), 0.001);
      return o.long ? lay(d, x, y, z) : d;
    },
    all = [...(o.locks || []), ...(o.top || [])];
  return {
    name,
    f: raw,
    box: o.box || [
      [-0.17, 1.27, -0.21],
      [0.17, 1.7, 0.17],
    ],
    cell: o.cell || 0.003,
    tris: o.tris || 2600,
    aoR: 0.035,
    bind: { kind: 'head', hair: o.swing ?? 0.45, ...(o.long && { long: 1 }) },
    tint: o.tint || (() => 0),
    nf: o.nf || egg([0, 1.47, -0.01], [0.125, 0.15, 0.14]),
    mixN: () => o.flat ?? 0.5,
    areas: [
      { id: 'shine', f: o.shine ? union(0, ...o.shine.map(([i, ...q]) => gleam(all[i], ...q))) : () => 1 },
      ...(o.areas || []),
      { id: 'crown', f: (x, y, z) => (o.crown ?? 1.542) + 0.17 * (z + 0.014) - y },
    ],
  };
}
// ---- chop: a hood of black cut with kitchen scissors. A point on each cheek, bare over the ears, teeth at the nape
const chop = cut('chop', {
  edge: [
    [-180, 1.372],
    [-168, 1.352],
    [-154, 1.388],
    [-140, 1.358],
    [-126, 1.39],
    [-115, 1.398],
    [-109, 1.436],
    [-100, 1.45],
    [-92, 1.434],
    [-83, 1.418],
    [-68, 1.408],
    [-57, 1.46],
    [-50, 1.502],
    [-40, 1.478],
    [-31, 1.518],
    [-15, 1.486],
    [-4, 1.529],
    [9, 1.505],
    [17, 1.534],
    [30, 1.512],
    [38, 1.533],
    [47, 1.507],
    [57, 1.465],
    [67, 1.412],
    [83, 1.418],
    [92, 1.434],
    [100, 1.45],
    [109, 1.436],
    [115, 1.398],
    [126, 1.39],
    [140, 1.36],
    [154, 1.39],
    [168, 1.354],
    [180, 1.372],
  ],
  bell: loft({
    a: [0, 1.29, -0.045],
    b: [0, 1.55, -0.03],
    rows: [
      [0, 0.03, 0.062, 0.078, 0.078, 2.3],
      [0.2, 0.03, 0.082, 0.098, 0.098, 2.3],
      [0.45, 0.028, 0.096, 0.1135, 0.1135, 2.3],
      [0.75, 0.026, 0.104, 0.1155, 0.1155, 2.2],
      [1, 0.026, 0.106, 0.112, 0.112, 2.1],
    ],
    ends: [0.006, 0.02],
  }),
  locks: [
    // the locks that will not lie with the rest: one across the fringe, one at the nape, one behind the ear
    [
      [4, 32, 0.004, 0.012, 0.006],
      [-8, 19, 0.0135, 0.0145, 0.008],
      [-26, 5, 0.0155, 0.0012, 0.002],
    ],
    // the back: big flat locks laid over each other, cut blunt, each ending where it likes
    [
      [0.012, 1.49, -0.133, 0.034, 0.009, 1],
      [0.006, 1.42, -0.146, 0.044, 0.017, 1],
      [-0.004, 1.37, -0.15, 0.034, 0.014, 1],
      [-0.022, 1.335, -0.158, 0.002, 0.003, 1],
    ],
    [
      [0.073, 1.49, -0.11, 0.032, 0.009, 1],
      [0.077, 1.42, -0.122, 0.041, 0.017, 1],
      [0.084, 1.365, -0.128, 0.03, 0.013, 1],
      [0.099, 1.328, -0.134, 0.002, 0.003, 1],
    ],
    [
      [-0.07, 1.49, -0.112, 0.032, 0.009, 1],
      [-0.077, 1.43, -0.122, 0.04, 0.017, 1],
      [-0.08, 1.38, -0.128, 0.031, 0.013, 1],
      [-0.07, 1.342, -0.138, 0.002, 0.003, 1],
    ],
    // the sides, kicking out behind the ears
    [
      [0.104, 1.49, -0.08, 0.024, 0.012, 1],
      [0.108, 1.42, -0.092, 0.03, 0.015, 1],
      [0.114, 1.385, -0.097, 0.024, 0.012, 1],
      [0.13, 1.358, -0.1, 0.002, 0.003, 1],
    ],
    [
      [-0.104, 1.49, -0.08, 0.024, 0.012, 1],
      [-0.108, 1.42, -0.092, 0.03, 0.015, 1],
      [-0.114, 1.38, -0.099, 0.025, 0.012, 1],
      [-0.131, 1.35, -0.106, 0.002, 0.003, 1],
    ],
  ],
  top: [
    // the crown, only seen without a hat
    [
      [-30, 88, 0.02, 0.02, 0.012],
      [-62, 72, 0.034, 0.026, 0.014],
      [-80, 48, 0.02, 0.0012, 0.002],
    ],
    [
      [40, 86, 0.02, 0.02, 0.012],
      [70, 68, 0.032, 0.026, 0.014],
      [88, 42, 0.018, 0.0012, 0.002],
    ],
    [
      [160, 86, 0.02, 0.02, 0.012],
      [180, 62, 0.034, 0.03, 0.015],
      [196, 34, 0.02, 0.0012, 0.002],
    ],
  ],
  shine: [
    [1, 0.12, 0.72, 0.42],
    [2, 0.17, 0.72, 0.42],
    [3, 0.12, 0.72, 0.42],
    [7, 0.2, 0.7, 0.25],
  ],
});
// ---- waves: short and soft. Big locks sweep back out of the forehead over the temple; a few curls behind the ear; short at the nape
const swept = (s) => [
  // from under the front of a cap, over the temple, down to the arm of a pair of glasses
  [
    [s * 4, 32, 0.006, 0.015, 0.009],
    [s * 24, 21, 0.0165, 0.025, 0.013],
    [s * 44, 8, 0.0205, 0.025, 0.0135],
    [s * 60, -4, 0.0205, 0.0165, 0.0105],
    [s * 73, -8, 0.0285, 0.001, 0.002],
  ],
  [
    [s * 34, 34, 0.008, 0.016, 0.009],
    [s * 56, 21, 0.0195, 0.026, 0.0135],
    [s * 77, 8, 0.0225, 0.0245, 0.0135],
    [s * 95, -1, 0.0225, 0.0145, 0.0095],
    [s * 107, -1, 0.033, 0.001, 0.002],
  ],
  [
    [s * 78, 30, 0.008, 0.017, 0.009],
    [s * 100, 18, 0.0195, 0.0255, 0.0135],
    [s * 119, 3, 0.0215, 0.0225, 0.013],
    [s * 131, -10, 0.022, 0.013, 0.009],
    [s * 141, -12, 0.0325, 0.001, 0.002],
  ],
];
const waves = cut('waves', {
  nape: true,
  edge: [
    [-180, 1.352],
    [-165, 1.35],
    [-150, 1.362],
    [-136, 1.366],
    [-122, 1.392],
    [-111, 1.436],
    [-100, 1.462],
    [-90, 1.452],
    [-80, 1.436],
    [-72, 1.43],
    [-62, 1.462],
    [-50, 1.503],
    [-36, 1.527],
    [-18, 1.538],
    [0, 1.54],
    [16, 1.532],
    [36, 1.52],
    [50, 1.5],
    [62, 1.462],
    [72, 1.43],
    [80, 1.436],
    [90, 1.452],
    [100, 1.462],
    [111, 1.436],
    [122, 1.392],
    [136, 1.364],
    [150, 1.36],
    [165, 1.351],
    [180, 1.352],
  ],
  lift: (e, y) => 0.0045 + 0.0095 * smooth(0, 0.035, e) + 0.014 * smooth(1.55, 1.61, y),
  join: 0.0035,
  lock: { ridge: 0.18, n: 14 },
  locks: [
    ...swept(1),
    // the other side is not a mirror: it starts lower and lies closer
    [
      [-8, 32, 0.006, 0.014, 0.009],
      [-28, 20, 0.0155, 0.023, 0.0125],
      [-48, 8, 0.019, 0.0225, 0.0125],
      [-62, -1, 0.0195, 0.014, 0.0095],
      [-73, -2, 0.028, 0.001, 0.002],
    ],
    ...swept(-1).slice(1),
    // curls that turn up behind each ear
    [
      [122, 4, 0.01, 0.014, 0.009],
      [127, -13, 0.018, 0.0165, 0.011],
      [128, -26, 0.019, 0.0125, 0.0095],
      [120, -33, 0.029, 0.0075, 0.007],
      [112, -28, 0.037, 0.001, 0.002],
    ],
    [
      [-122, 2, 0.01, 0.014, 0.009],
      [-128, -14, 0.018, 0.016, 0.011],
      [-130, -27, 0.019, 0.012, 0.009],
      [-123, -35, 0.029, 0.007, 0.007],
      [-115, -31, 0.037, 0.001, 0.002],
    ],
    // the back: broad flat ones that follow the head in to the neck and turn out where the collar begins
    [
      [0.062, 1.47, -0.112, 0.024, 0.01, 1],
      [0.06, 1.42, -0.099, 0.027, 0.0125, 1],
      [0.046, 1.378, -0.071, 0.019, 0.011, 1],
      [0.054, 1.35, -0.071, 0.001, 0.002, 1],
    ],
    [
      [-0.06, 1.47, -0.112, 0.024, 0.01, 1],
      [-0.06, 1.418, -0.099, 0.027, 0.0125, 1],
      [-0.045, 1.372, -0.069, 0.019, 0.011, 1],
      [-0.056, 1.344, -0.07, 0.001, 0.002, 1],
    ],
    [
      [0.004, 1.47, -0.131, 0.027, 0.01, 1],
      [0.002, 1.42, -0.112, 0.029, 0.0125, 1],
      [0.004, 1.372, -0.077, 0.02, 0.011, 1],
      [-0.008, 1.34, -0.074, 0.001, 0.002, 1],
    ],
  ],
  top: [
    [
      [-28, 80, 0.012, 0.024, 0.013],
      [8, 62, 0.034, 0.034, 0.017],
      [44, 42, 0.029, 0.026, 0.013],
      [66, 26, 0.022, 0.0012, 0.002],
    ],
    [
      [-60, 72, 0.012, 0.024, 0.013],
      [-72, 48, 0.026, 0.028, 0.014],
      [-84, 24, 0.018, 0.0012, 0.002],
    ],
    [
      [150, 82, 0.014, 0.026, 0.013],
      [176, 58, 0.03, 0.034, 0.015],
      [192, 28, 0.02, 0.0012, 0.002],
    ],
  ],
  shine: [
    [0, 0.32, 0.78, 0.3],
    [1, 0.3, 0.78, 0.3],
    [2, 0.3, 0.75, 0.3],
    [3, 0.32, 0.78, 0.3],
    [4, 0.3, 0.78, 0.3],
    [9, 0.25, 0.7, 0.3],
    [10, 0.2, 0.68, 0.3],
  ],
  box: [
    [-0.17, 1.3, -0.19],
    [0.17, 1.72, 0.17],
  ],
});
/**
 * Long hair: a cap on the skull and a curtain round the neck, both with a window cut for the face, then sheets that lie on the cloth
 * of the chest and the back, cut to a drawn outline. Everything below the neck follows the shirt (rig.js), so it never crosses it.
 * lift: metres over the skull. window: [height, half width, how far forward the hair ends beside the face]. bell: rows
 * [height, front, back, side]. sheets: { side: 1 front, -1 back, left, right: [body height, x], hem: [[x, body height]...], thick }.
 * The window is on the head's board, the sheets are drawn on the body's: 1.23 is the shoulder, .9 the hem of a shirt.
 * ends: hair dyed at the ends (hair.ends in the look; without it they look like the rest). Three lines of long points round the head, each
 * [degrees, height]..., one point for a lock: below plum the hair turns plum, below ends the colour itself, below tips its light tone
 * floor: for hair that ends above the shoulders, how low it hangs at each side. crown: a rounder form for the top of the head, where the skull alone looks flat. valley: positive inside the parting that is cut out. locks: as in cut(). tint: 0..1, how far towards the colour of the ends
 */
const line = (P) => (v) => {
  let i = 0;
  while (i < P.length - 2 && v > P[i + 1][0]) i++;
  const [p, q] = [P[i], P[i + 1]];
  return p[1] + ((q[1] - p[1]) * (v - p[0])) / (q[0] - p[0]);
};
/** a hem of a few big locks instead of teeth. list: [x, how low the tip reaches, half its width] */
const tips =
  (list, rise = 0.062) =>
  (x) =>
    Math.min(...list.map(([c, y, w]) => y + rise * Math.abs((x - c) / w) ** 1.7));
/** a loose ringlet: a thick strand that winds down. at: where it starts, r: how wide it winds, w: how thick, drop: how long, out: how far
 * it leans outwards by the end, turns: how often it goes round (minus: the other way), from: angle it starts at */
function ringlet({ at, r, w, drop, out = 0, turns = 1.2, from = 0 }) {
  const n = 11,
    s = Math.sign(at[0]),
    p = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        a = from + turns * t * Math.PI * 2,
        q = r * smooth(0, 0.3, t);
      return [
        at[0] + s * out * t * t + q * Math.cos(a),
        at[1] - drop * t,
        at[2] + q * Math.sin(a),
        w * (1 - 0.55 * t ** 3),
      ];
    });
  return union(0.004, ...p.slice(1).map((b, i) => bone(p[i].slice(0, 3), b.slice(0, 3), p[i][3], b[3])));
}
const dip = ({ plum, ends, tips }) => {
  const rad = Math.PI / 180,
    // in front the hair comes forward on its way down: a lock keeps its own number of degrees all the way
    turn = (x, y, z) => Math.atan2(x, z - C[2] - (z > 0 ? 0.6 * Math.max(0, 1.25 - y) : 0)) / rad,
    under = (P) => {
      const line = outline(P);
      return (x, y, z) => {
        const a = turn(x, y, z) * rad;
        return (y - line(Math.sin(a), C[2] + Math.cos(a))) * 0.45;
      };
    },
    // every side of a point is one straight cut, so the points stay sharp however big the triangles are. It runs a little past the
    // point and then turns down, so that it cuts nothing elsewhere
    sides = (P) =>
      P.slice(1).map((q, i) => {
        const [top, low] = P[i][1] > q[1] ? [P[i], q] : [q, P[i]],
          way = Math.sign(low[0] - top[0]),
          slope = (top[1] - low[1]) / Math.abs(low[0] - top[0]);
        return (x, y, z) => {
          const t = way * (((turn(x, y, z) - top[0] + 540) % 360) - 180);
          return y - top[1] + (t > -6 ? slope * t : slope * -6 + 0.08 * (-6 - t));
        };
      }),
    [f1, f2, f3] = [plum, ends, tips].map(under);
  return [
    { id: 'endplum', f: f1, cuts: sides(plum) },
    { id: 'ends', f: (...p) => Math.max(f1(...p), f2(...p)), cuts: sides(ends) },
    { id: 'endtip', f: (...p) => Math.max(f1(...p), f2(...p), f3(...p)), cuts: sides(tips) },
  ];
};
function mane(name, o) {
  const W = curve([...o.window].sort((a, b) => a[0] - b[0])),
    rows = [...o.bell].sort((a, b) => a[0] - b[0]),
    [y0, y1] = [rows[0][0], rows[rows.length - 1][0]],
    curtain = loft({
      a: [0, y0, -0.02],
      b: [0, y1, -0.02],
      rows: rows.map(([y, f, b, sd, n = 2.2]) => [(y - y0) / (y1 - y0), f, b, sd, sd, n]),
      ends: [0.012, 0.02],
    }),
    on = cloth(o.thick),
    gap = o.gap ?? 0.007,
    window = (x, y, z) =>
      smax(smax(Math.abs(x - (o.part || 0) * smooth(1.5, 1.57, y)) - W(y, 0), W(y, 1) - z, 0.02), y - 1.62, 0.004),
    sheets = o.sheets.map((q) => {
      const l = curve([...q.left].sort((a, b) => a[0] - b[0])),
        r = curve([...q.right].sort((a, b) => a[0] - b[0])),
        hem = typeof q.hem === 'function' ? q.hem : line(q.hem),
        th = q.thick || 0.017;
      return (x, y, z, B, c) => {
        if (q.side * (B[2] + 0.004) < -0.02 || B[1] > 1.33 || c > 0.05) return 0.05;
        const e = Math.max(l(B[1]) - B[0], B[0] - r(B[1])),
          h = (hem(B[0]) - B[1]) * 0.55;
        // thinner towards its edges, like a petal
        return smax(smax(c - gap - th, Math.max(e, h) / 0.8, 0.02), -q.side * (B[2] + 0.004) * 1.25, 0.012);
      };
    }),
    L = [...(o.locks || []).map((p) => lock(p, o.lock)), ...(o.curls || []).map(ringlet)],
    locks = union(o.join ?? 0.002, ...L),
    f = (x, y, z) => {
      let d = Math.min(1, skullOnly(x, y, z) - (o.lift || ((v) => 0.009 + 0.012 * smooth(1.54, 1.61, v)))(y, x, z));
      if (o.crown) d = smin(d, o.crown(x, y, z), 0.03);
      d = smax(d, 1.4 - y, 0.01);
      d = smin(d, curtain(x, y, z), 0.02);
      if (o.floor) d = smax(d, o.floor(x, z) - y, 0.006);
      d = smax(d, -window(x, y, z), 0.005);
      if (y < 1.34) {
        const B = toBody(x, y, z),
          c = on(x, y, z);
        for (const g of sheets) d = smin(d, g(x, y, z, B, c), 0.012);
        if (L.length) d = smin(d, locks(x, y, z), 0.003);
        return d > 0.05 ? d : smax(d, gap - c, 0.004);
      }
      if (L.length) d = smin(d, locks(x, y, z), o.join ?? 0.002);
      // a drawn parting: a narrow valley from the hairline to the crown
      if (o.valley && y > 1.54) d = smax(d, o.valley(x, y, z), 0.004);
      return d;
    };
  return {
    name,
    f,
    box: o.box || [
      [-0.2, 0.86, -0.25],
      [0.2, 1.7, 0.23],
    ],
    cell: 0.0042,
    tris: o.tris || 3600,
    aoR: 0.035,
    // hair that stops above the shoulders goes with the head alone
    bind: { kind: 'head', hair: 0.35, ...(o.sheets.length && { long: 1 }) },
    nf:
      o.nf ||
      loft({
        a: [0, 0.8, -0.02],
        b: [0, 1.62, -0.02],
        rows: [
          [0, 0.17, 0.15, 0.17, 0.17],
          [0.6, 0.14, 0.13, 0.14, 0.14],
          [0.85, 0.12, 0.13, 0.12, 0.12],
          [1, 0.06, 0.06, 0.06, 0.06],
        ],
        ends: [null, 0.09],
      }),
    mixN: () => o.flat ?? 0.6,
    tint: o.tint,
    areas: [
      { id: 'shine', f: union(0, ...(o.shine || []).map(([i, ...q]) => gleam(o.locks[i], ...q))) },
      ...(o.ends ? dip(o.ends) : []),
      ...(o.areas || []),
    ],
  };
}
// ---- curtain: long and full, layered so the ends kick out, a thin fringe parted in the middle that lets the forehead through
const curtainHair = mane('curtain', {
  lift: (y) => 0.012 + 0.019 * smooth(1.54, 1.66, y),
  window: [
    [1.61, 0.001, 0.02],
    [1.592, 0.03, 0.02],
    [1.565, 0.06, 0.02],
    [1.53, 0.078, 0.016],
    [1.48, 0.0845, 0.02],
    [1.42, 0.081, 0.024],
    [1.36, 0.07, 0.012],
    [1.28, 0.052, 0.0],
    [1.18, 0.04, -0.01],
  ],
  bell: [
    [1.13, 0.07, 0.115, 0.118],
    [1.2, 0.07, 0.125, 0.13],
    [1.29, 0.068, 0.128, 0.13],
    [1.38, 0.075, 0.132, 0.126],
    [1.46, 0.085, 0.137, 0.1255],
    [1.515, 0.088, 0.13, 0.118],
    [1.555, 0.074, 0.108, 0.097],
    [1.585, 0.045, 0.068, 0.06],
    [1.6, 0.02, 0.035, 0.03],
  ],
  sheets: [
    // in front of each shoulder
    {
      side: 1,
      left: [
        [1.3, 0.04],
        [1.2, 0.036],
        [1.12, 0.032],
        [1.0, 0.048],
      ],
      right: [
        [1.3, 0.09],
        [1.22, 0.104],
        [1.14, 0.108],
        [1.0, 0.1],
      ],
      hem: [
        [0.02, 1.09],
        [0.05, 1.03],
        [0.072, 1.07],
        [0.09, 1.045],
        [0.12, 1.1],
      ],
    },
    {
      side: 1,
      left: [
        [1.3, -0.088],
        [1.22, -0.1],
        [1.14, -0.106],
        [1.0, -0.1],
      ],
      right: [
        [1.3, -0.04],
        [1.2, -0.038],
        [1.12, -0.034],
        [1.0, -0.05],
      ],
      hem: [
        [-0.12, 1.12],
        [-0.092, 1.06],
        [-0.072, 1.085],
        [-0.05, 1.04],
        [-0.02, 1.1],
      ],
    },
    {
      side: -1,
      left: [
        [1.3, -0.09],
        [1.2, -0.104],
        [1.1, -0.1],
        [0.95, -0.08],
      ],
      right: [
        [1.3, 0.09],
        [1.2, 0.104],
        [1.1, 0.1],
        [0.95, 0.08],
      ],
      hem: [
        [-0.11, 1.12],
        [-0.082, 1.03],
        [-0.056, 1.06],
        [-0.022, 0.985],
        [0.012, 1.03],
        [0.046, 0.99],
        [0.07, 1.055],
        [0.092, 1.035],
        [0.12, 1.12],
      ],
      thick: 0.02,
    },
  ],
  join: 0.003,
  lock: { ridge: 0.2, n: 13 },
  locks: [
    // the fringe: a long piece each way that opens at the brow, a shorter one inside it, thin ones with skin between them
    [
      [3, 68, 0.012, 0.012, 0.008],
      [17, 47, 0.0225, 0.0225, 0.012],
      [35, 24, 0.0215, 0.0235, 0.012],
      [50, 3, 0.021, 0.0175, 0.0105],
      [57, -18, 0.0225, 0.0095, 0.007],
      [68, -27, 0.034, 0.001, 0.002],
    ],
    [
      [-3, 68, 0.012, 0.012, 0.008],
      [-16, 48, 0.0225, 0.0215, 0.012],
      [-34, 26, 0.0215, 0.023, 0.012],
      [-49, 6, 0.021, 0.0175, 0.0105],
      [-57, -14, 0.0225, 0.0095, 0.007],
      [-68, -23, 0.034, 0.001, 0.002],
    ],
    [
      [2, 60, 0.014, 0.009, 0.007],
      [10, 41, 0.02, 0.0145, 0.0085],
      [20, 23, 0.0175, 0.0115, 0.0075],
      [30, 6, 0.0165, 0.001, 0.002],
    ],
    [
      [-4, 60, 0.014, 0.009, 0.007],
      [-10, 42, 0.02, 0.0135, 0.0085],
      [-19, 25, 0.0175, 0.0105, 0.0075],
      [-28, 9, 0.0165, 0.001, 0.002],
    ],
    [
      [1, 55, 0.014, 0.008, 0.006],
      [3, 36, 0.0175, 0.009, 0.0065],
      [8, 19, 0.0155, 0.0055, 0.005],
      [12, 9, 0.0145, 0.001, 0.002],
    ],
    [
      [-3, 55, 0.014, 0.007, 0.006],
      [-5, 38, 0.0175, 0.008, 0.0065],
      [-9, 22, 0.0155, 0.005, 0.005],
      [-10, 12, 0.0145, 0.001, 0.002],
    ],
    // layers beside the face that kick away from the neck, each lower than the last
    ...[1, -1].flatMap((s) => {
      const h = s > 0 ? 0 : 0.016;
      return [
        [
          [s * 72, 20, 0.012, 0.021, 0.011],
          [s * 0.128, 1.435 + h, 0.014, 0.025, 0.014, 1],
          [s * 0.134, 1.365 + h, 0.012, 0.027, 0.016, 1],
          [s * 0.144, 1.312 + h, 0.015, 0.021, 0.014, 1],
          [s * 0.168, 1.272 + h, 0.018, 0.002, 0.003, 1],
        ],
        [
          [s * 0.118, 1.44, -0.06, 0.03, 0.014, 1],
          [s * 0.132, 1.34, -0.055, 0.031, 0.016, 1],
          [s * 0.142, 1.262 + h, -0.05, 0.027, 0.016, 1],
          [s * 0.166, 1.205 + h, -0.05, 0.002, 0.003, 1],
        ],
      ];
    }),
  ],
  shine: [
    [0, 0.12, 0.6, 0.32],
    [1, 0.12, 0.6, 0.32],
    [6, 0.2, 0.72, 0.3],
    [8, 0.2, 0.72, 0.3],
  ],
});
// ---- sleek: a sheet of straight hair with a middle parting, flat to the head, cut dead level far down the back and the chest
const sleek = mane('sleek', {
  thick: true,
  lift: (y) => 0.0085 + 0.007 * smooth(1.53, 1.61, y),
  window: [
    [1.606, 0.001, 0.02],
    [1.592, 0.013, 0.02],
    [1.565, 0.04, 0.02],
    [1.52, 0.067, 0.02],
    [1.47, 0.08, 0.026],
    [1.42, 0.0795, 0.026],
    [1.36, 0.073, 0.02],
    [1.28, 0.064, 0.01],
    [1.18, 0.056, 0],
  ],
  bell: [
    [1.13, 0.07, 0.11, 0.118],
    [1.22, 0.07, 0.115, 0.118],
    [1.32, 0.072, 0.118, 0.1155],
    [1.42, 0.08, 0.124, 0.1145],
    [1.5, 0.088, 0.126, 0.1135],
    [1.545, 0.084, 0.116, 0.104],
    [1.58, 0.058, 0.084, 0.076],
    [1.6, 0.028, 0.045, 0.04],
  ],
  sheets: [
    {
      side: 1,
      left: [
        [1.3, 0.05],
        [1.2, 0.052],
        [1.1, 0.05],
        [0.95, 0.05],
      ],
      right: [
        [1.3, 0.09],
        [1.2, 0.104],
        [1.1, 0.106],
        [0.95, 0.108],
      ],
      hem: [
        [0.04, 1.0],
        [0.12, 1.012],
      ],
      thick: 0.015,
    },
    {
      side: 1,
      left: [
        [1.3, -0.09],
        [1.2, -0.104],
        [1.1, -0.106],
        [0.95, -0.108],
      ],
      right: [
        [1.3, -0.05],
        [1.2, -0.052],
        [1.1, -0.05],
        [0.95, -0.05],
      ],
      hem: [
        [-0.12, 1.012],
        [-0.04, 1.0],
      ],
      thick: 0.015,
    },
    {
      side: -1,
      left: [
        [1.3, -0.088],
        [1.2, -0.096],
        [1.1, -0.098],
        [0.9, -0.1],
      ],
      right: [
        [1.3, 0.088],
        [1.2, 0.096],
        [1.1, 0.098],
        [0.9, 0.1],
      ],
      hem: [
        [-0.12, 0.968],
        [0.12, 0.962],
      ],
      thick: 0.018,
    },
  ],
  join: 0.002,
  lock: { ridge: 0.1, n: 14 },
  locks: [
    // one flat fall from the parting on each side
    [
      [2, 72, 0.01, 0.014, 0.007],
      [28, 48, 0.0135, 0.024, 0.009],
      [56, 22, 0.0135, 0.025, 0.009],
      [68, -6, 0.0155, 0.022, 0.009],
      [70, -26, 0.024, 0.017, 0.008],
      [0.1, 1.33, 0.026, 0.012, 0.007, 1],
    ],
    [
      [-2, 72, 0.01, 0.014, 0.007],
      [-28, 48, 0.0135, 0.024, 0.009],
      [-56, 22, 0.0135, 0.025, 0.009],
      [-68, -6, 0.0155, 0.022, 0.009],
      [-70, -26, 0.024, 0.017, 0.008],
      [-0.1, 1.33, 0.026, 0.012, 0.007, 1],
    ],
    // down the back, only there to carry the light
    ...[0.03, -0.046].map((x) => [
      [x, 1.58, -0.098, 0.02, 0.006, 1],
      [x * 1.2, 1.5, -0.133, 0.026, 0.0075, 1],
      [x * 1.4, 1.4, -0.136, 0.028, 0.0075, 1],
      [x * 1.5, 1.3, -0.137, 0.02, 0.006, 1],
    ]),
  ],
  shine: [
    [0, 0.2, 0.62, 0.42],
    [1, 0.2, 0.62, 0.42],
    [2, 0.12, 0.7, 0.4],
    [3, 0.2, 0.92, 0.28],
  ],
  flat: 0.75,
});
// ---- loose: big slow waves that widen towards the shoulders, a side parting, two strands over the forehead, light ends
/** where the side parting runs, seen from above */
const PART = (z) => -0.021 + 0.1 * Math.max(0, 0.02 - z);
const loose = mane('loose', {
  thick: 'jersey',
  part: -0.018,
  // most air beside the parting, less towards the back
  lift: (y, x, z) => 0.012 + 0.024 * smooth(1.52, 1.6, y) * smooth(-0.13, 0, z),
  valley: (x, y, z) => {
    const mid = PART(z),
      deep = 0.013 * smooth(-0.075, -0.02, z);
    // how far under the top of the hair the bottom of the valley lies, narrow below, open above
    return Math.min(0.0125 - Math.abs(x - mid) * 1.35, y - 1.47, 0.011 + deep - (0.036 - skullOnly(x, y, z)));
  },
  window: [
    [1.606, 0.001, 0.02],
    [1.59, 0.024, 0.02],
    [1.565, 0.052, 0.02],
    [1.52, 0.074, 0.018],
    [1.47, 0.0835, 0.02],
    [1.42, 0.0825, 0.02],
    [1.36, 0.076, 0.012],
    [1.28, 0.068, 0],
    [1.18, 0.058, -0.01],
  ],
  bell: [
    [1.12, 0.08, 0.125, 0.13],
    [1.185, 0.088, 0.146, 0.158],
    [1.245, 0.074, 0.128, 0.132],
    [1.305, 0.086, 0.147, 0.157],
    [1.365, 0.072, 0.13, 0.128],
    [1.425, 0.085, 0.142, 0.14],
    [1.475, 0.084, 0.134, 0.123],
    [1.515, 0.09, 0.133, 0.121],
    [1.555, 0.082, 0.118, 0.107],
    [1.585, 0.055, 0.085, 0.078],
    [1.6, 0.03, 0.05, 0.045],
  ],
  sheets: [
    {
      side: 1,
      left: [
        [1.3, 0.05],
        [1.24, 0.058],
        [1.18, 0.046],
        [1.12, 0.056],
        [1.0, 0.06],
      ],
      right: [
        [1.3, 0.1],
        [1.22, 0.122],
        [1.16, 0.112],
        [1.1, 0.12],
        [1.0, 0.1],
      ],
      hem: [
        [0.035, 1.11],
        [0.058, 1.078],
        [0.074, 1.105],
        [0.094, 1.074],
        [0.13, 1.12],
      ],
      thick: 0.021,
    },
    {
      side: 1,
      left: [
        [1.3, -0.1],
        [1.22, -0.12],
        [1.16, -0.11],
        [1.1, -0.12],
        [1.0, -0.1],
      ],
      right: [
        [1.3, -0.052],
        [1.24, -0.06],
        [1.18, -0.05],
        [1.12, -0.06],
        [1.0, -0.06],
      ],
      hem: [
        [-0.13, 1.125],
        [-0.1, 1.085],
        [-0.08, 1.11],
        [-0.062, 1.082],
        [-0.035, 1.115],
      ],
      thick: 0.021,
    },
    {
      side: -1,
      left: [
        [1.3, -0.1],
        [1.22, -0.118],
        [1.16, -0.108],
        [1.1, -0.114],
        [1.0, -0.09],
      ],
      right: [
        [1.3, 0.1],
        [1.22, 0.118],
        [1.16, 0.108],
        [1.1, 0.114],
        [1.0, 0.09],
      ],
      hem: [
        [-0.13, 1.15],
        [-0.092, 1.1],
        [-0.06, 1.134],
        [-0.024, 1.084],
        [0.014, 1.122],
        [0.048, 1.08],
        [0.074, 1.127],
        [0.098, 1.102],
        [0.13, 1.15],
      ],
      thick: 0.024,
    },
  ],
  join: 0.004,
  lock: { ridge: 0.15, n: 14 },
  locks: [
    // the heavy side sweeps over the brow and down in one long S
    [
      [-6, 66, 0.022, 0.015, 0.009],
      [20, 48, 0.031, 0.026, 0.014],
      [47, 25, 0.0245, 0.024, 0.013],
      [62, 0, 0.0215, 0.02, 0.012],
      [0.103, 1.405, 0.053, 0.021, 0.012, 1],
      [0.117, 1.345, 0.035, 0.019, 0.012, 1],
      [0.105, 1.285, 0.04, 0.012, 0.009, 1],
    ],
    [
      [-20, 64, 0.02, 0.013, 0.008],
      [-38, 46, 0.026, 0.022, 0.012],
      [-57, 24, 0.0225, 0.022, 0.012],
      [-66, 1, 0.021, 0.019, 0.012],
      [-0.104, 1.4, 0.048, 0.019, 0.012, 1],
      [-0.118, 1.34, 0.03, 0.017, 0.011, 1],
      [-0.108, 1.28, 0.034, 0.011, 0.009, 1],
    ],
    // big locks from the root: they rise off the parting, turn over and lie down the side
    [
      [10, 78, 0.028, 0.013, 0.008],
      [62, 58, 0.034, 0.028, 0.013],
      [80, 28, 0.026, 0.027, 0.012],
      [86, 0, 0.0245, 0.02, 0.01],
      [92, -22, 0.026, 0.002, 0.003],
    ],
    [
      [100, 82, 0.029, 0.013, 0.008],
      [118, 56, 0.031, 0.029, 0.012],
      [124, 26, 0.025, 0.028, 0.012],
      [130, -4, 0.025, 0.018, 0.009],
      [128, -26, 0.026, 0.002, 0.003],
    ],
    [
      [-60, 76, 0.026, 0.012, 0.008],
      [-80, 54, 0.03, 0.026, 0.012],
      [-92, 26, 0.025, 0.026, 0.012],
      [-94, -2, 0.024, 0.018, 0.009],
      [-98, -24, 0.026, 0.002, 0.003],
    ],
    [
      [-120, 80, 0.028, 0.012, 0.008],
      [-138, 54, 0.03, 0.028, 0.012],
      [-142, 24, 0.025, 0.027, 0.012],
      [-140, -6, 0.025, 0.017, 0.009],
      [-144, -28, 0.026, 0.002, 0.003],
    ],
    // strands that will not stay back
    [
      [-6, 58, 0.014, 0.008, 0.006],
      [6, 40, 0.0215, 0.0095, 0.007],
      [21, 26, 0.0185, 0.0085, 0.006],
      [29, 14, 0.015, 0.0055, 0.0045],
      [27, 5, 0.015, 0.001, 0.002],
    ],
    [
      [-11, 58, 0.014, 0.007, 0.0055],
      [-20, 42, 0.019, 0.0085, 0.006],
      [-29, 28, 0.017, 0.0065, 0.005],
      [-30, 17, 0.015, 0.001, 0.002],
    ],
  ],
  shine: [
    [0, 0.12, 0.5, 0.34],
    [1, 0.12, 0.5, 0.34],
    [2, 0.2, 0.62, 0.3],
    [3, 0.2, 0.6, 0.28],
    [4, 0.2, 0.62, 0.3],
    [5, 0.2, 0.6, 0.28],
  ],
  // the ends run out into a lighter colour, in long uneven streaks
  tint: (x, y, z) => smooth(1.36, 1.19, y + 0.034 * Math.sin(Math.atan2(x, z) * 9)),
});
// ---- flow: long, black and full: a high parting a little off the middle, one slow wave, big round ends over both shoulders
const FPART = (z) => 0.014 - 0.04 * Math.max(0, 0.02 - z),
  flow = mane('flow', {
    thick: 'racer',
    gap: 0.009,
    part: 0.014,
    lift: (y, x, z) => 0.014 + 0.026 * smooth(1.51, 1.6, y) * smooth(-0.14, 0, z),
    crown: egg([0.004, 1.54, -0.022], [0.121, 0.122, 0.128]),
    valley: (x, y, z) => {
      const deep = 0.01 * smooth(-0.075, -0.02, z);
      return Math.min(0.011 - Math.abs(x - FPART(z)) * 1.3, y - 1.47, deep - (0.029 - skullOnly(x, y, z)));
    },
    window: [
      [1.598, 0.001, 0.02],
      [1.584, 0.03, 0.02],
      [1.56, 0.057, 0.02],
      [1.52, 0.077, 0.016],
      [1.47, 0.0865, 0.016],
      [1.42, 0.085, 0.016],
      [1.36, 0.079, 0.008],
      [1.28, 0.072, -0.004],
      [1.18, 0.064, -0.01],
    ],
    bell: [
      [1.1, 0.08, 0.15, 0.16],
      [1.17, 0.088, 0.165, 0.182],
      [1.25, 0.078, 0.15, 0.164],
      [1.33, 0.084, 0.158, 0.17],
      [1.4, 0.082, 0.15, 0.155],
      [1.47, 0.088, 0.144, 0.14],
      [1.525, 0.088, 0.136, 0.129],
      [1.56, 0.078, 0.118, 0.112],
      [1.59, 0.05, 0.08, 0.076],
      [1.606, 0.025, 0.044, 0.04],
    ],
    sheets: [
      ...[1, -1].map((s) => {
        const a = [
            [1.3, 0.05],
            [1.22, 0.062],
            [1.14, 0.05],
            [1.06, 0.058],
            [0.95, 0.062],
          ],
          b = [
            [1.3, 0.112],
            [1.22, 0.13],
            [1.14, 0.122],
            [1.06, 0.13],
            [0.95, 0.12],
          ],
          f = (l) => l.map(([y, x]) => [y, s * x]);
        return {
          side: 1,
          left: s > 0 ? a : f(b),
          right: s > 0 ? b : f(a),
          hem: tips(
            (s > 0
              ? [
                  [0.076, 1.016, 0.042],
                  [0.116, 1.05, 0.028],
                ]
              : [
                  [0.08, 1.032, 0.044],
                  [0.118, 1.07, 0.026],
                ]
            ).map(([x, y, w]) => [s * x, y, w]),
          ),
          thick: 0.024,
        };
      }),
      {
        side: -1,
        left: [
          [1.3, -0.11],
          [1.2, -0.13],
          [1.1, -0.128],
          [0.9, -0.12],
        ],
        right: [
          [1.3, 0.11],
          [1.2, 0.13],
          [1.1, 0.128],
          [0.9, 0.12],
        ],
        hem: tips([
          [-0.092, 1.05, 0.045],
          [-0.012, 1.012, 0.062],
          [0.078, 1.04, 0.05],
        ]),
        thick: 0.027,
      },
    ],
    join: 0.005,
    lock: { ridge: 0.14, n: 14 },
    locks: [
      // off the parting, up and over, then one slow S past the cheek
      ...[1, -1].map((s) => [
        [s > 0 ? 13 : 1, 68, 0.024, 0.015, 0.009],
        [s * 36, 50, 0.026, 0.027, 0.014],
        [s * 62, 25, 0.0245, 0.025, 0.013],
        [s * 74, 0, 0.0225, 0.022, 0.012],
        [s * 0.119, 1.4, 0.04, 0.023, 0.013, 1],
        [s * 0.139, 1.33, 0.032, 0.023, 0.013, 1],
        [s * 0.128, 1.262, 0.04, 0.015, 0.01, 1],
      ]),
      ...[1, -1].map((s) => [
        [s * 92, 70, 0.017, 0.018, 0.01],
        [s * 100, 40, 0.0215, 0.029, 0.013],
        [s * 104, 6, 0.0245, 0.026, 0.012],
        [s * 0.15, 1.37, -0.045, 0.026, 0.013, 1],
        [s * 0.166, 1.29, -0.045, 0.024, 0.012, 1],
        [s * 0.158, 1.22, -0.05, 0.013, 0.009, 1],
      ]),
      ...[0.045, -0.05].map((x) => [
        [x * 0.8, 1.585, -0.1, 0.02, 0.008, 1],
        [x, 1.49, -0.148, 0.028, 0.01, 1],
        [x * 1.3, 1.38, -0.158, 0.029, 0.01, 1],
        [x * 1.1, 1.28, -0.17, 0.018, 0.008, 1],
      ]),
    ],
    shine: [
      [0, 0.14, 0.62, 0.42],
      [1, 0.14, 0.62, 0.42],
      [2, 0.2, 0.75, 0.36],
      [3, 0.2, 0.75, 0.36],
      [4, 0.2, 0.7, 0.28],
      [5, 0.2, 0.7, 0.28],
    ],
  });
// ---- fuzz: what a baby has. A shadow of hair that thins out over the forehead, and one small tuft
const FEDGE = [
    [-180, 1.392],
    [-140, 1.398],
    [-116, 1.43],
    [-98, 1.482],
    [-84, 1.49],
    [-70, 1.52],
    [-50, 1.572],
    [-26, 1.592],
    [0, 1.588],
    [26, 1.592],
    [50, 1.572],
    [70, 1.52],
    [84, 1.49],
    [98, 1.482],
    [116, 1.43],
    [140, 1.398],
    [180, 1.392],
  ],
  fline = outline(FEDGE),
  fuzz = cut('fuzz', {
    nape: true,
    edge: FEDGE,
    lift: (e) => 0.0022 + 0.004 * smooth(0, 0.05, e),
    melt: 0.004,
    top: [
      [
        [4, 80, 0.006, 0.013, 0.007],
        [2, 72, 0.014, 0.013, 0.008],
        [-3, 65, 0.017, 0.009, 0.006],
        [-9, 60, 0.0135, 0.001, 0.002],
      ],
      [
        [30, 82, 0.006, 0.011, 0.007],
        [22, 74, 0.0135, 0.011, 0.007],
        [16, 68, 0.0155, 0.007, 0.005],
        [14, 63, 0.013, 0.001, 0.002],
      ],
    ],
    // thin at the edge, thinnest over the forehead: it runs out into the colour of the skin
    tint: (x, y, z) => smooth(0.05 + 0.5 * Math.max(0, z), 0, y - fline(x, z)) * (0.45 + 0.55 * smooth(-0.06, 0.03, z)),
    shine: [[0, 0.25, 0.7, 0.3]],
    tris: 1500,
  });
// ---- drape: straight and heavy, parted a little off the middle, forehead free, falling wider and wider onto the shoulders
const DPART = (z) => 0.013 - 0.05 * Math.max(0, 0.02 - z),
  drape = mane('drape', {
    thick: 'stadium',
    gap: 0.012,
    part: 0.013,
    lift: (y, x, z) => 0.0125 + 0.016 * smooth(1.52, 1.6, y) * smooth(-0.13, 0, z),
    crown: egg([0.004, 1.538, -0.02], [0.113, 0.117, 0.124]),
    valley: (x, y, z) => {
      const deep = 0.006 * smooth(-0.075, -0.02, z);
      return Math.min(0.0095 - Math.abs(x - DPART(z)) * 1.3, y - 1.47, deep - (0.0235 - skullOnly(x, y, z)));
    },
    window: [
      [1.588, 0.001, 0.02],
      [1.576, 0.032, 0.02],
      [1.553, 0.06, 0.018],
      [1.52, 0.079, 0.012],
      [1.48, 0.0885, 0.012],
      [1.42, 0.0875, 0.012],
      [1.36, 0.083, 0.006],
      [1.28, 0.078, -0.004],
      [1.18, 0.07, -0.01],
    ],
    bell: [
      [1.12, 0.075, 0.15, 0.176],
      [1.2, 0.075, 0.147, 0.168],
      [1.28, 0.073, 0.141, 0.156],
      [1.36, 0.072, 0.135, 0.143],
      [1.44, 0.075, 0.13, 0.129],
      [1.51, 0.08, 0.125, 0.117],
      [1.555, 0.07, 0.108, 0.1],
      [1.585, 0.045, 0.072, 0.064],
      [1.6, 0.02, 0.035, 0.03],
    ],
    sheets: [
      ...[1, -1].map((s) => {
        const a = [
            [1.3, 0.058],
            [1.22, 0.062],
            [1.14, 0.068],
            [1.0, 0.078],
          ],
          b = [
            [1.3, 0.11],
            [1.22, 0.122],
            [1.14, 0.122],
            [1.0, 0.12],
          ],
          f = (l) => l.map(([y, x]) => [y, s * x]);
        return {
          side: 1,
          left: s > 0 ? a : f(b),
          right: s > 0 ? b : f(a),
          hem:
            s > 0
              ? tips([
                  [0.086, 1.066, 0.032],
                  [0.118, 1.112, 0.02],
                ])
              : tips([
                  [-0.098, 1.078, 0.034],
                  [-0.066, 1.12, 0.018],
                ]),
          thick: 0.018,
        };
      }),
      {
        side: -1,
        left: [
          [1.3, -0.11],
          [1.2, -0.128],
          [1.1, -0.138],
          [1.0, -0.14],
        ],
        right: [
          [1.3, 0.11],
          [1.2, 0.128],
          [1.1, 0.138],
          [1.0, 0.14],
        ],
        hem: tips([
          [-0.104, 1.14, 0.034],
          [-0.03, 1.112, 0.055],
          [0.05, 1.15, 0.034],
          [0.104, 1.106, 0.036],
        ]),
        thick: 0.022,
      },
    ],
    join: 0.004,
    lock: { ridge: 0.12, n: 13 },
    locks: [
      // one big fall each way from the parting, past the temple, over the front of the shoulder
      [
        [12, 66, 0.017, 0.014, 0.008],
        [38, 48, 0.021, 0.024, 0.012],
        [66, 24, 0.018, 0.022, 0.011],
        [76, -4, 0.0195, 0.019, 0.011],
        [0.117, 1.39, 0.034, 0.021, 0.012, 1],
        [0.133, 1.31, 0.034, 0.021, 0.011, 1],
        [0.146, 1.25, 0.04, 0.012, 0.008, 1],
      ],
      [
        [0, 66, 0.016, 0.013, 0.008],
        [-34, 50, 0.02, 0.024, 0.012],
        [-64, 24, 0.018, 0.022, 0.011],
        [-75, -4, 0.0195, 0.018, 0.011],
        [-0.115, 1.385, 0.032, 0.02, 0.012, 1],
        [-0.131, 1.3, 0.032, 0.02, 0.011, 1],
        [-0.142, 1.24, 0.038, 0.011, 0.008, 1],
      ],
      // a second, further back
      [
        [96, 62, 0.019, 0.02, 0.01],
        [100, 24, 0.019, 0.026, 0.011],
        [0.131, 1.42, -0.045, 0.024, 0.012, 1],
        [0.153, 1.31, -0.045, 0.024, 0.012, 1],
        [0.147, 1.235, -0.05, 0.014, 0.009, 1],
      ],
      [
        [-98, 62, 0.019, 0.02, 0.01],
        [-102, 24, 0.019, 0.026, 0.011],
        [-0.131, 1.42, -0.05, 0.024, 0.012, 1],
        [-0.152, 1.315, -0.05, 0.024, 0.012, 1],
        [-0.146, 1.24, -0.055, 0.014, 0.009, 1],
      ],
      // down the back
      [
        [168, 62, 0.018, 0.018, 0.008],
        [170, 20, 0.019, 0.025, 0.008],
        [0.03, 1.38, -0.148, 0.026, 0.008, 1],
        [0.04, 1.27, -0.158, 0.016, 0.006, 1],
      ],
      [
        [-158, 60, 0.018, 0.018, 0.008],
        [-156, 20, 0.019, 0.025, 0.008],
        [-0.062, 1.39, -0.138, 0.026, 0.008, 1],
        [-0.075, 1.28, -0.147, 0.016, 0.006, 1],
      ],
    ],
    shine: [
      [0, 0.12, 0.46, 0.32],
      [1, 0.12, 0.46, 0.32],
      [2, 0.15, 0.6, 0.3],
      [3, 0.15, 0.6, 0.3],
      [4, 0.15, 0.7, 0.3],
      [5, 0.15, 0.7, 0.3],
    ],
    tint: (x, y, z) => 0.8 * smooth(1.34, 1.16, y + 0.03 * Math.sin(Math.atan2(x, z) * 11)),
  });
// ---- shag: a round mop on top, a heavy chopped fringe into the eyes, layers that flick out to the shoulders
const flick = (s, y, z, w, out, drop) => [
    [s * 0.112, y + 0.062, z, w * 0.8, 0.013, 1],
    [s * 0.131, y + 0.015, z + 0.002, w, 0.016, 1],
    [s * (0.139 + out * 0.3), y - 0.03, z + 0.004, w * 0.78, 0.014, 1],
    [s * (0.144 + out), y - 0.03 - drop, z + 0.008, 0.002, 0.004, 1],
  ],
  flickB = (deg, y, w, r, out, drop) => {
    const a = (deg * Math.PI) / 180,
      at = (q, h, W, T) => [Math.sin(a) * q, h, -0.015 + Math.cos(a) * q, W, T, 1];
    return [
      at(r - 0.016, y + 0.062, w * 0.8, 0.013),
      at(r, y + 0.015, w, 0.015),
      at(r + 0.004 + out * 0.3, y - 0.03, w * 0.78, 0.013),
      at(r + 0.008 + out, y - 0.03 - drop, 0.002, 0.004),
    ];
  },
  shag = mane('shag', {
    thick: 'jumper',
    crown: egg([0, 1.548, -0.026], [0.122, 0.128, 0.132]),
    lift: (y, x, z) => 0.016 + 0.024 * smooth(1.5, 1.64, y) + 0.004 * Math.sin(Math.atan2(x, z + 0.012) * 7),
    window: [
      [1.556, 0.001, 0.03],
      [1.548, 0.034, 0.03],
      [1.525, 0.064, 0.026],
      [1.48, 0.0835, 0.022],
      [1.42, 0.082, 0.02],
      [1.36, 0.073, 0.01],
      [1.28, 0.062, 0],
      [1.18, 0.05, -0.01],
    ],
    bell: [
      [1.14, 0.07, 0.115, 0.118],
      [1.22, 0.07, 0.122, 0.126],
      [1.3, 0.072, 0.124, 0.124],
      [1.38, 0.078, 0.131, 0.128],
      [1.45, 0.086, 0.138, 0.131],
      [1.51, 0.09, 0.136, 0.127],
      [1.555, 0.074, 0.114, 0.105],
      [1.59, 0.045, 0.072, 0.064],
      [1.61, 0.02, 0.035, 0.03],
    ],
    sheets: [
      {
        side: 1,
        left: [
          [1.3, 0.05],
          [1.2, 0.056],
          [1.0, 0.07],
        ],
        right: [
          [1.3, 0.098],
          [1.2, 0.11],
          [1.0, 0.11],
        ],
        hem: [
          [0.045, 1.19],
          [0.066, 1.142],
          [0.08, 1.172],
          [0.1, 1.15],
          [0.12, 1.19],
        ],
      },
      {
        side: 1,
        left: [
          [1.3, -0.098],
          [1.2, -0.11],
          [1.0, -0.11],
        ],
        right: [
          [1.3, -0.05],
          [1.2, -0.054],
          [1.0, -0.066],
        ],
        hem: [
          [-0.12, 1.2],
          [-0.096, 1.155],
          [-0.08, 1.178],
          [-0.062, 1.148],
          [-0.045, 1.19],
        ],
      },
      {
        side: -1,
        left: [
          [1.3, -0.095],
          [1.2, -0.11],
          [1.0, -0.1],
        ],
        right: [
          [1.3, 0.095],
          [1.2, 0.11],
          [1.0, 0.1],
        ],
        hem: tips([
          [-0.088, 1.155, 0.036],
          [-0.026, 1.085, 0.05],
          [0.042, 1.132, 0.036],
          [0.092, 1.105, 0.032],
        ]),
        thick: 0.02,
      },
    ],
    join: 0.004,
    lock: { ridge: 0.22, n: 12 },
    locks: [
      // the fringe: five blunt pieces that sweep to one side and stop at the lashes, one hooked strand in the middle
      [
        [-14, 72, 0.028, 0.014, 0.009],
        [20, 50, 0.037, 0.024, 0.013],
        [40, 24, 0.033, 0.026, 0.013],
        [50, 0, 0.031, 0.021, 0.012],
        [56, -20, 0.03, 0.002, 0.003],
      ],
      [
        [-16, 70, 0.028, 0.013, 0.009],
        [2, 48, 0.037, 0.02, 0.012],
        [17, 24, 0.0325, 0.023, 0.012],
        [26, 6, 0.029, 0.0185, 0.01],
        [33, -8, 0.028, 0.002, 0.003],
      ],
      [
        [-20, 70, 0.028, 0.013, 0.009],
        [-14, 48, 0.036, 0.018, 0.012],
        [-5, 25, 0.0315, 0.0205, 0.011],
        [3, 6, 0.027, 0.0145, 0.009],
        [-1, -9, 0.026, 0.002, 0.003],
      ],
      [
        [-24, 70, 0.028, 0.013, 0.009],
        [-31, 48, 0.036, 0.02, 0.012],
        [-28, 24, 0.032, 0.023, 0.012],
        [-24, 6, 0.0285, 0.0165, 0.01],
        [-18, -6, 0.027, 0.002, 0.003],
      ],
      [
        [-30, 72, 0.028, 0.014, 0.009],
        [-50, 48, 0.036, 0.023, 0.013],
        [-52, 22, 0.032, 0.026, 0.013],
        [-50, 0, 0.03, 0.02, 0.011],
        [-43, -17, 0.029, 0.002, 0.003],
      ],
      // the sides, in three steps
      ...[1, -1].flatMap((s) => [
        [
          [s * 70, 52, 0.032, 0.022, 0.012],
          [s * 74, 22, 0.031, 0.025, 0.014],
          [s * 0.122, 1.44, 0.04, 0.021, 0.013, 1],
          [s * 0.146, 1.398 + (s > 0 ? 0 : 0.012), 0.044, 0.002, 0.004, 1],
        ],
        flick(s, 1.37 + (s > 0 ? 0 : 0.014), 0.012, 0.024, 0.03, 0.012),
        flick(s, 1.4 - (s > 0 ? 0 : 0.012), -0.055, 0.03, 0.028, 0.02),
        flick(s, 1.29 + (s > 0 ? 0.01 : 0), -0.03, 0.03, 0.034, 0.016),
      ]),
      // root locks: up out of the crown, over, and down
      [
        [60, 80, 0.045, 0.014, 0.009],
        [96, 58, 0.047, 0.03, 0.014],
        [106, 28, 0.036, 0.029, 0.013],
        [108, 4, 0.034, 0.003, 0.004],
      ],
      [
        [-70, 80, 0.045, 0.014, 0.009],
        [-104, 58, 0.047, 0.03, 0.014],
        [-112, 26, 0.036, 0.029, 0.013],
        [-116, 2, 0.034, 0.003, 0.004],
      ],
      [
        [150, 80, 0.045, 0.014, 0.009],
        [152, 56, 0.045, 0.031, 0.013],
        [156, 26, 0.035, 0.03, 0.012],
        [150, -2, 0.033, 0.003, 0.004],
      ],
      [
        [-150, 80, 0.043, 0.014, 0.009],
        [-162, 54, 0.044, 0.031, 0.013],
        [-164, 22, 0.035, 0.029, 0.012],
        [-158, -8, 0.033, 0.003, 0.004],
      ],
      // and round the back
      flickB(150, 1.41, 0.032, 0.146, 0.018, 0.026),
      flickB(188, 1.395, 0.034, 0.147, 0.018, 0.028),
      flickB(222, 1.415, 0.032, 0.146, 0.018, 0.024),
      flickB(168, 1.3, 0.034, 0.146, 0.022, 0.02),
      flickB(206, 1.29, 0.034, 0.146, 0.022, 0.022),
    ],
    shine: [
      [0, 0.12, 0.6, 0.3],
      [1, 0.14, 0.62, 0.3],
      [3, 0.14, 0.62, 0.3],
      [4, 0.12, 0.6, 0.3],
      [13, 0.2, 0.75, 0.26],
      [14, 0.2, 0.75, 0.26],
    ],
    // about the last third. The locks run through the border: some stay brown nearly to the tip, some turn plum a hand higher
    ends: {
      plum: [
        [-180, 1.2],
        [-171, 1.315],
        [-160, 1.135],
        [-149, 1.265],
        [-140, 1.215],
        [-129, 1.345],
        [-117, 1.17],
        [-106, 1.29],
        [-97, 1.225],
        [-86, 1.335],
        [-75, 1.16],
        [-66, 1.27],
        [-57, 1.135],
        [-47, 1.3],
        [-37, 1.19],
        [-28, 1.25],
        [28, 1.285],
        [37, 1.15],
        [47, 1.325],
        [57, 1.205],
        [67, 1.265],
        [77, 1.145],
        [88, 1.34],
        [98, 1.21],
        [109, 1.28],
        [119, 1.165],
        [130, 1.32],
        [141, 1.13],
        [151, 1.26],
        [161, 1.205],
        [171, 1.34],
        [180, 1.2],
      ],
      ends: [
        [-180, 1.185],
        [-171, 1.335],
        [-160, 1.12],
        [-149, 1.19],
        [-140, 1.2],
        [-129, 1.25],
        [-117, 1.155],
        [-106, 1.31],
        [-97, 1.21],
        [-86, 1.23],
        [-75, 1.145],
        [-66, 1.29],
        [-57, 1.12],
        [-47, 1.2],
        [-37, 1.175],
        [-28, 1.27],
        [28, 1.305],
        [37, 1.135],
        [47, 1.225],
        [57, 1.19],
        [67, 1.285],
        [77, 1.13],
        [88, 1.23],
        [98, 1.195],
        [109, 1.3],
        [119, 1.15],
        [130, 1.22],
        [141, 1.115],
        [151, 1.28],
        [161, 1.19],
        [171, 1.235],
        [180, 1.185],
      ],
      tips: [
        [-180, 1.1],
        [-168, 1.16],
        [-158, 1.08],
        [-146, 1.14],
        [-135, 1.06],
        [-120, 0.95],
        [-62, 0.95],
        [-54, 1.15],
        [-45, 1.08],
        [-34, 1.16],
        [-24, 1.08],
        [24, 1.08],
        [33, 1.17],
        [43, 1.09],
        [52, 1.15],
        [62, 0.95],
        [122, 0.95],
        [137, 1.13],
        [148, 1.07],
        [160, 1.16],
        [170, 1.09],
        [180, 1.1],
      ],
    },
  });
// ---- bob: a bell of hair to the jaw, turned under and out again at the ends, with a full straight fringe down to the glasses
const bob = mane('bob', {
  crown: egg([0, 1.542, -0.022], [0.119, 0.122, 0.13]),
  lift: (y) => 0.016 + 0.014 * smooth(1.52, 1.62, y),
  floor: (x, z) => {
    const a = Math.atan2(x, z + 0.012);
    return 1.352 - 0.02 * smooth(0.2, -0.6, Math.cos(a)) + 0.007 * Math.sin(a * 5 + 0.8) + 0.004 * Math.sin(a * 9);
  },
  window: [
    [1.522, 0.001, 0.03],
    [1.517, 0.052, 0.03],
    [1.505, 0.0725, 0.03],
    [1.47, 0.0815, 0.028],
    [1.42, 0.08, 0.028],
    [1.36, 0.073, 0.022],
    [1.28, 0.066, 0.015],
  ],
  bell: [
    [1.3, 0.095, 0.156, 0.162],
    [1.335, 0.096, 0.153, 0.156],
    [1.37, 0.095, 0.145, 0.1445],
    [1.42, 0.097, 0.147, 0.147],
    [1.47, 0.099, 0.146, 0.142],
    [1.515, 0.096, 0.139, 0.131],
    [1.555, 0.078, 0.116, 0.107],
    [1.59, 0.045, 0.072, 0.064],
    [1.61, 0.02, 0.035, 0.03],
  ],
  sheets: [],
  join: 0.004,
  lock: { ridge: 0.12, n: 12 },
  locks: [
    // the fringe: five broad pieces, cut straight, only a sliver of skin between two of them
    ...[
      [-46, 0.021, 4],
      [-24, 0.0225, 1],
      [-1, 0.0225, 3],
      [22, 0.0225, 0],
      [45, 0.021, 3],
    ].map(([a, w, e]) => [
      [a * 0.35, 72, 0.026, 0.013, 0.008],
      [a * 0.8, 46, 0.034, w * 0.95, 0.011],
      [a, 22, 0.031, w * 1.05, 0.011],
      [a * 1.03, 8 + e, 0.0285, w * 0.95, 0.009],
      [a * 1.04, -1 + e, 0.028, w * 0.62, 0.005],
    ]),
    // a lock before each temple; the arms of a pair of glasses go under it
    ...[1, -1].map((s) => [
      [s * 0.082, 1.565, 0.07, 0.014, 0.009, 1],
      [s * 0.1, 1.515, 0.093, 0.0185, 0.012, 1],
      [s * 0.1055, 1.47, 0.0945, 0.02, 0.014, 1],
      [s * 0.109, 1.415, 0.08, 0.017, 0.012, 1],
      [s * 0.116, 1.352, 0.06, 0.003, 0.005, 1],
    ]),
    // the sides fall from the crown and turn out at the end
    ...[1, -1].flatMap((s) => [
      [
        [s * 74, 48, 0.034, 0.024, 0.011],
        [s * 78, 16, 0.034, 0.026, 0.012],
        [s * 0.136, 1.43, 0.032, 0.025, 0.013, 1],
        [s * 0.137, 1.37, 0.036, 0.024, 0.013, 1],
        [s * 0.158, 1.325, 0.042, 0.004, 0.005, 1],
      ],
      [
        [s * 104, 50, 0.034, 0.028, 0.011],
        [s * 106, 14, 0.033, 0.031, 0.012],
        [s * 0.142, 1.42, -0.045, 0.031, 0.013, 1],
        [s * 0.144, 1.36, -0.045, 0.029, 0.013, 1],
        [s * 0.168, 1.312 + (s > 0 ? 0.008 : 0), -0.048, 0.004, 0.005, 1],
      ],
    ]),
    flickB(152, 1.372, 0.034, 0.148, 0.016, 0.022),
    flickB(184, 1.362, 0.036, 0.15, 0.018, 0.026),
    flickB(214, 1.376, 0.034, 0.148, 0.016, 0.02),
  ],
  shine: [
    [1, 0.16, 0.55, 0.3],
    [3, 0.16, 0.55, 0.3],
    [7, 0.12, 0.5, 0.3],
    [8, 0.12, 0.5, 0.3],
    [9, 0.12, 0.5, 0.3],
    [10, 0.12, 0.5, 0.3],
  ],
  tint: (x, y, z) => 0.85 * smooth(1.43, 1.32, y + 0.02 * Math.sin(Math.atan2(x, z) * 8)),
});
// ---- tot: a small child's fine hair, swept over the brow from one side, curling up where it meets the shoulders
const TPART = (z) => 0.03 - 0.12 * Math.max(0, 0.02 - z),
  tot = mane('tot', {
    part: 0.028,
    crown: egg([0, 1.538, -0.02], [0.115, 0.115, 0.125]),
    lift: (y, x, z) => 0.0115 + 0.01 * smooth(1.52, 1.6, y) * smooth(-0.13, 0, z),
    valley: (x, y, z) =>
      Math.min(
        0.008 - Math.abs(x - TPART(z)) * 1.3,
        y - 1.47,
        0.005 * smooth(-0.075, -0.02, z) - (0.019 - skullOnly(x, y, z)),
      ),
    floor: (x, z) => {
      const a = Math.atan2(x, z + 0.012);
      return (
        1.34 -
        0.01 * smooth(0.3, -0.5, Math.cos(a)) +
        0.03 * smooth(0.4, 0.9, Math.sin(a)) +
        0.009 * Math.sin(a * 4 + 0.5)
      );
    },
    window: [
      [1.585, 0.001, 0.02],
      [1.572, 0.036, 0.02],
      [1.545, 0.062, 0.02],
      [1.51, 0.078, 0.016],
      [1.46, 0.0865, 0.016],
      [1.4, 0.084, 0.014],
      [1.34, 0.08, 0.01],
      [1.28, 0.076, 0.005],
    ],
    bell: [
      [1.31, 0.075, 0.14, 0.142],
      [1.36, 0.076, 0.139, 0.14],
      [1.41, 0.08, 0.138, 0.137],
      [1.46, 0.084, 0.136, 0.131],
      [1.51, 0.084, 0.13, 0.122],
      [1.555, 0.07, 0.108, 0.1],
      [1.59, 0.042, 0.068, 0.06],
      [1.61, 0.02, 0.035, 0.03],
    ],
    sheets: [],
    join: 0.004,
    lock: { ridge: 0.18, n: 12 },
    locks: [
      // a soft piece that falls over the forehead to the right eyebrow, and a smaller one beside it
      [
        [20, 70, 0.021, 0.012, 0.008],
        [2, 50, 0.028, 0.02, 0.012],
        [-20, 28, 0.026, 0.022, 0.012],
        [-41, 9, 0.0235, 0.0175, 0.011],
        [-56, -8, 0.026, 0.009, 0.008],
        [-66, -18, 0.033, 0.002, 0.004],
      ],
      [
        [19, 62, 0.02, 0.009, 0.007],
        [8, 42, 0.0245, 0.0125, 0.0085],
        [-4, 25, 0.0215, 0.0105, 0.008],
        [-17, 11, 0.019, 0.002, 0.003],
      ],
      // behind it, down the side of the face
      [
        [-20, 62, 0.022, 0.016, 0.01],
        [-52, 40, 0.0265, 0.022, 0.012],
        [-72, 10, 0.024, 0.02, 0.012],
        [-0.119, 1.42, 0.034, 0.018, 0.012, 1],
        [-0.13, 1.345, 0.03, 0.006, 0.007, 1],
      ],
      // the short side
      [
        [22, 68, 0.021, 0.012, 0.008],
        [44, 48, 0.0265, 0.021, 0.011],
        [66, 22, 0.0245, 0.021, 0.011],
        [80, -4, 0.0245, 0.018, 0.011],
        [0.131, 1.4, 0.022, 0.014, 0.011, 1],
      ],
      [
        [21, 60, 0.019, 0.008, 0.006],
        [31, 42, 0.0235, 0.0105, 0.008],
        [45, 24, 0.0205, 0.009, 0.007],
        [56, 9, 0.019, 0.002, 0.003],
      ],
      flickB(158, 1.382, 0.034, 0.146, 0.018, 0.0),
      flickB(196, 1.374, 0.036, 0.147, 0.02, 0.0),
    ],
    // loose curls, most of them on the left
    curls: [
      { at: [0.128, 1.445, 0.014], r: 0.015, w: 0.0155, drop: 0.118, out: 0.022, turns: 1.35, from: 0.6 },
      { at: [0.136, 1.45, -0.026], r: 0.017, w: 0.0165, drop: 0.105, out: 0.036, turns: 1.3, from: 2.4 },
      { at: [0.126, 1.43, -0.07], r: 0.016, w: 0.0165, drop: 0.112, out: 0.03, turns: -1.25, from: 0.2 },
      { at: [-0.13, 1.42, -0.012], r: 0.012, w: 0.0155, drop: 0.092, out: 0.012, turns: -0.9, from: 2 },
      { at: [-0.124, 1.42, -0.062], r: 0.012, w: 0.016, drop: 0.1, out: 0.02, turns: 0.9, from: 3 },
    ],
    shine: [
      [0, 0.12, 0.55, 0.32],
      [2, 0.2, 0.7, 0.3],
      [3, 0.12, 0.55, 0.32],
      [5, 0.1, 0.5, 0.3],
    ],
    tint: (x, y, z) => 0.8 * smooth(1.44, 1.33, y + 0.02 * Math.sin(Math.atan2(x, z) * 7)),
  });
// ---- mop: short, thick and tousled in loose waves that lie close, a few of them down on the forehead
/** a curl that lies on the head: from [azimuth, height] down, swinging from side to side. a: how far it swings, w: how broad, up: how it stands off */
const kink = ([az, el], [az2, el2], a, w, up, phase = 1) =>
  [0, 0.2, 0.4, 0.6, 0.8, 1].map((t, i) => [
    az + (az2 - az) * t + a * [0, 1, 0.1, -1, 0.1, 0.9][i] * phase,
    el + (el2 - el) * t,
    [0.016, 0.034, 0.04, 0.038, 0.033, 0.028][i] + up,
    w * [0.6, 0.95, 1.05, 1, 0.8, 0.12][i],
    0.62 * w * [0.7, 1, 1.05, 1, 0.85, 0.25][i],
  ]);
const mop = cut('mop', {
  nape: true,
  edge: [
    [-180, 1.366],
    [-160, 1.364],
    [-140, 1.374],
    [-122, 1.4],
    [-111, 1.44],
    [-100, 1.464],
    [-88, 1.45],
    [-78, 1.428],
    [-70, 1.424],
    [-62, 1.462],
    [-52, 1.503],
    [-38, 1.526],
    [-18, 1.54],
    [0, 1.545],
    [18, 1.541],
    [36, 1.528],
    [50, 1.504],
    [61, 1.462],
    [70, 1.424],
    [78, 1.428],
    [88, 1.45],
    [100, 1.464],
    [111, 1.44],
    [122, 1.4],
    [140, 1.374],
    [160, 1.363],
    [180, 1.366],
  ],
  locks: [
    // over the forehead, none of them alike
    kink([34, 60], [31, 12], 10, 0.021, 0, 1),
    kink([12, 58], [3, 7], 10, 0.0225, 0.001, -1),
    kink([-12, 58], [-20, 13], 10, 0.021, 0, 1),
    kink([-34, 58], [-42, 3], 10, 0.022, 0.001, -1),
    // the temples, and close over the tops of the ears
    kink([-56, 54], [-63, 6], 8, 0.0225, -0.003, 1),
    kink([-82, 50], [-86, 2], 7, 0.024, -0.005, -1),
    kink([-106, 48], [-109, -2], 7, 0.024, -0.007, 1),
    kink([56, 54], [60, 7], 8, 0.0225, -0.003, -1),
    kink([82, 50], [84, 2], 7, 0.024, -0.005, 1),
    kink([106, 48], [108, -2], 7, 0.024, -0.007, -1),
    // the back
    kink([-134, 46], [-136, -12], 8, 0.0235, -0.006, -1),
    kink([-162, 46], [-163, -18], 8, 0.0235, -0.007, 1),
    kink([134, 46], [136, -12], 8, 0.0235, -0.006, 1),
    kink([164, 46], [163, -18], 8, 0.0235, -0.007, -1),
  ],
  top: [
    // the crown lies in three broad waves over to the right
    [
      [62, 58, 0.016, 0.024, 0.012],
      [44, 78, 0.029, 0.035, 0.016],
      [-66, 78, 0.032, 0.034, 0.016],
      [-80, 58, 0.03, 0.024, 0.012],
      [-88, 44, 0.026, 0.003, 0.004],
    ],
    [
      [26, 54, 0.02, 0.024, 0.012],
      [-8, 68, 0.031, 0.033, 0.016],
      [-48, 58, 0.03, 0.026, 0.013],
      [-62, 40, 0.026, 0.003, 0.004],
    ],
    [
      [128, 58, 0.016, 0.025, 0.012],
      [176, 74, 0.028, 0.035, 0.016],
      [-126, 60, 0.029, 0.028, 0.014],
      [-112, 40, 0.026, 0.003, 0.004],
    ],
  ],
  shine: [
    [1, 0.25, 0.6, 0.3],
    [3, 0.25, 0.6, 0.3],
    [8, 0.25, 0.6, 0.3],
    [14, 0.3, 0.7, 0.28],
  ],
});
// ---- gust: short, dark and thick, blown across from the left, with big tips that stand up on top and brush the ears
const gust = cut('gust', {
  nape: true,
  edge: [
    [-180, 1.366],
    [-160, 1.364],
    [-140, 1.374],
    [-122, 1.4],
    [-111, 1.44],
    [-100, 1.464],
    [-88, 1.45],
    [-78, 1.428],
    [-70, 1.424],
    [-62, 1.462],
    [-52, 1.503],
    [-38, 1.526],
    [-18, 1.54],
    [0, 1.545],
    [18, 1.541],
    [36, 1.528],
    [50, 1.504],
    [61, 1.462],
    [70, 1.424],
    [78, 1.428],
    [88, 1.45],
    [100, 1.464],
    [111, 1.44],
    [122, 1.4],
    [140, 1.374],
    [160, 1.363],
    [180, 1.366],
  ],
  lift: (e, y) => 0.006 + 0.014 * smooth(0, 0.035, e) + 0.022 * smooth(1.54, 1.61, y),
  join: 0.0035,
  lock: { ridge: 0.16, n: 14 },
  locks: [
    // the fringe goes over in three big pieces, each lower than the last, the forehead free under them
    [
      [44, 58, 0.018, 0.015, 0.01],
      [28, 42, 0.036, 0.027, 0.015],
      [2, 32, 0.036, 0.027, 0.015],
      [-22, 25, 0.03, 0.018, 0.012],
      [-38, 19, 0.034, 0.002, 0.003],
    ],
    [
      [8, 58, 0.018, 0.016, 0.01],
      [-16, 44, 0.037, 0.028, 0.0155],
      [-42, 28, 0.034, 0.027, 0.015],
      [-60, 12, 0.029, 0.017, 0.011],
      [-70, 0, 0.034, 0.002, 0.003],
    ],
    // a short one that breaks out over the brow
    [
      [26, 38, 0.014, 0.011, 0.008],
      [13, 29, 0.026, 0.014, 0.0095],
      [-2, 20, 0.0215, 0.01, 0.0075],
      [-13, 12, 0.021, 0.0015, 0.003],
    ],
    // the left side is pushed back from the temple
    [
      [38, 46, 0.018, 0.015, 0.01],
      [58, 32, 0.031, 0.026, 0.0145],
      [78, 16, 0.029, 0.025, 0.014],
      [96, 4, 0.028, 0.015, 0.01],
      [110, 0, 0.038, 0.002, 0.003],
    ],
    // tufts over the ears
    [
      [-66, 34, 0.014, 0.018, 0.01],
      [-80, 16, 0.03, 0.026, 0.015],
      [-88, 0, 0.028, 0.018, 0.012],
      [-96, -9, 0.037, 0.002, 0.003],
    ],
    [
      [-104, 30, 0.014, 0.02, 0.011],
      [-118, 10, 0.028, 0.027, 0.0145],
      [-128, -8, 0.026, 0.017, 0.011],
      [-134, -20, 0.036, 0.002, 0.003],
    ],
    [
      [104, 30, 0.014, 0.02, 0.011],
      [120, 11, 0.028, 0.027, 0.0145],
      [131, -8, 0.026, 0.016, 0.011],
      [139, -18, 0.036, 0.002, 0.003],
    ],
    // the back
    [
      [0.05, 1.5, -0.125, 0.027, 0.011, 1],
      [0.046, 1.43, -0.122, 0.031, 0.015, 1],
      [0.03, 1.385, -0.092, 0.022, 0.012, 1],
      [0.034, 1.35, -0.088, 0.002, 0.003, 1],
    ],
    [
      [-0.03, 1.5, -0.133, 0.03, 0.011, 1],
      [-0.034, 1.43, -0.128, 0.033, 0.015, 1],
      [-0.03, 1.378, -0.094, 0.022, 0.012, 1],
      [-0.046, 1.345, -0.092, 0.002, 0.003, 1],
    ],
  ],
  top: [
    // the crown stands up and falls over to the right
    [
      [62, 64, 0.02, 0.022, 0.013],
      [40, 82, 0.05, 0.034, 0.019],
      [-70, 76, 0.056, 0.03, 0.017],
      [-78, 58, 0.066, 0.002, 0.004],
    ],
    [
      [20, 60, 0.03, 0.022, 0.013],
      [-20, 72, 0.056, 0.032, 0.018],
      [-54, 60, 0.056, 0.026, 0.015],
      [-66, 44, 0.062, 0.002, 0.004],
    ],
    [
      [130, 62, 0.02, 0.024, 0.013],
      [180, 76, 0.048, 0.034, 0.018],
      [-122, 62, 0.05, 0.028, 0.016],
      [-110, 44, 0.058, 0.002, 0.004],
    ],
  ],
  shine: [
    [0, 0.2, 0.7, 0.3],
    [1, 0.2, 0.62, 0.3],
    [3, 0.2, 0.6, 0.3],
    [10, 0.3, 0.75, 0.26],
  ],
});
// ---- comb: an older head of silver, thin at the temples, combed straight back and a little long over the collar
const comb = cut('comb', {
  nape: true,
  edge: [
    [-180, 1.345],
    [-160, 1.342],
    [-140, 1.352],
    [-124, 1.388],
    [-112, 1.434],
    [-100, 1.462],
    [-88, 1.452],
    [-78, 1.434],
    [-70, 1.436],
    [-62, 1.488],
    [-54, 1.53],
    [-44, 1.566],
    [-30, 1.572],
    [-16, 1.56],
    [0, 1.556],
    [16, 1.562],
    [30, 1.576],
    [44, 1.57],
    [54, 1.532],
    [62, 1.488],
    [70, 1.436],
    [78, 1.434],
    [88, 1.452],
    [100, 1.462],
    [112, 1.434],
    [124, 1.388],
    [140, 1.352],
    [160, 1.342],
    [180, 1.345],
  ],
  lift: (e, y) => 0.0045 + 0.009 * smooth(0, 0.04, e) + 0.008 * smooth(1.56, 1.61, y),
  join: 0.0035,
  melt: 0.007,
  lock: { ridge: 0.14, n: 14 },
  locks: [
    // the temples, back over the ears
    ...[1, -1].flatMap((s) => [
      [
        [s * 56, 32, 0.006, 0.014, 0.008],
        [s * 78, 24, 0.0185, 0.024, 0.0125],
        [s * 104, 10, 0.021, 0.025, 0.013],
        [s * 126, -6, 0.021, 0.018, 0.011],
        [s * 140, -18 - s * 3, 0.03, 0.002, 0.003],
      ],
      [
        [s * 68, 12, 0.006, 0.012, 0.008],
        [s * 80, 6, 0.0165, 0.017, 0.0105],
        [s * 94, 3, 0.0225, 0.014, 0.01],
        [s * 108, -3, 0.029, 0.002, 0.003],
      ],
    ]),
    // over the collar
    [
      [0.052, 1.47, -0.114, 0.026, 0.01, 1],
      [0.05, 1.41, -0.103, 0.03, 0.013, 1],
      [0.04, 1.362, -0.08, 0.022, 0.012, 1],
      [0.05, 1.326, -0.09, 0.002, 0.003, 1],
    ],
    [
      [-0.02, 1.47, -0.128, 0.03, 0.01, 1],
      [-0.024, 1.41, -0.112, 0.033, 0.013, 1],
      [-0.022, 1.358, -0.085, 0.024, 0.012, 1],
      [-0.036, 1.322, -0.096, 0.002, 0.003, 1],
    ],
  ],
  top: [
    // combed back from the forehead in a few long sweeps, one of them loose
    [
      [2, 40, 0.008, 0.02, 0.01],
      [0.004, 1.612, 0.062, 0.032, 0.012, 1],
      [0.002, 1.637, 0.0, 0.038, 0.013, 1],
      [-0.004, 1.612, -0.082, 0.026, 0.013, 1],
      [-0.012, 1.56, -0.125, 0.002, 0.003, 1],
    ],
    [
      [-24, 43, 0.006, 0.015, 0.009],
      [-0.042, 1.602, 0.05, 0.025, 0.0115, 1],
      [-0.058, 1.617, -0.005, 0.031, 0.012, 1],
      [-0.052, 1.592, -0.085, 0.022, 0.012, 1],
      [-0.048, 1.54, -0.122, 0.002, 0.003, 1],
    ],
    [
      [26, 44, 0.006, 0.015, 0.009],
      [0.046, 1.6, 0.048, 0.025, 0.0115, 1],
      [0.062, 1.614, -0.008, 0.031, 0.012, 1],
      [0.057, 1.585, -0.088, 0.022, 0.012, 1],
      [0.05, 1.535, -0.122, 0.002, 0.003, 1],
    ],
  ],
  shine: [
    [6, 0.1, 0.62, 0.34],
    [7, 0.1, 0.55, 0.3],
    [8, 0.1, 0.55, 0.3],
    [0, 0.25, 0.65, 0.28],
    [2, 0.25, 0.65, 0.28],
  ],
});
// ---- lob: to the collarbone, blow-dried: lifted at the parting, off the forehead in one big wave each way, the ends turned under
const LPART = (z) => 0.03 - 0.1 * Math.max(0, 0.02 - z),
  lob = mane('lob', {
    part: 0.03,
    crown: egg([-0.004, 1.546, -0.022], [0.118, 0.126, 0.13]),
    lift: (y, x, z) => 0.0135 + 0.017 * smooth(1.52, 1.6, y) * smooth(-0.13, 0, z),
    valley: (x, y, z) =>
      Math.min(
        0.0085 - Math.abs(x - LPART(z)) * 1.3,
        y - 1.47,
        0.0055 * smooth(-0.075, -0.02, z) - (0.026 - skullOnly(x, y, z)),
      ),
    floor: (x, z) => {
      const a = Math.atan2(x, z + 0.012);
      return 1.262 - 0.012 * smooth(0.2, -0.6, Math.cos(a)) + 0.007 * Math.sin(a * 4 + 1.1) + 0.004 * Math.sin(a * 7);
    },
    window: [
      [1.592, 0.001, 0.02],
      [1.58, 0.036, 0.02],
      [1.555, 0.062, 0.018],
      [1.52, 0.079, 0.014],
      [1.47, 0.0875, 0.016],
      [1.42, 0.0845, 0.018],
      [1.36, 0.077, 0.016],
      [1.3, 0.066, 0.014],
      [1.22, 0.058, 0.01],
    ],
    bell: [
      [1.22, 0.07, 0.112, 0.128],
      [1.255, 0.082, 0.128, 0.148],
      [1.3, 0.09, 0.14, 0.158],
      [1.36, 0.086, 0.142, 0.151],
      [1.44, 0.084, 0.14, 0.141],
      [1.51, 0.084, 0.133, 0.128],
      [1.56, 0.07, 0.11, 0.104],
      [1.59, 0.044, 0.072, 0.064],
      [1.61, 0.02, 0.035, 0.03],
    ],
    sheets: [],
    join: 0.004,
    lock: { ridge: 0.13, n: 14 },
    locks: [
      // the big wave: up from the parting, over the right temple, back to the jaw and in under it
      [
        [20, 68, 0.022, 0.014, 0.009],
        [-8, 54, 0.037, 0.026, 0.014],
        [-42, 36, 0.034, 0.029, 0.0145],
        [-68, 10, 0.027, 0.026, 0.0135],
        [-0.124, 1.41, 0.042, 0.024, 0.0135, 1],
        [-0.137, 1.33, 0.046, 0.026, 0.0145, 1],
        [-0.117, 1.262, 0.054, 0.013, 0.01, 1],
        [-0.095, 1.245, 0.056, 0.003, 0.005, 1],
      ],
      // and the smaller one the other way
      [
        [24, 68, 0.022, 0.013, 0.009],
        [44, 52, 0.035, 0.023, 0.013],
        [66, 28, 0.03, 0.025, 0.0135],
        [78, 0, 0.026, 0.022, 0.0125],
        [0.128, 1.39, 0.034, 0.022, 0.013, 1],
        [0.139, 1.32, 0.04, 0.024, 0.0145, 1],
        [0.12, 1.255, 0.05, 0.012, 0.01, 1],
        [0.1, 1.238, 0.053, 0.003, 0.005, 1],
      ],
      // behind them
      ...[1, -1].map((s) => [
        [s * 98, 52, 0.026, 0.026, 0.012],
        [s * 104, 14, 0.03, 0.032, 0.0135],
        [s * 0.146, 1.38, -0.045, 0.034, 0.015, 1],
        [s * 0.154, 1.31, -0.045, 0.034, 0.016, 1],
        [s * 0.128, 1.248 + s * 0.006, -0.036, 0.004, 0.006, 1],
      ]),
    ],
    shine: [
      [0, 0.14, 0.42, 0.3],
      [0, 0.56, 0.76, 0.3],
      [1, 0.14, 0.42, 0.3],
      [2, 0.16, 0.55, 0.26],
      [3, 0.16, 0.55, 0.26],
    ],
    tint: (x, y, z) => 0.6 * smooth(1.4, 1.26, y + 0.02 * Math.sin(Math.atan2(x, z) * 7)),
  });
export { cut, mane };
// ---- fringe: thick, straight and dark, grown out on top and let fall: long loose pieces over the forehead down to the brows, parted a
// little off the middle so that a bit of forehead shows. Short over the ears and at the back
const fringe = cut('fringe', {
  nape: true,
  edge: [
    [-180, 1.372],
    [-160, 1.368],
    [-140, 1.382],
    [-122, 1.408],
    [-111, 1.45],
    [-100, 1.472],
    [-88, 1.452],
    [-78, 1.428],
    [-68, 1.428],
    [-58, 1.47],
    [-46, 1.5],
    [-34, 1.492],
    [-27, 1.512],
    [-18, 1.497],
    [-9, 1.518],
    [0, 1.508],
    [8, 1.536],
    [14, 1.55],
    [22, 1.516],
    [30, 1.503],
    [38, 1.512],
    [48, 1.497],
    [58, 1.474],
    [68, 1.428],
    [78, 1.428],
    [88, 1.452],
    [100, 1.472],
    [111, 1.45],
    [122, 1.408],
    [140, 1.382],
    [160, 1.367],
    [180, 1.372],
  ],
  lift: (e, y) => 0.007 + 0.015 * smooth(0, 0.03, e) + 0.017 * smooth(1.53, 1.6, y),
  join: 0.0035,
  lock: { ridge: 0.14, n: 14 },
  locks: [
    // the fringe, from the parting outwards, each piece its own length
    [
      [18, 66, 0.022, 0.019, 0.012],
      [10, 44, 0.032, 0.027, 0.015],
      [0, 24, 0.03, 0.023, 0.013],
      [-6, 2, 0.026, 0.0015, 0.003],
    ],
    [
      [8, 70, 0.022, 0.021, 0.012],
      [-16, 48, 0.036, 0.029, 0.016],
      [-24, 26, 0.033, 0.027, 0.014],
      [-28, 1, 0.028, 0.0015, 0.003],
    ],
    [
      [-12, 70, 0.022, 0.021, 0.012],
      [-40, 44, 0.033, 0.029, 0.015],
      [-48, 20, 0.031, 0.025, 0.013],
      [-52, -5, 0.029, 0.0015, 0.003],
    ],
    [
      [26, 66, 0.022, 0.019, 0.012],
      [28, 42, 0.034, 0.025, 0.014],
      [30, 22, 0.032, 0.021, 0.012],
      [24, 4, 0.027, 0.0015, 0.003],
    ],
    [
      [30, 70, 0.022, 0.02, 0.012],
      [46, 44, 0.034, 0.028, 0.015],
      [52, 20, 0.031, 0.023, 0.013],
      [54, -4, 0.028, 0.0015, 0.003],
    ],
    // before the ears
    ...[1, -1].map((s) => [
      [s * 62, 48, 0.016, 0.02, 0.011],
      [s * 72, 22, 0.024, 0.022, 0.012],
      [s * 75, 0, 0.022, 0.015, 0.01],
      [s * 76, -14, 0.02, 0.0015, 0.003],
    ]),
    // behind them, and down to the nape
    ...[1, -1].map((s) => [
      [s * 106, 44, 0.016, 0.022, 0.012],
      [s * 116, 14, 0.026, 0.028, 0.014],
      [s * 126, -10, 0.024, 0.018, 0.011],
      [s * 130, -25, 0.02, 0.002, 0.003],
    ]),
    ...[0.042, -0.038].map((x) => [
      [x, 1.52, -0.128, 0.03, 0.011, 1],
      [x * 1.05, 1.45, -0.13, 0.033, 0.015, 1],
      [x * 0.9, 1.39, -0.104, 0.024, 0.012, 1],
      [x * 1.2, 1.35, -0.09, 0.002, 0.003, 1],
    ]),
  ],
  top: [
    // the crown: everything comes forward from a whorl at the back
    [
      [150, 68, 0.018, 0.022, 0.012],
      [90, 80, 0.034, 0.034, 0.018],
      [30, 68, 0.038, 0.032, 0.016],
      [16, 46, 0.028, 0.003, 0.004],
    ],
    [
      [-150, 68, 0.018, 0.022, 0.012],
      [-100, 78, 0.036, 0.034, 0.018],
      [-36, 64, 0.04, 0.034, 0.017],
      [-24, 42, 0.03, 0.003, 0.004],
    ],
    [
      [-170, 66, 0.018, 0.024, 0.013],
      [-20, 88, 0.038, 0.036, 0.019],
      [0, 62, 0.038, 0.028, 0.015],
      [-2, 44, 0.03, 0.003, 0.004],
    ],
    [
      [130, 60, 0.018, 0.024, 0.013],
      [80, 58, 0.032, 0.03, 0.016],
      [52, 46, 0.03, 0.02, 0.012],
      [44, 30, 0.026, 0.003, 0.004],
    ],
    [
      [-130, 58, 0.018, 0.024, 0.013],
      [-80, 58, 0.033, 0.03, 0.016],
      [-58, 42, 0.03, 0.022, 0.012],
      [-52, 26, 0.026, 0.003, 0.004],
    ],
  ],
  shine: [
    [0, 0.15, 0.6, 0.28],
    [1, 0.15, 0.62, 0.3],
    [3, 0.15, 0.6, 0.26],
    [4, 0.15, 0.62, 0.28],
  ],
});
// ---- honey: long, mostly straight with a loose bend at the ends, a parting a little off the middle, swept off the forehead to both
// sides. Its roots are darker: that is the area 'root'
const HPART = (z) => 0.018 - 0.05 * Math.max(0, 0.02 - z),
  honey = mane('honey', {
    thick: 'knit',
    gap: 0.013,
    part: 0.018,
    lift: (y, x, z) => 0.01 + 0.017 * smooth(1.51, 1.6, y) * smooth(-0.14, 0, z),
    crown: egg([0.002, 1.53, -0.02], [0.114, 0.114, 0.122]),
    valley: (x, y, z) => {
      const deep = 0.008 * smooth(-0.075, -0.02, z);
      return Math.min(0.009 - Math.abs(x - HPART(z)) * 1.3, y - 1.47, deep - (0.024 - skullOnly(x, y, z)));
    },
    window: [
      [1.602, 0.001, 0.02],
      [1.588, 0.028, 0.02],
      [1.563, 0.056, 0.02],
      [1.525, 0.075, 0.02],
      [1.47, 0.085, 0.022],
      [1.42, 0.084, 0.022],
      [1.36, 0.078, 0.012],
      [1.28, 0.07, 0.0],
      [1.18, 0.062, -0.01],
    ],
    bell: [
      [1.12, 0.074, 0.122, 0.132],
      [1.2, 0.076, 0.132, 0.14],
      [1.3, 0.076, 0.128, 0.13],
      [1.4, 0.08, 0.134, 0.128],
      [1.47, 0.086, 0.136, 0.124],
      [1.525, 0.088, 0.128, 0.118],
      [1.56, 0.078, 0.112, 0.102],
      [1.59, 0.05, 0.076, 0.07],
      [1.606, 0.025, 0.042, 0.038],
    ],
    sheets: [
      ...[1, -1].map((s) => {
        const a = [
            [1.3, 0.052],
            [1.2, 0.056],
            [1.1, 0.048],
            [0.95, 0.052],
          ],
          b = [
            [1.3, 0.102],
            [1.2, 0.118],
            [1.1, 0.114],
            [0.95, 0.112],
          ],
          f = (l) => l.map(([y, x]) => [y, s * x]);
        return {
          side: 1,
          left: s > 0 ? a : f(b),
          right: s > 0 ? b : f(a),
          hem: tips(
            (s > 0
              ? [
                  [0.066, 1.03, 0.03],
                  [0.096, 1.05, 0.026],
                ]
              : [
                  [0.07, 1.045, 0.032],
                  [0.1, 1.022, 0.028],
                ]
            ).map(([x, y, w]) => [s * x, y, w]),
          ),
          thick: 0.018,
        };
      }),
      {
        side: -1,
        left: [
          [1.3, -0.095],
          [1.2, -0.112],
          [1.1, -0.11],
          [0.9, -0.108],
        ],
        right: [
          [1.3, 0.095],
          [1.2, 0.112],
          [1.1, 0.11],
          [0.9, 0.108],
        ],
        hem: tips([
          [-0.082, 1.02, 0.04],
          [-0.02, 0.985, 0.05],
          [0.04, 1.0, 0.04],
          [0.09, 1.025, 0.035],
        ]),
        thick: 0.022,
      },
    ],
    join: 0.004,
    lock: { ridge: 0.12, n: 14 },
    locks: [
      // off the parting and back past the cheek, then over the front of the shoulder
      ...[1, -1].map((s) => [
        [s > 0 ? 15 : 1, 68, 0.016, 0.014, 0.008],
        [s * 40, 50, 0.019, 0.025, 0.012],
        [s * 66, 24, 0.019, 0.024, 0.011],
        [s * 75, -2, 0.02, 0.021, 0.01],
        [s * 0.108, 1.39, 0.038, 0.021, 0.011, 1],
        [s * 0.112, 1.31, 0.034, 0.019, 0.01, 1],
        [s * 0.1, 1.25, 0.044, 0.01, 0.008, 1],
      ]),
      ...[1, -1].map((s) => [
        [s * 92, 70, 0.012, 0.018, 0.009],
        [s * 100, 40, 0.017, 0.028, 0.012],
        [s * 105, 6, 0.019, 0.026, 0.011],
        [s * 0.128, 1.37, -0.046, 0.024, 0.011, 1],
        [s * 0.138, 1.29, -0.044, 0.022, 0.01, 1],
        [s * 0.13, 1.23, -0.048, 0.012, 0.008, 1],
      ]),
      ...[0.04, -0.045].map((x) => [
        [x * 0.8, 1.575, -0.098, 0.02, 0.007, 1],
        [x, 1.49, -0.138, 0.027, 0.009, 1],
        [x * 1.3, 1.38, -0.142, 0.028, 0.009, 1],
        [x * 1.2, 1.28, -0.152, 0.018, 0.007, 1],
      ]),
    ],
    areas: [
      // darker where it grows out: along the parting and over the top, running down in uneven points
      {
        id: 'root',
        f: (x, y, z) =>
          1.578 -
          0.55 * Math.abs(x - HPART(z)) * smooth(0.02, 0.09, z) -
          0.05 * smooth(0.03, -0.09, z) +
          0.007 * Math.sin(Math.atan2(x, z + 0.012) * 11) -
          y,
      },
    ],
    shine: [
      [0, 0.14, 0.62, 0.4],
      [1, 0.14, 0.62, 0.4],
      [2, 0.2, 0.75, 0.34],
      [3, 0.2, 0.75, 0.34],
      [4, 0.2, 0.7, 0.28],
      [5, 0.2, 0.7, 0.28],
    ],
    flat: 0.68,
  });
export const hairs = [
  chop,
  waves,
  curtainHair,
  sleek,
  loose,
  drape,
  shag,
  bob,
  tot,
  gust,
  mop,
  comb,
  lob,
  flow,
  fuzz,
  fringe,
  honey,
];
