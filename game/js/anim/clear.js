// Keeps arms, hands and the ball out of the head (with hair and hat) and the chest. Whatever put the arm where it is, a pose, a blend or
// a hand that follows a ball, the whole arm is then turned about the shoulder until nothing of it is inside. Lengths and bends stay.
//
// First about the line from the shoulder to the hand: the elbow swings out, the hand stays exactly where it has to be. Whatever is left
// moves the hand as well, around the outside. What was needed is remembered and forgotten slowly, so the arm does not flutter.
import { v3, q4, set, sub, add, dot, len, norm, cross, qmul, qrot, qaxis, cpq, clamp } from './math.js';
import { BONE } from './rig.js';
const c = v3(),
  n = v3(),
  r = v3(),
  l = v3(),
  axis = v3(),
  sd = v3(),
  el = v3(),
  at = v3(),
  qi = q4(),
  qt = q4(),
  qs = q4(),
  qk = q4(),
  q0 = q4();
/** the head: a middle above the head bone, and how far it goes to the side, up, down, ahead and back. Metres, for a head of ordinary size */
const HEAD = { mid: [0, 0.095, -0.012], side: 0.132, up: 0.15, down: 0.137, front: 0.126, back: 0.13 },
  // the chest: an upright oval
  CHEST = { z: -0.005, side: 0.14, deep: 0.115, low: -0.12, high: 0.13 },
  OK = 0.002, // this deep is as good as outside
  THICK = { uparm: 0.066, forearm: 0.036, hand: 0.019 };
/** who wears wide sleeves or hair that stands out further than HEAD, by their way to move, measured on their bodies by
 * tools/anim/clear.mjs: how thick the upper arm and the forearm are, how far the hair stands out beside the jaw, and all round, metres */
