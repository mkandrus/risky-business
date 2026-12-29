// The dogs of a place, as part of the simulation: everybody sees the same dog at the same spot. How they look is in js/dogs/.
//
//   wakeDogs(sim, cf.dogs)   once for a place: makes the grid they walk on and puts them there. Without it there are none
//   stepDogs(sim, inputs)    one tick, after the balls
//   restDogs(sim, on)        HORSE: they go and lie down out of the way, and nothing touches them
//
// Same rules as everything here: numbers in state.js, chance from hash(tick, dog), no Math.sin and friends. The grid is made from the
// place alone, so it is the same everywhere; the ways through it are worked out once for each goal and kept, which changes no answer.
// A ball bounces off them, as off anybody, except while they rest.
//
// The one thing of ours they change is a LOOSE ball, nobody's shot any more: they pick it up (BALL.MOUTH), carry it about and always give
// it back. The ball's own mode says who has it, so whatever else happens to that ball, the mouth is empty in the same tick.
import { BALL, DF, DK, DOG, MAXD } from './state.js';
import { BTN } from './input.js';
import { tossTo } from './share.js';
import {
  abs,
  angleDiff,
  atan2,
  clamp,
  cos,
  floor,
  hash,
  hypot2,
  hypot3,
  lerp,
  max,
  min,
  round,
  sin,
  sq,
} from './dmath.js';
const CELL = 0.36, // metres between two places a dog can stand
  STEP = 0.31, // the highest step it takes
  DX = [1, 0, -1, 0, 1, -1, -1, 1],
  DZ = [0, 1, 0, -1, 1, 1, -1, -1],
  KEEP = 60, // ways kept
  WIDE = 1.6, // metres to each side of an aim that they keep free
  CARRY = 12, // seconds a dog keeps a ball at most, whatever happens
  TEASE = 5.5, // the bold one runs about with it for so long, then it comes to you by itself
  ASK = 1.9, // so near you can take hold of it
  TICK = 1 / 60;
