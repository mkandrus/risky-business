// What there is to do: dares, ways to lose a ball, what brings one back, what hides one. Names of things: `surf` in the file of the part they are in.
//   dares   [id, what it says, { hits: [name, ...], into: name of a cup, from: name to stand on }, how hard 1..5]     docs/levels/rippers.md
//   ride    { name: [what the headline says, what happened, 'y', how high you can still get it, (s) => true when it is gone] }
//   over    the same two lines for a ball that lies in somebody else's garden (isOver in js/game.js)
//   said    { back: { name: [who, what they say, what happened] }, driver: for everything else }
// Ids of dares are kept in saved games: never give an old one to a new dare
import { inside } from '../../snowhouse/ground.js';
import { walker } from '../../snowhouse/index.js';
import { BEDS, FRONTS } from '../plan.js';
export const dares = [
  // the patio and the banner
  ['w1', 'Off a table with a cloth', { hits: ['clothtable'] }, 1],
  ['w7', 'Off the big speaker', { hits: ['speaker'] }, 2],
  ['w8', 'Into the galvanised bin', { hits: [], into: 'galvbin' }, 2],
  ['w4', 'Off the roof of the pergola', { hits: ['pergola.roof'] }, 4],
  ['w9', 'Insult the white cake (it can take it)', { hits: ['whitecake'] }, 4],
  ['w5', 'Into the big blue pot', { hits: [], into: 'bluepot' }, 2],
  ['w10', 'Hit the H on the banner', { hits: ['bannerH'] }, 4],
  // the lawn and the garden
  ['w2', 'Off the golden maple', { hits: ['maple'] }, 2],
  ['w3', 'Touch a sari flag', { hits: ['pennant'] }, 3],
  ['w11', 'Off the yellow stool', { hits: ['lawnstool'] }, 4],
  ['w6', 'Stand on the jumping rock: off the fence', { hits: ['boards'], from: 'jump' }, 2],
  ['w12', 'Make a splash in the bird bath', { hits: ['bath'] }, 3],
  // the lower yard
  ['w13', 'Off the biggest white spot on the mushroom', { hits: ['bigspot'] }, 3],
  ['w14', 'Off the hula hoop', { hits: ['hula'] }, 4],
  // the front
  ['w15', 'Off the arrow that says where the party is', { hits: ['arrowsign'] }, 2],
  // and one to dream of
  ['w16', 'Off the golden maple, into the big blue pot', { hits: ['maple'], into: 'bluepot' }, 5],
];
/** it has come to rest there */
const lies = (s) => s.vx * s.vx + s.vy * s.vy + s.vz * s.vz < 0.5;
/** well inside one of the big beds: more than half a metre behind its edging stones. At the edge you can still reach it */
const deep = (x, z) =>
  ['fence', 'south', 'wall', 'poplars', 'west', 'roses'].some(
    (k) => inside(BEDS[k], x, z) && FRONTS[k].every(([a, b]) => (a - x) * (a - x) + (b - z) * (b - z) > 0.3),
  );
/** more than a metre outside everything where people can walk */
const stay = walker(),
  out = (s) => {
    const q = { x: s.x, y: s.y, z: s.z };
    stay(q);
    return (q.x - s.x) * (q.x - s.x) + (q.z - s.z) * (q.z - s.z) > 1;
  };
export const over = [
  'is in somebody else’s garden',
  'It bounced twice where you couldn’t see it any more, and then somebody over there said “Oh!”, quite kindly.',
];
const JUICE = ['is at the bottom of the juice', 'It went in without a splash and sank past the mint. Everybody at the drinks table looked into the jar, and nobody wanted to put an arm in.'], // prettier-ignore
  AMONG = ['is in among the flowers', 'It rolled in under the tall ones. You would have to step on six different things to get to it, and nobody here is going to step on anything.'], // prettier-ignore
  all = (names, words, gone) => Object.fromEntries(names.map((k) => [k, [...words, 'y', -99, gone]])),
  /** what a ball may have touched last when it comes to rest in the big beds, and what lies behind the fences */
  PLANTS = ['bed', 'flowers', 'susans', 'asters', 'laurel'],
  OUTSIDE = ['ground', 'nbr', 'boards', 'city', 'car', 'mail', 'tree'];
export const ride = {
  ...all(['lawnjuice', 'lawnjarm', 'lawnjarj'], JUICE, (s) => s.y > 1.5 && lies(s)),
  roses: ['is in the roses', 'It is somewhere in the middle of them, where the stems are as thick as a thumb. You got one hand in as far as the wrist.', 'y', -99, lies], // prettier-ignore
  whiterose: ['is in the white rose', 'You can see it. It is lying behind about forty thorns, and it looks quite comfortable.', 'y', -99, lies], // prettier-ignore
  sharon: ['is in the big white bush', 'It went in among the flowers and the bush closed up behind it. You shook a branch, and only petals came out.', 'y', -99, lies], // prettier-ignore
  ...all(PLANTS, AMONG, (s) => lies(s) && deep(s.x, s.z)),
  ...all(OUTSIDE, over, (s) => lies(s) && out(s)),
  well: ['is down the window well', 'It dropped down by the basement window. The bottom is too far for your arm, and there is a frog down there who was there first.', 'y', -99, lies], // prettier-ignore
};
const TOM = ['Tom', 'Hold still. I’ve got the long spoon. There, and it smells of oranges now.', 'Fished out with a spoon.'], // prettier-ignore
  LORELIE = ['Lorelie', 'One foot here, and one foot there. I know where the gaps are, I left them for this. Here.', 'Lorelie got it out of the flowers.'], // prettier-ignore
  NEIGHBOUR = ['Neighbour', 'Yours, I think! It sounds lovely over there.', 'Thrown back from next door.'],
  each = (names, w) => Object.fromEntries(names.map((k) => [k, w]));
export const said = {
  driver: ['Somebody with a plate of cake', 'This was under our table. Is it yours?', 'Found among the shoes.'],
  back: {
    ...each(['lawnjuice', 'lawnjarm', 'lawnjarj'], TOM),
    ...each(PLANTS, LORELIE),
    ...each([...OUTSIDE, 'over'], NEIGHBOUR),
    roses: ['Lorelie', 'I know the way in. You go round the back of the red one. Here, it’s got a petal on it.', 'Lorelie got it out of the roses.'], // prettier-ignore
    whiterose: ['Lorelie', 'That one always scratches, but it never means it. There you are, love.', 'Lorelie got it out of the white rose.'], // prettier-ignore
    sharon: ['Lorelie', 'If you lift the lowest branch, it lets go of everything. Here.', 'Out from under the white bush.'], // prettier-ignore
    well: ['A voice in the basement', 'Is this anybody’s? The frog doesn’t want it.', 'Up out of the window well.'],
  },
};
