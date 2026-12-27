// Every ball in the machine: who it is, what it is good at, and what it can do. Plain data and sums: no drawing, runs anywhere.
//
//   BALLS                 what the machine has. RARITIES the five steps, weakest first. BY.koi finds one, also from RETIRED
//   entryOf(ball)         the catalogue entry of a saved ball. Balls from before the catalogue get one made up for them
//   statsOf(ball)         0..100 each, with what your time together has added
//   specOf(ball)          the numbers the simulation wants: sim.give(slot, specOf(ball))
//   abilityOf(ball)       { id, lvl, later } what it can do right now. later: the trick that wakes up when its dream comes true
//   fxOf(ball)            colours and shapes of its trail and glow, for whoever draws throws
//
// A saved ball only remembers `kind` (its place in this list), its colours, name, bond, scuffs and story. Change a stat here and
// every ball of that kind changes, everywhere.
//
// How the balance works. Four stats say how good a ball is: bounce, grip, curve, speed. A step up in rarity adds about 7 to all of
// them, so rarer is truly better. Weight and size are character, not quality. Every ball gives something up for what it is best at.
// Bond adds up to 30, so a common ball that is Family beats a legendary one you just met. No ball can do its
// trick before its dream has come true, a legendary one neither. `node assets-src/balls.test.mjs --table` prints it all.
import { define, T } from '../tuning.js';
import { abilityIndex } from '../sim/abilities.js';
import { THEIRS, paintOf } from './theirs.js';
import { STAND_BALLS, standBallsFor } from './stand-balls.js';
import { PERK_BY, BUDGET, perkEffects } from './perks.js';
export { STAND_BALLS, standBallsFor, perkEffects };
define(
  'balls',
  'Balls: what stats mean',
  {
    rLo: [0.035, 0.02, 0.045, 'Smallest ball (size 0)', 'm'],
    rHi: [0.057, 0.045, 0.1, 'Biggest ball (size 100)', 'm'],
    eLo: [0.81, 0.6, 0.88, 'Deadest bounce (bounce 0)'],
    eHi: [0.925, 0.85, 0.95, 'Liveliest bounce (bounce 100)'],
    exLo: [0.5, 0.2, 0.65, 'Slipperiest (grip 0)'],
    exHi: [0.79, 0.6, 0.9, 'Grippiest (grip 100)'],
    curveLo: [0.6, 0, 1, 'Straightest (curve 0)', 'x'],
    curveHi: [2.3, 1, 4, 'Bendiest (curve 100)', 'x'],
    gravLo: [0.88, 0.6, 1, 'Lightest falls at (weight 0)', 'x'],
    gravHi: [1.12, 1, 1.4, 'Heaviest falls at (weight 100)', 'x'],
    dragLo: [0.55, 0.2, 1, 'Least air drag (speed 100)', 'x'],
    dragHi: [1.45, 1, 2.5, 'Most air drag (speed 0)', 'x'],
    bond1: [5, 0, 40, 'Bond bonus: getting to know each other'],
    bond2: [11, 0, 40, 'Bond bonus: travel buddies'],
    bond3: [19, 0, 40, 'Bond bonus: best friends'],
    bond4: [30, 0, 60, 'Bond bonus: family'],
    bondTrick: [0.05, 0, 0.2, 'Trick gets stronger per bond step'],
  },
  { sim: true, note: 'Every ball has stats from 0 to 100. These say what 0 and 100 are worth.' },
);
export const RARITIES = [
  // color: the light it throws. deep: the shadow side of that light. word: what is shouted
  { id: 'common', name: 'Common', color: '#fff1d6', deep: '#e0893f', mean: 48 },
  { id: 'uncommon', name: 'Uncommon', color: '#6fe0b4', deep: '#1c7f86', mean: 55 },
  { id: 'rare', name: 'Rare', color: '#5b8cff', deep: '#3427a8', mean: 62 },
  { id: 'epic', name: 'Epic', color: '#ff5fa8', deep: '#8a1f8f', mean: 69 },
  { id: 'legendary', name: 'Legendary', color: '#ffc62e', deep: '#e8431f', mean: 77 },
];
export const rarityIndex = (id) =>
  Math.max(
    0,
    RARITIES.findIndex((r) => r.id === id),
  );
