// What stands outside the doors and hangs over them. Things people have made, bought, put down for a moment or forgotten. Pure, runs in node.
import { HUE, tone, dice, beam, flat, rect, disc, floorOn, holdOn } from '../kit/draw.js';
import { easel, crate } from '../kit/things.js';
import { lump, whole, soft, patch as patchOf } from '../kit/pets.js';
import { face } from './hall.js';
import { ware, bar } from './wares.js';
import { C } from './look.js';
/** draws fn(out) without a shadow of its own: for what lies on something that has one. Every shadow is drawn twice, so this is worth it */
const quiet = (out, fn) => {
  const own = out.mesh;
  out.mesh = (o) => own.call(out, o.m === 'prop' ? { ...o, m: 'thin' } : o);
  fn(out);
  delete out.mesh;
};
const patch = (out, ...a) => quiet(out, (q) => patchOf(q, ...a));
const { PI, cos, sin, abs, max, min, round } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  thin = (c, o) => ({ m: 'thin', c, s: null, ...o }),
  glow = (c, o) => ({ m: 'glow', c, s: null, ...o });
/** a sign on an iron arm that stands out into the hall: a picture instead of a word, on both sides */
export function blade(out, x, name, c, o = {}) {
  const y = o.y || 2.17,
    z = 0.5,
    r = 0.3;
  out.rod([x, y + 0.4, 0], [x, y + 0.4, z + 0.3], 0.022, W(C.plate, { seg: 5 }));
  out.rod([x, y + 0.12, 0], [x, y + 0.38, z - 0.18], 0.014, W(C.plate, { seg: 5 }));
  for (const e of [-0.16, 0.16]) out.rod([x, y + 0.4, z + e], [x, y + 0.24, z + e], 0.009, thin(C.plate, { seg: 3, open: 1 })); // prettier-ignore
  const D = disc(0, 0, r, 18);
  for (let i = 0; i < 18; i++) { const [a, b] = [D[i], D[(i + 1) % 18]]; out.poly([[x - 0.03, y + a[1], z + a[0]], [x - 0.03, y + b[1], z + b[0]], [x + 0.03, y + b[1], z + b[0]], [x + 0.03, y + a[1], z + a[0]]], W('#ffc24a', { two: 1 })); } // prettier-ignore
  for (const s of [-1, 1])
    out.in(x + s * 0.03, y, z, (s * PI) / 2, (q) => {
      flat(q, D, 0.001, '#ffc24a'), flat(q, disc(0, 0, r * 0.88, 18), 0.004, c);
      ware(q, name, 0, o.dy ?? -0.17, 0.01, { k: o.k || 1.05, seed: 3, c: o.c1, c2: o.c2 });
    });
}
/** small lamps on bent arms over a name. n from x0 to x1 */
export function necks(out, x0, x1, n, y = 3.24) {
  for (let i = 0; i < n; i++) {
    const x = n > 1 ? x0 + ((x1 - x0) * i) / (n - 1) : (x0 + x1) / 2;
    out.rod([x, y, 0], [x, y + 0.01, 0.3], 0.014, W(C.plate, { seg: 4, open: 1 }));
    out.lathe(
      [x, y - 0.1, 0.32],
      [
        [0.1, 0],
        [0.05, 0.09],
        [0.025, 0.12],
        [0, 0.12],
      ],
      W('#2f2a55', { seg: 9 }),
    );
    face(out, disc(0, 0, 0.088, 9).map(([u, v]) => [x + u, y - 0.098, 0.32 + v]), [x, -9, 0.3], '#fff0b8', { m: 'glow' }); // prettier-ignore
  }
}
/** a paper bag with handles, something soft looks out */
export function bag(out, x, z, yaw, c, k = 1, c2 = '#fff1d6') {
  out.in(x, 0, z, yaw, (q) => {
    const [a, b, h] = [0.15 * k, 0.08 * k, 0.36 * k],
      P = (s, t, v) => [s * a * (v ? 1.06 : 0.96), v ? h : 0, t * b * (v ? 1.1 : 0.95)];
    for (const [s, t, u, v, d] of [[-1, 1, 1, 1, 0], [1, 1, 1, -1, -0.2], [1, -1, -1, -1, -0.12], [-1, -1, -1, 1, 0.12]]) q.poly([P(s, t, 0), P(u, v, 0), P(u, v, 1), P(s, t, 1)], W(tone(c, d))); // prettier-ignore
    for (const [i, u] of [-0.6, 0.05, 0.6].entries()) q.poly([[u * a - 0.06 * k, h * 0.92, 0], [u * a + 0.06 * k, h * 0.92, 0], [u * a + 0.03 * k, h * (1.12 + (i % 2) * 0.1), 0.02]], thin(i % 2 ? '#ffffff' : c2, { two: 1 })); // prettier-ignore
    for (const t of [-1, 1]) { const y = h + 0.12 * k, e = t * b * 1.05; q.rod([-0.06 * k, h, e], [-0.05 * k, y, e], 0.007, thin(HUE.plum, { seg: 3, open: 1 })), q.rod([-0.05 * k, y, e], [0.05 * k, y, e], 0.007, thin(HUE.plum, { seg: 3, open: 1 })), q.rod([0.05 * k, y, e], [0.06 * k, h, e], 0.007, thin(HUE.plum, { seg: 3, open: 1 })); } // prettier-ignore
    flat(q, disc(0, h * 0.5, 0.06 * k, 10), b * 1.09, c2), flat(q, disc(0, h * 0.5, 0.034 * k, 8), b * 1.1, tone(c, -0.25)); // prettier-ignore
  });
}
/** a woven carpet: border, stripes, a row of diamonds */
export function rug(out, x, z, yaw, w, l, cols) {
  const [c, s] = [cos(yaw), sin(yaw)],
    P = (Q) => Q.map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]),
    F = (Q, k, y) => floorOn(out, P(Q), k, y);
  F(rect(-w / 2, -l / 2, w / 2, l / 2), cols[0], 0.01);
  // a border of four strips, and what is woven into the middle: one layer over the ground colour, not five
  for (const s of [-1, 1]) F(rect(min(s * (w / 2 - 0.1), s * (w / 2 - 0.16)), -l / 2 + 0.1, max(s * (w / 2 - 0.1), s * (w / 2 - 0.16)), l / 2 - 0.1), cols[1], 0.016), F(rect(-w / 2 + 0.16, min(s * (l / 2 - 0.1), s * (l / 2 - 0.16)), w / 2 - 0.16, max(s * (l / 2 - 0.1), s * (l / 2 - 0.16))), cols[1], 0.016); // prettier-ignore
  const n = max(2, round(l / 0.55));
  for (let i = 0; i < n; i++) {
    const v = -l / 2 + ((i + 0.5) * l) / n,
      k = w * 0.3;
    F([[-k, v], [0, v - 0.2], [k, v], [0, v + 0.2]], cols[2], 0.022), F([[-k * 0.5, v], [0, v - 0.1], [k * 0.5, v], [0, v + 0.1]], cols[1], 0.028); // prettier-ignore
  }
  for (const e of [-1, 1]) for (let i = 0; i <= 12; i++) { const u = -w / 2 + (i * w) / 12; F(rect(u - 0.012, e * (l / 2 + 0.035) - 0.035, u + 0.012, e * (l / 2 + 0.035) + 0.035), '#fff1d6', 0.01); } // prettier-ignore
}
/** between two armchairs: a round table, a lamp, papers, somebody's cocoa and spectacles */
export function sidetable(out) {
  out.lathe([0, 0, 0], [[0.2, 0], [0.18, 0.04], [0.04, 0.08], [0.035, 0.46], [0.27, 0.49], [0.27, 0.53], [0, 0.53, '#a8694a']], W('#6a4038', { seg: 14 })); // prettier-ignore
  out.lathe([-0.08, 0.53, 0.04], [[0.07, 0], [0.09, 0.1], [0.05, 0.2], [0.02, 0.24], [0.02, 0.36], [0, 0.36]], W('#2f8f88', { seg: 10 })); // prettier-ignore
  out.lathe(
    [-0.08, 0.83, 0.04],
    [
      [0.17, 0],
      [0.1, 0.22],
      [0, 0.22],
    ],
    glow('#ffd98a', { seg: 12 }),
  );
  out.box([0.12, 0.545, 0.08], [0.2, 0.02, 0.15], W('#e8447a', { yaw: 0.4 })), out.box([0.12, 0.563, 0.08], [0.19, 0.016, 0.15], W('#ffd56b', { yaw: 0.1 })); // prettier-ignore
  out.lathe([0.1, 0.53, -0.12], [[0.03, 0], [0.042, 0.08], [0.034, 0.08, '#5e2f3a'], [0, 0.08]], W('#fff6e4', { seg: 9 })); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(0, 0.27, 0), r: 0.26, h: 0.27 }, { s: 'wood' });
}
/** a balloon of paper and cloth, with a basket, that hangs in the air. y the bottom of its basket */
export function balloon(out, y, k, a, b) {
  const n = 12,
    P = [[0.12, 0.42], [0.34, 0.66], [0.55, 0.98], [0.6, 1.24], [0.5, 1.5], [0.26, 1.7], [0, 1.76]], // prettier-ignore
    at = ([r, h], i) => [cos((i / n) * 2 * PI) * r * k, y + h * k, sin((i / n) * 2 * PI) * r * k];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < P.length - 1; j++) {
      const L = [at(P[j], i), at(P[j], i + 1), at(P[j + 1], i + 1), at(P[j + 1], i)].slice(0, j === 5 ? 3 : 4),
        m = at([9, 1], i + 0.5);
      face(out, L, [m[0], j < 2 ? -9 : 20, m[2]], tone(j === 3 ? '#fff1d6' : i % 2 ? a : b, j < 1 ? -0.2 : 0));
    }
  out.lathe([0, y, 0], [[0.1 * k, 0], [0.13 * k, 0.16 * k], [0.1 * k, 0.16 * k, '#5e3a3a'], [0, 0.1 * k]], W('#b0704c', { seg: 8 })); // prettier-ignore
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.rod([u * 0.08 * k, y + 0.15 * k, v * 0.08 * k], [u * 0.085 * k, y + 0.45 * k, v * 0.085 * k], 0.007, thin('#5e3a4a', { seg: 3, open: 1 })); // prettier-ignore
  out.rod([0, y + 1.75 * k, 0], [0, 7.4, 0], 0.008, thin('#5e3a4a', { seg: 3, open: 1 }));
}
/** a tower somebody has not finished, and one that has fallen */
export function blocks(out) {
  const K = ['#e8443f', '#ffc24a', '#2f8f73', '#3f6fd8', '#e8765a', '#fff1d6'],
    B = (x, y, z, s, i, yaw, h = s) => out.box([x, y + h / 2, z], [s, h, s], W(K[i % 6], { yaw }));
  B(0, 0, 0, 0.22, 0, 0.1), B(0.25, 0, 0.03, 0.22, 3, -0.12), B(0.12, 0.22, 0.01, 0.22, 1, 0.3), B(0.13, 0.44, 0, 0.16, 2, 0.6), B(0.13, 0.6, 0, 0.11, 4, 0.2); // prettier-ignore
  for (const [x, z, i, a] of [[-0.42, 0.24, 2, 0.8], [-0.62, -0.12, 4, 0.3], [0.62, 0.36, 5, 1.1], [0.05, 0.5, 1, 0.5], [-0.25, 0.62, 3, 1.3]]) B(x, 0, z, 0.17, i, a); // prettier-ignore
  out.lathe(
    [0.13, 0.71, 0],
    [
      [0.09, 0],
      [0, 0.16],
    ],
    W('#8a5fc0', { seg: 4 }),
  );
  out.hardBox([0.12, 0.2, 0], [0.46, 0.4, 0.24], { s: 'wood' });
}
/** at the edge of the dig: a pail, a small spade stuck in the sand, brushes on a cloth, flags where something was found */
export function digging(out) {
  out.lathe(
    [0, 0, 0],
    [
      [0.1, 0],
      [0.14, 0.24],
      [0.12, 0.24, '#e8a868'],
      [0, 0.29, '#f0b878'],
    ],
    W('#e8443f', { seg: 11 }),
  );
  out.rod([-0.13, 0.23, 0], [0, 0.4, 0.03], 0.009, thin('#c9c3ea', { seg: 3, open: 1 })), out.rod([0, 0.4, 0.03], [0.13, 0.23, 0], 0.009, thin('#c9c3ea', { seg: 3, open: 1 })); // prettier-ignore
  out.rod([-0.62, 0.16, -0.75], [-0.72, 0.78, -0.8], 0.02, W('#a8623f', { seg: 5 })), out.box([-0.6, 0.2, -0.74], [0.17, 0.22, 0.025], W('#8f9abb', { roll: 0.15 })), out.box([-0.725, 0.8, -0.8], [0.15, 0.035, 0.035], W('#e8443f')); // prettier-ignore
  for (const [x, z, c] of [[-1.35, -1.3, '#ffc24a'], [-1.7, -2.2, '#e8447a'], [-1.2, -3.1, '#3f8fe0']]) out.rod([x, 0.08, z], [x, 0.56, z], 0.009, thin('#fff1d6', { seg: 4 })), out.poly([[x, 0.42, z], [x + 0.18, 0.49, z + 0.02], [x, 0.56, z]], thin(c, { two: 1 })); // prettier-ignore
  floorOn(
    out,
    [
      [0.18, -0.55],
      [0.6, -0.5],
      [0.56, 0.2],
      [0.2, 0.16],
    ],
    '#2f6f78',
    0.012,
  );
  for (const [z, c] of [[-0.38, '#ffc24a'], [-0.18, '#e8443f'], [0.0, '#fff1d6']]) out.box([0.42, 0.025, z], [0.2, 0.02, 0.03], W('#a8623f', { yaw: z })), out.box([0.3, 0.025, z], [0.07, 0.03, 0.06], W(c, { yaw: z })); // prettier-ignore
}
/** what children have painted, on a string with pegs */
export function pictures(out) {
  const L = [['house', '#fff1d6'], ['sheep', '#cfe6f0'], ['rocket', '#ffe0a0'], ['cat', '#d8ecc8'], ['robot', '#ffd0c8'], ['bear', '#e2d6f4']]; // prettier-ignore
  for (const [r, y] of [1.95, 1.2].entries())
    for (let i = 0; i < 4; i++) {
      const [n, c] = L[(i + r * 3) % 6],
        x = -1.05 + i * 0.7 + r * 0.12,
        t = ((i * 7 + r * 3) % 5) * 0.03 - 0.06,
        Q = (u, v) => [x + u * cos(t) - v * sin(t), y + u * sin(t) + v * cos(t)];
      flat(out, [Q(-0.25, -0.3), Q(0.25, -0.3), Q(0.25, 0.3), Q(-0.25, 0.3)], 0.02, c);
      flat(out, [Q(-0.25, -0.3), Q(0.25, -0.3), Q(0.25, -0.17), Q(-0.25, -0.21)], 0.022, i % 2 ? '#7fbf6a' : '#f0a060');
      if (n === 'house')
        flat(out, [Q(-0.13, -0.18), Q(0.13, -0.18), Q(0.13, 0.03), Q(-0.13, 0.03)], 0.025, '#e8443f'), flat(out, [Q(-0.18, 0.03), Q(0.18, 0.03), Q(0, 0.2)], 0.027, '#3f5fa8'); // prettier-ignore
      else ware(out, n, x, y - 0.18, 0.026, { k: 1.05, seed: i + 2 });
      flat(out, disc(...Q(0.17, 0.21), 0.045, 9), 0.024, '#ffc24a');
      out.box([x, y + 0.31, 0.03], [0.03, 0.08, 0.03], W('#a8623f'));
    }
}
/** before the painted wall: a ladder, pots, a rag. Somebody is still not happy with the clouds. +z away from the wall */
export function painter(out) {
  const c = '#c98a4f';
  for (const s of [-1, 1]) {
    out.rod([s * 0.26, 0, 0.35], [s * 0.18, 2.1, 0], 0.028, W(c, { seg: 5 }));
    out.rod([s * 0.26, 0, -0.32], [s * 0.18, 2.1, -0.02], 0.022, W(tone(c, -0.25), { seg: 5 }));
  }
  for (let i = 0; i < 6; i++)
    out.box([0, 0.3 + i * 0.32, 0.3 - i * 0.053], [0.48 - i * 0.02, 0.035, 0.09], W(tone(c, i % 2 ? 0.1 : -0.1)));
  out.box([0, 2.1, 0], [0.46, 0.05, 0.24], W('#e8443f'));
  for (const [x, y, z, k] of [
    [0, 2.125, 0.02, '#8fd6e8'],
    [0.62, 0, 0.35, '#e8765a'],
    [0.86, 0, 0.12, '#7fbf6a'],
    [0.6, 0, 0.0, '#ffc24a'],
    [-0.62, 0, 0.3, '#fff8ea'],
  ]) {
    // prettier-ignore
    out.lathe([x, y, z], [[0.09, 0], [0.095, 0.17], [0.082, 0.17, k], [0, 0.16, k]], W('#b9b3d6', { seg: 10 }));
    flat(out, [[x - 0.035, y + 0.17], [x + 0.045, y + 0.17], [x + 0.03, y + 0.09], [x + 0.005, y + 0.05], [x - 0.015, y + 0.1]].reverse(), z + 0.098, k); // prettier-ignore
  }
  out.rod([0.62, 0.12, 0.35], [0.74, 0.4, 0.3], 0.012, W(c, { seg: 4 }));
  floorOn(
    out,
    [
      [-0.9, -0.2],
      [1.1, -0.25],
      [1.2, 0.6],
      [0.3, 0.75],
      [-0.95, 0.62],
    ],
    '#fff1dc',
    0.02,
  );
  for (const [x, z, r, k] of [[0.3, 0.5, 0.07, '#8fd6e8'], [0.95, 0.42, 0.05, '#e8765a'], [-0.4, 0.5, 0.09, '#7fbf6a'], [0.0, 0.62, 0.04, '#ffc24a']]) floorOn(out, disc(x, z, r, 8), k, 0.024); // prettier-ignore
  out.hardBox([0, 1.05, 0], [0.55, 2.1, 0.62], { s: 'wood' });
}
/** one mitten after the other on three strings, in a frame of wood. Lost this week; nobody has two of the same */
export function mittens(out) {
  const K = ['#e8443f', '#3f6fd8', '#ffc24a', '#2f8f73', '#e8447a', '#8a5fc0', '#fff1d6', '#e8765a', '#8fe3cf'];
  flat(out, rect(-1.32, 1.22, 1.32, 2.92), 0.02, '#5a3a4a'), flat(out, rect(-1.24, 1.3, 1.24, 2.84), 0.026, '#b98a66');
  for (let i = 0; i < 19; i++) {
    const r = i < 7 ? 0 : i < 13 ? 1 : 2,
      n = r ? 6 : 7,
      k = i - [0, 7, 13][r],
      x = -1.02 + (k * 2.04) / (n - 1),
      y = 2.7 - r * 0.5 - 0.05 * sin((k / (n - 1)) * PI),
      t = (((i * 7) % 5) - 2) * 0.07,
      s = 1 + ((i * 3) % 4) * 0.06,
      c = K[(i * 4 + r) % 9],
      m = i % 2 ? 1 : -1,
      Q = (P) => P.map(([u, v]) => [x + (u * m * cos(t) - v * sin(t)) * s, y + (u * m * sin(t) + v * cos(t)) * s]),
      p = (P, z, k) => { const q = Q(P); flat(out, m < 0 ? q.reverse() : q, z, k); }; // prettier-ignore
    p([[-0.07, -0.31], [0.0, -0.35], [0.07, -0.31], [0.08, -0.1], [-0.08, -0.1]], 0.034, c); // prettier-ignore
    p(
      [
        [0.06, -0.24],
        [0.12, -0.21],
        [0.135, -0.15],
        [0.1, -0.13],
        [0.06, -0.15],
      ],
      0.037,
      tone(c, -0.18),
    );
    p(rect(-0.085, -0.1, 0.085, -0.03), 0.04, i % 3 ? '#fff1d6' : tone(c, -0.3));
    p(i % 4 ? rect(-0.075, -0.21, 0.075, -0.18) : disc(0, -0.21, 0.035, 8), 0.04, K[(i * 4 + r + 3) % 9]);
    out.box([x, y - 0.02, 0.06], [0.025, 0.08, 0.03], W('#f0c48a'));
    if (k) { const x0 = -1.02 + ((k - 1) * 2.04) / (n - 1); out.rod([x0, 2.7 - r * 0.5 - 0.05 * sin(((k - 1) / (n - 1)) * PI), 0.05], [x, y, 0.05], 0.007, thin('#5a3a4a', { seg: 3, open: 1 })); } // prettier-ignore
  }
}
/** leaves that have come down from the fig: n of them round x, z */
export function leaves(out, x, z, r, n) {
  const q = dice(n + 3),
    K = ['#7fae62', '#5f9a5c', '#e0b04a', '#c9783a', '#a3c472'];
  for (let i = 0; i < n; i++) {
    const a = q() * 2 * PI, d = r * (0.35 + 0.65 * q()), t = q() * 6, s = 0.05 + q() * 0.045; // prettier-ignore
    const [u, v] = [x + cos(a) * d, z + sin(a) * d];
    floorOn(out, [[1.5, 0], [0, 0.6], [-1.5, 0], [0, -0.6]].map(([e, f]) => [u + (e * cos(t) - f * sin(t)) * s, v + (e * sin(t) + f * cos(t)) * s]), K[(q() * 5) | 0], 0.018 + (i % 7) * 0.0027); // prettier-ignore
  }
}
/** where trays go back: a cupboard with two round holes, trays in it and on it. +z its front */
export function trays(out) {
  out.span([-0.55, 0, -0.26], [0.55, 1.12, 0.26], W('#7a3f46', { skip: 'y' }));
  out.span([-0.6, 1.12, -0.31], [0.6, 1.18, 0.31], W('#d8a06a'));
  for (const s of [-1, 1]) flat(out, rect(s * 0.27 - 0.23, 0.1, s * 0.27 + 0.23, 1.04), 0.263, '#94525a'), flat(out, disc(s * 0.27, 0.8, 0.15, 14), 0.267, '#3a2448'), flat(out, disc(s * 0.27, 0.34, 0.1, 12), 0.267, s < 0 ? '#7fbf5a' : '#ffc24a'); // prettier-ignore
  for (let i = 0; i < 7; i++) out.box([-0.24, 1.195 + i * 0.027, 0], [0.46, 0.02, 0.34], W(['#e8765a', '#2f8f88', '#ffb347'][i % 3], { yaw: (((i * 5) % 4) - 1.5) * 0.05 })); // prettier-ignore
  out.lathe([0.3, 1.18, 0], [[0.1, 0], [0.13, 0.16], [0.1, 0.16, '#5e2f3a'], [0, 0.14]], W('#fff1d6', { seg: 10 })); // prettier-ignore
  for (const [i, c] of ['#7fbf5a', '#5f9a5c', '#8fc86a', '#e8447a'].entries()) out.poly([[0.3, 1.32, 0], [0.24 + i * 0.05, 1.46, 0.04], [0.16 + i * 0.1, 1.6 - (i % 2) * 0.06, 0.02], [0.3 + i * 0.02, 1.44, -0.02]], thin(c, { two: 1 })); // prettier-ignore
  out.hardBox([0, 0.59, 0], [1.16, 1.18, 0.56], { s: 'wood' });
}
/** a sledge against the wall, a pair of small boots under it and what they have melted */
export function sledge(out) {
  for (const s of [-1, 1]) out.rod([s * 0.2, 0.02, 0.1], [s * 0.2, 1.2, -0.12], 0.022, W('#8a4a38', { seg: 5 })), out.rod([s * 0.2, 1.2, -0.12], [s * 0.2, 1.36, 0.02], 0.022, W('#8a4a38', { seg: 5 })); // prettier-ignore
  for (let i = 0; i < 4; i++)
    out.box([-0.18 + i * 0.12, 0.66, 0.0], [0.09, 0.95, 0.025], W(i % 2 ? '#e8443f' : '#f0a060', { pitch: -0.18 }));
  floorOn(out, disc(0.05, 0.42, 0.34, 14, 0.2), '#b9cbe0', 0.013);
  for (const s of [-1, 1]) out.in(s * 0.1 + 0.05, 0, 0.42, s * 0.25, (q) => (q.span([-0.055, 0, -0.1], [0.055, 0.07, 0.13], W('#3f6fd8')), q.span([-0.05, 0.07, -0.1], [0.05, 0.24, 0.02], W('#3f6fd8')), q.span([-0.06, 0.24, -0.11], [0.06, 0.28, 0.03], W('#fff1d6')))); // prettier-ignore
}
/** a rack on wheels, full of books for a coin each. +z its front */
export function trolley(out, seed = 1) {
  const r = dice(seed + 3),
    c = '#8f4f3a',
    K = ['#e8443f', '#2f5f9f', '#ffc24a', '#2f8f73', '#fff1d6', '#8a5fc0', '#e8765a'];
  for (const s of [-1, 1]) {
    face(out, [[s * 0.62, 0.16, 0.26], [s * 0.62, 0.16, -0.26], [s * 0.62, 1.08, -0.26], [s * 0.62, 0.96, 0.14]], [s * 9, 0.6, 0], tone(c, s > 0 ? -0.2 : 0.08), { two: 1 }); // prettier-ignore
    for (const z of [-0.2, 0.2]) out.lathe([s * 0.5, 0.0, z], [[0.03, 0], [0.06, 0.05], [0.03, 0.12], [0, 0.14]], W(HUE.plum, { seg: 7 })); // prettier-ignore
  }
  for (const [y, z] of [
    [0.18, 0.2],
    [0.6, 0.1],
  ]) {
    out.span([-0.61, y - 0.04, -0.24], [0.61, y, z + 0.08], W(c));
    out.span([-0.62, y, z + 0.06], [0.62, y + 0.07, z + 0.09], W(tone(c, 0.2)));
    for (let x = -0.58; x < 0.54; ) {
      const w = r.in(0.035, 0.07),
        h = r.in(0.2, 0.3);
      out.box([x + w / 2, y + h / 2, z - 0.08], [w - 0.006, h, 0.2], W(K[(r() * 7) | 0], { roll: r() > 0.85 ? 0.12 : 0 })); // prettier-ignore
      x += w;
    }
  }
  out.hardBox([0, 0.44, 0], [1.26, 0.88, 0.52], { s: 'wood' });
}
/** wet from all the boots, and a penguin who knows what that means */
export const wet = (out, x, z, yaw) =>
  easel(out, x, z, yaw, 0.44, 0.72, '#ffc93a', (q, Z) => {
    const F = (P, c, k) => q.poly(P.map(([u, v]) => [u, v, Z(v) + k * 0.004]), { m: 'mark', c, s: null }); // prettier-ignore
    F(rect(-0.2, 0.05, 0.2, 0.09), '#5fb8e0', 0), F(disc(0.0, 0.35, 0.1, 12, 0.15), '#2b2458', 0), F(disc(0.02, 0.32, 0.065, 10, 0.11), '#fff6ea', 1), F(disc(0.02, 0.5, 0.075, 12), '#2b2458', 1); // prettier-ignore
    F(
      [
        [0.06, 0.48],
        [0.14, 0.49],
        [0.06, 0.52],
      ],
      '#ff8f3a',
      2,
    ),
      F(disc(0.035, 0.52, 0.013, 7), '#ffffff', 2);
    F(bar([-0.08, 0.4], [-0.18, 0.5], 0.045), '#2b2458', 1), F(bar([0.09, 0.38], [0.17, 0.3], 0.045), '#2b2458', 1);
    F(bar([-0.04, 0.22], [-0.1, 0.12], 0.035), '#ff8f3a', 1), F(bar([0.04, 0.21], [0.15, 0.2], 0.035), '#ff8f3a', 1);
  });
