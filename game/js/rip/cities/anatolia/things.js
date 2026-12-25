// What stands about on the terraces: low sofas, tea, breakfast, jars, lamps of coloured glass, vines on a frame. Pure, runs in node.
// Measures of a piece: x to the right, +z to the front, y: the floor it stands on.
import { HUE, tone, dice, beam, flat, disc, floorOn, cloth, steam, pool, lit } from '../kit/draw.js';
import { vine } from './yard.js';
import { C } from './look.js';
import { cushion, kilim, WOOL } from './wool.js';
const { PI, sin, cos, max, round } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  T = (c, o) => ({ m: 'thin', c, s: null, ...o });
/** a big jar for oil or grain, taller than wide. k its size, c. lying: 1 on its side */
export function jar(out, x, y, z, k = 1, c = '#c8724a', o = {}) {
  const P = [[0.13, 0], [0.24, 0.16], [0.31, 0.44], [0.28, 0.64], [0.14, 0.86], [0.17, 0.94, '#4a2436'], [0, 0.92]]; // prettier-ignore
  out.lathe(
    [x, y, z],
    P.map(([r, h, k2]) => (k2 ? [r * k, h * k, k2] : [r * k, h * k])),
    W(c, { seg: 10 }),
  );
  if (o.belt !== 0) out.lathe([x, y, z], [[0.3 * k, 0.37 * k], [0.324 * k, 0.45 * k], [0.306 * k, 0.55 * k]], T(o.belt || tone(c, 0.35), { seg: 10 })); // prettier-ignore
  if (o.ears !== 0) for (const s of [-1, 1]) out.tube([[x + s * 0.15 * k, y + 0.84 * k, z], [x + s * 0.27 * k, y + 0.82 * k, z], [x + s * 0.29 * k, y + 0.62 * k, z]], 0.024 * k, T(tone(c, -0.1), { seg: 4 })); // prettier-ignore
  if (o.s !== null) out.hard({ t: 'cyl', c: out.P(x, y + 0.46 * k, z), r: 0.29 * k, h: 0.46 * k }, { s: 'clay' });
}
/** a small lamp hung from x, y, z: a ball of coloured glass in brass, light in it. r, cols, down: how long its chain is */
export function glassLamp(out, x, y, z, r = 0.16, cols = ['#ffb347', '#e8485a', '#ffe08a'], down = 0.35, o = {}) {
  const Y = y - down - r * 1.1,
    n = o.n || 10,
    q = dice(round((x + z) * 31) + 5),
    P = (i, j) => { const e = (j / 6) * PI, a = ((i + (j % 2) * 0.5) / n) * 2 * PI; return [x + sin(a) * sin(e) * r, Y - cos(e) * r * 0.94, z + cos(a) * sin(e) * r]; }, // prettier-ignore
    g = (p, c) => out.poly(p, { m: 'glow', c, s: null });
  // rings of triangles, each a piece of glass
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < n; i++) {
      const k = j % 2,
        ca = cols[(i + j * 2) % cols.length],
        cb = j === 2 || j === 3 ? '#fff3cf' : cols[(i + j + (q() < 0.3 ? 1 : 0)) % cols.length];
      if (j) g([P(i, j), P(i + 1, j), P(i + k, j + 1)], ca);
      if (j < 5) g(k ? [P(i, j), P(i + 1, j + 1), P(i, j + 1)] : [P(i, j + 1), P(i + 1, j), P(i + 1, j + 1)], cb);
    }
  const brass = '#c98a3c';
  out.lathe([x, Y + r * 0.72, z], [[r * 0.6, 0], [r * 0.5, r * 0.2], [r * 0.2, r * 0.42], [r * 0.12, r * 0.6], [0, r * 0.66]], { m: 'thin', c: brass, s: null, seg: 7 }); // prettier-ignore
  out.lathe([x, Y - r * 1.32, z], [[0, 0], [r * 0.12, r * 0.12], [r * 0.09, r * 0.28], [r * 0.34, r * 0.5], [0, r * 0.5]], W(brass, { seg: 8 })); // prettier-ignore
  if (down > 0.05) out.rod([x, Y + r * 1.3, z], [x, y, z], 0.007, T(o.chain || '#8a5f3c', { seg: 4 }));
}
/** a lamp of beaten brass with light coming out of its many holes */
export function brassLamp(out, x, y, z, r = 0.2, down = 0.4) {
  const Y = y - down - r;
  out.lathe([x, Y - r, z], [[0, 0], [r * 0.5, r * 0.18], [r * 0.92, r * 0.62], [r, r], [r * 0.86, r * 1.42], [r * 0.4, r * 1.85], [r * 0.14, r * 2.1], [r * 0.1, r * 2.4], [0, r * 2.42]], { m: 'glow', c: '#b8652c', s: null, seg: 12 }); // prettier-ignore
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 12; i++) {
      const e = 0.75 + j * 0.42,
        a = ((i + (j % 2) * 0.5) / 12) * 2 * PI,
        s = r * 0.085,
        k = r * 1.02,
        c = [x + sin(a) * sin(e) * k, Y - cos(e) * k, z + cos(a) * sin(e) * k];
      out.poly([[-s, 0], [0, -s * 1.5], [s, 0], [0, s * 1.5]].map(([u, v]) => [c[0] + cos(a) * u, c[1] + v, c[2] - sin(a) * u]), { m: 'glow', c: '#fff0b0', s: null, two: 1 }); // prettier-ignore
    }
  out.rod([x, Y + r * 1.4, z], [x, y, z], 0.008, T('#8a5f3c', { seg: 4 }));
}
/** a glass of tea: narrow in the middle, on a small plate */
export function tea(out, x, y, z, o = {}) {
  const m = o.m || 'thin';
  out.lathe([x, y, z], [[0.062, 0.012], [0, 0.013, o.c || '#d8455a']], { m, c: '#fff6e6', s: null, seg: 7 }); // prettier-ignore
  out.lathe([x, y + 0.012, z], [[0.022, 0], [0.03, 0.02], [0.021, 0.05], [0.032, 0.092], [0, 0.09, '#f0a878']], { m, c: '#c8401f', s: null, seg: 6 }); // prettier-ignore
}
/** two pots, one on the other, as tea is made here */
export function teapot(out, x, y, z, o = {}) {
  const c = o.c || '#d78a4a',
    m = o.m || 'thin';
  out.lathe([x, y, z], [[0.1, 0], [0.125, 0.05], [0.12, 0.12], [0.08, 0.165], [0.075, 0.18], [0.095, 0.21], [0.1, 0.26], [0.07, 0.31], [0.03, 0.325], [0.022, 0.35], [0, 0.355]], { m, c, s: null, seg: 12 }); // prettier-ignore
  for (const [h, l] of [
    [0.09, 0.13],
    [0.235, 0.1],
  ]) {
    // prettier-ignore
    out.tube([[x + 0.1, y + h - 0.02, z], [x + 0.1 + l * 0.6, y + h, z], [x + 0.1 + l, y + h + 0.07, z]], 0.012, { m, c, s: null, seg: 5 }); // prettier-ignore
    out.tube([[x - 0.09, y + h + 0.05, z], [x - 0.16, y + h + 0.05, z], [x - 0.16, y + h - 0.03, z], [x - 0.1, y + h - 0.04, z]], 0.01, { m: 'thin', c: '#5a3040', s: null, seg: 5 }); // prettier-ignore
  }
  if (o.steam !== 0) steam(out, x + 0.2, y + 0.36, z, 0.1, 0.55);
}
/** a small bowl with something good in it. c: what is in it, c2: the bowl */
export function bowlOf(out, x, y, z, r, c, c2 = '#fff6e6', o = {}) {
  const m = o.m || 'thin';
  out.lathe([x, y, z], [[r * 0.5, 0], [r, r * 0.52], [r * 0.84, r * 0.5, tone(c2, 0.3)], [0, r * (o.heap || 0.5), c]], { m, c: c2, s: null, seg: 8 }); // prettier-ignore
  if (o.dots) for (let i = 0; i < 3; i++) { const a = i * 2.1 + x * 9, d = r * 0.42; floorOn(out, disc(x + cos(a) * d, z + sin(a) * d, r * 0.26, 5), i % 2 ? o.dots : tone(o.dots, 0.25), y + r * 0.6, { m }); } // prettier-ignore
}
/** a low round table of beaten copper on a wooden foot, tea on it. o: r, h */
export function tray(out, x, y, z, o = {}) {
  const r = o.r || 0.42,
    h = o.h || 0.36,
    m = o.m;
  out.lathe([x, y, z], [[r * 0.62, 0], [r * 0.55, h * 0.2], [r * 0.3, h * 0.5], [r * 0.5, h * 0.92], [0, h * 0.93]], { m: m || 'wall', c: C.wood, s: null, seg: 8 }); // prettier-ignore
  out.lathe([x, y + h * 0.92, z], [[r * 0.94, 0], [r, 0.035, '#f3b26a'], [r * 0.93, 0.03, '#e2934e'], [r * 0.6, 0.018, '#eba45c'], [0, 0.018, '#f0b06a']], { m: m || 'wall', c: '#c8783c', s: null, seg: 18 }); // prettier-ignore
  if (o.hard !== 0) out.hard({ t: 'cyl', c: out.P(x, y + h / 2, z), r: r * 0.95, h: h / 2 }, { s: 'metal' });
  const Y = y + h * 0.92 + 0.02,
    n = o.n ?? 3;
  for (let i = 0; i < n; i++) tea(out, x + cos(i * 2.2 + x) * r * 0.66, Y, z + sin(i * 2.2 + x) * r * 0.66, { m, c: i % 2 ? '#2f9aa0' : '#d8455a' }); // prettier-ignore
  if (o.pot) teapot(out, x, Y, z, { m: o.gleam ? 'metal' : m });
  if (o.sweets !== 0) bowlOf(out, x - r * 0.25, Y, z + r * 0.1, 0.075, '#e8a03c', '#2f9aa0', { m, dots: '#f6c25a' });
}
/** a low sofa of boards with a mattress of wool and a row of cushions, its back to -z. L long. k: which wool. solid, one can sit on it (seat .4) */
export function sofa(out, x, y, z, yaw, L, k = 0, o = {}) {
  const [f, b, p, q, r] = WOOL[k % WOOL.length],
    d = o.d || 0.82;
  out.in(x, y, z, yaw, (g) => {
    g.box([0, 0.12, 0], [L, 0.24, d], W(o.wood || C.wood2, { skip: 'yY' }));
    for (let i = 0; i < round(L / 0.9); i++) flat(g, [[-L / 2 + 0.06 + i * 0.9, 0.05], [-L / 2 + Math.min(0.84, L - 0.12) + i * 0.9, 0.05], [-L / 2 + Math.min(0.84, L - 0.12) + i * 0.9, 0.19], [-L / 2 + 0.06 + i * 0.9, 0.19]].map(([u, v]) => [Math.min(u, L / 2 - 0.06), v]), d / 2 + 0.004, tone(C.wood2, -0.2)); // prettier-ignore
    g.box([0, 0.32, 0.01], [L - 0.02, 0.17, d], W(f, { cap: tone(f, 0.1), skip: 'y' }));
    // the mattress is woven: a stripe along it and small diamonds on its front
    for (const [a, w, c] of [[-0.12, 0.05, q], [0.12, 0.035, p]]) floorOn(g, [[-L / 2 + 0.01, a], [L / 2 - 0.01, a], [L / 2 - 0.01, a + w], [-L / 2 + 0.01, a + w]], c, 0.408); // prettier-ignore
    for (let i = 0, n = round(L / 0.26); i < n; i++) { const u = -L / 2 + ((i + 0.5) * L) / n; flat(g, [[u - 0.09, 0.322], [u, 0.262], [u + 0.09, 0.322], [u, 0.382]], d / 2 + 0.018, i % 2 ? p : q); } // prettier-ignore
    const n = round(L / 0.62),
      cs = [b, p, r, q, f];
    for (let i = 0; i < n; i++) g.in(-L / 2 + ((i + 0.5) * L) / n, 0.4, -d / 2 + 0.2, PI + sin(i * 5 + x) * 0.12, (h) => cushion(h, 0, 0, 0, 0.56 + 0.06 * sin(i * 3), cs[(i * 2 + k) % 5], cs[(i * 2 + k + 1) % 5], { lean: 0.22 })); // prettier-ignore
    g.hardBox([0, 0.2, 0], [L, 0.4, d], { s: 'wool' });
    g.hardBox([0, 0.55, -d / 2 + 0.11], [L, 0.36, 0.2], { s: 'wool' });
  });
}
/** a frame of poles over a place to sit: beams, strips of cloth between them, a vine. w wide, d deep, h its height. Posts are solid */
export function arbour(out, w, d, h, o = {}) {
  const c = o.c || C.wood,
    r = dice(o.seed || 3);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    out.box([(a * w) / 2, h / 2, (b * d) / 2], [0.13, h, 0.13], W(c, { s: 'wood', skip: 'yY' }));
    out.box([(a * w) / 2, 0.09, (b * d) / 2], [0.26, 0.18, 0.26], W(C.blocks[1], { skip: 'y' }));
    beam(out, [(a * w) / 2 - 0.04, h - 0.42, (b * d) / 2 - 0.03], [(a * w) / 2 + 0.04, h - 0.34, (b * d) / 2 + 0.03], c);
  } // prettier-ignore
  for (const b of [-1, 1]) out.box([0, h + 0.06, (b * d) / 2], [w + 0.6, 0.14, 0.12], W(c));
  const n = round(w / 0.55);
  for (let i = 0; i <= n; i++)
    out.box([-w / 2 + (i * w) / n, h + 0.18, 0], [0.09, 0.1, d + 0.7], W(i % 2 ? tone(c, 0.1) : c));
  // strips of cloth, over one beam and under the next
  if (o.cloth)
    for (let i = 0; i < n; i++)
      for (let j = 0, m = round(d / 0.75); j < m; j++) {
        if (r() < (o.gaps ?? 0.25)) continue;
        const a = -w / 2 + (i * w) / n + 0.04,
          b = a + w / n - 0.08,
          z0 = -d / 2 + (j * d) / m + 0.04,
          z1 = z0 + d / m - 0.08,
          v = h + ((i + j) % 2 ? 0.25 : 0.12);
        out.poly([[a, v, z1], [b, v, z1], [b, v, z0], [a, v, z0]], W(o.cloth[(i + j) % o.cloth.length], { two: 1 })); // prettier-ignore
      }
  if (o.lid) out.hardBox([0, h + 0.2, 0], [w + 0.4, 0.16, d + 0.4], { s: 'wood', d: 1 });
  if (o.vine) vine(out, [[-w / 2, 0, -d / 2], [-w / 2 + 0.1, h * 0.5, -d / 2 + 0.05], [-w / 2, h + 0.1, -d / 2], [0, h + 0.22, -d / 2 + 0.1], [w / 2, h + 0.2, -d / 2]], { seed: o.seed, from: 0.4, n: 13, k: 0.24, grapes: 6 }); // prettier-ignore
}
export function grapes(out, x, y, z, c) {
  for (let j = 0; j < 4; j++) for (let i = 0, n = [3, 3, 2, 1][j]; i < n; i++) { const a = (i / n) * 2 * PI + j, d = [0.055, 0.045, 0.028, 0][j]; out.ball([x + cos(a) * d, y - j * 0.052, z + sin(a) * d], 0.042, T(i % 2 ? c : tone(c, 0.18), { seg: 4, rings: 2 })); } // prettier-ignore
}
/** the long breakfast table: L long along x, d deep. Everybody's bowls on it */
export function breakfast(out, L, d, h = 0.74) {
  out.box([0, h - 0.03, 0], [L, 0.06, d], W(C.pale, { s: null }));
  for (const a of [-1, 1]) for (const b of [-1, 1]) out.box([a * (L / 2 - 0.12), (h - 0.06) / 2, b * (d / 2 - 0.1)], [0.09, h - 0.06, 0.09], W(C.wood2, { skip: 'yY' })); // prettier-ignore
  out.hardBox([0, h / 2, 0], [L, h, d], { s: 'wood' });
  // a runner of wool down its middle
  floorOn(out, [[-L / 2, -0.17], [L / 2, -0.17], [L / 2, 0.17], [-L / 2, 0.17]], C.madder, h + 0.003); // prettier-ignore
  for (let i = 0, n = round(L / 0.3); i < n; i++) { const u = -L / 2 + ((i + 0.5) * L) / n; floorOn(out, [[u - 0.12, 0], [u, -0.12], [u + 0.12, 0], [u, 0.12]], i % 2 ? C.saffron : C.cream, h + 0.006); floorOn(out, [[u - 0.05, 0], [u, -0.05], [u + 0.05, 0], [u, 0.05]], C.indigo, h + 0.009); } // prettier-ignore
  for (const s of [-1, 1]) out.poly([[s * (L / 2 + 0.004), h, -0.17], [s * (L / 2 + 0.004), h, 0.17], [s * (L / 2 + 0.004), h - 0.28, 0.17], [s * (L / 2 + 0.004), h - 0.28, -0.17]], { m: 'mark', c: C.madder, s: null, two: 1 }); // prettier-ignore
  const FOOD = [['#4a3a5c', '#6b8f45'], ['#e8503c', '#ff8f5e'], ['#fff8ea', null], ['#f2b03d', null], ['#8b2f4f', '#b8324f'], ['#7ba04a', '#d8455a'], ['#e8903c', '#f6c25a'], ['#fff1cf', '#e8b05a'], ['#c8402f', null], ['#5a3a34', '#7a5448']], // prettier-ignore
    B = ['#2f9aa0', '#fff6e6', '#3560b4', '#f2b03d', '#fff6e6', '#c8403c'],
    r = dice(11);
  for (let i = 0, n = round(L / 0.2); i < n; i++)
    for (const s of [-1, 0, 1]) {
      const x = -L / 2 + 0.16 + ((L - 0.32) * i) / (n - 1) + (r() - 0.5) * 0.05,
        z = s * 0.15 + (r() - 0.5) * 0.06,
        f = FOOD[(i * 3 + s + 1 + 10) % 10];
      if (r() < 0.16) continue;
      bowlOf(out, x, h + 0.006, z, 0.062 + r() * 0.028, f[0], B[(i + s + 7) % 6], {
        dots: f[1],
        heap: f[1] ? 0.55 : 0.5,
      });
    }
  // plates, glasses, bread
  for (let i = 0, n = round(L / 0.62); i < n; i++)
    for (const s of [-1, 1]) {
      const x = -L / 2 + ((i + 0.5) * L) / n;
      out.lathe([x, h, s * (d / 2 - 0.13)], [[0.115, 0.016], [0.075, 0.012, '#dfe8f0'], [0, 0.012, '#fff8ee']], T('#fff6e6', { seg: 10 })); // prettier-ignore
      tea(out, x + 0.2, h, s * (d / 2 - 0.12), { c: i % 2 ? '#2f9aa0' : '#d8455a' });
      if ((i + (s > 0)) % 2) out.lathe([x, h + 0.01, s * (d / 2 - 0.13)], [[0.09, 0], [0.085, 0.03], [0.055, 0.045, '#eaa55c'], [0.028, 0.03, '#c87434'], [0.026, 0]], T('#d9853c', { seg: 9 })); // prettier-ignore
    }
  out.lathe([-L * 0.27, h, 0.0], [[0.14, 0], [0.19, 0.08], [0.2, 0.1, '#e0b070'], [0.17, 0.09, '#b87a42'], [0, 0.09, '#b87a42']], T('#c98a4c', { seg: 12 })); // prettier-ignore
  for (let i = 0; i < 6; i++) out.ball([-L * 0.27 + cos(i * 1.05) * 0.09, h + 0.13 + (i % 2) * 0.03, sin(i * 1.05) * 0.09], 0.062, T(i % 2 ? '#e0a058' : '#eab36c', { seg: 7, rings: 5 })); // prettier-ignore
  teapot(out, L * 0.24, h, 0.02, { c: '#d78a4a' });
}
/** a bench without a back, a strip of wool on it */
export function stripBench(out, x, y, z, yaw, L, k = 0) {
  const [f, , p, q] = WOOL[k % 5];
  out.in(x, y, z, yaw, (g) => {
    g.box([0, 0.4, 0], [L, 0.06, 0.34], W(C.wood2, { s: null }));
    for (const s of [-1, 1]) g.box([s * (L / 2 - 0.2), 0.19, 0], [0.08, 0.37, 0.28], W(C.wood, { skip: 'yY' }));
    g.box([0, 0.445, 0], [L - 0.1, 0.035, 0.36], W(f, { skip: 'y' }));
    for (let i = 0, n = round(L / 0.28); i < n; i++) { const u = -L / 2 + 0.05 + ((i + 0.5) * (L - 0.1)) / n; floorOn(g, [[u - 0.1, 0], [u, -0.11], [u + 0.1, 0], [u, 0.11]], i % 2 ? p : q, 0.466); } // prettier-ignore
    g.hardBox([0, 0.23, 0], [L, 0.46, 0.34], { s: 'wood' });
  });
}
/** strings of red peppers and aubergines, hung up to dry. From x, y down */
export function dried(out, x, y, z, n = 9, c = '#c8302c') {
  out.rod([x, y, z], [x, y - n * 0.055, z], 0.006, T('#d9b56a', { seg: 3 }));
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) out.poly([[x, y - i * 0.055, z + 0.01], [x + s * 0.03, y - i * 0.055 - 0.115, z + 0.02], [x + s * 0.065, y - i * 0.055 - 0.07, z + 0.015]], { m: 'thin', c: i % 3 ? c : tone(c, 0.2), s: null, two: 1 }); // prettier-ignore
}
/** copper on hooks: pans and a jug */
export function copper(out, x0, x1, y, z) {
  beam(out, [x0, y, z], [x1, y + 0.04, z + 0.03], C.wood);
  for (let i = 0, n = round((x1 - x0) / 0.3); i < n; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / n,
      r = [0.12, 0.09, 0.14][i % 3];
    flat(out, disc(x, y - 0.14 - r, r, 14), z + 0.03, '#c8783c');
    flat(out, disc(x, y - 0.14 - r, r * 0.78, 14), z + 0.034, '#eba45c');
    flat(out, [[x - 0.014, y - 0.15], [x + 0.014, y - 0.15], [x + 0.014, y + 0.02], [x - 0.014, y + 0.02]], z + 0.034, '#a85c34'); // prettier-ignore
  }
}
/** a pumpkin */
export function pumpkin(out, x, y, z, r, c = '#ef8a35') {
  out.lathe([x, y, z], [[r * 0.5, 0], [r * 0.95, r * 0.3], [r, r * 0.6], [r * 0.75, r * 1.05], [r * 0.2, r * 1.15], [0, r * 1.05]], W(c, { seg: 10 })); // prettier-ignore
  out.rod([x, y + r, z], [x + r * 0.15, y + r * 1.45, z], r * 0.09, W('#7a8a45', { seg: 5 }));
}
export { vine, cloth, pool, lit, max, HUE, kilim };
