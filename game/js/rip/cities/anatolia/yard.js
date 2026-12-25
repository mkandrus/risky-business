// What makes the terraces dark enough for the light to glow, and full enough to live on: roofs of poles, a gate, a fountain, tea and simit to
// buy, lamps and wool on lines overhead, leaves. Pure, runs in node. A piece stands with its back at z 0 and looks to +z.
import { HUE, tone, dice, beam, flat, disc, rect, floorOn, cable, cloth, steam, pool, lit, goods, shelf, inside } from '../kit/draw.js'; // prettier-ignore
import { C } from './look.js';
import { blocks } from './stone.js';
import { sign } from './signs.js';
import { bowlOf, tea, copper, grapes, glassLamp, dried } from './things.js';
const { PI, sin, cos, max, round, hypot, abs } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  T = (c, o) => ({ m: 'thin', c, s: null, ...o });
/** a crooked post on a stone, a carved head on it. Solid */
export function post(out, x, z, h, o = {}) {
  const c = o.c || C.wood;
  out.lathe(
    [x, 0, z],
    [
      [0.17, 0],
      [0.16, 0.16],
      [0, 0.17],
    ],
    W(C.blocks[3], { seg: 6 }),
  );
  out.rod([x, 0.14, z], [x + 0.03 * sin(x * 7), h * 0.5, z], 0.085, W(c, { seg: 6 }));
  out.rod([x + 0.03 * sin(x * 7), h * 0.5, z], [x, h - 0.05, z], 0.085, W(c, { seg: 6, r2: 0.07 }));
  // the head: two steps that carry the beam
  out.box([x, h - 0.05, z], [0.62, 0.09, 0.15], W(tone(c, 0.08)));
  out.box([x, h - 0.14, z], [0.36, 0.1, 0.14], W(c, { skip: 'Y' }));
  out.hard({ t: 'cyl', c: out.P(x, h / 2, z), r: 0.1, h: h / 2 }, { s: 'wood' });
}
/** a roof of poles and boards leaning on a wall: w wide, d deep, h how high its front edge. o: posts: [x, ..], rise, seed, c: colour of the boards, lamps */
export function porch(out, w, d, h, o = {}) {
  const r = dice(o.seed || 3),
    up = o.rise ?? 0.32,
    at = (z) => h + up * (1 - z / d);
  for (const x of o.posts || [-w / 2 + 0.2, w / 2 - 0.2]) post(out, x, d - 0.12, h, o);
  out.rod([-w / 2 - 0.12, h + 0.05, d - 0.12], [w / 2 + 0.12, h + 0.07, d - 0.12], 0.085, W(C.wood, { seg: 6 }));
  const n = round(w / 0.46);
  for (let i = 0; i <= n; i++) { const x = -w / 2 + 0.05 + (i * (w - 0.1)) / n; out.rod([x, at(0) + 0.1, -0.05], [x + 0.03 * sin(i * 3), h + 0.14, d + 0.2 + 0.05 * sin(i * 5)], 0.045, W(i % 2 ? C.wood : tone(C.wood, 0.1), { seg: 5 })); } // prettier-ignore
  // boards: none as long as its neighbour. Dark below, sun on top
  for (let x = -w / 2 - 0.06, i = 0; x < w / 2 + 0.02; i++) {
    const b = Math.min(x + 0.24 + r() * 0.2, w / 2 + 0.08),
      e = d + 0.12 + r() * 0.2,
      c = [o.c || C.board, tone(o.c || C.board, -0.12), tone(o.c || C.board, 0.12)][(r() * 3) | 0],
      y0 = at(0) + 0.17,
      y1 = at(e) + 0.17,
      t = 0.045;
    out.poly([[x, y1 + t, e], [b - 0.015, y1 + t, e], [b - 0.015, y0 + t, 0], [x, y0 + t, 0]], W(c)); // prettier-ignore
    out.poly([[x, y0, 0], [b - 0.015, y0, 0], [b - 0.015, y1, e], [x, y1, e]], W(C.under)); // prettier-ignore
    out.poly(
      [
        [x, y1, e],
        [b - 0.015, y1, e],
        [b - 0.015, y1 + t, e],
        [x, y1 + t, e],
      ],
      W(tone(c, -0.2)),
    );
    x = b;
  }
  for (const s of [-1, 1]) out.poly([[s * w / 2 + s * 0.07, at(0) + 0.06, 0], [s * w / 2 + s * 0.07, h + 0.06, d + 0.1], [s * w / 2 + s * 0.07, h + 0.2, d + 0.1], [s * w / 2 + s * 0.07, at(0) + 0.22, 0]], W(C.wood, { two: 1 })); // prettier-ignore
  if (o.solid !== 0) {
    // as aslant as the boards are
    const e = d + 0.2, v = [-1, 1].flatMap((s) => [[0, 0.215], [e, 0.215], [e, 0.05], [0, 0.05]].map(([z, t]) => [(s * w) / 2, at(z) + t, z])); // prettier-ignore
    out.skin(v, [0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 1, 2, 6, 1, 6, 5, 0, 4, 7, 0, 7, 3, 0, 3, 2, 0, 2, 1, 4, 5, 6, 4, 6, 7], { s: 'wood' }); // prettier-ignore
  }
}
/** what hangs on a line: a few large lamps of glass, each its own. kinds: their colours, by turns */
export function glassLine(out, a, b, sag, sizes, kinds) {
  const at = cable(out, a, b, sag, { r: 0.012, n: 8 });
  sizes.forEach((r, i) => glassLamp(out, ...at((i + 0.5) / sizes.length), r, kinds[i % kinds.length], 0.12 + 0.12 * ((i * 0.618) % 1), { n: 8 })); // prettier-ignore
}
/** peppers and aubergines, drying on a line */
export function pepperLine(out, a, b, n, sag = 0.12) {
  const at = cable(out, a, b, sag, { r: 0.01, n: 5 });
  for (let i = 0; i < n; i++) dried(out, ...at((i + 0.6) / (n + 0.2)), 5 + ((i * 3) % 4), ['#c8302c', '#d9502c', '#5f3a6a', '#c8302c', '#e08a2c'][i % 5]); // prettier-ignore
}
/** hanks of wool, just dyed, on a line. They move */
export function woolLine(out, a, b, cols) {
  const at = cable(out, a, b, 0.14, { r: 0.012, n: 6 }),
    L = hypot(b[0] - a[0], b[2] - a[2]),
    n = cols.length;
  cols.forEach((c, i) => {
    const w = 0.13 / L,
      t = (i + 0.7) / (n + 0.4),
      h = 0.62 + 0.16 * sin(i * 2.7),
      p = (s, d) => { const q = at(t + s * w); return [q[0], q[1] - d, q[2]]; }; // prettier-ignore
    cloth(out, [p(-1, 0), p(1, 0), p(0.7, h), p(-0.7, h)], c, { n: [3, 3], amp: 0.06, ph: i * 1.1 });
    for (const s of [-0.34, 0.36]) { const e = (d) => [p(s - 0.1, d), p(s + 0.1, d)]; for (const o of [0.014, -0.014]) cloth(out, [...e(0.06), ...e(h * 0.94).reverse()].map(([x, y, z]) => [x + o * ((b[2] - a[2]) / L), y, z + o * ((b[0] - a[0]) / L)]), tone(c, s < 0 ? -0.28 : 0.25), { n: [1, 3], amp: 0.06, ph: i * 1.1 }); } // prettier-ignore
  });
}
// ---------- leaves ----------
/** the right half of a vine leaf, its stem at 0, 0, its tip down. The other half is the same, turned over, and a little lighter */
const LEAF = [[0, 0.04], [0.42, 0.12], [0.36, -0.3], [0.44, -0.62], [0, -1]].reverse(); // prettier-ignore
const GREENS = [C.vine, C.vine3, C.vine, C.vine2, C.vine3];
export function leaf(out, x, y, z, k, yaw, tip, roll, c, m = 'thin', two = 1) {
  const cy = cos(yaw), sy = sin(yaw), cr = cos(roll), sr = sin(roll), // prettier-ignore
    p = ([a, b]) => { const u = (a * cr - b * sr) * k, v = (a * sr + b * cr) * k, d = (abs(a) * -0.3 + tip * -b) * k; return [x + cy * u + sy * d, y + v, z - sy * u + cy * d]; }; // prettier-ignore
  out.poly(LEAF.map(p), { m, c: tone(c, -0.1), s: null, two });
  out.poly(LEAF.map(([a, b]) => p([-a, b])).reverse(), { m, c: tone(c, 0.12), s: null, two });
}
/**
 * A vine along points: old wood, crooked, thinner to its end, leaves that hang from it in bunches with gaps between them, grapes.
 * from: the part of it where the leaves begin · k: size of a leaf · n: bunches · yaw: where the leaves look (a wall behind them), else all round
 */
