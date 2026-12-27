// The patio: the dance floor in the middle (FREE.patio stays empty), the DJ in the corner by the house steps, the dessert table along the lawn side,
// the long dinner table under the parasol towards the stone steps, and the things that hang and lean around them. The pergola, its strings of bulbs,
// the clock and the iron trellis belong to the house.
import { bouquet, clothTable, dice, flower, piece, seats, sin, cos } from '../kit/index.js';
const { PI, sqrt } = Math;
const W = (c, s) => ({ m: 'wall', c, s }),
  IRON = '#2f2a33',
  /** a drum from y up, solid unless s is null */
  drum = (out, [x, y, z], r, h, c, s, o = {}) => out.lathe([x, y, z], [[0, 0], [r, 0], [r, h], [0, h]], { ...W(c, s), seg: 12, ...o }); // prettier-ignore

// ---------- the dessert table: three folding tables in a row on the lawn side of the slab, with a gap where one walks through. Seen from the lawn:
// local +x goes to -z (right), local +z to +x (towards the lawn)
const TOP = 0.985;
/** a white plate or tray */
const plate = (out, x, z, w, d, s) => out.box([x, TOP + 0.012, z], [w, 0.022, d], W('#f7f4ee', s));
/** a footed glass stand, its plate at TOP + h */
const stand = (out, x, z, r, h, s = 'cakestand') => {
  out.lathe([x, TOP, z], [[0, 0], [r * 0.55, 0], [0.05, 0.03], [0.035, h - 0.03], [r, h - 0.012], [r, h], [0, h]], { m: 'pane', c: '#cfe6df', s, seg: 14 }); // prettier-ignore
};
/** marshmallow brownies in a heap */
const brownies = (out, x, y, z, seed) => {
  const r = dice(seed);
  out.lathe(
    [x, y, z],
    [
      [0, 0],
      [0.19, 0],
      [0.13, 0.06],
      [0, 0.1],
    ],
    { ...W('#5a3524', 'brownies'), seg: 9 },
  );
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28,
      q = r() * 0.16,
      w = i % 3 ? 0.055 : 0.028;
    out.box([x + cos(a) * q, y + 0.11 - q * 0.45 + r() * 0.02, z + sin(a) * q], [w, w * 0.75, w], { ...W(i % 3 ? '#6b3f29' : '#fdf6e8', null), yaw: a }); // prettier-ignore
  }
};
const table = (id, zc, w, pattern, seed, draw, o = {}) =>
  piece('patio dessert ' + id, [16.4, 0, zc], 90, (out) => {
    clothTable(out, [w, 0.9, 0.98], pattern, {
      drop: 0.72,
      seed,
      tint: pattern === 'block pink' ? '#ffdccf' : '#ffffff',
      ...o,
    });
    draw(out);
  });
