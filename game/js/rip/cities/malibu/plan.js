// Where everything is on the beach. Metres, x to the east, z to the south, y up. You arrive in the car park in the south.
//
//      sea   buoys    sea            sea
//   cove =arch=   .  the water's edge  .        truck
//   ledge       tower \\      court (net)     low dunes, a rope, the creek
//   cliff                O the bowl         boat house
//   trail     kites          \\  boards       racks
//          driftwood    snack hut    \\ steps   ramp
//   --- low wall ------------------------------------------
//   cars   cars     cars    van   you arrive   bus stop      the car park, 1.75 m over the sand
//                 the coast highway, poles, bare hills
// You arrive in the south east and look north west, along the beach: over the bowl to the tower, behind it the strand and the point.
import { plan, spot, paths } from '../kit/plan.js';
import { sandAt } from './ground.js';
const { PI } = Math;
/** how high the car park lies over the sand, and where the wall between them stands. High enough that you look over everything on the beach at the sea */
export const TOP = 1.75,
  WALL = 14.5;
export const G = plan({
  tower: { at: [-7.2, 0, -8.8], rot: 118, size: [3.7, 1.9, 4.1] },
  court: { at: [8.2, 0, -7.2], rot: 0, size: [9, 2.25, 4.8] },
  hut: { at: [1.4, 0, 11.3], rot: 180, size: [6, 2.75, 3.1] },
  shed: { at: [17.2, 0, 5.2], rot: 0, size: [4.2, 3.0, 7.6] },
  kites: { at: [-7.6, 0, 10.2], rot: 142, size: [2.6, 2.4, 1.7] },
  van: { at: [7.6, TOP, 17.5], rot: 90, size: [4.9, 2.0, 1.9] },
  bus: { at: [17.4, TOP, 18.6], rot: 180, size: [3.4, 2.5, 1.3] },
  steps: { at: [12.9, 0, 11.48], rot: 180, size: [3.4, TOP, 2.32] },
});
/** the ledge of the headland: how high it is */
export const LEDGE = 3.2;
export const BOWL_AT = { x: 0, y: 0, z: 0, yaw: PI / 2 };
export const ROOM = { min: [-4.2, 0, -5.0], max: [4.2, 4.2, 5.0] };
// turned past the bowl: it stands to the right of you with the tower and the point behind it, the hills are on the left
export const SPAWN = { x: 12.9, y: TOP, z: 14.7, yaw: PI + 0.94 };
export const HIDE = { x: -18.6, y: 0.9, z: -14.6, r: 1.6, words: 'Look into the pool' };
export const DOORS = {
  leave: { ...G.facing('bus', 0, 0.1), r: 1.4, name: 'Map', go: ['tour', {}] },
  stand: { ...G.facing('kites', 0, 0.62), r: 1.2, name: 'Stand', go: ['tour', { stand: 'malibu' }] },
};
export const STAND = { ...G.facing('kites', 0, 1.35, { turn: PI }) };
export const HERO_AT = { x: -17.6, y: 0, z: -10.6, yaw: 1.4 };
const S = (id, tag, x, z, yaw, y = sandAt(x, z)) => spot(id, tag, x, z, yaw, { y });
/** two crates at the small table under the shade, a game between them */
export const SEATS = [spot('table-a', 'table', 2.23, 6.15, 0.76, { h: 0.42 }), spot('table-b', 'table', 3.37, 7.15, -2.2, { h: 0.42 })]; // prettier-ignore
export const STANDS = [
  // who has a post
  G.stand('hut-cook', 'cook', 'hut', -0.55, -0.78),
  S('boats', 'mend', 14.6, -0.6, -2.4),
  S('tower-foot', 'idle', -4.4, -6.3, 0.5),
  S('pools', 'draw', -11.0, -10.4, -1.9),
  // round the bowl: the two who battle, and who watches
  S('bowl-a', 'bowl', -2, 0, PI / 2),
  S('bowl-b', 'bowl', 2, 0, -PI / 2),
  S('watch-1', 'watch', -1.45, -2.2, 0.55),
  S('hero', 'hero', 0, -2.5, 0),
  S('watch-3', 'watch', 1.45, -2.2, -0.55),
  S('watch-4', 'watch', -1.5, 2.2, PI - 0.55),
  S('watch-5', 'watch', 1.5, 2.2, PI + 0.55),
  // at the water
  S('castle', 'dig', 1.75, -8.6, 2.2),
  S('castle-2', 'dig', 4.6, -7.7, -2.7),
  S('water-1', 'dig', 0.9, -8.9, -2.5),
  S('shore', 'shore', -0.8, -8.0, PI),
  S('board', 'shore', 6.6, -10.1, 2.7),
  S('court', 'court', 6.1, -6.4, 1.2),
  // the hut and the rest
  G.stand('counter-1', 'queue', 'hut', -1.15, 1.08, { turn: PI }),
  G.stand('counter-2', 'queue', 'hut', 0.5, 0.95, { turn: PI }),
  G.stand('kites-look', 'look', 'kites', -0.7, 1.2, { turn: PI }),
  S('news', 'look', 15.3, 10.5, 0.45),
];
const P = [
  [12.9, 15.7, TOP], // 0 where you arrive
  [12.9, 13.55, TOP],
  [12.9, 11.0], // 2 the foot of the steps, then the boards
  [11.2, 8.9],
  [9.3, 6.5], // 4
  [6.3, 4.3], // 5 the corner of the deck
  [2.6, 3.4], [-0.6, 4.4], [-3.6, 3.2], // 6 to 8 round the bowl: south
  [-4.2, 0.4], // 9 west
  [-3.3, -3.6], [0, -4.1], [3.3, -3.6], // 10 to 12 north
  [4.4, 0], // 13 east
  [-0.8, 5.2], [-0.8, 7.4], [-0.8, 9.6], // 14 to 16 between the tables
  [1.7, 9.7], [5.2, 9.8], [5.0, 6.5], // 17 to 19 along the porch
  [-4.6, 5.4], [-6.0, 7.8], // 20, 21 to the kites
  [-8.0, 6.2], [-13.6, 8.4], [-16.6, 10.9], // 22 to 24 the fire, the foot of the trail
  [-2.2, -6.0], [-0.6, -7.4], [2.4, -7.0], [5.6, -5.4], // 25 to 28 the open sand
  [6.2, -9.0], // 29
  [-6.6, -4.4], [-9.6, -5.4], [-10.4, -9.2], [-12.4, -11.0], [-16.2, -11.0], // 30 to 34 past the tower, through the arch
  [7.4, 1.6], [9.8, 0.4], [13.0, 0.8], // 35 to 37 towards the boats
  [14.0, 10.2], [16.6, 9.6], // 38, 39
  [4.3, 2.2], [-8.6, 8.6], // 40, 41 past the planter, round the fire
];
export const PATHS = paths(P.map(([x, z, y]) => [x, z, y ?? sandAt(x, z)]), [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 40], [40, 5], [7, 14], [14, 15],
  [15, 16], [16, 17], [17, 18], [18, 19], [19, 5], [8, 20], [20, 21], [21, 22], [22, 41], [41, 23], [23, 24], [10, 25], [11, 25], [25, 26], [26, 27], [27, 28],
  [28, 12], [28, 29], [25, 30], [30, 31], [31, 32], [32, 33], [33, 34], [5, 35], [35, 36], [36, 37], [2, 38], [38, 39],
]); // prettier-ignore
export const EDGE = [[-20.55, 20.8], [-20.55, -19.4], [16.5, -19.4], [20.5, -8], [20.5, 20.8]]; // prettier-ignore
export const BOX = { min: [-24, -1, -22], max: [24, 12, 23] };
