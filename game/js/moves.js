// How people move: recorded clips drive every joint, then feet are locked to the ground and hands reach for the ball.
// The clips are made by assets-src/moves.py. How it all works, and how to add a clip: MOVEMENT.md
import { clamp, lerp, damp, smooth, TAU, angleDiff } from './util.js';
/** seconds from letting go of the button to the ball leaving the hand: overhand, and backwards over the head */
export const RELEASE = [0.11, 0.115];
const NB = 21,
  SIZE = NB * 4 + 3,
  ROW = 67;
// bones, in the order the clips store them
const [HIPS, SPINE, CHEST, NECK, HEAD, CLAVL, ARML, FOREL, HANDL, CLAVR, ARMR, FORER, HANDR] = [...Array(13).keys()],
  LEG = { L: 13, R: 17 },
  ARM = { L: ARML, R: ARMR },
  UPPER = [SPINE, CHEST, NECK, HEAD, CLAVL, ARML, FOREL, HANDL, CLAVR, ARMR, FORER, HANDR];
// ---------- sums on flat arrays: quaternions are x,y,z,w ----------
const { sin, cos, sqrt, abs, max, min, hypot, PI, exp, atan2, floor } = Math;
const mul = (o, k, a, i, b, j) => {
  const ax = a[i],
    ay = a[i + 1],
    az = a[i + 2],
    aw = a[i + 3],
    bx = b[j],
    by = b[j + 1],
    bz = b[j + 2],
    bw = b[j + 3];
  o[k] = aw * bx + ax * bw + ay * bz - az * by;
  o[k + 1] = aw * by - ax * bz + ay * bw + az * bx;
  o[k + 2] = aw * bz + ax * by - ay * bx + az * bw;
  o[k + 3] = aw * bw - ax * bx - ay * by - az * bz;
};
const inv = (a, i = 0) => [-a[i], -a[i + 1], -a[i + 2], a[i + 3]];
const qmul = (a, b) => {
  const o = [0, 0, 0, 1];
  mul(o, 0, a, 0, b, 0);
  return o;
};
const turn = (q, i, v) => {
  const x = q[i],
    y = q[i + 1],
    z = q[i + 2],
    w = q[i + 3],
    tx = 2 * (y * v[2] - z * v[1]),
    ty = 2 * (z * v[0] - x * v[2]),
    tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
const euler = (x, y, z) => {
  /* small turns about the body's own axes: x = lean forward, y = twist left, z = tip to the right */
  const a = sin(x / 2),
    b = cos(x / 2),
    c = sin(y / 2),
    d = cos(y / 2),
    e = sin(z / 2),
    f = cos(z / 2);
  return qmul(qmul([0, c, 0, d], [a, 0, 0, b]), [0, 0, e, f]);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a) => hypot(a[0], a[1], a[2]);
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const arc = (a, b) => {
  /* the shortest turn from one direction to another */
  const c = cross(a, b),
    w = 1 + dot(a, b);
  if (w < 1e-4) return [1, 0, 0, 0];
  const l = sqrt(dot(c, c) + w * w);
  return [c[0] / l, c[1] / l, c[2] / l, w / l];
};
const basis = (x, y) => {
  /* the turn that takes the x and y axes to these two (y is squared up to x) */
  y = unit(add(y, x, -dot(x, y)));
  const z = cross(x, y),
    t = x[0] + y[1] + z[2];
  let q;
  if (t > 0) {
    const s = sqrt(t + 1) * 2;
    q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4];
  } else if (x[0] > y[1] && x[0] > z[2]) {
    const s = sqrt(1 + x[0] - y[1] - z[2]) * 2;
    q = [s / 4, (x[1] + y[0]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s];
  } else if (y[1] > z[2]) {
    const s = sqrt(1 + y[1] - x[0] - z[2]) * 2;
    q = [(x[1] + y[0]) / s, s / 4, (y[2] + z[1]) / s, (z[0] - x[2]) / s];
  } else {
    const s = sqrt(1 + z[2] - x[0] - y[1]) * 2;
    q = [(z[0] + x[2]) / s, (y[2] + z[1]) / s, s / 4, (x[1] - y[0]) / s];
  }
  return q;
};
const slerpTo = (o, i, b, t) => {
  /* turn o[i] a part of the way to b */
  const s = o[i] * b[0] + o[i + 1] * b[1] + o[i + 2] * b[2] + o[i + 3] * b[3] < 0 ? -t : t;
  let l = 0;
  for (let k = 0; k < 4; k++) l += (o[i + k] = o[i + k] * (1 - t) + b[k] * s) ** 2;
  l = 1 / sqrt(l || 1);
  for (let k = 0; k < 4; k++) o[i + k] *= l;
};
/** a turn as an axis times an angle, and back. Always the short way round */
const spun = (q) => {
  const s = q[3] < 0 ? -1 : 1,
    l = hypot(q[0], q[1], q[2]),
    k = l > 1e-7 ? (s * 2 * atan2(l, abs(q[3]))) / l : 2 * s;
  return [q[0] * k, q[1] * k, q[2] * k];
};
const limit = (q, a) => {
  /* no more than this angle */
  const w = abs(q[3]);
  if (2 * Math.acos(min(1, w)) <= a) return q;
  const s = q[3] < 0 ? -1 : 1,
    l = hypot(q[0], q[1], q[2]) || 1,
    k = (s * sin(a / 2)) / l;
  return [q[0] * k, q[1] * k, q[2] * k, cos(a / 2)];
};

// ---------- the clips ----------
const SWAP = [0, 1, 2, 3, 4, 9, 10, 11, 12, 5, 6, 7, 8, 17, 18, 19, 20, 13, 14, 15, 16];
export class Clips {
  constructor(j) {
    this.d = new Int16Array(Uint8Array.from(atob(j.data), (c) => c.charCodeAt(0)).buffer);
    this.c = j.clips;
    this.rest = j.rest;
    this.parent = j.parent;
    for (const n in this.c) {
      const c = this.c[n];
      c.name = n;
      c.fps ||= 30;
      c.speed = hypot(...c.v);
      c.high = 0; /* how high the hips are on average */
      for (let i = 0; i < c.n; i++) c.high += this.d[(c.o + i) * ROW + 64] / 10000 / c.n;
      if (c.L?.length) c.stay = [...c.L, ...c.R].reduce((s, q) => s + q[1], 0) / (c.L.length + c.R.length);
      if (c.L?.length) c.beat = c.n / c.L.length / c.fps; /* seconds per stride */
    }
  }
  /** the pose at frame f (fractions are fine). flip swaps left and right. Returns which feet are on the ground: 1 left, 2 right */
  at(c, f, o, flip) {
    const n = c.n,
      d = this.d;
    if (c.loop) f = ((f % n) + n) % n;
    else f = clamp(f, 0, n - 1);
    const i = floor(f),
      t = f - i,
      a = (c.o + i) * ROW,
      b = (c.o + (c.loop ? (i + 1) % n : min(i + 1, n - 1))) * ROW;
    for (let k = 0; k < NB; k++) {
      const p = a + k * 3,
        q = b + k * 3,
        ax = d[p] / 32767,
        ay = d[p + 1] / 32767,
        az = d[p + 2] / 32767,
        aw = sqrt(max(0, 1 - ax * ax - ay * ay - az * az)),
        bx = d[q] / 32767,
        by = d[q + 1] / 32767,
        bz = d[q + 2] / 32767,
        bw = sqrt(max(0, 1 - bx * bx - by * by - bz * bz)),
        s = ax * bx + ay * by + az * bz + aw * bw < 0 ? -t : t,
        r = 1 - t,
        m = (flip ? SWAP[k] : k) * 4;
      let x = ax * r + bx * s,
        y = ay * r + by * s,
        z = az * r + bz * s,
        w = aw * r + bw * s;
      const l = 1 / sqrt(x * x + y * y + z * z + w * w);
      o[m] = x * l;
      o[m + 1] = (flip ? -y : y) * l;
      o[m + 2] = (flip ? -z : z) * l;
      o[m + 3] = w * l;
    }
    for (let k = 0; k < 3; k++) o[NB * 4 + k] = lerp(d[a + 63 + k], d[b + 63 + k], t) / 10000;
    if (flip) o[NB * 4] *= -1;
    const g = d[(t < 0.5 ? a : b) + 66];
    return flip ? ((g & 1) << 1) | (g >> 1) : g;
  }
  /** walks and runs are counted in strides, from left foot landing to left foot landing, so any two stay in step */
  frame(c, p) {
    const { L, R } = c,
      k = ((floor(p) % L.length) + L.length) % L.length,
      a = L[k][0],
      b = k + 1 < L.length ? L[k + 1][0] : L[0][0] + c.n,
      u = p - floor(p),
      /* both steps take equally long, whatever the clip did: nobody limps */
      m = R?.length === L.length && R[k][0] > a && R[k][0] < b ? R[k][0] : (a + b) / 2;
    return u < 0.5 ? lerp(a, m, u * 2) : lerp(m, b, u * 2 - 1);
  }
}
const blend = (a, b, t) => {
  /* a becomes a part-way pose between a and b */
  for (let k = 0; k < NB; k++) slerpTo(a, k * 4, [b[k * 4], b[k * 4 + 1], b[k * 4 + 2], b[k * 4 + 3]], t);
  for (let k = NB * 4; k < SIZE; k++) a[k] = lerp(a[k], b[k], t);
};

// ---------- who they are ----------
// Who moves how.
//   gait   see below            idle   ways of standing, changed every so often     hips   how far the weight shifts
//   loose  how much the arms hang bent       look   how much they glance about       keen   how much they care about your ball
//   bounce springiness when ready or cheering    tall   straightens the sprinters' stoop    slouch  a constant bend
// gaits: [clip, the speed at which it is pure]. In between, two neighbours are mixed, in step with each other
const SIDE = [
    ['side_walk', 0.6],
    ['side_run', 1.7],
  ],
  BACK = [
    ['back_walk', 0.7],
    ['back_run', 1.7],
  ];
const WHO = {
  /* you: easy and even */
  you: {
    idle: ['idle_you', 'idle_you2'],
    gait: [
      ['walk_you', 0.9],
      ['brisk', 1.9],
      ['jog', 2.9],
      ['run_you', 5],
    ],
    throw: 'throw_you',
    tall: 0.42,
    look: 1,
    slouch: 0.02,
    fidget: ['f_shake', 'f_ball', 'f_scratch', 'f_ball'],
    pump: ['w_one', 'w_jump'],
    big: ['w_jump', 'w_one'],
    bail: ['l_head', 'l_arms'],
    bounce: 1,
    loose: 1.3,
    keen: 0.6,
    drift: 1.8,
    hips: 1.1,
  },
  /* Juno: cool. Hand on hip, struts, cheers with a dab */
  juno: {
    idle: ['idle_juno2', 'idle_juno'],
    gait: [
      ['walk_juno', 0.8],
      ['brisk', 2.1],
      ['jog', 3],
      ['run_juno', 4.4],
    ],
    throw: 'throw_juno',
    look: 0.7,
    slouch: -0.05,
    fidget: ['f_fold', 'f_shake', 'f_ball'],
    pump: ['w_dab'],
    big: ['w_dance', 'w_dab'],
    bail: ['l_no'],
    bounce: 0.6,
    loose: 0.5,
    keen: 0.5,
    drift: 1.2,
    hips: 1.25,
  },
  /* Teo: can't keep still. Springy walk, both arms up */
  teo: {
    idle: ['idle_teo', 'idle_teo2'],
    gait: [
      ['walk_teo', 1.7],
      ['jog_teo', 3],
      ['run_teo', 4.2],
    ],
    throw: 'throw_teo',
    tall: 0.3,
    look: 1.3,
    slouch: 0.06,
    fidget: ['f_ball', 'f_scratch', 'f_wave', 'f_ball'],
    pump: ['w_two'],
    big: ['w_two', 'w_groove'],
    bail: ['l_arms', 'l_head'],
    bounce: 1.6,
    loose: 1.4,
    keen: 1,
    hips: 1,
  },
  guard: {
    idle: ['idle_guard'],
    gait: [
      ['walk_guard', 0.9],
      ['brisk', 2.2],
      ['jog', 3],
    ],
    throw: 'throw_you',
    look: 0.6,
    slouch: -0.02,
    fidget: [],
    pump: ['w_fist'],
    big: ['w_one'],
    bail: ['l_no'],
    bounce: 0,
    loose: 0,
    keen: 0,
    hips: 0.3,
  },
};
/** flipping the ball in one hand: how long one toss takes, and how high it goes */
const TOSS = 0.62;
/** the hand-made runs mark a foot as down for far too short. Frames from landing in which it can stay down: from, to */
const DOWN = { run_you: [-1.4, 4.7], run_juno: [-0.8, 5.8], run_teo: [-1, 6] };
/** steps a second at a run: measured runners (MOVEMENT.md), a little quicker for shorter legs */
const steps = (v) => 2.4 + 0.145 * v;
// Jumps, as joint angles at moments of the flight: 0 leaving the ground, .5 the top, 1 landing.
// hip: thigh forward. knee, bend: how far folded. arm: forward. out: sideways. First of each pair: the leg that drives up
const HOP = {
    lean: [
      [0, 0.22],
      [0.2, 0.0],
      [0.5, 0.12],
      [0.85, 0.1],
      [1, 0.16],
    ],
    hip: [
      [
        [0, 0.3],
        [0.2, 0.12],
        [0.48, 0.95],
        [0.8, 0.62],
        [1, 0.42],
      ],
      [
        [0, 0.2],
        [0.2, -0.16],
        [0.48, 0.42],
        [0.8, 0.3],
        [1, 0.22],
      ],
    ],
    knee: [
      [
        [0, 0.5],
        [0.2, 0.25],
        [0.48, 1.4],
        [0.8, 0.65],
        [1, 0.38],
      ],
      [
        [0, 0.4],
        [0.2, 0.22],
        [0.48, 1.25],
        [0.8, 0.7],
        [1, 0.4],
      ],
    ],
    foot: [
      [
        [0, 0.3],
        [0.2, 0.75],
        [0.5, 0.4],
        [0.85, 0.15],
        [1, 0.05],
      ],
      [
        [0, 0.3],
        [0.2, 0.8],
        [0.5, 0.55],
        [0.85, 0.3],
        [1, 0.1],
      ],
    ],
    arm: [
      [
        [0, -0.75],
        [0.2, 1.5],
        [0.5, 1.25],
        [0.8, 0.7],
        [1, 0.35],
      ],
      [
        [0, -0.7],
        [0.2, 1.9],
        [0.5, 1.45],
        [0.8, 0.8],
        [1, 0.4],
      ],
    ],
    out: [
      [
        [0, 0.2],
        [0.2, 0.25],
        [0.5, 0.65],
        [0.8, 0.75],
        [1, 0.4],
      ],
      [
        [0, 0.2],
        [0.2, 0.2],
        [0.5, 0.55],
        [0.8, 0.7],
        [1, 0.4],
      ],
    ],
    bend: [
      [0, 0.25],
      [0.2, 0.55],
      [0.5, 0.8],
      [1, 0.7],
    ],
  },
  LEAP = {
    lean: [
      [0, 0.16],
      [0.5, 0.1],
      [1, 0.2],
    ],
    hip: [
      [
        [0, 0.95],
        [0.2, 1.35],
        [0.5, 0.92],
        [0.8, 0.66],
        [1, 0.52],
      ],
      [
        [0, -0.5],
        [0.18, -0.3],
        [0.45, 0.35],
        [0.75, 0.5],
        [1, 0.38],
      ],
    ],
    knee: [
      [
        [0, 1.3],
        [0.2, 1.5],
        [0.5, 1.4],
        [0.8, 0.6],
        [1, 0.3],
      ],
      [
        [0, 0.15],
        [0.18, 0.9],
        [0.45, 1.6],
        [0.8, 1.15],
        [1, 0.8],
      ],
    ],
    foot: [
      [
        [0, 0.2],
        [0.5, 0.3],
        [0.85, -0.05],
        [1, -0.05],
      ],
      [
        [0, 0.8],
        [0.4, 0.7],
        [1, 0.45],
      ],
    ],
    arm: [
      [
        [0, -0.8],
        [0.25, -0.45],
        [0.6, 0.15],
        [1, 0.6],
      ],
      [
        [0, 0.95],
        [0.25, 1.25],
        [0.6, 0.6],
        [1, 0.05],
      ],
    ],
    out: [
      [
        [0, 0.25],
        [0.35, 0.65],
        [0.7, 0.75],
        [1, 0.3],
      ],
      [
        [0, 0.1],
        [0.35, 0.3],
        [0.7, 0.55],
        [1, 0.25],
      ],
    ],
    bend: [
      [0, 1.0],
      [0.4, 0.75],
      [1, 1.05],
    ],
  };
// "Missed it!": a different groan for each. Over its length, 0 to 1. bend: trunk forward, dip: hips down, nod: head down, turn: head
// away, hand: how much the arms are ours. What the hands do is in groanHands
const GROAN = {
  /* both hands to the head, face to the sky, then everything drops */
  you: {
    bend: [
      [0, 0],
      [0.16, -0.3],
      [0.48, -0.22],
      [0.7, 0.34],
      [0.88, 0.26],
      [1, 0],
    ],
    dip: [
      [0, 0],
      [0.12, 0.07],
      [0.3, 0.02],
      [0.7, 0.07],
      [1, 0],
    ],
    nod: [
      [0, 0],
      [0.16, -0.6],
      [0.48, -0.5],
      [0.7, 0.6],
      [0.9, 0.5],
      [1, 0.05],
    ],
    turn: [
      [0, 0],
      [0.62, 0],
      [0.72, 0.3],
      [0.82, -0.25],
      [0.92, 0.12],
      [1, 0],
    ],
    hand: [
      [0, 0],
      [0.17, 1],
      [0.5, 1],
      [0.72, 0],
      [1, 0],
    ],
  },
  /* flings the arms up, then folds in half with hands on knees */
  teo: {
    bend: [
      [0, 0],
      [0.13, -0.28],
      [0.36, 1.05],
      [0.72, 0.95],
      [1, 0],
    ],
    dip: [
      [0, 0],
      [0.13, -0.02],
      [0.36, 0.17],
      [0.72, 0.15],
      [1, 0],
    ],
    nod: [
      [0, 0],
      [0.13, -0.5],
      [0.36, 0.35],
      [0.5, 0.45],
      [0.66, -0.5],
      [0.8, -0.35],
      [1, 0],
    ],
    turn: [
      [0, 0],
      [0.4, 0],
      [0.5, 0.28],
      [0.6, -0.22],
      [0.7, 0],
      [1, 0],
    ],
    hand: [
      [0, 0],
      [0.12, 1],
      [0.76, 1],
      [0.95, 0],
      [1, 0],
    ],
  },
  /* of course. Face into the hand, a sigh, looks the other way */
  juno: {
    bend: [
      [0, 0],
      [0.2, 0.05],
      [0.4, 0.26],
      [0.66, 0.22],
      [0.85, -0.08],
      [1, 0],
    ],
    dip: [
      [0, 0],
      [0.4, 0.035],
      [1, 0],
    ],
    nod: [
      [0, 0],
      [0.2, 0.15],
      [0.38, 0.62],
      [0.64, 0.58],
      [0.82, -0.2],
      [1, 0],
    ],
    turn: [
      [0, 0],
      [0.3, 0.12],
      [0.6, 0.16],
      [0.82, -0.6],
      [0.93, -0.55],
      [1, 0],
    ],
    hand: [
      [0, 0],
      [0.32, 1],
      [0.86, 1],
      [1, 0],
    ],
  },
};
/** the value of such a list at u */
const key = (K, u) => {
  let i = 1;
  while (i < K.length - 1 && u > K[i][0]) i++;
  return lerp(K[i - 1][1], K[i][1], smooth(K[i - 1][0], K[i][0], u));
};
const pickOther = (a, last) => {
  const q = a.length > 1 ? a.filter((x) => x !== last) : a;
  return q[floor(Math.random() * q.length)];
};

export class Mover {
  constructor(actor, clips) {
    this.a = actor;
    this.k = clips;
    const w = (this.who = { ...(WHO[actor.id] || WHO.you), kid: actor.id !== 'guard' });
    for (const q of ['fidget', 'pump', 'big', 'bail']) w[q] = w[q].filter((n) => clips.c[n] || n === 'f_ball');
    this.off = clips.rest.map((r, i) => (clips.parent[i] < 0 ? [0, 0, 0] : sub(r, clips.rest[clips.parent[i]])));
    this.par = clips.parent;
    this.dir = [...'x'.repeat(NB)].map((_, i) => {
      const n = actor.bones.length && NAMES[i];
      const d = actor.dir[n];
      return [d.x, d.y, d.z];
    });
    this.len = NAMES.map((n) => actor.len[n]);
    this.now = new Float64Array(SIZE); /* the pose being built */
    this.tmp = new Float64Array(SIZE);
    this.tm2 = new Float64Array(SIZE);
    this.was = new Float64Array(SIZE); /* last frame, before hands and feet were fitted to the world */
    this.was2 = new Float64Array(SIZE);
    this.gap = new Float64Array(NB * 3 + 3); /* what is left of the difference from before a change of clip */
    this.gapV = new Float64Array(NB * 3 + 3);
    this.half = 0.1;
    this.W = new Float64Array(NB * 4);
    this.X = Array.from({ length: NB }, () => [0, 0, 0]);
    this.phase = Math.random();
    this.idleT = Math.random() * 20;
    this.fresh = true;
    this.moving = false;
    this.sect = 'F';
    this.warp = 0;
    this.shot = null;
    this.foot = {
      L: { p: [0, 0, 0], yaw: 0, st: 'plant', o: [0, 0, 0], t: 0 },
      R: { p: [0, 0, 0], yaw: 0, st: 'plant', o: [0, 0, 0], t: 0 },
    };
    this.eye = { y: 0, p: 0, t: 0, gy: 0, gp: 0 };
    this.nextFidget = 3 + Math.random() * 5;
    this.drop = 0;
    this.reachW = 0;
    this.two = 0;
    this.lift = 0;
    this.gazeW = 0;
    this.slide = [0, 0, 0]; /* how far the drawn body is from its place in the game, in the world */
    this.slideV = [0, 0, 0];
    this.mass = [0, 0]; /* the body arriving later than its feet: too far on after a stop, behind at a start */
    this.massV = [0, 0];
    this.vWas = [0, 0];
  }
  // ---------- changing from one clip to another ----------
  /** from here on, melt away the difference between the last pose shown and the new one, so nothing ever jumps */
  melt(half = 0.09) {
    this.cut = half;
  }
  settle(dt) {
    const N = this.now,
      g = this.gap,
      v = this.gapV,
      A = this.was,
      B = this.was2;
    if (this.cut !== undefined && !this.fresh) {
      this.half = this.cut;
      const h = this.pdt || 1 / 60;
      for (let k = 0; k < NB; k++) {
        const i = k * 4,
          q = [A[i], A[i + 1], A[i + 2], A[i + 3]],
          d = spun(qmul(q, inv(N, i))),
          e = spun(qmul(q, inv(B, i)));
        for (let c = 0; c < 3; c++) {
          g[k * 3 + c] = d[c];
          v[k * 3 + c] = clamp((e[c] / h) * 0.55, -12, 12);
        }
      }
      for (let c = 0; c < 3; c++) {
        g[NB * 3 + c] = A[NB * 4 + c] - N[NB * 4 + c];
        v[NB * 3 + c] = clamp(((A[NB * 4 + c] - B[NB * 4 + c]) / h) * 0.55, -1.5, 1.5);
      }
    }
    this.cut = undefined;
    const d = (4 * 0.6931) / this.half / 2,
      e = exp(-d * dt);
    for (let i = 0; i < g.length; i++) {
      const j = v[i] + g[i] * d;
      g[i] = e * (g[i] + j * dt);
      v[i] = e * (v[i] - j * d * dt);
    }
    for (let k = 0; k < NB; k++) {
      let x = g[k * 3],
        y = g[k * 3 + 1],
        z = g[k * 3 + 2];
      const l = hypot(x, y, z);
      if (l > 1e-5) {
        const q = sin(min(l, PI) / 2) / l;
        mul(N, k * 4, [x * q, y * q, z * q, cos(min(l, PI) / 2)], 0, N, k * 4);
      }
    }
    for (let c = 0; c < 3; c++) N[NB * 4 + c] += g[NB * 3 + c];
    this.was2.set(this.was);
    this.was.set(N);
    this.pdt = dt;
  }
  /** pick up from whatever the bones are doing now, after climbing or a replay */
  takeOver() {
    const B = this.a.B;
    NAMES.forEach((n, i) => {
      const q = B[n].quaternion;
      this.was.set([q.x, q.y, q.z, q.w], i * 4);
    });
    this.was.set([B.hips.position.x, B.hips.position.y, B.hips.position.z], NB * 4);
    this.was2.set(this.was);
    this.fresh = false;
    /* climbing keeps whole poses in these springs; here they only hold nudges */
    for (const k of ['body', 'L', 'R']) this.a.sp[k].px = null;
    for (const k of ['press', 'pressT', 'keen', 'rdW', 'reachW', 'flipW', 'drop', 'lag', 'shift', 'shiftV', 'airT'])
      this[k] = 0;
    this.slide.fill(0);
    this.slideV.fill(0);
    this.lunge = this.a.holdL = 0;
    this.grab1 = null;
    this.h_L = this.h_R = this.took = this.flip = this.y0 = undefined;
    this.up = this.wasAir = false;
    this.out = new Float64Array(this.was.slice(0, NB * 4));
    this.melt(0.08);
    this.shot = null;
    this.S = sin(this.a.root.rotation.y);
    this.C = cos(this.a.root.rotation.y);
    for (const s of ['L', 'R']) {
      const F = this.foot[s],
        e = B['toe' + s].matrixWorld.elements;
      Object.assign(F, {
        st: 'air',
        p: [e[12], e[13] - this.toeY(), e[14]],
        yaw: this.a.root.rotation.y,
        o: [0, 0, 0],
      });
    }
  }
  // ---------- one-off actions ----------
  play(name, o = {}) {
    const c = this.k.c[name];
    if (!c) return null;
    this.shot = { c, f: 0, rate: 1, end: c.n - 1, t: 0, name, ...o };
    this.melt(o.melt ?? 0.09);
    return this.shot;
  }
  stop(half = 0.13) {
    if (!this.shot) return;
    this.shot = null;
    this.melt(half);
  }
  // ---------- every frame ----------
  /** hands that are busy with something near the ground: digging, petting, holding a rope. Whoever wants that sets
   * a.job = { R, L, low, lean, palm, t } on every frame: where each hand goes in the world, how deep to crouch. When nobody
   * does any more, the person lets go and stands up by themselves */
  work(dt) {
    const a = this.a;
    if (a.job && (a.job.t = (a.job.t ?? 0.1) - dt) < 0) a.job = null;
    const j = a.job;
    if (j) this.jobLast = j;
    this.jobW = damp(this.jobW || 0, j ? 1 : 0, j ? 11 : 8, dt);
    if (j) a.crouch = damp(a.crouch, j.low || 0, 9, dt);
    else if (this.jobW > 0.004) a.crouch = damp(a.crouch, 0, 9, dt);
    else if (this.jobLast) (a.crouch = 0), (this.jobLast = null), (this.jobAt = null), (this.jobW = 0);
  }
  step(dt, gy, ctx) {
    this.work(dt);
    const a = this.a,
      K = this.k,
      who = this.who,
      N = this.now,
      { S, C, sp } = ctx,
      lx = a.vel.x * C - a.vel.z * S,
      lz = a.vel.x * S + a.vel.z * C;
    this.S = S;
    this.C = C;
    this.gy = gy;
    this.vyNow = ctx.vy;
    this.lookAhead();
    this.weigh(dt, ctx);
    /* a kerb or a step lifts the body at once; the hips should take a moment over it */
    if (this.y0 !== undefined && !ctx.air && !this.wasAir)
      this.lag = clamp((this.lag || 0) - (a.pos.y - this.y0), -0.3, 0.3);
    this.y0 = a.pos.y;
    this.lag = damp(this.lag || 0, 0, 13, dt);
    // stepping off something low is not a jump: the legs just reach further
    const h = a.pos.y - gy;
    this.up = ctx.air && (this.up || ctx.vy > 2 || h > 0.32);
    const air = (ctx.air = this.up);
    if (air) this.fallV = -ctx.vy;
    if (this.wasAir && !air) {
      /* the ground stops the feet, not the hips: they go on down at the same speed until the knees have taken it */
      this.melt(0.06);
      this.dipV = -clamp(this.fallV * 1.05, 0.8, 6.5) * (sp > 2.5 ? 0.62 : 1);
      this.dip ||= 0;
    }
    if (this.dip || this.dipV)
      for (let n = 0; n < 2; n++) {
        this.dipV += (-150 * this.dip - 18 * this.dipV) * dt * 0.5;
        this.dip = max(-0.34, this.dip + this.dipV * dt * 0.5);
        if (abs(this.dip) + abs(this.dipV) < 0.004) this.dip = this.dipV = 0;
      }
    this.wasAir = air;
    // --- standing or going? ---
    this.slowT = sp < 0.4 ? (this.slowT || 0) + dt : 0;
    const go = (this.moving ? this.slowT < 0.05 : sp > 0.55) && !(a.spinT > 0);
    if (go !== this.moving) {
      this.moving = go;
      if (go) {
        this.setOff(lx, lz);
        this.gs = max(sp, 1.9);
      } else this.stopT = 0;
      this.melt(go ? 0.075 : 0.085);
    }
    this.stopT = go ? 9 : (this.stopT ?? 9) + dt;
    let feet = 3,
      scale = 1;
    if (go) {
      // which way are the feet going, compared with where the body means to face?
      const th = angleDiff((a.heading ?? a.yaw) + a.back * PI, atan2(a.vel.x, a.vel.z)),
        t = abs(th),
        want =
          t < (this.sect === 'F' ? 1.2 : 0.95) ? 'F' : t > (this.sect === 'B' ? 1.95 : 2.2) ? 'B' : th > 0 ? 'L' : 'R';
      if (want !== this.sect && ((this.sectT = (this.sectT || 0) + dt) > 0.1 || want === 'F')) {
        this.sect = want;
        this.sectT = 0;
        this.melt(0.1);
      } else if (want === this.sect) this.sectT = 0;
      const fwd = this.sect === 'F',
        side = this.sect === 'L' || this.sect === 'R',
        flip = this.sect === 'R',
        G = fwd ? who.gait : side ? SIDE : BACK;
      let i = 0;
      const gs = (this.gs = damp(this.gs ?? sp, sp, sp < this.gs ? 7 : 10, dt));
      while (i < G.length - 2 && gs > G[i + 1][1]) i++;
      const wc = K.c[G[i][0]],
        rc = K.c[G[i + 1][0]],
        g = smooth(G[i][1], G[i + 1][1], gs),
        v0 = atan2(lerp(wc.v[0], rc.v[0], g), lerp(wc.v[1], rc.v[1], g)),
        base = flip ? -v0 : v0,
        nat = lerp(wc.speed, rc.speed, g),
        beat = lerp(wc.beat, rc.beat, g),
        run = fwd && who.kid ? smooth(2.4, 4, gs) : 0,
        /* the ball is nearly here: quicker, shorter steps that spend less time in the air */
        low = (this.low = damp(this.low || 0, run && (this.soon || a.meet) ? 1 : 0, 9, dt)),
        /* sideways and backwards: quick low steps, not long floating ones */
        rate = fwd
          ? lerp(
              clamp((sp / nat) ** (who.kid ? 0.58 : 0.45), 0.72, 1.42),
              (steps(sp) * (1 + 0.28 * low) * beat) / 2,
              run,
            )
          : clamp((sp / nat) ** 0.85, 0.72, 2.4);
      this.warp = damp(this.warp, clamp(angleDiff(base, th), -1.05, 1.05), 16, dt);
      this.phase += (dt * rate) / beat;
      scale = sp / (nat * rate);
      this.gait = g;
      /* a runner is on the ground for a bit over half of each step: linger there, hurry through the air */
      const p = this.phase + (flip ? 0.5 : 0) - (run * 0.34 * sin(TAU * (2 * this.phase - 0.15))) / (2 * TAU);
      if (g < 0.99) feet = K.at(wc, K.frame(wc, p), N, flip);
      if (g > 0.01) {
        const fr = K.frame(rc, p),
          f = K.at(rc, fr, g < 0.99 ? this.tmp : N, flip),
          D = DOWN[rc.name],
          dn = (q) => {
            const d = (((fr - q[0][0]) % rc.n) + rc.n) % rc.n;
            return d < D[1] + 1.8 * low || d - rc.n > D[0] - 0.5 * low;
          };
        if (g < 0.99) blend(N, this.tmp, g);
        if (g > 0.5) feet = D ? (dn(rc.L) ? 1 : 0) | (dn(rc.R) ? 2 : 0) : f;
      }
      /* sideways and back, feet stay down as long as in a walk, however quick the steps */
      if (!fwd) feet = K.at(wc, K.frame(wc, p), this.tmp, flip);
      /* the recordings are of grown-ups: children bounce more, and take more steps to go as fast */
      if (who.kid) {
        const m = lerp(wc.high, rc.high, g);
        N[NB * 4 + 1] = m + (N[NB * 4 + 1] - m) * lerp(1.25, 0.55, run) + 0.02 * run;
      }
    } else {
      this.warp = damp(this.warp, 0, 9, dt);
      this.idleT += dt * (a.id === 'teo' ? 1.05 : 1);
      /* every so often, stand another way */
      if ((this.standT = (this.standT ?? 6 + Math.random() * 8) - dt) < 0 && !this.shot && a.ready < 0.1) {
        this.standT = 9 + Math.random() * 12;
        this.stance = ((this.stance || 0) + 1) % who.idle.length;
        this.melt(0.22);
      }
      const c = K.c[who.idle[this.stance || 0]];
      K.at(c, this.idleT * c.fps, N, false);
      this.gait = 0;
    }
    const full = !go;
    feet = this.actions(dt, ctx, feet, full);
    if (air) feet = this.jump(dt, ctx, go);
    else this.airT = 0;
    this.settle(dt);
    this.extras(dt, ctx, go);
    this.fk();
    this.shiftBody(dt, ctx);
    this.keepBodyOut();
    this.legs(dt, ctx, feet, scale, go);
    this.arms(dt, ctx);
    this.write(dt);
    this.fresh = false;
  }
  /** first step: push off with whichever foot is further back */
  setOff(lx, lz) {
    const c = this.k.c[this.who.gait[1][0]],
      l = hypot(lx, lz) || 1,
      along = (f) => {
        const q = this.local(f.p);
        return (q[0] * lx + q[2] * lz) / l;
      },
      left = along(this.foot.L) < along(this.foot.R),
      stay = (c.stay || 10) / (c.beat * c.fps);
    this.phase = floor(this.phase) + (left ? 0 : 0.5) + stay * 0.72;
    this.sect = 'F';
    this.sectT = 0;
  }
  // world <-> the space the pose is in (x left, y up, z forward, origin on the ground under the body)
  local(p) {
    const q = this.a.pos,
      x = p[0] - q.x,
      z = p[2] - q.z;
    return [x * this.C - z * this.S, p[1] - q.y, x * this.S + z * this.C];
  }
  world(p) {
    const q = this.a.pos;
    return [q.x + p[0] * this.C + p[2] * this.S, q.y + p[1], q.z - p[0] * this.S + p[2] * this.C];
  }
  // ---------- throws, cheers, sulks, fidgets ----------
  actions(dt, ctx, feet, full) {
    const a = this.a,
      K = this.k,
      who = this.who,
      N = this.now;
    let s = this.shot;
    // wind-up: as long as the button is held, and it breathes with the power on the meter
    const winding = !a.meet && a.wind > 0.06 && a.swing > 0.35 && !(a.wind < (this.pw0 || 0) - 0.02 && a.wind < 0.6);
    this.pw0 = a.wind;
    const back = a.back > 0.5;
    if (winding && s?.kind !== 'wind') {
      s = this.play(who.throw, { kind: 'wind', back, melt: 0.085 });
      s.f = 0;
    } else if (!winding && s?.kind === 'wind') {
      this.stop(0.12);
      s = null;
    }
    if (a.swing < 0.05 && a.swing !== this.sw0 && a.swing < (this.sw0 ?? 9)) {
      if (s?.kind !== 'wind')
        s = this.play(who.throw, { kind: 'wind', back: a.swBack, melt: 0.03, f: K.c[who.throw].hold * 0.8 });
      s.kind = 'throw';
      s.back = a.swBack;
      s.t = a.swing - dt;
      s.from = s.f;
    }
    this.sw0 = a.swing;
    if (s?.kind === 'wind') {
      const c = s.c;
      s.t += dt;
      s.back = back;
      const u = clamp(s.t / 0.36),
        sway = sin(s.t * 3.7) * 1.1 + sin(s.t * 1.9 + 1) * 0.7,
        fr = c.fps / 60;
      s.f = c.hold * (1 - (1 - u) ** 2.2) - u * fr * (4 - 4 * (s.pull || 0) + sway);
      s.pull = damp(s.pull || 0, a.full || 0, 12, dt);
    } else if (s?.kind === 'throw') {
      const c = s.c,
        D = RELEASE[s.back ? 1 : 0];
      s.t += dt;
      if (s.t < D) s.f = s.from + (c.out - s.from) * (s.t / D) ** 1.25;
      else {
        const q = s.t - D,
          r = 1 + 0.5 * exp(-q * 14);
        s.f = max(s.f, c.out) + dt * c.fps * r * (s.f > c.thru ? 1.15 : 1);
      }
      /* once the arm has run its course: carry on running, get ready for the bounce, or just stand easy */
      if (s.f > c.thru && (!full || a.wantReady || a.rw > 0.1)) s.over = (s.over || 0) + dt;
      if (s.f >= c.end || (!s.back && (s.over || 0) > 0.1) || (s.back && s.t > 0.62)) {
        this.stop(0.17);
        s = null;
      }
    }
    // feelings. A catch comes first: the arms give with the ball, then they cheer
    const later = a.em && a.em !== this.em0 && (a.meet || (this.took && a.grab < 0.2));
    if (a.em && a.em !== this.em0 && !later) {
      const L = who[a.em === 'clap' ? 'none' : a.em] || ['w_clap'],
        n = (this.last = pickOther(L, this.last));
      if (a.em === 'bail' && GROAN[a.id]) {
        if (s?.kind === 'mood' || s?.kind === 'fidget') this.stop(0.12), (s = null);
        this.groan = { t: 0, D: max(1.25, a.emD || 1.25) + 0.35, G: GROAN[a.id] };
      } else if (!s || s.kind === 'mood' || s.kind === 'fidget' || s.f > s.c.thru) {
        s = this.play(n, { kind: 'mood', flip: false, melt: 0.09, hop: a.em === 'big' });
        if (s) s.f = s.c.from || 0;
      }
    }
    if (!later) this.em0 = a.em;
    if (s?.kind === 'mood') {
      s.t += dt;
      s.f += dt * s.c.fps * (s.c.rate || 1);
      /* your ball is in the air again: no more cheering */
      if (a.wantReady && s.t > 0.1) a.em = null;
      if (!a.em || (!s.c.loop && s.f >= s.c.n - 1)) {
        a.em && !s.c.loop && (a.em = null);
        this.em0 = null;
        this.stop(0.16);
        s = null;
      }
    }
    if (this.groan) {
      const g = this.groan;
      g.t += dt;
      g.w = damp(
        g.w ?? 1,
        a.meet || this.soon || a.wind > 0.05 || ctx.air || (a.em && a.em !== 'bail') ? 0 : 1,
        14,
        dt,
      );
      if (g.t > g.D || g.w < 0.02) this.groan = null;
    }
    // small habits, only when nothing is going on
    const calm =
      full &&
      !s &&
      !this.groan &&
      !a.keen &&
      !a.wantReady &&
      a.ready < 0.05 &&
      a.wind < 0.03 &&
      !a.em &&
      a.rw < 0.05 &&
      a.swing > 1.5 &&
      a.grab > 1.5 &&
      !ctx.air &&
      a.crouch < 0.05 &&
      a.sad < 0.2;
    if (calm && who.fidget.length) {
      if ((this.nextFidget -= dt) < 0) {
        this.nextFidget = 5 + Math.random() * 8;
        const n = (this.lastF = pickOther(who.fidget, this.lastF));
        if (n === 'f_ball') {
          if (a.hold) this.flip = { t: 0, n: 1 + floor(Math.random() * 3) };
        } else {
          s = this.play(n, { kind: 'fidget', melt: 0.16 });
          if (s) s.f = s.c.from || 0;
        }
      }
    } else if (s?.kind === 'fidget') {
      s.t += dt;
      s.f += dt * s.c.fps * (s.c.rate || 0.95);
      if (!full || s.f >= s.c.n - 1 || a.wantReady || a.wind > 0.03 || a.em || (a.keen && s.t > 0.3)) {
        this.stop(0.18);
        s = null;
      }
    }
    this.calm = calm;
    this.lean(dt, ctx, full);
    if (!s) return feet;
    // put it on: the whole body when standing, only from the waist up when walking
    if (s.full !== undefined && s.full !== full) this.melt(0.1);
    s.full = full;
    if (s.back && (s.kind === 'wind' || s.kind === 'throw')) {
      this.overHead(s);
      return feet;
    }
    const f = K.at(s.c, s.f, this.tm2, s.flip);
    if (s.hop) this.tm2[NB * 4 + 1] = min(this.tm2[NB * 4 + 1], 0.95);
    if (full) {
      N.set(this.tm2);
      return f;
    }
    /* from the waist up: the chest faces where the clip says, whatever the hips are doing */
    const T = this.tm2,
      h = qmul(inv(N, 0), [T[0], T[1], T[2], T[3]]);
    for (const k of UPPER) for (let c = 0; c < 4; c++) N[k * 4 + c] = T[k * 4 + c];
    mul(N, SPINE * 4, slerpId(h, 0.75), 0, N, SPINE * 4);
    return feet;
  }
  /** pushing at a wall the player keeps running into */
  lean(dt, ctx, full) {
    const a = this.a,
      try_ =
        hypot(a.vel.x, a.vel.z) > 2 && ctx.sp < 0.6 && full && !ctx.air && a.wallAhead && !this.shot && !a.wantReady;
    if (try_) {
      const y = a.pos.y + 1.2,
        d = a.wallAhead(a.pos.x, y, a.pos.z, this.S, this.C);
      this.wall = d;
      if (d > 0.75) this.pressT = 0;
      else this.pressT = 0.12;
    } else this.pressT = max(0, (this.pressT || 0) - dt);
    this.press = damp(this.press || 0, this.pressT > 0 ? 1 : 0, 9, dt);
  }
  /** throwing backwards over your own head. No clip has this: a deep dip, then both arms swing up in an arc from the shoulder */
  overHead(s) {
    const N = this.now,
      D = RELEASE[1],
      w = s.kind === 'wind' ? smooth(0, 0.3, s.t) : 1 - smooth(0.34, 0.62, s.t),
      t = s.kind === 'throw' ? s.t : -1,
      up = t < 0 ? 0 : t < D ? (t / D) ** 1.5 : 1,
      leg = t < 0 ? 0 : smooth(0, D * 0.8, t),
      ease = t < 0 ? 0 : smooth(0.3, 0.75, t),
      pull = (s.pull || 0) * (1 - up),
      bow = lerp(0.42 + pull * 0.12, -0.3, smooth(0, 1, leg)) * w * (1 - ease),
      swing = lerp(-0.15 + pull * -0.3, 2.95, up) + (t > D ? 0.22 * smooth(D, D + 0.12, t) : 0),
      a = swing * (1 - ease * 0.9);
    N[NB * 4 + 1] -= lerp(0.17 + pull * 0.05, -0.03, leg) * w * (1 - ease);
    N[NB * 4 + 2] -= bow * 0.12;
    this.bend(HIPS, bow * 0.45, 0, 0);
    this.bend(SPINE, bow * 0.5, 0, 0);
    this.bend(CHEST, bow * 0.5, 0, 0);
    this.bend(HEAD, -bow * 0.7 - 0.15 * up * (1 - ease), 0, 0);
    /* arms: hanging, then turned about the shoulder. Elbows give a little, the right hand leads */
    for (const [arm, side, k] of [
      [ARMR, -1, 1],
      [ARML, 1, 0.86],
    ]) {
      const out = lerp(0.12, 0.2, up) * side,
        q = qmul(euler(-a * k, 0, out), arc(this.dir[arm], [0, -1, 0]));

      slerpTo(N, arm * 4, q, w);
      slerpTo(
        N,
        (arm + 1) * 4,
        qmul(
          inv(q),
          qmul(qmul(euler(-a * k, 0, out), euler(-lerp(0.45, 0.12, up), 0, 0)), arc(this.dir[arm + 1], [0, -1, 0])),
        ),
        w,
      );
      slerpTo(N, (arm + 2) * 4, euler(0, 0, 0), w);
    }
  }
  bend(k, x, y, z) {
    mul(this.now, k * 4, this.now, k * 4, euler(x, y, z), 0);
  }
  /** turn a joint about axes that stay upright, whatever the joint is doing: used for twisting and looking */
  twist(k, x, y, z) {
    mul(this.now, k * 4, euler(x, y, z), 0, this.now, k * 4);
  }
  // ---------- in the air ----------
  jump(dt, ctx, go) {
    const a = this.a,
      K = this.k,
      N = this.now;
    if (!this.airT) {
      this.airT = 0;
      this.v0 = max(1.5, ctx.vy);
      this.leap = hypot(a.vel.x, a.vel.z) > 2.6;
      /* the foot on the ground pushes; the other knee drives up */
      const L = this.foot.L,
        R = this.foot.R;
      this.drive =
        L.st === 'plant' && R.st !== 'plant'
          ? 'R'
          : R.st === 'plant' && L.st !== 'plant'
            ? 'L'
            : this.local(L.p)[2] < this.local(R.p)[2]
              ? 'R'
              : 'L';
      this.melt(0.055);
    }
    this.airT += dt;
    const s = this.shot,
      t = this.airT;
    if (s?.kind === 'mood') return 0;
    const u = clamp((this.v0 - ctx.vy) / (2 * this.v0)) /* 0 leaving, .5 at the top, 1 landing */,
      J = this.leap ? LEAP : HOP,
      A = this.drive,
      B = A === 'L' ? 'R' : 'L',
      fall = smooth(0.8, 1.3, t),
      sit = this.leap ? 0.06 : 0.2,
      /* the game lifts off at once; the body is still going down into its knees while the ground is left behind */
      c = sin(PI * clamp(t / 0.16) ** 0.75) * (ctx.vy > 0.5 ? 1 : 0);
    N[NB * 4 + 1] = lerp(N[NB * 4 + 1], 0.93, 0.8) - sit * c;
    slerpTo(N, HIPS * 4, euler(key(J.lean, u) + 0.3 * c * (sit / 0.2), 0, 0), 0.85);
    if (!s) {
      slerpTo(N, SPINE * 4, euler(0.1 + 0.25 * c * (sit / 0.2), 0, 0), 0.7);
      slerpTo(N, CHEST * 4, euler(0.04, 0, 0), 0.7);
    }
    for (const [q, f] of [
      [A, 0],
      [B, 1],
    ]) {
      const side = q === 'L' ? 1 : -1,
        i = LEG[q];
      N.set(euler(-lerp(key(J.hip[f], u), 0.35 + f * 0.25, fall), side * 0.06, side * 0.05), i * 4);
      N.set(euler(lerp(key(J.knee[f], u), 0.6 + f * 0.3, fall), 0, 0), (i + 1) * 4);
      N.set(euler(key(J.foot[f], u), side * 0.05, 0), (i + 2) * 4);
      if (s) continue;
      /* arms: the one across from the driving knee goes with it */
      const g = 1 - f,
        j = ARM[q],
        flap = fall * sin(t * 13 + side) * 0.35,
        out = side * lerp(key(J.out[g], u), 1.2, fall),
        q0 = qmul(euler(0, 0, out), qmul(euler(-key(J.arm[g], u) + flap, 0, 0), arc(this.dir[j], [0, -1, 0])));
      N.set(q0, j * 4);
      N.set(
        qmul(
          inv(q0),
          qmul(
            qmul(euler(0, 0, out * 0.8), euler(-key(J.arm[g], u) + flap - key(J.bend, u), 0, 0)),
            arc(this.dir[j + 1], [0, -1, 0]),
          ),
        ),
        (j + 1) * 4,
      );
      N.set([0, 0, 0, 1], (j + 2) * 4);
    }
    return 0;
  }
  // ---------- lean, look, breathe, get ready ----------
  extras(dt, ctx, go) {
    const a = this.a,
      N = this.now,
      who = this.who,
      { lean, sp } = ctx,
      run = clamp(sp / 5.2),
      b = a.sp.body.to([0, 0, 0, 0, 0, 0, 0, 0, 0], dt),
      rd = a.ready * (1 - run * 0.7),
      s0 = this.shot,
      t = a.t;
    a.home0 ??= Math.random();
    N[NB * 4] += b[0];
    N[NB * 4 + 1] += b[1] + this.lag;
    N[NB * 4 + 2] += b[2];
    const hf = this.heft,
      hv = hypot(hf[0], hf[1]);
    const dip = ctx.air ? 0 : -(this.dip || 0);
    if (dip) {
      N[NB * 4 + 1] -= dip;
      N[NB * 4 + 2] -= dip * 0.25;
      this.twist(HIPS, dip * 1.5, 0, 0);
      this.twist(SPINE, dip * 1.2, 0, 0);
      this.twist(HEAD, -dip * 1.2, 0, 0);
      if (!s0 && dip > 0) {
        this.twist(ARML, -dip * 1.2, 0, dip * 2);
        this.twist(ARMR, -dip * 1.2, 0, -dip * 2);
      }
    }
    /* braking for a ball: sink and step. Leaning back is for stopping with nothing else to do */
    const eager = (this.eager = damp(this.eager || 0, a.wantReady || a.meet ? 1 : 0, 12, dt)),
      sit = hf[1] > 0 ? 1 - 0.85 * eager : 1;
    if (hv > 0.002) {
      N[NB * 4] += hf[0];
      N[NB * 4 + 2] += hf[1] * (1 - 0.35 * eager);
      N[NB * 4 + 1] -= min(0.13 + 0.05 * eager, hv * (go ? 0.5 : 0.95 + 0.3 * eager));
      this.twist(HIPS, -hf[1] * 0.9 * sit, 0, hf[0] * 0.9);
      this.twist(SPINE, -hf[1] * 0.8 * sit, 0, hf[0] * 0.7);
      this.twist(CHEST, -hf[1] * 0.2 * sit, 0, hf[0] * 0.3);
    }
    if (this.warp) {
      /* legs go where the body goes, shoulders face where the eyes are */
      const w = this.warp * 0.8;
      this.twist(HIPS, 0, w, 0);
      this.twist(SPINE, 0, -w * 0.45, 0);
      this.twist(CHEST, 0, -w * 0.45, 0);
    }
    /* running away from a ball: the shoulders open towards it, so the head can look back */
    let back = 0;
    if (go && !ctx.air && a.look && (a.wantReady || a.meet)) {
      const q = this.local([a.look.x, a.look.y, a.look.z]),
        an = atan2(q[0], q[2]),
        s = abs(an) > 2.5 && this.over ? this.over : Math.sign(an);
      back = s * smooth(0.7, 1.7, abs(an)) * 0.62;
    }
    this.open = damp(this.open || 0, back, 11, dt);
    if (abs(this.open) > 0.003) {
      this.twist(SPINE, 0, this.open * 0.5, 0);
      this.twist(CHEST, 0, this.open * 0.5, 0);
    }
    if (go) N[NB * 4 + 1] -= this.sect !== 'F' ? 0.045 : 0.03 * (this.low || 0);
    // weight from one leg to the other: the hip goes out and up on that side, the other knee softens, the shoulders level out
    const easy = !go && !ctx.air && a.wind < 0.05 && a.swing > 1 && rd < 0.1 && a.crouch < 0.05 ? 1 : 0;
    if ((this.shiftT = (this.shiftT ?? Math.random() * 5) - dt) < 0) {
      this.shiftT = 1.8 + Math.random() * 3.2;
      this.side = -(this.side || 1) * (0.55 + Math.random() * 0.5);
    }
    this.shiftV =
      (this.shiftV || 0) +
      (((this.side || 0) * easy - (this.shift || 0)) * 22 - (this.shiftV || 0) * 8.5) * min(dt, 0.03);
    this.shift = (this.shift || 0) + this.shiftV * min(dt, 0.03);
    const sh = this.shift * who.hips;
    N[NB * 4] += sh * 0.07 + sin(t * 0.7) * 0.004 * easy;
    N[NB * 4 + 1] -= abs(sh) * 0.012;
    /* nobody stands like a post: the trunk drifts, the arms hang a little bent and swing late */
    const z = easy * (1 - (this.press || 0)) * (who.drift || 1),
      d1 = sin(t * 1.25 + a.home0 * 9) * 0.65 + sin(t * 2.3 + 2) * 0.5,
      d2 = sin(t * 0.95 + 1 + a.home0 * 4) * 0.75 + sin(t * 1.85) * 0.5;
    this.twist(SPINE, d1 * 0.03 * z, d2 * 0.055 * z, d1 * 0.02 * z);
    this.twist(CHEST, d2 * 0.02 * z, d1 * 0.045 * z, 0);
    if (!s0) {
      this.bend(ARML, -0.05 * z + d2 * 0.06 * z, 0, 0.03 * z);
      this.bend(ARMR, -0.08 * z + d1 * 0.06 * z, 0, -0.03 * z);
      /* arms hang down, not out */
      this.twist(ARML, 0, 0, -0.07 * z);
      this.twist(ARMR, 0, 0, 0.07 * z);
      this.bend(FOREL, (-0.16 + d1 * 0.04) * z * who.loose, 0, 0);
      this.bend(FORER, (-0.26 + d2 * 0.05) * z * who.loose, 0, 0);
    }
    this.twist(HIPS, 0, sh * -0.1, sh * 0.11);
    this.twist(SPINE, 0, sh * 0.06, sh * -0.13);
    this.twist(CHEST, 0, sh * 0.06, sh * -0.045);
    // stopping hard: sit back against it, then come up
    const br = (this.brake = damp(this.brake || 0, go ? 0 : clamp((a.speed - sp) / 3), 14, dt));
    this.twist(
      HIPS,
      b[3] + (lean[0] < 0 ? lean[0] * (1 - 0.8 * eager) : lean[0]) * 0.5 - br * 0.12 * (1 - eager),
      b[4],
      b[5] + lean[1] * 0.55,
    );
    /* the recorded sprinters run bent double; ours want to see where they're going */
    const tall =
      go && !ctx.air && this.sect === 'F' ? smooth(2.5, 5, sp) * (who.tall || 0) : ctx.air && this.leap ? 0.5 : 0;
    this.twist(HIPS, -tall * 0.25, 0, 0);
    this.twist(SPINE, -tall * 0.35, 0, 0);
    this.twist(CHEST, -tall * 0.4, 0, 0);
    this.bend(SPINE, b[6] * 0.45 + lean[0] * 0.3 + who.slouch, b[7] * 0.4, b[8] * 0.5 + lean[1] * 0.2);
    this.bend(CHEST, b[6] * 0.55 + lean[0] * 0.15 + sin(t * 1.9) * 0.012, b[7] * 0.6, b[8] * 0.5);
    N[NB * 4 + 1] -= br * 0.07;
    if (this.press > 0.01) {
      const p = this.press;
      N[NB * 4 + 1] -= 0.05 * p;
      N[NB * 4 + 2] -= 0.05 * p;
      this.bend(HIPS, 0.2 * p, 0, 0);
      this.bend(SPINE, 0.06 * p + sin(t * 2.6) * 0.02 * p, 0, 0);
    }
    // waiting for the ball: knees soft, weight on the toes, a little bounce that never quite repeats
    const tip = this.goal ? clamp((this.goal[1] - 1.45) * 2.2) * this.reachW : 0,
      on = (rd > 0.01 && !go ? rd : rd * 0.4) * (1 - 0.85 * tip);
    if (on > 0.01) {
      const beat = sin(t * 11 + sin(t * 2.3) * 1.3);
      this.lift = on * (0.1 + 0.16 * max(0, beat)) * (go ? 0 : 1);
      N[NB * 4 + 1] -= on * (0.085 - 0.018 * beat * who.bounce);
      N[NB * 4] += on * sin(t * 2.9) * 0.035;
      N[NB * 4 + 2] -= on * 0.075;
      this.bend(HIPS, on * 0.12, 0, on * sin(t * 2.9) * 0.03);
      this.bend(SPINE, on * 0.06, 0, 0);
      this.bend(CHEST, on * 0.03, 0, 0);
    } else this.lift = 0;
    if (s0?.kind === 'wind' && !s0.back) {
      /* the further back the meter, the more the body coils over the back leg */
      const u = smooth(0, 0.4, s0.t) * (go ? 0.4 : 1),
        p = u * (0.35 + 0.65 * (s0.pull || 0));
      /* waiting for the right moment is not standing still */
      N[NB * 4] += sin(s0.t * 3.3) * 0.014 * u;
      N[NB * 4 + 1] -= 0.045 * p + (0.5 - 0.5 * cos(s0.t * 4.6)) * 0.02 * u;
      N[NB * 4 + 2] -= 0.035 * p;
      this.twist(SPINE, -0.05 * p, -0.1 * p, 0);
      this.twist(CHEST, -0.05 * p, -0.12 * p, 0);
    }
    // watching somebody else's ball: up on the toes, arms half ready
    const keen = (this.keen = damp(this.keen || 0, a.keen && !go && !this.shot && !a.ready ? who.keen : 0, 5, dt));
    if (keen > 0.01) {
      const q = sin(t * 9 + a.home0 * 5) * 0.5 + 0.5;
      N[NB * 4 + 1] += (q * 0.02 - 0.03) * keen;
      this.lift = max(this.lift, q * 0.16 * keen);
      this.bend(SPINE, 0.05 * keen, 0, 0);
      this.bend(CHEST, 0.05 * keen, 0, 0);
    }
    if (s0?.kind === 'mood') {
      if (a.em === 'bail' && !this.groan) {
        /* the air goes out of them */
        const u = smooth(0, 0.35, s0.t);
        N[NB * 4 + 1] -= 0.03 * u;
        this.bend(SPINE, 0.12 * u, 0, 0);
        this.bend(CHEST, 0.14 * u, sin(s0.t * 5) * 0.06 * u, 0);
      } else if (!s0.hop && !go) {
        /* nobody cheers on stiff legs */
        const u = smooth(0.1, 0.35, s0.t) * (a.em === 'clap' ? 0.45 : 1) * (0.5 + who.bounce * 0.5),
          b = abs(sin(s0.t * 8.2 + a.home0));
        N[NB * 4 + 1] += (b * 0.075 - 0.055) * u;
        N[NB * 4] += sin(s0.t * 4.1) * 0.025 * u;
        this.lift = max(this.lift, b * b * 0.5 * u);
        this.twist(HIPS, 0, 0, sin(s0.t * 4.1) * 0.05 * u);
      }
    }
    if (this.groan) {
      const g = this.groan,
        u = g.t / g.D,
        w = g.w * (go ? 0.55 : 1),
        q = key(g.G.bend, u) * w,
        n = N[NB * 4 + 1];
      N[NB * 4 + 1] = n - key(g.G.dip, u) * w;
      N[NB * 4 + 2] -= q * 0.16;
      this.twist(HIPS, q * (q > 0.5 ? 0.42 : 0.2), 0, 0);
      this.twist(SPINE, q * 0.4, 0, 0);
      this.twist(CHEST, q * (q > 0.5 ? 0.25 : 0.4), 0, 0);
      /* shoulders up with the breath, then down */
      const sh =
        key(
          [
            [0, 0],
            [0.18, 0.22],
            [0.5, 0.16],
            [0.7, -0.08],
            [1, 0],
          ],
          u,
        ) * w;
      this.bend(CLAVL, 0, 0, sh);
      this.bend(CLAVR, 0, 0, -sh);
    }
    if (a.crouch > 0.02) {
      N[NB * 4 + 1] -= a.crouch;
      N[NB * 4 + 2] -= a.crouch * 0.25;
      this.bend(HIPS, a.crouch * 0.7, 0, 0);
      this.bend(SPINE, a.crouch * 0.5, 0, 0);
      this.lift = max(this.lift, a.crouch * 1.3);
      if (this.jobLast) this.bend(SPINE, (this.jobLast.lean || 0) * this.jobW, 0, 0);
    }
    const sad = clamp(a.sad);
    if (sad > 0.01) {
      this.bend(SPINE, sad * 0.12, 0, 0);
      this.bend(CHEST, sad * 0.16, 0, 0);
      N[NB * 4 + 1] -= sad * 0.02;
    }
    // reaching for a ball: the chest goes first
    const r = this.reachW,
      g = this.goal;
    if (r > 0.01 && g) {
      const low = clamp((1.05 - g[1]) * 1.15, 0, a.meet ? 1.12 : 0.6),
        hi = clamp(g[1] - 1.6, 0, 0.45);
      N[NB * 4] += clamp(g[0] * 0.2, -0.13, 0.13) * r;
      /* on the run you scoop with bent knees, you don't dive */
      const dive = go ? 0.5 : 1;
      N[NB * 4 + 1] -= (low * (go ? 0.33 : 0.27) - hi * 0.08) * r;
      N[NB * 4 + 2] += clamp(g[2] * 0.12, -0.05, 0.1) * r;
      this.lift = max(this.lift, hi * 1.6 * r);
      this.twist(HIPS, low * 0.35 * dive * r, clamp((g[0] + 0.12) * 0.3, -0.25, 0.25) * r, 0);
      this.twist(
        SPINE,
        (low * 0.35 * dive - hi * 0.16) * r,
        clamp((g[0] + 0.12) * 0.45, -0.35, 0.35) * r,
        clamp(g[0] * -0.25, -0.2, 0.2) * r,
      );
      this.twist(
        CHEST,
        (low * 0.25 - hi * 0.14) * r,
        clamp((g[0] + 0.25) * 0.35, -0.3, 0.3) * r,
        clamp(g[0] * -0.2, -0.16, 0.16) * r,
      );
      if (a.meet || this.soon) {
        /* a ball beside or behind: turn after it, the shoulder of the catching hand leads */
        const at = this.meetAt(),
          a0 = atan2(at[0], at[2]);
        /* straight behind: keep turning the way you began */
        if (abs(a0) < 2.2 || !this.wayTo) this.wayTo = Math.sign(a0) || 1;
        const an = abs(a0) * (abs(a0) < 2.2 ? Math.sign(a0) : this.wayTo),
          more = clamp(an - clamp(an, -0.7, 0.7), -1.6, 1.6) * r * 0.55,
          lead = ((a.meet || this.soon).hand === 'L' ? -0.22 : 0.22) * r;
        this.twist(HIPS, 0, more * 0.35, 0);
        this.twist(SPINE, 0, more * 0.35 + lead * 0.5, 0);
        this.twist(CHEST, 0, more * 0.3 + lead * 0.5, 0);
      }
    }
    this.gaze(dt, ctx, go);
  }
  /** eyes go first, then the head, then the shoulders follow a little */
  gaze(dt, ctx, go) {
    const a = this.a,
      e = this.eye,
      N = this.now,
      s = this.shot;
    let y = 0,
      p = 0,
      has = false;
    this.fk(5);
    const h = this.X[HEAD];
    if ((e.t -= dt) < 0) {
      /* people glance about; they don't stare, and they don't scan like a lighthouse */
      e.away = !a.meet && !a.reach && !a.keen && Math.random() < (a.look ? 0.22 : 0.6) && !a.wantReady && a.wind < 0.05;
      e.t = e.away ? 0.5 + Math.random() * 1.1 : 1.4 + Math.random() * 3.2;
      e.gy = (Math.random() - 0.5) * (a.look ? 0.8 : 1.5) * this.who.look;
      e.gp = (Math.random() - 0.35) * 0.4;
    }
    if (a.look) {
      const q = this.local([a.look.x, a.look.y, a.look.z]),
        d = sub(q, [h[0], h[1] + 0.09, h[2]]);
      let yy = atan2(d[0], d[2]);
      const pp = -atan2(d[1], hypot(d[0], d[2]));
      if ((abs(yy) < 2.3 || a.wantReady || a.meet) && hypot(d[0], d[2]) > 0.05) {
        /* right behind you there are two ways round: stay with the shoulder you are already looking over */
        if (abs(yy) > 2.5 && this.over && yy * this.over < 0) yy = this.over * PI;
        this.over = abs(yy) > 1 ? Math.sign(yy) : 0;
        y = clamp(yy, -1.35, 1.35);
        p = clamp(pp, -1, 0.7);
        has = true;
      }
    }
    if ((e.away && !a.meet && !a.reach && !a.keen) || !has) {
      y = clamp(y * 0.55 + e.gy, -1.2, 1.2);
      p = has ? p * 0.6 + e.gp * 0.5 : e.gp * 0.6;
    }
    if (go && !has) (y *= 0.5), (p *= 0.6);
    const mood = s?.kind === 'mood',
      dn = clamp(a.sad) > 0.3 || a.em === 'bail';
    if (this.groan) {
      const g = this.groan,
        u = g.t / g.D;
      p = lerp(p, key(g.G.nod, u), g.w);
      y = lerp(y, key(g.G.turn, u), g.w);
    } else if (dn) (p = lerp(p, 0.42, 0.8)), (y *= 0.4);
    /* how much the head is ours to turn: cheers and sulks keep most of their own head movement */
    this.gazeW = damp(this.gazeW, mood ? 0.35 : 1, 8, dt);
    const lk = a.sp.look.to([y, p], dt),
      w = this.gazeW,
      /* what the chest is already doing is taken off, so the eyes stay level */
      f = turn(this.W, CHEST * 4, [0, 0, 1]),
      cy = atan2(f[0], f[2]),
      cp = -Math.asin(clamp(f[1], -1, 1)),
      ty = clamp(lk[0] * w - cy * (has ? 0.9 : 0.55), -1.25, 1.25),
      tp = clamp(lk[1] * w - cp * 0.75, -0.95, 0.75),
      share = has && !go && a.wind < 0.05 && !mood ? 0.22 : 0.06;
    this.twist(CHEST, 0, ty * share, 0);
    const Y = ty * (1 - share);
    this.twist(NECK, tp * 0.4, Y * 0.42, 0);
    this.twist(HEAD, tp * 0.6, Y * 0.58, -Y * 0.08 + sin(a.t * 0.6) * 0.02);
    this.gx = clamp((y - lk[0]) * 1.8 + (has ? 0 : e.gy * 0.4), -1, 1);
    this.gyy = clamp(-(p - lk[1]) * 2, -1, 1);
  }
  // ---------- where everything is ----------
  fk(n = NB) {
    const N = this.now,
      W = this.W,
      X = this.X;
    for (let k = 0; k < n; k++) {
      const p = this.par[k];
      if (p < 0) {
        for (let c = 0; c < 4; c++) W[k * 4 + c] = N[k * 4 + c];
        X[k] = [N[NB * 4], N[NB * 4 + 1], N[NB * 4 + 2]];
      } else {
        mul(W, k * 4, W, p * 4, N, k * 4);
        const o = turn(W, p * 4, this.off[k]);
        X[k] = [X[p][0] + o[0], X[p][1] + o[1], X[p][2] + o[2]];
      }
    }
  }
  /** bend a two-part limb so its end is at t, keeping the way its knee or elbow already points. pole: a hint, mixed in by pw */
  limb(i, t, pole, pw = 0, most = 0.998) {
    const X = this.X,
      W = this.W,
      a = X[i],
      b = X[i + 1],
      c = X[i + 2],
      l1 = len(this.off[i + 1]),
      l2 = len(this.off[i + 2]),
      d0 = unit(sub(c, a)),
      ab = sub(b, a);
    let v = sub(t, a),
      L = len(v);
    const d = L > 1e-5 ? [v[0] / L, v[1] / L, v[2] / L] : d0;
    L = clamp(L, abs(l1 - l2) + 0.05, (l1 + l2) * most);
    /* the way it bends now, helped by the joint's own hinge when it is nearly straight */
    const hinge = turn(W, i * 4, this.hinge(i)),
      was = add(add(ab, d0, -dot(ab, d0)), cross(unit(ab), hinge), 0.06),
      sw = arc(d0, d);
    let p = turn(sw, 0, unit(add(was, d0, -dot(was, d0))));
    if (pw > 0) p = unit(mix3(p, unit(add(pole, d, -dot(pole, d))), pw));
    p = unit(add(p, d, -dot(p, d)));
    const k = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1),
      h = sqrt(1 - k * k),
      u = add([d[0] * k, d[1] * k, d[2] * k], p, h),
      B = add(a, u, l1),
      E = add(a, d, L),
      n0 = unit(cross(unit(add(was, d0, -dot(was, d0))), d0)),
      n1 = unit(cross(p, d));
    const set = (j, from, to) => {
      const q = qmul(basis(unit(to), n1), inv(basis(unit(from), n0)));
      mul(W, j * 4, q, 0, W, j * 4);
    };
    set(i, ab, u);
    set(i + 1, sub(c, b), sub(E, B));
    X[i + 1] = B;
    X[i + 2] = E;
  }
  hinge(i) {
    if (i >= LEG.L) return [1, 0, 0];
    return (this['h' + i] ||= unit(cross(this.dir[i], [0, 0, 1])));
  }
  // ---------- feet: they stand still on the ground, or they are in the air on the way to a new place ----------
  legs(dt, ctx, feet, scale, go) {
    const a = this.a,
      W = this.W,
      X = this.X,
      { air, sp } = ctx,
      cw = cos(this.warp * 0.2),
      sw = sin(this.warp * 0.2),
      G = a.groundAt,
      T = {};
    const vx = a.vel.x,
      vz = a.vel.z,
      sl = hypot(vx, vz) || 1,
      /* the stride runs along the way we go, in the pose's own space */
      ux = (vx * this.C - vz * this.S) / sl,
      uz = (vx * this.S + vz * this.C) / sl;
    for (const s of ['L', 'R']) {
      const i = LEG[s],
        toe = X[i + 3];
      let x = toe[0],
        z = toe[2];
      if (go && !air) {
        /* the pose was turned by most of the warp already; turn the rest, then stretch the stride to the real speed */
        [x, z] = [x * cw + z * sw, -x * sw + z * cw];
        const d = (x * ux + z * uz) * (scale - 1);
        x += ux * d;
        z += uz * d;
      }
      const f = turn(W, (i + 2) * 4, [0, 0, 1]);
      T[s] = {
        p: [x, toe[1] - this.toeY(), z],
        yaw: atan2(f[0], f[2]),
        q: [W[i * 4 + 8], W[i * 4 + 9], W[i * 4 + 10], W[i * 4 + 11]],
      };
    }
    if (!go && !air && abs(this.shift || 0) > 0.05) {
      /* the foot without the weight wanders out a little and turns */
      const s = this.side > 0 ? 'R' : 'L',
        o = s === 'L' ? 1 : -1,
        h = min(1, abs(this.side)) * this.who.hips;
      if (!this.shot && a.ready < 0.1) {
        T[s].p[0] += o * 0.075 * h;
        T[s].p[2] += 0.09 * h;
        T[s].yaw += o * 0.22 * h;
      }
    }
    /* a lunge: the foot on that side goes further than the body, the other stays behind */
    const lg = this.lunge ? this.slideNow() : null,
      /* only a real leap for the ball takes the feet off the ground. Stretching for it does not */
      hop = lg && a.meet ? max(0, lg[1] - 0.05) : (this.hopEnd = damp(this.hopEnd || 0, 0, 16, dt));
    if (lg && a.meet) this.hopEnd = hop;
    if (lg && go && !air)
      /* on the move the stride goes along under the body, or the legs can't reach the ground */
      for (const q of ['L', 'R']) (T[q].p[0] += lg[0] * 0.85), (T[q].p[2] += lg[2] * 0.85);
    if (lg && !go && !air) {
      const s =
          abs(lg[0]) > 0.03
            ? lg[0] > 0
              ? 'L'
              : 'R'
            : this.local(this.foot.L.p)[2] > this.local(this.foot.R.p)[2]
              ? 'L'
              : 'R',
        o = s === 'L' ? 'R' : 'L';
      this.lead = s;
      T[s].p[0] += lg[0] * 0.35;
      T[s].p[2] += lg[2] * 0.35;
      T[o].p[0] -= lg[0] * 0.3;
      T[o].p[2] -= lg[2] * 0.3;
    }
    const hf = this.heft,
      hv = hypot(hf[0], hf[1]);
    if (!go && !air && hv > 0.02 && this.stopT < 0.7) {
      /* braking: one foot well out in front to push against, the other stays behind */
      const f = (s) => {
          const q = this.local(this.foot[s].p);
          return q[0] * hf[0] + q[2] * hf[1];
        },
        s = this.stopT < dt * 1.5 || !this.front ? (this.front = f('L') > f('R') ? 'L' : 'R') : this.front,
        o = s === 'L' ? 'R' : 'L';
      for (const [q, k] of [
        [s, 1.6],
        [o, -1.2],
      ]) {
        T[q].p[0] += hf[0] * k;
        T[q].p[2] += hf[1] * k;
      }
    }
    if (!go && !air) {
      /* no leg goes further out than a step */
      const c = lg || [0, 0, 0];
      for (const s of ['L', 'R']) {
        const x = T[s].p[0] - c[0] * 0.6,
          z = T[s].p[2] - c[2] * 0.6,
          l = hypot(x, z),
          m = 0.46;
        if (l > m) (T[s].p[0] -= x * (1 - m / l)), (T[s].p[2] -= z * (1 - m / l));
      }
    }
    if (this.press > 0.05) (T.R.p[2] -= 0.3 * this.press), (T.L.p[2] -= 0.02 * this.press);
    if (!go && !air && a.ready > 0.02 && !this.shot) {
      /* ready for the bounce: feet apart, one a little ahead */
      for (const s of ['L', 'R']) {
        const o = s === 'L' ? 1 : -1;
        T[s].p[0] += o * 0.075 * a.ready;
        T[s].p[2] += (o * 0.07 + 0.05) * a.ready;
        T[s].yaw += o * 0.18 * a.ready;
      }
    }
    const spin = a.spinT > 0;
    let need = 0;
    for (const s of ['L', 'R']) {
      const F = this.foot[s],
        O = this.foot[s === 'L' ? 'R' : 'L'],
        t = T[s],
        on = !!(feet & (s === 'L' ? 1 : 2)),
        w = this.world([t.p[0], 0, t.p[2]]),
        face = Math.atan2(this.S, this.C) + t.yaw;
      if (!go && this.stopT < 0.4) {
        /* still sliding to a halt: put the foot where the body will be */
        w[0] += vx * 0.09;
        w[2] += vz * 0.09;
      }
      if (this.fresh || hypot(F.p[0] - a.pos.x, F.p[2] - a.pos.z) > 2.2)
        Object.assign(F, { p: [w[0], this.floor(G, w), w[2]], yaw: face, st: 'plant', t: 0 });
      const ex = w[0] - F.p[0],
        ez = w[2] - F.p[2],
        err = hypot(ex, ez),
        ey = abs(angleDiff(F.yaw, face));
      F.t += dt;
      if (air) {
        /* the pushing foot stays down until the leg is straight */
        const leg = X[LEG[s]],
          q = this.local(F.p),
          r = hypot(q[0] - leg[0], q[1] + 0.05 - leg[1], q[2] - leg[2]);
        if (F.st !== 'air' && (this.airT > 0.13 || r > 0.93 || (this.leap && s === this.drive) || ctx.vy < 0.5)) {
          F.st = 'air';
          const g = this.world([t.p[0], t.p[1], t.p[2]]);
          F.o = [F.p[0] - g[0], F.p[1] - g[1], F.p[2] - g[2]];
          F.oy = angleDiff(face, F.yaw);
        }
      } else if (spin) {
        F.st = 'free';
      } else if (F.st === 'air' || F.st === 'free') {
        /* touching down */
        F.o = [F.p[0] - w[0], 0, F.p[2] - w[2]];
        if (go) (F.st = 'swing'), (F.oy = angleDiff(face, F.yaw));
        else if (F.p[1] - this.floor(G, F.p) > 0.015)
          Object.assign(F, { st: 'step', t: 0, a: [...F.p], ay: F.yaw, d: 0.1, h: 0 });
        else Object.assign(F, { st: 'plant', t: 0, p: [F.p[0], this.floor(G, F.p), F.p[2]] });
      }
      if (F.st === 'plant') {
        const far = go ? 0.3 + sp * 0.03 + 0.4 * smooth(2.4, 5, sp) : 0.085;
        if (go && F.t > 0.03 && (!on || (F.spent && sp > 3))) {
          F.gone = on; /* not down again in the same step */
          F.st = 'swing';
          F.o = [-ex, F.p[1] - (a.pos.y + t.p[1]), -ez];
          F.oy = angleDiff(face, F.yaw);
          F.t = 0;
        } else if (
          (err > far || ey > (go ? 0.7 : 0.42)) &&
          (go || (O.st === 'plant' && O.t > 0.03 && (err >= this.err(O, T, s) || O.t > 0.1))) &&
          F.t > (go ? 0.05 : 0.04)
        ) {
          Object.assign(F, {
            st: 'step',
            t: 0,
            a: [...F.p],
            ay: F.yaw,
            d: go ? 0.13 : a.meet ? 0.13 : clamp(0.15 + err * 0.16, 0.17, 0.27),
            h: clamp(0.03 + err * 0.12, 0.035, 0.1),
          });
        }
      }
      let lift = 0,
        pitch = null;
      if (F.st === 'step') {
        const u = clamp(F.t / F.d),
          e = u * u * (3 - 2 * u);
        F.p = [lerp(F.a[0], w[0], e), 0, lerp(F.a[2], w[2], e)];
        F.p[1] = lerp(F.a[1], this.floor(G, w), smooth(0, 0.7, u)) + sin(PI * u ** 0.85) * F.h;
        F.yaw = F.ay + angleDiff(F.ay, face) * e;
        pitch = sin(PI * u) * 0.35 * (1 - u) + 0.0;
        if (u >= 1) {
          F.p[1] = this.floor(G, F.p);
          F.st = 'plant';
          F.t = 0;
        }
      } else if (F.st === 'swing') {
        const k = exp(-dt / 0.05),
          fl = (F.fl = damp(F.t < dt * 1.5 ? F.p[1] : (F.fl ?? F.p[1]), this.floor(G, w), 22, dt));
        F.o[0] *= k;
        F.o[1] *= k;
        F.o[2] *= k;
        F.oy *= k;
        F.p = [w[0] + F.o[0], fl + max(0, t.p[1] + F.o[1] * 0.5), w[2] + F.o[2]];
        F.yaw = face + F.oy;
        if (!go) Object.assign(F, { st: 'step', t: 0, a: [...F.p], ay: F.yaw, d: 0.15, h: 0.02 });
        else if (!on) F.gone = false;
        else if (F.t > 0.05 && !F.gone) {
          F.st = 'plant';
          F.t = 0;
          F.sink = F.p[1] - this.floor(G, F.p);
          F.p[1] = this.floor(G, F.p);
        }
      } else if (F.st === 'air') {
        const k = exp(-dt / 0.06),
          g = this.world(t.p);
        for (let c = 0; c < 3; c++) F.o[c] *= k;
        F.oy = (F.oy || 0) * k;
        F.p = [g[0] + F.o[0], max(g[1] + F.o[1], this.gy), g[2] + F.o[2]];
        F.yaw = face + F.oy;
      } else if (F.st === 'free') {
        const u = sin(((1 - a.spinT / 0.55) * 2 + (s === 'L' ? 0 : 1)) * PI);
        F.p = [w[0], this.floor(G, w) + max(0, u) * 0.06, w[2]];
        F.yaw = face;
        pitch = 0.3;
      }
      /* keep shoes (both toes/ball AND heel/ankle) outside vertical walls — ray from cleared hips stops thin-wall crossing */
      if (a.rayAt) {
        const hp = this.world(X[HIPS]),
          fy = F.p[1] + 0.17 /* clear of the ground by more than the ray is thick, or the ground counts as a wall */,
          dx = F.p[0] - hp[0],
          dz = F.p[2] - hp[2],
          dl = hypot(dx, dz);
        if (dl > 0.02) {
          const hit = a.rayAt(hp[0], fy, hp[2], dx / dl, 0, dz / dl, dl, 0.13);
          if (hit < dl) {
            F.p[0] = hp[0] + (dx / dl) * max(0, hit);
            F.p[2] = hp[2] + (dz / dl) * max(0, hit);
          }
        }
      }
      if (a.nearAt) {
        const hs = sin(F.yaw),
          hc = cos(F.yaw);
        for (let it = 0; it < 2; it++) {
          for (const [ox, oz, rad] of [
            [0, 0, 0.12],
            [-hs * 0.15, -hc * 0.15, 0.12],
          ]) {
            const fn = a.nearAt(F.p[0] + ox, F.p[1] + 0.11, F.p[2] + oz);
            if (!fn.m && fn.d < rad && abs(fn.ny) < 0.72) {
              const fl = hypot(fn.nx, fn.nz) || 1,
                push = rad - fn.d;
              F.p[0] += (fn.nx / fl) * push;
              F.p[2] += (fn.nz / fl) * push;
            }
          }
        }
      }
      // the ball of the foot is where we want it; the clip says how the foot is tilted
      const down = F.st === 'plant' || F.st === 'step';
      let q = qmul([0, sin((F.yaw - face) / 2), 0, cos((F.yaw - face) / 2)], t.q);
      if (!go && down) {
        /* standing: soles flat on whatever is underneath, heels up only on purpose */
        const y = F.yaw - Math.atan2(this.S, this.C);
        F.flat = damp(F.flat ?? 0, 1, 16, dt);
        slerpTo(q, 0, qmul([0, sin(y / 2), 0, cos(y / 2)], euler((pitch ?? 0) + this.lift, 0, 0)), F.flat);
      } else F.flat = damp(F.flat ?? 0, 0, 18, dt);
      const ball = this.local(F.p);
      if (F.st === 'plant' && F.sink > 0.001) ball[1] += F.sink *= exp(-dt / 0.018);
      ball[1] += this.toeY() + (air ? 0 : hop);
      if (hop > 0.005 && !air) q = qmul(this.about(F, min(0.7, hop * 3)), q);
      F.q = q;
      F.ball = ball;
      let ank = add(ball, turn(q, 0, this.off[LEG[s] + 3]), -1);
      /* can the leg get there? If not, first the heel comes up, then the hips come down */
      const root = X[LEG[s]],
        most = (len(this.off[LEG[s] + 1]) + len(this.off[LEG[s] + 2])) * 0.997;
      let up = 0;
      if (F.st !== 'air' && F.st !== 'free') {
        for (let n = 0; n < 5 && len(sub(ank, root)) > most; n++) {
          up += 0.13;
          ank = add(ball, turn(qmul(this.about(F, up), q), 0, this.off[LEG[s] + 3]), -1);
        }
        const v = sub(ank, root),
          fl = hypot(v[0], v[2]);
        if (len(v) > most)
          need = max(
            need,
            sqrt(max(0, fl * fl < most * most ? most * most - fl * fl : 0))
              ? -v[1] - sqrt(max(0, most * most - fl * fl))
              : 0.12,
          );
      }
      F.spent = F.st === 'plant' && up > 0.5; /* pushed off as far as the leg goes */
      F.up = damp(F.up || 0, up, up > (F.up || 0) ? (go ? 110 : 40) : 14, dt);
    }
    if (hop > 0.01 && a.meet) need = 0; /* off the ground: nothing pulls the hips back down */
    this.drop = damp(
      this.drop,
      clamp(need, 0, go && sp > 3 ? min(0.2, 0.05 + abs(this.foot.L.p[1] - this.foot.R.p[1]) * 0.8) : 0.2),
      need > this.drop ? 45 : 9,
      dt,
    );
    if (this.drop > 0.0005) {
      for (let k = 0; k < NB; k++) this.X[k] = [X[k][0], X[k][1] - this.drop, X[k][2]];
      this.now[NB * 4 + 1] -= this.drop;
    }
    for (const s of ['L', 'R']) {
      const F = this.foot[s],
        i = LEG[s],
        q = F.up > 0.002 ? qmul(this.about(F, F.up), F.q) : F.q,
        ank = add(F.ball, turn(q, 0, this.off[i + 3]), -1),
        out = s === 'L' ? 1 : -1;
      this.limb(i, ank, [out * 0.25, 0, 1], a.crouch > 0.1 ? 0.5 : 0.12);
      for (let c = 0; c < 4; c++) W[(i + 2) * 4 + c] = q[c];
      /* toes stay flat on the ground while the heel is up */
      const f = turn(q, 0, [0, 0, 1]),
        tilt = -Math.asin(clamp(f[1], -1, 1)),
        flat = F.st === 'plant' || F.st === 'step' || (F.st === 'swing' && F.ball[1] < this.toeY() + 0.03);
      F.toe = damp(F.toe || 0, flat ? clamp(tilt, -0.1, 0.8) : clamp(tilt * 0.25, -0.1, 0.25), 32, dt);
      mul(W, (i + 3) * 4, W, (i + 2) * 4, euler(-F.toe, 0, 0), 0);
    }
  }
  /** lift the heel by this much, about the ball of the foot */
  about(F, up) {
    const y = F.yaw - Math.atan2(this.S, this.C),
      c = cos(y),
      s = sin(y),
      h = sin(up / 2);
    return [c * h, 0, -s * h, cos(up / 2)];
  }
  toeY() {
    return this.k.rest[LEG.L + 3][1];
  }
  err(F, T, s) {
    const t = T[s === 'L' ? 'R' : 'L'],
      w = this.world([t.p[0], 0, t.p[2]]);
    return hypot(w[0] - F.p[0], w[2] - F.p[2]);
  }
  /** how high the ground is here. Steps differ from foot to foot, but a wall top is not a step */
  floor(G, p) {
    if (!G) return this.gy;
    const y = G(p[0], this.gy + 0.35, p[2]);
    return y > this.gy + 0.34 || y < this.gy - 0.42 ? this.gy : y;
  }
  // ---------- hands ----------
  arms(dt, ctx) {
    const a = this.a,
      X = this.X,
      W = this.W,
      go = this.moving;
    // hands and fingers hang off the clip's arms first
    const chest = () => {
      for (const k of [CLAVL, ARML, FOREL, HANDL, CLAVR, ARMR, FORER, HANDR]) {
        const p = this.par[k],
          o = turn(W, p * 4, this.off[k]);
        X[k] = [X[p][0] + o[0], X[p][1] + o[1], X[p][2] + o[2]];
      }
    };
    chest();
    // where will the ball come past? Hands go there and wait; they don't chase it
    let wish = 0;
    const M = a.meet,
      M0 = M || this.soon;
    if (M) {
      /* it is a catch: the hand arrives exactly when the ball does. Fast at first, soft at the end */
      const at = this.meetAt();
      if (M.w0 === undefined) (M.w0 = this.reachW), (M.g0 = this.goal || at);
      const u = clamp(1 - M.left / M.t);
      /* off like a shot, soft at the end: the button has to be felt on the very next picture */
      this.goal = mix3(M.g0, at, 1 - (1 - u) ** 1.9);
      this.reachW = M.w0 + (1 - M.w0) * (1 - (1 - u) ** 2);
      if (M.left <= 0) this.reachW = 1;
      const s = hypot(M.v[0], M.v[2]);
      this.ballV = [M.v[0] * this.C - M.v[2] * this.S, M.v[1], M.v[0] * this.S + M.v[2] * this.C];
      if (s + abs(M.v[1]) < 0.3) this.ballV = [0, -0.6, -1];
      wish = this.reachW;
    } else if (M0) {
      /* no button yet: hands and shoulders already go where they would catch it, and follow it past. They stop just short */
      const at = this.meetAt();
      this.goal =
        this.goal && this.reachW > 0.02
          ? mix3(this.goal, at, 1 - exp(-lerp(90, 26, smooth(0.03, 0.12, M0.left)) * dt))
          : at;
      this.ballV = [M0.v[0] * this.C - M0.v[2] * this.S, M0.v[1], M0.v[0] * this.S + M0.v[2] * this.C];
      wish =
        /* the arm goes up at the last moment, not half a second early, and not for a ball that is still out of reach */
        (1 - smooth(0.15, 0.4, M0.left)) *
        (1 - smooth(0.6, 1.1, M0.flat)) *
        (1 - smooth(0.2, 0.55, M0.tall)) *
        lerp(0.45, 1, smooth(0.25, 0.6, M0.to[1] - a.pos.y));
    } else this.ballV = null;
    if (!M) this.reachW = wish > this.reachW ? min(wish, this.reachW + dt / 0.17) : damp(this.reachW, wish, 9, dt);
    a.rw = this.reachW > 0.02 ? this.reachW : 0;
    this.two = damp(this.two, (M0 ? M0.two : a.two) ? 1 : 0, M ? 22 : 10, dt);
    this.lefty = M ? (M.hand === 'L' ? 1 : 0) : this.took ? this.lefty : 0;
    const kR = a.sp.R.to([0, 0, 0], dt),
      kL = a.sp.L.to([0, 0, 0], dt),
      e = smooth(0, 1, this.reachW),
      rd = a.ready * (go ? 0.45 : 1) * (1 - clamp(a.wind * 3)) * (this.shot ? 0 : 1);
    this.rdW = damp(this.rdW || 0, rd, 9, dt);
    // after the catch the ball pushes the hands back: they give, then bring it in
    this.gt =
      !a.meet && a.grab < dt * 1.5 ? a.grab : (this.gt ?? 9) + (a.holdL > 0 && this.gt > 0.3 && a.grab < 1.2 ? 0 : dt);
    const gr = this.gt,
      hug = gr < 0.62 && this.took ? 1 - smooth(0.3, 0.62, gr) : 0;
    // flipping the ball while there's nothing to do
    if (a.holdL > 0 && (this.near2 || a.grab > 1.2 || this.shot?.kind === 'wind'))
      a.holdL = max(0, a.holdL - dt / 0.14);
    const fl = this.flip;
    a.tossH = 0;
    this.flipY = 0;
    if (fl) {
      fl.t += dt;
      if (!this.calm && !fl.off) fl.off = fl.t;
      const T = 0.45 + fl.n * (TOSS + 0.2),
        u = fl.t - 0.45,
        n = floor(u / (TOSS + 0.2)),
        q = (u - n * (TOSS + 0.2)) / TOSS;
      this.flipWant = fl.off || fl.t > T + 0.1 ? 0 : 1;
      if (u > 0 && n < fl.n && q < 1) {
        a.tossH = 4 * q * (1 - q) * (0.22 + 0.06 * n);
        /* the hand dips, throws, and gives a little when the ball comes back */
        this.flipY = q < 0.14 ? 0.05 * sin((q / 0.14) * PI) : q > 0.88 ? -0.045 * sin(((q - 0.88) / 0.12) * PI) : 0;
      } else if (u > -0.12 && n < fl.n) this.flipY = -0.04 * sin(clamp((u < 0 ? u + 0.12 : q - 1) * 5) * PI);
      if ((fl.off || fl.t > T + 0.6) && this.flipW < 0.01) this.flip = null;
    } else this.flipWant = 0;
    this.flipW = damp(this.flipW || 0, this.flipWant, 8, dt);
    if (this.grab1) {
      const g = this.grab1;
      g.t += max(dt, 1 / 110);
      g.at = this.local(g.p);
      g.w = smooth(0, 0.06, g.t) * (1 - smooth(0.16, 0.42, g.t));
      if (g.t > 0.42) this.grab1 = null;
    }
    // fingers: open to catch, closed round a ball, loose otherwise
    const thr = this.shot?.kind === 'throw' && this.shot.f > this.shot.c.out;
    this.cL = lerp(lerp(0.38, 0, max(this.rdW, e * this.two)), 0.75, hug);
    this.cR = thr ? 0.05 : a.hold && !M ? 0.5 : lerp(0.35, -0.05, max(this.rdW, e));
    if (this.grab1 && !M) this.cR = this.cL = this.grab1.t < 0.13 ? -0.05 : 0.7; /* and close on air */
    for (const s of ['R', 'L']) {
      const i = ARM[s],
        side = s === 'L' ? 1 : -1,
        k = s === 'R' ? kR : kL;
      let t = [...X[i + 2]],
        w = 0,
        pole = [side * 0.6, -0.8, -0.35],
        pal = null,
        palW = 0;
      if (this.rdW > 0.01) {
        const b = sin(a.t * 11 + side) * 0.012;
        t = mix3(t, [side * 0.2 + sin(a.t * 2.9) * 0.02, 1.12 + b - (s === 'L' ? 0.03 : 0), 0.33], this.rdW * 0.85);
        w = this.rdW;
        pal = [
          [-side * 0.12, 0.42, 0.9],
          [-side * 0.35, 0.25, 0.9],
        ];
        palW = this.rdW * 0.85;
      }
      const share = M0 ? (s === M0.hand ? 1 : this.two * 0.95) : s === 'R' ? 1 : this.two * 0.95,
        exact = M0 && s === M0.hand ? smooth(0.5, 1, e) * (M ? 1 : 0.9) : 0;
      if (e > 0.005 && this.goal && share > 0.01) {
        const g = this.goal,
          low = g[1] < 1.05,
          at = [g[0] + side * (s === 'L' ? 0.075 : this.two * 0.03), g[1] - (low ? -0.02 : 0.05), g[2] - 0.07],
          u = e * share;
        /* swing round from the shoulder rather than straight through the chest */
        t = mix3(t, at, u);
        t[2] += sin(PI * u) * 0.07;
        w = max(w, u);
        /* never in line with the arm, or the elbow would flip over */
        pole = mix3(pole, [side * 0.6, low ? -0.35 : -0.65, low ? -0.6 : -0.3], u);
        const v = this.ballV ? unit(this.ballV) : [0, -0.3, -1],
          palm = unit([-v[0] * 0.6 - side * 0.12, max(-0.2, -v[1]) * 0.6 + (low ? 0.5 : 0.05), -v[2] * 0.8 + 0.35]);
        pal = [low ? [-side * 0.25, -0.55, 0.75] : [-side * 0.1, 0.85, 0.35], palm];
        palW = max(palW, u);
      }
      if (hug > 0.003) {
        /* the hand that caught it gives and brings it in; the other one comes to meet it */
        const h = this.took,
          own = s === h.hand || h.two,
          q = gr,
          give = 1 - exp(-q / 0.055),
          home = smooth(0.1, 0.42, q),
          hw = own ? hug : hug * smooth(0.06, 0.26, q),
          sl = this.slideNow();
        let at = add(add(h[s], sub(sl, h.sl)), h.v, give * h.far);
        at = mix3(at, add([-0.09 + side * 0.055, 1.08, 0.27], sl), home);
        at[0] += side * (s === 'L' ? 0.07 : 0.01) * home;
        at[2] = max(at[2], lerp(h[s][2], 0.17, home));
        t = mix3(t, at, hw);
        w = max(w, hw);
        pole = mix3(pole, [side * 0.8, -0.6, -0.3], hw);
        pal = [
          [-side * 0.45, 0.25, 0.85],
          [-side * 0.5, 0.35, 0.75],
        ];
        palW = max(palW, hw * 0.9);
      }
      if (s === 'R' && this.flipW > 0.004) {
        t = mix3(t, [-0.2, 1.1 + this.flipY, 0.3], this.flipW);
        t[2] += sin(PI * this.flipW) * 0.05;
        w = max(w, this.flipW);
        pal = [
          [0.1, 0.05, 1],
          [0.1, 1, 0],
        ];
        palW = max(palW, this.flipW);
      }
      if (this.press > 0.01) {
        /* up against a wall: both palms on it, shoulders behind them */
        t = mix3(t, [side * 0.21, 1.3 + (s === 'L' ? 0.05 : -0.02), max(0.2, this.wall - 0.03)], this.press);
        w = max(w, this.press);
        pole = mix3(pole, [side * 0.9, -0.7, -0.4], this.press);
        pal = [
          [-side * 0.1, 0.95, 0.25],
          [0, 0.1, 1],
        ];
        palW = max(palW, this.press);
      }
      if (this.keen > 0.01) {
        const q = this.keen * 0.7;
        t = mix3(t, [side * 0.2, 1.12 + sin(a.t * 9 + a.home0 * 5) * 0.02 + 0.1, 0.31], q);
        w = max(w, q);
        pal = [
          [-side * 0.5, 0.6, 0.6],
          [-side * 0.9, -0.2, 0.2],
        ];
        palW = max(palW, q);
      }
      if (this.grab1) {
        /* pressed, and nothing to catch yet, or any more: the hands go for it all the same */
        const g = this.grab1,
          k = g.w * (s === 'R' ? 1 : 0.7) * (1 - e * share),
          sh = X[i],
          d = sub(g.at, sh),
          l = len(d) || 1,
          r = min(l, 0.5);
        if (k > 0.004) {
          t = mix3(t, [sh[0] + (d[0] / l) * r, sh[1] + (d[1] / l) * r, max(sh[2] + (d[2] / l) * r, 0.12)], k);
          w = max(w, k);
          palW = max(palW, k * 0.8);
          pal ||= [
            [-side * 0.1, 0.7, 0.6],
            [-side * 0.2, 0.1, 0.9],
          ];
        }
      }
      if (this.groan) {
        const g = this.groanHand(s, side);
        if (g) {
          t = mix3(t, g.at, g.w);
          t[2] += sin(PI * g.w) * 0.1;
          w = max(w, g.w);
          pole = mix3(pole, g.pole, g.w);
          pal = g.pal;
          palW = max(palW, g.w * 0.9);
        }
      }
      if (this.jobLast && this.jobW > 0.004) {
        const J = this.jobLast,
          to = J[s];
        if (to) {
          this.jobAt ||= {};
          const g = this.local([to.x, to.y, to.z]);
          this.jobAt[s] = this.jobAt[s] ? mix3(this.jobAt[s], g, 1 - exp(-30 * dt)) : g;
          t = mix3(t, this.jobAt[s], this.jobW);
          w = max(w, this.jobW);
          pole = mix3(pole, [side * 0.9, 0.1, -0.5], this.jobW);
          pal = J.palm || [
            [0, -0.3, 1],
            [0, -1, -0.2],
          ];
          palW = max(palW, this.jobW);
        }
      }
      const kick = len(k);
      if (kick > 0.004) t = add(t, k, 1 - exact);
      w = max(w, clamp(kick * 20));
      if (w > 0.004) {
        /* the shoulder joins in: up when reaching up, forward when reaching forward */
        const c = i - 1,
          up = smooth(1.25, 1.85, t[1]) * 0.42 * w,
          fw = clamp((t[2] - 0.15) * 0.5, -0.15, 0.28) * w,
          r = euler(0, -side * fw, side * up);
        mul(W, c * 4, r, 0, W, c * 4);
        for (let n = 0; n < 3; n++) mul(W, (i + n) * 4, r, 0, W, (i + n) * 4);
        for (let n = 0; n < 3; n++) {
          const p = i + n - 1,
            o = turn(W, p * 4, this.off[i + n]);
          X[i + n] = add(X[p], o);
        }
      }
      const h0 = this['h_' + s];
      for (let n = 0; n < (exact > 0 ? 4 : 1); n++) {
        if (w > 0.004) this.limb(i, t, pole, w * 0.75, exact > 0 ? 0.997 : 0.985);
        /* the hand goes round with the forearm; then the palm turns to meet the ball, no further than a wrist can */
        mul(W, (i + 2) * 4, W, (i + 1) * 4, this.now, (i + 2) * 4);
        if (pal && palW > 0.004) {
          const f = unit(pal[0]),
            K = a.pal[s],
            q = qmul(basis(f, pal[1]), [K.inv.x, K.inv.y, K.inv.z, K.inv.w]),
            l = limit(qmul(inv(W, (i + 1) * 4), q), 1.25),
            m = [...this.now.slice((i + 2) * 4, (i + 2) * 4 + 4)];
          slerpTo(m, 0, l, smooth(0, 1, palW));
          this['p' + s] = m;
        } else this['p' + s] = this.now.slice((i + 2) * 4, (i + 2) * 4 + 4);
        /* a wrist rolls over in about a tenth of a second, not in one frame */
        const h1 = this['p' + s];
        if (h0) {
          const g = qmul(inv(h0), h1),
            an = 2 * Math.acos(min(1, abs(g[3]))),
            mx = (this.shot?.kind === 'throw' ? 60 : M0 ? 32 : 17) * dt;
          if (an > mx) {
            const m = [...h0];
            slerpTo(m, 0, h1, mx / an);
            this['p' + s] = m;
          }
        }
        mul(W, (i + 2) * 4, W, (i + 1) * 4, this['p' + s], 0);
        if (!exact) break;
        /* it is the palm that has to be at the ball, not the wrist */
        t = add(t, sub(M ? this.meetAt() : this.goal, this.palmAt(s)), exact);
      }
      /* keep hands, palms, forearms and elbows out of nearby walls — sphere-ray from cleared shoulder stops thin-wall crossing */
      if (a.nearAt && !(this.jobW > 0.2)) {
        const hr = M ? 0.08 : 0.11,
          pr = M ? 0.05 : 0.08,
          er = 0.1;
        const sh = this.world(X[i]);
        let fixPole = [...pole];
        for (let pass = 0; pass < 3; pass++) {
          let fixW = this.world(X[i + 2]),
            needFix = false;
          if (a.rayAt) {
            const dx = fixW[0] - sh[0],
              dy = fixW[1] - sh[1],
              dz = fixW[2] - sh[2],
              dl = hypot(dx, dy, dz);
            if (dl > 0.02) {
              const hit = a.rayAt(sh[0], sh[1], sh[2], dx / dl, dy / dl, dz / dl, dl, hr);
              if (hit < dl) {
                const k = max(0.05, hit) / dl;
                fixW = [sh[0] + dx * k, sh[1] + dy * k, sh[2] + dz * k];
                needFix = true;
              }
            }
            const ew = this.world(X[i + 1]),
              edx = ew[0] - sh[0],
              edy = ew[1] - sh[1],
              edz = ew[2] - sh[2],
              edl = hypot(edx, edy, edz);
            if (edl > 0.02) {
              const ehit = a.rayAt(sh[0], sh[1], sh[2], edx / edl, edy / edl, edz / edl, edl, er);
              if (ehit < edl) {
                const ex = sh[0] + (edx / edl) * ehit,
                  ey = sh[1] + (edy / edl) * ehit,
                  ez = sh[2] + (edz / edl) * ehit,
                  en = a.nearAt(ex, ey, ez);
                const el = hypot(en.nx, en.nz) || 1,
                  nx = en.nx / el,
                  nz = en.nz / el;
                fixPole = [(nx * this.C - nz * this.S) * 1.8, -0.35, (nx * this.S + nz * this.C) * 1.8];
                fixW[0] += nx * 0.06;
                fixW[2] += nz * 0.06;
                needFix = true;
              }
            }
          }
          const hn = a.nearAt(fixW[0], fixW[1], fixW[2]);
          if (!hn.m && hn.d < hr && abs(hn.ny) < 0.8) {
            const hl = hypot(hn.nx, hn.nz) || 1,
              push = hr - hn.d;
            fixW[0] += (hn.nx / hl) * push;
            fixW[2] += (hn.nz / hl) * push;
            needFix = true;
          }
          const pw = this.world(this.palmAt(s)),
            pn = a.nearAt(
              pw[0] + (fixW[0] - this.world(X[i + 2])[0]),
              pw[1],
              pw[2] + (fixW[2] - this.world(X[i + 2])[2]),
            );
          if (!pn.m && pn.d < pr && abs(pn.ny) < 0.8) {
            const pl = hypot(pn.nx, pn.nz) || 1,
              push = pr - pn.d;
            fixW[0] += (pn.nx / pl) * push;
            fixW[2] += (pn.nz / pl) * push;
            needFix = true;
          }
          const ew = this.world(X[i + 1]),
            en = a.nearAt(ew[0], ew[1], ew[2]);
          if (!en.m && en.d < er && abs(en.ny) < 0.8) {
            const el = hypot(en.nx, en.nz) || 1,
              nx = en.nx / el,
              nz = en.nz / el;
            fixPole = [(nx * this.C - nz * this.S) * 1.8, -0.35, (nx * this.S + nz * this.C) * 1.8];
            fixW[0] += nx * (er - en.d) * 0.65;
            fixW[2] += nz * (er - en.d) * 0.65;
            needFix = true;
          }
          if (!needFix) break;
          this.limb(i, this.local(fixW), fixPole, 0.95, 0.985);
          mul(W, (i + 2) * 4, W, (i + 1) * 4, this['p' + s], 0);
        }
      }
      this['h_' + s] = this['p' + s];
    }
    this.near2 = gr > 0.2 && gr < 2 && len(sub(this.palmAt('L'), this.palmAt('R'))) < 0.17;
  }
  /** the button: hands, shoulders and knees go at once. Whether anything is caught comes later */
  snatch(p) {
    if (this.a.pk) return;
    this.grab1 = { t: 0, w: 0, p: [p.x, p.y, p.z], at: this.local([p.x, p.y, p.z]) };
    this.a.sp.body.kick([0, -0.75, 0.25, 0.35, 0, 0, 0.7, 0, 0]);
  }
  /** the ball has just met the hand: v is how it was moving, in the world */
  caught(v) {
    const l = [v.x * this.C - v.z * this.S, v.y, v.x * this.S + v.z * this.C],
      sp = len(l),
      M = this.a.meet;
    this.took = {
      R: [...this.X[HANDR]],
      L: [...this.X[HANDL]],
      sl: this.slideNow(),
      hand: M?.hand || 'R',
      v: sp > 0.1 ? unit(l) : [0, -1, 0],
      far: clamp(0.05 + sp * 0.02, 0.06, 0.23),
      two: this.two > 0.4,
    };
    this.a.holdL = this.took.hand === 'L' ? 1 : 0;
    this.ballV = null;
  }
  /** where the hands go while groaning */
  groanHand(s, side) {
    const g = this.groan,
      u = g.t / g.D,
      id = this.a.id,
      X = this.X,
      w = smooth(0, 1, key(g.G.hand, u)) * g.w,
      full = this.a.hold && s === 'R' /* there is a ball in it */,
      head = (x, y, z) => add(X[HEAD], turn(this.W, HEAD * 4, [x, y, z]));
    if (w < 0.004) return null;
    if (id === 'you') {
      if (full) return null;
      return {
        w,
        at: head(side * 0.15, 0.13, 0.03),
        pole: [side, 0.05, 0.25],
        pal: [
          [-side * 0.45, 0.75, -0.45],
          [-side * 0.9, -0.3, 0],
        ],
      };
    }
    if (id === 'teo') {
      const k = smooth(0.14, 0.34, u),
        i = LEG[s] + 1;
      return {
        w,
        at: mix3([side * 0.42, 1.72, 0.18], add(X[i], [side * 0.02, 0.13, 0.1]), k),
        pole: mix3([side, -0.4, -0.2], [side * 0.9, 0.35, -0.3], k),
        pal: [
          mix3([side * 0.2, 0.9, 0.2], [-side * 0.3, -0.75, 0.5], k),
          mix3([-side * 0.3, 0.1, 0.9], [0, -0.5, -0.8], k),
        ],
      };
    }
    if (s === 'R') {
      if (full) return null;
      return {
        w: w * 0.9,
        at: add(X[HIPS], [side * 0.21, 0.09, 0.03]),
        pole: [side, -0.1, -0.7],
        pal: [
          [-side * 0.5, -0.5, 0.7],
          [-side * 0.9, 0, -0.2],
        ],
      };
    }
    const k = smooth(0.66, 0.84, u);
    return {
      w,
      at: mix3(head(0.05, -0.02, 0.19), [side * 0.42, 1.08, 0.36], k),
      pole: [side * 0.9, -0.7, 0.1],
      pal: [mix3([-side * 0.55, 0.8, 0], [side * 0.6, -0.1, 0.8], k), mix3([0, 0, -1], [0, 0.9, -0.2], k)],
    };
  }
  palmAt(s) {
    const K = this.a.pal[s],
      i = ARM[s] + 2;
    return add(
      this.X[i],
      turn(this.W, i * 4, [
        K.F.x * 0.088 + K.N.x * 0.046,
        K.F.y * 0.088 + K.N.y * 0.046,
        K.F.z * 0.088 + K.N.z * 0.046,
      ]),
    );
  }
  // ---------- meeting a ball further away than an arm is long ----------
  /** the meeting point as it will lie in front of the body once both get there */
  meetAt() {
    const M = this.a.meet || this.soon,
      p = this.local(M.to);
    if (!this.a.meet) {
      /* a hand's breadth on this side of it */
      const q = this.X[ARM[M.hand]],
        d = sub(q, p),
        l = len(d) || 1;
      for (let c = 0; c < 3; c++) p[c] += (d[c] / l) * min(0.07, l);
    }
    return [
      p[0] - (this.a.vel.x * this.C - this.a.vel.z * this.S) * M.left,
      p[1] - (this.a.pos.y > this.gy + 0.05 ? M.vy * M.left - 6.25 * M.left * M.left : 0),
      p[2] - (this.a.vel.x * this.S + this.a.vel.z * this.C) * M.left,
    ];
  }
  slideNow() {
    const s = this.slide;
    return [s[0] * this.C - s[2] * this.S, s[1], s[0] * this.S + s[2] * this.C];
  }
  /**
   * path: where the ball will be, every dt. Picks the moment and the hand: soon, near the body, in front of it,
   * and no sooner than arms and legs can be there. y0: how high it was when the button went down; bounce: when it hits something.
   * A ball that can be had now is taken now: it isn't left to bounce first, or met much higher or lower. quick: a fumble, the sooner the better
   */
  whereToMeet(path, dt, vy, { y0, bounce = 0, quick = false } = {}) {
    const a = this.a,
      X = this.X,
      v = a.vel,
      air = a.pos.y > (this.gy ?? 0) + 0.05,
      turned = angleDiff(a.face, a.heading ?? a.yaw);
    const keep = this.soon?.hand,
      P = { R: this.palmAt('R'), L: this.palmAt('L') },
      /* hands already on it stay on it */
      near = this.reachW > 0.5 ? 0.6 : 0.15;
    let best = null;
    for (let i = min(3, path.length - 1); i < path.length; i += 2) {
      const t = i * dt,
        q = path[i],
        up = air ? vy * t - 6.25 * t * t : 0,
        b = this.local([q[0] - v.x * t, q[1] - up, q[2] - v.z * t]),
        /* the body goes on turning to the ball meanwhile */
        an = turned * (1 - exp(-15 * t)),
        x = b[0] * cos(an) - b[2] * sin(an),
        z = b[0] * sin(an) + b[2] * cos(an),
        y = b[1],
        r = hypot(x, z);
      for (const s of ['R', 'L']) {
        const side = s === 'L' ? 1 : -1,
          sh = [side * 0.17 + clamp(x * 0.2, -0.1, 0.1), y < 1 ? lerp(0.95, 1.36, clamp(y)) : 1.4, 0.06],
          d = sub([x, y, z], sh),
          l = len(d),
          over = max(0, l - 0.56),
          flat = (over * hypot(d[0], d[2])) / (l || 1),
          tall = (over * abs(d[1])) / (l || 1),
          go = len(sub([x, y, z], P[s])),
          cost =
            t * 2 +
            max(0, t - 0.15) * 2.5 +
            (quick ? max(0, t - 0.13) * 25 : 0) +
            (y0 === undefined ? 0 : max(0, abs(q[1] - y0) - 0.35) * 3.5) +
            (bounce && i >= bounce ? 2 : 0) +
            flat * 0.9 +
            tall * 2 +
            go * near +
            max(0, go - 8 * t) * 6 +
            max(0, flat - 0.02 - 3 * t) * 7 +
            max(0, tall - 0.02 - 2.2 * t) * 7 +
            max(0, 0.26 - r) * (y < 1.75 ? 2.5 : 0.3) +
            max(0, -z) * 0.35 +
            max(0, 0.6 - y) * 0.4 +
            (s === 'L' ? 0.05 : 0) -
            (s === keep ? 0.15 : 0) +
            max(0, -side * x - 0.12) * 0.9;
        if (!best || cost < best.cost) best = { cost, i, t, hand: s, flat, tall, x, y, z, d };
      }
    }
    const q = path[best.i],
      l = hypot(best.d[0], best.d[2]) || 1,
      c = cos(a.face),
      n = sin(a.face),
      dx = (best.d[0] / l) * (best.flat + 0.1),
      dz = (best.d[2] / l) * (best.flat + 0.1);
    return {
      to: [q[0], q[1], q[2]],
      v: [q[3], q[4], q[5]],
      t: best.t,
      left: best.t,
      flat: best.flat,
      tall: best.tall,
      hand: best.hand,
      two: abs(best.x) < 0.3 && best.y < 1.6 && best.z > 0.1 && best.flat < 0.2,
      vy,
      dir: [dx * c + dz * n, -dx * n + dz * c],
    };
  }
  /** the same question before the button is pressed, answered every frame from the ball's speed alone */
  lookAhead() {
    const a = this.a,
      p = a.reach,
      v = a.reachV;
    if (a.meet || !p) return (this.soon = a.meet ? this.soon : null);
    if (!v) return (this.soon = null);
    const path = (this.path ||= Array.from({ length: 52 }, () => [0, 0, 0, 0, 0, 0]));
    path.forEach((q, i) => {
      const t = i / 120;
      q[0] = p.x + v.x * t;
      q[1] = max(this.gy + 0.04, p.y + v.y * t - 4.9 * t * t);
      q[2] = p.z + v.z * t;
      q[3] = v.x;
      q[4] = v.y - 9.8 * t;
      q[5] = v.z;
    });
    this.soon = this.whereToMeet(path, 1 / 120, this.vyNow || 0, {
      bounce: max(
        0,
        path.findIndex((q) => q[1] <= this.gy + 0.041),
      ),
    });
  }
  /** the game starts and stops people in a tenth of a second. Their weight takes longer: it is carried on, and comes back over the feet */
  weigh(dt, ctx) {
    const v = this.a.vel,
      w = this.vWas,
      m = this.mass,
      V = this.massV,
      dx = v.x - w[0],
      dz = v.z - w[1],
      k =
        this.fresh || ctx.air || this.a.spinT > 0 || this.who.kid === false
          ? 0
          : 0.5 * min(1, 5 / (hypot(dx, dz) || 1));
    w[0] = v.x;
    w[1] = v.z;
    V[0] -= dx * k;
    V[1] -= dz * k;
    for (let n = 0; n < 2; n++)
      for (let c = 0; c < 2; c++) {
        V[c] += (-90 * m[c] - 11 * V[c]) * dt * 0.5;
        m[c] += V[c] * dt * 0.5;
      }
    const l = hypot(m[0], m[1]);
    if (l > 0.2) (m[0] *= 0.2 / l), (m[1] *= 0.2 / l);
    /* never let braking/stopping momentum carry the drawn torso into a wall */
    const a = this.a;
    if (a.nearAt && hypot(m[0], m[1]) > 0.005) {
      const wn = a.nearAt(a.pos.x + m[0], a.pos.y + 1.15, a.pos.z + m[1]);
      if (!wn.m && wn.d < 0.27 && abs(wn.ny) < 0.72) {
        const nl = hypot(wn.nx, wn.nz) || 1,
          nx = wn.nx / nl,
          nz = wn.nz / nl,
          push = 0.27 - wn.d;
        m[0] += nx * push;
        m[1] += nz * push;
        const into = V[0] * nx + V[1] * nz;
        if (into < 0) (V[0] -= nx * into), (V[1] -= nz * into);
      }
    }
    /* the same in the body's own directions */
    this.heft = [m[0] * this.C - m[1] * this.S, m[0] * this.S + m[1] * this.C];
  }
  /** lunge, squat or hop by whatever the arm can't cover, so that it all ends when the ball is there */
  shiftBody(dt, ctx) {
    const a = this.a,
      M = a.meet || this.soon,
      s = this.slide,
      v = this.slideV;
    if (M) {
      const left = a.meet ? M.left : max(M.left, 0.045),
        w = a.meet ? 1 : this.reachW;
      const at = this.meetAt(),
        /* the legs may pull the hips down again after this: count on it */
        sh = add(this.X[ARM[M.hand]], [0, a.meet && s[1] < 0.05 ? -this.drop : 0, 0]),
        d = sub(at, sh),
        l = len(d),
        over = max(0, l - (!a.meet ? 0.44 : left > 0.03 ? 0.56 : 0.61)) * w,
        o = l > 0 ? [(d[0] / l) * over, (d[1] / l) * over, (d[2] / l) * over] : [0, 0, 0],
        want = [s[0] + o[0] * this.C + o[2] * this.S, s[1] + o[1], s[2] - o[0] * this.S + o[2] * this.C],
        far = hypot(want[0], want[2]),
        /* before the button a runner only leans that way: further, and the legs couldn't reach the ground */
        fast = this.moving && hypot(a.vel.x, a.vel.z) > 2.5,
        most = a.meet ? min(1.05, M.room) : fast ? 0.33 : 0.42;
      if (far > most) (want[0] *= most / far), (want[2] *= most / far);
      want[1] = clamp(want[1], a.meet ? -0.2 : -0.09, a.meet ? 0.75 : fast ? 0.04 : 0.11);
      const k = min(1, dt / (left + dt)),
        f = 1 - exp(-45 * dt);
      for (let c = 0; c < 3; c++) {
        const need = ((want[c] - s[c]) * k) / dt;
        v[c] += (clamp(need, -6.5, 6.5) - v[c]) * (left < 0.05 ? 1 : f);
        s[c] += v[c] * dt;
      }
      this.lunge = 1;
    } else if (this.lunge) {
      /* the body carries on a little, then stands up again; its place in the game comes after it (catchUp) */
      for (let c = 0; c < 3; c++) {
        const w = c === 1 ? 9 : a.grab < 1 ? 0 : 7;
        v[c] += (-s[c] * w * w - v[c] * (c === 1 ? 15 : 9)) * min(dt, 0.02);
        s[c] += v[c] * dt;
      }
      if (hypot(...s) < 0.004 && hypot(...v) < 0.03) {
        s.fill(0);
        v.fill(0);
        this.lunge = 0;
      }
    }
    if (!this.lunge) return;
    /* keep catch lunges, pre-catch reaches, and post-catch follow-through outside walls and below ceilings */
    if (a.nearAt) {
      for (let it = 0; it < 2; it++)
        for (const h of [0.95, 1.38]) {
          const wn = a.nearAt(a.pos.x + s[0], a.pos.y + h + s[1], a.pos.z + s[2]);
          if (!wn.m && wn.d < 0.27 && abs(wn.ny) < 0.72) {
            const nl = hypot(wn.nx, wn.nz) || 1,
              nx = wn.nx / nl,
              nz = wn.nz / nl,
              push = 0.27 - wn.d;
            s[0] += nx * push;
            s[2] += nz * push;
            const into = v[0] * nx + v[2] * nz;
            if (into < 0) (v[0] -= nx * into), (v[2] -= nz * into);
          }
        }
      if (s[1] > 0.02) {
        const cn = a.nearAt(a.pos.x + s[0], a.pos.y + 1.65 + s[1], a.pos.z + s[2]);
        if (!cn.m && cn.d < 0.16 && cn.ny < -0.45) {
          s[1] = max(0, s[1] - (0.16 - cn.d));
          if (v[1] > 0) v[1] = 0;
        }
      }
    }
    const q = this.slideNow();
    for (let c = 0; c < 3; c++) this.now[NB * 4 + c] += q[c];
    for (let k = 0; k < NB; k++) this.X[k] = add(this.X[k], q);
  }
  /** push the drawn torso, head, and shoulders cleanly out of walls before legs/arms solve (stops throw/catch/lean clipping) */
  keepBodyOut() {
    const a = this.a;
    if (!a.nearAt) return;
    const checks = [
      [HIPS, 0.23],
      [CHEST, 0.24],
      [HEAD, 0.2],
      [ARML, 0.18],
      [ARMR, 0.18],
    ];
    let totX = 0,
      totZ = 0;
    /* first stop any bone from crossing a thin wall's centerline by raycasting from cleared a.pos */
    if (a.rayAt) {
      for (const [k, rad] of checks) {
        const w = this.world(this.X[k]),
          dx = w[0] + totX - a.pos.x,
          dz = w[2] + totZ - a.pos.z,
          dl = hypot(dx, dz);
        if (dl > 0.02) {
          const hit = a.rayAt(a.pos.x, w[1], a.pos.z, dx / dl, 0, dz / dl, dl, rad);
          if (hit < dl) {
            const back = dl - max(0, hit);
            totX -= (dx / dl) * back;
            totZ -= (dz / dl) * back;
          }
        }
      }
    }
    for (let it = 0; it < 4; it++) {
      let px = 0,
        pz = 0,
        best = 0;
      for (const [k, rad] of checks) {
        const w = this.world(this.X[k]),
          n = a.nearAt(w[0] + totX, w[1], w[2] + totZ);
        if (!n.m && n.d < rad && abs(n.ny) < 0.72) {
          const push = rad - n.d;
          if (push > best) {
            const nl = hypot(n.nx, n.nz) || 1;
            best = push;
            px = (n.nx / nl) * push;
            pz = (n.nz / nl) * push;
          }
        }
      }
      if (best < 0.002) break;
      totX += px;
      totZ += pz;
    }
    const tl = hypot(totX, totZ);
    if (tl < 0.002) return;
    const cap = min(tl, 0.78) / tl;
    totX *= cap;
    totZ *= cap;
    const q = [totX * this.C - totZ * this.S, 0, totX * this.S + totZ * this.C];
    this.now[NB * 4] += q[0];
    this.now[NB * 4 + 2] += q[2];
    for (let k = 0; k < NB; k++) this.X[k] = add(this.X[k], q);
  }
  /** how much the game should move the person this frame, so the lunge isn't taken back */
  catchUp(dt) {
    if (!this.lunge || this.a.meet || this.soon || !(this.a.grab < 1)) return null;
    const s = this.slide,
      k = 1 - exp(-7 * dt),
      o = [s[0] * k, s[2] * k];
    s[0] -= o[0];
    s[2] -= o[1];
    return o;
  }
  // ---------- give it to the skeleton ----------
  write(dt) {
    const B = this.a.B,
      W = this.W,
      N = this.now,
      l = [0, 0, 0, 1];
    for (let k = 0; k < NB; k++) {
      const p = this.par[k];
      if (p < 0) B[NAMES[k]].quaternion.set(W[0], W[1], W[2], W[3]);
      else {
        mul(l, 0, inv(W, p * 4), 0, W, k * 4);
        /* a last safety net: whatever went on above, no joint turns faster than a joint can */
        const o = (this.out ||= new Float64Array(NB * 4)),
          c = abs(o[k * 4] * l[0] + o[k * 4 + 1] * l[1] + o[k * 4 + 2] * l[2] + o[k * 4 + 3] * l[3]),
          an = 2 * Math.acos(min(1, c)),
          mx =
            (this.shot?.kind === 'throw' || (k > HEAD && k < LEG.L && (this.a.meet || this.soon))
              ? this.a.meet && k > HEAD
                ? 64
                : 48
              : k < LEG.L
                ? this.a.meet
                  ? 32
                  : 24
                : 32) * dt;
        if (this.net && an > mx) {
          const q = [o[k * 4], o[k * 4 + 1], o[k * 4 + 2], o[k * 4 + 3]];
          slerpTo(q, 0, l, mx / an);
          for (let c = 0; c < 4; c++) l[c] = q[c];
        }
        for (let c = 0; c < 4; c++) o[k * 4 + c] = l[c];
        B[NAMES[k]].quaternion.set(l[0], l[1], l[2], l[3]).normalize();
      }
    }
    B.hips.position.set(N[NB * 4], N[NB * 4 + 1], N[NB * 4 + 2]);
    this.net = true;
  }
}
/** part of a turn */
const slerpId = (q, t) => {
  const o = [0, 0, 0, 1];
  slerpTo(o, 0, q, t);
  return o;
};
const NAMES = [
  'hips',
  'spine',
  'chest',
  'neck',
  'head',
  'clavL',
  'armL',
  'foreL',
  'handL',
  'clavR',
  'armR',
  'foreR',
  'handR',
  'legL',
  'shinL',
  'footL',
  'toeL',
  'legR',
  'shinR',
  'footR',
  'toeR',
];
