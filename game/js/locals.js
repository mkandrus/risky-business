// The people who live in a town: a handful, each in their own place, busy with their own thing until a ball comes by. They look at it, duck,
// clap for a great shot and grumble when it hits them. Nobody gets hurt. Who lives where is one list, LOCALS, at the bottom. How to add
// somebody: docs/levels/README.md. Their bodies are sewn in sew.js, their movements come from data/moves_locals.json and data/moves.json.
import { LOCAL } from './local.js';
import { PLACES } from './places.js';
import { D } from './detail.js';
import { THREE } from './render.js';
import { Clips } from './moves.js';
import { B } from './sew.js';
import { risk } from './shots.js';
import { Resident } from './body/resident.js';
import { bodyReady } from './body/body.js';
import { LOCALS as LOOKS } from './cast/locals.js';
import { lampRoom } from './paint/light.js';
import * as Snd from './audio.js';
import { clamp, lerp, smooth, pick, angleDiff } from './util.js';
const NB = 21,
  SIZE = NB * 4 + 3,
  UP = [1, 12]; /* the bones above the hips */
const Q = () => new THREE.Quaternion(),
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const q0 = Q(),
  q1 = Q(),
  q2 = Q(),
  q3 = Q(),
  e0 = new THREE.Euler(0, 0, 0, 'YXZ'),
  v0 = V(),
  v1 = V();
const some = (a, b) => a + Math.random() * (b - a);
/** a becomes part way between a and b, bones from..to */
const mixPose = (a, b, t, from = 0, to = NB - 1) => {
  for (let k = from; k <= to; k++) {
    const i = k * 4,
      s = a[i] * b[i] + a[i + 1] * b[i + 1] + a[i + 2] * b[i + 2] + a[i + 3] * b[i + 3] < 0 ? -t : t,
      r = 1 - t;
    let l = 0;
    for (let c = 0; c < 4; c++) l += (a[i + c] = a[i + c] * r + b[i + c] * s) ** 2;
    l = 1 / Math.sqrt(l || 1);
    for (let c = 0; c < 4; c++) a[i + c] *= l;
  }
};
let kit = null;

