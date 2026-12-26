// Everything of cloth, and what hangs on strings. Pure, runs in node: each maker draws and makes solid in one go.
//   out.in(x, y, z, turn, (q) => clothTable(q, [1.8, 0.9, 0.75], 'gingham red'))       turn in radians
//   clothTable(out, [w, d, h], pattern, { drop, runner: [pattern, width, tint], across, tint, seed, s })   its middle on the floor at 0, 0, 0
//   blanket(out, [w, d], pattern, { tint, seed, s })        lies on the ground, a little rumpled
//   cushion(out, [x, y, z], [w, h, d], pattern, { tint, yaw })
//   pennants(out, a, b, sag, seed, { tape, w, h, gap })     a string of sari flags from a to b
//   bulbs(out, a, b, sag, { gap })                          a black cable with warm clear bulbs
//   hang(a, b, sag)                                         gives at(t): where that string is at t 0..1
//   patch(out, grid, uv, pattern, { tint, sway, s })        any other cloth: rows of points [x, y, z], and for each its [u, v] in metres
// Patterns by name: patterns.js. The drawing: cloth-draw.js
import { dice, lin } from '../../js/map/shape.js';
import { sin, cos, hypot } from '../../js/sim/dmath.js';
import { DYES, NAMES, PATTERNS, PRINTS } from './patterns.js';
const { max, min, round, floor } = Math;
export function patch(out, grid, uv, pattern, o = {}) {
  const layer = NAMES.indexOf(pattern);
  if (layer < 0) throw new Error('no such pattern: ' + pattern);
  const [size] = PATTERNS[pattern],
    w = grid[0].length,
    q = { p: [], uv: [], i: [], sway: [], layer, tint: lin(o.tint || '#ffffff') };
  grid.forEach((row, j) =>
    row.forEach((p, i) => {
      q.p.push(...out.P(...p));
      q.uv.push(uv[j][i][0] / size, uv[j][i][1] / size);
      q.sway.push(o.sway ? o.sway(j / max(1, grid.length - 1), i / max(1, w - 1)) : 0, o.ph || 0);
      if (!i || !j) return;
      const a = (j - 1) * w + i - 1;
      q.i.push(a, a + w, a + w + 1, a, a + w + 1, a + 1);
    }),
  );
  (out.quilt ||= []).push(q);
  if (o.s !== null) out.skin(grid.flat(), q.i, { m: 'cloth', s: o.s || 'cloth', d: 1 });
}
export function clothTable(out, [w, d, h = 0.75], pattern, o = {}) {
  const r = dice((o.seed || 1) * 7 + w * 13),
    drop = min(h - 0.02, o.drop ?? 0.38),
    s = o.s || 'clothtable',
    X = w / 2,
    Z = d / 2,
    e = 0.012,
    top = (y, x0, x1, z0, z1, pat, tint) => {
      const g = [[z0, 0], [z1, 1]].map(([z]) => [[x0, y, z], [x1, y, z]]); // prettier-ignore
      patch(
        out,
        g,
        g.map((row) => row.map(([x, , z]) => [x, z])),
        pat,
        { tint, s: null },
      );
    };
  top(h, -X, X, -Z, Z, pattern, o.tint);
  // the skirt: folds that grow towards the hem, the corners hang longer and stand out
  const L = [],
    side = (a, b, nx, nz) => {
      const l = hypot(b[0] - a[0], b[1] - a[1]),
        n = max(3, round(l / 0.17));
      for (let i = 0; i <= n; i++) L.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, nx, nz, i === 0 || i === n ? 1 : 0]); // prettier-ignore
    };
  side([-X, Z], [X, Z], 0, 1);
  side([X, Z], [X, -Z], 1, 0);
  side([X, -Z], [-X, -Z], 0, -1);
  side([-X, -Z], [-X, Z], -1, 0);
  L.push(L[0]);
  const rows = [0, 0.4, 1].map((t) =>
      L.map(([x, z, nx, nz, corner], i) => {
        const f = corner ? 0.035 : 0.012 + 0.02 * sin(i * 2.6 + w * 3),
          c = corner ? 0.6 : 1,
          u = corner ? [x > 0 ? 1 : -1, z > 0 ? 1 : -1] : [nx, nz];
        return [x + u[0] * (e + f * t) * c, h - drop * t * (corner ? 1.05 : 1), z + u[1] * (e + f * t) * c];
      }),
    ),
    uv = [0, 0.4, 1].map((t) => L.map(([x, z, nx, nz]) => [x + nx * drop * t, z + nz * drop * t]));
  patch(out, rows, uv, pattern, { tint: o.tint, s: null, sway: (t) => 0.012 * t, ph: r() * 6 });
  if (o.runner) {
    const [pat, wide = 0.42, tint] = o.runner,
      y = h + 0.004,
      hang = min(drop, 0.3);
    if (o.across) {
      top(y, -wide / 2, wide / 2, -Z, Z, pat, tint);
      for (const q of [-1, 1]) patch(out, [[[-wide / 2, y, q * (Z + 0.02)], [wide / 2, y, q * (Z + 0.02)]], [[-wide / 2, h - hang, q * (Z + 0.05)], [wide / 2, h - hang, q * (Z + 0.05)]]], [[[0, Z], [wide, Z]], [[0, Z + hang], [wide, Z + hang]]], pat, { tint, s: null }); // prettier-ignore
    } else {
      top(y, -X, X, -wide / 2, wide / 2, pat, tint);
      for (const q of [-1, 1]) patch(out, [[[q * (X + 0.02), y, -wide / 2], [q * (X + 0.02), y, wide / 2]], [[q * (X + 0.05), h - hang, -wide / 2], [q * (X + 0.05), h - hang, wide / 2]]], [[[X, 0], [X, wide]], [[X + hang, 0], [X + hang, wide]]], pat, { tint, s: null }); // prettier-ignore
    }
  }
  // what a ball feels: a soft-sided box as far down as the cloth, and four legs
  out.hardBox([0, h - drop / 2, 0], [w + 0.05, drop, d + 0.05], { s });
  if (h - drop > 0.06) for (const a of [-1, 1]) for (const b of [-1, 1]) out.rod([a * (X - 0.08), 0, b * (Z - 0.08)], [a * (X - 0.1), h - 0.03, b * (Z - 0.1)], 0.022, { m: 'metal', c: '#5a5660', s, d: 1 }); // prettier-ignore
}
export function blanket(out, [w, d], pattern, o = {}) {
  const r = dice((o.seed || 1) * 11 + w * 5),
    n = max(3, round(w / 0.5)),
    m = max(3, round(d / 0.5)),
    k = r() * 6,
    g = [],
    uv = [];
  for (let j = 0; j <= m; j++) {
    g.push([]);
    uv.push([]);
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        v = j / m,
        rim = i === 0 || j === 0 || i === n || j === m;
      g[j].push([(u - 0.5) * w + sin(v * 7 + k) * 0.04, (o.y || 0.012) + (rim ? 0 : 0.012 + 0.012 * sin(i * 2.1 + k) * cos(j * 1.7)), (v - 0.5) * d + sin(u * 6 + k * 2) * 0.04]); // prettier-ignore
      uv[j].push([u * w, v * d]);
    }
  }
  patch(out, g, uv, pattern, { tint: o.tint, s: o.s || 'blanket' });
}
export function cushion(out, [x, y, z], [w, h, d], pattern, o = {}) {
  const c = cos(o.yaw || 0),
    s = sin(o.yaw || 0),
    n = 4;
  for (const up of [1, -1]) {
    const g = [],
      uv = [];
    for (let j = 0; j <= n; j++) {
      g.push([]);
      uv.push([]);
      for (let i = 0; i <= n; i++) {
        const u = (up > 0 ? i : n - i) / n - 0.5,
          v = j / n - 0.5,
          f = (1 - 4 * u * u) * (1 - 4 * v * v),
          a = u * w * (1 - 0.35 * v * v),
          b = v * d * (1 - 0.35 * u * u);
        g[j].push([x + a * c + b * s, y + h / 2 + up * (h / 2) * Math.sqrt(max(0, f)), z - a * s + b * c]);
        uv[j].push([a, b]);
      }
    }
    patch(out, g, uv, pattern, { tint: o.tint, s: null });
  }
  out.hardBox([x, y + h / 2, z], [w * 0.9, h * 0.8, d * 0.9], { yaw: o.yaw || 0, s: o.s || 'cushion', d: 1 });
}
export const hang =
  (a, b, sag = 0.4) =>
  (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
/** the string itself, in n straight pieces. People walk through it, balls don't */
export function string(out, at, n, r, c, s = 'wire') {
  for (let i = 0; i < n; i++) out.rod(at(i / n), at((i + 1) / n), r, { m: 'thin', c, s, seg: 4, open: 1, d: 1 });
}
export function pennants(out, a, b, sag = 0.5, seed = 1, o = {}) {
  const at = hang(a, b, sag),
    L = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    { w = 0.2, h = 0.34, gap = 0.035 } = o,
    n = max(1, floor((L - 0.2) / (w + gap))),
    r = dice(seed * 29 + 5),
    tape = o.tape || r.of(['#ef7d2f', '#e84f8a', '#d8352f']),
    k = (w / 2 + gap * 0.1) / L;
  string(out, at, max(4, round(L / 1.1)), 0.012, tape, 'flagline');
  let last = -1,
    was = -1;
  for (let i = 0; i < n; i++) {
    let c = floor(r() * DYES.length),
      p = floor(r() * PRINTS.length);
    if (c === last) c = (c + 5) % DYES.length;
    if (p === was && p) p = (p + 1) % PRINTS.length;
    last = c;
    was = p;
    const t = (0.1 + (i + 0.5) * ((L - 0.2) / n)) / L,
      A = at(t - k),
      B = at(t + k),
      l = h * (0.9 + r() * 0.2),
      mid = A.map((v, e) => (v + B[e]) / 2),
      low = (P, e) => [P[0] + (mid[0] - P[0]) * e, P[1] + (mid[1] - P[1]) * e - l * e, P[2] + (mid[2] - P[2]) * e],
      u = r() * 3,
      v = r() * 3;
    patch(out, [[A, B], [low(A, 0.5), low(B, 0.5)], [low(A, 0.985), low(B, 0.985)]], [[[u, v], [u + w, v]], [[u + w / 4, v + l / 2], [u + (w * 3) / 4, v + l / 2]], [[u + w / 2, v + l], [u + w / 2 + 0.003, v + l]]], PRINTS[p], { tint: DYES[c], s: 'pennant', sway: (q) => 0.1 * q, ph: seed + i * 0.7 }); // prettier-ignore
  }
  return at;
}
export function bulbs(out, a, b, sag = 0.5, o = {}) {
  const at = hang(a, b, sag),
    L = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    n = max(1, round(L / (o.gap || 1.2)));
  string(out, at, max(4, round(L / 1.1)), 0.009, '#2a2530', 'wire');
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at((i + 0.5) / n);
    out.lathe(
      [x, y - 0.075, z],
      [
        [0.02, 0],
        [0.02, 0.07],
        [0, 0.075],
      ],
      { m: 'wall', c: '#2a2530', s: null, seg: 5 },
    );
    out.lathe([x, y - 0.17, z], [[0, 0], [0.036, 0.02], [0.044, 0.052], [0.02, 0.1]], { m: 'glow', c: o.c || '#ffe0a0', s: null, seg: 7 }); // prettier-ignore
    out.hard({ t: 'ball', c: out.P(x, y - 0.115, z), r: 0.05, h: [0.05, 0.05, 0.05] }, { s: 'bulb', d: 1 });
  }
  return at;
}
