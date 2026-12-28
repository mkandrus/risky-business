// Online play: the same face as LocalSession, with other people in it.
//
// Every computer runs the whole simulation. Only inputs travel. Nobody waits for the others' inputs: we guess them (they keep doing what
// they were doing), play on, and when the truth turns out different we go back to that tick, put it right and play forward again, all
// within one frame. A tick is CONFIRMED once everybody's real input for it is known: it can never change again.
//
// One player is the host. Inputs go through them, and they decide what counts: an input that comes too late is replaced by a guess that
// becomes the truth for everybody, its sender included. So one bad connection troubles its owner, not the whole table.
//
//   const s = new OnlineSession(sim, { slot, host, clock, rules, send(slot, bytes), tell(slot, message) })
//   host:  s.addPeer(slot, joinSpec) / s.dropPeer(slot) / s.issue(command)      guest: s.ask(command)
//   s.packet(slot, bytes)  s.message(slot, message)                             whatever came in, from the transport
//   s.advance(dt, inputs)  every frame     s.view(slot)     s.on(f)             exactly like LocalSession
//
// Commands (joining, leaving, a new ball, a called shot, starting a match, changed tuning) travel on the reliable channel with the tick
// they happen at, always a few ticks ahead, and are part of the timeline like inputs are.
import { TICK } from '../sim/sim.js';
import { jumpOf, BALL_JUMP } from '../session.js';
import { MAXP, MAXD, BALL, SIZE, BF, DK } from '../sim/state.js';
import { BTN, blank, same } from '../sim/input.js';
import { share, tossTo, pass } from '../sim/share.js';
import { restDogs } from '../sim/dogs.js';
import { T, GROUPS, define, set as tune, reset, changes, apply, onTune } from '../tuning.js';
import { Writer, Reader, Bad, KIND, MAXPACK, RUN, copyIn, cleanInput, listIn, putTicks, getTicks } from './wire.js';
import { fast, hashOf, hashText, differ, pieces, Joiner, pAt, bAt, dAt, PI_, BI_ } from './snap.js';
import * as clean from './clean.js';
import { LAG } from './rules.js';
import { lend } from '../sim/loan.js';
import { sigIndex } from '../sim/signature.js';
import { become } from './cast.js';
import { goto } from './land.js';
import { numbersOf } from '../sim/loan.js';
define(
  'net',
  'Online play',
  {
    delay: [2, 0, 8, 'Least input delay', 'ticks'],
    delayMax: [7, 0, 12, 'Most input delay', 'ticks'],
    reach: [8, 2, 12, 'Guess this far before adding delay', 'ticks'],
    max: [12, 4, 14, 'Most ticks to play ahead of the truth', 'ticks'],
    smooth: [0.1, 0.01, 0.6, 'A correction fades within', 's'],
    catchup: [0.35, 0.05, 1.5, 'A throw heard of late catches up within', 's'],
    rush: [2, 1.1, 6, "A friend's ball out of our reach is never drawn faster than this many times its speed", 'x'],
    news: [
      1,
      0,
      1,
      "Draw a friend's ball no further than we know what they pressed (0: up to this moment, guessing)",
      'x',
    ],
    snap: [6, 0.5, 30, 'A bigger correction jumps', 'm'],
    drift: [0.04, 0.005, 0.2, 'Clock may run faster or slower by'],
  },
  {
    note: 'Only for this computer. Input delay is how long your own button takes; more of it means fewer corrections of other people.',
  },
);
const M = 256, // inputs remembered per person: about 4 seconds
  S = 32, // states remembered
  OVER = 3, // ticks beyond `max` before we really stop
  LEAD = 4, // commands happen this many ticks after they are given
  CHECK = 30, // ticks between comparisons of the state
  MOST = 20, // ticks a ball may be drawn behind the truth
  FUZZ = 5, // an event that moved this many ticks is still the same event
  SPLIT = 0.06; // ticks per millisecond
const PRESS = BTN.CATCH | BTN.CANCEL | BTN.RECALL, // over in a moment: never guess that they repeat
  TAP = PRESS | BTN.ABILITY | BTN.JUMP | BTN.SIG; // these can be held, but a short tap must not get lost either
// while a move waits or flies, where you point is sent too. Not for these, which never ask. A move that is new here gets it
const BLIND = new Set(['swap', 'steer', 'giant', 'rewind', 'ghost', 'roller', 'zip', 'bubble', 'echo'].map(sigIndex));
const NONE = Object.freeze([]);
const DI = Object.fromEntries(DK.map((k, i) => [k, i])),
  DON = DI.on,
  DOGAT = ['x', 'y', 'z', 'yaw'];
