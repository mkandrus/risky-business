// What the trains, the stations and the baggage hall look like: pieces for the kit of map/ (map/shape.js is the clay). No three.js in here.
// What a ball touches comes from the lists in lines.js and hall.js ('bones' below) and never changes with the paint; everything else is only drawn.
import { KIT } from '../map/kit.js';
import { tone, mix, dice } from '../map/shape.js';
import { CITIES } from './cities.js';
import { size, furniture } from './plan.js';
import { solid } from './box.js';
const { PI, sin, cos, min, max, abs } = Math,
  CREAM = '#fff1d6',
  INK = '#2b2547',
  STEEL = '#b9c0d0',
  DARK = '#3a3364',
  LAMP = '#ffe9b8';
const P = (c, o) => ({ m: 'prop', c, s: null, ...o }),
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  M = (c, o) => ({ m: 'metal', c, s: null, ...o }),
  G = (c, o) => ({ m: 'glow', c, s: null, ...o }),
  K = (c, o) => ({ m: 'mark', c, s: null, ...o });
/** a flat outline with round corners, w wide and h high round 0, 0 */
export const oval = (w, h, r, n = 4) => {
  const l = [];
  for (const [x, y, a] of [
    [w / 2 - r, h / 2 - r, 0],
    [r - w / 2, h / 2 - r, PI / 2],
    [r - w / 2, r - h / 2, PI],
    [w / 2 - r, r - h / 2, 1.5 * PI],
  ])
    for (let i = 0; i <= n; i++) l.push([x + r * cos(a + ((PI / 2) * i) / n), y + r * sin(a + ((PI / 2) * i) / n)]);
  return l;
};
/** a box with round edges, seen along z (or along x, or from above) */
export const soft = (out, [x, y, z], [w, h, d], r, o, along = 'z') => {
  if (along === 'z') out.in(x, y, z, 0, (q) => q.prism(oval(w, h, r), -d / 2, d / 2, o));
  else if (along === 'x') out.in(x, y, z, PI / 2, (q) => q.prism(oval(d, h, r), -w / 2, w / 2, o));
  else {
    const p = oval(w, d, r),
      A = p.map(([a, b]) => [x + a, y + h / 2, z - b]),
      B = p.map(([a, b]) => [x + a, y - h / 2, z - b]);
    out.poly(A, o);
    out.poly([...B].reverse(), o);
    p.forEach((_, i) => {
      const j = (i + 1) % p.length;
      out.poly([B[i], B[j], A[j], A[i]], o);
    });
  }
};
/** paint on the floor: [[x, z], ...] */
const onFloor = (out, pts, c, y = 0.005) =>
  out.poly(
    pts.map(([x, z]) => [x, y, z]),
    K(c, { two: 1 }),
  );
const strip = (out, x0, x1, z0, z1, c, y) =>
  onFloor(
    out,
    [
      [x0, z1],
      [x1, z1],
      [x1, z0],
      [x0, z0],
    ],
    c,
    y,
  );
/** something flat on a wall. face: which way it looks, as a turn about y (0: +z). x, y: its middle, along the wall and up */
const onWall = (out, [px, py, pz], face, fn) => out.in(px, py, pz, face, fn);

// ---------- how each line is dressed ----------
export const STYLE = {
  valparaiso: {
    low: '#1f8a6d', high: '#fff1d6', stripe: '#f2552c', trim: '#e8dfca', in_low: '#2f9c7e', in_high: '#ffe9c4', ceil: '#fff3dc', floor: '#a8643c', floor2: '#925231',
    seat: '#c23b34', seat2: '#e2553a', pole: '#d8dbe4', door: '#1f8a6d',
    sky: 'gold', light: { sun: [-62, 38] },
    wall: '#e8447a', wall2: '#ffc24a', ground: '#b9a08e', ground2: '#a88d7d', roof: '#3f7fa8', beam: '#fff1d6', accent: '#f2552c', lost: 'Objetos perdidos', out: 'Salida',
  },
  bangkok: {
    low: '#f3f1f4', high: '#ffffff', stripe: '#2f5fc4', trim: '#d6dae6', in_low: '#e9edf4', in_high: '#ffffff', ceil: '#f6f8ff', floor: '#6f7fa6', floor2: '#7f90b8',
    seat: '#ff9a2e', seat2: '#ffb14e', pole: '#ffd23f', door: '#eceff5',
    sky: 'gold', light: { sun: [-66, 30], depth: 0.75 },
    wall: '#dfe6ee', wall2: '#cfd8e6', ground: '#b4b8c6', ground2: '#a5a9ba', roof: '#eef2f8', beam: '#2f5fc4', accent: '#2f9c6e', lost: 'ของหาย · Lost property', out: 'ทางออก · Way out',
  },
  perugia: {
    low: '#c8322c', high: '#eceae6', stripe: '#8d1f2a', trim: '#cfd2da', in_low: '#d23f36', in_high: '#f4f1ea', ceil: '#faf7f0', floor: '#5a5f73', floor2: '#686d82',
    seat: '#aeb6c6', seat2: '#c5ccd8', pole: '#e8ebf0', door: '#c8322c',
    sky: 'noon', light: { sun: [-60, 40] },
    wall: '#d8c9ae', wall2: '#c9b798', ground: '#c4bba9', ground2: '#b4aa97', roof: '#c8322c', beam: '#8d1f2a', accent: '#c8322c', lost: 'Oggetti smarriti', out: 'Uscita',
  },
};
const T = 0.09,
  GAP = 0.13,
  DEEP = 6.2,
  DOOR = 2.35;

