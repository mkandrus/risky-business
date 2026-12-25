// Pieces of ours in the cave hotels: what a ball can land in, ring, or be eaten by. His files stay as they came
import { piece } from '../../cities/kit/build.js';
import { flat, disc, rect, floorOn, tone } from '../../cities/kit/draw.js';
import { kilim } from '../../cities/anatolia/wool.js';
import { moored, hanging } from '../../cities/anatolia/balloon.js';
import { C } from '../../cities/anatolia/look.js';
import * as P from '../../cities/anatolia/plan.js';
const { sin, cos, PI, abs } = Math,
  { Y, G, HANG, POT, ROOM_IN: I } = P,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  M = (c, o) => ({ m: 'metal', c, s: null, ...o }),
  at = (id, draw) => piece(id, [0, 0, 0], 0, draw);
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
    W(c, { seg: 18 }),
  );
  out.hard({ t: 'cup', c: out.P(x, y + h / 2, z), r, h: h / 2 }, { s });
};
/** his balloon, with a round basket one can see into instead of the closed one */
const openBasket = (draw, s) => (out) => {
  const box = out.box,
    hard = out.hardBox,
    basket = (c) => c[1] < 1.12 && abs(c[0]) < 1;
  out.box = (c, ...a) => basket(c) || box.call(out, c, ...a);
  out.hardBox = (c, ...a) => basket(c) || hard.call(out, c, ...a);
  draw(out);
  out.box = box;
  out.hardBox = hard;
  vessel(out, 0, 0, 0, 0.7, 1.0, s, '#c07a42');
  for (const h of [0.2, 0.45, 0.7])
    out.lathe(
      [0, h, 0],
      [
        [0.735, 0],
        [0.755, 0.05],
        [0.735, 0.1],
      ],
      W('#a5603f', { seg: 18 }),
    );
};
const balloons = [
  piece('balloon', G.balloon.at, G.balloon.rot, openBasket(moored, 'basket')),
  piece('hanging balloon', [HANG.x, HANG.y, HANG.z], 0, openBasket(hanging, 'skybasket')),
];
/** the valley: nothing to see, his drawing is already there. Under the whole town, above his drawn floor: whatever gets down here has left it */
const valley = at('an valley', (out) => out.hardBox([0, -7.2, 0], [76, 0.4, 70], { s: 'valley' }));
/** carpets hung out to air: big soft catchers. One before the drop at the arrival, one at the garden's edge */
const carpets = at('an carpets', (out) => {
  for (const [x, y, z, turn, w, k] of [
    [17.42, Y.d, -1.1, -PI / 2, 2.0, 1],
    [-10.4, Y.g, -13.75, 0, 2.2, 3],
    [-7.25, Y.b, 9.5, PI / 2, 1.9, 0],
  ])
    out.in(x, y, z, turn, (q) => {
      for (const s of [-1, 1]) {
        q.box([s * (w / 2 + 0.07), 1.05, 0], [0.08, 2.1, 0.08], W(C.wood));
        q.hardBox([s * (w / 2 + 0.07), 1.05, 0], [0.09, 2.1, 0.09], { s: 'wood' });
      }
      q.box([0, 2.07, 0], [w + 0.3, 0.08, 0.09], W(C.wood2));
      kilim(q, 0, 0, w, 1.6, 0, 2.02, k, { hang: 1 });
      q.hardBox([0, 1.25, 0], [w, 1.5, 0.07], { s: 'carpet' });
    });
});
/** copper pans on a line of poles, high enough to ring */
const pans = at('an pans', (out) => {
  for (const [x, y, z, turn] of [
    [-4.3, Y.a, -6.3, 0],
    [12.4, Y.d, 13.6, PI],
  ])
    out.in(x, y, z, turn, (q) => {
      for (const s of [-1.05, 1.05]) {
        q.box([s, 1.45, 0], [0.09, 2.9, 0.09], W(C.wood));
        q.hardBox([s, 1.45, 0], [0.09, 2.9, 0.09], { s: 'wood' });
      }
      q.box([0, 2.9, 0], [2.3, 0.08, 0.08], W(C.wood2));
      for (const [u, r, d] of [
        [-0.6, 0.22, 0.45],
        [0.02, 0.29, 0.6],
        [0.62, 0.17, 0.36],
      ]) {
        const h = 2.86 - d;
        q.rod([u, 2.86, 0], [u, h + r, 0], 0.008, M('#3a3560'));
        flat(q, disc(u, h, r, 16), 0.035, '#d78a4a', { m: 'metal' });
        flat(q, disc(u, h, r * 0.7, 16), 0.04, '#e9a764', { m: 'metal' });
        q.in(u, 0, 0, PI, (b) => flat(b, disc(0, h, r, 16), 0.035, '#b8703c', { m: 'metal' }));
        q.hardBox([u, h, 0], [r * 1.8, r * 1.8, 0.07], { s: 'pan' });
      }
    });
});
/** the potter's row of jars that are not sold: three to land in, each with its own voice */
const jars = at('an jars', (out) => {
  vessel(out, -9.0, Y.g, -11.0, 0.34, 0.62, 'gongjar', '#a85a48', { belly: 1.25 });
  vessel(out, -7.8, Y.g, -11.35, 0.22, 0.95, 'belljar', '#c8724a', { belly: 1.15 });
  vessel(out, -8.45, Y.g, -12.0, 0.13, 0.42, 'glassjar', '#2f9aa0');
  out.hard({ t: 'cyl', c: out.P((POT.x0 + POT.x1) / 2 + 0.3, Y.g + 0.66, -7.75), r: 0.29, h: 0.05 }, { s: 'wheel' });
});
/** young fairy chimneys, a cap of darker stone on each: a ball leaves them at odd angles */
const cones = at('an cones', (out) => {
  for (const [x, y, z, k] of [
    [-15.6, Y.b, 3.3, 1],
    [4.7, Y.g, -12.3, 1.15],
    [10.3, Y.d, 12.2, 0.9],
    [-6.55, Y.a, -5.0, 0.6],
  ]) {
    out.lathe(
      [x, y, z],
      [
        [0.55 * k, 0],
        [0.34 * k, 0.7 * k],
        [0.2 * k, 1.45 * k],
      ],
      W('#e8b890', { seg: 10, s: 'chimney' }),
    );
    out.lathe(
      [x, y + 1.45 * k, z],
      [
        [0.2 * k, 0],
        [0.33 * k, 0.07 * k],
        [0, 0.52 * k],
      ],
      W('#b9705c', { seg: 10, s: 'chimney' }),
    );
  }
});
/** a roof of slats over the potter's bench. A thin ball can slip between two of them */
const pergola = at('an pergola', (out) => {
  const [x, y, z] = [-6.6, Y.g, -11.35];
  for (const a of [-0.85, 0.85])
    for (const b of [-0.55, 0.55]) {
      out.box([x + a, y + 1.0, z + b], [0.09, 2.0, 0.09], W(C.wood));
      out.hardBox([x + a, y + 1.0, z + b], [0.09, 2.0, 0.09], { s: 'wood' });
    }
  for (let i = 0; i < 12; i++) {
    const u = x - 0.88 + i * 0.16;
    out.box([u, y + 2.03, z], [0.07, 0.05, 1.4], W(i % 2 ? C.wood : tone(C.wood, 0.12)));
    out.hardBox([u, y + 2.03, z], [0.07, 0.05, 1.4], { s: 'pergola' });
  }
});
/** the pigeon holes in the rock over the lamp room, and in one of the pigeon houses. In one of them somebody is at home */
const holes = at('an holes', (out) => {
  const hole = (x, y, z, s, face) => {
    for (const [w, h, d, c] of [
      [0.3, 0.38, 0, C.lime],
      [0.22, 0.3, 0.012, '#3c2a52'],
    ])
      out.box([x, y, z + face * d], [w, h, 0.02], W(c));
    out.box([x, y - 0.213, z + face * 0.05], [0.34, 0.035, 0.12], W(C.wood2));
    out.hardBox([x, y, z + face * 0.02], [0.24, 0.32, 0.05], { s });
  };
  for (const [x, z, s] of [
    [-3.0, 6.37, 'pigeonhole'],
    [-2.35, 6.37, 'thief'],
    [-1.7, 6.37, 'pigeonhole'],
    [-6.7, 6.26, 'pigeonhole'],
    [-6.0, 6.32, 'pigeonhole'],
  ])
    hole(x, 3.76, z, s, -1);
  // the pigeon
  const [x, y, z] = [-2.35, 3.68, 6.3];
  out.ball([x, y, z], 0.07, W('#8a7f98', { seg: 9, rings: 7 }));
  out.ball([x + 0.02, y + 0.09, z - 0.04], 0.042, W('#a99fbc', { seg: 8, rings: 6 }));
  out.ball([x + 0.02, y + 0.09, z - 0.082], 0.011, W('#f2a23c', { seg: 6, rings: 4 }));
  for (const u of [-0.46, 0, 0.46]) out.hardBox([-0.9 + u, Y.g + 1.19, -10.25], [0.24, 0.34, 0.05], { s: 'dovehole' });
});
/** glass to ring: a lamp of ours over his, where his hang low enough to hit, and the tea stall's glasses and samovar */
const lamps = at('an lamps', (out) => {
  for (const [x, y, z, r] of [
    [13.3, 3.15, -4.3, 0.2],
    [15.9, 3.15, -4.3, 0.2],
    [-4.05, 2.43, 9.55, 0.2],
    [-0.75, 2.36, 9.25, 0.2],
    [-1.5, 2.3, 10.65, 0.18],
    [-13.55, 4.14, -3.7, 0.2],
    [-0.75, 6.18, 12.7, 0.2],
  ])
    out.hard({ t: 'cyl', c: out.P(x, y, z), r: r * 1.05, h: r * 1.2 }, { s: 'lamp' });
  out.hard({ t: 'cyl', c: out.P(-11.25, Y.b + 2.07, -0.35), r: 0.14, h: 0.15 }, { s: 'bell' });
  out.hard({ t: 'cyl', c: out.P(-6.0, 0.55, -5.92), r: 0.2, h: 0.14 }, { s: 'cat' });
});
const tea = piece('an tea', [10.25, Y.d, -0.42], (0.42 * 180) / PI, (out) => {
  out.hardBox([0.2, 1.01, 0.17], [0.9, 0.13, 0.24], { s: 'cay' });
  out.hard({ t: 'cyl', c: out.P(-0.42, 1.38, 0.05), r: 0.21, h: 0.42 }, { s: 'samovar' });
});
/** the sheepdog has a shape now */
const dog = at('an dog', (out) => out.hardBox([10.6, Y.d + 0.18, 7.7], [1.1, 0.36, 0.8], { s: 'dog' }));
/** holes in the floors: the bread oven on the breakfast terrace, the drain by the bowl, the air shaft in the lamp room */
const floors = at('an floors', (out) => {
  const ring = (x, y, z, r0, r1, c, n = 14) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        b = ((i + 0.9) / n) * 2 * PI;
      floorOn(
        out,
        [
          [x + cos(a) * r0, z + sin(a) * r0],
          [x + cos(b) * r0, z + sin(b) * r0],
          [x + cos(b) * r1, z + sin(b) * r1],
          [x + cos(a) * r1, z + sin(a) * r1],
        ],
        i % 2 ? c : tone(c, 0.15),
        y + 0.022,
        { m: 'mark' },
      );
    }
  };
  // the tandir
  ring(-14.2, Y.b, 0.9, 0.4, 0.62, '#c8724a');
  floorOn(
    out,
    disc(0, 0, 0.4, 14).map(([u, v]) => [-14.2 + u, 0.9 + v]),
    '#3c2038',
    Y.b + 0.024,
    { m: 'mark' },
  );
  floorOn(
    out,
    disc(0, 0, 0.16, 8).map(([u, v]) => [-14.2 + u, 0.9 + v]),
    '#e8603a',
    Y.b + 0.026,
    { m: 'mark' },
  );
  out.hard({ t: 'cyl', c: out.P(-14.2, Y.b + 0.015, 0.9), r: 0.4, h: 0.015 }, { s: 'tandir' });
  // the drain
  const [dx, dz] = [5.15, -4.55];
  floorOn(out, rect(dx - 0.45, dz - 0.45, dx + 0.45, dz + 0.45), '#2a2744', Y.a + 0.02, { m: 'mark' });
  for (let j = -3; j <= 3; j++) out.box([dx + j * 0.125, 0.026, dz], [0.04, 0.012, 0.9], M('#c9cfe0'));
  out.hardBox([dx, 0.018, dz], [0.9, 0.036, 0.9], { s: 'drain' });
  // the air shaft, half a lid on it
  const [wx, wz] = [-3.55, 10.55];
  ring(wx, Y.a, wz, 0.42, 0.56, '#b9a08c');
  floorOn(
    out,
    disc(0, 0, 0.42, 14).map(([u, v]) => [wx + u, wz + v]),
    '#1c1430',
    Y.a + 0.024,
    { m: 'mark' },
  );
  for (let i = 0; i < 3; i++) out.box([wx - 0.3 + i * 0.13, 0.035, wz], [0.11, 0.02, 0.8], W(C.wood2));
  out.hard({ t: 'cyl', c: out.P(wx, 0.022, wz), r: 0.44, h: 0.022 }, { s: 'well' });
});
/** the loom's threads, and the yellow door that stands open */
const eaters = at('an eaters', (out) => {
  out.in(-10.3, Y.c, 13.35, PI - 0.12, (q) => q.hardBox([0, 0.85, 0.06], [1.15, 1.2, 0.12], { s: 'loom' }));
  const [x, y, z] = [1.9, Y.c, 14.02];
  out.box([x, y + 1.0, z + 0.14], [1.2, 2.0, 0.2], W(C.lime));
  out.box([x, y + 0.92, z + 0.03], [0.9, 1.84, 0.04], W('#241833'));
  out.box([x - 0.56, y + 0.92, z - 0.22], [0.07, 1.82, 0.5], W('#f2b03d'));
  out.hardBox([x - 0.56, y + 0.92, z - 0.22], [0.07, 1.82, 0.5], { s: 'wood' });
  out.hardBox([x, y + 0.92, z + 0.02], [0.9, 1.84, 0.05], { s: 'door' });
});
export const items = [...balloons, valley, carpets, pans, jars, cones, pergola, holes, lamps, tea, dog, floors, eaters];
