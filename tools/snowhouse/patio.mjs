// The patio behind the snow house as it was measured: a door in a bay, steps and two broad platforms down to one slab that runs level to its kerb, a roof
// on four posts, a garden behind a wall of rocks with stone steps down to the lower yard, and the sledding hill along the fence.
// The furniture is the old furniture, set down where the photographs have it. What grows there is in side.mjs.
import { add, dice, dim, lerp, sub, unit } from './kit.mjs';
import { CONC, SNOW, TRIM, pot, prism, railing, rock, wall } from './parts.mjs';
import { boards } from './front.mjs';
import { bare } from './plants.mjs';
const { PI, cos, sin, min, max, abs, hypot } = Math,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
  ease = (a, b, v) => ((v = clamp((v - a) / (b - a))), v * v * (3 - 2 * v));
export const LOW = -1.6944, DOOR = 1.08, PLAT = [0.48, 0.27], WOOD = '#cdb894'; // prettier-ignore
const SLAB = '#b4b8ba', JOINT = '#83878a', S0 = [0, 0, 1]; // prettier-ignore
/** the sledding hill: from the lower yard up to the lawn, as high as it was, straight beside the kerb */
export const HILL = [1.5, 12.2],
  hill = (x) => LOW * (1 - ease(HILL[0], HILL[1], x));
const side = (x) => (x > 8 ? 14.36 : x > 5 ? 13.45 + ((x - 5) / 3) * 0.91 : 13.3); // its north side
const inside = (Q, x, z) => {
  let on = false;
  for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) {
    const [a, b] = Q[i], [c, d] = Q[j]; // prettier-ignore
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) on = !on;
  }
  return on;
};
/** a piece of snow over a grid of cells of size s: y(x, z) how high, on(x, z) which cells */
function field(P, [x0, x1, z0, z1], s, y, on, surf) {
  const nx = Math.round((x1 - x0) / s), nz = Math.round((z1 - z0) / s), V = [], M = [], I = [], e = 0.05; // prettier-ignore
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz; // prettier-ignore
      V.push([x, y(x, z), z]);
      M.push(unit([(y(x - e, z) - y(x + e, z)) / (2 * e), 1, (y(x, z - e) - y(x, z + e)) / (2 * e)]));
      if (!i || !j || !on(x - s / 2, z - s / 2)) continue;
      const a = (j - 1) * (nx + 1) + i - 1;
      I.push([a, a + nx + 2, a + 1], [a, a + nx + 1, a + nx + 2]);
    }
  P.shape('snow', SNOW, V, M, I, surf);
}

