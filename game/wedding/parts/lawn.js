// The lawn: big tables, little tables, blankets, the drinks, the photo line. The fire corner beside the rock is there already: sofa, two armchairs, a
// two-seater and the square fire table (tools/wedding/build.mjs). FREE.lawn stays empty.
// One example: a table with a cloth, a runner and chairs that don't match, and a blanket with a cushion
import { blanket, bouquet, clothTable, cushion, piece, seats } from '../kit/index.js';
const table = piece('lawn table 1', [21.4, 0, 15.6], 8, (out) => {
  clothTable(out, [2.5, 1.15, 0.99], 'gingham red', { drop: 0.42, runner: ['patchwork', 0.5], seed: 1 });
  bouquet(out, [0.3, 0.995, 0.05], { seed: 5, h: 0.34 });
  seats(out, [2.5, 1.15], [['wicker'], ['folding'], ['folding'], ['wood'], ['wicker'], ['wood', { c: '#2f62b8' }]], 2); // prettier-ignore
}); // prettier-ignore
const rug = piece('lawn blanket 1', [25.2, 0, 2.6], -14, (out) => {
  blanket(out, [2.7, 2.0], 'crimson', { seed: 2 });
  cushion(out, [0.8, 0.03, -0.4], [0.62, 0.2, 0.42], 'check blue', { yaw: 0.4 });
});
export const surf = {};
export const items = [table, rug];
