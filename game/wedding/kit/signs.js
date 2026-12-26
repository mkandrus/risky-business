// Pictures drawn on a canvas that everybody may use. A part brings its own in `signs`. How: js/rip/cities/kit/signs.js
//   sign(out, name, x, y, z, w, { board: colour })      on a front that looks to +z, w metres wide. See signs() in index.js
import { fill, oval, PIC, word, SERIF } from '../../js/rip/cities/kit/signs.js';
const card = (c, draw) => ({ w: 0.3, h: 0.3, k: 200, draw: (x, W, H) => (fill(x, W, H, c), draw(x, W, H)) });
/** the cards of the banner. 'card:0' to 'card:16': HAPPY, a leaf, TANDRUS, a leaf, DAY */
export const BANNER = [...'HAPPY*TANDRUS*DAY'];
const COLORS = ['#d8352f', '#2f8f5a', '#ef7d2f', '#2f62b8', '#f0b02a', '#7a4aa8', '#8a9430', '#b02050', '#1f9a9a', '#e0528a', '#d8602a', '#3a7f4a', '#3a56c0', '#eaa21f', '#6f3f98', '#c02f3a', '#5f8f2f']; // prettier-ignore
export const SIGNS = Object.fromEntries(
  BANNER.map((l, i) => [
    'card:' + i,
    card(COLORS[i], (x, W, H) => {
      if (l !== '*') return void word(x, l, W / 2, H / 2, H * 0.78, '#fffdf4', { face: SERIF, weight: 700 });
      oval(x, W / 2, H / 2, W * 0.36, H * 0.36, '#fffdf4');
      for (const [a, b, t] of [[0.5, 0.4, 0], [0.4, 0.52, -0.9], [0.6, 0.52, 0.9], [0.5, 0.62, 0]]) PIC.leaf(x, a * W, b * H, H * 0.24, '#4f9a45', t); // prettier-ignore
    }),
  ]),
);