export function vine(out, P, o = {}) {
  const r = dice(o.seed || 4),
    n = o.n || (P.length - 1) * 4,
    from = o.from ?? 0,
    k = o.k || 0.2,
    L = P.length - 1,
    at = (t) => { const j = Math.min(L - 1, (t * L) | 0), f = t * L - j; return [0, 1, 2].map((i) => P[j][i] + (P[j + 1][i] - P[j][i]) * f); }, // prettier-ignore
    R = o.r || 0.05;
  for (let i = 0, m = L * 2; i < m; i++) { const a = at(i / m), b = at((i + 1) / m), w = 0.05, s = (q, j) => q.map((v, e) => (e === 1 || !j || j === m ? v : v + w * sin(j * 2.3 + e))); out.rod(s(a, i), s(b, i + 1), R * (1 - (0.65 * i) / m), W(i % 2 ? C.bark : tone(C.bark, 0.12), { seg: 5, r2: R * (1 - (0.65 * (i + 1)) / m), open: 1 })); } // prettier-ignore
  for (let i = 0; i < n; i++) {
    const t = from + ((1 - from) * (i + r() * 0.8)) / n;
    if (r() < 0.16) continue; // a gap: sky and wall want to be seen
    const p = at(Math.min(0.999, t)),
      m = 4 + ((r() * 3) | 0);
    for (let j = 0; j < m; j++) {
      const a = o.yaw === undefined ? r() * 2 * PI : o.yaw + (r() - 0.5) * 1.5,
        d = 0.03 + r() * 0.12;
      leaf(out, p[0] + sin(a) * d + (r() - 0.5) * 0.36, p[1] + 0.12 - r() * 0.4, p[2] + cos(a) * d + (o.yaw === undefined ? (r() - 0.5) * 0.3 : 0), k * (0.7 + r() * 0.6), a, 0.15 + r() * 0.5, (r() - 0.5) * 1.3, GREENS[(r() * 5) | 0], o.m, o.yaw === undefined ? 1 : 0); // prettier-ignore
    }
  }
  for (let i = 0; i < (o.grapes || 0); i++) {
    const p = at(Math.min(0.98, from + 0.06 + ((1 - from) * 0.9 * i) / o.grapes)),
      a = o.yaw ?? i * 2;
    grapes(out, p[0] + sin(a) * 0.12, p[1] - 0.24, p[2] + cos(a) * 0.12, i % 3 ? '#6a3a8c' : '#a9b84e');
  }
}
/** something green in a pot: 0 thick leaves that bend outwards, 1 sticks of oleander in bloom, 2 long grass */
export function plant(out, x, y, z, k, kind, bloom = HUE.pink) {
  const r = dice(round((x + z * 3) * 9) + 4);
  if (kind === 1) {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + r(), h = k * (2.1 + r() * 1.1), e = k * (0.5 + 0.5 * r()), p = (t) => [x + sin(a) * e * t * t, y + h * t, z + cos(a) * e * t * t]; // prettier-ignore
      out.rod(p(0), p(1), 0.012, T('#5f6b3a', { seg: 3 }));
      for (let j = 2; j < 7; j++) { const q = p(j / 6.5), b = a + j * 2.1, l = k * 0.62; out.poly([q, [q[0] + sin(b + 0.25) * l * 0.5, q[1] + l * 0.3, q[2] + cos(b + 0.25) * l * 0.5], [q[0] + sin(b) * l, q[1] + l * 0.22, q[2] + cos(b) * l], [q[0] + sin(b - 0.25) * l * 0.5, q[1] + l * 0.22, q[2] + cos(b - 0.25) * l * 0.5]], T(j % 2 ? C.vine : C.vine3, { two: 1 })); } // prettier-ignore
      const q = p(1);
      for (let j = 0; j < 4; j++) out.ball([q[0] + (r() - 0.5) * 0.16, q[1] + (r() - 0.4) * 0.12, q[2] + (r() - 0.5) * 0.16], 0.045 + r() * 0.02, T(j % 2 ? bloom : tone(bloom, 0.3), { seg: 5, rings: 3 })); // prettier-ignore
    }
    return;
  }
  const n = kind ? 16 : 11;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      u = (i + 1) / n,
      h = k * (kind ? 2.2 : 1.5) * (1.25 - u * 0.7),
      e = k * (kind ? 0.9 : 1.25) * (0.35 + u * 0.8),
      w = k * (kind ? 0.07 : 0.2), // prettier-ignore
      p = (t, s) => [
        x + sin(a) * e * t * t + cos(a) * w * s,
        y + h * (t - 0.42 * u * t * t * t),
        z + cos(a) * e * t * t - sin(a) * w * s,
      ];
    out.poly([p(0, -0.6), p(0, 0.6), p(0.45, 1), p(0.8, 0.7), p(1, 0), p(0.8, -0.7), p(0.45, -1)], T([C.vine3, C.vine, C.vine2][i % 3], { two: 1 })); // prettier-ignore
  }
}
/** a few blades that have found a joint in the stones */
export function blades(out, x, y, z, k) {
  for (let i = 0; i < 5; i++) { const a = i * 2.4 + x * 3, h = k * (0.8 + 0.5 * ((i * 0.618) % 1)), e = k * 0.5; out.poly([[x + sin(a) * e * 0.2 - cos(a) * k * 0.09, y, z + cos(a) * e * 0.2 + sin(a) * k * 0.09], [x + sin(a) * e * 0.2 + cos(a) * k * 0.09, y, z + cos(a) * e * 0.2 - sin(a) * k * 0.09], [x + sin(a) * e, y + h, z + cos(a) * e]], T([C.vine, C.vine3, C.vine2][i % 3], { two: 1 })); } // prettier-ignore
}
// ---------- things to stop at ----------
/** the fountain in the wall: everybody fills a jug here. The arch and the tiles are ours */
export function fountain(out) {
  const w = 1.8,
    h = 2.0,
    A = (k, y) => [[-0.52 * k, y], [0.52 * k, y], [0.52 * k, 1.05], [0.42 * k, 1.3 * k ** 0.2], [0.22 * k, 1.48 * k ** 0.2], [0, 1.62 * k ** 0.2], [-0.22 * k, 1.48 * k ** 0.2], [-0.42 * k, 1.3 * k ** 0.2], [-0.52 * k, 1.05]]; // prettier-ignore
  out.box([0, h / 2, -0.17], [w, h, 0.34], W(C.stone, { skip: 'yz' }));
  blocks(out, -w / 2, 0, w / 2, h, [[-0.62, 0, 0.62, 1.6]], { seed: 4 });
  out.box([0, h + 0.06, -0.15], [w + 0.22, 0.13, 0.52], W(tone(C.stone, 0.25)));
  out.box([0, h + 0.2, -0.17], [w * 0.6, 0.16, 0.36], W(C.stone, { skip: 'y' }));
  flat(out, A(1.24, 0), 0.02, C.lime, { m: 'wall' });
  flat(out, A(1.1, 0), 0.028, C.indigo, { m: 'wall' });
  flat(out, A(0.96, 0), 0.034, '#3c2a52', { m: 'wall' });
  // tiles in the arch: sea and cream, a red heart in each
  for (let j = 0; j < 4; j++) for (let i = -1; i < 2; i++) { const x = i * 0.31, y = 0.58 + j * 0.27; if (j === 3 && i) continue; for (const [s, c] of [[0.14, C.sea], [0.095, C.lime], [0.045, C.madder]]) flat(out, [[x - s, y], [x, y - s], [x + s, y], [x, y + s]], 0.037 + (0.14 - s) * 0.03, c, { m: 'mark' }); } // prettier-ignore
  // the basin, water in it
  out.box([0, 0.22, 0.32], [1.36, 0.44, 0.62], W(C.blocks[1], { skip: 'yY' }));
  for (const [x, z, a, b] of [[0, 0.58, 1.44, 0.12], [-0.65, 0.32, 0.14, 0.62], [0.65, 0.32, 0.14, 0.62]]) out.box([x, 0.46, z], [a, 0.09, b], W(tone(C.stone, 0.3))); // prettier-ignore
  out.poly([[-0.6, 0.4, 0.53], [0.6, 0.4, 0.53], [0.6, 0.4, 0.03], [-0.6, 0.4, 0.03]], { m: 'water', c: '#4fa9c4', cs: ['#6fd0d8', '#4fa9c4', '#2f7f9f', '#4fa9c4'], s: null }); // prettier-ignore
  out.rod([0, 0.98, 0.02], [0, 0.95, 0.24], 0.032, { m: 'metal', c: '#e2a23c', s: null });
  out.rod([0, 0.95, 0.24], [0, 0.88, 0.26], 0.032, { m: 'metal', c: '#e2a23c', s: null });
  out.lathe(
    [0, 0.92, 0.02],
    [
      [0.1, 0],
      [0.12, 0.05],
      [0.1, 0.1],
      [0, 0.12],
    ],
    { m: 'metal', c: '#c98a34', s: null, seg: 10 },
  );
  for (const [a, c, t] of [[0.028, '#d8f4f6', 0], [0.016, '#ffffff', PI / 4]]) for (const s of [t, t + PI / 2]) out.poly([[-a * cos(s), 0.9, 0.262 - a * sin(s)], [a * cos(s), 0.9, 0.262 + a * sin(s)], [a * 0.7 * cos(s), 0.41, 0.3 + a * sin(s)], [-a * 0.7 * cos(s), 0.41, 0.3 - a * sin(s)]], { m: 'glow', c, s: null, two: 1 }); // prettier-ignore
  // wet stone before it, a copper jug somebody has forgotten
  floorOn(out, Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * PI; return [cos(a) * (0.95 + 0.1 * sin(i * 3)), 0.85 - sin(a) * (0.36 + 0.06 * sin(i * 2))]; }), C.wet, 0.01, { m: 'mark' }); // prettier-ignore
  out.lathe([0.86, 0, 0.42], [[0.1, 0], [0.15, 0.1], [0.13, 0.22], [0.06, 0.3], [0.09, 0.38], [0, 0.36, '#5a3040']], { m: 'metal', c: '#d78a4a', s: null, seg: 12 }); // prettier-ignore
  out.hardBox([0, h / 2 + 0.06, -0.15], [w, h + 0.12, 0.4], { s: 'stone' });
  out.hardBox([0, 0.25, 0.32], [1.4, 0.5, 0.66], { s: 'stone' });
}
/** the tea stall: dark wood outside, all light inside, a samovar that never gets cold */
export function teaStall(out) {
  const w = 2.0,
    d = 1.25,
    h = 2.25,
    D = C.under;
  // three walls of boards, dark, with a lighter foot
  for (const [x, z, yaw, L] of [[-w / 2, -d / 2, -PI / 2, d], [w / 2, -d / 2, PI / 2, d], [0, -d, PI, w]]) // prettier-ignore
    out.in(x, 0, z, yaw, (q) => {
      for (let i = 0, n = round(L / 0.2); i < n; i++) q.poly(rect(-L / 2 + (i * L) / n, 0.02, -L / 2 + ((i + 1) * L) / n, h + 0.15).map(([a, b]) => [a, b, 0]), W([C.teal2, tone(C.teal2, 0.14), tone(C.teal2, -0.12)][(i * 2) % 3])); // prettier-ignore
      flat(q, rect(-L / 2, 0, L / 2, 0.3), 0.012, C.wood, { m: 'wall' });
      flat(q, rect(-L / 2, 1.52, L / 2, 1.6), 0.012, C.saffron);
      for (let i = 0, n = round(L / 0.24); i < n; i++) { const u = -L / 2 + ((i + 0.5) * L) / n; flat(q, [[u - 0.08, 1.75], [u, 1.67], [u + 0.08, 1.75], [u, 1.83]], 0.012, i % 2 ? C.madder : C.cream); } // prettier-ignore
    });
  inside(out, -w / 2 + 0.06, w / 2 - 0.06, h, d - 0.04, '#f0a45c', { floor: '#a85c3e' });
  for (const [y, s, k] of [[1.18, 'jsbjtsj', 0.8], [1.56, 'bvjbsvj', 0.8]]) shelf(out, -w / 2 + 0.08, w / 2 - 0.08, y, -d + 0.06, 0.2, '#8a4634'), goods(out, -w / 2 + 0.14, w / 2 - 0.1, y, -d + 0.18, s, { seed: y * 11, k, cols: ['#c8403c', '#1f8088', '#f2b03d', '#fff1d6', '#e8703a', '#4d8f62'] }); // prettier-ignore
  // glasses, upside down, in a row: red rims
  shelf(out, -w / 2 + 0.08, w / 2 - 0.08, 0.98, -d + 0.06, 0.2, '#8a4634');
  for (let i = 0; i < 13; i++) { const x = -0.82 + i * 0.137; lit.flat(out, [[x - 0.045, 0.985], [x + 0.045, 0.985], [x + 0.03, 1.04], [x + 0.04, 1.09], [x - 0.04, 1.09], [x - 0.03, 1.04]], -d + 0.27, i % 4 === 1 ? '#ffd8a0' : '#fff6e2'); lit.flat(out, rect(x - 0.045, 0.985, x + 0.045, 0.998), -d + 0.273, '#d8455a'); } // prettier-ignore
  // the counter
  out.box([0, 0.44, 0.06], [w + 0.06, 0.88, 0.3], W(C.madder, { skip: 'yY' }));
  out.box([0, 0.91, 0.08], [w + 0.2, 0.07, 0.46], W(C.pale));
  for (let i = 0; i < 6; i++) { const u = -0.85 + i * 0.34; for (const [s, c] of [[0.15, C.saffron], [0.1, C.indigo], [0.05, C.cream]]) flat(out, [[u - s, 0.5], [u, 0.5 - s * 1.3], [u + s, 0.5], [u, 0.5 + s * 1.3]], 0.216 + (0.15 - s) * 0.05, c); } // prettier-ignore
  flat(out, rect(-w / 2 - 0.03, 0.02, w / 2 + 0.03, 0.16), 0.217, D);
  // the samovar
  out.lathe([-0.42, 0.945, 0.05], [[0.14, 0], [0.15, 0.04], [0.08, 0.08], [0.1, 0.13], [0.19, 0.24], [0.2, 0.42], [0.15, 0.5, '#ffd58a'], [0.17, 0.53], [0.08, 0.57], [0.08, 0.63], [0.11, 0.66], [0.12, 0.74], [0.06, 0.82], [0.02, 0.86], [0, 0.88]], { m: 'metal', c: '#e09a3e', s: null, seg: 14 }); // prettier-ignore
  out.rod([-0.42, 1.12, 0.2], [-0.42, 1.1, 0.33], 0.018, T('#8a5030'));
  for (const s of [-1, 1]) out.tube([[-0.42 + s * 0.19, 1.24, 0.05], [-0.42 + s * 0.27, 1.28, 0.05], [-0.42 + s * 0.26, 1.38, 0.05], [-0.42 + s * 0.17, 1.4, 0.05]], 0.014, T('#5a3040', { seg: 4 })); // prettier-ignore
  steam(out, -0.42, 1.84, 0.05, 0.13, 0.8);
  for (let i = 0; i < 4; i++)
    tea(out, 0.02 + i * 0.19, 0.945, 0.12 + (i % 2) * 0.08, { c: i % 2 ? '#2f9aa0' : '#d8455a' });
  bowlOf(out, 0.86, 0.945, 0.1, 0.1, '#fff8ea', C.sea);
  // the roof: boards, a valance of cloth, the sign in the light
  for (const s of [-1, 1])
    out.box([s * (w / 2 - 0.02), h / 2 + 0.05, 0.12], [0.11, h + 0.1, 0.11], W(C.wood, { skip: 'yY' }));
  out.in(0, h - 0.02, -d - 0.12, 0, (q) =>
    porch(q, w + 0.5, d + 0.72, 0.2, { posts: [], rise: 0.4, seed: 8, solid: 0, c: C.board }),
  );
  for (let i = 0, n = 9, p = (w + 0.4) / n; i < n; i++) { const x = -w / 2 - 0.2 + i * p, y = h + 0.15; cloth(out, [[x, y, 0.5], [x + p, y, 0.5], [x + p * 0.8, y - 0.3, 0.52], [x + p * 0.2, y - 0.3, 0.52]], i % 2 ? C.cream : C.madder, { amp: 0.03, n: [1, 2], ph: i * 0.6 }); } // prettier-ignore
  out.in(w / 2 + 0.17, 0, 0.2, 0.0, (q) => (beam(q, [-0.2, 1.98, -0.02], [0.42, 2.03, 0.03], C.iron, { m: 'thin' }), [0, PI].forEach((a) => q.in(0.14, 1.62, 0, a, (f) => sign(f, 'cay', 0, 0, 0.02, 0.5))), q.box([0.14, 1.62, 0], [0.54, 0.64, 0.03], W(C.wood2)))); // prettier-ignore
  copper(out, -w / 2 + 0.15, w / 2 - 0.15, 2.18, -0.1);
  pool(out, 0, 0.012, 0.95, 1.3, 0.7, { a: 0.32 });
  out.hardBox([0, 1.2, -d / 2], [w + 0.1, 2.4, d], { s: 'wood' });
  out.hardBox([0, 0.47, 0.08], [w + 0.2, 0.94, 0.46], { s: 'wood' });
  out.hardBox([0, h + 0.45, -0.3], [w + 0.5, 0.14, d + 0.9], { s: 'wood' });
}
/** a ring of bread with sesame, lying or standing in the case */
const simit = (out, x, y, z, r) => out.lathe([x, y, z], [[r, r * 0.08], [r * 0.92, r * 0.44, '#eaa75c'], [r * 0.6, r * 0.5, '#c87a38'], [r * 0.4, r * 0.1]], T('#d9853c', { seg: 8 })); // prettier-ignore
/** the red cart with simit under glass */
export function simitCart(out) {
  const L = 1.35,
    d = 0.66;
  const wheel = (x, z, R) => {
    for (const s of [-1, 1]) out.in(x, R, z + s * 0.012, s > 0 ? 0 : PI, (q) => { const A = disc(0, 0, R, 18), B = disc(0, 0, R * 0.84, 18); for (let i = 0; i < 18; i++) q.poly([B[i], A[i], A[(i + 1) % 18], B[(i + 1) % 18]].map(([a, b]) => [a, b, 0.02]), W(i % 2 ? C.wood : tone(C.wood, 0.1))); for (let i = 0; i < 8; i++) { const a = (i * PI) / 4 + 0.2; q.poly([[-0.018, 0.05], [0.018, 0.05], [0.018, R * 0.86], [-0.018, R * 0.86]].map(([u, v]) => [u * cos(a) - v * sin(a), u * sin(a) + v * cos(a), 0.012]), W(C.saffron)); } flat(q, disc(0, 0, 0.07, 10), 0.03, C.saffron, { m: 'wall' }); }); // prettier-ignore
  };
  for (const z of [-d / 2 - 0.05, d / 2 + 0.05]) wheel(-0.28, z, 0.42);
  for (const s of [-1, 1]) out.box([0.52, 0.28, s * (d / 2 - 0.06)], [0.06, 0.56, 0.06], W(C.wood, { skip: 'yY' }));
  out.box([0, 0.74, 0], [L, 0.4, d], W(C.red, { cap: C.pale }));
  for (const [y, t, c] of [
    [0.555, 0.06, C.saffron],
    [0.925, 0.06, C.saffron],
  ])
    out.box([0, y, 0], [L + 0.03, t, d + 0.03], W(c));
  for (const s of [0, PI]) out.in(0, 0, 0, s, (q) => { sign(q, 'simit', 0, 0.74, d / 2 + 0.012, 0.86); for (const u of [-0.55, 0.55]) flat(q, [[u - 0.09, 0.74], [u, 0.62], [u + 0.09, 0.74], [u, 0.86]], d / 2 + 0.006, C.cream); }); // prettier-ignore
  // the case: a frame, warm light, rings in heaps
  for (const a of [-1, 1]) for (const b of [-1, 1]) out.box([a * (L / 2 - 0.05), 1.24, b * (d / 2 - 0.05)], [0.045, 0.6, 0.045], W(C.saffron, { skip: 'yY' })); // prettier-ignore
  out.box([0, 1.24, 0], [L - 0.2, 0.56, 0.02], { m: 'glow', c: '#ffcf7e', s: null, skip: 'yY' });
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) for (let j = 0; j < (i % 3 === 1 ? 4 : 3); j++) simit(out, -0.49 + i * 0.2, 0.95 + j * 0.055, s * 0.16 + 0.015 * sin(i * 3 + j * 2), 0.1); // prettier-ignore
  out.box([0, 1.56, 0], [L + 0.12, 0.06, d + 0.14], W(C.red));
  for (let i = 0, n = 8, p = (L + 0.16) / n; i < n; i++) for (const s of [-1, 1]) { const x = -L / 2 - 0.08 + i * p; out.poly([[x, 1.59, (s * d) / 2 + s * 0.1], [x + p, 1.59, (s * d) / 2 + s * 0.1], [x + p, 1.82, 0], [x, 1.82, 0]], W(i % 2 ? C.cream : C.red, { two: 1 })); } // prettier-ignore
  for (const s of [-1, 1])
    out.rod([L / 2 - 0.05, 0.86, s * 0.24], [L / 2 + 0.42, 0.95, s * 0.24], 0.025, W(C.wood, { seg: 5 }));
  out.rod([L / 2 + 0.42, 0.95, -0.28], [L / 2 + 0.42, 0.95, 0.28], 0.025, W(C.wood, { seg: 5 }));
  out.hardBox([0.05, 0.85, 0], [L + 0.1, 1.7, d + 0.14], { s: 'wood' });
}
/** the gate over the steps: one frame for the first look at the bowl. At its middle, w wide, h high */
export function gate(out, w, h) {
  for (const s of [-1, 1]) {
    post(out, (s * w) / 2, 0, h);
    // struts
    out.rod([(s * w) / 2, h - 0.75, 0], [(s * w) / 2 - s * 0.6, h - 0.02, 0], 0.05, W(C.wood, { seg: 5 }));
  }
  out.box([0, h + 0.08, 0], [w + 1.1, 0.17, 0.17], W(C.wood));
  for (let i = 0, n = round(w / 0.62); i <= n; i++) out.box([-w / 2 - 0.2 + (i * (w + 0.4)) / n, h + 0.22, 0], [0.1, 0.11, 1.15 + 0.12 * sin(i * 2)], W(i % 2 ? C.wood : tone(C.wood, 0.1))); // prettier-ignore
  for (const z of [-0.42, 0.42]) out.box([0, h + 0.31, z], [w + 0.9, 0.07, 0.08], W(C.wood2));
}
/** a water channel in the floor, from the fountain to the edge. pts [[x, z], ..] */
export function runnel(out, pts, y) {
  const band = (k, c, dy) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], n = (j) => { const p = pts[max(0, j - 1)], q = pts[Math.min(pts.length - 1, j + 1)], l = hypot(q[0] - p[0], q[1] - p[1]); return [(-(q[1] - p[1]) / l) * k, ((q[0] - p[0]) / l) * k]; }, m = n(i), e = n(i + 1); floorOn(out, [[a[0] - m[0], a[1] - m[1]], [b[0] - e[0], b[1] - e[1]], [b[0] + e[0], b[1] + e[1]], [a[0] + m[0], a[1] + m[1]]], typeof c === 'function' ? c(i) : c, y + dy, { m: 'mark' }); } }; // prettier-ignore
  band(0.24, (i) => (i % 2 ? C.wet : tone(C.wet, 0.12)), 0.014);
  band(0.095, '#3c5f86', 0.019);
  band(0.05, '#6fc0cc', 0.025);
}
export { HUE, lit };
