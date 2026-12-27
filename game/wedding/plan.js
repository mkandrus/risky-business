// Where everything is at the wedding, in metres of the game. Pure numbers, no page: start here. docs/levels/wedding.md draws it.
//   ground(x, z)     how high the earth or paving is there. Steps, platforms and the porch are part of the house and lie higher: STEPS below
//   BEDS             every flower bed as a ring of corners, FREE: what must stay empty for throwing
// x goes from the driveway side to the lawn, z from the street to the back, y up. Patio and lawn are at 0, the lower yard at LOW
import * as G from '../snowhouse/ground.js';
import { SIZE } from '../snowhouse/index.js';
/** old measure -> metres. A number, or lists of them */
export const S = (q) => (Array.isArray(q) ? q.map(S) : q * SIZE);
const { min, max } = Math;
export { SIZE };
export const LOW = S(G.LOW), // -2.29: the lower yard
  PAD = S(-1.05), // the slab with the ping-pong table, between the two
  /** the slab of the patio */
  PATIO = S(G.FLOOR),
  /** its pergola: feet of the four posts, underside of the beams, and the top of its flat roof */
  POSTS = S(G.POSTS),
  BEAM = S(2.78),
  ROOF = S(3.25),
  /** the two trees between patio and lawn, where the banner hangs: MAPLE is golden and near the house, DARK is dense and green */
  MAPLE = [18.1, 6.7],
  DARK = [18.9, 13.6],
  /** the long wooden fence behind the lawn, from the arbour to the corner. The garden lies in front of it */
  FENCE = S([
    [15.5, -7.9],
    [19.6, -3.7],
    [31.0, 3.0],
  ]),
  /** the stone wall round the other two sides of the lawn: along x 42, and along z 22.4 */
  WALL = S([
    [31.3, 3.0],
    [31.3, 16.6],
    [10.9, 16.6],
  ]),
  /** the gap in it where the iron gate and its arch are */
  GATE = S([31.3, 5.05]),
  /** the big rock that people jump off: middle, and its size */
  ROCK = { at: S([27.9, 13.85]), size: S([3.1, 3.2]) },
  /** the arbour: the gateway from the lawn into the grass walk beside the house. You go through it along x. Middle, width, depth, height */
  ARBOUR = { at: [17.2, -8.3], w: S(1.75), d: S(1.8), h: S(2.3) },
  /** stone steps from the patio garden down to the lower yard: x of the top and the foot, z of the middle, width */
  STAIRS = { top: S(2.35), foot: S(0.12), z: S(10.05), w: S(1.02) },
  /** the grassy ramp beside the patio: foot, top, and from which z on */
  RAMP = { foot: S(G.HILL[0]), top: S(G.HILL[1]), z: [S(13.3), S(16.8)] },
  /** the front door's porch: floor height, x from and to, z of its front */
  PORCH = { y: S(1.08), x: S([-4.8, 1.4]), z: S(-7.4) },
  /** higher than ground() and in the house: [x0, x1, z0, z1, y] */
  STEPS = [S([1.72, 5.0, 4.3, 7.1, 0.48]), S([1.72, 5.24, 5.4, 8.3, 0.27]), S([3.0, 5.0, 4.84, 6.06, 1.08]), S([-4.8, 1.4, -7.4, -5.05, 1.08])], // prettier-ignore
  /** where people come in */
  START = S([-9.3, -15.2]);
