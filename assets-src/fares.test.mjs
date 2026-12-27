// Towns are paid for once, and nobody loses one they have been to
import assert from 'node:assert/strict';
import { fresh, clean } from '../game/js/saves.js';
import { PLACES, TOWNS, homeOf } from '../game/js/places.js';
import {
  opened,
  isOpen,
  fareOf,
  openTown,
  within,
  FARE,
  HOME,
  isReachable,
  isStamped,
} from '../game/js/fares.js';
const s = fresh();
assert.equal(HOME, 'snowhouse');
assert.equal(homeOf(s), 'wedding', 'new save starts at the snow house on Tandrus Day');
assert.deepEqual(opened(s), [HOME]);
assert(
  TOWNS.filter((id) => id !== HOME).every((id) => fareOf(id) > 0 && !isOpen(s, id)),
  'every other town has a price',
);
assert(isOpen(s, 'wedding') && isOpen(s, 'snowhouse') && isOpen(s, 'house') && isOpen(s, 'summerhouse'), 'home seasons & inside are open');
assert(isOpen(s, 'chapel') && isOpen(s, 'airport'), 'Rome and the way there ask no coins');
assert(!openTown(s, 'orem') && s.coins === 1, 'not enough');
s.coins = FARE.orem + 3;
assert.equal(within(s, FARE.orem - 1), 'orem');
assert.equal(within(s, FARE.orem), undefined, 'said once');
assert(openTown(s, 'orem') && s.coins === 3 && isOpen(s, 'orem'));
assert(openTown(s, 'orem') && s.coins === 3, 'only once');
assert(isOpen(clean(JSON.parse(JSON.stringify(s))), 'orem'), 'kept with the save');
/* the place you begin in must be able to pay for the next */
const pays = PLACES.wedding.dares.reduce((a, d) => a + d[3], 0);
assert(pays > FARE.orem, `dares in wedding pay ${pays}`);
/* an older save */
const old = { ...fresh(), at: 'perugia', balls: [{ state: 'left', wait: { at: 'valparaiso' }, story: { places: {} } }] };
assert.deepEqual(opened(old).sort(), ['perugia', 'valparaiso', HOME].sort());
assert(!isOpen(old, 'bangkok') && isOpen({ ...fresh(), free: true }, 'bangkok'));
/* braided trajectory: only Orem and Valparaíso are reachable to buy at the start */
assert(isReachable(fresh(), 'orem') && isReachable(fresh(), 'valparaiso'), 'tier 1 reachable from start');
assert(!isReachable(fresh(), 'alley') && !isReachable(fresh(), 'bangkok'), 'tier 2 locked until tier 1 stamped');
assert(!openTown({ ...fresh(), coins: 200 }, 'bangkok'), 'cannot skip ahead before stamping parent');
const stamped = { ...fresh(), coins: 200, adv: { towns: { valparaiso: { boss: { done: true } } } } };
assert(isStamped(stamped, 'valparaiso') && isReachable(stamped, 'bangkok') && openTown(stamped, 'bangkok'));
/* stamping snowhouse via Tandrus Day dares works too */
const wd = fresh();
const wNeed = Math.ceil(PLACES.wedding.dares.length * 0.6);
for (let i = 0; i < wNeed; i++) wd.dares[PLACES.wedding.dares[i][0]] = 1;
assert(isStamped(wd, 'snowhouse'), '60% Tandrus Day dares stamps snowhouse');
/* both seasons of the snow house are free in-world via the hidden icicle */
assert(!TOWNS.includes('wedding') && fareOf('wedding') === 0 && fareOf('summerhouse') === 0);
assert(isOpen({ ...fresh(), free: true }, 'wedding'), 'Freeplay asks nothing');
console.log('FARES OK', pays, 'coins in dares at home, prices', FARE);
