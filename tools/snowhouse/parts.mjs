// Walls with windows, roofs with snow on them, railings, steps and pots for the snow house. All drawn, all solid: see kit.mjs
import { add, cross, dice, dim, dot, lerp, sub, turn, unit } from './kit.mjs';
const { PI, cos, sin, hypot, min, max, abs } = Math;
export const WALL = '#c3beac', TRIM = '#f4f3ee', SHUT = '#36393b', IRON = '#1f2024', SNOW = '#f4f7fc', STONE = '#868f9f', EDGE = '#545b6a', CONC = '#c9c4ba'; // prettier-ignore

/** a flat shape on the ground, [x, z] corners, given a height: its top and its sides */
export function prism(P, mat, col, Q, y0, y1, surf, { side = col, top = 1, skip = [], uv } = {}) {
  const O = Q.reduce((s, q) => [s[0] + q[0] / Q.length, s[1] + q[1] / Q.length], [0, 0]),
    area = Q.reduce((s, q, i) => s + q[0] * Q[(i + 1) % Q.length][1] - Q[(i + 1) % Q.length][0] * q[1], 0),
    g = area > 0 ? 1 : -1;
  if (top) P.poly(mat, col, Q.map(([x, z]) => [x, y1, z]), [0, 1, 0], surf, uv ? { uv: Q.map(([x, z]) => [x * uv, z * uv]) } : {}); // prettier-ignore
  Q.forEach((a, i) => {
    if (skip.includes(i)) return;
    const b = Q[(i + 1) % Q.length];
    P.poly(mat, side, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [(b[1] - a[1]) * g, 0, -(b[0] - a[0]) * g], surf); // prettier-ignore
  });
  return O;
}
/** a window drawn on a wall: T(x, y, z) puts things on that wall. The middle, the size, and what it has */
export function window(P, T, yaw, x, y, w, h, { deep = 0.1, shutters = [1, 1], cross: c = 'h', sill = 1, head = 1, trim = TRIM, glass = '#26323c', f = 0.07, sw = 0.34 } = {}) {
  const B = (mat, col, a, b, z, sw, sh, sd, surf, p) => P.box(mat, col, T(a, b, z), [sw, sh, sd], { yaw, surf, p });
  P.poly('glass', glass, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => T(x + (a * w) / 2, y + (b * h) / 2, -deep + 0.012)), sub(T(0, 0, 1), T(0, 0, 0)), 'house', { p: 'house.window' }); // prettier-ignore
  const z = -deep + 0.04;
  for (const s of [-1, 1]) B('paint', trim, x + s * (w / 2 - f / 2), y, z, f, h, 0.07, 'house'), B('paint', trim, x, y + s * (h / 2 - f / 2), z, w - f * 2, f, 0.07, 'house'); // prettier-ignore
  if (c.includes('h')) B('paint', trim, x, y, z, w - f * 2, 0.045, 0.05, 'house');
  if (c.includes('v')) B('paint', trim, x, y, z, 0.05, h - f * 2, 0.05, 'house');
  if (sill) B('plaster', dim(WALL, 1.18), x, y - h / 2 - 0.05, 0.05, w + 0.16, 0.1, 0.12, 'house', 'house.sill');
  if (head) B('plaster', dim(WALL, 1.18), x, y + h / 2 + 0.07, 0.035, w + 0.12, 0.13, 0.09, 'house');
  [-1, 1].forEach((s, i) => {
    if (!shutters[i]) return;
    const X = x + s * (w / 2 + sw / 2 + 0.02);
    B('paint', SHUT, X, y, 0.035, sw, h + 0.06, 0.05, 'shutters');
    for (let k = 0; k < 9; k++) P.poly('paint', '#2b2d2f', [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => T(X + a * (sw / 2 - 0.04), y + h * ((k + 0.5) / 9 - 0.5) + b * 0.022, 0.0605)), sub(T(0, 0, 1), T(0, 0, 0))); // prettier-ignore
  });
}
/** a wall of w by h with holes cut for windows and doors. at: its foot at the left end, seen from in front of it. ops: [x from the left, y, w, h, 'win'|'door'|'hole', options] */
export function wall(P, at, yaw, w, h, ops = [], { col = WALL, thick = 0.3, surf = 'house', deep = 0.1 } = {}) {
  const T = turn(at, yaw),
    out = sub(T(0, 0, 1), T(0, 0, 0)),
    xs = [...new Set([0, w, ...ops.flatMap((o) => [o[0], o[0] + o[2]])])].sort((a, b) => a - b),
    ys = [...new Set([0, h, ...ops.flatMap((o) => [o[1], o[1] + o[3]])])].sort((a, b) => a - b),
    open = (x, y) => ops.some((o) => x > o[0] && x < o[0] + o[2] && y > o[1] && y < o[1] + o[3]);
  for (let j = 1; j < ys.length; j++)
    for (let i = 1; i < xs.length; i++) {
      const y = (ys[j] + ys[j - 1]) / 2;
      if (open((xs[i] + xs[i - 1]) / 2, y)) continue;
      let e = i;
      while (e + 1 < xs.length && !open((xs[e] + xs[e + 1]) / 2, y)) e++;
      const [a, b, c, d] = [xs[i - 1], xs[e], ys[j - 1], ys[j]];
      P.poly('own:stucco', col, [T(a, c, 0), T(b, c, 0), T(b, d, 0), T(a, d, 0)], out);
      P.box('own:stucco', col, T((a + b) / 2, (c + d) / 2, -thick / 2), [b - a, d - c, thick], { yaw, surf, seen: 0, aim: (b - a) * (d - c) > 1.2 });
      i = e;
    }
  for (const [x, y, a, b, kind, o = {}] of ops) {
    const dp = kind === 'door' ? 0.16 : deep,
      q = [[x, y], [x + a, y], [x + a, y + b], [x, y + b]]; // prettier-ignore
    q.forEach((p, i) => {
      const r = q[(i + 1) % 4],
        n = sub(T(x + a / 2, y + b / 2, 0), T((p[0] + r[0]) / 2, (p[1] + r[1]) / 2, 0));
      P.poly('own:stucco', dim(col, 0.96), [T(...p, 0), T(...r, 0), T(...r, -dp), T(...p, -dp)], n, surf);
    });
    if (kind === 'win') window(P, T, yaw, x + a / 2, y + b / 2, a, b, { deep: dp, ...o });
  }
  return T;
}
/** a piece of roof: corners in order round it. rim: which sides (by their first corner) hang free and get a white board; bare: no snow on it */
export function slope(P, Q, { rim = [], snow = 1, soffit = 1, inset = 0.1, board = 0.2, aim = 1 } = {}) {
  let n = unit(cross(sub(Q[1], Q[0]), sub(Q[2], Q[0])));
  if (n[1] < 0) (n = n.map((v) => -v)); // prettier-ignore
  P.poly('matte', '#4d4f54', Q, n, 'roof', { aim });
  const mid = Q.reduce((s, q) => add(s, q, 1 / Q.length), [0, 0, 0]);
  if (soffit) P.poly('paint', '#c9ccd0', Q.map((q) => add(q, n, -0.1)), n.map((v) => -v), 'roof'); // prettier-ignore
  for (const i of rim) {
    const a = Q[i],
      b = Q[(i + 1) % Q.length],
      e = unit(sub(b, a)),
      m = lerp(a, b, 0.5);
    let o = unit([e[2], 0, -e[0]]);
    if (dot(o, sub(m, mid)) < 0) o = o.map((v) => -v);
    const A = [a, b, [b[0], b[1] - board, b[2]], [a[0], a[1] - board, a[2]]];
    P.poly('paint', TRIM, A.map((q) => add(add(q, o, 0.012), [0, 0.03, 0])), o, 'roof', { both: 1 }); // prettier-ignore
  }
  if (!snow) return;
  // the snow stops short of the free sides, thicker than the eye expects and with a face of its own
  const S = Q.map((q, i) => {
    let r = [...q];
    for (const k of [i, (i + Q.length - 1) % Q.length]) {
      if (!rim.includes(k)) continue;
      const e = unit(sub(Q[(k + 1) % Q.length], Q[k]));
      let o = unit(cross(n, e));
      if (dot(o, sub(mid, Q[k])) < 0) o = o.map((v) => -v);
      r = add(r, o, inset);
    }
    return r;
  });
  P.poly('snow', SNOW, S.map((q) => add(q, n, 0.07)), n, 'roof'); // prettier-ignore
  for (const i of rim) {
    const a = S[i],
      b = S[(i + 1) % S.length],
      o = sub(lerp(a, b, 0.5), mid);
    P.poly('snow', '#e6edf7', [a, b, add(b, n, 0.07), add(a, n, 0.07)], [o[0], 0.2, o[2]], 'roof');
  }
}
/** an iron railing along points on the ground it stands on. h: how high. The first and the last post are thicker */
export function railing(P, L, h, { surf = 'porch', post = 0.055, gap = 0.12, foot = 0.1, ends = [1, 1], knob = 1, col = IRON } = {}) {
  L.forEach((q, i) => {
    if ((i === 0 && !ends[0]) || (i === L.length - 1 && !ends[1])) return;
    P.box('paint', col, [q[0], q[1] + (h + 0.05) / 2, q[2]], [post, h + 0.05, post], { surf });
    if (knob) P.box('paint', col, [q[0], q[1] + h + 0.06, q[2]], [post * 1.35, 0.025, post * 1.35], { surf });
  });
  for (let i = 1; i < L.length; i++) {
    const a = L[i - 1],
      b = L[i],
      l = hypot(b[0] - a[0], b[2] - a[2]),
      n = max(1, Math.round(l / gap)),
      up = (q, y) => [q[0], q[1] + y, q[2]];
    P.rod('paint', col, up(a, h - 0.02), up(b, h - 0.02), 0.026, { n: 4, surf });
    P.rod('paint', col, up(a, foot), up(b, foot), 0.016, { n: 4, surf });
    for (let k = 1; k < n; k++) {
      const q = lerp(a, b, k / n);
      P.rod('paint', col, up(q, foot), up(q, h - 0.03), 0.0095, { n: 5, surf, ends: 0 });
      P.lathe('paint', col, up(q, foot + (h - foot) * (k % 2 ? 0.52 : 0.62)), [[0.008, -0.03], [0.021, 0], [0.008, 0.03]], { n: 6 }); // prettier-ignore
    }
    P.rod('snow', SNOW, up(a, h + 0.008), up(b, h + 0.008), 0.02, { n: 6 });
  }
}
/** a lantern on a wall */
export function lantern(P, at, yaw, k = 1) {
  const T = turn(at, yaw);
  P.box('metal', '#2a2a2e', T(0, 0.02 * k, 0.03 * k), [0.09 * k, 0.26 * k, 0.05 * k], { yaw, surf: 'lamp' });
  P.rod('metal', '#2a2a2e', T(0, 0.13 * k, 0.03 * k), T(0, 0.2 * k, 0.15 * k), 0.016 * k, { n: 4 });
  P.lathe('glow', '#ffd9a0', T(0, -0.13 * k, 0.15 * k), [[0.05 * k, 0], [0.075 * k, 0.22 * k]], { n: 6, surf: 'lamp.glass' }); // prettier-ignore
  P.lathe('metal', '#2a2a2e', T(0, 0.09 * k, 0.15 * k), [[0.12 * k, 0], [0.05 * k, 0.08 * k], [0.012 * k, 0.14 * k], [0, 0.16 * k]], { n: 6, surf: 'lamp' }); // prettier-ignore
  P.lathe('metal', '#2a2a2e', T(0, -0.17 * k, 0.15 * k), [[0, -0.05 * k], [0.03 * k, 0], [0.065 * k, 0.045 * k], [0, 0.046 * k]], { n: 6, surf: 'lamp' }); // prettier-ignore
}
/** a lamp on a stick beside a path */
export function pathLamp(P, [x, y, z], h) {
  P.rod('metal', '#2a2a2e', [x, y - 0.1, z], [x, y + h * 0.62, z], 0.012, { n: 5, surf: 'lamp' });
  P.lathe('glow', '#f2e6cf', [x, y + h * 0.62, z], [[0.03, 0], [0.036, h * 0.26]], { n: 8, surf: 'lamp.glass' }); // prettier-ignore
  P.lathe('metal', '#2a2a2e', [x, y + h * 0.88, z], [[0.052, 0], [0.05, 0.02], [0, 0.035]], { n: 8, surf: 'lamp' }); // prettier-ignore
  P.lathe('metal', '#2a2a2e', [x, y + h * 0.58, z], [[0, 0], [0.042, 0.015], [0.042, 0.03]], { n: 8 }); // prettier-ignore
  P.lathe('snow', SNOW, [x, y + h * 0.88 + 0.015, z], [[0.056, 0], [0.05, 0.03], [0.02, 0.05], [0, 0.055]], { n: 8, surf: 'lamp' }); // prettier-ignore
}
/** a round pot. rings from the ground up in shares of r and h; full: what lies in it */
export function pot(P, [x, y, z], r, h, col, { shape = 'bowl', bands, full = SNOW, surf = 'planter', n = 16, fill = 0.9 } = {}) {
  const S = {
    bowl: [[0.62, 0], [0.8, 0.25], [0.93, 0.6], [0.96, 0.86], [1.04, 0.87], [1.04, 1], [0.9, 1], [0.88, 0.9]], // prettier-ignore
    tall: [[0.7, 0], [0.86, 0.5], [0.95, 0.88], [1.05, 0.89], [1.05, 1], [0.92, 1], [0.9, 0.9]], // prettier-ignore
    urn: [[0.55, 0], [0.8, 0.2], [1, 0.52], [0.98, 0.72], [0.82, 0.88], [0.92, 0.96], [0.92, 1], [0.78, 1], [0.76, 0.9]], // prettier-ignore
    tub: [[0.9, 0], [1, 0.06], [1, 0.94], [0.95, 1], [0.86, 1], [0.86, 0.9]], // prettier-ignore
    low: [[0.8, 0], [0.92, 0.3], [1, 0.8], [1.03, 1], [0.92, 1], [0.9, 0.8]], // prettier-ignore
  }[shape];
  const at = [x, y, z],
    ring = S.map(([a, b]) => [a * r, b * h]);
  if (!bands) P.lathe('paint', col, at, ring, { n, surf });
  else {
    // stripes: the wall in slices, each its own colour
    const f = (v) => {
      let i = 1;
      while (i < S.length - 1 && S[i][1] < v) i++;
      const [a, b] = [S[i - 1], S[i]];
      return a[0] + ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1] || 1);
    };
    bands.forEach((c, i) => {
      const a = (0.87 * i) / bands.length,
        b = (0.87 * (i + 1)) / bands.length;
      P.lathe('paint', c, at, [a, (a + b) / 2, b].map((v) => [f(v) * r, v * h]), { n, surf }); // prettier-ignore
    });
    P.lathe('paint', col, at, ring.slice(-5), { n, surf });
  }
  if (full) P.lathe(full === SNOW ? 'snow' : 'matte', full, [x, y + h * fill, z], [[r * 0.92, -0.01], [r * 0.7, h * 0.08], [r * 0.3, h * 0.13], [0, h * 0.14]], { n, surf }); // prettier-ignore
}
/** a stone: a lump with corners, snow on it */
export function rock(P, [x, y, z], [w, h, d], seed, { surf = 'rocks', mat = 'own:boulder', col = '#8f8178', snow = 1, n = 7, m = 4 } = {}) {
  P.lump(mat, col, [x, y + h * 0.3, z], [w, h * 1.4, d], { surf, rough: 0.16, seed, n, m });
  if (snow) P.lump('snow', SNOW, [x, y + h * 0.86, z], [w * 0.86, h * 0.5, d * 0.86], { surf, rough: 0.12, seed: seed + 5, n: 10, m: 5 });
}
export { PI, cos, sin, min, max, abs, dice };
