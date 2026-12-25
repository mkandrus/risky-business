// Small fronts: a window one looks into, a door, a name. The shops with more to them are in shops.js. 0, 0, 0 is the middle of the front, +z the hall.
import { HUE, tone, mix, beam, flat, rect, disc, lit, inside, shelf, goods, pool, arc, holdOn } from '../kit/draw.js';
import { wallWith } from '../kit/build.js';
import { C } from './look.js';
import { sign } from './signs.js';
import { rack, ware } from './wares.js';
import { blade, necks, trolley, bag } from './doorstep.js';
const { PI, cos, sin, max, round, abs } = Math,
  L = (out, pts, z, c) => lit.flat(out, pts, z, c),
  /** a plain wall with a foot and a line of cream under the ceiling. holes as in wallWith. Solid */
  plain = (out, w, h, holes = [], c = C.wall) => {
    wallWith(out, -w / 2, 0, w / 2, h + 0.1, holes, { c, inner: C.cream, depth: 0.12 });
    beam(out, [-w / 2, 0, 0], [w / 2, 0.16, 0.03], C.wall2, { skip: 'zxX', m: 'mark' });
    beam(out, [-w / 2, h - 0.05, 0], [w / 2, h + 0.02, 0.05], C.cream, { skip: 'zxX', m: 'mark' });
    out.hardBox([0, h / 2, -0.55], [w, h, 1.1], { s: 'house' });
  },
  /** glass and a room behind it. x0, x1, y0, y1 */
  room = (out, [x0, y0, x1, y1], c, d = 1.0, o = {}) => {
    // a little wider than its window: where both end on one line one can look through between them
    out.in(0, y0 - 0.012, -0.12, 0, (q) =>
      inside(q, x0 - 0.012, x1 + 0.012, y1 - y0 + 0.024, d, c, { floor: o.floor || tone(c, -0.25) }),
    );
    const n = max(1, round((x1 - x0) / 1.4)),
      k = o.c || C.cream;
    for (let i = 0; i <= n; i++) beam(out, [x0 + ((x1 - x0) * i) / n - 0.03, y0, -0.09], [x0 + ((x1 - x0) * i) / n + 0.03, y1, -0.02], k, { skip: 'zyY', m: 'mark' }); // prettier-ignore
    for (const y of [y0, y1]) beam(out, [x0, y - 0.035, -0.09], [x1, y + 0.035, 0.02], k, { skip: 'z', m: 'mark' });
  },
  door = (out, x, c, glow = '#ffe2a0') => {
    L(out, rect(x - 0.42, 0.95, x + 0.42, 2.05), -0.08, glow);
    beam(out, [x - 0.5, 0, -0.1], [x + 0.5, 0.95, -0.03], c, { skip: 'z' });
    for (const a of [-0.46, 0.46]) beam(out, [x + a - 0.05, 0.9, -0.1], [x + a + 0.05, 2.2, -0.03], c, { skip: 'z' });
    beam(out, [x - 0.5, 2.05, -0.1], [x + 0.5, 2.2, -0.03], c, { skip: 'z' });
    out.ball([x + 0.38, 1.0, 0.0], 0.035, { m: 'metal', c: C.butter, s: null, seg: 7, rings: 4 });
  },
  D = (x) => [x - 0.5, 0, x + 0.5, 2.2];
