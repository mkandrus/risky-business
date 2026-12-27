// The lower yard: the mushroom tent, a quiet place for about six (a fly agaric top on a cream stem, on the lawn behind the swings), toadstools
// and solar lanterns on the way to it, and what summer has put on the things that stand there already: bats on the ping-pong table, shoes at the
// slide, a hoop on the swing frame, chalk on the slab, bubbles. The rose bed, the bird bath and the plants along the fence are the garden's.
// The floor is at LOW, the slab at PAD
import {
  LOW,
  PAD,
  atan2,
  cos,
  hypot,
  sin,
  cushion,
  floorOn,
  flower,
  ground,
  piece,
  signs,
  tone,
} from '../kit/index.js';
import { plate, word, PIC } from '../../js/rip/cities/kit/signs.js';
const { PI, max, abs, sqrt } = Math;

const own = {
  quiet: {
    w: 0.9,
    h: 0.62,
    k: 220,
    draw(x, W, H) {
      plate(x, W, H, '#e8efe4', 0.12, '#7f9a86', 0.035);
      word(x, 'Quiet place.', W / 2, H * 0.27, H * 0.21, '#3f5d52', { max: W * 0.84 });
      word(x, 'Come in, stay as', W / 2, H * 0.55, H * 0.14, '#4d5f66', { max: W * 0.84 });
      word(x, 'long as you like.', W / 2, H * 0.74, H * 0.14, '#4d5f66', { max: W * 0.84 });
      for (const q of [0.12, 0.88]) PIC.leaf(x, W * q, H * 0.84, H * 0.16, '#7f9a86', q < 0.5 ? -0.8 : 0.8);
    },
  },
};
const sign = signs(own);
export { own as signs };

const named = (label, mat, risk = 1) => ({ label, mat, call: true, risk });
export const surf = {
  tentcap: named('the mushroom cap', 'canopy', 2),
  bigspot: named('the biggest white spot', 'canopy', 4),
  tentspot: named('a white spot on the mushroom', 'canopy', 3),
  tentskirt: named('the frill of the mushroom', 'cloth', 3),
  tentwall: named('the mushroom stem', 'cloth', 1),
  tentin: named('the inside of the mushroom', 'plush', 1),
  curtain: named('the soft curtain', 'plush', 2),
  pennon: named('the little pennant on the mushroom', 'cloth', 5),
  groundsheet: named('the groundsheet', 'plush', 0),
  fairy: named('the fairy lights on the mushroom', 'glass', 4),
  softrug: named('the soft rug', 'plush', 0),
  pouf: named('a beanbag', 'plush', 1),
  floorpad: named('a floor cushion', 'plush', 1),
  quilt: named('the little bed with a quilt', 'plush', 1),
  mushlamp: named('the mushroom lamp', 'plush', 4),
  softbasket: named('the basket of soft things', 'plush', 3),
  softthing: named('a soft toy', 'plush', 3),
  books: named('the picture books', 'wood', 3),
  jug: named('the jug of water', 'glass', 5),
  quietsign: named('the quiet place sign', 'wood', 2),
  peg: named('a tent peg', 'wood', 5),
  toadstool: named('a toadstool', 'canopy', 2),
  solar: named('a solar lantern', 'glass', 3),
  bat: named('a ping-pong bat', 'wood', 4),
  pingball: named('the ping-pong ball', 'plastic', 5),
  shoes: named('somebody’s shoes', 'plush', 3),
  hula: named('the hula hoop', 'plastic', 4),
  chalkbucket: named('the bucket of chalk', 'plastic', 3),
  wand: named('the bubble mixture', 'plastic', 4),
  sandbox: named('the stepped stone sandbox', 'mulch', 2),
  sandstone: named('the sandbox stones', 'rough', 2),
  basementdoor: named('the basement door', 'wood', 2),
  balconydoor: named('the sliding glass door', 'glass', 3),
};

// ---------------------------------------------------------------- the tent
const C = [-15.25, 16.2], // its middle: on the level lawn behind the swings, in sight from the patio and the stairs
  R = 2.4, // the stem
  RC = 2.72, // the cap
  RIM = 2.12,
  TOP = 3.6,
  DOOR = (125 * PI) / 180, // where the opening looks, seen from the middle: past the swings to the stairs and the patio
  N = 20,
  STEP = (2 * PI) / N,
  RED = ['#d5382c', '#c93128'],
  CREAM = ['#f4e9d2', '#ecdfc6'];
/** round the middle: angle a, r out, y over the floor of the tent */
const at = (a, r, y) => [C[0] + sin(a) * r, LOW + y, C[1] + cos(a) * r];
/** a point of the dome: a round the middle, t from the rim (0) to the tip (PI / 2), lift: how far above the cloth */
const dome = (a, t, lift = 0) =>
  at(a, (RC + lift) * cos(t), RIM + (TOP - RIM) * max(0, sin(t)) ** 0.92 + lift * sin(t));
/** a sheet of points in rows: its front faces away from the middle of the tent, its back is in another colour. Only drawn */
function sheet(out, rows, c, back, seam) {
  for (let j = 0; j + 1 < rows.length; j++)
    for (let i = 0; i + 1 < rows[j].length; i++) {
      let P = [rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]];
      if (hypot(...[0, 1, 2].map((e) => P[2][e] - P[3][e])) < 1e-4) P = P.slice(0, 3);
      const [p, q, z] = [P[0], P[1], P.at(-1)],
        u = [0, 1, 2].map((e) => q[e] - p[e]),
        v = [0, 1, 2].map((e) => z[e] - p[e]),
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        away = n[0] * (p[0] - C[0]) + n[1] * 0.8 + n[2] * (p[2] - C[1]);
      if (away < 0) P = [P[0], ...P.slice(1).reverse()];
      out.poly(P, { m: 'wall', c: seam ? seam(i, j) : c, s: null, two: 1, back });
    }
}
/** the same rows, only for the ball */
function solid(out, rows, s) {
  const w = rows[0].length,
    I = [];
  for (let j = 0; j + 1 < rows.length; j++)
    for (let i = 0; i + 1 < w; i++) {
      const a = j * w + i;
      I.push(a, a + 1, a + w + 1, a, a + w + 1, a + w);
    }
  out.skin(rows.flat(), I, { m: 'wall', s });
}
const ring = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i));
const turnTo = (a) => atan2(sin(a - DOOR), cos(a - DOOR));
const open = (i) => abs(turnTo(i * STEP)) < 0.62;

