// What fills the wide sand: logs the sea has brought, a fire ring with a shelter of driftwood, a castle, a rowing boat, places where families have
// put their things down, a line of kelp that shows how far the last tide came.
import { HUE, tone, dice, beam, floorOn, blob, rect, cloth, cable } from '../kit/draw.js';
import { crate } from '../kit/things.js';
import { C } from './look.js';
import { sandAt } from './ground.js';
import { shadeOf, towel } from './left.js';
import { lamp, float } from './hut.js';
const { PI, sin, cos, hypot, atan2, max } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
const DRIFT = ['#cdb7a6', '#d9c6b2', '#b9a090'];
/** a log washed smooth, from a to b, r thick, its ends pale. One sits on it, and one can run along it */
export function log(out, a, b, r, c = DRIFT[0], o = {}) {
  const l = hypot(b[0] - a[0], b[1] - a[1]),
    n = 4;
  out.in((a[0] + b[0]) / 2, o.y || 0, (a[1] + b[1]) / 2, atan2(-(b[1] - a[1]), b[0] - a[0]), (q) => {
    const p = (i) => [-l / 2 + (l * i) / n, r * (0.82 + 0.05 * sin(i * 2)), 0.05 * sin(i * 1.9 + l)],
      k = (i) => r * (1 - 0.05 * i + 0.04 * sin(i * 2.7));
    for (let i = 0; i < n; i++) q.rod(p(i), p(i + 1), k(i), W(tone(c, i % 2 ? 0.05 : -0.03), { r2: k(i + 1), seg: 9, open: i > 0 && i < n - 1 })); // prettier-ignore
    // the stump of a branch, and two long cracks
    q.rod([l * 0.2, r, -0.02], [l * 0.2 + 0.24, r * 1.9, -0.26], r * 0.34, W(c, { r2: r * 0.22, seg: 6 }));
    for (const [x0, x1, t] of [[-0.36, -0.05, 0.5], [0.05, 0.4, 0.9]]) q.poly([[x0 * l, r * 0.82 + r * 0.99 * cos(t), r * 0.99 * sin(t)], [((x0 + x1) / 2) * l, r * 0.82 + r * 1.01 * cos(t + 0.07), r * 1.01 * sin(t + 0.07)], [x1 * l, r * 0.82 + r * 0.97 * cos(t), r * 0.97 * sin(t)], [((x0 + x1) / 2) * l, r * 0.82 + r * 1.01 * cos(t - 0.07), r * 1.01 * sin(t - 0.07)]], { m: 'mark', c: tone(c, -0.35), s: null, two: 1 }); // prettier-ignore
    q.hardBox([0, r * 0.86, 0], [l, r * 1.72, r * 1.7], { s: 'wood' });
  });
}
export function logs(out) {
  log(out, [-5.75, 1.9], [-5.85, -1.7], 0.26, DRIFT[1]);
  log(out, [5.9, -3.6], [5.8, -0.4], 0.27, DRIFT[0]);
  // round the fire
  log(out, [-13.0, 4.3], [-13.3, 6.6], 0.25, DRIFT[2]);
  log(out, [-11.9, 7.7], [-9.9, 7.4], 0.24, DRIFT[0]);
  const r = dice(4);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 2 * PI,
      k = r.in(0.13, 0.19);
    out.lathe([-11.2 + cos(a) * 0.72, 0, 5.4 + sin(a) * 0.72], [[k, -0.02], [k * 1.05, k * 0.7], [k * 0.6, k * 1.35], [0, k * 1.4]], W(tone(i % 2 ? '#b9a5b4' : '#cdb7b0', r.in(-0.1, 0.1)), { seg: 6, flat: 1, turn: r() * 6 })); // prettier-ignore
  }
  blob(out, -11.2, 5.4, 0.6, 0.58, '#6f5a6a', 0.02, 2);
  for (const [a, k] of [[0.4, 1], [1.5, 1], [2.6, 0.9]]) out.rod([-11.2 - cos(a) * 0.42 * k, 0.1, 5.4 - sin(a) * 0.42 * k], [-11.2 + cos(a) * 0.42 * k, 0.16, 5.4 + sin(a) * 0.42 * k], 0.055, W(tone(DRIFT[2], -0.35), { seg: 6 })); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(-11.2, 0.1, 5.4), r: 0.86, h: 0.1 }, { s: 'stone' });
}
/**
 * A place to be out of the wind: a long pole on two forked posts, driftwood leaned against it, old sails tied over the back. Somebody builds it anew
 * every summer. Its open side is +z, and one can run up its back
 */
