// The two boxes beside the house, and the bed round them: what one eats and what one picks. Nasturtiums go over the rims, ground cherries sprawl and
// drop their lanterns, asters and black-eyed Susans stand high, tomatoes in their cages, squash with leaves like hats. Box 0 is the far one, box 1
// the one near the patio. Lorelie's place here: x 21.2, z -0.8, looking at the boxes (-x)
import { BED, BEDS, BOXES, BOX_EARTH, BOX_RIM, climber, clump, drum, flower, leafy, piece } from '../../kit/index.js';
import { label, pot, potted } from './tools.js';
const [A, B] = BOXES.map(([a, b, c, d]) => [[a + 0.1, c + 0.1], [b - 0.1, c + 0.1], [b - 0.1, d - 0.1], [a + 0.1, d - 0.1]]), // prettier-ignore
  E = BOX_EARTH + 0.01,
  [, RX] = BOXES[0], // the rim that looks to the lawn
  END = BOXES[1][3], // and the one that looks to the patio
  IN = BEDS.house;
export const surf = {
  nasturtium: { label: 'the nasturtiums', mat: 'cloth', call: true, risk: 2 },
  cherry: { label: 'a ground cherry', mat: 'cloth', call: true, risk: 4 },
  asters: { label: 'the asters', mat: 'cloth', call: true, risk: 1 },
  susans: { label: 'the black-eyed Susans', mat: 'cloth', call: true, risk: 2 },
  tomato: { label: 'the tomatoes', mat: 'cloth', call: true, risk: 3 },
  squash: { label: 'the squash', mat: 'cloth', call: true, risk: 2 },
  cage: { label: 'a tomato cage', mat: 'metal', call: true, risk: 3 },
  cobalt: { label: 'a cobalt pot', mat: 'tiles', call: true, risk: 2 },
};
/** three rings of wire on four legs, the plant in it */
const tomato = (out, x, z, k = 1) => {
  const w = { m: 'thin', c: '#8d9096', s: 'cage', d: 1, seg: 3, open: 1 };
  flower(out, 'tomato', [x, E, z], { k, yaw: x * 9 + z });
  drum(out, x, E, z, 0.24, 1.35 * k, 'tomato');
  out.in(x, E, z, 0, (q) => {
    for (let i = 0; i < 4; i++) q.rod([i % 2 ? 0.2 : -0.2, 0, i > 1 ? 0.2 : -0.2], [i % 2 ? 0.27 : -0.27, 1.45 * k, i > 1 ? 0.27 : -0.27], 0.008, w); // prettier-ignore
    for (const y of [0.45, 0.95, 1.4]) {
      const e = 0.2 + (0.07 * y) / 1.45;
      for (const [a, b] of [[[-e, -e], [e, -e]], [[e, -e], [e, e]], [[e, e], [-e, e]], [[-e, e], [-e, -e]]]) q.rod([a[0], y * k, a[1]], [b[0], y * k, b[1]], 0.007, w); // prettier-ignore
    }
  });
};
/** nasturtiums over a rim: from a to b, hanging towards yaw */
const over = (out, [x0, z0], [x1, z1], yaw, n, seed) => {
  const C = ['#f4701c', '#f8b524', '#dc3226', '#f58a35', '#fbd04a'];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      j = ((i * 7 + seed) % 5) / 5 - 0.4;
    flower(out, 'nasturtium.fall', [x0 + (x1 - x0) * t, BOX_RIM - 0.03, z0 + (z1 - z0) * t], { color: C[(i * 2 + seed) % 5], yaw: yaw + j * 0.5, k: 1 + j * 0.2 }); // prettier-ignore
  }
};
const near = piece('garden box patio', [0, 0, 0], 0, (out) => {
  const o = { y: E, inside: B };
  for (const [x, z, k] of [
    [17.75, 1.35, 1],
    [17.7, 2.5, 1.06],
    [17.75, 3.65, 0.95],
  ])
    tomato(out, x, z, k);
  // the ground cherries have the best place, where one comes from the patio
  clump(out, 'cherry', [19.35, 2.75], [0.42, 0.95], 7, { ...o, s: 'cherry' });
  clump(out, 'cherry', [18.75, 1.7], [0.35, 0.55], 3, { ...o, s: 'cherry', k: 0.95 });
  clump(out, 'husk', [20.65, 2.3], [0.22, 0.9], 9, { inside: IN, hard: 0 });
  clump(out, 'husk', [19.4, 2.7], [0.5, 1.1], 15, { ...o, hard: 0 });
  clump(out, 'nasturtium.g', [19.75, 1.15], [0.24, 0.45], 3, { ...o, s: 'nasturtium' });
  clump(out, 'nasturtium.g', [18.3, 4.1], [1.0, 0.16], 5, { ...o, s: 'nasturtium', colors: ['#f8b524', '#fbd04a', '#f58a35'] }); // prettier-ignore
  clump(out, 'aster.g', [18.95, 0.45], [0.75, 0.4], 7, { ...o, s: 'asters' });
  clump(out, 'susan', [17.7, 0.3], [0.45, 0.35], 4, { ...o, s: 'susans' });
  clump(out, 'daisy', [18.4, 2.6], [0.25, 0.35], 3, { ...o });
  clump(out, 'zinnia', [19.55, 0.25], [0.25, 0.3], 3, { ...o });
  clump(out, 'basil', [18.45, 1.1], [0.25, 0.2], 3, { ...o });
  over(out, [RX - 0.04, 0.8], [RX - 0.04, 1.75], 1.571, 3, 1);
  over(out, [RX - 0.04, 3.6], [RX - 0.04, 4.25], 1.571, 2, 4);
  over(out, [17.5, END - 0.04], [19.9, END - 0.04], 0, 6, 3);
  label(out, 'nasturtium', [19.55, E, 3.98], 0.7);
  label(out, 'cherry', [19.9, E, 3.3], 1.4);
  label(out, 'tomato', [18.2, E, 2.05], 1.3);
  label(out, 'aster', [19.75, E, 0.95], 1.4);
});
const far = piece('garden box far', [0, 0, 0], 0, (out) => {
  const o = { y: E, inside: A };
  clump(out, 'susan', [17.85, -3.6], [0.6, 1.3], 13, { ...o, s: 'susans', k: 1.12 });
  clump(out, 'squash', [18.75, -2.2], [0.75, 0.35], 3, { ...o, s: 'squash' });
  clump(out, 'squash', [18.95, -4.35], [0.3, 0.3], 1, { ...o, s: 'squash', k: 1.05 });
  clump(out, 'aster.g', [19.2, -3.3], [0.45, 0.6], 6, { ...o, s: 'asters', colors: ['#d678b8', '#f6eef8', '#ec9cc4', '#a27be0'] }); // prettier-ignore
  clump(out, 'cherry', [19.45, -4.9], [0.35, 0.4], 2, { ...o, s: 'cherry' });
  clump(out, 'husk', [19.6, -4.3], [0.35, 0.5], 5, { ...o, hard: 0 });
  clump(out, 'nasturtium.g', [19.8, -2.9], [0.2, 1.3], 6, { ...o, s: 'nasturtium', colors: ['#dc3226', '#f4701c', '#b8241f'] }); // prettier-ignore
  clump(out, 'coreopsis', [17.6, -1.8], [0.4, 0.25], 4, { ...o });
  over(out, [RX - 0.04, -4.2], [RX - 0.04, -1.7], 1.571, 6, 2);
  // what is ripe lies under the leaves
  out.lathe([19.35, E + 0.11, -2.35], [[0, -0.11], [0.12, -0.08], [0.17, 0], [0.12, 0.08], [0.03, 0.1], [0.02, 0.17, '#8a9a4c'], [0, 0.17]], { c: '#ee8a2a', seg: 10, s: 'squash' }); // prettier-ignore
  out.rod([18.2, E + 0.06, -1.75], [18.55, E + 0.06, -1.62], 0.05, {
    r2: 0.062,
    c: '#3f7038',
    s: 'squash',
    d: 1,
    seg: 8,
  });
  label(out, 'susan', [18.55, E, -3.1], 1.4);
  label(out, 'squash', [19.72, E, -1.72], 1.2);
});
/** the bed between boxes and lawn, and the wall of the house */
const bed = piece('garden house bed', [0, 0, 0], 0, (out) => {
  const o = { inside: IN };
  for (const [x, z, k] of [
    [21.75, 1.95, 1.25],
    [21.55, 3.05, 1.15],
    [21.95, -2.35, 1.1],
    [21.3, -3.25, 0.95],
  ]) {
    flower(out, 'silver', [x, BED, z], { k, yaw: x * 5, color: '#9d8fce' });
    drum(out, x, BED, z, 0.4 * k, 0.46 * k, 'silver');
  }
  clump(out, 'santolina', [22.05, 0.85], [0.25, 0.35], 3, o);
  clump(out, 'santolina', [20.75, 2.95], [0.2, 0.3], 2, o);
  clump(out, 'coreopsis', [20.85, 3.85], [0.35, 0.35], 4, o);
  clump(out, 'salvia', [21.1, 0.55], [0.35, 0.25], 4, o);
  clump(out, 'sedum', [20.95, 4.45], [0.45, 0.25], 4, { ...o, a: 0.5 });
  clump(out, 'aster.g', [19.75, 4.85], [0.5, 0.16], 4, { ...o, s: 'asters', k: 0.8 });
  clump(out, 'basil', [18.6, 4.85], [0.35, 0.14], 3, { ...o, k: 1.1 });
  clump(out, 'cushion', [22.25, 1.6], [0.14, 0.9], 6, { ...o, colors: ['#fff2f6', '#b070d8'] });
  clump(out, 'cushion', [22.1, 3.15], [0.16, 0.6], 4, { ...o, colors: ['#e06fae', '#fff2f6'] });
  clump(out, 'cover', [21.3, 2.4], [0.7, 1.6], 14, o);
  clump(out, 'cover', [21.5, -2.7], [0.6, 1.1], 9, o);
  clump(out, 'geranium', [21.95, -3.45], [0.2, 0.3], 3, o);
  clump(out, 'rosemary', [22.0, -1.65], [0.12, 0.12], 1, { ...o, k: 1.1 });
  clump(out, 'daisy', [20.6, -2.2], [0.14, 0.5], 4, o);
  clump(out, 'moss', [22.2, -0.75], [0.12, 0.45], 3, o);
  // cobalt and clay
  for (const [x, z, r, h, c, L] of [
    [20.8, -3.55, 0.27, 0.42, '#1f45a8', [['geranium', '#e0342c', 1.1, 0.4], ['zinnia', '#f2661f', 0.75, 0.3], ['nasturtium.fall', '#f8b524', 0.9, 0.6]]],
    [22.0, 0.15, 0.22, 0.36, '#2a55c2', [['geranium', '#f2551f', 1, 0.3], ['geranium', '#e0342c', 1, 0.4]]],
    [21.1, 5.0, 0.2, 0.3, '#c4693f', [['basil', '#ffffff', 1, 0.2], ['basil', '#ffffff', 0.9, 0.5]]],
  ]) { const e = pot(out, [x, BED - 0.02, z], r, h, { c, style: c === '#c4693f' ? 'clay' : 'glaze', s: c === '#c4693f' ? 'gardenpot' : 'cobalt' }); potted(out, [x, e, z], r, L, x); } // prettier-ignore
  // the tall blue one that was there, the two at the arbour
  potted(out, [20.79, 0.82, 1.62], 0.24, [['geranium', '#e0342c', 1.2, 0.4], ['geranium', '#f2661f', 1.1, 0.4], ['nasturtium.fall', '#f4701c', 0.9, 0.6], ['zinnia', '#d9262f', 0.7, 0.1]], 2); // prettier-ignore
  potted(out, [21.2, 0.4, -4.2], 0.36, [['fern', '#ffffff', 0.9, 0.1], ['cushion', '#e06fae', 1, 0.6], ['cushion', '#fff2f6', 1, 0.6]], 6); // prettier-ignore
  potted(out, [21.9, 0.55, -5.4], 0.28, [['daisy', '#fffaf0', 1, 0.3], ['daisy', '#fffaf0', 1, 0.4], ['geranium', '#f0608a', 1, 0.4]], 7); // prettier-ignore
  label(out, 'herbs', [21.35, BED, 4.75], 0.9);
  label(out, 'lavender', [22.25, BED, 2.45], 1.5);
  // behind the boxes, at the wall
  clump(out, 'hollyhock', [16.45, 2.35], [0.12, 0.3], 2, { y: 0, colors: ['#e2517f', '#f6c3cf'] });
  clump(out, 'hollyhock', [16.45, -2.2], [0.12, 0.35], 2, { y: 0, colors: ['#8f1f3e', '#fbe7b0'] });
  climber(out, [[16.79, 0.1, -1.0], [16.79, 1.1, -0.85], [16.79, 2.1, -0.4], [16.79, 2.5, 0.2]], [1, 0, 0], 0.34, 46, { seed: 3, k: 0.8, blooms: [['clematis', 17, ['#7a4ac0', '#9a6ad8'], 0.9]] }); // prettier-ignore
  climber(out, [[16.79, 0.1, 1.1], [16.79, 0.9, 1.0], [16.79, 1.7, 0.9]], [1, 0, 0], 0.26, 26, { seed: 4, k: 0.75, blooms: [['clematis', 8, ['#c23f7a', '#fff6fa'], 0.8]] }); // prettier-ignore
  // in the dark-soil strip between the two boxes, leading up to the lattice
  clump(out, 'fern', [17.4, -0.82], [0.4, 0.35], 4, { y: BED, k: 0.95 });
  clump(out, 'hosta', [18.4, -0.82], [0.45, 0.35], 4, { y: BED, k: 0.95 });
  clump(out, 'heuchera', [19.4, -0.82], [0.4, 0.32], 4, { y: BED, s: 'coralbell' });
  clump(out, 'petunia.veined', [19.8, -0.82], [0.22, 0.3], 3, { y: BED, s: 'petunia' });
  clump(out, 'cover', [18.5, -0.82], [1.4, 0.38], 10, { y: BED });
  // at the corner of the house, by the iron trellis
  leafy(out, [16.35, 0, 5.75], [0.75, 0.75, 0.6], '#6b9a4a', { seed: 4, n: 22, k: 0.7 });
});
export const items = [near, far, bed];
