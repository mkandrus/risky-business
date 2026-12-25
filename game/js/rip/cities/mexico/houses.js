// The fronts round the park, one function each: town houses of about 1910 in strong paint, one round corner house of about 1935.
// 0, 0, 0 is the middle of the front on the ground, +z the street. Their windows are real holes, so the sun draws a shadow in each.
import { HUE, beam, flat, rect, disc, lit, inside, shelf, goods, counter, pool, holdOn, cloth, steam, tone, arc, dice } from '../kit/draw.js'; // prettier-ignore
import { shell, bands, surround, glass, windowIn, doorIn, balcony, awning, boardsOn, railing, wallWith } from '../kit/build.js'; // prettier-ignore
import { bush, pot, bunch, table, planter } from '../kit/things.js';
import { C } from './look.js';
import { sign } from './signs.js';
import { L } from './park.js';
const { PI, cos, sin, round, abs, max } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
/** the moulding under the roof, and the wall over it */
const cornice = (out, w, y, c, z = 0) =>
  bands(out, -w / 2, w / 2, [[y - 0.42, 0.1, 0.05, c], [y - 0.14, 0.12, 0.16, tone(c, 0.1)], [y - 0.02, 0.14, 0.26, c]], z); // prettier-ignore
/** a base of dark stone along the foot, left out where the doors are. gaps: [[x0, x1], ..] */
const base = (out, w, h, c, gaps = []) => {
  let x = -w / 2;
  for (const [a, b] of [...gaps, [w / 2, w / 2]]) {
    if (a > x + 0.02) beam(out, [x, 0, 0], [a, h, 0.045], c, { skip: 'zyY' }), beam(out, [x, h, 0], [a, h + 0.05, 0.07], tone(c, 0.2), { skip: 'z' }); // prettier-ignore
    x = b;
  }
};
/** the stone over a gate or a window stands out a little: fingers fit on it. q: the hole */
const grip = (out, q, t = 0.12) => holdOn(out, q[0] - t, q[2] + t, q[3] + t, 0.07);
/** a deep shelf of stone over a shop, on brackets: it keeps the rain off, and one can run along it */
const ledge = (out, x0, x1, y, d, c = C.stone) => {
  out.span([x0, y - 0.1, 0], [x1, y, d], { m: 'wall', c, cap: tone(c, 0.15), s: 'stone', skip: 'z' });
  beam(out, [x0 + 0.04, y - 0.18, 0], [x1 - 0.04, y - 0.1, d - 0.07], tone(c, -0.1), { skip: 'zY' });
  for (const x of [x0 + 0.12, x1 - 0.12]) out.poly([[x + 0.06, y - 0.18, d - 0.15], [x + 0.06, y - 0.75, 0], [x + 0.06, y - 0.18, 0]], W(tone(c, -0.1))), out.poly([[x - 0.06, y - 0.18, d - 0.15], [x - 0.06, y - 0.18, 0], [x - 0.06, y - 0.75, 0]], W(tone(c, -0.1))), out.poly([[x - 0.06, y - 0.75, 0], [x + 0.06, y - 0.75, 0], [x + 0.06, y - 0.18, d - 0.15], [x - 0.06, y - 0.18, d - 0.15]], W(tone(c, 0.05))); // prettier-ignore
  holdOn(out, x0 + 0.1, x1 - 0.1, y, d + 0.01);
};
/** iron bars before a window on the ground floor */
const grille = (out, [x0, y0, x1, y1], c = C.iron) => {
  railing(out, x0, x1, y0 - 0.06, 0.09, { h: y1 - y0 + 0.06, c, solid: 0, pitch: 0.17, rings: 1 });
};
/** geraniums on a rail or a sill: a trough and three bushes */
const box = (out, x, y, z, w = 0.9, bloom = HUE.red) => {
  out.box([x, y + 0.09, z], [w, 0.18, 0.2], W('#b9583c'));
  const n = round(w / 0.28);
  for (let i = 0; i < n; i++) bush(out, x - w / 2 + ((i + 0.5) * w) / n, y + 0.27, z + 0.02, 0.17, { bloom, c: i % 2 ? C.leaf : C.leaf2, tufts: 6, dabs: 5, seg: 7, rings: 4 }); // prettier-ignore
};
/** a tall window of the upper floor with its own small balcony */
const french = (out, x, y, o = {}) => {
  const w = o.w || 0.5,
    hole = [x - w, y, x + w, y + (o.h || 2.25), o.rise || 0];
  windowIn(out, hole, { ny: 4, nx: 2, bar: 0.055, sill: 0, stone: C.stone, t: 0.13, key: o.key, c: o.c || HUE.cream, curtain: o.curtain, glow: o.glow, dark: o.dark }); // prettier-ignore
  if (o.cap !== 0) beam(out, [x - w - 0.24, hole[3] + 0.17, 0], [x + w + 0.24, hole[3] + 0.27, 0.2], tone(C.stone, 0.15), { skip: 'z' }); // prettier-ignore
  if (o.balcony !== 0) balcony(out, x - w - 0.22, x + w + 0.22, y, { d: 0.42, rings: 1, stone: C.stone, c: C.iron });
  return hole;
};
const pans = {
  // conchas: the shell cut into the sugar, pink, white and brown
  concha(out, x, y, z, r, c) {
    lit.flat(out, disc(x, y, r, 14, r * 0.62), z, '#d98f4a');
    lit.flat(out, disc(x, y + r * 0.1, r * 0.92, 14, r * 0.54), z + 0.003, c);
    for (let i = -2; i <= 2; i++) lit.flat(out, [[x + i * r * 0.1 - r * 0.02, y - r * 0.3], [x + i * r * 0.1 + r * 0.02, y - r * 0.3], [x + i * r * 0.33 + r * 0.03, y + r * (0.52 - abs(i) * 0.1)], [x + i * r * 0.33 - r * 0.03, y + r * (0.52 - abs(i) * 0.1)]], z + 0.005, tone(c, -0.28)); // prettier-ignore
  },
  // cuernos: a horn of buttery dough
  cuerno(out, x, y, z, r) {
    const A = arc(x, y - r * 0.25, r, 0.1, PI - 0.1, 8, r * 0.85),
      B = arc(x, y - r * 0.25, r * 0.42, 0.1, PI - 0.1, 8, r * 0.3);
    for (let i = 0; i < 8; i++) lit.flat(out, [B[i], A[i], A[i + 1], B[i + 1]], z, i % 2 ? '#e0954a' : '#c9753a');
  },
  // orejas: two rolls that lean on each other
  oreja(out, x, y, z, r) {
    for (const q of [-1, 1]) lit.flat(out, disc(x + q * r * 0.42, y + r * 0.12, r * 0.52, 12, r * 0.6), z, '#d98f4a'), lit.flat(out, disc(x + q * r * 0.42, y + r * 0.14, r * 0.3, 10, r * 0.36), z + 0.003, '#f3cf8a'), lit.flat(out, disc(x + q * r * 0.42, y + r * 0.16, r * 0.12, 8), z + 0.005, '#c9753a'); // prettier-ignore
  },
  // donas, with coloured sugar
  dona(out, x, y, z, r, c) {
    lit.flat(out, disc(x, y, r * 0.9, 14, r * 0.62), z, '#c9753a');
    lit.flat(out, disc(x, y + r * 0.06, r * 0.82, 14, r * 0.54), z + 0.003, c);
    lit.flat(out, disc(x, y + r * 0.1, r * 0.26, 10, r * 0.15), z + 0.005, '#8a4a34');
  },
};
/** a tray of one kind, standing a little up towards you */
const tray = (out, x, y, z, w, kind, cols) => {
  lit.box(out, [x, y, z - 0.12], [w, 0.035, 0.34], '#f2e2c4');
  const r = 0.115,
    n = Math.floor(w / (r * 2.06));
  for (let j = 1; j >= 0; j--) for (let i = 0; i < n - (j ? 0 : 0); i++) pans[kind](out, x - w / 2 + ((i + 0.5 + (j ? 0.18 : -0.05)) * w) / n, y + 0.1 + j * 0.115, z + 0.05 - j * 0.12, r, cols[(i + j * 2) % cols.length]); // prettier-ignore
};
export const HOUSES = {
  // ---------- the green house: a long balcony over the whole front, which one can walk along ----------
  verde(out, [w, h, d]) {
    const door = [-3.02, 0, -1.72, 2.85, 0.65],
      low = [[0.0, 0.95, 1.0, 2.7], [2.0, 0.95, 3.0, 2.7]], // prettier-ignore
      up = [-2.35, 0, 2.35].map((x) => [x - 0.52, 3.5, x + 0.52, 5.95]);
    shell(out, w, h, d, { c: C.green, side: C.green2, holes: [door, ...low, ...up], parapet: 0.7, cap: C.stone, r: 0, l: 1.6 }); // prettier-ignore
    base(out, w, 0.62, C.lava, [[-3.16, -1.58]]);
    surround(out, door, 0.16, C.stone, { key: 1 });
    doorIn(out, door, { c: '#7a4336', glazed: 0, panels: 3, rise: 1, glow: '#ffd68c' });
    for (const q of low) windowIn(out, q, { stone: C.stone, dark: '#3f5a66', curtain: HUE.cream }), grille(out, q);
    up.forEach((q, i) => {
      windowIn(out, q, {
        ny: 4,
        stone: C.stone,
        t: 0.14,
        sill: 0,
        key: 1,
        dark: '#3f5a66',
        curtain: i === 1 ? 0 : HUE.cream,
      });
      beam(out, [q[0] - 0.26, 6.2, 0], [q[2] + 0.26, 6.3, 0.22], tone(C.stone, 0.15), { skip: 'z' });
    });
    balcony(out, -w / 2 + 0.02, w / 2 - 0.02, 3.5, {
      d: 1.0,
      rings: 1,
      stone: C.stone,
      c: C.iron,
      ends: '',
      gap: [-1.35, -0.4],
    });
    // the little gate in the rail stands open
    out.in(-1.35, 0, 0.96, -1.9, (o) => railing(o, 0.03, 0.85, 3.5, 0, { c: C.iron, rings: 1, solid: 0 }));
    for (const [x, b] of [[-1.2, HUE.red], [1.2, HUE.pink]]) box(out, x, 3.5, 0.16, 0.9, b); // prettier-ignore
    cornice(out, w, h, C.stone);
    for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) beam(out, [x - 0.12, 0.66, 0], [x + 0.12, 3.3, 0.05], C.stone, { skip: 'z' }); // prettier-ignore
    sign(out, 'no12', -1.34, 2.2, 0.02, 0.2);
  },
  // ---------- the bookshop: a wide window full of books, a few tables of them outside ----------
  libros(out, [w, h, d]) {
    const win = [-2.75, 0.62, 1.05, 2.75],
      door = [1.6, 0, 2.75, 2.75],
      up = [-2.1, 0, 2.1].map((x) => [x - 0.5, 3.75, x + 0.5, 5.8, 0.35]);
    shell(out, w, h, d, {
      c: C.blue,
      side: C.blue2,
      holes: [win, door, ...up],
      parapet: 0.6,
      cap: C.stone,
      depth: 0.2,
    });
    base(out, w, 0.5, C.lava, [[1.46, 2.89]]);
    // the shop inside, in lamplight
    const z = -0.19;
    lit.flat(out, rect(win[0], win[1], win[2], win[3]), z, '#f0b56a');
    lit.flat(out, rect(win[0], win[1], win[2], 1.3), z + 0.007, '#d99250');
    for (const [y, s] of [[1.62, 3], [2.05, 8], [2.42, 5]]) shelf(out, win[0], win[2], y, z + 0.01, 0.06, '#a8603c'), lit.books(out, win[0] + 0.08, win[2] - 0.08, y, z + 0.02, 0.3, s); // prettier-ignore
    // what is new lies in front, its face to the street
    const K = [HUE.red, C.teal, HUE.butter, HUE.pink, '#4d5ae0', HUE.mint, '#ff8f5e'];
    K.forEach((c, i) => {
      const x = -2.4 + i * 0.53;
      lit.box(out, [x, 0.72, -0.03], [0.32, 0.44, 0.03], c, { flat: 1 });
      lit.flat(out, i % 2 ? disc(x, 0.98, 0.09, 10) : rect(x - 0.09, 0.9, x + 0.09, 1.08), -0.01, tone(c, 0.65));
      lit.flat(out, rect(x - 0.1, 0.78, x + 0.1, 0.81), -0.01, tone(c, 0.65));
    });
    shelf(out, win[0], win[2], 0.72, -0.14, 0.2, '#b9703f');
    const wood = '#24406f';
    surround(out, win, 0.13, wood, { d: 0.09, sill: 1 });
    for (const x of [-1.48, -0.22]) beam(out, [x - 0.03, win[1], -0.02], [x + 0.03, win[3], 0.03], wood);
    beam(out, [win[0], 2.36, -0.02], [win[2], 2.41, 0.03], wood);
    surround(out, door, 0.13, wood, { d: 0.09 });
    doorIn(out, door, { n: 1, c: '#3a5f9f', glazed: 0.62, ny: 3, nx: 2, depth: 0.2, glow: '#ffd287' });
    sign(out, 'abierto', 2.17, 1.62, -0.12, 0.42);
    // the name over it, on a long board
    out.box([0, 3.2, 0.08], [w - 0.7, 0.62, 0.16], W(wood));
    beam(out, [-w / 2 + 0.28, 3.5, 0], [w / 2 - 0.28, 3.57, 0.24], C.stone, { skip: 'z' });
    sign(out, 'libreria', -0.5, 3.19, 0.17, 2.7);
    ledge(out, -w / 2 + 0.02, w / 2 - 0.02, 3.62, 0.95);
    sign(out, 'libreria2', 3.0, 2.45, 0.2, 0.86, { board: C.iron, t: 0.03, edge: 0 });
    up.forEach((q, i) => {
      windowIn(out, q, {
        stone: C.stone,
        t: 0.12,
        ny: 3,
        sill: 1,
        key: 1,
        dark: '#41508a',
        curtain: i ? HUE.cream : 0,
      });
      if (i !== 1) box(out, (q[0] + q[2]) / 2, 3.78, 0.13, 0.9, i ? HUE.pink : '#ff8f5e');
    });
    cornice(out, w, h, C.stone);
  },
  // ---------- the café: three wide openings in the shade, warm inside, an awning over the tables ----------
  cafe(out, [w, h, d]) {
    const doors = [-3.15, 0, 3.15].map((x) => [x - 1.05, 0, x + 1.05, 2.85]),
      up = [-3.6, -1.2, 1.2, 3.6].map((x) => [x - 0.5, 4.35, x + 0.5, 6.5]);
    shell(out, w, h, d, { c: C.ochre, side: tone(C.ochre, -0.1), holes: [...doors, ...up], parapet: 0.6, cap: C.stone, depth: 0.22 }); // prettier-ignore
    base(out, w, 0.55, C.lava, doors.map(([a, , b]) => [a - 0.14, b + 0.14])); // prettier-ignore
    doors.forEach((q, i) => {
      const x = (q[0] + q[2]) / 2,
        z = -0.21;
      surround(out, q, 0.14, C.stone);
      lit.flat(out, rect(...q), z, '#f4bd72');
      lit.flat(out, rect(q[0], 0, q[2], 0.95), z + 0.007, '#c97f4c');
      if (i === 1) {
        // the counter with its machine, cups on top
        lit.box(out, [x, 0, z + 0.06], [1.7, 1.02, 0.1], '#8a4738');
        lit.box(out, [x, 1.02, z + 0.07], [1.8, 0.05, 0.12], HUE.cream);
        lit.box(out, [x - 0.3, 1.07, z + 0.07], [0.72, 0.42, 0.08], '#d8dce8');
        lit.flat(out, rect(x - 0.62, 1.16, x + 0.02, 1.24), z + 0.115, HUE.red);
        for (let k = 0; k < 5; k++) lit.box(out, [x - 0.58 + k * 0.14, 1.49, z + 0.07], [0.09, 0.09, 0.05], k % 2 ? HUE.cream : HUE.sky, { flat: 1 }); // prettier-ignore
        lit.box(out, [x + 0.5, 1.07, z + 0.07], [0.5, 0.3, 0.06], '#ffe9c0');
        for (let k = 0; k < 3; k++) pans.concha(out, x + 0.35 + k * 0.15, 1.16, z + 0.11, 0.075, ['#f08aa8', '#fff1d6', '#8a4f3a'][k]); // prettier-ignore
      } else {
        // somebody's table by the wall, a picture, a lamp
        shelf(out, q[0] + 0.1, q[2] - 0.1, 1.75, z + 0.01, 0.06);
        goods(out, q[0] + 0.15, q[2] - 0.15, 1.75, z + 0.02, i ? 'jvkjv' : 'kvjk', { seed: i + 2, k: 0.9 });
        lit.box(out, [x - 0.35, 0.95, z + 0.02], [0.5, 0.42, 0.03], i ? C.teal : HUE.pink, { flat: 1 });
        lit.flat(out, disc(x - 0.35, 1.16, 0.13, 12), z + 0.04, HUE.butter);
      }
      for (const k of [-0.5, 0.5]) lit.flat(out, rect(x + k - 0.008, 2.3, x + k + 0.008, 2.85), z + 0.05, C.iron), lit.flat(out, arc(x + k, 2.18, 0.15, 0, PI, 8), z + 0.052, HUE.red), lit.flat(out, disc(x + k, 2.17, 0.08, 10, 0.05), z + 0.054, '#fff6d8'); // prettier-ignore
      // folding doors, pushed to both sides
      for (const s of [-1, 1])
        out.in(s < 0 ? q[0] : q[2], 0, 0, s * 1.15, (o) => {
          // both its sides
          for (const k of [0, PI]) o.in(0, 0, 0, k, (p) => glass(p, s < 0 === !k ? [0, 0.04, 0.55, 2.8] : [-0.55, 0.04, 0, 2.8], 0.02, { nx: 1, ny: 4, bar: 0.07, c: C.green2, dark: '#a8bfae', sky: '#d8ead8' })); // prettier-ignore
          o.hardBox([s * -0.275, 1.42, 0], [0.55, 2.76, 0.08], { s: 'wood', d: 1 });
        });
    });
    awning(out, -4.45, 4.45, 3.3, 0.55, 1.55, [HUE.cream, C.green2], { w: 0.42, bar: 1 });
    out.box([0, 3.72, 0.05], [3.2, 0.72, 0.1], W('#b5504a'));
    beam(out, [-1.68, 4.06, 0], [1.68, 4.13, 0.16], C.stone, { skip: 'z' });
    sign(out, 'cafe', 0, 3.7, 0.11, 1.75);
    up.forEach((q, i) => french(out, (q[0] + q[2]) / 2, 4.35, { h: 2.15, curtain: i % 2 ? HUE.cream : 0, dark: '#5a5480', c: HUE.cream })); // prettier-ignore
    box(out, -1.2, 4.35, 0.24, 0.9, HUE.red);
    box(out, 3.6, 4.35, 0.24, 0.9, HUE.pink);
    cornice(out, w, h, C.stone);
    pool(out, 0, L(4.4), 1.2, 4.6, 1.2, { a: 0.2, c: '#ffc27a' });
  },
  // ---------- the bakery: the warmest window of the quarter ----------
  pan(out, [w, h, d]) {
    const win = [-2.35, 0.7, 0.75, 2.7],
      door = [1.15, 0, 2.3, 2.7],
      up = [-1.4, 1.4].map((x) => [x - 0.5, 3.95, x + 0.5, 5.85]),
      z = -0.9,
      m = (win[0] + win[2]) / 2;
    shell(out, w, h, d, { c: C.pink, side: tone(C.pink, -0.12), holes: [win, door, ...up], parapet: 0.6, cap: C.stone, depth: 0.12 }); // prettier-ignore
    base(out, w, 0.55, C.lava, [[1.01, 2.44]]);
    // a deep window: three steps of trays, all lit
    const q = (p, c) => out.poly(p, { m: 'glow', c, s: null });
    q([[win[0], win[1], z], [win[2], win[1], z], [win[2], win[3], z], [win[0], win[3], z]], '#ffd28a'); // prettier-ignore
    q([[win[0], win[1], 0], [win[0], win[1], z], [win[0], win[3], z], [win[0], win[3], 0]], '#f0b264'); // prettier-ignore
    q([[win[2], win[1], z], [win[2], win[1], 0], [win[2], win[3], 0], [win[2], win[3], z]], '#eaa85c'); // prettier-ignore
    q([[win[0], win[3] - 0.01, z], [win[2], win[3] - 0.01, z], [win[2], win[3] - 0.01, 0], [win[0], win[3] - 0.01, 0]], '#e09a52'); // prettier-ignore
    q([[win[0], win[1] + 0.01, 0], [win[2], win[1] + 0.01, 0], [win[2], win[1] + 0.01, z], [win[0], win[1] + 0.01, z]], '#d98f4c'); // prettier-ignore
    const P = '#f58fae', V = '#fff3dc', K = '#8a4f3a', Y = '#ffd56b'; // prettier-ignore
    tray(out, m - 0.78, 0.74, -0.2, 1.42, 'concha', [P, V, K, P, Y, V]);
    tray(out, m + 0.78, 0.74, -0.2, 1.42, 'dona', [P, K, '#8fe3cf', V, P]);
    tray(out, m - 0.78, 1.14, -0.45, 1.42, 'cuerno', [P]);
    tray(out, m + 0.78, 1.14, -0.45, 1.42, 'concha', [V, Y, P, K]);
    tray(out, m - 0.78, 1.54, -0.68, 1.42, 'oreja', [P]);
    tray(out, m + 0.78, 1.54, -0.68, 1.42, 'cuerno', [P]);
    for (const [x, y] of [[m, 0.74], [m, 1.14], [m, 1.54]]) lit.box(out, [x, y - 0.4, -0.3 - (y - 0.74) * 0.6], [3.0, 0.4, 0.02], '#c97f46', { flat: 1 }); // prettier-ignore
    for (const k of [-1, 0, 1]) lit.flat(out, rect(m + k - 0.008, 2.45, m + k + 0.008, 2.7), -0.4, C.iron), lit.flat(out, arc(m + k, 2.3, 0.17, 0, PI, 8), -0.4, HUE.red), lit.flat(out, disc(m + k, 2.29, 0.09, 10, 0.05), -0.396, '#fffbe6'); // prettier-ignore
    surround(out, win, 0.14, C.stone, { sill: 1, d: 0.07 });
    beam(out, [m - 0.025, win[1], -0.05], [m + 0.025, win[3], 0.0], HUE.cream);
    sign(out, 'pandulce', m, 2.5, 0.01, 1.35);
    surround(out, door, 0.14, C.stone, { d: 0.07 });
    doorIn(out, door, { n: 1, c: '#b5483f', glazed: 0.66, ny: 2, nx: 2, depth: 0.12, glow: '#ffd890' });
    sign(out, 'horneado', 1.72, 1.62, -0.03, 0.56);
    out.box([0, 3.28, 0.06], [w - 0.5, 0.74, 0.12], W('#c94f62'));
    beam(out, [-w / 2 + 0.2, 3.64, 0], [w / 2 - 0.2, 3.72, 0.2], C.stone, { skip: 'z' });
    sign(out, 'panaderia', 0, 3.28, 0.125, 3.2);
    up.forEach((e) => french(out, (e[0] + e[2]) / 2, 3.95, { h: 1.9, curtain: HUE.cream, dark: '#5a4a78' }));
    box(out, -1.4, 3.95, 0.24, 0.9, HUE.red);
    cornice(out, w, h, C.stone);
    pool(out, m, L(4.4), 1.0, 1.9, 0.95, { a: 0.42, c: '#ffc06a' });
  },
  // ---------- the narrow brick house with the barber ----------
  pelo(out, [w, h, d]) {
    const win = [-1.35, 0.75, 0.25, 2.6],
      door = [0.6, 0, 1.55, 2.6],
      up = [3.75, 6.35].map((y) => [-0.95, y, 0.95, y + 1.8]);
    shell(out, w, h, d, {
      c: C.brick,
      side: tone(C.brick, -0.15),
      holes: [win, door, ...up],
      parapet: 0.6,
      cap: C.stone,
    });
    base(out, w, 0.5, C.lava, [[0.46, 1.69]]);
    windowIn(out, win, { stone: HUE.cream, nx: 2, ny: 1, glow: '#ffdf9f', c: HUE.cream });
    // the chair, and the mirror behind it
    lit.flat(out, rect(-0.95, 1.5, -0.2, 2.3), -0.135, '#cfe8ee');
    for (const [q, c] of [[rect(-0.66, 1.42, -0.42, 1.56), '#c9323a'], [rect(-0.76, 0.98, -0.32, 1.42), HUE.red], [rect(-0.84, 0.86, -0.24, 0.99), '#c9323a'], [rect(-0.9, 1.08, -0.79, 1.14), '#d8dce8'], [rect(-0.29, 1.08, -0.18, 1.14), '#d8dce8'], [rect(-0.6, 0.75, -0.48, 0.87), '#d8dce8']]) lit.flat(out, q, -0.128, c); // prettier-ignore
    shelf(out, -0.12, 0.22, 1.5, -0.135, 0.05);
    goods(out, -0.11, 0.24, 1.5, -0.12, 'v', { k: 0.8 });
    surround(out, door, 0.12, HUE.cream);
    doorIn(out, door, { n: 1, c: C.teal, glazed: 0.6, ny: 2, nx: 1, glow: '#ffd690' });
    out.box([0, 3.08, 0.05], [2.9, 0.52, 0.1], W(C.teal));
    sign(out, 'peluqueria', 0, 3.08, 0.11, 2.1);
    // the pole every barber has, everywhere
    out.box([-1.72, 2.2, 0.08], [0.05, 0.05, 0.2], W(C.iron));
    for (let i = 0; i < 9; i++) out.lathe([-1.66, 1.72 + i * 0.1, 0.2], [[0.075, 0], [0.075, 0.1]], W([HUE.red, HUE.cream, '#3f4bd1'][i % 3], { seg: 12 })); // prettier-ignore
    for (const y of [1.66, 2.62])
      out.ball([-1.66, y, 0.2], 0.09, { m: 'metal', c: '#e2b04a', s: null, seg: 10, rings: 6 });
    up.forEach((q, i) => {
      windowIn(out, q, { stone: C.stone, t: 0.13, nx: 4, ny: 3, sill: 0, key: 1, dark: '#54406e', curtain: i ? 0 : HUE.cream }); // prettier-ignore
      balcony(out, -1.25, 1.25, q[1], { d: 0.45, stone: C.stone, c: C.iron, rings: 1 });
      if (i) for (const x of [-0.8, 0.1, 0.8]) bush(out, x, q[1] + 0.25, 0.24, 0.24, { c: x ? C.leaf2 : C.leaf, bloom: '#ffffff' }); // prettier-ignore
    });
    cornice(out, w, h, C.stone);
  },
  // ---------- the street to the south: a yellow house with a gate, an aqua one behind the toy stand ----------
  este(out, [w, h, d]) {
    const gate = [-2.9, 0, -0.3, 2.6],
      door = [0.7, 0, 1.7, 2.6],
      win = [2.35, 0.95, 3.35, 2.5],
      up = [-2.6, 0, 2.6].map((x) => [x - 0.5, 3.65, x + 0.5, 5.45]);
    shell(out, w, h, d, { c: C.yellow, side: tone(C.yellow, -0.12), holes: [gate, door, win, ...up], parapet: 0.5, cap: C.stone, l: 0 }); // prettier-ignore
    base(out, w, 0.6, '#a8604f', [[-3.02, -0.18], [0.56, 1.84]]); // prettier-ignore
    surround(out, gate, 0.12, C.stone);
    grip(out, gate);
    // a folding gate of sheet iron, in green, with somebody's small door in it
    beam(out, [gate[0], 0.03, -0.14], [gate[2], gate[3], -0.1], C.green2);
    for (let i = 1; i < 8; i++) flat(out, rect(gate[0] + i * 0.325 - 0.014, 0.05, gate[0] + i * 0.325 + 0.014, gate[3]), -0.09, tone(C.green2, -0.3)); // prettier-ignore
    flat(out, rect(gate[0], 2.1, gate[2], 2.16), -0.088, tone(C.green2, 0.2));
    out.ball([-1.7, 1.05, -0.07], 0.035, { m: 'metal', c: '#e2b04a', s: null, seg: 8, rings: 5 });
    sign(out, 'noestacionarse', -1.6, 1.65, -0.08, 1.0);
    surround(out, door, 0.13, C.stone, { key: 1 });
    doorIn(out, door, { c: '#8a4336', glazed: 0.35, glow: '#ffd890' });
    windowIn(out, win, { stone: C.stone, dark: '#5a5480', curtain: HUE.cream });
    grille(out, win);
    sign(out, 'no24', 2.0, 2.2, 0.02, 0.2);
    up.forEach((q, i) =>
      french(out, (q[0] + q[2]) / 2, 3.65, { h: 1.75, curtain: i ? HUE.cream : 0, dark: '#5a5480' }),
    );
    box(out, -2.6, 3.65, 0.24, 0.9, HUE.pink);
    box(out, 2.6, 3.65, 0.24, 0.9, HUE.red);
    cornice(out, w, h, C.stone);
    sign(out, 'calle', -3.45, 2.9, 0.02, 0.8);
  },
  oeste(out, [w, h, d]) {
    const door = [2.35, 0, 3.45, 2.75, 0.45],
      low = [[-3.3, 0.95, -2.3, 2.6], [-1.4, 0.95, -0.4, 2.6], [0.5, 0.95, 1.5, 2.6]], // prettier-ignore
      up = [-2.8, -0.9, 1, 2.9].map((x) => [x - 0.45, 3.9, x + 0.45, 5.95, 0.4]);
    shell(out, w, h, d, {
      c: C.aqua,
      side: tone(C.aqua, -0.12),
      holes: [door, ...low, ...up],
      parapet: 0.6,
      cap: C.stone,
    });
    base(out, w, 0.6, C.lava, [[2.2, 3.6]]);
    surround(out, door, 0.15, C.stone, { key: 1 });
    doorIn(out, door, { c: '#c0563f', glazed: 0, panels: 3, glow: '#ffd890' });
    for (const q of low) windowIn(out, q, { stone: C.stone, dark: '#3f5a72', curtain: HUE.cream }), grille(out, q, HUE.cream), grip(out, q); // prettier-ignore
    up.forEach((q, i) => (windowIn(out, q, { stone: C.stone, t: 0.12, ny: 4, sill: 1, key: 1, dark: '#3f5a72', curtain: i % 2 ? HUE.cream : 0 }), i % 2 || box(out, (q[0] + q[2]) / 2, 3.93, 0.13, 0.85, [HUE.red, 0, HUE.pink][i]))); // prettier-ignore
    bands(out, -w / 2, w / 2, [[3.25, 0.14, 0.09, C.stone]]);
    cornice(out, w, h, C.stone);
    sign(out, 'plaza', 3.4, 3.05, 0.02, 0.8);
  },
  // ---------- tortillas: white tiles, a counter, warm paper parcels ----------
  tortillas(out, [w, h, d]) {
    const R = [-1.75, 1.35, 2.5, 1.4];
    shell(out, w, h, d, {
      c: C.terra,
      side: tone(C.terra, -0.12),
      rooms: [R],
      parapet: 0.6,
      open: 'flr',
      cap: C.stone,
    });
    base(out, w, 0.5, C.lava, [[R[0], R[1]]]);
    inside(out, R[0], R[1], R[2], R[3], '#f6dfb4', { floor: '#c98a6a' });
    // tiles on the wall behind
    for (let i = 1; i < 8; i++) lit.flat(out, rect(R[0] + i * 0.3875 - 0.008, 0.9, R[0] + i * 0.3875 + 0.008, 2.5), -1.38, '#e3c090'); // prettier-ignore
    for (let j = 0; j < 4; j++) lit.flat(out, rect(R[0], 0.95 + j * 0.39, R[1], 0.966 + j * 0.39), -1.378, '#e3c090');
    // the machine: a drum and a belt, tortillas on it
    lit.box(out, [-0.95, 0.9, -1.15], [1.0, 0.85, 0.3], '#a9b6c8');
    lit.flat(out, disc(-1.12, 1.36, 0.24, 14), -0.99, '#7f8fae');
    lit.flat(out, disc(-1.12, 1.36, 0.09, 10), -0.985, HUE.butter);
    lit.box(out, [0.25, 1.28, -1.1], [1.5, 0.06, 0.3], '#7f8fae');
    for (let i = 0; i < 4; i++) lit.box(out, [-0.3 + i * 0.36, 1.34, -1.08], [0.27, 0.02, 0.26], '#f3cf86');
    counter(out, R[0] + 0.02, R[1] - 0.02, -0.48, -0.1, 0.95, HUE.cream, C.teal);
    flat(out, rect(R[0] + 0.1, 0.12, R[1] - 0.1, 0.3), -0.095, C.teal);
    // stacks: one in its cloth, two in paper
    for (let k = 0; k < 9; k++) out.lathe([-0.95, 0.95 + k * 0.022, -0.26], [[0.15, 0], [0.15, 0.018], [0, 0.018]], W(k % 2 ? '#f3cf86' : '#e8bd70', { seg: 14 })); // prettier-ignore
    for (const x of [-0.35, 0.02]) out.box([x, 1.04, -0.26], [0.27, 0.17, 0.27], W('#f2e6d2', { yaw: x }));
    out.box([0.75, 1.05, -0.27], [0.42, 0.2, 0.3], W('#d9e2ea'));
    out.box([0.75, 1.17, -0.27], [0.34, 0.03, 0.24], W('#a9b6c8'));
    surround(out, [R[0], 0, R[1], R[2]], 0.12, C.stone);
    awning(out, -2.25, 2.25, 2.74, 0.34, 1.05, [HUE.cream, C.terra], { w: 0.38, v: 0.15, bar: 1 });
    out.box([0, 3.05, 0.05], [3.0, 0.58, 0.1], W(HUE.cream));
    sign(out, 'tortilleria', 0, 3.05, 0.11, 2.6);
    steam(out, -0.95, 1.2, -0.25, 0.16, 0.8);
    cornice(out, w, h, C.stone);
    pool(out, -0.2, L(4.4), 0.7, 1.6, 0.75, { a: 0.3, c: '#ffd08a' });
  },
  // ---------- cream walls, a blue door, and a bougainvillea that has taken over ----------
  azul(out, [w, h, d]) {
    const door = [-1.65, 0, -0.55, 2.6],
      win = [0.6, 0.95, 1.6, 2.5],
      up = [-1.1, 1.1].map((x) => [x - 0.5, 3.9, x + 0.5, 6.1]);
    shell(out, w, h, d, {
      c: C.cream,
      side: tone(C.cream, -0.12),
      holes: [door, win, ...up],
      parapet: 0.6,
      cap: '#3f6fc0',
    });
    base(out, w, 0.75, '#3f6fc0', [[-1.79, -0.41]]);
    surround(out, door, 0.14, '#3f6fc0');
    doorIn(out, door, { c: '#2f57a8', glazed: 0, panels: 3, knob: HUE.butter });
    windowIn(out, win, { stone: '#3f6fc0', dark: '#5a5480', curtain: HUE.cream });
    grille(out, win, '#2f57a8');
    up.forEach((q) => windowIn(out, q, { stone: '#3f6fc0', t: 0.12, ny: 4, dark: '#5a5480', curtain: HUE.cream }));
    bands(out, -w / 2, w / 2, [[h - 0.16, 0.15, 0.12, '#3f6fc0']]);
    vine(out, [[[2.15, 0.1], [2.1, 1.3], [1.95, 2.4], [1.9, 3.3], [2.1, 4.4], [1.95, 5.6], [2.05, 6.4]], [[1.95, 2.7], [1.2, 3.25], [0.2, 3.4], [-0.8, 3.25], [-1.7, 3.35], [-2.1, 3.0], [-2.15, 2.5]], [[1.9, 3.4], [1.0, 3.65], [0.1, 3.75]]], 5, { r: 0.36 }); // prettier-ignore
  },
  // ---------- the stationer's, one floor, its roof is where people sit ----------
  papel(out, [w, h, d]) {
    const win = [-1.45, 0.7, 0.4, 2.45],
      door = [0.7, 0, 1.5, 2.45];
    shell(out, w, h, d, { c: C.mustard, side: '#f6dcc0', holes: [win, door], parapet: 0.45, open: 'br', cap: C.stone, top: '#c98a72', skip: 'l' }); // prettier-ignore
    base(out, w, 0.5, C.lava, [[0.58, 1.62]]);
    const z = -0.15;
    lit.flat(out, rect(...win), z, '#ffd99a');
    for (const [y, s] of [[1.15, 'ksbk'], [1.6, 'bksb'], [2.02, 'sbks']]) shelf(out, win[0], win[2], y, z + 0.01, 0.06), goods(out, win[0] + 0.08, win[2] - 0.05, y, z + 0.03, s, { seed: y * 5, k: 0.85 }); // prettier-ignore
    // sheets of coloured paper, and pencils as large as a loaf
    ['#e8447a', '#ffd56b', '#59bdbb', '#ff8f5e', '#8f7fe0'].forEach((c, i) => lit.flat(out, [[-1.35 + i * 0.32, 0.74], [-1.05 + i * 0.32, 0.74], [-1.0 + i * 0.32, 1.02], [-1.3 + i * 0.32, 1.02]], z + 0.07 + i * 0.004, c)); // prettier-ignore
    surround(out, win, 0.1, C.teal, { sill: 1, d: 0.06 });
    beam(out, [-0.55, win[1], -0.03], [-0.5, win[3], 0.01], C.teal);
    surround(out, door, 0.1, C.teal, { d: 0.06 });
    doorIn(out, door, { n: 1, c: C.teal, glazed: 0.6, ny: 2, nx: 1, glow: '#ffd890' });
    out.box([0, 2.98, 0.05], [w - 0.3, 0.56, 0.1], W(BLUE));
    sign(out, 'papeleria', 0, 2.98, 0.11, 2.5);
    bands(out, -w / 2, w / 2, [[3.42, 0.12, 0.12, C.stone]]);
  },
  // ---------- juice: a counter under a heap of fruit ----------
  jugos(out, [w, h, d]) {
    const R = [-1.55, 1.55, 2.5, 1.6];
    shell(out, w, h, d, { c: C.coral, side: '#f6dcc0', rooms: [R], parapet: 0.45, open: 'l', cap: C.stone, top: '#c98a72', skip: 'r' }); // prettier-ignore
    inside(out, R[0], R[1], R[2], R[3], '#ffe0a0', { floor: '#c98a6a' });
    for (const [y, s, k] of [[1.35, 'vjvvjv', 2], [1.85, 'jojvoj', 6]]) shelf(out, R[0] + 0.1, R[1] - 0.1, y, -1.58, 0.2, '#e2705a'), goods(out, R[0] + 0.15, R[1] - 0.15, y, -1.48, s, { seed: k, cols: ['#ff9f2e', '#f0503a', '#8fc04a', '#ffe066', '#b8305a', '#ffb0a0'] }); // prettier-ignore
    counter(out, R[0] + 0.02, R[1] - 0.02, -0.62, -0.12, 0.98, HUE.cream, '#e2705a');
    for (let i = 0; i < 6; i++) flat(out, disc(-1.22 + i * 0.49, 0.5, 0.17, 14), -0.112, i % 2 ? '#8fc04a' : '#ff9f2e'), flat(out, disc(-1.22 + i * 0.49, 0.5, 0.125, 12), -0.108, i % 2 ? '#d8ee9a' : '#ffd08a'); // prettier-ignore
    // oranges in a pyramid, papayas, a pineapple, glasses
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - j; i++) for (let k = 0; k < (j < 2 ? 2 : 1); k++) out.ball([-1.2 + i * 0.155 + j * 0.078, 1.055 + j * 0.122, -0.46 + k * 0.15 + j * 0.05], 0.078, W(['#ff9f2e', '#ffb04a', '#f58a24'][(i + j + k) % 3], { m: 'glow', seg: 9, rings: 6 })); // prettier-ignore
    for (const [x, c] of [[-0.42, '#ff8f4a'], [-0.24, '#f0a04a']]) out.lathe([x, 0.98, -0.36], [[0, 0], [0.07, 0.03], [0.085, 0.13], [0.05, 0.24], [0, 0.27]], W(c, { seg: 10 })); // prettier-ignore
    out.lathe(
      [0.02, 0.98, -0.38],
      [
        [0.05, 0],
        [0.09, 0.07],
        [0.085, 0.18],
        [0.04, 0.24],
      ],
      W('#e2a83e', { seg: 9 }),
    );
    for (let i = 0; i < 5; i++) out.poly([[0.02, 1.2, -0.38], [0.02 + cos(i * 1.26) * 0.05, 1.27, -0.38 + sin(i * 1.26) * 0.05], [0.02 + cos(i * 1.26 + 0.2) * 0.13, 1.4, -0.38 + sin(i * 1.26 + 0.2) * 0.13]], { m: 'leaf', c: '#6fa04a', s: null, two: 1 }); // prettier-ignore
    ['#ff9f2e', '#b8305a', '#6fb04a', '#ffe066'].forEach((c, i) => (out.lathe([0.42 + i * 0.27, 0.98, -0.3 - (i % 2) * 0.12], [[0.05, 0], [0.068, 0.2, tone(c, 0.35)], [0, 0.2]], W(c, { seg: 10 })), out.rod([0.44 + i * 0.27, 1.05, -0.3 - (i % 2) * 0.12], [0.49 + i * 0.27, 1.32, -0.3 - (i % 2) * 0.12], 0.008, W(i % 2 ? HUE.red : HUE.cream, { seg: 5 })))); // prettier-ignore
    base(out, w, 0.5, C.lava, [[R[0], R[1]]]);
    awning(out, -1.7, 1.7, 2.86, 0.36, 0.85, ['#ffb23e', HUE.cream], { w: 0.34, v: 0.16, bar: 1 });
    out.box([0, 3.12, 0.05], [w - 0.3, 0.46, 0.1], W('#c23f3a'));
    sign(out, 'jugos', 0, 3.12, 0.11, 2.85);
    bands(out, -w / 2, w / 2, [[3.42, 0.12, 0.12, C.stone]]);
    pool(out, 0, L(4.4), 0.8, 1.7, 0.75, { a: 0.28, c: '#ffcf7a' });
  },
  /** the gate to the courtyard, and the way over it from roof to roof */
  arco(out, [w, h, d]) {
    const q = [-0.95, 0, 0.95, 2.75, 0.85];
    for (const z of [0, -d]) out.in(0, 0, z, z ? PI : 0, (o) => (wallWith(o, -w / 2, 0, w / 2, h + 0.45, [q], { c: C.rose, depth: 0.3 }), surround(o, q, 0.17, C.stone, { key: 1, d: 0.06 }))); // prettier-ignore
    // the same two walls from inside, over the round of the gate
    for (const z of [-0.3, 0.3 - d]) out.in(0, 0, z, z === -0.3 ? PI : 0, (o) => wallWith(o, -0.95, 0, 0.95, 2.9, [q], { c: tone(C.rose, -0.05), depth: 0 })); // prettier-ignore
    for (const s of [-1, 1]) out.hardBox([s * 1.125, h / 2, -d / 2], [0.35, h, d], { s: 'house' });
    out.hardBox([0, h - 0.3, -d / 2], [w, 0.6, d], { s: 'roof' });
    for (const s of [-1, 1]) out.poly(s < 0 ? [[-0.951, 0, -0.3], [-0.951, 0, -d + 0.3], [-0.951, 2.9, -d + 0.3], [-0.951, 2.9, -0.3]] : [[0.951, 0, -d + 0.3], [0.951, 0, -0.3], [0.951, 2.9, -0.3], [0.951, 2.9, -d + 0.3]], W(tone(C.rose, 0.1))); // prettier-ignore
    out.poly([[-0.95, 2.9, -d + 0.3], [0.95, 2.9, -d + 0.3], [0.95, 2.9, -0.3], [-0.95, 2.9, -0.3]], W(tone(C.rose, -0.1))); // prettier-ignore
    out.poly([[-w / 2, h, 0], [w / 2, h, 0], [w / 2, h, -d], [-w / 2, h, -d]], { m: 'ground', c: '#c98a72', s: null }); // prettier-ignore
    for (const z of [-0.08, -d + 0.08]) out.box([0, h + 0.225, z], [w, 0.45, 0.16], { m: 'wall', c: C.rose, s: 'house', d: 1, skip: 'y' }), out.box([0, h + 0.47, z], [w + 0.04, 0.07, 0.24], W(C.stone)); // prettier-ignore
    out.box([0, 2.35, -d / 2], [0.02, 0.5, 0.02], W(C.iron));
    out.ball([0, 2.1, -d / 2], 0.13, { m: 'glow', c: '#ffe6ad', s: null, seg: 10, rings: 7 });
    pool(out, 0, L(4.4), -d / 2, 0.8, 0.9, { a: 0.35 });
    vine(out, [[[-1.3, 2.6], [-1.25, 3.4], [-0.6, 3.75], [0.2, 3.8], [0.9, 3.7], [1.25, 3.3], [1.3, 2.7]]], 3, { r: 0.33 }); // prettier-ignore
  },
  // ---------- both small streets: plain walls, one with a painted shutter ----------
  nw(out, [w, h, d]) {
    const gate = [0.4, 0, 2.7, 2.35],
      win = [-2.6, 0.95, -1.4, 2.5],
      up = [-2, 0, 2].map((x) => [x - 0.45, 3.6, x + 0.45, 5.4]);
    shell(out, w, h, d, { c: C.pink, side: tone(C.pink, -0.1), holes: [gate, win, ...up], parapet: 0.5, cap: C.stone });
    base(out, w, 0.5, C.lava, [[0.28, 2.82]]);
    surround(out, gate, 0.12, C.stone);
    grip(out, gate);
    grip(out, win);
    flat(out, rect(...gate), -0.13, '#f3c25a', { m: 'wall' });
    sign(out, 'colibri', 1.55, 1.2, -0.115, 2.26);
    windowIn(out, win, { stone: C.stone, dark: '#5a5480', curtain: HUE.cream, nx: 3 });
    grille(out, win);
    up.forEach((q) => windowIn(out, q, { stone: C.stone, t: 0.12, dark: '#5a5480', curtain: HUE.cream }));
    cornice(out, w, h, C.stone);
  },
  ne(out, [w, h, d]) {
    const door = [-2.6, 0, -1.5, 2.6, 0.4],
      low = [[-0.5, 0.95, 0.5, 2.5], [1.6, 0.95, 2.6, 2.5]], // prettier-ignore
      up = [-2.05, 0, 2.05].map((x) => [x - 0.5, 3.9, x + 0.5, 6.0]);
    shell(out, w, h, d, {
      c: C.terra,
      side: tone(C.terra, -0.1),
      holes: [door, ...low, ...up],
      parapet: 0.5,
      cap: C.stone,
    });
    base(out, w, 0.5, C.lava, [[-2.74, -1.36]]);
    surround(out, door, 0.14, C.stone, { key: 1 });
    doorIn(out, door, { c: C.green2, glazed: 0, panels: 3, glow: '#ffd890' });
    for (const q of low) windowIn(out, q, { stone: C.stone, dark: '#5a4468', curtain: HUE.cream }), grille(out, q);
    up.forEach((q, i) =>
      french(out, (q[0] + q[2]) / 2, 3.9, { h: 2.1, curtain: i === 1 ? 0 : HUE.cream, dark: '#5a4468' }),
    );
    box(out, 0, 3.9, 0.24, 0.9, HUE.pink);
    cornice(out, w, h, C.stone);
  },
};
const BLUE = '#2f57a8';
/**
 * A climbing plant in flower on a wall. L: branches, each a line of points [x, y]. It grows along them: thick below, thin at the tips,
 * more flower than leaf. o.r: half its width
 */