export const BOND = [0, 10, 30, 70, 140]; // the same steps as LEVELS in ui.js
export const bondStep = (b) => BOND.reduce((a, v, i) => ((b || 0) >= v ? i : a), 0);
/** what each trick is called, and how to say it to a player */
export const TRICKS = {
  none: ['', ''],
  boomerang: ['Boomerang', 'Curves back after a bounce'],
  sticky: ['Sticky', 'Sticks to the first wall'],
  feather: ['Feather', 'Hold the trick button to float'],
  comet: ['Comet', 'Faster after each bounce'],
  slam: ['Slam', 'Trick button: drops hard'],
  hop: ['Hop', 'Trick button: one extra bounce'],
  magnet: ['Magnet', 'Drifts to your hands'],
  mirror: ['Mirror', 'First two bounces lose nothing'],
};
// id, name (one or two plain words), stats, trick, how strong, looks. No jokes in the text: the ball itself is the joke
// `names`: what its first owner called it. One of the names to tap on the card, never filled in by itself
// `cols`: colour ways, one is picked when you meet it. Each is [main, second, light, deep]
// `trail`: what it leaves behind: stroke ribbon bubbles petals embers stars snow sparks ink leaves notes
const S = (bounce, weight, grip, curve, speed, size) => ({ bounce, weight, grip, curve, speed, size });
const list = {
  common: [
    {
      id: 'jawbreaker',
      name: 'Jawbreaker',
      stats: S(41, 80, 50, 32, 70, 46),
      learns: 'slam',
      cols: [
        ['#f2552c', '#fff1d6', '#ffd56b', '#8fe3cf'],
        ['#e8447a', '#fff1d6', '#8fd0ee', '#ffd56b'],
        ['#3f4bd1', '#fff1d6', '#ff7a59', '#ffd56b'],
      ],
    },
    {
      id: 'halfhalf',
      name: 'Two Halves',
      stats: S(58, 48, 48, 50, 38, 50),
      learns: 'boomerang',
      lop: 0.02,
      cols: [
        ['#f2552c', '#3f4bd1', '#fff1d6', '#4a2747'],
        ['#ffd56b', '#e8447a', '#fff1d6', '#4a2747'],
        ['#1f9c8a', '#ff7a59', '#fff1d6', '#1e1b45'],
        ['#b9a5e8', '#f2552c', '#fff1d6', '#4a2747'],
      ],
    },
    {
      id: 'fuzz',
      name: 'Tennis',
      stats: S(50, 30, 78, 40, 25, 78),
      learns: 'sticky',
      cols: [
        ['#d8e24a', '#fffbe0', '#f4f78a', '#6b8a1e'],
        ['#ff8a5c', '#fffbe0', '#ffc09a', '#a8324a'],
        ['#8fd0ee', '#fffbe0', '#cbeeff', '#3f4bd1'],
      ],
    },
    {
      id: 'slice',
      name: 'Melon Slice',
      stats: S(47, 72, 44, 38, 62, 70),
      learns: 'comet',
      cols: [['#3f9b4a', '#1f3f33', '#a9d86a', '#ff5a5f']],
    },
    {
      id: 'onigiri',
      name: 'Onigiri',
      stats: S(42, 55, 66, 50, 33, 60),
      learns: 'sticky',
      lop: 0.03,
      cols: [['#fff6e4', '#1f2a33', '#ffffff', '#ff7a59']],
    },
    {
      id: 'taffy',
      name: 'Taffy',
      stats: S(48, 42, 40, 76, 30, 44),
      learns: 'boomerang',
      cols: [
        ['#ff7a9c', '#fff1d6', '#ffd3dc', '#c22b5c'],
        ['#8fe3cf', '#fff1d6', '#d8fff2', '#1c7f86'],
        ['#ffb13d', '#fff1d6', '#ffe6a8', '#d5512a'],
      ],
    },
    {
      id: 'ladybird',
      name: 'Ladybird',
      stats: S(62, 28, 46, 54, 32, 24),
      learns: 'hop',
      cols: [
        ['#e8332c', '#221a33', '#ff7a59', '#fff1d6'],
        ['#ffb22e', '#221a33', '#ffd56b', '#fff1d6'],
      ],
    },
    {
      id: 'denim',
      name: 'Denim',
      stats: S(34, 66, 52, 58, 50, 58),
      learns: 'slam',
      cols: [['#3f66c4', '#ffb23e', '#86a8ee', '#1f2560']],
    },
    {
      id: 'monday',
      name: 'Smiley',
      stats: S(40, 60, 56, 46, 50, 54),
      learns: 'magnet',
      cols: [
        ['#ffd23f', '#3a2140', '#fff1a8', '#e8772c'],
        ['#a9d0f5', '#2b2557', '#dff0ff', '#4b57c9'],
      ],
    },
    {
      id: 'egg',
      name: 'Fried Egg',
      stats: S(54, 36, 60, 44, 34, 48),
      learns: 'feather',
      lop: 0.03,
      cols: [['#fff8ea', '#ffb21f', '#ffffff', '#f2762c']],
    },
    {
      id: 'terrazzo',
      name: 'Terrazzo',
      stats: S(52, 74, 38, 40, 62, 52),
      learns: 'mirror',
      cols: [
        ['#fbeedb', '#f2552c', '#1f7f78', '#3a3470'],
        ['#2b2a5e', '#ff7fa0', '#ffd56b', '#8fe3cf'],
        ['#f4b8b0', '#b5342c', '#fff1d6', '#28595a'],
      ],
    },
    {
      id: 'satsuma',
      name: 'Satsuma',
      stats: S(56, 46, 58, 50, 28, 50),
      learns: 'hop',
      cols: [
        ['#ff8a1f', '#3f7d3a', '#ffc04a', '#e0401f'],
        ['#ffd23f', '#3f7d3a', '#fff08a', '#e88a1c'],
      ],
    },
    {
      id: 'maybe',
      name: 'Magic Eight',
      stats: S(48, 70, 34, 44, 66, 48),
      learns: 'magnet',
      lop: 0.02,
      cols: [['#241d4d', '#fff1d6', '#5a4fb0', '#6fb7ff']],
    },
    {
      id: 'grid',
      name: 'Green Grid',
      names: ['Michelangelo'],
      stats: S(56, 50, 60, 42, 36, 42),
      learns: 'mirror',
      cols: [['#1f9a4a', '#ffd93b', '#6fcf5a', '#0f4a45']],
    },
    {
      id: 'miniball',
      name: 'Mini Baseball',
      names: ['Mrs. Robinson'],
      stats: S(46, 58, 66, 44, 36, 12),
      learns: 'comet',
      cols: [['#f3e9cf', '#cf2a2a', '#fffaf0', '#b392bd']],
    },
    {
      id: 'rind',
      name: 'Melon Rind',
      names: ['Watermelon'],
      stats: S(60, 66, 40, 36, 56, 64),
      learns: 'slam',
      cols: [['#38b340', '#12301f', '#93e35c', '#f7f0c4']],
    },
    {
      id: 'soccer',
      name: 'Neon Soccer',
      names: ['Neon Soccer'],
      stats: S(58, 46, 40, 54, 40, 66),
      learns: 'magnet',
      cols: [['#38e03e', '#1c1830', '#a6f58a', '#0f7a4a']],
    },
    {
      id: 'hoops',
      name: 'Basketball',
      names: ['Court Classic'],
      stats: S(62, 60, 62, 36, 32, 80),
      learns: 'hop',
      cols: [['#f2601c', '#221a33', '#ffa45c', '#9a2350']],
    },
    {
      id: 'volley',
      name: 'Volleyball',
      names: ['Beach Volley'],
      stats: S(44, 14, 50, 62, 36, 78),
      learns: 'feather',
      cols: [['#f6ecd6', '#c9252f', '#fffaf0', '#6a1838']],
    },
    {
      id: 'greentennis',
      name: 'Green Tennis',
      names: ['Green Tennis'],
      stats: S(56, 34, 58, 34, 46, 52),
      learns: 'mirror',
      cols: [['#12a045', '#f7f3e6', '#45cf6a', '#0b4a4a']],
    },
    {
      id: 'limecream',
      name: 'Lime Swirl',
      names: ['Lil Wayne'],
      stats: S(60, 40, 36, 60, 36, 48),
      learns: 'boomerang',
      cols: [['#5fd43c', '#f9f3dc', '#b9f26a', '#1c7446']],
    },
  ],
  uncommon: [
    {
      id: 'cateye',
      name: "Cat's Eye",
      stats: S(50, 58, 46, 52, 72, 40),
      ability: 'mirror',
      level: 0.35,
      cols: [
        ['#ff7a2f', '#ffd56b', '#c8f2ee', '#1c6f7f'],
        ['#e8447a', '#8fe3cf', '#e2dcff', '#4a3aa0'],
        ['#ffe04a', '#2f9e6a', '#d4f0ff', '#2a4fae'],
      ],
    },
    {
      id: 'bubble',
      name: 'Soap Bubble',
      stats: S(68, 4, 34, 70, 48, 74),
      ability: 'feather',
      level: 0.45,
      cols: [['#ff9ac8', '#8fe3ff', '#fff3b0', '#6a5ad0']],
    },
    {
      id: 'disco',
      name: 'Disco Ball',
      stats: S(72, 62, 36, 46, 66, 56),
      ability: 'mirror',
      level: 0.45,
      cols: [
        ['#c9c4f0', '#ff6fae', '#fff6df', '#40357f'],
        ['#ffd9a0', '#ff7a3f', '#fff9e6', '#8a3a5a'],
      ],
    },
    {
      id: 'glowstar',
      name: 'Glow Star',
      stats: S(56, 40, 48, 50, 66, 44),
      ability: 'magnet',
      level: 0.35,
      cols: [['#c9f59a', '#7be0a0', '#f4ffd0', '#3a9a7a']],
      glow: 1,
    },
    {
      id: 'jelly',
      name: 'Jelly',
      stats: S(62, 44, 80, 48, 30, 62),
      ability: 'sticky',
      level: 0.45,
      wobble: 1,
      cols: [
        ['#e8285a', '#ffd23f', '#ff9ab0', '#7a1450'],
        ['#3fb86a', '#ff7a59', '#c0f59a', '#0f5a5a'],
        ['#ff9a1f', '#e8285a', '#ffe08a', '#b03a1c'],
      ],
    },
    {
      id: 'globe',
      name: 'Globe',
      stats: S(50, 60, 48, 64, 58, 66),
      ability: 'boomerang',
      level: 0.35,
      cols: [['#4fb3d9', '#f0c25a', '#fff1d6', '#2a5fa8']],
    },
    {
      id: 'yarn',
      name: 'Yarn',
      stats: S(44, 20, 76, 66, 34, 72),
      ability: 'boomerang',
      level: 0.45,
      cols: [
        ['#e8447a', '#ff9a8a', '#ffd0c8', '#8a1f5a'],
        ['#e8a02c', '#ffd56b', '#fff0b8', '#a8481f'],
        ['#5a6fd8', '#9ab4ff', '#d8e4ff', '#2b2a7a'],
      ],
    },
    {
      id: 'puffer',
      name: 'Puffer',
      stats: S(74, 32, 58, 46, 42, 68),
      ability: 'hop',
      level: 0.4,
      cols: [
        ['#ffc94a', '#fff6df', '#ffe79a', '#b8641f'],
        ['#6fc7c0', '#fff6df', '#b8f0e4', '#23607a'],
      ],
    },
    {
      id: 'glitter',
      name: 'Glitter',
      stats: S(64, 46, 44, 60, 52, 48),
      ability: 'hop',
      level: 0.35,
      cols: [
        ['#ff6fae', '#fff1a8', '#ffe0f0', '#a01f7a'],
        ['#4fc8e8', '#fff1a8', '#d8fbff', '#2a4fb8'],
        ['#a06ff0', '#8fffd8', '#eadcff', '#4a1f9a'],
      ],
    },
    {
      id: 'cactus',
      name: 'Cactus',
      stats: S(48, 50, 88, 40, 44, 54),
      ability: 'sticky',
      level: 0.35,
      cols: [['#5cab5f', '#ff5fa0', '#b5e07a', '#1f5a55']],
    },
    {
      id: 'pinksmile',
      name: 'Pink Smiley',
      names: ['Bill Nye'],
      stats: S(74, 38, 42, 46, 58, 44),
      ability: 'hop',
      level: 0.4,
      cols: [['#ff3d7a', '#2a1430', '#ff9ab8', '#a8175f']],
    },
    {
      id: 'biggrin',
      name: 'Big Grin',
      names: ['Neymar Jr.'],
      stats: S(62, 30, 44, 50, 64, 20),
      ability: 'comet',
      level: 0.4,
      cols: [['#2857ae', '#1a1533', '#fff8ec', '#17236a']],
    },
    {
      id: 'cherry',
      name: 'Cherry Cloud',
      names: ['Mrs. Simi'],
      stats: S(70, 42, 46, 62, 42, 50),
      ability: 'feather',
      level: 0.4,
      cols: [['#ea2a48', '#fff6ee', '#ff9fb2', '#7d0f3a']],
    },
    {
      id: 'citrus',
      name: 'Citrus Split',
      names: ['Dr. Simi'],
      stats: S(56, 54, 64, 60, 40, 52),
      ability: 'mirror',
      level: 0.4,
      cols: [['#42b935', '#ee6236', '#ffd23c', '#37284e']],
    },
    {
      id: 'shards',
      name: 'Raspberry Shards',
      names: ['Abraham Pinkerton'],
      stats: S(48, 62, 78, 46, 48, 56),
      ability: 'slam',
      level: 0.4,
      cols: [['#d43a62', '#f6e3a0', '#fff6ea', '#751646']],
    },
    {
      id: 'lavender',
      name: 'Lavender Gold',
      names: ['Aescylus'],
      stats: S(50, 48, 54, 74, 42, 54),
      ability: 'boomerang',
      level: 0.4,
      cols: [['#8b6bc8', '#f7f1e4', '#f4c62e', '#402d78']],
    },
    {
      id: 'heart',
      name: 'Pink Heart',
      names: ['Pink Heart'],
      stats: S(60, 24, 52, 64, 44, 22),
      ability: 'magnet',
      level: 0.45,
      cols: [['#ee2768', '#fff2f5', '#ff8fb4', '#8c1450']],
    },
    {
      id: 'pinkweb',
      name: 'Pink Web',
      names: ['Pink Web'],
      stats: S(64, 28, 70, 48, 38, 26),
      ability: 'sticky',
      level: 0.45,
      cols: [['#f23a7c', '#ffe6ee', '#ffb0c8', '#8a1250']],
    },
  ],
  rare: [
    {
      id: 'eyeball',
      name: 'Eyeball',
      stats: S(72, 50, 50, 68, 58, 56),
      ability: 'magnet',
      level: 0.6,
      cols: [
        ['#2fa8a0', '#8ff0d0', '#fff4e6', '#e8505a'],
        ['#e87a1f', '#ffd56b', '#fff4e6', '#e8505a'],
        ['#7a5ae0', '#d0b8ff', '#fff4e6', '#e8505a'],
      ],
    },
    {
      id: 'geode',
      name: 'Geode',
      stats: S(48, 94, 60, 50, 90, 60),
      ability: 'slam',
      level: 0.65,
      cols: [
        ['#7d6f86', '#b45cf0', '#f0d8ff', '#3a2358'],
        ['#7a7468', '#2fb8c8', '#d8fff8', '#1f3f5a'],
      ],
    },
    {
      id: 'lava',
      name: 'Lava',
      stats: S(72, 70, 56, 44, 76, 52),
      ability: 'comet',
      level: 0.6,
      cols: [['#3a2140', '#ff6a1f', '#ffe04a', '#e0261f']],
      glow: 1,
    },
    {
      id: 'snowglobe',
      name: 'Snow Globe',
      stats: S(64, 24, 56, 72, 56, 64),
      ability: 'feather',
      level: 0.6,
      cols: [['#9fc8f5', '#e8503f', '#ffffff', '#3a4fa8']],
    },
    {
      // the real one, from a photo: copper and umber, a seam round the middle, and its name printed on
      id: 'mercury',
      name: 'Planet Mercury',
      names: ['Mercury'],
      joined: 2026, // to the family, after the 24 of 2015 (family.js)
      stats: S(64, 46, 60, 50, 74, 78),
      ability: 'comet',
      level: 0.65,
      cols: [['#c86f42', '#6e3a2e', '#fbc797', '#3d1e20']],
    },
    {
      // the real one, from photos: crocheted from fluffy yarn, with bead eyes. Big, light, and yarn grips
      id: 'bluebird',
      name: 'Crochet Bird',
      names: ["Grandma's Bluebird"],
      joined: 2026.2,
      stats: S(70, 16, 74, 56, 48, 90),
      ability: 'feather',
      level: 0.65,
      cols: [['#a6cdf0', '#f8d440', '#e2f0fb', '#5f8fca']],
    },
    {
      // small, heavy, and hit by everything that ever came past
      id: 'callisto',
      name: 'Cratered Moon',
      names: ['Callisto'],
      joined: 2026.1,
      stats: S(64, 84, 46, 50, 88, 18),
      ability: 'slam',
      level: 0.65,
      cols: [['#b5a89e', '#84788a', '#f6eedd', '#463b56']],
    },
    {
      id: 'moon',
      name: 'Moon',
      stats: S(78, 12, 50, 58, 62, 58),
      ability: 'hop',
      level: 0.65,
      cols: [
        ['#fff0c8', '#e0b890', '#fffbe8', '#8a6aa8'],
        ['#ffb8a0', '#e07a7a', '#ffe4d0', '#7a3a7a'],
      ],
    },
    {
      id: 'maneki',
      name: 'Lucky Cat',
      stats: S(56, 56, 78, 60, 54, 58),
      ability: 'magnet',
      level: 0.7,
      cols: [
        ['#fff6e6', '#e8382f', '#ffcf3f', '#ff9a9a'],
        ['#ffcf4a', '#e8382f', '#fff1a8', '#e8772c'],
        ['#2f2a4a', '#e8382f', '#ffcf3f', '#ff9a9a'],
      ],
    },
    {
      id: 'cloud',
      name: 'Storm Cloud',
      stats: S(58, 30, 52, 84, 54, 76),
      ability: 'slam',
      level: 0.6,
      cols: [['#8f8fc8', '#fff4d8', '#cfd0f5', '#3a3478']],
      glow: 1,
    },
    {
      id: 'mended',
      name: 'Gold Seams',
      stats: S(80, 52, 60, 52, 56, 50),
      ability: 'mirror',
      level: 0.65,
      cols: [
        ['#a9d8c4', '#ffc62e', '#e4fff2', '#3f7f86'],
        ['#fff4e6', '#ffc62e', '#ffffff', '#b9a5d8'],
        ['#2f3f8f', '#ffc62e', '#7f9aef', '#1e1b45'],
      ],
    },
    {
      id: 'coralcore',
      name: 'Coral Mosaic',
      names: ['The Ovary'],
      stats: S(58, 56, 74, 72, 44, 54),
      ability: 'sticky',
      level: 0.6,
      lop: 0.035,
      cols: [['#f2482c', '#fff0e6', '#ff9a5c', '#a81f4a']],
    },
    {
      id: 'bugeyes',
      name: 'Bug Eyes',
      names: ['Neymar Sr.'],
      stats: S(66, 54, 56, 50, 76, 58),
      ability: 'hop',
      level: 0.65,
      cols: [['#3f97e0', '#1a1533', '#fffaf0', '#1f4a9a']],
    },
    {
      id: 'neonblocks',
      name: 'Neon Blocks',
      names: ['The Uterus'],
      stats: S(76, 50, 58, 62, 52, 56),
      ability: 'comet',
      level: 0.6,
      cols: [['#ff5418', '#fff6ee', '#ffb52e', '#a01c48']],
    },
    {
      id: 'puzzle',
      name: 'Puzzle Blocks',
      names: ['Stained Glass'],
      stats: S(56, 72, 78, 50, 64, 62),
      ability: 'boomerang',
      level: 0.6,
      cols: [['#f4cf20', '#da2b2a', '#2350a0', '#fffaf0']],
    },
    {
      id: 'skull',
      name: 'Red Skull',
      names: ['Red Skull'],
      stats: S(54, 78, 80, 46, 68, 60),
      ability: 'slam',
      level: 0.65,
      cols: [['#c8232b', '#fff5e8', '#8c1430', '#2a1430']],
    },
  ],
  epic: [
    {
      id: 'terrarium',
      name: 'Terrarium',
      stats: S(66, 44, 88, 64, 58, 66),
      ability: 'sticky',
      level: 0.8,
      cols: [['#5fb04a', '#ff8fb0', '#d8f5e4', '#1f5f5a']],
    },
    {
      id: 'galaxy',
      name: 'Galaxy',
      stats: S(64, 36, 58, 92, 62, 58),
      ability: 'boomerang',
      level: 0.8,
      cols: [
        ['#ff6fc0', '#6f7aff', '#fff1d6', '#1b1450'],
        ['#ffb04a', '#e8447a', '#fff1d6', '#2a1040'],
      ],
      glow: 1,
    },
    {
      id: 'rosewindow',
      name: 'Rose Window',
      stats: S(88, 48, 56, 60, 72, 54),
      ability: 'mirror',
      level: 0.8,
      cols: [['#ff5fa8', '#5b46d6', '#8ff0e0', '#2a1648']],
    },
    {
      id: 'moonjelly',
      name: 'Moon Jelly',
      stats: S(72, 10, 60, 82, 62, 62),
      ability: 'feather',
      level: 0.8,
      cols: [
        ['#ff9ad8', '#8fe8ff', '#ffe8fa', '#1f1f6a'],
        ['#ffc08a', '#ff7aa8', '#fff0d8', '#3a1a5a'],
      ],
      glow: 1,
    },
    {
      id: 'kitsune',
      name: 'Fox Mask',
      stats: S(74, 46, 64, 60, 78, 54),
      ability: 'comet',
      level: 0.8,
      cols: [
        ['#fff6e8', '#e8302f', '#ffd23f', '#3f8fe0'],
        ['#2a2350', '#ff5a3f', '#ffd23f', '#6fe0ff'],
      ],
    },
    {
      id: 'clockwork',
      name: 'Clockwork',
      stats: S(60, 84, 74, 62, 80, 58),
      ability: 'boomerang',
      level: 0.85,
      cols: [['#e0a03a', '#7a3a2a', '#ffe9a8', '#2a4a5a']],
    },
    {
      id: 'starfoil',
      name: 'Star Foil',
      names: ['Van Goghgurt'],
      stats: S(70, 66, 60, 84, 62, 90),
      ability: 'magnet',
      level: 0.8,
      cols: [['#f2d674', '#e2342c', '#fff6cf', '#9a6a24']],
    },
    {
      id: 'bear',
      name: 'Clear Bear',
      names: ['Clear Critter'],
      stats: S(76, 40, 76, 58, 66, 50),
      ability: 'hop',
      level: 0.8,
      cols: [['#cdea2e', '#fff3c4', '#f4ffb0', '#3f7a1c']],
    },
  ],
  legendary: [
    {
      id: 'koi',
      name: 'Koi Pond',
      stats: S(82, 50, 68, 84, 74, 60),
      ability: 'magnet',
      level: 0.95,
      cols: [['#ff5a2c', '#fff4e4', '#8fe3d8', '#123a5a']],
    },
    {
      id: 'planet',
      name: 'Tiny Planet',
      stats: S(78, 64, 70, 88, 72, 68),
      ability: 'boomerang',
      level: 0.95,
      cols: [['#5fbf5a', '#3fa8e0', '#fff8e8', '#2a3f9a']],
    },
    {
      id: 'dragon',
      name: 'Sleeping Dragon',
      stats: S(84, 76, 66, 66, 92, 56),
      ability: 'comet',
      level: 0.95,
      cols: [['#1f9a7a', '#ffb12e', '#ffe9a0', '#6a1f3a']],
      glow: 1,
    },
    {
      id: 'whale',
      name: 'Whale Storm',
      stats: S(76, 90, 74, 68, 90, 70),
      ability: 'slam',
      level: 0.95,
      cols: [['#2f6fd0', '#fff4e0', '#8fe8e0', '#1a1f5a']],
    },
    {
      id: 'summer',
      name: 'Firefly Night',
      stats: S(80, 16, 66, 88, 74, 58),
      ability: 'feather',
      level: 0.95,
      cols: [['#ffd84a', '#ff7a4a', '#fff4b8', '#241a5a']],
      glow: 1,
    },
    {
      id: 'strata',
      name: 'Cosmic Layers',
      names: ['The Universe'],
      stats: S(74, 70, 78, 86, 70, 92),
      ability: 'mirror',
      level: 0.95,
      cols: [['#e8602c', '#2fa9ad', '#c4e34c', '#2a1850']],
    },
  ],
};
const TRAIL = {
  starfoil: 'stars',
  strata: 'stars',
  bubble: 'bubbles',
  jelly: 'bubbles',
  moonjelly: 'bubbles',
  koi: 'ink',
  whale: 'ink',
  lava: 'embers',
  dragon: 'embers',
  kitsune: 'embers',
  snowglobe: 'snow',
  cloud: 'snow',
  glitter: 'stars',
  glowstar: 'stars',
  galaxy: 'stars',
  moon: 'stars',
  mercury: 'embers',
  callisto: 'stars',
  bluebird: 'ribbon',
  summer: 'stars',
  cactus: 'petals',
  terrarium: 'petals',
  planet: 'leaves',
  yarn: 'ribbon',
  taffy: 'ribbon',
  disco: 'sparks',
  window: 'sparks',
  rosewindow: 'sparks',
  geode: 'sparks',
  clockwork: 'sparks',
  mended: 'sparks',
  maneki: 'sparks',
};
// ---- not in the machine any more. Whoever has one keeps it exactly as it was: its look, its colours, its name. Never take one out, never
// redraw one: a ball in somebody's bag does not change. A better drawing is a new ball with a new id, and the old one moves here ----
const retired = {
  common: [
    {
      id: 'melon',
      name: 'Watermelon',
      stats: S(47, 72, 44, 38, 62, 70),
      learns: 'comet',
      cols: [['#3f9b4a', '#1f3f33', '#a9d86a', '#ff5a5f']],
    },
    {
      id: 'stitch',
      name: 'Baseball',
      stats: S(34, 66, 52, 58, 50, 58),
      learns: 'slam',
      cols: [['#fff4e0', '#d8342f', '#ffffff', '#c9a7d6']],
    },
  ],
  epic: [
    {
      id: 'window',
      name: 'Stained Glass',
      stats: S(88, 48, 56, 60, 72, 54),
      ability: 'mirror',
      level: 0.8,
      cols: [['#f2552c', '#3f6be0', '#ffd23f', '#2a1f3f']],
    },
  ],
};
const entries = (l) =>
  Object.entries(l).flatMap(([rarity, a]) =>
    a.map((b) => ({
      ability: 'none',
      level: 0,
      learns: null,
      lop: 0,
      ...b,
      rarity,
      look: { id: b.id, cols: b.cols, glow: b.glow || 0, wobble: b.wobble || 0, trail: TRAIL[b.id] || 'stroke' },
    })),
  );
