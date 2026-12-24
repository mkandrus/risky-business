// The two sides of a relationship: does each way of playing lead somewhere different, and how long does it take?
//   node assets-src/bond.test.mjs
import assert from 'node:assert';
const { grow, sides, seeing, luckOf, relation, worth, freshness, natureOf, NATURES, EVERYDAY, FIRST, untold, storyOf } =
    await import('../game/js/bond.js'),
  { level } = await import('../game/js/ui.js');
const ball = (o = {}) => ({ seed: 0, bond: 0, ...o });
/* a ball from an old save is split evenly, and help is exactly what it was */
for (const bond of [0, 5, 10, 32, 80, 200]) {
  const d = ball({ bond });
  assert.equal(sides(d).risk + sides(d).known, bond);
  assert.equal(seeing(d), level(bond));
  assert.equal(luckOf(d), level(bond));
}
/* a plain bond += somewhere in the game counts as familiarity */
{
  const d = ball({ bond: 20 });
  sides(d);
  d.bond += 10;
  assert.deepEqual(sides(d), { risk: 10, known: 20 });
}
/* loving danger or company changes what the same afternoon does */
const by = (id) => ball({ seed: NATURES.findIndex((n) => n.id === id) });
{
  const a = by('daring'),
    b = by('homely');
  assert.equal(natureOf(a).id, 'daring');
  for (const d of [a, b]) grow(d, { risk: 10, known: 10 });
  assert(sides(a).risk > sides(b).risk && sides(a).known < sides(b).known);
  assert.equal(a.bond, b.bond);
}
/* a safe day, a normal one and a dangerous one. tricks: how many different shots they know */
const play = (d, { style, danger, tricks, n }) => {
  const at = {};
  for (let i = 1; i <= n; i++) {
    grow(d, worth({ style, danger, called: true, ok: i % 4 !== 0, fresh: freshness(storyOf(d), 't' + (i % tricks)) }));
    grow(d, { known: 3 * EVERYDAY.bounce + EVERYDAY.minute / 5 });
    const l = level(d.bond);
    for (let q = 1; q <= l; q++) at[q] ||= i;
  }
  return at;
};
const got = {};
for (const [name, o] of Object.entries({
  safe: { style: 2.6, danger: 0.5, tricks: 4 },
  normal: { style: 4, danger: 2.2, tricks: 6 },
  reckless: { style: 4, danger: 6.5, tricks: 6 },
})) {
  const d = ball(),
    at = play(d, { ...o, n: 90 });
  got[name] = { d, at };
  console.log(
    name.padEnd(9),
    'throws to each level',
    at,
    '| after 90:',
    relation(d),
    '| risk',
    sides(d).risk.toFixed(0),
    'familiar',
    sides(d).known.toFixed(0),
  );
}
assert(got.reckless.at[1] < got.safe.at[1], 'danger is the quicker way in');
assert(got.safe.at[1] <= 15, 'but anybody can get to know a ball in a few minutes');
assert(sides(got.safe.d).known > sides(got.safe.d).risk && sides(got.reckless.d).risk > sides(got.reckless.d).known);
assert.notEqual(relation(got.safe.d), relation(got.reckless.d));
/* one truly risky catch is enough for a ball to travel with you */
{
  const d = ball();
  grow(d, worth({ style: 4, danger: 7, called: true }));
  grow(d, { risk: FIRST });
  assert.equal(level(d.bond), 1);
}
/* dreams wait for closeness, a second country and nerve */
{
  const d = ball({ bond: 60 }),
    s = storyOf(d);
  assert.equal(untold(d).length, 2);
  s.places = { valparaiso: {}, perugia: {} };
  s.top = 6;
  assert.equal(untold(d).length, 0);
  /* two quiet things do as well as danger, one doesn't */
  s.top = 0;
  s.quiet = { 'walk@perugia': 1 };
  assert.equal(untold(d).length, 1);
  s.quiet.waited = 1;
  assert.equal(untold(d).length, 0);
  s.places = { perugia: {}, chapel: {} };
  assert.equal(untold(d).length, 1, 'Perugia and Rome are one country');
}
/* children: same kind, colours of their own, one mark, and strangers */
{
  const { junior, tokenOf } = await import('../game/js/junior.js'),
    p = {
      id: 'a',
      name: 'Pickle',
      kind: 'swirl',
      col: ['#ff3d6e', '#ffd23f', '#e8fbff'],
      trait: 'true',
      scuffs: [{ p: [0, 1, 0], r: 0.2, s: 'a bench' }],
      bond: 200,
    };
  for (let i = 0; i < 40; i++) {
    const c = junior(tokenOf(p), { seed: i, place: 'Rome', nth: i % 9, traits: ['true', 'big'] });
    assert.equal(c.kind, 'swirl');
    assert(
      c.col.every((q) => /^#[0-9a-f]{6}$/.test(q)),
      c.col.join(),
    );
    assert.notDeepEqual(c.col, p.col);
    assert(c.bond === 0 && c.scuffs.length === 1 && c.called.length <= 22 && c.parent.id === 'a');
  }
  assert.equal(junior(tokenOf(p), { seed: 1, place: '', traits: ['true'] }).called, 'Pickle Junior');
}
console.log('BOND OK');
