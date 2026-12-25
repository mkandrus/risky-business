// What is built onto the fronts: shop windows, lattice, doors, balconies. FRONTS[name](out, w, h, item) works in the house's own space: x along
// the front (right as you look at it), z out of it, y up. w: the front's width, h: the height it may use.
// Every front is one idea and one resting place for the eye: the shop its sign, the sweets their jars, the home its warm door.
import { C } from './look.js';
import { beam, flat, rect, disc, lit, goods, topPic, frame, lattice, shoji, doors, noren, cloth, sign, lantern, pool, globe, blind, boards, tone, arc } from './wood.js'; // prettier-ignore
import { planter, bicycle, bottles } from './small.js';
import { SIGNS } from './signs.js';
const { PI, sin, cos, max } = Math,
  SIZE = (n) => SIGNS[n].h / SIGNS[n].w;
/** the room behind an open front: a warm back wall, its lower half darker, the side walls and the floor in the same light */
const room = (out, w, h, d, c = '#f2b266', o = {}) => {
  const x = w / 2 - 0.12,
    z = -d + 0.012,
    low = o.low ?? 0.95;
  lit.flat(out, rect(-x, 0, x, low), z, tone(c, -0.3));
  lit.flat(out, rect(-x, low, x, h - 0.4), z, c);
  lit.flat(out, rect(-x, h - 0.4, x, h), z, tone(c, 0.25));
  const side = (q, y0, y1, k) =>
    out.poly(
      q > 0
        ? [[x - 0.01, y0, z], [x - 0.01, y0, -0.02], [x - 0.01, y1, -0.02], [x - 0.01, y1, z]]
        : [[-x + 0.01, y0, -0.02], [-x + 0.01, y0, z], [-x + 0.01, y1, z], [-x + 0.01, y1, -0.02]],
      { m: 'glow', c: tone(c, k), s: null },
    ); // prettier-ignore
  for (const q of [-1, 1]) side(q, 0, low, -0.42), side(q, low, h, -0.2);
  out.poly([[-x, 0.004, -0.02], [x, 0.004, -0.02], [x, 0.004, z], [-x, 0.004, z]], { m: 'glow', c: tone('#c98a5c', -0.12), s: null }); // prettier-ignore
};
const shelf = (out, x0, x1, y, z, d = 0.2, c = '#b5663a') => lit.box(out, [(x0 + x1) / 2, y - 0.035, z + d / 2 - 0.02], [x1 - x0, 0.035, d], c); // prettier-ignore
/** posts and the beam over an open front */
const posts = (out, w, h, c, xs = [], t = 0.16) => {
  // broader than the side walls, so that these end behind them
  for (const x of [-w / 2 + t / 2 - 0.015, w / 2 - t / 2 + 0.015, ...xs]) {
    out.box([x, h / 2 - 0.02, 0], [t, h - 0.04, t], { m: 'wall', c, s: null, skip: 'yY' });
    out.hardBox([x, h / 2, 0], [t - 0.03, h, t], { s: 'house', d: 1 });
  }
  beam(out, [-w / 2 - 0.03, h - 0.24, -0.06], [w / 2 + 0.03, h, 0.095], tone(c, 0.05));
};
/** a counter you can lean on */
const counter = (out, x0, x1, z0, z1, h, c, top = C.pale) => {
  out.span([x0, 0, z0], [x1, h - 0.05, z1], { m: 'wall', c, s: 'wood', skip: 'y' });
  out.span([x0 - 0.04, h - 0.05, z0 - 0.02], [x1 + 0.04, h, z1 + 0.06], { m: 'wall', c: top, s: 'wood', d: 1 });
};
/** an upper wall: a long low window, a rail before it */
const upstairs = (out, w, y, o = {}) => {
  const x = o.x ?? w / 2 - 0.55,
    h = o.h || 0.95;
  shoji(out, -x, y, x, y + h, 0.02, { glow: o.glow || '#ffd38a', nx: o.nx || 8, ny: 2, c: o.c || C.wood, t: 0.035 });
  frame(out, -x, y, x, y + h, 0, 0.08, o.c || C.wood);
  if (o.rail !== 0)
    lattice(out, -x - 0.1, y - 0.12, x + 0.1, y + 0.32, 0.2, tone(o.c || C.wood, 0.06), {
      pitch: 0.26,
      bar: 0.045,
      rails: [0.04, 0.96],
    });
};
export const FRONTS = {
  // ---------- the home. Simple on purpose ----------
  home(out, w, h) {
    const c = C.wood2;
    // plaster above, boards below: two calm planes
    boards(out, -w / 2, 0.12, -0.36, 0.82, 0.012, '#a8604a', { up: 1, w: 0.36 });
    boards(out, 1.48, 0.12, w / 2, 0.82, 0.012, '#a8604a', { up: 1, w: 0.34 });
    // the footing, on both sides of the door
    for (const [a, b] of [[-w / 2 - 0.015, -0.38], [1.48, w / 2 + 0.015]]) beam(out, [a, 0, 0], [b, 0.14, 0.066], C.stone2, { m: 'ground' }); // prettier-ignore
    for (const x of [-w / 2 + 0.07, -0.37, 1.47, w / 2 - 0.07]) beam(out, [x - 0.07, 0, 0], [x + 0.07, h, 0.05], c);
    doors(out, -0.3, 1.4, 2.12, 0.02, { n: 2, c: '#c47c4c', low: 0.55, nx: 2, ny: 4, glow: '#ffe09a' });
    shoji(out, -0.3, 2.26, 1.4, 2.5, 0.02, { nx: 6, ny: 1, glow: '#ffe6ad', c });
    out.box([0.55, 1.05, 0.02], [1.7, 2.1, 0.05], { m: 'mark', c, s: 'door', d: 1, skip: 'XxYyZz' });
    // the window: lattice, and somebody's lamp behind it
    shoji(out, -2.12, 1.02, -0.78, 1.98, 0.012, { nx: 3, ny: 2, glow: '#ffdc92', c });
    lattice(out, -2.12, 1.02, -0.78, 1.98, 0.07, c, { pitch: 0.168, bar: 0.05, rails: [0.06, 0.94] });
    frame(out, -2.12, 1.02, -0.78, 1.98, 0, 0.08, c, { d: 0.09 });
    // a bench under it
    out.box([-1.55, 0.4, 0.4], [1.35, 0.055, 0.36], { m: 'wall', c: C.pale, s: 'wood' });
    for (const x of [-2.05, -1.05])
      out.box([x, 0.19, 0.4], [0.07, 0.38, 0.3], { m: 'wall', c: tone(C.pale, -0.2), s: 'wood', d: 1 });
    cloth(out, [[-1.82, 0.432, 0.23], [-1.32, 0.432, 0.23], [-1.32, 0.432, 0.57], [-1.82, 0.432, 0.57]], C.red2, { amp: 0, n: [1, 1] }); // prettier-ignore
    // lamp, name plate, letters
    globe(out, 1.76, 2.02, 0.17, 0.12);
    pool(out, 1.76, 1.9, 0.02, 0.5, 0.62, { wall: 1, a: 0.42, c: '#ffce7c' });
    sign(out, 'plate', 1.76, 1.5, 0.015, 0.14, { board: C.beam, t: 0.02, edge: 0.015 });
    out.box([2.12, 1.18, 0.07], [0.26, 0.34, 0.13], { m: 'wall', c: C.red, s: null });
    flat(out, rect(2.02, 1.28, 2.22, 1.3), 0.138, C.navy);
    pool(out, 0.55, 0.012, 1.15, 1.35, 1.0, { a: 0.5, c: '#ffc36e' });
    pool(out, 0.55, 1.5, 0.012, 2.1, 1.35, { wall: 1, a: 0.5, c: '#ffc070' });
    // a wide flat step, a mat, and what stands by a door where children live
    out.span([-0.45, 0, 0.06], [1.55, 0.07, 0.5], { m: 'ground', c: C.stone, s: 'stone' });
    out.lathe([2.18, 0, 0.32], [[0.13, 0], [0.16, 0.42], [0.13, 0.42], [0.11, 0.05]], { m: 'wall', c: C.indigo, s: 'stone', seg: 12, as: 'cyl' }); // prettier-ignore
    for (const [a, q, k] of [
      [2.12, C.butter, -0.03],
      [2.25, C.red, 0.03],
    ]) {
      // prettier-ignore
      out.rod([a, 0.1, 0.32], [a + k, 0.92, 0.26], 0.012, { m: 'wall', c: C.beam, s: null });
      out.lathe([a + k * 0.5, 0.2, 0.3], [[0.02, 0], [0.055, 0.5], [0.02, 0.56]], { m: 'wall', c: q, s: null, seg: 7 }); // prettier-ignore
    }
    planter(out, -2.32, 0.3, 0.9, 'geranium');
    for (const x of [-0.42, 1.52]) lantern(out, x, 2.56, 0.5, { c: '#ffd98a', k: 0.72 });
  },
  homeUp(out, w, h, it, low) {
    upstairs(out, w, low + 0.72, { x: 1.55, h: 0.8, nx: 8, c: C.wood2, glow: '#ffd68c' });
  },
  // ---------- the sweet shop: jars in lamplight, a low stepped counter, the shopkeeper in the middle ----------
  sweets(out, w, h, it) {
    const d = it.recess,
      z = -d + 0.03;
    room(out, w, h, d, '#f4b566');
    for (const [y, what, k, seed] of [[1.08, 'jjjbjj', 1, 2], [1.52, 'jbjjbj', 1, 5], [1.94, 'sbbosb', 1, 8]]) shelf(out, -2.05, 2.05, y, z, 0.2), goods(out, -2.0, 2.02, y, z + 0.1, what, { seed, k }); // prettier-ignore
    posts(out, w, h, C.wood);
    // trays on two steps to the left and to the right of the way in
    for (const [x0, x1] of [
      [-2.08, -0.42],
      [0.85, 2.08],
    ]) {
      // prettier-ignore
      out.span([x0, 0, -0.62], [x1, 0.78, -0.3], { m: 'wall', c: C.wood2, s: 'wood', skip: 'yz' });
      out.span([x0, 0, -0.3], [x1, 0.5, 0.04], { m: 'wall', c: C.wood2, s: 'wood', skip: 'yz' });
      const n = Math.round((x1 - x0) / 0.27),
        p = (x1 - x0) / n,
        K = [C.pink, C.butter, C.mint, C.red, C.lilac, C.cream, '#ff9f5a'];
      for (const [y, a, b, q] of [[0.785, -0.6, -0.32, 0], [0.505, -0.27, 0.01, 3]]) // prettier-ignore
        for (let i = 0; i < n; i++) {
          const x = x0 + (i + 0.5) * p,
            k = K[(i * 2 + q) % 7];
          lit.box(out, [x, y, (a + b) / 2], [p - 0.03, 0.07, b - a], C.pale);
          out.poly([[x - p * 0.4, y + 0.085, b - 0.03], [x + p * 0.4, y + 0.085, b - 0.03], [x + p * 0.4, y + 0.11, a + 0.03], [x - p * 0.4, y + 0.11, a + 0.03]], { m: 'glow', c: k, s: null }); // prettier-ignore
          for (let j = 0; j < 4; j++) lit.ball(out, x - p * 0.27 + (j % 2) * p * 0.5, y + 0.12 + (j > 1 ? 0.03 : 0), b - 0.06 - (j > 1 ? 0.1 : 0), 0.042, j % 3 ? tone(k, 0.3) : k); // prettier-ignore
        }
    }
    // prettier-ignore
    for (const [x, c, y] of [[-1.7, C.pink, 2.3], [-1.3, C.butter, 2.24], [-0.95, C.mint, 2.32], [1.2, C.lilac, 2.26], [1.55, C.red, 2.32], [1.85, C.butter, 2.25]]) {
      out.rod([x, 2.6, 0.02], [x, y + 0.1, 0.02], 0.006, { m: 'thin', c: C.navy, s: null });
      lit.ball(out, x, y, 0.02, 0.1, c), out.poly(disc(x, y, 0.1, 12).reverse().map(([a, b]) => [a, b, 0.018]), { m: 'glow', c, s: null });
    }
    // a bench with a red cloth, a crate of lemonade, a flag for shaved ice
    out.box([-1.42, 0.375, 0.42], [1.3, 0.05, 0.38], { m: 'wall', c: C.pale, s: 'wood' });
    for (const x of [-1.95, -0.9])
      out.box([x, 0.175, 0.42], [0.06, 0.35, 0.3], { m: 'wall', c: tone(C.pale, -0.2), s: 'wood', d: 1 });
    bottles(out, 1.75, 0.34, 0.2);
    noren(out, -0.36, 0.8, 2.42, 0.42, 0.1, { n: 3, c: C.red2, sign: 'dagashi2' });
    lantern(out, -2.0, 2.5, 0.45, { c: '#ffe2a6', k: 0.72 });
    lantern(out, 2.0, 2.5, 0.45, { c: '#ffe2a6', k: 0.72 });
    pool(out, 0, 0.012, 0.75, 1.9, 0.85, { a: 0.4 });
    // the board stands on the little roof
    sign(out, 'dagashi', 0, 3.22, 0.3, 2.3, { board: C.wood, t: 0.07, edge: 0.07, s: 'house' });
    for (const x of [-0.9, 0.9]) out.rod([x, 2.85, 0.28], [x, 3.4, -0.35], 0.022, { m: 'wall', c: C.beam, s: null });
    out.rod([2.16, 2.36, 0], [2.16, 2.36, 0.72], 0.014, { m: 'wall', c: C.pale, s: null });
    out.in(2.16, 0, 0.42, PI / 2, (o) => flag(o, 'koori', 0, 2.34, 0, 0.52));
  },
  sweetsUp(out, w, h, it, low) {
    upstairs(out, w, low + 0.72, { x: 1.7, h: 0.75, nx: 9, c: C.wood, glow: '#f7c67c' });
  },
  // ---------- the bicycle repairer: an open workshop, wheels on the wall ----------
  bikes(out, w, h, it) {
    const d = it.recess,
      z = -d + 0.03;
    room(out, w, h, d, '#e6a05e', { low: 1.0 });
    posts(out, w, h, C.beam);
    counter(out, -1.95, 0.2, -d + 0.05, -d + 0.5, 0.86, C.wood);
    // wheels, a frame that waits, tools in a row: each its own shape against a plain wall
    // prettier-ignore
    for (const [x, y, r, c] of [[-1.5, 1.98, 0.32, C.navy], [-0.75, 1.98, 0.32, C.red2], [0.0, 1.98, 0.32, C.navy]]) {
      ring(out, x, y, r, 0.035, z + 0.01, c);
      for (let i = 0; i < 4; i++) { const a = (i * PI) / 4 + 0.2; lit.flat(out, [[x + cos(a) * r - sin(a) * 0.006, y + sin(a) * r + cos(a) * 0.006], [x - cos(a) * r - sin(a) * 0.006, y - sin(a) * r + cos(a) * 0.006], [x - cos(a) * r + sin(a) * 0.006, y - sin(a) * r - cos(a) * 0.006], [x + cos(a) * r + sin(a) * 0.006, y + sin(a) * r - cos(a) * 0.006]], z + 0.008, C.cream); }
    }
    lit.flat(out, rect(0.55, 1.15, 1.85, 2.15), z + 0.006, '#7a4a56');
    for (let i = 0; i < 6; i++) {
      const x = 0.7 + i * 0.2,
        l = [0.5, 0.42, 0.56, 0.36, 0.48, 0.4][i];
      lit.flat(out, rect(x - 0.022, 2.03 - l, x + 0.022, 2.03), z + 0.01, [C.butter, C.cream][i % 2]);
      lit.flat(out, disc(x, 2.03 - l, 0.05, 8), z + 0.012, [C.red, C.cream, C.mint][i % 3]);
    }
    goods(out, -1.85, -0.2, 0.87, -d + 0.3, 'bosb', { seed: 3, k: 0.8 });
    bicycle(out, 1.0, -0.72, { yaw: 0.1, c: C.mint });
    bicycle(out, -1.05, 0.42, { yaw: 0.06, c: C.red, lean: 0.05 });
    // tyres in a pile
    for (let i = 0; i < 3; i++) out.lathe([1.86, 0.045 + i * 0.09, 0.3], [[0.2, -0.045], [0.3, -0.03], [0.3, 0.03], [0.2, 0.045]], { m: 'wall', c: i % 2 ? '#4a4070' : '#3a3260', s: 'wood', seg: 14, as: 'cyl' }); // prettier-ignore
    lamp(out, 0.2, 2.35, -0.5);
    pool(out, 0.1, 0.012, 0.35, 1.7, 0.8, { a: 0.34 });
    sign(out, 'jitensha', 0, 3.12, 0.42, 2.2, { board: C.beam, t: 0.06, edge: 0.06, s: 'house' });
    for (const x of [-0.85, 0.85]) out.rod([x, 2.8, 0.4], [x, 3.25, -0.1], 0.022, { m: 'wall', c: C.beam, s: null });
    sign(out, 'punk', w / 2 - 0.1, 1.55, 0.075, 0.3, { board: C.beam, t: 0.02, edge: 0.02 });
  },
  // ---------- Top Shelf: one great flat signboard, green as the room inside, over a window full of toys ----------
  shop(out, w, h) {
    const G = C.green,
      G2 = '#3a8f86',
      x0 = -w / 2;
    // the board goes up past the roof, with a stepped top: the oldest trick of small shops
    out.prism([[x0 - 0.02, 4.4], [w / 2 + 0.02, 4.4], [w / 2 + 0.02, 5.0], [1.55, 5.0], [1.55, 5.42], [-1.55, 5.42], [-1.55, 5.0], [x0 - 0.02, 5.0]], -0.1, 0.07, { m: 'wall', c: G2, s: 'house' }); // prettier-ignore
    flat(out, rect(x0, 2.96, w / 2, 4.42), 0.072, G2);
    beam(out, [x0 - 0.05, 4.98, -0.12], [-1.55, 5.08, 0.16], C.cream);
    beam(out, [1.55, 4.98, -0.12], [w / 2 + 0.05, 5.08, 0.16], C.cream);
    beam(out, [-1.62, 5.4, -0.12], [1.62, 5.51, 0.18], C.cream);
    beam(out, [x0 - 0.02, 2.9, 0], [w / 2 + 0.02, 3.0, 0.14], C.cream);
    for (const q of [-1, 1])
      beam(out, [q * (w / 2 - 0.08) - 0.08, 0, 0], [q * (w / 2 - 0.08) + 0.08, 4.98, 0.11], tone(G, -0.12));
    sign(out, 'omocha', 0, 3.86, 0.075, 4.3, { board: C.navy, t: 0.07, edge: 0.05 });
    sign(out, 'topshelf', 0, 4.93, 0.075, 1.9, { board: C.butter, t: 0.04, edge: 0.035 });
    // a row of bulbs along the lower edge of the sign
    for (let i = 0; i < 13; i++) out.ball([-2.2 + i * 0.3667, 3.2, 0.2], 0.052, { m: 'glow', c: '#fff0b8', s: null, seg: 8, rings: 5 }); // prettier-ignore
    // a painted wall for those who come from the yard
    out.in(w / 2 + 0.012, 0, -2.2, PI / 2, (o) => sign(o, 'mural', 0, 2.75, 0, 3.4));
    // the window
    const a = -2.46,
      b = 0.02;
    beam(out, [a - 0.08, 0, 0], [b + 0.08, 0.62, 0.1], tone(G, 0.08));
    boards(out, a, 0.12, b, 0.52, 0.112, C.red, { up: 1, w: 0.42 });
    lit.flat(out, rect(a, 1.25, b, 2.5), 0.012, '#ffd58a');
    lit.flat(out, rect(a, 0.66, b, 1.25), 0.012, '#e8a45c');
    shelf(out, a, b, 1.28, 0.04, 0.16, '#a4552f');
    shelf(out, a, b, 1.78, 0.04, 0.16, '#a4552f');
    goods(out, a + 0.06, b, 0.69, 0.11, 'tbtot', { seed: 4, k: 1.5 });
    goods(out, a + 0.05, b, 1.28, 0.1, 'bbtsbo', { seed: 9, k: 1.05 });
    goods(out, a + 0.08, b, 1.78, 0.1, 'tctbct', { seed: 12, k: 1.12 });
    frame(out, a, 0.66, b, 2.5, 0.0, 0.09, C.cream, { d: 0.2 });
    beam(out, [(a + b) / 2 - 0.03, 0.66, 0.16], [(a + b) / 2 + 0.03, 2.5, 0.2], C.cream);
    out.hardBox([(a + b) / 2, 1.3, 0.1], [b - a + 0.18, 2.6, 0.22], { s: 'house' });
    // the door, half open to the light
    const p = 0.3,
      q = 1.4;
    lit.flat(out, rect(p, 0.04, q, 2.42), 0.006, '#ffce80');
    lit.flat(out, [[p, 0.04], [q, 0.04], [q - 0.22, 0.75], [p + 0.22, 0.75]], 0.014, '#c98556'); // prettier-ignore
    goods(out, p + 0.28, q - 0.24, 1.0, 0.02, 'bbb', { seed: 21, k: 0.9 });
    goods(out, p + 0.28, q - 0.24, 1.42, 0.02, 'tt', { seed: 23, k: 1.0 });
    beam(out, [p + 0.24, 0.94, 0.01], [q - 0.24, 0.99, 0.03], '#a4552f', { m: 'glow' });
    beam(out, [p + 0.24, 1.37, 0.01], [q - 0.24, 1.41, 0.03], '#a4552f', { m: 'glow' });
    frame(out, p, 0.0, q, 2.42, 0, 0.1, C.red, { open: 1, d: 0.16 });
    beam(out, [q - 0.3, 0.05, 0.08], [q + 0.02, 2.42, 0.13], C.red);
    lit.flat(out, rect(q - 0.24, 0.9, q - 0.05, 2.2), 0.134, '#ffe3a0');
    noren(out, p - 0.02, q + 0.02, 2.4, 0.52, 0.2, { n: 3, c: C.pink, amp: 0.045 });
    out.box([(p + q) / 2, 1.2, 0.03], [q - p, 2.4, 0.05], { m: 'mark', s: 'door', d: 1, skip: 'XxYyZz' });
    beam(out, [p - 0.15, 0, 0.0], [q + 0.15, 0.06, 0.42], C.stone, { m: 'ground', s: 'stone', d: 1 });
    // the striped awning over all of it
    awning(out, -2.62, 1.62, 2.92, 0.44, 0.95, [C.red, C.cream]);
    pool(out, -0.4, 0.012, 1.15, 2.5, 1.15, { a: 0.46, c: '#ffc06a' });
    // capsule machines: two, one on the other's shoulder height
    capsule(out, 1.86, 0.34, C.red, 0);
    capsule(out, 2.36, 0.34, C.mint, 1);
    sign(out, 'poster1', 2.1, 2.05, 0.02, 0.5, { board: C.cream, t: 0.015, edge: 0.03 });
    for (const s of [-1, 1]) lantern(out, s * 2.78, 2.78, 0.62, { c: C.red, k: 1 });
    planter(out, -2.52, 0.42, 1.0, 'tin');
  },
  // ---------- the fish cake stand: hot iron behind a counter ----------
  cakes(out, w, h, it) {
    const d = it.recess;
    room(out, w, h, d, '#f7b25a');
    posts(out, w, h, C.wood);
    counter(out, -w / 2 + 0.13, w / 2 - 0.13, -0.42, -0.04, 0.92, C.red, C.pale);
    for (let i = 0; i < 5; i++) flat(out, rect(-1.3 + i * 0.56, 0.12, -1.3 + i * 0.56 + 0.4, 0.74), -0.036, i % 2 ? C.cream : C.butter); // prettier-ignore
    // the iron with its row of moulds, and those that are done, standing in a rack
    lit.box(out, [0.62, 0.92, -0.22], [1.1, 0.1, 0.3], '#4a3350');
    for (let i = 0; i < 4; i++) fish(out, 0.26 + i * 0.25, 1.09, -0.06, 0.2, i === 2 ? '#f3c983' : '#d98a3c');
    lit.box(out, [-0.72, 0.92, -0.22], [0.9, 0.05, 0.3], C.cream);
    for (let i = 0; i < 6; i++)
      fish(
        out,
        -1.02 + (i % 4) * 0.2 + (i > 3 ? 0.1 : 0),
        i > 3 ? 1.19 : 1.05,
        -0.08 + (i > 3 ? -0.05 : 0),
        0.24,
        i % 2 ? '#d98a3c' : '#c97630',
      );
    sign(out, 'fishpic', 0, 1.78, -d + 0.03, 1.3, {});
    shelf(out, -1.2, 1.2, 1.42, -d + 0.02, 0.16);
    goods(out, 0.75, 1.3, 1.42, -d + 0.1, 'os', { seed: 2, k: 0.9 });
    goods(out, -1.3, -0.8, 1.42, -d + 0.1, 'sb', { seed: 6, k: 0.9 });
    sign(out, 'taiyaki2', 0, 2.24, 0.1, 2.3, { board: C.beam, t: 0.035, edge: 0.04 });
    lantern(out, -1.42, 2.44, 0.42, { c: C.red, k: 0.75 });
    lantern(out, 1.42, 2.44, 0.42, { c: C.red, k: 0.75 });
    (out.steam ||= []).push([...out.P(0.62, 1.12, -0.2), 0.16, 1.5]);
    pool(out, 0, 0.012, 0.75, 1.5, 0.8, { a: 0.44 });
    // the tall flag at the corner, turned to the lane so that you can read it from far away
    out.rod([-w / 2 - 0.12, 0, 0.18], [-w / 2 - 0.12, 2.5, 0.18], 0.02, { m: 'wall', c: C.pale, s: 'wood', d: 1 });
    out.rod([-w / 2 - 0.12, 2.42, 0.18], [-w / 2 - 0.12, 2.42, 0.66], 0.012, { m: 'wall', c: C.pale, s: null });
    out.in(-w / 2 - 0.12, 0, 0.42, -PI / 2, (o) => flag(o, 'taiyaki', 0, 2.41, 0, 0.42));
  },
  // ---------- a house where people live: a grandmother's plants, a balcony full of washing ----------
  house(out, w, h) {
    const c = C.wood;
    for (const [a, b] of [[-w / 2, -1.97], [-0.43, w / 2]]) boards(out, a, 0.1, b, 1.0, 0.012, '#9a5a50', { w: 0.3 }); // prettier-ignore
    for (const x of [-w / 2 + 0.07, w / 2 - 0.07]) beam(out, [x - 0.07, 0, 0], [x + 0.07, h, 0.05], c);
    doors(out, -1.95, -0.45, 2.05, 0.02, { n: 2, c, low: 0.7, nx: 3, ny: 3, glow: '#f8cf8c' });
    out.box([-1.2, 1.02, 0.02], [1.5, 2.04, 0.05], { m: 'mark', s: 'door', d: 1, skip: 'XxYyZz' });
    shoji(out, 0.35, 1.1, 1.85, 1.95, 0.012, { nx: 4, ny: 2, glow: '#ffd58c', c });
    lattice(out, 0.35, 1.1, 1.85, 1.95, 0.08, c, { pitch: 0.19, bar: 0.055, rails: [0.05, 0.95] });
    frame(out, 0.35, 1.1, 1.85, 1.95, 0, 0.07, c, { d: 0.09 });
    // steps of planters under the window: old tins, a wash bowl
    out.span([0.3, 0, 0.06], [1.95, 0.3, 0.26], { m: 'wall', c: C.pale, s: 'wood' });
    for (const [x, z, k, q, y] of [[0.48, 0.16, 0.7, 'tin', 0.3], [0.86, 0.17, 0.62, 'geranium', 0.3], [1.24, 0.16, 0.72, 'fern', 0.3], [1.66, 0.16, 0.66, 'tin', 0.3], [0.62, 0.42, 0.72, 'fern'], [1.05, 0.44, 0.8, 'geranium'], [1.5, 0.42, 0.7, 'tin'], [-0.18, 0.24, 0.95, 'fern']]) planter(out, x, z, k, q, y); // prettier-ignore
    meter(out, 2.05, 1.6);
    globe(out, -0.2, 2.1, 0.17, 0.1);
    pool(out, -0.9, 0.012, 0.7, 1.2, 0.6, { a: 0.3 });
  },
  houseUp(out, w, h, it, low) {
    const y = low + 0.42,
      c = C.wood2;
    out.in(0, y, 0, 0, (o) =>
      doors(o, -1.5, 1.5, 1.45, 0.01, { n: 4, c: C.wood, low: 0.25, nx: 2, ny: 3, glow: '#f6c983' }),
    );
    // the balcony
    out.span([-w / 2 + 0.1, y - 0.1, 0.02], [w / 2 - 0.1, y, 0.78], { m: 'wall', c, s: 'deck', d: 1 });
    lattice(out, -w / 2 + 0.12, y, w / 2 - 0.12, y + 0.62, 0.72, c, { pitch: 0.2, bar: 0.05, rails: [0.08, 0.97] });
    out.hardBox([0, y + 0.31, 0.74], [w - 0.24, 0.62, 0.06], { s: 'wood', d: 1 });
    for (const q of [-1, 1])
      beam(out, [q * (w / 2 - 0.14) - 0.04, y, 0.7], [q * (w / 2 - 0.14) + 0.04, y + 1.5, 0.78], c);
    out.rod([-w / 2 + 0.14, y + 1.42, 0.74], [w / 2 - 0.14, y + 1.42, 0.74], 0.018, { m: 'wall', c: C.pale, s: null });
    washing(out, -1.85, 1.85, y + 1.4, 0.74, 'sheet,shirt,towel,towel,pants,shirt', 1);
  },
  // ---------- the noodle counter: three stools, a dark blue curtain, a pot that never stops ----------
  noodles(out, w, h, it) {
    const d = it.recess,
      z = -d + 0.03;
    room(out, w, h, d, '#f2a855', { low: 0.9 });
    posts(out, w, h, C.beam);
    counter(out, -w / 2 + 0.13, w / 2 - 0.13, -0.42, 0.1, 0.96, C.wood, C.pale);
    boards(out, -w / 2 + 0.13, 0.05, w / 2 - 0.13, 0.86, 0.114, C.wood, { up: 1, w: 0.42 });
    shelf(out, -2.0, 2.0, 1.36, z, 0.2);
    for (let i = 0; i < 9; i++)
      bowl(out, -1.85 + i * 0.235, 1.36, z + 0.1, 0.095, [C.indigo, C.red2, C.cream][i % 3], 1 + ((i * 2) % 3));
    goods(out, 0.45, 1.95, 1.36, z + 0.1, 'sosb', {
      seed: 5,
      k: 0.95,
      cols: [C.cream, C.red2, C.butter, C.indigo, '#ff9f5a'],
    });
    ['kake', 'kitsune', 'tanuki', 'tsukimi', 'kake', 'kitsune'].forEach((n, i) =>
      sign(out, n, -1.5 + i * 0.6, 1.98, z + 0.02, 0.14, {}),
    );
    // two pots on the fire, behind the counter
    for (const [x, k] of [
      [1.05, 1],
      [1.55, 0.8],
    ]) {
      // prettier-ignore
      out.lathe([x, 0.96, -0.24], [[0.15 * k, 0], [0.18 * k, 0.05], [0.18 * k, 0.26 * k], [0.2 * k, 0.27 * k], [0.16 * k, 0.28 * k, '#ffe6b0'], [0, 0.25 * k]], { m: 'wall', c: '#7b7fa8', s: null, seg: 14 }); // prettier-ignore
      (out.steam ||= []).push([...out.P(x, 1.25, -0.22), 0.2 * k, 1.8]);
    }
    for (const x of [-1.1, -0.3, 0.5]) {
      out.lathe([x + 0.02, 0.96, -0.08], [[0.05, 0], [0.055, 0.02], [0.105, 0.075], [0.11, 0.09], [0.1, 0.09, '#f3c983'], [0, 0.075]], { m: 'wall', c: x === -0.3 ? C.red2 : C.indigo, s: null, seg: 14 }); // prettier-ignore
      out.lathe([x, 0, 0.62], [[0.15, 0], [0.12, 0.04], [0.045, 0.08], [0.045, 0.52], [0.165, 0.54], [0.175, 0.57], [0.17, 0.6], [0, 0.6, C.red]], { m: 'wall', c: C.beam, s: 'wood', seg: 14, as: 'cyl' }); // prettier-ignore
    }
    noren(out, -w / 2 + 0.2, w / 2 - 0.2, 2.3, 0.58, 0.16, { n: 5, c: '#343a86', sign: 'udon' });
    lantern(out, -w / 2 - 0.05, 2.56, 0.42, { c: C.red, k: 0.92 });
    lantern(out, w / 2 - 0.05, 2.56, 0.42, { c: C.red, k: 0.92 });
    lamp(out, -0.3, 2.3, -0.5);
    pool(out, 0, 0.012, 0.7, 2.1, 0.8, { a: 0.46 });
  },
  // ---------- under the roof deck: a store room, asleep ----------
  deck(out, w, h) {
    boards(out, -w / 2, 0.06, w / 2, 1.1, 0.012, '#a1614c', { up: 1, w: 0.42 });
    beam(out, [-w / 2, h - 0.2, 0], [w / 2, h - 0.02, 0.09], C.wood);
    for (const x of [-w / 2 + 0.08, -0.4, w / 2 - 0.08]) beam(out, [x - 0.08, 0, 0], [x + 0.08, h, 0.06], C.wood);
    for (const x of [-1.6, 1.25]) {
      shoji(out, x - 0.65, 1.3, x + 0.65, 2.1, 0.012, { nx: 4, ny: 2, glow: '#e9b87e', c: C.wood });
      frame(out, x - 0.65, 1.3, x + 0.65, 2.1, 0, 0.07, C.wood);
    }
    // a tap, a tin bucket, a hose rolled up
    out.span([2.2, 0, 0.0], [2.55, 0.55, 0.22], { m: 'wall', c: C.stone, s: 'stone' });
    out.rod([2.37, 0.62, 0.05], [2.37, 0.62, 0.2], 0.022, { m: 'wall', c: '#7b7fa8', s: null });
    for (const [x, k, q] of [[-2.5, 1.05, 'fern'], [-2.08, 0.85, 'geranium'], [0.0, 1.0, 'tin'], [0.42, 0.8, 'fern']]) planter(out, x, 0.28, k, q); // prettier-ignore
    sign(out, 'poster2', -0.02, 1.62, 0.066, 0.44, { board: C.cream, t: 0.012, edge: 0.025 });
  },
  // ---------- the old storehouse: a big white wall is allowed to be a big white wall ----------
  kura(out, w, h) {
    const y = 1.25;
    flat(out, rect(-w / 2, 0, w / 2, y), 0.006, '#565a8a', { m: 'wall' });
    // tiles set on their points, white joints between
    const n = 9,
      p = w / n;
    for (let i = 0; i < n; i++)
      for (const q of [0, 1]) {
        const x = -w / 2 + (i + 0.5) * p,
          t = 0.03,
          a = [x - p / 2, q ? y : 0],
          b = [x + p / 2, q ? 0 : y],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          u = [((a[1] - b[1]) / l) * t, ((b[0] - a[0]) / l) * t];
        flat(out, [[a[0] - u[0], a[1] - u[1]], [b[0] - u[0], b[1] - u[1]], [b[0] + u[0], b[1] + u[1]], [a[0] + u[0], a[1] + u[1]]], 0.012, C.white); // prettier-ignore
      }
    beam(out, [-w / 2, y, 0], [w / 2, y + 0.09, 0.07], C.white);
    // the door: three steps of plaster, thick as a fist
    for (const [k, z, c] of [[0.36, 0.05, C.white], [0.2, 0.11, '#ecd9c0'], [0.06, 0.15, C.white]]) frame(out, -0.75 - k, 0, 0.75 + k, 2.2 + k, 0, 0.13, c, { open: 1, d: z }); // prettier-ignore
    boards(out, -0.75, 0, 0.75, 2.2, 0.02, C.beam, { up: 1, w: 0.375 });
    for (const x of [-0.12, 0.12]) out.lathe([x, 1.1, 0.05], [[0.05, -0.05], [0.05, 0.05]], { m: 'wall', c: '#8a8fb5', s: null, seg: 8 }); // prettier-ignore
    out.hardBox([0, 1.1, 0.06], [1.9, 2.3, 0.14], { s: 'house', d: 1 });
    // one small window high up, shutters open like a book
    lit.flat(out, rect(-0.42, 3.5, 0.42, 4.3), 0.01, '#ffcf85');
    lattice(out, -0.42, 3.5, 0.42, 4.3, 0.03, C.navy, { pitch: 0.17, bar: 0.045 });
    frame(out, -0.42, 3.5, 0.42, 4.3, 0, 0.1, C.white, { d: 0.12 });
    for (const q of [-1, 1])
      out.box([q * 0.86, 3.9, 0.16], [0.56, 0.98, 0.13], { m: 'wall', c: '#f7e6cc', s: null, yaw: q * 0.35 });
    out.span([-0.62, 3.22, 0.0], [0.62, 3.34, 0.36], { m: 'wall', c: '#565a8a', s: 'roof', d: 1 });
  },
  // ---------- the neighbourhood hall: broad and friendly, a banner over the door for the contest ----------
  hall(out, w, h) {
    const c = '#8a4a3c';
    boards(out, -w / 2, 0.1, -1.7, 1.0, 0.012, '#a35f45', { up: 1, w: 0.46 });
    boards(out, 1.7, 0.1, w / 2, 1.0, 0.012, '#a35f45', { up: 1, w: 0.46 });
    flat(out, rect(-w / 2, 1.0, w / 2, h), 0.006, C.plaster, { m: 'wall' });
    for (const x of [-w / 2 + 0.09, -1.75, 1.75, w / 2 - 0.09]) beam(out, [x - 0.09, 0, 0], [x + 0.09, h, 0.08], c);
    beam(out, [-w / 2, h - 0.22, 0], [w / 2, h, 0.11], c);
    beam(out, [-w / 2, 2.56, 0], [w / 2, 2.72, 0.09], c);
    // doors wide open
    lit.flat(out, rect(-1.64, 0.15, 1.64, 2.5), 0.01, '#ffcb7a');
    lit.flat(out, [[-1.64, 0.15], [1.64, 0.15], [1.2, 0.8], [-1.2, 0.8]], 0.018, '#d68f55'); // prettier-ignore
    lit.flat(out, rect(-1.2, 0.8, 1.2, 2.5), 0.018, '#ffdc98');
    for (const x of [-0.72, 0, 0.72]) topPic(out, x, 1.35, 0.026, 0.24, [C.red, C.butter, C.pink][Math.round(x / 0.72) + 1], C.cream); // prettier-ignore
    lit.flat(out, rect(-1.2, 1.26, 1.2, 1.33), 0.026, '#a4552f');
    for (const q of [-1, 1]) {
      const a = q > 0 ? 0.98 : -1.64;
      shoji(out, a + 0.06, 0.8, a + 0.6, 2.4, 0.045, { nx: 2, ny: 4, c, glow: '#ffe2a0' });
      beam(out, [a, 0.15, 0.03], [a + 0.06, 2.5, 0.09], c), beam(out, [a + 0.6, 0.15, 0.03], [a + 0.66, 2.5, 0.09], c);
      beam(out, [a + 0.03, 0.15, 0.03], [a + 0.63, 0.8, 0.07], tone(c, 0.12), { skip: 'Xx' }),
        beam(out, [a, 2.4, 0.03], [a + 0.66, 2.5, 0.09], c);
      // the windows at the sides
      shoji(out, q > 0 ? 1.98 : -2.92, 1.25, q > 0 ? 2.92 : -1.98, 2.3, 0.012, { nx: 3, ny: 3, c, glow: '#ffd68c' });
      frame(out, q > 0 ? 1.98 : -2.92, 1.25, q > 0 ? 2.92 : -1.98, 2.3, 0, 0.07, c);
      lantern(out, q * 1.75, 2.62, 0.4, { c: C.red, k: 1.45 });
      lantern(out, q * 2.62, 2.62, 0.4, { c: '#ffe7b8', k: 1.1 });
    }
    noren(out, -1.62, 1.62, 2.5, 0.42, 0.12, { n: 6, c: C.red2, amp: 0.04 });
    out.box([0, 1.2, 0.0], [3.3, 2.4, 0.05], { m: 'mark', s: 'door', d: 1, skip: 'XxYyZz' });
    // two broad steps
    out.span([-2.0, 0, 0.0], [2.0, 0.15, 0.55], {
      m: 'wall',
      c: C.pale,
      s: 'deck',
      cap: tone(C.pale, 0.1),
      skip: 'yz',
    });
    sign(out, 'taikai', 0, 3.2, 0.12, 3.5, { board: C.navy, t: 0.05, edge: 0.05 });
    sign(out, 'kominkan', -w / 2 + 0.42, 1.78, 0.09, 0.3, { board: C.beam, t: 0.03, edge: 0.025 });
    // the gable: plaster between dark timbers, and the clock
    out.in(0, 0, 0.012, 0, (o) => {
      const r = 1.9 - 0.05;
      beam(o, [-0.09, h, 0], [0.09, h + r - 0.1, 0.05], c);
      beam(o, [-w / 2 + 1.1, h + 0.62, 0], [w / 2 - 1.1, h + 0.76, 0.05], c);
      sign(o, 'clock', 0, h + 0.72, 0.09, 0.84);
    });
    pool(out, 0, 0.158, 0.4, 1.9, 0.14, { a: 0.5 });
    pool(out, 0, 0.012, 1.7, 2.9, 1.25, { a: 0.42 });
  },
  // ---------- a narrow old house, lattice from end to end ----------
  lattice(out, w, h) {
    const c = '#96584c';
    shoji(out, -w / 2 + 0.15, 0.55, 0.4, 2.3, 0.008, { nx: 1, ny: 1, glow: '#eab06c', c });
    boards(out, -w / 2, 0.05, 0.42, 0.55, 0.02, c, { up: 1, w: 0.5 });
    lattice(out, -w / 2 + 0.15, 0.55, 0.4, 2.3, 0.05, c, { pitch: 0.17, bar: 0.075, rails: [0.04, 0.62, 0.97] });
    doors(out, 0.62, 1.95, 2.1, 0.02, { n: 2, c, low: 0.9, nx: 2, ny: 3, glow: '#f4c27c' });
    out.box([1.28, 1.05, 0.02], [1.3, 2.1, 0.05], { m: 'mark', s: 'door', d: 1, skip: 'XxYyZz' });
    for (const x of [-w / 2 + 0.07, 0.5, w / 2 - 0.07]) beam(out, [x - 0.07, 0, 0], [x + 0.07, h, 0.08], c);
    beam(out, [-w / 2, 2.32, 0], [w / 2, 2.5, 0.09], c);
    noren(out, 0.62, 1.95, 2.24, 0.5, 0.14, { n: 3, c: '#6a72b8' });
    planter(out, 0.35, 0.36, 1.0, 'bamboo');
    planter(out, -2.05, 0.3, 0.85, 'fern');
    planter(out, -1.65, 0.28, 0.7, 'geranium');
    pool(out, 1.28, 0.012, 0.6, 0.95, 0.55, { a: 0.3 });
  },
  latticeUp(out, w, h, it, low) {
    // a plaster wall with narrow slits, as such houses have
    const y = low + 0.68;
    flat(out, rect(-1.7, y, 1.7, y + 0.6), 0.01, '#e0a870', { m: 'glow' });
    for (let i = 0; i < 12; i++) beam(out, [-1.7 + i * 0.29, y, 0], [-1.7 + i * 0.29 + 0.19, y + 0.6, 0.06], C.plaster);
    frame(out, -1.7, y, 1.7, y + 0.6, 0, 0.07, C.plaster, { d: 0.07 });
  },
  // ---------- somebody's shed ----------
  store(out, w, h) {
    boards(out, -w / 2, 0.05, w / 2, h, 0.012, '#8f5247', { up: 1, w: 0.38 });
    sign(out, 'poster3', -0.95, 1.55, 0.03, 0.46, { board: C.cream, t: 0.012, edge: 0.025 });
    sign(out, 'poster1', -0.35, 1.5, 0.03, 0.46, { board: C.cream, t: 0.012, edge: 0.025, roll: -0.03 });
    out.box([0.85, 0.32, 0.36], [0.8, 0.64, 0.55], { m: 'wall', c: C.wood2, s: 'wood', cap: C.pale });
    boards(out, 0.45, 0.02, 1.25, 0.64, 0.637, C.wood2, { w: 0.21 });
    planter(out, 0.7, 0.36, 0.62, 'fern', 0.64);
    planter(out, 1.05, 0.38, 0.58, 'geranium', 0.64);
  },
  // ---------- closed today ----------
  shutter(out, w, h) {
    boards(out, -1.7, 0.05, 0.85, 2.35, 0.015, '#7fb5ac', { w: 0.23 });
    frame(out, -1.7, 0.05, 0.85, 2.35, 0, 0.1, C.wood, { d: 0.1 });
    doors(out, 1.05, 1.75, 2.05, 0.02, { n: 1, c: C.wood, low: 0.8, nx: 2, ny: 3, glow: '#d9a26e' });
    sign(out, 'kyugyo', -0.38, 1.42, 0.045, 0.26, { board: C.cream, t: 0.01, edge: 0.01, roll: 0.03 });
    planter(out, 1.4, 0.4, 0.8, 'geranium');
    bicycle(out, -0.75, 0.42, { yaw: PI + 0.05, c: C.butter, lean: 0.05 });
  },
  shutterUp(out, w, h, it, low) {
    upstairs(out, w, low + 0.7, { x: 1.3, h: 0.72, nx: 7, c: C.wood, glow: '#e8b47c', rail: 0 });
    blind(out, -1.3, -0.2, low + 1.42, 0.5, 0.09);
  },
  // ---------- the bath house: a big roof, one curtain, one letter ----------
  sento(out, w, h) {
    const c = '#8a4a3c';
    boards(out, -w / 2, 0.1, -2.05, 0.9, 0.012, '#a35f45', { up: 1, w: 0.5 });
    boards(out, 2.05, 0.1, w / 2, 0.9, 0.012, '#a35f45', { up: 1, w: 0.5 });
    for (const x of [-w / 2 + 0.1, -2.1, 2.1, w / 2 - 0.1]) beam(out, [x - 0.1, 0, 0], [x + 0.1, h, 0.1], c);
    beam(out, [-w / 2, h - 0.25, 0], [w / 2, h, 0.13], c);
    beam(out, [-w / 2, 2.62, 0], [w / 2, 2.8, 0.1], c);
    lit.flat(out, rect(-1.98, 0.1, 1.98, 2.62), 0.01, '#ffce82');
    lit.flat(out, [[-1.98, 0.1], [1.98, 0.1], [1.5, 0.75], [-1.5, 0.75]], 0.018, '#d6935c'); // prettier-ignore
    // the wall of little lockers for shoes
    for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) lit.box(out, [-1.36 + i * 0.34, 0.78 + j * 0.3, 0.02], [0.3, 0.26, 0.03], (i + j) % 4 ? '#c47c4c' : '#dba264', { flat: 1 }); // prettier-ignore
    for (const q of [-1, 1]) {
      shoji(out, q > 0 ? 2.4 : -3.85, 1.2, q > 0 ? 3.85 : -2.4, 2.4, 0.012, { nx: 4, ny: 3, c, glow: '#ffd68c' });
      frame(out, q > 0 ? 2.4 : -3.85, 1.2, q > 0 ? 3.85 : -2.4, 2.4, 0, 0.08, c);
      lantern(out, q * 2.1, 2.72, 0.5, { c: '#ffe7b8', k: 1.35 });
    }
    noren(out, -1.75, 1.75, 2.58, 1.0, 0.2, { n: 4, c: '#343a86', sign: 'yu', amp: 0.07 });
    out.box([0, 1.2, 0.0], [3.9, 2.4, 0.05], { m: 'mark', s: 'door', d: 1, skip: 'XxYyZz' });
    out.span([-2.23, 0, 0.0], [2.23, 0.12, 0.6], { m: 'ground', c: C.stone, s: 'stone', skip: 'yz' });
    out.box([-2.95, 0.4, 0.4], [1.5, 0.055, 0.38], { m: 'wall', c: C.pale, s: 'wood' });
    for (const x of [-3.5, -2.4])
      out.box([x, 0.19, 0.4], [0.07, 0.38, 0.3], { m: 'wall', c: tone(C.pale, -0.2), s: 'wood', d: 1 });
    // the gable: timbers, and a tail of carved wood where the roof meets
    beam(out, [-w / 2 + 1.5, h + 0.62, 0.01], [w / 2 - 1.5, h + 0.78, 0.07], c);
    for (const x of [-1.1, 0, 1.1]) beam(out, [x - 0.08, h, 0.01], [x + 0.08, h + 0.64, 0.06], c);
    beam(out, [-0.08, h + 0.7, 0.01], [0.08, h + 1.65, 0.06], c);
    sign(out, 'yu2', 0, h + 0.34, 0.1, 0.62, { board: C.butter, t: 0.04, edge: 0.03 });
    planter(out, 3.6, 0.42, 1.2, 'bamboo');
    planter(out, 3.1, 0.36, 0.85, 'fern');
    pool(out, 0, 0.012, 1.55, 2.6, 1.1, { a: 0.42 });
  },
};
// ---------- small parts that only fronts use ----------
const ring = (out, x, y, r, t, z, c, n = 20) => {
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / n) * 2 * PI),
      q = (e, l) => [x + cos(e) * l, y + sin(e) * l];
    lit.flat(out, [q(a, r - t), q(a, r + t), q(b, r + t), q(b, r - t)], z, c);
  }
};
/** a printed flag that hangs from its upper edge, y: that edge. Seen from both sides */
export const flag = (out, name, x, y, z, w) => {
  const S = SIZE(name);
  // twice, back to back and moving as one, so that the letters are never the wrong way round
  for (const q of [1, -1])
    (out.soft ||= []).push({ P: [[-q, 0], [q, 0], [q, S * 2], [-q, S * 2]].map(([a, b]) => out.P(x + (a * w) / 2, y - (b * w) / 2, z + q * 0.004)), sign: name, uv: [0, 1], amp: q * 0.06, ph: x + y + (q < 0 ? 0.9 : 0), lag: q * 0.9, lift: q, n: [3, 6] }); // prettier-ignore
};
function awning(out, x0, x1, y, drop, reach, cols) {
  const n = Math.round((x1 - x0) / 0.36),
    p = (x1 - x0) / n,
    v = 0.17;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * p,
      b = a + p,
      c = cols[i % 2];
    out.poly([[a, y - drop, reach], [b, y - drop, reach], [b, y, 0.12], [a, y, 0.12]], { m: 'wall', c, s: 'cloth', d: 1, two: 1, back: tone(c, -0.18) }); // prettier-ignore
    out.poly([...arc((a + b) / 2, y - drop - v * 0.55, p / 2, PI, 2 * PI, 6, v * 0.45), [b, y - drop], [a, y - drop]].map(([q, r]) => [q, r, reach]), { m: 'wall', c: tone(c, -0.05), s: null, two: 1 }); // prettier-ignore
  }
  for (const x of [x0 + 0.05, x1 - 0.05])
    out.rod([x, y - drop, reach - 0.02], [x, y - drop + 0.02, 0.1], 0.014, { m: 'thin', c: C.beam, s: null });
}
function capsule(out, x, z, c, n) {
  const w = 0.46,
    h = 1.32;
  out.span([x - w / 2, 0, z - 0.2], [x + w / 2, 0.55, z + 0.2], { m: 'wall', c, s: 'metal' });
  out.span([x - w / 2, 0.55, z - 0.2], [x + w / 2, h, z + 0.18], { m: 'wall', c: '#f7dca4', s: 'metal' });
  out.span([x - w / 2 - 0.02, h, z - 0.22], [x + w / 2 + 0.02, h + 0.1, z + 0.22], { m: 'wall', c, s: 'metal', d: 1 });
  flat(out, rect(x - 0.17, 0.62, x + 0.17, 1.24), z + 0.183, '#ffeec4', { m: 'glow' });
  const K = [C.pink, C.butter, '#4d5ae0', C.mint, C.red, C.lilac];
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 3; i++) {
      const a = x - 0.105 + i * 0.105 + (j % 2) * 0.012,
        b = 0.68 + j * 0.103;
      flat(out, disc(a, b, 0.048, 10), z + 0.186, C.cream, { m: 'glow' });
      flat(out, arc(a, b, 0.048, 0, PI, 5), z + 0.189, K[(i * 2 + j + n) % 6], { m: 'glow' });
    }
  flat(out, disc(x - 0.06, 0.36, 0.085, 12), z + 0.203, C.cream);
  out.box([x - 0.06, 0.36, z + 0.22], [0.13, 0.035, 0.04], { m: 'wall', c: C.navy, s: null });
  flat(out, rect(x + 0.06, 0.12, x + 0.19, 0.27), z + 0.203, C.navy);
}
const fish = (out, x, y, z, s, c) => {
  lit.flat(out, disc(x - s * 0.08, y, s * 0.4, 12, s * 0.27), z, c);
  lit.flat(out, [[x + s * 0.22, y], [x + s * 0.5, y - s * 0.22], [x + s * 0.44, y], [x + s * 0.5, y + s * 0.22]], z, c); // prettier-ignore
  lit.flat(out, disc(x - s * 0.08, y + s * 0.07, s * 0.27, 10, s * 0.13), z + 0.006, tone(c, 0.25));
  lit.flat(out, disc(x - s * 0.32, y + s * 0.05, s * 0.035, 6), z + 0.012, C.navy);
};
const bowl = (out, x, y, z, r, c, n) => {
  for (let i = 0; i < n; i++) {
    const b = y + i * r * 0.5;
    lit.flat(out, [[x - r * 0.45, b], [x + r * 0.45, b], [x + r * 0.9, b + r * 0.42], [x + r, b + r * 0.8], [x - r, b + r * 0.8], [x - r * 0.9, b + r * 0.42]], z + i * 0.01, c); // prettier-ignore
    lit.flat(out, rect(x - r * 0.95, b + r * 0.62, x + r * 0.95, b + r * 0.8), z + 0.005 + i * 0.01, tone(c, 0.5));
  }
};
const lamp = (out, x, y, z) => {
  out.rod([x, y + 0.5, z], [x, y + 0.1, z], 0.01, { m: 'thin', c: C.navy, s: null });
  out.lathe([x, y, z], [[0.17, 0], [0.05, 0.1], [0.03, 0.14]], { m: 'wall', c: '#3f7f6c', s: null, seg: 12 }); // prettier-ignore
  out.ball([x, y - 0.01, z], 0.065, { m: 'glow', c: '#fff3c4', s: null, seg: 10, rings: 6 });
};
const meter = (out, x, y) => {
  out.box([x, y, 0.08], [0.24, 0.34, 0.12], { m: 'wall', c: '#d6c8c0', s: null });
  flat(out, disc(x, y + 0.04, 0.075, 12), 0.142, C.navy);
  out.rod([x, y + 0.17, 0.05], [x, y + 1.0, 0.05], 0.016, { m: 'wall', c: '#a99aa8', s: null });
};
/** washing on a pole: every piece one or three sheets that move. load: sheet, shirt, towel, pants */
export function washing(out, x0, x1, y, z, load, seed = 0) {
  const L = load.split(','),
    W = { sheet: 0.95, shirt: 0.86, towel: 0.42, pants: 0.5 },
    all = L.reduce((a, k) => a + W[k], 0),
    g = max(0.03, (x1 - x0 - all) / (L.length + 1)),
    K = [C.cream, C.red, '#8fd0ee', C.butter, C.pink, '#5b66d8', C.mint];
  let x = x0 + g;
  L.forEach((k, i) => {
    const w = W[k],
      c = k === 'sheet' ? C.cream : K[(i * 2 + seed) % K.length],
      m = x + w / 2,
      q = (a, b, u, v, o) => cloth(out, [[m + a, y + b, z], [m + u, y + b, z], [m + u, y + v, z], [m + a, y + v, z]], c, { amp: 0.06, ph: x * 1.9, ...o }); // prettier-ignore
    if (k === 'sheet') q(-w / 2, 0, w / 2, -0.95, { n: [4, 4] });
    else if (k === 'towel') q(-w / 2, 0, w / 2, -0.66);
    else if (k === 'shirt') {
      q(-0.22, 0, 0.22, -0.68);
      for (const s of [-1, 1]) {
        const T = [[m + s * 0.2, y, z], [m + s * 0.42, y - 0.13, z], [m + s * 0.35, y - 0.3, z], [m + s * 0.2, y - 0.22, z]]; // prettier-ignore
        cloth(out, s > 0 ? T : [T[1], T[0], T[3], T[2]], tone(c, -0.08), { amp: 0.05, ph: x * 1.9 });
      }
    } else q(-0.21, 0, 0.21, -0.32), q(-0.21, -0.3, -0.02, -0.86), q(0.02, -0.3, 0.21, -0.86);
    x += w + g;
  });
}
