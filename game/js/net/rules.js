// Who has which letter, whose turn it is, and what a throw was worth, when real people play over the network.
//
// Every computer runs these rules by itself, on confirmed ticks only: the same ticks, events and commands in the same order, so all of
// them agree without anybody announcing anything. (Why not let the host announce results? It would be simpler, but every result would
// arrive a journey later than the catch it belongs to, a new host could not take over, and a disagreement would go unnoticed. This way
// the rules are part of the hash that is compared twice a second, and part of what a late joiner receives.)
//
// The rules never touch the simulation directly: by the time a tick is confirmed the present is already a few ticks further. They ask
// with act(), and it happens LAG ticks later, at the same tick everywhere.
import { Judge, risk } from '../shots.js';
import { useOf, rides, ROUND } from '../sim/loan.js';
import { spec } from './clean.js';
import { known } from './cast.js';
import { DOG, MAXD, MAXP } from '../sim/state.js';
import * as Top from './top.js';
export const LAG = 24;
const S45 = 45 * 60,
  WORD = 5;
/** somebody in a confirmed tick, to read like a player or a ball of the simulation */
const face = (read, k) => new Proxy({}, { get: (_, f) => (typeof f === 'string' ? read(k, f) : undefined) });
const plain = { hits: [], back: false, spin: false, air: false, jump: false, into: null, sac: false, free: false };
export class Rules {
  /** o: { surf, place, cf, phys } as the game has them: what can be hit, the bins, where balls get lost, and what drives */
  constructor(o) {
    this.o = o;
    this.cups = (o.place?.col || []).filter((q) => q.t === 'cup');
    this.judges = {};
    this.lag = LAG;
    this.reset();
  }
  reset() {
    this.s = {
      mode: 'free',
      // everybody in the match: { slot, person, letters, pick, spec, meter }. Several people may take turns at one computer: the same slot,
      // person 0, 1, 2 .. They share one body, which becomes them when their turn begins (act 'as')
      n: [],
      set: 0, // index in n
      turn: -1, // slot, and which person there
      person: 0,
      since: 0, // a throw before this tick is still from whoever had the body before
      as: {}, // slot -> person the body is now. Not in here: 0
      phase: '',
      call: null,
      spot: null,
      queue: [],
      till: 0,
      wait: 0,
      ok: false,
      rest: 0, // the tick this match began, for the dogs that lie down until it is over
    };
    // shot: the move and the trick the set shot was made with. Whoever copies it gets them for that turn. lent: they have (2: a move too)
    Object.assign(this.s, { shot: null, lent: 0 });
    Object.assign(this.s, { calls: {}, shots: {}, lost: {}, rally: 0, best: 0 });
    Object.assign(this.s, { top: null, away: {}, keys: {} }); // Top Shot (top.js). away: who has dropped out for the moment
    this.s.runs = {}; // dare runs in free play: slot -> { on, score, lives, n, streak, best }
    this.judges = {};
  }
  save() {
    for (const k in this.s.shots) {
      const j = this.judges[k];
      this.s.shots[k].j = [j.i, j.ground, j.fail, j.last && [j.last.s, j.last.t, !!j.last.did]];
    }
    return JSON.stringify(this.s);
  }
  load(t) {
    this.s = JSON.parse(t);
    for (const q of this.s.n) (q.pick = known(q.pick)), (q.spec = spec(q.spec)); // they become a body later
    this.judges = {};
    for (const k in this.s.shots) this.judge(k);
  }
  judge(k) {
    const q = this.s.shots[k],
      j = (this.judges[k] = new Judge(q.call || plain, this.s.mode === 'top'));
    if (q.j) [j.i, j.ground, j.fail] = q.j;
    if (q.j?.[3]) j.last = { s: q.j[3][0], t: q.j[3][1], did: q.j[3][2] };
    return j;
  }
  /** one confirmed tick. S: { p(slot, field), b(slot, field), d(dog, field) } just after it. act(type, slot): ask for something. say(what, slot, more): tell people */
  tick(t, cmds, events, S, act, say) {
    this.t = t;
    this.S = S;
    this.act = act;
    this.say = say;
    for (const c of cmds) this.order(c);
    const s = this.s; // only now: a new game makes a new one
    if (s.mode === 'top') Top.who(this);
    for (const e of events) this.event(e);
    for (let k = 0; k < MAXP; k++) {
      if (s.shots[k]) this.fly(k);
      this.care(k);
    }
    if (s.mode === 'top') return Top.clock(this);
    if (s.mode !== 'horse' || s.turn < 0) return;
    if (s.wait) {
      if (t >= s.wait) this.next();
    } else if (!s.shots[s.turn] && t > s.till) {
      say('slow', s.turn, { person: s.person });
      if (s.phase === 'set') this.beginSet(s.set + 1);
      else {
        this.letter();
        this.giveBack();
        s.ok = false;
        s.wait = t + 90;
      }
    }
  }
  order(c) {
    const s = this.s;
    if (c.type === 'start') {
      const { calls, runs, away, keys } = s,
        was = s.mode === 'top' ? Top.members(this) : null;
      if (was) Top.settle(this, was); // a game that is broken off gives back what it lent
      const late = s.turn >= 0 && s.since >= this.t ? s.turn : -1; // a loan or a change of body for them is still on its way
      this.reset();
      const q = this.s;
      Object.assign(q, { away, keys });
      q.mode = c.mode;
      q.n = c.who.map((slot, i) => ({
        slot,
        person: c.persons[i],
        letters: 0,
        pick: c.picks[i],
        spec: c.specs[i],
        meter: 0,
      }));
      // enact() made every body the first one with that slot
      for (const p of [...q.n].reverse()) q.as[p.slot] = p.person;
      this.say('start', 0, { mode: c.mode });
      if (c.mode === 'free') {
        q.calls = calls;
        q.runs = runs; // the bests stay, whoever was at it begins again
        for (const r of Object.values(runs)) (r.on = 0), (r.best = Math.max(r.best, r.score));
      }
      if (c.mode === 'horse') {
        q.rest = this.t; // enact() has sent the dogs to lie down
        this.beginSet(0);
      }
      if (c.mode === 'top') Top.begin(this);
      const first = q.n.find((p) => p.slot === late);
      if (first) {
        // it arrives in the new game: put them right just after it
        const { pick, spec } = first;
        this.act('as', late, { pick, spec, meter: 0, ball: c.mode !== 'catch' || c.who[0] === late });
        if (q.turn === late) q.since = this.t + LAG;
      }
    } else if (c.type === 'join') s.keys[c.slot] = c.key || 0;
    else if (c.type === 'away') {
      if (c.away) s.away[c.slot] = 1;
      else delete s.away[c.slot];
    } else if (c.type === 'spot') {
      if (s.mode === 'top') Top.back(this, c.slot);
    } else if (c.type === 'call') {
      if (s.mode === 'horse' && c.slot === s.turn) {
        if (s.phase !== 'set' || s.shots[c.slot] || s.wait) return;
        s.call = c.call;
      } else if (c.call) s.calls[c.slot] = c.call;
      else delete s.calls[c.slot];
      if (s.mode === 'free') this.dared(c.slot, c.call);
      this.say('called', c.slot, { call: c.call });
    } else if (c.type === 'leave') {
      delete s.calls[c.slot];
      delete s.runs[c.slot];
      delete s.shots[c.slot];
      delete s.lost[c.slot];
      delete s.as[c.slot];
      if (!s.n.some((q) => q.slot === c.slot)) return;
      const before = s.n.slice(0, s.set).filter((q) => q.slot === c.slot).length; // everybody at that computer goes
      s.n = s.n.filter((q) => q.slot !== c.slot);
      s.queue = s.queue.filter((q) => q.slot !== c.slot);
      if (s.mode !== 'horse' || s.turn < 0) return;
      s.set -= before;
      if (this.over()) return;
      const set = s.phase === 'set';
      if (!set && c.slot !== s.turn) return;
      if (c.slot === s.turn) s.lent = 0; // it went with them
      if (!set && s.queue.length) this.ask(s.queue.shift());
      else if (c.slot === s.turn || !set) this.beginSet(s.set);
    }
  }
  event(e) {
    const s = this.s,
      k = e.slot,
      q = s.shots[k],
      S = this.S;
    if (e.type === 'throw' && s.mode === 'top') {
      s.shots[k] = Top.thrown(this, k, e);
      return void this.judge(k);
    }
    if (e.type === 'throw') {
      let call = s.calls[k] || null,
        due = false; // does this throw count in the match?
      if (s.mode === 'horse' && k === s.turn && !s.wait && this.t > s.since) {
        due = true;
        call = s.call;
        if (s.phase === 'copy') {
          const dx = S.p(k, 'x') - s.spot[0],
            dz = S.p(k, 'z') - s.spot[2];
          if (dx * dx + dz * dz > 2.6) {
            call = null;
            this.say('notfrom', k);
            if (s.lent === 2) this.act('refill', k); // it did not count, so the lent move is not used up
          }
        } else if (!call) this.say('warmup', k);
        else s.shot = useOf(face(S.p, k), face(S.b, k));
      }
      s.shots[k] = {
        call,
        due,
        t: this.t,
        from: ['x', 'y', 'z'].map((f) => S.p(k, f)),
        back: !!e.back,
        spin: false,
        slow: 0,
        sac: 0,
      };
      this.judge(k);
    } else if (!q) {
      if (e.type === 'steal') this.stolen(e);
    } else if (e.type === 'hit') {
      if (s.mode === 'top') Top.touched(this, q, e.e);
      const j = this.judges[k],
        r = j.feed({ s: e.e.s, p: e.e.p, v: e.e.v, t: e.e.t });
      if (r === 'hit' && q.call && e.e.v >= 0.5)
        this.say('target', k, { i: j.i, of: q.call.hits.length, id: q.call.hits[j.i - 1] });
    } else if (e.type === 'spun') q.spin = true;
    else if (e.type === 'catch' && !e.loose) {
      const c = q.call,
        j = this.judges[k];
      if (s.mode === 'top' && !j.fail) Top.caught(q);
      if (!c) this.end(k, false, 'caught');
      else {
        const flair = (!c.back || q.back) && (!c.spin || q.spin) && (!c.jump || !!e.air),
          ok = j.ready && !j.fail && !c.into && flair;
        this.end(k, ok, ok ? 'caught' : c.into ? 'caughtbin' : j.fail === 'air' ? 'air' : j.ready ? 'flair' : 'early');
      }
    } else if (e.type === 'wet') this.end(k, false, 'wet');
    else if (e.type === 'steal') this.stolen(e);
  }
  /** somebody caught a ball that was not theirs */
  stolen(e) {
    const s = this.s;
    if (s.shots[e.from]) this.end(e.from, false, 'stolen');
    if (s.mode !== 'catch' || !e.keep) return;
    s.rally++;
    s.best = Math.max(s.best, s.rally);
    this.say('rally', e.slot, { n: s.rally, from: e.from });
  }
  /** a ball in the air: is it over? */
  fly(k) {
    const S = this.S,
      q = this.s.shots[k],
      j = this.judges[k],
      c = q.call,
      m = S.b(k, 'mode');
    if (m !== 2) return this.end(k, false, 'dropped');
    const vx = S.b(k, 'vx'),
      vy = S.b(k, 'vy'),
      vz = S.b(k, 'vz'),
      v2 = vx * vx + vy * vy + vz * vz,
      x = S.b(k, 'x'),
      y = S.b(k, 'y'),
      z = S.b(k, 'z');
    if (c?.sac && !c.into && j.ready && (!c.back || q.back) && (!c.spin || q.spin) && ++q.sac >= 13)
      return this.end(k, true, 'sac');
    if (c && v2 < 6.25)
      for (const o of this.cups) {
        const dx = x - o.c[0],
          dz = z - o.c[2];
        if (dx * dx + dz * dz < o.r * o.r && y < o.c[1] + o.h - 0.05 && y > o.c[1] - o.h) {
          const did = j.ready && (!c.back || q.back) && (!c.spin || q.spin);
          return this.end(k, c.into === o.s && did, c.into === o.s ? (did ? 'binned' : 'flair') : 'wrongbin');
        }
      }
    q.slow = v2 < 0.13 ? q.slow + 1 : 0;
    if (j.fail || q.slow > 20 || this.t - q.t > 540)
      this.end(k, false, j.fail === 'air' ? 'air' : j.strict && j.fail === 'dead' ? 'twice' : 'dropped');
  }
  end(k, ok, why) {
    const s = this.s,
      q = s.shots[k],
      c = q.call;
    delete s.shots[k];
    if (this.S.b(k, 'mode') === 2) this.act('loose', k);
    if (s.mode === 'top' && q.due) {
      delete s.calls[k];
      return Top.ended(this, k, ok, why, q);
    }
    if (s.mode === 'catch' && s.rally && why !== 'caught' && why !== 'stolen') {
      this.say('dropped', k, { n: s.rally });
      s.rally = 0;
    }
    if (!c) return;
    this.say(ok ? 'made' : 'missed', k, { why, call: c, risk: risk(c, this.o.surf), person: s.as[k] || 0 });
    if (s.mode === 'free' && c.dare) this.ran(k, ok, c);
    if (s.mode !== 'horse') return void delete s.calls[k];
    if (!q.due || k !== s.turn || s.wait) return;
    s.ok = ok;
    s.wait = this.t + (ok ? 90 : 120);
    if (s.phase === 'set') return void (s.spot = q.from);
    this.giveBack();
    if (!ok) this.letter();
  }
  /** somebody called something, or nothing any more. A dare begins their run or goes on with it. Anything else, and it is over */
  dared(k, c) {
    const r = this.s.runs[k];
    if (c?.dare === 1) this.s.runs[k] = { on: 1, score: 0, lives: 3, n: 0, streak: 0, best: r?.best || 0 };
    else if (r?.on && !c?.dare) this.runOver(k);
  }
  /** a dare is done, or missed. Points as in a run on your own: the risk, and a quarter more for every one in a row */
  ran(k, ok, c) {
    const r = this.s.runs[k];
    if (!r?.on) return;
    let pts = 0;
    if (ok) {
      r.streak++;
      r.n++;
      pts = Math.round((Math.round(risk(c, this.o.surf) * 10) * (3 + r.streak)) / 4);
      r.score += pts;
    } else {
      r.streak = 0;
      r.lives--;
    }
    this.say('dare', k, { ok, pts, call: c });
    if (r.lives <= 0) this.runOver(k);
  }
  runOver(k) {
    const r = this.s.runs[k],
      best = r.score > r.best;
    r.on = 0;
    r.best = Math.max(r.best, r.score);
    this.say('run', k, { score: r.score, n: r.n, best });
  }
  /** for whoever has the turn */
  letter() {
    const s = this.s,
      p = s.n.find((q) => q.slot === s.turn && q.person === s.person);
    if (!p) return;
    p.letters++;
    this.say('letter', p.slot, { n: p.letters, out: p.letters >= WORD, person: p.person });
  }
  alive() {
    return this.s.n.filter((q) => q.letters < WORD);
  }
  /** one left: they win */
  over() {
    const s = this.s,
      l = this.alive();
    if (l.length > 1) return false;
    s.turn = -1;
    s.wait = 0;
    s.phase = 'over';
    if (s.rest) this.act('rest', 0, { of: s.rest }); // the dogs may get up, unless another match has begun by then
    s.rest = 0;
    this.say('win', l[0]?.slot ?? -1, {
      person: l[0]?.person || 0,
      letters: s.n.map((q) => [q.slot, q.letters, q.person]),
    });
    return true;
  }
  next() {
    const s = this.s;
    s.wait = 0;
    if (this.over()) return;
    if (s.phase === 'set') {
      if (!s.ok) return this.beginSet(s.set + 1);
      s.queue = this.after();
    }
    if (s.queue.length) this.ask(s.queue.shift());
    else this.beginSet(s.set);
  }
  /** who has to match a shot of whoever sets, in order: { slot, person } */
  after() {
    const { n, set } = this.s;
    return [...n.slice(set + 1), ...n.slice(0, set)]
      .filter((q) => q.letters < WORD)
      .map(({ slot, person }) => ({ slot, person }));
  }
  /** somebody has to match the shot. They get what it was made with (PLAYERS.md): everybody's rules lend it, in the same tick */
  ask(q) {
    const s = this.s;
    this.become(q); // first: a loan does not survive another person
    if (s.shot) {
      this.act('lend', q.slot, { loan: s.shot });
      s.lent = s.shot.sig ? 2 : 1;
      s.since = this.t + LAG;
    }
    this.turn(q.slot, 'copy');
  }
  /** it is their turn. If somebody else at the same computer had the body until now, it changes hands */
  become({ slot, person }) {
    const s = this.s,
      was = s.as[slot] || 0;
    s.turn = slot;
    s.person = person;
    s.since = this.t;
    if (was === person) return;
    const find = (p) => s.n.find((q) => q.slot === slot && q.person === p),
      q = find(person);
    if (find(was)) find(was).meter = this.S.p(slot, 'meter'); // loans have gone back long ago
    delete s.shots[slot]; // whatever they played while they waited
    delete s.calls[slot];
    s.as[slot] = person;
    s.since = this.t + LAG;
    this.act('as', slot, { pick: q.pick, spec: q.spec, meter: q.meter });
  }
  /** the turn is over, and the loan with it */
  giveBack() {
    if (this.s.lent) this.act('unlend', this.s.turn);
    this.s.lent = 0;
  }
  beginSet(i) {
    const s = this.s,
      n = s.n.length;
    if (!n || this.over()) return;
    while (s.n[i % n].letters >= WORD) i++;
    s.set = i % n;
    s.call = s.spot = s.shot = null;
    s.queue = [];
    this.become(s.n[s.set]);
    this.turn(s.turn, 'set');
  }
  turn(slot, phase) {
    const s = this.s,
      copy = phase === 'copy',
      far = copy && this.o.phys && rides(this.o.phys, s.call); // the bus may have to come round first
    s.phase = phase;
    s.wait = 0;
    s.till = this.t + Math.max(S45, far ? (ROUND + 15) * 60 : 0);
    this.say('turn', slot, { phase, call: s.call, spot: s.spot, loan: copy ? s.shot : null, person: s.person });
  }
  /** is a dog on its way to that ball? The same as `after` in sim/dogs.js, but in the confirmed tick */
  dogs(k) {
    const d = this.S.d;
    for (let i = 0; d && i < MAXD; i++)
      if (
        d(i, 'on') &&
        !d(i, 'rest') &&
        (d(i, 'act') === DOG.CHASE || d(i, 'act') === DOG.GUARD) &&
        d(i, 'who') === k + 1
      )
        return true;
    return false;
  }
  /** nobody loses a ball for good online: it comes back from the sea, from far away, and from wherever it got stuck */
  care(k) {
    const S = this.S,
      s = this.s,
      m = S.b(k, 'mode');
    // in a dog's mouth it is on its way home: the simulation sees to that (sim/dogs.js)
    if (!S.p(k, 'on') || m < 2 || m === 5) {
      if (s.lost[k]) delete s.lost[k];
      return;
    }
    if (m === 2 && s.shots[k]) return;
    const l = (s.lost[k] ||= { t: this.t, n: 0 }),
      B = this.o.cf?.bounds || [60, 60],
      x = S.b(k, 'x'),
      z = S.b(k, 'z'),
      far = x > B[0] || x < -B[0] || z > B[1] || z < -B[1] || S.b(k, 'y') < -30;
    if (this.t - l.t < (m === 4 ? 70 : far ? 1 : 330)) return;
    // a dog that is nearly there may have it: five seconds more, not longer
    if (m === 3 && !far && this.t - l.t < 630 && this.dogs(k)) return;
    this.act(l.n++ < 2 ? 'back' : 'hand', k);
    l.t = this.t + LAG;
  }
}
