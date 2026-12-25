// Everything people have carried out on the terraces. In the measures of the whole place. Pure, runs in node.
import { washing, dice, floorOn, tone, beam, flat, disc } from '../kit/draw.js';
import { pot, bush, stool, crate, bulbs } from '../kit/things.js';
import { C } from './look.js';
import { Y, DOVES, POT, NICHE as N } from './plan.js';
import { rect } from './rock.js';
import { sign } from './signs.js';
import { blocks } from './stone.js';
import {
  porch,
  gate,
  fountain,
  teaStall,
  simitCart,
  glassLine,
  pepperLine,
  blades,
  woolLine,
  runnel,
  plant,
} from './yard.js';
import { front, drying } from './potter.js';
import { kilim, cushion, WOOL } from './wool.js';
import { carpetCart, loom, sack, barrow, hen, ladder, hatch, roll, wheel } from './work.js';
import { sofa, tray, jar, arbour, breakfast, stripBench, vine, pumpkin, dried, copper, brassLamp, glassLamp, teapot, tea, grapes } from './things.js'; // prettier-ignore
const { PI, sin, cos, round } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  STRIPS = [C.cream, '#e8a08a', C.saffron, '#8fc4c0', C.cream, C.rose],
  RED = ['#ffb347', '#e8485a', '#ffe08a'],
  SEA = ['#4fc0bc', '#3f78d0', '#ffe08a'],
  ALL = ['#e8485a', '#4fc0bc', '#ffb347', '#6f7fe0'];
