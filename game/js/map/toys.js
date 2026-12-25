// Toys: the things in the square that ask for a shot. All face +z.
import { TAU, dice, tone } from './shape.js';
import { arc } from './houses.js';
import * as exact from '../sim/dmath.js'; // the same to the last bit in every browser
const { PI, min, max } = Math,
  { sin, cos, hypot } = exact;
const flat = (out, pts, c, k = {}) => out.poly(pts, { m: 'mark', c, s: null, ...k });
const ring = (out, x, y, z, r, c, n = 12) =>
  flat(
    out,
    arc(x, y, r, 0, TAU, n)
      .slice(0, -1)
      .map(([a, b]) => [a, b, z]),
    c,
  );
/** a hull: stations along z from the stern (0) to the bow (1), each a row of [half width, y] from the keel up */
function hull(out, L, W, H, o) {
  const n = 9,
    m = 4,
    S = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        w =
          (t < 0.15 ? 0.78 + t * 1.2 : 1) *
          (t > 0.45 ? Math.sqrt(max(0, 1 - exact.pow((t - 0.45) / 0.55, 2.4))) : 1) *
          (W / 2),
        up = H * (0.92 + 0.5 * exact.pow(max(0, t - 0.4), 1.7) + (t < 0.2 ? 0.05 : 0)),
        k = 0.1 * H + H * 0.9 * exact.pow(max(0, (t - 0.72) / 0.28), 2.6) * 0.75;
      return Array.from({ length: m + 1 }, (_, j) => {
        const e = j / m;
        return [
          w * Math.sqrt(1 - exact.pow(1 - e, 2.2)) * (0.86 + 0.14 * e),
          k + (up - k) * exact.pow(e, 1.25),
          -L / 2 + L * t + 0.12 * L * max(0, t - 0.7) * e,
        ];
      });
    }),
    q = (a, b, c, d, col, back) => out.poly([a, b, c, d], { m: 'prop', c: col, s: null, two: 1, back }),
    v = [],
    ix = [];
  for (const e of [1, -1])
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const P = [S[i][j], S[i + 1][j], S[i + 1][j + 1], S[i][j + 1]].map(([x, y, z]) => [x * e, y, z]),
          c = j === m - 1 ? o.band : j === 0 ? o.low : o.color;
        q(...(e > 0 ? P.reverse() : P), c, o.inside);
      }
  // the flat stern
  for (let j = 0; j < m; j++)
    q(
      [-S[0][j][0], S[0][j][1], S[0][j][2]],
      [-S[0][j + 1][0], S[0][j + 1][1], S[0][j + 1][2]],
      [S[0][j + 1][0], S[0][j + 1][1], S[0][j + 1][2]],
      [S[0][j][0], S[0][j][1], S[0][j][2]],
      j === m - 1 ? o.band : o.color,
      o.inside,
    );
  for (const e of [1, -1]) {
    const b = v.length;
    for (const r of S) for (const p of r) v.push([p[0] * e, p[1], p[2]]);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++)
        ix.push(
          b + i * (m + 1) + j,
          b + (i + 1) * (m + 1) + j,
          b + (i + 1) * (m + 1) + j + 1,
          b + i * (m + 1) + j,
          b + (i + 1) * (m + 1) + j + 1,
          b + i * (m + 1) + j + 1,
        );
  }
  for (let j = 0; j < m; j++)
    ix.push(j, (n + 1) * (m + 1) + j, (n + 1) * (m + 1) + j + 1, j, (n + 1) * (m + 1) + j + 1, j + 1);
  out.skin(v, ix, {});
  for (const e of [1, -1])
    for (let i = 0; i < n; i++)
      out.rod([S[i][m][0] * e, S[i][m][1], S[i][m][2]], [S[i + 1][m][0] * e, S[i + 1][m][1], S[i + 1][m][2]], 0.035, {
        m: 'prop',
        c: o.rail,
        d: 1,
        seg: 5,
        open: 1,
      });
  return S;
}
export const TOYS = {
  /** a snack stand. The hatch is open: a ball that goes in lands on the `inside` surface */
  kiosk: {
    label: 'Snack stand',
    defaults: {
      size: [2.4, 2.3, 1.5],
      color: '#f08a9d',
      trim: '#fff1d6',
      roofColor: '#1f8a86',
      surf: 'kiosk',
      inside: 'larder',
    },
    options: { color: ['#f08a9d', 'color', 'Walls'], roofColor: ['#1f8a86', 'color', 'Roof'] },
    build(it, out) {
      const [w, h, d] = it.size,
        y0 = 1.0,
        y1 = 1.88,
        j = 0.28,
        s = out.surf,
        I = { s: it.inside, m: 'prop' },
        c = it.color,
        T = it.trim,
        r = dice(4);
      for (const [a, b, e, f] of [
        [-w / 2, 0, w / 2, y0],
        [-w / 2, y1, w / 2, h],
        [-w / 2, y0, -w / 2 + j, y1],
        [w / 2 - j, y0, w / 2, y1],
      ]) {
        out.waves([a, b, 0], [e - a, 0, 0], [0, f - b, 0], { c, pitch: 0.14, deep: 0.02, s: null });
        out.span([a, b, -0.08], [e, f, 0], { c: tone(c, -0.4), skip: 'Z' });
      }
      flat(
        out,
        [
          [-w / 2, 0, 0.024],
          [w / 2, 0, 0.024],
          [w / 2, 0.26, 0.024],
          [-w / 2, 0.26, 0.024],
        ],
        '#e8447a',
      );
      for (const q of [-1, 1]) {
        out.box([q * (w / 2 - 0.03), h / 2 + 0.1, -d / 2 - 0.04], [0.06, h + 0.2, d - 0.08], { c, d: 0 });
        out.box([q * (w / 2 - 0.02), h / 2, 0.015], [0.1, h, 0.06], { c: T, d: 1 });
        for (let i = 1; i < 6; i++)
          out.box([q * (w / 2 + 0.004), h / 2 + 0.05, -0.1 - (i * (d - 0.2)) / 6], [0.012, h, 0.03], {
            c: tone(c, -0.14),
            s: null,
          });
      }
      out.box([0, h / 2 + 0.1, -d + 0.03], [w, h + 0.2, 0.06], { c });
      out.box([0, y0 + 0.02, 0.12], [w - 0.2, 0.05, 0.46], { m: 'prop', c: '#d58a4c', p: s + '.counter' });
      out.box([0, y1 + 0.04, 0.02], [w - 2 * j + 0.14, 0.08, 0.07], { c: T, d: 1 });
      // inside
      out.box([0, y0 - 0.03, -d / 2 - 0.05], [w - 0.12, 0.05, d - 0.16], { ...I, c: '#8a5a3a' });
      out.box([0, (y0 + h) / 2, -d + 0.1], [w - 0.12, h - y0, 0.04], { ...I, c: '#6b2f45' });
      for (const q of [-1, 1])
        out.box([q * (w / 2 - 0.08), (y0 + h) / 2, -d / 2 - 0.05], [0.04, h - y0, d - 0.2], { ...I, c: '#7a3a4c' });
      out.box([0, 1.55, -d + 0.22], [w - 0.2, 0.03, 0.22], { ...I, c: '#c4703e' });
      for (let i = 0; i < 7; i++)
        out.box(
          [-w / 2 + 0.3 + (i * (w - 0.6)) / 6, 1.565 + 0.09 + (i % 3) * 0.02, -d + 0.22],
          [0.12, 0.18 + (i % 3) * 0.04, 0.12],
          { ...I, c: ['#f2552c', '#ffc24a', '#35b0a2', '#fff1d6'][i % 4] },
        );
      for (let i = 0; i < 5; i++)
        out.box([-0.5 + 0.25 * i, 1.03, -0.3], [0.17, 0.07, 0.13], { ...I, c: r.of(['#e39a4a', '#d9853c']) });
      out.ball([0.72, h - 0.14, -0.62], 0.07, { ...I, m: 'glow', c: '#ffdf9a', seg: 8, rings: 6 });
      // things on the counter
      for (const [x, c1, c2] of [
        [-0.98, '#f2552c', '#fff1d6'],
        [-0.84, '#ffc24a', '#35b0a2'],
      ])
        out.lathe(
          [x, y0 + 0.045, 0.2],
          [
            [0.04, 0, c1],
            [0.04, 0.13, c2],
            [0.015, 0.2, c2],
            [0, 0.2],
          ],
          { m: 'prop', seg: 8, d: 1, as: 'cyl' },
        );
      // the roof slopes to the front, so a lob rolls back to you
      const pit = 0.4,
        dz = d + 0.65,
        a = exact.atan2(pit, dz),
        top = h + 0.12 + pit / 2,
        L = hypot(dz, pit),
        zc = -d / 2 + 0.22;
      out.in(0, top, zc, 0, (q) => {
        const e = (z) => (-z / dz) * pit;
        q.waves([-w / 2 - 0.14, e(dz / 2) + 0.025, dz / 2], [w + 0.28, 0, 0], [0, pit, -dz], {
          m: 'metal',
          pitch: 0.17,
          deep: 0.03,
          c: it.roofColor,
          s: null,
        });
        q.box([0, 0, 0], [w + 0.28, 0.07, L], {
          m: 'metal',
          c: tone(it.roofColor, -0.3),
          pitch: a,
          p: s + '.roof',
          skip: 'Y',
        });
        q.box([0, -0.015, 0], [w + 0.28, 0.06, L], {
          m: 'metal',
          c: tone(it.roofColor, -0.3),
          pitch: a,
          s: null,
          skip: 'XxyZz',
        }); // you look in under the ends of the tin
        for (const k of [-1, 1])
          q.box([0, (k * -pit) / 2 + 0.03, (k * dz) / 2], [w + 0.28, 0.09, 0.03], { c: T, pitch: a, s: null }); // along the low and the high edge
        for (const k of [-1, 1]) q.box([k * (w / 2 + 0.15), 0.05, 0], [0.05, 0.17, L], { c: T, pitch: a, d: 1 });
      });
      const n = 11;
      for (let i = 0; i < n; i++) {
        const x0 = -w / 2 - 0.14 + ((w + 0.28) * i) / n,
          x1 = x0 + (w + 0.28) / n,
          y = top - pit / 2 - 0.01,
          z = zc + dz / 2 + 0.012,
          P = [
            [x0, y, z],
            ...arc((x0 + x1) / 2, y - 0.13, (x1 - x0) / 2, PI, TAU, 5).map(([u, v]) => [u, v, z]),
            [x1, y, z],
          ];
        out.poly(P, { m: 'cloth', c: i % 2 ? T : '#e2402f', s: null, two: 1 });
      }
      out.hardBox([0, top - pit / 2 - 0.1, zc + dz / 2 + 0.012], [w + 0.28, 0.2, 0.015], { p: s + '.roof', d: 1 });
      // the giant empanada nobody asked for is the sign: see 'empanada'
      out.picture('v_empanadas', -1.02, y1 + 0.1, 0.03, 2.04, 0.36);
      if (it.menu) out.in(0, 0, -d, PI, (q) => q.picture('v_menu', -0.55, 0.35, 0.006, 1.1, 1.75));
    },
  },
  /** its front is its foot */
  slide: {
    label: 'Slide',
    defaults: { size: [0.62, 1.75, 3.15], color: '#ffc24a', surf: 'slide' },
    options: { color: ['#ffc24a', 'color', 'Sides'] },
    build(it, out) {
      const [w, h, l] = it.size,
        k = l / 3.15,
        s = out.surf,
        P = [
          [-3.15 * k, h],
          [-2.75 * k, h - 0.02],
          [-0.75 * k, 0.42],
          [-0.35 * k, 0.27],
          [0, 0.24],
        ];
      for (let i = 0; i < 4; i++) {
        const [d0, v0] = P[i],
          [d1, v1] = P[i + 1],
          n = hypot(d1 - d0, v1 - v0),
          a = exact.atan2(v0 - v1, d1 - d0),
          c = [0, (v0 + v1) / 2 - 0.02, (d0 + d1) / 2];
        out.box(c, [w, 0.04, n + 0.02], {
          m: 'metal',
          c: i % 2 ? '#dfe6ea' : '#cbd8e2',
          pitch: a,
          p: i ? undefined : s + '.top',
        });
        for (const q of [-1, 1])
          out.box([q * (w / 2 + 0.02), c[1] + 0.07, c[2]], [0.05, 0.22, n + 0.03], {
            m: 'prop',
            c: it.color,
            pitch: a,
          });
      }
      const m = { m: 'metal', c: '#e8447a', seg: 8 };
      for (const q of [-1, 1]) {
        const u = q * (w / 2 + 0.02);
        out.rod([u, 0, -3.15 * k - 0.42], [u, h + 0.62, -3.15 * k], 0.028, m);
        out.rod([u, h + 0.62, -3.15 * k], [u, h + 0.1, -2.62 * k], 0.028, m);
        out.rod([u, 0, -1.6 * k], [u, h * 0.55, -1.6 * k], 0.026, { ...m, d: 1 });
        out.rod([u, 0, -0.3], [u, 0.24, -0.3], 0.026, { ...m, d: 1 });
      }
      for (let i = 1; i < 6; i++) {
        const v = (h * i) / 6,
          z = -3.15 * k - 0.42 * (1 - v / (h + 0.62));
        out.rod([-w / 2, v, z], [w / 2, v, z], 0.02, { m: 'metal', c: '#fff1d6', seg: 6, d: 1 });
      }
    },
  },
  scope: {
    label: 'Telescope',
    defaults: { size: [0.4, 1.5, 0.6], color: '#2c6fb0', surf: 'scope' },
    options: { color: ['#2c6fb0', 'color', 'Tube'] },
    build(it, out) {
      const s = out.surf,
        I = { m: 'metal', c: '#4a4a6e' };
      out.lathe(
        [0, 0, 0],
        [
          [0.19, 0],
          [0.19, 0.06],
          [0, 0.06],
        ],
        { ...I, seg: 14, as: 'cyl' },
      );
      out.lathe(
        [0, 0.06, 0],
        [
          [0.055, 0],
          [0.055, 1.08],
        ],
        { ...I, seg: 10 },
      );
      out.box([0, 1.05, 0.02], [0.2, 0.24, 0.17], { m: 'prop', c: '#f2552c' });
      flat(
        out,
        [
          [-0.03, 1.02, 0.109],
          [0.03, 1.02, 0.109],
          [0.03, 1.13, 0.109],
          [-0.03, 1.13, 0.109],
        ],
        '#ffe3a0',
      );
      out.rod([0, 1.27, -0.26], [0, 1.36, 0.24], 0.1, { m: 'metal', c: it.color, seg: 12 });
      out.rod([0, 1.355, 0.22], [0, 1.372, 0.3], 0.12, { m: 'metal', c: '#ffe3a0', seg: 12, p: s + '.lens' });
      out.rod([0, 1.372, 0.297], [0, 1.373, 0.304], 0.095, { m: 'glass', c: '#8fd0ee', seg: 12, p: s + '.lens' });
      out.rod([0, 1.27, -0.26], [0, 1.25, -0.36], 0.055, { ...I, c: '#262a52', seg: 10 });
    },
  },
  shipbell: {
    label: "Ship's bell",
    defaults: { size: [1.1, 2.25, 0.2], surf: 'shipbell' },
    options: { big: [1.36, 0.8, 1.5, 'Size of the bell itself'] },
    build(it, out) {
      const h = it.size[1],
        k = it.big ?? 1.36,
        s = out.surf;
      for (const q of [-1, 1]) {
        out.rod([q * 0.42, 0, 0], [q * 0.42, h, 0], 0.04, { m: 'metal', c: '#27466b', s: 'misc', d: 1, seg: 8 });
        out.box([q * 0.42, 0.05, 0], [0.2, 0.1, 0.24], { m: 'metal', c: '#27466b', s: 'misc', d: 1 });
      }
      out.box([0, h + 0.04, 0], [1.14, 0.11, 0.14], { m: 'prop', c: '#c4703e', s: 'misc', d: 1 });
      out.rod([0, h, 0], [0, h - 0.12, 0], 0.02, { m: 'metal', c: '#4a4a6e', s: 'misc', d: 1 });
      out.lathe(
        [0, h - 0.1 - 0.38 * k, 0],
        [
          [0, 0.05],
          [0.2, 0],
          [0.25, 0],
          [0.24, 0.06],
          [0.212, 0.12],
          [0.205, 0.28],
          [0.185, 0.335],
          [0.13, 0.37],
          [0, 0.38],
        ].map(([a, b]) => [a * k, b * k]),
        { m: 'prop', c: '#ffc648', s, seg: 36, hardSeg: 18 },
      );
      out.rod([0, h - 0.06 - 0.38 * k, 0], [0, h - 0.18 - 0.38 * k, 0], 0.032, {
        m: 'metal',
        c: '#8a5a3a',
        s: 'misc',
        d: 1,
        seg: 7,
      });
      out.rod([0, h - 0.18 - 0.38 * k, 0], [0, h - 0.44 - 0.38 * k, 0], 0.012, {
        m: 'cloth',
        c: '#fff1d6',
        s: 'misc',
        d: 1,
        seg: 5,
      });
    },
  },
  /** an open drum. A ball can land in it. The first `cup` with a name is what "into the barrel" means */
  drumcup: {
    label: 'Open drum',
    defaults: { size: [0.6, 0.86, 0.6], color: '#2c6fb0', band: '#fff1d6', surf: 'barrel' },
    options: { color: ['#2c6fb0', 'color', 'Colour'], band: ['#fff1d6', 'color', 'Stripes'] },
    build(it, out) {
      const [w, h] = it.size,
        r = w / 2,
        c = it.color,
        b = it.band,
        t = 0.018,
        n = it.seg || 18;
      out.lathe(
        [0, 0, 0],
        [
          [r, 0, c],
          [r, h * 0.27, b],
          [r, h * 0.33, c],
          [r, h * 0.58, b],
          [r, h * 0.64, c],
          [r, h - 0.03, b],
          [r + 0.012, h - 0.03, b],
          [r + 0.012, h, b],
          [r - t, h, tone(c, -0.35)],
          [r - t, h * 0.5, tone(c, -0.6)],
          [r - t, 0.05, '#2b1f3a'],
          [0, 0.05],
        ],
        { m: 'prop', seg: n, as: 'none' },
      );
      out.hard({ t: 'cup', c: out.P(0, h / 2, 0), r, h: h / 2 }, { s: out.surf });
      if (it.legs)
        for (let i = 0; i < 3; i++)
          out.box([sin(i * 2.09) * r * 0.8, 0.02, cos(i * 2.09) * r * 0.8], [0.05, 0.04, 0.05], {
            m: 'prop',
            c: tone(c, -0.4),
            s: null,
          });
    },
  },
  gas: {
    label: 'Gas bottles',
    defaults: { size: [1.1, 0.95, 0.4], n: 3, cols: ['#f2552c', '#ffc24a', '#8a93b5', '#35b0a2'], surf: 'gas' },
    options: { n: [3, 1, 8, 'How many'] },
    build(it, out) {
      for (let i = 0; i < it.n; i++) {
        const k = i % 3 === 1 ? 1.25 : 1,
          c = it.cols[i % it.cols.length];
        out.in((i - (it.n - 1) / 2) * 0.37, 0, (i % 2) * 0.1, 0, (q) => {
          q.lathe(
            [0, 0, 0],
            [
              [0.13, 0, '#4a3b62'],
              [0.13, 0.05, '#4a3b62'],
              [0.165, 0.09, c],
              [0.165, 0.64 * k, c],
              [0.14, 0.72 * k, c],
              [0.07, 0.78 * k, c],
              [0, 0.78 * k],
            ],
            { m: 'metal', seg: 14 },
          );
          q.lathe(
            [0, 0.76 * k, 0],
            [
              [0.085, 0],
              [0.085, 0.1],
              [0.06, 0.1],
              [0, 0.04],
            ],
            { m: 'metal', c: '#4a4a6e', seg: 10 },
          );
        });
      }
    },
  },
  crate: {
    label: 'Crate',
    defaults: { size: [0.62, 0.4, 0.42], color: '#c98a52', surf: 'crate' },
    options: { color: ['#c98a52', 'color', 'Colour'], n: [1, 1, 5, 'Stacked'] },
    build(it, out) {
      const [w, h, d] = it.size,
        r = dice(it.at[0] + it.at[2]);
      for (let k = 0; k < (it.n || 1); k++)
        out.in(r.in(-0.02, 0.02) * k, k * h, 0, r.in(-0.12, 0.12) * k, (q) => {
          const c = (it.cols || [it.color])[k % (it.cols || [0]).length],
            o = { m: 'prop', s: null };
          if (it.shut || k < (it.n || 1) - 1) q.hardBox([0, h / 2, 0], [w, h, d], {});
          else {
            q.hardBox([0, 0.015, 0], [w, 0.03, d], {});
            for (const e of [1, -1])
              q.hardBox([0, h / 2, e * (d / 2 - 0.012)], [w, h, 0.024], {}),
                q.hardBox([e * (w / 2 - 0.012), h / 2, 0], [0.024, h, d - 0.04], {});
          }
          q.box([0, 0.015, 0], [w, 0.03, d], { ...o, c: tone(c, -0.45) });
          for (let i = 0; i < 3; i++) {
            const y = h * (i + 0.5) * (1 / 3),
              e = tone(c, (i % 2) * 0.12);
            for (const z of [1, -1]) q.box([0, y, z * (d / 2 - 0.012)], [w, h / 3 - 0.03, 0.024], { ...o, c: e });
            for (const x of [1, -1])
              q.box([x * (w / 2 - 0.012), y, 0], [0.024, h / 3 - 0.03, d - 0.04], { ...o, c: e });
          }
          for (const x of [1, -1])
            for (const z of [1, -1])
              q.box([x * (w / 2 - 0.035), h / 2, z * (d / 2 - 0.035)], [0.05, h - 0.01, 0.05], {
                ...o,
                c: tone(c, -0.15),
              });
          if (it.shut) q.box([0, h - 0.015, 0], [w, 0.03, d], { ...o, c: tone(c, 0.15) });
          else if (it.full && k === (it.n || 1) - 1)
            for (let i = 0; i < 9; i++)
              q.ball(
                [-w / 2 + 0.11 + (i % 5) * (w - 0.2) * 0.24, h - 0.06 + (i > 4 ? 0.03 : 0), i > 4 ? -0.07 : 0.07],
                0.068,
                { m: 'prop', c: it.full, seg: 8, rings: 5, d: 1 },
              );
        });
    },
  },
  bigball: {
    label: 'Giant ball',
    defaults: {
      size: [0.84, 0.84, 0.84],
      cols: ['#e8447a', '#fff1d6', '#35b0a2', '#ffc24a', '#e8447a', '#fff1d6', '#3f4bd1', '#ffc24a'],
      surf: 'bigball',
    },
    options: {},
    build(it, out) {
      const r = it.size[0] / 2;
      out.ball([0, 0, 0], r, { m: 'prop', stripes: it.cols, seg: 24, rings: 14 });
      if (it.ring !== 0)
        out.lathe(
          [0, -r - 0.06, 0],
          [
            [r * 0.72, 0],
            [r * 0.66, 0.16],
            [r * 0.5, 0.16],
            [r * 0.5, 0],
            [r * 0.72, 0],
          ],
          { m: 'metal', c: '#27466b', seg: 16, d: 1 },
        );
    },
  },
  boombox: {
    label: 'Boombox',
    defaults: { size: [0.57, 0.31, 0.2], color: '#e2402f', surf: 'boombox' },
    options: { color: ['#e2402f', 'color', 'Colour'] },
    build(it, out) {
      const [w, h, d] = it.size,
        c = it.color;
      out.box([0, h / 2, 0], [w, h, d], { m: 'prop', c, cap: tone(c, 0.2) });
      out.span([-w / 2 + 0.02, h * 0.74, d / 2 - 0.01], [w / 2 - 0.02, h * 0.95, d / 2 + 0.006], {
        m: 'prop',
        c: '#fff1d6',
        s: null,
      });
      for (const q of [-1, 1]) {
        const x = q * w * 0.29,
          y = h * 0.36;
        out.in(x, y, d / 2, 0, (o) =>
          o.lathe(
            [0, 0, 0],
            [
              [0.092, 0, '#262a52'],
              [0.092, 0.018, '#262a52'],
              [0.078, 0.018, '#5a5f96'],
              [0.03, 0.006, '#ffc24a'],
              [0, 0.014],
            ],
            { m: 'prop', tilt: [0, PI / 2, 0], seg: 14, p: out.surf + '.speaker' },
          ),
        );
      }
      out.span([-0.075, h * 0.16, d / 2], [0.075, h * 0.62, d / 2 + 0.012], { m: 'prop', c: '#262a52', d: 1 });
      flat(
        out,
        [
          [-0.05, h * 0.3, d / 2 + 0.015],
          [0.05, h * 0.3, d / 2 + 0.015],
          [0.05, h * 0.5, d / 2 + 0.015],
          [-0.05, h * 0.5, d / 2 + 0.015],
        ],
        '#8fe3cf',
      );
      for (let i = 0; i < 5; i++)
        out.box([-0.1 + i * 0.05, h + 0.008, 0.03], [0.034, 0.016, 0.03], {
          m: 'prop',
          c: i === 1 ? '#ffc24a' : '#fff1d6',
          s: null,
        });
      out.tube(
        [
          [-w * 0.4, h - 0.01, -0.02],
          [-w * 0.38, h + 0.075, -0.02],
          [w * 0.38, h + 0.075, -0.02],
          [w * 0.4, h - 0.01, -0.02],
        ],
        0.013,
        { m: 'metal', c: '#d8dce8', d: 1, seg: 6 },
      );
      // the aerial is folded down: standing up it was a grey bar across the picture from the usual throwing spot
      out.rod([w * 0.42, h + 0.012, -d * 0.36], [-w * 0.3, h + 0.012, -d * 0.36], 0.007, {
        m: 'metal',
        c: '#d8dce8',
        d: 1,
        seg: 4,
      });
    },
  },
  /** the concrete cat: a lucky cat somebody cast, repainted every spring */
  cat: {
    label: 'Concrete cat',
    defaults: { size: [0.3, 0.42, 0.3], color: '#fff1d6', surf: 'cat' },
    options: { color: ['#fff1d6', 'color', 'Coat'] },
    build(it, out) {
      const k = it.size[1] / 0.42,
        s = out.surf,
        c = it.color,
        P = (v) => v.map((a) => a * k);
      out.lathe(
        [0, 0, 0],
        [
          [0, 0],
          [0.13, 0],
          [0.15, 0.05],
          [0.13, 0.17],
          [0.085, 0.235],
          [0, 0.25],
        ].map(P),
        { m: 'prop', c, seg: 14 },
      );
      out.ball(P([0, 0.3, 0.015]), 0.105 * k, { m: 'prop', c, seg: 14, rings: 9, p: s + '.head' });
      for (const q of [-1, 1]) {
        out.lathe(
          P([q * 0.062, 0.375, 0.01]),
          [
            [0.042, 0],
            [0, 0.07],
          ].map(P),
          { m: 'prop', c: q < 0 ? '#f2752c' : '#262a52', seg: 6, flat: 1, d: 1, as: 'cyl' },
        );
        out.ball(P([q * 0.065, 0.03, 0.12]), 0.04 * k, { m: 'prop', c, seg: 8, rings: 6, d: 1 });
        out.ball(P([q * 0.038, 0.31, 0.111]), 0.014 * k, { m: 'prop', c: '#262a52', seg: 6, rings: 4, s: null });
      }
      out.tube(
        [
          [0.12, 0.13, 0.05],
          [0.17, 0.25, 0.09],
          [0.15, 0.36, 0.1],
        ].map(P),
        0.032 * k,
        { m: 'prop', c, d: 1, seg: 7 },
      );
      out.ball(P([0.15, 0.375, 0.1]), 0.04 * k, { m: 'prop', c, seg: 8, rings: 6, d: 1 });
      out.ball(P([0, 0.285, 0.118]), 0.013 * k, { m: 'prop', c: '#e8447a', seg: 6, rings: 4, s: null });
      out.lathe(
        P([0, 0.215, 0.008]),
        [
          [0.094, 0],
          [0.1, 0.012],
          [0.094, 0.025],
        ].map(P),
        { m: 'prop', c: '#e2402f', seg: 12, s: null },
      );
      out.ball(P([0, 0.2, 0.105]), 0.022 * k, { m: 'metal', c: '#ffc24a', seg: 8, rings: 5, d: 1 });
    },
  },
  chair: {
    label: 'Plastic chair',
    defaults: { size: [0.5, 0.82, 0.5], color: '#fff1d6', surf: 'chair' },
    options: { color: ['#fff1d6', 'color', 'Colour'] },
    build(it, out) {
      const c = it.color,
        o = { m: 'prop', c };
      out.box([0, 0.42, 0], [0.46, 0.04, 0.44], o);
      out.box([0, 0.64, -0.23], [0.46, 0.4, 0.035], { ...o, pitch: -0.18 });
      for (const x of [-0.1, 0, 0.1])
        flat(
          out,
          [
            [x - 0.025, 0.55, -0.193],
            [x + 0.025, 0.55, -0.193],
            [x + 0.025, 0.74, -0.225],
            [x - 0.025, 0.74, -0.225],
          ],
          tone(c, -0.25),
        );
      for (const x of [-1, 1]) {
        for (const z of [-1, 1])
          out.rod([x * 0.24, 0, z * 0.22], [x * 0.2, 0.42, z * 0.18], 0.022, { ...o, d: 1, seg: 6 });
        out.box([x * 0.23, 0.6, -0.01], [0.05, 0.03, 0.42], { ...o, d: 1 });
        out.box([x * 0.23, 0.51, 0.17], [0.035, 0.17, 0.035], { ...o, d: 1 });
      }
    },
  },
  /** a low coupe from 1974: long bonnet, upright glass, black bumpers. Its nose is +z */
  car: {
    label: 'Coupe',
    defaults: { size: [1.68, 1.32, 4.1], color: '#f2553a', surf: 'car' },
    options: { color: ['#f2553a', 'color', 'Paint'], stripe: ['', 'color', 'Stripe'] },
    build(it, out) {
      const [w, h, l] = it.size,
        c = it.color,
        W = w / 2,
        L = l / 2,
        INK = '#241f45',
        wheels = [-0.3 * l, 0.31 * l],
        R = 0.31,
        arch = 0.385,
        v = [],
        ix = [],
        solid = (p) => {
          const e = v.length;
          v.push(...p);
          for (let i = 1; i < p.length - 1; i++) ix.push(e, e + i, e + i + 1);
        },
        face = (p, col, m = 'prop', o = {}) => (out.poly(p, { m, c: col, s: null, ...o }), solid(p)),
        both = (p, col, m, o) => (face(p, col, m, o), face(p.map(([x, y, z]) => [-x, y, z]).reverse(), col, m, o)),
        // the line over the top of the lower body, from the tail to the nose, and how far the sides pull in there
        TOP = [
          [-L, 0.76],
          [-L + 0.1, 0.86],
          [-0.55 * L, 0.9],
          [-0.3 * L, 0.9],
          [0.24 * L, 0.88],
          [0.6 * L, 0.83],
          [L - 0.1, 0.76],
          [L, 0.7],
        ],
        yTop = (z) => {
          for (let i = 0; i < TOP.length - 1; i++)
            if (z <= TOP[i + 1][0] + 1e-6)
              return TOP[i][1] + ((TOP[i + 1][1] - TOP[i][1]) * (z - TOP[i][0])) / (TOP[i + 1][0] - TOP[i][0]);
          return TOP.at(-1)[1];
        },
        wide = (z) => 1 - 0.09 * exact.sq(max(0, (Math.abs(z) - L + 0.5) / 0.5)),
        yLow = (z) => {
          for (const q of wheels)
            if (Math.abs(z - q) < arch - 1e-6) return max(0.22, R + Math.sqrt(arch * arch - exact.sq(z - q)));
          return 0.22;
        },
        Z = [
          ...new Set(
            [
              ...TOP.map((q) => q[0]),
              0,
              ...wheels.flatMap((q) => [-1, -0.92, -0.7, -0.38, 0, 0.38, 0.7, 0.92, 1].map((k) => q + k * arch)),
            ].map((q) => +q.toFixed(4)),
          ),
        ].sort((x, y) => x - y),
        side = (z) => {
          const t = yTop(z),
            k = wide(z) * W,
            e = min(0.6, t - 0.1);
          return [
            [k * 0.955, yLow(z), z],
            [k, max(yLow(z), e), z],
            [k * 0.975, max(yLow(z), t - 0.055), z],
            [k * 0.92, t, z],
          ];
        };
      for (let i = 0; i < Z.length - 1; i++) {
        const z0 = Z[i],
          z1 = Z[i + 1],
          // a wheel arch starts with a step, so look a hair inside the piece
          A = side(z0 + 1e-4).map(([x, y]) => [x, y, z0]),
          B = side(z1 - 1e-4).map(([x, y]) => [x, y, z1]);
        both([A[0], A[1], B[1], B[0]], c);
        both([A[1], A[2], B[2], B[1]], tone(c, 0.14));
        both([A[2], A[3], B[3], B[2]], tone(c, 0.5));
        // bonnet and boot, a little higher in the middle
        const m = (p) => [0, p[1] + 0.025, p[2]];
        both([A[3], m(A[3]), m(B[3]), B[3]], tone(c, 0.1));
        // the lip of the arch, and the dark behind the wheel
        if (yLow((z0 + z1) / 2) > 0.23)
          both(
            [
              [A[0][0], A[0][1], z0],
              [A[0][0], B[0][1], z1],
              [W * 0.66, B[0][1], z1],
              [W * 0.66, A[0][1], z0],
            ],
            INK,
          );
        else
          both(
            [
              [W * 0.66, 0.22, z0],
              [A[0][0], 0.22, z0],
              [B[0][0], 0.22, z1],
              [W * 0.66, 0.22, z1],
            ],
            INK,
          );
      }
      for (const q of wheels)
        both(
          [
            [W * 0.68, 0.2, q - arch],
            [W * 0.68, 0.2, q + arch],
            [W * 0.68, 0.72, q + arch],
            [W * 0.68, 0.72, q - arch],
          ].reverse(),
          '#17142f',
        );
      // the little step where an arch meets the sill
      for (const q of wheels)
        for (const k of [-1, 1]) {
          const z = q + k * arch,
            p = [
              [W * 0.66, 0.22, z],
              [W * 0.956, 0.22, z],
              [W * 0.968, 0.32, z],
              [W * 0.66, 0.32, z],
            ];
          both(k < 0 ? p : p.reverse(), INK);
        }
      face(
        [
          [-W * 0.68, 0.22, -L],
          [-W * 0.68, 0.22, L],
          [W * 0.68, 0.22, L],
          [W * 0.68, 0.22, -L],
        ].reverse(),
        INK,
      );
      for (const q of [1, -1]) {
        const E = side(q * L).map(([x, y]) => [x, y, q * L]),
          f = [...E, [0, E[3][1] + 0.025, q * L], ...[...E].reverse().map(([x, y, z]) => [-x, y, z])];
        face(q > 0 ? f : f.reverse(), tone(c, -0.08));
      }
      // the glass house: foot of the glass, and the roof
      const G = {
          z0: -0.84 * L,
          z1: 0.26 * L,
          r0: -0.36 * L,
          r1: 0.0,
          x: W * 0.9,
          t: W * 0.71,
          y0: 0.885,
          y1: h - 0.045,
        },
        at = (u, k) => [
          G.x + (G.t - G.x) * k,
          G.y0 + (G.y1 - G.y0) * k,
          (G.z0 + (G.r0 - G.z0) * k) * (1 - u) + (G.z1 + (G.r1 - G.z1) * k) * u,
        ];
      both([at(0, 0), at(0, 1), at(1, 1), at(1, 0)], c);
      const pane = (a, b, k0, k1, col, o) =>
        both(
          [at(a, k0), at(a + 0.012, k1), at(b - 0.012, k1), at(b, k0)].map(([x, y, z]) => [x + 0.006, y, z]),
          col,
          'glass',
          o,
        );
      both(
        [at(0.25, 0.2), at(0.15, 0.62), at(0.13, 0.86), at(0.43, 0.88), at(0.47, 0.1), at(0.36, 0.1)].map(
          ([x, y, z]) => [x + 0.006, y, z],
        ),
        '#2b2f5c',
        'glass',
      );
      pane(0.505, 0.945, 0.08, 0.88, '#2b2f5c');
      const shine = (a, b) =>
        [1, -1].forEach((q) => {
          const p = [at(a, 0.08), at(b, 0.88), at(b + 0.07, 0.88), at(a + 0.07, 0.08)].map(([x, y, z]) => [
            (x + 0.012) * q,
            y,
            z,
          ]);
          out.poly(q > 0 ? p : p.reverse(), { m: 'mark', c: '#6f86c0', s: null });
        });
      shine(0.62, 0.74), shine(0.27, 0.27);
      for (const [q, za, zb] of [
        [1, G.z1, G.r1],
        [-1, G.z0, G.r0],
      ]) {
        const p = (x, k, o = 0) => [
            (G.x + (G.t - G.x) * k) * x,
            G.y0 + (G.y1 - G.y0) * k + o,
            za + (zb - za) * k + q * o,
          ],
          f = (l0, col, m = 'prop') => face(q > 0 ? l0 : [...l0].reverse(), col, m);
        f([p(-1, 0), p(1, 0), p(1, 1), p(-1, 1)], c);
        f([p(-0.92, 0.09, 0.006), p(0.92, 0.09, 0.006), p(0.9, 0.9, 0.006), p(-0.9, 0.9, 0.006)], '#2b2f5c', 'glass');
        const g = [p(-0.55, 0.09, 0.011), p(-0.3, 0.09, 0.011), p(0.2, 0.9, 0.011), p(-0.05, 0.9, 0.011)];
        out.poly(q > 0 ? g : g.reverse(), { m: 'mark', c: '#6f86c0', s: null });
      }
      // the roof: a flat crown with soft edges
      const e0 = [G.t, G.y1],
        c0 = [G.t - 0.09, h];
      both(
        [
          [e0[0], e0[1], G.r0],
          [c0[0], c0[1], G.r0 + 0.07],
          [c0[0], c0[1], G.r1 - 0.07],
          [e0[0], e0[1], G.r1],
        ],
        tone(c, 0.5),
      );
      face(
        [
          [-e0[0], e0[1], G.r1],
          [e0[0], e0[1], G.r1],
          [c0[0], h, G.r1 - 0.07],
          [-c0[0], h, G.r1 - 0.07],
        ],
        tone(c, 0.5),
      );
      face(
        [
          [e0[0], e0[1], G.r0],
          [-e0[0], e0[1], G.r0],
          [-c0[0], h, G.r0 + 0.07],
          [c0[0], h, G.r0 + 0.07],
        ],
        tone(c, 0.2),
      );
      face(
        [
          [-c0[0], h, G.r1 - 0.07],
          [c0[0], h, G.r1 - 0.07],
          [c0[0], h, G.r0 + 0.07],
          [-c0[0], h, G.r0 + 0.07],
        ],
        tone(c, 0.16),
      );
      out.skin(v, ix, {});
      // doors: one thin dark line each side, a handle, a strip of rubber
      const line = (a, b, y0, y1, col, dx = 0.004) =>
        [1, -1].forEach((q) => {
          const p = [
            [W + dx, y0, a],
            [W + dx, y0, b],
            [W + dx, y1, b],
            [W + dx, y1, a],
          ].map(([x, y, z]) => [x * q, y, z]);
          out.poly(q > 0 ? p.reverse() : p, { m: 'mark', c: col, s: null });
        });
      for (const z of [-0.25 * L, 0.256 * L])
        for (const [i, j] of [
          [0, 1],
          [1, 2],
        ])
          for (const q of [1, -1]) {
            const A = side(z)[i],
              B = side(z)[j],
              p = [
                [A[0], max(0.27, A[1]), z - 0.006],
                [B[0], B[1], z - 0.006],
                [B[0], B[1], z + 0.006],
                [A[0], max(0.27, A[1]), z + 0.006],
              ].map(([x, y, k]) => [(x + 0.003) * q, y, k]);
            out.poly(q > 0 ? p.reverse() : p, { m: 'mark', c: tone(c, -0.45), s: null });
          }
      // the dark it stands in
      out.poly(
        [
          [-W * 1.04, 0.006, L * 1.02],
          [W * 1.04, 0.006, L * 1.02],
          [W * 1.06, 0.006, -L * 1.02],
          [-W * 1.06, 0.006, -L * 1.02],
        ],
        { m: 'mark', c: '#2a2140', s: null },
      );
      line(-0.2 * L, -0.11 * L, 0.7, 0.735, '#fff1d6', 0.002);
      if (it.stripe) line(-0.98 * L * 0.5, 0.46 * L, 0.42, 0.5, it.stripe, 0.002);
      // the face: a dark grille from lamp to lamp, four round lamps, a plate
      const pic = (x0, x1, y0, y1, z, col, m = 'mark') => {
        const p = [
          [x0, y0, z],
          [x1, y0, z],
          [x1, y1, z],
          [x0, y1, z],
        ];
        out.poly(z > 0 ? p : p.reverse(), { m, c: col, s: null });
      };
      pic(-W * 0.84, W * 0.84, 0.46, 0.665, L + 0.004, INK);
      for (let i = 0; i < 3; i++) pic(-W * 0.4, W * 0.4, 0.5 + i * 0.05, 0.512 + i * 0.05, L + 0.007, '#6a6a9c');
      for (const q of [-1, 1])
        for (const [x, r] of [
          [0.7, 0.082],
          [0.49, 0.07],
        ])
          out.in(q * W * x, 0.563, L, 0, (k) =>
            k.lathe(
              [0, 0, 0],
              [
                [r, 0, '#fff1d6'],
                [r, 0.03, '#fff1d6'],
                [r * 0.8, 0.034, '#bfe3ea'],
                [0, 0.045, '#fff8e6'],
              ],
              { m: 'metal', tilt: [0, PI / 2, 0], seg: 12, d: 1, as: 'none' },
            ),
          );
      for (const q of [-1, 1]) {
        pic(q * W * 0.72 - 0.15, q * W * 0.72 + 0.15, 0.52, 0.65, -L - 0.004, '#8f2438');
        pic(q * W * 0.6 - 0.05, q * W * 0.6 + 0.05, 0.52, 0.65, -L - 0.007, '#ffb04a');
        out.box([0, 0.385, q * (L + 0.045)], [w * 0.95, 0.13, 0.11], { m: 'metal', c: INK, d: 1 });
        out.box([0, 0.415, q * (L + 0.045)], [w * 0.952, 0.025, 0.114], { m: 'metal', c: '#cfd3ee', s: null });
        for (const x of [-1, 1])
          out.box([x * W * 0.955, 0.385, q * (L - 0.14)], [0.07, 0.13, 0.36], { m: 'metal', c: INK, d: 1 });
        pic(-0.2, 0.2, 0.33, 0.44, q * (L + 0.108), '#fff1d6');
        pic(-0.15, 0.15, 0.365, 0.405, q * (L + 0.112), '#3f4bd1');
      }
      for (const z of wheels)
        for (const x of [-1, 1]) {
          out.rod([x * W * 0.7, R, z], [x * W * 0.965, R, z], R, { m: 'prop', c: '#2a2342', seg: 16, d: 1 });
          out.in(x * W * 0.965, R, z, (x * PI) / 2, (k) =>
            k.lathe(
              [0, 0, 0],
              [
                [R * 0.66, 0.002, '#e9dcd2'],
                [R * 0.58, 0.012, '#e9dcd2'],
                [R * 0.5, -0.0, '#5a4c74'],
                [R * 0.24, 0.004, '#5a4c74'],
                [R * 0.22, 0.02, '#fff1d6'],
                [0, 0.026, '#fff1d6'],
              ],
              { m: 'metal', tilt: [0, PI / 2, 0], seg: 14, as: 'none' },
            ),
          );
        }
      for (const x of [-1, 1])
        out.box([x * (W + 0.03), 0.96, 0.2 * L], [0.13, 0.1, 0.07], { m: 'prop', c: tone(c, -0.1), d: 1 });
    },
  },
  /** a ship's ventilator: throw a ball in the horn, it rattles down and rolls out at the bottom */
  cowl: {
    label: "Ship's ventilator",
    defaults: { size: [1.2, 1.75, 1], color: '#fff3dc', inside: '#ff5a2e', surf: 'cowl' },
    options: { color: ['#fff1d6', 'color', 'Outside'], inside: ['#e2402f', 'color', 'Inside'] },
    build(it, out) {
      const k = it.size[1] / 1.75,
        P = [
          [0, 1.5, 0.66],
          [0, 1.5, 0.56],
          [0, 1.5, 0.36],
          [0, 1.47, 0.16],
          [0, 1.36, 0.02],
          [0, 1.16, -0.03],
          [0, 0.62, -0.03],
          [0, 0.42, 0.02],
          [0, 0.29, 0.16],
          [0, 0.235, 0.34],
          [0, 0.22, 0.46],
        ].map((p) => p.map((v) => v * k)),
        R = [0.5, 0.45, 0.36, 0.28, 0.24, 0.215, 0.205, 0.205, 0.2, 0.2, 0.21].map((v) => v * k),
        w = it.color,
        b = '#27466b';
      out.hose(P, R, {
        m: 'prop',
        c: w,
        back: it.inside,
        cs: [w, w, w, w, w, w, b, b, b, b, b],
        ref: [1, 0, 0],
        seg: 16,
      });
      out.in(0, 1.5 * k, 0.66 * k, 0, (q) =>
        q.lathe(
          [0, 0, 0],
          [
            [0.485 * k, 0],
            [0.53 * k, 0],
            [0.53 * k, 0.05 * k],
            [0.485 * k, 0.05 * k],
            [0.485 * k, 0],
          ],
          { m: 'prop', c: it.inside, tilt: [0, PI / 2, 0], seg: 18, as: 'skin', d: 1 },
        ),
      );
      out.lathe(
        [0, 0.66 * k, -0.03 * k],
        [
          [0.21, 0],
          [0.26, 0],
          [0.26, 0.06],
          [0.21, 0.06],
        ].map((v) => v.map((e) => e * k)),
        { m: 'prop', c: '#ffc24a', seg: 16, d: 1 },
      );
      out.box([0, 0.015, -0.03 * k], [0.62 * k, 0.03, 0.5 * k], { m: 'prop', c: b, d: 1 });
      for (const x of [-1, 1])
        out.box([x * 0.235 * k, 0.24 * k, -0.02 * k], [0.05 * k, 0.48 * k, 0.24 * k], { m: 'prop', c: b, d: 1 });
    },
  },
  /** a bronze ship's propeller on a stone foot: five faces, five answers */
  propeller: {
    label: 'Propeller',
    defaults: { size: [2, 2.1, 0.6], color: '#ffb52e', surf: 'propeller', n: 5 },
    options: { color: ['#ffb52e', 'color', 'Bronze'], n: [5, 3, 7, 'Blades'] },
    build(it, out) {
      const [w, h] = it.size,
        R = w / 2,
        cy = h - R,
        z = 0.12,
        c = it.color;
      out.prism(
        [
          [-0.5, 0],
          [0.5, 0],
          [0.34, cy - 0.12],
          [-0.34, cy - 0.12],
        ],
        -0.34,
        0.0,
        { c: '#cdb79c' },
      );
      out.box([0, 0.09, -0.12], [1.3, 0.18, 0.78], { c: '#b9a088', cap: '#d9c3a2' });
      out.picture('s_helice', -0.26, 0.34, 0.006, 0.52, 0.34);
      out.rod([0, cy, -0.3], [0, cy, z + 0.16], 0.17, { m: 'prop', c: tone(c, -0.15), seg: 14 });
      out.in(0, cy, z + 0.16, 0, (q) =>
        q.lathe(
          [0, 0, 0],
          [
            [0.17, 0],
            [0.13, 0.09],
            [0, 0.14],
          ],
          { m: 'prop', c: tone(c, 0.2), tilt: [0, PI / 2, 0], seg: 14, as: 'skin' },
        ),
      );
      for (let i = 0; i < it.n; i++) {
        const a = (i / it.n) * TAU + PI / 2,
          at = (r, t, d) => [cos(a) * r - sin(a) * t, cy + sin(a) * r + cos(a) * t, z + d],
          S = [
            [0.14, 0.1, 0.1],
            [0.36, 0.25, 0.13],
            [0.62, 0.34, 0.12],
            [0.86, 0.27, 0.08],
            [1, 0.04, 0.04],
          ].map(([r, t, d]) => [at(r * R, -t * R * 0.86, d), at(r * R, 0.04 * R, 0.015), at(r * R, t * R, -d)]);
        for (let j = 0; j < 4; j++)
          for (const k of [0, 1]) {
            const p = [S[j][k], S[j + 1][k], S[j + 1][k + 1], S[j][k + 1]];
            out.poly(p, { m: 'prop', c: k ? c : tone(c, 0.22), two: 1, back: tone(c, -0.3) });
          }
      }
    },
  },
  /** a fishing boat. flip: upside down on trestles, to be painted */
  boat: {
    label: 'Boat',
    defaults: {
      size: [1.7, 0.7, 4.6],
      color: '#ffc24a',
      band: '#e2402f',
      low: '#2c6fb0',
      inside: '#8fe3cf',
      surf: 'boat',
    },
    options: {
      color: ['#ffc24a', 'color', 'Hull'],
      band: ['#e2402f', 'color', 'Top plank'],
      low: ['#2c6fb0', 'color', 'Below the water'],
      flip: [0, 0, 1, 'Upside down'],
    },
    build(it, out) {
      const [w, h, l] = it.size,
        o = { color: it.color, band: it.band, low: it.low, inside: it.inside, rail: it.rail || '#fff1d6' };
      if (it.flip) {
        // the same hull, mirrored top to bottom, resting on two trestles
        const lift = it.lift ?? 0.32,
          P = out.P.bind(out),
          N = out.N.bind(out);
        out.P = (x, y, z) => P(-x, lift + h * 1.12 - y, z);
        out.N = (x, y, z) => N(-x, -y, z);
        hull(out, l, w, h, o);
        delete out.P;
        delete out.N;
        if (lift > 0.1)
          for (const z of [-l * 0.3, l * 0.22]) {
            out.box([0, lift - 0.02, z], [w * 0.95, 0.09, 0.12], { m: 'prop', c: '#a9714a', s: 'misc', d: 1 });
            for (const x of [-1, 1])
              out.rod([x * w * 0.42, 0, z + 0.14], [x * w * 0.34, lift, z], 0.035, {
                m: 'prop',
                c: '#8f6350',
                s: 'misc',
                d: 1,
              }),
                out.rod([x * w * 0.42, 0, z - 0.14], [x * w * 0.34, lift, z], 0.035, {
                  m: 'prop',
                  c: '#8f6350',
                  s: 'misc',
                  d: 1,
                });
          }
        return;
      }
      hull(out, l, w, h, o);
      out.box([0, h * 0.3, -l * 0.03], [w * 0.62, 0.05, l * 0.72], { m: 'prop', c: tone(it.inside, -0.25), d: 1 });
      for (const [z, k] of [
        [-l * 0.3, 0.86],
        [-l * 0.02, 0.96],
        [l * 0.24, 0.72],
      ])
        out.box([0, h * 0.72, z], [w * k, 0.05, 0.26], { m: 'prop', c: '#c4703e', d: 1 });
      if (it.engine !== 0) {
        out.box([0, h * 1.02, -l / 2 - 0.12], [0.24, 0.34, 0.3], { m: 'prop', c: '#262a52', d: 1 });
        out.box([0, h * 0.45, -l / 2 - 0.12], [0.09, 0.9, 0.12], { m: 'metal', c: '#8a93b5', d: 1 });
      }
      if (it.net)
        for (let i = 0; i < 4; i++)
          out.leaves([(i % 2) * 0.24 - 0.12, h * 0.5 + 0.1, -l * 0.16 + i * 0.12], 0.24, {
            m: 'cloth',
            c: '#f2752c',
            top: '#ffab5a',
            tufts: 4,
            d: 1,
            seed: i,
          });
    },
  },
  bollard: {
    label: 'Bollard',
    defaults: { size: [0.44, 0.6, 0.44], color: '#f2552c', surf: 'misc' },
    options: { color: ['#f2552c', 'color', 'Colour'] },
    build(it, out) {
      const k = it.size[1] / 0.6;
      out.lathe(
        [0, 0, 0],
        [
          [0.22, 0],
          [0.22, 0.06],
          [0.14, 0.12],
          [0.14, 0.38],
          [0.23, 0.46],
          [0.23, 0.55],
          [0.12, 0.6],
          [0, 0.6],
        ].map((v) => v.map((e) => e * k)),
        { m: 'metal', c: it.color, seg: 12, d: 1 },
      );
    },
  },
  container: {
    label: 'Container',
    defaults: { size: [2.44, 2.6, 6.06], color: '#d8432f', surf: 'misc' },
    options: { color: ['#d8432f', 'color', 'Colour'] },
    build(it, out) {
      const [w, h, l] = it.size,
        c = it.color,
        W = { m: 'metal', c, pitch: 0.36, deep: 0.05, s: null };
      out.box([0, h / 2, 0], [w - 0.1, h - 0.04, l - 0.1], { m: 'metal', c: tone(c, -0.1), s: null, skip: 'XxZz' });
      out.hardBox([0, h / 2, 0], [w - 0.03, h - 0.01, l - 0.03], {});
      out.waves([-w / 2 + 0.06, 0.12, l / 2 - 0.05], [w - 0.12, 0, 0], [0, h - 0.24, 0], W);
      out.waves([w / 2 - 0.06, 0.12, -l / 2 + 0.05], [-w + 0.12, 0, 0], [0, h - 0.24, 0], W);
      out.waves([w / 2 - 0.05, 0.12, l / 2 - 0.06], [0, 0, -l + 0.12], [0, h - 0.24, 0], W);
      out.waves([-w / 2 + 0.05, 0.12, -l / 2 + 0.06], [0, 0, l - 0.12], [0, h - 0.24, 0], W);
      const f = { m: 'metal', c: tone(c, 0.14), s: null };
      for (const x of [-1, 1]) {
        for (const z of [-1, 1]) out.box([x * (w / 2 - 0.05), h / 2, z * (l / 2 - 0.05)], [0.1, h, 0.1], f);
        for (const y of [0.07, h - 0.07]) out.box([x * (w / 2 - 0.05), y, 0], [0.1, 0.13, l], f);
      }
      for (const z of [-1, 1]) for (const y of [0.07, h - 0.07]) out.box([0, y, z * (l / 2 - 0.05)], [w, 0.13, 0.1], f);
      if (it.pic) out.in(w / 2 + 0.012, 0, 0, PI / 2, (q) => q.picture(it.pic, -1.6, h * 0.28, 0, 3.2, 1.2));
      if (it.pic) out.in(-w / 2 - 0.012, 0, 0, -PI / 2, (q) => q.picture(it.pic, -1.6, h * 0.28, 0, 3.2, 1.2));
    },
  },
  /** a lifebuoy, facing +z */
  buoy: {
    label: 'Lifebuoy',
    defaults: { size: [0.7, 0.7, 0.12], surf: 'misc' },
    options: {},
    build(it, out) {
      const R = it.size[0] / 2 - 0.06,
        n = 16;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          b = ((i + 1.04) / n) * TAU;
        out.rod([cos(a) * R, sin(a) * R, 0.06], [cos(b) * R, sin(b) * R, 0.06], 0.06, {
          m: 'prop',
          c: i % 4 < 2 ? '#f2552c' : '#fff1d6',
          seg: 8,
          open: 1,
          d: 1,
        });
      }
    },
  },
  /** a tyre swing, a kite, a paper lantern... small bright shapes. shape: lantern | kite | paper */
  lantern: {
    label: 'Lantern',
    defaults: { size: [0.4, 0.44, 0.4], color: '#f2552c', surf: 'misc' },
    options: { color: ['#f2552c', 'color', 'Colour'] },
    build(it, out) {
      const r = it.size[0] / 2,
        h = it.size[1];
      out.lathe(
        [0, -h, 0],
        [
          [r * 0.45, 0, '#2b2547'],
          [r * 0.5, 0.03, it.color],
          [r, h * 0.3, tone(it.color, 0.12)],
          [r, h * 0.65, it.color],
          [r * 0.5, h - 0.03, '#2b2547'],
          [r * 0.45, h],
          [0, h],
        ],
        { m: 'glow', seg: 10, d: 1 },
      );
    },
  },
  /** a corner of roof furniture: water tank on legs */
  tank: {
    label: 'Water tank',
    defaults: { size: [1.3, 2.1, 1.3], color: '#35b0a2', surf: 'misc' },
    options: { color: ['#35b0a2', 'color', 'Colour'] },
    build(it, out) {
      const r = it.size[0] / 2,
        h = it.size[1],
        l = it.leg ?? 0.7;
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          out.box([x * r * 0.62, l / 2, z * r * 0.62], [0.09, l, 0.09], { m: 'prop', c: '#8f6350', d: 1 });
      out.box([0, l + 0.03, 0], [r * 1.9, 0.08, r * 1.9], { m: 'prop', c: '#a9785a', d: 1 });
      out.lathe(
        [0, l + 0.07, 0],
        [
          [r * 0.94, 0],
          [r * 0.94, (h - l) * 0.33, tone(it.color, 0.2)],
          [r * 0.94, (h - l) * 0.4],
          [r * 0.94, (h - l) * 0.72],
          [0.12, h - l - 0.1, tone(it.color, 0.15)],
          [0, h - l - 0.1],
        ],
        { m: 'prop', c: it.color, seg: 14 },
      );
    },
  },
  antenna: {
    label: 'Antenna',
    defaults: { size: [0.9, 2, 0.4], surf: 'misc' },
    options: {},
    build(it, out) {
      const h = it.size[1],
        o = { m: 'metal', c: '#4a3b62', d: 1, seg: 5 };
      out.rod([0, 0, 0], [0, h, 0], 0.02, o);
      out.rod([-0.45, h - 0.12, 0], [0.45, h - 0.12, 0], 0.013, o);
      for (let i = 0; i < 6; i++)
        out.rod(
          [-0.42 + i * 0.165, h - 0.12, -0.26 + i * 0.03],
          [-0.42 + i * 0.165, h - 0.12, 0.26 - i * 0.03],
          0.009,
          o,
        );
    },
  },
};
