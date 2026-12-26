// The rooms upstairs: hall, den, craft room, bedroom, bath.
import { NOOKS, SCREEN } from './plan.js';
import { TURN, leaf } from './shell.js';
import { season, B, Q, hard, WOOD, sofa, table, chest, shelves, small, books, framed, wreath, garland, candle, potted, lantern, rug, spot, cushion, rbox, pic, tone, dice } from './kit.js'; // prettier-ignore
import { bent, track, drapes, plush, GOLD } from './ground.js';
import { dogBed } from './living.js';
const { PI, sin, cos, atan2, hypot } = Math;
const RED = '#c8402f',
  BLACK = WOOD.black,
  { z0, z1, x0, x1 } = TURN;
const rod = (o, a, b, r, c, seg = 7) => o.rod(a, b, r, { ...Q, c, seg });
/** rings one above the other, [height, half as long, half as deep]: a tub, a basin, a basket */
export function oval(o, P, c, { seg = 26, m = 'prop' } = {}) {
  const at = ([y, a, b], i) => [cos((i / seg) * PI * 2) * a, y, sin((i / seg) * PI * 2) * b];
  for (let k = 0; k < P.length - 1; k++)
    for (let i = 0; i < seg; i++) o.poly(P[k + 1][1] ? [at(P[k], i), at(P[k + 1], i), at(P[k + 1], i + 1), at(P[k], i + 1)] : [at(P[k], i), at(P[k + 1], i), at(P[k], i + 1)], { ...Q, m, c: Array.isArray(c) ? c[k] : c }); // prettier-ignore
}
/** a basket full of something soft */
export function basket(o, r = 0.22, h = 0.3, c = '#c9985c', full = ['#e2b45c', '#7fa9a4', '#d9776a']) {
  oval(o, [[0, r * 0.78, r * 0.78], [h * 0.5, r * 0.96, r * 0.96], [h, r, r], [h, r * 0.9, r * 0.9], [h * 0.7, r * 0.86, r * 0.86]], [c, tone(c, 0.08), tone(c, 0.2), tone(c, -0.2)], { seg: 16, m: 'soft' }); // prettier-ignore
  full.forEach((q, i) => o.ball([cos(i * 2.1) * r * 0.36, h * 0.92, sin(i * 2.1) * r * 0.36], r * 0.48, { m: 'soft', s: null, c: q, seg: 10, rings: 6 })); // prettier-ignore
  o.hard({ t: 'cyl', c: o.P(0, h / 2, 0), r, h: h / 2 }, o.o({ s: 'wood' }));
}
/** a round lamp of milk glass on the ceiling. Hangs from 0 */
export function dome(o, { r = 0.19 } = {}) {
  o.drum([0, -0.03, 0], r * 1.06, 0.03, { ...Q, c: '#b9b4ae', seg: 20 });
  o.lathe([0, 0, 0], [[0, -0.03 - r * 0.55], [r * 0.6, -0.03 - r * 0.46], [r * 0.92, -0.03 - r * 0.2], [r, -0.03]], { m: 'glow', s: null, c: '#fff4d6', seg: 20 }); // prettier-ignore
}
// ---------- hall
/** a white door standing open: its hinges at 0, its leaf towards +x, or towards -x with side -1 */
const open =
  (w, side = 1) =>
  (o) => {
    o.in((side * w) / 2, 0, 0, 0, (q) => leaf(q, w, 2.12, 'panel', side));
    hard(o, [side > 0 ? 0 : -w, 0, 0], [side > 0 ? w : 0, 2.12, 0.045]);
  };
