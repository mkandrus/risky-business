// How a place on a person follows the bones. No three.js here: the sculpting tools and the game share this file.
//
// Weights are never stored. They are a smooth function of where a point is in the rest pose, so skin, shirt and jacket at the same
// place always move together: that is what keeps layers from poking through each other.
// All heights here are on the drawing board (see settle() in anim/skeleton.js).
import { ARM, BONES, INDEX, LEGS, NECK, HEAD, lift } from '../anim/skeleton.js';
const S = Math.SQRT1_2;
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v),
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a))), v * v * (3 - 2 * v));
// Half-way bones: they take half the turn of a joint, so elbows, knees, hips and shoulders keep their volume. They are not in the
// scene; body.js works them out from the real bones just before drawing. twist: only the part of the turn around the limb.
export const HELPERS = ['L', 'R'].flatMap((s) => [
  { name: 'sh' + s, parent: 'clav' + s, child: 'uparm' + s, k: 0.5 },
  { name: 'el' + s, parent: 'uparm' + s, child: 'forearm' + s, k: 0.5 },
  { name: 'tw' + s, parent: 'forearm' + s, child: 'hand' + s, k: 0.45, twist: [s === 'L' ? S : -S, -S, 0] },
  { name: 'wr' + s, parent: 'forearm' + s, child: 'hand' + s, k: 0.6 },
  { name: 'hp' + s, parent: 'hips', child: 'thigh' + s, k: 0.5 },
  { name: 'kn' + s, parent: 'thigh' + s, child: 'shin' + s, k: 0.5 },
  { name: 'an' + s, parent: 'shin' + s, child: 'foot' + s, k: 0.5 },
]);
HELPERS.push({ name: 'nk', parent: 'neck', child: 'head', k: 0.5 });
/**
 * A share of the turn [x, y, z, w] of a joint, for the half-way bone h. A shoulder goes further round than half a circle: an arm raised in
 * front and laid back is turned about itself as well. There the short way round changes sides, half of it jumps across the shoulder, and
 * the cloth stands out like a flap. So was, if given, remembers which way round it was, and goes on that way for another 70 degrees
 */
export function share(o, [x, y, z, w], h, was) {
  if (h.twist) {
    // only what turns about the limb itself
    const [a, b, c] = h.twist,
      d = x * a + y * b + z * c,
      l = Math.hypot(d, w) || 1;
    x = (a * d) / l;
    y = (b * d) / l;
    z = (c * d) / l;
    w /= l;
  }
  let c = w < 0 ? -1 : 1;
  if (was) {
    if (was.q && c * (x * was.q[0] + y * was.q[1] + z * was.q[2] + w * was.q[3]) < 0 && c * w < 0.57) c = -c;
    was.q = [x * c, y * c, z * c, w * c];
  }
  const n = Math.hypot(x, y, z),
    g = Math.atan2(n, w * c) * h.k,
    f = n > 1e-7 ? (Math.sin(g) / n) * c : 0;
  o[0] = x * f;
  o[1] = y * f;
  o[2] = z * f;
  o[3] = Math.cos(g);
  return o;
}
export const JOINTS = BONES.length + HELPERS.length;
export const JOINT = { ...INDEX, ...Object.fromEntries(HELPERS.map((h, i) => [h.name, BONES.length + i])) };
const idx = {};
for (const s of ['L', 'R'])
  for (const n of 'clav uparm forearm hand thumb1 thumb2 index1 index2 fing1 fing2 thigh shin foot toe cuff sleeve sh el tw wr hp kn an'.split(
    ' ',
  ))
    (idx[n] ||= {})[s] = JOINT[n + s];
const { hips, spine, chest, neck, head, hemF, hemB, hemL, hemR, hairF, hairB, hairL, hairR, tail1, tail2, bag, bagL, nk } =
  JOINT;

