// Hot air balloons: one that waits on the terrace, with you or without you, and the many over the valley (life.js moves them).
import { HUE, tone, beam } from '../kit/draw.js';
import { C } from './look.js';
const { PI, sin, cos, min } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
/** the shape of the envelope, from its mouth up: [height, radius], for one of radius 1 */
export const SHAPE = [[-1.42, 0.17], [-1.2, 0.3], [-0.9, 0.55], [-0.55, 0.81], [-0.2, 0.96], [0.12, 1], [0.42, 0.92], [0.68, 0.73], [0.86, 0.46], [0.95, 0.2], [0.965, 0]]; // prettier-ignore
/** what they look like: colour(gore, ring), n gores. Our own patterns */
const { red, butter, cream, mint, pink } = HUE;
export const COATS = [
  (i, k) => (k < 3 ? '#b8323f' : (k === 5 || k === 6 ? [cream, C.sea, butter, C.sea] : [red, butter])[i % (k === 5 || k === 6 ? 4 : 2)]), // prettier-ignore
  (i, k) => (k === 4 || k === 6 ? C.sea : k === 5 ? [cream, '#f6c25a'][i % 2] : i % 2 ? '#5f8fd0' : '#7fb0de'),
  (i, k) => (k > 3 && k < 7 ? butter : i % 4 < 2 ? pink : cream),
  (i, k) => (k % 3 === 1 ? cream : k > 5 ? C.sea : mint),
  (i, k) => (i % 4 === 0 ? cream : k > 4 ? '#ff8f5e' : red),
  (i, k) => ((i + k * 3) % 8 < 3 ? '#8b5bb0' : butter),
];
export function envelope(out, R, y, coat, n = 16, m = 'prop') {
  const p = (i, [h, r]) => { const a = (i / n) * 2 * PI; return [sin(a) * r * R, y + h * R, cos(a) * r * R]; }; // prettier-ignore
  for (let k = 0; k < SHAPE.length - 1; k++)
    for (let i = 0; i < n; i++) {
      const q = [p(i, SHAPE[k]), p(i + 1, SHAPE[k]), p(i + 1, SHAPE[k + 1]), p(i, SHAPE[k + 1])];
      out.poly(SHAPE[k + 1][1] ? q : q.slice(0, 3), { m, c: coat(i, k), s: null });
    }
  // you look up into it: warm inside
  out.poly(
    Array.from({ length: n }, (_, i) => p(-i, SHAPE[0])),
    { m: 'glow', c: '#ffb45e', s: null },
  );
}
/** a wicker basket to climb into. Its floor at 0 */
export function basket(out, w = 1.5, d = 1.15, h = 1.08) {
  const c = '#c07a42';
  for (let j = 0; j < 6; j++) out.box([0, (h * (j + 0.5)) / 6, 0], [w - (j % 2) * 0.03, h / 6 - 0.012, d - (j % 2) * 0.03], W(tone(c, j % 2 ? -0.12 : 0.05), { skip: j < 5 ? 'yY' : 'y', cap: '#6b3a4a' })); // prettier-ignore
  for (const [x, z, a, b] of [[0, d / 2, w + 0.08, 0.1], [0, -d / 2, w + 0.08, 0.1], [w / 2, 0, 0.1, d], [-w / 2, 0, 0.1, d]]) out.box([x, h, z], [a, 0.09, b], W('#7a3f38')); // prettier-ignore
  beam(out, [-0.24, 0.3, d / 2], [0.24, 0.5, d / 2 + 0.02], '#7a3f38');
}
export function moored(out) {
  const R = 4.1,
    top = 9.2;
  basket(out);
  out.hardBox([0, 0.55, 0], [1.55, 1.1, 1.2], { s: 'wood' });
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    out.rod([a * 0.7, 1.1, b * 0.52], [a * 0.34, 2.35, b * 0.3], 0.025, W('#7a3f38', { seg: 5 }));
    out.rod([a * 0.34, 2.35, b * 0.3], [a * 0.5, top - 1.42 * R, b * 0.5], 0.012, { m: 'thin', c: C.iron, s: null, seg: 4 });
  } // prettier-ignore
  out.box([0, 2.36, 0], [0.8, 0.06, 0.7], W('#d5dbe8'));
  for (const x of [-0.18, 0.18]) out.lathe([x, 2.4, 0], [[0.12, 0], [0.14, 0.22], [0.09, 0.3], [0, 0.3]], { m: 'metal', c: '#d5dbe8', s: null, seg: 8 }); // prettier-ignore
  envelope(out, R, top, COATS[0]);
  // sandbags, and the lines that hold it
  for (let i = 0; i < 4; i++) out.lathe([-0.55 + i * 0.36, 0.62, 0.66], [[0.05, 0], [0.1, 0.05], [0.1, 0.24], [0.04, 0.3], [0, 0.3]], W(i % 2 ? '#d9a566' : '#e8bc80', { seg: 7 })); // prettier-ignore
}
/** the one that hangs over the garden. Boards stick out of its basket to both sides: the ropes end there. Its floor at 0 */
export function hanging(out) {
  const R = 3.9,
    top = 8.4;
  basket(out, 1.7, 1.3);
  out.hardBox([0, 0.36, 0], [1.7, 0.72, 1.3], { s: 'wood' });
  for (const s of [-1, 1]) {
    out.box([s * 1.15, 0.7, 0.4], [1.0, 0.07, 0.5], W(C.wood2));
    out.hardBox([s * 1.15, 0.64, 0.4], [1.0, 0.16, 0.5], { s: 'wood' });
    out.rod([s * 1.55, 0.68, 0.6], [s * 0.86, 0.15, 0.62], 0.03, W(C.wood, { seg: 5 }));
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    out.rod([a * 0.78, 1.1, b * 0.58], [a * 0.36, 2.35, b * 0.32], 0.025, W('#7a3f38', { seg: 5 }));
    out.rod([a * 0.36, 2.35, b * 0.32], [a * 0.5, top - 1.42 * R, b * 0.5], 0.012, { m: 'thin', c: C.iron, s: null, seg: 4 });
  } // prettier-ignore
  out.box([0, 2.36, 0], [0.8, 0.06, 0.7], W('#d5dbe8'));
  for (const x of [-0.18, 0.18]) out.lathe([x, 2.4, 0], [[0.12, 0], [0.14, 0.22], [0.09, 0.3], [0, 0.3]], { m: 'metal', c: '#d5dbe8', s: null, seg: 8 }); // prettier-ignore
  envelope(out, R, top, COATS[3]);
}
/** a rope as thick as an arm, tight enough to walk on. a, b: its two ends, bits of coloured wool tied round it */
export function rope(out, a, b, sag = 0.18, r = 0.075) {
  const n = 10,
    P = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }), // prettier-ignore
    l = Math.hypot(b[0] - a[0], b[2] - a[2]),
    s = [(-(b[2] - a[2]) / l) * 0.19, ((b[0] - a[0]) / l) * 0.19];
  for (let i = 0; i < n; i++) {
    const [p, q] = [P[i], P[i + 1]];
    out.rod([p[0], p[1] - r, p[2]], [q[0], q[1] - r, q[2]], r, W('#e2bd84', { seg: 7 }));
    const v = [p, q].flatMap((k) => [[k[0] + s[0], k[1], k[2] + s[1]], [k[0] - s[0], k[1], k[2] - s[1]], [k[0] - s[0], k[1] - 0.16, k[2] - s[1]], [k[0] + s[0], k[1] - 0.16, k[2] + s[1]]]); // prettier-ignore
    out.skin(v, [0, 4, 5, 0, 5, 1, 3, 2, 6, 3, 6, 7, 0, 3, 7, 0, 7, 4, 1, 5, 6, 1, 6, 2], { s: 'wood' });
    // turns of darker strand, and here and there a knot of wool with loose ends
    for (let j = 0; j < 4; j++) { const t = (j + 0.5) / 4, c = [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * t); out.rod([c[0] - ((b[0] - a[0]) / l) * 0.03, c[1] - r - 0.0, c[2] - ((b[2] - a[2]) / l) * 0.03], [c[0] + ((b[0] - a[0]) / l) * 0.03, c[1] - r, c[2] + ((b[2] - a[2]) / l) * 0.03], r * 1.07, W('#c08f58', { seg: 7, m: 'thin' })); } // prettier-ignore
    if (i % 2) for (const [k, c] of [C.madder, C.saffron, C.sea].entries()) { const x = p[0] + (k - 1) * 0.07, z = p[2]; out.poly([[x - 0.035, p[1] - r, z], [x + 0.035, p[1] - r, z], [x + 0.02, p[1] - 0.42 - k * 0.05, z + 0.03], [x - 0.02, p[1] - 0.42 - k * 0.05, z + 0.03]], { m: 'thin', c, s: null, two: 1 }); } // prettier-ignore
  }
}
export { min };
