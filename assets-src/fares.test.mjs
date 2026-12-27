// Towns are paid for once, and nobody loses one they have been to
import assert from 'node:assert/strict';
import { fresh, clean } from '../game/js/saves.js';
import { PLACES, TOWNS } from '../game/js/places.js';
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
assert.deepEqual(opened(s), [HOME]);
assert(
  TOWNS.filter((id) => id !== HOME).every((id) => fareOf(id) > 0 && !isOpen(s, id)),
  'every other town has a price',
);
assert(isOpen(s, 'chapel') && isOpen(s, 'airport'), 'Rome and the way there ask no coins');
assert(!openTown(s, 'bangkok') && s.coins === 1, 'not enough');
s.coins = FARE.bangkok + 3;
assert.equal(within(s, FARE.bangkok - 1), 'bangkok');
assert.equal(within(s, FARE.bangkok), undefined, 'said once');
assert(openTown(s, 'bangkok') && s.coins === 3 && isOpen(s, 'bangkok'));
assert(openTown(s, 'bangkok') && s.coins === 3, 'only once');
assert(isOpen(clean(JSON.parse(JSON.stringify(s))), 'bangkok'), 'kept with the save');
/* the towns you begin in must be able to pay for the next */
const pays = PLACES[HOME].dares.reduce((a, d) => a + d[3], 0);
assert(pays > FARE.bangkok, `dares in ${HOME} pay ${pays}`);
/* an older save */
const old = { ...fresh(), at: 'perugia', balls: [{ state: 'left', wait: { at: 'snowhouse' }, story: { places: {} } }] };
assert.deepEqual(opened(old).sort(), ['perugia', 'snowhouse', HOME].sort());
assert(!isOpen(old, 'bangkok') && isOpen({ ...fresh(), free: true }, 'bangkok'));
/* braided trajectory: only Bangkok and The Alley are reachable to buy at the start */
assert(isReachable(fresh(), 'bangkok') && isReachable(fresh(), 'alley'), 'tier 1 reachable from start');
assert(!isReachable(fresh(), 'mexico') && !isReachable(fresh(), 'perugia'), 'tier 2 locked until tier 1 stamped');
assert(!openTown({ ...fresh(), coins: 200 }, 'mexico'), 'cannot skip ahead before stamping parent');
const stamped = { ...fresh(), coins: 200, adv: { towns: { bangkok: { boss: { done: true } } } } };
assert(isStamped(stamped, 'bangkok') && isReachable(stamped, 'mexico') && openTown(stamped, 'mexico'));
/* another season of the snow house: 15 coins on top of it, once, and never without it */
const w = { ...fresh(), coins: 40 };
assert(!TOWNS.includes('wedding') && fareOf('wedding') === 15 && fareOf('summerhouse') === 0);
assert(!isOpen(w, 'wedding') && !openTown(w, 'wedding') && w.coins === 40, 'not without the snow house');
w.coins = 66;
assert(!isReachable(w, 'snowhouse') && !openTown(w, 'snowhouse'), 'snowhouse waits until orem is stamped');
w.adv = { towns: { orem: { boss: { done: true } } } };
assert(openTown(w, 'snowhouse') && w.coins === 16 && !isOpen(w, 'wedding') && !isOpen(w, 'summerhouse'));
assert.equal(within(w, 14), 'wedding');
assert.equal(within({ ...fresh(), coins: 16 }, 14), undefined, 'nobody offers it before the house itself');
assert(isOpen(w, 'house') && openTown(w, 'wedding') && w.coins === 1 && isOpen(w, 'summerhouse'));
assert(openTown(w, 'wedding') && w.coins === 1, 'only once');
assert(isOpen({ ...fresh(), free: true }, 'wedding'), 'Freeplay asks nothing');
/* a ball that waits or was lost there keeps the snow house open, not its other season */
const lost = { ...fresh(), balls: [{ state: 'sea', lostAt: 'wedding', story: { places: {} } }] };
assert.deepEqual(opened(lost).sort(), ['snowhouse', HOME].sort());
console.log('FARES OK', pays, 'coins in dares at home, prices', FARE);
