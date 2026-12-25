// For tests: finds throws somebody can really make, with human mistakes. The game itself never searches for anything in a match.
import { Sim } from '../game/js/sim/sim.js';
import { BTN, AIM, pack } from '../game/js/sim/input.js';
import { BALL, BF, PF } from '../game/js/sim/state.js';
import { SIGS, stepSig } from '../game/js/sim/signature.js';
import { ABILITIES } from '../game/js/sim/abilities.js';
import { fit, fitAim, handOf, launchFrom, stepBall, passing, catchOf, speedOf, swingOf } from '../game/js/sim/throw.js';
import { glide } from '../game/js/physics.js';
import { k as stat } from '../game/js/sim/stats.js';
import { LOAN, NAMES, lend, numbersOf, tidy, withLoan } from '../game/js/sim/loan.js';
import { T } from '../game/js/tuning.js';
import { Judge } from '../game/js/shots.js';
import { spots } from '../game/js/parts.js';
import { sin, cos, atan2, hypot2, hypot3, sqrt, max, min, clamp, log } from '../game/js/sim/dmath.js';
export { LOAN, lend, tidy, withLoan };
/** the mistakes of a person. The same as in assets-src/players.test.mjs */
export const HUMAN = {
  point: 2, // degrees off, up and down and to the sides
  release: 0.06, // seconds too early or too late
  see: 0.3, // seconds until they start to run
  close: 0.06, // seconds too early or too late with the hands
};
export const ENOUGH = 0.25;
const ROUND = 48, // seconds. The 802 comes every 34, the funicular every 46
  BALLS = ['kind', 'lvl', 'r', 'e', 'ex', 'lop', 'curve', 'grav', 'drag'],
  idOf = (k) => SIGS[k]?.id;
/** everything that decided how this ball flew. p, b: the setter and the ball in the tick of the 'throw' event. They are only read */
export function shotOf(p, b) {
  const o = { ...numbersOf(p, b), sig: b.sig || b.sigR };
  Object.assign(o, {
    x: p.x,
    y: p.y,
    z: p.z,
    ax: p.aimx,
    ay: p.aimy,
    az: p.aimz,
    pow: b.pow,
    lob: p.lob || p.back ? 1 : 0,
    kn: 0,
  });
  if (idOf(o.sig) === 'pinball') {
    o.kn = b.kn;
    for (let n = 0; n < 9; n++) o['k' + n] = b['k' + n];
  }
  return o;
}
/**
 * For a ball the computer threw at some speed rather than with a hand: the aim and the power that give the same throw. What a person would do
 */
