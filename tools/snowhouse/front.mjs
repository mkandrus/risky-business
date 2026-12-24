// The front of the snow house as it really is: a low roof across a porch with four columns, a wide gable with one window sitting on it, a wing of two
// storeys beside it, five stairs down from the door and a path of single broad steps down to the driveway, with the garden rising along it.
import { add, dice, dim, lerp, sub, turn, unit } from './kit.mjs';
import { fir as spruce } from './plants.mjs';
import { CONC, EDGE, IRON, SHUT, SNOW, STONE, TRIM, WALL, lantern, pathLamp, pot, prism, railing, rock, slope, wall, window } from './parts.mjs'; // prettier-ignore
const { PI, cos, sin, min, max, abs, hypot } = Math,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
  ease = (a, b, v) => ((v = clamp((v - a) / (b - a))), v * v * (3 - 2 * v)),
  ramp = (L, v) => {
    for (let i = 1; i < L.length; i++) if (v <= L[i][0]) return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * clamp((v - L[i - 1][0]) / (L[i][0] - L[i - 1][0])); // prettier-ignore
    return L.at(-1)[1];
  };
export const PORCH = 1.08, FOOT = 0.35; // prettier-ignore
const N = [0, 0, -1];

// ---------- the path ----------
/** level pieces, each with the slab at its front edge that one steps up on. [x, z] */
export const PATH = [
  { y: 0.05, flat: 1, q: [[-6.25, -11.75], [-4.6, -11.35], [-2.95, -10.75], [-2.6, -12.15], [-4.5, -12.5], [-5.6, -12.75], [-6.5, -12.45]] },
  { y: 0.17, q: [[-3.02, -10.62], [-1.15, -10.12], [-1.05, -11.65], [-2.6, -12.24]], edge: [3, 0] },
  { y: 0.33, q: [[-1.3, -10.0], [-0.95, -9.35], [1.5, -9.35], [1.42, -10.6], [0.2, -11.15], [-1.18, -11.66]], edge: [5, 0] },
]; // prettier-ignore
const inside = (Q, x, z) => {
  let on = false;
  for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) {
    const [a, b] = Q[i],
      [c, d] = Q[j];
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) on = !on;
  }
  return on;
};
const far = (Q, x, z) => {
  let m = 1e9;
  Q.forEach(([a, b], i) => {
    const [c, d] = Q[(i + 1) % Q.length],
      t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2));
    m = min(m, hypot(x - a - (c - a) * t, z - b - (d - b) * t));
  });
  return inside(Q, x, z) ? -m : m;
};
/** how high the snow lies in the front garden: up from the driveway to the foot of the stairs, a little higher than the path beside it */
export function lie(x, z) {
  let y = ramp([[-6.1, 0], [-4.6, 0.07], [-3.2, 0.17], [-1.6, 0.34], [-0.6, 0.42], [1.6, 0.42], [3.4, 0.36], [5.5, 0.24]], x); // prettier-ignore
  y += 0.16 * ease(-9.6, -8.2, z) * ease(-4.6, -2.6, x) * ease(1.2, -0.9, x);
  y += 0.02 * sin(x * 2.1 + z * 1.3) * ease(-6, -4.5, x) + 0.016 * sin(z * 2.9 - x * 0.7) * ease(-6, -4.5, x);
  y *= ease(-13.9, -12.6, z) * (1 - ease(5.7, 6, x));
  let d = 1e9,
    low = 1e9,
    near = 0,
    soft = 0;
  for (const p of PATH) {
    const q = far(p.q, x, z);
    if (q < d) (d = q), (near = p.y), (soft = p.flat);
    if (q < 0.18 && !p.flat) low = min(low, p.y); // at a step the snow stays under the lower stone
  }
  if (low > 1e8) low = near;
  else soft = 0;
  // trodden down in the middle of the path, a soft shoulder at its sides that wanders in and out: the line the thaw left
  d += 0.05 * sin(x * 2.3 + z * 1.7) + 0.035 * sin(x * 4.1 - z * 3.3);
  // its first part is trodden snow and wet ground, level with the driveway: index.js draws it there
  if (soft) return max(0, lerp([0.05 * ease(-6, -3.2, x)], [y], ease(-0.35, 0.45, d))[0]);
  if (d < 0.3) y = low - 0.06 + (max(y, low + 0.07) - low + 0.06) * ease(-0.32, 0.16, d);
  // and a few round islands that nobody trod on
  for (const [a, b, u, v, t] of LEFT) {
    const c = cos(t), s = sin(t), p = ((x - a) * c + (z - b) * s) / u, q = ((z - b) * c - (x - a) * s) / v; // prettier-ignore
    const e = hypot(p, q) * (1 + 0.1 * sin(Math.atan2(q, p) * 2 + a * 5) + 0.06 * sin(Math.atan2(q, p) * 3 + b));
    if (e < 1.3 && d < 0.1) y = max(y, low - 0.06 + 0.13 * ease(1.3, 0.62, e));
  }
  return max(0, y);
}
/** what the shovel left on the stones: x, z, half sizes, turned by */
const LEFT = [[-2.05, -10.72, 0.42, 0.2, 0.3], [-1.75, -11.6, 0.3, 0.17, 0.5], [-0.35, -11.12, 0.44, 0.2, 0.45], [0.95, -10.52, 0.36, 0.22, -0.4], [-0.55, -9.98, 0.3, 0.16, 0.9]]; // prettier-ignore
function path(P) {
  const r = dice(77);
  for (const { y, q, edge, flat } of PATH) {
    if (flat) continue;
    // the edge is broken stone: no two hands of it lie on one line
    const Q = [];
    q.forEach((a, i) => {
      const b = q[(i + 1) % q.length],
        n = Math.round(hypot(b[0] - a[0], b[1] - a[1]) / 0.22),
        k = [(b[1] - a[1]) / hypot(b[0] - a[0], b[1] - a[1]), -(b[0] - a[0]) / hypot(b[0] - a[0], b[1] - a[1])];
      for (let j = 0; j < n; j++) {
        const w = j ? (r() - 0.5) * 0.07 : 0;
        Q.push([a[0] + ((b[0] - a[0]) * j) / n + k[0] * w, a[1] + ((b[1] - a[1]) * j) / n + k[1] * w]);
      }
    });
    prism(P, 'matte', dim(STONE, 1.06), Q, y - 0.3, y, 'steps', { side: EDGE });
    if (!edge) continue;
    // the broad slab in front: wider than the path, a finger higher, dark where it is broken off
    const [a, b] = [q[edge[0]], q[edge[1]]],
      u = unit([b[0] - a[0], 0, b[1] - a[1]]),
      n = [u[2], 0, -u[0]],
      up = n[0] < 0 ? n.map((v) => -v) : n,
      L = hypot(b[0] - a[0], b[1] - a[1]) + 0.36,
      S = [];
    for (let j = 0; j <= 12; j++) S.push([a[0] + u[0] * ((L * j) / 12 - 0.18) - up[0] * (0.05 + r() * 0.05 - (j % 12 ? 0 : 0.12)), a[1] + u[2] * ((L * j) / 12 - 0.18) - up[2] * (0.05 + r() * 0.05 - (j % 12 ? 0 : 0.12))]); // prettier-ignore
    for (let j = 12; j >= 0; j -= 3) S.push([a[0] + u[0] * ((L * j) / 12 - 0.18) + up[0] * (0.46 + r() * 0.08), a[1] + u[2] * ((L * j) / 12 - 0.18) + up[2] * (0.46 + r() * 0.08)]); // prettier-ignore
    prism(P, 'matte', dim(STONE, 1.12), S, y - 0.3, y + 0.025, 'steps', { side: EDGE });
  }
}
function ground(P) {
  const x0 = -6.2, x1 = 6.02, z0 = -13.9, z1 = -5.96, S = 0.15, nx = Math.round((x1 - x0) / S), nz = Math.round((z1 - z0) / S), V = [], M = [], I = []; // prettier-ignore
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx,
        z = z0 + ((z1 - z0) * j) / nz,
        e = 0.05;
      V.push([x, lie(x, z) + 0.004, z]);
      M.push(unit([(lie(x - e, z) - lie(x + e, z)) / (2 * e), 1, (lie(x, z - e) - lie(x, z + e)) / (2 * e)]));
      if (!i || !j) continue;
      const a = (j - 1) * (nx + 1) + i - 1,
        c = [x - S / 2, z - S / 2];
      if (c[1] > -7.3 && c[0] > -4.8 && c[0] < 1.4) continue; // under the porch
      I.push([a, a + nx + 2, a + 1], [a, a + nx + 1, a + nx + 2]);
    }
  P.shape('snow', SNOW, V, M, I, 'ground');
  // the last bit up to the fence, and the way out through the gate down to the path beside the house
  P.poly('snow', SNOW, [[5.5, lie(5.5, -7) + 0.005, -7.8], [5.5, lie(5.5, -7) + 0.005, -5.97], [7.4, 0.004, -5.97], [7.4, 0.004, -7.8]], [0, 1, 0], 'ground'); // prettier-ignore
}

