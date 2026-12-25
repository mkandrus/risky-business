// Grey-box check for a new spot: stand all over a rectangle, and see what can be hit and caught from there. Run it before dressing anything.
//   node assets-src/toys.mjs <town> <x0,z0,x1,z1[,y]> [surface or part ...]        TOWN_FILE=/path/town.json reads another file than game/data/<town>.json
// from:   how many of the standing places have a throw that works      sturdy: how often the best throw still works with a shaky hand (above 40% feels fair)
// green:  widest green on the meter, over the places where there is one            Dead toy = found from under a quarter of the places. Move it, or turn it
import fs from 'node:fs';
import { town, measure } from './parts.mjs';
const { solve, sturdiness } = await import('../game/js/shots.js');
const { newCall } = await import('../game/js/loop.js');
const { Physics } = await import('../game/js/physics.js');
const [name, rect, ...ids] = process.argv.slice(2),
  [x0, z0, x1, z1, y = 0] = rect.split(',').map(Number),
  t = await town(name);
if (process.env.TOWN_FILE) {
  t.place = JSON.parse(fs.readFileSync(process.env.TOWN_FILE));
  t.phys = new Physics(t.place, t.cf);
  t.phys.now = 0;
}
const S = [],
  gap = +process.env.GAP || 1.2;
for (let x = x0 + 0.4; x <= x1 - 0.3; x += gap)
  for (let z = z0 + 0.4; z <= z1 - 0.3; z += gap) {
    const g = t.phys.ground(x, y + 0.75, z);
    if (Math.abs(g - y) < 0.2 && [0.6, 1.2, 1.7].every((h) => t.phys.near(x, g + h, z).d > 0.3)) S.push({ x, y: g, z });
  }
const list = ids.length ? ids : Object.keys(t.phys.surf).filter((s) => !s.includes('.') && t.phys.surf[s].call),
  ball = { r: 0.033, e: 0.88, ex: 0.6 };
console.log(`${name}: ${S.length} places to stand in x ${x0}..${x1} z ${z0}..${z1}`);
for (const id of list) {
  const into = t.place.col.some((c) => c.t === 'cup' && c.s === id),
    call = { ...newCall(), hits: into ? [] : [id], into: into ? id : null };
  let n = 0;
  const st = [];
  for (const p of S) {
    const g = solve(t.phys, t.place, {}, p, { x: p.x, y: p.y + 1.6, z: p.z }, ball, { call, tries: 500, enough: 8 });
    let r;
    do r = g.next();
    while (!r.done);
    if (!r.value.length) continue;
    n++;
    st.push(into ? 1 : Math.max(...r.value.slice(0, 5).map((q) => sturdiness(t.phys, q, p, 8, 0.03))));
  }
  st.sort((a, b) => a - b);
  const m = into ? null : measure(t, id, S.slice(0, 12), 300);
  console.log(`  ${id.padEnd(18)} from ${String(Math.round((n / S.length) * 100)).padStart(3)}%   sturdy ${((st[st.length >> 1] || 0) * 100).toFixed(0).padStart(3)}%   ${m ? `green ${(m.mid * 100).toFixed(0)}%, best ${(m.best * 100).toFixed(0)}%` : 'into it'}   risk ${t.phys.surf[id]?.risk}${n / S.length < 0.25 ? '   <-- DEAD' : ''}`);
}
