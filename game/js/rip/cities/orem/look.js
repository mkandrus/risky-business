// The colours of the mall, and its light: a winter afternoon. The sun comes in through the roof and lies on the floor.
export const C = {
  // tiles: sand, terracotta, cream
  sand: '#cbb2a6',
  clay: '#ead9c4',
  tile: '#fbf6ea',
  dark: '#7d5a58', // the floor of the food court
  dark2: '#6c4c50',
  plaster: '#f4dda6',
  plaster2: '#e3cba9',
  vault: '#f7dd86',
  vault2: '#c9bfe8',
  rib: '#a08a7c',
  frame: '#7a4a38', // the wood round the shops
  under: '#5c3f52', // where no light comes: the lower side of beams
  flags: ['#fff6e6', '#f8ead6', '#fffaf0', '#f3e2cb', '#fbefdc', '#f0dcc8'],
  sun: '#f6d267', // the upper walls of the court
  timber: '#b7a28e',
  timber2: '#7b625f',
  plate: '#43396b', // iron, dark
  steel: '#a9b4cc',
  stones: ['#a3949a', '#8d7f8b', '#bcaaa4', '#76697c', '#c9b8ae', '#9a8584'],
  rock: ['#efe6ee', '#d5c9dc', '#b9abc9'],
  leather: '#b5603f',
  // the hall
  inlay: '#2f9d8f',
  cream: '#fff1d6',
  wall: '#9b70b4', // the upper floor
  wall2: '#8a5fa6',
  ceil: '#8461a4',
  ceil2: '#75508f',
  fascia: '#ffc987',
  fascia2: '#e79a68',
  glass: '#c79fdc', // the evening over the skylight
  glass2: '#9484d8',
  glass3: '#6c69c8',
  wood: '#b9703f',
  wood2: '#8a4f3e',
  iron: '#4b3a78',
  // shops
  pink: '#e8447a',
  teal: '#2f9d8f',
  cobalt: '#3f4bd1',
  red: '#f2552c',
  plum: '#4b3a78',
  plum2: '#6a5a9f',
  lilac: '#c9c3ea',
  butter: '#ffd56b',
  honey: '#f7a63f',
  lamp: '#ffe2a0', // the light in a shop
  lamp2: '#ffcf73',
  mint: '#8fe3cf',
  sky: '#8fd0ee',
  brick: '#b8504c',
  // plants, water
  leaf: '#2f8f73',
  leaf2: '#46a981',
  water: '#4fb4cf',
  water2: '#7fd0df',
  // outside
  snow: '#f1ecfb',
  snow2: '#cfc4ec',
  fir: '#34386f',
  ridge: '#8d7ccd',
};
/** late in the afternoon in January: the sun stands in the south west and shines through every opening in the roof */
export const SKY = {
  sun: [-45, 62],
  bands: [
    [-4, '#ffdcae'],
    [4, '#ffe3bb'],
    [12, '#ffeccd'],
    [22, '#e6e9ea'],
    [36, '#b9d6ee'],
    [60, '#94c3ee'],
    [90, '#82b4ea'],
  ],
  disc: '#fffaf0',
  glow: '#fff0c8',
  clouds: { n: 6, low: 14, high: 50, size: 0.9, seed: 17, lit: '#fffaf0', mid: '#ffe6cf', shade: '#d9c9e2', deep: '#b9b0dc' },
  lit: '#fff0c4',
  shade: '#ffe9dc',
  hazeNear: '#8a6a72',
  hazeFar: '#d8c0c8',
  hazeSun: '#ffd9a8',
  haze: 0,
  depth: 0.6,
  hue: 0.5,
  rich: 0.6,
}; // prettier-ignore
/** what lights whatever the sun does not reach: the lamps, and all the warm walls */
export const INDOOR = { from: [-22, -1, -26.2], to: [21.1, 12, 17.05], at: [26, -40, -70], fill: [1.02, 1.04, 1.08] };