export const FRONTS = {
  library(out, [w, h]) {
    const W1 = [-w / 2 + 0.5, 0.5, 0.6, 2.6],
      W2 = [2.1, 0.5, w / 2 - 0.4, 2.6];
    plain(out, w, h, [W1, W2, D(1.35)], '#24506f');
    room(out, W1, '#f3c27a', 1.2);
    room(out, W2, '#f3c27a', 1.2);
    door(out, 1.35, C.wood);
    rack(out, W1[0], W1[2], -1.28, [[0.8, 'books cover books pile globe'], [1.24, 'cover books cat books cover'], [1.68, 'books globe cover books'], [2.12, 'pile books plant books clock']], { seed: 4 }); // prettier-ignore
    rack(out, W2[0], W2[2], -1.28, [[0.8, 'pile books'], [1.24, 'books cover'], [1.68, 'plant books'], [2.12, 'books pile']], { seed: 9 }); // prettier-ignore
    // in the window: a train of books, a bear that reads, lamps over it
    for (const [i, [n, x]] of [['cover', -2.4], ['bear', -1.95], ['cover', -1.5], ['train', -0.9], ['lamp', -0.3], ['cover', 0.2]].entries()) ware(out, n, x, 0.5, -0.4, { k: 1.25, seed: i + 2, c: ['#e8443f', '#c98a5a', '#ffc24a', '#2f8f73', '#e8765a', '#3f6fd8'][i] }); // prettier-ignore
    for (const x of [-2.0, -0.8, 0.3, 2.6]) L(out, [[x - 0.14, 2.3], [x + 0.14, 2.3], [x + 0.06, 2.45], [x - 0.06, 2.45]], -0.5, '#2f9d6f'), L(out, disc(x, 2.29, 0.06, 8, 0.04), -0.495, '#fffbe0'); // prettier-ignore
    blade(out, 0.72, 'pile', '#24407f', { k: 1.1 }), necks(out, -1.9, 0.7, 4);
    out.in(-2.9, 0, 0.42, 0, (q) => trolley(q, 5));
    sign(out, 'library', -0.6, 2.88, 0.03, 2.6);
  },
  /** the whole wall behind the tree house is painted: the valley from spring on the left to winter on the right. Plain: one can run along it */
  mural(out, [w]) {
    const a = -w / 2,
      b = w / 2,
      h = 7.4,
      F = (pts, c, k = 0) => out.poly(pts.map(([x, y]) => [x, y, k]), { m: k ? 'mark' : 'wall', c, s: null }); // prettier-ignore
    out.hardBox([0, h / 2, -0.5], [w, h, 1], { s: 'house' });
    F(rect(a, 0, b, h), '#c4e4f2');
    F(rect(a, 3.6, b, 5.0), '#e2ecee', 0.006);
    F(disc(4.7, 5.9, 0.62, 22), '#fff3cf', 0.012);
    for (const [x, y, s] of [[-5.2, 6.4, 1], [2.1, 6.7, 0.7]]) for (const [u, v, r] of [[-0.7, 0, 0.34], [0, 0.12, 0.48], [0.75, 0, 0.36]]) F(disc(x + u * s, y + v * s, r * s, 12, r * s * 0.62), '#ffffff', 0.012 + v * 0.01); // prettier-ignore
    // the mountain in two colours of paint, the snow on it with a torn edge
    const M = [[a, 3.6], [-5.5, 4.9], [-4.4, 4.1], [-2.7, 5.7], [-1.3, 4.5], [0.4, 6.0], [1.9, 4.6], [3.5, 5.4], [4.9, 4.2], [6.0, 4.9], [b, 4.5]]; // prettier-ignore
    for (let i = 1; i < M.length - 1; i += 2) {
      const [[lx, ly], [x, y], [rx, ry]] = [M[i - 1], M[i], M[i + 1]],
        g = x + 0.35;
      F([[lx, 1.2], [g, 1.2], [x + 0.12, y * 0.62], [x, y], [lx, ly]], '#b7cdec', 0.018); // prettier-ignore
      F([[g, 1.2], [rx, 1.2], [rx, ry], [x, y]], '#8ba3d6', 0.018), F([[g, 1.2], [x, y], [x + 0.12, y * 0.62]], '#8ba3d6', 0.019); // prettier-ignore
      const p = (k, t) => (k < 0 ? [x + (lx - x) * t, y + (ly - y) * t] : [x + (rx - x) * t, y + (ry - y) * t]);
      F([p(-1, 0.62), [x - 0.42, y - 0.75], [x, y]], '#ffffff', 0.024), F([[x - 0.5, y - 0.5], [x - 0.05, y - 1.0], [x, y]], '#ffffff', 0.025); // prettier-ignore
      F([[x - 0.05, y - 1.0], [x + 0.36, y - 0.6], [x, y]], '#dfe6fa', 0.024), F([[x + 0.3, y - 0.8], p(1, 0.5), [x, y]], '#dfe6fa', 0.025); // prettier-ignore
    }
    // birds on their way, a balloon far off, and one cloud that is only a pencil line yet
    for (const [x, y, k] of [[-1.9, 6.6, 1], [-1.5, 6.45, 0.8], [-1.1, 6.62, 0.9], [-0.75, 6.4, 0.7], [-2.3, 6.42, 0.8]]) for (const e of [-1, 1]) F([[x, y], [x + e * 0.1 * k, y + 0.07 * k], [x + e * 0.2 * k, y + 0.03 * k], [x + e * 0.1 * k, y + 0.035 * k]], '#5f5a94', 0.03); // prettier-ignore
    F(disc(3.1, 6.45, 0.3, 14), '#e8765a', 0.03), F(disc(3.1, 6.45, 0.13, 12, 0.3), '#ffd56b', 0.034), F([[2.95, 6.2], [3.25, 6.2], [3.16, 6.02], [3.04, 6.02]], '#e8765a', 0.032), F(rect(3.03, 5.88, 3.17, 5.98), '#8a4f3e', 0.032); // prettier-ignore
    for (const [u, v, r] of [[-5.75, 5.75, 0.3], [-5.3, 5.85, 0.4], [-4.82, 5.75, 0.28]]) { const O = disc(u, v, r, 14, r * 0.7), I = disc(u, v, r - 0.03, 14, r * 0.7 - 0.03); for (let i = 0; i < 14; i++) if (v < 0 || O[i][1] > 5.72) F([O[i], O[(i + 1) % 14], I[(i + 1) % 14], I[i]], '#7f86b8', 0.03); } // prettier-ignore
    // two rounds of hills, from blossom to snow
    const season = (cols, x) => { const q = ((x - a) / w) * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(q)); return mix(cols[i], cols[i + 1], Math.round((q - i) * 3) / 3); }; // prettier-ignore
    for (const [y0, h1, f1, cols, k] of [
      [2.35, 0.5, 0.85, ['#b9dc8e', '#7fc088', '#f0c665', '#ea9a55', '#e6e0f4'], 0.03],
      [1.45, 0.34, 1.35, ['#8fcf7a', '#4fa583', '#e2a548', '#df7650', '#f7f3fb'], 0.036],
    ]) {
      const Y = (x) => y0 + h1 * sin(x * f1 + k * 90) + 0.12 * sin(x * f1 * 2.7),
        n = 44;
      for (let i = 0; i < n; i++) { const [p, q] = [a + (w * i) / n, a + (w * (i + 1)) / n]; F([[p, 0], [q, 0], [q, Y(q)], [p, Y(p)]], season(cols, (p + q) / 2), k); } // prettier-ignore
    }
    // a stream down the meadow, a small barn, sheep
    for (const [p, q, u] of [[-0.9, 1.35, 0.07], [-0.55, 0.7, 0.13]]) F([[p + 0.35 - u, q - 0.65], [p + 0.35 + u, q - 0.65], [p + u * 0.6, q], [p - u * 0.6, q]], '#8fd6e8', 0.04); // prettier-ignore
    F(rect(3.0, 1.1, 3.8, 1.6), '#c93f3a', 0.05), F([[2.9, 1.6], [3.9, 1.6], [3.7, 1.95], [3.1, 1.95]], '#7a2a3f', 0.052), F(rect(3.27, 1.1, 3.53, 1.42), '#fff1d6', 0.052); // prettier-ignore
    for (const [x, y] of [[-3.6, 0.8], [-3.0, 0.62], [-2.3, 0.9]]) F(disc(x, y, 0.16, 9, 0.11), '#ffffff', 0.05), F(disc(x + 0.16, y + 0.03, 0.055, 7), '#4a3f5f', 0.052); // prettier-ignore
    // trees on it: blossom, green, gold, bare with snow
    for (let i = 0; i < 17; i++) {
      const x = a + 0.4 + i * 0.8,
        y = 1.0 + ((i * 7) % 5) * 0.16,
        q = (x - a) / w,
        s = 0.3 + ((i * 3) % 4) * 0.05,
        c = q < 0.25 ? '#f7a8c0' : q < 0.5 ? '#3f8f6a' : q < 0.75 ? '#ffb347' : '#dcd4ee';
      F(rect(x - 0.035, y - 0.45, x + 0.035, y), '#8a5a4a', 0.042);
      if (i % 3 === 1)
        F(
          [
            [x - s, y - 0.1],
            [x + s, y - 0.1],
            [x, y + s * 2.6],
          ],
          c,
          0.048,
        );
      else F(disc(x, y + s * 0.8, s, 9, s * 1.15), c, 0.048);
    }
    beam(out, [a, 0, 0], [b, 0.16, 0.06], C.wood, { skip: 'zxX' });
  },
  dance(out, [w, h]) {
    const A = [-w / 2 + 0.5, 0.25, 1.4, 2.6];
    plain(out, w, h, [A, D(2.6)], '#8f2f54');
    room(out, A, '#f3b8a0', 1.4, { floor: '#e0a070' });
    door(out, 2.6, HUE.pink);
    // a mirror all along, the bar before it, skirts on a rail, shoes in their boxes, a radio on the floor
    L(out, rect(-3.0, 0.95, 0.35, 2.4), -1.5, '#a9d3e2');
    for (const x of [-2.6, -1.3]) L(out, [[x, 0.95], [x + 0.45, 0.95], [x + 1.1, 2.4], [x + 0.65, 2.4]], -1.495, '#d3ecf2'); // prettier-ignore
    for (const x of [-3.0, -1.9, -0.8, 0.35]) L(out, rect(x - 0.02, 0.95, x + 0.02, 2.4), -1.49, '#fff1d6');
    lit.box(out, [-1.35, 1.1, -1.32], [3.4, 0.05, 0.05], '#8a4a38');
    for (const x of [-2.9, -1.35, 0.2]) lit.box(out, [x, 0.3, -1.36], [0.05, 0.82, 0.04], '#8a4a38', { flat: 1 });
    rack(out, 0.5, 1.38, -1.45, [[0.7, 'ballet ballet'], [1.02, 'ballet shoebox'], [1.4, 'folded ballet'], [1.8, 'ballet ballet'], [2.15, 'shoebox plant']], { seed: 2, k: 0.95, cols: ['#ffb0c0', '#fff1d6', '#e8447a', '#8fe3cf', '#ffc24a', '#8a5fc0', '#ffb0c0', '#3f8fe0', '#fff1d6'] }); // prettier-ignore
    lit.box(out, [-1.2, 2.44, -0.62], [3.7, 0.03, 0.03], '#8a4a38');
    for (const [i, c] of ['#ffb0c0', '#fff1f4', '#8fe3cf', '#e8447a', '#b9a5e8', '#ffd56b'].entries()) {
      const x = -2.75 + i * 0.6;
      L(out, [[x - 0.08, 2.08], [x + 0.08, 2.08], [x + 0.06, 2.4], [x - 0.06, 2.4]], -0.6, tone(c, -0.15)); // prettier-ignore
      for (const [k, w2] of [[0, 0.27], [1, 0.22], [2, 0.16]]) L(out, [[x - w2, 1.98 + k * 0.03], [x - w2 * 0.4, 1.93 + k * 0.04], [x + w2 * 0.4, 1.93 + k * 0.04], [x + w2, 1.98 + k * 0.03], [x + 0.06, 2.12], [x - 0.06, 2.12]], -0.595 + k * 0.004, tone(c, k * 0.18)); // prettier-ignore
    }
    for (const [n, x, c] of [['radio', -2.7, '#e8443f'], ['ballet', -2.15, '#ffb0c0'], ['ballet', -1.8, '#8fe3cf'], ['bear', -0.1, '#c98a5a'], ['ball', 0.35, '#3f8fe0']]) ware(out, n, x, 0.27, -0.6, { k: 1.3, c }); // prettier-ignore
    blade(out, 1.95, 'ballet', '#7a2a48', { k: 1.15 }), necks(out, -1.6, 0.9, 4);
    bag(out, 1.8, 0.4, 0.3, '#8fe3cf', 0.95), bag(out, 3.2, 0.36, -0.4, '#8a5fc0', 0.8);
    sign(out, 'dance', -0.4, 2.88, 0.03, 2.4);
  },
};
export { arc, holdOn, sin };
