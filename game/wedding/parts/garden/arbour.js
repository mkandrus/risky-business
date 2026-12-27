// The arbour in the corner between house and fence: a vine over the old timber, mosaic globes of silver, a lantern, a bench, small dark conifers.
// It is the gateway between the lawn and the grass walk beside the house: one goes through under it along x. The bench stands beside it at the fence
import { ARBOUR, climber, clump, conifer, leafy, piece, sin, sprigs } from '../../kit/index.js';
const [X, Z] = ARBOUR.at,
  TOP = 3.36;
export const surf = {
  vine: { label: 'the vine on the arbour', mat: 'cloth', call: true, risk: 3 },
  globe: { label: 'a silver mosaic globe', mat: 'glass', call: true, risk: 5 },
  arborlamp: { label: 'the lantern in the arbour', mat: 'metal', call: true, risk: 4 },
  arborbench: { label: 'the bench by the arbour', mat: 'wood', call: true, risk: 2 },
};
/** they hang from the front beam and inside: [x, z, y, r] */
const GLOBES = [[1.3, -0.95, 2.7, 0.17], [1.32, -0.35, 2.84, 0.13], [1.3, 0.35, 2.68, 0.19], [1.25, 0.95, 2.8, 0.14], [-0.5, -0.95, 2.72, 0.15], [-0.7, 0.95, 2.78, 0.13]]; // prettier-ignore
const green = piece('garden arbour', [X, 0, Z], 0, (out) => {
  const o = { kind: 'grapeleaf', stem: 0 };
  // over the top in three rows, over the edges, up two of the posts
  for (const [z, n, s] of [[-1.05, 26, 1], [0, 30, 2], [1.1, 30, 3]]) climber(out, [[-1.75, TOP, z], [0, TOP + 0.12, z], [1.75, TOP, z]], [0, 1, 0], 1.0, n, { ...o, seed: s, k: 1.25 }); // prettier-ignore
  climber(
    out,
    [
      [-1.8, 3.2, 1.72],
      [0, 3.1, 1.76],
      [1.8, 3.24, 1.72],
    ],
    [0, -0.1, 1],
    0.34,
    34,
    { ...o, seed: 4, k: 1.05 },
  );
  climber(
    out,
    [
      [1.78, 3.2, 1.5],
      [1.8, 3.1, -1.5],
    ],
    [1, -0.1, 0],
    0.32,
    18,
    { ...o, seed: 5, k: 1.05 },
  );
  for (const [x, z, h, n, s] of [[1.22, 1.24, 3.1, 30, 6], [-1.18, 1.24, 2.4, 16, 7], [1.2, -1.24, 3.1, 24, 8], [-1.18, -1.24, 3.1, 18, 9]]) climber(out, [[x, 0.1, z], [x + 0.03, h * 0.5, z + 0.03], [x, h, z]], [0.5, 0, 0.85], 0.26, n, { kind: 'grapeleaf', seed: s, k: 0.85 }); // prettier-ignore
  sprigs(out, 'grapes', (i, r) => [-1.4 + i * 0.36 + r() * 0.1, 3.06 - r() * 0.12, i % 3 ? 1.5 : 0.4 - (i % 2) * 0.9, [0, 1, 0]], 9, { k: 1.15, seed: 2 }); // prettier-ignore
  out.hardBox([0, TOP + 0.14, 0.05], [3.4, 0.16, 3.2], { s: 'vine', d: 1 });
  // the bench stands outside it, its back to the fence, and looks over the garden
  const w = { c: '#7d746b', s: 'arborbench' };
  out.in(2.62, 0, -1.72, 0, (q) => {
    for (const z of [-0.16, 0, 0.16]) q.box([0, 0.46, z], [1.55, 0.035, 0.13], { ...w, d: 1 });
    for (let i = 0; i < 9; i++) q.box([-0.7 + i * 0.175, 0.76, -0.24], [0.05, 0.42, 0.025], { ...w, d: 1 });
    q.box([0, 0.99, -0.24], [1.6, 0.08, 0.04], w);
    for (const x of [-0.72, 0.72]) {
      for (const z of [-0.22, 0.2]) q.box([x, 0.23, z], [0.06, 0.46, 0.06], { ...w, d: 1 });
      q.box([x, 0.66, 0], [0.07, 0.04, 0.5], { ...w, d: 1 });
      q.box([x, 0.56, 0.2], [0.05, 0.2, 0.05], { ...w, d: 1 });
    }
    q.hardBox([0, 0.46, 0], [1.55, 0.05, 0.46], { s: 'arborbench' });
  });
  for (const [x, z, y, r] of GLOBES) {
    out.rod([x, y + r, z], [x, 3.12, z], 0.006, { m: 'thin', c: '#6b625c', s: null, seg: 3, open: 1 });
    out.hard({ t: 'ball', c: out.P(x, y, z), r, h: [r, r, r] }, { s: 'globe' });
  }
  // an iron lantern with a candle
  out.in(0, 2.6, 0.2, 0.4, (q) => {
    const c = '#35302f';
    q.box([0, 0, 0], [0.2, 0.025, 0.2], { m: 'metal', c, s: 'arborlamp', d: 1 });
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.box([a * 0.085, 0.14, b * 0.085], [0.016, 0.27, 0.016], { m: 'metal', c, s: 'arborlamp', d: 1 }); // prettier-ignore
    q.drum([0, 0.012, 0], 0.035, 0.12, { c: '#fbf2dc', s: 'arborlamp', d: 1, seg: 7 });
    q.lathe(
      [0, 0.13, 0],
      [
        [0.016, 0],
        [0.02, 0.03],
        [0, 0.075],
      ],
      { m: 'glow', c: '#ffd27a', s: null, seg: 6 },
    );
    q.lathe([0, 0.275, 0], [[0.15, 0], [0.03, 0.09], [0, 0.09]], { m: 'metal', c, s: 'arborlamp', seg: 4, turn: 0.785, flat: 1 }); // prettier-ignore
    q.rod([0, 0.36, 0], [0, 0.65, 0], 0.007, { m: 'thin', c, s: null, seg: 3, open: 1 });
    q.hardBox([0, 0.15, 0], [0.18, 0.28, 0.18], { s: 'arborlamp' });
  });
});
/** the dark little row at the fence, and what grows at its feet */
const row = piece('garden conifers', [0, 0, 0], 0, (out) => {
  for (const [i, t] of [1.2, 2.5, 3.8, 5.1, 6.4].entries()) {
    const x = 20.92 + 0.702 * t - 0.712 * 0.55,
      z = -10.66 + 0.712 * t + 0.702 * 0.55;
    conifer(out, [x, 0, z], [0.95, 1.75 + (i % 2) * 0.4], { seed: i + 50, color: '#3a6a4a' });
  }
  const o = { y: 0 };
  clump(out, 'fern', [23.3, -7.2], [0.5, 0.25], 4, { ...o, a: -0.79 });
  clump(out, 'hosta', [24.4, -6.05], [0.55, 0.25], 5, { ...o, a: -0.79 });
  clump(out, 'iresine', [22.6, -8.1], [0.35, 0.2], 3, { ...o, a: -0.79 });
  clump(out, 'cover', [23.7, -6.75], [1.6, 0.3], 14, { ...o, a: -0.79 });
  clump(out, 'cushion', [25.2, -5.5], [0.4, 0.25], 5, { ...o, a: -0.79 });
  leafy(out, [25.75, 0, -4.75], [0.95, 1.5, 0.8], '#7ba64e', { seed: 9, n: 30, k: 0.85 });
});
export const items = [green, row];
/** the globes turn a little in the wind, and their glass goes light and dark */
export const life = (L) => {
  for (const [i, [x, z, y, r]] of GLOBES.entries()) {
    const g = L.put((out) => out.ball([0, 0, 0], r, { seg: 12, rings: 8, m: 'metal', stripes: ['#f4f3ee', '#b9bfc6', '#dfe3e6', '#9aa2ab', '#ffffff', '#c9cdd2'], s: null }), [X + x, y, Z + z]); // prettier-ignore
    L.each((dt, t) => (g.rotation.y = 0.7 * sin(t * 0.45 + i * 1.7) + i));
  }
};