/** where a point sits along the arm: s metres from the shoulder, n out of the back of the hand, z towards the thumb */
export const arm = (x, y) => [(Math.abs(x) - ARM.x) * S - (y - ARM.y) * S, (Math.abs(x) - ARM.x) * S + (y - ARM.y) * S];
// the line between body and arm, seen from the front: down from the shoulder, round the armpit, down the side
const LINE = [
  [0.06, 1.5],
  [0.076, 1.285],
  [0.108, 1.15],
  [0.186, 1.015],
  [0.326, 0.745],
];
function armSide(x, y) {
  let best = 1e9,
    d = 0,
    w = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = LINE[i],
      ex = LINE[i + 1][0] - ax,
      ey = LINE[i + 1][1] - ay,
      px = x - ax,
      py = y - ay,
      t = clamp((px * ex + py * ey) / (ex * ex + ey * ey)),
      qx = px - ex * t,
      qy = py - ey * t,
      l = Math.sqrt(qx * qx + qy * qy);
    if (l < best) {
      best = l;
      d = px * -ey + py * ex > 0 ? l : -l;
      w = i + t;
    }
  }
  return [d, w];
}
const W = new Float64Array(JOINTS);
/**
 * Hair is drawn on the head's board, shirts on the body's, and the head is set smaller. Which point of the body's board lies beside
 * this point of the head's: that is where long hair meets the shoulders
 */
export function boardOf([x, y, z]) {
  const Y = lift(1.345) + (y - 1.345) * HEAD,
    low = 1.28 + LEGS,
    high = 1.34 + LEGS + NECK;
  return [
    x * HEAD,
    Y <= low ? Y - LEGS : Y >= high ? Y - LEGS - NECK : 1.28 + ((Y - low) * 0.06) / (high - low),
    -0.012 + (z + 0.012) * HEAD,
  ];
}
/** how much of long hair at that height on the head's board hangs with the shoulders and no longer with the head */
export const hangs = (y) => smooth(1.4, 1.262, y);
const SHIRT = { kind: 'cloth', hem: 0.3, sleeve: 0.3 },
  V = new Float64Array(JOINTS);
/**
 * weights at rest position (x, y, z) for a piece of the given nature. Fills J[o..o+3] and K[o..o+3] (sum 255).
 * o: { kind: 'skin' | 'cloth' | 'head', skirt, lap, hem, sleeve, cuff, hair, tail, bag, foot }. Numbers 0..1 say how loosely it hangs
 */