// ---------- the fence ----------
/** grey boards between posts with caps, along points on the ground. h: how high */
export function boards(P, L, h = 1.7, { col = '#cfc3b0', step = 2.2, foot = lie } = {}) {
  const r = dice(L.length * 97 + Math.round(abs(L[0][0]) * 31));
  L.slice(1).forEach((b, i) => {
    const a = L[i],
      l = hypot(b[0] - a[0], b[1] - a[1]),
      yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]),
      n = max(1, Math.round(l / step));
    for (let k = 0; k < n; k++) {
      const p = lerp(a, b, k / n),
        q = lerp(a, b, (k + 1) / n),
        y = min(foot(...p), foot(...q)) - 0.06,
        m = lerp(p, q, 0.5),
        T = turn([m[0], y, m[1]], yaw),
        w = l / n;
      P.box('wood', col, T(0, h / 2, 0), [w, h, 0.045], { yaw, surf: 'boards', aim: 1 });
      const c = Math.round(w / 0.155);
      for (let j = 1; j < c; j++)
        for (const s of [-1, 1]) {
          const x = -w / 2 + (w * j) / c;
          P.poly('wood', '#5c5146', [T(x - 0.006, 0.04, s * 0.0235), T(x + 0.006, 0.04, s * 0.0235), T(x + 0.006, h - 0.02, s * 0.0235), T(x - 0.006, h - 0.02, s * 0.0235)], sub(T(0, 0, s), T(0, 0, 0))); // prettier-ignore
        }
      for (const v of [0.32, h * 0.62, h - 0.1]) P.box('wood', dim(col, 0.92), T(0, v, 0), [w, 0.1, 0.1], { yaw, surf: 'boards' });
      P.box('wood', dim(col, 0.95), T(0, h + 0.015, 0), [w, 0.03, 0.15], { yaw, surf: 'boards' });
      P.cap(T(0, h + 0.03, 0), w, 0.15, 0.06, 'boards', { yaw });
    }
  });
  L.forEach((p, i) => {
    const n = i ? max(1, Math.round(hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) / step)) : 1;
    for (let k = 1; k <= n; k++) {
      const [x, z] = i ? lerp(L[i - 1], p, k / n) : p,
        y = foot(x, z) - 0.06;
      P.box('wood', dim(col, 0.9), [x, y + (h + 0.14) / 2, z], [0.14, h + 0.14, 0.14], { surf: 'boards' });
      P.box('wood', dim(col, 0.98), [x, y + h + 0.16, z], [0.2, 0.05, 0.2], { surf: 'boards' });
      P.cap([x, y + h + 0.185, z], 0.18, 0.18, 0.08, 'boards');
    }
  });
}
function fence(P) {
  boards(P, [[5.5, -7.72], [5.72, -9.5], [5.72, -10.7], [5.1, -11.75], [3.2, -13.95]]); // prettier-ignore
  // the gate to the path beside the house stands open, folded back along the fence
  const y = lie(5.5, -6.2);
  P.box('wood', '#b9ae9c', [5.5, y + 0.92, -6.16], [0.14, 1.9, 0.14], { surf: 'gate' });
  P.cap([5.5, y + 1.87, -6.16], 0.18, 0.18, 0.08, 'gate');
  // one leaf, hinged there, swung right round in front of the wall of the house
  const L = 1.3, yaw = 0.16, T = turn([5.42 - (cos(yaw) * L) / 2, y + 0.06, -6.2 - (sin(yaw) * L) / 2], -yaw), B = (x, h, z, w, t, d, c, o) => P.box('wood', c, T(x, h, z), [w, t, d], { yaw: -yaw, surf: 'gate', ...o }); // prettier-ignore
  B(0, 0.8, 0, L, 1.56, 0.04, '#cfc3b0', { aim: 1 });
  for (let i = 1; i < 8; i++) P.poly('wood', '#5c5146', [[-1, 0.05], [1, 0.05], [1, 1.55], [-1, 1.55]].map(([a, h]) => T(-L / 2 + (L * i) / 8 + a * 0.006, h, -0.0215)), sub(T(0, 0, -1), T(0, 0, 0))); // prettier-ignore
  for (const h of [0.24, 1.36]) B(0, h, -0.045, L, 0.11, 0.05, '#bdb09c');
  P.rod('wood', '#bdb09c', T(L / 2 - 0.08, 0.3, -0.045), T(-L / 2 + 0.08, 1.3, -0.045), 0.05, { n: 4, surf: 'gate' });
  for (const h of [0.24, 1.36]) B(L / 2 - 0.16, h, -0.075, 0.34, 0.05, 0.012, '#26262a');
  P.cap(T(0, 1.58, 0), L, 0.08, 0.05, 'gate', { yaw: -yaw });
}

