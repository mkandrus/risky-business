// Pieces of ours in the mall: what a ball can land in, ring, or be kept by. His files stay as they came. +z of a shop's piece is the hall
import { piece } from '../../cities/kit/build.js';
import { HUE, floorOn, disc, rect } from '../../cities/kit/draw.js';
import { G } from '../../cities/orem/plan.js';
const { sin, cos, PI } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  M = (c, o) => ({ m: 'metal', c, s: null, ...o });
/** something open on top that a ball can stay in: walls, floor, and its shape. y: the floor's height, h: how deep */
const vessel = (out, x, y, z, r, h, s, c, m = W) => {
  out.lathe(
    [x, y, z],
    [
      [r * 0.82, 0],
      [r + 0.025, h * 0.45],
      [r + 0.035, h],
      [r, h + 0.015],
      [r - 0.01, h],
      [r - 0.02, 0.03],
      [0, 0.02],
    ],
    m(c, { seg: 16 }),
  );
  out.hard({ t: 'cup', c: out.P(x, y + h / 2, z), r, h: h / 2 }, { s });
};
const at = (id, draw) => piece(id, [0, 0, 0], 0, draw);
const cyl = (out, p, r, h, s) => out.hard({ t: 'cyl', c: out.P(...p), r, h }, { s });

/** the machine stands proud: a striped rug like a target round its foot, and a gumball the size of a head on a post behind it */
const proud = at('or proud', (out) => {
  const [x, z] = [3.1, 12.3];
  for (const [r, c, y] of [[0.55, '#e8447a', 0.03], [0.42, '#fff1d6', 0.038], [0.3, '#e8447a', 0.046]]) floorOn(out, disc(x, z, r, 24), c, y); // prettier-ignore
  out.rod([3.45, 0, z], [3.45, 2.3, z], 0.035, W('#3a2f5f'));
  out.ball([3.3, 2.55, z], 0.27, W('#e8447a', { seg: 18, rings: 12 }));
  out.ball([3.14, 2.66, z - 0.1], 0.06, { m: 'glow', c: '#fff6e8', s: null, seg: 8, rings: 6 });
  cyl(out, [3.3, 2.55, z], 0.27, 0.27, 'gumsign');
});

/** one leaf of the doors stands open on the snow, and sleigh bells hang over all four */
const entrance = at('or entrance', (out) => {
  out.hardBox([-0.575, 1.15, 16.9], [1.08, 2.3, 0.03], { s: 'cardoor' });
  out.span([-1.11, 0.02, 16.93], [-0.04, 2.3, 16.935], { m: 'glow', c: '#c4d6f6', s: null });
  out.span([-1.11, 0.02, 16.923], [-0.04, 0.55, 16.928], { m: 'glow', c: '#f4f8ff', s: null });
  for (let i = 0; i < 24; i++) out.box([-1.05 + ((i * 0.41) % 0.98), 0.2 + ((i * 0.67) % 1.9), 16.915], [0.022, 0.022, 0.006], { m: 'glow', c: '#ffffff', s: null }); // prettier-ignore
  out.span([-0.62, 0.02, 16.62], [-0.04, 0.03, 16.95], W('#eef4ff'));
  out.rod([-0.7, 3.12, 16.75], [0.7, 3.12, 16.75], 0.02, M('#5f4660'));
  for (const x of [-0.45, 0, 0.45]) {
    out.ball([x, 2.99, 16.75], 0.12, M('#e8b84a', { seg: 14, rings: 10 }));
    out.box([x, 2.885, 16.75], [0.15, 0.012, 0.02], M('#5f4660'));
  }
  out.hardBox([0, 3.0, 16.75], [1.2, 0.26, 0.24], { s: 'doorbells' });
});

/** a galvanised bucket by the coats, for mittens that have lost their other one */
const mittens = at('or mittens', (out) => {
  vessel(out, -3.0, 0, 15.6, 0.22, 0.8, 'mittenbin', '#9fb0c8', M);
  for (const [a, b, c] of [[0.1, 0.06, HUE.red], [-0.1, -0.04, HUE.sky]]) out.box([-3.0 + a, 0.08, 15.6 + b], [0.09, 0.05, 0.14], W(c, { yaw: a * 9 })); // prettier-ignore
});

