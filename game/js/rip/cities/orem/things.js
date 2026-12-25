// What stands about in the hall: the pretzel stand, the photo booth, the cocoa cart, benches, palms, tables, and what hangs over it in winter.
import { HUE, tone, dice, beam, flat, rect, disc, lit, inside, goods, shelf, counter, pool, arc, steam, holdOn, floorOn } from '../kit/draw.js'; // prettier-ignore
import { awning } from '../kit/build.js';
import { face } from './hall.js';
import { spray } from './wild.js';
import { C } from './look.js';
import { BENCHES, CHAIRS } from './plan.js';
import { sign } from './signs.js';
import { ware } from './wares.js';
const { PI, cos, sin, max, min, round, abs } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o }),
  L = (out, pts, z, c) => lit.flat(out, pts, z, c);
/** a pretzel, as a bent rod: middle, size, turned by a */
export const twist = (out, x, y, z, k, c, o = {}) => {
  const P = [];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22,
      a = (t - 0.5) * 2 * PI * 0.86;
    // two loops that meet at the bottom, their ends cross and lie on the rim
    P.push([sin(a * 1.0) * (0.5 + 0.16 * cos(a * 2)) * k, (cos(a) * 0.4 + 0.02) * k]);
  }
  const E = [P[0], P.at(-1)],
    ends = [[E[0][0] * -0.55, 0.05 * k], [E[1][0] * -0.55, 0.05 * k]]; // prettier-ignore
  const L2 = [[-0.27 * k, 0.33 * k], ends[1], ...P, ends[0], [0.27 * k, 0.33 * k]],
    r = o.r || 0.085 * k;
  for (let i = 0; i < L2.length - 1; i++) {
    const w = i < 2 ? 0.05 * k : i > L2.length - 4 ? 0.02 * k : 0;
    out.rod([x + L2[i][0], y + L2[i][1], z + w], [x + L2[i + 1][0], y + L2[i + 1][1], z + w], r, { m: o.m || 'wall', c, s: null, seg: o.seg || 7 }); // prettier-ignore
  }
  if (o.salt !== 0) for (let i = 2; i < L2.length - 3; i += 2) for (const e of [-0.4, 0.3]) out.box([x + L2[i][0] + e * r, y + L2[i][1] + e * r * 0.6, z + r * 0.98], [r * 0.3, r * 0.3, r * 0.2], { m: 'thin', c: '#ffffff', s: null, roll: i }); // prettier-ignore
};
/** the pretzel stand. +z its front. Its roof carries a person, and from there one reaches the gallery */
export function pretzel(out, [w, h, d]) {
  const a = -w / 2,
    b = w / 2,
    z0 = -d / 2,
    z1 = d / 2,
    c = '#d9713f';
  // the counter goes round three sides
  out.span([a, 0, z1 - 0.5], [b, 0.96, z1], { m: 'wall', c, s: 'wood', skip: 'y' });
  for (const s of [-1, 1]) out.span([s > 0 ? b - 0.42 : a, 0, z0], [s > 0 ? b : a + 0.42, 0.96, z1 - 0.5], { m: 'wall', c: tone(c, -0.06), s: 'wood', skip: 'yZ' }); // prettier-ignore
  out.span([a - 0.05, 0.96, z1 - 0.55], [b + 0.05, 1.02, z1 + 0.06], W(C.cream));
  for (const s of [-1, 1]) out.span([s > 0 ? b - 0.45 : a - 0.05, 0.96, z0], [s > 0 ? b + 0.05 : a + 0.45, 1.02, z1 - 0.55], W(C.cream)); // prettier-ignore
  for (let i = 0; i < 7; i++) flat(out, rect(a + 0.06 + (i * w) / 7, 0.14, a - 0.06 + ((i + 1) * w) / 7, 0.84), z1 + 0.006, i % 2 ? C.butter : tone(c, 0.3)); // prettier-ignore
  // posts, the roof, the name
  for (const x of [a + 0.08, b - 0.08]) for (const z of [z0 + 0.08, z1 - 0.08]) out.box([x, 1.65, z], [0.1, 1.3, 0.1], { m: 'wall', c: C.cream, s: 'wood', d: 1 }); // prettier-ignore
  out.span([a - 0.12, 2.2, z0 - 0.02], [b + 0.12, h, z1 + 0.12], {
    m: 'wall',
    c: '#c2502f',
    cap: '#e8a060',
    s: 'wood',
  });
  beam(out, [a - 0.14, h - 0.05, z0 - 0.04], [b + 0.14, h + 0.02, z1 + 0.14], C.butter, { skip: 'Y' });
  holdOn(out, a, b, h, z1 + 0.13);
  for (const s of [-1, 1])
    out.in(s * (b + 0.13), 0, 0, (s * PI) / 2, (q) => holdOn(q, -d / 2 + 0.1, d / 2 - 0.1, h, 0));
  sign(out, 'pretzel', 0, 1.99, z1 + 0.0, 2.2, { board: '#8f3a2f', t: 0.05, edge: 0.07 });
  // the big one on the roof turns: it is in life.js. Here the small ones, on hooks in a warm glass box
  lit.box(out, [-0.55, 1.02, z1 - 0.3], [1.1, 0.7, 0.34], '#ffd890', { flat: 1 });
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) twist(out, -0.95 + i * 0.27, 1.2 + j * 0.3, z1 - 0.09, 0.2, ['#c9743a', '#b9602f'][(i + j) % 2], { m: 'glow', seg: 5, salt: 0 }); // prettier-ignore
  out.poly([[-1.12, 1.02, z1 - 0.05], [0.02, 1.02, z1 - 0.05], [0.02, 1.74, z1 - 0.05], [-1.12, 1.74, z1 - 0.05]], { m: 'pane', c: '#fff1d6', s: null }); // prettier-ignore
  // cups of cinnamon and sugar, one has a spoon in it, one has spilled
  for (const [x, k] of [[0.35, '#ffffff'], [0.6, '#c9834a'], [0.85, '#ffe6a0']]) out.lathe([x, 1.02, z1 - 0.22], [[0.05, 0], [0.07, 0.1], [0.06, 0.1, k], [0, 0.12]], W(HUE.cobalt, { seg: 10 })); // prettier-ignore
  pool(out, 0, 0.022, z1 + 0.6, 1.7, 0.7, { c: '#ffd890', a: 0.34 });
}
/** the photo booth: a stool, a curtain, and four pictures that come out at the side */
export function booth(out, [w, h, d]) {
  const a = -w / 2,
    b = w / 2,
    z = d / 2,
    c = '#2f9d8f';
  out.span([a, 0, -z], [b, h, z - 0.55], { m: 'wall', c: tone(c, -0.08), cap: tone(c, 0.2), s: 'wood', skip: 'y' });
  out.span([a, 0, z - 0.55], [a + 0.75, h - 0.32, z], { m: 'wall', c, s: 'wood', skip: 'yYz' });
  out.span([b - 0.08, 0, z - 0.55], [b, h - 0.32, z], { m: 'wall', c, s: 'wood', skip: 'yYz' });
  out.span([a, h - 0.32, z - 0.55], [b, h, z + 0.03], { m: 'wall', c: C.butter, cap: C.cream, s: 'wood', skip: 'z' });
  holdOn(out, a + 0.05, b - 0.05, h, z + 0.04);
  sign(out, 'booth', 0, h - 0.16, z + 0.04, 1.35);
  // inside: warm, a stool
  L(out, rect(a + 0.75, 0.02, b - 0.08, h - 0.32), z - 0.545, '#ffdfa8');
  out.drum([0.32, 0.42, z - 0.33], 0.15, 0.06, W(HUE.red, { seg: 12 }));
  out.rod([0.32, 0, z - 0.33], [0.32, 0.42, z - 0.33], 0.03, W(C.lilac));
  // its sides: stripes, and one very large picture of a sheep who was quick enough
  for (const s of [-1, 1])
    out.in((s * w) / 2, 0, 0, (s * PI) / 2, (q) => {
      for (const u of [-0.42, -0.14, 0.14, 0.42])
        flat(q, rect(u - 0.07, 0.02, u + 0.07, h - 0.34), 0.006, tone(c, -0.16));
      flat(q, rect(-0.4, 0.62, 0.4, 1.62), 0.01, '#fff8ea'), flat(q, rect(-0.33, 0.78, 0.33, 1.55), 0.014, s > 0 ? HUE.coral : HUE.sky); // prettier-ignore
      ware(q, s > 0 ? 'sheep' : 'bear', 0, 0.8, 0.018, { k: 1.75, seed: 3, c: '#c98a5a' });
    });
  // strips of four on its front
  for (const [i, x] of [a + 0.16, a + 0.39, a + 0.62].entries()) {
    flat(out, rect(x - 0.075, 0.72, x + 0.075, 1.5), z + 0.006, '#fff8ea');
    for (let j = 0; j < 4; j++) {
      const y = 0.76 + j * 0.185,
        s = ['#dea87c', '#f3cba8', '#a86f4c', '#ecbd94'][(i + j * 2) % 4];
      flat(out, rect(x - 0.058, y, x + 0.058, y + 0.155), z + 0.009, [HUE.sky, HUE.coral, C.butter, HUE.lilac][(i * 2 + j) % 4]); // prettier-ignore
      flat(out, disc(x + (j % 2 ? 0.012 : -0.01), y + 0.075, 0.036, 9), z + 0.012, s);
      flat(out, arc(x + (j % 2 ? 0.012 : -0.01), y + 0.082, 0.04, 0, PI, 7, 0.04), z + 0.014, ['#4a2747', '#8a4f3e', '#2b2458', '#f0a050'][(i + j) % 4]); // prettier-ignore
    }
  }
}
/** the cocoa cart: a striped roof, two big jugs, marshmallows. Its roof carries a person */
export function cocoa(out, [w, h, d]) {
  const a = -w / 2,
    b = w / 2,
    z = d / 2;
  out.span([a, 0.3, -z], [b, 0.98, z], { m: 'wall', c: '#7a3f4f', cap: C.cream, s: 'wood' });
  out.hardBox([0, 0.2, 0], [w, 0.4, d], { s: 'wood' });
  for (const s of [-1, 1]) {
    const x = s * (b - 0.38);
    out.lathe([x, 0.38, z + 0.03], [[0.36, 0], [0.36, 0.06], [0.28, 0.07], [0, 0.07]], W(C.honey, { seg: 18, tilt: [0, PI / 2, 0] })); // prettier-ignore
    for (let i = 0; i < 6; i++) out.box([x + cos((i * PI) / 3) * 0.15, 0.38 + sin((i * PI) / 3) * 0.15, z + 0.11], [0.3, 0.035, 0.02], W(C.cream, { roll: (i * PI) / 3 })); // prettier-ignore
  }
  flat(out, rect(-0.62, 0.45, 0.62, 0.86), z + 0.006, C.butter);
  sign(out, 'cocoa', 0, 0.655, z + 0.012, 1.16);
  for (const x of [a + 0.06, b - 0.06]) for (const q of [-z + 0.06, z - 0.06]) out.rod([x, 0.98, q], [x, 2.05, q], 0.028, W(C.cream, { seg: 6 })); // prettier-ignore
  // stripes over it
  const n = 9;
  for (let i = 0; i < n; i++) {
    const x0 = a - 0.12 + ((w + 0.24) * i) / n,
      x1 = a - 0.12 + ((w + 0.24) * (i + 1)) / n,
      c = i % 2 ? C.cream : '#e8447a';
    for (const s of [1, -1]) {
      const p = [
        [x0, 2.05, s * (z + 0.2)],
        [x1, 2.05, s * (z + 0.2)],
        [x1, h, 0],
        [x0, h, 0],
      ];
      out.poly(s > 0 ? p : p.reverse(), W(c, { two: 1, back: tone(c, -0.15) }));
      const v = [[x0, 1.93, s * (z + 0.2)], [x1, 1.93, s * (z + 0.2)], [x1, 2.05, s * (z + 0.2)], [x0, 2.05, s * (z + 0.2)]]; // prettier-ignore
      out.poly(s > 0 ? v : v.reverse(), { m: 'thin', c: tone(c, -0.08), s: null, two: 1 });
    }
  }
  out.hardBox([0, (2.05 + h) / 2, 0], [w + 0.2, h - 2.05, d + 0.2], { s: 'cloth' });
  holdOn(out, a, b, h, z + 0.11);
  // jugs, cups, marshmallows
  for (const x of [-0.65, -0.15]) {
    out.lathe([x, 0.98, -0.1], [[0.17, 0], [0.19, 0.34], [0.15, 0.42], [0.15, 0.46, '#8b86a8'], [0.03, 0.52, '#8b86a8'], [0, 0.55]], { m: 'metal', c: '#c9c3ea', s: null, seg: 14 }); // prettier-ignore
    out.rod([x, 1.08, 0.07], [x, 1.08, 0.17], 0.018, W(HUE.red));
    steam(out, x, 1.5, -0.1, 0.14, 0.7);
  }
  for (let i = 0; i < 5; i++) out.lathe([0.28 + (i % 3) * 0.13, 0.98 + (i > 2 ? 0.1 : 0), 0.22 - (i > 2 ? 0 : 0)], [[0.035, 0], [0.05, 0.1], [0.04, 0.1, '#5e2f3a'], [0, 0.1]], W([HUE.cobalt, C.butter, HUE.pink][i % 3], { seg: 9 })); // prettier-ignore
  out.lathe(
    [0.82, 0.98, -0.12],
    [
      [0.14, 0],
      [0.15, 0.24],
      [0.13, 0.24, '#ffffff'],
      [0, 0.3],
    ],
    { m: 'glow', c: '#dff0f8', s: null, seg: 12 },
  );
  for (let i = 0; i < 9; i++) out.ball([0.82 + cos(i * 2.4) * 0.08, 1.24 + (i % 3) * 0.02, -0.12 + sin(i * 2.4) * 0.08], 0.035, W(i % 3 ? '#fffaf4' : '#ffd0d8', { seg: 6, rings: 4 })); // prettier-ignore
  pool(out, 0, 0.022, z + 0.5, 1.4, 0.7, { c: '#ffd890', a: 0.3 });
}
/** a wide armchair of leather, one can sink into it. +z its front */
const armchair = (out, c = C.leather) => {
  const d = tone(c, -0.2),
    l = tone(c, 0.2);
  for (const s of [-1, 1]) {
    out.span([s * 0.36 - 0.12, 0.08, -0.38], [s * 0.36 + 0.12, 0.6, 0.36], W(c, { skip: 'y' }));
    out.rod([s * 0.36, 0.6, -0.392], [s * 0.36, 0.6, 0.38], 0.14, W(l, { seg: 8 }));
  }
  out.span([-0.25, 0.08, -0.3], [0.25, 0.3, 0.34], W(d, { skip: 'yxX' }));
  out.span([-0.25, 0.3, -0.24], [0.25, 0.44, 0.38], W(l, { skip: 'yxX' }));
  face(
    out,
    [
      [-0.42, 0.3, -0.22],
      [0.42, 0.3, -0.22],
      [0.4, 0.98, -0.36],
      [-0.4, 0.98, -0.36],
    ],
    [0, 0.6, 9],
    c,
  );
  face(
    out,
    [
      [-0.42, 0.08, -0.5],
      [0.42, 0.08, -0.5],
      [0.4, 0.98, -0.56],
      [-0.4, 0.98, -0.56],
    ],
    [0, 0.6, -9],
    d,
  );
  for (const s of [-1, 1]) face(out, [[s * 0.42, 0.3, -0.22], [s * 0.42, 0.08, -0.5], [s * 0.4, 0.98, -0.56], [s * 0.4, 0.98, -0.36]], [s * 9, 0.6, -0.4], d); // prettier-ignore
  out.rod([-0.42, 0.97, -0.46], [0.42, 0.97, -0.46], 0.11, W(l, { seg: 8 }));
  for (const x of [-0.42, 0.42]) for (const z of [-0.44, 0.3]) out.box([x, 0.04, z], [0.07, 0.08, 0.07], W(C.plate));
  out.hardBox([0, 0.22, 0], [0.96, 0.44, 0.8], { s: 'cloth' });
  out.hardBox([0, 0.7, -0.44], [0.9, 0.6, 0.2], { s: 'cloth' });
  for (const s of [-1, 1]) out.hardBox([s * 0.36, 0.56, 0], [0.24, 0.3, 0.74], { s: 'cloth' });
};
/** a bench of dark wood with a green cushion */
const settle = (out, w = 1.7) => {
  const c = '#a85c40',
    B = (a, b, k = c) => out.span(a, b, W(k));
  B([-w / 2, 0.3, -0.26], [w / 2, 0.36, 0.26]);
  B([-w / 2 + 0.07, 0.36, -0.22], [w / 2 - 0.07, 0.45, 0.25], '#5f9a6a');
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.055);
    for (const z of [-0.24, 0.24])
      out.span([x - 0.04, 0, z - 0.03], [x + 0.04, z < 0 ? 0.92 : 0.62, z + 0.04], W(tone(c, -0.12), { skip: 'y' }));
    B([x - 0.06, 0.6, -0.29], [x + 0.06, 0.66, 0.3], tone(c, 0.12));
  }
  for (const y of [0.5, 0.82]) B([-w / 2, y, -0.28], [w / 2, y + 0.07, -0.23]);
  for (let i = 0; i < 9; i++) { const x = -w / 2 + 0.16 + (i * (w - 0.32)) / 8; out.poly([[x - 0.03, 0.57, -0.25], [x + 0.03, 0.57, -0.25], [x + 0.03, 0.82, -0.25], [x - 0.03, 0.82, -0.25]], W(tone(c, -0.06), { two: 1 })); } // prettier-ignore
  out.hardBox([0, 0.22, 0], [w, 0.44, 0.54], { s: 'wood' });
  out.hardBox([0, 0.68, -0.26], [w, 0.46, 0.08], { s: 'wood', d: 1 });
};
export function benches(out) {
  for (const { x, z, yaw } of CHAIRS) out.in(x, 0, z, yaw, (q) => armchair(q));
  for (const { x, z, yaw } of BENCHES) out.in(x, 0, z, yaw, (q) => settle(q));
}
/** a dark tub with ribs, as they stand all over this mall. -> the height of its earth */
const tub = (out, r = 0.5, h = 0.72) => {
  const n = 14,
    P = (i, k, y) => [cos((i / n) * 2 * PI) * k, y, sin((i / n) * 2 * PI) * k];
  for (let i = 0; i < n; i++) {
    const m = P(i + 0.5, 9, 0.3);
    face(
      out,
      [P(i, r * 0.8, 0), P(i + 1, r * 0.8, 0), P(i + 1, r, h - 0.1), P(i, r, h - 0.1)],
      m,
      i % 2 ? '#4a3f70' : '#5f5288',
    );
    face(
      out,
      [P(i, r * 1.07, h - 0.1), P(i + 1, r * 1.07, h - 0.1), P(i + 1, r * 1.07, h), P(i, r * 1.07, h)],
      m,
      '#6d5f98',
    );
    face(
      out,
      [P(i, r * 1.07, h), P(i + 1, r * 1.07, h), P(i + 1, r * 0.92, h), P(i, r * 0.92, h)],
      [0, 99, 0],
      '#7d6ea8',
    );
    face(out, [[0, h - 0.05, 0], P(i, r * 0.93, h - 0.05), P(i + 1, r * 0.93, h - 0.05)], [0, 99, 0], '#6a4152');
  }
  out.hard({ t: 'cyl', c: out.P(0, h / 2, 0), r: r * 1.03, h: h / 2 }, { s: 'metal' });
  return h - 0.05;
};
/** a tree under the roof: four thin stems, long leaves on hanging twigs, one sees through it. k 1: nearly four metres */
export function fig(out, k = 1) {
  const y = tub(out, 0.62, 0.8),
    r = dice(k * 97 + 5),
    turn = r() * 6;
  for (let t = 0; t < 4; t++) {
    const a = turn + t * 1.62,
      P = [
        [cos(a) * 0.13, y - 0.05, sin(a) * 0.13],
        [cos(a + 0.4) * 0.2 * k, 1.75 * k, sin(a + 0.4) * 0.2 * k],
        [cos(a + 0.2) * 0.5 * k, (2.75 + (t % 2) * 0.35) * k, sin(a + 0.2) * 0.5 * k],
      ];
    out.rod(P[0], P[1], 0.05, W('#9a7a62', { r2: 0.038, seg: 5 }));
    out.rod(P[1], P[2], 0.038, W('#a98a70', { r2: 0.018, seg: 5 }));
    for (let j = 0; j < 5; j++) {
      const f = 0.1 + j * 0.22,
        p = P[1].map((v, i) => v + (P[2][i] - v) * f),
        b = a + (j % 2 ? 1 : -1) * (0.35 + j * 0.28),
        l = (1.0 - 0.09 * j) * k;
      spray(out, p, [p[0] + cos(b) * l, p[1] + (0.16 + j * 0.13) * k, p[2] + sin(b) * l], 9, 0.44 * k, ['#6f9f5c', '#4f8a5a', '#94b86a', '#3f7658'], r); // prettier-ignore
    }
  }
  // something low round its foot
  blades(out, y, 7, 0.4, ['#4f8a5a', '#94b86a'], r, 0.3);
}
/** broad leaves that rise and hang over: n of them, l long, from a ring q wide */
export const blades = (out, y, n, l0, cols, r, q = 0.04) => {
  for (let j = 0; j < n; j++) {
    const a = j * 2.4,
      l = l0 * r.in(0.72, 1.25),
      h = l0 * 1.3 - (j % 5) * l0 * 0.2,
      w = 0.15 * l0,
      P = (u, v, s) => [cos(a) * (q + u) - sin(a) * s, y + v, sin(a) * (q + u) + cos(a) * s],
      e = [cos(a) * 3, 9, sin(a) * 3];
    for (const s of [-1, 1]) {
      const c = tone(cols[j % cols.length], s > 0 ? 0.1 : -0.12);
      face(out, [P(0, 0, 0), P(l * 0.55, h, s * w), P(l * 0.55, h + 0.05, 0)], e, c, { two: 1 });
      face(out, [P(l * 0.55, h + 0.05, 0), P(l * 0.55, h, s * w), P(l, h * 0.72, 0)], e, c, { two: 1 });
    }
  }
};
/** a low tub: broad leaves that hang over */
export function fern(out, i) {
  blades(out, tub(out, 0.44, 0.58), 15, 0.58, [['#4f9a62', '#8fb864'], ['#3f8262', '#6fa86a'], ['#6f9f55', '#a8c46f']][i % 3], dice(i + 11)); // prettier-ignore
}
/** stars of paper in the halls: it is January, and nobody has the heart to take them down. x, y, z, size */
export function winter(out) {
  for (const [x, y, z, k, c] of [
    [-1.5, 4.5, 11.0, 0.42, '#ffffff'],
    [1.3, 4.75, 12.4, 0.34, '#ffe08a'],
    [0.2, 4.4, 14.2, 0.46, '#ffffff'],
    [-1.2, 4.6, -10.6, 0.36, '#ffe08a'],
    [1.4, 4.4, -11.8, 0.42, '#ffffff'],
    [-0.3, 4.7, -13.4, 0.34, '#ffffff'],
  ]) {
    // prettier-ignore
    out.rod([x, y + k, z], [x, 5.9, z], 0.008, { m: 'thin', c: C.plate, s: null, seg: 3, open: 1 });
    const n = 5,
      p = (i) => { const a = PI / 2 + (i * PI) / n, q = i % 2 ? k * 0.42 : k; return [x + cos(a) * q, y + sin(a) * q, z]; }; // prettier-ignore
    // folded: every ray has a light and a darker half, on both sides
    for (let i = 0; i < 2 * n; i++) for (const s of [-1, 1]) face(out, [[x, y, z + s * k * 0.2], p(i), p(i + 1)], [x, y, z + s * 9], i % 2 ? c : tone(c, -0.14)); // prettier-ignore
  }
}
export { dice, inside, goods, shelf, counter, awning, floorOn, max, min, round, abs };