const sweets = table(
  'one',
  9.05,
  2.3,
  'block pink',
  3,
  (out) => {
    // plates, spoons in a jar (a ball fits in it), bright yellow sweets, brownies on a white stand
    for (let i = 0; i < 9; i++) drum(out, [-0.92, TOP + i * 0.016, -0.1], 0.17, 0.011, i % 2 ? '#efe9da' : '#fbf8f0', 'plates'); // prettier-ignore
    const jx = -0.55,
      jz = 0.22;
    out.lathe([jx, TOP, jz], [[0, 0.004], [0.105, 0.004], [0.11, 0.19], [0.098, 0.19], [0.094, 0.012]], { ...W('#f2eee4', null), seg: 14 }); // prettier-ignore
    out.hard({ t: 'cup', c: out.P(jx, TOP + 0.095, jz), r: 0.105, h: 0.095 }, { s: 'spoons' });
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05,
        e = [jx + cos(a) * 0.15, TOP + 0.3, jz + sin(a) * 0.15];
      out.rod([jx + cos(a) * 0.06, TOP + 0.02, jz + sin(a) * 0.06], e, 0.007, { m: 'metal', c: '#cfd2da', s: null, seg: 4 }); // prettier-ignore
      out.ball(e, 0.024, { m: 'metal', c: '#dfe2ea', s: null, seg: 6, rings: 4 });
    }
    drum(out, [0.12, TOP, 0.04], 0.24, 0.025, '#fbf8f0', 'sweets');
    out.lathe(
      [0.12, TOP + 0.025, 0.04],
      [
        [0.2, 0],
        [0.14, 0.05],
        [0, 0.085],
      ],
      { ...W('#e8b50e', 'sweets'), seg: 10 },
    );
    for (let i = 0; i < 19; i++) {
      const a = i * 2.4,
        q = 0.04 * sqrt(i);
      out.ball([0.12 + cos(a) * q, TOP + 0.11 - q * 0.3, 0.04 + sin(a) * q], 0.043, { ...W(i % 4 ? '#f7c71c' : '#ffd83a', null), seg: 7, rings: 5 }); // prettier-ignore
    }
    stand(out, 0.75, -0.05, 0.23, 0.13, 'brownies');
    brownies(out, 0.75, TOP + 0.13, -0.05, 4);
  },
  { runner: ['sari stripe', 0.6] },
);
const cakes = table('two', 12.4, 2.0, 'sari stripe', 2, (out) => {
  // the white cake with its red edge on a glass stand: the edge is a rim that keeps a ball, so one can land in the cake
  const x = 0.35,
    y = TOP + 0.15;
  stand(out, x, 0.08, 0.29, 0.15);
  drum(out, [x, y, 0.08], 0.215, 0.12, '#fffaf0', 'whitecake', { seg: 16 });
  out.lathe(
    [x, y, 0.08],
    [
      [0.224, 0],
      [0.224, 0.03],
    ],
    { ...W('#c8202c', null), seg: 16 },
  );
  out.lathe([x, y + 0.115, 0.08], [[0.22, 0], [0.218, 0.052], [0.198, 0.052], [0.196, 0.005]], { ...W('#d22634', null), seg: 16 }); // prettier-ignore
  out.hard({ t: 'cup', c: out.P(x, y + 0.146, 0.08), r: 0.207, h: 0.026, wall: 0.012 }, { s: 'whitecake' });
  // the ladyfinger cake
  plate(out, -0.42, 0.05, 0.62, 0.42, 'ladyfinger');
  out.box([-0.42, TOP + 0.075, 0.05], [0.5, 0.1, 0.3], W('#8a5a34', 'ladyfinger'));
  for (let i = 0; i < 10; i++)
    for (const q of [-1, 1]) drum(out, [-0.645 + i * 0.05, TOP + 0.023, 0.05 + q * 0.16], 0.026, 0.12, '#f3dfb4', null, { seg: 6 }); // prettier-ignore
  for (let i = 0; i < 8; i++) out.box([-0.6 + i * 0.052, TOP + 0.133, 0.05 + ((i % 2) - 0.5) * 0.08], [0.03, 0.022, 0.1], W('#6a3d22', null)); // prettier-ignore
  for (const [bx, bz, s] of [[-0.85, -0.22, 8], [-0.1, -0.24, 9], [0.82, -0.2, 10]]) bouquet(out, [bx, TOP, bz], { seed: s, h: 0.34 }); // prettier-ignore
});
const green = table(
  'three',
  15.1,
  2.2,
  'block pink',
  6,
  (out) => {
    // the green marzipan cake with raspberries
    plate(out, -0.3, 0.05, 0.72, 0.48, 'greencake');
    out.box([-0.3, TOP + 0.075, 0.05], [0.6, 0.105, 0.36], W('#cbdd9c', 'greencake'));
    for (let i = 0; i < 13; i++)
    for (const q of [-1, 1]) out.ball([-0.585 + i * 0.0475, TOP + 0.04, 0.05 + q * 0.183], 0.022, { ...W('#f6ecc8', null), seg: 6, rings: 4 }); // prettier-ignore
    for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++) out.ball([-0.52 + i * 0.11 + (j % 2) * 0.03, TOP + 0.145, -0.06 + j * 0.11], 0.028, { ...W('#c51f48', null), seg: 6, rings: 4 }); // prettier-ignore
    plate(out, 0.45, 0.1, 0.5, 0.38, 'brownies');
    brownies(out, 0.45, TOP + 0.023, 0.1, 12);
    for (const [bx, bz, s] of [[0.9, -0.15, 1], [0.15, -0.25, 3], [-0.85, -0.1, 5], [0.78, 0.22, 7]]) bouquet(out, [bx, TOP, bz], { seed: s, h: 0.34 }); // prettier-ignore
  },
  { runner: ['sari stripe', 0.6] },
);