/** the cleaner's cart: a mop, bottles, and a big black bag that stands open. It goes out to the bins at the end of the shift */
const cart = at('or cart', (out) => {
  const [x, z] = [-6.3, 6.4];
  out.box([x + 0.3, 0.14, z], [0.95, 0.07, 0.55], W('#ffc24a'));
  for (const a of [-0.1, 0.7]) for (const b of [-0.23, 0.23]) out.ball([x + a, 0.06, z + b], 0.06, W('#2a2744', { seg: 8, rings: 6 })); // prettier-ignore
  vessel(out, x, 0.18, z, 0.3, 0.78, 'cartbag', '#38325a');
  out.box([x + 0.62, 0.42, z], [0.3, 0.5, 0.42], W('#e8a02f'));
  out.hardBox([x + 0.62, 0.42, z], [0.3, 0.5, 0.42], { s: 'wood' });
  out.rod([x + 0.62, 0.6, z + 0.12], [x + 0.9, 1.5, z + 0.12], 0.018, W('#c98a5a'));
  for (const [b, c] of [[-0.12, HUE.mint], [0.02, HUE.pink]]) out.rod([x + 0.55, 0.67, z + b], [x + 0.55, 0.85, z + b], 0.04, W(c)); // prettier-ignore
});

/** shapes for things of his that a ball should know by name */
const named = at('or named', (out) => {
  for (const z of [5.0, 5.4, 5.8]) cyl(out, [-8.35, 1.08, z], 0.2, 0.2, 'gumballs');
  cyl(out, [6.55, 1.18, -5.1], 0.42, 0.16, 'bison');
  cyl(out, [7.1, 3.14, 5.4], 0.55, 0.5, 'pretzel');
  // the panes of the skylights over the stream
  out.hardBox([-18.7, 5.77, -0.4], [3.36, 0.04, 4.76], { s: 'skylight' });
  out.hardBox([-18.7, 5.77, 3.9], [3.36, 0.04, 1.96], { s: 'skylight' });
});

/** open shop doors: what flies in stays in the shop. Same place and turn as the front */
const door = (id, a, b) =>
  piece('or door ' + id, G[id].at, G[id].rot, (out) => out.hardBox([(a + b) / 2, 1.17, 0.015], [b - a - 0.06, 2.3, 0.03], { s: 'shopdoor' })); // prettier-ignore
const doors = [door('tops', -0.1, 0.8), door('candles', 1.35, 2.35), door('violins', 1.35, 2.35), door('records', 1.15, 2.15)]; // prettier-ignore

/** the stream runs off through a grate at its south end */
const water = at('or water', (out) => {
  out.hardBox([-17.8, -0.145, 0.9], [2.9, 0.03, 8.8], { s: 'stream' });
  for (let i = -6; i <= 6; i++) out.box([-17.8 + i * 0.2, -0.08, 5.42], [0.06, 0.08, 0.12], M('#c9cfe0'));
  out.box([-17.8, -0.03, 5.42], [2.7, 0.03, 0.05], M('#2a2744'));
});

/** the fish shop keeps a bowl outside, with the lid off. Somebody lives in it */
const fish = at('or fish', (out) => {
  const [x, z] = [-3.12, -11.8];
  out.box([x, 0.42, z], [0.36, 0.84, 0.36], W('#2f5f9f'));
  out.hardBox([x, 0.42, z], [0.36, 0.84, 0.36], { s: 'wood' });
  vessel(out, x, 0.84, z, 0.15, 0.24, 'fishbowl', '#bfeaf0', (c, o) => ({ m: 'pane', c, s: null, two: 1, ...o }));
  out.drum([x, 0.87, z], 0.11, 0.02, { m: 'glow', c: '#7fc8e0', s: null, seg: 14 });
  out.ball([x + 0.03, 0.93, z + 0.02], 0.035, { m: 'glow', c: '#ff8a3a', s: null, seg: 8, rings: 6 });
  out.box([x - 0.02, 0.93, z + 0.02], [0.045, 0.04, 0.008], { m: 'glow', c: '#ff8a3a', s: null, roll: 0.7 });
});

