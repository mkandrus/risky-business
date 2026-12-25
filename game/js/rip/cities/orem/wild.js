// What makes this mall one of a kind: a stream with rocks and a bridge of beams before the big store, a tree with a house in it, a hollow log,
// and the bones of a dinosaur that somebody has half dug out of the floor. Pure, runs in node.
import { HUE, tone, mix, dice, beam, flat, rect, disc, lit, inside, floorOn, ring, pool, holdOn } from '../kit/draw.js';
import { C } from './look.js';
import { face } from './hall.js';
import { sign } from './signs.js';
import { STREAM as S } from './plan.js';
import { stones } from './doorstep.js';
import { ware, row, rack } from './wares.js';
const { PI, cos, sin, abs, min, max, round, hypot } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
/** a rock with large flat sides. x y z the middle of its foot, a b h half as wide, half as deep, high */
export const rock = (out, x, y, z, a, b, h, seed = 1, cols = C.rock, o = {}) => {
  const r = dice(seed * 13 + 5),
    n = o.n || 6,
    row = (k, v) => Array.from({ length: n }, (_, i) => { const t = ((i + (o.turn || 0)) / n) * 2 * PI + r.in(-0.16, 0.16), q = k * r.in(0.86, 1.1); return [x + cos(t) * a * q, y + v * h * r.in(0.93, 1.07), z + sin(t) * b * q]; }), // prettier-ignore
    A = row(1, 0).map((p) => [p[0], y, p[2]]),
    B = row(0.96, 0.52),
    D = row(0.58, 1),
    mid = [x, y + h * 0.4, z],
    q = (pts, c) => { const m = [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / pts.length); face(out, pts, m.map((v, i) => v + (v - mid[i]) * 9), c); }; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    q([A[i], A[j], B[j], B[i]], i % 2 ? cols[2] : tone(cols[2], 0.12));
    q([B[i], B[j], D[j]], i % 3 ? cols[1] : tone(cols[1], -0.06));
    q([B[i], D[j], D[i]], i % 3 ? cols[1] : tone(cols[1], 0.18));
  }
  const top = D.reduce((s, p) => s + p[1], 0) / n + 0.02;
  for (let i = 0; i < n; i++) q([D[i], D[(i + 1) % n], [x, top, z]], i % 2 ? cols[0] : tone(cols[0], 0.3));
  if (o.hard !== 0)
    // broad below, narrow on top, as it is drawn
    out.hard({ t: 'cyl', c: out.P(x, y + h * 0.27, z), r: min(a, b) * 0.92, h: h * 0.27 }, { s: 'stone' }),
      out.hard({ t: 'cyl', c: out.P(x, y + h * 0.49, z), r: min(a, b) * 0.62, h: h * 0.49 }, { s: 'stone' });
};
/** the stream: its bed, the banks, the rocks, the fall. The water itself moves: life.js */
export function stream(out) {
  const { w0, w1, z0, z1, bed, water } = S;
  out.span([w0 - 0.4, bed - 0.4, z0 - 0.3], [w1 + 0.4, bed, z1 + 0.3], {
    m: 'ground',
    c: '#7f8fb8',
    s: 'stone',
    skip: 'XxyzZ',
  });
  for (const [x, e] of [
    [w0, 1],
    [w1, -1],
  ]) {
    // prettier-ignore
    face(out, [[x, bed, z0], [x, bed, z1], [x, 0, z1], [x, 0, z0]], [x + e, 0, 0], '#b58a80');
    floorOn(out, rect(min(x, x - e * 0.34), z0, max(x, x - e * 0.34), z1), C.stones[0], 0.011);
  }
  for (const [z, e] of [[z0, 1], [z1, -1]]) face(out, [[w0, bed, z], [w1, bed, z], [w1, 0, z], [w0, 0, z]], [(w0 + w1) / 2, 0, z + e], '#b58a80'); // prettier-ignore
  const m = (w0 + w1) / 2;
  floorOn(out, rect(w0, z0, w1, z1), C.water, water);
  // where the water is quick it is light
  for (const [x, z, l] of [[-0.6, -3.0, 0.9], [0.5, -2.3, 1.2], [-0.2, -1.6, 0.8], [0.8, 1.9, 1.1], [-0.7, 2.6, 0.9], [0.2, 3.7, 1.3], [-0.9, 4.6, 0.7]]) floorOn(out, [[m + x - 0.09, z - l / 2], [m + x + 0.02, z - l * 0.6], [m + x + 0.13, z + l / 2], [m + x, z + l * 0.62]], '#bfeaf0', water + 0.007); // prettier-ignore
  // rocks on both sides of the steps, and some in the water
  const R = [
    [m - 1.75, -5.0, 0.85, 0.8, 2.1, 1], [m + 1.75, -5.05, 0.85, 0.75, 1.75, 2], [m - 1.65, -4.1, 0.62, 0.66, 1.25, 4],
    [m + 1.65, -4.05, 0.6, 0.65, 1.0, 5], [m - 1.6, -3.3, 0.5, 0.55, 0.75, 6], [m + 1.6, -3.2, 0.5, 0.55, 0.62, 7], [m + 0.75, -2.5, 0.36, 0.3, 0.42, 8],
    [m - 1.55, 2.0, 0.5, 0.6, 0.55, 9], [m + 1.6, 2.7, 0.55, 0.7, 0.62, 10], [m - 0.5, 3.1, 0.4, 0.36, 0.4, 11], [m + 0.6, 4.5, 0.5, 0.42, 0.46, 12], [m - 1.5, 4.7, 0.7, 0.6, 0.85, 13],
  ], GREY = ['#a898ac', '#82758f', '#5a4d70'],
    MOSS = ['#7f9a5c', '#82758f', '#5a4d70']; // prettier-ignore
  for (const [x, z, a, b, h, s] of R) rock(out, x, bed, z, a, b, h, s, s % 3 ? GREY : MOSS);
  // behind them a wall of the same stone as the feet of the court, with a lip in it: from there the water comes
  const top = 3.7;
  out.in(0, 0, z0 + 0.015, 0, (q) => stones(q, [m - 2.3, 0, m + 2.3, top], ['#8d7f8b', '#76697c', '#9a8584', '#665a72', '#a3949a'], 44, { rows: 13, k: 1.25, mortar: '#43344e' })); // prettier-ignore
  out.span([m - 2.42, top + 0.02, z0], [m + 2.42, top + 0.24, z0 + 0.3], W(C.timber, { skip: 'z' }));
  out.span([m - 0.5, 2.96, z0], [m + 0.5, 3.06, z0 + 0.5], W(C.stones[3], { skip: 'z' }));
  // the steps: flat stones, each one further out than the one above
  for (const [y, z, a] of STEP) {
    const q = dice(y * 31 + 4),
      n = 9,
      P = Array.from({ length: n }, (_, i) => { const t = (i / (n - 1)) * PI; return [m - cos(t) * a * q.in(0.94, 1.05), z0 + 0.1 + (z - z0 - 0.1) * sin(t) ** 0.55 * (i % 2 ? 1 : 0.95)]; }); // prettier-ignore
    P[0][1] = P[n - 1][1] = z0 + 0.1;
    for (let i = 0; i < n - 1; i++) {
      const [p, e] = [P[i], P[i + 1]],
        eye = [(p[0] + e[0] - 2 * m) * 9 + m, y, z + 9];
      face(out, [[m, y, z0 + 0.1], [p[0], y, p[1]], [e[0], y, e[1]]], [m, y + 9, z], i % 2 ? GREY[0] : tone(GREY[0], 0.2)); // prettier-ignore
      face(out, [[p[0], y - 0.2, p[1]], [e[0], y - 0.2, e[1]], [e[0], y, e[1]], [p[0], y, p[1]]], eye, i % 2 ? GREY[1] : tone(GREY[1], 0.12)); // prettier-ignore
      face(out, [[m + (p[0] - m) * 0.93, bed, p[1] - 0.12], [m + (e[0] - m) * 0.93, bed, e[1] - 0.12], [m + (e[0] - m) * 0.93, y - 0.2, e[1] - 0.12], [m + (p[0] - m) * 0.93, y - 0.2, p[1] - 0.12]], eye, i % 2 ? GREY[2] : tone(GREY[2], -0.1)); // prettier-ignore
    }
    out.hardBox([m, (y + bed) / 2, (z0 + z) / 2], [a * 1.8, y - bed, z - z0], { s: 'stone' });
  }
  // the water on them: a thin skin on each stone, and over its edge in strands of different width. What falls and foams is in life.js
  const glow = (pts, c) => out.poly(pts, { m: 'glow', c, s: null, two: 1 }),
    q = dice(12);
  for (const [i, D] of DROPS.entries()) {
    const { y, z, foot, w, back } = D;
    glow([[m - w * 0.36, y + 0.012, back], [m + w * 0.36, y + 0.012, back], [m + w / 2, y + 0.012, z], [m - w / 2, y + 0.012, z]], '#a9dce6'); // prettier-ignore
    for (let x = -w / 2; x < w / 2 - 0.02; ) {
      const e = min(w / 2 - x, q.in(0.1, 0.26)),
        o = q.in(0.05, 0.13),
        f = foot - 0.02,
        c = ['#86cbdc', '#b4e2ea', '#9bd5e2', '#d9f3f4'][q.int ? q.int(0, 3) : (q() * 4) | 0];
      // round the edge, then straight down
      glow([[m + x, y + 0.014, z - 0.02], [m + x + e, y + 0.014, z - 0.02], [m + x + e, y - 0.07, z + o], [m + x, y - 0.07, z + o]], '#e6f8f8'); // prettier-ignore
      glow([[m + x, y - 0.07, z + o], [m + x + e, y - 0.07, z + o], [m + x * 1.05 + e * 0.96, f, z + o + 0.05], [m + x * 1.05 + e * 0.04, f, z + o + 0.05]], c); // prettier-ignore
      x += e;
    }
    // foam where it lands: heaps, not a line
    for (let k = 0; k < 9; k++) {
      const u = (k / 8 - 0.5) * w * 1.12,
        s = q.in(0.07, 0.15) * (i === 3 ? 1.35 : 1);
      out.lathe([m + u, foot - 0.02, z + 0.14 + q.in(0, 0.1)], [[s, 0], [s * 0.9, s * 0.5], [s * 0.45, s * 0.85], [0, s * 0.9]], { m: 'glow', c: k % 3 ? '#ffffff' : '#d5eff2', s: null, seg: 7 }); // prettier-ignore
    }
  }
  // the pool below: wide rings that run out from the foot of the fall
  for (const [k, r0] of [0.62, 0.95, 1.3].entries())
    for (let i = 0; i < 12; i++) {
      const [a, b] = [0.25 + (i / 12) * 2.64, 0.25 + ((i + 0.72) / 12) * 2.64],
        P = (r, t) => [m + cos(t) * r * 1.02, water + 0.016, -3.3 + sin(t) * r * 0.8];
      if ((i + k) % 4) glow([P(r0, a), P(r0, b), P(r0 + 0.07 - k * 0.012, b), P(r0 + 0.07 - k * 0.012, a)], '#d5eff2');
    }
}
/** the stones of the fall: height, how far out, half as wide · and the water over them */
const STEP = [[2.12, -4.72, 1.0], [1.32, -4.15, 1.2], [0.55, -3.5, 1.35]]; // prettier-ignore
export const DROPS = [
  { y: 3.06, z: S.z0 + 0.5, back: S.z0 + 0.05, foot: 2.12, w: 0.86 },
  { y: 2.12, z: -4.72, back: -5.05, foot: 1.32, w: 1.15 },
  { y: 1.32, z: -4.15, back: -4.65, foot: 0.55, w: 1.5 },
  { y: 0.55, z: -3.5, back: -4.05, foot: S.water, w: 1.75 },
];
/** the bridge over it: heavy beams, crosses in the rails. It runs along x */
export function bridge(out) {
  const l = 2.25,
    w = 1.35,
    y = (x) => 0.02 + 0.3 * (1 - (x / l) ** 2),
    n = 14,
    t = { m: 'wall', s: null };
  for (let i = 0; i < n; i++) {
    const x0 = -l + (i * 2 * l) / n,
      x1 = x0 + (2 * l) / n - 0.025,
      [p, q] = [y(x0), y(x1)],
      c = [C.timber, tone(C.timber, 0.12), tone(C.timber, -0.08)][(i * 2) % 3];
    face(
      out,
      [
        [x0, p, -w],
        [x1, q, -w],
        [x1, q, w],
        [x0, p, w],
      ],
      [0, 9, 0],
      c,
    );
    for (const s of [-1, 1]) face(out, [[x0, p - 0.12, s * w], [x1, q - 0.12, s * w], [x1, q, s * w], [x0, p, s * w]], [0, 0, s * 9], C.timber2); // prettier-ignore
  }
  for (let i = 0; i < 6; i++) {
    const [x0, x1] = [-l + (i * l) / 3, -l + ((i + 1) * l) / 3];
    out.skin([[x0, y(x0), -w], [x0, y(x0), w], [x1, y(x1), w], [x1, y(x1), -w]], [0, 1, 2, 0, 2, 3], { s: 'deck' }); // prettier-ignore
  }
  for (const s of [-1, 1]) {
    const z = s * (w - 0.08),
      P = [-l + 0.1, -0.75, 0.75, l - 0.1],
      h = 0.95;
    for (const x of P)
      out.span([x - 0.09, y(x) - 0.1, z - 0.09], [x + 0.09, y(x) + h - 0.03, z + 0.09], {
        ...t,
        c: C.timber2,
        skip: 'Y',
      });
    for (let i = 0; i < 3; i++) {
      const [a, b] = [P[i], P[i + 1]];
      const bar = (ya, yb, k, c, o = 0) => out.rod([a, y(a) + ya, z + o], [b, y(b) + yb, z + o], k, { ...t, c, seg: 4, open: 1 }); // prettier-ignore
      bar(0.14, h - 0.12, 0.055, C.timber, 0.03 * s), bar(h - 0.12, 0.14, 0.055, tone(C.timber, -0.1), -0.03 * s);
      bar(0.1, 0.1, 0.06, C.timber2);
      out.poly([[a, y(a) + h, z - 0.12], [a, y(a) + h, z + 0.12], [b, y(b) + h, z + 0.12], [b, y(b) + h, z - 0.12]], W(tone(C.timber, 0.15), { two: 1 })); // prettier-ignore
      for (const e of [-1, 1]) face(out, [[a, y(a) + h - 0.1, z + e * 0.12], [b, y(b) + h - 0.1, z + e * 0.12], [b, y(b) + h, z + e * 0.12], [a, y(a) + h, z + e * 0.12]], [0, h, e * 9], tone(C.timber, -0.05)); // prettier-ignore
    }
    out.hardBox([0, 0.68, z], [l * 2 - 0.1, 1.1, 0.2], { s: 'wood' });
  }
}
/** the entrance of the big store: pale brick over fieldstone, a porch of timber, windows with a winter scene each. +z the stream */
export function store(out, [w, h]) {
  const a = w / 2,
    D = 2.55,
    t = 2.95,
    d = 2.6,
    wood = C.frame,
    back = [0, 1, 99];
  for (const s of [-1, 1]) {
    const X = (u) => s * u,
      Q = (u0, y0, u1, y1, c, z = 0) => face(out, [[X(u0), y0, z], [X(u1), y0, z], [X(u1), y1, z], [X(u0), y1, z]], back, c); // prettier-ignore
    Q(D, 0, 3.6, h, C.plaster2), Q(5.35, 0, a, h, C.plaster2), Q(3.6, 2.75, 5.35, h, C.plaster2);
    for (let i = 0; i < 9; i++)
      Q(i < 1 ? 5.35 : 3.05, 2.92 + i * 0.32, a, 2.96 + i * 0.32, tone(C.plaster2, -0.16), 0.006);
    // the foot of it is stone, like everything old in here
    out.in(0, 0, 0.012, 0, (q) =>
      stones(q, s > 0 ? [D + 0.12, 0, a, 0.72] : [-a, 0, -D - 0.12, 0.72], C.stones, 60 + s, { rows: 3 }),
    );
    // a window with a scene
    const [x0, x1] = s > 0 ? [3.6, 5.35] : [-5.35, -3.6];
    out.in(0, 0.78, -0.06, 0, (q) => inside(q, x0 - 0.012, x1 + 0.012, 1.95, 1.1, '#f0ae68', { floor: '#e9e0f2' }));
    for (const x of [x0, (x0 + x1) / 2, x1]) out.span([x - 0.05, 0.74, -0.04], [x + 0.05, 2.75, 0.09], W(wood));
    for (const y of [0.72, 2.68]) out.span([x0 - 0.12, y, -0.05], [x1 + 0.12, y + 0.1, 0.16], W(tone(wood, 0.12)));
    beam(out, [x0, 2.3, -0.04], [x1, 2.35, 0.05], wood, { skip: 'z' });
    for (let i = 0; i < 5; i++) { const x = x0 + 0.2 + i * 0.34, k = 0.7 + ((i * 3) % 4) * 0.22; for (const v of [0, 0.32, 0.6]) lit.flat(out, [[x - (0.3 - v * 0.28) * k, 0.8 + v * k], [x + (0.3 - v * 0.28) * k, 0.8 + v * k], [x, 0.8 + (v + 0.55) * k]], -1.0 + v * 0.02 + i * 0.03, v ? '#3f7f68' : '#2a5f58'); lit.flat(out, [[x - 0.05 * k, 0.8 + 1.03 * k], [x + 0.05 * k, 0.8 + 1.03 * k], [x, 0.8 + 1.15 * k]], -0.86, '#ffffff'); } // prettier-ignore
    lit.flat(
      out,
      disc((x0 + x1) / 2, 0.78, 1.0, 20, 0.22).filter(([, y]) => y >= 0.78),
      -0.7,
      '#ffffff',
    );
    if (s > 0) ware(out, 'sheep', 4.1, 0.94, -0.6, { k: 1.4 }), ware(out, 'sheep', 4.85, 0.9, -0.5, { k: 1.0, turn: -1 }), ware(out, 'mitts', 4.5, 1.95, -0.4, { k: 1.0, c: '#e8443f', c2: '#fff1d6' }); // prettier-ignore
    else ware(out, 'bear', -4.8, 0.92, -0.55, { k: 1.9, c: '#a8623f' }), ware(out, 'bear', -4.2, 0.9, -0.45, { k: 1.3, c: '#d99a5a' }), ware(out, 'hat', -4.8, 1.38, -0.5, { k: 0.85, c: '#e8443f', c2: '#ffc24a' }); // prettier-ignore
    // banners: a pine, and a thimble with its thread
    beam(out, [X(4.48) - 0.62, 5.25, 0], [X(4.48) + 0.62, 5.32, 0.16], wood, { skip: 'z' });
    out.in(X(4.48), 0, 0.09, 0, (q) => {
      flat(q, [[-0.52, 3.35], [0, 3.1], [0.52, 3.35], [0.52, 5.27], [-0.52, 5.27]], 0, s > 0 ? '#8f2a3f' : '#1f5a50'), flat(q, rect(-0.52, 3.5, 0.52, 3.56), 0.004, '#ffc24a'); // prettier-ignore
      if (s < 0) for (const v of [0, 0.32, 0.62]) flat(q, [[-0.36 + v * 0.3, 3.85 + v], [0.36 - v * 0.3, 3.85 + v], [0, 4.42 + v]], 0.006 + v * 0.01, v ? '#ffe6bc' : '#f2cf94'); // prettier-ignore
      else flat(q, [[-0.24, 3.85], [0.24, 3.85], [0.17, 4.6], [-0.17, 4.6]], 0.005, '#ffe6bc'), flat(q, disc(0, 4.6, 0.17, 12, 0.12), 0.005, '#ffe6bc'), [0, 1, 2, 3, 4, 5].forEach((i) => flat(q, disc(((i % 3) - 1) * 0.12, 4.1 + (i > 2 ? 0.24 : 0), 0.03, 7), 0.009, '#c9954a')), flat(q, rect(-0.27, 3.8, 0.27, 3.9), 0.01, '#ffc24a'); // prettier-ignore
    });
    // a fir in a tub on each side of the way in, a lantern over it
    out.in(X(3.08), 0, 0.62, s, (q) => {
      q.lathe([0, 0, 0], [[0.24, 0], [0.3, 0.42], [0.33, 0.42], [0.33, 0.5], [0.27, 0.5, '#4a2c3a'], [0, 0.48]], W('#3a2f5f', { seg: 10 })); // prettier-ignore
      for (const [y, r, g, c] of [
        [0.55, 0.42, 0.55, '#2a5f4e'],
        [0.88, 0.34, 0.5, '#33705a'],
        [1.18, 0.25, 0.48, '#3f8266'],
      ]) {
        // prettier-ignore
        const n = 9, P = (i, k, v) => [cos((i / n) * 2 * PI) * k, v, sin((i / n) * 2 * PI) * k]; // prettier-ignore
        for (let i = 0; i < n; i++) { const m = [P(i + 0.5, 9, 1)[0], y, P(i + 0.5, 9, 1)[2]]; face(q, [P(i, r, y + 0.05 * (i % 2)), P(i + 1, r, y + 0.05 * ((i + 1) % 2)), [0, y + g, 0]], m, tone(c, i % 2 ? 0.1 : -0.08)); } // prettier-ignore
      }
      for (let i = 0; i < 9; i++) q.ball([cos(i * 2.4) * (0.36 - i * 0.03), 0.66 + i * 0.105, sin(i * 2.4) * (0.36 - i * 0.03)], 0.035, { m: 'glow', c: ['#ffd56b', '#ff8a6a', '#fff6e0'][i % 3], s: null, seg: 6, rings: 4 }); // prettier-ignore
      q.hard({ t: 'cyl', c: q.P(0, 0.6, 0), r: 0.32, h: 0.6 }, { s: 'wood' });
    });
  }
  face(out, [[-D, t, 0], [D, t, 0], [D, h, 0], [-D, h, 0]], back, C.plaster2); // prettier-ignore
  sign(out, 'store', 0, 4.25, 0.03, 4.9);
  // the porch: two posts, a beam, a roof of shingles
  for (const s of [-1, 1]) out.span([s * (D + 0.02) - 0.13, 0, -0.02], [s * (D + 0.02) + 0.13, t + 0.1, 0.3], W(C.timber2, { skip: 'z' })), out.hardBox([s * (D + 0.02), t / 2, 0.14], [0.26, t, 0.32], { s: 'wood' }), out.rod([s * D, 2.25, 0.2], [s * (D - 0.6), t, 0.3], 0.07, W(C.timber2, { seg: 4 })); // prettier-ignore
  out.span([-D - 0.3, t - 0.04, -0.02], [D + 0.3, t + 0.2, 0.42], W(C.timber, { skip: 'z' }));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 16; i++) { const l = (2 * D + 0.8) / 16, x = -D - 0.4 + i * l + (j % 2) * l * 0.5, last = j % 2 && i === 15 ? l * 0.5 : 0, [y0, z0, y1, z1] = [t + 0.16 + j * 0.13, 0.62 - j * 0.2, t + 0.32 + j * 0.13, 0.36 - j * 0.2]; face(out, [[x + 0.01, y0, z0], [x + l - 0.01 - last, y0, z0], [x + l - 0.01 - last, y1, z1], [x + 0.01, y1, z1]], [x, 99, 99], ['#4a4f8f', '#5a5fa0', '#3f427c'][(i * 2 + j) % 3], { two: 1 }); } // prettier-ignore
  for (const [y, z0, z1] of [[t + 0.42, 0, 0.3], [t + 0.24, 0.3, 0.6]]) out.hardBox([0, (t + y) / 2, (z0 + z1) / 2], [2 * D + 0.8, y - t, z1 - z0], { s: 'roof' }); // prettier-ignore
  // inside: warm, deep, and far more than one came for
  out.in(0, 0, -0.05, 0, (q) => inside(q, -D - 0.012, D + 0.012, t, d, '#f6b970', { floor: '#8a5248' }));
  lit.flat(out, rect(-D, 2.5, D, t), -d - 0.03, '#a86a58');
  rack(out, -D + 0.05, D - 0.05, -d - 0.04, [[0.95, 'folded hat folded basket folded bear'], [1.4, 'ball folded skein folded boot folded'], [1.85, 'folded lamp folded hat clock folded']], { seed: 4, k: 1.05 }); // prettier-ignore
  quiltOn(out, -1.35, 1.2, -d + 0.35), quiltOn(out, 1.5, 1.2, -d + 0.35);
  for (const [x, z, n, e] of [
    [-1.55, -1.0, 'folded mitts folded', 3],
    [1.6, -1.0, 'hat folded slipper', 1],
    [0.1, -1.7, 'pile basket lantern folded', 0],
  ]) {
    // prettier-ignore
    lit.box(out, [x, 0.62, z], [1.3, 0.09, 0.55], '#c9784a'), lit.box(out, [x, 0, z], [1.16, 0.62, 0.45], '#7a4038');
    row(out, x - 0.62, x + 0.62, 0.71, z + 0.16, n, { seed: e, k: 1.1 });
  }
  for (let i = 0; i < 5; i++) { const [x, z] = [-2 + i, -0.5 - (i % 2) * 0.7]; lit.flat(out, rect(x - 0.006, 2.5, x + 0.006, t), z, HUE.plum), lit.flat(out, [[x - 0.2, 2.3], [x + 0.2, 2.3], [x + 0.07, 2.52], [x - 0.07, 2.52]], z + 0.004, ['#d8303f', '#2f7f78', '#ffc24a'][i % 3]), lit.flat(out, disc(x, 2.3, 0.1, 10, 0.06), z + 0.008, '#fffbe0'); } // prettier-ignore
  for (const x of [-D + 0.2, -0.85, 0.85, D - 0.2]) out.span([x - 0.06, 0, -0.06], [x + 0.06, t - 0.04, 0.06], W(wood, { skip: 'yY' })); // prettier-ignore
  for (const s of [-1, 1]) out.span([min(s * 0.85, s * (D - 0.2)), 0, -0.05], [max(s * 0.85, s * (D - 0.2)), 0.5, 0.05], W(tone('#1f5a50', -0.1))), out.poly(rect(min(s * 0.85, s * (D - 0.2)), 0.5, max(s * 0.85, s * (D - 0.2)), t).map(([x, y]) => [x, y, 0]), { m: 'pane', c: '#fff4e0', s: null }); // prettier-ignore
  out.hardBox([0, h / 2, -0.4], [w, h, 0.8], { s: 'house' });
  pool(out, 0, 0.02, 0.8, 2.3, 0.7, { c: '#ffb860', a: 0.4 });
}
const quiltOn = (out, x, y, z) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const [u, v, k] = [x - 0.5 + i * 0.25, y + j * 0.25, 0.25]; lit.flat(out, rect(u, v, u + k, v + k), z, (i + j) % 2 ? '#fff1d6' : ['#e8443f', '#2f5f9f', '#2f8f73'][(i * 2 + j) % 3]); if ((i + j) % 2) lit.flat(out, [[u, v], [u + k, v], [u + k, v + k]], z + 0.004, '#ffc24a'); } }; // prettier-ignore
/** the tree with a house in it. 0, 0, 0 the middle of its trunk */
export const DECK = { y: 2.52, r: 2.35, house: 1.3 };
export function tree(out) {
  const { y, r: R, house: h } = DECK,
    bark = ['#a8694a', '#96593f', '#b87955'],
    n = 9,
    ringAt = (k, v, twistBy = 0) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * PI + twistBy, q = k * (1 + 0.13 * sin(i * 2.7 + v * 1.3)); return [cos(t) * q, v, sin(t) * q]; }), // prettier-ignore
    T = [ringAt(1.45, 0), ringAt(0.95, 0.5, 0.1), ringAt(0.78, 1.5, 0.22), ringAt(0.82, y, 0.3)],
    go = (P) => { for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, q = [P[j][i], P[j][k], P[j + 1][k], P[j + 1][i]], m = [0, 1, 2].map((v) => q.reduce((s, p) => s + p[v], 0) / 4); for (const f of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) face(out, f, [m[0] * 9, m[1], m[2] * 9], bark[(i * 2 + j) % 3]); } }; // prettier-ignore
  go(T);
  // it is dark under there: two rounds of shade, the inner one deep, with crooked edges. Each is a ring that ends where the next begins
  const edge = (k) => Array.from({ length: 18 }, (_, i) => [cos((i / 18) * 2 * PI) * k * (1 + 0.05 * sin(i * 2.6)) - 0.12, sin((i / 18) * 2 * PI) * k * (1 + 0.05 * sin(i * 2.6 + 1)) + 0.1]), // prettier-ignore
    E = [R + 0.12, R - 0.55, 1.75].map(edge);
  for (const [e, c] of ['#a98a8f', '#6d4a63'].entries()) for (let i = 0; i < 18; i++) floorOn(out, [E[e][i], E[e][(i + 1) % 18], E[e + 1][(i + 1) % 18], E[e + 1][i]], c, 0.012); // prettier-ignore
  for (let i = 0; i < 18; i++) floorOn(out, [[-0.12, 0.1], E[2][i], E[2][(i + 1) % 18]], '#4a2f50', 0.012);
  // roots that grip the floor
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.35,
      u = [cos(a), sin(a)],
      p = (l, s, v) => [u[0] * l - u[1] * s, v, u[1] * l + u[0] * s],
      l = 2.0 + (i % 3) * 0.25;
    for (const s of [-1, 1]) face(out, [p(0.9, 0, 0.75), p(0.9, s * 0.34, 0), p(l, s * 0.05, 0)], p(1.4, s * 9, 3), bark[(i + (s > 0 ? 1 : 0)) % 3]); // prettier-ignore
  }
  out.hard({ t: 'cyl', c: out.P(0, y / 2, 0), r: 1.0, h: y / 2 }, { s: 'wood' });
  // the deck: boards, a rim, props
  const P8 = (r, v, k = 0) =>
    Array.from({ length: 10 }, (_, i) => [cos((i / 10) * 2 * PI + k) * r, v, sin((i / 10) * 2 * PI + k) * r]);
  const O = P8(R, y),
    U = P8(R, y - 0.16);
  for (let i = 0; i < 10; i++) {
    const j = (i + 1) % 10;
    face(out, [[0, y, 0], O[i], O[j]], [0, 9, 0], i % 2 ? C.timber : tone(C.timber, 0.14));
    face(out, [[0, y - 0.16, 0], U[i], U[j]], [0, -9, 0], i % 2 ? '#4a2f50' : '#553757');
    face(out, [U[i], U[j], O[j], O[i]], [(O[i][0] + O[j][0]) * 9, y, (O[i][2] + O[j][2]) * 9], tone(C.timber2, 0.1));
    if (i % 2) out.rod([U[i][0] * 0.92, y - 0.16, U[i][2] * 0.92], [U[i][0] * 0.4, 1.0, U[i][2] * 0.4], 0.07, W(bark[i % 3], { seg: 5 })); // prettier-ignore
  }
  out.hard({ t: 'cyl', c: out.P(0, y - 0.08, 0), r: R - 0.03, h: 0.08 }, { s: 'deck' });
  // the house: eight walls that lean out a little, a round door, crooked windows
  const N = 8,
    k0 = PI / 8,
    q = (r, v) =>
      Array.from({ length: N }, (_, i) => [cos((i / N) * 2 * PI + k0) * r, v, sin((i / N) * 2 * PI + k0) * r]),
    A = q(h, y),
    B = q(h + 0.14, y + 1.75);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    face(
      out,
      [A[i], A[j], B[j], B[i]],
      [(A[i][0] + A[j][0]) * 9, y, (A[i][2] + A[j][2]) * 9],
      i % 2 ? '#f0b060' : '#e8a050',
    );
    out.rod(A[i], B[i], 0.06, W(C.timber2, { seg: 5 }));
  }
  out.hard({ t: 'cyl', c: out.P(0, y + 0.9, 0), r: h, h: 0.9 }, { s: 'wood' });
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 2 * PI + k0 + PI / N;
    out.in(cos(a) * (h * 0.924 + 0.012), y, sin(a) * (h * 0.924 + 0.012), PI / 2 - a, (g) => {
      const tilt = (z) => 0.012 + z;
      if (i === 1) {
        // the door, towards the slide
        for (const [r, c, z] of [[0.52, '#7a4a3a', 0.03], [0.44, '#2f9d6f', 0.04]]) out.poly(disc(0, 0.62, r, 14, r * 1.3).filter(([, v]) => v > 0.02).concat([]).map(([u, v]) => [u, v, tilt(z)]), W(c)); // prettier-ignore
        g.ball([0.24, 0.6, 0.08], 0.04, { m: 'metal', c: C.butter, s: null, seg: 7, rings: 4 });
      } else if (i % 2 || i === 4) {
        const s = 0.24 + (i % 3) * 0.03;
        out.poly(
          disc(0, 1.0, s + 0.06, 8).map(([u, v]) => [u, v, tilt(0.03)]),
          W('#7a4a3a'),
        );
        out.poly(
          disc(0, 1.0, s, 8).map(([u, v]) => [u, v, tilt(0.04)]),
          { m: 'glow', c: '#ffe08a', s: null },
        );
        for (const [u, v] of [[1, 0.12], [0.12, 1]]) out.poly(rect(-s * u, 1 - s * v, s * u, 1 + s * v).map(([p, e]) => [p, e, tilt(0.05)]), W('#7a4a3a')); // prettier-ignore
      }
    });
  }
  // the roof: a hat with a bent tip, in rows of shingles
  const H0 = y + 1.62,
    H1 = [[1.95, 0, 0], [1.42, 0.62, 0.04], [0.86, 1.32, 0.12], [0.36, 2.05, 0.3], [0.05, 2.62, 0.62]]; // prettier-ignore
  const rr = H1.map(([r, v, dx]) => Array.from({ length: 10 }, (_, i) => [dx + cos((i / 10) * 2 * PI) * r, H0 + v, sin((i / 10) * 2 * PI) * r])); // prettier-ignore
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 10; i++) {
      const e = (i + 1) % 10,
        c = ['#c8483f', '#d9604a', '#b83c44'][(i + j * 2) % 3],
        L = rr[j].map((p) => [p[0], p[1] - (j ? 0.07 : 0), p[2]]);
      face(
        out,
        [L[i], L[e], rr[j + 1][e], rr[j + 1][i]],
        [(L[i][0] + L[e][0]) * 9, H0 + 9, (L[i][2] + L[e][2]) * 9],
        c,
      );
      if (!j) face(out, [[0, H0 + 0.3, 0], L[i], L[e]], [0, -9, 0], '#8f3a44');
    }
  out.hard({ t: 'cyl', c: out.P(0, H0 + 0.35, 0), r: 1.5, h: 0.35 }, { s: 'roof' });
  // a chimney of tin that leans
  out.rod([-0.85, H0 + 0.6, 0.45], [-0.98, H0 + 1.75, 0.52], 0.12, W('#8f9abb', { seg: 8 }));
  out.lathe(
    [-0.98, H0 + 1.75, 0.52],
    [
      [0.22, 0],
      [0.2, 0.05],
      [0.02, 0.2],
      [0, 0.2],
    ],
    W(C.plate, { seg: 8 }),
  );
  // rail of branches, open where the steps arrive and where the slide begins
  const G = Array.from({ length: 21 }, (_, i) => (i / 20) * 2 * PI);
  for (let i = 0; i < 20; i++) {
    const m = (G[i] + G[i + 1]) / 2;
    if (abs(m - SLIDE) < 0.36 || abs(m - STEPS.to) < 0.4) continue;
    const p = (a, v) => [cos(a) * (R - 0.1), y + v, sin(a) * (R - 0.1)];
    out.rod(p(G[i], 0), p(G[i], 0.8), 0.045, W(bark[i % 3], { seg: 5 }));
    out.rod(p(G[i], 0.78), p(G[i + 1], 0.74 + (i % 3) * 0.05), 0.05, W(bark[(i + 1) % 3], { seg: 5 }));
    out.rod(p(G[i], 0.12), p(G[i + 1], 0.62), 0.03, W(bark[(i + 2) % 3], { seg: 4, open: 1 }));
    out.in(...p(m, 0.4), -m, (g) => g.hardBox([0, 0, 0], [0.1, 0.8, 0.74], { s: 'wood' }));
  }
  // steps wind up round the trunk: slices of log
  for (let i = 0; i < STEPS.n; i++) {
    const a = STEPS.from + ((STEPS.to - STEPS.from) * i) / (STEPS.n - 1),
      v = ((i + 1) * y) / (STEPS.n + 0.2),
      x = cos(a) * STEPS.r,
      z = sin(a) * STEPS.r;
    out.lathe([x, 0, z], [[0.34, 0], [0.31, v - 0.05], [0.4, v - 0.05, bark[1]], [0.4, v, bark[1]], [0, v, '#f0c48a']], W(bark[i % 3], { seg: 9 })); // prettier-ignore
    out.hard({ t: 'cyl', c: out.P(x, v / 2, z), r: 0.4, h: v / 2 }, { s: 'wood' });
  }
  // the slide: down to the floor
  out.in(0, 0, 0, PI / 2 - SLIDE, (g) => {
    const w = 0.45,
      Z = [[R - 0.12, y + 0.02], [R + 0.35, y - 0.05], [R + 3.0, 0.3], [R + 3.7, 0.12], [R + 4.1, 0.1]]; // prettier-ignore
    for (let i = 0; i < 4; i++) {
      const [[a, u], [b, v]] = [Z[i], Z[i + 1]];
      face(
        g,
        [
          [-w, u, a],
          [w, u, a],
          [w, v, b],
          [-w, v, b],
        ],
        [0, 9, a + 3],
        C.butter,
      );
      face(
        g,
        [
          [-w, u - 0.06, a],
          [w, u - 0.06, a],
          [w, v - 0.06, b],
          [-w, v - 0.06, b],
        ],
        [0, -9, a],
        C.honey,
      );
      for (const s of [-1, 1]) for (const e of [-1, 1]) face(g, [[s * w, u - 0.06, a], [s * w, v - 0.06, b], [s * (w + 0.06), v + 0.26, b], [s * (w + 0.06), u + 0.26, a]], [s * w + e * 9, u, a], e === s ? '#e8447a' : '#f2648f'); // prettier-ignore
      g.skin(
        [
          [-w, u, a],
          [w, u, a],
          [w, v, b],
          [-w, v, b],
        ],
        [0, 2, 1, 0, 3, 2],
        { s: 'metal' },
      );
      for (const s of [-1, 1]) g.skin([[s * w, u, a], [s * w, v, b], [s * w, v + 0.26, b], [s * w, u + 0.26, a]], [0, 1, 2, 0, 2, 3], { s: 'metal', d: 1 }); // prettier-ignore
    }
    for (const z of [R + 1.6]) for (const s of [-1, 1]) g.rod([s * 0.4, 0, z], [s * 0.4, 1.35, z], 0.05, W('#e8447a', { seg: 6 })); // prettier-ignore
  });
  // branches, and leaves under the roof of glass
  for (const [a, l, v] of [
    [2.6, 2.3, 5.6],
    [4.4, 2.0, 6.0],
    [5.6, 2.4, 5.4],
  ]) {
    // prettier-ignore
    const e = [cos(a) * l, v, sin(a) * l];
    out.rod([cos(a) * 1.2, y + 1.3, sin(a) * 1.2], [cos(a) * l * 0.85, v - 0.9, sin(a) * l * 0.85], 0.17, W(bark[0], { r2: 0.12, seg: 6 })); // prettier-ignore
    out.rod([cos(a) * l * 0.85, v - 0.9, sin(a) * l * 0.85], e, 0.12, W(bark[1], { r2: 0.05, seg: 6 }));
    crown(out, ...e, 1.5, round(a * 10));
  }
}
/** where the slide leaves the deck, and the steps: angles, from +x towards +z */
export const SLIDE = 1.18;
export const STEPS = { from: 3.05, to: 5.35, n: 8, r: 2.95 };
const down = [0, 0.75, 0];
/** a twig with long leaves that hang from it by turns. a -> b, n leaves of length l */
export const spray = (out, a, b, n, l, cols, r) => {
  const d = b.map((v, i) => v - a[i]),
    h = hypot(d[0], d[2]) || 1,
    [ux, uz] = [d[0] / h, d[2] / h];
  out.rod(a, b, 0.018, { m: 'thin', c: '#8a6a52', s: null, seg: 3, open: 1 });
  for (let i = 0; i < n; i++) {
    const t = 0.18 + (0.86 * i) / (n - 1),
      s = i === n - 1 ? 0 : i % 2 ? 1 : -1,
      p = a.map((v, k) => v + d[k] * t),
      L = l * r.in(0.8, 1.15) * (1.1 - 0.35 * t),
      // outwards, to its side, and down
      q = [ux * 0.75 - uz * s * 0.85, -r.in(0.25, 0.85), uz * 0.75 + ux * s * 0.85],
      k = L / hypot(...q),
      e = q.map((v) => v * k),
      w = L * 0.19,
      g = hypot(e[0], e[2]) || 1,
      c = [-(e[2] / g) * w, 0.02, (e[0] / g) * w],
      m = p.map((v, o) => v + e[o] * 0.45 + down[o] * 0.05 * L * 4);
    out.poly([p, m.map((v, o) => v - c[o]), p.map((v, o) => v + e[o]), m.map((v, o) => v + c[o])], { m: 'leaf', c: cols[(i * 2 + (t > 0.6 ? 1 : 0)) % cols.length], s: null, two: 1 }); // prettier-ignore
  }
};
/** the leaves at the end of a branch: twigs to all sides, a few up, most of them out and down */
export const crown = (out, x, y, z, k, seed = 1, cols = ['#7fae62', '#5f9a5c', '#a3c472', '#4b8560']) => {
  const r = dice(seed + 3),
    n = 15;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed,
      v = 0.62 - (i / n) * 0.85,
      l = k * r.in(0.8, 1.1) * (1 - 0.35 * max(0, v));
    spray(out, [x, y, z], [x + cos(a) * l, y + v * k * 0.9, z + sin(a) * l], 9, k * 0.5, cols, r);
  }
};
/** a hollow log to crawl through. It lies along z */
export function log(out) {
  const l = 1.45,
    n = 13,
    y = 0.62,
    r = 0.66,
    q = dice(31),
    J = Array.from({ length: n }, () => 0.8 + q() * 0.12),
    Z = [-l, -0.62, 0.35, l],
    bend = [0, 0.03, 0.02, -0.02],
    A = (i) => (i / n) * 2 * PI + 0.31,
    // the outside: every cut a little other than the last, and the ends torn
    O = Z.map((z, k) => Array.from({ length: n }, (_, i) => { const e = J[(i + k * 5) % n], s = k === 0 || k === 3 ? (((i * 7) % 5) - 2) * 0.045 : 0; return [cos(A(i)) * e + bend[k], max(0.02, y + sin(A(i)) * e * 1.03), z + s]; })), // prettier-ignore
    I = (i, z) => [cos(A(i)) * r, max(0.038, y + sin(A(i)) * r), z],
    BARK = ['#8a4f42', '#7a4340', '#9d5d49', '#6d3c40'],
    MOSS = ['#6f9a52', '#5a8450', '#8cb25c'];
  for (let i = 0; i < n; i++) {
    const e = (i + 1) % n,
      top = sin(A(i + 0.5));
    for (let k = 0; k < 3; k++) {
      const [a, b, c, d] = [O[k][i], O[k][e], O[k + 1][e], O[k + 1][i]],
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        eye = [m[0] * 9, y + (m[1] - y) * 9, 0],
        green = top > 0.62 && (i + k) % 3;
      if (max(a[1], b[1], c[1], d[1]) > 0.025) face(out, [a, b, c, d], eye, green ? MOSS[(i + k) % 3] : BARK[(i * 3 + k) % 4]);
      // plates of bark that stand off, long and pointed
      if (!green && m[1] > 0.15)
        for (let g = 0; g < 2; g++) {
          const u = 0.15 + g * 0.45 + q() * 0.15,
            t = 0.05 + q() * 0.35,
            f = t + 0.35 + q() * 0.25,
            at = (s, h, o) => { const p = a.map((v, w) => v + (b[w] - v) * s), w2 = d.map((v, w) => v + (c[w] - v) * s), x = p.map((v, w) => v + (w2[w] - v) * h); return [x[0] + cos(A(i + 0.5)) * o, x[1] + sin(A(i + 0.5)) * o, x[2]]; }; // prettier-ignore
          face(out, [at(u, t, 0.012), at(u + 0.16, (t + f) / 2, 0.035), at(u, f, 0.012), at(u - 0.12, (t + f) / 2, 0.012)], eye, BARK[(i * 3 + k + 2) % 4]); // prettier-ignore
        }
      if (m[1] > 0.2) out.skin([a, b, c, d], [0, 1, 2, 0, 2, 3], { s: 'wood', d: 1 });
    }
    const [p, w, S, T] = [I(i, -l), I(i + 1, -l), I(i, l), I(i + 1, l)];
    face(out, [p, w, T, S], [0, y, 0], i % 2 ? '#5a3547' : '#4a2b42');
    if (p[1] > 0.1) out.skin([p, w, T, S], [0, 2, 1, 0, 3, 2], { s: 'wood', d: 1 });
    for (const [a, b, g, h, s] of [[O[0][i], O[0][e], w, p, -1], [O[3][i], O[3][e], T, S, 1]]) face(out, [a, b, g, h], [0, y, s * 9], i % 2 ? '#f0c48a' : '#e3b078'); // prettier-ignore
  }
  // knots, shelves of fungus, a small fir that has begun on its back
  for (const [i, z, k] of [
    [1, 0.7, 0.15],
    [5, -0.9, 0.13],
    [6, 0.55, 0.11],
  ]) {
    // prettier-ignore
    const a = A(i + 0.5), e = 0.9; // prettier-ignore
    for (const [f, c, o] of [[1, '#5a3038', 0], [0.55, '#c98a5a', 0.02]]) face(out, disc(0, 0, k * f, 9, k * f * 1.4).map(([u, v]) => [cos(a) * (e + o) - sin(a) * u, y + sin(a) * (e + o) + cos(a) * u, z + v]), [cos(a) * 9, y + sin(a) * 9, z], c); // prettier-ignore
  }
  for (const [x, v, z, k] of [[0.86, 0.75, -0.75, 0.2], [0.88, 0.95, -0.6, 0.15], [-0.86, 0.8, 0.2, 0.19]]) out.lathe([x, v, z], [[0.05, -0.05], [k, 0.02], [k * 0.9, 0.05, '#ffd9a0'], [0, 0.06, '#ffd9a0']], W('#e8955a', { seg: 9 })); // prettier-ignore
  out.rod([-0.5, 1.2, 0.5], [-0.95, 1.75, 0.65], 0.13, W('#96593f', { r2: 0.09, seg: 7 }));
  for (const [x, z] of [
    [0.92, 1.0],
    [0.98, 0.72],
    [-0.9, -1.15],
  ]) {
    // prettier-ignore
    out.lathe([x, 0, z], [[0.035, 0], [0.03, 0.16], [0.14, 0.15, '#e8543f'], [0.09, 0.25, '#e8543f'], [0, 0.28, '#e8543f']], W(C.cream, { seg: 9 })); // prettier-ignore
  }
}
/** the bones: skull, ribs and tail come out of a floor of sand */
export function bones(out) {
  const B = '#fff0d2',
    B2 = '#ecd2ae',
    rx = 2.75,
    rz = 3.3,
    N = 22,
    E = (k, i, v) => [cos((i / N) * 2 * PI) * rx * k, v, sin((i / N) * 2 * PI) * rz * k],
    bone = (a, b, r, r2 = r, c = B) => out.rod(a, b, r, W(c, { r2, seg: 6 }));
  // the edge of the dig lies in shade, inside and out; the sand is darker where somebody has dug
  floorOn(out, Array.from({ length: N }, (_, i) => [cos((i / N) * 2 * PI) * rx * 1.13 - 0.05, sin((i / N) * 2 * PI) * rz * 1.11 + 0.05]), '#8d6a74', 0.0205); // prettier-ignore
  const sand = (x, z) => { const k = hypot(x / rx, z / rz); return k < 0.62 ? 0.17 - (0.02 * k) / 0.62 : 0.15 - (0.12 * (k - 0.62)) / 0.38; }, // prettier-ignore
    on = (P, c, d = 0.006) => { const m = P.reduce((q, p) => [q[0] + p[0] / P.length, q[1] + p[1] / P.length], [0, 0]); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; out.poly([[m[0], sand(...m) + d, m[1]], [b[0], sand(...b) + d, b[1]], [a[0], sand(...a) + d, a[1]]], { m: 'mark', c, s: null, two: 1 }); } }; // prettier-ignore
  for (let i = 0; i < N; i++) { const Q = (k, j) => [cos((j / N) * 2 * PI) * rx * k, sin((j / N) * 2 * PI) * rz * k]; on([Q(0.84 + 0.04 * sin(i * 1.7), i), Q(0.84 + 0.04 * sin((i + 1) * 1.7), i + 1), Q(0.985, i + 1), Q(0.985, i)], i % 2 ? '#a5583f' : '#93493c', 0.004); } // prettier-ignore
  on(Array.from({ length: 20 }, (_, i) => [-0.15 + cos((i / 20) * 2 * PI) * (1.05 + 0.1 * sin(i * 2.1)), -0.15 + sin((i / 20) * 2 * PI) * (1.95 + 0.12 * sin(i * 1.7))]), '#b8674a', 0.008); // prettier-ignore
  on(Array.from({ length: 16 }, (_, i) => [-0.12 + cos((i / 16) * 2 * PI) * 0.62, -0.1 + sin((i / 16) * 2 * PI) * 1.45]), '#94493f', 0.012); // prettier-ignore
  // small tracks with three toes: something has walked round the bones, stopped, and gone away again
  for (let i = 0; i < 13; i++) {
    const t = 2.35 - i * 0.2, s2 = i % 2 ? 1 : -1, x = cos(t) * 1.75 + s2 * 0.07 * cos(t), z = sin(t) * 2.3 + s2 * 0.07 * sin(t), a = t - PI / 2; // prettier-ignore
    for (const d of [-0.6, 0, 0.6]) on([[x, z], [x + cos(a + d - 0.18) * 0.09, z + sin(a + d - 0.18) * 0.09], [x + cos(a + d) * 0.15, z + sin(a + d) * 0.15], [x + cos(a + d + 0.18) * 0.09, z + sin(a + d + 0.18) * 0.09]], '#a5583f', 0.012); // prettier-ignore
  }
  // a broad brush, left where the work stopped, and what it has swept clean
  on(
    [
      [1.05, 0.85],
      [1.75, 0.65],
      [1.9, 1.05],
      [1.2, 1.25],
    ],
    '#ffd9a0',
    0.013,
  );
  out.box([1.62, 0.2, 1.12], [0.42, 0.035, 0.045], W('#a8623f', { yaw: 0.5 })), out.box([1.4, 0.2, 1.24], [0.1, 0.05, 0.17], W('#fff1d6', { yaw: 0.5 })), out.box([1.46, 0.205, 1.21], [0.05, 0.055, 0.18], W('#e8443f', { yaw: 0.5 })); // prettier-ignore
  // sand, a border of logs, dunes round the bones
  for (let i = 0; i < N; i++) {
    face(out, [[0, 0.17, 0], E(0.62, i, 0.15), E(0.62, i + 1, 0.15)], [0, 9, 0], '#f0b878');
    face(
      out,
      [E(0.62, i, 0.15), E(0.62, i + 1, 0.15), E(1, i + 1, 0.03), E(1, i, 0.03)],
      [0, 9, 0],
      i % 2 ? '#e8a868' : '#ecb070',
    );
    if (i % 2 === 0)
      out.rod(E(1.02, i, 0.1), E(1.02, i + 1.86, 0.1), 0.11, W(i % 4 ? '#b0704c' : '#9a5c42', { seg: 7 }));
  }
  out.hard({ t: 'cyl', c: out.P(0, 0.07, 0), r: 2.7, h: 0.07 }, { s: 'ground' });
  // the back: a line that comes up, runs along and goes down again
  const spine = (t) => [0.55 * sin(t * 2.6) - 0.2, 0.22 + 1.02 * sin(min(1, max(0, t)) * PI) ** 0.8, -2.2 + t * 4.1];
  for (let i = 0; i < 15; i++) {
    const t = 0.04 + (i / 15) * 0.92,
      p = spine(t),
      q = spine(t + 0.045),
      s = 0.13 * (0.6 + 0.6 * sin(t * PI));
    bone(p, q, s, s * 0.8);
    out.rod(
      [p[0], p[1] + s * 0.5, p[2]],
      [p[0], p[1] + s + 0.2 * sin(t * PI) + 0.05, p[2] + 0.06],
      0.04,
      W(B2, { r2: 0.02, seg: 4 }),
    );
  }
  // seven pairs of ribs, down into the sand
  for (let i = 0; i < 7; i++) {
    const t = 0.24 + i * 0.075,
      p = spine(t),
      k = 0.72 + 0.28 * sin(((i + 1) / 8) * PI);
    for (const s of [-1, 1]) {
      const a = [p[0] + s * 0.55 * k, p[1] - 0.08, p[2] + 0.03],
        b = [p[0] + s * 0.84 * k, p[1] * 0.5, p[2] + 0.1],
        e = [p[0] + s * 0.66 * k, 0.08, p[2] + 0.18];
      bone(p, a, 0.055), bone(a, b, 0.055, 0.05), bone(b, e, 0.05, 0.03, i % 2 ? B2 : B);
    }
  }
  out.hardBox([-0.05, 0.62, -0.3], [1.25, 1.1, 2.3], { s: 'stone' });
  // the tail comes up once more
  const tail = (t) => [0.35 + 1.0 * t, 0.12 + 0.6 * sin(t * PI), 1.9 + 0.75 * sin(t * 2.4)];
  for (let i = 0; i < 8; i++) bone(tail(i / 8), tail((i + 0.75) / 8), 0.1 - i * 0.009, 0.08 - i * 0.009);
  // an arm with three claws, reaching out of the sand
  bone([-1.35, 0.1, -0.7], [-1.6, 0.62, -0.95], 0.07), bone([-1.6, 0.62, -0.95], [-1.75, 0.4, -1.45], 0.06);
  for (const d of [-0.16, 0, 0.16]) bone([-1.75, 0.4, -1.45], [-1.78 + d, 0.42, -1.72], 0.035, 0.03, B2), bone([-1.78 + d, 0.42, -1.72], [-1.8 + d * 1.3, 0.16, -1.88], 0.035, 0.006); // prettier-ignore
  // the skull rests on its chin and smiles, as they all do. It can nod: life.js
  out.hardBox([-0.75, 0.55, -2.35], [0.95, 0.8, 1.2], { s: 'stone' });
}
/** 0, 0, 0 under the back of the head, the snout towards -x.. +z of the piece is its left side: seen from both */
export const skull = (q, B = '#fff0d2', B2 = '#ecd2ae') => {
  const k = 1.15,
    side = [[0.42, 0.18], [0.5, 0.62], [0.28, 0.82], [-0.12, 0.8], [-0.52, 0.58], [-0.86, 0.46], [-0.9, 0.28], [-0.5, 0.24]], // prettier-ignore
    p = ([x, y], z) => [x * k, y * k, z],
    w = (x) => (0.27 - max(0, -x) * 0.13) * k,
    n = side.length;
  for (const s of [-1, 1]) {
    const f = side.map((v) => p(v, s * w(v[0])));
    face(q, f, [0, 0.5, s * 9], s > 0 ? B : tone(B, -0.05));
    const hole = (u, v, r, r2, m = 9) => face(q, disc(u * k, v * k, r, m, r2).map(([a, b]) => [a, b, s * (w(u) + 0.012)]), [0, 0.5, s * 9], '#7a4a5e'); // prettier-ignore
    hole(0.1, 0.62, 0.125, 0.11),
      hole(-0.3, 0.5, 0.13, 0.07, 7),
      hole(-0.72, 0.42, 0.05, 0.035, 7),
      hole(0.32, 0.42, 0.07, 0.1, 7);
    // teeth, blunt ones
    for (let i = 0; i < 8; i++) { const x = -0.84 + i * 0.13; face(q, [[(x - 0.045) * k, 0.27 * k, s * w(x)], [(x + 0.045) * k, 0.27 * k, s * w(x)], [x * k, 0.13 * k, s * w(x)]], [0, 0.3, s * 9], '#ffffff'); } // prettier-ignore
    // the lower jaw
    const j = [[0.44, 0.2], [0.4, 0.02], [-0.4, -0.06], [-0.82, 0.0], [-0.84, 0.1], [-0.3, 0.09]].map((v) => p(v, s * w(v[0]) * 0.86)); // prettier-ignore
    face(q, j, [0, 0.2, s * 9], B2);
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = [side[i], side[(i + 1) % n]],
      m = [(a[0] + b[0]) / 2 + 0.1, (a[1] + b[1]) / 2 - 0.45];
    face(q, [p(a, -w(a[0])), p(b, -w(b[0])), p(b, w(b[0])), p(a, w(a[0]))], [m[0] * 30, 0.45 + m[1] * 30, 0], i < 3 ? B : tone(B, 0.2)); // prettier-ignore
  }
};
/** a heavy ball of stone that floats on water: a child can turn it. The ball is in life.js */
export function basin(out) {
  out.lathe([0, 0, 0], [[0.75, 0], [0.62, 0.14], [0.52, 0.42], [0.66, 0.6], [0.6, 0.64, C.water], [0.36, 0.6, C.water]], W('#8f86b8', { seg: 14 })); // prettier-ignore
  ring(out, 0, 0, 0.8, 1.05, '#5f9a6a', 0.01, { n: 24 });
  out.hard({ t: 'cyl', c: out.P(0, 0.32, 0), r: 0.64, h: 0.32 }, { s: 'stone' });
  out.hard({ t: 'ball', c: out.P(0, 0.95, 0), r: 0.5 }, { s: 'stone' });
}
export { mix, holdOn, hypot };
