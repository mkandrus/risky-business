// The front garden: BEDS.porch, .birch and .door, pots on the steps, the vine on the porch. It rises to the porch: ground(x, z) knows.
// One example: hydrangeas on a shrub before the porch, ferns at its foot
import { blooms, drift, ground, piece, shrub } from '../kit/index.js';
const at = [-6.35, -12.3];
const bush = piece('front hydrangea', [0, 0, 0], 0, (out) => {
  const [x, z] = at,
    y = ground(x, z);
  shrub(out, [x, y, z], [1.7, 1.25, 1.4], '#5d9248', { seed: 4 });
  blooms(out, 'mophead', [x, y, z], [1.8, 1.3, 1.5], 15, { seed: 4 });
  drift(out, 'fern', { path: [[x - 1.1, z - 1.1], [x + 0.9, z - 1.2]], w: 0.7 }, 5, { seed: 6 }); // prettier-ignore
}, { surf: 'leaves' }); // prettier-ignore
export const surf = {};
export const items = [bush];