export const WEAR = {
  lazy: [0.066, 0.05, 0.004, 0],
  showoff: [0.066, 0.036, 0.008, 0.006],
  runner: [0.066, 0.057, 0, 0.013],
  loose: [0.078, 0.069, 0.02, 0.002],
  sneaky: [0.068, 0.036, 0.02, 0.005],
  careful: [0.076, 0.08, 0.014, 0.012],
  square: [0.066, 0.063, 0.024, 0.008],
  flowing: [0.066, 0.058, 0.012, 0.01],
  lanky: [0.068, 0.058, 0.01, 0.008],
  breezy: [0.07, 0.064, 0.02, 0.012],
};
export class Clear {
  constructor() {
    this.old = [0, 0].map(() => ({ swing: 0, q: set4(q4()), stuck: 0 }));
    this.wear = null; // one of WEAR
    this.b = v3();
    this.h = v3();
  }
  forget() {
    for (const o of this.old) (o.swing = o.stuck = 0), set4(o.q);
  }
  /** how deep a point (thickness t) is in the head. n: the way out. big: the size of the head */
  head(rig, p, t, big) {
    const H = BONE.head;
    inv(qi, rig.wq[H]);
    qrot(l, qi, sub(l, p, rig.wp[H]));
    const x = l[0] - HEAD.mid[0] * big,
      y = l[1] - HEAD.mid[1] * big,
      z = l[2] - HEAD.mid[2] * big;
    if (this.wear) t += Math.max(this.wear[3], this.wear[2] * clamp(-y / 0.05));
    const A = HEAD.side * big + t,
      B = (y > 0 ? HEAD.up : HEAD.down) * big + t,
      C = (z > 0 ? HEAD.front : HEAD.back) * big + t,
      d = Math.hypot(x / A, y / B, z / C);
    if (d >= 1) return 0;
    set(n, x / A / A, y / B / B, z / C / C);
    if (len(n) < 1e-3) set(n, 1, 0, 0);
    norm(n);
    const out = d < 0.05 ? A : (1 / d - 1) * Math.abs(x * n[0] + y * n[1] + z * n[2]);
    qrot(n, rig.wq[H], n);
    return out;
  }
  chest(rig, p, t, wide, s) {
    const K = BONE.chest;
    inv(qi, rig.wq[K]);
    qrot(l, qi, sub(l, p, rig.wp[K]));
    if (l[1] < CHEST.low || l[1] > CHEST.high) return 0;
    const x = l[0],
      z = l[2] - CHEST.z,
      A = CHEST.side + wide + t,
      C = CHEST.deep + wide + t,
      d = Math.hypot(x / A, z / C);
    if (d >= 1) return 0;
    set(n, x / A / A, 0, z / C / C);
    if (len(n) < 1e-3) set(n, 0, 0, 1);
    norm(n);
    const out = d < 0.05 ? C : (1 / d - 1) * Math.abs(x * n[0] + z * n[2]);
    // from behind to in front an arm goes past its own side, never through
    n[0] += s * 0.7;
    norm(n);
    qrot(n, rig.wq[K], n);
    return out;
  }
  /** a place a hand is asked to go to, moved outside the head if it is in it. s: the side the arm is on */
  outside(rig, p, t, big, s) {
    const d = this.head(rig, p, t, big);
    if (d > 0) {
      // in the very middle there is no nearest way out: then it is the arm's own side
      const k = Math.min(1, d / (0.12 * big));
      qrot(r, rig.wq[BONE.head], set(r, s, 0, 0));
      for (let i = 0; i < 3; i++) p[i] += (n[i] * (1 - k * 0.6) + r[i] * k * 0.6) * d;
      const more = this.head(rig, p, t, big);
      for (let i = 0; i < 3; i++) p[i] += n[i] * more;
    }
  }
  /** a ball on its way to the hand, moved out of the chest. s: the side it goes past, coming from behind */
  round(rig, p, t, s) {
    const d = this.chest(rig, p, t, rig.body.broad || 0, s);
    for (let i = 0; i < 3; i++) p[i] += n[i] * (d > 0 ? d : 0);
  }
  /** the deepest point of this arm, turned by q about the shoulder. Leaves the point in `at` (from the shoulder) and the way out in `n` */
  worst(rig, g, q, big, ball, trunk) {
    const S = rig.wp[g.a],
      W = rig.wp,
      wide = rig.body.broad || 0,
      sleeve = wide * (big > 1.2 ? 0.4 : 1.5), // broad people wear wide sleeves, a baby does not
      up = Math.max(THICK.uparm + sleeve, this.wear?.[0] || 0),
      low = THICK.forearm + sleeve * 0.8,
      more = Math.max(0, (this.wear?.[1] || 0) - low),
      [, , f, e] = g.fingers;
    let most = 0;
    // chest: how much of the clothes over it does not count, metres. null: this part may be there
    const look = (x, y, z, t, chest) => {
      qrot(c, q, set(c, x - S[0], y - S[1], z - S[2]));
      const rx = c[0],
        ry = c[1],
        rz = c[2];
      add(c, c, S);
      let d = this.head(rig, c, t, big);
      if (d > most) (most = d), keep(rx, ry, rz);
      if (trunk && chest !== null && (d = this.chest(rig, c, t, wide - chest, g.s)) > most)
        (most = d), keep(rx, ry, rz);
    };
    const line = (A, B, from, to, t, chest) => {
      for (let i = 0; i <= 4; i++) {
        const u = from + ((to - from) * i) / 4;
        look(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u, t, chest);
      }
    };
    line(S, W[g.b], 0.35, 1, up, null);
    line(W[g.b], W[g.c], 0.1, 1, low + more, 0.035 + sleeve * 0.8 + more);
    line(W[g.c], W[f], 0.2, 1, THICK.hand, 0.01);
    line(W[f], W[e], 0.2, 2, 0.011, 0.01);
    if (ball) look(ball[0], ball[1], ball[2], rig.ballR, 0);
    set(at, keptA[0], keptA[1], keptA[2]);
    set(n, keptN[0], keptN[1], keptN[2]);
    return most;
  }
  /** pin, 0..1: how much the hand must stay exactly where it is. At 1 only the elbow may swing */
  arm(rig, g, big, holds, pin, dt) {
    const o = this.old[g.s > 0 ? 0 : 1],
      ball = holds ? rig.handAt(this.b, g, 'grip', rig.ballR) : null,
      hand = rig.handAt(this.h, g, 'grip', rig.ballR);
    sub(axis, hand, rig.wp[g.a]);
    norm(axis);
    const ax = axis[0],
      ay = axis[1],
      az = axis[2],
      ease = Math.exp(-9 * dt),
      deep = (w, k, trunk) => {
        cpq(qk, o.q);
        slack(qk, k);
        return this.worst(rig, g, qmul(qt, qk, qaxis(qs, ax, ay, az, w)), big, ball, trunk);
      },
      // back towards nothing, as far as it stays as clear as it is
      back = (ok, f) => {
        if (f(ease) <= ok) return ease;
        let yes = 1,
          no = ease;
        for (let i = 0; i < 4; i++) {
          const m = (yes + no) / 2;
          if (f(m) > ok) no = m;
          else yes = m;
        }
        return yes;
      };
    // The head first. From where it was last time: not clear, then the elbow swings to the nearest place that is, to either side
    let w = o.swing,
      d = deep(w, 1, false);
    if (d > OK) {
      // elbows go outwards: inside the line of the shoulder is a bad place for one
      qrot(sd, rig.wq[BONE.chest], set(sd, g.s, 0, 0));
      sub(el, rig.wp[g.b], rig.wp[g.a]);
      const inside = (W) => {
        qrot(c, qmul(qt, o.q, qaxis(qs, ax, ay, az, W)), el);
        return Math.max(0, 0.03 - dot(c, sd)) * 6;
      };
      let cost = d * 30 + inside(w),
        best = w;
      for (let i = 1; i <= 5; i++)
        for (const s of [1, -1]) {
          const W = w + s * i * 0.12;
          if (Math.abs(W) > 1.7) continue;
          const D = deep(W, 1, false),
            C = Math.max(0, D - OK) * 30 + i * 0.06 + Math.abs(W) * 0.1 + inside(W);
          if (C < cost) (cost = C), (best = W);
        }
      if (best !== w) {
        // no further than it takes
        let no = best - Math.sign(best - w) * 0.12,
          yes = best;
        const ok = Math.max(OK, deep(yes, 1, false));
        for (let i = 0; i < 5; i++) {
          const m = (yes + no) / 2;
          if (deep(m, 1, false) > ok) no = m;
          else yes = m;
        }
        w = yes;
        d = deep(w, 1, false);
      }
    }
    const kw = back(Math.max(OK, d) + 1e-4, (k) => deep(w * k, 1, false));
    w *= kw;
    // what is left of it, and the trunk, takes the hand along, for as long as that helps
    d = deep(w, 1, true);
    let step = 1;
    for (let k = 0; k < 14 && d > OK && pin < 1 && step > 0.1; k++) {
      cross(r, at, n);
      const L = len(r);
      if (L < 0.02) set(r, 0, 0, g.s);
      else norm(r);
      cpq(q0, o.q);
      qmul(o.q, qaxis(qs, r[0], r[1], r[2], Math.min(0.16, d / Math.max(L, 0.08)) * step), q0);
      const D = deep(w, 1, true);
      if (D < d - 1e-4) d = D;
      else {
        cpq(o.q, q0);
        step *= 0.5;
        deep(w, 1, true); // the deepest point again
      }
    }
    const kq = back(Math.max(OK, d) + 1e-4, (k) => deep(w, k, true));
    slack(o.q, kq);
    // the arm would be clear without all this, but on the other side of something: then it goes there, quickly
    const far = Math.abs(w) + 2 * Math.hypot(o.q[0], o.q[1], o.q[2]) > 0.05;
    o.stuck = far && Math.max(kq, kw) > ease + 0.01 && deep(0, 0, true) <= OK ? o.stuck + dt : 0;
    if (o.stuck > 0.1) {
      const k = Math.exp(-22 * dt);
      slack(o.q, k);
      w *= k;
    }
    o.swing = Math.abs(w) < 0.003 ? 0 : w;
    cpq(qk, o.q);
    slack(qk, 1 - pin);
    qmul(qt, qk, qaxis(qs, ax, ay, az, o.swing));
    if (Math.abs(qt[3]) > 0.999999) return;
    rig.turnTo(g.a, qmul(qs, qt, rig.wq[g.a]));
    rig.place(g.b);
    rig.place(g.c);
    for (const i of g.fingers) rig.place(i);
  }
}
const keptA = [0, 0, 0],
  keptN = [0, 0, 0],
  keep = (x, y, z) => {
    (keptA[0] = x), (keptA[1] = y), (keptA[2] = z);
    (keptN[0] = n[0]), (keptN[1] = n[1]), (keptN[2] = n[2]);
  },
  inv = (o, q) => {
    set(o, -q[0], -q[1], -q[2]);
    o[3] = q[3];
    return o;
  };
function set4(q) {
  q[0] = q[1] = q[2] = 0;
  q[3] = 1;
  return q;
}
/** this turn, but only k of it */
function slack(q, k) {
  const s = q[3] < 0 ? -1 : 1;
  for (let i = 0; i < 3; i++) q[i] *= s * k;
  q[3] = Math.sqrt(Math.max(0, 1 - q[0] * q[0] - q[1] * q[1] - q[2] * q[2]));
}
