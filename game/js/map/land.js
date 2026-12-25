// The land: hills, the town that climbs them, trees, the funicular's bed, the sea and what floats on it.
// Things here are far away or huge: big shapes, few edges, colours that cool with distance.
import { dice, tone, mix } from './shape.js';
import { arc } from './houses.js';
import * as exact from '../sim/dmath.js'; // the same to the last bit in every browser
const { PI, min, max, floor, round } = Math,
  { sin, cos, hypot } = exact;
const ramp = (a, b, v) => {
  const t = min(1, max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** colour of something d metres from the square. Going away, everything gets lighter, cooler and more alike: blue, then lilac */
export const haze = (c, d) => mix(mix(c, '#8295dc', 0.5 * ramp(20, 85, d)), '#b4bfea', 0.5 * ramp(80, 240, d));
const flat = (out, p, c) => out.poly(p, { m: 'mark', c, s: null });
/** a whole house for a few dozen triangles. o: [x, y, z, turn in degrees, w, h, d, style, wall, roof, seed] */
function small(out, o) {
  const [x, y, z, a, w, h, d, k, wall, roof, seed] = o,
    r = dice(seed || x * 3 + z),
    D = hypot(x, z),
    // one house in five has just been painted, and holds its colour all the way up the hill
    hot = r() < 0.2 ? r.of(['#ff7a52', '#ffc545', '#ff9a4a', '#f2607a', '#ffd98a']) : null,
    C = (c) => haze(c, hot ? D * 0.35 : D),
    near = D < 62,
    W = C(hot || tone(wall, 0.12)),
    T = C(r() < 0.3 ? '#f0dcc0' : tone(hot || wall, r() < 0.5 ? 0.22 : -0.2)),
    s = near ? undefined : null,
    lit = r() < 0.12,
    G = lit ? '#ffc867' : haze('#2a2c58', D),
    sparse = r() < 0.4 ? 0.42 : 0.1,
    foot = 5;
  out.in(x, y, z, (a * PI) / 180, () => {
    const box = (c, q, col, e = {}) => out.box(c, q, { c: col, s, d: 1, skip: 'y', ...e });
    box([0, (h - foot) / 2, -d / 2], [w, h + foot, d], W, { skip: 'yY' });
    box([0, -foot / 2 + 0.25, -d / 2 + 0.05], [w + 0.12, foot + 0.5, d + 0.1], C(tone(wall, r() < 0.5 ? -0.3 : 0.35)));
    const e = 0.35,
      R = C(roof),
      R2 = tone(R, -0.12),
      R3 = tone(R, 0.1),
      top = (p, c) => out.poly(p, { m: 'wall', c, s, d: 1, two: c === W ? 0 : 1, lit: 1, back: tone(c, -0.35) });
    if (k === 'gable' || k === 'peak') {
      const q = r.in(1.1, 1.9),
        A = w / 2,
        g = (u, v) => (k === 'gable' ? [u, v] : [v, u]),
        [hw, hd] = k === 'gable' ? [A, d / 2] : [d / 2, A],
        P = (u, yy, v) => {
          const [i, j] = g(u, v);
          return [i, h + yy, j - d / 2];
        },
        f = (p) => (k === 'gable' ? p : [...p].reverse());
      top(
        f([P(-hw - e, -0.12, hd + e), P(hw + e, -0.12, hd + e), P(hw + e, q, 0), P(-hw - e, q, 0)]),
        k === 'gable' ? R : R3,
      );
      top(f([P(hw + e, -0.12, -hd - e), P(-hw - e, -0.12, -hd - e), P(-hw - e, q, 0), P(hw + e, q, 0)]), R2);
      for (const m of [1, -1])
        top(
          f(
            m > 0
              ? [P(hw, 0, hd), P(hw, 0, -hd), P(hw, q - 0.1, 0)]
              : [P(-hw, 0, -hd), P(-hw, 0, hd), P(-hw, q - 0.1, 0)],
          ),
          W,
        );
      if (k === 'peak')
        top(
          [
            [-A * 0.98, h - 0.02, 0.03],
            [A * 0.98, h - 0.02, 0.03],
            [0, h + q - 0.14, 0.03],
          ],
          W,
        );
    } else if (k === 'hip') {
      const q = r.in(1.2, 2),
        A = w / 2 + e,
        B = d / 2 + e,
        m = min(A, B),
        X = A - m,
        Z = B - m,
        P = (i, j, l) => [i, h + j - 0.05, l - d / 2];
      top([P(-A, 0, B), P(A, 0, B), P(X, q, Z), P(-X, q, Z)], R);
      top([P(A, 0, -B), P(-A, 0, -B), P(-X, q, -Z), P(X, q, -Z)], R2);
      top([P(A, 0, B), P(A, 0, -B), P(X, q, -Z), P(X, q, Z)], R2);
      top([P(-A, 0, -B), P(-A, 0, B), P(-X, q, Z), P(-X, q, -Z)], R3);
    } else if (k === 'shed') {
      const q = r.in(0.5, 1.1);
      top(
        [
          [-w / 2 - e, h - 0.05, e],
          [w / 2 + e, h - 0.05, e],
          [w / 2 + e, h + q, -d - e],
          [-w / 2 - e, h + q, -d - e],
        ],
        R,
      );
      top(
        [
          [w / 2, h, 0],
          [w / 2, h, -d],
          [w / 2, h + q - 0.1, -d],
        ],
        W,
      );
      top(
        [
          [-w / 2, h, -d],
          [-w / 2, h, 0],
          [-w / 2, h + q - 0.1, -d],
        ],
        W,
      );
      top(
        [
          [w / 2, h, -d],
          [-w / 2, h, -d],
          [-w / 2, h + q - 0.1, -d],
          [w / 2, h + q - 0.1, -d],
        ],
        W,
      );
    } else {
      top(
        [
          [-w / 2, h, 0],
          [w / 2, h, 0],
          [w / 2, h, -d],
          [-w / 2, h, -d],
        ],
        C(tone(roof, 0.05)),
      );
      box([0, h + 0.16, 0.02], [w + 0.2, 0.42, 0.24], T, { skip: '' });
      for (const m of [-1, 1]) box([m * (w / 2 - 0.05), h + 0.14, -d / 2], [0.2, 0.34, d], T, { skip: '' });
      if (r() < 0.6)
        box([w * r.in(-0.25, 0.2), h + 0.9, -d * 0.5], [w * 0.4, 1.8, d * 0.4], C(tone(wall, 0.25)), { skip: 'y' });
    }
    // windows: one idea for each house, repeated
    const F = floor(h / 2.55),
      n = max(1, round(w / r.in(1.6, 2.3))),
      ww = r.in(0.72, 1.0),
      hh = r.in(1.05, 1.45),
      band = r() < 0.3,
      fr = D < 95,
      framed = r() < 0.22;
    const winRow = (L, m, off, put) => {
      for (let f = 0; f < F; f++)
        for (let i = 0; i < m; i++) {
          if (r() < sparse) continue;
          const u = -L / 2 + (L * (i + 0.5)) / m,
            v = 0.85 + f * 2.55 + (F === 1 ? 0.2 : 0);
          if (v + hh > h - 0.2) continue;
          put(u, v, f === 0 && i === off);
        }
    };
    winRow(w - 0.5, n, floor(r() * n), (u, v, door) => {
      const g = door ? 0.12 : v,
        q = door ? 2.05 : hh,
        l = door ? 0.95 : ww;
      if (fr && framed)
        flat(
          out,
          [
            [u - l / 2 - 0.13, g - 0.1, 0.012],
            [u + l / 2 + 0.13, g - 0.1, 0.012],
            [u + l / 2 + 0.13, g + q + 0.14, 0.012],
            [u - l / 2 - 0.13, g + q + 0.14, 0.012],
          ],
          T,
        );
      flat(
        out,
        [
          [u - l / 2, g, 0.02],
          [u + l / 2, g, 0.02],
          [u + l / 2, g + q, 0.02],
          [u - l / 2, g + q, 0.02],
        ],
        door ? C(r.of(['#d8432f', '#2c6fb0', '#1f8a86', '#8f3f6a'])) : G,
      );
    });
    if (fr)
      for (const m of [-1, 1])
        winRow(d - 0.8, max(1, round(d / 2.8)), -1, (u, v) => {
          const X = m * (w / 2 + 0.02),
            p = [
              [X, v, -d / 2 + (u + ww / 2) * m * 1],
              [X, v, -d / 2 + (u - ww / 2) * m * 1],
              [X, v + hh, -d / 2 + (u - ww / 2) * m],
              [X, v + hh, -d / 2 + (u + ww / 2) * m],
            ];
          flat(out, p, G);
        });
    if (band && F > 1) box([0, 2.55, 0.03], [w + 0.1, 0.16, 0.14], T, { skip: '' });
    if (F > 1 && r() < 0.34) {
      const b = w * r.in(0.5, 0.9);
      box([0, 2.72, 0.45], [b, 0.12, 0.9], T, { skip: '' });
      box([0, 3.2, 0.88], [b, 0.7, 0.05], C(r.of(['#2b2f5c', '#fff1d6', roof])), { skip: '' });
    }
    if (near && r() < 0.5)
      box([w * r.in(-0.3, 0.3), h + 1.1, -d * 0.62], [0.42, 1.5, 0.42], C('#a8543f'), { skip: 'y' });
  });
}
/** a tree or a bush, by what it looks like from far away: r round, p pine, c cypress, m palm, b bush */
function tree(out, [x, y, z, s, k, seed]) {
  const D = hypot(x, z),
    r = dice(seed || x + z * 3),
    C = (c) => haze(c, D),
    S = null,
    o = {
      s: S,
      d: 1,
      tufts: 0,
      sun: C('#7a6a2c'),
      cool: C('#1b2a42'),
      seg: D < 100 ? 7 : 5,
      rings: D < 100 ? 4 : 3,
      seed: x + z,
    };
  if (D < 60) {
    // close enough to see the brush
    const u = {
      far: 1,
      at: [x, y - 0.3, z],
      seed: ((x * 31 + z * 17) | 0) + 4000,
      color2: k === 'f' ? '#ff5f9a' : '#76723a',
      share: k === 'f' ? 0.4 : 0.14,
    };
    if (k === 'c') out.plant({ ...u, kind: 'pine', size: [s * 0.55, s * 2.2, s * 0.55], color: '#33462f', dab: 0.5 });
    else if (k === 'p' || k === 'm')
      out.plant({ ...u, kind: 'tree', size: [s * 1.5, s * 2.1, s * 1.5], color: '#3a4a2c', dab: 0.32 + s * 0.09 });
    else
      out.plant({
        ...u,
        kind: 'bush',
        size: [s * 1.7, s * 0.95, s * 1.5],
        color: r.of(['#3a4a2c', '#46502c', '#2f4430']),
        dab: 0.3 + s * 0.1,
      });
    return;
  }
  if (k === 'c')
    out.lathe(
      [x, y - 0.5, z],
      [
        [0, 0],
        [s * 0.2, s * 0.25],
        [s * 0.17, s * 1.1],
        [0, s * 2.1],
      ],
      { m: 'leaf', c: C('#1f3a32'), seg: 6, s: S, d: 1 },
    );
  else if (k === 'p') {
    out.rod([x, y - 1, z], [x + s * 0.12, y + s * 1.2, z], 0.14, {
      m: 'prop',
      c: C('#7a4c46'),
      s: S,
      d: 1,
      seg: 5,
      open: 1,
    });
    out.leaves([x + s * 0.15, y + s * 1.35, z], s * 0.72, {
      ...o,
      tufts: 0,
      flat: 0.5,
      c: C('#213c33'),
      top: C('#42572f'),
    });
    out.leaves([x - s * 0.3, y + s * 1.12, z + 0.3], s * 0.46, {
      ...o,
      tufts: 0,
      flat: 0.5,
      c: C('#1c3432'),
      top: C('#38502f'),
    });
  } else if (k === 'm') {
    out.rod([x, y - 1, z], [x + s * 0.1, y + s * 1.8, z], 0.16, {
      r2: 0.1,
      m: 'prop',
      c: C('#8f6350'),
      s: S,
      d: 1,
      seg: 5,
      open: 1,
    });
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + r(),
        l = s * 0.75,
        P = (t, w) => [
          x + s * 0.1 + cos(a) * l * t - sin(a) * w,
          y + s * 1.8 + 0.5 * t * s * 0.3 - t * t * s * 0.62,
          z + sin(a) * l * t + cos(a) * w,
        ];
      out.poly([P(0, 0), P(0.5, s * 0.1), P(1, 0), P(0.5, -s * 0.1)], {
        m: 'leaf',
        c: C(i % 2 ? '#4f7a3c' : '#3b6446'),
        two: 1,
        s: S,
        d: 1,
      });
    }
  } else {
    const c = k === 'b' ? r.of(['#343f24', '#293829', '#454422']) : r.of(['#20352b', '#1c3030', '#323f24']);
    if (k === 'f')
      out.leaves([x, y + s * 0.3, z], s * 0.6, {
        ...o,
        flat: 0.75,
        c: C('#d63d7c'),
        top: C('#f2709f'),
        low: C('#7a2f5c'),
      });
    else
      out.leaves([x, y + s * (k === 'b' ? 0.15 : 0.55), z], s * 0.66, {
        ...o,
        flat: k === 'b' ? 0.65 : 1,
        c: C(c),
        top: C(tone(c, 0.2)),
        low: C(tone(c, -0.35)),
      });
  }
}
export const LAND = {
  /** a field of heights. at: its north-west corner. size: how far it reaches. n: [across, along] points; y: heights in decimetres, row by row */
  hill: {
    label: 'Hill',
    defaults: { size: [12, 0, 12], n: [2, 2], y: [0, 0, 0, 0], color: '#363d26' },
    options: { color: ['#363d26', 'color', 'Grass'] },
    build(it, out) {
      const [a, b] = it.n,
        [w, , d] = it.size,
        cut = it.cut ?? -120,
        P = (i, j) => [(w * i) / (a - 1), it.y[j * a + i] / 10, (d * j) / (b - 1)],
        r = dice(9),
        v = [],
        ix = [],
        G = [it.color, '#474322', '#2c3a28', '#4d4228'];
      for (let j = 0; j < b - 1; j++)
        for (let i = 0; i < a - 1; i++) {
          const q = [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)];
          if (q.every((p) => p[1] * 10 <= cut)) continue;
          const m = [0, 1, 2].map((k) => (q[0][k] + q[2][k]) / 2),
            X = it.at[0] + m[0],
            Z = it.at[2] + m[2],
            D = hypot(X, Z),
            steep = max(...q.map((p) => p[1])) - min(...q.map((p) => p[1])),
            f = sin(X * 0.071 + 1.3) + sin(Z * 0.083 + X * 0.03) + sin((X + Z) * 0.19) * 0.6,
            g = steep > 7 ? '#443538' : f > 0.9 ? G[1] : f > -0.1 ? G[0] : f > -1 ? G[2] : '#22332c',
            flip = Math.abs(q[0][1] - q[2][1]) > Math.abs(q[1][1] - q[3][1]);
          for (const t of flip
            ? [
                [0, 1, 3],
                [1, 2, 3],
              ]
            : [
                [0, 1, 2],
                [0, 2, 3],
              ])
            out.poly(
              t.map((k) => q[k]),
              { m: 'ground', c: haze(tone(g, r.in(-0.06, 0.06)), D), s: null },
            );
          if (Math.abs(X) < 40 && Math.abs(Z) < 56) {
            const e = v.length;
            v.push(...q);
            ix.push(...(flip ? [0, 1, 3, 1, 2, 3] : [0, 1, 2, 0, 2, 3]).map((k) => k + e));
          }
        }
      if (v.length) out.skin(v, ix, { d: 1 });
    },
  },
  /** many small houses at once. list: see small() */
  town: {
    label: 'Town',
    defaults: { size: [1, 1, 1], list: [] },
    options: {},
    build: (it, out) => it.list.forEach((o) => small(out, o)),
  },
  /** many trees at once: [x, y, z, size, r|p|c|m|b|f, seed] */
  trees: {
    label: 'Trees',
    defaults: { size: [1, 1, 1], list: [] },
    options: {},
    build: (it, out) => it.list.forEach((o) => tree(out, o)),
  },
  /** walls that hold up the rows on the hill: path of [x, y, z], how high, colour */
  terrace: {
    label: 'Terrace wall',
    defaults: { size: [1, 3, 1], path: [], color: '#d9c3a2' },
    options: { color: ['#d9c3a2', 'color', 'Colour'] },
    build(it, out) {
      const h = it.size[1];
      for (let i = 0; i < it.path.length - 1; i++) {
        const a = it.path[i],
          b = it.path[i + 1],
          D = hypot((a[0] + b[0]) / 2, (a[2] + b[2]) / 2),
          c = haze(it.color, D),
          y0 = (p) => [p[0], p[1] - h, p[2]],
          s = D < 56 ? undefined : null,
          t = it.deep || 4,
          l = hypot(b[0] - a[0], b[2] - a[2]),
          n = [(b[2] - a[2]) / l, (a[0] - b[0]) / l],
          in_ = (p) => [p[0] + n[0] * t, p[1], p[2] + n[1] * t],
          up = (p, k = 0.5) => [p[0], p[1] + k, p[2]];
        out.poly([y0(a), y0(b), b, a], { c, s, d: 1 });
        out.poly([a, b, up(b), up(a)], { c: tone(c, 0.3), s, d: 1, two: 1 });
        out.poly([a, b, in_(b), in_(a)], { m: 'ground', c: haze('#b9a078', D), s, d: 1 });
      }
    },
  },
  /** the funicular's bed: two rails up a slope. at: the bottom, size: width, how high it climbs, how long */
  track: {
    label: 'Funicular track',
    defaults: { size: [3.6, 18.3, 55], color: '#b9a088', surf: 'misc' },
    options: { color: ['#b9a088', 'color', 'Stone'] },
    build(it, out) {
      const [w, H, L] = it.size,
        at = (x, t, up = 0) => [x, H * t + up, -L * t],
        a = exact.atan2(H, L),
        len = hypot(H, L),
        n = round(L / 6),
        c = it.color;
      for (let i = 0; i < n; i++) {
        const t0 = i / n,
          t1 = (i + 1) / n;
        out.poly([at(-w / 2, t0), at(w / 2, t0), at(w / 2, t1), at(-w / 2, t1)], {
          m: 'ground',
          c: tone(c, (i % 2) * 0.05),
        });
        for (const q of [-1, 1]) {
          const x = q * (w / 2),
            // down to the ground everywhere: a ball used to get in under the rails and out below the town
            p = [[x, -3.6, -L * t0], [x, -3.6, -L * t1], at(x, t1, 0.35), at(x, t0, 0.35)],
            e = [
              at(x - q * 0.3, t0, -0.1),
              at(x - q * 0.3, t1, -0.1),
              at(x - q * 0.3, t1, 0.35),
              at(x - q * 0.3, t0, 0.35),
            ];
          out.poly(q < 0 ? [...p].reverse() : p, { c: tone(c, -0.1), d: 1 });
          out.poly(q < 0 ? e : [...e].reverse(), { c: tone(c, -0.1), d: 1 });
          const cap = [at(x - q * 0.3, t0, 0.35), at(x, t0, 0.35), at(x, t1, 0.35), at(x - q * 0.3, t1, 0.35)];
          out.poly(q > 0 ? cap : cap.reverse(), { c: tone(c, 0.25), d: 1 });
        }
      }
      out.poly([[w / 2, -3.6, -L], [-w / 2, -3.6, -L], at(-w / 2, 1), at(w / 2, 1)], { c: tone(c, -0.1), d: 1 });
      for (let i = 0, m = round(len / 0.95); i < m; i++) {
        const p = at(0, (i + 0.5) / m, 0.06);
        out.box(p, [2.3, 0.12, 0.24], { m: 'prop', c: i % 2 ? '#7a5a4c' : '#8f6350', pitch: a, d: 1, skip: 'y' });
      }
      for (const x of [-0.72, 0.72])
        for (let i = 0; i < n; i++) {
          const p = at(x, (i + 0.5) / n, 0.17);
          out.box(p, [0.08, 0.12, len / n + 0.02], { m: 'metal', c: '#5a5f86', pitch: a, d: 1, skip: 'y' });
        }
      for (let i = 0; i < 2; i++)
        out.rod(at(-0.08 + i * 0.16, 0, 0.2), at(-0.08 + i * 0.16, 1, 0.2), 0.012, {
          m: 'metal',
          c: '#2b2547',
          s: 'wire',
          d: 1,
          seg: 4,
        });
    },
  },
  /** the sea: calm bands of colour with strokes of light. at: the middle of its near edge */
  sea: {
    label: 'Sea',
    defaults: { size: [900, 0, 620], surf: 'misc' },
    options: {},
    build(it, out) {
      const [w, , d] = it.size,
        B = it.bands || [
          [0, '#2f9a9c'],
          [12, '#2a86a0'],
          [40, '#2a70a4'],
          [110, '#3f77b4'],
          [240, '#6f97cc'],
          [d, '#c3b9e2'],
        ],
        r = dice(12);
      for (let i = 0; i < B.length - 1; i++)
        for (let j = 0; j < 12; j++) {
          const x0 = -w / 2 + (w * j) / 12,
            x1 = x0 + w / 12,
            [z0, c0] = B[i],
            [z1, c1] = B[i + 1];
          out.poly(
            [
              [x0, 0, z1],
              [x1, 0, z1],
              [x1, 0, z0],
              [x0, 0, z0],
            ],
            { m: 'water', s: null, c: c0, cs: [c1, c1, c0, c0] },
          );
        }
      // strokes: long, thin, lying along the swell, thicker near us, gathered where the sun falls
      const sx = it.sun || [-0.6, 0.62],
        dab = (x, z, l, h, c) =>
          out.poly(
            [
              [x - l, 0.02, z],
              [x - l * 0.3, 0.02, z + h],
              [x + l * 0.6, 0.02, z + h * 0.8],
              [x + l, 0.02, z],
              [x + l * 0.2, 0.02, z - h],
            ],
            { m: 'mark', c, s: null },
          );
      for (let i = 0; i < 520; i++) {
        const z = 3 + exact.pow(r(), 2.1) * 330,
          x = r.in(-1, 1) * (46 + z * 0.75);
        dab(
          x,
          z,
          r.in(0.8, 2.6) * (1 + z / 45),
          r.in(0.05, 0.13) * (1 + z / 30),
          r() < 0.3 ? mix('#1f5f86', '#5f86c0', min(1, z / 200)) : mix('#6fc4c6', '#b9c4ea', min(1, z / 160)),
        );
      }
      for (let i = 0; i < 260; i++) {
        const z = 6 + exact.pow(r(), 1.6) * 330,
          x = (sx[0] / sx[1]) * z + r.in(-1, 1) * r() * (7 + z * 0.24);
        dab(x, z, r.in(0.4, 1.9) * (1 + z / 50), r.in(0.04, 0.12) * (1 + z / 34), r() < 0.6 ? '#ffe9b8' : '#ffc58a');
      }
    },
  },
  /** foam where the sea meets a wall, along points [x, z] */
  foam: {
    label: 'Foam',
    defaults: { size: [1, 1, 1], path: [] },
    options: {},
    build(it, out) {
      const r = dice(3);
      for (let i = 0; i < it.path.length - 1; i++) {
        const [a, b] = [it.path[i], it.path[i + 1]],
          l = hypot(b[0] - a[0], b[1] - a[1]),
          u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        for (let t = 0; t < l; ) {
          const e = r.in(0.7, 2.1),
            w = r.in(0.12, 0.42),
            P = (s, k) => [a[0] + u[0] * s - u[1] * k, 0.035, a[1] + u[1] * s + u[0] * k];
          flat(out, [P(t, -0.1), P(t + e, -0.1), P(t + e * 0.8, w), P(t + e * 0.3, w * 1.25)].reverse(), '#e9fbf2');
          if (r() < 0.6)
            flat(
              out,
              [P(t + 0.1, w + 0.3), P(t + e, w + 0.26), P(t + e * 0.7, w + 0.42), P(t + e * 0.3, w + 0.45)].reverse(),
              '#9fded6',
            );
          t += e * r.in(0.85, 1.3);
        }
      }
    },
  },
  /** a ship far out. style: cargo | ferry | sail | navy */
  ship: {
    label: 'Ship',
    defaults: { size: [9, 12, 70], color: '#c9402f', style: 'cargo' },
    options: { color: ['#c9402f', 'color', 'Hull'] },
    build(it, out) {
      const [w, h, l] = it.size,
        D = hypot(it.at[0], it.at[2]),
        C = (c) => haze(c, D * 0.75),
        r = dice(it.at[0]),
        o = { s: null },
        H = h * 0.36,
        side = [
          [-l / 2, H * 0.1],
          [l * 0.46, H * 0.1],
          [l / 2, H * 1.25],
          [l * 0.4, H * 1.15],
          [l * 0.34, H],
          [-l / 2, H],
        ];
      out.prism(side, -w / 2, w / 2, {
        ...o,
        c: C(it.color),
        tri: [
          [0, 1, 5],
          [1, 4, 5],
          [1, 3, 4],
          [1, 2, 3],
        ],
      });
      out.prism(
        [
          [-l / 2, -0.4],
          [l * 0.45, -0.4],
          [l * 0.462, H * 0.22],
          [-l / 2, H * 0.22],
        ],
        -w / 2 - 0.05,
        w / 2 + 0.05,
        { ...o, c: C('#6b2f45') },
      );
      if (it.style === 'cargo') {
        for (let i = 0; i < 7; i++) {
          const n = 1 + floor(r() * 3);
          for (let j = 0; j < n; j++)
            out.box([-l * 0.2 + i * l * 0.083, H + 1.2 + j * 2.4, 0], [l * 0.076, 2.3, w * 0.9], {
              ...o,
              c: C(r.of(['#f2752c', '#2c6fb0', '#35b0a2', '#ffc24a', '#d8432f', '#e8dcc6'])),
            });
        }
        out.box([-l * 0.36, H + h * 0.32, 0], [l * 0.11, h * 0.64, w * 0.9], { ...o, c: C('#fff1d6') });
        out.box([-l * 0.355, H + h * 0.56, 0], [l * 0.115, h * 0.08, w * 0.94], { ...o, c: C('#2b2f5c') });
        out.box([-l * 0.43, H + h * 0.4, 0], [l * 0.05, h * 0.5, w * 0.35], { ...o, c: C('#f2752c') });
      } else {
        for (let i = 0; i < 3; i++) {
          out.box([-l * 0.05, H + 1 + i * 2, 0], [l * (0.74 - i * 0.14), 2, w * (0.9 - i * 0.1)], {
            ...o,
            c: C('#fff1d6'),
          });
          out.box([-l * 0.05, H + 1.1 + i * 2, 0], [l * (0.7 - i * 0.14), 0.7, w * (0.91 - i * 0.1)], {
            ...o,
            c: C('#3a4a86'),
          });
        }
        out.box([-l * 0.16, H + 7.6, 0], [l * 0.07, 3.6, w * 0.4], { ...o, c: C('#f2552c') });
      }
    },
  },
  /** a harbour crane */
  crane: {
    label: 'Harbour crane',
    defaults: { size: [12, 34, 14], color: '#e2602f' },
    options: { color: ['#e2602f', 'color', 'Colour'] },
    build(it, out) {
      const [w, h, d] = it.size,
        C = (c) => haze(c, hypot(it.at[0], it.at[2]) * 0.8),
        o = { s: null, c: C(it.color), m: 'metal' },
        o2 = { ...o, c: C(tone(it.color, -0.3)) };
      for (const x of [-1, 1])
        for (const z of [-1, 1]) out.box([(x * w) / 2, h * 0.33, (z * d) / 2], [1, h * 0.66, 1], o);
      for (const x of [-1, 1]) out.box([(x * w) / 2, h * 0.36, 0], [0.8, 0.9, d], o2);
      out.box([0, h * 0.66, 0], [w + 1, 1.6, d + 1], o);
      out.box([0, h * 0.7, d * 0.9], [2, 1.5, d * 3.6], o);
      out.box([0, h * 0.84, -d * 0.2], [1, h * 0.36, 1], o);
      for (const z of [d * 2.5, -d * 0.8]) out.rod([0, h, -d * 0.2], [0, h * 0.72, z], 0.22, { ...o2, seg: 4 });
      out.box([0, h * 0.62, d * 1.3], [2.6, 2.4, 3], { ...o, c: C('#fff1d6') });
      out.box([0, h * 0.78, -d * 0.9], [4.2, 3.4, 5], { ...o, c: C('#fff1d6') });
    },
  },
  lighthouse: {
    label: 'Lighthouse',
    defaults: { size: [5, 20, 5] },
    options: {},
    build(it, out) {
      const [w, h] = it.size,
        C = (c) => haze(c, hypot(it.at[0], it.at[2]) * 0.75),
        q = [];
      for (let i = 0; i < 5; i++) q.push([(w / 2) * (1 - i * 0.075), h * 0.16 * i, C(i % 2 ? '#fff1d6' : '#e2402f')]);
      out.lathe(
        [0, 0, 0],
        [
          ...q,
          [w * 0.31, h * 0.8, C('#2b2f5c')],
          [w * 0.42, h * 0.8, C('#fff1d6')],
          [w * 0.42, h * 0.83, '#ffe3a0'],
          [w * 0.24, h * 0.83, '#ffe3a0'],
          [w * 0.24, h * 0.92, C('#e2402f')],
          [w * 0.32, h * 0.92, C('#e2402f')],
          [0, h],
        ],
        { c: '#fff1d6', seg: 12, s: null },
      );
    },
  },
  /** the bell gate at the head of the painted stairs: you walk under it, and the bell hangs above (life.js puts it there).
   *  size: how wide outside, how high to the top of the wall, how deep. Dark behind the bell, so the gold reads from the whole square */
  bellgate: {
    label: 'Bell gate',
    defaults: {
      size: [3.3, 5.1, 0.7],
      color: '#f0dcc0',
      trim: '#e9a13c',
      roofColor: '#2c6fb0',
      surf: 'misc',
      pass: 2.4,
      under: 2.75,
    },
    options: {
      color: ['#f0dcc0', 'color', 'Walls'],
      trim: ['#e9a13c', 'color', 'Mouldings'],
      roofColor: ['#2c6fb0', 'color', 'Cap'],
      under: [2.75, 2.2, 4, 'Headroom'],
    },
    build(it, out) {
      const [w, h, d] = it.size,
        W = w / 2,
        p = it.pass / 2,
        y0 = it.under,
        c = it.color,
        T = it.trim,
        op = 0.84,
        bw = 1.24;
      for (const q of [-1, 1]) {
        const [a, b] = q < 0 ? [-W, -p] : [p, W];
        out.span([a, -0.6, -d], [b, y0, 0], { c });
        out.span([a - 0.05, -0.6, -d - 0.05], [b + 0.05, 0.5, 0.05], { c: tone(T, -0.25), d: 1 });
      }
      out.span([-W - 0.1, y0, -d - 0.08], [W + 0.1, y0 + 0.24, 0.1], { c: T });
      const b0 = y0 + 0.24,
        spring = h - op - 0.3;
      out.span([-op, b0, -d], [op, h, -d + 0.1], { c: '#1d2358' });
      for (const q of [-1, 1]) {
        out.span([q < 0 ? -bw : op, b0, -d], [q < 0 ? -op : bw, h, 0], { c });
        // shoulders
        const P = [
          [bw, b0],
          [W, b0],
          [W - 0.05, b0 + 0.3],
          [bw + 0.12, b0 + 0.75],
          [bw, b0 + 1.1],
        ];
        out.prism(q > 0 ? P : P.map(([x, y]) => [-x, y]).reverse(), -d + 0.1, -0.1, { c: T, d: 1 });
      }
      const A = arc(0, spring, op, 0, PI, 8);
      for (let i = 0; i < 8; i++) {
        const [u, v] = [A[i], A[i + 1]];
        out.prism(
          [
            [v[0], v[1]],
            [u[0], u[1]],
            [u[0], h],
            [v[0], h],
          ],
          -d + 0.1,
          0,
          { c, d: 1 },
        );
      }
      out.span([-bw - 0.12, h, -d - 0.08], [bw + 0.12, h + 0.17, 0.12], { c: T });
      out.prism(
        [
          [-bw - 0.06, h + 0.17],
          [bw + 0.06, h + 0.17],
          [bw * 0.45, h + 0.62],
          [0, h + 0.85],
          [-bw * 0.45, h + 0.62],
        ],
        -d + 0.05,
        0,
        { c: it.roofColor, d: 1 },
      );
      out.rod([-op - 0.02, h - 0.3, -d / 2 + 0.1], [op + 0.02, h - 0.3, -d / 2 + 0.1], 0.045, {
        m: 'prop',
        c: '#7a4c46',
        d: 1,
        seg: 6,
      });
    },
  },
  /** the chapel at the head of the painted stairs. at: the middle of its front, on the ground */
  chapel: {
    label: 'Chapel',
    defaults: { size: [5.4, 8, 7], color: '#fff1d6', trim: '#e9a13c', roofColor: '#2c6fb0', surf: 'misc' },
    options: {
      color: ['#fff1d6', 'color', 'Walls'],
      trim: ['#e9a13c', 'color', 'Mouldings'],
      roofColor: ['#2c6fb0', 'color', 'Roof'],
    },
    build(it, out) {
      const [w, h, d] = it.size,
        c = it.color,
        T = it.trim,
        R = it.roofColor,
        foot = 2.5,
        body = h * 0.62,
        o = { c };
      out.span([-w / 2, -foot, -d], [w / 2, body, -0.4], { ...o, skip: 'y' });
      // the front: a tall gable with shoulders
      const P = [
        [-w / 2 - 0.12, -foot],
        [w / 2 + 0.12, -foot],
        [w / 2 + 0.12, body - 0.3],
        [w * 0.3, body + 0.75],
        [w * 0.3, h * 0.78],
        [-w * 0.3, h * 0.78],
        [-w * 0.3, body + 0.75],
        [-w / 2 - 0.12, body - 0.3],
      ];
      out.prism(P, -0.45, 0, {
        ...o,
        tri: [
          [0, 1, 2],
          [0, 2, 7],
          [7, 2, 3],
          [7, 3, 6],
          [6, 3, 4],
          [6, 4, 5],
        ],
        rim: T,
      });
      // roof behind it
      const m = body + 1.35;
      for (const q of [-1, 1]) {
        const p = [
          [q * (w / 2 + 0.25), body - 0.12, -0.4],
          [q * (w / 2 + 0.25), body - 0.12, -d - 0.2],
          [0, m, -d - 0.2],
          [0, m, -0.4],
        ];
        out.poly(q > 0 ? p : p.reverse(), { m: 'metal', c: q > 0 ? R : tone(R, 0.12), two: 1, back: tone(R, -0.4) });
      }
      for (const p of [
        [
          [w / 2, body + 0.003, -d],
          [-w / 2, body + 0.003, -d],
          [0, m - 0.002, -d],
        ],
        [
          [-w / 2, body + 0.003, -0.46],
          [w / 2, body + 0.003, -0.46],
          [0, m - 0.002, -0.46],
        ],
      ])
        out.poly(p, o);
      // over the front: a plain gable with a blue niche and the cross
      const g0 = h * 0.78;
      out.prism(
        [
          [-w * 0.3 - 0.1, g0],
          [w * 0.3 + 0.1, g0],
          [w * 0.16, g0 + 0.5],
          [w * 0.14, g0 + 1],
          [0, g0 + 1.3],
          [-w * 0.14, g0 + 1],
          [-w * 0.16, g0 + 0.5],
        ],
        -0.6,
        0.06,
        { c: T, d: 1 },
      );
      out.box([0, g0 + 1.75, -0.27], [0.09, 0.95, 0.09], { c: '#ffd56b', m: 'metal', d: 1 });
      out.box([0, g0 + 1.88, -0.27], [0.5, 0.09, 0.09], { c: '#ffd56b', m: 'metal', d: 1 });
      // door, rose window, mouldings
      const D = 1.5,
        dh = 2.35;
      out.span([-D / 2 - 0.2, 0, -0.02], [-D / 2, dh, 0.12], { c: T, d: 1 });
      out.span([D / 2, 0, -0.02], [D / 2 + 0.2, dh, 0.12], { c: T, d: 1 });
      for (let i = 0; i < 8; i++) {
        const Q = arc(0, dh, D / 2 + 0.1, 0, PI, 8);
        out.box(
          [(Q[i][0] + Q[i + 1][0]) / 2, (Q[i][1] + Q[i + 1][1]) / 2, 0.05],
          [hypot(Q[i][0] - Q[i + 1][0], Q[i][1] - Q[i + 1][1]) + 0.04, 0.2, 0.14],
          { c: T, roll: exact.atan2(Q[i + 1][1] - Q[i][1], Q[i + 1][0] - Q[i][0]), d: 1 },
        );
      }
      out.span([-D / 2, 0, -0.1], [D / 2, dh, 0.03], { m: 'wall', c: '#d8432f', s: 'door' });
      flat(
        out,
        [
          [-0.02, 0, 0.036],
          [0.02, 0, 0.036],
          [0.02, dh, 0.036],
          [-0.02, dh, 0.036],
        ],
        '#7a2436',
      );
      for (const q of [-1, 1])
        for (const [y0, y1] of [
          [0.2, 1],
          [1.2, 2.15],
        ])
          flat(
            out,
            [
              [q * 0.38 - 0.24, y0, 0.036],
              [q * 0.38 + 0.24, y0, 0.036],
              [q * 0.38 + 0.24, y1, 0.036],
              [q * 0.38 - 0.24, y1, 0.036],
            ],
            '#a83240',
          );
      const fan = arc(0, dh, D / 2, 0, PI, 8);
      out.poly(
        fan.map(([x, y]) => [x, y, 0.02]),
        { m: 'glass', c: '#ffc24a', s: null },
      );
      for (let i = 1; i < 8; i += 2)
        flat(
          out,
          [
            [0, dh, 0.026],
            [fan[i][0], fan[i][1], 0.026],
            [fan[i + 1]?.[0] ?? 0, fan[i + 1]?.[1] ?? dh, 0.026],
          ],
          ['#e8447a', '#35b0a2', '#3f6fc4', '#f2552c'][floor(i / 2)],
        );
      const ry = body - 0.1;
      out.in(0, ry, 0, 0, (q) =>
        q.lathe(
          [0, 0, 0],
          [
            [0.72, 0],
            [0.72, 0.09],
            [0.56, 0.09],
            [0.56, 0.03],
            [0, 0.03],
          ],
          { c: T, tilt: [0, PI / 2, 0], seg: 16, d: 1, as: 'skin' },
        ),
      );
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 2 * PI,
          b = a + PI / 4;
        flat(
          out,
          [
            [0, ry, 0.036],
            [0.54 * cos(a), ry + 0.54 * sin(a), 0.036],
            [0.54 * cos(b), ry + 0.54 * sin(b), 0.036],
          ],
          i % 2 ? '#3f6fc4' : '#8fd0ee',
        );
      }
      for (const y of [0.42, body - 1.35])
        out.span([-w / 2 - 0.16, y - 0.09, -0.02], [-D / 2 - 0.2, y + 0.09, 0.07], { c: T, d: 1 }),
          out.span([D / 2 + 0.2, y - 0.09, -0.02], [w / 2 + 0.16, y + 0.09, 0.07], { c: T, d: 1 });
      // side windows
      for (const q of [-1, 1])
        for (let i = 0; i < 2; i++) {
          const z = -d * (0.35 + i * 0.35),
            x = q * (w / 2 + 0.01),
            p = [
              [x, 1.6, z + q * 0.32],
              [x, 1.6, z - q * 0.32],
              [x, 3.3, z - q * 0.32],
              [x, 3.3, z + q * 0.32],
            ];
          flat(out, p, '#ffc24a');
        }
    },
  },
};
