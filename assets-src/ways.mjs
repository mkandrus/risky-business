// Where do computer players get stuck on foot? In a match they then turn up near the spot where nobody sees it (lending.js, appear), so this breaks
// nothing, but fewer is nicer. High balconies cannot be walked to at all. From every place where people stand to every
// other one, by path() in places.js, as fast as they go in a match:  node assets-src/ways.mjs [town]
import { load } from './players.test.mjs';
import { TOWNS } from '../game/js/places.js';
import { Sim } from '../game/js/sim/sim.js';
import { pack } from '../game/js/sim/input.js';
import { T } from '../game/js/tuning.js';
const LATE = 25, // seconds. After that they throw from wherever they are (match.js)
  PACE = 5; // metres a second
for (const name of process.argv[2] ? [process.argv[2]] : TOWNS) {
  const town = await load(name),
    { cf, ph } = town;
  if (!cf.path) continue;
  const L = town.spots.map(([x, z, f = 0]) => ({ x, y: ph.ground(x, f + 1.5, z), z })),
    lost = new Map();
  let slow = 0,
    n = 0;
  for (const a of L)
    for (const b of L) {
      if (a === b || Math.hypot(a.x - b.x, a.z - b.z, (a.y - b.y) * 3) < 6) continue;
      ph.movers.length = 0;
      const s = new Sim(ph, { t0: 5, clamp: cf.walk, respawn: cf.respawn, floorY: -14 }),
        p = s.join(0, a.x, a.y, a.z, 0);
      let t = 0;
      for (; t < LATE * 60 && Math.hypot(b.x - p.x, b.z - p.z) > 0.75; t++) {
        const to = cf.path({ x: p.x, y: p.y, z: p.z }, b);
        s.step([pack({ yaw: Math.atan2(to.x - p.x, to.z - p.z), mz: PACE / T.move.run })]);
      }
      n++;
      slow = Math.max(slow, t / 60);
      if (t < LATE * 60) continue;
      const at = `${p.x.toFixed(0)}, ${p.y.toFixed(0)}, ${p.z.toFixed(0)}`;
      lost.set(at, [...(lost.get(at) || []), `${a.x},${a.z} -> ${b.x},${b.z}`]);
    }
  const k = [...lost.values()].reduce((q, l) => q + l.length, 0);
  console.log(`${name}: ${n - k} of ${n} ways, the longest ${slow.toFixed(0)} s`);
  for (const [at, l] of lost) console.log(`     stuck at ${at}: ${l.length} ways, like ${l[0]}`);
}
