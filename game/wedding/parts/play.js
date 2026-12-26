// What there is to do: dares, ways to lose a ball, what brings one back, what hides one. Names of things: `surf` in the file of the part they are in.
//   dares   [id, what it says, { hits: [name, ...], into: name of a cup, from: name to stand on }, how hard 1..5]     docs/levels/rippers.md
//   ride    { name: [what the headline says, what happened, 'y', how high you can still get it, (s) => true when it is gone] }
//   said    { back: { name: [who, what they say, what happened] } }
// Ids of dares are kept in saved games: never give an old one to a new dare
export const dares = [
  ['w1', 'Off a table with a cloth', { hits: ['clothtable'] }, 1],
  ['w2', 'Off the golden maple', { hits: ['maple'] }, 2],
  ['w3', 'Touch a sari flag', { hits: ['pennant'] }, 3],
  ['w4', 'Off the roof of the pergola', { hits: ['pergola.roof'] }, 4],
  ['w5', 'Into the big blue pot', { hits: [], into: 'bluepot' }, 2],
  ['w6', 'Stand on the jumping rock: off the fence', { hits: ['boards'], from: 'jump' }, 2],
];
export const ride = {};
export const said = { back: {} };
