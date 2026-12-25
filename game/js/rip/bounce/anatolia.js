// Cappadocia: what makes his map a town for bouncy balls. How this works: adapter.js. What was done and why: docs/levels/anatolia.md
import { town } from './adapter.js';
import * as P from '../cities/anatolia/plan.js';
export default town({
  id: 'anatolia',
  file: '../cities/anatolia/map.js',
  edge: P.EDGE,
  wip: 1 /* not in any menu until it has been played */,
  title: 'Cappadocia',
  from: 'Cappadocia, Turkey',
  trip: 'Travelling to Cappadocia',
  blurb: 'Houses cut into the rock, terraces, and balloons waiting for the morning.',
  scout: 'juno',
  /* first numbers, from his arrival. Rooms, dares and the rest come with the adaptation */
  safe: [10.9, 13.9, 2, 4.5],
  respawn: [12.4, 1.05, 4],
  start: [
    [12.4, 4, -2.08],
    [13.6, 3.4, -2.48],
    [11.2, 3.4, -1.68],
  ],
  homes: [
    [13.8, 3],
    [11.0, 3],
  ],
  bench: [
    [14.0, 2],
    [10.8, 2],
  ],
  spots: [[12.4, 4]],
  look: -2.08,
  rooms: { all: { at: [-40, 40, -40, 40, -4, 14], safe: [10.9, 13.9, 2, 4.5] } },
  dares: [],
  overlay: async () => ({
    surf: {},
    names: {},
  }),
});
