// The one score of the games for points: does it pay for what is difficult, the same every time, and less for the same targets again?
//   node assets-src/score.test.mjs [town,town]
import assert from 'node:assert/strict';
import { town, readPlace } from './mapfile.mjs';
const { solve, Judge, sturdiness, risk } = await import('../game/js/shots.js');
const { Hard, Tally, Wear, base, times, targetsOf, medalOf, coinsFor, PAY } = await import('../game/js/score.js');
const { POINTS, BEST } = await import('../game/js/adventure/medals.js');
const { ROSTER } = await import('../game/js/adventure/roster.js');
const no = { back: false, spin: false, air: false, jump: false, into: null, sac: false },
  line = (...hits) => ({ ...no, hits }),
  hit = (s, t, more = {}) => ({ s, t, v: 4, ...more });

// ---- extra bounces
{
  const J = (c, l) => {
    const j = new Judge(c, true);
    l.forEach((s, i) => j.feed(typeof s === 'string' ? hit(s, i) : hit(s.s, i, s)));
    return j;
  };
  let j = J(line('mural'), ['mural', 'ground']);
  assert(j.ready && !j.fail && j.extra === 0, 'one bounce on the way home is free');
  j = J(line('mural', 'bus'), ['mural', 'lamp', 'bus', 'ground']);
  assert(j.ready && !j.fail && j.extra === 1);
  j = J(line('mural'), ['mural', 'ground', 'ground']);
  assert(j.fail, 'twice on the ground in a row ends it');
  j = J({ ...line('mural'), exact: true }, ['mural', 'ground']);
  assert.equal(j.fail, 'extra', 'exactly means exactly');
  j = J({ ...line('mural', 'ground'), exact: true }, ['mural', 'ground']);
  assert(j.ready && !j.fail);
  j = J({ ...line('mural'), exact: true }, [{ s: 'bus-lady', m: { crew: true } }, 'juno', 'mural']);
  assert(j.ready && !j.fail && !j.extra, 'nobody pays for people walking into it');
}
// ---- what a call pays
assert.equal(times('none', 3), 0.5);
assert.deepEqual([0, 1, 2, 3, 9].map((n) => times('normal', n)), [1.5, 1.25, 1, 0.75, 0.75]); // prettier-ignore
assert.deepEqual([0, 1].map((n) => times('exact', n)), [2, 0]); // prettier-ignore
// ---- wear
{
  const w = new Wear();
  assert.equal(w.of(['a', 'b']), 1);
  w.use(['a']);
  assert.equal(w.of(['a', 'b']), 0.75);
  w.use(['a']), w.use(['a']);
  assert.equal(w.left('a'), 0);
  assert.deepEqual(targetsOf(line('awning', 'ground', 'awning.edge', 'awning'), false), ['awning']);
  assert.deepEqual(targetsOf(line('ground', 'awning.edge'), true), ['awning.edge'], 'the floor is never a target');
}
// ---- medals and coins
assert.equal(medalOf(29, BEST), 0);
assert.equal(medalOf(110, BEST), 2);
assert.equal(coinsFor(0, 1, 6) + coinsFor(1, 2, 6), 6);
assert.equal(coinsFor(0, 4, 6), 9);
assert.equal(coinsFor(2, 1, 6), 0);
for (const [id, q] of Object.entries(POINTS))
  for (const l of [q.jam, q.box.medals]) assert(l.length === 4 && l.every((v, i) => !i || v > l[i - 1]), id);
for (const id of Object.keys(ROSTER)) assert(POINTS[id], `no medals for ${id}`);

// ---- real throws
const ball = { r: 0.033, e: 0.88, ex: 0.6 };
let ms = 0,
  n = 0;
for (const id of (process.argv[2] || 'wedding,perugia').split(',')) {
  const { phys, cf } = await town(id),
    P0 = await readPlace(id),
    P = P0.place || P0,
    [x, , z] = POINTS[id].box.at,
    y = phys.ground(x, POINTS[id].box.at[1] + 1.5, z),
    who = { x, y, z };
  globalThis.game = { me: { a: { pos: who } } };
  // the box: flat, and enough to aim at
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) assert(Math.abs(phys.ground(x + a, y + 1, z + b) - y) < 0.12, `${id}: the box is not flat`); // prettier-ignore
  let s = 5;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  let l = [];
  for (const q of solve(phys, P, {}, who, { x, y: y + 1.5, z }, ball, { rnd, tries: 500, enough: 60, parts: 0.3 })) l = q; // prettier-ignore
  const row = l.map((q) => {
    const c = line(...q.call.hits),
      t = performance.now(),
      hard = new Hard(phys, P, q.b, who, c).finish();
    ms += performance.now() - t;
    n += 24;
    assert.equal(new Hard(phys, P, { ...q.b }, { ...who }, { ...c }).finish(), hard, 'the same throw, the same number');
    return { hard, fail: 1 - sturdiness(phys, q, who, 16), style: q.r, all: base(hard, c, phys.surf) };
  });
  assert(new Set(l.flatMap((q) => targetsOf(q.call, false))).size >= 8, `${id}: too few targets from the box`);
  const mean = (f) => row.reduce((a, q) => a + f(q), 0) / row.length,
    cor = (f) => {
      const a = mean(f),
        b = mean((q) => q.fail);
      return mean((q) => (f(q) - a) * (q.fail - b)) / Math.sqrt(mean((q) => (f(q) - a) ** 2) * mean((q) => (q.fail - b) ** 2)); // prettier-ignore
    };
  console.log(id, 'throws', row.length, 'follows how often they fail: style', cor((q) => q.style).toFixed(2), 'the new score', cor((q) => q.all).toFixed(2)); // prettier-ignore
  assert(cor((q) => q.all) > 0.7, `${id}: the score does not follow how hard a throw is`);
  // a whole throw, called and not, through to its points
  const q = l[row.findIndex((r) => r.hard > 20 && r.hard < 80)],
    did = line(...q.call.hits),
    go = (call, ok, o) => {
      const T = new Tally(phys, P, q.b, who, call).settle(did, ok, o);
      while (!T.think(3));
      return T.points(phys.surf, new Wear());
    },
    free = go(null, true),
    normal = go(did, true),
    late = go(did, true, { extra: 2 }),
    missed = go(line('ground', 'ground', 'ground'), false),
    wrong = go({ ...did, exact: true }, false);
  assert.equal(free.how, 'none');
  assert(normal.pts > 2.5 * free.pts && late.pts < normal.pts && late.pts >= free.pts, 'called pays, extra bounces cost, and never less than not calling'); // prettier-ignore
  assert.equal(missed.pts, free.pts, 'a call that went wrong pays what the ball did anyway');
  assert.equal(wrong, null, 'not exactly: nothing');
  assert(base(100, did, phys.surf) <= 100 + PAY.look && risk(did, phys.surf) > 0);
}
console.log((ms / n).toFixed(2), 'ms for one repeat');
console.log('SCORE OK');