export function weigh(x, y, z, o, J, K, at) {
  spread(x, y, z, o);
  for (let q = 0; q < 4; q++) {
    let b = 0;
    for (let i = 1; i < JOINTS; i++) if (W[i] > W[b]) b = i;
    J[at + q] = b;
    K[at + q] = W[b];
    W[b] = 0;
  }
  const t = K[at] + K[at + 1] + K[at + 2] + K[at + 3] || 1;
  for (let q = 0; q < 4; q++) K[at + q] /= t;
}
/** the same, for every joint, into W */
function spread(x, y, z, o) {
  W.fill(0);
  const X = Math.abs(x),
    side = x >= 0 ? 'L' : 'R';
  if (o.bag) W[o.bag < 0 ? bagL : bag] = 1;
  else if (o.kind === 'head') {
    W[head] = 1;
    if (o.hair) {
      // tips swing, roots do not
      const r = Math.sqrt((x / 0.105) ** 2 + ((y - 1.51) / 0.125) ** 2 + ((z + 0.01) / 0.12) ** 2),
        k = o.hair * clamp(smooth(1.1, 1.75, r) * 0.6 + smooth(1.43, 1.27, y) * 0.85);
      if (k > 0) {
        const f = Math.max(0, z / 0.1),
          b = Math.max(0, -z / 0.1),
          s = X / 0.09,
          t = f + b + s + 1e-6;
        W[head] = 1 - k;
        W[hairF] = (k * f) / t;
        W[hairB] = (k * b) / t;
        W[x > 0 ? hairL : hairR] = (k * s) / t;
      }
    }
    const k = o.long ? hangs(y) : 0;
    if (k > 0) {
      // from the shoulders down it moves exactly as the shirt under it does, so the two never cross
      V.set(W);
      const b = boardOf([x, y, z]),
        arms = smooth(1.32, 1.25, b[1]);
      spread(...b, SHIRT);
      // beside the neck it hangs free over the shoulder: a raised arm must not pinch it together
      for (const n of ['sh', 'uparm']) {
        const i = idx[n][side],
          w = W[i] * (1 - arms);
        W[i] -= w;
        W[idx.clav[side]] += w * 0.5;
        W[chest] += w * 0.5;
      }
      for (let i = 0; i < JOINTS; i++) W[i] = V[i] * (1 - k) + W[i] * k;
    }
    if (o.tail) {
      const k = o.tail * smooth(-0.1, -0.16, z) * smooth(1.5, 1.4, y),
        q = k * smooth(1.34, 1.2, y);
      W[head] *= 1 - k;
      W[tail1] += k - q;
      W[tail2] += q;
    }
  } else {
    const [s, n] = arm(x, y),
      [d, w] = o.skirt || o.leg ? [-1, 4] : armSide(X, y),
      wide = w < 1 ? 0.05 : w < 2 ? 0.05 - 0.03 * (w - 1) : 0.02,
      a = smooth(-wide, wide, d) * smooth(1.34, 1.3, y);
    if (a > 0) {
      const c = 'L',
        sd = side;
      void c;
      // shoulder: torso, half, arm
      const u = a,
        half = 1 - Math.abs(2 * u - 1),
        low = Math.max(0, 2 * u - 1);
      W[idx.sh[sd]] = half;
      const el = smooth(ARM.elbow - 0.055, ARM.elbow + 0.055, s),
        eh = 1 - Math.abs(2 * el - 1),
        fo = Math.max(0, 2 * el - 1);
      W[idx.uparm[sd]] = low * Math.max(0, 1 - 2 * el);
      W[idx.el[sd]] = low * eh;
      const wr = smooth(ARM.wrist - 0.034, ARM.wrist + 0.026, s),
        wh = 1 - Math.abs(2 * wr - 1),
        ha = Math.max(0, 2 * wr - 1),
        tw = smooth(0.27, 0.42, s),
        rest = low * fo * Math.max(0, 1 - 2 * wr);
      W[idx.forearm[sd]] = rest * (1 - tw);
      W[idx.tw[sd]] = rest * tw;
      W[idx.wr[sd]] = low * fo * wh;
      if (ha > 0) fingers(s, n, z, low * fo * ha, sd, o.kind === 'skin' || o.glove);
      if (o.sleeve) {
        const k = o.sleeve * smooth(0.09, 0.2, s) * smooth(0.03, -0.06, n);
        for (const q of ['uparm', 'el']) {
          W[idx.sleeve[sd]] += W[idx[q][sd]] * k;
          W[idx[q][sd]] *= 1 - k;
        }
      }
    }
    let t = Math.max(0, 1 - 2 * a);
    if (a >= 0.5) t = 0;
    if (t > 0) {
      // legs
      const e = 0.795 + Math.min(X, 0.2) * 0.72 - y,
        lg = smooth(-0.062, 0.062, e),
        lh = 1 - Math.abs(2 * lg - 1),
        ll = Math.max(0, 2 * lg - 1),
        mid = o.skirt ? 0.13 : 0.014 + 0.02 * smooth(0.68, 0.82, y),
        L = smooth(-mid, mid, x);
      if (lg > 0)
        for (const sd of ['L', 'R']) {
          const m = sd === 'L' ? L : 1 - L;
          if (m <= 0) continue;
          W[idx.hp[sd]] += t * lh * m;
          const f = t * ll * m;
          // a long skirt (lap) bends over the knees of somebody who sits
          if (o.skirt && !o.lap) {
            W[idx.thigh[sd]] += f;
            continue;
          }
          const ky = 0.465 + z * 0.25,
            kn = smooth(ky + 0.066, ky - 0.066, y),
            kh = 1 - Math.abs(2 * kn - 1),
            sh = Math.max(0, 2 * kn - 1);
          W[idx.thigh[sd]] += f * Math.max(0, 1 - 2 * kn);
          W[idx.kn[sd]] += f * kh;
          // the ankle's fold runs from high at the front to low at the heel
          const ay = o.foot ? o.foot : 0.088 + clamp((z + 0.02) / 0.09) * 0.03,
            aw = o.foot ? 0.05 : 0.036,
            an = o.kind === 'cloth' && !o.foot ? 0 : smooth(ay + aw, ay - aw, y),
            ah = 1 - Math.abs(2 * an - 1),
            ft = Math.max(0, 2 * an - 1),
            sr = f * sh * Math.max(0, 1 - 2 * an);
          const cu = o.cuff ? o.cuff * smooth(0.36, 0.12, y) : 0;
          W[idx.shin[sd]] += sr * (1 - cu);
          W[idx.cuff[sd]] += sr * cu;
          W[idx.an[sd]] += f * sh * ah;
          const to = smooth(0.085, 0.13, z);
          W[idx.foot[sd]] += f * sh * ft * (1 - to);
          W[idx.toe[sd]] += f * sh * ft * to;
        }
      // trunk
      const u = t * (1 - lg),
        s1 = smooth(0.93, 1.035, y),
        s2 = smooth(1.035, 1.155, y),
        yn = y + Math.max(0, z - 0.03) * (o.kind === 'skin' ? 1.4 : 0),
        s3 = o.kind === 'skin' ? smooth(1.245, 1.31, yn) : smooth(1.255, 1.325, y) * (o.neck ?? 0.5),
        s4 = o.kind === 'skin' ? smooth(1.335, 1.395, yn) : 0,
        cl = smooth(0.02, 0.095, X) * smooth(1.085, 1.22, y) * (1 - s3);
      W[hips] += u * (1 - s1);
      W[spine] += u * s1 * (1 - s2);
      const c = u * s1 * s2;
      W[chest] += c * (1 - s3) * (1 - cl);
      W[idx.clav[side]] += c * (1 - s3) * cl;
      const h4 = 1 - Math.abs(2 * s4 - 1);
      W[neck] += c * s3 * Math.max(0, 1 - 2 * s4);
      W[nk] += c * s3 * h4;
      W[head] += c * s3 * Math.max(0, 2 * s4 - 1);
      if (o.scarf) {
        const k = smooth(1.28, 1.2, y) * (z < 0 ? 1 : 0),
          q = k * smooth(1.21, 1.09, y);
        for (let i = 0; i < JOINTS; i++) W[i] *= 1 - k;
        W[tail1] += k - q;
        W[tail2] += q;
      }
      if (o.hem) {
        const k = o.hem * smooth(o.hemTop ?? 1.0, o.hemLow ?? 0.82, y) * t;
        if (k > 0) {
          const f = Math.max(0, z / 0.13),
            b = Math.max(0, -z / 0.13),
            q = X / 0.17,
            r = f * f + b * b + q * q + 1e-6;
          for (const i of [hips, spine, idx.hp.L, idx.hp.R, idx.thigh.L, idx.thigh.R]) W[i] *= 1 - k;
          W[hemF] += (k * f * f) / r;
          W[hemB] += (k * b * b) / r;
          W[x > 0 ? hemL : hemR] += (k * q * q) / r;
        }
      }
      if (o.tail) {
        const k = o.tail * smooth(-0.07, -0.13, z) * smooth(1.13, 1.19, y);
        for (const i of [chest, neck, spine, idx.clav.L, idx.clav.R]) W[i] *= 1 - k;
        W[tail1] += k;
      }
    }
  }
}
function fingers(s, n, z, k, sd, real) {
  if (!real) return void (W[idx.hand[sd]] += k);
  // back to the size the numbers below were drawn at
  s = 0.49 + (s - ARM.wrist) / ARM.hand;
  z /= ARM.hand;
  // thumb: along its own line in (s, z)
  const ds = s - 0.5147,
    dz = z - 0.03,
    u = ds * 0.88 + dz * 0.475,
    v = -ds * 0.475 + dz * 0.88,
    apart = z - (0.0365 + Math.max(0, s - 0.55) * 0.25),
    t = smooth(-0.012, 0.016, u) * smooth(-0.019, -0.003, v) * smooth(0.0, 0.004, apart + Math.max(0, 0.552 - s) * 1.0),
    t2 = smooth(0.034, 0.05, u);
  W[idx.thumb1[sd]] += k * t * (1 - t2);
  W[idx.thumb2[sd]] += k * t * t2;
  k *= 1 - t;
  const f = smooth(0.566, 0.594, s),
    f2 = smooth(0.609, 0.629, s),
    i = smooth(0.0145, 0.0185, z);
  W[idx.hand[sd]] += k * (1 - f);
  W[idx.index1[sd]] += k * f * i * (1 - f2);
  W[idx.index2[sd]] += k * f * i * f2;
  W[idx.fing1[sd]] += k * f * (1 - i) * (1 - f2);
  W[idx.fing2[sd]] += k * f * (1 - i) * f2;
}
/**
 * Build: one smooth push applied to body and clothes alike, so they keep fitting. Changes P in place. Hands and feet stay as they are.
 * weight: -1 slight, 0 the drawing, 1 solid, up to 2. shoulders: -1 narrow .. 1 broad, 2.5 a football player. neck: 0 .. 1 like a tree, on square shoulders
 */
