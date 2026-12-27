// Everything that hangs over people's heads: lines of sari pennants, cables with bulbs, fairy lights, two barn lamps, and the banner between the two
// trees. Nothing lower than 3.4 m over the places in FREE.
import { BANNER, DARK, MAPLE, bulbs, dice, hang, hypot, patch, piece, signs, atan2 } from '../kit/index.js';
import { string } from '../kit/cloth.js';
import { fill, oval, PIC, word, SERIF } from '../../js/rip/cities/kit/signs.js';
const { max, min, floor } = Math;

// ---------- the flags: hand sewn from old saris and quilts, [cloth, tint]
const W = '#ffffff';
const CLOTHS = [
  ['dots', '#1fa6a8'], ['stripes', '#d92f7c'], ['buti', '#f0a11f'], ['plain', '#b8492a'], ['sprig', '#f3e6c4'], ['zigzag', '#27407f'],
  ['paisley', W], ['plain', '#7d8a2e'], ['dots', '#f08fb0'], ['gingham red', W], ['buti', '#1fa6a8'], ['stripes', '#f3e6c4'],
  ['crimson', W], ['plain', '#6fb3dd'], ['zigzag', '#d92f7c'], ['lattice', '#ffd58a'], ['sprig', '#f0a11f'], ['gingham teal', W],
  ['dots', '#27407f'], ['coral', W], ['buti', '#f08fb0'], ['patchwork', W], ['stripes', '#1fa6a8'], ['plain', '#f0a11f'],
  ['green quilt', W], ['zigzag', '#f3e6c4'], ['check blue', W], ['sprig', '#d92f7c'], ['lattice', '#f6a0c0'], ['plain', '#5f3f8f'],
  ['block pink', W], ['dots', '#e86a2a'],
]; // prettier-ignore
const TAPES = ['#ef7d2f', '#e84f8a', '#d8352f'];
/** a string of pennants from a to b. sag in metres. o: w, h: size of a flag, ph: for the wind */
function flags(out, a, b, sag, seed, o = {}) {
  const at = hang(a, b, sag),
    L = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    { w = 0.26, h = 0.4, gap = 0.04 } = o,
    n = max(1, floor((L - 0.2) / (w + gap))),
    r = dice(seed * 37 + 11),
    k = w / 2 / L;
  string(out, at, max(4, floor(L / 1.2)), 0.014, TAPES[seed % 3], 'flagline');
  let last = -1;
  for (let i = 0; i < n; i++) {
    let c = floor(r() * CLOTHS.length);
    // no two neighbours alike: neither the same cloth nor the same colour
    while (last >= 0 && (c === last || CLOTHS[c][0] === CLOTHS[last][0] || CLOTHS[c][1] === CLOTHS[last][1] && CLOTHS[c][1] !== W)) c = (c + 1) % CLOTHS.length; // prettier-ignore
    last = c;
    const t = (0.1 + (i + 0.5) * ((L - 0.2) / n)) / L,
      A = at(t - k),
      B = at(t + k),
      l = h * (0.9 + r() * 0.2),
      mid = A.map((v, e) => (v + B[e]) / 2),
      tip = [mid[0], mid[1] - l, mid[2]],
      near = [mid[0] + (B[0] - A[0]) * 0.003, mid[1] - l, mid[2] + (B[2] - A[2]) * 0.003],
      u = r() * 3,
      v = r() * 3;
    patch(out, [[A, B], [tip, near]], [[[u, v], [u + w, v]], [[u + w / 2, v + l], [u + w / 2 + 0.003, v + l]]], CLOTHS[c][0], { tint: CLOTHS[c][1], s: 'pennant', sway: (q) => 0.09 * q, ph: seed + i * 0.7 }); // prettier-ignore
  }
  return at;
}

// ---------- over the lawn: long lines from the patio trees to the far trees, the fence and the arbour. They hang 3.9 m up or more
const TM = [MAPLE[0], 5.1, MAPLE[1]],
  TD = [DARK[0], 5.2, DARK[1]];
