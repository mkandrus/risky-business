// The rose corner: the way from the patio down to the lower yard goes through the middle of it. On the left (towards z 19) the bird bath right beside
// the path, tall roses round and behind it, silver cushions in front. On the right the big round shrub, small roses, herbs, asters.
// Nothing grows on the path (z 12.93..14.44). Lorelie's place here: x 7.45, z 15.3, about 1 x 1 m, looking at the bird bath and the roses (-0.8, 0.6)
import { BED, BEDS, ROSE, clump, flower, ground, leafy, piece } from '../../kit/index.js';
import { label, potted, slab } from './tools.js';
const IN = BEDS.roses,
  Y = ground(6, 16) + BED,
  BATH = [6.25, Y, 15.35];
export const surf = {
  bath: { label: 'the bird bath', mat: 'stone', call: true, risk: 3 },
  roses: { label: 'the tall roses', mat: 'cloth', call: true, risk: 3 },
  whiterose: { label: 'the white rose', mat: 'cloth', call: true, risk: 4 },
  silver: { label: 'the silver lavender', mat: 'cloth', call: true, risk: 2 },
  round: { label: 'the big round shrub', mat: 'cloth', call: true, risk: 2 },
};
/** two bowls on a foot, water in both. A ball can lie in either */
const bath = piece('bird bath', BATH, 22, (out) => {
  const c = '#ddd5c6',
    d = '#c9c0b1';
  out.lathe([0, 0, 0], [[0.27, -0.06], [0.27, 0.06], [0.2, 0.1, d], [0.15, 0.2], [0.125, 0.6, d], [0.18, 0.72], [0.3, 0.78]], { c, seg: 8, flat: 1, s: 'bath' }); // prettier-ignore
  out.lathe([0, 0, 0], [[0.12, 0.74], [0.4, 0.8], [0.52, 0.92], [0.53, 0.98], [0.47, 0.98, d], [0.42, 0.88]], { c, seg: 18, s: 'bath', as: 'skin', hardSeg: 14 }); // prettier-ignore
  out.lathe([0, 0, 0], [[0.445, 0.915], [0, 0.915]], { c: '#7fb3bd', m: 'water', seg: 18, s: null }); // prettier-ignore
  out.hard({ t: 'cup', c: out.P(0, 0.945, 0), r: 0.47, h: 0.036 }, { s: 'bath' });
  out.lathe([0, 0, 0], [[0.13, 0.9], [0.075, 0.96], [0.075, 1.06, d], [0.13, 1.1], [0.23, 1.17], [0.25, 1.24], [0.2, 1.24, d], [0.18, 1.19]], { c, seg: 14, s: 'bath', as: 'skin' }); // prettier-ignore
  out.lathe(
    [0, 0, 0],
    [
      [0.19, 1.2],
      [0, 1.2],
    ],
    { c: '#8cc0c8', m: 'water', seg: 14, s: null },
  );
  out.hard({ t: 'cup', c: out.P(0, 1.22, 0), r: 0.2, h: 0.03 }, { s: 'bath' });
});
/** where each sort stands: [sort, x, z, size]. High ones behind, so that from path and patio one sees flowers over flowers */
const STAND = [
  ['white', 7.35, 16.55, 1], ['white', 5.35, 17.35, 1.03], ['white', 9.35, 18.05, 0.94],
  ['scarlet', 7.95, 16.35, 1], ['scarlet', 6.45, 16.75, 1.04], ['scarlet', 8.8, 17.55, 1],
  ['crimson', 8.35, 17.0, 1], ['crimson', 5.75, 16.45, 0.95], ['crimson', 4.1, 16.6, 1],
  ['apricot', 7.1, 17.5, 1], ['apricot', 9.75, 18.6, 0.95], ['apricot', 4.75, 16.95, 0.98],
  ['butter', 6.3, 17.55, 1], ['butter', 8.05, 17.85, 1.02], ['butter', 3.75, 16.0, 0.9],
  ['sunset', 5.1, 16.3, 1], ['sunset', 9.0, 16.95, 0.88], ['sunset', 7.75, 18.35, 1],
  ['blush', 8.45, 16.2, 0.92], ['blush', 7.0, 16.05, 0.95], ['blush', 4.4, 15.85, 0.95], ['blush', 10.05, 18.4, 0.85],
  ['striped', 6.35, 16.2, 0.85], ['striped', 9.55, 17.55, 0.92], ['striped', 3.45, 15.4, 0.9],
  ['rambler', 6.75, 17.15, 1], ['rambler', 8.5, 18.25, 0.95], ['rambler', 4.7, 17.4, 0.92],
]; // prettier-ignore
const roses = piece('garden roses', [0, 0, 0], 0, (out) => {
  STAND.forEach(([sort, x, z, k], i) => {
    const y = ground(x, z) + BED,
      s = sort === 'white' ? 'whiterose' : 'roses';
    flower(out, 'rose.' + sort, [x, y, z], { k, yaw: i * 1.9 });
    // among the canes a ball stays lying; a little higher it only slows down
    out.hard({ t: 'cup', c: [x, y + 0.86, z], r: 0.3, h: 0.1, airy: 1 }, { s });
    out.hard({ t: 'cyl', c: [x, y + 0.36, z], r: 0.2, h: 0.36, airy: 1 }, { s, d: 1 });
  });
  // what lies under them
  Object.entries(ROSE).forEach(([k, c], i) => {
    for (const [sort, x, z] of STAND) if (sort === k) clump(out, 'petal', [x + 0.15, z - 0.2], [0.6, 0.55], 7, { colors: [c], hard: 0, seed: i + 1, inside: IN, k: 1.2 }); // prettier-ignore
  });
  clump(out, 'petal', [5.2, 13.9], [1.6, 0.42], 16, { colors: [ROSE.white, ROSE.blush, ROSE.scarlet, ROSE.butter], y: -0.01, hard: 0 }); // prettier-ignore
  clump(out, 'petal', [9.6, 16.4], [0.5, 0.9], 12, { colors: [ROSE.blush, ROSE.apricot, ROSE.crimson], y: 0.002, hard: 0 }); // prettier-ignore
  label(out, 'rose', [8.35, Y, 15.72], 0.75);
});
/** at their feet and in front of them, low, and over the stones at the back */
const feet = piece('garden silver', [0, 0, 0], 0, (out) => {
  const o = { inside: IN };
  for (const [x, z, k] of [
    [5.05, 15.15, 1.35],
    [4.2, 14.98, 1.15],
    [4.75, 15.75, 1.25],
    [3.45, 14.82, 0.85],
    [5.55, 14.86, 0.8],
    [6.95, 14.8, 0.78],
  ]) {
    // prettier-ignore
    flower(out, 'silver', [x, Y, z], { k, yaw: x * 7, color: '#9d8fce' });
    out.hard({ t: 'cyl', c: [x, Y + 0.24 * k, z], r: 0.4 * k, h: 0.24 * k, airy: 1 }, { s: 'silver', d: 1 });
  }
  clump(out, 'salvia', [5.6, 15.75], [0.35, 0.3], 5, { ...o, colors: ['#5a55cc', '#6a5ad0'] });
  clump(out, 'nasturtium.g', [6.6, 14.78], [0.18, 0.16], 1, { ...o, k: 0.8 });
  clump(out, 'cushion', [6.3, 16.0], [0.45, 0.2], 5, { ...o, colors: ['#8a5fd0', '#b070d8'] });
  clump(out, 'cover', [7.2, 15.95], [0.8, 0.3], 9, o);
  clump(out, 'cushion', [8.75, 16.15], [0.2, 0.35], 4, { ...o, colors: ['#fff2f6'], a: 0.5 });
  clump(out, 'geranium', [9.35, 16.95], [0.18, 0.4], 4, { ...o, a: 0.55, colors: ['#f0608a', '#e0342c'] });
  clump(out, 'santolina', [10.1, 17.95], [0.2, 0.45], 4, { ...o, a: 0.55 });
  clump(out, 'cover', [8.4, 16.75], [1.3, 0.35], 12, { ...o, a: -0.95 });
  clump(out, 'iresine', [3.75, 15.35], [0.25, 0.2], 2, o);
  clump(out, 'moss', [4.4, 14.62], [1.5, 0.1], 10, { ...o, k: 0.9 });
  // along the rocks, seen from the lower yard: it hangs over them
  clump(out, 'daisy', [3.4, 16.2], [0.4, 0.25], 6, { ...o, a: -0.8 });
  clump(out, 'aster.g', [5.6, 17.85], [0.7, 0.2], 5, { ...o, a: -0.3, k: 0.9 });
  clump(out, 'cover', [7.2, 18.35], [1.7, 0.2], 14, { ...o, a: -0.25 });
  clump(out, 'cushion', [3.1, 15.7], [0.18, 0.5], 5, { ...o, a: 0.35, colors: ['#e06fae', '#fff2f6'] });
  for (const [x, z, a] of [[4.55, 17.75, -0.55], [6.1, 18.3, -0.25], [7.9, 18.65, -0.2], [3.25, 16.6, -1.1]]) flower(out, 'nasturtium.fall', [x, Y - 0.04, z], { color: a < -0.5 ? '#f4701c' : '#f8b524', yaw: a, k: 1.25 }); // prettier-ignore
  // a few flat stones between path and cushions, as nature made them
  slab(out, [4.65, Y, 14.6], [0.44, 0.2], 1);
  slab(out, [3.75, Y, 14.62], [0.36, 0.17], 2);
  slab(out, [5.9, Y, 14.68], [0.36, 0.22], 3);
  slab(out, [6.75, Y, 15.55], [0.27, 0.2], 4);
  slab(out, [7.42, Y, 15.3], [0.4, 0.34], 6);
  label(out, 'lavender', [5.72, Y, 15.1], 2.7);
});
/** the other side of the path */
const right = piece('garden round shrub', [0, 0, 0], 0, (out) => {
  // it grows in the lower yard and is as high as a person beside the path up here
  leafy(out, [0.75, ground(0.75, 11.9), 11.78], [3.5, 4.5, 2.6], '#b3d16c', { n: 380, k: 1.0, colors: ['#b9d873', '#cbe38e', '#9cc55c', '#e0c68c'], seed: 8, dab: 0.3, surf: 'round' }); // prettier-ignore
  const o = { inside: BEDS.corner };
  flower(out, 'rose.blush', [5.05, Y, 12.45], { k: 0.8, yaw: 2 });
  flower(out, 'rose.striped', [3.35, Y, 12.0], { k: 0.95, yaw: 1 });
  flower(out, 'rose.scarlet', [2.95, Y, 11.65], { k: 0.8, yaw: 4 });
  for (const [x, z] of [[5.05, 12.45], [3.35, 12.0], [2.95, 11.65]]) out.hard({ t: 'cup', c: [x, Y + 0.7, z], r: 0.28, h: 0.1, airy: 1 }, { s: 'roses' }); // prettier-ignore
  clump(out, 'aster.g', [4.15, 12.1], [0.45, 0.25], 4, o);
  clump(out, 'silver', [3.7, 12.6], [0.1, 0.05], 1, { ...o, k: 0.9, s: 'silver' });
  clump(out, 'santolina', [4.6, 12.55], [0.3, 0.1], 2, o);
  clump(out, 'cover', [3.8, 12.3], [1.2, 0.3], 10, o);
  clump(out, 'cushion', [2.75, 12.45], [0.3, 0.2], 4, { ...o, colors: ['#b070d8', '#fff2f6'] });
  // on the patio, and where the rocks leave a gap beside the top step
  potted(out, [10.94, 0.72, 17.18], 0.36, [['zinnia', '#ec3f7a', 0.8, 0.3], ['zinnia', '#fbc22c', 0.75, 0.4], ['nasturtium.fall', '#f4701c', 0.9, 0.6], ['basil', '#ffffff', 0.9, 0.5]], 4); // prettier-ignore
  slab(out, [3.05, Y - 0.1, 14.62], [0.42, 0.24], 9, { h: 0.12 });
  slab(out, [4.2, Y, 12.72], [0.4, 0.15], 7);
  slab(out, [3.1, Y, 12.72], [0.3, 0.14], 8);
  // the pots that stand on the steps of the house: rosemary and basil in the blue one
  potted(out, [6.16, 0.42, 12.64], 0.34, [['rosemary', '#ffffff', 1.25, 0.3], ['basil', '#ffffff', 1.5, 0.45], ['basil', '#ffffff', 1.3, 0.5], ['rosemary', '#ffffff', 1.1, 0.4]], 3); // prettier-ignore
  potted(out, [5.21, 0.68, 12.12], 0.42, [['geranium', '#e0342c', 1, 0.45], ['geranium', '#f0608a', 1, 0.5], ['nasturtium.fall', '#f8b524', 1, 0.55]], 5); // prettier-ignore
});
export const items = [bath, roses, feet, right];