/** three machines on one stand: gum, rubber balls, and one that is always empty */
export function gumballs(out) {
  const K = ['#e8447a', '#ffd56b', '#3f8fe0', '#8fe3cf', '#f7843f'];
  out.span([-0.62, 0, -0.18], [0.62, 0.06, 0.18], W('#3a2f5f'));
  for (const [i, x] of [-0.4, 0, 0.4].entries()) {
    const c = ['#d8303f', '#2f8f88', '#e8a02f'][i];
    out.lathe([x, 0.06, 0], [[0.1, 0], [0.06, 0.05], [0.05, 0.5], [0.15, 0.54], [0.16, 0.78], [0.12, 0.82], [0, 0.82]], W(c, { seg: 12 })); // prettier-ignore
    out.lathe([x, 0.88, 0], [[0.1, 0], [0.17, 0.09], [0.18, 0.2], [0.13, 0.32], [0, 0.33]], glow('#ffe9d8', { seg: 14 })); // prettier-ignore
    // every ball a small flat round that looks outwards
    if (i < 2)
      for (let k = 0; k < 30; k++) {
        const t = k * 2.4,
          e = 0.95 - (k / 30) * 1.9,
          n = [cos(e) * sin(t), sin(e), cos(e) * cos(t)],
          u = [cos(t), 0, -sin(t)],
          v = [-sin(e) * sin(t), cos(e), -sin(e) * cos(t)],
          at = (p, q) =>
            [0, 1, 2].map((d) => [x, 1.05, 0][d] + n[d] * [0.184, 0.174, 0.184][d] + (u[d] * p + v[d] * q) * 0.031);
        out.poly(Array.from({ length: 7 }, (_, m) => at(cos((m / 7) * 2 * PI), sin((m / 7) * 2 * PI))), { m: 'mark', c: K[(k * 3 + i) % 5], s: null }); // prettier-ignore
      }
    out.lathe(
      [x, 1.2, 0],
      [
        [0.14, 0],
        [0.12, 0.06],
        [0.03, 0.08],
        [0, 0.12],
      ],
      W(c, { seg: 12 }),
    );
    out.box([x, 0.76, 0.155], [0.1, 0.1, 0.03], { m: 'metal', c: '#d9d2ee', s: null });
    out.lathe([x, 0.77, 0.17], [[0.03, 0], [0.03, 0.02], [0, 0.03]], { m: 'metal', c: C.butter, s: null, seg: 8, tilt: [0, PI / 2, 0] }); // prettier-ignore
  }
  out.hardBox([0, 0.66, 0], [1.2, 1.32, 0.36], { s: 'metal' });
}
/** a bison to ride for one coin. It has carried three generations. +z its nose */
export function bison(out) {
  const B = '#8a5238',
    D = '#5f3630',
    S = lump([0, 0.78, -0.18], [0.27, 0.27, 0.46], 1),
    H = lump([0, 0.92, 0.14], [0.29, 0.34, 0.33], 1),
    F = lump([0, 0.76, 0.5], [0.19, 0.23, 0.2], 0.95);
  out.span([-0.42, 0, -0.72], [0.42, 0.2, 0.74], { m: 'wall', c: '#2f5f9f', cap: '#ffc24a', s: 'wood' });
  for (const s of [-1, 1]) out.span([s * 0.43 - 0.008, 0.05, -0.66], [s * 0.43 + 0.008, 0.15, 0.68], W('#ffc24a'));
  whole(out, S, B, 18, 12), whole(out, H, D, 18, 12), whole(out, F, D, 16, 12);
  for (const s of [-1, 1]) {
    for (const [z, l] of [[-0.42, 0.42], [0.2, 0.44]]) out.rod([s * 0.15, l + 0.2, z], [s * 0.16, 0.2, z + 0.03], 0.07, W(D, { r2: 0.055, seg: 7 })); // prettier-ignore
    soft(out, [[s * 0.1, 0.86, 0.5], [s * 0.25, 0.92, 0.5], [s * 0.28, 1.05, 0.52]], [0.036, 0.012], '#fff1d6', 7, 8); // prettier-ignore
    patch(out, F, s * 0.62, 1.42, 0.17, 0.2, '#fff6ea', 0.004), patch(out, F, s * 0.6, 1.45, 0.1, 0.13, '#2b1a30', 0.007), patch(out, F, s * 0.56, 1.36, 0.035, 0.045, '#ffffff', 0.01); // prettier-ignore
    out.rod([s * 0.1, 1.2, 0.32], [s * 0.24, 1.22, 0.3], 0.022, W('#ffc24a', { seg: 6 }));
  }
  patch(out, F, 0, 1.95, 0.42, 0.32, '#c98a68', 0.004);
  const m = Array.from({ length: 7 }, (_, i) => F(-0.26 + i * 0.087, 2.02 - ((i - 3) / 3) ** 2 * 0.14, 0.01));
  soft(out, m, [0.009, 0.009], '#5a2a30', 6, 12);
  out.lathe(
    [0, 0.4, 0.55],
    [
      [0.02, 0],
      [0.09, 0.12],
      [0.1, 0.22],
      [0, 0.24],
    ],
    W(D, { seg: 7 }),
  );
  // the saddle, a blanket of the valley's quilts, the box for the coin
  out.box([0, 1.045, -0.24], [0.46, 0.035, 0.4], W('#e8443f')), out.box([0, 1.09, -0.24], [0.26, 0.07, 0.32], W('#ffc24a')); // prettier-ignore
  for (const s of [-1, 1]) out.box([s * 0.27, 0.9, -0.24], [0.025, 0.3, 0.4], W('#e8443f')), out.box([s * 0.285, 0.88, -0.24], [0.012, 0.14, 0.2], W('#fff1d6')); // prettier-ignore
  out.span([0.3, 0.2, 0.42], [0.42, 0.72, 0.62], W('#d8303f')), out.box([0.36, 0.6, 0.63], [0.05, 0.07, 0.01], W('#ffc24a')); // prettier-ignore
  out.hardBox([0, 0.55, 0], [0.84, 1.1, 1.46], { s: 'wood' });
}
/** skis for the weekend, leaning, and their poles. Against a wall, +z the hall */
export function skis(out, cols = ['#e8443f', '#3f8fe0', '#ffc24a']) {
  for (const [i, c] of cols.entries())
    for (const s of [-1, 1]) {
      const x = (i - 1) * 0.36 + s * 0.055,
        P = (y) => [x, y * 0.985, 0.42 - y * 0.2];
      out.rod(P(0), P(0.8), 0.036, W(c, { seg: 4 })), out.rod(P(0.8), P(1.0), 0.038, W('#3a2f5f', { seg: 4 }));
      out.rod(P(1.0), P(1.7), 0.036, W(tone(c, 0.12), { seg: 4 })), out.rod(P(1.7), [x, 1.84, 0.13], 0.034, W('#fff1d6', { seg: 4, r2: 0.02 })); // prettier-ignore
    }
  out.span([-0.62, 1.12, 0], [0.62, 1.2, 0.18], W('#8a5a48'));
  for (const x of [0.66, 0.74]) out.rod([x, 0, 0.36], [x - 0.02, 1.2, 0.08], 0.011, thin('#c9c3ea', { seg: 4 })), out.lathe([x, 0.1, 0.34], [[0.05, 0], [0, 0.01]], thin(HUE.plum, { seg: 7, two: 1 })); // prettier-ignore
  out.span([-0.65, 1.72, -0.16], [0.65, 1.8, 0.3], W('#8a5a48'));
  out.hardBox([0, 0.9, 0.1], [1.3, 1.8, 0.52], { s: 'wood' });
}
/** parcels, one on the other, tied with ribbon */
export function parcels(out, x, z, yaw, L) {
  out.in(x, 0, z, yaw, (q) => {
    let y = 0;
    for (const [w, h, d, c, r, a] of L) {
      q.box([0, y + h / 2, 0], [w, h, d], W(c, { yaw: a }));
      q.box([0, y + h / 2, 0], [0.05, h + 0.008, d + 0.008], W(r, { yaw: a })), q.box([0, y + h / 2, 0], [w + 0.008, h + 0.008, 0.05], W(r, { yaw: a })); // prettier-ignore
      y += h;
    }
    for (const s of [-1, 1]) q.poly([[0, y, 0], [s * 0.1, y + 0.07, 0.04], [s * 0.12, y + 0.02, -0.03]], thin(L.at(-1)[4], { two: 1 })); // prettier-ignore
    q.hardBox([0, y / 2, 0], [L[0][0], y, L[0][2]], { s: 'wood' });
  });
}
/** a rucksack someone has put down, with a rope on it */
export function pack(out, x, z, yaw, c = '#2f8f88') {
  out.in(x, 0, z, yaw, (q) => {
    const B = lump([0, 0.23, 0], [0.17, 0.24, 0.12], 0.75);
    whole(q, B, c, 14, 10),
      quiet(q, () => whole(q, lump([0, 0.15, 0.12], [0.12, 0.1, 0.05], 0.7), tone(c, -0.2), 12, 8));
    whole(q, lump([0, 0.43, 0.02], [0.15, 0.06, 0.12], 0.8), tone(c, 0.2), 12, 8);
    for (let i = 0; i < 12; i++) { const [a, b] = [(i / 12) * 2 * PI, ((i + 1) / 12) * 2 * PI]; for (const k of [0, 0.03]) q.rod([cos(a) * 0.13, 0.34 + sin(a) * 0.13, 0.13 + k], [cos(b) * 0.13, 0.34 + sin(b) * 0.13, 0.13 + k], 0.017, W(k ? '#ffc24a' : '#e8443f', { seg: 5, open: 1 })); } // prettier-ignore
  });
}
/** a tall urn full of umbrellas */
export function umbrellas(out, x, z) {
  out.lathe([x, 0, z], [[0.13, 0], [0.18, 0.2], [0.15, 0.5], [0.18, 0.54], [0.15, 0.54, '#2a2048'], [0, 0.5]], W('#3f6f9f', { seg: 12 })); // prettier-ignore
  for (const [i, c] of ['#e8447a', '#ffc24a', '#2f8f73', '#8a5fc0'].entries()) {
    const a = i * 1.6 + 0.4,
      [u, v] = [cos(a), sin(a)],
      P = (k, y) => [x + u * k, y, z + v * k];
    out.rod(P(0.05, 0.35), P(0.11, 0.82), 0.035, W(c, { r2: 0.02, seg: 6 })), out.rod(P(0.11, 0.82), P(0.125, 0.94), 0.011, W('#8a5a48', { seg: 5 })), out.rod(P(0.125, 0.94), P(0.18, 0.95), 0.013, W('#8a5a48', { seg: 5 })); // prettier-ignore
  }
  out.hard({ t: 'cyl', c: out.P(x, 0.27, z), r: 0.17, h: 0.27 }, { s: 'metal' });
}
/** a cello in its case, which leans and waits */
export function cello(out, x, z, yaw, c = '#3a2f5f') {
  out.in(x, 0, z, yaw, (q) => {
    const S = (y, r, t, k) => q.prism(disc(0, y, r, 14, r * 0.95), -t, t, W(k));
    S(0.36, 0.33, 0.11, c), S(0.8, 0.25, 0.11, c), q.prism(rect(-0.2, 0.36, 0.2, 0.8), -0.105, 0.105, W(c));
    q.prism([[-0.09, 0.95], [0.09, 0.95], [0.07, 1.5], [-0.07, 1.5]], -0.08, 0.08, W(c)), q.prism(disc(0, 1.5, 0.095, 10), -0.08, 0.08, W(c)); // prettier-ignore
    for (const [y, k, u] of [[0.42, '#ffc24a', -0.12], [0.62, '#e8447a', 0.08], [0.85, '#8fe3cf', -0.04], [0.3, '#fff1d6', 0.12]]) flat(q, disc(u, y, 0.055, 9), 0.114, k); // prettier-ignore
    q.hardBox([0, 0.7, 0], [0.6, 1.4, 0.24], { s: 'wood' });
  });
}
/** flour and salt behind the pretzels */
export function sacks(out, x, z, yaw) {
  out.in(x, 0, z, yaw, (q) => {
    for (const [u, v, w, c, a] of [
      [-0.24, 0.2, 0, '#e8d3ae', 0.2],
      [0.24, 0.19, 0.03, '#d9bf98', -0.15],
      [0.02, 0.52, 0, '#efdfc0', 0.4],
    ]) {
      // prettier-ignore
      const B = lump([u, v, w], [0.25, 0.19, 0.17], 0.7);
      whole(q, B, c, 14, 9), patch(q, B, 0.1 + a, 1.5, 0.3, 0.34, '#c2502f', 0.004), patch(q, B, 0.1 + a, 1.5, 0.17, 0.2, '#fff1d6', 0.007); // prettier-ignore
    }
    q.hardBox([0, 0.35, 0], [0.9, 0.7, 0.34], { s: 'cloth' });
  });
}
/** a square quilt on a wall. K: which old pattern. x, y its middle, s its side */
export function quilt(out, x, y, s, K, cols, z = 0.02) {
  const n = K === 1 ? 6 : 5,
    k = s / n,
    F = (p, c, j) => flat(out, p.map(([u, v]) => [x - s / 2 + u, y - s / 2 + v]), z + j * 0.004, c); // prettier-ignore
  beam(out, [x - s / 2 - 0.09, y - s / 2 - 0.09, 0], [x + s / 2 + 0.09, y + s / 2 + 0.09, z], cols[0], { skip: 'z' });
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const [u, v] = [i * k, j * k],
        [a, b] = [i - (n - 1) / 2, j - (n - 1) / 2],
        d = round(abs(a) + abs(b));
      if (K === 0) F(rect(u, v, u + k, v + k), (i + j) % 2 ? cols[1] : cols[2 + (d % 3)], 1), (i + j) % 2 && F([[u + k / 2, v + k * 0.15], [u + k * 0.85, v + k / 2], [u + k / 2, v + k * 0.85], [u + k * 0.15, v + k / 2]], cols[2 + ((d + 1) % 3)], 2); // prettier-ignore
      else F(rect(u, v, u + k, v + k), cols[1], 1), F(a * b > 0 ? [[u, v], [u + k, v], [u + k, v + k]] : [[u, v], [u + k, v], [u, v + k]], cols[2 + (d % 3)], 2); // prettier-ignore
    }
}
/** old snowshoes, crossed */
export function snowshoes(out, x, y, k = 1) {
  for (const s of [-1, 1]) {
    const T = ([u, v]) => { const a = s * 0.5; return [x + (u * cos(a) - v * sin(a)) * k, y + (u * sin(a) + v * cos(a)) * k]; }, // prettier-ignore
      O = disc(0, 0.12, 0.24, 14, 0.42),
      z = 0.03 + (s > 0 ? 0.03 : 0);
    for (let i = 0; i < 14; i++) out.rod([...T(O[i]), z], [...T(O[(i + 1) % 14]), z], 0.022, W('#8a5338', { seg: 5, open: 1 })); // prettier-ignore
    out.rod([...T([0, -0.28]), z], [...T([0, -0.7]), z], 0.026, W('#8a5338', { seg: 5 }));
    for (let i = -3; i < 4; i++) for (const e of [-1, 1]) { const w = 0.22 * Math.sqrt(max(0, 1 - (i / 4.2) ** 2)); out.rod([...T([-w, 0.12 + i * 0.1 - e * 0.05]), z], [...T([w, 0.12 + i * 0.1 + e * 0.05]), z], 0.006, thin('#fff1d6', { seg: 3, open: 1 })); } // prettier-ignore
  }
}
/** little flags on a string under the ledge, from x0 to x1 */
export function flags(out, x0, x1, y, z, cols, sag = 0.16) {
  const n = round((x1 - x0) / 0.27),
    P = (i) => [x0 + ((x1 - x0) * i) / n, y - sag * 4 * (i / n) * (1 - i / n), z];
  for (let i = 0; i < n; i++) {
    const [a, b] = [P(i), P(i + 1)],
      m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.22, z + (i % 2 ? 0.03 : -0.02)];
    out.rod(a, b, 0.007, thin(HUE.plum, { seg: 3, open: 1 }));
    out.poly([[a[0] + 0.02, a[1], z], m, [b[0] - 0.02, b[1], z]], thin(cols[i % cols.length], { two: 1 }));
  }
}
/** a field of stones between two corners, as somebody laid them: no two alike, dark mortar between them. +z the hall */
export function stones(out, [x0, y0, x1, y1], cols, seed, o = {}) {
  const r = dice(seed),
    n = o.rows || round((y1 - y0) / 0.22);
  let y = y0;
  flat(out, rect(x0, y0, x1, y1), 0, o.mortar || '#574356', { m: 'wall' });
  for (let j = 0; j < n; j++) {
    const h = (y1 - y) / (n - j) + (j < n - 1 ? r.in(-0.035, 0.035) : 0);
    for (let x = x0 - r() * 0.2; x < x1 - 0.04; ) {
      const w = r.in(0.24, 0.62) * (o.k || 1),
        a = max(x0, x),
        b = x1 - x - w < 0.12 ? x1 : x + w;
      stone(out, a + 0.012, y + 0.012, b - 0.012, y + h - 0.012, r.in(0.035, 0.085), r.of(cols), r);
      x = b === x1 ? x1 : x + w;
    }
    y += h;
  }
}
const stone = (out, x0, y0, x1, y1, d, c, r) => {
  const m = Math.min(x1 - x0, y1 - y0);
  if (m < 0.03) return;
  const [p, q, s, t] = [0, 1, 2, 3].map(() => m * r.in(0.12, 0.42)),
    B = [[x0 + p, y0], [x1 - q, y0], [x1, y0 + q * 0.8], [x1, y1 - s], [x1 - s, y1], [x0 + t, y1], [x0, y1 - t * 0.8], [x0, y0 + p]], // prettier-ignore
    e = Math.min(0.035, m * 0.18),
    [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2],
    F = B.map(([x, y]) => [x + (x < cx ? e : -e), y + (y < cy ? e : -e)]);
  out.poly(F.map(([x, y]) => [x, y, d]), W(c)); // prettier-ignore
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    out.poly([[...B[i], 0.004], [...B[j], 0.004], [...F[j], d], [...F[i], d]], W(tone(c, i > 3 && i < 6 ? 0.22 : i < 2 ? -0.34 : -0.16))); // prettier-ignore
  }
};
export { easel, crate, holdOn };
