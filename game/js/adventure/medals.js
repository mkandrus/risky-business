// What the medals cost in the games for points, and where the chalk box is. Bronze, silver, gold, and the score of whoever hosts it.
// Suggested by assets-src/score-lab.mjs with three simulated players, to be corrected from real runs: docs/plans/challenges.md, section 6
export const BEST = [30, 110, 160, 210];
export const POINTS = {
  snowhouse: { jam: [140, 600, 1110, 1690], box: { at: [-14.48, 0, -16.43], medals: [100, 430, 600, 850] } },
  wedding: { jam: [130, 650, 1140, 1710], box: { at: [11.39, 0, 11.51], medals: [90, 360, 550, 810] } },
  valparaiso: { jam: [90, 640, 1360, 2130], box: { at: [2.78, 0, 4.97], medals: [50, 400, 720, 1100] } },
  bangkok: { jam: [130, 670, 1240, 1910], box: { at: [-7.16, 0, -1.06], medals: [90, 340, 590, 840] } },
  perugia: { jam: [90, 530, 1020, 1570], box: { at: [0.84, 0, 2.08], medals: [60, 320, 610, 960] } },
  orem: { jam: [130, 600, 1090, 1680], box: { at: [1.41, 0, -7.2], medals: [100, 370, 560, 870] } },
  malibu: { jam: [70, 600, 1080, 1610], box: { at: [1.59, 0.01, -3.77], medals: [50, 430, 600, 820] } },
  anatolia: { jam: [90, 670, 1150, 1700], box: { at: [4.1, 0, -0.8], medals: [60, 310, 530, 800] } },
  mexico: { jam: [150, 700, 1280, 1970], box: { at: [3.71, 0, 7.93], medals: [110, 410, 630, 930] } },
  alley: { jam: [150, 650, 1260, 1940], box: { at: [4.92, 0, 0.63], medals: [110, 360, 670, 1010] } },
};
/** version: the garden or the snowy yard. town: where neither has its own */
export const medalsOf = (version, town, kind) => {
  const q = POINTS[version] || POINTS[town];
  return kind === 'best' ? BEST : (kind === 'box' ? q?.box?.medals : q?.jam) || [100, 400, 800, 1200];
};
export const boxOf = (version, town) => (POINTS[version] || POINTS[town])?.box?.at || null;
