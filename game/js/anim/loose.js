// Things that hang off a body and come along a little later: hems, sleeves, trouser cuffs, hair, a scarf or tail, a bag.
//
// Each one is a weight on a damped spring, tied to its place on the body. What moves it is the change of speed of that place, plus
// air pushing against it. The spring is solved exactly, so it cannot blow up and looks the same at 30, 60 or 144 frames a second.
import { BONE } from './rig.js';
import { TAU, v3, q4, set, sub, len, norm, cross, qrot, qinv, qmul, clamp } from './math.js';
/*
  hz, z      how fast it swings, and how soon it stops
  drag       how far air pushes it back, metres per m/s
  hang       how much it wants to hang straight down when the body leans, 0..1
  max        never further than this from its place, metres
  drop       cannot fall further than this down its bone: a wide cuff lands on the shoe and stacks there
  slide      part of the movement done by moving; the rest is done by turning about a point `arm` metres above it
*/
const KINDS = [
  {
    bones: ['hemF', 'hemB', 'hemL', 'hemR'],
    hz: 2.0,
    z: 0.27,
    drag: 0.007,
    hang: 0.5,
    max: 0.1,
    slide: 1,
    arm: 0.22,
    tip: [0, -0.2, 0],
  },
  {
    bones: ['sleeveL', 'sleeveR'],
    hz: 2.3,
    z: 0.28,
    drag: 0.006,
    hang: 0.6,
    max: 0.08,
    slide: 1,
    arm: 0.14,
    tip: [0, -0.14, 0],
  },
  {
    bones: ['cuffL', 'cuffR'],
    hz: 2.3,
    z: 0.27,
    drag: 0.005,
    hang: 0.4,
    max: 0.095,
    drop: 0.015,
    slide: 1,
    arm: 0.2,
    tip: [0, -0.2, 0],
  },
  {
    bones: ['hairF', 'hairB', 'hairL', 'hairR'],
    hz: 3.3,
    z: 0.28,
    drag: 0.0035,
    hang: 0.12,
    max: 0.045,
    slide: 0.35,
    arm: 0.075,
    tip: [0, -0.075, 0],
  },
  {
    bones: ['tail1'],
    hz: 2.0,
    z: 0.24,
    drag: 0.02,
    hang: 0.75,
    max: 0.2,
    slide: 0,
    arm: 0.12,
    tip: [0, -0.1, -0.03],
    back: true,
  },
  {
    bones: ['tail2'],
    hz: 1.7,
    z: 0.2,
    drag: 0.03,
    hang: 0.8,
    max: 0.22,
    slide: 0,
    arm: 0.13,
    tip: [0, -0.13, -0.015],
    back: true,
  },
  { bones: ['bag', 'bagL'], hz: 1.6, z: 0.24, drag: 0.003, hang: 0.7, max: 0.13, slide: 0.6, arm: 0.35, tip: [0, -0.3, 0] },
];
const a = v3(),
  b = v3(),
  c = v3(),
  d = v3(),
  w = v3(),
  q = q4(),
  qi = q4();
