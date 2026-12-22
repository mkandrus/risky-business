// The game: throwing, catching, calling, turns, and what a ball comes to mean to you.
import { THREE, G as GU } from './render.js';
import { Physics, DT, G as grav } from './physics.js';
import { Actor } from './people.js';
import { BallMesh, rollBall, traitOf, kindOf } from './ball.js';
import { World } from './world.js';
import { Judge, sentence, risk, riskWord, simulate, launch, aimAt, meet, solve, sturdiness, FLAIR } from './shots.js';
import * as Snd from './audio.js';
import { esc, level, LEVELS } from './ui.js';
import { Chapel } from './chapel.js';
import { Scouts } from './scouts.js';
import { Loop, newCall } from './loop.js';
import { FX } from './fx.js';
import { PLACES } from './places.js';
import { Luck } from './luck.js';
import { clamp, lerp, damp, smooth, pick, TAU, angleDiff } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const LINES = {
  juno: {
    idle: [
      'The wall is not your enemy. The wall is information.',
      'I dreamt about the lamp post again.',
      'Doctor Bounce is feeling dangerous today.',
    ],
    call: ['Okay. Watch my wrists.', 'Nobody breathe.', 'I have been thinking about this one since breakfast.'],
    made: ['Clean. So clean.', 'Write that down.', 'Doctor Bounce, you beautiful sphere.'],
    miss: ['The wind. Obviously the wind.', 'He was tired. We move on.', 'That was a warm-up. Legally.'],
    you: ['Okay, that was actually sick.', 'I felt that in my knees.', 'Who taught you that?'],
    youmiss: [
      'It happens to the greats. And to you.',
      'The ball forgives you. I might not.',
      'So close to being cool.',
    ],
  },
  teo: {
    idle: [
      'A bouncy ball is just a planet that believes in itself.',
      'Kevin wants to see the ocean. Kevin does not know about the ocean.',
      'I only play for the love. And for winning.',
    ],
    call: ['This one is for the grandmas on the balcony.', 'I will now do physics.', 'Kevin. Buddy. Trust me.'],
    made: ['Poetry.', 'Kevin! KEVIN!', 'And they said get a real hobby.'],
    miss: ['Kevin has free will.', 'I regret nothing.', 'That shot was ahead of its time.'],
    you: ['My heart. My actual heart.', 'Frame it.', 'Ridiculous. Do it again never.'],
    youmiss: ['A brave shape, though.', 'The street said no.', 'We have all been that throw.'],
  },
};
const DREAMS = [
  { id: 'bell', t: 'to ring something so loud the whole street looks up', deed: 1 },
  { id: 'steps', t: 'to go down fifteen steps in one throw, and still be caught', deed: 1 },
  { id: 'far', t: 'to fly twenty metres and come home', deed: 1 },
  { id: 'funi', t: 'to bounce off something while it is moving', deed: 1 },
  { id: 'three', t: 'to touch four different things before being caught', deed: 1 },
  { id: 'sea', t: 'to float away and find out where the water goes', deed: 0 },
  { id: 'bus', t: 'to hitch a ride and never look back', deed: 0 },
  { id: 'chapel', t: 'to be left in the Sistine Chapel', deed: 0 },
];
const DARES = Object.values(PLACES).flatMap((p) => p.dares.map(([id, t, c, pay]) => ({ id, t, c, pay })));
const NAMES = [
  'Michelangelo',
  'Señor Rebote',
  'Empanada',
  'Gerald',
  'Moon Two',
  'La Jefa',
  'Pickle',
  'Contessa',
  'Bruno',
  'Tiny Tim',
  'Avocado',
  'Hiroshi',
  'Beatriz',
  'Plum',
  'Captain',
];
const has = (c, d) =>
  d.c.hits.every((h, i) => c.hits[i] === h) &&
  c.hits.length >= d.c.hits.length &&
  (!d.c.into || c.into === d.c.into) &&
  (!d.c.back || c.back);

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
    this.a = new Actor(game.crew[id], id);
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
  constructor(R, place, crew, props, ui, save) {
    Object.assign(this, {
      R,
      place,
      crew,
      ui,
      save,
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
  }
  coins(n = 0) {
    this.save.coins = Math.max(0, this.save.coins + n);
    if (n) this.persist();
    return this.save.coins;
  }
  persist() {
    this.save.cur = this.you.data?.id ?? null;
    try {
      localStorage.setItem('risky-business', JSON.stringify(this.save));
    } catch {}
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
    k.did = { back, spin: false, jump: false };
    k.judge = new Judge(k.call || newCall());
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
    if (e.s === 'steps' || e.s === 'stairs') k.steps.add(Math.round(e.z * 3));
    const r = k.judge?.feed(e);
    if (k.st === 'fly' || e.v > 2) this.juiceHit(k, e, r);
    if (k.human && e.v > 5.5 && k.data && Math.random() < 0.5) {
      const q = k.ball.quaternion.clone().invert(),
        n = V(-e.n[0], -e.n[1], -e.n[2]).applyQuaternion(q);
      k.data.scuffs.push({
        p: [n.x, n.y, n.z].map((v) => +v.toFixed(3)),
        r: +(0.13 + clamp(e.v / 60, 0, 0.22)).toFixed(3),
        s: this.surf(e.s).label,
      });
      if (k.data.scuffs.length > 24) k.data.scuffs.shift();
      k.ball.scars();
      k.last = e.s;
    }
    k.lastS = e.s;
    k.ev = k.ev || [];
    k.hitAt = [e.x, e.y, e.z];
  }
  stepBall(k, dt) {
    if (k.st === 'hand') {
      k.ball.position.copy(k.a.hand);
      k.ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), dt * 0.5));
      return;
    }
    if (!k.sim || k.st === 'none' || k.st === 'sea') return;
    if (k.gift) return this.giftStep(k, dt);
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
    if (k.st === 'loose') {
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
    const rd = this.cf.ride[k.lastS];
    if (rd && Math.abs(s[rd[2]]) > rd[3]) return this.gone(k, k.lastS);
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
      s.y = Math.max(s.y, g.y) + 2.4;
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
  // ---------- catching ----------
  reachOf(k) {
    const a = k.a,
      f = a.yaw;
    return V(a.pos.x + Math.sin(f) * 0.28, a.pos.y + 1.18, a.pos.z + Math.cos(f) * 0.28);
  }
  catchDist(k) {
    const s = k.sim,
      c = this.reachOf(k);
    return Math.hypot(s.x - c.x, (s.y - c.y) * 0.82, s.z - c.z);
  }
  catchChance(d) {
    if (d <= 0.55) return 1;
    if (d > 1.65) return 0;
    return lerp(1, 0.12, Math.pow((d - 0.55) / 1.1, 1.15));
  }
  bobble(k, d) {
    const s = k.sim,
      a = k.a,
      p = V(s.x, s.y, s.z),
      sp = Math.hypot(s.vx, s.vy, s.vz);
    a.sp.R.kick([0, 1.1, 1.4]);
    k.catchCd = 0.32;
    const out = V(s.x - a.pos.x, 0, s.z - a.pos.z);
    if (out.lengthSq() > 1e-4) out.normalize();
    else out.set(Math.sin(a.yaw), 0, Math.cos(a.yaw));
    s.vx = s.vx * 0.22 + out.x * (1.2 + Math.random() * 0.9) + (Math.random() - 0.5) * 1.4;
    s.vz = s.vz * 0.22 + out.z * (1.2 + Math.random() * 0.9) + (Math.random() - 0.5) * 1.4;
    s.vy = clamp(Math.abs(s.vy) * 0.25 + 1.8 + Math.random() * 0.7, 1.6, 3.4);
    s.wx += (Math.random() - 0.5) * 20;
    s.wz += (Math.random() - 0.5) * 20;
    Snd.bounce('cloth', Math.max(3.5, sp * 0.55), s.r, 2.5, 0);
    if (k.human) {
      this.fx.puff(p, V(0, 1, 0), 3, 0.22, '#ffffff', 0.28);
      this.fx.pop(V(p.x, p.y + 0.22, p.z), d > 1.15 ? 'Off the tips!' : 'Slipped!');
      this.fx.rumble(0.35, 0.15, 70);
    }
  }
  tryCatch(k, fromBuf = false) {
    if (!k.sim || (k.st !== 'fly' && k.st !== 'loose')) return false;
    if (k.a.spinT > 0 || (k.catchCd || 0) > 0) return false;
    const d = this.catchDist(k),
      bounced = !!(k.judge && k.judge.events.length > 0);
    if (k.st === 'loose') {
      if (d > (k.human ? 1.22 : 0.95)) return false;
      this.caught(k, d);
      return 'caught';
    }
    if (!bounced && k.tt < (k.human ? 0.35 : 0.2)) return false;
    if (k.human && k.call && !k.call.into && k.judge && !k.judge.ready && (!bounced || fromBuf || k.tt < 0.55))
      return false;
    if (!k.human) {
      if (d > 0.95) return false;
      this.caught(k, d);
      return 'caught';
    }
    const p = this.catchChance(d);
    if (p <= 0) return false;
    if (p < 1 && Math.random() > p) {
      this.bobble(k, d);
      return 'bobble';
    }
    this.caught(k, d);
    return 'caught';
  }
  caught(k, d = 0) {
    const loose = k.st === 'loose',
      gy = k.a.gy ?? 0;
    k.did.jump = k.a.pos.y - gy > 0.1;
    const v_ = V(k.sim.vx, k.sim.vy, k.sim.vz);
    k.a.catchNow(v_);
    if (!loose && (k.human || this.match?.cur === k)) this.juiceCatch(k, d, v_);
    k.st = 'hand';
    k.a.hold = 1;
    k.a.reach = null;
    k.catchD = d;
    Snd.sfx.catch(k.grade);
    if (loose) {
      k.sim = null;
      return;
    }
    const c = k.judge.call,
      j = k.judge;
    const ok = j.ready && !j.fail && !c.into && ['back', 'spin', 'jump'].every((q) => !c[q] || k.did[q]);
    this.result(
      k,
      ok,
      !j.events.length ? 'nothing' : c.into ? 'caughtbin' : j.fail === 'air' ? 'air' : !j.ready ? 'early' : 'flair',
    );
  }
  result(k, ok, why, bin) {
    if (k.done) return;
    k.done = true;
    const called = k.call,
      j = k.judge,
      m = this.match,
      hits = [];
    for (const e of j.events) if (e.v > 0.8 && this.surf(e.s).call && hits[hits.length - 1] !== e.s) hits.push(e.s);
    if (k.st === 'fly') {
      k.st = 'loose';
      k.stuck = 0;
    }
    const free = !called && k.st === 'hand' && hits.length > 0;
    const did = called || { ...newCall(), hits: hits.slice(0, 5), ...k.did, into: why === 'binned' ? bin : null };
    if (!called && why === 'binned') ok = true;
    const r = risk(did, this.phys.surf),
      good = called ? ok : free || why === 'binned';
    k.shown = did;
    if (k.human) {
      this.cancel();
      if (good) {
        const lifted = this.love(k, (called ? 1 : 0.4) * r, did, called),
          pts = this.score(k, r, !!called);
        if (called || r >= 3) k.a.emote(r >= 7 || (called && this.streak >= 4) ? 'big' : 'pump', r >= 7 ? 1.7 : 1.05);
        Snd.sfx.land(r);
        const word = !called
          ? 'Freestyle'
          : r >= 12
            ? 'Risky business!'
            : r >= 8
              ? 'Unreal!'
              : why === 'sac'
                ? 'Sent it!'
                : k.grade === 0 && k.st === 'hand'
                  ? 'Fingertips!'
                  : r >= 5
                    ? 'Landed it'
                    : 'Clean';
        this.ui.stamp(
          word,
          [
            this.run ? `+${pts}` : '',
            k.rel === 'pure' ? 'Pure throw' : '',
            k.grade === 2 && why !== 'sac' ? 'Snatched' : '',
            this.streak > 1 && called ? `${this.streak} in a row` : '',
            called ? '' : sentence(did, this.phys.surf),
          ]
            .filter(Boolean)
            .join(' · '),
          r >= 8 ? 'big' : 'good',
          this.run ? 1.15 : 1.7,
        );
        if (r >= 7) {
          this.crowd();
          this.fx.spray(
            V(k.a.pos.x, k.a.pos.y + 2.1, k.a.pos.z),
            V(0, 1, 0),
            46,
            4.6,
            ['#ff5a1f', '#ffd23f', '#8fe3cf', '#ff7fb2', '#ffffff'],
            0.026,
            1.1,
            1.5,
          );
        }
        if (r > 4 && !this.run) {
          const w = pick([this.juno, this.teo]);
          setTimeout(() => this.ui.say(w.name, pick(LINES[w.id].you)), 700);
        }
        if (called && r >= 9 && !this.noReplay && !this.run && !m) this.queueReplay = 1.1;
        if (called && !m) {
          k.call = this.call = null;
          if (this.run) this.nextDare(0.75);
        }
      } else if (called) {
        const lost = this.miss();
        this.save.stats.bails++;
        if (k.data) k.data.dropped++;
        Snd.sfx.bail();
        k.a.emote('bail', 1.25);
        const L = (s) => this.surf(s).label;
        this.ui.stamp(
          'Bail',
          (why === 'early'
            ? `Never hit ${L(called.hits[j.i])}`
            : why === 'air' || j.fail === 'air'
              ? 'It touched the ground'
              : why === 'flair'
                ? 'Forgot: ' +
                  ['back', 'spin', 'jump']
                    .filter((q) => called[q] && !k.did[q])
                    .map((q) => FLAIR[q].t)
                    .join(', ')
                : why === 'binned'
                  ? 'Wrong target'
                  : why === 'caughtbin'
                    ? `It had to go in ${L(called.into)}`
                    : j.ready
                      ? 'So close. You had it'
                      : `Never hit ${L(called.hits[j.i]) || 'the target'}`) +
            (lost > 2 ? `. ${lost} in a row, gone` : ''),
          'bad',
          1.35,
        );
        if (!this.run && Math.random() < 0.5) {
          const w = pick([this.juno, this.teo]);
          setTimeout(() => this.ui.say(w.name, pick(LINES[w.id].youmiss)), 600);
        }
      }
      if (this.tut === 1 && k.st === 'hand' && hits.length) {
        this.tut = 2;
        setTimeout(
          () =>
            this.ui.say('Juno', 'Okay, you can throw. Now say it first, then do it. Otherwise it does not count.', 5),
          1200,
        );
      } else if (this.tut === 2 && called && ok) {
        this.tut = 0;
        this.save.tut = 1;
        this.persist();
        setTimeout(
          () =>
            this.ui.say(
              'Teo',
              'They get it. Press G and we will dare you until you break. Or walk up to us and press E to play for letters.',
              8,
            ),
          2200,
        );
      }
      if (called) this.scoutPlayed(k, called, ok);
    } else {
      this.scoutTried(k, ok);
      const L = LINES[k.id];
      if (ok) {
        if (m) {
          k.a.cheer = 1.4;
          this.ui.stamp(`${k.name} made it`, '', 'bad', 1.5);
          setTimeout(() => this.ui.say(k.name, pick(L.made)), 300);
        }
      } else if (m) {
        k.a.emote('bail', 1.5);
        this.ui.stamp(`${k.name} missed`, '', 'good', 1.5);
        setTimeout(() => this.ui.say(k.name, pick(L.miss)), 300);
      }
      k.goal = k.st === 'loose' ? 'fetch' : null;
    }
    if (m && m.cur === k && (called || !k.human)) {
      k.call = null;
      if (k.human) this.call = null;
      m.wait = good && k.human && r >= 6 ? 3.4 : 2.0;
      m.next = () => this.turnOver(k, ok, did);
    }
  }
  crowd() {
    for (const k of [this.juno, this.teo])
      if (k.st === 'hand' || k.st === 'loose')
        k.a.emote(pick(['big', 'clap', 'clap', 'pump']), 1.2 + Math.random() * 0.5);
  }
  // ---------- attachment ----------
  love(k, g, did, called) {
    const d = k.data;
    if (!d) return;
    const a = level(d.bond);
    d.bond += g;
    d.landed++;
    const r = risk(did, this.phys.surf);
    if (r > d.best) {
      d.best = r;
      d.bestT = sentence(did, this.phys.surf);
    }
    this.save.stats.landed++;
    if (called)
      for (const x of DARES)
        if (this.cf.dares.some((q) => q[0] === x.id) && !this.save.dares[x.id] && has(did, x)) {
          this.save.dares[x.id] = 1;
          this.coins(x.pay);
          Snd.sfx.coin();
          setTimeout(() => this.ui.say('Dare done', `${x.t}. +${x.pay} coin${x.pay > 1 ? 's' : ''}`), 1800);
        }
    const l = level(d.bond);
    if (l > a) setTimeout(() => this.levelUp(d, l), 2700);
    const D = d.dream && !d.dreamed ? d.dream : null;
    if (
      D &&
      ((D === 'bell' && did.hits.includes('bell')) ||
        (D === 'steps' && k.steps.size >= 15) ||
        (D === 'far' && k.far >= 20) ||
        (D === 'funi' && did.hits.some((h) => this.cf.moving.includes(h))) ||
        (D === 'three' && new Set(did.hits).size >= 4))
    ) {
      d.dreamed = true;
      d.bond += 25;
      setTimeout(() => {
        this.ui.stamp(
          'Dream come true',
          `${d.name} got ${DREAMS.find((q) => q.id === D).t.replace(/^to /, 'to ')}`,
          'big',
          4,
        );
        Snd.sfx.land(12);
      }, 3000);
    }
    this.persist();
  }
  levelUp(d, l) {
    if (l === 1 && !d.dream)
      d.dream = /michel|sistin|leonard|raphael|raffael|botticel/i.test(d.name)
        ? 'chapel'
        : pick(DREAMS.filter((x) => x.id !== 'chapel')).id;
    const D = DREAMS.find((q) => q.id === d.dream);
    this.persist();
    Snd.sfx.land(9);
    if (l === 1) {
      this.ui.stamp(d.name, 'told you a secret', 'good', 3);
      setTimeout(() => this.ui.say(d.name, `I have a dream. It is ${D.t}.`, 7), 900);
    } else this.ui.stamp(LEVELS[l][1], `You can see further into ${d.name}'s bounces now`, 'good', 3.2);
  }
  splash(k) {
    const s = k.sim,
      d = V(s.x, s.y, s.z).distanceTo(this.R.cam.position);
    Snd.sfx.splash(d, 0);
    s.vx *= 0.12;
    s.vz = Math.abs(s.vz) * 0.1 + 0.16;
    if (!k.human) {
      k.st = 'none';
      k.ball.visible = false;
      this.ui.say(k.name, k.id === 'teo' ? 'Kevin found the water. I have a backup Kevin.' : 'He can swim. Next one.');
      if (k.judge && this.match?.cur === k) {
        k.st = 'fly';
        this.result(k, false, 'dropped');
      }
      k.st = 'none';
      setTimeout(() => {
        k.equip(k.data);
        k.goal = null;
      }, 1800);
      return;
    }
    if (k.st === 'fly') this.result(k, false, 'dropped');
    k.st = 'sea';
    this.water(k);
  }
  gone(k, how) {
    if (k.st === 'fly' && k.judge && !k.done) this.result(k, false, 'dropped');
    const d = k.data;
    if (k.human && how !== 'sea') {
      const t = this.roll(k, how);
      if (t === 'driver') {
        const s = k.sim,
          f = this.cf.safe;
        const from = { x: clamp(s.x, f[0] - 6, f[1]), y: s.y + 1, z: clamp(s.z, f[2] - 6, f[3] > 10 ? 14 : 5) };
        this.hurl(k, from, 1.8);
        this.driverSays();
        this.thank(k, 'It came back!', 'Brakes. A hand out of the window. A perfect throw.');
        return;
      }
      if (t === 'puddle') this.hide(d);
    } else if (k.human && this.luck?.type === 'puddle') this.hide(d);
    this.luck = null;
    k.st = 'none';
    k.ball.visible = false;
    this.seaT = 0;
    this.ui.chase('');
    if (!k.human) {
      setTimeout(() => k.equip(k.data), 1500);
      return;
    }
    if (this.run) {
      this.run.lives = 0;
      const r = this.run;
      this.run = null;
      this.dare = null;
      this.spot = null;
      this.call = k.call = null;
      this.save.stats.run = Math.max(this.save.stats.run || 0, r.score);
    }
    this.streak = 0;
    Snd.heat(0);
    const dream = d.dream === (how === 'sea' ? 'sea' : 'bus');
    d.state = how;
    d.lostAt = this.place.name;
    d.left = Date.now();
    if (dream) d.dreamed = true;
    k.data = null;
    this.persist();
    this.farewell(d, how, dream);
  }
  farewell(d, how, dream) {
    this.openSheet(
      `<div><h2>${dream ? `${esc(d.name)} did it` : `${esc(d.name)} ${how === 'sea' ? this.cf.lost[0] : this.cf.ride[how][0]}`}</h2><div class="row">${d.thumb ? `<img src="${d.thumb}" width="150" height="150" alt="${esc(d.name)}">` : ''}</div><p>${dream ? `All ${esc(d.name)} ever wanted was ${DREAMS.find((q) => q.id === d.dream).t}. You got it there.` : how === 'sea' ? this.cf.lost[1] : this.cf.ride[how][1]}</p><p>${d.landed ? `Together you landed ${d.landed} shot${d.landed > 1 ? 's' : ''}.${d.bestT ? ` The best was ${esc(d.bestT)}.` : ''}` : 'You had only just met.'}${d.scuffs.length ? ` It carried a scuff from ${esc(d.scuffs[d.scuffs.length - 1].s)}.` : ''}</p>${dream ? '' : '<p>You knew the risk. That was the point of it.</p>'}<div class="row"><button class="hot" data-a="close">Say goodbye</button></div></div>`,
      {
        close: () => {
          if (!this.save.balls.some((b) => b.state === 'pocket') && this.save.coins < 1) {
            this.coins(1);
            setTimeout(() => this.ui.say('Juno', 'Here. One coin. Go meet somebody new.', 5), 700);
          }
          const n = this.save.balls.find((b) => b.state === 'pocket');
          if (n) this.you.equip(n);
          if (this.match && !n) this.dropMatch();
        },
      },
    );
  }
  arrived(k) {
    const d = k.data,
      dream = d.dream === 'chapel';
    d.state = 'chapel';
    if (dream) d.dreamed = true;
    d.left = Date.now();
    k.data = null;
    this.persist();
    Snd.sfx.land(12);
    this.openSheet(
      `<div><h2>${esc(d.name)} lives here now</h2><div class="row">${d.thumb ? `<img src="${d.thumb}" width="150" height="150" alt="${esc(d.name)}">` : ''}</div><p>Behind a post, under all of that. Nobody will ever look down.</p><p>${d.landed ? `${d.landed} shot${d.landed === 1 ? '' : 's'} together${d.bestT ? `, and the best was ${esc(d.bestT)}` : ''}.` : 'You had only just met.'} It came all the way from a 25-cent machine${d.from ? ` in ${esc(d.from.split(',')[0])}` : ''}.</p><p>${dream ? 'That was the dream. You kept your promise.' : 'It never asked for this. It has the best ceiling in the world now.'}</p><div class="row"><button class="hot" data-a="go">Walk out quietly</button></div></div>`,
      {
        go: () => {
          if (!this.save.balls.some((b) => b.state === 'pocket') && this.save.coins < 1) this.save.coins = 1;
          this.persist();
          this.travel(this.save.at || 'valparaiso');
        },
      },
    );
  }
  // ---------- the ball machine ----------
  nearDisp() {
    const p = this.me.a.pos;
    return this.world.disp && Math.hypot(p.x - this.world.disp.position.x, p.z - this.world.disp.position.z) < 1.9;
  }
  buy() {
    if (this.save.coins < 1) return this.ui.say('Juno', 'You need a coin. Do a dare, or beat one of us.');
    if (this.save.balls.filter((b) => b.state === 'pocket').length >= 8)
      return this.ui.say('Teo', 'Your bag is full. That is a beautiful problem.');
    this.coins(-1);
    Snd.sfx.coin();
    this.mode = 'crank';
    this.crank = 0;
    this.me.a.vel.set(0, 0, 0);
    this.ui.hint('');
    this.ui.chase('<kbd>E</kbd> Hold to turn the crank');
  }
  crankStep(dt) {
    const on = this.keys.KeyE || this.keys.mouse,
      a = Math.floor(this.crank * 9),
      D = this.world.disp;
    if (on) this.crank += dt * 0.75;
    if (Math.floor(this.crank * 9) !== a) Snd.sfx.crank();
    D.parts.crank.rotation.z = -this.crank * TAU;
    if (this.crank >= 1) {
      D.parts.crank.rotation.z = 0;
      this.ui.chase('');
      const seed = (Math.random() * 1e9) | 0,
        d = rollBall(seed, this.cf.from);
      d.id = 'b' + Date.now().toString(36);
      this.newB = d;
      this.mode = 'meet';
      this.meetT = 0;
      this.show ||= new BallMesh(this.R);
      this.R.scene.add(this.show);
      this.show.noGrow = true;
      this.show.dress(d);
      this.show.visible = true;
      Snd.sfx.land(4);
    }
  }
  meetStep(dt) {
    this.meetT += dt;
    const c = this.R.cam,
      D = this.world.disp,
      a = D.localToWorld(V(0.055, 0.62, 0.27)),
      k = smooth(0, 1.2, this.meetT);
    const f = V(0, 0, -1).applyQuaternion(c.quaternion),
      r = V(1, 0, 0).applyQuaternion(c.quaternion),
      b = c.position.clone().addScaledVector(f, 0.235).addScaledVector(r, -0.045);
    b.y += Math.sin(this.meetT * 1.6) * 0.003;
    this.show.position.copy(a.lerp(b, k));
    this.show.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0.3, 1, 0.1).normalize(), dt * 0.8));
    if (this.meetT > 1.1 && !this.ui.open) this.nameIt();
  }
  nameIt() {
    const d = this.newB;
    const sug = [...NAMES].sort(() => Math.random() - 0.5).slice(0, 4);
    if (!this.save.balls.length && !sug.includes('Michelangelo')) sug[0] = 'Michelangelo';
    const el = this.openSheet(
      `<div><h2>What's its name?</h2><p>${kindOf(d).id === 'eyeball' ? 'An eyeball. It is looking at you' : `${/^[aeiou]/.test(kindOf(d).name) ? 'An' : 'A'} ${kindOf(d).name}${kindOf(d).id === 'planet' || kindOf(d).id === 'galaxy' || kindOf(d).id === 'cateye' || kindOf(d).id === 'swirl' ? '' : ' ball'}`}. ${traitOf(d).label.charAt(0).toUpperCase() + traitOf(d).label.slice(1)}.</p><form><input id="nm" maxlength="22" autocomplete="off" aria-label="Ball name" autofocus placeholder="Give it a name"><div class="row chips">${sug.map((n) => `<button type="button" data-n="${n}">${n}</button>`).join('')}</div><button class="hot">Nice to meet you</button></form></div>`,
      {},
      'right',
    );
    const i = el.querySelector('input');
    el.querySelectorAll('[data-n]').forEach(
      (b) =>
        (b.onclick = () => {
          i.value = b.dataset.n;
          i.focus();
        }),
    );
    el.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      const n = i.value.trim();
      if (!n) {
        i.focus();
        return;
      }
      d.name = n;
      d.thumb = this.thumb(d);
      this.save.balls.push(d);
      this.you.equip(d);
      this.show.visible = false;
      this.mode = 'play';
      this.persist();
      this.closeSheet();
      this.ui.stamp(n, 'Just met', 'good', 2);
      if (!this.save.tut) {
        this.tut = 1;
        setTimeout(() => this.ui.say('Juno', `Hi, ${n}. Welcome to the worst idea we have.`, 4), 900);
      }
    };
  }
  thumb(d) {
    const R = this.R,
      r = R.r,
      n = 192,
      rt = (this.trt ||= new THREE.WebGLRenderTarget(n, n)),
      sc = new THREE.Scene(),
      cam = new THREE.PerspectiveCamera(24, 1, 0.1, 10),
      m = new BallMesh(R, d);
    m.noGrow = true;
    m.scale.setScalar(1);
    m.rotation.set(0.35, 0.7, 0.2);
    sc.add(m);
    cam.position.set(1.4, 1.2, 4.6);
    cam.lookAt(0, 0, 0);
    m.frame(0, cam, n);
    const cc = r.getClearColor(new THREE.Color()),
      ca = r.getClearAlpha();
    r.setRenderTarget(rt);
    r.setClearColor(0, 0);
    r.clear();
    r.render(sc, cam);
    const p = new Uint8Array(n * n * 4);
    r.readRenderTargetPixels(rt, 0, 0, n, n, p);
    r.setRenderTarget(null);
    r.setClearColor(cc, ca);
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d'),
      im = x.createImageData(n, n);
    for (let y = 0; y < n; y++)
      for (let q = 0; q < n * 4; q++) {
        const v = p[(n - 1 - y) * n * 4 + q];
        im.data[y * n * 4 + q] =
          q % 4 === 3 ? v : Math.min(255, Math.pow((v / 255) * (this.cf.night ? 2.3 : 1.35), 1 / 2.2) * 255);
      }
    x.putImageData(im, 0, 0);
    m.material.dispose();
    return c.toDataURL('image/png');
  }

  // ---------- calling a shot ----------
  toggleCall() {
    const k = this.me;
    if (
      !this.editing &&
      (!k.data ||
        k.st !== 'hand' ||
        k.pend ||
        (this.match && (this.match.cur !== k || this.match.phase !== 'set' || this.match.wait > 0)))
    )
      return;
    if (this.editing && !this.call) {
      this.editing = false;
      return;
    }
    if (!this.editing) {
      this.editing = true;
      this.call = newCall();
      this.ui.stampT = 0.01;
      Snd.sfx.tick();
      return;
    }
    this.editing = false;
    const c = this.call;
    if (!c.hits.length && !c.into && !c.back && !c.spin && !c.air && !c.jump && !c.sac) this.call = null;
    else if (!c.hits.length && !c.into) {
      this.call = null;
      this.ui.say('Juno', 'Off what, though? Pick at least one thing.');
    }
    k.call = this.call;
    if (this.call) {
      if (this.match) this.match.call = this.call;
      const r = risk(this.call, this.phys.surf);
      Snd.sfx.tick();
      if (r >= 8)
        setTimeout(
          () =>
            this.ui.say(
              pick(['Juno', 'Teo']),
              pick([
                'You are out of your mind. Go.',
                'If this works I am changing my name.',
                `And you'd bet ${k.data.name} on that?`,
              ]),
            ),
          300,
        );
    }
  }
  addTarget() {
    const h = this.hover,
      c = this.call;
    if (!h || !this.surf(h).call) return;
    if (this.place.col.some((q) => q.t === 'cup' && q.s === h) && !this.keys.ShiftLeft && !c.into) {
      c.into = h;
      c.sac = false;
      c.air = false;
      c.jump = false;
    } else if (c.hits.length < 5 && !c.into) c.hits.push(h);
    Snd.sfx.tick();
  }

  // ---------- matches ----------
  startMatch(who, humans = 1) {
    this.closeSheet();
    const list = [];
    for (let i = 0; i < humans; i++)
      list.push(i ? { ...{}, proxy: true, name: 'Player ' + (i + 1), letters: 0 } : this.you);
    const P =
      humans > 1
        ? list.map((p, i) => ({ name: 'Player ' + (i + 1), kid: this.you, letters: 0, human: true }))
        : [
            { name: 'You', kid: this.you, letters: 0, human: true },
            ...who.map((k) => ({ name: k.name, kid: k, letters: 0, human: false })),
          ];
    this.match = { players: P, pl: P[0], cur: this.you, set: 0, phase: 'set', wait: 0, next: null, n: 0 };
    for (const p of P) Object.defineProperty(p, 'st', { get: () => p.kid.st });
    this.ui.stamp(
      'Risky Business',
      'Miss a shot someone else made, take a letter. R-I-S-K-Y and you are out.',
      'big',
      3.6,
    );
    this.match.wait = 2.6;
    this.match.next = () => this.beginSet(0);
    this.call = this.you.call = null;
    this.drawScore();
  }
  drawScore() {
    const m = this.match;
    this.ui.score(m && { players: m.players, cur: m.pl });
  }
  alive() {
    return this.match.players.filter((p) => p.letters < 5);
  }
  beginSet(i) {
    const m = this.match;
    while (m.players[i % m.players.length].letters >= 5) i++;
    m.set = i % m.players.length;
    m.phase = 'set';
    m.call = null;
    m.spot = null;
    this.world.x.visible = false;
    this.turn(m.players[m.set]);
  }
  turn(p) {
    this.editing = false;
    const m = this.match,
      k = p.kid;
    m.pl = p;
    m.cur = k;
    this.drawScore();
    if (p.human) {
      this.me.name = p.name;
      if (m.phase === 'set') {
        this.call = k.call = null;
        this.ui.stamp(
          p.name === 'You' ? 'Your call' : `${p.name}'s call`,
          'Press C and say what you are going to do',
          'good',
          2.6,
        );
      } else {
        this.call = k.call = { ...m.call };
        this.ui.stamp(p.name === 'You' ? 'Your turn' : p.name, 'Match it from the X', 'good', 2.4);
      }
    } else this.aiTurn(k);
  }
  turnOver(k, ok, did) {
    const m = this.match;
    if (!m) return;
    const p = m.pl;
    if (m.phase === 'set') {
      if (ok && !m.call?.free) {
        m.spot = { x: k.from.x, y: k.from.y, z: k.from.z };
        m.proof = k.from.sim;
        const o = m.players;
        m.queue = [];
        for (let i = 1; i < o.length; i++) {
          const q = o[(m.set + i) % o.length];
          if (q.letters < 5) m.queue.push(q);
        }
        m.phase = 'copy';
        this.world.x.position.set(m.spot.x, m.spot.y + 0.015, m.spot.z);
        this.world.x.visible = true;
        return this.turn(m.queue.shift());
      }
      return this.beginSet(m.set + (ok ? 0 : 1));
    }
    if (!ok) {
      p.letters++;
      Snd.sfx.letter();
      this.ui.stamp(
        'RISKY'.slice(0, p.letters),
        `${p.name} ${p.name === 'You' ? 'take' : 'takes'} a letter`,
        p.human ? 'bad' : 'good',
        2.4,
      );
      this.drawScore();
      if (p.letters >= 5 && this.alive().length === 1) {
        m.wait = 2.6;
        m.next = () => this.endMatch(this.alive()[0]);
        return;
      }
    }
    m.wait = ok ? 0.4 : 2.0;
    m.next = () =>
      m.queue.length ? this.turn(m.queue.shift()) : this.beginSet(m.players[m.set].letters >= 5 ? m.set + 1 : m.set);
  }
  /** end a match whatever state everybody is in */
  dropMatch() {
    this.match = null;
    this.editing = false;
    this.ui.score(null);
    this.world.x.visible = false;
    this.call = this.you.call = null;
    this.you.name = 'You';
    for (const k of [this.juno, this.teo]) {
      Object.assign(k, { goal: null, call: null, gen: null, solved: null, pend: null, plan: null, pl: null });
      k.a.back = 0;
      k.a.wind = 0;
      if (k.st !== 'hand') {
        k.st = 'hand';
        k.sim = null;
        k.a.hold = 1;
        k.ball.visible = true;
      }
    }
  }
  endMatch(w) {
    this.match = null;
    this.world.x.visible = false;
    this.call = this.you.call = null;
    this.ui.score(null);
    this.you.name = 'You';
    if (w.human) {
      this.crowd();
      this.you.a.cheer = 2;
      Snd.sfx.land(14);
      if (w.name === 'You') {
        this.coins(3);
        this.save.stats.wins++;
        if (this.you.data) this.you.data.bond += 8;
        this.ui.stamp('You win', '+3 coins', 'big', 4);
        this.ui.say('Teo', `${this.you.data?.name || 'That ball'} carried you. You know that, right?`, 5);
      } else this.ui.stamp(w.name + ' wins', '', 'big', 4);
    } else {
      this.ui.stamp(w.name + ' wins', 'Walk up and ask for a rematch', 'bad', 4);
      this.ui.say(w.name, 'Again? Again. Again!', 4);
      w.kid.a.cheer = 2;
    }
    this.persist();
  }
  aiTurn(k) {
    const m = this.match;
    k.pl = m.pl;
    k.goal = 'think';
    k.think = 0;
    k.late = 0;
    k.gen = null;
    k.cands = [];
    if (m.phase === 'set') {
      const s = pick(this.cf.spots);
      k.spot = { x: s[0] + Math.random() - 0.5, y: 0, z: s[1] + Math.random() - 0.5 };
    } else k.spot = { ...m.spot };
  }
  ai(k, dt) {
    const a = k.a,
      m = this.match,
      mine = m && m.cur === k;
    let to = null,
      run = 2.2;
    const s = k.sim,
      bp = this.me.st === 'hand' ? this.me.a.pos : this.me.ball.position;
    a.look =
      k.st === 'hand' && !mine
        ? this.me.st === 'fly' || this.me.st === 'loose'
          ? this.me.ball.position
          : V(this.me.a.pos.x, this.me.a.pos.y + 1.5, this.me.a.pos.z)
        : k.ball.position;
    a.wind = damp(a.wind, k.goal === 'wind' || k.winding ? 1 : 0, k.goal === 'wind' || k.winding ? 7 : 24, dt);
    a.wantReady = k.goal === 'chase';
    if (!k.goal && this.scouting(k)) {
      to = this.scoutStep(k, dt);
      run = 2.6;
    } else if (k.goal === 'think') {
      const d = Math.hypot(a.pos.x - k.spot.x, a.pos.z - k.spot.z);
      if (k.st !== 'hand') {
        k.st = 'hand';
        a.hold = 1;
        k.sim = null;
      }
      k.late = (k.late || 0) + dt;
      if (d > 0.25 && !(d < 0.75 && k.late > 2) && k.late < 9) {
        to = k.spot;
      } else {
        a.vel.set(0, 0, 0);
        k.think += dt;
        if (!k.gen) {
          const call = m.phase === 'copy' ? m.call : null;
          if (call?.back) k.backT = 1;
          k.gen = solve(
            this.phys,
            this.place,
            this.movers,
            a.pos,
            { x: a.pos.x, y: a.pos.y + 1.52, z: a.pos.z },
            k.spec(),
            { call, tries: call ? 2600 : 900, enough: call ? 24 : 60 },
          );
        }
        for (let i = 0; i < 3 && !k.solved; i++) {
          const r = k.gen.next();
          if (r.done) k.solved = r.value;
        }
        if (k.solved && k.think > 1.1) {
          let L = k.solved;
          k.solved = null;
          k.gen = null;
          if (m.phase === 'set') {
            const want = 3.4 + Math.min(6, m.n * 0.5) + Math.random() * 3;
            m.n++;
            L = L.sort((p, q) => Math.abs(p.r - want) - Math.abs(q.r - want))
              .slice(0, 9)
              .map((q) => ({ q, s: sturdiness(this.phys, q, a.pos, 8, 0.02) }))
              .sort((p, q) => q.s - p.s)
              .map((q) => q.q);
          } else
            L = L.slice(0, 12)
              .map((q) => ({ q, s: sturdiness(this.phys, q, a.pos, 7, 0.02) }))
              .sort((p, q) => q.s - p.s)
              .map((q) => q.q);
          if (!L.length && m.phase === 'set') {
            k.spot = { x: (Math.random() - 0.5) * 8, y: 0, z: Math.random() * 4 - 2 };
            return;
          }
          k.shot = L[0] || { b: { ...m.proof, r: k.spec().r, e: k.spec().e, ex: k.spec().ex, skip: k.id }, v: 10 };
          if (m.phase === 'set') {
            const c = { ...k.shot.call, free: false };
            if (Math.random() < 0.16) c.spin = true;
            m.call = c;
            this.call = c;
          } else this.call = m.call;
          k.call = m.call;
          this.ui.say(k.name, m.phase === 'set' ? pick(LINES[k.id].call) : 'Watch and learn.', 2.6);
          k.goal = 'wind';
          k.windT = 0;
          const b = k.shot.b;
          a.yaw = Math.atan2(b.vx, b.vz);
          a.back = m.call.back ? 1 : 0;
        }
      }
    } else if (k.goal === 'wind') {
      a.vel.set(0, 0, 0);
      k.windT += dt;
      if (k.windT > 2.0) {
        const b = { ...k.shot.b, t: this.phys.now, skip: k.id },
          R_ = risk(m.call, this.phys.surf),
          hum = m.players.find((p) => p.human),
          p_ = clamp(
            0.99 -
              R_ * (k === this.juno ? 0.052 : 0.062) -
              (m.phase === 'copy' ? 0.04 : 0) +
              (hum && k.pl ? (hum.letters - k.pl.letters) * -0.03 : 0),
            0.22,
            0.92,
          ),
          slip = Math.random() > p_,
          e = k.skill * (slip ? 7 + Math.random() * 5 : 1);
        k.butter = slip && Math.random() < 0.5;
        const n = () => 1 + (Math.random() + Math.random() + Math.random() - 1.5) * e * 1.6,
          sp = Math.hypot(b.vx, b.vz);
        b.vx = b.vx * n() + (Math.random() - 0.5) * e * sp;
        b.vy *= n();
        b.vz = b.vz * n() + (Math.random() - 0.5) * e * sp;
        this.throwSoon(k, b, m.call.back);
        k.goal = 'chase';
        k.tt = 0;
        k.re = 0;
        k.spun = false;
      }
    } else if (k.goal === 'chase' && k.pend) {
      a.vel.set(0, 0, 0);
    } else if (k.goal === 'chase') {
      a.back = 0;
      if (m?.call?.spin && !k.spun && k.tt > 0.25) {
        a.spinT = 0.55;
        k.spun = true;
        k.did.spin = true;
      }
      if (m?.call?.jump) {
        k.did.jump = true;
        if (k.judge?.ready && V(s.x, s.y, s.z).distanceTo(this.reachOf(k)) < 1.8 && a.pos.y <= (a.gy ?? 0) + 0.04)
          k.jv = 3.9;
      }
      const sac = !!k.call?.sac;
      if (!sac) {
        k.re -= dt;
        if (k.re <= 0) {
          k.re = 0.08;
          k.plan =
            meet(this.phys, s, a.pos, { judge: k.judge, speed: 4.4, react: 0.05, T: 3.2 }) ||
            meet(this.phys, s, a.pos, { judge: k.judge, speed: 9, react: 0, T: 3.2 });
        }
        if (k.plan) {
          const f = V(k.plan.x - a.pos.x, 0, k.plan.z - a.pos.z),
            d = f.length();
          if (d > 0.3) {
            to = { x: k.plan.x - (f.x / d) * 0.22, z: k.plan.z - (f.z / d) * 0.22 };
            run = 4.6;
          } else a.vel.multiplyScalar(0.8);
        } else a.vel.multiplyScalar(0.9);
        a.reach = V(s.x, s.y, s.z).distanceTo(this.reachOf(k)) < 1.7 ? V(s.x, s.y, s.z) : null;
        a.two = true;
        if (
          !m?.call?.into &&
          k.judge?.ready &&
          Math.random() < 0.9 &&
          V(s.x, s.y, s.z).distanceTo(this.reachOf(k)) < 0.72
        ) {
          if (k.butter) {
            k.butter = false;
            const q = k.sim;
            q.vx = q.vx * -0.25 + (Math.random() - 0.5) * 2.4;
            q.vz = q.vz * -0.25 + (Math.random() - 0.5) * 2.4;
            q.vy = 1.6;
            k.judge.fail = 'dead';
            Snd.bounce('cloth', 4, q.r, 3, 0);
          } else this.tryCatch(k);
        }
      } else {
        a.vel.multiplyScalar(0.85);
        a.reach = null;
      }
      if (k.st !== 'fly') {
        k.goal = k.st === 'loose' ? 'fetch' : null;
        a.reach = null;
      }
      if (!to && Math.hypot(a.vel.x, a.vel.z) < 0.3)
        a.yaw += angleDiff(a.yaw, Math.atan2(s.x - a.pos.x, s.z - a.pos.z)) * Math.min(1, dt * 9);
    } else if (k.goal === 'fetch') {
      if (k.st !== 'loose' || !s) k.goal = null;
      else {
        to = { x: s.x, z: s.z };
        run = 3.4;
        k.fT = (k.fT || 0) + dt;
        if (Math.hypot(s.x - a.pos.x, s.z - a.pos.z) < 0.5 || k.fT > 6) {
          k.st = 'hand';
          a.hold = 1;
          k.sim = null;
          k.goal = null;
          k.fT = 0;
        }
      }
    } else {
      const p = this.me.a.pos,
        d = Math.hypot(p.x - a.pos.x, p.z - a.pos.z);
      if (k.tossT === undefined) k.tossT = 2 + Math.random() * 4;
      const L = this.me.st === 'fly' ? this.me.sim : null;
      if (m) {
        const b_ = this.cf.bench[k === this.juno ? 0 : 1],
          h = { x: b_[0], z: b_[1] };
        if (Math.hypot(h.x - a.pos.x, h.z - a.pos.z) > 0.7) to = h;
      } else if (Math.hypot(k.home.x - a.pos.x, k.home.z - a.pos.z) > 0.8) to = k.home;
      const busy = this.me.st === 'fly' || this.charge >= 0;
      if (busy && k.st === 'hand') {
        const q = this.me.a.pos,
          dx = a.pos.x - q.x,
          dz = a.pos.z - q.z,
          D = Math.hypot(dx, dz),
          al = dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw),
          sd = dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw);
        if (D < 2.8 || (al > -3.6 && al < 9 && Math.abs(sd) < 1.7)) {
          const s = sd < 0 ? -1 : 1;
          to = { x: a.pos.x + Math.cos(this.yaw) * s * 1.5, z: a.pos.z - Math.sin(this.yaw) * s * 1.5 };
          run = 3.4;
        }
      }
      if (!to) {
        a.vel.set(0, 0, 0);
        a.yaw += angleDiff(a.yaw, Math.atan2(bp.x - a.pos.x, bp.z - a.pos.z)) * Math.min(1, dt * 3);
      }
      if (!m && this.mode === 'play' && k.st === 'hand' && !to && (k.tossT -= dt) < 0) {
        k.tossT = 5 + Math.random() * 7;
        const h = this.handFrom(k, false);
        k.call = null;
        k.sim = launch(
          h,
          [Math.sin(a.yaw) * 0.1, 0.995 * (Math.random() < 0.5 ? 1 : -1), Math.cos(a.yaw) * 0.1],
          2.6 + Math.random() * 1.6,
          k.spec(),
          this.phys.now,
        );
        this.release(k);
        k.goal = 'chase';
        k.re = 0;
        k.judge = new Judge(newCall());
        if (Math.random() < 0.22 && this.ui.sayT <= 0 && !this.tut) this.ui.say(k.name, pick(LINES[k.id].idle));
      }
    }
    if (to) {
      const dx = to.x - a.pos.x,
        dz = to.z - a.pos.z,
        l = Math.hypot(dx, dz) || 1,
        v = Math.min(run, l * 5);
      let ux = dx / l,
        uz = dz / l;
      for (const o of this.kids)
        if (o !== k) {
          const ex = o.a.pos.x - a.pos.x,
            ez = o.a.pos.z - a.pos.z,
            D = Math.hypot(ex, ez),
            on = ex * ux + ez * uz;
          if (D < 1.4 && on > 0 && l > on) {
            const s = ex * uz - ez * ux > 0 ? -1 : 1,
              w = (1.4 - D) * 1.5;
            ux += uz * s * w;
            uz -= (dx / l) * s * w;
          }
        }
      const ul = Math.hypot(ux, uz) || 1;
      a.vel.x = damp(a.vel.x, (ux / ul) * v, 9, dt);
      a.vel.z = damp(a.vel.z, (uz / ul) * v, 9, dt);
      if (l > 0.2) a.yaw += angleDiff(a.yaw, Math.atan2(a.vel.x, a.vel.z)) * Math.min(1, dt * 10);
    }
  }
  // ---------- bodies ----------
  walk(k, dt) {
    const a = k.a,
      p = a.pos;
    p.x += a.vel.x * dt;
    p.z += a.vel.z * dt;
    for (let i = 0; i < 2; i++)
      for (const h of [0.62, 1.2]) {
        const n = this.phys.near(p.x, p.y + h, p.z, this.phys.now, k.id);
        if (n.d < 0.27 && Math.abs(n.ny) < 0.75) {
          const l = Math.hypot(n.nx, n.nz) || 1;
          p.x += (n.nx / l) * (0.27 - n.d);
          p.z += (n.nz / l) * (0.27 - n.d);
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
    const g = this.phys.ground(p.x, p.y + 0.75, p.z, this.phys.now, 'crew');
    a.gy = g;
    if (k.jv === undefined) k.jv = 0;
    if (a.em !== 'big') a.hopped = 0;
    else if (!a.hopped && a.emT > 0.1 && p.y <= g + 0.02 && !this.sneak) {
      a.hopped = 1;
      k.jv = 2.5;
    }
    if (p.y > g + 0.02 || k.jv > 0) {
      k.jv -= 12.5 * dt;
      p.y += k.jv * dt;
      if (p.y <= g) {
        p.y = g;
        k.jv = 0;
      }
    } else {
      p.y = damp(p.y, g, 18, dt);
      k.jv = 0;
    }
    if (p.y < this.cf.seaY - 2 || p.y < -14) {
      p.set(...this.cf.respawn);
      k.jv = 0;
    }
  }
  press(e) {
    // keyboard + mouse buttons
    if (this.mode === 'replay') return this.endReplay();
    if (this.ui.open) return;
    const k = this.me,
      m = this.match,
      c = e.code;
    if (this.mode !== 'play' || this.cine) return;
    if (this.sneak && c !== 'KeyJ' && c !== 'Tab' && c !== 'KeyM' && this.sneak.press(c)) return;
    if (this.editing) {
      const q = this.call;
      if (c === 'Act') this.addTarget();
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
    if (c === 'Act') this.act();
    if (c === 'Mouse2' || c === 'KeyX') {
      if (this.charge >= 0) this.cancel();
      else this.lob = !this.lob;
    }
    if (c === 'KeyC') {
      if (this.run) this.ui.say('Teo', 'We call them in a dare run. G if you want to stop.', 2.6);
      else this.toggleCall();
    }
    if (c === 'KeyG') {
      if (this.run) this.endRun();
      else this.startRun();
    }
    if (c === 'KeyF' && this.charge >= 0) this.back = !this.back;
    if (c === 'KeyQ') this.twirl();
    if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyV') this.hop();
    if (c === 'KeyB') this.swapBall();
    if (c === 'KeyR' && k.st === 'loose') this.toss(k, this.inPlay(k.sim));
    if (c === 'KeyT' && this.rec.length > 30 && k.st === 'hand' && !m) this.replay();
    if (c === 'KeyJ' || c === 'Tab') this.journal();
    if (c === 'KeyM') Snd.setMute(!Snd.isMuted());
    if (c === 'KeyE') {
      if (k.st === 'sea' && this.canGrab) {
        const d = k.data;
        this.seaT = 0;
        this.ui.chase('');
        k.st = 'hand';
        k.a.hold = 1;
        k.sim = null;
        d.bond += 12;
        this.luck = null;
        this.persist();
        Snd.sfx.splash(1, 0);
        Snd.sfx.land(8);
        this.ui.stamp('Got it!', `Soaked to the elbow. ${d.name} will remember this.`, 'big', 3);
        return;
      }
      if (this.nearDisp() && !m) return this.buy();
      const r = this.near;
      if (r && !m && k.data && k.st === 'hand' && !k.pend && this.charge < 0 && !this.run) {
        if (this.found?.k === r && !this.taken) this.scoutTake();
        else this.askMatch(r);
      }
    }
  }
  unpress(e) {
    if (e.code === 'Act' && this.charge >= 0 && this.mode === 'play') this.letGo();
  }
  turnCam(dx, dy) {
    this.lookT = 0;
    const s = (this.charge >= 0 ? 0.0014 : 0.0023) * (this.onTarget && this.charge >= 0 ? 0.55 : 1);
    this.yaw -= dx * s;
    this.pitch = clamp(this.pitch - dy * s, -1.1, 1.15);
  }

  // ---------- camera ----------
  /** the two helpers that follow the ball for you. Both are off until somebody turns them on in the bag */
  auto(k) {
    return !!this.save.auto?.[k];
  }
  camera(dt, rdt) {
    const c = this.R.cam,
      a = this.me.a,
      L = this.R;
    if (this.mode === 'title') {
      const t = this.t * 0.06;
      const [tp, tl] = this.cf.title_ || [
        [0, 1, 5],
        [0, 1, 0],
      ];
      c.position.set(tp[0] + Math.sin(t) * 0.35, tp[1], tp[2] + Math.cos(t * 0.8) * 0.25);
      c.lookAt(...tl);
      L.setLens(66, 0.62);
      L.u.uTape.value = 0.0;
      return;
    }
    if (this.mode === 'crank' || this.mode === 'meet') {
      const D = this.world.disp,
        p = D.localToWorld(V(this.mode === 'meet' ? 0.1 : 0.35, 0.98, 0.98)),
        q = D.localToWorld(V(0.03, this.mode === 'meet' ? 0.74 : 0.82, 0.1));
      this.cp.lerp(p, 1 - Math.exp(-5 * rdt));
      this.ct.lerp(q, 1 - Math.exp(-6 * rdt));
      c.position.copy(this.cp);
      c.lookAt(this.ct);
      L.setLens(damp(L.lens.fov, 44, 4, rdt), damp(L.lens.fish, 0.12, 4, rdt));
      return;
    }
    if (this.cine) {
      this.cineCam(c);
      return;
    }
    if (this.sneak?.done > 0) {
      this.sneak.camera(c);
      L.setLens(48, 0.1);
      return;
    }
    this.lookT = (this.lookT || 0) + rdt;
    const mb = this.me;
    if (this.auto('cam') && mb.st === 'sea' && this.lookT > 0.6 && (this.bird || mb.a.speed < 1)) {
      const q = mb.ball.position;
      this.yaw += angleDiff(this.yaw, Math.atan2(q.x - a.pos.x, q.z - a.pos.z)) * (1 - Math.exp(-3 * rdt));
      this.pitch = damp(
        this.pitch,
        clamp(Math.atan2(q.y - a.pos.y - 1.4, Math.hypot(q.x - a.pos.x, q.z - a.pos.z)), -0.6, 0.9),
        3,
        rdt,
      );
    }
    if (this.auto('cam') && (mb.st === 'fly' || mb.st === 'loose') && this.lookT > 0.22 && mb.sim && mb.tt > 0.15) {
      const q = mb.ball.position,
        dx = q.x - a.pos.x,
        dz = q.z - a.pos.z,
        D = Math.hypot(dx, dz);
      if (D > 0.9) {
        const w = smooth(0.9, 3, D);
        this.yaw += angleDiff(this.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-4.2 * w * rdt));
        this.pitch = damp(this.pitch, clamp(Math.atan2(q.y - a.pos.y - 1.5, D + 2.4) * 0.75, -0.42, 0.6), 3.2 * w, rdt);
      }
    } else if (this.match && this.match.cur !== mb && this.lookT > 0.9 && mb.st === 'hand') {
      const q = this.match.cur,
        t = q.st === 'fly' ? q.ball.position : q.a.pos,
        b = q.a.pos,
        x = lerp(b.x, t.x, 0.4) - a.pos.x,
        z = lerp(b.z, t.z, 0.4) - a.pos.z;
      if (Math.hypot(x, z) > 0.8) this.yaw += angleDiff(this.yaw, Math.atan2(x, z)) * (1 - Math.exp(-2.6 * rdt));
      this.pitch = damp(this.pitch, 0.06, 3, rdt);
    } else if (mb.st === 'hand' && mb.a.grab < 1.2 && this.charge < 0 && this.lookT > 0.3)
      this.pitch = damp(this.pitch, 0.02, 3, rdt);
    const aim = this.charge >= 0 || this.editing,
      d = aim ? 1.75 : 2.75,
      hh = aim ? 1.6 : 1.32,
      side = aim ? 0.52 : 0.4,
      f = V(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)),
      r = V(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
    const o = V(a.pos.x, a.pos.y + hh, a.pos.z).addScaledVector(r, side);
    this.ct.x = damp(this.ct.x, o.x, 16, rdt);
    this.ct.z = damp(this.ct.z, o.z, 16, rdt);
    this.ct.y = damp(this.ct.y, o.y, 9, rdt);
    this.cd = damp(this.cd ?? d, d, 9, rdt);
    const l = Math.max(
      0.35,
      this.phys.ray(this.ct.x, this.ct.y, this.ct.z, -f.x, -f.y, -f.z, this.cd + 0.15, this.phys.now, 0.06, 'crew') -
        0.15,
    );
    this.cp.copy(this.ct).addScaledVector(f, -Math.min(l, this.cd));
    const gy = this.phys.ground(this.cp.x, this.cp.y + 0.3, this.cp.z, this.phys.now, 'crew');
    this.cp.y = Math.max(this.cp.y, gy + 0.16);
    c.position.copy(this.cp);
    const t = this.t;
    c.position.x += Math.sin(t * 0.9) * 0.006;
    c.position.y += Math.sin(t * 1.3) * 0.005;
    c.lookAt(c.position.clone().add(f));
    const ff = this.fx.camera(c, t);
    this.fb = damp(this.fb ?? 66, aim ? 56 - this.pw * 4 : 66 + clamp(a.speed - 5) * 4, 9, rdt);
    L.setLens(clamp(this.fb + ff, 30, 100), damp(L.lens.fish, aim ? 0.3 : 0.46, 6, rdt));
  }
  // ---------- replay: like handing the tape to a friend ----------
  record() {
    if (!this.recK) return;
    const w = this.world;
    this.rec.push({
      t: this.t,
      wt: w.t,
      b: this.kids.map((k) => [
        k.ball.position.x,
        k.ball.position.y,
        k.ball.position.z,
        k.ball.quaternion.x,
        k.ball.quaternion.y,
        k.ball.quaternion.z,
        k.ball.quaternion.w,
        k.ball.visible ? 1 : 0,
      ]),
      a: this.kids.map((k) => k.a.snapshot()),
      hit: this.recK.hitAt,
    });
    this.recK.hitAt = null;
    if (this.rec.length > 720) this.rec.shift();
  }
  replay() {
    if (this.rec.length < 40 || this.charge >= 0 || this.editing || this.ui.open || this.me.pend) return;
    this.keys = {};
    const R = this.rec,
      k = this.kids.indexOf(this.recK);
    this.mode = 'replay';
    const h = R.map((f, i) => (f.hit ? { i, p: f.hit } : null)).filter(Boolean),
      end = R.length - 1;
    const cuts = [{ a: 0, k: 'hand' }];
    h.slice(0, 3).forEach((q) => {
      const s = Math.max(0, q.i - 26);
      if (s > cuts[cuts.length - 1].a + 30) cuts.push({ a: s, k: 'wall', p: q.p });
    });
    if (end - 75 > cuts[cuts.length - 1].a + 25) cuts.push({ a: end - 75, k: 'catch' });
    this.rp = { f: 0, cuts, k, end, wt: this.world.t };
    this.save.tapes = (this.save.tapes || 0) + 1;
    Snd.sfx.tape();
    this.ui.tape(true);
    this.world.highlight({});
    this.world.ring.visible = this.world.pin.visible = false;
  }
  replayStep(dt) {
    const p = this.rp,
      R = this.rec,
      c = this.R.cam;
    let q = p.cuts[0];
    for (const x of p.cuts) if (p.f >= x.a) q = x;
    const near = p.cuts.some((x) => x.k === 'wall' && Math.abs(p.f - x.a - 26) < 12) || p.f > p.end - 28;
    p.f += dt * 60 * (near ? 0.32 : 0.8);
    if (p.f >= p.end) return this.endReplay();
    const f = R[Math.floor(p.f)],
      n = R[Math.min(p.end, Math.floor(p.f) + 1)],
      u = p.f % 1;
    this.world.t = f.wt;
    this.world.update(0);
    this.kids.forEach((k, i) => {
      k.a.restore(f.a[i]);
      const a = f.b[i],
        b = n.b[i];
      k.ball.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u));
      k.ball.quaternion.set(a[3], a[4], a[5], a[6]);
      k.ball.visible = !!a[7];
    });
    const B = this.kids[p.k].ball.position,
      A = f.a[p.k],
      look = V();
    if (q.k === 'hand') {
      const y = A[3] + 0.9;
      c.position.set(A[0] + Math.sin(y) * 1.5, A[1] + 0.38, A[2] + Math.cos(y) * 1.5);
      look.set(lerp(A[0], B.x, 0.45), lerp(A[1] + 1.25, B.y, 0.45), lerp(A[2], B.z, 0.45));
      this.R.setLens(84, 0.92);
    } else if (q.k === 'wall') {
      const d = V(A[0] - q.p[0], 0, A[2] - q.p[2]).normalize(),
        s = V(-d.z, 0, d.x);
      c.position
        .set(q.p[0], Math.max(q.p[1] - 0.5, A[1] + 0.28), q.p[2])
        .addScaledVector(d, 0.75)
        .addScaledVector(s, 0.65);
      look.copy(B);
      this.R.setLens(82, 0.9);
    } else {
      const y = A[3] + 0.35;
      c.position.set(A[0] + Math.sin(y) * 1.35, A[1] + 0.32, A[2] + Math.cos(y) * 1.35);
      look.set(lerp(A[0], B.x, 0.3), lerp(A[1] + 1.2, B.y, 0.35), lerp(A[2], B.z, 0.3));
      this.R.setLens(88, 0.96);
    }
    const m = this.phys.near(c.position.x, c.position.y, c.position.z);
    if (m.d < 0.2) c.position.add(V(m.nx, m.ny, m.nz).multiplyScalar(0.2 - m.d));
    if (this.rq === q) {
      this.rl.lerp(look, 1 - Math.exp(-14 * dt));
    } else {
      this.rq = q;
      this.rl = look.clone();
    }
    c.lookAt(this.rl);
    this.R.u.uTape.value = 1;
    const s = p.f / 60;
    this.ui.tape(
      true,
      `${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()}  0:0${Math.floor(s)}:${String(Math.floor((s % 1) * 30)).padStart(2, '0')}`,
    );
  }
  endReplay() {
    this.mode = 'play';
    this.world.t = this.rp.wt;
    this.R.u.uTape.value = 0;
    this.ui.tape(false);
    Snd.sfx.tape();
    for (const k of this.kids) k.ball.visible = k.st !== 'none';
    this.rq = null;
  }

  // ---------- sheets ----------
  openSheet(html, acts = {}, cls = '') {
    document.exitPointerLock?.();
    this.keys = {};
    this.charge = -1;
    Snd.tension(-1);
    const e = this.ui.sheet(html);
    e.className = cls;
    for (const [k, f] of Object.entries({ close: null, ...acts }))
      e.querySelectorAll(`[data-a="${k}"]`).forEach(
        (b) =>
          (b.onclick = () => {
            this.closeSheet();
            f?.();
          }),
      );
    return e;
  }
  closeSheet() {
    this.ui.sheet('');
    this.onclose?.();
  }
  askMatch(k) {
    const o = k === this.juno ? this.teo : this.juno;
    this.openSheet(
      `<div><h2>Play for letters?</h2><p>Call a shot and make it. Then everyone else has to make it too, from the same spot. Miss, and you take a letter. R-I-S-K-Y and you're out. Winning pays 3 coins.</p><div class="row"><button class="hot" data-a="one">Play ${k.name}</button><button data-a="both">Play Juno and Teo</button></div><h3>With real people</h3><p>Same keyboard, pass it around. Everyone throws ${esc(this.you.data.name)}.</p><div class="row"><button data-a="h2">2 people</button><button data-a="h3">3 people</button><button data-a="h4">4 people</button></div><button class="txt" data-a="close">Not now</button></div>`,
      {
        one: () => this.startMatch([k]),
        both: () => this.startMatch([k, o]),
        h2: () => this.startMatch([], 2),
        h3: () => this.startMatch([], 3),
        h4: () => this.startMatch([], 4),
      },
    );
  }
  swapBall() {
    const k = this.you,
      bag = this.save.balls.filter((b) => b.state === 'pocket');
    if (bag.length < 2 || k.st !== 'hand' || k.pend || this.charge >= 0 || this.editing) return;
    const i = bag.indexOf(k.data),
      next = bag[(i + 1) % bag.length];
    k.equip(next);
    k.a.hold = 1;
    this.zone = null;
    this.persist();
    Snd.sfx.tick();
    this.ui.stamp(next.name, traitOf(next).label, 'good', 1.2);
  }
  journal() {
    if (this.sneak?.done || (this.me.data && this.me.st !== 'hand') || this.me.pend) return;
    const S = this.save,
      li = (b) => {
        const D = DREAMS.find((q) => q.id === b.dream),
          cur = this.you.data === b;
        return `<li class="${b.state === 'pocket' ? '' : 'gone'}">${b.thumb ? `<img src="${b.thumb}" alt="">` : ''}<div><b>${esc(b.name)}</b><p>${LEVELS[level(b.bond)][1]}. ${/^[aeiou]/.test(kindOf(b).name) ? 'An' : 'A'} ${kindOf(b).name}${['cloud', 'glitter', 'confetti', 'half'].includes(b.kind) ? ' ball' : ''} from ${esc(b.from)} that ${traitOf(b).label.replace(/^(big|tiny|slightly|way|a )/, 'is $1')}.</p>${D ? `<p>Dreams ${D.t}${b.dreamed ? '. It did.' : '.'}</p>` : ''}${b.found ? '<p>Once lost, and found in a puddle.</p>' : b.miracles ? '<p>The world has given it back before.</p>' : ''}${b.landed ? `<p>${b.landed} landed. Best: ${esc(b.bestT || '')}.</p>` : ''}${b.scuffs.length ? `<p>Scuffed by ${esc([...new Set(b.scuffs.map((s) => s.s))].slice(-4).join(', '))}.</p>` : ''}${b.state !== 'pocket' && b.state !== 'chapel' ? `<p>It ${b.state === 'sea' ? PLACES[b.lostAt || 'valparaiso'].lost[0] : (PLACES[b.lostAt || 'valparaiso'].ride[b.state] || ['is out there somewhere'])[0]}.</p>` : b.state === 'chapel' ? '<p>Behind a post in the Sistine Chapel. Do not tell anyone.</p>' : cur ? '<p>In your hand.</p>' : `<button data-b="${b.id}">Play with ${esc(b.name)}</button>`}${b.state === 'pocket' && b.dream === 'chapel' && !this.sneak && !this.match ? (level(b.bond) >= 2 ? `<button class="hot" data-r="${b.id}">Take ${esc(b.name)} to Rome</button>` : '<p>Rome can wait until you are travel buddies.</p>') : ''}</div></li>`;
      };
    const e = this.openSheet(
      `<div><h2>The bag</h2><p>${S.coins} coin${S.coins === 1 ? '' : 's'}. ${S.stats.landed} shot${S.stats.landed === 1 ? '' : 's'} landed, ${S.stats.wins} match${S.stats.wins === 1 ? '' : 'es'} won.</p><div class="row"><button class="hot" data-a="close" autofocus>Back to the street</button>${this.match ? '<button data-a="quit">Leave the match</button>' : ''}${this.sneak ? '<button data-a="home">Leave the chapel</button>' : ''}</div><h3>Controls</h3><p><kbd>Space</kbd> or click: hold to wind up, let go in the green, tap to catch <kbd>Trackpad</kbd> or arrow keys: aim <kbd>W A S D</kbd>Run <kbd>G</kbd>Dare run <kbd>C</kbd>Call your own shot <kbd>B</kbd>Switch ball <kbd>F</kbd>Behind the back <kbd>X</kbd>High or flat arc <kbd>Q</kbd>Spin yourself <kbd>Shift</kbd>Jump <kbd>T</kbd>Watch the tape <kbd>M</kbd>Mute</p><h3>Settings</h3><ul class="sets">${[
        ['run', 'Run to the ball for me', 'You drift under it when no keys are held.'],
        ['cam', 'Turn the camera to the ball', 'The view follows it while it flies.'],
      ]
        .map(
          ([k, t, d]) =>
            `<li><div><b>${t}</b><p>${d}</p></div><button data-s="${k}" role="switch" aria-checked="${this.auto(k)}" aria-label="${t}">${this.auto(k) ? 'On' : 'Off'}</button></li>`,
        )
        .join(
          '',
        )}</ul><h3>Your people</h3>${S.balls.length ? `<ul class="balls">${[...S.balls].reverse().map(li).join('')}</ul>` : `<p>Empty. ${this.cf.where || ''}</p>`}${
        this.sneak
          ? ''
          : `<h3>Places</h3><ul class="trips">${['valparaiso', 'bangkok', 'perugia', 'chapel']
              .filter((id) => !PLACES[id].wip || id === this.place.name || location.search.includes('wip'))
              .map(
                (id) =>
                  `<li><b>${PLACES[id].title}</b><p>${PLACES[id].blurb}</p>${id === this.place.name ? '<span>You are here</span>' : this.match || this.run ? '' : id === 'chapel' && !this.you.data ? '<span>Bring a ball</span>' : `<button data-t="${id}">Go to ${PLACES[id].title}${id === 'chapel' ? ` with ${esc(this.you.data.name)}` : ''}</button>`}</li>`,
              )
              .join('')}</ul>`
      }<h3>Dares around here</h3><ul class="dares">${this.cf.dares
        .map(([id, t, , pay]) => ({ id, t, pay }))
        .map(
          (d) =>
            `<li><span class="${S.dares[d.id] ? 'y' : ''}">${d.t}</span><span>${S.dares[d.id] ? 'Done' : d.pay + (d.pay > 1 ? ' coins' : ' coin')}</span></li>`,
        )
        .join('')}</ul></div>`,
      { home: () => this.travel(this.save.at || 'valparaiso'), quit: () => this.dropMatch() },
    );
    e.querySelectorAll('[data-s]').forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.s,
            on = !this.auto(k);
          (this.save.auto ||= {})[k] = on;
          b.textContent = on ? 'On' : 'Off';
          b.setAttribute('aria-checked', on);
          this.persist();
          Snd.sfx.tick();
        }),
    );
    e.querySelectorAll('[data-t]').forEach(
      (b) =>
        (b.onclick = () => {
          this.persist();
          this.ui.sheet('');
          this.travel(b.dataset.t);
        }),
    );
    e.querySelectorAll('[data-r]').forEach(
      (b) =>
        (b.onclick = () => {
          this.you.equip(S.balls.find((q) => q.id === b.dataset.r));
          this.persist();
          this.ui.sheet('');
          this.travel('chapel');
        }),
    );
    e.querySelectorAll('[data-b]').forEach(
      (b) =>
        (b.onclick = () => {
          this.you.equip(S.balls.find((q) => q.id === b.dataset.b));
          this.you.a.hold = 1;
          this.zone = null;
          this.persist();
          this.closeSheet();
        }),
    );
  }
  // ---------- every frame ----------
  frame(rdt) {
    const w = this.world,
      me = this.me;
    if (this.mode === 'replay') {
      this.replayStep(rdt);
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
    else if (me.st === 'fly' && me.sim && this.mode === 'play') {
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
    if (this.mode === 'crank') this.crankStep(rdt);
    if (this.mode === 'meet') this.meetStep(rdt);
    const m = this.match;
    if (m?.wait > 0 && (m.wait -= rdt) <= 0 && m.next) {
      const f = m.next;
      m.next = null;
      f();
    }
    if (this.mode === 'title') this.you.a.look = this.R.cam.position;
    for (const k of this.kids) if (k.catchCd > 0) k.catchCd = Math.max(0, k.catchCd - rdt);
    if (this.buf > 0) this.buf = Math.max(0, this.buf - rdt);
    if (dt > 0) {
      if (this.mode !== 'title') this.control(dt);
      for (const k of this.kids) this.pending(k, dt);
      this.walk(me, dt);
      for (const k of [this.juno, this.teo]) {
        if (this.mode === 'title') {
          k.a.vel.set(0, 0, 0);
          k.a.look = this.R.cam.position;
        } else if (this.sneak) {
          k.a.vel.set(0, 0, 0);
          k.a.look = V(Math.sin(this.t * 0.23 + k.a.pos.x) * 3, 7 + Math.sin(this.t * 0.4) * 2, 4);
        } else {
          this.ai(k, dt);
          this.walk(k, dt);
        }
      }
      for (const k of this.kids) {
        k.a.far = k === me || (m && m.cur === k) || this.R.cam.position.distanceToSquared(k.a.pos) < 4.5 ? 1 : 2;
        k.a.update(dt, k.a.gy ?? 0);
        this.stepBall(k, dt);
      }
      if (this.mode === 'play' && this.buf > 0 && this.tryCatch(me, true)) this.buf = 0;
    }
    if (this.queueReplay > 0 && (this.queueReplay -= rdt) <= 0) {
      this.replay();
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
    if (this.mode === 'play' && !this.editing) {
      this.scan(this.charge >= 0 ? 9 : 3);
      this.dareStep(rdt);
    }
    if (this.mode === 'play' && !this.ui.open) this.luckStep(rdt);
    this.fx.update(rdt, dt);
    this.camera(dt, rdt);
    this.feedback(rdt);
    this.after(rdt);
  }
  /** where a named thing is, as a point worth looking at */
  targetAt(s) {
    const o = this.world.hl.get(s),
      me = this.me,
      p = V();
    if (!o) return null;
    if (o.follow) return p.copy(o.follow.position).add(V(0, 1.6, 0));
    if (!o.children.length) return p.copy(me.a.pos).add(V(Math.sin(this.yaw) * 1.6, 0.03, Math.cos(this.yaw) * 1.6));
    let bd = 1e9;
    for (const g of o.children) {
      const c = g.position.clone();
      c.y = Math.min(c.y, me.a.pos.y + 2.2);
      const d = c.distanceTo(me.a.pos);
      if (d < bd) {
        bd = d;
        p.copy(c);
      }
    }
    return p;
  }
  /** the next thing a new player should do. It stays on screen until they have done it. */
  guide() {
    const me = this.me,
      c = this.call,
      first = this.cf.dares[0]?.[2].hits[0];
    if (this.mode !== 'play' || this.match || this.cine) return null;
    if (!me.data) {
      if (!this.world.disp) return null;
      const D = this.world.disp.position;
      return this.nearDisp()
        ? { t: '<kbd>E</kbd> Put your coin in' }
        : { t: '<kbd>W A S D</kbd> Run to the ball machine', at: V(D.x, D.y + 1.55, D.z), n: 'Ball machine' };
    }
    if (this.run || !this.tut || !first) return null;
    const n = this.surf(first).label;
    if (this.tut === 1) {
      if (me.st === 'fly')
        return me.judge?.events.length
          ? {
              t:
                this.ringAt && Math.hypot(this.ringAt.x - me.a.pos.x, this.ringAt.z - me.a.pos.z) > 0.8
                  ? '<kbd>W A S D</kbd> Run to the orange ring'
                  : 'Tap <kbd>Space</kbd> as it reaches you',
            }
          : null;
      if (me.st !== 'hand') return null;
      return this.charge >= 0
        ? { t: 'Let go of <kbd>Space</kbd> in the green' }
        : { t: `Aim at ${n} and hold <kbd>Space</kbd>`, at: this.targetAt(first), n };
    }
    if (this.editing)
      return c && (c.hits.length || c.into)
        ? { t: "<kbd>C</kbd> That's the shot" }
        : { t: `Point at ${n} and tap <kbd>Space</kbd>`, at: this.targetAt(first), n };
    if (!c) return me.st === 'hand' ? { t: '<kbd>C</kbd> Call your shot' } : null;
    return me.st === 'hand' ? { t: 'Said it. Now do it' } : null;
  }
  feedback(dt) {
    if (this.sneak && (this.sneak.done || this.mode !== 'play')) {
      this.ui.meter(null);
      this.world.setDots([]);
      this.ui.labels([]);
      this.ui.arrow(null);
      this.ui.task('');
      return;
    }
    const me = this.me,
      w = this.world,
      ui = this.ui,
      m = this.match,
      P = this.R,
      lab = [];
    const play = this.mode === 'play';
    // aim arc: how much you can see depends on how well you know the ball
    if (this.charge > 0.03 && play) {
      const h = this.handFrom(me, this.back),
        q = this.aim || this.aimPoint(),
        v = this.speed(),
        d = aimAt(h, q.p, v, this.lob || this.back),
        b = launch(h, d, v, me.spec(), this.phys.now, this.spin * 55),
        L = level(me.data.bond),
        max = [1, 1, 2, 3, 5][L],
        tail = [9, 26, 26, 30, 70][L];
      let n = 0,
        left = -1,
        last = null;
      const path = [];
      simulate(
        this.phys,
        b,
        3.2,
        (e) => {
          if (e.v > 0.5 && !(last && last.s === e.s && e.t - last.t < 0.05)) {
            last = e;
            n++;
            path.push([e.x + e.n[0] * 0.03, e.y + e.n[1] * 0.03, e.z + e.n[2] * 0.03, 1]);
            if (n >= max) left = tail;
          }
        },
        (s, i) => {
          if (i % 6 === 0) {
            path.push([s.x, s.y, s.z]);
            if (left >= 0 && --left < 0) return false;
          }
          if (this.back && i > 40) return false;
        },
      );
      w.setDots(path, '#ffffff');
    } else w.setDots([]);
    ui.meter(
      play && me.st === 'hand' && !me.pend && me.data && (!m || m.cur === me) && !this.dare
        ? {
            on: this.charge >= 0,
            p: this.pw,
            z: this.zone,
            line: this.hadLine,
            spin: this.spin,
            called: !!me.call,
            tgt: this.onTarget,
          }
        : null,
    );
    if (this.flash && (this.flash.t -= dt) <= 0) this.flash = null;
    ui.run(this.run, this.streak);
    if (!m) {
      const sp = (this.run && this.call && this.spot) || this.found?.spot;
      w.x.visible = !!sp;
      if (sp?.x !== undefined) w.x.position.set(sp.x, sp.y + 0.015, sp.z);
    }
    // where to be
    let ring = null;
    if (play && me.st === 'fly' && me.sim && !me.judge?.call.sac) {
      const ok = (q) => q.vy < 2.5 && q.y - me.a.pos.y < 1.62;
      ring =
        meet(this.phys, me.sim, me.a.pos, { judge: me.judge, speed: 4.4, react: 0.04, T: 3.6, ok }) ||
        meet(this.phys, me.sim, me.a.pos, { judge: me.judge, speed: 30, react: 0, T: 3.6, ok });
    }
    if (ring) {
      const g = this.phys.ground(ring.x, ring.y, ring.z, this.phys.now, 'crew'),
        k = 0.32 + Math.min(1.6, ring.t * 0.85);
      w.ring.visible = w.pin.visible = true;
      w.ring.position.set(ring.x, g + 0.02, ring.z);
      w.ring.scale.setScalar(k);
      w.pin.position.set(ring.x, g + 0.02, ring.z);
    } else w.ring.visible = w.pin.visible = false;
    this.ringAt = ring;
    const cd = me.sim ? this.catchDist(me) : 9;
    w.halo2(
      play && me.st === 'fly' && me.judge?.ready && me.sim && !me.judge.call.into && !me.judge.call.sac ? me.sim : null,
      cd,
      this.catchChance(cd),
    );
    const on = play && (me.st === 'fly' || (me.st === 'loose' && Math.hypot(me.sim.vx, me.sim.vy, me.sim.vz) > 2));
    w.pushTrail(me.ball.position, on, me.data?.col[0], me.ball.scale.x);
    // targets
    const hl = {},
      q = play && this.editing ? this.aimPoint() : null;
    this.hover = q && this.surf(q.s).call ? q.s : null;
    const c = this.call;
    if (c) {
      c.hits.forEach((s, i) => {
        const done =
          me.judge && me.st === 'fly' && m?.cur !== this.juno && m?.cur !== this.teo
            ? me.judge.i > i
            : m && !m.pl?.human && m.cur.judge && m.cur.st === 'fly' && m.cur.judge.i > i;
        hl[s] = done ? '#23d17a' : '#ff5a1f';
      });
      if (c.into) hl[c.into] = '#ffd23f';
    }
    if (this.hover) {
      hl[this.hover] = '#ffffff';
    }
    if (this.flash) hl[this.flash.s] = '#ffffff';
    w.highlight(hl);
    if (q) lab.push({ t: this.hover ? this.surf(this.hover).label : 'nothing to call here', x: 0.5, y: 0.5 + 0.045 });
    if (c && !this.editing)
      c.hits.forEach((s, i) => {
        const o = w.hl.get(s);
        if (!o) return;
        const p = this.targetAt(s),
          u = P.project(p);
        if (u.z > 0)
          lab.push({
            t: String(i + 1),
            x: u.x + i * 0.004,
            y: u.y - (c.hits.indexOf(s) !== i ? 0.05 : 0),
            c: 'n' + (hl[s] === '#23d17a' ? ' done' : ''),
          });
      });
    ui.call(this.editing || (c && play) ? c : null, this.phys.surf, {
      edit: this.editing,
      match: !!m,
      who: m && !m.pl?.human ? m.cur.name + ':' : this.run ? 'Dare:' : '',
      done: me.st === 'fly' && me.judge && me.call && me.judge.ready,
    });
    // off-screen ball
    let ar = null;
    const bs =
      m && !m.pl?.human && m.cur.st === 'fly' ? m.cur.ball : me.st !== 'hand' && me.st !== 'none' ? me.ball : null;
    if (play && bs) {
      const u = P.project(bs.position);
      if (u.z < 0 || u.x < 0.02 || u.x > 0.98 || u.y < 0.02 || u.y > 0.98) {
        let x = (u.x - 0.5) * u.z,
          y = (u.y - 0.5) * u.z;
        const a = Math.atan2(y * innerHeight, x * innerWidth);
        ar = { x: 0.5 + Math.cos(a) * 0.4, y: 0.5 + Math.sin(a) * 0.38, a };
      }
    }
    const gd = this.guide();
    ui.task(gd ? gd.t : '');
    let to = gd?.at ? { p: gd.at, n: gd.n } : null;
    if (!to && c && !this.editing && play && me.st === 'hand' && (!m || m.pl?.human)) {
      const s = c.hits[0] || c.into,
        p = s && this.targetAt(s);
      if (p && this.world.hl.get(s).children.length) to = { p, n: this.surf(s).label, off: 1 };
    }
    if (to && !ar) {
      const u = P.project(to.p),
        out = u.z < 0 || u.x < 0.04 || u.x > 0.96 || u.y < 0.04 || u.y > 0.96;
      if (out) {
        const x = (u.x - 0.5) * u.z,
          y = (u.y - 0.5) * u.z,
          a = Math.atan2(y * innerHeight * 0.4, x * innerWidth);
        ar = { x: 0.5 + Math.cos(a) * 0.4, y: 0.5 + Math.sin(a) * 0.34, a };
        lab.push({ t: to.n, x: clamp(ar.x, 0.1, 0.9), y: ar.y + 0.055, c: 'way' });
      } else if (!to.off) lab.push({ t: to.n, x: u.x, y: u.y - 0.03 + Math.sin(this.t * 5) * 0.006, c: 'way on' });
    }
    if (this.found && play && !this.editing && me.st === 'hand' && this.charge < 0) {
      const S = this.found,
        on = this.taken,
        q = on ? S.spot : S.k.a.pos,
        u = P.project(V(q.x, q.y + (on ? 0.25 : 2.05), q.z));
      if (u.z > 0 && u.x > 0.02 && u.x < 0.98 && !(on && Math.hypot(me.a.pos.x - q.x, me.a.pos.z - q.z) < 1.3))
        lab.push({
          t: on ? 'Throw from here' : `${S.k.name} found a shot`,
          x: u.x,
          y: clamp(u.y, 0.06, 0.94),
          c: 'way on',
        });
    }
    ui.arrow(ar);
    ui.labels(lab);
    if (me.st === 'sea') {
      this.seaT -= dt;
      const s = me.sim;
      if (!this.bird?.got) this.cf.drift(s, dt, this.seaT, this.seaL ?? 0);
      if (!(this.bird?.got && !this.bird.off))
        me.ball.position.set(s.x, this.phys.seaY + 0.012 + Math.sin(this.t * 2) * 0.02, s.z);
      const d = Math.hypot(s.x - me.a.pos.x, s.z - me.a.pos.z);
      this.canGrab = !this.bird?.got && d < this.cf.grab[0] && me.a.pos.y < this.cf.grab[1];
      if (!this.bird)
        ui.chase(
          this.canGrab
            ? `<kbd>E</kbd> Lie down and grab ${esc(me.data.name)}`
            : `${esc(me.data.name)} is in ${this.cf.sea}! ${d < 26 && (this.cf.reach?.(s) ?? true) ? this.cf.dash : 'Hope for a miracle'} ${Math.max(0, Math.ceil(this.seaT))}`,
        );
      if (this.seaT <= 0 && me.st === 'sea') this.gone(me, 'sea');
    } else if (play && !this.sneak) {
      const s = me.sim;
      ui.chase(
        me.st === 'loose' && s && this.cf.danger(s)
          ? `${esc(me.data?.name || 'It')} is heading for ${this.cf.sea}. Run!`
          : '',
      );
    }
    if (this.sneak && !this.editing) {
      this.sneak.hud?.();
      return;
    }
    this.near = null;
    if (!m && play)
      for (const k of [this.juno, this.teo])
        if (
          k.a.pos.distanceTo(me.a.pos) < (this.found?.k === k ? 3.2 : 2.4) &&
          !(this.near && this.near === this.found?.k)
        )
          this.near = k;
    const h = [];
    if (play && !this.editing) {
      if (m && m.cur !== me) h.push(`${esc(m.cur.name)}'s turn. Watch this`);
      else if (this.nearDisp() && !m && me.st !== 'fly')
        h.push(`<kbd>E</kbd>${this.save.coins > 0 ? 'Get a ball (1 coin)' : 'Ball machine (needs a coin)'}`);
      else if (this.near && me.data && me.st === 'hand' && this.charge < 0 && !this.run)
        h.push(
          this.found?.k === this.near && !this.taken
            ? `<kbd>E</kbd>Try ${this.near.name}'s shot`
            : `<kbd>E</kbd>Play ${this.near.name} for letters`,
        );
      if (me.st === 'hand' && me.data && !(m && m.cur !== me)) {
        if (this.charge >= 0)
          h.push(
            this.hadLine ? 'Let go in the <b class="g">green</b>' : 'No line. Move your aim',
            '<kbd>F</kbd>Behind the back',
            '<kbd>X</kbd>Cancel',
          );
        else
          h.push(
            '<kbd>Space</kbd>Hold to wind up',
            ...(m && m.phase === 'copy'
              ? []
              : m
                ? [`<kbd>C</kbd>${this.call ? 'Change the call' : 'Call a shot'}`]
                : this.run
                  ? ['<kbd>G</kbd>Stop the run']
                  : ['<kbd>G</kbd>Dare me', `<kbd>C</kbd>${this.call ? 'Change the call' : 'Call a shot'}`]),
            ...(this.save.balls.filter((b) => b.state === 'pocket').length > 1 ? ['<kbd>B</kbd>Switch ball'] : []),
            `<kbd>X</kbd>${this.lob ? 'High arc' : 'Flat arc'}`,
            '<kbd>J</kbd>The bag',
          );
      } else if (me.st === 'fly') h.push('<kbd>Space</kbd>Catch', '<kbd>Q</kbd>Spin', '<kbd>Shift</kbd>Jump');
      else if (me.st === 'loose' && !me.tossed) h.push('<kbd>R</kbd>Ask for it back');
    }
    ui.hint(h.map((x) => `<div>${x}</div>`).join(''));
    ui.ball(me.data, `${this.save.coins} coin${this.save.coins === 1 ? '' : 's'}`);
    const cam = P.cam,
      rt = V(1, 0, 0).applyQuaternion(cam.quaternion),
      sp = (p) => {
        const d = V(...p).sub(cam.position),
          l = d.length();
        return [l, d.dot(rt) / l];
      };
    const [bd, bp] = sp(this.cf.tunes);
    Snd.boombox(0.42 / (1 + bd * 0.34), bp * 0.8);
    const loud = w.loudest?.(cam.position);
    if (loud) {
      const [d, p] = sp([loud.x, 1.2, loud.z]);
      Snd.engine(d, p);
    } else Snd.engine(99, 0);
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
for (const o of [Loop, Luck, Scouts]) Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(o));