/** warm fairy lights: up one seam over the tip and down another, and in shallow loops along the edge */
const fairy = piece(
  'lower tent fairy lights',
  [0, 0, 0],
  0,
  (out) => {
    const line = (P) => {
        for (let i = 0; i < P.length; i++) {
          out.ball(P[i], 0.048, { m: 'glow', c: i % 4 ? '#ffe2a2' : '#fff2cc', s: 'fairy', seg: 6, rings: 4 });
          if (i) out.rod(P[i - 1], P[i], 0.007, { m: 'thin', c: '#4a3a34', s: 'fairy', seg: 3, open: 1 });
        }
      },
      up = (deg) => {
        const a = (deg * PI) / 180;
        return [
          ...[0.08, 0.34, 0.62, 0.9, 1.18, 1.46, 1.74, 2.0].map((y) => at(a, R + 0.12, y)),
          ...Array.from({ length: 13 }, (_, i) => dome(a, (i / 13) * (PI / 2), 0.06)),
        ];
      };
    line([...up(63), [C[0], LOW + TOP + 0.08, C[1]], ...up(189).reverse()]);
    for (let k = 0; k < 10; k++)
      line(
        Array.from({ length: 10 }, (_, i) =>
          at((k * 2 + 0.5 + (i / 10) * 2) * STEP, RC + 0.09, RIM + 0.03 - 0.22 * sin((i / 10) * PI)),
        ),
      );
  },
  { surf: 'fairy', loose: 1 },
);