// ---------- where they can go: a grid laid over the yard once, from the ground outwards, so everything on it can be reached ----------
export class Yard {
  constructor(phys, walk, d) {
    const inside = (x, z) => d.yard.some((r) => x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]);
    this.x0 = d.yard.reduce((a, r) => min(a, r[0]), 1e9) - CELL;
    this.z0 = d.yard.reduce((a, r) => min(a, r[2]), 1e9) - CELL;
    this.w = floor((d.yard.reduce((a, r) => max(a, r[1]), -1e9) - this.x0) / CELL) + 3;
    this.h = floor((d.yard.reduce((a, r) => max(a, r[3]), -1e9) - this.z0) / CELL) + 3;
    this.grid = new Int32Array(this.w * this.h).fill(-1); // square -> number of the place
    this.x = [];
    this.y = [];
    this.z = [];
    this.next = []; // 8 for each place: its neighbours, or -1
    this.ways = new Map();
    const p = { x: 0, y: 0, z: 0 },
      tried = new Map(),
      test = (x, z, y) => {
        if (!inside(x, z)) return null;
        const h = phys.ground(x, y + 0.5, z, 0, 'crew');
        if (abs(h - y) > STEP) return null;
        p.x = x;
        p.y = h;
        p.z = z;
        walk?.(p);
        if (hypot2(p.x - x, p.z - z) > 0.02) return null;
        return phys.near(x, h + 0.3, z, 0, 'crew').d < 0.2 ? null : h;
      },
      add = (c, y) => {
        this.grid[c] = this.x.length;
        this.x.push(this.x0 + (c % this.w) * CELL);
        this.y.push(y);
        this.z.push(this.z0 + floor(c / this.w) * CELL);
        for (let i = 0; i < 8; i++) this.next.push(-1);
        return this.x.length - 1;
      },
      [sx, sy, sz] = d.seed,
      c0 = this.cell(sx, sz),
      todo = [add(c0, phys.ground(sx, sy + 0.6, sz, 0, 'crew'))];
    while (todo.length) {
      const a = todo.pop(),
        ca = this.cell(this.x[a], this.z[a]);
      for (let i = 0; i < 8; i++) {
        const c = ca + DX[i] + DZ[i] * this.w;
        let b = this.grid[c] ?? -1;
        if (b < 0) {
          // the same square may be too high from one side and fine from another
          const y = test(this.x0 + (c % this.w) * CELL, this.z0 + floor(c / this.w) * CELL, this.y[a]);
          if (y === null) continue;
          todo.push((b = add(c, y)));
        }
        if (abs(this.y[b] - this.y[a]) > STEP) continue;
        this.next[a * 8 + i] = b;
        this.next[b * 8 + ((i + 2) % 4) + (i & 4)] = a;
      }
    }
    this.n = this.x.length;
    // next to something: not the way to take if there is another
    this.edge = Array.from({ length: this.n }, (_, a) => (this.next.slice(a * 8, a * 8 + 8).includes(-1) ? 1 : 0));
  }
  cell(x, z) {
    return round((x - this.x0) / CELL) + round((z - this.z0) / CELL) * this.w;
  }
  at(x, z) {
    const i = round((x - this.x0) / CELL),
      j = round((z - this.z0) / CELL);
    return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : this.grid[i + j * this.w];
  }
  /** the nearest place a dog can stand, at most `far` away, or -1 */
  close(x, z, far = 1e9) {
    const a = this.at(x, z);
    if (a >= 0) return a;
    let b = -1,
      m = far * far;
    if (far < 4) {
      const n = floor(far / CELL) + 1;
      for (let j = -n; j <= n; j++)
        for (let i = -n; i <= n; i++) {
          const k = this.at(x + i * CELL, z + j * CELL);
          if (k < 0) continue;
          const l = sq(this.x[k] - x) + sq(this.z[k] - z);
          if (l < m) (m = l), (b = k);
        }
      return b;
    }
    for (let k = 0; k < this.n; k++) {
      const l = sq(this.x[k] - x) + sq(this.z[k] - z);
      if (l < m) (m = l), (b = k);
    }
    return b;
  }
  /** for every place the next one on the way to `goal`. In whole numbers, so nothing depends on the order of adding */
  way(goal) {
    let to = this.ways.get(goal);
    if (to) return to;
    to = new Int32Array(this.n).fill(-1);
    const far = new Int32Array(this.n).fill(1e9),
      line = [[goal]]; // places by distance
    far[goal] = 0;
    for (let l = 0; l < line.length; l++)
      for (const a of line[l] || []) {
        if (far[a] !== l) continue;
        for (let i = 0; i < 8; i++) {
          const b = this.next[a * 8 + i];
          if (b < 0) continue;
          const c = l + (i < 4 ? 5 : 7) + this.edge[b] * 3;
          if (c >= far[b]) continue;
          far[b] = c;
          to[b] = a;
          (line[c] ||= []).push(b);
        }
      }
    if (this.ways.size >= KEEP) this.ways.delete(this.ways.keys().next().value);
    this.ways.set(goal, to);
    return to;
  }
  /** the nearest place, by the way there and not as the crow flies, of which `ok` is true. -1: none within reach */
  first(from, ok) {
    const far = new Map([[from, 0]]),
      line = [[from]];
    for (let l = 0; l < line.length && l < 200; l++)
      for (const a of line[l] || []) {
        if (far.get(a) !== l) continue;
        if (ok(a)) return a;
        for (let i = 0; i < 8; i++) {
          const b = this.next[a * 8 + i],
            c = l + (i < 4 ? 5 : 7) + this.edge[b] * 3;
          if (b < 0 || c >= (far.get(b) ?? 1e9)) continue;
          far.set(b, c);
          (line[c] ||= []).push(b);
        }
      }
    return -1;
  }
  /** can it go straight there? */
  clear(ax, az, bx, bz) {
    const n = floor(hypot2(bx - ax, bz - az) / 0.18) + 1;
    for (let i = 1; i <= n; i++) if (this.at(lerp(ax, bx, i / n), lerp(az, bz, i / n)) < 0) return false;
    return true;
  }
  /** the height under a point between the places round it */
  height(x, z, y) {
    const u = (x - this.x0) / CELL,
      v = (z - this.z0) / CELL,
      i = floor(u),
      j = floor(v);
    let s = 0,
      w = 0;
    for (let k = 0; k < 4; k++) {
      const a = i + (k & 1),
        b = j + (k >> 1),
        q = a < 0 || b < 0 || a >= this.w || b >= this.h ? -1 : this.grid[a + b * this.w];
      if (q < 0 || abs(this.y[q] - y) > 0.8) continue;
      const m = (k & 1 ? u - i : 1 - u + i) * (k >> 1 ? v - j : 1 - v + j) + 1e-6;
      s += this.y[q] * m;
      w += m;
    }
    return w ? s / w : y;
  }
}
// ---------- waking and resting ----------
// What a ball bounces off: [middle, half size] of the trunk, the head, the front and the hind legs. mouth: how far in front of the middle
// of the dog and how high it is. low: how much lower the whole dog is when it lies. In metres, as they are drawn (tools/dog/clay.js)
const BUILD = {
  ichi: {
    col: [
      [[0, 0.231, -0.06], [0.108, 0.11, 0.3]],
      [[0, 0.41, 0.28], [0.09, 0.085, 0.13]],
      [[0, 0.066, 0.115], [0.1, 0.066, 0.05]],
      [[0, 0.066, -0.3], [0.1, 0.066, 0.05]],
    ],
    mouth: [0.39, 0.36],
    low: 0.13,
  },
  luna: {
    col: [
      [[0, 0.266, -0.026], [0.072, 0.08, 0.18]],
      [[0, 0.367, 0.185], [0.1, 0.112, 0.09]],
      [[0, 0.093, 0.086], [0.07, 0.093, 0.033]],
      [[0, 0.093, -0.14], [0.07, 0.093, 0.05]],
    ],
    mouth: [0.26, 0.34],
    low: 0.16,
  },
}; // prettier-ignore
const yards = new WeakMap(); // by the solid things of a place: playing alone and online share one, so going online costs nothing
export function wakeDogs(sim, d) {
  if (!d?.list?.length || sim.yard) return;
  let Y = yards.get(sim.phys.cols);
  if (!Y) yards.set(sim.phys.cols, (Y = new Yard(sim.phys, sim.clamp, d)));
  sim.yard = Y;
  sim.pack = d.list.slice(0, MAXD).map((q) => ({
    id: q.id,
    bold: q.kind === 'bold',
    top: q.kind === 'bold' ? 5.2 : 3.4,
    ...(BUILD[q.id] || BUILD.ichi),
    rest: Y.close(...(q.rest || corner(Y, sim.respawn, q.id === d.list[0].id ? 0 : 1))),
  }));
  sim.hides = (d.hides?.length ? d.hides : [d.seed]).map((h) => Y.close(h[0], h[2]));
  sim.pack.forEach((q, i) => {
    const s = sim.dogs[i],
      a = Y.close(...d.list[i].at);
    Object.assign(s, DF, { on: 1, x: Y.x[a], y: Y.y[a], z: Y.z[a], wind: 1, trust: 0.4, dur: 2 + i });
    const at = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, crew: true };
    sim.phys.addMover({
      id: q.id,
      crew: true,
      pose: () => {
        if (!s.on || s.rest) return null; // resting: balls and people pass through, always
        at.x = s.x;
        at.y = s.act === DOG.LIE && s.v < 0.25 ? s.y - q.low : s.y;
        at.z = s.z;
        at.yaw = s.yaw;
        at.vx = sin(s.yaw) * s.v;
        at.vz = cos(s.yaw) * s.v;
        return at;
      },
      col: q.col.map(([c, h]) => ({ t: 'box', s: q.id, c, h })),
    });
  });
}
/** where nobody plays: the place of the yard that is furthest from where people start */
function corner(Y, from, n) {
  let b = 0,
    m = -1;
  for (let k = 0; k < Y.n; k++) {
    if (Y.edge[k]) continue;
    const l = hypot2(Y.x[k] - from[0], Y.z[k] - from[2]);
    if (l > m) (m = l), (b = k);
  }
  return [Y.x[b] - (n ? 0.9 : 0), Y.z[b]];
}
/** on: 0, 1, or online the tick the match began: what says it is over has to name the same one (enact in net/rollback.js) */
export function restDogs(sim, on) {
  for (const d of sim.dogs) {
    if (!d.on) continue;
    if (!d.rest !== !on) set(d, on ? DOG.REST : DOG.SIT, 3);
    d.rest = +on;
  }
}
// ---------- one tick ----------
function set(d, act, dur = 0, who = 0) {
  d.act = act;
  d.actT = 0;
  d.dur = dur;
  d.who = who;
}
function turn(d, x, z, rate) {
  const dx = x - d.x,
    dz = z - d.z;
  if (dx * dx + dz * dz < 1e-4) return 0;
  const a = angleDiff(d.yaw, atan2(dx, dz)),
    s = rate * TICK;
  d.yaw += clamp(a, -s, s);
  if (d.yaw > 3.2) d.yaw -= 6.283185307179586;
  if (d.yaw < -3.2) d.yaw += 6.283185307179586;
  return a;
}
/** run to a point at up to `want` metres a second. True once it is within `near` of it, or as close as the yard goes */
function go(sim, d, x, z, want, near) {
  const Y = sim.yard,
    b = Y.close(x, z),
    off = Y.at(x, z) < 0;
  if (off) (x = Y.x[b]), (z = Y.z[b]);
  const l = hypot2(x - d.x, z - d.z);
  if (l < (off ? max(near, 0.2) : near)) return slow(d), true;
  let tx = x,
    tz = z;
  if (!Y.clear(d.x, d.z, x, z)) {
    // the furthest place on the way that it can see
    const to = Y.way(b);
    let a = Y.close(d.x, d.z);
    tx = Y.x[a];
    tz = Y.z[a];
    for (let i = 0; i < 12; i++) {
      a = to[a];
      if (a < 0 || (i > 0 && !Y.clear(d.x, d.z, Y.x[a], Y.z[a]))) break;
      tx = Y.x[a];
      tz = Y.z[a];
    }
  }
  const a = abs(turn(d, tx, tz, 7.5)),
    v = min(want, 0.35 + (l - near) * 3.2) * (a > 1.3 ? 0.12 : 1 - a * 0.55);
  d.v = d.v < v ? min(v, d.v + 8 * TICK) : max(v, d.v - 14 * TICK);
  return false;
}
const slow = (d) => (d.v = max(0, d.v - 12 * TICK));
/** put it somewhere if a dog can stand there */
function put(Y, d, x, z) {
  if (Y.at(x, z) < 0) return false;
  d.x = x;
  d.z = z;
  return true;
}
export function stepDogs(sim, inputs) {
  // the ball decides who has it, before anything else
  for (const d of sim.dogs)
    if (d.ball && !(d.on && sim.yard && sim.balls[d.ball - 1].mode === BALL.MOUTH)) d.ball = d.held = 0;
  for (const b of sim.balls)
    if (b.mode === BALL.MOUTH && !(sim.dogs[0].ball === b.slot + 1 || sim.dogs[1].ball === b.slot + 1))
      b.mode = BALL.LOOSE;
  if (!sim.yard) return;
  for (let i = 0; i < MAXD; i++) if (sim.dogs[i].on && sim.pack[i]) step(sim, sim.dogs[i], sim.pack[i], i, inputs);
}
function step(sim, d, q, i, inputs) {
  const Y = sim.yard;
  d.actT += TICK;
  d.wary = max(0, d.wary - TICK);
  d.bored = max(0, d.bored - TICK);
  d.wind = clamp(d.wind + (d.v > 3 ? -0.11 : 0.09) * TICK);
  if (d.ball) hold(sim, d, q, inputs);
  think(sim, d, q, i, inputs);
  // ---- the body
  if (d.v > 0) {
    const s = d.v * TICK,
      dx = sin(d.yaw) * s,
      dz = cos(d.yaw) * s;
    if (!put(Y, d, d.x + dx, d.z + dz) && !put(Y, d, d.x + dx, d.z) && !put(Y, d, d.x, d.z + dz)) d.v = 0;
  }
  // nobody stands in a dog, and no dog in another
  const apart = (x, y, z, r) => {
    const dx = d.x - x,
      dz = d.z - z,
      l = hypot2(dx, dz);
    if (l < r && l > 1e-3 && abs(y - d.y) < 1.2) {
      const k = ((r - l) / l) * 0.25;
      put(Y, d, d.x + dx * k, d.z + dz * k);
    }
  };
  for (const p of sim.players) if (p.on) apart(p.x, p.y, p.z, 0.46);
  for (const o of sim.dogs) if (o !== d && o.on) apart(o.x, o.y, o.z, 0.6);
  const y = Y.height(d.x, d.z, d.y);
  d.y += clamp(y - d.y, -3.5 * TICK, 3.5 * TICK);
  if (d.ball) {
    // the ball goes with the mouth. Just picked up it comes there quickly, but it never jumps
    const b = sim.balls[d.ball - 1],
      dx = d.x + sin(d.yaw) * q.mouth[0] - b.x,
      dy = d.y + q.mouth[1] - b.y,
      dz = d.z + cos(d.yaw) * q.mouth[0] - b.z,
      k = min(1, (0.08 + d.v * TICK) / max(hypot3(dx, dy, dz), 1e-6));
    b.x += dx * k;
    b.y += dy * k;
    b.z += dz * k;
  }
}
// ---------- a ball in the mouth ----------
/** is that a ball it could take now? Lying about, in front of its nose, of a size for a mouth, with no move going on */
function mine(d, q, b) {
  const dx = b.x - d.x,
    dz = b.z - d.z;
  if (b.mode !== BALL.LOOSE || b.tossed || b.wet || b.sig || b.big !== 1 || b.r > 0.08) return false;
  if (abs(b.y - d.y) > 0.45 || hypot3(b.vx, b.vy, b.vz) > 4.5 || hypot2(dx, dz) > q.mouth[0] + 0.3) return false;
  return dx * sin(d.yaw) + dz * cos(d.yaw) > 0;
}
function take(sim, d, q, b) {
  b.mode = BALL.MOUTH;
  b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = b.held = 0;
  d.ball = b.slot + 1;
  d.held = 0;
  set(d, q.bold ? DOG.CARRY : DOG.BRING, 0, d.ball);
  away(sim, d, sim.players[b.slot]);
}
/** with a jerk of the head, over its own ears, to whoever was playing with it */
function give(sim, d, q) {
  const b = sim.balls[d.ball - 1],
    p = sim.players[b.slot],
    y = d.y + q.col[1][0][1] + q.col[1][1][1] + b.r + 0.03;
  d.ball = d.held = 0;
  d.bored = q.bold ? 12 : 16;
  set(d, DOG.BOW, 1.6);
  b.mode = BALL.LOOSE;
  // the nose may be in a hedge or a wall. The middle of the dog never is
  for (let k = 3; k >= 0; k--) {
    b.x = d.x + sin(d.yaw) * q.mouth[0] * (k / 3);
    b.y = y;
    b.z = d.z + cos(d.yaw) * q.mouth[0] * (k / 3);
    if (sim.phys.near(b.x, b.y, b.z, sim.t, 'crew').d > b.r) break;
  }
  if (p.on) tossTo(b, p);
}
/** is it time to give it back? This comes first in every tick, whatever the dog is doing */
function hold(sim, d, q, inputs) {
  const b = sim.balls[d.ball - 1],
    p = sim.players[b.slot];
  d.held += TICK;
  if (!p.on || d.rest || d.held >= CARRY) return give(sim, d, q);
  for (const o of sim.players) {
    const press = o.on ? inputs[o.slot]?.b || 0 : 0,
      its = o === p || o.slot + 1 === b.own; // the ball of a friend: either of the two may call it back
    if (its && press & BTN.RECALL) return give(sim, d, q);
    if (!(press & BTN.USE)) continue;
    if (hypot2(o.x - d.x, o.z - d.z) < ASK && abs(o.y - d.y) < 1.2) return give(sim, d, q);
    if (its && d.act === DOG.CARRY) set(d, DOG.BRING, 0, d.ball); // coming!
  }
}
/** somewhere to run to with it: not to the owner, but not out of the picture either */
function away(sim, d, p) {
  const Y = sim.yard,
    i = d === sim.dogs[0] ? 0 : 1;
  let best = 1e9;
  for (let k = 0; k < 8; k++) {
    const a = floor(hash(sim.tick, i, 20 + k) * Y.n),
      x = Y.x[a] - p.x,
      z = Y.z[a] - p.z,
      m =
        abs(hypot2(x, z) - 4.5) + // so far from you
        max(0, 3 - hypot2(Y.x[a] - d.x, Y.z[a] - d.z)) + // a few steps at least
        max(0, abs(Y.y[a] - p.y) - 1) * 2 +
        Y.edge[a] * 2;
    if (m < best) (best = m), (d.gx = Y.x[a]), (d.gz = Y.z[a]);
  }
}
function carry(sim, d, q) {
  const p = sim.players[d.ball - 1],
    far = hypot2(p.x - d.x, p.z - d.z);
  if (d.act !== DOG.BRING && (d.act !== DOG.CARRY || d.held > TEASE))
    set(d, q.bold && d.held <= TEASE ? DOG.CARRY : DOG.BRING, 0, d.ball);
  if (d.act === DOG.CARRY) {
    // catch me! It stands there and looks at you until you come close, and then it is off again
    if (d.dur === 0 && go(sim, d, d.gx, d.gz, far < 3 ? 4.2 : 3.2, 0.3)) d.dur = d.actT;
    if (d.dur === 0) return;
    slow(d);
    turn(d, p.x, p.z, 6);
    if (far < 2.4 || d.actT - d.dur > 1.6) (d.dur = 0), away(sim, d, p);
    return;
  }
  // to you, or as near as the yard goes. There it holds it up to you for a moment
  if (!go(sim, d, p.x, p.z, far > 4 ? q.top * 0.8 : 2, 1.15)) return void (d.dur = 0);
  turn(d, p.x, p.z, 6);
  d.dur += TICK;
  if (d.dur > 0.9) give(sim, d, q);
}
/** how far beside the line of somebody who aims, in metres. 99: they do not aim, or it is nowhere near between them and a target */
function beside(p, x, y, z) {
  if (!p.on || !p.wind || abs(p.y - y) > 3) return 99;
  const s = sin(p.look),
    c = cos(p.look),
    dx = x - p.x,
    dz = z - p.z,
    along = dx * s + dz * c; // from behind the camera to well past most targets
  return along < -4 || along > 16 ? 99 : abs(dx * c - dz * s);
}
/** something it wants to do by itself */
function idle(sim, d, q, i) {
  const r = hash(sim.tick, i, 1),
    s = hash(sim.tick, i, 2),
    Y = sim.yard,
    t = 3 + s * 5;
  if (d.wind < 0.3) return set(d, DOG.LIE, 7);
  // [until, what]: the bold one runs about more, the shy one looks at things
  const l = q.bold
    ? [[0.5, DOG.STROLL], [0.68, DOG.SNIFF], [0.84, DOG.SIT], [1, DOG.LIE]] // prettier-ignore
    : [[0.38, DOG.STROLL], [0.62, DOG.SNIFF], [0.85, DOG.SIT], [1, DOG.LIE]]; // prettier-ignore
  const act = l.find((v) => r <= v[0])[1];
  set(d, act, act === DOG.LIE ? t * 2 : t);
  if (act !== DOG.STROLL) return;
  // the best of a few places: not too near, not across the whole yard
  let best = 1e9;
  for (let k = 0; k < 5; k++) {
    const a = floor(hash(sim.tick, i, 3 + k) * Y.n),
      m = abs(hypot2(Y.x[a] - d.x, Y.z[a] - d.z) - 5) + Y.edge[a] * 3;
    if (m < best) (best = m), (d.gx = Y.x[a]), (d.gz = Y.z[a]);
  }
  d.dur = 12;
  // now and then a mad dash
  d.who = q.bold && d.wind > 0.8 && s > 0.65 ? 1 : 0;
}
function think(sim, d, q, i, inputs) {
  const Y = sim.yard;
  if (d.rest) {
    const x = Y.x[q.rest],
      z = Y.z[q.rest];
    if (d.act !== DOG.REST) set(d, DOG.REST);
    go(sim, d, x, z, 2.4, 0.25); // there it lies down
    return;
  }
  // ---- somebody holds out a hand
  let who = null,
    m = d.act === DOG.PET ? 1.7 : 1.45;
  for (const p of sim.players) {
    if (!p.on || !((inputs[p.slot]?.b || 0) & BTN.USE) || p.wind || hypot2(p.vx, p.vz) > 1.2) continue;
    const l = hypot2(p.x - d.x, p.z - d.z);
    // one hand, one dog: the nearer one
    if (l < m && abs(p.y - d.y) < 0.8 && nearest(sim, p) === d) (m = l), (who = p);
  }
  if (who) {
    if (d.act !== DOG.PET || d.who !== who.slot + 1) set(d, DOG.PET, 0, who.slot + 1);
    d.trust = clamp(d.trust + 0.12 * TICK);
    d.wary = 0;
    slow(d);
    // on its back it stays as it lies
    if (!q.bold || d.actT < 1.2) turn(d, who.x, who.z, 4);
    return;
  }
  if (d.act === DOG.PET) set(d, DOG.BOW, 1.6);
  // ---- somebody aims: out of the picture between them and the target, and be good
  let aims = null,
    inline = false;
  for (const p of sim.players) {
    const side = beside(p, d.x, d.y, d.z);
    if (side > 4) continue;
    aims ||= p;
    if (side < WIDE) inline = true;
  }
  if (aims) {
    if (d.act !== DOG.ASIDE) set(d, DOG.ASIDE, 1), (d.gx = d.x), (d.gz = d.z);
    if (inline) {
      // the quickest way out, round tables and hedges. It keeps to it for as long as that place is out of the way
      const out = (x, z, by) => sim.players.every((p) => beside(p, x, d.y, z) >= WIDE + by);
      if (!out(d.gx, d.gz, 0.05)) {
        const k = Y.first(Y.close(d.x, d.z), (a) => out(Y.x[a], Y.z[a], 0.2));
        if (k >= 0) (d.gx = Y.x[k]), (d.gz = Y.z[k]);
      }
      go(sim, d, d.gx, d.gz, 4.5, 0.12);
    } else {
      slow(d);
      turn(d, aims.x, aims.z, 4);
    }
    return;
  }
  // ---- it has a ball: nothing else matters
  if (d.ball) return carry(sim, d, q);
  // ---- a loud noise close by. The bold one looks up, the shy one goes behind something
  for (const v of sim.events) {
    if (v.type !== 'hit' || !v.e || abs(v.e.y - d.y) > 4) continue;
    if (v.e.s === q.id) set(d, DOG.SULK, 2.4);
    else if (v.e.v > 9 && hypot2(v.e.x - d.x, v.e.z - d.z) < 6 && d.act !== DOG.CHASE && d.act !== DOG.HIDE) {
      if (q.bold) set(d, DOG.ALERT, 1.3);
      else {
        set(d, DOG.HIDE, 9);
        d.wary = 7;
        d.trust = max(0.1, d.trust - 0.1);
      }
      const h = refuge(sim, v.e);
      d.gx = q.bold ? v.e.x : Y.x[h];
      d.gz = q.bold ? v.e.z : Y.z[h];
    }
  }
  if (d.act === DOG.HIDE) {
    const there = go(sim, d, d.gx, d.gz, q.top, 0.3);
    if (there && d.wary <= 0) set(d, DOG.SIT, 3);
    return;
  }
  if (d.act === DOG.SULK || d.act === DOG.ALERT) {
    slow(d);
    if (d.act === DOG.ALERT) turn(d, d.gx, d.gz, 6);
    if (d.actT > d.dur) set(d, DOG.SIT, 2);
    return;
  }
  // ---- a loose ball
  const b = loose(sim, d, q, i);
  if (b) {
    const near = hypot2(b.x - d.x, b.z - d.z),
      still = hypot2(b.vx, b.vz) < 1.2 && abs(b.vy) < 1;
    if (d.act !== DOG.CHASE && d.act !== DOG.GUARD) set(d, DOG.CHASE, 9, b.slot + 1);
    d.who = b.slot + 1;
    if (d.act === DOG.GUARD) {
      // found it! The head goes down, and it has it. If it cannot get at it, it sits down there and waits for you
      slow(d);
      turn(d, b.x, b.z, 5);
      if (d.actT > 0.3 && mine(d, q, b)) return take(sim, d, q, b);
      if (near > 1.3) set(d, DOG.CHASE, 9, b.slot + 1);
      else if (d.actT > 12) (d.bored = 15), set(d, DOG.BOW, 1.6);
      return;
    }
    const there = go(sim, d, b.x + b.vx * 0.15, b.z + b.vz * 0.15, q.top * (0.6 + 0.4 * d.wind), q.mouth[0] + 0.13);
    if (there && still) set(d, DOG.GUARD, 0, b.slot + 1);
    else if (!still && mine(d, q, b))
      take(sim, d, q, b); // on the run
    else if (d.actT > d.dur) (d.bored = 12), set(d, DOG.LIE, 6);
    return;
  }
  if (d.act === DOG.CHASE || d.act === DOG.GUARD) set(d, d.wind < 0.3 ? DOG.LIE : DOG.BOW, 1.8);
  // ---- a throw to look at
  for (const f of sim.balls) {
    if (f.mode !== BALL.FLY || hypot2(f.x - d.x, f.z - d.z) > 12 || d.act === DOG.LIE) continue;
    if (d.act !== DOG.WATCH) set(d, DOG.WATCH, 0, f.slot + 1);
    if (d.who !== f.slot + 1) continue;
    slow(d);
    turn(d, f.x, f.z, 3);
    return;
  }
  if (d.act === DOG.WATCH) set(d, DOG.SIT, 1.5);
  // ---- nothing: what it likes
  if (d.act === DOG.STROLL) {
    if (go(sim, d, d.gx, d.gz, d.who ? q.top : q.bold ? 1.6 : 1.2, 0.3) || d.actT > d.dur) idle(sim, d, q, i);
    return;
  }
  slow(d);
  if (d.act === DOG.SIT && d.v === 0) {
    // it looks at whoever is close
    for (const p of sim.players)
      if (p.on && hypot2(p.x - d.x, p.z - d.z) < 4) return turn(d, p.x, p.z, 2), next(sim, d, q, i);
  }
  next(sim, d, q, i);
}
const next = (sim, d, q, i) => void (d.actT > d.dur && idle(sim, d, q, i));
/** the hiding place furthest from a noise */
function refuge(sim, e) {
  const Y = sim.yard;
  let far = -1,
    at = sim.hides[0];
  for (const h of sim.hides) {
    const l = hypot2(Y.x[h] - e.x, Y.z[h] - e.z);
    if (l > far) (far = l), (at = h);
  }
  return at;
}
/** the dog next to somebody, for a hand held out. null: none in reach */
export function nearest(sim, p) {
  let b = null,
    m = 1.7;
  for (const d of sim.dogs) {
    if (!d.on || d.rest || d.act === DOG.HIDE || d.act === DOG.CHASE || abs(p.y - d.y) > 0.8) continue;
    const l = hypot2(p.x - d.x, p.z - d.z) - (d.act === DOG.PET && d.who === p.slot + 1 ? 0.4 : 0);
    if (l < m) (m = l), (b = d);
  }
  return b;
}
/** is a dog on its way to the ball of this player? Whatever brings a lost ball back leaves it a moment (game.js) */
export const after = (sim, slot) =>
  sim.dogs.some((d) => d.on && !d.rest && (d.act === DOG.CHASE || d.act === DOG.GUARD) && d.who === slot + 1);
/** the ball it would run after: lying about, nobody's shot, not on its way back to somebody, not in the water */
function loose(sim, d, q, i) {
  if (d.bored > 0 || (q.bold ? d.wind < (d.act === DOG.CHASE ? 0.05 : 0.2) && d.act !== DOG.GUARD : d.wary > 0))
    return null;
  const on = d.act === DOG.CHASE || d.act === DOG.GUARD;
  let best = null,
    m = on ? 16 : q.bold ? 12 : 6;
  for (const b of sim.balls) {
    if (b.mode !== BALL.LOOSE || b.wet || b.tossed || abs(b.y - d.y) > 1.4) continue;
    if (!q.bold && !on && (d.trust < 0.25 || hypot2(b.vx, b.vz) > 5)) continue;
    // one dog for one ball: whoever has begun
    if (sim.dogs.some((o, j) => j !== i && o.on && (o.act === DOG.CHASE || o.act === DOG.GUARD) && o.who === b.slot + 1)) continue; // prettier-ignore
    const l = hypot2(b.x - d.x, b.z - d.z);
    if (l < m && sim.yard.close(b.x, b.z, 1.5) >= 0) (m = l), (best = b);
  }
  return best;
}
