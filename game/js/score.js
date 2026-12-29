// What a throw is worth, the same in every game: ((Hard + Look) x Call + Skill + Risk) x Fresh. Why: docs/plans/challenges.md
// Hard comes from trying: the throw is repeated 24 times with the small errors of an unsteady hand, always the same ones, and we count how
// often it goes wrong. So an easy ricochet at arm's length is easy however many things it touches. No drawing in here, and no Math.random.
import { Judge, risk, simulate, FLOOR } from './shots.js';
import { parent } from './parts.js';
import { sin, cos, hash, hypot, PI } from './sim/dmath.js';

/** the errors: up to 4% of speed and 2 degrees each way, times these */
const SIZES = [0.5, 1, 2],
  SPEED = 0.04,
  ANGLE = (2 * PI) / 180,
  EACH = 8;
const WOBBLES = SIZES.flatMap((k) =>
  Array.from({ length: EACH }, (_, i) => [1, 2, 3].map((q) => (hash(i, q, 9) * 2 - 1) * k)),
);
export const TRIES = WOBBLES.length;
/** the same throw with a small error. r: three numbers from -1 to 1 (speed, sideways, up and down) */
export function wobbled(b, [r1, r2, r3]) {
  const h = hypot(b.vx, b.vz) || 1e-6,
    f = 1 + r1 * SPEED,
    c = cos(r2 * ANGLE),
    s = sin(r2 * ANGLE),
    u = cos(r3 * ANGLE),
    w = sin(r3 * ANGLE),
    flat = (h * u - b.vy * w) * f,
    dx = b.vx / h,
    dz = b.vz / h;
  return { ...b, vx: (dx * c - dz * s) * flat, vz: (dx * s + dz * c) * flat, vy: (b.vy * u + h * w) * f };
}
export const WOBBLE = WOBBLES;

/** does this throw make the line, and does it come back to where the thrower can be by then? who: where they stood */
export function works(phys, place, b0, who, call) {
  const b = { ...b0, wet: false },
    j = new Judge(call, true),
    t0 = b.t,
    cup = call.into && place.col.find((c) => c.t === 'cup' && c.s === call.into);
  let ok = false;
  simulate(
    phys,
    b,
    cup ? 5 : 3.6,
    (e) => {
      j.feed(e);
      if (call.sac && j.ready) ok = true;
      if (ok || j.fail) return false;
    },
    (q, i) => {
      if (i % 2 || !j.ready || call.sac) return;
      if (cup) {
        if (
          hypot(q.x - cup.c[0], q.z - cup.c[2]) < cup.r &&
          q.y < cup.c[1] + cup.h - 0.05 &&
          q.y > cup.c[1] - cup.h &&
          hypot(q.vx, q.vy, q.vz) < 2.5
        )
          return !(ok = true);
        return;
      }
      const t = q.t - t0,
        h = q.y - who.y;
      if (t < 0.25 || h < 0.35 || h > 1.95) return;
      if (hypot(q.x - who.x, q.z - who.z) < 0.55 + 3.8 * Math.max(0, t - 0.4)) return !(ok = true);
    },
  );
  return ok;
}
/** the town without the people in it: nobody's score depends on who happened to stand there */
const empty = (phys) => {
  const q = Object.create(phys);
  q.movers = phys.movers.filter((m) => !m.crew);
  return q;
};
/** Hard, 0 to 100, worked out a few repeats at a time so that no phone stutters. think(n) until done, then value */
export class Hard {
  constructor(phys, place, b, who, call) {
    Object.assign(this, { phys: empty(phys), place, b: { ...b }, who: { ...who }, call, n: 0, made: 0 });
  }
  think(k = 1) {
    while (k-- > 0 && this.n < TRIES)
      if (works(this.phys, this.place, wobbled(this.b, WOBBLES[this.n++]), this.who, this.call)) this.made++;
    return this.done;
  }
  get done() {
    return this.n >= TRIES;
  }
  get value() {
    // the repeats don't know about your body: these three are harder than the ball's path says
    const more = (this.call.back ? 10 : 0) + (this.call.spin ? 10 : 0) + (this.call.jump ? 10 : 0);
    return Math.min(100, Math.round((100 * (this.n - this.made)) / (this.n || 1)) + more);
  }
  finish() {
    this.think(TRIES);
    return this.value;
  }
}
export const hardWord = (h) => (h < 20 ? 'Easy' : h < 45 ? 'Tricky' : h < 70 ? 'Hard' : 'Very hard');

