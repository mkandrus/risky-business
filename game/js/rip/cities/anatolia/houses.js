// What people have laid in front of the rock and on top of it, stone by stone. In the measures of the whole place. Pure, runs in node.
import { inside, shelf, goods, counter, tone, lit, beam, flat } from '../kit/draw.js';
import { surround, windowIn, doorIn, balcony, shell } from '../kit/build.js';
import { C } from './look.js';
import { Y, NICHE as N } from './plan.js';
import { front, blocks, cornice, parapet, alongLine } from './stone.js';
import { brassLamp, glassLamp, jar, vine, dried, copper } from './things.js';
import { kilim } from './wool.js';
import { sign } from './signs.js';
const { PI } = Math,
  LAMP = '#ffcf7a',
  FRAME = tone(C.stone, 0.45);
/** the corner by which you arrive: the arch of the stand looks at the bowl, a window looks at you */
export function corner(out) {
  const z = 6.3,
    x = 5.62;
  // towards the bowl
  out.in((1.5 + x) / 2, 0, z, PI, (q) => {
    const w = x - 1.5,
      u = (1.5 + x) / 2 - N.x,
      arch = [u - N.w / 2, 0, u + N.w / 2, N.h, 0.85];
    front(q, w, 0, Y.c - 0.02, [arch], { seed: 5, depth: 0.3 });
    surround(q, arch, 0.2, FRAME, { d: 0.05, key: 1 });
    for (const s of [-1, 1]) q.box([u + s * (N.w / 2 + 0.1), N.h - 0.85, 0.06], [0.32, 0.12, 0.16], { m: 'wall', c: tone(C.stone, 0.3), s: null }); // prettier-ignore
    q.in(u, 0, -0.3, 0, stall);
    sign(q, 'topaclar', u, 3.18, 0.02, 1.7, { board: C.wood2, t: 0.05 });
    sign(q, 'turnuva', u + 1.62, 1.72, 0.02, 0.52);
    cornice(q, -w / 2, w / 2, Y.c);
    brassLamp(q, u - N.w / 2 - 0.36, 2.75, 0.3, 0.13, 0.12);
    beam(q, [u - N.w / 2 - 0.38, 2.75, 0], [u - N.w / 2 - 0.34, 2.79, 0.34], C.iron, { m: 'thin' });
    for (const [a, b, c, d] of [[-w / 2, 0, arch[0], Y.c], [arch[2], 0, w / 2, Y.c], [arch[0], N.h, arch[2], Y.c]]) q.hardBox([(a + c) / 2, (b + d) / 2 - 0.02, -0.15], [c - a, d - b - 0.04, 0.3], { s: 'stone' }); // prettier-ignore
  });
  // towards the arrival. The long stair runs up against it
  const z1 = 14.5,
    m = (z + z1) / 2,
    X = (zz) => m - zz; // where a z of the place is along this wall
  out.in(x, 0, m, PI / 2, (q) => {
    const win = [X(7.95) - 0.5, 2.05, X(7.95) + 0.5, 3.35, 0.4],
      cellar = [X(12.6) - 0.62, Y.d, X(12.6) + 0.62, Y.d + 2.15, 0.6],
      eye = [X(11.3) - 0.2, 2.6, X(11.3) + 0.2, 3.1, 0.2],
      w = z1 - z;
    front(q, w, 0.4, Y.c - 0.02, [win, cellar, eye], { seed: 9, depth: 0.2 });
    windowIn(q, win, { t: 0.14, stone: FRAME, depth: 0.2, c: C.teal, shutters: C.teal, glow: LAMP, key: 1, nx: 2, ny: 3 }); // prettier-ignore
    surround(q, cellar, 0.18, FRAME, { d: 0.05, key: 1 });
    doorIn(q, cellar, { n: 2, c: C.wood2, glazed: 0, depth: 0.2, panels: 3, glow: LAMP });
    windowIn(q, eye, { t: 0.08, stone: FRAME, depth: 0.2, c: C.wood, sill: 0, glow: LAMP, nx: 1, ny: 1 });
    for (const [a, b] of [
      [-w / 2, X(10.7)],
      [X(8.9), w / 2],
    ])
      cornice(q, a, b, Y.c); // the long stair ends between them
    q.hardBox([0, Y.c / 2, -0.06], [w, Y.c - 0.04, 0.12], { s: 'stone' });
    dried(q, X(6.95), 3.35, 0.06, 13);
    dried(q, X(6.72), 3.35, 0.06, 10, '#8a4a8c');
    vine(q, [[X(8.85), 1.1, 0.12], [X(8.8), 2.4, 0.1], [X(8.7), 3.5, 0.14], [X(8.0), 3.8, 0.2], [X(6.9), 3.9, 0.2]], { seed: 6, from: 0.35, n: 17, yaw: 0, grapes: 4 }); // prettier-ignore
    vine(q, [[X(14.0), 1.1, 0.14], [X(13.9), 2.7, 0.1], [X(13.2), 3.75, 0.18], [X(11.2), 3.85, 0.2]], { seed: 9, from: 0.3, n: 17, yaw: 0, grapes: 4 }); // prettier-ignore
  });
  // on its edge, over your head
  parapet(out, [[1.75, 6.5], [5.42, 6.5], [5.42, 8.9]], Y.c, 0.5, 0.34, { seed: 21 }); // prettier-ignore
  parapet(out, [[5.42, 10.7], [5.42, 12.3]], Y.c, 0.5, 0.34, { seed: 22 }); // prettier-ignore
}
/** what one sees behind the arch of the stand */
function stall(q) {
  inside(q, -N.w / 2 - 0.15, N.w / 2 + 0.15, N.h + 0.1, N.d, '#f2a978', { floor: '#d98d66' });
  for (const [y, s] of [[1.25, 'tbtotb'], [1.72, 'otvbto']]) shelf(q, -N.w / 2, N.w / 2, y, -N.d + 0.02, 0.22), goods(q, -N.w / 2 + 0.08, N.w / 2 - 0.05, y, -N.d + 0.14, s, { seed: y * 9 }); // prettier-ignore
  counter(q, -N.w / 2 + 0.1, N.w / 2 - 0.1, -0.5, 0, 0.92, C.teal, C.lime);
  glassLamp(q, 0.45, N.h - 0.2, -0.6, 0.13, ['#4fc0bc', '#ffb347', '#e8485a'], 0.05);
}
/** the house on the upper terrace: two floors, a balcony of iron, the rock grows behind it */
export const HOUSE = { x: -5.1, z: 14.2, w: 5.2, h: 5.7, d: 3 };
export function house(out) {
  const { x, z, w, h, d } = HOUSE;
  out.in(x, Y.c, z, PI, (q) => {
    const D = [-0.2, 0, 1.0, 2.2, 0.6],
      A = [-2.15, 0.85, -1.15, 2.1, 0.5],
      B = [1.5, 0.95, 2.15, 1.9, 0.32],
      E = [-1.9, 2.95, -0.9, 5.05, 0.5],
      F = [-0.35, 2.95, 0.65, 5.05, 0.5],
      G = [1.45, 3.45, 2.2, 4.75, 0.37],
      H = [D, A, B, E, F, G];
    shell(q, w, h, d, { c: C.stone, side: tone(C.stone, -0.05), top: C.floor, holes: H, depth: 0.2, inner: C.stone2, parapet: 0, s: 'stone' }); // prettier-ignore
    blocks(q, -w / 2, 0, w / 2, h, H, { seed: 13 });
    for (const s of [-1, 1]) q.in((s * w) / 2, 0, -d / 2, (s * PI) / 2, (f) => blocks(f, -d / 2, 0, d / 2, h, [], { seed: 15 + s, much: 0.5 })); // prettier-ignore
    surround(q, D, 0.18, FRAME, { d: 0.05, key: 1 });
    doorIn(q, D, { n: 2, c: C.teal, glazed: 0.35, depth: 0.2, glow: LAMP, panels: 2 });
    for (const [k, o] of [[A, { shutters: C.teal }], [B, {}], [G, { shutters: C.teal }]]) windowIn(q, k, { t: 0.13, stone: FRAME, depth: 0.2, c: C.teal, glow: LAMP, key: 1, ...o }); // prettier-ignore
    for (const k of [E, F]) surround(q, k, 0.14, FRAME, { d: 0.05, key: 1 }), doorIn(q, k, { n: 2, c: C.teal, glazed: 0.65, depth: 0.2, glow: LAMP }); // prettier-ignore
    sign(q, 'otel', 0.42, 2.42 + 0.02, 0.06, 1.9, { board: C.wood2, t: 0.04, edge: 0.03 });
    balcony(q, -2.4, 1.05, 2.92, { d: 0.95, stone: tone(C.stone, 0.2), c: C.iron, rings: 1 });
    cornice(q, -w / 2, w / 2, 2.72, { teeth: 0 });
    cornice(q, -w / 2, w / 2, h);
    q.in(0, h, 0, 0, (g) => parapet(g, [[-w / 2 + 0.2, -0.2], [w / 2 - 0.2, -0.2]], 0, 0.45, 0.32, { seed: 31 })); // prettier-ignore
    kilim(q, -1.75, 0.92, 0.95, 1.5, 0, 2.92 + 0.95, 2, { hang: 1 });
    brassLamp(q, 1.62, 2.55, 0.3, 0.13, 0.1);
    beam(q, [1.6, 2.55, 0], [1.64, 2.59, 0.34], C.iron, { m: 'thin' });
    vine(q, [[2.45, 0, 0.14], [2.4, 1.6, 0.1], [2.3, 2.6, 0.16], [2.35, 4.2, 0.1], [2.2, 5.4, 0.16], [0.6, 5.5, 0.18]], { seed: 12, from: 0.2, n: 24, yaw: 0, k: 0.22 }); // prettier-ignore
    jar(q, 1.75, 0, 0.35, 0.75, '#c8724a');
  });
}
/** arches along the south side of the arrival, a flat roof over them, the rock swells out behind */
export const ARCADE = { x0: 9.3, x1: 16.2, z: 12.6, h: 2.8 };
export function arcade(out) {
  const { x0, x1, z, h } = ARCADE,
    w = x1 - x0,
    d = 1.15;
  out.in((x0 + x1) / 2, Y.d, z, PI, (q) => {
    const L = [-2.3, 0, 2.3].map((x) => [x - 0.85, 0, x + 0.85, 2.3, 0.85]);
    front(q, w, 0, h, L, { seed: 17, depth: 0.3 });
    for (const [i, k] of L.entries()) {
      surround(q, k, 0.2, FRAME, { d: 0.05, key: 1 });
      q.in((k[0] + k[2]) / 2, 0, -0.3, 0, (g) => {
        inside(g, -0.95, 0.95, 2.6, d, ['#e8a878', '#f0b483', '#dda078'][i], { floor: '#d99a74' });
        if (i === 1) {
          doorIn(g, [-0.55, 0, 0.55, 2.05, 0.5], { n: 2, c: C.madder, glazed: 0.3, depth: d - 0.06, glow: LAMP });
          sign(g, 'acik', 0.27, 1.45, -d + 0.13, 0.32);
          glassLamp(g, 0, 2.4, -0.4, 0.15, ['#ffb347', '#4fc0bc', '#e8485a'], 0.05);
        } else if (i === 0) {
          for (const y of [0.55, 1.05, 1.55]) shelf(g, -0.85, 0.85, y, -d + 0.02, 0.3, '#a85c3e');
          for (let j = 0; j < 15; j++) lit.ball(g, -0.7 + (j % 5) * 0.35, 0.55 + ((j / 5) | 0) * 0.5 + 0.1, -d + 0.34, 0.11, [C.saffron, '#e8503c', C.vine2, '#ef8a35'][(j * 3) % 4]); // prettier-ignore
          brassLamp(g, 0, 2.4, -0.4, 0.13, 0.05);
        } else {
          copper(g, -0.8, 0.8, 1.95, -d + 0.05);
          shelf(g, -0.85, 0.85, 1.0, -d + 0.02, 0.3, '#a85c3e');
          goods(g, -0.75, 0.75, 1.0, -d + 0.16, 'jsjvjs', { seed: 5 });
          brassLamp(g, 0, 2.4, -0.4, 0.13, 0.05);
        }
      });
    }
    sign(q, 'hosgeldiniz', 0, 2.62, 0.055, 1.3);
    for (const [i, x] of [-1.15, 1.15].entries()) q.in(x, 2.35, 0.03, 0, (g) => flat(g, [[0, 0.2], [0.17, 0], [0, -0.2], [-0.17, 0]], 0.01, i ? C.sea : C.madder)); // prettier-ignore
    cornice(q, -w / 2, w / 2, h);
    // solid: one wall in the depth of the arches, piers between them
    q.hardBox([0, h / 2, -d - 1.15], [w, h, 2.3], { s: 'stone' });
    let a = -w / 2;
    for (const k of [...L, [w / 2]]) q.hardBox([(a + k[0]) / 2, h / 2, -d / 2], [k[0] - a, h, d], { s: 'stone' }), (a = k[2]); // prettier-ignore
    q.hardBox([0, (h + 2.3) / 2, -d / 2], [w, h - 2.3, d], { s: 'stone' });
    q.poly([[-w / 2, h, 0], [w / 2, h, 0], [w / 2, h, -3.4], [-w / 2, h, -3.4]], { m: 'ground', c: C.floor, s: null }); // prettier-ignore
    for (const s of [-1, 1]) q.poly([[(s * w) / 2, 0, 0], [(s * w) / 2, 0, -3.4], [(s * w) / 2, h, -3.4], [(s * w) / 2, h, 0]].slice()[s > 0 ? 'slice' : 'reverse'](), { m: 'wall', c: tone(C.stone, -0.05), s: null }); // prettier-ignore
    q.in(0, h, 0, 0, (g) => parapet(g, [[-w / 2 + 0.1, -0.2], [-1.75, -0.2]], 0, 0.45, 0.32, { seed: 33 })); // prettier-ignore
    q.in(0, h, 0, 0, (g) => parapet(g, [[1.75, -0.2], [w / 2 - 0.1, -0.2]], 0, 0.45, 0.32, { seed: 34 })); // prettier-ignore
  });
}
export { alongLine };
