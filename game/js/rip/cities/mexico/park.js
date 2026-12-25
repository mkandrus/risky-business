// The round park in the middle: the bowl on its stone island, water in a ring round it, four beds under jacarandas, the street round all that.
// 0, 0, 0 is the bowl. Pure, runs in node.
import { HUE, floorOn, blob, ring, rect, tone, dice } from '../kit/draw.js';
import { paving, strip, kerb, circle, ground } from '../kit/ground.js';
import { bench, lampPost, bush, hedge, flower } from '../kit/things.js';
import { piece } from '../kit/build.js';
import { C } from './look.js';
import { WATER as Q, BED, BENCHES, STREET } from './plan.js';
const { PI, sin, cos, asin } = Math,
  p = (r, a, y) => (y === undefined ? [cos(a) * r, sin(a) * r] : [cos(a) * r, y, sin(a) * r]);
/** the four stretches of water, each from a0 to a1 */
export const ARCS = [0, 1, 2, 3].map((i) => {
  const g = asin(Q.gap / 3.47);
  return [(i * PI) / 2 + g, ((i + 1) * PI) / 2 - g];
});
/** where water jumps: the middle of the channel */
export const JETS = ARCS.flatMap(([a, b]) => [0.2, 0.5, 0.8].map((t) => p(3.475, a + (b - a) * t)));
/** a low wall that follows a circle, r0 to r1, solid */
const curb = (out, r0, r1, a0, a1, h, c, top, n) => {
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n,
      b = a0 + ((a1 - a0) * (i + 1)) / n,
      m = (a + b) / 2,
      W = (k) => ({ m: 'wall', c: k, s: null });
    out.poly([p(r1, b, 0), p(r1, a, 0), p(r1, a, h - 0.07), p(r1, b, h - 0.07)], W(c));
    out.poly([p(r0, a, 0), p(r0, b, 0), p(r0, b, h - 0.07), p(r0, a, h - 0.07)], W(tone(c, -0.08)));
    // the rim lies a little over
    const [u, v] = [r0 - 0.035, r1 + 0.035];
    out.poly([p(v, b, h - 0.07), p(v, a, h - 0.07), p(v, a, h), p(v, b, h)], W(top));
    out.poly([p(u, a, h - 0.07), p(u, b, h - 0.07), p(u, b, h), p(u, a, h)], W(tone(top, -0.06)));
    out.poly([p(v, a, h), p(u, a, h), p(u, b, h), p(v, b, h)], W(i % 2 ? top : tone(top, 0.12)));
    out.hardBox([cos(m) * ((r0 + r1) / 2), h / 2, sin(m) * ((r0 + r1) / 2)], [r1 - r0 + 0.04, h, (r1 * (b - a)) + 0.03], { s: 'stone', yaw: -m }); // prettier-ignore
  }
};
/** a painted tile, blue and white, on the outer side of the basin */
const tile = (out, a, r, y, k) => {
  const t = [cos(a), sin(a)],
    q = (u, v) => [t[0] * r - t[1] * u, y + v, t[1] * r + t[0] * u],
    F = (pts, c, m = 'mark') => out.poly(pts.map(([u, v]) => q(-u, v)), { m, c, s: null }); // prettier-ignore
  F(
    [
      [-0.1, -0.1],
      [0.1, -0.1],
      [0.1, 0.1],
      [-0.1, 0.1],
    ],
    HUE.cream,
  );
  for (let i = 0; i < 4; i++) {
    const s = (i * PI) / 2 + PI / 4,
      z = [[0, 0], [cos(s - 0.45) * 0.075, sin(s - 0.45) * 0.075], [cos(s) * 0.12, sin(s) * 0.12], [cos(s + 0.45) * 0.075, sin(s + 0.45) * 0.075]]; // prettier-ignore
    out.poly(z.map(([u, v]) => q(-u, v).map((w, j) => w + (j === 1 ? 0 : 0.004 * t[j / 2]))), { m: 'mark', c: k ? '#3f6fc0' : '#e2a03e', s: null }); // prettier-ignore
  }
};
/**
 * Everything on the ground lies in layers 8 mm apart, so that no two ever flicker: 1 what covers the street, 2 what lies on that, 3 and 4 where
 * two pavements meet. Whatever is painted on top of all that: from L(4) on. Feet stand on 0
 */
