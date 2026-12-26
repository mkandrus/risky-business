// Everything that hangs over people's heads: lines of sari pennants, cables with bulbs, the banner between the two trees.
// Nothing lower than 3.4 m over the places in FREE. One example each: a line of pennants, a cable with bulbs, and the first card of the banner
import { DARK, MAPLE, bulbs, hang, pennants, piece, signs } from '../kit/index.js';
const sign = signs();
const lines = piece('flags lines', [0, 0, 0], 0, (out) => {
  pennants(out, [DARK[0], 5.2, DARK[1]], [34.9, 5.0, 0.6], 0.75, 4);
  bulbs(out, [MAPLE[0], 5.4, MAPLE[1]], [37.2, 5.0, 19.8], 0.7);
});
/** a card on the string between the trees. t: how far along, 0 at the dark tree. It reads from the lawn, so it looks to +x */
const card = (i, t) => {
  const [x, y, z] = hang([DARK[0] - 0.2, 3.7, DARK[1] - 0.3], [MAPLE[0], 3.7, MAPLE[1] + 0.3], 0.32)(t);
  return piece('flags card ' + i, [x, y - 0.2, z], 90, (out) => {
    sign(out, 'card:' + i, 0, 0, 0.012, 0.34, { board: '#f3ead2', t: 0.012, edge: 0.004, s: 'banner' });
  });
};
export const surf = { banner: { label: 'the banner', mat: 'cloth', call: true, risk: 3 } };
export const items = [lines, card(0, 0.1)];
