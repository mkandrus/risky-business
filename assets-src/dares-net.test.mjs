// Dare runs of several people in one room: the points are part of the shared rules, so every computer has the same (game/js/net/rules.js).
//   node assets-src/dares-net.test.mjs
import assert from 'node:assert/strict';
import { Rules } from '../game/js/net/rules.js';
import { call } from '../game/js/net/clean.js';
const surf = { wall: { risk: 1, call: true }, roof: { risk: 3, call: true } },
  make = () => new Rules({ surf, place: { col: [] } });
let t = 0;
/** both computers live through the same ticks. mode of every ball: in the air (2) or in a hand (1) */
const run = (R, said, cmds, events, mode = 1) => {
  t++;
  const S = { p: () => 0, b: (_, f) => (f === 'mode' ? mode : f === 'vx' ? 9 : 0), d: () => 0 };
  for (const r of R)
    r.tick(
      t,
      cmds,
      events,
      S,
      () => {},
      (what, slot, o) => r === R[0] && said.push([what, slot, o]),
    );
};
const A = make(),
  B = make(),
  R = [A, B],
  said = [],
  wall = (dare) => ({ type: 'call', slot: 0, call: call({ hits: ['wall'], dare }) });
/** one throw of somebody: at the wall and back into the hand, or only at the floor */
const shot = (slot, good) => {
  run(R, said, [], [{ type: 'throw', slot }], 2);
  if (good) run(R, said, [], [{ type: 'hit', slot, e: { s: 'wall', v: 5, t: t / 60 } }], 2);
  run(R, said, [], good ? [{ type: 'catch', slot }] : [{ type: 'wet', slot }], 1);
};
assert.equal(call({ hits: ['wall'], dare: 7 }).dare, undefined, 'only 1 and 2 mean something');
run(R, said, [wall(1)], []);
assert.deepEqual({ ...A.s.runs[0] }, { on: 1, score: 0, lives: 3, n: 0, streak: 0, best: 0 });
shot(0, true);
const one = A.s.runs[0].score;
assert(one > 0 && A.s.runs[0].n === 1, 'a dare that is done brings points');
run(R, said, [wall(2)], []);
shot(0, true);
assert(A.s.runs[0].score > 2 * one, 'the second in a row is worth more');
// somebody else, at the same time
run(R, said, [{ ...wall(1), slot: 3 }], []);
shot(3, true);
assert.equal(A.s.runs[3].score, one);
assert.equal(A.s.runs[0].on, 1, 'nobody disturbs anybody');
// late: the state alone is enough
const late = make();
late.load(A.save());
assert.deepEqual(late.s.runs, A.s.runs);
const before = A.s.runs[0].score;
for (let i = 0; i < 3; i++) run(R, said, [wall(2)], []), shot(0, false);
assert.equal(A.s.runs[0].on, 0, 'three misses');
assert.equal(A.s.runs[0].best, before);
assert(said.some(([w, s, o]) => w === 'run' && s === 0 && o.score === before && o.best));
run(R, said, [wall(1)], []);
assert.equal(A.s.runs[0].score, 0, 'a new run');
run(R, said, [{ type: 'call', slot: 0, call: null }], []);
assert.equal(A.s.runs[0].on, 0, 'stopped');
assert.equal(A.s.runs[0].best, before, 'the best stays');
run(R, said, [{ type: 'call', slot: 3, call: call({ hits: ['roof'] }) }], []);
assert.equal(A.s.runs[3].on, 0, 'a call of your own ends it');
run(R, said, [{ type: 'leave', slot: 3 }], []);
assert.equal(A.s.runs[3], undefined);
assert.equal(A.save(), B.save(), 'both computers agree');
console.log('DARES IN A ROOM OK');
