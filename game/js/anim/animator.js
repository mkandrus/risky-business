// Moves one body. Looks at the simulation, never changes it.
//
//   const an = new Animator(makeBones(THREE), face, 'you')
//   an.update(dt, session.view(slot), ctx)      dt: seconds of play (0 or less: nothing happens)
//   an.ball                                     where to draw a ball that is in the hand, in the world
//
// ctx: { alpha       how far between the last two ticks the picture is, 0..1 (session.alpha)
//        ground(x, y, z), near(x, y, z)   the place: height of the ground, and the nearest wall { d, nx, ny, nz }
//        look        a point { x, y, z } to look at, or null
//        hold        a ball is in the hand       ready    a ball is in the air and this person is after it
//        reach       the ball is worth reaching for       sad 0..1, crouch metres, mood, spin radians }
//
// How a frame is made:
//   1  read the situation          2  the pose it asks for: legs and trunk (base), then what the arms are doing (action)
//   3  if the situation changed, keep the old pose and speed and let the difference die away ("inertialisation": no crossfades,
//      so nothing ever goes to mush, and nothing ever pops)
//   4  weight on top: lean, recoil, breath, look      5  feet on the ground, hands on things, loose cloth
import { define, T } from '../tuning.js';
import { MOVE, BALL } from '../sim/state.js';
import { TICK } from '../sim/sim.js';
import { handOf, smallOf } from '../sim/throw.js';
import { SIGS } from '../sim/signature.js';
import { Fit, writeMirrored } from './fit.js';
import { C, NC, GROUP, STAND, layer, mixPose, mirrorTo, addPose, mask } from './pose.js';
import * as L from './poses.js';
import { SIGNATURES, SMALL, USUAL } from './signatures.js';
import { OWN } from './tot.js';
import { gaitAt, bodyAt, swingAt } from './gait.js';
import { Feet, PLANT, SWING } from './feet.js';
import { Rig, BONE, BODY, measure } from './rig.js';
import { Loose } from './loose.js';
import { Clear, WEAR } from './clear.js';
import {
  RAD,
  TAU,
  v3,
  q4,
  set,
  sub,
  cpy,
  add,
  clamp,
  lerp,
  ease,
  bump,
  damp,
  wrap,
  drift,
  len,
  dot,
  dist,
  qaxis,
  qmul,
  qrot,
  Springs,
} from './math.js';
define('anim', 'Animation', {
  step: [1, 0.6, 1.5, 'Length of a stride'],
  bounce: [1, 0, 2, 'Bounce'],
  sway: [1, 0, 2.5, 'Hip sway'],
  arms: [1, 0, 2, 'Arm swing'],
  lean: [1, 0, 2.5, 'Lean into speed and turns'],
  weight: [1, 0, 2.5, 'Weight: recoil and landings'],
  settle: [1, 0.4, 2.5, 'How quickly poses settle'],
  loose: [1, 0.3, 2, 'Looseness of cloth and hair'],
  look: [1, 0, 1.4, 'Turning the head to look'],
  fidget: [1, 0, 3, 'Fidgeting while waiting'],
});
const { hips: H, chest: B, head: K } = C;
/** how fast each part gets over the past, compared with the hips: arms trail, hands trail more, that is overlap */
const PACE = { hips: 1, chest: 0.92, head: 0.8, L: 0.86, R: 0.9, footL: 1.15, footR: 1.15 };
const RATE = Float64Array.from(GROUP, (g) => PACE[g]);
for (const n of ['L', 'R']) for (const k of ['wrist', 'side', 'curl', 'point', 'thumb']) RATE[C[n][k]] *= 0.8;
const A = new Float64Array(NC),
  A2 = new Float64Array(NC),
  a = v3(),
  b = v3(),
  c = v3(),
  qa = q4(),
  qb = q4(),
  out = v3();
/** what a pose says about hips and feet in centimetres */
const LEGWORK = [H.left, H.up, H.fwd, ...[C.footL, C.footR].flatMap((F) => [F.fwd, F.out, F.up])];
const HANDS_ONLY = new Float64Array(NC);
for (const k of ['curl', 'point', 'thumb']) HANDS_ONLY[C.R[k]] = 1;
const HIPS_CHEST = mask({ hips: 1, chest: 1 }),
  NOFEET = mask({ all: 1, footL: 0, footR: 0 }),
  /** a landing on the run: the legs are busy */
  RUNLAND = mask({ hips: 0.75, chest: 0.6, head: 0.3, L: 0.5, R: 0.5 }),
  BRAKING = mask({ hips: 0.8, chest: 0.5, L: 0.35, R: 0.35 }),
  WINDING = mask({ L: 1, R: 1, chest: 1, head: 1 }),
  LOW = mask({ hips: 1, chest: 1, footL: 1, footR: 1, L: 0.3, R: 0.3 });
/** climbing: height of the hips over the edge, cm, by how far along */
const CLIMB = (u) => (u < 0.45 ? lerp(-86, 24, ease(0, 0.45, u)) : lerp(24, 52, ease(0.45, 0.8, u)));
const flat = (x, y) => y,
  ASK = {}; // a player, for the simulation's own sum of where the ball leaves
const angle = (a, b) => Math.acos(clamp(dot(a, b) / (len(a) * len(b) || 1), -1, 1)),
  /** the direction k of the way round from a to b, one long */
  swing = (o, a, b, k) => {
    const g = angle(a, b),
      n = Math.sin(g) || 1,
      p = (g < 0.02 ? 1 - k : Math.sin((1 - k) * g) / n) / (len(a) || 1),
      q = (g < 0.02 ? k : Math.sin(k * g) / n) / (len(b) || 1);
    return set(o, a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q);
  };
const within = (w, t) => !w || (t > w[0] && t < w[1]);
const LAY = [0.3, 0.46]; // nearer to the place it rests on than this a hand is laid down there, further than that it is not, metres
const NEAR = 0.7, // nearer to its own shoulder than this no hand is sent, in lengths of the arm
  BESIDE = [0.05, 0.16]; // a baby's hand: so far above and ahead of the shoulder, metres
