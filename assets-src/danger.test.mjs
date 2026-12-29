// Does risk mean what we say it means? Harder throws, height, slopes and water must all score higher than a soft toss at a quiet wall.
//   node assets-src/danger.test.mjs          add `spots` to see every standing place in every town
import assert from 'node:assert';
import { town } from './mapfile.mjs';
const { launch } = await import('../game/js/shots.js');
const { Danger, Spot, dangerOf, dangerWord, imagine } = await import('../game/js/danger.js');
const ball = { r: 0.033, e: 0.88, ex: 0.6 };
const quiet = { lost: false, drop: 0, away: 3 },
  n = (o, k = 10) => Array.from({ length: k }, () => ({ ...quiet, ...o }));
assert(dangerOf(n({}), 5) < 1.5);
assert(dangerOf(n({}), 15) > dangerOf(n({}), 5), 'a harder throw is riskier');
assert(dangerOf(n({ drop: 6 }), 8) > dangerOf(n({}), 8), 'height is riskier');
assert(dangerOf(n({}), 8, 0, 0.5) > dangerOf(n({}), 8) + 1, 'an aim that goes wrong at half the strengths is riskier');
assert(dangerOf(n({ away: 25 }), 8) > dangerOf(n({}), 8), 'a long roll is riskier');
assert(
  dangerOf([...n({ lost: true }, 2), ...n({}, 8)], 8) > dangerOf(n({}), 8) + 2,
  'two in ten into the water matters most',
);
assert(dangerOf(n({ lost: true, drop: 20, away: 40 }), 17) <= 10);
assert(dangerOf(n({}), 5, 0.4) > dangerOf(n({}), 5) + 1, 'the same throw is riskier from beside the water');
let ms = 0,
  sims = 0;
for (const name of ['valparaiso', 'bangkok', 'perugia']) {
  const { phys, cf } = await town(name),
    all = [];
  for (const [x, z, f = 0] of [...cf.spots, ...(cf.posts || [])]) {
    const y = phys.ground(x, f + 1.5, z);
    globalThis.game = { me: { a: { pos: { x, y, z } } } };
    const row = [],
      here = new Spot(phys, cf).finish({ x, y, z }, ball);
    for (const v of [6, 14])
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4,
          t0 = performance.now(),
          D = new Danger(
            phys,
            cf,
            launch({ x, y: y + 1.6, z }, [Math.sin(a) * 0.94, 0.34, Math.cos(a) * 0.94], v, ball, 0),
            here,
          );
        const d = D.finish();
        ms += performance.now() - t0;
        sims += D.n;
        assert(d >= 0 && d <= 10);
        row.push(d);
        all.push({ d, v, lost: D.list.filter((q) => q.lost).length / D.n });
      }
    if (process.argv.includes('spots'))
      console.log(
        name,
        x,
        y.toFixed(1),
        z,
        `| spot ${here.toFixed(2)} | soft`,
        row.slice(0, 8).join(' '),
        '| hard',
        row.slice(8).join(' '),
      );
  }
  const words = {},
    mean = (l) => l.reduce((a, q) => a + q.d, 0) / l.length;
  for (const q of all) words[dangerWord(q.d)] = (words[dangerWord(q.d)] || 0) + 1;
  const soft = mean(all.filter((q) => q.v === 6)),
    hard = mean(all.filter((q) => q.v === 14));
  console.log(
    name,
    'soft',
    soft.toFixed(1),
    'hard',
    hard.toFixed(1),
    'lost',
    ((all.reduce((a, q) => a + q.lost, 0) / all.length) * 100).toFixed(0) + '%',
    words,
  );
  assert(hard > soft + 0.5, name + ': throwing harder must be riskier');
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
