// Every word of the cave hotels, as people there write it. All in letters of the computer (PLAIN): the game's own have no ş ğ ı İ.
//   Nar Taş Evi  Pomegranate Stone House, a guest house we made up · Hoş geldiniz welcome · Kahvaltı breakfast · Çay tea
//   Çömlekçi potter · Topaçlar tops · Topaç Turnuvası a contest of tops · Bahçe garden · Teras terrace · Lambalı oda the room with the lamps
//   Balonlar balloons · Güvercinlik dovecote · Taze ekmek fresh bread · Zeytin olives · Peynir cheese · Bal honey · Simit ring of bread
//   with sesame · Domates tomatoes · Açık open
import { word, oval, poly, line, fill, plate, border, PIC, PLAIN } from '../kit/signs.js';
import { signer } from '../kit/draw.js';
const INK = '#3a2348', CREAM = '#fff6e6', MADDER = '#b8323f', SEA = '#1f7f88', SAFFRON = '#f2b03d', INDIGO = '#2c3f86', CLAY = '#c0603c', GREEN = '#4d8f62', // prettier-ignore
  put = (x, t, a, b, s, c, o) => word(x, t, a, b, s, c, { face: PLAIN, weight: 700, ...o }),
  /** a row of small diamonds, our own border */
  row = (x, x0, x1, y, s, cs) => { const n = Math.round((x1 - x0) / (s * 2.2)); for (let i = 0; i < n; i++) { const a = x0 + ((i + 0.5) * (x1 - x0)) / n; poly(x, [[a - s, y], [a, y - s], [a + s, y], [a, y + s]], cs[i % cs.length]); } }, // prettier-ignore
  /** a board that points somewhere. d: -1 left, 1 right */
  way = (t, d, c, up) => ({ w: 1.0, h: 0.24, k: 240, draw(x, W, H) {
    const e = H * 0.5, P = [[e, 0], [W, 0], [W, H], [e, H], [0, H / 2]];
    poly(x, d < 0 ? P : P.map(([a, b]) => [W - a, b]), c);
    put(x, t, W / 2 + (d < 0 ? e * 0.35 : -e * 0.35), H * 0.52, H * 0.5, CREAM, { max: W * 0.68 });
    if (up) { const a = d < 0 ? W * 0.91 : W * 0.09; poly(x, [[a - H * 0.17, H * 0.52], [a, H * 0.22], [a + H * 0.17, H * 0.52]], SAFFRON); x.fillRect(a - H * 0.06, H * 0.5, H * 0.12, H * 0.26); }
  } }); // prettier-ignore
