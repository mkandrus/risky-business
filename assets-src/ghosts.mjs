// How often does a ball bounce off nothing you can see? Real throws from the standing places, and at each bounce the way to the nearest thing drawn.
//   node assets-src/ghosts.mjs <town> [throws from each place, 150]      for places built by code. solid.test.mjs measures walls, this one bounces
import { PLACES } from '../game/js/places.js';
import { Physics, newBall, DT } from '../game/js/physics.js';
import { readPlace } from './mapfile.mjs';
/** drawn by a life.js or a shader, which need a page: nothing to compare with */
const ELSEWHERE = { bowl: 1, bigtop: 1, valley: 1, ...(process.argv[2] === 'malibu' ? { ground: 1, sand: 1 } : {}) };
const [id = 'orem', N = 150] = process.argv.slice(2),
  cf = PLACES[id],
  place = await readPlace(id),
  phys = new Physics(place, cf),
  v = [],
  ix = [];
for (const m of Object.values(place.mesh))
  for (const t of m.tri) for (const q of t) ix.push(v.length / 3), v.push(...q);
const drawn = new Physics({ surf: {}, col: [{ t: 'mesh', s: 'seen', v, i: ix, c: [0, 0, 0], h: [90, 40, 90] }] });
let seed = 1,
  all = 0;
const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  gaps = [0, 0, 0, 0],
  bad = {};
for (const [x, z] of cf.spots)
  for (let n = 0; n < N; n++) {
    const a = r() * 6.2832,
      u = 4 + r() * 8,
      b = newBall({ x, y: phys.ground(x, 1.5, z) + 1.6, z, vx: Math.cos(a) * u, vz: Math.sin(a) * u, vy: 1 + r() * 8 });
    for (let t = 0; t < 3; t += DT)
      phys.step(b, DT, (e) => {
        if (ELSEWHERE[e.s] || !(e.v > 0.8)) return;
        const d = drawn.near(e.x, e.y, e.z).d;
        all++;
        gaps[d < 0.12 ? 0 : d < 0.2 ? 1 : d < 0.35 ? 2 : 3]++;
        if (d < 0.2) return;
        const k = `${e.s} near ${[e.x, e.y, e.z].map((q) => Math.round(q / 2) * 2).join(' ')}`;
        (bad[k] ||= [0, 0])[0]++;
        bad[k][1] = Math.max(bad[k][1], Math.min(d, 9));
      });
  }
const p = (k) => ((k / all) * 100).toFixed(1) + '%';
console.log(
  `${id}: ${all} bounces. More than 20 cm from anything drawn: ${p(gaps[2] + gaps[3])}, more than 35 cm: ${p(gaps[3])}`,
);
for (const [k, [n, d]] of Object.entries(bad).sort((a, b) => b[1][0] - a[1][0]).slice(0, 7)) console.log(`  ${String(n).padStart(4)}x ${k}, up to ${(d * 100).toFixed(0)} cm`); // prettier-ignore
