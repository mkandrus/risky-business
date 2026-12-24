import { filesOf } from '../game/js/local.js';
import fs from 'node:fs'; import { Physics } from '../game/js/physics.js'; import { solve, sentence, sturdiness, riskWord, Judge, meet } from '../game/js/shots.js'; import assert from 'node:assert';
const place = JSON.parse(fs.readFileSync(new URL('../game/data/valparaiso.json', import.meta.url))); const p = new Physics(place); p.now = 0;
const run = (o, who = { x: 0, y: 0, z: -1 }) => { const g = solve(p, place, {}, who, { x: who.x + .2, y: 1.4, z: who.z }, { r: .033, e: .88, ex: .6 }, o); let r; do r = g.next(); while (!r.done); return r.value; };
let t = performance.now(); const F = run({ tries: 900 }); console.log('invented', F.length, 'in', (performance.now() - t).toFixed(0), 'ms'); const seen = new Set(); for (const f of F.sort((a, b) => b.r - a.r)) { const s = sentence(f.call, p.surf); if (seen.has(s)) continue; seen.add(s); if (seen.size < 12) console.log(' ', f.r, riskWord(f.r), '|', s, '| holds up', sturdiness(p, f, { x: 0, y: 0, z: -1 })); }
assert(F.length > 10);
for (const c of [{ hits: ['mural'] }, { hits: ['ledge', 'mural'] }, { hits: [], into: 'trash' }, { hits: ['mural'], into: 'trash' }, { hits: ['yellow', 'ground'] }]) { t = performance.now(); const r = run({ call: c, tries: 1500, enough: 6 }); console.log(sentence(c, p.surf), '->', r.length, 'ways,', (performance.now() - t).toFixed(0), 'ms'); }
// every dare on the list must still be possible. Bells, buses and boats are made while the game runs, so those are checked in the browser
{ const { PLACES } = await import('../game/js/places.js'); for (const [name, cf] of Object.entries(PLACES)) {
  if (!cf.dares.length) continue; const place = JSON.parse(fs.readFileSync(new URL(`../game/${filesOf(name)}${name}.json`, import.meta.url))), p = new Physics(place, cf), out = []; p.now = 0;
  for (const [id, title, call] of cf.dares) { if (call.hits.some(h => !p.surf[h]) || !(call.hits.length || call.into)) { out.push(`${id} needs the game`); continue; } let n = 0, tries = 0; const spots = [...cf.spots, ...cf.homes, ...(cf.posts || [])];
    for (; tries < spots.length * 6 && !n; tries++) { const [x, z, f = 0] = spots[tries % spots.length], y = p.ground(x, f + 1.5, z), g = solve(p, place, {}, { x, y, z }, { x: x + .2, y: y + 1.4, z }, { r: .033, e: .88, ex: .6 }, { call, tries: 1500, enough: 3 }); let r; do r = g.next(); while (!r.done); n = r.value.length; }
    out.push(`${id} ${n ? 'yes' : 'NO'} (${tries})`); if (!cf.wip) assert(n, `${name} dare ${id} (${title}) cannot be done`); }
  console.log(name, 'dares:', out.join(', ')); } }

