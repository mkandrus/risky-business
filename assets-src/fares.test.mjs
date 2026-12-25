// Towns are paid for once, and nobody loses one they have been to
import assert from 'node:assert/strict';
import { fresh, clean } from '../game/js/saves.js';
import { PLACES, TOWNS } from '../game/js/places.js';
import { opened, isOpen, fareOf, openTown, within, FARE, HOME } from '../game/js/fares.js';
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
console.log('FARES OK', pays, 'coins in dares at home, prices', FARE);