// ---------- stairs, porch ----------
/** the four dark treads, from the top: front edge z, height, left and right end */
export const TREADS = [[-7.98, 0.934, -0.68, 1.26], [-8.45, 0.788, -0.7, 1.28], [-8.94, 0.642, -0.78, 1.36], [-9.5, 0.496, -0.98, 1.56]]; // prettier-ignore
function stairs(P) {
  TREADS.forEach(([z, y, a, b], i) => {
    const Q = [[a, -7.4]],
      c = [0.05, 0.06, 0.16, 0.24][i],
      n = 16;
    // a stone sawn by hand: the front edge wanders, the ends of the lowest two are round
    for (let k = 0; k <= 4; k++) Q.push([a + c * (1 - cos((k / 4) * (PI / 2))), z + c * (1 - sin((k / 4) * (PI / 2)))]);
    for (let k = 1; k < n; k++) {
      const x = a + c + ((b - a - 2 * c) * k) / n;
      Q.push([x, z + 0.022 * sin(x * 5.1 + i * 2.2) + 0.012 * sin(x * 11 + i)]);
    }
    for (let k = 4; k >= 0; k--) Q.push([b - c * (1 - cos((k / 4) * (PI / 2))), z + c * (1 - sin((k / 4) * (PI / 2)))]);
    Q.push([b, -7.4]);
    prism(P, 'matte', dim(STONE, [1.16, 1.06, 1.12, 1.04][i]), Q, y - 0.3, y, 'steps', { side: EDGE, skip: [Q.length - 1] });
    P.box('conc', STONE, [(a + b) / 2, y / 2 - 0.02, (z + 0.27 - 7.4) / 2], [b - a - 0.5, y - 0.04, -7.4 - z - 0.27], { surf: 'steps', seen: 0 }); // prettier-ignore
    // snow left in the corners nobody treads on
    if (i < 3) for (const s of [-1, 1]) P.cap([s < 0 ? a + 0.2 : b - 0.2, y, z + 0.2], 0.34, 0.26, 0.035, 'steps', { yaw: i });
  });
  railing(P, [[-0.64, PORCH, -7.44], [-0.6, FOOT + 0.06, -9.28]], 0.96, { ends: [1, 1] });
  railing(P, [[1.2, PORCH, -7.5], [1.18, FOOT + 0.06, -9.28]], 0.96, { ends: [1, 1] });
}
/** what stands in front is the lightest: its face to the street, its two sides a clear step darker, a line of light along the top of a ledge */
const LIGHTEST = '#e2dbc8', MID = '#b4ad9b', DARK = '#928b7c', BEHIND = '#aeac9c', CEILING = '#83827e'; // prettier-ignore
function pillar(P, c, s, aim, ledge) {
  const o = { surf: null };
  P.box('own:stucco', ledge ? dim(LIGHTEST, 1.05) : LIGHTEST, c, s, { ...o, surf: 'porch', aim, faces: '-z' });
  P.box('own:stucco', MID, c, s, { ...o, faces: '+x-x' });
  P.box('own:stucco', DARK, c, s, { ...o, faces: '+z-y' });
  P.box('own:stucco', '#efe5d2', c, s, { ...o, faces: '+y' });
  if (!ledge) return;
  const y = c[1] + s[1] / 2 - 0.012, z = c[2] - s[2] / 2 - 0.002, w = s[0] / 2; // prettier-ignore
  P.poly('own:stucco', '#fff6e2', [[c[0] - w, y, z], [c[0] + w, y, z], [c[0] + w, y + 0.013, z], [c[0] - w, y + 0.013, z]], N);
}
const COL = [-4.57, -2.68, -0.65, 1.24]; // the middles of the columns
function porch(P) {
  const z = -7.24;
  // the wall below, the slab on it, and the pale landing in front of the door
  P.poly('own:stucco', dim(WALL, 1.06), [[-4.78, -0.05, -7.36], [-0.7, -0.05, -7.36], [-0.7, 0.95, -7.36], [-4.78, 0.95, -7.36]], N, 'porch'); // prettier-ignore
  P.poly('own:stucco', dim(WALL, 1.06), [[-4.78, -0.05, -7.36], [-4.78, -0.05, -5.05], [-4.78, 0.95, -5.05], [-4.78, 0.95, -7.36]], [-1, 0, 0], 'porch'); // prettier-ignore
  P.poly('own:stucco', dim(WALL, 1.06), [[1.36, -0.05, -7.36], [1.36, -0.05, -5.97], [1.36, 0.95, -5.97], [1.36, 0.95, -7.36]], [1, 0, 0], 'porch'); // prettier-ignore
  P.box('conc', CONC, [-1.71, 0.5, -6.2], [6.1, 0.9, 2.28], { surf: 'porch', seen: 0 });
  P.box('conc', CONC, [-1.71, (0.95 + PORCH) / 2, -6.215], [6.2, PORCH - 0.95, 2.35], { surf: 'porch', aim: 1 });
  P.box('conc', CONC, [0.29, PORCH / 2 + 0.2, -7.42], [1.96, PORCH - 0.4, 0.17], { surf: 'steps', faces: '+x-x+y-z' });
  P.box('conc', dim(CONC, 1.05), [0.37, PORCH + 0.06, -5.32], [1.5, 0.12, 0.56], { surf: 'steps', faces: '+x-x+y-z' });
  for (const x of COL) {
    pillar(P, [x, 2.42, z], [0.28, 2.9, 0.28], 1);
    pillar(P, [x, 1.6, z], [0.4, 1.04, 0.4]);
    pillar(P, [x, 1.13, z], [0.44, 0.1, 0.44], 0, 1);
    pillar(P, [x, 2.12, z], [0.48, 0.09, 0.48], 0, 1);
    pillar(P, [x, 2.2, z], [0.38, 0.07, 0.38], 0, 1);
  }
  // the beam: a band that stands out over a flat face, and the two that run back to the house
  pillar(P, [-1.665, 4.1, z], [6.09, 0.46, 0.28], 1);
  pillar(P, [-4.57, 4.1, -6.08], [0.28, 0.46, 2.06]);
  pillar(P, [1.24, 4.1, -6.53], [0.28, 0.46, 1.14]);
  // between two columns the beam has a sunk band: a line of shade above it, a line of light on its lower lip
  const zf = z - 0.14;
  for (const [a, b] of [[COL[0] + 0.14, COL[1] - 0.14], [COL[1] + 0.14, COL[2] - 0.14], [COL[2] + 0.14, COL[3] - 0.14]]) {
    const F = (col, x0, x1, y0, y1, e) => P.poly('own:stucco', col, [[x0, y0, zf - e], [x1, y0, zf - e], [x1, y1, zf - e], [x0, y1, zf - e]], N);
    F(LIGHTEST, a, b, 3.96, 4.2, 0.002);
    F(DARK, a, b, 4.172, 4.2, 0.004);
    F(MID, a, a + 0.03, 3.96, 4.172, 0.004);
    F('#fff6e2', a - 0.02, b + 0.02, 3.935, 3.96, 0.004);
  }
  P.light = 'under';
  P.poly('matte', CEILING, [[-4.6, 3.86, -7.15], [1.3, 3.86, -7.15], [1.3, 3.86, -5.03], [-4.6, 3.86, -5.03]], [0, -1, 0], 'porch'); // prettier-ignore
  P.lathe('glow', '#ffe9c4', [0.35, 3.835, -6.2], [[0, 0], [0.07, 0], [0.09, 0.025]], { n: 10 });
  // the wall behind: the door in the east bay, a window in the west one. x runs west here
  const T = wall(P, [1.27, 0.9, -5.04], PI, 6.0, 3.0, [[0.35, 0.39, 1.1, 2.42, 'door'], [4.38, 1.1, 0.84, 1.43, 'win', { cross: 'v', shutters: [1, 1], sw: 0.34 }]], { col: BEHIND }); // prettier-ignore
  door(P, T);
  P.poly('own:stucco', dim(BEHIND, 0.94), [[1.27, 0.9, -5.97], [1.27, 0.9, -5.04], [1.27, 3.9, -5.04], [1.27, 3.9, -5.97]], [-1, 0, 0], 'house'); // prettier-ignore
  lantern(P, [-0.55, 3.0, -5.04], PI, 1.5);
  // a round ornament on the wall, all rings and leaves
  for (const [r, w] of [[0.36, 0.022], [0.25, 0.014], [0.12, 0.014]]) ring(P, 'metal', '#8b8272', [-1.55, 2.5, -5.09], r, w, 'house'); // prettier-ignore
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * PI,
      f = (r) => [-1.55 + cos(a) * r, 2.5 + sin(a) * r, -5.09];
    P.rod('metal', '#8b8272', f(0.12), f(0.36), 0.01, { n: 4 });
  }
  P.light = 'out';
  // railings between the other columns, and at the west end
  const o = { ends: [0, 0], post: 0.04, foot: 0.09 };
  railing(P, [[-4.37, PORCH, z], [-2.88, PORCH, z]], 0.86, o);
  railing(P, [[-2.48, PORCH, z], [-0.85, PORCH, z]], 0.86, o);
  railing(P, [[-4.57, PORCH, -7.04], [-4.57, PORCH, -5.1]], 0.86, o);
  railing(P, [[1.24, PORCH, -7.04], [1.24, PORCH, -6.02]], 0.86, o);
  // what stands on it: two lanterns by the door, a tree of green slats, a small table and two dark chairs
  for (const x of [1.0, -0.38]) {
    P.lathe('metal', '#1b1c20', [x, PORCH, -5.28 - (x < 0 ? 0.0 : 0.35)], [[0.11, 0], [0.12, 0.03], [0.12, 0.27], [0.05, 0.31], [0, 0.31]], { n: 10, surf: 'lamp' }); // prettier-ignore
  }
  slats(P);
  wreath(P, [0.39, 2.76, -5.03]);
  P.lathe('paint', '#26262a', [-3.35, PORCH, -6.0], [[0.18, 0], [0.03, 0.05], [0.03, 0.66], [0.36, 0.68], [0.36, 0.71], [0, 0.71]], { n: 14, surf: 'table' }); // prettier-ignore
  chair(P, [-3.95, PORCH, -6.0], PI / 2);
  chair(P, [-2.72, PORCH, -6.05], -PI / 2);
}
export function ring(P, mat, col, c, r, w, surf, { yaw = 0, n = 22, m = 6 } = {}) {
  const V = [],
    M = [],
    I = [],
    T = turn(c, yaw);
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const a = (i / n) * 2 * PI,
        b = (j / m) * 2 * PI,
        q = r + cos(b) * w;
      V.push(T(cos(a) * q, sin(a) * q, sin(b) * w));
      M.push(sub(T(cos(a) * cos(b), sin(a) * cos(b), sin(b)), T(0, 0, 0)));
      if (i && j) {
        const e = (i - 1) * (m + 1) + j - 1;
        I.push([e, e + 1, e + m + 2], [e, e + m + 2, e + m + 1]);
      }
    }
  P.shape(mat, col, V, M, I, surf);
}
function door(P, T) {
  // T: x from the left seen from the street, y over the foot of the wall
  const B = (col, x, y, z, w, h, d, o = {}) => P.box('plaster', col, T(x, y, z), [w, h, d], { yaw: PI, surf: 'house', ...o }),
    x = 0.9,
    y0 = 0.39;
  for (const s of [-1, 1]) B('#33251f', x + s * 0.5, y0 + 1.21, 0, 0.1, 2.42, 0.14);
  B('#33251f', x, y0 + 2.37, 0, 1.1, 0.1, 0.14);
  B('#33251f', x, y0 + 2.08, -0.06, 0.9, 0.07, 0.1);
  P.poly('glass', '#4a4038', [T(0.45, y0 + 2.1, -0.09), T(1.35, y0 + 2.1, -0.09), T(1.35, y0 + 2.34, -0.09), T(0.45, y0 + 2.34, -0.09)], N, 'house', { p: 'house.window' }); // prettier-ignore
  B('#4a342b', x, y0 + 1.03, -0.1, 0.92, 2.06, 0.05, { p: 'house.door' });
  for (const [y, h] of [[0.52, 0.72], [1.32, 0.56]]) {
    B('#2c1f1a', x, y0 + y, -0.074, 0.62, h, 0.012);
    B('#563d32', x, y0 + y, -0.066, 0.5, h - 0.12, 0.012);
  }
  B('#2c1f1a', x, y0 + 1.86, -0.074, 0.62, 0.3, 0.012);
  B('#2c1f1a', x, y0 + 1.34, -0.07, 0.03, 1.1, 0.02);
  P.box('metal', '#26262a', T(x - 0.36, y0 + 0.98, -0.05), [0.05, 0.34, 0.04], { yaw: PI, surf: 'house' });
  P.box('matte', '#24262b', [0.42, PORCH + 0.012, -6.35], [0.72, 0.024, 0.42], { surf: 'porch' }); // the mat
}
/** a ring of glass balls in red, gold and green, and a long striped ribbon */
function wreath(P, [x, y, z]) {
  const r = dice(61), C = ['#c9242f', '#e2b13c', '#2f8a4a', '#d23a34', '#f0c75a', '#1f6d40']; // prettier-ignore
  ring(P, 'paint', '#7a2a26', [x, y, z], 0.215, 0.05, 'wreath', { n: 18 });
  for (let i = 0; i < 54; i++) {
    const a = ((i % 18) / 18) * 2 * PI + (i > 17 ? 0.17 : 0) + (r() - 0.5) * 0.1, q = [0.215, 0.27, 0.165][Math.floor(i / 18)], s = 0.078 + r() * 0.022; // prettier-ignore
    P.lump('paint', C[(i * 5 + (i > 17 ? 2 : 0) + (i > 35 ? 3 : 0)) % 6], [x + cos(a) * q, y + sin(a) * q, z - (q === 0.215 ? 0.055 : 0.025)], [s, s, s], { n: 7, m: 5, surf: i < 18 ? 'wreath' : null }); // prettier-ignore
  }
  for (const [s, l] of [[-1, 0.56], [1, 0.48]])
    ['#c9242f', '#e2b13c', '#2f8a4a', '#e2b13c', '#c9242f'].forEach((c, i) => {
      const at = (k, v) => [x + s * 0.045 + (k - 2.5) * 0.019 + s * v * 0.09, y - 0.2 - v * l, z - 0.075 + 0.018 * sin(v * 5 + s)];
      for (let j = 0; j < 4; j++) P.poly('paint', c, [at(i, j / 4), at(i + 1, j / 4), at(i + 1, (j + 1) / 4), at(i, (j + 1) / 4)], N, 'wreath', { both: 1 }); // prettier-ignore
    });
}
/** a tree nailed together from green slats, leaning at the wall by the door */
function slats(P) {
  const T = (x, y) => [-0.42 + x, PORCH + 0.12 + y, -5.42 + y * 0.12],
    B = (a, b, w = 0.028) => P.rod('paint', '#4f9560', T(...a), T(...b), w, { n: 4, surf: 'misc' });
  for (const s of [-1, 1]) {
    B([s * 0.46, 0.02], [s * 0.27, 0.5]), B([s * 0.36, 0.5], [s * 0.17, 0.98]), B([s * 0.25, 0.98], [0, 1.5]);
    B([s * 0.27, 0.5], [s * 0.36, 0.5]), B([s * 0.17, 0.98], [s * 0.25, 0.98]);
  }
  B([-0.5, 0], [0.5, 0], 0.035);
}
export function chair(P, at, yaw, { col = '#26262a', seat = '#3a3a40', snow = 0 } = {}) {
  const T = turn(at, yaw),
    R = (a, b, r = 0.016) => P.rod('metal', col, T(...a), T(...b), r, { n: 5, surf: 'chair' });
  for (const s of [-1, 1]) {
    R([s * 0.24, 0, 0.23], [s * 0.24, 0.62, 0.21]), R([s * 0.24, 0, -0.24], [s * 0.24, 0.92, -0.3]), R([s * 0.24, 0.62, 0.21], [s * 0.24, 0.62, -0.26]); // prettier-ignore
  }
  R([-0.24, 0.92, -0.3], [0.24, 0.92, -0.3]);
  P.box('matte', seat, T(0, 0.42, 0), [0.48, 0.035, 0.46], { yaw, surf: 'chair' });
  P.poly('matte', seat, [T(-0.22, 0.5, -0.26), T(0.22, 0.5, -0.26), T(0.22, 0.88, -0.295), T(-0.22, 0.88, -0.295)], sub(T(0, 0, 1), T(0, 0, 0)), 'chair', { both: 1 }); // prettier-ignore
  if (snow) P.cap(T(0, 0.44, 0), 0.42, 0.4, 0.06, 'chair', { yaw });
}

