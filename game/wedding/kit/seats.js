// What people sit on. Its middle on the floor at 0, 0, 0, and it looks to +z: out.in(x, 0, z, turn, (q) => chair(q, 'wicker'))
//   chair(out, kind, { c, seat })     kind: 'wicker' round back, dark | 'folding' brown wood, cream seat | 'wood' painted (c: colour) | 'stool' yellow metal
//   seats(out, [w, d], [['wicker'], ['wood', { c: '#2f62b8' }], ...], seed)     round a table of w by d
import { sin, cos } from '../../js/sim/dmath.js';
import { tone } from '../../js/map/shape.js';
const { PI } = Math;
export const CHAIRS = ['wicker', 'folding', 'wood', 'stool'];
export function chair(out, kind = 'wicker', o = {}) {
  const s = o.s || 'seat',
    W = (c) => ({ m: 'wall', c, s, d: 1 }),
    legs = (w, d, h, r, c, m = 'wall') => { for (const a of [-1, 1]) for (const b of [-1, 1]) out.rod([a * w, 0, b * d], [a * w * 0.9, h, b * d * 0.9], r, { m, c, s, d: 1, seg: 5 }); }; // prettier-ignore
  if (kind === 'stool') {
    const c = o.c || '#f2c21e';
    legs(0.21, 0.21, 0.6, 0.014, c, 'metal');
    out.box([0, 0.61, 0], [0.42, 0.03, 0.42], { m: 'metal', c, s });
    for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) out.box([i * 0.075, 0.627, j * 0.075], [0.03, 0.004, 0.03], { m: 'mark', c: tone(c, -0.45), s: null }); // prettier-ignore
  } else if (kind === 'folding') {
    const c = o.c || '#6a4632';
    for (const a of [-1, 1]) {
      out.rod([a * 0.25, 0, 0.27], [a * 0.25, 1.06, -0.27], 0.02, { ...W(c), seg: 4 });
      out.rod([a * 0.22, 0, -0.27], [a * 0.22, 0.6, 0.22], 0.02, { ...W(c), seg: 4 });
    }
    out.box([0, 0.58, 0.02], [0.44, 0.045, 0.44], { ...W(o.seat || '#f3ead2'), d: 0 });
    for (const y of [0.82, 0.97]) out.box([0, y, -0.15 - (y - 0.82) * 0.5], [0.5, 0.1, 0.025], { ...W(tone(c, 0.08)), pitch: -0.46 }); // prettier-ignore
  } else if (kind === 'wood') {
    const c = o.c || '#e2452f';
    legs(0.22, 0.21, 0.58, 0.02, c);
    out.box([0, 0.59, 0], [0.48, 0.04, 0.47], { ...W(o.seat || c), d: 0 });
    for (const a of [-1, 1]) out.rod([a * 0.2, 0.6, -0.2], [a * 0.21, 1.14, -0.28], 0.02, { ...W(c), seg: 5 });
    for (const y of [0.8, 0.94, 1.09]) out.box([0, y, -0.2 - (y - 0.6) * 0.15], [0.42, 0.075, 0.022], W(tone(c, 0.06)));
  } else {
    // woven bistro chair: thin dark legs, and one thin round tube that is arm rail and top of the back. Between tube and seat an open weave
    const c = o.c || '#3f2f29',
      pale = o.weave || '#8a6b52',
      tube = o.tube || '#b9b2a8',
      M = { m: 'metal', c: tube, s, d: 1, seg: 5, open: 1 },
      K = (q) => ({ m: 'thin', c: q, s: null, seg: 3, open: 1 });
    legs(0.24, 0.22, 0.57, 0.014, '#2e2829', 'metal');
    out.lathe([0, 0.55, 0], [[0, 0], [0.255, 0], [0.275, 0.025], [0.25, 0.05], [0, 0.045]], { ...W(o.seat || tone(c, 0.1)), seg: 12, d: 0 }); // prettier-ignore
    for (const r of [0.09, 0.17]) for (let i = 0; i < 10; i++) out.rod([sin(i * 0.628) * r, 0.598, cos(i * 0.628) * r], [sin((i + 1) * 0.628) * r, 0.598, cos((i + 1) * 0.628) * r], 0.005, K(pale)); // prettier-ignore
    const n = 10,
      E = 1.8,
      H = (t) => 0.87 + 0.27 * (0.5 + 0.5 * cos(t * 1.55)),
      at = (t, k, o = 0) => { const y = 0.6 + (H(t) - 0.6) * k, r = 0.285 + (y - 0.6) * 0.14 + o; return [sin(t) * r, y, -cos(t) * r]; }, // prettier-ignore
      T = (i) => -E + (2 * E * i) / n;
    // the tube, down to the front legs at both ends
    for (let i = 0; i < n; i++) out.rod(at(T(i), 1), at(T(i + 1), 1), 0.015, M);
    for (const q of [-E, E]) out.rod(at(q, 1), at(q, 0), 0.013, M);
    // strands going up, crossing from seat to rail, and bands round it: dark ones thick, pale ones thin
    for (let i = 0; i < n; i++) {
      out.rod(at(T(i), 0), at(T(i + 1), 1), 0.009, K(c));
      out.rod(at(T(i + 1), 0, 0.004), at(T(i), 1, 0.004), 0.009, K(c));
      out.rod(at(T(i + 0.5), 0, 0.002), at(T(i + 0.5), 1, 0.002), 0.006, K(pale));
      for (const [k, r, q] of [[0.06, 0.012, c], [0.34, 0.007, pale], [0.62, 0.007, pale], [0.88, 0.014, c]]) out.rod(at(T(i), k), at(T(i + 1), k), r, K(q)); // prettier-ignore
    }
    // a ball feels the whole back: nobody can throw one through a weave
    const v = [],
      t = [];
    for (let i = 0; i <= n; i += 2) v.push(at(T(i), 0), at(T(i), 1));
    for (let i = 0; i < n; i += 2) t.push(i, i + 1, i + 3, i, i + 3, i + 2);
    out.skin(v, t, { m: 'wall', s, d: 1 });
  }
}
/** n chairs round a table of w by d, a hand away from it and none exactly straight */
export function seats(out, [w, d], list, seed = 1) {
  const n = list.length,
    long = Math.ceil((n - (n > 5 ? 2 : 0)) / 2);
  list.forEach(([kind, o], i) => {
    const q = 0.16 * sin(i * 5.3 + seed),
      end = n > 5 && i >= n - 2,
      side = i % 2 ? 1 : -1,
      x = end ? side * (w / 2 + 0.42) : (((i >> 1) + 0.5) / long - 0.5) * w * 0.94 + q * 0.4,
      z = end ? q : side * (d / 2 + 0.38 + q * 0.6);
    out.in(x, 0, z, (end ? -side * (PI / 2) : side > 0 ? PI : 0) + q * 1.4, (p) => chair(p, kind, o));
  });
}
