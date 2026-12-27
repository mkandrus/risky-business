// Calling a shot, matches for R-I-S-K-Y, and how Juno and Teo think.
// Mixed into Game.prototype by game.js, so `this` is the game.
import { THREE } from './render.js';
import { Judge, risk, launch, meet, solve, sturdiness } from './shots.js';
import * as Snd from './audio.js';
import { newCall } from './loop.js';
import { clamp, damp, pick, angleDiff } from './util.js';
import { handHigh, speedOf } from './sim/throw.js';
import { k as stat } from './sim/stats.js';
import { T } from './tuning.js';
import { says, personOf } from './cast/index.js';
import { chain, parent } from './parts.js';
import { ROUND } from './sim/loan.js';
import { LEAD } from './lending.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const Match = {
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
      this.ui.say(this.voices()[0].name, 'Pick a target first.');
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
              pick(this.voices()).name,
              pick(['Go on, then.', 'No way.', `And you'd bet ${k.data.name} on that?`]),
            ),
          300,
        );
    }
  },
  /** what pointing here offers to call: the smallest thing with a name under the reticle, or a small one right beside it. X goes on to the whole thing */
  pointed(h) {
    const S = this.phys.surf,
      ok = (id) => !!id && !!S[id]?.call,
      small = (q) => ok(q.part) && !(S[q.part].size > 0.9) && q.part,
      under = ok(h.s) ? h.s : null;
    if (this.tut) return { id: under, next: null };
    let leaf = ok(h.part) ? h.part : null;
    if (!leaf) {
      const c = this.R.cam,
        key = [...c.position.toArray(), ...c.quaternion.toArray(), Math.round(this.phys.now * 20)].join();
      if (this.nearKey !== key) {
        this.nearKey = key;
        let first = null;
        for (const q of this.around([0.012, 0.024, 0.036, 0.05], 12)) {
          const id = small(q);
          if (id && !first) first = id;
          if (id && id === this.leaf) {
            first = id; /* stay with what is on offer while the reticle is still close to it */
            break;
          }
        }
        this.beside = first;
      }
      leaf = this.beside;
    }
    if (!leaf) {
      this.leaf = null;
      return { id: under, next: null };
    }
    const home = parent(leaf);
    /* X stays on "the whole thing" while you look round the same house, and starts over anywhere else */
    if (leaf !== this.leaf && !(this.wide === 1 && home === this.wideOn)) this.wide = 0;
    this.leaf = leaf;
    this.wideOn = home;
    /* the eye, then the whole mural, then (for the brave) the pupil. Behind a lone bulb, also the wall you may have meant */
    const [whole, part, ...deep] = chain(leaf).reverse(),
      all = [part, whole, ...(under && under !== whole ? [under] : []), ...deep].filter(ok);
    this.sizes = all.length;
    const i = Math.min(this.wide || 0, all.length - 1);
    return { id: all[i], next: all.length > 1 ? all[(i + 1) % all.length] : null };
  },
  /** from the eye to the whole mural to the pupil, and round again */
  widen() {
    if (!this.leaf || !(this.sizes > 1)) return;
    this.wide = ((this.wide || 0) + 1) % this.sizes;
    Snd.sfx.tick();
  },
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
  },

  // ---------- matches ----------
  /** the kids who are here. In the baggage hall one of them is somebody else, and the other stayed away: see transit/stranger.js */
  voices() {
    return [this.juno, this.teo].filter((k) => !k.out);
  },
  /** how many letters are too many */
  get spelled() {
    return (this.match?.word || 'RISKY').length;
  },
  /** who: the kids who play. people: [{name, set, ball}] when several people share the controls */
  startMatch(who, people = [{ name: 'You' }], { word = 'RISKY', title = 'Risky Business' } = {}) {
    if (this.you.data && !this.you.data.house) this.ownBall = this.you.data;
    this.closeSheet();
    if (people[0].who)
      this.youAre(
        personOf(people[0].who),
        people.map((p) => p.who),
      ); // before the street gives its names
    const P = [
      ...people.map((p) => ({ ...p, kid: this.you, letters: 0, human: true })),
      ...who.map((k) => ({ name: k.name, kid: k, letters: 0, human: false })),
    ];
    this.match = { word, players: P, pl: P[0], cur: this.you, set: 0, phase: 'set', wait: 0, next: null, n: 0 };
    for (const p of P) Object.defineProperty(p, 'st', { get: () => p.kid.st });
    this.ui.stamp(title, 'Miss their shot, take a letter', 'good', 2.4);
    this.match.wait = 2.6;
    this.match.next = () => this.beginSet(0);
    this.call = this.you.call = null;
    this.drawScore();
  },
  drawScore() {
    const m = this.match;
    this.ui.score(m && { players: m.players, cur: m.pl, word: m.word, clock: m.clock });
  },
  alive() {
    return this.match.players.filter((p) => p.letters < this.spelled);
  },
  beginSet(i) {
    const m = this.match;
    if (m.stranger?.last) return this.strangerCount();
    while (m.players[i % m.players.length].letters >= this.spelled) i++;
    m.set = i % m.players.length;
    m.phase = 'set';
    m.call = m.use = m.how = null;
    m.spot = null;
    this.world.x.visible = false;
    this.turn(m.players[m.set]);
  },
  turn(p) {
    this.editing = false;
    const m = this.match,
      k = p.kid;
    k.trick = null;
    m.pl = p;
    m.cur = k;
    m.pass = !!p.human; // handOver gives them their ball, and only then what is lent to them
    this.lendFrame(true);
    this.drawScore();
    if (p.human) {
      this.me.name = p.name;
      m.last = this.prefs(); // while a kid throws, the view stays how the last person liked it
      if (p.set) {
        this.streak = 0; // a streak belongs to one person
        Snd.heat(0);
      }
      this.keys = {};
      this.lob = !!this.prefs().lob;
      if (m.phase === 'set') {
        this.call = k.call = null;
        this.ui.stamp(p.name === 'You' ? 'Your call' : `${p.name}'s call`, '', 'good', 1.6);
      } else {
        this.call = k.call = { ...m.call };
        this.ui.stamp(p.name === 'You' ? 'Your turn' : p.name, 'From the X', 'good', 1.8);
      }
    } else this.aiTurn(k);
  },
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
          if (q.letters < this.spelled) m.queue.push(q);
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
        (m.word || 'RISKY').slice(0, p.letters),
        `${p.name} ${p.name === 'You' ? 'take' : 'takes'} a letter`,
        p.human ? 'bad' : 'good',
        1.8,
      );
      this.drawScore();
      if (p.letters >= this.spelled && this.alive().length === 1) {
        m.wait = 2.6;
        m.next = () => this.endMatch(this.alive()[0]);
        return;
      }
    }
    m.wait = ok ? 0.4 : 2.0;
    m.next = () =>
      m.queue.length
        ? this.turn(m.queue.shift())
        : this.beginSet(m.players[m.set].letters >= this.spelled ? m.set + 1 : m.set);
  },
  /** end a match whatever state everybody is in */
  dropMatch() {
    const wasBoss = !!this.match?.boss;
    this.match = null;
    if (wasBoss && this._adv?.kind === 'boss') this.advModeCleanup?.();
    this.lendFrame(true);
    this.editing = false;
    this.ui.score(null);
    this.world.x.visible = false;
    this.call = this.you.call = null;
    this.you.name = 'You';
    this.youAre();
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
  },
  endMatch(w) {
    if (this.match?.stranger) return this.strangerEnd(w.human ? 'won' : 'lost');
    if (this.match?.boss) return this.advMatchEnded?.(w.human);
    this.match = null;
    this.lendFrame(true);
    this.world.x.visible = false;
    this.call = this.you.call = null;
    this.ui.score(null);
    this.you.name = 'You';
    this.youAre();
    if (w.human) {
      this.crowd();
      this.you.a.cheer = 2;
      Snd.sfx.land(14);
      if (w.name === 'You') {
        const paid = this.pay(3);
        this.save.stats.wins++;
        if (this.you.data && !this.you.data.house) {
          this.you.data.bond += 8;
          this.wishEvent(this.you.data, { type: 'win' });
        }
        this.ui.stamp('You win', paid, 'win', 3);
        this.ui.say(this.teo.name, `${this.you.data?.name || 'That ball'} carried you.`, 5);
      } else {
        if (w.ball && !w.ball.house) w.ball.bond += 8;
        this.ui.stamp(w.name + ' wins', w.ball ? w.ball.name : '', 'win', 3);
      }
    } else {
      this.ui.stamp(w.name + ' wins', 'Press E for a rematch', 'lose', 3);
      this.ui.say(w.name, 'Again?', 4);
      w.kid.a.cheer = 2;
    }
    this.persist();
  },
  aiTurn(k) {
    const m = this.match;
    k.pl = m.pl;
    k.goal = 'think';
    k.think = 0;
    k.late = 0;
    k.till = 0;
    k.stood = k.way = k.map = null;
    k.gen = null;
    k.cands = [];
    if (m.phase === 'set') {
      const s = pick(this.cf.spots);
      k.spot = { x: s[0] + Math.random() - 0.5, y: 0, z: s[1] + Math.random() - 0.5 };
    } else k.spot = { ...m.spot };
  },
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
      // on another floor is not there yet
      const d =
        Math.hypot(a.pos.x - k.spot.x, a.pos.z - k.spot.z) +
        (m.phase === 'copy' && Math.abs(a.pos.y - k.spot.y) > 1 ? 1 : 0);
      if (k.st !== 'hand') {
        k.st = 'hand';
        a.hold = 1;
        k.sim = null;
      }
      k.late = (k.late || 0) + dt;
      // no way there, or something in it (not everywhere can be walked to): a copy is thrown from where the shot was set, so they turn up there
      if (Math.hypot(a.pos.x - k.stood?.x, a.pos.z - k.stood?.z) < 0.3) k.stand += dt;
      else (k.stood = { x: a.pos.x, z: a.pos.z }), (k.stand = 0);
      if (m.phase === 'copy' && d > 0.75 && (k.stand > 1.5 || (k.late > 15 && !k.way)) && this.appear(k)) {
        k.stood = null;
        k.late = Math.min(k.late, 15);
        return;
      }
      while (k.way?.next && Math.hypot(a.pos.x - k.way.x, a.pos.z - k.way.z) < 0.35) k.way = k.way.next;
      if (d > 0.25 && !(d < 0.75 && k.late > 2) && k.late < (this.cf.path ? 25 : 9)) {
        to = k.spot;
        if (d > 4) run = 5; // nobody wants to wait for a stroll
      } else {
        a.vel.set(0, 0, 0);
        k.think += dt;
        if (m.phase === 'copy' && m.how) {
          k.till ||= this.phys.now + ROUND;
          k.gen ||= this.copying(k, m.how, m.call, k.till);
          for (let i = 0; i < 5 && !k.trick; i++) {
            const r = k.gen.next();
            // nothing in all these tries, or thought long enough: then just as they saw it
            if (r.done || k.think > (m.how.on ? 12 : 6)) k.trick = r.value || { ...m.how, when: 0 };
          }
          if (k.trick) {
            k.gen = null;
            k.solved = [{ b: this.planned(k, k.trick), v: 10, call: m.call, sure: true }];
          }
        } else if (!k.gen) {
          const call = m.phase === 'copy' ? m.call : null;
          if (call?.back) k.backT = 1;
          k.gen = solve(
            this.phys,
            this.place,
            this.movers,
            a.pos,
            { x: a.pos.x, y: a.pos.y + handHigh(k.p.tall), z: a.pos.z },
            k.spec(),
            { call, tries: call ? 2600 : 900, enough: call ? 24 : 60, parts: 0.3 },
          );
        }
        for (let i = 0; i < 3 && k.gen && !k.solved && !(m.phase === 'copy' && m.how); i++) {
          const r = k.gen.next();
          if (r.done) k.solved = r.value;
        }
        const due = k.trick?.when && k.trick.when - this.phys.now - LEAD;
        if (due > 0) {
          // waiting for the bus: look where it comes from
          const { m: bus, at } = k.trick.on[0],
            q = bus.pose(this.phys.now) || at;
          if (q) {
            a.look = V(q.x, q.y + 1.5, q.z);
            a.yaw += angleDiff(a.yaw, Math.atan2(q.x - a.pos.x, q.z - a.pos.z)) * Math.min(1, dt * 2);
          }
        }
        // somebody stood in its way meanwhile? Then think again
        if (k.solved && due && (due < -0.2 || (due < 0.05 && !this.flight(k, k.trick, m.call, 0)))) {
          k.trick = k.solved = null;
          k.think = 0;
        }
        if (k.solved && k.think > 1.1 && !(due > 0)) {
          let L = k.solved;
          k.solved = null;
          k.gen = null;
          if (m.phase === 'set') {
            const want = 3.4 + Math.min(6, m.n * 0.5) + Math.random() * 3;
            m.n++;
            L = L.sort((p, q) => Math.abs(p.r - want) - Math.abs(q.r - want))
              .slice(0, 9)
              .map((q) => ({ ...q, b: this.planned(k, q) })) // out of the hand, as a player would
              .map((q) => ({ q, s: sturdiness(this.phys, q, a.pos, 8, 0.02) }))
              .sort((p, q) => q.s - p.s)
              .map((q) => q.q);
          } else if (!L[0]?.sure)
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
          this.ui.say(k.name, m.phase === 'set' ? says(k.who, 'call') : 'My turn.', 2.6);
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
      if (k.trick?.when ? this.phys.now >= k.trick.when - 0.075 : k.windT > 2.0) {
        const b = { ...(k.trick ? this.planned(k, k.trick) : k.shot.b), t: this.phys.now, skip: k.id },
          R_ = risk(m.call, this.phys.surf),
          hum = m.players.find((p) => p.human),
          p_ = clamp(
            0.99 -
              R_ * (k.nerve ?? (k === this.juno ? 0.052 : 0.062)) -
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
        // no faster than this arm can
        const top =
          clamp(Math.hypot(b.vx, b.vy, b.vz), speedOf(0, 0, k.b), speedOf(1, 0, k.b)) / Math.hypot(b.vx, b.vy, b.vz);
        for (const v of ['vx', 'vy', 'vz']) b[v] *= top;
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
      k.hurry = false;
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
          const c = k.trick,
            legs = c && T.move.run * stat(k.p.sSpeed, 'speed');
          k.plan =
            meet(this.phys, s, a.pos, { judge: k.judge, speed: legs || 4.4, react: 0.05, T: 3.2 }) ||
            meet(this.phys, s, a.pos, { judge: k.judge, speed: 9, react: 0, T: 3.2 });
          // the setter was still busy with the move or the trick: to where they caught it
          if (c?.got && s.tt < c.got.t && (s.sigR || s.sig || s.tt < c.last)) k.plan = (s.sigR && c.got.via) || c.got;
          else if (!k.plan && c?.got && s.tt < c.got.t + 0.2) k.plan = c.got; // not in reach by this reckoning: try all the same
        }
        if (k.plan) {
          const f = V(k.plan.x - a.pos.x, 0, k.plan.z - a.pos.z),
            d = f.length();
          if (d > 0.3) {
            to = { x: k.plan.x - (f.x / d) * 0.22, z: k.plan.z - (f.z / d) * 0.22 };
            run = 4.6;
            // the plan counts on their legs. What is asked for here is a share of what those can do (inputOf)
            if (k.trick) {
              const own = stat(k.p.sSpeed, 'speed'),
                full = T.move.run * own,
                fixed = k.plan === k.trick.got || k.plan === k.trick.got?.via;
              run = clamp(d / Math.max(0.05, fixed ? k.plan.t - s.tt : k.plan.t), 4.6, full * 1.25);
              k.hurry = run > full;
              run /= own * (k.hurry ? T.move.sprint / T.move.run : 1);
            }
          } else a.vel.multiplyScalar(0.8);
        } else a.vel.multiplyScalar(0.9);
        a.reach = V(s.x, s.y, s.z).distanceTo(this.reachOf(k)) < 1.7 ? V(s.x, s.y, s.z) : null;
        a.two = true;
        if (
          !m?.call?.into &&
          k.judge?.ready &&
          Math.random() < 0.9 &&
          V(s.x, s.y, s.z).distanceTo(this.reachOf(k)) < (k.trick ? 0.88 : 0.72) /* as far as a plan counts on */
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
        to = { x: s.x, y: s.y, z: s.z };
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
        if (Math.random() < 0.08 && this.ui.sayT <= 0 && !this.tut) this.ui.say(k.name, says(k.who, 'idle'));
      }
    }
    if (to && k.way && to === k.spot) to = k.way;
    else if (to && this.cf.path) to = this.cf.path(a.pos, { x: to.x, y: to.y ?? 0, z: to.z });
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
  },
};
