// A pose in words an animator would use, and clips made of them.
//
//   pose({ hips: { down: 6, left: 3 }, chest: { bend: 10, turn: -20 }, R: { fwd: 40, elbow: 90 }, footL: { fwd: 20 } })
//
// Lengths are centimetres, turns are degrees. Everything not named stays as in the pose it is built on (STAND by default).
//   hips   left  up (down: the same, negative)  fwd  |  tilt: belly forward and down  turn: to the left  lean: to the left
//   chest  bend: forward  turn: to the left  lean: to the left          measured from the hips
//   head   down  turn  tilt                                             measured from the way the body faces, not from the chest,
//                                                                       because people keep their heads level by themselves
//   L, R   shrug  push: shoulder blade up / forward
//          fwd: upper arm raised forward (180 is straight up)  out: raised sideways  twist: turned inwards about itself
//          elbow: bent  palm: turned to face back (minus: to face forward)  wrist: bent towards the palm  side: towards the thumb
//          curl: fingers  point: index finger on its own  thumb
//          With out: 90, fwd becomes how far the forearm is laid back, which is how throwing is described
//   footL, footR   out  up  fwd: where the sole is, from the middle of the body   heel: heel up (minus: toes up)
//                  turn: toes outwards   knee: knee outwards
import { clamp } from './math.js';
const HAND = ['shrug', 'push', 'fwd', 'out', 'twist', 'elbow', 'palm', 'wrist', 'side', 'curl', 'point', 'thumb'],
  FOOT = ['out', 'up', 'fwd', 'heel', 'turn', 'knee'];
export const PARTS = {
  hips: ['left', 'up', 'fwd', 'tilt', 'turn', 'lean'],
  chest: ['bend', 'turn', 'lean'],
  head: ['down', 'turn', 'tilt'],
  L: HAND,
  R: HAND,
  footL: FOOT,
  footR: FOOT,
};
/** where each number lives in a pose array: C.R.elbow, C.hips.up ... */
export const C = {};
export const GROUP = []; // which body part number i belongs to
let n = 0;
for (const [p, keys] of Object.entries(PARTS)) {
  C[p] = {};
  for (const k of keys) {
    C[p][k] = n++;
    GROUP.push(p);
  }
}
export const NC = n;
/** the numbers that change sign or side in a mirror */
const FLIP = new Set([C.hips.left, C.hips.turn, C.hips.lean, C.chest.turn, C.chest.lean, C.head.turn, C.head.tilt]);
const SWAP = new Int32Array(NC);
for (let i = 0; i < NC; i++) SWAP[i] = i;
for (const [a, b] of [
  ['L', 'R'],
  ['footL', 'footR'],
])
  for (const k of PARTS[a]) {
    SWAP[C[a][k]] = C[b][k];
    SWAP[C[b][k]] = C[a][k];
  }
export const mirrorTo = (o, p) => {
  for (let i = 0; i < NC; i++) o[SWAP[i]] = FLIP.has(i) ? -p[i] : p[i];
  return o;
};
export const mirror = (p) => mirrorTo(new Float64Array(NC), p);
export function pose(words, on = STAND) {
  const o = new Float64Array(NC);
  if (on) o.set(on);
  for (const [p, w] of Object.entries(words)) {
    const parts = p === 'arms' ? ['L', 'R'] : p === 'feet' ? ['footL', 'footR'] : [p];
    for (const q of parts)
      for (const [k, v] of Object.entries(w)) {
        if (q === 'hips' && k === 'down') o[C.hips.up] = -v;
        else if (C[q]?.[k] === undefined) throw new Error(`no such thing in a pose: ${q}.${k}`);
        else o[C[q][k]] = v;
      }
  }
  return o;
}
const relaxed = {
  fwd: 3,
  out: 11,
  twist: 8,
  elbow: 16,
  palm: 14,
  wrist: 6,
  curl: 0.34,
  point: 0.22,
  thumb: 0.25,
};
/** upright, arms hanging. Everything else is built on this */
export const STAND = pose({ L: relaxed, R: relaxed, feet: { out: 10, turn: 9, knee: 6 }, hips: { up: -1.2 } }, null);
export const mixPose = (o, a, b, t) => {
  for (let i = 0; i < NC; i++) o[i] = a[i] + (b[i] - a[i]) * t;
  return o;
};
/** o = o towards p, by t, only the numbers in mask (0..1 each) */
export const layer = (o, p, t, mask) => {
  for (let i = 0; i < NC; i++) {
    const k = mask ? t * mask[i] : t;
    if (k) o[i] += (p[i] - o[i]) * k;
  }
  return o;
};
/** o = o + (p - from) * t: the difference between two poses, added on top */
export const addPose = (o, p, t, from = STAND) => {
  for (let i = 0; i < NC; i++) o[i] += (p[i] - from[i]) * t;
  return o;
};
/** mask({ R: 1, chest: .5 }) or mask({ all: 1, footL: 0 }) */
export const mask = (w) => {
  const o = new Float64Array(NC).fill(w.all || 0);
  for (let i = 0; i < NC; i++) if (GROUP[i] in w) o[i] = w[GROUP[i]];
  return o;
};
/**
 * Keyed poses over time, with a smooth curve per number.
 *   new Clip([[0, A], [0.12, B, { ease: 'hit' }], [0.4, D]], { loop: false, late: { head: 0.03, L: 0.05 } })
 * Curves never overshoot a key by themselves: if you want overshoot, pose it. A number that turns round at a key eases there.
 * ease 'stop' rests at that key. 'hit' arrives at full speed. 'go' leaves at full speed.
 * late: this part does everything a little later: that is what overlap is.
 */
