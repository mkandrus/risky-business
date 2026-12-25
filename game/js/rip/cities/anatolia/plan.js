// Where everything is in the cave hotels. Metres, x to the east, z to the south, y up.
//
// The place is a theatre: the bowl on the biggest terrace, the valley with its balloons on the open side (north and east), and round the other
// two sides the rock, in steps like rows of seats. From every step you see the bowl below and the valley behind it, so nobody gets lost. One walks
// round it once: arrive - bowl - breakfast - upper terrace - down the long stair - arrive.
//
//                         valley, balloons, first sun from the right
//       stair .  potter . . . . garden, y -2.2 . . . . . . . stair |
//       +-----------------+----------------------------------+     | dovecotes
//   the | breakfast       |                                  |     |
//   tall|  y 2.1          |        O the bowl, y 0           steps | arrival, y 1.05
//   rock|          stair _|                                  |     |   the balloon you came with
//       +--------stair----+----------------------------------+-----+
//    rock with|   upper terrace, y 4.2, over the lamp room   | long stair
//    a roof   |    doors, doors, doors in pointed rocks      |
import { plan, spot, paths } from '../kit/plan.js';
const { PI, atan2 } = Math;
/** the heights: garden, bowl, breakfast, upper terrace, arrival, roofs of the rocks */
export const Y = { g: -2.2, a: 0, b: 2.1, c: 4.2, d: 1.05, r: 7.5 };
/** terraces: [x0, z0, x1, z1] */
export const A = [-7.5, -6.8, 9, 6.6];
export const B = [-17.5, -7, -7.5, 5];
export const CC = [-7.5, 6.6, 5.5, 14.5];
export const CW = [-18, 5, -7.5, 14.5];
export const D = [9, -7.2, 18, 13];
export const GARDEN = [-17, -14.3, 9, -6.8];
/** the room inside the rock: x0, x1, its front and its back, how high */
export const ROOM_IN = { x0: -5.7, x1: 1.0, z0: 7.15, z1: 12.3, h: 3.05, doors: [-0.35, -4.35], win: -2.35 };
export const NICHE = { x: 3.55, w: 2.0, h: 2.35, d: 1.3 };
/** the potter's cave under the breakfast terrace: opening and depth */
export const POT = { x0: -13.6, x1: -9.2, d: 3.6, h: 2.6 };
/** the tall rock, and the one with a roof to sit on */
export const T1 = { x: -17.6, z: -2 };
export const T2 = { x: -15.4, z: 9.1, r: 2.35 };
/** the balloon that hangs on two ropes over the garden: the middle of its basket's floor. Its ropes: from the ledge of the tall rock, down to the arrival */
export const HANG = { x: -3, y: 4.9, z: -11 };
export const ROPES = [
  [
    [-14.15, Y.r + 0.04, -3.9],
    [-4.4, 5.62, -10.6],
  ],
  [
    [-1.6, 5.62, -10.6],
    [9.35, Y.d + 0.62, -6.75],
  ],
];
/** houses for pigeons in the garden: [x, z, the height of its roof] */
export const DOVES = [[6.6, -10.9, 1.25], [2.9, -11.3, 1.5], [-0.9, -11.2, 1.75], [-4.7, -10.8, 2.0]]; // prettier-ignore
export const STAIR = {
  ab: { at: [-7.5, 0, 4.2], rot: 90, n: 11, rise: 2.1 / 11, go: 3.1 / 11, w: 1.6 },
  bc: { at: [-10.95, Y.b, 5], rot: 180, n: 11, rise: 2.1 / 11, go: 3.15 / 11, w: 1.5 },
  cd: { at: [10, Y.d, 9.8], rot: 90, n: 16, rise: 3.15 / 16, go: 4.5 / 16, w: 1.6 },
  da: { at: [7.5, 0, 3.1], rot: -90, n: 5, rise: 0.21, go: 0.3, w: 3.8 },
  ag: { at: [2.1, Y.g, -7.65], rot: -90, n: 11, rise: 0.2, go: 0.3, w: 1.6 },
  gb: { at: [-15.9, Y.g, -13.1], rot: 180, n: 21, rise: 4.3 / 21, go: 0.3, w: 1.6, cut: 0.2 },
};
export const G = plan({
  balloon: { at: [15.4, Y.d, 8.7], rot: -120 },
  niche: { at: [NICHE.x, 0, 6.5], rot: 180 },
});
export const BOWL_AT = { x: 0, y: 0, z: 0, yaw: PI / 2 };
export const ROOM = { min: [-4.2, 0, -5.0], max: [4.2, 4.2, 5.0] };
/** you arrive with the bowl right before you, the tall rock to its left and the balloons to its right */
export const SPAWN = { x: 12.4, y: Y.d, z: 4.0, yaw: atan2(-12.4, -6.9) };
export const DOORS = {
  leave: { ...G.facing('balloon', 0, 1.0), r: 1.4, name: 'Map', go: ['tour', {}] },
  stand: { ...G.facing('niche', 0, 0.2), r: 1.2, name: 'Stand', go: ['tour', { stand: 'anatolia' }] },
};
export const STAND = { ...G.facing('niche', 0, 1.1, { turn: PI }) };
export const HIDE = { x: 5.6, y: Y.g + 0.4, z: -12.6, r: 1.5, words: 'Look under the vine' };
export const HERO_AT = { x: -11.2, y: Y.g, z: -11.7, yaw: PI / 2 };
const S = (id, tag, x, z, yaw, y) => spot(id, tag, x, z, yaw, { y });
const seat = (id, tag, x, z, yaw, y, h = 0.42) => spot(id, tag, x, z, yaw, { h, y });
export const SEATS = [
  seat('bowl-sofa', 'sofa', -6.78, -4.6, PI / 2, Y.a),
  seat('bowl-sofa-3', 'sofa', -6.78, -3.5, PI / 2, Y.a),
  seat('rug', 'rug', -3.3, 3.25, atan2(3.3, -3.25), Y.a, 0),
  seat('rug-2', 'rug', 3.05, -3.4, atan2(-3.05, 3.4), Y.a, 0),
  seat('wheel', 'wheel', -10.36, -7.72, -PI / 2, Y.g, 0.4),
  seat('bowl-sofa-2', 'sofa', 8.32, -4.6, -PI / 2, Y.a),
  seat('lamp-sofa', 'sofa', -4.9, 9.5, PI / 2, Y.a),
  seat('breakfast-seat', 'table', -10.68, -3.9, PI / 2, Y.b, 0.47),
  seat('door-sofa', 'sofa', -0.35, 13.2, PI, Y.c),
  seat('view-sofa', 'sofa', 13.3, -6.02, 0, Y.d),
]; // prettier-ignore
export const STANDS = [
  S('bowl-a', 'bowl', -2, 0, PI / 2),
  S('bowl-b', 'bowl', 2, 0, -PI / 2),
  S('watch-1', 'watch', -1.45, -2.2, 0.55),
  S('hero', 'hero', 0, -2.5, 0),
  S('watch-3', 'watch', 1.45, -2.2, -0.55),
  S('watch-4', 'watch', -1.5, 2.2, PI - 0.55),
  S('watch-5', 'watch', 1.5, 2.2, PI + 0.55),
  // the rest of the place
  S('practise-corner', 'practise', 5.4, 1.2, -PI / 2),
  S('stand-look', 'look', 3.5, 4.75, 0),
  S('balloon-crew', 'work', 13.6, 7.6, PI + 0.5, Y.d),
  S('view', 'look', 11.6, -5.9, PI, Y.d),
  S('breakfast-serve', 'work', -9.9, -6.12, 0, Y.b),
  S('terrace-look', 'look', -12.4, -5.9, PI, Y.b),
  S('oven', 'work', -9.85, 1.75, 1.07, Y.b),
  S('rail', 'look', -2.0, 7.55, PI, Y.c),
  S('potter', 'work', -11.1, -8.5, 0, Y.g),
  S('pots-look', 'look', -8.3, -8.95, 0, Y.g),
  S('doves', 'work', 1.0, -9.55, PI - 0.2, Y.g),
  S('vines', 'work', -6.4, -11.9, PI, Y.g),
];
/** the two ends of a stair: one tread before it, and on its last tread */
const ends = (k) => {
    const { at: [x, y, z], rot, n, rise, go } = STAIR[k], a = (rot * PI) / 180, p = (d, h) => [x - Math.sin(a) * d, z - Math.cos(a) * d, y + h]; // prettier-ignore
    return [p(-go, 0), p((n - 1) * go + 0.04, n * rise)];
  },
  [ab0, ab1] = ends('ab'), [bc0, bc1] = ends('bc'), [cd0, cd1] = ends('cd'), [da0, da1] = ends('da'), [ag0, ag1] = ends('ag'), [gb0, gb1] = ends('gb'); // prettier-ignore
