// Palms, and what people have put down, built and forgotten: every heap here belongs to somebody, and one can guess to whom.
import { HUE, tone, dice, beam, flat, rect, disc, lit, floorOn, blob, cloth, arc } from '../kit/draw.js';
import { crate, bicycle } from '../kit/things.js';
import { C } from './look.js';
import { TOP, WALL } from './plan.js';
import { sandAt } from './ground.js';
import { boardUp } from './beach.js';
import { POST, POST2, POST3, bar, float, hat, vine } from './hut.js';
import { sign } from './signs.js';
const { PI, sin, cos, hypot, atan2 } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  S = (c, o) => ({ m: 'thin', c, s: null, ...o }),
  on = (out, x, z, yaw, draw) => out.in(x, sandAt(x, z), z, yaw, draw);
/** a tall fan palm: a crooked trunk that has kept the feet of its old leaves, a skirt of dry ones, a ragged head of fans */
export function palm(out, x, y, z, h, o = {}) {
  const r = dice(o.seed || 3),
    lean = o.lean || [0.5, 0.1],
    n = 7,
    at = (t) => [x + lean[0] * t * t + 0.05 * sin(t * 5), y + h * t, z + lean[1] * t * t + 0.05 * cos(t * 4)],
    R = (t) => (o.r || 0.17) * (1.25 - 0.55 * t + 0.35 * Math.max(0, 0.12 - t) * 8),
    k = o.k || 1;
  for (let i = 0; i < n; i++) {
    out.rod(at(i / n), at((i + 1) / n), R(i / n), { ...W(i % 2 ? '#75504c' : '#684548', { r2: R((i + 1) / n) * 0.93, seg: 7, open: 1 }), s: o.far ? null : 'post' }); // prettier-ignore
  }
  if (!o.far) for (let i = 1; i < 17; i++) { const p = at(i / 17), q = R(i / 17) * 1.05; out.lathe([p[0], p[1], p[2]], [[q, 0], [q * 1.1, 0.03], [q * 0.98, 0.06]], W(i % 3 ? '#8a6258' : '#573944', { seg: 7, turn: i })); } // prettier-ignore
  const T = at(1);
  // the skirt
  for (let i = 0, m = o.far ? 7 : 13; i < m; i++) {
    const a = (i / m) * 2 * PI + r.in(-0.2, 0.2), l = r.in(0.8, 1.35) * k, w = r.in(0.13, 0.22) * k, u = [cos(a), sin(a)], e = r.in(0.24, 0.42) * k; // prettier-ignore
    out.poly([[T[0] + u[0] * 0.1, T[1] + 0.05, T[2] + u[1] * 0.1], [T[0] + u[0] * e - u[1] * w, T[1] - l * 0.55, T[2] + u[1] * e + u[0] * w], [T[0] + u[0] * e * 0.8, T[1] - l, T[2] + u[1] * e * 0.8], [T[0] + u[0] * e + u[1] * w, T[1] - l * 0.55, T[2] + u[1] * e - u[0] * w]], W(r.of(['#8f6448', '#a87a50', '#6f4a44']), { two: 1 })); // prettier-ignore
  }
  // the fans
  for (let i = 0, m = o.far ? 10 : 19; i < m; i++) {
    const a = i * 2.4 + r.in(-0.25, 0.25),
      up = 1.25 - (i / m) * 1.75 + r.in(-0.12, 0.12),
      stem = r.in(0.55, 0.85) * k,
      u = [cos(a) * cos(up), sin(up), sin(a) * cos(up)],
      s = [-sin(a), 0, cos(a)],
      F = [T[0] + u[0] * stem, T[1] + u[1] * stem, T[2] + u[2] * stem],
      c = r.of(up > 0.2 ? ['#5a8a4c', '#6f9a4e', '#4a7848'] : ['#3f6846', '#4a7848', '#355a42']),
      N = o.far ? 5 : 9,
      L = r.in(0.85, 1.15) * k;
    out.rod(T, F, 0.02, S('#7a8a48', { seg: 3, open: 1 }));
    for (let j = 0; j < N; j++) {
      const b = ((j + 0.5) / N - 0.5) * 3.3, l = L * (0.72 + 0.28 * cos(b)), w = (o.far ? 0.16 : 0.095) * k, d = 0.22 * l * (1 + Math.abs(b) * 0.4), // prettier-ignore
        v = [0, 1, 2].map((q) => u[q] * cos(b) + s[q] * sin(b)), p = [0, 1, 2].map((q) => -u[q] * sin(b) + s[q] * cos(b)), // prettier-ignore
        P = (t, e, dy) => [F[0] + v[0] * l * t + p[0] * e, F[1] + v[1] * l * t + p[1] * e - dy, F[2] + v[2] * l * t + p[2] * e];
      out.poly([P(0, 0, 0), P(0.55, w, d * 0.2), P(1, 0, d), P(0.55, -w, d * 0.2)], { m: 'leaf', c: tone(c, j % 2 ? 0.1 : -0.06), s: null, two: 1 }); // prettier-ignore
    }
  }
}
/** a cypress the wind from the sea has bent: a dark crooked trunk, flat ragged tables of dark green, all leaning inland */
export function cypress(out, x, y, z, k = 1, seed = 1, lean = [0.8, 0.5]) {
  const r = dice(seed * 7 + 3),
    P = [[0, -0.6, 0], [0.12, 0.9, 0.05], [0.45, 1.7, 0.2], [0.8, 2.5, 0.5], [1.5, 3.0, 0.9]].map(([a, b, c]) => [x + (a * lean[0] - c * lean[1]) * k, y + b * k, z + (a * lean[1] + c * lean[0]) * k]); // prettier-ignore
  for (let i = 0; i < 4; i++) out.rod(P[i], P[i + 1], (0.2 - i * 0.035) * k, W(i % 2 ? '#5f4148' : '#523742', { r2: (0.17 - i * 0.035) * k, seg: 6, open: 1 }));
  for (const [i, a, l] of [[2, 2.4, 1.0], [3, 0.4, 0.9], [3, 4.0, 1.1]]) out.rod(P[i], [P[i][0] + cos(a) * l * k, P[i][1] + 0.55 * k, P[i][2] + sin(a) * l * k], 0.075 * k, W('#5f4148', { r2: 0.035 * k, seg: 5, open: 1 })); // prettier-ignore
  const table = (cx, cy, cz, R, h, c) => {
    const n = 13,
      rim = Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * PI, q = R * (0.72 + 0.4 * r()) * (1 + 0.28 * cos(t - atan2(lean[1], lean[0]))); return [cx + cos(t) * q, cy + r.in(-0.16, 0.06) * k, cz + sin(t) * q * 0.82]; }), // prettier-ignore
      mid = rim.map(([a, , b]) => [cx + (a - cx) * 0.55, cy + h * r.in(0.65, 0.95), cz + (b - cz) * 0.55]),
      top = [cx + lean[0] * 0.2 * R, cy + h * 1.05, cz + lean[1] * 0.2 * R],
      o = { m: 'leaf', s: null, two: 1 };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, e = tone(c, r.in(-0.14, 0.1)); // prettier-ignore
      out.poly([rim[j], rim[i], mid[i]], { ...o, c: e }), out.poly([rim[j], mid[i], mid[j]], { ...o, c: tone(e, 0.07) }), out.poly([mid[j], mid[i], top], { ...o, c: tone(c, 0.12) }); // prettier-ignore
      out.poly([rim[i], rim[j], [cx, cy + h * 0.25, cz]], { ...o, c: '#24403e' });
      // loose tips stand out of its edge
      if (i % 2) { const a = rim[i], u = [a[0] - cx, a[2] - cz], l = hypot(...u); out.poly([[a[0] - (u[1] / l) * 0.12 * k, a[1] + 0.05, a[2] + (u[0] / l) * 0.12 * k], [a[0] + (u[1] / l) * 0.12 * k, a[1] + 0.05, a[2] - (u[0] / l) * 0.12 * k], [a[0] + (u[0] / l) * 0.34 * k, a[1] + 0.12 * k, a[2] + (u[1] / l) * 0.34 * k]], { ...o, c: tone(c, 0.05) }); } // prettier-ignore
    }
  };
  const at = (a, b, c) => [x + (a * lean[0] - c * lean[1]) * k, y + b * k, z + (a * lean[1] + c * lean[0]) * k];
  table(...at(-0.3, 2.35, -0.9), 1.05 * k, 0.5 * k, '#2f5a4c'), table(...at(1.0, 2.75, 1.1), 1.35 * k, 0.55 * k, '#3a6850'), table(...at(0.5, 3.3, 0.1), 1.5 * k, 0.7 * k, '#46765a'), table(...at(1.9, 3.35, 0.7), 1.0 * k, 0.5 * k, '#3a6850'); // prettier-ignore
}
/** three of them stand on the edge of the headland */
export function cypresses(out) {
  cypress(out, -24.0, 8.7, -3.2, 1.15, 1, [-0.3, 0.95]), cypress(out, -24.4, 7.6, 4.4, 0.8, 2, [-0.5, 0.85]), cypress(out, -20.3, 0.45, 13.4, 0.95, 4, [0.95, 0.3]); // prettier-ignore
  out.hardBox([-20.2, 1.1, 13.45], [0.34, 1.9, 0.34], { s: 'post' });
}
/** what grows over the edges of the rock and hangs down: a carpet of thick leaves with flowers like small suns, pink and yellow */
export function carpets(out) {
  const on = (x, z, yaw, L, n, cs, seed) => out.in(x, 0, z, yaw, (q) => vine(q, L, 0.12, n, cs, seed, 1.6)),
    pink = ['#e2459c', '#ff8fc8', '#ffd23e'],
    sun = ['#ffd23e', '#ffe88a', '#e2459c'];
  on(-14.95, -5.6, PI / 2 + 0.16, [[0, 3.1, 0.55], [0.7, 3.05, 0.4], [-0.6, 2.95, 0.42], [0.15, 2.45, 0.36], [0.3, 1.95, 0.2]], 17, pink, 3); // prettier-ignore
  on(-15.35, 0.6, PI / 2 - 0.2, [[0, 3.1, 0.5], [0.75, 3.0, 0.45], [1.3, 3.1, 0.3], [0.6, 2.5, 0.3]], 17, sun, 5);
  on(-21.5, 6.6, PI / 2 - 0.1, [[0, 5.4, 0.6], [0.9, 5.7, 0.5], [-0.9, 5.0, 0.45], [0.1, 4.6, 0.4], [0.3, 4.0, 0.25]], 15, pink, 7);
  on(-12.9, -9.2, PI / 2 + 0.1, [[0.9, 3.35, 0.4], [0.2, 3.45, 0.3], [1.0, 2.8, 0.26]], 17, pink, 9);
}
export function palms(out) {
  palm(out, 18.7, 0, 11.7, 6.3, { lean: [-0.6, -0.9], seed: 4, k: 1.25 });
  palm(out, -3.3, 0, 13.3, 7.6, { lean: [-0.7, -0.9], seed: 9, k: 1.2 });
  palm(out, -10.6, 0, 13.4, 6.6, { lean: [0.8, -0.3], seed: 13, k: 1.15 });
}
/** a row of them along the highway, seen against the hills */
export function palmsFar(out) {
  [[-52, 9.5], [-33, 11], [-24, 8.6], [2, 10.4], [9, 8.8], [27, 11.2], [44, 9.4], [71, 10.8]].forEach(([x, h], i) => palm(out, x, TOP, 38.9 + (i % 2), h, { far: 1, k: 1.5, seed: i + 2, r: 0.2, lean: [0.9 * (i % 2 ? 1 : -1), 0] })); // prettier-ignore
}
// ---------- small things ----------
/** two sandals, side by side or as they were kicked off. k: size */
export function sandals(out, x, z, yaw, c, k = 1, y, kick = 0) {
  out.in(x, y ?? sandAt(x, z) + 0.012, z, yaw, (q) => {
    for (const s of [-1, 1]) q.in(s * 0.065 * k + kick * s * 0.05, 0, kick * s * 0.12, kick * s * 0.7, (o) => {
      const p = arc(0, 0, 0.045 * k, 0, 2 * PI, 9, 0.125 * k).slice(0, -1);
      floorOn(o, p.map(([u, v]) => [u * 1.12, v * 1.05]), tone(c, -0.35), 0.004), floorOn(o, p, c, 0.024);
      for (const e of [-1, 1]) o.rod([0, 0.026, -0.06 * k], [e * 0.042 * k, 0.04, 0.02 * k], 0.007 * k, S(C.white, { seg: 4 }));
    });
  }); // prettier-ignore
}
/** a towel lying on the sand: a wavy piece of cloth with stripes, one corner turned over */
export const towel = (out, x, z, a, cs, o = {}) =>
  on(out, x, z, a, (q) => {
    const [w, l] = o.size || [0.45, 0.95], n = 9, Y = (i) => 0.035 + 0.02 * (1 + sin(i * 1.9 + x)); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const [u, v] = [-l + (2 * l * i) / n, -l + (2 * l * (i + 1)) / n], e = 0.03 * sin(i * 1.4 + z), f = 0.03 * sin((i + 1) * 1.4 + z); // prettier-ignore
      q.poly([[-w + e, Y(i + 1), v], [w + e, Y(i + 1), v], [w + f, Y(i), u], [-w + f, Y(i), u]], W(cs[(o.by || [0, 1, 0, 0, 2, 0, 0, 1, 0])[i] % cs.length]));
    }
    q.poly([[w + 0.02, 0.06, l], [w - 0.26, 0.1, l], [w + 0.02, 0.09, l - 0.3]], W(tone(cs[0], -0.25), { two: 1 }));
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) floorOn(q, rect(-w + 0.04 + i * 0.115, s * l - 0.03, -w + 0.055 + i * 0.115, s * l + 0.05), cs[1], 0.05); // prettier-ignore
  });
