// Everything you see and hear of a throw: aiming, letting go, flight, bounces, the catch and the miss.
//
//   game.tfx = new ThrowFX(game)     once per place, at the end of Game's constructor
//   tfx.begin(e, sure)               first thing in Game.happened(e, sure)
//   tfx.update(dt)                   every frame, after the camera has been placed
//   tfx.signature(kid, person)       name and sound of somebody's signature throw, with no throw
//   tfx.undo(slot, type, tick)       online: that event never happened after all. session events { type: 'undo', slot, was, tick } do the same
//
// It only listens and draws. It never changes the simulation, never slows it and never takes the controls or the view away.
import { THREE } from '../render.js';
import { define, T } from '../tuning.js';
import { clamp } from '../util.js';
import { useRenderer, P } from './ink.js';
import { Marks, S } from './marks.js';
import { Path } from './path.js';
import { Gauge } from './gauge.js';
import { Post } from './post.js';
import { Flight } from './flight.js';
import { Ceremony } from './ceremony.js';
import { Sound } from './sound.js';
import { CutIn } from './cutin.js';
import { Signature } from './signature.js';
define('throwfx', 'Throw effects', {
  intensity: [1, 0, 1.5, 'How much show'],
  calm: ['system', ['system', 'on', 'off'], 'Reduced motion'],
  gauge: [1, 0.6, 1.8, 'Power gauge size'],
  line: [1, 0.5, 2.5, 'Aiming line width'],
  spots: [1, 0.5, 2, 'Bounce number size'],
  words: [true, 'bool', 'Say early or late'],
  frames: [false, 'bool', 'Impact frames'],
  cutins: [true, 'bool', 'Cut-ins'],
  hold: [0.05, 0, 0.12, 'Picture holds on a catch', 's'],
  slowmo: [false, 'bool', 'Time slows near a catch'],
});
const still = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)');
export class ThrowFX {
  constructor(game) {
    const R = game.R;
    Object.assign(this, { game, R, t: 0, W: 1280, H: 720, s: 1, px: 0.0015, mo: null, key: '', seen: new Map() });
    useRenderer(R);
    R.tfx?.dispose();
    this.tmp = new THREE.Vector3();
    this.at = new THREE.Vector3();
    this.world = new Marks({ cap: 170, now: 70, order: 8 });
    this.under = new Marks({ cap: 40, now: 20, flat: true, order: 1 });
    this.over = new Marks({ cap: 40, now: 40, flat: true, order: 3 });
    this.post = new Post(this);
    this.path = new Path(this);
    this.gauge = new Gauge(this);
    this.flight = new Flight(this);
    this.show = new Ceremony(this);
    this.sound = new Sound();
    this.sig = new Signature(this);
    this.was = [];
    this.group = new THREE.Group();
    this.group.add(this.world.mesh, ...this.path.meshes);
    this.cut = new CutIn(this);
    R.scene.add(this.group);
    this.post.top.add(this.under.mesh, this.gauge.mesh, this.over.mesh);
    // build these programs while the place is loading, not on the first good throw
    R.r.compile(this.post.scene, this.post.cam);
    R.r.compile(this.post.top, this.post.cam);
    R.cam.layers.enable(3);
    R.tfx = this;
    if (!R.plainRender) {
      // draw on top of whatever the renderer makes, without needing to know how it makes it
      R.plainRender = R.render;
      R.render = function (dt, ball) {
        this.plainRender(dt, ball);
        this.tfx?.after();
      };
    }
  }
  get calm() {
    const c = T.throwfx.calm;
    return c === 'on' || (c === 'system' && !!still?.matches);
  }
  get T() {
    return T.throwfx;
  }
  get lively() {
    return !this.calm && T.throwfx.intensity > 0.3;
  }
  /** where a point in the world is on the screen, 0..1 from the top left. z < 0: behind you */
  spot(p, out = this.tmp) {
    return this.R.project(p, out);
  }
  get me() {
    return this.game.me;
  }
  /** a new event from the simulation. The same one can arrive twice online: the second time nothing is drawn or played */
  begin(e, sure = true) {
    const key = (this.key = `${e.slot}:${e.type}:${e.tick}`);
    if (e.type === 'undo') return this.undo(e.slot, e.was, e.at ?? e.tick);
    this.ev = e;
    const old = this.seen.get(key);
    this.dup = !!old && e.type !== 'hit';
    if (old) old.sure ||= sure;
    else this.seen.set(key, { t: this.t, sure });
    const k = this.game.kids[e.slot];
    if (this.dup || !k) return;
    if (e.type === 'throw') this.flight.reset(e.slot);
    if (e.type === 'ability') this.show.ability(k, e, key);
    if (e.type === 'whiff') this.show.whiff(k, e, key);
    if (e.type === 'sigready') this.sig.ready(k, key);
    if (e.type === 'sigarm') this.sig.armed(k, e, key);
    if (e.type === 'sigoff') this.sig.off(k, e, key);
    if (e.type === 'sigthrow') this.sig.threw(k, e, key);
    if (e.type === 'sigmark') this.sig.mark(k, e, key);
    if (e.type === 'sigturn') this.sig.turn(k, e, key);
    if (e.type === 'signo') this.sig.no(k, key);
    if (e.type === 'sig') this.sig.start(k, e, key);
    if (e.type === 'sigend') this.sig.end(k, e, key);
  }
  /** online: this never happened. Whatever it put on the screen fades out in a few frames */
  undo(slot, type, tick) {
    const key = `${slot}:${type}:${tick}`;
    if (!this.seen.delete(key)) return;
    this.world.drop(key);
    this.over.drop(key);
    this.cut.stop(key);
    this.sig.drop(key);
    if (slot === this.me?.slot) this.post.stop();
  }
  thrown(k) {
    // the kids' throws come from the rules, not from an event
    if (this.ev?.type !== 'throw' || this.ev.slot !== k.slot)
      this.begin({ slot: k.slot, type: 'throw', tick: this.game.sim.tick });
    if (!this.dup) this.show.release(k, this.key);
  }
  hit(k, e, r) {
    // one tick can hold two different touches, so the surface is part of what makes it the same one
    const id = this.key + e.s;
    if (this.seen.has(id)) return;
    this.seen.set(id, { t: this.t, sure: true });
    this.show.hit(k, e, r, this.key);
    this.sig.hit(k, e, this.key);
  }
  caughtBy(k, d, v, at) {
    if (!this.dup) this.show.catch(k, d, v, at, this.key);
  }
  fumbled(k, e) {
    if (!this.dup) this.show.fumble(k, e, this.key);
  }
  /** two-tone frames around a place on the screen */
  flash(x, y, rad, time) {
    if (!T.throwfx.frames || !this.lively) return;
    // never while you are judging a catch: from a third of a second before your hands should close
    const f = this.flight.plan;
    if (this.me.st === 'fly' && f.in >= 0 && f.in < 0.33) return;
    if (rad > 1 && this.R.impact) return this.R.impact({ x, y, time });
    this.post.impact(x, y, rad * T.throwfx.intensity, time);
  }
  /** your catch, on the picture: it holds for a few frames while the game runs on, and the colour comes back */
  caught(at, q, tier) {
    const s = this.spot(at),
      x = clamp(s.x),
      y = clamp(s.y);
    this.post.drain = 0;
    // only a perfect one is worth stopping the picture for
    if (!this.lively || q < 2) return;
    this.post.pop = 0.4 + 0.1 * tier;
    if (tier) this.flash(x, y, 0.2 + 0.05 * q + 0.09 * tier, 0.05);
    this.post.hold(T.throwfx.hold * (0.6 + 0.2 * q + 0.15 * tier) * Math.min(1, T.throwfx.intensity), x, y);
    this.post.zoom = 0.02 + 0.012 * tier;
  }
  /** other parts of the game asking for a held picture */
  pause(s) {
    if (this.lively) this.post.hold(Math.min(0.1, s), 0.5, 0.5);
  }
  /** a miss by you: the camera lets its shoulders drop, and the colour comes back by itself */
  sag() {
    const f = this.game.fx;
    f.sat = 0.7;
    f.kick(-0.28, 0, 0.35, 5, 0);
    f.rumble(0.3, 0.1, 140);
  }
  /** the old meter's numbers, from hud.js: whether there is a line, and which powers work */
  meter(o) {
    this.mo = o;
  }
  /** where to stand and when to close your hands, for the footwork help. Same shape as meet() in shots.js */
  meet(k) {
    return this.flight.look(k);
  }
  update(dt) {
    const g = this.game,
      me = g.me,
      play = g.mode === 'play' && !g.cine;
    this.t += dt;
    this.ev = null;
    this.W = innerWidth;
    this.H = innerHeight;
    this.s = Math.min(this.W, this.H) / 720;
    this.px = (2 * Math.tan((this.R.lens.fov * Math.PI) / 360) * this.s) / this.H;
    this.group.visible = play;
    const aim = play && !!me.p.wind && me.st === 'hand' && !!me.data && !g.editing;
    this.path.update(dt, me, aim);
    this.gauge.update(dt, me, aim, g.zone, !!me.call, this.path.dead);
    this.sound.charge(aim ? me.p.power : -1);
    for (const k of g.kids) {
      const st = k.st,
        old = this.was[k.slot];
      this.sig.grow(k, dt, play);
      this.sig.rimAt(k);
      if (play) this.flight.trail(k, dt, k === me ? 1 : 0.6);
      if (play && k.st === 'fly') this.show.live(k);
      if (play) this.sig.live(k, dt);
      if (play && k !== me && k.st === 'fly' && g.match?.cur === k) this.flight.other(k, dt);
      if (
        old === 'fly' &&
        (st === 'loose' || st === 'sea') &&
        !k.judge?.call.sac &&
        !(k.judge?.call.into && k.judge.ready)
      )
        this.show.miss(k, `${k.slot}:miss:${g.sim.tick}`);
      this.was[k.slot] = st;
    }
    this.flight.update(dt, me, play && !g.editing);
    // as it comes to your hands the edges of the world lose their colour
    const f = this.flight,
      d =
        play && me.st === 'fly' && f.plan.in >= 0 && this.lively
          ? clamp(1 - f.plan.in / 0.45) * 0.2 * T.throwfx.intensity
          : 0;
    this.post.drain =
      d > this.post.drain ? Math.min(d, this.post.drain + dt * 4) : Math.max(d, this.post.drain - dt * 6);
    this.post.update(dt);
    this.cut.update(dt);
    this.reticle(aim);
    if (this.seen.size > 90) for (const [k, q] of this.seen) if (this.t - q.t > 4) this.seen.delete(k);
    this.world.update(dt, this.R.cam);
    this.sig.names.update(dt);
    this.under.update(dt, this.R.cam);
    this.over.update(dt, this.R.cam);
  }
  /** a dot where you point. Mint when a throw from here comes back to you */
  reticle(aim) {
    const o = this.mo;
    this.mo = null;
    if (!o) return;
    const s = this.s,
      x = this.W / 2,
      y = this.H / 2,
      O = this.over;
    // a numbered spot under the dot says it already, and with a dot on top a 1 looks like an i
    const h = aim && this.path.out?.hits[0];
    if (h) {
      const u = this.spot(this.at.set(h.x, h.y, h.z));
      if (u.z > 0 && Math.hypot((u.x - 0.5) * this.W, (u.y - 0.5) * this.H) < 40 * s) return;
    }
    const q = O.put(S.LINE).col(o.line ? P.mint : P.white, P.ink);
    q.at(x, y, 12 * s);
    q.k1 = 0.27;
  }
  /** leaving a place: what main.js does not clear away itself */
  dispose() {
    this.cut.dispose();
    this.sig.names.dispose();
    this.post.dispose();
    for (const m of [this.under, this.over]) m.mesh.geometry.dispose(), m.mesh.material.dispose();
    this.gauge.mesh.geometry.dispose();
    this.gauge.mesh.material.dispose();
  }
  /** name and sound of a signature throw over a kid who just stands there: the screen where you pick a player. See Signature.call */
  signature(kid, person, o) {
    return this.sig.call(kid, person, o);
  }
  after() {
    this.post.draw();
  }
}
