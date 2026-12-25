// What people here work with: the loom, the cart with carpets, sacks of grain, a barrow, the hen who thinks she is a pigeon. Pure, runs in node.
import { flat, disc, tone, beam } from '../kit/draw.js';
import { C } from './look.js';
import { WOOL } from './wool.js';
import { rect } from './rock.js';
import { pumpkin } from './things.js';
const { PI, sin, cos, round } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  T = (c, o) => ({ m: 'thin', c, s: null, ...o });
/** a wheel with spokes that stands along x, its middle at x, y, z */
export function wheel(out, x, y, z, R, c = C.wood) {
  const n = 12;
  for (const s of [-1, 1])
    out.in(x, y, z, s > 0 ? 0 : PI, (q) => {
      for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; q.poly([[a, 0.84], [a, 1], [b, 1], [b, 0.84]].map(([t, r]) => [cos(t) * r * R, sin(t) * r * R, 0.03]), T(i % 2 ? c : tone(c, 0.14))); } // prettier-ignore
    });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI; out.rod([x - cos(a) * R * 0.88, y - sin(a) * R * 0.88, z], [x + cos(a) * R * 0.88, y + sin(a) * R * 0.88, z], 0.018, T(c, { seg: 4, open: 1 })); } // prettier-ignore
  out.ball([x, y, z], R * 0.17, T(tone(c, -0.1), { seg: 6, rings: 4 }));
}
/** a carpet rolled up: along x, L long. One sees its wool at both ends */
export function roll(out, x, y, z, L, r, k) {
  const [f, b, p] = WOOL[k % WOOL.length];
  out.rod([x - L / 2, y, z], [x + L / 2, y, z], r, T(b, { seg: 9 }));
  for (const [u, w, c] of [[-0.3, 0.09, f], [0.3, 0.09, f], [0, 0.05, p]]) out.rod([x + (u - w) * L, y, z], [x + (u + w) * L, y, z], r * 1.03, T(c, { seg: 9, open: 1 })); // prettier-ignore
  for (const s of [-1, 1]) for (const [e, c] of [[0.96, b], [0.7, C.cream], [0.46, f], [0.2, C.dark]]) out.in(x + s * (L / 2 + 0.003 + (1 - e) * 0.012), y, z, (s * PI) / 2, (q) => flat(q, disc(0, 0, r * e, 9), 0, c)); // prettier-ignore
}
/** a handcart full of carpets on its way to the guests */
export function carpetCart(out) {
  for (const z of [-0.47, 0.47]) wheel(out, -0.12, 0.42, z, 0.42);
  out.box([0, 0.56, 0], [1.7, 0.09, 0.78], W(C.wood2));
  for (const s of [-1, 1]) {
    out.box([0, 0.74, s * 0.37], [1.7, 0.26, 0.05], T(C.board));
    out.rod([0.8, 0.6, s * 0.3], [1.5, 0.42, s * 0.26], 0.03, T(C.wood, { seg: 5 }));
    out.box([0.72, 0.28, s * 0.3], [0.06, 0.56, 0.06], W(C.wood, { skip: 'yY' }));
  }
  for (const [y, z, r, k, L] of [[0.77, -0.2, 0.16, 0, 1.75], [0.77, 0.16, 0.17, 3, 1.62], [1.05, -0.03, 0.17, 1, 1.86], [1.02, 0.29, 0.1, 4, 1.5]]) roll(out, 0.02 * k, y, z, L, r, k); // prettier-ignore
  out.hardBox([0, 0.6, 0], [1.75, 1.2, 0.95], { s: 'wood' });
}
/** a loom with a carpet that is half done. Its front looks to +z */
export function loom(out) {
  const w = 1.7,
    h = 1.95,
    [f, b, p, q, r] = WOOL[1];
  for (const s of [-1, 1]) {
    out.box([(s * w) / 2, h / 2, 0], [0.12, h, 0.14], W(C.wood, { skip: 'y' }));
    out.box([(s * w) / 2, 0.05, 0.1], [0.14, 0.1, 0.8], W(C.wood));
    out.rod([(s * w) / 2, 1.1, 0.02], [(s * w) / 2, 0.1, 0.42], 0.035, W(C.wood2, { seg: 5 }));
  }
  for (const y of [0.34, h - 0.12]) out.rod([-w / 2 - 0.12, y, 0.02], [w / 2 + 0.12, y, 0.02], 0.065, W(C.wood2, { seg: 7 })); // prettier-ignore
  // the threads, and what has become of them
  for (let i = 0; i < 24; i++) { const x = -0.69 + i * 0.06; for (const s of [0, PI]) out.in(0, 0, 0.03, s, (g) => flat(g, rect(x - 0.008, 0.95, x + 0.008, h - 0.16), 0.002, C.cream, T(C.cream))); } // prettier-ignore
  for (const s of [0, PI])
    out.in(0, 0, 0.03, s, (g) => {
      const R = (x0, y0, x1, y1, c, n) =>
        flat(g, rect(x0, y0, x1, y1), 0.012 + n * 0.003, c, { m: n ? 'mark' : 'wall' });
      R(-0.74, 0.38, 0.74, 1.0, b, 0);
      R(-0.6, 0.46, 0.6, 1.0, f, 1);
      for (let i = 0; i < 9; i++) R(-0.72 + i * 0.165, 0.4, -0.64 + i * 0.165, 0.44, i % 2 ? q : p, 1);
      for (const x of [-0.3, 0.3]) for (let i = 0; i < 4; i++) R(x - 0.24 + i * 0.06, 0.73 - (i + 1) * 0.055, x + 0.24 - i * 0.06, 0.73 + (i + 1) * 0.055, [p, p, r, q][i], 2 + i); // prettier-ignore
      // the last row is not beaten flat yet
      for (let i = 0; i < 7; i++)
        R(-0.74 + i * 0.13, 1.0, -0.63 + i * 0.13, 1.03 + 0.015 * (i % 2), [p, q, r][i % 3], 1);
    });
  // balls of wool over it, one of them has got away
  for (let i = 0; i < 7; i++) { const x = -0.6 + i * 0.2, y = h - 0.34 - 0.07 * (i % 2); out.rod([x, h - 0.1, 0.09], [x, y, 0.09], 0.006, T(C.iron, { seg: 3, open: 1 })); out.ball([x, y - 0.05, 0.1], 0.062, T([p, q, r, f, C.sea][i % 5], { seg: 7, rings: 5 })); } // prettier-ignore
  out.lathe([0.98, 0, 0.62], [[0.17, 0], [0.22, 0.2], [0.24, 0.24], [0.2, 0.22, C.under], [0, 0.18, C.under]], W('#c98f52', { seg: 10 })); // prettier-ignore
  for (const [x, y, z, c] of [[0.9, 0.25, 0.57, C.madder], [1.05, 0.26, 0.6, C.saffron], [0.97, 0.27, 0.72, C.sea], [0.3, 0.075, 0.95, C.madder]]) out.ball([x, y, z], 0.078, T(c, { seg: 7, rings: 5 })); // prettier-ignore
  out.tube([[0.9, 0.24, 0.6], [0.72, 0.02, 0.75], [0.5, 0.012, 0.68], [0.36, 0.02, 0.9]], 0.007, T(C.madder, { seg: 3 })); // prettier-ignore
  // a low bench to sit on
  out.box([-0.1, 0.27, 0.66], [0.9, 0.06, 0.3], W(C.pale));
  for (const s of [-1, 1]) out.box([-0.1 + s * 0.34, 0.13, 0.66], [0.07, 0.26, 0.24], W(C.wood, { skip: 'yY' }));
  out.hardBox([0, h / 2, 0.03], [w + 0.2, h, 0.2], { s: 'wood' });
  out.hardBox([-0.1, 0.15, 0.66], [0.9, 0.3, 0.3], { s: 'wood' });
}
/** a sack of grain, open or tied up */
export function sack(out, x, y, z, k, c = '#d8b482', open = 0) {
  const P = open ? [[0.2, 0], [0.27, 0.12], [0.26, 0.36], [0.29, 0.44], [0.24, 0.47], [0.21, 0.42, '#e8b04a'], [0, 0.47, '#f2c468']] : [[0.2, 0], [0.28, 0.14], [0.24, 0.42], [0.07, 0.56], [0.12, 0.68], [0, 0.66]]; // prettier-ignore
  out.lathe([x, y, z], P.map(([a, b, d]) => [a * k, b * k, ...(d ? [d] : [])]), W(c, { seg: 9 })); // prettier-ignore
  if (!open)
    out.lathe(
      [x, y, z],
      [
        [0.085 * k, 0.53 * k],
        [0.09 * k, 0.58 * k],
      ],
      T(C.madder, { seg: 7 }),
    );
  out.hard({ t: 'cyl', c: out.P(x, y + 0.25 * k, z), r: 0.25 * k, h: 0.25 * k }, { s: 'wool' });
}
/** a barrow with more pumpkins than it was made for */
export function barrow(out) {
  wheel(out, 0.62, 0.21, 0, 0.21);
  for (const s of [-1, 1]) {
    out.rod([0.62, 0.21, s * 0.09], [-0.95, 0.52, s * 0.3], 0.03, W(C.wood, { seg: 5 }));
    out.rod([-0.35, 0.4, s * 0.23], [-0.42, 0, s * 0.25], 0.03, W(C.wood, { seg: 5 }));
  }
  const A = [[-0.45, 0.42, 0.25], [0.35, 0.3, 0.2], [0.55, 0.62, 0.28], [-0.6, 0.72, 0.34]]; // prettier-ignore
  for (const s of [-1, 1]) out.poly(A.map(([x, y, z]) => [x, y, z * s]), W(C.teal2, { two: 1 })); // prettier-ignore
  for (const [i, j] of [[0, 1], [1, 2], [3, 0]]) out.poly([A[i], A[j], [A[j][0], A[j][1], -A[j][2]], [A[i][0], A[i][1], -A[i][2]]], W(tone(C.teal2, -0.12), { two: 1 })); // prettier-ignore
  for (const [x, y, z, r, c] of [[-0.3, 0.45, 0.1, 0.2, '#ef8a35'], [0.12, 0.42, -0.08, 0.22, '#f29a42'], [0.3, 0.5, 0.12, 0.14, '#d9702c'], [-0.1, 0.68, 0, 0.17, '#f6b24a']]) pumpkin(out, x, y, z, r, c); // prettier-ignore
  out.hardBox([-0.05, 0.34, 0], [1.2, 0.68, 0.6], { s: 'wood' });
}
/** a hen. She sits in a hole of the pigeons and is sure that nobody has noticed */
export function hen(out, c = '#fff1dc') {
  out.lathe([0, 0, 0], [[0.05, 0], [0.12, 0.05], [0.115, 0.13], [0.06, 0.22], [0.05, 0.29], [0.045, 0.33], [0, 0.36]], T(c, { seg: 9 })); // prettier-ignore
  out.poly(
    [
      [0, 0.29, 0.1],
      [0.022, 0.305, 0.04],
      [0, 0.325, 0.045],
      [-0.022, 0.305, 0.04],
    ],
    T('#f2a03a', { two: 1 }),
  );
  for (const [z, h] of [[-0.03, 0.035], [0, 0.05], [0.028, 0.035]]) out.ball([0, 0.355 + h * 0.4, z], 0.021, T('#d8352c', { seg: 5, rings: 4 })); // prettier-ignore
  out.ball([0, 0.262, 0.05], 0.018, T('#d8352c', { seg: 5, rings: 4 }));
  for (const s of [-1, 1]) {
    out.ball([s * 0.036, 0.322, 0.03], 0.0085, T('#2b2547', { seg: 5, rings: 4 }));
    out.poly([[s * 0.1, 0.17, 0.05], [s * 0.128, 0.1, 0.06], [s * 0.12, 0.07, -0.02], [s * 0.09, 0.12, -0.08]], T(tone(c, -0.16), { two: 1 })); // prettier-ignore
  }
}
/** a ladder that leans against something behind it (-z): h high */
export function ladder(out, x, z, h, w = 0.4) {
  for (const s of [-1, 1]) out.rod([x + (s * w) / 2, 0, z + h * 0.2], [x + (s * w * 0.86) / 2, h, z], 0.028, W(C.wood, { seg: 5 })); // prettier-ignore
  for (let i = 1, n = round(h / 0.33); i < n; i++) { const t = i / n; out.rod([x - w / 2, h * t, z + h * 0.2 * (1 - t)], [x + w / 2, h * t + 0.01, z + h * 0.2 * (1 - t)], 0.02, T(C.pale, { seg: 4 })); } // prettier-ignore
}
/** a small door of planks with a dark frame, on a front */
export function hatch(f, x, w, h, c) {
  flat(f, rect(x - w / 2 - 0.07, 0, x + w / 2 + 0.07, h + 0.08), 0.03, C.wood, { m: 'wall' });
  for (let i = 0; i < 4; i++) flat(f, rect(x - w / 2 + (i * w) / 4 + 0.008, 0.02, x - w / 2 + ((i + 1) * w) / 4 - 0.004, h), 0.045, i % 2 ? c : tone(c, 0.12), { m: 'wall' }); // prettier-ignore
  for (const y of [h * 0.22, h * 0.76])
    beam(f, [x - w / 2, y, 0.05], [x + w / 2, y + 0.05, 0.075], C.wood2, { m: 'thin' });
  f.ball([x + w * 0.34, h * 0.5, 0.075], 0.022, T(C.saffron, { seg: 6, rings: 4 }));
}
