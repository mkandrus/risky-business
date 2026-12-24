// How people get about on two feet, as numbers: a walk, a jog, a run and a sprint, and everything in between by speed.
//
// One stride is phase 0..1. The left foot lands at 0, the right at 0.5. Phase is driven by the distance covered, never by the clock,
// so feet cannot skate. What each foot does on the ground follows from that; only its way through the air is drawn here.
import { C, NC, STAND } from './pose.js';
import { TAU, clamp, lerp } from './math.js';
/*
  stride   metres in a full stride (two steps)
  duty     part of the stride a foot spends on the ground
  lead     how far ahead of the hips it lands, metres (ball of the foot)
  wide     how far from the middle line, metres
  land     angle of the foot as it lands (minus: heel first), off: when the heel starts to leave (part of the stance), peel: its angle
           when the toes leave
  swing    the way through the air: [part of the swing, metres ahead of the hips, height, angle of the foot]. The ends come from above
*/
const GAITS = [
  {
    at: 1.35,
    stride: 1.26,
    duty: 0.6,
    lead: 0.41,
    wide: 0.062,
    land: -19,
    off: 0.46,
    peel: 64,
    swing: [
      [0.22, -0.27, 0.075, 62],
      [0.46, 0.02, 0.05, 24],
      [0.7, 0.36, 0.06, -8],
      [0.88, 0.505, 0.035, -20],
    ],
  },
  {
    at: 3,
    stride: 2.1,
    duty: 0.345,
    lead: 0.395,
    wide: 0.05,
    land: -8,
    off: 0.36,
    peel: 56,
    swing: [
      [0.22, -0.5, 0.2, 82],
      [0.46, -0.12, 0.23, 58],
      [0.7, 0.31, 0.16, 12],
      [0.88, 0.47, 0.07, -8],
    ],
  },
  {
    at: 6.2,
    stride: 3.62,
    duty: 0.205,
    lead: 0.41,
    wide: 0.04,
    land: -2,
    off: 0.3,
    peel: 60,
    swing: [
      [0.2, -0.53, 0.295, 87],
      [0.44, -0.15, 0.36, 72],
      [0.68, 0.36, 0.32, 26],
      [0.87, 0.54, 0.13, -2],
    ],
  },
  {
    at: 9.5,
    stride: 4.5,
    duty: 0.165,
    lead: 0.4,
    wide: 0.03,
    land: 5,
    off: 0.12,
    peel: 64,
    swing: [
      [0.2, -0.55, 0.37, 97],
      [0.43, -0.12, 0.465, 84],
      [0.67, 0.4, 0.43, 34],
      [0.87, 0.55, 0.17, 4],
    ],
  },
];
const NUM = ['stride', 'duty', 'lead', 'wide', 'land', 'off', 'peel'];
/** the gait for a speed, blended into o. Allocates once */
export function gaitAt(o, v) {
  o.leap ||= leap;
  o.raise ||= raise;
  o.swing ||= Array.from({ length: 6 }, () => new Float64Array(4));
  o.slope ||= Array.from({ length: 6 }, () => new Float64Array(4));
  let i = 0;
  while (i < GAITS.length - 2 && v > GAITS[i + 1].at) i++;
  const a = GAITS[i],
    b = GAITS[i + 1],
    k = clamp((v - a.at) / (b.at - a.at)),
    slow = v < a.at && i === 0 ? clamp(v / a.at) : 1, // a stroll is a walk with smaller steps
    q = lerp(0.36, 1, slow);
  for (const n of NUM) o[n] = lerp(a[n], b[n], k);
  o.stride *= q;
  o.lead *= q;
  o.land *= q;
  o.peel *= lerp(0.6, 1, slow);
  o.duty = lerp(0.68, o.duty, slow);
  o.wide = lerp(0.085, o.wide, slow);
  o.k = i + k; // 0 walk, 1 jog, 2 run, 3 sprint
  o.slow = slow;
  shape(o, a, b, k, q);
  return o;
}
/** k times the stride, all of it in the air: the foot stays on the ground for as many metres as before */
function leap(k) {
  const was = (1 - this.duty) * this.stride;
  this.duty /= k;
  this.stride *= k;
  const air = (1 - this.duty) * this.stride;
  for (const n of [0, 5]) this.slope[n][1] *= air / was;
}
/** feet carried k times as high */
function raise(k) {
  for (let n = 0; n < 6; n++) {
    this.swing[n][2] *= k;
    this.slope[n][2] *= k;
  }
}
function shape(o, a, b, k, q) {
  const S = o.swing,
    M = o.slope,
    back = o.lead - o.duty * o.stride,
    air = (1 - o.duty) * o.stride;
  S[0][0] = 0;
  S[0][1] = back;
  S[0][2] = 0;
  S[0][3] = o.peel;
  for (let n = 0; n < 4; n++)
    for (let c = 0; c < 4; c++) S[n + 1][c] = lerp(a.swing[n][c], b.swing[n][c], k) * (c === 1 || c === 2 ? q : 1);
  S[5][0] = 1;
  S[5][1] = o.lead;
  S[5][2] = 0;
  S[5][3] = o.land;
  for (let n = 1; n < 5; n++)
    for (let c = 1; c < 4; c++) {
      const h0 = S[n][0] - S[n - 1][0],
        h1 = S[n + 1][0] - S[n][0],
        d0 = (S[n][c] - S[n - 1][c]) / h0,
        d1 = (S[n + 1][c] - S[n][c]) / h1;
      M[n][c] = (d0 * h1 + d1 * h0) / (h0 + h1);
    }
  // leaving and landing the foot stands still on the ground, which seen from the hips is moving back at full speed
  M[0][1] = -air;
  M[5][1] = -air;
  M[0][2] = (S[1][2] / S[1][0]) * 0.55;
  M[5][2] = (-S[4][2] / (1 - S[4][0])) * 0.55;
  M[0][3] = ((S[1][3] - S[0][3]) / S[1][0]) * 1.5;
  M[5][3] = (S[5][3] - S[4][3]) / (1 - S[4][0]);
}
/** where a foot in the air is, u 0..1. out: [metres ahead of the hips, height, angle in degrees] */
export function swingAt(out, g, u) {
  const S = g.swing,
    M = g.slope;
  let n = 0;
  while (n < 4 && u > S[n + 1][0]) n++;
  const h = S[n + 1][0] - S[n][0],
    s = (u - S[n][0]) / h,
    s2 = s * s,
    s3 = s2 * s;
  for (let c = 1; c < 4; c++)
    out[c - 1] =
      S[n][c] * (2 * s3 - 3 * s2 + 1) +
      M[n][c] * h * (s3 - 2 * s2 + s) +
      S[n + 1][c] * (3 * s2 - 2 * s3) +
      M[n + 1][c] * h * (s3 - s2);
  return out;
}
/** angle of a foot on the ground, q 0..1 through its stance */
export function stanceAngle(g, q) {
  const down = 0.16;
  if (q < down) {
    const u = 1 - q / down;
    return g.land * u * u;
  }
  if (q < g.off) return 0;
  const u = (q - g.off) / (1 - g.off);
  return g.peel * u * u * (0.55 + 0.45 * u);
}
/*
  The body, per gait: [steady, size, when] for things that happen once a stride (left and right opposite), and twice-a-stride things
  marked 2. `when` is the phase at which the left side is at its most. Centimetres and degrees.
*/
const BODY = [
  {
    // walk: the body is a pendulum over a stiff leg, highest halfway through the stance
    up: [-2.0, 1.7, 0.31],
    side: [2.4, 0.3],
    hipTurn: [5.5, 0.5],
    drop: [3.6, 0.17],
    tilt: [2, 1.2, 0.05],
    bend: [1, 1, 0.12],
    ribs: [10.5, 0.53], // chest against hips
    ribLean: [3.6, 0.17],
    arm: [3, 21, 0.53],
    out: [10, 2],
    twist: [9, 5],
    elbow: [22, 13, 0.6],
    hand: [4, 9, 0.68],
    shrug: [0, 0],
    head: [0, 0.7, 0.35],
    curl: 0.42,
  },
  {
    // jog: a bouncing ball, lowest halfway through the stance
    up: [-5.2, 3.5, 0.42],
    side: [1.5, 0.2],
    hipTurn: [7, 0.49],
    drop: [4.2, 0.12],
    tilt: [5, 2, 0.12],
    bend: [4, 2.2, 0.16],
    ribs: [18, 0.51],
    ribLean: [3.6, 0.12],
    arm: [-8, 27, 0.52],
    out: [13, 3],
    twist: [20, 10],
    elbow: [82, 9, 0.56],
    hand: [4, 10, 0.64],
    shrug: [2, 2],
    head: [0, 1.6, 0.22],
    curl: 0.62,
  },
  {
    up: [-6.2, 3.7, 0.375],
    side: [1.1, 0.13],
    hipTurn: [10, 0.48],
    drop: [4.8, 0.09],
    tilt: [11, 2.4, 0.1],
    bend: [6, 2.4, 0.13],
    ribs: [27, 0.49],
    ribLean: [4, 0.09],
    arm: [-10, 47, 0.5],
    out: [13, 5],
    twist: [22, 14],
    elbow: [92, 16, 0.53],
    hand: [2, 12, 0.61],
    shrug: [4, 4],
    head: [0, 1.6, 0.18],
    curl: 0.7,
  },
  {
    up: [-6.6, 3.0, 0.36],
    side: [0.8, 0.1],
    hipTurn: [12, 0.47],
    drop: [5, 0.08],
    tilt: [13, 2.4, 0.08],
    bend: [7, 2, 0.1],
    ribs: [31, 0.48],
    ribLean: [4, 0.08],
    arm: [-6, 62, 0.49],
    out: [12, 6],
    twist: [18, 14],
    elbow: [92, 22, 0.52],
    hand: [0, 12, 0.59],
    shrug: [5, 5],
    head: [2, 1.2, 0.16],
    curl: 0.35,
  },
];
const at = (k, n, j) => {
  const i = Math.min(2, Math.floor(k));
  return lerp(BODY[i][n][j], BODY[i + 1][n][j], k - i);
};
const once = (ph, when) => Math.cos(TAU * (ph - when)),
  twice = (ph, when) => Math.cos(2 * TAU * (ph - when));
