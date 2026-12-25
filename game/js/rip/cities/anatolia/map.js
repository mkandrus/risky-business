// The cave hotels as plain data: all their pieces, and the numbers a place needs. Pure, runs in node: tests/city-anatolia.test.mjs walks through it.
import { piece } from '../kit/build.js';
import { SKY, INDOOR } from './look.js';
import { treeAt } from '../kit/things.js';
import * as P from './plan.js';
import * as T from './terraces.js';
import * as H from './houses.js';
import * as F from './dress.js';
import { tall, roofed, group, win, hollow, open, loft, door } from './towers.js';
import { valley, rims } from './valley.js';
import { C } from './look.js';
import { FOLK } from './people.js';
import { moored, hanging, rope } from './balloon.js';
const { Y, T1, T2, G } = P,
  all = (id, draw, o) => piece(id, [0, 0, 0], 0, draw, { surf: 'rock', ...o }),
  rock = (id, x, z, draw, o) => piece(id, [x, 0, z], 0, draw, { surf: 'rock', ...o });
/** the rocks behind the upper terrace: grown together in twos and threes, a door here, a window there */
const room = (a, c, o = {}) => ({ a, y: Y.c, w: 1.0, h: 2.0, depth: 0.42, paint: C.lime, fill: door(c), ...o });
const ROWS = [
  rock('rock of the red door', -10.4, 17.2, group([
    [0, 0, 2.7, 3.6, 11.8, { from: 62, to: 298, kind: 'tooth', seed: 2, lean: [-0.9, 0.3], tilt: [0.6, 150], wash: [[196, 0.24, 8.2, 1.6]], holes: [room(172, C.red), win(146, 5.2, { paint: C.lime }), win(203, 4.9, { w: 0.5, h: 0.7 }), hollow(188, 6.8, 0.5, 0.36), hollow(160, 7.4, 0.28, 0.4), win(176, 8.9, { w: 0.42, h: 0.6 }), hollow(150, 9.4, 0.3, 0.3)] }],
    [2.6, 1.3, 2.0, 3.6, 8.4, { from: 62, to: 298, kind: 'tent', seed: 9, lean: [0.7, 0.2], tilt: [0.5, 300], holes: [hollow(190, 6.0, 0.36, 0.5), hollow(165, 5.0, 0.24, 0.3)] }],
    [-2.6, 1.8, 2.2, 3.6, 14.2, { from: 62, to: 298, kind: 'neck', cap: 1.25, seed: 4, lean: [-1.0, 0.4], holes: [win(170, 7.6, { paint: C.lime }), hollow(185, 10.1, 0.36, 0.5)] }],
  ])),
  rock('rock behind the house', -4.6, 18.6, group([
    [0, 0, 3.3, 3.6, 17.2, { from: 62, to: 298, kind: 'tooth', seed: 6, lean: [1.3, 0.2], tilt: [0.9, 230], twist: -12, wash: [[150, 0.2, 11.2, 1.8]], holes: [hollow(196, 10.6, 0.5, 0.7), win(172, 11.8, { paint: C.lime, w: 0.5, h: 0.75 }), hollow(158, 10.4, 0.34, 0.3), ...loft(188, 12.9, 3, 2), hollow(168, 14.3, 0.26, 0.36)] }],
    [2.7, 0.4, 2.1, 3.6, 12.2, { from: 62, to: 298, kind: 'finger', seed: 12, lean: [0.8, -0.2], tilt: [0.5, 80], holes: [win(188, 6.4, { w: 0.5, h: 0.75 }), hollow(170, 8.1, 0.5, 0.4), hollow(196, 9.6, 0.26, 0.4)] }],
  ])),
  rock('rock of the yellow door', 1.9, 17.1, group([
    [0, 0, 2.7, 3.6, 10.2, { from: 62, to: 298, kind: 'loaf', seed: 4, lean: [0.3, 0.6], tilt: [0.7, 120], holes: [room(184, C.pale), win(156, 5.4, { w: 0.5, h: 0.7 }), open(206, 6.4, 1.5, 1.35), hollow(172, 7.4), hollow(150, 7.9, 0.28, 0.26)] }],
    [1.9, 1.8, 2.0, 3.6, 14.0, { from: 62, to: 298, kind: 'neck', cap: 1.2, seed: 7, lean: [0.9, 0.5], holes: [hollow(180, 8.8, 0.36, 0.5), win(192, 7.2, { w: 0.44, h: 0.62 })] }],
  ])),
  rock('rock at the long stair', 7.6, 17.2, group([
    [0, 0, 2.9, 0.4, 9.2, { from: 55, to: 305, kind: 'loaf', seed: 8, lean: [-0.5, 0.3], tilt: [0.8, 60], flat: [Y.d], wash: [[168, 0.22, 6.8, 1.5]], holes: [win(168, 4.6, { paint: C.lime }), hollow(148, 3.2, 0.4, 0.5), hollow(190, 6.4, 0.5, 0.36), ...loft(160, 6.7, 3, 2)] }],
  ])),
  rock('rock over the arches', 13.4, 18.4, group([
    [0, 0, 3.6, 0.2, 9.8, { from: 55, to: 305, kind: 'loaf', seed: 3, lean: [0.8, 0.4], tilt: [0.9, 200], flat: [Y.d], holes: [win(196, 4.6, { paint: C.lime }), hollow(180, 6.2, 0.6, 0.5), open(158, 5.0, 1.4, 1.3), hollow(204, 7.2, 0.3, 0.42)] }],
    [-2.7, -0.2, 2.0, 0.2, 7.4, { from: 55, to: 305, kind: 'tooth', seed: 14, lean: [-0.4, 0.2], tilt: [0.4, 0], flat: [Y.d], holes: [hollow(178, 5.0, 0.36, 0.5)] }],
    [3.8, -1.0, 2.3, 0.2, 8.0, { from: 55, to: 305, kind: 'neck', cap: 1.2, seed: 9, lean: [0.7, 0], flat: [Y.d], holes: [win(215, 2.3), hollow(196, 4.4)] }],
  ])),
  rock('west rock', -21.6, 5.6, group([[0, 0, 2.9, 1.2, 12.5, { from: -45, to: 215, kind: 'neck', cap: 1.15, seed: 5, lean: [-0.8, 0], flat: [Y.b], holes: [hollow(100, 3.6), win(80, 5.6, { paint: C.lime })] }]])),
  rock('north west rock', -21.0, -10.2, group([
    [0, 0, 3.4, -4, 7.6, { from: -20, to: 235, kind: 'loaf', seed: 7, lean: [-0.8, -0.6], tilt: [0.9, 90], flat: [Y.g], holes: [win(108, 0.4), hollow(92, 2.6, 0.6, 0.5), hollow(124, 3.2), hollow(100, 4.6, 0.28, 0.36)] }],
  ])),
  rock('back rock', -20.4, 14.6, group([[0, 0, 3.0, 3.6, 15.5, { from: -10, to: 230, kind: 'finger', seed: 11, lean: [-1.2, 0.8], tilt: [0.8, 100], holes: [win(116, 5.6), hollow(100, 8.2, 0.5, 0.4), hollow(120, 10.0)] }]])),
]; // prettier-ignore
export const CITY = {
  id: 'anatolia',
  sky: SKY,
  arena: 'deep',
  bowl: P.BOWL_AT,
  room: P.ROOM,
  box: P.BOX,
  low: P.Y.g,
  indoor: INDOOR,
  edge: P.EDGE,
  spawn: P.SPAWN,
  doors: P.DOORS,
  seats: P.SEATS,
  stands: P.STANDS,
  paths: P.PATHS,
  stand: P.STAND,
  hide: P.HIDE,
  heroAt: P.HERO_AT,
  folk: FOLK,
  surf: {
    rock: { label: 'the rock', mat: 'stone', call: false },
    floor: { label: 'the terrace', mat: 'stone', call: false },
    clay: { label: 'a clay jar', mat: 'stone', call: false },
    wool: { label: 'a carpet', mat: 'cloth', floor: 'carpet', call: false },
  },
  items: [
    all('ground', T.ground),
    all('stairs', T.stairs),
    all('faces', T.faces),
    all('low walls', T.walls),
    all('boards', T.boards),
    all('corner house', H.corner, { surf: 'stone' }),
    all('house', H.house, { surf: 'stone' }),
    all('arches', H.arcade, { surf: 'stone' }),
    all('lamp room', T.room),
    all('by the bowl', F.bowlSide),
    all('at the arrival', F.arrival),
    all('breakfast', F.breakfastSide),
    all('up by the doors', F.upper),
    all('garden', F.garden),
    piece('on the roof', [T2.x, 0, T2.z], 0, F.onRoof, { surf: 'rock' }),
    piece('tall rock', [T1.x, 0, T1.z], 0, tall, { surf: 'rock' }),
    piece('rock with a roof', [T2.x, 0, T2.z], 0, roofed, { surf: 'rock' }),
    ...ROWS,
    piece('balloon', G.balloon.at, G.balloon.rot, moored),
    piece('hanging balloon', [P.HANG.x, P.HANG.y, P.HANG.z], 0, hanging),
    all('ropes', (o) => P.ROPES.forEach(([a, b]) => rope(o, a, b))),
    treeAt('walnut', -6.2, -5.7, 4.4, 9.3, '#5a8a40', '#94ae4c', { seed: 12 }),
    treeAt('apricot 1', -2.6, -12.9, 3.4, 4.3, '#7fa84a', '#b9c656', { y: Y.g, seed: 3 }),
    treeAt('apricot 2', -8.2, -13.0, 3.0, 3.9, '#88ae4e', '#c4cc5c', { y: Y.g, seed: 6 }),
    treeAt('mulberry', 7.2, -12.4, 3.4, 4.6, '#5f8c42', '#9db44e', { y: Y.g, seed: 9 }),
    treeAt('olive', 16.4, -2.2, 2.6, 3.2, '#7d9a78', '#b4c08c', { y: Y.d, seed: 4 }),
    all('valley', valley, { cell: 'far', zone: 'far' }),
    all('far away', rims, { cell: 'far' }),
  ],
};