const bucket = (out, x, z, c, k = 1, y) => {
  const Y = y ?? sandAt(x, z);
  out.lathe([x, Y, z], [[0.1 * k, 0], [0.14 * k, 0.23 * k], [0.15 * k, 0.24 * k], [0.13 * k, 0.24 * k], [0.12 * k, 0.17 * k], [0, 0.17 * k, C.sand3]], W(c, { seg: 11 })); // prettier-ignore
  const A = arc(0, 0.22 * k, 0.14 * k, 0.1, PI - 0.1, 7);
  for (let i = 0; i < 7; i++) out.rod([x + A[i][0], Y + A[i][1], z + 0.02], [x + A[i + 1][0], Y + A[i + 1][1], z + 0.02], 0.007, S(C.white, { seg: 4 })); // prettier-ignore
};
/** a spade stuck in the sand */
const spade = (out, x, z, a, c, k = 1) =>
  on(out, x, z, a, (q) => {
    q.rod([0, 0.12 * k, 0], [0.12 * k, 0.62 * k, 0], 0.016 * k, W(c, { seg: 5 })), q.rod([0.05 * k, 0.64 * k, 0], [0.19 * k, 0.6 * k, 0], 0.016 * k, W(c, { seg: 5 })); // prettier-ignore
    q.prism([[-0.1 * k, -0.05], [0.03 * k, -0.08], [0.1 * k, 0.16 * k], [-0.03 * k, 0.2 * k]], -0.01, 0.01, W(c));
  });
