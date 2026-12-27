// Signature backyard flower drifts across Grandma's beds and backdoor step pots. Pure, runs in node.
// Respects the fence photo line (t 1.8..8.7: low blooms only, < 0.75 m), Lorelie's standing spots
// (21.2, -0.8 by the planters; 7.45, 15.3 by the roses), the concrete walk (z 12.93..14.44), and every bed border.
import '../../kit/grandma-flowers.js';
import { BEDS, clump, cos, flower, piece, sin } from '../../kit/index.js';
import { potted } from './tools.js';
const U = [0.861, 0.508],
  F = (t, d) => [26.5 + U[0] * t - U[1] * d, -5 + U[1] * t + U[0] * d],
  TURN = -0.533;
export const surf = {
  lantana: { label: 'the lantana', mat: 'cloth', call: true, risk: 2 },
  blackblue: { label: 'the black-and-blue salvia', mat: 'cloth', call: true, risk: 2 },
  calendula: { label: 'the marigolds', mat: 'cloth', call: true, risk: 2 },
  petunia: { label: 'the veined petunias', mat: 'cloth', call: true, risk: 3 },
  dahlia: { label: 'the bicolor dahlias', mat: 'cloth', call: true, risk: 3 },
  coralbell: { label: 'the coral bells', mat: 'cloth', call: true, risk: 2 },
};
/** long fence bed: low border blooms under the photo line (t 1.8..8.7), taller perennials outside it */
const fence = piece('grandma fence blooms', [0, 0, 0], 0, (out) => {
  const g = (kind, t, d, rt, rd, n, o = {}) =>
    clump(out, kind, F(t, d), [rt, rd], n, { a: TURN, inside: BEDS.fence, seed: Math.round(t * 10) + 3, ...o });
  // left of the photo line (t < 1.8)
  g('salvia.blackblue', 0.95, 1.25, 0.32, 0.25, 4, { s: 'blackblue' });
  g('columbine', 1.25, 1.75, 0.3, 0.2, 3);
  // under the photo line (t 1.8..8.7): strictly low blooms (< 0.75 m)
  g('calendula', 3.5, 1.55, 0.45, 0.25, 4, { s: 'calendula' });
  g('petunia.veined', 4.6, 1.85, 0.45, 0.2, 4, { s: 'petunia' });
  g('coreopsis.gold', 5.2, 1.35, 0.45, 0.25, 4);
  g('heuchera', 6.2, 1.55, 0.45, 0.25, 4, { s: 'coralbell' });
  g('squill', 7.9, 1.95, 0.45, 0.16, 5);
  // right of the photo line (t > 9.0)
  g('lantana', 10.35, 1.55, 0.45, 0.28, 4, { s: 'lantana' });
  g('columbine', 10.9, 2.0, 0.4, 0.18, 3);
  g('echinacea.meringue', 12.6, 1.65, 0.45, 0.25, 4);
  g('dahlia.collar', 13.3, 1.15, 0.4, 0.25, 4, { s: 'dahlia' });
  g('salvia.blackblue', 14.3, 0.9, 0.38, 0.25, 4, { s: 'blackblue' });
  g('echinacea.scarlet', 15.65, 1.35, 0.42, 0.28, 4);
  g('echinacea.pompom', 16.5, 1.9, 0.4, 0.25, 4);
});
/** house bed and grass walk beds: leaves (21.2, -0.8) completely open */
const house = piece('grandma house blooms', [0, 0, 0], 0, (out) => {
  const h = { inside: BEDS.house },
    sh = { inside: BEDS.shady },
    rw = { inside: BEDS.row };
  clump(out, 'lantana', [21.65, 1.05], [0.35, 0.35], 4, { ...h, seed: 21, s: 'lantana' });
  clump(out, 'petunia.veined', [22.15, 2.35], [0.22, 0.45], 4, { ...h, seed: 22, s: 'petunia' });
  clump(out, 'calendula', [21.35, 3.85], [0.4, 0.3], 4, { ...h, seed: 23, s: 'calendula' });
  clump(out, 'heuchera', [20.25, 4.75], [0.45, 0.2], 4, { ...h, seed: 24, s: 'coralbell' });
  clump(out, 'coreopsis.gold', [21.65, -2.9], [0.35, 0.35], 4, { ...h, seed: 25 });
  clump(out, 'squill', [22.2, -2.05], [0.16, 0.35], 4, { ...h, seed: 26 });
  clump(out, 'columbine', [21.05, -3.75], [0.35, 0.25], 3, { ...h, seed: 27 });
  // shade walk beside the house and border along the side fence
  clump(out, 'heuchera', [10.85, -6.9], [0.55, 0.16], 4, { ...sh, seed: 31, s: 'coralbell' });
  clump(out, 'columbine', [13.45, -6.82], [0.5, 0.18], 4, { ...sh, seed: 32 });
  clump(out, 'squill', [14.65, -7.02], [0.55, 0.1], 4, { ...sh, seed: 33 });
  clump(out, 'calendula', [9.35, -9.68], [0.4, 0.18], 4, { ...rw, seed: 34, s: 'calendula' });
  clump(out, 'coreopsis.gold', [12.25, -9.9], [0.45, 0.2], 4, { ...rw, seed: 35 });
  clump(out, 'petunia.veined', [14.2, -9.52], [0.45, 0.12], 4, { ...rw, seed: 36, s: 'petunia' });
});
/** roses, bird bath corner, and backdoor terracotta step pots: leaves (7.45, 15.3) and the concrete path clear */
const roses = piece('grandma rose blooms', [0, 0, 0], 0, (out) => {
  const ro = { inside: BEDS.roses },
    co = { inside: BEDS.corner };
  clump(out, 'salvia.blackblue', [6.1, 16.45], [0.4, 0.35], 4, { ...ro, seed: 41, s: 'blackblue' });
  clump(out, 'salvia.blackblue', [8.65, 16.85], [0.35, 0.35], 3, { ...ro, seed: 42, s: 'blackblue' });
  clump(out, 'echinacea.meringue', [5.25, 16.85], [0.45, 0.3], 4, { ...ro, seed: 43 });
  clump(out, 'dahlia.collar', [9.2, 17.35], [0.4, 0.35], 4, { ...ro, seed: 44, s: 'dahlia' });
  clump(out, 'henchicks', [4.9, 14.68], [0.75, 0.12], 5, { ...ro, seed: 45 });
  clump(out, 'henchicks', [3.35, 15.1], [0.25, 0.3], 3, { ...ro, seed: 46 });
  clump(out, 'squill', [5.85, 14.62], [0.65, 0.1], 5, { ...ro, seed: 47 });
  clump(out, 'henchicks', [3.65, 12.52], [0.45, 0.1], 3, { ...co, seed: 48 });
  clump(out, 'squill', [4.9, 12.54], [0.45, 0.08], 4, { ...co, seed: 49 });
  clump(out, 'heuchera', [4.35, 12.05], [0.4, 0.2], 3, { ...co, seed: 50, s: 'coralbell' });
  // upper backdoor terracotta pot: lush veined petunias, marigolds and lantana
  potted(
    out,
    [4.54, 1.02, 10.12],
    0.3,
    [
      ['lantana', '#ffffff', 0.72, 0.15],
      ['calendula', '#ffffff', 0.78, 0.46],
      ['petunia.veined', '#ffffff', 0.85, 0.58],
      ['petunia.veined', '#ffffff', 0.82, 0.58],
    ],
    11,
    'petunia',
  );
  // lower step terracotta pot (geraniums already planted by roses.js): tuck veined petunias along its rim
  for (const a of [0.9, 3.8])
    flower(out, 'petunia.veined', [5.21 + sin(a) * 0.26, 0.72, 12.12 + cos(a) * 0.26], { k: 0.85, yaw: a });
});
/** east wall, south border, and lower yard beds */
const borders = piece('grandma border blooms', [0, 0, 0], 0, (out) => {
  const wa = { inside: BEDS.wall },
    so = { inside: BEDS.south },
    po = { inside: BEDS.poplars },
    we = { inside: BEDS.west };
  clump(out, 'lantana', [40.68, 10.05], [0.24, 0.45], 4, { ...wa, seed: 61, s: 'lantana' });
  clump(out, 'echinacea.scarlet', [40.72, 13.6], [0.25, 0.45], 4, { ...wa, seed: 62 });
  clump(out, 'coreopsis.gold', [40.75, 15.1], [0.25, 0.4], 4, { ...wa, seed: 63 });
  clump(out, 'heuchera', [23.4, 20.85], [0.55, 0.2], 4, { ...so, seed: 64, s: 'coralbell' });
  clump(out, 'echinacea.pompom', [28.1, 20.9], [0.55, 0.25], 4, { ...so, seed: 65 });
  clump(out, 'calendula', [31.4, 21.05], [0.55, 0.2], 4, { ...so, seed: 66, s: 'calendula' });
  clump(out, 'columbine', [20.0, 20.9], [0.5, 0.22], 3, { ...so, seed: 67 });
  clump(out, 'echinacea.scarlet', [-16.2, 20.65], [0.65, 0.3], 4, { ...po, seed: 71 });
  clump(out, 'echinacea.pompom', [-8.8, 20.75], [0.65, 0.3], 4, { ...po, seed: 72 });
  clump(out, 'heuchera', [-12.2, 20.55], [0.6, 0.25], 4, { ...po, seed: 73, s: 'coralbell' });
  clump(out, 'columbine', [-4.6, 20.85], [0.55, 0.25], 3, { ...po, seed: 74 });
  clump(out, 'lantana', [-20.65, 15.25], [0.3, 0.45], 4, { ...we, seed: 75, s: 'lantana' });
  clump(out, 'calendula', [-20.55, 18.1], [0.3, 0.45], 4, { ...we, seed: 76, s: 'calendula' });
  clump(out, 'coreopsis.gold', [-20.65, 19.4], [0.3, 0.4], 4, { ...we, seed: 77 });
});
export const items = [fence, house, roses, borders];
