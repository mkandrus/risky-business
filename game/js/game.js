// The game itself: setting up a place, the kids' bodies, throwing, input and the frame loop. The rest is mixed in at the bottom.
import { THREE, G as GU } from './render.js';
import { Physics } from './physics.js';
import { Sim } from './sim/sim.js';
import { BALL, BF } from './sim/state.js';
import { BTN, pack } from './sim/input.js';
import { combine } from './sim/stats.js';
import { catchBall, handOf } from './sim/throw.js';
import { holding } from './sim/mover.js';
import { HANG } from './sim/holds.js';
import { Gates } from './gates.js';
import { LocalSession } from './session.js';
import { T } from './tuning.js';
import { stepAside } from './camrig.js';
import { newActor } from './anim/pick.js';
import { CAST, personOf, others, standIn } from './cast/index.js';
import { see } from './cast/mine.js';
import { use, become } from './net/cast.js';
use(CAST); // here, so that nobody can make a Game without it
import { BallMesh, rollBall, specOf } from './ball.js';
import { World } from './world.js';
import { Judge } from './shots.js';
import * as Snd from './audio.js';
import { Chapel } from './chapel.js';
import { Scouts } from './scouts.js';
import { Loop, newCall } from './loop.js';
import { Players } from './players.js';
import { Tapes } from './tapes.js';
import { FX } from './fx.js';
import { PLACES, nameOf, sameAs } from './places.js';
import { Luck } from './luck.js';
import { clamp, lerp, damp, smooth } from './util.js';
import { Catching } from './catching.js';
import { Machine } from './machine.js';
import { Match } from './match.js';
import { Lending } from './lending.js';
import { useOf, withLoan } from './sim/loan.js';
import { Camera } from './camera.js';
import { Hud } from './hud.js';
import { Story } from './story.js';
import { Bouncing } from './bouncing.js';
import { Relics } from './relics.js';
import { Search } from './search.js';
import { Marks } from './marks.js';
import { NetTool } from './net-tool.js';
import { Drains } from './drains.js';
import { Traffic } from './traffic.js';
import { Passport } from './passport.js';
import { makeRoom } from './saves.js';
import { DT } from './physics.js';
import { ThrowFX } from './throwfx/index.js';
import { Dogs } from './dogs/index.js';
import { after as dogAfter } from './sim/dogs.js';
import { Locals } from './locals.js';
import { Onboard, Transit } from './transit/onboard.js';
import { Stranger } from './transit/stranger.js';
import { rulesOf } from './modes.js';
import { within } from './fares.js';
import { Terminal } from './transit/terminal.js';
import { AdventureModes } from './adventure/modes.js';
import { Points } from './adventure/points.js';
import { AdventureSecrets } from './adventure/secrets.js';
import { AdventureUI } from './adventure/ui.js';
import { AdventureMarkers } from './adventure/markers.js';
import { pendingLevel } from './balls/perks.js';
import { F } from './net/friends.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const fallOf = (b) => T.ball.gravity * b.grav; // how hard gravity pulls on this ball
const MODES = ['none', 'hand', 'fly', 'loose', 'held', 'mouth'];
/**
 * One person as the rules and the drawing see them. Where they are and what their ball does belongs to the simulation (sim/):
 * st, sim and pend are windows onto it, and a.pos is where to DRAW them, smoothed between ticks.
 */