export function shape(P, i, { weight: b = 0, shoulders: sh = 0, neck: nk = 0 }) {
  if (!b && !sh && !nk) return;
  const x = P[i],
    y = P[i + 1],
    z = P[i + 2],
    X = Math.abs(x);
  // the head keeps its own shape: up there a wide skull is not an arm
  if (y < 0.12 || y > 1.37) return;
  const [s] = arm(x, y),
    [d] = armSide(X, y),
    // up at the jaw this fades out: its corner is as far out as a shoulder, and broad shoulders tore it into spikes (p09, p06)
    a = smooth(-0.03, 0.03, d) * smooth(1.34, 1.3, y);
  let ax = 0,
    az = 0,
    ay = y,
    k;
  if (a > 0.5) {
    const t = Math.max(0, s);
    ax = (ARM.x + t * S) * Math.sign(x);
    ay = ARM.y - t * S;
    k = 0.13 * smooth(0.43, 0.32, s);
  } else if (y < 0.82) {
    ax = 0.085 * Math.sign(x);
    k = 0.12 * smooth(0.12, 0.3, y);
    if (X < 0.03) k *= X / 0.03;
  } else {
    k = 0.1 * smooth(1.34, 1.24, y);
    az = -0.005;
  }
  P[i] = x + (x - ax) * k * b;
  if (a > 0.5) P[i + 1] = y + (y - ay) * k * b;
  P[i + 2] = z + (z - az) * k * b * (b > 0 && a < 0.5 && y > 0.82 && z > 0 ? 1.5 : 1);
  if (b > 0) {
    // weight sits on the belly and on the neck
    const belly = bell(y - 1.0, 0.13) * (1 - a) * smooth(-0.02, 0.08, z) * smooth(0.8, 0.88, y),
      neck = smooth(1.25, 1.29, y) * smooth(1.36, 1.31, y) * (X < 0.09 ? 1 : 0);
    P[i + 2] += 0.02 * b * belly;
    P[i] += x * 0.14 * b * neck;
    P[i + 2] += (z + 0.01) * 0.12 * b * neck;
  }
  if (nk) {
    // out from the jaw into the shoulders
    const k = nk * smooth(1.22, 1.27, y) * smooth(1.37, 1.325, y) * smooth(0.13, 0.05, X);
    P[i] += x * 0.42 * k;
    P[i + 2] += (z + 0.01) * 0.28 * k;
    P[i + 1] +=
      0.02 * nk * smooth(1.08, 1.2, y) * smooth(1.33, 1.27, y) * smooth(0.05, 0.11, X) * smooth(0.27, 0.17, X);
  }
  if (sh) {
    const up = smooth(0.98, 1.2, y) * smooth(1.3, 1.235, y);
    P[i] += Math.sign(x) * 0.016 * sh * (a * smooth(0.45, 0.36, s) + (1 - a) * up * Math.min(1, X / 0.1));
  }
}
const HEADS = [head, nk, hairF, hairB, hairL, hairR],
  ARMS = ['L', 'R'].flatMap((s) =>
    'uparm forearm hand thumb1 thumb2 index1 index2 fing1 fing2 sleeve sh el tw wr'.split(' ').map((n) => idx[n][s]),
  ),
  PART = new Uint8Array(JOINTS), // 0 trunk and legs, 1 arm, 2 head
  SHOULDER = lift(ARM.y),
  NAPE = lift(1.345);
