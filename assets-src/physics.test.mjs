import fs from 'node:fs'; import { Physics, newBall, DT, MATS, wildness } from '../game/js/physics.js'; import assert from 'node:assert';
const w = new Physics({ surf: { g: { mat: 'stone' }, w: { mat: 'plaster' } }, seaY: -50, col: [{ t: 'box', s: 'g', c: [0, -1, 0], h: [40, 1, 40], r: [0, 0, 0] }, { t: 'box', s: 'w', c: [0, 2, -5.01], h: [4, 2, .01], r: [0, 0, 0] }, { t: 'cup', s: 'g', c: [6, .45, 0], r: .27, h: .45 }] });
const run = (b, T, f) => { const ev = []; for (let t = 0; t < T; t += DT) { w.step(b, DT, e => ev.push(e)); f?.(b); } return ev; };
let b = newBall({ y: 1.5 }), top = 0, ev = []; for (let t = 0; t < 1.4; t += DT) { w.step(b, DT, e => ev.push(e)); if (ev.length === 1) top = Math.max(top, b.y); }
console.log('drop 1.5m -> rebound', top.toFixed(2)); assert(top > .95 && top < 1.35);
b = newBall({ y: 1, vz: -60 }); ev = run(b, .3); console.log('60 m/s at 2cm wall:', ev[0]?.s, 'z', b.z.toFixed(2)); assert(ev.some(e => e.s === 'w') && b.z > -5);
b = newBall({ y: 1, vx: 0, vy: -4, wz: -90 }); ev = run(b, .35); console.log('topspin kick vx', b.vx.toFixed(2)); assert(Math.abs(b.vx) > .8);
// a gripping bounce at an angle reverses backspin
b = newBall({ y: .5, vx: 5, vy: -5 }); run(b, .2); console.log('oblique: vx 5 ->', b.vx.toFixed(2), 'spin', b.wz.toFixed(0)); assert(b.vx < 5 && b.wz < 0);
b = newBall({ x: 6, y: 1.6 }); run(b, 8); console.log('in the bin: rests at', b.x.toFixed(2), b.y.toFixed(2)); assert(Math.abs(b.x - 6) < .27 && b.y < .2);
let E = 0; b = newBall({ y: 2, vx: 3, vz: 1, wy: 40 }); const e0 = 9.81 * 2 + 5; run(b, 12, q => { E = Math.max(E, 9.81 * q.y + .5 * (q.vx ** 2 + q.vy ** 2 + q.vz ** 2) + .2 * q.r ** 2 * (q.wx ** 2 + q.wy ** 2 + q.wz ** 2)); }); console.log('energy never grows', E.toFixed(2), '<=', (e0 + .35 + .1).toFixed(2)); assert(E < e0 + .6);
// every surface throws a ball its own way: the same throw, moved a few centimetres at a time, and how far the directions spread
const spread = mat => { const q = new Physics({ surf: { g: { mat } }, seaY: -50, col: [{ t: 'box', s: 'g', c: [0, -1, 0], h: [40, 1, 40], r: [0, 0, 0] }] }), A = []; for (let i = 0; i < 400; i++) { const c = newBall({ x: i * .0137, z: (i * .0211) % 3, y: .25, vx: 4, vy: -5 }); let hit = false; for (let t = 0; t < .3 && !hit; t += DT) q.step(c, DT, () => { hit = true; }); A.push(Math.atan2(c.vz, c.vx) * 57.3); } return Math.sqrt(A.reduce((s, a) => s + a * a, 0) / A.length); };
const order = ['marble', 'stone', 'asphalt', 'cobble'].map(m => [m, spread(m)]); console.log('sideways spread, degrees:', Object.keys(MATS).filter(m => !['body', 'bell', 'gong', 'snow', 'powder'].includes(m)).map(m => `${m} ${spread(m).toFixed(1)}`).join(', ')); for (let i = 1; i < order.length; i++) assert(order[i][1] > order[i - 1][1] * 1.3, order[i][0] + ' should scatter more than ' + order[i - 1][0]); assert(order[0][1] < .4 && order[3][1] > 6);
{ const q = new Physics({ surf: { g: { mat: 'cobble' } }, seaY: -50, col: [{ t: 'box', s: 'g', c: [0, -1, 0], h: [40, 1, 40], r: [0, 0, 0] }] }), go = () => { const c = newBall({ x: 1.234, y: 1, vx: 3, vz: 1 }); for (let t = 0; t < 2; t += DT) q.step(c, DT); return [c.x, c.y, c.z].join(); }; assert.equal(go(), go()); const c = newBall({ y: 1.5, vx: 2 }); for (let t = 0; t < 14; t += DT) q.step(c, DT); console.log('cobbles: same throw, same hop; settles at y', c.y.toFixed(3)); assert(c.y > .02 && c.y < .05); }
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
  q = newBall({ x: 7.85, y: 1.7, z: -6.5, vx: 3.1, vy: .3, vz: -8 }); h = sim(vp, q, .25);
  console.log('window recess hits:', h.map(e => `${e.s}@(${e.x.toFixed(2)},${e.z.toFixed(2)}) n=[${e.n.map(v => v.toFixed(1))}]`).join(' -> '));
  assert(h.some(e => e.s === 'blue' && e.z < -7.02 && e.n[0] < -.9), 'ball should enter recess and hit right jamb');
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
// packed snow: a fair bounce, but the ball skids on and its spin does nothing. Deep snow swallows it
{ const on = (mat, o, T = .3) => { const q = new Physics({ surf: { g: { mat } }, seaY: -50, col: [{ t: 'box', s: 'g', c: [0, -1, 0], h: [40, 1, 40], r: [0, 0, 0] }] }), b = newBall(o); for (let t = 0; t < T; t += DT) q.step(b, DT, () => {}); return b; };
  const go = { y: .5, vx: 6, vy: -5 }, ice = on('ice', go), stone = on('stone', go), spin = { y: .5, vy: -5, wz: -90 }, si = on('ice', spin), ss = on('stone', spin), up = on('ice', { y: 1.5 }, .75), deep = on('powder', { y: 1.5, vx: 3, vy: -3 }, .6);
  console.log('packed snow: vx 6 ->', ice.vx.toFixed(2), '(stone', stone.vx.toFixed(2) + '), spin 90 kicks', si.vx.toFixed(2), '(stone', ss.vx.toFixed(2) + '), rebound', up.y.toFixed(2), '| deep snow: speed', Math.hypot(deep.vx, deep.vy, deep.vz).toFixed(2));
  assert(ice.vx > 5.2 && ice.vx > stone.vx + .5 && Math.abs(si.vx) < Math.abs(ss.vx) * .35 && up.y > .5 && Math.hypot(deep.vx, deep.vy, deep.vz) < .8); console.log('SNOW OK'); }