const { hips: H, chest: B, head: K } = C;
/** the whole body at phase ph of gait g, written into o. s: how somebody moves { bounce, sway, arms, twist } */
export function bodyAt(o, g, ph, s, size = 1) {
  const k = g.k,
    z = g.slow * size;
  o.set(STAND);
  o[H.up] = at(k, 'up', 0) * z + STAND[H.up] * (1 - z) + at(k, 'up', 1) * twice(ph, at(k, 'up', 2)) * z * s.bounce;
  o[H.left] = at(k, 'side', 0) * once(ph, at(k, 'side', 1)) * s.sway;
  // the hip goes forward with the leg that reaches: left leg out in front at 0, so the hips are turned to the right then
  o[H.turn] = at(k, 'hipTurn', 0) * once(ph, at(k, 'hipTurn', 1)) * z * s.twist;
  o[H.lean] = -at(k, 'drop', 0) * once(ph, at(k, 'drop', 1)) * z * s.sway;
  o[H.tilt] = at(k, 'tilt', 0) + at(k, 'tilt', 1) * twice(ph, at(k, 'tilt', 2)) * z;
  o[B.bend] = at(k, 'bend', 0) + at(k, 'bend', 1) * twice(ph, at(k, 'bend', 2)) * z;
  o[B.turn] = -at(k, 'ribs', 0) * once(ph, at(k, 'ribs', 1)) * z * s.twist;
  o[B.lean] = at(k, 'ribLean', 0) * once(ph, at(k, 'ribLean', 1)) * z * s.sway;
  o[K.down] = at(k, 'head', 0) + at(k, 'head', 1) * twice(ph, at(k, 'head', 2)) * z;
  o[K.tilt] = -0.35 * o[H.lean];
  o[K.turn] = 0;
  for (let n = 0; n < 2; n++) {
    const P = n ? C.R : C.L,
      f = ph + n * 0.5,
      sw = once(f, at(k, 'arm', 2)), // 1: this arm is furthest forward
      a = s.arms * z;
    o[P.fwd] = at(k, 'arm', 0) * z + at(k, 'arm', 1) * sw * a;
    o[P.out] = at(k, 'out', 0) - at(k, 'out', 1) * sw * a;
    o[P.twist] = at(k, 'twist', 0) + at(k, 'twist', 1) * sw * a;
    o[P.elbow] = at(k, 'elbow', 0) + at(k, 'elbow', 1) * once(f, at(k, 'elbow', 2)) * a;
    o[P.wrist] = at(k, 'hand', 0) - at(k, 'hand', 1) * once(f, at(k, 'hand', 2)) * a;
    o[P.shrug] = at(k, 'shrug', 0) - at(k, 'shrug', 1) * sw * a;
    o[P.push] = 7 * sw * a * Math.min(1, k * 0.6 + 0.3);
    o[P.palm] = 14 + 10 * Math.min(1, k);
    const c = lerp(
      BODY[Math.min(2, Math.floor(k))].curl,
      BODY[Math.min(2, Math.floor(k)) + 1].curl,
      k - Math.min(2, Math.floor(k)),
    );
    o[P.curl] = c;
    o[P.point] = c * 0.8;
    o[P.thumb] = c * 0.9;
  }
  return o;
}
export { NC };