// ---------- the DJ, by the house steps, looking at the dance floor. Local +z is towards the floor, local +x is the DJ's left
const DJ = [8.9, 10.4];
const dj = piece('patio dj table', [DJ[0], 0, DJ[1]], 90, (out) => {
  const s = 'djtable';
  out.box([0, 0.985, 0], [2.0, 0.05, 0.86], W('#f4f1ea', s));
  // a coral abstract print on the white top
  for (const [x, z, a, b, t] of [[-0.82, 0.2, 0.17, 0.2, 0.5], [-0.25, -0.22, 0.3, 0.17, 1.9], [0.3, 0.25, 0.22, 0.14, 2.6], [0.86, -0.1, 0.13, 0.3, 4]]) // prettier-ignore
    out.poly(Array.from({ length: 9 }, (_, i) => [x + cos((-i / 9) * 6.283 + t) * a * (1 + 0.25 * sin(i * 2.3)), 1.012, z + sin((-i / 9) * 6.283 + t) * b * (1 + 0.2 * cos(i * 1.7))]), { m: 'mark', c: '#f27a5e', s: null }); // prettier-ignore
  for (const x of [-0.92, 0.92]) for (const z of [-0.36, 0.36]) out.rod([x, 0, z], [x, 0.97, z], 0.025, { m: 'metal', c: '#8e8a96', s }); // prettier-ignore
  // the mixer, on the DJ's left
  out.box([0.58, 1.05, -0.02], [0.56, 0.09, 0.46], W('#26242c', 'mixer'));
  for (let i = 0; i < 6; i++) {
    const x = 0.36 + i * 0.088;
    for (let j = 0; j < 3; j++) drum(out, [x, 1.095, 0.16 - j * 0.085], 0.019, 0.03, j ? '#d8d6de' : '#e8552f', null, { seg: 6 }); // prettier-ignore
    out.box([x, 1.099, -0.14], [0.012, 0.006, 0.13], W('#8e8a96', null));
    out.box([x, 1.11, -0.14 + 0.04 * sin(i * 2.1)], [0.035, 0.022, 0.022], W('#f4f1ea', null));
  }
  // the little controller with one platter, on the right
  out.box([-0.55, 1.045, -0.03], [0.66, 0.075, 0.42], W('#1c1a20', 'controller'));
  drum(out, [-0.67, 1.082, -0.04], 0.145, 0.025, '#b9b7c2', 'platter', { seg: 18 });
  drum(out, [-0.67, 1.107, -0.04], 0.1, 0.006, '#2a2830', null, { seg: 18 });
  for (let i = 0; i < 8; i++) out.box([-0.43 + (i % 2) * 0.09, 1.09, 0.1 - (i >> 1) * 0.08], [0.06, 0.014, 0.05], W(['#e8a63a', '#4fd0c0', '#e0568a', '#d8d6de'][i % 4], null)); // prettier-ignore
  // the laptop, its screen to the DJ
  out.box([0.0, 1.022, 0.02], [0.46, 0.022, 0.3], W('#b8b6c0', 'laptop'));
  out.box([0.0, 1.17, 0.21], [0.46, 0.3, 0.018], { ...W('#8a8894', 'laptop'), pitch: 0.2 });
  out.poly([[0.2, 1.05, 0.172], [-0.2, 1.05, 0.172], [-0.2, 1.29, 0.22], [0.2, 1.29, 0.22]], { m: 'glow', c: '#8fc8e8', s: null }); // prettier-ignore
  // the tangle of cables, and down to the floor
  const cable = (P, c = '#141218', r = 0.011) => { for (let i = 1; i < P.length; i++) out.rod(P[i - 1], P[i], r, { m: 'thin', c, s: null, seg: 3, open: 1 }); }; // prettier-ignore
  for (let k = 0; k < 3; k++) cable(Array.from({ length: 11 }, (_, i) => [0.56 + cos(i * 0.7 + k) * (0.11 + 0.02 * k), 1.11 + k * 0.012 + 0.008 * sin(i), 0.1 + sin(i * 0.7 + k) * (0.09 + 0.012 * k)])); // prettier-ignore
  cable([[0.3, 1.02, 0.1], [0.15, 1.02, 0.32], [-0.35, 1.02, 0.34], [-0.55, 1.03, 0.18]]); // prettier-ignore
  cable([
    [0.75, 1.03, 0.22],
    [0.9, 1.0, 0.44],
    [0.86, 0.4, 0.46],
    [0.7, 0.02, 0.5],
    [0.2, 0.02, 0.62],
  ]);
  cable([
    [-0.8, 1.03, 0.18],
    [-0.95, 1.0, 0.44],
    [-0.9, 0.3, 0.46],
    [-1.25, 0.02, 0.3],
    [-1.6, 0.02, 0.15],
  ]);
  // the orange cable to the amp
  cable([[0.95, 1.0, -0.3], [1.05, 0.35, -0.45], [1.15, 0.03, -0.55], [1.5, 0.03, -0.9], [1.45, 0.03, -1.35], [1.75, 0.03, -1.5]], '#f2761f', 0.016); // prettier-ignore
});
/** the black speaker on the floor. Its cones move: see life */
const BOOM = [9.55, 8.85];
const speaker = piece('patio speaker', [BOOM[0], 0, BOOM[1]], 90, (out) => {
  const s = 'speaker';
  out.box([0, 0.6, 0], [0.58, 1.16, 0.46], W('#1b191f', s));
  out.box([0, 0.02, 0], [0.62, 0.04, 0.5], W('#111015', s));
  out.box([0, 0.6, 0.236], [0.5, 1.06, 0.012], W('#2c2a33', null));
  out.box([0, 1.195, 0], [0.22, 0.03, 0.09], W('#3a3842', s));
  out.box([0, 0.13, 0.245], [0.16, 0.035, 0.008], W('#cfd2da', null));
});
const corner = piece('patio dj corner', [0, 0, 0], 0, (out) => {
  // the amp
  out.box([7.35, 0.33, 12.0], [0.5, 0.66, 0.85], W('#1f1d24', 'amp'));
  out.box([7.605, 0.55, 12.0], [0.012, 0.09, 0.74], W('#b8bac4', null));
  for (let i = 0; i < 4; i++) drum(out, [7.62, 0.55, 11.75 + i * 0.16], 0.025, 0.02, '#26242c', null, { seg: 6 });
  // the cooler
  out.box([7.45, 0.23, 8.5], [0.5, 0.46, 0.78], W('#4a6478', 'cooler'));
  out.box([7.45, 0.5, 8.5], [0.54, 0.09, 0.82], W('#e8ecf0', 'cooler'));
  for (const q of [-1, 1]) out.box([7.45, 0.4, 8.5 + q * 0.43], [0.2, 0.045, 0.05], W('#2a2830', 'cooler'));
  // the galvanised bin: a ball can go in
  const bin = [7.45, 0, 6.55];
  out.lathe(bin, [[0, 0.01], [0.28, 0.01], [0.33, 0.78], [0.3, 0.78], [0.255, 0.04]], { m: 'metal', c: '#aab2bc', s: null, seg: 16 }); // prettier-ignore
  for (const y of [0.22, 0.5, 0.765]) out.lathe(bin, [[0.29 + y * 0.055, y], [0.29 + y * 0.055, y + 0.028]], { m: 'metal', c: '#c8ced8', s: null, seg: 16 }); // prettier-ignore
  out.hard({ t: 'cup', c: [bin[0], 0.39, bin[2]], r: 0.31, h: 0.39, wall: 0.02 }, { s: 'galvbin' });
  // the toy football board, leaning at the house wall: a green field with a hole, no names on it
  const p = -0.26,
    at = (u, v, e = 0) => [8.55 + u, 0.66 + v * cos(p) - e * sin(p), 6.2 + v * sin(p) + e * cos(p)],
    strip = (u, v, w, h, c, e = 0.032, s = null) => out.box(at(u, v, e), [w, h, s ? 0.05 : 0.008], { ...W(c, s), pitch: p }); // prettier-ignore
  strip(0, 0, 0.78, 1.34, '#2f8a48', 0, 'footboard');
  for (let i = -3; i < 3; i++) strip(0, i * 0.17, 0.68, 0.016, '#f4f1ea');
  for (const u of [-0.34, 0.34]) strip(u, -0.08, 0.018, 0.86, '#f4f1ea');
  strip(0, 0.53, 0.74, 0.2, '#e8762f');
  strip(0, -0.59, 0.74, 0.1, '#27407f');
  out.poly(Array.from({ length: 12 }, (_, i) => at(cos((i / 12) * 6.283) * 0.12, 0.3 + sin((i / 12) * 6.283) * 0.12, 0.04)), { m: 'mark', c: '#141218', s: null }); // prettier-ignore
});

