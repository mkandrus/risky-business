// What colour is a thing in shadow? A painter does not multiply by grey: orange turns magenta-red, yellow burnt orange, white lilac.
// That choice is made here, once, as pairs of swatches ("this colour, in the light" -> "the same thing, in shade"). Every colour in
// between is mixed from its nearest swatches, and the result is baked into a small 3D table the materials look up. Change a pair in
// the editor and the whole game is repainted.
import { T, define } from '../tuning.js';

/** [id, light, shade, what it is] */
export const PAIRS = [
  ['vermilion', '#f2552c', '#b31f3e', 'Vermilion'],
  ['coral', '#ff7a59', '#e8344a', 'Coral'],
  ['pink', '#e8447a', '#9c1f6c', 'Hot pink'],
  ['butter', '#ffd56b', '#cf6a35', 'Butter yellow'],
  ['ochre', '#d99a3a', '#9a4030', 'Ochre'],
  ['cream', '#fff1d6', '#d6b2dc', 'Cream'],
  ['white', '#ffffff', '#ccbcff', 'White'],
  ['skinA', '#ffd0ae', '#f07a78', 'Light skin'],
  ['skinB', '#d9976c', '#b04a55', 'Brown skin'],
  ['skinC', '#7d4c36', '#54203c', 'Dark skin'],
  ['terra', '#b5623c', '#7c2b40', 'Terracotta'],
  ['brown', '#6d4a3a', '#42203a', 'Brown'],
  ['leaf', '#8fae45', '#33432c', 'Leaf'],
  ['green', '#3f8a55', '#1b3a38', 'Green'],
  ['cloth', '#6b9648', '#2c6350', 'Green cloth'],
  ['olive', '#6b6428', '#2c2a1e', 'Olive'],
  ['pine', '#1f3330', '#0f1719', 'Deep pine'],
  ['mint', '#8fe3cf', '#4a93b4', 'Mint'],
  ['teal', '#1f9c94', '#17587c', 'Teal'],
  ['sky', '#8fd0ee', '#5d7dd0', 'Sky blue'],
  ['blue', '#2f74b5', '#27408f', 'Blue'],
  ['cobalt', '#3f4bd1', '#2a2092', 'Cobalt'],
  ['violet', '#8a5bd0', '#5131a0', 'Violet'],
  ['lilac', '#b9a5e8', '#7f69c2', 'Lilac'],
  ['navy', '#35275f', '#1b123d', 'Navy cloth'],
  ['pale', '#cfc9c2', '#917fae', 'Pale grey'],
  ['grey', '#8b8580', '#59446a', 'Grey'],
  ['asphalt', '#5e5350', '#38253f', 'Asphalt'],
  ['ink', '#26222e', '#140f26', 'Ink'],
];
define(
  'shade',
  'Shadow colours',
  Object.fromEntries(PAIRS.map(([id, , b, n]) => [id, [b, 'color', n + ' in shade']])),
  { note: 'What each colour turns into out of the sun. Everything between is mixed from the nearest ones.' },
);

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4),
  gam = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055),
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** '#rrggbb' to linear rgb */
export const hex = (h) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
export const toHex = (c) =>
  '#' +
  c
    .map((v) =>
      Math.round(clamp(gam(clamp(v))) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
/** linear rgb <-> OKLab, a space where "the same step" looks like the same step */
export function lab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
    m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
export function unlab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3,
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
let P = null;
const pairs = () =>
  PAIRS.map(([id, a]) => {
    const A = lab(hex(a)),
      B = lab(hex(T.shade[id]));
    return [A, [B[0] / Math.max(A[0], 0.05), B[1] - A[1], B[2] - A[2]]];
  });
/** the shade of a linear colour, as linear rgb. o: { depth, hue } multiply how far it goes down and round */
export function shadeOf(c, o = {}) {
  P ||= pairs();
  const q = lab(c),
    { depth = 1, hue = 1 } = o;
  let w = 0,
    k = 0,
    da = 0,
    db = 0;
  for (const [A, d] of P) {
    const e = 1.1 * (q[0] - A[0]) ** 2 + 6 * ((q[1] - A[1]) ** 2 + (q[2] - A[2]) ** 2),
      v = 1 / (e + 0.0006) ** 2.2;
    w += v;
    k += v * d[0];
    da += v * d[1];
    db += v * d[2];
  }
  const L = q[0] * clamp(1 - (1 - k / w) * depth, 0.1, 1.2),
    a = q[1] + (da / w) * hue,
    b = q[2] + (db / w) * hue;
  // keep the hue when a colour falls outside what a screen can show: lose a little strength instead
  for (let s = 1; s > 0; s -= 0.06) {
    const r = unlab([L, a * s, b * s]);
    if (Math.min(...r) > -0.002 && Math.max(...r) < 1.02) return r.map((v) => clamp(v));
  }
  return unlab([L, 0, 0]).map((v) => clamp(v));
}
/** forget the pairs, after somebody changed one */
export const repair = () => (P = null);
/** n*n*n*4 floats: shade for every colour, looked up with sqrt(colour) */
export function table(n, o) {
  const d = new Float32Array(n * n * n * 4);
  let i = 0;
  for (let b = 0; b < n; b++)
    for (let g = 0; g < n; g++)
      for (let r = 0; r < n; r++) {
        const c = shadeOf([(r / (n - 1)) ** 2, (g / (n - 1)) ** 2, (b / (n - 1)) ** 2], o);
        d[i++] = c[0];
        d[i++] = c[1];
        d[i++] = c[2];
        d[i++] = 1;
      }
  return d;
}
