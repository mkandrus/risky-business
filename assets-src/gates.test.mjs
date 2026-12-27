// Doors into another place (js/gates.js), and going through one together online: everybody agrees, or nobody goes.   node assets-src/gates.test.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { PLACES, TOWNS, homeOf, inSeason, nameOf, sameAs, seasonOf, townOf, versionsOf } from '../game/js/places.js';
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
      b = behind(id, k, seasonOf(id)),
      back = behind(b?.to, b?.gate, seasonOf(b?.to) || seasonOf(id)),
      q = { x, y, z };
    assert.ok(b, `${id} ${k} leads nowhere`);
    assert.deepEqual([back.to, back.gate], [id, k], `${id} ${k}: the way back is another door`);
    const floor = phys.ground(x, y + 1.2, z, 0, 'crew');
    assert.ok(Math.abs(floor - y) < 0.2, `${id} ${k}: the floor is at ${floor.toFixed(2)}, not ${y}`);
    for (const h of [0.5, 1, 1.6])
      assert.ok(phys.near(x, y + h, z, 0, 'feet').d > 0.26, `${id} ${k}: something is in the way at ${h} m`);
    cf.walk(q);
    assert.ok(Math.hypot(q.x - x, q.z - z) < 0.05, `${id} ${k}: nobody can stand there`);
    n++;
  }
}
assert.equal(n, 11);
assert.equal(behind('snowhouse', 'constructor'), null);
assert.equal(behind('nowhere', 'front'), null);
assert.ok(!TOWNS.includes('house') && inside(PLACES.house.edge, { x: 0, z: 0 }));
assert.equal(fareOf('house'), 0);
assert.ok(
  isOpen({ open: ['snowhouse'], balls: [] }, 'house') &&
    isOpen({ open: ['snowhouse'], balls: [] }, 'summerhouse') &&
    !isOpen({ open: ['snowhouse'], balls: [] }, 'orem'),
);
// ---------- two seasons of one place
const SNOW = 'snowhouse',
  SUN = 'wedding';
assert.deepEqual(versionsOf(SNOW), [SNOW, SUN]);
assert.ok(!TOWNS.includes(SUN) && !TOWNS.includes('summerhouse') && !versionsOf('orem').length);
for (const id of [SNOW, SUN, 'house', 'summerhouse']) assert.equal(townOf(id), SNOW);
assert.deepEqual([SNOW, SUN, 'house', 'summerhouse', 'orem'].map(seasonOf), [SNOW, SUN, SNOW, SUN, '']);
assert.deepEqual([sameAs(SUN), sameAs('summerhouse'), sameAs('house')], [SNOW, 'house', 'house']);
assert.equal(inSeason('orem', SUN), 'orem');
assert.equal(inSeason(SNOW, 'constructor'), SNOW);
assert.deepEqual(
  [{ at: SNOW }, { at: SNOW, season: SUN }, { at: SNOW, season: SNOW }, { at: 'orem', season: SUN }, { at: SUN }, { at: 'x' }].map(homeOf), // prettier-ignore
  [SUN, SUN, SNOW, 'orem', SUN, SUN],
);
/** every way out of either garden, and back in: always the garden you came from, whatever the save thought before */
for (const [garden, inside] of [
  [SNOW, 'house'],
  [SUN, 'summerhouse'],
])
  for (const [k, to] of [
    ['front', inside],
    ['back', inside],
    ['car', 'orem'],
  ])
    for (const before of ['', SNOW, SUN, 'nonsense']) {
      const out = behind(garden, k, before);
      assert.equal(out.to, to, `${garden} ${k}`);
      const back = behind(out.to, out.gate, seasonOf(out.to) || seasonOf(garden));
      assert.deepEqual([back.to, back.gate], [garden, k]);
      if (to === inside) assert.equal(behind(inside, k, before).to, garden, 'the house knows its garden');
    }
assert.equal(behind('orem', 'doors').to, SNOW, 'never chosen: snow');
assert.equal(behind('orem', 'doors', SUN).to, SUN, 'the version chosen last');
/* the map of the room */
assert.equal(behind('orem', 'map:wedding').to, SUN);
assert.equal(behind(SUN, 'map:snowhouse', SUN).to, SNOW, 'picked by name, it is that one');
assert.equal(behind(SUN, 'map:summerhouse'), null);
assert.equal(nameOf(SUN), 'The snow house: Tandrus Day');
// ---------- together
let last = null; // the party before: forgotten when the next one begins
const way = (place, gate) =>
    gate === 'front'
      ? place === 'valparaiso'
        ? { to: 'house', gate: 'front' }
        : { to: 'valparaiso', gate: 'front' }
      : null,
  table = async (o = {}) => {
    for (const q of last?.guests || []) (q.said.length = 0), (q.s = q.room = null);
    const p = (last = new Party({ peers: 3, seed: 5, delay: 40, behind: way, place: 'valparaiso', ...o }));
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
{
  // three people through every door of both gardens and back: the season travels with the room
  for (const [garden, inside] of [
    [SNOW, 'house'],
    [SUN, 'summerhouse'],
  ]) {
    /* the host's own save remembers the other season: that must not matter */
    const p = await table({ seed: 11, behind, seasonOf, season: garden === SUN ? SNOW : SUN, place: garden }),
      go = async (id) => {
        p.guests[1].room.ask(id);
        await p.run(0.6);
        for (const q of p.guests) if (q !== p.guests[1]) q.room.answer(true);
        await p.run(0.6);
        p.truth.clear();
        p.wrong = 0;
        for (const q of p.guests) q.said.length = 0; // the sessions of the last place are in there, 50 MB each
        await p.run(3);
      };
    for (const [gate, other] of [
      ['front', inside],
      ['back', inside],
      ['car', 'orem'],
    ]) {
      await go(gate);
      assert.deepEqual(at(p), [other, other, other], `${garden} ${gate}`);
      for (const q of p.guests) assert.equal(q.room.season, garden);
      await go(PLACES[garden].gates[gate].gate);
      assert.deepEqual(at(p), [garden, garden, garden], `${garden} ${gate} and back`);
      for (const q of p.guests) assert.ok(q.room.gate === gate && q.room.session.ready);
    }
  }
}
{
  // in the mall, from the wedding: somebody comes later, somebody loads the page again, and then the host leaves. The way back is still summer
  const p = await table({ seed: 12, behind, seasonOf, place: SUN });
  p.guests[1].room.ask('car');
  await p.run(0.6);
  for (const q of p.guests) q.room.answer(true);
  await p.run(4);
  assert.deepEqual(at(p), ['orem', 'orem', 'orem']);
  const late = p.person(false);
  late.still = true;
  await p.run(4);
  assert.ok(late.room.place === 'orem' && late.room.season === SUN && late.room.session?.ready, 'a late joiner');
  const token = p.guests[2].room.token;
  p.kill(p.guests[2]);
  await p.run(1);
  const again = p.person(false, token);
  again.still = true;
  await p.run(4);
  assert.ok(again.room.season === SUN && again.room.session?.ready, 'the page loaded again');
  p.kill(p.host);
  await p.run(16);
  const all = p.guests.filter((q) => !q.off),
    boss = all.find((q) => q.room.hosting);
  assert.ok(boss && boss !== p.host && boss.room.season === SUN, 'a new host');
  boss.room.ask('doors');
  await p.run(0.6);
  for (const q of all) q.room.answer(true);
  await p.run(4);
  for (const q of all) assert.ok(q.room.place === SUN && q.room.gate === 'car', q.room.place);
}
console.log('GATES OK');