// ---------- the long dark dining table and its chairs, under the parasol
const TABLE = [13.2, 16.05];
const dinner = piece('patio dinner table', [TABLE[0], 0, TABLE[1]], 0, (out) => {
  const s = 'longtable',
    dark = '#4a3128';
  out.box([0, 0.985, 0], [3.0, 0.07, 1.15], W(dark, s));
  out.box([0, 0.91, 0], [2.8, 0.09, 0.95], W('#3a261f', s));
  for (const x of [-1.35, 1.35]) for (const z of [-0.45, 0.45]) out.rod([x, 0, z], [x, 0.95, z], 0.05, W(dark, s));
  const wood = ['wood', { c: '#4a3128' }];
  seats(out, [3.0, 1.15], [wood, wood, wood, wood, wood, wood], 4);
  for (const [x, z, c] of [[-0.9, 0.2, '#f4f1ea'], [-0.2, -0.25, '#d8362a'], [0.55, 0.18, '#f4f1ea'], [1.05, -0.2, '#4fa0d0']]) drum(out, [x, 1.02, z], 0.05, 0.14, c, 'cups', { seg: 8 }); // prettier-ignore
  bouquet(out, [0.1, 1.02, 0.02], { seed: 14, h: 0.34 });
});
/** the big sand coloured parasol: its pole stands behind the table and reaches over it */
const parasol = piece('patio parasol', [0, 0, 0], 0, (out) => {
  const s = 'parasol',
    [x, z] = TABLE,
    foot = [10.85, 0, 17.95],
    top = [10.85, 4.15, 17.95],
    y = 3.35;
  out.box([foot[0], 0.05, foot[2]], [0.8, 0.1, 0.8], W('#4a444e', 'parasolpole'));
  const pole = (a, b, r = 0.06) => out.rod(a, b, r, { m: 'metal', c: '#3a3440', s: 'parasolpole', seg: 8 });
  pole(foot, top);
  pole(top, [x, y + 0.66, z]);
  pole([x, y + 0.66, z], [x, y + 0.5, z], 0.04);
  const R = 2.15,
    skin = { m: 'wall', s, seg: 8 };
  // two skins, the sunny top and the shaded underside one looks up into, and the little skirt
  out.lathe(
    [x, y, z],
    [
      [R, 0],
      [R * 0.66, 0.24],
      [R * 0.33, 0.43],
      [0, 0.55],
    ],
    { ...skin, c: '#e6cfa4' },
  );
  out.lathe(
    [x, y - 0.02, z],
    [
      [0, 0.53],
      [R * 0.33, 0.41],
      [R * 0.66, 0.22],
      [R, 0],
    ],
    { ...skin, c: '#c9ad84', s: null },
  );
  out.lathe(
    [x, y - 0.16, z],
    [
      [R * 1.005, 0],
      [R, 0.16],
    ],
    { ...skin, c: '#dcc295' },
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * PI,
      at = (q, h) => [x + sin(a) * R * q, y + h, z + cos(a) * R * q];
    out.rod(at(0, 0.48), at(0.97, -0.03), 0.018, { m: 'thin', c: '#7a6450', s: null, seg: 3 });
    for (const [q, h] of [[0.3, 0.37], [0.53, 0.24], [0.76, 0.1], [0.96, -0.07]]) out.ball(at(q, h), 0.033, { m: 'glow', c: '#ffdc98', s: null, seg: 6, rings: 4 }); // prettier-ignore
  }
});