// ---------- what goes, and what is only moved ----------
function clear(P) {
  const all = (B, o) => P.take(B, { cards: false, ...o }),
    of = (...n) => ({ solid: (c) => n.includes(c.s) });
  const K = {
    tile: all([6.6, 7.76, -0.05, 1, 5.7, 7.12]),
    cooler: all([6.94, 7.66, -0.05, 0.55, 7.3, 7.9]),
    arm1: all([7.58, 8.62, -0.05, 1, 4.9, 6.24]),
    sofa: all([8.68, 10.82, -0.05, 1, 4.68, 5.72]),
    arm2: all([7.86, 8.9, -0.05, 1, 6.8, 7.8]),
    fire: all([9.35, 10.45, -0.05, 0.7, 6.35, 7.45]),
    love: all([10.72, 11.72, -0.05, 1, 5.66, 7.34]),
    dining: all([11.62, 13.35, -0.05, 1, 5.94, 8.55], { solid: (c) => c.s !== 'pergola' && c.s !== 'hoopla' }),
    round: all([7.7, 8.3, -0.05, 0.6, 8.0, 8.62]),
    black: all([9.22, 10.78, -0.05, 1, 7.9, 8.64]),
    long: all([8.22, 12.38, -0.05, 2.6, 9.56, 10.96]),
    blue: all([8.44, 12.06, -0.05, 1.05, 11.1, 11.82]),
    grey: all([15.3, 16.7, -0.05, 1.1, 9.84, 11.34], of('bench')),
    lawn: all([13.98, 15.66, -0.05, 1, 11.08, 12.98], of('table', 'chair')),
    pots: all([6.5, 7.96, -0.05, 0.8, 10.68, 11.76]),
    holly: all([5.2, 6.8, -0.3, 2, 10.86, 12.1], { solid: (c) => c.s === 'holly', mat: (k, c, q) => k === 'leaf' || c.join() === '74,64,52' || (k === 'snow' && q.lo[1] > 0.4) }),
    bath: all([5.05, 5.85, -0.05, 0.95, 10.05, 10.85]),
    clock: all([10.2, 11.0, 1.55, 2.35, 4.33, 4.45]),
    trellis: all([11.08, 11.76, -0.05, 2.1, 4.4, 4.55]),
    hoops: all([12.28, 12.45, 0.75, 1.95, 5.33, 6.18], of('hoopla')),
    fan: all([8.6, 10.2, 2.5, 3.0, 6.95, 8.35]),
    woven: all([4.95, 5.7, 0.69, 1.6, 5.48, 6.24]),
    pong: all([1.76, 3.36, -1.75, 0.45, 5.1, 6.95]),
    bins: all([1.8, 3.1, -1.75, -0.9, 7.28, 8.66]),
    low: all([0.15, 1.85, -1.75, -0.9, 8.3, 9.46]),
    play: all([-3.65, 2.2, -1.75, 2.5, 10.0, 14.45], { solid: (c) => /^(swing|slide)/.test(c.s), mat: (k, c, q) => q.hi[1] > -1.45 }), // prettier-ignore
    sled: all([11.0, 12.6, 0, 0.3, 12.75, 13.6], of('sled')),
  };
  const still = (c) => !/^(ground|house|tree|bank)$/.test(c.s);
  all([1.2, 6.9, -0.45, 4.8, 4.27, 7.75], { solid: (c) => c.s !== 'ground' && (c.s !== 'house' || c.c[2] / 1.35 > 4.55), mat: (k, c, q) => q.hi[2] > 4.36 }); // prettier-ignore
  all([1.2, 6.9, -1.75, 4.8, 4.27, 7.75], { solid: (c) => c.s === 'deck', mat: (k, c, q) => k === 'wood' && q.lo[0] > 1.7 });
  P.take([2.9, 5.2, -0.1, 2.4, 6.6, 9.2], { solid: (c) => /bush|planter|stand|lamp/.test(c.s) }); // the shrub and pots by the steps
  P.take([4.6, 13.2, -0.05, 3.5, 5.0, 10.25], { solid: still, cards: false }); // the roof and its lights
  all([4.6, 15.2, 2.2, 3.5, 5.0, 10.25], { solid: (c) => /wire|bulb/.test(c.s), mat: (k, c, q) => (k === 'glow' && q.hi[0] - q.lo[0] < 0.1) || (k === 'matte' && q.hi[1] - q.lo[1] < 0.5 && q.hi[0] - q.lo[0] > 0.8) }); // prettier-ignore
  P.take([2.85, 9.6, -2.8, 0.2, 7.05, 12.55], { solid: (c) => c.s === 'rocks' || c.s === 'steps', mat: (k, c, q) => k !== 'snow' || q.hi[0] - q.lo[0] < 7 }); // prettier-ignore
  all([3.5, 12.7, -2.8, 0.12, 4.2, 16.95], { solid: () => false, mat: (k, c, q) => /snow|conc|cobble|block|plaster/.test(k) && q.lo[2] > 4.3 }); // prettier-ignore
  P.col = P.col.filter((c) => !(c.s === 'hill' || (c.s === 'ground' && c.t === 'box' && abs(c.c[1] + c.h[1]) < 0.02 && c.c[0] + c.h[0] < 12.7 * 1.35 && c.c[0] - c.h[0] > 3.5 * 1.35 && c.c[2] > 4.4 * 1.35))); // prettier-ignore
  P.more = P.more.filter((c) => c.s !== 'hill');
  all([-1.4, 11.1, -1.75, 0.15, 11.7, 16.95], { solid: () => false, mat: (k, c, q) => k === 'snow' && q.hi[0] - q.lo[0] > 6 && q.hi[1] - q.lo[1] > 0.5 }); // prettier-ignore
  P.take([9.2, 9.8, -0.3, 0.6, 15.6, 16.1], { solid: (c) => c.s === 'bush' });
  P.take([-1.4, 11.2, -1.8, 2.1, 16.6, 16.95], { solid: (c) => c.s === 'boards', cards: false }); // the fence that went up the old hill
  P.take([-1.8, 3, -1.75, -0.8, 14.9, 17.05], { solid: (c) => c.s === 'bank', mat: (k) => k === 'snow', cards: false }); // where one slides out
  all([1.35, 2.25, -1.65, 0.2, 4.0, 4.14]); // cellar windows that are now behind the platform
  return K;
}
function furnish(P, K) {
  const mv = (k, dx, dz, dy = 0) => P.put(K[k], [dx, dy, dz]);
  mv('tile', -0.55, 0.05);
  mv('cooler', -0.5, 0.2);
  mv('arm1', 0, 0.62);
  mv('sofa', 0, -0.06);
  mv('arm2', -0.5, 0.56);
  mv('fire', -0.55, 0.1);
  mv('love', -0.1, 0.22);
  mv('dining', 0.02, 0.8);
  mv('round', -0.1, 0.68);
  mv('black', -0.35, 0.3);
  mv('long', -0.85, 0.85);
  mv('blue', 0.35, 2.0);
  mv('grey', -1.75, 0.35);
  mv('lawn', -0.85, 0.75);
  mv('pots', 0.5, 1.35);
  mv('holly', 0.12, 1.3, -0.12);
  P.lathe('conc', CONC, [6.02, -0.12, 12.75], [[0, 0], [0.5, 0.15], [0.56, 0.7], [0.45, 1.25], [0, 1.62]], { n: 10, surf: 'holly', seen: 0 }); // its leaves
  mv('bath', -0.4, 1.72, -0.06);
  mv('clock', -0.67, 0, 0.42);
  mv('trellis', -0.4, 0);
  mv('hoops', 0.1, -0.15);
  mv('fan', -0.3, 0.1);
  mv('woven', -0.68, -0.33, DOOR - 0.7);
  mv('pong', -2.04, 0);
  mv('bins', -2.0, 0);
  mv('low', -3.9, 0);
  mv('play', -1.35, 0);
  mv('sled', 1.95, 2.3);
}

