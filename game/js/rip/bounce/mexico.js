// Mexico City: what makes his map a town for bouncy balls. How this works: adapter.js. What was done and why: docs/levels/mexico.md
import { town } from './adapter.js';
import * as P from '../cities/mexico/plan.js';
export default town({
  id: 'mexico',
  file: '../cities/mexico/map.js',
  edge: P.EDGE,
  wip: 1 /* not in any menu until it has been played */,
  title: 'Mexico City',
  from: 'Mexico City',
  trip: 'Travelling to Mexico City',
  blurb: 'A round park between a bakery, a barber and an ice cream shop. Water runs in a ring round the bowl.',
  scout: 'juno',
  /* first numbers, from his arrival. Rooms, dares and the rest come with the adaptation */
  safe: [-1.3, 1.7, 15.2, 17.7],
  respawn: [0.2, 0, 17.2],
  start: [
    [0.2, 17.2, 3.14],
    [1.4, 16.6, 2.74],
    [-1.0, 16.6, 3.54],
  ],
  homes: [
    [1.6, 16.2],
    [-1.2, 16.2],
  ],
  bench: [
    [1.8, 15.2],
    [-1.4, 15.2],
  ],
  spots: [[0.2, 17.2]],
  look: 3.14,
  rooms: { all: { at: [-40, 40, -40, 40, -4, 14], safe: [-1.3, 1.7, 15.2, 17.7] } },
  dares: [],
  overlay: async () => ({
    surf: {},
    names: {},
  }),
});
