import fs from 'node:fs'; import { Physics } from '../game/js/physics.js'; import { solve, sentence, sturdiness, riskWord, Judge, meet } from '../game/js/shots.js'; import assert from 'node:assert';
const place = JSON.parse(fs.readFileSync(new URL('../game/data/valparaiso.json', import.meta.url))); const p = new Physics(place); p.now = 0;
const run = (o, who = { x: 0, y: 0, z: -1 }) => { const g = solve(p, place, {}, who, { x: who.x + .2, y: 1.4, z: who.z }, { r: .033, e: .88, ex: .6 }, o); let r; do r = g.next(); while (!r.done); return r.value; };
let t = performance.now(); const F = run({ tries: 900 }); console.log('invented', F.length, 'in', (performance.now() - t).toFixed(0), 'ms'); const seen = new Set(); for (const f of F.sort((a, b) => b.r - a.r)) { const s = sentence(f.call, p.surf); if (seen.has(s)) continue; seen.add(s); if (seen.size < 12) console.log(' ', f.r, riskWord(f.r), '|', s, '| holds up', sturdiness(p, f, { x: 0, y: 0, z: -1 })); }
assert(F.length > 10);
for (const c of [{ hits: ['mural'] }, { hits: ['ledge', 'mural'] }, { hits: [], into: 'trash' }, { hits: ['mural'], into: 'trash' }, { hits: ['yellow', 'ground'] }]) { t = performance.now(); const r = run({ call: c, tries: 1500, enough: 6 }); console.log(sentence(c, p.surf), '->', r.length, 'ways,', (performance.now() - t).toFixed(0), 'ms'); }
// every dare on the list must still be possible. Bells, buses and boats are made while the game runs, so those are checked in the browser
{ const { PLACES } = await import('../game/js/places.js'); for (const [name, cf] of Object.entries(PLACES)) {
  if (!cf.dares.length) continue; const place = JSON.parse(fs.readFileSync(new URL(`../game/data/${name}.json`, import.meta.url))), p = new Physics(place, cf), out = []; p.now = 0;
  for (const [id, title, call] of cf.dares) { if (call.hits.some(h => !place.col.some(c => c.s === h))) { out.push(`${id} needs the game`); continue; } let n = 0, tries = 0; const spots = [...cf.spots, ...cf.homes];
    for (; tries < spots.length * 6 && !n; tries++) { const [x, z] = spots[tries % spots.length], y = p.ground(x, 1.5, z), g = solve(p, place, {}, { x, y, z }, { x: x + .2, y: y + 1.4, z }, { r: .033, e: .88, ex: .6 }, { call, tries: 1500, enough: 3 }); let r; do r = g.next(); while (!r.done); n = r.value.length; }
    out.push(`${id} ${n ? 'yes' : 'NO'} (${tries})`); if (!cf.wip) assert(n, `${name} dare ${id} (${title}) cannot be done`); }
  console.log(name, 'dares:', out.join(', ')); } }
