// Calling shots: what counts, how much style it has, and a solver that finds throws by actually simulating them.
import { DT, G as g } from './physics.js';
import { aimAt as aim, fit, launchFrom, speedOf, stepBall } from './sim/throw.js';
import { BF, BALL } from './sim/state.js';
import { hash } from './sim/dmath.js';
import { clamp } from './util.js';
import { counts, covers, parent, spots } from './parts.js';
/** what you stand on. The second line: the floors of the maps from Lil Rippers */
const FLOORS = new Set(['ground', 'road', 'steps', 'quay', 'roofs',
  'floor', 'carpet', 'planks', 'slate', 'tiles', 'deckfloor']); // prettier-ignore
export const FLOOR = (s) => FLOORS.has(s);
const CREW = new Set(['juno', 'teo', 'you']);
export const FLAIR = {
  back: { t: 'behind your back', r: 2.5 },
  spin: { t: 'spin all the way around', r: 1.5 },
  air: { t: 'catch it in the air', r: 1.5 },
  jump: { t: 'jump to catch it', r: 1.5 },
};
const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
export function sentence(c, surf, me = 'I') {
  // "I'm going to throw it behind my back, off the mural, off the bus, and catch it."
  const L = (s) => (surf[s] || { label: 'something' }).label,
    p = [];
  const bk = c.back ? (me === 'I' ? 'throw it behind my back' : 'throw it behind the back') : '';
  const hits = c.hits.map((s, i) => (i && c.hits[i - 1] === s ? 'back off ' : 'off ') + L(s));
  if (bk) p.push(bk);
  p.push(...hits);
  if (c.spin) p.push('spin around');
  const end = c.into
    ? `and land it in ${L(c.into)}`
    : c.sac
      ? 'and let it go'
      : c.air && c.jump
        ? 'and jump to catch it in the air'
        : c.air
          ? 'and catch it in the air'
          : c.jump
            ? 'and jump to catch it'
            : 'and catch it';
  const said = !p.length ? end.replace(/^and /, '') : p.length === 1 ? p[0] + ' ' + end : p.join(', ') + ', ' + end;
  return c.exact ? said + ', and nothing else' : said;
}
export const same = (a, b) =>
  JSON.stringify([a.hits, !!a.back, !!a.spin, !!a.air, !!a.jump, a.into || null, !!a.sac, !!a.exact]) ===
  JSON.stringify([b.hits, !!b.back, !!b.spin, !!b.air, !!b.jump, b.into || null, !!b.sac, !!b.exact]);
/** how hard and how pretty a shot is: its style. How likely it is to lose you the ball is danger.js */
export function risk(c, surf) {
  let r = 1,
    n = 0,
    low = false;
  for (const s of c.hits) {
    // a ball that hops along the ground: however often, it is one bounce
    const was = low;
    low = FLOOR(parent(s));
    if (low && was) continue;
    n++;
    r += 0.6 + (surf[s]?.risk ?? 1);
  }
  r += Math.max(0, n - 1) * 1.2;
  if (c.into) r += 3.5;
  for (const k of ['back', 'spin', 'air', 'jump']) if (c[k]) r += FLAIR[k].r;
  if (c.sac) r = Math.max(1, r - 0.5);
  return Math.round(r * 10) / 10;
}
export const riskWord = (r) =>
  r < 3 ? 'Easy' : r < 5 ? 'Cheeky' : r < 8 ? 'Stylish' : r < 12 ? 'Very stylish' : 'Ridiculous';
/** Watches one throw. feed() contacts, then ask for .state. strict: twice on the ground in a row is the end of it, unless that was called.
 *  A call that says `exact` is over at the first bounce nobody called. Otherwise those are only counted (extra); the last one, off the ground
 *  on its way into your hand, is free */