/** a pomegranate, cut open */
const nar = (x, a, b, s) => {
  oval(x, a, b, s * 0.46, s * 0.44, MADDER);
  poly(x, [[a - s * 0.13, b - s * 0.4], [a - s * 0.19, b - s * 0.64], [a - s * 0.06, b - s * 0.53], [a, b - s * 0.67], [a + s * 0.06, b - s * 0.53], [a + s * 0.19, b - s * 0.64], [a + s * 0.13, b - s * 0.4]], MADDER); // prettier-ignore
  oval(x, a + s * 0.06, b + s * 0.02, s * 0.3, s * 0.31, '#ffe3b8');
  for (let i = 0; i < 9; i++) { const t = i * 2.4, r = s * 0.075 * Math.sqrt(i) * 1.15; oval(x, a + s * 0.06 + Math.cos(t) * r, b + s * 0.02 + Math.sin(t) * r, s * 0.06, s * 0.07, i % 2 ? '#e8485a' : '#d13048', t); } // prettier-ignore
};
export const SIGNS = {
  otel: { w: 2.3, h: 0.5, k: 240, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.12, MADDER, 0.05);
    nar(x, W * 0.1, H * 0.56, H * 0.62);
    put(x, 'Nar Taş Evi', W * 0.56, H * 0.52, H * 0.56, MADDER, { max: W * 0.74 });
  } },
  hosgeldiniz: { w: 1.5, h: 0.34, k: 240, draw(x, W, H) {
    plate(x, W, H, SEA, 0.14, CREAM, 0.06);
    put(x, 'Hoş geldiniz', W / 2, H * 0.52, H * 0.52, CREAM, { max: W * 0.84 });
  } },
  topaclar: { w: 1.7, h: 0.42, k: 240, draw(x, W, H) {
    plate(x, W, H, MADDER, 0.14, SAFFRON, 0.06);
    PIC.top(x, W * 0.13, H * 0.46, H * 0.62, SAFFRON, CREAM);
    put(x, 'Topaçlar', W * 0.57, H * 0.52, H * 0.6, CREAM, { max: W * 0.7 });
  } },
  turnuva: { w: 0.62, h: 0.86, k: 250, draw(x, W, H) {
    fill(x, W, H, INDIGO);
    border(x, W, H, SAFFRON, W * 0.025);
    put(x, 'Topaç', W / 2, H * 0.14, H * 0.13, CREAM, { max: W * 0.8 });
    put(x, 'Turnuvası', W / 2, H * 0.27, H * 0.1, CREAM, { max: W * 0.8 });
    PIC.top(x, W * 0.34, H * 0.5, W * 0.5, '#e8485a', CREAM);
    PIC.top(x, W * 0.66, H * 0.63, W * 0.5, SAFFRON, SEA);
    put(x, 'terasta', W / 2, H * 0.88, H * 0.08, SAFFRON, { max: W * 0.8 });
  } },
  kahvalti: { w: 0.66, h: 0.96, k: 250, draw(x, W, H) {
    fill(x, W, H, '#33405a');
    border(x, W, H, '#c98a4c', W * 0.04);
    put(x, 'Kahvaltı', W / 2, H * 0.14, H * 0.12, SAFFRON, { max: W * 0.8 });
    [['Zeytin', '#6b8f45'], ['Peynir', '#fff8ea'], ['Bal', '#f2b03d'], ['Domates', '#e8503c'], ['Simit', '#d9853c'], ['Çay', '#c8401f']].forEach(([t, c], i) => { const y = H * (0.3 + i * 0.112); oval(x, W * 0.2, y, W * 0.05, W * 0.05, c); put(x, t, W * 0.32, y, H * 0.078, CREAM, { align: 'left', max: W * 0.55 }); });
  } },
  comlekci: { w: 1.5, h: 0.4, k: 240, draw(x, W, H) {
    plate(x, W, H, CLAY, 0.14, CREAM, 0.05);
    put(x, 'Çömlekçi', W / 2, H * 0.52, H * 0.58, CREAM, { max: W * 0.82 });
  } },
  ekmek: { w: 0.8, h: 0.3, k: 240, draw(x, W, H) {
    plate(x, W, H, SAFFRON, 0.16, INK, 0.05);
    put(x, 'Taze ekmek', W / 2, H * 0.52, H * 0.42, INK, { max: W * 0.84 });
  } },
  cay: { w: 0.52, h: 0.62, k: 240, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.12, MADDER, 0.04);
    // the glass everybody here drinks it from
    const a = W / 2, s = H * 0.24, b = H * 0.38;
    poly(x, [[a - s * 0.52, b - s], [a + s * 0.52, b - s], [a + s * 0.3, b - s * 0.1], [a + s * 0.5, b + s * 0.62], [a + s * 0.3, b + s * 0.86], [a - s * 0.3, b + s * 0.86], [a - s * 0.5, b + s * 0.62], [a - s * 0.3, b - s * 0.1]], '#c8401f');
    oval(x, a, b - s, s * 0.52, s * 0.1, '#f0a878');
    oval(x, a, b + s * 0.94, s * 0.9, s * 0.14, SEA);
    put(x, 'Çay', a, H * 0.83, H * 0.2, MADDER, { max: W * 0.8 });
  } },
  lambali: { w: 1.1, h: 0.3, k: 240, draw(x, W, H) {
    plate(x, W, H, SEA, 0.16, SAFFRON, 0.06);
    put(x, 'Lambalı oda', W / 2, H * 0.52, H * 0.46, CREAM, { max: W * 0.84 });
  } },
  guvercinlik: { w: 0.98, h: 0.26, k: 240, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.16, SEA, 0.06);
    put(x, 'Güvercinlik', W / 2, H * 0.52, H * 0.48, SEA, { max: W * 0.84 });
  } },
  balonlar: { w: 1.1, h: 0.44, k: 240, draw(x, W, H) {
    plate(x, W, H, INDIGO, 0.14, CREAM, 0.05);
    oval(x, W * 0.17, H * 0.4, H * 0.24, H * 0.25, '#e8485a');
    oval(x, W * 0.17, H * 0.4, H * 0.1, H * 0.25, SAFFRON);
    poly(x, [[W * 0.17 - H * 0.17, H * 0.57], [W * 0.17 + H * 0.17, H * 0.57], [W * 0.17 + H * 0.05, H * 0.72], [W * 0.17 - H * 0.05, H * 0.72]], '#e8485a');
    x.fillStyle = '#d99a5c';
    x.fillRect(W * 0.17 - H * 0.055, H * 0.76, H * 0.11, H * 0.09);
    put(x, 'Balonlar', W * 0.62, H * 0.52, H * 0.42, CREAM, { max: W * 0.62 });
  } },
  simit: { w: 0.86, h: 0.26, k: 260, draw(x, W, H) {
    plate(x, W, H, CREAM, 0.2, SAFFRON, 0.08);
    for (const a of [0.13, 0.87]) oval(x, W * a, H * 0.5, H * 0.27, H * 0.27, '#c8742f'), oval(x, W * a, H * 0.47, H * 0.23, H * 0.22, '#e0954a'), oval(x, W * a, H * 0.5, H * 0.1, H * 0.1, CREAM);
    put(x, 'Simit', W / 2, H * 0.52, H * 0.62, MADDER, { max: W * 0.5 });
  } },
  acik: { w: 0.36, h: 0.2, k: 260, draw(x, W, H) {
    plate(x, W, H, GREEN, 0.2, CREAM, 0.07);
    put(x, 'Açık', W / 2, H * 0.52, H * 0.54, CREAM, { max: W * 0.8 });
  } },
  'to-breakfast': way('Kahvaltı', -1, MADDER, 1),
  'to-terrace': way('Teras', -1, SEA, 1),
  'to-garden': way('Bahçe', 1, GREEN),
  'to-balloons': way('Balonlar', 1, INDIGO),
  // a painted board over the arches: the valley as the children of the house see it
  vadi: { w: 2.6, h: 0.5, k: 200, draw(x, W, H) {
    fill(x, W, H, '#f6cfa0');
    for (const [a, s, c] of [[0.05, 0.7, '#e8a58c'], [0.2, 0.9, '#f0bfa0'], [0.34, 0.6, '#d98f86'], [0.62, 0.85, '#e8a58c'], [0.78, 0.65, '#f0bfa0'], [0.95, 0.9, '#d98f86']]) poly(x, [[W * a - H * 0.5, H], [W * a - H * 0.16, H * (1 - s * 0.72)], [W * a, H * (1 - s)], [W * a + H * 0.2, H * (1 - s * 0.6)], [W * a + H * 0.5, H]], c), oval(x, W * a, H * 0.72, H * 0.05, H * 0.08, INK);
    for (const [a, b, c] of [[0.13, 0.28, '#e8485a'], [0.45, 0.4, SEA], [0.53, 0.22, SAFFRON], [0.87, 0.26, INDIGO]]) oval(x, W * a, H * b, H * 0.13, H * 0.15, c), line(x, [[W * a, H * (b + 0.15)], [W * a, H * (b + 0.24)]], INK, H * 0.03);
    row(x, 0, W, H * 0.95, H * 0.05, [MADDER, SEA, INDIGO]);
  } },
}; // prettier-ignore
export const sign = signer(SIGNS);