// ---------- the ground ----------
const FLOOR = [[5.0, 4.3], [12.6, 4.3], [12.6, 14.42], [8.0, 14.26], [5.6, 10.55], [5.0, 9.75]]; // prettier-ignore
/** the edge of the garden over the lower yard, where the rocks stand: south of the stone steps, and north of them */
const ROCKS = [[[1.72, 10.86], [1.9, 11.5], [2.3, 12.35], [2.95, 13.0], [4.1, 13.32], [5.5, 13.7], [6.8, 14.05], [7.95, 14.3]], [[1.62, 8.85], [1.62, 9.3]]]; // prettier-ignore
const GARDEN = [[1.6, 8.1], [5.05, 8.1], [5.05, 9.75], [5.65, 10.55], [8.0, 14.3], [6.8, 14.05], [5.5, 13.7], [4.1, 13.32], [2.95, 13.0], [2.3, 12.35], [1.9, 11.5], [1.72, 10.7], [2.3, 10.6], [2.3, 9.5], [1.62, 9.4]]; // prettier-ignore
/** how high the snow lies in the garden: level with the slab, trodden between it and the stone steps, a little mound by the bird bath */
export function bed(x, z) {
  const t = 1 - ease(0.35, 0.7, abs(z - (10.05 - 0.2 * ease(2.6, 4.8, x))));
  return -0.05 + (0.05 + 0.03 * sin(x * 2.3 + z) + 0.14 * ease(1.6, 0.4, hypot(x - 4.2, z - 12))) * (1 - t) - 0.02 * t;
}
/** snow blown in over the slab: none under the roof, and a soft edge */
function drift(x, z) {
  const w = 0.16 * sin(x * 1.7 + 0.6) + 0.09 * sin(x * 3.1 + z), v = 0.1 * sin(z * 2.1) + 0.06 * sin(z * 3.7), d = max(z - 10.4 + w, x - 12.42 + v); // prettier-ignore
  let y = -0.05 + 0.07 * ease(-0.35, 0.3, d);
  // where people sit and walk it is worn through to the stone
  for (const [a, b, u, q, t] of [[9.3, 11.75, 1.9, 0.42, 0.03], [6.55, 10.95, 0.75, 0.4, 0.9], [11.5, 13.0, 0.62, 0.3, 0.2]]) {
    const p = ((x - a) * cos(t) + (z - b) * sin(t)) / u, r = ((z - b) * cos(t) - (x - a) * sin(t)) / q, e = hypot(p, r) * (1 + 0.12 * sin(Math.atan2(r, p) * 3 + a)); // prettier-ignore
    y -= 0.07 * ease(1.25, 0.7, e);
  }
  return max(-0.06, y);
}
function ground(P) {
  prism(P, 'conc', SLAB, FLOOR, -0.4, 0, null, { skip: [0, 1] });
  for (const [a, b, c, d] of [[5.0, 12.6, 4.3, 9.75], [5.8, 12.6, 9.75, 10.9], [6.7, 12.6, 10.9, 12.2], [7.6, 12.6, 12.2, 13.6], [8.1, 12.6, 13.6, 14.36]]) P.box('conc', SLAB, [(a + b) / 2, -1.3, (c + d) / 2], [b - a, 2.6, d - c], { surf: 'ground', seen: 0, aim: 1 }); // prettier-ignore
  P.poly('conc', SLAB, FLOOR.map(([x, z]) => [x, -0.002, z]), [0, 1, 0], 'ground', { seen: 0 }); // prettier-ignore
  const line = (a, b, w = 0.011) => {
    const u = unit([b[0] - a[0], 0, b[1] - a[1]]), n = [-u[2] * w, u[0] * w]; // prettier-ignore
    P.poly('matte', JOINT, [[a[0] + n[0], 0.003, a[1] + n[1]], [b[0] + n[0], 0.003, b[1] + n[1]], [b[0] - n[0], 0.003, b[1] - n[1]], [a[0] - n[0], 0.003, a[1] - n[1]]], [0, 1, 0]); // prettier-ignore
  };
  for (const [a, b] of [[[5.02, 9], [12.6, 8.95]], [[5.95, 4.8], [5.8, 10.8]], [[8.2, 4.4], [8.1, 14.2]], [[10.4, 4.4], [10.35, 14.3]], [[5.6, 6.7], [12.6, 6.7]], [[6.6, 11.9], [12.6, 11.9]]]) line(a, b); // prettier-ignore
  field(P, [5.5, 12.64, 9.6, 14.4], 0.17, drift, (x, z) => inside(FLOOR, x, z) && drift(x, z) > -0.045, null);
  field(P, [11.8, 12.64, 4.4, 9.6], 0.14, drift, (x, z) => drift(x, z) > -0.045, null);
  // the kerb
  const KERB = [[12.62, 14.44], [8.0, 14.28], [5.6, 10.55], [5.0, 9.75], [5.0, 9.02]]; // prettier-ignore
  KERB.slice(1).forEach((b, i) => {
    const a = KERB[i], l = hypot(b[0] - a[0], b[1] - a[1]), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]), low = i ? -0.35 : -1.0, n = i > 1 ? 1 : 4; // prettier-ignore
    P.box('conc', '#c3c7c8', [(a[0] + b[0]) / 2, (low + 0.05) / 2, (a[1] + b[1]) / 2], [l + 0.08, 0.05 - low, 0.17], { yaw, surf: 'steps', aim: !i });
    for (let k = 0; k < n; k++) {
      const [x, z] = lerp(a, b, (k + 0.45) / n);
      P.cap([x, 0.05, z], (l / n) * 0.8, 0.15, 0.035, 'steps', { yaw });
    }
  });
  field(P, [1.5, 8.1, 8.0, 14.4], 0.22, bed, (x, z) => inside(GARDEN, x, z), 'ground');
  P.box('conc', SLAB, [3.7, -0.9, 9.9], [2.7, 1.55, 3.2], { surf: 'ground', seen: 0 });
  P.box('conc', SLAB, [4.6, -0.9, 12.2], [3.4, 1.55, 1.6], { surf: 'ground', seen: 0 });
  // the hill, and the flat run at its foot
  field(P, [1.0, 12.64, 13.0, 16.84], 0.24, (x) => hill(x) + 0.005, (x, z) => z > side(x) - 0.5, null); // prettier-ignore
  const n = 30, w = (12.62 - HILL[0]) / n; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = HILL[0] + w * i, b = a + w, y0 = hill(a), y1 = hill(b), L = hypot(b - a, y1 - y0), m = (a + b) / 2, z0 = side(m) - 0.2, d = unit([-(y1 - y0), b - a, 0]); // prettier-ignore
    P.solid({ t: 'box', s: 'hill', c: [m - d[0] * 0.35, (y0 + y1) / 2 - d[1] * 0.35, (z0 + 16.84) / 2], h: [(16.84 - z0) / 2, 0.35, L / 2 + 0.02], r: [PI / 2, -Math.atan2(y1 - y0, b - a), 0] }, 1); // prettier-ignore
  }
  boards(P, [[-1.3, 16.8], [1.2, 16.8], [3.6, 16.8], [5.5, 16.8], [7.3, 16.8], [9.2, 16.8], [11.1, 16.8]], 1.8, { col: '#d0c4b1', foot: (x) => hill(x) }); // prettier-ignore
}
function rocks(P) {
  const C = ['#8f949a', '#80868f', '#9b9c9c', '#757c86', '#8a8f93'], r = dice(173); // prettier-ignore
  for (const L of ROCKS)
    L.slice(1).forEach((b, i) => {
      const a = L[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(l / 0.6)), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; // prettier-ignore
      for (let k = 0; k < n; k++) {
        const p = lerp(a, b, (k + 0.5) / n), y0 = hill(p[0]), H = 0.02 - y0, m = max(1, Math.ceil(H / 0.52)), h = H / m; // prettier-ignore
        for (let j = 0; j < m; j++) {
          const o = (m - 1 - j) * 0.13, q = (j % 2 ? 0.22 : 0) + (r() - 0.5) * 0.1; // prettier-ignore
          rock(P, [p[0] - u[1] * o + u[0] * q, y0 + h * j - 0.02, p[1] + u[0] * o + u[1] * q], [0.74 + r() * 0.16, h * 0.96, 0.7], 100 + i * 31 + k * 7 + j, { mat: 'matte', col: C[Math.floor(r() * 5)], snow: j === m - 1 && r() < 0.7 }); // prettier-ignore
        }
      }
    });
  prism(P, 'matte', '#5b6068', GARDEN, -1.75, -0.14, 'rocks', { top: 0, skip: [0, 1, 2, 3] }); // earth behind them
  // the steps up through them, flat stones on top of each other
  const n = 8;
  for (let i = 0; i < n; i++) {
    const x0 = 0.12 + i * 0.275, y = LOW + ((-0.05 - LOW) * (i + 1)) / n, e = 0.05 * sin(i * 2.7); // prettier-ignore
    P.box('matte', ['#a0a3a4', '#92969a', '#a9aaa8'][i % 3], [(x0 + 2.5) / 2 - 0.03, y - 0.05, 10.05 + e], [2.5 - x0 + 0.06, 0.1, 1.02 + 0.08 * sin(i * 1.9)], { surf: 'steps', aim: 1 }); // prettier-ignore
    P.box('matte', '#686d74', [(x0 + 2.5) / 2 + 0.02, (LOW + y - 0.2) / 2, 10.05], [2.5 - x0, y - LOW, 0.94], { surf: 'steps', faces: '-x+z-z' });
    if (i % 2) P.cap([x0 + 0.13, y, 10.05 + e + (i % 4 > 1 ? 0.32 : -0.3)], 0.2, 0.34, 0.035, 'steps');
  }
  for (const z of [9.34, 10.84]) for (const [x, h] of [[0.75, 0.55], [1.25, 0.95]]) for (let j = 0; j < h / 0.45; j++) rock(P, [x + j * 0.06, LOW + j * 0.44, z], [0.6, 0.44, 0.42], Math.round(300 + x * 10 + j + z), { mat: 'matte', col: C[(j + Math.round(x * 4)) % 5], snow: 0 }); // prettier-ignore
}

