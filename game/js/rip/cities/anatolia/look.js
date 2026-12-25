// The colours of the cave hotels, and their light: first light, the sun a hand's breadth over the rim of the valley.
export const C = {
  // the rock: honey where it is young, rose and rust in the old layers. Never white: the sun does that
  layers: ['#efc897', '#f6dab0', '#d99c7c', '#c98270', '#e0ae80', '#fae3bc'],
  cut: '#d39a78', // where a chisel has been
  hat: '#8d6070', // the harder stone on top
  dark: '#3d2140', // a hole nobody lives in
  stain: '#a8685f', // where rain runs down
  far: ['#e8bda6', '#eecdb0', '#d9a7a6', '#f2d8bc'],
  // underfoot
  floor: '#c2957c',
  floor2: '#b98a78',
  slab: ['#d9b395', '#c8997f', '#e0be9c', '#bd8d78'],
  joint: '#a5766a',
  wet: '#8a6272',
  step: '#dab492',
  step2: '#c4967c',
  earth: '#a56d5a',
  // stone houses, cut in blocks
  stone: '#dfae74', // cut blocks: a warmer yellow than the rock
  blocks: ['#ebc48a', '#cf9860', '#e2b378', '#c18a5a'],
  stone2: '#a86f56',
  lime: '#fff1da',
  // wood, iron, doors. The dark that makes the light glow
  wood: '#653743',
  wood2: '#97583c',
  board: '#7f5150',
  under: '#4a2a42',
  bark: '#6b4340',
  pale: '#cc8e56',
  iron: '#38264c',
  teal: '#1a7480',
  teal2: '#1f5a68',
  blue: '#2f56ac',
  red: '#d2392f',
  green: '#3f7f58',
  // plants
  vine: '#5f8a3e',
  vine2: '#94ae48',
  vine3: '#3f6a40',
  poplar: '#86a04a',
  dry: '#d9b56a',
  // wool
  madder: '#b02c3a',
  indigo: '#273a80',
  saffron: '#f0a932',
  cream: '#fbe8c8',
  rose: '#e2607e',
  sea: '#25909a',
};
/** the lamp room: what turns away from the door keeps its colour there. The lamp hangs in its middle */
export const INDOOR = {
  from: [-5.75, -0.1, 7.05],
  to: [1.05, 3.1, 12.35],
  at: [-2.35, 2.5, 9.4],
  fill: [1, 0.86, 0.72],
};
/** the sun has just come up in the north east, over the valley: from the bowl it stands to the right of the balloons */
export const SKY = {
  sun: [122, 31],
  bands: [
    [-4, '#f0a884'],
    [2, '#ffc98a'],
    [8, '#ffdca6'],
    [15, '#f7d3bc'],
    [23, '#cfcbdc'],
    [32, '#93c4d6'],
    [46, '#5aa9c2'],
    [90, '#2f86a4'],
  ],
  disc: '#fffbe6',
  glow: '#ffe3a0',
  round: true,
  clouds: { n: 6, low: 12, high: 30, size: 0.95, seed: 14, clear: 30, lit: '#fff8e8', mid: '#ffe0d0', shade: '#d0b8d6', deep: '#9aa6d0' },
  lit: '#fff2de',
  shade: '#eee4ff',
  hazeNear: '#4a3a5c',
  hazeFar: '#cdb2cc',
  hazeSun: '#ffd9c0',
  haze: 0.8,
  depth: 0.72,
  hue: 0.45,
  rich: 0.6,
}; // prettier-ignore