// ---------- the big shape of the house ----------
/** the long roof over all of it: its ridge, and how high its front half is at z. It runs down over the porch as the low roof there */
export const RIDGE = { y: 10.5, z: -0.5, k: 0.8 };
const front = (z) => RIDGE.y - RIDGE.k * (RIDGE.z - z),
  back = (z) => RIDGE.y - RIDGE.k * (z - RIDGE.z);
const EAVE = 4.45, Z0 = RIDGE.z - (RIDGE.y - EAVE) / RIDGE.k; // prettier-ignore
function house(P) {
  const W = -4.71, E = 5.58, WV = -5.08, EV = 5.95, up = [0, 1, 0]; // prettier-ignore
  P.poly('own:stucco', WALL, [[-5.665, -0.05, -5.05], [-4.7, -0.05, -5.05], [-4.7, 4.36, -5.05], [-5.665, 4.36, -5.05]], N, 'house'); // prettier-ignore
  P.box('own:stucco', WALL, [-5.2, 2.15, -4.9], [1.0, 4.4, 0.3], { surf: 'house', seen: 0 });
  // ---- the garage keeps its walls; its roof sits a hand higher, so that its gutter runs on into the one of the porch
  const gy = 8.2, ge = 4.45, gz = -0.43, gk = (gy - ge) / 5.02, gx = -12.08; // prettier-ignore
  slope(P, [[gx, ge, gz - 5.02], [W, ge, gz - 5.02], [W, gy, gz], [gx, gy, gz]], { rim: [0, 3] });
  slope(P, [[gx, ge, gz + 5.02], [W, ge, gz + 5.02], [W, gy, gz], [gx, gy, gz]], { rim: [0, 3] });
  P.poly('own:stucco', WALL, [[-11.7, 4.3, -5.05], [-11.7, 4.3, 4.2], [-11.7, gy - gk * 4.63 - 0.1, 4.2], [-11.7, gy - 0.1, gz], [-11.7, gy - gk * 4.62 - 0.1, -5.05]], [-1, 0, 0], 'house'); // prettier-ignore
  window(P, turn([-11.7, 0, -0.43], -PI / 2), -PI / 2, 0, 6.0, 0.9, 0.8, { deep: -0.03, shutters: [0, 0], cross: 'v' });
  for (const s of [-1, 1]) eaves(P, [gx, ge, gz + s * 5.02], [W - (s < 0 ? 0.8 : 0), ge, gz + s * 5.02], [0, 0, s], s < 0 ? 0.43 : 0.45); // prettier-ignore

  // ---- the long roof
  const hz = Z0 + (WV + 5.5), hy = front(hz), X1 = 1.68; // prettier-ignore
  slope(P, [[X1, front(-5.85), -5.85], [EV, front(-5.85), -5.85], [EV, RIDGE.y, RIDGE.z], [X1, RIDGE.y, RIDGE.z]], { rim: [1], inset: 0.12 }); // prettier-ignore
  slope(P, [[WV, back(4.62), 4.62], [EV, back(4.62), 4.62], [EV, RIDGE.y, RIDGE.z], [WV, RIDGE.y, RIDGE.z]], { rim: [0, 1, 3], inset: 0.12 }); // prettier-ignore
  eaves(P, [WV, back(4.62), 4.62], [EV, back(4.62), 4.62], [0, 0, 1], 0.4);
  // its lowest part runs out over the porch, and round both corners
  const P0 = [-5.5, EAVE, Z0], P1 = [2.1, EAVE, Z0]; // prettier-ignore
  slope(P, [P0, P1, [X1, hy, hz], [WV, hy, hz]], { rim: [0], inset: 0.06, soffit: 0 });
  const wy = EAVE + (W + 5.5) * RIDGE.k;
  slope(P, [P0, [-5.5, EAVE, -5.45], [W, wy, -5.45], [W, wy, Z0 + (W + 5.5)]], { rim: [0], inset: 0.06, soffit: 0 });
  slope(P, [P1, [2.1, EAVE, -5.97], [1.27, EAVE + 0.83 * RIDGE.k, -5.97], [1.27, EAVE + 0.83 * RIDGE.k, Z0 + 0.83]], { rim: [0], inset: 0.06, soffit: 0 }); // prettier-ignore
  soffits(P, P0, P1);
  // the walls that carry it. West: down to the garage roof; east: down to the ground
  const gable = [[W, wy, Z0 + (W + 5.5)], [W, RIDGE.y - 0.1, RIDGE.z], [W, back(4.2) - 0.1, 4.2], [W, 4.2, 4.2], [W, 4.2, -5.45], [W, wy, -5.45]]; // prettier-ignore
  P.poly('own:stucco', WALL, gable, [-1, 0, 0], 'house');
  const e6 = 6.32;
  P.poly('own:stucco', WALL, [[E, -0.1, -5.97], [E, e6, -5.97], [E, front(-5.55), -5.55], [E, RIDGE.y - 0.1, RIDGE.z], [E, back(4.35) - 0.1, 4.35], [E, 3, 4.35], [E, 3, -4.62], [E, -0.1, -4.62]], [1, 0, 0], 'house'); // prettier-ignore
  const top = back(4.2) - 0.06;
  for (const [a, b, z, y0] of [[W, 3.0, 4.2, 5.88], [3.0, E, 4.35, 3.2]]) {
    P.poly('own:stucco', WALL, [[a, y0, z], [b, y0, z], [b, top, z], [a, top, z]], [0, 0, 1], 'house');
  }
  window(P, turn([E, 0, 0], PI / 2), PI / 2, -3.62, 6.1, 0.62, 0.95, { deep: -0.03, shutters: [0, 0], cross: '' });
  P.box('conc', CONC, [0.45, 3.2, -0.4], [9.7, 6.4, 8.8], { surf: 'house', seen: 0, aim: 1 });
  P.box('conc', CONC, [0.45, 7.4, -0.4], [9.7, 2, 4.6], { surf: 'house', seen: 0 });
  P.box('conc', CONC, [3.4, 3.1, -5.1], [4.1, 6.2, 1.4], { surf: 'house', seen: 0 });

  // ---- the wide gable over the porch. Its two sides come down exactly where the low roof turns its corners
  const ax = -1.7, ay = 8.34, s = (ay - hy) / (ax - WV), vz = RIDGE.z - (RIDGE.y - ay) / RIDGE.k, dz = -7.29, zf = hz; // prettier-ignore
  // the long roof in front: it meets the gable in two valleys, and the wall of the wing
  const bz = -5.9, by = front(bz), bx = ax + (ay - by) / s; // prettier-ignore
  slope(P, [[WV, hy, hz], [ax, ay, vz], [bx, by, bz], [X1, by, bz], [X1, RIDGE.y, RIDGE.z], [WV, RIDGE.y, RIDGE.z]], { rim: [5], inset: 0.12, soffit: 0 }); // prettier-ignore
  P.poly('own:stucco', WALL, [[bx, by, bz], [X1, by, bz], [X1, ay - s * (X1 - ax), bz]], N, 'house');
  slope(P, [[ax, ay, zf], [WV, hy, zf], [ax, ay, vz]], { rim: [0], inset: 0.14 });
  slope(P, [[ax, ay, zf], [X1, hy, zf], [X1, hy, -5.9], [1.0, ay - s * 2.7, -5.2], [ax, ay, vz]], { rim: [0], inset: 0.14 });
  const base = front(dz) - 0.02, reach = (ay - 0.12 - base) / s; // prettier-ignore
  P.poly('own:stucco', WALL, [[ax - reach, base, dz], [ax + reach, base, dz], [ax, ay - 0.12, dz]], N, 'house', { aim: 1 });
  window(P, turn([ax, 0, dz], PI), PI, -0.03, 5.8, 0.83, 1.08, { deep: -0.03, cross: '', sill: 0 });

  // ---- the wing
  const mx = (1.27 + E) / 2, wa = 8.95, wk = (wa - 6.42) / (EV - mx), we = 6.42; // prettier-ignore
  const T = wall(P, [E, -0.1, -5.97], PI, E - 1.27, e6 + 0.1, [
    [1.48, 2.11, 1.15, 1.44, 'win', { cross: 'v' }],
    [1.63, 4.95, 0.86, 1.36, 'win', { cross: 'h' }],
  ]); // prettier-ignore
  P.poly('own:stucco', WALL, [[1.27, e6, -5.97], [E, e6, -5.97], [mx, wa - 0.12, -5.97]], N, 'house', { aim: 1 });
  P.poly('paint', dim(WALL, 0.84), [T(0, 4.0, 0.006), T(E - 1.27, 4.0, 0.006), T(E - 1.27, 4.025, 0.006), T(0, 4.025, 0.006)], N); // prettier-ignore
  const f = -6.36, m = (y) => RIDGE.z - (RIDGE.y - y) / RIDGE.k, x2 = 2 * mx - EV; // prettier-ignore
  slope(P, [[mx, wa, f], [EV, we, f], [EV, we, m(we)], [mx, wa, m(wa)]], { rim: [0, 1], inset: 0.13 });
  slope(P, [[mx, wa, f], [x2, we, f], [x2, we, m(we)], [mx, wa, m(wa)]], { rim: [0, 1], inset: 0.13 });
  eaves(P, [EV, we, f], [EV, we, m(we)], [1, 0, 0], 0.37);
  P.poly('own:stucco', WALL, [[1.27, 3.8, -5.97], [1.27, e6, -5.97], [1.27, e6, -4.6], [1.27, 3.8, -4.6]], [-1, 0, 0], 'house'); // prettier-ignore
  P.box('metal', '#1d1f22', T(2.05, 0.55, 0.02), [0.62, 0.34, 0.05], { yaw: PI, surf: 'house' }); // the vent low in the wall

  // snow along every ridge, so that the two halves of a roof grow together
  for (const [a, b] of [[[gx + 0.1, gy, gz], [W, gy, gz]], [[WV + 0.12, RIDGE.y, RIDGE.z], [EV - 0.12, RIDGE.y, RIDGE.z]], [[ax, ay, zf + 0.14], [ax, ay, vz]], [[mx, wa, f + 0.13], [mx, wa, m(wa)]]]) P.rod('snow', SNOW, a, b, 0.085, { n: 8, surf: 'roof' }); // prettier-ignore

  // ---- the low wing keeps everything but its last window, which now has room beside the new wall
  const L = 7.1 - E;
  wall(P, [7.1, -0.25, -4.6], PI, L, 3.5, [[0.13, 1.9, 0.9, 1.4, 'win', { cross: 'v', shutters: [1, 0] }]]);
  // pipes
  for (const [x, z, y0, y1] of [[1.52, -6.06, 0.3, 4.1], [E + 0.07, -5.9, 0.2, 6.1], [-11.76, -5.05, 0.1, 4.2]]) P.box('paint', TRIM, [x, (y0 + y1) / 2, z], [0.08, y1 - y0, 0.1], { surf: 'house' }); // prettier-ignore
  P.rod('paint', TRIM, [1.52, 4.1, -6.06], [1.75, 4.36, -6.1], 0.045, { n: 4, surf: 'house' });
}
/** the underside of an edge of the roof, and its gutter. n: outwards. deep: how far the roof stands out from the wall */
function eaves(P, a, b, n, deep) {
  const dn = (q, y, o) => [q[0] + n[0] * o, q[1] + y, q[2] + n[2] * o];
  P.poly('paint', '#d5d5d0', [dn(a, -0.17, 0), dn(b, -0.17, 0), dn(b, -0.17, -deep), dn(a, -0.17, -deep)], [0, -1, 0], 'roof'); // prettier-ignore
  gutter(P, a, b, n);
}
function gutter(P, a, b, n) {
  const at = (q, y, o) => [q[0] + n[0] * o, q[1] + y, q[2] + n[2] * o],
    F = (col, y0, o0, y1, o1, m) => P.poly('paint', col, [at(a, y0, o0), at(b, y0, o0), at(b, y1, o1), at(a, y1, o1)], m, 'roof'); // prettier-ignore
  F(TRIM, -0.2, 0.02, -0.11, 0.1, [n[0], -0.4, n[2]]);
  F(TRIM, -0.11, 0.1, 0.0, 0.11, n);
  F('#dcdcd8', 0.0, 0.11, 0.0, 0.0, [0, 1, 0]);
  F('#c9ccd0', -0.2, 0.02, -0.2, -0.04, [0, -1, 0]);
}
/** the slatted underside round the porch, with its corners */
function soffits(P, a, b) {
  const y = 4.32,
    z = a[2],
    col = '#c4c8cc',
    F = (q) => P.poly('paint', col, q.map(([x, w]) => [x, y, w]), [0, -1, 0], 'roof'); // prettier-ignore
  F([[a[0], z], [b[0], z], [1.38, -7.38], [-4.71, -7.38]]);
  F([[a[0], z], [-4.71, -7.38], [-4.71, -5.05], [a[0], -5.05]]);
  F([[b[0], z], [1.38, -7.38], [1.38, -5.97], [b[0], -5.97]]);
  // the slats
  const line = (p, q) => {
    const d = unit([q[0] - p[0], 0, q[1] - p[1]]),
      s = [d[2] * 0.011, -d[0] * 0.011];
    P.poly('paint', '#8f959c', [[p[0] + s[0], p[1] + s[1]], [q[0] + s[0], q[1] + s[1]], [q[0] - s[0], q[1] - s[1]], [p[0] - s[0], p[1] - s[1]]].map(([x, w]) => [x, y - 0.004, w]), [0, -1, 0]); // prettier-ignore
  };
  for (let x = a[0] + 0.12; x < b[0]; x += 0.24) {
    const e = x < -4.71 ? z + ((x - a[0]) / (-4.71 - a[0])) * (-7.38 - z) : x > 1.38 ? z + ((b[0] - x) / (b[0] - 1.38)) * (-7.38 - z) : -7.38; // prettier-ignore
    line([x, z + 0.02], [x, e]);
  }
  for (let w = z + 0.24; w < -5.1; w += 0.24) {
    const k = clamp((w - z) / (-7.38 - z));
    line([a[0] + 0.02, w], [a[0] + (-4.71 - a[0]) * k, w]);
    if (w < -6) line([b[0] - 0.02, w], [b[0] + (1.38 - b[0]) * k, w]);
  }
  gutter(P, [a[0], EAVE, z], [b[0], EAVE, z], N);
  gutter(P, [a[0], EAVE, z], [a[0], EAVE, -5.45], [-1, 0, 0]);
  gutter(P, [b[0], EAVE, z], [b[0], EAVE, -5.97], [1, 0, 0]);
}

