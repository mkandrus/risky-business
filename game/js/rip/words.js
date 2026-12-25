// The vocabulary everybody shares: slots, stats, ids, the shape of a Lil Ripper, buttons, phases and events. Plain data, no imports, so the
// simulation, the tests, the server and the screens can all read it. Adding is fine. Renaming breaks somebody: ask the director.

/** the parts of a Lil Ripper, top to bottom. The core is who it is: name and bond belong to it. Everything else is gear */
export const SLOTS = [
  { id: 'crown', name: 'Crown', line: 'How it hits' },
  { id: 'core', name: 'Core', line: 'Who it is' },
  { id: 'weight', name: 'Weight', line: 'How it holds' },
  { id: 'tip', name: 'Tip', line: 'How it moves' },
];
/** belongs to the Big Ripper, not to a Lil Ripper */
export const CORD = { id: 'cord', name: 'Cord', line: 'How it launches' };
/** 0 to 100, 50 is ordinary */
export const STATS = [
  { id: 'power', name: 'Power', line: 'Hits harder' },
  { id: 'stamina', name: 'Stamina', line: 'Spins longer' },
  { id: 'speed', name: 'Speed', line: 'Turns and starts faster' },
  { id: 'weight', name: 'Weight', line: 'More health. Slower to turn' },
];
export const IDS = {
  core: [
    'cat',
    'crab',
    'gull',
    'puffer',
    'bulldog',
    'moth',
    'chili',
    'octopus',
    'axolotl',
    'colibri',
    'bee',
    'raptor',
    'sealion',
    'pelican',
    'tortoise',
    'horse',
  ], // from the World Tour
  crown: ['trio', 'petal', 'ring', 'saw', 'hook', 'hammer', 'wing', 'bramble'],
  weight: ['washer', 'cog', 'brick', 'feather', 'halo', 'gyro'],
  tip: ['marble', 'cone', 'flat', 'rubber', 'needle', 'spring', 'wheel'],
  cord: ['string', 'zip', 'chain', 'crank'],
};
export const RARITY = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
export const PATTERNS = ['plain', 'halves', 'swirl', 'dots', 'stripes', 'checks', 'rays', 'splash'];
export const STICKERS = ['none', 'star', 'bolt', 'heart', 'eye', 'paw', 'flame', 'skull', 'one'];
/** bond points needed for each level, and what it opens */
export const BOND = [
  { at: 0, name: 'Just met', opens: null },
  { at: 10, name: 'Friendly', opens: 'special' },
  { at: 30, name: 'Buddies', opens: 'trait' },
  { at: 70, name: 'Best friends', opens: 'signature' },
  { at: 140, name: 'Family', opens: 'signature+' },
];
export const bondLevel = (n) => BOND.reduce((a, l, i) => ((n || 0) >= l.at ? i : a), 0);

/** one Lil Ripper as it is saved and sent */
export const blank = () => ({
  id: 'r0',
  name: 'Pickle',
  core: 'cat',
  crown: 'trio',
  weight: 'washer',
  tip: 'marble',
  paint: { a: '#f2552c', b: '#fff1d6', c: '#3f4bd1', pattern: 'halves', sticker: 'star' },
  bond: 0,
  wins: 0,
  losses: 0,
});
/** three to test with. They are not catalogue data */
export const SAMPLES = [
  blank(),
  { ...blank(), id: 'r1', name: 'Señor Rebote', core: 'crab', crown: 'ring', weight: 'brick', tip: 'cone', bond: 75,
    paint: { a: '#3f4bd1', b: '#ffd56b', c: '#e8447a', pattern: 'rays', sticker: 'bolt' } }, // prettier-ignore
  { ...blank(), id: 'r2', name: 'Contessa', core: 'gull', crown: 'wing', weight: 'feather', tip: 'rubber', bond: 145,
    paint: { a: '#8fe3cf', b: '#fff1d6', c: '#4a2747', pattern: 'swirl', sticker: 'eye' } }, // prettier-ignore
];

/** buttons of one tick in a battle (rip/sim). SPECIAL is the small move at half heat and the big one (event `sig`) at full heat.
 *  SHOUT is the person's own move, once a match. 16 is free */
export const BTN = { RIP: 1, DASH: 2, GUARD: 4, SPECIAL: 8, SHOUT: 32 };
export const PHASE = { READY: 0, RIP: 1, FIGHT: 2, POINT: 3, END: 4 };
/** how a round ends, and what it is worth */
export const FINISH = {
  spent: { name: 'Spun out', points: 1 },
  out: { name: 'Ring out', points: 1 },
  broke: { name: 'Knockout', points: 1 }, // no health left
};
export const TO_WIN = 3;
/** the six grounds to battle on, see docs/BATTLE.md 4c. Their shapes: rip/arena/shape.js */
export const ARENAS = ['round', 'deep', 'hill', 'gaps', 'track', 'twin'];
/** the bowl, in metres, its middle at 0,0,0 and y up. Lil Rippers are the size of a dinner plate: big enough to read from two metres */
export const BOWL = { r: 1.15, lip: 0.14, deep: 0.22 };
export const RIPPER = { r: 0.15, h: 0.17 };
/** where the two Big Rippers stand: seat 0 at -z, seat 1 at +z, both looking at the middle */
export const STAND = 2.0;
