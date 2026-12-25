// The 802 (a trolleybus, older than anybody who rides it) and the car of the funicular. Built like everything else; life.js drives them.
import { tone } from './shape.js';
import * as exact from '../sim/dmath.js'; // the same to the last bit in every browser
const { PI } = Math;
const flat = (out, p, c) => out.poly(p, { m: 'mark', c, s: null });
const IN = '#3a3364'; // the inside of a bus, in its own shade
/** an outline [[x, y], ...] from the lower right round to the lower left, pulled along z with a rounder nose and tail.
 *  open(i): this strip of the long middle part, and end(f, outline) the upper half of an end, are drawn by somebody else, with
 *  windows in them. What the ball hits is always the whole shell: a pane throws it back like the wall around it */
function loaf(out, prof, L, o) {
  const S = [
      [-L / 2, 0.86],
      [-L / 2 + 0.16, 0.95],
      [-L / 2 + 0.5, 1],
      [L / 2 - 0.5, 1],
      [L / 2 - 0.16, 0.95],
      [L / 2, 0.86],
    ],
    n = prof.length,
    P = (k, i) => [prof[i][0] * S[k][1], prof[i][1] > 1.2 ? prof[i][1] - (1 - S[k][1]) * 1.1 : prof[i][1], S[k][0]],
    v = [],
    ix = [];
  for (let k = 0; k < S.length; k++) for (let i = 0; i < n; i++) v.push(P(k, i));
  for (let k = 0; k < S.length - 1; k++)
    for (let i = 0; i < n - 1; i++) {
      if (k !== 2 || !o.open(i))
        out.poly([P(k + 1, i), P(k, i), P(k, i + 1), P(k + 1, i + 1)], {
          m: 'prop',
          c: o.col(i, prof),
          s: null,
          two: 1,
          back: IN,
        });
      ix.push((k + 1) * n + i, k * n + i, k * n + i + 1, (k + 1) * n + i, k * n + i + 1, (k + 1) * n + i + 1);
    }
  for (const [k, f] of [
    [S.length - 1, 1],
    [0, -1],
  ]) {
    const lower = Array.from({ length: n }, (_, i) => P(k, i)),
      mid = prof.findIndex((q, i) => i < n / 2 && q[1] >= o.waist),
      a = lower.slice(0, mid + 1).concat(lower.slice(n - 1 - mid)),
      b = lower.slice(mid, n - mid);
    out.poly(f > 0 ? a : a.reverse(), { m: 'prop', c: o.low, s: null, two: 1, back: IN });
    o.end(f, b);
    for (let i = 1; i < n - 1; i++) ix.push(k * n, k * n + i, k * n + i + 1);
  }
  out.skin(v, ix, {});
}
/** the long side of the bus, q 1 right, -1 left: walls, window posts and doors with real holes in them, and glass in the holes. The glass lies in
 *  the wall itself: set back, it leaves a slit you can see through past its edge */