export const PAY = { none: 0.5, normal: 1.5, extra: 0.25, least: 0.75, exact: 2, look: 15, skill: 10 };
/** by dangerStep: only where the ball can really be lost */
export const RISK = [0, 5, 15, 30, 50];
/** how: 'none', 'normal' or 'exact'. extra: bounces nobody called */
export const times = (how, extra = 0) =>
  how === 'none' ? PAY.none : how === 'exact' ? (extra ? 0 : PAY.exact) : Math.max(PAY.least, PAY.normal - PAY.extra * extra); // prettier-ignore
/** line: { hard, call } */
export const base = (hard, call, surf) => hard + Math.min(PAY.look, risk(call, surf));

/** what a line used up: its targets. Never the floor, never the order, never where you stood */
export const targetsOf = (call, called) => [
  ...new Set([...call.hits, call.into].filter((h) => h && !FLOOR(parent(h))).map((h) => (called ? h : parent(h)))),
];
const LEFT = [1, 0.5, 0.25, 0];
/** Targets wear out during one run: all of it, half, a quarter, nothing */
export class Wear {
  constructor() {
    this.used = new Map();
  }
  left(id) {
    return LEFT[Math.min(this.used.get(id) || 0, LEFT.length - 1)];
  }
  /** what a line is still worth: the average of its targets */
  of(ids) {
    return ids.length ? ids.reduce((a, id) => a + this.left(id), 0) / ids.length : 0;
  }
  use(ids) {
    for (const id of ids) this.used.set(id, (this.used.get(id) || 0) + 1);
  }
  get size() {
    return this.used.size;
  }
}

/** One throw on its way to being points. Made when the ball leaves the hand; think() a little every frame; settle() when it is caught;
 *  then, once done, points(). A called line starts at once, an uncalled one is only known at the end */
export class Tally {
  constructor(phys, place, b, who, call) {
    Object.assign(this, { phys, place, b: { ...b }, who: { ...who }, call: call || null, over: false });
    this.called = call && !call.sac ? new Hard(phys, place, b, who, call) : null;
    this.free = null;
  }
  /** did: the line the ball really made. ok: the called line was made. o: { extra, skill, risk } */
  settle(did, ok, o = {}) {
    Object.assign(this, { over: true, did, ok: !!(ok && this.call), extra: o.extra || 0, skill: o.skill || 0, risk: o.risk || 0 }); // prettier-ignore
    if (!this.ok) this.called = null;
    const exact = !!this.call?.exact,
      real = did && targetsOf(did, false).length;
    // exactly is all or nothing. Otherwise what the ball did may turn out to be worth more than what you called
    if (real && !exact && !(this.ok && !this.extra)) this.free = new Hard(this.phys, this.place, this.b, this.who, did);
    return this;
  }
  think(k = 1) {
    if (this.called && !this.called.done) this.called.think(k);
    else if (this.free && !this.free.done) this.free.think(k);
    return this.done;
  }
  get done() {
    return this.over && (!this.called || this.called.done) && (!this.free || this.free.done);
  }
  /** { pts, hard, how, extra, fresh, ids, line } or null if there was nothing to pay for. wear: null where nothing wears out */
  points(surf, wear = null) {
    const all = [];
    if (this.called)
      all.push([this.called, this.call, this.call.exact ? 'exact' : 'normal', this.extra, targetsOf(this.call, true)]);
    if (this.free) all.push([this.free, this.did, 'none', 0, targetsOf(this.did, false)]);
    let best = null;
    for (const [H, line, how, extra, ids] of all) {
      if (!ids.length) continue;
      const hard = H.value,
        fresh = wear ? wear.of(ids) : 1,
        pts = Math.round((base(hard, line, surf) * times(how, extra) + this.skill + this.risk) * fresh);
      if (!best || pts > best.pts) best = { pts, hard, how, extra, fresh, ids, line };
    }
    return best;
  }
}

export const MEDALS = ['Bronze', 'Silver', 'Gold'];
/** 0 none, 1 bronze, 2 silver, 3 gold, 4 better than the host */
export const medalOf = (score, list) => list.filter((m) => score >= m).length;
/** coins for going from one medal to the next. Half for bronze, the rest at silver, half as much again at gold */
export const coinsFor = (from, to, coins) => {
  const sum = (m) => (m >= 3 ? coins + Math.ceil(coins / 2) : m >= 2 ? coins : m >= 1 ? Math.ceil(coins / 2) : 0);
  return Math.max(0, sum(to) - sum(from));
};
