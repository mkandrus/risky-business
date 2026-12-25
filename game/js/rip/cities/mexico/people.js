// Who lives in the café quarter. Looks in the form of folk/neighbours.js, `rival` as folk/town.js reads it. Plain data, runs in node.
//
//   LOCALS   the five to battle, easiest first      HERO   the best of the city: comes to the fountain when three of them are beaten
//   FOLK     how they spend the morning, with three more who only live here (place.folk)
const SKIN = { light: '#f3cba8', sand: '#ecbd94', warm: '#dea87c', brown: '#cd9468', deep: '#b87c54' },
  shoe = (main) => ({ id: 'ankleshoe', colors: { main } }),
  /** a Lil Ripper: id, name, 'core crown weight tip', colours, pattern, sticker */
  rip = (id, name, parts, [a, b, c], pattern, sticker, bond = 0) => {
    const [core, crown, weight, tip] = parts.split(' ');
    return {
      id: 'folk-' + id,
      name,
      core,
      crown,
      weight,
      tip,
      paint: { a, b, c, pattern, sticker },
      bond,
      wins: 0,
      losses: 0,
    };
  };
/** two bunches, low at the sides, with a ribbon each */
const bunches = (b, c, tie) => {
  for (const s of [-1, 1]) {
    b.ring(0.018, 0.009, tie, [s * 0.1, 0.03, -0.045], { rot: [0.5, s * 1.1, 0], n: 16 });
    b.rope([[s * 0.092, 0.05, -0.045], [s * 0.118, 0.01, -0.045], [s * 0.126, -0.05, -0.025], [s * 0.116, -0.1, -0.008]], 0.025, c, { n: 18, m: 10 }); // prettier-ignore
    b.ball(0.022, c, [s * 0.115, -0.106, -0.006], { n: 12, s: [0.85, 1.4, 0.85] });
  }
};
/** a pencil behind the ear */
const pencil = (b) => {
  b.rope([[0.108, 0.07, -0.06], [0.113, 0.082, 0.05]], 0.0055, '#f2b632', { n: 4, m: 6 }); // prettier-ignore
  b.ball(0.007, '#e8447a', [0.108, 0.07, -0.064], { n: 8 });
};
export const LOCALS = [
  {
    // ten years old. He had his grandfather's wooden top first, and a Lil Ripper since his birthday
    id: 'mexico-1',
    name: 'Mateo',
    hand: 'right',
    moves: 'eager',
    spot: 'hopscotch',
    rival: { cord: 'string', skill: 0.1, style: 'rusher', shout: 'p07', ripper: rip('mexico-1', 'Trueno', 'bulldog saw cog marble', ['#2f55c8', '#ffd56b', '#fff1d6'], 'rays', 'bolt'), says: { hi: ['¡Hola! Play me!', 'Mine is really fast!'], won: ['I won! Again?'], lost: ['Whoa! Show me that!'] } }, // prettier-ignore
    look: {
      face: { shape: 'round', cheeks: 0.8, chub: 0.3, rest: 'grin', eyes: 'round', eyeSize: 0.98, gap: 1.05, brows: 'thick', browSize: 0.9, nose: 'child', mouth: 'wide', lashes: 0.5, blush: 0.55, brow: '#241a20', plaster: 1 }, // prettier-ignore
      hair: { style: 'chop', color: '#2a1e26', color2: '#574352' },
      body: { skin: SKIN.brown, height: 1.38, weight: 0.1, shoulders: -0.1, age: 10, limbs: { leg: 0.97, arm: 0.97, hand: 0.95 } }, // prettier-ignore
      wear: {
        hat: null,
        top: { id: 'jersey', colors: { main: '#1f8f68', cuff: '#fff1d6', trim: '#fff1d6' }, print: 'none' },
        bottom: { id: 'taper', colors: { main: '#33407f', seam: '#28336a' } },
        shoes: shoe('#fff4e4'),
        extra: [],
      },
    },
  },
  {
    // has the flower stand from her mother, and knows which flower you need before you do
    id: 'mexico-2',
    name: 'Lucía',
    hand: 'right',
    moves: 'flowing',
    spot: 'flower-seller',
    rival: { cord: 'string', skill: 0.17, style: 'dancer', shout: 'p10', ripper: rip('mexico-2', 'Dalia', 'moth petal feather wheel', ['#e8447a', '#ffb04a', '#fff1d6'], 'swirl', 'heart'), says: { hi: ['Mind the dahlias!', 'One round. Then work.'], won: ['Ha! Take a flower.'], lost: ['Oh, that was pretty!'] } }, // prettier-ignore
    look: {
      face: { shape: 'heart', cheeks: 0.6, chub: 0.2, rest: 'warm', eyes: 'almond', eyeSize: 0.96, brows: 'arch', nose: 'soft', noseSize: 0.5, mouth: 'full', lashes: 1, blush: 0.5, brow: '#2b1d22', creases: 0.15 }, // prettier-ignore
      hair: { style: 'braid', color: '#3a2730', color2: '#6b4c52', tie: '#e8447a' },
      body: { skin: SKIN.warm, height: 1.6, weight: 0.7, shoulders: 0, age: 44 },
      wear: {
        hat: null,
        top: { id: 'blouse', colors: { main: '#ffcf3a', dot: '#fff6e0', apron: '#2f8f7c', pin: '#e8447a', trim: '#ffcf3a' } }, // prettier-ignore
        bottom: { id: 'apronskirt', colors: { main: '#7a3f7c', apron: '#2f8f7c', pin: '#e8447a' } },
        shoes: shoe('#8a4a34'),
        extra: [],
      },
    },
  },
  {
    // the sweet potato cart is his, and so is the whistle everybody here knows
    id: 'mexico-3',
    name: 'Don Beto',
    hand: 'left',
    moves: 'steady',
    spot: 'sweet-potatoes',
    rival: { cord: 'chain', skill: 0.24, style: 'waiter', shout: 'p06', ripper: rip('mexico-3', 'Camote', 'puffer ring halo flat', ['#e8765a', '#7a3f7c', '#ffd56b'], 'halves', 'star'), says: { hi: ['Slow and sweet.', 'Let me close the lid.'], won: ['Low heat. Always.'], lost: ['Well done! Hungry?'] } }, // prettier-ignore
    look: {
      face: { shape: 'square', cheeks: 0.5, jowl: 0.6, jaw: -0.3, rest: 'warm', eyes: 'crescent', eyeSize: 0.92, brows: 'thick', browSize: 1.1, browY: -0.1, nose: 'broad', noseSize: 0.5, mouth: 'plain', lashes: 0.2, blush: 0.44, creases: 0.5, brow: '#8f8790', stache: { color: '#c9c2c4' } }, // prettier-ignore
      hair: { style: 'crew', color: '#a49ca4', color2: '#e2dce0' },
      body: { skin: SKIN.brown, height: 1.68, weight: 1.3, shoulders: 0.8, neck: 0.2, age: 64 },
      wear: {
        hat: { id: 'flatcap', colors: { main: '#41597f', stripe: '#50699a', brim: '#34486a' } },
        top: { id: 'checkshirt', colors: { main: '#e8765a', pale: '#f4b299', cream: '#fff3e2', apron: '#2b4a78', trim: '#e08a70' } }, // prettier-ignore
        bottom: { id: 'slacks', colors: { main: '#4d4238' } },
        shoes: shoe('#3a2f3a'),
        extra: [],
      },
    },
  },
  {
    // studies how houses are built, and draws every one of them from the same café table
    id: 'mexico-4',
    name: 'Inés',
    hand: 'right',
    moves: 'careful',
    spot: 'cafe-2a',
    rival: { cord: 'zip', skill: 0.31, style: 'mirror', shout: 'p03', ripper: rip('mexico-4', 'Plano', 'gull hook cog flat', ['#fff1d6', '#2f55c8', '#f2552c'], 'checks', 'eye', 20), says: { hi: ['I worked out the angles.', 'My coffee can wait.'], won: ['Just as I drew it.'], lost: ['Ha! I must redraw that.'] } }, // prettier-ignore
    look: {
      face: { shape: 'oval', cheeks: 0.1, rest: 'easy', eyes: 'natural', eyeSize: 1, brows: 'soft', browSize: 1.1, nose: 'long', noseSize: 0.2, mouth: 'small', lashes: 0.8, blush: 0.44, brow: '#3b2622', freckles: 1, glasses: { shape: 'round', color: '#d2543a' } }, // prettier-ignore
      hair: { style: 'bob', color: '#4a2f28', color2: '#80543f' },
      body: { skin: SKIN.light, height: 1.7, weight: -0.4, shoulders: -0.1, age: 23 },
      wear: {
        hat: null,
        top: { id: 'breton', colors: { main: '#fff6e8', stripe: '#2f55c8', trim: '#fff6e8' } },
        bottom: { id: 'flares', colors: { main: '#c2603c' } },
        shoes: shoe('#fff4e4'),
        extra: [],
      },
    },
    wears: ({ head }) => pencil(head),
  },
  {
    // seventy-eight, on her bench under the jacaranda every morning. The best at the fountain, and she knows it
    id: 'mexico-5',
    name: 'Doña Carmen',
    hand: 'right',
    moves: 'careful',
    spot: 'park-4a',
    rival: { cord: 'string', skill: 0.4, style: 'waiter', shout: 'p09', ripper: rip('mexico-5', 'Paciencia', 'octopus ring washer flat', ['#8b5bb0', '#ffd56b', '#fff1d6'], 'dots', 'star', 40), says: { hi: ['Sit. Watch. Learn.', 'Be gentle, dear. I am not.'], won: ['Sixty years of practice.'], lost: ['Good! Now I am awake.'] } }, // prettier-ignore
    look: {
      face: { shape: 'soft', cheeks: 0.4, chub: 0.3, jowl: 0.8, long: -0.06, rest: 'kind', eyes: 'gentle', eyeSize: 0.95, lashes: 0.7, brows: 'thin', browSize: 0.8, browY: 0.3, nose: 'hook', noseSize: 0.6, mouth: 'small', blush: 0.55, creases: 0.5, brow: '#a59ca4', glasses: { shape: 'square', color: '#1f8f8a' } }, // prettier-ignore
      hair: { style: 'lowbun', color: '#d8d0d8', color2: '#ffffff' },
      body: { skin: SKIN.sand, height: 1.5, weight: 0.4, shoulders: -0.3, age: 78, head: 1.05 },
      wear: {
        hat: null,
        top: { id: 'cardigan', colors: { main: '#1f8f8a', blouse: '#fff1dc', trim: '#e8447a' } },
        bottom: { id: 'longskirt', colors: { main: '#3a4266' } },
        shoes: shoe('#6d2f4a'),
        extra: ['stocking'],
      },
    },
  },
];
/** rides through the whole city, and is at the fountain at eleven. Her hummingbird is why the others practise */
export const HERO = {
  id: 'mexico-hero',
  name: 'Ximena',
  hand: 'left',
  moves: 'dancer',
  spot: 'hero',
  rival: { cord: 'zip', skill: 0.45, style: 'circler', shout: 'p02', ripper: rip('mexico-hero', 'Chispa', 'colibri wing halo rubber', ['#12a08a', '#e8447a', '#ffd56b'], 'swirl', 'bolt', 90), says: { hi: ['Catch her! She circles.', 'Three of them? I circle!'], won: ['Nobody catches her!'], lost: ['¡Órale! You caught her!'] } }, // prettier-ignore
  look: {
    face: { shape: 'oval', cheeks: 0.4, rest: 'grin', eyes: 'tall', eyeSize: 1, brows: 'thick', browSize: 0.95, nose: 'button', noseSize: 0.3, mouth: 'wide', lashes: 1, wing: 0.4, blush: 0.55, brow: '#231820' }, // prettier-ignore
    hair: { style: 'flow', color: '#2a1c26', color2: '#12a08a' },
    body: { skin: SKIN.deep, height: 1.67, weight: -0.1, shoulders: 0.2, age: 19 },
    wear: {
      hat: { id: 'capback', colors: { main: '#e8447a', brim: '#c92f64', logo: '#e8447a', button: '#ffd56b', seam: '#c92f64' } }, // prettier-ignore
      top: { id: 'wind', colors: { main: '#12a08a', band: '#ffd56b', rib: '#0d7f70', zip: '#fff1d6', lapel: '#ffd56b', tee: '#fff1d6', collar: '#0d7f70' } }, // prettier-ignore
      bottom: { id: 'track', colors: { main: '#2b2348', stripe: '#ffd56b', seam: '#2b2348' } },
      shoes: { id: 'runner' },
      extra: [],
    },
  },
};
/** who else is about: they talk, and cheer */
export const OTHERS = [
  {
    // always at the fountain before her brother Mateo
    id: 'mexico-vale',
    name: 'Vale',
    hand: 'right',
    moves: 'eager',
    rival: { cord: 'string', skill: 0.08, style: 'dancer', shout: 'p07', ripper: rip('mexico-vale', 'Mango', 'crab saw washer flat', ['#ffb04a', '#1f8f68', '#fff1d6'], 'dots', 'heart'), says: { hi: ['Me! Me!', 'Mateo taught me. A bit.'], won: ['Mateo! I won!'], lost: ['Again! Please?'] } }, // prettier-ignore
    look: {
      face: { shape: 'round', cheeks: 1, chub: 0.4, long: -0.04, rest: 'smile', eyes: 'round', eyeSize: 1, gap: 1.06, brows: 'soft', browSize: 0.8, nose: 'child', mouth: 'small', lashes: 0.8, blush: 0.61, brow: '#241a20' }, // prettier-ignore
      hair: { style: 'chop', color: '#2a1e26', color2: '#574352' },
      body: { skin: SKIN.brown, height: 1.2, weight: 0.2, shoulders: -0.3, age: 7, limbs: { leg: 0.92, arm: 0.95, hand: 0.95 } }, // prettier-ignore
      wear: {
        hat: null,
        top: { id: 'short', colors: { main: '#ff8a5c', trim: '#ffd56b' }, print: 'none' },
        bottom: { id: 'dotted', colors: { main: '#fff1d6', dot: '#1f8f68' } },
        shoes: shoe('#e8447a'),
        extra: [],
      },
    },
    wears: ({ head }) => bunches(head, '#2a1e26', '#ffd56b'),
  },
  {
    // bakes since four in the morning
    id: 'mexico-tere',
    name: 'Tere',
    hand: 'right',
    moves: 'steady',
    look: {
      face: { shape: 'round', cheeks: 0.9, chub: 0.7, rest: 'warm', eyes: 'bean', eyeSize: 1, brows: 'soft', nose: 'button', noseSize: 0.5, mouth: 'wide', lashes: 0.7, blush: 0.61, brow: '#4a2c24' }, // prettier-ignore
      hair: { style: 'cloud', color: '#5a3428', color2: '#91593f' },
      body: { skin: SKIN.sand, height: 1.63, weight: 1.2, shoulders: 0.3, age: 38 },
      wear: {
        hat: { id: 'kerchief', colors: { main: '#e8447a', dot: '#fff1d6' } },
        top: { id: 'blouse', colors: { main: '#fff1dc', dot: '#f0c9a8', apron: '#d2543a', pin: '#ffd56b', trim: '#fff1dc' } }, // prettier-ignore
        bottom: { id: 'apronskirt', colors: { main: '#3f6aa3', apron: '#d2543a', pin: '#ffd56b' } },
        shoes: shoe('#fff4e4'),
        extra: [],
      },
    },
  },
  {
    // carries six cups at once, and hums
    id: 'mexico-iker',
    name: 'Iker',
    hand: 'right',
    moves: 'loose',
    look: {
      face: { shape: 'long', jaw: 0.2, rest: 'warm', eyes: 'almond', eyeSize: 0.95, brows: 'soft', browSize: 1.05, nose: 'straight', noseSize: 0.3, mouth: 'plain', lashes: 0.4, blush: 0.39, brow: '#231a20', beard: { style: 'short', color: '#2b2026', amount: 0.5 } }, // prettier-ignore
      hair: { style: 'gust', color: '#3a2620', color2: '#6b4636' },
      body: { skin: SKIN.warm, height: 1.8, weight: -0.2, shoulders: 0.5, age: 28 },
      wear: {
        hat: null,
        top: { id: 'checkshirt', colors: { main: '#fff1d6', pale: '#fff6e8', cream: '#fffaf0', apron: '#2f6b5e', trim: '#f0dfc0' } }, // prettier-ignore
        bottom: { id: 'slacks', colors: { main: '#33303f' } },
        shoes: shoe('#8a4a34'),
        extra: [],
      },
    },
  },
];
export const FOLK = {
  spot: 'main',
  bowl: true,
  cast: [],
  people: [...LOCALS, ...OTHERS],
  rounds: {
    'mexico-1': [
      ['watch-4', 'cheer', 40, { run: 1 }],
      ['hopscotch', 'practise', 90],
      ['toys-look', 'peer', 20, { run: 1 }],
    ],
    'mexico-2': [
      ['flower-seller', 'keep', 110],
      ['flowers-look', 'water', 40],
    ],
    'mexico-3': [
      ['sweet-potatoes', 'keep', 150],
      ['sweet-potatoes', 'tidy', 40],
    ],
    'mexico-4': [
      ['cafe-2a', 'draw', 110],
      ['cafe-2a', 'draw', 60],
      ['books-look', 'peer', 22],
    ],
    'mexico-5': [
      ['park-4a', 'sit', 170],
      ['park-4a', 'doze', 40],
    ],
    'mexico-vale': [
      ['watch-3', 'cheer', 70],
      ['bakery-window', 'peer', 26, { run: 1 }],
      ['ice-cream', 'idle', 24, { run: 1 }],
    ],
    'mexico-tere': [
      ['baker', 'keep', 90],
      ['bakery-window', 'sweep', 40],
    ],
    'mexico-iker': [
      ['waiter', 'tidy', 60],
      ['waiter', 'keep', 50],
      ['cafe-3a', 'nod', 40],
    ],
  },
  chats: [
    ['mexico-tere', 'mexico-iker', 'barber', 34],
    ['mexico-2', 'mexico-iker', 'ice-cream', 30],
  ],
  duelists: ['mexico-1', 'mexico-vale', 'mexico-2', 'mexico-3'],
  every: 2, // half the time the fountain is free for you
  tight: true, // tables, pots and benches: they go round them
  kids: ['mexico-1', 'mexico-vale'],
  pace: {
    'mexico-1': [1.2, 2.6],
    'mexico-3': [0.9, 1.5],
    'mexico-5': [0.6, 0.9],
    'mexico-vale': [1.05, 2.4],
  },
  skip: ['roof-look', 'roof-plants', 'roof-chair'], // no way of theirs goes up there: the roofs are yours
  front: { cafe: [-0.75, 0] },
  words: {
    'mexico-tere': [['Fresh from the oven!'], ['Shells in three colours.'], ['The pink ones go first.']],
    'mexico-iker': [['Table by the tree?'], ['Six cups. No spills.'], ['Inés pays in drawings.']],
    'mexico-1': [['Did you see that hit?!'], ['My sister is loud.']],
    'mexico-2': [['Marigolds, tuberose, lilies.'], ['Smell this one!']],
    'mexico-3': [['Careful, hot!'], ['You heard my whistle?']],
    'mexico-4': [['That corner house is 1934.'], ['Hold still, tree.']],
    'mexico-5': [['The shade is free, dear.'], ['I saw that move.']],
    'mexico-vale': [['I want the pink one!'], ['Look, a dog!']],
  },
};
