// The alley: what makes his map a town for bouncy balls. How this works: adapter.js. What was done and why: docs/levels/alley.md
import { town } from './adapter.js';
import * as P from '../alley/plan.js';
export default town({
  id: 'alley',
  file: '../alley/map.js',
  edge: P.EDGE,
  bowl: P.BOWL_AT,
  layer: { crown: [11.1, 5.6, -3.6] },
  wip: 1 /* not in any menu until it has been played */,
  title: 'The alley',
  from: 'a Japanese alley',
  trip: 'Travelling to The alley',
  blurb: 'An old shopping lane, a yard with a bowl for tops, and a public bath.',
  scout: 'juno',
  /* first numbers, from his arrival. Rooms, dares and the rest come with the adaptation */
  safe: [-1.5, 1.5, 15, 17.5],
  respawn: [0, 0, 17],
  start: [
    [0, 17, 3.14],
    [1.2, 16.4, 2.74],
    [-1.2, 16.4, 3.54],
  ],
  homes: [
    [1.4, 16],
    [-1.4, 16],
  ],
  bench: [
    [1.6, 15],
    [-1.6, 15],
  ],
  spots: [[0, 17]],
  look: 3.14,
  rooms: { all: { at: [-40, 40, -40, 40, -4, 14], safe: [-1.5, 1.5, 15, 17.5] } },
  dares: [],
  overlay: async () => ({
    surf: {},
    names: {},
  }),
});
