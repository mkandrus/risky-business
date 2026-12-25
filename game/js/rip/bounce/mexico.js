// Mexico City: what makes his map a town for bouncy balls. How this works: adapter.js. What was done and why: docs/levels/mexico.md
import { town } from './adapter.js';
import { ride, said, axo } from './mexico/lose.js';
import { surf, names, rooms, doors, dares } from './mexico/rules.js';
import { locals } from './mexico/people.js';
import * as P from '../cities/mexico/plan.js';
export default town({
  id: 'mexico',
  file: '../cities/mexico/map.js',
  edge: P.EDGE,
  title: 'Mexico City',
  from: 'Mexico City',
  trip: 'Travelling to Mexico City',
  blurb: 'A round park with water running round it, a bus that is about to leave, and an axolotl who keeps things.',
  scout: 'juno',
  arrive: 'The water in the park runs round to two grates. Get there before your ball does.',
  loading: 'Warming up the sweet potatoes',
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
  spots: [
    [0.2, 17.2],
    [0.2, 13.4],
    [0, 5],
    [-5.6, 0],
    [7.9, 1.8],
    [-17.4, -0.4],
    [-1.8, -23],
    [4.7, -12],
  ],
  posts: [
    [0, 9.4],
    [5.4, 2.4],
    [-6.6, -3.2],
    [-18.6, 1.4],
    [2.8, -22.8],
    [-4.7, -16],
  ],
  disp: [4.22, 0, 16.9, -Math.PI / 2],
  tunes: [-3.6, 0.4, 17.9],
  where: 'The machine is by the yellow house, on your right.',
  help: ['Somebody at a window', '¡Aguas! Here it comes.'],
  look: 3.14,
  gone: ['went over the roofs', 'It cleared the last roof. You waited by the wall, and nothing came back over.'],
  rooms,
  doors,
  dares,
  ride,
  said,
  locals,
  overlay: async () => {
    const { items } = await import('./mexico/pieces.js');
    return {
      surf,
      names,
      items,
      /* his life, and a hand on the axolotl: lose.js calls it up when a ball comes to its water */
      life: (L, own) => {
        const hide = L.hide.bind(L);
        L.hide = (f) => ((axo.peek = f), hide(f));
        own?.(L);
        L.hide = hide;
      },
    };
  },
});
