// Pieces of ours in the café quarter: what a ball can land in, ring, or be eaten by. His files stay as they came
import { piece } from '../../cities/kit/build.js';
import { awning } from '../../cities/kit/build.js';
import { HUE, floorOn, rect, flat, disc, tone } from '../../cities/kit/draw.js';
import { pot, bush } from '../../cities/kit/things.js';
import { G, BASIN } from '../../cities/mexico/plan.js';
const { sin, cos, asin, PI } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  M = (c, o) => ({ m: 'metal', c, s: null, ...o });
/** something open on top that a ball can stay in: walls, floor, and its shape. y: the floor's height, h: how deep */
const vessel = (out, x, y, z, r, h, s, c, o = {}) => {
  const k = o.belly || 1;
  out.lathe(
    [x, y, z],
    [
      [r * 0.8, 0],
      [(r + 0.025) * k, h * 0.45],
      [r + 0.035, h],
      [r, h + 0.015],
      [r - 0.01, h],
      [r - 0.02, 0.03],
      [0, 0.02],
    ],
    W(c, { seg: 16 }),
  );
  out.hard({ t: 'cup', c: out.P(x, y + h / 2, z), r, h: h / 2 }, { s });
};
const at = (id, draw) => piece(id, [0, 0, 0], 0, draw);

/** the grates in the water: at the far end of each of its four stretches, the way the water runs */
const drains = at('mx drains', (out) => {
  const gap = asin(0.95 / 3.47);
  for (const k of [0, 1, 2, 3]) {
    const end = ((k + 1) * PI) / 2 - gap - 0.03;
    for (let i = 0; i < 3; i++) {
      const a = end - 0.05 - i * 0.09;
      out.in(cos(a) * 3.47, 0, sin(a) * 3.47, -a, (o) => {
        o.box([0, 0.268, 0], [0.7, 0.016, 0.3], M('#2a2744'));
        for (let j = -3; j <= 3; j++) o.box([j * 0.095, 0.282, 0], [0.028, 0.016, 0.3], M('#c9cfe0'));
        o.hardBox([0, 0.272, 0], [0.7, 0.03, 0.3], { s: 'drain' });
      });
    }
  }
});

/** the bus: its roof and its open door are places of their own */
const bus = at('mx bus', (out) => {
  const [x, , z] = G.bus.at;
  // his bus stands turned round: its door looks north, 1.36 m east of its middle
  out.hardBox([x - 0.37, 2.565, z], [5.6, 0.03, 1.96], { s: 'bus.roof' });
  out.hardBox([x + 1.36, 1.35, z - 1.02], [0.94, 1.72, 0.04], { s: 'bus.door' });
});

/** what the sweet potato cart eats with: its open drawer and the top of its chimney */
const camotes = piece('mx camotes', G.camotes.at, G.camotes.rot, (out) => {
  out.hardBox([-0.08, 0.93, 0.46], [0.68, 0.025, 0.3], { s: 'drawer' });
  vessel(out, 0.36, 1.98, -0.05, 0.11, 0.14, 'chimney', '#6f7f9f');
  out.hardBox([0.36, 1.985, -0.05], [0.14, 0.012, 0.14], { s: 'chimney' });
});

/** an awning over the bakery's window, which it did not have */
const bakery = piece('mx bakery', G.pan.at, G.pan.rot, (out) => {
  awning(out, -2.55, 0.95, 3.0, 0.45, 1.05, [HUE.pink, HUE.cream], { w: 0.35, v: 0.14 });
  out.hard({ t: 'cyl', c: out.P(1.72, 2.44, 0.16), r: 0.13, h: 0.13 }, { s: 'bakerybell' });
});

/** a brass bell under the lip of the ice cream shop's canopy */
const bell = at('mx bell', (out) => {
  const [x, y, z] = [0, 2.82, -10.62];
  out.rod([x, 3.2, z], [x, y + 0.17, z], 0.012, M('#3a3560'));
  out.lathe(
    [x, y - 0.16, z],
    [
      [0.19, 0],
      [0.15, 0.06],
      [0.11, 0.2],
      [0.06, 0.3],
      [0, 0.33],
    ],
    M('#e2b04a', { seg: 16 }),
  );
  out.ball([x, y - 0.18, z], 0.045, M('#c98a34', { seg: 8, rings: 6 }));
  out.hard({ t: 'cyl', c: out.P(x, y, z), r: 0.16, h: 0.16 }, { s: 'nevbell' });
});

