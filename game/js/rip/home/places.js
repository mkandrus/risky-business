// Where people sit, stand and walk in the house. Pure numbers. What the tags mean: docs/notes/home.md
//   seat   { id, tag, x, y (floor), z, yaw (where they look), h (height of what they sit on) }      stand   the same without h
import { F, LAND } from './plan.js';
const { PI, atan2 } = Math,
  N = PI / 2, // looking north, to the garden
  S = -PI / 2,
  E = 0,
  W = PI,
  seat = (id, tag, x, z, yaw, h, y = 0) => ({ id, tag, x, y, z, yaw, h }),
  stand = (id, tag, x, z, yaw, y = 0) => ({ id, tag, x, y, z, yaw }),
  /** on the floor round the carpet, looking at the bowl */
  floor = (id, x, z) => seat(id, 'floor', x, z, atan2(-x, -z), 0);
export const SEATS = [
  seat('sofa-south-1', 'sofa', -3.84, 0.02, N, 0.53),
  seat('sofa-south-2', 'sofa', -3.84, -0.8, N, 0.53),
  seat('sofa-gallery-1', 'sofa', -0.78, 4.08, W, 0.53),
  seat('sofa-gallery-2', 'sofa', 0.0, 4.08, W, 0.53),
  seat('sofa-garden-1', 'sofa', 3.98, -0.3, S, 0.53),
  seat('sofa-garden-2', 'sofa', 3.98, 0.48, S, 0.53),
  floor('carpet-1', -2.3, 2.15),
  floor('carpet-2', 2.35, 2.2),
  floor('carpet-3', -2.45, -1.85),
  floor('carpet-4', 2.45, -1.9),
  // entry and piano room
  seat('entry-bench-1', 'bench', -4.85, 12.87, W, 0.45),
  seat('entry-bench-2', 'bench', -4.2, 12.87, W, 0.45),
  seat('piano-stool', 'piano', -4.78, 5.84, W, 0.52),
  seat('piano-sofa-1', 'sofa', -2.68, 7.45, S, 0.53),
  seat('piano-sofa-2', 'sofa', -2.68, 8.25, S, 0.53),
  // round the long table
  seat('table-1', 'table', 3.1, 6.65, N, 0.5),
  seat('table-2', 'table', 3.1, 7.65, N, 0.5),
  seat('table-3', 'table', 4.46, 6.65, S, 0.5),
  seat('table-4', 'table', 4.46, 7.65, S, 0.5),
  seat('table-5', 'table', 3.78, 5.8, E, 0.5),
  seat('table-6', 'table', 3.78, 8.6, W, 0.5),
  seat('kitchen-stool-1', 'stool', 2.95, 11.63, E, 0.68),
  seat('kitchen-stool-2', 'stool', 3.5, 11.63, E, 0.68),
  // upstairs, and the room with the loft
  seat('den-sofa-1', 'sofa', -9.0, 11.5, N, 0.53, F),
  seat('den-sofa-2', 'sofa', -9.0, 12.4, N, 0.53, F),
  seat('den-bed', 'nook', -6.3, 9.65, E, 0.69, F),
  seat('craft-stool-1', 'stool', 2.9, 7.72, W, 0.51, F),
  seat('craft-stool-2', 'stool', 3.85, 7.72, W, 0.51, F),
  seat('bedroom-sofa', 'sofa', 1.82, 14.15, N, 0.53, F),
  seat('loft-sofa', 'sofa', -2.1, 17.8, W, 0.53),
];
export const STANDS = [
  stand('fire', 'fire', 1.42, -3.1, W),
  stand('fire-side', 'chat', 0.45, -3.25, N),
  stand('frames', 'look', -0.45, 3.2, E),
  stand('panel', 'look', -2.95, 1.7, S),
  stand('living-door', 'idle', -2.7, 3.7, W),
  stand('opening', 'lean', 2.75, 4.2, W),
  stand('bowl-1', 'bowl', -2.75, 0.5, N),
  stand('bowl-2', 'bowl', 2.75, -0.6, S),
  stand('dog-fire', 'dog', 2.62, -2.9, S), // the round bed beside the fire: it lies there and sleeps
  stand('stove', 'cook', 4.72, 12.1, N),
  stand('oven', 'cook', 3.45, 13.55, E),
  stand('map', 'look', -1.05, 9.75, S),
  stand('entry', 'idle', -2.2, 11.4, S),
  stand('landing', 'look', 0.12, 5.45, W, LAND),
  stand('hall', 'idle', -0.6, 9.3, E, F),
  stand('desk', 'craft', 2.3, 6.17, W, F),
  stand('clocks', 'look', -6.0, 12.95, E, F),
  stand('dog-carpet', 'dog-sit', -1.75, 2.75, 2.6),
];
const P = [
  [-2.85, 0, 3.3], // 0 the music door, from inside
  [-3.0, 0, 1.75], // 1 before the sofa in the south
  [-2.95, 0, -1.9], // 2
  [-1.3, 0, -3.0], // 3 before the screen
  [0.5, 0, -3.05], // 4 at the fire
  [2.6, 0, -2.2], // 5
  [2.95, 0, -0.4], // 6 before the sofa at the garden side
  [2.55, 0, 2.5], // 7
  [0.6, 0, 3.05], // 8 before the frames
  [2.85, 0, 4.6], // 9 the way into the dining room
  [-1.2, 0, 3.05], // 10
  [-2.9, 0, 5.5], // 11 the piano room
  [-3.55, 0, 7.6], // 12 between chest and sofa
  [-3.8, 0, 9.8], // 13
  [-3.9, 0, 11.4], // 14 the entry
  [-0.9, 0, 11.4], // 15
  [0.1, 0, 10.65], // 16
  [2.1, 0, 10.6], // 17 the kitchen
  [2.38, 0, 9.2], // 18 along the honey cabinet
  [2.38, 0, 5.3], // 19
  [4.7, 0, 11.0], // 20 between island and window
  [4.68, 0, 13.1], // 21
  [-1.18, 0, 9.3], // 22 the foot of the stairs
  [-1.18, LAND, 5.8], // 23
  [0.4, LAND, 5.8], // 24
  [0.4, F, 8.9], // 25
  [-0.2, F, 9.8], // 26 the hall, before the short wall
  [-1.4, F, 12.4], // 27 round the corner into the corridor
  [-5.6, F, 12.5], // 28 the den
  [-6.6, F, 12.15], // 29
  [2.2, F, 9.35], // 30 the craft room
  [3.2, F, 8.3], // 31
  [-0.1, F, 12.45], // 32 the corridor
  [2.3, F, 12.65], // 33 the bedroom
  [2.35, F, 15.55], // 34 between bed and chest
  [2.05, F, 17.45], // 35 the way to the bath
  [2.2, F, 19.75], // 36 the bath
  [2.05, 0, 13.7], // 37 the kitchen's far door
  [2.1, 0, 15.8], // 38 the mudroom
];
export const PATHS = {
  points: P,
  links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [7, 9], [8, 10], [10, 0], [0, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 16], [16, 17], [17, 18], [18, 19], [19, 9], [17, 20], [20, 21], [15, 22], [22, 23], [23, 24], [24, 25], [25, 26], [26, 27], [27, 28], [28, 29], [26, 30], [30, 31], [26, 32], [27, 32], [32, 33], [33, 34], [34, 35], [35, 36], [17, 37], [37, 38]], // prettier-ignore
};