export class Judge {
  constructor(call, strict = false) {
    this.call = call;
    this.strict = strict;
    this.i = 0;
    this.ground = 0;
    this.events = [];
    this.fail = null;
    this.t0 = null;
    this.last = null;
    this.extra = 0;
    this.home = false;
    this.nears = []; /* bounces off the right thing but the wrong part of it */
  }
  feed(e) {
    const c = this.call,
      want = c.hits[this.i],
      yes = !!want && counts(want, e);
    /* one bounce can touch twice. The second touch only matters if it is the one that finds the called part */
    if (this.last && e.s === this.last.s && e.t - this.last.t < 0.05 && !(yes && !this.last.did && want.includes('.')))
      return;
    e.did = false;
    this.last = e;
    this.events.push(e);
    if (e.v < 0.5) return;
    if (yes) {
      e.did = true;
      this.i++;
      this.ground = this.strict && FLOOR(e.s) ? 1 : 0;
      return 'hit';
    }
    if (c.hits.length || c.into) this.stray(e);
    if (FLOOR(e.s)) {
      this.ground++;
      if (this.strict && this.ground > 1 && !(c.sac && this.ready)) this.fail = this.fail || 'dead';
      if (!c.into && !c.sac) {
        if (c.air) this.fail = this.fail || 'air';
        else if (this.ready && c.hits.length && FLOOR(c.hits[c.hits.length - 1])) this.fail = this.fail || 'dead';
        else if (this.ground > 2) this.fail = this.fail || 'dead';
      }
    } else if (this.strict) this.ground = 0;
    if (want?.includes('.') && e.s === parent(want)) {
      this.nears.push({ id: want, i: this.i, e });
      return 'near';
    }
    return 'extra';
  }
  /** a bounce that was not called. People and dogs walk into it by themselves, so they don't count */
  stray(e) {
    const c = this.call;
    if (e.m?.crew || CREW.has(e.s)) return;
    if (c.exact) this.fail = this.fail || 'extra';
    if (!c.exact && !c.into && !this.home && this.ready && FLOOR(e.s)) this.home = true;
    else this.extra++;
  }
  get ready() {
    return this.i >= this.call.hits.length;
  }
}
/** a ball set going by hand: in direction d at speed v, no aiming. For little tosses. A real throw is throwAt in sim/throw.js */
export const launch = (o, d, v, ball, t, spin = 0) => {
  const h = Math.hypot(d[0], d[2]) || 1e-6;
  return {
    ...fit({ ...BF, ...ball }),
    mode: BALL.FLY,
    x: o.x,
    y: o.y,
    z: o.z,
    vx: d[0] * v,
    vy: d[1] * v,
    vz: d[2] * v,
    wx: (spin * d[2]) / h,
    wy: 0,
    wz: (-spin * d[0]) / h,
    t,
  };
};
/** launch direction that carries a throw of speed v from a to b if there were no air. lob picks the high arc */
export const aimAt = (a, b, v, lob = false) => aim(a, b, v, lob, g);
/**
 * Play a ball on for T seconds, with the very steps the game takes. onHit(e) and onStep(b, i): return false to stop. i counts ticks (DT).
 * b: any ball, also one that is already flying. p: who threw it, for balls that care
 */
