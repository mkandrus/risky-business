// Zuma Beach: what makes his map a town for bouncy balls. How this works: adapter.js. What was done and why: docs/levels/malibu.md
import { town } from './adapter.js';
import * as P from '../cities/malibu/plan.js';
export default town({
  id: 'malibu',
  file: '../cities/malibu/map.js',
  edge: P.EDGE,
  wip: 1 /* not in any menu until it has been played */,
  title: 'Zuma Beach',
  from: 'Malibu, California',
  trip: 'Travelling to Zuma Beach',
  blurb: 'Sand, a lifeguard tower, and a sea that does not give things back.',
  scout: 'juno',
  /* first numbers, from his arrival. Rooms, dares and the rest come with the adaptation */
  safe: [-1.5, 1.5, 2, 4.5],
  respawn: [0, 0, 4],
  start: [
    [0, 4, 3.14],
    [1.2, 3.4, 2.74],
    [-1.2, 3.4, 3.54],
  ],
  homes: [
    [1.4, 3],
    [-1.4, 3],
  ],
  bench: [
    [1.6, 2],
    [-1.6, 2],
  ],
  spots: [[0, 4]],
  look: 3.14,
  rooms: { all: { at: [-40, 40, -40, 40, -4, 14], safe: [-1.5, 1.5, 2, 4.5] } },
  dares: [],
  overlay: async () => ({
    /** the sand and the sea are one sheet of their own */
    before: async () => (await import('../cities/malibu/sea.js')).beach(),
    surf: {},
    names: {},
  }),
});
