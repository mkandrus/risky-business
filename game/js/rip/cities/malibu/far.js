// Everything nobody walks up to: the bank behind the road with its houses, the mountains, the beach going on in the east, sails, an island.
import { HUE, tone, dice, beam, flat, rect, floorOn } from '../kit/draw.js';
import { bush } from '../kit/things.js';
import { C } from './look.js';
import { TOP } from './plan.js';
import { sandAt } from './ground.js';
import { crowd, players } from './crowd.js';
const { PI, sin, cos, floor } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
/** the land behind the road: a green and gold slope that rises to the first ridge. h(x, z) is how high it is */
const rise = (x, z) => {
  const d = Math.max(0, z - 38);
  return TOP - 0.2 + d * 0.3 + 1.7 * sin(x * 0.075 + 1) * Math.min(1, d / 14) + 0.8 * sin(x * 0.21 + z * 0.13) * Math.min(1, d / 8);
};
export function bank(out) {
  const X = [], Z = [38, 41, 45.5, 51, 59, 70]; // prettier-ignore
  for (let x = -96; x <= 96; x += 8) X.push(x);
  const K = [C.hill3, C.hill, C.hill2, C.hill, C.hill2];
  for (let j = 0; j < Z.length - 1; j++)
    for (let i = 0; i < X.length - 1; i++) {
      const p = (a, b) => [X[a], rise(X[a], Z[b]), Z[b]],
        c = tone(K[j], 0.08 * sin(i * 2.3 + j * 1.7));
      out.poly([p(i, j), p(i, j + 1), p(i + 1, j + 1)], W(c)), out.poly([p(i, j), p(i + 1, j + 1), p(i + 1, j)], W(c));
    }
  const r = dice(31);
  for (let i = 0; i < 20; i++) {
    const x = r.in(-70, 70),
      z = r.in(39.5, 58),
      k = r.in(1.2, 2.4);
    bush(out, x, rise(x, z) + k * 0.25, z, k, { c: r.of([C.leaf, C.leaf2, C.moss, C.leaf]), bloom: r() < 0.35 ? '#ffd23e' : null, flat: 0.72, tufts: 0, dabs: 2, seg: 6, rings: 3 }); // prettier-ignore
  }
}
/** a low house of glass and pale walls on the slope, as they build them here */
const villa = (out, x, z, w, d, c, o = {}) =>
  out.in(x, rise(x, z - d / 2), z, PI + (o.a || 0), (q) => {
    const h = 2.7,
      n = o.n || 1;
    q.span([-w / 2, -2.5, -d / 2], [w / 2, 0.05, d / 2 + 1.1], W(tone(C.wall, 0.05), { skip: 'y' }));
    for (let i = 0; i < n; i++) {
      const k = i * 1.4,
        y = i * (h + 0.2);
      q.span([-w / 2 + k, y, -d / 2], [w / 2 - k * 0.3, y + h, d / 2 - k], W(c, { skip: 'yz' }));
      beam(q, [-w / 2 + k - 0.4, y + h, -d / 2], [w / 2 - k * 0.3 + 0.4, y + h + 0.24, d / 2 - k + 0.9], C.white);
      flat(q, rect(-w / 2 + k + 0.5, y + 0.25, w / 2 - k * 0.3 - 0.5, y + h - 0.35), d / 2 - k + 0.02, '#5f9ab5');
      const L = w - k * 1.3 - 1;
      for (let j = 0; j < 5; j++) flat(q, [[-w / 2 + k + 0.5 + (L * (j + 0.2)) / 5, y + 0.25], [-w / 2 + k + 0.5 + (L * (j + 0.5)) / 5, y + 0.25], [-w / 2 + k + 0.5 + (L * (j + 0.85)) / 5, y + h - 0.35], [-w / 2 + k + 0.5 + (L * (j + 0.55)) / 5, y + h - 0.35]], d / 2 - k + 0.03, '#a9d8e4'); // prettier-ignore
      for (let j = 0; j <= 5; j++) beam(q, [-w / 2 + k + 0.46 + (L * j) / 5, y + 0.2, d / 2 - k], [-w / 2 + k + 0.54 + (L * j) / 5, y + h - 0.3, d / 2 - k + 0.07], C.white, { m: 'mark' }); // prettier-ignore
    }
  });
