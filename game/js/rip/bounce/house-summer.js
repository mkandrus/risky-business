// The house on Tandrus Day: the same rooms and furniture as in winter, with the fire out, flowers instead of fir and red bows, and a few things the
// guests have left inside. What changes by itself (garlands, wreaths, tartan, the fires) asks `season` in ../home/kit.js; what is added is in here.
// Pure: runs in node.
//   dressUp(rooms)    rooms: what furnish() gave. Puts the pieces in    NAMES   what they are called
import { Out, tone, dice } from '../../map/shape.js';
import { ROOMS } from '../home/plan.js';
import { potted, rbox } from '../home/kit.js';
import { TABLE, ISLAND } from '../home/ground.js';
const { sin, cos, PI, hypot } = Math,
  Q = { m: 'wall', s: null },
  T = { m: 'thin', s: null, two: 1 },
  LEAF = ['#5f8a4c', '#7ba35a', '#4a7446'];
const call = (label, mat, risk) => ({ label, mat, call: true, risk });
export const NAMES = {
  cold: call('the flowers in the fireplace', 'glass', 4),
  sunflowers: call('the sunflowers', 'glass', 3.5),
  goblets: call('the tray of goblets', 'glass', 4),
  presents: call('the presents', 'cloth', 3),
  strawhat: call('the straw hat', 'cloth', 3.5),
  shoes: call('somebody’s shoes', 'cloth', 3),
};
/** a flower that looks along (nx, ny, nz): petals round a dark or yellow middle */
function bloom(o, x, y, z, [nx, ny, nz], r, c, mid, n = 9) {
  const l = hypot(nx, ny, nz),
    N = [nx / l, ny / l, nz / l],
    k = hypot(N[0], N[2]) || 1,
    U = [N[2] / k, 0, -N[0] / k],
    V = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]],
    at = (a, R, d) => [x, y, z].map((v, i) => v + (U[i] * cos(a) + V[i] * sin(a)) * R + N[i] * d);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2,
      w = (PI / n) * 0.95;
    o.poly([at(a, r * 0.25, 0), at(a - w, r * 0.68, r * 0.12), at(a, r, r * 0.05), at(a + w, r * 0.68, r * 0.12)], { ...T, c: tone(c, (i % 2) * 0.08) }); // prettier-ignore
  }
  o.ball(at(0, 0, r * 0.08), r * 0.34, { m: 'soft', s: null, c: mid, seg: 9, rings: 5 });
}
/** a jug with flowers. tall: how high they stand over its rim, wide: how far they lean out, list: [colour, middle, size] */
function bunch(
  o,
  x,
  y,
  z,
  { jug = '#8fb7c4', r = 0.08, h = 0.17, tall = 0.24, wide = 0.12, n = 9, list, seed = 3, s },
) {
  const e = dice(seed);
  o.lathe([x, y, z], [[0, 0], [r * 0.7, 0], [r, h * 0.35], [r * 0.9, h * 0.65], [r * 0.6, h * 0.86], [r * 0.72, h], [r * 0.6, h], [0, h * 0.86]], { m: 'prop', s: null, c: jug, seg: 16 }); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + e.in(-0.2, 0.2),
      u = Math.sqrt((i + 0.4) / n),
      R = wide * u,
      H = h + tall * (1.05 - u * 0.5) * e.in(0.9, 1.08),
      P = [x + cos(a) * R, y + H, z + sin(a) * R],
      [c, mid, size] = list[i % list.length];
    o.rod([x + cos(a) * r * 0.3, y + h * 0.8, z + sin(a) * r * 0.3], P, 0.005, { ...T, c: LEAF[i % 3], seg: 4 });
    bloom(o, ...P, [cos(a) * (0.35 + u), 0.75, sin(a) * (0.35 + u)], size, c, mid);
    const b = a + 1.1,
      L = wide * 0.95;
    o.poly([[x + cos(b) * r * 0.5, y + h, z + sin(b) * r * 0.5], [x + cos(b - 0.35) * L * 0.7, y + h + tall * 0.42, z + sin(b - 0.35) * L * 0.7], [x + cos(b) * L, y + h + tall * 0.4, z + sin(b) * L], [x + cos(b + 0.35) * L * 0.7, y + h + tall * 0.42, z + sin(b + 0.35) * L * 0.7]], { ...T, c: LEAF[(i + 1) % 3] }); // prettier-ignore
  }
  o.hard({ t: 'cyl', c: o.P(x, y + h / 2, z), r: r * 0.95, h: h / 2 }, { s });
  o.hard({ t: 'ball', c: o.P(x, y + h + tall * 0.55, z), r: Math.min(wide * 1.05, tall * 0.62) }, { s });
}
const SUN = [['#f7b92f', '#5b3a2c', 0.085], ['#ffc94a', '#6b4230', 0.075]], // prettier-ignore
  GARDEN = [['#f2703c', '#ffd56b', 0.05], ['#ffc23d', '#e2602f', 0.052], ['#fff1d6', '#f2b33d', 0.055], ['#e8608c', '#ffd56b', 0.05], ['#b98fd8', '#ffd56b', 0.048]]; // prettier-ignore
