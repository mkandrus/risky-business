// Every word in the mall. All shops are invented. Plain English as it stands over shops in Utah, painted as fat shaded letters and neat small boards.
//   Sego: the white lily of this valley, the flower of Utah, and the name of the mall
import { word, bow, oval, poly, line, fill, plate, border, rays, PIC, SERIF } from '../kit/signs.js';
import { signer } from '../kit/draw.js';
const INK = '#1e1b45',
  CREAM = '#fff1d6',
  RED = '#d8402f',
  BUTTER = '#ffd56b',
  PINK = '#e8447a',
  TEAL = '#1f7f78',
  PLUM = '#4b3a78',
  { PI, sin, cos } = Math;
/** letters on their own, with a coloured side */
const shop = (text, c, side, o = {}) => ({ w: o.w || 3, h: o.h || 0.56, k: 220, draw: (x, W, H) => word(x, text, W / 2, H * 0.5, H * (o.s || 0.86), c, { side, fat: o.fat ?? 0.06, max: W * 0.94, face: o.face, weight: o.weight, style: o.style }) }); // prettier-ignore
/** the lily: three petals and a gold heart */
export const lily = (x, a, b, s, c = CREAM) => {
  for (let i = 0; i < 3; i++) PIC.leaf(x, a + cos((i / 3) * 2 * PI - PI / 2) * s * 0.27, b + sin((i / 3) * 2 * PI - PI / 2) * s * 0.27, s * 0.62, c, (i / 3) * 2 * PI); // prettier-ignore
  oval(x, a, b, s * 0.13, s * 0.13, '#f7a63f');
  oval(x, a, b, s * 0.06, s * 0.06, '#b8504c');
};
/** what a counter sells, big enough to read from the table. No prices */
const menu =
  (title, L, back, ink, head = ink) =>
  (x, W, H) => {
    fill(x, W, H, back);
    word(x, title, W / 2, H * 0.13, H * 0.15, head, { max: W * 0.84, fat: 0.05 });
    L.forEach(([t, c], i) => {
      const y = H * (0.32 + (i * 0.66) / L.length);
      oval(x, W * 0.1, y, W * 0.035, W * 0.035, c);
      word(x, t, W * 0.18, y, H * 0.105, ink, { align: 'left', max: W * 0.76 });
    });
  };