export function vine(out, L, seed = 1, o = {}) {
  const r = dice(seed * 13 + 1);
  for (const pts of L) {
    const long = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])),
      all = long.reduce((a, b) => a + b, 0);
    out.tube(pts.map(([x, y]) => [x, y, 0.05]), 0.03, W('#7a5560')); // prettier-ignore
    for (let s = 0.1; s < all; s += 0.22) {
      let i = 0,
        t = s;
      while (i < long.length - 1 && t > long[i]) t -= long[i++];
      const u = t / long[i],
        k = (o.r || 0.3) * (1.1 - (0.55 * s) / all),
        x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u + (r() - 0.5) * k * 1.5,
        y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u + (r() - 0.5) * k * 1.5,
        R = k * (0.62 + r() * 0.4),
        green = r() < 0.27;
      // a dark heart, and thin leaves of colour all over it
      out.ball([x, y, 0.05], R * 0.72, W(green ? '#4f7548' : '#a82a72', { seg: 6, rings: 4 }));
      const K = green ? [C.leaf, C.leaf2, '#5f8548'] : [C.bougain, '#f05a98', '#ff86b4', '#c92f78'];
      for (let n = 0, m = round(R * 56); n < m; n++) {
        const e = r() * 1.75,
          t = r() * 2 * PI,
          d = [sin(e) * cos(t), sin(e) * sin(t), cos(e)],
          a = r() * 6,
          w = 0.05 + r() * 0.035,
          P0 = [x + d[0] * R, y + d[1] * R, 0.05 + d[2] * R * 0.85],
          U = [cos(a), sin(a), -(d[0] * cos(a) + d[1] * sin(a)) / max(0.35, d[2])],
          V = [d[1] * U[2] - d[2] * U[1], d[2] * U[0] - d[0] * U[2], d[0] * U[1] - d[1] * U[0]],
          at = (u, v, o2 = 0) => P0.map((c, q) => c + U[q] * u * w + V[q] * v * w + d[q] * o2);
        out.poly([at(-1.3, 0, 0.03), at(0, -0.85), at(1.3, 0, 0.03), at(0, 0.85)], { m: 'thin', c: K[n % K.length], s: null }); // prettier-ignore
      }
    }
  }
}
/** the round corner house. Its nose is half a circle of 3 m; behind it two straight sides. y 0 to 10 */
export function deco(out) {
  const R = 3,
    zc = -3,
    H = 9.8,
    N = 24,
    p = (a, r) => [sin(a) * r, zc + cos(a) * r],
    // a band round the nose and along both sides
    band = (y0, y1, r, c, o = {}) => {
      for (let i = 0; i < N; i++) {
        const [a, b] = [-PI / 2 + (i / N) * PI, -PI / 2 + ((i + 1) / N) * PI],
          [q, k] = [p(a, r), p(b, r)];
        if (!o.skip?.(i)) out.poly([[q[0], y0, q[1]], [k[0], y0, k[1]], [k[0], y1, k[1]], [q[0], y1, q[1]]], W(c, o)); // prettier-ignore
        if (o.top) out.poly([[q[0], y1, q[1]], [k[0], y1, k[1]], [...p(b, o.top)].toSpliced(1, 0, y1), [...p(a, o.top)].toSpliced(1, 0, y1)], W(o.topC || tone(c, 0.2))); // prettier-ignore
        if (o.under) out.poly([[...p(a, o.under)].toSpliced(1, 0, y0), [...p(b, o.under)].toSpliced(1, 0, y0), [k[0], y0, k[1]], [q[0], y0, q[1]]], W(tone(c, -0.25))); // prettier-ignore
      }
      if (o.sides !== 0)
        for (const s of [-1, 1]) {
          const a = [s * r, y0, zc],
            b = [s * r, y0, zc - 7],
            e = s > 0 ? [a, b] : [b, a];
          out.poly([...e, [e[1][0], y1, e[1][2]], [e[0][0], y1, e[0][2]]], W(c, o));
          if (o.top) beam(out, [s > 0 ? R - 0.02 : -r, y1 - 0.02, zc - 7], [s > 0 ? r : -R + 0.02, y1, zc], o.topC || tone(c, 0.2), { skip: s > 0 ? 'X' : 'x' }); // prettier-ignore
          if (o.under) out.poly([[s * max(R, o.under), y0, zc], [s * r, y0, zc], [s * r, y0, zc - 7], [s * max(R, o.under), y0, zc - 7]], W(tone(c, -0.25), { two: 1 })); // prettier-ignore
          // what sticks out ends at the lane behind
          if ((o.top || o.under) && r > R) out.poly((s > 0 ? [[r, y0], [R, y0], [R, y1 - 0.02], [r, y1 - 0.02]] : [[-R, y0], [-r, y0], [-r, y1 - 0.02], [-R, y1 - 0.02]]).map(([x, y]) => [x, y, zc - 7]), W(tone(c, -0.1))); // prettier-ignore
        }
    },
    glassy = (i) => i > 2 && i < N - 3;
  // solid: the nose, its body, the canopy
  out.hard({ t: 'cyl', c: out.P(0, H / 2, zc), r: R, h: H / 2 }, { s: 'house' });
  out.hardBox([0, H / 2, zc - 3.5], [R * 2, H, 7], { s: 'house' });
  // ground floor: dark red tiles, the shop window goes round the nose
  band(0, 0.75, R + 0.03, '#a8494a', { top: R - 0.1 });
  band(0.75, 2.75, R, '#a8494a', { skip: (i) => i > 4 && i < N - 5 });
  band(0.75, 2.75, R - 0.1, '#ffdf9f', { m: 'glow', sides: 0, skip: (i) => i < 5 || i > N - 6 });
  band(0.75, 1.0, R - 0.05, HUE.cream, { m: 'glow', sides: 0, skip: (i) => i < 5 || i > N - 6 });
  band(2.75, 3.2, R + 0.02, C.deco, { under: R - 0.12 });
  /** where a window that goes round the nose ends: the thickness of the wall on both sides */
  const jamb = (i, y0, y1, r, c) => {
    for (const k of [i, N - i]) {
      const a = -PI / 2 + (k / N) * PI, [u, v] = [p(a, R), p(a, r)]; // prettier-ignore
      out.poly([[u[0], y0, u[1]], [v[0], y0, v[1]], [v[0], y1, v[1]], [u[0], y1, u[1]]], W(tone(c, -0.15), { two: 1 })); // prettier-ignore
    }
  };
  jamb(5, 0.75, 2.75, R - 0.12, '#a8494a');
  // tubs of ice cream, and lollies on the pane
  const K = ['#d5e86a', '#ffb23e', '#f0785a', '#fff6e2', '#b0683e', '#f58fae', '#8fe3cf'];
  for (let i = 0; i < 15; i++) {
    const a = -1.12 + i * 0.16;
    if (abs(a - 0.24) < 0.22) continue;
    out.in(sin(a) * (R - 0.03), 0, zc + cos(a) * (R - 0.03), a, (o) => {
      lit.ball(o, 0, 1.1, 0, 0.17, K[i % 7], 0.12);
      lit.flat(o, rect(-0.2, 0.98, 0.2, 1.06), 0.006, C.teal);
    });
  }
  for (let i = 0; i <= 14; i++) {
    const [a, b] = [p(-1.22 + (i / 14) * 2.44, R - 0.02), i];
    if (b % 2 === 0) out.rod([a[0], 0.75, a[1]], [a[0], 2.75, a[1]], 0.03, W(C.teal, { seg: 5 }));
  }
  // the door in the nose, a little to the right
  out.in(sin(0.24) * R, 0, zc + cos(0.24) * R, 0.24, (o) => {
    o.box([0, 1.35, 0.0], [1.15, 2.7, 0.12], W(C.teal));
    lit.flat(o, rect(-0.42, 0.5, 0.42, 2.5), 0.066, '#ffe6ad');
    lit.flat(o, disc(0, 1.75, 0.3, 18), 0.07, '#f58fae');
    lit.flat(o, disc(0, 1.75, 0.2, 16), 0.073, '#fff6e2');
    beam(o, [-0.42, 1.1, 0.07], [0.42, 1.16, 0.1], C.teal);
    o.span([-0.7, 0, 0], [0.7, 0.07, 0.4], { m: 'ground', c: C.stone, s: null, skip: 'y' });
  });
  // the canopy: people climb on it, so it is solid
  band(3.2, 3.42, R + 0.85, C.teal, { top: R - 0.02, under: R, topC: '#c9b8a8' });
  band(3.27, 3.32, R + 0.862, HUE.cream);
  out.hard({ t: 'cyl', c: out.P(0, 3.31, zc), r: R + 0.85, h: 0.11 }, { s: 'roof' });
  for (const s of [-1, 1]) out.hardBox([s * (R + 0.42), 3.31, zc - 3.5], [0.86, 0.22, 7], { s: 'roof' });
  out.in(0, 0, zc + R + 0.87, 0, (o) => holdOn(o, -1.2, 1.2, 3.42, 0.0));
  for (const s of [-0.75, 0.75]) out.in(sin(s) * (R + 0.87), 0, zc + cos(s) * (R + 0.87), s, (o) => holdOn(o, -0.9, 0.9, 3.42, 0)); // prettier-ignore
  for (const s of [-1, 1]) out.in(s * (R + 0.86), 0, zc - 1.2, (s * PI) / 2, (o) => holdOn(o, -1.1, 1.1, 3.42, 0));
  // its name on the wall over the canopy, which is left free for whoever runs round it
  out.in(0, 0, zc + R + 0.03, 0, (o) => sign(o, 'neveria', 0, 3.83, 0, 2.3));
  // two floors: long windows that go round the corner, lines between them
  for (const y of [4.35, 7.0]) {
    band(3.42 + (y > 5 ? 2.65 : 0), y, R, C.deco);
    band(y, y + 1.5, R, C.deco, { skip: glassy, sides: 0 });
    band(y, y + 1.5, R - 0.14, '#4a6f86', { sides: 0, skip: (i) => !glassy(i) });
    band(y + 0.75, y + 1.42, R - 0.13, '#9fd0dc', { sides: 0, skip: (i) => !glassy(i) || i % 6 < 2 });
    band(y + 1.5, y + 1.72, R, C.deco);
    jamb(3, y, y + 1.5, R - 0.15, C.deco);
    band(y - 0.16, y, R + 0.12, C.teal, { top: R - 0.14, under: R });
    band(y + 1.5, y + 1.6, R + 0.22, C.deco, { top: R - 0.02, under: R - 0.14 });
    for (let i = 3; i <= N - 3; i += 1) {
      const a = p(-PI / 2 + (i / N) * PI, R - 0.1);
      out.rod([a[0], y, a[1]], [a[0], y + 1.5, a[1]], i % 3 ? 0.022 : 0.045, W(C.teal, { seg: 4 }));
    }
    for (const v of [0.5, 1.0]) band(y + v - 0.02, y + v + 0.02, R - 0.1, C.teal, { sides: 0, skip: (i) => !glassy(i) }); // prettier-ignore
    // the sides
    for (const s of [-1, 1])
      out.in(s * R, 0, zc - 3.2, (s * PI) / 2, (o) => {
        wallWith(o, s > 0 ? -3.2 : -3.8, y, s > 0 ? 3.8 : 3.2, y + 1.5, [-2.5, -0.3, 1.9].map((x) => [x - 0.6, y, x + 0.6, y + 1.5]), { c: C.deco, depth: 0.14 }); // prettier-ignore
        for (const x of [-2.5, -0.3, 1.9]) glass(o, [x - 0.6, y, x + 0.6, y + 1.5], -0.125, { nx: 3, ny: 3, c: C.teal, bar: 0.04, dark: '#4a6f86' }); // prettier-ignore
      });
  }
  band(8.72, H + 0.4, R, C.deco);
  band(H + 0.4, H + 0.5, R + 0.1, C.teal, { top: R - 0.3, under: R });
  for (const v of [9.15, 9.4, 9.65]) band(v, v + 0.07, R + 0.025, C.teal);
  out.lathe(
    [0, H, zc],
    [
      [R, 0],
      [0, 0.01],
    ],
    { m: 'ground', c: '#c9a893', s: null, seg: 24 },
  );
  // its back, to the lane: plain, four windows. The painted wall (lane.js) hangs on it
  out.in(0, 0, zc - 7, PI, (o) => {
    const holes = [4.35, 7.0].flatMap((y) => [-1.5, 1.5].map((x) => [x - 0.6, y, x + 0.6, y + 1.5]));
    wallWith(o, -R, 0, R, H + 0.4, holes, { c: C.deco, depth: 0.14 });
    for (const q of holes) glass(o, q, -0.125, { nx: 3, ny: 3, c: C.teal, bar: 0.04, dark: '#4a6f86' });
    beam(o, [-R - 0.1, H + 0.4, 0], [R + 0.1, H + 0.5, 0.1], C.teal);
    beam(o, [-R + 0.02, H, -0.3], [R - 0.02, H + 0.5, 0], C.teal, { skip: 'Zy' });
  });
  // three fins up the nose and a mast: every house of that time wanted to be a ship
  for (const [x, t] of [[0, 1.1], [-0.42, 0.75], [0.42, 0.75]]) out.box([x, 7.05 + t / 2, zc + R + 0.06 - abs(x) * 0.16], [0.16, 5.2 + t, 0.34], W(x ? C.teal : C.deco)); // prettier-ignore
  out.rod([0, 10.2, zc + R - 0.3], [0, 12.6, zc + R - 0.3], 0.035, W(HUE.cream));
  out.ball([0, 12.65, zc + R - 0.3], 0.08, W(HUE.red, { seg: 8, rings: 6 }));
  pool(out, 0, L(4.4), zc + R + 0.75, 2.4, 0.8, { a: 0.3, c: '#ffd890' });
  // boards beside the door
  out.in(sin(-0.95) * (R + 0.05), 0, zc + cos(-0.95) * (R + 0.05), -0.95, (o) => sign(o, 'nieves', 0.0, 1.75, 0.0, 0.62, { board: C.teal, t: 0.03, edge: 0.03 })); // prettier-ignore
}
export { base, box, cornice, grip };