export class Loose {
  constructor() {
    this.list = [];
    for (const k of KINDS)
      for (const n of k.bones)
        this.list.push({ ...k, i: BONE[n], n, tip: v3(...k.tip), at: v3(), av: v3(), x: v3(), v: v3(), new: true });
    // front and back of a hem do not swing in step
    this.list.forEach((o, j) => (o.hz *= 1 + ((j * 7) % 5) * 0.035));
    this.order = this.list.map((o) => o.i);
  }
  reset() {
    for (const o of this.list) o.new = true;
  }
  /** rig: already posed. x y z face: where the body stands. soft: 1 as designed, more: looser */
  update(dt, rig, x, y, z, face, soft = 1) {
    const s = Math.sin(face),
      cs = Math.cos(face);
    for (const o of this.list) {
      const L = rig.lp[o.i],
        R = rig.body.off[o.i],
        lq = rig.lq[o.i];
      set(L, R[0], R[1], R[2]);
      set(lq, 0, 0, 0)[3] = 1;
      rig.place(o.i);
      // its place, in the world
      const p = rig.wp[o.i],
        wx = x + p[0] * cs + p[2] * s,
        wy = y + p[1],
        wz = z - p[0] * s + p[2] * cs;
      if (o.new) {
        o.new = false;
        set(o.at, wx, wy, wz);
        set(o.av, 0, 0, 0);
        set(o.x, 0, 0, 0);
        set(o.v, 0, 0, 0);
      }
      const W = (TAU * o.hz) / soft,
        k = o.z * W,
        D = W * Math.sqrt(1 - o.z * o.z),
        e = Math.exp(-k * dt),
        co = Math.cos(D * dt),
        si = Math.sin(D * dt);
      // hanging: where its tip would be if only gravity mattered, against where the body holds it
      qrot(a, rig.wq[o.i], o.tip);
      const l = len(o.tip),
        hx = -a[0] * o.hang,
        hy = (-l - a[1]) * o.hang,
        hz = -a[2] * o.hang;
      set(c, hx * cs + hz * s, hy, -hx * s + hz * cs);
      for (let j = 0; j < 3; j++) {
        const now = j === 0 ? wx : j === 1 ? wy : wz,
          av = (now - o.at[j]) / dt,
          dv = clamp(av - o.av[j], -4, 4);
        o.at[j] = now;
        // smoothed, so that a body drawn between two steps of the simulation does not shake its clothes
        const f = 1 - Math.exp(-45 * dt);
        o.av[j] += dv * f;
        o.v[j] -= dv * f * 0.62;
        const goal = c[j] - clamp(o.av[j], -14, 14) * o.drag * soft,
          y0 = o.x[j] - goal,
          v0 = o.v[j];
        o.x[j] = goal + e * (y0 * co + ((v0 + k * y0) / D) * si);
        o.v[j] = e * (v0 * co - ((W * W * y0 + k * v0) / D) * si);
      }
      const m = len(o.x),
        top = o.max * soft;
      if (m > top * 2.5)
        for (let j = 0; j < 3; j++) {
          o.x[j] *= (top * 2.5) / m;
          o.v[j] *= 0.9;
        }
      // heavy cloth pulls tight little by little: it never hits a stop
      const ease = 1 / Math.sqrt(1 + (m * m) / (top * top));
      set(b, (o.x[0] * cs - o.x[2] * s) * ease, o.x[1] * ease, (o.x[0] * s + o.x[2] * cs) * ease);
      qrot(b, qinv(qi, rig.wq[o.i]), b);
      if (o.drop && b[1] < 0) b[1] = -o.drop * (1 - Math.exp(b[1] / o.drop));
      for (let j = 0; j < 3; j++) L[j] = R[j] + b[j] * o.slide;
      if (o.slide < 1 || o.arm) {
        // turn so that the tip goes where the weight went
        const r = o.slide < 1 ? 1 : 0.6;
        for (let j = 0; j < 3; j++) w[j] = o.tip[j] + (b[j] * r * l) / o.arm;
        norm(w);
        if (o.back) {
          // a scarf lies on the back: it never swings through the chest
          qrot(d, rig.wq[o.i], w);
          qrot(d, qinv(q, rig.wq[BONE.chest]), d);
          if (d[2] > -0.16) {
            d[2] = -0.16;
            qrot(d, rig.wq[BONE.chest], d);
            qrot(w, qi, d);
            norm(w);
          }
        }
        norm(a, o.tip);
        cross(d, a, w);
        q[0] = d[0];
        q[1] = d[1];
        q[2] = d[2];
        q[3] = 1 + a[0] * w[0] + a[1] * w[1] + a[2] * w[2];
        const n = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
        if (n > 0.05) for (let j = 0; j < 4; j++) lq[j] = q[j] / n;
      }
      rig.place(o.i);
    }
  }
}
export { sub, qmul };
