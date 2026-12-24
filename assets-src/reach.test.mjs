// Can every lost ball be got back? Throws loose balls from everywhere people stand and lets them roll, with the game's own rules for
// keeping them in town, and asks where each one ends: in reach of a hand, of the net, or lost the honest way (water, a bus, a chimney).
//   node assets-src/reach.test.mjs [town ...] [balls per place, 10]
import assert from 'node:assert';
import { town } from './mapfile.mjs';
const { Reach, seedsOf } = await import('../game/js/reach.js'),
  { keepIn } = await import('../game/js/reach.js'),
  { DT } = await import('../game/js/physics.js'),
  { holesOf, swallowed, camber } = await import('../game/js/holes.js'),
  arg = process.argv.slice(2),
  many = +arg.find((a) => +a) || 10,
  towns = arg.filter((a) => !+a);
let nets = 0;
for (const name of towns.length ? towns : ['valparaiso', 'bangkok', 'perugia', 'snowhouse']) {
  const { phys, cf } = await town(name),
    t0 = performance.now(),
    R = new Reach(phys, cf, seedsOf(cf)).finish(),
    ms = performance.now() - t0,
    H = holesOf(name, phys),
    end = { hand: 0, net: 0, lost: 0, gutter: 0, grate: 0, nobody: 0 },
    bad = [];
  let turned = 0,
    n = 0,
    howMs = 0;
  for (const [x, z, f = 0] of [...cf.spots, ...(cf.posts || [])]) {
    const y = phys.ground(x, f + 1.5, z);
    globalThis.game = { me: { a: { pos: { x, y, z } } } };
    for (let i = 0; i < many; i++) {
      const a = Math.random() * 6.283,
        v = 6 + Math.random() * 9,
        b = {
          x,
          y: y + 1.6,
          z,
          vx: Math.sin(a) * v,
          vy: 1 + Math.random() * 5,
          vz: Math.cos(a) * v,
          wx: 0,
          wy: 0,
          wz: 0,
          r: 0.033,
          e: 0.88,
          ex: 0.6,
          lop: 0,
          curve: 1,
          t: 0,
        },
        k = {};
      let last = null,
        still = 0,
        hit = false,
        out = null;
      for (let q = 0; q < 50 / DT && !out; q++) {
        phys.step(b, DT, (e) => {
          last = e.s;
          hit = !e.m;
          if (hit && !out) out = swallowed(H, { ...b, vy: -e.v })?.kind || null;
        });
        if (out) break;
        if (q % 4 === 0) {
          camber(H, b, DT * 4);
          if ((out = swallowed(H, b)?.kind || null)) break;
        }
        if (b.wet) out = 'lost';
        const r = cf.ride?.[last];
        if (r && Math.abs(b[r[2]]) > r[3] && (!r[4] || r[4](b))) out = 'lost';
        if (hit && !r && keepIn(R, b, k)) turned++;
        hit = false;
        const sp = Math.hypot(b.vx, b.vy, b.vz);
        still = sp < 0.3 ? still + DT : 0;
        const over = q * DT > 45 && sp >= 0.3;
        if (over) k.hops = 9;
        if (over || still > 0.7 || (q * DT > 30 && sp < 1.2)) {
          const h0 = performance.now(),
            h = over ? null : R.how(b);
          howMs = Math.max(howMs, performance.now() - h0);
          if (h || keepIn(R, b, k, true) === 'stay') out = h || R.how(b) || 'nobody';
          still = 0;
        }
      }
      n++;
      end[out || 'nobody']++;
      if (!out || out === 'nobody') bad.push(`${last} (${b.x.toFixed(1)}, ${b.y.toFixed(1)}, ${b.z.toFixed(1)})`);
    }
  }
  console.log(
    name.padEnd(11),
    R.cells.length,
    'places to stand,',
    ms.toFixed(0),
    'ms |',
    Object.entries(end)
      .map(([k, v]) => `${k} ${((v / n) * 100).toFixed(1)}%`)
      .join(', '),
    '| turned back',
    (turned / n).toFixed(2),
    'a ball | looking up',
    howMs.toFixed(0),
    'ms',
    bad.slice(0, 6).join(' '),
  );
  assert(end.nobody / n < 0.01, name + ': balls end where nobody can get them');
  nets += end.net;
}
assert(nets > 0 || towns.length, 'the net should have something to do');
console.log('REACH OK');