const CARDS = ['#ee5a8b', '#ffc23d', '#2f9fa0', '#f2703c', '#8a5fb0', '#5f9a4a'];
/** a string of pennants somebody didn't need, over the back of a chair and down to the seat */
function pennants(o) {
  const P = [[-0.33, 0.62, -0.27], [-0.25, 1.0, -0.29], [-0.12, 1.13, -0.27], [0.06, 1.12, -0.26], [0.2, 1.07, -0.26], [0.27, 0.86, -0.22], [0.3, 0.6, -0.12], [0.31, 0.36, 0.02]]; // prettier-ignore
  let n = 0;
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]];
    o.rod(a, b, 0.005, { ...T, c: '#fff1d6', seg: 4 });
    const m = a.map((v, k) => (v + b[k]) / 2),
      flat = Math.abs(b[0] - a[0]) > 0.09 ? [0.055, 0, 0] : [0, 0.05, 0.02],
      tip = flat[0] ? [m[0], m[1] - 0.15, m[2] + 0.035] : [m[0] + Math.sign(m[0]) * 0.03, m[1] - 0.14, m[2] + 0.06];
    o.poly([m.map((v, k) => v - flat[k]), m.map((v, k) => v + flat[k]), tip], { ...T, c: CARDS[n++ % 6] });
  }
}
/** a box with a ribbon and a bow */
function present(o, x, y, z, [w, h, d], c, band, yaw = 0) {
  o.in(x, y, z, yaw, (q) => {
    q.span([-w / 2, 0, -d / 2], [w / 2, h, d / 2], { ...Q, m: 'soft', c });
    q.span([-0.018, 0, -d / 2 - 0.003], [0.018, h + 0.004, d / 2 + 0.003], { ...Q, m: 'soft', c: band });
    q.span([-w / 2 - 0.003, 0, -0.018], [w / 2 + 0.003, h + 0.004, 0.018], { ...Q, m: 'soft', c: band });
    for (const s of [-1, 1]) q.poly([[0, h + 0.005, 0], [s * 0.075, h + 0.06, 0.03], [s * 0.09, h + 0.03, -0.03]], { ...T, c: tone(band, 0.08) }); // prettier-ignore
    q.hardBox([0, h / 2, 0], [w, h, d], { s: 'presents' });
  });
}
function hat(o) {
  const c = '#e6c477';
  o.lathe([0, 0, 0], [[0, 0.004], [0.2, 0.0], [0.205, 0.012], [0.105, 0.018], [0.095, 0.085], [0.07, 0.108], [0, 0.112]].slice(1), { m: 'soft', s: null, c, seg: 24 }); // prettier-ignore
  o.lathe(
    [0, 0, 0],
    [
      [0.108, 0.018],
      [0.103, 0.046],
      [0.1, 0.046],
    ],
    { m: 'soft', s: null, c: '#c8506a', seg: 24 },
  );
  o.hard({ t: 'cyl', c: o.P(0, 0.055, 0), r: 0.1, h: 0.055 }, { s: 'strawhat' });
  o.hard({ t: 'cyl', c: o.P(0, 0.008, 0), r: 0.2, h: 0.008 }, { s: 'strawhat' });
}
function pair(o, x, z, c, { k = 1, yaw = 0, strap = 0 } = {}) {
  o.in(x, 0, z, yaw, (q) => {
    for (const s of [-1, 1]) {
      const X = s * 0.06 * k;
      rbox(q, [X, 0.012, 0], [0.085 * k, 0.022, 0.25 * k], 0.01, { c: tone(c, -0.22), s: 'shoes', yaw: s * 0.06 });
      if (strap)
        for (const v of [-0.02, 0.05]) q.span([X - 0.043 * k, 0.02, v * k], [X + 0.043 * k, 0.055, (v + 0.022) * k], { ...Q, m: 'soft', c }); // prettier-ignore
      else rbox(q, [X, 0.05, 0.005], [0.078 * k, 0.07, 0.225 * k], 0.03, { c, s: 'shoes', yaw: s * 0.06 });
    }
  });
}
function tray(o) {
  o.lathe([0, 0, 0], [[0, 0.004], [0.2, 0.004], [0.215, 0.02], [0.225, 0.02], [0.205, 0], [0, 0]].reverse(), { m: 'metal', s: null, c: '#c9a35a', seg: 28 }); // prettier-ignore
  o.hard({ t: 'cyl', c: o.P(0, 0.01, 0), r: 0.215, h: 0.01 }, { s: 'goblets' });
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * PI * 2,
      R = i < 6 ? 0.135 : 0,
      [x, z] = [cos(a) * R, sin(a) * R],
      c = ['#b04a5e', '#3f8f8a', '#d9903a'][i % 3];
    o.lathe([x, 0.008, z], [[0, 0], [0.03, 0], [0.008, 0.012], [0.008, 0.06], [0.03, 0.078], [0.038, 0.11], [0.034, 0.145], [0.029, 0.145], [0.031, 0.112], [0, 0.082]], { m: 'prop', s: null, c, seg: 12 }); // prettier-ignore
    o.hard({ t: 'cyl', c: o.P(x, 0.08, z), r: 0.036, h: 0.072 }, { s: 'goblets' });
  }
}
/** [room, what, [x, y over the floor, z], turned by degrees] */
const PIECES = [
  ['living', (o) => bunch(o, 0.31, 0.05, 0.17, { jug: '#f3ead6', r: 0.075, h: 0.17, tall: 0.24, wide: 0.115, n: 13, list: GARDEN, seed: 5, s: 'cold' }), [1.42, 0, ROOMS.living.z[0]], 0], // prettier-ignore
  ['dining', (o) => bunch(o, 0, 0, 0, { tall: 0.3, wide: 0.17, h: 0.2, r: 0.09, n: 8, list: SUN, s: 'sunflowers' }), [TABLE.x, 0.77, TABLE.z - 0.72], 0], // prettier-ignore
  ['dining', pennants, [TABLE.x, 0, TABLE.z + 1.4], 180],
  ['kitchen', tray, [ISLAND.x - 0.55, 0.94, ISLAND.z + 0.12], 0],
  ['porch', (o) => (present(o, -0.52, 0.45, 0.32, [0.3, 0.2, 0.24], '#ee8fae', '#fff1d6', 0.15), present(o, -0.14, 0.45, 0.4, [0.2, 0.13, 0.2], '#3f8f9a', '#ffc23d', -0.3), present(o, -0.5, 0.65, 0.32, [0.17, 0.11, 0.15], '#ffd56b', '#c8506a', 0.5)), [-4.45, 0, ROOMS.porch.z[1] - 0.03], 180], // prettier-ignore
  ['porch', hat, [-2.68, 0.615, ROOMS.porch.z[0] + 0.24], 0],
  ['porch', (o) => (pair(o, 0, 0, '#c8506a', { strap: 1, k: 0.95, yaw: 0.1 }), pair(o, 0.32, 0.02, '#6b4a3a', { k: 1.1, yaw: -0.08 }), pair(o, 0.64, -0.01, '#f3ead6', { strap: 1, k: 0.72, yaw: 0.2 })), [-6.55, 0, ROOMS.porch.z[0] + 0.19], 180], // prettier-ignore
  ['mud', (o) => potted(o, 0, 0, 0, { r: 0.05, h: 0.08, c: '#5f8a9c', l: 0.16, n: 10, flower: '#ffc23d' }), [ROOMS.mud.x[1] - 0.07, 1.24, 17.05], 0], // prettier-ignore
];
export function dressUp(rooms) {
  PIECES.forEach(([id, draw, [x, y, z], rot], i) => {
    const out = new Out({ id: `${id} ${90 + i}`, at: [x, y + ROOMS[id].y, z], rot, surf: 'misc' });
    draw(out);
    out.hung = false;
    for (const c of [...out.col, ...out.more]) c.of = out.item.id;
    rooms[id].things.push(out);
  });
  return rooms;
}
/** the garden behind the windows at the end of August: deeper greens, and leaves on the trees. o: garden() of ../home/garden.js */
export function inLeaf(o, { min, max }) {
  for (const g of Object.values(o.geo))
    for (let i = 0; i < g.c.length; i += 3) {
      const [r, a, b] = [g.c[i], g.c[i + 1], g.c[i + 2]];
      if (a > r * 1.02 && a > b * 1.08) (g.c[i] = r * 0.62), (g.c[i + 1] = a * 0.86), (g.c[i + 2] = b * 0.5);
    }
  const e = dice(41),
    [mx, mz] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
  for (let i = 0; i < 54; i++) {
    const a = ((i + e.in(-0.3, 0.3)) / 54) * PI * 2,
      k = e.in(0.4, 3.4),
      [x, z] = [mx + cos(a) * (14 + k), mz + sin(a) * (17 + k)],
      l = hypot(mx - x, mz - z),
      [nx, nz] = [(mx - x) / l, (mz - z) / l],
      r = e.in(0.8, 1.5),
      y = e.in(2.5, 4.6),
      c = tone(e.of(['#8fb06a', '#a3bd74', '#7d9f62', '#b9c67c']), e.in(-0.03, 0.05));
    for (const [u, v, q, d, hue] of [
      [0, 0, 1, 0, c],
      [-0.45, 0.35, 0.62, 0.05, tone(c, 0.09)],
    ]) {
      const P = Array.from({ length: 11 }, (_, j) => {
        const b = (j / 11) * PI * 2,
          R = r * q * (j % 2 ? 1 : 0.88),
          s = u * r + cos(b) * R;
        return [x - nz * s + nx * d, y + v * r + sin(b) * R * 0.8, z + nx * s + nz * d];
      });
      o.poly(P, { m: 'glow', s: null, two: 1, c: hue });
    }
  }
  return o;
}