// ---------- round about: stools, pots with herbs and succulents, the mirror and the plant stand at the wall
const stools = piece('patio stools', [0, 0, 0], 0, (out) => {
  for (const [x, z] of [
    [10.0, 14.55],
    [10.35, 15.65],
  ]) {
    const s = 'barstool';
    for (const a of [-1, 1]) for (const b of [-1, 1]) out.rod([x + a * 0.21, 0, z + b * 0.21], [x + a * 0.15, 0.96, z + b * 0.15], 0.022, { m: 'metal', c: IRON, s, seg: 5 }); // prettier-ignore
    for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) out.rod([x + a[0] * 0.19, 0.3, z + a[1] * 0.19], [x + b[0] * 0.19, 0.3, z + b[1] * 0.19], 0.014, { m: 'metal', c: IRON, s: null, seg: 4 }); // prettier-ignore
    drum(out, [x, 0.95, z], 0.21, 0.08, '#5a3a2c', s);
  }
});
const pots = piece('patio pots', [0, 0, 0], 0, (out) => {
  const bowl = (x, z, r, h, c) => {
    out.lathe([x, 0, z], [[0, 0], [r * 0.65, 0], [r, h], [r * 0.86, h], [r * 0.84, h * 0.82], [0, h * 0.84]], { ...W(c, null), seg: 12 }); // prettier-ignore
    // solid cylinder collider so walking onto a patio pot never wedges into its inner bowl or slips under the slab
    out.hard({ t: 'cyl', c: out.P(x, h / 2, z), r: r * 0.96, h: h / 2 }, { s: 'herbpot' });
  };
  const herbs = (x, z, y, kind, k, n, r) => {
    for (let i = 0; i < n; i++) flower(out, kind, [x + cos(i * 2.4) * r * (i / n), y, z + sin(i * 2.4) * r * (i / n)], { k, yaw: i }); // prettier-ignore
  };
  /** a fat rosette */
  const succulent = (x, y, z, k, c) => {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        l = k * (i < 5 ? 1 : 0.6);
      out.rod([x, y, z], [x + sin(a) * l, y + (i < 5 ? 0.4 : 0.9) * l, z + cos(a) * l], k * 0.24, { m: 'leaf', c, s: null, seg: 4, r2: 0.004 }); // prettier-ignore
    }
  };
  bowl(8.25, 14.35, 0.34, 0.3, '#b86a48');
  herbs(8.25, 14.35, 0.24, 'lavender', 0.55, 3, 0.16);
  bowl(9.15, 15.85, 0.42, 0.22, '#c9c4ba');
  for (const [x, z, k, c] of [[9.05, 15.75, 0.17, '#7fae90'], [9.35, 15.95, 0.13, '#9abf7a'], [9.0, 16.05, 0.11, '#b58aa0']]) succulent(x, 0.2, z, k, c); // prettier-ignore
  bowl(9.55, 16.55, 0.27, 0.42, '#2f5fa8');
  herbs(9.55, 16.55, 0.36, 'salvia', 0.6, 4, 0.14);
  // wrought iron plant stand by the wall: three steps of pots
  const x = 9.75,
    z = 6.15;
  for (const [y, w] of [
    [0.45, 0.8],
    [0.95, 0.66],
    [1.45, 0.5],
  ]) {
    out.box([x, y, z], [w, 0.035, 0.36], { m: 'metal', c: IRON, s: 'ironstand' });
    for (const q of [-1, 0, 1]) {
      const px = x + q * w * 0.32;
      out.lathe([px, y + 0.018, z], [[0, 0], [0.07, 0], [0.1, 0.15], [0, 0.15]], { ...W(q ? '#b86a48' : '#2f5fa8', 'herbpot'), seg: 8 }); // prettier-ignore
      flower(out, 'cushion', [px, y + 0.13, z], { k: 0.42, yaw: q + y });
    }
  }
  for (const a of [-1, 1]) out.rod([x + a * 0.44, 0, z + 0.1], [x + a * 0.22, 1.75, z - 0.12], 0.018, { m: 'metal', c: IRON, s: 'ironstand', seg: 5 }); // prettier-ignore
});
const mirror = piece('patio mirror', [9.75, 2.5, 5.9], 0, (out) => {
  const O = (t, r, e) => [cos(t) * r, sin(t) * r, e];
  out.lathe([0, 0, 0], [[0, 0], [0.42, 0], [0.42, 0.04], [0, 0.04]], { m: 'metal', c: '#b8d4e4', s: 'mirror', seg: 20, tilt: [0, PI / 2, 0] }); // prettier-ignore
  for (let i = 0; i < 20; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / 20) * 6.283);
    out.rod(O(a, 0.44, 0.05), O(b, 0.44, 0.05), 0.028, { m: 'metal', c: IRON, s: 'mirror', seg: 4 });
    if (i % 2 === 0) out.rod(O(a, 0.45, 0.04), O(a + 0.16, 0.58, 0.02), 0.014, { m: 'metal', c: IRON, s: null, seg: 3 }); // prettier-ignore
  }
  out.poly([[-0.22, 0.02, 0.046], [-0.06, -0.02, 0.046], [0.2, 0.26, 0.046], [0.08, 0.31, 0.046]], { m: 'mark', c: '#e8f4fa', s: null }); // prettier-ignore
});

