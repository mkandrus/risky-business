// Tandrus Day: the snow house (../snowhouse/) on the late summer afternoon of a wedding. Same house, same size, same rooms and doors. What is where:
// docs/levels/wedding.md. The numbers here are metres of the game: ../snowhouse/index.js has made them large already
import snow, { walker } from '../snowhouse/index.js';
import { EDGE, LOW, S } from './plan.js';
import { locals } from './parts/people.js';
import { dares, ride, said } from './parts/play.js';
const [old] = snow,
  // what is about snow or winter stays there
  { dares: _d, locals: _l, digs: _g, ride: _r, said: _s, lost: _o, skins: _k, dress: _t, gates, snowlight: _i, ambient: _a, ...same } = old, // prettier-ignore
  /** one tree stands in the old way from the terrace to the lawn */
  doors = old.doors.map((d) => (d[0] === 'terrace' && d[2] === 'lawn' ? ['terrace', S([11.6, 8.0]), 'lawn', S([14.2, 8.0])] : d)); // prettier-ignore
// Not a town of its own but the snow house in another season (`version`): one card in every list, one place for balls, and a small extra price in
// Adventure. How that works: js/places.js, docs/levels/house.md
export default [
  {
    ...same,
    id: 'wedding',
    version: 'snowhouse',
    season: 'Tandrus Day',
    title: 'Tandrus Day',
    scout: 'juno',
    from: 'the wedding',
    trip: 'Driving to the wedding',
    loading: 'Looking for a place to park',
    arrive: 'Go round the back, everybody is in the garden. The patio bounces. The grass bounces a little.',
    blurb:
      'A wedding in a back yard at the end of August. The patio is the dance floor, and there are tables and blankets all over the lawn.',
    help: ['Somebody with a plate of cake', 'Is this yours? It was under our table.'],
    lost: ['is gone', 'It went in among the flowers somewhere, and nobody wants to step on them to look.'],
    look: old.look,
    expo: 2.05,
    skins: {},
    /** what lies on the ground where it is not grass: [x0, z0, x1, z1, material] */
    patches: {
      ground: [
        ...S([
          [-12.3, -14.4, -6.5, -5.0],
          [5, 4.3, 12.62, 14.42],
          [-11.7, 4, -4.5, 7.2],
          [-2.62, 4, 3.64, 8.22],
        ]).map((q) => [...q, 'stone']), // drive, patio, ping-pong, under the balcony
        ...S([[5.6, -6.9, 16.2, -4.9]]).map((q) => [...q, 'pave']),
        // the round end of the street and the way there: 13.95 at its widest, in slices
        ...S([[-24.3, -31, -14, -21.99], [-24.3, -34.2, -14, -31], [-24.45, -30.5, 3.45, -25.5], [-23.4, -33.3, 2.4, -22.7], [-20.4, -37.8, -0.6, -18.2], [-15.5, -41, -5.5, -14.98]]).map((q) => [...q, 'asphalt']), // prettier-ignore
        ...S([[-60, -34.2, -24.3, -22]]).map((q) => [...q, 'asphalt']),
        ...S([[-3.55, 8.2, 0.35, 10.6]]).map((q) => [...q, 'pave']),
      ],
    },
    /** the same doors and the same van. The house behind them is in its summer version too: js/rip/bounce/house-summer.js */
    gates: Object.fromEntries(
      Object.entries(gates).map(([k, g]) => [k, g.to === 'house' ? { ...g, to: 'summerhouse' } : g]),
    ),
    walk: walker(),
    edge: EDGE,
    low: LOW, // the deepest floor, for tools/level.mjs
    /** where solid.test.mjs looks for invisible walls from */
    eyes: [1.5, 5],
    doors,
    locals,
    animals: old.animals,
    dares,
    ride,
    said,
    async make() {
      return (await import('./place.js')).make();
    },
    async bring(...a) {
      return (await import('./place.js')).bring(...a);
    },
  },
];
