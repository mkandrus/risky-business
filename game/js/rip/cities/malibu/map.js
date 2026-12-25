// Zuma Beach as plain data: all its pieces, and the numbers a place needs. Pure, runs in node: tests/city-malibu.test.mjs walks through it.
import { piece } from '../kit/build.js';
import { C, SKY } from './look.js';
import * as P from './plan.js';
import { bed, sandAt } from './ground.js';
import * as R from './rocks.js';
import * as B from './beach.js';
import * as T from './town.js';
import * as H from './hut.js';
import * as X from './left.js';
import { van } from './van.js';
import * as F from './far.js';
import { car } from './cars.js';
import * as K from './camp.js';
import { dice } from '../kit/draw.js';
import * as N from './corners.js';
import { FOLK } from './people.js';
const { G } = P,
  at = (id, draw, o) => piece(id, G[id].at, G[id].rot, (out) => draw(out, G[id].size), o),
  all = (id, draw, o) => piece(id, [0, 0, 0], 0, draw, o);
/** long grass on the dunes, thickest on their backs */
const grass = (out) => {
  const r = dice(23);
  for (const [cx, cz, a, b, n] of [[17.8, -7.6, 3.4, 3.8, 26], [15.4, -11.4, 1.8, 1.6, 7], [-11.6, 12.9, 1.7, 1.2, 9], [-18, 12.2, 2.0, 1.8, 10], [4.3, 14.0, 1.4, 0.6, 6], [18.2, 9.2, 2.0, 1.4, 11]]) // prettier-ignore
    for (let i = 0; i < n; i++) {
      const t = r() * 6.28,
        q = Math.sqrt(r()),
        x = cx + Math.cos(t) * a * q,
        z = cz + Math.sin(t) * b * q;
      F.tuft(out, x, sandAt(x, z), z, r.in(0.45, 0.95), r.of([C.leaf2, C.dry, C.leaf, C.dry2]), i + cx);
    }
};
export const CITY = {
  id: 'malibu',
  sky: SKY,
  arena: 'twin',
  bowl: P.BOWL_AT,
  room: P.ROOM,
  box: P.BOX,
  edge: P.EDGE,
  spawn: P.SPAWN,
  doors: P.DOORS,
  seats: P.SEATS,
  stands: P.STANDS,
  paths: P.PATHS,
  stand: P.STAND,
  hide: P.HIDE,
  heroAt: P.HERO_AT,
  folk: FOLK,
  low: -0.7,
  surf: {
    sand: { label: 'the sand', mat: 'pave', floor: 'carpet', call: false },
    board: { label: 'a surfboard', mat: 'wood', call: false },
    boat: { label: 'a boat', mat: 'wood', call: false },
    tower: { label: 'the tower', mat: 'wood', call: false },
    post: { label: 'a post', mat: 'metal', call: false },
    net: { label: 'the net', mat: 'cloth', call: false },
    van: { label: 'the van', mat: 'body', call: false },
    shed: { label: 'the boat shed', mat: 'planks', call: false },
  },
  items: [
    all('sand', (out) => bed(out, -28, 28, -26, 15)),
    all('road', T.road),
    at('steps', T.steps),
    all('ramp', T.ramp),
    all('rails', T.rails),
    all('deck', B.deck),
    all('masts', B.masts),
    all('round', B.round),
    at('tower', B.tower),
    at('court', B.court),
    at('hut', H.hut),
    all('shade', H.shade),
    at('van', van),
    at('shed', T.shed),
    piece('rack', [13.5, 0, 6.5], -48, T.rack),
    at('bus', T.bus),
    at('kites', T.kites),
    piece('truck', [18.4, sandAt(18.4, -11.0), -11.0], 172, (out) => car(out, { c: '#ffce3a', kind: 'pickup', c2: '#ffd95e', lights: 1 })),
    all('pole', (out) => B.pole(out, [-2.5, -7.6], [-8.7, -10.6, 4.0])),
    all('cars', T.cars),
    all('palms', X.palms),
    all('cypresses', (out) => (X.cypresses(out), X.carpets(out))),
    all('left', X.left),
    all('lot', X.ground),
    all('post', X.post),
    all('mural', X.mural),
    all('back of the shed', N.shedBack),
    all('lookout', N.lookout),
    all('trailhead', N.trailhead),
    all('pools', N.pools),
    all('roof top', N.roofTop),
    all('nest', N.nest),
    all('bicycles', N.lot),
    all('grove', N.grove, { cell: 'far' }),
    all('logs', K.logs),
    piece('shelter', [-9.3, 0, 2.3], 98, K.shelter),
    piece('serpent', [-10.6, 0, -2.6], 24, K.serpent),
    piece('drying', [-12.2, 0, 0.4], 62, K.drying),
    piece('castle', [3.4, sandAt(3.4, -9.2), -9.2], 14, K.castle),
    piece('dory', [13.0, 0, -1.9], 63, (out) => K.dory(out)),
    all('families', K.families),
    all('kelp', K.kelp),
    all('headland', R.headland),
    all('ledge', R.ledge),
    all('cove', R.cove),
    all('scrub', R.scrub),
    all('grass', grass),
    all('fence', F.fence),
    all('point', (out) => (R.point(out), F.strand(out)), { cell: 'far' }),
    all('creek', F.creek, { cell: 'far' }),
    all('bank', (out) => (F.bank(out), F.houses(out), F.along(out), T.poles(out), X.palmsFar(out)), { cell: 'far' }),
    all('far away', (out) => (F.mountains(out), F.sails(out)), { cell: 'far' }),
  ],
};