const cap = piece(
  'lower tent cap',
  [0, 0, 0],
  0,
  (out) => {
    const T = [0, 0.26, 0.52, 0.78, 1.04, 1.3, PI / 2],
      rows = (lift) => T.map((t) => ring(N, (i) => dome((i + 0.5) * STEP, t, lift)));
    sheet(out, rows(0), null, '#e9c9a6', (i, j) => tone(RED[i % 2], j * 0.012));
    solid(out, rows(0), 'tentcap');
    solid(out, rows(-0.09), 'tentin');
    for (let i = 0; i < N; i += 2)
      for (let j = 0; j + 1 < T.length; j++) out.rod(dome((i + 0.5) * STEP, T[j], 0.008), dome((i + 0.5) * STEP, T[j + 1], 0.008), 0.014, { m: 'wall', c: '#a92a24', s: null, seg: 4, open: 1 }); // prettier-ignore
    // the spots: [degrees round, height on the dome, radius]. The big one looks towards the stairs and the lawn
    const spots = [[88, 0.58, 0.46, 'bigspot'], [150, 0.22, 0.2], [132, 1.0, 0.24], [52, 0.26, 0.25], [50, 1.02, 0.18], [20, 0.68, 0.33], [350, 0.28, 0.19], [330, 0.9, 0.28], [292, 0.45, 0.36], [250, 0.2, 0.17], [235, 0.85, 0.24], [200, 0.55, 0.3], [182, 1.2, 0.16], [8, 1.28, 0.15], [112, 0.16, 0.12], [72, 0.13, 0.14], [300, 1.25, 0.12]]; // prettier-ignore
    for (const [deg, t, r, name] of spots) {
      const a = (deg * PI) / 180,
        m = 12,
        edge = (k, q, lift) => {
          const u = (k / m) * 2 * PI,
            w = r * 1.34 * q * (1 + 0.07 * sin(k * 2.7 + deg));
          return dome(a + (w * cos(u)) / (RC * max(0.3, cos(t))), t + (w * sin(u)) / 2.1, lift);
        },
        c = dome(a, t, 0.095),
        rows = [ring(m, (k) => edge(k, 1, 0.024)), ring(m, (k) => edge(k, 0.6, 0.075)), ring(m, () => c)];
      sheet(out, rows, name ? '#fffbea' : '#f8efd6', '#e9c9a6');
      solid(out, rows, name || 'tentspot');
    }
    // the little pennant: calm colours
    const tip = dome(0, PI / 2);
    out.rod([tip[0], tip[1] - 0.05, tip[2]], [tip[0], tip[1] + 0.6, tip[2]], 0.02, { m: 'wall', c: '#9a7a58', s: 'pennon', seg: 6 }); // prettier-ignore
    out.ball([tip[0], tip[1] + 0.62, tip[2]], 0.04, { m: 'wall', c: '#e8c56a', s: 'pennon', seg: 8, rings: 5 });
    for (const [y, l, c] of [[0.57, 0.58, '#8fb3b8'], [0.43, 0.44, '#b9c9a0']]) out.poly([[tip[0], tip[1] + y, tip[2]], [tip[0] + 0.1, tip[1] + y - 0.08, tip[2] + l], [tip[0], tip[1] + y - 0.14, tip[2]]], { m: 'wall', c, s: 'pennon', two: 1 }); // prettier-ignore
  },
  { surf: 'tentcap', loose: 1 },
);
/** the frill under the cap: cream gills, then a red scalloped edge hanging from the rim */
const frill = piece(
  'lower tent frill',
  [0, 0, 0],
  0,
  (out) => {
    const M = N * 4,
      a = (i) => ((i + 2) / 4) * STEP,
      edge = ring(M, (i) => at(a(i), RC + 0.012, RIM)),
      hem = ring(M, (i) => at(a(i), RC + 0.038, RIM - 0.06 - 0.14 * sqrt(abs(sin((i / 4) * PI))))),
      gill = ring(M, (i) => at(a(i), R + 0.02, RIM - 0.02));
    sheet(out, [hem, edge], null, '#e8a58a', (i) => RED[((i / 4) | 0) % 2]);
    solid(out, [hem, edge], 'tentskirt');
    for (let i = 0; i < M; i++) out.poly([gill[i], gill[i + 1], edge[i + 1], edge[i]], { m: 'wall', c: i % 2 ? '#f3e2c2' : '#e2cba6', s: null, two: 1 }); // prettier-ignore
    solid(out, [gill, edge], 'tentskirt');
    for (let i = 0; i < M; i += 4) out.ball(at(a(i), RC + 0.04, RIM - 0.09), 0.032, { m: 'wall', c: '#f8efd6', s: null, seg: 6, rings: 4 }); // prettier-ignore
  },
  { surf: 'tentskirt', loose: 1 },
);
/** the stem: cream panels in four pieces, so that the camera only fades the side that is in its way */
const stem = [0, 1, 2, 3].map((q) =>
  piece(
    'lower tent stem ' + q,
    [0, 0, 0],
    0,
    (out) => {
      for (let n = q * 5; n < q * 5 + 5; n++) {
        if (open(n)) continue;
        const a = (n - 0.5) * STEP,
          b = (n + 0.5) * STEP,
          rows = [[0, R + 0.09], [0.24, R + 0.01], [1.05, R - 0.07], [RIM, R]].map(([y, r]) => [a, (a + b) / 2, b].map((v) => at(v, r, y))); // prettier-ignore
        sheet(out, rows, null, '#e6cfae', (i, j) => (j === 0 ? '#d9c5a2' : CREAM[n % 2]));
        solid(out, rows, 'tentwall');
        solid(out, rows.map((r) => r.map(([x, y, z]) => [C[0] + (x - C[0]) * 0.965, y, C[1] + (z - C[1]) * 0.965])), 'tentin'); // prettier-ignore
        for (let j = 0; j + 1 < rows.length; j++) out.rod(rows[j][0], rows[j + 1][0], 0.015, { m: 'wall', c: '#cbb794', s: null, seg: 4, open: 1 }); // prettier-ignore
        out.rod(rows[0][0], rows[0][2], 0.04, { m: 'wall', c: '#c9b28c', s: null, seg: 5, open: 1 });
        // a round window of gauze on two sides
        if (n === 15 || n === 19) {
          const m = 14,
            win = (r, k, e) => at(n * STEP + (sin(k) * r) / R, R - e, 1.25 + cos(k) * r);
          for (let k = 0; k < m; k++) {
            const [u, v] = [(k / m) * 2 * PI, ((k + 1) / m) * 2 * PI];
            for (const [e, c] of [[-0.035, '#c4cfc6'], [0.115, '#dde6da']]) out.poly([win(0, 0, e), win(0.3, u, e), win(0.3, v, e)], { m: 'wall', c, s: null, two: 1 }); // prettier-ignore
            out.rod(win(0.31, u, -0.04), win(0.31, v, -0.04), 0.025, { m: 'wall', c: '#d5382c', s: null, seg: 4, open: 1 }); // prettier-ignore
          }
        }
      }
    },
    { surf: 'tentwall', loose: 1 },
  ),
);
/** the curtain, tied back at one side of the door, and the red posts of the doorway */
const curtain = piece(
  'lower tent curtain',
  [0, 0, 0],
  0,
  (out) => {
    const L = [...Array(N).keys()].filter(open).sort((a, b) => turnTo(a * STEP) - turnTo(b * STEP)),
      lo = (L[0] - 0.5) * STEP,
      hi = lo + L.length * STEP;
    for (const a of [lo, hi]) out.rod(at(a, R + 0.07, 0), at(a, R + 0.02, RIM), 0.042, { m: 'wall', c: '#d5382c', s: 'curtain', seg: 6 }); // prettier-ignore
    // gathered at the middle with a ribbon: [height, how far it reaches into the door, how far it stands out]
    const F = [[0.05, 0.62, 0.22], [0.48, 0.36, 0.15], [0.9, 0.12, 0.07], [1.1, 0.18, 0.08], [1.62, 0.52, 0.12], [RIM - 0.02, 0.9, 0.04]]; // prettier-ignore
    const rows = F.map(([y, w, o]) => ring(8, (i) => at(hi - ((w / R) * i) / 8, R + o * (i % 2 ? 1 : 0.3) + 0.03, y)));
    sheet(out, rows, null, '#a9bfb4', (i) => (i % 2 ? '#8fafa8' : '#9dbcb2'));
    solid(out, rows, 'curtain');
    for (let i = 0; i < 8; i++) out.rod(at(hi - 0.008 * i, R + 0.19, 1.0 - 0.012 * i), at(hi - 0.008 * (i + 1), R + 0.19, 1.0 - 0.012 * (i + 1)), 0.028, { m: 'wall', c: '#e8c56a', s: null, seg: 5, open: 1 }); // prettier-ignore
  },
  { surf: 'curtain', loose: 1 },
);
/** guy ropes: thin, and people walk through them. Pegs in the grass */
const ropes = piece('lower tent ropes', [0, 0, 0], 0, (out) => {
  for (const deg of [2, 36, 318, 224]) {
    const a = (deg * PI) / 180,
      top = at(a, RC + 0.02, RIM),
      peg = at(a, RC + 0.68, 0);
    peg[1] = ground(peg[0], peg[2]) + 0.09;
    const end = at(a, RC + 0.74, 0);
    end[1] = ground(end[0], end[2]);
    out.rod(top, peg, 0.009, { m: 'thin', c: '#d9cbb0', s: 'wire', seg: 4, open: 1, d: 1 });
    out.rod(end, peg, 0.028, { m: 'wall', c: '#a9754f', s: 'peg', d: 1, seg: 6 });
  }
});

