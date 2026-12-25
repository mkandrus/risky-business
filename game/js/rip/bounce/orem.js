// The mall in Orem: what makes his map a town for bouncy balls. How this works: adapter.js. What was done and why: docs/levels/orem.md
import { town } from './adapter.js';
import { ride, said } from './orem/lose.js';
import { surf, names, rooms, doors, dares } from './orem/rules.js';
import { locals } from './orem/people.js';
import * as P from '../cities/orem/plan.js';
export default town({
  id: 'orem',
  file: '../cities/orem/map.js',
  edge: P.EDGE,
  title: 'The mall in Orem',
  from: 'Orem, Utah',
  trip: 'Driving to the mall',
  blurb: 'A mall on a winter afternoon. The mountain stands behind the glass.',
  scout: 'juno',
  arrive: 'The floor is hard and there is a roof on everything, so it will keep going. Watch the open doors.',
  loading: 'Stamping the snow off your boots',
  safe: [-0.4, 2.6, 9.4, 11.9],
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
  spots: [
    [1.1, 11.4],
    [0, 14],
    [0, 5.5],
    [-4.5, 3],
    [-12, 0],
    [-15.6, -1.8],
    [0, -12],
    [2, -17.5],
    [15.3, 0],
  ],
  posts: [
    [4.5, -5.5],
    [-15.4, 2.5],
    [-1.8, -20],
    [5, -12.6],
    [15.3, -4],
    [15, 4],
  ],
  disp: [3.05, 0, 12.3, -Math.PI / 2],
  where: 'The machine is on its striped rug in the hall by the doors, under the big gumball.',
  help: ['A man with shopping bags', 'Heads up! It bounced right past me.'],
  look: 2.98,
  /** the van from the snow house waits outside */
  gates: {
    doors: { at: [0, 0, 15.2], yaw: Math.PI, r: 1.5, to: 'snowhouse', gate: 'car', say: 'Drive to the snow house' },
  },
  gone: [
    'went up into the rafters',
    'It went up among the beams and did not come down again. There is a lot of roof up there.',
  ],
  rooms,
  doors,
  dares,
  ride,
  said,
  locals,
  overlay: async () => {
    const { items } = await import('./orem/pieces.js');
    return { surf, names, items };
  },
});
