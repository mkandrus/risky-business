// Can you always get back? From everywhere a player can walk, jump or drop to, is there a way back to where the game is played?
// Every step is the real mover: nothing is guessed from the shapes.
//   node assets-src/wayback.mjs perugia [seconds]
// The spots are kept in previews/look/spots-<place>.json, for inview.mjs
import fs from 'node:fs';
import { Physics } from '../game/js/physics.js';
import { Sim } from '../game/js/sim/sim.js';
import { MOVE, PF } from '../game/js/sim/state.js';
import { BTN, pack } from '../game/js/sim/input.js';
import { PLACES } from '../game/js/places.js';
const name = process.argv[2] || 'valparaiso',
  most = +(process.argv[3] || 300) * 1000,
  file = new URL(`../game/data/${name}.json`, import.meta.url),
  own = new URL('mapfile.mjs', import.meta.url), // places built by code, once there are any
  place = fs.existsSync(own) ? await (await import(own)).readPlace(name) : JSON.parse(fs.readFileSync(file)),
  cf = PLACES[name],
  ph = new Physics(place, cf),
  sim = new Sim(ph, { t0: 0, clamp: cf.walk, respawn: cf.respawn, floorY: Math.max(-14, cf.seaY - 2) }),
  p = sim.join(0, ...cf.respawn, 0),
  STAND = [MOVE.GROUND, MOVE.SLIDE, MOVE.LAND, MOVE.ROLL],
  stand = () => STAND.includes(p.mode) && !p.stuck;
const HOME = [[cf.respawn[0], cf.respawn[2]], ...cf.start, ...cf.spots].map((q) => [q[0], q[1]]);
const nodes = [],
  cells = new Map();
let lost = 0;
/** the spot this stands on: a new one, unless there is one within a step of it */
function spot() {
  const cx = Math.round(p.x),
    cz = Math.round(p.z);
  for (let a = -1; a < 2; a++)
    for (let b = -1; b < 2; b++)
      for (const i of cells.get(`${cx + a},${cz + b}`) || []) {
        const n = nodes[i];
        if (Math.abs(n.y - p.y) < 0.3 && Math.hypot(n.x - p.x, n.z - p.z) < 0.75) return i;
      }
  const home = Math.abs(p.y - cf.respawn[1]) < 1 && HOME.some((q) => Math.hypot(q[0] - p.x, q[1] - p.z) < 1.2),
    i = nodes.push({ x: p.x, y: p.y, z: p.z, home, to: new Map(), t: home ? 0 : Infinity, deep: 0 }) - 1,
    k = `${cx},${cz}`;
  if (!cells.has(k)) cells.set(k, []);
  cells.get(k).push(i);
  return i;
}
/** from spot i, go one way for T seconds. b(t): the buttons */
function trek(i, yaw, T, b) {
  const n = nodes[i];
  Object.assign(p, PF, { on: 1, slot: 0, x: n.x, y: n.y + 0.01, z: n.z, yaw, look: yaw, gy: n.y, mode: MOVE.GROUND });
  sim.t0 = sim.tick = 0;
  let last = -1;
  for (let k = 0; k < T * 60; k++) {
    sim.step([pack({ yaw, mz: 1, b: b(k / 60) })]);
    if (sim.events.some((e) => e.type === 'respawn')) {
      lost++;
      // put back at the start: that is a way back too
      const j = spot();
      n.to.set(j, Math.min(n.to.get(j) ?? 99, (k + 1) / 60));
      return;
    }
    if (k < 6 || k % 6 || !stand()) continue;
    const j = spot();
    if (j === i || j === last) continue;
    last = j;
    n.to.set(j, Math.min(n.to.get(j) ?? 99, (k + 1) / 60));
  }
}
const walk = () => 0,
  leap = (t) => BTN.SPRINT | (t > 0.45 && t < 0.9 ? BTN.JUMP : 0),
  hop = (t) => (t < 0.35 || (t > 0.5 && t < 0.85) ? BTN.JUMP : 0),
  dash = () => BTN.SPRINT;
