// The potter's cave: the shop one presses the nose against. Every pot in it is another one. Pure, runs in node.
// pottery(q) draws what is inside (0, 0, 0 the middle of the opening on the floor, +z looks out), front(q) what stands before it
import { tone, dice, beam, flat, disc, rect, lit, shelf, inside, pool } from '../kit/draw.js';
import { C } from './look.js';
import { POT } from './plan.js';
import { sign } from './signs.js';
import { porch, pepperLine } from './yard.js';
import { glassLamp, brassLamp } from './things.js';
const { PI, sin, cos, round } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  CLAY = '#c4623e', RAW = '#a88478', WHITE = '#fff0d8'; // prettier-ignore
/** outlines, right half, from the foot up: [half width, height], both in parts of the size */
const SHAPES = {
  vase: [[0.3, 0], [0.52, 0.3], [0.5, 0.55], [0.22, 0.8], [0.2, 0.92], [0.32, 1]],
  jug: [[0.34, 0], [0.5, 0.25], [0.46, 0.5], [0.25, 0.72], [0.28, 0.92], [0.36, 1]],
  long: [[0.16, 0], [0.3, 0.3], [0.28, 0.6], [0.12, 0.78], [0.12, 0.95], [0.2, 1]],
  round: [[0.28, 0], [0.62, 0.28], [0.62, 0.5], [0.3, 0.72], [0.34, 0.8]],
  bowl: [[0.28, 0], [0.62, 0.3], [0.7, 0.45]],
  cup: [[0.2, 0], [0.32, 0.12], [0.34, 0.42]],
  stick: [[0.34, 0], [0.32, 0.08], [0.08, 0.14], [0.08, 0.6], [0.24, 0.68], [0.24, 0.76]],
}; // prettier-ignore
const at = (P, y) => { for (let i = 1; i < P.length; i++) if (y <= P[i][1]) { const [a, b] = [P[i - 1], P[i]]; return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); } return P.at(-1)[0]; }; // prettier-ignore
/** one pot as a picture, in lamplight. style: 0 bare clay, 1 white with a blue zigzag, 2 bands, 3 half painted, 4 dots, 5 glaze that ran */
export function potPic(q, x, y, z, k, shape, c, style, c2 = C.indigo) {
  const P = SHAPES[shape],
    body = (y0, y1, col, dz) => {
      const ys = [y0, ...P.map((p) => p[1]).filter((v) => v > y0 + 0.01 && v < y1 - 0.01), y1];
      lit.flat(q, [...ys.map((v) => [x + at(P, v) * k, y + v * k]), ...ys.reverse().map((v) => [x - at(P, v) * k, y + v * k])], z + dz, col); // prettier-ignore
    },
    top = P.at(-1)[1],
    base = style === 1 || style === 3 ? WHITE : c;
  if (shape === 'jug') for (const [s, col, d] of [[1, tone(base, -0.3), 0], [0.62, '#e0935e', 0.006]]) lit.flat(q, disc(x + 0.46 * k, y + 0.62 * k, 0.24 * k * s, 9, 0.27 * k * s), z + d, col); // prettier-ignore
  body(0, top, base, 0.012);
  if (style === 3) body(0, top * 0.48, c, 0.018);
  if (style === 2) body(top * 0.24, top * 0.36, c2, 0.018), body(top * 0.5, top * 0.6, WHITE, 0.018);
  if (style === 5) { body(top * 0.55, top, c2, 0.018); for (const u of [-0.5, 0, 0.45]) lit.flat(q, disc(x + u * at(P, top * 0.5) * k, y + top * 0.55 * k, 0.09 * k, 7, 0.14 * k), z + 0.024, c2); } // prettier-ignore
  if (style === 1 || style === 3) {
    const v = top * (style === 3 ? 0.62 : 0.36), w = at(P, v) * k * 0.94; // prettier-ignore
    for (let i = 0; i < 4; i++) { const u = x - w + ((i + 0.5) * w) / 2; if (style === 3 && i === 3) continue; lit.flat(q, [[u - w * 0.22, y + v * k - 0.05 * k], [u, y + v * k + 0.06 * k], [u + w * 0.22, y + v * k - 0.05 * k], [u, y + v * k + 0.13 * k]], z + 0.025, i % 2 ? C.madder : c2); } // prettier-ignore
  }
  if (style === 4) for (let i = 0; i < 5; i++) lit.flat(q, disc(x + (i - 2) * 0.17 * k, y + top * (i % 2 ? 0.42 : 0.3) * k, 0.055 * k, 6), z + 0.018, i % 2 ? WHITE : c2); // prettier-ignore
  // light from the lamp on its left shoulder, its mouth dark
  const h = top * 0.52;
  lit.flat(q, disc(x - at(P, h) * k * 0.55, y + h * k, 0.055 * k, 6, 0.13 * k), z + 0.031, tone(base, 0.45));
  lit.flat(q, disc(x, y + top * k - 0.012 * k, P.at(-1)[0] * k * 0.92, 10, 0.045 * k), z + 0.025, '#5c2c34');
}
/** a painted plate that hangs or stands; o.half: the brush has only been round half of it. f: draws a flat shape */
export function platePic(f, x, y, r, i, o = {}) {
  const c = [C.indigo, C.madder, C.sea, '#d9822e', '#3f7f58'][i % 5],
    c2 = [C.saffron, C.sea, C.madder, C.indigo, C.saffron][i % 5],
    n = 8;
  f(disc(x, y, r, 16), tone(c, -0.15), 0);
  f(disc(x, y, r * 0.93, 16), WHITE, 1);
  for (let j = 0; j < n; j++) {
    if (o.half && j > n * 0.55) break;
    const a = (j / n) * 2 * PI + 0.2, p = (b, k) => [x + cos(a + b) * r * k, y + sin(a + b) * r * k]; // prettier-ignore
    if (i % 3 === 0) f([p(0, 0.44), p(-0.22, 0.66), p(0, 0.88), p(0.22, 0.66)], j % 2 ? c2 : c, 2);
    else if (i % 3 === 1) f([p(-0.34, 0.88), p(0, 0.56), p(0.34, 0.88)], j % 2 ? c : c2, 2);
    else f(disc(...p(0, 0.72), r * 0.13, 7), j % 2 ? c : c2, 2);
  }
  f(disc(x, y, r * 0.36, 10), c, 2);
  if (!o.half) f(disc(x, y, r * 0.2, 8), c2, 3), f(disc(x, y, r * 0.08, 6), WHITE, 4);
}
/** a pot that is really round. style as above, simpler */
export function potAt(out, x, y, z, k, shape, c, band, m = 'wall') {
  const P = SHAPES[shape];
  out.lathe([x, y, z], [...P.map(([r, h], i) => (band && i === 1 ? [r * k, h * k, band] : [r * k, h * k])), [P.at(-1)[0] * k * 0.8, P.at(-1)[1] * k, '#4a2430'], [0, P.at(-1)[1] * k * 0.93, '#4a2430']], { m, c, s: null, seg: 9 }); // prettier-ignore
}
const KINDS = ['vase', 'bowl', 'jug', 'long', 'cup', 'round', 'vase', 'stick', 'jug', 'bowl', 'round', 'cup', 'long'],
  COLS = [CLAY, '#d97b4a', '#2a8f98', '#e3a24a', '#b8462f', '#e08a62', '#35558f'];