// ---------- the flag ----------
/** worn thin by the wind: two upright halves, folds, and a lower end that has come apart into notches and threads */
function flag(P) {
  const A = [-3.05, 3.73, -7.06], B = [-3.84, 3.63, -7.05], L = 0.88, r = dice(23), n = 16, m = 9; // prettier-ignore
  P.rod('wood', '#d9d2c4', [-2.86, 3.84, -7.1], [-4.0, 3.61, -7.05], 0.014, { n: 6, surf: 'flag' });
  P.lathe('wood', '#d9d2c4', [-4.0, 3.58, -7.05], [[0, 0], [0.03, 0.03], [0, 0.06]], { n: 6 });
  const len = Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n; // the yellow half has lost more
    return L * (u < 0.5 ? 0.93 + 0.09 * sin(i * 2.4) - (i % 3 === 1 ? 0.16 + r() * 0.06 : 0) : 0.99 + 0.04 * sin(i * 1.9) - (i % 4 === 2 ? 0.1 : 0));
  });
  const at = (u, v) => {
    const q = lerp(A, B, u),
      k = 1 - 0.36 * v * v; // it hangs narrower than it is
    return [A[0] + (q[0] - A[0]) * k - 0.2 * v * v, q[1] - v, q[2] + 0.045 * sin(u * 13 + v * 1.2) * (0.35 + v)]; // prettier-ignore
  };
  for (const [c, i0, i1] of [['#efeeb4', 0, n / 2], ['#58a6e2', n / 2, n]]) {
    const V = [], M = [], I = [], w = i1 - i0 + 1; // prettier-ignore
    for (let j = 0; j <= m; j++)
      for (let i = i0; i <= i1; i++) {
        const u = i / n,
          v = (len[i] * j) / m,
          a = sub(at(u + 0.01, v), at(u - 0.01, v)),
          b = sub(at(u, v + 0.01), at(u, v - 0.01));
        V.push(at(u, v));
        M.push(unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]).map((q, k, l) => (l[2] > 0 ? -q : q))); // prettier-ignore
        if (j && i > i0) {
          const e = (j - 1) * w + i - i0 - 1;
          I.push([e, e + 1, e + w + 1], [e, e + w + 1, e + w]);
        }
      }
    P.shape('linen', c, V, M, I, 'flag', { aim: 1 });
    // loose threads
    for (let i = i0; i < i1; i += !i0 ? 2 : 4) {
      const p = at((i + 0.5) / n, min(len[i], len[i + 1]) - 0.02);
      P.rod('linen', c, p, add(p, [(r() - 0.5) * 0.05, -0.05 - r() * 0.09, (r() - 0.5) * 0.03]), 0.005, { n: 3, ends: 0 });
    }
  }
}

