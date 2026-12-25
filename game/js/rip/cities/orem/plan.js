// Where everything is in the mall. Metres, x to the east, z to the south, y up. One floor. You come in from the south and look north.
//
//                      ===== the tree house, =====
//                      | the bones of a dinosaur |
//                          fish  |   | arcade
//                  sweets  books |   | tops        fries   noodles
//   the big  |  ~          -------   -------                          ||  the
//   store    | stream  ==  candles  O  glasses  ==    food court      ||  mountains
//            |  ~          -------   -------                          ||
//                  climb   shoes |   | violins     pizza   soda
//                          coats |   | hair
//                               doors
import { plan, wall, spot, paths } from '../kit/plan.js';
const { PI, atan2, sin, cos } = Math;
/** the halls: half as wide · the court: half as wide, height of its walls, of its ceiling, of the glass over the middle · low: height of a shop */
export const H = { w: 3.6, c: 9, wall: 7.7, ceil: 8.5, top: 10.4, low: 3.4, up: 3.7, side: 7.1 };
/** the four halls that leave the court: how long, where the vault begins (one can stand on the ledge under it) and how much it rises, the wall of the room at its other end */
export const ARMS = {
  south: { l: 8, y: 4.8, r: 1.15, end: 5.95, bands: 4 },
  north: { l: 5.6, y: 4.8, r: 1.15, end: 7.4, bands: 3 },
  west: { l: 5.5, y: 5.2, r: 1.25, end: 5.8, bands: 3, windows: 1 },
  east: { l: 3, y: 4.8, r: 1.15, end: 5.95, bands: 1 },
};
/** the rooms at the ends: x0, z0, x1, z1 */
export const STREAM = { x0: -21, z0: -5.6, x1: -14.5, z1: 5.6, h: 5.8, w0: -19.3, w1: -16.3, bed: -0.17, water: -0.12 };
export const TREES = { x0: -6.8, z0: -25.5, x1: 6.8, z1: -14.6, h: 7.4 };
export const FOODS = { x0: 12, z0: -7.6, x1: 21, z1: 7.6, h: 5.95, h1: 8.1 };
/** how high the roof of the food court is */
export const roofAt = (x) => FOODS.h + ((FOODS.h1 - FOODS.h) * (x - FOODS.x0)) / (FOODS.x1 - FOODS.x0);
export const POST = { at: 4.6, foot: 1.7 };
/** a front in the wall z = k that looks south (s 1) or north (-1), and one in x = k that looks east or west. a < b */
const alongX = (a, b, k, s, d) => (s > 0 ? wall([a, k], [b, k], H.low, d) : wall([b, k], [a, k], H.low, d)),
  alongZ = (a, b, k, s, d) => (s > 0 ? wall([k, b], [k, a], H.low, d) : wall([k, a], [k, b], H.low, d)),
  { w, c } = H;