/** a thin pole where a line has no tree to hold it */
const pole = (out, [x, y, z]) => out.rod([x, 0, z], [x, y + 0.08, z], 0.04, { m: 'wall', c: '#8a6a48', s: 'flagpole', seg: 6 }); // prettier-ignore
const lawn = piece('flags lawn', [0, 0, 0], 0, (out) => {
  const east = [41.4, 4.5, 6.0],
    // in the old leaning tree by the jumping rock
    locust = [40.6, 5.0, 20.9];
  pole(out, east);
  const lines = [
    [TM, [35.4, 5.0, 1.8], 0.8],
    [TD, east, 0.9],
    [TM, [20.9, 4.7, -6.5], 0.45],
    [[30.4, 5.0, -1.3], [18.0, 4.8, 21.6], 0.8],
    [[35.4, 4.9, 1.8], [40.9, 4.8, 20.9], 0.65],
  ];
  lines.forEach(([a, b, s], i) => {
    flags(out, a, b, s, i + 1);
    // a black cable with bulbs beside most of them
    if (i !== 2 && i !== 4) bulbs(out, [a[0], a[1] + 0.3, a[2] + 0.35], [b[0], b[1] + 0.3, b[2] + 0.35], s * 0.7, { gap: 1.4 }); // prettier-ignore
  });
  // the longest one, on its own with bigger flags: from the golden maple right across the lawn to the tree by the jumping rock
  flags(out, TM, locust, 0.8, 21, { w: 0.3, h: 0.46 });
  bulbs(out, [TM[0], TM[1] + 0.3, TM[2] + 0.35], [locust[0] - 0.35, locust[1] + 0.3, locust[2]], 0.55, { gap: 1.4 });
});

// ---------- under the pergola: many rows at different heights, crossing. Beams from 3.75, the roof at 4.4
const patio = piece('flags patio', [0, 0, 0], 0, (out) => {
  const small = { w: 0.22, h: 0.34 };
  let n = 7;
  const row = (a, b, s, size = small) => flags(out, a, b, s, ++n, size);
  row([9.2, 4.2, 7.5], [16.7, 4.2, 13.7], 0.28);
  row([17, 4.15, 7.5], [8.7, 4.15, 13.7], 0.22);
  row([9.1, 4.25, 8.7], [16.9, 4.05, 8.7], 0.18);
  row([8.9, 4.0, 10.5], [16.8, 4.2, 11.1], 0.12);
  row([8.8, 4.3, 12.4], [16.7, 4.1, 12.1], 0.2);
  row([10.8, 4.1, 7.5], [11.4, 4.25, 13.7], 0.15);
  row([14.6, 4.3, 7.5], [14.0, 4.05, 13.7], 0.18);
  // the two open sides, seen from the lawn and from the parasol
  row([17, 4.0, 7.6], [16.8, 4.0, 13.6], 0.36, { w: 0.27, h: 0.42 });
  row([8.8, 3.9, 13.75], [16.6, 3.9, 13.75], 0.35, { w: 0.25, h: 0.4 });
  // along the house, and across to the maple
  row([8.0, 4.35, 6.0], [17.0, 4.5, 6.0], 0.3);
  row([17.0, 4.3, 7.4], [MAPLE[0], 4.6, MAPLE[1]], 0.05);
  bulbs(out, [9.2, 4.34, 9.6], [16.9, 4.34, 9.9], 0.14, { gap: 0.9 });
  bulbs(out, [9.0, 4.34, 11.6], [16.8, 4.34, 11.4], 0.14, { gap: 0.9 });
  // fairy lights wound along the lawn side of the back beam and the front one
  for (const [z, y] of [[13.84, 3.74], [7.38, 3.74]]) // prettier-ignore
    for (let i = 0; i < 46; i++) {
      const x = 9.4 + i * 0.163;
      out.ball([x, y + (i % 4 === 0 ? 0.03 : i % 2 ? -0.02 : 0), z], 0.02, { m: 'glow', c: i % 3 ? '#ffd27a' : '#ffe6b0', s: null, seg: 5, rings: 3 }); // prettier-ignore
    }
});
/** a barn lamp: a short rod, a black shade and a warm globe under it */
const lamp = (id, x, z) =>
  piece('flags lamp ' + id, [x, 0, z], 0, (out) => {
    const s = 'barnlamp';
    out.rod([0, 4.4, 0], [0, 3.95, 0], 0.02, { m: 'metal', c: '#2a2530', s });
    out.lathe([0, 3.7, 0], [[0.24, 0], [0.2, 0.08], [0.09, 0.2], [0.07, 0.28], [0, 0.3]], { m: 'metal', c: '#2a2530', s, seg: 10 }); // prettier-ignore
    out.lathe([0, 3.6, 0], [[0, 0], [0.09, 0.03], [0.11, 0.09], [0.07, 0.13]], { m: 'glow', c: '#ffdc9a', s, seg: 8 }); // prettier-ignore
  });