export const SIGNS = {
  coats: shop('Warm Things', CREAM, '#8f2f4a', { w: 3.2 }),
  sweets: shop('Sugar Drawer', CREAM, '#a02460', { w: 3.4 }),
  books: shop('Page & Lamp', BUTTER, '#1f2f63', { w: 3.2, face: SERIF, weight: 700, fat: 0.02 }),
  fish: shop('Little Fins', CREAM, '#17587c', { w: 2.9 }),
  soda: shop('Soda & Cream', PINK, CREAM, { w: 2.9 }),
  fry: shop('Fry Sauce', CREAM, '#8f2f1f', { w: 2.6 }),
  cups: shop('Noodle Cup', CREAM, '#1f5a58', { w: 2.7 }),
  arcade: shop('Pixel Barn', '#8fe3cf', '#b03a8f', { w: 3.8, h: 0.66 }),
  pizza: shop('Golden Slice', BUTTER, '#8f2f1f', { w: 3.0 }),
  tops: shop('Spin Around', CREAM, '#2a2092', { w: 3.6, h: 0.6 }),
  records: shop('Side B', INK, BUTTER, { w: 1.9 }),
  shoes: shop('Lace Up', CREAM, '#17587c', { w: 2.4 }),
  quilts: shop('Nine Patch', CREAM, '#7a2f5a', { w: 3.2, face: SERIF, weight: 700, fat: 0.02 }),
  hair: shop('Good Hair Day', CREAM, '#1f5a58', { w: 3.3 }),
  pretzel: { w: 2.3, h: 0.44, k: 240, draw: (x, W, H) => word(x, 'Twist & Salt', W / 2, H * 0.5, H * 0.84, CREAM, { side: '#8a4f3e', fat: 0.05, max: W * 0.95 }) },
  cocoa: { w: 1.7, h: 0.36, k: 250, draw: (x, W, H) => word(x, 'Hot cocoa', W / 2, H * 0.5, H * 0.84, CREAM, { side: '#5e2f3a', fat: 0.05, max: W * 0.95 }) },
  booth: { w: 1.5, h: 0.3, k: 260, draw: (x, W, H) => word(x, 'Photos', W / 2, H * 0.5, H * 0.86, INK, { fat: 0.03, max: W * 0.9 }) },
  sodamenu: { w: 1.5, h: 0.7, k: 260, draw: menu('Mix your own', [['Cola, coconut, lime', '#8a4f3e'], ['Root beer, vanilla', '#c9834a'], ['Orange, cream', '#ff9f4a']], '#fff1d6', PLUM, PINK) },
  frymenu: { w: 1.5, h: 0.7, k: 260, draw: menu('Today', [['Burger and fries', '#c9753a'], ['Sweet potato fries', '#f08a3a'], ['Extra fry sauce', '#f7a08a']], '#8f2f3a', CREAM, BUTTER) },
  cupsmenu: { w: 1.5, h: 0.7, k: 260, draw: menu('Pick a cup', [['Chicken and corn', BUTTER], ['Mushroom', '#c9a48a'], ['Tofu and greens', '#8fc06a']], '#1f6f68', CREAM, BUTTER) },
  pizzamenu: { w: 1.5, h: 0.7, k: 260, draw: menu('By the slice', [['Cheese', BUTTER], ['Pepperoni', RED], ['Pineapple', '#f7c63f']], '#fff1d6', '#7a2f3a', RED) },
  store: shop('Thimble & Pine', PLUM, '#e8c89a', { w: 4.9, h: 0.74, face: SERIF, weight: 700, fat: 0.02 }),
  library: { w: 2.6, h: 0.5, k: 210, draw(x, W, H) {
    PIC.book(x, W * 0.1, H * 0.5, H * 0.8, BUTTER, CREAM);
    word(x, 'Library', W * 0.58, H * 0.5, H * 0.84, CREAM, { side: '#1f3f63', fat: 0.05, max: W * 0.76 });
  } },
  violins: shop('Violin lessons', BUTTER, '#6d2f3a', { w: 2.9, h: 0.44, face: SERIF, weight: 700, fat: 0.02 }),
  dance: shop('Dance studio', CREAM, '#a02460', { w: 2.7, h: 0.44 }),
  candles: shop('Candle Room', BUTTER, '#3a2a68', { w: 2.7, h: 0.46 }),
  yarn: shop('Yarn Bowl', CREAM, '#1f5a48', { w: 2.3, h: 0.46 }),
  glasses: shop('Clear View', CREAM, '#2a2092', { w: 2.4, h: 0.46 }),
  climb: shop('Red Rock Gym', CREAM, '#7a2f3a', { w: 3.1, h: 0.5 }),
  plan: { w: 1.28, h: 1.6, k: 230, draw(x, W, H) {
    fill(x, W, H, '#2b2458');
    word(x, 'Sego Court', W / 2, H * 0.075, H * 0.085, BUTTER, { max: W * 0.8, fat: 0.05 });
    const k = W / 47, X = (u) => W / 2 + u * k, Y = (v) => H * 0.6 + v * k, R = (a, b, c, d, f) => { x.fillStyle = f; x.fillRect(X(a), Y(b), (c - a) * k, (d - b) * k); };
    for (const [a, b, c, d] of [[-9, -9, 9, 9], [-3.6, 9, 3.6, 17], [-3.6, -15, 3.6, -9], [-15, -3.6, -9, 3.6], [-21, -5.6, -14.5, 5.6], [9, -3.6, 12, 3.6]]) R(a, b, c, d, '#ffe6c2');
    R(-6.8, -25.5, 6.8, -14.6, '#8fd0a0'), R(12, -7.6, 21, 7.6, '#ff9f7a'), R(-19.4, -5.6, -16.2, 5.6, '#6fc4dc'), R(-19.6, -1.3, -16, 1.3, '#b9703f');
    [[-9, -11.6, -3.6, -9, '#2f55a0'], [3.6, -11.6, 9, -9, '#3f4bd1'], [-14.5, -7.6, -9, -3.6, '#e8447a'], [-14.5, 3.6, -9, 6, '#c9593f'], [-6, 9, -3.6, 14.4, '#c2406a'], [3.6, 9, 6, 15, '#46a981'], [-9, 9, -6.2, 11.4, '#2f74b5'], [6.2, 9, 9, 11.4, '#b8504c'], [3.6, -14.6, 9.6, -11.8, '#6a4ac0'], [-6, -14.6, -3.6, -11.8, '#1f8f9a'], [-23, -5.6, -21, 5.6, '#a99fd0']].forEach((q) => R(...q));
    for (const [a, b] of [[-4.6, -4.6], [4.6, -4.6], [4.6, 4.6], [-4.6, 4.6]]) R(a - 0.8, b - 0.8, a + 0.8, b + 0.8, '#b9703f');
    oval(x, X(0), Y(0), k * 2.4, k * 2.4, '#5f9a6a'), oval(x, X(0), Y(0), k * 1.3, k * 1.3, CREAM);
    poly(x, [[X(-3), Y(-24.5)], [X(-6), Y(-18)], [X(0), Y(-18)]], '#d9604a');
    const S = H * 0.044;
    word(x, 'Tree house', X(0), Y(-27), S, CREAM, { max: W * 0.5 }), word(x, 'Food', X(16.5), Y(0), S, INK, { max: k * 8 });
    word(x, 'Stream', X(-17.8), Y(-7.6), S, CREAM, { max: W * 0.3 }), word(x, 'Doors', X(0), Y(18.8), S, CREAM, { max: W * 0.3 });
    oval(x, X(-2.7), Y(8.2), k * 1.0, k * 1.0, RED), word(x, 'You are here', X(0), Y(11.8), S * 0.92, RED, { max: k * 7 });
  } },
  notes: { w: 1.0, h: 0.8, k: 300, draw(x, W, H) {
    fill(x, W, H, '#e0ae74');
    const N = (a, b, w, h, c, t, L) => { x.save(), x.translate(W * a, H * b), x.rotate(t), (x.fillStyle = c), x.fillRect((-w * W) / 2, (-h * H) / 2, w * W, h * H), oval(x, 0, -h * H * 0.42, W * 0.013, W * 0.013, RED), L.forEach((s, i) => word(x, s, 0, h * H * (-0.14 + i * 0.27), h * H * 0.21, INK, { max: w * W * 0.86 })), x.restore(); };
    N(0.24, 0.27, 0.4, 0.4, CREAM, -0.05, ['Lost: one', 'red mitten']);
    N(0.72, 0.25, 0.44, 0.38, '#ffe08a', 0.04, ['Ice skating', 'Friday at 6']);
    N(0.28, 0.74, 0.44, 0.38, '#bfe4f2', 0.05, ['Skis to give', 'away. Small.']);
    N(0.75, 0.73, 0.38, 0.42, '#ffc4d0', -0.04, ['Found: a', 'left mitten']);
  } },
  coins: { w: 2.0, h: 0.3, k: 230, draw(x, W, H) {
    fill(x, W, H, CREAM);
    word(x, 'Your coins buy library books', W / 2, H * 0.52, H * 0.6, PLUM, { max: W * 0.92 });
  } },
  // the hall as it was: a photograph in two browns
  photo: { w: 1.56, h: 0.94, k: 230, draw(x, W, H) {
    fill(x, W, H, '#fff3dc');
    x.save(), x.translate(W * 0.04, H * 0.06), x.scale(0.92, 0.76);
    fill(x, W, H, '#e8c49a');
    poly(x, [[0, 0], [W * 0.34, H * 0.3], [W * 0.34, H * 0.62], [0, H]], '#c99a78'), poly(x, [[W, 0], [W * 0.66, H * 0.3], [W * 0.66, H * 0.62], [W, H]], '#d9ac86');
    poly(x, [[0, H], [W * 0.34, H * 0.62], [W * 0.66, H * 0.62], [W, H]], '#a87a68');
    for (const [a, b] of [[0.08, 0.17], [0.21, 0.27]]) poly(x, [[W * a, H * (0.28 + a * 0.4)], [W * b, H * (0.28 + b * 0.4)], [W * b, H * (0.86 - b * 0.7)], [W * a, H * (0.94 - a * 0.7)]], '#f4dcb8');
    for (const [a, b] of [[0.83, 0.92], [0.73, 0.79]]) poly(x, [[W * a, H * 0.36], [W * b, H * 0.32], [W * b, H * 0.88], [W * a, H * 0.76]], '#f4dcb8');
    oval(x, W * 0.5, H * 0.8, W * 0.17, H * 0.1, '#7a5560'), oval(x, W * 0.5, H * 0.785, W * 0.145, H * 0.075, '#f4e2cc');
    for (const u of [-0.07, 0, 0.07]) line(x, [[W * 0.5, H * 0.78], [W * (0.5 + u * 0.6), H * 0.42], [W * (0.5 + u), H * 0.76]], '#fff8ea', W * 0.01);
    x.restore();
    word(x, 'The fountain, 1983', W / 2, H * 0.91, H * 0.1, '#7a5560', { max: W * 0.7, face: SERIF, weight: 700 });
  } },
}; // prettier-ignore
export const sign = signer(SIGNS);
export { INK, TEAL, bow, line, border, rays, plate };
