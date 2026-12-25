// Who lives and works in the cave hotels. Looks in the form of folk/neighbours.js, `rival` as folk/town.js reads it. Plain data, runs in node.
//
//   LOCALS   the five to battle, easiest first      HERO   the best of the valley: comes to the bowl when three of them are beaten
//   FOLK     how they spend the first hour of the day, with three more who only live here, and three guests (place.folk)
// skill and parts are plain on purpose: they are set at the end, when the rules of the battle stand.
const SKIN = { light: '#f5d0b0', sand: '#ecbf98', olive: '#dfae82', warm: '#d49e72', tan: '#c98f64' },
  shoe = (main) => ({ id: 'ankleshoe', colors: { main } }),
  rip = (id, name, parts, [a, b, c], pattern, sticker, bond = 0) => {
    const [core, crown, weight, tip] = parts.split(' ');
    return { id: 'folk-' + id, name, core, crown, weight, tip, paint: { a, b, c, pattern, sticker }, bond, wins: 0, losses: 0 }; // prettier-ignore
  };
export const LOCALS = [
  {
    // nine. Counts the balloons every morning, and never gets the same number twice
    id: 'anatolia-1',
    name: 'Deniz',
    hand: 'left',
    moves: 'eager',
    spot: 'practise-corner',
    rival: { cord: 'string', skill: 0.1, style: 'rusher', shout: 'p07', ripper: rip('anatolia-1', 'Simit', 'crab ring washer marble', ['#e8a04a', '#fff1d6', '#c8403c'], 'dots', 'star'), says: { hi: ['Merhaba! Play me!', 'Quick, before breakfast!'], won: ['Yes! One more?'], lost: ['Wow! How did you do that?'] } }, // prettier-ignore
    look: {
      face: { shape: 'round', cheeks: 0.7, chub: 0.2, rest: 'grin', eyes: 'round', eyeSize: 1, gap: 1.05, brows: 'soft', browSize: 0.9, nose: 'child', mouth: 'wide', lashes: 0.6, blush: 0.55, brow: '#4a3024', freckles: 1, glasses: { shape: 'round', color: '#2f9aa0' } }, // prettier-ignore
      hair: { style: 'chop', color: '#6b4430', color2: '#9a6a48' },
      body: { skin: SKIN.light, height: 1.32, weight: -0.1, shoulders: -0.2, age: 9, limbs: { leg: 0.96, arm: 0.96, hand: 0.95 } }, // prettier-ignore
      wear: {
        hat: null,
        top: { id: 'breton', colors: { main: '#ffd56b', stripe: '#e8485a', trim: '#ffd56b' } },
        bottom: { id: 'taper', colors: { main: '#3f6aa3', seam: '#325687' } },
        shoes: shoe('#fff4e4'),
        extra: [],
      },
    },
  },
  {
    // fills the balloons before it is light, and is hungry when everybody else gets up
    id: 'anatolia-2',
    name: 'Emre',
    hand: 'right',
    moves: 'loose',
    spot: 'balloon-crew',
    rival: { cord: 'zip', skill: 0.2, style: 'dancer', shout: 'p05', ripper: rip('anatolia-2', 'Rüzgar', 'gull wing feather cone', ['#5f8fd0', '#ffd56b', '#fff1d6'], 'swirl', 'bolt'), says: { hi: ['Soft wind. Good for tops!', 'One round, then we fly.'], won: ['Up and away!'], lost: ['You let the air out of me!'] } }, // prettier-ignore
    look: {
      face: { shape: 'long', cheeks: 0.1, jaw: 0.2, rest: 'grin', eyes: 'almond', eyeSize: 0.96, brows: 'thick', browSize: 1, nose: 'straight', noseSize: 0.5, mouth: 'wide', lashes: 0.4, blush: 0.44, brow: '#2a1d1c', beard: { style: 'short', color: '#33221f', amount: 0.6 } }, // prettier-ignore
      hair: { style: 'gust', color: '#33221f', color2: '#5f4236' },
      body: { skin: SKIN.warm, height: 1.86, weight: -0.3, shoulders: 0.5, age: 31 },
      wear: {
        hat: null,
        top: { id: 'wind', colors: { main: '#ff8f3e', band: '#fff1d6', rib: '#d96f28', zip: '#fff1d6', lapel: '#fff1d6', tee: '#2c3f86', collar: '#d96f28' } }, // prettier-ignore
        bottom: { id: 'track', colors: { main: '#33407f', stripe: '#ff8f3e', seam: '#33407f' } },
        shoes: { id: 'runner' },
        extra: [],
      },
    },
  },
  {
    // thirty small bowls for every table, and she knows who likes which
    id: 'anatolia-3',
    name: 'Nermin',
    hand: 'right',
    moves: 'steady',
    spot: 'breakfast-serve',
    rival: { cord: 'string', skill: 0.24, style: 'waiter', shout: 'p10', ripper: rip('anatolia-3', 'Çaydan', 'puffer saw brick marble', ['#1f8088', '#ffd56b', '#c8403c'], 'halves', 'heart'), says: { hi: ['Eat first. Then we play.', 'My tea takes ten minutes.'], won: ['Ha! And the tea is ready.'], lost: ['Bravo! More honey for you.'] } }, // prettier-ignore
    look: {
      face: { shape: 'soft', cheeks: 0.7, chub: 0.6, rest: 'warm', eyes: 'crescent', eyeSize: 0.96, brows: 'arch', browSize: 0.9, nose: 'soft', noseSize: 0.6, mouth: 'full', lashes: 0.8, blush: 0.55, brow: '#6b5a58', creases: 0.35 }, // prettier-ignore
      hair: { style: 'bob', color: '#8f7f82', color2: '#d8ccd0' },
      body: { skin: SKIN.sand, height: 1.58, weight: 1.2, shoulders: 0.1, age: 57 },
      wear: {
        hat: null,
        top: { id: 'blouse', colors: { main: '#2f9aa0', dot: '#8fd0cc', apron: '#fff1d6', pin: '#e8485a', trim: '#2f9aa0' } }, // prettier-ignore
        bottom: { id: 'slacks', colors: { main: '#4a3f6a' } },
        shoes: shoe('#e8708a'),
        extra: [],
      },
    },
  },
  {
    // came for a week, to learn how to turn a bowl. That was four years ago
    id: 'anatolia-4',
    name: 'Kerem',
    hand: 'right',
    moves: 'careful',
    spot: 'potter',
    rival: { cord: 'crank', skill: 0.36, style: 'mirror', shout: 'p06', ripper: rip('anatolia-4', 'Testi', 'bulldog hammer cog marble', ['#c8724a', '#fff1d6', '#2c3f86'], 'stripes', 'eye', 20), says: { hi: ['I turn things all day.', 'Mind the wet pots!'], won: ['Steady hands. That is all.'], lost: ['Good spin! Want a job?'] } }, // prettier-ignore
    look: {
      face: { shape: 'square', cheeks: 0.4, jaw: -0.1, rest: 'easy', eyes: 'gentle', eyeSize: 0.95, brows: 'thick', browSize: 0.95, nose: 'broad', noseSize: 0.4, mouth: 'plain', lashes: 0.4, blush: 0.44, brow: '#2a1a18', beard: { style: 'short', color: '#2e1f1e', amount: 0.9 } }, // prettier-ignore
      hair: { style: 'cloud', color: '#2e1f1e', color2: '#5f4236' },
      body: { skin: SKIN.tan, height: 1.79, weight: 1.0, shoulders: 1.0, neck: 0.2, age: 34 },
      wear: {
        hat: null,
        top: { id: 'checkshirt', colors: { main: '#7fa36a', pale: '#a9c296', cream: '#fff3e2', apron: '#b5714e', trim: '#6b8f58' } }, // prettier-ignore
        bottom: { id: 'slacks', colors: { main: '#5a4a42' } },
        shoes: shoe('#8a4a34'),
        extra: [],
      },
    },
  },
  {
    // his pigeons know his step. So do most of the tops in this valley
    id: 'anatolia-5',
    name: 'Hüseyin',
    hand: 'left',
    moves: 'careful',
    spot: 'doves',
    rival: { cord: 'string', skill: 0.4, style: 'waiter', shout: 'p09', ripper: rip('anatolia-5', 'Güvercin', 'moth ring cog flat', ['#b9a5e8', '#fff1d6', '#4a3358'], 'rays', 'star', 40), says: { hi: ['Slowly. You scare the birds.', 'I have time. Have you?'], won: ['They always come home.'], lost: ['Well flown, well flown!'] } }, // prettier-ignore
    look: {
      face: { shape: 'long', cheeks: 0, jowl: 0.5, rest: 'kind', eyes: 'gentle', eyeSize: 0.94, brows: 'thick', browSize: 1, browY: 0.1, nose: 'hook', noseSize: 0.7, mouth: 'small', lashes: 0.2, blush: 0.44, creases: 0.5, brow: '#c2b8ba', stache: { color: '#ece4e0' } }, // prettier-ignore
      hair: { style: 'crew', color: '#cfc6c8', color2: '#f4eeea' },
      body: { skin: SKIN.olive, height: 1.7, weight: -0.5, shoulders: 0, age: 76 },
      wear: {
        hat: { id: 'flatcap', colors: { main: '#7a6a5a', stripe: '#8d7c6a', brim: '#5f5246' } },
        top: { id: 'cardigan', colors: { main: '#8a3f4f', blouse: '#fff1dc', trim: '#6b2f3e' } },
        bottom: { id: 'slacks', colors: { main: '#4a4a5e' } },
        shoes: shoe('#5a3a34'),
        extra: [],
      },
    },
  },
];
/** guides riders through the valley before sunrise. Her top is called after her mare, and turns like her */
export const HERO = {
  id: 'anatolia-hero',
  name: 'Zeynep',
  hand: 'right',
  moves: 'dancer',
  spot: 'hero',
  rival: { cord: 'chain', skill: 0.5, style: 'charger', shout: 'p02', ripper: rip('anatolia-hero', 'Yaren', 'horse hook feather wheel', ['#8a4a34', '#fff1d6', '#f2b03d'], 'swirl', 'bolt', 90), says: { hi: ['Straight at you! Ready?', 'She only runs forward!'], won: ['Nobody outruns Yaren!'], lost: ['What a ride! Again soon?'] } }, // prettier-ignore
  look: {
    face: { shape: 'heart', cheeks: 0.3, rest: 'grin', eyes: 'tall', eyeSize: 1, brows: 'thick', browSize: 0.92, nose: 'straight', noseSize: 0.3, mouth: 'wide', lashes: 1, blush: 0.55, brow: '#3a2420', freckles: 1 }, // prettier-ignore
    hair: { style: 'braid', color: '#5f3426', color2: '#a05f3e', tie: '#f2b03d' },
    body: { skin: SKIN.warm, height: 1.72, weight: 0.1, shoulders: 0.3, age: 25 },
    wear: {
      hat: null,
      top: { id: 'wind', colors: { main: '#b8323f', band: '#f2b03d', rib: '#8f2434', zip: '#fff1d6', lapel: '#f2b03d', tee: '#fff1d6', collar: '#8f2434' } }, // prettier-ignore
      bottom: { id: 'taper', colors: { main: '#5a4a6a', seam: '#483a56' } },
      shoes: shoe('#6b3a2c'),
      extra: [],
    },
  },
};
/** who else is about: they talk, and cheer */
export const OTHERS = [
  {
    // bakes in the clay oven, as her mother did in the same one
    id: 'anatolia-fadime',
    name: 'Fadime',
    hand: 'right',
    moves: 'steady',
    look: {
      face: { shape: 'round', cheeks: 0.7, chub: 0.4, jowl: 0.6, rest: 'kind', eyes: 'crescent', eyeSize: 0.95, brows: 'thin', browSize: 0.85, browY: 0.2, nose: 'button', noseSize: 0.7, mouth: 'small', lashes: 0.5, blush: 0.61, creases: 0.5, brow: '#a59ca4' }, // prettier-ignore
      hair: { style: 'lowbun', color: '#cfc6cc', color2: '#ffffff' },
      body: { skin: SKIN.sand, height: 1.5, weight: 0.9, shoulders: 0, age: 71, head: 1.04 },
      wear: {
        hat: { id: 'kerchief', colors: { main: '#fff1d6', dot: '#e8708a' } },
        top: { id: 'cardigan', colors: { main: '#e8708a', blouse: '#fff1dc', trim: '#c94f6e' } },
        bottom: { id: 'apronskirt', colors: { main: '#5f4a7c', apron: '#fff1d6', pin: '#e8708a' } },
        shoes: shoe('#6d2f4a'),
        extra: ['stocking'],
      },
    },
  },
  {
    // studies music in Ankara, is home for the holidays, and draws the balloons instead of practising
    id: 'anatolia-ela',
    name: 'Ela',
    hand: 'left',
    moves: 'flowing',
    look: {
      face: { shape: 'oval', cheeks: 0.2, rest: 'easy', eyes: 'natural', eyeSize: 1, brows: 'soft', browSize: 1, nose: 'long', noseSize: 0.3, mouth: 'full', lashes: 0.9, blush: 0.5, brow: '#2a1c20' }, // prettier-ignore
      hair: { style: 'flow', color: '#2a1c22', color2: '#5a4450' },
      body: { skin: SKIN.olive, height: 1.66, weight: -0.2, shoulders: -0.1, age: 20 },
      wear: {
        hat: null,
        top: { id: 'jersey', colors: { main: '#8fc49a', cuff: '#fff1d6', trim: '#fff1d6' }, print: 'none' },
        bottom: { id: 'flares', colors: { main: '#3f5f9a' } },
        shoes: shoe('#ffd56b'),
        extra: [],
      },
    },
  },
  {
    // makes the lamps, glass by glass. Large hands, very small tweezers
    id: 'anatolia-bora',
    name: 'Bora',
    hand: 'right',
    moves: 'steady',
    look: {
      face: { shape: 'square', cheeks: 0.8, chub: 0.7, jowl: 0.3, rest: 'warm', eyes: 'bean', eyeSize: 0.98, brows: 'soft', browSize: 1, nose: 'broad', noseSize: 0.6, mouth: 'wide', lashes: 0.3, blush: 0.55, creases: 0.25, brow: '#7a4a30', stache: { color: '#8a5636' } }, // prettier-ignore
      hair: { style: 'crew', color: '#8a5636', color2: '#b5794f' },
      body: { skin: SKIN.light, height: 1.75, weight: 1.6, shoulders: 0.9, neck: 0.3, age: 46 },
      wear: {
        hat: null,
        top: { id: 'short', colors: { main: '#2c3f86', trim: '#f2b03d' }, print: 'none' },
        bottom: { id: 'slacks', colors: { main: '#a8764a' } },
        shoes: shoe('#fff4e4'),
        extra: [],
      },
    },
  },
  // ---- guests. They came for two nights
  {
    // walks from valley to valley, and has sand in both shoes
    id: 'anatolia-marta',
    name: 'Marta',
    hand: 'right',
    moves: 'steady',
    look: {
      face: { shape: 'long', cheeks: 0.2, rest: 'warm', eyes: 'gentle', eyeSize: 0.95, brows: 'arch', browSize: 0.85, nose: 'long', noseSize: 0.5, mouth: 'wide', lashes: 0.5, blush: 0.6, creases: 0.4, brow: '#b0a4a4' }, // prettier-ignore
      hair: { style: 'chop', color: '#e4dcd8', color2: '#ffffff' },
      body: { skin: SKIN.light, height: 1.77, weight: -0.2, shoulders: 0.2, age: 64 },
      wear: {
        hat: null,
        top: { id: 'buttoned', colors: { main: '#6fa8c8', button: '#fff1d6', trim: '#fff1d6' } },
        bottom: { id: 'crop', colors: { main: '#a8764a', pocket: '#bd8a5c', seam: '#8f623c' } },
        shoes: { id: 'runner' },
        extra: [{ id: 'backpack', colors: { main: '#d9952c', pocket: '#eab04a', strap: '#8f5a2c' } }],
      },
    },
  },
  {
    // promised herself not to look at her phone for a week. This is day two
    id: 'anatolia-nia',
    name: 'Nia',
    hand: 'left',
    moves: 'eager',
    look: {
      face: { shape: 'heart', cheeks: 0.5, rest: 'grin', eyes: 'round', eyeSize: 1, brows: 'soft', browSize: 1, nose: 'button', noseSize: 0.6, mouth: 'full', lashes: 1, blush: 0.4, brow: '#1f1518' }, // prettier-ignore
      hair: { style: 'cloud', color: '#2a1a1e', color2: '#6b4038' },
      body: { skin: '#9a6244', height: 1.63, weight: 0.5, shoulders: 0, age: 28 },
      wear: {
        hat: null,
        top: { id: 'breton', colors: { main: '#fff1d6', stripe: '#1f8f68', trim: '#fff1d6' } },
        bottom: { id: 'dotted', colors: { main: '#e8574a', dot: '#ffd56b' } },
        shoes: shoe('#fff4e4'),
        extra: [],
      },
    },
  },
  {
    // came for the balloons and is afraid of heights
    id: 'anatolia-piet',
    name: 'Piet',
    hand: 'right',
    moves: 'loose',
    look: {
      face: { shape: 'round', cheeks: 0.7, chub: 0.5, rest: 'easy', eyes: 'bean', eyeSize: 0.98, brows: 'thick', browSize: 0.9, nose: 'broad', noseSize: 0.5, mouth: 'small', lashes: 0.4, blush: 0.65, brow: '#a8542c', freckles: 1, beard: { style: 'short', color: '#c8682f', amount: 1 } }, // prettier-ignore
      hair: { style: 'gust', color: '#c8682f', color2: '#ef9a52' },
      body: { skin: SKIN.light, height: 1.92, weight: 1.3, shoulders: 0.8, age: 33 },
      wear: {
        hat: { id: 'cap', colors: { main: '#2f9aa0', brim: '#227a80', logo: '#fff1d6', wave: '#2f9aa0', button: '#227a80', seam: '#1c666b' } }, // prettier-ignore
        top: { id: 'short', colors: { main: '#f2b03d', trim: '#fff1d6' }, print: 'none' },
        bottom: { id: 'plain', colors: { main: '#4a5a7a', seam: '#3a4866' } },
        shoes: { id: 'runner' },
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
    'anatolia-1': [
      ['watch-4', 'cheer', 40, { run: 1 }],
      ['practise-corner', 'practise', 80],
      ['stand-look', 'peer', 22, { run: 1 }],
    ],
    'anatolia-2': [
      ['balloon-crew', 'tidy', 90],
      ['view', 'stretch', 26],
      ['balloon-crew', 'idle', 50],
    ],
    'anatolia-3': [
      ['breakfast-serve', 'tidy', 70],
      ['breakfast-serve', 'keep', 60],
      ['terrace-look', 'idle', 22],
    ],
    'anatolia-4': [
      ['wheel', 'play', 150], // at his wheel, both hands in the clay
      ['potter', 'keep', 34],
    ],
    'anatolia-5': [
      ['doves', 'idle', 70],
      ['doves', 'sweep', 50],
      ['vines', 'water', 40],
    ],
    'anatolia-fadime': [
      ['oven', 'cook', 90],
      ['breakfast-seat', 'sit', 60],
    ],
    'anatolia-ela': [
      ['rail', 'draw', 110],
      ['door-sofa', 'draw', 70],
      ['watch-1', 'watch', 34],
    ],
    'anatolia-bora': [
      ['bowl-sofa', 'calm', 110], // his morning tea
      ['watch-5', 'watch', 40],
      ['bowl-sofa', 'doze', 40],
      ['lamp-sofa', 'sit', 40],
    ],
    'anatolia-marta': [
      ['watch-3', 'watch', 80],
      ['bowl-sofa-2', 'eatsit', 70],
      ['pots-look', 'peer', 26],
    ],
    'anatolia-nia': [
      ['rug', 'floor', 110],
      ['watch-1', 'cheer', 50],
      ['stand-look', 'peer', 20],
    ],
    'anatolia-piet': [
      ['watch-5', 'watch', 70],
      ['bowl-sofa-3', 'eatsit', 80],
      ['rug-2', 'floor', 60],
    ],
  },
  chats: [
    ['anatolia-3', 'anatolia-fadime', 'terrace-look', 34],
    ['anatolia-2', 'anatolia-ela', 'view', 30],
    ['anatolia-nia', 'anatolia-piet', 'stand-look', 30],
  ],
  duelists: ['anatolia-1', 'anatolia-2', 'anatolia-3'],
  every: 2, // half the time the bowl is free for you
  tight: true, // tables, jars and sofas: they go round them
  kids: ['anatolia-1'],
  pace: {
    'anatolia-1': [1.2, 2.6],
    'anatolia-5': [0.7, 1.0],
    'anatolia-fadime': [0.65, 0.95],
    'anatolia-bora': [0.95, 1.5],
  },
  words: {
    'anatolia-marta': [['Eleven valleys. Five to go.'], ['My shoes are full of sand.']],
    'anatolia-nia': [['Day two without a phone!'], ['Who wins? I like the red one.']],
    'anatolia-piet': [
      ['I only look at balloons. From here.'],
      ['Is that rope safe?'],
      ['Third breakfast. No regrets.'],
    ],
    'anatolia-fadime': [['The bread is hot. Take some!'], ['Same oven, sixty years.'], ['You are too thin, dear.']],
    'anatolia-ela': [['Hold still, balloon!'], ['I should be practising.'], ['The blue door is the best one.']],
    'anatolia-bora': [['Four hundred pieces of glass.'], ['Nudge it. It likes that.'], ['Red is the hardest colour.']],
    'anatolia-1': [['Forty-one balloons! Or forty.'], ['You can walk on that rope!']],
    'anatolia-2': [['The rope holds. I tied it.'], ['Up there it is very quiet.']],
    'anatolia-3': [['Sit, sit! There is tea.'], ['Try the fig jam.']],
    'anatolia-4': [['Clay from the red river.'], ['That one is still soft.']],
    'anatolia-5': [['They have names, all of them.'], ['Something lives in my vines.']],
  },
};
