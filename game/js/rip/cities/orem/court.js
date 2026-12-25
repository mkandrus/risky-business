// The shops one looks into in the court and the west hall. Each with its own light, things behind the glass, something that hangs, something before the door.
// 0, 0, 0 is the middle of the front on the floor, +z the hall.
import { HUE, tone, dice, beam, flat, rect, disc, lit, inside, pool, holdOn } from '../kit/draw.js';
import { wallWith } from '../kit/build.js';
import { C } from './look.js';
import { H } from './plan.js';
import { sign } from './signs.js';
import { front, doll } from './shops.js';
import { face } from './hall.js';
import { row, rack, ware, bar } from './wares.js';
import * as D from './doorstep.js';
const { PI, cos, sin, abs } = Math,
  TOP = H.low - 0.12,
  L = (out, pts, z, c) => lit.flat(out, pts, z, c),
  AMBER = '#f8bb6c',
  /** steps in a window, for the best things: [x0, x1, height, z], names */
  step = (out, [x0, x1, y, z], names, c, o) => (lit.box(out, [(x0 + x1) / 2, 0.42, z], [x1 - x0, y - 0.42, 0.26], c), row(out, x0 + 0.02, x1 - 0.02, y, z + 0.06, names, o)), // prettier-ignore
  /** a lamp on a wire in the window */
  drop = (out, x, y, z, c, k = 1) => (L(out, rect(x - 0.006, y + 0.14 * k, x + 0.006, 2.62), z, HUE.plum), L(out, [[x - 0.15 * k, y], [x + 0.15 * k, y], [x + 0.05 * k, y + 0.16 * k], [x - 0.05 * k, y + 0.16 * k]], z + 0.004, c), L(out, disc(x, y - 0.005, 0.07 * k, 9, 0.05 * k), z + 0.008, '#fffbe0')); // prettier-ignore
