// The flag on the porch, the window with the sign on the side of the house, the arbour on the way into the back yard, and what grows in the yard.
import { add, dice, dim, lerp, sub, turn, unit } from './kit.mjs';
import { boards, hedge, lie } from './front.mjs';
import { SNOW, WALL, window } from './parts.mjs';
import { bare, leafy, vine } from './plants.mjs';
const { PI, cos, sin, min, max, abs } = Math,
  UP = [0, 1, 0],
  BACK = -PI / 2; // turned to the west, where the path beside the house is

/** a flat shape in the material `banner`, which game/js/render.js lets move. free: for each corner how freely, 0 = not at all */
const flat = (P, col, Q, n, free) => P.poly('banner', col, Q, n, null, { uv: Q.map((_, i) => [0, free ? free[i] : 0]) });

// ---------- the flag ----------
/** faded and worn: two upright halves, a few long folds, the lower end torn */
function flag(P) {
  P.take([-4.1, -2.8, 2.5, 3.9, -7.15, -6.9], { mat: (k, c) => k === 'linen' || c.join() === '217,210,196', solid: () => false, cards: false });
  for (const k of ['col', 'more']) P.new[k] = P.new[k].filter((c) => c.s !== 'flag');
  const A = [-3.07, 3.7, -7.0], B = [-3.6, 3.62, -7.0], n = 14, m = 8, r = dice(31); // prettier-ignore
  P.rod('wood', '#d9d2c4', [-2.84, 3.735, -7.02], [-3.86, 3.584, -7.0], 0.013, { n: 6, surf: 'flag' });
  P.lathe('wood', '#d9d2c4', [-3.86, 3.557, -7.0], [[0, 0], [0.026, 0.026], [0, 0.052]], { n: 6 });
  // how long each strip still is. The yellow half has lost more
  const len = Array.from({ length: n + 1 }, (_, i) => (i < n / 2 ? [0.58, 0.72, 0.62, 0.79, 0.69, 0.84, 0.71] : [0.8, 0.87, 0.81, 0.86, 0.79, 0.8, 0.61, 0.7])[i % 7 || (i === n ? 7 : 0)] + r() * 0.02); // prettier-ignore
  const at = (u, v) => {
    const q = lerp(A, B, u),
      k = 1 - 0.22 * v; // gathered: it hangs narrower than it is
    return [A[0] + (q[0] - A[0]) * k - 0.12 * v, q[1] - v, q[2] + 0.03 * sin(u * 12 + v * 1.6) * (0.3 + v)];
  };
  for (const [c, i0, i1] of [['#f5f0b8', 0, n / 2], ['#4a9ee6', n / 2, n]]) {
    const V = [], M = [], I = [], w = i1 - i0 + 1, b = P.g.banner.V.length; // prettier-ignore
    for (let j = 0; j <= m; j++)
      for (let i = i0; i <= i1; i++) {
        const u = i / n, v = (len[i] * j) / m, a = sub(at(u + 0.01, v), at(u - 0.01, v)), d = sub(at(u, v + 0.01), at(u, v - 0.01)); // prettier-ignore
        V.push(at(u, v));
        M.push(unit([a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]]).map((q, k, l) => (l[2] > 0 ? -q : q)));
        if (j && i > i0) {
          const e = (j - 1) * w + i - i0 - 1;
          I.push([e, e + 1, e + w + 1], [e, e + w + 1, e + w]);
        }
      }
    P.shape('banner', c, V, M, I, 'flag', { aim: 1 });
    V.forEach((p, i) => (P.g.banner.V[b + i][10] = min(1, Math.floor(i / w) / m) ** 1.3));
  }
}