/** inside: room for six to sit or lie. Two on the little bed, two beanbags, three big cushions */
const inside = piece('lower tent inside', [C[0], LOW, C[1]], 25, (out) => {
  // drawn round its own middle for a door at 100 degrees, and turned with the door
  const [cx, cz] = [0, 0],
    door = (100 * PI) / 180,
    at = (a, r, y) => [sin(a) * r, y, cos(a) * r],
    round = (x, z, r, y, c, n = 22, s = 'softrug') => out.lathe([x, y, z], [[r, 0], [r - 0.03, 0.014], [0, 0.016]], { m: 'wall', c, s, seg: n }); // prettier-ignore
  round(cx, cz, R + 0.06, 0.004, '#6f7f6a', 30, 'groundsheet');
  round(cx, cz, R - 0.06, 0.012, '#c9b7a0', 30);
  round(cx, cz, 1.8, 0.016, '#8fa9a6', 28);
  round(cx, cz, 1.3, 0.024, '#d9c9a8', 26);
  round(cx, cz, 0.75, 0.032, '#a9bfb4', 22);
  // the little bed, at the back: a mattress, a patchwork quilt half turned down, two pillows
  const [mx, mz] = [cx - 1.45, cz];
  out.box([mx, 0.14, mz], [1.15, 0.22, 2.1], { m: 'wall', c: '#e9e0cf', s: 'quilt' });
  const Q = ['#8fafa8', '#e0b9a8', '#e9dca8', '#b9c9a0', '#c8b8d8'];
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 5; j++) out.box([mx - 0.45 + i * 0.3, 0.268 + 0.012 * ((i + j) % 2), mz - 0.62 + j * 0.3], [0.298, 0.035, 0.298], { m: 'wall', c: Q[(i * 2 + j) % Q.length], s: 'quilt' }); // prettier-ignore
  out.box([mx + 0.6, 0.17, mz + 0.0], [0.05, 0.2, 1.5], { m: 'wall', c: '#8fafa8', s: 'quilt' });
  for (const [dx, p] of [[-0.27, '#f4efe2'], [0.27, '#dbe6ea']]) cushion(out, [mx + dx, 0.25, mz + 0.82], [0.5, 0.16, 0.34], 'plain', { tint: p, s: 'floorpad' }); // prettier-ignore
  // two beanbags
  const bag = (x, z, c, a) => {
    out.lathe([x, 0.04, z], [[0, 0], [0.45, 0.02], [0.58, 0.17], [0.54, 0.33], [0.36, 0.43], [0.15, 0.4], [0, 0.35]], { m: 'wall', c, s: 'pouf', seg: 14 }); // prettier-ignore
    out.ball([x + sin(a) * 0.22, 0.47, z + cos(a) * 0.22], 0.27, { m: 'wall', c: tone(c, 0.08), s: 'pouf', seg: 10, rings: 7 }); // prettier-ignore
  };
  bag(cx - 0.2, cz + 1.65, '#7d9bb0', -0.1);
  bag(cx - 0.2, cz - 1.65, '#9bb08a', PI + 0.1);
  for (const [dx, dz, c, p, yaw] of [[1.0, 1.4, '#e0b9a8', 'plain', 0.55], [1.05, -1.45, '#c8b8d8', 'dots', -0.6], [1.55, -0.55, '#e9dca8', 'sprig', 1.3], [0.55, 1.75, '#a8c4c0', 'plain', 0.1], [-1.6, -1.35, '#e0b9a8', 'sprig', 0.8]]) cushion(out, [cx + dx, 0.05, cz + dz], [0.62, 0.19, 0.62], p, { tint: c, yaw, s: 'floorpad' }); // prettier-ignore
  // the lamp: a small glowing mushroom, at the head of the bed, out of the way of whoever comes in
  const [lx, lz] = [cx - 0.72, cz - 1.1];
  out.lathe([lx, 0.04, lz], [[0.14, 0], [0.095, 0.05], [0.075, 0.32], [0.095, 0.38]], { m: 'glow', c: '#f6ddb0', s: 'mushlamp', seg: 12 }); // prettier-ignore
  out.lathe([lx, 0.4, lz], [[0, 0], [0.28, 0.01], [0.26, 0.12], [0.15, 0.22], [0, 0.25]], { m: 'glow', c: '#f08a5a', s: 'mushlamp', seg: 14 }); // prettier-ignore
  for (const [a, r, y] of [[0, 0.18, 0.61], [2.1, 0.2, 0.6], [4.2, 0.23, 0.56], [1.0, 0.08, 0.65]]) out.ball([lx + sin(a) * r, y, lz + cos(a) * r], 0.03, { m: 'glow', c: '#fff6dc', s: null, seg: 6, rings: 4 }); // prettier-ignore
  // dim warm lights round the top of the stem, on a thread
  const bead = (i) => at(door + 0.75 + (i / 32) * (2 * PI - 1.5), R - 0.14, 1.95 - 0.08 * abs(sin(i * 1.18)));
  for (let i = 0; i <= 32; i++) {
    out.ball(bead(i), 0.03, { m: 'glow', c: i % 3 ? '#ffd9a0' : '#ffc9a8', s: null, seg: 6, rings: 4 });
    if (i < 32) out.rod(bead(i), bead(i + 1), 0.005, { m: 'thin', c: '#8a7a6a', s: null, seg: 3, open: 1 });
  }
  // the basket of soft things: something to land in
  const [bx, bz] = [cx + 0.85, cz - 0.55],
    by = 0.035;
  out.lathe([bx, by, bz], [[0, 0.01], [0.27, 0], [0.34, 0.3], [0.315, 0.3], [0.25, 0.04], [0, 0.04]], { m: 'wall', c: '#b9925f', s: null, seg: 16 }); // prettier-ignore
  for (const y of [0.09, 0.18, 0.29]) for (let i = 0; i < 16; i++) { const p = (k) => [bx + sin((k / 16) * 2 * PI) * (0.275 + y * 0.22), by + y, bz + cos((k / 16) * 2 * PI) * (0.275 + y * 0.22)]; out.rod(p(i), p(i + 1), 0.014, { m: 'wall', c: '#d0ac78', s: null, seg: 4, open: 1 }); } // prettier-ignore
  out.hard({ t: 'cup', c: out.P(bx, by + 0.16, bz), r: 0.31, h: 0.15 }, { s: 'softbasket' });
  // in it: a weighted blanket, folded, and a plush rabbit looking out
  for (let i = 0; i < 2; i++) out.box([bx - 0.05, by + 0.08 + i * 0.055, bz + 0.03], [0.36 - i * 0.04, 0.05, 0.32], { m: 'wall', c: i ? '#8c93b8' : '#7a82a8', s: 'softthing', yaw: 0.3 + i * 0.1 }); // prettier-ignore
  const ball = (x, y, z, r, c) => out.ball([x, y, z], r, { m: 'wall', c, s: 'softthing', seg: 8, rings: 6 });
  ball(bx + 0.1, by + 0.24, bz - 0.08, 0.1, '#e9dccb');
  ball(bx + 0.11, by + 0.38, bz - 0.09, 0.085, '#efe4d4');
  for (const q of [-1, 1]) out.rod([bx + 0.11 + q * 0.04, by + 0.43, bz - 0.09], [bx + 0.11 + q * 0.09, by + 0.6, bz - 0.09], 0.025, { m: 'wall', c: '#efe4d4', s: 'softthing', seg: 6 }); // prettier-ignore
  for (const q of [-1, 1]) out.ball([bx + 0.11 + q * 0.03, by + 0.4, bz - 0.17], 0.012, { m: 'wall', c: '#3a3238', s: null, seg: 5, rings: 3 }); // prettier-ignore
  // ear defenders, lying beside the basket
  const [ex, ez] = [bx - 0.05, bz - 0.55];
  for (const q of [-1, 1]) out.lathe([ex + q * 0.11, 0.045, ez], [[0, 0], [0.085, 0.01], [0.085, 0.07], [0.05, 0.1], [0, 0.1]], { m: 'wall', c: '#5f8f9a', s: 'softthing', seg: 10 }); // prettier-ignore
  for (let i = 0; i < 8; i++) { const p = (k) => [ex - cos((k / 8) * PI) * 0.12, 0.11 + sin((k / 8) * PI) * 0.05, ez + sin((k / 8) * PI) * 0.14]; out.rod(p(i), p(i + 1), 0.018, { m: 'wall', c: '#4a5a66', s: 'softthing', seg: 5, open: 1 }); } // prettier-ignore
  // picture books, a little pile and one lying open
  const [px, pz] = [cx - 0.35, cz - 0.75];
  ['#d98a6a', '#8fb3b8', '#e9cf7a', '#9bb08a'].forEach((c, i) => out.box([px + 0.015 * (i % 2), 0.07 + i * 0.042, pz], [0.3 - i * 0.012, 0.04, 0.24], { m: 'wall', c, s: 'books', yaw: i * 0.23 - 0.3, cap: tone(c, 0.3) })); // prettier-ignore
  for (const q of [-1, 1]) out.box([px + 0.45 + q * 0.115, 0.07, pz - 0.05], [0.23, 0.018, 0.3], { m: 'wall', c: '#f6efe0', s: 'books', roll: q * 0.12 }); // prettier-ignore
  out.ball([px + 0.56, 0.082, pz - 0.09], 0.03, { m: 'wall', c: '#e8844a', s: null, seg: 6, rings: 3 });
  // water and two cups on a round board
  const [jx, jz] = [cx - 0.75, cz + 0.85];
  round(jx, jz, 0.27, 0.05, '#b98f64', 16, 'books');
  out.lathe([jx, 0.07, jz], [[0, 0], [0.09, 0.01], [0.1, 0.16], [0.06, 0.25], [0.075, 0.3]], { m: 'pane', c: '#bfe0e8', s: 'jug', seg: 12 }); // prettier-ignore
  out.lathe([jx, 0.08, jz], [[0, 0], [0.085, 0.01], [0.09, 0.13], [0, 0.135]], { m: 'wall', c: '#9ccbe0', s: null, seg: 10 }); // prettier-ignore
  for (const [a, c] of [[0.6, '#e8b0a0'], [2.4, '#a8c8a0']]) out.lathe([jx + sin(a) * 0.18, 0.07, jz + cos(a) * 0.18], [[0, 0], [0.035, 0], [0.048, 0.1]], { m: 'wall', c, s: 'jug', seg: 9 }); // prettier-ignore
});

