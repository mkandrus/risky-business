// What grows along the fence of the lower yard, in the shade of the poplars, and at the foot of the rocks under the roses. The tent, the swings and
// the rest down there: parts/lower.js
import { BEDS, LOW, clump, flower, leafy, piece } from '../../kit/index.js';
const poplars = piece('garden under the poplars', [0, 0, 0], 0, (out) => {
  const o = { inside: BEDS.poplars },
    bush = (x, z, size, c, q) => leafy(out, [x, LOW, z], size, c, q);
  bush(-20.0, 21.6, [1.7, 2.2, 1.2], '#7fa650', {
    seed: 31,
    n: 60,
    blooms: [['mophead', 8, ['#f6efe4', '#f0b4cc'], 0.8]],
  });
  bush(-12.6, 21.7, [1.9, 1.7, 1.2], '#5d8f45', {
    seed: 32,
    n: 66,
    blooms: [['mophead', 11, ['#8fa0e8', '#c79ae0'], 0.8]],
  });
  bush(-9.6, 21.8, [1.5, 2.6, 1.1], '#94b456', { seed: 33, n: 66 });
  bush(-4.4, 21.8, [1.8, 1.9, 1.0], '#4c7f42', { seed: 34, n: 70, kind: 'glossy', colors: ['#3f7a3c', '#528c44'] });
  clump(out, 'fern', [-17.2, 21.5], [0.9, 0.5], 6, o);
  clump(out, 'hosta', [-14.0, 20.8], [0.8, 0.45], 7, o);
  clump(out, 'fern', [-11.0, 21.5], [0.6, 0.45], 4, o);
  clump(out, 'hosta', [-7.6, 21.0], [1.0, 0.45], 8, o);
  clump(out, 'fern', [-6.3, 21.9], [0.7, 0.3], 4, o);
  clump(out, 'aster.g', [-10.6, 21.0], [0.6, 0.3], 5, { ...o, s: 'asters' });
  clump(out, 'goldenrod', [-3.0, 21.6], [0.5, 0.35], 5, o);
  clump(out, 'susan', [-5.6, 20.95], [0.6, 0.3], 6, { ...o, s: 'susans' });
  clump(out, 'coneflower', [-18.6, 20.4], [0.6, 0.3], 7, o);
  clump(out, 'cushion', [-3.6, 21.0], [0.7, 0.2], 6, { ...o, colors: ['#b070d8', '#fff2f6'] });
  clump(out, 'cover', [-11.5, 20.7], [8, 0.4], 34, o);
});
const west = piece('garden west fence', [0, 0, 0], 0, (out) => {
  const o = { inside: BEDS.west };
  leafy(out, [-21.2, LOW, 14.6], [1.1, 1.8, 1.5], '#6f9a48', {
    seed: 35,
    n: 50,
    blooms: [['star', 26, ['#fffaf0'], 1.1]],
  });
  leafy(out, [-21.3, LOW, 18.7], [0.9, 2.3, 1.3], '#8bad52', { seed: 36, n: 50 });
  clump(out, 'hollyhock', [-21.2, 16.7], [0.25, 0.5], 4, o);
  clump(out, 'salvia', [-20.7, 15.9], [0.3, 0.45], 6, o);
  clump(out, 'daisy', [-20.6, 17.3], [0.3, 0.5], 7, o);
  clump(out, 'coneflower', [-20.9, 20.1], [0.35, 0.5], 6, o);
  clump(out, 'cover', [-20.6, 17.0], [0.4, 2.6], 14, o);
});
/** along the rocks, on the side of the lower yard. Nothing at the foot of the steps or of the ramp */
const rocks = piece('garden foot of the rocks', [0, 0, 0], 0, (out) => {
  const g = (kind, x, z, rx, rz, n, o) => clump(out, kind, [x, z], [rx, rz], n, { y: LOW, ...o });
  g('fern', 3.0, 18.45, 0.4, 0.2, 3, { a: -0.7 });
  g('hosta', 4.0, 19.0, 0.45, 0.2, 4, { a: -0.4 });
  g('cushion', 5.0, 19.3, 0.5, 0.15, 5, { a: -0.25, colors: ['#8a5fd0', '#fff2f6'] });
  g('daisy', 2.0, 17.3, 0.2, 0.4, 5, { a: 0.4 });
  // in the cracks
  for (const [x, y, z, a, k] of [
    [2.35, -0.95, 17.0, -1.1, 0.9],
    [3.55, -1.2, 18.25, -0.7, 1],
    [5.0, -0.8, 18.75, -0.3, 0.9],
  ]) {
    // prettier-ignore
    flower(out, 'nasturtium.fall', [x, y, z], { k, yaw: a, color: '#f8b524' });
    flower(out, 'cover', [x, y, z], { k: 0.9, yaw: a });
  }
});
/** narrowed planter bed continuing along the south fence up the grassy ramp, enclosing the ramp-side poplars */
const ramp = piece('garden ramp border', [0, 0, 0], 0, (out) => {
  const o = { inside: BEDS.ramp };
  clump(out, 'fern', [0.8, 21.85], [1.4, 0.35], 6, o);
  clump(out, 'hosta', [4.2, 21.85], [1.5, 0.35], 7, o);
  clump(out, 'heuchera', [7.0, 21.7], [0.9, 0.3], 5, { ...o, s: 'coralbell' });
  clump(out, 'calendula', [9.8, 21.75], [1.1, 0.3], 6, { ...o, s: 'calendula' });
  clump(out, 'fern', [13.2, 21.85], [1.4, 0.35], 6, o);
  clump(out, 'hosta', [16.2, 21.85], [1.2, 0.35], 5, o);
  clump(out, 'squill', [6.0, 21.45], [3.5, 0.16], 10, { ...o, hard: 0 });
  clump(out, 'cover', [8.5, 21.75], [8.5, 0.35], 24, o);
});
export const items = [poplars, west, rocks, ramp];
