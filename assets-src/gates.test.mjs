// Doors into another place (js/gates.js), and going through one together online: everybody agrees, or nobody goes.   node assets-src/gates.test.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { PLACES, TOWNS } from '../game/js/places.js';
import { fareOf, isOpen } from '../game/js/fares.js';
import { inside } from '../game/js/rip/roam/near.js';
import { Physics } from '../game/js/physics.js';
import { readPlace } from './mapfile.mjs';
import { Party } from './net-table.mjs';
// gates.js itself needs no page, but what it imports does
register(
  'data:text/javascript,' +
    encodeURIComponent(
      `const S={'./ui.js':'export const esc=String','./audio.js':'export const sfx={}'};export async function resolve(s,c,n){return S[s]&&c.parentURL.endsWith('gates.js')?{url:'data:text/javascript,'+encodeURIComponent(S[s]),shortCircuit:true}:n(s,c)}`,
    ),
);
const { behind } = await import('../game/js/gates.js');
// ---------- the doors
let n = 0;
for (const [id, cf] of Object.entries(PLACES)) {
  if (!cf.gates) continue;
  const phys = new Physics(await readPlace(id), cf);
  for (const [k, g] of Object.entries(cf.gates)) {
    const [x, y, z] = g.at,
      b = behind(id, k),
      q = { x, y, z };
    assert.ok(b, `${id} ${k} leads nowhere`);
    assert.deepEqual(
      [behind(b.to, b.gate).to, behind(b.to, b.gate).gate],
      [id, k],
      `${id} ${k}: the way back is another door`,
    );
    const floor = phys.ground(x, y + 1.2, z, 0, 'crew');
    assert.ok(Math.abs(floor - y) < 0.2, `${id} ${k}: the floor is at ${floor.toFixed(2)}, not ${y}`);
    for (const h of [0.5, 1, 1.6])
      assert.ok(phys.near(x, y + h, z, 0, 'feet').d > 0.26, `${id} ${k}: something is in the way at ${h} m`);
    cf.walk(q);
    assert.ok(Math.hypot(q.x - x, q.z - z) < 0.05, `${id} ${k}: nobody can stand there`);
    n++;
  }
}
assert.equal(n, 4);
assert.equal(behind('snowhouse', 'constructor'), null);
assert.equal(behind('nowhere', 'front'), null);
assert.ok(!TOWNS.includes('house') && inside(PLACES.house.edge, { x: 0, z: 0 }));
assert.equal(fareOf('house'), 0);
assert.ok(!isOpen({ open: ['valparaiso'], balls: [] }, 'house') && isOpen({ open: ['snowhouse'], balls: [] }, 'house'));
// ---------- together
const way = (place, gate) =>
    gate === 'front'
      ? place === 'valparaiso'
        ? { to: 'house', gate: 'front' }
        : { to: 'valparaiso', gate: 'front' }
      : null,
  table = async (o = {}) => {
    const p = new Party({ peers: 3, seed: 5, delay: 40, behind: way, place: 'valparaiso', ...o });
    for (const q of p.guests) q.still = true;
    await p.run(2);
    p.host.room.start();
    await p.run(4);
    assert.ok(
      p.guests.every((q) => q.room.session?.ready),
      'everybody plays',
    );
    return p;
  },
  at = (p) => p.guests.filter((q) => !q.off).map((q) => q.room.place),
  heard = (q, what) => q.said.filter(([w, d]) => w === 'notice' && d.what === what).length;
{
  // everybody says yes, one after the other
  const p = await table(),
    [a, b, c] = p.guests,
    game = a.room.game;
  const from = a.room.place;
  b.room.ask('front');
  await p.run(1);
  for (const q of p.guests)
    assert.deepEqual([q.room.door.by, q.room.door.yes.length, q.room.door.of], [b.room.slot, 1, 3]);
  b.room.answer(true); // twice is still once
  c.room.ask('front'); // one question at a time
  a.room.answer(true);
  await p.run(1);
  assert.equal(c.room.door.yes.length, 2);
  assert.deepEqual(at(p), [from, from, from], 'two of three are not enough');
  assert.equal(p.wrong, 0);
  c.room.answer(true);
  await p.run(1);
  p.truth.clear(); // what net-table.mjs compares is kept by tick, and in the new place they count from nought again
  p.wrong = p.compared = 0;
  await p.run(4);
  assert.deepEqual(at(p), ['house', 'house', 'house']);
  for (const q of p.guests)
    assert.ok(
      q.room.game > game && q.room.gate === 'front' && !q.room.door && q.room.session.ready && q.room.phase === 'play',
    );
  assert.ok(p.wrong === 0 && p.compared > 5, `${p.wrong} of ${p.compared} states differ`);
  // and somebody who comes later is brought to where everybody is
  const d = p.person(false);
  d.still = true;
  await p.run(4);
  assert.ok(d.room.place === 'house' && d.room.gate === 'front' && d.room.session?.ready);
}
{
  // one no is enough, and then one can ask again
  const p = await table({ seed: 6 }),
    [a, b, c] = p.guests,
    from = a.room.place;
  a.room.ask('front');
  await p.run(1);
  b.room.answer(true);
  await p.run(0.5);
  c.room.answer(false);
  await p.run(1);
  assert.deepEqual(at(p), [from, from, from]);
  for (const q of p.guests) assert.ok(!q.room.door && heard(q, 'shut-no') === 1);
  c.room.ask('front');
  await p.run(1);
  assert.deepEqual([b.room.door.by, b.room.door.yes.length], [c.room.slot, 1], 'the old yes does not count');
  // nobody answers: it is off by itself
  await p.run(31);
  for (const q of p.guests) assert.ok(!q.room.door && heard(q, 'shut-late') === 1 && q.room.place === from);
  // a door that is not there
  b.room.ask('cellar');
  await p.run(1);
  assert.ok(!a.room.door);
}
{
  // whoever has not answered leaves: then the others are everybody
  const p = await table({ seed: 7 }),
    [a, b, c] = p.guests;
  b.room.ask('front');
  await p.run(0.5);
  a.room.answer(true);
  await p.run(0.5);
  assert.ok(a.room.door);
  c.room.leave();
  c.off = true;
  await p.run(4);
  assert.deepEqual(at(p), ['house', 'house']);
}
{
  // whoever asked leaves: it is off
  const p = await table({ seed: 8 }),
    [a, b, c] = p.guests,
    from = a.room.place;
  b.room.ask('front');
  await p.run(0.5);
  b.room.leave();
  b.off = true;
  await p.run(1);
  assert.ok(!a.room.door && !c.room.door && a.room.place === from);
}
{
  // not in the middle of a match for letters
  const p = await table({ seed: 9, mode: 'horse' });
  p.guests[1].room.ask('front');
  await p.run(1);
  assert.ok(!p.host.room.door);
}
{
  // alone in a room: nobody to ask
  const p = await table({ peers: 1, seed: 10 });
  p.host.room.ask('front');
  await p.run(2);
  assert.equal(p.host.room.place, 'house');
}
console.log('GATES OK');
