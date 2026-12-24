// Gutters and grates: flat ground, somewhere people get to, not under anybody's feet, and do they take what they should?
//   node assets-src/holes.test.mjs
import assert from 'node:assert';
import { town } from './mapfile.mjs';
const { HOLES, HOOK, holesOf, inside, swallowed, camber } = await import('../game/js/holes.js'),
  { Reach, seedsOf } = await import('../game/js/reach.js'),
  { DT } = await import('../game/js/physics.js');
let wrong = 0;
for (const name of Object.keys(HOLES)) {
  const { phys, cf } = await town(name),
    R = new Reach(phys, cf, seedsOf(cf)).finish(),
    H = holesOf(name, phys);
  for (const h of H) {
    const hs = [];
    for (const a of [-1, 0, 1])
      for (const b of [-1, 0, 1])
        hs.push(
          phys.ground(h.x + a * h.w * h.c + b * h.l * h.s, h.y + 0.5, h.z - a * h.w * h.s + b * h.l * h.c, 0, 'crew'),
        );
    const flat = Math.max(...hs) - Math.min(...hs),
      c = R.nearest(h),
      far = Math.hypot(c.x - h.x, c.z - h.z),
      stand = Math.min(
        ...[...cf.spots, ...cf.homes, ...cf.start].map(([x, z, f = 0]) =>
          Math.abs(f - h.y) < 2 ? Math.hypot(x - h.x, z - h.z) : 99,
        ),
      ),
      ok = flat < 0.03 && far < 0.8 && Math.abs(c.y - h.y) < 0.3 && stand > 1.2;
    if (!ok) wrong++;
    console.log(
      name.padEnd(10),
      h.id,
      h.kind.padEnd(6),
      `(${h.x}, ${h.y.toFixed(2)}, ${h.z})`,
      'uneven',
      flat.toFixed(3),
      '| from where people stand',
      stand.toFixed(1),
      'm',
      ok ? '' : '  <-- MOVE IT',
    );
    /* a slow ball rolling over it goes in, a fast one doesn't */
    const at = (v, vy = 0) => ({ x: h.x, y: h.y + 0.033, z: h.z, vx: v, vy, vz: 0, r: 0.033 });
    assert.equal(swallowed(H, at(1))?.id, h.id);
    assert(!swallowed(H, at(9)));
    assert.equal(!!swallowed(H, at(1, -5)), h.kind === 'gutter', 'only a gutter takes a ball that drops in');
    assert(inside(h, h.x + 2, h.z) < 0);
    /* one that lies next to it drifts in */
    const b = { ...at(0), x: h.x + (h.w + 0.3) * h.c, z: h.z - (h.w + 0.3) * h.s };
    for (let i = 0; i < 6 / DT && !swallowed(H, b); i++) camber(H, b, DT), (b.x += b.vx * DT), (b.z += b.vz * DT);
    assert(swallowed(H, b), h.id + ': the street should run towards it');
  }
  const c = R.nearest({ x: HOOK[name][0], y: HOOK[name][1], z: HOOK[name][2] });
  console.log(name.padEnd(10), 'hook near', c.x.toFixed(1), c.y.toFixed(1), c.z.toFixed(1));
  assert(
    Math.hypot(c.x - HOOK[name][0], c.z - HOOK[name][2]) < 1.5 && Math.abs(c.y - HOOK[name][1]) < 1.2,
    name + ': the hook must be somewhere you can get to',
  );
}
assert.equal(wrong, 0, 'some holes are in bad places');
console.log('HOLES OK');
