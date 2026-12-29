// Risk: how likely it is that this throw costs you the ball. Nothing to do with how good it looks: that is style, in shots.js.
// The same throw is imagined many times, each a little off (always the same errors: score.js). Each time you miss the first chance to catch
// it and run after it. What counts is only whether the ball is gone before you get there: in the water, down a gutter, under a wheel, over
// the fence. Speed, height and a long walk count by themselves for nothing: where the ball ends up already shows them.
import { simulate } from './shots.js';
import { wobbled, WOBBLE } from './score.js';
import { BF } from './sim/state.js';
import { clamp } from './util.js';
import { swallowed } from './holes.js';
import { pinched } from './tires.js';
const LONG = 8 /* seconds an imagined ball is followed */,
  RUN = 5.5; /* metres a second, after it */
/** the errors: normal and double. Taken in turn, so that a few already say something */
const OFF = Array.from({ length: 16 }, (_, i) => WOBBLE[8 + ((i * 9) % 16)]);

/** One imagined throw. What takes the ball: 'water', 'gutter', 'wheels', 'over' or the name of a thing in cf.ride. null: you get it back.
 *  Where you stand is under the ball */
export function imagine(phys, cf, b0, i = 0) {
  const b = wobbled({ ...BF, ...b0, wet: false }, OFF[i % OFF.length]),
    x0 = b0.x,
    y0 = b0.y - 1.5,
    z0 = b0.z,
    t0 = b.t || 0;
  let last = null,
    why = null,
    first = -1, // when you could have caught it
    still = 0,
    n = 0;
  simulate(
    phys,
    b,
    LONG,
    (e) => {
      last = e.s;
      if (cf.ride?.crushed && pinched(e, b)) why = 'wheels';
      if (cf.holes && !e.m && swallowed(cf.holes, { ...b, vy: -e.v })?.kind === 'gutter') why = 'gutter';
      if (why) return false;
    },
    (q) => {
      const r = cf.ride?.[last];
      if (r && Math.abs(q[r[2]]) > r[3] && (!r[4] || r[4](q))) return !(why = last);
      if (Math.abs(q.x) > cf.bounds[0] || Math.abs(q.z) > cf.bounds[1] || q.y < -30) {
        if (cf.over) why = 'over';
        return false;
      }
      if (n++ % 3) return;
      const t = q.t - t0,
        d = Math.hypot(q.x - x0, q.z - z0),
        h = q.y - y0;
      if (first < 0) {
        if (t > 2.5 || (t > 0.25 && h > 0.2 && h < 1.95 && d < 0.55 + 4.8 * Math.max(0, t - 0.3))) first = t;
        return;
      }
      still = q.vx * q.vx + q.vy * q.vy + q.vz * q.vz < 0.2 ? still + 0.05 : 0;
      if (still > 0.5) return false;
      const far = d + 2 * Math.abs(h);
      if (t > first + 0.6 && far < 40 && far < 1.2 + RUN * (t - 0.5) && q.y - phys.ground(q.x, q.y + 0.3, q.z, q.t, 'crew') < 1.9) return false; // prettier-ignore
    },
  );
  return b.wet ? 'water' : why;
}
/** 0 to 1: the share that is lost. As a number from 0 to 10, which is what everything else asks for: below 1.5 safe, then in steps */
const STEPS = [
  [0, 0],
  [0.05, 1.5],
  [0.15, 3],
  [0.35, 5],
  [0.6, 7],
  [1, 10],
];
export function dangerOf(p) {
  const share = clamp(p);
  const i = Math.max(
      1,
      STEPS.findIndex((q) => share <= q[0]),
    ),
    [a, u] = STEPS[i - 1],
    [b, v] = STEPS[i];
  return Math.round((u + ((v - u) * clamp(share - a, 0, b - a)) / (b - a)) * 10) / 10;
}
const share = (l) => (l.length ? l.filter(Boolean).length / l.length : 0);
/** what takes it most often */
export const causeOf = (l) => {
  const n = {};
  for (const q of l) if (q) n[q] = (n[q] || 0) + 1;
  return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || null;
};
/** the cause, as you would say it */
export function causeName(why, cf, surf) {
  if (!why) return '';
  if (why === 'water') return cf.sea || 'the water';
  if (why === 'gutter') return 'the gutter';
  if (why === 'wheels') return 'the wheels';
  if (why === 'over' || cf.ride?.[why]?.[0] === cf.over?.[0]) return 'over the edge';
  return surf[why]?.label || 'gone for good';
}
export const dangerStep = (d) => (d < 1.5 ? 0 : d < 3 ? 1 : d < 5 ? 2 : d < 7 ? 3 : 4);
export const dangerWord = (d) => ['Safe', 'A bit risky', 'Risky', 'Very risky', 'Risky business'][dangerStep(d)];

/** What the risk would be, while you wind up. One imagined throw a frame. make(): the ball as it would leave your hand now */
export class Aim {
  constructor(phys, cf) {
    Object.assign(this, { phys, cf, list: [], way: null, n: 0 });
  }
  think(make) {
    const b = make(),
      h = Math.hypot(b.vx, b.vz) || 1;
    /* looking somewhere else: start again */
    if (this.way && (b.vx * this.way[0] + b.vz * this.way[1]) / h < 0.99) this.list = [];
    if (!this.list.length) this.way = [b.vx / h, b.vz / h];
    this.list.push(imagine(this.phys, this.cf, b, this.n++));
    if (this.list.length > 16) this.list.shift();
  }
  get value() {
    return dangerOf(share(this.list));
  }
  get cause() {
    return causeOf(this.list);
  }
}

/** The risk of one throw, worked out a little every frame so nothing stutters */
export class Danger {
  constructor(phys, cf, b, n = OFF.length * 2) {
    Object.assign(this, { phys, cf, b: { ...b }, n, list: [] });
  }
  think(k = 2) {
    // the second time round a hair later, when the bus is somewhere else
    while (k-- > 0 && this.list.length < this.n) {
      const i = this.list.length;
      this.list.push(
        imagine(this.phys, this.cf, i < OFF.length ? this.b : { ...this.b, t: (this.b.t || 0) + 0.35 }, i),
      );
    }
  }
  get value() {
    return dangerOf(share(this.list));
  }
  get cause() {
    return causeOf(this.list);
  }
  finish() {
    this.think(this.n);
    return this.value;
  }
}
