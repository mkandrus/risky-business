// Balls from the other half's version (origin/main 9ad840c): fifteen kinds the first machine never had, saved with the same seven tempers.
// They are painted with our drawing of the same thing, in the colours they were saved with. Nothing in the save is changed.
//
//   THEIRS           the kinds, by id: [name on the card, the way you would say it]
//   paintOf(ball)    { look, like, cols }: which drawing, and four colours. `like`: exactly one of the 24 of 2015, so it takes the
//                    colours of that entry in the catalogue. null when it is not one of theirs
import { hex01 } from '../util.js';
export const THEIRS = {
  starry: ['Starry Foil', 'starry foil'],
  grid: ['Windowpane Grid', 'windowpane grid'],
  baseball: ['Little Baseball', 'baseball'],
  soccer: ['Soccer Ball', 'soccer'],
  bball: ['Little Basketball', 'basketball'],
  vball: ['Little Volleyball', 'volleyball'],
  melon: ['Striped Melon', 'watermelon'],
  smiley: ['Smiley Face', 'smiley face'],
  skull: ['Pirate Skull', 'pirate skull'],
  heart: ['Frosted Heart', 'frosted heart'],
  mosaic: ['Shard Mosaic', 'shard mosaic'],
  frosted: ['Frosted Core', 'frosted core'],
  critter: ['Little Critter', 'clear critter'],
  marble: ['Folded Marble', 'folded marble'],
  tennis: ['Chalk Tennis', 'tennis'],
};
/** the 24 of 2015, as they are saved: kind and the first two colours */
const SAME = {
  'grid #1d8f44 #e8d425': 'grid',
  'starry #d9c468 #d42626': 'starfoil',
  'marble #c95228 #3ba6a8': 'strata',
  'smiley #f23869 #141414': 'pinksmile',
  'smiley #23599c #141414': 'biggrin',
  'smiley #255c9e #141414': 'bugeyes',
  'baseball #eae3ce #c42828': 'miniball',
  'cloud #e82c48 #f5eee8': 'cherry',
  'marble #38b532 #d95838': 'citrus',
  'mosaic #c9425b #efe2a8': 'shards',
  'marble #7c61a8 #f2efe4': 'lavender',
  'marble #5cd143 #f0eedc #9be66e': 'limecream',
  'frosted #eb4b32 #e0dcd8': 'coralcore',
  'frosted #ff482b #e4e0dc': 'neonblocks',
  'melon #36a838 #112210': 'rind',
  'critter #c7e823 #e2ef7a': 'bear',
  'heart #ed1e5c #f6dce4': 'heart',
  'skull #b81d24 #f5ecec': 'skull',
  'mosaic #ebca1e #ca2424': 'puzzle',
  'soccer #29e038 #141414': 'soccer',
  'bball #f04e11 #141414': 'hoops',
  'vball #f0ece4 #b81e24': 'volley',
  'tennis #009e3d #eaeaea': 'greentennis',
  'frosted #f42e6d #f5c7d4': 'pinkweb',
};
/** which drawing. Four of their kinds have more than one face, and the seed says which: the same steps as in their shader */
const LOOK = {
  starry: () => 'starfoil',
  grid: () => 'grid',
  baseball: () => 'miniball',
  soccer: () => 'soccer',
  bball: () => 'hoops',
  vball: () => 'volley',
  melon: () => 'rind',
  smiley: (s) => (s < 0.33 ? 'pinksmile' : s < 0.66 ? 'biggrin' : 'bugeyes'),
  skull: () => 'skull',
  heart: () => 'heart',
  mosaic: (s) => (s < 0.5 ? 'shards' : 'puzzle'),
  frosted: (s) => (s < 0.32 ? 'coralcore' : s < 0.5 ? 'neonblocks' : 'pinkweb'),
  critter: () => 'bear',
  marble: (s) => (s > 0.7 ? 'strata' : 'lavender'),
  tennis: () => 'greentennis',
};
const hex = (v) =>
    '#' +
    v
      .map((x) =>
        Math.round(Math.max(0, Math.min(1, x)) * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join(''),
  mix = (a, b, k) => hex(hex01(a).map((x, i) => x + (hex01(b)[i] - x) * k)),
  pale = (a) => mix(a, '#fffaf0', 0.45),
  /** the deep one: towards violet, and never black on a light ball */
  deep = (a) => {
    const [r, g, b] = hex01(a);
    return r * 0.3 + g * 0.6 + b * 0.1 > 0.75
      ? mix(a, '#8a5fb0', 0.55)
      : hex([r * 0.42 + 0.04, g * 0.3, b * 0.45 + 0.12]);
  };
/** their three colours in the places our drawing has for them. Everything not in here: main, second, main made pale, main made deep */
const COLS = {
  starfoil: (a, b) => [a, b, mix(a, '#fff6cf', 0.75), deep(a)],
  strata: (a, b, c) => [a, b, c, '#2a1850'],
  lavender: (a, b, c) => [a, b, c, deep(a)],
  shards: (a, b) => [a, b, pale(b), deep(a)], // theirs has two colours, and no more
  puzzle: (a, b, c) => [a, b, c, '#fffaf0'],
  coralcore: (a, b, c) => [a, pale(b), c, deep(a)],
  neonblocks: (a, b, c) => [a, pale(b), c, deep(a)],
  pinkweb: (a, b, c) => [a, pale(b), c, deep(a)],
  volley: (a, b) => [a, b, '#fffaf0', deep(b)],
  rind: (a, b, c) => [a, b, c, '#f7f0c4'],
  skull: (a, b) => [a, b, deep(a), '#2a1430'],
  biggrin: (a, b, c) => [a, b, c, deep(a)],
  bugeyes: (a, b, c) => [a, b, c, deep(a)],
  bear: (a, b) => [a, pale(b), pale(a), deep(a)],
};
const GOOD = /^#[0-9a-f]{6}$/i,
  memo = new Map();
export function paintOf(b) {
  const col = (Array.isArray(b?.col) ? b.col : []).map((c) => String(c).toLowerCase()),
    s = ((b?.seed || 0) % 997) / 997,
    like = SAME[`${b?.kind} ${col[0]} ${col[1]}`] || SAME[`${b?.kind} ${col[0]} ${col[1]} ${col[2]}`] || null;
  if (!like && !Object.hasOwn(THEIRS, b?.kind)) return null;
  // their machine can give a saved colour to another face than the one of 2015: the seed decides the face, the entry the colours
  const look = b.kind === 'cloud' || (b.kind === 'marble' && like && s <= 0.7) ? like : LOOK[b.kind](s),
    key = [look, like, ...col].join();
  if (!memo.has(key)) {
    const c = [0, 1, 2].map((i) => (GOOD.test(col[i]) ? col[i] : ['#ff5a1f', '#ffd23f', '#fff1d6'][i]));
    memo.set(key, {
      look,
      like: like === look ? like : null,
      cols: (COLS[look] || ((a, q) => [a, q, pale(a), deep(a)]))(...c),
    });
  }
  return memo.get(key);
}
