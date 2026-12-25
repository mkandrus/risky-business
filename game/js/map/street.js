// The street: floors, steps, walls that hold the hill up, railings, lamps, cables and everything people leave outside.
import { TAU, dice, tone, mix } from './shape.js';
import { arc, pickets, wall } from './houses.js';
import * as exact from '../sim/dmath.js'; // the same to the last bit in every browser
const { PI, min, max, floor, round } = Math,
  { sin, cos, hypot } = exact;
const near = (v, a) => v.map((q, i) => q + a[i]);
/** an outline in the y-z plane, pulled sideways: [[z, y], ...] between x0 and x1 */
export const slab = (out, x0, x1, pts, o) => out.in(x1, 0, 0, -PI / 2, (q) => q.prism(pts, 0, x1 - x0, o));
/** something lying on the ground: a polygon of paint. y goes up a hair so paint can lie on paint */
const mark = (out, pts, c, y = 0.004) =>
  out.poly(
    pts.map(([x, z]) => [x, y, z]),
    { m: 'mark', c, s: null },
  );
const disc = (out, x, z, r0, r1, a0, a1, n, c, y) => {
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n,
      b = a0 + ((a1 - a0) * (i + 1)) / n,
      P = (r, t) => [x + r * cos(t), z - r * sin(t)];
    mark(out, r0 ? [P(r0, a), P(r1, a), P(r1, b), P(r0, b)] : [P(0, 0), P(r1, a), P(r1, b)], c, y);
  }
};
/** stones in a wall: a few courses, each stone a flat plane with a bevelled edge. fill: how much of the wall shows them, 0..1 */
export function stones(out, w, h, o, r) {
  const c = o.c,
    fill = o.fill ?? 1,
    S = o.size || 1;
  out.poly(
    [
      [0, 0, 0],
      [w, 0, 0],
      [w, h, 0],
      [0, h, 0],
    ],
    { c: tone(c, -0.16), s: null },
  );
  for (let y = 0; y < h - 0.05; ) {
    let e = min(h - y, r.in(0.34, 0.6) * S);
    if (h - y - e < 0.2) e = h - y;
    for (let x = -r.in(0, 0.6) * S; x < w; ) {
      const l = r.in(0.5, 1.35) * S,
        a = max(0.0, x),
        b = min(w, x + l);
      x += l;
      if (b - a < 0.12) continue;
      const k = sin((a + (o.seed || 0)) * 0.55) + sin(y * 0.9 + a * 0.21) * 0.8;
      if (fill < 1 && (k + 1.8) / 3.6 > fill * 1.15 + r.in(-0.1, 0.1)) continue;
      const g = 0.028,
        z = r.in(0.012, 0.03),
        cc = tone(c, r.of([-0.06, 0, 0.06, 0.14])),
        A = [
          [a + g, y + g],
          [b - g, y + g],
          [b - g, y + e - g],
          [a + g, y + e - g],
        ],
        m = 0.035,
        B = [
          [a + g + m, y + g + m],
          [b - g - m, y + g + m],
          [b - g - m * 1.6, y + e - g - m],
          [a + g + m, y + e - g - m * 1.3],
        ];
      out.poly(
        B.map(([u, v]) => [u, v, z]),
        { c: cc, s: null },
      );
      for (const i of [0, 1, 2, 3]) {
        const j = (i + 1) % 4;
        out.poly(
          [
            [...A[i], 0.001],
            [...A[j], 0.001],
            [...B[j], z],
            [...B[i], z],
          ],
          { c: i === 2 ? tone(cc, 0.2) : i ? cc : tone(cc, -0.2), s: null },
        );
      }
    }
    y += e;
  }
}
const FLOOR = {
  /** big calm slabs: the joints are only a shade darker, and two or three very big worn patches lie over them */
  slab(out, w, d, o, r) {
    const S = o.tile || 2.6,
      a = max(1, round(w / S)),
      b = max(1, round(d / S)),
      g = 0.011;
    const e = 0.02; // a little under its neighbours: no light between two floors
    out.poly(
      [
        [-w / 2 - e, -0.01, e],
        [w / 2 + e, -0.01, e],
        [w / 2 + e, -0.01, -d - e],
        [-w / 2 - e, -0.01, -d - e],
      ],
      { m: 'ground', c: tone(o.c, -0.2), s: null },
    );
    for (let i = 0; i < a; i++)
      for (let j = 0; j < b; j++) {
        const x0 = -w / 2 + (w * i) / a + (i ? g : 0),
          x1 = -w / 2 + (w * (i + 1)) / a - (i < a - 1 ? g : 0),
          z0 = (-d * j) / b - (j ? g : 0),
          z1 = (-d * (j + 1)) / b + (j < b - 1 ? g : 0);
        out.poly(
          [
            [x0, 0, z0],
            [x1, 0, z0],
            [x1, 0, z1],
            [x0, 0, z1],
          ],
          { m: 'ground', c: tone(o.c, r.of([0, 0, 0, 0.03, -0.03, -0.06])), s: null },
        );
      }
    // worn patches: one big ragged shape each, [x, z, how wide, how deep, darker or lighter]
    for (const [x, z, a, b, k] of o.worn || []) {
      const f = r.in(0, 6),
        P = Array.from({ length: 18 }, (_, i) => {
          const t = (-i / 18) * TAU,
            l = 1 + 0.12 * sin(2 * t + f) + 0.07 * sin(3 * t - f);
          return [x + cos(t) * a * l, z + sin(t) * b * l];
        }).reverse();
      P.forEach((p, i) => mark(out, [[x, z], p, P[(i + 1) % 18]], tone(o.c, k), 0.0015));
    }
  },
  cobble(out, w, d, o, r) {
    const S = o.tile || 0.26,
      b = max(1, round(d / S)),
      a = round(w / S);
    out.poly(
      [
        [-w / 2, -0.02, 0],
        [w / 2, -0.02, 0],
        [w / 2, -0.02, -d],
        [-w / 2, -0.02, -d],
      ],
      { m: 'ground', c: tone(o.c, -0.45), s: null },
    );
    for (let j = 0; j < b; j++)
      for (let i = 0; i < a; i++) {
        if (o.sparse && r() < o.sparse) continue;
        const e = j % 2 ? 0.5 : 0,
          x0 = max(-w / 2, -w / 2 + ((i + e) * w) / a) + 0.012,
          x1 = min(w / 2, -w / 2 + ((i + e + 1) * w) / a) - 0.012,
          z0 = (-d * j) / b - 0.012,
          z1 = (-d * (j + 1)) / b + 0.012,
          m = S * 0.17,
          y = r.in(0, 0.012),
          c = tone(o.c, r.of([-0.12, -0.04, 0, 0.06, 0.14]));
        if (x1 - x0 < 0.06) continue;
        out.poly(
          [
            [x0 + m, y, z0 - m],
            [x1 - m, y, z0 - m],
            [x1 - m, y, z1 + m],
            [x0 + m, y, z1 + m],
          ],
          { m: 'ground', c, s: null },
        );
        const A = [
            [x0, z0],
            [x1, z0],
            [x1, z1],
            [x0, z1],
          ],
          B = [
            [x0 + m, z0 - m],
            [x1 - m, z0 - m],
            [x1 - m, z1 + m],
            [x0 + m, z1 + m],
          ];
        for (const q of [0, 1, 2, 3])
          out.poly(
            [
              [A[q][0], -0.02, A[q][1]],
              [A[(q + 1) % 4][0], -0.02, A[(q + 1) % 4][1]],
              [B[(q + 1) % 4][0], y, B[(q + 1) % 4][1]],
              [B[q][0], y, B[q][1]],
            ],
            { m: 'ground', c: tone(c, q === 0 ? 0.06 : -0.1), s: null },
          );
      }
  },
  /** boards: along x, or along z with turn */
  plank(out, w, d, o, r) {
    const n = round((o.turn ? w : d) / 0.2),
      L = o.turn ? d : w;
    out.poly(
      [
        [-w / 2, -0.03, 0],
        [w / 2, -0.03, 0],
        [w / 2, -0.03, -d],
        [-w / 2, -0.03, -d],
      ],
      { m: 'ground', c: tone(o.c, -0.6), s: null },
    );
    for (let i = 0; i < n; i++) {
      const c = tone(o.c, r.of([-0.14, -0.05, 0, 0.05, 0.12])),
        cut = r.in(0.25, 0.75) * L,
        a = i / n,
        b = (i + 1) / n,
        g = 0.007;
      for (const [u0, u1] of [
        [0, cut - 0.006],
        [cut + 0.006, L],
      ]) {
        const P = o.turn
          ? [
              [-w / 2 + w * a + g, -u0],
              [-w / 2 + w * b - g, -u0],
              [-w / 2 + w * b - g, -u1],
              [-w / 2 + w * a + g, -u1],
            ]
          : [
              [-w / 2 + u0, -d * a - g],
              [-w / 2 + u1, -d * a - g],
              [-w / 2 + u1, -d * b + g],
              [-w / 2 + u0, -d * b + g],
            ];
        out.poly(
          P.map(([x, z]) => [x, 0, z]),
          { m: 'ground', c: u0 ? tone(c, 0.05) : c, s: null },
        );
      }
    }
  },
  plain(out, w, d, o, r) {
    const S = o.tile || 3,
      a = max(1, round(w / S)),
      b = max(1, round(d / S));
    for (let i = 0; i < a; i++)
      for (let j = 0; j < b; j++)
        out.poly(
          [
            [-w / 2 + (w * i) / a, 0, (-d * j) / b],
            [-w / 2 + (w * (i + 1)) / a, 0, (-d * j) / b],
            [-w / 2 + (w * (i + 1)) / a, 0, (-d * (j + 1)) / b],
            [-w / 2 + (w * i) / a, 0, (-d * (j + 1)) / b],
          ],
          { m: 'ground', c: o.c, s: null },
        );
    // big old repairs, each one flat colour
    for (let i = 0; i < (o.repairs || 0); i++) {
      const x = r.in(-w / 2 + 1, w / 2 - 1),
        z = -r.in(1, d - 1),
        u = r.in(0.5, 1.3),
        v = r.in(0.8, 2.6);
      if ((o.keep || []).some(([a, b]) => o.at[2] + z + v > a && o.at[2] + z - v < b)) continue;
      mark(
        out,
        [
          [x - u, z + v],
          [x + u * 0.94, z + v * 0.96],
          [x + u, z - v],
          [x - u * 0.96, z - v * 0.93],
        ],
        tone(o.c, r.of([-0.1, 0.06])),
      );
    }
  },
};
const cable = (out, a, b, sag, o = {}) => {
  const n = o.n || max(3, min(9, round(hypot(b[0] - a[0], b[2] - a[2]) / 1.8))),
    at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < n; i++)
    out.rod(at(i / n), at((i + 1) / n), o.r || 0.02, {
      m: 'thin',
      c: o.c || '#2b2547',
      seg: 3,
      open: 1,
      s: o.s === undefined ? 'wire' : o.s,
      d: 1,
    });
  return at;
};
const GARB = {
  shirt: [
    [-0.2, 0],
    [-0.42, -0.14],
    [-0.35, -0.3],
    [-0.22, -0.23],
    [-0.22, -0.68],
    [0.22, -0.68],
    [0.22, -0.23],
    [0.35, -0.3],
    [0.42, -0.14],
    [0.2, 0],
  ],
  pants: [
    [-0.2, 0],
    [-0.23, -0.9],
    [-0.05, -0.9],
    [0, -0.3],
    [0.05, -0.9],
    [0.23, -0.9],
    [0.2, 0],
  ],
  sheet: [
    [-0.55, 0],
    [-0.55, -1.0],
    [0.55, -0.96],
    [0.55, 0],
  ],
  towel: [
    [-0.26, 0],
    [-0.26, -0.72],
    [0.26, -0.7],
    [0.26, 0],
  ],
  sock: [
    [-0.06, 0],
    [-0.06, -0.22],
    [-0.05, -0.32],
    [0.13, -0.32],
    [0.13, -0.24],
    [0.06, -0.2],
    [0.06, 0],
  ],
};
function hang(out, x, y, z, kind, c, back = 0) {
  const p = GARB[kind],
    T =
      kind === 'shirt'
        ? [
            [0, 1, 2],
            [0, 2, 3],
            [9, 6, 7],
            [9, 7, 8],
            [0, 3, 6],
            [0, 6, 9],
            [3, 4, 5],
            [3, 5, 6],
          ]
        : kind === 'pants'
          ? [
              [0, 1, 2],
              [0, 2, 3],
              [0, 3, 6],
              [3, 4, 5],
              [3, 5, 6],
            ]
          : p.slice(2).map((_, i) => [0, i + 1, i + 2]);
  for (const t of T)
    out.poly(
      t.map((i) => [x + p[i][0], y + p[i][1], z + -p[i][1] * back]),
      { m: 'cloth', c, two: 1, back: tone(c, -0.12), d: 1 },
    );
}
export const STREET = {
  floor: {
    label: 'Ground',
    defaults: { size: [6, 1, 6], color: '#d9c3a2', style: 'slab' },
    options: {
      color: ['#d9c3a2', 'color', 'Colour'],
      style: ['slab', ['slab', 'cobble', 'plank', 'plain'], 'Laid with'],
      tile: [1.55, 0.2, 6, 'Size of one stone'],
    },
    /** at: the middle of the front edge, on top. size: width, thickness, depth */
    build(it, out) {
      const [w, h, d] = it.size;
      FLOOR[it.style || 'slab'](out, w, d, { ...it, c: it.color }, dice(it.at[0] + it.at[2] * 3 + 7));
      out.hardBox([0, -h / 2, -d / 2], [w, h, d], {});
      // two: between the last two boards you see the inside of the edge
      const e = { m: 'ground', c: it.side || tone(it.color, -0.2), s: null, two: 1, back: tone(it.color, -0.5) };
      const s = it.sides ?? 'fblr';
      // slabs lie on a bed that is a little wider: the edge goes round that
      const slab = (it.style || 'slab') === 'slab',
        g = slab ? 0.02 : 0,
        W = w / 2 + g,
        top = slab ? -0.01 : 0;
      const f = (a, b) =>
        out.poly(
          [
            [a[0], -h, a[1]],
            [b[0], -h, b[1]],
            [b[0], top, b[1]],
            [a[0], top, a[1]],
          ],
          e,
        );
      if (s.includes('f')) f([-W, g], [W, g]);
      if (s.includes('b')) f([W, -d - g], [-W, -d - g]);
      if (s.includes('l')) f([-W, -d - g], [-W, g]);
      if (s.includes('r')) f([W, g], [W, -d - g]);
      if (s.includes('u'))
        out.poly(
          [
            [-w / 2, -h, -d],
            [w / 2, -h, -d],
            [w / 2, -h, 0],
            [-w / 2, -h, 0],
          ],
          { ...e, c: tone(it.color, -0.5) },
        );
    },
  },
  box: {
    label: 'Block',
    defaults: { size: [1, 1, 1], color: '#d9c3a2' },
    options: { color: ['#d9c3a2', 'color', 'Colour'], cap: ['', 'color', 'Top'] },
    build(it, out) {
      const [w, h, d] = it.size;
      out.box([0, h / 2, 0], [w, h, d], { m: it.mat || 'wall', c: it.color, cap: it.cap, skip: it.skip, d: it.detail });
      if (it.lip)
        out.box([0, h - 0.05, 0], [w + it.lip * 2, 0.1, d + it.lip * 2], { c: it.cap || tone(it.color, 0.3), d: 1 });
      for (const [c, y, e] of it.bands || [])
        out.box([0, y, 0], [w + 0.012, e, d + 0.012], { m: 'mark', c, s: null, skip: 'Yy' });
    },
  },
  /** the kerb with its yellow line, along z */
  kerb: {
    label: 'Kerb',
    defaults: { size: [0.26, 0.15, 8], color: '#d2c0ac' },
    options: { color: ['#d2c0ac', 'color', 'Colour'], paint: ['', 'color', 'Painted line'] },
    build(it, out) {
      const [w, h, d] = it.size,
        n = round(d / 1.6);
      for (let i = 0; i < n; i++) {
        const c =
          it.paint && i >= (it.from || 0) && i < (it.to ?? n)
            ? i % 2 && it.paint2
              ? it.paint2
              : it.paint
            : tone(it.color, ((i * 7) % 3) * 0.05);
        out.box([0, -h / 2 + 0.004, -((i + 0.5) * d) / n], [w, h, d / n - 0.012], {
          m: 'ground',
          c,
          s: null,
          skip: 'yzZ',
        });
      }
      out.box([0, -h / 2, -d / 2], [w - 0.004, h - 0.01, d - 0.02], { m: 'ground', c: tone(it.color, -0.3), s: null }); // between the stones
      out.hardBox([0, -h / 2 + 0.004, -d / 2], [w, h, d], {});
    },
  },
  /** paint on the road: a crossing, a dashed line, or a stop line */
  paint: {
    label: 'Road paint',
    defaults: { size: [6, 0, 2.4], color: '#f4ead2', n: 7 },
    options: { color: ['#f4ead2', 'color', 'Colour'], n: [7, 1, 60, 'How many'] },
    build(it, out) {
      const [w, , d] = it.size,
        r = dice(it.at[2] + 5);
      for (let i = 0; i < it.n; i++) {
        const along = it.along,
          x = along ? 0 : -w / 2 + ((i + 0.5) * w) / it.n,
          z = along ? -((i + 0.5) * d) / it.n : 0,
          a = along ? w / 2 : (w / it.n) * 0.29,
          b = along ? (d / it.n) * 0.27 : d / 2,
          j = () => r.in(-0.02, 0.02);
        mark(
          out,
          [
            [x - a + j(), z + b + j()],
            [x + a + j(), z + b + j()],
            [x + a + j(), z - b + j()],
            [x - a + j(), z - b + j()],
          ],
          it.color,
        );
      }
    },
  },
  /** half a ball court, painted long ago. size: how wide, -, how far out */
  court: {
    label: 'Court lines',
    defaults: { size: [9, 0, 6], color: '#f3dfb6' },
    options: { color: ['#f3dfb6', 'color', 'Colour'] },
    build(it, out) {
      const [w, , d] = it.size,
        r = dice(5),
        k = 0.055,
        seg = (a, b) => {
          const l = hypot(b[0] - a[0], b[1] - a[1]),
            n = max(1, round(l / 1.8)),
            u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
          for (let i = 0; i < n; i++) {
            if (r() < 0.12) continue; // worn away
            const s = (l * i) / n + r.in(0, 0.1),
              e = (l * (i + 1)) / n - r.in(-0.02, 0.12),
              P = (t, q) => [a[0] + u[0] * t - u[1] * q, a[1] + u[1] * t + u[0] * q];
            mark(out, [P(s, k), P(e, k * r.in(0.6, 1)), P(e, -k), P(s, -k * r.in(0.6, 1))], it.color, 0.003);
          }
        };
      // the half circle: long clean dashes that really bend
      for (let i = 0, n = 15; i < n; i++) {
        if (r() < 0.08) continue;
        const a = ((i + 0.04) / n) * PI,
          b = ((i + 0.93) / n) * PI,
          R = (t, q) => [cos(t) * (d + q), sin(t) * (d + q)];
        for (let j = 0, m = 6; j < m; j++) {
          const [s, e] = [a + ((b - a) * j) / m, a + ((b - a) * (j + 1)) / m];
          mark(out, [R(s, -k), R(e, -k), R(e, k), R(s, k)], it.color, 0.003);
        }
      }
      for (const x of [-w * 0.2, w * 0.2]) seg([x, 0], [x, d * 0.62]);
      seg([-w * 0.2, d * 0.62], [w * 0.2, d * 0.62]);
    },
  },
  manhole: {
    label: 'Manhole',
    defaults: { size: [0.8, 0, 0.8], color: '#4a3f55' },
    options: { color: ['#4a3f55', 'color', 'Iron'] },
    build(it, out) {
      const R = it.size[0] / 2;
      disc(out, 0, 0, 0, R * 1.14, 0, TAU, 18, tone(it.color, 0.45), 0.003);
      disc(out, 0, 0, 0, R, 0, TAU, 18, it.color, 0.005);
      for (let i = 0; i < 6; i++)
        disc(
          out,
          0,
          0,
          R * 0.36,
          R * 0.82,
          (i / 6) * TAU + 0.12,
          ((i + 1) / 6) * TAU - 0.12,
          2,
          tone(it.color, 0.22),
          0.007,
        );
    },
  },
  /** a mosaic sun with a paw in it: the middle of the square */
  mosaic: {
    label: 'Mosaic',
    defaults: { size: [2.84, 0, 2.84] },
    options: {},
    build(it, out) {
      const R = it.size[0] / 2 / 1.42;
      // three plain rings: anything finer flickers on the ground
      disc(out, 0, 0, 1.12 * R, 1.42 * R, 0, TAU, 40, '#e2654a', 0.004);
      disc(out, 0, 0, 1.0 * R, 1.12 * R, 0, TAU, 40, '#fff1d6', 0.004);
      disc(out, 0, 0, 0, 1.0 * R, 0, TAU, 32, '#35a394', 0.004);
      disc(out, 0, 0.15 * R, 0, 0.28 * R, 0, TAU, 14, '#fff1d6', 0.008);
      for (const [a, b] of [
        [-0.36, -0.06],
        [-0.135, -0.34],
        [0.135, -0.34],
        [0.36, -0.06],
      ])
        disc(out, a * R, b * R, 0, 0.125 * R, 0, TAU, 10, '#fff1d6', 0.008);
    },
  },
  /** hopscotch, the "luche" */
  luche: {
    label: 'Hopscotch',
    defaults: { size: [1.1, 0, 3.4] },
    options: {},
    build(it, out) {
      const C = ['#f2552c', '#ffc24a', '#35b0a2', '#e8447a'];
      [
        [0, 0],
        [0, 1],
        [-0.5, 2],
        [0.5, 2],
        [0, 3],
        [-0.5, 4],
        [0.5, 4],
        [0, 5],
      ].forEach(([u, v], i) => {
        const x = u * 0.54,
          z = -v * 0.54,
          a = 0.25,
          b = 0.2;
        for (const q of [0, 1, 2, 3]) {
          const e = (k, s) =>
              [
                [-1, 1],
                [1, 1],
                [1, -1],
                [-1, -1],
              ][k % 4].map((t) => t * s),
            [p, n] = [e(q, a), e(q + 1, a)],
            [P, N] = [e(q, b), e(q + 1, b)];
          mark(
            out,
            [
              [x + p[0], z + p[1]],
              [x + n[0], z + n[1]],
              [x + N[0], z + N[1]],
              [x + P[0], z + P[1]],
            ],
            C[i % 4],
          );
        }
      });
      disc(out, 0, -3.0, 0.36, 0.42, 0, PI, 12, '#33409e', 0.004);
    },
  },
  /** steps that climb away from you. at: the foot, in the middle */
  steps: {
    label: 'Steps',
    defaults: { size: [2.4, 3.4, 6.4], n: 20, color: '#dccab0', cols: ['#f2552c'] },
    options: { n: [20, 1, 80, 'How many'], color: ['#dccab0', 'color', 'Stone'] },
    build(it, out) {
      const [w, H, D] = it.size,
        n = it.n,
        h = H / n,
        d = D / n,
        C = it.cols || [tone(it.color, -0.1)],
        k = it.split || 1,
        x = -w / 2;
      for (let i = 0; i < n; i++) {
        const y = h * i,
          z = -d * i;
        const fill = max(0.52, min(it.fill || 0, y + h + 0.1));
        out.hardBox([0, y + h - fill / 2, z - d / 2], [w, fill, d], {});
        for (let j = 0; j < k; j++) {
          const c = k > 1 ? C[floor((i + j * (it.lean || 1)) / (it.band || 3)) % C.length] : C[i % C.length];
          out.poly(
            [
              [x + (w * j) / k, y, z],
              [x + (w * (j + 1)) / k, y, z],
              [x + (w * (j + 1)) / k, y + h - 0.03, z],
              [x + (w * j) / k, y + h - 0.03, z],
            ],
            { c, s: null },
          );
        }
        out.poly(
          [
            [x, y + h - 0.03, z + 0.012],
            [x + w, y + h - 0.03, z + 0.012],
            [x + w, y + h, z + 0.012],
            [x, y + h, z + 0.012],
          ],
          { m: 'ground', c: tone(it.color, 0.25), s: null },
        );
        // the nose of the step, from below
        out.poly(
          [
            [x, y + h - 0.03, z],
            [x + w, y + h - 0.03, z],
            [x + w, y + h - 0.03, z + 0.012],
            [x, y + h - 0.03, z + 0.012],
          ],
          { m: 'ground', c: tone(it.color, -0.2), s: null },
        );
        out.poly(
          [
            [x, y + h, z + 0.012],
            [x + w, y + h, z + 0.012],
            [x + w, y + h, z - d],
            [x, y + h, z - d],
          ],
          { m: 'ground', c: tone(it.color, ((i * 5) % 3) * 0.05 - 0.04), s: null },
        );
      }
      // side walls, following the slope
      const T = it.wallT || 0.26,
        up = it.wallUp ?? 0.42,
        dn = it.wallDown ?? 1.5,
        s = it.wallSurf || 'misc',
        wc = it.wallColor || '#cdb79c';
      for (const [q, k0] of [
        ['l', x - T],
        ['r', x + w],
      ])
        if (it.sides?.includes(q)) {
          slab(
            out,
            k0,
            k0 + T,
            [
              [0, up],
              [0, -dn],
              [-D, H - dn],
              [-D, H + up],
            ]
              .map(([z, y]) => [z, y])
              .reverse(),
            { c: wc, s, d: 1 },
          );
          slab(
            out,
            k0 - 0.04,
            k0 + T + 0.04,
            [
              [0, up - 0.02],
              [-D, H + up - 0.02],
              [-D, H + up + 0.08],
              [0, up + 0.08],
            ].reverse(),
            { c: tone(wc, 0.3), s, d: 1 },
          );
        }
      // a handrail: [x, height, colour]
      for (const [X, y, c] of it.rails || []) {
        out.rod([X, y, 0], [X, H + y, -D], 0.03, { m: 'metal', c, s: 'railing', seg: 8 });
        for (let i = 0, m = max(2, round(D / 1.35)); i <= m; i++) {
          const z = (-D * i) / m,
            f = floor((D * i) / m / d + 1e-6);
          out.rod([X, min(H, h * f) - 0.02, z], [X, (H * i) / m + y, z], 0.022, {
            m: 'metal',
            c,
            s: 'railing',
            seg: 6,
            open: 1,
          });
        }
      }
    },
  },
  /** a wall that holds something up. at: the middle of its foot; it faces z. arches: painted arches in it */
  wall: {
    label: 'Retaining wall',
    defaults: { size: [8, 4, 0.5], color: '#cdb79c', fill: 0.4 },
    options: {
      color: ['#cdb79c', 'color', 'Colour'],
      fill: [0.4, 0, 1, 'How much bare stone'],
      arches: [0, 0, 20, 'Arches'],
      cap: ['', 'color', 'Coping'],
    },
    build(it, out) {
      const [w, h, d] = it.size,
        r = dice(it.at[0] * 3 + it.at[2] + 11),
        c = it.color;
      if (it.arches) {
        const n = it.arches,
          b = w / n,
          a = b * 0.66,
          H = it.archH || h * 0.8,
          C = it.cols || ['#35b0a2', '#e8447a', '#3f6fc4', '#ffc24a', '#f2552c'];
        out.in(-w / 2, 0, 0, 0, (q) => {
          wall(
            q,
            {
              w,
              h,
              color: c,
              trim: tone(c, 0.3),
              s: out.surf,
              open: Array.from({ length: n }, (_, i) => [
                b * (i + 0.5) - a / 2,
                it.archY || 0,
                a,
                H,
                'arch',
                { col: C[i % C.length], deep: 0.235, doors: it.doors },
              ]),
            },
            r,
          );
          for (let i = 0; i <= n; i++) {
            const x = max(0, min(w - 0.5, b * i - 0.25));
            q.span([x, 0, 0], [x + 0.5, h - 0.25, 0.22], { c: tone(c, 0.08), d: 1, skip: 'zy' });
          }
        });
        // earth: how deep the ground behind it is. A thin wall with nothing behind it can be pushed through
        const back = max(d, it.earth || 0);
        if (back > 0.25) out.hardBox([0, h / 2, -(back + 0.24) / 2], [w, h, back - 0.24], { d: 1 });
      } else {
        out.in(-w / 2, 0, 0, 0, (q) =>
          stones(q, w, h, { c, fill: it.fill ?? 0.4, size: it.stone, seed: it.at[0] + it.at[2] }, r),
        );
        const back = max(d, it.earth || 0);
        out.hardBox([0, h / 2, -back / 2 + 0.01], [w, h, back], {});
      }
      if (it.ends !== 0) {
        out.poly(
          [
            [w / 2, 0, 0],
            [w / 2, 0, -d],
            [w / 2, h, -d],
            [w / 2, h, 0],
          ],
          { c, s: null },
        );
        out.poly(
          [
            [-w / 2, 0, -d],
            [-w / 2, 0, 0],
            [-w / 2, h, 0],
            [-w / 2, h, -d],
          ],
          { c, s: null },
        );
      }
      if (it.back)
        out.poly(
          [
            [w / 2, 0, -d],
            [-w / 2, 0, -d],
            [-w / 2, h, -d],
            [w / 2, h, -d],
          ],
          { c, s: null },
        );
      if (it.back)
        out.poly(
          [
            [-w / 2, 0, -d],
            [w / 2, 0, -d],
            [w / 2, 0, 0],
            [-w / 2, 0, 0],
          ],
          { c, s: null },
        );
      const lip = it.lip ?? 0.06;
      if (it.cap)
        out.span([-w / 2 - 0.02, h - 0.14, -d - (it.back ? lip : 0)], [w / 2 + 0.02, h, lip + 0.02], {
          c: it.cap,
          cap: tone(it.cap, 0.15),
          d: it.capAim ? 0 : 1,
          s: it.capSurf || out.surf,
        });
      else if (it.top !== 0)
        out.poly(
          [
            [-w / 2, h, 0],
            [w / 2, h, 0],
            [w / 2, h, -d],
            [-w / 2, h, -d],
          ],
          { c: tone(c, 0.1), s: null },
        );
      for (const [x, y, l] of it.vines || [])
        for (let i = 0, n = round(l / 0.42); i < n; i++)
          out.leaves([x + r.in(-0.28, 0.28), y - i * 0.4, 0.05], r.in(0.24, 0.4) * (1 - (i / n) * 0.45), {
            c: r.of(['#54733f', '#46653f', '#6b7f3c']),
            bloom: r() < 0.35 ? '#e8447a' : null,
            tufts: 7,
            seg: 6,
            rings: 4,
            d: 1,
            seed: i + x,
          });
      for (const [x, y] of it.drains || [])
        out.rod([x, y, -0.1], [x, y - 0.03, 0.3], 0.1, { m: 'metal', c: '#4a3b62', seg: 10, d: 1 });
    },
  },
  /** a wall or a row of railing along points, [x, y, z], seen from the item's own place */
  rail: {
    label: 'Railing',
    defaults: { size: [2, 1.02, 0], color: '#2f7f86' },
    options: { color: ['#2f7f86', 'color', 'Colour'] },
    build(it, out) {
      const P = it.path || [
        [-it.size[0] / 2, 0, 0],
        [it.size[0] / 2, 0, 0],
      ];
      for (let i = 0; i < P.length - 1; i++)
        pickets(out, P[i], P[i + 1], it.size?.[1] || 1.02, {
          c: it.color,
          top: it.top,
          s: it.surf || 'railing',
          open: 0,
        });
    },
  },
  lamp: {
    label: 'Street lamp',
    defaults: { size: [1.4, 3.9, 0.5], color: '#8fd6c8' },
    options: { color: ['#8fd6c8', 'color', 'Iron'], one: [0, 0, 1, 'One arm only'] },
    build(it, out) {
      const c = it.color,
        k = it.scale || 1,
        m = { m: 'prop', c, s: 'lamp' };
      out.lathe(
        [0, 0, 0],
        [
          [0, 0],
          [0.27, 0],
          [0.27, 0.12],
          [0.2, 0.2],
          [0.17, 0.62],
          [0.11, 0.7],
          [0.1, 0.95],
          [0.05, 0.96],
        ].map(([a, b]) => [a * k, b * k]),
        { ...m, seg: 12, d: 1 },
      );
      out.lathe(
        [0, 0, 0],
        [
          [0.074, 0.95],
          [0.058, 3.35],
        ].map(([a, b]) => [a * k, b * k]),
        { ...m, m: 'thin', seg: 10, as: 'none' },
      );
      out.hard({ t: 'cyl', c: out.P(0, 2.1 * k, 0), r: 0.072 * k, h: 1.25 * k }, { s: 'lamp' });
      out.lathe(
        [0, 3.3 * k, 0],
        [
          [0.05, 0],
          [0.1, 0],
          [0.1, 0.07],
          [0.05, 0.14],
          [0.07, 0.26],
          [0, 0.42],
        ].map(([a, b]) => [a * k, b * k]),
        { ...m, seg: 10, d: 1 },
      );
      out.lathe(
        [0, 2.05 * k, 0],
        [
          [0.075, 0],
          [0.105, 0.05],
          [0.075, 0.1],
        ].map(([a, b]) => [a * k, b * k]),
        { ...m, seg: 10, s: null },
      );
      for (const q of it.one ? [1] : [-1, 1]) {
        const x = q * 0.52 * k,
          y = 3.02 * k;
        m.m = 'thin'; // the arms draw nothing but scribbles on the ground
        out.tube(
          [
            [0, 3.05 * k, 0],
            [x * 0.5, 3.3 * k, 0],
            [x, 3.42 * k, 0],
            [x, y + 0.36 * k, 0],
          ],
          0.028 * k,
          { ...m, seg: 7, d: 1 },
        );
        out.lathe(
          [x, y, 0],
          [
            [0, 0.33],
            [0.13, 0.3],
            [0.19, 0.3],
            [0.13, 0.36],
            [0.05, 0.42],
            [0, 0.42],
          ]
            .map(([a, b]) => [a * k, b * k])
            .slice(1),
          { ...m, seg: 10, d: 1 },
        );
        out.lathe(
          [x, y, 0],
          [
            [0, -0.02],
            [0.09, 0],
            [0.155, 0.16],
            [0.15, 0.3],
          ].map(([a, b]) => [a * k, b * k]),
          { m: 'glow', c: '#ffe3a0', s: 'lamp', p: 'lamp.bulb', seg: 12, hardSeg: 9 },
        );
      }
    },
  },
  pole: {
    label: 'Power pole',
    defaults: { size: [1.5, 7.8, 0.3], color: '#7a5a4c' },
    options: { color: ['#7a5a4c', 'color', 'Wood'], can: [0, 0, 1, 'Transformer'] },
    build(it, out) {
      const h = it.size[1],
        c = it.color,
        w = { m: 'thin', c, s: 'pole' };
      out.lathe(
        [0, 0, 0],
        [
          [0.13, 0],
          [0.1, h],
          [0, h + 0.02],
        ],
        { ...w, seg: 9 },
      );
      for (const [y, l] of [[h - 0.65, 1.5]]) {
        out.box([0, y, 0.09], [l, 0.11, 0.1], { ...w, d: 1, c: tone(c, 0.12) });
        for (const x of [-0.42, 0.42])
          out.lathe(
            [x * l, y + 0.05, 0.09],
            [
              [0.035, 0],
              [0.045, 0.06],
              [0.02, 0.13],
              [0, 0.13],
            ],
            { m: 'thin', c: '#cfe6e0', s: 'pole', d: 1, seg: 6 },
          );
      }
      if (it.can) {
        out.lathe(
          [0.36, h - 2.6, 0],
          [
            [0, 0],
            [0.21, 0],
            [0.23, 0.08],
            [0.23, 0.72],
            [0.17, 0.82],
            [0, 0.82],
          ],
          { m: 'thin', c: '#8a93b5', s: 'box', seg: 12, as: 'cyl' },
        );
        out.box([0.12, h - 2.1, 0], [0.3, 0.1, 0.08], { m: 'thin', c: '#4a4a6e', s: 'pole', d: 1 });
      }
      for (let i = 0; i < 2; i++)
        out.box([0, 1.15 + i * 0.5, 0], [0.28, 0.06, 0.28], { m: 'thin', c: '#4a4a6e', s: null });
      if (it.bill)
        out.poly(
          [
            [-0.14, 1.35, 0.129],
            [0.14, 1.35, 0.129],
            [0.15, 1.72, 0.129],
            [-0.15, 1.71, 0.129],
          ],
          { m: 'mark', c: it.bill, s: null },
        );
    },
  },
  /** wires and flags. from, to: [x, y, z] in the item's own space */
  cable: {
    label: 'Cable',
    defaults: { from: [0, 0, 0], to: [4, 0, 0], sag: 0.3, at: [0, 0, 0] },
    options: { sag: [0.3, 0, 3, 'How much it hangs'], n: [1, 1, 5, 'How many side by side'] },
    build(it, out) {
      for (let i = 0; i < (it.n || 1); i++) {
        const o = i * (it.gap || 0.27);
        cable(
          out,
          near(it.from, it.across ? [o, 0, 0] : [0, -o * 0.4, 0]),
          near(it.to, it.across ? [o, 0, 0] : [0, -o * 0.4, 0]),
          it.sag * (1 + i * 0.12),
          { r: it.r },
        );
      }
    },
  },
  bunting: {
    label: 'Flags on a string',
    defaults: { from: [0, 0, 0], to: [6, 0, 0], sag: 0.6, n: 18, at: [0, 0, 0] },
    options: { n: [18, 2, 60, 'Flags'], sag: [0.6, 0, 3, 'How much it hangs'] },
    build(it, out) {
      const at = cable(out, it.from, it.to, it.sag, { r: 0.012, n: 8 }),
        C = it.cols || ['#f2552c', '#ffc24a', '#35b0a2', '#e8447a', '#fff1d6'],
        dx = it.to[0] - it.from[0],
        dz = it.to[2] - it.from[2],
        l = hypot(dx, dz),
        r = dice(l);
      for (let i = 0; i < it.n; i++) {
        const [x, y, z] = at((i + 0.5) / it.n),
          u = (dx / l) * 0.2,
          v = (dz / l) * 0.2,
          e = r.in(-0.09, 0.09);
        out.poly(
          [
            [x - u, y, z - v],
            [x + (dz / l) * e, y - 0.46, z - (dx / l) * e],
            [x + u, y, z + v],
          ],
          { m: 'thin', c: C[i % C.length], s: 'wire', d: 1, two: 1 },
        );
      }
    },
  },
  wash: {
    label: 'Washing line',
    defaults: { from: [0, 0, 0], to: [3, 0, 0], sag: 0.12, load: 'shirt,pants,towel', at: [0, 0, 0] },
    options: { sag: [0.12, 0, 1, 'How much it hangs'] },
    build(it, out) {
      const at = cable(out, it.from, it.to, it.sag, { r: 0.008, n: 4, c: '#4a3b62' }),
        dx = it.to[0] - it.from[0],
        dz = it.to[2] - it.from[2],
        L = it.load.split(','),
        C = it.cols || ['#fff1d6', '#f2552c', '#6fc4d8', '#ffc24a', '#e8447a', '#3f4bd1'];
      L.forEach((k, i) => {
        const [x, y, z] = at((i + 0.5) / L.length);
        out.in(x, y, z, exact.atan2(-dz, dx), (q) => hang(q, 0, 0, 0, k, C[(i * 2 + (it.seed || 0)) % C.length], 0.05));
      });
    },
  },
  /** two posts and big striped sheets: soft, a ball just drops */
  sheets: {
    label: 'Sheets',
    defaults: { size: [2.2, 2, 0.1], cols: ['#fff1d6', '#f2552c', '#fff1d6', '#35b0a2'], surf: 'sheet' },
    options: {},
    build(it, out) {
      const [w, h] = it.size,
        C = it.cols,
        n = C.length / 2,
        g = 0.12,
        a = (w - 0.3 - g * (n - 1)) / n;
      for (const x of [-w / 2, w / 2])
        out.lathe(
          [x, 0, 0],
          [
            [0.05, 0],
            [0.04, h + 0.12],
            [0, h + 0.12],
          ],
          { m: 'prop', c: '#7a5a4c', s: 'pole', seg: 8, as: 'cyl' },
        );
      out.rod([-w / 2, h, 0], [w / 2, h, 0], 0.009, { m: 'prop', c: '#4a3b62', s: 'wire', d: 1, seg: 4 });
      for (let i = 0; i < n; i++) {
        const x0 = -w / 2 + 0.15 + i * (a + g),
          m = 7,
          b = 1.22;
        for (let j = 0; j < m; j++) {
          const f = (t) => sin(t * 2.4 + i) * 0.022,
            u0 = x0 + (a * j) / m,
            u1 = x0 + (a * (j + 1)) / m,
            c = C[i * 2 + (j % 2)];
          out.poly(
            [
              [u0, h - b, f(j)],
              [u1, h - b, f(j + 1)],
              [u1, h, f(j + 1) * 0.3],
              [u0, h, f(j) * 0.3],
            ],
            { m: 'cloth', c, s: null, two: 1, back: tone(c, -0.1) },
          );
        }
        out.hardBox([x0 + a / 2, h - b / 2, 0], [a, b, 0.026], {});
        for (const t of [0.07, 0.93])
          out.box([x0 + a * t, h + 0.02, 0], [0.025, 0.1, 0.05], { m: 'prop', c: '#ffc24a', s: null });
      }
    },
  },
  bench: {
    label: 'Bench',
    defaults: { size: [1.7, 0.86, 0.55], color: '#c4703e', iron: '#2a2f55', surf: 'bench' },
    options: { color: ['#c4703e', 'color', 'Wood'] },
    build(it, out) {
      const [w] = it.size,
        s = out.surf,
        B = s === 'bench' ? 'bench.back' : null;
      for (let i = 0; i < 4; i++)
        out.box([0, 0.45, 0.2 - i * 0.125], [w, 0.045, 0.105], { m: 'prop', c: tone(it.color, (i % 2) * 0.1) });
      for (let i = 0; i < 3; i++)
        out.box([0, 0.57 + i * 0.125, -0.26 - i * 0.028], [w, 0.1, 0.04], {
          m: 'prop',
          c: tone(it.color, (i % 2) * 0.1),
          p: B,
          pitch: -0.2,
        });
      for (const x of [-w / 2 + 0.16, w / 2 - 0.16]) {
        out.box([x, 0.22, 0.17], [0.06, 0.44, 0.06], { m: 'metal', c: it.iron, d: 1 });
        out.box([x, 0.22, -0.2], [0.06, 0.44, 0.06], { m: 'metal', c: it.iron, d: 1 });
        out.box([x, 0.41, 0], [0.06, 0.05, 0.42], { m: 'metal', c: it.iron, d: 1 });
        out.box([x, 0.67, -0.3], [0.06, 0.42, 0.05], { m: 'metal', c: it.iron, d: 1, pitch: -0.2 });
      }
    },
  },
  barrier: {
    label: 'Road barrier',
    defaults: { size: [1.6, 1.05, 0.55], color: '#e8dcc6', stripe: '#f2552c', surf: 'barrier' },
    options: { color: ['#e8dcc6', 'color', 'Concrete'], stripe: ['#f2552c', 'color', 'Stripes'] },
    build(it, out) {
      const [w, h, d] = it.size,
        P = [
          [-d / 2, 0],
          [d / 2, 0],
          [d / 2, 0.14],
          [d * 0.24, 0.42],
          [d * 0.17, h],
          [-d * 0.17, h],
          [-d * 0.24, 0.42],
          [-d / 2, 0.14],
        ];
      slab(out, -w / 2, w / 2, P, {
        c: it.color,
        tri: [
          [0, 1, 2],
          [0, 2, 7],
          [7, 2, 3],
          [7, 3, 6],
          [6, 3, 4],
          [6, 4, 5],
        ],
      });
      for (const q of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const x = -w / 2 + (w * (i + 0.15)) / 4,
            z = (y) => q * (d * 0.24 + ((d * 0.17 - d * 0.24) * (y - 0.42)) / (h - 0.42) + 0.005),
            p = [
              [x, 0.52, z(0.52)],
              [x + 0.2, 0.52, z(0.52)],
              [x + 0.38, h - 0.1, z(h - 0.1)],
              [x + 0.18, h - 0.1, z(h - 0.1)],
            ];
          out.poly(q > 0 ? p : p.reverse(), { m: 'mark', c: it.stripe, s: null });
        }
    },
  },
  cone: {
    label: 'Traffic cone',
    defaults: { size: [0.4, 0.55, 0.4], surf: 'barrier' },
    options: {},
    build(it, out) {
      out.box([0, 0.02, 0], [0.4, 0.04, 0.4], { m: 'prop', c: '#2b2547', d: 1 });
      out.lathe(
        [0, 0.04, 0],
        [
          [0.15, 0, '#f2552c'],
          [0.105, 0.17, '#fff1d6'],
          [0.07, 0.31, '#f2552c'],
          [0.025, 0.5],
          [0, 0.5],
        ],
        { m: 'prop', seg: 10, hardSeg: 8, d: 1 },
      );
    },
  },
  plank: {
    label: 'Planter box',
    defaults: { size: [1.6, 0.62, 0.5], color: '#a8432f', plant: '#54733f', bloom: '#ffc24a' },
    options: { color: ['#a8432f', 'color', 'Box'], bloom: ['#ffc24a', 'color', 'Flowers'] },
    build(it, out) {
      const [w, h, d] = it.size,
        n = round(w / (d * 0.8));
      out.box([0, h / 2, 0], [w, h, d], { c: it.color, cap: '#3a2338' });
      out.box([0, h - 0.05, 0], [w + 0.06, 0.09, d + 0.06], { c: tone(it.color, 0.25), d: 1 });
      for (let i = 0; i < n; i++)
        out.leaves([-w / 2 + ((i + 0.5) * w) / n, h + d * 0.28, ((i % 2) - 0.5) * 0.06], d * 0.46, {
          c: it.plant,
          bloom: it.bloom,
          s: 'plant',
          tufts: 12,
          d: 1,
          seed: i + it.at[0],
        });
    },
  },
  pot: {
    label: 'Potted plant',
    defaults: { size: [0.5, 0.9, 0.5], color: '#d9603c', plant: '#75994a', bloom: '#e8447a', surf: 'plant' },
    options: { color: ['#d9603c', 'color', 'Pot'], bloom: ['#e8447a', 'color', 'Flowers'] },
    build(it, out) {
      const k = it.size[1] / 0.9;
      out.lathe(
        [0, 0, 0],
        [
          [0, 0],
          [0.14, 0],
          [0.2, 0.3],
          [0.235, 0.3],
          [0.235, 0.38],
          [0.19, 0.38],
          [0.18, 0.34],
          [0, 0.34, '#3a2338'],
        ].map(([a, b, c]) => [a * k, b * k, c]),
        { c: it.color, seg: 12, m: 'prop' },
      );
      if (it.agave)
        for (let i = 0; i < 11; i++) {
          const a = i * 2.4,
            l = (0.34 + (i % 3) * 0.1) * k,
            u = [sin(a), cos(a)],
            y = (0.4 + (i % 4) * 0.12) * k,
            w = 0.055 * k,
            P = [
              [u[1] * w, 0.34 * k, -u[0] * w],
              [-u[1] * w, 0.34 * k, u[0] * w],
              [u[0] * l, y + 0.2 * k, u[1] * l],
            ];
          out.poly(P, { m: 'leaf', c: i % 2 ? '#4f8a72' : '#6fae8c', two: 1, d: 1, back: '#2f5f58' });
        }
      else {
        out.leaves([0, 0.6 * k, 0], 0.27 * k, { c: it.plant, bloom: it.bloom, tufts: 14, seed: it.at[0] });
        out.leaves([0.1 * k, 0.78 * k, 0.05 * k], 0.17 * k, {
          c: tone(it.plant, 0.1),
          bloom: it.bloom,
          tufts: 8,
          d: 1,
          seg: 7,
          rings: 4,
          seed: it.at[2],
        });
      }
    },
  },
  /** a mass of flowers. blobs: [x, y, z, r] */
  bush: {
    label: 'Flowers',
    defaults: { blobs: [[0, 0.3, 0, 0.4]], color: '#4c6b3c', bloom: '#e8447a' },
    options: { color: ['#4c6b3c', 'color', 'Leaves'], bloom: ['#e8447a', 'color', 'Flowers'] },
    build(it, out) {
      it.blobs.forEach(([x, y, z, r, k], i) =>
        out.leaves([x, y, z], r, {
          c: k ? it.color : it.bloom,
          top: k ? undefined : tone(it.bloom, 0.18),
          low: k ? undefined : tone(it.bloom, -0.3),
          bloom: k ? null : tone(it.bloom, 0.3),
          tufts: 3,
          tuft: 0.22,
          dabs: it.dabs ?? 22,
          seed: i + r,
          d: 1,
        }),
      );
    },
  },
  /** a dark tree: a quiet mass to rest the eye on. style: round | cypress | pine */
  tree: {
    label: 'Tree',
    defaults: { size: [4, 6, 4], color: '#3a4a2c', style: 'round', surf: 'palm' },
    options: {
      color: ['#2f4a3c', 'color', 'Leaves'],
      style: ['round', ['round', 'cypress', 'pine', 'bush'], 'Kind'],
      color2: ['#6f7434', 'color', 'Some of the leaves'],
    },
    build(it, out) {
      const [w, h, d] = it.size,
        kind = { round: 'tree', pine: 'tree', cypress: 'pine', bush: 'bush' }[it.style];
      out.plant({
        kind,
        size: [w, h, d ?? w],
        color: it.color,
        color2: it.color2 || '#6f7434',
        share: it.share ?? 0.16,
        seed: it.seed ?? 1,
        dab: it.dab ?? (kind === 'bush' ? 0.3 + 0.1 * w : 0.34 + 0.12 * w),
        trunk: '#5a3a42',
        thick: it.thick,
        far: it.far,
      });
    },
  },
  palm: {
    label: 'Palm in a planter',
    defaults: { size: [1.3, 4.4, 1.3], surf: 'palm' },
    options: {},
    build(it, out) {
      const r = dice(it.seed || 4),
        h = it.size[1] - 0.4;
      if (it.planter !== 0) {
        [
          ['#fff1d6', 0.64],
          ['#35b0a2', 0.61],
          ['#f2552c', 0.64],
        ].forEach(([c, q], i) =>
          out.lathe(
            [0, i * 0.16, 0],
            [
              [q, 0],
              [q, 0.16],
              [q - 0.13, 0.16],
              [q - 0.13, 0.1],
            ],
            { c, seg: 16, as: 'none' },
          ),
        );
        out.hard({ t: 'cyl', c: out.P(0, 0.235, 0), r: 0.635, h: 0.235 }, { s: 'palm' });
        out.lathe(
          [0, 0.43, 0],
          [
            [0.55, 0],
            [0, 0.03],
          ],
          { m: 'ground', c: '#4a2f3c', seg: 12, s: null },
        );
      }
      const at = (t) => [0.42 * t * t, 0.35 + h * t, 0.1 * t],
        n = 8;
      for (let i = 0; i < n; i++)
        out.rod(at(i / n), at((i + 1.08) / n), 0.13 - 0.028 * (i / n), {
          r2: 0.105 - 0.028 * (i / n),
          m: 'prop',
          c: i % 2 ? '#a9785a' : '#8f6350',
          p: 'palm.trunk',
          seg: 8,
          d: i % 2,
        });
      const T = at(1);
      out.leaves([T[0], T[1] + 0.05, T[2]], 0.24, { c: '#c98a3a', tufts: 0, p: 'palm.leaves', d: 1 });
      for (let i = 0; i < 13; i++) {
        const t = (TAU * i) / 13 + r.in(-0.16, 0.16),
          up = r.in(0.35, 1.0),
          l = r.in(1.3, 1.75),
          c = r.of(['#4f7a3c', '#3f6a44', '#6a8f42']),
          P = Array.from({ length: 6 }, (_, k) => {
            const s = k / 5;
            return [T[0] + cos(t) * l * s, T[1] + 0.15 + up * s * 1.15 - 1.5 * s * s, T[2] + sin(t) * l * s];
          }),
          W = (k) => 0.34 * sin(PI * (0.1 + (0.86 * k) / 5));
        for (let k = 0; k < 5; k++)
          for (const e of [1, -1]) {
            const [p, q] = [P[k], P[k + 1]],
              ed = (a, w) => [a[0] - sin(t) * w * e, a[1] - w * 0.5, a[2] + cos(t) * w * e],
              Q = [p, q, ed(q, W(k + 1)), ed(p, W(k))];
            out.poly(e > 0 ? Q.reverse() : Q, {
              m: 'leaf',
              c: e > 0 ? c : tone(c, 0.14),
              two: 1,
              back: tone(c, -0.35),
              p: 'palm.leaves',
              d: 1,
            });
          }
      }
    },
  },
  /** a board with lettering: name of a picture in pictures.js. It hangs flat on a wall, or sticks out with flag: 1 */
  sign: {
    label: 'Sign',
    defaults: { size: [2.6, 0.62, 0.07], color: '#fff1d6', pic: 'v_pan' },
    options: { color: ['#fff1d6', 'color', 'Board'] },
    build(it, out) {
      const [w, h, t] = it.size;
      out.box([0, 0, t / 2], [w, h, t], { m: 'prop', c: it.color, d: 1 });
      out.picture(it.pic, -w / 2 + 0.02, -h / 2 + 0.02, t + 0.004, w - 0.04, h - 0.04);
      if (it.two)
        out.in(0, 0, 0, PI, (q) => q.picture(it.pic, -w / 2 + 0.02, -h / 2 + 0.02, 0.004, w - 0.04, h - 0.04));
      if (it.arm)
        out.box([-w / 2 - it.arm / 2, h / 2 - 0.08, t / 2], [it.arm, 0.05, 0.05], { m: 'metal', c: '#2a2f55', d: 1 });
    },
  },
  /** a painting straight on a wall, with a painted frame. at: its lower left corner */
  mural: {
    label: 'Mural',
    defaults: { size: [4, 3, 0], pic: 'mural' },
    options: {},
    build(it, out) {
      out.picture(it.pic, 0, 0, 0.012, it.size[0], it.size[1]);
    },
  },
  pipe: {
    label: 'Drain pipe',
    defaults: { size: [0.1, 6, 0.1], color: '#8a93b5' },
    options: { color: ['#8a93b5', 'color', 'Colour'] },
    build(it, out) {
      const h = it.size[1],
        o = { m: 'metal', c: it.color, d: 1 };
      out.lathe(
        [0, 0.18, 0.09],
        [
          [0.05, 0],
          [0.05, h - 0.18],
        ],
        { ...o, seg: 8, as: 'cyl' },
      );
      out.rod([0, 0.2, 0.09], [0, 0.07, 0.2], 0.05, { ...o, seg: 8 });
      for (let y = 0.8; y < h; y += 1.9) out.box([0, y, 0.06], [0.15, 0.06, 0.14], { ...o, c: tone(it.color, -0.2) });
      if (it.hopper)
        out.prism(
          [
            [-0.16, h],
            [-0.09, h - 0.22],
            [0.09, h - 0.22],
            [0.16, h],
          ].reverse(),
          0,
          0.24,
          o,
        );
    },
  },
  meter: {
    label: 'Power box',
    defaults: { size: [0.46, 0.5, 0.2], color: '#8a93b5', surf: 'box' },
    options: { color: ['#8a93b5', 'color', 'Colour'] },
    build(it, out) {
      const [w, h, d] = it.size;
      out.box([0, 0, d / 2], [w, h, d], { m: 'metal', c: it.color, cap: tone(it.color, 0.3) });
      out.poly(
        [
          [-0.13, -0.02, d + 0.004],
          [0.13, -0.02, d + 0.004],
          [0.13, 0.16, d + 0.004],
          [-0.13, 0.16, d + 0.004],
        ],
        { m: 'mark', c: '#262a52', s: null },
      );
      out.poly(
        [
          [-0.08, -0.18, d + 0.004],
          [0.08, -0.18, d + 0.004],
          [0, -0.05, d + 0.004],
        ],
        { m: 'mark', c: '#ffc24a', s: null },
      );
      out.rod([0, h / 2 - 0.02, d / 2], [0, h / 2 + 0.9, 0.05], 0.025, { m: 'metal', c: tone(it.color, -0.2), d: 1 });
    },
  },
  ac: {
    label: 'Air conditioner',
    defaults: { size: [0.78, 0.6, 0.36], color: '#e4dccb', surf: 'ac' },
    options: { color: ['#e4dccb', 'color', 'Colour'] },
    build(it, out) {
      const [w, h, d] = it.size;
      out.box([0, 0, d / 2 + 0.06], [w, h, d], { m: 'metal', c: it.color, cap: tone(it.color, 0.3) });
      out.in(-w * 0.14, 0, d + 0.064, 0, (q) => {
        for (const [r, c, y] of [
          [0.22, '#4a3b62', 0],
          [0.17, '#6a5f8c', 0.003],
          [0.05, '#4a3b62', 0.006],
        ])
          q.poly(
            arc(0, 0, r, 0, TAU, 14)
              .slice(0, -1)
              .map(([a, b]) => [a, b, y]),
            { m: 'mark', c, s: null },
          );
      });
      for (const x of [-w * 0.3, w * 0.3])
        out.box([x, -h / 2 - 0.03, 0.18], [0.05, 0.06, 0.4], { m: 'metal', c: '#4a4a6e', d: 1 });
    },
  },
  tunnel: {
    label: 'Tunnel',
    defaults: { size: [9, 7.2, 12], color: '#cdb79c', hole: [6.3, 5.2] },
    options: { color: ['#cdb79c', 'color', 'Stone'] },
    /** at: the middle of the road at the mouth. off: how far the hole is to the right of the middle */
    build(it, out) {
      const [w, h, d] = it.size,
        [a, b] = it.hole,
        x0 = -a / 2,
        c = it.color,
        r = dice(3),
        off = it.off || 0;
      out.in(-w / 2 + off, 0, 0, 0, (q) => {
        const u = w / 2 - off - a / 2;
        wall(q, { w, h, color: c, trim: tone(c, 0.3), foot: 0.3, open: [[u, -0.3, a, b + 0.3, 'hole']] }, r);
        q.span([-0.1, h - 0.3, -0.4], [w + 0.1, h, 0.2], { c: tone(c, 0.3), d: 1 });
      });
      const D = '#38264f',
        o = { c: D, d: 1 };
      for (const q of [-1, 1]) {
        const pts = [[(q * a) / 2, b], ...arc(0, b - a * 0.4, a / 2, q > 0 ? 0 : PI, PI / 2, 7, a * 0.4)];
        out.prism(pts, -0.6, 0.0, { c, d: 1 });
      }
      out.poly(
        [
          [x0, -0.2, 0],
          [x0, -0.2, -d],
          [x0, b, -d],
          [x0, b, 0],
        ],
        { ...o, c: tone(D, 0.1) },
      );
      out.poly(
        [
          [-x0, -0.2, -d],
          [-x0, -0.2, 0],
          [-x0, b, 0],
          [-x0, b, -d],
        ],
        { ...o, c: tone(D, 0.16) },
      );
      out.poly(
        [
          [x0, b, -d],
          [-x0, b, -d],
          [-x0, b, 0],
          [x0, b, 0],
        ],
        o,
      );
      out.poly(
        [
          [x0, -0.2, -d],
          [-x0, -0.2, -d],
          [-x0, b, -d],
          [x0, b, -d],
        ],
        { ...o, c: '#231a3c' },
      );
      out.poly(
        [
          [x0, -0.15, 0],
          [-x0, -0.15, 0],
          [-x0, -0.15, -d],
          [x0, -0.15, -d],
        ],
        { ...o, m: 'ground', c: '#3a2f52', s: 'road' },
      );
      for (let i = 0; i < 3; i++)
        for (const q of [-1, 1])
          out.box([(q * a) / 2 - q * 0.05, 3, -1.6 - i * 3.6], [0.1, 0.16, 0.9], { m: 'glow', c: '#ffc56b', d: 1 });
      // the ring of stones round the mouth
      const A = arc(0, b - a * 0.4, a / 2 + 0.22, 0, PI, 13, a * 0.4 + 0.22);
      for (let i = 0; i < 13; i++)
        out.box(
          [(A[i][0] + A[i + 1][0]) / 2, (A[i][1] + A[i + 1][1]) / 2, 0.02],
          [hypot(A[i][0] - A[i + 1][0], A[i][1] - A[i + 1][1]) + 0.03, 0.44, 0.16],
          {
            c: i % 2 ? tone(c, 0.3) : '#d9603c',
            roll: exact.atan2(A[i + 1][1] - A[i][1], A[i + 1][0] - A[i][0]),
            d: 1,
          },
        );
      // its flanks, for whoever sees it from the side
      out.span([a / 2 + 0.01, -0.4, -d], [w / 2 + off, h - 0.3, -0.05], { c, d: 1, skip: 'xy' });
      out.span([-w / 2 + off, -0.4, -d], [-a / 2 - 0.01, h - 0.3, -0.05], { c, d: 1, skip: 'Xy' });
      if (it.pic) out.picture(it.pic, -2.1, b + 0.42, 0.03, 4.2, 0.95);
    },
  },
  /** the footbridge over the street */
  bridge: {
    label: 'Footbridge',
    defaults: { size: [7, 0.3, 1.8], color: '#d8432f' },
    options: { color: ['#d8432f', 'color', 'Iron'] },
    /** at: the middle of its front edge, on the floor */
    build(it, out) {
      const [w, t, d] = it.size,
        c = it.color,
        m = { m: 'metal', c, d: 1 };
      out.with({ s: 'ground' }, () => FLOOR.plank(out, w, d, { c: '#b98a62', turn: 1 }, dice(5)));
      out.hardBox([0, -t / 4 - 0.02, -d / 2], [w, t / 2, d], { s: 'ground' });
      out.poly(
        [
          [-w / 2, -t / 2 - 0.02, -d],
          [w / 2, -t / 2 - 0.02, -d],
          [w / 2, -t / 2 - 0.02, 0],
          [-w / 2, -t / 2 - 0.02, 0],
        ],
        { c: '#4a2f4a', s: null },
      );
      for (const z of [0.05, -d - 0.05]) {
        out.box([0, -t / 2 + 0.05, z], [w, t, 0.1], { ...m, d: 0, s: out.surf });
        pickets(out, [-w / 2, 0, z], [w / 2, 0, z], 1.05, { c, top: '#fff1d6', s: 'railing', post: 1.4 });
        for (const u of [-w / 2 + 0.2, w / 2 - 0.2]) out.box([u, -0.42, z], [0.34, 0.5, 0.08], m);
      }
    },
  },
};
export { cable, disc, mark, hang };
