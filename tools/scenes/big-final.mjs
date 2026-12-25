// Six pictures that show the full-size Valparaíso as it is now.
import run, { useViews } from './big-lower.mjs';
useViews([
  ['hoop', [-13.4, 1.25, 13.4], [-17.6, 1.8, 17.6], 69],
  ['lane', [23.4, -2.35, 9.2], [24.3, -3, 18], 69],
  ['mirador', [-3.0, 1.4, 5.2], [3.4, 0.5, 14], 69],
  ['quay', [1.2, -8.8, 31.8], [14, -8.6, 33.4], 69],
  ['roofs', [-20.4, 9.2, 12], [-4, 2, 0], 69],
  ['lanetop', [23.4, 4.75, -9.4], [24.8, 2.2, 0], 69],
]);
export default run;
