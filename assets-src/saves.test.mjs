// A full browser: nothing you carry or love is lost, waiting balls go last, and you hear about it.
//   node assets-src/saves.test.mjs
import assert from 'node:assert';
let room = Infinity;
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => {
    if (v.length > room) throw new Error('QuotaExceededError');
    store.set(k, String(v));
  },
};
globalThis.document ??= { createElement: () => ({ getContext: () => null }) };
const { register } = await import('node:module');
register(
  'data:text/javascript,' +
    encodeURIComponent(
      `export async function resolve(s,c,n){return s.endsWith('wardrobe.js')?{url:'data:text/javascript,export const normalizeLook=(l)=>l',shortCircuit:true}:n(s,c)}`,
    ),
);
const { freshSave, writeSlot, makeRoom, loadStore } = await import('../game/js/saves.js');
const S = freshSave(),
  ball = (name, o) => ({ id: name, name, kind: 'swirl', col: ['#fff'], bond: 0, thumb: 'x'.repeat(2000), ...o });
S.balls = [
  ball('Mine', { bond: 5 }),
  ball('Relic', { state: 'relic', bond: 90, left: 1 }),
  ball('Sea dream', { state: 'sea', dreamed: true, bond: 50, left: 1 }),
  ball('Old friend, gone', { state: 'sea', bond: 60, left: 2, story: { pic: 'p'.repeat(3000) } }),
  ball('Stranger, gone', { state: 'sea', bond: 1, left: 3 }),
  ball('Waiting friend', { state: 'left', bond: 40, left: 4 }),
  ball('Waiting stranger', { state: 'left', bond: 2, left: 5 }),
  ball('Waiting stranger 2', { state: 'left', bond: 2, left: 6 }),
].map((b) => ({ state: 'pocket', ...b }));
assert.equal(writeSlot('slot-1', S), true);
/* less and less room: what goes, in order */
const went = [];
for (const r of [17500, 14500, 12500, 10500, 8500]) {
  room = r;
  for (let i = 0; i < 50 && !writeSlot('slot-1', S); i++) {
    const o = makeRoom(S);
    if (!o) break;
    went.push(o.ball ? o.ball.name : o.what);
  }
}
console.log(went.join(' > '));
assert.deepEqual(went, ['stranger', 'photo', 'Waiting stranger', 'Waiting stranger 2', 'Waiting friend']);
assert.deepEqual(
  S.balls.map((b) => b.name),
  ['Mine', 'Relic', 'Sea dream', 'Old friend, gone'],
);
assert.equal(S.strangers, 1);
assert.equal(loadStore().save.balls.length, 4, 'what is left is really saved');
room = 10;
assert.equal(writeSlot('slot-1', S), false, 'a save that does not fit says so');
assert.equal(makeRoom(S), null);
console.log('SAVES OK');