const mod = (t) => t & (M - 1);
const clampN = (x, a, b) => Math.max(a, Math.min(b, x));
class Log {
  constructor() {
    this.a = Array.from({ length: M }, blank);
    this.to = -1; // the last tick we know
  }
  at(t) {
    return this.a[mod(t)];
  }
}
/** a command takes effect on the simulation, just before tick c.tick */
export function enact(sim, c) {
  const p = sim.players[c.slot],
    b = sim.balls[c.slot];
  if (c.type === 'join') {
    sim.join(c.slot, c.x, c.y, c.z, c.yaw).share = c.share;
    become(sim, c.slot, c.pick);
    if (c.ball) sim.give(c.slot, c.spec);
    else Object.assign(b, BF);
  } else if (c.type === 'leave') {
    const own = b.own - 1; // they were holding somebody's ball: it goes home
    if (own >= 0 && sim.players[own].on && sim.balls[own].mode === BALL.NONE) {
      pass(sim, c.slot, own);
      tossTo(sim.balls[own], sim.players[own]);
    }
    sim.leave(c.slot);
  } else if (c.type === 'give') {
    if (p.on && b.mode === BALL.HAND && !b.own && !p.wind && !p.thr) sim.give(c.slot, c.spec);
  } else if (c.type === 'rest') {
    // the match that began in that tick is over. If another one has begun since, the dogs stay where they are
    if (c.on) restDogs(sim, c.of);
    else if (sim.dogs[0].rest === c.of) restDogs(sim, 0);
  } else if (c.type === 'start') {
    restDogs(sim, c.mode === 'horse' ? c.tick : 0);
    c.who.forEach((s, i) => {
      const q = sim.players[s];
      if (!q.on || c.who.indexOf(s) < i) return; // the first of those who share a computer
      q.share = c.mode === 'horse' || c.mode === 'top' ? 0 : 1;
      q.wind = q.thr = 0;
      lend(sim, s, null); // whatever a game that was broken off had lent
      become(sim, s, c.picks[i]);
      if (c.mode === 'catch' && i) Object.assign(sim.balls[s], BF);
      else sim.give(s, c.specs[i]); // also when they hold one: it may be the ball of somebody else who sits there
    });
  } else if (!p.on) return;
  else if (c.type === 'goto') return goto(sim, c);
  else if (c.type === 'pick') {
    // whoever changes character in the middle of a turn keeps what they were lent
    let loan = null;
    if (p.lent) {
      const all = numbersOf(p, b);
      loan = Object.fromEntries(Object.keys(all).filter((_, i) => (p.lent >> i) & 1).map((n) => [n, all[n]])); // prettier-ignore
      lend(sim, c.slot, null);
    }
    become(sim, c.slot, c.pick);
    if (loan) lend(sim, c.slot, loan);
  } else if (c.type === 'as') {
    // somebody else at the same computer: their character, their ball, their meter. The body stays where it is
    p.wind = p.thr = 0;
    become(sim, c.slot, c.pick);
    if (c.ball !== false) sim.give(c.slot, c.spec);
    p.meter = c.meter;
  } else if (c.type === 'lend') lend(sim, c.slot, c.loan);
  else if (c.type === 'unlend') lend(sim, c.slot, null);
  else if (c.type === 'refill') p.meter = p.lent ? 1 : p.meter;
  else if (c.type === 'loose') {
    if (b.mode === BALL.FLY) b.mode = BALL.LOOSE;
  } else if (c.type === 'back' || c.type === 'hand') {
    if (b.mode === BALL.NONE || b.mode === BALL.HAND || b.mode === BALL.MOUTH) return; // a dog gives it back by itself
    if (c.type === 'hand') b.mode = BALL.HAND;
    else {
      // in the dogs' garden it comes from where it is: the safe place is on the other side of the house. Not in HORSE, which has to be
      // the same with dogs and without
      const f = !sim.dogs[0].rest && sim.yard?.close(b.x, b.z, 3.5) >= 0 ? null : sim.safe;
      if (f) {
        b.x = Math.max(f[0], Math.min(f[1], b.x));
        b.z = Math.max(f[2], Math.min(f[3], b.z));
      }
      b.y = Math.max(b.y, p.y) + 2.4;
      tossTo(b, p);
    }
    b.wet = 0;
  }
}
export class OnlineSession {
  constructor(sim, o) {
    Object.assign(this, { sim, slot: o.slot, host: !!o.host, online: true, rules: o.rules || null });
    this.boss = o.host ? o.slot : (o.boss ?? 0); // whose word counts
    this.clock = o.clock || (() => performance.now());
    this.send = o.send;
    this.tell = o.tell;
    sim.also = share;
    sim.sinks = true;
    sim.safe = o.safe || null;
    this.snap = fast(sim);
    this.logs = Array.from({ length: MAXP }, () => new Log());
    this.used = Array.from({ length: MAXP }, () => new Log());
    this.mine = new Log(); // what we sent, whatever the host made of it
    this.over = Array.from({ length: MAXP }, () => new Uint8Array(M)); // host: 1 where we decided for somebody
    this.live = Array.from({ length: MAXP }, () => ({ from: Infinity, to: Infinity }));
    this.states = Array.from({ length: S }, () => new Float64Array(SIZE));
    this.evs = Array.from({ length: S }, () => NONE);
    this.jumps = new Uint32Array(S); // who was put somewhere else on the way to that state: bit slot for the body, bit MAXP + slot for the ball
    this.leapt = new Float64Array(MAXP).fill(-1); // the state in which the last jump of each person that was drawn ended
    this.leaps = new Uint32Array(MAXP); // how many were drawn, or taken back
    this.now_ = Array.from({ length: MAXP }, blank);
    this.args = Array(MAXP).fill(null);
    this.peers = new Map();
    this.cmds = new Map(); // tick -> commands
    this.acts = new Map(); // the same, asked for by the rules
    this.seq = 0; // commands known, without gaps
    this.early = new Map();
    this.closed = -1; // no more commands will come for ticks up to here
    this.told = { closed: -1, seq: 0 };
    this.checks = []; // confirmed states now and then: { tick, state, hash, info }
    this.recs = []; // events people have been told about and that can still change
    this.ears = new Set();
    this.err = Array.from({ length: MAXP }, () => ({ x: 0, y: 0, z: 0, yaw: 0, bx: 0, by: 0, bz: 0 }));
    this.lag = new Float64Array(MAXP); // how many ticks behind the truth each ball is drawn
    this.lateBy = new Float64Array(MAXP); // how late news of each person usually is, in ticks
    this.haste = new Float64Array(MAXP).fill(0.2); // and how fast that shrinks, in ticks per tick
    this.seen = Array.from({ length: MAXP }, () => ({
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      bx: 0,
      by: 0,
      bz: 0,
      on: false,
      mode: 0,
    }));
    this.views = Array.from({ length: MAXP }, () => ({}));
    // the dogs: where they were drawn, how far that is from the truth, and what to draw
    this.dogs = Array.from({ length: MAXD }, () => ({ was: {}, err: { x: 0, y: 0, z: 0, yaw: 0 }, view: {} }));
    this.fading = [...this.err, ...this.dogs.map((d) => d.err)];
    this.w = new Writer(MAXPACK + 64);
    this.joiner = new Joiner();
    this.reports = [];
    this.stats = {
      rolls: 0,
      ticks: 0,
      depth: new Uint32Array(20),
      ms: 0,
      worst: 0,
      out: 0,
      in: 0,
      decided: 0,
      late: 0,
      stalled: 0,
      bad: 0,
      desync: 0,
      ball: [],
      body: [],
    };
    this.old = this.sure = this.cur = sim.tick;
    this.made = this.cur - 1;
    this.delay = T.net.delay;
    this.acc = 0;
    this.alpha = 0;
    this.rate = 1;
    this.ready = this.host; // a guest is ready once it has the host's state
    this.dirty = Infinity;
    this.far = 0; // slowest other person, one way, in ticks
    this.wait = 0; // how many ticks the host waits for an input
    this.missed = this.missAt = this.push = this.pushAt = 0; // our inputs that came too late, and the delay we add for it
    this.last = null;
    this.sentAt = -1e9;
    this.carry = 0;
    this.aimed = -99;
    this.paused = false;
    this.snap.save(this.states[this.cur % S]);
    // the host's simulation numbers are everybody's
    this.own = changes(true);
    this.tunes = []; // { tick, path, v, was }
    this.tuned = this.own; // as of the last confirmed tick
    this.offTune = onTune((path, v) => this.onTuned(path, v));
  }
  on(f) {
    this.ears.add(f);
    return () => this.ears.delete(f);
  }
  /** nothing is ever put somewhere by hand online */
  cut() {}
  /** give the simulation back its own tuning */
  close() {
    this.closedDown = true;
    this.offTune();
    this.useTuning(this.own);
    this.ears.clear();
  }
  // ---------- tuning ----------
  useTuning(o) {
    this.setting = true;
    for (const [g, G] of Object.entries(GROUPS)) if (G.sim) reset(g);
    apply(o, true);
    this.setting = false;
  }
  setTune(path, v) {
    this.setting = true;
    try {
      tune(path, v);
    } catch {}
    this.setting = false;
  }
  /** somebody moved a slider. Simulation numbers belong to the host, and change at the same tick for everybody */
  onTuned(path, v) {
    const [g, k] = path.split('.');
    if (this.setting || !GROUPS[g]?.sim) return;
    const was = this.tuneNow(path);
    this.setTune(path, was);
    if (this.host && v !== was) this.issue({ type: 'tune', path, v });
    return k;
  }
  tuneNow(path) {
    for (let i = this.tunes.length - 1; i >= 0; i--) if (this.tunes[i].path === path) return this.tunes[i].v;
    const [g, k] = path.split('.');
    return this.tuned[g]?.[k] ?? GROUPS[g].fields[k].def;
  }
  // ---------- commands ----------
  addCmd(c) {
    const l = this.cmds.get(c.tick);
    if (l) l.push(c);
    else this.cmds.set(c.tick, [c]);
    if (c.type === 'join') {
      const L = this.live[c.slot];
      L.from = c.tick;
      L.to = Infinity;
      const q = this.logs[c.slot];
      q.to = c.tick - 1;
      copyIn(q.at(q.to), blank());
      if (c.slot === this.slot) {
        this.made = this.mine.to = c.tick - 1;
        copyIn(this.mine.at(this.made), blank());
      }
    } else if (c.type === 'leave') this.live[c.slot].to = c.tick;
    if (c.tick < this.cur) this.dirty = Math.min(this.dirty, c.tick);
    this.seq = Math.max(this.seq, c.seq);
  }
  /** host: this happens, for everybody, in a moment. Returns the command, or null if it makes no sense */
  issue(c) {
    if (!this.host) return null;
    const tick = Math.max(this.cur + LEAD, this.closed + 1),
      q = clean.command({ ...c, tick, seq: this.seq + 1 });
    if (!q) return null;
    this.addCmd(q);
    for (const s of this.peers.keys()) this.tell(s, { t: 'cmd', c: q });
    return q;
  }
  /** a guest asks the host for something about themselves: { type: 'call' | 'give', ... } */
  ask(c) {
    if (this.host) return this.issue({ ...c, slot: this.slot });
    this.tell(this.boss, { t: 'ask', c });
    return null;
  }
  // ---------- people ----------
  /** host: somebody takes a seat. c: { x, y, z, yaw, spec } or null when they are only coming back */
  addPeer(slot, c) {
    if (c) this.issue({ type: 'join', slot, share: this.shareNow(), ball: this.rules?.s.mode !== 'catch', ...c });
    if (slot === this.slot) return;
    this.peers.set(slot, this.newPeer());
    this.sendState(slot);
  }
  shareNow() {
    return ['horse', 'top'].includes(this.rules?.s.mode) ? 0 : 1;
  }
  newPeer() {
    return {
      ack: new Float64Array(MAXP).fill(-1),
      heard: this.clock(),
      stamp: 0,
      stampAt: 0,
      seq: -1,
      out: 0,
      rtt: 0,
      jit: 0,
      loss: 0,
      last: -1,
      snapAt: -1e9,
      clocks: [],
      count: 0,
      countAt: 0,
      fresh: true, // has not answered since we sent the state
    };
  }
  /** host: they are gone for good */
  dropPeer(slot) {
    this.peers.delete(slot);
    if (this.live[slot].from < Infinity && this.live[slot].to === Infinity) this.issue({ type: 'leave', slot });
  }
  // ---------- inputs ----------
  /** what we believe `slot` did in tick t */
  inputOf(slot, t) {
    const log = this.logs[slot];
    if (t <= log.to) return log.at(t);
    if (slot === this.slot && t <= this.made) return this.mine.at(t);
    return null;
  }
  guess(slot, t, into) {
    const log = this.logs[slot],
      own = slot === this.slot && this.made > log.to;
    const k = copyIn(into, own ? this.mine.at(this.made) : log.at(log.to));
    if (t > log.to) k.b &= ~PRESS;
    return k;
  }
  alive(slot, t) {
    const l = this.live[slot];
    return t >= l.from && t < l.to;
  }
  /** our own input for a tick a little ahead */
  sample(i) {
    const want = this.cur + this.delay,
      b = i.b | this.carry;
    if (this.made >= want) {
      this.carry |= i.b & TAP; // the delay just got shorter: a press must not fall in the gap
      return;
    }
    if (this.made < this.logs[this.slot].to) this.made = this.logs[this.slot].to;
    const ball = this.sim.balls[this.slot];
    if (i.b & BTN.THROW || ((ball.sig || ball.sigR) && !BLIND.has(ball.sig || ball.sigR))) this.aimed = want;
    for (let t = Math.max(this.made + 1, want - RUN + 1); t <= want; t++) {
      const a = this.mine.at(t - 1),
        q = this.mine.at(t);
      const [ax, ay, az, pitch] = [a.ax, a.ay, a.az, a.pitch];
      copyIn(q, i);
      q.b = t === want ? b : i.b & ~PRESS;
      // where you point only matters while you wind up, and for some moves. Sending it always would cost everybody else a correction for every small move
      if (want - this.aimed > 12) {
        q.ax = ax;
        q.ay = ay;
        q.az = az;
        if (Math.abs(i.pitch - pitch) < 500) q.pitch = pitch;
      }
    }
    this.carry = 0;
    this.made = this.mine.to = want;
    if (this.host) {
      const log = this.logs[this.slot];
      for (let t = log.to + 1; t <= want; t++) copyIn(log.at(t), this.mine.at(t));
      log.to = Math.max(log.to, want);
    }
  }
  /** a true input arrived. Returns the input that now stands */
  learn(slot, t, i) {
    const log = this.logs[slot];
    if (t <= log.to) return log.at(t);
    if (t !== log.to + 1) throw new Bad('a gap');
    copyIn(log.at(t), i);
    log.to = t;
    if (t < this.cur && t < this.dirty && this.alive(slot, t) && !same(this.used[slot].at(t), i)) this.dirty = t;
    return log.at(t);
  }
  /** host: who is too late gets a guess, and the guess is final */
  decide() {
    let worst = 0;
    for (const p of this.peers.values()) worst = Math.max(worst, p.rtt / 2);
    const wait = (this.wait = clampN(Math.floor(T.net.max - worst * SPLIT), 5, T.net.max - 1));
    for (let s = 0; s < MAXP; s++) {
      if (s === this.slot || this.live[s].from === Infinity) continue;
      const log = this.logs[s],
        p = this.peers.get(s);
      while (this.cur - (log.to + 1) >= wait && this.alive(s, log.to + 1)) {
        const t = log.to + 1,
          i = this.guess(s, t, log.at(t));
        if (!p || this.clock() - p.heard > 400) i.mx = i.mz = 0; // really gone: stand still rather than run into a wall
        if (!p || this.clock() - p.heard > 1500) i.b = 0;
        this.over[s][mod(t)] = 1;
        log.to = t;
        if (t < this.cur && !same(this.used[s].at(t), i)) this.dirty = Math.min(this.dirty, t);
        this.stats.decided++;
        if (p) p.missed = (p.missed || 0) + 1;
      }
    }
  }
  // ---------- one tick ----------
  step() {
    const t = this.cur,
      sim = this.sim;
    let moved = 0; // taken somewhere else: nothing is drawn sliding there
    for (const m of [this.cmds, this.acts]) {
      const l = m.get(t);
      if (l)
        for (const c of l) {
          if (c.type === 'tune') {
            this.tunes.push({ tick: t, path: c.path, v: c.v, was: this.tuneNow(c.path) });
            this.setTune(c.path, c.v);
          } else if (enact(sim, c) === true) moved |= (1 | BALL_JUMP) << c.slot;
        }
    }
    for (let s = 0; s < MAXP; s++) {
      if (!this.alive(s, t)) {
        this.args[s] = null;
        continue;
      }
      const u = this.used[s].at(t),
        i = this.inputOf(s, t);
      if (i) copyIn(u, i);
      else this.guess(s, t, u);
      this.args[s] = copyIn(this.now_[s], u);
    }
    sim.step(this.args);
    this.evs[t % S] = sim.events.length ? [...sim.events] : NONE;
    this.cur = t + 1;
    let jumps = moved;
    for (const e of sim.events) jumps |= jumpOf(e) << e.slot;
    this.jumps[this.cur % S] = jumps;
    this.snap.save(this.states[this.cur % S]);
  }
  /** go back to the first tick that was wrong and play it again */
  rollback() {
    const from = Math.max(this.dirty, this.sure),
      to = this.cur;
    this.dirty = Infinity;
    if (from >= to) return;
    const t0 = this.clockMs();
    this.remember();
    while (this.tunes.length && this.tunes[this.tunes.length - 1].tick >= from) {
      const q = this.tunes.pop();
      this.setTune(q.path, q.was);
    }
    this.snap.load(this.states[from % S]);
    this.cur = from;
    while (this.cur < to) this.step();
    this.correct();
    const st = this.stats,
      ms = this.clockMs() - t0;
    st.rolls++;
    st.ticks += to - from;
    st.depth[Math.min(19, to - from)]++;
    st.ms += ms;
    if (ms > st.worst) st.worst = ms;
    this.redo = Math.min(this.redo ?? from, from);
  }
  clockMs() {
    return performance.now();
  }
  // ---------- drawing ----------
  /** where somebody is right now, between the last two ticks, and where their ball is drawn */
  place(slot, o) {
    const a = this.states[(this.cur > this.old ? this.cur - 1 : this.cur) % S],
      p = this.sim.players[slot],
      i = pAt(slot),
      k = this.alpha,
      ax = a[i + PI_.x],
      ay = a[i + PI_.y],
      az = a[i + PI_.z],
      jump = this.cur > this.old && this.jumps[this.cur % S] & (1 << slot),
      q = a[i + PI_.on] && !jump && Math.abs(p.x - ax) + Math.abs(p.y - ay) + Math.abs(p.z - az) < 2 ? k : 1;
    o.x = ax + (p.x - ax) * q;
    o.y = ay + (p.y - ay) * q;
    o.z = az + (p.z - az) * q;
    if (q === 1) (o.x = p.x), (o.y = p.y), (o.z = p.z);
    o.yaw = p.yaw - wrap(p.yaw - a[i + PI_.yaw]) * (1 - q);
    o.on = !!p.on;
    return this.placeBall(slot, o);
  }
  /** the moment that is being drawn, in ticks, without any lag */
  nowAt() {
    return this.cur > this.old ? this.cur - 1 + this.alpha : this.cur;
  }
  /** the first state we still have */
  first() {
    return Math.max(this.old, this.cur - S + 2);
  }
  /**
   * A ball is always drawn on its real path, but perhaps a little behind (this.lag, in ticks): a throw we hear of late leaves the
   * hand now and catches up. Sliding it sideways onto its path instead is what the eye would notice.
   */
  placeBall(slot, o) {
    const at = Math.max(this.first(), this.nowAt() - this.lag[slot]),
      t = Math.min(Math.floor(at), this.cur),
      a = this.states[t % S],
      b = this.states[Math.min(t + 1, this.cur) % S],
      j = bAt(slot),
      x = a[j + BI_.x],
      y = a[j + BI_.y],
      z = a[j + BI_.z],
      dx = b[j + BI_.x] - x,
      dy = b[j + BI_.y] - y,
      dz = b[j + BI_.z] - z,
      // swapping owners or coming back from the sea is a jump, not a flight
      jump = t < this.cur && this.jumps[(t + 1) % S] & (BALL_JUMP << slot),
      u = !jump && a[j + BI_.mode] === b[j + BI_.mode] && Math.abs(dx) + Math.abs(dy) + Math.abs(dz) < 2 ? at - t : 1;
    o.bx = x + dx * u;
    o.by = y + dy * u;
    o.bz = z + dz * u;
    o.at = at;
    o.mode = b[j + BI_.mode];
    o.own = b[j + BI_.own];
    o.loose = o.mode > BALL.HAND || b[pAt(slot) + PI_.thr] > 0; // on its way, or the arm is already swinging
    return o;
  }
  remember() {
    for (let s = 0; s < MAXP; s++) this.place(s, this.seen[s]);
    this.dogs.forEach((d, i) => this.placeDog(i, d.was));
  }
  /** the past has changed. Find the moment on the real path of this ball that fits what was on screen (o) best, and go on from there */
  relag(s, o) {
    const now = this.nowAt(),
      j = bAt(s),
      i = pAt(s),
      leap = this.leapOf(s),
      // a jump that has been drawn is never drawn again
      lo = Math.max(
        this.first(),
        Math.ceil(now) - MOST,
        leap >= 0 && Math.abs(leap - this.leapt[s]) <= FUZZ ? leap : 0,
      ),
      up = (t) => {
        const m = this.states[t % S][j + BI_.mode];
        return m === BALL.FLY || m === BALL.LOOSE;
      },
      off = (t) => up(t) || this.states[t % S][i + PI_.thr] > 0;
    let lag = this.lag[s];
    if (o.mode === BALL.HAND) {
      if (o.loose) return;
      // a throw we did not know of: it starts now, arm swing and all. Only if it began before the moment on screen: a later one
      // will be drawn when we get there, and an earlier flight was over already
      let t = clampN(Math.floor(o.at), lo, this.cur);
      if (!off(t)) return;
      while (t > lo && off(t - 1)) t--;
      if (t === lo && off(t)) return; // it was never in the hand: the catch we drew did not happen. Just go on
      lag = Math.max(lag, now - t);
    } else if (o.mode === BALL.FLY || o.mode === BALL.LOOSE) {
      let best = Infinity,
        L = 0;
      for (let t = this.cur - 1; t >= lo; t--) {
        if (!up(t) || !up(t + 1) || this.jumps[(t + 1) % S] & (BALL_JUMP << s)) continue;
        const a = this.states[t % S],
          b = this.states[(t + 1) % S],
          x = a[j + BI_.x],
          y = a[j + BI_.y],
          z = a[j + BI_.z],
          dx = b[j + BI_.x] - x,
          dy = b[j + BI_.y] - y,
          dz = b[j + BI_.z] - z,
          l = dx * dx + dy * dy + dz * dz;
        if (l > 4) continue;
        // where on this bit of the path, and not later than now
        const u = Math.min(
            clampN(l > 1e-9 ? ((o.bx - x) * dx + (o.by - y) * dy + (o.bz - z) * dz) / l : 1, 0, 1),
            Math.max(0, now - t),
          ),
          d = Math.hypot(o.bx - x - dx * u, o.by - y - dy * u, o.bz - z - dz * u) + 0.004 * Math.abs(now - t - u - lag); // a path can cross itself: rather stay near the moment we were at
        if (d < best) {
          best = d;
          L = now - t - u;
        }
      }
      lag = best < Infinity ? Math.max(0, L) : 0;
    } else lag = 0;
    if (lag > this.lag[s] + 0.01)
      this.haste[s] = Math.max(0.05, (lag - this.lateBy[s] * T.net.news) / Math.max(1, T.net.catchup * 60));
    this.lag[s] = lag;
  }
  /**
   * Balls that are drawn late fly a little faster until they have caught up with the news, and with this very moment before we
   * could catch them. Past the news is guesswork: a friend who slams or curves their ball would make it jump by a metre.
   */
  hurry(real) {
    const me = this.sim.players[this.slot];
    for (let s = 0; s < MAXP; s++) {
      if (s === this.slot || !this.sim.players[s].on) {
        this.lag[s] = this.lateBy[s] = 0;
        continue;
      }
      const b = this.sim.balls[s],
        late = clampN(this.nowAt() - this.logs[s].to - 1, 0, T.net.max);
      this.lateBy[s] += (late - this.lateBy[s]) * Math.min(1, real * (late > this.lateBy[s] ? 20 : 0.5));
      let k = this.haste[s],
        to = this.lateBy[s] * T.net.news,
        most = T.net.rush - 1; // never much too fast, except when it is within our reach
      if (b.mode === BALL.HAND && this.lag[s] < to) this.lag[s] = Math.min(to, this.lag[s] + real * 60); // nobody can see it
      if (me.on && me.share && b.mode > BALL.HAND) {
        const x = me.x - b.x,
          y = me.y + 1.18 - b.y,
          z = me.z - b.z,
          d = Math.max(Math.hypot(x, y, z), 0.01),
          near = d - T.share.open - 0.4,
          vx = b.vx - me.vx,
          vy = b.vy - me.vy,
          vz = b.vz - me.vz,
          v = (x * vx + y * vy + z * vz) / d,
          pass = Math.sqrt(Math.max(0, d * d - (d * d * v * v) / Math.max(1e-6, vx * vx + vy * vy + vz * vz))); // how far it will miss us
        if (near <= 0) (k = Math.max(k, this.lag[s] / 3)), (to = 0), (most = Infinity);
        else if (v > 0.5 && pass < T.share.open + 0.6 && (near / v) * 60 < 30)
          (k = Math.max(k, this.lag[s] / Math.max(3, (near / v) * 60))), (to = 0);
      }
      if (this.lag[s] > to) this.lag[s] = Math.max(to, this.lag[s] - Math.min(k, most) * real * 60);
      else this.lag[s] = Math.min(to, this.lag[s] + 0.12 * real * 60);
    }
  }
  /** the state in which this person's last jump from one place to another ended, or -1 if we no longer remember one */
  leapOf(s) {
    for (let t = this.cur, end = this.first(); t > end; t--) if (this.jumps[t % S] & (1 << s)) return t;
    return -1;
  }
  /**
   * Somebody changed places with their ball. That is a cut, not a correction: whatever still had to be smoothed belongs to the old
   * place, and the ball stops lagging behind, so that both are gone and both are there in the same picture. The same if a jump
   * that was drawn turns out not to have happened.
   */
  leap() {
    for (let s = 0; s < MAXP; s++) {
      const t = this.leapOf(s),
        was = this.leapt[s];
      if (t < 0 ? was <= this.first() : Math.abs(t - was) <= FUZZ) {
        if (t >= 0) this.leapt[s] = t;
        continue;
      }
      const e = this.err[s];
      this.leapt[s] = t;
      this.leaps[s]++;
      e.x = e.y = e.z = 0;
      if (t >= 0 && !(this.jumps[t % S] & (BALL_JUMP << s))) continue; // only the body: the ball flies on
      e.bx = e.by = e.bz = 0;
      if (t >= 0) this.lag[s] = Math.min(this.lag[s], Math.max(0, this.nowAt() - t));
    }
  }
  /** the truth moved: keep drawing where we were, and let the difference fade */
  correct() {
    const q = (this.tmp ||= {});
    for (let s = 0; s < MAXP; s++) {
      const a = this.seen[s],
        e = this.err[s];
      if (!a.on || !this.sim.players[s].on || s === this.slot) this.lag[s] = 0;
      else this.relag(s, a);
      this.place(s, q);
      if (!a.on || !q.on) {
        e.x = e.y = e.z = e.yaw = e.bx = e.by = e.bz = 0;
        continue;
      }
      const d = Math.hypot(a.x - q.x, a.y - q.y, a.z - q.z),
        fly = a.mode > BALL.HAND && q.mode > BALL.HAND, // in a hand it is drawn at the hand
        c = fly ? Math.hypot(a.bx - q.bx, a.by - q.by, a.bz - q.bz) : 0;
      e.x += a.x - q.x;
      e.y += a.y - q.y;
      e.z += a.z - q.z;
      e.yaw = wrap(e.yaw + a.yaw - q.yaw);
      if (fly) {
        e.bx += a.bx - q.bx;
        e.by += a.by - q.by;
        e.bz += a.bz - q.bz;
      } else e.bx = e.by = e.bz = 0;
      if (Math.hypot(e.x, e.y, e.z) > T.net.snap) e.x = e.y = e.z = e.yaw = 0;
      if (Math.hypot(e.bx, e.by, e.bz) > T.net.snap) e.bx = e.by = e.bz = 0;
      if (s === this.slot || !this.measure || Math.abs(this.leapOf(s) - this.leapt[s]) > FUZZ) continue;
      if (d > 0.002) this.stats.body.push(d);
      if (c > 0.002) this.stats.ball.push(c);
    }
    this.dogs.forEach(({ was, err }, i) => {
      this.placeDog(i, q);
      for (const f of DOGAT) err[f] = was.on && q.on ? err[f] + was[f] - q[f] : 0;
      err.yaw = wrap(err.yaw);
      if (Math.hypot(err.x, err.y, err.z) > T.net.snap) for (const f of DOGAT) err[f] = 0;
    });
  }
  /** where a dog is right now, between the last two ticks */
  placeDog(i, o) {
    const a = this.states[(this.cur > this.old ? this.cur - 1 : this.cur) % S],
      d = this.sim.dogs[i],
      j = dAt(i),
      k = a[j + DON] ? this.alpha : 1;
    for (const f of DOGAT) o[f] = a[j + DI[f]] + (d[f] - a[j + DI[f]]) * k;
    o.yaw = d.yaw - wrap(d.yaw - a[j + DI.yaw]) * (1 - k);
    o.on = !!d.on;
    return o;
  }
  /** where to draw a dog: { x, y, z, yaw }. A correction of the past fades, as it does for people */
  dog(i) {
    const { err, view } = this.dogs[i];
    this.placeDog(i, view);
    for (const f of DOGAT) view[f] += err[f];
    return view;
  }
  view(slot) {
    const v = this.views[slot],
      e = this.err[slot];
    this.place(slot, v);
    v.p = this.sim.players[slot];
    v.b = this.sim.balls[slot];
    v.leaps = this.leaps[slot];
    v.x += e.x;
    v.y += e.y;
    v.z += e.z;
    v.yaw += e.yaw;
    v.bx += e.bx;
    v.by += e.by;
    v.bz += e.bz;
    return v;
  }
  // ---------- events ----------
  fire(e, sure) {
    for (const f of this.ears)
      try {
        f(e, sure);
      } catch (x) {
        console.error(x);
      }
  }
  /** match what happened now with what people were already told. from: the first tick that was played again */
  match(from) {
    for (const r of this.recs) r.hit = r.tick < from && !r.gone;
    const alike = (r, e) =>
      !r.hit &&
      r.e.slot === e.slot &&
      r.e.type === e.type &&
      (e.type !== 'hit' || r.e.e.s === e.e.s) &&
      r.e.what === e.what &&
      r.e.id === e.id;
    const fresh = [];
    for (let t = from; t < this.cur; t++)
      for (const e of this.evs[t % S]) {
        const r = this.recs.find((q) => q.tick === t && alike(q, e));
        if (r) this.link(r, e);
        else fresh.push(e);
      }
    for (const e of fresh) {
      let r = null;
      for (const q of this.recs)
        if (
          alike(q, e) &&
          Math.abs(q.tick - e.tick) <= FUZZ &&
          (!r || Math.abs(q.tick - e.tick) < Math.abs(r.tick - e.tick))
        )
          r = q;
      if (r) this.link(r, e);
      else {
        let key = `${e.slot}:${e.type}:${e.tick}`,
          n = 1;
        while (this.recs.some((q) => q.key === key)) key = `${e.slot}:${e.type}:${e.tick}#${++n}`;
        const q = { e: null, tick: 0, key, told: false, hit: true };
        this.link(q, e);
        this.recs.push(q);
      }
    }
    // an event that is gone may only have moved to a tick we have not played yet: wait a little before taking it back
    let k = 0;
    for (const r of this.recs) {
      if (!r.hit) {
        r.gone = true;
        if (this.cur - r.tick > FUZZ || r.tick < this.sure) {
          if (r.told) this.fire({ type: 'undo', slot: r.e.slot, tick: r.tick, key: r.key, of: r.e }, false);
          continue;
        }
      }
      this.recs[k++] = r;
    }
    this.recs.length = k;
  }
  link(r, e) {
    r.hit = true;
    r.gone = false;
    r.e = e;
    r.tick = e.tick;
    e.key = r.key;
    e.first = !r.told;
  }
  // ---------- the truth ----------
  /** the last tick up to which every command is known */
  known() {
    if (this.host) return (this.closed = Math.max(this.closed, this.cur + LEAD - 1));
    if (this.seq >= this.told.seq) this.closed = Math.max(this.closed, this.told.closed);
    return this.closed;
  }
  confirm() {
    const cl = this.known();
    while (this.sure < this.cur && this.sure <= cl) {
      const t = this.sure;
      let ok = true;
      for (let s = 0; s < MAXP && ok; s++) if (this.alive(s, t) && this.logs[s].to < t) ok = false;
      if (!ok) break;
      this.seal(t);
      this.sure = t + 1;
      if (this.sure % CHECK === 0) this.check();
    }
  }
  seal(t) {
    const evs = this.evs[t % S];
    for (const e of evs) {
      const i = this.recs.findIndex((r) => r.e === e);
      if (i >= 0) this.recs.splice(i, 1);
      this.fire(e, true);
    }
    const cmds = this.cmds.get(t) || NONE;
    for (const c of cmds) if (c.type === 'tune') this.tuned = this.withTune(this.tuned, c);
    while (this.tunes.length && this.tunes[0].tick <= t && this.tunes[0].tick < t - S) this.tunes.shift();
    if (this.rules) {
      const o = this.states[(t + 1) % S];
      const S_ = (this.reads ||= {
        p: (s, f) => this.reads.o[pAt(s) + PI_[f]],
        b: (s, f) => this.reads.o[bAt(s) + BI_[f]],
        d: (i, f) => this.reads.o[dAt(i) + DI[f]],
      });
      S_.o = o;
      this.rules.tick(
        t,
        cmds,
        evs,
        S_,
        (type, slot, more) => {
          const c = { type, slot, tick: t + LAG, ...more },
            l = this.acts.get(c.tick);
          if (l) l.push(c);
          else this.acts.set(c.tick, [c]);
        },
        (what, slot, more) => {
          this.fire(
            { type: 'rule', what, slot, tick: t, key: `${slot}:rule-${what}:${t}`, first: true, ...more },
            true,
          );
        },
      );
    }
    this.acts.delete(t);
    if (t % 64 === 0) for (const k of this.cmds.keys()) if (k < t - M * 2) this.cmds.delete(k);
  }
  withTune(o, c) {
    const [g, k] = c.path.split('.'),
      r = JSON.parse(JSON.stringify(o)),
      f = GROUPS[g]?.fields[k];
    if (!f || !GROUPS[g].sim) return o;
    if (c.v === f.def) {
      if (r[g]) delete r[g][k];
      if (r[g] && !Object.keys(r[g]).length) delete r[g];
    } else (r[g] ||= {})[k] = c.v;
    return r;
  }
  /** a confirmed moment, kept: to compare with the others, and to give to whoever joins */
  check() {
    const t = this.sure,
      old = this.checks.length >= 10 ? this.checks.shift() : { state: new Float64Array(SIZE) };
    old.tick = t;
    old.state.set(this.states[t % S]);
    old.rules = this.rules ? this.rules.save() : '';
    old.acts = [...this.acts.values()].flat().filter((c) => c.tick >= t);
    old.tune = this.tuned;
    old.base = this.logs.map((l, s) => (this.alive(s, t - 1) || this.alive(s, t) ? listIn(l.at(t - 1)) : null));
    old.live = this.live.map((l) => (t < l.to ? (l.from < Infinity ? l.from : -1) : -1));
    old.seq = 0;
    old.hash = hashText(old.rules, hashOf(old.state));
    old.told = false;
    this.checks.push(old);
    this.onCheck?.(old);
    this.compare();
  }
  /** host: everything somebody needs to be exactly where we were at a confirmed tick */
  sendState(slot, tick, why = 'join') {
    const p = this.peers.get(slot);
    if (!p) return;
    let c = this.checks.find((q) => q.tick === tick) || this.checks[this.checks.length - 1];
    if (!c) {
      this.check(); // the very start
      c = this.checks.pop();
      if (c.tick % CHECK === 0) this.checks.push(c);
    }
    const now = this.clock();
    if (now - p.snapAt < 700) return;
    p.snapAt = now;
    p.fresh = true;
    // they may no longer know what they sent, so spell out what stands for them (2: not decided by us)
    this.over[slot].forEach((v, i, a) => (a[i] = v || 2));
    p.ack.fill(c.tick - 1);
    // commands from here on that are already given
    const cmds = [...this.cmds.values()].flat().filter((q) => q.tick >= c.tick);
    const info = {
      why,
      tick: c.tick,
      rules: c.rules,
      acts: c.acts,
      tune: c.tune,
      base: c.base,
      live: c.live,
      cmds,
      seq: this.seq,
      hash: c.hash,
    };
    for (const part of pieces(++this.snapId & 65535, c.state, info)) this.tell(slot, part);
  }
  snapId = 0;
  /** guest: take the host's state as the truth */
  loadState({ state, info }) {
    const t = info.tick;
    if (!clean.isTick(t) || state[0] !== t || typeof info.rules !== 'string' || !Number.isInteger(info.seq))
      throw new Bad('state');
    const mine = this.checks.find((c) => c.tick === t);
    if (info.why === 'desync' && mine) {
      const l = differ(mine.state, state),
        rep = { tick: t, first: l[0]?.field ?? (mine.rules === info.rules ? 'nothing' : 'rules'), fields: l };
      if (mine.rules !== info.rules) rep.rules = [mine.rules.slice(0, 400), info.rules.slice(0, 400)];
      this.reports.push(rep);
      if (this.reports.length > 8) this.reports.shift();
      this.onReport?.(rep);
      console.warn('desync at tick', t, 'first difference:', rep.first, rep.fields[0]);
      this.tell(this.boss, { t: 'report', first: rep.first, tick: t });
    }
    const was = this.ready && this.cur;
    if (was) this.remember();
    this.states[t % S].set(state);
    this.snap.load(state);
    this.old = this.sure = this.cur = t;
    this.dirty = Infinity;
    this.cmds.clear();
    this.acts.clear();
    this.tunes.length = 0;
    this.tuned = clean.tuning(info.tune);
    this.useTuning(this.tuned);
    this.closed = t - 1;
    for (let s = 0; s < MAXP; s++) {
      const f = info.live?.[s],
        l = this.live[s],
        log = this.logs[s];
      l.from = Number.isInteger(f) && f >= 0 ? f : Infinity;
      l.to = Infinity;
      log.to = t - 1;
      copyIn(log.at(t - 1), cleanInput(info.base?.[s]) || blank());
    }
    if (this.made < t - 1 || this.made > t + 200) {
      this.made = t - 1;
      copyIn(this.mine.at(t - 1), this.logs[this.slot].at(t - 1));
    }
    this.seq = 0;
    for (const c of (info.cmds || []).slice(0, 200)) {
      const q = clean.command(c);
      if (q && q.tick >= t) this.addCmd(q);
    }
    this.seq = info.seq;
    for (const a of (info.acts || []).slice(0, 64)) {
      const c = clean.act(a);
      if (!c) continue;
      const l = this.acts.get(c.tick);
      if (l) l.push(c);
      else this.acts.set(c.tick, [c]);
    }
    if (this.rules && info.rules) this.rules.load(info.rules);
    for (const r of this.recs)
      if (r.told) this.fire({ type: 'undo', slot: r.e.slot, tick: r.tick, key: r.key, of: r.e }, false);
    this.recs.length = 0;
    this.checks.length = 0;
    this.evs.fill(NONE);
    this.jumps.fill(0);
    this.leapt.fill(-1);
    this.redo = undefined;
    this.fixing = 0;
    this.ready = true;
    this.jumped = !!was; // smooth over it once we have caught up
    for (const [k, c] of [...this.early]) {
      this.early.delete(k);
      this.gotCmd(c);
    }
    if (!was) this.onReady?.();
  }
  compare() {
    if (this.host || !this.theirs) return;
    const c = this.checks.find((q) => q.tick === this.theirs.tick);
    if (!c || c.told) return;
    c.told = true;
    if (c.hash === this.theirs.hash) return;
    this.stats.desync++;
    if (this.clock() - (this.fixing || -1e9) < 1500) return;
    this.fixing = this.clock();
    this.tell(this.boss, { t: 'desync', tick: c.tick });
  }
  // ---------- messages on the reliable channel ----------
  gotCmd(raw) {
    const c = clean.command(raw);
    if (!c) throw new Bad('command');
    if (!this.ready || c.seq > this.seq + 1) {
      if (this.early.size < 200) this.early.set(c.seq, c);
      return;
    }
    if (c.seq <= this.seq) return;
    if (c.tick < this.sure) return this.lostTrack('a command came too late');
    this.addCmd(c);
    const n = this.early.get(c.seq + 1);
    if (n) {
      this.early.delete(n.seq);
      this.gotCmd(n);
    }
  }
  /** guest: something does not add up. Ask for the whole state */
  lostTrack(why) {
    if (this.host || this.clock() - (this.fixing || -1e9) < 1500) return;
    this.fixing = this.clock();
    this.why = why;
    this.tell(this.boss, { t: 'desync', tick: -1 });
  }
  /** m: an object (from JSON) or bytes. Returns true if it was ours */
  message(slot, m) {
    try {
      if (m instanceof Uint8Array) {
        if (this.host || slot !== this.boss) return false;
        const q = this.joiner.add(m);
        if (q) this.loadState(q);
        return true;
      }
      if (!m || typeof m !== 'object') return false;
      if (this.host) {
        const p = this.peers.get(slot);
        if (!p) return false;
        if (m.t === 'desync') {
          this.stats.desync++;
          this.sendState(slot, m.tick, 'desync');
          return true;
        }
        if (m.t === 'report') {
          this.reports.push({ from: slot, tick: m.tick | 0, first: clean.text(m.first, 40) });
          if (this.reports.length > 8) this.reports.shift();
          return true;
        }
        if (m.t === 'ask') {
          // people may only speak for themselves, and not a hundred times a second
          const now = this.clock();
          p.asks = (p.asks || []).filter((t) => now - t < 1000);
          if (p.asks.length >= 8 || !['call', 'give', 'spot'].includes(m.c?.type)) return true;
          p.asks.push(now);
          if (m.c.type === 'call' && m.c.call && !clean.call(m.c.call, this.callable)) return true;
          this.issue({ ...m.c, slot });
          this.onAsk?.(slot, m.c);
          return true;
        }
        return false;
      }
      if (slot !== this.boss) return false;
      if (m.t === 'cmd') {
        this.gotCmd(m.c);
        return true;
      }
    } catch (e) {
      this.stats.bad++;
      this.lastBad = String(e);
      return true;
    }
    return false;
  }
  callable = () => true;
  // ---------- packets on the fast channel ----------
  head(w, p, kind) {
    const now = this.clock();
    w.n = 0;
    w.u8(kind);
    w.u16((p.out = (p.out + 1) & 65535));
    w.u32(this.cur);
    w.u8(clampN(this.acc / TICK, 0, 1) * 200);
    w.u32(Math.round(now) >>> 0);
    w.u32(p.stamp);
    w.u16(p.stampAt ? Math.min(65535, now - p.stampAt) : 65535);
  }
  readHead(r, p) {
    const now = this.clock(),
      h = (this.h ||= {});
    h.seq = r.u16();
    h.cur = r.u32();
    h.frac = r.u8() / 200;
    h.stamp = r.u32();
    h.echo = r.u32();
    h.hold = r.u16();
    if (h.cur > 2 ** 31) throw new Bad('tick');
    const step = (h.seq - p.seq) & 65535;
    h.fresh = p.seq < 0 || (step > 0 && step < 32768);
    if (h.fresh) {
      if (p.seq >= 0) p.loss += (1 - 1 / Math.min(step, 60) - p.loss) * 0.02;
      p.seq = h.seq;
      p.stamp = h.stamp;
      p.stampAt = now;
    }
    p.heard = now;
    h.rtt = -1;
    if (h.hold < 65535) {
      const rtt = ((Math.round(now) >>> 0) - h.echo - h.hold) | 0;
      if (rtt >= 0 && rtt < 5000) {
        h.rtt = rtt;
        p.jit += (Math.abs(rtt - p.rtt) - p.jit) * 0.05;
        p.rtt = p.rtt ? p.rtt + (rtt - p.rtt) * 0.08 : rtt;
      }
    }
    return h;
  }
  /** bytes from somebody. Anything odd is counted and thrown away */
  packet(slot, a) {
    const p = this.peers.get(slot);
    if (!p || !(a instanceof Uint8Array)) return;
    this.stats.in += a.length;
    p.bytes = (p.bytes || 0) + a.length;
    // nobody honest sends more than about 60 a second
    const now = this.clock();
    if (now - p.countAt > 1000) (p.countAt = now), (p.count = 0);
    if (++p.count > 400 || a.length > MAXPACK) return void this.stats.bad++;
    try {
      const r = new Reader(a),
        k = r.u8();
      if (this.host && k === KIND.GUEST) this.fromGuest(slot, p, r);
      else if (!this.host && k === KIND.HOST && slot === this.boss) this.fromHost(p, r);
      else throw new Bad('kind');
    } catch (e) {
      this.stats.bad++;
      this.lastBad = String(e);
      if (!(e instanceof Bad)) throw e;
    }
  }
  fromGuest(slot, p, r) {
    const h = this.readHead(r, p),
      low = r.u32(),
      acks = (this.acks ||= new Float64Array(MAXP));
    for (let s = 0; s < MAXP; s++) acks[s] = low + r.u8() - 1;
    const from = r.u32();
    if (low > this.cur + 300 || from > this.cur + 300) throw new Bad('from the future');
    if (h.fresh && low > 0) {
      p.ack.set(acks);
      p.fresh = false;
    }
    const log = this.logs[slot];
    if (!this.alive(slot, Math.max(from, this.live[slot].from))) return;
    if (from > log.to + 1) throw new Bad('a gap'); // too much was lost: decide() will fill it
    // the first tick's changes are counted from what we have for the tick before, so we must have it
    if (from < this.live[slot].from) return; // they have not heard yet that they joined
    if (from < log.to - M + 70) throw new Bad('too old');
    // what they sent for ticks we decided ourselves is not what stands, but their next changes are counted from it
    const at = (p.base ||= blank());
    copyIn(at, { b: r.u16(), mx: r.u8() - 128, mz: r.u8() - 128, yaw: r.u16(), pitch: 0, ax: 0, ay: 0, az: 0 });
    at.pitch = r.u16() - 32768;
    at.ax = r.u16() - 32768;
    at.ay = r.u16() - 32768;
    at.az = r.u16() - 32768;
    if (at.mx < -127 || at.mz < -127) throw new Bad('stick');
    let late = 0;
    const last = getTicks(r, at, from, (t, i) => {
      if (t > this.cur + 60) throw new Bad('from the future');
      if (t === log.to + 1) {
        this.over[slot][mod(t)] = 0;
        this.learn(slot, t, i);
      } else if (t <= log.to && this.over[slot][mod(t)] === 1) late++;
      return i;
    });
    r.end();
    if (late) this.stats.late += late;
    p.last = Math.max(p.last, last);
  }
  fromHost(p, r) {
    const h = this.readHead(r, p),
      now = this.clock();
    const closed = r.u32() - 1,
      seq = r.num(),
      ct = r.u32(),
      hash = r.u32(),
      far = r.u8() / 8,
      paused = r.u8(),
      wait = r.u8();
    if (closed > h.cur + 1000) throw new Bad('closed');
    if (h.rtt >= 0) {
      // the host's clock, by the quickest of the recent answers: that one was held up least
      p.clocks.push({ rtt: h.rtt, at: now, off: h.cur + h.frac + (h.rtt / 2 - now) * SPLIT });
      if (p.clocks.length > 90) p.clocks.shift();
    }
    if (h.fresh) {
      this.far = far;
      this.paused = !!paused;
      this.wait = clampN(wait, 1, 14);
      if (closed > this.told.closed || seq > this.told.seq) this.told = { closed, seq };
      if (ct) this.theirs = { tick: ct, hash };
    }
    if (!this.ready) return;
    const n = r.u8();
    if (n > MAXP) throw new Bad('people');
    for (let k = 0; k < n; k++) {
      const s = r.u8(),
        from = r.u32();
      if (s >= MAXP) throw new Bad('slot');
      const log = this.logs[s],
        known = this.live[s].from < Infinity;
      if (from > this.sure + M || from < 1) throw new Bad('tick');
      // we have not heard yet that they joined, or have no longer (or not yet) the tick these changes count from
      const usable = known && from <= log.to + 1 && from > log.to - M + RUN + 2;
      getTicks(r, usable ? log.at(from - 1) : blank(), from, (t, i, yours) => {
        if (!usable) return i;
        if (yours) {
          if (s !== this.slot || t > this.made) throw new Bad('not mine');
          i = t <= log.to ? log.at(t) : this.mine.at(t);
        } else if (s === this.slot && t > log.to && t <= this.made) this.missed++; // we were too late, and the host decided
        return this.learn(s, t, i);
      });
      if (usable && s === this.slot && this.made < log.to) this.behind();
    }
    r.end();
    if (this.theirs) this.compare();
  }
  /** the host had to decide for us: our inputs come too late */
  behind() {
    this.made = this.logs[this.slot].to;
    copyIn(this.mine.at(this.made), this.logs[this.slot].at(this.made));
  }
  post() {
    this.sentAt = this.clock();
    if (this.host) for (const [s, p] of this.peers) this.toGuest(s, p);
    else {
      const p = this.peers.get(this.boss);
      if (p) this.toHost(p);
    }
  }
  toHost(p) {
    const w = this.w,
      me = this.logs[this.slot];
    this.head(w, p, KIND.GUEST);
    let low = Infinity;
    for (let s = 0; s < MAXP; s++)
      if (this.live[s].from < Infinity && this.live[s].to > this.sure) low = Math.min(low, this.logs[s].to + 1);
    if (!this.ready || low === Infinity) low = 0;
    w.u32(low);
    for (let s = 0; s < MAXP; s++) w.u8(low ? clampN(this.logs[s].to + 1 - low, 0, 255) : 0);
    const from = Math.max(me.to + 1, this.made - RUN + 1, 1);
    w.u32(this.ready ? from : 0);
    if (this.ready) {
      const b = this.mine.at(from - 1);
      w.u16(b.b);
      w.u8(b.mx + 128);
      w.u8(b.mz + 128);
      w.u16(b.yaw);
      w.u16(b.pitch + 32768);
      w.u16(b.ax + 32768);
      w.u16(b.ay + 32768);
      w.u16(b.az + 32768);
      putTicks(w, (t) => this.mine.at(t), b, from, this.made, MAXPACK - w.n - 4);
    }
    this.out(this.boss, p, w);
  }
  toGuest(slot, p) {
    const w = this.w;
    this.head(w, p, KIND.HOST);
    this.closed = Math.max(this.closed, this.cur + LEAD - 1);
    w.u32(this.closed + 1);
    w.num(this.seq);
    const c = this.checks[this.checks.length - 1];
    w.u32(c ? c.tick : 0);
    w.u32(c ? c.hash : 0);
    let far = 0;
    for (const [s, q] of this.peers) if (s !== slot) far = Math.max(far, (q.rtt / 2 + q.jit) * SPLIT);
    w.u8(Math.min(255, far * 8));
    w.u8(this.paused ? 1 : 0);
    w.u8(this.wait || 5);
    const at = w.n;
    w.u8(0);
    let n = 0,
      left = 0;
    for (let s = 0; s < MAXP; s++) if (this.live[s].from < Infinity && this.live[s].to > this.sure - M) left++;
    // start with a different person each time, so nobody is always the one who does not fit
    for (let j = 0; j < MAXP; j++) {
      const s = (j + p.out) % MAXP;
      if (this.live[s].from === Infinity || this.live[s].to <= this.sure - M) continue;
      const log = this.logs[s],
        from = Math.max(p.ack[s] + 1, this.live[s].from, 1),
        room = Math.floor((MAXPACK - w.n) / left--) - 5;
      const to = Math.min(log.to, this.live[s].to - 1);
      if (from > to || room < 24) continue;
      if (from < log.to - M + 40) {
        this.sendState(slot); // they missed more than we remember
        continue;
      }
      w.u8(s);
      w.u32(from);
      const mark = this.over[s];
      putTicks(w, (t) => log.at(t), log.at(from - 1), from, to, room, s === slot ? (t) => !mark[mod(t)] : null);
      n++;
    }
    w.a[at] = n;
    this.out(slot, p, w);
  }
  out(slot, p, w) {
    this.stats.out += w.n;
    p.sent = (p.sent || 0) + w.n;
    this.send(slot, w.done());
  }
  // ---------- time ----------
  /** guest: the tick the host is playing at this moment, or null */
  hostTick(now) {
    const p = this.peers.get(this.boss);
    if (!p?.clocks.length) return null;
    let best = p.clocks[0];
    for (const c of p.clocks) if (c.rtt + (now - c.at) * 0.004 < best.rtt + (now - best.at) * 0.004) best = c;
    return best.off + now * SPLIT;
  }
  /** input delay follows the connection: up at once, down slowly */
  tuneDelay(now) {
    let me = 0,
      jit = 0;
    if (!this.host) {
      const p = this.peers.get(this.boss);
      if (p) (me = (p.rtt / 2) * SPLIT), (jit = p.jit * SPLIT);
    } else
      for (const p of this.peers.values())
        (me = Math.max(me, (p.rtt / 2) * SPLIT)), (jit = Math.max(jit, p.jit * SPLIT));
    const way = me + this.far + jit;
    let need = way - T.net.reach; // so that nobody has to guess us too far ahead
    if (!this.host) {
      // and so that we reach the host while it still waits for us: the way there, unsteadiness, and a frame at either end
      need = Math.max(need, me + jit * 2 + 1.5 - (this.wait || 5));
      // whatever we calculated, if the host keeps deciding for us we are too late
      if (now - this.missAt > 500) {
        if (this.missed >= 3)
          (this.push = Math.min(T.net.delayMax, Math.max(this.push, this.delay) + 1)), (this.pushAt = now);
        else if (this.push && now - this.pushAt > 10000) (this.push = this.push - 1), (this.pushAt = now);
        this.missed = 0;
        this.missAt = now;
      }
      need = Math.max(need, this.push);
    }
    const want = clampN(Math.ceil(need), T.net.delay, Math.max(T.net.delay, T.net.delayMax));
    this.born ??= now;
    if (now - this.born < 1500) this.delay = Math.max(this.delay, want);
    else if (want > this.delay && now - (this.delayAt || 0) > 250) (this.delay = this.delay + 1), (this.delayAt = now);
    else if (want < this.delay && now - (this.delayAt || 0) > 2500) (this.delay = this.delay - 1), (this.delayAt = now);
  }
  /**
   * Every frame. dt is not used: real time is, because online nobody can slow down or stop the world.
   * inputs: Map or array of slot -> packed input; only our own is looked at. Returns how many new ticks were played.
   */
  advance(dt, inputs) {
    const now = this.clock(),
      real = this.last === null ? 0 : clampN((now - this.last) / 1000, 0, 0.25);
    this.last = now;
    if (this.closedDown) return 0;
    if (!this.ready) {
      if (now - this.sentAt > 100) this.post();
      return 0;
    }
    if (this.host) this.decide();
    if (this.dirty < this.cur) this.rollback();
    // how fast our clock runs
    let burst = 0;
    this.rate = 1;
    if (!this.host) {
      const h = this.hostTick(now);
      if (h !== null) {
        const e = (this.lagging = h - (this.cur + this.acc / TICK));
        if (e > 10) burst = Math.min(24, Math.floor(e));
        else if (e < -20) this.rate = 0.5;
        else {
          const most = Math.abs(e) > 3 ? T.net.drift * 3 : T.net.drift;
          this.rate = 1 + clampN(e * 0.03, -most, most);
        }
      }
    }
    const i = inputs instanceof Map ? inputs.get(this.slot) : inputs?.[this.slot];
    if (i) copyIn((this.hand ||= blank()), i);
    const lead = this.cur - this.sure;
    if (lead > T.net.max) this.rate = Math.min(this.rate, 0.6); // out on a limb: slow down before we have to stop
    this.acc += real * this.rate + burst * TICK;
    let n = 0;
    const from = this.redo ?? this.cur;
    while (this.acc >= TICK && n < (burst ? 26 : 16)) {
      if (this.cur - this.sure >= T.net.max + OVER) {
        this.confirm_(from);
        if (this.cur - this.sure >= T.net.max + OVER) {
          // nothing true has come for a long while. Stand still, and do not save up time
          this.stats.stalled++;
          this.acc = Math.min(this.acc, TICK);
          this.stuck = this.stuck || now;
          break;
        }
      }
      this.stuck = 0;
      this.acc -= TICK;
      if (this.hand && this.alive(this.slot, this.cur + this.delay)) {
        this.sample(this.hand);
        this.hand.b &= ~PRESS; // one press is one press, however many ticks this frame has
      }
      this.step();
      n++;
      if (burst && this.cur - this.sure > S - 8) this.confirm_(from);
    }
    if (n >= 16 && !burst) this.acc = 0;
    this.alpha = clampN(this.acc / TICK, 0, 1);
    this.confirm_(from);
    this.redo = undefined;
    if (this.jumped && !burst) {
      this.jumped = false;
      this.correct();
    }
    this.hurry(real);
    this.leap();
    this.fade(real);
    if (n || now - this.sentAt > 50) {
      this.tuneDelay(now);
      this.post();
    }
    return n;
  }
  /** tell people what happened, in the right order: what is certain first */
  confirm_(from) {
    this.match(Math.max(Math.min(from, this.redo ?? from), this.sure));
    this.confirm();
    for (const r of this.recs)
      if (!r.told && !r.gone) {
        r.told = true;
        this.fire(r.e, false);
        r.e.first = false;
      }
  }
  fade(dt) {
    const k = Math.exp((-2.3 * dt) / T.net.smooth); // a tenth is left after `smooth` seconds
    for (const e of this.fading)
      for (const f in e) {
        e[f] *= k;
        if (e[f] < 1e-4 && e[f] > -1e-4) e[f] = 0;
      }
  }
  // ---------- when the host leaves ----------
  /** what we know for certain that others may not. For whoever becomes the host */
  knowledge() {
    const from = Math.max(1, this.sure - 40),
      logs = {};
    for (let s = 0; s < MAXP; s++)
      if (this.live[s].from < Infinity && this.logs[s].to >= from) {
        const l = [],
          a = Math.max(from, this.live[s].from);
        for (let t = a; t <= this.logs[s].to; t++) l.push(listIn(this.logs[s].at(t)));
        logs[s] = [a, l];
      }
    return {
      sure: this.sure,
      seq: this.seq,
      cmds: [...this.cmds.values()].flat().filter((c) => c.tick >= from),
      logs,
    };
  }
  /** the new host adds what somebody else knows. True inputs are the same everywhere, so the order does not matter */
  merge(k) {
    if (!k || typeof k !== 'object') return;
    try {
      const cmds = (Array.isArray(k.cmds) ? k.cmds.slice(0, 200) : []).map(clean.command).filter(Boolean);
      for (const c of cmds.sort((a, b) => a.seq - b.seq))
        if (c.seq === this.seq + 1 && c.tick >= this.sure) this.addCmd(c);
      for (const [s, q] of Object.entries(k.logs || {})) {
        if (!clean.isSlot(+s) || !Array.isArray(q) || !clean.isTick(q[0]) || !Array.isArray(q[1])) continue;
        const log = this.logs[s];
        q[1].slice(0, M - 60).forEach((l, j) => {
          const i = cleanInput(l);
          if (i && q[0] + j === log.to + 1 && this.alive(+s, log.to + 1)) this.learn(+s, log.to + 1, i);
        });
      }
    } catch (e) {
      this.stats.bad++;
      this.lastBad = String(e);
    }
  }
  /** we are the host now. slots: who is still here (connected to us) */
  promote(slots) {
    const gone = this.boss;
    this.host = true;
    this.boss = this.slot;
    this.peers.clear();
    this.ready = true;
    // everything the old host might have promised is now for us to decide
    this.closed = Math.max(this.closed, this.told.closed, this.cur + LEAD);
    const log = this.logs[this.slot];
    for (let t = log.to + 1; t <= this.made; t++) this.learn(this.slot, t, this.mine.at(t));
    for (const o of this.over) o.fill(0);
    for (const s of slots) this.peers.set(s, this.newPeer());
    for (let s = 0; s < MAXP; s++)
      if (
        s !== this.slot &&
        this.live[s].from < Infinity &&
        this.live[s].to === Infinity &&
        (s === gone || !this.peers.has(s))
      )
        this.issue({ type: 'leave', slot: s });
    this.last = null;
    this.acc = 0;
    this.checks.length = 0;
    for (const p of this.peers.values()) p.ack.fill(this.sure - 1);
  }
  /** after promote() and merge(): one state for all, so that nobody has to be trusted to agree */
  settle() {
    this.checks.length = 0;
    for (const s of this.peers.keys()) this.sendState(s, undefined, 'handover');
  }
  /** a guest gets a new host */
  follow(slot) {
    this.boss = slot;
    this.peers.clear();
    this.peers.set(slot, this.newPeer());
    this.joiner = new Joiner();
    this.theirs = null;
    this.told = { closed: this.closed, seq: this.seq };
    this.stuck = 0;
  }
  /** guest: the host we talk to */
  connect(boss = this.boss) {
    this.boss = boss;
    const p = this.newPeer();
    // coming back: go on counting. The host may have had packets from us before it said welcome, and would take lower numbers for old news
    p.out = this.peers.get(boss)?.out ?? 0;
    this.peers.set(boss, p);
  }
  // ---------- how is it going ----------
  quality(slot) {
    const p = this.peers.get(this.host ? slot : this.boss);
    if (!p) return { ping: 0, jitter: 0, loss: 0, grade: 'good', here: slot === this.slot };
    const quiet = this.clock() - p.heard,
      g =
        quiet > 1000
          ? 'gone'
          : p.rtt > 180 || p.loss > 0.08 || p.jit > 40
            ? 'bad'
            : p.rtt > 100 || p.loss > 0.03
              ? 'fair'
              : 'good';
    return { ping: Math.round(p.rtt), jitter: Math.round(p.jit), loss: p.loss, grade: g, quiet };
  }
}
const wrap = (d) => {
  d %= 6.283185307179586;
  return d > Math.PI ? d - 6.283185307179586 : d < -Math.PI ? d + 6.283185307179586 : d;
};