// ---------- small things ----------
/** one of the hanging loops you hold on to. Too high for a ball that is any trouble, and it would only swing */
const strap = (out, x, y, z, c) => {
  out.box([x, y - 0.09, z], [0.035, 0.18, 0.012], P('#4a4f66'));
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI,
      b = ((i + 1) / n) * 2 * PI,
      q = (t) => [x, y - 0.27 + cos(t) * 0.075, z + sin(t) * 0.075];
    out.rod(q(a), q(b), 0.013, P(c, { seg: 5, open: 1 }));
  }
};
const lamp = (out, x, y, z, r = 0.17) => {
  out.lathe([x, y, z], [[r + 0.04, 0], [r + 0.04, -0.03], [r, -0.05]].reverse(), M('#e0d6bf', { seg: 16 }));
  out.lathe([x, y, z], [[0, -0.12], [r * 0.7, -0.1], [r, -0.05]], G(LAMP, { seg: 16 }));
};
const plant = (out, x, z, h = 0.9, c = '#2f8f5f') => {
  out.lathe([x, 0, z], [[0, 0], [0.17, 0], [0.23, 0.36], [0.19, 0.36], [0.17, 0.3], [0, 0.3]], P('#e07a4a', { seg: 14 }));
  const r = dice(x * 7 + z * 3 + 5);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + r() * 0.5,
      l = h * r.in(0.55, 1),
      s = sin(a),
      k = cos(a),
      w = 0.055,
      A = [x + s * 0.04, 0.32, z + k * 0.04],
      B = [x + s * l * 0.28, 0.32 + l * 0.72, z + k * l * 0.28],
      C = [x + s * l * 0.62, 0.32 + l * 0.86, z + k * l * 0.62],
      g = r() < 0.4 ? tone(c, 0.2) : r() < 0.5 ? tone(c, -0.15) : c;
    out.poly([[A[0] + k * w * 0.4, A[1], A[2] - s * w * 0.4], [B[0] + k * w, B[1], B[2] - s * w], [B[0] - k * w, B[1], B[2] + s * w], [A[0] - k * w * 0.4, A[1], A[2] + s * w * 0.4]], P(g, { two: 1 }));
    out.poly([[B[0] + k * w, B[1], B[2] - s * w], C, [B[0] - k * w, B[1], B[2] + s * w]], P(tone(g, 0.12), { two: 1 }));
  }
};
/** suitcase number n, round its own middle: a, h, b are half sizes along, up and across, as in hall.js */
const CASE = [
  { c: '#1f8a6d', kind: 'ribs' },
  { c: '#e2402f', kind: 'belt' },
  { c: '#3f4bd1', kind: 'duffel' },
  { c: '#ffb53c', kind: 'ribs' },
  { c: '#8a5ac8', kind: 'dots' },
];
const suitcase = (out, [a, h, b], n) => {
  const { c, kind } = CASE[n % CASE.length],
    d = tone(c, -0.3),
    l = tone(c, 0.25);
  if (kind === 'duffel') {
    out.in(0, 0, 0, PI / 2, (q) => q.prism(oval(b * 2, h * 2, h * 0.9, 6), -a, a, P(c, { smooth: 1 })));
    for (const s of [-1, 1]) {
      out.in(0, 0, 0, PI / 2, (q) => q.prism(oval(b * 2 + 0.012, h * 2 + 0.012, h * 0.9, 6), s * a * 0.45 - 0.025, s * a * 0.45 + 0.025, P(l, { smooth: 1 })));
      out.tube([[-a * 0.45, h * 0.7, s * b * 0.6], [-a * 0.25, h + 0.05, s * 0.02], [a * 0.25, h + 0.05, s * 0.02], [a * 0.45, h * 0.7, s * b * 0.6]], 0.012, P(l));
    }
    return;
  }
  soft(out, [0, 0, 0], [a * 2, h * 2, b * 2 - 0.02], 0.06, P(c, { rim: d }));
  /* the shut line all round, the corners, four little wheels */
  soft(out, [0, 0, 0], [a * 2 + 0.008, h * 2 + 0.008, 0.02], 0.062, P(INK));
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) out.box([x * (a - 0.045), y * (h - 0.045), z * (b - 0.005)], [0.07, 0.07, 0.012], M('#e8dcc0'));
  for (const y of [-1, 1]) for (const z of [-1, 1]) out.rod([a - 0.002, y * h * 0.72, z * b * 0.6 - 0.02], [a - 0.002, y * h * 0.72, z * b * 0.6 + 0.02], 0.022, P(INK, { seg: 8 }));
  out.tube([[-a * 0.33, h - 0.005, 0], [-a * 0.3, h + 0.035, 0], [a * 0.3, h + 0.035, 0], [a * 0.33, h - 0.005, 0]], 0.014, P(INK));
  for (const f of [0, PI])
    out.in(0, 0, 0, f, (q) => {
      const z = b - 0.008;
      if (kind === 'ribs') for (let i = -2; i <= 2; i++) q.box([i * a * 0.34, 0, z], [a * 0.1, h * 1.5, 0.014], P(l));
      if (kind === 'belt') for (const x of [-0.5, 0.5]) q.box([x * a, 0, z], [0.05, h * 2, 0.014], P('#fff1d6')), q.box([x * a, h * 0.25, z + 0.006], [0.075, 0.06, 0.012], M('#ffd56b'));
      if (kind === 'dots') for (const [x, y] of [[-0.55, 0.4], [0.05, 0.5], [0.6, 0.25], [-0.25, -0.1], [0.35, -0.35], [-0.6, -0.5]]) q.lathe([x * a, y * h, z], [[0.045, 0], [0, 0.004]], K('#ffe3a0', { tilt: [0, PI / 2, 0], seg: 12 }));
      /* where it has been, and its tag */
      if (kind !== 'dots') q.box([a * 0.05, -h * 0.4, z + 0.004], [0.12, 0.08, 0.004], K(n % 2 ? '#8fe3cf' : '#ff9cc6'));
      if (n === 0) q.box([-a * 0.2, -h * 0.15, z + 0.006], [0.09, 0.09, 0.004], K('#ffd56b'));
    });
  out.box([a * 0.28, h - 0.05, b + 0.004], [0.05, 0.13, 0.006], P('#ffffff'));
};
const wheelOf = (out, x, y, z, r, t = 0.022) => {
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI,
      b = ((i + 1) / n) * 2 * PI,
      q = (e, k) => [x, y + cos(e) * k, z + sin(e) * k];
    out.rod(q(a, r - t), q(b, r - t), t, P(INK, { seg: 6, open: 1 }));
    if (i % 2) out.rod([x, y, z], q(a, r - t), 0.004, P('#dfe3ec', { seg: 3, open: 1 }));
  }
  out.rod([x - 0.04, y, z], [x + 0.04, y, z], 0.025, M(STEEL, { seg: 8 }));
};
/** the bicycle nobody owns, in the box c, h of plan.js, along z */
const bicycle = (out, [x, , z], [, , hz]) => {
  const r = 0.33,
    a = z - hz + r + 0.02,
    b = z + hz - r - 0.02,
    y = r,
    c = '#2aa7a0',
    bar = (p, q, w = 0.02) => out.rod(p, q, w, P(c, { seg: 8 }));
  wheelOf(out, x, y, a, r);
  wheelOf(out, x, y, b, r);
  const pedal = [x, y - 0.03, z + 0.02],
    seat = [x, 0.82, z + 0.16],
    head = [x, 0.8, a + 0.2];
  bar(pedal, seat);
  bar(pedal, head);
  bar([x, 0.76, z + 0.14], [x, 0.77, a + 0.19]);
  bar([x, y, b], pedal, 0.013);
  bar([x, y, b], [x, 0.76, z + 0.14], 0.013);
  bar(head, [x, y, a], 0.017);
  out.rod(head, [x, 0.93, a + 0.23], 0.015, M(STEEL));
  out.tube([[x - 0.09, 0.95, a + 0.33], [x - 0.09, 0.95, a + 0.22], [x + 0.09, 0.95, a + 0.22], [x + 0.09, 0.95, a + 0.33]], 0.013, M(STEEL));
  soft(out, [x, 0.87, z + 0.17], [0.13, 0.05, 0.25], 0.024, P('#7a4630'), 'x');
  /* a basket, with somebody's bread in it */
  for (let i = 0; i < 3; i++) out.box([x, 0.66 + i * 0.07, a - 0.02], [0.2, 0.012, 0.2], P('#c98f4c'));
  for (const q of [-1, 1]) for (const e of [-1, 1]) out.box([x + q * 0.095, 0.73, a - 0.02 + e * 0.095], [0.014, 0.16, 0.014], P('#a86f35'));
  out.rod([x, 0.75, a - 0.05], [x + 0.03, 0.95, a + 0.03], 0.035, P('#e0a85c', { seg: 8 }));
  out.rod([x, y - 0.03, z - 0.06], [x, y - 0.03, z + 0.1], 0.07, M(STEEL, { seg: 10 }));
};
const umbrella = (out, x, y, z, c, lean = 0) => {
  out.rod([x, y, z], [x + lean, y + 0.62, z], 0.035, P(c, { r2: 0.012, seg: 8 }));
  out.tube([[x + lean, y + 0.62, z], [x + lean * 1.1, y + 0.7, z], [x + lean * 1.1 + 0.04, y + 0.73, z], [x + lean * 1.1 + 0.08, y + 0.7, z]], 0.011, P('#8a5230', { seg: 6 }));
};

