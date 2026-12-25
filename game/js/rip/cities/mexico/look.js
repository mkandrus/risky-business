// The colours of the café quarter, and its light: a clear late morning, high up, after a night of rain. No yellow over anything.
export const C = {
  // walls: strong paint that many summers have faded
  green: '#6fa287',
  green2: '#3f7a69',
  blue: '#4a78b8',
  blue2: '#2f4f8f',
  ochre: '#f0bd74',
  pink: '#e58a98',
  brick: '#a84d4c',
  yellow: '#f7dc8c',
  aqua: '#74b9ae',
  terra: '#d0694e',
  cream: '#f6e3c4',
  mustard: '#f3cd6c',
  coral: '#e8705c',
  rose: '#e0628c', // the courtyard
  deco: '#f6dfc0',
  teal: '#2f8583',
  // stone, iron, wood
  stone: '#ecdcc8',
  stone2: '#cfb8a8',
  lava: '#8d8099', // the dark stone all the streets here are made of
  lava2: '#7c7089',
  walk: '#dcc5b3',
  walk2: '#cdb2a2',
  gravel: '#d08a6c',
  iron: '#38335c',
  wood: '#8a4f3e',
  wood2: '#b9703f',
  pale: '#e0ab6c',
  // plants
  leaf: '#6f9148',
  leaf2: '#8cad54',
  jaca: '#c6aaf0',
  jaca2: '#e2cdfb',
  bougain: '#df3f86',
  water: '#6fc3d2',
};
/** the sun stands in the south east, high: fronts to the north and the west are lit, the café and the bakery lie in the shade */
export const SKY = {
  sun: [24, 54],
  bands: [
    [-4, '#dfe6da'],
    [4, '#e6efe4'],
    [14, '#bfe2ea'],
    [30, '#86c6e6'],
    [55, '#4fa3da'],
    [90, '#3a86c8'],
  ],
  glow: '#fff3d0',
  clouds: { n: 7, low: 10, high: 34, size: 1.05, seed: 8, lit: '#ffffff', mid: '#eef0f6', shade: '#c3cdea', deep: '#a3b2dc' },
  lit: '#fffaf0',
  hazeNear: '#3f4658',
  hazeFar: '#b5cbe0',
  hazeSun: '#fdeccb',
  haze: 0.9,
  depth: 0.5,
  hue: 0.4,
  rich: 0.65,
}; // prettier-ignore