// ---- exact parts: 'mural.eye' is the eye painted on 'mural' (game/js/parts.js) ----
{ const { counts, covers, chain, missBy, nearMiss, partAt, spots, LINE } = await import('../game/js/parts.js'), { newBall, DT } = await import('../game/js/physics.js'), { risk, same } = await import('../game/js/shots.js'), { has } = await import('../game/js/lines.js');
  const hit = (s, part = null, t = 0) => ({ s, p: part, v: 5, t, x: 0, y: 2, z: -6.98 }), J = (...hits) => new Judge({ hits });
  /* the parent is satisfied by a part of it, never the other way round */
  let j = J('mural'); assert.equal(j.feed(hit('mural', 'mural.eye.pupil')), 'hit'); assert(j.ready);
  j = J('mural.eye'); assert.equal(j.feed(hit('mural')), 'near'); assert(!j.ready && j.nears.length === 1); assert.equal(j.feed(hit('mural', 'mural.cheek', 1)), 'near'); assert.equal(j.feed(hit('mural', 'mural.eye.pupil', 2)), 'hit'); assert(j.ready);
  j = J('mural.eye'); assert.equal(j.feed(hit('blue', 'blue.sill')), 'extra');
  /* touching the wall and then its sill in the same moment counts, but one touch never counts twice */
  j = J('blue.sill'); j.feed(hit('blue', null, 0)); assert.equal(j.feed(hit('blue', 'blue.sill', .02)), 'hit');
  j = J('mural', 'mural'); j.feed(hit('mural', null, 0)); j.feed(hit('mural', 'mural.eye', .02)); assert.equal(j.i, 1);
  j = J('mural.eye', 'mural.eye'); j.feed(hit('mural', 'mural.eye', 0)); j.feed(hit('mural', 'mural.eye', .02)); assert.equal(j.i, 1);
  assert(covers('lamp', 'lamp.bulb') && !covers('lamp.bulb', 'lamp') && !covers('lamp', 'lamppost.bulb') && !counts('bench', { s: 'mural', p: null })); assert.deepEqual(chain('mural.eye.pupil'), ['mural.eye.pupil', 'mural.eye', 'mural']);
  /* throw a real ball at the wall just inside and just outside the painted eye */
  const eye = spots(p, place, 'mural.eye').sort((a, b) => a.c[0] - b.c[0])[0], throwAt = (x, y) => { const b = newBall({ x, y, z: -6.6, vz: -9 }), h = []; while (!h.length) p.step(b, DT, e => h.push(e)); return h[0]; }, edge = eye.c[0] - eye.h[0];
  const inside = throwAt(edge - LINE + .012, eye.c[1]), out = throwAt(edge - LINE - .012, eye.c[1]); console.log('eye', (eye.h[0] * 200).toFixed(0), 'x', (eye.h[1] * 200).toFixed(0), 'cm; on the line:', inside.p, '| just past it:', out.p);
  assert(inside.s === 'mural' && covers('mural.eye', inside.p)); assert(out.s === 'mural' && !covers('mural.eye', out.p)); assert(covers('mural.eye.pupil', throwAt(eye.c[0] + .09, eye.c[1] + .06).p));
  const far = missBy(p, place, 'mural.eye', out); assert(far > .03 && far < .06, 'miss is measured from the paint: ' + far); const said = nearMiss(p, place, 'mural.eye', out); console.log(said); assert(/^The cheek\. You called the cat's eye\. \d+ cm off$/.test(said));
  assert.equal(partAt(p, 'yellow', null, eye.c[0], eye.c[1], eye.c[2]), null, 'the eye is only on the mural');
  /* shapes: a real ball on the sill and on the glass */
  let b = newBall({ x: 7.5, y: 1.3, z: -6.92 }), h = []; while (!h.length) p.step(b, DT, e => h.push(e)); assert.equal(h[0].p, 'blue.sill'); b = newBall({ x: 7.3, y: 1.5, z: -6.6, vz: -9 }); h = []; while (!h.length) p.step(b, DT, e => h.push(e)); assert.equal(h[0].p, 'blue.window'); assert.equal(h[0].tone, 'glass');
  /* words and pay */
  const c = { hits: ['mural.eye', 'blue.sill'] }; assert.equal(sentence(c, p.surf), "off the cat's eye, off a window sill on the blue house, and catch it"); const R = (...hits) => risk({ hits }, p.surf); console.log('risk: mural', R('mural'), 'eye', R('mural.eye'), 'pupil', R('mural.eye.pupil'), 'nose', R('mural.nose'), 'lamp', R('lamp'), 'bulb', R('lamp.bulb'), 'window', R('blue.window'), 'sill', R('blue.sill'));
  assert(R('mural') < R('mural.eye') && R('mural.eye') < R('mural.eye.pupil') && R('lamp') < R('lamp.bulb') && R('blue') < R('blue.window') && R('blue.window') < R('blue.sill'));
  assert(!same({ hits: ['mural'] }, { hits: ['mural.eye'] })); assert(has({ hits: ['mural.eye'] }, { c: { hits: ['mural'] } }) && !has({ hits: ['mural'] }, { c: { hits: ['mural.eye'] } }), 'the eye also does the mural dare, not the other way round');
  /* shots the kids make up name a part now and then, and only when asked */
  assert(F.every(f => f.call.hits.every(s => !s.includes('.')))); const G = run({ tries: 1600, enough: 200, parts: .35 }), n = G.filter(f => f.call.hits.some(s => s.includes('.'))).length; console.log('invented with parts:', n, 'of', G.length); assert(n > 3 && n < G.length); console.log('PARTS OK'); }