export class Animator {
  /** who: one of the ways to move in poses.js STYLES, or somebody who has one */
  constructor(bones, face = null, who = 'springy') {
    this.bones = bones.list || bones;
    this.face3 = face;
    this.fit = new Fit();
    this.rig = new Rig();
    this.feet = new Feet();
    this.loose = new Loose();
    this.t = Math.random() * 60;
    this.suit({ moves: who });
    this.S = { bounce: 1, sway: 1, arms: 1, twist: 1 };
    // the pose asked for, the pose shown (before and after what is added on top), and how fast it moves
    this.want = Float64Array.from(STAND);
    this.last = Float64Array.from(STAND);
    this.pose = Float64Array.from(STAND);
    this.vel = new Float64Array(NC);
    this.off = new Float64Array(NC);
    this.offv = new Float64Array(NC);
    this.old = Float64Array.from(STAND);
    this.cutting = 0;
    this.hz = 3.5;
    this.key = '';
    this.g = gaitAt({}, 1);
    this.gv = 0;
    // springs. lean: forward, left. body: hips left up fwd (cm), chest bend turn lean. head: turn, down. hands: where they reach (m)
    this.sLean = new Springs(2, 2.1, 0.62);
    this.sBody = new Springs(6, 2.6, 0.5);
    this.sHead = new Springs(2, 2.7, 0.92);
    this.sHand = new Springs(6, 6, 1);
    this.held = v3(); // the throwing hand, from the head
    this.sArm = new Springs(6, 4, 0.55); // knocks: right fwd, out, elbow, left fwd, out, elbow
    this.m = {
      ground: flat,
      want: [0, 1].map(() => ({ out: 0.1, up: 0, fwd: 0, heel: 0, turn: 0 })),
      g: this.g,
      hip: 0,
      body: this.rig.body,
      ox: 0,
      oz: 0,
      dx: 0,
      dz: 1,
    };
    this.feet.landed = (f) => {
      this.steps++;
      this.onstep?.(f, this.speed);
    };
    this.steps = 0;
    this.ball = v3();
    this.dt_ = 0;
    this.headK = 1; // size of the head, against the body
    this.clear = new Clear();
    this.easy = 0; // 0..1: the ball coming is an easy one
    this.reachT = 0; // seconds the hands have been out
    this.soon = 0; // 0..1: how near in time the ball is
    this.lost = 9; // seconds since a ball got past
    this.from = 0; // where the last ball came from
    this.had = { x: 0, y: 0, z: 0 }; // the ball in the hand, to look at
    this.rel = v3(); // where the ball must leave from, in the world
    this.drop = 0;
    this.x = this.y = this.z = this.face = 0;
    this.fresh = true;
    this.speed = 0;
    this.act = null; // what the arms are doing: { kind, t, ... }
    this.sinceAct = 9;
    this.idle = { i: 0, t: 3, side: 1 };
    this.toss = { t: -1, wait: 2, h: 0 };
    this.habit = null;
    this.nextHabit = 4 + Math.random() * 6;
    this.air = { t: 0, v0: 5, leap: false, flip: false };
    this.landing = { t: 9, k: 0 };
    this.blink = 2;
    this.got = null;
    this.bo = v3(); // the ball is still on its way into the hand: this far
    this.seen = v3(0, 1.5, 4);
    this.wasMode = 0;
    this.pv = v3();
    this.p0 = v3();
    this.rv = v3();
    this.hipTurn = 0;
    this.reachW = 0;
    this.turnBack = new Springs(1, 3.4, 1);
    this.yawA = 0;
    this.yawB = 0;
    this.carry = 1; // which hand has the ball: 1 right, 0 left
    this.sig = this.usual = null; // a throw of their own, if the next one is that
    this.gl = v3();
    this.gr = v3();
    this.wl = this.wr = 0;
    this.on = ['hip', 'hip']; // what each hand rests on, and how much
    this.onW = [0, 0];
    this.shift = v3(); // the hips, for a catch at full stretch
    this.hung = [0, 0]; // the whole body, up and ahead, so that both hands are on the edge it hangs from
  }
  /** moves: how they move (STYLES). size: their height over that of the body the motions were made for. left: throws with the left hand */
  /** heights that go with the shoulders of this body */
  high(y) {
    return y - 1.36 + this.rig.body.shoulder;
  }
  /** rest: where their bones are at rest, [x, y, z] in the order of BONES, for somebody who does not have the shared lengths */
  suit({ moves, size, left, head, rest }) {
    if (rest) {
      this.rig = new Rig(measure(rest));
      this.m.body = this.rig.body;
      this.fresh = true;
    }

    if (moves !== undefined) {
      moves = L.WAYS[moves] || moves;
      this.who = L.STYLES[moves] ? moves : 'springy';
      this.style = { ...L.STYLES[this.who] };
      this.own = OWN[this.who]; // whatever they do entirely their own way
    }
    if (size !== undefined && size !== this.fit.size) (this.fit.size = size), (this.fresh = true);
    if (left !== undefined && !!left !== this.fit.left) (this.fit.left = !!left), (this.fresh = true);
    if (head !== undefined) this.headK = head;
    this.rig.nod = this.headK > 1.2 ? 0.24 : 9;
    // arms that do not get round their own head leave it alone
    const g = this.rig.arms[0];
    this.stubby = g.l1 + g.l2 < 0.22 * this.headK;
  }
  /** for sheets and tests: the next throw is this signature throw (an id), whatever the simulation says. null: ask the simulation again */
  ready(id) {
    this.told = (id && SIGNATURES[id]) || null;
  }
  /** where the body is, in the world. x, y, z, face and ball are in the body's own measure (fit.js) */
  place(o) {
    const S = this.fit.size,
      m = this.fit.m;
    o.x = this.x * S * m;
    o.y = this.y * S;
    o.z = this.z * S;
    o.face = this.face * m;
    o.speed = this.speed * S;
    o.bx = this.ball[0] * S * m;
    o.by = this.ball[1] * S;
    o.bz = this.ball[2] * S;
    return o;
  }
  /** turned this way at once, in the world */
  turnTo(yaw) {
    this.face = this.yawA = this.yawB = yaw * this.fit.m;
  }
  /** something else now. Whatever the body was doing carries on into it. hz: how quickly the old is forgotten */
  cut(key, hz) {
    this.key1 = key;
    this.hz1 = hz;
  }
  /** once legs and arms have both had their say */
  settle() {
    const key = this.key1 + '|' + this.shown;
    if (key !== this.key) {
      this.key = key;
      this.cutting = 1;
      this.hz = this.hz1;
    }
  }
  // ---- things that happen --------------------------------------------------------------------------------------------------
  /** the arm goes. time: seconds until the ball leaves. After that the animator counts by itself, or follows p.thr */
  throwNow(time, power, back, lob) {
    this.act = {
      kind: 'throw',
      sig: this.act?.kind === 'wind' ? this.act.sig : this.usual,
      t: -time,
      lead: Math.max(time, 1e-3),
      power: clamp(power),
      back: !!back,
      lob: !!lob && !back,
    };
    this.habit = null;
    this.toss.t = -1;
    this.relT = 0;
    this.got = null;
  }
  /** hands closed on the ball at world point (x, y, z), flying at v */
  caught(vx, vy, vz, x, y, z, q = 0.7) {
    if (this.fresh) return;
    if (!this.fit.plain) {
      const k = 1 / this.fit.size,
        m = k * this.fit.m;
      vx *= m;
      vy *= k;
      vz *= k;
      x *= m;
      y *= k;
      z *= k;
    }
    const s = Math.sin(this.face),
      k = Math.cos(this.face),
      sp = Math.hypot(vx, vy, vz),
      dx = x - this.x,
      dz = z - this.z,
      bx = dx * k - dz * s,
      bz = dx * s + dz * k,
      by = y - this.y,
      lx = vx * k - vz * s,
      lz = vx * s + vz * k;
    const r = this.reaching;
    this.act = null;
    this.got = {
      t: 0,
      p: [bx, by, bz],
      v: [lx / (sp || 1), vy / (sp || 1), lz / (sp || 1)],
      give: clamp(sp * 0.028, 0.03, 0.34),
      far: this.reachFar(bx, by, bz), // 0: easy. 1: everything it had
      fast: clamp((sp - 5) / 9),
      left: r ? r.left : bx > 0.2,
      two: r ? r.two : Math.abs(bx) < 0.28 && bz > 0,
      low: by < 0.6,
    };
    const g_ = this.got,
      up = this.high(1.2);
    g_.easy =
      (1 - ease(0.05, 0.4, g_.far)) *
      (1 - ease(0.1, 0.5, g_.fast)) *
      ease(0.6, 0.85, by / up) *
      (1 - ease(1.2, 1.4, by / up));
    if (bz < 0.02 || this.m.go) g_.easy = 0;
    // 0 clean. 1 perfect: held a beat longer. -1 snatched: only just
    g_.good = q >= 1 ? 1 : q < 0.4 ? -1 : 0;
    this.from = Math.atan2(-lx, -lz);
    this.lost = 9;
    this.gotNew = true;
    this.habit = null;
    this.carry = this.got.left && !this.got.two ? 0 : 1;
    const w = T.anim.weight * clamp(sp / 12, 0.15, 1.3);
    // the ball pushes: hips after it, chest folds round it
    this.sBody.kick(0, clamp(lx, -14, 14) * 9 * w);
    this.sBody.kick(1, -44 * w);
    this.sBody.kick(2, (lz / (sp || 1)) * 105 * w);
    this.sBody.kick(3, (lz < 0 ? 85 : 60) * w);
    this.sBody.kick(4, (this.got.left ? 90 : -90) * w * (this.got.two ? 0.2 : 1) * (lz < 0 ? 1 : -1));
  }
  /** hands closed on nothing. early: before it came, otherwise it had gone */
  whiffed(early) {
    if (this.act && this.act.kind !== 'fumble') return;
    this.act = { kind: 'whiff', t: 0, early };
    this.jolt(early ? 0.5 : 0.8);
  }
  fumbled() {
    this.act = { kind: 'fumble', t: 0 };
    this.got = null;
  }
  emote(name, secs) {
    if (!L.EMOTES[name]) name = 'pump';
    if (this.act && this.act.kind !== 'emote') return false;
    const own = this.own?.EMOTES[name];
    if (own) secs = own.clip.end;
    this.act = { kind: 'emote', name, t: 0, secs, wait: this.got && this.got.t < 0.35 ? 0.35 - this.got.t : 0 };
    this.habit = null;
    return true;
  }
  feeling(name) {
    return this.own?.EMOTES[name] || L.EMOTES[name];
  }
  /** knock the right (or left) arm about: a press that missed, a slap */
  knock(up, fwd, left) {
    const o = left ? 3 : 0;
    this.sArm.kick(o, fwd * 130);
    this.sArm.kick(o + 1, up * 30);
    this.sArm.kick(o + 2, up * -160);
  }
  jolt(k) {
    this.sBody.kick(1, -60 * k);
    this.sBody.kick(3, 130 * k);
  }
  /** forget the past: somebody was put somewhere else */
  reset() {
    this.fresh = true;
  }
  /** a throw that goes round: how far round, in radians. Before it is let go, and after */
  twirl(dt) {
    const q = this.act,
      W = this.now === 'stand' && (q?.kind === 'wind' || q?.kind === 'throw') && q.sig?.twirl;
    if (!W) return 0;
    if (q.kind === 'wind') return (this.round = -W.wound * RAD * ease(0, W.wind, q.t + dt));
    const t = q.t + dt;
    if (t < 0) return (this.round || 0) * (1 - ease(-q.lead, 0, t));
    const u = 1 - clamp(t / W.time);
    return W.on * RAD * (1 - u * u);
  }
  // ---- every frame ---------------------------------------------------------------------------------------------------------
  update(dt, view, ctx) {
    if (!(dt > 0)) return;
    this.real = view.p;
    if (!this.fit.plain) {
      view = this.fit.view(view);
      ctx = this.fit.context(ctx);
    }
    if (view.b.r) this.rig.ballR = view.b.r;
    this.ctx_ = ctx;
    dt = Math.min(dt, 0.1);
    this.t += dt;
    const p = view.p;
    this.read(dt, view, ctx);
    const o = this.want;
    this.base(o, dt, p, ctx);
    this.action(o, dt, view, ctx);
    this.settle();
    this.blend(dt);
    this.weight(dt, p, ctx);
    this.stand(dt, p, ctx);
    this.hands(dt, view, ctx);
    this.loose.update(dt, this.rig, this.x, this.y, this.z, this.face, T.anim.loose);
    if (this.fit.left) writeMirrored(this.rig, this.bones);
    else this.rig.write(this.bones);
    this.carryBall(dt, ctx);
    this.feel(dt, p, ctx);
  }
  read(dt, view, ctx) {
    const p = view.p,
      m = this.m;
    if (this.fresh || Math.hypot(view.x - this.x, view.z - this.z) > 1.2 + 25 * dt || Math.abs(view.y - this.y) > 2.5) {
      this.fresh = false;
      this.clear.forget();
      this.feet.first = true;
      this.loose.reset();
      this.yawA = this.yawB = this.face = p.yaw;
      this.turnBack.snap(0, 0);
      this.speed = this.gv = 0;
      set(this.rv, p.vx, 0, p.vz);
      set(this.pv, 0, 0, 0);
      set(this.p0, view.x, view.y, view.z);
      this.off.fill(0);
      this.offv.fill(0);
      this.vel.fill(0);
      this.key = '';
      this.cutting = 0;
      this.starting = true;
      this.hipTurn = 0;
      this.drop = 0;
      this.wl = this.wr = this.reachW = 0;
      for (const s of [this.sLean, this.sBody, this.sArm]) for (let i = 0; i < s.n; i++) s.snap(i, 0);
      this.wasMode = p.mode;
    }
    this.x = view.x;
    this.y = view.y;
    this.z = view.z;
    // the simulation turns people in ticks; draw it smoothly
    if (p.yaw !== this.yawB) {
      this.yawA = this.yawB;
      this.yawB = p.yaw;
    }
    const backing = (p.wind && p.back) || (this.act?.kind === 'throw' && this.act.back && this.act.t < 0.42),
      tb = this.turnBack.to(0, backing ? Math.PI : 0, dt, backing ? 3.6 : 2.4),
      tw = this.twirl(dt),
      yaw = this.yawB + tb + (ctx.spin || 0) + tw,
      was = this.face,
      d = wrap(yaw - this.face);
    this.face = wrap(this.face + d * (1 - Math.exp(-(ctx.spin || tw ? 200 : 38) * dt)));
    m.spin = wrap(this.face - was) / dt;
    // how it really moves, from where it is drawn
    const vx = (view.x - this.p0[0]) / dt,
      vz = (view.z - this.p0[2]) / dt;
    set(this.p0, view.x, view.y, view.z);
    this.pv[0] = damp(this.pv[0], vx, 34, dt);
    this.pv[2] = damp(this.pv[2], vz, 34, dt);
    const sp = Math.hypot(this.pv[0], this.pv[2]);
    this.speed = sp;
    // changes of speed are what a body feels
    const s = Math.sin(this.face),
      k = Math.cos(this.face),
      ax = p.vx - this.rv[0],
      az = p.vz - this.rv[2],
      al = clamp(ax * k - az * s, -9, 9),
      af = clamp(ax * s + az * k, -9, 9),
      fwd = this.pv[0] * s + this.pv[2] * k;
    set(this.rv, p.vx, 0, p.vz);
    if (p.mode !== MOVE.AIR) {
      const w = T.anim.lean;
      this.sLean.kick(0, af * 34 * w * (af * fwd < 0 ? 0.8 : 1));
      this.sLean.kick(1, al * 26 * w);
      // stopping: the hips carry on for a moment
      if (af * fwd < 0) {
        this.sBody.kick(2, -af * 9 * T.anim.weight);
        this.brake = clamp((this.brake || 0) + Math.abs(af) * 0.26);
      }
    }
    // ---- where the hips point against the shoulders, going sideways or backwards ----
    m.x = this.x;
    m.y = this.y;
    m.z = this.z;
    m.face = this.face;
    m.vx = this.pv[0];
    m.vz = this.pv[2];
    m.vy = p.vy;
    // pulling up: the feet stop first and the body comes to rest over them
    const sv = Math.hypot(p.vx, p.vz);
    if (Math.abs(sv - (this.sv || 0)) > 1e-4) this.slowing = sv < this.sv;
    this.sv = sv;
    const pull = this.slowing && (this.brake || 0) > 0.25 && sv < 1.1;
    m.go = !pull && (this.feet.on ? sp > 0.16 : sp > 0.3);
    if (sp > 0.12) {
      m.dx = this.pv[0] / sp;
      m.dz = this.pv[2] / sp;
    }
    const way = wrap(Math.atan2(m.dx, m.dz) - this.face);
    this.wayT = Math.abs(way) > 1.95 && sp > 0.4 ? (this.wayT || 0) + dt : 0;
    if (!m.go) {
      m.back = false;
      this.hipTurn = damp(this.hipTurn, 0, 9, dt);
    } else {
      if (this.wayT > 0.1) m.back = true;
      else if (Math.abs(way) < 1.6) m.back = false;
      const to = m.back ? wrap(way - Math.PI) : way;
      this.hipTurn = damp(this.hipTurn, clamp(to, -1.25, 1.25) * 0.78, 11, dt);
    }
    m.hip = this.hipTurn;
    m.speed = sp;
    m.lead = al;
    const side = Math.abs(Math.sin(way - m.hip)),
      gv = m.back ? Math.min(sp, 4.5) : sp;
    // the stride goes ahead of a body that is speeding up
    this.gv = damp(
      this.gv,
      Math.max(gv, Math.min(Math.hypot(p.vx, p.vz) * 1.1, m.back ? 4.5 : 99)),
      this.feet.on ? 22 : 60,
      dt,
    );
    const pace = Math.max(Math.min(this.gv, sp * 1.15), sp, 0.12);
    m.ux = this.pv[0] / pace;
    m.uz = this.pv[2] / pace;
    gaitAt(this.g, Math.max(this.own ? Math.min(this.gv, this.own.pace) : this.gv, 0.45));
    // short steps are for walking and running. Flat out nobody can afford them
    const own = lerp(this.style.stride, 1, 0.5 * ease(2, 3, this.g.k)),
      st = T.anim.step * own * this.rig.body.leg * (m.back ? 0.72 : 1) * (1 - 0.25 * side);
    if (st !== 1) this.rescale(st);
    if (this.style.lift) this.g.raise(lerp(1, this.style.lift, ease(0.3, 1.3, this.g.k)));
    this.g.wide = Math.max(0.012, this.g.wide + (this.style.wide || 0));
    // short legs at this speed: longer leaps, not legs in a blur
    const leap = this.own ? this.gv / this.g.stride / this.own.strides : 1 + 0.42 * ease(9.5, 17, this.gv);
    if (leap > 1) this.g.leap(leap);
    if (this.own) this.own.steps(this.g, this.rig.body.leg, Math.max(1, leap), this.gv);
    m.ground = ctx.ground || flat;
    m.slopes = !!ctx.ground;
    m.quick = 0;
    this.modeOf(dt, p);
    this.feet.begin(dt, m);
  }
  rescale(k) {
    const g = this.g;
    g.stride *= k;
    g.lead *= k;
    for (let i = 0; i < 6; i++) {
      g.swing[i][1] *= k;
      g.slope[i][1] *= k;
    }
  }
  /** what kind of moment this is */
  modeOf(dt, p) {
    const m = this.m,
      M = p.mode,
      was = this.wasMode,
      A_ = this.air;
    m.free = false;
    m.push = 0;
    m.floor = false;
    m.follow = 17;
    this.landing.t += dt;
    let base = m.go ? 'go' : 'stand';
    if (M === MOVE.AIR) {
      if (was !== M) {
        // which leg pushes: the one on the ground, or the one further back
        const f = this.feet,
          back = (q) => (q.p[0] - this.x) * m.dx + (q.p[2] - this.z) * m.dz;
        A_.t = 0;
        A_.v0 = Math.max(p.vy, 3);
        A_.leap = this.speed > 2.2;
        A_.wall = was === MOVE.WALLRUN;
        A_.flip =
          f.L.st === PLANT && f.R.st !== PLANT
            ? true
            : f.R.st === PLANT && f.L.st !== PLANT
              ? false
              : back(f.L) < back(f.R);
        A_.jumped = p.vy > 1;
        this.sLean.kick(0, -20);
      }
      A_.t += dt;
      base = 'air';
      m.free = true;
      m.push = A_.jumped && A_.t < 0.12 ? 1 : 0;
      m.follow = A_.t < 0.2 ? 14 : 20;
    } else if (M === MOVE.SLIDE) {
      base = this.speed > 1.6 ? 'slide' : 'duck';
      if (base === 'slide') {
        m.free = m.floor = true;
        m.follow = 15;
      }
    } else if (M === MOVE.WALLRUN) {
      base = 'wall';
      m.free = true;
      m.follow = 24;
    } else if (M === MOVE.VAULT) {
      base = 'vault';
      m.free = true;
    } else if (M === MOVE.MANTLE) {
      base = 'mantle';
      m.free = true;
    } else if (M === MOVE.HANG) {
      base = 'hang';
      m.free = true;
    } else if (M === MOVE.ROLL) {
      base = 'roll';
      m.free = true;
      m.follow = 30;
    }
    if (was === MOVE.AIR && M !== MOVE.AIR && M !== MOVE.WALLRUN && M !== MOVE.HANG && M !== MOVE.MANTLE) {
      const L_ = this.landing;
      L_.t = 0;
      L_.v = Math.max(p.fall || 0, 0);
      L_.k = clamp((L_.v - 1) / 6, 0.12, 1);
      L_.hard = clamp((L_.v - 9) / 4);
      if (this.own && L_.hard > 0.3) (L_.hard = 0), this.emote('bail');
      if (m.go) this.landRunning();
    }
    if (M !== was) {
      this.modeAt = 0;
      if (was === MOVE.ROLL)
        for (const i of [H.tilt, K.down, C.footL.heel, C.footR.heel]) if (this.last[i] > 180) this.last[i] -= 360;
      if (was === MOVE.ROLL) for (const f of this.feet.both) if (f.pitch > 180) f.pitch -= 360;
    }
    this.modeAt = (this.modeAt || 0) + dt;
    this.wasMode = M;
    this.now = base;
  }
  /** touching down on the run: the front foot takes it, the other goes on through */
  landRunning() {
    const f = this.feet,
      m = this.m,
      on = (q) => (q.p[0] - m.x) * m.dx + (q.p[2] - m.z) * m.dz,
      front = on(f.L) > on(f.R) ? f.L : f.R;
    f.phase = front.off + 0.02;
    f.on = true;
  }
  // ---- 2: legs and trunk ---------------------------------------------------------------------------------------------------
  base(o, dt, p, ctx) {
    const m = this.m,
      S = this.S,
      s = this.style,
      X = T.anim,
      n = this.now,
      act = this.act;
    S.bounce = s.bounce * X.bounce;
    S.sway = s.sway * X.sway;
    S.twist = s.twist;
    S.arms = s.arms * X.arms * (m.back ? 0.45 : 1);
    const free = act || this.got || ctx.crouch > 0.03;
    if (n === 'go' || n === 'duck') {
      bodyAt(o, this.g, this.feet.phase, S, 1);
      if (n === 'duck' && !m.go) o.set(L.DUCK);
      else if (n === 'duck') layer(o, L.DUCK, 0.85, HIPS_CHEST);
      if (m.back) {
        o[B.bend] += 7;
        o[H.tilt] += 3;
        o[H.up] -= 2;
      }
      o[B.bend] += s.slouch * 0.6;
      o[H.up] -= s.low || 0;
      o[H.tilt] += (s.tilt || 0) * ease(0.2, 1.2, this.g.k);
      for (const P of [C.L, C.R]) {
        o[P.out] += s.out || 0;
        o[P.elbow] = Math.max(6, o[P.elbow] + (s.elbow || 0) * (1 - 0.6 * ease(0.4, 1.4, this.g.k))); // runners all bend them
        if (s.hang) o[P.elbow] = lerp(o[P.elbow], 16, s.hang); // nearly all
      }
      const own = L.RUNS[this.who],
        run = own && !m.back ? ease(0.3, 1.3, this.g.k) : 0;
      if (run) for (let i = 0; i < NC; i++) o[i] += own[i] * run;
      if (s.back && this.g.k < 0.6) layer(o, L.IDLES.guard[0], 0.9, L.ARMS);
      if (ctx.hold) {
        // the hand with the ball swings less, and rides higher
        const k = 1 - ease(0.35, 1.2, this.g.k);
        A.set(o);
        for (let i = 0; i < NC; i++) if (L.ARM_R[i]) A[i] = L.HOLD_POSE[i];
        A[C.R.fwd] += (o[C.R.fwd] - 3) * 0.55;
        A[C.R.elbow] += (o[C.R.elbow] - 22) * 0.4 - 6;
        layer(o, A, 0.85 * k, L.ARM_R);
      }
      this.own?.go(o, this, ease(0.15, 1.1, this.speed), ctx.hold);
      if (ctx.ready && !m.back) {
        // running with one eye on the ball: up on the toes, arms quieter
        o[H.up] -= 1.5;
        for (const h of [C.L, C.R]) {
          o[h.fwd] = lerp(o[h.fwd], 12, 0.3);
          o[h.out] += 5;
        }
      }
      this.cut(n + (ctx.hold ? 'h' : ''), act ? 5 : 3.4);
    } else if (n === 'stand') {
      this.wait(o, dt, ctx, free);
      this.own?.sway(o, this, dt, free || ctx.hold);
    } else if (n === 'air') this.flying(o, p);
    else if (n === 'slide') {
      if (this.own) this.own.slide(o, this.t);
      else o.set(L.SLIDE);
      const w = clamp(this.speed / 6);
      o[H.up] += drift(this.t * 21, 3) * 0.6 * w;
      o[H.lean] += clamp(m.spin * 5, -10, 10);
      o[C.footL.up] += drift(this.t * 17, 1) * 0.8 * w;
      this.cut('slide', 4.6);
    } else if (n === 'wall') this.wallRun(o, p, ctx);
    else if (n === 'vault' || n === 'mantle' || n === 'roll') {
      const u = clamp(this.modeU(p));
      if (n === 'vault') this.vaulting(o, p, u);
      else if (n === 'mantle') L.MANTLE.sample(o, u);
      else (this.own?.ROLL || L.ROLL).sample(o, u);
      if (n !== 'roll') {
        // the hips are where the edge needs them, however the simulation gets from start to end
        const e = this.edge(p, ctx, 0),
          high = (e[1] - this.y) * 100 - 92,
          k = n === 'vault' ? bump(0.04, 0.3, 0.6, 0.95, u) : ease(0, 0.12, u) * (1 - ease(0.72, 1, u)),
          want = n === 'vault' ? Math.max(o[H.up], high + 34) : high + CLIMB(u);
        const was = o[H.up];
        o[H.up] = lerp(was, clamp(want, -62, 55), k);
        // and the knees stay under them
        o[C.footL.up] += o[H.up] - was;
        o[C.footR.up] += o[H.up] - was;
      }
      this.cut(n, n === 'roll' ? 6.5 : 5);
    } else if (n === 'hang') {
      o.set(L.HANG);
      const q = this.t * 2.1;
      o[H.left] += Math.sin(q) * 1.4;
      o[H.lean] += Math.sin(q - 0.4) * 2;
      o[C.footR.fwd] += Math.sin(q - 0.9) * 2;
      this.cut('hang', 4.5);
    }
    // ---- pulling up: weight back over the heels, the front foot takes it ----
    this.brake = (this.brake || 0) * Math.exp((-dt * Math.LN2) / (n === 'stand' ? 0.15 : 0.12));
    if (this.brake > 0.02 && n === 'stand') {
      if (!this.braking) {
        const f = this.feet,
          on = (q) => (q.p[0] - m.x) * Math.sin(this.face) + (q.p[2] - m.z) * Math.cos(this.face);
        this.braking = on(f.L) > on(f.R) ? 1 : -1;
      }
      if (this.braking > 0) A.set(L.BRAKE);
      else mirrorTo(A, L.BRAKE);
      if (ctx.hold) layer(A, o, 0.7, L.ARM_R);
      layer(o, A, ease(0, 0.75, this.brake));
    } else if (this.brake > 0.02 && n === 'go' && !m.back) {
      this.braking = 0;
      layer(o, L.BRAKE, ease(0, 0.9, this.brake) * 0.8, BRAKING);
    } else this.braking = 0;
    // ---- landings: sink, then come back up ----
    const q = this.landing;
    if (q.t < 0.9 && !m.free) {
      const deep = q.k * T.anim.weight,
        long = 0.26 + 0.2 * q.k + 0.36 * q.hard,
        w = ease(0, 0.06 + 0.02 * q.k, q.t) * (1 - ease(0.1 + 0.12 * q.hard, long, q.t));
      if (w > 0) {
        mixPose(A, L.LANDED, L.LANDED_HARD, q.hard);
        const k = Math.min(1.15, deep * w * (m.go ? 0.75 : 1));
        layer(o, A, k, m.go ? RUNLAND : q.t < 0.2 || q.hard ? null : NOFEET);
      }
    }
    if (ctx.crouch > 0.02)
      layer(o, L.CROUCH, clamp(ctx.crouch / 0.42), LOW), layer(o, L.CROUCH, clamp(ctx.crouch / 0.42) * 0.85, L.ARM_R);
    if (ctx.sad > 0.01 && !this.own) {
      // the air has gone out of them
      addPose(o, L.EMOTES.bail.clip.keys[6][1], clamp(ctx.sad) * 0.85, STAND);
      if (this.who === 'guard') {
        o[H.up] -= Math.max(0, Math.sin(this.t * 0.9)) * 1.6 * ctx.sad;
        o[H.lean] += Math.sin(this.t * 0.7) * 2.4 * ctx.sad;
      }
    }
  }
  /** feet a little off the floor while the body goes round on them, so that they go round with it */
  onToes(A) {
    const w = ease(2, 5, Math.abs(this.m.spin));
    for (const F of [C.footL, C.footR]) A[F.up] = Math.max(A[F.up], (w * 2.2) / this.rig.body.step);
  }
  modeU(p) {
    return p.dur > 0 ? p.modeT / p.dur : this.modeAt / 0.5;
  }
  actKey() {
    const q = this.act;
    return q && !(q.wait > 0) ? q.kind + (q.name || '') + (q.back ? 'b' : q.lob ? 'l' : '') : this.got ? 'got' : '';
  }
  /** standing about */
  wait(o, dt, ctx, busy) {
    const I = this.idle,
      set_ = L.IDLES[this.who],
      ready = ctx.ready && !busy;
    I.t -= dt * T.anim.fidget;
    if (I.t < 0) {
      I.t = 3.5 + Math.random() * 6;
      I.i = I.i === 0 ? 1 : Math.random() < 0.6 ? 0 : 2;
    }
    if (ready) {
      o.set(L.AWAIT[this.who] || L.READY);
      // on the balls of the feet, some more than others
      const q = this.t * 7.5,
        k = this.style.light;
      o[H.up] += Math.sin(q) * 0.9 * k;
      o[H.left] += Math.sin(q * 0.5) * 1.6 * k;
      if (k > 0.5) {
        o[C.footL.heel] += k * (6 + 6 * Math.sin(q * 0.5));
        o[C.footR.heel] += k * (6 - 6 * Math.sin(q * 0.5));
      }
      this.cut('ready', 3.2);
      this.habit = null;
      return;
    }
    o.set(set_[I.i]);
    o[B.bend] += this.style.slouch;
    if (ctx.hold) for (let i = 0; i < NC; i++) if (L.ARM_R[i]) o[i] = L.HOLD_POSE[i];
    // a habit now and then
    if (busy || !ctx.idle) this.habit = null;
    else if (!this.habit && (this.nextHabit -= dt) < 0) {
      const names = this.stubby
        ? ['toe']
        : this.who === 'guard'
          ? ['neck', 'toe']
          : ['scratch', 'stretch', 'neck', 'toe'];
      this.habit = { name: names[Math.floor(Math.random() * names.length)], t: 0 };
    }
    if (this.habit) {
      const h = L.HABITS[this.habit.name],
        clip = (this.headK > 1.2 && h.big) || h.clip;
      this.habit.t += dt;
      if (this.habit.t >= clip.end) {
        this.habit = null;
        this.nextHabit = (5 + Math.random() * 8) / Math.max(0.1, T.anim.fidget);
      } else {
        clip.sample(A, this.habit.t);
        // a hand that rests there already stays there and scratches: touches() moves it
        const rests = (this.rests = !!h.touch && L.TOUCH[this.who]?.[I.i]?.L === h.touch.L);
        layer(o, A, 1, h.left && !rests ? NOT_R : rests || this.who === 'guard' ? NOT_ARMS : NOT_HANDS);
        I.t = Math.max(I.t, 1);
      }
    }
    const settled = this.key.startsWith('stand') && this.key.endsWith('|');
    this.cut(
      'stand' + I.i + (ctx.hold ? 'h' : '') + (this.habit?.name || ''),
      settled && !busy ? 1.15 : busy ? 5 : 2.6,
    );
  }
  flying(o, p) {
    const q = this.air,
      M = T.move,
      up = p.vy / (q.jumped ? Math.max(q.v0, 2) : 5),
      high = this.y - p.gy;
    const F = this.own?.AIR || L.AIR,
      rise = q.wall ? L.KICK_R : q.leap ? F.leap : F.hop,
      top = q.leap ? F.float : F.tuck,
      a1 = ease(0.92, 0.2, up),
      a2 = Math.max(ease(0.0, -0.8, up), p.vy < 0 ? ease(0.55, 0.12, high) : 0);
    mixPose(o, rise, top, 1 - ease(0.2, 0.92, up));
    void a1;
    if (q.wall ? q.wallSide > 0 : q.flip) {
      mirrorTo(A, o);
      o.set(A);
    }
    A.set(F.drop);
    if (q.flip) {
      mirrorTo(A2, A);
      A.set(A2);
    }
    layer(o, A, a2);
    const far = ease(-7, -13, p.vy) * ease(1, 3, high);
    if (far > 0) {
      layer(o, F.flail, far);
      for (const [h, k] of [
        [C.L, 1],
        [C.R, -1],
      ]) {
        o[h.fwd] += Math.sin(this.t * 13 * k) * 40 * far;
        o[h.elbow] += Math.cos(this.t * 13) * 20 * far;
      }
      o[C.footL.fwd] += Math.sin(this.t * 10) * 14 * far;
      o[C.footR.fwd] -= Math.sin(this.t * 10) * 14 * far;
    }
    void M;
    this.cut('air', q.t < 0.1 ? 4.6 : 4);
  }
  vaulting(o, p, u) {
    if (this.modeAt < 0.02 || !this.vault) {
      // fast and square on: both hands. Otherwise one hand and a sideways swing, over whichever side the run comes from
      const n = (this.vaults = (this.vaults || 0) + 1);
      this.vault = { kong: this.speed * this.fit.size > 6.8 || n % 3 === 0, right: n % 2 === 0 };
    }
    const v = this.vault;
    (v.kong ? L.VAULT.kong : L.VAULT.side).sample(o, u);
    if (!v.kong && v.right) {
      mirrorTo(A, o);
      o.set(A);
    }
  }
  /** along a wall. The feet run on the wall itself */
  wallRun(o, p, ctx) {
    const m = this.m,
      g = this.g,
      s = Math.sin(this.face),
      k = Math.cos(this.face),
      nl = p.wx * k - p.wz * s, // the wall's normal, to our left: more than 0 means the wall is on the right
      right = nl > 0,
      sd = right ? -1 : 1;
    this.air.wallSide = right ? -1 : 1;
    this.feet.phase = (this.feet.phase + (this.speed * this.dt_) / g.stride) % 1;
    bodyAt(o, g, this.feet.phase, this.S, 1);
    mirrorTo(A2, L.WALL_R);
    const W = right ? L.WALL_R : A2;
    layer(o, W, 0.9, right ? L.ARM_R : L.ARM_L);
    layer(o, W, 0.45, right ? L.ARM_L : L.ARM_R);
    const d = clamp(ctx.near ? this.wallAt(p, ctx) : 0.33, 0.15, 0.6);
    this.wallD = d;
    // out from the wall at the head, in at the feet
    o[H.lean] += -sd * 17;
    o[H.left] += sd * (d * 100 - 38);
    o[H.up] -= 5;
    o[B.lean] += -sd * -3;
    o[K.tilt] = -sd * 5;
    for (const f of this.feet.both) {
      const ph = (this.feet.phase - f.off + 1) % 1,
        F = f.s > 0 ? C.footL : C.footR;
      let z, off, an;
      if (ph < g.duty) {
        z = g.lead - ph * g.stride;
        off = 0;
        an = 40 * ease(0.4, 1, ph / g.duty);
      } else {
        swingAt(out, g, (ph - g.duty) / (1 - g.duty));
        z = out[0];
        off = out[1] * 0.75;
        an = out[2];
      }
      o[F.fwd] = z * 100;
      // measured outwards for each foot
      o[F.out] = f.s * sd * (d - 0.02 - off) * 100;
      o[F.up] = 24 + (f.s === sd ? -9 : 9) + Math.sin(Math.PI * clamp((ph - g.duty) / (1 - g.duty))) * 8;
      o[F.heel] = an;
      o[F.turn] = 0;
      o[F.knee] = f.s === sd ? -8 : 0;
      f.lie = sd * 62; // sole against the wall
    }
    void m;
    this.cut('wall' + right, 5.5);
  }
  wallAt(p, ctx) {
    const q = ctx.near(this.x, this.y + 0.9, this.z);
    return q && q.d < 1 ? q.d : 0.33;
  }
  // ---- 2b: what the arms are doing -----------------------------------------------------------------------------------------
  action(o, dt, view, ctx) {
    const p = view.p,
      m = this.m,
      busyLegs = this.now !== 'stand';
    this.reaching = null;
    // behind the back is behind the back, whoever throws it
    this.usual = smallOf(p.tall ?? 1.74) ? this.own?.throwing || SMALL : null;
    this.sig =
      (!p.back && (this.told || (p.sigOn && SIGNATURES[SIGS[p.sig]?.id]))) ||
      this.usual ||
      (!p.back && !p.lob && USUAL[this.who]) ||
      null;
    if (this.got) {
      this.got.t += dt;
      if (this.got.t > 1.75 || p.wind || !ctx.hold) this.got = null;
    }
    // winding up
    if (p.wind && !(this.act?.kind === 'throw')) {
      if (this.act?.kind !== 'wind') this.act = { kind: 'wind', t: 0 };
      this.habit = null;
      this.toss.t = -1;
      this.act.back = !!p.back;
      this.act.lob = !!p.lob && !p.back;
      this.act.power = p.power;
      this.act.sig = this.sig;
    } else if (this.act?.kind === 'wind' && !p.wind) {
      if (p.thr > 0) this.throwNow((p.thr - (ctx.alpha ?? 0)) * TICK, p.power, p.back, p.lob);
      else this.act = null;
    }
    const q = this.act;
    if (q) {
      if (q.wait > 0) q.wait -= dt;
      else if (q.kind === 'throw' && p.thr > 0) q.t = -(p.thr - (ctx.alpha ?? 0)) * TICK;
      else q.t += dt;
    }
    // what is in the pose of this very frame. Whatever ends now is gone from the next one on: only then the old pose is let go of
    this.shown = this.actKey();
    if (q?.kind === 'wind') {
      const w = Math.pow(q.power, q.back || q.lob ? 0.9 : 1.05),
        [a0, a1] = q.back ? [L.BACK0, L.BACK1] : q.lob ? [L.LOB0, L.LOB1] : [L.WIND0, L.WIND1];
      if (this.sig) mixPose(A, this.sig.easy || this.sig.hold, this.sig.hold, w);
      else mixPose(A, a0, a1, w);
      // alive while held: breath, and the strain of a full wind-up
      const sh = ease(0.75, 1, q.power);
      A[H.up] += Math.sin(q.t * 3.1) * 0.5;
      A[C.R.fwd] += drift(this.t * 5, 2) * 1.5 + drift(this.t * 38, 5) * 0.9 * sh;
      A[C.R.elbow] += drift(this.t * 34, 7) * 0.9 * sh;
      A[C.L.fwd] += drift(this.t * 4.1, 9) * 1.6;
      m.quick = 0.17;
      if (this.sig?.twirl) this.onToes(A);
      this.upper(o, A, 1, busyLegs);
      this.recut(0.085 > q.t ? 5.2 : 4);
    } else if (q?.kind === 'throw') {
      // the whip of the arm always takes the same time. Whatever is left before it goes to the step and the hips
      const T_ = q.back ? 0.09 : 0.0667,
        whip = Math.min(0.034, q.lead * 0.5),
        t =
          q.t >= -whip ? q.t * (0.034 / whip) ** (q.t < 0) : -0.034 - ((-q.t - whip) / (q.lead - whip)) * (T_ - 0.034),
        [a0, a1] = q.back
          ? [L.BACK_THROW0, L.BACK_THROW1]
          : q.lob
            ? [L.LOB_THROW0, L.LOB_THROW1]
            : [L.THROW0, L.THROW1];
      if (q.sig) {
        q.sig.go.sample(A, t);
        if (q.sig.soft) {
          // a toss needs none of it
          a0.sample(A2, t);
          mixPose(A, A2, A, clamp(0.3 + q.power));
        }
      } else {
        a0.sample(A, t);
        a1.sample(A2, t);
        mixPose(A, A, A2, clamp(0.12 + q.power * 0.95));
      }
      m.quick = 0.13;
      if (q.sig?.twirl) this.onToes(A);
      // the back foot is dragged along at once: were it slow to leave, the hips would have to drop for it
      if (t < 0.25 && !m.free) m.follow = 42;
      // walking off cuts the follow-through short
      const w = busyLegs ? 1 - ease(0.22, 0.6, t) : 1;
      this.upper(o, A, w, busyLegs);
      this.recut(t < 0 ? 9 : 5);
      if (t > (busyLegs ? 0.6 : q.sig ? q.sig.end : 0.85 + 0.25 * q.power) || (ctx.hold && t > 0.1)) this.act = null;
    } else if (q?.kind === 'fumble') {
      L.FUMBLE.sample(A, q.t);
      this.upper(o, A, 1, busyLegs);
      this.recut(7);
      if (q.t > 0.5) this.act = null;
    } else if (q?.kind === 'whiff') {
      // the hands snap shut where the ball should have been, and stay there for a moment
      const t = q.t,
        w = 1 - ease(0.16, 0.5, t);
      for (const S of [C.L, C.R]) {
        const k = ease(0, 0.05, t) * w;
        o[S.curl] = lerp(o[S.curl], 0.8, k);
        o[S.point] = lerp(o[S.point], 0.75, k);
      }
      o[H.tilt] += (q.early ? 13 : 5) * bump(0, 0.08, 0.12, 0.42, t);
      o[H.fwd] += (q.early ? 9 : -4) * bump(0, 0.1, 0.14, 0.46, t);
      if (!q.early) o[B.turn] += (this.leftNow ? 1 : -1) * 16 * bump(0, 0.1, 0.16, 0.5, t);
      if (t > 0.5) this.act = null;
    } else if (q?.kind === 'emote' && !(q.wait > 0)) {
      const E = this.feeling(q.name);
      E.clip.sample(A, q.t);
      if (E.hop && !busyLegs) {
        const [t0, t1, h] = E.hop,
          u = clamp((q.t - t0) / (t1 - t0)),
          up = 4 * u * (1 - u) * h;
        A[H.up] += up;
        for (const F of [C.footL, C.footR]) {
          A[F.up] += up;
          A[F.heel] += up * 2.4;
        }
      }
      if (ctx.hold) layer(A, L.HOLD_POSE, 1, HANDS_ONLY);
      this.upper(o, A, 1, busyLegs);
      this.recut(4.5);
      if (q.t > q.secs) this.act = null;
    }
    this.catching(o, dt, view, ctx, busyLegs);
    if (this.act) this.sinceAct = 0;
    else this.sinceAct += dt;
    // fingers round the ball, whatever else the hand is doing, and off it as it leaves
    const [l_, r_] = this.rig.arms,
      out = this.act?.kind === 'throw';
    r_.wrap = out
      ? 1 - ease(-0.03, 0.01, this.act.t)
      : damp(r_.wrap, ctx.hold && this.toss.h < 0.01 ? this.carry : 0, 22, dt);
    l_.wrap = damp(l_.wrap, ctx.hold && !out ? 1 - this.carry : 0, 22, dt);
  }
  recut(hz) {
    this.hz1 = hz;
  }
  /** put pose q on the upper body, or on all of it if the legs have nothing better to do */
  upper(o, q, w, legs) {
    if (!legs) return layer(o, q, w);
    // hips that are walking cannot turn as far: the ribs do some of it
    const t = q[H.turn];
    layer(o, q, w, WINDING);
    o[B.turn] += clamp(t * 0.55, -34, 34) * w - (this.hipTurn / RAD) * 0.0;
    o[H.turn] += t * 0.2 * w;
    if (this.now === 'air' || this.now === 'go') o[H.up] += Math.min(0, q[H.up]) * 0.25 * w;
    return o;
  }
  /** when and where will the ball be in reach? Then: which hand, and what the body does about it */
  catching(o, dt, view, ctx, legs) {
    const m = this.m,
      B_ = view.b,
      s = Math.sin(this.face),
      k = Math.cos(this.face),
      on =
        B_ &&
        !ctx.hold &&
        (B_.mode === BALL.FLY || B_.mode === BALL.LOOSE || ctx.reach) &&
        !(this.act && this.act.kind !== 'fumble' && this.act.kind !== 'whiff');
    let want = 0;
    this.lost += dt;
    if (on && ctx.reach) {
      // seen from the body
      const bx0 = (view.bx ?? B_.x) - this.x,
        bz0 = (view.bz ?? B_.z) - this.z,
        by0 = (view.by ?? B_.y) - this.y,
        vx = B_.vx - this.pv[0],
        vz = B_.vz - this.pv[2],
        g = 9.81 * (B_.grav || 1);
      let best = 9,
        gone = false, // it has gone past: no use turning after it
        bt = 0;
      for (let i = 0; i < 16; i++) {
        const t = i * 0.035,
          X = bx0 + vx * t,
          Z = bz0 + vz * t,
          Y = Math.max(0.04, by0 + B_.vy * t - 0.5 * g * t * t),
          lx = X * k - Z * s,
          lz = X * s + Z * k,
          d = Math.hypot(lx, (Y - this.high(1.2)) * 0.8, lz - 0.34) + t * 0.55;
        if (d < best) {
          best = d;
          bt = t;
          set(a, lx, Y, lz);
          gone = i === 0 && X * vx + Z * vz > 0;
        }
        // go and meet it: the first place on its way where it is easily in reach will do
        if (i > 0 && Math.hypot(lx, (Y - 1.18) * 0.82, lz - 0.28) < 0.55 * (T.catch?.sure || 0.62)) break;
      }
      const slow = Math.hypot(B_.vx, B_.vy, B_.vz) < 1.5;
      if (gone && !slow && this.reachW > 0.35 && this.lost > 1.5) this.lost = 0;
      if (best < 1.35 && !(slow && a[1] < 0.3) && !(gone && !slow)) {
        want = 1;
        const lx = bx0 * k - bz0 * s,
          lz = bx0 * s + bz0 * k,
          now = Math.hypot(lx, (by0 - 1.18) * 0.82, lz - 0.28) / (T.catch?.sure || 0.62),
          // nearly there, or already close enough to be caught: to the ball itself
          near = Math.max(1 - ease(0.005, 0.06, bt), 1 - ease(1, 1.5, now)),
          // with room to spare the hands wait a little short of it; at full stretch there is no waiting
          pull = 0.3 * ease(0.05, 0.45, bt) * (1 - this.reachFar(a[0], a[1], a[2]));
        const far = this.reachFar(a[0], a[1], a[2]),
          // a ball that comes to an easy place is met there: nobody lunges at it a metre early
          most = lerp(0.66, 1.05, Math.max(far, 1 - ease(5.5, 8, Math.hypot(vx, B_.vy, vz)), ease(1.5, 1.8, by0))),
          d_ = now > most ? most / now : 1,
          ex = lx * d_,
          ey = 1.18 + (by0 - 1.18) * d_,
          ez = 0.28 + (lz - 0.28) * d_;
        // hands wait a little short of the place, and go all the way as it arrives
        const gx = lerp(lerp(a[0], 0, pull * 0.6), ex, near),
          gy = lerp(lerp(a[1], this.high(1.15), pull), ey, near),
          gz = lerp(lerp(a[2], 0.3, pull), ez, near),
          // at full stretch it is a fight: fingers searching, until the ball is nearly there
          hunt = far * (1 - near) * 0.05;
        this.soon = damp(this.soon, 1 - ease(0.03, 0.42, bt), 16, dt);
        this.easy = damp(
          this.easy,
          m.go || a[2] < 0.05
            ? 0
            : (1 - ease(0.02, 0.3, far)) *
                (1 - ease(9.5, 13, Math.hypot(B_.vx, B_.vz))) *
                ease(0.72, 1.0, a[1] / (this.high(1.2) / 1.2)) *
                (1 - ease(1.42, 1.62, a[1] / (this.high(1.2) / 1.2))) *
                (1 - ease(0.22, 0.34, Math.abs(a[0]))),
          12,
          dt,
        );
        this.aimHands(
          gx + hunt * drift(this.t * 13, 3),
          gy + hunt * drift(this.t * 15, 5),
          gz + hunt * drift(this.t * 11, 7),
          dt,
          bt,
        );
      }
    }
    if (this.got) {
      // ---- got it: go with the ball, then bring it home ----
      const q = this.got,
        t = q.t,
        e = 1 - Math.exp(-t / 0.055),
        // a hard one is held out there a moment, so that everyone can see it
        stay = 0.2 * q.far + 0.05 * q.fast + (q.good > 0 ? 0.09 : 0),
        E = L.SIMPLE[this.who],
        away = 1 - 0.6 * q.far,
        home = ease(0.1 + stay, 0.36 + stay, t);
      set(
        a,
        q.p[0] + q.v[0] * q.give * e * away,
        Math.max(0.05, q.p[1] + q.v[1] * q.give * e * away),
        q.p[2] + q.v[2] * q.give * e * away,
      );
      if (q.far > 0) {
        // the arm was straight: elbow and shoulder fold towards the body
        set(b, (q.left ? 1 : -1) * 0.12 - q.p[0], this.high(1.2) - q.p[1], 0.05 - q.p[2]);
        add(a, a, b, (0.17 * q.far * e) / (len(b) || 1));
      }
      if (Math.abs(a[0]) < 0.24 && a[1] > 0.7 && a[1] < 1.5 && a[2] < 0.2 && q.p[2] > 0) a[2] = 0.2;
      const hx = 0;
      a[0] = lerp(a[0], hx, home * 0.7);
      // short arms under a big head: held out in front of the tummy, there is no room under the chin
      a[1] = lerp(a[1], this.high(this.stubby ? 1.02 : 1.16), home * 0.7);
      a[2] = lerp(a[2], this.stubby ? 0.36 : 0.26, home * 0.7);
      // caught behind the body or the head: home is out past the side, not straight through
      const round = ease(0.16, -0.02, q.p[2]) * 4 * home * (1 - home) * 0.3;
      if (!q.two) a[0] += (q.left ? 1 : -1) * round;
      for (let i = 0; i < 6; i++) {
        const j = i % 3;
        this.sHand.x[i] = damp(
          this.sHand.x[i],
          a[j] + (j === 0 ? (i < 3 ? 1 : -1) * (q.two ? 0.045 : 0) : 0),
          t < 0.1 ? 70 : 34,
          dt,
        );
        this.sHand.v[i] = 0;
      }
      // and not let go of before it is there
      const late = q.two ? stay : stay + 0.2 * ease(0.16, -0.02, q.p[2]),
        w = 1 - ease(lerp(0.16, 0.08, q.easy) + late, lerp(0.42, 0.24, q.easy) + late, t);
      this.reachPose(A, q.p[0], q.p[1], q.p[2]);
      this.upper(o, A, w * (q.low ? 1 : lerp(0.85, 1, q.far)), legs);
      const show = clamp(Math.max(q.far, q.fast * 0.7)),
        hug =
          (this.stubby ? 0.25 : 1) *
          ease(0.05 + stay, 0.24 + stay, t) *
          (1 - ease(0.34 + stay, 0.58 + stay, t)) *
          (1 - 0.55 * q.far),
        fond = legs ? 0 : ease(0.34 + stay, 0.56 + stay, t) * (1 - ease(1.1 + stay, 1.45 + stay, t));
      this.upper(o, L.HUG, hug * (legs ? 0.8 : 1) * lerp(1, E.hug, q.easy), legs);
      if (fond && q.easy < 0.5) {
        layer(o, L.ADMIRE, fond * (1 - ease(0.25, 0.6, show)), NOFEET);
        layer(o, L.PROUD, fond * ease(0.25, 0.6, show));
      }
      if (q.easy > 0 && !legs) {
        // knees take it, then push back
        const d = E.dip * q.easy;
        o[H.up] += d * (0.35 * bump(0.12, 0.2, 0.22, 0.34, t) - bump(0, 0.05, 0.06, 0.16, t));
        if (E.hop) {
          const u = clamp((t - 0.17) / 0.32),
            up = 4 * u * (1 - u) * E.hop * q.easy;
          o[H.up] += up;
          for (const F of [C.footL, C.footR]) {
            o[F.up] += up;
            o[F.heel] += up * 2.6;
          }
        }
      }
      if (t < 0.45) m.quick = 0.15;
      this.reaching = q;
      this.wr = q.left && !q.two ? 0 : w;
      this.wl = q.left || q.two ? w : 0;
      this.reachW = w;
      if (this.gotNew) {
        this.gotNew = false;
        this.key = '';
        this.recut(8);
      }
      // from the left hand to the right on the way in
      this.carry = q.left && !q.two ? ease(0.24 + stay, 0.38 + stay, t) : 1;
      return;
    }
    this.carry = 1;
    this.reachT = want ? this.reachT + dt : 0;
    if (!want) this.easy = damp(this.easy, 0, 5, dt);
    this.reachW = clamp(this.reachW + (want ? dt / 0.17 : -dt / 0.24));
    const w = ease(0, 1, this.reachW),
      G = this.sHand.x;
    if (w > 0) {
      const mx = (G[0] + G[3]) / 2,
        my = (G[1] + G[4]) / 2,
        mz = (G[2] + G[5]) / 2;
      this.reachPose(A, mx, my, mz);
      if (legs) this.upper(o, A, w * 0.9, true);
      else {
        layer(o, A, w);
        // a long step has to be there before the ball is
        const far = this.reachFar(mx, my, mz);
        if (far > 0.1) m.quick = 0.13;
        if (far > 0.3 && want) {
          // the toes behind give, a little at a time, and the body gets longer
          const n = this.reachT / 0.19,
            i = Math.floor(n),
            slip = Math.min(3.2, i + ease(0.45, 1, n - i)) * 3.2 * far,
            F = mx > 0 ? C.footR : C.footL,
            T_ = mx > 0 ? C.footL : C.footR;
          o[F.out] += slip;
          o[F.heel] += 5 * Math.sin(this.t * 17) * far;
          o[T_.turn] += 4 * drift(this.t * 9, 2) * far;
          o[H.up] -= slip * 0.45;
          o[mx > 0 ? C.R.fwd : C.L.fwd] += 16 * drift(this.t * 8, 4) * far;
          o[mx > 0 ? C.R.out : C.L.out] += 10 * drift(this.t * 10, 6) * far;
        }
      }
      const slack = this.oneHand ? 0.1 : 0,
        cool = this.easy > 0.5 && L.SIMPLE[this.who].one > 0;
      this.oneHand = cool || Math.abs(mx) > 0.32 - slack || mz < -0.02 || this.reachFar(mx, my, mz) > 0.55 - 2 * slack;
      const left = this.oneHand && !(cool && mx < 0.2) ? (Math.abs(mx) > 0.08 ? mx > 0 : this.leftNow) : false;
      this.leftNow = left;
      this.wl = damp(this.wl, this.oneHand && !left ? 0 : w, 16, dt);
      this.wr = damp(this.wr, this.oneHand && left ? 0 : w, 16, dt);
      this.reaching = { left, two: !this.oneHand };
    } else this.wl = this.wr = 0;
    if (this.lost < 1.5 && !legs && !this.own) {
      const k = ease(0.1, 0.36, this.lost) * (1 - ease(0.95, 1.5, this.lost));
      layer(o, L.LOST, k, NOFEET);
      this.hang = 15 * ease(0.55, 0.9, this.lost) * (1 - ease(1.1, 1.5, this.lost));
    }
  }
  aimHands(x, y, z, dt, when) {
    const G = this.sHand,
      hz = lerp(11, 5, clamp(when / 0.3)),
      gap = Math.abs(x) < 0.4 ? 0.045 : 0;
    if (this.reachW === 0) {
      // start from where the hands are
      for (const g of this.rig.arms) {
        this.rig.handAt(a, g, 'grip', this.rig.ballR);
        const i = g.s > 0 ? 0 : 3;
        for (let j = 0; j < 3; j++) G.snap(i + j, a[j]);
      }
    }
    for (let i = 0; i < 2; i++) {
      G.to(i * 3, x + (i ? -gap : gap), dt, hz);
      G.to(i * 3 + 1, y, dt, hz);
      G.to(i * 3 + 2, z, dt, hz);
    }
  }
  /** how close (x, y, z) is to the furthest catch the rules allow, 0..1: that one should look like it */
  reachFar(x, y, z) {
    return ease(0.6, 0.97, Math.hypot(x, (y - 1.18) * 0.82, z - 0.28) / (T.catch?.sure || 0.62));
  }
  /** what the body does to get a hand to (x, y, z) */
  reachPose(o, x, y, z) {
    const R = L.REACH;
    mixPose(o, R.low, R.mid, ease(0.35, 1.05, y));
    const cool = this.got ? this.got.easy : this.easy;
    if (cool > 0.01) layer(o, L.SIMPLE[this.who].pose, cool);
    layer(o, R.high, ease(1.5, 1.95, y));
    const sd = ease(0.26, 0.72, Math.abs(x)) * ease(-0.25, 0.1, z),
      bh = ease(0.08, -0.16, z),
      // with the right hand, or mirrored with the left: across the middle a little of both, so that no arm changes its mind in one go
      either = (P, k) => (k <= 0 ? SIDE.set(P) : mixPose(SIDE, P, mirrorTo(A2, P), k));
    if (sd > 0) {
      if (x > 0) mirrorTo(SIDE, R.side);
      else SIDE.set(R.side);
      // low or high and to the side is both at once
      layer(o, SIDE, sd * (1 - 0.45 * ease(0.8, 0.3, y) - 0.45 * ease(1.55, 1.9, y)));
    }
    // out of comfortable reach: the whole body goes, in the direction it has to
    // it grows as the ball comes: first the step, and the last of the length only at the end
    const far = this.reachFar(x, y, z) * (this.got ? 1 : 0.45 + 0.6 * this.soon);
    if (far > 0 && bh < 1) {
      const X = Math.abs(x),
        Y = Math.max(0, y - 1.18) * 0.82,
        Z = Math.max(0, z - 0.28),
        n = X * X + Y * Y + Z * Z || 1;
      let used = 0;
      for (let i = 0; i < 3; i++) {
        const P = i === 0 ? R.farMax : i === 1 ? R.highMax : R.sideMax,
          part = (i === 0 ? Z * Z : i === 1 ? Y * Y : X * X) / n;
        if (part < 0.01) continue;
        // so that the three of them together come to `far`, in their proportions
        used += part;
        either(P, ease(0, 0.12, x));
        layer(o, SIDE, far * (1 - bh) * (part / used));
      }
    }
    if (bh > 0) {
      either(R.behind, ease(-0.05, 0.09, x));
      layer(o, SIDE, bh);
    }
    o[K.down] = lerp(18, -16, ease(0.5, 1.9, y));
    return o;
  }
  // ---- 3: carry the past along ---------------------------------------------------------------------------------------------
  blend(dt) {
    const { want: w, last, vel, off, offv, old } = this,
      W = TAU * this.hz * T.anim.settle;
    if (this.starting) {
      this.starting = false;
      last.set(w);
      old.set(w);
      this.cutting = 0;
    }
    if (this.cutting === 1) {
      // go on exactly as before for this frame; next frame we know how fast the new pose moves, too
      for (let i = 0; i < NC; i++) {
        const v = clamp(vel[i], -1500, 1500);
        off[i] = last[i] + v * dt - w[i];
        offv[i] = v;
      }
      this.cutting = 2;
    } else {
      if (this.cutting === 2) {
        for (let i = 0; i < NC; i++) offv[i] -= clamp((w[i] - old[i]) / dt, -1500, 1500);
        this.cutting = 0;
      }
      for (let i = 0; i < NC; i++) {
        const r = W * RATE[i],
          e = Math.exp(-r * dt),
          j = offv[i] + r * off[i];
        off[i] = (off[i] + j * dt) * e;
        offv[i] = (offv[i] - r * j * dt) * e;
      }
    }
    for (let i = 0; i < NC; i++) {
      const v = w[i] + off[i];
      vel[i] = (v - last[i]) / dt;
      last[i] = v;
      old[i] = w[i];
    }
    this.pose.set(last);
  }
  // ---- 4: weight, breath, look ---------------------------------------------------------------------------------------------
  weight(dt, p, ctx) {
    const o = this.pose,
      m = this.m,
      X = T.anim,
      ln = this.sLean,
      bo = this.sBody,
      calm = 1 - clamp(this.speed / 2.5);
    ln.to(0, 0, dt);
    // leaning into a curve: as far as standing up straight in it would need
    const turn = m.go && !m.free ? clamp(m.spin * this.speed * 0.32, -15, 15) * (m.back ? 0 : 1) : 0;
    ln.to(1, turn * X.lean, dt);
    const lf = clamp(ln.x[0], -15, 17),
      ll = clamp(ln.x[1], -17, 17);
    o[H.tilt] += lf * 0.45;
    o[B.bend] += lf * 0.45;
    o[H.lean] += ll * 0.6;
    o[B.lean] += ll * 0.25;
    o[H.left] += -ll * 0.28;
    o[H.fwd] += lf * 0.12;
    for (let i = 0; i < 6; i++) bo.to(i, 0, dt);
    const w = X.weight;
    void w;
    o[H.left] += clamp(bo.x[0], -9, 9);
    o[H.up] += clamp(bo.x[1], -14, 6);
    o[H.fwd] += clamp(bo.x[2], -9, 9);
    o[B.bend] += clamp(bo.x[3], -18, 18);
    o[B.turn] += clamp(bo.x[4], -24, 24);
    o[B.lean] += clamp(bo.x[5], -12, 12);
    for (let i = 0; i < 6; i++) this.sArm.to(i, 0, dt);
    const S = this.sArm.x;
    o[C.R.fwd] += clamp(S[0], -35, 35);
    o[C.R.out] += clamp(S[1], -20, 20);
    o[C.R.elbow] += clamp(S[2], -30, 40);
    o[C.L.fwd] += clamp(S[3], -35, 35);
    o[C.L.out] += clamp(S[4], -20, 20);
    o[C.L.elbow] += clamp(S[5], -30, 40);
    // breath. Harder after running
    this.puff = damp(this.puff || 0, clamp(this.speed / 6), this.speed > 2 ? 0.35 : 0.14, dt);
    this.breath = (this.breath || 0) + dt * lerp(1.5, 4.2, this.puff);
    const br = Math.sin(this.breath),
      am = lerp(0.6, 2.2, this.puff) * (0.35 + 0.65 * calm);
    o[B.bend] -= br * am;
    o[C.L.shrug] += br * am * 0.9;
    o[C.R.shrug] += br * am * 0.9;
    o[H.up] += br * am * 0.12;
    if (calm > 0 && !m.free) {
      // nobody stands perfectly still
      const q = calm * 0.8,
        t = this.t * 0.62;
      o[H.left] += drift(t, 1) * 0.7 * q;
      o[H.fwd] += drift(t, 2) * 0.5 * q;
      o[B.turn] += drift(t * 0.8, 3) * 1.8 * q;
      o[C.L.fwd] += drift(t, 5) * 1.8 * q;
      o[C.R.fwd] += drift(t, 6) * 1.2 * q;
    }
    this.under(dt, o);
    this.lookAt(dt, ctx, o);
  }
  /**
   * Something low overhead, for people taller than the simulation takes them to be: neck, back, hips and knees bend by what is missing.
   * p.room: metres from the feet to the lowest thing above, p.roomA: the same a moment ahead. Only the picture; nothing else moves
   */
  under(dt, o) {
    const p = this.real,
      room = Math.min(p.room ?? 9, p.roomA ?? 9),
      M = p.mode,
      up = M === MOVE.GROUND || M === MOVE.LAND || M === MOVE.AIR,
      // whoever runs leans forward as it is
      lean = 1 - 0.36 * clamp((this.speed - 2.5) / 4),
      // in cm of the body the poses are made for
      want = up ? clamp((((p.tall || 0) + 0.06 - room) / this.fit.size) * 100, 0, 34) * lean : 0,
      d = (this.lower = damp(this.lower || 0, want, want > (this.lower || 0) ? 20 : 5, dt));
    if (d < 0.05) return;
    const q = d / 27;
    // a little: the neck is enough. More: the back, the hips go behind the feet, the knees give. The eyes stay on the way ahead
    o[C.head.down] += 16 * clamp(d / 7) - 26 * q;
    o[B.bend] += 34 * q;
    o[H.tilt] += 24 * q;
    o[H.fwd] -= 7 * q;
    if (M !== MOVE.AIR) o[H.up] -= 0.56 * d;
  }
  lookAt(dt, ctx, o) {
    const sH = this.sHead;
    let ty = 0,
      tp = 0,
      on = 0;
    // eyes on the ball, also once it is in the hand: first look at it, then at everyone else
    let at = this.got && this.got.t < 0.85 && ctx.hold ? this.had : ctx.look;
    const flying = !!at && at !== this.had && !ctx.hold && ctx.ready,
      E = L.SIMPLE[this.who],
      cool = (this.got ? this.got.easy : this.easy) > 0.5 && E.away && (!this.got || this.got.t < 0.35);
    // so easy that there is no need to look. Then, with the ball in hand, a glance at whoever sent it
    const thrower = !!this.got && this.got.t >= 0.62 && !cool;
    if (cool || thrower) at = null;
    this.had.x = this.ball[0];
    this.had.y = this.ball[1];
    this.had.z = this.ball[2];
    if (at && this.now !== 'roll') {
      const s = Math.sin(this.face),
        k = Math.cos(this.face),
        x = at.x - this.x,
        z = at.z - this.z,
        h = this.rig.wp[BONE.head];
      // from the eyes, not from the middle of the body: close by it makes all the difference
      qrot(
        b,
        this.rig.wq[BONE.head],
        set(b, 0, (this.rig.body.eyes - this.rig.body.rest[BONE.head][1]) * this.headK, 0.05 * this.headK),
      );
      const lx = x * k - z * s - h[0] - b[0],
        lz = x * s + z * k - h[2] - b[2],
        ly = at.y - this.y - h[1] - b[1],
        far = Math.hypot(lx, lz);
      let y = Math.atan2(lx, lz);
      // directly behind: stay on the side it was
      if (Math.abs(y) > 2.6 && y * sH.x[0] < 0) y -= Math.sign(y) * TAU;
      ty = y / RAD;
      tp = -Math.atan2(ly, Math.max(far, 0.12)) / RAD;
      on = 1;
      cpy(this.seen, set(a, lx, at.y - this.y, lz));
    } else if ((cool || thrower) && this.now !== 'roll') {
      ty = cool ? -E.away : clamp(this.from / RAD, -80, 80);
      tp = cool ? -4 : -3;
      on = 1;
    } else {
      // look about a bit
      ty = drift(this.t * 0.55, 11) * 24 * (this.speed < 0.5 ? 1 : 0.3) * T.anim.fidget;
      tp = 2 + drift(this.t * 0.43, 12) * 6;
    }
    // eyes stay on a ball that is coming: the head all but keeps up with it, the eyes do the rest
    const track = flying && (this.reachW > 0 || this.lost < 1.2),
      close = at === this.had && this.got.t < 0.5,
      hz = track || close ? 6 : on ? 2.9 : 0.9;
    const reach = clamp(ty * (on && !track ? 0.86 : 1), -84, 84) * T.anim.look,
      down = clamp(tp, -48, 46) * T.anim.look;
    this.lookW =
      this.now === 'roll'
        ? damp(this.lookW ?? 0, 0, 30, dt)
        : damp(
            this.lookW ?? 0,
            on
              ? track || thrower
                ? 1
                : this.got && this.got.t > 0.3
                  ? 0.7
                  : this.act?.kind === 'emote'
                    ? 0.45
                    : 1
              : 0.55,
            9,
            dt,
          );
    sH.to(0, reach, dt, hz, 0.95);
    sH.to(1, down, dt, hz, 0.95);
    const w = this.lookW;
    // the chest helps, the more so standing still
    const help = clamp(sH.x[0], -90, 90) * w * (this.speed > 1 || this.act ? 0.08 : 0.2);
    o[B.turn] += help;
    o[K.turn] = lerp(o[K.turn], sH.x[0], w);
    o[K.down] = o[K.down] * (1 - 0.55 * w) + sH.x[1] * w + this.style.chin + (this.lost < 1.5 ? this.hang || 0 : 0);
    o[K.tilt] += sH.x[0] * -0.05;
    this.eyeX = clamp((ty - sH.x[0]) / 32, -1, 1);
    this.eyeY = clamp(-(tp - sH.x[1]) / 26, -1, 1);
  }
  // ---- 5: feet on the ground -----------------------------------------------------------------------------------------------
  stand(dt, p, ctx) {
    this.rig.poke = damp(
      this.rig.poke,
      this.now === 'stand' ? this.style.poke : this.now === 'go' ? this.style.poke * 0.5 : 0,
      5,
      dt,
    );
    const o = this.pose,
      m = this.m,
      F = this.feet,
      r = this.rig;
    this.dt_ = dt;
    // shorter legs take smaller steps, and the hips go down less far
    const leg = r.body.step;
    if (leg !== 1) {
      for (const i of LEGWORK) o[i] *= leg;
      // but as far apart as the hips are wide
      const k = r.body.width / BODY.width / leg;
      o[C.footL.out] *= k;
      o[C.footR.out] *= k;
    }
    o[H.left] += this.shift[0] * 100;
    o[H.up] += this.shift[1] * 100;
    o[H.fwd] += this.shift[2] * 100;
    for (const q of [H, C.footL, C.footR]) {
      o[q.up] += this.hung[0] * 100;
      o[q.fwd] += this.hung[1] * 100;
    }
    for (let i = 0; i < 2; i++) {
      const W = m.want[i],
        P = i ? C.footR : C.footL;
      W.out = o[P.out] / 100;
      W.up = o[P.up] / 100;
      W.fwd = o[P.fwd] / 100 + r.body.ahead;
      W.heel = o[P.heel];
      W.turn = o[P.turn] * RAD;
    }
    F.update(dt, m);
    const s = Math.sin(this.face),
      k = Math.cos(this.face);
    if (m.go && this.hipTurn) {
      // hips towards where we go, ribs back towards where we face
      o[H.turn] += this.hipTurn / RAD;
      o[B.turn] -= this.hipTurn / RAD;
    }
    for (let i = 0; i < 2; i++) {
      const f = F.both[i],
        g = r.legs[i],
        P = i ? C.footR : C.footL,
        x = f.p[0] - this.x,
        z = f.p[2] - this.z,
        yaw = wrap(f.yaw - this.face),
        lie = this.now === 'wall' ? f.lie || 0 : 0;
      if (m.free && !m.push) {
        const over = this.now === 'vault' || this.now === 'mantle' || this.now === 'air' || this.now === 'roll',
          g0 = over
            ? m.ground(f.p[0], Math.max(f.p[1], this.y) + 0.5, f.p[2]) + (this.now === 'air' ? 0 : 0.05) - f.p[1]
            : 0;
        f.clear =
          this.now === 'vault'
            ? this.overRail(f, p)
            : damp(f.clear || 0, clamp(g0, 0, 0.8), g0 > (f.clear || 0) ? 45 : 14, dt);
      } else f.clear = damp(f.clear || 0, 0, 40, dt);
      f.lay = damp(f.lay || 0, lie, 20, dt);
      set(a, x * k - z * s, f.p[1] + f.clear - this.y, x * s + z * k);
      // the sole: turned, laid on the slope, then rolled over heel or toes
      const nx = f.nx * k - f.nz * s,
        nz = f.nx * s + f.nz * k,
        an = Math.atan(Math.hypot(nx, nz));
      if (an > 1e-4) {
        const h = Math.hypot(nx, nz);
        qaxis(qa, nz / h, 0, -nx / h, an);
        qmul(qa, qa, qaxis(qb, 0, 1, 0, yaw));
      } else qaxis(qa, 0, 1, 0, yaw);
      if (Math.abs(f.lay) > 0.1) qmul(qa, qaxis(qb, 0, 0, 1, f.lay * RAD), qa);
      const pitch = f.pitch * RAD;
      if (pitch < 0) {
        // on the heel: the ball of the foot is lifted, the heel stays
        qrot(b, qa, set(b, 0, 0, r.body.heel));
        add(a, a, b, -1);
        qmul(qa, qa, qaxis(qb, 1, 0, 0, pitch));
        qrot(b, qa, set(b, 0, 0, r.body.heel));
        add(a, a, b);
      } else qmul(qa, qa, qaxis(qb, 1, 0, 0, pitch));
      qrot(b, qa, r.body.ankle);
      if (g.s < 0) {
        qrot(c, qa, set(c, 1, 0, 0));
        add(b, b, c, 0.008);
      }
      add(g.goal, a, b);
      for (let j = 0; j < 4; j++) g.turn[j] = qa[j];
      // a leg in the air never locks out: the foot may miss its place by a little
      const loose = f.st === PLANT ? 0 : m.follow > 40 ? 1 : ease(0.03, 0.14, f.p[1] - (f.gy ?? this.y));
      g.soft = damp(g.soft || 0.012, 0.012 + 0.068 * loose, m.follow > 40 ? 60 : loose ? 20 : 30, dt);
      const flatOn = f.st === PLANT ? 1 : f.st === SWING ? 0.35 : 0.3;
      g.bend = damp(g.bend, clamp(f.pitch, 0, 58) * RAD * flatOn, f.st === PLANT ? 60 : 18, dt);
      g.out = damp(g.out, o[P.knee] * RAD * (m.go && !m.free ? 0.2 : 1), 14, dt);
    }
    if (this.now === 'vault') {
      // knees only fold so far, and a knee that points at the sky looks broken: the hips stay well above the feet
      const low = Math.max(r.legs[0].goal[1], r.legs[1].goal[1]) + 0.42 * r.body.step - r.body.hip;
      this.hipLow = low * 100;
      o[H.up] = Math.max(o[H.up], this.hipLow);
    }
    // legs only reach so far: come down to them
    r.trunk(o);
    this.leanOn(p, ctx, o);
    this.went = this.rose = 0;
    this.goWith(p, o);
    this.leanAway(p, this.act, o);
    if (this.now === 'roll') {
      // over the back, not through the floor
      let low = 0;
      for (const [i, R] of ROUND)
        low = Math.max(low, (i === BONE.head ? (R * r.body.head * this.headK) / BODY.head : R) - r.wp[i][1]);
      this.over = low;
    } else this.over = (this.over || 0) * Math.exp(-12 * dt);
    if (this.over > 1e-4) {
      o[H.up] += this.over * 100;
      r.trunk(o);
    }
    r.hipJoints();
    let need = 0;
    const planted = (F.L.st === PLANT ? 1 : 0) | (F.R.st === PLANT ? 2 : 0);
    if (planted) need = r.tooHigh(0.994, planted);
    // a foot in the air can trail a little behind its place: the hips do not dive after it
    if (!m.free) {
      let more = r.tooHigh(1.0, 3 & ~planted) * (m.follow > 40 || this.own ? 0.1 : 0.8);
      // nor onto the other foot, a step or two higher: that knee would turn over backwards
      if (m.go)
        for (const g of r.legs) more = Math.min(more, Math.max(0, r.wp[g.a][1] - g.goal[1] - 0.4 * r.body.step));
      need = Math.max(need, more);
    }
    // throwing on the run: the foot behind leaves the ground sooner, the hips do not dive for it
    need = clamp(need, 0, m.go && this.act?.kind === 'throw' && (this.act.lob || this.usual) ? 0.12 : 0.34);
    // both feet down, two steps apart: the hips would sit down on the upper one. The lower one lets go in the next frame
    const step = F.L.p[1] - F.R.p[1];
    const apart = m.go && planted === 3 && need > 0.05 && r.wp[r.legs[step > 0 ? 0 : 1].a][1] - need - r.legs[step > 0 ? 0 : 1].goal[1] < 0.36 * r.body.step; // prettier-ignore
    if (apart) (step > 0 ? F.R : F.L).leave = true;
    this.drop = Math.max(need, damp(this.drop, need, m.go ? 18 : 10, dt));
    if (this.drop > 1e-5) {
      o[H.up] -= this.drop * 100;
      r.trunk(o);
    }
    if (this.act?.kind === 'throw')
      for (let i = 0; i < 3; i++) {
        // coming down took the shoulder away from the ball: a little further forward, and down again
        this.goWith(p, o);
        r.hipJoints();
        const more = planted && !m.go ? clamp(r.tooHigh(0.994, planted), 0, 0.05) : 0;
        if (more > 1e-4) {
          o[H.up] -= more * 100;
          r.trunk(o);
        }
      }
    if (m.go && !m.free)
      for (let i = 0; i < 2; i++) {
        // running up a stair the hips come down for the foot behind, right onto the one that is lifted, and its knee would turn over
        // backwards. The lifted foot belongs to nobody yet: it stays under the hips
        if (F.both[i].st === PLANT) continue;
        const g = r.legs[i],
          soft = 0.08 * r.body.step,
          top = r.wp[g.a][1] - 0.24 * r.body.step - soft,
          over = g.goal[1] - top;
        if (over > 0) g.goal[1] = top + soft * (1 - Math.exp(-over / soft));
      }
    for (let i = 0; i < 2; i++) {
      r.leg(r.legs[i]);
      F.both[i].short = r.legs[i].err;
    }
    void ctx;
  }
  /**
   * How much higher than posed this foot must be to pass over the thing being vaulted. The simulation takes the body through 28 cm
   * below the top, so the legs do the clearing: an arch over it that begins before the foot gets there and ends behind it
   */
  overRail(f, p) {
    let dx = p.cx - p.ax,
      dz = p.cz - p.az;
    const l = Math.hypot(dx, dz) || 1,
      S = this.fit.size,
      room = 0.08 / S + 0.03 + 0.07 * Math.sin(clamp(f.pitch, 0, 90) * RAD);
    dx /= l;
    dz /= l;
    let need = -9;
    // from behind the heel to in front of the toes
    for (let d = -0.62; d <= 0.6; d += 0.055) {
      const far = Math.max(0, d > 0 ? d - 0.13 : -d - 0.2),
        y = this.m.ground(f.p[0] + dx * d, this.y + 0.9 / S, f.p[2] + dz * d);
      need = Math.max(need, y + room - far * far * 5.5);
    }
    // where the body is still on the ground, or on it again, so are the feet
    const u = clamp(this.modeU(p));
    return Math.max(0, need - f.p[1]) * ease(0, 0.12, u) * (1 - ease(0.93, 1, u));
  }
  /** where the simulation will let go of the ball, `left` seconds from now, into this.rel */
  relAt(p, q, left) {
    // asked of the simulation, so in the world's measure
    const w = this.real,
      S = this.fit.size,
      n = p.thr > 0 ? p.thr * TICK : left;
    ASK.x = (p.x + p.vx * n) * S * this.fit.m;
    ASK.y = p.y * S + (p.mode === MOVE.AIR ? w.vy * n - 0.5 * (T.move?.gravity || 0) * n * n : 0);
    ASK.z = (p.z + p.vz * n) * S;
    ASK.yaw = w.yaw;
    ASK.back = p.back || q.back ? 1 : 0;
    ASK.arm = p.arm; // shorter next to a wall
    ASK.tall = p.tall;
    ASK.left = p.left; // 1: the simulation knows that this one throws with the left hand
    const h = handOf(ASK, p.thr > 0 ? w.look : w.yaw);
    this.toBody(this.rel, (h.x / S) * this.fit.m, h.y / S, h.z / S);
  }
  /** on the run the body goes with the arm, so that the hand gets where it has to be */
  goWith(p, o) {
    const q = this.act;
    if (q?.kind !== 'throw') return;
    const w = ease(-Math.min(0.09, q.lead), -0.01, q.t) * (1 - ease(0.02, 0.16, q.t));
    if (w <= 0) return;
    if (q.t < -1e-6) this.relAt(p, q, -q.t);
    const r = this.rig,
      g = r.arms[1];
    r.place(BONE.clavR);
    r.place(g.a);
    sub(a, this.rel, r.wp[g.a]);
    const R = g.l1 + g.l2 + (q.lob ? 0 : 0.055 * r.body.hand), // from below the wrist is bent back
      s = a[2] - Math.sqrt(Math.max(R * R - a[0] * a[0] - a[1] * a[1], 0.01));
    if (s > 0) {
      // no further than a body goes: past that it only sinks, and the hand ends up lower
      const by = Math.min(s, Math.max(0, 0.16 - this.went));
      this.went += by;
      o[H.fwd] += by * 100 * w;
      r.trunk(o);
    }
    if (!this.usual) return;
    // a child reaches up for it: the hop goes as high as it takes
    r.place(BONE.clavR);
    r.place(g.a);
    sub(a, this.rel, r.wp[g.a]);
    const up = clamp(a[1] - Math.sqrt(Math.max(R * R - a[0] * a[0] - a[2] * a[2], 0.01)), 0, 0.56 - this.rose);
    if (up <= 0) return;
    this.rose += up;
    o[H.up] += up * 100 * w;
    r.trunk(o);
  }
  /**
   * The way of the throwing hand. The player looks from behind, so it stays on its own side of the head all the way: from where it was held
   * back a little beside the ear, then up and forward past it, faster and faster, to where the ball leaves. w: how firmly it must be there
   */
  pastTheEar(p, q, r, o, w, dt) {
    const H = this.rig.wp[BONE.head],
      yaw = this.aimed(p, q),
      before = q.kind === 'wind' || q.t < 1e-6,
      s = Math.sin(yaw),
      k = Math.cos(yaw),
      // from the head, turned the way the throw goes: to the left, up, ahead
      see = (o, v) => {
        const x = v[0] - H[0],
          z = v[2] - H[2];
        return set(o, x * k - z * s, v[1] - H[1], x * s + z * k);
      },
      G = r.goal,
      L0 = (this.whip ||= v3()); // the hand from the shoulder, a moment ago
    // where the pose has the hand
    const near = r.near;
    r.w = 0;
    this.rig.arm(r, o);
    r.near = near;
    this.rig.handAt(b, r);
    const S0 = see(v3(), this.rig.wp[r.a]);
    see(b, b);
    see(c, this.rel);
    if (q.kind === 'wind') cpy(G, b);
    else if (before) {
      const S = (q.from ||= see(v3(), add(v3(), H, this.held))),
        u = clamp(1 + q.t / q.lead),
        v = Math.pow(u, 1.5);
      if (q.lob) {
        // a pendulum: from behind, down past the hip and up in front. All of the way is shared out, most of it to the end
        const A_ = sub(v3(), S, S0),
          D = set(v3(), -0.12, -1, 0.15),
          Z = sub(v3(), c, S0),
          a1 = angle(A_, D),
          a2 = angle(D, Z),
          go = (a1 + a2) * (u < 2 / 3 ? 0.36 * Math.pow(u * 1.5, 1.2) : lerp(0.36, 1, u * 3 - 2)),
          l = lerp(len(A_), len(Z), v);
        if (go < a1) swing(G, A_, D, go / a1);
        else swing(G, D, Z, a2 > 0 ? (go - a1) / a2 : 1);
        for (let i = 0; i < 3; i++) G[i] = S0[i] + G[i] * l;
      } else if (q.sig) for (let i = 0; i < 3; i++) G[i] = lerp(b[i], c[i], w);
      else {
        set(G, Math.min(S[0], c[0]) - 0.04, Math.min(S[1], c[1]) - 0.1, S[2] - 0.3);
        for (let i = 0; i < 3; i++) G[i] = (1 - v) * (1 - v) * S[i] + 2 * v * (1 - v) * G[i] + v * v * c[i];
      }
    } else if (q.free && !q.busy) cpy(G, b);
    else {
      // after clapping or dusting off it comes from there
      if (q.busy) sub(L0, see(L0, add(L0, H, this.held)), S0), (q.busy = q.free = false);
      // and afterwards it swings on, round the shoulder and out in front, not faster than an arm: no short cut past the chin
      sub(c, b, S0);
      if (this.stubby) c[1] = Math.min(c[1], 0); // short arms swing on level: higher up is their own big head
      const l0 = len(L0) || 1,
        l1 = len(c) || 1,
        most = (10.2 * dt) / this.fit.size,
        n = Math.min(1, most / (angle(L0, c) * l0 + Math.abs(l1 - l0) + 1e-6)),
        l = lerp(l0, l1, n);
      swing(G, L0, c, n);
      if (q.lob) G[2] = Math.max(G[2], 0.12); // an arm left up there stays in front: behind the shoulder it would be wrung
      for (let i = 0; i < 3; i++) G[i] = S0[i] + G[i] * l;
      if (n === 1) q.free = true;
    }
    // as wide as the head is, and more where the camera, over one shoulder or the other, sees it nearer to the head than it is
    const wide = this.beside(),
      need = (wide + Math.max(-0.45 * G[2], 0.42 * G[2])) * ease(-0.36, -0.14, G[1] / Math.max(1, this.skull || 1));
    G[0] = Math.min(
      G[0],
      lerp(-need, G[0], q.kind === 'wind' ? 0 : before ? ease(-0.017, 0, q.t) : 1 - ease(0, 0.017, q.t)),
    );
    sub(L0, G, S0);
    set(G, H[0] + G[0] * k + G[2] * s, H[1] + G[1], H[2] - G[0] * s + G[2] * k);
    r.w = 1;
  }
  /**
   * The ball leaves where the simulation says. Is that too near to the head, or on the wrong side of it (it has no left-handers yet),
   * then head and shoulders lean away, and the arm comes over the top
   */
  leanAway(p, q, o) {
    if (q?.kind !== 'throw' || q.back) return;
    const r = this.rig,
      w = ease(-q.lead, -0.01, q.t) * (1 - ease(0.03, 0.34, q.t));
    if (w <= 0) return;
    // the way the throw goes, seen from the body, which may still be turning
    const yaw = this.aimed(p, q),
      s = Math.sin(yaw),
      k = Math.cos(yaw);
    if (q.t < 1e-6) {
      this.relAt(p, q, Math.max(0, -q.t));
      const h = r.wp[BONE.head],
        x = this.rel[0] - h[0],
        z = this.rel[2] - h[2];
      q.away = clamp(this.beside() + x * k - z * s + 0.35 * Math.max(0, x * s + z * k), 0, 0.46);
    }
    const by = (q.away || 0) * w * 100;
    if (by < 0.1) return;
    o[H.left] += by * 0.3 * k;
    o[H.fwd] -= by * 0.3 * s;
    o[H.lean] += by * 0.35 * k;
    o[B.lean] += by * 0.75 * k;
    o[K.tilt] += by * 0.3 * k;
    o[H.tilt] -= by * 0.35 * s;
    o[B.bend] -= by * 0.75 * s;
    r.trunk(o);
  }
  /** the way the throw goes, seen from the body. Kept after it has left: a runner turns back to where they are running */
  aimed(p, q) {
    if (q.kind === 'wind' || p.thr > 0 || q.aim === undefined) q.aim = (this.real.look ?? this.real.yaw) * this.fit.m;
    return q.aim - this.face;
  }
  /** how far beside the middle of the head a hand with a ball is clear of it, metres: half a head, half a ball, a finger */
  beside() {
    const hair = WEAR[this.who] || [0, 0, 0, 0];
    return 0.132 * (this.skull || 1) + Math.max(hair[3], hair[2] * 0.7) + Math.max(this.rig.ballR, 0.045) + 0.015;
  }
  /** how firmly the hands are on the edge during a vault or a mantle, 0..1 */
  gripW(p) {
    const u = clamp(this.modeU(p));
    return this.now === 'vault' ? bump(0.04, 0.3, 0.5, 0.72, u) : this.now === 'mantle' ? 1 - ease(0.6, 0.78, u) : 0;
  }
  /** weight on the hands: the shoulders come down until straight arms reach the edge, wherever the simulation has the body */
  leanOn(p, ctx, o) {
    const w = this.gripW(p);
    if (w <= 0) return;
    const r = this.rig,
      v = this.vault;
    for (let pass = 0; pass < 2; pass++) {
      let need = 0,
        edge = 0;
      for (const g of r.arms) {
        if (this.now === 'vault' && !v.kong && g.s < 0 !== v.right) continue;
        const e = this.edge(p, ctx, g.s * (this.now === 'mantle' ? 0.19 : v.kong ? 0.17 : 0.13));
        this.toBody(a, e[0], e[1], e[2]);
        r.place(g.s > 0 ? BONE.clavL : BONE.clavR);
        r.place(g.a);
        const S = r.wp[g.a],
          L_ = (g.l1 + g.l2) * 0.97,
          x = a[0] - S[0],
          z = a[2] - S[2];
        need = Math.max(need, S[1] - a[1] - 0.05 - Math.sqrt(Math.max(L_ * L_ - x * x - z * z, 0.03)));
        edge = a[1];
      }
      if (need < 0.005) return;
      if (pass === 0) {
        // down, but still sitting above the wall
        const most =
          this.now === 'vault'
            ? Math.max(0, Math.min(r.wp[BONE.hips][1] - edge - 0.2, (o[H.up] - this.hipLow) / 100))
            : 0.5;
        o[H.up] -= Math.min(need, most) * 100 * w;
      } else if (this.now === 'vault' && !v.kong) {
        // one hand: the ribs tip over towards it, the hips stay out
        o[B.lean] += (v.right ? -1 : 1) * clamp(need * 130, 0, 26) * w;
        o[H.tilt] += clamp(need * 60, 0, 14) * w;
      } else o[H.tilt] += clamp(need * 150, 0, 42) * w; // and the rest by bending over it
      r.trunk(o);
    }
  }
  // ---- 5b: hands on things -------------------------------------------------------------------------------------------------
  toBody(o, x, y, z) {
    const s = Math.sin(this.face),
      k = Math.cos(this.face),
      dx = x - this.x,
      dz = z - this.z;
    return set(o, dx * k - dz * s, y - this.y, dx * s + dz * k);
  }
  toWorld(o, v) {
    const s = Math.sin(this.face),
      k = Math.cos(this.face),
      x = v[0],
      z = v[2];
    return set(o, this.x + x * k + z * s, this.y + v[1], this.z - x * s + z * k);
  }
  /** hands meet in front of the chest: clapping, or brushing the dust off, one past the other */
  palms(l, r, o, t_, dt, dust) {
    const t = (t_ % 0.24) / 0.24,
      gap = dust ? 0.014 : 0.012 + 0.13 * Math.pow(Math.abs(Math.sin(Math.PI * (t - 0.46))), 0.8),
      y = this.high(1.2) + o[H.up] / 100,
      by = dust ? 0.075 * Math.cos(((t_ - dust[0]) / 0.17) * Math.PI) : 0;
    set(l.goal, gap + 0.01, y + by, 0.33);
    set(r.goal, -gap + 0.01, y - by, 0.33);
    l.how = r.how = 'palm';
    l.w = r.w = this.clapW = damp(this.clapW || 0, 1, 14, dt);
  }
  clapping(q) {
    if (q?.kind !== 'emote' || q.wait > 0) return false;
    const E = this.feeling(q.name);
    return E.hands === 'clap' && within(E.claps, q.t);
  }
  hands(dt, view, ctx) {
    this.dt_ = dt;
    const p = view.p,
      o = this.pose,
      [l, r] = this.rig.arms,
      q = this.act;
    for (const g of [l, r]) {
      g.w = 0;
      g.w2 = 0;
      g.how = 'grip';
      g.calm = q?.kind === 'throw' || q?.kind === 'wind' ? 0 : 14 * dt; // but for a throw no elbow swings round in a tick
    }
    if (this.stubby && (q?.kind === 'throw' || q?.kind === 'wind')) {
      // the other arm swings along below the jaw: raised as others raise it, it would be in the cheek, and forced down it is wrung
      o[C.L.fwd] = Math.min(o[C.L.fwd], 50);
      o[C.L.out] = Math.min(o[C.L.out], 50);
    }
    if (this.wl > 0 || this.wr > 0) {
      const G = this.sHand.x;
      set(l.goal, G[0], G[1], G[2]);
      set(r.goal, G[3], G[4], G[5]);
      l.w = this.wl;
      r.w = this.wr;
    }
    if (q?.kind === 'throw') {
      const left = -q.t; // seconds until the ball leaves
      if (left > -1e-6) {
        this.relAt(p, q, left);
      }
      const w = left > 0 ? ease(Math.min(q.lob ? 0.028 : 0.045, q.lead * 0.8), 0.003, left) : 1 - ease(0, 0.075, -left);
      if (q.back) {
        if (w > 0) {
          cpy(r.goal, this.rel);
          r.w = w;
        }
      } else this.pastTheEar(p, q, r, o, w, dt);
      const E = q.sig;
      if (E && !this.m.go && ((E.claps && within(E.claps, q.t)) || (E.dust && within(E.dust, q.t))))
        this.palms(l, r, o, q.t, dt, E.dust), (q.busy = true);
    } else if (this.clapping(q)) {
      this.palms(l, r, o, q.t, dt);
    } else {
      this.clapW = 0;
      if (q?.kind === 'wind' && !q.back && (!q.sig?.two || q.sig === this.usual)) this.pastTheEar(p, q, r, o, 0, dt);
    }
    this.lunge(dt, l, r);
    this.touches(dt, l, r);
    this.parkourHands(l, r, p, ctx);
    // nothing goes through the head: neither the places the hands go to, nor the arms on their way there
    this.clear.wear = WEAR[this.who];
    const big = (this.skull = (this.rig.body.head * this.headK) / BODY.head),
      thrown = q?.kind === 'throw' ? ease(-0.017, -0.004, q.t) * (1 - ease(0, 0.02, q.t)) : 0, // the hand has to be where the ball leaves
      flat = this.habit ? 0.03 : 0.012, // a scratching hand moves, so it stays further off
      holds = !!ctx.hold || (q?.kind === 'throw' && q.t < 0),
      fixed = this.now === 'hang' || this.now === 'mantle' || this.now === 'vault';
    if (r.w > 0 && q?.kind !== 'throw') {
      if (!fixed && r.how === 'grip') this.roomFor(r);
      this.clear.outside(this.rig, r.goal, r.how === 'grip' ? this.rig.ballR : flat, big, -1);
    }
    this.rig.arm(r, o);
    this.clear.arm(this.rig, r, big, holds, fixed ? r.w : thrown, dt);
    sub(this.held, this.rig.handAt(this.held, r), this.rig.wp[BONE.head]);
    this.holdSig(l);
    if (l.w > 0 && this.now !== 'hang') {
      if (!fixed && l.how === 'grip' && q?.kind !== 'wind') this.roomFor(l);
      this.clear.outside(this.rig, l.goal, l.how === 'grip' ? this.rig.ballR : flat, big, 1);
    }
    this.rig.arm(l, o);
    this.clear.arm(this.rig, l, big, false, fixed ? l.w : 0, dt);
    this.hangBy(l, r, ctx, big, dt);
    // hands meet the floor, they do not go through it
    if (this.now === 'roll' || this.now === 'stand' || this.now === 'duck')
      for (const g of [l, r]) {
        this.rig.handAt(a, g, 'palm', 0);
        if (a[1] > 0.035 || g.w > 0.5) continue;
        set(g.goal, a[0], 0.035, a[2]);
        g.how = 'palm';
        g.w = 1;
        this.rig.arm(g, o);
      }
  }
  /** no hand gets to its own shoulder: a place too near to it goes out and ahead, or the elbow turns over looking for a way */
  roomFor(g, near = NEAR, up = 0, ahead = 0.65) {
    const least = near * (g.l1 + g.l2);
    sub(a, g.goal, this.rig.wp[g.a]);
    if (this.stubby && ahead) {
      // arms this short go up beside the face, never over or behind the head
      a[1] = Math.min(a[1], BESIDE[0]);
      a[2] = Math.max(a[2], BESIDE[1]);
    } else if (ahead) {
      // in front an arm crosses to the other side. The further back, the more it keeps to its own: no hand gets behind the head
      const beside = 0.132 * this.skull + this.rig.ballR - Math.abs(this.rig.wp[g.a][0]),
        own = lerp(-0.5, clamp(beside, 0.06, 0.25), ease(0.2, -0.06, a[2]));
      a[0] = g.s * Math.max(g.s * a[0], own);
    }
    add(g.goal, this.rig.wp[g.a], a, 1);
    const d = len(a);
    if (d >= least) return;
    const k = least - d;
    a[0] += g.s * 0.75 * k;
    a[1] += up * k;
    a[2] += ahead * k;
    add(g.goal, this.rig.wp[g.a], a, least / (len(a) || 1));
  }
  /** a signature throw held ready: the left hand on the ball, or on the floor */
  holdSig(l) {
    const q = this.act,
      g = q?.sig;
    if (g?.draws && q.kind === 'wind') {
      // a big circle in the air, one finger out: once round to begin with, then slowly over it again
      const D = g.draws,
        n = q.t / D.time,
        u = TAU * (n < 1 ? n * (2 - n) * 0.92 + n * n * 0.08 : 1 + (n - 1) * 0.16);
      set(l.goal, D.x + D.r * Math.sin(u), this.high(D.y) + D.r * Math.cos(u), D.z);
      l.how = 'grip';
      l.w = ease(0, 0.14, q.t);
      return;
    }
    if (!g || (q.kind !== 'wind' && !(g.two && q.t < 0))) return;
    const w = q.kind === 'wind' ? ease(0, 0.2, q.t) : 1 - ease(-0.02, 0, q.t);
    if (g.two) {
      this.rig.handAt(a, this.rig.arms[1], 'grip', this.rig.ballR);
      const R = this.rig.ballR + 0.012;
      set(l.goal, a[0] + R, a[1] - R * 0.2, a[2]);
      l.how = 'palm';
      l.w = w;
    } else if (g.rest === 'floor') {
      set(l.goal, 0.16, 0.02, 0.36);
      this.lay(l, w);
    }
  }
  /** at the limit the arm is straight: the hips go wherever that takes, and come back afterwards */
  lunge(dt, l, r) {
    const S = this.shift,
      q = this.got,
      g = this.reaching && !this.reaching.two ? (this.reaching.left ? l : r) : l.w > r.w ? l : r,
      on = this.reaching && g.w > 0.4 && !this.m.go && !this.m.free && (!q || q.t < 0.12 + 0.2 * q.far),
      far = on ? this.reachFar(g.goal[0], g.goal[1], g.goal[2]) * (q ? 1 : 0.3 + 0.7 * this.soon) : 0;
    if (far > 0.02) {
      sub(a, g.goal, this.rig.wp[g.a]);
      const d = len(a) || 1,
        e = q ? 0 : ((d - (g.l1 + g.l2 + 0.1)) / d) * far * (1 - Math.exp(-16 * dt)); // once it is caught the arm bends, the body stays
      S[0] = clamp(S[0] + a[0] * e, -0.38, 0.38);
      S[1] = clamp(S[1] + a[1] * e, -0.14, 0.03);
      S[2] = clamp(S[2] + a[2] * e, -0.36, 0.3);
    } else {
      const k = Math.exp(-7 * dt);
      for (let i = 0; i < 3; i++) S[i] *= k;
    }
  }
  /** a hand on the hip is ON the hip, whatever the size of this body */
  touches(dt, l, r) {
    const q = this.act;
    let L_ = null,
      R_ = null,
      hz = 7;
    if (q?.kind === 'emote' && !(q.wait > 0)) {
      const E = this.feeling(q.name).touch;
      if (E && q.t > E.from && q.t < E.to) {
        L_ = E.L;
        R_ = E.R;
        hz = 16;
      }
    } else if (q?.kind === 'wind' && this.sig) {
      if (L.SPOTS[this.sig.rest]) L_ = this.sig.rest;
      hz = 16;
    } else if (!q && !this.got && this.now === 'stand' && this.key.startsWith('stand')) {
      const h = this.habit && L.HABITS[this.habit.name].touch,
        T_ = L.TOUCH[this.who]?.[this.idle.i];
      if (h) {
        if ((this.habit.t > h.from && this.habit.t < h.to) || this.rests) L_ = h.L;
      } else if (T_) {
        // a head that rolls or looks about takes no hand along: it lets go
        L_ = this.habit && L.SPOTS[T_.L]?.[0] === 'head' ? null : T_.L;
        if (!this.ctx_.hold) R_ = T_.R;
      }
    }
    const h_ = this.habit && L.HABITS[this.habit.name].touch ? L.HABITS[this.habit.name].clip.end : 0;
    for (const g of [l, r]) {
      const t_ = (g.s > 0 ? L_ : R_) || null,
        t = this.stubby && (t_ === 'nape' || t_ === 'head') ? null : t_,
        k = g.s > 0 ? 0 : 1;
      if (t && t !== this.on[k] && this.onW[k] < 0.05) this.on[k] = t;
      const same = t && t === this.on[k];
      this.onW[k] = damp(this.onW[k], same ? 1 : 0, same ? hz : 20, dt);
      const w = ease(0, 1, this.onW[k]);
      if (w < 0.002 || g.w > 0) continue;
      const [bone, x, y, z] = L.SPOTS[this.on[k]],
        big = bone === 'head' ? this.rig.body.head * this.headK : 1,
        wide = bone === 'hips' ? this.rig.body.width - 0.085 : 0;
      // the way to the back of the head goes out and round, not straight through it
      const round = bone === 'head' ? 0.34 * (1 - w) : 0;
      const rub =
        h_ && this.rests && g.s > 0 ? 0.014 * Math.sin(this.habit.t * 26) * Math.sin((Math.PI * this.habit.t) / h_) : 0;
      set(a, g.s * (x * big + wide + round), y * big + rub, z * big);
      qrot(a, this.rig.wq[BONE[bone]], a);
      add(g.goal, a, this.rig.wp[BONE[bone]]);
      g.how = 'palm';
      // the pose brings the hand there, this only lays it down. A pose that has it somewhere else, on the way there or stretching, is
      // left alone: an arm pulled down from overhead by its hand turns right round in the shoulder
      g.w = 0;
      this.rig.armPose(g, this.pose);
      this.rig.handAt(b, g, 'palm');
      g.w = w * (1 - ease(LAY[0], LAY[1], dist(b, g.goal)));
      if (bone === 'head') this.roomFor(g, lerp(0.62, 0.4, w), 0.65, 0); // out and up on the way there
    }
  }
  parkourHands(l, r, p, ctx) {
    const n = this.now,
      gy = (x, y, z) => (ctx.ground ? ctx.ground(x, y, z) : p.gy);
    if (n === 'vault') {
      const w = this.gripW(p),
        v = this.vault;
      if (w <= 0) return;
      for (const g of [l, r]) {
        if (!v.kong && (g === l) === v.right) continue;
        const e = this.edge(p, ctx, g.s * (v.kong ? 0.17 : 0.13));
        this.toBody(g.goal, e[0], e[1], e[2]);
        this.lay(g, w);
      }
    } else if (n === 'mantle' || n === 'hang') {
      const u = n === 'hang' ? 0 : clamp(this.modeU(p)),
        w = n === 'hang' ? ease(0, 0.09, this.modeAt) : 1 - ease(0.6, 0.76, u);
      if (w <= 0) return;
      const on = n === 'hang' && ctx.edge;
      if (on) this.shimmy(p, on);
      for (const g of [l, r]) {
        if (on) this.onEdge(g, on);
        else {
          const e = this.edge(p, ctx, g.s * 0.19, n === 'hang');
          this.toBody(g.goal, e[0], e[1], e[2]);
        }
        g.how = 'palm';
        if (on) this.lay(g, w);
        else g.w = w;
      }
    } else if (n === 'slide') {
      const g = r,
        w = ease(0.05, 0.22, this.modeAt);
      set(a, -0.42, 0, -0.42);
      this.toWorld(b, a);
      set(g.goal, a[0], gy(b[0], this.y, b[2]) - this.y + 0.02, a[2]);
      this.lay(g, w);
    } else if (n === 'wall') {
      const right = this.air.wallSide < 0,
        g = right ? r : l;
      set(g.goal, g.s * (this.wallD + 0.0), this.high(1.3) + 0.05 * Math.sin(this.t * 9), 0.24);
      g.how = 'palm';
      g.w = 0.85 * ease(0, 0.12, this.modeAt);
    } else if (this.landing.hard > 0 && this.landing.t < 0.6 && !this.m.free && !this.m.go) {
      const w = this.landing.hard * bump(0.02, 0.09, 0.2, 0.42, this.landing.t);
      if (w > 0) {
        set(r.goal, -0.2, 0.02, 0.36);
        this.lay(r, w);
      }
    }
  }
  /** palm down flat, fingers forward */
  lay(g, w) {
    g.how = 'palm';
    g.w = w;
    // from rest (fingers down and out, palm in) to flat on something
    qaxis(qa, 0, 1, 0, g.s * 0.25 - (g.s * Math.PI) / 2);
    qmul(g.turn, qa, qaxis(qb, 0, 0, 1, g.s * (Math.PI / 4)));
    g.w2 = w * 0.9;
  }
  /**
   * From the edge the body hangs on long arms, a little bent so that the elbows go round the head: as far out as a big head needs and as
   * near as short arms need. Arms that do not get past their own head at all hold on with the chin above the edge
   */
  hangBy(l, r, ctx, big, dt) {
    const h = this.hung;
    if (this.now !== 'hang' || !ctx.edge) {
      for (let i = 0; i < 2; i++) h[i] = Math.abs(h[i]) < 1e-4 ? 0 : damp(h[i], 0, 12, dt);
      return;
    }
    const W = this.rig.wp,
      hand = 0.075 * this.rig.body.hand, // from the wrist to the middle of the palm
      sy = (W[l.a][1] + W[r.a][1]) / 2,
      sz = (W[l.a][2] + W[r.a][2]) / 2,
      dx = this.handSide() - Math.abs(W[l.a][0] - W[r.a][0]) / 2,
      long = 0.86 * (l.l1 + l.l2),
      room = Math.sqrt(Math.max(long * long - dx * dx, 0.001)),
      z = this.edgeZ + this.lap() - hand - sz, // from shoulder to wrist, ahead
      face = W[BONE.head][2] - sz + 0.126 * big + 0.015,
      to = Math.min(0.98 * room, Math.max(face + this.lap() - hand, Math.min(z, 0.62 * room))),
      k = 1 - Math.exp(-18 * dt);
    h[0] = clamp(h[0] + (this.edgeY - (this.stubby ? -0.04 : Math.sqrt(room * room - to * to)) - sy) * k, -1.6, 1.6);
    h[1] = clamp(h[1] + (z - to) * k, -0.3, 0.5);
  }
  /** how far from the middle a hand holds on: beside the head, however big. Arms too short for that hold on under the chin */
  handSide() {
    return this.stubby ? 0.17 : Math.max(0.19, 0.14 * (this.skull || 1) + 0.09);
  }
  /** how far over the edge the middle of the palm is */
  lap() {
    return this.stubby ? 0.025 : 0.05;
  }
  /** along the edge: how far, to the left. The hands go by it, one after the other */
  shimmy(p, E) {
    const dt = this.dt_,
      dx = -E.nx * this.fit.m, // (nx, nz) points away from the wall
      dz = -E.nz,
      v = p.vx * dz - p.vz * dx;
    this.along = (this.along || 0) + v * dt;
    this.going = damp(this.going || 0, Math.abs(v) > 0.05 ? Math.sign(v) : 0, 9, dt);
  }
  /** this hand's place on the edge. It stays where it is while the body goes on, then lets go and takes the next place */
  onEdge(g, E) {
    const S = this.fit.size,
      m = this.fit.m,
      dx = -E.nx * m,
      dz = -E.nz,
      L_ = this.stubby ? 0.1 : 0.2,
      over = this.lap(),
      way = this.going < 0 ? -1 : 1,
      x = (way * this.along) / L_ + (g.s > 0 ? 0 : 0.5),
      u = x - Math.floor(x),
      hold = 0.7,
      go = u < hold ? 0 : ease(hold, 1, u),
      by = (u < hold ? 0.5 - u / hold : go - 0.5) * hold * L_ * this.going,
      side = g.s * this.handSide() + by,
      lift = u < hold ? 0 : 0.06 * Math.sin((Math.PI * (u - hold)) / (1 - hold)) * Math.abs(this.going);
    this.toBody(g.goal, (E.x / S) * m + dz * side + dx * over, E.y / S + 0.012 + lift, E.z / S - dx * side + dz * over);
    this.edgeZ = g.goal[2] - over;
    this.edgeY = g.goal[1] - lift;
  }
  /** the real edge being climbed over, `side` metres to the left of the middle: found by feeling for it from start to end */
  edge(p, ctx, side, hang) {
    const e = (this.e_ ||= v3());
    let dx = p.cx - p.ax,
      dz = p.cz - p.az,
      l = Math.hypot(dx, dz);
    if (hang || l < 0.05) {
      // hanging: the edge is on the other side of the wall's normal
      dx = -p.wx;
      dz = -p.wz;
      l = Math.hypot(dx, dz) || 1;
    }
    dx /= l;
    dz /= l;
    const lx = dz * side,
      lz = -dx * side,
      x0 = hang ? p.x : p.ax,
      z0 = hang ? p.z : p.az;
    if (this.edgeKey !== this.now + side || this.modeAt < 0.02) {
      const at = (this.edges ||= {}),
        from = hang ? this.y + 2.4 : Math.max(p.by, p.cy, p.ay) + 0.6,
        low = hang ? this.y + 0.9 : p.ay + 0.25;
      let hit = null;
      if (ctx.ground)
        for (let s = 0.05; s < Math.max(l, 0.9) && !hit; s += 0.03) {
          const y = ctx.ground(x0 + dx * s + lx, from, z0 + dz * s + lz);
          if (y > low && y < from - 0.02) hit = [x0 + dx * (s + 0.05) + lx, y, z0 + dz * (s + 0.05) + lz];
        }
      at[side] =
        hit || (hang ? [x0 + dx * 0.33 + lx, this.y + 1.95, z0 + dz * 0.33 + lz] : [p.bx + lx, p.by, p.bz + lz]);
      if (this.modeAt >= 0.02) this.edgeKey = this.now + side;
    }
    const h = this.edges[side];
    return set(e, h[0], h[1], h[2]);
  }
  // ---- the ball in the hand ------------------------------------------------------------------------------------------------
  carryBall(dt, ctx) {
    const [l, r] = this.rig.arms,
      q = this.toss;
    this.rig.handAt(a, r, 'grip', this.rig.ballR);
    if (this.carry < 1) {
      this.rig.handAt(b, l, 'grip', this.rig.ballR);
      for (let j = 0; j < 3; j++) a[j] = lerp(b[j], a[j], this.carry);
    }
    if (this.got && this.got.t <= dt * 1.01 + 1e-9) {
      const g = this.got.p;
      set(this.bo, g[0] - a[0], g[1] - a[1], g[2] - a[2]);
      if (len(this.bo) > 1.6) set(this.bo, 0, 0, 0);
    } else {
      const e = Math.exp(-24 * dt);
      for (let j = 0; j < 3; j++) this.bo[j] *= e;
    }
    add(a, a, this.bo);
    // still on its way to the hand, it goes round the face and round the chest
    if ((this.got || len(this.bo) > 1e-3) && this.act?.kind !== 'throw') {
      if (len(this.bo) > 1e-3) for (let i = 0; i < 3; i++) this.clear.round(this.rig, a, this.rig.ballR, -1);
      this.clear.outside(this.rig, a, this.rig.ballR, this.skull, -1);
    }
    this.toWorld(this.ball, a);
    // flipping it up and catching it, while there is nothing better to do
    if (!ctx.hold || this.act || this.got || this.speed > 0.4 || this.habit || ctx.busy || !ctx.idle) {
      q.t = -1;
      q.wait = 1.4 + Math.random() * 2;
      q.h = damp(q.h, 0, 18, dt);
    } else if (q.t < 0) {
      if ((q.wait -= dt * T.anim.fidget) < 0) {
        q.t = 0;
        q.size = 0.1 + Math.random() * 0.24;
        q.again = Math.random() < 0.55;
      }
    } else {
      q.t += dt;
      const fly = Math.sqrt((8 * q.size) / 9.81),
        t = q.t - 0.16;
      // the wrist dips, flicks, and gives as it lands
      const dip = t < 0 ? bump(0, 0.09, 0.1, 0.16, q.t) : bump(fly - 0.02, fly + 0.05, fly + 0.06, fly + 0.24, t),
        flick = bump(-0.02, 0.03, 0.05, 0.2, t);
      this.sArm.kick(2, (flick * 260 - dip * 210) * dt * 8);
      q.h = t > 0 && t < fly ? 0.5 * 9.81 * t * (fly - t) : 0;
      if (t > fly + 0.24) {
        q.t = -1;
        q.wait = q.again ? 0.12 : 2 + Math.random() * 3.5;
      }
    }
    if (q.h > 0) {
      // up past the side of the head, however big that is
      a[1] += q.h;
      this.clear.outside(this.rig, a, this.rig.ballR, this.skull, -1);
      this.toWorld(this.ball, a);
    }
  }
  // ---- 6: the face ---------------------------------------------------------------------------------------------------------
  feel(dt, p, ctx) {
    const f = this.face3;
    if (!f) return;
    const q = this.act;
    let mood = ctx.mood || null;
    if (!mood)
      mood =
        q?.kind === 'emote' && !(q.wait > 0)
          ? q.t < this.feeling(q.name).wow
            ? 'wow'
            : this.feeling(q.name).face
          : q?.kind === 'fumble' || q?.kind === 'whiff'
            ? 'wince'
            : this.lost < 1.4
              ? 'sad'
              : ctx.sad > 0.3
                ? this.who === 'guard'
                  ? 'sleepy'
                  : 'sad'
                : q?.kind === 'throw' && q.t < 0.25
                  ? 'wince'
                  : q?.kind === 'wind'
                    ? 'focus'
                    : this.got && this.got.t < 0.45
                      ? 'wow'
                      : this.got
                        ? 'happy'
                        : ctx.ready
                          ? 'focus'
                          : this.landing.t < 0.25 && this.landing.k > 0.8
                            ? 'wince'
                            : this.style.face || 'neutral';
    if (this.own && q?.kind === 'throw' && q.t > 0) mood = q.sig?.claps && q.t > q.sig.claps[0] ? 'happy' : 'wow';
    if (this.own) mood = (this.now === 'air' && 'wow') || this.own.MOOD[mood] || mood;
    if (mood !== this.mood_) f.set((this.mood_ = mood), 1);
    f.look(this.eyeX || 0, this.eyeY || 0);
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = Math.random() < 0.2 ? 0.12 : 1.6 + Math.random() * 3.4;
    f.blink(this.blink < 0 ? Math.sin((Math.PI * -this.blink) / 0.13) : 0);
    f.update?.(dt);
    void p;
  }
}
const ROUND = [
  [BONE.head, 0.17 * BODY.head], // times how big theirs is
  [BONE.neck, 0.1],
  [BONE.chest, 0.13],
  [BONE.spine, 0.12],
  [BONE.hips, 0.13],
];
const SIDE = new Float64Array(NC),
  NOT_R = mask({ all: 1, R: 0 }),
  NOT_ARMS = mask({ all: 1, L: 0, R: 0 }),
  NOT_HANDS = mask({ all: 1, L: 0, R: 0 });
export { BONE };