// ---------- the banner: 17 square cards with pegs on a string between the two trees. Read from the lawn, which looks to -x, so the H is at the dark
// tree (+z). Behind, the cards are plain coloured squares
const COLORS = ['#ee3b32', '#2fa766', '#ff8a2a', '#2f72d8', '#ffbe22', '#8f56c4', '#9aa832', '#f55c98', '#1c96b8', '#f27024', '#d9323f', '#43954f', '#ff8a2a', '#2fb4e0', '#ffbe22', '#8f56c4', '#6ea82c']; // prettier-ignore
const own = Object.fromEntries(
  BANNER.map((l, i) => [
    'tandrus:' + i,
    {
      w: 0.34,
      h: 0.34,
      k: 380,
      draw(x, Wp, H) {
        fill(x, Wp, H, COLORS[i]);
        if (l !== '*') return void word(x, l, Wp / 2, H / 2, H * 0.84, '#fffdf4', { face: SERIF, weight: 700 });
        oval(x, Wp / 2, H / 2, Wp * 0.36, H * 0.36, '#fffdf4');
        for (const [a, b, t] of [[0.5, 0.38, 1.57], [0.4, 0.5, -0.6], [0.6, 0.5, 0.6], [0.43, 0.64, 0.4], [0.57, 0.64, -0.4]]) PIC.leaf(x, a * Wp, b * H, H * 0.19, '#4f9a45', t); // prettier-ignore
      },
    },
  ]),
);
const sign = signs(own);
export { own as signs };
/** a letter that can be called by itself */
const NAMED = { 0: 'bannerH', 6: 'bannerT', 16: 'bannerY', 5: 'bannerLeaf', 13: 'bannerLeaf' };
const banner = piece('flags banner', [0, 0, 0], 0, (out) => {
  const a = [DARK[0] + 1.0, 3.58, DARK[1] - 0.35],
    b = [MAPLE[0] + 1.0, 3.62, MAPLE[1] + 0.25],
    at = hang(a, b, 0.26),
    dx = b[0] - a[0],
    dz = b[2] - a[2],
    long = hypot(dx, dz),
    // cards look to the lawn, a right angle to the string
    turn = atan2(-dz, dx);
  string(out, at, 12, 0.012, '#c9a87a', 'flagline');
  const n = BANNER.length,
    size = min(0.34, (long - 0.2) / n - 0.012);
  for (let i = 0; i < n; i++) {
    const t = (0.1 + ((i + 0.5) * (long - 0.2)) / n) / long,
      [x, y, z] = at(t),
      roll = atan2(at(t + 0.02)[1] - at(t - 0.02)[1], 0.04 * long),
      s = NAMED[i] || 'banner';
    out.in(x, y - size / 2 - 0.025, z, turn, (q) => {
      sign(q, 'tandrus:' + i, 0, 0, 0.006, size, { board: COLORS[i], t: 0.016, edge: 0.001, roll, s });
      for (const e of [-0.36, 0.36]) q.box([e * size, size / 2 + 0.02 + e * size * roll, 0.014], [0.022, 0.085, 0.03], { m: 'mark', c: '#d9b070', s: null, roll }); // prettier-ignore
    });
  }
});

const card = (label, risk) => ({ label, mat: 'cloth', call: true, risk });
export const surf = {
  banner: card('the banner', 3),
  bannerH: card('the H on the banner', 4),
  bannerT: card('the T on the banner', 4),
  bannerY: card('the Y on the banner', 4),
  bannerLeaf: card('a leaf on the banner', 4),
  flagpole: { label: 'a flag pole', mat: 'wood', call: true, risk: 3 },
  barnlamp: { label: 'a barn lamp', mat: 'metal', call: true, risk: 4 },
};
export const items = [lawn, patio, lamp('one', 11.2, 9.2), lamp('two', 14.8, 11.9), banner];
