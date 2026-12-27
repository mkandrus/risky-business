// The grass walk beside the house, from the wooden gate to the arbour: what likes shade along the wall (hydrangea, hosta, fern, dark red leaves),
// and between the little conifers at the fence (base/trees.js) what flowers there. The grass in the middle stays 2 m wide
import { BEDS, clump, leafy, piece } from '../../kit/index.js';
import { label } from './tools.js';
const wall = piece('garden walk wall', [0, 0, 0], 0, (out) => {
  const o = { inside: BEDS.shady };
  leafy(out, [9.35, 0.03, -6.62], [0.95, 1.0, 0.75], '#8cc460', { seed: 3, n: 34, k: 0.8, blooms: [['mophead', 7, ['#f6efe4', '#d8e4b0'], 0.7]] }); // prettier-ignore
  leafy(out, [12.75, 0.03, -6.62], [1.05, 1.1, 0.75], '#7db858', { seed: 5, n: 36, k: 0.8, blooms: [['mophead', 8, ['#7fa2f0', '#a99af0'], 0.7]] }); // prettier-ignore
  clump(out, 'hosta', [10.4, -6.7], [0.42, 0.24], 4, { ...o, k: 1.1 });
  clump(out, 'hosta', [14.0, -6.68], [0.45, 0.24], 4, { ...o, k: 1.05, seed: 3 });
  clump(out, 'fern', [11.35, -6.62], [0.5, 0.22], 5, { ...o, k: 1.05 });
  clump(out, 'fern', [15.0, -6.6], [0.32, 0.2], 3, o);
  clump(out, 'iresine', [11.9, -6.95], [0.28, 0.14], 4, { ...o, k: 0.8 });
  clump(out, 'iresine', [8.65, -6.75], [0.22, 0.2], 3, { ...o, k: 0.8 });
  clump(out, 'spire', [14.55, -6.5], [0.2, 0.14], 4, { ...o, colors: ['#f2a8c4', '#fff2f6'] });
  clump(out, 'spire', [10.0, -6.42], [0.22, 0.12], 4, { ...o, colors: ['#fff2f6', '#e88ab0'] });
  clump(out, 'moss', [11.0, -7.0], [1.8, 0.08], 9, o);
});
const fence = piece('garden walk fence', [0, 0, 0], 0, (out) => {
  const o = { inside: BEDS.row };
  clump(out, 'coneflower', [9.8, -9.95], [0.32, 0.25], 5, o);
  clump(out, 'daisy', [11.4, -9.85], [0.34, 0.25], 6, o);
  clump(out, 'susan', [13.0, -9.95], [0.32, 0.25], 5, { ...o, s: 'susans' });
  clump(out, 'aster.g', [14.5, -9.8], [0.3, 0.25], 4, { ...o, s: 'asters' });
  clump(out, 'cushion', [10.6, -9.52], [0.55, 0.09], 7, o);
  clump(out, 'cushion', [13.7, -9.52], [0.6, 0.09], 7, { ...o, colors: ['#e06fae', '#fff2f6'] });
  clump(out, 'geranium', [12.2, -9.5], [0.4, 0.09], 5, o);
  clump(out, 'fern', [8.6, -9.85], [0.18, 0.2], 2, { ...o, k: 0.9 });
  clump(out, 'salvia', [15.15, -9.65], [0.2, 0.12], 4, o);
  label(out, 'aster', [14.45, 0.04, -9.5], 0);
});
/** boards left over from the fence, leaning at the wall behind the open gate: nobody can squeeze in between the two and get stuck */
const spare = piece('garden spare boards', [6.45, 0, -8.27], 0, (out) => {
  for (let i = 0; i < 6; i++) out.box([-0.7 + i * 0.28, 0.86 - (i % 3) * 0.05, 0], [0.26, 1.5 - (i % 3) * 0.1, 0.1], { m: 'wall', c: ['#a4abb6', '#98a0ac', '#adb4c0'][i % 3], s: 'boards', pitch: -0.03 }); // prettier-ignore
}, { surf: 'boards' }); // prettier-ignore
export const items = [wall, fence, spare];
