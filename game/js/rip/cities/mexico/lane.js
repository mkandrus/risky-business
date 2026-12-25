// The small lane behind the ice cream shop. It joins both streets, so nobody runs into a dead end. A large painted wall, a long low wall with
// bougainvillea, washing overhead, a trough of plants one jumps over. In the measures of the whole place.
import { HUE, beam, flat, rect, disc, washing, tone } from '../kit/draw.js';
import { shell, surround, windowIn, doorIn, bands, awning } from '../kit/build.js';
import { kerb } from '../kit/ground.js';
import { bench, bush, pot, planter, crate } from '../kit/things.js';
import { C } from './look.js';
import { base, box, cornice, grip, vine } from './houses.js';
import { sign } from './signs.js';
import { flags } from './park.js';
const { PI } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
export const LANE = {
  /** west: a workshop for bicycles, its shutter half up */
  nw2(out, [w, h, d]) {
    const gate = [-2.6, 0, 0.2, 2.5],
      win = [1.5, 0.95, 2.7, 2.4],
      up = [-2.2, 0.4, 2.6].map((x) => [x - 0.42, 3.35, x + 0.42, 4.75]);
    shell(out, w, h, d, { c: C.yellow, side: tone(C.yellow, -0.1), holes: [gate, win, ...up], parapet: 0.5, cap: C.stone }); // prettier-ignore
    base(out, w, 0.6, '#a8604f', [[-2.72, 0.32]]);
    surround(out, gate, 0.12, C.stone);
    grip(out, gate);
    flat(out, rect(...gate), -0.13, '#5f86b8', { m: 'wall' });
    for (let y = 0.2; y < 2.5; y += 0.2) beam(out, [gate[0], y, -0.13], [gate[2], y + 0.03, -0.1], '#4a6f9f');
    windowIn(out, win, { stone: C.stone, dark: '#5a5480', curtain: HUE.cream });
    up.forEach((q, i) => (windowIn(out, q, { stone: C.stone, t: 0.1, dark: '#5a5480', curtain: i % 2 ? 0 : HUE.cream }), i || box(out, (q[0] + q[2]) / 2, 3.36, 0.13, 0.8, HUE.red))); // prettier-ignore
    cornice(out, w, h, C.stone);
  },
  /** east: somebody's house, white over blue */
  ne2(out, [w, h, d]) {
    const door = [-0.55, 0, 0.55, 2.5, 0.3],
      low = [[-2.9, 0.95, -1.8, 2.4], [1.8, 0.95, 2.9, 2.4]], // prettier-ignore
      up = [-2.35, 0, 2.35].map((x) => [x - 0.45, 3.75, x + 0.45, 5.4]);
    shell(out, w, h, d, { c: C.cream, side: tone(C.cream, -0.1), holes: [door, ...low, ...up], parapet: 0.5, cap: C.teal }); // prettier-ignore
    base(out, w, 0.7, C.teal, [[-0.7, 0.7]]);
    surround(out, door, 0.13, C.teal);
    doorIn(out, door, { c: '#e2a03e', glazed: 0, panels: 3, glow: '#ffd890' });
    for (const q of low) windowIn(out, q, { stone: C.teal, dark: '#5a5480', curtain: HUE.cream }), grip(out, q);
    up.forEach((q, i) => (windowIn(out, q, { stone: C.teal, t: 0.1, dark: '#5a5480', curtain: i % 2 ? HUE.cream : 0 }), box(out, (q[0] + q[2]) / 2, 3.76, 0.13, 0.8, i % 2 ? HUE.pink : HUE.red))); // prettier-ignore
    cornice(out, w, h, C.stone);
  },
  /** the end: a garden wall, one floor high, somebody's door in it */
  fondo(out, [w, h, d]) {
    const door = [2.3, 0, 3.4, 2.4];
    shell(out, w, h, d, { c: C.coral, side: tone(C.coral, -0.1), holes: [door], parapet: 0, top: '#c98a72' });
    base(out, w, 0.52, C.lava, [[2.18, 3.52]]);
    surround(out, door, 0.12, C.stone);
    doorIn(out, door, { c: C.green2, glazed: 0, panels: 3, glow: '#ffd890' });
    bands(out, -w / 2, w / 2, [[h - 0.1, 0.12, 0.12, C.stone]]);
    vine(out, [[[-5.6, 0.1], [-5.5, 1.4], [-5.1, 2.5], [-4.2, 3.1], [-3.0, 3.3], [-1.9, 3.2]], [[-5.2, 2.4], [-5.9, 3.1]]], 8, { r: 0.34 }); // prettier-ignore
    // clay suns on the wall
    for (const [x, y, r, k] of [[-0.6, 2.1, 0.24, 0], [0.15, 1.75, 0.17, 1], [0.8, 2.2, 0.2, 2]]) flat(out, disc(x, y, r, 16), 0.02, [HUE.butter, '#59bdbb', HUE.cream][k]), flat(out, disc(x, y, r * 0.62, 14), 0.024, ['#e2843e', HUE.cream, '#3f6fc0'][k]), flat(out, disc(x, y, r * 0.3, 10), 0.028, [HUE.butter, '#e2843e', HUE.cream][k]); // prettier-ignore
    awning(out, 1.95, 3.75, 2.86, 0.3, 0.8, [HUE.cream, HUE.pink], { w: 0.36, v: 0.14, bar: 1 });
  },
};
export function lane(out) {
  // flags across the whole lane, kerbs where the streets come in
  flags(out, -7.2, -25.4, 7.2, -21.3, 1, { w: 0.8, l: 0.68, cs: [C.walk, C.walk2, C.stone, C.walk], joint: C.walk2, seed: 21, gap: 0.03 }); // prettier-ignore
  for (const s of [-1, 1]) kerb(out, [[s * 3.1, -21.25], [s * 5.95, -21.25]], 0.05, 0.12, C.stone2, { s: null }); // prettier-ignore
  // the painted wall on the back of the corner house
  out.in(0, 0, -21.41, PI, (o) => {
    beam(o, [-3, 0, -0.02], [3, 0.55, 0.05], C.teal, { skip: 'z' });
    sign(o, 'mural', 0, 2.0, 0.012, 5.4);
    for (const x of [-1.6, 1.6]) pool2(o, x);
  });
  // a trough one jumps over, benches, crates, pots
  const y = pot(out, 0.2, -23.5, { square: [0.56, 1.7], h: 0.62, c: C.teal });
  for (let i = 0; i < 4; i++) bush(out, 0.2, y + 0.06, -24.1 + i * 0.4, 0.2, { bloom: [HUE.red, '#ffffff'][i % 2], c: i % 2 ? C.leaf : C.leaf2 }); // prettier-ignore
  bench(out, -1.5, -24.85, 0, { w: 1.7, c: C.green2 });
  crate(out, -6.3, -24.5, 0.9, 0.7, 1.2, { c: '#c98a4c' });
  planter(out, 5.3, -24.95, 1.1, 'geranium');
  bush(out, 6.35, pot(out, 6.35, -24.7, { r: 0.26, h: 0.45, c: '#3f6fc0' }) + 0.26, -24.7, 0.34, { c: C.leaf, bloom: HUE.pink, hard: 1 }); // prettier-ignore
  washing(out, [-3.0, 4.6, -21.5], [-1.2, 4.3, -25.1], 'tshk', [HUE.cream, '#5f86d0', HUE.pink, HUE.butter]);
}
/** a lamp over the painted wall */
const pool2 = (o, x) => {
  o.rod([x, 3.42, 0], [x, 3.52, 0.4], 0.018, W(C.iron, { seg: 5 }));
  o.lathe([x, 3.38, 0.4], [[0.13, 0], [0.05, 0.12], [0, 0.13]], W(C.iron, { seg: 10 })); // prettier-ignore
};