export const L = (n) => n * 0.008;
/** flags with their joints, on layer n and the one over it */
export const flags = (out, x0, z0, x1, z1, n, o) => {
  floorOn(out, rect(x0, z0, x1, z1), o.joint, L(n));
  paving(out, x0, z0, x1, z1, { ...o, joint: 0, y: L(n + 1) - 0.003 });
};
/** the pavement ends at the fronts: nothing of it lies on the floor of a shop. The fronts make an eight-sided room round the square */
const FRONTS = [[1, 0, 11.2], [-1, 0, 11.2], [1, 1, 16.1], [1, -1, 16.1], [-1, 1, 16.1], [-1, -1, 16.1]]; // prettier-ignore
const upTo = (pts) => {
  for (const [a, b, d] of FRONTS) {
    const f = ([x, z]) => a * x + b * z - d;
    pts = pts.flatMap((p, i) => {
      const q = pts[(i + 1) % pts.length],
        [g, h] = [f(p), f(q)],
        t = g / (g - h);
      return [...(g <= 0 ? [p] : []), ...(g * h < 0 ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : [])];
    });
  }
  return pts;
};
/** a ring of pavement as ring() draws it, cut off at the fronts */
const ringTo = (out, r0, r1, c, y, { a0, a1, n, gap = 0, cs }) => {
  for (let i = 0; i < n; i++) {
    const g = gap / 2,
      a = a0 + ((a1 - a0) * i) / n,
      b = a0 + ((a1 - a0) * (i + 1)) / n,
      q = (t, r, k) => p(r, t + (k * g) / r),
      pts = upTo([q(a, r0 + g, 1), q(a, r1 - g, 1), q(b, r1 - g, -1), q(b, r0 + g, -1)]);
    if (pts.length > 2) floorOn(out, pts, cs ? cs(i) : c, y);
  }
};
export function park(out) {
  // ---- the island: a sun of two stones round the bowl
  ring(out, 0, 0, 0, 1.36, C.stone, L(2), { n: 24 });
  ring(out, 0, 0, 1.36, 2.1, 0, L(2), { n: 24, gap: 0.02, cs: (i) => (i % 2 ? C.stone : '#e3bfa4') });
  ring(out, 0, 0, 2.1, 2.9, 0, L(2), { n: 32, gap: 0.02, cs: (i) => (i % 2 ? '#e0c4ae' : C.stone) });
  ring(out, 0, 0, 0, 2.9, '#c9a794', L(1), { n: 32 });
  // ---- the water
  const N = 10;
  ARCS.forEach(([a0, a1], k) => {
    curb(out, Q.r0, Q.r0 + 0.2, a0, a1, Q.h, C.stone, C.stone, N);
    curb(out, Q.r1 - 0.22, Q.r1, a0, a1, Q.h, C.stone, C.stone, N);
    // both ends
    for (const [a, s] of [
      [a0, 1],
      [a1, -1],
    ]) {
      // prettier-ignore
      const c = cos(a), d = sin(a), r = (Q.r0 + Q.r1) / 2; // prettier-ignore
      out.in(c * r - d * 0.1 * s, 0, d * r + c * 0.1 * s, -a, (o) => {
        o.box([0, Q.h / 2, 0], [Q.r1 - Q.r0, Q.h - 0.01, 0.2], { m: 'wall', c: C.stone, s: 'stone' });
        o.box([0, Q.h - 0.03, 0], [Q.r1 - Q.r0 + 0.07, 0.075, 0.27], { m: 'wall', c: tone(C.stone, 0.1), s: null });
        // a round stone on every end, where the way goes in
        for (const x of [-0.42, 0.42])
          o.ball([x, Q.h + 0.1, 0], 0.13, { m: 'wall', c: C.stone, s: null, seg: 14, rings: 9 });
      });
    }
    // the floor of the basin, the light on it, the water
    const y = Q.h - 0.12;
    for (let i = 0; i < 16; i++) {
      const a = a0 + ((a1 - a0) * i) / 16,
        b = a0 + ((a1 - a0) * (i + 1)) / 16;
      out.poly([p(Q.r1 - 0.2, a, y), p(Q.r0 + 0.18, a, y), p(Q.r0 + 0.18, b, y), p(Q.r1 - 0.2, b, y)], { m: 'water', c: C.water, cs: ['#8fd8de', '#4fa9c4', '#4fa9c4', '#8fd8de'], s: null }); // prettier-ignore
    }
    for (let i = 0; i < 12; i++) tile(out, a0 + ((a1 - a0) * (i + 0.5)) / 12, Q.r1 + 0.006, 0.17, (i + k) % 2);
    // petals that swim
    const r = dice(k + 4);
    for (let i = 0; i < 16; i++) {
      const a = a0 + (a1 - a0) * (0.06 + 0.88 * r()), q = Q.r0 + 0.3 + r() * 0.5, t = r() * 6; // prettier-ignore
      out.poly([0, 1, 2, 3].map((j) => [cos(a) * q + cos(t - j * 1.57) * (j % 2 ? 0.03 : 0.055), y + 0.012, sin(a) * q - sin(t - j * 1.57) * (j % 2 ? 0.03 : 0.055)]).reverse(), { m: 'mark', c: i % 3 ? C.jaca2 : C.jaca, s: null, two: 1 }); // prettier-ignore
    }
  });
  // ---- red gravel to walk on, stone where the ways cross it
  ring(out, 0, 0, 2.9, 7.1, C.gravel, L(1), { n: 48 });
  for (let k = 0; k < 4; k++) out.in(0, 0, 0, (k * PI) / 2, (o) => flags(o, -0.86, 2.92, 0.86, 7.06, 2, { w: 0.86, l: 0.6, cs: [C.walk, C.walk, C.stone, C.walk2], seed: k + 3, gap: 0.03, joint: '#b98a78' })); // prettier-ignore
  for (const [x, z, a, b, s] of [[-4.6, -2.2, 0.9, 0.4, 1], [3.0, 4.2, 1.1, 0.4, 3], [4.6, -2.3, 0.7, 0.35, 5], [-2.4, 4.4, 0.8, 0.35, 8]]) blob(out, x, z, a, b, tone(C.gravel, -0.08), L(2), s); // prettier-ignore
  strip(out, circle(0, 0, 7.18, 48, 0, 6.2831), -0.12, 0.12, C.stone, { y: L(3.75) });
  BENCHES.forEach((b, i) => bench(out, b.x, b.z, b.yaw, { w: 1.7, c: [C.green2, '#b5504a'][i % 2] }));
}
/** one bed: k 0 to 3, its middle at 45, 135, 225, 315 degrees */
export function bed(out, k) {
  const a = PI / 4 + (k * PI) / 2,
    r = dice(k * 5 + 2),
    A = [a - BED.a, a + BED.a],
    outer = circle(0, 0, BED.r1 - 0.07, 6, ...A),
    inner = circle(0, 0, BED.r0 + 0.07, 6, ...A).reverse();
  // as many corners as the kerb has: else earth looks out under it
  ring(out, 0, 0, BED.r0 + 0.07, BED.r1 - 0.07, '#6d4444', 0.045, { a0: A[0], a1: A[1], n: 6 });
  ring(out, 0, 0, BED.r0 + 0.1, BED.r1 - 0.1, '#7f9a4c', 0.062, { a0: A[0] + 0.02, a1: A[1] - 0.02, n: 6 });
  // stone up to the strip round the island: no gravel in the crack
  ring(out, 0, 0, BED.r1 - 0.1, BED.r1 + 0.03, C.stone, L(3), { a0: A[0], a1: A[1], n: 12 });
  kerb(out, [...outer, ...inner], 0.14, 0.14, C.stone, { closed: 1 });
  hedge(out, circle(0, 0, BED.r1 - 0.26, 5, A[0] + 0.05, A[1] - 0.05), 0.42, 0.3, C.leaf2);
  // agapanthus, geraniums, marigold and white daisies in drifts
  const K = [['#8f86e8', 'ball', 0.62], [HUE.red, 'daisy', 0.34], ['#ff9f3e', 'big', 0.3], ['#ffffff', 'daisy', 0.36]], // prettier-ignore
    n = 34;
  for (let i = 0; i < n; i++) {
    const t = A[0] + 0.07 + ((A[1] - A[0] - 0.14) * (i + 0.5)) / n,
      q = BED.r0 + 0.24 + r() * 0.5,
      [c, kind, h] = K[((((i * 4) / n) | 0) + k) & 3];
    flower(out, cos(t) * q, 0.05, sin(t) * q, h * (0.85 + r() * 0.3), c, kind, { k: kind === 'ball' ? 1.5 : 1.25 });
    if (i % 3 === 0) bush(out, cos(t) * (q + 0.03), 0.12, sin(t) * (q + 0.03), 0.17, { c: i % 2 ? C.leaf : C.leaf2, tufts: 5, dabs: 4, seg: 6, rings: 4 }); // prettier-ignore
  }
  // a lamp at each end of the bed
  if (k % 2 === 0) for (const t of A) lampPost(out, cos(t + (t < a ? 0.07 : -0.07)) * 5.98, sin(t + (t < a ? 0.07 : -0.07)) * 5.98, { h: 3.0, c: C.green2 }); // prettier-ignore
}
/** ring street, pavements, crossings, the two streets that lead away */
export function streets(out) {
  ground(out, { c: C.lava, x0: -130, x1: 130, z0: -130, z1: 130 });
  // cobbles, only hinted at: a darker stone here and there
  const r = dice(9),
    lie = [],
    stone = (x, z, s, c) => {
      // none on top of another one, none on the pavement round the corner house
      if (
        Math.hypot(x, z + 14.4) < 4.45 ||
        lie.some(([u, v, w]) => Math.abs(u - x) < w + s && Math.abs(v - z) < (w + s) * 0.7)
      )
        return;
      lie.push([x, z, s]);
      floorOn(out, rect(x - s, z - s * 0.7, x + s, z + s * 0.7), c, L(1));
    };
  for (let i = 0; i < 260; i++) {
    const a = r() * 6.283, q = STREET.r0 + 0.15 + r() * 1.6, s = 0.09 + r() * 0.08, y = r() * 0.2; // prettier-ignore
    const [x, z] = p(q, a);
    if (Math.min(Math.abs(x), Math.abs(z)) < 1.4) continue;
    stone(x, z, s, i % 3 ? C.lava2 : tone(C.lava, 0.12));
  }
  for (let i = 0; i < 200; i++) {
    const S = i % 5 < 3, x = (r() - 0.5) * (S ? 5.6 : 2.6) + (S ? 0 : i % 2 ? 4.75 : -4.75), z = S ? 10.4 + r() * 12 : -11.6 - r() * 8, s = 0.09 + r() * 0.08; // prettier-ignore
    stone(x, z, s, i % 3 ? C.lava2 : tone(C.lava, 0.12));
  }
  // pavements round the square
  const gapS = 0.405, gapN = 0.6; // prettier-ignore
  const walk = (a0, a1, n) => {
    ringTo(out, STREET.r1 + 0.1, 13.4, C.walk2, L(1), { a0, a1, n });
    ringTo(out, STREET.r1 + 0.16, 10.5, 0, L(2), { a0, a1, n: n * 2, gap: 0.025, cs: (i) => [C.walk, C.walk, C.stone][(i * 2) % 3] }); // prettier-ignore
    ringTo(out, 10.5, 12.2, 0, L(2), { a0, a1, n: n * 2, gap: 0.025, cs: (i) => [C.walk, tone(C.walk, 0.1), C.walk][i % 3] }); // prettier-ignore
    kerb(out, circle(0, 0, STREET.r1 + 0.05, n, a0, a1), 0.05, 0.14, C.stone2, { s: null });
  };
  walk(-PI / 2 + gapN, PI / 2 - gapS, 24);
  walk(PI / 2 + gapS, PI * 1.5 - gapN, 24);
  // the street to the south and both to the north
  for (const s of [-1, 1]) {
    const x = [s * 3.3, s * 4.7].sort((a, b) => a - b);
    flags(out, x[0], 9.9, x[1], 23, 3, {
      w: 0.7,
      l: 0.7,
      cs: [C.walk, C.walk, C.stone, C.walk2],
      joint: C.walk2,
      seed: 4 + s,
    });
    kerb(
      out,
      [
        [s * 3.3, 9.6],
        [s * 3.3, 23],
      ],
      0.05,
      0.14,
      C.stone2,
      { s: null },
    );
    const n = [s * 6.0, s * 7.0].sort((a, b) => a - b);
    flags(out, n[0], -21.3, n[1], -8.9, 3, {
      w: 0.5,
      l: 0.6,
      cs: [C.walk, C.walk2, C.walk],
      joint: C.walk2,
      seed: 6 + s,
    });
    kerb(
      out,
      [
        [s * 5.95, -21.2],
        [s * 5.95, -9.4],
      ],
      0.05,
      0.12,
      C.stone2,
      { s: null },
    );
  }
  // where the ring meets a street the pavement and its kerb go round the corner without a gap
  const turn = (g, r, up) => [sin(g) * r, up * cos(g) * r];
  for (const s of [-1, 1])
    for (const [g, up, e, more] of [
      [
        gapS,
        1,
        [3.3, 9.6],
        [
          [3.3, 9.95],
          [4.2, 9.95],
        ],
      ],
      [gapN, -1, [5.95, -9.4], [[6.05, -9.4]]],
    ]) {
      // prettier-ignore
      const a = turn(g, STREET.r1 + 0.05, up), m = ([x, z]) => [s * x, z]; // prettier-ignore
      const pts = [turn(g - 0.0004, STREET.r1 + 0.05, up), e, ...more, turn(g - 0.0004, 10.6, up)].map(m); // prettier-ignore
      floorOn(out, pts, up > 0 ? C.walk : C.walk2, L(1));
      kerb(out, [a, e].map(m), 0.05, 0.14, C.stone2, { s: null });
    }
  // the pavement round the nose of the corner house
  const nose = (r0, r1, c, y, o) => ring(out, 0, -14.4, r0, r1, c, y, { a0: 0, a1: PI, n: 24, ...o });
  nose(0, 4.25, C.walk2, L(1));
  nose(3.05, 4.15, 0, L(2), { gap: 0.025, cs: (i) => (i % 2 ? C.walk : C.stone) });
  kerb(out, circle(0, -14.4, 4.28, 20, 0, PI), 0.05, 0.12, C.stone2, { s: null });
  // crossings: white bars, worn by many feet
  for (let k = 0; k < 4; k++) out.in(0, 0, 0, (k * PI) / 2, (o) => { for (let i = -3; i < 3; i++) floorOn(o, rect(i * 0.52 + 0.12, 7.45, i * 0.52 + 0.4, 9.2 - (k === 2 ? 0.1 : 0)), '#e9e2e6', L(2)); }); // prettier-ignore
  // jacaranda petals under the trees, a carpet with loose ends
  const petals = (x, z, R, n, seed) => {
    const q = dice(seed);
    for (let i = 0; i < n; i++) {
      const a = q() * 6.283, l = R * Math.sqrt(q()) * (0.35 + 0.65 * q()), t = q() * 3, s = 0.045 + q() * 0.035; // prettier-ignore
      out.poly([[1, 0], [0, 0.6], [-1, 0], [0, -0.6]].map(([u, v]) => [x + cos(a) * l + (u * cos(t) - v * sin(t)) * s, L(4.4) + (i % 3) * 0.003, z + sin(a) * l + (u * sin(t) + v * cos(t)) * s]), { m: 'ground', c: [C.jaca, C.jaca2, '#b79be4'][i % 3], s: null }); // prettier-ignore
    }
  };
  for (const [x, z, s] of [[-4.6, -4.6, 1], [4.6, -4.6, 2], [-4.6, 4.6, 3]]) petals(x, z, 4.6, 260, s), blob(out, x * 1.62, z * 1.62, 1.3, 0.8, '#a996c8', L(3), s); // prettier-ignore
}
/**
 * A jacaranda in flower, before its leaves come: a trunk that forks low, and clouds of lilac with sky between them.
 * w wide, h high. Its lowest cloud hangs over 4.6 m: the camera of a battle stays under it
 */
