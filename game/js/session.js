// Runs the simulation at a steady 60 ticks a second whatever the screen does, and gives the drawing smooth positions in between.
//
// LocalSession is one computer. An online session (net/) has the same face, so the game never needs to know which it has:
//   sim, slot            the simulation, and which player is you
//   advance(dt, inputs)  dt: seconds of play to add. inputs: Map or array of slot -> packed input for everybody run by this computer
//   view(slot)           { p, b, x, y, z, yaw, bx, by, bz }: p and b are the newest truth, the rest is smoothed for drawing
//                        leaps: goes up when they were put somewhere else at once (swap, respawn): nothing may slide or trail there
//   on(f)                f(event, confirmed) for each thing that happens. Offline everything is confirmed at once.
//                        Online: draw and sound on the first sight of an event (e.first), keep score only when confirmed. The same
//                        event comes again when it is confirmed, with the same e.key. If it turns out never to have happened:
//                        { type: 'undo', key, of: the event }. Online matches also send { type: 'rule', what, ... } (net/rules.js)
//   online               false here
import { TICK } from './sim/sim.js';
import { MAXP } from './sim/state.js';
import { angleDiff } from './sim/dmath.js';
/** bit mask for a ball jump (high half of the 32-bit jump mask, above the MAXP body bits) */
export const BALL_JUMP = 1 << MAXP;
/** did this event put somebody somewhere else at once? 1: the body, BALL_JUMP: the ball. A move that does so says where they were: px py pz */
export const jumpOf = (e) => (e.px !== undefined ? 1 | BALL_JUMP : e.type === 'respawn' ? 1 : 0);
export class LocalSession {
  constructor(sim, slot = 0) {
    Object.assign(this, { sim, slot, acc: 0, alpha: 0, online: false, ears: new Set(), views: [] });
    this.last = sim.save();
    this.jumps = sim.players.map(() => 0);
    this.leaps = sim.players.map(() => 0);
    this.old = sim.players.map((p, i) => ({ p: { ...p }, b: { ...sim.balls[i] } }));
    this.oldDogs = sim.dogs.map((d) => ({ ...d }));
    this.dogViews = sim.dogs.map(() => ({}));
  }
  on(f) {
    this.ears.add(f);
    return () => this.ears.delete(f);
  }
  /** forget the past after a jump in position, so nothing is drawn sliding there */
  cut(slot) {
    Object.assign(this.old[slot].p, this.sim.players[slot]);
    Object.assign(this.old[slot].b, this.sim.balls[slot]);
  }
  advance(dt, inputs) {
    this.acc += dt;
    let n = 0;
    while (this.acc >= TICK && n++ < 8) {
      this.acc -= TICK;
      for (const p of this.sim.players)
        if (p.on) {
          Object.assign(this.old[p.slot].p, p);
          Object.assign(this.old[p.slot].b, this.sim.balls[p.slot]);
        }
      this.sim.dogs.forEach((d, i) => d.on && Object.assign(this.oldDogs[i], d));
      this.sim.step(inputs);
      this.jumps.fill(0);
      for (const e of this.sim.events) {
        const j = jumpOf(e);
        this.jumps[e.slot] |= j;
        if (j) this.leaps[e.slot]++;
      }
      // listeners may change the simulation (offline only), so give them a copy of the list
      for (const e of [...this.sim.events]) {
        e.first = true;
        e.key = `${e.slot}:${e.type}:${e.tick}`;
        for (const f of this.ears) f(e, true);
      }
    }
    if (n > 8) this.acc = 0; // hopelessly behind: slow down rather than spiral
    this.alpha = Math.min(1, this.acc / TICK);
    return n;
  }
  /** where to draw a dog: { x, y, z, yaw } */
  dog(i) {
    const a = this.oldDogs[i],
      d = this.sim.dogs[i],
      k = a.on && Math.abs(d.x - a.x) + Math.abs(d.z - a.z) < 1 ? this.alpha : 1,
      v = this.dogViews[i];
    for (const q of ['x', 'y', 'z']) v[q] = a[q] + (d[q] - a[q]) * k;
    v.yaw = a.yaw + angleDiff(a.yaw, d.yaw) * k;
    return v;
  }
  view(slot) {
    const { p, b } = this.old[slot],
      P = this.sim.players[slot],
      B = this.sim.balls[slot],
      k = this.alpha,
      v = (this.views[slot] ||= {}),
      cut = this.jumps[slot],
      jump = cut & 1 || Math.abs(P.x - p.x) + Math.abs(P.y - p.y) + Math.abs(P.z - p.z) > 2,
      q = jump ? 1 : k,
      r = p.on && b.mode === B.mode && !(cut & BALL_JUMP) ? k : 1;
    v.p = P;
    v.b = B;
    v.yaw = P.yaw;
    v.leaps = this.leaps[slot];
    v.x = p.x + (P.x - p.x) * q;
    v.y = p.y + (P.y - p.y) * q;
    v.z = p.z + (P.z - p.z) * q;
    v.bx = b.x + (B.x - b.x) * r;
    v.by = b.y + (B.y - b.y) * r;
    v.bz = b.z + (B.z - b.z) * r;
    return v;
  }
}