/** a claw machine in the corner of the arcade. The lid has been off since the autumn */
const claw = at('or claw', (out) => {
  const [x, z] = [7.2, -11.9];
  out.box([x, 0.4, z], [0.84, 0.8, 0.84], W('#e8447a'));
  out.box([x - 0.425, 0.45, z], [0.01, 0.24, 0.3], W('#2a2744'));
  out.hardBox([x, 0.4, z], [0.84, 0.8, 0.84], { s: 'cabinet' });
  for (const a of [-0.4, 0.4]) for (const b of [-0.4, 0.4]) out.box([x + a, 1.18, z + b], [0.05, 0.76, 0.05], W('#ffd56b')); // prettier-ignore
  // low glass walls, open on top
  for (const [a, b, w, d] of [[-0.4, 0, 0.02, 0.8], [0.4, 0, 0.02, 0.8], [0, -0.4, 0.8, 0.02], [0, 0.4, 0.8, 0.02]]) out.hardBox([x + a, 0.96, z + b], [w, 0.32, d], { s: 'claw' }), out.box([x + a, 1.11, z + b], [w + 0.02, 0.025, d + 0.02], W('#fff1d6')); // prettier-ignore
  out.hardBox([x, 0.815, z], [0.78, 0.03, 0.78], { s: 'claw' });
  for (let i = 0; i < 7; i++) out.ball([x + sin(i * 2.4) * 0.25, 0.86, z + cos(i * 2.4) * 0.25], 0.07, W([HUE.mint, HUE.butter, HUE.lilac, HUE.sky][i % 4], { seg: 10, rings: 7 })); // prettier-ignore
  out.rod([x, 1.95, z], [x, 1.5, z], 0.012, M('#c9cfe0'));
  for (let i = 0; i < 3; i++) out.rod([x, 1.5, z], [x + sin(i * 2.1) * 0.1, 1.36, z + cos(i * 2.1) * 0.1], 0.014, M('#c9cfe0')); // prettier-ignore
  out.box([x, 1.98, z], [0.86, 0.06, 0.1], W('#ffd56b'));
});

/** a square of soft sand at the dig, roped off */
const dig = at('or dig', (out) => {
  const [x, z] = [4.6, -18.9];
  floorOn(out, rect(x - 0.65, z - 0.65, x + 0.65, z + 0.65), '#c9824a', 0.152);
  for (let i = 0; i < 30; i++) out.ball([x + sin(i * 7.3) * 0.55, 0.15, z + cos(i * 3.1) * 0.55], 0.035, W(i % 2 ? '#e8a868' : '#b87040', { seg: 6, rings: 4 })); // prettier-ignore
  for (const a of [-0.68, 0.68]) for (const b of [-0.68, 0.68]) out.rod([x + a, 0.14, z + b], [x + a, 0.42, z + b], 0.018, W('#e8443f')); // prettier-ignore
  out.hardBox([x, 0.148, z], [1.3, 0.024, 1.3], { s: 'dig' });
});

/** the door of the tree house, up at the height of its deck */
const treedoor = at('or treedoor', (out) => out.hardBox([-3.0, 3.14, -19.945], [0.74, 0.86, 0.04], { s: 'treedoor' }));

/** the photo booth gets its curtain, half a hand from shut */
const booth = piece('or booth', G.booth.at, G.booth.rot, (out) => {
  for (let i = 0; i < 9; i++) out.rod([-0.14 + i * 0.12, 0.28, 0.56 + (i % 2) * 0.035], [-0.14 + i * 0.12, 1.82, 0.56], 0.062, { m: 'cloth', c: i % 2 ? '#d8305f' : '#e8447a', s: null, seg: 6 }); // prettier-ignore
  out.hardBox([0.34, 1.05, 0.58], [1.1, 1.56, 0.07], { s: 'curtain' });
});

/** the two round holes where trays go, and the sugar tub on the pretzel counter */
const trays = piece('or trays', [12.35, 0, -4.15], 90, (out) => {
  for (const s of [-1, 1]) out.hardBox([s * 0.27, 0.8, 0.278], [0.32, 0.32, 0.02], { s: 'trayhole' });
});
const sugar = piece('or sugar', G.pretzel.at, G.pretzel.rot, (out) => {
  vessel(out, 0.3, 1.02, 0.82, 0.17, 0.26, 'cinnamon', '#c9834a', M);
});
const cocoa = piece('or cocoa', G.cocoa.at, G.cocoa.rot, (out) => {
  vessel(out, 0.62, 0.98, 0.34, 0.17, 0.3, 'cocoapot', '#c9c3ea', M);
  out.drum([0.62, 1.02, 0.34], 0.14, 0.02, { m: 'glow', c: '#7a3f2f', s: null, seg: 14 });
});

/** coins everybody has wished on, over the whole of the old basin */
const coins = at('or coins', (out) => {
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * PI * 0.9 + 0.15,
      r = 0.35 + ((i * 7) % 5) * 0.11;
    floorOn(out, disc(12.1 - sin(a) * r, 5.7 + cos(a) * r, 0.035, 8), i % 3 ? '#ffd56b' : '#f1ecfb', 0.548);
  }
  out.hard({ t: 'cyl', c: out.P(12.1, 0.546, 5.7), r: 0.9, h: 0.012 }, { s: 'wishes' });
});

export const items = [proud, entrance, mittens, cart, named, ...doors, water, fish, claw, dig, treedoor, booth, trays, sugar, cocoa, coins]; // prettier-ignore
