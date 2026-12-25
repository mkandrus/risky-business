import fs from 'node:fs'; import { Physics, newBall, DT, MATS } from '../game/js/physics.js'; import assert from 'node:assert';
const w = new Physics({ surf: { g: { mat: 'stone' }, w: { mat: 'plaster' } }, seaY: -50, col: [{ t: 'box', s: 'g', c: [0, -1, 0], h: [40, 1, 40], r: [0, 0, 0] }, { t: 'box', s: 'w', c: [0, 2, -5.01], h: [4, 2, .01], r: [0, 0, 0] }, { t: 'cup', s: 'g', c: [6, .45, 0], r: .27, h: .45 }] });
const run = (b, T, f) => { const ev = []; for (let t = 0; t < T; t += DT) { w.step(b, DT, e => ev.push(e)); f?.(b); } return ev; };
let b = newBall({ y: 1.5 }), top = 0, ev = []; for (let t = 0; t < 1.4; t += DT) { w.step(b, DT, e => ev.push(e)); if (ev.length === 1) top = Math.max(top, b.y); }
console.log('drop 1.5m -> rebound', top.toFixed(2)); assert(top > .95 && top < 1.35);
b = newBall({ y: 1, vz: -60 }); ev = run(b, .3); console.log('60 m/s at 2cm wall:', ev[0]?.s, 'z', b.z.toFixed(2)); assert(ev.some(e => e.s === 'w') && b.z > -5);
b = newBall({ y: 1, vx: 0, vy: -4, wz: -90 }); ev = run(b, .35); console.log('topspin kick vx', b.vx.toFixed(2)); assert(Math.abs(b.vx) > .8);
// a gripping bounce at an angle reverses backspin
b = newBall({ y: .5, vx: 5, vy: -5 }); run(b, .2); console.log('oblique: vx 5 ->', b.vx.toFixed(2), 'spin', b.wz.toFixed(0)); assert(b.vx < 5 && b.wz < 0);
b = newBall({ x: 6, y: 1.6 }); run(b, 8); console.log('in the bin: rests at', b.x.toFixed(2), b.y.toFixed(2)); assert(Math.abs(b.x - 6) < .27 && b.y < .2);
let E = 0; b = newBall({ y: 2, vx: 3, vz: 1, wy: 40 }); const e0 = 9.81 * 2 + 5 + .2 * b.r ** 2 * 1600; run(b, 12, q => { E = Math.max(E, 9.81 * q.y + .5 * (q.vx ** 2 + q.vy ** 2 + q.vz ** 2) + .2 * q.r ** 2 * (q.wx ** 2 + q.wy ** 2 + q.wz ** 2)); }); console.log('energy never grows', E.toFixed(2), '<=', e0.toFixed(2)); assert(E < e0 + .001);
// every surface has its own character, and it is the same everywhere on it: the same throw, moved a few centimetres at a time, leaves the same way
const leave = (mat, x, z, wall) => { const q = new Physics({ surf: { g: { mat } }, seaY: -50, col: [{ t: 'box', s: 'g', c: wall ? [0, 0, -1] : [0, -1, 0], h: wall ? [40, 40, 1] : [40, 1, 40], r: [0, 0, 0] }] }), c = newBall(wall ? { x, y: z, z: .25, vx: 4, vy: 3, vz: -6 } : { x, z, y: .25, vx: 4, vy: -5 }); let hit = false; for (let t = 0; t < .3 && !hit; t += DT) q.step(c, DT, () => { hit = true; }); return c; };
console.log('how a throw at 6.4 m/s leaves the floor (along, up), and one at 7.8 m/s leaves a wall (sideways, up, out):');
for (const m of Object.keys(MATS)) { const a = leave(m, 0, 0), w = leave(m, 0, 0, 1); let d = 0; for (let i = 0; i < 60; i++) { const c = leave(m, i * .0137, (i * .0211) % 3), k = leave(m, i * .0137, (i * .0211) % 3, 1); d = Math.max(d, Math.hypot(c.vx - a.vx, c.vy - a.vy, c.vz - a.vz), Math.hypot(k.vx - w.vx, k.vy - w.vy, k.vz - w.vz)); } console.log('  ' + m.padEnd(9), a.vx.toFixed(1), a.vy.toFixed(1).padStart(5), '  |', w.vx.toFixed(1), w.vy.toFixed(1).padStart(5), w.vz.toFixed(1).padStart(5)); assert(d < 1e-9, m + ' is not the same everywhere: ' + d); }
{ const [r, s, p] = ['ribbed', 'slats', 'plaster'].map(m => leave(m, 0, 0, 1)); assert(r.vx < p.vx * .6 && r.vy > s.vy * 1.5, 'corrugated tin keeps up and down, kills sideways'); assert(s.vx > r.vx * 1.4, 'a shutter keeps sideways'); }
{ const c = newBall({ y: 1.5, vx: 2 }), q = new Physics({ surf: { g: { mat: 'cobble' } }, seaY: -50, col: [{ t: 'box', s: 'g', c: [0, -1, 0], h: [40, 1, 40], r: [0, 0, 0] }] }); for (let t = 0; t < 14; t += DT) q.step(c, DT); console.log('settles at y', c.y.toFixed(3)); assert(Math.abs(c.y - c.r) < .001 && c.vx === 0); }
// 3D architectural surfaces: window sill corner, sill top rebound, recessed window jamb/glass, recessed door, shutter hood, awning valance
{
  const vp = new Physics(JSON.parse(fs.readFileSync(new URL('../game/data/valparaiso.json', import.meta.url))));
  const bp = new Physics(JSON.parse(fs.readFileSync(new URL('../game/data/bangkok.json', import.meta.url))));
  const sim = (p, q, T) => { const ev = []; for (let t = 0; t < T; t += DT) p.step(q, DT, e => ev.push(e)); return ev; };
  // window sill corner (Valparaiso blue house ground window: sill x=6.84..8.21, y=0.87..0.95, z=-7.03..-6.87)
  let q = newBall({ x: 6.82, y: .91, z: -6.2, vz: -8 }), h = [];
  for (let t = 0; t < .2 && !h.length; t += DT) vp.step(q, DT, e => h.push(e));
  console.log('sill corner:', h[0]?.s, 'n', h[0]?.n.map(v => +v.toFixed(2)), 'vx', q.vx.toFixed(2));
  assert(h[0]?.s === 'blue' && h[0].n[0] < -.25 && q.vx < -1.5, 'sill corner should deflect obliquely sideways');
  // drop onto top of window sill -> bounces upward off sill top (y=0.95)
  q = newBall({ x: 7.5, y: 1.45, z: -6.92 }); let peak = 0; h = [];
  for (let t = 0; t < .8; t += DT) { vp.step(q, DT, e => h.push(e)); if (h.length === 1) peak = Math.max(peak, q.y); }
  console.log('sill top drop:', h[0]?.s, 'y', h[0]?.y.toFixed(3), 'rebound peak', peak.toFixed(2));
  assert(h[0]?.s === 'blue' && h[0].n[1] > .95 && Math.abs(h[0].y - .95) < .01 && peak > 1.2, 'drop onto sill top should bounce upward');
  // recessed window opening (x=6.95..8.10, y=0.95..2.45, recess depth z=-7.0..-7.16): enters recess and hits jamb + recessed glass
  q = newBall({ x: 7.76, y: 1.7, z: -6.5, vx: 3.1, vy: .3, vz: -8 }); h = sim(vp, q, .25);
  console.log('window recess hits:', h.map(e => `${e.s}@(${e.x.toFixed(2)},${e.z.toFixed(2)}) n=[${e.n.map(v => v.toFixed(1))}]`).join(' -> '));
  assert(h.some(e => e.s === 'blue' && e.z < -7.02 && e.n[0] < -.8), 'ball should enter recess and hit right jamb');
  assert(h.some(e => e.s === 'blue' && e.z < -7.08 && e.n[2] > .9), 'ball should reach the recessed window');
  // recessed red door (yellow house) + protruding Bangkok shutter hood + Bangkok hotel ledge + Valparaiso awning valance
  q = newBall({ x: -5.06, y: 1.2, z: -6.0, vy: .5, vz: -9 }); h = sim(vp, q, .25);
  assert(h[0]?.s === 'door' && h[0].z < -7.13, 'red door should be hit inside its 16cm recess');
  q = newBall({ x: -4.7, y: 3.20, z: -4.5, vy: .2, vz: -8 }); h = sim(bp, q, .2);
  assert(h[0]?.s === 'shutter' && h[0].z > -5.22, 'Bangkok shutter hood should protrude past the -5.40 wall');
  q = newBall({ x: 2.0, y: 4.15, z: -5.20 }); h = sim(bp, q, .5);
  assert(h[0]?.s === 'hotel' && h[0].n[1] > .95 && Math.abs(h[0].y - 3.83) < .02, 'drop onto Bangkok hotel ledge should bounce off ledge top');
  q = newBall({ x: -7.6, y: 2.38, z: -5.2, vy: .2, vz: -7 }); h = sim(vp, q, .2);
  assert(h[0]?.s === 'awning' && h[0].z > -5.90, 'Valparaiso awning front valance should intercept ball');
}
const t0 = performance.now(); for (let i = 0; i < 200; i++) run(newBall({ y: 1.5, vx: Math.random() * 6 - 3, vz: -8, vy: 3 }), 3); console.log('200 x 3s sims:', (performance.now() - t0).toFixed(0), 'ms'); console.log('ALL OK');
