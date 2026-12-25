// Is a spot any good, before anybody makes it pretty? Tries every callable thing from every place to stand, with the game's own solver.
//   node assets-src/spotcheck.mjs <town> [x0,x1,z0,z1] [thing,thing]      the rectangle is where people stand; without it, the town's `play` area
// Prints: from how many places each thing can be hit and caught, how forgiving the best throw is from the middling place (0 to 100, with a hand that wobbles 6%), and where balls end up that nobody catches.
// Good: hit from a third of the places or more, and 30+ forgiving. Under 10% of places is a dead toy: move it. 10 to 20% lost feels risky, over 30% is a hole.
import { PLACES } from '../game/js/places.js';
import { town, stands } from './parts.mjs';
import { solve, sturdiness } from '../game/js/shots.js';
import { newBall, DT } from '../game/js/physics.js';
const { newCall } = await import('../game/js/loop.js'); /* after parts.mjs, which leaves the drawing out */
const [name, box, ids] = process.argv.slice(2),
  t = await town(name),
  cf = PLACES[name],
  r = box && box !== '-' ? box.split(',').map(Number) : cf.play,
  mid = [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2],
  S = stands({ phys: t.phys, cf: { play: r, spots: box && box !== '-' ? [mid] : cf.spots } }),
  ball = { r: 0.033, e: 0.88, ex: 0.6 },
  done = (g) => {
    let q;
    do q = g.next();
    while (!q.done);
    return q.value;
  };
const cups = new Set(t.place.col.filter((c) => c.t === 'cup').map((c) => c.s)),
  near = (s) => t.place.col.some((c) => c.s === s && c.c[0] > r[0] - 7 && c.c[0] < r[1] + 7 && c.c[2] > r[2] - 9 && c.c[2] < r[3] + 9),
  L = ids ? ids.split(',') : Object.keys(t.phys.surf).filter((s) => !s.includes('.') && t.phys.surf[s].call && t.phys.surf[s].risk && s !== 'road' && near(s));
console.log(`${name} ${r.join(',')}: ${S.length} places to stand`);
const rows = [];
for (const id of L)
  for (const into of cups.has(id) ? [0, 1] : [0]) {
    const call = into ? { ...newCall(), hits: [], into: id } : { ...newCall(), hits: [id] };
    let n = 0,
      best = -1,
      at = null;
    const all = [];
    for (const p of S) {
      const F = done(solve(t.phys, t.place, {}, p, { x: p.x, y: p.y + 1.55, z: p.z }, ball, { call, tries: into ? 700 : 450, enough: 4 }));
      if (!F.length) continue;
      n++;
      const k = into ? 0 : Math.max(...F.map((q) => sturdiness(t.phys, q, p, 8, 0.06)));
      all.push(k);
      if (k > best) [best, at] = [k, p];
    }
    rows.push([n / S.length, `  ${(into ? 'into ' : '') + id}`.padEnd(22) + `${n} of ${S.length}`.padStart(9) + (into ? '' : `  forgiving ${((all.sort((a, b) => a - b)[all.length >> 1] || 0) * 100) | 0}`.padEnd(16)) + (at ? `  best from ${at.x.toFixed(1)}, ${at.z.toFixed(1)}` : '')]);
  }
for (const [k, l] of rows.sort((a, b) => b[0] - a[0])) console.log(l + (k < 0.1 ? '   <-- dead toy' : ''));
/* throws nobody catches: where do they go? */
const end = {},
  N = 600;
for (let i = 0; i < N; i++) {
  const p = S[i % S.length],
    a = i * 2.39996,
    v = 5 + ((i * 7) % 9),
    up = -0.1 + ((i * 13) % 11) * 0.08,
    b = newBall({ x: p.x, y: p.y + 1.5, z: p.z, vx: Math.sin(a) * v * Math.cos(up), vy: v * Math.sin(up), vz: Math.cos(a) * v * Math.cos(up) });
  let last = null,
    out = 'stays in the street';
  for (let q = 0; q < 9; q += DT) {
    t.phys.step(b, DT, (e) => (last = e.s));
    if (b.wet || b.y < cf.seaY) {
      out = 'LOST in the water';
      break;
    }
    const R = cf.ride[last];
    if (R && Math.abs(b[R[2]]) > R[3] && (!R[4] || R[4](b))) {
      out = `LOST: ${R[0]}`;
      break;
    }
  }
  end[out] = (end[out] || 0) + 1;
}
console.log('  if nobody catches it: ' + Object.entries(end).map(([k, n]) => `${k} ${((n / N) * 100) | 0}%`).join(', '));