for (const i of HEADS) PART[i] = 2;
for (const i of ARMS) PART[i] = 1;
/**
 * Other proportions, for a child or a baby: the drawn body with its bones made shorter, and everything on them moved along. From
 * look.limbs, a name in BUILDS or each a part of the shared length: leg, arm, trunk; hand: its size; fat: how much wider the sleeves are; stub: how long the fingers are on that hand; plump: a bare arm that is one soft tube, how
 * thick in metres; out: how much further apart, metres. look.sink: how far
 * the head comes down on the neck. Returns null for the shared build, else { rest: where each bone is at rest, in the order of BONES,
 * drop: how much lower the head is, high(y): where a height on the trunk or a leg goes, warp(m, k): moves corner k of a mesh, its normal too }. In metres on the person, before scaling
 */
export const BUILDS = {
  baby: { leg: 0.24, arm: 0.5, trunk: 0.9, hand: 0.68, fat: 0.12, out: 0.036, stub: 0.55, plump: 0.046 },
};
export function build({ limbs, sink = 0 }) {
  if (typeof limbs === 'string') limbs = BUILDS[limbs];
  const { leg = 1, arm: long = 1, trunk = 1, hand: palm = 1, fat = 0, out = 0, stub = 1, plump = 0 } = limbs || {};
  if (!sink && leg === 1 && long === 1 && trunk === 1 && palm === 1 && !fat && !out) return null;
  // how fast height grows, from the ankle up through the leg and the trunk to the neck; then the same, added up
  const mix = (a, b, k) => a + (b - a) * k,
    rate = (y) =>
      y < 0.5
        ? mix(1, leg, smooth(0.1, 0.14, y))
        : y < 1.15
          ? mix(leg, trunk, smooth(0.8, 0.97, y))
          : mix(trunk, 1, smooth(1.28, 1.34, y)),
    STEP = 0.004,
    sum = [0];
  for (let i = 1; i < 500; i++) sum.push(sum[i - 1] + rate((i - 0.5) * STEP) * STEP);
  const high = (y) => {
      if (y <= 0) return y;
      const i = Math.min(498, Math.floor(y / STEP));
      return sum[i] + ((y - i * STEP) / STEP) * (sum[i + 1] - sum[i]);
    },
    downA = SHOULDER - high(SHOULDER),
    drop = NAPE - high(NAPE) + sink,
    end = ARM.wrist,
    /** down the arm: evenly shorter to the wrist, then the hand at its own size */
    KNUCKLE = end + 0.082,
    along = (s) =>
      s <= 0
        ? s
        : s < end
          ? s * long
          : end * long + (Math.min(s, KNUCKLE) - end) * palm + Math.max(0, s - KNUCKLE) * palm * stub,
    /** the bare arm of a baby: one soft tube with a fold at the elbow and a deep one at the wrist */
    tube = (s) =>
      plump * (1.06 - 0.1 * smooth(0, end, s) - 0.1 * bell(s - 0.225, 0.02) - 0.34 * bell(s - end + 0.008, 0.026)),
    round = (s) =>
      (1 + fat * smooth(0, 0.1, s) * smooth(end + 0.01, end - 0.07, s)) *
      mix(1, palm, smooth(end - 0.03, end + 0.02, s)),
    /** moves p, which belongs a to an arm, h to the head and otherwise to the trunk */
    go = (p, i, a, h, bare) => {
      const x = p[i],
        y = p[i + 1];
      p[i + 1] = (1 - a - h) * high(y) + a * (y - downA) + h * (y - drop);
      if (a <= 0) return;
      const k = Math.sign(x) || 1,
        X = Math.abs(x) - ARM.x,
        Y = y - SHOULDER,
        s = (X - Y) * S,
        n = (X + Y) * S,
        ds = along(s) - s,
        z = p[i + 2];
      let dn = n * (round(s) - 1),
        dz = z * (round(s) - 1);
      if (plump && s > end - 0.03) {
        // small, round and thick
        const k = smooth(end - 0.03, end + 0.03, s);
        dn += n * palm * 1.05 * k;
        dz += z * palm * 0.12 * k;
      }
      if (plump && bare) {
        const k = smooth(0.02, 0.09, s) * smooth(end + 0.024, end - 0.006, s),
          l = Math.hypot(n, z + 0.008) || 1,
          r = tube(s);
        dn += ((n / l) * r - n - dn) * k;
        dz += (((z + 0.008) / l) * r - 0.004 - z - dz) * k;
      }
      p[i] += k * a * (S * (ds + dn) + out);
      p[i + 1] += a * S * (dn - ds);
      p[i + 2] += a * dz;
    },
    rest = BONES.map((b, i) => {
      const p = [...b.at];
      go(p, 0, PART[i] === 1 ? 1 : 0, PART[i] === 2 ? 1 : 0);
      return p;
    });
  return {
    rest,
    drop,
    high,
    /** bare: this corner is skin */
    warp(m, k, bare) {
      let a = 0,
        h = 0;
      for (let q = k * 4; q < k * 4 + 4; q++)
        if (PART[m.J[q]] === 1) a += m.K[q];
        else if (PART[m.J[q]] === 2) h += m.K[q];
      const N = m.N,
        o = k * 3,
        t = 1 / mix(1, rate(m.P[o + 1]), Math.max(0, 1 - a - h));
      if (t !== 1) {
        N[o + 1] *= t;
        const l = Math.hypot(N[o], N[o + 1], N[o + 2]) || 1;
        for (let q = 0; q < 3; q++) N[o + q] /= l;
      }
      go(m.P, o, a, h, bare);
    },
  };
}
const bell = (v, w) => Math.exp((-v * v) / (w * w));
/**
 * The same light on a face as headLight in tools/body, but turning over a wider stretch: on a baby's broad jaw the narrow one jumps from
 * corner to corner and draws teeth. Rewrites the normal of corner i; P before mould()
 */