class Local {
  constructor(all, d) {
    Object.assign(this, {
      all,
      d,
      id: 'lo_' + d.id,
      name: d.name,
      t: Math.random() * 9,
      f: Math.random() * 40,
      hits: 0,
    });
    /* wear: somebody from cast/locals.js, or a whole look for somebody made up on the way (transit/folk.js) */
    const look = LOOKS[d.wear] || d.wear;
    this.me = new Resident(look, { ...look.does, sits: d.sits, ...(d.holds && { holds: d.holds, grip: d.grip }) });
    this.bones = kit.clips.rest.map((r, i) => {
      const b = new THREE.Bone(),
        p = kit.clips.parent[i];
      b.position.set(...(p < 0 ? r : r.map((v, k) => v - kit.clips.rest[p][k])));
      return b;
    });
    kit.clips.parent.forEach((p, i) => (p < 0 ? 0 : this.bones[p].add(this.bones[i])));
    // these bones only work out the movement; the body follows them
    this.face = this.me.face;
    this.root = this.me.root;
    this.face.set(d.mood || 'calm');
    this.pos = V(...d.at);
    this.yaw = this.home = d.yaw || 0;
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    this.cur = new Float32Array(SIZE);
    this.old = new Float32Array(SIZE);
    this.tmp = new Float32Array(SIZE);
    this.now = new Float32Array(SIZE);
    this.mt = 9;
    this.gaze = [0, 0];
    this.want = [0, 0];
    this.duck = 0;
    this.moodT = 0;
    this.stage = { i: -1, t: 0 };
    this.trip = null;
    this.sees = null;
    this.next = null;
    this.quiet = 0;
    this.near = 0;
    this.lines = {};
    this.wait = some(0, 0.2);
    this.job(true);
    this.pose(0, true);
  }
  clip(n) {
    const own = kit.clips.c[n];
    return own ? [kit.clips, own] : kit.more?.c[n] ? [kit.more, kit.more.c[n]] : [kit.clips, kit.clips.c.listen];
  }
  /** the next thing in their round: [clip, seconds, options] */
  job(first) {
    // online everybody must find them in the same place, so nobody walks
    // except on board a train: that is never online (transit/onboard.js)
    // whoever strolls does so while you play alone, and is back in their place as soon as a room begins (think)
    const L = this.roams() ? this.d.does : this.d.does.filter((q) => !q[2]?.to),
      s = this.stage;
    s.i = first ? (this.d.strolls ? 0 : Math.floor(Math.random() * L.length)) : (s.i + 1) % L.length;
    const [clip, sec, o = {}] = L[s.i];
    if (o.to) {
      if (first) return this.job();
      const way = Array.isArray(o.to[0]) ? o.to : [o.to];
      this.trip = way[0];
      this.way = way.slice(1);
      this.face1 = o.face;
      this.gait = o.walk;
      this.stoop = 0;
      this.base(o.walk || 'walk_guard');
      s.t = 60;
    } else {
      this.base(clip);
      s.t = (sec || 9) * some(0.8, 1.25);
      if (o.mood) this.idleMood = o.mood;
      this.stoop = o.stoop || 0;
    }
  }
  roams() {
    const g = this.all.g;
    return !!g.transit || (!!this.d.strolls && !g.net);
  }
  base(n) {
    if (this.bn === n) return;
    this.melt(0.4);
    this.bn = n;
    this.bc = this.clip(n);
    if (!this.bc[1].loop || this.bc[1].v?.[1]) this.f = 0;
  }
  /** change what they do without a jump: what is left of the old pose fades away */
  melt(T) {
    this.old.set(this.now);
    this.mt = 0;
    this.mT = T;
  }
  /** something with the arms and the upper body, over what the legs do */
  act(n, o = {}) {
    this.melt(o.in ?? 0.14);
    const c = this.clip(n);
    this.over = {
      c,
      f: o.from ?? 0,
      end: Math.min(o.to ?? 1e9, c[1].loop ? 1e9 : c[1].n - 1),
      t: o.t ?? 1e9,
      rate: o.rate || 1,
      n,
    };
  }
  mood(m, t) {
    this.face.set(m);
    this.moodT = t;
  }
  say(kind, wait = 0) {
    const A = this.all,
      L = this.d.says?.[kind];
    if (!L?.length || A.g.mode !== 'play' || A.g.run || A.g.ui.open) return false;
    const seen = (this.lines[kind] ||= []),
      l = L.filter((q) => !seen.includes(q)),
      line = pick(l.length ? l : L);
    seen.push(line);
    if (seen.length > Math.min(3, L.length - 1)) seen.shift();
    A.hush = kind === 'hit' || kind === 'keep' ? 2.5 : 13;
    A.later(wait, () => A.g.mode === 'play' && A.g.ui.say(this.name, line, 3));
    return true;
  }
  /** look at something a moment after it happens, like people do */
  notice(o, wait = some(0.2, 0.4)) {
    if (this.next ? this.next.o === o : this.sees === o) return;
    this.next = { o, t: wait };
  }
  dodge() {
    if (this.duckT > 0) return;
    this.duckT = some(0.55, 0.9);
    this.act('l_head', { from: 14, to: 40, t: this.duckT, in: 0.09 });
    this.mood('shock', 0.9);
  }
  clap(big) {
    /* somebody in a quiet place is just as glad, without the noise */
    if (this.d.soft) return this.mood('happy', 2.6);
    const [n, o] =
      big && !this.d.sits ? [pick(['w_clap', 'w_one', 'w_clap']), { t: 2.6 }] : ['w_clap', { t: some(1.3, 2.2) }];
    this.act(n, o);
    this.mood(big ? 'joy' : 'happy', 2.6);
  }
  hit(e, k) {
    const A = this.all,
      g = A.g;
    if (A.t - (this.hitT ?? -9) < 0.35) return;
    this.hits = A.t - (this.hitT ?? -99) > 60 ? 1 : this.hits + 1;
    this.hitT = A.t;
    this.duckT = 0;
    this.knock = [clamp(-(e.n?.[0] || 0)), clamp(-(e.n?.[2] || 0))];
    this.act('ouch', { in: 0.05 });
    this.mood('pain', 0.45);
    this.notice(k.a, 0.45);
    A.later(0.5, () => {
      if (this.holds) return;
      this.act(this.hits > 1 ? 'l_no' : pick(['l_arms', 'f_scratch']), { t: 1.7, in: 0.25 });
      this.mood(this.hits > 1 ? 'stern' : 'smirk', 2.4);
    });
    /* the third time in a minute your ball goes in their pocket for a moment. It always comes back */
    if (this.hits >= 3 && k.human && !g.match && !g.run && !g.sneak && !this.d.inside) return this.keep(k);
    this.say('hit', 0.35);
  }
  keep(k) {
    const g = this.all.g;
    this.hits = 0;
    if (k.st === 'fly') g.result(k, false, 'dropped');
    if (k.st !== 'loose' || k.gift) return;
    this.holds = { k, t: 3.2 };
    this.say('keep', 0.3) || this.say('hit', 0.3);
    this.mood('smirk', 3.4);
    this.act('hand', { from: 12, to: 40, t: 3.4, in: 0.2 });
  }
  /** a point in one of their hands */
  palm(o, s = 'R') {
    return this.me.palm(o, s);
  }
  /** throw a lost ball back to the player */
  fling() {
    const c = this.clip('throw_you')[1];
    this.act('throw_you', { from: c.out - 2, to: c.end, in: 0.06 });
    this.mood('happy', 2.5);
  }
  think(dt) {
    const A = this.all,
      g = A.g,
      p = this.pos,
      D = this.d;
    this.t += dt;
    this.quiet = Math.max(0, this.quiet - dt);
    this.duckT = Math.max(0, (this.duckT || 0) - dt);
    if (this.moodT > 0 && (this.moodT -= dt) <= 0) this.face.set(this.idleMood || D.mood || 'calm');
    if (this.over && !this.holds && (this.over.t -= dt) <= 0) {
      this.over = null;
      this.melt(0.35);
    }
    if (this.holds) {
      const h = this.holds,
        s = h.k.sim;
      if (h.k.st !== 'loose' || !s) this.holds = null;
      else {
        this.palm(v0);
        s.x = v0.x;
        s.y = v0.y;
        s.z = v0.z;
        s.vx = s.vy = s.vz = 0;
        h.k.stuck = 0;
        h.k.ball.position.copy(v0);
        if ((h.t -= dt) <= 0) {
          this.holds = null;
          this.fling();
          g.hurl(h.k, { x: v0.x, y: v0.y + 0.4, z: v0.z }, 1.1);
          this.say('back');
        }
      }
    }
    // ---- where they are in their round ----
    if (this.d.strolls && g.net && !this.put) {
      this.put = 1;
      this.trip = null;
      this.pos.set(...D.at);
      this.yaw = this.home;
      this.job(true);
    } else if (!g.net) this.put = 0;
    if (this.trip) this.walk(dt);
    else if (!this.over && (this.stage.t -= dt) <= 0) this.job();
    // ---- balls in the air ----
    if ((this.wait -= dt) > 0) return this.sight(dt);
    this.wait = 0.07;
    let o = null,
      best = 15;
    const px = p.x + (this.ride ? this.ride.position.x : 0),
      py = p.y + 1.2 + (this.ride ? this.ride.position.y : 0),
      pz = p.z + (this.ride ? this.ride.position.z : 0);
    for (const k of g.kids) {
      const s = k.sim;
      if (!s || (k.st !== 'fly' && k.st !== 'loose')) continue;
      const dx = s.x - px,
        dy = s.y - py,
        dz = s.z - pz,
        d = Math.hypot(dx, dy, dz),
        v = Math.hypot(s.vx, s.vy, s.vz);
      if (d < best && v > 1.5) {
        best = d;
        o = k.ball;
      }
      if (v > 4 && d < 5 && !this.holds && A.t - (this.hitT ?? -9) > 1.2) {
        const T = -(dx * s.vx + dy * s.vy + dz * s.vz) / (v * v);
        if (
          T > 0.05 &&
          T < 0.5 &&
          Math.hypot(dx + s.vx * T, dy + s.vy * T, dz + s.vz * T) < 0.85 &&
          !(this.duckT > 0)
        ) {
          A.later(some(0.1, 0.18), () => this.dodge());
          A.later(0.7, () => A.hush <= 0 && A.t - (this.hitT ?? -9) > 1 && this.say('near'));
        }
      }
    }
    const me = g.me.a,
      dm = Math.hypot(me.pos.x - px, me.pos.y + 1.2 - py, me.pos.z - pz);
    this.gap = dm;
    if (!o && dm < 5.5) o = me;
    if (!o && this.sees && this.sees !== me && this.t < (this.till || 0)) o = this.sees;
    if (o && o !== me) this.till = this.t + 1.3;
    if (o) this.notice(o);
    else if (this.sees || this.next) this.notice(null, some(0.4, 0.9));
    /* somebody comes up to them */
    this.near = dm < 2.6 && me.speed < 1.5 ? this.near + 0.07 : 0;
    if (this.near > 1.1 && this.quiet <= 0 && A.hush <= 0 && !this.over && this.say('hello', 0.3)) {
      this.quiet = 55;
      if (D.greets !== 0) this.act('f_wave', { from: 8, to: 62, in: 0.3 });
      this.mood('happy', 3);
    }
    this.sight(dt);
  }
  sight(dt) {
    if (this.next && (this.next.t -= dt) <= 0) {
      this.sees = this.next.o;
      this.next = null;
    }
  }
  walk(dt) {
    const [x, z] = this.trip,
      p = this.pos,
      dx = x - p.x,
      dz = z - p.z,
      d = Math.hypot(dx, dz);
    if (d < 0.12 || (d < 0.4 && this.way?.length)) {
      if (this.way?.length) return void (this.trip = this.way.shift());
      this.trip = null;
      this.turnTo = this.face1 ?? this.home;
      this.job();
      return;
    }
    const go = Math.atan2(dx, dz),
      off = Math.abs(angleDiff(this.yaw, go)),
      busy =
        this.over ||
        this.all.g.kids.some((k) => {
          const a = k.a.pos.x - p.x,
            b = k.a.pos.z - p.z;
          return Math.hypot(a, b) < 0.95 && a * dx + b * dz > 0;
        });
    this.base(busy ? 'idle_guard' : this.gait || 'walk_guard');
    this.yaw += clamp(angleDiff(this.yaw, go), -3.2 * dt, 3.2 * dt);
    if (busy) return;
    const v = (this.bc[1].speed || 0.9) * (this.d.size || 1) * smooth(1.2, 0.4, off) * Math.min(1, d * 4 + 0.35);
    p.x += Math.sin(this.yaw) * v * dt;
    p.z += Math.cos(this.yaw) * v * dt;
    if (this.d.strolls)
      p.y += (this.all.g.phys.ground(p.x, p.y + 0.4, p.z, 0, 'crew') - p.y) * (1 - Math.exp(-12 * dt));
    this.pace = v / ((this.bc[1].speed || 0.9) * (this.d.size || 1));
  }
  /** set the bones. Called less often for people far away */
  pose(dt, first) {
    const [K, c] = this.bc,
      now = this.now;
    this.f += c.fps * dt * (this.trip ? (this.pace ?? 1) : (this.d.pace ?? 1));
    if (this.f > c.n && c.loop) this.f -= c.n * Math.floor(this.f / c.n);
    K.at(c, this.f, now);
    const o = this.over;
    if (o) {
      o.f = Math.min(o.end, o.f + o.c[1].fps * dt * o.rate);
      o.c[0].at(o.c[1], o.f, this.tmp);
      mixPose(now, this.tmp, 1, ...UP);
      if (o.f >= o.end && o.t > 0.25 && !this.holds) o.t = 0.25;
    }
    if (this.mt < this.mT && !first) {
      this.mt += dt;
      const u = 1 - smooth(0, 1, clamp(this.mt / this.mT));
      mixPose(now, this.old, u);
      for (let k = NB * 4; k < SIZE; k++) now[k] = lerp(now[k], this.old[k], u);
    }
    if (!this.trip && this.turnTo !== undefined && !this.ride) {
      const a = angleDiff(this.yaw, this.turnTo);
      this.yaw += a * (1 - Math.exp(-5 * dt));
      if (Math.abs(a) < 0.01) this.turnTo = undefined;
    }
    const b = this.bones;
    b[0].position.set(now[NB * 4], now[NB * 4 + 1], now[NB * 4 + 2]);
    for (let k = 0; k < NB; k++) b[k].quaternion.set(now[k * 4], now[k * 4 + 1], now[k * 4 + 2], now[k * 4 + 3]);
    // ---- ducking, and being bumped ----
    this.duck += ((this.duckT > 0 ? 1 : 0) - this.duck) * (1 - Math.exp(-(this.duckT > 0 ? 22 : 6) * dt));
    const bk = clamp(1 - (this.all.t - (this.hitT ?? -9)) / 0.5);
    if (this.duck > 0.01 || bk > 0) {
      const kx = this.knock?.[0] || 0,
        kz = this.knock?.[1] || 0,
        c = Math.cos(this.yaw),
        s = Math.sin(this.yaw),
        j = bk * bk * Math.sin((1 - bk) * 9 + 1) * 0.16;
      q0.setFromEuler(e0.set(this.duck * 0.3 + (kx * s + kz * c) * j, 0, -(kx * c - kz * s) * j));
      b[B.spine].quaternion.premultiply(q0);
      q0.setFromEuler(e0.set(this.duck * 0.28, 0, 0));
      b[B.neck].quaternion.premultiply(q0);
      if (!this.d.sits && !this.ride) this.squat(this.duck * 0.09);
    }
    /* bending down over something to look at it closely */
    this.bent = (this.bent || 0) + ((this.stoop || 0) - (this.bent || 0)) * (1 - Math.exp(-2.2 * dt));
    if (this.bent > 0.01) {
      q0.setFromEuler(e0.set(this.bent * 0.62, 0, 0));
      b[B.spine].quaternion.premultiply(q0);
      q0.setFromEuler(e0.set(this.bent * 0.2, 0, 0));
      b[B.neck].quaternion.premultiply(q0);
      this.squat(this.bent * 0.12);
    }
    /* to the beat, a little deeper on every second one */
    if (this.d.nods && !o) {
      const u = (this.t * 1.75) % 2,
        k = Math.exp(-((u % 1) * 4)) * (u < 1 ? 0.2 : 0.12);
      b[B.neck].quaternion.premultiply(q0.setFromEuler(e0.set(k, 0, 0)));
    }
    this.look(dt);
    this.me.follow(this.told());
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
  }
  /** what the bones say, as one list */
  told() {
    const o = (this.list ||= new Float32Array(SIZE));
    this.bones.forEach((b, k) => b.quaternion.toArray(o, k * 4));
    this.bones[0].position.toArray(o, NB * 4);
    return o;
  }
  /** bend the knees by h metres, feet where they are */
  squat(h) {
    const b = this.bones,
      a = Math.acos(clamp(1 - h / 0.84, -1, 1));
    b[0].position.y -= h;
    for (const [t, s, f] of [
      [B.thighL, B.shinL, B.footL],
      [B.thighR, B.shinR, B.footR],
    ]) {
      b[t].quaternion.premultiply(q0.setFromEuler(e0.set(-a, 0, 0)));
      b[s].quaternion.premultiply(q0.setFromEuler(e0.set(2 * a, 0, 0)));
      b[f].quaternion.premultiply(q0.setFromEuler(e0.set(-a, 0, 0)));
    }
  }
  /** turn chest, neck and head towards what they see */
  look(dt) {
    const b = this.bones,
      o = this.sees;
    let y = 0,
      x = 0;
    /* where the head points now, in the body's own space */
    q1.copy(b[0].quaternion).multiply(b[1].quaternion).multiply(b[2].quaternion);
    q2.copy(q1).multiply(b[3].quaternion).multiply(b[4].quaternion);
    v0.set(0, 0, 1).applyQuaternion(q2);
    const hy = Math.atan2(v0.x, v0.z),
      hx = Math.asin(clamp(v0.y, -1, 1));
    if (o) {
      v1.copy(o.isActor || o.pos ? o.pos : o.position);
      if (o.pos) v1.y += 1.5;
      v0.copy(this.pos);
      if (this.ride) v0.applyMatrix4(this.ride.matrixWorld);
      v1.sub(v0);
      v1.y -= 1.5 * (this.d.size || 1) - (this.d.sits ? 0.4 : 0);
      const a = angleDiff(this.yaw + (this.ride ? this.ride.rotation.y : 0), Math.atan2(v1.x, v1.z)),
        lim = this.d.turn ?? 1.35;
      if (Math.abs(a) < 2.4) {
        y = clamp(a, -lim, lim) - hy;
        x = clamp(Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), -0.7, 0.8) - hx;
      }
    } else if (!this.d.busy) {
      /* a slow look round while nothing happens */
      y = Math.sin(this.t * 0.37 + this.home) * 0.22 * smooth(-0.2, 0.6, Math.sin(this.t * 0.11));
    }
    const k = 1 - Math.exp(-(o ? 8 : 3.5) * dt),
      g = this.gaze,
      mx = 5.5 * dt;
    g[0] += clamp((y - g[0]) * k, -mx, mx);
    g[1] += clamp((x - g[1]) * k, -mx, mx);
    if (Math.abs(g[0]) + Math.abs(g[1]) < 0.004) return;
    /* the same turn, shared out: a turn about the body's axes becomes a turn of each joint inside its parent */
    q1.copy(b[0].quaternion).multiply(b[1].quaternion);
    for (const [n, w, wx] of [
      [B.chest, 0.22, 0.12],
      [B.neck, 0.33, 0.38],
      [B.head, 0.45, 0.5],
    ]) {
      q0.setFromEuler(e0.set(-g[1] * wx, g[0] * w, 0));
      q3.copy(q1).invert().multiply(q0).multiply(q1);
      b[n].quaternion.premultiply(q3);
      q1.multiply(b[n].quaternion);
    }
  }
  drawFace(dt) {
    const g = this.gaze;
    this.face.update(dt, clamp(-this.want[0]), 0);
    this.want[0] = clamp(g[0] * 0.5, -1, 1);
  }
}

