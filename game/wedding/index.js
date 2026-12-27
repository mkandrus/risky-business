// Tandrus Day: the snow house (../snowhouse/) on the late summer afternoon of a wedding. Same house, same size, same rooms and doors. What is where:
// docs/levels/wedding.md. The numbers here are metres of the game: ../snowhouse/index.js has made them large already
import snow from '../snowhouse/index.js';
import * as exact from '../js/sim/dmath.js';
import { EDGE, LOW, S, SIZE } from './plan.js';
import { locals } from './parts/people.js';
import { dares, over, ride, said } from './parts/play.js';
const [old] = snow,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  // where feet can be in the wedding (old metres, then scaled by SIZE): open front lawn right up to the wooden gate & fence
  WALK = [
    [-28.6, 2.9, -40.6, -13.9],
    [-15.9, 5.4, -13.9, -7],
    [-15.9, 2.9, -7, -5.3],
    [-13, -11.98, -5.6, 0],
    [-15.9, -11.98, -4.9, 16.5],
    [-12, 3.35, 4.45, 16.5],
    [2.6, 12.6, 7.3, 16.5],
    [3.4, 12.8, 4.6, 16.5],
    [11.98, 30.94, -4.8, 16.24],
    [2.6, 15.6, -7.6, -4.85],
    [12, 20.2, -7.5, -4],
    [14, 22.4, -5, 4],
    [2.5, 5.4, -7.3, -6.2],
  ],
  weddingWalk = (p) => {
    p.x /= SIZE;
    p.y /= SIZE;
    p.z /= SIZE;
    if (p.y < LOW / SIZE - 1.2) [p.x, p.y, p.z] = [-1, LOW / SIZE + 0.05, 9.6];
    let best = 1e9,
      bx = p.x,
      bz = p.z;
    for (const [a, b, c, d] of WALK) {
      const x = clamp(p.x, a, b),
        z = clamp(p.z, c, d),
        l = exact.sq(x - p.x) + exact.sq(z - p.z);
      if (l < best) [best, bx, bz] = [l, x, z];
    }
    if (best > 0 && !(p.y > 2.4 && p.x > -12.6 && p.x < 12.6 && p.z > -9.2 && p.z < 10.2)) [p.x, p.z] = [bx, bz];
    const wall = (ax, az, nx, nz) => {
      const d = (p.x - ax) * nx + (p.z - az) * nz - 0.36;
      if (d < 0) (p.x -= nx * d), (p.z -= nz * d);
    };
    // front-east diagonal fence from street (3.2, -13.95) to (5.1, -11.75)
    if (p.x > 2.8 && p.z < -11.5 && p.z > -14.1) wall(3.2, -13.95, -0.757, 0.654);
    // back wooden fence along the lawn and behind the arbour
    if (p.x > 19.6) wall(19.6, -3.7, -0.506, 0.863);
    else if (p.x > 15.7 && p.z < -3) wall(15.5, -7.9, -0.716, 0.699);
    p.x *= SIZE;
    p.y *= SIZE;
    p.z *= SIZE;
  },
  // what is about snow or winter stays there
  { dares: _d, locals: _l, digs: _g, ride: _r, said: _s, lost: _o, skins: _k, dress: _t, gates, snowlight: _i, ambient: _a, ...same } = old, // prettier-ignore
  /** a tree stands in the old way from the terrace to the lawn, and a bed in the one to the wooden gate */
  WAYS = { 'terrace lawn': [[15.66, 10.8], [19.2, 10.8]], 'gate north': [[3.9, -12.9], [6.3, -9.7]], 'north lawn': [[21.4, -8.1], [23.2, -5.8]], 'lower stairs': [[-0.9, 13.9], [0.8, 13.6]] }, // prettier-ignore
  doors = old.doors.map((d) => {
    const w = WAYS[`${d[0]} ${d[2]}`];
    return w ? [d[0], w[0], d[2], w[1]] : d;
  }),
  /** where a ball that comes back is let go: not over the flowers, and not on the dancers */
  safe = { gate: [3.7, 4.6, -13.9, -12.6], patio: [8.6, 9.8, 12.2, 12.9], terrace: [12, 14.8, 9, 11.6], lower: [-3.4, 0.6, 14.6, 18.4] }, // prettier-ignore
  rooms = Object.fromEntries(Object.entries(old.rooms).map(([k, r]) => [k, safe[k] ? { ...r, safe: safe[k] } : r]));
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
    walk: weddingWalk,
    edge: EDGE,
    low: LOW, // the deepest floor, for tools/level.mjs
    /** where solid.test.mjs looks for invisible walls from */
    eyes: [1.5, 5],
    doors,
    rooms,
    /** where scouts look for a shot from and dares are tried: patio, lawn, walk, drive, street */
    spots: [[-12.7, -15.4], [-15.4, -12.7], [-10.8, -12.2], [-14, -17.6], [-12.2, -24.3], [-8.1, -29.7], [-17.6, -32.4], [23.8, 4.9], [27, 8.9], [35.4, 6.8], [28.6, 3.0], [29.6, 10.6], [12.9, 10.4], [11, 9.4], [12, -8.2]], // prettier-ignore
    posts: [[-2.2, 15.6, LOW], [-1.6, 18.2, LOW], [-9.2, 14.3, LOW], [9.3, 12.7, 0], [22.6, 11.4, 0], [28.4, -1.2, 0], [37.8, 16.6, 0], [-18.9, -1.4, 0], [-10.8, 7.8, -1.42], [4.2, -13.6, 0.3]], // prettier-ignore
    locals,
    animals: old.animals,
    dares,
    ride,
    over,
    said,
    async make() {
      return (await import('./place.js')).make();
    },
    async bring(...a) {
      return (await import('./place.js')).bring(...a);
    },
  },
];