// ---------- the sign in the window ----------
/** letters built from strokes, with thick uprights, thin bars and feet, in a box one high: [width, [x0, y0, x1, y1] bars, arcs [cx, cy, rx, ry, from, to]] */
const S = 0.19, T = 0.11; // prettier-ignore
const stem = (x) => [[x, 0, x + S, 1], [x - 0.07, 0, x + S + 0.07, 0.07], [x - 0.07, 0.93, x + S + 0.07, 1]]; // prettier-ignore
const LETTER = {
  H: [0.92, [...stem(0.09), ...stem(0.64), [0.2, 0.46, 0.7, 0.46 + T]]],
  E: [0.74, [...stem(0.09), [0.2, 0.89, 0.66, 1], [0.2, 0, 0.7, T], [0.2, 0.46, 0.56, 0.46 + T], [0.6, 0.74, 0.66, 1], [0.64, 0, 0.7, 0.27]]],
  F: [0.7, [...stem(0.09), [0.2, 0.89, 0.66, 1], [0.2, 0.44, 0.56, 0.44 + T], [0.6, 0.74, 0.66, 1]]],
  R: [0.86, [...stem(0.09), [0.2, 0.89, 0.42, 1], [0.2, 0.42, 0.42, 0.42 + T]], [[0.42, 0.71, 0.29, 0.29, -90, 90]], [[0.4, 0.46, 0.66, 0], [0.64, 0, 0.86, 0]]],
  B: [0.8, [...stem(0.09), [0.2, 0.89, 0.42, 1], [0.2, 0.46, 0.44, 0.46 + T], [0.2, 0, 0.44, T]], [[0.42, 0.735, 0.26, 0.265, -90, 90], [0.44, 0.285, 0.3, 0.285, -90, 90]]],
  T: [0.8, [[0.3, 0, 0.3 + S, 1], [0.22, 0, 0.58, 0.07], [0.04, 0.89, 0.76, 1], [0.04, 0.72, 0.1, 1], [0.7, 0.72, 0.76, 1]]],
  G: [0.92, [[0.64, 0.06, 0.64 + S, 0.44], [0.52, 0.38, 0.88, 0.45], [0.7, 0.7, 0.76, 0.97]], [[0.46, 0.5, 0.42, 0.51, 40, 320]]],
  O: [0.96, [], [[0.48, 0.5, 0.44, 0.51, 0, 360]]],
  V: [0.9, [[-0.02, 0.93, 0.36, 1], [0.6, 0.93, 0.92, 1]], [], [[0.06, 1, 0.36, 0], [0.7, 1, 0.42, 0, 0.6]]],
  N: [0.94, [[0.12, 0, 0.12 + T, 1], [0.7, 0, 0.7 + T, 1], [0.02, 0, 0.36, 0.07], [0.02, 0.93, 0.26, 1], [0.6, 0.93, 0.92, 1]], [], [[0.06, 1, 0.62, 0]]],
}; // prettier-ignore
/** a line of letters, w wide and h high, its middle at x and its foot at y. put(x, y) gives the place on the wall */
function write(P, text, put, n, x, y, w, h, col) {
  const all = [...text].reduce((s, c) => s + LETTER[c][0] + 0.07, -0.07),
    k = w / all;
  let at = x - w / 2;
  for (const c of text) {
    const [wide, bars, arcs = [], slants = []] = LETTER[c],
      Q = (p) => flat(P, col, p.map(([a, b]) => put(at + a * k, y + b * h)), n); // prettier-ignore
    for (const [a, b, d, e] of bars) Q([[a, b], [d, b], [d, e], [a, e]]);
    for (const [a, b, d, e, thin = 1] of slants) Q([[a, b], [a + S * 1.15 * thin, b], [d + S * 1.15 * thin, e], [d, e]]);
    for (const [cx, cy, rx, ry, f, t] of arcs) {
      const m = Math.round((t - f) / 24),
        p = (i, o) => {
          const g = ((f + ((t - f) * i) / m) * PI) / 180;
          return [cx + cos(g) * (rx - o * S * 1.1), cy + sin(g) * (ry - o * T)];
        };
      for (let i = 0; i < m; i++) Q([p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1)]);
    }
    at += (wide + 0.07) * k;
  }
}
function sideWindow(P) {
  P.take([-12.1, -11.5, 1.1, 2.7, -2.0, 0.3], { cards: false });
  // the wall is whole again where the old window was
  P.poly('own:stucco', '#e4d8c3', [[-11.7, 1.4, -1.85], [-11.7, 1.4, 0.05], [-11.7, 2.4, 0.05], [-11.7, 2.4, -1.85]], [-1, 0, 0]);
  P.box('own:stucco', WALL, [-11.6, 1.9, -0.9], [0.2, 1.04, 1.94], { surf: 'house', seen: 0, aim: 1 });
  const z = 0.075, w = 1.55, y = 1.7, h = 0.9, W = turn([-11.7, 0, z], BACK), n = [-1, 0, 0]; // prettier-ignore
  window(P, W, BACK, 0, y, w, h, { deep: -0.03, shutters: [0, 0], cross: 'v', sill: 0, head: 0, f: 0.06 });
  P.box('plaster', dim(WALL, 1.1), W(0, 1.14, 0.03), [w + 0.04, 0.2, 0.06], { yaw: BACK, surf: 'house', p: 'house.sill' });
  P.cap(W(0, 1.24, 0.045), w, 0.08, 0.03, 'house', { yaw: BACK });
  // the sign fills the lower part of the left pane, right behind the glass
  const x = -0.37, a = 0.325, y0 = 1.312, y1 = 1.95, put = (d) => (u, v) => W(u, v, d); // prettier-ignore
  const card = (c, u0, u1, v0, v1, d) => flat(P, c, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => W(u, v, d)), n); // prettier-ignore
  card('#dfe9f2', x - a, x + a, y0, y1, 0.047);
  card('#1c4a80', x - a + 0.012, x + a - 0.012, y0, y1 - 0.014, 0.05);
  write(P, 'HERBERT', put(0.054), n, x, 1.725, 0.58, 0.165, '#ffffff');
  write(P, 'FOR', put(0.054), n, x, 1.6, 0.15, 0.075, '#ffffff');
  for (const s of [-1, 1]) card('#d8473f', x + s * 0.19 - 0.09, x + s * 0.19 + 0.09, 1.63, 1.644, 0.054);
  write(P, 'GOVERNOR', put(0.054), n, x, 1.41, 0.58, 0.145, '#ffffff');
  // the dartboard leans in the other one, as if somebody had just put it down there
  const c = [0.37, 1.565],
    R = (r0, r1, i, k, d, col) => {
      const q = (r, j) => W(c[0] + cos(((j - 0.5) / 20) * 2 * PI) * r, c[1] + sin(((j - 0.5) / 20) * 2 * PI) * r, d);
      flat(P, col, r0 ? [q(r0, i), q(r1, i), q(r1, i + k), q(r0, i + k)] : Array.from({ length: 20 }, (_, j) => q(r1, j)), n);
    };
  R(0, 0.245, 0, 0, 0.047, '#1d1a1c');
  for (let i = 0; i < 20; i++) {
    R(0.03, 0.196, i, 1, 0.05, i % 2 ? '#e9cf96' : '#2b2424');
    for (const r of [0.1, 0.18]) R(r, r + 0.016, i, 1, 0.053, i % 2 ? '#3c9a5c' : '#d0402f');
  }
  R(0, 0.03, 0, 0, 0.053, '#3c9a5c');
  R(0, 0.014, 0, 0, 0.056, '#d0402f');
  // beside it a post and a short piece of fence, where the gate hangs
  const f = -0.235, col = '#a89a86'; // prettier-ignore
  boards(P, [[-11.78, 0.95], [-12.26, 0.95]], 1.62, { col, foot: () => f });
  P.box('wood', dim(col, 0.96), [-12.28, f + 0.92, 0.95], [0.21, 1.84, 0.21], { surf: 'gate' });
  P.box('wood', dim(col, 1.06), [-12.28, f + 1.87, 0.95], [0.27, 0.06, 0.27], { surf: 'gate' });
  P.cap([-12.28, f + 1.9, 0.95], 0.25, 0.25, 0.09, 'gate');
}

