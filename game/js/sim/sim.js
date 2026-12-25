// The simulation: everything that decides what happens, and nothing about how it looks.
//
//   const sim = new Sim(phys, { t0 });  sim.join(0, x, y, z, yaw);  sim.give(0, spec);
//   sim.step(inputs)        one tick, 1/60 s. inputs[slot] from input.js. Events of this tick are in sim.events
//   sim.save() / sim.load() the whole state as a Float64Array. Loading it and stepping the same inputs gives the same bits
//   sim.hash()              to notice when two computers disagree
//
// Rules for everything under sim/ and for physics.js:
//   no Math.random, no Date, no Math.sin/cos/tan/atan2/exp/log/pow/hypot (use dmath.js), no drawing, no DOM, no timers;
//   anything remembered between ticks is a field in state.js; anything tunable is in tuning.js, in a group marked sim: true.
import { MAXP, MAXD, PF, BF, DF, PK, BK, DK, SIZE, CLOCKS, BALL, MOVE } from './state.js';
import { blank, BTN } from './input.js';
import { movePlayer, headroom, handsBusy, holding } from './mover.js';
import { stepHands, stepBall, reachOf, fit } from './throw.js';
import { combine } from './stats.js';
import { lentBall, putBack } from './loan.js';
import { stepSig, legs } from './signature.js';
import { stepDogs } from './dogs.js';
import { hypot2, abs } from './dmath.js';
export const HZ = 60,
  TICK = 1 / 60;