/** the hand-painted board by the door, turned to whoever comes from the stairs */
const board = (() => {
  const a = DOOR + 1.0,
    [x, , z] = at(a, R + 0.62, 0);
  return piece('lower tent sign', [x, ground(x, z), z], 96, (out) => {
    for (const q of [-1, 1]) out.rod([q * 0.36, 0, -0.03], [q * 0.34, 0.95, -0.03], 0.028, { m: 'wall', c: '#9a7a58', s: 'quietsign', seg: 6 }); // prettier-ignore
    sign(out, 'quiet', 0, 0.86, 0, 0.9, { board: '#b98f64', s: 'quietsign', t: 0.04, edge: 0.03 });
  });
})();

// ---------------------------------------------------------------- outside
function toadstool(out, x, z, h, turn = 0, c = '#d5382c') {
  const r = h * 0.55,
    y = ground(x, z) - 0.01;
  out.lathe([x, y, z], [[h * 0.2, 0], [h * 0.13, h * 0.25], [h * 0.11, h * 0.66]], { m: 'wall', c: '#f2e6cc', s: 'toadstool', seg: 9 }); // prettier-ignore
  out.lathe([x, y + h * 0.58, z], [[h * 0.1, 0.02 * h], [r, 0], [r * 0.82, h * 0.24], [r * 0.45, h * 0.39], [0, h * 0.42]], { m: 'wall', c, s: 'toadstool', seg: 11 }); // prettier-ignore
  for (let i = 0; i < 5; i++) {
    const a = turn + i * 2.4,
      q = i ? 0.62 : 0;
    out.ball([x + sin(a) * r * q, y + h * 0.58 + h * (i ? 0.3 : 0.41), z + cos(a) * r * q], h * (i ? 0.07 : 0.095), { m: 'wall', c: '#f8efd6', s: null, seg: 6, rings: 4 }); // prettier-ignore
  }
}
const toadstools = piece('lower toadstools', [0, 0, 0], 0, (out) => {
  for (const [x, z, h] of [[-18.0, 19.35, 0.42], [-17.6, 19.55, 0.22], [-12.55, 18.75, 0.3], [-12.8, 19.05, 0.17], [-12.45, 13.55, 0.36], [-12.1, 13.75, 0.2], [-10.7, 13.2, 0.16], [-7.2, 13.1, 0.26], [-6.9, 13.25, 0.14], [-5.4, 14.6, 0.22], [-5.1, 14.75, 0.13], [-0.4, 12.7, 0.17]]) toadstool(out, x, z, h, x * 3); // prettier-ignore
});
/** the way from the foot of the steps to the door */
const lamps = piece('lower lanterns', [0, 0, 0], 0, (out) => {
  for (const [x, z] of [
    [0.55, 14.35],
    [-1.5, 13.25],
    [-2.3, 14.85],
    [-4.6, 13.4],
    [-6.3, 15.0],
    [-8.0, 13.7],
    [-9.6, 15.0],
    [-11.6, 14.4],
  ]) {
    // prettier-ignore
    const y = ground(x, z);
    out.rod([x, y, z], [x, y + 0.46, z], 0.018, { m: 'metal', c: '#5a5660', s: 'solar', seg: 6 });
    out.lathe([x, y + 0.45, z], [[0.035, 0], [0.075, 0.03], [0.07, 0.15]], { m: 'glow', c: '#ffdc9a', s: 'solar', seg: 8 }); // prettier-ignore
    out.lathe([x, y + 0.6, z], [[0.105, 0], [0.085, 0.025], [0, 0.06]], { m: 'metal', c: '#4a4650', s: 'solar', seg: 8 }); // prettier-ignore
    flower(out, 'cover', [x, y, z], { k: 0.9 });
  }
});
/** on the half of the table that lies flat: two bats and a ball */
const pong = piece('lower ping-pong things', [0, 0, 0], 0, (out) => {
  const y = -1.27;
  for (const [x, z, a, c] of [
    [0.3, 7.6, 0.7, '#d8362a'],
    [0.85, 8.55, -2.3, '#2f62b8'],
  ]) {
    out.lathe(
      [x, y, z],
      [
        [0.13, 0],
        [0.125, 0.026],
        [0, 0.028],
      ],
      { m: 'wall', c, s: 'bat', seg: 14 },
    );
    out.rod([x + sin(a) * 0.11, y + 0.014, z + cos(a) * 0.11], [x + sin(a) * 0.27, y + 0.014, z + cos(a) * 0.27], 0.022, { m: 'wall', c: '#c9a06a', s: 'bat', seg: 6 }); // prettier-ignore
  }
  out.ball([0.62, y + 0.034, 8.0], 0.034, { m: 'wall', c: '#fdfbf4', s: 'pingball', seg: 10, rings: 7 });
});
const shoes = piece('lower shoes', [0, 0, 0], 0, (out) => {
  for (const [x, z, a, c, k] of [
    [-11.25, 14.75, 0.15, '#e8605a', 1],
    [-11.02, 14.8, -0.05, '#e8605a', 1],
    [-11.4, 15.35, 1.9, '#3f7fc0', 0.8],
    [-11.16, 15.47, 0.9, '#3f7fc0', 0.8],
  ]) {
    const q = [sin(a) * 0.07 * k, cos(a) * 0.07 * k];
    out.box([x, LOW + 0.015, z], [0.12 * k, 0.03, 0.29 * k], { m: 'wall', c: '#f4efe2', s: 'shoes', yaw: a });
    out.box([x - q[0] * 0.6, LOW + 0.075 * k, z - q[1] * 0.6], [0.11 * k, 0.09 * k, 0.17 * k], { m: 'wall', c, s: 'shoes', yaw: a }); // prettier-ignore
    out.box([x + q[0] * 1.2, LOW + 0.052 * k, z + q[1] * 1.2], [0.115 * k, 0.045 * k, 0.11 * k], { m: 'wall', c, s: 'shoes', yaw: a }); // prettier-ignore
  }
});
/** a hoop hung from the top bar of the swing, a hand's width from the swings: throw through it */
const hoop = piece('lower hula hoop', [-7.35, -0.55, 17.2], 24, (out) => {
  const n = 28,
    p = (i) => [sin((i / n) * 2 * PI) * 0.48, cos((i / n) * 2 * PI) * 0.48, 0];
  for (let i = 0; i < n; i++) out.rod(p(i), p(i + 1), 0.028, { m: 'wall', c: ['#e8447a', '#f4b41e', '#2fa6a8', '#7a4aa8'][(i >> 1) & 3], s: 'hula', seg: 7, open: 1 }); // prettier-ignore
  out.rod([0, 0.48, 0], [0, 1.53, 0], 0.008, { m: 'thin', c: '#e9dcc0', s: 'wire', seg: 4, open: 1 });
});
/** chalk on the slab, and the bucket it came from */
const chalk = piece('lower chalk', [0, PAD, 0], 0, (out) => {
  const y = 0.006,
    C5 = ['#f4f0e4', '#f6c9d4', '#c6e2f0', '#f8e6a0', '#cdeac0'],
    line = (pts, c, w = 0.03, lift = y) => {
      for (let i = 0; i + 1 < pts.length; i++) {
        const [a, b] = [pts[i], pts[i + 1]],
          l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
          u = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w];
        floorOn(out, [[a[0] + u[0], a[1] + u[1]], [b[0] + u[0], b[1] + u[1]], [b[0] - u[0], b[1] - u[1]], [a[0] - u[0], a[1] - u[1]]], c, lift + C5.indexOf(c) * 0.0016, { s: null }); // prettier-ignore
      }
    };
  // hopscotch: 1, 1, 2, 1, 2
  [
    [0, 0],
    [1, 0],
    [2, -0.29],
    [2, 0.29],
    [3, 0],
    [4, -0.29],
    [4, 0.29],
  ].forEach(([i, dz], k) => {
    const x = -9.2 + i * 0.56,
      z = 8.9 + dz;
    line([[x - 0.245, z - 0.245], [x + 0.245, z - 0.245], [x + 0.245, z + 0.245], [x - 0.245, z + 0.245], [x - 0.245, z - 0.245]], C5[k % 5]); // prettier-ignore
    for (let n = 0; n <= k; n++) line([[x - 0.12 + (n % 4) * 0.08, z - 0.08 + ((n / 4) | 0) * 0.16], [x - 0.12 + (n % 4) * 0.08, z + 0.04 + ((n / 4) | 0) * 0.16]], C5[(k + 2) % 5], 0.014); // prettier-ignore
  });
  const star = (x, z, r, c) => line(Array.from({ length: 6 }, (_, i) => [x + sin(i * 2.513) * r, z + cos(i * 2.513) * r]), c, 0.022, y + 0.002); // prettier-ignore
  [[-10.6, 7.5, 0.3, '#f8e6a0'], [-9.1, 6.3, 0.2, '#f6c9d4'], [-6.5, 6.4, 0.24, '#c6e2f0'], [-10.7, 8.6, 0.18, '#cdeac0'], [-6.6, 8.0, 0.22, '#f8e6a0']].forEach((s) => star(...s)); // prettier-ignore
  // a mushroom, drawn by somebody small
  const [mx, mz] = [-8.0, 7.0];
  line(Array.from({ length: 11 }, (_, i) => [mx + cos((i / 10) * PI) * 0.62, mz - sin((i / 10) * PI) * 0.52]), '#f6c9d4', 0.045); // prettier-ignore
  line(
    [
      [mx + 0.62, mz],
      [mx - 0.62, mz],
    ],
    '#f08a80',
    0.045,
  );
  line([[mx - 0.2, mz + 0.04], [mx - 0.26, mz + 0.58], [mx + 0.26, mz + 0.56], [mx + 0.2, mz + 0.04]], '#f4f0e4', 0.035); // prettier-ignore
  for (const [dx, dz, r] of [[-0.28, -0.18, 0.09], [0.08, -0.33, 0.11], [0.33, -0.13, 0.07]]) floorOn(out, Array.from({ length: 9 }, (_, i) => [mx + dx + cos(i * 0.698) * r, mz + dz + sin(i * 0.698) * r]), '#f4f0e4', y + 0.012, { s: null }); // prettier-ignore
  // the bucket, with sticks in it and two left out
  const [bx, bz] = [-6.7, 9.3];
  out.lathe([bx, 0, bz], [[0, 0.012], [0.14, 0], [0.19, 0.3], [0.172, 0.3], [0.13, 0.03], [0, 0.03]], { m: 'wall', c: '#f2a0b0', s: null, seg: 14 }); // prettier-ignore
  out.hard({ t: 'cup', c: out.P(bx, 0.15, bz), r: 0.175, h: 0.15 }, { s: 'chalkbucket' });
  C5.forEach((c, i) => out.rod([bx + sin(i * 1.3) * 0.07, 0.04, bz + cos(i * 1.3) * 0.07], [bx + sin(i * 1.3) * 0.13, 0.33, bz + cos(i * 1.3) * 0.13], 0.02, { m: 'wall', c, s: 'chalkbucket', seg: 6 })); // prettier-ignore
  for (const [x, z, a, c] of [[-7.05, 9.35, 0.4, '#c6e2f0'], [-6.6, 8.85, 2.0, '#f8e6a0']]) out.rod([x, 0.022, z], [x + sin(a) * 0.15, 0.022, z + cos(a) * 0.15], 0.02, { m: 'wall', c, s: 'chalkbucket', seg: 6 }); // prettier-ignore
  // bubble mixture and its wand
  out.lathe([-7.4, 0, 9.55], [[0.055, 0], [0.055, 0.15], [0.03, 0.18], [0.03, 0.21], [0, 0.215]], { m: 'wall', c: '#4fb0c8', s: 'wand', seg: 9 }); // prettier-ignore
});
/** stepped stone sandbox in the lower yard beside the ping-pong steps (replaces the old stone retaining wall; room for 4 kids) */
const sandbox = piece('lower sandbox', [0, 0, 0], 0, (out) => {
  const STONES = ['#9b8d7e', '#8c8075', '#a89987', '#7f766e', '#948678'],
    block = (x, y, z, w, h, d, i, yaw = 0) =>
      out.box([x, y + h / 2, z], [w, h, d], { m: 'wall', c: STONES[i % STONES.length], s: 'sandstone', yaw });
  // stepped stone back wall dropping from the ping-pong slab (y -1.42) down to the sand pit (y -2.14)
  for (let i = 0; i < 6; i++) {
    const z = 8.0 + i * 0.46;
    block(-5.92, -1.84, z, 0.46, 0.42, 0.44, i, ((i % 3) - 1) * 0.03);
    block(-5.5, -2.29, z, 0.44, 0.46, 0.44, i + 2, ((i % 2) - 0.5) * 0.04);
  }
  // flat seating stones bordering north, south, and east edges of the sandbox
  for (let i = 0; i < 4; i++) {
    const x = -5.22 + i * 0.36;
    block(x, -2.29, 7.86, 0.34, 0.36, 0.3, i + 1);
    block(x, -2.29, 10.56, 0.34, 0.36, 0.3, i + 3);
  }
  for (let i = 0; i < 6; i++) {
    const z = 8.05 + i * 0.46;
    block(-3.98, -2.29, z, 0.32, 0.34, 0.44, i + 4, ((i % 3) - 1) * 0.02);
  }
  // warm golden sand pit inside (x -5.32..-4.14, z 8.00..10.42), plus a gentle sand castle mound & tiny toys in a corner
  out.box([-4.73, -2.21, 9.21], [1.22, 0.16, 2.44], { m: 'wall', c: '#e3c68b', s: 'sandbox' });
  out.lathe(
    [-5.02, -2.13, 9.95],
    [
      [0.34, 0],
      [0.24, 0.07],
      [0.12, 0.11],
      [0, 0.12],
    ],
    { m: 'wall', c: '#ebd09a', s: 'sandbox', seg: 10 },
  );
  // little teal sand bucket & yellow plastic shovel tucked in the corner
  out.lathe(
    [-4.36, -2.13, 8.32],
    [
      [0, 0.01],
      [0.08, 0],
      [0.11, 0.18],
      [0.098, 0.18],
      [0.072, 0.02],
      [0, 0.02],
    ],
    { m: 'wall', c: '#38a6a8', s: 'sandbox', seg: 10 },
  );
  out.rod([-4.55, -2.11, 8.48], [-4.38, -2.07, 8.66], 0.014, { m: 'wall', c: '#f2c22e', s: null, seg: 5 });
  out.box([-4.6, -2.11, 8.43], [0.09, 0.02, 0.11], { m: 'wall', c: '#f2c22e', s: null, yaw: 0.78 });
});
/** basement exterior door beside the ping-pong table (sits cleanly inside the white doorframe at z 5.69) */
const basementDoor = piece('lower basement door', [2.4, -2.29, 5.69], 0, (out) => {
  const s = 'basementdoor';
  // door slab & threshold
  out.box([0, 1.385, 0], [1.26, 2.75, 0.05], { m: 'wall', c: '#edeae2', s });
  out.box([0, 0.025, 0.03], [1.3, 0.05, 0.09], { m: 'metal', c: '#6e6a66', s });
  // outer stiles & rails framing recessed lower panels and upper glass window
  for (const x of [-0.55, 0.55]) out.box([x, 1.385, 0.032], [0.16, 2.74, 0.02], { m: 'wall', c: '#f7f5ef', s });
  for (const [y, h] of [
    [0.16, 0.28],
    [1.22, 0.2],
    [2.64, 0.22],
  ])
    out.box([0, y, 0.032], [1.24, h, 0.02], { m: 'wall', c: '#f7f5ef', s });
  // recessed lower panels
  for (const x of [-0.24, 0.24]) out.box([x, 0.72, 0.022], [0.38, 0.72, 0.014], { m: 'wall', c: '#dedad0', s: null });
  // upper half-lite dark glass window + white grid mullions
  out.box([0, 1.92, 0.024], [0.92, 1.16, 0.012], { m: 'pane', c: '#293845', s });
  out.box([0, 1.92, 0.034], [0.035, 1.18, 0.016], { m: 'wall', c: '#f7f5ef', s: null });
  out.box([0, 1.92, 0.034], [0.94, 0.035, 0.016], { m: 'wall', c: '#f7f5ef', s: null });
  // brushed metal handle & deadbolt on the left stile (visible beside the folded ping-pong table)
  out.box([-0.5, 1.24, 0.058], [0.05, 0.16, 0.02], { m: 'metal', c: '#9fa4ac', s: null });
  out.ball([-0.5, 1.21, 0.088], 0.032, { m: 'metal', c: '#b8bdc4', s: null, seg: 7, rings: 5 });
});
/** 2-panel glass sliding patio door on the second-floor balcony wall (x 4.55..7.05, y 5.73..8.33, z 5.885) */
const balconyDoor = piece('balcony sliding door', [5.8, 5.73, 5.885], 0, (out) => {
  const s = 'balconydoor',
    W = 2.5,
    H = 2.6,
    trim = '#f4f3ee';
  // outer perimeter frame & bottom aluminum track
  out.box([0, H - 0.055, 0.04], [W + 0.16, 0.11, 0.1], { m: 'wall', c: trim, s });
  for (const x of [-W / 2 - 0.04, W / 2 + 0.04]) out.box([x, H / 2, 0.04], [0.1, H, 0.1], { m: 'wall', c: trim, s });
  out.box([0, 0.035, 0.05], [W + 0.14, 0.07, 0.12], { m: 'metal', c: '#969a9f', s });
  // two overlapping sliding sashes (left panel slightly forward, right panel recessed)
  for (const [cx, zOff] of [
    [-0.6, 0.045],
    [0.6, 0.015],
  ]) {
    out.box([cx, H / 2, zOff], [1.26, H - 0.14, 0.03], { m: 'pane', c: '#293a48', s });
    // sash perimeter white frame
    for (const dx of [-0.6, 0.6]) out.box([cx + dx, H / 2, zOff + 0.012], [0.075, H - 0.14, 0.036], { m: 'wall', c: trim, s: null }); // prettier-ignore
    for (const dy of [0.11, H - 0.11]) out.box([cx, dy, zOff + 0.012], [1.26, 0.085, 0.036], { m: 'wall', c: trim, s: null }); // prettier-ignore
    // diagonal sky-glint reflection across the glass
    out.poly(
      [
        [cx - 0.42, 0.55, zOff + 0.02],
        [cx - 0.18, 0.55, zOff + 0.02],
        [cx + 0.36, H - 0.35, zOff + 0.02],
        [cx + 0.12, H - 0.35, zOff + 0.02],
      ],
      { m: 'mark', c: '#7fa0b8', s: null },
    );
  }
  // vertical pull handle on the sliding left sash
  out.rod([-0.08, 1.06, 0.1], [-0.08, 1.32, 0.1], 0.015, { m: 'metal', c: '#cfd4dc', s: null, seg: 6 });
});
export const items = [fairy, cap, frill, ...stem, curtain, ropes, inside, board, toadstools, lamps, pong, shoes, hoop, chalk, sandbox, basementDoor, balconyDoor]; // prettier-ignore

/** bubbles: drawn only, they are nothing to a ball */
export const life = (L) => {
  const home = [-7.4, PAD + 0.3, 9.55];
  for (let i = 0; i < 14; i++) {
    const r = 0.03 + 0.045 * ((i * 0.37) % 1),
      g = L.put((out) => {
        out.ball([0, 0, 0], r, { m: 'pane', c: ['#cfeefa', '#f6d8ee', '#e2f6d8'][i % 3], s: null, seg: 9, rings: 6 }); // prettier-ignore
        out.ball([r * 0.4, r * 0.45, -r * 0.62], r * 0.16, { m: 'glow', c: '#ffffff', s: null, seg: 5, rings: 3 });
      }, home);
    let t = (i / 14) * 11;
    L.each((dt) => {
      t = (t + dt) % 11;
      g.position.set(home[0] + t * 0.22 + sin(t * 1.3 + i) * 0.3, home[1] + t * 0.19 + sin(t * 2.1 + i * 2) * 0.12, home[2] + t * (0.16 + 0.03 * (i % 4)) + cos(t + i * 3) * 0.3); // prettier-ignore
      g.scale.setScalar(Math.max(0.001, Math.min(1, t * 2, (11 - t) * 3)));
    });
  }
};
