// The patio: dance floor in the middle (FREE.patio stays empty), DJ in the corner by the house steps, dessert table along the lawn side, the long
// dinner table under the parasol towards the stone steps. The pergola, its two lamps and its strings of bulbs belong to the house.
// One example: a stretch of the dessert table, cloth in broad stripes, with bottles of flowers
import { bouquet, clothTable, piece } from '../kit/index.js';
const dessert = piece('patio dessert', [17.75, 0, 9.4], 90, (out) => {
  clothTable(out, [2.3, 0.95, 0.98], 'sari stripe', { drop: 0.8, seed: 2 });
  for (const [x, z, s] of [[-0.8, 0.1, 1], [-0.35, -0.2, 2], [0.7, 0.05, 3]]) bouquet(out, [x, 0.98, z], { seed: s, h: 0.34 }); // prettier-ignore
}); // prettier-ignore
export const surf = {};
export const items = [dessert];
