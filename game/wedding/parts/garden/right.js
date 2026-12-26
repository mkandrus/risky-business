// The right side of the lawn: the iron arch over the gate with its climbers, the clipped box hedge and the tall loose shrubs at the stone wall, laurels
// along the other wall, black-eyed Susans at everybody's feet, and what grows round the jumping rock. The rock stays open towards the lawn and the lamp:
// one climbs it from there
import { BEDS, climber, clump, lay, leafy, piece, sin, cos, sprigs } from '../../kit/index.js';
const WX = 42.13; // the face of the wall
export const surf = {
  hedge: { label: 'the clipped box hedge', mat: 'cloth', call: true, risk: 1 },
  arch: { label: 'the iron arch', mat: 'metal', call: true, risk: 4 },
  laurel: { label: 'the laurels', mat: 'cloth', call: true, risk: 1 },
  gatevine: { label: 'the climber on the arch', mat: 'cloth', call: true, risk: 3 },
};
const arch = piece('garden arch', [42.3, 0, 6.81], -90, (out) => {
  const c = { m: 'metal', c: '#2f2a30', s: 'arch', seg: 5 },
    R = 1.3,
    P = (a, z) => [-cos(a) * R, 2.35 + sin(a) * 1.05, z];
  for (const z of [0.38, -0.38]) {
    for (const x of [-R, R]) out.rod([x, 0, z], [x, 2.35, z], 0.026, c);
    for (let i = 0; i < 10; i++) out.rod(P((i / 10) * Math.PI, z), P(((i + 1) / 10) * Math.PI, z), 0.024, { ...c, d: 1, open: 1 }); // prettier-ignore
  }
  for (let i = 0; i <= 10; i += 1)
    out.rod(P((i / 10) * Math.PI, -0.38), P((i / 10) * Math.PI, 0.38), 0.014, { ...c, d: 1 });
  for (const x of [-R, R])
    for (const y of [0.5, 1.1, 1.7, 2.3]) out.rod([x, y, -0.38], [x, y, 0.38], 0.014, { ...c, d: 1 });
  // roses go up on the left, a clematis on the right, and they meet at the top
  climber(out, [[-R, 0.1, 0.42], [-R, 1.2, 0.45], [-R, 2.35, 0.42]], [-0.3, 0, 1], 0.36, 46, { seed: 21, blooms: [['rosehead', 14, ['#f2a0b0', '#fbd3df'], 0.8]] }); // prettier-ignore
  climber(out, [[R, 0.1, 0.42], [R, 1.2, 0.45], [R, 2.35, 0.42]], [0.3, 0, 1], 0.34, 42, { seed: 22, blooms: [['clematis', 14, ['#7a4ac0', '#9a6ad8'], 0.95]] }); // prettier-ignore
  sprigs(out, 'sprig', (i, r) => { const a = 0.1 + r() * 2.94, p = P(a, (r() - 0.5) * 0.9); return [p[0], p[1] + 0.04, p[2], [-cos(a), sin(a) + 0.3, (r() - 0.5) * 0.8]]; }, 84, { seed: 5 }); // prettier-ignore
  sprigs(out, 'rosehead', (i, r) => { const a = 0.1 + r() * 1.7, p = P(a, 0.1 + r() * 0.35); return [p[0] * 1.06, p[1] + 0.12, p[2], [-cos(a), sin(a), 0.7]]; }, 17, { seed: 6, colors: ['#f2a0b0', '#fbd3df', '#e98aa2'], k: 0.8 }); // prettier-ignore
  sprigs(out, 'clematis', (i, r) => { const a = 1.9 + r() * 1.1, p = P(a, 0.1 + r() * 0.35); return [p[0] * 1.06, p[1] + 0.12, p[2], [-cos(a), sin(a), 0.7]]; }, 11, { seed: 7, colors: ['#7a4ac0', '#9a6ad8'] }); // prettier-ignore
});
/** a hedge cut with a string: a body with a soft top edge, small leaves all over it */
const hedge = (out, [x, y, z], [w, h, d], seed = 1) => {
  const e = 0.09,
    c = '#4f7f3a',
    P = [
      [-w / 2, 0],
      [w / 2, 0],
      [w / 2, h - e],
      [w / 2 - e, h],
      [-w / 2 + e, h],
      [-w / 2, h - e],
    ];
  out.in(x, y, z, 0, (q) => {
    q.prism(P, -d / 2, d / 2, { m: 'leaf', c, s: 'hedge' });
    sprigs(q, 'sprig', (i, r) => {
      const f = r() * (w * d + 2 * h * d * 0.9 + 2 * w * h * 0.6);
      if (f < w * d) return [(r() - 0.5) * w, h - 0.02, (r() - 0.5) * d, [(r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7]];
      if (f < w * d + h * d * 1.6) return [-w / 2 + 0.02, r() * h, (r() - 0.5) * d, [-1, 0.25, (r() - 0.5) * 0.8]];
      const s = r() < 0.5 ? 1 : -1;
      return [(r() - 0.5) * w, r() * h, s * (d / 2 - 0.02), [(r() - 0.5) * 0.8, 0.25, s]];
    }, Math.round((d * h + w * h) * 48), { k: 0.62, seed, colors: ['#5a8f40', '#6fa34a', '#4a7a38'] }); // prettier-ignore
  });
};
const wall = piece('garden wall bed', [0, 0, 0], 0, (out) => {
  const o = { inside: BEDS.wall };
  hedge(out, [41.45, 0, 10.7], [1.0, 1.25, 2.9], 3);
  leafy(out, [41.5, 0, 13.1], [1.4, 2.9, 1.5], '#7fa84e', {
    seed: 5,
    n: 153,
    blooms: [['star', 34, ['#fffaf0'], 1.1]],
  });
  leafy(out, [41.55, 0, 15.1], [1.3, 2.3, 1.4], '#98b85a', {
    seed: 6,
    n: 119,
    colors: ['#98b85a', '#b1cb70', '#c79a6a'],
  });
  leafy(out, [41.6, 0, 8.75], [0.8, 1.9, 0.8], '#648f42', {
    seed: 7,
    n: 36,
    blooms: [['sharon.blue', 9, undefined, 0.7]],
  });
  climber(out, [[WX, 0.4, 9.4], [WX, 1.5, 9.9], [WX, 2.3, 11.2], [WX, 2.45, 12.4]], [-1, 0, 0], 0.42, 62, { seed: 14, colors: ['#4f8040', '#679a49', '#7dac55'], blooms: [['clematis', 10, ['#fff6fa'], 0.8]] }); // prettier-ignore
  climber(out, [[WX, 0.1, 16.6], [WX, 1.2, 16.9], [WX, 2.3, 17.6]], [-1, 0, 0], 0.4, 40, { seed: 15, colors: ['#5d8c40', '#c0703f', '#8a9f48'] }); // prettier-ignore
  clump(out, 'susan', [40.65, 12.35], [0.3, 0.7], 8, { ...o, s: 'susans' });
  clump(out, 'susan', [40.75, 14.2], [0.3, 0.5], 6, { ...o, s: 'susans', k: 0.9 });
  clump(out, 'aster.g', [40.65, 9.3], [0.25, 0.4], 4, { ...o, s: 'asters' });
  clump(out, 'cushion', [40.6, 10.6], [0.16, 0.7], 6, { ...o, colors: ['#8a5fd0', '#fff2f6'] });
  clump(out, 'sedum', [40.7, 13.25], [0.2, 0.3], 3, o);
  clump(out, 'coreopsis', [40.9, 15.6], [0.3, 0.3], 4, o);
  clump(out, 'cover', [40.7, 11.8], [0.35, 2.6], 14, o);
});
const south = piece('garden laurels', [0, 0, 0], 0, (out) => {
  const o = { inside: BEDS.south },
    g = { kind: 'glossy', colors: ['#3f7a3c', '#35693a', '#528c44'], surf: 'laurel' };
  leafy(out, [20.2, 0, 21.45], [1.9, 1.95, 1.4], '#3f7038', { ...g, seed: 3, n: 136 });
  leafy(out, [22.7, 0, 21.6], [1.6, 2.6, 1.2], '#86ad50', { seed: 8, n: 136, blooms: [['mophead', 9, ['#f6efe4', '#f0b4cc'], 0.75]] }); // prettier-ignore
  leafy(out, [25.2, 0, 21.4], [2.1, 2.2, 1.45], '#3b6b3a', { ...g, seed: 5, n: 161 });
  leafy(out, [27.75, 0, 21.55], [1.5, 1.7, 1.2], '#6f9a45', { seed: 9, n: 95, blooms: [['mophead', 12, ['#8fa0e8', '#c79ae0'], 0.75]] }); // prettier-ignore
  hedge(out, [30.4, 0, 21.75], [2.4, 1.15, 0.8], 6);
  leafy(out, [33.4, 0, 21.55], [1.9, 2.1, 1.2], '#447a3e', { ...g, seed: 7, n: 136 });
  clump(out, 'susan', [21.6, 20.75], [0.75, 0.25], 7, { ...o, s: 'susans' });
  clump(out, 'susan', [26.6, 20.85], [0.7, 0.25], 7, { ...o, s: 'susans', k: 0.92 });
  clump(out, 'hosta', [24.1, 20.8], [0.7, 0.2], 5, o);
  clump(out, 'hosta', [28.9, 21.0], [0.5, 0.2], 4, o);
  clump(out, 'fern', [19.1, 21.0], [0.3, 0.3], 2, { ...o, k: 0.9 });
  clump(out, 'plume', [31.9, 21.65], [0.15, 0.15], 1, o);
  clump(out, 'cushion', [30.4, 21.05], [0.9, 0.12], 7, { ...o, colors: ['#e06fae', '#fff2f6'] });
  clump(out, 'zinnia', [34.75, 21.4], [0.3, 0.3], 4, o);
  clump(out, 'cover', [25.5, 20.75], [5.5, 0.25], 26, o);
  climber(
    out,
    [
      [21.4, 0.2, 22.33],
      [21.6, 1.4, 22.33],
      [22.4, 2.4, 22.33],
    ],
    [0, 0, -1],
    0.45,
    36,
    { seed: 16 },
  );
  climber(out, [[29.0, 0.2, 22.33], [29.2, 1.5, 22.33], [30.6, 2.4, 22.33], [32.2, 2.45, 22.33]], [0, 0, -1], 0.42, 60, { seed: 17, colors: ['#4f8040', '#7dac55', '#b5613a'] }); // prettier-ignore
});
const rock = piece('garden rock', [0, 0, 0], 0, (out) => {
  // a collar of mulch behind it, from the wall to the old tree
  const y = 0.02,
    ring = [[41.15, 18.35], [42.1, 17.9], [42.1, 22.35], [38.2, 22.35], [38.35, 21.75], [39.2, 21.55], [40.4, 21.75], [41.2, 21.1], [41.0, 19.9], [40.95, 19.0]], // prettier-ignore
    o = { y };
  lay(out, [ring], () => y, { c: '#6d4c3a', s: 'bed' });
  clump(out, 'plume', [41.65, 18.7], [0.2, 0.3], 2, o);
  clump(out, 'susan', [41.6, 20.0], [0.25, 0.6], 6, { ...o, s: 'susans' });
  clump(out, 'aster.g', [41.55, 21.4], [0.3, 0.35], 4, { ...o, s: 'asters' });
  clump(out, 'fern', [39.0, 22.0], [0.4, 0.15], 3, o);
  clump(out, 'sedum', [40.95, 21.95], [0.35, 0.2], 3, o);
  clump(out, 'hosta', [38.55, 22.05], [0.2, 0.15], 1, o);
  clump(out, 'cushion', [41.05, 18.75], [0.12, 0.35], 3, { ...o, colors: ['#8a5fd0'] });
  clump(out, 'moss', [40.95, 20.6], [0.15, 0.8], 5, o);
  leafy(out, [36.9, 0, 21.75], [1.6, 1.5, 1.1], '#5d8c42', { seed: 12, n: 85, blooms: [['mophead', 7, ['#f0b4cc', '#f6efe4'], 0.7]] }); // prettier-ignore
});
export const items = [arch, wall, south, rock];