// ---------- what stands in the garden ----------
function garden(P) {
  const on = (x, z, d = 0) => [x, lie(x, z) + d, z];
  // the striped pot with a very small snowman, the pot with the bare little tree, presents on a yellow one
  const [sx, sy, sz] = on(1.42, -10.02, -0.02);
  pot(P, [sx, sy, sz], 0.27, 0.32, '#eae6da', { bands: ['#2d3136', '#eae6da', '#2d3136', '#eae6da'], surf: 'planter' });
  P.lump('snow', SNOW, [sx, sy + 0.42, sz], [0.3, 0.3, 0.3], { surf: 'planter', rough: 0.05, n: 12 });
  P.lump('snow', SNOW, [sx + 0.01, sy + 0.62, sz], [0.21, 0.21, 0.21], { surf: 'planter', rough: 0.05, n: 12 });
  P.lump('snow', SNOW, [sx, sy + 0.78, sz], [0.15, 0.15, 0.15], { surf: 'planter', rough: 0.04, n: 12 });
  const [bx, by, bz] = on(1.98, -9.0, -0.02);
  pot(P, [bx, by, bz], 0.4, 0.6, '#3d4a5c', { shape: 'tall', n: 20 });
  P.sprigs('twig', [bx, by + 0.75, bz], 5, 0.8, 0.8, 5);
  P.rod('own:bark', '#8d8478', [bx, by + 0.5, bz], [bx - 0.05, by + 1.05, bz + 0.05], 0.026, { n: 6, surf: 'planter', r2: 0.016 });
  pathLamp(P, [bx - 0.2, by + 0.52, bz - 0.2], 0.55);
  pot(P, [0.93, TREADS[3][1], -9.12], 0.15, 0.2, '#e8c52e', { shape: 'tub' });
  [['#a8322c', 0.2, 0.16], ['#4a6b3a', 0.17, 0.13], ['#3f9aa8', 0.13, 0.12]].reduce((y, [c, w, h], i) => {
    P.box('paint', c, [0.93, y + h / 2, -9.12], [w, h, w * 0.8], { yaw: [0.2, -0.25, 0.4][i], surf: 'planter' });
    P.box('paint', '#e6c86a', [0.93, y + h / 2, -9.12], [0.025, h + 0.006, w * 0.8 + 0.008], { yaw: [0.2, -0.25, 0.4][i] });
    return y + h;
  }, TREADS[3][1] + 0.22);
  for (const [x, z, h] of [[-2.55, -10.5, 0.55], [-3.6, -10.72, 0.52], [-5.35, -11.2, 0.56], [4.9, -9.75, 0.6]]) pathLamp(P, on(x, z), h);
  // the birch stands in a ring of rock
  for (const [x, z, w, h, d, s] of [[-4.35, -9.55, 0.75, 0.3, 0.5, 4], [-3.75, -9.05, 0.95, 0.38, 0.55, 9], [-2.85, -9.1, 0.8, 0.34, 0.6, 14], [-2.55, -9.75, 0.5, 0.26, 0.45, 21]]) rock(P, on(x, z, -0.06), [w, h, d], s); // prettier-ignore
  hedge(P, on(-5.25, -8.2, -0.05), [1.1, 1.8, 1.05], 7);
  hedge(P, on(-5.3, -13.72, -0.05), [1.3, 1.6, 1.15], 12);
  // two poles and a string of little flags between them, in front of the birch
  const p = on(-4.0, -10.5), q = on(-5.15, -9.8), r = 1.42; // prettier-ignore
  for (const o of [p, q]) P.rod('metal', '#26262a', [o[0], o[1] - 0.1, o[2]], [o[0], o[1] + r, o[2]], 0.013, { n: 5, surf: 'sign' });
  const sag = (t) => add(lerp([p[0], p[1] + r, p[2]], [q[0], q[1] + r, q[2]], t), [0, -0.42 * 4 * t * (1 - t), 0]),
    u = unit(sub(q, p));
  for (let i = 0; i < 12; i++) {
    const a = sag(i / 12), b = sag((i + 1) / 12); // prettier-ignore
    P.rod('matte', '#a03a34', a, b, 0.008, { n: 4, surf: 'sign' });
    if (i % 1.5 < 1) P.poly('linen', ['#b3262e', '#f1ede4', '#2f7a4a'][i % 3], [add(a, u, 0.02), add(b, u, -0.02), add(lerp(a, b, 0.5), [0, -0.2, 0])], [u[2], 0, -u[0]], 'sign', { both: 1 }); // prettier-ignore
  }
}

