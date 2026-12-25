// The toys of the lower street and the harbour of the full-size Valparaíso: things a dare or a throw is about.
import { arc } from './houses.js';
import { dice, tone } from './shape.js';
import * as exact from '../sim/dmath.js'; // the same to the last bit in every browser
const { PI, abs, max, round } = Math,
  { cos, sin } = exact,
  TAU = PI * 2,
  CREAM = '#fff1d6',
  RED = '#e2402f',
  INK = '#27345c';
/** a smooth lump. p: its middle, r: three radii, only drawn. o.hard: also one a ball hits */
export function egg(out, p, [rx, ry, rz], c, o = {}) {
  const n = o.n || 14,
    m = o.m || 8,
    P = (u, v) => {
      const t = (u / n) * TAU,
        e = (v / m) * PI;
      return [p[0] + sin(e) * sin(t) * rx, p[1] + cos(e) * ry, p[2] + sin(e) * cos(t) * rz];
    },
    V = [],
    I = [];
  for (let u = 0; u < n; u++)
    for (let v = 0; v < m; v++) {
      const q = v ? [P(u, v), P(u, v + 1), P(u + 1, v + 1), P(u + 1, v)] : [P(u, 0), P(u, 1), P(u + 1, 1)],
        k = o.low && v >= m * 0.6 ? o.low : c;
      out.poly(q, { m: 'prop', c: k, s: null });
      const at = V.length;
      V.push(...q);
      for (let i = 1; i < q.length - 1; i++) I.push(at, at + i, at + i + 1);
    }
  if (o.s) out.skin(V, I, { s: o.s, p: o.p, d: o.d });
}
export const HARBOUR = {
  /** a ring with a net on a wall. at: on the wall, as high as the ring. It faces z */
  hoop: {
    label: 'Hoop',
    defaults: { size: [1.3, 0.95, 1.2], color: RED, surf: 'hoop' },
    options: { color: [RED, 'color', 'Ring'] },
    build(it, out) {
      const z = 0.85,
        r = 0.38,
        c = it.color,
        n = 18,
        R = (i, q = r, y = 0) => [q * sin((i / n) * TAU), y, z + q * cos((i / n) * TAU)];
      out.span([-0.65, 0.03, 0.02], [0.65, 0.98, 0.09], { m: 'prop', c: CREAM, s: 'calle' });
      const frame = (x0, y0, x1, y1, t, k) => {
        for (const [a, b] of [
          [
            [x0, y0],
            [x1, y0 + t],
          ],
          [
            [x0, y1 - t],
            [x1, y1],
          ],
          [
            [x0, y0 + t],
            [x0 + t, y1 - t],
          ],
          [
            [x1 - t, y0 + t],
            [x1, y1 - t],
          ],
        ])
          out.poly(
            [
              [a[0], a[1], 0.094],
              [b[0], a[1], 0.094],
              [b[0], b[1], 0.094],
              [a[0], b[1], 0.094],
            ],
            { m: 'mark', c: k, s: null },
          );
      };
      frame(-0.65, 0.03, 0.65, 0.98, 0.06, INK);
      frame(-0.29, 0.14, 0.29, 0.58, 0.055, c);
      for (const q of [-1, 1])
        out.rod([q * 0.1, 0.06, 0.09], [q * 0.16, 0, z - r + 0.03], 0.02, { m: 'metal', c, d: 1 });
      for (let i = 0; i < n; i++) out.rod(R(i), R(i + 1), 0.024, { m: 'prop', c, d: 1, seg: 7, open: 1 });
      // a few thick cords, like in a drawing
      const deep = 0.56,
        cord = { m: 'thin', c: CREAM, s: null, seg: 4, open: 1 };
      for (let i = 0; i < n; i += 2)
        for (const s of [-1, 1]) {
          let a = R(i, r, -0.02);
          for (let k = 1; k <= 3; k++) {
            const b = R(i + s * k, r * (1 - 0.13 * k), (-deep * k) / 3);
            out.rod(a, b, 0.011, cord);
            a = b;
          }
        }
      out.hard({ t: 'cup', c: out.P(0, -0.29, z), r, h: 0.29 }, { s: out.surf });
      out.hard({ t: 'cyl', c: out.P(0, -0.51, z), r: 0.27, h: 0.05 }, { s: 'net' });
    },
  },
  /** the gull made of concrete on the sea wall. It looks along z */
  stonegull: {
    label: 'Concrete gull',
    defaults: { size: [0.42, 0.72, 0.7], color: '#fbeed8', surf: 'gull' },
    options: {},
    build(it, out) {
      const c = it.color,
        s = 'gull';
      out.span([-0.2, 0, -0.22], [0.2, 0.13, 0.2], { m: 'prop', c: '#c23a4e', cap: '#e2646c' });
      for (const q of [-1, 1])
        out.rod([q * 0.06, 0.13, 0.02], [q * 0.06, 0.28, 0.02], 0.024, { m: 'prop', c: '#f2992e' });
      egg(out, [0, 0.4, -0.02], [0.15, 0.155, 0.27], c, { s, low: tone(c, -0.18) });
      egg(out, [0, 0.52, 0.13], [0.09, 0.14, 0.1], c, {});
      egg(out, [0, 0.64, 0.17], [0.105, 0.105, 0.12], c, { s });
      for (const q of [-1, 1]) {
        egg(out, [q * 0.115, 0.43, -0.1], [0.05, 0.105, 0.26], '#8f9fbd', { low: '#7484a6' });
        // cross eyes: it has seen many balls go
        egg(out, [q * 0.062, 0.67, 0.262], [0.036, 0.042, 0.03], '#ffffff', { n: 8, m: 5 });
        egg(out, [q * 0.052, 0.664, 0.288], [0.016, 0.02, 0.012], '#1e1b45', { n: 7, m: 4 });
      }
      out.lathe(
        [0, 0.605, 0.26],
        [
          [0.042, 0],
          [0.036, 0.08],
          [0, 0.17],
        ],
        { m: 'prop', c: '#f2992e', tilt: [0, PI / 2, 0], seg: 10, p: 'gull.beak' },
      );
    },
  },
  /** a rowing boat, bottom up on two trestles. size: length along x, height, width */
  hull: {
    label: 'Upturned boat',
    defaults: { size: [4.4, 1.3, 1.7], color: '#2f9fb0', band: CREAM, keel: RED, surf: 'hull' },
    options: { color: ['#2f9fb0', 'color', 'Bottom'], band: [CREAM, 'color', 'Band'], keel: [RED, 'color', 'Keel'] },
    build(it, out) {
      const [L, H, W] = it.size,
        y0 = 0.36,
        h = H - y0,
        n = 12,
        m = 12,
        // plan of the boat: a pointed bow on the right, a narrower flat stern on the left
        b = (t) =>
          t > 0.5
            ? max(0.02, exact.pow(1 - exact.pow((t - 0.5) / 0.5, 2.4), 0.75))
            : 1 - 0.3 * exact.sq((0.5 - t) / 0.5),
        P = (i, k) => {
          const t = i / n,
            a = (k / m) * PI,
            w = (W / 2) * b(t),
            sheer = 0.1 * exact.sq(2 * t - 1);
          return [(t - 0.5) * L, y0 - sheer + h * (0.62 + 0.38 * b(t)) * exact.pow(sin(a), 0.72), -w * cos(a)];
        },
        V = [],
        I = [];
      for (let i = 0; i < n; i++)
        for (let k = 0; k < m; k++) {
          const q = [P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)],
            c = k < 2 || k > m - 3 ? it.band : (i + 3) % 12 < 1 ? tone(it.color, 0.25) : it.color;
          out.poly(q.slice().reverse(), { m: 'prop', c, s: null, two: 1, back: '#3a2a4a' });
          const at = V.length;
          V.push(...q);
          I.push(at, at + 1, at + 2, at, at + 2, at + 3);
        }
      const stern = Array.from({ length: m + 1 }, (_, k) => P(0, k));
      out.poly(stern, { m: 'prop', c: tone(it.color, -0.25), two: 1, back: '#3a2a4a' });
      out.skin(V, I, {});
      for (const k of [0, m])
        for (let i = 0; i < n; i++)
          out.rod(P(i, k), P(i + 1, k), 0.045, { m: 'prop', c: it.keel, d: 1, seg: 7, open: 1 });
      for (let i = 0; i < n; i++) {
        const u = P(i, m / 2),
          v = P(i + 1, m / 2);
        out.rod([u[0], u[1] + 0.02, 0], [v[0], v[1] + 0.02, 0], 0.05, { m: 'prop', c: it.keel, seg: 7, open: 1 });
      }
      for (const x of [-L * 0.28, L * 0.26]) {
        out.box([x, 0.3, 0], [0.14, 0.11, W * 1.05], { m: 'prop', c: '#8a5a48', d: 1 });
        for (const q of [-1, 1])
          for (const e of [-1, 1])
            out.rod([x, 0.27, q * W * 0.4], [x + e * 0.16, 0, q * W * 0.46], 0.035, {
              m: 'prop',
              c: '#6f4640',
              d: 1,
              seg: 6,
            });
      }
    },
  },
  /** a heap of fishing net with its floats */
  netheap: {
    label: 'Heap of nets',
    defaults: { size: [1.95, 0.52, 1.6], color: '#35a394', surf: 'misc' },
    options: { color: ['#35a394', 'color', 'Net'] },
    build(it, out) {
      const [w, h, d] = it.size,
        c = it.color,
        r = dice(it.at[0] * 7 + it.at[2]),
        f = r.in(0, 6),
        n = 20,
        m = 7,
        y = (q, a) => h * exact.pow(max(0, 1 - q * q), 0.6) * (0.86 + 0.16 * sin(a * 2 + f) + 0.1 * sin(a * 3 + q * 5)),
        P = (q, a, up = 0) => [(w / 2) * q * sin(a), y(q, a) + up, (d / 2) * q * cos(a)],
        V = [],
        I = [];
      for (let i = 0; i < n; i++)
        for (let k = 0; k < m; k++) {
          const a = (i / n) * TAU,
            b = ((i + 1) / n) * TAU,
            p = exact.pow(k / m, 0.8),
            q = exact.pow((k + 1) / m, 0.8),
            F = k ? [P(p, a), P(q, a), P(q, b), P(p, b)] : [P(0, a), P(q, a), P(q, b)];
          out.poly(F, { m: 'prop', c: tone(c, k > 4 ? -0.35 : k > 2 ? -0.16 : 0), s: null });
          const at = V.length;
          V.push(...F);
          for (let e = 1; e < F.length - 1; e++) I.push(at, at + e, at + e + 1);
        }
      out.skin(V, I, {});
      // the ropes: a few big loops lying over it
      for (let k = 0; k < 6; k++) {
        const a0 = r.in(0, 6.28),
          s = r.in(0.24, 0.44),
          cx = r.in(0.1, 0.62),
          cc = k % 3 ? tone(c, 0.45) : CREAM;
        let was = null;
        for (let i = 0; i <= 14; i++) {
          const t = (i / 14) * TAU,
            X = cx * sin(a0) + s * sin(t),
            Z = cx * cos(a0) + s * 0.8 * cos(t),
            p = P(Math.min(0.96, exact.hypot(X, Z)), exact.atan2(X, Z), 0.012);
          if (was) out.rod(was, p, 0.017, { m: 'thin', c: cc, s: null, seg: 4, open: 1 });
          was = p;
        }
      }
      for (let i = 0; i < 6; i++) {
        const p = P(0.3 + 0.6 * ((i * 0.37) % 1), i * 1.7 + f, 0.05);
        out.ball(p, 0.085, { m: 'prop', c: i % 3 ? '#f2662e' : CREAM, seg: 10, rings: 6, d: 1 });
      }
    },
  },
  /** fish on a line. size: how long the line is. n fish hang from y = 0 */
  fishline: {
    label: 'Drying fish',
    defaults: { size: [4, 0.75, 0.2], n: 8, surf: 'dryfish' },
    options: { n: [8, 1, 14, 'How many'] },
    build(it, out) {
      const n = it.n,
        C = ['#8fc3d6', '#f0a58c', '#c9d8dc', '#6fa3c4'];
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n - 0.5) * it.size[0],
          l = i % 3 ? 0.6 : 0.74,
          b = l * 0.19,
          c = C[(i * 3) % 4];
        out.rod([x, 0.03, 0], [x, -0.07, 0], 0.01, { m: 'thin', c: INK, s: null, seg: 4 });
        // tail up, nose down
        const S = [
          [-b * 0.95, -0.04],
          [0, -0.12],
          [b * 0.95, -0.04],
          [b * 0.32, -0.24],
          [b * 0.98, -0.46 * l - 0.12],
          [b * 0.86, -0.76 * l - 0.06],
          [0, -l - 0.05],
          [-b * 0.86, -0.76 * l - 0.06],
          [-b * 0.98, -0.46 * l - 0.12],
          [-b * 0.32, -0.24],
        ].map(([u, v]) => [x + u, v]);
        out.prism(S.slice(3), -0.035, 0.035, { m: 'prop', c, s: null });
        out.prism(
          [S[9], S[0], S[1], S[2], S[3]].map(([u, v]) => [u, v]),
          -0.014,
          0.014,
          { m: 'prop', c: tone(c, -0.3), s: null, two: 1 },
        );
        for (const z of [-0.037, 0.037]) {
          const f = (P, k) => out.poly(z > 0 ? P : P.slice().reverse(), { m: 'mark', c: k, s: null });
          const belly = [S[4], S[5], S[6]].map(([u, v]) => [u, v, z]);
          f([...belly, [x + b * 0.25, -0.7 * l - 0.05, z], [x + b * 0.4, -0.46 * l - 0.12, z]], tone(c, 0.45));
          f(
            arc(x - b * 0.32, -0.8 * l - 0.04, 0.02, 0, TAU, 8).map(([u, v]) => [u, v, z * 1.05]),
            '#1e1b45',
          );
        }
        out.hard({ t: 'cyl', c: out.P(x, -0.1 - l * 0.5, 0), r: b * 0.95, h: l * 0.46 }, { s: out.surf });
        out.skin(
          S.map(([u, v]) => [u, v, 0]),
          [0, 1, 9, 1, 2, 3, 1, 3, 9],
          { d: 1 },
        );
      }
    },
  },
  /** what is in an open drum: ice with fish in it, or suds. at: its floor */
  filling: {
    label: 'What is in the tub',
    defaults: { size: [0.98, 0.3, 0.98], color: '#dff2f4', of: 'ice', surf: 'ice' },
    options: { of: ['ice', ['ice', 'suds'], 'What'] },
    build(it, out) {
      const r = it.size[0] / 2,
        h = it.size[1],
        c = it.color;
      out.lathe(
        [0, 0, 0],
        [
          [r, h - 0.03],
          [r * 0.7, h],
          [0, h + 0.005],
        ],
        { m: 'prop', c, seg: 16, s: null },
      );
      out.hard({ t: 'cyl', c: out.P(0, h / 2, 0), r, h: h / 2 }, { s: out.surf });
      if (it.of === 'suds')
        for (let i = 0; i < 8; i++) {
          const a = i * 2.4,
            q = r * 0.75 * Math.sqrt(i / 8),
            s = 0.07 + 0.05 * ((i * 0.6) % 1);
          out.ball([q * cos(a), h + s * 0.3, q * sin(a)], s, {
            m: 'prop',
            c: i % 3 ? '#ffffff' : '#d8e6fb',
            seg: 9,
            rings: 5,
            d: 1,
          });
        }
      else
        for (let i = 0; i < 4; i++) {
          // tails up out of the ice, and one that looks at you
          const a = i * 1.7 + 0.5,
            q = r * 0.48,
            x = q * cos(a),
            z = q * sin(a),
            k = ['#6fa3c4', '#f0a58c', '#8fc3d6', '#e8705c'][i],
            t = 0.05;
          out.prism(
            [
              [x - t, h - 0.03],
              [x + t, h - 0.03],
              [x + t * 0.5, h + 0.17],
              [x + t * 2.2, h + 0.33],
              [x, h + 0.25],
              [x - t * 2.2, h + 0.33],
              [x - t * 0.5, h + 0.17],
            ],
            z - 0.02,
            z + 0.02,
            { m: 'prop', c: k, d: 1 },
          );
        }
    },
  },
  /** a shipping container. at: the middle of its floor. size: width, height, length along z. The doors look to -z */
  container: {
    label: 'Container',
    defaults: { size: [2.44, 2.55, 6], color: '#c5432f', surf: 'tin' },
    options: { color: ['#c5432f', 'color', 'Colour'] },
    build(it, out) {
      const [w, h, d] = it.size,
        c = it.color,
        k = 0.028,
        e = 0.12,
        lo = tone(c, -0.3);
      out.span([-w / 2 + k, k, -d / 2 + k], [w / 2 - k, h - k, d / 2 - k], { c: lo, cap: tone(c, 0.12), s: null });
      out.hardBox([0, h / 2, 0], [w, h, d], {});
      const F = { c, s: null };
      for (const x of [-1, 1])
        for (const z of [-1, 1]) out.box([x * (w / 2 - e / 2), h / 2, z * (d / 2 - e / 2)], [e, h, e], F);
      for (const y of [e / 2, h - e / 2]) {
        for (const x of [-1, 1]) out.box([x * (w / 2 - e / 2), y, 0], [e, e, d - 2 * e], F);
        for (const z of [-1, 1]) out.box([0, y, z * (d / 2 - e / 2)], [w - 2 * e, e, e], F);
      }
      // broad ribs, far enough apart that they do not flicker
      const n = round((d - 2 * e) / 0.46);
      if (!it.plain)
        for (const x of [-1, 1])
          for (let i = 0; i < n; i++) {
            const z = -d / 2 + e + ((i + 0.5) * (d - 2 * e)) / n;
            out.box([x * (w / 2 - k / 2), h / 2, z], [k, h - 2 * e, 0.24], F);
          }
      for (let i = 0; i < 5; i++)
        out.box([-w / 2 + e + ((i + 0.5) * (w - 2 * e)) / 5, h / 2, d / 2 - k / 2], [0.24, h - 2 * e, k], F);
      for (const x of [-1, 1]) {
        out.box([x * (w / 4 - e / 4), h / 2, -d / 2 + k / 2], [w / 2 - e - 0.03, h - 2 * e - 0.02, k], F);
        for (const q of [0.25, 0.75]) {
          const X = x * (w / 2 - e) * q;
          out.rod([X, 0.1, -d / 2 - 0.02], [X, h - 0.1, -d / 2 - 0.02], 0.022, { m: 'metal', c: '#cdd6e2', s: null });
          out.box([X + 0.09, h * 0.42, -d / 2 - 0.03], [0.2, 0.06, 0.03], { m: 'metal', c: '#cdd6e2', s: null });
        }
      }
    },
  },
  /** two striped bars across the rails, on a hinge at 0, 0, 0 */
  boom: {
    label: 'Gate over the rails',
    defaults: { size: [3.1, 1.06, 0.05], color: '#e2402f', surf: 'gate' },
    options: { color: ['#e2402f', 'color', 'Stripes'] },
    build(it, out) {
      const w = it.size[0];
      out.rod([0, 0, 0], [0, 1.2, 0], 0.045, { m: 'prop', c: INK, d: 1 });
      for (const y of [0.5, 1]) {
        for (let i = 0; i < 6; i++)
          out.box([((i + 0.5) * w) / 6, y, 0], [w / 6, 0.13, 0.05], {
            m: 'prop',
            c: i % 2 ? CREAM : it.color,
            s: null,
          });
        out.hardBox([w / 2, y, 0], [w, 0.13, 0.05], {});
      }
    },
  },
  /** a bell on an iron arm. at: where the arm leaves the wall. It faces z */
  wallbell: {
    label: 'Bell on the wall',
    defaults: { size: [0.42, 0.62, 0.62], color: '#ffc648', surf: 'lanebell' },
    options: { color: ['#ffc648', 'color', 'Bell'] },
    build(it, out) {
      const r = it.size[0] / 2,
        z = it.size[2],
        i = { m: 'metal', c: INK, s: 'misc', d: 1 };
      out.box([0, -0.06, 0.02], [0.12, 0.4, 0.04], i);
      out.rod([0, 0.06, 0], [0, 0.06, z + 0.04], 0.022, i);
      out.rod([0, -0.22, 0.02], [0, 0.06, z * 0.6], 0.016, i);
      out.rod([0, 0.06, z], [0, -0.08, z], 0.016, i);
      out.lathe(
        [0, -0.08 - r * 2, z],
        [
          [0, 0.04],
          [r * 0.86, 0],
          [r, 0],
          [r * 0.95, r * 0.3],
          [r * 0.74, r * 0.75],
          [r * 0.66, r * 1.5],
          [r * 0.4, r * 1.9],
          [0, r * 2],
        ],
        { m: 'prop', c: it.color, seg: 20, hardSeg: 14 },
      );
      out.ball([0, -0.1 - r * 2, z], 0.045, { m: 'prop', c: '#8a5a3a', d: 1, s: 'misc', seg: 8, rings: 5 });
    },
  },
  /** a frying pan that hangs from its handle. at: the hook. It faces z */
  pan: {
    label: 'Frying pan',
    defaults: { size: [0.4, 0.74, 0.06], color: '#e8447a', surf: 'pans' },
    options: { color: ['#e8447a', 'color', 'Inside'] },
    build(it, out) {
      const r = it.size[0] / 2,
        y = -it.size[1] + r;
      out.prism(arc(0, y, r, 0, TAU, 18).slice(0, -1), -0.03, 0.02, { m: 'prop', c: '#3a3358', s: null });
      out.poly(
        arc(0, y, r * 0.82, 0, TAU, 18)
          .slice(0, -1)
          .map(([a, b]) => [a, b, 0.024]),
        { m: 'mark', c: it.color, s: null },
      );
      out.box([0, (y + r) / 2, 0], [0.045, -(y + r) + 0.02, 0.03], { m: 'prop', c: '#c4703e', d: 1 });
      out.hardBox([0, y, 0], [r * 1.72, r * 1.72, 0.05], {});
    },
  },
  /** where a wheel braked: two long curved strokes on the road, and nothing finer */
  skid: {
    label: 'Tyre marks',
    defaults: { size: [1.3, 0, 7], color: '#584a63', bend: 0.8 },
    options: { bend: [0.8, -3, 3, 'Bend'] },
    build(it, out) {
      const [w, , d] = it.size;
      for (const q of [-1, 1]) {
        const at = (t, e) => [(q * w) / 2 + it.bend * t * t + e, 0.004, d / 2 - d * t],
          n = 10;
        for (let i = 0; i < n; i++) {
          const a = i / n,
            b = (i + 1) / n,
            f = (t) => 0.02 + 0.075 * (t < 0.1 ? t / 0.1 : t > 0.7 ? (1 - t) / 0.3 : 1);
          out.poly([at(a, -f(a)), at(a, f(a)), at(b, f(b)), at(b, -f(b))], { m: 'mark', c: it.color, s: null });
        }
      }
    },
  },
  /** large quiet shapes on a floor. list: [corners as x, z], colour */
  patches: {
    label: 'Patches',
    defaults: { size: [1, 0, 1], list: [] },
    options: {},
    build(it, out) {
      for (const [P, c] of it.list) {
        const area = P.reduce((a, [x, z], i) => a + x * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * z, 0);
        out.poly(
          (area < 0 ? P : P.slice().reverse()).map(([x, z]) => [x, 0.003, z]),
          { m: 'mark', c, s: null },
        );
      }
      void abs;
    },
  },
};