export const G = plan({
  // round the court
  books: alongX(-c, -w, -c, 1, 1.5),
  tops: alongX(w, c, -c, 1, 1.8),
  shoes: alongX(-c, -w, c, -1, 1.5),
  violins: alongX(w, c, c, -1, 1),
  candles: alongZ(-c, -w, -c, 1, 1),
  yarn: alongZ(w, c, -c, 1, 1),
  glasses: alongZ(-c, -w, c, -1, 1),
  records: alongZ(w, c, c, -1, 1.5),
  // the halls
  coats: alongZ(9, 14.4, -w, 1, 1.5),
  hair: alongZ(9, 15, w, -1, 1.5),
  fish: alongZ(-14.6, -9, -w, 1, 1.5),
  arcade: alongZ(-14.6, -9, w, -1, 6),
  sweets: alongX(-14.5, -9, -w, 1, 4),
  climb: alongX(-14.5, -9, w, -1, 1),
  // the rooms
  quilts: alongX(-21, -14.5, 5.6, -1, 1.5),
  library: alongZ(-24, -15.6, -6.8, 1, 1),
  dance: alongZ(-24, -16.2, 6.8, -1, 1),
  mural: alongX(-6.8, 6.8, -25.5, 1, 1),
  fry: alongX(12.4, 16.6, -7.6, 1, 2.4),
  cups: alongX(16.6, 20.8, -7.6, 1, 2.4),
  soda: alongX(12.4, 16.4, 7.6, -1, 2.4),
  pizza: alongX(16.4, 20.8, 7.6, -1, 2.4),
  // what stands about
  pretzel: { at: [7.1, 0, 5.4], rot: -90, size: [2.7, 2.4, 2.1] },
  cocoa: { at: [-7.1, 0, -5.2], rot: 90, size: [2.3, 2.3, 1.2] },
  booth: { at: [10.5, 0, -2.95], rot: 0, size: [1.9, 2.15, 1.1] },
  // the wild end
  tree: { at: [-3.0, 0, -21.2], rot: 0 },
  bones: { at: [3.5, 0, -21.0], rot: 0 },
  log: { at: [4.5, 0, -16.1], rot: 82 },
  ball: { at: [-0.15, 0, -18.5], rot: 0 },
  bridge: { at: [-17.8, 0, 0], rot: 0 },
  store: { at: [-21, 0, 0], rot: 90, size: [11.2, 5.8, 4] },
  footbridge: { at: [-13.7, 0, 0], rot: 0 },
  board: { at: [-2.75, 0, 8.3], rot: 25 },
  hooks: wall([-w, 17], [-w, 14.4], H.low, 1),
  sledges: wall([w, 15], [w, 17], H.low, 1),
  coins: { at: [12, 0, 5.7], rot: 90 },
  gate: { at: [0, 0, 17], rot: 180, size: [7.2, 5.95, 1] },
});
export const BOWL_AT = { x: 0, y: 0, z: 0, yaw: PI / 2 };
export const ROOM = { min: [-3.6, 0, -6.4], max: [3.6, 4.5, 6.4] };
/** a little to the right, so that nobody stands before the bowl */
export const SPAWN = { x: 1.1, y: 0, z: 11.4, yaw: PI - 0.16 };
const look = (x, z, tx = 0, tz = 0) => atan2(tx - x, tz - z);
/** leather armchairs between the posts, in pairs · benches with green cushions · tubs with a fig tree · low ones */
export const CHAIRS = [[-5.0, -1.05], [-5.0, 1.05], [5.0, -1.05], [5.0, 1.05]].map(([x, z]) => ({ x, z, yaw: look(x, z) })); // prettier-ignore
export const BENCHES = [[-2.9, -5.3, 0], [2.9, -5.3, 0], [-2.7, 11.2, PI / 2], [-11.7, 2.5, PI], [-15.65, 2.6, -PI / 2]].map(([x, z, yaw]) => ({ x, z, yaw })); // prettier-ignore
export const FIGS = [[-7.9, 7.8, 1.2], [7.9, -7.9, 1.2], [-8.0, 3.4, 1.0], [16.4, 0, 1.25], [-13.5, -2.75, 0.9], [-2.85, -13.7, 0.85], [-2.9, 13.35, 0.9]]; // prettier-ignore
export const TUBS = [[-3.45, 5.5], [3.45, 5.5], [-4.6, 6.1], [6.1, 3.2], [-6.3, -2.9], [2.75, 9.9], [12.75, -5.6]]; // prettier-ignore
/** the machines of the arcade: x, z, yaw */
export const MACHINES = [[9.1, -11.4, -PI / 2], [9.1, -12.35, -PI / 2], [9.1, -13.3, -PI / 2], [4.75, -14.1, 0], [5.65, -14.1, 0], [6.55, -14.1, 0], [7.45, -14.1, 0]]; // prettier-ignore
/** posts with lamps · pinches of sugar, from the pretzels to where they lead */
export const LAMPS = [[-9.7, -2.95], [2.75, -11.2], [2.75, 14.2]]; // prettier-ignore
export const SUGAR = [[5.85, 4.5], [5.5, 3.1], [4.5, 2.4], [3.7, 0.9], [3.6, -1.4], [3.3, -3.4], [1.9, -5.0], [1.6, -7.2], [1.8, -9.2], [1.5, -11.2], [1.7, -13.1], [2.2, -14.8], [2.8, -15.9], [3.6, -16.2], [4.6, -16.1], [5.6, -16.0]]; // prettier-ignore
/** the tables of the food court, two pushed together or one alone: x, z, and whether somebody has pulled up a third chair, on which side */
export const TABLES = [[13.9, -4.5], [13.9, -3.56, 1], [18.5, -5.0, 1], [19.3, -2.7, -1], [19.3, -1.76], [16.75, -1.75], [18.6, 0.4], [16.75, 1.75], [19.3, 2.5], [19.3, 3.44, 1], [14.1, 3.2, -1], [14.1, 4.14]]; // prettier-ignore
/** lamps of enamel over them */
export const PENDANTS = [[13.9, -4.0, '#e8447a'], [19.3, -2.2, '#2f9d8f'], [18.5, 0.4, '#f2b03a'], [19.3, 3.0, '#e8447a'], [14.1, 3.7, '#2f9d8f']]; // prettier-ignore
export const DOORS = {
  leave: { x: 0, y: 0, z: 16.2, yaw: PI, r: 1.3, name: 'Map', go: ['tour', {}] },
  stand: { ...G.facing('tops', 0, 0.7), r: 1.1, name: 'Stand', go: ['tour', { stand: 'orem' }] },
};
const seat = (id, tag, x, z, yaw, h, y) => spot(id, tag, x, z, yaw, { h, y });
export const SEATS = [
  ...CHAIRS.map(({ x, z, yaw }, i) => seat('bowl-' + (i + 1), 'chair', x, z, yaw, 0.42)),
  ...TABLES.flatMap(([x, z], i) => [seat(`food-${i + 1}a`, 'cafe', x - 0.72, z, PI / 2, 0.45), seat(`food-${i + 1}b`, 'cafe', x + 0.72, z, -PI / 2, 0.45)]),
  ...BENCHES.flatMap(({ x, z, yaw }, i) => [-0.4, 0.4].map((t, k) => seat(`bench-${i + 1}${'ab'[k]}`, 'bench', x + t * cos(yaw), z - t * sin(yaw), yaw, 0.45))),
  seat('ride', 'ride', 6.75, -5.25, -0.9, 1.1),
]; // prettier-ignore
const Q = (id, tag, x, z, yaw, y) => spot(id, tag, x, z, yaw, { y });
export const STANDS = [
  // who keeps a shop
  G.stand('pretzel-seller', 'keeper', 'pretzel', 0, -0.15),
  G.stand('cocoa-seller', 'keeper', 'cocoa', 0.1, -1.05),
  G.stand('fries-front', 'keeper', 'fry', 0.9, 1.1),
  // round the bowl: the two who battle, and who watches
  Q('bowl-a', 'bowl', -2, 0, PI / 2),
  Q('bowl-b', 'bowl', 2, 0, -PI / 2),
  Q('watch-1', 'watch', -1.45, -2.2, 0.55),
  Q('hero', 'hero', 0, -2.5, 0),
  Q('watch-3', 'watch', 1.45, -2.2, -0.55),
  Q('watch-4', 'watch', -1.5, 2.2, PI - 0.55),
  Q('watch-5', 'watch', 1.5, 2.2, PI + 0.55),
  // the rest of the place
  G.stand('pretzel-queue', 'queue', 'pretzel', 0.75, 1.7, { turn: PI }),
  G.stand('cocoa-queue', 'queue', 'cocoa', 0.35, 1.25, { turn: PI }),
  G.stand('tops-look', 'look', 'tops', -1.6, 1.0, { turn: PI }),
  G.stand('books-look', 'look', 'books', 0.9, 1.0, { turn: PI }),
  G.stand('violins-look', 'look', 'violins', 1.2, 1.0, { turn: PI }),
  Q('warm-up', 'practise', 1.5, -7.3, 0),
  Q('slide-foot', 'practise', 1.0, -15.0, PI + 0.5),
  Q('ball-look', 'look', -0.1, -17.35, PI),
  Q('bones-look', 'look', 0.3, -21.9, PI / 2),
  Q('ride-look', 'look', 5.75, -5.75, 1.0),
  Q('west-a', 'idle', -10.9, 1.1, 0.4),
  Q('west-b', 'idle', -13.6, -0.9, -1.4),
  G.stand('sweets-look', 'look', 'sweets', 0.7, 0.9, { turn: PI }),
  Q('bridge-look', 'look', -17.7, -0.75, PI, 0.32),
  Q('scope', 'look', 19.75, 5.0, PI / 2),
  Q('climb-look', 'look', -10.2, 2.3, 0),
  Q('stream-look', 'look', -15.2, -2.9, -PI / 2 - 0.4),
  Q('window-row', 'idle', 17.4, -6.0, 0),
  Q('coins-look', 'look', 13.75, 6.1, -PI / 2),
  Q('doors-idle', 'idle', 1.6, 12.6, PI),
]; // prettier-ignore
export const STAND = { ...G.facing('tops', 0, 1.4, { turn: PI }) };
/** the log at whose end the sugar stops, seen from the side of the hall · the hero comes from round the corner, by the library */
export const HIDE = { x: 2.75, y: 0.75, z: -16.32, r: 1.5, words: 'Look into the log' };
export const HERO_AT = { x: -4.4, y: 0, z: -15.2, yaw: PI / 2 };
const P = [
  [0, 14.4], // 0 by the doors
  [0, 11.2],
  [0, 7.5], // 2 into the court
  [0, 4.2], [2.7, 3.1], [3.4, 0], [2.7, -3.1], [0, -4.0], [-2.7, -3.1], [-3.4, 0], [-2.7, 3.1], // 3 to 10 round the bowl
  [0, -6.8], // 11 between the benches, north
  [-7.0, 0], [-9.7, 0], [-12.4, 0], [-14.9, 0], // 12 to 15 the west hall
  [-17.8, 0, 0.32], [-20.45, 0], // 16 the bridge, 17 the big store
  [-15.0, -3.2], [-14.93, 4.6], // 18, 19 along the stream
  [0, -9.6], [0, -12.6], [1.1, -14.4], // 20 to 22 the north hall
  [1.6, -16.6], [1.05, -18.5], [0.2, -21.0], // 23 to 25 the ball, the bones
  [-1.35, -14.1], [-2.7, -15.4], [-5.4, -16.6], [-5.9, -19.1], // 26 to 29 round the slide, the library
  [7.0, 0], [10.5, 0], [12.9, 0], // 30 to 32 the east hall
  [15.05, -0.9], [15.4, -3.0], [15.3, -6.2], [18.7, -6.5], // 33 to 36 the food court, north
  [15.05, 0.9], [15.45, 2.9], [15.6, 6.0], [18.7, 6.5], // 37 to 40 and south
  [5.6, 7.45], [5.6, 6.3], // 41, 42 the pretzels
  [-4.4, 7.3], // 43
  [-4.4, -7.6], [-5.85, -5.6], // 44, 45 the cocoa
  [4.4, -7.4], // 46 the tops
  [8.52, 7.4], [8.52, 5.85], // 47, 48 behind the pretzels
  [-7.9, -7.4], [-8.35, -5.2], // 49, 50 behind the cocoa
]; // prettier-ignore
export const PATHS = paths(P, [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 3], [7, 11],
  [9, 12], [12, 13], [13, 14], [14, 15], [15, 16], [16, 17], [15, 18], [15, 19],
  [11, 20], [20, 21], [21, 22], [22, 23], [23, 24], [24, 25], [21, 26], [26, 27], [27, 28], [28, 29],
  [5, 30], [30, 31], [31, 32], [32, 33], [33, 34], [34, 35], [35, 36], [32, 37], [37, 38], [38, 39], [39, 40],
  [2, 41], [41, 42], [2, 43], [11, 44], [44, 45], [11, 46],
  [41, 47], [47, 48], [44, 49], [49, 50],
]); // prettier-ignore
const e = 0.06;
export const EDGE = [
  [-w + e, 17 - e], [-w + e, c - e], [-c + e, c - e], [-c + e, w - e], [-14.5, w - e], [-14.5, 5.6 - e], [-21 + e, 5.6 - e], [-21 + e, -5.6 + e],
  [-14.5, -5.6 + e], [-14.5, -7.55], [-10.2, -7.55], [-10.2, -w + e], [-c + e, -w + e], [-c + e, -c + e], [-w + e, -c + e], [-w + e, -14.6], [-6.8 + e, -14.6], [-6.8 + e, -25.5 + e], [6.8 - e, -25.5 + e], [6.8 - e, -14.65],
  [9.55, -14.65], [9.55, -c + e], [c - e, -c + e], [c - e, -w + e], [12, -w + e], [12, -7.6 + e], [21 - e, -7.6 + e], [21 - e, 7.6 - e],
  [12, 7.6 - e], [12, w - e], [c - e, w - e], [c - e, c - e], [w - e, c - e], [w - e, 17 - e],
]; // prettier-ignore
export const BOX = { min: [-25, -0.4, -26.2], max: [21.4, 10, 17.4] };