// ---------- the vehicles ----------
/** where the windows end along a side: posts, about 1.45 m apart, away from the doors */
const bays = (a, b) => {
  const n = max(1, Math.round((b - a) / 1.45));
  return Array.from({ length: n }, (_, i) => [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n]);
};
/** one stretch of side wall between two z's. x: its inner face, q: which way is out (1 right, -1 left) */
const panel = (out, S, x, q, z0, z1, H, o = {}) => {
  const L = z1 - z0,
    m = (z0 + z1) / 2,
    t = T,
    X = x + (q * t) / 2,
    y0 = o.sill ?? 1.0,
    y1 = o.head ?? 2.05;
  if (L < 0.02) return;
  /* below: inside one colour, outside another */
  out.box([x + q * 0.02, y0 / 2, m], [0.04, y0, L], P(S.in_low, { skip: q > 0 ? 'X' : 'x' }));
  out.box([x + q * (t - 0.02), y0 / 2 - 0.08, m], [0.04, y0 + 0.16, L], P(S.low));
  out.box([x + q * (t - 0.01), y0 - 0.14, m], [0.03, 0.1, L], P(S.stripe));
  out.box([x + q * 0.02, (y1 + H) / 2, m], [0.04, H - y1, L], P(S.in_high));
  out.box([x + q * (t - 0.02), (y1 + H) / 2, m], [0.04, H - y1, L], P(S.high));
  /* a skirting, and a rail along the sill */
  out.box([x - q * 0.006, 0.07, m], [0.02, 0.14, L], P(tone(S.in_low, -0.35)));
  out.box([x - q * 0.008 + q * 0.03, y0, m], [0.1, 0.035, L], M(S.trim));
  out.box([x + q * 0.025, y1, m], [0.07, 0.035, L], M(S.trim));
  if (o.blind) return void out.box([X, (y0 + y1) / 2, m], [t, y1 - y0, L], P(S.in_high));
  for (const [a, b] of bays(z0, z1)) {
    for (const z of [a, b]) out.box([X, (y0 + y1) / 2, min(z1 - 0.05, max(z0 + 0.05, z))], [t, y1 - y0, 0.1], P(S.in_high));
    /* round corners in the window: four small fillets */
    for (const [z, k] of [[a + 0.05, 1], [b - 0.05, -1]])
      for (const [y, e] of [[y0, 1], [y1, -1]]) {
        const r = 0.13,
          c = [[z, y], [z + k * r, y], [z + k * r * 0.29, y + e * r * 0.29], [z, y + e * r]];
        out.poly(c.map(([p, v]) => [X, v, p]), P(S.in_high, { two: 1 }));
      }
    if (o.curtain && !(o.open && a < o.open.z && b > o.open.z)) {
      /* a short curtain, gathered at both ends */
      for (const [z, k] of [[a + 0.06, 1], [b - 0.06, -1]])
        for (let i = 0; i < 3; i++) out.box([x + q * 0.035, y1 - 0.3 + i * 0.03, z + k * (0.04 + i * 0.055)], [0.018, 0.55 - i * 0.06, 0.05], P(i % 2 ? tone(o.curtain, 0.18) : o.curtain, { m: 'prop' }));
      out.rod([x + q * 0.03, y1 - 0.02, a], [x + q * 0.03, y1 - 0.02, b], 0.009, M('#e8c66a', { seg: 5 }));
    }
  }
};
/** the front or the back. e: -1 the front, which has the driver's window in it, 1 the back */
const end = (out, S, X, L, H, e, o) => {
  const z = (e * L) / 2;
  out.in(0, 0, 0, e < 0 ? 0 : PI, (q) => {
    /* now z is always the front, at -L/2 */
    const Z = -L / 2 - T / 2,
      side = 0.12;
    q.box([0, 0.5, -L / 2 - 0.02], [X * 2, 1, 0.04], P(S.in_low));
    q.box([0, 0.42, -L / 2 - T + 0.02], [X * 2 + 0.16, 1.16, 0.04], P(S.low));
    q.box([0, (2.05 + H) / 2, Z], [X * 2, H - 2.05, T], P(S.in_high));
    q.box([0, 0.86, -L / 2 - T + 0.005], [X * 2 + 0.16, 0.1, 0.03], P(S.stripe));
    for (const x of [-X + side / 2, X - side / 2, ...(o.mid ? [0] : [])]) q.box([x, 1.52, Z], [side, 1.06, T], P(S.in_high));
    q.box([0, 1.0, -L / 2 + 0.02], [X * 2, 0.04, 0.09], M(S.trim));
    q.box([0, 2.05, -L / 2 - 0.01], [X * 2, 0.04, 0.09], M(S.trim));
    for (const x of [-X + 0.35, X - 0.35]) q.lathe([x, 0.45, -L / 2 - T], [[0.14, 0], [0.14, 0.05], [0.1, 0.06]], M(S.trim, { tilt: [0, -PI / 2, 0], seg: 14 })), q.lathe([x, 0.45, -L / 2 - T - 0.03], [[0.1, 0], [0, 0.04]], G(e < 0 ? LAMP : '#ff6a4a', { tilt: [0, -PI / 2, 0], seg: 14 }));
  });
  return z;
};
/** the ceiling with a round edge on both sides, and whatever light hangs in it */
const lid = (out, S, X, L, H) => {
  out.box([0, H + 0.03, 0], [X * 2 + 0.18, 0.06, L + 0.18], P(S.ceil));
  out.box([0, H + 0.1, 0], [X * 2 - 0.3, 0.1, L - 0.2], P(tone(S.high, -0.12)));
  for (const q of [-1, 1]) {
    /* the round corner between wall and ceiling lies inside the wall's own thickness, or a ball would show it up */
    const n = 4,
      r = 0.16;
    for (let i = 0; i < n; i++) {
      const p = (k) => {
          const a = ((PI / 2) * k) / n;
          return [q * (X + 0.004 - r + r * cos(a)), H - r + r * sin(a)];
        },
        [x0, y0] = p(i),
        [x1, y1] = p(i + 1),
        f = [[x0, y0, L / 2], [x1, y1, L / 2], [x1, y1, -L / 2], [x0, y0, -L / 2]];
      out.poly(q > 0 ? f : f.reverse(), P(S.ceil));
    }
  }
};
const DRAW = {
  valparaiso(out, S, C, X, L, H) {
    /* boards, worn in the middle */
    for (let i = 0, n = 14; i < n; i++) strip(out, -X + (i * 2 * X) / n + 0.012, -X + ((i + 1) * 2 * X) / n - 0.012, -L / 2, L / 2, i % 3 === 1 ? S.floor2 : tone(S.floor, i % 2 ? 0.08 : 0), 0.003);
    strip(out, -0.36, 0.5, -L / 2 + 0.5, L / 2 - 1, '#7c5a4c', 0.006);
    for (let z = -L / 2 + 0.7; z < L / 2 - 1; z += 0.2) strip(out, -0.32, 0.46, z, z + 0.05, '#6a4a40', 0.009);
    for (const z of [-3.9, -1.3, 1.3, 3.9]) lamp(out, 0, H + 0.001, z);
    /* the cord for the bell, a rack for somebody's onions, and the driver's corner */
    out.rod([X - 0.05, 2.0, -L / 2 + 0.4], [X - 0.05, 2.0, L / 2 - 0.3], 0.01, P('#f2552c', { seg: 5 }));
    for (const [z0, z1] of [[-2.6, 0.4], [0.9, L / 2 - 0.3]]) {
      for (const [x, y] of [[-X + 0.08, 2.32], [-X + 0.2, 2.3], [-X + 0.32, 2.32]]) out.rod([x, y, z0], [x, y, z1], 0.012, M('#e8c66a', { seg: 5 }));
      for (let z = z0 + 0.1; z < z1; z += 0.9) out.tube([[-X + 0.01, 2.42, z], [-X + 0.05, 2.3, z], [-X + 0.34, 2.31, z], [-X + 0.35, 2.4, z]], 0.012, M('#e8c66a', { seg: 5 }));
    }
    for (const [x, z, c] of [[-X + 0.18, -1.7, '#c9545a'], [-X + 0.2, -1.55, '#b9464f'], [-X + 0.17, -1.42, '#d86a62']]) out.lathe([x, 2.32, z], [[0, 0], [0.05, 0.02], [0.065, 0.06], [0.03, 0.11], [0.008, 0.15]], P(c, { seg: 10 }));
    soft(out, [-X + 0.21, 2.43, 2.6], [0.26, 0.2, 0.5], 0.05, P('#b07a4a'), 'x');
    const z = -L / 2;
    soft(out, [-0.72, 0.93, z + 0.2], [2.0, 0.16, 0.36], 0.05, P('#3a3364'), 'x');
    for (let i = 0; i < 4; i++) out.lathe([-1.35 + i * 0.22, 0.99, z + 0.36], [[0.07, 0], [0.055, 0.02], [0, 0.02]], P(i === 1 ? '#ffd56b' : CREAM, { tilt: [0, PI / 2 - 0.5, 0], seg: 12 }));
    for (let i = 0; i < 16; i++) {
      const p = (k) => {
        const a = (k / 16) * 2 * PI;
        return [-0.95 + cos(a) * 0.27, 0.98 + sin(a) * 0.1, z + 0.55 + sin(a) * 0.24];
      };
      out.rod(p(i), p(i + 1), 0.017, P('#1c1838', { seg: 6, open: 1 }));
      if (i % 5 === 0) out.rod([-0.95, 0.96, z + 0.55], p(i), 0.012, P('#1c1838', { seg: 5 }));
    }
    out.rod([-0.95, 0.96, z + 0.55], [-0.95, 0.6, z + 0.36], 0.03, P('#1c1838'));
    /* pompoms along the windscreen, a mirror as wide as the bus, and a saint who has seen worse */
    for (let i = 0; i < 17; i++) out.ball([-X + 0.18 + i * 0.2, 1.98 - 0.02 * sin(i * 0.8), z + 0.05], 0.036, P(['#f2552c', '#ffd56b', '#ee5a8b', '#8fe3cf'][i % 4], { seg: 8, rings: 5 }));
    soft(out, [-0.5, 2.22, z + 0.1], [1.7, 0.24, 0.04], 0.09, M('#8d96b0'));
    soft(out, [-0.5, 2.22, z + 0.125], [1.62, 0.17, 0.012], 0.07, P('#cfe3f2'));
    out.lathe([0.3, 1.02, z + 0.12], [[0, 0], [0.06, 0], [0.05, 0.08], [0.035, 0.14], [0.03, 0.18], [0.033, 0.21], [0, 0.24]], P('#8fb8ff', { seg: 10 }));
    soft(out, [0.42, 0.85, z + 0.62], [0.24, 0.5, 0.24], 0.04, M('#c9b489'));
    out.box([0.42, 1.105, z + 0.62], [0.12, 0.012, 0.02], P(INK));
  },
  bangkok(out, S, C, X, L, H) {
    strip(out, -X, X, -L / 2, L / 2, S.floor, 0.002);
    const r = dice(41);
    for (let i = 0; i < 260; i++) {
      const x = r.in(-X + 0.1, X - 0.1),
        z = r.in(-L / 2 + 0.1, L / 2 - 0.1),
        s = r.in(0.02, 0.05);
      onFloor(out, [[x - s, z], [x, z + s * 0.7], [x + s, z + s * 0.2], [x + s * 0.2, z - s * 0.7]], r.of([S.floor2, '#93a4cb', '#5f6f97', '#ffc76b']), 0.004);
    }
    strip(out, -0.05, 0.05, -L / 2 + 0.3, L / 2 - 0.3, '#ffd23f', 0.007);
    /* two rows of light, two rows of loops */
    for (const q of [-1, 1]) {
      soft(out, [q * 0.62, H - 0.005, 0], [0.24, 0.03, L - 0.7], 0.014, M('#dfe4ee'));
      out.box([q * 0.62, H - 0.022, 0], [0.17, 0.012, L - 0.9], G('#fffaf0'));
      out.rod([q * 1.12, 2.62, -L / 2 + 0.2], [q * 1.12, 2.62, L / 2 - 0.2], 0.018, M(STEEL, { seg: 8 }));
      for (let z = -L / 2 + 0.7; z < L / 2 - 0.4; z += 0.52) strap(out, q * 1.12, 2.62, z, '#ffb14e');
      for (let z = -L / 2 + 1; z < L / 2; z += 2.72) out.rod([q * 1.12, 2.62, z], [q * 1.12, H, z], 0.014, M(STEEL));
    }
    for (const z of [-L / 2 + 0.03, L / 2 - 0.03]) out.in(0, 0, z, z < 0 ? 0 : PI, (q) => {
      soft(q, [0, 1.28, 0], [1.3, 2.5, 0.05], 0.1, P('#dfe4ee'));
      soft(q, [0, 1.25, 0.012], [1.1, 2.34, 0.05], 0.08, P('#c7cede'));
      soft(q, [0, 1.62, 0.03], [0.62, 0.9, 0.03], 0.1, P('#31406e'));
      q.box([0.44, 1.05, 0.05], [0.03, 0.24, 0.03], M('#ffd23f'));
    });
  },
  perugia(out, S, C, X, L, H) {
    strip(out, -X, X, -L / 2, L / 2, S.floor, 0.002);
    for (let x = -X + 0.15; x < X; x += 0.3) for (let z = -L / 2 + 0.15; z < L / 2; z += 0.3) out.lathe([x, 0, z], [[0.045, 0.004], [0, 0.006]], K(S.floor2, { seg: 8 }));
    /* one ring of light: it is a small room and it does not need two */
    const p = oval(1.7, 3.2, 0.85, 8),
      i0 = oval(1.4, 2.9, 0.7, 8);
    p.forEach((_, i) => {
      const j = (i + 1) % p.length;
      out.poly([[p[i][0], H - 0.012, p[i][1]], [p[j][0], H - 0.012, p[j][1]], [i0[j][0], H - 0.012, i0[j][1]], [i0[i][0], H - 0.012, i0[i][1]]], G('#fff6e0', { two: 1 }));
    });
    /* the loudspeaker The Voice lives in, and its little green light */
    out.lathe([0, H, 0], [[0, -0.09], [0.2, -0.085], [0.26, -0.03], [0.27, 0]], M('#8d96b0', { seg: 20 }));
    for (let a = 0; a < 8; a++) for (const r of [0.07, 0.14]) out.ball([cos(a * 0.785) * r, H - 0.088, sin(a * 0.785) * r], 0.012, P(INK, { seg: 5, rings: 3 }));
    out.ball([0.21, H - 0.07, 0], 0.016, G('#6dff9a', { seg: 6, rings: 4 }));
    for (const q of [-1, 1]) out.in(0, 0, (q * L) / 2, q < 0 ? 0 : PI, (e) => soft(e, [0, 2.6, 0.012], [1.2, 0.42, 0.02], 0.06, P(INK)));
  },
};
const SEATS = {
  valparaiso(out, S, b) {
    const [x, , z] = b.c,
      [hx, , hz] = b.h;
    if (b.s === 'back') {
      soft(out, [x, 0.72, z], [hx * 2, 0.56, 0.06], 0.1, P(S.seat));
      out.tube([[x - hx + 0.06, 0.95, z], [x - hx + 0.1, 1.03, z], [x + hx - 0.1, 1.03, z], [x + hx - 0.06, 0.95, z]], 0.017, M('#e4e6ee', { seg: 6 }));
      for (const f of [-1, 1]) for (let i = -2; i <= 2; i++) out.box([x + i * hx * 0.36, 0.72, z + f * 0.03], [0.012, 0.42, 0.012], P(tone(S.seat, -0.28)));
      return;
    }
    const long = hx > 1;
    out.box([x, 0.17, z + 0.02], [hx * 2 - 0.12, 0.34, hz * 2 - 0.12], P('#6a4a40'));
    const n = long ? 5 : 2;
    for (let i = 0; i < n; i++) {
      const w = (hx * 2) / n;
      soft(out, [x - hx + w * (i + 0.5), 0.41, z], [w - 0.02, 0.15, hz * 2], 0.05, P(i % 2 ? S.seat2 : S.seat), 'x');
    }
    if (long) for (let i = 0; i < n; i++) soft(out, [x - hx + ((hx * 2) / n) * (i + 0.5), 0.73, z + 0.26], [(hx * 2) / n - 0.03, 0.5, 0.05], 0.09, P(i % 2 ? S.seat2 : S.seat));
  },
  bangkok(out, S, b) {
    const [x, , z] = b.c,
      [hx, , hz] = b.h,
      q = Math.sign(x);
    if (b.s === 'glass') {
      out.box([x, 0.8, z], [hx * 2 - 0.02, 1.5, 0.02], { m: 'pane', c: '#9fc8d8', s: null });
      out.tube([[x + q * hx, 1.6, z], [x - q * (hx - 0.06), 1.6, z], [x - q * hx, 1.52, z], [x - q * hx, 0.0, z]], 0.02, M(S.pole, { seg: 8 }));
      return;
    }
    /* bucket seats, seven to a bench. Every other one is a bit lighter, for no reason at all */
    const n = Math.round((hz * 2) / 0.55),
      w = (hz * 2) / n;
    out.box([x + q * 0.08, 0.16, z], [hx * 2 - 0.24, 0.32, hz * 2 - 0.1], P('#5f6a86'));
    for (let i = 0; i < n; i++) {
      const Z = z - hz + w * (i + 0.5),
        c = i % 2 ? S.seat2 : S.seat;
      soft(out, [x, 0.41, Z], [hx * 2, 0.14, w - 0.025], 0.05, P(c), 'z');
      out.box([x, 0.482, Z], [hx * 1.5, 0.004, w - 0.14], P(tone(c, -0.14)));
      soft(out, [x + q * (hx - 0.035), 0.76, Z], [0.07, 0.54, w - 0.03], 0.03, P(c), 'x');
    }
  },
  perugia(out, S, b) {
    const [x, , z] = b.c,
      [hx, , hz] = b.h,
      q = Math.sign(z);
    if (b.s === 'bicycle') return bicycle(out, b.c, b.h);
    soft(out, [x, 0.42, z], [hx * 2, 0.12, hz * 2], 0.05, M(S.seat), 'x');
    for (let i = 0; i < 9; i++) for (const e of [-0.12, 0, 0.12]) out.lathe([x - hx + ((i + 0.5) * hx * 2) / 9, 0.481, z + e], [[0.02, 0], [0, 0.001]], K('#7d869c', { seg: 6 }));
    for (const k of [-0.7, 0.7]) out.box([x + k * hx, 0.18, z + q * 0.06], [0.08, 0.36, 0.3], M('#8d96b0'));
    soft(out, [x, 0.78, z + q * (hz - 0.02)], [hx * 2, 0.36, 0.04], 0.08, M(S.seat2));
  },
};
/** the small thing a custom of the city is about, where lines.js says it is */
const TOY = {
  valparaiso(out, { c: [x, y, z] }) {
    soft(out, [x + 0.012, y, z], [0.03, 0.26, 0.2], 0.05, M('#ffd56b'), 'x');
    out.lathe([x - 0.01, y, z], [[0.062, 0], [0.055, 0.03], [0, 0.04]], P('#e2402f', { tilt: [0, 0, PI / 2], seg: 14 }));
  },
  bangkok(out, { c: [x, y, z], h }) {
    soft(out, [x, y + 0.02, z], [h[0] * 2 + 0.06, 0.06, h[2] * 2 + 0.06], 0.02, M('#c7cede'));
    for (let i = 0; i < 6; i++) out.box([x - 0.16 + i * 0.064, y - 0.03, z], [0.05, 0.012, h[2] * 1.8], P(i % 2 ? '#5fc7d8' : '#7fdcea', { roll: 0.5 }));
    /* a ribbon that says it is on */
    for (const k of [-0.15, 0.05, 0.2]) out.box([x, y - 0.12, z + k], [0.02, 0.16, 0.02], P('#ee5a8b', { pitch: 0.4 }));
  },
  perugia(out, { c: [x, y, z] }) {
    out.box([x - 0.012, y, z], [0.02, 0.2, 0.1], M('#8d96b0'));
    out.rod([x, y, z - 0.09], [x + 0.03, y, z + 0.1], 0.02, M('#ffd56b', { seg: 8 }));
  },
};
/** cars and stations share this: X the inside half width, E the platform's edge, F the wall behind it, R half its length */
export const layout = (city) => {
  const C = CITIES[city],
    [w, L, H] = size(C);
  return { C, X: w / 2, L, H, E: w / 2 + T + GAP, F: w / 2 + T + GAP + DEEP, R: min(9.5, L / 2 + 1.6), D: C.fixed === 'rows' ? { z: [-L / 2 + 1.35, L * 0.26], w: 0.68 } : C.fixed === 'benches' ? { z: [-1.5, -0.5, 0.5, 1.5].map((k) => (k * L) / 4), w: 0.66 } : { z: [0], w: 0.8 } };
};
const PIECES = {
  /** shapes only a ball knows about. list: as in box.js */
  t_bones: {
    label: 'Shapes',
    defaults: { size: [1, 1, 1], list: [] },
    options: {},
    build(it, out) {
      for (const b of it.list) if (b.solid !== false) out.col.push(solid(b));
    },
  },
  t_car: {
    label: 'The inside of a bus or a train',
    defaults: { size: [1, 1, 1], city: 'valparaiso' },
    options: {},
    build(it, out) {
      const c = it.city,
        S = STYLE[c],
        { C, X, L, H, D } = layout(c),
        hole = it.hole;
      out.box([0, -0.06, 0], [X * 2, 0.12, L], P(S.floor));
      out.box([0, -0.24, 0], [X * 2 - 0.3, 0.26, L - 0.6], P(INK));
      lid(out, S, X, L, H);
      const o = { curtain: c === 'valparaiso' ? '#e8447a' : null, open: hole };
      if (hole) {
        const { z, w } = hole;
        panel(out, S, -X, -1, -L / 2, z - w, H, o);
        panel(out, S, -X, -1, z + w, L / 2, H, o);
        /* the window that will not close: a slightly different hole, and the pane has slid down behind the sill for good */
        const y0 = hole.y0, y1 = hole.y1, x = -X - T / 2;
        out.box([x, y0 / 2, z], [T, y0, w * 2], P(S.in_low));
        out.box([x - 0.03, y0 / 2 - 0.08, z], [0.05, y0 + 0.16, w * 2], P(S.low));
        out.box([x, (y1 + H) / 2, z], [T, H - y1, w * 2], P(S.in_high));
        out.box([x + 0.02, y0 + 0.01, z], [0.12, 0.03, w * 2], M('#e8c66a'));
        for (const q of [-1, 1]) out.box([x, (y0 + y1) / 2, z + q * (w - 0.02)], [T + 0.02, y1 - y0, 0.05], M('#e8c66a'));
      } else panel(out, S, -X, -1, -L / 2, L / 2, H, o);
      let a = -L / 2;
      for (const z of [...D.z, null]) {
        panel(out, S, X, 1, a, z === null ? L / 2 : z - D.w, H, o);
        if (z === null) break;
        a = z + D.w;
        /* over the door, and the frame round it */
        out.box([X + T / 2, (DOOR + H) / 2, z], [T, H - DOOR, D.w * 2], P(S.in_high));
        for (const q of [-1, 1]) out.box([X + T / 2 - 0.01, DOOR / 2, z + q * (D.w + 0.03)], [T + 0.05, DOOR, 0.06], P(S.stripe));
        out.box([X + T / 2 - 0.01, DOOR + 0.03, z], [T + 0.05, 0.06, D.w * 2 + 0.12], P(S.stripe));
        strip(out, X - 0.55, X + T, z - D.w, z + D.w, '#ffd23f', 0.006);
        for (let k = 0; k < 4; k++) strip(out, X - 0.5 + k * 0.13, X - 0.44 + k * 0.13, z - D.w + 0.06, z + D.w - 0.06, '#d9a11f', 0.009);
        out.lathe([X - 0.004, DOOR + 0.2, z], [[0.05, 0], [0, 0.02]], G('#ff7a4a', { tilt: [0, 0, PI / 2], seg: 10 }));
      }
      end(out, S, X, L, H, -1, { mid: c === 'valparaiso' });
      end(out, S, X, L, H, 1, {});
      for (const b of furniture(C))
        if (b.s === 'pole') {
          out.rod([b.c[0], 0, b.c[2]], [b.c[0], H, b.c[2]], 0.026, M(S.pole, { seg: 10 }));
          for (const y of [0, H - 0.03]) out.lathe([b.c[0], y, b.c[2]], [[0, 0], [0.07, 0], [0.07, 0.03], [0, 0.03]], M(S.trim, { seg: 12 }));
        } else SEATS[c](out, S, b);
      DRAW[c](out, S, C, X, L, H);
      if (it.toy) TOY[c](out, it.toy);
      /* what is written up there. pictures: art.js */
      const pic = (face, x, z, n, u, y, w, h, off = 0.012) => onWall(out, [x, 0, z], face, (q) => q.picture(n, u - w / 2, y, off, w, h));
      if (c === 'bangkok') {
        for (const [i, z] of [-8, -5.4, 0, 5.4, 8].entries()) pic(PI / 2, -X, z, `t_ad${i % 4}`, 0, 2.2, 1.7, 0.58);
        for (const [i, z] of [-5.4, 5.4].entries()) pic(-PI / 2, X, z, `t_ad${(i + 2) % 4}`, 0, 2.5, 1.3, 0.44);
      } else if (c === 'valparaiso') {
        pic(PI, 0, L / 2, 't_rules', -0.9, 2.2, 1.2, 0.6);
        pic(PI, 0, L / 2, 't_gull', 0.7, 2.2, 0.9, 0.6);
        pic(-PI / 2, X, 0.4, 't_empanada', 0, 2.25, 1.5, 0.6);
      } else {
        pic(0, 0, -L / 2, 't_voice', 0, 2.42, 1.1, 0.36, 0.026);
        pic(PI, 0, L / 2, 't_voice', 0, 2.42, 1.1, 0.36, 0.026);
        pic(PI / 2, -X, 0, 't_arch', 0, 2.2, 1.5, 0.72);
      }
    },
  },
  /** all the glass of a car, which throws no shadow */
  t_panes: {
    label: 'Panes',
    defaults: { size: [1, 1, 1], city: 'valparaiso', zone: 'far' },
    options: {},
    build(it, out) {
      const { X, L, D } = layout(it.city),
        g = { m: 'pane', c: '#7fb4c8', s: null },
        side = (x, a, b) => b - a > 0.1 && out.box([x, 1.52, (a + b) / 2], [0.012, 1.04, b - a], g),
        h = it.hole;
      if (h) side(-X - 0.05, -L / 2, h.z - h.w), side(-X - 0.05, h.z + h.w, L / 2);
      else side(-X - 0.05, -L / 2, L / 2);
      let a = -L / 2;
      for (const z of D.z) side(X + 0.05, a, z - D.w), (a = z + D.w);
      side(X + 0.05, a, L / 2);
      if (it.city !== 'bangkok') for (const q of [-1, 1]) out.box([0, 1.52, q * (L / 2 + 0.05)], [X * 2 - 0.2, 1.04, 0.012], g);
      else for (const q of [-1, 1]) for (const e of [-1, 1]) out.box([e * 1.4, 1.52, q * (L / 2 + 0.05)], [X * 2 - 3.1, 1.04, 0.012], g);
    },
  },
  /** one half of every door: they all slide together. half: -1 or 1 */
  t_doors: {
    label: 'Doors',
    defaults: { size: [1, 1, 1], city: 'valparaiso', half: 1 },
    options: {},
    build(it, out) {
      const { X, D } = layout(it.city),
        S = STYLE[it.city],
        h = D.w / 2,
        x = X + 0.045,
        q = it.half;
      for (const z0 of D.z) {
        const z = z0 + q * h,
          w = h * 2 - 0.01;
        out.box([x, 0.48, z], [0.07, 0.96, w], P(S.door));
        out.box([x, 2.23, z], [0.07, 0.24, w], P(S.door));
        for (const e of [-1, 1]) out.box([x, 1.54, z + e * (h - 0.06)], [0.07, 1.16, 0.11], P(S.door));
        out.box([x, 1.54, z], [0.014, 1.16, w - 0.2], { m: 'pane', c: '#7fb4c8', s: null });
        /* the rubber where the two meet, a kick plate, and a hand that says no */
        out.box([x, DOOR / 2, z0 + q * 0.012], [0.078, DOOR - 0.02, 0.022], P(INK));
        out.box([x - 0.036, 0.16, z], [0.008, 0.26, w - 0.08], M(S.trim));
        out.box([x + 0.036, 0.86, z], [0.008, 0.1, w], P(S.stripe));
        out.lathe([x - 0.036, 0.78, z], [[0.085, 0], [0, 0.003]], K('#ffd23f', { tilt: [0, 0, PI / 2], seg: 16 }));
        out.lathe([x - 0.039, 0.78, z], [[0.05, 0], [0, 0.002]], K('#e2402f', { tilt: [0, 0, PI / 2], seg: 14 }));
      }
    },
  },
  t_station: {
    label: 'A station',
    defaults: { size: [1, 1, 1], city: 'valparaiso' },
    options: {},
    build(it, out) {
      const c = it.city,
        S = STYLE[c],
        { E, F, R, X } = layout(c),
        r = dice(c.length * 7);
      /* the floor: slabs, the yellow line and its knobs */
      out.box([(E + F) / 2 + 0.1, -0.15, 0], [F - E + 0.2, 0.3, R * 2], W(S.ground));
      out.box([E + 0.005, -0.42, 0], [0.05, 0.84, R * 2], P(INK));
      const s = 0.92;
      for (let x = E + 0.62, i = 0; x < F - 0.1; x += s, i++)
        for (let z = -R + 0.02, k = 0; z < R - 0.05; z += s, k++)
          if (c === 'perugia' ? (i + k) % 2 : r() < 0.42) strip(out, x + 0.015, min(F, x + s) - 0.015, z + 0.015, min(R, z + s) - 0.015, r() < 0.25 ? tone(S.ground, 0.16) : S.ground2, 0.003);
      strip(out, E, E + 0.1, -R, R, CREAM, 0.004);
      strip(out, E + 0.1, E + 0.5, -R, R, '#ffc93f', 0.004);
      for (let z = -R + 0.1; z < R; z += 0.2) for (const x of [E + 0.2, E + 0.4]) out.lathe([x, 0.004, z], [[0.052, 0], [0.036, 0.008], [0, 0.008]], P('#eaa92a', { seg: 8 }));
      /* the wall: a plinth, a field, a band, and bays with something in each */
      out.box([F + 0.1, 2.1, 0], [0.2, 4.2, R * 2], W(S.wall2));
      out.box([F - 0.004, 0.5, 0], [0.03, 1.0, R * 2], W(tone(S.accent, -0.05)));
      out.box([F - 0.012, 1.0, 0], [0.05, 0.07, R * 2], P(CREAM));
      for (const q of [-1, 1]) {
        out.box([(E + F) / 2, 2.1, q * (R + 0.1)], [F - E, 4.2, 0.2], W(S.wall));
        out.box([(E + F) / 2, 0.5, q * (R - 0.004)], [F - E, 1.0, 0.03], W(tone(S.accent, -0.05)));
        out.box([(E + F) / 2, 1.0, q * (R - 0.012)], [F - E, 0.07, 0.05], P(CREAM));
      }
      (c === 'valparaiso' ? tinWall : c === 'bangkok' ? tileWall : stoneWall)(out, S, F, R);
      roof(out, c, S, E, F, R, X);
      lostProperty(out, S, F, R);
      wayOut(out, S, F, R);
      /* the bench */
      const [bx, z0, z1] = [F - 0.325, 0.4, 2.2];
      for (let i = 0; i < 3; i++) out.box([bx - 0.14 + i * 0.14, 0.42, (z0 + z1) / 2], [0.12, 0.05, z1 - z0], P(c === 'bangkok' ? '#9fb0cc' : '#c98f4c'));
      for (let i = 0; i < 2; i++) out.box([F - 0.05, 0.66 + i * 0.16, (z0 + z1) / 2], [0.04, 0.12, z1 - z0], P(c === 'bangkok' ? '#9fb0cc' : '#c98f4c'));
      for (const z of [z0 + 0.1, z1 - 0.1]) soft(out, [bx, 0.2, z], [0.36, 0.38, 0.06], 0.05, M(S.beam === CREAM ? '#2f5d66' : S.beam));
      plant(out, F - 0.36, 2.75, 1.15);
      plant(out, E + 0.62, -R + 0.4, 1.0, '#3f9f5f');
      /* what hangs on the walls */
      const w = (z, n, y, a, b) => onWall(out, [F, 0, z], -PI / 2, (q) => {
        q.box([0, y + b / 2, 0.02], [a + 0.12, b + 0.12, 0.05], P(INK));
        q.picture(n, -a / 2, y, 0.05, a, b);
      });
      const names = { valparaiso: ['t_map_v'], bangkok: ['t_map_b'], perugia: ['t_map_p'] }[c];
      w(3.75 > R - 2.2 ? R - 2.5 : 3.75, names[0], 1.25, 1.15, 1.5);
      onWall(out, [0, 0, -R], 0, (q) => {
        q.box([(E + F) / 2, 2.05, 0.02], [2.2, 1.62, 0.05], P(INK));
      });
      /* the clock. It is always nearly time */
      out.in((E + F) / 2 + 0.6, 0, 0, 0, () => {});
      out.rod([E + 2.6, 4.2, -1.2], [E + 2.6, 3.72, -1.2], 0.03, M('#5a6078'));
      out.lathe([E + 2.6, 3.42, -1.3], [[0, 0], [0.32, 0], [0.32, 0.2], [0, 0.2]], M(S.accent, { tilt: [0, PI / 2, 0], seg: 22 }));
      for (const f of [0, PI]) out.in(E + 2.6, 3.42, -1.2, f, (q) => {
        q.lathe([0, 0, 0.1], [[0.27, 0], [0, 0.004]], G('#fff6e0', { tilt: [0, PI / 2, 0], seg: 22 }));
        for (let i = 0; i < 12; i++) q.box([sin(i * 0.5236) * 0.22, cos(i * 0.5236) * 0.22, 0.108], [0.015, i % 3 ? 0.03 : 0.055, 0.004], P(INK, { roll: -i * 0.5236 }));
        q.box([-0.045, 0.045, 0.114], [0.022, 0.14, 0.004], P(INK, { roll: 0.75 }));
        q.box([0.01, 0.09, 0.118], [0.016, 0.19, 0.004], P('#e2402f', { roll: -0.09 }));
      });
    },
  },
  /** what goes by outside, 60 m of it, twice */
  t_out: {
    label: 'What goes by',
    defaults: { size: [1, 1, 1], city: 'valparaiso', zone: 'far' },
    options: {},
    build(it, out) {
      for (const k of [-60, 0]) out.in(0, 0, k, 0, (q) => PASS[it.city](q, dice(17)));
    },
  },
  t_case: {
    label: 'A suitcase',
    defaults: { size: [1, 1, 1], n: 0, box: [0.3, 0.2, 0.15] },
    options: {},
    build: (it, out) => suitcase(out, it.box, it.n),
  },
  t_slat: {
    label: 'One plate of the belt',
    defaults: { size: [1, 1, 1], n: 0 },
    options: {},
    build(it, out) {
      const c = it.n % 2 ? '#37345a' : '#2f2c4e';
      /* a half moon that lies over the next one, so the belt can go round a corner */
      const p = [[-0.17, 0.42], [0.1, 0.42], [0.2, 0.25], [0.235, 0], [0.2, -0.25], [0.1, -0.42], [-0.17, -0.42]];
      out.poly(p.map(([x, z]) => [x, 0, z]), P(c, { two: 1 }));
      out.poly([[0.1, 0.002, 0.42], [0.2, 0.002, 0.25], [0.235, 0.002, 0], [0.21, 0.002, 0], [0.178, 0.002, 0.24], [0.08, 0.002, 0.41]], P('#5a5684', { two: 1 }));
      out.poly([[0.235, 0.002, 0], [0.2, 0.002, -0.25], [0.1, 0.002, -0.42], [0.08, 0.002, -0.41], [0.178, 0.002, -0.24], [0.21, 0.002, 0]], P('#5a5684', { two: 1 }));
    },
  },
};