/** middles of about 6 by 6 metres where nothing may stand or hang lower than 3.4 m: [x0, x1, z0, z1] */
export const FREE = {
  patio: [9.9, 15.9, 7.5, 13.5],
  lawn: [22.5, 29.5, 4.5, 11.5],
  lower: [-4, 1.4, 14, 19.8], // between the stairs and the swings
  drive: [-16, -9.5, -18.5, -10],
};
/** flower beds: rings of corners [x, z]. Mulch and edging are there. y is ground(x, z) + BED, the two boxes are higher */
export const BED = 0.04;
/** back: corners along a wall or fence. front: the free side, which becomes a curve with edging stones */
const bend = (L) => {
    const at = (i) => L[max(0, min(L.length - 1, i))],
      out = [];
    for (let i = 0; i < L.length - 1; i++)
      for (let k = 0; k < 4; k++) {
        const t = k / 4,
          [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
        out.push([0, 1].map((e) => a[e] + 0.5 * t * (b[e] - p[e] + t * (2 * p[e] - 5 * a[e] + 4 * b[e] - q[e] + t * (3 * (a[e] - b[e]) + q[e] - p[e]))))); // prettier-ignore
      }
    return [...out, L.at(-1)];
  },
  plot = (back, front) => {
    const line = bend([back.at(-1), ...front, back[0]]);
    return { back: S(back), front: S(line), ring: S([...back, ...line.slice(1, -1)]) };
  };
const PLOTS = {
  // along the wooden fence, the longest one
  fence: plot([[19.75, -3.6], [25, -0.5], [30.85, 2.92]], [[30.4, 4.1], [28.9, 4.0], [27.1, 2.75], [25.2, 1.35], [23.2, 0.55], [21.6, -0.75], [20.3, -1.45], [19.1, -2.6]]), // prettier-ignore
  // along the stone wall beyond the gate, where the box hedge and the tall shrubs are
  wall: plot(
    [
      [31.18, 6.15],
      [31.18, 12.0],
    ],
    [
      [30.2, 11.7],
      [29.85, 10.4],
      [30.1, 8.9],
      [29.8, 7.3],
      [30.2, 6.4],
    ],
  ),
  // along the other stone wall, at the back of the lawn
  south: plot([[26.3, 16.48], [13.6, 16.48]], [[13.9, 15.6], [15.6, 15.1], [17.9, 15.45], [20.2, 15.05], [22.6, 15.5], [25.0, 15.15], [26.0, 15.7]]), // prettier-ignore
  // at the side of the house, round the two boxes
  house: plot([[12.55, 3.4], [15.1, 3.4], [15.1, -3.3]], [[16.1, -3.3], [16.75, -2.2], [16.55, -0.6], [16.85, 1.0], [16.5, 2.7], [15.7, 3.75], [13.9, 3.95], [12.8, 3.7]]), // prettier-ignore
  // roses and bird bath, on the patio side of the stone steps, and the small corner on their other side
  roses: plot([[5.6, 10.75], [7.95, 14.24], [6.8, 14.02], [5.5, 13.67], [4.1, 13.29], [2.95, 12.97], [2.3, 12.32], [1.92, 11.5]], [[2.3, 10.85], [3.6, 10.72]]), // prettier-ignore
  corner: plot(
    [
      [1.66, 9.25],
      [1.66, 8.4],
      [3.1, 8.42],
      [4.9, 9.08],
    ],
    [
      [4.7, 9.38],
      [3.6, 9.32],
      [2.4, 9.4],
    ],
  ),
  // the lower yard: under the poplars, narrowed bed continuing along the ramp fence to the south bed, at the west fence, and round the big shrub
  poplars: plot(
    [
      [-1.4, 16.72],
      [-15.4, 16.72],
    ],
    [
      [-15.3, 15.0],
      [-12.6, 14.7],
      [-9.4, 15.35],
      [-6.2, 14.9],
      [-3.0, 15.4],
      [-1.5, 15.68],
    ],
  ),
  ramp: plot(
    [
      [13.65, 16.72],
      [-1.4, 16.72],
    ],
    [
      [-1.3, 15.72],
      [1.8, 15.78],
      [5.5, 15.62],
      [8.6, 15.62],
      [11.8, 15.68],
      [13.6, 15.55],
    ],
  ),
  west: plot(
    [
      [-15.42, 16.72],
      [-16.14, 16.72],
      [-16.14, 9.9],
    ],
    [
      [-15.2, 10.1],
      [-14.75, 11.8],
      [-15.1, 13.4],
      [-15.4, 14.9],
    ],
  ),
  shrub: plot(
    [
      [1.5, 9.28],
      [1.5, 8.3],
      [-0.4, 8.3],
    ],
    [
      [-0.45, 9.05],
      [0.5, 9.3],
    ],
  ),
  // the front: between path and porch, round the birch, and under the window by the door
  porch: plot([[-0.95, -9.2], [-0.9, -7.6], [-5.95, -7.6], [-5.95, -11.2]], [[-4.6, -10.85], [-2.95, -10.2], [-1.6, -9.72]]), // prettier-ignore
  birch: plot([[2.4, -13.75], [-0.9, -13.75]], [[-1.1, -12.9], [-0.4, -12.1], [0.7, -11.6], [1.9, -11.75], [2.7, -12.6]]), // prettier-ignore
  // flush against the house under the window: the lawn beside it is open as far as the wooden gate
  door: plot([[1.78, -8.0], [1.78, -6.03], [4.0, -6.03]], [[4.05, -6.75], [3.85, -7.45], [3.2, -7.95], [2.4, -8.2]]), // prettier-ignore
  // the grass walk beside the house: shade plants along its wall, little conifers and flowers along the fence. 2.1 m of grass between them
  shady: plot([[11.55, -4.58], [6.1, -4.58]], [[6.35, -5.2], [7.6, -5.33], [9.2, -5.18], [10.6, -5.33], [11.4, -5.1]]), // prettier-ignore
  row: plot([[6.0, -7.8], [11.6, -7.8]], [[11.4, -7.1], [10, -6.93], [8.4, -7.05], [7, -6.93], [6.2, -7.2]]), // prettier-ignore
};
const only = (k) => Object.fromEntries(Object.entries(PLOTS).map(([n, p]) => [n, p[k]]));
/** the whole ring of each, and only its free side from one end to the other */
export const BEDS = only('ring'),
  FRONTS = only('front');
/** the two wooden boxes beside the house, filled with earth: [x0, x1, z0, z1], y of the earth, y of the rim */
export const BOXES = [S([12.6, 14.94, -4.15, -1.05]), S([12.6, 14.94, -0.15, 3.25])],
  BOX_EARTH = S(0.232),
  BOX_RIM = S(0.26);
const inn = (q, x, z) => G.inside(q, x, z);
/** how high the ground is at x, z (metres): grass, earth, paving. Beds lie BED higher */
export function ground(X, Z) {
  const x = X / SIZE,
    z = Z / SIZE;
  let y = 0;
  const e = 1e-4; // on a border the deeper side counts, or a slope would end in the air
  if (x > -6.2 && x < 6.02 && z > -13.9 && z < -5.97) {
    // down to the wooden gate in one easy slope, not in a step
    const t = min(1, max(0, (x - 3.9) / 2.05));
    y = G.lie(x, z, []) * (1 - t * t * (3 - 2 * t));
  } else if (x > -16.2 - e && x < 12.62 && z > -e && z < 16.84 + e) {
    if (x > 1 && z > G.side(x) - 0.2) y = G.hill(x);
    else if (inn(G.FLOOR, x, z)) y = 0;
    else if (inn(G.GARDEN, x, z)) y = -0.05;
    else if (x < -11.7 + e && z < 4.2) y = (-1.05 * z) / 4.2;
    else if (x < -4.5 + e && z > 4 - e) y = z < 7.2 ? -1.05 : max(G.LOW, -1.05 + ((G.LOW + 1.05) * (z - 7.2)) / 2.7);
    else if (x < 3.64 + e && z > 4 - e) y = G.LOW;
  }
  return y * SIZE;
}
/** a corner grid over a box, for whoever wants to look: [[x, z, y], ...] */
export const survey = ([x0, x1, z0, z1], step = 2) => {
  const L = [];
  for (let x = x0; x <= x1; x += step) for (let z = z0; z <= z1; z += step) L.push([x, z, +ground(x, z).toFixed(2)]);
  return L;
};
/** the ring that nobody leaves, for tools/level.mjs */
export const EDGE = S([[-28.6, -40.6], [2.9, -40.6], [2.9, -14.2], [5.0, -11.4], [5.4, -7.8], [15.4, -7.6], [19.7, -3.2], [31.0, 3.4], [31.0, 16.3], [-15.9, 16.5], [-15.9, -5.3], [-15.9, -13.9], [-28.6, -13.9]]); // prettier-ignore