export function jacaranda(out, w, h, seed = 1, o = {}) {
  const r = dice(seed),
    bark = { m: 'wall', c: o.bark || '#7a5a6a', s: null, seg: 7 },
    k = [(r() - 0.5) * 0.5, h * 0.27, (r() - 0.5) * 0.5],
    n = o.n || 6;
  out.rod([0, -0.1, 0], [k[0] * 0.5, k[1] * 0.55, k[2] * 0.4], 0.17, { ...bark, s: 'palm', d: 1 });
  out.rod([k[0] * 0.5, k[1] * 0.5, k[2] * 0.4], k, 0.145, { ...bark, s: 'palm', d: 1 });
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r() * 0.7 + seed,
      q = i === n - 1 ? 0.06 : (0.21 + 0.13 * r()) * w,
      y = i === n - 1 ? h * 0.8 : (o.low || 4.75) + (h - 1.85 - (o.low || 4.75)) * ((i * 0.37 + 0.1) % 1),
      s = w * (0.4 + 0.1 * r()),
      e = [cos(a) * q, y, sin(a) * q],
      m = [k[0] + e[0] * 0.55, k[1] + (y - k[1]) * 0.48, k[2] + e[2] * 0.55];
    out.tube([k, m, [e[0], y + 0.35, e[2]]], 0.062, bark);
    out.plant({ kind: 'bush', at: e, size: [s, s * (o.fat || 0.52), s], color: o.c || C.jaca, color2: o.c2 || C.jaca2, share: 0.5, seed: seed * 7 + i, dab: o.dab || 0.46, far: o.far }); // prettier-ignore
  }
}
const jaca = (id, x, z, w, h, seed, o) =>
  piece('jacaranda ' + id, [x, 0, z], 0, (out) => jacaranda(out, w, h, seed, o), { surf: 'wire' });
const green = (id, x, z, w, h, seed) => piece('tree ' + id, [x, 0, z], 0, (out) => jacaranda(out, w, h, seed, { c: '#7fa04e', c2: '#a6bf5e', fat: 0.7, low: 3.7, bark: '#8a6a62', n: 5, far: 1 }), { surf: 'wire' }); // prettier-ignore
export const TREES = [
  jaca('nw', -4.55, -4.55, 5.6, 9.4, 3),
  jaca('ne', 4.55, -4.55, 5.4, 9.0, 8),
  jaca('sw', -4.55, 4.55, 5.0, 8.7, 12),
  green('1', 2.95, 15.4, 4.4, 8.0, 5),
  green('2', -2.95, 11.2, 4.0, 7.6, 9),
  green('3', -4.9, -23.4, 4.6, 7.8, 21),
  jaca('far', 4.9, -23.7, 5.2, 9.2, 22, { far: 1 }),
];
export const FALLS = [[-4.55, -4.55, 7.2], [4.55, -4.55, 7], [-4.55, 4.55, 6.8]].map(([x, z, y]) => ({ at: [x, y, z], r: 2.6, n: 26, c: C.jaca, c2: C.jaca2, size: 0.05 })); // prettier-ignore