export function shelter(out) {
  const r = dice(6),
    K = [...DRIFT, '#7f5a55', '#6a4850', '#94706a'],
    Y = 2.15,
    Z0 = -1.35,
    Z1 = 0.95,
    P = (x, t, e = 0) => [x, 0.02 + (Y - 0.02) * t + e, Z0 + (Z1 - Z0) * t - e * 0.7];
  for (const x of [-1.75, 1.75]) {
    out.rod([x, -0.3, Z1 + 0.05], [x + 0.04, Y - 0.05, Z1], 0.085, { ...W('#5c3a44', { r2: 0.065, seg: 7 }), s: 'post' });
    for (const s of [-1, 1]) out.rod([x + 0.03, Y - 0.3, Z1], [x + 0.03, Y + 0.24, Z1 + s * 0.16], 0.045, W('#5c3a44', { r2: 0.03, seg: 6 }));
  }
  out.rod([-2.15, Y, Z1], [2.2, Y + 0.05, Z1], 0.075, W('#94706a', { r2: 0.055, seg: 7 }));
  for (let i = 0; i < 12; i++) {
    const x = -1.8 + i * 0.327, a = P(x + r.in(-0.08, 0.08), -0.05), b = P(x + r.in(-0.1, 0.1), 1.08 + r.in(0, 0.16)); // prettier-ignore
    out.rod(a, b, r.in(0.045, 0.075), W(r.of(K), { r2: 0.032, seg: 6 }));
  }
  // the cloths, patched; dark on their inner side
  for (const [x0, x1, t0, t1, c, c2] of [[-1.95, -0.3, 0.0, 1.02, HUE.red, '#fbeed6'], [-0.42, 1.0, 0.06, 0.9, C.navy, C.navy], [0.85, 1.95, 0.0, 1.0, C.teal, '#fbeed6']]) // prettier-ignore
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const u = x0 + ((x1 - x0) * i) / 4, v = x0 + ((x1 - x0) * (i + 1)) / 4, q = (j, k) => t0 + ((t1 - t0) * j) / 4 + (j === 4 ? 0.035 * (k % 2) : 0), c0 = i % 2 ? c2 : c, e = c === C.navy ? 0.15 : 0.11; // prettier-ignore
      out.poly([P(v, q(j, i + 1), e), P(u, q(j, i), e), P(u, q(j + 1, i), e), P(v, q(j + 1, i + 1), e)], W(c0, { two: 1, back: tone(c0, -0.5) }));
    } // prettier-ignore
  for (const [x, t, c] of [[0.1, 0.62, HUE.butter], [0.62, 0.36, HUE.pink]]) out.poly([P(x + 0.19, t - 0.08, 0.17), P(x - 0.17, t - 0.1, 0.17), P(x - 0.19, t + 0.09, 0.17), P(x + 0.16, t + 0.08, 0.17)], W(c, { two: 1 })); // prettier-ignore
  // inside: a rug, cushions, a tin with candles, a crate for a shelf; on the pole whatever was found with a hole in it
  floorOn(out, [[-1.6, -0.85], [1.55, -0.9], [1.6, 0.85], [-1.55, 0.9]], '#a8485a', 0.02), floorOn(out, [[-1.35, -0.65], [1.3, -0.7], [1.35, 0.62], [-1.3, 0.68]], '#e8a04a', 0.026), floorOn(out, [[-1.05, -0.42], [1.0, -0.46], [1.05, 0.38], [-1.0, 0.42]], '#a8485a', 0.032); // prettier-ignore
  for (const [x, z, c, a] of [[-1.1, -0.35, HUE.pink, 0.4], [-0.45, -0.5, HUE.butter, -0.3], [0.75, -0.42, '#8f86e8', 0.2]]) out.box([x, 0.13, z], [0.54, 0.2, 0.44], W(c, { yaw: a })); // prettier-ignore
  crate(out, 1.35, -0.1, 0.4, 0.34, 0.44, { c: '#a5705a', yaw: 0.2 });
  out.lathe([1.35, 0.34, -0.1], [[0.08, 0], [0.08, 0.15], [0.06, 0.15], [0, 0.1, '#ffe9a8']], W('#c9673f', { seg: 10 })), out.ball([1.35, 0.5, -0.1], 0.035, { m: 'glow', c: '#fff0b0', s: null, seg: 7, rings: 5 }); // prettier-ignore
  lamp(out, -0.2, Y, 1.96 - 0.14, Z1 - 0.12, HUE.butter, 0.8);
  [[-1.35, 1.62, '#4f9f94', 0.12], [1.3, 1.72, '#3f8a98', 0.13]].forEach(([x, y, c, R]) => float(out, x, y, Z1, R, c, Y)); // prettier-ignore
  out.skin([[-1.95, 0, Z0 - 0.1], [1.95, 0, Z0 - 0.1], [1.95, Y + 0.12, Z1], [-1.95, Y + 0.12, Z1]], [0, 2, 1, 0, 3, 2], { s: 'wood' });
}
/** a sea serpent out of what the sea has brought: it dives through the sand, a hump of ribs, another, and looks up with a friendly face. Somebody lent it a hat */
export function serpent(out) {
  const K = ['#7f5a55', '#94706a', '#6a4850'],
    r = dice(15),
    hump = (x0, l, h, n) => {
      const p = (t) => [x0 + l * t, h * sin(t * PI) - 0.12, 0.14 * sin(t * 5 + x0)],
        R = 0.2 + 0.05 * h;
      for (let i = 0; i < n; i++) out.rod(p(i / n), p((i + 1.12) / n), R * (i % 2 ? 1 : 0.9), W(K[i % 3], { r2: R * (i % 2 ? 0.9 : 1.02), seg: 7 })); // prettier-ignore
      // fins of broken boards, bleached
      for (let i = 1; i < n; i++) { const a = p(i / n), b = r.in(0.24, 0.38), t = (i / n - 0.5) * 1.5; out.poly([[a[0] - 0.13, a[1] + R * 0.8, a[2]], [a[0] + 0.13, a[1] + R * 0.8, a[2]], [a[0] + sin(t) * b + 0.05, a[1] + R + cos(t) * b, a[2] + 0.02]], W(i % 2 ? C.teal : '#e9d3a8', { two: 1 })); } // prettier-ignore
      out.hardBox([x0 + l / 2, (h + 0.02) / 2, 0], [l * 0.46, h + 0.02, 0.4], { s: 'wood' });
      blob(out, x0 + 0.05, 0, 0.42, 0.36, C.sand3, 0.02, x0), blob(out, x0 + l - 0.05, 0, 0.42, 0.36, C.sand3, 0.022, x0 + 2);
    };
  hump(-2.35, 1.15, 0.52, 5), hump(-0.75, 1.45, 0.78, 6);
  // the neck, the head: a bucket for a snout, floats for eyes, a tongue of red cloth
  const N = [[1.15, -0.1, 0], [1.2, 0.5, 0.05], [1.05, 1.05, 0.06], [1.2, 1.5, 0.02], [1.5, 1.62, 0]];
  for (let i = 0; i < 4; i++) out.rod(N[i], N[i + 1], 0.24 - i * 0.02, W(K[(i + 1) % 3], { r2: 0.22 - i * 0.02, seg: 7 }));
  for (let i = 1; i < 4; i++) out.poly([[N[i][0] - 0.16, N[i][1] - 0.12, 0], [N[i][0] - 0.16, N[i][1] + 0.16, 0], [N[i][0] - 0.48, N[i][1] + 0.12, 0.02]], W(i % 2 ? '#e9d3a8' : C.teal, { two: 1 })); // prettier-ignore
  out.rod([1.42, 1.64, 0], [1.98, 1.5, 0], 0.24, W('#94706a', { r2: 0.17, seg: 8 })), out.rod([1.5, 1.44, 0], [1.9, 1.33, 0], 0.12, W('#6a4850', { r2: 0.09, seg: 7 })); // prettier-ignore
  for (const s of [-1, 1]) out.ball([1.56, 1.84, s * 0.13], 0.095, W('#fff3e0', { seg: 8, rings: 6 })), out.ball([1.61, 1.86, s * 0.175], 0.046, W(C.navy, { seg: 7, rings: 5 })), out.ball([1.95, 1.58, s * 0.07], 0.026, W(C.navy, { seg: 6, rings: 4 })); // prettier-ignore
  out.poly([[1.85, 1.42, -0.05], [1.85, 1.42, 0.05], [2.2, 1.2, 0.1], [2.1, 1.24, 0], [2.22, 1.16, -0.08]], W(HUE.red, { two: 1 }));
  out.in(1.42, 1.86, 0, 0, (q) => q.lathe([0, 0, 0], [[0.36, 0], [0.34, 0.03], [0.19, 0.04, HUE.red], [0.19, 0.1, '#f0d59a'], [0.15, 0.2], [0, 0.22]], W('#f0d59a', { seg: 11 }))); // prettier-ignore
  out.hardBox([1.2, 0.85, 0], [0.5, 1.7, 0.46], { s: 'wood' });
}
/** a rope between two forked posts, and on it what has been in the sea this morning */
export function drying(out) {
  for (const [x, l] of [[-2.1, -0.1], [2.1, 0.08]]) {
    out.rod([x, -0.3, 0], [x + l, 1.95, 0], 0.07, { ...W('#5c3a44', { r2: 0.05, seg: 6 }), s: 'post' });
    for (const s of [-1, 1]) out.rod([x + l * 0.9, 1.75, 0], [x + l + s * 0.14, 2.14, 0.03 * s], 0.04, W('#5c3a44', { r2: 0.024, seg: 5 }));
  }
  const at = cable(out, [-2.2, 1.97, 0], [2.18, 1.97, 0], 0.16, { c: '#6f4a4a', n: 8, r: 0.012 });
  for (const [t, w, h, c, c2] of [[0.06, 0.8, 1.15, HUE.butter, HUE.red], [0.27, 0.52, 0.62, C.navy, C.navy], [0.42, 0.95, 1.3, C.teal, '#fbeed6'], [0.67, 0.4, 0.5, HUE.pink, HUE.pink], [0.79, 0.75, 1.0, '#fbeed6', HUE.cobalt]]) { // prettier-ignore
    const n = 4, a = at(t), b = at(t + w / 4.4); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const p = (k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, 0.02], u = p(i), v = p(i + 1); // prettier-ignore
      cloth(out, [u, v, [v[0], v[1] - h, 0.05], [u[0], u[1] - h, 0.05]], i % 2 ? c2 : c, { amp: 0.06, ph: t * 9, n: [1, 3] });
    }
    for (const q of [a, b]) out.box([q[0], q[1] + 0.01, 0.02], [0.03, 0.09, 0.04], W('#e9b56c'));
  }
  out.lathe([2.6, 0, 0.35], [[0.24, 0], [0.3, 0.3], [0.27, 0.3], [0.2, 0.08], [0, 0.08]], W('#c98a4e', { seg: 10 })), out.box([2.6, 0.27, 0.35], [0.34, 0.14, 0.3], W(HUE.pink, { yaw: 0.5, roll: 0.15 })); // prettier-ignore
}
/** the castle: four towers, a keep, walls, a moat that the next wave will fill. Every top is one that somebody has turned out of a bucket */
export function castle(out) {
  const c = '#e2c099',
    c2 = '#eed3ab',
    y = -0.02,
    tower = (x, z, r, h, k = 6) => {
      out.lathe([x, y, z], [[r * 1.18, 0], [r, h * 0.2], [r * 0.92, h], [r * 1.1, h + 0.02], [r * 1.05, h + 0.13], [0, h + 0.13]], W(c, { seg: 10 })); // prettier-ignore
      for (let i = 0; i < k; i++) out.box([x + sin((i / k) * 2 * PI) * r * 0.9, y + h + 0.17, z + cos((i / k) * 2 * PI) * r * 0.9], [r * 0.42, 0.1, r * 0.3], W(c2, { yaw: (i / k) * 2 * PI })); // prettier-ignore
    },
    P = [[-0.78, -0.62], [0.78, -0.66], [0.82, 0.62], [-0.8, 0.66]]; // prettier-ignore
  blob(out, 0, 0, 1.75, 1.55, C.wet, 0.03, 3);
  blob(out, 0, 0, 1.4, 1.22, C.sand3, 0.036, 3);
  out.lathe([0, y, 0], [[1.22, 0], [1.1, 0.14], [0, 0.16]], W(c2, { seg: 14 }));
  P.forEach(([x, z], i) => {
    const [u, v] = P[(i + 1) % 4],
      l = hypot(u - x, v - z);
    out.box([(x + u) / 2, y + 0.26, (z + v) / 2], [l, 0.4, 0.14], W(c, { cap: c2, yaw: atan2(-(v - z), u - x), s: 'sand' }));
    out.hard({ t: 'cyl', c: out.P(x, 0.35, z), r: 0.2, h: 0.35 }, { s: 'sand' });
    tower(x, z, 0.2, 0.55 + 0.06 * (i % 2), 5);
  });
  tower(-0.05, -0.05, 0.36, 0.72, 8), tower(0.02, 0.0, 0.2, 1.12, 6);
  beam(out, [-0.13, y + 0.14, 0.71], [0.13, y + 0.4, 0.74], '#a37a63', { m: 'mark' });
  out.rod([0.02, 1.2, 0], [0.02, 1.72, 0], 0.012, W('#a9785a', { seg: 5 }));
  out.poly([[0.02, 1.7, 0], [0.02, 1.48, 0], [-0.3, 1.6, 0.05]], W(HUE.red, { two: 1 }));
  for (const [r, h] of [[1.12, 0.07], [0.34, 0.42]]) out.hard({ t: 'cyl', c: out.P(0, h, 0), r, h }, { s: 'sand' }); // prettier-ignore
  // the bucket and the spade
  out.lathe([1.75, 0, 0.7], [[0.11, 0], [0.15, 0.24], [0.13, 0.24], [0.1, 0.03]], W(HUE.cobalt, { seg: 12 }));
  out.rod([1.5, 0.05, 1.1], [1.86, 0.08, 1.3], 0.016, W(HUE.red, { seg: 5 }));
}
/** a rowing boat, keel in the sand: long planks, three benches. Its bow is +x */
export function dory(out, o = {}) {
  const c = o.c || C.teal,
    // x, half its width above and below, height
    S = [[-1.75, 0.42, 0.3, 0.62], [-0.9, 0.66, 0.44, 0.58], [0.2, 0.72, 0.46, 0.58], [1.2, 0.5, 0.3, 0.66], [2.0, 0.05, 0.03, 0.86]], // prettier-ignore
    t = 0.05,
    m = (p) => (p[1] * 2 + p[2]) / 3,
    h = (p) => 0.1 + (p[3] - 0.1) * 0.62;
  for (let i = 0; i < 4; i++) {
    const [a, b] = [S[i], S[i + 1]];
    for (const s of [1, -1]) {
      const q = (p, k, y) => [p[0], y, s * k],
        f = (L, k) => out.poly(s > 0 ? L : [...L].reverse(), W(k));
      f([q(a, a[2], 0.1), q(b, b[2], 0.1), q(b, m(b), h(b)), q(a, m(a), h(a))], c);
      f([q(a, m(a), h(a)), q(b, m(b), h(b)), q(b, b[1], b[3]), q(a, a[1], a[3])], C.white);
      f([q(b, max(0.01, b[1] - t), b[3]), q(a, a[1] - t, a[3]), q(a, a[2] - t, 0.14), q(b, max(0.005, b[2] - t), 0.14)], C.deck); // prettier-ignore
      f([q(a, a[1] + 0.03, a[3]), q(b, b[1] + 0.03, b[3]), q(b, max(0.01, b[1] - t - 0.02), b[3] + 0.01), q(a, a[1] - t - 0.02, a[3] + 0.01)], C.deck3); // prettier-ignore
    }
    out.poly([[a[0], 0.14, a[2]], [b[0], 0.14, b[2]], [b[0], 0.14, -b[2]], [a[0], 0.14, -a[2]]], W(C.deck2)); // prettier-ignore
  }
  const e = S[0];
  out.poly([[e[0], 0.1, -e[2]], [e[0], 0.1, e[2]], [e[0], e[3], e[1]], [e[0], e[3], -e[1]]], W(tone(c, 0.1), { two: 1 })); // prettier-ignore
  for (const [x, w] of [[-1.15, 0.58], [-0.1, 0.68], [0.95, 0.55]]) beam(out, [x - 0.13, 0.42, -w], [x + 0.13, 0.47, w], C.deck3); // prettier-ignore
  for (const s of [1, -1]) out.rod([-1.5, 0.52, s * 0.2], [1.3, 0.56, s * 0.12], 0.025, W(C.butter, { seg: 5 }));
  // its floor, its sides, its benches: one stands in it, not over it
  out.hardBox([-0.2, 0.07, 0], [3.0, 0.14, 0.8], { s: 'boat' });
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) {
    const [p, q] = [S[i], S[i + 1]], l = hypot(q[0] - p[0], q[1] - p[1]); // prettier-ignore
    out.hardBox([(p[0] + q[0]) / 2, (p[3] + q[3]) / 4, (s * (p[1] + q[1] - 0.1)) / 2], [l, (p[3] + q[3]) / 2, 0.1], { s: 'boat', yaw: -s * atan2(q[1] - p[1], q[0] - p[0]) }); // prettier-ignore
  } // prettier-ignore
  out.hardBox([-1.72, 0.31, 0], [0.08, 0.62, 0.8], { s: 'boat' });
  for (const [x, w] of [[-1.15, 0.58], [-0.1, 0.66], [0.95, 0.52]]) out.hardBox([x, 0.235, 0], [0.26, 0.47, w * 2], { s: 'boat' }); // prettier-ignore
}
/** a family's place by the water: they are in it */
export function families(out) {
  shadeOf(out, 13.4, -9.4, [HUE.red, '#fbeed6'], 0.6);
  towel(out, 12.2, -9.0, -0.3, [C.blue2, C.white, HUE.red]), towel(out, 13.9, -8.6, 0.15, [HUE.mint, HUE.red, C.white]);
}
/** kelp the tide has left, in a loose line. Flat ribbons */
export function kelp(out) {
  const r = dice(41),
    w = [0.012, 0.05, 0.06, 0.045, 0.008];
  for (let i = 0; i < 26; i++) {
    const x = -10 + i * 1.08 + r.in(-0.4, 0.4),
      z = -9.75 + 0.3 * sin(x * 0.5) + r.in(-0.3, 0.3),
      y = sandAt(x, z) + 0.05,
      c = r.of(['#8a7a3e', '#6f7a44', '#a98a48']),
      l = r.in(0.5, 1.2),
      a = r.in(-0.5, 0.5);
    for (let k = 0; k < 2; k++) {
      const p = (t) => [x + (t - 0.5) * l * cos(a + k * 0.7), z + (t - 0.5) * l * sin(a + k * 0.7) + 0.09 * sin(t * 6 + i)]; // prettier-ignore
      for (let j = 0; j < 4; j++) {
        const [e, f] = [p(j / 4), p((j + 1) / 4)];
        floorOn(out, [[e[0], e[1] - w[j]], [f[0], f[1] - w[j + 1]], [f[0], f[1] + w[j + 1]], [e[0], e[1] + w[j]]], c, y + k * 0.007); // prettier-ignore
      }
    }
  }
}