export function houses(out) {
  villa(out, -26, 50, 11, 5, '#f3d9b8', { n: 2, a: 0.12 });
  villa(out, 8, 55, 13, 5, '#f6e3cb', { n: 1, a: -0.06 });
  villa(out, 38, 51, 10, 5, '#e8b896', { n: 2, a: -0.16 });
  villa(out, 66, 57, 12, 5, '#f3d9b8', { n: 1, a: -0.3 });
  villa(out, -56, 56, 12, 5, '#e9cdb0', { n: 1, a: 0.2 });
}
/** the mountains that come down to this coast, in three tones of air, and one more headland a long way off */
export function mountains(out) {
  // [distance, height, colour, seed, from, to]: from +x towards +z. Every ridge comes down to nothing at both ends
  // The mountains stand on the land side and on the right, bare, brown and green; on the left there is only the point
  for (const [R, h, c, s, a0, a1] of [[330, 78, '#a9afbe', 1.2, -0.3, PI + 0.42], [235, 58, '#a3a08c', 4, -0.2, PI + 0.34], [150, 33, '#a69b6c', 2.4, -0.05, PI + 0.22]]) { // prettier-ignore
    const n = 64,
      y = (a) => {
        const t = (a - a0) / (a1 - a0),
          e = Math.min(1, Math.min(t, 1 - t) * 5.5);
        return h * e * (2 - e) * (0.62 + 0.22 * sin(a * 3 + s) + 0.13 * sin(a * 7 + s * 2) + 0.07 * sin(a * 13 + s));
      },
      q = (a, v) => [cos(a) * R, v, sin(a) * R];
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n,
        b = a0 + ((a1 - a0) * (i + 1)) / n;
      out.poly([q(a, -6), q(b, -6), q(b, y(b)), q(a, y(a))], { m: 'glow', c, s: null, two: 1 });
    }
  }
  // the land goes on in the east and gets lower and paler until it is gone
  const P = [[-0.02, 14], [-0.09, 12], [-0.17, 13], [-0.25, 8], [-0.33, 6.5], [-0.4, 3], [-0.47, 0]], R = 380; // prettier-ignore
  for (let i = 0; i < P.length - 1; i++) {
    const q = ([a, h]) => [cos(a) * R, h, sin(a) * R],
      [a, b] = [q(P[i]), q(P[i + 1])];
    out.poly([[a[0], -2, a[2]], [b[0], -2, b[2]], b, a], { m: 'glow', c: '#a3c4dc', s: null, two: 1 }); // prettier-ignore
  }
  // small pale houses on their slopes, in twos and threes
  const r = dice(77);
  for (let i = 0; i < 46; i++) {
    const a = r.in(0.0, PI - 0.1),
      R = 146,
      y = r.in(5, 15) * Math.min(1, (a + 0.05) * 5),
      w = r.in(1.6, 3.4),
      h = r.in(1.0, 1.8),
      q = (u, v) => [cos(a) * R - sin(a) * u, y + v, sin(a) * R + cos(a) * u];
    out.poly([q(-w, 0), q(w, 0), q(w, h), q(-w, h)], { m: 'glow', c: r.of(['#e9dcc8', '#dccab4', '#cfc4b8']), s: null, two: 1 });
    out.poly([q(-w * 1.1, h), q(w * 1.1, h), q(w * 0.7, h + 0.7), q(-w * 0.7, h + 0.7)], { m: 'glow', c: r.of(['#a8745f', '#9a8578']), s: null, two: 1 }); // prettier-ignore
  }
  // an island on the horizon, only just there
  const I = [[-2.02, 0], [-1.98, 5], [-1.93, 8], [-1.88, 7], [-1.83, 11], [-1.78, 9], [-1.74, 4], [-1.7, 0]]; // prettier-ignore
  for (let i = 0; i < I.length - 1; i++) {
    const q = ([a, h]) => [cos(a) * 520, h, sin(a) * 520],
      [a, b] = [q(I[i]), q(I[i + 1])];
    out.poly([[a[0], -2, a[2]], [b[0], -2, b[2]], b, a], { m: 'glow', c: '#9cc6de', s: null, two: 1 });
  }
}
/** a tower like the near one, in a few boxes, its ramp towards -z */
const post = (out, x, y0, z, a = 0) =>
  out.in(x, y0, z, a, (o) => {
    const b = (p, q, c) => o.span(p, q, W(c));
    b([-1.6, 1.4, -1.9], [1.6, 1.6, 1.9], C.blue2);
    b([-1.6, 1.6, 1.84], [1.6, 2.5, 1.9], C.blue), b([-1.6, 1.6, -1.9], [-1.54, 2.5, 1.9], C.blue), b([1.54, 1.6, -1.9], [1.6, 2.5, 1.9], C.blue); // prettier-ignore
    b([-1.1, 1.6, -0.5], [1.1, 2.55, 1.5], C.blue), b([-1.08, 2.55, -0.6], [1.08, 3.6, 1.48], '#466372');
    o.poly([[-1.6, 3.95, -1.8], [1.6, 3.95, -1.8], [1.6, 3.65, 1.9], [-1.6, 3.65, 1.9]].reverse(), W('#dfe6e0', { two: 1 })); // prettier-ignore
    for (const s of [-1.3, 1.3]) for (const t of [-1.4, 1.4]) b([s - 0.1, 0, t - 0.1], [s + 0.1, 1.4, t + 0.1], C.blue2);
    o.poly([[-1.5, 1.55, -1.9], [-0.1, 1.55, -1.9], [-0.1, 0, -6.4], [-1.5, 0, -6.4]], W('#d9d3c4', { two: 1 }));
  });