export class Locals {
  /** once per visit, before the game is made: fetch what they are made of, if anybody lives here */
  static async load(id) {
    if (LOCAL[id]?.locals) LOCALS[id] ??= LOCAL[id].locals;
    // only towns whose people have our bodies. The others wait for theirs
    if (kit || !(LOCALS[id]?.some((d) => d.wear) || PLACES[id]?.city)) return;
    const get = async (u) => {
      const r = await fetch(u);
      if (!r.ok) throw new Error('could not load ' + u);
      return r.json();
    };
    try {
      const [m, w] = await Promise.all([get('data/moves_locals.json'), get('data/moves.json'), bodyReady]);
      kit = { clips: new Clips(m), more: new Clips(w) };
    } catch (e) {
      console.warn('The townspeople stayed home:', e.message);
    }
  }
  constructor(g) {
    Object.assign(this, { g, t: 0, all: [], list: [], hush: 6, todo: [], ms: 0 });
    const L = g.transit?.people() || LOCALS[g.place.name]?.filter((d) => d.wear);
    lampRoom(L?.find((d) => d.lamp)?.lamp);
    if (!L || !kit) return;
    for (const d of L) {
      const p = new Local(this, d);
      this.all.push(p);
      if (d.in) {
        p.ride = g.world[d.in];
        p.ride.add(p.root);
      } else g.R.scene.add(p.root);
      if (!d.extra) this.list.push(p);
      if (d.inside || d.in) continue;
      const S = (LOOKS[d.wear] || d.wear).body.height / 1.66,
        s = p.id;
      g.phys.surf[s] = { label: d.label || d.name, mat: 'body', call: true, risk: d.risk || 3.5, shy: true };
      const col = d.window
        ? [{ t: 'cyl', s, c: [0, 1.3 * S, 0.34], r: 0.2, h: 0.3 * S }]
        : d.floor
          ? [
              { t: 'cyl', s, c: [0, 0.47 * S, 0], r: 0.19, h: 0.47 * S },
              { t: 'box', s, c: [0, 0.1 * S, 0.14 * S], h: [0.34 * S, 0.1 * S, 0.2 * S], r: [0, 0, 0] },
            ]
          : d.sits
            ? [
                { t: 'cyl', s, c: [0, 0.66 * S, 0], r: 0.2, h: 0.6 * S },
                { t: 'box', s, c: [0, 0.26 * S, 0.32], h: [0.18, 0.26 * S, 0.2], r: [0, 0, 0] },
              ]
            : [{ t: 'cyl', s, c: [0, 0.8 * S, d.lean ? 0.12 : 0], r: 0.2, h: 0.82 * S }];
      if (d.hat) {
        g.phys.surf[s + '.hat'] = { label: d.hat, call: true, risk: 5.5, size: 0.3 };
        col.push({ t: 'cyl', s, p: s + '.hat', c: [0, (d.sits ? 1.33 : 1.75) * S, 0.02], r: 0.12, h: 0.05 });
      }
      /* they stand where they stand, so a shot that is tried ahead finds them there too. One object, reused: this is asked thousands of times a frame */
      const at = { x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw, vx: 0, vy: 0, vz: 0, crew: true };
      g.phys.addMover({
        id: s,
        crew: true,
        pose: () => {
          if (p.away) return null; /* not on this train yet, or not any more */
          at.x = p.pos.x;
          at.y = p.pos.y;
          at.z = p.pos.z;
          at.yaw = p.yaw;
          return at;
        },
        col,
      });
    }
    /* what a throw came to, and who throws a lost ball back */
    const result = g.result,
      hurl = g.hurl;
    g.result = (k, ok, ...a) => {
      const was = k.done;
      result.call(g, k, ok, ...a);
      if (!was) this.saw(k, ok);
    };
    g.hurl = (k, from, T) => {
      const s = k.sim,
        w = s && this.list.find((p) => p.d.returns?.includes(k.lastS));
      if (w) {
        w.fling();
        w.notice(k.a, 0);
        from = { x: w.pos.x + Math.sin(w.yaw) * 0.75, y: w.pos.y + 1.45, z: w.pos.z + Math.cos(w.yaw) * 0.75 };
      }
      hurl.call(g, k, from, T);
    };
  }
  /** make one of them say something, if it is quiet: speak('pilar', 'track') */
  speak(id, kind) {
    const p = this.list.find((q) => q.d.id === id);
    if (p && this.hush <= 0) p.say(kind);
  }
  later(t, f) {
    this.todo.push({ t, f });
  }
  /** a ball touched something: was it one of them, or what one of them drives? */
  hit(k, e) {
    if (e.v < 1 || !this.list.length) return;
    for (const p of this.list) if (!p.away && (e.s === p.id || (p.d.minds === e.s && e.v > 3))) p.hit(e, k);
  }
  saw(k, ok) {
    if (!this.list.length) return;
    const g = this.g,
      r = ok && k.shown ? risk(k.shown, g.phys.surf) : 0,
      q = k.a.pos,
      L = this.list
        .filter((p) => !p.away && !p.d.in && !p.holds && !(p.duckT > 0) && this.t - (p.hitT ?? -9) > 2.5)
        .map((p) => [Math.hypot(p.pos.x - q.x, p.pos.y - q.y, p.pos.z - q.z), p])
        .filter((a) => a[0] < 17)
        .sort((a, b) => a[0] - b[0])
        .map((a) => a[1]);
    if (!L.length) return;
    if (r >= 3.5) {
      const n = r >= 7 ? 9 : r >= 5 ? 2 : 1;
      L.slice(0, n).forEach((p, i) => this.later(some(0.3, 0.6) + i * some(0.12, 0.3), () => p.clap(r >= 7)));
      if (this.hush <= 0) L[0].say('clap', 1.6);
    } else if (!ok && k.call && this.hush <= 0 && Math.random() < 0.35) {
      const p = L[0];
      this.later(some(0.5, 0.9), () => {
        p.act('l_no', { t: 1.8, in: 0.25 });
        p.mood('smirk', 2);
      });
      p.say('miss', 1.4);
    }
  }
  step(dt) {
    const t0 = performance.now();
    if (!this.all.length) return;
    const g = this.g,
      c = g.R.cam,
      dir = c.getWorldDirection(v1);
    const fx = dir.x,
      fy = dir.y,
      fz = dir.z;
    this.t += dt;
    this.n = (this.n || 0) + 1;
    this.hush = Math.max(0, this.hush - dt);
    for (let i = this.todo.length - 1; i >= 0; i--) {
      const q = this.todo[i];
      if ((q.t -= dt) <= 0) {
        this.todo.splice(i, 1);
        q.f();
      }
    }
    let face = null,
      late = 0;
    this.all.forEach((p, i) => {
      /* somebody who is not here right now, say because you are playing them: gone(game) */
      if (p.d.gone) p.away = p.d.gone(g);
      if (p._advBossHidden) p.away = true;
      if (!p.d.extra && !(p.away && p.d.gone) && dt > 0) p.think(dt);
      const q = p.root.getWorldPosition(v0),
        x = q.x - c.position.x,
        y = q.y + 1 - c.position.y,
        z = q.z - c.position.z,
        d = Math.hypot(x, y, z),
        seen = d < 5 || (x * fx + y * fy + z * fz) / d > 0.45;
      p.due = (p.due || 0) + dt;
      /* somebody the camera has backed into would fill the whole picture */
      p.root.visible =
        !p.away &&
        d < D.people &&
        (!p.ride || p.ride.visible) &&
        !(p.ride ? 0 : Math.hypot(x, z) < 0.62 && y > -1.6 && y < 1.1);
      /* passengers hold still. The others move every frame close by, and less often further away or behind you */
      const every = p.d.extra ? 1e9 : !seen ? 12 : d < 16 ? 1 : d < 34 ? 2 : 4;
      if (p.root.visible && (this.n + i) % every === 0 && p.due > 0) {
        p.pose(Math.min(p.due, 0.25));
        p.due = 0;
      }
      p.faceT = (p.faceT || 0) + dt;
      if (seen && d < 13 && p.faceT > 0.06 && p.faceT > late) {
        late = p.faceT;
        face = p;
      }
    });
    if (face) {
      face.drawFace(Math.min(0.12, face.faceT));
      face.faceT = 0;
    }
    this.ms = this.ms * 0.98 + (performance.now() - t0) * 0.02;
  }
}

