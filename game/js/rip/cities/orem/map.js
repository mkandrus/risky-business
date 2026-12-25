// The mall as plain data: all its pieces, and the numbers a place needs. Pure, runs in node: tests/city-orem.test.mjs walks through it.
import { piece } from '../kit/build.js';
import { dice } from '../kit/draw.js';
import { SKY, INDOOR } from './look.js';
import * as P from './plan.js';
import * as A from './hall.js';
import * as N from './wild.js';
import * as T from './things.js';
import * as B from './bits.js';
import { FOLK } from './people.js';
import { SHOPS } from './shops.js';
import { COURT } from './court.js';
import { FRONTS } from './fronts.js';
import * as D from './doorstep.js';
import { mountains, south } from './beyond.js';
const { G, H, POST } = P,
  // everything is under one roof and mostly in view: one square for all of it saves draws
  cell = 'hall',
  at = (id, draw, o) => piece(id, G[id].at, G[id].rot, (out) => draw(out, G[id].size), { cell, ...o }),
  all = (id, draw, o) => piece(id, [0, 0, 0], 0, draw, { cell, ...o }),
  ARM = { south: [[0, 0, H.c], 180], north: [[0, 0, -H.c], 0], west: [[-H.c, 0, 0], 90], east: [[H.c, 0, 0], -90] };
export const CITY = {
  id: 'orem',
  sky: SKY,
  indoor: INDOOR,
  arena: 'track',
  bowl: P.BOWL_AT,
  room: P.ROOM,
  box: P.BOX,
  edge: P.EDGE,
  spawn: P.SPAWN,
  doors: P.DOORS,
  seats: P.SEATS,
  stands: P.STANDS,
  paths: P.PATHS,
  stand: P.STAND,
  folk: FOLK,
  hide: P.HIDE,
  heroAt: P.HERO_AT,
  items: [
    all('floor', A.floor),
    all('court', A.court),
    ...Object.entries(ARM).map(([id, [p, rot]]) => piece('hall ' + id, p, rot, (out) => A.arm(out, P.ARMS[id]), { cell })), // prettier-ignore
    all('rooms', A.rooms),
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z], i) => piece('post ' + i, [x * POST.at, 0, z * POST.at], 0, A.post, { cell })), // prettier-ignore
    all('beams', A.beams),
    all('lamp', A.lamp),
    at('gate', A.gate),
    ...Object.entries({ ...SHOPS, ...COURT }).map(([id, f]) => at(id, f)),
    all('about', P.about(D, T)),
    // they end a little lower, where the wall begins
    ...Object.entries(FRONTS).map(([id, f]) =>
      piece(id, G[id].at, G[id].rot, (out) => f(out, [G[id].size[0], H.low - 0.22]), { cell }),
    ),
    ...[-3.4, 3.4].map((z) =>
      piece(
        'steel ' + z,
        [16.4, 0, z],
        0,
        (out) => (A.steel(out), T.blades(out, 1.0, 16, 0.5, ['#4f9a62', '#8fb864', '#3f8262'], dice(z + 9), 0.2)),
        { cell },
      ),
    ),
    all('stream', N.stream),
    at('bridge', N.bridge),
    at('store', N.store),
    at('tree', N.tree),
    at('log', N.log),
    at('bones', N.bones),
    at('ball', N.basin),
    at('pretzel', T.pretzel),
    at('booth', T.booth),
    at('cocoa', T.cocoa),
    all('seats', T.benches),
    ...P.FIGS.map(([x, z, k], i) => piece('fig ' + i, [x, 0, z], i * 77, (out) => T.fig(out, k), { cell })),
    ...P.TUBS.map(([x, z], i) => piece('tub ' + i, [x, 0, z], i * 50, (out) => T.fern(out, i), { cell })),
    ...P.TABLES.map(([x, z, q], i) => piece('table ' + i, [x, 0, z], 0, (out) => B.meal(out, i, q), { cell })),
    ...P.MACHINES.map(([x, z, a], i) => piece('machine ' + i, [x, 0, z], (a * 180) / Math.PI, (out) => B.machine(out, i), { cell })), // prettier-ignore
    ...P.LAMPS.map(([x, z], i) => piece('lamp post ' + i, [x, 0, z], i * 40, B.lampPost, { cell })),
    ...['footbridge', 'board', 'hooks', 'sledges', 'coins'].map((id) => at(id, B[id])),
    all('sugar', B.sugar),
    ...P.PENDANTS.map(([x, z, c], i) => piece('pendant ' + i, [x, 0, z], 0, (out) => B.pendant(out, c, P.roofAt(x)), { cell })), // prettier-ignore
    ...[['fries', 14.5, -5.75], ['bowl', 18.7, -5.75], ['cup', 14.4, 5.75], ['slice', 18.6, 5.75]].map(([k, x, z]) => piece('hang ' + k, [x, 4.35, z], 0, (out) => B.hang(out, k, P.roofAt(x) - 4.4), { cell })), // prettier-ignore
    all('winter', T.winter),
    piece('mountains', [P.FOODS.x1, 0, 0], -90, mountains, { cell: 'far' }),
    piece('outside', [0, 0, 17], 0, south, { cell: 'far' }),
  ],
};
