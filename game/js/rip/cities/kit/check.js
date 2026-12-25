// Walks through a city without a page. For tests/city-<id>.test.mjs, under 20 seconds:
//
//   const { bad, got, text } = check(CITY, { ways: { 'up the stairs': [[x, z, y], [[x, z, height of the feet there], ..]] } })
//   lines: ways that never stop, see line.js
//   assert.deepEqual(bad, [])     every complaint is a sentence      got: 'up' for each way that a person with the game's own movement manages
// Looks at: broken corners, surfaces without a name, people who stand in walls, ways that are not free, the room of the battle's camera, paths
// that hang together, and `wander` people who run and jump about for 12 seconds each and must neither fall, get stuck for good, nor get out.
import { make, placeOf } from '../../../map/core.js';
import { Physics } from '../../../physics.js';
import { dice } from '../../../map/shape.js';
import { TICK } from '../../../sim/sim.js';
import { pack, BTN } from '../../../sim/input.js';
import { simOf } from '../../roam/sim.js';
import { inside, before } from '../../roam/near.js';
import { docOf } from './doc.js';
import { runLine } from './line.js';
const { hypot, atan2, max, min, abs, floor, PI } = Math;
export function solid(C) {
  const doc = docOf(C),
    outs = doc.items.map(make),
    place = placeOf(doc, outs);
  place.holds = outs.flatMap((o) => o.holds || []);
  place.spawn = C.spawn;
  place.edge = C.edge;
  return { doc, outs, place, phys: new Physics(place, []) };
}
export function check(C, { ways = {}, lines = {}, wander = 10, who = 'p01', show = false } = {}) {
  const { doc, outs, place, phys } = solid(C),
    bad = [],
    f = (n) => n.toFixed(2);
  let tri = 0;
  for (const o of outs)
    for (const [k, g] of Object.entries(o.geo)) {
      if (!g.p.every(Number.isFinite) || !g.n.every(Number.isFinite)) bad.push(`${o.item.id} ${k} has a broken corner`);
      tri += g.i.length / 3;
    }
  for (const o of outs) for (const c of [...o.col, ...o.more]) if (!doc.surf[c.s]) bad.push(`${o.item.id}: the surface ${c.s} has no name`); // prettier-ignore
  for (const h of place.holds) if (h.length !== 9 || !h.every(Number.isFinite) || abs(hypot(h[6], h[7]) - 1) > 1e-6) bad.push('a broken edge to hold'); // prettier-ignore
  // ---- people have room
  const free = (x, z, y = 0) => min(...[0.5, 1.0, 1.6].map((h) => phys.near(x, y + h, z, 0, 'crew').d)),
    stand = (what, p, r) => {
      const y = p.y || 0,
        d = free(p.x, p.z, y),
        g = phys.ground(p.x, y + 1.2, p.z, 0, 'crew');
      if (!(d >= r)) bad.push(`${what}: ${f(d)} m of room, ${r} wanted`);
      if (abs(g - y) > 0.17) bad.push(`${what}: the ground is at ${f(g)}, not ${f(y)}`);
      if (C.edge && !inside(C.edge, { x: p.x, z: p.z })) bad.push(`${what}: is outside the edge`);
    };
  stand('spawn', C.spawn, 0.4);
  for (const [k, d] of Object.entries(C.doors)) stand('before the door ' + k, before(d), 0.3);
  for (const k of ['stand', 'heroAt']) if (C[k]) stand(k, C[k], 0.25);
  if (C.hide && !(free(C.hide.x, C.hide.z, (C.hide.y || 0.8) - 0.8) < 9)) bad.push('hide is nowhere');
  for (const s of C.stands || []) stand('stand ' + s.id, s, 0.18);
  const ids = [...(C.seats || []), ...(C.stands || [])].map((s) => s.id);
  for (const i of ids) if (ids.indexOf(i) !== ids.lastIndexOf(i)) bad.push('twice the same id: ' + i);
  const { points = [], links = [] } = C.paths || {};
  points.forEach(([x, y, z], i) => stand('path ' + i, { x, y, z }, 0.35));
  for (const [i, j] of links) {
    const a = points[i],
      b = points[j];
    let w = 9,
      at = 0;
    for (let t = 0; t <= 1; t += 0.05) {
      const d = free(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, a[1] + (b[1] - a[1]) * t);
      if (d < w) (w = d), (at = t);
    }
    if (w < 0.3) bad.push(`way ${i}-${j}: ${f(w)} m at ${f(at)}`);
  }
  const seen = new Set([0]);
  for (let k = 0; k < points.length; k++)
    for (const [i, j] of links) if (seen.has(i) || seen.has(j)) seen.add(i), seen.add(j);
  if (points.length && seen.size < points.length) bad.push('ways that lead nowhere: ' + points.map((_, i) => i).filter((i) => !seen.has(i))); // prettier-ignore
  // ---- the camera of a battle: nothing solid near the bowl but the bowl
  let hit = 0;
  const { min: lo, max: hi } = C.room;
  for (let x = lo[0] + 0.1; x < hi[0]; x += 0.5)
    for (let z = lo[2] + 0.1; z < hi[2]; z += 0.5)
      for (const y of [0.8, 1.6, 2.6, 3.6]) {
        const l = hypot(x - C.bowl.x, z - C.bowl.z);
        if (l > 2.7 || (l < 1.4 && y < 1)) continue;
        if (phys.near(x, (C.bowl.y || 0) + y, z, 0, 'view').d < 0.15) hit++, show && console.log('camera', x, y, z);
      }
  if (hit) bad.push(`the battle's camera: ${hit} places are in something`);
  // ---- ways that need climbing, or only a walk
  const got = {};
  for (const [k, [s, way]] of Object.entries(ways)) {
    const sim = simOf(place, phys, { person: who }),
      p = sim.players[0];
    Object.assign(p, { x: s[0], y: s[2] || 0, z: s[1], gy: s[2] || 0 });
    got[k] = 'up';
    for (const [i, [x, z, y = 0]] of way.entries()) {
      let t = 0,
        still = 0,
        o = [p.x, p.y, p.z];
      for (; t < 7; t += TICK) {
        const dx = x - p.x,
          dz = z - p.z,
          l = hypot(dx, dz);
        if (l < 0.35 && abs(p.y - y) < 0.45) break;
        still = hypot(p.x - o[0], p.y - o[1], p.z - o[2]) < 0.01 ? still + TICK : 0;
        o = [p.x, p.y, p.z];
        const jump = still > 0.12 && floor(t / 0.3) % 2 === 0;
        sim.step([pack({ b: jump ? BTN.JUMP : 0, mx: 0, mz: l > 0.8 ? 1 : max(0.35, l), yaw: atan2(dx, dz), pitch: 0 })]); // prettier-ignore
      }
      if (t >= 7) {
        got[k] = `stuck before ${i} (${x}, ${z}, ${y}) at ${f(p.x)}, ${f(p.z)}, ${f(p.y)}`;
        bad.push(k + ': ' + got[k]);
        break;
      }
    }
  }
  // ---- lines: ways that never stop (line.js). Two different people run each, one more turns the view by hand
  for (const [k, line] of Object.entries(lines))
    for (const w of ['p01', 'p09', 'p04']) {
      const r = runLine(simOf(place, phys, { person: w }), line, { hand: w === 'p04' ? 7 : 0 });
      got[k + ' · ' + w] = r.ok || `${r.t.toFixed(1)} s, ${r.moves.filter((m) => !/GROUND|AIR/.test(m)).join(' ').toLowerCase()}`; // prettier-ignore
      if (r.ok) bad.push(`${k} (${w}): ${r.ok}`);
    }
  // ---- somebody who runs about and jumps at everything
  let high = 0;
  const all = [C.spawn, ...(C.stands || [])];
  for (let n = 0; n < wander; n++) {
    const r = dice(n + 3),
      sim = simOf(place, phys, { person: 'p02' }),
      p = sim.players[0],
      s = all[(n * 5) % all.length];
    Object.assign(p, { x: s.x, y: s.y || 0, z: s.z });
    let yaw = r() * 6.3,
      mark = [p.x, p.z],
      far = 0,
      t0 = 0,
      out = 0; // tries to get out of a corner: once round in eight steps. Whoever is still there then, is caught
    for (let t = 0; t < 12; t += TICK) {
      if (out) yaw = (floor((t - t0) / 0.6) * PI * 3) / 4;
      else if (r() < 0.012) yaw = r() * 6.3;
      sim.step([pack({ b: (r() < 0.3 ? BTN.JUMP : 0) | BTN.SPRINT, mx: 0, mz: 1, yaw, pitch: 0 })]);
      high = max(high, p.y);
      far = max(far, hypot(p.x - mark[0], p.z - mark[1]));
      if (far > 0.9 || t - t0 > (out ? 4.8 : 2)) {
        if (far <= 0.9 && out) bad.push(`caught at ${f(p.x)}, ${f(p.z)}, ${f(p.y)}`);
        out = far <= 0.9 && !out ? 1 : 0;
        (t0 = t), (far = 0), (mark = [p.x, p.z]);
      }
      if (!(p.y > (C.low || 0) - 0.4)) {
        bad.push(`fell at ${f(p.x)}, ${f(p.z)}, ${f(p.y)}`);
        break;
      }
      const q = { x: p.x, z: p.z };
      if (C.edge && !inside(C.edge, q) && hypot(q.x - p.x, q.z - p.z) > 0.1) {
        bad.push(`got out at ${f(p.x)}, ${f(p.z)}`);
        break;
      }
    }
  }
  const text = `${Math.round(tri)} triangles, ${place.col.length + place.more.length} solid things, ${place.holds.length} edges to hold, highest ${high.toFixed(1)} m`; // prettier-ignore
  return { bad, got, text, outs, place, phys, high, free, PI };
}
