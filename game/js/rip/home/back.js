// The rooms behind the kitchen: the room with the loft, the mudroom, the small bath.
import { TURN } from './shell.js';
import { B, Q, hard, WOOD, sofa, table, chest, small, framed, wreath, potted, rug, spot, rbox, tone, dice } from './kit.js'; // prettier-ignore
import { bent, plush } from './ground.js';
import { basket, dome, oval } from './upstairs.js';
const { PI, sin, cos } = Math,
  BLACK = WOOD.black,
  { z0, z1, x0, x1 } = TURN;
const rod = (o, a, b, r, c, seg = 7) => o.rod(a, b, r, { ...Q, c, seg });
export const LOFT = { x: [-3.7, -0.12], z: 14.52, y: 1.72, way: -1.0 };
const SLATS = ['#4b4350', '#4c78b8', '#4b4350', '#5a9a62', '#4b4350', '#d9483a', '#4c78b8', '#f2c14e', '#4b4350', '#5a9a62', '#4b4350']; // prettier-ignore
export function loft(put, r) {
  const [X0, X1] = r.x, [Z0, Z1] = r.z; // prettier-ignore
  // the white loft: a floor up there, coloured slats, a way in at the ladder
  put((o) => {
    const [a, b] = LOFT.x, w = LOFT.way, Z = LOFT.z, y = LOFT.y, W = WOOD.white, z = Z0; // prettier-ignore
    B(o, [a + 0.008, y - 0.16, z], [b - 0.008, y, Z - 0.02], tone(W, -0.04));
    B(o, [a + 0.008, y - 0.2, Z - 0.05], [b - 0.008, y + 0.03, Z + 0.02], W);
    B(o, [a + 0.008, 2.78, Z - 0.05], [b - 0.008, 2.98, Z + 0.02], W);
    for (const x of [a, w - 0.1, b - 0.1]) B(o, [x, 0, Z - 0.08], [x + 0.1, 2.8, Z + 0.03], tone(W, 0.02));
    for (let i = 0; i < 22; i++) {
      const x = a + 0.14 + i * ((w - a - 0.3) / 21.4);
      B(o, [x, y, Z - 0.045], [x + 0.062, 2.8, Z - 0.02], SLATS[i % 11]);
    }
    B(o, [w, 2.42, Z - 0.05], [b - 0.1, 2.5, Z], W);
    for (let i = 0; i < 6; i++) B(o, [w + 0.07 + i * 0.115, 2.5, Z - 0.04], [w + 0.12 + i * 0.115, 2.8, Z - 0.02], i % 2 ? '#4b4350' : W); // prettier-ignore
    // the ladder and its two black handles
    for (const s of [w + 0.02, b - 0.16]) B(o, [s, 0, Z + 0.02], [s + 0.06, y, Z + 0.09], W);
    for (let i = 1; i < 6; i++) B(o, [w + 0.05, i * 0.29, Z + 0.02], [b - 0.12, i * 0.29 + 0.035, Z + 0.12], tone(W, -0.03));
    for (const s of [w - 0.04, b - 0.05]) bent(o, [[s, y + 0.12, Z + 0.03], [s, y + 0.12, Z + 0.1], [s, y + 0.6, Z + 0.1], [s, y + 0.6, Z + 0.03]], 0.012, BLACK); // prettier-ignore
    // up there: a mattress, a pillow, a night light. Below: a corner to read in
    rbox(o, [(a + w) / 2, y + 0.08, z + 0.56], [w - a - 0.3, 0.16, 1.0], 0.05, { c: '#fff8ec', s: null });
    rbox(o, [(a + w) / 2 + 0.4, y + 0.14, z + 0.56], [1.4, 0.1, 1.02], 0.04, { c: '#5f7f9f', s: null });
    rbox(o, [a + 0.44, y + 0.23, z + 0.56], [0.42, 0.16, 0.66], 0.07, { c: '#e2b45c', s: null, puff: 0.3 });
    o.ball([a + 0.24, y + 0.75, z + 0.1], 0.06, { m: 'glow', s: null, c: '#ffe39a', seg: 10, rings: 7 });
    o.in(-2.35, 0, z + 0.62, 0, (q) => {
      oval(q, [[0, 0.3, 0.3], [0.12, 0.42, 0.42], [0.28, 0.36, 0.36], [0.38, 0.18, 0.18], [0.4, 0, 0]], ['#d9483a', '#f0923e', '#f2c14e', '#5a9a62'], { m: 'soft', seg: 20 }); // prettier-ignore
      q.hard({ t: 'cyl', c: q.P(0, 0.19, 0), r: 0.38, h: 0.19 }, q.o({ s: 'soft' }));
    });
    // the boards of the loft from below, with small lights on a string, and pictures on the wall behind
    for (let i = 0; i < 9; i++) B(o, [a + 0.12 + i * 0.4, y - 0.175, z], [a + 0.15 + i * 0.4, y - 0.158, Z - 0.05], '#c9a87c');
    const L = (t) => [a + 0.1 + t * (b - a - 0.2), y - 0.24 - Math.abs(sin(t * PI * 4)) * 0.12, z + 0.04];
    bent(o, Array.from({ length: 25 }, (_, i) => L(i / 24)), 0.004, '#6a5a50', 4); // prettier-ignore
    for (let i = 0; i < 22; i++) { const p = L((i + 0.5) / 22); o.ball([p[0], p[1] - 0.02, p[2]], 0.02, { m: 'glow', s: null, c: ['#ffe39a', '#ffc98a', '#ffd9b0'][i % 3], seg: 7, rings: 5 }); } // prettier-ignore
    ['frog', 'top1', 'gull', 'moon'].forEach((k, i) => o.in(a + 0.55 + i * 0.75, 0, z, 0, (q) => framed(q, k, 0, 0.94 + (i % 2) * 0.05, 0.34, 0.42, { t: 0.03, c: SLATS[[1, 5, 7, 3][i]], mat: 0.04 }))); // prettier-ignore
    for (const [x, c] of [[-3.3, '#7fa9a4'], [-2.86, '#e2a47a'], [-1.9, '#b9a6d3']]) rbox(o, [x, 0.17, z + 0.26], [0.38, 0.34, 0.36], 0.03, { c, s: null }), B(o, [x - 0.07, 0.17, z + 0.441], [x + 0.07, 0.24, z + 0.447], '#fffaf0'); // prettier-ignore
    hard(o, [a, y - 0.2, z], [b, y, Z]);
    hard(o, [w, 0, Z + 0.02], [b - 0.06, y, Z + 0.1]); // the ladder
    hard(o, [a, y, Z - 0.06], [w, 3, Z]);
    hard(o, [a - 0.02, y - 0.2, z], [a + 0.04, 3, Z]);
    for (const x of [a, w - 0.1, b - 0.1]) hard(o, [x, 0, Z - 0.08], [x + 0.1, 3, Z + 0.03]);
  }, [0, 0, 0]); // prettier-ignore
  // window wall: dark blind, wardrobe with two half-round mirrors, a picture over it
  put((o) => {
    const c = '#c98440', w = 1.0, d = 0.46; // prettier-ignore
    chest(o, { w, d, h: 1.86, c, rows: [[0.7, 1], [2.6, 2]], top: 0.02, foot: 0.09, crown: 1 }); // prettier-ignore
    for (const s of [-1, 1]) {
      const half = (R, H) => Array.from({ length: 12 }, (_, i) => { const a = -PI / 2 + (i / 11) * PI; return [s * (0.035 + cos(a) * R), 1.22 + sin(a) * H]; }); // prettier-ignore
      o.poly(half(0.27, 0.46).map(([x, y]) => [x, y, d + 0.024]), { ...Q, m: 'thin', c: tone(c, 0.18), two: 1 });
      o.poly(half(0.23, 0.42).map(([x, y]) => [x, y, d + 0.031]), { ...Q, m: 'thin', c: '#c9dde0', two: 1 });
      o.ball([s * 0.025, 1.22, d + 0.04], 0.014, { ...Q, m: 'prop', c: '#e0b85a', seg: 7, rings: 5 });
    }
    B(o, [-0.09, 2.0, d - 0.06], [0.09, 2.1, d + 0.06], tone(c, 0.12));
  }, [X0, 0, 15.45], x0); // prettier-ignore
  put((o) => framed(o, 'top3', 0, 2.5, 0.86, 0.58, { t: 0.06, mat: 0, part: [0, 0.22, 1, 0.76] }), [X0, 0, 15.45], x0); // prettier-ignore
  put((o) => framed(o, 'bridge', 0, 1.7, 0.5, 0.4, { mat: 0.06, part: [0, 0.2, 1, 0.75] }), [X0, 0, 17.98], x0);
  put((o) => sofa(o, { w: 2.0, n: 2, c: '#666b7a', pillows: [[-0.6, '#3f6f8f', 0.3], [0.2, '#efe0c0', -0.1], [0.6, 'check', -0.35]] }), [-2.5, 0, Z1], z1); // prettier-ignore
  put((o) => rug(o, 'loops', 2.4, 1.75, { y: 0.008 }), [-1.95, 0, 16.0]);
  put((o) => plush(o, 0, 0, 0, 1.15, '#8a93a8', { ears: 0.8 }), [-0.3, 0, 17.95], -150);
  // the lamp with six bulbs
  put((o) => {
    o.drum([0, -0.04, 0], 0.075, 0.04, { ...Q, c: BLACK, seg: 14 });
    rod(o, [0, 0, 0], [0, -0.24, 0], 0.012, BLACK, 6);
    for (let i = 0; i < 3; i++) {
      const a = i * 1.047 + 0.3, y = -0.18 - i * 0.03, k = cos(a) * 0.34, s = sin(a) * 0.34; // prettier-ignore
      rod(o, [-k, y, -s], [k, y, s], 0.009, BLACK, 5);
      for (const q of [-1, 1]) rod(o, [q * k * 0.9, y, q * s * 0.9], [q * k * 1.15, y, q * s * 1.15], 0.021, BLACK, 8), o.ball([q * k * 1.32, y, q * s * 1.32], 0.052, { m: 'glow', s: null, c: '#ffe9a6', seg: 12, rings: 8 }); // prettier-ignore
    }
  }, [-1.9, r.h, 16.1]); // prettier-ignore
  // a shelf of black wire with games and a painted bowl
  put((o) => {
    const w = 0.62, d = 0.34; // prettier-ignore
    for (const s of [-1, 1]) for (const z of [0.02, d]) rod(o, [(s * w) / 2, 0, z], [(s * w) / 2, 1.3, z], 0.014, BLACK, 7);
    const e = dice(23);
    for (const y of [0.14, 0.56, 0.96, 1.26]) {
      for (let i = 0; i <= 8; i++) rod(o, [-w / 2 + (w * i) / 8, y, 0.02], [-w / 2 + (w * i) / 8, y, d], 0.004, BLACK, 4);
      for (const z of [0.02, d]) rod(o, [-w / 2, y, z], [w / 2, y, z], 0.008, BLACK, 5);
      if (y > 1.2) continue;
      for (let i = 0, h = y + 0.008; i < 4; i++) {
        const t = e.in(0.05, 0.08);
        B(o, [-w / 2 + 0.05 + e.in(0, 0.05), h, 0.04], [w / 2 - 0.05 - e.in(0, 0.05), h + t - 0.004, d - 0.02], ['#d9483a', '#4c78b8', '#f2c14e', '#5a9a62', '#7a5a9a', '#f0923e', '#3fa3a0'][(i * 3 + (y * 10) | 0) % 7]); // prettier-ignore
        h += t;
      }
    }
    o.lathe([0, 1.27, d / 2 + 0.01], [[0.08, 0], [0.2, 0.07], [0.23, 0.14], [0.215, 0.14], [0.15, 0.05], [0, 0.04]], { ...Q, m: 'prop', c: '#e2a43e', seg: 20 }); // prettier-ignore
    o.lathe([0, 1.27, d / 2 + 0.01], [[0.212, 0.082], [0.227, 0.12]], { ...Q, m: 'prop', c: '#3f6f9f', seg: 20 });
    hard(o, [-w / 2, 0, 0], [w / 2, 1.28, d + 0.02]);
  }, [X1, 0, 14.92], x1); // prettier-ignore
}
export function mud(put, r) {
  const [X0, X1] = r.x, [Z0, Z1] = r.z; // prettier-ignore
  put((o) => {
    // a black mirror with a small shelf and hooks
    const w = 0.42;
    B(o, [-w, 1.02, 0], [w, 1.225, 0.03], BLACK);
    framed(o, 'mirror', 0, 1.56, w * 2, 0.66, { t: 0.075, mat: 0, d: 0.045 });
    B(o, [-w - 0.03, 1.21, 0], [w + 0.03, 1.24, 0.14], tone(BLACK, 0.06));
    B(o, [-w - 0.06, 1.89, 0], [w + 0.06, 1.96, 0.1], tone(BLACK, 0.06));
    for (const [x, c] of [[-0.27, '#f3e2c4'], [0, '#e7a98c'], [0.27, '#a9b8d6']]) {
      rod(o, [x, 1.1, 0.03], [x, 1.08, 0.08], 0.009, '#8d8a90', 6);
      plush(o, x, 0.83, 0.06, 0.48, c, { ears: 0.8 });
    }
    potted(o, 0.25, 1.24, 0.07, { r: 0.045, h: 0.07, c: '#e2b45c', l: 0.14, n: 10 });
  }, [X1, 0, 17.32], x1); // prettier-ignore
  put((o) => {
    table(o, { w: 0.8, d: 0.34, h: 0.44, c: BLACK, leg: 0.05, shelf: 0.12 });
    for (const [x, c] of [[-0.24, '#d9483a'], [0.02, '#4c78b8'], [0.26, '#f2c14e']]) for (const s of [-1, 1]) rbox(o, [x + s * 0.05, 0.2, 0.02], [0.08, 0.1, 0.25], 0.035, { c, s: null }); // prettier-ignore
    rbox(o, [0, 0.47, 0], [0.74, 0.06, 0.32], 0.025, { pic: 'stripe', c: '#fff', s: null });
  }, [X1 - 0.2, 0, 17.32], x1); // prettier-ignore
  // umbrellas, a mat
  put((o) => {
    o.lathe([0, 0, 0], [[0.11, 0], [0.13, 0.46], [0.115, 0.46], [0.1, 0.03]], { ...Q, m: 'prop', c: '#3f7f8f', seg: 16 });
    for (const [a, c] of [[0.4, '#d9483a'], [2.6, '#f2c14e'], [4.5, '#7a5a9a']]) rod(o, [0, 0.05, 0], [cos(a) * 0.09, 0.74, sin(a) * 0.09], 0.026, c, 7), bent(o, [[cos(a) * 0.09, 0.74, sin(a) * 0.09], [cos(a) * 0.1, 0.86, sin(a) * 0.1], [cos(a) * 0.15, 0.89, sin(a) * 0.15], [cos(a) * 0.18, 0.84, sin(a) * 0.18]], 0.011, '#8d5638'); // prettier-ignore
    o.hard({ t: 'cyl', c: o.P(0, 0.3, 0), r: 0.13, h: 0.3 }, o.o({ s: 'metal' }));
  }, [X0 + 0.22, 0, Z1 - 0.22]); // prettier-ignore
  put((o) => {
    // two red lips that are a mirror, and laugh
    const n = 14, up = [], lo = [], i0 = [], i1 = []; // prettier-ignore
    for (let i = 0; i <= n; i++) {
      const u = -1 + (2 * i) / n, k = 1 - u * u; // prettier-ignore
      up.push([u * 0.24, 0.05 + 0.13 * k - 0.045 * Math.exp(-u * u * 26) + 0.05 * u * u]);
      lo.push([u * 0.24, 0.05 - 0.17 * k + 0.05 * u * u]);
      i0.push([u * 0.17, 0.055 + 0.045 * k + 0.03 * u * u]);
      i1.push([u * 0.17, 0.055 - 0.095 * k + 0.03 * u * u]);
    }
    for (let i = 0; i < n; i++) {
      const q = (a, b, z, z2, c) => o.poly([[...b[i], z2], [...b[i + 1], z2], [...a[i + 1], z], [...a[i], z]], { ...Q, m: 'prop', c, two: 1 }); // prettier-ignore
      q(up, i0, 0.02, 0.045, '#cf3a3c');
      q(i1, lo, 0.045, 0.02, '#dd4a48');
      q(i0, i1, 0.03, 0.03, '#d3e4e6');
    }
  }, [X0, 1.58, 17.4], x0); // prettier-ignore
  put((o) => (rbox(o, [0, 0.012, 0], [0.95, 0.024, 0.6], 0.01, { c: '#9a7a5c', s: null }), B(o, [-0.4, 0.024, -0.22], [0.4, 0.031, 0.22], '#b8956c', { skip: 'y' })), [2.2, 0, Z1 - 0.5]); // prettier-ignore
  put((o) => wreath(o, 0, 0, 0.0, 0.2, { bow: '#c8402f', seed: 24 }), [2.2, 1.72, Z1 - 0.05], z1);
  put(dome, [2.1, r.h, 16.4]);
}
export function wash(put, r) {
  const [X0, X1] = r.x, [Z0, Z1] = r.z, wc = 16.8, sx = 4.8; // prettier-ignore
  // the shower: tiles round dark glass
  put((o) => {
    const e = dice(12), c = '#c3b3a0', w = 1.12, h = 2.2; // prettier-ignore
    B(o, [-0.02, 0, 0], [0, r.h, w + 0.1], r.walls.all);
    B(o, [0, 0, w], [X1 - sx, r.h, w + 0.1], r.walls.all);
    B(o, [0, 0, w + 0.1], [X1 - sx, 0.15, w + 0.116], WOOD.white);
    B(o, [0, h + 0.2, 0], [0.03, r.h, 0.02], c);
    for (let i = 0; i < 11; i++) for (const z of [0.0, w]) B(o, [-0.04, i * 0.22 + 0.004, z + 0.004], [-0.02, i * 0.22 + 0.216, z + 0.1], tone(c, e.in(-0.05, 0.08))); // prettier-ignore
    for (let i = 0; i < 5; i++) B(o, [-0.04, h, 0.1 + i * 0.204 + 0.004], [-0.02, h + 0.21, 0.1 + i * 0.204 + 0.2], tone(c, e.in(-0.05, 0.08))); // prettier-ignore
    B(o, [-0.06, 0, 0.1], [-0.02, 0.127, w], tone(c, -0.12));
    B(o, [-0.03, 0.12, 0.108], [-0.022, 1.9, w - 0.008], '#6b7488');
    B(o, [-0.03, 1.9, 0.108], [-0.022, h, w - 0.008], '#565d70');
    o.poly([[-0.038, 0.4, 0.3], [-0.038, 0.4, 0.55], [-0.038, 1.7, 0.95], [-0.038, 1.7, 0.7]], { ...Q, m: 'thin', c: '#8792a6', two: 1 }); // prettier-ignore
    for (const [a, b] of [[[1.88, 0.1], [1.92, w]], [[0.12, 0.1], [1.9, 0.14]], [[0.12, w - 0.04], [1.9, w]], [[0.112, 0.1], [0.16, w]]]) B(o, [-0.05, ...a], [-0.02, ...b], '#d5d3cc'); // prettier-ignore
    rod(o, [-0.09, 0.95, w - 0.12], [-0.09, 1.2, w - 0.12], 0.011, '#d5d3cc', 7);
    hard(o, [-0.02, 0, 0], [X1 - sx, r.h, w + 0.12], 'wall');
  }, [sx, 0, Z0]); // prettier-ignore
  put((o) => {
    // the little place under the window
    const W = '#fffaf2';
    oval(o, [[0, 0.12, 0.18], [0.12, 0.1, 0.15], [0.3, 0.17, 0.22], [0.38, 0.19, 0.25], [0.41, 0.19, 0.25], [0.42, 0, 0]], W, { m: 'soft', seg: 20 }); // prettier-ignore
    o.in(0, 0, -0.32, 0, (q) => (rbox(q, [0, 0.56, 0], [0.4, 0.4, 0.17], 0.04, { c: W, s: null, m: 'prop' }), rbox(q, [0, 0.775, 0], [0.43, 0.04, 0.2], 0.015, { c: W, s: null }))); // prettier-ignore
    o.in(0, 0.795, -0.32, 0, (q) => (rbox(q, [0, 0.05, 0], [0.3, 0.1, 0.14], 0.02, { c: '#c9985c', s: null }), q.rod([-0.09, 0.12, 0], [0.01, 0.12, 0], 0.045, { ...Q, m: 'soft', c: '#ffffff', seg: 12 }))); // prettier-ignore
    hard(o, [-0.2, 0, -0.42], [0.2, 0.43, 0.24]);
    hard(o, [-0.2, 0.43, -0.42], [0.2, 0.8, -0.22]);
  }, [X1 - 0.44, 0, wc], x1); // prettier-ignore
  put((o) => (potted(o, -0.14, 0, 0.03, { r: 0.045, h: 0.08, l: 0.15, n: 10 }), potted(o, 0.14, 0, 0.03, { r: 0.045, h: 0.08, l: 0.15, n: 10, seed: 4 })), [X1, 1.52, wc], x1); // prettier-ignore
  put((o) => framed(o, 'gull', 0, 1.18, 0.3, 0.34, {}), [X1, 0, wc], x1);
  put((o) => wreath(o, 0, 0, 0, 0.23, { bow: 0, seed: 31, square: 1 }), [5.15, 1.62, Z1], z1);
  put((o) => {
    // a wooden cupboard, stones on top, a white basin
    const w = 0.86, d = 0.5, c = '#c97f48', e = dice(9); // prettier-ignore
    chest(o, { w, d: d - 0.03, h: 0.76, c, rows: [[1, 2, 'door']], top: null }); // prettier-ignore
    B(o, [-w / 2 - 0.02, 0.76, 0], [w / 2 + 0.02, 0.82, d], '#d9cbb8');
    for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) B(o, [-w / 2 + 0.01 + i * 0.122, 0.82, 0.015 + j * 0.118], [-w / 2 + 0.122 + i * 0.122, 0.827, 0.123 + j * 0.118], tone(e.of(['#a9a49c', '#bf9a7c', '#8f9aa0', '#c9b49a']), e.in(-0.05, 0.05)), { skip: 'xXyzZ' }); // prettier-ignore
    o.in(0, 0.82, d / 2, 0, (q) => oval(q, [[0, 0.24, 0.18], [0.025, 0.235, 0.175], [0.015, 0.2, 0.14], [0.005, 0, 0]], ['#ffffff', '#fbfaf6', '#dfe6e8'], { m: 'soft', seg: 22 })); // prettier-ignore
    bent(o, [[0, 0.82, 0.05], [0, 0.98, 0.05], [0, 1.0, 0.16]], 0.013, '#b5b8c0', 8);
    framed(o, 'mirror', 0, 1.6, 0.56, 0.7, { c: '#c98a4e', t: 0.05, mat: 0 });
    hard(o, [-w / 2, 0, 0], [w / 2, 0.83, d]);
  }, [4.16, 0, Z1], z1); // prettier-ignore
  put((o) => rbox(o, [0, 0.014, 0], [0.55, 0.028, 0.85], 0.012, { c: '#c9a48f', s: null }), [4.3, 0, 16.3], 90);
  put((o) => basket(o, 0.15, 0.22, '#c9985c', ['#ffffff', '#e2b98a', '#8fa9c4']), [X1 - 0.2, 0, Z1 - 0.18]);
  for (const x of [4.2, 5.5]) put((o) => spot(o, 0, 0, 0), [x, r.h - 0.003, 16.5]);
}