/** a clipped hedge: a wall of small leaves with a clear outline and a little light through its rim, snow on top. Solid as a box */
export function hedge(P, [x, y, z], [w, h, d], seed, { cols = ['#6d5c48', '#75654c', '#666549', '#74604f', '#6e6a4a', '#5f6d49'], size = 0.07, snow = 1 } = {}) { // prettier-ignore
  const r = dice(seed * 971 + 3);
  P.box('matte', '#5a4c3e', [x, y + h / 2, z], [w - 0.16, h - 0.1, d - 0.16]);
  P.box('matte', '#5a4c3e', [x, y + h / 2, z], [w - 0.02, h, d - 0.02], { surf: 'hedge', aim: 1, seen: 0 });
  const V = [], M = [], I = [], C = [], F = [[[1, 0, 0], d, h, w], [[-1, 0, 0], d, h, w], [[0, 0, 1], w, h, d], [[0, 0, -1], w, h, d], [[0, 1, 0], w, d, h]]; // prettier-ignore
  for (const [n, a, b, t] of F)
    for (let i = 0; i < a * b * 130; i++) {
      const u = (r() - 0.5) * a,
        v = (r() - 0.5) * b,
        o = t / 2 - 0.07 + r() * 0.09,
        c = n[1] ? [x + u, y + h / 2 + o, z + v] : [x + n[0] * o + n[2] * u, y + h / 2 + v, z + n[2] * o + n[0] * u],
        N1 = unit([n[0] + (r() - 0.5) * 1.5, n[1] + (r() - 0.3) * 1.1, n[2] + (r() - 0.5) * 1.5]),
        A = unit([N1[1] * 0.3 - N1[2], N1[2] * 0.4 - N1[0] * 0.3, N1[0] - N1[1] * 0.4]),
        B = [N1[1] * A[2] - N1[2] * A[1], N1[2] * A[0] - N1[0] * A[2], N1[0] * A[1] - N1[1] * A[0]],
        l = size * (0.75 + r() * 0.5) * (0.5 + 0.5 * clamp(min(a / 2 - abs(u), b / 2 - abs(v)) / 0.3)), // finer toward the outline
        k = V.length,
        col = cols[Math.floor(r() * cols.length)];
      for (const [p, q] of [[0, -1], [0.5, -0.35], [0.5, 0.3], [0, 1], [-0.5, 0.3], [-0.5, -0.35]]) V.push(add(add(c, A, p * l), B, q * l)), M.push(unit(add(n, N1, 0.35))), C.push(col); // prettier-ignore
      for (let j = 1; j < 5; j++) I.push([k, k + j, k + j + 1]);
    }
  P.shape('matte', cols[0], V, M, I, null, { cols: C, both: 1 });
  if (snow) for (let i = 0; i < 5; i++) P.lump('snow', SNOW, [x + (r() - 0.5) * w * 0.6, y + h + 0.0, z + (r() - 0.5) * d * 0.6], [0.35 + r() * 0.3, 0.12, 0.3 + r() * 0.3], { surf: 'hedge', rough: 0.15, seed: i + seed }); // prettier-ignore
}