// ---------- the stations' walls and roofs ----------
/** Valparaíso: the fronts of the port, in tin of every colour */
const tinWall = (out, S, F, R) => {
  const C = ['#ffc24a', '#3f8fc4', '#ee5a8b', '#1fae9d', '#f2774a'];
  let z = -R + 2.95;
  for (let i = 0; z < R - 2.2 - 0.1; i++) {
    const w = min(R - 2.2 - z, 2.35);
    onWall(out, [F, 0, z + w / 2], -PI / 2, (q) => {
      q.waves([-w / 2, 1.04, 0.002], [w, 0, 0], [0, 3.1, 0], W(C[i % 5], { deep: 0.022 }));
      for (const e of [-1, 1]) q.box([e * (w / 2 - 0.05), 2.6, 0.02], [0.1, 3.12, 0.05], P(CREAM));
    });
    z += w;
  }
  for (const q of [-1, 1]) onWall(out, [0, 0, q * R], q < 0 ? 0 : PI, (e) => e.waves([q < 0 ? F - 6.2 : -F, 1.04, 0.002], [6.2, 0, 0], [0, 3.1, 0], W(q < 0 ? '#1fae9d' : '#ffc24a', { deep: 0.022 })));
};
const tileWall = (out, S, F, R) => {
  for (let z = -R; z < R - 0.1; z += 1.2) {
    out.box([F - 0.002, 2.6, z + 0.6], [0.02, 3.1, 1.16], W((Math.round(z * 10) & 1) ? '#eef3f8' : S.wall));
  }
  out.box([F - 0.012, 3.5, 0], [0.03, 0.3, R * 2], P(S.beam));
  out.box([F - 0.018, 3.66, 0], [0.03, 0.05, R * 2], P('#ffd23f'));
};
const stoneWall = (out, S, F, R) => {
  const r = dice(9),
    C = ['#dccdb2', '#cfbd9d', '#e5d8c0', '#c6b190', '#d6c5a6'];
  for (let y = 1.04, k = 0; y < 4.1; y += 0.38, k++)
    for (let z = -R + (k % 2) * -0.4; z < R; ) {
      const w = r.in(0.6, 1.15),
        a = max(-R, z),
        b = min(R, z + w);
      if (b - a > 0.08) out.box([F - 0.001, y + 0.18, (a + b) / 2], [0.028 + r() * 0.012, 0.35, b - a - 0.03], W(r.of(C)));
      z += w;
    }
};
const roof = (out, c, S, E, F, R, X) => {
  const x0 = X + 1.4,
    x1 = F + 0.2;
  if (c === 'valparaiso') {
    out.box([(x0 + x1) / 2, 4.29, 0], [x1 - x0, 0.12, R * 2], P('#8a5230'));
    for (let z = -R + 0.5; z < R; z += 1.3) out.box([(x0 + x1) / 2, 4.2, z], [x1 - x0, 0.1, 0.1], P('#a86a3c'));
    /* a scalloped edge towards the street, and paper flags */
    for (let z = -R + 0.15, i = 0; z < R; z += 0.3, i++) out.in(x0, 4.22, z, -PI / 2, (q) => q.poly([[-0.15, 0.1, 0], [-0.15, -0.12, 0], [-0.08, -0.2, 0], [0.08, -0.2, 0], [0.15, -0.12, 0], [0.15, 0.1, 0]], P(i % 2 ? CREAM : S.accent, { two: 1 })));
    for (const x of [E + 2.2, E + 4.6]) {
      const n = 22;
      for (let i = 0; i < n; i++) {
        const z = -R + 0.4 + (i * (R * 2 - 0.8)) / n,
          y = 4.12 - 0.22 * abs(sin((i / n) * PI * 3));
        out.poly([[x, y, z], [x, y, z + 0.34], [x, y - 0.3, z + 0.17]], P(['#f2552c', '#ffd56b', '#8fe3cf', '#ee5a8b', '#fff1d6', '#3f8fc4'][i % 6], { two: 1 }));
      }
    }
    for (const z of [-R * 0.55, R * 0.1, R * 0.7]) out.lathe([E + 3.3, 4.15, z], [[0, -0.34], [0.09, -0.32], [0.12, -0.24], [0.07, -0.16]], G(LAMP, { seg: 12 })), out.lathe([E + 3.3, 4.15, z], [[0.3, -0.22], [0.1, -0.08], [0.03, 0]], P('#1f8a6d', { seg: 16, two: 1 }));
  } else if (c === 'bangkok') {
    out.box([(x0 + x1) / 2, 4.3, 0], [x1 - x0, 0.1, R * 2], P(S.roof));
    for (let z = -R + 0.8; z < R; z += 2.6) {
      out.tube([[x0 - 0.1, 4.32, z], [x0 + 1.6, 4.2, z], [x1 - 1.8, 4.16, z], [x1 - 0.2, 3.5, z]], 0.07, M(S.beam, { seg: 8 }));
      soft(out, [(E + F) / 2, 4.18, z + 1.3], [2.8, 0.06, 0.22], 0.03, M('#dfe4ee'));
      out.box([(E + F) / 2, 4.145, z + 1.3], [2.6, 0.012, 0.14], G('#fffaf0'));
    }
    out.box([x0 + 0.02, 4.3, 0], [0.06, 0.26, R * 2], P('#ffd23f'));
  } else {
    out.box([(x0 + x1) / 2, 4.3, 0], [x1 - x0, 0.14, R * 2], P(S.roof));
    for (let z = -R + 0.6; z < R; z += 1.5) out.box([(x0 + x1) / 2, 4.21, z], [x1 - x0, 0.04, 0.9], P('#e2574c'));
    for (const x of [E + 1.6, E + 4.2]) soft(out, [x, 4.19, 0], [0.2, 0.05, R * 2 - 1], 0.02, M(STEEL)), out.box([x, 4.16, 0], [0.13, 0.012, R * 2 - 1.2], G('#fff6e0'));
  }
};
/** the counter with everything nobody came back for */
const lostProperty = (out, S, F, R) => {
  const z0 = -R + 0.9,
    z1 = -R + 2.7,
    m = (z0 + z1) / 2,
    w = z1 - z0;
  out.box([F - 0.425, 0.49, m], [0.63, 0.98, w - 0.04], P('#b9764a'));
  for (let i = 0; i < 4; i++) soft(out, [F - 0.745, 0.5, z0 + (w * (i + 0.5)) / 4], [0.02, 0.74, w / 4 - 0.1], 0.03, P('#d08f5c'), 'x');
  out.box([F - 0.425, 1.0, m], [0.7, 0.045, w + 0.04], P('#7a4630'));
  /* behind it, a cupboard full. The back wall of it is what a ball feels */
  out.box([F - 0.02, 1.56, m], [0.06, 1.08, w], P('#4a2f3f'));
  for (const y of [1.36, 1.72]) out.box([F - 0.075, y, m], [0.11, 0.03, w - 0.04], P('#a86a3c'));
  for (const z of [z0, z1]) out.box([F - 0.07, 1.56, z], [0.12, 1.1, 0.05], P('#a86a3c'));
  out.box([F - 0.07, 2.12, m], [0.14, 0.05, w + 0.06], P('#a86a3c'));
  const at = (k) => z0 + w * k,
    x = F - 0.075;
  for (const [k, y, c] of [[0.12, 1.375, '#3f8fc4'], [0.3, 1.375, '#ee5a8b'], [0.2, 1.735, '#ffc24a']]) soft(out, [x, y + 0.09, at(k)], [0.08, 0.17, 0.2], 0.03, P(c), 'x');
  out.lathe([x, 1.735, at(0.48)], [[0.05, 0], [0.05, 0.02], [0.035, 0.025], [0.035, 0.12], [0, 0.125]], P('#8c2f39', { seg: 12 }));
  soft(out, [x, 1.42, at(0.55)], [0.08, 0.07, 0.24], 0.03, P('#8a5230'), 'x');
  soft(out, [x, 1.47, at(0.59)], [0.08, 0.09, 0.1], 0.03, P('#8a5230'), 'x');
  for (const [k, c] of [[0.76, '#1f9d8f'], [0.83, '#e2402f'], [0.9, '#3f4bd1']]) out.rod([x, 1.38, at(k)], [x, 1.98, at(k) - 0.03], 0.024, P(c, { r2: 0.01, seg: 7 }));
  out.lathe([x, 1.735, at(0.7)], [[0, 0], [0.04, 0.01], [0.055, 0.06], [0.03, 0.12], [0.035, 0.16], [0, 0.17]], P('#ffd56b', { seg: 10 }));
  /* the bell, and a lamp that is always on */
  out.lathe([F - 0.5, 1.02, -R + 1.3], [[0, 0], [0.085, 0], [0.085, 0.015], [0.07, 0.02], [0.06, 0.06], [0.03, 0.085], [0, 0.09]], M('#ffc93f', { seg: 16 }));
  out.ball([F - 0.5, 1.12, -R + 1.3], 0.014, P(INK, { seg: 6, rings: 4 }));
  out.lathe([F - 0.35, 1.02, z1 - 0.25], [[0.075, 0], [0.075, 0.015], [0.012, 0.02], [0.012, 0.24]], M('#ffc93f', { seg: 12 }));
  out.lathe([F - 0.35, 1.02, z1 - 0.25], [[0.13, 0.22], [0.06, 0.34], [0, 0.34]], P('#1f8a6d', { seg: 14 }));
  out.ball([F - 0.35, 1.245, z1 - 0.25], 0.035, G(LAMP, { seg: 8, rings: 5 }));
  /* what it says over it */
  onWall(out, [F, 0, m], -PI / 2, (q) => {
    q.box([0, 2.42, 0.03], [w + 0.1, 0.42, 0.06], P(INK));
    q.picture('t_lost_' + { [STYLE.valparaiso.lost]: 'v', [STYLE.bangkok.lost]: 'b', [STYLE.perugia.lost]: 'p' }[S.lost], -w / 2, 2.25, 0.062, w, 0.34);
  });
  umbrella(out, F - 0.12, 0, z1 + 0.16, '#ee5a8b', 0.02);
};
/** the way out: a doorway with a stair going up behind it, painted as deep as it looks */
const wayOut = (out, S, F, R) => {
  onWall(out, [F, 0, R], PI, (q) => {
    /* now x runs from the corner (0) into the platform, and z is out of the wall */
    const a = 0.38,
      b = 1.62,
      m = (a + b) / 2;
    for (const x of [a - 0.05, b + 0.05]) q.box([x, 1.2, 0.03], [0.12, 2.4, 0.07], P(S.accent));
    q.box([m, 2.36, 0.03], [b - a + 0.22, 0.12, 0.07], P(S.accent));
    q.picture('t_stairs', a, 0, 0.022, b - a, 2.3);
    q.box([m, 2.62, 0.05], [b - a + 0.16, 0.38, 0.1], P('#1c6b4a'));
    q.picture('t_out_' + (S === STYLE.valparaiso ? 'v' : S === STYLE.bangkok ? 'b' : 'p'), a - 0.04, 2.46, 0.104, b - a + 0.08, 0.32);
  });
};

