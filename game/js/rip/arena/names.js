// What the six arenas are called, and how they are painted. Plain data, runs in node.
//   NAMES[id] = { name, line }     line: what the ground does, for the board in a cup and wherever one picks
//   LOOK[id]                       colours, for bowl.js
export const NAMES = {
  round: { name: 'Soup Bowl', line: 'A plain bowl' },
  deep: { name: 'Bucket', line: 'Steep, with a high wall' },
  hill: { name: 'Big Bump', line: 'A hill in the middle' },
  gaps: { name: 'Three Doors', line: 'Out through the gaps only' },
  track: { name: 'Fast Lane', line: 'The ring makes you faster' },
  twin: { name: 'Two Ponds', line: 'Two dips, one ridge' },
};
/**
 * tones   the floor from its lowest place to its highest, one step of light each. Darker and duller than anything that spins on it
 * levels  heights, in metres, where the next tone begins
 * relief  how much steeper the floor is lit than it is, so that a hump has a light and a dark side
 * wall    three tones, up the wall
 * pond    twin: the dips, from their edge down, each from the height in depth
 * line    the one line at every edge. thin: the circle the ring of the rip closes onto
 * rim     colours along the top edge by turns, cuts: into so many lengths
 * boards  the staves, by turns. mark: 0 leaf 1 triangle 2 drop 3 hoops 4 checks 5 two dots
 * foot    how wide it stands, as a share of its top. seat: half the length of the seat's own colour on the rim, radians
 */
export const LOOK = {
  round: {
    tones: ['#1d4f5e', '#235c6a', '#2a6a77', '#327885', '#3b8792'],
    levels: [0.032, 0.066, 0.115, 0.165],
    wall: ['#4c9ba1', '#5caaad', '#6fbab9'],
    line: '#cfe0d2',
    thin: '#7fb0ae',
    rim: ['#e4502f', '#fbe6c4'],
    cuts: 12,
    boards: ['#2f8f86', '#fbe6c4', '#e4502f', '#fbe6c4', '#3a4bbf', '#fbe6c4', '#f0b23e', '#fbe6c4'],
    mark: 0,
    foot: 0.86,
    seat: 0.27,
  },
  deep: {
    tones: ['#33264f', '#3f2f5f', '#4c3a70', '#594681'],
    levels: [0.025, 0.06, 0.105],
    wall: ['#6b5795', '#7c68a5', '#8e7ab4'],
    line: '#ddd0e6',
    thin: '#8877a6',
    rim: ['#f0b23e'],
    cuts: 12,
    boards: ['#5b4788', '#6b5599'],
    mark: 3,
    foot: 0.97,
    seat: 0.27,
  },
  hill: {
    tones: ['#51633f', '#5c6e48', '#697b50', '#778859', '#879765'],
    levels: [0.096, 0.125, 0.155, 0.19],
    relief: 4,
    wall: ['#8a9a63', '#99a870', '#a9b67e'],
    line: '#ece6c0',
    thin: '#a9b27c',
    rim: ['#fbe6c4', '#5f8a4a', '#5f8a4a', '#5f8a4a'],
    cuts: 32,
    boards: ['#5f8a4a', '#fbe6c4', '#8a5a3c', '#fbe6c4'],
    mark: 1,
    foot: 0.86,
    seat: 0.27,
  },
  gaps: {
    tones: ['#46322f', '#543d38', '#634942', '#72564d'],
    levels: [0.02, 0.05, 0.09],
    wall: ['#866a5e', '#977a6c', '#a98c7c'],
    line: '#ead7c0',
    thin: '#94776a',
    door: '#d9a04a',
    rim: ['#fbe6c4'],
    cuts: 12,
    boards: ['#a4633f', '#b97a50'],
    mark: 3,
    foot: 0.86,
    seat: 0.11,
  },
  track: {
    tones: ['#2c3049', '#363b57', '#414766', '#4c5375'],
    levels: [0.016, 0.042, 0.075],
    relief: 2.5,
    wall: ['#666d92', '#767da2', '#878eb1'],
    lane: '#8f94ad',
    line: '#e4e2e0',
    thin: '#6d7394',
    rim: ['#fbe6c4', '#2b2f55'],
    cuts: 48,
    boards: ['#fbe6c4', '#2b2f55'],
    mark: 4,
    foot: 0.9,
    seat: 0.27,
  },
  twin: {
    tones: ['#5f3049', '#6d3b53', '#7d475f', '#8c566d', '#9a667b'],
    levels: [0.05, 0.08, 0.11, 0.145],
    pond: ['#6293a6', '#4b7a90', '#38617a', '#294a62', '#1d364b'],
    depth: [0.092, 0.081, 0.069, 0.058, 0.05],
    relief: 5,
    wall: ['#a67186', '#b48296', '#c294a5'],
    line: '#f0dcd8',
    thin: '#8d576e',
    rim: ['#fbe6c4', '#4f8fb0'],
    cuts: 8,
    boards: ['#4f8fb0', '#fbe6c4', '#8a4a66', '#fbe6c4'],
    mark: 5,
    foot: 0.86,
    seat: 0.27,
  },
};
