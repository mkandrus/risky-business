// The game itself: setting up a place, the kids' bodies, throwing, input and the frame loop. The rest is mixed in at the bottom.
import { THREE, G as GU } from './render.js';
import { Physics, DT, G as grav } from './physics.js';
import { Actor } from './people.js';
import { BallMesh, rollBall, traitOf } from './ball.js';
import { World } from './world.js';
import { Judge } from './shots.js';
import * as Snd from './audio.js';
import { Chapel } from './chapel.js';
import { Scouts } from './scouts.js';
import { Loop, newCall } from './loop.js';
import { Players } from './players.js';
import { Tapes } from './tapes.js';
import { FX } from './fx.js';
import { PLACES } from './places.js';
import { Luck } from './luck.js';
import { clamp, lerp, damp, smooth } from './util.js';
import { Catching } from './catching.js';
import { Machine } from './machine.js';
import { Match } from './match.js';
import { Camera } from './camera.js';
import { Hud } from './hud.js';
import { Climb } from './climb.js';
import { Dig } from './dig.js';
import { Locals } from './locals.js';
import { Dogs } from './dogs.js';
import { Wardrobe, normalizeLook } from './wardrobe.js';
import { writeSlot, makeRoom } from './saves.js';
import { Online } from './online.js';
import { Story } from './story.js';
import { Bouncing } from './bouncing.js';
import { Relics } from './relics.js';
import { Search } from './search.js';
import { Marks } from './marks.js';
import { NetTool } from './net-tool.js';
import { Drains } from './drains.js';
import { Traffic } from './traffic.js';
import { Passport } from './passport.js';
import { Onboard, Transit } from './transit/onboard.js';
import { Stranger } from './transit/stranger.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
class Kid {
  constructor(game, id, name, data, human) {
    Object.assign(this, {
      game,
      id,
      name,
      human,
      data,
      letters: 0,
      st: 'hand',
      sim: null,
      judge: null,
      did: {},
      acc: 0,
      tt: 0,
      jy: 0,
      goal: null,
      plan: null,
      wait: 0,
    });
    const look = id === 'you' ? normalizeLook(game.save.look) : null;
    this.a = new Actor(look ? game.crew[look.fit] || game.crew.you : game.crew[id], id, look, game.crew);
    if (human) this.a.wallAhead = (x, y, z, dx, dz) => game.phys.ray(x, y, z, dx, 0, dz, 1, game.phys.now, 0, 'you');
    this.a.nearAt = (x, y, z) => game.phys.near(x, y, z, game.phys.now, id);
    this.a.rayAt = (x, y, z, dx, dy, dz, max, r = 0) => game.phys.ray(x, y, z, dx, dy, dz, max, game.phys.now, r, id);
    this.a.groundAt = (x, y, z) => game.phys.ground(x, y, z, game.phys.now, 'crew');
    game.R.scene.add(this.a.root);
    this.ball = new BallMesh(game.R, data);
    game.R.scene.add(this.ball);
    if (!data) {
      this.st = 'none';
      this.ball.visible = false;
    }
  }
  equip(d) {
    this.data = d;
    this.gift = null;
    this.pend = null;
    this.tossed = false;
    this.ball.dress(d);
    this.ball.visible = true;
    this.st = 'hand';
    this.sim = null;
  }
  spec() {
    const t = traitOf(this.data);
    return { r: t.r, e: t.e, ex: t.ex, lop: t.lop, curve: t.curve, skip: this.id };
  }
}
export class Game {
  constructor(R, place, crew, props, ui, save, saveSlot = 'slot-1') {
    Object.assign(this, {
      R,
      place,
      crew,
      ui,
      save,
      saveSlot,
      t: 0,
      ts: 1,
      mode: 'title',
      yaw: Math.PI - 0.35,
      pitch: -0.02,
      charge: -1,
      pw: 0,
      pu: 0,
      streak: 0,
      spin: 0,
      lob: false,
      call: null,
      editing: false,
      match: null,
      chaseT: 0,
      rec: [],
      hist: [],
      keys: {},
      buf: 0,
      back: false,
      hint0: 0,
      stepT: 0,
      combo: 0,
    });
    const cf = (this.cf = PLACES[place.name]);
    this.phys = new Physics(place, cf);
    this.phys.now = 0;
    const p = this.phys;
    for (const [id, n] of [
      ['juno', 'Juno'],
      ['teo', 'Teo'],
      ['you', 'you'],
    ])
      p.surf[id] = { label: n, mat: 'body', call: false, risk: 2 };
    this.world = new World(R, place, p, props);
    this.movers = this.world.poses;
    const rb = (seed, kind, col, name, trait) => ({ ...rollBall(seed, 'Chile'), kind, col, name, trait, bond: 200 });
    this.you = new Kid(
      this,
      'you',
      'You',
      save.balls.find((b) => b.state === 'pocket' && b.id === save.cur) ||
        save.balls.find((b) => b.state === 'pocket') ||
        null,
      true,
    );
    this.juno = new Kid(
      this,
      'juno',
      'Juno',
      rb(77, 'swirl', ['#ff5da2', '#3ddbd9', '#ffe6f3'], 'Doctor Bounce', 'true'),
      false,
    );
    this.teo = new Kid(
      this,
      'teo',
      'Teo',
      rb(12, 'planet', ['#ffb400', '#e4572e', '#fff3cf'], 'Kevin', 'lively'),
      false,
    );
    this.kids = [this.you, this.juno, this.teo];
    this.me = this.you;
    this.pose = true;
    const at = (k, x, z, y) => {
      k.a.pos.set(x, 0, z);
      k.a.yaw = k.a.face = y;
      k.home = { x, z };
    };
    at(this.you, ...cf.start[0]);
    at(this.juno, ...cf.start[1]);
    at(this.teo, ...cf.start[2]);
    this.juno.skill = 0.01;
    this.teo.skill = 0.016;
    for (const k of this.kids)
      p.addMover({
        id: k.id,
        crew: true,
        pose: () => ({ x: k.a.pos.x, y: k.a.pos.y, z: k.a.pos.z, yaw: 0, vx: k.a.vel.x, vy: 0, vz: k.a.vel.z }),
        col: [{ t: 'cyl', s: k.id, c: [0, 0.82, 0], r: 0.2, h: 0.8 }],
      });
    this.fx = new FX(R, R.scene);
    this.fx.floor = (x, y, z) => this.phys.ground(x, y, z, 0, 'crew');
    this.cp = V(0, 1.4, 8);
    this.ct = V(0, 1.4, 0);
    R.sun.target.position.set(0, 0, 0);
    if (place.name === 'chapel') this.sneak = new Chapel(this);
    if (cf.city) this.transit = new Onboard(this);
    this.locals = new Locals(this);
    this.dogs = new Dogs(this, cf.dogs);
    this.transit?.begin();
  }
  coins(n = 0) {
    this.save.coins = Math.max(0, this.save.coins + n);
    if (n) this.persist();
    return this.save.coins;
  }
  persist() {
    this.save.cur = this.you.data?.id ?? null;
    // writing every ball and its picture takes a moment, so wait until the catch is over (see flush in main.js)
    clearTimeout(this.saveT);
    this.saveT = setTimeout(() => this.flush(), 900);
  }
  flush() {
    if (!this.saveT) return;
    clearTimeout(this.saveT);
    this.saveT = 0;
    try {
      /* the browser only gives a game so much room. When it is full, the oldest things go first, and you are told if it was a ball */
      for (let i = 0; i < 200 && !writeSlot(this.saveSlot || 'slot-1', this.save); i++) {
        const o = makeRoom(this.save);
        if (!o) break;
        if (o.ball) this.forgotten(o.ball);
      }
    } catch (e) {
      console.warn('could not save', e);
    }
  }
  /** Swap the active save file live (used when picking or creating a save on the opening menu). */
  useSave(nextSave, slotId) {
    this.flush();
    this.save = nextSave;
    this.saveSlot = slotId;
    this.applyLook(nextSave.look, false);
    const cur =
      nextSave.balls.find((b) => b.state === 'pocket' && b.id === nextSave.cur) ||
      nextSave.balls.find((b) => b.state === 'pocket') ||
      null;
    if (cur) {
      this.you.equip(cur);
      this.you.a.hold = 1;
    } else {
      this.you.data = null;
      this.you.st = 'none';
      this.you.sim = null;
      this.you.ball.visible = false;
      this.you.a.hold = 0;
    }
    this.tut = 0;
  }
  surf(s) {
    return this.phys.surf[s] || { label: 'something' };
  }