export function calm(P, N, i) {
  const x = P[i],
    y = P[i + 1],
    z = P[i + 2],
    X = Math.abs(x),
    d = Math.max(0, 1.398 - y),
    k = smooth(-0.045, 0.02, z) * smooth(1.335, 1.35, y) * smooth(1.47, 1.44, y);
  if (k <= 0 || (X > 0.088 && z < 0.03)) return;
  const h = clamp(0.5 + (0.5 * (z + x * x * 1.1 - X + 0.03 - 26 * d * d)) / 0.045),
    n = [2.2 * x * h + Math.sign(x) * (1 - h), -52 * d * (1 - h), h],
    l = Math.hypot(...n) || 1;
  for (let q = 0; q < 3; q++) N[i + q] += (n[q] / l - N[i + q]) * k;
  const m = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
  for (let q = 0; q < 3; q++) N[i + q] /= m;
}
/**
 * Face shapes: how the one head becomes anybody's. The drawn features, hair, hats, beards and glasses go through the same change, so
 * everything keeps its place. long: from the eyes to the chin. wide: all of it. jaw: corners. chin: -1 pointed .. 1 broad flat.
 * cheeks: full. chub: full low down, beside the mouth. dome: height of the skull. neck: thickness. nose: size.
 * jowl: the lower cheek hangs. ears: size.
 * less: from chinSize in the look, how much smaller the chin alone is, from the lower lip down
 */