const P = [
  [12.6, 4.6, Y.d], // 0 where you arrive
  da1, da0, // 1, 2 the steps to the bowl
  [4.0, 3.4, 0], [-3.6, 3.6, 0], [-3.6, -3.6, 0], [4.0, -3.6, 0], // 3 to 6 round the bowl
  ab0, ab1, // 7, 8 the stair to breakfast
  bc0, bc1, // 9, 10 and on, to the upper terrace
  [-9, 10.4, Y.c], [-3, 10.2, Y.c], [2, 10.2, Y.c], // 11 to 13
  cd1, cd0, // 14, 15 down the long stair
  [6.25, -5.6, 0], ag1, ag0, // 16 to 18 down to the garden
  [-0.6, -9.0, Y.g], [-8.4, -9.3, Y.g], [-14.0, -13.2, Y.g], // 19 to 21
  gb0, gb1, // 22, 23 the long way up to breakfast
  [-12.4, 1.2, Y.b], [-12.7, -5.85, Y.b], // 24, 25 breakfast
  [11.75, -2.3, Y.d], [11.4, -5.0, Y.d], [13.4, -2.1, Y.d], // 26 to 28 where the guests wait
  [-0.35, 4.9, 0], [-0.35, 8.2, 0], [-4.35, 8.2, 0], [-4.35, 5.5, 0], // 29 to 32 through the lamp room
  [-6.6, -9.6, Y.g], // 33 before the vines
]; // prettier-ignore
export const PATHS = paths(P, [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3], [4, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 0],
  [6, 16], [16, 17], [17, 18], [18, 19], [19, 20], [20, 21], [21, 22], [22, 23], [23, 25], [25, 24], [24, 8], [0, 26], [26, 27], [26, 28], [4, 29], [3, 29], [29, 30], [30, 31], [31, 32], [32, 4], [19, 33], [33, 20],
]); // prettier-ignore
export const EDGE = [
  [-17.0, -14.2], [8.9, -14.2], [8.9, -7.1], [17.7, -7.1], [17.7, 12.8], [16.1, 12.8], [16.1, 15.8], [9.4, 15.8], [9.4, 14.4], [5.6, 14.4], [-17.7, 14.4], [-17.7, 5], [-17.3, 4.6], [-17.3, -7.1],
]; // prettier-ignore
export const BOX = { min: [-22, -2.4, -15], max: [18.6, 14, 18] };
