// What we add to Zuma Beach: boards that are solid, a landing into the sea, bells, things that swallow balls. Coordinates are world metres.
// Only what has a name needs a shape of its own here: bounce/whole.js makes everything else that is drawn solid.
import { piece } from '../../cities/kit/build.js';
import { van } from '../../cities/malibu/van.js';
import { sandAt } from '../../cities/malibu/ground.js';
import { G } from '../../cities/malibu/plan.js';
const { PI, sin, cos, atan2, hypot } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  WOOD = ['#c9a079', '#bd946e', '#d4ab82'],
  DARK = '#5c3a44';
/** a floor of boards, l long and w wide, turned yaw, its top at y. The ball feels one plate; the planks are paint */
function boards(out, x, z, w, l, yaw, y, t = 0.08) {
  out.hardBox([x, y - t / 2, z], [w, t, l], { s: 'quay', yaw });
}
/** something that holds a ball: a round wall with a floor, both of the same name */
function tub(out, x, y, z, r, h, s, c, rim = '#fbeed6') {
  out.lathe([x, y, z], [[r, 0], [r + 0.012, h * 0.5], [r + 0.012, h], [r - 0.012, h], [r - 0.012, 0.04], [0, 0.04]], W(c, { seg: 16 })); // prettier-ignore
  out.lathe(
    [x, y + h - 0.06, z],
    [
      [r + 0.022, 0],
      [r + 0.022, 0.06],
    ],
    W(rim, { seg: 16 }),
  );
  out.hard({ t: 'cup', c: out.P(x, y + h / 2, z), r, h: h / 2 }, { s });
  out.hard({ t: 'cyl', c: out.P(x, y + 0.02, z), r, h: 0.02 }, { s });
}
/** a bell that hangs with its middle at y from something at top */
function bell(out, x, y, z, r, top, s, c) {
  out.rod([x, y + r, z], [x, top, z], 0.012, { m: 'thin', c: '#6f4a4a', s: null, seg: 4 });
  out.lathe([x, y - r, z], [[r * 0.5, 0], [r, r * 0.45], [r, r * 1.3], [r * 0.55, r * 1.9], [0, r * 2]], W(c, { seg: 14 })); // prettier-ignore
  out.lathe(
    [x, y - r * 0.2, z],
    [
      [r * 1.05, 0],
      [r * 1.05, r * 0.35],
    ],
    W('#fbeed6', { seg: 14 }),
  );
  out.hard({ t: 'cyl', c: out.P(x, y, z), r, h: r }, { s });
}
const post = (out, x, z, y0, y1, r = 0.07) => {
  out.rod([x, y0, z], [x, y1, z], r, W(DARK, { seg: 8 }));
  out.hard({ t: 'cyl', c: out.P(x, (y0 + y1) / 2, z), r, h: (y1 - y0) / 2 }, { s: 'post' });
};
/** the old boards round the bowl and the way to the steps: his are paint only, so a ball fell dead on them */
function boardwalk(out) {
  boards(out, 0, 0, 9.4, 9.4, 0, 0.015);
  const A = [4.9, 3.6],
    B = [9.6, 5.6],
    D = [12.9, 11.4], // prettier-ignore
    at = (t) => [0, 1].map((k) => (1 - t) ** 2 * A[k] + 2 * t * (1 - t) * B[k] + t * t * D[k]);
  for (let i = 0; i < 7; i++) {
    const [p, q] = [at(i / 7), at((i + 1) / 7)];
    boards(out, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 1.8, hypot(q[0] - p[0], q[1] - p[1]) + 0.1, atan2(q[0] - p[0], q[1] - p[1]), 0.018 + (i % 2) * 0.001); // prettier-ignore
  }
  // a floor under the sun roof
  boards(out, 0.1, 7.1, 8.0, 3.8, 0, 0.017);
  for (let i = 0; i < 12; i++) out.poly([[-3.9, 0.019, 5.2 + i * 0.317], [-3.9, 0.019, 5.48 + i * 0.317], [4.1, 0.019, 5.48 + i * 0.317], [4.1, 0.019, 5.2 + i * 0.317]], { m: 'mark', c: WOOD[i % 3], s: null }); // prettier-ignore
  // duckboards by the boats, where one can stand and throw at the shed
  boards(out, 10.2, 1.4, 4.4, 4.0, 0, 0.02);
  for (let i = 0; i < 13; i++) out.poly([[8, 0.022, -0.55 + i * 0.3], [8, 0.022, -0.3 + i * 0.3], [12.4, 0.022, -0.3 + i * 0.3], [12.4, 0.022, -0.55 + i * 0.3]], { m: 'mark', c: WOOD[i % 3], s: null }); // prettier-ignore
  // where boards are gone it is dark a long way down
  for (const [x, z, w, l] of HOLES) hole(out, x, z, w, l);
}
/** [x, z, wide, long] */
const HOLES = [
  [-3.1, -3.3, 2.6, 2.2],
  [3.3, -2.9, 1.8, 1.6],
  [10.3, 1.3, 2.4, 2.0],
  [2.0, 5.6, 1.9, 1.1],
  [-1.3, 8.2, 1.6, 1.3],
];
function hole(out, x, z, w, l) {
  const a = w / 2,
    b = l / 2;
  out.poly([[x - a, 0.032, z - b], [x - a, 0.032, z + b], [x + a, 0.032, z + b], [x + a, 0.032, z - b]], { m: 'mark', c: '#2a1c2a', s: null }); // prettier-ignore
  out.hardBox([x, 0.002, z], [w, 0.064, l], { s: 'gap' });
  for (const [u, v, yaw, n] of [[0, -b, 0.04, w], [-0.15, b, -0.05, w - 0.4], [-a, 0, PI / 2, l], [a, 0.1, PI / 2 + 0.12, l - 0.3]]) out.box([x + u, 0.035, z + v], [n + 0.1, 0.03, 0.14], W(WOOD[1], { yaw })); // prettier-ignore
}
/** an old landing that goes out past the waves */
function landing(out) {
  const x = 10.5,
    y = 0.28;
  boards(out, x, -13.5, 1.5, 5.4, 0, y, 0.09);
  for (let i = 0; i < 18; i++) out.box([x, y - 0.035, -10.95 - i * 0.3], [1.5, 0.075, 0.27], W(WOOD[i % 3]));
  for (const dz of [-11.2, -13.4, -15.9]) for (const s of [-1, 1]) post(out, x + s * 0.78, dz, sandAt(x, dz) - 0.3, y + 0.02); // prettier-ignore
  // one step up from the sand
  boards(out, x, -10.55, 1.3, 0.55, 0, 0.14, 0.14);
  out.box([x, 0.07, -10.55], [1.3, 0.14, 0.55], W(WOOD[1]));
}
/** a buoy with a bell on a pole out in the water */
function buoy(out) {
  post(out, 5.6, -14.2, -0.8, 1.55);
  out.rod([5.6, 2.3, -14.2], [5.6, 1.55, -14.2], 0.03, W(DARK, { seg: 5 }));
  out.rod([5.6, 2.3, -14.2], [4.95, 2.3, -14.2], 0.03, W(DARK, { seg: 5 }));
  bell(out, 4.98, 1.92, -14.2, 0.2, 2.3, 'buoy', '#d8402f');
}
/** the bell over the bowl, on the rope between his two masts */
const high = (out) => bell(out, 0.05, 3.9, 0.0, 0.15, 5.1, 'bell', '#d9a23e');
/** Bea's lunch bell, on a post at the corner of the porch, and the hole she throws nothing back out of */
function lunch(out) {
  post(out, 5.25, 9.2, 0, 2.5);
  out.rod([5.25, 2.45, 9.2], [5.25, 2.45, 8.7], 0.03, W(DARK, { seg: 5 }));
  bell(out, 5.25, 2.12, 8.72, 0.17, 2.45, 'lunchbell', '#d9a23e');
  // inside the kitchen: the floor and the back wall
  out.hardBox([2.06, 0.015, 12.25], [3.7, 0.03, 1.8], { s: 'kitchen' });
  out.hardBox([2.06, 1.2, 13.15], [3.7, 2.0, 0.08], { s: 'kitchen' });
  for (const x of [0.16, 3.96]) out.hardBox([x, 1.1, 12.3], [0.08, 2.0, 1.7], { s: 'kitchen' });
}
/** a drum for bottles at the edge of the boards, and two old boards planted upright that throw a ball back hard */
function drum(out) {
  tub(out, 4.1, 0, -4.0, 0.21, 0.85, 'drum', '#2f7fb8');
}
function springs(out) {
  for (const [x, z, a, c, c2] of [
    [-6.1, -4.9, 0.9, '#ffd56b', '#f2552c'],
    [6.2, -5.6, -0.75, '#8fe3cf', '#e8447a'],
  ]) {
    const y = sandAt(x, z);
    out.in(x, y, z, (a * 180) / PI, (q) => {
      const L = [
        [-0.26, 0],
        [0.26, 0],
        [0.3, 0.9],
        [0.22, 1.6],
        [0, 1.95],
        [-0.22, 1.6],
        [-0.3, 0.9],
      ];
      q.poly(
        L.map(([u, v]) => [u, v, 0.045]),
        W(c),
      );
      q.poly(
        [...L].reverse().map(([u, v]) => [u, v, -0.045]),
        W(c),
      );
      L.forEach(([u, v], i) => {
        const [s, t] = L[(i + 1) % L.length];
        q.poly(
          [
            [u, v, 0.045],
            [u, v, -0.045],
            [s, t, -0.045],
            [s, t, 0.045],
          ],
          W('#fbeed6', { two: 1 }),
        );
      });
      q.poly([[-0.05, 0.1, 0.05], [0.05, 0.1, 0.05], [0.05, 1.85, 0.05], [-0.05, 1.85, 0.05]], { m: 'mark', c: c2, s: null }); // prettier-ignore
      q.hardBox([0, 0.85, 0], [0.56, 1.7, 0.09], { s: 'spring' });
    });
  }
}
/** places where the sand is so soft that a ball goes right in. Dig for it */
export const SOFT = [[-3.6, -6.6, 0.95], [6.0, -2.4, 0.9], [-6.9, 2.6, 0.9], [13.6, -5.2, 1.0], [-10.6, -8.2, 1.1], [8.6, 6.4, 0.8]]; // prettier-ignore
function soft(out) {
  SOFT.forEach(([x, z, r], i) => {
    const y = sandAt(x, z);
    out.lathe([x, y - 0.02, z], [[r, 0], [r * 0.82, 0.045], [r * 0.45, 0.06], [0, 0.05]], W(['#f3d9ae', '#efd2a4'][i % 2], { seg: 18 })); // prettier-ignore
    out.hard({ t: 'cyl', c: out.P(x, y, z), r: r * 0.92, h: 0.04 }, { s: 'drift' });
  });
}
/** a bucket of bait in the back of the yellow pickup */
function bait(out) {
  tub(out, 19.7, 1.04 + sandAt(18.4, -11), -11.1, 0.24, 0.45, 'bait', '#e8eef0', '#3f9fa0');
}
/** his animals and his tower bell move, so they are no part of the map. These are what a ball feels of them */
function beasts(out) {
  // June's pelican, on the bow post by the rowing boat
  out.hard({ t: 'cyl', c: out.P(11.4, sandAt(11.4, -4.6) + 1.27, -4.6), r: 0.27, h: 0.45 }, { s: 'pelican' });
  // the pool behind the arch is the sealion's, up to the rim
  out.hardBox([-18.85, 0.425, -14.95], [2.0, 0.03, 1.5], { s: 'sealion' });
  const [x, y, z] = G.at('tower', 1.33, 1.75, G.tower.size[1] + 1.4);
  out.hard({ t: 'cyl', c: out.P(x, y, z), r: 0.13, h: 0.13 }, { s: 'towerbell' });
}
/** an iron float as big as a chair, hung in a frame of driftwood: it says BONG */
function gong(out) {
  const [x, z] = [-9.0, -4.4];
  for (const s of [-1, 1]) post(out, x + s * 0.8, z, -0.2, 2.5);
  out.rod([x - 1.0, 2.45, z], [x + 1.0, 2.45, z], 0.07, W(DARK, { seg: 6 }));
  out.hardBox([x, 2.45, z], [2.0, 0.14, 0.14], { s: 'post' });
  bell(out, x, 1.5, z, 0.36, 2.45, 'gong', '#a85a3a');
}
/** his van, with its side door really open: what goes in lies on the bed */
function openVan(out, size) {
  const [l, h, w] = size,
    a = l / 2,
    b = w / 2,
    q = Object.create(out);
  q.hardBox = () => {};
  van(q, size);
  const box = (x0, y0, z0, x1, y1, z1, s = 'van') =>
    out.hardBox([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0], { s });
  box(-a, 0.14, -b, -0.98, h, b);
  box(1.0, 0.14, -b, a, h, b);
  box(-0.98, 0.14, -b, 1.0, 0.5, b - 0.02, 'vanbed');
  box(-0.98, 0.5, -b, 1.0, h, -b + 0.2);
  box(-0.98, 1.78, -b + 0.2, 1.0, h, b);
}
export const items = () => [
  piece('boardwalk', [0, 0, 0], 0, boardwalk),
  piece('landing', [0, 0, 0], 0, landing),
  piece('buoy', [0, 0, 0], 0, buoy),
  piece('high bell', [0, 0, 0], 0, high),
  piece('lunch', [0, 0, 0], 0, lunch),
  piece('drum', [0, 0, 0], 0, drum),
  piece('springs', [0, 0, 0], 0, springs),
  piece('soft', [0, 0, 0], 0, soft),
  piece('bait', [0, 0, 0], 0, bait),
  piece('beasts', [0, 0, 0], 0, beasts),
  piece('gong', [0, 0, 0], 0, gong),
  piece('van', G.van.at, G.van.rot, (out) => openVan(out, G.van.size)),
];