export function simulate(phys, b, T, onHit, onStep, p = null) {
  const n = Math.round(T / DT);
  let stop = false;
  b.kind ??= 0;
  b.n ??= 0;
  b.tt ??= 0;
  const hit = (e) => {
    if (onHit && onHit(e) === false) stop = true;
  };
  for (let i = 0; i < n && !stop; i++) {
    stepBall(phys, b, DT, hit, null, p);
    if (b.wet) break;
    if (onStep && onStep(b, i) === false) break;
  }
  return b;
}
/** Where could someone standing at `who` get a hand on this ball? */
export function meet(phys, b0, who, o = {}) {
  const b = { ...b0 },
    t0 = b.t;
  let best = null,
    j = o.judge ? Object.assign(Object.create(Judge.prototype), o.judge, { events: [] }) : null;
  const sp = o.speed ?? 4.8,
    react = o.react ?? 0.3,
    gy = who.y;
  simulate(
    phys,
    b,
    o.T ?? 4,
    (e) => {
      if (j) {
        j.feed(e);
        if (j.fail) return false;
      }
    },
    (q, i) => {
      if (i % 2) return;
      const t = q.t - t0;
      if (t < 0.25 || (j && !j.ready)) return;
      const h = q.y - gy;
      if (h < 0.35 || h > 1.95) return;
      const d = Math.hypot(q.x - who.x, q.z - who.z);
      if (d < (o.reach ?? 0.55) + sp * Math.max(0, t - react)) {
        if (o.ok && !o.ok(q)) return;
        best = { x: q.x, y: q.y, z: q.z, t, d, v: Math.hypot(q.vx, q.vy, q.vz) };
        return false;
      }
    },
    o.p,
  );
  return best;
}
function targets(place, id, movers, t, phys) {
  if (id.includes('.') || (!movers[id] && !place.col.some((c) => c.s === id)))
    return spots(phys, place, id, t + 0.7).map((q) => ({ c: q.c, h: q.h, yaw: q.r ? q.r[0] : 0 }));
  const a = place.col
    .filter((c) => c.s === id)
    .map((c) => ({
      c: c.c,
      h: c.h && c.h.length ? c.h : [c.r, c.h, c.r],
      yaw: c.t === 'box' && Array.isArray(c.r) ? c.r[0] : 0,
    }));
  const m = movers[id];
  if (m) {
    const p = m(t + 0.7);
    if (p) a.push({ c: [p.x, p.y + (m.h || 1.6), p.z], h: m.box || [1, 0.9, 3.5], yaw: 0 });
  }
  return a;
}
/** Generator: yields between batches so thinking never drops frames. */
export function* solve(phys, place, movers, who, hand, ball, o) {
  const rnd = o.rnd || Math.random,
    found = [],
    surfs = Object.keys(phys.surf).filter(
      (s) =>
        phys.surf[s].call &&
        !phys.surf[s].shy /* townspeople: the player may call them, nobody proposes it */ &&
        !s.includes('.') &&
        s !== 'ground' &&
        phys.surf[s].risk !== 0 /* a floor */ &&
        s !== 'railing' &&
        s !== 'steps' &&
        !['juno', 'teo', 'you'].includes(s),
    );
  /* parts: how often to go for an exact bit of something when making shots up, 0 to 1 */
  const near = (q) => Math.hypot(q.c[0] - who.x, q.c[2] - who.z) < 13 && q.c[1] - who.y < 7,
    bits = o.parts
      ? Object.keys(phys.surf).filter(
          (s) =>
            s.includes('.') &&
            phys.surf[s].call &&
            phys.surf[s].risk &&
            !phys.surf[parent(s)]?.shy &&
            !movers[parent(s)] &&
            spots(phys, place, s, phys.now || 0).some(near),
        )
      : [];
  const N = o.tries ?? 700,
    want = o.call;
  for (let n = 0; n < N; n++) {
    if (n % 14 === 13) yield found;
    const from = bits.length && rnd() < o.parts ? bits : surfs,
      first = want ? (want.hits[0] ?? 'ground') : from[Math.floor(rnd() * from.length)],
      // a floating ring (adventure) has no box to aim into
      T = targets(place, first, movers, phys.now || 0, phys).filter((k) => k.c && k.h);
    let q;
    if (want?.into && !want.hits.length) {
      const c = place.col.find((c) => c.s === want.into);
      q = { x: c.c[0] + (rnd() - 0.5) * 0.2, y: c.c[1] + c.h, z: c.c[2] + (rnd() - 0.5) * 0.2 };
    } else if (!T.length) continue;
    else {
      const k = T[Math.floor(rnd() * T.length)],
        c = Math.cos(k.yaw),
        s = Math.sin(k.yaw),
        lx = (rnd() * 2 - 1) * k.h[0],
        lz = (rnd() * 2 - 1) * k.h[2];
      q = {
        x: k.c[0] + lx * c + lz * s,
        y: k.c[1] + (rnd() * 2 - 1) * Math.min(k.h[1], first === 'ground' ? 9 : 3),
        z: k.c[2] - lx * s + lz * c,
      };
      if (first === 'ground') {
        const a = rnd() * 6.283,
          r = 0.4 + rnd() * 2.5;
        q = { x: hand.x + Math.cos(a) * r, y: who.y, z: hand.z + Math.sin(a) * r };
      } else if (!first.includes('.')) q.y = clamp(q.y, who.y + 0.15, who.y + 5.5 + (first === 'bell' ? 9 : 0));
    }
    if (Math.hypot(q.x - hand.x, q.z - hand.z) > 24) continue;
    // only throws a player could make: some power, flat or lobbed, at some point
    const power = rnd(),
      lob = rnd() < 0.25 || !!want?.back, // behind the back always goes high
      b = launchFrom(fit({ ...BF, ...ball }), hand, q, power, lob, phys.now || 0),
      v = speedOf(power, lob, ball),
      d = [b.vx / v, b.vy / v, b.vz / v],
      seq = [];
    let exact = -1; /* which bounce was off the part we went for */
    const j = want ? new Judge(want) : null;
    let bad = false;
    const start = { ...b };
    let got = null;
    simulate(
      phys,
      b,
      3.6,
      (e) => {
        if (e.v < 0.5) return;
        if (j) {
          j.feed(e);
          if (want?.sac && j.ready) {
            got = { t: b.t - start.t, x: e.x, y: e.y, z: e.z, D: 0 };
            return false;
          }
          if (j.fail) {
            bad = true;
            return false;
          }
        } else {
          if (FLOOR(e.s) && seq.length && FLOOR(seq[seq.length - 1])) return false;
          if (seq[seq.length - 1] !== e.s) seq.push(e.s);
          if (exact < 0 && first.includes('.') && covers(first, e.p)) exact = seq.length - 1;
        }
        if (seq.length > 4) return false;
      },
      (s, i) => {
        if (i % 3) return;
        const t = i * DT;
        if (want?.sac) return;
        if (want?.into) {
          if (j.ready && t > 0.4) {
            const c = place.col.find((c) => c.s === want.into);
            if (Math.hypot(s.x - c.c[0], s.z - c.c[2]) < c.r && s.y < c.c[1] + c.h - 0.05 && s.y > c.c[1] - c.h) {
              got = { t, x: s.x, y: s.y, z: s.z };
              return false;
            }
          }
          return;
        }
        const h = s.y - who.y;
        if (t < 0.35 || h < 0.5 || h > 1.8 || (j ? !j.ready : !seq.length)) return;
        const D = Math.hypot(s.x - who.x, s.z - who.z);
        if (D < 0.5 + 3.6 * Math.max(0, t - 0.45) && D < 6) {
          got = { t, x: s.x, y: s.y, z: s.z, D };
          return false;
        }
      },
    );
    if (!got || bad) continue;
    // off something nobody can call, or that has no name
    if (!want && seq.some((s) => !phys.surf[s]?.call || phys.surf[s].shy)) continue;
    const hits = want ? want.hits : seq.map((s, i) => (i === exact ? first : s)).filter((s) => phys.surf[s]?.call);
    if (
      !want &&
      (hits.some((s) => s === 'roofs' || s === 'misc') || !hits.some((s) => s !== 'ground' && phys.surf[s].risk !== 0))
    )
      continue;
    const call = want || { hits, back: false, spin: false, air: false, jump: false, into: null, sac: false };
    found.push({ b: start, d, v, aim: q, power, lob, call, got, r: risk(call, phys.surf), ease: got.D ?? 0 });
    if (found.length >= (o.enough ?? 40)) break;
  }
  return found;
}
/** Of several throws that work, prefer the one that still works when your hand wobbles. Always tries the same wobbles */
export function sturdiness(phys, s, who, n = 8, amt = 0.03) {
  let ok = 0;
  for (let i = 0; i < n; i++) {
    const b = { ...s.b },
      r = (q) => hash(i, q, 5) * 2 - 1;
    b.vx *= 1 + r(1) * amt;
    b.vy *= 1 + r(2) * amt;
    b.vz *= 1 + r(3) * amt;
    b.vx += r(4) * amt * s.v * 0.75;
    b.vz += r(5) * amt * s.v * 0.75;
    if (meet(phys, b, who, { judge: new Judge(s.call), speed: 3.8, react: 0.4, T: 3.6 })) ok++;
  }
  return ok / n;
}