// ---------- what hangs: wind chimes, blue glass eyes on threads, the candle chandelier, the chains of the porch swing
const thread = (out, x, z, y1, y0) => out.rod([x, y1, z], [x, y0, z], 0.006, { m: 'thin', c: '#c9b48a', s: null, seg: 3, open: 1 }); // prettier-ignore
const chimes = piece('patio chimes', [0, 0, 0], 0, (out) => {
  for (const [x, z, k] of [
    [17.45, 7.5, 1],
    [16.9, 12.85, 0.85],
  ]) {
    thread(out, x, z, 3.8, 3.42);
    drum(out, [x, 3.38, z], 0.13 * k, 0.045, '#6a4632', 'chime');
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047,
        px = x + cos(a) * 0.09 * k,
        pz = z + sin(a) * 0.09 * k,
        l = (0.42 + ((i * 5) % 6) * 0.07) * k;
      thread(out, px, pz, 3.38, 3.26);
      out.rod([px, 3.26, pz], [px, 3.26 - l, pz], 0.021 * k, { m: 'metal', c: '#d4d8e0', s: 'chime', seg: 6 });
    }
    thread(out, x, z, 3.38, 2.62);
    drum(out, [x, 2.9, z], 0.05 * k, 0.025, '#6a4632', 'chime');
  }
});
const eyes = piece('patio eyes', [0, 0, 0], 0, (out) => {
  const tilt = [0, 0, PI / 2],
    disc = (x, y, z, r, e, c, s) => out.lathe([x, y, z], [[0, 0], [r, 0], [r, e], [0, e]], { m: 'wall', c, s, seg: 12, tilt }); // prettier-ignore
  for (const [x, z, y] of [
    [17.75, 7.55, 3.05],
    [17.25, 13.7, 2.95],
    [17.6, 13.7, 3.3],
    [15.2, 13.85, 3.15],
  ]) {
    thread(out, x, z, 3.8, y + 0.12);
    disc(x + 0.015, y, z, 0.125, 0.03, '#1f45b0', 'evileye');
    disc(x + 0.02, y, z, 0.082, 0.04, '#f4f8fc', null);
    disc(x + 0.025, y, z, 0.052, 0.05, '#4fb0e0', null);
    disc(x + 0.03, y, z, 0.024, 0.06, '#141228', null);
  }
});
const chandelier = piece('patio chandelier', [10.2, 0, 14.05], 0, (out) => {
  const s = 'chandelier',
    O = (t, r, y) => [cos(t) * r, y, sin(t) * r],
    iron = { m: 'metal', c: IRON, s, seg: 5 };
  out.rod([0, 3.8, 0], [0, 3.45, 0], 0.012, iron);
  for (let i = 0; i < 12; i++) out.rod(O((i / 12) * 6.283, 0.42, 3.02), O(((i + 1) / 12) * 6.283, 0.42, 3.02), 0.022, iron); // prettier-ignore
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283;
    out.rod([0, 3.45, 0], O(a, 0.42, 3.02), 0.008, { ...iron, seg: 3 });
    out.rod(O(a, 0.42, 3.02), O(a + 0.5, 0.27, 2.94), 0.012, { ...iron, s: null });
    drum(out, O(a, 0.42, 3.04), 0.05, 0.018, IRON, s, { seg: 6 });
    drum(out, O(a, 0.42, 3.058), 0.027, 0.11, '#f6eed8', s, { seg: 6 });
    out.ball(O(a, 0.42, 3.2), 0.022, { m: 'glow', c: '#ffc860', s: null, seg: 5, rings: 4 });
  }
});
const chains = piece('patio swing chains', [0, 0, 0], 0, (out) => {
  for (const x of [15.35, 15.95]) {
    for (let i = 0; i < 22; i++) out.box([x, 3.74 - i * 0.11, 14.2], i % 2 ? [0.055, 0.13, 0.016] : [0.016, 0.13, 0.055], { m: 'metal', c: '#4a4650', s: 'swingchain' }); // prettier-ignore
    out.lathe([x, 1.27, 14.2], [[0.02, 0], [0.065, 0.05], [0.02, 0.1]], { m: 'metal', c: '#6a6470', s: 'swingchain', seg: 8 }); // prettier-ignore
  }
});

