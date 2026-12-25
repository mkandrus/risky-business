// The old van of somebody who has nearly come home: two colours, boards on its roof, its side door open. Its length runs along x, its nose is +x,
// the door looks to +z. Inside a bed, books, a kettle, a string of lights.
import { HUE, tone, beam, flat, rect, disc, lit, cloth, floorOn, pool, dice, goods } from '../kit/draw.js';
import { crate } from '../kit/things.js';
import { C } from './look.js';
import { board } from './beach.js';
import { POST, POST2, POST3, bar } from './hut.js';
const { PI, sin, cos } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  S = (c, o) => ({ m: 'thin', c, s: null, ...o }),
  GL = '#2f5570',
  GL2 = '#7fb8cc';
export function van(out, [l, h, w]) {
  const a = l / 2,
    b = w / 2,
    y0 = 0.32,
    mid = 1.0,
    [d0, d1] = [-0.98, 1.0], // the open door
    R = C.coral,
    side = (pts, z0, z1, c) => out.prism(pts, z0, z1, W(c));
  // lower half, in two parts with the door between them, then the upper half and the roof over the door
  side([[-a, y0 + 0.1], [-a + 0.08, y0], [d0, y0], [d0, mid], [-a, mid]], -b, b, R);
  side([[d1, y0], [a - 0.1, y0], [a, y0 + 0.12], [a, 0.82], [a - 0.07, mid], [d1, mid]], -b, b, R);
  side([[d0, y0], [d1, y0], [d1, mid], [d0, mid]], -b, -b + 0.12, R);
  side([[-a, mid], [d0, mid], [d0, h - 0.006], [-a + 0.16, h], [-a + 0.02, h - 0.14]], -b + 0.05, b - 0.05, C.white);
  side([[d1, mid], [a - 0.07, mid], [a - 0.42, h - 0.18], [a - 0.62, h - 0.02], [d1, h - 0.014]], -b + 0.05, b - 0.05, C.white);
  side([[d0, mid], [d1, mid], [d1, h - 0.014], [d0, h - 0.006]], -b + 0.05, -b + 0.14, C.white);
  side([[d0, 1.78], [d1, 1.78], [d1, h - 0.014], [d0, h - 0.006]], -b + 0.14, b - 0.05, C.white);
  beam(out, [d0, y0, -b + 0.12], [d1, y0 + 0.12, b], POST3);
  beam(out, [-a - 0.01, mid - 0.05, -b - 0.012], [d0 - 0.01, mid + 0.02, b + 0.012], tone(C.white, 0.2)), beam(out, [d1 + 0.01, mid - 0.05, -b - 0.012], [a - 0.05, mid + 0.02, b + 0.012], tone(C.white, 0.2)); // prettier-ignore
  beam(out, [d0, mid - 0.05, -b - 0.012], [d1, mid + 0.02, -b + 0.02], tone(C.white, 0.2));
  out.hardBox([-0.1, h / 2 + 0.06, 0], [l - 0.3, h - 0.12, w], { s: 'van' }), out.hardBox([a - 0.12, 0.6, 0], [0.3, 0.8, w], { s: 'van' }); // prettier-ignore
  room(out, d0, d1, y0 + 0.12, 1.78, b, -b + 0.15);
  for (const s of [1, -1])
    out.in(0, 0, 0, s > 0 ? 0 : PI, (q) => {
      const X = (x) => x * s,
        z = b - 0.05 + 0.008,
        P = (p, z, c) => flat(q, s > 0 ? p : [...p].reverse(), z, c),
        pane = (x0, x1, cut = 0) => {
          P([[X(x0 - 0.04), 1.08], [X(x1 + 0.04), 1.08], [X(x1 - cut + 0.03), 1.76], [X(x0 - 0.04), 1.76]], z - 0.003, POST3);
          P([[X(x0), 1.12], [X(x1), 1.12], [X(x1 - cut), 1.72], [X(x0), 1.72]], z, GL);
          if (x1 - x0 > 0.6) P([[X(x0 + 0.1), 1.3], [X(x0 + 0.32), 1.3], [X(x0 + 0.46), 1.7], [X(x0 + 0.24), 1.7]], z + 0.004, GL2); // prettier-ignore
        };
      pane(a - 1.18, a - 0.24, 0.26), pane(-a + 0.22, d0 - 0.12);
      // a small curtain in the rear window
      for (let i = 0; i < 5; i++) P([[X(-a + 0.24 + i * 0.12), 1.44], [X(-a + 0.36 + i * 0.12), 1.44], [X(-a + 0.36 + i * 0.12), 1.7], [X(-a + 0.24 + i * 0.12), 1.7]], z + 0.006, i % 2 ? HUE.butter : '#ffb48a'); // prettier-ignore
      if (s < 0) pane(d0 + 0.05, -0.06), pane(0.06, d1 - 0.05);
      else {
        // the door has slid back along the rear
        out.box([d0 - 0.62, 1.06, b + 0.07], [1.36, 1.42, 0.05], W(C.white)), out.box([d0 - 0.62, 0.68, b + 0.07], [1.38, 0.7, 0.07], W(R));
        flat(q, rect(d0 - 1.22, 1.1, d0 - 0.04, 1.7), b + 0.1, POST3), flat(q, rect(d0 - 1.18, 1.13, d0 - 0.08, 1.67), b + 0.104, GL), flat(q, [[d0 - 1.0, 1.2], [d0 - 0.8, 1.2], [d0 - 0.62, 1.64], [d0 - 0.82, 1.64]], b + 0.108, GL2); // prettier-ignore
        beam(q, [d0 - 0.14, 0.82, b + 0.1], [d0 - 0.04, 0.94, b + 0.14], '#e8eef0');
        // stickers of everywhere it has been
        [[-0.3, 0.7, HUE.butter, 0.09], [-0.52, 0.58, C.teal, 0.08], [-0.74, 0.74, '#fbeed6', 0.1], [-0.98, 0.6, HUE.pink, 0.075], [-1.16, 0.76, '#6fa84a', 0.07]].forEach(([x, y, c, k], i) => (flat(q, disc(d0 + x, y, k, i % 2 ? 5 : 14), b + 0.108, C.white), flat(q, disc(d0 + x, y, k * 0.8, i % 2 ? 5 : 14), b + 0.111, c))); // prettier-ignore
        for (const x of [a - 1.3]) flat(q, rect(x - 0.011, 0.42, x + 0.011, 1.8), z + 0.05, tone(R, -0.3)), beam(q, [x + 0.05, 0.86, b], [x + 0.23, 0.9, b + 0.03], '#e8eef0'); // prettier-ignore
      }
      flat(q, rect(...(s > 0 ? [d1, 0.34, a - 0.12, 0.44] : [-a + 0.12, 0.34, a - 0.12, 0.44])), b + 0.005, tone(R, -0.3));
      for (const x of [a - 0.72, -a + 0.86]) {
        flat(q, disc(X(x), 0.36, 0.44, 20).filter((p) => p[1] > 0.3), b + 0.006, POST3); // prettier-ignore
        q.in(X(x), 0.33, b - 0.1, 0, (t) => t.lathe([0, 0, 0], [[0, 0.115], [0.19, 0.115], [0.2, 0.12], [0.31, 0.12], [0.33, 0.08], [0.33, -0.08]].reverse(), W('#2f2740', { seg: 16, tilt: [0, PI / 2, 0] }))); // prettier-ignore
        flat(q, disc(X(x), 0.33, 0.2, 16), b + 0.035, C.white), flat(q, disc(X(x), 0.33, 0.13, 14), b + 0.038, '#d8cfd0'), flat(q, disc(X(x), 0.33, 0.08, 12), b + 0.042, C.butter); // prettier-ignore
      }
    });
  // its face: two round lamps, a wide window, a bumper. It looks friendly
  out.in(a, 0, 0, PI / 2, (q) => {
    flat(q, [[-0.85, 0.94], [0, 0.56], [0.85, 0.94]], 0.01, C.white);
    for (const s of [-1, 1]) flat(q, disc(s * 0.62, 0.72, 0.16, 16), 0.016, POST3), flat(q, disc(s * 0.62, 0.72, 0.14, 16), 0.02, C.white), flat(q, disc(s * 0.62, 0.72, 0.1, 14), 0.024, '#ffe9a8'); // prettier-ignore
    beam(q, [-b - 0.02, 0.36, -0.05], [b + 0.02, 0.5, 0.09], '#e8eef0');
    q.poly([[-0.84, 1.07, -0.098], [0.84, 1.07, -0.098], [0.78, 1.78, -0.402], [-0.78, 1.78, -0.402]], { m: 'mark', c: POST3, s: null });
    for (const s of [-1, 1]) q.poly([[s > 0 ? 0.03 : -0.79, 1.12, -0.112], [s > 0 ? 0.79 : -0.03, 1.12, -0.112], [s > 0 ? 0.73 : -0.03, 1.73, -0.374], [s > 0 ? 0.03 : -0.73, 1.73, -0.374]], { m: 'mark', c: GL, s: null }), q.poly([[s * 0.4 - 0.12, 1.2, -0.142], [s * 0.4 + 0.1, 1.2, -0.142], [s * 0.4 + 0.22, 1.7, -0.356], [s * 0.4, 1.7, -0.356]], { m: 'mark', c: GL2, s: null }); // prettier-ignore
    // what lies behind its window: a row of shells and a small doll that nods
    for (let i = 0; i < 6; i++) q.ball([-0.6 + i * 0.2, 1.14, -0.09], 0.03, W(['#fff3e0', '#ffc9b0', '#e8a0a8'][i % 3], { seg: 6, rings: 4 }));
  });
  out.in(-a, 0, 0, -PI / 2, (q) => {
    flat(q, rect(-0.66, 1.1, 0.66, 1.7), 0.009, POST3), flat(q, rect(-0.6, 1.15, 0.6, 1.66), 0.012, GL), flat(q, [[-0.4, 1.2], [-0.18, 1.2], [0.0, 1.62], [-0.22, 1.62]], 0.016, GL2); // prettier-ignore
    for (const s of [-1, 1]) flat(q, rect(s * 0.78 - 0.09, 0.56, s * 0.78 + 0.09, 0.9), 0.012, C.white), flat(q, rect(s * 0.78 - 0.07, 0.6, s * 0.78 + 0.07, 0.86), 0.016, HUE.red2), flat(q, rect(s * 0.78 - 0.07, 0.6, s * 0.78 + 0.07, 0.68), 0.02, '#ffb03e'); // prettier-ignore
    // curtains behind the glass, a spare wheel in its cloth with a sun on it, a ladder to the roof, where it has been
    for (let i = 0; i < 8; i++) if (i < 3 || i > 5) flat(q, rect(-0.6 + i * 0.15, 1.3, -0.45 + i * 0.15, 1.66), 0.02, i % 2 ? HUE.butter : '#ffb48a');
    q.lathe([-0.22, 0.74, 0.02], [[0.3, 0], [0.32, 0.04], [0.32, 0.13], [0.28, 0.17], [0, 0.18]].map(([r, y]) => [r, y]), W(C.teal2, { seg: 18, tilt: [0, PI / 2, 0] }));
    flat(q, disc(-0.22, 0.74, 0.15, 14), 0.206, HUE.butter); for (let i = 0; i < 9; i++) { const t = (i / 9) * 2 * PI; flat(q, [[-0.22 + cos(t - 0.14) * 0.17, 0.74 + sin(t - 0.14) * 0.17], [-0.22 + cos(t) * 0.26, 0.74 + sin(t) * 0.26], [-0.22 + cos(t + 0.14) * 0.17, 0.74 + sin(t + 0.14) * 0.17]].reverse(), 0.206, HUE.butter, { two: 1 }); } // prettier-ignore
    for (const x of [0.36, 0.62]) q.rod([x, 0.55, 0.07], [x, 2.02, 0.05], 0.016, W(POST3, { seg: 5 }));
    for (let i = 0; i < 6; i++) q.rod([0.36, 0.66 + i * 0.25, 0.07], [0.62, 0.66 + i * 0.25, 0.07], 0.014, W(POST3, { seg: 5 }));
    [[-0.7, 1.0, HUE.butter, 0.07], [0.16, 0.6, '#fbeed6', 0.075], [0.22, 0.88, C.teal, 0.06]].forEach(([x, y, c, k], i) => (flat(q, disc(x, y, k, i ? 12 : 5), 0.014, C.white), flat(q, disc(x, y, k * 0.78, i ? 12 : 5), 0.018, c))); // prettier-ignore
    beam(q, [-b - 0.02, 0.36, -0.05], [b + 0.02, 0.5, 0.08], '#e8eef0');
  });
  // the rack and what it carries
  for (const x of [-1.5, 0, 1.3]) out.rod([x, h + 0.1, -b + 0.1], [x, h + 0.1, b - 0.1], 0.025, W(POST2, { seg: 6 }));
  [[-0.5, 2.9, [C.butter, HUE.red, C.white]], [0.08, 2.6, [C.white, C.teal, C.teal]], [0.6, 2.3, ['#ffb9a0', C.white, HUE.coral]]].forEach(([z, L, k], i) => board(out, L, (u, v, e) => [u - 0.15 + i * 0.1, h + 0.17 + e + (i % 2) * 0.03, z - v], k)); // prettier-ignore
  camp(out, d0, d1, b, h);
}
/** behind the door: x0..x1, floor y0, ceiling y1, from z back to B */
function room(out, x0, x1, y0, y1, z, B) {
  const c = '#e8a55e',
    q = (p, k, col = c) => out.poly(p, { m: 'glow', s: null, c: tone(col, k) }),
    f = 0.006,
    F = B + 0.01;
  q([[x0, y0, F], [x1, y0, F], [x1, y1, F], [x0, y1, F]], 0.05), q([[x0 + f, y0, z - 0.05], [x0 + f, y0, F], [x0 + f, y1, F], [x0 + f, y1, z - 0.05]], -0.2), q([[x1 - f, y0, F], [x1 - f, y0, z - 0.05], [x1 - f, y1, z - 0.05], [x1 - f, y1, F]], -0.25), q([[x0, y1 - f, F], [x1, y1 - f, F], [x1, y1 - f, z - 0.05], [x0, y1 - f, z - 0.05]], -0.4), q([[x0, y0 + f, z], [x1, y0 + f, z], [x1, y0 + f, F], [x0, y0 + f, F]], 0, '#a8623f'); // prettier-ignore
  // boards on its walls, a window at the back with the light of the lot in it, a curtain half drawn
  for (let i = 1; i < 6; i++) lit.flat(out, rect(x0, y0 + i * 0.22, x1, y0 + i * 0.22 + 0.012), F + 0.003, '#c98246');
  lit.flat(out, rect(-0.2, 1.12, 0.72, 1.6), F + 0.005, '#7a4538'), lit.flat(out, rect(-0.16, 1.16, 0.68, 1.56), F + 0.008, '#a8dcea'), lit.flat(out, [[-0.16, 1.16], [0.68, 1.16], [0.68, 1.3], [0.2, 1.36], [-0.16, 1.28]], F + 0.011, '#8a9a68'); // prettier-ignore
  for (let i = 0; i < 4; i++) lit.flat(out, [[-0.2 + i * 0.07, 1.14], [-0.13 + i * 0.07, 1.14], [-0.14 + i * 0.075, 1.62], [-0.22 + i * 0.075, 1.62]], F + 0.016, i % 2 ? '#e8486a' : '#ff8f8a'); // prettier-ignore
  // the bed along the rear, its quilt, pillows, a book left open
  const bd = [x0 + 0.02, x0 + 1.02];
  lit.box(out, [(bd[0] + bd[1]) / 2, y0, (F + z) / 2 - 0.2], [1.0, 0.24, z - F - 0.42], '#8f4f3a');
  for (let i = 0; i < 6; i++) lit.flat(out, rect(bd[0] + 0.03 + i * 0.163, y0 + 0.03, bd[0] + 0.17 + i * 0.163, y0 + 0.2), z - 0.405, i % 2 ? '#a8623f' : '#b5734a'); // prettier-ignore
  const K = [HUE.red, '#ffd98a', C.teal, '#fbeed6', HUE.pink, '#8fbf6a'];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
    const [u, v] = [bd[0] + i / 6, F + 0.05 + ((z - F - 0.42) * j) / 5], e = (z - F - 0.42) / 5, y = y0 + 0.36 + 0.02 * sin(i * 1.3 + j); // prettier-ignore
    q([[u, y, v + e], [u + 1 / 6, y, v + e], [u + 1 / 6, y, v], [u, y, v]], 0, K[(i * 2 + j * 3) % 6]);
    if (j === 4) q([[u, y0 + 0.22, v + e + 0.01], [u + 1 / 6, y0 + 0.22, v + e + 0.01], [u + 1 / 6, y, v + e], [u, y, v + e]], -0.14, K[(i * 2 + 2) % 6]); // prettier-ignore
  } // prettier-ignore
  lit.box(out, [bd[0] + 0.24, y0 + 0.36, F + 0.2], [0.4, 0.24, 0.16], '#fff4dc'), lit.box(out, [bd[0] + 0.7, y0 + 0.36, F + 0.22], [0.34, 0.26, 0.14], '#ffb03e'); // prettier-ignore
  // the cupboard with the cooking place: kettle, cups on hooks, jars, books over it held by a cord
  const [e0, e1] = [x1 - 0.8, x1 - 0.03];
  lit.box(out, [(e0 + e1) / 2, y0, F + 0.24], [e1 - e0, 0.5, 0.46], '#2f8790');
  for (const x of [e0 + 0.2, e0 + 0.57]) lit.flat(out, rect(x - 0.16, y0 + 0.05, x + 0.16, y0 + 0.44), F + 0.475, '#46a0a4'), lit.ball(out, x + 0.11, y0 + 0.26, F + 0.48, 0.018, '#ffd98a'); // prettier-ignore
  lit.box(out, [(e0 + e1) / 2, y0 + 0.5, F + 0.25], [e1 - e0 + 0.03, 0.03, 0.5], '#ffd9a0');
  out.lathe([e0 + 0.2, y0 + 0.53, F + 0.26], [[0.085, 0], [0.1, 0.05], [0.07, 0.13], [0.02, 0.15], [0, 0.17]], { m: 'glow', c: '#d13048', s: null, seg: 11 }); // prettier-ignore
  out.rod([e0 + 0.28, y0 + 0.59, F + 0.27], [e0 + 0.36, y0 + 0.66, F + 0.29], 0.016, { m: 'glow', c: '#d13048', s: null, seg: 6 });
  lit.jar(out, e0 + 0.48, y0 + 0.53, F + 0.3, 0.055, 0.17, '#fff3e0', '#ffc9b0', C.teal), lit.bottle(out, e0 + 0.61, y0 + 0.53, F + 0.3, 0.22, '#4fa36a'), lit.bottle(out, e0 + 0.69, y0 + 0.53, F + 0.3, 0.2, '#ffb03e'); // prettier-ignore
  lit.box(out, [x1 - 0.13, y0 + 0.82, F + 0.13], [0.24, 0.025, 0.22], '#7a4538');
  lit.books(out, x1 - 0.25, x1 - 0.02, y0 + 0.845, F + 0.14, 0.2, 5);
  // photographs on a string, lights along the ceiling, a small guitar on its hook
  for (let i = 0; i < 4; i++) lit.box(out, [x0 + 0.14 + i * 0.15, 1.42 - (i % 2) * 0.03, F + 0.012], [0.11, 0.13, 0.006], '#fff8e8', { flat: 1 }), lit.flat(out, rect(x0 + 0.1 + i * 0.15, 1.455 - (i % 2) * 0.03, x0 + 0.18 + i * 0.15, 1.535 - (i % 2) * 0.03), F + 0.018, ['#5fb0c8', '#ff9f6a', '#8fbf6a', '#c98ae0'][i]); // prettier-ignore
  const n = 13, L = (i) => [x0 + 0.06 + ((x1 - x0 - 0.12) * i) / n, y1 - 0.05 - 0.05 * Math.abs(sin(i * 0.72)), z - 0.12]; // prettier-ignore
  for (let i = 0; i < n; i++) out.rod(L(i), L(i + 1), 0.005, S(POST3, { seg: 3, open: 1 })), out.ball(L(i + 0.5), 0.024, { m: 'glow', c: ['#fff6d0', '#ffd26b', '#ffb0a0'][i % 3], s: null, seg: 6, rings: 4 }); // prettier-ignore
  const g = [0.12, y0 + 0.36, F + 0.34];
  lit.flat(out, disc(g[0], g[1] + 0.13, 0.12, 14), g[2], '#d9833e'), lit.flat(out, disc(g[0] + 0.03, g[1] + 0.3, 0.085, 14), g[2], '#d9833e'), lit.flat(out, disc(g[0] + 0.012, g[1] + 0.21, 0.04, 10), g[2] + 0.004, '#5a3040'); // prettier-ignore
  lit.flat(out, [[g[0] + 0.02, g[1] + 0.3], [g[0] + 0.055, g[1] + 0.3], [g[0] + 0.125, g[1] + 0.68], [g[0] + 0.09, g[1] + 0.69]], g[2] + 0.004, '#7a4538'); // prettier-ignore
  void goods;
}
/** before the door: a roof of cloth on two sticks, a rug, a chair, the breakfast */
function camp(out, x0, x1, b, h) {
  const Z = b + 1.75,
    y0 = h + 0.0,
    y1 = h + 0.12,
    X = [x0 - 0.5, x1 + 0.42],
    n = 9,
    p = (X[1] - X[0]) / n;
  for (const x of X) out.rod([x, 0, Z], [x, y1 + 0.03, Z], 0.028, { ...W(POST, { seg: 6 }), s: 'post', d: 1 });
  bar(out, [X[0] - 0.06, y1, Z], [X[1] + 0.06, y1, Z], 0.022, POST);
  for (let i = 0; i < n; i++) {
    const u = X[0] + i * p, c = i % 2 ? '#fbeed6' : C.teal; // prettier-ignore
    out.poly([[u, y1 + 0.03, Z], [u + p, y1 + 0.03, Z], [u + p, y0, b - 0.08], [u, y0, b - 0.08]], W(c, { two: 1, back: tone(c, -0.5) }));
    cloth(out, [[u, y1 + 0.03, Z + 0.02], [u + p, y1 + 0.03, Z + 0.02], [u + p, y1 - 0.17, Z + 0.04], [u, y1 - 0.17, Z + 0.04]], c, { amp: 0.04, ph: i * 0.6, n: [1, 2] }); // prettier-ignore
  }
  // the rug
  const K = ['#b8324a', '#ffb84a', '#2f8790', '#fbeed6'];
  for (let i = 0; i < 11; i++) floorOn(out, rect(x0 + 0.05 + i * 0.17, b + 0.25, x0 + 0.22 + i * 0.17, b + 1.42), K[[0, 1, 0, 2, 0, 3, 0, 2, 0, 1, 0][i]], 0.02);
  for (let i = 0; i < 5; i++) floorOn(out, [[x0 + 0.39 + i * 0.36, b + 0.62], [x0 + 0.5 + i * 0.36, b + 0.83], [x0 + 0.39 + i * 0.36, b + 1.04], [x0 + 0.28 + i * 0.36, b + 0.83]], i % 2 ? '#ffb84a' : '#fbeed6', 0.024); // prettier-ignore
  crate(out, x1 + 0.12, b + 0.95, 0.42, 0.42, 0.42, { c: '#a5705a' });
  out.lathe([x1 + 0.06, 0.42, b + 0.95], [[0.035, 0], [0.045, 0.09], [0, 0.08, '#7a4a3c']], W(HUE.butter, { seg: 9 })), out.lathe([x1 + 0.2, 0.42, b + 0.88], [[0.09, 0], [0.12, 0.02], [0, 0.012]], W(C.white, { seg: 12 })), out.ball([x1 + 0.2, 0.46, b + 0.88], 0.045, W('#ff9f3e', { seg: 8, rings: 5 })); // prettier-ignore
  // a chair of cloth
  out.in(x0 + 0.1, 0, b + 1.0, 0.5, (q) => {
    for (const s of [-0.26, 0.26]) q.rod([s, 0, 0.26], [s, 0.82, -0.3], 0.017, W(POST3, { seg: 5 })), q.rod([s, 0, -0.28], [s, 0.46, 0.26], 0.017, W(POST3, { seg: 5 })); // prettier-ignore
    const L = [[0.44, 0.26], [0.33, 0], [0.42, -0.14], [0.82, -0.3]];
    for (let i = 0; i < 3; i++) q.poly([[-0.25, ...L[i]], [0.25, ...L[i]], [0.25, ...L[i + 1]], [-0.25, ...L[i + 1]]], W(HUE.butter, { two: 1, back: '#a8703e' })); // prettier-ignore
  });
  pool(out, 0, 0.03, b + 0.5, 1.0, 0.5, { a: 0.3 });
  void [dice, cos, POST2];
}