// ---------- what goes by ----------
const block = (q, x, z, w, h, d, c, r, y = -6, o = {}) => {
  q.box([x, y + h / 2, z], [w, h, d], W(c, { skip: 'y', cap: o.top || tone(c, -0.18) }));
  const s = -Math.sign(x),
    X = x + s * (w / 2 + 0.03);
  for (let v = y + 1.1; v < y + h - 0.8; v += o.fy || 1.7)
    for (let k = -d / 2 + 0.7; k < d / 2 - 0.4; k += o.fz || 1.3)
      if (r() < 0.86) q.box([X, v, z + k], [0.05, o.wh || 0.95, o.ww || 0.7], P(r() < 0.16 ? '#ffd88a' : r() < 0.3 ? '#5f7fc0' : '#33406f', { skip: s > 0 ? 'x' : 'X' }));
};
const tree = (q, x, y, z, h, c) => {
  q.rod([x, y, z], [x, y + h * 0.5, z], 0.12, P('#7a4630', { seg: 6 }));
  q.ball([x, y + h * 0.72, z], h * 0.32, P(c, { seg: 9, rings: 6 }));
  q.ball([x + h * 0.14, y + h * 0.56, z + h * 0.12], h * 0.22, P(tone(c, -0.16), { seg: 8, rings: 5 }));
};
const PASS = {
  valparaiso(q, r) {
    const C = ['#f2774a', '#3f8fc4', '#ffc24a', '#e8447a', '#1fae9d', '#fff1d6', '#8a5ac8', '#d8453c'];
    q.box([-38, -4.1, 30], [66, 0.2, 60], P('#b9a08e'));
    q.box([34, -4.1, 30], [58, 0.2, 60], P('#b9a08e'));
    q.box([0, -0.62, 30], [10, 0.2, 60], P('#7a7488'));
    for (let z = 1; z < 60; z += 4) q.box([-3.4, -0.51, z], [0.14, 0.02, 1.8], P(CREAM));
    q.box([-5.6, -0.5, 30], [1.6, 0.24, 60], P('#cbb9a8'));
    /* the hill on the left, house on house. The sea on the right, between the sheds */
    for (let row = 0; row < 3; row++)
      for (let z = 0, i = 0; z < 59; i++) {
        const w = r.in(3.4, 5.4);
        const d = min(w, 60 - z),
          h = r.in(4, 7) + row * 0.4,
          c = C[floorOf(r() * 8)],
          x = -9.5 - row * 6.2,
          y = -0.8 + row * 3.2;
        if (d > 1.4) {
          block(q, x, z + d / 2, 5, h, d - 0.15, c, r, y, { fy: 1.9, fz: 1.35, wh: 1.15, ww: 0.75 });
          q.box([x + 2.55, y + h - 0.12, z + d / 2], [0.3, 0.24, d], P(CREAM));
          if (r() < 0.5) q.prism([[z + 0.1, y + h], [z + d - 0.25, y + h], [z + d / 2, y + h + 1.1]].map(([a, b]) => [a, b]), 0, 0.01, P(c, { m: 'prop' }));
        }
        z += w;
      }
    for (let z = 0; z < 60; z += 12) {
      q.box([20, 1.2, z + 5], [9, 4.4, 9], W(['#c8553c', '#5b8cc4', '#d9a441'][(z / 12) % 3], { cap: '#8d7462' }));
      for (let k = 0; k < 4; k++) q.box([15.47, 1.0, z + 1.6 + k * 2.2], [0.06, 2.4, 1.3], P(INK));
    }
    q.box([70, -3.6, 30], [90, 0.3, 60], P('#2f9ab4'));
    for (let i = 0; i < 16; i++) q.box([r.in(34, 90), -3.42, r.in(1, 59)], [0.3, 0.03, r.in(2, 6)], P('#8fdce0'));
    q.in(46, -3.2, 38, 0.2, (e) => {
      e.box([0, 1, 0], [4, 2.4, 13], P('#d8453c'));
      e.box([0, 3.4, 4], [3.2, 3, 3], P(CREAM));
      e.rod([0, 4.6, 4], [0, 7, 4], 0.5, P('#3f4bd1', { seg: 10 }));
    });
    for (let z = 6; z < 60; z += 15) {
      q.rod([-6.0, -0.5, z], [-6.0, 5.2, z], 0.09, P('#5a4a44', { seg: 6 }));
      q.box([-5.2, 4.9, z], [1.9, 0.08, 0.08], P('#5a4a44'));
    }
    for (const y of [4.8, 5.05]) q.rod([-4.6, y, 0], [-4.6, y, 60], 0.018, P(INK, { seg: 4 }));
  },
  bangkok(q, r) {
    const C = ['#cfd6e6', '#f2c9a0', '#9fb6d8', '#e9e2d4', '#f0a48c', '#b7d0c4', '#d8c3e0'];
    q.box([0, -11.9, 30], [180, 0.2, 60], P('#7f8a7c'));
    /* the street, far down, with everybody in it */
    q.box([-7, -11.7, 30], [11, 0.2, 60], P('#5a5c74'));
    q.box([9.5, -11.7, 30], [11, 0.2, 60], P('#5a5c74'));
    for (let i = 0; i < 34; i++) {
      const x = r.of([-10.6, -8.2, -5.8, 6.8, 9.4, 12]),
        z = r.in(1, 59),
        c = r.of(['#ee5a8b', '#ffd23f', '#1fae6d', '#f2f2f4', '#3f4bd1', '#ff7a3c', '#ee5a8b']);
      q.box([x, -11.1, z], [1.5, 0.6, 3.4], P(c));
      q.box([x, -10.6, z + 0.2], [1.3, 0.5, 1.9], P('#33406f'));
    }
    /* the other track and its wall */
    q.box([-4.6, -0.95, 30], [3.6, 0.7, 60], P('#b8bccb'));
    q.box([-6.35, -0.3, 30], [0.14, 1.3, 60], P('#cfd3de'));
    q.box([0, -0.95, 30], [4.6, 0.7, 60], P('#b8bccb'));
    for (const x of [-5.3, -3.9]) q.rod([x, -0.52, 0], [x, -0.52, 60], 0.05, M('#7d869c', { seg: 4 }));
    for (let z = 8; z < 60; z += 20) q.rod([-2.6, -11.8, z], [-2.6, -1.3, z], 0.9, P('#a5a9ba', { seg: 10 })), q.box([-2.6, -1.6, z], [9, 0.8, 1.8], P('#a5a9ba'));
    for (const [side, x0] of [[-1, 17], [1, 18]])
      for (let z = 0; z < 59; ) {
        const w = min(r.in(6, 11), 60 - z),
          h = r.in(12, 34),
          x = side * (x0 + r.in(0, 5));
        if (w > 3) {
          const c = r.of(C);
          block(q, x, z + w / 2, 9, h, w - 1, c, r, -12, { fy: 2.3, fz: 1.6, wh: 1.5, ww: 1.1 });
          if (r() < 0.4) q.box([x, h - 11.2, z + w / 2], [3, 1.8, 2.6], P(tone(c, -0.2)));
          if (r() < 0.35) q.box([x - side * 4.62, h * 0.35 - 8, z + w / 2], [0.1, 4.4, w * 0.6], P(r.of(['#ee5a8b', '#2f9c6e', '#ffb53c', '#3f4bd1'])));
        }
        z += w;
      }
    /* a temple roof between the towers, because there always is one */
    q.in(-13.4, -11.8, 27, 0, (e) => {
      e.box([0, 1.5, 0], [5, 3, 6], W('#fff1d6'));
      for (const [k, y] of [[1, 3], [0.72, 4.4], [0.42, 5.7]]) e.in(0, y, 0, -PI / 2, (f) => f.prism([[-3.4 * k, 0], [3.4 * k, 0], [0, 2 * k]], -3 * k, 3 * k, P(k === 0.72 ? '#1f8a6d' : '#f2774a')));
      e.rod([0, 6.4, 0], [0, 8.6, 0], 0.16, M('#ffc93f', { r2: 0.02, seg: 8 }));
    });
    for (let i = 0; i < 9; i++) tree(q, r.of([-13.5, 15.4]), -11.8, r.in(2, 58), r.in(3.5, 5.5), r.of(['#2f8f5f', '#5fa84f']));
    for (const y of [-9.2, -8.8, -8.4]) q.rod([-13, y, 0], [-13, y, 60], 0.03, P(INK, { seg: 4 }));
  },
  perugia(q, r) {
    q.box([0, -4.1, 30], [180, 0.2, 60], P('#9aa85a'));
    /* its own little viaduct, the cable, and two rails */
    q.box([0, -0.85, 30], [3.8, 0.5, 60], P('#cfc8ba'));
    for (const x of [-1.2, 1.2]) q.rod([x, -0.55, 0], [x, -0.55, 60], 0.05, M('#7d869c', { seg: 4 }));
    q.rod([0, -0.52, 0], [0, -0.52, 60], 0.03, P(INK, { seg: 4 }));
    for (let z = 10; z < 60; z += 20) q.box([0, -2.6, z], [1.4, 3, 1.4], W('#cfc8ba'));
    const hill = (x, h, w, c, y = -4) => {
      const n = 12;
      for (let i = 0; i < n; i++) {
        /* it has to meet itself every 60 m */
        const t = (k) => h * (0.62 + 0.38 * sin((k / n) * 2 * PI + x)),
          z0 = i * 5,
          z1 = z0 + 5,
          s = Math.sign(x);
        const a = [x - s * w, y, z0], b = [x - s * w, y, z1], A = [x, y + t(i), z0], B = [x, y + t(i + 1), z1];
        q.poly(s > 0 ? [a, A, B, b] : [a, b, B, A], P(c, { two: 1 }));
      }
    };
    hill(-26, 9, 14, '#8f9f4a');
    hill(-50, 20, 24, '#7f95a0');
    hill(30, 7, 14, '#a8ad55');
    hill(58, 18, 28, '#8fa0b4');
    /* vines and olives in rows, cypresses like exclamation marks */
    for (let z = 1.5; z < 60; z += 3) for (const x of [-9, 9.5, 12.5]) q.ball([x, -3.3, z + r() * 0.6], 0.8, P(r.of(['#8a9a6a', '#7c9060', '#9aa878']), { seg: 7, rings: 5 }));
    for (const [x, z] of [[-13, 6], [-13.6, 9], [-12.8, 12], [15, 30], [15.5, 33], [-14, 44], [16, 52]]) q.lathe([x, -4, z], [[0.12, 0], [0.75, 1.2], [0.7, 3.4], [0, 7]], P('#3f6a4a', { seg: 9 }));
    const farm = (x, z, c) => {
      block(q, x, z, 5.5, 4.6, 7, c, r, -4, { fy: 1.9, fz: 1.8, wh: 1.1, ww: 0.7 });
      q.in(x, 0.6, z, 0, (e) => e.prism([[-3.1, 0], [3.1, 0], [0, 1.5]], -3.8, 3.8, P('#c8623c')));
    };
    farm(-17, 24, '#e8c79a');
    farm(18, 14, '#dcb48a');
    farm(19, 44, '#efd9b0');
    /* the old town, on top of everything */
    for (let i = 0; i < 12; i++) q.box([-46 + r.in(-3, 3), 13 + r.in(0, 2), 14 + i * 2.6], [3, r.in(2, 5), 2.4], W(r.of(['#d9b48c', '#c9a07c', '#e6cba4']), { cap: '#b9583c' }));
    q.box([-46, 19, 29], [2, 9, 2], W('#d9b48c'));
    q.in(-46, 23.5, 29, 0, (e) => e.lathe([0, 0, 0], [[1.4, 0], [0, 3]], P('#b9583c', { seg: 4, turn: PI / 4 })));
  },
};
const floorOf = Math.floor;
Object.assign(KIT, PIECES);
export { P, W, M, G, K, strip, onFloor, onWall, lamp, plant, umbrella, CREAM, INK, STEEL, LAMP, DARK, mix, tone, dice };
export { suitcase };
