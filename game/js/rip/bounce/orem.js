// The mall in Orem: what makes his map a town for bouncy balls. How this works: adapter.js. What was done and why: docs/levels/orem.md
import { town } from './adapter.js';
import * as P from '../cities/orem/plan.js';
export default town({
  id: 'orem',
  file: '../cities/orem/map.js',
  edge: P.EDGE,
  wip: 1 /* not in any menu until it has been played */,
  title: 'The mall in Orem',
  from: 'Orem, Utah',
  trip: 'Travelling to The mall in Orem',
  blurb: 'A mall on a winter afternoon. The mountain stands behind the glass.',
  scout: 'juno',
  /* first numbers, from his arrival. Rooms, dares and the rest come with the adaptation */
  safe: [-0.3999999999999999, 2.6, 9.4, 11.9],
  respawn: [1.1, 0, 11.4],
  start: [
    [1.1, 11.4, 2.98],
    [2.3, 10.8, 2.58],
    [-0.1, 10.8, 3.38],
  ],
  homes: [
    [2.5, 10.4],
    [-0.3, 10.4],
  ],
  bench: [
    [2.7, 9.4],
    [-0.5, 9.4],
  ],
  spots: [[1.1, 11.4]],
  look: 2.98,
  rooms: { all: { at: [-40, 40, -40, 40, -4, 14], safe: [-0.3999999999999999, 2.6, 9.4, 11.9] } },
  dares: [],
  overlay: async () => ({
    surf: {},
    names: {},
  }),
});
