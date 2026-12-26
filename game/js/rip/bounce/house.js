// The inside of the snow house: the house from Lil Rippers (home/), entered through the front or the back door (gates, see ../../gates.js).
// Not a town: nobody travels here from anywhere else, and in the save you are still at the snow house.
import { town } from './adapter.js';
import { ROOMS, DOORWAYS, EDGE, F, INTO } from '../home/plan.js';
import { fill, SURF as MORE } from './whole.js';
import { settle } from './even.js';
import { name } from './named.js';
const WIDE = 0.12,
  HOLE = [0.49, 0.72]; // the hollow of the fireplace: half its width, and its height
/** the rooms for balls and kids: the same boxes as in plan.js. A stair or a doorway belongs to the room it touches first */
const rooms = Object.fromEntries(
  Object.entries(ROOMS).map(([id, r]) => {
    const { x, z, y } = r,
      low = id === 'stairs' ? -0.4 : y - 0.4,
      high = y + (r.ridge ? r.ridge[1] : r.h);
    return [id, { at: [x[0] - WIDE, x[1] + WIDE, z[0] - WIDE, z[1] + WIDE, low, high], safe: [x[0] + 0.7, x[1] - 0.7, z[0] + 0.7, z[1] - 0.7] }]; // prettier-ignore
  }),
);
rooms.living.safe = [-1.8, 1.8, -1.6, 2];
/** where one room leads into the next: a step inside either side of every doorway somebody can walk through */
const doors = DOORWAYS.filter((d) => d.look !== 'lattice').map((d) => {
  const [nx, nz] = INTO[d.side],
    r = ROOMS[d.a],
    k = nx ? 'x' : 'z',
    at = r[k][d.side.endsWith('0') ? 0 : 1],
    p = (e) => (nx ? [at + nx * e, d.at] : [d.at, at + nz * e]);
  return [d.a, p(0.5), d.b, p(-0.66)];
});
/** what a ball meets by name: [name, from, to], the first box with the middle of a shape in it. Walls, floors and ceilings keep their own */
const NAMES = [
  ['cellar', [-2.1, -3, 4.6], [1.4, -0.25, 9.1]], // the steps down behind the little gate
  ['hearth', [0.9, 0, -4.4], [1.95, 0.5, -4]],
  ['fireplace', [0.2, 0, -4.4], [2.65, 1.5, -3.9]],
  ['mantel', [0.2, 1.3, -4.4], [2.65, 2.3, -3.8]],
  ['frames', [-1.6, 0.9, 4.45], [0.75, 2.6, 4.75]],
  ['basket', [3.85, 0, 2.25], [4.45, 0.6, 2.85]],
  ['stool', [-5.2, 0, 5.6], [-4.3, 0.7, 6.3]],
  ['piano', [-5.7, 0, 4.8], [-3.9, 1.7, 5.7]],
  ['chandelier', [2.4, 1.6, 6.2], [4.7, 3, 8.6]],
  ['duck', [1.6, F + 0.2, 21.2], [2.05, F + 0.75, 21.75]],
  ['charm', [-7, 2, 11.6], [-6.7, 2.8, 12.1]],
];
const FIXED = new Set(['wall', 'ceiling', 'carpet', 'planks', 'slate', 'tiles', 'glass', 'ground']);
const call = (label, mat, risk) => ({ label, mat, call: true, risk });
const SURF = {
  // his carpets swallow every step. A ball needs a floor: under these lie boards
  carpet: { label: 'the carpet', mat: 'planks', floor: 'carpet', call: false },
  soft: call('something soft', 'cloth', 1),
  ceiling: call('the ceiling', 'plaster', 2.5),
  hearth: { label: 'the fire', mat: 'stone', call: false },
  fireplace: call('the fireplace', 'brick', 3),
  mantel: call('the mantelpiece', 'wood', 3.5),
  frames: call('the nine frames', 'glass', 2),
  cellar: { label: 'the cellar stairs', mat: 'wood', call: false },
  basket: call('the basket', 'wood', 2.5),
  stool: call('the piano stool', 'wood', 2.5),
  piano: call('the piano', 'wood', 2),
  chandelier: call('the chandelier', 'glass', 3.5),
  duck: call('the rubber duck', 'plastic', 5),
  charm: call('the blue glass by the front door', 'glass', 4),
};
/** a moving piece where it hangs when it is still: for shapes and tests */
const still = ({ out, at: [x, y, z], yaw }) => {
  const s = Math.sin(yaw), c = Math.cos(yaw), geo = {}; // prettier-ignore
  for (const [k, g] of Object.entries(out.geo)) {
    const p = g.p.slice();
    for (let i = 0; i < p.length; i += 3) {
      const [a, b, d] = [g.p[i], g.p[i + 1], g.p[i + 2]];
      (p[i] = x + a * c + d * s), (p[i + 1] = y + b), (p[i + 2] = z - a * s + d * c);
    }
    geo[k] = { ...g, p };
  }
  return Object.assign(Object.create(Object.getPrototypeOf(out)), out, { geo, col: [], more: [] });
};
const made = {};
/** summer: the house on Tandrus Day */
async function plan(summer) {
  if (made[summer]) return made[summer];
  const [{ furnish, SURF: HIS }, { placeOf }, { season }, { dressUp, NAMES: PARTY }] = await Promise.all([
    import('../home/rooms.js'),
    import('../../map/core.js'),
    import('../home/kit.js'),
    import('./house-summer.js'),
  ]);
  season.summer = summer;
  const { rooms: R } = furnish();
  season.summer = false;
  if (summer) dressUp(R);
  const outs = Object.values(R).flatMap((q) => [q.shell, ...q.things, ...q.live.map(still)]),
    surf = {
      ...MORE,
      ...HIS,
      ...SURF,
      ...(summer && { ...PARTY, hearth: call('the empty hearth', 'stone', 3) }),
      ground: { label: 'the floor', mat: 'planks', call: false },
    };
  return (made[summer] = {
    R,
    outs,
    build: () =>
      finish(
        placeOf({ id: summer ? 'summerhouse' : 'house', surf, light: { sun: [-24, 58] } }, outs),
        outs,
        summer && new Set(Object.keys(PARTY)),
      ),
  });
}
/** own: names that pieces bring along themselves */
function finish(place, outs, own) {
  place.like = 'house'; // for the names of its pieces
  // his fireplace is one plain block. Here the hollow with the fire in it is open: two sides and what lies over them
  const i = place.col.findIndex((c) => c.of === 'living 2' && c.t === 'box' && c.h[0] > 0.9),
    [x, y, z] = place.col[i].c,
    [w, h, d] = place.col[i].h,
    part = (c, k) => ({ ...place.col[i], c, h: k });
  place.col.splice(
    i,
    1,
    ...[-1, 1].map((k) => part([x + (k * (w + HOLE[0])) / 2, y, z], [(w - HOLE[0]) / 2, h, d])),
    part([x, (HOLE[1] + y + h) / 2, z], [HOLE[0], (y + h - HOLE[1]) / 2, d]),
  );
  fill(place, outs, { bounds: cf.bounds, low: -2.4, high: F + 5 });
  place.col.unshift({ t: 'cup', s: 'basket', of: 'basket', c: [4.15, 0.17, 2.55], r: 0.24, h: 0.17, wall: 0.015 });
  for (const c of [...place.col, ...place.more]) {
    if (c.t === 'cup') continue;
    const n = NAMES.find(([, a, b]) => c.c.every((v, i) => v >= a[i] && v <= b[i]));
    if (n && (n[0] === 'cellar' || (!FIXED.has(c.s) && !(own && own.has(c.s))))) c.s = n[0];
  }
  place.holds = [];
  return settle(name(place));
}
/** it lies in the fire. A fast one may still jump out again */
const HOT = (s) => Math.abs(s.x - 1.42) < HOLE[0] && s.y < HOLE[1] && s.z < -4.06 && Math.hypot(s.vx, s.vy, s.vz) < 2.5;
export const cf = town({
  id: 'house',
  inside: 'snowhouse',
  edge: EDGE,
  title: 'Inside the snow house',
  from: 'the snow house',
  trip: 'Going inside',
  loading: 'Shoes off',
  arrive: 'Shoes off. And not near the piano.',
  blurb: 'Warm, carpeted, and full of things that were not meant to be hit by a ball.',
  scout: 'juno',
  expo: 1.75,
  bounds: [12, 25],
  play: [-9.6, 6.2, -4.4, 21.95, -0.4],
  safe: rooms.living.safe,
  deepY: -1.6,
  top: 5,
  eyes: [1.5, F + 1.5],
  respawn: [0, 0, 2.6],
  look: Math.PI,
  start: [
    [0, 2.6, Math.PI],
    [1.3, 2.4, Math.PI + 0.3],
    [-1.3, 2.4, Math.PI - 0.3],
  ],
  homes: [
    [1.9, 1.2],
    [-1.7, 1],
  ],
  bench: [
    [2.3, 1.8],
    [-2.2, 1.6],
  ],
  spots: [[0, 1.4], [-1.6, -1.2], [2.4, 0.4], [3.4, 8.6], [3.4, 11.4], [-4.4, 7.4], [-0.4, 11.2]], // prettier-ignore
  posts: [[-0.4, 12, F], [3.4, 8, F], [3.4, 14, F], [-7, 12.2, F], [2.3, 19.7, F]], // prettier-ignore
  tunes: [-3.6, 0.6, 3.9],
  rooms,
  doors,
  sunBox: [-4.6, 5.7, -4.4, 14.6],
  help: ['Somebody upstairs', 'Is this yours? It came up on its own.'],
  /** the way out again. yaw: how you stand when you have come in here */
  gates: {
    front: { at: [-6.1, 0, 11.85], yaw: Math.PI / 2, r: 1.25, to: 'snowhouse', gate: 'front', say: 'Go outside' },
    back: { at: [5.36, 0, 7.6], yaw: -Math.PI / 2, r: 1.15, to: 'snowhouse', gate: 'back', say: 'Go out the back' },
  },
  ride: {
    cellar: [
      'went down to the cellar',
      'Under the little gate and down the steps, one at a time. The light down there has never worked.',
      'y',
      0.4,
      (s) => s.y < -0.4,
    ],
    hearth: [
      'is in the fire',
      'It rolled in between the logs. There was a smell, and then there was not.',
      'y',
      -9,
      HOT,
    ],
    fireplace: ['is in the fire', 'It hit the back of the fireplace and dropped in the logs. It was over quickly.', 'y', -9, HOT], // prettier-ignore
  },
  /** and what brings one back: luck.js */
  said: {
    back: {
      cellar: [
        'A voice from the cellar',
        'Did somebody lose this?',
        'It came back up the cellar stairs with dust on it, and nobody will say who threw it.',
      ],
    },
  },
  lost: ['is gone', 'It is somewhere in this house. So are eleven socks and a cat toy from 2009.'],
  dares: [
    ['h1', 'Off the nine frames', { hits: ['frames'] }, 1],
    ['h2', 'One note on the piano', { hits: ['piano'] }, 1],
    ['h3', 'Off the ceiling', { hits: ['ceiling'] }, 1],
    ['h4', 'Into the basket', { hits: [], into: 'basket' }, 2],
    ['h5', 'Along the mantelpiece', { hits: ['mantel'] }, 3],
    ['h6', 'Off the fireplace, and not into the fire', { hits: ['fireplace'] }, 3],
    ['h7', 'Off the chandelier', { hits: ['chandelier'] }, 3],
    ['h8', 'Upstairs: squeak the rubber duck', { hits: ['duck'] }, 4],
  ],
});
const { hearth: _h, fireplace: _f, ...ride } = cf.ride;
/** the same house when it is Tandrus Day in the garden (../../../wedding/). For balls, marks and dares it is the same place: `version`, js/places.js */
const warm = {
  ...cf,
  id: 'summerhouse',
  version: 'house',
  yard: 'wedding',
  arrive: 'Shoes off. Everybody else is in the garden.',
  blurb: 'Quiet and cool, with the whole party outside the windows.',
  gates: Object.fromEntries(Object.entries(cf.gates).map(([k, g]) => [k, { ...g, to: 'wedding' }])),
  ride, // nothing burns
  dares: cf.dares.map((d) => (d[0] === 'h6' ? [d[0], 'Off the fireplace', ...d.slice(2)] : d)),
};
const build = (cf, summer) => ({
  ...cf,
  async make() {
    const q = await plan(summer),
      place = q.build();
    Object.defineProperties(place, { outs: { value: q.outs }, doc: { value: { id: cf.id } } });
    return place;
  },
  async bring(R, id, look, on = () => {}) {
    const q = await plan(summer);
    delete made[summer]; // draw.js takes the pieces apart as it goes
    on(0.3);
    const { showHouse } = await import('./house-show.js');
    return showHouse(R, q, on, summer);
  },
});
export const summerhouse = build(warm, true);
export default build(cf, false);