export class Clip {
  constructor(keys, o = {}) {
    this.keys = keys;
    this.loop = !!o.loop;
    this.t = keys.map((k) => k[0]);
    this.end = this.t[this.t.length - 1];
    this.late = new Float64Array(NC);
    for (let i = 0; i < NC; i++) this.late[i] = o.late?.[GROUP[i]] || 0;
    this.maxLate = Math.max(...this.late);
    const K = keys.length,
      t = this.t;
    // slopes in and out of every key
    this.a = keys.map(() => new Float64Array(NC));
    this.b = keys.map(() => new Float64Array(NC));
    for (let i = 0; i < NC; i++)
      for (let k = 0; k < K; k++) {
        const e = keys[k][2]?.ease,
          // in a loop the last key is the first one again
          pk = k > 0 ? k - 1 : this.loop ? K - 2 : -1,
          nk = k < K - 1 ? k + 1 : this.loop ? 1 : -1,
          v = keys[k][1][i],
          dp = pk < 0 ? 0 : (v - keys[pk][1][i]) / (k > 0 ? t[k] - t[pk] : this.end - t[pk]),
          dn = nk < 0 ? 0 : (keys[nk][1][i] - v) / (k < K - 1 ? t[nk] - t[k] : t[nk] - t[0]);
        let m = 0;
        if (dp * dn > 0) {
          const hp = k > 0 ? t[k] - t[pk] : this.end - t[pk],
            hn = k < K - 1 ? t[nk] - t[k] : t[nk] - t[0],
            w1 = 2 * hn + hp,
            w2 = hn + 2 * hp;
          m = (w1 + w2) / (w1 / dp + w2 / dn);
        }
        this.a[k][i] = e === 'hit' ? dp * 1.5 : e === 'stop' ? 0 : m;
        this.b[k][i] = e === 'go' ? dn * 1.5 : e === 'stop' ? 0 : m;
      }
  }
  sample(o, time) {
    const t = this.t,
      K = t.length;
    let k0 = 0,
      last = NaN;
    for (let i = 0; i < NC; i++) {
      let u = time - this.late[i];
      if (this.loop) u = (((u % this.end) + this.end) % this.end) + 0;
      else u = clamp(u, t[0], this.end);
      if (u !== last) {
        for (k0 = 0; k0 < K - 2 && u >= t[k0 + 1]; k0++);
        last = u;
      }
      const h = t[k0 + 1] - t[k0],
        s = (u - t[k0]) / h,
        s2 = s * s,
        s3 = s2 * s,
        p = this.keys[k0][1][i],
        q = this.keys[k0 + 1][1][i];
      o[i] =
        p * (2 * s3 - 3 * s2 + 1) +
        this.b[k0][i] * h * (s3 - 2 * s2 + s) +
        q * (3 * s2 - 2 * s3) +
        this.a[k0 + 1][i] * h * (s3 - s2);
    }
    return o;
  }
}