const entries_stand = STAND_BALLS.map((b) => ({
  ability: 'none',
  level: 0,
  learns: null,
  lop: 0,
  ...b,
  look: { id: b.id, cols: b.cols, glow: b.glow || 0, wobble: b.wobble || 0, trail: b.trail || 'stroke' },
}));
/** what the machine has */
export const BALLS = entries(list);
export const RETIRED = entries(retired);
export const BY = Object.fromEntries([...BALLS, ...RETIRED, ...entries_stand].map((b) => [b.id, b]));
// ---- balls from before the catalogue: nine kinds and seven tempers. They keep exactly the bounce they always had ----
export const KINDS = [
  { id: 'swirl', n: 0, name: 'ribbon swirl' },
  { id: 'cloud', n: 1, name: 'marbled' },
  { id: 'glitter', n: 2, name: 'glitter' },
  { id: 'confetti', n: 3, name: 'confetti' },
  { id: 'cateye', n: 4, name: "cat's eye" },
  { id: 'planet', n: 5, name: 'banded planet' },
  { id: 'half', n: 6, name: 'two-tone' },
  { id: 'eyeball', n: 7, name: 'eyeball' },
  { id: 'galaxy', n: 8, name: 'galaxy' },
  ...Object.entries(THEIRS).map(([id, [, name]], i) => ({ id, n: 9 + i, name })),
];
export const TRAITS = [
  { id: 'true', label: 'bounces true', e: 0.885, ex: 0.6, r: 0.045 },
  { id: 'lively', label: 'way too bouncy', e: 0.925, ex: 0.66, r: 0.042 },
  { id: 'big', label: 'big and heavy', e: 0.865, ex: 0.55, r: 0.055 },
  { id: 'tiny', label: 'tiny and quick', e: 0.905, ex: 0.62, r: 0.037 },
  { id: 'lop', label: 'slightly lopsided', e: 0.88, ex: 0.6, r: 0.045, lop: 0.035 },
  { id: 'grippy', label: 'grips like crazy', e: 0.87, ex: 0.78, r: 0.045, curve: 1.8 },
  { id: 'tired', label: 'a bit dead, honestly', e: 0.82, ex: 0.5, r: 0.046 },
];
/** a ball from the catalogue says so in `trait`. Anything else is an old friend, whatever its kind is called */
export const OWN = 'own';
export const isOld = (b) => b?.trait !== OWN || !BY[b.kind];
const OLDSTATS = {
  true: S(58, 50, 50, 50, 50, 44),
  lively: S(88, 42, 58, 50, 44, 34),
  big: S(44, 78, 36, 44, 66, 84),
  tiny: S(74, 24, 54, 46, 40, 12),
  lop: S(56, 50, 50, 58, 48, 46),
  grippy: S(50, 50, 92, 78, 34, 46),
  tired: S(30, 60, 30, 48, 46, 50),
};
const OLDTRICK = {
  true: 'mirror',
  lively: 'hop',
  big: 'slam',
  tiny: 'hop',
  lop: 'boomerang',
  grippy: 'sticky',
  tired: 'magnet',
};
const oldNames = {
  swirl: 'Ribbon Swirl',
  cloud: 'Marbled Ball',
  glitter: 'Glitter Ball',
  confetti: 'Confetti Ball',
  cateye: "Cat's Eye",
  planet: 'Banded Planet',
  half: 'Two-tone Ball',
  eyeball: 'Eyeball',
  galaxy: 'Galaxy',
};
const cache = {};
export function entryOf(b) {
  if (!isOld(b)) return BY[b.kind];
  const t = TRAITS.find((q) => q.id === b?.trait) || TRAITS[0],
    kind = KINDS.some((q) => q.id === b?.kind) ? b.kind : 'swirl',
    p = paintOf(b),
    look = p?.look || 'old-' + kind;
  return (cache[kind + t.id + look] ||= {
    id: 'old-' + kind,
    name: oldNames[kind] || THEIRS[kind][0],
    rarity: 'common',
    old: true,
    line: '',
    stats: OLDSTATS[t.id],
    ability: 'none',
    level: 0,
    learns: OLDTRICK[t.id],
    lop: t.lop || 0,
    does: t.label,
    trait: t,
    look: { id: look, cols: null, glow: 0, wobble: 0, trail: 'stroke' },
  });
}
/** the colours to paint it with. A ball keeps its own; one of theirs has three, and gets the fourth and the right places here */
export function colsOf(b) {
  const p = isOld(b) && paintOf(b);
  return p ? (p.like ? BY[p.like].look.cols[0] : p.cols) : b?.col || entryOf(b).look.cols?.[0];
}
const QUALITY = ['bounce', 'grip', 'curve', 'speed'];
const lim = (x) => Math.max(0, Math.min(100, x));
export const bondBonus = (b) => {
  const q = T.balls,
    n = bondStep(b?.bond);
  return [0, q.bond1, q.bond2, q.bond3, q.bond4][n];
};
export function statsOf(b) {
  const s = { ...entryOf(b).stats },
    q = T.balls,
    n = bondStep(b?.bond),
    flat = [q.bond1, q.bond2 - q.bond1, q.bond3 - q.bond2, q.bond4 - q.bond3];
  for (let k = 1; k <= n; k++) {
    const p = PERK_BY[b?.perks?.[k - 1]];
    if (p) {
      const bud = BUDGET[k];
      for (const stat of QUALITY) s[stat] += (p.share[stat] || 0) * bud;
      if (p.fx?.body?.weight) s.weight += p.fx.body.weight;
      if (p.fx?.body?.size) s.size += p.fx.body.size;
    } else {
      for (const stat of QUALITY) s[stat] += flat[k - 1];
    }
  }
  for (const stat of [...QUALITY, 'weight', 'size']) s[stat] = lim(s[stat]);
  return s;
}
/** one number for how good it is right now: for sorting, never for shaming */
export const worth = (b) => {
  const s = statsOf(b);
  return Math.round(QUALITY.reduce((a, q) => a + s[q], 0) / 4);
};
export function abilityOf(b) {
  const e = entryOf(b),
    n = bondStep(b?.bond),
    q = T.balls;
  const own = e.ability !== 'none',
    id = own ? e.ability : e.learns || 'none';
  if (id === 'none') return { id, lvl: 0, later: null };
  if (!b?.dreamed) return { id: 'none', lvl: 0, later: id };
  const bonus = perkEffects(b).trickLvl || 0;
  return { id, lvl: Math.min(1, (own ? e.level + n * q.bondTrick : 0.3 + n * q.bondTrick * 2) + bonus), later: null };
}
const mix = (a, b, k) => a + ((b - a) * lim(k)) / 100;
const num = (v, d) => (Number.isFinite(v) ? v : d);
/** what the simulation needs to know. Always inside the limits above, whatever a save file or another player claims */
export function specOf(b) {
  const q = T.balls,
    e = entryOf(b),
    s = statsOf(b),
    a = abilityOf(b),
    pf = perkEffects(b),
    inn = e.innate || {},
    o = {
      r: mix(q.rLo, q.rHi, num(s.size, 50)),
      e: mix(q.eLo, q.eHi, num(s.bounce, 50)),
      ex: mix(q.exLo, q.exHi, num(s.grip, 50)),
      lop: Math.max(0, Math.min(0.05, num(e.lop, 0) + (pf.lop || 0))),
      curve: mix(q.curveLo, q.curveHi, num(s.curve, 50)),
      grav: mix(q.gravLo, q.gravHi, num(s.weight, 50)),
      drag: mix(q.dragHi, q.dragLo, num(s.speed, 50)),
      calm: Math.max(0, Math.min(0.55, (pf.calm || 0) + (inn.calm || 0))),
      grab: Math.max(0, Math.min(0.2, (pf.grab || 0) + (inn.grab || 0))),
      bite: Math.max(0, Math.min(0.4, (pf.bite || 0) + (inn.bite || 0))),
      poise: Math.max(0, Math.min(0.22, (pf.poise || 0) + (inn.poise || 0))),
      kind: abilityIndex(a.id),
      lvl: a.lvl,
    };
  if (e.old) {
    // an old friend feels exactly the way you remember. Bond only ever adds to that
    const t = e.trait,
      k = bondBonus(b) / 100;
    o.r = t.r;
    o.e = Math.max(t.e, Math.min(q.eHi, t.e + k * 0.05));
    o.ex = Math.max(t.ex, Math.min(q.exHi, t.ex + k * 0.12));
    o.curve = t.curve || 1;
    o.grav = o.drag = 1;
  }
  return o;
}
/** a trail and a glow for whoever draws throws. All sizes are in ball widths. kind: stroke ribbon bubbles petals embers stars snow sparks ink leaves */
export function fxOf(b) {
  const e = entryOf(b),
    n = rarityIndex(e.rarity),
    c = b?.col || e.look.cols?.[0] || ['#f2552c', '#fff1d6', '#fff1d6', '#4a2747'],
    R = RARITIES[n];
  return {
    rarity: e.rarity,
    step: n,
    trail: {
      kind: e.look.trail,
      colors: [c[0], c[1], c[2]].filter(Boolean),
      width: [0.8, 0.95, 1.1, 1.3, 1.5][n],
      seconds: [0.35, 0.45, 0.6, 0.8, 1.05][n],
      bits: [0, 6, 14, 24, 40][n], // loose pieces a second at full speed
    },
    aura: {
      color: n > 1 ? R.color : c[2] || R.color,
      deep: n > 1 ? R.deep : c[3] || R.deep,
      size: [0, 0, 1.3, 1.36, 1.45][n],
      dabs: [0, 0, 2, 4, 6][n],
    },
    light: e.look.glow || n === 4 ? { color: c[1] || c[0], power: n === 4 ? 1 : 0.5 } : null,
    hit: { colors: [c[0], c[1], '#fff8ea'], size: 1 + n * 0.18 },
  };
}
