// What closes the two ends of the street: road works in the north, a fruit lorry unloading in the south. Big clean shapes that are fun to hit.
// All face +z. Side views are drawn as outlines [[z, y], ...] and pulled along x (slab).
import { tone } from './shape.js';
import { arc, awning } from './houses.js';
import { slab } from './street.js';
import * as exact from '../sim/dmath.js'; // the same to the last bit in every browser
const { PI } = Math,
  INK = '#2b2547',
  CREAM = '#fff1d6',
  GLASS = '#26305e',
  SHINE = '#6f9cc4';
/** paint on a side: P is [[z, y], ...] turning left as seen from -x. q: 1 the right side, -1 the left */
const on = (out, q, x, P, c) => {
  const p = P.map(([z, y]) => [q * x, y, z]);
  out.poly(q > 0 ? p.reverse() : p, { m: 'mark', c, s: null });
};
const oblong = (l, r, y) => [...arc(l, y, r, -PI / 2, PI / 2, 7), ...arc(-l, y, r, PI / 2, 1.5 * PI, 7)];
const round = (z, y, r, n = 14) => arc(z, y, r, 0, 2 * PI, n).slice(0, -1);
const tyre = (out, x, z, r, w, hub) => {
  out.rod([x - w / 2, r, z], [x + w / 2, r, z], r, { m: 'prop', c: '#2a2342', seg: 16 });
  const q = Math.sign(x);
  on(out, q, Math.abs(x) + w / 2 + 0.004, round(z, r, r * 0.58), hub);
  on(out, q, Math.abs(x) + w / 2 + 0.008, round(z, r, r * 0.22, 8), INK);
};
export const WORKS = {
  /** a digger with its bucket held up like a cup, full of sand. A ball in the bucket stays there */
  digger: {
    label: 'Digger',
    defaults: { size: [2.5, 3.6, 6], color: '#ffd84a', surf: 'digger' },
    options: { color: ['#ffd84a', 'color', 'Paint'] },
    build(it, out) {
      const c = it.color,
        s = out.surf,
        P = { m: 'prop', c };
      for (const q of [-1, 1]) {
        slab(out, q > 0 ? 0.62 : -1.25, q > 0 ? 1.25 : -0.62, oblong(1.24, 0.38, 0.38), { m: 'prop', c: INK });
        on(out, q, 1.254, oblong(1.22, 0.25, 0.38), '#5a4c74');
        for (const z of [-1.2, 0, 1.2]) on(out, q, 1.258, round(z, 0.38, 0.17, 10), CREAM);
      }
      out.box([0, 0.55, 0], [1.3, 0.8, 1.9], { m: 'prop', c: tone(INK, 0.1) });
      const body = [
        [-1.85, 0.95],
        [0.95, 0.95],
        [0.95, 1.72],
        [-1.3, 1.95],
        [-1.85, 1.62],
      ];
      slab(out, -1.15, 1.15, body, P);
      for (const q of [-1, 1]) {
        on(
          out,
          q,
          1.154,
          [
            [-1.85, 0.95],
            [0.95, 0.95],
            [0.95, 1.13],
            [-1.85, 1.13],
          ],
          INK,
        );
        on(
          out,
          q,
          1.154,
          [
            [-1.6, 1.3],
            [-0.75, 1.3],
            [-0.62, 1.62],
            [-1.6, 1.62],
          ],
          tone(c, -0.35),
        );
      }
      // the cabin
      const wide = [-1.12, -0.12],
        lean = (y) => 0.95 - (0.17 * (y - 1.72)) / 1.05;
      slab(
        out,
        ...wide,
        [
          [-0.35, 1.72],
          [0.95, 1.72],
          [lean(2.77), 2.77],
          [-0.35, 2.77],
        ],
        P,
      );
      out.box([-0.62, 2.82, 0.25], [1.14, 0.12, 1.34], { m: 'prop', c: CREAM });
      const pane = (a, b, y0, y1, col, e) =>
        out.poly(
          [
            [a[0], y0, lean(y0) + e],
            [a[1], y0, lean(y0) + e],
            [b[1], y1, lean(y1) + e],
            [b[0], y1, lean(y1) + e],
          ],
          { m: 'mark', c: col, s: null },
        );
      pane([-1.03, -0.21], [-1.03, -0.21], 1.84, 2.68, GLASS, 0.006);
      pane([-0.9, -0.72], [-0.6, -0.42], 1.84, 2.68, SHINE, 0.01);
      for (const [q, x] of [
        [-1, 1.126],
        [1, -0.114],
      ])
        on(
          out,
          q,
          x,
          [
            [-0.2, 1.84],
            [lean(1.84) - 0.1, 1.84],
            [lean(2.66) - 0.1, 2.66],
            [-0.2, 2.66],
          ],
          GLASS,
        );
      out.rod([0.85, 1.75, -0.7], [0.85, 2.45, -0.7], 0.07, { m: 'metal', c: INK, seg: 8, d: 1 });
      // the arm: two bends and a cup
      const x0 = 0.2,
        x1 = 0.58;
      slab(
        out,
        x0,
        x1,
        [
          [0.5, 1.62],
          [0.95, 1.4],
          [2.2, 3.05],
          [1.95, 3.6],
          [1.62, 3.45],
        ],
        P,
      );
      slab(
        out,
        x0,
        x1,
        [
          [1.95, 3.6],
          [2.2, 3.05],
          [3.08, 2.95],
          [3.16, 3.3],
        ],
        P,
      );
      slab(
        out,
        x0 + 0.05,
        x1 - 0.05,
        [
          [2.84, 3.42],
          [3.24, 3.42],
          [3.44, 2.05],
          [3.22, 2.05],
        ],
        { m: 'prop', c: tone(c, 0.3) },
      );
      for (const x of [x0 - 0.08, x1 + 0.08])
        out.rod([x, 1.45, 1], [x, 2.75, 1.72], 0.055, { m: 'metal', c: CREAM, seg: 8, d: 1 });
      const B = { m: 'metal', c: '#4a4a86', p: s + '.bucket' },
        b0 = -0.2,
        b1 = 0.98,
        cup = [
          [3.3, 2.1],
          [3.36, 1.72],
          [3.64, 1.5],
          [4.1, 1.62],
          [4.34, 2.1],
        ];
      slab(out, b0, b1, cup, B);
      out.box([(b0 + b1) / 2, 2.11, 3.82], [b1 - b0 - 0.04, 0.05, 1.0], { m: 'prop', c: '#f2d08a', s: 'sand' });
      for (const x of [b0, b1 - 0.06])
        slab(
          out,
          x,
          x + 0.06,
          [
            [3.29, 2.08],
            [4.33, 2.08],
            [4.44, 2.32],
            [3.27, 2.38],
          ],
          B,
        );
      out.box([(b0 + b1) / 2, 2.23, 3.29], [b1 - b0, 0.3, 0.06], B);
      out.box([(b0 + b1) / 2, 2.2, 4.37], [b1 - b0, 0.27, 0.06], { ...B, pitch: 0.42 });
      for (let i = 0; i < 4; i++)
        out.box([b0 + 0.15 + i * 0.293, 2.37, 4.46], [0.14, 0.2, 0.06], { m: 'metal', c: CREAM, pitch: 0.42, d: 1 });
    },
  },
  /** big pipes in a heap. They are open: a ball can go in at one end and out at the other */
  pipes: {
    label: 'Pipes',
    defaults: { size: [2.1, 2, 2.4], color: '#e2703a', lip: '#ffd56b', surf: 'pipes' },
    options: { color: ['#e2703a', 'color', 'Colour'], lip: ['#ffd56b', 'color', 'Ends'] },
    build(it, out) {
      const [w, , l] = it.size,
        r = w / 4,
        i = r - 0.09,
        up = r * Math.sqrt(3);
      for (const [x, y, z] of [
        [-r, r, 0],
        [r, r, 0.12],
        [0, r + up, -0.1],
      ])
        out.lathe(
          [x, y, z - l / 2],
          [
            [r, 0, it.lip],
            [r, 0.16, it.color],
            [r, l - 0.16, it.lip],
            [r, l, it.lip],
            [i, l, tone(it.color, -0.45)],
            [i, 0, it.lip],
            [r, 0],
          ],
          { m: 'prop', tilt: [0, PI / 2, 0], seg: 18, hardSeg: 16, as: 'skin' },
        );
      for (const q of [-1, 1])
        out.prism(
          [
            [q * w * 0.5, 0],
            [q * (w * 0.5 + 0.02), 0.2],
            [q * (w * 0.5 + 0.2), 0],
          ],
          0.5,
          0.8,
          { m: 'prop', c: '#8a5a3a', d: 1 },
        );
    },
  },
  /** a lorry with a painted box. pic: what is on its sides */
  lorry: {
    label: 'Lorry',
    defaults: { size: [2.05, 2.95, 5.3], color: '#2f8f86', box: CREAM, surf: 'lorry', pic: 'v_frutas' },
    options: { color: ['#2f8f86', 'color', 'Cabin'], box: [CREAM, 'color', 'Box'] },
    build(it, out) {
      const [w, h, l] = it.size,
        A = w / 2,
        L = l / 2,
        c = it.color,
        cut = L - 1.75,
        y0 = 0.74;
      out.box([0, 0.57, -0.1], [w * 0.72, 0.36, l - 0.5], { m: 'prop', c: INK });
      out.span([-A, y0, -L], [A, h, cut], { m: 'prop', c: it.box });
      const E = { m: 'prop', c: tone(it.box, -0.12), d: 1 };
      for (const y of [y0 + 0.03, h - 0.03]) {
        for (const q of [-1, 1]) out.box([q * A, y, (cut - L) / 2], [0.06, 0.12, cut + L + 0.06], E);
        for (const z of [-L, cut]) out.box([0, y, z], [w, 0.12, 0.06], E);
      }
      for (const q of [-1, 1]) for (const z of [-L, cut]) out.box([q * A, (y0 + h) / 2, z], [0.06, h - y0, 0.06], E);
      for (const [q, yaw] of [
        [1, PI / 2],
        [-1, -PI / 2],
      ])
        out.in(q * (A + 0.006), 0, (cut - L) / 2, yaw, (p) =>
          p.picture(it.pic, -(cut + L) / 2 + 0.05, y0 + 0.11, 0, cut + L - 0.1, h - y0 - 0.22),
        );
      // the cabin
      const z0 = cut + 0.1,
        face = [
          [z0, 0.5],
          [L, 0.5],
          [L, 1.36],
          [L - 0.34, 2.24],
          [z0, 2.34],
        ],
        a = A - 0.06;
      slab(out, -a, a, face, { m: 'prop', c });
      const at = (y) => L - (0.34 * (y - 1.36)) / 0.88;
      const pane = (x, y, u, v, col, e) =>
        out.poly(
          [
            [x[0], y, at(y) + e],
            [x[1], y, at(y) + e],
            [u[1], v, at(v) + e],
            [u[0], v, at(v) + e],
          ],
          { m: 'mark', c: col, s: null },
        );
      pane([-a + 0.1, a - 0.1], 1.46, [-a + 0.14, a - 0.14], 2.14, GLASS, 0.006);
      pane([-0.62, -0.32], 1.46, [-0.22, 0.08], 2.14, SHINE, 0.01);
      for (const q of [-1, 1]) {
        on(
          out,
          q,
          a + 0.004,
          [
            [z0 + 0.3, 1.42],
            [at(1.42) - 0.12, 1.42],
            [at(2.1) - 0.12, 2.1],
            [z0 + 0.3, 2.1],
          ],
          GLASS,
        );
        on(
          out,
          q,
          a + 0.004,
          [
            [z0, 1.12],
            [L, 1.12],
            [L, 1.24],
            [z0, 1.24],
          ],
          CREAM,
        );
        out.box([q * (a + 0.12), 1.7, L - 0.2], [0.2, 0.34, 0.07], { m: 'prop', c: INK, d: 1 });
        out.in(q * 0.66, 0.92, L, 0, (p) =>
          p.lathe(
            [0, 0, 0],
            [
              [0.15, 0, CREAM],
              [0.15, 0.04, CREAM],
              [0.11, 0.04, '#ffe9b0'],
              [0, 0.07],
            ],
            { m: 'prop', tilt: [0, PI / 2, 0], seg: 12, d: 1, as: 'skin' },
          ),
        );
        tyre(out, q * (A - 0.17), L - 0.72, 0.42, 0.3, CREAM);
        tyre(out, q * (A - 0.17), -L + 1.1, 0.42, 0.3, CREAM);
      }
      out.poly(
        [
          [-0.42, 0.8, L + 0.005],
          [0.42, 0.8, L + 0.005],
          [0.42, 1.04, L + 0.005],
          [-0.42, 1.04, L + 0.005],
        ],
        { m: 'mark', c: INK, s: null },
      );
      out.box([0, 0.52, L + 0.04], [w - 0.06, 0.2, 0.14], { m: 'metal', c: '#e4dccb' });
    },
  },
  /** a market stall: a striped roof, a table, and fruit you can knock a ball off. Its back stands to a wall */
  stall: {
    label: 'Fruit stall',
    defaults: { size: [2.3, 2.3, 1.3], color: '#e8447a', cols: ['#f2552c', CREAM], surf: 'stall' },
    options: { color: ['#e8447a', 'color', 'Table'] },
    build(it, out) {
      const [w, h, d] = it.size,
        s = out.surf,
        W = w / 2,
        top = 0.78;
      out.span([-W + 0.1, 0, -d / 2 + 0.05], [W - 0.1, top - 0.06, d / 2 - 0.12], { m: 'prop', c: it.color });
      out.span([-W, top - 0.06, -d / 2], [W, top, d / 2], { m: 'prop', c: '#d58a4c' });
      for (const x of [-W + 0.04, W - 0.04])
        for (const z of [-d / 2 + 0.04, d / 2 + 0.1])
          out.rod([x, 0, z], [x, z > 0 ? h - 0.42 : h, z], 0.035, { m: 'prop', c: CREAM, seg: 8, d: 1 });
      out.in(0, 0, -d / 2 + 0.02, 0, (q) =>
        awning(q, { x: -W - 0.1, y: h, w: w + 0.2, deep: d + 0.3, drop: 0.42, cols: it.cols, s: s + '.roof' }),
      );
      // three trays that lean towards you: melons, lemons, tomatoes
      const n = 3,
        t = (w - 0.2) / n;
      [
        ['#3f8f4a', 0.17, 2, 2],
        ['#ffd23f', 0.1, 3, 3],
        ['#e2402f', 0.1, 3, 3],
      ].forEach(([c, r, nx, nz], k) => {
        const x = -W + 0.1 + t * (k + 0.5),
          D = d - 0.35,
          a = 0.3;
        out.box([x, top + 0.17, 0.02], [t - 0.08, 0.1, D], { m: 'prop', c: '#8a5a3a', pitch: a });
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < nz; j++) {
            const z = (j / (nz - 1) - 0.5) * (D - 2 * r - 0.06);
            out.ball([x + (i / (nx - 1) - 0.5) * (t - 0.12 - 2 * r), top + 0.21 + r - z * exact.tan(a), 0.02 + z], r, {
              m: 'prop',
              c,
              seg: 10,
              rings: 7,
              p: s + '.fruit',
              ...(k ? {} : { stripes: [c, tone(c, 0.3), c, tone(c, 0.3), c, tone(c, 0.3)], seg: 12 }),
            });
          }
      });
    },
  },
  /** a road sign on two legs: a cat at work */
  worksign: {
    label: 'Works sign',
    defaults: { size: [1.05, 1.5, 0.06], surf: 'barrier' },
    options: {},
    build(it, out) {
      const [w, h] = it.size,
        r = w / Math.SQRT2;
      out.in(0, h - w * 0.72, 0, 0, (q) => {
        const D = [
          [0, -r],
          [r, 0],
          [0, r],
          [-r, 0],
        ];
        q.prism(D, -0.02, 0.02, { m: 'prop', c: INK });
        q.picture('v_obras', -r, -r, 0.024, 2 * r, 2 * r);
        q.in(0, 0, 0, PI, (p) =>
          p.poly(
            D.map(([x, y]) => [x * 0.9, y * 0.9, 0.024]),
            { m: 'mark', c: '#8a93b5', s: null },
          ),
        );
      });
      for (const q of [-1, 1])
        out.rod([q * 0.28, 0, 0.16 * q], [q * 0.1, h - w * 0.72, -0.05], 0.03, { m: 'metal', c: INK, seg: 6, d: 1 });
    },
  },
};
