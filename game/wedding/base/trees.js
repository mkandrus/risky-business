// Everything that stood bare or in snow, in leaf. The same places as in winter, but for the two trees with the banner: those stand where they stood
// that day. Flowers, roses and everything in the beds: parts/garden.js, parts/lower.js, parts/front.js
import { piece } from '../../js/rip/cities/kit/build.js';
import { conifer, foot, shrub, tree } from '../kit/trees.js';
import { BED, DARK, MAPLE, S, ground } from '../plan.js';
const on = (x, z, d = 0) => [S(x), ground(S(x), S(z)) + d, S(z)],
  /** a tree or a group. Leaves overhead don't stop anybody: place.js lets people through them */
  one = (id, draw, o) => piece('plant ' + id, [0, 0, 0], 0, draw, { surf: 'leaves', cell: 'plant ' + id, ...o });
export const surf = {
  tree: { label: 'a tree', mat: 'wood', call: true, risk: 2 },
  leaves: { label: 'the leaves', mat: 'cloth', call: true, risk: 1 },
  maple: { label: 'the golden maple', mat: 'wood', call: true, risk: 2 },
  oak: { label: 'the dark tree', mat: 'wood', call: true, risk: 2 },
  acer: { label: 'the green maple', mat: 'wood', call: true, risk: 2 },
  locust: { label: 'the old leaning tree', mat: 'wood', call: true, risk: 2 },
  poplar: { label: 'a poplar', mat: 'wood', call: true, risk: 2 },
};
const patio = one('patio', (out) => {
  const [a, b] = MAPLE,
    [c, d] = DARK;
  tree(out, [a, 0, b], { h: 10.4, w: 7.4, clear: 3.5, n: 11, r: 0.24, bark: '#b5a896', color: '#f3e04a', color2: '#fbef8e', share: 0.5, seed: 5, lean: [0.5, 0.2], s: 'maple' }); // prettier-ignore
  tree(out, [c, 0, d], { h: 11, w: 8.2, clear: 3.6, n: 12, r: 0.27, bark: '#5f5048', color: '#4b7d3f', color2: '#639346', share: 0.3, seed: 9, lean: [0.3, 0.4], s: 'oak' }); // prettier-ignore
  foot(out, a, 0, b, 0.95);
  foot(out, c, 0, d, 1.0);
});
const lawn = one('lawn', (out) => {
  // beside the arbour, with a mottled trunk; two more in the long bed; one at the top of the ramp
  tree(out, [20.9, 0, -6.5], {
    h: 14.5,
    w: 8,
    clear: 4.6,
    n: 11,
    r: 0.27,
    bark: '#cbbfa8',
    color: '#6f9c43',
    color2: '#88b150',
    seed: 3,
  });
  foot(out, 20.9, 0, -6.5, 0.9);
  tree(out, on(20.7, -1.75), {
    h: 10.5,
    w: 5.6,
    clear: 3.9,
    n: 8,
    r: 0.16,
    bark: '#d9d0c2',
    color: '#7ea848',
    color2: '#98bd5c',
    seed: 12,
  });
  tree(out, on(26.2, 1.35), {
    h: 11.5,
    w: 6,
    clear: 4.1,
    n: 8,
    r: 0.17,
    bark: '#d3cabb',
    color: '#6b9a44',
    color2: '#85ac52',
    seed: 14,
  });
  tree(out, on(13.3, 16.0), { h: 9, w: 5.2, clear: 3.5, n: 7, r: 0.17, bark: '#a99a86', color: '#5d8c40', seed: 21 });
  // the old one behind the rock leans in over it and over the lawn: thin feathery layers
  tree(out, [41.55, 0, 21.65], { h: 9.6, w: 8.6, clear: 3.8, n: 10, stems: 3, r: 0.27, lean: [-1.7, -1.3], flat: 1, bark: '#a08c78', color: '#94b352', color2: '#b3c96c', share: 0.45, seed: 7, dab: 0.42, s: 'locust' }); // prettier-ignore
  conifer(out, on(33.6, 18.6), [4.4, 12.5], { seed: 4 });
});
const north = one('north', (out) => {
  for (const [i, x] of [9.0, 10.6, 12.2, 13.8, 15.2].entries()) conifer(out, [x, BED, -10.0], [0.9, 1.85 + (i % 2) * 0.35], { seed: i + 30, color: '#7fae5c' }); // prettier-ignore
});
const low = one('low', (out) => {
  const [ax, az] = [-6.8, 12.8],
    ay = ground(ax, az);
  tree(out, [ax, ay, az], { h: 9.6, w: 7.8, clear: 3.0, n: 12, r: 0.2, bark: '#8f7d6b', color: '#86bb3c', color2: '#a9cf52', share: 0.4, seed: 6, lean: [-0.5, 0.7], s: 'acer' }); // prettier-ignore
  foot(out, ax, ay, az, 0.85);
  for (const [x, z, h, i] of [[-13.8, 15.5, 21, 1], [-11.6, 15.9, 19.5, 2], [6.2, 15.95, 22.5, 3], [8.4, 16.05, 21, 4]]) tree(out, on(x, z), { column: 1, h, w: 2.7, clear: 2.7, n: 6, r: 0.2, bark: '#a59a86', color: '#4f7f42', color2: '#6a9850', share: 0.25, seed: i + 40, dab: 0.5, s: 'poplar' }); // prettier-ignore
});
const front = one('front', (out) => {
  tree(out, on(0.95, -12.85), {
    h: 13,
    w: 5.4,
    clear: 4,
    n: 9,
    r: 0.19,
    bark: '#efebe4',
    color: '#a3cc55',
    color2: '#bfdc6c',
    seed: 17,
  });
  tree(out, on(-3.46, -9.98), {
    h: 10,
    w: 4.4,
    clear: 3.6,
    n: 8,
    r: 0.14,
    bark: '#efebe4',
    color: '#add25c',
    color2: '#c6df74',
    seed: 18,
  });
  tree(out, [6.75, ground(6.75, -14.6), -14.6], {
    h: 7,
    w: 4.2,
    clear: 2.9,
    n: 7,
    r: 0.13,
    bark: '#6f5f54',
    color: '#7a3f4a',
    color2: '#93505a',
    share: 0.35,
    seed: 19,
  });
  conifer(out, on(-3.3, -12.8), [3.2, 8.6], { seed: 5, color: '#8fc06a', color2: '#b4d67f', share: 0.35 }); // the front lies in the shade of the house: lighter than they are
  foot(out, ...on(-3.3, -12.8), 0.9);
  foot(out, 6.75, ground(6.75, -14.6), -14.6, 0.7);
  conifer(out, [6.85, ground(6.85, -13.2), -13.2], [1.1, 2.3], {
    seed: 6,
    color: '#9cc872',
    color2: '#bddb88',
    share: 0.35,
  });
  foot(out, 6.85, ground(6.85, -13.2), -13.2, 0.55);
  for (const [x, z, w, h, c, s] of [[-5.25, -8.2, 1.5, 2.1, '#86bd55', 1], [-5.3, -13.6, 1.7, 1.8, '#93c65a', 2], [-3.85, -8.36, 1.2, 1.5, '#a9cf62', 3], [-2.7, -8.32, 1.1, 1.3, '#7fb65a', 4], [-1.62, -8.3, 1.2, 1.6, '#9acb5c', 5], [-1.9, -9.6, 1.1, 0.85, '#76ad52', 6]]) shrub(out, on(x, z, -0.04), [w, h, w * 0.9], c, { seed: s + 60 }); // prettier-ignore
  shrub(out, [S(-11.45), S(0.55), S(-5.6)], [0.8, 0.9, 0.8], '#5d8b44', { seed: 71 });
});
/** the gardens all round: nobody gets there */
const far = one('far', (out) => {
  const T = [[-19, 8, 14], [-20, 14, 12], [-18.8, 3, 13], [-9, 19.5, 11], [-3, 20, 15], [13, 20.5, 11], [24, 19.8, 14], [-33, -13, 9], [8, -31, 9], [-30, -46, 11], [12, -37, 10], [30, -13, 11], [36.5, 10.5, 11], [-37.5, -21, 9], [20, -11.5, 10], [35.5, 3, 12], [-24, -8, 10], [3, 21, 12], [18.5, 20.8, 10]]; // prettier-ignore
  T.forEach(([x, z, h], i) => out.plant({ kind: 'tree', at: [S(x), 0, S(z)], size: [h * 0.62, h, h * 0.6], color: ['#5f8d44', '#7a9f4d', '#4d7b42', '#8aab56'][i % 4], color2: '#a4b95f', share: 0.2, trunk: '#6f6056', seed: i + 80, far: 1 })); // prettier-ignore
  for (const [x, z, h, i] of [[-34, -8, 12, 1], [34, -22, 13, 2], [4, -46, 9.5, 3], [-44, -40, 12, 4], [20, 30, 14, 5], [-28, 24, 13, 6]]) conifer(out, [S(x), 0, S(z)], [h * 0.42, h], { seed: i }); // prettier-ignore
});
export const items = [patio, lawn, north, low, front, far];