/** what moves: the cones of the speaker and its lamp beat, the platter goes round */
export const life = (L) => {
  const cone = (y, r) =>
    L.put((out) => {
      const at = (q, e) => Array.from({ length: 16 }, (_, i) => [cos((i / 16) * 6.283) * q, sin((i / 16) * 6.283) * q, e]);
      out.poly(at(r, 0), { m: 'mark', c: '#08070a', s: null });
      out.poly(at(r * 0.72, 0.004), { m: 'mark', c: '#4a4754', s: null });
      out.poly(at(r * 0.3, 0.008), { m: 'mark', c: '#15141a', s: null });
    }, [BOOM[0] + 0.246, y, BOOM[1]], PI / 2); // prettier-ignore
  const big = cone(0.48, 0.2),
    little = cone(0.89, 0.1),
    led = L.put((out) => out.ball([0, 0, 0], 0.025, { m: 'glow', c: '#6fe0ff', s: null, seg: 8, rings: 5 }), [BOOM[0] + 0.25, 1.09, BOOM[1]]), // prettier-ignore
    mark = L.put((out) => out.box([0.055, 0, 0], [0.09, 0.006, 0.014], W('#f4f1ea', null)), [DJ[0] - 0.04, 1.118, DJ[1] + 0.67]); // prettier-ignore
  let t = 0;
  L.each((dt) => {
    t += dt;
    const beat = Math.max(0, 1 - ((t * 2) % 1) * 3);
    big.scale.setScalar(1 + beat * 0.12);
    little.scale.setScalar(1 + beat * 0.08);
    led.scale.setScalar(0.7 + beat * 0.9);
    mark.rotation.y = t * 3.5;
  });
};