// ---------- door, steps, platforms, balcony ----------
function plate(P, mat, col, Q, y0, y1, surf, o = {}) {
  prism(P, mat, col, Q, y0, y1, surf, o);
  P.poly(mat, dim(o.side || col, 0.86), Q.map(([x, z]) => [x, y0, z]), [0, -1, 0], surf, { p: o.p, aim: !!o.p }); // prettier-ignore
}
function bay(P) {
  const A = [2.44, 4.2], B = [2.95, 4.84], C = [5.03, 4.84], D = [5.62, 4.33], len = (a, b) => hypot(b[0] - a[0], b[1] - a[1]), yaw = (a, b) => -Math.atan2(b[1] - a[1], b[0] - a[0]); // prettier-ignore
  const win = (w) => [[0.14, 1.7, w - 0.28, 1.56, 'win', { cross: 'h', shutters: [0, 0], head: 0 }]];
  wall(P, [A[0], 0, A[1]], yaw(A, B), len(A, B), 3.5, win(len(A, B)), { thick: 0.12 });
  wall(P, [C[0], 0, C[1]], yaw(C, D), len(C, D), 3.5, win(len(C, D)), { thick: 0.12 });
  const T = wall(P, [B[0], 0, B[1]], 0, C[0] - B[0], 3.5, [[0.05, DOOR, 1.98, 2.26, 'door']], { thick: 0.12 });
  P.box('conc', CONC, [4.0, 1.75, 4.45], [2.3, 3.5, 0.5], { surf: 'house', seen: 0 });
  const F = (c, x, y, w, h, z = -0.04, d = 0.1, o = {}) => P.box('paint', c, T(x, y, z), [w, h, d], { surf: 'house', p: 'house.door', ...o }); // prettier-ignore
  F(TRIM, 1.04, DOOR + 2.22, 1.98, 0.09), F(TRIM, 0.09, DOOR + 1.1, 0.08, 2.2), F(TRIM, 1.99, DOOR + 1.1, 0.08, 2.2), F(TRIM, 1.04, DOOR + 1.1, 0.05, 2.2); // prettier-ignore
  const pane = (x, y, h, z) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => T(x + a * 0.255, y + b * h, z)); // prettier-ignore
  for (const x of [0.575, 1.505]) {
    F('#7b706b', x, DOOR + 1.09, 0.88, 2.16, -0.09, 0.06, { aim: 1 });
    F('#8f847e', x, DOOR + 1.12, 0.6, 1.84, -0.055, 0.02);
    P.poly('paint', '#c4cfda', pane(x, DOOR + 1.12, 0.87, -0.042), S0, 'house', { p: 'house.window' });
    for (let i = 1; i < 14; i++) P.poly('paint', '#a3b0c0', pane(x, DOOR + 0.25 + (1.74 * i) / 14, 0.008, -0.04), S0);
  }
  P.box('metal', '#26262a', T(0.93, DOOR + 0.98, -0.03), [0.05, 0.24, 0.05], { surf: 'house' });
  plate(P, 'paint', TRIM, [[2.0, 4.2], [2.72, 5.16], [5.26, 5.16], [6.0, 4.33], [6.0, 4.2]], 3.46, 3.64, 'house', { side: '#e6e7e6' }); // prettier-ignore
  plate(P, 'snow', SNOW, [[2.2, 4.22], [2.8, 5.04], [5.18, 5.04], [5.8, 4.3], [5.8, 4.22]], 3.64, 3.72, 'roof', { side: '#e6edf7' }); // prettier-ignore
}
/** the two broad platforms the steps come down to */
const BROAD = [
  [PLAT[1], [[1.72, 5.4], [5.24, 5.4], [5.24, 7.6], [5.02, 9.0], [3.2, 8.3], [1.72, 8.35]]],
  [PLAT[0], [[1.72, 4.3], [5.0, 4.3], [5.0, 7.12], [4.2, 7.22], [3.2, 8.02], [1.72, 8.06]]],
]; // prettier-ignore
function steps(P) {
  const c = '#bcc0c1';
  for (const [y, Q] of BROAD) prism(P, 'conc', c, Q, -0.3, y, 'steps', { side: dim(c, 0.88) });
  P.box('conc', c, [3.4, -0.6, 6.0], [3.2, 1.7, 3.4], { surf: 'steps', seen: 0 });
  P.box('conc', c, [2.45, -0.5, 7.9], [1.4, 1.5, 0.7], { surf: 'steps', seen: 0 });
  for (const [y, z, e] of [[DOOR - 0.4, 6.85, 0.1], [DOOR - 0.2, 6.48, 0.05], [DOOR, 6.06, 0]]) P.box('conc', dim(c, y === DOOR ? 1.05 : 1), [3.98, (y + 0.3) / 2, (4.84 + z) / 2], [1.98 + e * 2, y - 0.3, z - 4.84], { surf: 'steps', faces: '+x-x+y+z', aim: 1 }); // prettier-ignore
  railing(P, [[3.06, DOOR, 4.98], [3.06, DOOR, 5.98], [2.95, PLAT[0], 6.86]], 0.96, { surf: 'steps' }); // prettier-ignore
  railing(P, [[4.9, DOOR, 4.98], [4.9, DOOR, 5.98], [5.05, PLAT[1], 6.95]], 0.96, { surf: 'steps' }); // prettier-ignore
  // the wall under it over the lower yard, and the wooden rail along its edge
  P.box('conc', '#b0b4b4', [1.65, (LOW + 0.42) / 2, 6.5], [0.16, 0.62 - LOW, 4.6], { surf: 'steps', aim: 1 });
  fence(P, [4.4, 6.0, 7.4, 8.74].map((z) => [1.65, 0.52, z]), 0.9, 'steps'); // prettier-ignore
}
/** a rail of grey wood: posts, a flat top, flat sticks */
function fence(P, L, h, surf, { col = '#a39786', gap = 0.15 } = {}) {
  L.forEach((q) => P.box('wood', dim(col, 0.94), [q[0], q[1] + h / 2, q[2]], [0.1, h, 0.1], { surf }));
  L.slice(1).forEach((b, i) => {
    const a = L[i], l = hypot(b[0] - a[0], b[2] - a[2]), yaw = -Math.atan2(b[2] - a[2], b[0] - a[0]), m = lerp(a, b, 0.5), n = Math.round(l / gap); // prettier-ignore
    P.box('wood', dim(col, 1.08), add(m, [0, h, 0]), [l + 0.1, 0.045, 0.14], { yaw, surf, aim: 1 });
    P.box('wood', col, add(m, [0, h - 0.1, 0]), [l, 0.09, 0.04], { yaw, surf });
    P.box('wood', col, add(m, [0, 0.12, 0]), [l, 0.09, 0.04], { yaw, surf });
    for (let k = 1; k < n; k++) P.box('wood', k % 3 ? col : dim(col, 1.05), add(lerp(a, b, k / n), [0, h / 2, 0]), [0.075, h - 0.12, 0.028], { yaw, surf, faces: '+x-x+z-z' }); // prettier-ignore
  });
}
function balcony(P) {
  const x0 = 2.24, x1 = 5.9, z0 = 4.24, z1 = 7.5, y = 4.24, X = (x0 + x1) / 2, Z = (z0 + z1) / 2; // prettier-ignore
  P.box('wood', '#a79b8a', [X, y - 0.04, Z], [x1 - x0, 0.08, z1 - z0], { surf: 'deck', aim: 1 });
  for (let x = x0 + 0.14; x < x1; x += 0.14) P.poly('wood', '#7b7164', [[x - 0.006, y + 0.002, z0], [x + 0.006, y + 0.002, z0], [x + 0.006, y + 0.002, z1], [x - 0.006, y + 0.002, z1]], [0, 1, 0]); // prettier-ignore
  for (let i = 0; i <= 8; i++) P.box('wood', '#7d7265', [x0 + 0.03 + ((x1 - x0 - 0.06) * i) / 8, y - 0.17, Z], [0.055, 0.18, z1 - z0], { surf: 'deck' }); // prettier-ignore
  P.box('wood', '#9b8f7e', [X, y - 0.17, z1 + 0.02], [x1 - x0, 0.2, 0.045], { surf: 'deck' });
  P.box('wood', '#8c8071', [X, y - 0.37, 6.87], [x1 - x0 + 0.3, 0.22, 0.14], { surf: 'deck' });
  fence(P, [[x0 + 0.05, z0 + 0.1], [x0 + 0.05, 5.9], [x0 + 0.05, z1 - 0.05], [4.1, z1 - 0.05], [x1 - 0.05, z1 - 0.05], [x1 - 0.05, 5.9], [x1 - 0.05, z0 + 0.1]].map(([x, z]) => [x, y, z]), 0.98, 'deck'); // prettier-ignore
  // one post beside the steps, on the slab, one on the platform
  for (const [x, f] of [[5.46, 0], [2.36, PLAT[0]]]) {
    P.box('wood', '#dcc7a0', [x, (f + y - 0.48) / 2, 6.87], [0.17, y - 0.48 - f, 0.17], { surf: 'deck', aim: 1 });
    P.box('wood', '#c4b08c', [x, f + 0.15, 6.87], [0.3, 0.3, 0.3], { surf: 'deck' });
  }
}

