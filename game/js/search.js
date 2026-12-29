// A ball you don't catch is not thrown back to you. It bounces off, rolls, comes to rest somewhere, and lies there until you find it.
// E asks around. Only somebody it bounced past, or who stands near where it lies, can tell you, then point, and hand it over if it is
// at their feet. If nobody saw it, nobody knows.
// Not in matches, dare runs or Rome, where waiting for you would spoil it, nor where the rules say no (modes.js): there it still comes back by itself.
// Mixed into Game.prototype by game.js, so `this` is the game.
import { clamp, pick } from './util.js';
import { grow, storyOf } from './bond.js';
import { Reach, seedsOf, keepIn, hop } from './reach.js';
import { after as dogAfter } from './sim/dogs.js';
import * as Snd from './audio.js';
import { F } from './net/friends.js';
const POINT = 5 /* seconds somebody points */,
  PAST = 4.5 /* metres: it bounced by them */,
  BY = 6 /* metres: they stand near where it lies */,
  LONG = 30 /* seconds of rolling about before it is called still */,
  OVER = 45; /* and before it is stopped */
export const Search = {
  searching(k = this.me) {
    return (
      this.rules.search &&
      k === this.you &&
      k.st === 'loose' &&
      !!k.data &&
      !this.match &&
      !this.run &&
      !this.sneak &&
      !this.learning &&
      !this.advModeLooseGuard?.(k)
    );
  },
  /** find out where one can stand in this town: a little every frame, so that it is known before the first ball is missed */
  reachStep() {
    if (this.sneak || this.reach?.done) return;
    this.reach ||= new Reach(this.phys, this.cf, seedsOf(this.cf));
    const t = performance.now();
    while (performance.now() - t < 1.5 && !this.reach.grow(8));
  },
  /** every step of a loose ball that nobody throws back. Returns true if it is lying still */
  lookStep(k, dt) {
    const s = k.sim,
      L = (k.look ||= { t: 0, asked: 0, point: 0, from: k.a.pos.clone() }),
      cf = this.cf,
      sp = Math.hypot(s.vx, s.vy, s.vz);
    L.t += dt;
    L.point = Math.max(0, L.point - dt);
    if (k.rest) {
      k.ball.position.set(s.x, s.y, s.z);
      if (!F.party?.held) this.wakeStep(k); // else a friend has it in their hands
      const p = k.a.pos;
      if (
        k.rest &&
        !this.bugnet &&
        Math.hypot(s.x - p.x, s.z - p.z) < 0.85 &&
        Math.abs(s.y - p.y) < 1.4 &&
        this.handCan(k)
      )
        this.pickUp(k, () => Snd.sfx.catch());
      return true;
    }
    const R = (this.reach ||= new Reach(this.phys, this.cf, seedsOf(this.cf))).finish();
    /* over the edge of town: somebody throws it back inside, but not into your hands */
    if (Math.abs(s.z) > cf.bounds[1] || Math.abs(s.x) > cf.bounds[0] || s.y < -30) {
      if (cf.ride[k.lastS]) return false;
      const to = R.nearest(s);
      if (s.y < to.y - 3) Object.assign(s, { x: to.x, y: to.y + 3, z: to.z, vx: 0, vy: 0, vz: 0 });
      else
        Object.assign(
          s,
          { x: clamp(s.x, -cf.bounds[0], cf.bounds[0]), z: clamp(s.z, -cf.bounds[1], cf.bounds[1]) },
          hop(s, to),
        );
      s.wet = false;
      s.wx = s.wy = s.wz = 0;
      k.lastS = null;
      if (!L.edge) this.ui.say(cf.help[0], 'Hey! That nearly left town. I threw it back over there somewhere.', 4);
      L.edge = 1;
      return false;
    }
    /* a bounce that would take it somewhere nobody can go bounces back this way instead */
    if (k.landed && !cf.ride[k.lastS]) keepIn(R, s, L);
    k.landed = false;
    L.still = sp < 0.3 ? (L.still || 0) + dt : 0;
    /* a few never settle by themselves: they get put down at the nearest place to stand */
    const over = L.t > OVER && sp >= 0.3;
    /* a dog on its way to it gets a moment: once the ball is put to rest nobody but you can take it */
    const dog = L.still < 5 && dogAfter(this.sim, k.slot);
    if (over || (!dog && (L.still > 0.7 || (L.t > LONG && sp < 1.2)))) {
      L.still = 0;
      if (over) L.hops = 9;
      L.how = over ? null : R.how(s);
      /* stuck where neither a hand nor the net could get it: it slips out */
      if (!L.how && keepIn(R, s, L, true) !== 'stay') return false;
      L.how ||= 'hand';
      k.rest = s;
      k.lay();
      s.vx = s.vy = s.vz = s.wx = s.wy = s.wz = 0;
      L.at = [s.x, s.y, s.z];
    }
    return false;
  },
  /** take a ball that lies or bounces about into the hand */
  pickUp(k, then) {
    const s = k.b,
      v = { x: s.vx, y: s.vy, z: s.vz };
    this.foundIt(k);
    k.st = 'hand';
    k.tossed = false;
    k.a.hold = 1;
    k.a.reach = k.a.job = null;
    k.a.catchNow(v, 0.7);
    then?.();
  },
  /** near enough to pick up, and nothing in between */
  handCan(k) {
    return !this.searching(k) || !this.reach?.done || this.reach.hand(k.a.pos, k.sim);
  },
  /** what it is lying next to, for somebody who saw it from far away */
  landmark(s) {
    let best = null,
      bd = 4.5;
    for (const c of this.place.col) {
      const q = this.phys.surf[c.s];
      if (!q?.call || !q.label || ['ground', 'road'].includes(c.s) || !c.c) continue;
      const h = Array.isArray(c.h) ? c.h : [c.r || 0.2, c.h || 0.2, c.r || 0.2],
        dx = Math.max(0, Math.abs(s.x - c.c[0]) - h[0]),
        dz = Math.max(0, Math.abs(s.z - c.c[2]) - h[2]),
        /* small things say more than whole houses */
        d = Math.hypot(dx, dz, (s.y - c.c[1]) * 0.3) + Math.min(1.5, h[0] * h[2]) * 0.8;
      if (d < bd) (bd = d), (best = q.label);
    }
    return best;
  },
  /** everybody who could notice a ball: your friends and the people of this town */
  people() {
    return [
      ...[this.juno, this.teo].map((k) => ({ name: k.name, pos: k.a.pos })),
      ...(this.locals?.list || [])
        .filter((p) => !p.d.in && p.d.name)
        .map((p) => ({ name: p.d.name, pos: p.pos, turn: () => p.notice(this.you.ball) })),
    ];
  },
  /** is it within r metres of them, with nothing in between? */
  inSight(o, s, r) {
    const x = s.x - o.pos.x,
      y = s.y + 0.05 - (o.pos.y + 1.45),
      z = s.z - o.pos.z,
      l = Math.hypot(x, y, z);
    return (
      Math.hypot(x, z) < r &&
      Math.abs(y) < 5 &&
      this.phys.ray(o.pos.x, o.pos.y + 1.45, o.pos.z, x / l, y / l, z / l, l, this.phys.now, 0, 'crew') > l - 0.25
    );
  },
  /** while it flies and rolls: who does it pass? Your friends beside you seeing it leave doesn't count */
  watchStep(dt) {
    const k = this.you,
      s = k.sim;
    if (!s || !['fly', 'loose'].includes(k.st) || k.rest || (this.watchT = (this.watchT || 0) + dt) < 0.08) return;
    this.watchT = 0;
    k.saw ||= new Map();
    if (k.from && Math.hypot(s.x - k.from.x, s.z - k.from.z) < 4) return;
    for (const o of this.people())
      if (this.inSight(o, s, PAST)) k.saw.set(o.name, { t: this.t, x: s.x, y: s.y, z: s.z });
  },
  /** who can tell you: somebody standing by it first, then whoever saw it last */
  witness(k) {
    const s = k.sim,
      all = this.people(),
      by = all.filter((o) => this.inSight(o, s, BY)).sort((a, b) => a.pos.distanceTo(s) - b.pos.distanceTo(s))[0];
    if (by) return { ...by, by: true, at: s };
    const last = all.filter((o) => k.saw?.has(o.name)).sort((a, b) => k.saw.get(b.name).t - k.saw.get(a.name).t)[0];
    return last ? { ...last, by: false, at: k.saw.get(last.name) } : null;
  },
  /** E: did anybody see it? */
  askWhere(k) {
    const L = k.look,
      s = k.sim,
      p = k.a.pos;
    if (!L || !s) return;
    if (L.t - (L.last ?? -9) < 1.5) return;
    L.last = L.t;
    const w = this.witness(k),
      friend = pick(this.voices()).name;
    if (!w)
      return this.ui.say(
        friend,
        pick(['Did not see it. Sorry.', 'It never came past me.', 'No idea. Which way did you throw it?']),
        3,
      );
    const near = this.landmark(w.at),
      d = Math.hypot(w.at.x - p.x, w.at.z - p.z),
      dy = w.at.y - p.y,
      far = `${d < 5 ? 'right near you' : d < 14 ? 'not far from you' : 'a good way off'}${dy < -1.5 ? ', further down' : dy > 2 ? ', higher up' : ''}`;
    L.asked++;
    if (L.asked === 1)
      return this.ui.say(
        w.name,
        w.by
          ? `It is over here by me${near ? `, near ${near}` : ''}. ${far[0].toUpperCase() + far.slice(1)}.`
          : `It bounced right past me${near ? `, by ${near}` : ''}. That was ${far}.`,
        5,
      );
    if (L.asked === 2 || !w.by) {
      L.point = POINT;
      L.who = w;
      w.turn?.();
      return this.ui.say(w.name, w.by ? 'There, look. By my feet, nearly.' : 'That way! It was still going.', 3.5);
    }
    this.ui.say(w.name, pick(['Here, catch!', 'Fine. Heads up!', 'It was not even hiding. Here!']), 3);
    this.fetchIt(k);
  },
  fetchIt(k) {
    k.rest = null;
    k.lay(false);
    k.look.fetched = 1;
    this.toss(k, true);
  },
  /** it is in your hand again */
  foundIt(k) {
    const L = k.look;
    k.look = k.rest = null;
    const by = L && k.data && F.party?.found(k.data);
    if (by) this.ui.stamp('There you are', `${by} found it`, 'yes', 2.4), this.persist();
    if (by || !L || L.t < 6 || L.fetched || !k.data) return;
    const d = k.data,
      s = storyOf(d),
      alone = L.asked < 2,
      near = L.at && this.landmark({ x: L.at[0], y: L.at[1], z: L.at[2] });
    s.found = (s.found || 0) + 1;
    s.long = Math.max(s.long || 0, L.t);
    grow(d, { known: clamp(L.t / 12, 0.5, 4) });
    if (L.t > 10)
      this.ui.stamp('There you are', `${near ? `By ${near}, after` : 'After'} ${Math.round(L.t)} seconds`, 'good', 2.4);
    this.wishEvent(d, { type: 'found', secs: L.t });
    if (alone && L.t >= 25) this.quiet(d, 'found', `You looked for ${d.name} until you found it.`);
    this.persist();
  },
  /** enough. It stays where it lies, and waits in this town like any ball you left */
  stopLooking() {
    const k = this.you,
      d = k.data;
    if (!this.searching(k) || !d) return;
    const s = k.sim;
    this.netAway();
    this.leaveBall(d, [s.x, s.y - s.r, s.z]);
    k.look = k.rest = null;
    if (this.waitFor === this.save) this.waitSet(d);
    this.persist();
  },
};