class Kid {
  constructor(game, id, name, data, human, who) {
    Object.assign(this, {
      game,
      id,
      name,
      human,
      data,
      who,
      slot: SLOTS.indexOf(id),
      letters: 0,
      put: { x: NaN, y: NaN, z: NaN, yaw: NaN },
      judge: null,
      did: {},
      acc: 0,
      tt: 0,
      jy: 0,
      goal: null,
      plan: null,
      wait: 0,
    });
    this.bodies = new Map();
    this.a = this.bodyOf(this.who);
    game.R.scene.add(this.a.root);
    this.ball = new BallMesh(game.R, data);
    game.R.scene.add(this.ball);
    game.sim.join(this.slot, 0, 0, 0);
    become(game.sim, this.slot, who.id);
    if (data) game.sim.give(this.slot, this.spec());
    else this.ball.visible = false;
  }
  /** this person's body, built once and kept. A stand-in borrows one of the old three (cast/) */
  bodyOf(who) {
    if (!this.bodies.has(who)) {
      // three at most: the one on show and a neighbour on each side
      for (const [q, a] of this.bodies)
        if (this.bodies.size > 2 && a !== this.a) {
          this.bodies.delete(q);
          a.root.traverse((o) => (o.geometry?.dispose(), o.skeleton?.dispose()));
          a.face_?.tex.dispose();
        }
      const a = newActor(this.game.crew[standIn(who)], standIn(who), this.game.phys, who);
      this.game.lit?.(a.root);
      this.bodies.set(who, a);
    }
    return this.bodies.get(who);
  }
  /** become somebody else on the spot: body, numbers and move. Empties the meter */
  be(who) {
    if (who === this.who) return;
    const was = this.a,
      a = (this.a = this.bodyOf(who));
    this.who = who;
    become(this.game.sim, this.slot, who.id);
    if (!this.human) this.name = this.game.surf(this.id).label = who.name;
    a.pos.copy(was.pos);
    a.vel.set(0, 0, 0);
    Object.assign(a, { yaw: was.yaw, face: was.yaw, gy: was.gy, hold: was.hold, look: was.look });
    a.root.visible = was.root.visible;
    was.root.parent?.add(a.root);
    was.root.removeFromParent();
  }
  get p() {
    return this.game.sim.players[this.slot];
  }
  get b() {
    return this.game.sim.balls[this.slot];
  }
  /** what the ball is doing: none, hand, fly, loose, mouth (a dog has it), sea. Setting it is for offline play only */
  get st() {
    const m = this.b.mode;
    return m === BALL.HELD ? this.ext : MODES[m];
  }
  set st(v) {
    const m = MODES.indexOf(v);
    this.ext = v;
    this.b.mode = m < 0 || (this.gift && v === 'loose') ? BALL.HELD : m;
  }
  /** not here at all: nobody sees them, bumps into them or asks them anything (transit/) */
  leave() {
    this.out = true;
    this.game.sim.leave(this.slot);
    this.a.root.visible = this.ball.visible = false;
    this.a.pos.set(0, -60, 0);
  }
  /** a gift is a ball brought back by something: it flies by itself, outside the physics */
  get gift() {
    return this._gift;
  }
  set gift(v) {
    this._gift = v;
    if (v) {
      this.ext = 'loose';
      this.b.mode = BALL.HELD;
    }
  }
  /** the ball in flight, or null while it is in a hand or gone */
  get sim() {
    const m = this.b.mode;
    return m === BALL.HAND || m === BALL.NONE ? null : this.b;
  }
  set sim(v) {
    if (v && v !== this.b) for (const k in v) if (k in BF && k !== 'mode') this.b[k] = +v[k];
  }
  /** a ball that has come to rest is taken out of the simulation, or your hands would close on it by themselves. on: false wakes it */
  lay(on = true) {
    this.ext = 'loose';
    this.b.mode = on ? BALL.HELD : BALL.LOOSE;
  }
  /** the arm is already swinging, the ball has not left yet */
  get pend() {
    return this._pend || (this.p.thr > 0 ? this.p : null);
  }
  set pend(v) {
    this._pend = v;
  }
  equip(d) {
    if (d && !d.thumb && this.game.thumb) d.thumb = this.game.thumb(d);
    this.data = d;
    this.gift = null;
    this.pend = null;
    this.tossed = false;
    this.ball.dress(d);
    this.ball.visible = true;
    this.game.sim.give(this.slot, this.own());
    this.ball.scale.setScalar(this.b.r);
  }
  /** this ball in these hands, with what is lent on top (sim/loan.js) */
  spec() {
    return withLoan(this.p, this.b, this.own());
  }
  own() {
    // r is in metres. The rest is 1 for an ordinary ball. kind and lvl: its ability, see sim/abilities.js
    const s = specOf(this.data);
    return combine(this.p, { ...s, r: s.r * T.ball.size, skip: this.id });
  }
}
const SLOTS = ['you', 'juno', 'teo'];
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
      hold: false,
      pulse: 0,
      back: false,
      hint0: 0,
      stepT: 0,
      combo: 0,
    });
    const cf = (this.cf = PLACES[place.name]);
    this.phys = new Physics(place, cf);
    this.phys.now = 0;
    const p = this.phys,
      me = personOf(save.who),
      [a, b] = others(me.id);
    for (const [id, n] of [
      ['juno', a.name],
      ['teo', b.name],
      ['you', 'you'],
    ])
      p.surf[id] = { label: n, mat: 'body', call: false, risk: 2 };
    this.world = new World(R, place, p, props, save);
    this.movers = this.world.poses;
    if (cf.city) this.transit = new Onboard(this);
    this.locals = new Locals(this);
    this.sim = new Sim(p, { ids: SLOTS, clamp: cf.walk, respawn: cf.respawn, floorY: Math.max(-14, cf.seaY - 2) });
    this.session = new LocalSession(this.sim, 0);
    this.session.on((e, sure) => this.happened(e, sure));
    // people in the street bring their own ball, if their file says which
    const ballOf = (q, seed) => ({ ...rollBall(q.ball?.seed ?? seed, 'Chile'), ...q.ball, bond: 200 });
    this.you = new Kid(
      this,
      'you',
      'You',
      save.balls.find((b) => b.state === 'pocket' && b.id === save.cur) ||
        save.balls.find((b) => b.state === 'pocket') ||
        null,
      true,
      me,
    );
    this.juno = new Kid(this, 'juno', a.name, ballOf(a, 77), false, a);
    this.teo = new Kid(this, 'teo', b.name, ballOf(b, 12), false, b);
    this.kids = [this.you, this.juno, this.teo];
    ui.crew = () => [this.juno.name, this.teo.name];
    this.me = this.you;
    this.pose = true;
    const at = (k, x, z, y) => {
      k.a.pos.set(x, 0, z);
      k.a.yaw = k.a.face = y;
      k.home = { x, z };
      this.place1(k);
    };
    at(this.you, ...cf.start[0]);
    at(this.juno, ...cf.start[1]);
    at(this.teo, ...cf.start[2]);
    this.juno.skill = 0.01;
    this.teo.skill = 0.016;
    this.fx = new FX(R, R.scene);
    this.fx.floor = (x, y, z) => this.phys.ground(x, y, z, 0, 'crew');
    this.cp = V(0, 1.4, 8);
    this.ct = V(0, 1.4, 0);
    R.sun.target.position.set(0, 0, 0);
    if (place.name === 'chapel') this.sneak = new Chapel(this);
    this.setMachine();
    this.tfx = new ThrowFX(this);
    this.dogs = new Dogs(this);
    this.transit?.begin();
    if (place.name === 'airport') this.terminal = new Terminal(this);
    this.advMarkers = new AdventureMarkers(this);
    this.advSyncBoss?.(false);
  }
  /** before their very first landed shot, a ball somebody misses is thrown back to them. Never after that: `tut` alone goes on until a called shot */
  get learning() {
    return this.tut === 1 && !this.save.stats.landed;
  }
  /** where you are, whatever the season: the snow house and Tandrus Day are one place to a ball. The entry itself: this.place.name */
  get placeId() {
    return sameAs(this.place.name);
  }
  /** what holds in this way to play: modes.js */
  get rules() {
    return rulesOf(this);
  }
  coins(n = 0) {
    if (n > 0 && !this.rules.coins) n = 0;
    this.save.coins = Math.max(0, this.save.coins + n);
    if (n) this.persist();
    return this.save.coins;
  }
  /** what something you did is worth. Pays it, and says so: '+2 coins', or '' where nothing is paid */
  pay(n) {
    if (!n || !this.rules.coins) return '';
    const was = this.save.coins;
    this.coins(n);
    const id = this.rules.fares && within(this.save, was);
    if (id)
      setTimeout(
        () =>
          this.ui.say(
            this.voices()[0]?.name || 'Kieran',
            `You could pay for ${nameOf(id)} now. It is under Places.`,
            5,
          ),
        4200,
      );
    return `+${n} coin${n > 1 ? 's' : ''}`;
  }
  persist() {
    if (this.save.free || !this.you.data?.house) this.save.cur = this.you.data?.id ?? null;
    // writing every ball and its picture takes a moment, so wait until the catch is over (see flush in main.js)
    clearTimeout(this.saveT);
    this.saveT = setTimeout(() => this.flush(), 900);
  }
  /** this save is erased: nothing that waits is written any more */
  unsave() {
    clearTimeout(this.saveT);
    this.saveT = 0;
    this.keep = null;
  }
  flush() {
    if (!this.saveT) return;
    clearTimeout(this.saveT);
    this.saveT = 0;
    try {
      /* the browser only gives a game so much room. When it is full, the oldest things go first, and you are told if it was a ball */
      for (let i = 0; i < 200 && this.keep?.(this.save) === false; i++) {
        const o = makeRoom(this.save);
        if (!o) break;
        if (o.ball) this.forgotten(o.ball);
      }
    } catch (e) {
      console.warn('could not save', e);
    }
  }
  /** what somebody looks like, for the close-up when they throw */
  lookOf(k) {
    return k?.who?.look || null;
  }
  surf(s) {
    return this.phys.surf[s] || { label: 'something' };
  }

  // ---------- throwing ----------
  handFrom(k, back) {
    const { x, y, z } = k.a.pos;
    return handOf({ x, y, z, tall: k.p.tall }, k.a.yaw, back);
  }
  release(k, back = false) {
    k.done = false;
    if (k.st !== 'fly') {
      // set going by the rules rather than by a hand in the simulation
      k.st = 'fly';
      k.b.tt = k.b.n = k.b.tossed = k.b.spun = k.b.wet = 0;
    }
    k.a.hold = 0;
    k.a.two = false;
    k.tossed = false;
    k.catchCd = 0;
    k.sacT = 0;
    k.did = { back, spin: false, jump: false };
    k.judge = new Judge(k.call || newCall(), this.twiceKills);
    if (!this.net) {
      this.riskThrow(k);
      this.howThrown(k);
      this.advSecretThrow?.(k);
    }
    k.from = { x: k.a.pos.x, y: k.a.pos.y, z: k.a.pos.z, sim: { ...k.sim }, log: [], use: useOf(k.p, k.b) };
    if (!this.net)
      k.from.pose = this.phys.movers
        .filter((m) => !m.crew)
        .map((m) => ({ m, at: m.pose(this.phys.now) && { ...m.pose(this.phys.now) } })); // where the bus was
    if (k.human && !this.net) {
      const { aimx: x, aimy: y, aimz: z, lob } = k.p,
        marks = {};
      for (const n of ['kn', 'k0', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'k8']) marks[n] = k.b[n];
      k.from.how = { aim: { x, y, z }, power: k.b.pow, lob: lob || back ? 1 : 0, back: back ? 1 : 0, marks };
    } else if (!this.net && k.shot?.aim) {
      const { aim, power, lob } = k.shot;
      k.from.how = { aim, power, lob: lob || back ? 1 : 0, back: back ? 1 : 0, marks: {} };
    }
    k.tt = 0;
    k.far = 0;
    k.stuck = 0;
    k.steps = new Set();
    k.off = V(k.a.hand.x - k.sim.x, k.a.hand.y - k.sim.y, k.a.hand.z - k.sim.z);
    if (k.off.length() > 1.1) k.off.set(0, 0, 0);
    k.offT = back ? 0.13 : 0.085;
    k.ball.position.copy(k.a.hand);
    Snd.sfx.throw(clamp(Math.hypot(k.sim.vx, k.sim.vy, k.sim.vz) / 17));
    if (!this.net) this.advModeThrown?.(k);
    if (k === this.me) {
      this.rec.length = 0;
      this.recK = k;
    } else if (this.match?.cur === k) {
      this.rec.length = 0;
      this.recK = k;
    }
  }
  /** bouncing twice on the ground in a row ends the line, unless it was called: in every challenge for points */
  get twiceKills() {
    return !!this._adv && this._adv.kind !== 'boss';
  }
  /** how far something is from your ears, and on which side: [metres, -1 left .. 1 right] */
  earshot(p) {
    const cam = this.R.cam,
      d = V(p.x, p.y, p.z).sub(cam.position),
      dist = d.length();
    return [dist, d.normalize().dot(V(1, 0, 0).applyQuaternion(cam.quaternion))];
  }
  onHit(k, e) {
    this.locals.hit(k, e);
    const [dist, pan] = this.earshot(e);
    Snd.bounce(e.tone, e.v, k.sim.r, dist, pan, !!this.net && k !== this.me);
    if (e.v > 0.8) k.ball.squash(e.n, clamp(e.v * 0.022, 0, 0.34));
    if (e.v > 1.6 && !e.m) this.world.mark(e, k.data.col[0], k.sim.r);
    if (e.s === 'bell' && e.v > 1) {
      this.world.ringBell(e.v * 0.22);
    }
    if (e.s === 'steps' || e.s === 'stairs') (k.steps ||= new Set()).add(Math.round(e.z * 3));
    this.place.hit?.(e, this.world);
    const r = k.judge?.feed(e);
    if (!this.net) {
      this.storyHit(k, e);
      this.bounceHit(k, e);
      this.transit?.touched(k, e);
      this.advSecretHit?.(k, e);
    } else if (e?.s === 'adv_snowhouse_icicle') {
      this.world?.adventureProps?.onHit(e, this.world);
      if (k === this.me) this.triggerIcicle?.();
    }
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
  }
  stepBall(k, dt) {
    if (this.net) return this.net.drawBall(k, dt);
    if (k.st === 'hand') {
      k.ball.position.copy(k.a.hand);
      k.ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), dt * 0.5));
      return;
    }
    if (!k.sim || k.st === 'none' || k.st === 'sea') return;
    if (k.gift) return this.giftStep(k, dt);
    if (k.st === 'mouth') {
      // a dog has it and brings it back (sim/dogs.js). dogs.update() draws it there
      k.stuck = 0;
      k.look = k.rest = null; // found, though not by you
      k.tossed = true;
      k.ball.position.set(k.b.x, k.b.y, k.b.z);
      return;
    }
    if (k.rest && this.searching(k)) return void this.lookStep(k, dt);
    if (k.st === 'dribble') return this.bounceBall(k, dt);
    k.tt += dt;
    const s = k.sim,
      v = this.session.view(k.slot);
    k.ball.position.set(v.bx, v.by, v.bz);
    if (k.crushed) return this.crush(k);
    if ((k.fell || this.drainCheck(k)) && this.drainFall(k)) return;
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
    if (s.wet) {
      if (!this.cf.land?.(s)) return this.splash(k);
      // wet, but under the town: it slipped through the ground, and that is our fault
      if (k.st === 'fly') this.result(k, false, 'dropped');
      k.st = 'loose';
      return this.toss(k);
    }
    if (k.st === 'fly' && k.judge) {
      if (!this.net && k.human) this.advSecretStep?.(k);
      const bin = this.place.col.find(
        (q) =>
          q.t === 'cup' &&
          Math.hypot(s.x - q.c[0], s.z - q.c[2]) < q.r &&
          s.y < q.c[1] + q.h - 0.05 &&
          s.y > q.c[1] - q.h,
      );
      if (bin && sp < 2.5) {
        if (!this.net && k.human) this.advSecretCup?.(k, bin.s);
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
      if (k.human && !k.tossed && this.isOver(s, sp, k.stuck))
        return this.gone(k, cf.ride.road && s.x < -9.2 && s.y < 2 ? 'road' : 'over');
      if (
        k.human &&
        !k.tossed &&
        !(k.stuck < 5 && dogAfter(this.sim, k.slot)) &&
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
    if (rd && Math.abs(s[rd[2]]) > rd[3] && (!rd[4] || rd[4](s))) return this.gone(k, k.lastS);
  }
  /** thrown clean out of town: past its edge, or lying still where nobody can walk. Falling out through the ground is never the thrower's fault */
  isOver(s, sp, t) {
    const cf = this.cf;
    if (!cf.over || this.sneak || s.y < cf.seaY) return false;
    if (Math.abs(s.x) > cf.bounds[0] || Math.abs(s.z) > cf.bounds[1]) return true;
    if (sp > 0.7 || t < 1.2) return false;
    const q = { x: s.x, y: s.y, z: s.z };
    cf.walk?.(q);
    return Math.hypot(q.x - s.x, q.z - s.z) > 1;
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
    s.vy = (g.y + 1.2 - s.y) / T + 0.5 * fallOf(s) * T;
    s.wx = s.wy = s.wz = 0;
    s.tossed = 1;
    k.stuck = near ? 0.2 : 0;
    k.lastS = null;
    k.tossed = true;
    Snd.sfx.throw(0.3);
    if (k.human && !near) this.ui.say(this.cf.help[0] || this.juno.name, this.cf.help[1], 2.6);
  }
  // ---------- bodies ----------
  /** rules code may simply write a.pos to put somebody somewhere. Notice, and tell the simulation */
  place1(k) {
    if (k.out) return;
    const a = k.a.pos,
      q = k.put,
      p = k.p;
    if (a.x !== q.x || a.y !== q.y || a.z !== q.z) {
      Object.assign(p, { x: a.x, y: a.y, z: a.z, gy: a.y, vx: 0, vy: 0, vz: 0, mode: 0 });
      this.session.cut(k.slot);
    }
    if (k.a.yaw !== q.yaw) p.yaw = k.a.yaw;
  }
  /** after the simulation has moved: where to draw everybody */
  show1(k) {
    if (k.out) return;
    const v = this.session.view(k.slot),
      p = v.p,
      a = k.a,
      q = k.put;
    // hanging: the simulation has everybody's feet 1.56 m under the edge. Drawn, it is as far as their own arms reach, and the ball is put
    // away, because both hands are on the edge
    const hang = holding(p),
      goal = hang ? HANG - 0.9 * p.tall : 0;
    k.lift = Math.abs(goal - (k.lift || 0)) < 0.002 ? goal : damp(k.lift || 0, goal, 16, clamp(this.t - (k.liftT ?? this.t), 0, 0.1)); // prettier-ignore
    k.liftT = this.t;
    if (hang !== !!a.stowed) {
      a.stowed = hang;
      if (k.st === 'hand') k.ball.visible = !hang;
    }
    a.pos.set((q.x = v.x), (q.y = v.y + k.lift), (q.z = v.z));
    a.vel.set(p.vx, 0, p.vz);
    a.yaw = q.yaw = v.yaw;
    a.gy = p.gy;
    a.view = v;
    a.alpha = this.session.alpha;
    if (q.leaps !== v.leaps) a.an ? a.an.reset() : (a.init = 0); // feet and springs start afresh in the new place
    q.leaps = v.leaps;
  }
  /** what this person is doing right now, as the simulation wants it */
  inputOf(k) {
    if (k === this.me) return this.input || pack({ yaw: this.yaw });
    // the kids are steered by the velocity their thinking asks for
    const a = k.a,
      s = Math.sin(a.yaw),
      c = Math.cos(a.yaw),
      r = T.move.run,
      b = BTN.FACE | (k.jv > 0 ? BTN.JUMP : 0) | (k.hurry && k.st === 'fly' ? BTN.SPRINT : 0);
    k.jv = 0;
    // friends get out of the picture of somebody winding up
    const go =
      this.charge >= 0 && this.rig && !k.pend && k.st !== 'fly' && stepAside(a.pos, this.rig.own, this.me.a.pos);
    if (go) return pack({ b, yaw: a.yaw, mx: (go.z * s - go.x * c) * 0.55, mz: (go.x * s + go.z * c) * 0.55 });
    const i = { b, yaw: a.yaw, mx: (a.vel.z * s - a.vel.x * c) / r, mz: (a.vel.x * s + a.vel.z * c) / r },
      trick = this.tricks(k);
    return pack(trick ? { ...i, ...trick, b: trick.b | (trick.mx === undefined ? b : 0) } : i);
  }
  /** something happened in the simulation. sure: it cannot be taken back (always, offline) */
  happened(e, sure = true) {
    this.tfx.begin(e, sure);
    const k = this.kids[e.slot],
      f = this.fx;
    if (!k) return;
    const at = k.a.pos;
    if (e.type === 'sig' && see(this.save, k.who.sig)) this.persist();
    if (e.type === 'hit') this.onHit(k, e.e);
    else if (e.type === 'wind') this.windUp();
    else if (e.type === 'cancel') Snd.tension(-1);
    else if (e.type === 'release') this.letGo(k, e);
    else if (e.type === 'throw') {
      this.release(k, !!e.back);
      this.thrown(k);
    } else if (e.type === 'catch') {
      this.foundIt(k);
      this.caught(k, e);
    } else if (e.type === 'fumble') this.bobble(k, e);
    else if (e.type === 'whiff') k.a.whiff?.(e);
    else if (e.type === 'spun') {
      k.did.spin = true;
      Snd.sfx.throw(0.5);
      f.kick(0, 0, 0.8, 10, 0);
      f.pop(V(at.x, at.y + 2, at.z), 'Spun!', 'mint');
    } else if (e.type === 'jump' && k.human) {
      Snd.sfx.step(1);
      f.puff(at, V(0, 1, 0), 2, 0.25);
    } else if (e.type === 'land' && k.human && e.v > 3) {
      Snd.sfx.step(1);
      f.puff(at, V(0, 1, 0), 3, 0.3);
    }
  }
  /** a kid's hands close now. Offline only: the kids are not players */
  snatch(k) {
    const n = this.sim.events.length;
    catchBall(this.sim, k.p, k.b, this.catchDist(k));
    this.happened(this.sim.events.splice(n)[0]);
  }
  /** seconds spent winding up, or -1 */
  get charge() {
    return this.me?.p.wind ? this.me.p.windT : -1;
  }
  get pw() {
    const p = this.me.p;
    return p.wind || p.thr ? p.power : 0;
  }
  get turned() {
    return this.me.p.turned;
  }
  /** for people who are not in the simulation, like the guards */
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
    const g = this.phys.ground(p.x, p.y + 0.75, p.z, this.phys.now, 'feet');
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
    if (this.pull?.press(e.code)) return;
    const k = this.me,
      m = this.match,
      c = e.code;
    if (this.mode !== 'play' || this.cine) return;
    if (!this.editing && (F.party?.press(c) || this.gatePress(c))) return;
    if (this.net?.press(c)) return;
    if (this.advPress?.(c)) return;
    if (c === 'KeyE') {
      const R = this.rules;
      if ((R.story && this.relicUse()) || (R.search && (this.netCan() || this.drainUse()))) return;
    }
    if (this.transit?.press(c) || this.terminal?.press(c)) return;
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
      // online the rules don't know it yet (net/clean.js drops it)
      if (c === 'Digit7' && !this.net) q.exact = !q.exact;
      if (c === 'Backspace' || c === 'Mouse2') {
        if (q.into) q.into = null;
        else q.hits.pop();
      }
      if (c === 'KeyC' || c === 'Enter') this.toggleCall();
      return;
    }
    if (this.bounceWait(e)) return;
    /* Q while a ball is in your hand. A controller has it on L, together with behind the back */
    if (
      (c === 'KeyQ' && !this.keys.ShiftLeft && !this.keys.sprint) ||
      (c === 'KeyF' && this.charge < 0 && k.st !== 'fly')
    )
      this.bounceTap();
    if (c === 'Act') this.act();
    if (c === 'Mouse2' || c === 'KeyX') {
      if (this.charge >= 0) this.cancel();
      else this.lob = this.prefs().lob = !this.lob;
    }
    if (c === 'KeyC') {
      if (this.run) this.ui.say(this.teo.name, 'Press G to stop.', 2.6);
      else this.toggleCall();
    }
    if (c === 'KeyG') {
      if (this.advModeActive?.()) this.advModeCancel();
      else if (this.run) this.endRun();
      else this.startRun();
    }
    if (
      c === 'KeyL' &&
      !this.net &&
      this.rules.story &&
      this.you.data &&
      pendingLevel(this.you.data) > 0 &&
      k.st === 'hand' &&
      !m &&
      !this.run &&
      !this.advModeActive?.()
    )
      return this.openLevelUp(this.you.data);
    if (c === 'KeyF' && this.charge >= 0) this.back = !this.back;
    if (c === 'Space') this.leap(true);
    if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyV') this.hop(); // scripts only: a real Shift key sprints, see main.js
    if (c === 'Shoulder') {
      this.save.shoulder = this.save.shoulder === 'left' ? 'right' : 'left';
      this.persist();
    }
    if (c === 'KeyB') this.swapBall();
    // a tap shorter than one step of the game counts too
    if (c === 'KeyR' && this.rules.sigs) this.pulse |= BTN.SIG;
    if (c === 'KeyF' && this.charge < 0) this.pulse |= BTN.ABILITY;
    if (c === 'KeyR' && k.st === 'mouth') this.pulse |= BTN.RECALL;
    if (c === 'KeyT' && this.rec.length > 30 && k.st === 'hand' && !m) this.replay();
    if (c === 'KeyJ' || c === 'Tab') this.journal();
    if (c === 'KeyM') {
      Snd.setMute(!Snd.isMuted());
      this.ui.say('Sound', Snd.soundIs(), 1.4);
    }
    if (c === 'KeyE') {
      if (k.st === 'sea' && this.canGrab) {
        const d = k.data;
        this.seaT = 0;
        this.ui.chase('');
        k.st = 'hand';
        k.a.hold = 1;
        k.sim = null;
        this.closeCall(d, 'You reached into the water and got it', this.rescue(d, 12));
        this.luck = null;
        this.persist();
        Snd.sfx.splash(1, 0);
        Snd.sfx.land(8);
        this.ui.stamp('Got it', `${d.name} is safe`, 'yes', 1.6);
        return;
      }
      const r = this.near,
        offer = r && this.found?.k === r && !this.taken && !this.nearDisp(); // at the machine E is for the machine
      if (this.nearDisp() && !m && !offer) return this.buy();
      if (!m && !this.run && !this.advModeActive?.() && this.nearIcicle?.()) return this.triggerIcicle();
      if (!m && !this.run && !this.advModeActive?.() && this.nearStand?.()) return this.openStand();
      if (this.dogs.hand) return; // held, not pressed: loop.js sends it on
      /* a ball that got away: who saw it? Or, when it counts, somebody throws it back */
      if (k.st === 'loose') return this.searching(k) ? this.askWhere(k) : this.toss(k, this.inPlay(k.sim));
      if (
        !m &&
        !this.run &&
        !this.advModeActive?.() &&
        k.st === 'hand' &&
        !k.pend &&
        this.charge < 0 &&
        this.advInteract?.()
      )
        return;
      if (r && !m && k.data && k.st === 'hand' && !k.pend && this.charge < 0 && !this.run) {
        if (offer) this.scoutTake();
        else this.askMatch(r);
      }
    }
  }
  unpress(e) {
    if (e.code === 'Act') this.hold = false;
    if (e.code === 'Space') this.leap(false);
  }
  /** turn the view by mouse counts. how: 'mouse' (exactly what the hand did, nothing added), 'stick', 'touch' or 'keys' */
  turnCam(dx, dy, how = 'mouse') {
    if (this.pull?.turn(dx, dy)) return;
    this.lookT = 0;
    const L = T.look,
      aim = this.charge >= 0,
      v = L.mouse * this.aimSpeed() * (aim ? L.aim : 1) * (how !== 'mouse' && aim && this.onTarget ? L.friction : 1);
    this.yaw -= dx * v;
    this.pitch = clamp(this.pitch - dy * v * (L.invert ? -1 : 1), -1.1, 1.15);
    this.rig?.touched(Math.hypot(dx, dy) * v);
  }
  /** jump: held for a high one */
  leap(on) {
    this.keys.jump = on ? 1 : 0;
    if (on) this.pulse |= BTN.JUMP;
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
    if (this.net) this.net.frame();
    // a page is open: the street lives on, unless there is a throw, a match or a dare to come back to
    const idle =
      me.st !== 'fly' && me.st !== 'sea' && this.charge < 0 && !this.match && !this.run && !this.cine && !this.sneak;
    if (this.ui.open && this.mode === 'play' && idle && !this.net) this.keys = {};
    else if (this.ui.open && this.mode === 'play' && !this.net) {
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
      if (T.throwfx.slowmo && tow && d < 2.6) ts = lerp(0.42, 1, smooth(0.8, 2.7, d));
    }
    this.ts = damp(this.ts, ts, 14, rdt);
    if (this.editing) this.ts = 0;
    if (this.net) this.ts = 1; // online the world never waits
    if (this.fx.stop > 0) this.fx.stop -= rdt;
    const dt = rdt * (this.fx.stop > 0 && !this.net ? 0.02 : this.ts);
    this.R.u.uSlow.value = damp(this.R.u.uSlow.value, this.editing ? 0.55 : (1 - this.ts) * 0.7, 10, rdt);
    this.t += rdt;
    if (!(dt > 0)) w.update(0);
    if (this.sneak && this.mode === 'play' && !this.editing) this.sneak.frame(rdt);
    if (this.transit && !this.editing) this.transit.frame(dt);
    this.terminal?.frame(dt);
    if (this.mode === 'crank') this.crankStep(rdt);
    if (this.mode === 'meet') this.meetStep(rdt);
    const m = this.match;
    if (m?.wait > 0 && (m.wait -= rdt) <= 0 && m.next) {
      const f = m.next;
      m.next = null;
      f();
    }
    if (this.match?.stranger && this.mode === 'play') this.strangerStep(rdt);
    if (this.match) this.handOver();
    this.lendFrame();
    if (this.mode === 'title') this.you.a.look = this.stage ? null : this.R.cam.position;
    for (const k of this.kids) if (k.catchCd > 0) k.catchCd = Math.max(0, k.catchCd - rdt);
    if (dt > 0) {
      if (!this.net) for (const k of this.kids) this.place1(k);
      if (this.mode !== 'title') this.control(dt);
      if (!this.net) {
        this.bounceStep(dt);
        this.netStep(dt);
      }
      for (const k of this.kids) this.pending(k, dt);
      for (const k of [this.juno, this.teo]) {
        if (this.net) break;
        if (k.out) continue;
        if (this.mode === 'title') {
          k.a.vel.set(0, 0, 0);
          k.a.look = this.R.cam.position;
        } else if (this.sneak) {
          k.a.vel.set(0, 0, 0);
          k.a.look = V(Math.sin(this.t * 0.23 + k.a.pos.x) * 3, 7 + Math.sin(this.t * 0.4) * 2, 4);
        } else {
          this.ai(k, dt);
        }
      }
      const say = this.net ? this.net.say() : this.kids.map((k) => this.inputOf(k));
      if (this.match) this.noteTrick(say[this.match.cur?.slot]);
      if (this.session.advance(dt, say)) this.pulse = 0;
      this.phys.now = this.sim.t;
      w.t = this.sim.t + (this.session.alpha - 1) / 60 - dt;
      w.update(dt);
      if (w.pick?.(this)) Snd.sfx.coin();
      w.live?.(this, dt);
      for (const k of this.kids) this.show1(k);
      for (const k of this.kids) {
        k.a.far = k === me || (m && m.cur === k) || this.R.cam.position.distanceToSquared(k.a.pos) < 4.5 ? 1 : 2;
        if (this.net) this.net.body(k, dt);
        k.a.update(dt, k.a.gy ?? 0);
        this.stepBall(k, dt);
      }
    }
    if (!this.net && !this.rules.sigs) for (const k of this.kids) if (k.p) k.p.sig = k.p.meter = k.p.sigOn = 0;
    this.tapeStep(rdt);
    if (!this.net) {
      this.storyStep(rdt);
      this.advModeFrame?.(rdt);
    }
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
    if (this.mode === 'play' && !this.editing) {
      this.scan(this.charge >= 0 ? 9 : 3, this.charge >= 0 ? 6 : 2);
      this.dareStep(rdt);
    }
    if (this.mode === 'play' && !this.ui.open && !this.net) this.luckStep(rdt);
    this.fx.update(rdt, dt);
    this.camera(dt, rdt);
    this.feedback(rdt);
    if (!this.net) this.advMarkers?.update(rdt);
    this.after(rdt);
  }
  after(dt) {
    this.pull?.frame(dt);
    const c = this.R.cam;
    c.updateMatrixWorld();
    if (this.net) this.net.names(c);
    this.dogs.update(dt);
    this.locals.step(dt);
    this.tfx.update(dt);
    for (const k of this.kids) k.ball.visible && k.ball.frame(dt, c, this.R.H);
    this.show?.visible && this.show.frame(dt, c, this.R.H);
    this.ui.tick(dt);
    F.party?.frame(this, dt);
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
  ...[Catching, Machine, Match, Lending, Camera, Hud, Loop, Luck, Scouts, Players, Tapes],
  ...[Story, Bouncing, Relics, Search, Marks, NetTool, Drains, Traffic, Passport, Transit, Stranger, Gates],
  ...[AdventureModes, Points, AdventureSecrets, AdventureUI],
])
  Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(o));
