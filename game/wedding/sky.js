// The light of that afternoon, on its way into evening: the end of August. The sun stands low and warm behind the patio, so the shadows of the leaves come over the lawn towards it. What each word means: SKIES in
// js/paint/sky.js; what is not said here comes from `gold` there. sun: [compass degrees from +z towards +x, height in degrees]
export const SKY = {
  sun: [-54, 33],
  bands: [
    [-4, '#f3cf9c'],
    [4, '#fbe3b8'],
    [11, '#f3ead0'],
    [21, '#c5e3e0'],
    [38, '#8fcbe2'],
    [60, '#5caed8'],
    [90, '#3f8fc6'],
  ],
  disc: '#fffbe6',
  glow: '#ffe6ac',
  halo: 26,
  clouds: {
    n: 6,
    low: 8,
    high: 26,
    size: 0.95,
    seed: 19,
    clear: 30,
    lit: '#fff8e6',
    mid: '#fde6cb',
    shade: '#d3cbdf',
    deep: '#b2b6d6',
  },
  lit: '#fff4dc',
  shade: '#e6f4ec', // cool and a little green under the leaves
  hazeNear: '#4c5a46',
  hazeFar: '#b4c9c4',
  hazeSun: '#f8d9a0',
  haze: 0.75,
  depth: 0.62,
  hue: 0.45,
  /** grass, leaves and a pale house throw light back up: what is out of the sun keeps its own colour. Never murky */
  snowlight: 0.62,
  snowTint: '#d9d8c0',
  expo: 2.05,
  rich: 0.55,
};
