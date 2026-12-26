// The long bed along the old fence, and what the weather has done to its boards. Low in front, tall behind, every kind in groups.
// F(t, d): t metres along the fence from its first post, d metres in front of it. The bed is 2.1 to 2.6 deep.
// Kept free for the photo line: t 1.8 to 8.7 (x 28 to 34), nothing on the boards there and nothing higher than 0.8 in front of them
import { BED, BEDS, clump, climber, dice, drum, leafy, piece, tone } from '../../kit/index.js';
import { label, pot, potted } from './tools.js';
const U = [0.861, 0.508],
  F = (t, d) => [26.5 + U[0] * t - U[1] * d, -5 + U[1] * t + U[0] * d],
  TURN = -0.533, // a clump that lies along the fence
  LOOK = -0.533, // to the lawn
  N = [-U[1], 0, U[0]],
  IN = BEDS.fence;
export const surf = {
  sharon: { label: 'the big white rose of Sharon', mat: 'cloth', call: true, risk: 2 },
  bluesharon: { label: 'the blue rose of Sharon', mat: 'cloth', call: true, risk: 3 },
  talavera: { label: 'the painted Talavera pot', mat: 'tiles', call: true, risk: 3 },
  gardenlamp: { label: 'a garden lamp', mat: 'metal', call: true, risk: 3 },
};
/** old boards: rust brown where the rail keeps the rain off, pale where the sun gets at them, a board for a cap, a hat on every post */
const old = (out, a, b, seed) => {
  const r = dice(seed),
    L = Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2),
    n = Math.round(L / 2.99);
  out.in(a[0], 0, a[1], turn(a, b), (q) => {
    for (let x = 0.12; x < L - 0.1; x += 0.2) {
      if (Math.abs(((x / L) * n) % 1) < 0.05) continue;
      const w = 0.05 + r() * 0.1,
        h = 0.25 + r() * r() * 1.25,
        c = ['#7d5540', '#8b6047', '#6d4b3b', '#97705a'][Math.floor(r() * 4)],
        flat = (P, k) => q.poly(P.map(([u, v]) => [u, v, 0.028]), { m: 'mark', c: k, s: null }); // prettier-ignore
      if (r() < 0.8) flat([[x - w / 2, 1.95 - h * 0.6], [x + 0.01, 1.95 - h], [x + w / 2, 1.95 - h * 0.45], [x + w / 2, 1.95], [x - w / 2, 1.95]], c); // prettier-ignore
      if (r() < 0.75) flat([[x - w / 2, 2.34], [x - w / 2, 2.1], [x + w / 2, 2.1], [x + w / 2, 2.34]], tone(c, r() * 0.2 - 0.1)); // prettier-ignore
    }
    for (let i = 0; i < n; i++) q.span([(L * i) / n + 0.13, 2.36, -0.07], [(L * (i + 1)) / n - 0.13, 2.41, 0.1], { c: i % 2 ? '#8d867e' : '#968f87', s: 'boards', d: 1 }); // prettier-ignore
    for (let i = 0; i <= n; i++) q.lathe([(L * i) / n, 2.57, 0], [[0.19, 0], [0.19, 0.05], [0, 0.17]], { c: '#857e77', seg: 4, turn: 0.785, flat: 1, s: 'boards', d: 1 }); // prettier-ignore
  });
};
/** the turn of a piece whose x runs from a to b, so that its front looks to the lawn */
const turn = (a, b) => {
  const d = [b[0] - a[0], b[1] - a[1]];
  return Math.abs(d[1] / d[0] - 0.59) < 0.05 ? -0.533 : -0.793;
};
const boards = piece('garden fence', [0, 0, 0], 0, (out) => {
  old(out, [26.5, -5], [41.95, 4.12], 5);
  old(out, [20.92, -10.66], [26.5, -5], 8);
}, { surf: 'boards' }); // prettier-ignore
/** a small lamp on a stick, on already */
const lamp = (out, [x, z]) => {
  out.rod([x, 0, z], [x, 0.42, z], 0.014, { m: 'metal', c: '#3a3436', s: 'gardenlamp', d: 1, seg: 5 });
  out.lathe(
    [x, 0.4, z],
    [
      [0.05, 0],
      [0.065, 0.16],
    ],
    { m: 'glow', c: '#ffe2a0', s: null, seg: 8 },
  );
  out.lathe(
    [x, 0.55, z],
    [
      [0, 0],
      [0.12, 0],
      [0.03, 0.07],
      [0, 0.07],
    ],
    { m: 'metal', c: '#4a4244', s: null, seg: 8 },
  );
  out.hard({ t: 'cyl', c: out.P(x, 0.5, z), r: 0.09, h: 0.11 }, { s: 'gardenlamp' });
};
const bed = piece('garden long bed', [0, 0, 0], 0, (out) => {
  const g = (kind, t, d, rt, rd, n, o) => clump(out, kind, F(t, d), [rt * 1.1, rd * 1.1], Math.round(n * 1.6), { a: TURN, inside: IN, seed: t + 1, ...o }), // prettier-ignore
    bush = (t, d, size, c, o) => leafy(out, [F(t, d)[0], 0, F(t, d)[1]], size, c, o);
  // ---- left: slim young shrubs, the blue rose of Sharon, spikes
  bush(0.55, 0.65, [0.8, 2.1, 0.7], '#8db552', { seed: 2, n: 40, k: 0.8 });
  climber(out, [0, 0.8, 1.6, 2.35].map((y, i) => [F(1.35 + i * 0.08, 0.14)[0], y, F(1.35 + i * 0.08, 0.14)[1]]), N, 0.42, 62, { seed: 6, colors: ['#7ba447', '#94b95a', '#648f3f'], blooms: [['sharon.blue', 15, undefined, 0.8]] }); // prettier-ignore
  drum(out, ...at(1.45, 0.25, BED), 0.28, 2.2, 'bluesharon');
  g('spire', 1.1, 1.1, 0.35, 0.25, 3);
  g('salvia', 1.7, 1.45, 0.5, 0.3, 6);
  g('coreopsis', 2.75, 1.25, 0.65, 0.5, 9);
  g('grass', 2.5, 0.5, 0.35, 0.25, 3);
  g('daisy', 3.45, 0.55, 0.4, 0.25, 5);
  // ---- under the photo line: cushions and low green, all of it below 0.8
  g('cushion', 4.25, 1.75, 0.45, 0.25, 8, { colors: ['#6f4fc8', '#8a5fd0'] });
  g('cushion', 5.75, 1.75, 0.5, 0.3, 9, { colors: ['#6f4fc8', '#7d58d2', '#8a5fd0'] });
  g('salvia', 4.4, 0.75, 0.45, 0.3, 5, { k: 0.85 });
  g('cover', 5.0, 1.2, 0.9, 0.4, 9);
  g('grass', 5.1, 1.75, 0.18, 0.15, 2, { k: 0.8 });
  g('basil', 5.6, 0.7, 0.4, 0.25, 4, { k: 1.3 });
  g('coreopsis', 6.6, 1.0, 0.4, 0.35, 4, { k: 0.9 });
  g('grass', 6.75, 1.9, 0.25, 0.15, 3, { k: 0.75 });
  g('moss', 7.3, 1.85, 0.7, 0.3, 8);
  g('daisy', 7.7, 1.45, 0.35, 0.25, 5, { k: 0.8 });
  g('sedum', 7.6, 0.6, 0.4, 0.25, 4);
  g('cushion', 8.5, 1.95, 0.4, 0.2, 6, { colors: ['#fff2f6', '#f6e6a8'] });
  {
    const [x, z] = F(8.55, 1.05),
      e = pot(out, [x, BED - 0.02, z], 0.34, 0.5, { c: '#c06a42' });
    potted(out, [x, e, z], 0.34, [['geranium', '#e0342c', 1.2, 0.3], ['geranium', '#e8452c', 1.1, 0.45], ['zinnia', '#fbc22c', 0.7, 0.2], ['nasturtium.fall', '#f8b524', 1, 0.6]], 4); // prettier-ignore
  }
  // ---- right of it: the white one, as wide as a car
  {
    const [x, z] = F(11.55, 1.0);
    leafy(out, [x, 0, z], [3.3, 3.0, 1.9], '#8fb552', { seed: 11, n: 330, colors: ['#8fb552', '#a5c766', '#739c45'], surf: 'sharon', blooms: [['sharon', 135, undefined, 1.02]] }); // prettier-ignore
    out.hard({ t: 'cup', c: [x - 0.3, 1.75, z + 0.75], r: 0.26, h: 0.1, airy: 1 }, { s: 'sharon' });
  }
  g('hollyhock', 9.75, 0.6, 0.3, 0.2, 2);
  g('iresine', 9.75, 1.45, 0.35, 0.25, 4);
  g('fern', 10.7, 1.9, 0.7, 0.15, 4, { k: 0.7 });
  g('cushion', 12.1, 2.05, 0.5, 0.12, 5, { colors: ['#e0342c', '#e8452c'] });
  g('cover', 11.4, 1.95, 1.5, 0.25, 14);
  g('spire', 13.75, 0.6, 0.35, 0.25, 3, { colors: ['#6d58cf', '#a783dc'] });
  g('aster.g', 13.9, 1.45, 0.55, 0.3, 6);
  g('iresine', 14.75, 1.9, 0.5, 0.25, 6);
  g('susan', 15.2, 0.95, 0.55, 0.45, 9, { s: 'susans' });
  g('goldenrod', 14.6, 0.45, 0.3, 0.2, 3);
  g('cushion', 15.6, 2.25, 0.5, 0.15, 6, { colors: ['#e0342c', '#f0608a'] });
  g('zinnia', 16.2, 1.75, 0.45, 0.35, 6);
  g('cover', 16.3, 2.35, 0.8, 0.2, 7);
  g('plume', 16.75, 0.75, 0.25, 0.2, 2, { k: 1.05 });
  g('sedum', 17.1, 1.55, 0.25, 0.4, 4);
  const up = (t, y1, w, n, seed, blooms, colors) => climber(out, [0, 0.33, 0.66, 1].map((v, i) => [F(t + (i % 2) * 0.15, 0.12)[0], y1 * v, F(t, 0.12)[1] + (i % 2) * 0.076]), N, w, n, { seed, blooms, colors }); // prettier-ignore
  up(9.15, 2.5, 0.4, 50, 9, [['clematis', 9, ['#fff6fa', '#c23f7a'], 0.8]]);
  up(13.35, 2.3, 0.35, 44, 10, null, ['#5d8c40', '#77a24c', '#8fb457']);
  up(14.7, 2.4, 0.4, 44, 12, [['clematis', 10, ['#7a4ac0'], 0.85]]);
  up(17.3, 2.5, 0.4, 48, 13, null, ['#6f9a45', '#88b055', '#587f3a']);
  for (const [t, d] of [[2.05, 2.0], [7.0, 2.25], [10.15, 1.85], [14.2, 2.2]]) lamp(out, F(t, d)); // prettier-ignore
  label(out, 'sharon', [F(9.95, 1.85)[0], BED, F(9.95, 1.85)[1]], LOOK);
  // ---- on the grass in front of it
  for (const [t, d, k, seed] of [
    [3.15, 2.75, 1, 1],
    [12.6, 2.75, 0.8, 5],
  ]) {
    const [x, z] = F(t, d),
      e = pot(out, [x, 0, z], 0.36 * k, 0.5 * k, { c: '#2648a6', style: 'talavera', s: 'talavera', seg: 16 });
    potted(out, [x, e, z], 0.34 * k, [['daisy', '#fffaf0', 1.1, 0.2], ['daisy', '#fffaf0', 1.05, 0.5], ['daisy', '#fff3d8', 1, 0.5], ['daisy', '#fffaf0', 0.95, 0.55], ['cushion', '#fff2f6', 0.9, 0.7]], seed); // prettier-ignore
  }
});
function at(t, d, y) {
  const [x, z] = F(t, d);
  return [x, y, z];
}
export const items = [boards, bed];