// ---------- the arbour ----------
/** four posts, beams, thin bars both ways, and old wood that has climbed all over it */
export const ARBOUR = { x: 14.6, z: -4.6, w: 1.75, d: 1.8, y: 2.3 };
function arbour(P) {
  P.take([12.6, 16.2, -0.2, 2.4, -7.8, -4.6], { mat: (k, c) => k === 'wood' && /^(74,64,56|46,40,37)$/.test(c.join()), solid: (c) => c.s === 'pergola', cards: false }); // prettier-ignore
  const { x, z, w, d, y } = ARBOUR, X = [x - w / 2, x + w / 2], Z = [z - d / 2, z + d / 2], POST = '#b5a792', BEAM = '#6d5e52', o = { surf: 'pergola' }; // prettier-ignore
  for (const a of X)
    for (const b of Z) {
      P.box('wood', POST, [a, y / 2 - 0.03, b], [0.13, y + 0.06, 0.13], { ...o, aim: 1 });
      P.box('wood', dim(POST, 0.86), [a, 0.13, b], [0.17, 0.26, 0.17], o);
    }
  for (const a of X) P.box('wood', BEAM, [a, y + 0.07, z], [0.09, 0.15, d + 0.56], { ...o, aim: 1 });
  for (const b of Z) P.box('wood', dim(BEAM, 1.1), [x, y - 0.03, b], [w - 0.13, 0.12, 0.07], o);
  for (let i = 0; i < 7; i++) {
    const b = z - d / 2 - 0.2 + ((d + 0.4) * i) / 6;
    P.box('wood', dim(BEAM, 0.9), [x, y + 0.175, b], [w + 0.6, 0.06, 0.045], o);
    P.rod('snow', SNOW, [x - w / 2 - 0.25, y + 0.212, b], [x + w / 2 + 0.25, y + 0.212, b], 0.02, { n: 5 });
  }
  for (let i = 0; i < 5; i++) P.box('wood', dim(BEAM, 0.8), [x - w / 2 + 0.2 + ((w - 0.4) * i) / 4, y + 0.225, z], [0.035, 0.04, d + 0.5], o);
  const t = y + 0.27, V = (L, r0, seed, m = {}) => vine(P, L, { r0, seed, surf: 'pergola', col: '#95796a', wind: 0.12, ends: 9, ...m }); // prettier-ignore
  const [a, b] = X, [e, g] = Z; // prettier-ignore
  V([[a - 0.05, -0.05, g + 0.05], [a, 1.2, g], [a - 0.02, t, g], [x - 0.2, t, z + 0.2], [b - 0.2, t, e + 0.3]], 0.04, 3);
  V([[a + 0.1, -0.05, g + 0.12], [a + 0.03, t, g + 0.02], [a + 0.1, t, z], [a + 0.3, t, e - 0.1]], 0.026, 8, { turns: 3 });
  V([[b + 0.08, -0.05, e - 0.05], [b, 1.3, e], [b, t, e], [x + 0.3, t, z - 0.3], [a + 0.2, t, z + 0.4]], 0.036, 11);
  V([[b - 0.1, -0.05, g + 0.08], [b, t, g], [b - 0.1, t, z + 0.1], [x + 0.2, t, e]], 0.03, 17, { turns: 2.8 });
  V([[a - 0.1, -0.05, e], [a, t, e], [x, t, e + 0.1], [b + 0.15, t, z]], 0.022, 21, { turns: 3.2 });
  // the thin ends stand up and hang over the edges, some snow lies in the tangle
  for (const [u, v, s] of [[a - 0.1, g, 1], [x, z + 0.3, 2], [b, z - 0.4, 3], [a + 0.2, e, 4]]) bare(P, [u, t, v], { h: 0.62, wide: 1.7, n: 4, seed: s + 40, forks: 2, firm: 0, r0: 0.012, col: '#95796a', tip: '#a18677', firm: 0, surf: 'pergola' }); // prettier-ignore
  for (const [u, v, s] of [[a + 0.35, g - 0.35, 0.42], [b - 0.35, e + 0.45, 0.5], [x, z, 0.36]]) P.lump('snow', SNOW, [u, t + 0.03, v], [s, 0.09, s * 0.75], { surf: 'pergola', rough: 0.16, seed: s * 50, n: 9, m: 4 }); // prettier-ignore
}