const NIL = blank();
export class Sim {
  constructor(phys, o = {}) {
    this.phys = phys;
    this.t0 = o.t0 || 0;
    this.tick = 0;
    this.events = [];
    this.clamp = o.clamp || null; // the place's own limits on where people can stand: (p) => changes p.x and p.z
    this.respawn = o.respawn || [0, 0, 0];
    this.floorY = o.floorY ?? -14;
    this.who = Array.from({ length: MAXP }, (_, i) => o.ids?.[i] || 'p' + i); // what each body is called as a surface
    this.players = Array.from({ length: MAXP }, (_, slot) => ({ slot, ...PF }));
    this.balls = Array.from({ length: MAXP }, (_, slot) => ({ slot, skip: this.who[slot], ...BF }));
    this.dogs = Array.from({ length: MAXD }, () => ({ ...DF }));
    this.ids = new Map();
    this.names = { 0: '' };
    this.sinks = false;
    this.also = null; // one more thing hands can do, just before stepHands: (sim, p, i) => {}. See sim/share.js
    // people are solid: balls bounce off them
    this.bodies = this.players.map((p) => {
      const at = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0 }; // one, used again and again: this is asked thousands of times a second
      return phys.addMover({
        id: this.who[p.slot],
        crew: true,
        slot: p.slot,
        pose: () => {
          if (!p.on) return null;
          at.x = p.x;
          at.y = p.y;
          at.z = p.z;
          at.vx = p.vx;
          at.vy = p.vy;
          at.vz = p.vz;
          return at;
        },
        col: [{ t: 'cyl', s: this.who[p.slot], c: [0, 0.82, 0], r: 0.2, h: 0.8 }],
      });
    });
    for (const c of phys.clocks) c.set(0, 1, this.t);
  }
  get t() {
    return this.t0 + this.tick / HZ;
  }
  /** surfaces have names; state has only numbers. The number depends on the name alone, never on which surface this computer saw first */
  surfId(s) {
    let n = this.ids.get(s);
    if (n === undefined) {
      n = 2166136261;
      for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619);
      n = (n >>> 1) + 1;
      this.ids.set(s, n);
      this.names[n] = s;
    }
    return n;
  }
  join(slot, x, y, z, yaw = 0) {
    Object.assign(this.players[slot], PF, { on: 1, x, y, z, yaw, look: yaw, gy: y });
    return this.players[slot];
  }
  leave(slot) {
    Object.assign(this.players[slot], PF);
    Object.assign(this.balls[slot], BF);
  }
  /** hand somebody a ball. spec: { r, e, ex, lop, curve, grav, drag, kind, lvl } */
  give(slot, spec) {
    const b = this.balls[slot],
      p = this.players[slot],
      lent = lentBall(p, b);
    Object.assign(b, BF, spec, { mode: BALL.HAND });
    combine(p, fit(b));
    if (lent) putBack(p, b, lent); // what is lent stays lent, whatever ball it is
    b.skip = this.who[slot];
    return b;
  }
  /** something happened. Kept for this tick only: whoever draws or judges listens */
  emit(p, type, o) {
    this.events.push({ tick: this.tick, slot: p.slot, type, ...o });
  }
  /** keep a body out of walls and other people */
  pushOut(p, r) {
    for (let n = 0; n < 2; n++)
      for (const h of [0.62, 1.2]) {
        const q = this.phys.near(p.x, p.y + h, p.z, this.t, 'crew');
        if (q.d < r && abs(q.ny) < 0.75) {
          const l = hypot2(q.nx, q.nz) || 1;
          p.x += (q.nx / l) * (r - q.d);
          p.z += (q.nz / l) * (r - q.d);
        }
      }
    for (const o of this.players)
      if (o !== p && o.on && abs(o.y - p.y) < 1.2) {
        const dx = p.x - o.x,
          dz = p.z - o.z,
          l = hypot2(dx, dz);
        if (l < 0.6 && l > 1e-3) {
          p.x += (dx / l) * (0.6 - l) * 0.5;
          p.z += (dz / l) * (0.6 - l) * 0.5;
        }
      }
    if (this.clamp) this.clamp(p);
  }
  step(inputs) {
    const ev = this.events;
    ev.length = 0;
    for (const c of this.phys.clocks) c.step(this.players, this.t, TICK);
    for (const p of this.players) {
      if (!p.on) continue;
      let i = inputs[p.slot] || NIL;
      const b = this.balls[p.slot],
        was = i.b;
      movePlayer(this, p, legs(b, i), TICK);
      if (p.y < this.floorY) {
        [p.x, p.y, p.z] = this.respawn;
        p.vx = p.vy = p.vz = 0;
        p.mode = MOVE.GROUND;
        this.emit(p, 'respawn');
      }
      headroom(this, p);
      // hanging from an edge: no hand left to throw or to catch with
      if (holding(p)) i = { ...i, b: i.b & ~(BTN.THROW | BTN.CATCH) };
      if (this.also) this.also(this, p, i);
      // hands that hold the body up cannot let go of a ball yet: to them the button stays down, and the power stays as you left it
      const late = p.wind && handsBusy(p) && !(i.b & BTN.THROW);
      stepHands(this, p, b, late ? { ...i, b: i.b | BTN.THROW | BTN.LOCK } : i, TICK);
      stepSig(this, p, b, i);
      p.prev = was;
    }
    for (const b of this.balls) {
      const p = this.players[b.slot];
      if (b.mode === BALL.HAND) {
        const h = reachOf(p);
        b.x = h.x;
        b.y = h.y;
        b.z = h.z;
      }
      if (b.mode !== BALL.FLY && b.mode !== BALL.LOOSE) continue;
      b.t = this.t;
      stepBall(
        this.phys,
        b,
        TICK,
        (e) => {
          b.last = this.surfId(e.s);
          ev.push({ tick: this.tick, slot: b.slot, type: 'hit', e });
        },
        this,
        p,
      );
      if (b.wet) {
        ev.push({ tick: this.tick, slot: b.slot, type: 'wet' });
        if (this.sinks) b.mode = BALL.HELD; // online: the sea has it until the rules bring it back
      }
    }
    stepDogs(this, inputs);
    this.tick++;
  }
  save(o = new Float64Array(SIZE)) {
    let k = 0;
    o[k++] = this.tick;
    o[k++] = this.t0;
    for (const p of this.players) for (const f of PK) o[k++] = p[f];
    for (const b of this.balls) for (const f of BK) o[k++] = b[f];
    for (const d of this.dogs) for (const f of DK) o[k++] = d[f];
    return this.saveClocks(o);
  }
  load(o) {
    let k = 0;
    this.tick = o[k++];
    this.t0 = o[k++];
    for (const p of this.players) for (const f of PK) p[f] = o[k++];
    for (const b of this.balls) for (const f of BK) b[f] = o[k++];
    for (const d of this.dogs) for (const f of DK) d[f] = o[k++];
    this.loadClocks(o);
    this.events.length = 0;
  }
  /** the last numbers of the state: how late each thing that waits for people is, and how fast its time runs */
  saveClocks(o) {
    for (let i = 0, k = SIZE - 2 * CLOCKS; i < CLOCKS; i++) {
      const c = this.phys.clocks[i];
      o[k++] = c ? c.late : 0;
      o[k++] = c ? c.go : 1;
    }
    return o;
  }
  loadClocks(o) {
    this.phys.clocks.forEach((c, i) => {
      const k = SIZE - 2 * CLOCKS + 2 * i;
      c.set(o[k], o[k + 1], this.t0 + (this.tick - 1) / HZ);
    });
  }
  hash() {
    const w = new Uint32Array((this.scratch = this.save(this.scratch)).buffer);
    let h = 2166136261;
    for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w[i], 16777619);
    return h >>> 0;
  }
}