// ---------- the roof on four posts ----------
export const POSTS = [[6.78, 5.5], [12.58, 5.58], [12.4, 10.12], [6.42, 10.16]]; // prettier-ignore
function pergola(P) {
  const [NW, NE, SE, SW] = POSTS, top = 2.78; // prettier-ignore
  const B = (a, b, y, h, w, c = WOOD) => P.box('wood', c, [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2], [hypot(b[0] - a[0], b[1] - a[1]), h, w], { yaw: -Math.atan2(b[1] - a[1], b[0] - a[0]), surf: 'pergola', aim: h > 0.2 }); // prettier-ignore
  for (const [x, z] of POSTS) {
    P.box('wood', WOOD, [x, top / 2, z], [0.2, top, 0.2], { surf: 'pergola', aim: 1 });
    P.box('wood', dim(WOOD, 0.88), [x, 0.17, z], [0.35, 0.34, 0.35], { surf: 'pergola' });
    P.box('wood', dim(WOOD, 1.06), [x, 0.35, z], [0.37, 0.03, 0.37], { surf: 'pergola' });
  }
  const out = (a, b, e) => {
    const u = unit([b[0] - a[0], 0, b[1] - a[1]]);
    return [[a[0] - u[0] * e, a[1] - u[2] * e], [b[0] + u[0] * e, b[1] + u[2] * e]]; // prettier-ignore
  };
  B(...out(NW, NE, 0.78), top + 0.13, 0.26, 0.15);
  B(...out(SW, SE, 0.78), top + 0.13, 0.26, 0.15);
  B(NE, SE, top - 0.12, 0.24, 0.14, dim(WOOD, 0.95));
  B(NW, SW, top - 0.12, 0.24, 0.14, dim(WOOD, 0.95));
  // the slanting bits in the corners
  POSTS.forEach(([x, z], i) => {
    const sx = i === 1 || i === 2 ? -1 : 1, sz = i < 2 ? 1 : -1; // prettier-ignore
    P.rod('wood', dim(WOOD, 0.92), [x + sx * 0.06, 2.12, z], [x + sx * 0.72, top + 0.04, z], 0.062, { n: 4, surf: 'pergola' });
    P.rod('wood', dim(WOOD, 0.92), [x, 2.08, z + sz * 0.06], [x, top - 0.2, z + sz * 0.62], 0.062, { n: 4, surf: 'pergola' });
  });
  const R = [[5.75, 4.92], [13.35, 4.98], [13.25, 10.92], [5.62, 10.98]], y = top + 0.26, n = 17; // prettier-ignore
  for (let i = 0; i <= n; i++) {
    const a = lerp(R[0], R[1], 0.01 + (0.98 * i) / n), b = lerp(R[3], R[2], 0.01 + (0.98 * i) / n); // prettier-ignore
    B([a[0], a[1] + 0.05], [b[0], b[1] - 0.05], y + 0.08, 0.16, 0.06, i === 0 || i === n ? WOOD : '#b9a581');
  }
  plate(P, 'paint', '#bfc3c0', R, y + 0.165, y + 0.21, 'pergola', { side: '#dfe0dc', top: 0, p: 'pergola.roof' });
  P.poly('paint', '#bfc3c0', R.map(([x, z]) => [x, y + 0.21, z]), [0, 1, 0], 'pergola', { p: 'pergola.roof', aim: 1 });
  for (let i = 1; i < 26; i++) {
    const a = lerp(R[0], R[1], i / 26), b = lerp(R[3], R[2], i / 26); // prettier-ignore
    P.poly('paint', '#a3a8a8', [[a[0] - 0.02, y + 0.213, a[1]], [a[0] + 0.02, y + 0.213, a[1]], [b[0] + 0.02, y + 0.213, b[1]], [b[0] - 0.02, y + 0.213, b[1]]], [0, 1, 0]); // prettier-ignore
  }
  // sail cloth rolled down between the two western posts
  const V = [], M = [], I = [], w = 40, h = 8, a = [6.7, 5.64], b = [6.38, 10.02]; // prettier-ignore
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      const u = i / w, v = j / h, p = lerp(a, b, u), s = abs(sin(u * PI * 5)), k = (j - 1) * (w + 1) + i - 1; // prettier-ignore
      V.push([p[0] + 0.05 * sin(i * 1.05) * (0.3 + v) + (j === h ? 0.05 : 0), 2.5 - 0.04 * s - v * (0.68 + 0.09 * s), p[1]]); // prettier-ignore
      M.push(unit([-1, 0.1, 0.35 * cos(i * 1.05)]));
      if (i && j) I.push([k, k + 1, k + w + 2], [k, k + w + 2, k + w + 1]);
    }
  P.shape('linen', '#d3c4a6', V, M, I, 'shade', { aim: 1 });
  // strings of lights
  const string = (p, q, k, sag) => {
    let l = p;
    for (let i = 1; i <= k; i++) {
      const t = i / k, m = add(lerp(p, q, t), [0, -sag * 4 * t * (1 - t), 0]); // prettier-ignore
      P.rod('matte', '#2a2a2e', l, m, 0.009, { n: 3, ends: 0, surf: 'wire' });
      if (i < k) P.lathe('glow', '#ffd28a', add(m, [0, -0.11, 0]), [[0, 0], [0.032, 0.03], [0.034, 0.06], [0.014, 0.1]], { n: 7, surf: 'bulb' }); // prettier-ignore
      l = m;
    }
  };
  const at = ([x, z], dx, dz, h = 2.7) => [x + dx, h, z + dz];
  string(at(NW, 0.12, 0.14), at(NE, -0.12, 0.14), 14, 0.12);
  string(at(SW, 0.12, -0.14), at(SE, -0.12, -0.14), 14, 0.12);
  string(at(NE, -0.14, 0.14, 2.5), at(SE, -0.14, -0.14, 2.5), 9, 0.1);
  string(at(NW, 0.14, 0.14, 2.62), at(SE, -0.14, -0.14, 2.62), 13, 0.24);
  P.rod('matte', '#2a2a2e', [9.24, 3.04, 8.2], [9.24, 2.56, 8.2], 0.008, { n: 4 });
  P.lump('glow', '#f2c23c', [9.24, 2.44, 8.2], [0.26, 0.26, 0.26], { n: 12, m: 8, surf: 'lantern' });
}

