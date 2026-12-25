// The nonchalant bounce: Q sends the ball down, the ground sends it back, Q again. Walk while you do it.
// The ball is really bouncing, so cobbles, stairs, snow and a sharp turn all matter. Stop tapping and the hand simply takes it.
// k.st is 'dribble' while it lasts and k.dr holds the pattern. Mixed into Game.prototype by game.js, so `this` is the game.
import { THREE } from './render.js';
import { push, HAND, PACE, EASE, TURN, REACH, ARM, UP, EARLY } from './rhythm.js';
import { clamp, angleDiff } from './util.js';
import { storyOf, grow, EVERYDAY } from './bond.js';
import { DT } from './physics.js';
import { MOVE } from './sim/state.js';
import * as Snd from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const STROLL = 60; /* metres without it getting away: a quiet thing you two did */
export const Bouncing = {
  /** where the hand would like the ball: in front, on the right. T: that many seconds from now, if you keep doing what you do */
  bounceHand(k, T = 0) {
    const a = k.a,
      w = this.wish || { x: 0, z: 0 },
      go = T && Math.hypot(w.x, w.z) > 0.2,
      yaw = go ? a.yaw + angleDiff(a.yaw, Math.atan2(w.x, w.z)) * (1 - Math.exp(-TURN * T)) : a.yaw,
      s = Math.sin(yaw),
      c = Math.cos(yaw),
      e = (1 - Math.exp(-EASE * T)) / EASE,
      on = (v, u) => u * T + (v - u) * e;
    return V(
      a.pos.x + on(a.vel.x, w.x) + s * 0.36 - c * 0.24,
      (a.gy ?? a.pos.y) + HAND,
      a.pos.z + on(a.vel.z, w.z) + c * 0.36 + s * 0.24,
    );
  },
  bounceTap() {
    const k = this.me;
    if (k.st === 'dribble') return void (k.dr.want = EARLY);
    if (this.keys.ShiftLeft || !k.data) return;
    if (this.match || this.run || this.sneak || this.net || this.cine || !k.data || k.data.house) return;
    if (k.st !== 'hand' || k.join || k.pend || k.pk || this.charge >= 0 || this.editing) return;
    const p = k.ball.position,
      q = k.spec();
    /* from here on it is outside the simulation (BALL.HELD), and bounceBall moves it */
    k.st = 'dribble';
    k.sim = {
      ...q,
      x: p.x,
      y: p.y,
      z: p.z,
      vx: 0,
      vy: 0,
      vz: 0,
      wx: 0,
      wy: 0,
      wz: 0,
      t: this.phys.now,
      tt: 0,
      n: 0,
      wet: 0,
    };
    k.judge = null;
    k.a.hold = 0;
    k.tt = k.acc = 0;
    k.lastS = null;
    k.gap = null;
    k.how = { kind: 'stroll', n: 0 };
    k.saw = null;
    k.from = { x: p.x, y: p.y, z: p.z };
    k.dr = { m: 0, was: k.a.pos.clone(), n: 0, want: 0, hit: 0, back: q.e * 0.98, dip: 0, then: null };
    /* from a run you ease down to walking pace */
    if (this.wish) (this.wish.x *= PACE), (this.wish.z *= PACE);
    this.bouncePush(k);
  },
  /** its own physics while it lasts: the same steps the simulation takes */
  bounceBall(k, dt) {
    const s = k.sim;
    k.tt += dt;
    k.acc = Math.min(k.acc + dt, 0.2);
    while (k.acc >= DT && k.st === 'dribble') {
      k.acc -= DT;
      this.phys.step(s, DT, (e) => this.onHit(k, e));
    }
    k.ball.position.set(s.x, s.y, s.z);
    k.ball.spin(s, dt);
    if (k.crushed) return void this.crush(k);
    if (k.fell || this.drainCheck(k)) this.drainFall(k);
  },
  bouncePush(k) {
    const s = k.sim,
      D = k.dr,
      a = k.a;
    Object.assign(
      s,
      push(s, (T) => this.bounceHand(k, T), a.gy ?? a.pos.y, D.back),
    );
    delete s.T;
    D.n++;
    D.want = D.hit = 0;
    D.dip = 1;
    Snd.sfx.throw(0.12);
    this.fx.rumble(0.05, 0.14, 25);
    if (D.n % 10 === 0) this.fx.pop(V(s.x, s.y + 0.35, s.z), `${D.n} in a row`, 'mint');
  },
  /** the ground was touched, from onHit */
  bounceHit(k, e) {
    const D = k.dr;
    if (k.st !== 'dribble' || !D) return;
    if (++D.hit === 1) D.in = e.v;
    const s = storyOf(k.data);
    s.taps = (s.taps || 0) + 1;
    /* on the move it is worth more than on the spot */
    const p = k.a.pos,
      m = Math.min(4, Math.hypot(p.x - D.was.x, p.z - D.was.z));
    if (D.hit === 1) {
      D.m += m > 0.35 ? m : 0;
      D.was.copy(p);
      k.how.n = D.n;
      s.stroll = Math.max(s.stroll || 0, D.m);
      this.wishEvent(k.data, { type: 'walk', n: m > 0.35 || D.m > D.n * 0.5 ? D.n : 0, m: D.m });
      if (D.m >= STROLL)
        this.quiet(k.data, 'walk', `You walked ${Math.round(D.m)} metres with ${k.data.name}, and it never got away.`);
    }
    grow(k.data, { known: (m > 0.35 ? EVERYDAY.step : EVERYDAY.tap) / (1 + s.taps / 150) });
    s.rhythm = Math.max(s.rhythm || 0, D.n);
  },
  /** another key was pressed: take the ball first, then do that. Returns true if the key has to wait */
  bounceWait(e) {
    const k = this.me;
    if (k.st !== 'dribble' || !/^Act$|^Key[BCEGTJ]$|^Tab$/.test(e.code)) return false;
    k.dr.then = e;
    k.dr.want = 0;
    return true;
  },
  bounceStep(dt) {
    const k = this.me,
      D = k.dr;
    if (k.st !== 'dribble' || !D || !k.sim) return;
    const s = k.sim,
      a = k.a,
      h = this.bounceHand(k),
      /* an arm can swing across: near the hand is fine, and so is near the body. 1 is as far as it goes */
      off = Math.min(Math.hypot(s.x - h.x, s.z - h.z) / REACH, Math.hypot(s.x - a.pos.x, s.z - a.pos.z) / ARM);
    if (D.hit === 1 && !D.told && s.vy > 0) {
      /* the hand learns how lively the ground is */
      D.told = 1;
      D.back = clamp((s.vy + 0.15) / Math.max(1, D.in), 0.45, 0.95);
    }
    if (!D.hit) D.told = 0;
    D.want = Math.max(0, D.want - dt);
    D.dip = Math.max(0, D.dip - dt * 5);
    /* the palm rides on top of the ball when it is near, and waits for it when it isn't */
    const near = off < 1 && s.y > h.y - 0.35;
    const at = near ? V(s.x, s.y + s.r, s.z) : V(h.x, h.y + 0.05 - 0.16 * D.dip, h.z);
    a.job = {
      R: at,
      low: 0.12,
      lean: 0.1,
      t: 0.1,
      palm: [
        [0, -0.12, 1],
        [0, -1, -0.12],
      ],
    };
    if (k.p.mode !== MOVE.GROUND && k.p.mode !== MOVE.LAND && D.hit)
      return this.bounceLost(k); /* you jumped, or fell */
    if (D.hit > 1 || (D.hit && s.vy < 0 && s.y < h.y - 0.05 && off > 0.9) || k.tt > 60) return this.bounceLost(k);
    if (!D.hit || off > 1) return;
    if (D.want > 0 && !D.then && s.y > h.y - UP) return this.bouncePush(k);
    /* nobody tapped: the hand takes it on its way down */
    if (s.vy < 0 && s.y < h.y - 0.05) this.bounceTake(k);
  },
  bounceTake(k) {
    const e = k.dr.then;
    k.dr = null;
    k.a.job = null;
    this.pickUp(k, () => Snd.sfx.catch());
    this.persist();
    if (e) this.press(e);
  },
  bounceLost(k) {
    const n = k.dr.n;
    k.from = { x: k.a.pos.x, y: k.a.pos.y, z: k.a.pos.z };
    k.dr = null;
    k.a.job = null;
    k.st = 'loose';
    k.stuck = 0;
    k.tossed = false;
    this.persist();
    this.fx.pop(V(k.sim.x, k.sim.y + 0.3, k.sim.z), n > 9 ? `Got away after ${n}` : 'Got away');
  },
};