export function hall(put, r) {
  const [X0, X1] = r.x, [, Z1] = r.z, [a, b] = SCREEN.x, [e, f] = SCREEN.z, m = (a + b) / 2, c = r.walls.all; // prettier-ignore
  // the short wall between the stairs and the corridor. One comes round its free end
  put((o) => {
    B(o, [a, 0, e], [b, r.h, f], c);
    B(o, [a - 0.016, 0, e - 0.016], [b, 0.15, f + 0.016], WOOD.white);
    hard(o, [a, 0, e], [b, r.h, f], 'wall');
  }, [0, 0, 0]); // prettier-ignore
  put((o) => framed(o, 'red', 0, 1.6, 0.6, 0.78, { mat: 0.1, t: 0.045 }), [m, 0, e], z1);
  put((o) => framed(o, 'peaks', 0, 1.55, 0.58, 0.76, { mat: 0.08, t: 0.045 }), [m, 0, f], z0);
  // the face of the closed room: its door (SHUT), and one large picture before the corner
  put((o) => framed(o, 'boat', 0, 1.6, 0.66, 0.84, { t: 0.055, mat: 0.12 }), [X0, 0, 10.8], x0);
  put((o) => {
    // what somebody pushes out under the door of the DIRECTORS ROOM when you knock: a picture they have just painted
    B(o, [-0.11, 0, -0.14], [0.11, 0.004, 0.14], '#fffaf0');
    pic(o, 'top3', [[-0.09, 0.0105, 0.12], [0.09, 0.0105, 0.12], [0.09, 0.0105, -0.12], [-0.09, 0.0105, -0.12]]);
  }, [-1.25, 0.004, Z1 + 0.16], z1, { live: 'note' }); // prettier-ignore
  put(dome, [-0.4, r.h, 9.8]);
  put(dome, [-0.3, r.h, 12.35]);
}
/** the narrow part of the hallway, between the closed room and the DIRECTORS ROOM, to the den */
export function corridor(put, r) {
  const [X0] = r.x, [, Z1] = r.z; // prettier-ignore
  put((o) => framed(o, 'cat', 0, 1.62, 0.46, 0.62, { t: 0.05, mat: 0 }), [-3.05, 0, Z1], z1);
  put((o) => (B(o, [-0.04, 1.12, 0], [0.04, 1.24, 0.012], '#fffaf0'), B(o, [-0.012, 1.16, 0.012], [0.012, 1.2, 0.02], '#ece4d6')), [-3.75, 0, Z1], z1); // prettier-ignore
  put((o) => {
    // a paper butterfly over the door of the den
    for (const s of [-1, 1]) {
      o.poly([[0, 0, 0.02], [s * 0.1, 0.07, 0.05], [s * 0.12, 0.0, 0.05], [s * 0.05, -0.03, 0.03]], { ...Q, m: 'thin', c: '#d9674f', two: 1 }); // prettier-ignore
      o.poly([[0, 0, 0.02], [s * 0.06, -0.03, 0.03], [s * 0.07, -0.09, 0.04], [s * 0.02, -0.06, 0.03]], { ...Q, m: 'thin', c: '#e9956a', two: 1 }); // prettier-ignore
    }
  }, [X0, 2.44, 12.5], x0, { live: 'butterfly', calm: 1 }); // prettier-ignore
  put(dome, [-3.2, r.h, 12.46]);
}
// ---------- den
const PALE = '#ecc890';
/** a round black clock without its fast hand. h, m: what time it is there */
export function clock(o, h, m, R = 0.155, c = BLACK) {
  o.rod([0, 0, 0], [0, 0, 0.045], R, { ...Q, c, seg: 26 });
  o.rod([0, 0, 0.045], [0, 0, 0.051], R * 0.82, { ...Q, c: '#fffaf0', seg: 24 });
  for (let i = 0; i < 12; i++) o.in(0, 0, 0.056, 0, (q) => q.box([sin((i * PI) / 6) * R * 0.68, cos((i * PI) / 6) * R * 0.68, 0], [R * 0.05, R * (i % 3 ? 0.1 : 0.2), 0.002], { ...Q, m: 'glow', c: '#4b4350', roll: (-i * PI) / 6 })); // prettier-ignore
  for (const [a, l, w] of [[(h + m / 60) * (PI / 6), 0.4, 0.075], [(m * PI) / 30, 0.62, 0.05]]) o.box([sin(a) * R * l * 0.45, cos(a) * R * l * 0.45, 0.053], [R * w, R * l, 0.003], { ...Q, m: 'glow', c: '#35303c', roll: -a }); // prettier-ignore
}
export const tick = (o, R = 0.155) => {
  B(o, [-R * 0.018, -R * 0.2, 0], [R * 0.018, R * 0.72, 0.002], RED, { m: 'glow' });
  B(o, [-R * 0.05, -R * 0.05, 0], [R * 0.05, R * 0.05, 0.004], RED, { m: 'glow' });
};
/** a cloth puppet on a string: a creature dressed for a feast */
function puppet(o, face, robe, trim) {
  const S = (p, k, c, q) => o.ball(p, k, { m: 'soft', s: null, c, seg: 12, rings: 8, ...q });
  rod(o, [0, 0.72, 0.06], [0, 0.86, 0.0], 0.004, '#6b4438', 4);
  o.lathe([0, 0, 0.07], [[0.1, 0], [0.085, 0.2], [0.06, 0.42], [0.025, 0.5]], { m: 'soft', s: null, c: robe, seg: 14 }); // prettier-ignore
  for (const y of [0.03, 0.1, 0.33]) o.lathe([0, y, 0.07], [[0.103 - y * 0.08, 0], [0.102 - y * 0.08, 0.022]], { ...Q, c: trim, seg: 14 }); // prettier-ignore
  for (const s of [-1, 1]) {
    rod(o, [s * 0.045, 0.43, 0.08], [s * 0.13, 0.27, 0.1], 0.02, robe, 8);
    S([s * 0.135, 0.255, 0.105], 0.025, face);
    S([s * 0.055, 0.665, 0.06], 0.03, face);
    S([s * 0.028, 0.6, 0.136], 0.0085, '#2f2838', { seg: 6, rings: 4 });
    S([s * 0.05, 0.575, 0.126], 0.012, '#f0a08c', { seg: 6, rings: 4 });
  }
  S([0, 0.59, 0.07], 0.075, face);
  // it smiles
  bent(o, [[-0.022, 0.572, 0.143], [-0.01, 0.563, 0.146], [0.01, 0.563, 0.146], [0.022, 0.572, 0.143]], 0.0032, '#6b3a3a', 4); // prettier-ignore
  o.lathe([0, 0.65, 0.07], [[0.045, 0], [0.05, 0.025], [0.02, 0.045], [0, 0.1]], { ...Q, m: 'prop', c: '#f0bd4a', seg: 10 }); // prettier-ignore
}
/** a five-pointed star, thick in the middle. Its middle at 0 */
export function star(o, R, c = '#e9b23e') {
  const P = Array.from({ length: 10 }, (_, i) => [sin((i * PI) / 5) * R * (i % 2 ? 0.42 : 1), cos((i * PI) / 5) * R * (i % 2 ? 0.42 : 1)]); // prettier-ignore
  P.forEach((a, i) => {
    const b = P[(i + 1) % 10],
      col = tone(c, i % 2 ? 0.16 : -0.06);
    for (const s of [-1, 1]) o.poly([[0, 0, s * R * 0.22], [a[0], a[1], 0], [b[0], b[1], 0]], { ...Q, m: 'prop', c: col, two: 1 }); // prettier-ignore
  });
}
/** a lantern on a chain, from 0 down to l. gold: the wide one of pierced brass */
function hung(o, l, gold) {
  rod(o, [0, 0, 0], [0, -l + 0.22, 0], 0.005, gold ? '#a8824a' : BLACK, 4);
  if (gold) {
    o.lathe([0, -l, 0], [[0, 0], [0.09, 0.03], [0.13, 0.1], [0.1, 0.18], [0.05, 0.22], [0, 0.25]], { m: 'glow', s: null, c: '#ffd98a', seg: 8, flat: 1 }); // prettier-ignore
    for (const [y, R] of [[0.03, 0.095], [0.1, 0.136], [0.18, 0.106]]) o.lathe([0, -l + y - 0.008, 0], [[R, 0], [R + 0.004, 0.008], [R, 0.016]], { ...Q, c: '#b8863a', seg: 8 }); // prettier-ignore
    return;
  }
  for (const [y, R] of [
    [-0.02, 0.075],
    [0.2, 0.1],
  ])
    o.drum([0, -l + y, 0], R, 0.022, { ...Q, c: BLACK, seg: 14 });
  o.lathe(
    [0, -l + 0.22, 0],
    [
      [0.11, 0],
      [0.04, 0.06],
      [0, 0.07],
    ],
    { ...Q, c: BLACK, seg: 14 },
  );
  o.drum([0, -l, 0], 0.062, 0.2, { m: 'glow', s: null, c: '#ffeec4', seg: 12 });
  for (let i = 0; i < 6; i++) rod(o, [cos(i * 1.047) * 0.068, -l, sin(i * 1.047) * 0.068], [cos(i * 1.047) * 0.08, -l + 0.2, sin(i * 1.047) * 0.08], 0.005, BLACK, 4); // prettier-ignore
}
/** small flags on a line that sags, from a to b */
export function flags(
  o,
  a,
  b,
  { sag = 0.22, n = 11, w = 0.13, cols = ['#4c78b8', '#f6efe0', '#d9483a', '#5a9a62', '#f2c14e'] } = {},
) {
  const at = (t) => a.map((v, i) => v + (b[i] - v) * t - (i === 1 ? sag * 4 * t * (1 - t) : 0)), d = [b[0] - a[0], b[2] - a[2]], L = Math.hypot(...d), u = [d[0] / L, d[1] / L]; // prettier-ignore
  bent(
    o,
    Array.from({ length: 11 }, (_, i) => at(i / 10)),
    0.004,
    '#f3ead6',
    4,
  );
  for (let i = 0; i < n; i++) {
    const p = at((i + 0.5) / n), q = [p[0] - (u[0] * w) / 2, p[1], p[2] - (u[1] * w) / 2], s = [p[0] + (u[0] * w) / 2, p[1], p[2] + (u[1] * w) / 2]; // prettier-ignore
    (o.soft ||= []).push({ P: [o.P(...q), o.P(...s), o.P(s[0], p[1] - w * 1.05, s[2]), o.P(q[0], p[1] - w * 1.05, q[2])], c: cols[i % cols.length], amp: 0.03, ph: i, folds: 0, n: [1, 2] }); // prettier-ignore
  }
}
/** a quilt lying flat: a red border, a ring of patches, and a sun of patches going down in the middle */
function quilt(o, w, d) {
  const L = (x, z, a, b, y, c) => o.poly([[x - a / 2, y, z + b / 2], [x + a / 2, y, z + b / 2], [x + a / 2, y, z - b / 2], [x - a / 2, y, z - b / 2]], { ...Q, m: 'ground', c }); // prettier-ignore
  rbox(o, [0, 0.012, 0], [w, 0.024, d], 0.01, { c: '#e2573a', s: null });
  L(0, 0, w - 0.18, d - 0.18, 0.031, '#fff6e8');
  const e = dice(8), T = ['#3f8f9a', '#4c68b0', '#8fb35a', '#7a5a9a', '#e2a43e']; // prettier-ignore
  const nx = Math.round((w - 0.4) / 0.13), nz = Math.round((d - 0.4) / 0.13); // prettier-ignore
  for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) L(-(w - 0.4) / 2 + ((w - 0.4) * i) / nx, (s * (d - 0.4)) / 2, 0.12, 0.07, 0.038, e.of(T)); // prettier-ignore
  for (let i = 1; i < nz; i++) for (const s of [-1, 1]) L((s * (w - 0.4)) / 2, -(d - 0.4) / 2 + ((d - 0.4) * i) / nz, 0.07, 0.12, 0.038, e.of(T)); // prettier-ignore
  const sun = ['#fbe08a', '#f7c14e', '#f09a3e', '#e8703a', '#d94f5a', '#c4498a', '#8f56a8'],
    R = Math.min(w, d) * 0.27,
    s = R / 4;
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) if (i * i + j * j < 18) L(i * s, j * s, s * 0.94, s * 0.94, 0.038, tone(sun[Math.max(0, Math.min(6, ((j + 4) * 0.8) | 0))], e.in(-0.06, 0.1))); // prettier-ignore
}
/** a bed in the wall. Its wall at 0, the bed behind it. s: at which end the pillow lies */
function nook(o, s, c, blanket, pat) {
  rbox(o, [0, 0.59, -0.55], [2.2, 0.15, 1.04], 0.05, { c: '#fffaf0', s: null, puff: 0.04 });
  rbox(o, [-s * 0.5, 0.65, -0.55], [1.1, 0.09, 1.05], 0.04, { c: blanket, s: null, puff: 0.06 });
  rbox(o, [-s * 0.02, 0.665, -0.55], [0.18, 0.1, 1.055], 0.04, { c: tone(blanket, 0.18), s: null });
  rbox(o, [s * 0.84, 0.73, -0.55], [0.4, 0.17, 0.7], 0.08, { c, s: null, puff: 0.3, roll: s * 0.2 });
  cushion(o, s * 0.5, 0.66, -0.72, '#ffffff', { k: 0.36, yaw: -s * 0.5, pic: pat });
  // small lights along the top, inside
  for (let i = 0; i < 12; i++) o.ball([-1.02 + i * 0.185, 1.66 - Math.abs(sin(i * 1.05)) * 0.07, -0.07], 0.014, { m: 'glow', s: null, c: '#ffe39a', seg: 6, rings: 4 }); // prettier-ignore
}
/** an old wooden ladder leaning on the wall, with weavings over it */
function ladder(o) {
  const c = '#c08a52', at = (y) => 0.3 - y * 0.15; // prettier-ignore
  for (const s of [-1, 1]) rod(o, [s * 0.23, 0, at(0)], [s * 0.2, 1.85, at(1.85)], 0.024, c, 7);
  for (const y of [0.32, 0.68, 1.04, 1.4, 1.72]) rod(o, [-0.22, y, at(y)], [0.22, y, at(y)], 0.016, tone(c, 0.08), 6);
  for (const [
    y,
    h,
    P,
  ] of [[1.4, 0.5, ['#5a4a8a', '#2f6f8f', '#c4496a', '#f2c14e']], [0.8, 0.42, ['#f6efe0', '#4b4350', '#f6efe0', '#c8402f']]]) // prettier-ignore
    P.forEach((q, i) => B(o, [-0.18, y - (h * (i + 1)) / 4, at(y) + 0.02], [0.18, y - (h * i) / 4, at(y) + 0.035], q));
  hard(o, [-0.24, 0, 0], [0.24, 1.6, 0.26]);
}
export function den(put, r) {
  const [X0, X1] = r.x, [Z0, Z1] = r.z, m = (Z0 + Z1) / 2, nx = (NOOKS[0].x[0] + NOOKS[0].x[1]) / 2; // prettier-ignore
  // orange wall: puppets, the bed, four clocks, books
  put((o) => nook(o, 1, '#b9bcc9', '#5f7f9f', 'stripe'), [nx, 0, Z1], z1);
  [
    [10, 10],
    [1, 50],
    [4, 35],
    [7, 20],
  ].forEach(([h, t], i) => {
    const x = nx + 1.2 - i * 0.74;
    put((o) => clock(o, h, t), [x, 2.16, Z1], z1);
    put((o) => tick(o), [x, 2.16, Z1 - 0.056], z1, { live: 'tick' + i });
  });
  put((o) => puppet(o, '#f3d9b0', '#3f9a96', '#f2c14e'), [X1 - 0.44, 1.0, Z1], z1, { live: 'puppet0', calm: 1 });
  put((o) => puppet(o, '#c98a5c', '#d9893a', '#a83a5a'), [X1 - 0.18, 0.94, Z1], z1, { live: 'puppet1', calm: 1 });
  put((o) => {
    shelves(o, { w: 0.42, d: 0.28, h: 2.0, n: 6, c: PALE, back: tone(PALE, -0.12), fill: (q, i, y, a, b, z) => (i === 5 ? (small(q, a + 0.09, y, z + 0.1, 'top', dice(3), 1.2), small(q, b - 0.09, y, z + 0.1, 'jar', dice(8), 1.2)) : books(q, a, b - (i % 3) * 0.06, y, z, i + 31, 0.25)) }); // prettier-ignore
    B(o, [-0.25, 2.04, 0], [0.25, 2.1, 0.33], tone(PALE, 0.08));
    B(o, [-0.28, 2.1, 0], [0.28, 2.14, 0.36], tone(PALE, 0.16));
    for (let i = 0; i < 7; i++) B(o, [-0.23 + i * 0.07, 2.055, 0.33], [-0.195 + i * 0.07, 2.09, 0.342], tone(PALE, 0.2)); // prettier-ignore
  }, [X0 + 1.37, 0, Z1], z1); // prettier-ignore
  // the door stands open, on the grey-green side
  put(open(1.2, -1), [X1 - 0.02, 0, 11.71], -87);
  // grey-green wall: the other bed, a red board, four frames
  put((o) => nook(o, -1, '#e9d6b2', '#d9776a', 'lavender'), [nx, 0, Z0], z0);
  put((o) => {
    // the long red board. What is on it is ours: tops on their way from small to great
    B(o, [-1.15, -0.13, 0], [1.15, 0.13, 0.03], '#8f3436');
    B(o, [-1.12, -0.1, 0.03], [1.12, 0.1, 0.036], '#a94442', { skip: 'z' });
    for (let i = 0; i < 9; i++) {
      const x = -0.98 + i * 0.245, k = 0.03 + i * 0.0042; // prettier-ignore
      o.poly([[x, -k * 1.4, 0.042], [x + k * 1.3, 0.1 * k, 0.042], [x + k * 0.3, k * 0.7, 0.042], [x, k * 1.5, 0.042], [x - k * 0.3, k * 0.7, 0.042], [x - k * 1.3, 0.1 * k, 0.042]], { ...Q, m: 'thin', c: '#fbe6bc' }); // prettier-ignore
    }
  }, [nx, 2.16, Z0], z0); // prettier-ignore
  put((o) => ['wood', 'sea', 'top3', 'hills'].forEach((k, i) => framed(o, k, 0, 1.96 - i * 0.34, 0.25, 0.3, { mat: 0.0, t: 0.022, part: [0, 0.1, 1, 0.94] })), [X0 + 1.37, 0, Z0], z0); // prettier-ignore
  // yellow wall: window with shutters, iron flower, wreath, ladder, the leather sofa
  put((o) => {
    for (const s of [-1, 1]) {
      const a = s * 0.94 - 0.2, b = s * 0.94 + 0.2, c = '#3fa3a0'; // prettier-ignore
      for (const [p, q] of [[[a, 0.86], [a + 0.045, 2.22]], [[b - 0.045, 0.86], [b, 2.22]], [[a, 0.86], [b, 0.93]], [[a, 1.5], [b, 1.56]], [[a, 2.15], [b, 2.22]]]) B(o, [...p, 0], [...q, 0.035], c); // prettier-ignore
      B(o, [a + 0.04, 0.9, 0], [b - 0.04, 2.18, 0.008], tone(c, -0.22));
      for (let i = 0; i < 24; i++) if (i !== 12) o.poly([[a + 0.045, 0.94 + i * 0.05, 0.03], [b - 0.045, 0.94 + i * 0.05, 0.03], [b - 0.045, 0.98 + i * 0.05, 0.01], [a + 0.045, 0.98 + i * 0.05, 0.01]], { ...Q, c: tone(c, 0.1) }); // prettier-ignore
    }
    // iron: a fan of petals between two curls
    const c = '#4b4350';
    for (let i = 0; i <= 8; i++) {
      const a = PI * (0.06 + (i / 8) * 0.88);
      bent(o, [[0, 2.42, 0.02], [cos(a - 0.12) * 0.16, 2.42 + sin(a - 0.12) * 0.16, 0.03], [cos(a) * 0.3, 2.42 + sin(a) * 0.3, 0.02]], 0.0065, c, 4); // prettier-ignore
    }
    bent(o, Array.from({ length: 15 }, (_, i) => [cos((i / 14) * PI) * 0.32, 2.42 + sin((i / 14) * PI) * 0.32, 0.02]), 0.009, c, 5); // prettier-ignore
    for (const s of [-1, 1]) bent(o, Array.from({ length: 16 }, (_, i) => [s * (0.44 + cos(PI - i * 0.42) * (0.12 - i * 0.0062)), 2.45 + sin(i * 0.42) * (0.12 - i * 0.0062), 0.02]), 0.008, c, 5); // prettier-ignore
    o.ball([0, 2.43, 0.03], 0.045, { ...Q, m: 'prop', c: '#7fb0b8', seg: 10, rings: 6 });
    garland(o, [[-0.66, 2.22, 0.06], [-0.3, 2.13, 0.07], [0, 2.2, 0.07], [0.3, 2.13, 0.07], [0.66, 2.22, 0.06]], { seed: 5, k: 0.9 }); // prettier-ignore
    for (const s of [-1, 1]) garland(o, [[s * 0.66, 2.22, 0.06], [s * 0.7, 1.95, 0.06]], { seed: 6 + s, k: 0.8, lights: 0 }); // prettier-ignore
  }, [X0, 0, m], x0); // prettier-ignore
  put((o) => {
    wreath(o, 0, 0, 0.0, 0.21, { bow: 0, seed: 14 });
    o.poly([[0, -0.26, 0.03], [0.07, -0.42, 0.035], [0, -0.62, 0.03], [-0.07, -0.42, 0.035]], { ...Q, m: 'thin', c: '#b8406a' }); // prettier-ignore
  }, [X0, 1.72, Z0 + 0.62], x0); // prettier-ignore
  put(ladder, [X0, 0, Z1 - 0.62], x0);
  put((o) => sofa(o, { w: 2.1, n: 2, c: '#b0774a', pillows: [[-0.6, 'loops', 0.3], [0.3, 'tartan', -0.15], [0.66, 'eye', -0.35]] }), [X0 + 0.02, 0, m], x0); // prettier-ignore
  put((o) => basket(o, 0.23, 0.3), [X0 + 0.36, 0, Z0 + 0.8]);
  // the floor: dark rug with flowers, a quilt, two striped floor cushions
  put((o) => rug(o, 'flowers', 2.5, 1.8, { y: 0.008 }), [X0 + 2.9, 0, m - 0.1]);
  put((o) => quilt(o, 1.15, 1.35), [X0 + 1.8, 0.01, m + 0.86], 97);
  put((o) => rbox(o, [0, 0.1, 0], [0.75, 0.2, 0.5], 0.09, { pic: 'stripe', c: '#fff', s: null, puff: 0.4 }), [X0 + 1.58, 0, m - 0.45], 78); // prettier-ignore
  put((o) => plush(o, 0, 0, 0, 0.95, '#c99462', { yaw: 0 }), [X1 - 0.94, 0, Z0 + 0.32], 24);
  // under the ceiling: a beam, lanterns, small flags, the golden star
  put((o) => {
    B(o, [-0.07, 2.84, Z0 - m + 0.5], [0.07, 3.0, Z1 - m - 0.5], PALE);
    B(o, [-0.077, 2.832, Z0 - m + 0.62], [0.077, 2.852, Z1 - m - 0.62], tone(PALE, -0.14));
    flags(o, [0, 2.84, -1.1], [-1.95, 2.86, -0.9]);
    flags(o, [0, 2.84, 1.2], [1.9, 2.86, 1.1], { n: 10 });
  }, [X0 + 2.3, 0, m], 0, { live: 'beam', calm: 1 }); // prettier-ignore
  put((o) => hung(o, 0.42, 1), [X0 + 2.3, 2.84, m + 0.75], 0, { live: 'brass', calm: 1 });
  put((o) => hung(o, 0.36, 0), [X0 + 2.3, 2.84, m - 0.15], 0, { live: 'lantern', calm: 1 });
  put((o) => (rod(o, [0, 0, 0], [0, -0.24, 0], 0.003, '#f3ead6', 4), o.in(0, -0.46, 0, 0, (q) => star(q, 0.23))), [X1 - 0.94, 3.6, m + 0.12], 70, { live: 'star', calm: 1 }); // prettier-ignore
  put((o) => {
    // beads and a pink tassel
    for (const [k, c] of [[-0.03, '#c4496a'], [0, '#a83a5a'], [0.03, '#d9674f']]) for (let i = 0; i < 9; i++) o.ball([k, -0.06 - i * 0.034, 0], 0.013, { ...Q, m: 'prop', c: i % 3 ? c : '#f2c14e', seg: 6, rings: 4 }); // prettier-ignore
    o.lathe([0, -0.5, 0], [[0.03, 0], [0.022, 0.08], [0.03, 0.12], [0, 0.14]], { m: 'soft', s: null, c: '#e2407a', seg: 9 });
  }, [X0 + 2.3, 2.84, m - 0.85], 0, { live: 'beads', calm: 1 }); // prettier-ignore
}
// ---------- craft room
const RIBBON = ['#fff6e6', '#d9483a', '#f2c14e', '#4c78b8', '#5a9a62', '#e88aa8', '#7a5a9a', '#4b4350', '#f0923e', '#6fb8b0']; // prettier-ignore
/** a row of rolls of ribbon on a rod, a few ends hanging down */
function rolls(o, a, b, y, z, seed) {
  const e = dice(seed), R = 0.082; // prettier-ignore
  rod(o, [a, y + R, z], [b, y + R, z], 0.008, '#d9b98a', 5);
  for (let x = a + 0.03; x < b - 0.03; ) {
    const w = e.in(0.024, 0.05), c = e.of(RIBBON), k = R * e.in(0.82, 1); // prettier-ignore
    o.rod([x, y + R, z], [x + w, y + R, z], k, { ...Q, m: 'soft', c, seg: 8 });
    o.rod([x - 0.003, y + R, z], [x + w + 0.003, y + R, z], k * 0.4, { ...Q, c: '#fff6e6', seg: 5 });
    if (e() < 0.2) B(o, [x + 0.004, y + R - e.in(0.14, 0.24), z + k], [x + w - 0.004, y + R, z + k + 0.003], tone(c, 0.05)); // prettier-ignore
    x += w + 0.012;
  }
}
/** round the colours once, as paper has them */
const RAINBOW = ['#d9483a', '#e8703a', '#f0923e', '#f2b23e', '#f7d45e', '#b9cc5a', '#6fae5a', '#3f9a7c', '#3fa3a0', '#4c94c4', '#4c68b8', '#7a5a9a', '#b05aa0', '#e0709a']; // prettier-ignore
/** one part of a Lil Ripper lying about: a ring with wings, a weight, a tip, a cap */
function part(o, x, y, z, kind, c, k = 1) {
  const R = 0.052 * k, p = { ...Q, m: 'prop', c, seg: k > 1.2 ? 14 : 9 }; // prettier-ignore
  if (kind === 'ring') {
    o.lathe([x, y, z], [[R * 0.55, 0], [R, 0], [R * 1.05, R * 0.25], [R * 0.9, R * 0.45], [R * 0.55, R * 0.45], [R * 0.55, 0]], p); // prettier-ignore
    for (let i = 0; i < 3; i++) o.in(x, y, z, i * 2.094 + 0.4, (q) => q.poly([[R * 0.8, R * 0.42, R * 0.5], [R * 1.5, R * 0.3, -R * 0.1], [R * 0.9, R * 0.42, -R * 0.5]], { ...p, c: tone(c, 0.16), two: 1 })); // prettier-ignore
  } else if (kind === 'weight')
    o.drum([x, y, z], R * 0.8, R * 0.3, { ...p, c: '#c3c8d0' }), o.drum([x, y + R * 0.3, z], R * 0.35, R * 0.08, { ...p, c: '#8f95a2' }); // prettier-ignore
  else if (kind === 'tip')
    o.lathe(
      [x, y, z],
      [
        [0, 0],
        [R * 0.18, R * 0.2],
        [R * 0.5, R * 0.8],
        [R * 0.5, R * 1.1],
        [0, R * 1.1],
      ],
      p,
    );
  else o.ball([x, y + R * 0.4, z], R * 0.62, { ...p, seg: k > 1.2 ? 12 : 8, rings: k > 1.2 ? 7 : 5 });
}
/** a long table with everything on it that one needs. In the middle a Lil Ripper on a stand, half built */
function workbench(o) {
  const c = '#d9a25e', y = 0.78; // prettier-ignore
  table(o, { w: 2.0, d: 0.82, h: y, c, leg: 0.08, shelf: 0.2, t: 0.06 });
  // the light of the lamp on the wood, and a green mat to cut on
  for (const [k, q] of [[1, 0.14], [0.72, 0.3]]) o.poly(Array.from({ length: 28 }, (_, i) => [cos((-i / 28) * PI * 2) * 0.92 * k, y + (k < 1 ? 0.007 : 0.003), sin((-i / 28) * PI * 2) * 0.38 * k]), { ...Q, m: 'mark', c: tone(c, q * 1.4) }); // prettier-ignore
  B(o, [-0.34, y, -0.2], [0.34, y + 0.014, 0.32], '#4f9a86');
  for (let i = 1; i < 7; i++)
    B(o, [-0.34 + i * 0.097, y + 0.01, -0.18], [-0.337 + i * 0.097, y + 0.016, 0.3], '#7fbda9', { m: 'mark' });
  for (let i = 1; i < 5; i++)
    B(o, [-0.32, y + 0.01, -0.2 + i * 0.104], [0.32, y + 0.016, -0.197 + i * 0.104], '#7fbda9', { m: 'mark' });
  // on the stand: tip, weight and ring are on, the cap still hovers on its pin
  o.in(0, y + 0.01, 0.04, 0.5, (q) => {
    q.lathe([0, 0, 0], [[0, 0], [0.11, 0], [0.11, 0.02], [0.045, 0.04], [0.04, 0.09], [0.06, 0.1], [0, 0.1]], { ...Q, m: 'prop', c: '#a8623e', seg: 18 }); // prettier-ignore
    part(q, 0, 0.085, 0, 'tip', '#4b4350', 1.9);
    part(q, 0, 0.19, 0, 'weight', '#c3c8d0', 2.3);
    part(q, 0, 0.225, 0, 'ring', '#e2574a', 2.4);
    rod(q, [0, 0.24, 0], [0, 0.36, 0], 0.012, '#c3c8d0', 7);
    part(q, 0, 0.335, 0, 'cap', '#f2c14e', 1.5);
  });
  // screwdriver, brush, a small pot of paint
  rod(o, [0.16, y + 0.024, 0.24], [0.25, y + 0.024, 0.2], 0.014, '#e2574a', 8);
  rod(o, [0.25, y + 0.024, 0.2], [0.34, y + 0.024, 0.16], 0.005, '#c3c8d0', 5);
  for (const [x, z, k] of [[-0.27, 0.22, '#4c78b8'], [-0.18, 0.27, '#f2c14e'], [-0.29, 0.1, '#e2574a']]) o.drum([x, y + 0.01, z], 0.032, 0.045, { ...Q, m: 'prop', c: '#fffaf0', seg: 12 }), o.drum([x, y + 0.055, z], 0.027, 0.003, { ...Q, m: 'prop', c: k, seg: 12 }); // prettier-ignore
  // trays with parts, sorted
  for (const [x, z, a, l] of [[-0.68, 0.1, 0.08, ['ring', 'cap']], [0.68, 0.12, -0.06, ['weight', 'tip']]]) o.in(x, y, z, a, (q) => { // prettier-ignore
    const w = 0.26, d = 0.2, k = '#a8623e'; // prettier-ignore
    B(q, [-w, 0.004, -d], [w, 0.014, d], tone(k, 0.25), { skip: 'y' });
    for (const s of [-1, 1]) B(q, [s * w - 0.007, 0, -d], [s * w + 0.007, 0.05, d], k), B(q, [-w, 0, s * d - 0.007], [w, 0.05, s * d + 0.007], k);
    B(q, [-w, 0, -0.005], [w, 0.04, 0.005], k);
    for (const u of [-1, 1]) B(q, [u * w * 0.34 - 0.005, 0, -d], [u * w * 0.34 + 0.005, 0.04, d], k);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) part(q, ((i % 3) - 1) * 0.174 + (j - 0.5) * 0.04, 0.014 + j * 0.022, (i < 3 ? -0.1 : 0.1) + (j - 0.5) * 0.03, l[i < 3 ? 0 : 1], RAINBOW[(i * 4 + j * 2 + (x > 0 ? 2 : 0)) % 14], 1.05); // prettier-ignore
  }); // prettier-ignore
  // a drawing of what it will be, and three that are finished
  o.in(0.08, y + 0.006, -0.29, PI, (q) => pic(q, 'top2', [[-0.12, 0, 0.1], [0.12, 0, 0.1], [0.12, 0, -0.1], [-0.12, 0, -0.1]], { part: [0, 0.18, 1, 0.84] })); // prettier-ignore
  [31, 7, 12].forEach((s, i) => small(o, -0.42 + i * 0.13 - 0.1, y, -0.29, 'top', dice(s), 1.5));
  o.drum([0.42, y, -0.27], 0.045, 0.1, { ...Q, m: 'prop', c: '#4c78b8', seg: 12 });
  for (let i = 0; i < 6; i++) rod(o, [0.42, y + 0.05, -0.27], [0.42 + cos(i) * 0.04, y + 0.2, -0.27 + sin(i) * 0.04], 0.006, RAINBOW[i * 2 + 1], 5); // prettier-ignore
  // below: boxes in colours. Beside it two stools
  for (let i = 0; i < 4; i++) rbox(o, [-0.66 + i * 0.44, 0.34, 0], [0.38, 0.22, 0.5], 0.02, { c: ['#3fa3a0', '#f2b23e', '#e0709a', '#7a5a9a'][i], s: null }); // prettier-ignore
  for (const [x, k] of [
    [-0.45, '#e2574a'],
    [0.5, '#3f8f9a'],
  ]) {
    for (let i = 0; i < 4; i++) rod(o, [x + cos(i * 1.571 + 0.785) * 0.17, 0, 0.62 + sin(i * 1.571 + 0.785) * 0.17], [x + cos(i * 1.571 + 0.785) * 0.1, 0.46, 0.62 + sin(i * 1.571 + 0.785) * 0.1], 0.013, '#a8623e', 6); // prettier-ignore
    o.drum([x, 0.46, 0.62], 0.17, 0.05, { ...Q, m: 'soft', c: k, seg: 18 });
    o.hard({ t: 'cyl', c: o.P(x, 0.255, 0.62), r: 0.17, h: 0.255 }, o.o({ s: 'wood' }));
  }
}
export function craft(put, r) {
  const [X0, X1] = r.x, [Z0, Z1] = r.z; // prettier-ignore
  // the ribbon shelf. In front of it stands whoever works at the bench
  put((o) => {
    const c = '#c98f56';
    shelves(o, { w: 1.9, d: 0.38, h: 1.86, n: 5, c, back: '#f6efe2', foot: 0.42, fill: (q, i, y, a, b, z) => {
      const e = dice(i + 60);
      if (i === 1 || i === 2) return rolls(q, a, b, y, 0.2, 70 + i);
      if (i === 3) return rolls(q, a, b, y, 0.2, 90);
      if (i === 0) for (let k = 0; k < 5; k++) q.rod([a + 0.05 + k * 0.34, y + 0.05, 0.12], [a + 0.36 + k * 0.34, y + 0.05, 0.2], 0.04, { ...Q, m: 'soft', c: RIBBON[(k * 3 + 1) % 10], seg: 9 }); // prettier-ignore
      else for (let k = 0; k < 4; k++) rbox(q, [a + 0.24 + k * 0.45, y + 0.1, 0.19], [0.38, 0.2, 0.28], 0.02, { c: ['#f0ddb8', '#7fa9a4', '#e2a47a', '#b9a6d3'][k], s: null }), B(q, [a + 0.18 + k * 0.45, y + 0.07, 0.331], [a + 0.3 + k * 0.45, y + 0.13, 0.334], '#fffaf0'); // prettier-ignore
    } }); // prettier-ignore
    for (let i = 0; i < 2; i++) B(o, [i ? 0.01 : -0.93, 0.1, 0.36], [i ? 0.93 : -0.01, 0.4, 0.385], tone(c, 0.08)), o.ball([i ? 0.47 : -0.47, 0.25, 0.4], 0.018, { ...Q, m: 'prop', c: '#e0b85a', seg: 7, rings: 5 }); // prettier-ignore
  }, [X1, 0, 9.2], x1); // prettier-ignore
  put((o) => {
    for (const [x, k, c] of [[-0.62, 0.17, '#b98a56'], [0.0, 0.2, '#9a6a44'], [0.62, 0.17, '#c9a06a']]) o.in(x, 1.9, 0.2, 0, (q) => { // prettier-ignore
      basket(q, k, 0.17, c, [['#f3ead6', '#7fa9a4', '#e2a47a'], ['#e2b45c', '#d9776a', '#f3ead6'], ['#8fb35a', '#b9a6d3', '#f2c14e']][x < 0 ? 0 : x > 0 ? 2 : 1]);
      bent(q, Array.from({ length: 9 }, (_, i) => [cos((i / 8) * PI) * k, 0.17 + sin((i / 8) * PI) * k * 0.9, 0]), 0.012, tone(c, -0.1), 6);
    });
  }, [X1, 0, 9.2], x1); // prettier-ignore
  put((o) => {
    // the end of a long red ribbon. It hangs from a roll and comes all the way down when somebody pulls
    const n = 16, L = 1.25, X = (i) => 0.02 * sin(i * 0.9), Z = (i) => 0.012 * cos(i * 1.3) + i * 0.002; // prettier-ignore
    for (let i = 0; i < n; i++) o.poly([[X(i) - 0.022, (-L * i) / n, Z(i)], [X(i) + 0.022, (-L * i) / n, Z(i)], [X(i + 1) + 0.022, (-L * (i + 1)) / n, Z(i + 1)], [X(i + 1) - 0.022, (-L * (i + 1)) / n, Z(i + 1)]], { ...Q, m: 'thin', c: i % 2 ? '#d9403a' : '#e2544a', two: 1 }); // prettier-ignore
  }, [X1 - 0.41, 1.28, 9.86], x1, { live: 'ribbon' }); // prettier-ignore
  put((o) => drapes(o, 1.5, -2.2, '#f6ead0', { tie: 0.34, thin: 1 }), [X1, 2.32, 7.2], x1);
  put((o) => {
    // the tops of the curtains, embroidered with a vine
    const w = 0.84, z = 0.17, n = 14, y = (i) => -0.4 - (i % 2 ? 0.045 : 0); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = -w + (i * 2 * w) / n, b = -w + ((i + 1) * 2 * w) / n, q = z + (i % 2 ? 0.018 : 0), p = z + (i % 2 ? 0 : 0.018); // prettier-ignore
      o.poly([[a, y(i), q], [b, y(i + 1), p], [b, 0.02, p], [a, 0.02, q]], { ...Q, m: 'thin', c: i % 2 ? '#f3e0b6' : '#ecd5a4', two: 1 }); // prettier-ignore
    }
    const V = (t) => [-w + 0.06 + t * (2 * w - 0.12), -0.2 + sin(t * PI * 6) * 0.075, z + 0.028];
    bent(o, Array.from({ length: 37 }, (_, i) => V(i / 36)), 0.006, '#b98a4a', 4); // prettier-ignore
    for (let i = 0; i < 18; i++) {
      const [x, v, q] = V((i + 0.5) / 18), s = i % 2 ? 1 : -1; // prettier-ignore
      o.poly([[x, v, q], [x + 0.03, v + s * 0.03, q], [x + 0.03, v + s * 0.075, q], [x - 0.005, v + s * 0.045, q]], { ...Q, m: 'thin', c: '#8fa05a', two: 1 }); // prettier-ignore
      if (i % 3 === 1) for (let k = 0; k < 5; k++) o.poly(Array.from({ length: 6 }, (_, j) => [x + cos(k * 1.257) * 0.022 + cos(j * 1.047) * 0.014, v - s * 0.06 + sin(k * 1.257) * 0.022 + sin(j * 1.047) * 0.014, q + 0.002]), { ...Q, m: 'thin', c: i % 2 ? '#d9675a' : '#e0a03e', two: 1 }); // prettier-ignore
    }
  }, [X1, 2.32, 7.2], x1); // prettier-ignore
  // a small forest: paper in rolls, standing in a long box in front of the curtain
  put((o) => {
    const e = dice(44), w = 0.62, c = '#c9a06a'; // prettier-ignore
    for (const z of [0.16, 0.46]) B(o, [-w, 0.02, z - 0.012], [w, 0.3, z + 0.012], c);
    for (const x of [-w, w]) B(o, [x - 0.012, 0.02, 0.16], [x + 0.012, 0.3, 0.46], tone(c, -0.05));
    B(o, [-w, 0.02, 0.16], [w, 0.05, 0.46], tone(c, -0.12));
    for (let i = 0; i < 30; i++) {
      const x = -w + 0.07 + (i % 10) * 0.122 + ((i / 10) | 0) * 0.02, z = 0.4 - ((i / 10) | 0) * 0.09, h = e.in(0.78, 1.02) + ((i / 10) | 0) * 0.13; // prettier-ignore
      const c = RIBBON[(i * 7 + ((i / 10) | 0) * 3) % 10], to = [x + e.in(-0.02, 0.02), h, z - 0.03]; // prettier-ignore
      o.rod([x, 0.06, z], to, 0.036, { ...Q, m: 'soft', c, seg: 9 });
      if (i % 3 === 0) o.rod([to[0], h, to[2]], [to[0], h + 0.09, to[2]], 0.012, { ...Q, c: '#e8cfa0', seg: 6 });
    }
    hard(o, [-w, 0, 0], [w, 0.95, 0.48]);
  }, [X1, 0, 6.85], x1); // prettier-ignore
  // the desk, cork board, a cabinet with drawers in the corner
  put((o) => {
    const c = '#544a58';
    table(o, { w: 2.0, d: 0.62, h: 0.76, c, leg: 0.05 });
    chest(o, { w: 0.42, d: 0.5, h: 0.65, c: '#f3ead6', rows: [[1, 1], [1, 1], [1, 1]], top: 0 }); // prettier-ignore
  }, [2.65, 0, Z0 + 0.33], z0); // prettier-ignore
  put((o) => {
    // on it: a lamp that bends, pencils, books, a toy that is half finished
    o.drum([-0.7, 0.76, 0.2], 0.08, 0.02, { ...Q, c: '#e8ecee', seg: 16 });
    bent(o, [[-0.7, 0.78, 0.2], [-0.82, 1.06, 0.18], [-0.6, 1.26, 0.26]], 0.011, '#cfd4da');
    o.rod([-0.6, 1.27, 0.26], [-0.55, 1.18, 0.31], 0.035, { ...Q, c: '#e8ecee', r2: 0.085, seg: 14 });
    o.ball([-0.547, 1.176, 0.313], 0.05, { m: 'glow', s: null, c: '#fff0bd', seg: 10, rings: 6 });
    o.drum([-0.32, 0.76, 0.16], 0.04, 0.1, { ...Q, m: 'prop', c: '#4c78b8', seg: 12 });
    for (let i = 0; i < 6; i++) rod(o, [-0.32, 0.8, 0.16], [-0.32 + cos(i) * 0.04, 0.95, 0.16 + sin(i) * 0.04], 0.005, RIBBON[i + 1], 5); // prettier-ignore
    B(o, [-0.16, 0.76, 0.2], [0.34, 0.766, 0.52], '#5a9a80');
    for (const [x, k] of [[-0.02, 5], [0.16, 9], [0.27, 2]]) small(o, x, 0.766, 0.36 + (k % 3) * 0.03, 'top', dice(k), 1.5);
    books(o, 0.52, 0.9, 0.76, 0.08, 51, 0.26);
  }, [2.65, 0, Z0], z0); // prettier-ignore
  put((o) => {
    // cork with small pictures
    const w = 0.66, h = 0.44, y = 1.62; // prettier-ignore
    B(o, [-w, y - h, 0], [w, y + h, 0.03], '#6d5a4c');
    B(o, [-w + 0.05, y - h + 0.05, 0.03], [w - 0.05, y + h - 0.05, 0.036], '#dba768', { skip: 'z' });
    for (const [k, x, v, a] of [['cat', -0.42, 0.17, 0.05], ['top2', -0.16, 0.2, -0.04], ['boat', 0.14, 0.14, 0.03], ['crab', 0.42, 0.2, -0.06], ['house', -0.4, -0.18, -0.05], ['peaks', -0.05, -0.2, 0.04], ['frog', 0.36, -0.17, 0.06]]) { // prettier-ignore
      const P = (p, q) => [x + p * cos(a) - q * sin(a), y + v + p * sin(a) + q * cos(a), 0.042];
      pic(o, k, [P(-0.085, -0.105), P(0.085, -0.105), P(0.085, 0.105), P(-0.085, 0.105)]);
      o.ball(P(0, 0.09), 0.012, { m: 'prop', s: null, c: k.length % 2 ? RED : '#4c78b8', seg: 6, rings: 4 });
    }
  }, [2.45, 0, Z0], z0); // prettier-ignore
  put((o) => (B(o, [-0.045, 0, 0], [0.045, 0.62, 0.025], '#a8623e'), B(o, [-0.08, 0, 0], [0.08, 0.03, 0.13], '#a8623e'), candle(o, 0, 0.03, 0.07, { h: 0.16, r: 0.035 })), [3.75, 1.35, Z0], z0); // prettier-ignore
  put((o) => {
    chest(o, { w: 0.62, d: 0.5, h: 1.08, c: '#e0a862', rows: [[1, 1], [1, 1], [1, 1], [1, 1]] }); // prettier-ignore
    potted(o, -0.12, 1.115, 0.24, { r: 0.08, h: 0.13, c: '#e2b45c', l: 0.2, flower: '#e2574a' });
    small(o, 0.18, 1.115, 0.24, 'ball', dice(14), 1.8);
  }, [5.42, 0, Z0], z0); // prettier-ignore
  // here Lil Rippers are built: a long table under a warm lamp
  put(workbench, [3.35, 0, 7.1]);
  put((o) => {
    // the lamp over it
    o.drum([0, -0.03, 0], 0.06, 0.03, { ...Q, c: BLACK, seg: 14 });
    rod(o, [0, 0, 0], [0, -0.86, 0], 0.007, BLACK, 5);
    for (const s of [-1, 1]) rod(o, [0, -0.62, 0], [s * 0.5, -0.86, 0], 0.005, BLACK, 5);
    B(o, [-0.62, -0.9, -0.04], [0.62, -0.86, 0.04], '#a8623e');
    for (const x of [-0.42, 0, 0.42]) {
      o.lathe([x, -1.12, 0], [[0.17, 0], [0.15, 0.09], [0.06, 0.17], [0.03, 0.23]], { ...Q, m: 'prop', c: x ? '#e2574a' : '#f2b23e', seg: 20 }); // prettier-ignore
      o.lathe([x, -1.12, 0], [[0, 0.012], [0.155, 0.012]], { m: 'glow', s: null, c: '#fff0b8', seg: 20, two: 1 });
      o.ball([x, -1.115, 0], 0.05, { m: 'glow', s: null, c: '#fffbe6', seg: 10, rings: 7 });
    }
  }, [3.35, r.h, 7.1]); // prettier-ignore
  // the rainbow: paper in every colour in a rack beside the door
  put((o) => {
    const w = 0.6, d = 0.4, n = RAINBOW.length, c = '#f6f2ea'; // prettier-ignore
    for (const s of [-1, 1]) for (const z of [0.02, d]) rod(o, [s * w * 0.5, 0, z], [s * w * 0.5, 1.3, z], 0.009, c, 5);
    for (let i = 0; i < n; i++) {
      const y = 0.07 + i * 0.087, k = RAINBOW[n - 1 - i]; // prettier-ignore
      rod(o, [-w / 2, y, d], [w / 2, y, d], 0.005, c, 4);
      B(o, [-w / 2 + 0.02, y + 0.006, 0.03], [w / 2 - 0.02, y + 0.034, d + 0.03 + (i % 3) * 0.014], k);
      B(o, [-w / 2 + 0.05 + (i % 2) * 0.03, y + 0.034, 0.03], [w / 2 - 0.03 - (i % 3) * 0.03, y + 0.05, d + 0.05 - (i % 2) * 0.02], tone(k, 0.2)); // prettier-ignore
    }
    B(o, [-w / 2 - 0.01, 1.3, 0.0], [w / 2 + 0.01, 1.315, d + 0.02], '#4f9a86');
    for (let i = 1; i < 6; i++) B(o, [-w / 2 + i * 0.1, 1.315, 0.02], [-w / 2 + i * 0.1 + 0.004, 1.317, d], '#8fc4b2');
    for (let i = 1; i < 4; i++) B(o, [-w / 2 + 0.02, 1.315, i * 0.1], [w / 2 - 0.02, 1.317, i * 0.1 + 0.004], '#8fc4b2');
    hard(o, [-w / 2, 0, 0], [w / 2, 1.31, d + 0.04]);
  }, [X0, 0, 8.3], x0); // prettier-ignore
  put((o) => {
    shelves(o, { w: 0.86, d: 0.32, h: 1.9, n: 5, c: BLACK, fill: (q, i, y, a, b, z) => {
      if (i % 2) return books(q, a, b - 0.2, y, z, i + 77, 0.26);
      for (let k = 0; k < 2; k++) rbox(q, [a + 0.2 + k * 0.4, y + 0.1, 0.17], [0.34, 0.2, 0.24], 0.02, { c: ['#7fa9a4', '#e2b45c', '#d9776a', '#b9a6d3', '#8fb0c8', '#e2a47a'][(i + k) % 6], s: null }); // prettier-ignore
    } }); // prettier-ignore
  }, [X0, 0, 7.45], x0); // prettier-ignore
  put((o) => track(o, 1.7, 4), [3.4, r.h, 9.1], 8);
  // along the whole wall a string of paper pennants, below it a rainbow, and a board for the tools
  put((o) => {
    const w = 2.1, at = (t) => [-w + 2 * w * t, 2.56 - Math.abs(sin(t * PI * 3)) * 0.13, 0.05]; // prettier-ignore
    bent(o, Array.from({ length: 31 }, (_, i) => at(i / 30)), 0.005, '#c98f56', 4); // prettier-ignore
    for (let i = 0; i < 28; i++) {
      const p = at((i + 0.08) / 28), q = at((i + 0.92) / 28); // prettier-ignore
      o.poly([p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.2, 0.06], q], { ...Q, m: 'thin', c: RAINBOW[i % 14], two: 1 });
    }
  }, [3.5, 0, Z1], z1); // prettier-ignore
  put((o) => {
    // bands beside each other, not one on top of the other
    const P = (R, i) => [cos((i / 20) * PI) * R, 1.28 + sin((i / 20) * PI) * R, 0.008];
    for (let k = 0; k < 6; k++)
      for (let i = 0; i < 20; i++) o.poly([P(0.44 - k * 0.048, i), P(0.44 - k * 0.048, i + 1), P(0.392 - k * 0.048, i + 1), P(0.392 - k * 0.048, i)], { ...Q, m: 'thin', c: RAINBOW[[0, 2, 4, 6, 9, 11][k]] }); // prettier-ignore
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) o.ball([s * 0.29 + (i - 1.5) * 0.085, 1.27 + (i % 2) * 0.035, 0.02], 0.06, { ...Q, m: 'soft', c: '#fffdf6', seg: 10, rings: 6 }); // prettier-ignore
  }, [1.86, 0, Z1], z1); // prettier-ignore
  put((o) => basket(o, 0.24, 0.34, '#b98a56', ['#e2574a', '#f2c14e', '#3fa3a0']), [1.7, 0, Z1 - 0.32]);
  put((o) => {
    const w = 0.42; // prettier-ignore
    B(o, [-w, 1.12, 0], [w, 2.12, 0.025], '#3f8f9a');
    for (let i = 0; i < 8; i++) for (let j = 0; j < 9; j++) B(o, [-w + 0.06 + i * 0.1, 1.2 + j * 0.105, 0.025], [-w + 0.07 + i * 0.1, 1.21 + j * 0.105, 0.0262], '#2f6f7c'); // prettier-ignore
    // scissors, a wooden ruler, a hammer, rolls of tape
    for (const s of [-1, 1]) {
      const R = Array.from({ length: 13 }, (_, i) => [-0.26 + s * 0.045 + cos((i / 12) * PI * 2) * 0.038, 1.6 + sin((i / 12) * PI * 2) * 0.048, 0.045]);
      bent(o, R, 0.01, '#e2574a', 5);
      o.poly([[-0.26 + s * 0.02, 1.64, 0.045 + s * 0.003], [-0.26 + s * 0.04, 1.645, 0.045 + s * 0.003], [-0.26 - s * 0.035, 1.9, 0.045 + s * 0.003]], { ...Q, m: 'thin', c: '#dfe4ea', two: 1 }); // prettier-ignore
    }
    B(o, [-0.09, 1.42, 0.03], [-0.04, 1.98, 0.036], '#f2c98a');
    for (let i = 1; i < 11; i++) B(o, [-0.09, 1.42 + i * 0.05, 0.036], [-0.07 + (i % 2) * 0.01, 1.424 + i * 0.05, 0.042], '#8a5a3a');
    rod(o, [0.08, 1.46, 0.05], [0.08, 1.86, 0.05], 0.014, '#d9a25e', 7);
    rod(o, [0.0, 1.88, 0.05], [0.15, 1.88, 0.05], 0.027, '#8f95a2', 9);
    [[0.27, 1.92, 0], [0.27, 1.72, 4], [0.27, 1.52, 9]].forEach(([x, y, k]) => o.rod([x, y, 0.03], [x, y, 0.08], 0.075, { ...Q, m: 'soft', c: RAINBOW[k], seg: 18 }) || o.rod([x, y, 0.079], [x, y, 0.083], 0.04, { ...Q, c: '#fff6e6', seg: 14 })); // prettier-ignore
    B(o, [-w, 1.2, 0.02], [w, 1.225, 0.13], '#a8623e');
    ['top', 'jar', 'top', 'ball', 'top'].forEach((k, i) => small(o, -0.32 + i * 0.16, 1.225, 0.075, k, dice(i * 5 + 2), 1.2));
  }, [4.76, 0, Z1], z1); // prettier-ignore
  // the wall beside the door: wrapping paper on rails, and what has already been wrapped
  put((o) => {
    const P = ['#d9483a', '#f2c14e', '#3fa3a0', '#e88aa8', '#fff6e6', '#4c78b8', '#8fb35a']; // prettier-ignore
    for (const s of [-1, 1]) B(o, [s * 0.92 - 0.035, 0.86, 0], [s * 0.92 + 0.035, 2.14, 0.05], '#c98f56');
    for (let i = 0; i < 4; i++) {
      const y = 1.98 - i * 0.29;
      o.rod([-0.92, y, 0.1], [0.92, y, 0.1], 0.012, { ...Q, c: '#d9b98a', seg: 6 });
      for (let k = 0; k < 2; k++) {
        const c = P[(i * 2 + k) % 7], a = k ? 0.05 : -0.84, b = k ? 0.84 : -0.05; // prettier-ignore
        o.rod([a, y, 0.1], [b, y, 0.1], 0.058, { ...Q, m: 'soft', c, seg: 14 });
        B(o, [a, y - 0.17 - ((i + k) % 2) * 0.05, 0.152], [b, y, 0.156], tone(c, 0.07));
        for (let j = 0; j < 9; j++) o.poly(Array.from({ length: 6 }, (_, q) => [a + 0.05 + j * 0.088 + cos((q / 6) * PI * 2) * 0.014, y - 0.05 - (j % 2) * 0.06 + sin((q / 6) * PI * 2) * 0.014, 0.158]), { ...Q, m: 'thin', c: (i + k) % 2 ? '#fff6e6' : tone(c, -0.22) }); // prettier-ignore
      }
    }
  }, [3.3, 0, Z1], z1); // prettier-ignore
  put((o) => {
    chest(o, { w: 1.7, d: 0.42, h: 0.62, c: '#f3ead6', rows: [[1, 3, 'door']], knob: '#c98f56' }); // prettier-ignore
    const gift = (x, y, z, w, h, d, c, b, yaw = 0) => o.in(x, y, z, yaw, (q) => {
      rbox(q, [0, h / 2, 0], [w, h, d], 0.012, { c, s: null });
      hard(q, [-w / 2, 0, -d / 2], [w / 2, h, d / 2]);
      B(q, [-0.02, 0.012, -d / 2 - 0.006], [0.02, h + 0.006, d / 2 + 0.006], b);
      B(q, [-w / 2 - 0.006, 0.012, -0.02], [w / 2 + 0.006, h + 0.006, 0.02], b);
      for (const s of [-1, 1]) q.ball([s * 0.045, h + 0.03, 0], 0.036, { m: 'soft', s: null, c: tone(b, 0.08), seg: 8, rings: 5 }); // prettier-ignore
    }); // prettier-ignore
    gift(-0.52, 0.655, 0.21, 0.42, 0.26, 0.3, '#d9483a', '#fff6e6');
    gift(-0.5, 0.92, 0.21, 0.26, 0.16, 0.22, '#3fa3a0', '#f2c14e', 0.3);
    gift(0.02, 0.655, 0.2, 0.3, 0.36, 0.28, '#f2c14e', '#4c78b8', -0.12);
    gift(0.5, 0.655, 0.22, 0.46, 0.18, 0.32, '#e88aa8', '#fff6e6', 0.08);
    potted(o, 0.52, 0.86, 0.2, { r: 0.07, h: 0.1, c: '#fffaf0', l: 0.2 });
  }, [3.3, 0, Z1], z1); // prettier-ignore
  // a round rug of plaited cloth, and paper birds over the table
  // its rings lie beside each other in one plane
  put((o) => ['#c8506a', '#f3e2c4', '#3f8f9a', '#f2c14e', '#7a5a9a', '#f3e2c4', '#e2734a'].forEach((c, i) => {
    const P = (l, k) => [cos((-k / 40) * PI * 2) * (1.42 - l * 0.17), 0.012, sin((-k / 40) * PI * 2) * (1.24 - l * 0.17)];
    if (i === 6) return o.poly(Array.from({ length: 40 }, (_, k) => P(i, k)), { ...Q, m: 'ground', c });
    for (let k = 0; k < 40; k++) o.poly([P(i, k), P(i, k + 1), P(i + 1, k + 1), P(i + 1, k)], { ...Q, m: 'ground', c });
  }), [3.35, 0, 7.1]); // prettier-ignore
  put((o) => {
    for (const s of [-1, 1]) rod(o, [s * 0.36, -0.34, 0], [0, -0.3, 0], 0.005, '#c98f56', 5);
    rod(o, [0, 0, 0], [0, -0.3, 0], 0.003, '#8d8a90', 4);
    rod(o, [0, -0.44, -0.26], [0, -0.44, 0.26], 0.005, '#c98f56', 5);
    rod(o, [0, -0.3, 0], [0, -0.44, 0], 0.003, '#8d8a90', 4);
    for (const [x, z, y, c, a] of [[-0.36, 0, -0.56, '#d9483a', 0.4], [0.36, 0, -0.62, '#4c78b8', 2.2], [0, -0.26, -0.72, '#f2c14e', 1.2], [0, 0.26, -0.66, '#5a9a62', 3.6]]) { // prettier-ignore
      rod(o, [x, x ? -0.34 : -0.44, z], [x, y + 0.05, z], 0.002, '#8d8a90', 3);
      o.in(x, y, z, a, (q) => {
        for (const s of [-1, 1]) {
          q.poly([[0, 0, 0.05], [s * 0.13, 0.09, -0.02], [0, 0, -0.06]], { ...Q, m: 'thin', c: tone(c, 0.12), two: 1 }); // prettier-ignore
          q.poly([[0, 0.05, 0.02], [s * 0.012, 0, 0.12], [s * 0.012, 0, -0.13], [0, 0.03, -0.06]], { ...Q, m: 'thin', c, two: 1 }); // prettier-ignore
        }
        q.poly([[0, 0.02, 0.1], [0, 0.09, 0.15], [0, 0.07, 0.2], [0, 0.03, 0.13]], { ...Q, m: 'thin', c, two: 1 });
      });
    }
  }, [4.75, r.h, 6.0], 0, { live: 'birds', calm: 1 }); // prettier-ignore
}
// ---------- bedroom
const DARK = '#6a3f34';
export function bedroom(put, r) {
  const [X0, X1] = r.x, [Z0, Z1] = r.z, bx = 4.28; // prettier-ignore
  put((o) => {
    const w = 1.75, l = 2.02, g = '#a4a7b4'; // prettier-ignore
    B(o, [-w / 2 - 0.04, 0, 0], [w / 2 + 0.04, 1.15, 0.07], DARK);
    B(o, [-w / 2 - 0.08, 1.15, -0.0], [w / 2 + 0.08, 1.21, 0.11], tone(DARK, 0.12));
    B(o, [-w / 2 + 0.08, 0.62, 0.07], [w / 2 - 0.08, 1.08, 0.077], tone(DARK, 0.08), { skip: 'z' });
    B(o, [-w / 2, 0.1, 0.05], [w / 2, 0.33, l - 0.03], DARK);
    B(o, [-w / 2 - 0.03, 0, l - 0.08], [w / 2 + 0.03, 0.44, l], tone(DARK, 0.06));
    rbox(o, [0, 0.43, l / 2 + 0.0], [w - 0.02, 0.24, l - 0.12], 0.07, { c: '#fff8ec', s: null });
    rbox(o, [0, 0.475, l / 2 + 0.26], [w + 0.06, 0.27, l - 0.6], 0.07, { c: g, s: null, puff: 0.04 });
    for (let i = 1; i < 9; i++) B(o, [-w / 2 + 0.05, 0.6, 0.62 + i * 0.15], [w / 2 - 0.05, 0.613, 0.626 + i * 0.15], tone(g, -0.1), { skip: 'xXyzZ' }); // prettier-ignore
    rbox(o, [0, 0.6, 0.66], [w + 0.02, 0.05, 0.3], 0.02, { c: tone(g, 0.2), s: null });
    for (const s of [-1, 1]) rbox(o, [s * 0.44, 0.7, 0.27], [0.74, 0.44, 0.17], 0.08, { c: tone(g, 0.12), s: null, pitch: -0.5, puff: 0.3 }); // prettier-ignore
    cushion(o, -0.46, 0.6, 0.5, '#fff', { k: 0.42, lean: 0.5, yaw: 0.12, pic: 'lavender' });
    cushion(o, 0.46, 0.6, 0.5, '#fff', { k: 0.42, lean: 0.5, yaw: -0.12, pic: 'lavender' });
    cushion(o, 0, 0.6, 0.58, '#7a4f78', { k: 0.36, lean: 0.5 });
    o.in(-0.4, 0.6, 1.5, 0, (q) => dogBed(q, { r: 0.3, c: '#d9d8de', pad: '#fbf7f0' }));
    hard(o, [-w / 2, 0, 0], [w / 2, 0.6, l], 'soft');
    hard(o, [-w / 2, 0.5, 0], [w / 2, 1.2, 0.1]);
  }, [bx, 0, Z1], z1); // prettier-ignore
  put((o) => framed(o, 'nest', 0, 1.86, 0.92, 0.8, { t: 0.09, mat: 0, c: '#46434e', part: [0, 0.18, 1, 0.88] }), [bx, 0, Z1], z1); // prettier-ignore
  put(open(1.2), [X0 + 0.06, 0, Z0 + 0.02], -3);
  for (const [x, w] of [[5.46, 0.44], [3.21, 0.28]]) put((o) => { // prettier-ignore
    table(o, { w, d: 0.36, h: 0.56, c: '#b8763e', leg: 0.035, shelf: 0.18 });
    if (w > 0.4) {
      o.drum([0, 0.56, 0], 0.07, 0.02, { ...Q, c: '#5d4a44', seg: 14 });
      bent(o, [[0, 0.57, 0], [0, 0.95, 0], [0.05, 1.02, 0.02], [0.12, 0.98, 0.04]], 0.01, '#5d4a44');
      o.lathe([0.12, 0.88, 0.04], [[0.085, 0], [0.06, 0.07], [0.015, 0.1]], { ...Q, m: 'glow', c: '#fff3d2', seg: 14 });
    } else small(o, 0, 0.56, 0, 'jar', dice(3), 1.7);
  }, [x, 0, Z1 - 0.2], z1); // prettier-ignore
  put((o) => {
    // a bench with slats at the foot of the bed, looking into the room
    const c = '#6a4238', w = 1.24, d = 0.44; // prettier-ignore
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 0.03);
      B(o, [x - 0.03, 0, 0], [x + 0.03, 0.86, 0.06], c);
      B(o, [x - 0.03, 0, d - 0.06], [x + 0.03, 0.62, d], c);
      B(o, [x - 0.035, 0.6, 0.02], [x + 0.035, 0.64, d + 0.02], tone(c, 0.1));
      B(o, [x - 0.02, 0.14, 0.05], [x + 0.02, 0.2, d - 0.05], c, { skip: 'zZ' });
    }
    B(o, [-w / 2 + 0.008, 0.38, 0.012], [w / 2 - 0.008, 0.44, d + 0.008], tone(c, 0.06));
    B(o, [-w / 2, 0.8, 0.01], [w / 2, 0.9, 0.05], tone(c, 0.1));
    for (let i = 0; i < 6; i++) B(o, [-0.48 + i * 0.176, 0.44, 0.015], [-0.4 + i * 0.176, 0.8, 0.04], c);
    rbox(o, [0.3, 0.48, 0.24], [0.42, 0.08, 0.3], 0.03, { c: '#b9a6d3', s: null });
    hard(o, [-w / 2, 0, 0], [w / 2, 0.45, d]);
    hard(o, [-w / 2, 0.45, 0], [w / 2, 0.88, 0.06]);
  }, [bx, 0, Z1 - 2.1], z1); // prettier-ignore
  // window side: white curtains to the floor, oak dresser, clock
  put((o) => drapes(o, 1.8, -2.22, '#fffaf0', { tie: 0.36, thin: 1, z: 0.13 }), [X1, 2.32, Z0 + 2.74], x1);
  put((o) => {
    chest(o, { w: 0.96, d: 0.46, h: 0.92, c: '#b0703c', rows: [[1.1, 1], [1.1, 1], [0.8, 2]] }); // prettier-ignore
    potted(o, 0.26, 0.955, 0.22, { r: 0.08, h: 0.12, c: '#fff6e6', l: 0.2, flower: '#f2c14e' });
    small(o, -0.26, 0.955, 0.2, 'jar', dice(9), 2);
    small(o, -0.05, 0.955, 0.24, 'top', dice(7), 1.7);
  }, [X1, 0, Z0 + 1.34], x1); // prettier-ignore
  put((o) => framed(o, 'gull', 0, 2.12, 0.5, 0.42, { mat: 0.06, part: [0, 0.2, 1, 0.75] }), [X1, 0, Z0 + 1.29], x1);
  put((o) => clock(o, 9, 12, 0.14, '#5d4a44'), [X1, 1.66, Z0 + 1.29], x1);
  put((o) => tick(o, 0.14), [X1 - 0.056, 1.66, Z0 + 1.29], x1, { live: 'tick' });
  put((o) => {
    framed(o, 'wood', 0, 1.9, 0.36, 0.46, { c: GOLD, mat: 0.05 });
    B(o, [-0.17, 1.46, 0], [0.17, 1.5, 0.17], '#c98a4e');
    B(o, [-0.13, 1.4, 0], [0.13, 1.46, 0.13], '#b8763e');
    B(o, [-0.08, 1.22, 0], [0.08, 1.4, 0.08], '#c98a4e');
    small(o, 0, 1.5, 0.08, 'top', dice(33), 1.3);
  }, [X1, 0, Z1 - 0.58], x1); // prettier-ignore
  // the corner: slate round a fire
  put((o) => {
    B(o, [-0.86, 0, -0.03], [0.86, r.h, 0], r.walls.x1);
    const e = dice(5);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if (i === 0 || i === 4 || j === 4) B(o, [-0.6 + i * 0.24 + 0.005, j * 0.26 + 0.005, 0], [-0.36 + i * 0.24 - 0.005, j * 0.26 + 0.255, 0.035], tone('#747987', e.in(-0.14, 0.14))); // prettier-ignore
    B(o, [-0.36, 0.0, 0], [0.36, 1.04, 0.012], '#2f2b36');
    B(o, [-0.36, 0, 0.012], [0.36, 0.12, 0.07], '#4b4350');
    for (const s of [-1, 1]) rod(o, [-0.2, 0.17, 0.05], [0.2, 0.17 + s * 0.03, 0.06], 0.035, '#7a4a36', 8);
    if (!season.summer) for (const [x, h] of [[-0.18, 0.24], [-0.06, 0.36], [0.07, 0.3], [0.18, 0.22]]) (o.flames ||= []).push([...o.P(x, 0.18, 0.07), h]); // prettier-ignore
    B(o, [-0.62, 0, 0], [0.62, 0.035, 0.36], '#6a6f7c');
    B(o, [-0.66, 1.58, 0], [0.66, 2.34, 0.05], '#4b4654');
    B(o, [-0.63, 1.61, 0.05], [0.63, 2.31, 0.057], '#2f3348', { skip: 'z' });
    o.poly([[-0.4, 1.61, 0.064], [0.1, 1.61, 0.064], [0.45, 2.31, 0.064], [-0.05, 2.31, 0.064]], { ...Q, c: '#3b4058' });
    hard(o, [-0.9, 0, -0.5], [0.9, 2.85, 0.05], 'wall');
  }, [X1 - 0.58, 0, Z0 + 0.58], -45); // prettier-ignore
  // the wall with the door: a brown sofa, a tall pine chest, a mirror with a wavy edge
  put((o) => sofa(o, { w: 1.62, n: 2, d: 0.9, c: '#8a7060', pillows: [[-0.48, '#a98aa6', 0.3], [-0.18, 'eye', 0.05], [0.48, 'lavender', -0.3]] }), [X0, 0, Z0 + 2.34], x0); // prettier-ignore
  put((o) => {
    // a tall lamp with a wooden bowl that lights the ceiling
    o.drum([0, 0, 0], 0.13, 0.025, { ...Q, c: '#5d4a44', seg: 16 });
    rod(o, [0, 0, 0], [0, 1.56, 0], 0.014, '#5d4a44', 7);
    o.lathe([0, 1.54, 0], [[0.03, 0], [0.12, 0.05], [0.21, 0.13], [0.2, 0.13]], { ...Q, m: 'prop', c: '#b8763e', seg: 18 });
    o.drum([0, 1.655, 0], 0.19, 0.006, { m: 'glow', s: null, c: '#ffeec4', seg: 18 });
    o.hard({ t: 'cyl', c: o.P(0, 0.8, 0), r: 0.06, h: 0.8 }, o.o({ s: 'metal' }));
  }, [X0 + 0.24, 0, Z0 + 3.37]); // prettier-ignore
  put((o) => {
    chest(o, { w: 0.8, d: 0.44, h: 1.14, c: '#e0a05a', rows: [[1.1, 1], [1.1, 1], [1.1, 1], [0.8, 2]] }); // prettier-ignore
    const P = (k) => Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * PI * 2, R = 1 + 0.09 * sin(a * 3 + 0.6); return [cos(a) * (0.27 - k) * R, 1.6 + sin(a) * (0.4 - k) * R]; }); // prettier-ignore
    o.prism(P(0), 0.02, 0.05, { ...Q, c: '#8a5638' });
    o.poly(P(0.035).map(([x, y]) => [x, y, 0.058]), { ...Q, c: '#cfe0e4' });
    small(o, -0.3, 1.175, 0.24, 'jar', dice(2), 1.7);
    plush(o, 0.3, 1.175, 0.24, 0.42, '#5f9a7a', { belly: '#cfe3b8' });
  }, [X0, 0, Z1 - 0.64], x0); // prettier-ignore
  put((o) => {
    // thin black arms with candles
    const c = BLACK, y = -0.72; // prettier-ignore
    o.drum([0, -0.025, 0], 0.065, 0.025, { ...Q, c, seg: 14 });
    rod(o, [0, 0, 0], [0, y, 0], 0.009, c, 6);
    for (let i = 0; i < 4; i++) {
      const k = cos(i * 1.571 + 0.4), s = sin(i * 1.571 + 0.4); // prettier-ignore
      bent(o, [[0, y, 0], [k * 0.12, y - 0.06, s * 0.12], [k * 0.26, y - 0.05, s * 0.26], [k * 0.36, y + 0.04, s * 0.36]], 0.009, c);
      o.drum([k * 0.36, y + 0.04, s * 0.36], 0.036, 0.012, { ...Q, c, seg: 10 });
      o.drum([k * 0.36, y + 0.05, s * 0.36], 0.011, 0.1, { ...Q, c: '#fff1d6', seg: 7 });
      o.ball([k * 0.36, y + 0.17, s * 0.36], 0.018, { m: 'glow', s: null, c: '#fff0bd', seg: 7, rings: 6 });
    }
  }, [3.4, r.h, Z0 + 1.64]); // prettier-ignore
  for (const [x, z] of [
    [2.2, Z0 + 0.94],
    [2.2, Z1 - 1],
  ])
    put((o) => spot(o, 0, 0, 0), [x, r.h - 0.003, z]);
}
/** the way from the bedroom to the bath: a beam over the opening, lamps on the wall */
export function dress(put, r) {
  const [X0, X1] = r.x, [Z0] = r.z; // prettier-ignore
  put((o) => {
    B(o, [X0, 2.14, Z0 - 0.175], [X1, 2.24, Z0 + 0.12], '#fffaf0');
  }, [0, 0, 0]); // prettier-ignore
  for (const z of [Z0 + 0.28, Z0 + 1.52]) put((o) => {
    B(o, [-0.05, -0.05, 0], [0.05, 0.05, 0.02], '#b5b8c0');
    bent(o, [[0, 0, 0.02], [0, 0.05, 0.09], [0, 0.03, 0.14]], 0.009, '#b5b8c0', 5);
    o.lathe([0, -0.09, 0.14], [[0.075, 0], [0.05, 0.07], [0.02, 0.12]], { ...Q, m: 'glow', c: '#fff3d2', seg: 14 });
  }, [X0, 1.78, z], x0); // prettier-ignore
  put((o) => (framed(o, 'bridge', -0.3, 1.6, 0.42, 0.52, {}), framed(o, 'sea', 0.3, 1.6, 0.42, 0.52, {})), [X1, 0, Z0 + 0.87], x1); // prettier-ignore
}
// ---------- bath
/** a lamp like a flower: petals of milk glass with dark edges. Hangs from 0 */
function petals(o) {
  const c = '#4b4350';
  o.drum([0, -0.03, 0], 0.08, 0.03, { ...Q, c, seg: 16 });
  rod(o, [0, 0, 0], [0, -0.36, 0], 0.006, c, 5);
  for (let i = 0; i < 6; i++)
    o.in(0, 0, 0, (i / 6) * PI * 2, (q) => {
      const L = [[-0.05, -0.36, 0.05], [0.05, -0.36, 0.05], [0.115, -0.5, 0.17], [0.1, -0.6, 0.19], [0.0, -0.65, 0.185], [-0.1, -0.6, 0.19], [-0.115, -0.5, 0.17]]; // prettier-ignore
      q.poly(L, { ...Q, m: 'glow', c: '#fdf0da', two: 1 });
      bent(q, [...L.slice(1), L[0]], 0.006, c, 4);
      const T = [
        [-0.035, -0.34, 0.05],
        [0.035, -0.34, 0.05],
        [0.0, -0.22, 0.1],
      ];
      q.poly(T, { ...Q, m: 'glow', c: '#fdf0da', two: 1 });
      bent(q, [...T, T[0]], 0.004, c, 4);
    });
}
/** a small yellow duck */
export function duck(o, k = 1) {
  const S = (p, r, c, e) => o.ball(p.map((v) => v * k), r * k, { m: 'prop', s: null, c, seg: 12, rings: 8, ...e }); // prettier-ignore
  S([0, 0.045, 0], 0.055, '#ffd23e');
  S([0, 0.05, -0.05], 0.03, '#ffd23e');
  S([0, 0.12, 0.035], 0.038, '#ffd23e');
  S([0, 0.113, 0.076], 0.014, '#f0803a');
  for (const s of [-1, 1]) S([s * 0.018, 0.13, 0.065], 0.006, '#2f2838', { seg: 6, rings: 4 }), S([s * 0.045, 0.055, 0], 0.028, '#fbc02e'); // prettier-ignore
}
export const TUB = { x: 2.3, z: 21.47, top: 0.56 };
/** a grey washstand: white top, wide mirror, a row of lamps. w: how wide */
function washstand(o, w) {
  const c = '#8a8d98', h = w / 2, d = h - 0.36; // prettier-ignore
  chest(o, { w, d: 0.52, h: 0.8, c, rows: [[1, 1]], top: null, knob: '#d5d8dc' });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const a = s > 0 ? 0.34 : -0.34 - d, y = 0.1 + i * 0.225; // prettier-ignore
    B(o, [a, y, 0.536], [a + d, y + 0.205, 0.556], tone(c, 0.08), { skip: 'z' });
    o.ball([a + d / 2, y + 0.12, 0.565], 0.022, { ...Q, m: 'prop', c: '#d5d8dc', seg: 8, rings: 5 });
  } // prettier-ignore
  B(o, [-0.32, 0.1, 0.536], [0.32, 0.755, 0.556], tone(c, 0.08), { skip: 'z' });
  B(o, [-0.26, 0.16, 0.556], [0.26, 0.695, 0.563], tone(c, -0.04), { skip: 'z' });
  B(o, [-h - 0.02, 0.8, 0], [h + 0.02, 0.86, 0.57], '#fffaf2');
  B(o, [-h, 0.86, 0], [h, 0.98, 0.02], '#fffaf2');
  B(o, [-0.25, 0.861, 0.14], [0.25, 0.867, 0.44], '#dfe3e6', { skip: 'xXyzZ' });
  bent(
    o,
    [
      [0, 0.86, 0.08],
      [0, 1.02, 0.08],
      [0, 1.03, 0.2],
    ],
    0.014,
    '#b5b8c0',
    8,
  );
  B(o, [-h + 0.02, 1.06, 0], [h - 0.02, 1.92, 0.014], '#e4e8ea');
  B(o, [-h + 0.04, 1.08, 0.014], [h - 0.04, 1.9, 0.021], '#c4dbe0', { skip: 'z' });
  for (const [x, k] of [[-h * 0.7, 0.16], [h * 0.1, 0.09]]) o.poly([[x, 1.08, 0.028], [x + k, 1.08, 0.028], [x + k + 0.3, 1.9, 0.028], [x + 0.3, 1.9, 0.028]], { ...Q, m: 'thin', c: '#d9eaec' }); // prettier-ignore
  rod(o, [-0.36, 2.04, 0.07], [0.36, 2.04, 0.07], 0.012, '#b5b8c0', 7);
  for (let i = 0; i < 4; i++) o.lathe([-0.3 + i * 0.2, 1.9, 0.09], [[0.05, 0], [0.038, 0.13]], { ...Q, m: 'glow', c: '#ffe9b4', seg: 12 }); // prettier-ignore
  hard(o, [-h, 0, 0], [h, 0.88, 0.56]);
}
export function bath(put, r) {
  const [X0, X1] = r.x, [Z0, Z1] = r.z, [a, b] = [1.2, 3.34], front = Z0 + 2.36, dark = r.walls.z1, pale = r.walls.all; // prettier-ignore
  // the tub stands in a place of its own, dark on three sides, under the window
  put((o) => {
    for (const [x, s] of [[a, 1], [b, -1]]) {
      const [p, q] = s > 0 ? [x - 0.1, x] : [x, x + 0.1]; // prettier-ignore
      B(o, [p, 0, front], [q, r.h, Z1], dark);
      B(o, [p, 0, front - 0.012], [q, r.h, front], pale);
      B(o, [x + (s > 0 ? 0 : -0.016), 0, front], [x + (s > 0 ? 0.016 : 0), 0.15, Z1], WOOD.white);
      hard(o, [p, 0, front], [q, r.h, Z1], 'wall');
    }
    B(o, [a, 0, Z1 - 0.016], [b, 0.15, Z1], WOOD.white);
  }, [0, 0, 0]); // prettier-ignore
  put((o) => {
    // long along x here, turned on the spot
    const W = '#fffdf8';
    oval(o, [[0, 0.68, 0.26], [0.1, 0.74, 0.31], [0.35, 0.83, 0.38], [0.56, 0.88, 0.42], [0.575, 0.87, 0.41], [0.56, 0.84, 0.38], [0.44, 0.8, 0.35]], [W, W, W, W, W, tone(W, -0.1)]); // prettier-ignore
    o.poly(Array.from({ length: 26 }, (_, i) => [cos((-i / 26) * PI * 2) * 0.81, 0.45, sin((-i / 26) * PI * 2) * 0.355]), { ...Q, m: 'glow', c: '#a9dbe0' }); // prettier-ignore
    const e = dice(71);
    for (let i = 0; i < 22; i++) o.ball([-0.45 + e.in(-0.3, 0.32), 0.45, e.in(-0.24, 0.24)], e.in(0.04, 0.08), { m: 'soft', s: null, c: '#ffffff', seg: 9, rings: 6 }); // prettier-ignore
    B(o, [0.02, 0.575, -0.46], [0.2, 0.6, 0.46], '#c98a4e');
    candle(o, 0.11, 0.6, -0.1, { h: 0.07, r: 0.035 });
    small(o, 0.11, 0.6, 0.12, 'jar', dice(4), 1.2);
    for (const [x, c] of [[0.42, '#e2b98a'], [-0.42, '#fffaf0']]) B(o, [x - 0.11, 0.22, 0.375], [x + 0.11, 0.59, 0.435], c), B(o, [x - 0.11, 0.575, 0.3], [x + 0.11, 0.592, 0.435], c); // prettier-ignore
    hard(o, [-0.85, 0, -0.4], [0.85, 0.57, 0.4]);
  }, [TUB.x, 0, TUB.z], z1); // prettier-ignore
  put((o) => duck(o, 1.25), [TUB.x - 0.46, 0.44, TUB.z], 150, { live: 'duck' });
  put((o) => {
    for (const x of [-0.16, 0, 0.16]) B(o, [x - 0.03, 0.72, 0], [x + 0.03, 0.78, 0.05], '#c3c6cd');
    rod(o, [0, 0.75, 0.04], [0, 0.75, 0.2], 0.016, '#c3c6cd', 8);
  }, [TUB.x, 0, Z1], z1); // prettier-ignore
  put((o) => {
    // a tall stand with a plant
    o.drum([0, 0.86, 0], 0.16, 0.03, { ...Q, c: '#b0703c', seg: 18 });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) o.ball([cos(i * 2.094) * 0.1, 0.05 + j * 0.095, sin(i * 2.094) * 0.1], 0.026, { ...Q, m: 'soft', c: j % 2 ? '#a0602f' : '#b8763e', seg: 7, rings: 5 }); // prettier-ignore
    potted(o, 0, 0.89, 0, { r: 0.085, h: 0.14, c: '#fffaf0', l: 0.32, n: 16 });
    hard(o, [-0.13, 0, -0.13], [0.13, 0.9, 0.13]);
  }, [a + 0.17, 0, Z1 - 0.2]); // prettier-ignore
  // to its right the shower: a wall across the corner, turquoise glass in it that stands a little open
  const slant = hypot(a - 0.1 - X0, front - (Z0 + 1.5));
  put((o) => {
    const h = slant / 2, g = 0.4; // prettier-ignore
    for (const s of [-1, 1]) B(o, [s > 0 ? g : -h - 0.03, 0, -0.1], [s > 0 ? h + 0.03 : -g, r.h, 0], pale);
    B(o, [-g, 2.24, -0.1], [g, r.h, 0], pale);
    B(o, [-g, 0, -0.1], [g, 0.1, 0.01], WOOD.white);
    B(o, [-g, 0.1, -0.09], [g, 2.24, -0.08], '#f3efe6');
    for (let i = 1; i < 6; i++) B(o, [-g, 0.1 + i * 0.36, -0.08], [g, 0.106 + i * 0.36, -0.078], '#d9d3c8', { skip: 'xXyz' });
    o.in(-g, 0, 0, -0.16, (q) => {
      B(q, [0, 0.1, 0], [g * 2 - 0.02, 2.2, 0.014], '#7fd0c4');
      q.poly([[0.1, 0.5, 0.021], [0.6, 1.3, 0.021], [0.6, 1.75, 0.021], [0.1, 0.95, 0.021]], { ...Q, m: 'thin', c: '#a4e2d8', two: 1 }); // prettier-ignore
      for (const y of [1.0, 1.22]) rod(q, [0.68, y, 0.014], [0.68, y, 0.07], 0.01, '#b5b8c0', 6);
      rod(q, [0.68, 1.0, 0.07], [0.68, 1.22, 0.07], 0.012, '#b5b8c0', 7);
    });
    hard(o, [-h - 0.1, 0, -0.6], [h + 0.1, r.h, 0.0], 'wall');
    hard(o, [-g, 0, 0], [g, 2.2, 0.12]);
  }, [(X0 + a - 0.1) / 2, 0, (front + (Z0 + 1.5)) / 2], 180 - (atan2(front - (Z0 + 1.5), a - 0.1 - X0) * 180) / PI); // prettier-ignore
  // to its left a white door, across the corner too
  put((o) => {
    const h = hypot(X1 - b - 0.1, front - (Z0 + 1.36)) / 2;
    B(o, [-h - 0.03, 0, -0.1], [h + 0.03, r.h, 0], pale);
    B(o, [-h, 0, 0], [h, 0.15, 0.016], WOOD.white);
    for (const s of [-1, 1]) B(o, [s > 0 ? 0.45 : -0.56, 0, 0], [s > 0 ? 0.56 : -0.45, 2.1, 0.025], WOOD.white);
    B(o, [-0.56, 2.1, 0], [0.56, 2.21, 0.025], WOOD.white);
    leaf(o, 0.9, 2.1, 'panel');
    hard(o, [-h - 0.1, 0, -0.6], [h + 0.1, r.h, 0.03], 'wall');
  }, [(X1 + b + 0.1) / 2, 0, (front + (Z0 + 1.36)) / 2], 180 + (atan2(front - (Z0 + 1.36), X1 - b - 0.1) * 180) / PI); // prettier-ignore
  // on both sides a washstand, and over it the roof comes down
  for (const [x, t, w, z] of [
    [X1, x1, 1.22, Z0 + 0.66],
    [X0, x0, 1.36, Z0 + 0.74],
  ]) {
    put((o) => washstand(o, w), [x, 0, z], t);
    const s = x === X0 ? 1 : -1, L = 0.75, H = r.h - 2.16; // prettier-ignore
    put((o) => {
      const p = [[x, 2.16, Z0], [x, 2.16, front], [x + s * L, r.h, front], [x + s * L, r.h, Z0]]; // prettier-ignore
      o.poly(s > 0 ? p : p.reverse(), { ...Q, m: 'wall', c: r.ceil, two: 1 });
      o.hardBox([x + s * (L / 2 - 0.12), 2.16 + H / 2 + 0.14, (Z0 + front) / 2], [hypot(L, H), 0.36, front - Z0], { roll: s * atan2(H, L), s: 'ceiling' }); // prettier-ignore
    }, [0, 0, 0]); // prettier-ignore
  }
  put((o) => (potted(o, 0.4, 0.86, 0.24, { r: 0.06, h: 0.08, c: '#fffaf0', l: 0.12 }), small(o, -0.46, 0.86, 0.24, 'jar', dice(6), 1.8)), [X0, 0, Z0 + 0.74], x0); // prettier-ignore
  // beside the entrance a white dresser with a mirror
  put((o) => {
    chest(o, { w: 0.96, d: 0.42, h: 0.8, c: '#fff8ee', rows: [[1, 1], [1, 1], [1, 1]], knob: '#8a7a6a' }); // prettier-ignore
    for (let i = 0; i < 3; i++) rbox(o, [-0.24, 0.87 + i * 0.07, 0.23], [0.4, 0.07, 0.28], 0.03, { c: ['#8f93a4', '#fffaf0', '#7fb8b4'][i], s: null }); // prettier-ignore
    potted(o, 0.32, 0.835, 0.22, { r: 0.075, h: 0.11, c: '#c9985c', l: 0.22 });
    framed(o, 'mirror', 0, 1.6, 0.74, 1.0, { c: '#cfccc8', t: 0.07, mat: 0 });
  }, [3.6, 0, Z0], z0); // prettier-ignore
  const shag = (w, d) => (o) => {
    rbox(o, [0, 0.008, 0], [w, 0.016, d], 0.007, { c: '#8f8a9c', s: null });
    for (let i = 1; i < 8; i++) B(o, [-w / 2 + 0.02, 0.012, -d / 2 + (d * i) / 8], [w / 2 - 0.02, 0.0215, -d / 2 + (d * i) / 8 + 0.02], '#a39eae', { skip: 'xXyzZ' }); // prettier-ignore
  };
  put(shag(1.1, 0.62), [2.2, 0, front - 0.42]);
  put(shag(0.8, 0.5), [1.02, 0, front - 0.74], -43);
  put((o) => basket(o, 0.21, 0.26, '#c9985c', ['#8fa9c4', '#fffaf0', '#6f7f9f']), [3.1, 0, front - 0.22]);
  put(petals, [2.5, r.h, Z0 + 1.24], 0, { live: 'petals', calm: 1 });
  for (const x of [1.5, 3.4]) put((o) => spot(o, 0, 0, 0), [x, r.h - 0.003, Z0 + 0.84]);
}