/** what stands about on the floor. D: doorstep.js, T: things.js */
export const about = (D, T) => (out) => {
  const put = (x, z, yaw, f) => out.in(x, 0, z, yaw, f),
    WINE = ['#7a2a3f', '#e0a05a', '#2f6f78'],
    BLUE = ['#2f3f78', '#e8b060', '#a83a4a'];
  // the armchairs: a carpet and a lamp to each pair
  for (const s of [-1, 1]) D.rug(out, s * 5.15, 0, 0, 2.0, 4.8, s < 0 ? WINE : BLUE), put(s * 5.3, s * 1.98, s * 0.8, D.sidetable);
  D.bag(out, -5.2, 1.95, 0.6, '#e8765a', 1), D.bag(out, 5.0, -1.95, -2.2, '#ffc24a', 0.85), D.bag(out, 5.4, -2.0, -1.8, '#2f8f73', 0.75);
  // the corners of the court
  put(-8.35, 5.4, PI / 2, D.gumballs), put(6.55, -5.1, -0.9, D.bison), put(-8.45, 8.4, 2.3, (q) => D.parcels(q, 0, 0, 0, [[0.5, 0.34, 0.4, '#2f5f9f', '#ffc24a', 0.1], [0.38, 0.26, 0.32, '#e8443f', '#fff1d6', -0.25], [0.26, 0.18, 0.24, '#2f8f73', '#ffc24a', 0.4]]));
  D.sacks(out, 7.55, 3.72, PI);
  D.wet(out, -1.45, 9.7, 0.4), D.umbrellas(out, -3.2, 14.05);
  // the tree house room: balloons under the roof, blocks and leaves on the floor, tools at the dig
  for (const [x, y, z, k, a, b] of [[1.3, 5.3, -17.0, 1, '#e8443f', '#ffd56b'], [5.0, 4.9, -18.6, 0.8, '#3f8fe0', '#fff1d6'], [-5.2, 5.4, -17.2, 0.85, '#8a5fc0', '#ffc24a'], [1.2, 5.9, -23.4, 0.9, '#2f8f73', '#ffb0a0']]) put(x, z, x, (q) => D.balloon(q, y, k, a, b)); // prettier-ignore
  put(-0.9, -15.2, 0.4, D.blocks), put(5.9, -18.0, -0.5, D.digging);
  D.leaves(out, -3.0, -21.2, 3.4, 46), D.leaves(out, 4.4, -16.2, 1.9, 16);
  D.pack(out, 1.25, -22.9, 0.9, '#e8765a'), D.bag(out, -6.15, -16.0, 0.9, '#ffc24a', 0.9);
  for (const [x, z, k] of [[3.0, -15.5, 0.36], [5.85, -15.35, 0.42], [5.95, -16.85, 0.34], [-1.3, -22.7, 0.4], [-4.9, -22.9, 0.46], [-1.0, -20.3, 0.3]]) put(x, z, x, (q) => T.blades(q, -0.02, 11, k, ['#3f7a58', '#5f9a5c', '#2f6250'], T.dice(x * 9 + z), 0.05)); // prettier-ignore
  put(-5.2, -14.62, PI, D.pictures);
  // strings of flags over the dig, from the wall to the tree, and one across
  for (const [x0, z0, x1, z1, y] of [[6.7, -17.4, -0.6, -21.4, 3.7], [6.7, -23.6, -0.9, -20.4, 3.5]]) out.in(x0, 0, z0, atan2(-(z1 - z0), x1 - x0), (q) => D.flags(q, 0, Math.hypot(x1 - x0, z1 - z0), y, 0, ['#e8443f', '#fff1d6', '#2f8f88', '#ffc24a', '#e8447a'], 0.3)); // prettier-ignore
  put(-5.35, -24.95, 0.12, D.painter);
  // the north hall
  D.bag(out, -2.95, -10.0, 1.2, '#3f8fe0', 0.9), D.wet(out, -2.2, -8.6, 0.7);
  // nineteen lost mittens on their line, none a pair. Behind the booth a quilt
  put(10.5, 3.6, PI, D.mittens), put(10.5, -3.6, 0, (q) => D.quilt(q, 0, 2.55, 1.1, 1, ['#1f6350', '#fff1d6', '#e8a02f', '#c93a4a', '#3f8fe0'])); // prettier-ignore
  // the food court: what people have put down beside their chairs
  D.bag(out, 13.1, -3.0, 0.5, '#e8443f', 1), D.bag(out, 14.75, -4.0, -0.3, '#8fe3cf', 0.8), D.pack(out, 18.0, -4.3, 0.7, '#3f6fd8'), D.pack(out, 20.3, -2.2, -1.2, '#ffc24a'); // prettier-ignore
  D.bag(out, 20.2, 3.0, 0.2, '#8a5fc0', 0.95), D.bag(out, 13.15, 3.75, 1.0, '#2f8f73', 0.9), D.bag(out, 17.7, 0.95, -0.6, '#ffc24a', 0.9);
  put(12.03, -5.2, PI / 2, (q) => D.quilt(q, -0.1, 2.75, 1.55, 1, ['#24407f', '#fff1d6', '#e8443f', '#ffc24a', '#2f8f88'])), put(12.03, 4.0, PI / 2, (q) => D.quilt(q, -0.55, 4.6, 1.4, 0, ['#7a2a48', '#ffe0c8', '#2f5f9f', '#e8765a', '#ffc24a'])); // prettier-ignore
  put(12.35, -4.15, PI / 2, D.trays), put(20.55, 5.4, -PI / 2, D.sledge);
  // the west hall
  D.bag(out, -12.45, 2.86, 0.3, '#3f6fd8', 0.9), D.pack(out, -16.0, 1.85, -1.2, '#e8765a');
  D.wet(out, -12.2, -1.9, 0.9);
  put(-20.82, 4.35, PI / 2, D.skis);
  for (const [x, z, k] of [[-19.62, -3.7, 0.5], [-15.98, -3.6, 0.46], [-19.6, 3.6, 0.5], [-15.98, 4.9, 0.44], [-19.62, -2.2, 0.34], [-16.02, 1.75, 0.32]]) put(x, z, x, (q) => T.blades(q, -0.02, 11, k, ['#3f7a58', '#5f9a5c', '#2f6250'], T.dice(x * 9 + z), 0.05)); // prettier-ignore
}; // prettier-ignore