const t0 = Date.now(),
  late = () => Date.now() - t0 > most;
/** quickest way home from every spot, over what is known so far */
function solve() {
  const from = nodes.map(() => []);
  nodes.forEach((n, i) => {
    for (const [j, w] of n.to) from[j].push([i, w]);
    n.t = n.home ? 0 : Infinity;
  });
  const open = nodes.map((n, i) => i).filter((i) => nodes[i].home);
  while (open.length) {
    const j = open.shift();
    for (const [i, w] of from[j])
      if (nodes[j].t + w < nodes[i].t - 1e-6) {
        nodes[i].t = nodes[j].t + w;
        open.push(i);
      }
  }
}
for (const [x, z] of HOME) {
  Object.assign(p, PF, { on: 1, slot: 0, x, y: cf.respawn[1] + 0.3, z, mode: MOVE.AIR });
  for (let k = 0; k < 60; k++) sim.step([pack({})]);
  if (stand()) spot();
}
let done = 0;
for (let round = 0; round < 20 && !late(); round++) {
  for (; done < nodes.length && !late(); done++)
    for (let d = 0; d < 8; d++) {
      const yaw = ((d + (done % 2) / 2) * Math.PI) / 4;
      trek(done, yaw, 0.8, walk);
      trek(done, yaw, 1.6, leap);
    }
  solve();
  // no way back found yet: look harder, from each such spot, in every direction and with every move
  const odd = nodes.map((n, i) => i).filter((i) => nodes[i].t === Infinity && !nodes[i].deep && i < done);
  if (!odd.length && done >= nodes.length) break;
  for (const i of odd) {
    if (late()) break;
    nodes[i].deep = 1;
    for (let d = 0; d < 24; d++)
      for (const [T, b] of [[1.6, walk], [1.7, leap], [1.6, hop], [1.6, dash]]) trek(i, (d * Math.PI) / 12, T, b); // prettier-ignore
  }
  solve();
}
solve();
const seen = nodes.filter((n, i) => i < done),
  never = seen.filter((n) => n.t === Infinity),
  ts = seen.map((n) => n.t).filter(Number.isFinite).sort((a, b) => a - b); // prettier-ignore
console.log(
  `${name}: ${seen.length} spots (${nodes.length - done} not looked at), lowest ${Math.min(...seen.map((n) => n.y)).toFixed(1)}, highest ${Math.max(...seen.map((n) => n.y)).toFixed(1)}. Back: median ${ts[ts.length >> 1]?.toFixed(1)} s, worst ${ts.at(-1)?.toFixed(1)} s, over 15 s: ${ts.filter((t) => t > 15).length}. No way back: ${never.length}. Fell out ${lost} times. ${((Date.now() - t0) / 1000) | 0} s`,
);
const keep = new URL('../previews/look/', import.meta.url);
fs.mkdirSync(keep, { recursive: true });
fs.writeFileSync(
  new URL(`spots-${name}.json`, keep),
  JSON.stringify(seen.map((n) => [n.x, n.y, n.z].map((v) => +v.toFixed(3)))),
);
const left = new Set(never);
while (left.size) {
  const g = [left.values().next().value];
  left.delete(g[0]);
  for (let q = 0; q < g.length; q++)
    for (const n of [...left])
      if (Math.hypot(n.x - g[q].x, n.z - g[q].z) < 1.8 && Math.abs(n.y - g[q].y) < 0.7) left.delete(n), g.push(n);
  const r = (k) => [Math.min, Math.max].map((f) => f(...g.map((n) => n[k])).toFixed(1)).join('..');
  console.log(
    `  no way back: ${g.length} spots, x ${r('x')} y ${r('y')} z ${r('z')}, looked hard at ${g.filter((n) => n.deep).length}`,
  );
}
process.exitCode = never.length || nodes.length > done ? 1 : 0;
