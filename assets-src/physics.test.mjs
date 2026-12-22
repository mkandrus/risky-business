import { Physics, newBall, DT } from '../game/js/physics.js'; import assert from 'node:assert';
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
const t0 = performance.now(); for (let i = 0; i < 200; i++) run(newBall({ y: 1.5, vx: Math.random() * 6 - 3, vz: -8, vy: 3 }), 3); console.log('200 x 3s sims:', (performance.now() - t0).toFixed(0), 'ms'); console.log('ALL OK');