// ---------- what grows ----------
const GREY = '#a3988a', BROWN = '#84675a', LAVENDER = ['#74827a', '#87958b', '#98a498'], BOX = ['#456a4a', '#55805a', '#67946a'], HERB = ['#4c6a4c', '#5b7a56', '#6b8a62']; // prettier-ignore
/** a leafy bush whose leaves are solid too: a rounder shape that nobody sees, out to where most of them end */
function bush(P, at, [w, h, d], seed, o) {
  leafy(P, at, [w, h, d], seed, o);
  const E = [-0.9, -0.5, 0, 0.5, 0.85, 1].map((v) => [Math.sqrt(1 - v * v) * w * 0.5, h * (0.47 + v * 0.55)]);
  P.lathe('linen', BOX[0], at, E, { n: 10, squash: d / w, surf: 'bush', seen: 0 });
}
function front(P) {
  const on = (x, z) => [x, lie(x, z), z];
  // three tall ones before the porch, all stems, no leaves
  bare(P, on(-3.85, -8.36), { h: 1.75, wide: 0.55, n: 6, seed: 4, col: GREY, tip: '#b0a294', forks: 2, firm: 0, snow: 0.4 });
  bare(P, on(-2.7, -8.32), { h: 1.6, wide: 0.6, n: 6, seed: 9, col: GREY, tip: '#a88f84', forks: 2, firm: 0 });
  bare(P, on(-1.62, -8.3), { h: 1.9, wide: 0.5, n: 6, seed: 15, col: GREY, tip: '#b0a294', forks: 2, firm: 0, snow: 0.4 });
  // by the path: a round box bush under its snow, and a low brown one before the birch
  const [x, y, z] = on(-1.9, -9.72);
  bush(P, [x, y - 0.04, z], [0.82, 0.68, 0.8], 5, { cols: BOX, leaf: 0.068, snow: 0.35 });
  for (const [a, b, c, s] of [[-0.05, 0.62, 0.02, 0.5], [0.2, 0.52, -0.17, 0.32], [-0.22, 0.5, 0.18, 0.3]]) P.lump('snow', SNOW, [x + a, y + b, z + c], [s, 0.13, s * 0.85], { surf: 'bush', rough: 0.14, seed: s * 90, n: 10, m: 5 }); // prettier-ignore
  bare(P, on(-2.92, -10.12), { h: 0.72, wide: 1.1, n: 9, seed: 22, col: BROWN, tip: '#96705f', forks: 2, firm: 0, r0: 0.014 });
  // an old crooked one at the corner of the porch, and one in the big pot by the garage
  bare(P, [-5.02, lie(-5.02, -6.55), -6.55], { h: 2.0, wide: 0.7, n: 4, seed: 31, col: GREY, tip: '#b0a294', r0: 0.034, forks: 3, firm: 1, lean: [-0.1, -0.12] });
  bare(P, [-11.45, 0.6, -5.6], { h: 1.15, wide: 0.7, n: 4, seed: 12, col: GREY, tip: '#a88f84', forks: 2, firm: 0, r0: 0.016, surf: 'planter' });
}
function back(P) {
  // the lumps in the two beds become what grows there: grey lavender under snow, dark herbs
  const S = [['sage', 'seed', 'rose']], K = 1.35; // prettier-ignore
  for (const k of S[0]) P.d.cards[k] = (P.d.cards[k] || []).filter((q) => !(q[0] > 12.4 * K && q[0] < 16.6 * K && q[2] > -4.4 * K && q[2] < 3.6 * K));
  P.take([12.6, 16.4, -0.1, 1.2, -4.2, 3.4], { mat: (k, c) => c.join() === '74,64,54', solid: (c) => c.s === 'bush', cards: false });
  P.take([12.6, 16.4, 0.24, 1.2, -4.2, 3.4], { mat: (k, c, q) => k === 'snow' && q.hi[1] > 0.5, solid: () => false, cards: false });
  [[14.2, 1.7, 0.95, 0.5], [13.4, 2.55, 0.75, 0.42], [15.65, 2.6, 1.0, 0.6, 0], [14.4, -2.3, 0.8, 0.7, 1, 1], [13.3, -3.3, 0.7, 0.4], [14.25, -3.45, 0.55, 0.42, 1, 1]].forEach(([x, z, w, h, bed = 1, herb], i) => {
    bush(P, [x, bed ? 0.21 : -0.03, z], [w, h, w * 0.86], i + 60, herb ? { cols: HERB, leaf: 0.062, spiky: 0.35, snow: 0.15 } : { cols: LAVENDER, leaf: 0.07, spiky: 0.3, snow: 0.45 });
    if (!herb) for (const s of [-1, 1]) P.lump('snow', SNOW, [x + s * w * 0.2, (bed ? 0.21 : 0) + h * 0.88, z + s * 0.08], [w * 0.42, 0.09, w * 0.34], { surf: 'bush', rough: 0.16, seed: i * 3 + s, n: 8, m: 4 }); // prettier-ignore
  }); // prettier-ignore
  // bare ones at the wall of the house and by the old arbour, a clipped one at the corner
  bare(P, [12.15, 0, -3.1], { h: 1.35, wide: 0.6, n: 6, seed: 51, col: GREY, tip: '#a88f84', forks: 2, firm: 0, r0: 0.016 });
  hedge(P, [11.25, -0.05, -5.12], [0.75, 0.95, 0.62], 23);
  P.box('matte', BROWN, [11.25, 0.42, -5.12], [0.75, 0.96, 0.62], { surf: 'hedge', seen: 0 });
  // the red-twigged one stands on the rocks at the edge of the terrace and leans out over them
  bare(P, [5.15, -0.08, 11.2], { h: 1.75, wide: 1.25, n: 10, seed: 71, col: '#8b5448', tip: '#b4463a', forks: 3, firm: 1, r0: 0.02, lean: [-0.22, 0.08] });
  bare(P, [4.3, -0.1, 11.15], { h: 1.2, wide: 1.2, n: 6, seed: 77, col: '#8b5448', tip: '#c2503f', forks: 2, firm: 0, r0: 0.014, lean: [-0.2, 0] });
  // two young birches along the fence of the lawn
  birch(P, [22.5, -0.05, -0.75], 5.6, 5);
  birch(P, [26.2, -0.05, 1.55], 6.4, 9);
}
/** a slim birch: a white stem with a few dark scars, and boughs that go up steeply */
function birch(P, [x, y, z], h, seed) {
  const r = dice(seed * 211 + 9), L = [[x, y, z]], w = (t) => 0.095 * (1 - t * 0.82); // prettier-ignore
  for (let i = 1; i <= 5; i++) L.push([x + (r() - 0.5) * 0.12 * i, y + (h * i) / 5, z + (r() - 0.5) * 0.12 * i]);
  for (let i = 0; i < 5; i++) P.rod('matte', '#efebe8', L[i], L[i + 1], w(i / 5), { r2: w((i + 1) / 5), n: 8, ends: 0, surf: 'birch', aim: i < 2 });
  const at = (t) => lerp(L[min(4, Math.floor(t * 5))], L[min(5, Math.floor(t * 5) + 1)], t * 5 - min(4, Math.floor(t * 5)));
  for (let i = 0; i < 9; i++) {
    const t = 0.05 + i * 0.075 + r() * 0.03, a = r() * 2 * PI, c = at(t), q = w(t) + 0.004, u = [cos(a), 0, sin(a)], s = [-u[2], 0, u[0]], k = 0.05 + r() * 0.03; // prettier-ignore
    P.poly('matte', '#4a4146', [[-1, 0], [0, -0.35], [1, 0], [0, 0.3]].map(([m, v]) => add(add(add(c, u, q - (abs(m) ? 0.012 : 0)), s, m * k), UP, v * 0.06)), u); // prettier-ignore
  }
  for (let i = 0; i < 11; i++) {
    const t = 0.36 + i * 0.056, a = i * 2.4 + r(), l = (1.15 - t * 0.7) * (0.8 + r() * 0.4), d = unit([cos(a) * 0.62, 1, sin(a) * 0.62]), b = at(t), e = add(b, d, l * 0.6), f = add(e, unit(add(d, [(r() - 0.5) * 0.4, 0.3, (r() - 0.5) * 0.4])), l * 0.6); // prettier-ignore
    P.rod('matte', '#c9bdb4', b, e, 0.026, { r2: 0.017, n: 5, ends: 0, surf: 'birch' });
    P.rod('matte', '#b7a294', e, f, 0.017, { r2: 0.007, n: 4, ends: 0, surf: 'birch' });
    P.sprigs('pale', e, 2, 0.5, 0.7, seed * 30 + i);
    P.sprigs('pale', f, 2, 0.45, 0.6, seed * 50 + i);
  }
  P.sprigs('pale', L[5], 3, 0.5, 0.5, seed);
}

export function buildSide(P) {
  P.g.banner ||= { V: [], T: [], uv: true, uv1: true, rest: {} };
  flag(P);
  sideWindow(P);
  arbour(P);
  front(P);
  back(P);
}