// ---------- pots and glass balls ----------
function pots(P) {
  const BLUE = '#2b4fa8', NAVY = '#26407f', CLAY = '#c97a4e', CREAM = '#e6dfd0', [a, b] = PLAT; // prettier-ignore
  for (const [x, z, y, r, h, c, shape, seed] of [
    [2.6, 7.62, a, 0.36, 0.42, BLUE, 'bowl'], [3.36, 7.5, a, 0.24, 0.32, CLAY, 'low'], [3.5, 8.06, b, 0.17, 0.34, NAVY, 'urn'], [3.95, 7.9, b, 0.33, 0.26, CREAM, 'low'],
    [4.38, 8.36, b, 0.24, 0.26, '#c8a877', 'tub'], [4.72, 7.98, b, 0.29, 0.28, CREAM, 'low', 7], [3.86, 8.98, -0.03, 0.34, 0.62, CLAY, 'tall'], [4.56, 9.36, -0.03, 0.27, 0.4, BLUE, 'bowl', 5],
  ]) { // prettier-ignore
    pot(P, [x, y, z], r, h, c, { shape });
    if (seed) bare(P, [x, y + h * 0.9, z], { h: 0.42, wide: 0.9, n: 5, seed, col: '#8f8a5c', r0: 0.008, forks: 1, surf: 'planter' });
  }
  // the basket has a handle
  const p = (t) => [4.38 + cos(t) * 0.22, b + 0.24 + sin(t) * 0.36, 8.36];
  for (let i = 0; i < 8; i++) P.rod('matte', '#b99868', p((PI * i) / 8), p((PI * (i + 1)) / 8), 0.014, { n: 5, ends: 0, surf: 'planter' }); // prettier-ignore
  // glass balls: two on the ground, one on a stick
  for (const [x, z, r, h] of [[4.72, 11.45, 0.13, 0], [6.62, 12.0, 0.11, 0], [3.2, 11.55, 0.11, 0.62]]) {
    const y = bed(x, z);
    if (h) P.rod('metal', '#26262a', [x, y - 0.1, z], [x, y + h, z], 0.014, { n: 5, surf: 'planter' });
    P.lump('glass', '#2456c8', [x, y + h + r * 0.92, z], [r * 2, r * 2, r * 2], { n: 14, m: 9, surf: 'planter' });
  }
}
export function buildPatio(P) {
  const K = clear(P);
  ground(P);
  rocks(P);
  P.box('conc', CONC, [-0.55, 4.25, 4.1], [8.3, 3.2, 0.2], { surf: 'house', seen: 0 }); // the wall over the lower yard
  // the lofts are full, so that nothing can be lost in there
  for (const [x0, x1, y0, y1, z0, z1] of [[-11.5, -4.7, 2.8, 5.1, -4.1, 3.2], [-11.5, -4.7, 5, 6.5, -2.2, 1.2], [-4.7, -4.3, 0, 6.2, -4.9, 4.1], [5.2, 5.56, 0, 6.2, -4.5, 4.1], [-4.7, 5.56, 6, 7.5, -3.7, 2.8], [-4.7, 5.56, 7.4, 8.8, -2.2, 1.2], [5.5, 11.5, 2.8, 4.6, -2.8, 2]]) P.box('conc', CONC, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0], { surf: 'house', seen: 0 }); // prettier-ignore
  bay(P);
  steps(P);
  balcony(P);
  pergola(P);
  furnish(P, K);
  pots(P);
}
