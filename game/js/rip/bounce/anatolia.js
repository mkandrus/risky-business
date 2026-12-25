// Cappadocia: what makes his map a town for bouncy balls. How this works: adapter.js. What was done and why: docs/levels/anatolia.md
import { town } from './adapter.js';
import { ride, said } from './anatolia/lose.js';
import { surf, names, rooms, doors, dares } from './anatolia/rules.js';
import { locals } from './anatolia/people.js';
import * as P from '../cities/anatolia/plan.js';
export default town({
  id: 'anatolia',
  file: '../cities/anatolia/map.js',
  edge: P.EDGE,
  title: 'Cappadocia',
  from: 'Cappadocia, Turkey',
  trip: 'Travelling to Cappadocia',
  blurb: 'Houses cut into the rock, a valley with no railing to speak of, and one balloon that leaves at sunrise.',
  scout: 'juno',
  arrive: 'The low wall is all there is between your ball and the valley. Stand where you can catch it.',
  loading: 'Filling the balloons',
  deepY: -6.6 /* shapes are made for what is drawn down to 1 m under this: the trees under the rim, too */,
  seaY: -7.6 /* under the slab of the valley: no ball gets there, and solid.test.mjs looks no lower */,
  low: -2.2 /* the garden, the lowest one can stand */,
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
  spots: [
    [12.4, 4, 1.05],
    [-4.4, 2.2],
    [4.2, 1.6],
    [-12, 1.2, 2.1],
    [-3, 10.2, 4.2],
    [-5.5, -9.4, -2.2],
    [-1.2, -8.7, -2.2],
    [-2.3, 8, 0],
    [12.5, 10.6, 1.05],
  ],
  posts: [
    [15, -1, 1.05],
    [2, -4.5],
    [-12.4, -4, 2.1],
    [-8.6, 9, 4.2],
    [-10.5, -9.8, -2.2],
    [2.5, -9.2, -2.2],
  ],
  disp: [16.85, 1.05, 6.4, -Math.PI / 2],
  where: 'The machine is by the balloon you came in.',
  help: ['Somebody on a roof', 'Coming up!'],
  look: -2.08,
  gone: [
    'went over into the valley',
    'It cleared the last rock. You watched the valley for a while, and nothing moved.',
  ],
  rooms,
  doors,
  dares,
  ride,
  said,
  locals,
  overlay: async () => {
    const { items } = await import('./anatolia/pieces.js');
    return { surf, names, items };
  },
});
