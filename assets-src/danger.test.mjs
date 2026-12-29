// Does risk mean what we say it means? The chance that the ball is gone if you miss it, with a reason, and nothing where nothing can happen.
//   node assets-src/danger.test.mjs          or with names: node assets-src/danger.test.mjs orem,malibu
import assert from 'node:assert';
import { town } from './mapfile.mjs';
const { launch } = await import('../game/js/shots.js');
const { Danger, dangerOf, dangerWord, dangerStep, causeName } = await import('../game/js/danger.js');
const ball = { r: 0.033, e: 0.88, ex: 0.6 };
assert.equal(dangerOf(0), 0);
assert.equal(dangerOf(1), 10);
for (const [p, w] of [
  [0.03, 'Safe'],
  [0.1, 'A bit risky'],
  [0.25, 'Risky'],
  [0.5, 'Very risky'],
  [0.8, 'Risky business'],
])
  assert.equal(dangerWord(dangerOf(p)), w);
for (let p = 0; p < 1; p += 0.01) assert(dangerOf(p + 0.01) >= dangerOf(p), 'more lost balls, more risk');

/** the risk of throws in every direction from every spot of a town */
const only = process.argv[2],
  names = only ? only.split(',') : ['snowhouse', 'wedding', 'valparaiso', 'bangkok', 'perugia'];
let ms = 0,
  sims = 0;
for (const name of names) {
  const { phys, cf } = await town(name),
    words = {},
    why = {};
  let lost = 0,
    top = 0;
  for (const [x, z, f = 0] of [...cf.spots, ...(cf.posts || [])]) {
    const y = phys.ground(x, f + 1.5, z);
    globalThis.game = { me: { a: { pos: { x, y, z } } } };
    for (const v of [6, 14])
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4,
          t0 = performance.now(),
          b = launch({ x, y: y + 1.5, z }, [Math.sin(a) * 0.94, 0.34, Math.cos(a) * 0.94], v, ball, 0),
          D = new Danger(phys, cf, b),
          d = D.finish();
        // (the axolotl in Mexico City only bites when it feels like it)
        if (name !== 'mexico')
          assert.equal(new Danger(phys, cf, b).finish(), d, 'the same throw has the same risk twice');
        ms += (performance.now() - t0) / 2;
        sims += D.n;
        words[dangerWord(d)] = (words[dangerWord(d)] || 0) + 1;
        if (dangerStep(d)) {
          assert(D.cause && causeName(D.cause, cf, phys.surf), 'a risk without a reason');
          why[causeName(D.cause, cf, phys.surf)] = (why[causeName(D.cause, cf, phys.surf)] || 0) + 1;
        }
        lost += D.list.filter(Boolean).length / D.n;
        top = Math.max(top, d);
      }
  }
  console.log(name, words, why, 'most', top);
  const all = Object.values(words).reduce((a, b) => a + b);
  // the only thing in the snowy yard that keeps a ball
  if (name === 'snowhouse') assert(words.Safe > 0.95 * all && Object.keys(why).join() === 'the window well');
  if (name === 'wedding') assert(words.Safe > 0.7 * all, 'the garden is mostly safe');
  if (['valparaiso', 'bangkok', 'malibu'].includes(name))
    assert(top >= 5, `${name}: nowhere to dare something very risky`);
}
console.log((ms / sims).toFixed(2), 'ms for one imagined throw');

// The car sign on the throw's path: only for what really carries a ball off. In the garden nothing does, a bounce on the lawn least of all
{
  const { takes } = await import('../game/js/tires.js');
  const { cf } = await town('wedding'),
    flying = { x: 0, y: 1, z: 0, vx: 3, vy: 2, vz: 0 };
  for (const s of ['ground', 'road', 'car', 'boards', 'flowers']) {
    assert(!takes(cf, s, flying), `a bounce off ${s} in the garden loses nothing`);
    assert(!takes(cf, s, null), s);
  }
  const V = (await town('valparaiso')).cf;
  assert(takes(V, 'bus', null) && takes(V, 'road', null), 'the bus drives off, and tires crush');
}