  // ---------- throwing ----------
  handFrom(k, back) {
    const f = k.a.yaw,
      fx = Math.sin(f),
      fz = Math.cos(f);
    return back
      ? { x: k.a.pos.x - fx * 0.15, y: k.a.pos.y + 1.8, z: k.a.pos.z - fz * 0.15 }
      : { x: k.a.pos.x + fx * 0.46 - fz * 0.18, y: k.a.pos.y + 1.62, z: k.a.pos.z + fz * 0.46 + fx * 0.18 };
  }
  release(k, back = false) {
    k.done = false;
    k.st = 'fly';
    k.a.hold = 0;
    k.a.two = false;
    k.tossed = false;
    k.catchCd = 0;
    k.sacT = 0;
    /* from: what they stood on, or jumped from. leap: thrown in the air */
    k.did = { back, spin: false, jump: false, from: k.on, leap: k.a.pos.y - (k.a.gy ?? 0) > 0.25 };
    if (k.human) {
      this.turned = 0;
      this.runWay = null;
    }
    k.judge = new Judge(k.call || newCall());
    this.riskThrow(k);
    this.howThrown(k);
    k.from = { x: k.a.pos.x, y: k.a.pos.y, z: k.a.pos.z, sim: { ...k.sim } };
    k.tt = 0;
    k.far = 0;
    k.stuck = 0;
    k.acc = 0;
    k.steps = new Set();
    k.off = V(k.a.hand.x - k.sim.x, k.a.hand.y - k.sim.y, k.a.hand.z - k.sim.z);
    if (k.off.length() > 1.1) k.off.set(0, 0, 0);
    k.offT = back ? 0.13 : 0.085;
    k.ball.position.copy(k.a.hand);
    Snd.sfx.throw(clamp(Math.hypot(k.sim.vx, k.sim.vy, k.sim.vz) / 17));
    if (k === this.me) {
      this.rec.length = 0;
      this.recK = k;
    } else if (this.match?.cur === k) {
      this.rec.length = 0;
      this.recK = k;
    }
    this.onlineOnRelease?.(k, back);
  }
  onHit(k, e) {
    const cam = this.R.cam,
      d = V(e.x, e.y, e.z).sub(cam.position),
      dist = d.length(),
      pan = d.normalize().dot(V(1, 0, 0).applyQuaternion(cam.quaternion));
    Snd.bounce(e.tone, e.v, k.sim.r, dist, pan);
    if (e.v > 0.8) k.ball.squash(e.n, clamp(e.v * 0.022, 0, 0.34));
    if (e.v > 1.6 && !e.m) this.world.mark(e, k.data.col[0], k.sim.r);
    if (e.s === 'bell' && e.v > 1) {
      this.world.ringBell(e.v * 0.22);
    }
    if (e.s === 'steps' || e.s === 'stairs') (k.steps ||= new Set()).add(Math.round(e.z * 3));
    this.place.hit?.(e, this.world);
    const r = k.judge?.feed(e);
    this.storyHit(k, e);
    this.bounceHit(k, e);
    this.transit?.touched(k, e);
    this.locals.hit(k, e);
    this.dogs.hit(k, e);
    if (k.st === 'fly' || (e.v > 2 && k.st !== 'dribble')) this.juiceHit(k, e, r);
    if (k.human && e.v > 5.5 && k.data && Math.random() < 0.5) {
      const q = k.ball.quaternion.clone().invert(),
        n = V(-e.n[0], -e.n[1], -e.n[2]).applyQuaternion(q);
      k.data.scuffs.push({
        p: [n.x, n.y, n.z].map((v) => +v.toFixed(3)),
        r: +(0.13 + clamp(e.v / 60, 0, 0.22)).toFixed(3),
        s: this.surf(e.p && this.surf(e.p).call ? e.p : e.s).label,
      });
      if (k.data.scuffs.length > 24) k.data.scuffs.shift();
      k.ball.scars();
      k.last = e.s;
    }
    k.lastS = e.s;
    k.ev = k.ev || [];
    k.hitAt = [e.x, e.y, e.z];
    this.onlineOnHit?.(k, e);
  }
  stepBall(k, dt) {
    if (k.st === 'hand') {
      /* Visually pocket the ball while climbing/vaulting/mantling so it never clips into walls */
      k.ball.visible = !!k.data && !k.pk;
      if (k.join) {
        this.joinBall(k, k.ball.position);
        if (k.join.t >= k.join.T) this.joined(k);
        k.ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), dt * 9));
        return;
      }
      k.ball.position.copy(k.a.hand);
      /* just caught: the last few centimetres into the palm take a few frames */
      if (k.gap && (k.gapT += dt) < 0.07) k.ball.position.addScaledVector(k.gap, (1 - k.gapT / 0.07) ** 2);
      else k.gap = null;
      k.ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), dt * 0.5));
      return;
    }
    if (!k.sim || k.st === 'none' || k.st === 'sea' || k.st === 'buried' || k.st === 'mouth') return;
    if (k.gift) return this.giftStep(k, dt);
    if (k.rest && k.rest === k.sim && this.searching(k)) return void this.lookStep(k, dt);
    k.tt += dt;
    k.acc += dt;
    let n = 0;
    while (k.acc >= DT && n++ < 60) {
      k.acc -= DT;
      this.phys.step(k.sim, DT, (e) => this.onHit(k, e));
      if (k.sim.wet) break;
    }
    const s = k.sim;
    k.ball.position.set(s.x, s.y, s.z);
    if (k.crushed) return this.crush(k);
    if ((k.fell || this.drainCheck(k)) && this.drainFall(k)) return;
    if (k.join && k.join.t >= k.join.T) this.joined(k);
    if (k.st === 'fly' && k.tt < k.offT) {
      const q = k.tt / k.offT;
      k.ball.position.addScaledVector(k.off, 1 - q * q * (3 - 2 * q));
    }
    k.ball.spin(s, dt);
    if (k.from) k.far = Math.max(k.far, Math.hypot(s.x - k.from.x, s.z - k.from.z));
    const sp = Math.hypot(s.vx, s.vy, s.vz);
    const c = k.judge?.call;
    if (k.st === 'fly' && k.judge && c?.sac && !c.into && k.judge.ready) {
      const fl = ['back', 'spin'].every((q) => !c[q] || k.did[q]);
      if (fl || s.wet || k.tt > 4) {
        if (!fl) this.result(k, false, 'flair');
        else {
          k.sacT = (k.sacT || 0) + dt;
          if (k.sacT >= 0.22 || s.wet) this.result(k, true, 'sac');
        }
      }
    }
    if (s.wet) return this.splash(k);
    if (k.st === 'fly' && k.judge) {
      const bin = this.place.col.find(
        (q) =>
          q.t === 'cup' &&
          Math.hypot(s.x - q.c[0], s.z - q.c[2]) < q.r &&
          s.y < q.c[1] + q.h - 0.05 &&
          s.y > q.c[1] - q.h,
      );
      if (bin && sp < 2.5) {
        const did = k.judge.ready,
          fl = ['back', 'spin'].every((q) => !c[q] || k.did[q]);
        return this.result(
          k,
          !!(c.into === bin.s && did && fl),
          c.into === bin.s ? (did && !fl ? 'flair' : 'missed') : 'binned',
          bin.s,
        );
      }
      if (k.judge.fail || (sp < 0.35 && s.y - this.phys.ground(s.x, s.y, s.z) < 0.1 && k.tt > 0.6) || k.tt > 9)
        this.result(k, false, k.judge.fail === 'air' ? 'air' : 'dropped');
    }
    if (this.searching(k)) {
      k.stuck += dt;
      if (k.tossed && k.stuck > 1.7) k.tossed = false;
      this.lookStep(k, dt);
    } else if (k.st === 'loose') {
      k.stuck += dt;
      const cf = this.cf,
        high = s.y - k.a.pos.y > 2.0 || k.lastS === 'roofs' || k.lastS === 'far',
        home = !high && !this.sneak && this.inPlay(s);
      if (k.tossed && k.stuck > 1.7) k.tossed = false;
      if (k.human && k.stuck > 6 && this.inPlay(s, 0.3)) {
        k.st = 'hand';
        k.a.hold = 1;
        k.sim = null;
        k.tossed = false;
        return;
      }
      if (
        k.human &&
        !k.tossed &&
        ((sp < 0.7 && k.stuck > 2.0 && (high || s.y > cf.deepY)) ||
          (home && k.stuck > 0.75 && (sp < 3 || k.stuck > 1.5)))
      )
        this.toss(k, home);
      if (Math.abs(s.z) > cf.bounds[1] || Math.abs(s.x) > cf.bounds[0] || s.y < -30) {
        if (cf.ride[k.lastS]) return this.gone(k, k.lastS);
        this.toss(k);
      }
      if (!k.human && k.stuck > 1.2 && !k.goal) k.goal = 'fetch';
    }
    if (this.sinks(k)) return this.bury(k);
    const rd = this.cf.ride[k.lastS];
    if (rd && Math.abs(s[rd[2]]) > rd[3] && (!rd[4] || rd[4](s))) return this.gone(k, k.lastS);
  }
  inPlay(s, m = 0) {
    const p = this.cf.play;
    return s.x > p[0] - m && s.x < p[1] + m && s.z > p[2] - m && s.z < p[3] + m && s.y > p[4] - m;
  }
  toss(k, near) {
    const s = k.sim,
      g = k.a.pos,
      d0 = Math.hypot(g.x - s.x, g.z - s.z),
      T = near ? clamp(0.45 + d0 * 0.07, 0.5, 1.05) : 1.4;
    if (!near) {
      const f = this.cf.safe;
      s.x = clamp(s.x, f[0], f[1]);
      s.z = clamp(s.z, f[2], f[3]);
      s.wet = false;
      s.y = Math.min(Math.max(s.y, g.y) + 2.4, this.cf.top ?? 1e9);
    } else this.fx.puff(s, V(0, 1, 0), 3, 0.3);
    s.vx = (g.x - s.x) / T;
    s.vz = (g.z - s.z) / T;
    s.vy = (g.y + 1.2 - s.y) / T + 0.5 * grav * T;
    s.wx = s.wy = s.wz = 0;
    k.stuck = near ? 0.2 : 0;
    k.lastS = null;
    k.tossed = true;
    Snd.sfx.throw(0.3);
    if (k.human && !near) this.ui.say(...this.cf.help, 2.6);
  }
  // ---------- bodies ----------
  walk(k, dt) {
    const a = k.a,
      p = a.pos,
      isMe = k === this.me;
    if (isMe && this.climbWalk(k, dt)) return;
    p.x += a.vel.x * dt;
    p.z += a.vel.z * dt;
    /* after a lunge the body is ahead of its place in the game: close the gap */
    const n = a.mover?.catchUp(dt);
    if (n) ((p.x += n[0]), (p.z += n[1]));
    for (let i = 0; i < 2; i++)
      for (const [h, rad] of [
        [0.62, 0.27],
        [1.2, 0.27],
        [1.55, 0.23],
      ]) {
        const n = this.phys.near(p.x, p.y + h, p.z, this.phys.now, k.id);
        if (n.d < rad && Math.abs(n.ny) < 0.75) {
          const l = Math.hypot(n.nx, n.nz) || 1;
          p.x += (n.nx / l) * (rad - n.d);
          p.z += (n.nz / l) * (rad - n.d);
        }
      }
    if (!k.human)
      for (const o of this.kids)
        if (o !== k) {
          const dx = p.x - o.a.pos.x,
            dz = p.z - o.a.pos.z,
            l = Math.hypot(dx, dz);
          if (l < 0.66 && l > 0.01) {
            p.x += (dx / l) * (0.66 - l) * 0.5;
            p.z += (dz / l) * (0.66 - l) * 0.5;
          }
        }
    this.cf.walk(p);
    const probeY = k.jv > 0 ? p.y + 0.14 : p.y + 0.42;
    const g = this.phys.ground(p.x, probeY, p.z, this.phys.now, 'crew');
    a.gy = g;
    if (k.jv === undefined) k.jv = 0;
    if (a.em !== 'big') a.hopped = 0;
    else if (!a.hopped && a.emT > 0.1 && p.y <= g + 0.02 && !this.sneak) {
      a.hopped = 1;
      k.jv = 2.5;
    }
    const wasAir = p.y > g + 0.05 || k.jv > 0;
    if (wasAir) {
      if (isMe && k.coyote > 0) k.coyote = Math.max(0, k.coyote - dt);
      k.jv -= 12.5 * dt;
      if (k.jv > 0) {
        const ceil = this.phys.near(p.x, p.y + 1.56 + k.jv * dt, p.z, this.phys.now, 'crew');
        if (ceil.d < 0.1 && ceil.ny < -0.45) k.jv = 0;
      }
      p.y += k.jv * dt;
      if (p.y <= g && k.jv <= 0) {
        const impact = -k.jv;
        p.y = g;
        k.jv = 0;
        if (isMe) {
          if (this.cf.digs) this.stood(k, impact);
          k.grip = 1;
          k.wallKickChain = 0;
          if (impact > 3.2) {
            if (Math.hypot(a.vel.x, a.vel.z) > 2.6) k.reboundT = 0.16;
            a.landMag = clamp((impact - 2.5) / 6.5, 0.35, 1.35);
            Snd.sfx.step(clamp(impact / 4.5, 0.8, 1.8));
            this.fx.puff(p, V(0, 1, 0), impact > 6 ? 5 : 3, 0.24 + impact * 0.02, '#d9d2c4', 0.28);
            if (impact > 5.5) this.fx.kick(0, -0.35, 0, 8, 0.15);
          }
          if ((k.jumpBuf || 0) > 0) this.doJump(k);
        }
      }
    } else {
      p.y = damp(p.y, g, 18, dt);
      k.jv = 0;
      if (isMe) {
        if (this.cf.digs) this.stood(k);
        k.coyote = 0.14;
        k.grip = 1;
        k.wallKickChain = 0;
        if ((k.jumpBuf || 0) > 0) this.doJump(k);
      }
    }
    if (p.y < this.cf.seaY - 2 || p.y < -14) {
      p.set(...this.cf.respawn);
      k.jv = 0;
      k.pk = null;
      a.pk = null;
      k.grip = 1;
    }
  }
  press(e) {
    // keyboard + mouse buttons
    if (this.mode === 'replay') return this.endReplay();
    if (this.ui.open) return;
    if (this.mode === 'meet') return this.mash(e);
    const k = this.me,
      m = this.match,
      c = e.code;
    if (this.mode !== 'play' || this.cine) return;
    if (this.isSpectating?.()) {
      const idx = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }[c];
      if (idx !== undefined) {
        const em = ['🔥', '👏', '😱', '😂'][idx];
        this.onlineSendReact?.(em);
      }
      if (c === 'KeyJ' || c === 'Tab') this.journal();
      if (c === 'KeyM') Snd.setMute(!Snd.isMuted());
      return;
    }
    if (c === 'KeyE' && (this.relicUse() || this.netCan() || this.drainUse())) return;
    if (this.transit?.press(c)) return;
    if (this.sneak && c !== 'KeyJ' && c !== 'Tab' && c !== 'KeyM' && this.sneak.press(c)) return;
    if (this.editing) {
      const q = this.call;
      if (c === 'Act') this.addTarget();
      if (c === 'KeyX') this.widen();
      if (c === 'Digit1') q.back = !q.back;
      if (c === 'Digit2') q.spin = !q.spin;
      if (c === 'Digit3' && !q.into) {
        q.air = !q.air;
        if (q.air) q.sac = false;
      }
      if (c === 'Digit4' && !q.into) {
        q.jump = !q.jump;
        if (q.jump) q.sac = false;
      }
      if (c === 'Digit5' && !q.into) {
        q.sac = !q.sac;
        if (q.sac) q.air = q.jump = false;
      }
      if (c === 'Digit6' && m) q.free = !q.free;
      if (c === 'Backspace' || c === 'Mouse2') {
        if (q.into) q.into = null;
        else q.hits.pop();
      }
      if (c === 'KeyC' || c === 'Enter') this.toggleCall();
      return;
    }
    if (k.join && k.st === 'hand' && /^Key[BCEGTJ]$|^Tab$/.test(c)) return void k.join.keys.push(e);
    if (this.bounceWait(e)) return;
    if (c === 'KeyQ') this.bounceTap();
    if (c === 'Act') this.act();
    if (c === 'Mouse2' || c === 'KeyX') {
      if (k.pk && (k.pk.mode === 'hang' || k.pk.mode === 'climb' || k.pk.mode === 'wallrun'))
        this.releaseParkour(k, 0.3, 0.9);
      else if (this.charge >= 0) this.cancel();
      else this.lob = this.prefs().lob = !this.lob;
    }
    if (c === 'KeyC' && !k.pk) {
      if (this.run) this.ui.say('Teo', 'We call them in a dare run. G if you want to stop.', 2.6);
      else this.toggleCall();
    }
    if (c === 'KeyG' && !k.pk) {
      if (this.run) this.endRun();
      else this.startRun();
    }
    if (c === 'KeyF' && this.charge >= 0) this.back = !this.back;
    if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyV') this.parkourPress();
    if (c === 'KeyB' && !k.pk) this.swapBall();
    if (c === 'KeyR' && k.st === 'loose') this.searching(k) ? this.askWhere(k) : this.toss(k, this.inPlay(k.sim));
    if (c === 'KeyR' && k.st === 'buried') this.askDig(k);
    if (c === 'KeyR' && k.st === 'mouth') this.dogs.give(this.dogs.list.find((d) => d.ball === k));
    if (c === 'KeyE' && this.dogs.use()) return;
    if (c === 'KeyT' && !k.pk && this.rec.length > 30 && k.st === 'hand' && !m) this.replay();
    if (c === 'KeyJ' || c === 'Tab') this.journal();
    if (c === 'KeyM') Snd.setMute(!Snd.isMuted());
    if (c === 'KeyE' && !k.pk && k.st !== 'buried') {
      if (k.st === 'sea' && this.canGrab) {
        const d = k.data;
        this.seaT = 0;
        this.ui.chase('');
        k.st = 'hand';
        k.a.hold = 1;
        k.sim = null;
        this.closeCall(d, 'Pulled out of the water by hand', this.rescue(d, 12));
        this.luck = null;
        this.persist();
        Snd.sfx.splash(1, 0);
        Snd.sfx.land(8);
        this.ui.stamp('Got it!', `Soaked to the elbow. ${d.name} will remember this.`, 'big', 3);
        return;
      }
      const r = this.near,
        offer = r && this.found?.k === r && !this.taken; // a kid waiting with a shot comes before the ball machine
      if (this.nearDisp() && !m && !offer) return this.buy();
      if (r && !m && k.data && k.st === 'hand' && !k.pend && this.charge < 0 && !this.run) {
        if (offer) this.scoutTake();
        else this.askMatch(r);
      }
    }
  }
  unpress(e) {
    if (e.code === 'Act' && this.charge >= 0 && this.mode === 'play') this.letGo();
  }
  turnCam(dx, dy) {
    if (this.isSpectating?.()) {
      this.net.specYaw = (this.net.specYaw ?? 0.45) - dx * 0.004;
      this.net.specPitch = clamp((this.net.specPitch ?? 0.18) + dy * 0.003, -0.25, 0.9);
      return;
    }
    this.lookT = 0;
    const s = (this.charge >= 0 ? 0.0014 : 0.0023) * (this.onTarget && this.charge >= 0 ? 0.55 : 1);
    const v = s * this.aimSpeed();
    this.yaw -= dx * v;
    this.pitch = clamp(this.pitch - dy * v, -1.1, 1.15);
  }
  // ---------- every frame ----------
  frame(rdt) {
    this.rdt = rdt;
    const w = this.world,
      me = this.me;
    if (this.mode === 'studio') {
      this.t += rdt;
      this.world.update(rdt);
      this.locals.step(rdt);
      this.you.a.vel.set(0, 0, 0);
      this.you.a.speed = 0;
      this.you.a.update(rdt, this.you.a.gy ?? 0, false);
      this.camera(rdt, rdt);
      this.after(rdt);
      return;
    }
    if (this.mode === 'replay') {
      this.replayStep(rdt);
      this.locals.step(rdt);
      this.after(rdt);
      return;
    }
    if (this.ui.open && this.mode === 'play') {
      if (this.cine) this.cine.t += rdt;
      this.camera(0, rdt);
      this.after(rdt);
      return;
    }
    let ts = 1;
    if (this.editing) ts = 0.0;
    else if (me.st === 'fly' && me.sim && !me.join && this.mode === 'play') {
      const d = this.catchDist(me),
        tow = me.judge?.ready && (me.tt > 0.35 || me.judge.events.length > 0);
      if (tow && d < 2.6) ts = lerp(0.42, 1, smooth(0.8, 2.7, d));
    }
    this.ts = damp(this.ts, ts, 14, rdt);
    if (this.editing) this.ts = 0;
    if (this.fx.stop > 0) this.fx.stop -= rdt;
    const dt = rdt * (this.fx.stop > 0 ? 0.02 : this.ts);
    this.R.u.uSlow.value = damp(this.R.u.uSlow.value, this.editing ? 0.55 : (1 - this.ts) * 0.7, 10, rdt);
    this.t += rdt;
    this.phys.now += dt;
    w.t = this.phys.now - dt;
    w.update(dt);
    if (this.sneak && this.mode === 'play' && !this.editing) this.sneak.frame(rdt);
    if (this.transit && !this.editing) this.transit.frame(dt);
    if (this.mode === 'crank') this.crankStep(rdt);
    if (this.mode === 'meet') this.meetStep(rdt);
    const m = this.match;
    if (m?.wait > 0 && (m.wait -= rdt) <= 0 && m.next) {
      const f = m.next;
      m.next = null;
      f();
    }
    if (this.match?.stranger && this.mode === 'play') this.strangerStep(rdt);
    if (this.match && !this.isSpectating?.()) this.handOver();
    if (this.mode === 'title') this.you.a.look = this.R.cam.position;
    for (const k of this.kids) if (k.catchCd > 0) k.catchCd = Math.max(0, k.catchCd - rdt);
    if (this.buf > 0) this.buf = Math.max(0, this.buf - rdt);
    if (this.eager && (!this.keys.mouse || this.t >= (me.calmT || 0))) {
      this.eager = false;
      if (this.keys.mouse && this.mode === 'play' && this.charge < 0) this.act();
    }
    const spec = this.isSpectating?.();
    if (dt > 0) {
      if (this.mode !== 'title' && !spec) this.control(dt);
      if (!spec) this.digStep(dt);
      if (!spec) this.bounceStep(dt);
      if (!spec) this.netStep(dt);
      for (const k of this.kids) this.pending(k, dt);
      if (!spec) this.walk(me, dt);
      for (const k of [this.juno, this.teo]) {
        if (this.mode === 'title') {
          k.a.vel.set(0, 0, 0);
          k.a.look = this.R.cam.position;
        } else if (this.cf.alone) {
          /* Juno and Teo stay away */
          k.a.vel.set(0, 0, 0);
        } else if (this.sneak) {
          k.a.vel.set(0, 0, 0);
          k.a.look = V(Math.sin(this.t * 0.23 + k.a.pos.x) * 3, 7 + Math.sin(this.t * 0.4) * 2, 4);
        } else if (!spec && this.kids.includes(k)) {
          this.ai(k, dt);
          this.walk(k, dt);
        }
      }
      this.onlineStep?.(dt, rdt);
      for (const k of this.kids) {
        k.a.far = k === me || (m && m.cur === k) || this.R.cam.position.distanceToSquared(k.a.pos) < 4.5 ? 1 : 2;
        this.notice(k, me);
        this.joinStep(k, dt);
        this.footwork(k, dt);
        k.a.update(dt, k.a.gy ?? 0);
        if (!(spec && m?.cur === k)) this.stepBall(k, dt);
      }
      if (this.mode === 'play' && !spec && this.buf > 0 && this.tryCatch(me, true)) this.buf = 0;
    } else if (spec) {
      this.onlineStep?.(0.001, rdt);
    }
    this.locals.step(dt);
    this.dogs.step(dt);
    this.tapeStep(rdt);
    if (!spec) this.storyStep(rdt);
    if (this.queueReplay > 0 && (this.queueReplay -= rdt) <= 0) {
      this.replay(this.queueTape);
      this.queueTape = null;
      this.after(rdt);
      return;
    }
    if (dt > 0 && (me.st !== 'none' || m)) {
      this.recT = (this.recT || 0) + dt;
      if (this.recT >= 1 / 62) {
        this.recT = 0;
        this.record();
      }
    }
    if (this.mode === 'play' && !this.editing && !spec) {
      this.scan(this.charge >= 0 ? 9 : 3);
      this.dareStep(rdt);
    }
    if (this.mode === 'play' && !this.ui.open && !spec) this.luckStep(rdt);
    this.fx.update(rdt, dt);
    this.camera(dt, rdt);
    this.feedback(rdt);
    this.after(rdt);
  }
  /** friends care what your ball does: they follow it on their toes, and duck when it comes too close */
  notice(k, me) {
    const who = (this.match && this.match.cur) || me,
      s = who.st === 'fly' && who.sim;
    k.a.keen = !!s && k !== who && who.tt < 6;
    if (!s || k === who) return;
    const p = k.a.pos,
      dx = s.x - p.x,
      dy = s.y - p.y - 1.2,
      dz = s.z - p.z;
    if (dx * dx + dy * dy * 0.6 + dz * dz < 1.2 && dx * s.vx + dy * s.vy + dz * s.vz < -2) k.a.flinch(s);
  }
  after(dt) {
    const c = this.R.cam;
    c.updateMatrixWorld();
    for (const k of this.kids) k.ball.visible && k.ball.frame(dt, c, this.R.H);
    this.show?.visible && this.show.frame(dt, c, this.R.H);
    this.ui.tick(dt);
    const S = this.R.sun,
      f = this.mode === 'replay' ? this.kids[this.rp.k].ball.position : this.me.a.pos,
      d = GU.sun.value,
      x = Math.round(f.x / 2) * 2,
      z = Math.round(f.z / 2) * 2,
      y = Math.round(f.y / 2) * 2;
    const sb = this.cf.sunBox;
    S.target.position.set(clamp(x, sb[0], sb[1]), y, clamp(z - 2, sb[2], sb[3]));
    S.position.copy(S.target.position).addScaledVector(d, 42);
    const vis =
        this.phys.ray(
          this.focusBall.position.x + d.x * 0.08,
          this.focusBall.position.y + d.y * 0.08,
          this.focusBall.position.z + d.z * 0.08,
          d.x,
          d.y,
          d.z,
          30,
          this.phys.now,
          0,
          this.me.id,
        ) >= 30
          ? 1
          : 0,
      u = this.focusBall.material.uniforms;
    u.uVis.value = damp(u.uVis.value, vis, 14, dt);
    if (this.focusBall === this.show) u.uVis.value = 1;
  }
  get focusBall() {
    return this.mode === 'meet' ? this.show : this.me.ball;
  }
}
// Each of these holds one part of Game. The later one wins if two share a name.
for (const o of [
  Catching,
  Machine,
  Match,
  Camera,
  Hud,
  Loop,
  Luck,
  Scouts,
  Players,
  Tapes,
  Climb,
  Dig,
  Wardrobe,
  Online,
  Story,
  Bouncing,
  Relics,
  Search,
  Marks,
  NetTool,
  Drains,
  Traffic,
  Passport,
  Transit,
  Stranger,
])
  Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(o));
