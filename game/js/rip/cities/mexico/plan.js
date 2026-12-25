// Where everything is in the café quarter. Metres, x to the east, z to the south, y up. You arrive in the south and look north.
//
//              . deco .                 the ice cream shop in the round corner house, a street on either side of it
//       verde            libros         the green house with the flower stand; the bookshop
//    jugos                    |
//  patio =arch=    O          | café    O the round park: the bowl, and the water in a ring round it
//    papel                    |
//       azul             pan            the bakery
//         tortillas   peluquería
//            |  toys  camotes |
//            |      bus       |
import { plan, wall, spot, paths } from '../kit/plan.js';
const { PI, sin, cos } = Math;
export const G = plan({
  verde: wall([-11.2, -4.9], [-6.2, -9.9], 7.0, 5),
  libros: wall([6.2, -9.9], [11.2, -4.9], 6.6, 5),
  cafe: wall([11.2, -4.9], [11.2, 4.9], 7.2, 5),
  pan: wall([11.2, 4.9], [7.3, 8.8], 6.5, 5),
  pelo: wall([7.3, 8.8], [4.6, 11.5], 9.2, 5),
  este: wall([4.6, 11.5], [4.6, 19.5], 6.2, 5),
  oeste: wall([-4.6, 19.5], [-4.6, 11.5], 6.9, 5),
  tortillas: wall([-4.6, 11.5], [-7.9, 8.2], 4.1, 5),
  azul: wall([-7.9, 8.2], [-11.2, 4.9], 7.3, 5),
  papel: wall([-11.2, 4.9], [-11.2, 1.3], 3.5, 4),
  arco: wall([-11.2, 1.3], [-11.2, -1.3], 3.5, 2.2),
  jugos: wall([-11.2, -1.3], [-11.2, -4.9], 3.5, 4),
  nw: wall([-6.2, -9.9], [-6.8, -17.6], 6.4, 4),
  ne: wall([6.8, -17.6], [6.2, -9.9], 7.4, 4),
  nw2: wall([-6.8, -17.6], [-6.9, -25.3], 5.2, 4),
  ne2: wall([6.9, -25.3], [6.8, -17.6], 6.1, 4),
  fondo: wall([-7.0, -25.2], [7.0, -25.2], 3.4, 3),
  deco: { at: [0, 0, -11.4], rot: 0, size: [6, 10, 10] },
  flores: { at: [-7.62, 0, -6.32], rot: 45, size: [2.6, 2.3, 1.2] },
  juguetes: { at: [-3.85, 0, 14.6], rot: 90, size: [2.4, 2.3, 1.1] },
  camotes: { at: [3.0, 0, 10.6], rot: -100, size: [1.5, 1.1, 0.8] },
  bus: { at: [0.4, 0, 19.9], rot: 180, size: [6.6, 2.6, 2.1] },
  fila: { at: [-22.2, 0, -0.4], rot: 90, size: [8.8, 4, 4] },
}); // prettier-ignore
/** the ring of water round the bowl: radii of its two rims, half the width of a gap in metres */
export const WATER = { r0: 2.9, r1: 4.05, gap: 0.95, h: 0.38 };
/** beds in the four corners of the park: radii, and half their angle */
export const BED = { r0: 5.75, r1: 7.05, a: 0.52 };
export const STREET = { r0: 7.35, r1: 9.25 };
export const BOWL_AT = { x: 0, y: 0, z: 0, yaw: PI / 2 };
export const ROOM = { min: [-4.2, 0, -5.0], max: [4.2, 4.2, 5.0] };
export const SPAWN = { x: 0.2, y: 0, z: 17.2, yaw: PI };
/** the courtyard behind the arch: x from the houses to the back wall, z from side to side */
export const PATIO = { x0: -22.2, x1: -15.2, z0: -4.8, z1: 4.0 };
export const BASIN = { x: -20.9, z: -2.9 };
export const DOORS = {
  leave: { x: -1.5, y: 0, z: 18.7, yaw: PI, r: 1.4, name: 'Map', go: ['tour', {}] },
  stand: { ...G.facing('juguetes', -0.6, 0.62), r: 1.1, name: 'Stand', go: ['tour', { stand: 'mexico' }] },
};
const at = (r, a) => [cos(a) * r, sin(a) * r],
  look = (x, z, tx = 0, tz = 0) => Math.atan2(tx - x, tz - z);
