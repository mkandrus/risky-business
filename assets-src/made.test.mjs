// Somebody made in a room is remembered by the room: whoever comes back with an empty browser finds them again (net/room.js).
//   node assets-src/made.test.mjs
import assert from 'node:assert/strict';
import { Room } from '../game/js/net/room.js';
import { carry, made, known } from '../game/js/net/cast.js';
import { personOf, CAST } from '../game/js/cast/index.js';
import { roll } from '../game/js/cast/mine.js';
import { PROTO } from '../game/js/net/wire.js';
const wire = () => ({ open: true, said: [], tell(m) { this.said.push(structuredClone(m)); }, send() {}, close() { this.onclose?.(); } }); // prettier-ignore
const who = (name, o) => carry({ ...roll(), name, ...o }),
  R = new Room({ host: true, me: { name: 'Host', pick: 'p01' }, load: async () => null, clock: () => 1000 }),
  join = (pick) => {
    const l = wire();
    R.link(l);
    l.onmessage({ t: 'hello', v: PROTO, me: { name: 'Phone', pick } });
    return l;
  },
  told = (l) => l.said.filter((m) => m.t === 'made').at(-1)?.made;
const a = join('p02');
assert.equal(told(a), undefined, 'nobody made yet, so nothing is said');
const john = who('Johnnyrave', { hair: 'mop' });
assert(known(john) === john);
a.onmessage({ t: 'me', me: { name: 'Phone', pick: john } });
assert.deepEqual(told(a), [john]);
/* gone, and back with an empty browser */
a.onmessage({ t: 'bye' });
const b = join('');
assert.deepEqual(told(b), [john], 'the room still knows them');
/* and the guest believes only what is a person */
const G = new Room({ me: { name: 'Phone' }, load: async () => null, clock: () => 1000 }),
  up = wire();
let news = 0;
G.on((w) => w === 'made' && news++);
G.link(up);
up.onmessage({ t: 'made', made: [john, 'me:{', 'p01', 7, null] });
assert.deepEqual(G.made, [john]);
up.onmessage({ t: 'made', made: 'x' });
assert(!G.made.length && news === 2);
/* the same name is the same person, changed. Looking at somebody again changes nothing */
const again = who('Johnnyrave', { hair: 'fuzz' }),
  n = b.said.length;
b.onmessage({ t: 'me', me: { name: 'Phone', pick: again } });
b.onmessage({ t: 'me', me: { name: 'Phone', pick: again } });
assert.deepEqual(R.made, [again]);
assert.equal(b.said.slice(n).filter((m) => m.t === 'made').length, 1);
/* no more than a dozen */
for (let i = 0; i < 20; i++) b.onmessage({ t: 'me', me: { name: 'Phone', pick: who('N' + i) } });
assert(R.made.length === 12 && made(R.made[0]).name === 'N19');
/* tomorrow */
assert.deepEqual(new Room({ host: true, me: {}, made: R.made }).made, R.made);
/* everybody who takes an id finds the person in it */
assert(personOf(john).name === 'Johnnyrave' && personOf('nobody') === CAST[0] && personOf('p03').id === 'p03');
console.log('MADE OK');
