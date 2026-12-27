// Where do balls end up? Throws hundreds of them from every place in `spots` and `posts` (places.js) and follows each with the game's own rules
// for losing one (`ride`) and for handing one back.
//   node assets-src/losses.mjs <town> [throws per place, 120]
// caught: the player catches what they can reach, 85% of the time. nobody: nobody tries. Per cent of throws.
// A room feels risky, not cruel, at about 5 to 20% lost when nobody catches. 0% means the room has no working way to lose a ball.
// "never" lists where balls neither stop, come back nor get lost: usually a gap in the town.
import { town } from './parts.mjs';
const { launch, aimAt, meet } = await import('../game/js/shots.js');
const { DT } = await import('../game/js/physics.js');
const [name = 'perugia', many = 120] = process.argv.slice(2),
  t = await town(name),
  { phys, cf, place } = t,
  R = Math.random,
  ball = { r: 0.033, e: 0.88, ex: 0.6 },
  spots = [...cf.spots, ...(cf.posts || [])].map(([x, z, f = 0]) => ({ x, y: phys.ground(x, f + 1.5, z), z })),
  toys = place.col.filter((c) => phys.surf[c.s]?.call && phys.surf[c.s].risk);
function follow(who, catches) {
  const h = { x: who.x, y: who.y + 1.6, z: who.z };
  let d;
  const v = 4 + R() * 9,
    near = toys.filter((c) => Math.hypot(c.c[0] - h.x, c.c[2] - h.z) < 9 && Math.abs(c.c[1] - h.y) < 5);
  if (R() < 0.7 && near.length) {
    const c = near[Math.floor(R() * near.length)],
      e = Array.isArray(c.h) ? c.h : [c.r, c.h ?? c.r, c.r];
    d = aimAt(h, { x: c.c[0] + (R() * 2 - 1) * Math.min(e[0], 1.5), y: c.c[1] + (R() * 2 - 1) * Math.min(e[1], 1.5), z: c.c[2] + (R() * 2 - 1) * Math.min(e[2], 1.5) }, v, R() < 0.25);
  } else {
    const a = R() * 6.283,
      e = -0.4 + R() * 1.3;
    d = [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
  }
  const b = launch(h, d, v, ball, 0, 0);
  if (catches && R() < 0.85 && meet(phys, b, who, { T: 3.3, speed: 5.4, react: 0.35, ok: (q) => q.t > 0.5 })) return 'caught';
  let last = null,
    still = 0;
  for (let i = 0; i < 30 / DT; i++) {
    phys.step(b, DT, (e) => (last = e.s));
    if (b.wet) return 'LOST sea';
    const r = cf.ride[last],
      at = r && b['xyz'['xyz'.indexOf(r[2])]];
    if (r && Math.abs(at) > r[3] && (!r[4] || r[4](b))) return 'LOST ' + last;
    if (Math.abs(b.x) > cf.bounds[0] || Math.abs(b.z) > cf.bounds[1] || b.y < -30) return cf.over ? 'LOST over' : 'handed back: flew out of town';
    still = Math.hypot(b.vx, b.vy, b.vz) < 0.7 ? still + DT : 0;
    if (still > 1.2 && cf.over) {
      // lying where nobody can walk: isOver in game.js
      const q = { x: b.x, y: b.y, z: b.z };
      cf.walk?.(q);
      if (Math.hypot(q.x - b.x, q.z - b.z) > 1) return 'LOST over';
    }
    if (still > 1.5) return b.y > who.y + 2 ? 'handed back: high up' : b.y < who.y - 1 ? 'lies on a lower level' : b.y > who.y + 0.8 ? 'lies on something' : 'lies on the floor';
  }
  return `never (${b.x.toFixed(0)}, ${b.y.toFixed(0)}, ${b.z.toFixed(0)})`;
}
for (const s of spots) {
  globalThis.game = { me: { a: { pos: s } } }; // some towns ask which room the player is in
  const line = [];
  for (const c of [true, false]) {
    const m = {};
    for (let i = 0; i < +many; i++) {
      const w = follow(s, c);
      m[w] = (m[w] || 0) + 1;
    }
    const pc = (n) => Math.round((n / many) * 100) + '%',
      lost = Object.entries(m).filter(([k]) => k.startsWith('LOST')),
      sum = lost.reduce((a, [, n]) => a + n, 0);
    if (c) line.push(`caught ${pc(m.caught || 0)} lost ${pc(sum)}`);
    else line.push(`nobody: lost ${pc(sum)}  ` + Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${pc(n)}`).join(', '));
  }
  console.log(`${s.x.toFixed(1).padStart(6)},${s.y.toFixed(1).padStart(5)},${s.z.toFixed(1).padStart(6)}  ${line.join('  |  ')}`);
}