function side(out, q, A, waist, L, col, stripe) {
  const n = 6,
    mm = (v) => +v.toFixed(3), // whole millimetres, so that a pane and its wall meet exactly
    wide = (L - 1.44) / n,
    at = (y) => q * (y > waist ? A - (0.01 * (y - waist)) / (2.36 - waist) : A),
    quad = (z0, z1, a, b, e, o) => {
      const p = [
        [at(a) + q * e, a, z1],
        [at(a) + q * e, a, z0],
        [at(b) + q * e, b, z0],
        [at(b) + q * e, b, z1],
      ];
      out.poly(q > 0 ? p : p.reverse(), { s: null, ...o });
    },
    holes = [],
    doors = [];
  for (let i = 0; i < n; i++) {
    const z0 = mm(-L / 2 + 0.72 + i * wide),
      z1 = mm(z0 + wide - 0.14);
    if (q < 0 && (i === 5 || i === 2)) {
      doors.push([z0 - 0.05, z1 + 0.05]);
      const m = mm((z0 + z1) / 2);
      holes.push([mm(z0 + 0.05), mm(m - 0.05), 0.62, 2.2], [mm(m + 0.05), mm(z1 - 0.05), 0.62, 2.2]);
    } else holes.push([z0, z1, mm(waist + 0.16), 2.24]);
  }
  const E = L / 2 - 0.5,
    line = (l) => [...new Set(l.map(mm))].sort((a, b) => a - b),
    Z = line([-E, E, ...holes.flatMap((h) => h.slice(0, 2)), ...doors.flat()]),
    Y = line([0.5, waist, 2.3, 2.36, ...holes.flatMap((h) => h.slice(2))]);
  for (let i = 0; i < Z.length - 1; i++)
    for (let k = 0; k < Y.length - 1; k++) {
      const z = (Z[i] + Z[i + 1]) / 2,
        y = (Y[k] + Y[k + 1]) / 2;
      if (holes.some((h) => z > h[0] && z < h[1] && y > h[2] && y < h[3])) continue;
      const c = doors.some((d) => z > d[0] && z < d[1]) && y < 2.3 ? stripe : y < waist ? col[0] : col[1];
      quad(Z[i], Z[i + 1], Y[k], Y[k + 1], 0, { m: 'prop', c, two: 1, back: IN });
    }
  // a door's pane bends at the waist, as the wall does
  for (const [z0, z1, a, b] of holes)
    for (const [u, v] of a < waist
      ? [
          [a, waist],
          [waist, b],
        ]
      : [[a, b]])
      quad(z0, z1, u, v, 0, { m: 'pane', c: '#26305e' });
  // two painted lines along the wall, which stop at the doors
  const ends = [-E, ...doors.flat().sort((a, b) => a - b), E];
  for (let i = 0; i < ends.length; i += 2) {
    quad(ends[i], ends[i + 1], waist - 0.09, waist + 0.05, 0.006, { m: 'mark', c: stripe });
    quad(ends[i], ends[i + 1], 0.72, 0.8, 0.006, { m: 'mark', c: tone(col[0], 0.4) });
  }
}
/** the upper half of the nose (f 1) or the tail (-1), with two panes in it. b: its outline, from the lower right round to the lower left */
function front(out, f, b, c) {
  const z = b[0][2],
    [lo, hi] = [1.5, 2.14],
    foot = b[0][1],
    wide = (y) => b[0][0] + ((b[1][0] - b[0][0]) * (y - foot)) / (b[1][1] - foot),
    put = (p, dz, o) => {
      const v = p.map(([x, y]) => [x, y, z - f * dz]);
      out.poly(f > 0 ? v : v.reverse(), { s: null, ...o });
    },
    wall = (p) => put(p, 0, { m: 'prop', c, two: 1, back: IN }),
    row = (x0, x1, X0, X1) => [
      [x0, lo],
      [x1, lo],
      [X1, hi],
      [X0, hi],
    ];
  wall([
    [-wide(foot), foot],
    [wide(foot), foot],
    [wide(lo), lo],
    [-wide(lo), lo],
  ]);
  wall(row(-wide(lo), -0.9, -wide(hi), -0.8));
  wall(row(-0.1, 0.1, -0.1, 0.1));
  wall(row(0.9, wide(lo), 0.8, wide(hi)));
  wall([[-wide(hi), hi], [wide(hi), hi], ...b.slice(1, -1).map(([x, y]) => [x, y])]);
  for (const e of [-1, 1])
    put(e > 0 ? row(0.1, 0.9, 0.1, 0.8) : row(-0.9, -0.1, -0.8, -0.1), 0, { m: 'pane', c: '#26305e' });
}
const FLOOR = 0.74;
/** what you see through the panes: a floor, seats, and the driver's place. Nothing in here can be reached, so none of it is solid */
function cabin(out, A, L, stripe) {
  const o = (c) => ({ m: 'prop', c, s: null });
  out.box([0, FLOOR - 0.03, 0], [A * 2 - 0.1, 0.06, L - 0.5], o('#4b4378'));
  const seat = (x, z, w, y = FLOOR) => {
    out.box([x, y + 0.22, z - 0.02], [w * 0.7, 0.44, 0.3], o('#2b2547'));
    out.box([x, y + 0.42, z + 0.02], [w, 0.1, 0.46], o(stripe));
    out.box([x, y + 0.66, z - 0.24], [w, 0.5, 0.09], o(stripe));
  };
  for (const z of [1.62, 0.5, -1.72, -2.78]) seat(-0.66, z, 0.8);
  for (const z of [1.6, 0.5, -0.58, -1.66, -2.74]) seat(0.66, z, 0.8);
  // the driver sits at the right. The wheel is where the hands are
  seat(0.56, 3.08, 0.56);
  out.box([0, 1.02, L / 2 - 0.36], [A * 1.7, 0.72, 0.3], o('#2b2547'));
  const ring = (i) => {
    const a = (i / 10) * PI * 2,
      v = exact.sin(a) * 0.2;
    return [0.57 + exact.cos(a) * 0.2, 1.61 + v * 0.57, 3.56 + v * 0.82];
  };
  for (let i = 0; i < 10; i++) out.rod(ring(i), ring(i + 1), 0.016, { ...o('#1c1838'), seg: 5 });
  out.rod([0.57, 1.61, 3.56], [0.57, 1.36, 3.76], 0.03, { ...o('#1c1838'), seg: 5 });
  out.rod(ring(0), ring(5), 0.014, { ...o('#1c1838'), seg: 5 });
}
export const VEHICLES = {
  trolley: {
    label: 'Trolleybus',
    defaults: { size: [2.36, 3, 8.4], color: '#1f8a6d', high: '#fff1d6', stripe: '#f2552c', surf: 'bus' },
    options: { color: ['#1f8a6d', 'color', 'Below'], high: ['#fff1d6', 'color', 'Above'] },
    /** its nose is +z */
    build(it, out) {
      const [w, h, L] = it.size,
        A = w / 2,
        y0 = 0.34,
        waist = 1.32,
        prof = [
          [A - 0.06, y0],
          [A, y0 + 0.16],
          [A, waist],
          [A - 0.01, 2.36],
          [A - 0.12, h - 0.24],
          [A - 0.42, h - 0.04],
          [-A + 0.42, h - 0.04],
          [-A + 0.12, h - 0.24],
          [-A + 0.01, 2.36],
          [-A, waist],
          [-A, y0 + 0.16],
          [-A + 0.06, y0],
        ],
        c = it.color,
        H = it.high;
      loaf(out, prof, L, {
        waist,
        low: c,
        high: H,
        col: (i) => (i < 2 || i > 8 ? c : i === 5 ? tone(H, 0.2) : H),
        open: (i) => i === 1 || i === 2 || i === 8 || i === 9,
        end: (f, b) => front(out, f, f > 0 ? b : [...b], H),
      });
      cabin(out, A, L, it.stripe);
      out.box([0, y0 - 0.02, 0], [w - 0.24, 0.1, L - 0.5], { m: 'prop', c: '#2b2547', d: 1 });
      for (const q of [1, -1]) {
        side(out, q, A, waist, L, [c, H], it.stripe);
        out.box([q * (A - 0.02), 2.05, L / 2 - 0.05], [0.16, 0.34, 0.1], { m: 'prop', c: '#2b2547', d: 1 });
        // a lamp and a bumper each side, front and back
        for (const f of [1, -1]) {
          out.in(q * 0.74, 0.86, f * (L / 2), f > 0 ? 0 : PI, (p) =>
            p.lathe(
              [0, 0, 0],
              [
                [0.17, 0, tone(c, 0.35)],
                [0.17, 0.05, tone(c, 0.35)],
                [0.13, 0.05, f > 0 ? '#ffe9b0' : '#e2402f'],
                [0, 0.09],
              ],
              { m: f > 0 ? 'glow' : 'prop', tilt: [0, PI / 2, 0], seg: 12, d: 1, as: 'skin' },
            ),
          );
        }
      }
      for (const f of [1, -1]) {
        out.box([0, 0.46, f * (L / 2 + 0.02)], [w * 0.8, 0.16, 0.12], { m: 'metal', c: '#e4dccb', d: 1 });
        out.in(0, 0, f * (L / 2 + 0.006), f > 0 ? 0 : PI, (q) => {
          q.span([-0.62, 2.28, -0.18], [0.62, 2.62, 0.05], { m: 'prop', c: '#2b2547', d: 1 });
          q.picture('s_802', -0.58, 2.31, 0.056, 1.16, 0.28);
          flat(
            q,
            [
              [-0.32, 0.72, 0],
              [0.32, 0.72, 0],
              [0.24, 1.08, 0],
              [-0.24, 1.08, 0],
            ],
            tone(c, -0.3),
          );
        });
      }
      // on the roof: vents, and the two poles that reach for the wires behind
      out.box([0, h + 0.03, 1.2], [0.9, 0.2, 1.1], { m: 'prop', c: tone(H, -0.16), d: 1 });
      out.box([0, h + 0.05, -0.8], [1.0, 0.24, 1.3], { m: 'prop', c: tone(c, 0.1), d: 1 });
      for (const q of [-1, 1])
        out.rod([q * 0.2, h + 0.15, -1.1], [q * 0.3, 5.0, -L / 2 - 1.0], 0.028, {
          m: 'metal',
          c: '#2b2547',
          d: 1,
          seg: 5,
        });
    },
  },
  wheel: {
    label: 'Wheel',
    defaults: { size: [0.3, 0.88, 0.88], color: '#e4dccb', surf: 'bus' },
    options: {},
    /** round about its own middle, axle along x */
    build(it, out) {
      const r = it.size[1] / 2,
        w = it.size[0] / 2;
      out.lathe(
        [0, 0, 0],
        [
          [0, -w, it.color],
          [r * 0.36, -w - 0.01, '#8a93b5'],
          [r * 0.62, -w + 0.02, '#2b2547'],
          [r * 0.94, -w, '#2b2547'],
          [r, -w * 0.6, '#231c3c'],
          [r, w * 0.6, '#2b2547'],
          [r * 0.94, w, '#2b2547'],
          [r * 0.62, w - 0.02, '#8a93b5'],
          [r * 0.36, w + 0.01, it.color],
          [0, w],
        ],
        { m: 'prop', tilt: [0, 0, PI / 2], seg: 16, s: null },
      );
      for (let i = 0; i < 5; i++)
        for (const q of [-1, 1])
          out.box(
            [q * (w + 0.004), exact.cos(i * 1.2566) * r * 0.48, exact.sin(i * 1.2566) * r * 0.48],
            [0.02, 0.07, 0.07],
            { m: 'prop', c: '#262a52', s: null },
          );
    },
  },
  ascensor: {
    label: 'Funicular car',
    defaults: { size: [2.1, 3.1, 2.9], color: '#f2552c', high: '#ffd56b', surf: 'ascensor' },
    options: { color: ['#f2552c', 'color', 'Below'], high: ['#ffd56b', 'color', 'Above'] },
    /** the floor of the cabin is level; its frame follows the slope. The cabin's floor is at y 0.5 */
    build(it, out) {
      const [w, h, l] = it.size,
        A = w / 2,
        B = l / 2,
        c = it.color,
        H = it.high,
        f = 0.55,
        t = h - 0.35,
        G = '#26305e';
      out.box([0, f - 0.06, 0], [w, 0.16, l], { m: 'prop', c: '#2b2547' });
      for (const q of [-1, 1])
        out.box([q * 0.72, 0.26, 0.5], [0.14, 0.5, l * 0.55], { m: 'metal', c: '#3a3a66', d: 1 });
      out.box([0, f + 0.46, 0], [w, 0.9, l], { m: 'prop', c });
      out.box([0, (f + 0.9 + t) / 2, 0], [w - 0.08, t - f - 0.9, l - 0.08], { m: 'glass', c: G });
      for (const x of [-1, 1])
        for (const z of [-1, -0.33, 0.33, 1])
          out.box([x * (A - 0.03), (f + 0.9 + t) / 2, z * (B - 0.06)], [0.09, t - f - 0.9, 0.12], {
            m: 'prop',
            c: H,
            d: 1,
          });
      for (const z of [-1, 1])
        for (const x of [-0.34, 0.34])
          out.box([x * A * 1.1, (f + 0.9 + t) / 2, z * (B - 0.03)], [0.1, t - f - 0.9, 0.09], {
            m: 'prop',
            c: H,
            d: 1,
          });
      out.box([0, t + 0.06, 0], [w + 0.14, 0.24, l + 0.14], { m: 'prop', c: H });
      out.prism(
        [
          [-A - 0.14, t + 0.18],
          [A + 0.14, t + 0.18],
          [A * 0.5, t + 0.48],
          [-A * 0.5, t + 0.48],
        ],
        -B - 0.14,
        B + 0.14,
        { m: 'metal', c: '#2c6fb0' },
      );
      for (const [q, yaw] of [
        [1, PI / 2],
        [-1, -PI / 2],
      ])
        out.in(q * (A + 0.006), 0, 0, yaw, (p) => p.picture('s_ascensor', -1.2, f + 0.24, 0, 2.4, 0.5));
      for (const z of [1, -1])
        out.box([0, f + 0.94, z * (B + 0.02)], [w + 0.06, 0.09, 0.08], { m: 'prop', c: '#fff1d6', d: 1 });
      out.lathe(
        [0, t - 0.02, B + 0.05],
        [
          [0.1, 0],
          [0.1, 0.12],
          [0, 0.12],
        ],
        { m: 'glow', c: '#ffe3a0', seg: 8, d: 1 },
      );
    },
  },
  /** the door over the bus lane, hinged at 0 and reaching to -x. As high as a fence: nobody hops over it */
  gate: {
    label: 'Bus gate',
    defaults: { size: [2.75, 2.25, 0.07], color: '#e2402f', surf: 'gate' },
    options: { color: ['#e2402f', 'color', 'Stripes'] },
    build(it, out) {
      const [w, h, d] = it.size,
        y0 = 0.12,
        y1 = h - 0.52;
      out.span([-w, y0, -d / 2], [0, h, d / 2], { m: 'metal', c: '#fff1d6' });
      for (const q of [1, -1])
        out.in(-w / 2, 0, (q * d) / 2, q > 0 ? 0 : PI, (p) => {
          const a = w / 2 - 0.07,
            n = 4,
            s = (2 * a) / n,
            lean = 0.55;
          for (let i = 0; i < n; i++) {
            const x = -a + i * s,
              cut = (v) => Math.max(-a, Math.min(a, v));
            flat(
              p,
              [
                [cut(x - lean * 0.5), y0 + 0.07, 0.004],
                [cut(x - lean * 0.5 + s / 2), y0 + 0.07, 0.004],
                [cut(x + lean * 0.5 + s / 2), y1, 0.004],
                [cut(x + lean * 0.5), y1, 0.004],
              ],
              it.color,
            );
          }
          p.picture('v_solobus', -a, y1 + 0.06, 0.004, 2 * a, h - y1 - 0.12);
        });
    },
  },
  /** a coin big enough to see from the square. A present, not a thing: balls fly through it */
  coin: {
    label: 'Coin',
    defaults: { size: [0.46, 0.46, 0.07], color: '#ffc93f', surf: 'misc' },
    options: {},
    build(it, out) {
      const r = it.size[0] / 2;
      out.lathe(
        [0, 0, -0.035],
        [
          [0, 0],
          [r, 0],
          [r, 0.07],
          [0, 0.07],
        ],
        { m: 'prop', c: it.color, tilt: [0, Math.PI / 2, 0], seg: 20, s: null },
      );
      for (const z of [-1, 1])
        out.lathe(
          [0, 0, z > 0 ? 0.035 : -0.04],
          [
            [0, 0],
            [r * 0.7, 0],
            [r * 0.7, 0.005],
            [0, 0.005],
          ],
          { m: 'prop', c: '#f2992e', tilt: [0, Math.PI / 2, 0], seg: 20, s: null },
        );
      for (const z of [-0.042, 0.042]) out.box([0, 0, z], [0.05, 0.19, 0.006], { m: 'prop', c: '#fff3cf', s: null });
    },
  },
  /** the bell in the chapel's arch, hanging from 0, 0, 0 */
  bell: {
    label: 'Church bell',
    defaults: { size: [1.16, 1.12, 1.16], color: '#ffc23c', surf: 'bell' },
    options: {},
    build(it, out) {
      const r = it.size[0] / 2,
        h = it.size[1];
      out.rod([0, 0, 0], [0, -0.14, 0], 0.05, { m: 'prop', c: '#8f6350', d: 1 });
      out.lathe(
        [0, -h, 0],
        [
          [0, 0.1],
          [r * 0.84, 0],
          [r, 0],
          [r * 0.98, 0.07],
          [r * 0.74, h * 0.28],
          [r * 0.62, h * 0.62],
          [r * 0.4, h * 0.82],
          [0, h * 0.88],
        ],
        { m: 'prop', c: it.color, seg: 18, hardSeg: 12 },
      );
      out.lathe(
        [0, -h + 0.09, 0],
        [
          [r * 0.965, 0],
          [r * 0.93, 0.05],
        ],
        { m: 'prop', c: '#c4703e', seg: 18, s: null },
      );
      out.ball([0, -h - 0.02, 0], 0.085, { m: 'prop', c: '#7a4c46', d: 1, seg: 8, rings: 6 });
    },
  },
};
