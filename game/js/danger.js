// Risk: how likely this throw is to cost you the ball. Nothing to do with how good it looks: that is style, in shots.js.
// It imagines the same throw many times, each a little off, with nobody there to catch it, and follows where the ball goes.
// Water, long slopes, height and hard throws all count without any town having to say where they are.
import { simulate } from './shots.js';
import { BF } from './sim/state.js';
import { clamp } from './util.js';
import { swallowed } from './holes.js';
import { pinched } from './tires.js';
const STEP = 1 / 60,
  LONG = 8; /* seconds an imagined ball is followed */
const wobble = (n) => 1 + (Math.random() - 0.5) * 2 * n;

/** one imagined throw. lost: gone for good. drop: metres it fell below your feet. away: metres it ended up from you */
export function imagine(phys, cf, b0) {
  const a = (Math.random() - 0.5) * 0.14,
    c = Math.cos(a),
    s = Math.sin(a),
    p = wobble(0.08),
    b = {
      ...BF,
      ...b0,
      wet: false,
      vx: (b0.vx * c - b0.vz * s) * p,
      vz: (b0.vx * s + b0.vz * c) * p,
      vy: b0.vy * p * wobble(0.06),
    },
    feet = b0.y - 1.5;
  let last = null,
    lost = false,
    low = feet,
    still = 0;
  simulate(
    phys,
    b,
    LONG,
    (e) => {
      last = e.s;
      if (cf.ride?.crushed && pinched(e, b)) lost = true;
      if (cf.holes && !e.m && swallowed(cf.holes, { ...b, vy: -e.v })?.kind === 'gutter') lost = true;
    },
    (q) => {
      low = Math.min(low, q.y);
      const r = cf.ride?.[last];
      if (r && Math.abs(q[r[2]]) > r[3] && (!r[4] || r[4](q))) lost = true;
      still = q.vx * q.vx + q.vy * q.vy + q.vz * q.vz < 0.2 ? still + STEP : 0;
      if (lost || still > 0.5) return false;
      if (Math.abs(q.x) > cf.bounds[0] || Math.abs(q.z) > cf.bounds[1] || q.y < -30) return false;
    },
  );
  return { lost: lost || !!b.wet, drop: clamp(feet - low, 0, 30), away: Math.hypot(b.x - b0.x, b.z - b0.z) };
}

const FAR = 20 /* metres. Not lost, but a long walk */,
  WALK = 0.35; /* how much of a loss that is */
/** how many went wrong, 0 to 1 */
const share = (list) =>
  list.length ? list.reduce((a, q) => a + (q.lost ? 1 : q.away > FAR ? WALK : 0), 0) / list.length : 0;
/** Where you stand. These balls come back: throw away from the water and the bounce may still carry the ball over your shoulder into it.
 *  So balls leave this spot in every direction, and we count how many are lost. Worked out again when you move */
export class Spot {
  constructor(phys, cf, n = 32) {
    Object.assign(this, { phys, cf, n, list: [], at: null });
  }
  think(p, ball, k = 1) {
    if (!this.at || Math.hypot(p.x - this.at.x, p.z - this.at.z) > 1 || Math.abs(p.y - this.at.y) > 0.6) {
      this.at = { x: p.x, y: p.y, z: p.z };
      this.list = [];
    }
    while (k-- > 0 && this.list.length < this.n) {
      /* evenly round the compass, at the pace of a ball coming off a wall */
      const a = this.list.length * 2.39996,
        v = 5 + Math.random() * 5;
      this.list.push(
        imagine(this.phys, this.cf, {
          ...{ x: p.x, y: p.y + 1.5, z: p.z, vx: Math.sin(a) * v, vy: 1 + Math.random() * 2, vz: Math.cos(a) * v },
          ...{ wx: 0, wy: 0, wz: 0, lop: 0, curve: 1, skip: 'you', t: this.phys.now, ...ball },
        }),
      );
    }
  }
  finish(p, ball) {
    this.think(p, ball, this.n);
    return this.value;
  }
  get value() {
    return share(this.list);
  }
}

/** 0 to 10. throws: this throw, imagined many times. aim: share of all the strengths you might have thrown it at from here that go wrong.
 *  spot: how exposed the place you stand is. Both 0 to 1. Then speed and height */
export function dangerOf(list, speed, spot = 0, aim = 0) {
  if (!list.length) return 0;
  const drop = list.reduce((a, q) => a + q.drop, 0) / list.length,
    d =
      4 * Math.pow(clamp(share(list) / 0.5), 0.6) +
      1.5 * Math.pow(clamp(aim / 0.6), 0.8) +
      1.75 * Math.pow(clamp(spot / 0.45), 0.8) +
      1.5 * clamp((speed - 5) / 11) +
      1.25 * clamp(drop / 6);
  return Math.round(d * 10) / 10;
}
/** What the risk would be, while you wind up. One imagined throw a frame: by turns as hard as the needle says, and at any strength at all.
 *  make(power) gives the ball as it would leave your hand, power 0 to 1 */
export class Aim {
  constructor(phys, cf) {
    Object.assign(this, { phys, cf, list: [], any: [], way: null });
  }
  think(make, power, k = 1) {
    const b = make(power),
      h = Math.hypot(b.vx, b.vz) || 1;
    /* looking somewhere else: start again */
    if (this.way && (b.vx * this.way[0] + b.vz * this.way[1]) / h < 0.99) this.list = [];
    if (this.way && !this.list.length) this.any = [];
    if (!this.list.length) this.way = [b.vx / h, b.vz / h];
    while (k-- > 0) {
      this.odd = !this.odd;
      const l = this.odd ? this.list : this.any;
      l.push(imagine(this.phys, this.cf, this.odd ? b : make(Math.random())));
      if (l.length > 16) l.shift();
    }
    this.speed = Math.hypot(b.vx, b.vy, b.vz);
  }
  get wide() {
    return share(this.any);
  }
  value(spot) {
    return dangerOf(this.list, this.speed, spot, this.wide);
  }
}
export const dangerStep = (d) => (d < 1.5 ? 0 : d < 3 ? 1 : d < 5 ? 2 : d < 7 ? 3 : 4);
export const dangerWord = (d) => ['Safe', 'A bit risky', 'Risky', 'Very risky', 'Risky business'][dangerStep(d)];

/** The risk of one throw, worked out a little every frame so nothing stutters */
export class Danger {
  constructor(phys, cf, b, spot = 0, aim = 0, n = 40) {
    Object.assign(this, { phys, cf, b: { ...b }, spot, aim, n, list: [], speed: Math.hypot(b.vx, b.vy, b.vz) });
  }
  think(k = 2) {
    while (k-- > 0 && this.list.length < this.n) this.list.push(imagine(this.phys, this.cf, this.b));
  }
  get value() {
    return dangerOf(this.list, this.speed, this.spot, this.aim);
  }
  finish() {
    this.think(this.n);
    return this.value;
  }
}
