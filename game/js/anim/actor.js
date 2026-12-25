// A person in the game: a body (body/body.js) moved by an Animator. The same outside face as the old Actor in people.js:
// the rules write what they want (hold, reach, look, wind, sad ...) and call throwNow, catchNow, emote; nothing here is a rule.
//
//   const a = new Actor({ look, id });  a.phys = physics;  scene.add(a.root)
//   a.view = session.view(slot); a.alpha = session.alpha;      for people in the simulation, each frame
//   a.update(dt, groundHeight)                                 without a view (guards), pos, vel and yaw say it all
import { THREE } from '../render.js';
import { MOVE, BALL } from '../sim/state.js';
import { Animator } from './animator.js';
import { makeBody } from './whichbody.js';
import { clamp, ease, TAU } from './math.js';
import { edgeOf } from '../sim/mover.js';
const V = () => new THREE.Vector3();
const MOODS = ['neutral', 'happy', 'grin', 'focus', 'wow', 'sad', 'smug', 'wince', 'sleepy'];
const SPIN = 0.55;
/** names the old rig used, for whoever still asks */
const OLD = { armL: 'uparmL', armR: 'uparmR', foreL: 'forearmL', foreR: 'forearmR' };
export class Actor {
  constructor(o = {}, id = o.id) {
    const look = o.look ?? id;
    this.id = id;
    this.body = makeBody(typeof look === 'string' ? { id: look } : look);
    this.root = this.body.root;
    this.bones = this.body.bones.list;
    this.B = { ...this.body.bones.by };
    this.hips = this.B.hips;
    for (const k in OLD) this.B[k] ||= this.B[OLD[k]];
    this.an = new Animator(this.bones, this.body.face, o.moves || id);
    this.an.suit({ left: o.hand === 'left', size: this.body.size, head: this.body.look?.head, rest: this.body.rest });
    this.at = {};
    this.an.onstep = (f, v) => this.onstep?.(f, v);
    this.phys = null;
    this.edge = {};
    this.view = null;
    this.alpha = 1;
    Object.assign(this, {
      pos: V(),
      vel: V(),
      hand: V(),
      yaw: 0,
      gy: 0,
      // what the rules want
      hold: 1,
      two: false,
      reach: null,
      look: null,
      wantReady: false,
      wind: 0,
      full: 0,
      back: 0,
      crouch: 0,
      sad: 0,
      cheer: 0,
      mood: null,
      spinT: 0,
      far: 1,
      // what the rules read
      speed: 0,
      swing: 9,
      grab: 9,
      em: null,
      emT: 0,
      emD: 0,
      hopped: 0,
    });
    const an = this.an;
    this.sp = {
      R: { kick: (k) => an.knock(k[1], k[2], false) },
      L: { kick: (k) => an.knock(k[1], k[2], true) },
      body: { kick: (k) => an.jolt(k[3] || 0) },
    };
    // the animator reads a player and a ball; these are filled in every frame
    this.p = {
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      look: 0,
      gy: 0,
      mode: 0,
      wind: 0,
      windT: 0,
      thr: 0,
      power: 0,
      back: 0,
      lob: 0,
      fall: 0,
    };
    this.b = { mode: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, grav: 1, r: 0.033 };
    this.v = { p: this.p, b: this.b, x: 0, y: 0, z: 0, bx: 0, by: 0, bz: 0 };
    this.lastReach = null;
    this.ctx = {
      alpha: 1,
      ground: (x, y, z) => (this.phys ? this.phys.ground(x, y + 0.6, z, this.phys.now, 'crew') : this.gy),
      near: (x, y, z) => (this.phys ? this.phys.near(x, y, z, this.phys.now, 'crew') : FAR),
      look: null,
      hold: true,
      ready: false,
      reach: false,
      idle: true,
      busy: false,
      sad: 0,
      crouch: 0,
      mood: null,
      spin: 0,
    };
  }
  /** which way the body is really facing, smoothed. Writing it turns the body at once */
  get face() {
    return this.an.face * this.an.fit.m;
  }
  set face(v) {
    this.an.turnTo(v);
    this.root.rotation.y = v;
  }
  /** footfalls so far, for whoever makes the sound */
  get steps() {
    return this.an.steps;
  }
  /** the arm goes now. A player's throw is timed by the simulation; for anybody else the ball leaves shortly */
  throwNow() {
    this.swing = 0;
    const p = this.view?.p;
    if (!p || !p.thr)
      this.an.throwNow(
        this.back > 0.5 ? 0.088 : 0.062,
        clamp(this.full || this.wind || 0.6, 0.3, 1),
        this.back > 0.5,
        false,
      );
  }
  /** ball meets hand: v is the ball's velocity, so the arms give with it */
  catchNow(v, how = 0.7) {
    this.grab = 0;
    this.reach = null;
    const p = this.pos,
      q = this.view,
      // without a ball in the simulation (a bird brings it back) it arrives in front of the chest
      s = Math.sin(this.face) * 0.3,
      c = Math.cos(this.face) * 0.3;
    let x = q ? q.bx : NaN,
      y = q?.by,
      z = q?.bz;
    if (!(Math.hypot(x - p.x, y - p.y - 1, z - p.z) < 1.9)) {
      x = p.x + s;
      y = p.y + 1.25;
      z = p.z + c;
    }
    this.an.caught(v.x, v.y, v.z, x, y, z, how);
  }
  /** hands closed on nothing. e: the simulation's whiff event */
  whiff(e) {
    this.an.whiffed(e.why === 'early');
  }
  /** the ball touched the hand and got away */
  fumble() {
    this.an.fumbled();
  }
  emote(n, t) {
    if (this.em && this.emT < 0.25) return;
    this.em = n;
    this.emT = n === 'bail' || n === 'clap' ? 0 : -Math.max(0, 0.3 - this.grab);
    this.emD = t;
    this.an.emote(n, t);
  }
  /** jerk the whole body, e.g. when a shot misses */
  jolt(k) {
    this.an.jolt(k);
  }
  update(dt, groundY = 0) {
    if (!(dt > 0)) return;
    this.swing += dt;
    this.grab += dt;
    if (this.em && (this.emT += dt) >= this.emD) this.em = null;
    if (this.cheer > 0 && !this.em)
      this.emote(this.cheer > 1.7 || Math.random() < 0.5 ? 'big' : 'pump', Math.min(1.5, this.cheer));
    this.cheer = 0;
    if (this.spinT > 0) this.spinT = Math.max(0, this.spinT - dt);
    const { p, b, v, ctx: c, pos } = this,
      w = this.view;
    if (w) {
      Object.assign(p, w.p);
      const q = w.b;
      b.mode = q.mode;
      b.vx = q.vx;
      b.vy = q.vy;
      b.vz = q.vz;
      b.grav = q.grav;
      b.r = q.r;
      v.bx = w.bx;
      v.by = w.by;
      v.bz = w.bz;
      c.alpha = this.alpha;
    } else {
      p.vx = this.vel.x;
      p.vz = this.vel.z;
      p.gy = groundY;
      p.mode = MOVE.GROUND;
      p.x = pos.x;
      p.y = pos.y;
      p.z = pos.z;
      p.look = this.yaw;
      b.mode = this.hold ? BALL.HAND : BALL.NONE;
      c.alpha = 1;
    }
    p.yaw = this.yaw;
    v.x = pos.x;
    v.y = pos.y;
    v.z = pos.z;
    // somebody the simulation does not wind up: the rules say how far
    if (!p.wind && !p.thr && this.wind > 0.12 && this.hold && this.id !== 'you') {
      p.wind = 1;
      p.power = clamp(this.wind);
      p.back = this.back > 0.5 ? 1 : 0;
      p.lob = 0;
    }
    // a ball that is brought back by something flies outside the simulation: go by what the rules say to reach for
    // hands at work: { R or L: where, low: how far down, t: seconds it still counts }
    const J = this.job;
    if (J && (J.t -= dt) < -0.2) this.job = null;
    const r = J ? J.R || J.L : this.reach;
    if (r && b.mode !== BALL.FLY && b.mode !== BALL.LOOSE) {
      const l = this.lastReach;
      b.vx = l ? (r.x - l.x) / dt : 0;
      b.vy = l ? (r.y - l.y) / dt : 0;
      b.vz = l ? (r.z - l.z) / dt : 0;
      b.grav = 0.01;
      v.bx = r.x;
      v.by = r.y;
      v.bz = r.z;
    }
    if (r) (this.lastReach ||= V()).copy(r);
    else this.lastReach = null;
    c.hold = !!this.hold && !this.stowed; // stowed: in the pocket, while both hands hold on to something
    c.ready = !!this.wantReady;
    c.reach = !!r;
    c.look = this.look;
    // the exact edge they hang from: { x, y, z, nx, nz } in the world, or null
    c.edge = p.mode === MOVE.HANG && this.phys?.holds ? edgeOf(this.phys, p, this.edge) : null;
    c.sad = this.sad;
    c.crouch = Math.max(this.crouch, J?.low || 0);
    c.busy = this.id === 'guard';
    c.mood = this.mood === 'shock' ? 'wow' : this.mood;
    c.spin = this.spinT > 0 ? (1 - ease(0, SPIN, this.spinT)) * TAU : 0;
    const an = this.an;
    an.update(dt, v, c);
    const at = an.place(this.at);
    this.speed = at.speed;
    this.root.position.set(at.x, at.y, at.z);
    this.root.rotation.set(0, at.face, 0);
    this.root.updateMatrixWorld(true);
    this.hand.set(at.bx, at.by, at.bz);
  }
  /** everything needed to draw this moment again, for replays */
  snapshot(o = new Float32Array(16 + this.bones.length * 4)) {
    const r = this.root,
      h = this.hips.position;
    o[0] = r.position.x;
    o[1] = r.position.y;
    o[2] = r.position.z;
    o[3] = r.rotation.y;
    o[4] = h.x;
    o[5] = h.y;
    o[6] = h.z;
    o[10] = Math.max(0, MOODS.indexOf(this.an.mood_));
    let k = 16;
    for (const b of this.bones) {
      const q = b.quaternion;
      o[k++] = q.x;
      o[k++] = q.y;
      o[k++] = q.z;
      o[k++] = q.w;
    }
    return o;
  }
  restore(o, dt = 0.016) {
    const r = this.root,
      f = this.body.face;
    r.position.set(o[0], o[1], o[2]);
    r.rotation.set(0, o[3], 0);
    this.hips.position.set(o[4], o[5], o[6]);
    f.set((this.an.mood_ = MOODS[o[10]] || 'neutral'), 1);
    f.update?.(dt);
    let k = 16;
    for (const b of this.bones) b.quaternion.set(o[k++], o[k++], o[k++], o[k++]);
    r.updateMatrixWorld(true);
  }
}
const FAR = { d: 9, nx: 0, ny: 1, nz: 0 };
