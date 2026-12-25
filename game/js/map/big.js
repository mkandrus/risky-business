// Pieces that only the full-size Valparaíso needs.
//   raw: what assets-src/bigtown.mjs could not turn into a proper piece yet: plain shapes at the exact place, in our paint. A list to work off
import { arc } from './houses.js';
import { dice, tone } from './shape.js';
import * as exact from '../sim/dmath.js'; // the same to the last bit in every browser
const { PI, abs, round } = Math,
  { cos, sin } = exact;
export const BIG = {
  raw: {
    label: 'Plain shapes',
    defaults: { size: [1, 1, 1], list: [] },
    options: {},
    build(it, out) {
      const o = (c, m) => ({ c, m: m || 'prop', s: null });
      for (const [k, c, m, ...a] of it.list) {
        if (k === 'box') out.box(a[0], a[1], { ...o(c, m), yaw: a[2] || 0, pitch: a[3] || 0 });
        else if (k === 'poly') out.poly(a[0], { ...o(c, m), two: 1 });
        else if (k === 'rod') out.rod(a[0], a[1], a[2], { ...o(c, m), seg: a[2] > 0.1 ? 14 : 6 });
        else if (k === 'tube') out.tube(a[0], a[1], { ...o(c, m), seg: 7 });
        else if (k === 'cyl')
          out.lathe(
            [a[0][0], a[0][1] - a[2] / 2, a[0][2]],
            [
              [0, 0],
              [a[1], 0],
              [a[3] ?? a[1], a[2]],
              [0, a[2]],
            ],
            { ...o(c, m), seg: a[1] > 0.3 ? 20 : 12 },
          );
        else if (k === 'lathe') out.lathe(a[0], [[0, a[1][0][1]], ...a[1]], { ...o(c, m), seg: 16 });
        else if (k === 'ball') out.ball(a[0], a[1], { ...o(c, m), stripes: a[2] || undefined });
        else if (k === 'egg') {
          const [p, [rx, ry, rz], yaw = 0] = a,
            n = 10,
            j = 6,
            P = (u, v) => {
              const t = (u / n) * PI * 2,
                e = (v / j) * PI,
                x = sin(e) * sin(t) * rx,
                z = sin(e) * cos(t) * rz;
              return [p[0] + x * cos(yaw) + z * sin(yaw), p[1] + cos(e) * ry, p[2] - x * sin(yaw) + z * cos(yaw)];
            };
          for (let u = 0; u < n; u++)
            for (let v = 0; v < j; v++)
              out.poly(
                v ? [P(u, v), P(u, v + 1), P(u + 1, v + 1), P(u + 1, v)] : [P(u, 0), P(u, 1), P(u + 1, 1)],
                o(c, m),
              );
        }
      }
    },
  },
  /** the little chapel at the top of the painted stairs, squeezed in between two tall houses. at: the foot of its front, in the middle */
  capilla: {
    label: 'Little chapel',
    defaults: { size: [2.4, 6.6, 1.5], color: '#f0dcc0', trim: '#e9a13c', door: '#2f8f86', surf: 'misc' },
    options: { color: ['#f0dcc0', 'color', 'Walls'], trim: ['#e9a13c', 'color', 'Mouldings'] },
    build(it, out) {
      const w = it.size[0],
        c = it.color,
        t = it.trim,
        H = 4.6;
      out.span([-w / 2, 0, -1.5], [w / 2, H, 0], { c, skip: 'yzxX' });
      out.span([-1.35, H, -0.15], [1.35, H + 0.22, 0.45], { c: t, cap: tone(t, 0.25) });
      // the belfry: two posts, a beam, a small gable with a ball on it
      for (const x of [-0.7, 0.7]) out.box([x, H + 1.1, 0.1], [0.34, 1.8, 0.5], { c });
      out.box([0, H + 1.8, 0.1], [2, 0.24, 0.62], { c: t, cap: tone(t, 0.25) });
      out.prism(
        [
          [-0.86, H + 1.92],
          [0.86, H + 1.92],
          [0, H + 2.42],
        ],
        -0.1,
        0.3,
        { c, d: 1 },
      );
      out.ball([0, H + 2.52, 0.1], 0.13, { c: t, d: 1, seg: 12, rings: 7 });
      // the step, the door in two halves and the window like a fan over it
      out.drum([0, 0, 0.12], 0.8, 0.085, { c: '#d9bd97', m: 'ground', d: 1, seg: 18 });
      out.span([-0.65, 0, 0], [0.65, 2.3, 0.07], { c: it.door, m: 'prop', d: 1, skip: 'z' });
      for (const q of [-1, 1]) {
        for (const [y, h] of [
          [0.3, 0.78],
          [1.24, 0.86],
        ])
          out.span([q > 0 ? 0.1 : -0.56, y, 0], [q > 0 ? 0.56 : -0.1, y + h, 0.09], {
            c: tone(it.door, 0.22),
            m: 'prop',
            s: null,
            skip: 'z',
          });
        out.span([q > 0 ? 0.65 : -0.83, 0, 0], [q > 0 ? 0.83 : -0.65, 2.3, 0.15], { c: t, d: 1, skip: 'z' });
        out.ball([q * 0.06, 1.12, 0.11], 0.035, { c: '#ffd56b', m: 'metal', s: null, seg: 8, rings: 5 });
      }
      const A = arc(0, 2.3, 0.62, 0, PI, 8),
        B = arc(0, 2.3, 0.84, 0, PI, 8),
        S = ['#f2552c', '#ffc24a', '#35b0a2', '#3f6fc4'];
      for (let i = 0; i < 8; i++) {
        out.poly(
          [
            [0, 2.3, 0.05],
            [...A[i], 0.05],
            [...A[i + 1], 0.05],
          ],
          { c: S[i % 4], m: 'glass', s: null },
        );
        out.prism([A[i], B[i], B[i + 1], A[i + 1]], 0, 0.13, { c: i % 2 ? t : tone(t, 0.3), s: null });
      }
      out.hardBox([0, 2.72, 0.06], [1.6, 0.84, 0.12], { d: 1 });
      out.box([0, H - 0.75, 0.04], [0.09, 0.6, 0.08], { c: t, s: null });
      out.box([0, H - 0.65, 0.04], [0.36, 0.09, 0.08], { c: t, s: null });
    },
  },
  /** a garden in a stone frame. at: the middle of its front edge, on top. size: width, how high its walls are, depth */
  bed: {
    label: 'Garden bed',
    defaults: { size: [2.4, 4, 3], color: '#c2a583', surf: 'garden' },
    options: { color: ['#c2a583', 'color', 'Stone'] },
    build(it, out) {
      const [w, h, d] = it.size,
        c = it.color,
        r = dice(it.at[0] + it.at[2] * 3);
      out.span([-w / 2, -h, -d], [w / 2, 0.01, 0], { c, cap: '#6d6a3c', skip: 'y' });
      const lip = { c: tone(c, 0.35), cap: tone(c, 0.5), d: 1, skip: 'y' };
      out.span([-w / 2 - 0.02, -0.02, -0.16], [w / 2 + 0.02, 0.08, 0.02], lip);
      out.span([-w / 2 - 0.02, -0.02, -d - 0.02], [w / 2 + 0.02, 0.08, -d + 0.16], lip);
      out.span([-w / 2 - 0.02, -0.02, -d + 0.16], [-w / 2 + 0.16, 0.08, -0.16], lip);
      out.span([w / 2 - 0.16, -0.02, -d + 0.16], [w / 2 + 0.02, 0.08, -0.16], lip);
      // a few of its stones, painted
      const stone = (P) => {
        const a = r.in(0.35, 0.8),
          b = r.in(0.2, 0.36),
          u = r(),
          y = -r.in(0.35, Math.min(h, 3) - 0.1);
        out.poly(P(u, a, y, b), { m: 'mark', c: tone(c, r() < 0.5 ? -0.16 : 0.2), s: null });
      };
      for (let i = 0; i < w * 2; i++)
        stone((u, a, y, b) => {
          const x = -w / 2 + a / 2 + 0.1 + u * (w - a - 0.2);
          return [
            [x - a / 2, y, 0.004],
            [x + a / 2, y + 0.03, 0.004],
            [x + a * 0.44, y + b, 0.004],
            [x - a * 0.4, y + b * 0.92, 0.004],
          ];
        });
      for (const q of [-1, 1])
        for (let i = 0; i < d * 2; i++)
          stone((u, a, y, b) => {
            const z = -a / 2 - 0.1 - u * (d - a - 0.2),
              x = q * (w / 2 + 0.004);
            return [
              [x, y, z + (q * a) / 2],
              [x, y + 0.03, z - (q * a) / 2],
              [x, y + b, z - q * a * 0.42],
              [x, y + b * 0.92, z + q * a * 0.4],
            ];
          });
    },
  },
  agave: {
    label: 'Agave',
    defaults: { size: [1, 0.6, 1], color: '#6fae8c', surf: 'plant' },
    options: { color: ['#6fae8c', 'color', 'Leaves'] },
    build(it, out) {
      const [w, h] = it.size,
        c = it.color;
      for (let i = 0; i < 15; i++) {
        const a = i * 2.4 + it.at[2],
          k = i / 15,
          l = (w / 2) * (1 - k * 0.55),
          y = h * (0.3 + k * 0.85),
          u = [sin(a), cos(a)],
          b = 0.09 * w,
          M = [u[0] * l * 0.5, y * 0.75, u[1] * l * 0.5],
          v = [u[1] * b, -u[0] * b],
          tip = [u[0] * l, y, u[1] * l],
          col = i % 2 ? c : tone(c, -0.2),
          o = { m: 'leaf', c: col, two: 1, d: 1, back: tone(c, -0.45) };
        out.poly(
          [
            [v[0] * 0.8, 0, v[1] * 0.8],
            [M[0] + v[0], M[1], M[2] + v[1]],
            [M[0] - v[0], M[1], M[2] - v[1]],
            [-v[0] * 0.8, 0, -v[1] * 0.8],
          ],
          o,
        );
        out.poly([[M[0] + v[0], M[1], M[2] + v[1]], tip, [M[0] - v[0], M[1], M[2] - v[1]]], {
          ...o,
          c: tone(col, 0.2),
        });
      }
    },
  },
  /** a fence of wire on a low wall, with bushes and flowers climbing over it. It faces z */
  mesh: {
    label: 'Wire fence',
    defaults: { size: [8, 3, 0.2], bed: 0.7, color: '#4fa39c', wall: '#e8d2b4', cap: '#c23a4e', surf: 'fence' },
    options: { color: ['#4fa39c', 'color', 'Wire'], wall: ['#e8d2b4', 'color', 'Wall'] },
    build(it, out) {
      const [w, h, d] = it.size,
        b = it.bed,
        c = it.color,
        T = { m: 'thin', c, s: null },
        y0 = b + 0.03,
        y1 = h - 0.05,
        H = y1 - y0,
        g = 0.36;
      out.span([-w / 2, 0, -d / 2], [w / 2, b, d / 2], { c: it.wall, skip: 'y' });
      out.span([-w / 2, b - 0.1, -d / 2 - 0.025], [w / 2, b + 0.02, d / 2 + 0.025], {
        c: it.cap,
        cap: tone(it.cap, 0.25),
        d: 1,
      });
      // waves along its foot, like the sea wall's
      const W = ['#35b0a2', '#2c62b4', '#8fd0ee', '#e2402f', '#ffc24a', '#e8447a'];
      for (let i = 0, n = round(w); i < n; i++)
        out.poly(
          arc(-w / 2 + (i + 0.5) * (w / n), 0.08, (w / n) * 0.46, 0, PI, 8, 0.4).map(([x, y]) => [x, y, d / 2 + 0.004]),
          { m: 'mark', c: W[(i * 5) % 6], s: null },
        );
      for (let i = 0; i < 5; i++) {
        const x = -w / 2 + 0.05 + (i * (w - 0.1)) / 4;
        out.rod([x, b, 0], [x, h, 0], 0.035, { m: 'metal', c: tone(c, -0.25), seg: 8 });
        out.ball([x, h + 0.03, 0], 0.06, { c: '#ffc24a', d: 1, seg: 8, rings: 5 });
      }
      for (const y of [y0 + 0.03, y1])
        out.rod([-w / 2 + 0.05, y, 0], [w / 2 - 0.05, y, 0], 0.024, { m: 'metal', c, seg: 6, d: 1 });
      for (let x = -w / 2 - H; x < w / 2; x += g)
        for (const s of [1, -1]) {
          // one wire, cut off at the ends of the fence
          const a = Math.max(0, -w / 2 - x),
            e = Math.min(H, w / 2 - x);
          if (e - a < 0.05) continue;
          const P = (t) => [s * (x + t), y0 + t, 0];
          out.rod(P(a), P(e), 0.009, { ...T, seg: 3, open: 1 });
        }
      out.hardBox([0, (y0 + y1) / 2, 0], [w - 0.1, H, 0.03], {});
      // bushes of their own shape each, and on them flowers in bunches: [x, y over the wall, width, height, colour of the flowers or 0]
      const side = abs(sin(out.f.a)) > 0.7;
      for (const [i, [x, y, a, up, col]] of (it.bloom || []).entries()) {
        const q = col ? a * 0.8 : Math.min(0.62, 0.3 + a * 0.24);
        out.plant({
          kind: 'bush',
          at: [x, b - 0.05 + y, col ? 0.12 : 0],
          size: side ? [q, up, a] : [a, up, q],
          color: col || (i % 2 ? '#6f8f45' : '#5d8a4c'),
          color2: col ? tone(col, 0.3) : '#8fae52',
          share: 0.35,
          dab: col ? 0.13 : 0.26,
          seed: i * 7 + 3,
        });
      }
    },
  },
  /** leaves that hang over the top of a wall. at: the edge of the wall, size: how wide, how far down */
  ivy: {
    label: 'Ivy on a wall',
    defaults: { size: [1.4, 2.4, 0.2], bloom: 0, seed: 1, surf: 'garden' },
    options: { size: [0.4, 6, 'Size', 'm'] },
    build(it, out) {
      const [w, h] = it.size,
        r = dice(it.seed * 17 + 5),
        n = Math.max(2, round(w / 0.8)),
        side = abs(sin(out.f.a)) > 0.7,
        put = (x, y, a, b, c, c2, k) =>
          out.plant({ kind: 'bush', at: [x, y - b, 0.0], size: side ? [0.3, b, a] : [a, b, 0.3], color: c, color2: c2, share: 0.35, dab: k, seed: it.seed * 31 + round(x * 40 + y * 9) }); // prettier-ignore
      put(0, 0.2, w, 0.55, '#7fa652', '#b4cc6a', 0.3);
      for (let i = 0; i < n; i++) {
        // tongues of their own length, thinner on the way down
        const x = -w / 2 + ((i + 0.5) * w) / n,
          L = h * (0.45 + 0.55 * r()),
          k = i % 2 ? '#93b45a' : '#7fa652';
        put(x, 0, w / n + 0.4, L * 0.62, k, '#b4cc6a', 0.27);
        put(x + (r() - 0.5) * 0.12, -L * 0.5, (w / n) * 0.95, L * 0.5, k, '#b4cc6a', 0.24);
        if (it.bloom) put(x + 0.1, -L * (0.2 + 0.4 * r()) + 0.1, 0.42, 0.3, it.bloom, tone(it.bloom, 0.3), 0.13);
      }
    },
  },
  /** tyres in a heap: a ball that drops in stays in */
  tyres: {
    label: 'Heap of tyres',
    defaults: {
      size: [0.64, 0.75, 0.64],
      n: 5,
      surf: 'tyres',
      cols: ['#3a3552', '#e8447a', '#3a3552', '#ffc24a', '#3a3552'],
    },
    options: {},
    build(it, out) {
      const [w, h] = it.size,
        r = w / 2,
        t = h / it.n;
      for (let i = 0; i < it.n; i++) {
        const c = it.cols[i % it.cols.length],
          y = i * t;
        out.lathe([i % 2 ? 0.012 : -0.01, y, 0], [[r - 0.06, 0, c], [r, t * 0.22, c], [r, t * 0.78, c], [r - 0.06, t, c], [r - 0.09, t, tone(c, -0.4)], [r - 0.09, 0, tone(c, -0.5)]], { m: 'prop', seg: 16, as: 'none' }); // prettier-ignore
      }
      out.lathe(
        [0, 0.03, 0],
        [
          [r - 0.05, 0, '#221c38'],
          [0, 0, '#221c38'],
        ],
        { m: 'prop', seg: 16, as: 'none' },
      );
      out.hard({ t: 'cup', c: out.P(0, h / 2, 0), r: r - 0.02, h: h / 2 }, { s: out.surf });
    },
  },
  dish: {
    label: 'Dish',
    defaults: { size: [0.86, 0.9, 0.5], color: '#fff1d6', surf: 'misc' },
    options: { color: ['#fff1d6', 'color', 'Colour'] },
    build(it, out) {
      out.rod([0, 0, 0], [0, 0.62, 0], 0.03, { m: 'metal', c: '#4a5272', d: 1 });
      out.lathe(
        [0, 0.68, 0.02],
        [
          [0, -0.02],
          [0.24, 0.03],
          [0.43, 0.13],
          [0.4, 0.13],
          [0.2, 0.05, '#e0c8b4'],
          [0, 0.02, '#e0c8b4'],
        ],
        { c: it.color, tilt: [0, 0.95, 0], seg: 16, d: 1 },
      );
      out.rod([0, 0.68, 0.05], [0, 0.98, 0.4], 0.014, { m: 'metal', c: '#4a5272', d: 1 });
      out.ball([0, 0.98, 0.4], 0.05, { c: '#e2402f', d: 1, seg: 8, rings: 5 });
    },
  },
  stool: {
    label: 'Stool',
    defaults: { size: [0.42, 0.56, 0.42], color: '#ffc24a', surf: 'misc' },
    options: { color: ['#ffc24a', 'color', 'Seat'] },
    build(it, out) {
      const h = it.size[1],
        r = it.size[0] / 2;
      out.drum([0, h - 0.07, 0], r, 0.07, { c: it.color, seg: 14, d: 1 });
      for (let i = 0; i < 4; i++) {
        const a = i * (PI / 2) + 0.785;
        out.rod([sin(a) * r * 1.05, 0, cos(a) * r * 1.05], [sin(a) * r * 0.6, h - 0.05, cos(a) * r * 0.6], 0.022, {
          m: 'metal',
          c: '#2a2f55',
          d: 1,
        });
      }
    },
  },
};