export const COURT = {
  books(out, [w]) {
    front(out, w, { c: '#24407f', c2: '#8a5338', sign: ['books', 3.0], win: [[-2.35, -0.75], [0.75, 2.35]], door: [-0.55, 0.55], light: AMBER, floor: '#8a4a38', d: 1.0 }); // prettier-ignore
    for (const [a, b, s] of [[-2.5, -0.62, 1], [0.62, 2.5, 4]]) rack(out, a, b, -1.08, [[0.92, 'books pile books clock'], [1.38, 'books globe books cover'], [1.86, 'pile books plant books']], { seed: s, d: 0.26 }); // prettier-ignore
    step(out, [-2.3, -1.6, 0.56, -0.55], 'cover cover cover', '#6a3830', { seed: 2 }), step(out, [-1.55, -0.8, 0.7, -0.62], 'cat pile', '#6a3830', { seed: 0, k: 1.05 }); // prettier-ignore
    step(out, [0.82, 1.5, 0.72, -0.62], 'lamp cover', '#6a3830', { seed: 0, k: 1.1 }), step(out, [1.56, 2.3, 0.56, -0.55], 'cover pile cover', '#6a3830', { seed: 7 }); // prettier-ignore
    for (const [x, y, c] of [[-2.05, 2.18, '#e8443f'], [-1.2, 2.26, '#ffc24a'], [1.25, 2.26, '#2f9d8f'], [2.0, 2.16, '#e8443f']]) drop(out, x, y, -0.4, c); // prettier-ignore
    rack(
      out,
      -0.62,
      0.62,
      -1.08,
      [
        [0.92, 'cover pile'],
        [1.38, 'books cover'],
        [1.86, 'books globe'],
      ],
      { seed: 2, sides: 0 },
    ),
      D.blade(out, 2.59, 'pile', '#24407f', { k: 1.2 }),
      D.necks(out, -1.6, 1.6, 4);
    out.in(1.62, 0, 0.42, -0.06, (q) => D.trolley(q, 2));
    D.bag(out, 0.72, 0.36, 0.4, '#2f8f73', 0.9);
  },
  tops(out, [w]) {
    front(out, w, { c: '#3440b8', c2: '#d8303f', sign: ['tops', 3.5], win: [[-2.35, -1.05, 0.5], [1.05, 2.35, 0.5]], light: '#ffc873', door: [-0.8, 0.8], d: 1.8 }); // prettier-ignore
    for (const [a, b, s] of [[-2.48, -0.95, 1], [0.95, 2.48, 5]]) rack(out, a, b, -1.7, [[0.95, 'top boxed top train'], [1.4, 'boxed robot top boxed'], [1.86, 'top rocket boxed bear']], { seed: s, wood: '#a83a3a' }); // prettier-ignore
    rack(out, -0.84, 0.84, -1.75, [[1.3, 'boxed top robot top'], [1.75, 'top boxed blocks top']], { seed: 9, wood: '#a83a3a', sides: 0 }); // prettier-ignore
    ware(out, 'top', -1.7, 0.52, -0.6, { k: 2.5, c: '#e8443f', c2: '#ffc24a' }), ware(out, 'top', 1.7, 0.52, -0.6, { k: 2.5, c: '#2f9d8f', c2: '#fff1d6' }); // prettier-ignore
    for (const [x, n, y] of [[-2.15, 'rocket', 2.06], [-1.25, 'top', 2.12], [1.25, 'rocket', 2.1], [2.15, 'top', 2.06]]) L(out, rect(x - 0.005, y + 0.2, x + 0.005, 2.62), -0.42, HUE.plum), ware(out, n, x, y, -0.4, { k: 0.85, seed: x * 3 + 9 }); // prettier-ignore
    out.span([-0.78, 0, -0.62], [0.78, 0.87, -0.18], { m: 'wall', c: '#d8303f', s: 'wood', skip: 'y' });
    out.span([-0.82, 0.87, -0.64], [0.82, 0.92, -0.12], { m: 'wall', c: C.butter, s: 'wood', d: 1 });
    for (let i = 0; i < 5; i++) flat(out, rect(-0.7 + i * 0.29, 0.12, -0.46 + i * 0.29, 0.78), -0.175, i % 2 ? '#fff1d6' : '#ffc24a'); // prettier-ignore
    for (const [x, c, e] of [[-0.45, HUE.pink, C.cream], [0.05, C.butter, HUE.red], [0.5, C.mint, HUE.cobalt]]) out.lathe([x, 0.92, -0.38], [[0.02, 0], [0.05, 0.03], [0.12, 0.07], [0.12, 0.1, e], [0.04, 0.13, e], [0.02, 0.18], [0, 0.18]], { m: 'wall', c, s: null, seg: 14 }); // prettier-ignore
    D.blade(out, 2.59, 'top', '#3440b8', { k: 1.25, c1: '#e8443f', c2: '#ffc24a', dy: -0.15 }),
      D.necks(out, -2.0, 2.0, 5);
    D.flags(out, -2.6, 2.6, 3.24, 0.4, ['#e8443f', '#ffc24a', '#fff1d6', '#2f9d8f'], 0.1);
    D.crate(out, 1.72, 0.42, 0.62, 0.42, 0.46, { c: '#a8623f', fill: ['#e8443f', '#ffc24a', '#2f9d8f', '#e8447a', '#8fd0ee'], r: 0.085, yaw: 0.1 }); // prettier-ignore
  },
  shoes(out, [w]) {
    front(out, w, { c: '#1f5f78', c2: '#8a5338', sign: ['shoes', 2.4], win: [[-2.35, -0.75], [0.75, 2.35]], door: [-0.55, 0.55], light: '#f6c481', floor: '#7a4a48', d: 1.12 }); // prettier-ignore
    for (const [a, b, s] of [[-2.5, -0.62, 1], [0.62, 2.5, 3]]) rack(out, a, b, -1.2, [[0.78, 'high runner shoebox boot'], [1.16, 'runner ballet high rain'], [1.52, 'skate runner boot'], [1.94, 'shoebox high shoebox runner']], { seed: s, k: 0.95 }); // prettier-ignore
    step(out, [-2.3, -1.5, 0.62, -0.55], 'boot rain', '#5a3a4a', { seed: 1, k: 1.1 }), step(out, [-1.45, -0.8, 0.5, -0.55], 'slipper', '#5a3a4a', { seed: 2, k: 1.25 }); // prettier-ignore
    step(out, [0.8, 1.55, 0.5, -0.55], 'runner high', '#5a3a4a', { seed: 5, k: 1.05 }), step(out, [1.6, 2.3, 0.64, -0.55], 'skate', '#5a3a4a', { seed: 0, k: 1.35 }); // prettier-ignore
    // skates on their laces
    for (const [x, y, c] of [[-1.95, 2.05, '#e8443f'], [-1.15, 2.14, '#3f8fe0'], [1.2, 2.1, '#ffc24a'], [1.95, 2.02, '#e8447a']]) L(out, bar([x - 0.06, y + 0.26], [x, 2.62], 0.01), -0.42, '#fff6e4'), ware(out, 'skate', x, y, -0.4, { k: 0.8, c }); // prettier-ignore
    rack(
      out,
      -0.62,
      0.62,
      -1.2,
      [
        [0.78, 'shoebox high'],
        [1.16, 'shoebox shoebox'],
        [1.52, 'runner boot'],
        [1.94, 'shoebox rain'],
      ],
      { seed: 6, sides: 0, k: 0.95 },
    ),
      D.blade(out, 2.59, 'boot', '#1f5f78', { k: 1.1, c1: '#ffc24a' }),
      D.necks(out, -1.6, 1.6, 4);
    // a bench to try them on, boxes all round it: somebody cannot make up their mind
    out.in(1.62, 0, 0.62, 0, (q) => {
      q.span([-0.62, 0.3, -0.19], [0.62, 0.42, 0.19], { m: 'wall', c: '#d8703f', cap: '#f0a060', s: 'wood' });
      for (const x of [-0.5, 0.5]) q.span([x - 0.05, 0, -0.14], [x + 0.05, 0.3, 0.14], { m: 'wall', c: '#5a3a3a', s: null, skip: 'y' }); // prettier-ignore
      for (const [x, y, z, c, a] of [[-0.35, 0.42, 0.02, '#e8443f', 0.2], [-0.33, 0.55, 0.0, '#ffc24a', -0.1], [0.42, 0, 0.42, '#2f9d8f', 0.3]]) q.box([x, y + 0.06, z], [0.32, 0.12, 0.2], { m: 'wall', c, s: null, yaw: a }), q.box([x, y + 0.115, z], [0.335, 0.03, 0.215], { m: 'wall', c: tone(c, 0.3), s: null, yaw: a }); // prettier-ignore
      for (const [x, z, a, c] of [[0.18, 0.02, 0.3, '#e8447a'], [-0.2, 0.44, 1.2, '#e8447a']]) q.in(x, x > 0 ? 0.42 : 0, z, a, (g) => { g.span([-0.045, 0, -0.13], [0.045, 0.035, 0.14], { m: 'wall', c: '#fff6e4', s: null }), g.span([-0.042, 0.035, -0.13], [0.042, 0.14, -0.02], { m: 'wall', c, s: null }), g.span([-0.042, 0.035, -0.02], [0.042, 0.085, 0.13], { m: 'wall', c: tone(c, 0.15), s: null }); }); // prettier-ignore
    });
    D.bag(out, -1.05, 0.36, -0.2, '#ffc24a', 1), D.bag(out, -1.42, 0.42, 0.3, '#1f5f78', 0.8);
  },
  candles(out, [w]) {
    front(out, w, { c: '#3f2f68', c2: '#8a5338', sign: ['candles', 2.6], win: [[-2.35, 0.95, 0.5]], door: [1.35, 2.35], light: '#f0a058', floor: '#6a3444', d: 0.95 }); // prettier-ignore
    rack(out, -2.5, 1.1, -1.03, [[0.92, 'pillar lightjar taper trio lantern waxstar'], [1.36, 'trio taper lightjar pillar lantern'], [1.82, 'lantern waxstar taper lightjar trio']], { seed: 2, wood: '#6a3440' }); // prettier-ignore
    step(out, [-2.3, -1.3, 0.62, -0.5], 'lantern taper pillar', '#4a2747', { k: 1.15, seed: 1 }), step(out, [-1.2, -0.2, 0.74, -0.55], 'trio waxstar trio', '#4a2747', { k: 1.1, seed: 4 }), step(out, [-0.1, 0.9, 0.62, -0.5], 'taper lantern lightjar', '#4a2747', { k: 1.15, seed: 2 }); // prettier-ignore
    rack(
      out,
      1.25,
      2.45,
      -1.03,
      [
        [1.3, 'lightjar pillar taper'],
        [1.75, 'pillar lantern'],
      ],
      { seed: 6, wood: '#6a3440' },
    );
    // stars of wax, on threads
    for (const [i, x] of [-2.0, -1.35, -0.6, 0.05, 0.65].entries()) { const y = 2.2 + (i % 2) * 0.12; L(out, rect(x - 0.004, y, x + 0.004, 2.62), -0.42, '#ffd56b'); for (let k = 0; k < 5; k++) { const a = PI / 2 + k * 1.2566, q = 0.1; L(out, [[x, y], [x + cos(a - 0.5) * q * 0.45, y + sin(a - 0.5) * q * 0.45], [x + cos(a) * q, y + sin(a) * q], [x + cos(a + 0.5) * q * 0.45, y + sin(a + 0.5) * q * 0.45]], -0.41, i % 2 ? '#ffd56b' : '#ffe9b0'); } } // prettier-ignore
    D.blade(out, 2.59, 'lantern', '#3f2f68', { k: 0.85, c1: '#e8443f', dy: -0.16 }), D.necks(out, -1.6, 1.4, 4);
    // lanterns on the floor, in three sizes, all lit
    for (const [x, z, k, c] of [
      [-2.1, 0.34, 1, '#2f2a55'],
      [-1.78, 0.42, 0.72, '#d8303f'],
      [-1.52, 0.3, 0.5, '#2f2a55'],
    ]) {
      // prettier-ignore
      out.span([x - 0.13 * k, 0, z - 0.13 * k], [x + 0.13 * k, 0.05 * k, z + 0.13 * k], { m: 'wall', c, s: null });
      out.box([x, 0.27 * k, z], [0.2 * k, 0.42 * k, 0.2 * k], { m: 'glow', c: '#ffcf6a', s: null });
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.box([x + a * 0.11 * k, 0.27 * k, z + b * 0.11 * k], [0.025 * k, 0.46 * k, 0.025 * k], { m: 'wall', c, s: null }); // prettier-ignore
      out.lathe([x, 0.48 * k, z], [[0.18 * k, 0], [0.06 * k, 0.13 * k], [0.03 * k, 0.2 * k], [0, 0.2 * k]], { m: 'wall', c, s: null, seg: 4, tilt: [PI / 4, 0, 0] }); // prettier-ignore
      pool(out, x, 0.02, z + 0.1, 0.42 * k, 0.32 * k, { c: '#ffb84a', a: 0.4 });
    }
  },
  yarn(out, [w]) {
    front(out, w, { c: '#1f6350', c2: '#8a5338', sign: ['yarn', 2.2], win: [[-2.35, 0.95, 0.5]], door: [1.35, 2.35], light: AMBER, floor: '#7a4a40', d: 1.4 }); // prettier-ignore
    rack(out, -2.5, 1.1, -1.35, [[0.92, 'ball skein folded ball skein'], [1.34, 'skein ball hat skein ball mitts'], [1.78, 'ball folded ball skein sheep']], { seed: 3, k: 0.95 }); // prettier-ignore
    step(out, [-2.3, -1.25, 0.6, -0.5], 'basket hat', '#6a4038', { seed: 0, k: 1.1 }), step(out, [-1.15, -0.2, 0.7, -0.55], 'sheep folded', '#6a4038', { seed: 0, k: 1.2 }), step(out, [-0.1, 0.9, 0.6, -0.5], 'mitts basket', '#6a4038', { seed: 2, k: 1.1 }); // prettier-ignore
    rack(
      out,
      1.25,
      2.45,
      -1.35,
      [
        [1.3, 'ball skein ball'],
        [1.74, 'hat ball'],
      ],
      { seed: 5 },
    );
    // mittens on a line, as they dry
    for (let i = 0; i < 9; i++) { const x = -2.1 + i * 0.36, y = 2.5 - 0.1 * sin((i / 8) * PI); L(out, bar([x - 0.18, y + 0.02], [x + 0.18, y + 0.02], 0.01), -0.43, '#fff6e4'); if (i % 3 !== 1) L(out, [[x - 0.05, y - 0.05], [x - 0.045, y - 0.2], [x + 0.045, y - 0.2], [x + 0.05, y - 0.05], [x + 0.03, y + 0.02], [x - 0.03, y + 0.02]], -0.42, ['#e8443f', '#ffc24a', '#3f8fe0', '#e8447a'][i % 4]), L(out, rect(x - 0.05, y - 0.12, x + 0.05, y - 0.09), -0.415, '#fff6e4'); } // prettier-ignore
    D.blade(out, 2.59, 'ball', '#1f6350', { k: 1.5, c1: '#e8443f', dy: -0.18 }), D.necks(out, -1.6, 1.4, 4);
    for (const [x, z, r, L2] of [
      [-1.98, 0.42, 0.3, ['#e8443f', '#ffc24a', '#e8447a', '#fff1d6']],
      [-1.3, 0.36, 0.23, ['#3f8fe0', '#8fe3cf', '#8a5fc0']],
    ]) {
      // prettier-ignore
      out.lathe([x, 0, z], [[r * 0.8, 0], [r, 0.26], [r * 1.05, 0.3, '#d9a468'], [r * 0.9, 0.3, '#6a4038'], [0, 0.26]], { m: 'wall', c: '#b97a48', s: null, seg: 14 }); // prettier-ignore
      for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * 0.72 * Math.sqrt((i + 0.3) / 9); out.ball([x + cos(a) * q, 0.34 + (i < 3 ? 0.09 : 0), z + sin(a) * q], 0.095, { m: 'wall', c: L2[i % L2.length], s: null, seg: 10, rings: 7 }); } // prettier-ignore
      out.hard({ t: 'cyl', c: out.P(x, 0.17, z), r, h: 0.17 }, { s: 'wood' });
    }
    // one ball has run away
    out.ball([-0.62, 0.1, 0.74], 0.1, { m: 'wall', c: '#e8443f', s: null, seg: 10, rings: 7 });
    for (let i = 0; i < 9; i++) { const P = (k) => [-1.75 + k * 0.125, 0.012, 0.66 + 0.1 * sin(k * 1.3)]; out.rod(P(i), P(i + 1), 0.009, { m: 'thin', c: '#e8443f', s: null, seg: 3, open: 1 }); } // prettier-ignore
  },
  glasses(out, [w]) {
    front(out, w, { c: '#2f4a9f', c2: '#8a5338', sign: ['glasses', 2.3], win: [[-2.35, 0.95, 0.5]], door: [1.35, 2.35], light: '#f3cf98', floor: '#5a4a78', d: 1.3 }); // prettier-ignore
    rack(out, -2.5, 1.1, -1.25, [[0.98, 'specs head specs specs head'], [1.42, 'head specs specs head specs'], [1.86, 'specs specs head specs']], { seed: 1 }); // prettier-ignore
    step(out, [-2.3, -1.3, 0.58, -0.5], 'head head head', '#4a3a68', { seed: 2, k: 1.15 }), step(out, [0.0, 0.9, 0.58, -0.5], 'head head', '#4a3a68', { seed: 5, k: 1.2 }); // prettier-ignore
    // a very large pair, for somebody very large
    for (const s of [-1, 1]) L(out, disc(-0.65 + s * 0.25, 0.95, 0.24, 18, 0.21), -0.44, '#e8443f'), L(out, disc(-0.65 + s * 0.25, 0.95, 0.19, 18, 0.16), -0.437, '#bfeaf4'), L(out, bar([-0.71 + s * 0.25, 0.88], [-0.6 + s * 0.25, 1.04], 0.035), -0.434, '#ffffff'); // prettier-ignore
    L(out, rect(-0.7, 0.94, -0.6, 0.99), -0.436, '#e8443f');
    for (const [x, y, c] of [[-1.9, 2.24, '#ffc24a'], [-0.65, 2.18, '#ffc24a'], [0.55, 2.24, '#ffc24a']]) drop(out, x, y, -0.4, c, 1.1); // prettier-ignore
    D.blade(out, 2.59, 'specs', '#2f4a9f', { k: 1.45, c1: '#e8443f' }), D.necks(out, -1.6, 1.4, 4);
    out.in(-1.75, 0, 0.36, 0, (q) => D.gumballs(q));
  },
  violins(out, [w]) {
    front(out, w, { c: '#7a2a38', c2: '#c98a4a', sign: ['violins', 2.6], win: [[-2.35, 0.95, 0.5]], door: [1.35, 2.35], light: '#f4b468', floor: '#6a3434', d: 1.12 }); // prettier-ignore
    lit.box(out, [-0.7, 1.9, -1.1], [3.5, 0.05, 0.08], '#5a2f34');
    for (const [i, x] of [-2.15, -1.72, -1.32, -0.88, -0.42, 0.05, 0.5, 0.88].entries()) ware(out, 'violin', x, 1.24 - [0.1, 0, 0.12, 0.02][i % 4], -1.0, { k: [1.12, 1, 1.2, 0.92][i % 4], c: ['#c9693a', '#a8482f', '#d9843f', '#b5522f', '#8a3a30'][i % 5] }); // prettier-ignore
    step(out, [-2.3, -1.35, 0.56, -0.55], 'notes radio', '#4a2430', { seed: 0, k: 1.15 }), step(out, [-0.05, 0.9, 0.56, -0.55], 'pile notes', '#4a2430', { seed: 1, k: 1.15 }); // prettier-ignore
    ware(out, 'violin', -0.7, 0.5, -0.5, { k: 1.75, c: '#b5522f' });
    rack(
      out,
      1.25,
      2.45,
      -1.3,
      [
        [1.3, 'pile clock pile'],
        [1.74, 'books notes'],
      ],
      { seed: 3, wood: '#5a2f34' },
    );
    D.blade(out, 2.59, 'violin', '#7a2a38', { k: 0.84, c1: '#e8953f', dy: -0.26 }), D.necks(out, -1.6, 1.4, 4);
    D.cello(out, -1.95, 0.32, 0.15), D.cello(out, -1.32, 0.34, -0.12, '#1f5f58');
  },
  records(out, [w]) {
    front(out, w, { c: '#e8a92f', c2: '#c93a2f', sign: ['records', 1.7, -0.6], win: [[-2.35, 0.8]], door: [1.15, 2.15], light: '#d9705a', floor: '#5a3468', d: 1.5 }); // prettier-ignore
    rack(out, -2.5, 0.95, -1.45, [[0.98, 'sleeve sleeve radio sleeve sleeve'], [1.44, 'sleeve sleeve sleeve sleeve'], [1.9, 'sleeve sleeve sleeve radio']], { seed: 2, wood: '#5a2f48' }); // prettier-ignore
    // the bin one leafs through, and a record that is always on
    lit.box(out, [-1.35, 0.42, -0.6], [1.7, 0.3, 0.44], '#6a3448');
    const r = dice(4);
    for (let i = 0; i < 17; i++) L(out, rect(-2.14 + i * 0.095, 0.66, -2.05 + i * 0.095, 0.88 + r() * 0.05), -0.42 + (i % 2) * 0.01, ['#e8443f', '#3f8fe0', '#ffc24a', '#2f9d8f', '#e8447a', '#fff1d6', '#8a5fc0'][(i * 5) % 7]); // prettier-ignore
    lit.box(out, [0.2, 0.42, -0.6], [0.7, 0.26, 0.42], '#2f8f88');
    for (const [k, c] of [[0.24, '#2b2050'], [0.17, '#43386f'], [0.08, '#e8443f'], [0.015, '#fff6e4']]) L(out, disc(0.12, 0.9, k, 18, k * 0.9), -0.42 + (0.24 - k) * 0.05, c); // prettier-ignore
    L(out, bar([0.48, 1.06], [0.24, 0.86], 0.018), -0.4, '#fff1d6');
    for (const [x, y] of [[-2.0, 2.24], [-1.2, 2.16], [-0.4, 2.26], [0.4, 2.16]]) L(out, rect(x - 0.004, y + 0.14, x + 0.004, 2.62), -0.43, HUE.plum), L(out, disc(x, y, 0.15, 16), -0.42, '#2b2050'), L(out, disc(x, y, 0.06, 10), -0.417, ['#e8443f', '#ffc24a', '#2f9d8f'][abs(Math.round(x * 3)) % 3]); // prettier-ignore
    D.blade(out, 2.59, 'radio', '#c93a2f', { k: 1.05, c1: '#ffc24a', c2: '#2f9d8f' }), D.necks(out, -1.6, 0.4, 3);
    for (const [x, a] of [[-2.2, 0.06], [-1.58, -0.08]]) D.crate(out, x, 0.42, 0.56, 0.34, 0.46, { c: '#a8623f', yaw: a }), out.in(x, 0.34, 0.42, a, (q) => { for (let i = 0; i < 9; i++) q.box([0, 0.07, -0.18 + i * 0.045], [0.44, 0.24, 0.02], { m: 'wall', c: ['#e8443f', '#3f8fe0', '#ffc24a', '#fff1d6', '#2f9d8f', '#e8447a'][(i * 5 + (x < -2 ? 0 : 2)) % 6], s: null, pitch: -0.12 }); }); // prettier-ignore
  },
  sweets(out, [w, , d]) {
    // one can walk in: jars to the ceiling, and it smells of cinnamon as far as the bridge
    const y1 = 2.55,
      a = -w / 2 + 0.3,
      // the room ends before the shelves of the candle shop, which lie behind its right side
      b = 1.45,
      P = '#b02a5a';
    wallWith(out, -w / 2, 0, w / 2, TOP, [[a, 0, b, y1]], { c: P, inner: '#6a2440', depth: 0.2 });
    for (const x of [-w / 2 + 0.15, b + 0.17, w / 2 - 0.15]) for (let i = 0; i < 6; i++) beam(out, [x - 0.15, i * 0.55, 0], [x + 0.15, i * 0.55 + 0.275, 0.07], C.cream, { skip: 'z' }); // prettier-ignore
    beam(out, [-w / 2 + 0.3, 2.62, 0], [w / 2 - 0.3, TOP - 0.06, 0.05], '#7f1f48', { skip: 'z' }), beam(out, [-w / 2, TOP - 0.06, 0], [w / 2, TOP, 0.14], '#ffc24a', { skip: 'z' }); // prettier-ignore
    sign(out, 'sweets', 0, 2.93, 0.07, 3.3);
    out.in(0, 0, -0.2, 0, (q) => inside(q, a - 0.1, b + 0.1, 2.9, d - 0.2, '#f2a878', { floor: '#a85a5a' }));
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) out.poly(rect(a + (i * (b - a)) / 5, -d + 0.2 + j * 0.92, a + ((i + 1) * (b - a)) / 5, -d + 1.12 + j * 0.92).reverse().map(([x, z]) => [x, 0.012, z]), { m: 'glow', c: '#d98a78', s: null }); // prettier-ignore
    for (const [x0, x1, z0, z1] of [[-w / 2, a - 0.1, -d, 0], [b + 0.1, w / 2, -d, 0], [-w / 2, w / 2, -d - 0.4, -d]]) out.hardBox([(x0 + x1) / 2, H.low / 2, (z0 + z1) / 2], [x1 - x0, H.low, z1 - z0], { s: 'house' }); // prettier-ignore
    out.hardBox([0, (2.9 + H.low) / 2, -d / 2], [w, H.low - 2.9, d], { s: 'house' });
    pool(out, 0, 0.02, 0.8, 2.4, 0.85, { c: '#ffb890', a: 0.4 });
    // beside the way in a lit cupboard on the wall, full of jars, with drawers under it
    {
      const [p, q] = [b + 0.36, w / 2 - 0.34];
      out.span([p, 0.06, 0], [q, 0.9, 0.24], { m: 'wall', c: '#7a3048', s: 'wood', skip: 'z' });
      out.span([p, 2.46, 0], [q, 2.56, 0.24], { m: 'wall', c: '#7a3048', s: 'wood', skip: 'z' });
      L(out, rect(p, 0.9, q, 2.46), 0.012, '#f7b088');
      for (let i = 0; i < 2; i++) flat(out, rect(p + 0.05, 0.12 + i * 0.4, q - 0.05, 0.46 + i * 0.4), 0.246, i ? '#d9587a' : '#c2406a'), flat(out, disc((p + q) / 2, 0.3 + i * 0.4, 0.028, 8), 0.252, '#ffd56b'); // prettier-ignore
      rack(out, p + 0.03, q - 0.03, 0.016, [[1.26, 'jar bowl'], [1.7, 'gumballs jar'], [2.12, 'jar canes']], { cols: ['#ff6a4a', '#ffd04a', '#5fd0b8', '#e8447a', '#a888e8'], wood: '#7a3048', d: 0.2, seed: 6 }); // prettier-ignore
      out.hardBox([(p + q) / 2, 1.28, 0.12], [q - p, 2.56, 0.24], { s: 'wood' });
    }
    const K = ['#ff6a4a', '#ffd04a', '#5fd0b8', '#e8447a', '#a888e8', '#5fb8e8', '#f7943f', '#fff1d6', '#7fc06a'],
      wood = '#7a3048';
    rack(out, a + 0.05, b - 0.05, -d + 0.03, [[1.0, 'jar jar bowl jar sticks jar bag'], [1.46, 'jar bowl jar jar canes bear'], [1.92, 'jar gumballs jar jar lollies'], [2.36, 'heartbox jar jar bowl jar']], { cols: K, wood, d: 0.3, seed: 3, k: 1.02 }); // prettier-ignore
    // the shelves are as solid as they look
    out.hardBox([(a + b) / 2, 1.3, -d + 0.17], [b - a, 2.6, 0.34], { s: 'wood' });
    for (const x of [a - 0.09 + 0.12, b + 0.09 - 0.12]) out.hardBox([x, 1.3, -2.25], [0.26, 2.6, 2.95], { s: 'wood' });
    // under them drawers, each with a brass pull
    for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) { const u = (b - a - 0.1) / 7, x = a + 0.05 + i * u, y = 0.12 + j * 0.4; L(out, rect(x + 0.015, y, x + u - 0.015, y + 0.37), -d + 0.34, tone(wood, 0.18)), L(out, rect(x + 0.05, y + 0.05, x + u - 0.05, y + 0.32), -d + 0.344, (i + j) % 3 ? '#c2406a' : '#d9587a'), L(out, disc(x + u / 2, y + 0.18, 0.026, 8), -d + 0.35, '#ffd56b'); } // prettier-ignore
    for (const s of [-1, 1])
      out.in(s * (b + 0.09), 0, -2.2, (-s * PI) / 2, (q) => rack(q, -1.5, 1.4, 0.0, [[0.62, 'jar bag jar heartbox jar'], [1.06, 'bowl jar bear jar sticks'], [1.5, 'jar canes jar gumballs jar'], [1.96, 'jar jar lollies bowl jar']], { cols: K, wood, seed: s + 5 })); // prettier-ignore
    // the table in the middle: towers, a cake, everything one may touch
    out.lathe([-0.5, 0, -1.9], [[0.55, 0], [0.5, 0.06], [0.2, 0.12], [0.16, 0.7], [0.66, 0.74], [0.66, 0.8], [0, 0.8, '#ffe0c8']], { m: 'wall', c: '#8a2f50', s: null, seg: 20 }); // prettier-ignore
    out.hard({ t: 'cyl', c: out.P(-0.5, 0.4, -1.9), r: 0.62, h: 0.4 }, { s: 'wood' });
    for (const [i, [x, z, h]] of [
      [-0.36, 0.12, 0.34],
      [0.36, 0.1, 0.42],
      [-0.18, -0.34, 0.5],
      [0.26, -0.34, 0.36],
    ].entries()) {
      // prettier-ignore
      out.lathe([-0.5 + x, 0.8, -1.9 + z], [[0.1, 0], [0.12, 0.02], [0.12, h * 0.3], [0.12, h * 0.3, K[i + 2]], [0.12, h * 0.66], [0.12, h * 0.66, '#ffe6c4'], [0.1, h * 0.82], [0.12, h * 0.82, wood], [0.1, h], [0, h * 1.03]], { m: 'glow', c: K[i * 2], s: null, seg: 12 }); // prettier-ignore
      out.ball([-0.5 + x, 0.8 + h * 1.08, -1.9 + z], 0.03, { m: 'glow', c: '#ffd56b', s: null, seg: 7, rings: 5 });
    }
    // a tower of sugar buns
    out.lathe([-0.5, 0.8, -1.86], [[0.03, 0], [0.03, 0.1], [0.24, 0.12], [0.24, 0.14], [0, 0.14]], { m: 'wall', c: '#fff1d6', s: null, seg: 14 }); // prettier-ignore
    for (const [n, r, y] of [[7, 0.17, 0.19], [5, 0.1, 0.28], [1, 0, 0.37]]) for (let i = 0; i < n; i++) out.ball([-0.5 + cos((i / n) * 6.28 + y) * r, 0.8 + y, -1.86 + sin((i / n) * 6.28 + y) * r], 0.062, { m: 'glow', c: K[(i * 2 + n) % 7], s: null, seg: 8, rings: 5 }); // prettier-ignore
    // lamps of coloured glass inside, a sweet the size of a child outside
    for (const [i, x] of [-1.95, -1.0, -0.05, 0.9].entries()) out.rod([x, 2.9, -1.2 - (i % 2) * 0.8], [x, 2.5, -1.2 - (i % 2) * 0.8], 0.01, { m: 'thin', c: HUE.plum, s: null, seg: 3, open: 1 }), out.lathe([x, 2.24, -1.2 - (i % 2) * 0.8], [[0.05, 0], [0.17, 0.08], [0.13, 0.22], [0.03, 0.27], [0, 0.27]], { m: 'glow', c: ['#ffd56b', '#ff8a6a', '#ffb0c8', '#ffe9a0'][i], s: null, seg: 12 }); // prettier-ignore
    D.blade(out, 2.59, 'lollies', '#7f1f48', { k: 0.78, dy: -0.2 }), D.necks(out, -1.7, 1.7, 4, 3.22);
    out.lathe([2.36, 0, 0.42], [[0.2, 0], [0.26, 0.24], [0.2, 0.5], [0.22, 0.53], [0.18, 0.53, '#4a2030'], [0, 0.48]], { m: 'wall', c: '#a8623f', s: null, seg: 14 }); // prettier-ignore
    for (const y of [0.1, 0.4]) out.lathe([2.36, y, 0.42], [[0.243, 0], [0.25, 0.05], [0.2, 0.05]], { m: 'metal', c: '#5a4a78', s: null, seg: 14 }); // prettier-ignore
    for (let i = 0; i < 8; i++) { const t = i * 0.8, [u, v] = [cos(t), sin(t)], Q = (k, y) => [2.36 + u * k, y, 0.42 + v * k]; for (let j = 0; j < 6; j++) out.rod(Q(0.07 + j * 0.011, 0.45 + j * 0.075), Q(0.081 + j * 0.011, 0.525 + j * 0.075), 0.019, { m: 'thin', c: j % 2 ? '#e83a4a' : '#fff6e4', s: null, seg: 5, open: 1 }); out.rod(Q(0.136, 0.9), Q(0.2, 0.95), 0.019, { m: 'thin', c: '#fff6e4', s: null, seg: 5 }), out.rod(Q(0.2, 0.95), Q(0.24, 0.89), 0.019, { m: 'thin', c: '#e83a4a', s: null, seg: 5 }); } // prettier-ignore
    out.hard({ t: 'cyl', c: out.P(2.36, 0.27, 0.42), r: 0.25, h: 0.27 }, { s: 'wood' });
  },
  /** red rock to climb on. Flat enough to run along; what looks deep is painted. Ropes, mats, and somebody's rucksack */
  climb(out, [w]) {
    const h = TOP,
      a = -w / 2,
      r = dice(31),
      X = [a, -1.9, -1.0, 0.1, 1.2, 2.05, w / 2],
      R = ['#c9523a', '#a83a34', '#d96a44', '#b8443a', '#e07f50', '#8f2f38'];
    wallWith(out, a, 0, w / 2, h, [], { c: '#a83a34', inner: C.cream, depth: 0.12 });
    out.hardBox([0, h / 2, -0.55], [w, h, 1.1], { s: 'house' });
    // the rock in large facets: every column of its own, broken at another height
    const J = X.map((x, i) => [[x, 0], [x + (i && i < 6 ? r.in(-0.2, 0.2) : 0), r.in(0.75, 1.15)], [x + (i && i < 6 ? r.in(-0.25, 0.25) : 0), r.in(1.6, 2.0)], [x, 2.62]]); // prettier-ignore
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++) {
        const q = [J[i][j], J[i + 1][j], J[i + 1][j + 1], J[i][j + 1]],
          k = (i * 2 + j * 3) % 6,
          t = (i + j) % 2;
        flat(out, t ? [q[0], q[1], q[2]] : [q[0], q[1], q[3]], 0.012, R[k]), flat(out, t ? [q[0], q[2], q[3]] : [q[1], q[2], q[3]], 0.012, tone(R[k], j === 2 ? 0.16 : -0.14)); // prettier-ignore
      }
    // two dark cracks, a pale vein
    for (const P of [[[-1.55, 0.3], [-1.3, 1.1], [-1.42, 1.7], [-1.1, 2.5]], [[1.55, 0.1], [1.42, 0.9], [1.7, 1.5], [1.6, 2.3]]]) for (let i = 0; i < 3; i++) flat(out, bar(P[i], P[i + 1], 0.05 - i * 0.012), 0.018, '#4f1f34'); // prettier-ignore
    for (let i = 0; i < 4; i++) flat(out, bar([-0.7 + i * 0.4, 0.6 + (i % 2) * 0.1], [-0.3 + i * 0.4, 0.6 + ((i + 1) % 2) * 0.1], 0.035), 0.018, '#f0a878'); // prettier-ignore
    // holds: jugs, ears, pinches. White chalk where the hands have been
    const S = ['#ffc24a', '#2f9d8f', '#3f6fd8', '#e8447a', '#fff1d6', '#8a5fc0'];
    for (let i = 0; i < 34; i++) {
      const x = a + 0.35 + ((i * 1.93) % (w - 0.7)),
        y = 0.45 + ((i * 0.71) % 2.05),
        k = r.in(0.75, 1.5),
        t = r() * 6.28,
        c = S[(i * 5 + (i >> 3)) % 6],
        n = 6 + (i % 3),
        O = Array.from({ length: n }, (_, j) => { const p = (j / n) * 2 * PI, q = 0.085 * k * r.in(0.75, 1.15); return [x + cos(p + t) * q * 1.25, y + sin(p + t) * q * (i % 4 ? 0.8 : 0.5)]; }); // prettier-ignore
      if (i % 3 === 0) flat(out, disc(x, y + 0.05, 0.13 * k, 9, 0.09 * k), 0.02, tone(R[i % 6], 0.35));
      flat(out, O.map(([u, v]) => [u + 0.02, v - 0.03]), 0.022, '#5a2436'); // prettier-ignore
      for (let j = 0; j < n; j++) out.poly([[...O[j], 0.02], [...O[(j + 1) % n], 0.02], [x, y + 0.012 * k, 0.05 + 0.025 * k]], { m: 'thin', c: tone(c, O[j][1] > y ? 0.2 : -0.24), s: null }); // prettier-ignore
    }
    beam(out, [a, 2.62, 0], [w / 2, TOP - 0.06, 0.05], '#5a2436', { skip: 'z' }), beam(out, [a, TOP - 0.06, 0], [w / 2, TOP, 0.12], '#ffc24a', { skip: 'z' }); // prettier-ignore
    // the ledge above is the last hold: jump from the thick mat, hang on, pull up
    holdOn(out, a + 0.3, w / 2 - 0.3, H.low + 0.02, 0.55);
    sign(out, 'climb', 0, 2.94, 0.07, 3.0), D.necks(out, -1.7, 1.7, 4, 3.22);
    // ropes from the top, with a knot at the end; mats; chalk in a bucket
    for (const [x, c, e] of [
      [-1.62, '#ffc24a', 0.5],
      [1.9, '#5fd0b8', 0.32],
    ]) {
      for (let i = 0; i < 8; i++) { const y = (k) => 2.6 - ((2.6 - e) * k) / 8, u = (k) => x + 0.03 * sin(k * 1.4); out.rod([u(i), y(i), 0.13], [u(i + 1), y(i + 1), 0.13], 0.016, { m: 'thin', c: tone(c, i % 2 ? 0 : -0.14), s: null, seg: 5, open: 1 }); } // prettier-ignore
      out.ball([x, e, 0.13], 0.04, { m: 'thin', c, s: null, seg: 7, rings: 5 });
    }
    for (const [x, c, l] of [[-1.72, '#2f5f9f', 1.5], [-0.14, '#ffc24a', 1.56], [1.44, '#2f5f9f', 1.5]]) out.span([x - l / 2, 0, 0.05], [x + l / 2, x === -0.14 ? 0.41 : 0.16, 1.02], { m: 'wall', c, cap: tone(c, 0.18), s: 'cloth' }), out.span([x - l / 2, 0.06, 1.02], [x + l / 2, 0.09, 1.026], { m: 'wall', c: '#fff1d6', s: null }), out.box([x, 0.163, 0.54], [0.05, 0.008, 0.94], { m: 'wall', c: tone(c, -0.25), s: null }); // prettier-ignore
    out.in(-2.45, 0, 0.62, 0.5, (q) => D.pack(q, 0, 0, 0)), out.lathe([-2.42, 0, 0.22], [[0.09, 0], [0.13, 0.2], [0.11, 0.2, '#ffffff'], [0, 0.23]], { m: 'wall', c: '#e8443f', s: null, seg: 12 }); // prettier-ignore
  },
};
export { doll, face, holdOn };
