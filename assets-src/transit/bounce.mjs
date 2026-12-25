// Can you play in there? The game's own physics and shot finder in a grey vehicle with its furniture and people. node bounce.mjs
// Throws in random directions from three places in the aisle: how many come back to the hand. Longer cars are tried too, all by the same rule.
import { Physics } from '../../game/js/physics.js';
import { solve } from '../../game/js/shots.js';
import { CITIES } from '../../game/js/transit/cities.js';
import { makeRide } from '../../game/js/transit/ride.js';
import { scale, furniture } from '../../game/js/transit/plan.js';
const N = 500, wall = (s, c, h) => ({ t: 'box', s, c, h, r: [0, 0, 0] });
function place(C, furnished, people) {
  const [W, L, H] = C.real.map((v, i) => v * scale[i]), kind = (label, mat, call = true) => ({ label, mat, call, risk: 1 });
  const col = [wall('ground', [0, -1, 0], [W, 1, L]), wall('roof', [0, H + 0.5, 0], [W, 0.5, L]), wall('left', [-W / 2 - 0.5, H / 2, 0], [0.5, H, L]), wall('right', [W / 2 + 0.5, H / 2, 0], [0.5, H, L]), wall('front', [0, H / 2, -L / 2 - 0.5], [W, H, 0.5]), wall('rear', [0, H / 2, L / 2 + 0.5], [W, H, 0.5])];
  if (furnished) col.push(...furniture(C).map((b) => wall(b.s, b.c, b.h)));
  for (const p of people) col.push({ t: 'cyl', s: 'person', c: [p.at[0], 0.65, p.at[1]], r: 0.24, h: 0.65 });
  const surf = { ground: kind('floor', 'plastic'), roof: kind('ceiling', 'metal') };
  for (const s of ['left', 'right', 'front', 'rear', 'pole']) surf[s] = kind(s, 'metal');
  for (const s of ['seat', 'back', 'glass', 'bicycle']) surf[s] = kind(s, 'plastic');
  surf.person = kind('somebody', 'body', false);
  return { name: 'x', seaY: -50, dyn: [], surf, col };
}
function rate(C, L, furnished, people) {
  const pl = place(C, furnished, people), ph = new Physics(pl), hit = {};
  let n = 0;
  ph.now = 0;
  for (const z of [-0.25, 0.08, 0.3]) {
    const it = solve(ph, pl, {}, { x: 0.15, y: 0, z: z * L }, { x: 0.3, y: 1.6, z: z * L }, { r: 0.033, e: 0.88, ex: 0.6, lop: 0, curve: 1 }, { tries: N, enough: 1e9 });
    let q = it.next();
    while (!q.done) q = it.next();
    n += q.value.length;
    for (const s of q.value) for (const h of new Set(s.call.hits)) hit[h] = (hit[h] || 0) + 1;
  }
  return { back: (100 * n) / (3 * N), hit: Object.entries(hit).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${Math.round((100 * v) / n)}%`).join(', ') };
}
const was = scale[1];
for (const [id, C] of Object.entries(CITIES)) {
  console.log(`${C.title}, ${C.vehicle}`);
  for (const k of [1, 1.25, 1.5]) {
    scale[1] = k;
    const L = C.real[1] * k, crowd = makeRide(id, 3).people.filter((p) => p.on === 0), show = (r) => r.back.toFixed(0) + '%';
    const full = rate(C, L, true, crowd);
    console.log(`  ${(C.real[0] * scale[0]).toFixed(1)} x ${L.toFixed(1)} m (length x${k}): empty ${show(rate(C, L, false, []))}, furniture ${show(rate(C, L, true, []))}, furniture and ${crowd.length} people ${show(full)}. Off: ${full.hit}`);
  }
  scale[1] = was;
}
