// HORSE on one computer. Whoever copies a set shot gets the setter's signature move and ball trick for that one turn, whoever they are: so no
// shot is impossible because of what somebody has. With several people at this computer everybody also has the same numbers while the match lasts.
// What is lent lies on top of what they own (sim/loan.js) and is taken away again. Mixed into Game.prototype by game.js, so `this` is the game.
import { lend, riding } from './sim/loan.js';
import { EVEN } from './sim/state.js';
import { SIGS, sigThrown } from './sim/signature.js';
import { ABILITIES } from './sim/abilities.js';
import { AIM, BTN, pack } from './sim/input.js';
import { handOf, stepBall, throwAt } from './sim/throw.js';
import { BALL } from './sim/state.js';
import { stepSig } from './sim/signature.js';
import { k as stat } from './sim/stats.js';
import { T } from './tuning.js';
import { Judge } from './shots.js';
import * as Snd from './audio.js';
import { THREE } from './render.js';
/** from the start of the wind-up to the ball leaving the hand */
export const LEAD = 2.1;
const PRESS = BTN.SIG | BTN.ABILITY,
  same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** a loan in words: ['Swap', 'Comet'] */
export const gets = (l) => [l.sig && SIGS[l.sig].name, l.kind && ABILITIES[l.kind].name].filter(Boolean);
export const Lending = {
  /** what somebody should have on top of their own things right now, or null */
  loanOf(k) {
    const m = this.match;
    if (!m?.players.some((q) => q.kid === k)) return null;
    const even = m.players.filter((q) => q.human).length > 1 ? EVEN : null,
      use = m.phase === 'copy' && m.cur === k && !m.pass ? m.use : null;
    return even || use ? { ...even, ...use } : null;
  },
  /** once a frame, and whenever a turn or the match ends (now): see that everybody has what they should */
  lendFrame(now = false) {
    if (this.net) return;
    for (const k of this.kids) {
      const want = this.loanOf(k),
        { p } = k;
      if (want ? p.lent && same(want, k.loan) : !p.lent) continue;
      if (want && !now && (k.st !== 'hand' || k.pend || p.wind || p.thr)) continue;
      const was = p.lent ? k.loan : null;
      lend(this.sim, k.slot, want);
      k.loan = want;
      k.ball.scale.setScalar(k.b.r);
      if (k.human) this.zone = null;
      const l = this.match?.phase === 'copy' && this.match.cur === k && want && !same(want, was) ? gets(want) : [];
      if (!l.length) continue;
      this.ui.stamp(`${k.human ? 'You get' : k.name + ' gets'}: ${l.join(', ')}`, 'For this shot', 'good', 2.4);
      Snd.sfx.tick();
    }
  },
  /** what a setter presses while their ball flies, so that a kid can copy it. i: the input of this frame */
  noteTrick(i) {
    const m = this.match,
      k = m?.cur;
    if (!k?.from || m.phase !== 'set' || k.st !== 'fly' || k.done) return;
    const aim = { x: i.ax / AIM, y: i.ay / AIM, z: i.az / AIM };
    k.from.log.push({ t: k.b.tt, b: i.b & PRESS, yaw: k.a.yaw, mx: i.mx / 127, mz: i.mz / 127, aim });
  },
  /**
   * How a shot was thrown, if it needs a move, a button or something that drives: a kid does the same. Otherwise null, and they find a throw of
   * their own
   */
  copyOf(from, k) {
    const { use, log } = from,
      ids = this.match?.call ? riding(this.phys, this.match.call) : [],
      drove = from.how && from.pose ? from.pose.filter((q) => ids.includes(q.m)) : [],
      on = drove.length ? drove : null;
    if (!use.sig && !log.some((q) => q.b) && !on) return null;
    const last = log.findLast((q) => q.b)?.t || 0;
    return { ...from.how, on, log, use: use.sig ? 1 : 0, last, got: { x: k.a.pos.x, z: k.a.pos.z, t: k.b.tt } };
  },
  /** when what drives is there again, going the same way: the first time from `t` to `end`, or 0 */
  comes([{ m, at }], t, end) {
    if (!at) return t + Math.random() * (end - t);
    let best = 0,
      near = 0.6;
    for (; t < end; t += 0.05) {
      const q = m.pose(t),
        d = q ? Math.hypot(q.x - at.x, q.y - at.y, q.z - at.z) : 99;
      if (d < near && q.vz * at.vz >= 0) (near = d), (best = t);
      else if (best) break;
    }
    return best;
  },
  /** does the picture show somebody who stands here? On the safe side: a wide cone, and hidden only behind something big, not close to the eye */
  shows(x, y, z) {
    const cam = this.R.cam,
      { x: cx, y: cy, z: cz } = cam.position,
      f = cam.getWorldDirection(new THREE.Vector3()),
      [dx, dy, dz] = [x - cx, y + 0.9 - cy, z - cz],
      far = Math.hypot(dx, dy, dz),
      ahead = dx * f.x + dy * f.y + dz * f.z,
      wide = Math.tan((cam.fov * Math.PI) / 360) * Math.hypot(1, cam.aspect);
    if (Math.sqrt(Math.max(0, far * far - ahead * ahead)) > Math.max(0, ahead) * wide + 1.5) return false;
    const l = Math.hypot(dx, dz) || 1;
    for (const h of [0.1, 0.9, 1.8])
      for (const s of [-0.5, 0.5]) {
        const [ux, uy, uz] = [x + (dz / l) * s - cx, y + h - cy, z - (dx / l) * s - cz],
          n = Math.hypot(ux, uy, uz),
          free = this.phys.ray(cx, cy, cz, ux / n, uy / n, uz / n, n, this.phys.now, 0, 'crew');
        if (free < 4 || free > n - 0.4) return true;
      }
    return false;
  },
  /**
   * All the ground from which one can walk to where a shot was set: outwards from there in steps of half a metre, over stairs too. A few steps for
   * every picture (yield). Each place knows the next one on the way there, and the nearest come first
   */
  *waysTo({ x, y, z }) {
    const l = [{ x, y, z, next: null, far: 0 }],
      been = new Set(['0,0,0']),
      { phys } = this,
      free = (x, y, z, h, r) => phys.near(x, y + h, z, phys.now, 'crew').d > r;
    yield l;
    for (let n = 0; n < l.length && l.length < 4000; n++) {
      const o = l[n];
      if (n % 20 === 19) yield l;
      if (o.far > 40) continue;
      for (const [i, j] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        // prettier-ignore
        const px = o.x + i * 0.5,
          pz = o.z + j * 0.5,
          py = phys.ground(px, o.y + 0.7, pz, phys.now, 'crew'),
          key = `${Math.round((px - x) * 2)},${Math.round((pz - z) * 2)},${Math.round((py - y) / 1.5)}`;
        if (been.has(key) || Math.abs(py - o.y) > 0.45) continue;
        if (!free(px, py, pz, 0.6, 0.3) || !free(px, py, pz, 1.3, 0.3)) continue;
        been.add(key);
        l.push({ x: px, y: py, z: pz, next: o, far: o.far + 0.5 });
      }
    }
    return l;
  },
  /**
   * A kid cannot walk to where a shot was set. They turn up as close to it as nobody sees, and walk the rest: k.way is where they walk next. Already
   * on ground that leads there: then they only walk. In the picture: first they walk out of it. false: not now
   */
  appear(k) {
    const { x, y, z } = k.a.pos;
    k.map ||= { gen: this.waysTo(k.spot), l: [], at: 0 };
    if (k.map.gen) {
      const r = k.map.gen.next();
      k.map.l = r.value;
      if (r.done) k.map.gen = null;
    }
    const { l } = k.map;
    if (!k.map.gen) {
      const on = l.find((o) => Math.hypot(o.x - x, o.z - z) < 0.4 && Math.abs(o.y - y) < 0.5);
      if (on && !k.map.on) return !!(k.map.on = k.way = on);
    }
    if (this.shows(x, y, z)) {
      // not under anybody's eyes: first they walk round a corner
      const m = (k.map.out ||= { gen: this.waysTo({ x, y, z }), at: 0 }),
        r = m.gen.next();
      m.l = r.value || m.l;
      for (let n = 0; n < 40 && m.at < m.l.length; n++) {
        let o = m.l[m.at++],
          way = null;
        if (this.shows(o.x, o.y, o.z)) continue;
        for (; o; o = o.next) way = { ...o, next: way };
        k.way = way;
        k.map.out = null;
        return true;
      }
      if (r.done && m.at >= m.l.length) k.map.out = null;
      return false;
    }
    for (let n = 0; n < 60; n++) {
      if (k.map.at >= l.length) {
        k.map.at = 0;
        return false;
      }
      const o = l[k.map.at++];
      if (this.shows(o.x, o.y, o.z)) continue;
      k.a.vel.set(0, 0, 0);
      k.a.pos.set(o.x, o.y, o.z);
      this.place1(k);
      k.way = o;
      k.map.at = 0;
      return true;
    }
    return false;
  },
  /** a kid's ball, thrown out of the hand with this aim and power, as a player would */
  planned(k, c) {
    const { x, y, z } = k.a.pos,
      { p } = k,
      ball = { ...k.spec(), ...c.marks, sigR: c.use ? p.sig : 0 },
      hand = handOf({ x, y, z, tall: p.tall }, Math.atan2(c.aim.x - x, c.aim.z - z), c.back);
    return throwAt(this.phys, ball, hand, c.aim, c.power, c.lob, c.when || this.phys.now + LEAD);
  },
  /**
   * A kid thinks about how to do what the setter did. Their arm and their ball are different, so the same throw would land somewhere else: they start
   * from it and change the aim, the power and the moment they press. One flight, then a pause (yield the best so far). Returns what to do, like
   * copyOf. Something that drives is called: first whether it works right now, only then when it is back where it was, `end` at the latest.
   * when: the moment to throw
   */
  *copying(k, how, call, end) {
    const g = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.4,
      still = !how.use || SIGS[k.p.sig].id !== 'steer', // while steering every moment counts: leave the timing alone
      kick = how.use && SIGS[k.p.sig].id === 'volley' ? how.log.find((q) => q.b & BTN.SIG) : null;
    const there = how.on && this.comes(how.on, this.phys.now + LEAD + 1.5, end);
    let soon = 0;
    let best = null;
    for (let n = 0; n < (there === 0 ? 150 : best ? 500 : 1500) && !(best?.sure >= 5); n++) {
      soon = how.on && n < 150 ? this.phys.now + LEAD + 0.5 + Math.random() : 0;
      const w = n && Math.min(1, 0.15 + (soon ? n : how.on ? n - 150 : n) / 150),
        late = still ? g() * 0.12 * w : 0,
        { x, y, z } = how.aim,
        c = {
          ...how,
          aim: { x: x + g() * 0.7 * w, y: y + g() * 0.7 * w, z: z + g() * 0.7 * w },
          power: Math.min(1, Math.max(0, how.power + g() * 0.35 * w)),
          log: how.log.map((q) => ({ ...q, t: Math.max(0.02, q.t + late) })),
          last: Math.max(0, how.last + late),
          when: soon || (there ? there + g() * 0.3 * w : undefined),
        },
        got = this.flight(k, c, call, 0, kick && { ...kick, t: Math.max(0.1, kick.t + g() * 0.5 * w) });
      yield best;
      if (!got) continue;
      if (kick && got.via) {
        // a volley is for when the ball gets to them, not for when it got to the setter
        const d = got.via.t - kick.t;
        c.log = how.log.map((q) => ({ ...q, t: q.t + d }));
        c.last = how.last + d;
      }
      let sure = this.clear(k, got) ? 0 : -4; // only if there is nothing better
      for (let i = 0; i < 6; i++) {
        if (this.flight(k, c, call, 0.02)) sure++;
        yield best;
      }
      if (!best || sure > best.sure) best = { ...c, got, sure };
    }
    return best;
  },
  /** can they run to where the ball comes, in a straight line? */
  clear(k, { from, via, x, z }) {
    const y = k.a.pos.y,
      way = (a, b) => {
        const [dx, dz] = [b.x - a.x, b.z - a.z],
          l = Math.hypot(dx, dz);
        return l < 0.6 || [0.6, 1.2].every((h) => this.phys.ray(a.x, y + h, a.z, dx / l, 0, dz / l, l, this.phys.now, 0.2, 'crew') > l - 0.4); // prettier-ignore
      };
    return (!via || way(k.a.pos, via)) && way(from, { x, z });
  },
  /**
   * The ball alone, with the move in it: does it do the call, and can this kid be there? e: how exact the throw is. kick: a volley, as soon after
   * kick.t as they get to the ball. -> { x, z, t, from } or null. from: where they run from. via: where they have to be first, for the volley
   */
  flight(k, c, call, e, kick) {
    const { phys } = this,
      b = this.planned(k, c),
      { x, y, z } = k.a.pos,
      p = { ...k.p, x, y, z, gy: y, vx: 0, vy: 0, vz: 0, prev: 0, sigOn: 0 },
      // things that drive go on driving while they wind up
      when = (c.when || phys.now + LEAD) + (c.when ? (Math.random() - 0.5) * 3 * e : 0), // a picture or two early or late
      S = { phys, t: when, events: [], emit() {}, clamp: this.sim.clamp },
      j = new Judge(call),
      V = T.move.run * stat(p.sSpeed, 'speed'),
      A = ABILITIES[b.kind];
    for (const v of ['vx', 'vy', 'vz']) b[v] *= 1 + (Math.random() - 0.5) * 2 * e;
    p.yaw = p.look = Math.atan2(c.aim.x - x, c.aim.z - z);
    let from = { x, z, t: 0.2 },
      via,
      at = 0;
    for (let i = 1; i < 360; i++) {
      const t = i / 60,
        d = Math.hypot(b.x - from.x, b.z - from.z),
        h = b.y - p.y,
        there = h > 0.65 && h < 1.7 && d < 0.4 + V * Math.max(0, t - from.t);
      while (c.log[at + 1]?.t <= b.tt + 1e-6) at++;
      let q = c.log[at]?.t <= b.tt + 1e-6 ? c.log[at] : null;
      if (kick && b.sigR) q = there && b.tt > kick.t && (b.n || b.tt > 0.36) ? kick : null;
      S.t = when + t;
      S.events.length = 0;
      if (b.sig || b.sigR) {
        const was = p.x;
        if (q?.b & BTN.SIG && b.sigR && SIGS[b.sigR].id === 'volley' && there)
          Object.assign(p, (via = { x: b.x, z: b.z, t: b.tt }));
        const now = q ? { b: q.b, yaw: q.yaw, aim: q.aim, mx: q.mx, mz: q.mz } : { yaw: p.yaw, aim: c.aim };
        stepSig(S, p, b, pack(now));
        if (b.sig && SIGS[b.sig].id === 'steer') from.t += 1 / 60; // while they steer, their legs stand still
        if (b.mode !== BALL.FLY)
          return j.ready && !j.fail && !call.into && !call.sac ? { x: p.x, z: p.z, t, via, from } : null;
        if (b.sig && SIGS[b.sig].id === 'zip') {
          for (const [a, v] of [['x', 'vx'], ['y', 'vy'], ['z', 'vz']]) p[a] += p[v] / 60; // prettier-ignore
          from = { x: p.x, z: p.z, t };
        } else if (p.x !== was) from = { x: p.x, z: p.z, t: t + 0.1 };
      }
      const held = q?.b & BTN.ABILITY ? 1 : 0;
      if (held && !b.held) A.use?.(b, null, p);
      b.held = held;
      p.prev = q?.b || 0;
      stepBall(phys, b, 1 / 60, (o) => void j.feed(o), null, p);
      if (j.fail) return null;
      if (b.wet) return call.sac && j.ready ? { x: p.x, z: p.z, t, via, from } : null;
      if (!j.ready) continue;
      if (call.sac) return { x: p.x, z: p.z, t, via, from };
      if (call.into) {
        const o = this.place.col.find((q) => q.s === call.into);
        if (t > 0.4 && o && Math.hypot(b.x - o.c[0], b.z - o.c[2]) < o.r && Math.abs(b.y - o.c[1]) < o.h)
          return { x: p.x, z: p.z, t, via, from };
      } else if (there && t > 0.35 && !b.sigR && b.tt >= c.last) return { x: b.x, z: b.z, t, via, from };
    }
    return null;
  },
  /** it has left the kid's hand with a lent move in it */
  trickOut(k) {
    if (!k.trick?.use) return;
    k.p.sigOn = 1;
    const n = this.sim.events.length;
    sigThrown(this.sim, k.p, k.b);
    for (const e of this.sim.events.splice(n)) this.happened(e);
  },
  /** what a kid does with a lent move or a trick while the ball flies, on top of running: { b, aim } and for Steer { yaw, mx, mz }. Or null */
  tricks(k) {
    const { b, trick: c } = k;
    if (!c?.log || k.st !== 'fly') return null;
    const q = c.log.findLast((o) => o.t <= b.tt + 1e-6);
    if (!q) return null;
    if (b.sig && SIGS[b.sig].id === 'steer') return q; // the stick, as they saw it when they threw
    // while a move is on, it may read the aim in every tick (Freeze flies there when its time is up), button or not
    return q.b || b.sig ? { b: q.b, aim: q.aim } : null;
  },
};