const cooler = (out, x, z, a, c, open = 0) =>
  on(out, x, z, a, (q) => {
    q.span([-0.31, 0, -0.19], [0.31, 0.32, 0.19], { m: 'wall', c, s: 'wood' });
    flat(q, rect(-0.27, 0.07, 0.27, 0.2), 0.194, tone(c, 0.55));
    if (!open) q.span([-0.33, 0.32, -0.21], [0.33, 0.41, 0.21], { m: 'wall', c: C.white, s: 'wood' });
    else {
      q.box([0, 0.55, -0.25], [0.64, 0.42, 0.07], W(C.white, { pitch: -0.2 })), q.box([0, 0.3, 0], [0.56, 0.05, 0.32], W('#dff2f6'));
      for (let i = 0; i < 6; i++) q.lathe([-0.2 + i * 0.08, 0.3, -0.05 + (i % 2) * 0.1], [[0.032, 0], [0.032, 0.1], [0.012, 0.15], [0.012, 0.18], [0, 0.18]], W([HUE.red, '#ffc93f', '#4fa36a'][i % 3], { seg: 7 })); // prettier-ignore
    }
    const A = arc(0, 0.26, 0.34, 0.25, PI - 0.25, 6, 0.3);
    for (let i = 0; i < 6; i++) q.rod([A[i][0], A[i][1], 0.21], [A[i + 1][0], A[i + 1][1], 0.21], 0.011, W(C.white, { seg: 4 }));
  });
const bag = (out, x, z, a, c, c2) =>
  on(out, x, z, a, (q) => {
    q.prism([[-0.24, 0], [0.24, 0], [0.28, 0.36], [-0.27, 0.33]], -0.1, 0.1, W(c));
    flat(q, rect(-0.26, 0.1, 0.26, 0.17), 0.106, c2), flat(q, rect(-0.26, 0.22, 0.26, 0.25), 0.106, c2);
    for (const s of [0.09, -0.09]) for (const e of [-1, 1]) q.rod([e * 0.13, 0.34, s], [e * 0.06, 0.58, s * 0.6], 0.012, S(c2, { seg: 4 }));
    q.box([-0.08, 0.4, 0], [0.16, 0.2, 0.05], W(HUE.butter, { roll: 0.2 })), q.rod([0.12, 0.3, 0], [0.16, 0.52, 0], 0.045, W(C.teal, { seg: 8 }));
  });
/** a low folding chair with a striped seat */
const lowChair = (out, x, z, a, cs) =>
  on(out, x, z, a, (q) => {
    for (const s of [-0.29, 0.29]) q.rod([s, 0.02, 0.34], [s, 0.86, -0.42], 0.018, W(POST2, { seg: 5 })), q.rod([s, 0.02, -0.34], [s, 0.42, 0.28], 0.018, W(POST2, { seg: 5 })); // prettier-ignore
    for (const y of [0.42, 0.85]) q.rod([-0.31, y, y > 0.5 ? -0.41 : 0.28], [0.31, y, y > 0.5 ? -0.41 : 0.28], 0.02, W(POST2, { seg: 5 }));
    const L = [[0.42, 0.28], [0.27, 0.06], [0.25, -0.1], [0.5, -0.24], [0.85, -0.41]];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) q.poly([[-0.27 + j * 0.108, L[i][0], L[i][1]], [-0.162 + j * 0.108, L[i][0], L[i][1]], [-0.162 + j * 0.108, L[i + 1][0], L[i + 1][1]], [-0.27 + j * 0.108, L[i + 1][0], L[i + 1][1]]], W(cs[j % 2], { two: 1 })); // prettier-ignore
  });