/** a calm uneven patch, painted on the ground */
const blob = (out, x, z, a, b, c, y, seed) => floorOn(out, Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * 2 * PI, l = 1 + 0.13 * sin(2 * t + seed) + 0.08 * sin(3 * t - seed * 2); return [x + cos(t) * a * l, z + sin(t) * b * l]; }), c, y, { m: 'mark' }); // prettier-ignore
/** a handful of jars leaning together */
const jars = (out, x, y, z, list) => list.forEach(([a, b, k, c]) => jar(out, x + a, y, z + b, k, c));
const CLAY = '#c8724a', DARK = '#a85a48', SAND = '#dda066'; // prettier-ignore
/** a flower pot painted white and blue */
const pots = (out, y, list) => list.forEach(([x, z, r, h, c, bloom]) => (pot(out, x, z, { y, r, h, c: c || CLAY }), (round(x * 7 + z * 3) & 3) % 3 ? plant(out, x, y + h - 0.02, z, r * 1.1, round(x * 5 + z) & 1, bloom) : bush(out, x, y + h + r * 0.5, z, r * 1.35, { c: C.vine, bloom, n: 7 }))); // prettier-ignore
export function bowlSide(out) {
  // ---- the floor: where many feet have been, where water has run
  for (const [x, z, a, b, c, k] of [[-4.6, 4.6, 1.5, 0.6, C.floor2, 1], [4.7, 4.6, 1.3, 0.55, C.slab[2], 2], [-3.6, -4.9, 1.3, 0.55, C.floor2, 3], [-5.6, 1.9, 0.6, 1.1, C.slab[1], 4], [6.6, 0.9, 0.6, 1.2, C.floor2, 5], [0.6, -5.2, 1.4, 0.5, C.slab[2], 6], [-1.6, 4.6, 1.2, 0.4, C.slab[3], 7]]) blob(out, x, z, a, b, c, 0.0095, k); // prettier-ignore
  // grass where the walls begin, and where a stone is missing
  for (const [x, z, k] of [[-7.2, 2.7, 0.2], [-7.15, -0.4, 0.16], [-7.1, -2.0, 0.2], [-4.0, -6.3, 0.18], [-1.3, -6.3, 0.22], [0.9, -6.35, 0.16], [3.6, -6.3, 0.2], [8.6, -3.35, 0.2], [8.65, 0.1, 0.16], [8.7, 5.4, 0.2], [2.45, 6.2, 0.18], [1.5, 6.3, 0.14], [-5.55, 6.25, 0.18], [-1.15, 6.3, 0.16], [5.05, 6.3, 0.2], [6.0, -3.6, 0.15], [6.12, -3.5, 0.11], [-5.95, 0.2, 0.15], [-6.05, 0.34, 0.12]]) blades(out, x, 0, z, k), blades(out, x + 0.13, 0, z + 0.05, k * 0.7); // prettier-ignore
  // two old carpets for those who watch from the floor, and what a child has drawn with chalk on the way to the bowl
  kilim(out, -3.75, 3.7, 2.5, 1.5, 0.78, 0.014, 3);
  kilim(out, 3.5, -3.9, 2.4, 1.45, 0.72, 0.014, 0);
  out.in(6.75, 0, 3.6, -PI / 2 - 0.12, (q) => {
    const line = (a, b, w = 0.028) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = ((b[1] - a[1]) / l) * w, v = ((b[0] - a[0]) / l) * w; floorOn(q, [[a[0] - u, a[1] + v], [b[0] - u * 0.7, b[1] + v * 0.7], [b[0] + u, b[1] - v], [a[0] + u * 0.7, a[1] - v * 0.7]], '#fff1e4', 0.014, { m: 'mark' }); }; // prettier-ignore
    for (const [x, z] of [[0, 0], [0, 0.44], [-0.22, 0.88], [0.22, 0.88], [0, 1.32], [-0.22, 1.76], [0.22, 1.76]]) for (const [a, b] of [[[-0.2, 0.02], [0.2, 0]], [[0.2, 0], [0.19, 0.4]], [[0.19, 0.4], [-0.2, 0.41]], [[-0.2, 0.41], [-0.2, 0.02]]]) line([x + a[0], z + a[1]], [x + b[0], z + b[1]]); // prettier-ignore
    // at its end the sky: a spinning top with a face
    for (const [a, b] of [[[-0.3, 2.42], [0.3, 2.44]], [[0.3, 2.44], [0.02, 2.95]], [[0.02, 2.95], [-0.3, 2.42]], [[0, 2.42], [0.01, 2.26]], [[-0.1, 2.52], [-0.1, 2.6]], [[0.1, 2.52], [0.1, 2.6]], [[-0.08, 2.67], [0, 2.71]], [[0, 2.71], [0.08, 2.67]]]) line(a, b); // prettier-ignore
  });
  runnel(out, [[7.6, -1.35], [6.5, -1.7], [5.6, -2.8], [5.3, -4.3], [4.6, -5.4], [2.75, -6.4]], 0); // prettier-ignore
  // ---- a roof of poles before the lamp room: shade, and out of it warm light
  out.in(-3.05, 0, 6.5, PI, (q) => porch(q, 8.2, 1.42, 2.78, { posts: [-3.95, -0.72, 3.9], rise: 0.5, seed: 2 }));
  // ---- a corner to sit in under the walnut, a bench under the window of the lamp room
  sofa(out, -6.92, 0, -4.1, PI / 2, 3.0, 0);
  sofa(out, -5.3, 0, -6.02, 0, 1.9, 2);
  kilim(out, -5.5, -4.3, 1.9, 2.6, 0.05, 0.012, 1);
  tray(out, -5.5, 0, -4.2, { pot: 1, gleam: 1 });
  out.in(8.62, 0, -1.35, -PI / 2, fountain);
  sofa(out, 8.46, 0, -4.7, -PI / 2, 2.6, 3);
  kilim(out, 7.35, -4.7, 1.4, 2.3, 0.04, 0.012, 4);
  tray(out, 7.4, 0, -4.5, { r: 0.36 });
  stripBench(out, -2.35, 0, 6.0, PI, 1.7, 0);
  out.in(6.9, 0, 5.95, PI - 0.06, simitCart);
  jars(out, -6.95, 0, 6.0, [[0, 0, 1.15, CLAY], [0.62, 0.1, 0.8, SAND], [0.35, -0.5, 0.6, DARK]]); // prettier-ignore
  jars(out, 1.95, 0, 5.85, [
    [0, 0, 0.95, CLAY],
    [-0.5, 0.12, 0.65, DARK],
  ]);
  pots(out, 0, [[5.25, 5.85, 0.26, 0.42, C.sea, '#e8503c'], [8.5, 0.62, 0.28, 0.45, CLAY, '#e8708a'], [8.45, -2.9, 0.22, 0.34, C.lime, '#f2b03d'], [-7.0, 1.2, 0.28, 0.44, C.sea, '#e8708a'], [-7.05, 0.45, 0.2, 0.3, CLAY, '#fff1d6'], [-6.95, 2.0, 0.22, 0.34, C.madder, '#f2b03d'], [2.75, -6.15, 0.24, 0.38, CLAY, '#e8503c'], [-2.8, -6.2, 0.24, 0.38, C.sea, '#f2b03d'], [-3.6, 5.95, 0.24, 0.4, C.lime, '#e8503c']]); // prettier-ignore
  // ---- overhead: lamps from the houses to the walnut and to a mast by the valley, wool that has just been dyed
  out.rod([5.35, 0, -6.25], [5.3, 4.9, -6.3], 0.08, W(C.wood, { seg: 6, r2: 0.055 }));
  out.hard({ t: 'cyl', c: out.P(5.33, 2.4, -6.27), r: 0.09, h: 2.4 }, { s: 'wood' });
  glassLine(out, [1.75, 4.95, 6.35], [-5.9, 4.7, -4.6], 0.5, [0.17, 0.23, 0.18, 0.26, 0.19], [RED, SEA, ALL]);
  washing(out, [5.4, 4.95, 6.35], [5.3, 4.8, -6.3], 'tsthktst', [
    C.cream,
    C.sea,
    '#e8a08a',
    C.cream,
    C.saffron,
    '#8fb4d8',
    C.madder,
  ]);
  pepperLine(out, [-6.6, 2.62, 5.12], [-3.95, 2.62, 5.12], 8);
  pepperLine(out, [-0.5, 2.62, 5.12], [0.8, 2.62, 5.12], 4);
  woolLine(out, [-7.35, 2.95, 1.9], [-7.25, 2.95, -3.0], [C.madder, C.saffron, C.indigo, C.sea, C.madder, C.rose, C.saffron, C.sea, C.indigo, C.madder]); // prettier-ignore
}
export function arrival(out) {
  const y = Y.d;
  // where the guests wait for their balloon: under strips of cloth, with the whole valley before them
  out.in(14.6, y, -4.3, 0, (q) => arbour(q, 4.4, 3.1, 2.5, { cloth: STRIPS, gaps: 0.2, seed: 4, vine: 1 }));
  sofa(out, 14.3, y, -6.15, 0, 4.4, 1);
  sofa(out, 16.95, y, -4.2, -PI / 2, 2.9, 4);
  kilim(out, 14.6, -4.3, 3.6, 2.3, 0.03, y + 0.012, 4);
  tray(out, 14.5, y, -4.4, { r: 0.5, n: 4, pot: 1 });
  for (const [x, c] of [
    [13.3, RED],
    [15.9, SEA],
  ])
    glassLamp(out, x, y + 2.5, -4.3, 0.17, c, 0.22);
  // the gate over the steps, tea to its right
  out.in(9.3, y, 3.1, PI / 2, (q) => {
    gate(q, 4.5, 2.75);
    vine(q, [[-2.3, 0.1, 0.12], [-2.36, 1.2, 0.08], [-2.3, 2.5, 0.12], [-1.4, 3.05, 0.1], [0.2, 3.1, -0.1], [2.3, 3.05, 0.1]], { seed: 15, from: 0.3, n: 17, k: 0.23, grapes: 5 }); // prettier-ignore
    for (const [x, c, d] of [[-1.1, RED, 0.3], [0.1, SEA, 0.42], [1.2, ['#e8485a', '#ffb347', '#ffe08a'], 0.28]]) glassLamp(q, x, 2.75, 0, 0.17, c, d); // prettier-ignore
  });
  out.in(10.25, y, -0.42, 0.42, teaStall);
  pepperLine(out, [6.95, y + 2.12, 6.75], [6.95, y + 2.12, 8.75], 6);
  glassLine(out, [9.35, y + 2.9, 5.35], [13.4, y + 2.75, 12.5], 0.42, [0.2, 0.15, 0.24, 0.16], [SEA, RED, ALL]);
  for (const [x, z, a, b, c, k] of [[13.6, 6.0, 1.3, 0.7, C.floor2, 1], [11.0, 7.6, 1.2, 0.6, C.slab[2], 2], [12.8, 1.4, 1.2, 0.6, C.floor2, 3], [15.4, 3.2, 0.9, 1.1, C.slab[1], 4]]) blob(out, x, z, a, b, c, y + 0.0095, k); // prettier-ignore
  // carpets on their way to the rooms
  out.in(16.2, y, 2.3, PI / 2 + 0.2, carpetCart);
  // under the window of the stone house, a roof of poles over it
  out.in(5.66, y, 7.75, PI / 2, (q) => porch(q, 2.5, 1.55, 2.22, { posts: [-1.1, 1.1], rise: 0.34, seed: 9 }));
  sofa(out, 6.16, y, 7.75, PI / 2, 2.0, 2);
  kilim(out, 7.35, 7.7, 1.3, 1.9, 0.04, y + 0.012, 0);
  tray(out, 7.3, y, 7.75, { r: 0.34, n: 2 });
  jars(out, 8.45, y, 7.1, [
    [0, 0, 1.0, CLAY],
    [0.1, 0.62, 0.7, SAND],
  ]);
  // before the arches
  jars(out, 11.6, y, 12.05, [
    [0, 0, 1.0, CLAY],
    [-0.55, 0.05, 0.66, DARK],
    [0.1, -0.5, 0.5, SAND],
  ]);
  jars(out, 16.6, y, 11.9, [
    [0, 0, 1.2, CLAY],
    [0.35, -0.75, 0.85, SAND],
    [-0.45, -0.5, 0.6, DARK],
  ]);
  out.in(0, y, 0, 0, (q) => {
    crate(q, 13.9, 11.95, 0.7, 0.4, 0.5, { fill: '#ef8a35', r: 0.1 });
    for (const [x, z, c] of [[13.2, 0.35, C.sea], [14.5, -0.35, C.madder]]) stool(q, x, z, c, 0.42);
  }); // prettier-ignore
  tray(out, 13.8, y, 0.1, { r: 0.34, h: 0.5, n: 2 });
  pumpkin(out, 8.0, y, 11.2, 0.27);
  pumpkin(out, 8.5, y, 11.5, 0.2, '#f6b24a');
  pumpkin(out, 7.95, y, 11.75, 0.18, '#e8703a');
  pots(out, y, [[9.85, 0.98, 0.25, 0.42, C.sea, '#e8708a'], [17.0, 1.8, 0.28, 0.46, CLAY, '#e8503c'], [17.05, 0.9, 0.2, 0.34, C.lime, '#e8708a'], [17.0, 5.0, 0.26, 0.42, C.sea, '#f2b03d'], [6.3, 13.9, 0.27, 0.42, CLAY, '#e8708a'], [10.0, -6.2, 0.26, 0.4, CLAY, '#e8708a']]); // prettier-ignore
  // a kilim airs on the wall
  out.in(9.25, y, -4.4, -PI / 2, (q) => kilim(q, 0, 0, 1.5, 0.95, 0, 0.5, 3, { hang: 1 }));
  // which way is what: every board points where it says
  out.in(9.7, y, 6.35, 0, (q) => {
    q.box([0, 1.15, 0], [0.09, 2.3, 0.09], W(C.wood, { skip: 'y' }));
    q.box([0, 0.08, 0], [0.34, 0.16, 0.34], W(C.blocks[1], { skip: 'y' }));
    q.hard({ t: 'cyl', c: q.P(0, 1.1, 0), r: 0.12, h: 1.1 }, { s: 'wood' });
    q.ball([0, 2.36, 0], 0.08, W(C.saffron, { seg: 8, rings: 6 }));
    for (const [n, v, a, d] of [['to-terrace', 2.1, 0.12, 0.2], ['to-breakfast', 1.82, -0.5, 0.16], ['to-garden', 1.54, 0.35, -0.16], ['to-balloons', 1.26, -0.15, -0.2]]) // prettier-ignore
      q.in(0, 0, 0, PI / 2 + a, (f) => (sign(f, n, -d, v, 0.075, 0.95), sign(f, n, -d, v, 0.07, 0.95), f.box([-d, v, 0.05], [0.7, 0.13, 0.03], W(C.wood2)))); // prettier-ignore
  });
  out.in(15.9, y, 6.9, -PI / 2 - 0.5, (q) => {
    for (const s of [-0.45, 0.45]) q.box([s, 0.55, 0], [0.06, 1.1, 0.06], W(C.wood, { skip: 'yY' }));
    sign(q, 'balonlar', 0, 0.98, 0.0, 1.05, { board: C.wood2 });
    q.hardBox([0, 0.55, 0], [1.1, 1.1, 0.1], { s: 'wood' });
  });
  bulbs(out, [5.7, 4.0, 10.75], [10.0, y + 2.75, 12.55], 0.35, 7);
}
export function breakfastSide(out) {
  const y = Y.b;
  out.in(-9.9, y, -3.0, PI / 2, (q) => {
    arbour(q, 5.0, 2.7, 2.45, { cloth: STRIPS, gaps: 0.35, seed: 8, vine: 1 });
    kilim(q, 0, 0, 4.4, 2.3, 0, 0.012, 1, { two: 3 });
    breakfast(q, 3.9, 0.95);
    stripBench(q, 0, 0, 0.78, 0, 3.6, 3);
    stripBench(q, 0, 0, -0.78, 0, 3.6, 0);
    for (const [x, c] of [[-1.4, SEA], [0, RED], [1.4, SEA]]) glassLamp(q, x, 2.45, 0, x ? 0.14 : 0.18, c, 0.25);
  }); // prettier-ignore
  // the oven of clay: bread comes out of it
  out.in(-8.75, y, 2.35, -PI / 2 - 0.5, (q) => {
    q.lathe([0, 0, 0], [[0.62, 0], [0.62, 0.42], [0.6, 0.62, '#e8a27c'], [0.46, 0.92, '#eeb18c'], [0.2, 1.1, '#f0bb98'], [0.12, 1.16], [0.12, 1.3], [0, 1.3]], W('#d98a68', { seg: 14 })); // prettier-ignore
    q.hard({ t: 'cyl', c: q.P(0, 0.55, 0), r: 0.6, h: 0.55 }, { s: 'clay' });
    flat(q, [[-0.26, 0.45], [0.26, 0.45], [0.26, 0.62], [0.16, 0.78], [-0.16, 0.78], [-0.26, 0.62]], 0.61, '#7a3a34', { m: 'wall' }); // prettier-ignore
    q.poly([[-0.2, 0.47, 0.62], [0.2, 0.47, 0.62], [0.2, 0.6, 0.62], [0.12, 0.72, 0.62], [-0.12, 0.72, 0.62], [-0.2, 0.6, 0.62]], { m: 'glow', c: '#ff9a4e', s: null }); // prettier-ignore
    q.poly([[-0.13, 0.47, 0.625], [0.13, 0.47, 0.625], [0.06, 0.6, 0.625], [-0.02, 0.64, 0.625]], { m: 'glow', c: '#ffe08a', s: null }); // prettier-ignore
    q.box([0, 0.43, 0.72], [0.62, 0.05, 0.28], W(C.stone));
    for (const [x, c] of [
      [-0.16, '#e0a058'],
      [0.13, '#eab36c'],
    ])
      q.ball([x, 0.49, 0.74], 0.1, W(c, { seg: 7, rings: 5 }));
  });
  jars(out, -8.3, y, 1.05, [
    [0, 0, 0.7, CLAY],
    [-0.1, -0.5, 0.5, SAND],
  ]);
  out.in(-13.35, y, 2.6, PI / 2 + 0.35, (q) => {
    for (const s of [-1, 1]) q.poly([[s * 0.36, 0, 0.1], [s * 0.42, 0, 0.1], [s * 0.36, 1.32, -0.04], [s * 0.3, 1.32, -0.04]], W(C.wood2, { two: 1 })); // prettier-ignore
    q.rod([0, 0, -0.42], [0, 1.25, -0.06], 0.022, W(C.wood2, { seg: 4 }));
    for (const s of [0, PI])
      q.in(0, 0, s ? -0.02 : 0, s, (g) => sign(g, 'kahvalti', 0, 0.78, 0.05, 0.64, { board: C.wood2, t: 0.03 }));
    q.hardBox([0, 0.62, -0.1], [0.8, 1.24, 0.5], { s: 'wood' });
  });
  // against the tall rock: cushions on the floor, a tray
  sofa(out, -13.72, y, -3.1, PI / 2, 1.75, 4);
  kilim(out, -12.75, -3.1, 1.2, 1.9, 0.06, y + 0.012, 2);
  // a vine has gone up beside the blue door and over it. A lamp on an iron arm
  vine(out, [[-14.35, y + 0.02, 0.12], [-14.2, y + 1.4, 0.16], [-14.0, y + 2.5, -0.1], [-13.95, y + 2.8, -1.1], [-14.05, y + 2.72, -2.3], [-14.2, y + 2.3, -3.4]], { seed: 41, from: 0.2, n: 24, k: 0.25, r: 0.06, yaw: PI / 2, grapes: 5 }); // prettier-ignore
  beam(out, [-14.6, y + 2.42, -3.72], [-13.45, y + 2.46, -3.68], C.iron, { m: 'thin' });
  glassLamp(out, -13.55, y + 2.42, -3.7, 0.17, RED, 0.16);
  // fresh bread: one smells it anyway
  out.rod([-8.32, y, 3.02], [-8.3, y + 1.95, 3.0], 0.045, W(C.wood, { seg: 5 }));
  for (const s of [0, PI]) out.in(-8.36, y + 1.68, 2.98, -PI / 2 - 0.4 + s, (q) => sign(q, 'ekmek', 0, 0, 0.03, 0.8, { board: C.wood2, t: 0.03 })); // prettier-ignore
  pots(out, y, [[-13.2, 4.45, 0.27, 0.42, C.sea, '#e8708a'], [-14.0, 4.5, 0.21, 0.34, CLAY, '#f2b03d'], [-14.25, -4.75, 0.22, 0.38, CLAY, '#e8503c']]); // prettier-ignore
}
export function upper(out) {
  const y = Y.c;
  // by the rail, with the best view of all
  sofa(out, -9.35, y, 6.9, PI / 2 - 0.0, 2.2, 3);
  kilim(out, -5.9, 8.2, 3.0, 1.6, 0.03, y + 0.012, 0);
  for (const [x, a, k] of [[-6.9, 0.4, 0], [-6.0, -0.2, 2], [-5.0, 0.1, 4]]) out.in(x, y + 0.02, 7.55, PI + a, (q) => cushion(q, 0, 0, 0, 0.7, WOOL[k][0], WOOL[k][2], { lean: 0.15 })); // prettier-ignore
  tray(out, -5.7, y, 8.35, { r: 0.38, h: 0.3 });
  // between the house and the yellow door
  out.in(-0.75, y, 12.75, PI, (q) => arbour(q, 2.9, 1.9, 2.35, { cloth: STRIPS, gaps: 0.25, seed: 11, vine: 1 }));
  sofa(out, -0.75, y, 13.35, PI, 2.7, 0);
  kilim(out, -0.75, 12.2, 2.4, 1.3, 0, y + 0.012, 3);
  tray(out, -0.75, y, 12.35, { r: 0.36, pot: 1, n: 2 });
  glassLamp(out, -0.75, y + 2.35, 12.7, 0.17, RED, 0.2);
  // along the edge over the stand
  kilim(out, 3.5, 8.2, 2.9, 1.7, -0.04, y + 0.012, 1);
  sofa(out, 3.6, y, 7.15, 0, 2.6, 4);
  tray(out, 3.5, y, 8.25, { r: 0.36, n: 2 });
  for (const [x, k] of [[-6.05, 0], [-2.0, 4]]) out.in(x, y, 6.95, PI, (q) => kilim(q, 0, 0, 1.25, 1.35, 0, 0.95, k, { hang: 1 })); // prettier-ignore
  jars(out, 4.8, y, 13.7, [
    [0, 0, 1.0, CLAY],
    [-0.6, 0.1, 0.7, SAND],
    [-0.1, -0.6, 0.55, DARK],
  ]);
  jars(out, -12.4, y, 13.4, [
    [0, 0, 1.1, CLAY],
    [0.6, 0.15, 0.7, DARK],
  ]);
  // here they weave. Two that are done lie rolled up beside it
  out.in(-10.3, y, 13.35, PI - 0.12, loom);
  // and one lies in the sun, so that its colours grow soft
  kilim(out, -8.3, 11.2, 1.7, 2.5, 0.22, y + 0.012, 1);
  roll(out, -8.95, y + 0.15, 13.75, 1.3, 0.15, 3);
  roll(out, -8.9, y + 0.14, 13.45, 1.2, 0.14, 0);
  out.hardBox([-8.92, y + 0.14, 13.6], [1.3, 0.28, 0.58], { s: 'wool' });
  pots(out, y, [[-7.95, 13.6, 0.27, 0.42, C.sea, '#e8708a'], [-8.4, 12.9, 0.2, 0.32, C.lime, '#f2b03d'], [-2.35, 13.75, 0.24, 0.38, CLAY, '#e8503c'], [4.95, 11.2, 0.26, 0.42, CLAY, '#e8708a']]); // prettier-ignore
}
/** on the round roof: somebody sleeps up here in summer */
export function onRoof(out) {
  const y = Y.r;
  kilim(out, 0.35, 0.65, 2.3, 1.5, 0.7, y + 0.012, 1);
  for (const [x, z, a, k] of [[1.35, 1.1, 0.9, 0], [0.55, 1.75, 0.35, 3], [-0.45, 1.75, -0.2, 2]]) out.in(x, y + 0.02, z, a, (q) => cushion(q, 0, 0, 0, 0.62, WOOL[k][0], WOOL[k][3], { lean: 0.15 })); // prettier-ignore
  tray(out, 0.2, y, 0.5, { r: 0.32, h: 0.28, n: 2, pot: 1 });
  pots(out, y, [
    [-1.7, 1.0, 0.22, 0.34, CLAY, '#e8708a'],
    [1.95, -0.1, 0.2, 0.32, C.sea, '#f2b03d'],
  ]);
}
/** a house for pigeons: laid stone, painted holes, a flat roof */
function doveHouse(out, h, i) {
  const w = 1.7;
  out.box([0, h / 2, 0], [w, h, w], W(C.stone, { skip: 'yY' }));
  out.hardBox([0, (h + 0.06) / 2, 0], [w + 0.16, h + 0.06, w + 0.16], { s: 'stone' });
  out.box([0, h, 0], [w + 0.24, 0.14, w + 0.24], W(tone(C.stone, 0.3), { cap: C.floor }));
  for (let s = 0; s < 4; s++)
    out.in(0, 0, 0, (s * PI) / 2, (q) => {
      q.in(0, 0, w / 2, 0, (f) => {
        blocks(f, -w / 2, 0, w / 2, h - 0.08, [[-0.6, h * 0.5 - 0.1, 0.6, h * 0.5 + 1.0]], { seed: 3 + s + i * 5 });
        // two rows of holes, white round each: pigeons like it clean. A board to land on
        for (let j = 0; j < 2; j++) {
          const y = h * 0.5 + j * 0.62;
          for (let k = -1; k < 2; k++) {
            const x = k * 0.46;
            for (const [u, z, c] of [[0.045, 0.012, C.lime], [0, 0.02, C.dark]]) flat(f, [[x - 0.12 - u, y - u], [x + 0.12 + u, y - u], [x + 0.12 + u, y + 0.2], [x + 0.08 + u, y + 0.3 + u], [x, y + 0.35 + u], [x - 0.08 - u, y + 0.3 + u], [x - 0.12 - u, y + 0.2]], z, c, { m: u ? 'mark' : 'wall' }); // prettier-ignore
          }
          beam(f, [-0.68, y - 0.1, 0], [0.68, y - 0.045, 0.09], C.wood2);
        }
        if (s === 0) {
          // the side one walks past: where he goes in, a ladder for the high holes, one of the holes is not let to a pigeon
          hatch(f, i % 2 ? 0.4 : -0.42, 0.56, 1.02, [C.teal, C.madder, C.indigo, C.green][i]);
          if (i % 2 === 0) ladder(f, 0.42, 0.1, h * 0.74);
          if (i === 1) sign(f, 'guvercinlik', -0.3, 1.32, 0.05, 0.92, { board: C.wood2, t: 0.03 });
          if (i === 2) f.in(0.46, h * 0.5 - 0.045, 0.07, -0.3, (q) => hen(q));
        }
        if (i === 3 && s === 1) vine(f, [[-0.5, 0, 0.08], [-0.55, 1.2, 0.07], [-0.1, 2.0, 0.07], [0.5, 2.3, 0.07]], { seed: 9, from: 0.15, n: 16, k: 0.22, yaw: 0 }); // prettier-ignore
        // a sign of ones own over them: a row of diamonds, painted
        for (let k = 0; k < 6; k++) { const x = -0.55 + k * 0.22; flat(f, [[x, h - 0.27], [x + 0.08, h - 0.2], [x, h - 0.13], [x - 0.08, h - 0.2]], 0.024, k % 2 ? C.madder : C.sea); } // prettier-ignore
      });
    });
}
/** a sunflower. It looks at the path, whatever the sun does. yaw: a little to one side */
function sunflower(out, x, y, z, h, yaw, r) {
  out.in(x, y, z, yaw, (q) => {
    q.rod([0, 0, 0], [0.03, h, -0.03], 0.02, { m: 'thin', c: '#5f8a40', s: null, seg: 3 });
    for (const [v, s] of [[0.35, 1], [0.55, -1], [0.72, 1]]) q.poly([[0.02, h * v, 0], [s * 0.16, h * v + 0.1, 0.07], [s * 0.32, h * v - 0.02, 0.05], [s * 0.16, h * v - 0.05, 0.08]], { m: 'thin', c: '#7fae4e', s: null, two: 1 }); // prettier-ignore
    const P = (a, k, t) => [0.03 + cos(a) * k * r, h + sin(a) * k * r * 0.94 + 0.02, 0.04 - sin(a) * k * r * 0.3 + t];
    for (let i = 0; i < 11; i++) { const a = (i / 11) * 2 * PI; q.poly([P(a - 0.26, 0.5, 0), P(a - 0.13, 0.98, 0.0), P(a, 1.18, 0.03), P(a + 0.13, 0.98, 0), P(a + 0.26, 0.5, 0)], { m: 'thin', c: i % 2 ? '#fbc93c' : '#f2ad2e', s: null, two: 1 }); } // prettier-ignore
    q.poly(Array.from({ length: 10 }, (_, i) => P((i / 10) * 2 * PI, 0.56, 0.02)), { m: 'mark', c: '#7a4a34', s: null, two: 1 }); // prettier-ignore
    q.poly(Array.from({ length: 8 }, (_, i) => P((i / 8) * 2 * PI, 0.3, 0.03)), { m: 'mark', c: '#a5653c', s: null, two: 1 }); // prettier-ignore
  });
}
export function garden(out) {
  const y = Y.g,
    r = dice(5);
  DOVES.forEach(([x, z, h], i) => out.in(x, y, z, 0, (q) => doveHouse(q, h - y, i)));
  // what they eat, and what grows between them
  for (const [x, z, k, c, o] of [[3.62, -10.12, 1.05, '#d8b482', 1], [3.15, -10.05, 0.9, '#c89a6a', 0], [-0.25, -10.02, 1.0, '#e0c090', 0], [-1.65, -10.0, 0.85, '#d8b482', 1]]) sack(out, x, y, z, k, c, o); // prettier-ignore
  out.in(-2.05, y, -7.98, PI + 0.16, barrow);
  // the valley, as the children of the house have painted it
  out.in(-0.35, y + 1.22, -7.16, PI, (q) => {
    sign(q, 'vadi', 0, 0, 0.05, 2.6, { board: C.wood2, t: 0.05, edge: 0.05 });
    q.hardBox([0, 0, 0.05], [2.7, 0.62, 0.12], { s: 'wood' });
  });
  // vines on wires along the wall, the way they grow here: low and crooked
  for (const [x0, x1, z] of [[4.2, 8.4, -12.9], [-7.4, -3.2, -12.75]]) {
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 3) out.box([x, y + 0.7, z], [0.08, 1.4, 0.08], W(C.wood, { skip: 'yY' }));
    for (const h of [0.75, 1.3]) out.rod([x0, y + h, z], [x1, y + h, z], 0.012, { m: 'thin', c: C.iron, s: null, seg: 4 });
    for (let i = 0; i < 4; i++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / 4, d = i % 2 ? 1 : -1; vine(out, [[x, y, z], [x + 0.12 * d, y + 0.5, z + 0.04], [x, y + 0.95, z], [x + 0.45 * d, y + 1.32, z]], { seed: i + 3, from: 0.4, n: 9, k: 0.2, r: 0.06 }); grapes(out, x + 0.2 * d, y + 0.98, z + 0.22, i % 2 ? '#7a4a9c' : '#b8d068'); grapes(out, x - 0.18 * d, y + 0.8, z + 0.2, '#8f5fb0'); } // prettier-ignore
  } // prettier-ignore
  // beds: pumpkins, tomatoes, cabbages, and sunflowers along the wall
  const bed = (x0, z0, x1, z1) => { floorOn(out, [[x0, z0 + 0.1], [x0 + 0.15, z0], [x1 - 0.1, z0 + 0.04], [x1, z0 + 0.2], [x1 - 0.05, z1], [x0 + 0.1, z1 - 0.05]], '#a86a5c', y + 0.02, { m: 'mark' }); for (let z = z0 + 0.3; z < z1 - 0.1; z += 0.5) floorOn(out, rect(x0 + 0.1, z, x1 - 0.1, z + 0.14), '#bf8070', y + 0.026, { m: 'mark' }); }; // prettier-ignore
  bed(-14.0, -11.9, -12.2, -9.8);
  bed(0.4, -13.8, 4.0, -12.4);
  for (let i = 0; i < 9; i++) bush(out, -13.7 + (i % 3) * 0.6, y + 0.16, -11.5 + ((i / 3) | 0) * 0.65, 0.22, { c: i % 2 ? '#9cc47a' : '#7fb08a', flat: 0.7, dabs: 4, tufts: 5 }); // prettier-ignore
  for (const [x, z, k, c] of [[0.8, -13.4, 0.26], [1.6, -12.8, 0.32, '#f29a42'], [2.5, -13.4, 0.22, '#f6b24a'], [3.4, -12.9, 0.28]]) pumpkin(out, x, y, z, k, c), bush(out, x + 0.42, y + 0.1, z + 0.1, 0.24, { c: '#6f9a48', flat: 0.5, dabs: 3, tufts: 4 }); // prettier-ignore
  for (let i = 0; i < 12; i++) if (i < 3 || i > 8) sunflower(out, -13.9 + i * 0.55 + r() * 0.2, y, -13.55 + r() * 0.25, 1.2 + r() * 0.75, (r() - 0.5) * 0.9, 0.17 + r() * 0.07); // prettier-ignore
  // the ground: trodden, patched, stones to step on, grass where nobody walks
  for (const [x, z, a, b, c, k] of [[-10.6, -9.9, 1.5, 0.5, '#d3a184', 1], [-6.4, -9.9, 1.2, 0.45, '#b98270', 2], [-2.4, -9.0, 1.3, 0.4, '#b98270', 3], [1.8, -9.4, 1.1, 0.4, '#d3a184', 4], [-13.4, -9.3, 0.9, 0.5, '#b98270', 5], [5.6, -10.0, 1.0, 0.7, '#b57f6c', 6]]) blob(out, x, z, a, b, c, y + 0.01, k); // prettier-ignore
  for (let i = 0; i < 22; i++) { const x = 3.4 - i * 0.78, z = -9.25 + 0.35 * sin(i * 0.7) - 0.1 * sin(i * 2.3), k = 0.27 + 0.08 * sin(i * 3.7); floorOn(out, Array.from({ length: 7 }, (_, j) => { const a = -(j / 7) * 2 * PI + i; return [x + cos(a) * k * (1 + 0.14 * sin(j * 2.6 + i)), z + sin(a) * k * 0.8 * (1 + 0.14 * sin(j * 1.7 + i))]; }), C.slab[(i * 3) % 4], y + 0.015, { m: 'mark' }); } // prettier-ignore
  for (const [x, z, k] of [[-9.1, -10.6, 0.15], [-11.9, -10.7, 0.13], [-6.2, -8.0, 0.16], [-3.0, -7.9, 0.15], [0.4, -8.3, 0.13], [-14.6, -8.3, 0.16], [4.4, -10.2, 0.14], [-6.6, -11.0, 0.16], [1.2, -10.0, 0.13], [-1.0, -13.2, 0.16]]) plant(out, x, y, z, k, 2); // prettier-ignore
  // firewood for the kiln, laid up between two posts
  out.in(-14.35, y, -7.95, PI - 0.25, (q) => {
    for (const s of [-1, 1]) q.box([s * 0.62, 0.5, 0], [0.08, 1.0, 0.1], W(C.wood, { skip: 'yY' }));
    q.box([0, 0.42, -0.06], [1.16, 0.84, 0.3], W(C.under, { skip: 'y' }));
    for (let j = 0; j < 5; j++) for (let i = 0; i < 6 - (j % 2); i++) { const u = -0.47 + i * 0.19 + (j % 2) * 0.09, v = 0.1 + j * 0.165, e = 0.082 + 0.012 * sin(i * 3 + j); flat(q, disc(u, v, e, 7), 0.12 + 0.02 * sin(i + j * 2), C.bark, { m: 'wall' }); flat(q, disc(u + 0.004, v, e * 0.76, 7), 0.127 + 0.02 * sin(i + j * 2), ['#d9a066', '#c98a56', '#e3b27a'][(i + j) % 3]); } // prettier-ignore
    q.hardBox([0, 0.5, 0], [1.34, 1.0, 0.36], { s: 'wood' });
  });
  // up the face beside the cave: a vine, an old ladder, a wheel that has come off its cart
  vine(out, [[-8.95, y + 0.05, -7.3], [-8.9, y + 1.3, -7.22], [-8.45, y + 2.6, -7.2], [-7.6, y + 3.4, -7.24]], { seed: 31, from: 0.25, n: 15, k: 0.23, yaw: PI, grapes: 3 }); // prettier-ignore
  out.in(-4.9, y, -7.35, PI, (q) => (ladder(q, 0, 0.02, 2.5), wheel(q, -1.25, 0.47, 0.3, 0.47)));
  // before the potter's cave
  const m = (POT.x0 + POT.x1) / 2;
  out.in(m + 0.3, y, -7.75, 0, (q) => {
    // the wheel, a pot on it that is not finished
    q.lathe([0, 0, 0], [[0.36, 0], [0.38, 0.07], [0.07, 0.1], [0.06, 0.55], [0.05, 0.6], [0.26, 0.62], [0.27, 0.68, '#f0cda6'], [0, 0.68, '#e2b48c']], W(C.wood2, { seg: 14 })); // prettier-ignore
    q.hard({ t: 'cyl', c: q.P(0, 0.35, 0), r: 0.36, h: 0.35 }, { s: 'wood' });
    q.box([0.75, 0.2, 0.05], [0.4, 0.4, 0.34], W(C.wood, { cap: C.madder }));
  });
  out.in(m, y, -7.2, PI, front);
  // what dries in the first sun
  out.in(-7.95, y, -7.95, PI - 0.12, drying);
  jars(out, -13.25, y, -8.15, [
    [0, 0, 1.25, CLAY],
    [-0.65, 0.3, 0.9, SAND],
    [-0.35, -0.55, 0.55, DARK],
  ]);
  stripBench(out, 5.4, y, -9.2, 0, 1.5, 2);
}
export { sin, cos, disc, dried, copper, brassLamp, teapot, tea, tone, N };