/** a net on two posts that runs along z */
const net = (out, x, y, z, a = 0) =>
  out.in(x, y, z, a, (o) => {
    for (const s of [-2.9, 2.9]) beam(o, [-0.06, 0, s - 0.06], [0.06, 2.4, s + 0.06], C.coral);
    for (const h of [1.2, 1.5, 1.8, 2.2]) beam(o, [-0.02, h, -2.9], [0.02, h + (h > 2 ? 0.09 : 0.035), 2.9], h > 2 ? C.white : '#5f6f8f'); // prettier-ignore
  });
const KS = [HUE.red, C.butter, C.teal, HUE.pink, C.white, HUE.cobalt];
/** a parasol, a towel beside it. lie(x, z) how high the sand is */
const place = (out, r, x, z, lie) => {
  const c = r.of(KS),
    y = lie(x, z),
    n = 6,
    e = r.in(-0.25, 0.25);
  for (let j = 0; j < n; j++) {
    const p = (a) => [x + cos((a / n) * 2 * PI) * 1.35, y + 1.95 + e * cos((a / n) * 2 * PI), z + sin((a / n) * 2 * PI) * 1.35];
    out.poly([p(j + 1), p(j), [x, y + 2.5, z]], W(j % 2 ? c : C.white, { two: 1 }));
  }
  beam(out, [x - 0.03, y, z - 0.03], [x + 0.03, y + 2.4, z + 0.03], C.white);
  floorOn(out, rect(x - 1.4, z + 0.3, x - 0.6, z + 2.1), r.of(KS), y + 0.03);
};
/** the beach goes on in the east, as far as one can see: towers, nets, parasols, people */
export function along(out) {
  for (const x of [50, 108, 170, 245]) post(out, x, 0, -5);
  const flat0 = () => 0,
    r = dice(17),
    L = [];
  [33, 47, 66].forEach((x, i) => (net(out, x, 0, 0.6), L.push(...players(x, 0.6, i))));
  // the next low house with its red-brown roof
  out.span([70, 0, 9.4], [82, 2.6, 13.6], W('#efe3cf')), out.poly([[69.4, 2.6, 9], [82.6, 2.6, 9], [82.6, 3.3, 11.5], [69.4, 3.3, 11.5]].reverse(), W(C.tile, { two: 1 })), out.poly([[69.4, 2.6, 14], [82.6, 2.6, 14], [82.6, 3.3, 11.5], [69.4, 3.3, 11.5]], W(C.tile, { two: 1 })); // prettier-ignore
  for (let i = 0; i < 20; i++) {
    const x = 30 + i * 6.9 + r.in(-1.5, 1.5),
      z = i % 2 ? r.in(-9, -4.5) : r.in(4.8, 9);
    place(out, r, x, z, flat0);
    if (i < 22 && r() < 0.75) L.push([x + 0.7, z + 0.9, r.in(2.4, 3.8), 'sit']);
    if (i < 22 && r() < 0.5) L.push([x + r.in(-2, 2), z - 1.6, r() * 6, r.of(['stand', 'walk'])]);
  }
  // along the water, and in it
  for (let i = 0; i < 9; i++) L.push([29 + i * 8.6 + r.in(-2, 2), -11.4 + r.in(-0.6, 0.4), (r() < 0.5 ? 1 : -1) * (PI / 2), 'walk']);
  for (let i = 0; i < 5; i++) L.push([31 + i * 11 + r.in(-3, 3), -16.5, r() * 6, 'wade']);
  crowd(out, L, (x, z) => (z < -14 ? -0.15 : sandAt(x, z)));
}
/** foot of the rock and edge of the water, from the end of our beach to the point: [x, z] of both, y of the foot */
const SHOREWARD = [
  [[-25, -23], [-19.5, -26], 0.5],
  [[-31, -29], [-20.5, -36], 1.2],
  [[-42, -40], [-23.5, -48], 1.6],
  [[-49, -54], [-29.5, -59], 1.6],
  [[-51, -68], [-37, -71], 1.3],
  [[-48.5, -80], [-45, -77], 0.4],
];
/** the strand under the point: over there the beach goes on, with a tower and people. Water and rocks lie between it and us */
export function strand(out) {
  const N = 6,
    P = [];
  for (let i = 0; i < SHOREWARD.length - 1; i++)
    for (let k = 0; k < N; k++) {
      const [a, b] = [SHOREWARD[i], SHOREWARD[i + 1]],
        t = k / N,
        m = (p, q) => p.map((v, j) => v + (q[j] - v) * t),
        w = 0.7 * sin((i * N + k) * 0.7) + 0.5 * sin((i * N + k) * 1.7);
      const s = m(a[1], b[1]);
      P.push([m(a[0], b[0]), [s[0] + w, s[1] + w * 0.4], a[2] + (b[2] - a[2]) * t]);
    }
  // across: share of the way to the water, height as a share of the foot's, colour
  const R = [[-0.12, 1.15], [0.35, 0.62], [0.72, 0.26], [0.93, 0.02], [1.05, -0.1], [1.2, -0.2]],
    K = [C.sand2, C.sand, C.sand, C.wet, C.white],
    pt = ([f, s, y], [t, h], up = 0) => [f[0] + (s[0] - f[0]) * t, (h > 0 ? y * h : h) + 0.06 + up, f[1] + (s[1] - f[1]) * t];
  for (let i = 0; i < P.length - 1; i++)
    for (let j = 0; j < R.length - 1; j++) {
      const [a, b, c, d] = [pt(P[i], R[j]), pt(P[i + 1], R[j]), pt(P[i + 1], R[j + 1]), pt(P[i], R[j + 1])];
      out.poly([a, d, c], W(K[j], { m: j === 4 ? 'glow' : 'ground' })), out.poly([a, c, b], W(K[j], { m: j === 4 ? 'glow' : 'ground' }));
    }
  const on = (i, t) => {
      const [f, s, y] = P[Math.min(P.length - 1, i | 0)];
      return [f[0] + (s[0] - f[0]) * t, y * (1 - t) * 0.95 + 0.05, f[1] + (s[1] - f[1]) * t];
    },
    H = new Map(),
    lie = (x, z) => H.get(x) ?? 0.4,
    add = (i, t) => {
      const [x, y, z] = on(i, t);
      H.set(x, y);
      return [x, z];
    };
  for (const [i, t] of [[9.2, 0.62], [17.5, 0.78]]) {
    const T = on(i, t);
    post(out, T[0], T[1] - 0.1, T[2], -1.9);
  } // prettier-ignore
  const r = dice(61),
    L = [];
  for (let i = 0; i < 11; i++) {
    const [x, z] = add(3 + i * 1.9, r.in(0.3, 0.7));
    if (i !== 4) place(out, r, x, z, lie);
    const [u, v] = add(3.4 + i * 1.9, r.in(0.35, 0.75));
    L.push([u, v, r() * 6, r.of(['sit', 'sit', 'stand'])]);
  }
  for (let i = 0; i < 13; i++) {
    const [x, z] = add(2 + i * 1.7 + r(), 0.9);
    L.push([x, z, r() < 0.5 ? 0.6 : 3.7, i % 3 ? 'walk' : 'stand']);
  }
  crowd(out, L, lie, 1.08);
}
/** what ends our beach in the east: posts with two ropes, behind them the dune where the grass has to grow */
export function fence(out) {
  const P = [[20.95, 12.7], [21.0, 10.7], [21.1, 8.7], [21.0, 6.7], [21.0, 4.7], [21.1, 2.7], [21.0, 0.7], [20.95, -1.3], [21.05, -3.3], [21.0, -5.3], [20.9, -7.3], [20.2, -9.2], [19.4, -11.0], [18.7, -12.8]]; // prettier-ignore
  P.forEach(([x, z], i) => {
    const y = sandAt(x, z);
    out.rod([x, y - 0.3, z], [x + 0.03 * sin(i * 3), y + 0.98, z], 0.055, W(i % 2 ? '#a9866c' : '#b9967a', { seg: 7 }));
    if (!i) return;
    const [u, v] = P[i - 1], w = sandAt(u, v); // prettier-ignore
    for (const h of [0.86, 0.5]) for (let k = 0; k < 4; k++) {
      const p = (t) => [x + (u - x) * t, y + (w - y) * t + h - 0.4 * t * (1 - t), z + (v - z) * t];
      out.rod(p(k / 4), p((k + 1) / 4), 0.02, { m: 'thin', c: '#e6d3b0', s: null, seg: 5, open: 1 });
    } // prettier-ignore
  });
}
/** the creek that ends the place in the east: still water that never quite gets to the sea, with reeds */
export function creek(out) {
  const L = [[24.6, 15], [25.4, 9], [23.8, 3], [25.6, -3], [27.4, -9], [25.6, -13]]; // prettier-ignore
  const side = (k, w) => L.map(([x, z], i) => [x + k * (w + 0.5 * sin(i * 1.7)), z]);
  for (const [w, c, y] of [[2.6, C.sand3, 0.014], [2.1, C.wet, 0.02], [1.7, '#58b9bd', 0.026], [1.0, '#3b9db0', 0.032]]) {
    const a = side(-1, w), b = side(1, w); // prettier-ignore
    for (let i = 0; i < L.length - 1; i++) floorOn(out, [a[i], b[i], b[i + 1], a[i + 1]], c, y);
  }
  const r = dice(9);
  for (let i = 0; i < 46; i++) {
    const t = r.in(0, L.length - 1.01),
      k = floor(t),
      f = t - k,
      s = r() < 0.6 ? -1 : 1,
      x = L[k][0] + (L[k + 1][0] - L[k][0]) * f + s * r.in(1.9, 2.8),
      z = L[k][1] + (L[k + 1][1] - L[k][1]) * f;
    tuft(out, x, 0, z, r.in(0.8, 1.5), r.of([C.leaf, C.moss, C.leaf2]), i);
  }
}
/** a tuft of long grass that leans away from the wind: five blades, both sides drawn */
export function tuft(out, x, y, z, h, c, seed = 1, n = 6) {
  const r = dice(seed + 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI + r() * 0.8,
      l = h * r.in(0.65, 1),
      o = l * r.in(0.25, 0.75),
      w = 0.026 + h * 0.02,
      dx = cos(a), dz = sin(a), // prettier-ignore
      b = [x + dx * 0.05, y - 0.05, z + dz * 0.05],
      m = [x + dx * o * 0.38 - 0.05, y + l * 0.68, z + dz * o * 0.38 + 0.04],
      t = [x + dx * o - 0.16 * h, y + l, z + dz * o + 0.12 * h],
      s = [-dz * w, 0, dx * w],
      k = tone(c, r.in(-0.1, 0.3));
    out.poly([[b[0] - s[0], b[1], b[2] - s[2]], [b[0] + s[0], b[1], b[2] + s[2]], [m[0] + s[0] * 0.8, m[1], m[2] + s[2] * 0.8], [m[0] - s[0] * 0.8, m[1], m[2] - s[2] * 0.8]], { m: 'leaf', c: k, s: null, two: 1, lit: 1 }); // prettier-ignore
    out.poly([[m[0] - s[0] * 0.8, m[1], m[2] - s[2] * 0.8], [m[0] + s[0] * 0.8, m[1], m[2] + s[2] * 0.8], t], { m: 'leaf', c: tone(k, 0.12), s: null, two: 1, lit: 1 }); // prettier-ignore
  }
}
/** sails a long way out */
export function sails(out) {
  for (const [x, z, k, c, a] of [[34, -120, 1.5, '#ffffff', 0.4], [8, -170, 1.7, '#fff1d6', -0.3], [62, -210, 2.0, '#ffffff', 0.7], [-24, -235, 1.9, '#ffd9c4', 0.1]]) // prettier-ignore
    out.in(x, -0.2, z, a, (q) => {
      const g = { m: 'glow', s: null, two: 1 };
      q.poly([[-1.6 * k, 0, 0], [1.7 * k, 0, 0], [2.1 * k, 0.55 * k, 0], [-1.7 * k, 0.5 * k, 0]], { ...g, c: '#5d78a8' });
      q.poly([[0.1 * k, 0.8 * k, 0], [0.1 * k, 6 * k, 0], [-1.9 * k, 0.8 * k, 0]], { ...g, c });
      q.poly([[0.25 * k, 0.8 * k, 0.05], [1.9 * k, 0.8 * k, 0.05], [0.25 * k, 5.2 * k, 0.05]], { ...g, c: '#dbe8f4' });
    });
}