/** the four benches of the park, their backs to the beds */
export const BENCHES = [0.25, 0.75, 1.25, 1.75].map((k) => {
  const [x, z] = at(5.42, k * PI);
  return { x, z, yaw: look(x, z) };
});
const B = (i, t) => {
  const { x, z, yaw } = BENCHES[i];
  return [x + cos(yaw) * t, z - sin(yaw) * t, yaw];
};
/** tables of the café: x, z, r of the parasol */
export const TABLES = [[9.3, -3.4], [9.35, -0.9], [9.3, 1.5], [9.35, 3.75]]; // prettier-ignore
const seat = (id, tag, x, z, yaw, h, y) => spot(id, tag, x, z, yaw, { h, y });
export const SEATS = [
  ...BENCHES.flatMap((_, i) => [-0.38, 0.38].map((t, k) => seat(`park-${i + 1}${'ab'[k]}`, 'bench', ...B(i, t), 0.43))),
  ...TABLES.slice(0, 3).flatMap(([x, z], i) => [seat(`cafe-${i + 1}a`, 'cafe', x, z - 0.72, 0, 0.45), seat(`cafe-${i + 1}b`, 'cafe', x, z + 0.72, PI, 0.45)]),
  seat('patio-bench', 'bench', -18.4, -4.2, 0, 0.43),
  seat('roof-chair', 'roof', -13.6, 3.6, PI / 2, 0.45, 3.5),
]; // prettier-ignore
const S = (id, tag, x, z, yaw, y) => spot(id, tag, x, z, yaw, { y });
export const STANDS = [
  // who keeps a shop
  G.stand('flower-seller', 'keeper', 'flores', 0.95, 1.05),
  G.stand('toy-seller', 'keeper', 'juguetes', 1.6, 0.1),
  G.stand('sweet-potatoes', 'cook', 'camotes', -1.25, 0.1, { turn: 0.9 }),
  G.stand('juice', 'cook', 'jugos', 0.3, -0.85),
  G.stand('waiter', 'keeper', 'cafe', -2.35, 0.75),
  G.stand('baker', 'keeper', 'pan', 1.65, 0.6),
  G.stand('bookseller', 'keeper', 'libros', 2.3, 0.6),
  // round the bowl: the two who battle, and who watches
  S('bowl-a', 'bowl', -2, 0, PI / 2),
  S('bowl-b', 'bowl', 2, 0, -PI / 2),
  S('watch-1', 'watch', -1.45, -2.2, 0.55),
  S('hero', 'hero', 0, -2.5, 0),
  S('watch-3', 'watch', 1.45, -2.2, -0.55),
  S('watch-4', 'watch', -1.5, 2.2, PI - 0.55),
  S('watch-5', 'watch', 1.5, 2.2, PI + 0.55),
  // the rest of the place
  G.stand('flowers-look', 'look', 'flores', -0.4, 1.5, { turn: PI }),
  G.stand('toys-look', 'look', 'juguetes', 0.35, 1.45, { turn: PI }),
  G.stand('sweet-potatoes-queue', 'queue', 'camotes', 0.2, 1.3, { turn: PI }),
  G.stand('bakery-window', 'look', 'pan', -0.9, 0.85, { turn: PI }),
  G.stand('books-look', 'look', 'libros', -1.6, 1.75, { turn: PI }),
  G.stand('ice-cream', 'queue', 'deco', 0.6, 1.7, { turn: PI }),
  G.stand('juice-queue', 'queue', 'jugos', 0.1, 0.95, { turn: PI }),
  G.stand('paper-window', 'look', 'papel', 0.6, 0.9, { turn: PI }),
  G.stand('tortillas-queue', 'queue', 'tortillas', -0.6, 1.0, { turn: PI }),
  G.stand('blue-door', 'idle', 'azul', -1.1, 0.6),
  G.stand('barber', 'idle', 'pelo', 1.2, 0.55),
  S('bus-stop', 'queue', 2.6, 17.9, PI + 0.4),
  S('street-west', 'idle', -7.6, 1.9, PI / 2),
  G.stand('street-east', 'lean', 'ne', 1.05, 0.42),
  S('hopscotch', 'practise', 1.6, 13.4, PI),
  S('patio-sweep', 'sweep', -17.6, 1.2, -PI / 2),
  S('roof-look', 'roof', -11.75, 0.2, PI / 2, 3.5),
  S('roof-plants', 'roof', -12.6, -3.6, PI / 2, 3.5),
]; // prettier-ignore
export const STAND = { ...G.facing('juguetes', -0.6, 1.35, { turn: PI }) };
export const HIDE = { x: BASIN.x + 0.35, y: 0.8, z: BASIN.z + 0.1, r: 1.5, words: 'Look into the water' };
export const HERO_AT = { x: -4.75, y: 0, z: -14.2, yaw: 0.2 };
const P = [
  [0.2, 17.2], // 0 where you arrive
  [0.2, 13.6],
  [0, 10.0], // 2 the ring street, south
  [0, 6.2],
  [0, 4.95], // 4 the walk round the water: south
  [-4.95, 0], // 5 west
  [0, -4.95], // 6 north
  [4.95, 0], // 7 east
  [-3.28, 3.28], [-3.28, -3.28], [3.28, -3.28], [3.28, 3.28], // 8 to 11, between them
  [-6.3, 0], [0, -6.3], [6.3, 0], // 12 west, 13 north, 14 east, out of the park
  [-8.6, 0], // 15 the ring street: west
  [-6.2, 6.2], [-7.9, 3.4], // 16, 17 south west
  [-8.4, -3.1], [-5.4, -6.5], // 18, 19 north west, past the flowers
  [-3.0, -8.2], [0, -8.9], [3.0, -8.2], // 20 to 22 north
  [6.0, -6.3], [7.9, -4.1], // 23, 24 north east
  [7.9, 0], [7.9, 3.4], [6.2, 6.0], // 25 to 27 east
  [3.4, 8.0], [-3.4, 8.6], // 28, 29
  [-10.4, 0], [-13.4, 0], [-16.6, 0], // 30 to 32 through the arch
  [-18.6, -1.4], [-18.9, 1.5], // 33, 34 the courtyard
  [-4.7, -11.6], [-4.7, -14.8], [3.3, -11.0], [4.7, -14.8], // 35 to 38 the two streets
  [-4.8, -19.8], [-3.2, -22.9], [3.2, -22.6], [4.6, -19.8], [0.2, -22.0], // 39 to 43 the lane behind
]; // prettier-ignore
export const PATHS = paths(P, [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 8], [8, 5], [5, 9], [9, 6], [6, 10], [10, 7], [7, 11], [11, 4], [5, 12], [6, 13], [7, 14], [12, 15],
  [15, 17], [17, 16], [16, 29], [29, 2], [2, 28], [28, 27], [27, 26], [26, 25], [25, 14], [25, 24], [24, 23], [23, 22], [22, 21], [21, 13],
  [21, 20], [20, 19], [19, 18], [18, 15], [15, 30], [30, 31], [31, 32], [32, 33], [32, 34], [33, 34], [20, 35], [35, 36], [22, 37], [37, 38],
  [36, 39], [39, 40], [40, 43], [43, 41], [41, 42], [42, 38],
]); // prettier-ignore
export const EDGE = [
  [-4.7, 20.1], [-4.7, 11.55], [-4.65, 11.5], [-8.05, 14.95], [-11.35, 11.65], [-7.95, 8.25], [-11.25, 5.0], [-15.2, 4.95], [-15.2, 4.05], [-22.25, 4.05], [-22.25, -4.85], [-15.2, -4.85], [-15.2, -4.95], [-11.25, -5.0], [-6.3, -9.95],
  [-6.85, -17.6], [-6.95, -25.25], [6.95, -25.25], [6.85, -17.6], [6.3, -9.95], [11.25, -5.0], [11.25, 4.95], [4.7, 11.55], [4.7, 20.1],
]; // prettier-ignore
export const BOX = { min: [-23, 0, -26], max: [16.5, 11, 23] };