export const SHAPES = {
  soft: {},
  oval: { long: 0.05, jaw: 0.15 },
  long: { long: 0.13, wide: -0.03, jaw: 0.3, chin: 0.1 },
  round: { long: -0.04, cheeks: 0.7, jaw: 0.35, chin: 0.3 },
  square: { long: 0.04, jaw: 0.95, chin: 1 },
  // a baby: all cheek, low and round, hardly any chin. babe: her profile, which the front never shows
  baby: { long: -0.24, cheeks: 0.05, jaw: 1, chin: 1.05, chub: 1.35, dome: 0.15, babe: 1 },
  heart: { long: 0.02, wide: 0.015, jaw: -0.45, chin: -0.5 },
};
export const PARTS = ['long', 'wide', 'jaw', 'chin', 'cheeks', 'chub', 'dome', 'neck', 'jowl', 'ears'];
export function figure(face) {
  const s = SHAPES[face.shape] || SHAPES.soft,
    g = { nose: face.noseSize ?? 0, babe: s.babe ?? 0, less: -(face.chinSize ?? 0) };
  for (const k of PARTS) g[k] = (s[k] || 0) + (face[k] || 0);
  return g;
}
export function mould(P, i, g) {
  const x = P[i],
    y = P[i + 1],
    z = P[i + 2],
    X = Math.abs(x),
    off = smooth(1.27, 1.345, y);
  let w = 1 + g.wide * smooth(1.3, 1.37, y),
    Y = y,
    Z = z;
  if (y < 1.47 && off > 0) {
    const jaw = smooth(1.45, 1.375, y) * smooth(-0.07, 0, z) * smooth(1.325, 1.35, y),
      ch = smooth(1.388, 1.36, y) * smooth(0.015, 0.06, z) * smooth(1.325, 1.35, y),
      full = bell(y - 1.418, 0.034) * smooth(-0.02, 0.045, z) * smooth(0.02, 0.06, X);
    w += g.jaw * 0.1 * jaw + g.chin * 0.24 * ch + g.cheeks * 0.075 * full;
    Z += g.cheeks * 0.006 * full;
    if (g.chub) {
      const low = bell(y - 1.386, 0.038) * smooth(1.325, 1.35, y);
      w += g.chub * 0.2 * low * smooth(-0.06, 0.03, z);
      Z += g.chub * 0.007 * low * smooth(0.02, 0.05, X) * smooth(0, 0.05, z);
    }
    if (g.jowl) {
      // age: the lower cheek has come down beside the mouth, and the corner of the jaw is gone
      const sag = bell(y - 1.38, 0.03) * smooth(1.322, 1.345, y) * smooth(0.022, 0.055, X) * smooth(-0.05, 0.02, z);
      w += g.jowl * 0.15 * sag;
      Z += g.jowl * 0.008 * sag * smooth(0, 0.05, z);
      Y -= g.jowl * 0.007 * sag;
    }
    if (g.less) {
      // the lip and the corners of the jaw stay where they are
      const f = smooth(-0.03, 0.045, z);
      w -= g.less * 0.8 * smooth(1.386, 1.35, y) * f * smooth(1.3, 1.345, y);
      Y += g.less * (1.383 - Math.max(1.341, Math.min(1.383, y))) * (1 + Math.max(0, g.long)) * f * off;
    }
    // everything under the eyes stretches together
    if (y < 1.456) Y -= g.long * Math.min(0.112, 1.456 - y) * off;
  }
  if (g.babe) {
    // a full forehead, a dip between the eyes, a full upper lip, round cheeks, a chin set back
    Z +=
      g.babe *
      smooth(0, 0.07, z) *
      (0.009 * bell(y - 1.548, 0.042) -
        0.004 * bell(y - 1.474, 0.015) * smooth(0.034, 0.008, X) +
        0.0015 * bell(y - 1.405, 0.012) * smooth(0.04, 0.005, X) +
        0.005 * bell(y - 1.416, 0.028) * bell(X - 0.068, 0.024) -
        0.009 * smooth(1.388, 1.35, y));
  }
  if (y > 1.5) Y += g.dome * (y - 1.5) * 0.3 * smooth(1.5, 1.56, y);
  if (g.ears) {
    const k =
      g.ears * smooth(0.094, 0.108, X) * smooth(0.02, 0.004, z) * smooth(1.385, 1.405, y) * smooth(1.5, 1.48, y);
    w += 0.12 * k;
    Y += (y - 1.448) * 0.38 * k;
    Z += (z + 0.022) * 0.3 * k;
  }
  if (g.nose && X < 0.034 && y > 1.4 && y < 1.48) {
    const k = smooth(0.094, 0.106, z) * g.nose;
    w += 0.35 * k;
    Z += (z - 0.096) * 0.45 * k;
  }
  if (g.neck && y < 1.36 && X < 0.075) {
    const k = smooth(1.36, 1.335, y) * smooth(1.25, 1.29, y) * g.neck;
    w += 0.16 * k;
    Z += (z + 0.005) * 0.12 * k;
  }
  P[i] = x * w;
  P[i + 1] = Y;
  P[i + 2] = Z;
}