/** the parasol by the tables, as cloth a ball sinks into */
const parasol = at('mx parasol', (out) => {
  const [x, z] = [9.3, 0.3],
    n = 8,
    v = [[x, 2.72, z]],
    ix = [];
  for (let i = 0; i < n; i++) v.push([x + cos((i / n) * 2 * PI) * 1.15, 2.215, z + sin((i / n) * 2 * PI) * 1.15]);
  for (let i = 0; i < n; i++) ix.push(0, 1 + ((i + 1) % n), 1 + i, 0, 1 + i, 1 + ((i + 1) % n));
  out.skin(v, ix, { m: 'cloth', s: 'parasol', d: 1 });
});

/** the waiter's tub for dirty cups, on a stool of its own */
const tub = at('mx tub', (out) => {
  const [x, z] = [10.35, -2.15];
  out.box([x, 0.34, z], [0.42, 0.68, 0.42], W('#8a4738'));
  out.box([x, 0.7, z], [0.6, 0.05, 0.6], W('#b9703f'));
  out.hardBox([x, 0.36, z], [0.5, 0.72, 0.5], { s: 'wood' });
  vessel(out, x, 0.73, z, 0.27, 0.22, 'tub', '#5f86b8');
  for (const [a, b, c] of [
    [0.08, 0.05, HUE.cream],
    [-0.09, -0.06, '#a8573c'],
  ])
    out.lathe(
      [x + a, 0.76, z + b],
      [
        [0.03, 0],
        [0.045, 0.07],
        [0, 0.06],
      ],
      W(c, { seg: 8 }),
    );
});

/** a small flowerpot on a bracket, with nothing planted in it yet: something awkward to land in */
const flowerpot = at('mx flowerpot', (out) => {
  const [x, y, z] = [-4.34, 1.75, 17.3];
  out.rod([-4.6, y - 0.02, z], [x, y - 0.02, z], 0.016, M('#3a3560'));
  out.rod([-4.6, y - 0.3, z], [x, y - 0.02, z], 0.012, M('#3a3560'));
  vessel(out, x, y, z, 0.13, 0.18, 'flowerpot', '#c4673f');
});

/** the courtyard: a great clay jar, the frog that spouts, and the axolotl's water */
const patio = at('mx patio', (out) => {
  vessel(out, -21.35, 0, 2.3, 0.27, 0.78, 'olla', '#a8573c', { belly: 1.3 });
  out.hard({ t: 'cyl', c: out.P(BASIN.x - 0.2, 0.85, BASIN.z - 0.68), r: 0.15, h: 0.11 }, { s: 'frog' });
  out.hardBox([BASIN.x, 0.408, BASIN.z], [1.52, 0.012, 1.22], { s: 'axo' });
});

/** the middle door of the café is open: what flies in over the counter stays in. And the drain in the courtyard's floor */
const holes = at('mx holes', (out) => {
  out.hardBox([11.18, 1.95, 0], [0.04, 1.7, 1.96], { s: 'counter' });
  const [x, z] = [-19.3, 1.6];
  out.box([x, 0.011, z], [0.62, 0.022, 0.62], M('#2a2744'));
  for (let j = -3; j <= 3; j++) out.box([x + j * 0.082, 0.025, z], [0.026, 0.008, 0.58], M('#c9cfe0'));
  out.hardBox([x, 0.018, z], [0.62, 0.036, 0.62], { s: 'coladera' });
});

/** the lane: a wash tub, the painted wall, the top of the garden wall, the dark under the shutter */
const lane = at('mx lane', (out) => {
  out.hardBox([0, 2.05, -21.425], [5.4, 2.4, 0.03], { s: 'mural' });
  out.hardBox([0, 3.42, -26.7], [13.8, 0.03, 2.9], { s: 'garden' });
  vessel(out, -3.0, 0, -24.3, 0.33, 0.52, 'washtub', '#8fa0b8');
  out.box([-3.0, 0.5, -24.3], [0.8, 0.025, 0.07], W('#b9703f', { s: null }));
});
const shutter = piece('mx shutter', G.nw2.at, G.nw2.rot, (out) => {
  flat(out, rect(-2.3, 0, -0.1, 0.3), 0.012, '#141228');
  for (const x of [-2.33, -0.07]) out.box([x, 0.16, 0.03], [0.07, 0.32, 0.05], W('#4a6f9f'));
  out.box([-1.2, 0.335, 0.035], [2.33, 0.07, 0.07], W('#7f9fcf'));
  out.hardBox([-1.2, 0.15, 0.022], [2.2, 0.3, 0.025], { s: 'gap' });
});

/** the last square of the hopscotch, called the sky */
const cielo = at('mx cielo', (out) => {
  floorOn(out, rect(1.3, 10.12, 1.9, 10.42), '#c8d8ff', 0.02);
  out.hardBox([1.6, 0.012, 10.27], [0.62, 0.024, 0.32], { s: 'cielo' });
});

export const items = [drains, bus, camotes, bakery, bell, parasol, tub, flowerpot, patio, lane, shutter, cielo, holes];