// ---------- who lives where ----------
// at: where they stand (x, floor, z)   yaw: which way they face, 0 looks south (+z), a quarter turn is pi/2 and looks east
// does: their round, [clip, seconds, options]. { to: [x, z], face } walks somewhere first
// says: hit, near, clap, miss, hello, keep (they pocket your ball), back (and return it). Short, silly, never mean
// sits: on a chair (at: 0.45 under the seat)   floor: as well, for somebody who sits on the ground with crossed legs (clip 'cross')
// to can be a list of corners. strolls: walks about in a town too, while you play alone. stoop: 0 to 1 in `does`, bent over something
// soft: glad without clapping   nods: to the beat   holds, grip: what is in their hands, on top of their own look (body/resident.js)
// lit: how strong the lamp above them is, for somebody indoors
// gone: (game) => true while they are not there: not seen, and no ball can hit them
// returns: surfaces a lost ball can come back from through their hands   minds: something they drive, so it hurts them when you hit it
// in: they ride this ('bus' or 'car' in world.js), and `at` is inside it   extra: a passenger, who only sits there
const GREY = '#b9b3aa';
export const LOCALS = {
  valparaiso: [
    {
      id: 'rosa',
      wear: 'rosa',
      name: 'Rosa',
      at: [0.3, 0, 11.0],
      yaw: Math.PI / 2,
      size: 0.97,
      turn: 1.5,
      returns: ['larder'],
      // the bulb in her stand is over the hatch, out of sight: its light stays between these walls. at: a little before the bulb, so it reaches her face
      lamp: { from: [-0.37, 0.95, 9.87], to: [1.0, 2.5, 12.13], at: [0.95, 2.05, 11.0] },
      lit: 0.3,
      does: [
        ['talk', 9, { mood: 'happy' }],
        ['hand', 2.3],
        ['listen', 7],
        ['f_shake', 3],
      ],
      face: { iris: '#4a2d16', lip: '#b23a48', liner: '#3f9c86', brow: '#2a1713', bw: 11, old: 0.5, wing: 1 },
      look: {
        head: 'juno',
        fem: 1,
        wide: 1.16,
        belly: 0.5,
        skin: '#c98f66',
        hair: { kind: 'curls', col: '#4a1f1a', col2: '#8a4030', back: -0.2 },
        hat: { kind: 'kerchief', col: '#e4572e', col2: '#f4e9d0' },
        top: { col: '#f2b134', pat: 'dots', col2: '#fff6e0', sleeve: 'short' },
        legs: { kind: 'skirt', col: '#355c7d', hem: 0.36 },
        apron: { col: '#f7f1e4', col2: '#2a9d8f', pat: 'pin' },
        shoes: '#8c2f28',
      },
      says: {
        hit: [
          '¡Oye! I sell empanadas, not dodgeball.',
          'My hair. It took me an hour.',
          'If that was a tip, I want a bigger one.',
        ],
        near: ['Careful, cabros! Hot oil!', 'It nearly had cheese on it.'],
        clap: ['¡Eso! One empanada on the house. Tomorrow.', 'Did you see that? DID you see that?'],
        miss: ['Eat something first.', 'You throw like you skipped breakfast.'],
        hello: [
          'Cheese, or cheese? We are out of the other one.',
          'Do not throw anything through my window. I mean it. Mostly.',
        ],
        keep: ['Mine now. It goes in the oven at two.'],
        back: ['Take it. It had no filling anyway.'],
      },
    },
    {
      id: 'ines',
      wear: 'ines',
      name: 'Abuela Inés',
      label: 'Abuela Inés',
      at: [-6.35, 0, -6.05],
      yaw: 0.35,
      size: 0.9,
      sits: 1,
      risk: 4.5,
      mood: 'smirk',
      does: [
        ['sit', 16],
        ['sittalk', 5],
      ],
      face: { iris: '#5b6a70', brow: '#cfc9c0', lash: '#4a3f3b', lip: '#9a5a50', bw: 9, old: 1.2, sleepy: 0.16 },
      look: {
        head: 'juno',
        fem: 1,
        wide: 1.12,
        belly: 0.45,
        skin: '#d9a585',
        hair: { kind: 'bun', col: '#cfcac2', col2: '#9a948c', back: -0.3 },
        glasses: '#7a2f3a',
        top: { col: '#7a4a7a', pat: 'knit', col2: '#5d3560', open: '#f4e9d0', hem: 0.84 },
        legs: { kind: 'skirt', col: '#2f3f52', pat: 'check', col2: '#46607a', hem: 0.3, socks: '#c9b9a6' },
        scarf: { col: '#e07a9a', pat: 'knit', col2: '#b8567a' },
        shoes: '#5a3a46',
        low: 1,
        face: { wide: 1.03, long: 0.97 },
      },
      says: {
        hit: [
          'In my day the balls were rocks. And we said thank you.',
          'I survived three earthquakes. This is nothing.',
          'Again. Harder. I am bored.',
        ],
        near: ['I did not blink. Write that down.', 'Closer, mijo. I like the breeze.'],
        clap: ['My grandmother did that one. With an orange.', 'Finally. I nearly went inside.'],
        miss: ['Elbow, mijo. ELBOW.', 'I have seen better. This morning. From a pigeon.'],
        hello: ['Sit up straight when you throw.', 'I am not watching. I am supervising.'],
        keep: ['Three times. Into the handbag it goes.'],
        back: ['There. It was making my lap cold.'],
      },
    },
    {
      id: 'nico',
      wear: 'nico',
      name: 'Nico',
      at: [-8.75, 0, 2.6],
      yaw: -Math.PI / 2,
      size: 1.02,
      does: [
        ['phone', 11],
        ['listen', 5],
        ['', 0, { to: [-8.8, 3.4], face: -2.5 }],
        ['f_shake', 2.6],
        ['phone', 8],
        ['', 0, { to: [-8.75, 2.6], face: -Math.PI / 2 }],
      ],
      face: { iris: '#3f6a4a', brow: '#5a3a22', bw: 12, sleepy: 0.1 },
      look: {
        skin: '#e0b08c',
        head: 'you',
        hair: { kind: 'long', col: '#8a5a34', col2: '#b98a54' },
        hat: { kind: 'cap', col: '#c5473c', col2: '#f4e9d0', peak: 0.06 },
        top: { col: '#3f8f86', pat: 'stripes', col2: '#f4e9d0', sleeve: 'long', puff: 0.014 },
        legs: { kind: 'trousers', col: '#54678a', pat: 'denim', col2: '#6f86ab', flare: 1.35 },
        shoes: '#f0ece2',
        holds: [{ hand: 'R', at: [0.012, 0.0, 0.03], box: [0.012, 0.07, 0.035], col: '#15161c' }],
        grip: { R: 0.8 },
      },
      says: {
        hit: ['Hold on, Mamá. A ball just called me.', 'I am on the PHONE.', 'Was that the 802?'],
        near: ['No, Mamá, that was not a bird.', 'Something just went past my ear. It had a name on it.'],
        clap: ['Mamá, you will not believe this.', 'Okay. I missed the bus for that. Worth it.'],
        hello: [
          'The 802 does not stop. It has never stopped. I believe in it.',
          'Do you know when it comes? Me neither. Four years.',
        ],
        keep: ['I am putting you on hold.'],
        back: ['It wants to talk to you.'],
      },
    },
    {
      id: 'marta',
      wear: 'marta',
      name: 'Marta',
      label: 'Marta at her window',
      at: [-6.3, 2.98, -7.4],
      yaw: 0,
      size: 0.98,
      window: 1,
      risk: 5,
      does: [
        ['rail', 14],
        ['call', 2.4],
        ['rail', 9],
      ],
      face: { iris: '#4a2d16', lip: '#a53d4c', brow: '#1d1412', bw: 9, mole: 1 },
      look: {
        head: 'juno',
        fem: 1,
        skin: '#b97a52',
        hair: { kind: 'braid', col: '#1d1514', col2: '#4a322a' },
        top: { col: '#f4e9d0', pat: 'stripes', col2: '#c5473c', sleeve: 'rolled' },
        legs: { kind: 'trousers', col: '#355c7d' },
      },
      says: {
        hit: ['I live on the SECOND floor. How?', 'Very funny. The window was open for air.', 'That is my good elbow.'],
        near: ['Knock first!', 'I have plants up here!'],
        clap: ['The whole street saw that. I will make sure of it.', '¡Bravo! Now do it quietly.'],
        miss: ['I saw nothing. I saw all of it.'],
        hello: [],
        keep: ['This lives upstairs now.'],
        back: ['Catch. And wipe your feet.'],
      },
    },
    {
      id: 'lucho',
      wear: 'lucho',
      name: 'Don Lucho',
      hat: 'Don Lucho’s woolly hat',
      at: [8.95, -10.2, 41.2],
      yaw: 0.15,
      size: 1.03,
      busy: 1,
      does: [
        ['fish', 15],
        ['cast', 2.9],
        ['fish', 11],
      ],
      face: { iris: '#4f7f9a', brow: '#d8d2c8', lash: '#3a302c', bw: 15, old: 1, stache: '#cfcac2', sleepy: 0.18 },
      look: {
        head: 'guard',
        wide: 1.1,
        belly: 0.7,
        skin: '#b77b56',
        hair: { kind: 'short', col: GREY, front: 0.75 },
        beard: '#cfcac2',
        hat: { kind: 'beanie', col: '#c5473c', col2: '#8c2f28' },
        top: { col: '#26405f', pat: 'knit', col2: '#16283f', puff: 0.012, collar: '#26405f' },
        legs: { kind: 'trousers', col: '#d9a53a', hem: 0.13, flare: 1.25 },
        shoes: '#2f4a3a',
        sole: '#d8d2c6',
        grip: { L: 0.95, R: 0.95 },
        holds: [
          {
            hand: 'L',
            rod: [
              [0, 0.02, -0.28],
              [0, 0.03, 0.1],
              [0.02, 0.1, 0.9],
              [0.05, 0.26, 2.0],
            ],
            r: [0.014, 0.013, 0.008, 0.003],
            col: '#6a4a2c',
          },
          { hand: 'L', at: [0.02, 0.03, -0.08], box: [0.03, 0.03, 0.03], col: '#2b2e33' },
        ],
      },
      says: {
        hit: [
          'That is not how you catch one.',
          'Forty years at sea. First time it threw something back.',
          'Shh. The fish.',
        ],
        near: ['Wrong bait.', 'The sea takes things, you know. I only watch.'],
        clap: ['Now THAT I would tell people about.', 'I had one that big once. No, bigger.'],
        miss: ['The sea was hungry. It happens.'],
        hello: ['Nothing yet. Nothing since 1998, to be honest.', 'Lost a ball? I pull out more balls than fish.'],
        keep: ['Finally, a bite.'],
        back: ['Too small. I throw the small ones back.'],
      },
    },
    {
      id: 'tito',
      wear: 'tito',
      name: 'Don Tito',
      label: 'Don Tito from the hardware shop',
      hat: 'Don Tito’s flat cap',
      at: [-16.75, 0, 29.4],
      yaw: 1.2,
      size: 1.0,
      does: [
        ['idle_guard', 12],
        ['f_fold', 3],
        ['', 0, { to: [-16.75, 25.9], face: 1.5 }],
        ['listen', 7],
        ['f_scratch', 2.4],
        ['', 0, { to: [-16.75, 29.4], face: 1.2 }],
      ],
      face: { iris: '#3a2a1c', brow: '#3a302c', bw: 17, stache: '#2f2622', old: 0.8, big: 0.92 },
      look: {
        head: 'guard',
        wide: 1.18,
        belly: 1,
        skin: '#c08a64',
        hair: { kind: 'short', col: '#3a302c', col2: '#77706a', front: 0.8 },
        hat: { kind: 'flat', col: '#7c6a5c', pat: 'check', col2: '#5a4b40' },
        glasses: '#2b2723',
        top: { col: '#8fb0c4', pat: 'check', col2: '#f4f1e6', sleeve: 'rolled' },
        legs: { kind: 'trousers', col: '#5d5044' },
        apron: { col: '#2f5f52', hem: 0.6 },
        shoes: '#4a3024',
      },
      says: {
        hit: [
          'You break it, you buy it. I am not for sale.',
          'I have helmets. Aisle two. For me.',
          'Again and I close early.',
        ],
        near: ['Mind the pans! They are in tune.', 'That is a solid ball. Where do you buy that?'],
        clap: ['Precision. I have rulers with less precision.', 'I felt that in my moustache.'],
        miss: ['Measure twice, throw once.'],
        hello: ['Hit the pans if you like. The small one is a B flat.', 'We have everything. Except what you ask for.'],
        keep: ['Two pesos to get it back. Fine. One. Fine.'],
        back: ['Here. No refunds.'],
      },
    },
    {
      id: 'carmen',
      wear: 'carmen',
      name: 'Carmen',
      label: 'Carmen and her washing',
      at: [23.12, -3.7, 8.5],
      yaw: -Math.PI / 2,
      size: 1.0,
      busy: 1,
      does: [
        ['peg', 7],
        ['f_shake', 2.8],
        ['peg', 5],
        ['talk', 5],
      ],
      face: { iris: '#5a3a1c', brow: '#6a2f22', bw: 10, lip: '#a54a3c', old: 0.35 },
      look: {
        head: 'juno',
        fem: 1,
        wide: 1.05,
        skin: '#e2b493',
        hair: { kind: 'bun', col: '#a5452f', col2: '#d8774a', back: -0.25 },
        top: { col: '#2a9d8f', sleeve: 'rolled', buttons: '#f4e9d0', collar: '#f4e9d0' },
        legs: { kind: 'trousers', col: '#e0b69a', pat: 'dots', col2: '#c5473c', hem: 0.22 },
        shoes: '#e4b13c',
        holds: [{ hand: 'R', at: [0.0, -0.02, 0.05], box: [0.008, 0.035, 0.012], col: '#e4b13c' }],
      },
      says: {
        hit: [
          'That is clean! It WAS clean!',
          'I just ironed this shirt. While wearing it.',
          'Oh, so now I am a target.',
        ],
        near: ['Not the sheets! NOT the sheets!', 'If it lands in the basket, I will wash it.'],
        clap: ['Lovely! Nobody tell the goat.', 'Do that again, I will hang it on the line.'],
        miss: ['At least you missed the sheets.'],
        hello: ['Forty-two steps, up and down, for one sock.', 'If you see the other sock, it is blue.'],
        keep: ['Into the wash with you.'],
        back: ['All clean. You are welcome.'],
      },
    },
    {
      id: 'raul',
      wear: 'raul',
      name: 'The 802’s driver',
      in: 'bus',
      minds: 'bus',
      at: [0.56, 0.74, 3.08],
      sits: 1,
      does: [['drive', 60]],
      face: { iris: '#3a2a1c', brow: '#1d1814', bw: 16, stache: '#1d1814', big: 0.95 },
      look: {
        head: 'guard',
        wide: 1.12,
        belly: 0.6,
        skin: '#b77b56',
        hair: { kind: 'short', col: '#1d1814' },
        hat: { kind: 'captain', col: '#26405f', band: '#15161c' },
        top: { col: '#a9c4d8', collar: '#26405f' },
        legs: { kind: 'trousers', col: '#26323c' },
        grip: { L: 0.9, R: 0.9 },
      },
      says: {
        hit: [
          'This is a BUS. It is quite large. How did you not see it.',
          'No balls on the 802! No food, no balls, no stopping!',
          'I felt that in my mirrors.',
        ],
      },
    },
    {
      id: 'pilar',
      wear: 'pilar',
      name: 'Señora Pilar',
      in: 'car',
      minds: 'ascensor',
      at: [0.05, 0.57, 0.55],
      size: 0.98,
      does: [
        ['lever', 14],
        ['listen', 6],
      ],
      face: { iris: '#4a5a3a', brow: '#6a625a', bw: 10, lip: '#a53d4c', old: 0.7 },
      look: {
        head: 'juno',
        fem: 1,
        wide: 1.05,
        skin: '#cf9a74',
        hair: { kind: 'bun', col: '#6a625a', col2: '#a59e94' },
        hat: { kind: 'captain', col: '#8c2f28', band: '#e4b13c' },
        top: { col: '#8c2f28', buttons: '#e4b13c', collar: '#f4e9d0' },
        legs: { kind: 'skirt', col: '#2b2e33' },
      },
      says: {
        hit: [
          'The Ascensor has run since 1902. You have run since breakfast.',
          'Exact change only. That was a ball.',
          'Ding ding. That means stop it.',
        ],
        track: [
          'Off the rails, please! She is older than your grandmother.',
          'I can wait. I have a sandwich.',
          'Tickets are for INSIDE the car.',
        ],
      },
    },
    ...[
      ['bus', [-0.6, 0.74, 1.62], '#5a9a9b', '#e4b13c', 'long'],
      ['bus', [0.62, 0.74, -0.58], '#c96f5a', '#f4e9d0', 'curls'],
      ['bus', [-0.62, 0.74, -2.78], '#7a4a7a', '#8fb0a0', 'short'],
      ['car', [-0.5, 0.57, -0.5], '#e07a9a', '#355c7d', 'long'],
    ].map(([ride, at, a, b, hair], i) => ({
      id: 'rider' + i,
      wear: 'rider' + i,
      name: 'A passenger',
      in: ride,
      extra: 1,
      sits: ride === 'bus',
      at,
      yaw: [0.5, -0.3, 0, 0.6][i],
      size: 0.97,
      does: [[ride === 'bus' ? 'sit' : 'listen', 60]],
      face: { mood: 'calm', sleepy: 0.2 },
      look: {
        head: i % 2 ? 'juno' : 'you',
        fem: i % 2,
        skin: ['#c68a62', '#e0b08c', '#a86e48', '#d9a585'][i],
        hair: { kind: hair, col: ['#2a1d18', '#8a4030', '#1d1814', '#c98f52'][i] },
        hat: i === 2 ? { kind: 'straw', col: '#e2c98f' } : null,
        top: { col: a, pat: ['stripes', 'plain', 'knit', 'dots'][i], col2: b },
      },
    })),
  ],
  /* round the bar, the square, the long stair, the terrace, and one on the roof */
  perugia: [
    {
      id: 'gino',
      name: 'Gino',
      label: 'Gino from Bar Rimbalzo',
      at: [-3.5, 0, 2.2],
      yaw: Math.PI / 2,
      size: 1.0,
      does: [
        ['talk', 8, { mood: 'happy' }],
        ['f_fold', 3],
        ['listen', 8],
        ['hand', 2.3],
      ],
      face: { iris: '#3a2a1c', brow: '#1d1814', bw: 15, stache: '#1d1814', old: 0.4 },
      look: {
        head: 'guard',
        wide: 1.1,
        belly: 0.6,
        skin: '#d3a07a',
        hair: { kind: 'short', col: '#1d1814', col2: '#4a4038' },
        top: { col: '#f7f3ea', sleeve: 'rolled', buttons: '#2b2723', collar: '#c5342f' },
        legs: { kind: 'trousers', col: '#2b2e33' },
        apron: { col: '#a8322a', col2: '#f4e9d0', hem: 0.5 },
        shoes: '#2b2723',
        holds: [{ hand: 'R', at: [0.0, -0.01, 0.05], box: [0.022, 0.02, 0.022], col: '#fffaf0' }],
      },
      says: {
        hit: [
          'You spilled one coffee. In this town that is one crime.',
          'Ahi! I have a bell for customers. Use the bell.',
          'I bounced one off my uncle once. He is still talking about it.',
        ],
        near: ['Attento! The cups are older than you!', 'That was nearly in the cappuccino.'],
        clap: ['Bravo! That one goes on the wall. With the others.', 'Bellissimo. A coffee for the ball.'],
        miss: ['Too much arm. A little sugar. Again.', 'My espresso machine also misses on Mondays.'],
        hello: [
          'Bar Rimbalzo. Everything comes back, even the customers.',
          'Do not feed the cat on the balcony. He already has eleven balls.',
        ],
        keep: ['This one pays for the coffee.'],
        back: ['There. On the house. Off the house.'],
      },
    },
    {
      id: 'pina',
      name: 'Signora Pina',
      label: 'Signora Pina at her window',
      at: [-2.86, 1.52, 8.0],
      yaw: Math.PI / 2,
      size: 0.98,
      window: 1,
      risk: 5,
      does: [
        ['rail', 14],
        ['call', 2.4],
        ['rail', 9],
      ],
      face: { iris: '#5b6a4a', lip: '#b23a48', brow: '#8a857c', bw: 10, old: 0.9 },
      look: {
        head: 'juno',
        fem: 1,
        wide: 1.14,
        skin: '#e0b290',
        hair: { kind: 'curls', col: '#b9b3aa', col2: '#e0dbd2' },
        top: { col: '#5f86a8', pat: 'dots', col2: '#f4f1e6', sleeve: 'rolled' },
        legs: { kind: 'trousers', col: '#4a4038' },
      },
      says: {
        hit: [
          'Forty years at this window. FORTY.',
          'I saw who threw that. I see who throws everything.',
          'That was my good side.',
        ],
        near: ['The geraniums! Mind the geraniums!', 'I felt the wind of it. Quite refreshing.'],
        clap: ['Oh, bello! I am telling the third floor.', 'I saw it. I will say I saw it bigger.'],
        miss: ['Twenty-eight steps, tesoro. It is counting them.', 'The cellar thanks you.'],
        hello: ['Up or down? Make up your mind, I am following this.'],
        keep: ['It can sit with me a while. It looks tired.'],
        back: ['Catch! And eat something.'],
      },
    },
    {
      id: 'ettore',
      name: 'Nonno Ettore',
      hat: 'Nonno Ettore’s flat cap',
      at: [-9.32, -4, 14.95],
      yaw: -Math.PI / 2,
      size: 0.96,
      sits: 1,
      risk: 4.5,
      does: [
        ['sit', 16],
        ['sittalk', 5],
      ],
      face: { iris: '#5f7f8a', brow: '#d8d2c8', lash: '#4a403a', bw: 15, old: 1.3, stache: '#dcd6cc', sleepy: 0.24 },
      look: {
        head: 'guard',
        wide: 1.04,
        belly: 0.4,
        skin: '#cf9d7c',
        hair: { kind: 'short', col: '#cfcac2' },
        hat: { kind: 'flat', col: '#5a6a5c', pat: 'check', col2: '#435046' },
        top: { col: '#c9a36a', pat: 'knit', col2: '#a9834a', open: '#f4f1e6' },
        legs: { kind: 'trousers', col: '#5d5044' },
        shoes: '#4a3024',
      },
      says: {
        hit: [
          'I was asleep. Now I am asleep and annoyed.',
          'In 1961 a goose did that. The goose apologised.',
          'Again. Left shoulder. It is stiff.',
        ],
        near: ['The well gives most of them back. Most.', 'I heard that one. I do not hear many things.'],
        clap: ['Ecco. That is how you do it with an olive.', 'I would stand up, but you would have to help me.'],
        miss: ['The valley has it now. The valley is patient.'],
        hello: ['Sit. The view is free. The bench is mine.', 'On a clear day you can see tomorrow from here.'],
        keep: ['I keep it warm. Give me a moment.'],
        back: ['Go on. It wants to run.'],
      },
    },
    {
      id: 'fabio',
      name: 'Fabio',
      minds: 'vespa',
      at: [-14.75, -4, 22.95],
      yaw: 2.6,
      size: 1.03,
      does: [
        ['f_fold', 6],
        ['idle_guard', 7],
        ['f_shake', 2.6],
        ['', 0, { to: [-12.0, 22.75], face: -2.8 }],
        ['listen', 7],
        ['f_scratch', 2.4],
        ['', 0, { to: [-14.75, 22.95], face: 2.6 }],
      ],
      face: { iris: '#3f5a3a', brow: '#2a1d18', bw: 14 },
      look: {
        head: 'you',
        skin: '#c98f66',
        hair: { kind: 'long', col: '#2a1d18', col2: '#5a4034' },
        glasses: '#15161c',
        top: { col: '#3f9ea6', sleeve: 'long', puff: 0.014, collar: '#f4e9d0', buttons: '#f4e9d0' },
        legs: { kind: 'trousers', col: '#e6dcc6' },
        scarf: { col: '#c5473c', col2: '#f4e9d0', pat: 'stripes' },
        shoes: '#8c4a35',
      },
      says: {
        hit: [
          'Me, fine. ME, fine. Just not the Vespa.',
          'Her name is Celestina and she has feelings.',
          'I polished that this morning. And at noon.',
        ],
        near: ['Not the paint! NOT the paint!', 'Closer to me. Yes. Hit me instead.'],
        clap: ['Okay. OKAY. That was a good one. Far from the Vespa.', 'Celestina liked that.'],
        miss: ['Good. Miss. Keep missing. That way.'],
        hello: ['You can look. With your eyes.', 'She does ninety. Downhill. With wind.'],
        keep: ['Confiscated, in the name of Celestina.'],
        back: ['Fine. Throw it at the wall. Walls are for that.'],
      },
    },
    {
      id: 'aldo',
      name: 'Aldo',
      hat: 'Aldo’s straw hat',
      at: [13.15, 1.2, -25.2],
      yaw: 0,
      size: 0.98,
      sits: 1,
      risk: 4.5,
      busy: 1,
      does: [
        ['sit', 13],
        ['sittalk', 5],
      ],
      face: { iris: '#4a3a24', brow: '#4a403a', bw: 16, old: 0.8, stache: '#5a4f46' },
      look: {
        head: 'guard',
        wide: 1.14,
        belly: 0.9,
        skin: '#c79270',
        hair: { kind: 'short', col: '#5a4f46' },
        hat: { kind: 'straw', col: '#e8d3a0' },
        top: { col: '#f4e9d0', pat: 'pin', col2: '#8fa8b8', sleeve: 'short' },
        legs: { kind: 'trousers', col: '#7a6a52' },
        shoes: '#6a4a34',
      },
      says: {
        hit: [
          'That is not a legal move.',
          'Bruno! He sent somebody!',
          'I was winning. Write that down. I WAS winning.',
        ],
        near: ['It nearly took my bishop.', 'Quiet, please. He is about to lose.'],
        clap: ['Checkmate. Whatever that was, checkmate.'],
        miss: ['He throws like Bruno plays.'],
        hello: ['We started this game in spring. He is thinking.'],
        keep: ['It is a pawn now.'],
        back: ['Promoted. Off you go.'],
      },
    },
    {
      id: 'bruno',
      name: 'Bruno',
      at: [13.15, 1.2, -23.6],
      yaw: Math.PI,
      size: 0.97,
      sits: 1,
      risk: 4.5,
      busy: 1,
      does: [
        ['sit', 17],
        ['sittalk', 4],
      ],
      face: { iris: '#5b6a70', brow: '#e0dbd2', bw: 12, old: 1.1, sleepy: 0.2 },
      look: {
        head: 'you',
        skin: '#dcae8c',
        hair: { kind: 'short', col: '#e0dbd2', front: 0.8 },
        glasses: '#2b2723',
        beard: '#e0dbd2',
        top: { col: '#7a4a4a', pat: 'knit', col2: '#5d3535', collar: '#f4f1e6' },
        legs: { kind: 'trousers', col: '#4a4f58' },
        shoes: '#3a3230',
      },
      says: {
        hit: ['Now I have forgotten my move. I start again.', 'Aldo, that is cheating.', 'Hm. Knight takes ball.'],
        near: ['Do not rush me.', 'I saw it coming. I see everything coming. Slowly.'],
        clap: ['I would have done it in more moves. Better moves.'],
        miss: ['Think eleven throws ahead.'],
        hello: ['Shh. I move on Thursday.'],
        keep: ['A new piece. I like it.'],
        back: ['No. It does not go diagonally.'],
      },
    },
    {
      id: 'letizia',
      name: 'Suor Letizia',
      at: [6.7, 6.5, 22.2],
      yaw: 0.1,
      size: 0.95,
      returns: ['fumo'],
      does: [
        ['peg', 7],
        ['hand', 2.3],
        ['', 0, { to: [7.7, 19.6], face: -1.2 }],
        ['listen', 7],
        ['f_shake', 2.6],
        ['', 0, { to: [6.7, 22.2], face: 0.1 }],
      ],
      face: { iris: '#4a5a6a', brow: '#8a857c', bw: 9, old: 0.8, mood: 'happy' },
      look: {
        head: 'juno',
        fem: 1,
        wide: 1.08,
        skin: '#e4bb9c',
        hair: { kind: 'short', col: '#f4f1e6', col2: '#f4f1e6' },
        hat: { kind: 'kerchief', col: '#2b2e38', col2: '#2b2e38', pat: 'plain' },
        glasses: '#8d979b',
        top: { col: '#2b2e38', sleeve: 'long', collar: '#f7f3ea' },
        legs: { kind: 'skirt', col: '#2b2e38', hem: 0.14, flare: 0.34 },
        scarf: { col: '#f7f3ea', col2: '#f7f3ea', pat: 'plain' },
        apron: { col: '#8fa8b8', col2: '#f4f1e6', pat: 'pin', hem: 0.45 },
        shoes: '#2b2723',
      },
      says: {
        hit: [
          'I forgive you. I will also tell your grandmother.',
          'The other cheek? Very well. But only the one.',
          'Child, that is a vegetable garden, not a goal.',
        ],
        near: ['Mind the tomatoes! They are resting.', 'Up here? How did you... never mind. Watch the edge.'],
        clap: ['Oh! I nearly said a word.', 'We used to ring that bell with apricots. Do not write that down.'],
        miss: ['Patience is a virtue. Aiming is another.'],
        hello: [
          'You came over the roofs? So did I, once.',
          'If one goes down the chimney, wait. Sister Agnese has a strong arm.',
        ],
        keep: ['Into the sleeve. Many things live in this sleeve.'],
        back: ['Go in peace. And lower.'],
      },
    },
  ],
  /* Bangkok, after dark. The monk is there to sweep, and he is always kind */
  bangkok: [
    {
      id: 'noi',
      name: 'Noodle auntie',
      at: [-11.55, 0.1, -3.45],
      yaw: 0.1,
      size: 1.0,
      returns: ['soup'],
      does: [
        ['hand', 2.4],
        ['talk', 8, { mood: 'happy' }],
        ['listen', 5],
        ['f_shake', 2.6],
      ],
      face: { iris: '#2f1d12', brow: '#1d1412', lip: '#b8404a', bw: 10, old: 0.6, mood: 'happy' },
      look: {
        head: 'juno',
        fem: 1,
        wide: 1.14,
        belly: 0.5,
        skin: '#c69068',
        hair: { kind: 'bun', col: '#1d1614', col2: '#5a4a44', back: -0.2 },
        hat: { kind: 'kerchief', col: '#2e7d6b', col2: '#f2ead6' },
        top: { col: '#d1473c', pat: 'dots', col2: '#ffe2b8', sleeve: 'short' },
        legs: { kind: 'skirt', col: '#3a4a6a', pat: 'check', col2: '#5a6a8a', hem: 0.3 },
        apron: { col: '#f2ead6', col2: '#2e7d6b', pat: 'pin' },
        shoes: '#4a3a5a',
        holds: [
          {
            hand: 'R',
            rod: [
              [0, 0.0, -0.02],
              [0, 0.03, 0.12],
              [0, 0.02, 0.3],
            ],
            r: [0.009, 0.008, 0.008],
            col: '#8a8e94',
          },
          { hand: 'R', at: [0, 0.01, 0.32], box: [0.035, 0.012, 0.035], col: '#a8acb0' },
        ],
      },
      says: {
        hit: ['โอ๊ย! I am holding SOUP.', 'That was my ladle arm, luk.', 'No free noodles for you. Small ones. Fine.'],
        near: ['ระวัง! The broth is older than you!', 'Closer and it is a fish ball.'],
        clap: ['เก่งมาก! Extra pork for that one.', 'Did you see? Come, sit, eat, tell me again.'],
        miss: ['You are throwing hungry. I can tell.', 'Eat first. Then throw.'],
        hello: ['Have you eaten yet?', 'The hatch on the roof is for STEAM. Only steam.'],
        keep: ['Into the pot you go.'],
        back: ['Here. Now it tastes of star anise.'],
      },
    },
    {
      id: 'chai',
      name: 'Uncle Chai',
      label: 'Uncle Chai, fast asleep',
      hat: 'Uncle Chai’s hat',
      at: [-21.9, 0.12, -11.95],
      yaw: 0,
      sits: 1,
      turn: 0.5,
      risk: 4,
      mood: 'calm',
      greets: 0,
      does: [
        ['sit', 30],
        ['sittalk', 3],
        ['sit', 40],
      ],
      face: { iris: '#2f1d12', brow: '#2a2320', bw: 14, stache: '#2a2320', old: 0.7, sleepy: 0.62 },
      look: {
        head: 'guard',
        wide: 1.05,
        belly: 0.55,
        skin: '#a8704a',
        hair: { kind: 'short', col: '#2a2320', col2: '#6a625c' },
        hat: { kind: 'cap', col: '#3f6a9a', col2: '#f2ead6', peak: 0.055 },
        top: { col: '#e08a2f', collar: '#2b2e33', sleeve: 'short' },
        legs: { kind: 'trousers', col: '#3a4048' },
        shoes: '#5a4030',
      },
      says: {
        hit: ['Zzz... two hundred baht... what?', 'Wrong stop. I am not driving.', 'Is it morning? It is not morning.'],
        near: ['Mmf. Mosquito. Big one.', 'Zzz... no meter... zzz...'],
        clap: ['I saw that. With this eye.', 'Zzz... good arm... zzz...'],
        hello: ['Sukhumvit? After my nap.', 'I am closed. My eyes are closed. See?'],
        keep: ['Lost property. My favourite kind.'],
        back: ['Here. I dreamed it was a mango.'],
      },
    },
    ...[
      {
        id: 'tak1',
        name: 'Ton',
        at: [-7.05, 6.3, -9.0],
        yaw: Math.PI / 2,
        look: {
          head: 'you',
          skin: '#b57a50',
          hair: { kind: 'short', col: '#16120f' },
          top: { col: '#3f7fb0', pat: 'stripes', col2: '#f2ece0', sleeve: 'short' },
          legs: { kind: 'shorts', col: '#f2ece0' },
          shoes: '#e8e2d6',
          socks: '#3f7fb0',
        },
        face: { iris: '#2f1d12', brow: '#16120f', bw: 13 },
        says: {
          hit: ['One ball at a time, please!', 'That is not rattan.', 'Hey! Eleven! We were at eleven!'],
          near: ['Is that thing in or out?', 'New player! Too small, too bouncy.'],
          clap: ['โห! No hands next time.', 'Rooftop rules: that counts double.'],
          miss: ['Off the tank is easier.', 'The gecko saw nothing.'],
          hello: [
            'Feet only up here. Balls like yours: anything goes.',
            'Careful of the hatch next door. It eats balls.',
          ],
          keep: ['Mine till we finish the point.'],
          back: ['Your serve.'],
        },
      },
      {
        id: 'tak2',
        name: 'Mai',
        at: [-2.35, 6.3, -9.0],
        yaw: -Math.PI / 2,
        look: {
          head: 'juno',
          fem: 1,
          skin: '#cf9a72',
          hair: { kind: 'braid', col: '#1a1412', col2: '#3a2a24' },
          top: { col: '#d1473c', sleeve: 'short', pat: 'stripes', col2: '#ffd23f' },
          legs: { kind: 'shorts', col: '#26324a' },
          shoes: '#ffd23f',
          socks: '#f2ece0',
        },
        face: { iris: '#3a2416', brow: '#1a1412', lip: '#b8505a', bw: 10 },
        says: {
          hit: [
            'Ow. Do you know what my knee costs?',
            'Interference! Replay the point!',
            'I head balls. I do not body them.',
          ],
          near: ['Ooh. Send it again, higher.', 'Ton! Focus! Not that ball!'],
          clap: ['Okay, THAT was takraw.', 'Teach me the spin.'],
          miss: ['Hips. It is all hips.'],
          hello: ['Seventy-one in a row. Do not make me lose count.', 'You climbed? There is a ladder, you know.'],
          keep: ['Winner keeps the ball.'],
          back: ['Fine. Loser gives it back.'],
        },
      },
    ].map((d) => ({ ...d, size: 0.97, risk: 4, busy: 1, greets: 0, does: [['kick', 600]] })),
    {
      id: 'monk',
      name: 'Luang Phi',
      label: 'the monk with the broom',
      at: [16.9, 0, 0.6],
      yaw: 0.6,
      size: 1.0,
      returns: ['pond'],
      risk: 5,
      mood: 'happy',
      greets: 0,
      does: [
        ['water', 9],
        ['listen', 4],
        ['', 0, { to: [17.6, -2.6], face: -0.9 }],
        ['water', 10],
        ['', 0, { to: [20.9, -2.4], face: 0.4 }],
        ['water', 7],
        ['listen', 5],
        ['', 0, { to: [16.9, 0.6], face: 0.6 }],
      ],
      face: { iris: '#2f1d12', brow: '#c69068', bw: 5, old: 0.35, mood: 'happy' },
      look: {
        head: 'guard',
        skin: '#b98058',
        hair: { kind: 'none' },
        top: { col: '#d9782a', sleeve: 'rolled', puff: 0.016, tuck: 1 },
        legs: { kind: 'skirt', col: '#d9782a', hem: 0.2, flare: 0.12 },
        scarf: { col: '#b85a1e' },
        shoes: '#6a4a34',
        grip: { R: 0.95 },
        holds: [
          {
            hand: 'R',
            rod: [
              [-0.34, 0.03, 0.05],
              [0, -0.01, 0.0],
              [0.52, -0.05, -0.1],
              [0.62, -0.06, -0.12],
            ],
            r: [0.012, 0.012, 0.013, 0.014],
            col: '#c9a86a',
          },
          {
            hand: 'R',
            rod: [
              [0.62, -0.06, -0.12],
              [0.8, -0.075, -0.15],
              [0.95, -0.085, -0.17],
            ],
            r: [0.02, 0.055, 0.075],
            col: '#a8803a',
          },
        ],
      },
      says: {
        hit: [
          'Everything that bounces comes back.',
          'No harm. The leaves hit me all day.',
          'It wanted to come in. All are welcome.',
        ],
        near: ['Ah. It changed its mind.', 'A small breeze. Thank you.'],
        clap: ['The bell heard you. So did I.', 'Very calm. Very good.'],
        miss: ['Let it go. Then go and get it.', 'The leaves also miss the basket.'],
        hello: [
          'I sweep. The tree drops more. We are both happy.',
          'The bells are for ringing. Gently is also ringing.',
        ],
        keep: ['I will hold it while you breathe.'],
        back: ['There. Lighter now.'],
      },
    },
    {
      id: 'lek',
      name: 'Lek',
      label: 'the barber',
      at: [-23.5, 0.05, 3.15],
      yaw: Math.PI,
      size: 0.99,
      does: [
        ['peg', 8],
        ['talk', 5],
        ['peg', 6],
        ['f_shake', 2.6],
      ],
      face: { iris: '#2f1d12', brow: '#16120f', bw: 15, stache: '#16120f' },
      look: {
        head: 'guard',
        skin: '#c08a62',
        hair: { kind: 'short', col: '#16120f', thick: 0.034 },
        top: { col: '#f2ece0', collar: '#3f7fb0', buttons: '#3f7fb0', sleeve: 'short' },
        legs: { kind: 'trousers', col: '#2f3a4a' },
        shoes: '#8c2f28',
        holds: [{ hand: 'R', at: [0, 0, 0.07], box: [0.01, 0.02, 0.06], col: '#c9ccd0' }],
      },
      says: {
        hit: ['Hold STILL. Not you. Him. Both.', 'I have scissors and a mirror. I saw who did that.'],
        near: ['That nearly gave him a fringe.', 'A little off the top. Not the whole top.'],
        clap: ['Clean lines! I respect clean lines.', 'Now that is a fade.'],
        miss: ['Crooked. I can fix hair, not that.'],
        hello: [
          'Same as last time? There was no last time.',
          'Sit, sit. He is nearly done. He has been nearly done since six.',
        ],
        keep: ['This goes in the jar with the combs.'],
        back: ['Trimmed it for you.'],
      },
    },
    {
      id: 'sak',
      name: 'Mr. Sak',
      label: 'Mr. Sak in the barber’s chair',
      at: [-23.42, 0.05, 2.45],
      yaw: Math.PI / 2,
      size: 0.96,
      sits: 1,
      turn: 0.7,
      risk: 4.5,
      does: [
        ['sit', 20],
        ['sittalk', 4],
      ],
      face: { iris: '#2f1d12', brow: '#77706a', bw: 12, old: 0.9 },
      look: {
        head: 'guard',
        wide: 1.05,
        belly: 0.7,
        skin: '#bd8a66',
        hair: { kind: 'short', col: '#77706a', front: 0.8 },
        glasses: '#2b2723',
        top: { col: '#a8d0d8', pat: 'pin', col2: '#f2ece0', hem: 0.7, puff: 0.03 },
        legs: { kind: 'trousers', col: '#5d5044' },
        apron: { col: '#a8d0d8', hem: 0.45 },
        shoes: '#3a2a20',
      },
      says: {
        hit: [
          'Is that included in the haircut?',
          'I came for a TRIM.',
          'My wife will ask what happened. I will say: progress.',
        ],
        near: ['Did you feel that? I felt that.', 'Lek. LEK. Left side.'],
        clap: ['Bravo. I would clap, but, the cape.', 'I nodded. That was a mistake.'],
        hello: ['Do I look younger? Be careful.', 'He is good. He is slow. He is good.'],
      },
    },
    {
      id: 'pim',
      name: 'Pa Pim',
      label: 'Pa Pim in her boat',
      hat: 'Pa Pim’s straw hat',
      at: [-0.75, -1.14, 7.5],
      yaw: Math.PI,
      size: 0.95,
      sits: 1,
      low: 1,
      does: [
        ['cross', 18],
        ['cross', 12, { mood: 'happy' }],
      ],
      face: { iris: '#2f1d12', brow: '#4a403a', lip: '#a84a4a', bw: 9, old: 0.9, mood: 'happy' },
      look: {
        head: 'juno',
        fem: 1,
        wide: 1.1,
        belly: 0.4,
        skin: '#b57a50',
        hair: { kind: 'bun', col: '#5a524c', col2: '#8d8780' },
        hat: { kind: 'straw', col: '#e2c98f', band: '#d1473c' },
        top: { col: '#7a4a8a', pat: 'dots', col2: '#f2c8e0', sleeve: 'long' },
        legs: { kind: 'trousers', col: '#2f4a5a', flare: 1.2 },
        shoes: '#b57a50',
      },
      says: {
        hit: [
          'You will sink me! And the mangoes!',
          'I sell round things. I do not collect them.',
          'Splash me and you buy a pineapple.',
        ],
        near: ['Not in the durian!', 'If it lands in the boat, it is fruit.'],
        clap: ['One mango for you. A small one.', 'My boat rocked. In a good way.'],
        miss: ['The canal keeps what it likes.', 'It floats, luk. Go downstream.'],
        hello: ['Rose apples, mangoes, one tennis racket. Do not ask.', 'Mind the last step. It is not a step.'],
        keep: ['Ten baht a kilo now.'],
        back: ['Here. It was not ripe.'],
      },
    },
    {
      id: 'joy',
      name: 'Joy',
      label: 'Joy, singing',
      at: [-23.3, 0.05, -11.1],
      yaw: Math.PI / 2,
      size: 0.96,
      does: [
        ['sing', 22, { mood: 'happy' }],
        ['w_groove', 5],
        ['sing', 16],
        ['listen', 3],
      ],
      face: { iris: '#3a2416', brow: '#4a2030', lip: '#e03a7a', liner: '#d84a9a', wing: 1, bw: 9, mood: 'happy' },
      look: {
        head: 'juno',
        fem: 1,
        skin: '#d9a57c',
        hair: { kind: 'long', col: '#3a1a2a', col2: '#c03a7a' },
        top: { col: '#e0508a', pat: 'dots', col2: '#ffd9ec', sleeve: 'short' },
        legs: { kind: 'skirt', col: '#2a2440', hem: 0.45 },
        shoes: '#f2d23f',
        grip: { L: 0.9, R: 0.9 },
        holds: ['L', 'R'].slice(1).flatMap((hand) => [
          {
            hand,
            rod: [
              [0, -0.02, -0.02],
              [0, 0.03, 0.1],
              [0, 0.05, 0.14],
            ],
            r: [0.012, 0.016, 0.026],
            col: '#26262c',
          },
        ]),
      },
      says: {
        hit: ['That was my big note!', 'I was in the CHORUS.', 'Heckled. By a ball.'],
        near: ['♪ เด้ง ดึ๋ง ดึ๋ง... ♪', '♪ something flew by... and it was not lo-o-ove ♪'],
        clap: ['Thank you, thank you. Oh, for YOU. Fair.', 'Encore! Do it again!'],
        miss: ['Off key.', 'We all crack on the high ones.'],
        hello: [
          'One song, one hundred baht. I sing. You leave.',
          'I have been number one here for nine years. It is my microphone.',
        ],
        keep: ['This is my tip now.'],
        back: ['Catch! Second verse!'],
      },
    },
    {
      id: 'yai',
      name: 'Khun Yai',
      label: 'Khun Yai and her roof garden',
      at: [-12.4, 7, -7.05],
      yaw: 0,
      size: 0.88,
      risk: 4.5,
      does: [
        ['water', 12],
        ['listen', 5],
        ['', 0, { to: [-13.4, -7.1], face: 0.1 }],
        ['water', 10],
        ['', 0, { to: [-12.4, -7.05], face: 0 }],
      ],
      face: { iris: '#3a2a20', brow: '#cfc9c0', lip: '#9a5a50', bw: 8, old: 1.2 },
      look: {
        head: 'juno',
        fem: 1,
        skin: '#b98560',
        hair: { kind: 'bun', col: '#d8d2ca', col2: '#a8a098', back: -0.3 },
        glasses: '#8c2f28',
        top: { col: '#f2ece0', pat: 'dots', col2: '#d97fae', sleeve: 'rolled' },
        legs: { kind: 'skirt', col: '#2f6b5a', pat: 'check', col2: '#c79a2e', hem: 0.16 },
        shoes: '#6a3a3a',
        low: 1,
        grip: { R: 0.9 },
        holds: [
          { hand: 'R', at: [0, -0.13, 0.0], box: [0.055, 0.075, 0.075], col: '#3f9a6a' },
          {
            hand: 'R',
            rod: [
              [0, -0.15, 0.06],
              [0, -0.09, 0.2],
              [0, -0.05, 0.27],
            ],
            r: [0.014, 0.011, 0.02],
            col: '#3f9a6a',
          },
        ],
      },
      says: {
        hit: [
          'I am eighty-one. I have been hit by better.',
          'Mind the orchids, not me.',
          'Climb up here and hit an old lady. Lovely.',
        ],
        near: ['My orchids! My ORCHIDS!', 'The basil ducked. Good basil.'],
        clap: ['Again, for the basil. It was facing the wrong way.', 'My husband climbed like you. Once.'],
        miss: ['Do not water the soup with it.', 'Try the tank. It booms. I like the boom.'],
        hello: [
          'You came up the outside? Everyone is so young.',
          'The tank booms. The hatch swallows. The basil bites.',
        ],
        keep: ['I shall plant it.'],
        back: ['It did not grow. Take it.'],
      },
    },
    {
      id: 'art',
      name: 'Tuk-tuk driver',
      in: 'tuk',
      minds: 'tuk',
      at: [0, 0.16, 0.22],
      sits: 1,
      size: 0.9,
      does: [['drive', 60]],
      face: { iris: '#2f1d12', brow: '#16120f', bw: 13 },
      look: {
        head: 'you',
        skin: '#b57a50',
        hair: { kind: 'short', col: '#16120f' },
        hat: { kind: 'cap', col: '#d1473c', col2: '#ffd23f' },
        top: { col: '#2e7d6b', collar: '#f2ece0', sleeve: 'short' },
        legs: { kind: 'trousers', col: '#26323c' },
        grip: { L: 0.9, R: 0.9 },
      },
      says: {
        hit: [
          'น้อง! That is a paint job!',
          'No stopping! I have a green light! Somewhere!',
          'Two hundred baht to hit it again.',
        ],
      },
    },
    {
      id: 'captain',
      name: 'Longtail captain',
      in: 'longtail',
      minds: 'boat',
      at: [0, 0.42, -4.1],
      size: 0.98,
      does: [['lever', 60]],
      face: { iris: '#2f1d12', brow: '#16120f', bw: 14, stache: '#16120f' },
      look: {
        head: 'guard',
        skin: '#a06a44',
        hair: { kind: 'short', col: '#16120f' },
        hat: { kind: 'straw', col: '#d8c08a', band: '#3f7fb0' },
        top: { col: '#e8e2d6', sleeve: 'rolled' },
        legs: { kind: 'shorts', col: '#3f6a9a' },
      },
      says: {
        hit: ['Man overboard! Oh. Ball aboard!', 'This is an express boat!', 'No refunds, no returns, no brakes!'],
      },
    },
    ...[
      ['tuk', [-0.26, 0.2, -0.62], 1, '#f2c63f', 'long', '#d9a57c'],
      ['tuk', [0.26, 0.2, -0.62], 1, '#8fb0c4', 'short', '#c08a62'],
      ['longtail', [-0.2, 0.05, 0.4], 1, '#d97fae', 'bun', '#cf9a72'],
      ['longtail', [0.2, 0.05, 1.7], 1, '#5a9a9b', 'short', '#b57a50'],
    ].map(([ride, at, sits, col, hair, skin], i) => ({
      id: 'fare' + i,
      name: 'A passenger',
      in: ride,
      extra: 1,
      sits,
      at,
      yaw: [0.3, -0.2, 0.5, -0.4][i],
      size: 0.9,
      does: [['sit', 60]],
      face: { mood: i % 2 ? 'calm' : 'happy' },
      look: {
        head: i % 2 ? 'you' : 'juno',
        fem: i % 2 ? 0 : 1,
        skin,
        hair: { kind: hair, col: '#1d1614' },
        top: { col, pat: ['plain', 'check', 'dots', 'stripes'][i], col2: '#f2ece0' },
      },
    })),
  ],
};