export function buildFront(P) {
  const D = P.d;
  D.surf.flag = { label: 'the flag', mat: 'cloth', call: true, risk: 3 };
  // ---- first what is wrong goes. Trees and small things are kept in the hand and set down where they belong
  const birch = P.take([-6.5, -0.7, -0.2, 14, -12.2, -6.6], { mat: (k, c) => /plaster|matte/.test(k) && /^(187,184,178|234,231,223|139,133,123|201,198,192|228,225,218)$/.test(c.join()), solid: (c) => c.s === 'birch', cards: () => false }), // prettier-ignore
    tree = P.take([-0.6, 6.5, -0.2, 9, -14, -7.0], { mat: (k, c, q) => c.join() === '74,63,57' || (k === 'own:bark' && q.lo[0] > 0.9), solid: (c) => c.s === 'tree', cards: (k) => !/^fir|hedge/.test(k) }),
    old = P.take([-4.9, -0.7, -0.4, 8, -15.2, -10.7], { mat: (k, c, q) => c.join() === '34,48,29' || k === 'own:bark' || (k === 'wood' && q.lo[0] < -2.5), solid: (c) => c.s === 'spruce', cards: (k) => /^fir/.test(k) }), // prettier-ignore
    small = P.take([1.7, 3.0, -0.2, 3, -6.2, -4.9], { mat: (k, c) => c.join() === '34,48,29', solid: (c) => c.s === 'spruce', cards: (k) => /^fir/.test(k) }), // prettier-ignore
    gnomes = P.take([-5.25, -3.9, -0.1, 1.2, -10.6, -9.9], { solid: (c) => c.s === 'gnome', mat: (k, c) => c.join() !== '200,38,44' && k !== 'snow' && k !== 'leaf' }); // prettier-ignore
  const cane = P.take([1.0, 1.75, -0.1, 1.2, -11.8, -11.4], { solid: (c) => c.s === 'cane' }),
    cane2 = P.take([-4.05, -3.4, -0.1, 1.2, -10.5, -10.2], { solid: (c) => c.s === 'cane' }),
    mint = P.take([1.5, 2.3, -0.1, 1.2, -12.8, -12.4], { solid: (c) => c.s === 'mint' }),
    red = P.take([-5.95, -5.25, -0.1, 1, -10.45, -10.25], { solid: (c) => c.s === 'mint' }),
    mouth = P.take([-7.2, -6.2, -0.1, 1.2, -13.2, -12.8], { solid: (c) => c.s === 'cane' }),
    green = P.take([-3.25, -2.55, -0.1, 1, -9.1, -8.9], { solid: (c) => c.s === 'mint' });
  P.take([-2.75, -1.95, 1.9, 2.75, -6.3, -5.75], { solid: (c) => c.s === 'wreath', mat: (k, c) => k !== 'own:stucco' && k !== 'plaster' }); // prettier-ignore
  P.take([-6.6, 3.05, -0.15, 5.6, -10.9, -4.95], { solid: (c) => !/^(ground|gdoor|lamp|wreath)/.test(c.s), mat: (k, c, q) => q.hi[1] > 3 || q.hi[0] > -4.9 || q.lo[2] < -5.6 }); // the old porch, the hedge, the bench
  P.take([-6.6, -4.4, -0.2, 2.2, -14.6, -12.95], { solid: (c) => c.s === 'hedge', mat: (k, c) => c.join() === '86,66,53', cards: (k) => /hedge/.test(k) }); // prettier-ignore
  P.take([-3.9, 2.7, -0.2, 9.2, -6.4, -0.4], { solid: (c) => c.s !== 'ground', mat: (k) => k !== 'far:snow' }); // the old front gable
  P.take([-5.2, 3.6, 5.2, 9.5, -5.2, 4.8], {}); // the old middle roof
  P.take([-12.3, -2.6, 3.8, 7.6, -5.6, 4.75], { mat: (k) => k !== 'own:stucco' }); // the roof of the garage
  P.take([4.9, 6.75, 1.4, 3.25, -4.8, -4.3], {}); // a window that would sit in the corner
  P.take([3.05, 3.4, -0.2, 2.2, -14.05, -4.5], {}); // the fence that ran through the garden
  P.take([3.1, 5.72, -0.2, 2.2, -8.0, -7.5], {});
  P.take([-5.5, 3.2, -0.1, 1, -14, -9], { mat: (k, c, q) => k === 'snow' && q.hi[1] < 0.3 && q.hi[2] < -12 && q.lo[2] > -13.8, solid: (c) => c.s === 'bank' && c.t === 'mesh', cards: false }); // prettier-ignore
  const W = [-4.72, 5.6, -0.06, 12, -6.6, 4.19];
  P.cut([3.0, 5.6, 0.2, 1.7, -8.0, -7.7], ['wood'], { solid: null });
  P.take([3.05, 3.4, -0.2, 2.2, -14.1, -7.8], {});
  P.cut(W, ['own:stucco'], { seen: (T) => !T.every((p) => p[2] > 4.15) && T.some((p) => p[1] > 2.7 || p[2] < -4.4), solid: (c) => c.s === 'house' && c.h[1] > 0.4 && c.c[2] < 5.2 }); // prettier-ignore
  P.cut([5.5, 7.1, -0.3, 3.24, -4.95, -4.2], ['own:stucco'], { seen: (T) => T.every((p) => p[2] < -4.5) });
  P.cut([2.5, 5.6, 2.6, 7.4, -5.2, 4.9], ['snow', 'paint', 'matte'], { seen: (T) => T.every((p) => p[1] > 2.65 && p[1] < 7.2) && T.some((p) => p[0] > 8) }); // prettier-ignore
  P.cut([-11.9, -4.6, 4.3, 7.6, -5.2, 4.3], ['own:stucco'], { seen: (T) => T.every((p) => p[0] < -11.6) || T.every((p) => p[0] < -4.5 && p[1] > 4.3), solid: null }); // prettier-ignore

  // ---- and what is right comes
  ground(P);
  path(P);
  stairs(P);
  porch(P);
  house(P);
  flag(P);
  garden(P);
  fence(P);
  const to = (got, x, z, X, Z, k = 1) => P.put(got, [X - x, lie(X, Z) - 0.02, Z - z], k, [x, 0, z]);
  to(birch, -3.6, -9.5, -3.46, -9.98);
  spruce(P, [[-3.2, -0.1, -12.72], [-3.42, 1.0, -12.72], [-3.52, 2.2, -12.8], [-3.46, 6.3, -12.9]], { low: 2.2, R: 1.3 }); // prettier-ignore
  to(tree, 2.4, -10.8, 4.5, -10.93);
  to(small, 2.3, -5.55, 4.95, -8.55, 1.05);
  to(gnomes, -4.55, -10.2, -4.65, -10.75);
  to(cane2, -3.95, -10.35, -4.05, -10.1);
  to(cane, 1.2, -11.6, 4.85, -10.15);
  to(mouth, -6.7, -13.0, 3.95, -9.95);
  to(mint, 1.9, -12.6, 3.7, -10.75);
  to(red, -5.6, -10.35, -3.75, -10.95);
  to(green, -2.9, -9.0, -5.75, -10.2);
}