const ball = (out, x, z, r, cs, y) => {
  const Y = (y ?? sandAt(x, z)) + r * 0.94;
  out.ball([x, Y, z], r, W(cs[0], { seg: 12, rings: 8 }));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) {
    const p = (t, s) => { const a = i * 2.09 + s, b = 0.25 + t * 2.6; return [x + sin(b) * cos(a) * r * 1.015, Y + cos(b) * r * 1.015, z + sin(b) * sin(a) * r * 1.015]; }; // prettier-ignore
    out.poly([p(j / 5, 0.5), p((j + 1) / 5, 0.5), p((j + 1) / 5, -0.02), p(j / 5, -0.02)], S(cs[1 + (i % (cs.length - 1))], { two: 1 }));
  } // prettier-ignore
};
/** feet that have walked along a line of points; wheels: a car. side by side, every one a little different */
export function tracks(out, L0, o = {}) {
  const L = L0.map(([x, z]) => [x, Math.max(z, -9.9)]); // where the water comes there are none
  const c = o.c || tone(C.sand3, -0.05);
  let s = 0;
  for (let i = 0; i < L.length - 1; i++) {
    const [a, b] = [L[i], L[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], go = o.wheels ? 0.34 : (o.go || 0.62) / 1; // prettier-ignore
    for (let d = go / 2; d < l; d += go, s++) {
      const x = a[0] + u[0] * d, z = a[1] + u[1] * d; // prettier-ignore
      if (o.wheels) for (const w of [-0.72, 0.72]) {
        const X = x - u[1] * w, Z = z + u[0] * w, y = sandAt(X, Z) + 0.043, q = (f, g) => [X + u[0] * f - u[1] * g, Z + u[1] * f + u[0] * g]; // prettier-ignore
        floorOn(out, [q(-0.13, -0.11), q(0.02, 0), q(-0.13, 0.11), q(-0.05, 0.11), q(0.1, 0), q(-0.05, -0.11)].slice(0, 6), c, y, { m: 'mark' });
      } else {
        const e = (s % 2 ? 1 : -1) * 0.1 * (o.k || 1), X = x - u[1] * e, Z = z + u[0] * e, k = o.k || 1, y = sandAt(X, Z) + 0.043; // prettier-ignore
        floorOn(out, arc(0, 0, 1, 0, 2 * PI, 8).slice(0, -1).map(([p, q]) => [X + u[0] * p * 0.12 * k - u[1] * q * 0.05 * k, Z + u[1] * p * 0.12 * k + u[0] * q * 0.05 * k]), c, y, { m: 'mark' }); // prettier-ignore
      } // prettier-ignore
    }
  }
}
/** a wet suit hung over a board to dry: it looks like somebody very tired */
function suit(out, c = '#2f3558', c2 = C.teal) {
  const limb = (a, b, r, r2, k = c) => out.rod(a, b, r, W(k, { r2, seg: 7 }));
  out.box([0, 1.32, 0.12], [0.42, 0.62, 0.12], W(c)), out.box([0, 1.32, 0.183], [0.1, 0.6, 0.01], W(c2));
  for (const s of [-1, 1]) limb([s * 0.22, 1.56, 0.12], [s * 0.4, 1.08, 0.2], 0.075, 0.05), limb([s * 0.4, 1.08, 0.2], [s * 0.36, 0.8, 0.22], 0.05, 0.045, c2), limb([s * 0.11, 1.04, 0.12], [s * 0.14, 0.42, 0.2], 0.1, 0.06); // prettier-ignore
}
/** sand that hands have patted into shape: w wide, h high, d deep, its foot at y, its upper edges round */
function heap(out, x, y, z, w, h, d, c, r = 0.12) {
  const p = (k) => { const a = w / 2 - k, R = Math.min(r, h * 0.8); return [[-a - 0.05, y], [a + 0.05, y], ...arc(x * 0 + a - R, y + h - k - R, R, 0, PI / 2, 4), ...arc(-a + R, y + h - k - R, R, PI / 2, PI, 4)].map(([u, v]) => [x + u, v]); }; // prettier-ignore
  out.prism(p(0), z - d / 2 + 0.05, z + d / 2 - 0.05, W(c)), out.prism(p(0.05), z - d / 2, z + d / 2, W(tone(c, 0.06)));
}
export function left(out) {
  // ---- a sofa made of sand, with a set made of sand before it: it shows the sea
  on(out, 7.5, 9.6, -0.75, (q) => {
    const c = '#dcb88e', c2 = '#e8c89e', c3 = '#c99f78'; // prettier-ignore
    blob(q, 0, 0.1, 2.0, 1.6, C.sand3, 0.02, 4), blob(q, 0.1, 0.9, 1.5, 0.7, C.sand2, 0.026, 7);
    heap(q, 0, 0, -0.05, 1.9, 0.44, 0.86, c), heap(q, 0, 0, -0.52, 2.15, 1.02, 0.36, c3, 0.24);
    for (const s of [-1, 1]) heap(q, s * 1.0, 0, -0.02, 0.36, 0.74, 1.02, c, 0.17);
    for (const x of [-0.42, 0.42]) heap(q, x, 0.4, 0.04, 0.8, 0.17, 0.74, c2, 0.07), heap(q, x, 0.5, -0.3, 0.76, 0.46, 0.2, c2, 0.16);
    q.hardBox([0, 0.24, 0.0], [2.2, 0.48, 0.95], { s: 'sand' }), q.hardBox([0, 0.5, -0.5], [2.2, 1.0, 0.34], { s: 'sand' });
    // lines drawn with a finger, shells for buttons, sand that has come down
    for (let i = 0; i < 7; i++) flat(q, disc(-0.78 + i * 0.26, 0.2 + (i % 2) * 0.05, 0.036, 7), 0.386, ['#fff3e0', '#ffc9b0'][i % 2]);
    flat(q, rect(-0.84, 0.36, 0.84, 0.375), 0.386, c3);
    for (const s of [-1, 1]) flat(q, disc(s * 1.0, 0.56, 0.09, 12), 0.496, c3), flat(q, disc(s * 1.0, 0.56, 0.05, 10), 0.5, c); // prettier-ignore
    const r = dice(12);
    for (let i = 0; i < 15; i++) { const a = r() * 6.3, k = r.in(0.06, 0.16); q.lathe([cos(a) * 1.35, 0, sin(a) * 0.95], [[k * 1.4, 0], [k * 0.8, k * 0.5], [0, k * 0.6]], W(r.of([c, c2]), { seg: 7 })); } // prettier-ignore
    q.box([-0.5, 0.78, -0.1], [0.36, 0.34, 0.13], W(HUE.pink, { roll: 0.3, pitch: -0.3 })), q.box([0.55, 0.59, 0.12], [0.3, 0.03, 0.2], W(HUE.red, { yaw: 0.3 })); // prettier-ignore
    hat(q, 1.0, 0.86, 0.5, 0.16, C.teal);
  });
  on(out, 6.35, 7.95, -0.75 + PI, (q) => {
    // an old picture frame is its glass: one looks through it at the water
    const c = '#dcb88e', c2 = '#e8c89e', c3 = '#c99f78'; // prettier-ignore
    blob(q, 0, 0, 1.1, 0.6, C.sand3, 0.02, 4);
    heap(q, 0, 0, 0, 1.4, 0.44, 0.5, c3);
    for (const x of [-0.52, 0.52]) q.box([x, 0.76, 0], [0.2, 0.72, 0.3], W(c)); // prettier-ignore
    q.box([0, 0.47, 0], [1.24, 0.16, 0.3], W(c)), heap(q, 0, 1.03, 0, 1.26, 0.18, 0.32, c2, 0.08);
    for (const z of [0.156, -0.156]) { const f = [[-0.42, 0.55, 0.42, 0.6], [-0.42, 0.98, 0.42, 1.03], [-0.46, 0.55, -0.41, 1.03], [0.41, 0.55, 0.46, 1.03]]; for (const e of f) q.box([(e[0] + e[2]) / 2, (e[1] + e[3]) / 2, z], [e[2] - e[0], e[3] - e[1], 0.02], W(POST2)); } // prettier-ignore
    for (const z of [0.155, -0.155]) for (const y of [0.68, 0.84]) q.ball([0.53, y, z], 0.035, W(HUE.red, { seg: 8, rings: 5 }));
    for (const s of [-1, 1]) q.rod([0, 1.18, 0], [s * 0.32, 1.66, 0], 0.012, W('#a98a78', { seg: 4 })), q.ball([s * 0.32, 1.68, 0], 0.035, W('#fff3e0', { seg: 7, rings: 5 })); // prettier-ignore
    q.hardBox([0, 0.58, 0], [1.4, 1.16, 0.4], { s: 'sand' });
  });
  spade(out, 9.0, 9.2, 0.4, HUE.red, 1.3), bucket(out, 8.8, 8.6, HUE.cobalt, 1.2), bucket(out, 9.2, 8.8, HUE.butter, 0.9);
  // ---- where the boards begin everybody takes off their shoes: a family, from the largest to the smallest, and one who came alone and in a hurry
  [[C.teal, 1.25], [HUE.red, 1.05], [HUE.butter, 0.9], [HUE.pink, 0.72], ['#4fa36a', 0.55]].reduce((x, [c, k]) => (sandals(out, x, 10.9, PI + 0.05, c, k), x + 0.13 + k * 0.17), 14.35); // prettier-ignore
  sandals(out, 11.2, 12.2, 2.2, HUE.cobalt, 1.1, undefined, 1);
  // ---- a board stuck in the sand, a suit drying on it, the bag, a towel
  out.in(10.1, 0, 5.0, 0.45, (q) => (boardUp(q, 0, 0, 0, 0, 2.35, [HUE.butter, HUE.red, C.white], { lean: -0.09, s: null }), suit(q))); // prettier-ignore
  boardUp(out, 10.85, 0, 4.75, 0.35, 1.9, [C.mint, C.white, C.navy], { lean: 0.1, s: null });
  out.hardBox([10.4, 0.9, 4.9], [1.3, 1.8, 0.3], { s: 'board', yaw: 0.45 });
  bag(out, 9.5, 4.7, 0.9, '#f4dcb0', HUE.red), towel(out, 13.2, 9.6, 0.5, [HUE.pink, C.white, HUE.butter]);
  // ---- three friends: towels side by side, cards half played, a radio, drinks in ice
  shadeOf(out, 11.6, 2.2, [C.teal, '#fbeed6'], 2.4);
  towel(out, 10.4, 3.0, 0.5, [HUE.pink, C.white, HUE.butter]), towel(out, 11.5, 3.6, 0.42, [C.butter, HUE.coral, C.white], { by: [0, 1, 0, 1, 0, 1, 0, 1, 0] }), towel(out, 12.6, 4.1, 0.55, [C.teal, C.white, HUE.red]); // prettier-ignore
  cooler(out, 12.9, 2.6, -0.4, HUE.red, 1), bag(out, 10.4, 1.7, 0.4, C.navy, HUE.butter);
  on(out, 11.0, 2.4, 0.3, (q) => { for (let i = 0; i < 7; i++) q.in(-0.3 + (i % 4) * 0.13, 0.03 + i * 0.002, ((i / 4) | 0) * 0.2, 0.3 * sin(i * 3), (o) => { floorOn(o, rect(-0.045, -0.065, 0.045, 0.065), C.white, 0), floorOn(o, disc(0, 0, 0.02, 6), i % 2 ? HUE.red : HUE.navy, 0.003); }); }); // prettier-ignore
  on(out, 11.9, 1.5, 2.6, (q) => {
    q.box([0, 0.15, 0], [0.44, 0.28, 0.13], W(HUE.red)), flat(q, rect(-0.19, 0.05, 0.02, 0.25), 0.07, POST3), flat(q, rect(0.06, 0.17, 0.19, 0.25), 0.07, C.white), flat(q, disc(0.125, 0.1, 0.035, 9), 0.07, HUE.butter), q.rod([0.18, 0.28, 0], [0.34, 0.72, -0.04], 0.007, S('#8a7f92', { seg: 4 })); // prettier-ignore
  });
  // ---- a board that has just been in the water, and the prints of who carried it
  boardUp(out, 7.35, sandAt(7.35, -9.9), -9.9, 0.3, 2.3, ['#fff1d6', HUE.red, C.teal], { lean: -0.06 }), tracks(out, [[6.4, -10.0], [6.0, -7.4], [6.2, -5.6]]);
  // ---- the one who comes alone: a low chair, a knitted jacket over it, a thermos, a book, binoculars, bread for the gulls that says it is not for the gulls
  lowChair(out, -3.3, -8.6, 2.7, [C.teal2, '#fbeed6']);
  on(out, -4.0, -8.5, 0.5, (q) => { q.lathe([0, 0, 0], [[0.06, 0], [0.06, 0.24], [0.05, 0.27], [0.055, 0.34], [0, 0.34]], W('#c9304a', { seg: 10 })), q.lathe([0.2, 0, 0.1], [[0.035, 0], [0.045, 0.08], [0, 0.07, '#7a4a3c']], W(C.white, { seg: 8 })), q.box([-0.1, 0.03, 0.32], [0.2, 0.05, 0.28], W(HUE.cobalt, { yaw: 0.4 })), q.box([-0.1, 0.058, 0.32], [0.05, 0.004, 0.32], W(HUE.butter, { yaw: 0.4 })); }); // prettier-ignore
  // ---- two who dig: a hole deeper than their dog, the hill beside it, a canal to the sea that is nearly there
  blob(out, 0.0, -10.1, 0.95, 0.8, C.wet, 0.03, 5), blob(out, 0.05, -10.05, 0.7, 0.55, '#a07f72', 0.036, 6), blob(out, 0.1, -9.98, 0.5, 0.36, '#6fb0b4', 0.042, 7); // prettier-ignore
  on(out, -1.1, -9.7, 0, (q) => q.lathe([0, -0.05, 0], [[0.62, 0], [0.42, 0.2], [0.2, 0.42], [0, 0.48]], W('#d9b38c', { seg: 9 })));
  spade(out, -0.9, -9.6, 1.2, HUE.butter, 1.2), spade(out, 0.9, -9.5, 2.5, HUE.red), bucket(out, 1.0, -10.5, HUE.pink);
  // ---- nine pins: bottles that were empty, a coconut to roll. Seven stand
  for (let i = 0; i < 9; i++) {
    const x = 9.0 + (i % 3) * 0.3 + ((i / 3) | 0) * 0.02, z = -0.9 - ((i / 3) | 0) * 0.3, c = [HUE.red, '#ffc93f', C.teal, C.white, HUE.pink][(i * 2) % 5], L = [[0, 0], [0.05, 0], [0.052, 0.16], [0.02, 0.24], [0.02, 0.29], [0, 0.29]]; // prettier-ignore
    if (i === 4 || i === 6) out.rod([x, 0.05, z], [x + 0.18, 0.05, z - 0.14], 0.05, W(c, { seg: 9 })), out.rod([x + 0.18, 0.05, z - 0.14], [x + 0.25, 0.045, z - 0.19], 0.02, W(C.white, { seg: 7 }));
    else out.lathe([x, 0, z], L, W(c, { seg: 9 })), out.lathe([x, 0.07, z], [[0.054, 0], [0.054, 0.05]], W(C.white, { seg: 9 }));
  }
  out.ball([8.75, 0.11, 0.5], 0.12, W('#7a5048', { seg: 9, rings: 7 })), sandals(out, 8.2, 2.2, 0.3, '#4fa36a', 0.7);
  tracks(out, [[8.5, 2.0], [8.7, 0.7]], { k: 0.6, go: 0.3 });
  // ---- a ring drawn with a stick, for those who are too small for the bowl: two tops lie in it, a stool of sand for the one who counts
  for (let i = 0; i < 30; i++) { const a = (i / 30) * 2 * PI, b = ((i + 1) / 30) * 2 * PI, q = (t, R) => [8.0 + cos(t) * R, 3.0 - 6.6 + sin(t) * R]; floorOn(out, [q(a, 0.9), q(b, 0.9), q(b, 0.97), q(a, 0.97)], '#a98570', 0.03); if (i % 2) floorOn(out, [q(a, 1.0), q(b, 1.0), q(b, 1.06), q(a, 1.05)], C.sand, 0.034); } // prettier-ignore
  blob(out, 8, -3.6, 0.86, 0.86, C.sand3, 0.02, 1);
  for (const [x, z, c, c2, t] of [[7.8, -3.4, HUE.red, HUE.butter, 0.9], [8.35, -3.9, C.teal, HUE.pink, 2.4]]) out.in(x, 0.1, z, t, (q) => q.lathe([0, 0, 0], [[0, 0], [0.02, 0.02], [0.13, 0.09, c], [0.13, 0.12], [0.07, 0.14, c2], [0.025, 0.15], [0.02, 0.2], [0, 0.2]].map((e) => e), W(c, { seg: 12, tilt: [0, 1.0, 0] }))); // prettier-ignore
  // ---- a ball that has rolled away, a frisbee, a shoe the tide has taken once already
  ball(out, 6.6, 3.7, 0.24, [C.white, HUE.red, HUE.cobalt, HUE.butter]), ball(out, 5.0, -8.1, 0.14, ['#fff6e4', HUE.butter, HUE.cobalt]);
  on(out, -6.6, -4.9, 0, (q) => q.lathe([0, 0.02, 0], [[0.14, 0], [0.14, 0.03], [0.1, 0.04], [0, 0.04]], W(HUE.red, { seg: 14 })));
  // ---- a heart of shells with nobody's name in it yet
  on(out, -7.2, 1.2, 1.4, (q) => { for (let i = 0; i < 26; i++) { const t = (i / 26) * 2 * PI, x = 0.034 * 16 * sin(t) ** 3, z = -0.034 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)); q.lathe([x, 0.005, z], [[0.035, 0], [0.028, 0.02], [0, 0.03]], W(['#fff3e0', '#ffc9b0', '#e8a0a8'][i % 3], { seg: 6 })); } }); // prettier-ignore
  // ---- feet and wheels
  tracks(out, [[12.6, 11.4], [9.4, 11.0], [5.4, 10.6]]), tracks(out, [[12.0, 11.8], [10.4, 10.4], [9.3, 9.9]], { k: 0.65, go: 0.4 }), tracks(out, [[12.3, 11.7], [10.8, 10.2], [9.3, 9.5]], { k: 0.6, go: 0.38 }); // prettier-ignore
  tracks(out, [[13.4, 11.9], [13.0, 8.4], [12.2, 4.8]]), tracks(out, [[-5.0, -5.6], [-3.4, -9.2], [-3.0, -13.5]]), tracks(out, [[5.2, -5.4], [2.0, -8.4], [1.0, -13.6]]); // prettier-ignore
  tracks(out, [[-5.0, 5.2], [-8.4, 6.0], [-10.2, 6.3]]), tracks(out, [[-8.0, 0.6], [-13.0, -2.0], [-15.0, -4.2]], { k: 0.8 });
  tracks(out, [[12.2, -9.6], [8.5, -11.9], [3.5, -13.4], [-3.0, -13.0], [-5.0, -12.4]], { wheels: 1 });
}
/** a parasol pushed into the sand, a little on one side, dark underneath */
export function shadeOf(out, x, z, k, a = 0.4) {
  const n = 10,
    y = sandAt(x, z),
    T = [x + 0.32 * sin(a), y + 2.6, z + 0.32 * cos(a)],
    p = (i, R = 1.42, d = 0.46) => {
      const t = (i / n) * 2 * PI;
      return [T[0] + cos(t) * R, T[1] - d - 0.13 * (cos(t) * sin(a) + sin(t) * cos(a)) * R, T[2] + sin(t) * R];
    };
  out.rod([x, y - 0.1, z], [T[0], T[1] + 0.1, T[2]], 0.026, { m: 'wall', c: POST, s: 'post', d: 1 });
  for (let i = 0; i < n; i++) {
    const c = k[i % k.length];
    out.poly([p(i + 1, 0.8, 0.13), p(i, 0.8, 0.13), T], W(c, { two: 1, back: tone(c, -0.5) })), out.poly([p(i + 1), p(i), p(i, 0.8, 0.13), p(i + 1, 0.8, 0.13)], W(c, { two: 1, back: tone(c, -0.5) })); // prettier-ignore
    const [e, f] = [p(i), p(i + 1)];
    cloth(out, [e, f, [f[0], f[1] - 0.15, f[2]], [e[0], e[1] - 0.15, e[2]]], tone(c, -0.08), { amp: 0.03, ph: i, n: [1, 1] });
    out.rod(p(i, 1.4, 0.48), [T[0], T[1] - 0.05, T[2]], 0.008, S(POST2, { seg: 3, open: 1 }));
  }
}
/** the car park is old: sand blown in, patches, cracks, and what falls out of cars */
export function ground(out) {
  const y = TOP + 0.012,
    r = dice(31),
    A = '#6b6480',
    A2 = '#7b7592';
  for (const [x0, z0, x1, z1, c] of [[8.9, 15.9, 10.6, 17.6, A], [11.8, 18.2, 15.6, 19.4, A2], [13.0, 16.9, 14.1, 17.7, A], [-1.6, 16.2, 0.4, 19.3, A2], [-13.0, 20.0, -9.2, 20.9, A], [4.0, 19.9, 6.2, 21.0, A]]) floorOn(out, [[x0, z0 + 0.08], [x1 - 0.1, z0], [x1, z1 - 0.1], [x0 + 0.12, z1]], c, y); // prettier-ignore
  const crack = (L) => {
    for (let i = 0; i < L.length - 1; i++) {
      const [a, b] = [L[i], L[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), u = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], w = [i ? 0.022 : 0.004, i < L.length - 2 ? 0.022 : 0.004]; // prettier-ignore
      floorOn(out, [[a[0] - u[0] * w[0], a[1] - u[1] * w[0]], [a[0] + u[0] * w[0], a[1] + u[1] * w[0]], [b[0] + u[0] * w[1], b[1] + u[1] * w[1]], [b[0] - u[0] * w[1], b[1] - u[1] * w[1]]], '#4f4668', y + 0.004); // prettier-ignore
    }
  };
  crack([[10.2, 15.7], [10.7, 16.6], [10.3, 17.5], [11.2, 18.4], [11.0, 19.8]]), crack([[10.7, 16.6], [11.8, 17.0], [12.4, 17.9]]), crack([[16.4, 15.9], [15.9, 17.2], [16.6, 18.2]]), crack([[-6, 15.8], [-5.4, 17.4], [-6.1, 19.2], [-5.2, 20.8]]), crack([[1, 20.8], [0.2, 19.6], [0.8, 18.0]]); // prettier-ignore
  // sand the wind has carried up the steps and along the wall
  for (const [x, z, a, b, s] of [[12.9, 14.9, 1.75, 0.5, 1], [13.8, 15.5, 1.2, 0.4, 2], [10.2, 14.98, 1.3, 0.26, 3], [16.4, 14.98, 1.6, 0.24, 4], [6.0, 14.98, 1.4, 0.2, 5], [1.0, 14.98, 2.2, 0.24, 6], [-8, 14.98, 1.8, 0.24, 7], [20.2, 15.2, 0.8, 0.6, 8]]) blob(out, x, z, a, b, C.sand2, y + 0.008 + s * 0.0005, s), blob(out, x + 0.1, z - 0.02, a * 0.72, b * 0.62, C.sand, y + 0.022, s + 2); // prettier-ignore
  // blocks for the wheels, spots of oil
  for (let x = -18.2; x < 17; x += 2.8) if (x < 11 || x > 15) out.box([x + 1.4 - 1.35, TOP + 0.06, WALL + 1.22], [1.7, 0.12, 0.16], W('#cbbcb4', { cap: '#ddd0c4' })); // prettier-ignore
  for (const [x, z] of [[9.6, 18.6], [-0.2, 17.6], [14.8, 19.9], [-7.2, 18.3]]) blob(out, x, z, 0.3, 0.22, '#5c5474', y + 0.003, x), blob(out, x + 0.3, z + 0.24, 0.1, 0.08, '#5c5474', y + 0.003, z);
  // a skateboard upside down, a cup, a lost glove for somebody with cold hands
  out.in(14.9, TOP, 16.4, 0.7, (q) => {
    q.box([0, 0.1, 0], [0.76, 0.02, 0.2], { m: 'wall', c: C.teal, cap: POST3, s: 'wood', d: 1 });
    for (const s of [-1, 1]) q.box([s * 0.42, 0.115, 0], [0.12, 0.02, 0.19], W(POST3, { roll: s * 0.35 })), q.rod([s * 0.25, 0.045, -0.09], [s * 0.25, 0.045, 0.09], 0.03, W(HUE.butter, { seg: 8 })); // prettier-ignore
  });
  // on the wall: a towel, somebody's small cap, a jar with a crab who will be let go at five
  const H = TOP + 0.62;
  for (const [x, cs] of [[10.4, [HUE.butter, HUE.red]], [15.6, [C.teal, C.white]], [-6.4, [HUE.pink, C.white]]]) for (let i = 0; i < 6; i++) { const u = x - 0.36 + i * 0.12, c = cs[i % 2]; out.poly([[u, H + 0.012, WALL + 0.25], [u + 0.12, H + 0.012, WALL + 0.25], [u + 0.12, H + 0.012, WALL - 0.03], [u, H + 0.012, WALL - 0.03]], W(c)); for (const [z, l, s] of [[WALL + 0.255, 0.5, 1], [WALL - 0.035, 0.42, -1]]) cloth(out, s > 0 ? [[u, H + 0.012, z], [u + 0.12, H + 0.012, z], [u + 0.12, H - l, z + 0.03], [u, H - l, z + 0.03]] : [[u + 0.12, H + 0.012, z], [u, H + 0.012, z], [u, H - l, z - 0.03], [u + 0.12, H - l, z - 0.03]], c, { amp: 0.02, ph: i * 0.3, n: [1, 3] }); } // prettier-ignore
  // on the pier beside the steps: flippers, a mask, somebody's straw hat and what they were reading
  out.in(14.95, H + 0.075, WALL + 0.1, 0.4, (q) => { for (const s of [-1, 1]) q.prism([[-0.05, 0], [0.05, 0], [0.13, 0.03], [-0.13, 0.03]], -0.02, 0.02, W(C.teal)), q.poly([[s * 0.09 - 0.04, 0.02, 0.1], [s * 0.09 + 0.04, 0.02, 0.1], [s * 0.09 + 0.09, 0.03, -0.26], [s * 0.09 - 0.09, 0.03, -0.26]], W(s > 0 ? C.teal2 : C.teal, { two: 1 })); }); // prettier-ignore
  out.lathe([15.7, H + 0.01, WALL + 0.12], [[0.23, 0.02], [0.22, 0.035], [0.12, 0.03, HUE.red], [0.12, 0.07, HUE.red], [0.12, 0.07, '#efc985'], [0.1, 0.14, '#efc985'], [0, 0.16]], W('#efc985', { seg: 16 })); // prettier-ignore
  sandals(out, 16.5, WALL + 0.12, 0.2, HUE.red, 0.8, H + 0.01);
  void r;
}
/** where one leaves the boards: a post that shows the way with arms cut from old boards, and today's news from the tower */
export function post(out) {
  out.in(15.0, 0, 8.7, 0.25, (q) => {
    q.rod([0, -0.3, 0], [0.05, 2.95, 0], 0.075, { ...W(POST, { seg: 7, r2: 0.06 }), s: 'post' });
    [['Water', 2.62, 1.45, HUE.red], ['Tower 11', 2.32, 2.13, C.teal], ['Lunch', 2.02, 2.77, HUE.butter], ['Boats', 1.72, 0.85, HUE.pink]].forEach(([t, y, yaw, c]) => // prettier-ignore
      q.in(0.045, y, 0, yaw, (o) => {
        const s = tone(c, -0.3), p = [[0.05, -0.12], [0.86, -0.11], [1.04, 0.01], [0.86, 0.12], [0.03, 0.1]]; // prettier-ignore
        o.prism(p, -0.018, 0.018, W(c)), void s;
        o.in(0.46, 0, 0.024, 0, (e) => sign(e, 'arm ' + t, 0, 0, 0, 0.74)), o.in(0.46, 0, -0.024, PI, (e) => sign(e, 'arm ' + t, 0, 0, 0, 0.74)); // prettier-ignore
      }));
    float(q, -0.16, 1.32, 0.02, 0.1, '#3f9f8f', 1.6), bar(q, [0.03, 1.6, 0], [-0.18, 1.6, 0.02], 0.014, POST2);
    for (let i = 0; i < 4; i++) q.rod([0.03 + 0.09 * cos(i * 1.6), 1.0 + i * 0.03, 0.09 * sin(i * 1.6)], [0.03 + 0.09 * cos(i * 1.6 + 1.6), 1.03 + i * 0.03, 0.09 * sin(i * 1.6 + 1.6)], 0.018, S('#d9bd94', { seg: 4 })); // prettier-ignore
  });
  out.in(15.9, 0, 11.7, -0.55, (q) => {
    for (const s of [-1, 1]) bar(q, [s * 0.52, -0.2, 0.1], [s * 0.47, 1.75, -0.06], 0.04, POST), bar(q, [s * 0.5, -0.2, -0.45], [s * 0.47, 1.5, -0.05], 0.03, POST2); // prettier-ignore
    q.box([0, 1.08, 0], [1.06, 1.2, 0.05], { m: 'wall', c: POST, s: 'wood', pitch: -0.08 });
    q.in(0, 0, 0.0, 0, (o) => sign(o, 'news', 0, 1.08, 0.075, 0.96));
  });
}
const paintOn = flat;
/** the wall as the beach sees it: every slab was painted by another class of the school up the road */
export function mural(out) {
  const K = [['#2f8fb0', '#7fd0cc'], ['#ffb84a', '#fff0c8'], ['#d8486a', '#ffc4a8'], ['#23688f', '#59b4c4'], ['#5aa06a', '#d8e8a0'], ['#7a5aa8', '#e0b8e0']], // prettier-ignore
    H = TOP + 0.56,
    seg = (x0, x1, n, k0) => {
      for (let i = 0; i < n; i++) {
        const w = (x1 - x0) / n - 0.36, m = x0 + ((x1 - x0) * (i + 0.5)) / n, [c, c2] = K[(i + k0) % 6], L = w / 2, z = 0.004; // prettier-ignore
        out.in(m, 0, WALL - 0.022, PI, (q) => {
          const K1 = (H - 0.02) / 1.11, l = L / K1, w = 2 * l, flat = (o, p, ...e) => paintOn(o, p.map(([x, y]) => [x * K1, y * K1]), ...e); // drawn a metre high, painted as high as the wall is
          flat(q, rect(-l, 0.02, l, 1.11), z, c);
          const kind = (i + k0) % 6;
          if (kind === 0 || kind === 3) {
            // waves and a fish that smiles
            for (let j = 0; j < 9; j++) flat(q, arc(-l + ((j + 0.5) * w) / 9, 0.02, w / 18, 0, PI, 7, 0.16), z + 0.004, c2);
            for (const [x, y, k, f] of kind ? [[-0.6, 0.62, 0.32, HUE.butter], [0.55, 0.72, 0.22, HUE.red]] : [[0.1, 0.62, 0.44, HUE.coral]]) flat(q, disc(x, y, k, 14, k * 0.6), z + 0.008, f), flat(q, [[x + k * 0.8, y], [x + k * 1.5, y - k * 0.5], [x + k * 1.35, y], [x + k * 1.5, y + k * 0.5]], z + 0.008, f), flat(q, disc(x - k * 0.5, y + k * 0.12, k * 0.14, 9), z + 0.012, C.white), flat(q, disc(x - k * 0.52, y + k * 0.12, k * 0.07, 8), z + 0.016, HUE.navy), flat(q, arc(x - k * 0.55, y - k * 0.1, k * 0.2, PI * 1.1, PI * 1.9, 5), z + 0.012, HUE.red2); // prettier-ignore
          } else if (kind === 1) {
            // the sun with many arms
            for (let j = 0; j < 9; j++) { const t = (j / 8) * PI; flat(q, [[cos(t + 0.09) * 0.5, 0.1 + sin(t + 0.09) * 0.42], [cos(t - 0.09) * 0.5, 0.1 + sin(t - 0.09) * 0.42], [cos(t) * 1.15, 0.1 + sin(t) * 0.95]].reverse(), z + 0.004, HUE.red); } // prettier-ignore
            flat(q, arc(0, 0.06, 0.55, 0, PI, 14, 0.6), z + 0.008, c2);
            for (const s of [-1, 1]) flat(q, disc(s * 0.17, 0.36, 0.05, 8), z + 0.012, HUE.navy); // prettier-ignore
            flat(q, arc(0, 0.25, 0.16, PI, 2 * PI, 8), z + 0.012, HUE.red);
          } else if (kind === 2) {
            // hands, all of a class
            const r = dice(i + 5);
            for (let j = 0; j < 9; j++) { const x = -l + 0.2 + ((j % 5) * (w - 0.4)) / 4.4 + (j > 4 ? 0.2 : 0), y = j > 4 ? 0.3 : 0.76, f = r.of([C.white, HUE.butter, '#ffb0c0', C.mint]), t = r.in(-0.4, 0.4); flat(q, disc(x, y, 0.075, 9), z + 0.004, f); for (let e = 0; e < 5; e++) { const b = PI / 2 + t + (e - 2) * 0.42; flat(q, [[x + cos(b - 0.25) * 0.06, y + sin(b - 0.25) * 0.06], [x + cos(b) * 0.16 + sin(b) * 0.016, y + sin(b) * 0.16 - cos(b) * 0.016], [x + cos(b) * 0.16 - sin(b) * 0.016, y + sin(b) * 0.16 + cos(b) * 0.016], [x + cos(b + 0.25) * 0.06, y + sin(b + 0.25) * 0.06]], z + 0.004, f); } } // prettier-ignore
          } else if (kind === 4) {
            // a ship under sail
            flat(q, rect(-l, 0.02, l, 0.3), z + 0.004, '#2f7f9c'), flat(q, [[-0.5, 0.42], [-0.35, 0.22], [0.4, 0.22], [0.6, 0.42]], z + 0.008, HUE.red), flat(q, [[0.05, 0.46], [0.5, 0.5], [0.05, 1.06]], z + 0.008, C.white), flat(q, [[-0.03, 0.46], [-0.03, 0.96], [-0.42, 0.5]], z + 0.008, HUE.butter); // prettier-ignore
          } else {
            // somebody with eight arms who plays with four tops
            flat(q, disc(0, 0.68, 0.27, 16, 0.3), z + 0.008, HUE.coral);
            for (const s of [-1, 1]) flat(q, disc(s * 0.09, 0.7, 0.05, 9), z + 0.012, C.white), flat(q, disc(s * 0.085, 0.7, 0.026, 8), z + 0.016, HUE.navy); // prettier-ignore
            flat(q, arc(0, 0.6, 0.08, PI, 2 * PI, 7), z + 0.012, HUE.red2);
            for (let j = 0; j < 8; j++) { const s = j < 4 ? -1 : 1, e = j % 4, x1 = s * (0.4 + e * 0.17), y1 = 0.14 + e * 0.12; flat(q, s > 0 ? [[0.1 + e * 0.02, 0.45 + e * 0.05], [x1, y1], [x1 + 0.05, y1 + 0.05], [0.14, 0.58]] : [[-0.1 - e * 0.02, 0.45 + e * 0.05], [-0.14, 0.58], [x1 - 0.05, y1 + 0.05], [x1, y1]], z + 0.006, tone(HUE.coral, -0.08)); if (e % 2) flat(q, disc(x1 + s * 0.04, y1 + 0.12, 0.08, 10, 0.035), z + 0.01, [HUE.butter, C.mint][j % 2]), flat(q, [[x1 + s * 0.04 - 0.03, y1 + 0.11], [x1 + s * 0.04, y1 + 0.04], [x1 + s * 0.04 + 0.03, y1 + 0.11]], z + 0.01, C.white); } // prettier-ignore
          }
        });
      }
    };
  seg(-20.95, 11.15, 6, 1), seg(14.65, 19.2, 1, 3);
}
void [beam, lit, crate, bicycle, POST3, atan2];
