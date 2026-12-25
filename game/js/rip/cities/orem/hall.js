// The building: tiled floor, four halls under painted vaults, the court with its timber, and the walls of the rooms at the ends. The roof is
// solid and has real holes: what lies on the floor is the sun. Pure, runs in node.
import { HUE, tone, mix, dice, beam, flat, rect, disc, floorOn, ring, pool, holdOn } from '../kit/draw.js';
import { C } from './look.js';
import { sign } from './signs.js';
import { stones, quilt, snowshoes } from './doorstep.js';
import { H, ARMS, STREAM, TREES, FOODS, POST } from './plan.js';
const { PI, cos, sin, abs, min, max, round, hypot, atan2 } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  glow = (out, pts, c, o) => out.poly(pts, { m: 'glow', c, s: null, two: 1, ...o });
/** a flat shape that shows its face to a point. So nobody has to think about which way round its corners go */
const LEDGE = 0.54; // how far the ledge over the shops stands out: one can run on it
export const face = (out, pts, eye, c, o) => {
  const [a, b, d] = pts,
    u = [0, 1, 2].map((i) => b[i] - a[i]),
    v = [0, 1, 2].map((i) => d[i] - a[i]),
    n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
    s = n[0] * (eye[0] - a[0]) + n[1] * (eye[1] - a[1]) + n[2] * (eye[2] - a[2]);
  out.poly(s < 0 ? [...pts].reverse() : pts, W(c, o));
};
/** a wall from [x, z] to [x, z], y0 to y1, seen from eye, solid behind it */
const up = (out, [x0, z0], [x1, z1], y0, y1, eye, c, o = {}) => {
  face(out, [[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]], eye, c); // prettier-ignore
  if (o.hard === 0) return;
  const t = 0.5,
    l = hypot(x1 - x0, z1 - z0),
    n = [(z1 - z0) / l, -(x1 - x0) / l],
    s = n[0] * (eye[0] - x0) + n[1] * (eye[2] - z0) > 0 ? -1 : 1;
  out.hardBox([(x0 + x1) / 2 + (n[0] * s * t) / 2, (y0 + y1) / 2, (z0 + z1) / 2 + (n[1] * s * t) / 2], [abs(x1 - x0) + abs(n[0]) * t, y1 - y0, abs(z1 - z0) + abs(n[1]) * t], { s: 'house' }); // prettier-ignore
};
/** a flat ceiling with holes [x0, z0, x1, z1], each with a well, bars and snow lying round the glass. y as a function of x: a sloping one */
const ceiling = (out, [x0, z0, x1, z1], y, holes, c, o = {}) => {
  const Y = typeof y === 'function' ? y : () => y,
    cut = (a, b, i) => [...new Set([a, b, ...holes.flatMap((h) => [h[i], h[i + 2]])])].filter((v) => v >= a && v <= b).sort((p, q) => p - q), // prettier-ignore
    X = cut(x0, x1, 0),
    Z = cut(z0, z1, 1),
    eye = [(x0 + x1) / 2, 0, (z0 + z1) / 2];
  for (let i = 0; i < X.length - 1; i++) {
    let run = null;
    const flush = () => run !== null && run[1] > run[0] && face(out, [[X[i], Y(X[i]), run[0]], [X[i + 1], Y(X[i + 1]), run[0]], [X[i + 1], Y(X[i + 1]), run[1]], [X[i], Y(X[i]), run[1]]], eye, c); // prettier-ignore
    for (let j = 0; j < Z.length - 1; j++) {
      const [mx, mz] = [(X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2],
        open = holes.some((h) => mx > h[0] && mx < h[2] && mz > h[1] && mz < h[3]);
      if (open) flush(), (run = null);
      else run = run ? [run[0], Z[j + 1]] : [Z[j], Z[j + 1]];
    }
    flush();
  }
  for (const h of holes) sky(out, h, Y, h[4] ?? 0.5, o);
  out.hardBox([(x0 + x1) / 2, max(Y(x0), Y(x1)) + 0.21, (z0 + z1) / 2], [x1 - x0, 0.4, z1 - z0], { s: 'house' });
};
/** one opening in the roof: its well, the bars, and snow along its edges */
const sky = (out, [a, p, b, q], Y, up, o = {}) => {
  const e = [(a + b) / 2, 0, (p + q) / 2],
    c = o.inner || C.tile,
    T = (x) => Y(x) + up;
  for (const [u, v] of [
    [
      [a, p],
      [b, p],
    ],
    [
      [b, p],
      [b, q],
    ],
    [
      [b, q],
      [a, q],
    ],
    [
      [a, q],
      [a, p],
    ],
  ]) {
    // prettier-ignore
    face(out, [[u[0], Y(u[0]), u[1]], [v[0], Y(v[0]), v[1]], [v[0], T(v[0]), v[1]], [u[0], T(u[0]), u[1]]], [e[0], Y(e[0]) + up / 2, e[2]], c); // prettier-ignore
  }
  const n = o.bars?.[0] ?? max(1, round((b - a) / 1.1)),
    m = o.bars?.[1] ?? max(1, round((q - p) / 1.1)),
    B = (u, v) => out.rod(u, v, 0.045, { m: 'metal', c: '#f3e4da', s: null, seg: 4 });
  for (let i = 1; i < n; i++) B([a + ((b - a) * i) / n, T(a + ((b - a) * i) / n), p], [a + ((b - a) * i) / n, T(a + ((b - a) * i) / n), q]); // prettier-ignore
  for (let i = 1; i < m; i++) B([a, T(a), p + ((q - p) * i) / m], [b, T(b), p + ((q - p) * i) / m]);
  // snow has slid into the corners of the glass
  const r = dice(a * 7 + q * 3 + 50),
    k = min(b - a, q - p) * 0.16;
  for (const [x, z, sx, sz] of [
    [a, p, 1, 1],
    [b, p, -1, 1],
    [a, q, 1, -1],
    [b, q, -1, -1],
  ]) {
    // prettier-ignore
    const u = k * r.in(0.8, 2.4),
      w = k * r.in(0.8, 2.2),
      y = T(x) + 0.03;
    glow(out, [[x, y, z], [x + sx * u, y, z], [x + sx * u * 0.55, y, z + sz * w * 0.35], [x + sx * u * 0.2, y, z + sz * w * 0.7], [x, y, z + sz * w]], '#f6f2ff'); // prettier-ignore
  }
};
/** small tiles, large tiles, tiles on their side, in sand, clay and cream: the same six over and over, and nobody notices */
export function floor(out) {
  const { w, c } = H,
    S = STREAM,
    slab = (x0, z0, x1, z1, y = 0) => out.span([x0, y - 0.5, z0], [x1, y, z1], { m: 'ground', c: C.sand, s: 'ground', skip: 'XxyzZ' }); // prettier-ignore
  slab(S.w1, -26.2, 21.4, 17.4);
  slab(-25, -8, S.w0, 8);
  // flags of stone in courses along every hall, no two the same length; along the walls they lie in the shade of the ledge
  const r = dice(77),
    rooms = [
      [-c, -c, c, c, 0],
      [-w, c, w, 17, 1],
      [-w, -14.6, w, -c, 1],
      [-14.5, -w, -c, w, 0],
      [c, -w, 12, w, 0],
      [S.w1, S.z0, S.x1, S.z1, 1],
      [S.x0, S.z0, S.w0, S.z1, 1],
      [TREES.x0, TREES.z0, TREES.x1, TREES.z1, 0],
    ];
  for (const [x0, z0, x1, z1, turn] of rooms) {
    const [u0, v0, u1, v1] = turn ? [z0, x0, z1, x1] : [x0, z0, x1, z1],
      n = round((v1 - v0) / 0.92);
    for (let j = 0; j < n; j++) {
      const [a, b] = [v0 + ((v1 - v0) * j) / n, v0 + ((v1 - v0) * (j + 1)) / n];
      for (let u = u0 - r() * 0.8; u < u1 - 0.05; ) {
        const l = r.in(0.75, 1.75),
          p = max(u0, u),
          q = u1 - u - l < 0.35 ? u1 : u + l,
          [mu, mv] = [(p + q) / 2, (a + b) / 2],
          [mx, mz] = turn ? [mv, mu] : [mu, mv],
          wall = min(mv - v0, v1 - mv, x0 === -c && x1 === c ? min(mu - u0, u1 - mu) + (abs(mv) < w ? 9 : 0) : 9),
          k = tone(r.of(C.flags), wall < 0.75 ? -0.15 : r() > 0.92 ? -0.07 : 0),
          g = 0.014;
        u = q === u1 ? u1 : u + l;
        if (hypot(mx, mz) < 2.6 || q - p < 0.1) continue;
        floorOn(out, turn ? rect(a + g, p + g, b - g, q - g) : rect(p + g, a + g, q - g, b - g), k, 0.004);
      }
    }
  }
  // round the bowl: a flower with three petals, the lily of this valley, in rings of stone
  ring(out, 0, 0, 0, 3.0, C.tile, 0.008, { n: 40 });
  ring(out, 0, 0, 3.0, 3.24, '#5f9a6a', 0.01, { n: 40 });
  ring(out, 0, 0, 3.24, 3.5, C.clay, 0.009, { n: 40 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 2 * PI - PI / 2,
      q = (u, v) => [cos(a) * u - sin(a) * v, sin(a) * u + cos(a) * v],
      P = (r, k) => [q(0.6, 0), q(1.4, k * 0.75), q(2.1, k), q(2.6, k * 0.6), q(r, 0), q(2.6, -k * 0.6), q(2.1, -k), q(1.4, -k * 0.75)]; // prettier-ignore
    floorOn(out, P(2.92, 0.95), '#c9b6ea', 0.012);
    floorOn(out, P(2.45, 0.46), C.butter, 0.015);
  }
  ring(out, 0, 0, 1.2, 1.46, '#8a5fa6', 0.018, { n: 32 });
  // the food court: dark, polished boards
  const F = FOODS;
  floorOn(out, rect(F.x0, F.z0, F.x1, F.z1), C.dark, 0.004);
  for (let i = 0; i < 9; i += 2) floorOn(out, rect(F.x0 + i, F.z0, F.x0 + i + 1, F.z1), C.dark2, 0.007);
  floorOn(out, rect(F.x0, -w, F.x0 + 0.24, w), C.tile, 0.01);
}
/** one hall. z 0 is the court, it runs to -l */
export function arm(out, { l, y, r, end, bands, windows }) {
  const { w } = H,
    n = 10,
    P = Array.from({ length: n + 1 }, (_, i) => [-w * cos((i * PI) / n), y + r * sin((i * PI) / n)]),
    eye = [0, 2, -l / 2],
    k = l / bands;
  for (let j = 0; j < bands; j++) {
    const z0 = -j * k,
      z1 = z0 - k,
      open = j % 2 === 0,
      c = open ? C.vault : C.vault2,
      m = 0.16;
    for (let i = 0; i < n; i++) {
      const [a, b] = [P[i], P[i + 1]],
        mid = i >= n / 2 - 2 && i < n / 2 + 2,
        q = (u, v) => face(out, [[a[0], a[1], u], [b[0], b[1], u], [b[0], b[1], v], [a[0], a[1], v]], eye, i < n / 2 ? c : tone(c, -0.07)); // prettier-ignore
      if (open && mid) q(z0, z0 - m), q(z1 + m, z1);
      else q(z0, z1);
    }
    if (open) {
      const a = P[n / 2 - 2],
        t = y + r + 0.5,
        [x0, x1] = [a[0], -a[0]],
        [p, q] = [z1 + m, z0 - m];
      for (const x of [x0, x1]) face(out, [[x, a[1], p], [x, a[1], q], [x, t, q], [x, t, p]], [0, t - 0.2, (p + q) / 2], C.tile); // prettier-ignore
      for (const z of [p, q]) face(out, [...P.slice(n / 2 - 2, n / 2 + 3).map(([u, v]) => [u, v, z]), [x1, t, z], [x0, t, z]], [0, t - 0.2, (p + q) / 2], C.tile); // prettier-ignore
      sky(out, [x0, p, x1, q], () => t, 0.02, {});
    }
  }
  // the vault is solid, piece by piece along its curve: nobody climbs through it onto the backs of the shops
  for (let i = 0; i < n; i++) {
    const [a, b] = [P[i], P[i + 1]],
      d = [b[0] - a[0], b[1] - a[1]],
      m = hypot(...d),
      o = i % (n - 1) ? 0.27 : 0.33; // by the walls a little further out: there one stands on the ledge with the head just under it
    out.hardBox([(a[0] + b[0]) / 2 - (d[1] / m) * o, (a[1] + b[1]) / 2 + (d[0] / m) * o, -l / 2], [m + 0.24, 0.5, l], { s: 'house', roll: atan2(d[1], d[0]) }); // prettier-ignore
  }
  // ribs of wood across
  for (let j = 0; j <= bands; j++) {
    const z = max(-l + 0.15, min(-0.15, -j * k)),
      d = 0.15;
    for (let i = 0; i < n; i++) {
      const s = (p) => [p[0] * 0.965, y + (p[1] - y) * 0.9 - 0.02],
        [a, b, A, B] = [P[i], P[i + 1], s(P[i]), s(P[i + 1])];
      face(
        out,
        [
          [...A, z + d],
          [...B, z + d],
          [...B, z - d],
          [...A, z - d],
        ],
        eye,
        C.rib,
      );
      for (const e of [1, -1]) face(out, [[...a, z + d * e], [...b, z + d * e], [...B, z + d * e], [...A, z + d * e]], [0, y, z + 9 * e], tone(C.rib, e > 0 ? -0.12 : -0.2)); // prettier-ignore
    }
  }
  // the walls over the shops, a ledge, and in the tall hall a row of windows with lamps between them
  for (const s of [-1, 1]) {
    up(out, [s * w, 0], [s * w, -l], H.low - 0.12, y, eye, C.plaster);
    out.span([s > 0 ? w - LEDGE : -w, H.low - 0.14, -l], [s > 0 ? w : -w + LEDGE, H.low + 0.02, LEDGE], { m: 'wall', c: C.plaster2, s: 'stone', skip: s > 0 ? 'zX' : 'zx' }); // prettier-ignore
    { const [p, q] = [s * w, s * (w - LEDGE)]; face(out, [[p, H.low - 0.145, -l], [q, H.low - 0.145, -l], [q, H.low - 0.145, LEDGE], [p, H.low - 0.145, LEDGE]], [0, -99, 0], C.under); } // prettier-ignore
    // whoever jumps can hold on to the ledge, all along the hall
    out.in(s * w, 0, -l / 2, (-s * PI) / 2, (q) => holdOn(q, -l / 2 + 0.2, l / 2 - 0.2, H.low + 0.02, LEDGE + 0.01));
    if (windows)
      for (let i = 0; i < 4; i++) {
        const z = -0.75 - i * ((l - 1.5) / 3);
        face(out, [[s * (w - 0.01), 3.75, z - 0.36], [s * (w - 0.01), 3.75, z + 0.36], [s * (w - 0.01), 4.9, z + 0.36], [s * (w - 0.01), 4.9, z - 0.36]], eye, '#dbe8f2', { m: 'glow' }); // prettier-ignore
        out.box([s * (w - 0.02), 4.33, z], [0.03, 1.15, 0.05], W(C.plaster2));
        if (i < 3) bells(out, s * (w - 0.18), 4.3, z - (l - 1.5) / 6, 1);
      }
  }
  // the walls at both ends, over the arch
  for (const [z, t, s] of [
    [0, H.wall, 1],
    [-l, end, -1],
  ])
    for (let i = 0; i < n; i++) if (t > max(P[i][1], P[i + 1][1])) face(out, [[...P[i], z], [...P[i + 1], z], [P[i + 1][0], t, z], [P[i][0], t, z]], [0, 3, z + s * 9], s > 0 ? C.sun : C.plaster); // prettier-ignore
  for (const [z, t] of [[-0.25, H.wall], [-l + 0.25, end]]) if (t > y + r + 0.3) out.hardBox([0, (y + r + t + 1) / 2, z], [w * 2, t + 1 - y - r, 0.5], { s: 'house' }); // prettier-ignore
  out.hardBox([0, y + r + 0.9, -l / 2], [w * 2 + 1, 0.4, l], { s: 'house' });
}
/** glass bells with light in them, side by side. n of them */
export const bells = (out, x, y, z, n = 1, c = '#ffe9b0') => {
  for (let i = 0; i < n; i++) {
    const u = x + (i - (n - 1) / 2) * 0.26;
    out.lathe([u, y, z], [[0.03, -0.1], [0.075, -0.06], [0.11, 0.08], [0, 0.09]], { m: 'glow', c, s: null, seg: 9 }); // prettier-ignore
    out.lathe(
      [u, y - 0.1, z],
      [
        [0.02, -0.05],
        [0.045, 0],
        [0, 0.02],
      ],
      { m: 'metal', c: C.plate, s: null, seg: 6 },
    );
  }
};
const QUILTS = [['#24407f', '#fff1d6', '#e8443f', '#ffc24a', '#2f8f88'], ['#7a2a48', '#ffe0c8', '#2f5f9f', '#e8765a', '#ffc24a'], ['#1f6350', '#fff1d6', '#e8a02f', '#c93a4a', '#3f8fe0'], ['#3f2f68', '#f7e6d0', '#e8447a', '#5fb8a8', '#ffc24a']]; // prettier-ignore
/** the court: its walls over the shops, its ceiling with five openings */
export function court(out) {
  const { w, c, wall, ceil, top } = H,
    eye = [0, 3, 0],
    f = 0.8;
  for (let i = 0; i < 4; i++)
    out.in(0, 0, 0, (i * PI) / 2, (q) => {
      for (const s of [-1, 1]) {
        up(q, [s * w, -c], [s * c, -c], H.low - 0.12, 4.5, eye, mix(C.sun, '#7a4a5f', 0.42));
        up(q, [s * w, -c], [s * c, -c], 4.5, wall, eye, C.sun);
        q.span([s > 0 ? w : -c, H.low - 0.14, -c], [s > 0 ? c : -w, H.low + 0.02, -c + LEDGE], {
          m: 'wall',
          c: C.timber2,
          s: 'stone',
          skip: 'z',
        });
        holdOn(q, s > 0 ? w + 0.1 : -c + 0.6, s > 0 ? c - 0.6 : -w - 0.1, H.low + 0.02, -c + LEDGE + 0.01);
        beam(q, [s > 0 ? w : -c, 4.42, -c], [s > 0 ? c : -w, 4.56, -c + 0.07], C.rib, { skip: s > 0 ? 'zX' : 'zx' });
        face(q, [[s > 0 ? w : -c, H.low - 0.145, -c], [s > 0 ? c : -w, H.low - 0.145, -c], [s > 0 ? c : -w, H.low - 0.145, -c + LEDGE], [s > 0 ? w : -c, H.low - 0.145, -c + LEDGE]], [0, -99, 0], C.under); // prettier-ignore
        for (const x of [w + 0.14, c - 0.12]) beam(q, [s * x - 0.12, H.low, -c], [s * x + 0.12, wall, -c + 0.12], C.timber2, { skip: 'zyY' }); // prettier-ignore
        beam(q, [s > 0 ? w : -c, wall - 0.2, -c], [s > 0 ? c : -w, wall, -c + 0.14], C.timber2, { skip: 'z' });
        // what this valley is proud of: quilts, and things for the snow
        q.in(s * (w + c) * 0.5, 0, -c, 0, (g) => (i + (s > 0)) % 2 ? quilt(g, 0, 5.45, 1.5, (i + 2) % 2, QUILTS[(i * 2 + (s > 0)) % 4]) : snowshoes(g, 0, 5.4, 1.05)); // prettier-ignore
        bells(q, s * (w + 0.55), 4.12, -c + 0.2, 2);
      }
      face(q, [[-c, wall, -c], [c, wall, -c], [c - f, ceil, -c + f], [-c + f, ceil, -c + f]], eye, '#c3a5c9'); // prettier-ignore
      // solid like the walls: from the beams one can reach up here
      q.hardBox([0, (wall + ceil) / 2 + 0.18, -c + f / 2 - 0.18], [c * 2, 0.5, hypot(f, ceil - wall) + 0.3], { s: 'house', pitch: -PI / 4 }); // prettier-ignore
      q.hardBox([0, ceil, -c - 0.25], [c * 2, 1.6, 0.5], { s: 'house' });
    });
  const k = [3.1, 4.7, 7.5];
  ceiling(out, [-c + f, -c + f, c - f, c - f], ceil, [[-k[0], -k[0], k[0], k[0], top - ceil], [-k[2], -k[2], -k[1], -k[1]], [k[1], -k[2], k[2], -k[1]], [-k[2], k[1], -k[1], k[2]], [k[1], k[1], k[2], k[2]]], '#d3b9d6', { inner: '#fbe6bc' }); // prettier-ignore
}
/** one of the four posts: a foot of stacked stone, four timbers that lean together, plates of iron. 0, 0, 0 its foot */
export function post(out) {
  const { foot } = POST,
    { ceil } = H,
    A = 0.66, // half as wide as the foot is on the floor
    B = 0.5,
    half = (y) => A + ((B - A) * y) / foot;
  // stones laid by hand, four sides, each side its own
  for (let e = 0; e < 4; e++)
    out.in(0, 0, 0, (e * PI) / 2, (q) => {
      const P = (x, y, z) => [x * (half(y) / A), y, half(y) - 0.05 + z],
        o = { poly: (pts, k) => q.poly(pts.map((p) => P(...p)), { ...k, m: 'mark' }) }; // prettier-ignore
      stones(o, [-A, 0, A, foot], C.stones, 5 + e * 7 + (out.f.x > 0 ? 3 : 0) + (out.f.z > 0 ? 40 : 0), { rows: 7 });
    });
  // the stones throw no shadow of their own, a plain block inside them does
  out.span([-B + 0.09, 0, -B + 0.09], [B - 0.09, foot - 0.1, B - 0.09], W(C.stones[4]));
  // moss and a skirt of shade where it meets the floor
  floorOn(out, disc(0, 0, 1.0, 18), '#c4a698', 0.012);
  out.span([-B + 0.04, foot - 0.1, -B + 0.04], [B - 0.04, foot, B - 0.04], W(C.stones[4]));
  for (const [y0, y1] of [[0, 0.6], [0.6, 1.2], [1.2, foot]]) out.hardBox([0, (y0 + y1) / 2, 0], [half(y1) * 2, y1 - y0, half(y1) * 2], { s: 'stone' }); // prettier-ignore
  // the timbers
  const t = 0.17,
    top = ceil + 0.4;
  for (const [i, [sx, sz]] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].entries()) {
    // prettier-ignore
    const a = [sx * 0.27, foot, sz * 0.27],
      b = [sx * 0.19, top, sz * 0.19],
      K = (p, u, v) => [p[0] + u * t, p[1], p[2] + v * t];
    for (const [u, v, c] of [
      [0, 1, 0.06],
      [1, 0, -0.08],
      [0, -1, -0.16],
      [-1, 0, 0],
    ]) {
      // prettier-ignore
      const l = [u - v, v + u],
        m = [u + v, v - u];
      face(out, [K(a, ...l), K(a, ...m), K(b, ...m), K(b, ...l)], [a[0] + u * 9, 4, a[2] + v * 9], tone(i % 2 ? C.timber : mix(C.timber, C.timber2, 0.2), c)); // prettier-ignore
    }
  }
  out.box([0, (foot + top) / 2, 0], [0.2, top - foot, 0.2], W('#6b4a63', { skip: 'yY' }));
  out.hardBox([0, (foot + top) / 2, 0], [0.8, top - foot, 0.8], { s: 'wood' });
  for (const y of [foot + 0.12, 3.6, 5.3, 7.85]) out.box([0, y, 0], [0.9 - y * 0.03, 0.26, 0.9 - y * 0.03], W(C.plate, { skip: 'yY' })); // prettier-ignore
  for (let e = 0; e < 4; e++) out.in(0, 0, 0, (e * PI) / 2, (q) => bells(q, 0, 2.35, 0.56, 2));
}
/** boards across a pair of beams, for whoever changes the lamps. Some are missing, one lies crooked */
const planks = (q, l, y, z) => {
  const r = dice(z * 9 + y * 100);
  for (let x = -l + 0.2; x < l - 0.2; x += 0.3)
    if (abs(abs(x) - POST.at) > 0.5 && r() > 0.12) q.box([x, y - 0.03, z], [0.2 + r() * 0.05, 0.045, 0.78], W(tone(C.timber, r.in(-0.25, 0.05)), { yaw: r.in(-0.06, 0.06) })); // prettier-ignore
  q.hardBox([0, y - 0.2, z], [l * 2, 0.4, 0.92], { s: 'wood' });
};
/** the beams that hold the four posts together, two and two, and lie on the walls */
export function beams(out) {
  const { at } = POST,
    { c } = H,
    pair = (q, l, y, z, h, k) => {
      for (const s of [-1, 1]) {
        const m = z + s * 0.36;
        q.span([-l, y - h / 2, m - 0.09], [l, y + h / 2, m + 0.09], W(k));
        face(q, [[-l, y - h / 2 - 0.004, m - 0.09], [l, y - h / 2 - 0.004, m - 0.09], [l, y - h / 2 - 0.004, m + 0.09], [-l, y - h / 2 - 0.004, m + 0.09]], [0, -99, m], C.under); // prettier-ignore
        for (const x of [-at, at]) q.box([x, y, m + s * 0.105], [0.5, h * 0.72, 0.02], W(C.plate));
      }
    };
  for (const turn of [0, 1])
    out.in(0, 0, 0, (turn * PI) / 2, (q) => {
      for (const s of [-1, 1]) {
        pair(q, c, 5.3 + turn * 0.42, s * at, 0.4, C.timber), planks(q, c, 5.5 + turn * 0.42, s * at);
        pair(q, c, 7.9 + turn * 0.3, s * at, 0.3, mix(C.timber, C.timber2, 0.35));
      }
    });
}
/** a ribbon of dark brass that winds down over the bowl, with bells of glass */
export function lamp(out) {
  const N = 60,
    B = 17,
    at = (t) => {
      const a = t * 2 * PI * 2.6,
        r = 1.95 - t * 1.25;
      return [cos(a) * r, 5.3 + t * 3.1, sin(a) * r];
    },
    m = { m: 'metal', c: '#5f4660', s: null };
  // a flat band on edge, with a bar along its foot
  for (let i = 0; i < N; i++) {
    const [a, b] = [at(i / N), at((i + 1) / N)];
    out.rod(a, b, 0.045, { ...m, seg: 5, open: 1 });
    out.poly([[a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1] + 0.16, b[2]], [a[0], a[1] + 0.16, a[2]]], W('#7a5a6c', { two: 1 })); // prettier-ignore
  }
  for (let i = 0; i < B; i++) {
    const [x, y, z] = at((i / (B - 1)) * 0.98);
    out.rod([x, y, z], [x, y - 0.16, z], 0.014, { ...m, m: 'thin', seg: 3, open: 1 });
    // a glass bell, larger than those on the posts
    out.lathe([x, y - 0.42, z], [[0.03, -0.06], [0.1, 0], [0.17, 0.2], [0.14, 0.26], [0, 0.27]], { m: 'glow', c: i % 2 ? '#fff0c4' : '#ffe6a8', s: null, seg: 10 }); // prettier-ignore
    out.lathe(
      [x, y - 0.17, z],
      [
        [0.09, 0],
        [0.05, 0.06],
        [0, 0.07],
      ],
      { ...m, seg: 8 },
    );
  }
  for (const t of [0.0, 0.13, 0.26, 0.9]) { const [x, y, z] = at(t); out.rod([x, y + 0.1, z], [x * 0.25, 10.35, z * 0.25], 0.014, { m: 'thin', c: C.plate, s: null, seg: 3, open: 1 }); } // prettier-ignore
}
/** the doors one comes in by. 0, 0, 0 their middle, +z the hall */
export function gate(out, [w, h]) {
  const a = w / 2,
    n = 10,
    eye = [0, 2, 9],
    D = 2.3,
    t = 2.65;
  // round the doors: warm wood below, plaster above, and a fan of glass over it all
  for (const s of [-1, 1]) up(out, [s * D, 0], [s * a, 0], 0, t, eye, '#e8955a');
  face(
    out,
    [
      [-a, t, 0],
      [a, t, 0],
      [a, t + 0.35, 0],
      [-a, t + 0.35, 0],
    ],
    eye,
    C.timber,
  );
  const F = [];
  for (let i = 0; i <= n; i++) F.push([-2.7 * cos((i * PI) / n), t + 0.45 + 1.55 * sin((i * PI) / n)]);
  const O = Array.from({ length: n + 1 }, (_, i) => [-a * cos((i * PI) / n), i % n ? h : t + 0.35]);
  for (let i = 0; i < n; i++) face(out, [[...F[i], 0], [...F[i + 1], 0], [min(a, max(-a, O[i + 1][0])), O[i + 1][1], 0], [min(a, max(-a, O[i][0])), O[i][1], 0]], eye, C.plaster); // prettier-ignore
  for (const s of [-1, 1]) face(out, [[s * 2.7, t + 0.45, 0], [s * a, t + 0.35, 0], [s * 2.7, t + 0.35, 0]], eye, C.plaster), face(out, [[s * a, t + 0.35, 0], [s * a, h, 0], [s * a * 0.951, h, 0]], eye, C.plaster); // prettier-ignore
  for (let i = 0; i < n; i++) out.rod([...F[i], 0.03], [...F[i + 1], 0.03], 0.07, W(C.timber, { seg: 5 }));
  for (let i = 1; i < n; i += 2) out.rod([0, t + 0.45, 0], [...F[i], 0], 0.03, W(C.timber, { seg: 4 }));
  out.span([-2.75, t + 0.35, -0.04], [2.75, t + 0.48, 0.08], W(C.timber));
  // four doors of glass
  for (let i = 0; i <= 4; i++) out.span([-D + i * 1.15 - 0.06, 0, -0.06], [-D + i * 1.15 + 0.06, t, 0.05], W(C.timber2, { skip: 'yY' })); // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const x = -D + i * 1.15;
    out.span([x, 0, -0.04], [x + 1.15, 0.26, 0.03], W(C.timber, { skip: 'yxX' }));
    out.span([x, t - 0.14, -0.04], [x + 1.15, t, 0.03], W(C.timber, { skip: 'YxX' }));
    out.box([x + (i % 2 ? 0.2 : 0.95), 1.05, 0.06], [0.04, 0.5, 0.04], { m: 'metal', c: C.butter, s: null });
    out.poly([[x + 0.06, 0.26, 0], [x + 1.09, 0.26, 0], [x + 1.09, t - 0.14, 0], [x + 0.06, t - 0.14, 0]], { m: 'pane', c: '#e6f2ff', s: null, two: 0 }); // prettier-ignore
  }
  out.hardBox([0, h / 2, -0.25], [w, h, 0.4], { s: 'house' });
  // the mat, wet from all the boots
  floorOn(out, rect(-2.2, 0.15, 2.2, 1.7), '#7a5a86', 0.012);
  for (let i = 0; i < 7; i++) floorOn(out, rect(-2.1, 0.24 + i * 0.2, 2.1, 0.33 + i * 0.2), '#684a76', 0.015);
}
const roofOver = (x) => FOODS.h + ((FOODS.h1 - FOODS.h) * (x - FOODS.x0)) / (FOODS.x1 - FOODS.x0);
/** the shells of the three rooms: whatever is above the shops, and what stands between them */
export function rooms(out) {
  // the short hall to the food court has no shops: plain walls, dark boards up to the hip
  for (const e of [-1, 1]) {
    const eye = [10.5, 2, 0],
      z = e * H.w;
    up(out, [H.c, z], [FOODS.x0, z], 0, H.low, eye, C.plaster);
    out.span([H.c, 0, min(z, z - e * 0.05)], [FOODS.x0, 1.0, max(z, z - e * 0.05)], W(C.timber2));
    for (let x = H.c + 0.18; x < FOODS.x0 - 0.2; x += 0.44) face(out, [[x, 0.14, z - e * 0.056], [x + 0.36, 0.14, z - e * 0.056], [x + 0.36, 0.9, z - e * 0.056], [x, 0.9, z - e * 0.056]], eye, '#8d6f68'); // prettier-ignore
    out.span([H.c, 1.0, min(z, z - e * 0.09)], [FOODS.x0, 1.06, max(z, z - e * 0.09)], W(C.frame));
  }
  const { w, low } = H,
    S = STREAM,
    T = TREES,
    F = FOODS,
    b = low - 0.12;
  // beside the doors, where the shops end
  for (const [x, z] of [[-w, 14.4], [w, 15]]) up(out, [x, z], [x, 17], 0, b, [0, 2, 15], '#f0a868'), beam(out, [min(x, x * 0.985), 1.1, z], [max(x, x * 0.985), 1.2, 17], C.timber, { skip: 'zZ' }); // prettier-ignore
  // the stream
  {
    const eye = [-17.5, 2, 0];
    for (const s of [-1, 1]) up(out, [S.x1, s * w], [S.x1, s * S.z1], 0, S.h, eye, C.plaster), up(out, [S.x0, s * S.z1], [S.x1, s * S.z1], s > 0 ? b : 0, S.h, eye, s > 0 ? C.plaster : C.plaster2); // prettier-ignore
    ceiling(out, [S.x0, S.z0, S.x1, S.z1], S.h, [[-20.4, -2.8, -17.0, 2.0], [-20.4, 2.9, -17.0, 4.9]], '#cfc0e6'); // prettier-ignore
  }
  // the trees
  {
    const eye = [0, 2, -20];
    for (const s of [-1, 1]) {
      up(out, [s * w, T.z1], [s * T.x1, T.z1], 0, T.h, eye, C.plaster);
      up(out, [s * T.x1, T.z0], [s * T.x1, T.z1], b, T.h, eye, C.plaster);
      up(out, [s * T.x1, s < 0 ? -15.6 : -16.2], [s * T.x1, T.z1], 0, b, eye, C.plaster);
      up(out, [s * T.x1, T.z0], [s * T.x1, -24], 0, b, eye, C.plaster);
      for (const z of [-15.0, -18.4, -21.8, -25.2]) out.span([min(s * T.x1, s * (T.x1 - 0.14)), b, z - 0.12], [max(s * T.x1, s * (T.x1 - 0.14)), T.h, z + 0.12], W(C.timber2)); // prettier-ignore
      for (const y of [b + 0.02, 5.2])
        out.span(
          [min(s * T.x1, s * (T.x1 - 0.16)), y, T.z0],
          [max(s * T.x1, s * (T.x1 - 0.16)), y + 0.2, T.z1],
          W(C.timber2),
        );
    }
    ceiling(
      out,
      [T.x0, T.z0, T.x1, T.z1],
      T.h,
      [
        [-4.4, -20.6, 0.4, -15.8],
        [2.6, -20.6, 5.2, -15.8],
      ],
      C.vault,
    );
  }
  // the food court: its roof rises towards the mountains
  {
    const eye = [16, 2, 0],
      y = (x) => F.h + ((F.h1 - F.h) * (x - F.x0)) / (F.x1 - F.x0);
    for (const s of [-1, 1]) {
      const z = s * F.z1;
      up(out, [F.x0, s * w], [F.x0, z], 0, F.h, eye, C.plaster);
      face(
        out,
        [
          [F.x0, b, z],
          [F.x1, b, z],
          [F.x1, F.h1, z],
          [F.x0, F.h, z],
        ],
        eye,
        C.plaster,
      );
      out.hardBox([(F.x0 + F.x1) / 2, 5.6, z + s * 0.25], [F.x1 - F.x0, 4.6, 0.5], { s: 'house' });
      // rafters of wood stick out over the counters
      for (let x = F.x0 + 0.5; x < F.x1; x += 1.1) out.box([x, 3.75, z - s * 0.45], [0.16, 0.2, 0.9], W(C.timber, { pitch: s * 0.22 })); // prettier-ignore
      out.box([(F.x0 + F.x1) / 2, 3.72, z - s * 0.86], [F.x1 - F.x0, 0.2, 0.16], W(C.timber2));
      for (const x of [F.x0 + 0.08, 16.5, F.x1 - 0.12]) out.box([x, (b + roofOver(x)) / 2, z - s * 0.06], [0.2, roofOver(x) - b, 0.14], W(C.timber2)); // prettier-ignore
      for (const [x0, x1] of [[F.x0, 12.4], [20.8, F.x1]]) up(out, [x0, z], [x1, z], 0, b, eye, C.plaster); // prettier-ignore
    }
    const cols = [[13.4, 15.6], [16.2, 18.2], [18.8, 20.6]],
      strips = [[-6.6, -2.4], [-1.9, 1.9], [2.4, 6.6]]; // prettier-ignore
    ceiling(out, [F.x0, F.z0, F.x1, F.z1], y, cols.flatMap(([p, q]) => strips.map(([u, v]) => [p, u, q, v, 0.25])), '#dcd6ea', { inner: '#c9c3e0', bars: [1, 3] }); // prettier-ignore
    // the wall of windows
    const X = F.x1,
      K = 0.5;
    up(out, [X, F.z0], [X, F.z1], 0, K, eye, C.timber2, { hard: 0 });
    beam(out, [X - 0.3, K - 0.04, F.z0], [X, K + 0.04, F.z1], C.timber, { skip: 'X' });
    out.hardBox([X - 0.15, (K + 0.04) / 2, 0], [0.3, K + 0.04, F.z1 * 2], { s: 'wood' });
    out.hardBox([X + 0.2, 4.2, 0], [0.4, 8.4, F.z1 * 2], { s: 'house' });
    for (let i = 0; i <= 10; i++) { const z = F.z0 + (i * F.z1 * 2) / 10; out.box([X - 0.03, (K + F.h1) / 2, z], [0.1, F.h1 - K, i % 5 ? 0.06 : 0.14], W(C.steel, { skip: 'yY' })); } // prettier-ignore
    for (const h of [2.7, 5.2]) out.box([X - 0.03, h, 0], [0.09, 0.07, F.z1 * 2], W(C.steel, { skip: 'zZ' }));
  }
}
/** steel that spreads like a tree and holds the roof up. y: the roof over a point */
export function steel(out) {
  const F = FOODS,
    roof = (x) => F.h + ((F.h1 - F.h) * (out.f.x + x - F.x0)) / (F.x1 - F.x0) - 0.05,
    m = { m: 'wall', s: null, seg: 6, open: 1 };
  out.lathe([0, 0, 0], [[0.42, 0], [0.38, 0.9], [0.44, 0.9, C.stones[4]], [0.44, 1.0, C.stones[4]], [0, 1.0, C.stones[4]]], W(C.stones[1], { seg: 10 })); // prettier-ignore
  out.hard({ t: 'cyl', c: out.P(0, 0.5, 0), r: 0.42, h: 0.5 }, { s: 'stone' });
  out.rod([0, 0.9, 0], [0, 3.5, 0], 0.13, { ...m, c: C.steel, s: 'metal', seg: 8 });
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * 2 * PI,
      l = i % 2 ? 2.5 : 1.7,
      x = cos(a) * l,
      z = sin(a) * l,
      mid = [x * 0.5, 3.45 + (roof(x * 0.5) - 3.45) * 0.62, z * 0.5];
    out.rod([0, 3.4, 0], mid, 0.075, { ...m, c: i % 2 ? C.steel : '#8f9abb' });
    for (const d of [-0.32, 0.32]) out.rod(mid, [cos(a + d) * l, roof(cos(a + d) * l), sin(a + d) * l], 0.05, { ...m, c: i % 2 ? '#bcc6da' : C.steel, seg: 5 }); // prettier-ignore
  }
  out.lathe(
    [0, 3.36, 0],
    [
      [0.15, 0],
      [0.24, 0.06],
      [0.2, 0.2],
      [0, 0.22],
    ],
    W('#8f9abb', { seg: 10 }),
  );
}
export { up, ceiling, ring, flat, disc, HUE, pool, holdOn, sign, round };
