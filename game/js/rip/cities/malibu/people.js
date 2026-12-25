// Who is at the beach today. Looks in the form of folk/neighbours.js, `rival` as folk/town.js reads it. Plain data, runs in node.
//
//   LOCALS   the five to battle, easiest first      HERO   the best of the beach: comes to the bowl when three of them are beaten
//   FOLK     how they spend the day, with six more who only like it here (place.folk)
const SKIN = { light: '#f3cba8', sand: '#ecbd94', warm: '#dea87c', brown: '#cd9468', deep: '#b87c54' },
  shoe = (main) => ({ id: 'ankleshoe', colors: { main } }),
  moc = (main, apron) => ({ id: 'moc', colors: { main, saddle: main, apron, sole: '#f6e6c8', sock: '#fff1d6' } }),
  /** a Lil Ripper: id, name, 'core crown weight tip', colours, pattern, sticker */
  rip = (id, name, parts, [a, b, c], pattern, sticker, bond = 0) => {
    const [core, crown, weight, tip] = parts.split(' ');
    return { id: 'folk-' + id, name, core, crown, weight, tip, paint: { a, b, c, pattern, sticker }, bond, wins: 0, losses: 0 };
  };
/** a hat of straw against the sun: brim wide, low at the sides, a ribbon round it */
const straw = (b, main, dark, ribbon, wide = 0.15) => {
  const N = 32,
    M = 5,
    brim = (under) => {
      const P = [],
        I = [];
      for (let j = 0; j <= M; j++)
        for (let i = 0; i < N; i++) {
          const t = (i / N) * Math.PI * 2,
            k = j / M,
            r = 0.1 + wide * k;
          P.push([Math.sin(t) * r, 0.138 - 0.026 * k * k + Math.cos(2 * t) * 0.02 * k * k - (under ? 0.004 : 0), Math.cos(t) * r * 1.02 - 0.004]);
        }
      for (let j = 0; j < M; j++)
        for (let i = 0; i < N; i++) {
          const [a, c] = [j * N + i, j * N + ((i + 1) % N)];
          I.push(...(under ? [a, c, a + N, c, c + N, a + N] : [a, a + N, c, c, a + N, c + N]));
        }
      return [P, I];
    };
  b.sheet(...brim(false), main), b.sheet(...brim(true), dark);
  b.lathe([[0.112, 0.13], [0.113, 0.165], [0.106, 0.205], [0.08, 0.232], [0.04, 0.24], [0.0001, 0.241]], main, [0, 0, -0.004], { smooth: true, n: 26 }); // prettier-ignore
  b.cyl(0.1155, 0.1145, 0.03, ribbon, [0, 0.153, -0.004], { n: 26, open: true });
};
/** a towel round the neck, both ends in front */
const towel = (b, c, line) => {
  for (const [off, col, r] of [[0, c, 0.024], [0.012, line, 0.014]]) // prettier-ignore
    b.rope([[0.062, 0, 0.118 + off], [0.07, 0.08, 0.112 + off], [0.078, 0.15, 0.062 + off * 0.8], [0.066, 0.192, -0.02], [0, 0.202, -0.066 - off], [-0.066, 0.192, -0.02], [-0.078, 0.15, 0.062 + off * 0.8], [-0.07, 0.085, 0.112 + off], [-0.06, 0.03, 0.118 + off]], r, col, { n: 40, m: 7 }); // prettier-ignore
};
/** a whistle on a cord */
const whistle = (b) => {
  b.rope([[0.07, 0.16, 0.05], [0.045, 0.06, 0.115], [0, -0.02, 0.135], [-0.045, 0.06, 0.115], [-0.07, 0.16, 0.05]], 0.005, '#ffd23e', { n: 22, m: 5 }); // prettier-ignore
  b.box([0.03, 0.022, 0.02], '#fff6e4', [0, -0.032, 0.138], { r: 0.006 });
};
/** two short plaits with a ribbon each */
const plaits = (b, c, tie) => {
  for (const s of [-1, 1]) {
    b.ring(0.016, 0.008, tie, [s * 0.104, 0.02, -0.04], { rot: [0.5, s * 1.1, 0], n: 14 });
    b.rope([[s * 0.095, 0.045, -0.04], [s * 0.12, 0, -0.04], [s * 0.127, -0.06, -0.02], [s * 0.118, -0.105, -0.005]], 0.022, c, { n: 16, m: 9 }); // prettier-ignore
  }
};
export const LOCALS = [
  {
    // nine. Has built a castle on this spot every day since school ended, and knows how the tide thinks
    id: 'malibu-1',
    name: 'Pip',
    hand: 'left',
    moves: 'eager',
    spot: 'castle',
    rival: { cord: 'string', skill: 0.12, style: 'rusher', shout: 'p07', ripper: rip('malibu-1', 'Bucket', 'crab saw washer flat', ['#f2552c', '#ffd23e', '#fff1d6'], 'halves', 'star'), says: { hi: ['Mind the moat!', 'Quick, before the wave!'], won: ['Ha! Castle wins!'], lost: ['Whoa. Teach me that?'] } }, // prettier-ignore
    look: {
      face: { shape: 'round', cheeks: 0.8, chub: 0.3, rest: 'grin', eyes: 'round', eyeSize: 1, gap: 1.05, brows: 'soft', browSize: 0.9, nose: 'child', mouth: 'wide', lashes: 0.6, blush: 0.6, brow: '#7a4a34', freckles: 1 }, // prettier-ignore
      hair: { style: 'chop', color: '#a85c34', color2: '#d98f55' },
      body: { skin: SKIN.light, height: 1.34, weight: 0, shoulders: -0.1, age: 9, limbs: { leg: 0.96, arm: 0.97, hand: 0.95 } },
      wear: { hat: null, top: { id: 'jumper', colors: { main: '#fff1d6', stripe: '#2f7fb8', rib: '#2f7fb8', trim: '#2f7fb8' } }, bottom: { id: 'crop', colors: { main: '#e8543c', pocket: '#f06a52', seam: '#c9402c' } }, shoes: shoe('#ffd23e'), extra: [] }, // prettier-ignore
    },
    wears: ({ head }) => plaits(head, '#a85c34', '#2f9fa0'),
  },
  {
    // studies what lives in the pools under the arch. Draws it, does not take it home
    id: 'malibu-2',
    name: 'Theo',
    hand: 'right',
    moves: 'careful',
    spot: 'pools',
    rival: { cord: 'zip', skill: 0.16, style: 'mirror', shout: 'p03', ripper: rip('malibu-2', 'Limpet', 'octopus trio washer marble', ['#6b4fb0', '#59c2b4', '#fff1d6'], 'dots', 'eye', 10), says: { hi: ['Shh. The crab is watching.', 'One round, then low tide.'], won: ['I am writing that down.'], lost: ['Remarkable! Again?'] } }, // prettier-ignore
    look: {
      face: { shape: 'long', jaw: 0.1, rest: 'easy', eyes: 'natural', eyeSize: 1, brows: 'thick', browSize: 0.95, nose: 'straight', noseSize: 0.4, mouth: 'small', lashes: 0.5, blush: 0.4, brow: '#2a1c22', glasses: { shape: 'round', color: '#2f9fa0' } }, // prettier-ignore
      hair: { style: 'mop', color: '#2f2028', color2: '#5a4048' },
      body: { skin: SKIN.deep, height: 1.82, weight: -0.7, shoulders: 0, age: 22 },
      wear: { hat: null, top: { id: 'oxford', colors: { main: '#f4e2b4', stripe: '#e2bd72', collar: '#fff1d6', placket: '#f9ebc8', cuff: '#e8cb8a', tee: '#fffaf2' } }, bottom: { id: 'turnup', colors: { main: '#3f6a78', cuff: '#a9ccd0', pocket: '#4a7888', seam: '#e8a254' } }, shoes: shoe('#fff4e4'), extra: [] }, // prettier-ignore
    },
  },
  {
    // sixty-eight. Drove the number 9 bus for thirty years; now the boats at the shed never leak
    id: 'malibu-3',
    name: 'Ada',
    hand: 'right',
    moves: 'steady',
    spot: 'boats',
    rival: { cord: 'chain', skill: 0.23, style: 'waiter', shout: 'p09', ripper: rip('malibu-3', 'Number Nine', 'puffer hook gyro cone', ['#2f6f9f', '#ffd23e', '#fff1d6'], 'checks', 'bolt', 25), says: { hi: ['Hop on. Hold tight.', 'Glue has to dry anyway.'], won: ['Right on time.'], lost: ['Well, I missed that stop!'] } }, // prettier-ignore
    look: {
      face: { shape: 'soft', cheeks: 0.6, chub: 0.5, jowl: 0.6, rest: 'warm', eyes: 'gentle', eyeSize: 0.95, brows: 'arch', browSize: 0.9, browY: 0.2, nose: 'broad', noseSize: 0.4, mouth: 'full', lashes: 0.6, blush: 0.5, creases: 0.45, brow: '#6f6470' }, // prettier-ignore
      hair: { style: 'crew', color: '#cfc6d0', color2: '#ffffff' },
      body: { skin: '#8f5f48', height: 1.62, weight: 1.0, shoulders: 0.4, age: 68 },
      wear: { hat: { id: 'kerchief', colors: { main: '#ffc93f', dot: '#e8543c' } }, top: { id: 'checkshirt', colors: { main: '#2f8f8c', pale: '#7fc4bc', cream: '#fff3e2', apron: '#7a4a5a', trim: '#2f8f8c' } }, bottom: { id: 'worker', colors: { main: '#3a4a7a', patch: '#4a5c90', seam: '#28345a', cord: '#d9d2c4' } }, shoes: shoe('#8a4a34'), extra: [] }, // prettier-ignore
    },
  },
  {
    // watches the water from Tower 11. Speaks quietly, because everybody listens anyway
    id: 'malibu-4',
    name: 'Sol',
    hand: 'right',
    moves: 'steady',
    spot: 'tower-foot',
    rival: { cord: 'string', skill: 0.35, style: 'waiter', shout: 'p06', ripper: rip('malibu-4', 'Buoy', 'gull ring halo flat', ['#e8452c', '#fff1d6', '#2f8fa0'], 'halves', 'heart', 40), says: { hi: ['Flag is yellow. We can play.', 'I can see you from up there.'], won: ['Nobody got hurt. Good.'], lost: ['Strong! Drink some water.'] } }, // prettier-ignore
    look: {
      face: { shape: 'square', cheeks: 0.3, jaw: 0.3, rest: 'warm', eyes: 'almond', eyeSize: 0.98, brows: 'thick', browSize: 1, nose: 'broad', noseSize: 0.5, mouth: 'full', lashes: 0.5, blush: 0.42, brow: '#231820', beard: { style: 'short', color: '#2b2026', amount: 0.45 } }, // prettier-ignore
      hair: { style: 'comb', color: '#2a1e26', color2: '#574352' },
      body: { skin: SKIN.brown, height: 1.88, weight: 1.1, shoulders: 1.7, neck: 0.4, age: 34 },
      wear: { hat: null, top: { id: 'polo', colors: { main: '#e8452c', collar: '#fff1d6', placket: '#c9341e', cuff: '#c9341e', button: '#fff1d6', sheen: '#f06a50' } }, bottom: { id: 'track', colors: { main: '#28355f', stripe: '#ffd23e', seam: '#28355f' } }, shoes: { id: 'runner', colors: { main: '#fff4e0', side: '#e8452c', toe: '#ffe9cc', heel: '#28355f' } }, extra: [] }, // prettier-ignore
    },
    wears: ({ chest }) => whistle(chest),
  },
  {
    // fifty-eight, the Noon Hut is hers. Opens at eight. Beats everybody between two lunches
    id: 'malibu-5',
    name: 'Bea',
    hand: 'left',
    moves: 'flowing',
    spot: 'hut-cook',
    rival: { cord: 'chain', skill: 0.46, style: 'dancer', shout: 'p10', ripper: rip('malibu-5', 'Lunch Rush', 'puffer wing halo marble', ['#e8447a', '#ffb03e', '#fff1d6'], 'swirl', 'star', 55), says: { hi: ['Order first, then battle.', 'I have four minutes.'], won: ['Next, please!'], lost: ['That one is on the house!'] } }, // prettier-ignore
    look: {
      face: { shape: 'heart', cheeks: 0.8, chub: 0.5, jowl: 0.3, rest: 'grin', eyes: 'bean', eyeSize: 1, brows: 'arch', browSize: 1, nose: 'soft', noseSize: 0.5, mouth: 'wide', lashes: 0.9, blush: 0.6, creases: 0.35, brow: '#3a2228' }, // prettier-ignore
      hair: { style: 'bun', color: '#4a2f34', color2: '#8a6a70', tie: '#ffc93f' },
      body: { skin: SKIN.warm, height: 1.56, weight: 1.3, shoulders: 0.2, age: 58 },
      wear: { hat: null, top: { id: 'blouse', colors: { main: '#e8447a', dot: '#ffd9a8', apron: '#fff1dc', pin: '#2f9fa0', trim: '#e8447a' } }, bottom: { id: 'apronskirt', colors: { main: '#2f5f8f', apron: '#fff1dc', pin: '#2f9fa0' } }, shoes: shoe('#c9543a'), extra: [] }, // prettier-ignore
    },
  },
];
/** sixty-one. Swims to the last buoy and back every morning, and has not lost since spring. A pelican waits for her at the shed */
export const HERO = {
  id: 'malibu-hero',
  name: 'June',
  hand: 'right',
  moves: 'dancer',
  spot: 'hero',
  rival: { cord: 'zip', skill: 0.46, style: 'wall', shout: 'p02', ripper: rip('malibu-hero', 'Long Way Out', 'pelican wing halo marble', ['#2f7fb8', '#ffb03e', '#fff1d6'], 'rays', 'star', 90), says: { hi: ['I float. You come to me.', 'I saw it all. I block.'], won: ['Breathe out. Then again.'], lost: ['Ha! Since spring! Finally!'] } }, // prettier-ignore
  look: {
    face: { shape: 'oval', cheeks: 0.3, jowl: 0.2, rest: 'grin', eyes: 'tall', eyeSize: 0.96, brows: 'soft', browSize: 1, browY: 0.15, nose: 'straight', noseSize: 0.4, mouth: 'wide', lashes: 0.7, blush: 0.5, creases: 0.45, freckles: 1, brow: '#8f8790' }, // prettier-ignore
    hair: { style: 'gust', color: '#d5ced6', color2: '#ffffff' },
    body: { skin: SKIN.sand, height: 1.74, weight: -0.1, shoulders: 0.8, age: 61 },
    wear: { hat: null, top: { id: 'wind', colors: { main: '#2f5fb8', band: '#ffc93f', rib: '#23488f', zip: '#fff1d6', lapel: '#ffc93f', tee: '#fff1d6', collar: '#23488f' } }, bottom: { id: 'track', colors: { main: '#23315f', stripe: '#ffc93f', seam: '#23315f' } }, shoes: { id: 'runner', colors: { main: '#ffc93f', side: '#fff4e0', toe: '#f2a83c', heel: '#2f5fb8' } }, extra: [] }, // prettier-ignore
  },
  wears: ({ chest }) => towel(chest, '#fff6e4', '#e8543c'),
};
/** who else is here: they talk, and cheer */
export const OTHERS = [
  {
    // six, and responsible for the hole
    id: 'malibu-kit',
    name: 'Kit',
    hand: 'right',
    moves: 'eager',
    look: {
      face: { shape: 'round', cheeks: 1, chub: 0.5, long: -0.05, rest: 'smile', eyes: 'round', eyeSize: 1, gap: 1.06, brows: 'soft', browSize: 0.8, nose: 'child', mouth: 'small', lashes: 0.7, blush: 0.6, brow: '#231820' }, // prettier-ignore
      hair: { style: 'mop', color: '#2a1c26', color2: '#5a4048' },
      body: { skin: SKIN.brown, height: 1.14, weight: 0.3, shoulders: -0.3, age: 6, limbs: { leg: 0.92, arm: 0.95, hand: 0.95 } },
      wear: { hat: null, top: { id: 'short', colors: { main: '#ffc93f', trim: '#e8543c' }, print: 'none' }, bottom: { id: 'crop', colors: { main: '#2f8fa0', pocket: '#3aa0b0', seam: '#23707f' } }, shoes: shoe('#e8447a'), extra: [] }, // prettier-ignore
    },
  },
  {
    // brought a kite and three grandparents' worth of string. Kit is hers
    id: 'malibu-noor',
    name: 'Noor',
    hand: 'right',
    moves: 'flowing',
    look: {
      face: { shape: 'oval', cheeks: 0.4, rest: 'warm', eyes: 'almond', eyeSize: 1, brows: 'thick', browSize: 0.9, nose: 'long', noseSize: 0.3, mouth: 'full', lashes: 1, blush: 0.45, brow: '#231820' }, // prettier-ignore
      hair: { style: 'braid', color: '#2a1c26', color2: '#574352', tie: '#ffc93f' },
      body: { skin: SKIN.brown, height: 1.68, weight: 0.5, shoulders: 0, age: 36 },
      wear: { hat: null, top: { id: 'airy', colors: { main: '#ff9f6a', collar: '#ffd9a8', trim: '#ffd9a8', cuff: '#ffd9a8', seam: '#e8824a' } }, bottom: { id: 'sail', colors: { main: '#2f6f7f', pocket: '#3a7f8f', seam: '#235865' } }, shoes: moc('#b8683e', '#d98f55'), extra: [] }, // prettier-ignore
    },
    wears: ({ head }) => straw(head, '#f0d59a', '#c99f6a', '#e8543c', 0.17),
  },
  {
    // plays at the net till the sun is down, and is hungry all day
    id: 'malibu-dev',
    name: 'Dev',
    hand: 'right',
    moves: 'loose',
    look: {
      face: { shape: 'long', jaw: 0, rest: 'grin', eyes: 'natural', eyeSize: 1, brows: 'thick', browSize: 1, nose: 'straight', noseSize: 0.4, mouth: 'wide', lashes: 0.5, blush: 0.45, brow: '#231820', plaster: 1 }, // prettier-ignore
      hair: { style: 'gust', color: '#231820', color2: '#4a3a44' },
      body: { skin: SKIN.brown, height: 1.86, weight: -0.5, shoulders: 0.5, age: 17 },
      wear: { hat: { id: 'capback', colors: { main: '#2f9fa0', brim: '#23808a', logo: '#2f9fa0', button: '#ffd23e', seam: '#23808a' } }, top: { id: 'jersey', colors: { main: '#6b4fb0', cuff: '#ffd23e', trim: '#8a6cd0' }, print: 'none' }, bottom: { id: 'crop', colors: { main: '#28304f', pocket: '#343e64', seam: '#1c2238' } }, shoes: { id: 'runner' }, extra: [] }, // prettier-ignore
    },
  },
  {
    // fixes washing machines on weekdays. Has just been in, and wants to go in again
    id: 'malibu-wren',
    name: 'Wren',
    hand: 'left',
    moves: 'loose',
    look: {
      face: { shape: 'square', cheeks: 0.3, rest: 'easy', eyes: 'crescent', eyeSize: 1, brows: 'soft', browSize: 1, nose: 'button', noseSize: 0.3, mouth: 'plain', lashes: 0.7, blush: 0.55, freckles: 1, brow: '#8a5a3a' }, // prettier-ignore
      hair: { style: 'lob', color: '#c98a4e', color2: '#f0c07a' },
      body: { skin: SKIN.sand, height: 1.72, weight: 0.2, shoulders: 0.7, age: 29 },
      wear: { hat: null, top: { id: 'close', colors: { main: '#28304f', trim: '#e8543c', sheen: '#3f4a78', band: '#e8543c' } }, bottom: { id: 'panel', colors: { main: '#28304f', side: '#3f6a9f', seam: '#1c2238' } }, shoes: { id: 'bootie', colors: { main: '#1c2238', sole: '#3a4a8a', cuff: '#e8543c' } }, extra: [] }, // prettier-ignore
    },
    wears: ({ chest }) => towel(chest, '#ffc93f', '#fff6e4'),
  },
  {
    // seventy-four. Has been losing the same game against Nell since 1988
    id: 'malibu-hal',
    name: 'Hal',
    hand: 'right',
    moves: 'heavy',
    look: {
      face: { shape: 'long', jaw: -0.2, jowl: 0.8, ears: 1.2, rest: 'kind', eyes: 'gentle', eyeSize: 0.92, brows: 'thick', browSize: 1.2, browY: 0.1, nose: 'broad', noseSize: 0.6, mouth: 'plain', lashes: 0.2, blush: 0.55, creases: 0.6, brow: '#e6dfdb', stache: { color: '#f0eae6' } }, // prettier-ignore
      hair: { style: 'ebb', color: '#e2dcda', color2: '#ffffff' },
      body: { skin: SKIN.light, height: 1.76, weight: 0.8, shoulders: 0.2, age: 74 },
      wear: { hat: null, top: { id: 'bowl', colors: { main: '#2f9f8a', panel: '#fff1d6', cuff: '#fff1d6', lapel: '#26877a', tee: '#fff6ea', collar: '#f3e6d8' } }, bottom: { id: 'pleated', colors: { main: '#c9a878', pocket: '#bb9868', seam: '#a98658' } }, shoes: moc('#7a4a34', '#a06a48'), extra: [] }, // prettier-ignore
    },
    wears: ({ head }) => straw(head, '#e8d2a0', '#b8925e', '#28304f', 0.1),
  },
  {
    // seventy-one. Keeps the score in a small book
    id: 'malibu-nell',
    name: 'Nell',
    hand: 'right',
    moves: 'careful',
    look: {
      face: { shape: 'heart', cheeks: 0.4, jowl: 0.5, rest: 'grin', eyes: 'bean', eyeSize: 0.95, brows: 'thin', browSize: 0.9, browY: 0.3, nose: 'button', noseSize: 0.5, mouth: 'small', lashes: 0.6, blush: 0.5, creases: 0.5, brow: '#8f8790', glasses: { shape: 'square', color: '#e8447a' } }, // prettier-ignore
      hair: { style: 'bob', color: '#e8e0e6', color2: '#ffffff' },
      body: { skin: '#c99a78', height: 1.54, weight: -0.3, shoulders: -0.3, age: 71, head: 1.04 },
      wear: { hat: null, top: { id: 'cardigan', colors: { main: '#ffb84a', blouse: '#fff1dc', trim: '#e8543c' } }, bottom: { id: 'longskirt', colors: { main: '#8f4a7a' } }, shoes: shoe('#28304f'), extra: ['stocking'] }, // prettier-ignore
    },
  },
];
const who = (l) => l.map((id) => [...LOCALS, ...OTHERS].find((p) => p.id === 'malibu-' + id));
export const FOLK = {
  spot: 'main',
  bowl: true,
  cast: [],
  // who comes first in here comes first to watch a battle: whoever keeps the counter, the tables and the water alive is last
  people: who([1, 2, 3, 4, 'noor', 'wren', 'dev', 'kit', 'hal', 'nell', 5]),
  gather: ['watch'],
  rounds: {
    'malibu-1': [
      ['castle', 'tidy', 80],
      ['water-1', 'peer', 24, { run: 1 }],
      ['watch-4', 'cheer', 60, { run: 1 }],
    ],
    'malibu-2': [
      ['watch-1', 'watch', 100],
      ['pools', 'draw', 90],
    ],
    'malibu-3': [
      ['boats', 'tidy', 90],
      ['watch-3', 'watch', 90],
      ['news', 'peer', 20],
    ],
    'malibu-4': [
      ['tower-foot', 'idle', 60],
      ['watch', 'watch', 90],
      ['shore', 'idle', 30],
    ],
    'malibu-5': [
      ['hut-cook', 'cook', 120],
      ['hut-cook', 'keep', 60],
    ],
    'malibu-kit': [
      ['water-1', 'play', 70],
      ['castle-2', 'peer', 30, { run: 1 }],
    ],
    'malibu-noor': [
      ['watch-5', 'cheer', 100],
      ['kites-look', 'peer', 24],
      ['shore', 'calm', 40],
    ],
    'malibu-dev': [
      ['counter-1', 'eat', 140],
      ['court', 'stretch', 40],
      ['court', 'practise', 40],
    ],
    'malibu-wren': [
      ['board', 'stretch', 60],
      ['board', 'calm', 50],
      ['counter-2', 'idle', 60],
    ],
    'malibu-hal': [
      ['table-a', 'nod', 160],
      ['table-a', 'eatsit', 40],
    ],
    'malibu-nell': [
      ['table-b', 'sit', 160],
      ['table-b', 'read', 40],
    ],
  },
  chats: [
    ['malibu-4', 'malibu-wren', 'shore', 32],
    ['malibu-3', 'malibu-noor', 'news', 30],
  ],
  duelists: ['malibu-3', 'malibu-4', 'malibu-2', 'malibu-1'],
  every: 2, // half the time the bowl is free for you
  tight: true,
  kids: [], // the two at the water stay there
  pace: {
    'malibu-1': [1.15, 2.5],
    'malibu-3': [0.85, 1.4],
    'malibu-kit': [1.0, 2.2],
    'malibu-hal': [0.65, 1],
    'malibu-nell': [0.7, 1],
  },
  front: { 'table-a': [0.5, -0.1], 'table-b': [-0.5, -0.1] },
  words: {
    'malibu-1': [['The moat is new.'], ['Left tower: mine. Right tower: also mine.']],
    'malibu-2': [['There is an anemone called Greg.'], ['Low tide is at ten past four.']],
    'malibu-3': [['Smells of glue? That is me.'], ['Mind the wet paint.']],
    'malibu-4': [['The jellyfish is called Olive.'], ['Swim where I can see you.']],
    'malibu-5': [['Fish, corn or both?'], ['The lemonade is cold!']],
    'malibu-kit': [['It goes down to the middle.'], ['I need a bigger spade.']],
    'malibu-noor': [['The wind comes round at noon.'], ['Kit has sand in both ears.']],
    'malibu-dev': [['Is that corn yours?'], ['We need a fourth player!']],
    'malibu-wren': [['Cold! Very cold. Lovely.'], ['Five more minutes. I said that at nine.']],
    'malibu-hal': [['I nearly had her in 1996.'], ['Red to move. That is me.']],
    'malibu-nell': [['Four hundred and twelve to six.'], ['Do not help him.']],
  },
};
