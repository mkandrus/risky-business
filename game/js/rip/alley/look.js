// The colours of the alley, and its light. Every piece takes its colours from here, so that the lane stays one picture.
export const C = {
  // wood, from the darkest beam to a scrubbed counter
  beam: '#6d3f48',
  wood: '#8c4c3e',
  wood2: '#b26a45',
  pale: '#dfa669',
  // walls
  plaster: '#f2dcb8',
  white: '#fff1d6',
  ochre: '#dca05c',
  clay: '#c98a63',
  green: '#2c6f6b', // Top Shelf, as inside
  green2: '#3f9a92',
  // roofs: slate blue that turns lilac in the shade, and one warm one
  tile: '#7d82a8',
  tile2: '#6d74a0',
  warm: '#b87268',
  tin: '#7f8fae',
  // underfoot
  stone: '#d8b79c',
  stone2: '#c6a392',
  road: '#b18f88',
  earth: '#a87a5c',
  moss: '#7d8a4c',
  // cloth, lamps, small things
  red: '#f2552c',
  red2: '#d13048',
  indigo: '#3a3f8f',
  navy: '#1e1b45',
  cream: '#fff1d6',
  butter: '#ffd56b',
  pink: '#e8447a',
  mint: '#8fe3cf',
  lilac: '#b9a5e8',
  leaf: '#6f8f45',
  lamp: '#ffd98a',
  glow: '#ffc871',
};
/** the end of a clear day: the sun comes over the low roofs on the left as you leave the home */
export const SKY = {
  sun: [-38, 35],
  bands: [
    [-4, '#f0a878'],
    [3, '#f9c78c'],
    [10, '#fbdca8'],
    [20, '#f0dcc0'],
    [34, '#b4cfd8'],
    [58, '#7fb0d0'],
    [90, '#5c92c0'],
  ],
  glow: '#ffd48a',
  clouds: {
    n: 5,
    low: 8,
    high: 22,
    size: 1.1,
    seed: 21,
    lit: '#fff0d0',
    mid: '#fbcfae',
    shade: '#d3aecb',
    deep: '#a99ac8',
  },
  hazeNear: '#4a3a3c',
  hazeFar: '#d3b0b0',
  hazeSun: '#ffc98a',
  haze: 1.15,
  depth: 0.5,
  hue: 0.45,
  rich: 0.6,
};