export function throwOf(b) {
  const o = { ...b },
    v = hypot3(b.vx, b.vy, b.vz);
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (speedOf(m, 0, b) < v) lo = m;
    else hi = m;
  }
  for (let i = 0; i < 6; i++) glide(o, 1 / 60);
  return { ax: o.x, ay: o.y, az: o.z, pow: (lo + hi) / 2, lob: 0 };
}
/** all of it. A move that was not used is not lent */
export function fullLoan(shot) {
  const o = {};
  for (const n of NAMES) if (n !== 'sig' || shot.sig) o[n] = shot[n];
  return tidy(o);
}
/** the world without people: where they will stand nobody knows yet */
function empty(phys) {
  const v = Object.create(phys);
  v.movers = phys.movers.filter((m) => !m.crew);
  return v;
}
/** random numbers that are the same every time */
export const dice = (seed) => {
  let s = (Math.imul(seed + 7, 48271) >>> 0) % 2147483647 || 1;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  r();
  r();
  return r;
};
const bell = (seed) => {
  const r = dice(seed);
  return () => sqrt(-2 * log(r() + 1e-12)) * cos(6.283185307 * r());
};
/** tries throws, with somebody's numbers, at one call from one place */
const run = (g) => {
  let r;
  do r = g.next();
  while (!r.done);
  return r.value;
};
export class Range {
  /** o: { place, call, spot, cf } */
  constructor(phys, o) {
    this.o = o;
    this.ph = empty(phys);
    this.sim = new Sim(this.ph, {
      clamp: o.cf?.walk,
      respawn: o.cf?.respawn,
      floorY: max(-14, (o.cf?.seaY ?? -11.9) - 2),
    });
    // one body is enough, and seven that are not there still cost time
    this.ph.movers = this.ph.movers.filter((m) => !m.crew || m.slot === 0);
    this.blank = this.sim.save();
    this.bin = o.call.into && o.place.col.find((c) => c.s === o.call.into);
    this.mini = { phys: this.ph, t: 0, events: [], emit() {}, clamp: o.cf?.walk };
  }
  inBin(b) {
    const c = this.bin;
    return hypot2(b.x - c.c[0], b.z - c.c[2]) < c.r && b.y < c.c[1] + c.h - 0.05 && b.y > c.c[1] - c.h;
  }
  /** a point on one of the things with this name, at time t */
  point(id, t, r) {
    const { spot } = this.o;
    if (id === 'ground') {
      const a = r() * 6.283185,
        d = 0.4 + r() * 3.5;
      return { x: spot.x + cos(a) * d, y: spot.y, z: spot.z + sin(a) * d };
    }
    if (id === this.bin?.s) {
      const [x, y, z] = this.bin.c;
      return { x: x + (r() - 0.5) * 0.2, y: y + this.bin.h, z: z + (r() - 0.5) * 0.2 };
    }
    const l = spots(this.ph, this.o.place, id, t);
    if (!l.length) return null;
    // a thing can be in many pieces: rather one that is near
    let q = l[(r() * l.length) | 0];
    for (let n = 0; n < 2; n++) {
      const w = l[(r() * l.length) | 0];
      if (hypot2(w.c[0] - spot.x, w.c[2] - spot.z) < hypot2(q.c[0] - spot.x, q.c[2] - spot.z)) q = w;
    }
    const a = q.r?.[0] || 0,
      lx = (r() * 2 - 1) * q.h[0],
      lz = (r() * 2 - 1) * q.h[2],
      y = q.c[1] + (r() * 2 - 1) * q.h[1];
    return {
      x: q.c[0] + lx * cos(a) + lz * sin(a),
      y: max(y, id.includes('.') ? -99 : spot.y + 0.1),
      z: q.c[2] - lx * sin(a) + lz * cos(a),
    };
  }
  /** make up a throw for somebody with these numbers. like: the setter's, to start from. near: stay that close to it, 0 is the very same */
  think(me, t0, r, like, near = -1) {
    const { call } = this.o,
      ids = [...call.hits, ...(call.into ? [call.into] : [])],
      t = t0 + r() * ROUND,
      c = {
        t,
        power: r(),
        lob: call.back || r() < 0.3 ? 1 : 0,
        back: call.back ? 1 : 0,
        use: me.sig ? 1 : 0,
        at: 1e9,
        ab: 1e9,
        abH: 1,
      },
      some = (n) => ids[min(ids.length - 1, n)] || 'ground',
      g = () => (r() + r() + r() - 1.5) * 1.4;
    const flying = t + 0.5; // about when it gets there
    if (like && (near >= 0 || r() < 0.4)) {
      const k = near < 0 ? 1 : near;
      c.aim = { x: like.ax + g() * 0.5 * k, y: like.ay + g() * 0.5 * k, z: like.az + g() * 0.5 * k };
      c.power = clamp(like.pow + g() * 0.15 * k);
      c.lob = like.lob;
    } else c.aim = this.point(r() < 0.75 ? some(0) : some((r() * ids.length) | 0), flying, r);
    if (!c.aim) return null;
    c.yaw = atan2(c.aim.x - this.o.spot.x, c.aim.z - this.o.spot.z);
    const id = idOf(me.sig);
    if (c.use) {
      c.at = id === 'volley' ? -2 : id === 'rewind' ? -1 : 2 + ((r() * r() * 110) | 0);
      c.off = id === 'bubble' || id === 'anchor' || id === 'freeze' ? c.at + 6 + ((r() * 110) | 0) : 1e9;
      c.to = this.point(some((r() * ids.length) | 0), flying + min(2, max(0, c.at) / 60), r) || c.aim;
      if (r() < 0.25) c.to = { x: this.o.spot.x + g() * 3, y: this.o.spot.y + r() * 6, z: this.o.spot.z + g() * 3 };
      c.sx = r() * 2 - 1;
      c.sz = r() * 2 - 1;
      if (id === 'pinball') {
        c.marks = [1, 2, 3].map((n) => this.point(some(n), flying + n * 0.4, r) || c.aim);
        if (like?.kn && r() < 0.5)
          c.marks = Array.from({ length: like.kn }, (_, n) => ({
            x: like['k' + n * 3],
            y: like['k' + (n * 3 + 1)],
            z: like['k' + (n * 3 + 2)],
          }));
      }
    }
    if (ABILITIES[me.kind].use || ABILITIES[me.kind].id === 'feather')
      if (r() < 0.7) {
        c.ab = 2 + ((r() * 110) | 0);
        c.abH = ABILITIES[me.kind].id === 'feather' ? 10 + ((r() * 90) | 0) : 2;
      }
    return c;
  }
  body(me, c) {
    const { spot } = this.o,
      p = Object.assign(this.sim.players[0], PF, { on: 1, x: spot.x, y: spot.y, z: spot.z, gy: spot.y });
    p.yaw = p.look = atan2(c.aim.x - p.x, c.aim.z - p.z);
    p.sArm = me.arm;
    p.sAim = me.aim;
    p.sHands = me.hands;
    p.sSpeed = me.speed;
    p.sJump = me.jump;
    p.sSpin = me.spin;
    p.tall = me.tall;
    p.sig = me.sig;
    return p;
  }
  ball(me, c) {
    const b = { ...BF, skip: this.sim.who[0], sArm: me.arm, sAim: me.aim, sSpin: me.spin };
    for (const n of BALLS) b[n] = me[n];
    fit(b);
    if (c.use) this.arm(b, me, c);
    return b;
  }
  arm(b, me, c) {
    b.sigR = me.sig;
    (c.marks || []).forEach((q, n) => {
      b['k' + n * 3] = q.x;
      b['k' + (n * 3 + 1)] = q.y;
      b['k' + (n * 3 + 2)] = q.z;
      b.kn = n + 1;
    });
  }
  /** the ball alone, thrown exactly so: does it do the call, and could these legs be there? -> null or where and when */
  quick(me, c) {
    return run(this.flight(me, c));
  }
  /** the same, a piece at a time */
  *flight(me, c) {
    const { call } = this.o,
      ph = this.ph,
      p = this.body(me, c),
      b = this.ball(me, c),
      j = new Judge(call),
      S = this.mini,
      V = T.move.sprint * stat(p.sSpeed, 'speed') * 0.85,
      A = ABILITIES[b.kind],
      id = idOf(me.sig);
    let from = { x: p.x, z: p.z, t: HUMAN.see },
      out = null;
    const hand = handOf(p, p.look, c.back);
    S.t = c.t;
    launchFrom(b, hand, fitAim(ph, hand, c.aim, b.r, c.t), c.power, c.lob, c.t);
    if (b.skip) this.ph.now = c.t;
    for (let i = 0; i < 216; i++) {
      if (i % 40 === 39) yield;
      S.t = c.t + i / 60;
      const h = b.y - p.gy,
        t = i / 60,
        d = hypot2(b.x - from.x, b.z - from.z),
        there = h > 0.4 && h < 1.95 && d < 0.3 + V * max(0, t - from.t);
      if (c.use) {
        let press = i === c.at || i === c.off;
        if (b.sigR && c.at === -1) press = j.ready && t > 0.3;
        if (b.sigR && c.at === -2 && there && (b.n || t > 0.35)) {
          p.x = b.x;
          p.z = b.z;
          press = true;
        }
        S.events.length = 0;
        const was = p.x;
        stepSig(S, p, b, pack({ b: press ? BTN.SIG : 0, yaw: p.look, aim: c.to, mx: c.sx, mz: c.sz }));
        p.prev = press ? BTN.SIG : 0;
        if (b.mode !== BALL.FLY) return j.ready && !j.fail && !call.into && !call.sac ? { x: p.x, z: p.z, i } : null;
        if (id === 'zip' && b.sig) {
          p.x += p.vx / 60;
          p.y += p.vy / 60;
          p.z += p.vz / 60;
          from = { x: p.x, z: p.z, t };
        } else if (p.x !== was) from = { x: p.x, z: p.z, t: t + 0.1 };
      }
      const held = i >= c.ab && i < c.ab + c.abH ? 1 : 0;
      if (held && !b.held) A.use?.(b, null, p);
      b.held = held;
      stepBall(ph, b, 1 / 60, (e) => void j.feed(e), null, p);
      if (b.wet) return call.sac && j.ready ? { x: p.x, z: p.z, i } : null;
      if (j.fail) return null;
      if (!j.ready) continue;
      if (call.into) {
        if (t > 0.4 && this.inBin(b)) return { x: p.x, z: p.z, i };
      } else if (call.sac) return { x: p.x, z: p.z, i };
      else if (there && t > 0.35 && !(b.sigR && c.at < 0)) return { x: b.x, z: b.z, i };
    }
    return out;
  }
  /** for real: a person does it, with the whole simulation. n: which mistakes they make, -1 for none */
  attempt(me, c, n) {
    return run(this.trying(me, c, n));
  }
  /** the same, a piece at a time */
  *trying(me, c, n) {
    const { call } = this.o,
      s = this.sim,
      ph = this.ph,
      g = n < 0 ? () => 0 : bell(n * 131 + 1),
      H = HUMAN,
      j = new Judge(call),
      lead = 4 + swingOf(c.back);
    s.load(this.blank);
    s.t0 = c.t - lead / 60;
    const p = this.body(me, c),
      b = s.give(0, Object.fromEntries(BALLS.map((q) => [q, me[q]])));
    if (c.use) {
      p.meter = p.sigOn = 1;
      this.arm(b, me, c);
    }
    let yaw = p.look;
    const wob = (q) => {
        const far = hypot3(q.x - p.x, q.y - p.y - 1.6, q.z - p.z),
          a = atan2(q.x - p.x, q.z - p.z),
          e = (g() * far * H.point) / 57.3;
        return { x: q.x - cos(a) * e, y: q.y + (g() * far * H.point) / 57.3, z: q.z + sin(a) * e };
      },
      aim = wob(c.aim),
      full = T.throw.fill * stat(p.sAim, 'fill'),
      hold = max(5, Math.round((c.power * full + g() * H.release) * 60)),
      wrong = g() * H.close,
      keep = (c.lob ? BTN.LOB : 0) | (c.back ? BTN.BACK : 0),
      late = Math.round(g() * H.release * 60),
      at = c.at < 1e8 && c.at > 0 ? max(1, c.at + late) : c.at,
      off = c.off < 1e8 ? max(at + 2, c.off + Math.round(g() * H.release * 60)) : 1e9,
      ab = c.ab < 1e8 ? max(1, c.ab + Math.round(g() * H.release * 60)) : 1e9,
      to = c.use ? wob(c.to) : aim,
      see = Math.round(H.see * 60),
      id = idOf(me.sig);
    s.step([pack({ b: BTN.THROW | keep, yaw, aim })]);
    // holding the button does nothing but fill the meter: skip to the end of that
    p.windT = (hold - 2) / 60;
    p.power = min(1, (hold - 2) / 60 / full);
    for (let i = 0; i < 2; i++) s.step([pack({ b: BTN.THROW | keep, yaw, aim })]);
    for (let i = 0; i < 20 && b.mode === BALL.HAND; i++) s.step([pack({ b: keep, yaw, aim })]);
    for (const e of s.events) if (e.type === 'hit') j.feed(e.e);
    let go = null,
      pressed = 0,
      spun = false,
      told = 0;
    for (let i = 1; i < 330 && b.mode === BALL.FLY; i++) {
      if (i % 16 === 15) yield;
      const waits = (c.use && (b.sigR || b.sig) && c.at < 1e8) || i < ab;
      if (call.into) {
        if (j.ready && b.tt > 0.4 && this.inBin(b)) return !call.spin || spun;
      } else if (call.sac) {
        if (j.ready && (!call.spin || spun)) return true;
      } else if (i >= see && i % (go ? 8 : 4) === 0) {
        // where can I be before the ball is? While a move is still to come they go by the plan
        if (waits && i < c.got.i) go = { ...c.got, at: s.tick + c.got.i - i };
        else {
          go = null;
          let best = 1e9;
          const w = Object.assign(Object.create(Judge.prototype), j, { events: [] }),
            v = T.move.sprint * stat(p.sSpeed, 'speed') * 0.85,
            q = { ...b, t: s.t };
          for (let k = 0; k < 170; k++) {
            if (k % 60 === 59) yield;
            stepBall(ph, q, 1 / 60, (e) => void w.feed(e), null, null);
            if (q.wet || w.fail) break;
            if (k % 2 || !w.ready) continue;
            const h = q.y - p.gy;
            if (h < 0.4 || h > 1.95) continue;
            const l = max(0, hypot2(q.x - p.x, q.z - p.z) - 0.3) / v - k / 60;
            if (l < best) {
              best = l;
              go = { x: q.x, z: q.z, at: s.tick + k };
            }
            if (l <= 0) break;
          }
        }
      }
      let mx = 0,
        mz = 0,
        btn = i >= ab && i < ab + c.abH ? BTN.ABILITY : 0;
      if (c.use && b.sig && id === 'steer') {
        mx = c.sx;
        mz = c.sz;
      } else if (call.spin && !spun && i < 90) {
        yaw = i * 0.135;
        mz = 1;
      } else if (go) {
        const dx = go.x - p.x,
          dz = go.z - p.z,
          l = hypot2(dx, dz);
        yaw = atan2(b.x - p.x, b.z - p.z);
        if (l > 0.3) {
          const k = min(1, l / 0.9) / l;
          mx = (-cos(yaw) * dx + sin(yaw) * dz) * k;
          mz = (sin(yaw) * dx + cos(yaw) * dz) * k;
          if (l > 1.5) btn |= BTN.SPRINT;
          if (l > 0.5 && i > see + 20 && hypot2(p.vx, p.vz) < 1 && i % 12 < 2) btn |= BTN.JUMP; // something low in the way: over it
        }
        if (call.jump && j.ready && go.at - s.tick < 14) btn |= BTN.JUMP;
      }
      if (c.use) {
        let press = i === at || i === off;
        if (b.sigR && c.at === -1) press = j.ready && i > 18 + abs(late) && !(p.prev & BTN.SIG);
        if (b.sigR && c.at === -2) {
          const w = passing(p, b, 0, 0.1);
          press =
            (b.n > 0 || b.tt > 0.35) && w.best < catchOf(p.sHands).reach && w.off < 0.05 + wrong && !(p.prev & BTN.SIG);
        }
        if (press) btn |= BTN.SIG;
      }
      if (j.ready && !pressed && !call.into && !call.sac && !(call.jump && p.y - p.gy < 0.15)) {
        const w = passing(p, b, 0, 0.12);
        if (w.best < catchOf(p.sHands).reach && w.off < 0.03 + max(-0.02, wrong)) {
          btn |= BTN.CATCH;
          pressed = 1;
        }
      }
      if (pressed && ++told > 25) pressed = told = 0; // missed it: once more
      s.step([pack({ b: btn, yaw, aim: to, mx, mz })]);
      for (const e of s.events) {
        if (e.slot) continue;
        if (e.type === 'hit') j.feed(e.e);
        else if (e.type === 'spun') spun = true;
        else if (e.type === 'catch' && !e.loose)
          return j.ready && !j.fail && !call.into && !call.sac && (!call.spin || spun) && (!call.jump || e.air);
      }
      if (j.fail) return false;
      if (b.wet) return !!call.sac && j.ready;
    }
    return false;
  }
  /** how often it works with human mistakes, 0 to 1 */
  *odds(me, c, n = 24, from = 0) {
    let w = 0;
    for (let k = 0; k < n; k++) w += (yield* this.trying(me, c, from + k)) ? 1 : 0;
    return w / n;
  }
  /** starting from a throw that somebody else made: the same, then a little to the side of it, again and again */
  near(me, c0, r, tries) {
    const g = () => (r() + r() + r() - 1.5) * 1.4,
      odds = (c, n) => run(this.odds(me, c, n));
    let best = null;
    for (let n = 0; n < tries; n++) {
      const k = n && min(1, 0.2 + n / 80),
        c = {
          ...c0,
          aim: { x: c0.aim.x + g() * 0.6 * k, y: c0.aim.y + g() * 0.6 * k, z: c0.aim.z + g() * 0.6 * k },
          power: clamp(c0.power + g() * 0.25 * k),
          at: c0.at > 0 && c0.at < 1e8 ? max(1, c0.at + Math.round(g() * 8 * k)) : c0.at,
        };
      c.got = this.quick(me, c);
      if (!c.got || odds(c, 12) < ENOUGH) continue;
      const o = odds(c, 48);
      if (!best || o > best.odds) best = { c, odds: o };
      if (o >= ENOUGH) break;
    }
    return best;
  }
  /**
   * The first throw that really does it, in the whole simulation. From the setter's throw outwards, then anything at all. -> { c, n, clean } or, when
   * there is none, { c: null, n, near }: near throws looked right for the ball alone
   */
  first(me, c0, t, r, like, tries) {
    const g = () => (r() + r() + r() - 1.5) * 1.4,
      close = tries / 4;
    let near = 0;
    for (let n = 0; n < tries; n++) {
      const k = n && min(1, 0.1 + n / 300),
        c =
          n < close
            ? {
                ...c0,
                aim: { x: c0.aim.x + g() * 0.7 * k, y: c0.aim.y + g() * 0.7 * k, z: c0.aim.z + g() * 0.7 * k },
                power: clamp(c0.power + g() * 0.35 * k),
                at: c0.at > 0 && c0.at < 1e8 ? max(1, c0.at + Math.round(g() * 8 * k)) : c0.at,
              }
            : this.think(me, t, r, like);
      if (!c) continue;
      c.got = this.quick(me, c);
      if (!c.got) continue;
      near++;
      for (const m of [-1, 0, 1, 2]) if (this.attempt(me, c, m)) return { c, n: n + 1, clean: m < 0 };
    }
    return { c: null, n: tries, near };
  }
  /** the best throw somebody with these numbers finds. Yields often. -> { c, odds } or null */
  *search(me, t, r, like, tries, close = false) {
    let best = null,
      n = 0,
      hits = 0;
    const good = [];
    const look = function* (c) {
      c.got = yield* this.flight(me, c);
      yield;
      if (!c.got) return;
      hits++;
      let w = 0;
      for (let k = 0; k < 6; k++) {
        w += (yield* this.trying(me, c, 900 + k)) ? 1 : 0;
        yield;
      }
      c.w = w;
      good.push(c);
      if (w < 2) return;
      let all = 0;
      for (let k = 0; k < 24; k++) {
        all += (yield* this.trying(me, c, k)) ? 1 : 0;
        if (k % 2) yield;
        if (k === 11 && all < 2) break;
      }
      if (all / 24 >= ENOUGH) {
        // so many throws are looked at that some only seem good. Once more, with other mistakes
        for (let k = 24; k < 48; k++) {
          all += (yield* this.trying(me, c, k)) ? 1 : 0;
          if (k % 2) yield;
        }
        all /= 2;
      }
      if (!best || all / 24 > best.odds) best = { c, odds: all / 24 };
    }.bind(this);
    for (; n < tries && hits < 60; n++) {
      const c = this.think(me, t, r, like, close ? n && 0.25 : -1);
      if (!c) continue;
      yield* look(c);
      if (best?.odds >= ENOUGH) return best;
    }
    // nothing yet: a little to the side of the most promising ones
    const g = () => (r() + r() + r() - 1.5) * 1.4;
    for (let k = 0; k < 24 && good.length; k++) {
      good.sort((a, b) => b.w - a.w);
      const b = good[k % min(3, good.length)];
      if (good.length > 40) good.length = 40;
      yield* look({
        ...b,
        aim: { x: b.aim.x + g() * 0.2, y: b.aim.y + g() * 0.2, z: b.aim.z + g() * 0.2 },
        power: clamp(b.power + g() * 0.06),
        at: b.at > 0 && b.at < 1e8 ? max(1, b.at + Math.round(g() * 4)) : b.at,
      });
      if (best?.odds >= ENOUGH) return best;
    }
    return best;
  }
}
const abs = Math.abs;
/** does any of this move? Then it matters when they throw */
const rides = (phys, call) =>
  [...call.hits, call.into].some(
    (h) => h && phys.movers.some((m) => !m.crew && m.col.some((c) => c.s === h.split('.')[0])),
  );