const thing = (label, mat, risk) => ({ label, mat, call: true, risk });
export const surf = {
  plates: thing('the stack of plates', 'glass', 4),
  spoons: thing('the spoon jar', 'glass', 5),
  sweets: thing('the yellow sweets', 'cloth', 4),
  brownies: thing('the brownies', 'cloth', 4),
  cakestand: thing('the cake stand', 'glass', 4),
  whitecake: thing('the white cake', 'cloth', 5),
  ladyfinger: thing('the ladyfinger cake', 'cloth', 5),
  greencake: thing('the green cake', 'cloth', 5),
  djtable: thing('the DJ table', 'wood', 2),
  mixer: thing('the mixer', 'plastic', 3),
  controller: thing('the DJ controller', 'plastic', 3),
  platter: thing('the platter', 'plastic', 4),
  laptop: thing('the laptop', 'plastic', 4),
  speaker: thing('the speaker', 'marble', 2),
  amp: thing('the amp', 'wood', 2),
  cooler: thing('the cooler', 'plastic', 2),
  galvbin: thing('the galvanised bin', 'tin', 2),
  footboard: thing('the football board', 'wood', 2),
  longtable: thing('the long dinner table', 'wood', 1),
  cups: thing('a cup on the dinner table', 'plastic', 4),
  parasol: thing('the parasol', 'cloth', 2),
  parasolpole: thing('the pole of the parasol', 'metal', 3),
  barstool: thing('a bar stool', 'wood', 3),
  herbpot: thing('a pot of herbs', 'stone', 2),
  ironstand: thing('the wrought iron stand', 'metal', 3),
  mirror: thing('the round mirror', 'glass', 4),
  chime: thing('the wind chimes', 'bell', 4),
  evileye: thing('a blue glass eye', 'glass', 5),
  chandelier: thing('the candle chandelier', 'metal', 4),
  swingchain: thing('the chain of the porch swing', 'metal', 4),
};
export const items = [sweets, cakes, green, dj, speaker, corner, dinner, parasol, stools, pots, mirror, chimes, eyes, chandelier, chains]; // prettier-ignore
