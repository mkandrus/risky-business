// What several beds need: pots, painted labels, flat stones. Pure, runs in node
import { dice, drum, flower, lay, sin, cos, signs, tone } from '../../kit/index.js';
import { SERIF, fill, word } from '../../../js/rip/cities/kit/signs.js';
const { PI, max } = Math;
/** her own handwriting on painted slats: one for every kind she wants people to ask about */
const NAMES = { nasturtium: 'Nasturtium', cherry: 'Ground cherry', aster: 'Aster', susan: 'Black-eyed Susan', tomato: 'Tomato', squash: 'Squash', lavender: 'Lavender', rose: 'Roses', sharon: 'Rose of Sharon', herbs: 'Herbs', dahlia: 'Zinnia' }, // prettier-ignore
  PAINT = ['#f3e6c8', '#cfe3e0', '#f6d9c2', '#e6dcf0', '#dfe8c4'];
export const LABELS = Object.fromEntries(
  Object.entries(NAMES).map(([k, t], i) => ['bed:' + k, { w: 0.34, h: 0.11, k: 560, draw(x, W, H) {
    fill(x, W, H, PAINT[i % 5]);
    word(x, t, W * 0.54, H * 0.54, H * 0.62, '#3c4a35', { face: SERIF, weight: 600, max: W * 0.82 });
    x.fillStyle = ['#d8432f', '#e8a52a', '#8a63d2', '#e2517f'][i % 4]; // prettier-ignore
    for (let a = 0; a < 5; a++) x.beginPath(), x.arc(H * 0.3 + cos(a * 1.257) * H * 0.13, H * 0.5 + sin(a * 1.257) * H * 0.13, H * 0.09, 0, 7), x.fill();
  } }]), // prettier-ignore
);
const sign = signs(LABELS);
/** a label on a stick at x, y, z that is read from the side yaw points to */
export const label = (out, name, [x, y, z], yaw) =>
  out.in(x, y, z, yaw, (q) => {
    q.box([0, 0.17, 0], [0.035, 0.36, 0.014], { m: 'wall', c: '#b99a72', s: 'label', d: 1 });
    q.box([0, 0.34, 0.012], [0.36, 0.13, 0.014], { m: 'wall', c: '#d8c29a', s: 'label', d: 1 });
    sign(q, 'bed:' + name, 0, 0.34, 0.0225, 0.34);
  });
/** a pot: r at the rim, h high. style: clay | glaze | talavera. Gives the height of the earth in it. empty: something a ball can fall into */
export function pot(out, [x, y, z], r, h, o = {}) {
  const { style = 'clay', c = '#c4693f', s = 'gardenpot', empty = 0, seg = 14 } = o,
    e = y + h * 0.88,
    R = style === 'talavera' ? [[r * 0.5, 0], [r * 0.86, h * 0.2], [r * 1.04, h * 0.48], [r * 0.94, h * 0.76], [r * 0.8, h * 0.88], [r, h * 0.93], [r, h], [r * 0.86, h], [r * 0.84, h * 0.88]] : style === 'glaze' ? [[r * 0.6, 0], [r * 0.82, h * 0.3], [r * 0.93, h * 0.86], [r * 1.04, h * 0.88], [r * 1.04, h], [r * 0.9, h], [r * 0.88, h * 0.88]] : [[r * 0.64, 0], [r * 0.9, h * 0.74], [r, h * 0.75], [r * 1.02, h], [r * 0.9, h], [r * 0.88, h * 0.86]]; // prettier-ignore
  const inn = empty ? [...R.slice(0, -1), [r * 0.86, h * 0.9], [r * 0.6, h * 0.12], [0, h * 0.1]] : R;
  out.lathe([x, y, z], inn, { c, seg, s: null });
  if (style === 'talavera') {
    // petals, dots and bands, each on its own flat side
    const n = 8;
    for (let i = 0; i < n; i++)
      out.in(x, y, z, (i / n) * 2 * PI, (q) => {
        const oval = (cy, a, b, k, d) => q.poly(Array.from({ length: 8 }, (_, j) => { const t = (j / 8) * 2 * PI, v = cy + sin(t) * b, u = cos(t) * a, l = v < h * 0.48 ? 0.86 + (0.18 * (v - h * 0.2)) / (h * 0.28) : 1.04 - (0.1 * (v - h * 0.48)) / (h * 0.28); return [u, v, Math.sqrt(max(0, r * l * r * l - u * u)) + d]; }), { m: 'mark', c: k, s: null }); // prettier-ignore
        oval(h * 0.47, r * 0.33, h * 0.22, i % 2 ? '#ef8f2a' : '#fbf6e8', 0.006);
        oval(h * 0.47, r * 0.2, h * 0.14, i % 2 ? '#fbf6e8' : '#ef8f2a', 0.01);
        oval(h * 0.47, r * 0.08, h * 0.07, i % 2 ? '#c8372c' : '#2648a6', 0.014);
      });
  }
  if (empty) out.hard({ t: 'cup', c: out.P(x, y + h * 0.56, z), r: r * 0.94, h: h * 0.44 }, { s });
  else {
    out.lathe([x, 0, z], [[r * 0.88, e], [0, e + 0.012]], { m: 'ground', c: '#5d4234', s: null, seg: 10 }); // prettier-ignore
    out.hard({ t: 'cyl', c: out.P(x, y + h / 2, z), r, h: h / 2 }, { s });
  }
  return e;
}
/** plants in a pot. list: [kind, colour, k, how far from the middle] */
export function potted(out, [x, y, z], r, list, seed = 1, s = 'flowers') {
  const q = dice(seed * 7 + 1);
  let h = 0;
  list.forEach(([kind, color, k = 0.8, d = 0], i) => {
    const a = i * 2.4 + seed;
    flower(out, kind, [x + sin(a) * r * d, y, z + cos(a) * r * d], {
      color,
      k,
      yaw: kind.endsWith('fall') ? a : q() * 6,
    });
    h = max(h, k * 0.4);
  });
  const p = out.P(x, y, z);
  drum(out, p[0], p[1], p[2], r * 0.85, h, s);
}
/** a flat natural stone with a round of corners */
export function slab(out, [x, y, z], [a, b], seed = 1, o = {}) {
  const r = dice(seed * 13 + 5),
    n = 8,
    P = Array.from({ length: n }, (_, i) => {
      const t = (i / n) * 2 * PI + (o.a || 0),
        l = 0.84 + r() * 0.24;
      return [x + cos(t) * a * l, z + sin(t) * b * l];
    }),
    c = o.c || tone('#cfc7b8', r() * 0.16 - 0.06),
    h = o.h || 0.07;
  lay(out, [P], () => y + h, { c, s: 'flatstone', d: 1 });
  P.forEach((p, i) => {
    const q = P[(i + 1) % n];
    out.poly([[q[0], y - 0.03, q[1]], [p[0], y - 0.03, p[1]], [p[0], y + h, p[1]], [q[0], y + h, q[1]]], { c: tone(c, -0.14), s: 'flatstone', d: 1, two: 1 }); // prettier-ignore
  });
}
export const surf = {
  gardenpot: { label: 'a flower pot', mat: 'tiles', call: true, risk: 2 },
  label: { label: 'a painted plant label', mat: 'wood', call: true, risk: 4 },
  flatstone: { label: 'a flat pale stone', mat: 'stone', call: true, risk: 2 },
};