/** a full shelf, none like its neighbour */
const row = (q, x0, x1, y, z, seed, k = 0.3) => {
  const r = dice(seed);
  for (let x = x0, i = seed; x < x1 - 0.12; i++) {
    const s = KINDS[(i * 5 + seed) % KINDS.length], c = COLS[(i * 3 + seed) % 7], g = k * (0.8 + r() * 0.42), w = 2 * Math.max(...SHAPES[s].map((p) => p[0])) * g; // prettier-ignore
    if (x + w > x1) break;
    if (s === 'bowl' && i % 2)
      for (let j = 0; j < 3; j++) potPic(q, x + w / 2, y + j * 0.13 * g, z + j * 0.032, g, s, COLS[(i + j * 2) % 7], 0); // a pile
    else if (s === 'cup')
      for (const [u, v, e] of [[0, 0, 0], [0.5, 0, 0.032], [0.25, 0.42, 0.064]]) potPic(q, x + w / 2 + u * w, y + v * g, z + e, g, s, COLS[(i + round(u * 4)) % 7], u ? 0 : 1); // prettier-ignore
    else potPic(q, x + w / 2, y, z, g, s, c, (i * 2 + seed) % 6, [C.indigo, C.madder, WHITE, C.sea][i % 4]);
    x += (s === 'cup' ? w * 1.5 : w) + 0.03;
  }
};
export function pottery(q) {
  const { x0, x1, d, h } = POT,
    w = x1 - x0,
    G = (p, c) => q.poly(p, { m: 'glow', c, s: null });
  inside(q, -w / 2, w / 2, h, d, '#d98350', { floor: '#8f4c42' });
  // chisel marks on the back, darker towards the ground
  lit.flat(q, rect(-w / 2, 0, w / 2, 0.82), -d + 0.016, '#b4603f');
  for (let i = 0; i < 16; i++) { const x = -w / 2 + 0.2 + ((i * 0.83) % (w - 0.4)), y = 0.95 + ((i * 0.37) % 1.4); lit.flat(q, [[x, y], [x + 0.2, y + 0.03], [x + 0.19, y + 0.06], [x, y + 0.03]], -d + 0.016, '#c87344'); } // prettier-ignore
  // ---- the back: four shelves, all different, the lowest with the big ones
  for (const [y, k, s] of [[0.42, 0.42, 3], [0.98, 0.33, 5], [1.44, 0.3, 8], [1.88, 0.25, 11]]) shelf(q, -w / 2 + 0.12, 0.72, y, -d + 0.02, 0.36, '#7d3f34'), row(q, -w / 2 + 0.18, 0.7, y, -d + 0.26, s, k); // prettier-ignore
  for (const x of [-w / 2 + 0.12, -0.75, 0.72]) lit.box(q, [x, 0, -d + 0.2], [0.06, 2.2, 0.34], '#6b3230');
  // ---- left wall: plates in rows, not one twice
  const L = (z, y) => [-w / 2 + 0.02, y, z];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - (j % 2); i++) platePic((p, c, n) => G(p.map(([a, b]) => [L(0, 0)[0] + n * 0.007, b, -a]), c), 0.42 + i * 0.62 + (j % 2) * 0.3, 0.72 + j * 0.62, 0.25 - (((i * 3 + j) % 3) * 0.022), i * 2 + j * 3); // prettier-ignore
  // ---- the kiln in the corner: brick, its fire, wood below it, a shelf over it
  const K = 1.42,
    Z = -d + 0.03,
    A = (k, y0) => [[-0.56 * k, y0], [0.56 * k, y0], [0.56 * k, 1.12], [0.4 * k, 1.12 + 0.36 * k], [0, 1.12 + 0.54 * k], [-0.4 * k, 1.12 + 0.36 * k], [-0.56 * k, 1.12]]; // prettier-ignore
  for (const [k, y0, c, e] of [[1.3, 0, '#8f4a3a', 0], [0.92, 0.55, '#3d1a2c', 0.03], [0.76, 0.58, '#d9481f', 0.037], [0.52, 0.58, '#ff9a3a', 0.044], [0.28, 0.58, '#ffe89a', 0.051]]) lit.flat(q, A(k, y0).map(([x, y]) => [K + x, k < 0.9 ? 0.58 + (y - 0.58) * (0.35 + k * 0.6) : y]), Z + e, c); // prettier-ignore
  for (let i = 0; i < 9; i++) { const a = PI * (i / 8), x = K - cos(a) * 0.62, y = 1.12 + sin(a) * 0.6; lit.flat(q, [[-0.09, -0.06], [0.09, -0.06], [0.09, 0.06], [-0.09, 0.06]].map(([u, v]) => [x + v * -cos(a) + u * sin(a), y + v * sin(a) + u * cos(a)]), Z + 0.036, i % 2 ? '#b5654a' : '#d0805a'); } // prettier-ignore
  for (let i = 0; i < 9; i++) { const x = K - 0.42 + (i % 5) * 0.2 + (i > 4 ? 0.1 : 0), y = 0.1 + (i > 4 ? 0.18 : 0); lit.flat(q, disc(x, y, 0.095, 8), Z + 0.058, '#5c3030'); lit.flat(q, disc(x, y, 0.07, 7), Z + 0.065, i % 2 ? '#d99a5c' : '#c98a4e'); } // prettier-ignore
  shelf(q, K - 0.72, w / 2 - 0.05, 1.98, Z, 0.3, '#7d3f34');
  row(q, K - 0.68, w / 2 - 0.08, 1.98, Z + 0.24, 14, 0.27);
  pool(q, K, 0.02, -d + 1.1, 0.9, 0.7, { a: 0.45, c: '#ff8a3e' });
  // ---- his table: plates half painted, brushes, colours in shells
  q.box([0.3, 0.72, -1.55], [1.7, 0.07, 0.75], { m: 'glow', c: '#c98250', s: null });
  lit.flat(q, rect(-0.55, 0.62, 1.15, 0.7), -1.17, '#9a5638');
  for (const x of [-0.47, 1.07]) lit.box(q, [x, 0, -1.25], [0.08, 0.7, 0.08], '#8a4634');
  const on = (dy) => (p, c, n) =>
    G(
      p.map(([a, b]) => [a, 0.76 + dy + n * 0.0065, -b]),
      c,
    );
  platePic(on(0.004), -0.12, 1.5, 0.21, 0, { half: 1 });
  platePic(on(0.004), 0.42, 1.62, 0.18, 4, { half: 1 });
  platePic(on(0.004), 0.36, 1.32, 0.13, 7);
  for (const [i, c] of [C.indigo, C.madder, C.sea, C.saffron].entries()) on(0)(disc(0.72 + (i % 2) * 0.17, 1.36 + ((i / 2) | 0) * 0.17, 0.066, 8), WHITE, 1), on(0)(disc(0.72 + (i % 2) * 0.17, 1.36 + ((i / 2) | 0) * 0.17, 0.045, 8), c, 2); // prettier-ignore
  potPic(q, 0.98, 0.755, -1.62, 0.3, 'cup', '#35558f', 4);
  for (let i = 0; i < 5; i++) { const x = 0.9 + i * 0.038, e = x + (i - 2) * 0.03; lit.flat(q, [[x - 0.006, 0.87], [x + 0.006, 0.87], [e + 0.008, 1.12 + (i % 2) * 0.05], [e - 0.008, 1.12 + (i % 2) * 0.05]], -1.63, '#e8c08a'); lit.flat(q, [[e - 0.014, 1.1 + (i % 2) * 0.05], [e + 0.014, 1.1 + (i % 2) * 0.05], [e, 1.2 + (i % 2) * 0.05]], -1.628, [C.indigo, C.madder, '#5c2c34', C.sea, '#5c2c34'][i]); } // prettier-ignore
  q.hardBox([0.3, 0.38, -1.55], [1.7, 0.76, 0.75], { s: 'wood' });
  // ---- strings of small cups and bells under the ceiling, lamps
  for (const [x, z, n] of [
    [-1.5, -0.9, 5],
    [-0.95, -2.3, 4],
    [1.5, -0.7, 5],
    [-0.6, -0.6, 3],
  ]) {
    lit.flat(q, rect(x - 0.005, h - 0.1 - n * 0.16, x + 0.005, h), z - 0.004, '#6b3230');
    for (let i = 0; i < n; i++) lit.flat(q, [[-0.03, 0.09], [0.03, 0.09], [0.05, 0.04], [0.075, 0], [-0.075, 0], [-0.05, 0.04]].map(([a, b]) => [x + a, h - 0.25 - i * 0.16 + b]), z, [CLAY, WHITE, '#2a8f98', '#e3a24a'][(i + n) % 4]); // prettier-ignore
  }
  brassLamp(q, 0.3, h - 0.04, -1.5, 0.2, 0.22);
  glassLamp(q, -1.3, h - 0.04, -1.8, 0.16, ['#ffb347', '#e8485a', '#ffe08a'], 0.25);
  glassLamp(q, 1.45, h - 0.04, -2.6, 0.14, ['#4fc0bc', '#3f78d0', '#ffe08a'], 0.2);
  pool(q, 0, 0.02, 0.5, 1.9, 1.0, { a: 0.4 });
}
/** before the cave: a roof of poles, clay, tools, what dries, what is for sale. Its back is the rock, +z is the garden */
export function front(q) {
  porch(q, 4.9, 1.75, 2.45, { posts: [-2.2, 2.2], rise: 0.42, seed: 5 });
  q.in(0, 2.48, 1.72, 0, (f) => sign(f, 'comlekci', 0, -0.22, 0.03, 1.5, { board: C.wood2, t: 0.04, edge: 0.03 }));
  // plates on the rock, both sides of the opening: what one sees first
  for (const [i, [x, y, r]] of [[-2.28, 1.95, 0.2], [-2.3, 1.42, 0.24], [2.3, 1.9, 0.23], [2.26, 1.36, 0.19]].entries()) platePic((p, c, n) => flat(q, p, 0.2 + n * 0.005, c, { m: n ? 'mark' : 'wall' }), x, y, r, i + 1); // prettier-ignore
  // pots nobody has fetched yet, one in the other
  for (const [x, z, k, n, c, b] of [[2.12, 0.42, 0.62, 'round', CLAY, WHITE], [1.62, 0.32, 0.42, 'jug', '#d98a5c', 0], [2.5, 0.75, 0.45, 'vase', '#35558f', C.saffron], [1.95, 0.88, 0.34, 'bowl', '#2a8f98', 0]]) potAt(q, -x, 0, z, k, n, c, b); // prettier-ignore
  q.hard({ t: 'cyl', c: q.P(-2.12, 0.24, 0.42), r: 0.36, h: 0.24 }, { s: 'clay' });
  // a heap of wet clay under a cloth, the wire that cuts it, a bucket
  q.box([1.75, 0.12, 0.75], [0.8, 0.24, 0.62], W(C.wood, { cap: C.wood2 }));
  q.lathe(
    [1.78, 0.24, 0.74],
    [
      [0.33, 0],
      [0.31, 0.12],
      [0.22, 0.26],
      [0.1, 0.34],
      [0, 0.35],
    ],
    W(RAW, { seg: 9 }),
  );
  q.box([1.5, 0.32, 0.95], [0.2, 0.15, 0.17], W(tone(RAW, 0.12)));
  q.poly(
    [
      [1.6, 0.56, 0.98],
      [2.12, 0.42, 1.0],
      [2.16, 0.52, 0.55],
      [1.72, 0.61, 0.52],
    ],
    W('#6f8fa8', { two: 1 }),
  );
  q.lathe(
    [1.08, 0, 0.42],
    [
      [0.14, 0],
      [0.18, 0.26],
      [0.16, 0.26, '#3f5f7a'],
      [0, 0.23, '#4f8aa0'],
    ],
    W('#7f96a8', { seg: 10 }),
  );
  q.hardBox([1.75, 0.3, 0.75], [0.8, 0.6, 0.62], { s: 'clay' });
  // his tools on a leather strip, on the wall by the wheel
  beam(q, [-2.1, 1.0, 0.16], [-1.72, 1.05, 0.2], C.wood);
  for (let i = 0; i < 5; i++) { const x = -2.06 + i * 0.08; flat(q, [[x - 0.01, 1.0], [x + 0.01, 1.0], [x + 0.01, 0.82], [x - 0.01, 0.82]], 0.21, '#e0b070'); flat(q, [[x - 0.022, 0.83], [x + 0.022, 0.83], [x + 0.012, 0.73 - (i % 2) * 0.04], [x - 0.012, 0.73 - (i % 2) * 0.04]], 0.212, i % 2 ? '#c8ccd8' : '#7a4a3a'); } // prettier-ignore
  pepperLine(q, [-2.15, 2.4, 1.5], [-0.85, 2.4, 1.5], 5, 0.06);
  pepperLine(q, [0.85, 2.4, 1.5], [2.15, 2.4, 1.5], 5, 0.06);
}
/** boards on trestles: today's pots in the first sun, one of them has fallen over, a sparrow's worth of water in a bowl */
export function drying(out) {
  for (const [h, z] of [
    [0.34, 0.12],
    [0.74, -0.08],
    [1.14, -0.26],
  ]) {
    out.box([0, h, z], [1.5, 0.05, 0.3], W(C.pale));
    out.hardBox([0, h / 2 + 0.0125, z], [1.5, h + 0.025, 0.3], { s: 'wood' });
    for (const x of [-0.66, 0.66]) out.box([x, h / 2, z], [0.06, h, 0.24], W(C.wood, { skip: 'yY' }));
  }
  const S = [
      'jug',
      'bowl',
      'vase',
      'cup',
      'round',
      'long',
      'bowl',
      'cup',
      'vase',
      'stick',
      'round',
      'jug',
      'cup',
      'long',
    ],
    B = [0, C.indigo, WHITE, 0, C.sea, 0, C.madder];
  for (const [j, [h, z]] of [[0.365, 0.12], [0.765, -0.08], [1.165, -0.26]].entries()) for (let i = 0; i < 5; i++) { const n = i + j * 5; if (n === 8) continue; potAt(out, -0.6 + i * 0.3 + 0.02 * sin(n * 3), h, z, 0.25 + 0.05 * sin(n * 2.1), S[n % 14], [CLAY, '#d98a5c', '#b8a08e', '#e0a06a', '#a84a34'][(n * 2) % 5], B[(n * 3) % 7], 'thin'); } // prettier-ignore
  out.lathe([0.3, 0.86, -0.08], [[0.05, 0], [0.09, 0.07], [0.08, 0.14], [0.04, 0.2], [0.055, 0.24]], W('#d98a5c', { seg: 8, tilt: [0.4, 1.5, 0] })); // prettier-ignore
}
