// Who one meets in the mall. Looks in the form of folk/neighbours.js, `rival` as folk/town.js reads it. Plain data, runs in node.
//
//   LOCALS   the five to battle, easiest first      HERO   the best of the city: comes from the dig to the bowl when three of them are beaten
//   FOLK     how they spend the afternoon, with four more who are only here (place.folk)
const SKIN = { light: '#f3cba8', sand: '#ecbd94', warm: '#dea87c', brown: '#cd9468', deep: '#b87c54' },
  shoe = (main) => ({ id: 'ankleshoe', colors: { main } }),
  /** a Lil Ripper: id, name, 'core crown weight tip', colours, pattern, sticker */
  rip = (id, name, parts, [a, b, c], pattern, sticker, bond = 0) => {
    const [core, crown, weight, tip] = parts.split(' ');
    return { id: 'folk-' + id, name, core, crown, weight, tip, paint: { a, b, c, pattern, sticker }, bond, wins: 0, losses: 0 }; // prettier-ignore
  };
/** two braids that hang in front of the shoulders, a red tie on each */
const braids = (b, c, tie) => {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) b.ball(0.024 - i * 0.002, c, [s * (0.1 + 0.012 * Math.sin(i)), 0.035 - i * 0.034, -0.012 + i * 0.008], { n: 12, s: [1, 1.05, 0.9] }); // prettier-ignore
    b.ring(0.014, 0.007, tie, [s * 0.106, -0.13, 0.028], { rot: [1.5, 0, 0], n: 14 });
    b.ball(0.016, c, [s * 0.106, -0.15, 0.03], { n: 10, s: [0.9, 1.5, 0.9] });
  }
};
/** a scarf: once round the neck, one end in front, one behind, two stripes */
const scarf = (b, c, stripe) => {
  b.rope([[0.08, 0.16, 0.05], [0.02, 0.15, 0.1], [-0.07, 0.165, 0.06], [-0.075, 0.195, -0.03], [0, 0.205, -0.07], [0.075, 0.195, -0.03]], 0.03, c, { closed: true, n: 48, m: 9 }); // prettier-ignore
  b.rope(
    [
      [0.05, 0.15, 0.1],
      [0.062, 0.08, 0.128],
      [0.066, -0.03, 0.13],
    ],
    0.027,
    c,
    { n: 18, m: 8 },
  );
  for (const y of [0.03, -0.005]) b.ring(0.024, 0.0085, stripe, [0.065, y, 0.13], { rot: [1.5, 0, 0], n: 16 });
};
/** the winter coat, too warm in here: thrown over one shoulder */
const coat = (b, c, dark, lining) => {
  const half = (z, k) => {
      const P = [],
        I = [],
        N = 5,
        M = 4;
      for (let j = 0; j <= N; j++)
        for (let i = 0; i <= M; i++) {
          const v = j / N,
            u = i / M - 0.5;
          P.push([0.115 + u * (0.1 + v * 0.07), 0.2 - v * 0.42 - 0.02 * Math.cos(u * 3), z * (0.03 + 0.1 * Math.min(1, v * 3) + 0.018 * Math.cos(u * 9 + k))]); // prettier-ignore
        }
      for (let j = 0; j < N; j++)
        for (let i = 0; i < M; i++) {
          const a = j * (M + 1) + i,
            q = z > 0 ? [a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2] : [a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1]; // prettier-ignore
          I.push(...q);
        }
      return [P, I];
    },
    flip = ([P, I]) => [P.map(([x, y, z]) => [x, y, z * 0.95]), I.map((_, i) => I[i - (i % 3) + (2 - (i % 3))])];
  b.sheet(...half(1, 0), c), b.sheet(...flip(half(1, 0)), lining);
  b.sheet(...half(-1, 1), dark), b.sheet(...flip(half(-1, 1)), lining);
  b.rope(
    [
      [0.06, 0.205, 0.03],
      [0.115, 0.215, 0],
      [0.17, 0.195, -0.03],
    ],
    0.024,
    dark,
    { n: 12, m: 8 },
  );
};
/** a hat with a wide brim, for digging in the sun. Sand on it */
const brim = (b, main, band) => {
  b.lathe([[0.17, 0.118], [0.176, 0.124], [0.115, 0.142], [0.11, 0.19], [0.088, 0.228], [0.0001, 0.232]], main, [0, 0, -0.004], { smooth: true, n: 32 }); // prettier-ignore
  b.lathe(
    [
      [0.0001, 0.132],
      [0.115, 0.134],
      [0.172, 0.114],
    ],
    '#a8815c',
    [0, 0, -0.004],
    { smooth: true, n: 32 },
  );
  b.cyl(0.1185, 0.1165, 0.022, band, [0, 0.156, -0.004], { n: 32, open: true });
};
export const LOCALS = [
  {
    // nine years old, one red mitten. The other one hangs on the board by the door
    id: 'orem-1',
    name: 'Junie',
    hand: 'left',
    moves: 'eager',
    spot: 'slide-foot',
    rival: { cord: 'string', skill: 0.12, style: 'rusher', shout: 'p07', ripper: rip('orem-1', 'Mitten', 'cat saw washer flat', ['#e84a4a', '#fff1d6', '#8fd0ee'], 'dots', 'star'), says: { hi: ['You! Play me!', 'I came down the slide!'], won: ['Yes! Yes! Again!'], lost: ['Whoa. Teach me that!'] } }, // prettier-ignore
    look: {
      face: { shape: 'round', cheeks: 0.9, chub: 0.35, rest: 'grin', eyes: 'round', eyeSize: 1, gap: 1.05, brows: 'soft', browSize: 0.85, nose: 'child', mouth: 'wide', lashes: 0.6, blush: 0.6, brow: '#a5603a', freckles: 1 }, // prettier-ignore
      hair: { style: 'chop', color: '#c4683a', color2: '#e8935a' },
      body: { skin: SKIN.light, height: 1.33, weight: 0.1, shoulders: -0.2, age: 9, limbs: { leg: 0.95, arm: 0.96, hand: 0.95 } }, // prettier-ignore
      wear: {
        hat: null,
        top: { id: 'sweat', colors: { main: '#8fd0ee', trim: '#fff1d6' }, print: 'none' },
        bottom: { id: 'taper', colors: { main: '#5a4a8f', seam: '#473a75' } },
        shoes: { id: 'boot', colors: { main: '#e84a4a', sole: '#fff1d6' } },
        extra: [],
      },
    },
    wears: ({ head }) => braids(head, '#c4683a', '#e84a4a'),
  },
  {
    // the voice of the food court. The recipe of the sauce is his grandmother's, and stays hers
    id: 'orem-2',
    name: 'Sione',
    hand: 'right',
    moves: 'steady',
    spot: 'fries-front',
    rival: { cord: 'chain', skill: 0.19, style: 'waiter', shout: 'p06', ripper: rip('orem-2', 'Big Tray', 'bulldog ring brick wheel', ['#d8483f', '#ffd56b', '#fff1d6'], 'halves', 'bolt'), says: { hi: ['Hungry, or brave?', 'Five minutes. Let us go!'], won: ['Fries on me, friend.'], lost: ['Ha! What a hit!'] } }, // prettier-ignore
    look: {
      face: { shape: 'square', cheeks: 0.9, chub: 0.7, jowl: 0.3, rest: 'grin', eyes: 'crescent', eyeSize: 0.95, brows: 'thick', browSize: 1, nose: 'broad', noseSize: 0.6, mouth: 'wide', lashes: 0.4, blush: 0.5, brow: '#1f171c', beard: { style: 'short', color: '#241a20', amount: 0.55 } }, // prettier-ignore
      hair: { style: 'tot', color: '#241a20', color2: '#54414a' },
      body: { skin: SKIN.deep, height: 1.87, weight: 1.7, shoulders: 1.0, neck: 0.4, age: 33 },
      wear: {
        hat: null,
        top: { id: 'checkshirt', colors: { main: '#fff1d6', pale: '#fff6e8', cream: '#fffaf0', apron: '#d8483f', trim: '#ffd56b' } }, // prettier-ignore
        bottom: { id: 'slacks', colors: { main: '#3a3a5f' } },
        shoes: shoe('#fff4e4'),
        extra: [],
      },
    },
  },
  {
    // eight rounds through the mall every day, whatever the snow does outside
    id: 'orem-3',
    name: 'Dot',
    hand: 'right',
    moves: 'eager',
    spot: 'warm-up',
    rival: { cord: 'zip', skill: 0.27, style: 'rusher', shout: 'p09', ripper: rip('orem-3', 'Lap Eight', 'gull wing feather cone', ['#e8649a', '#fff1d6', '#2f9d8f'], 'rays', 'heart'), says: { hi: ['Keep up, dear!', 'Six laps done. Two to go.'], won: ['It is all in the knees.'], lost: ['Oh, you are quick!'] } }, // prettier-ignore
    look: {
      face: { shape: 'heart', cheeks: 0.5, jowl: 0.4, rest: 'warm', eyes: 'gentle', eyeSize: 0.98, lashes: 0.8, brows: 'thin', browSize: 0.8, nose: 'button', noseSize: 0.4, mouth: 'plain', blush: 0.6, creases: 0.45, brow: '#b8aab0', glasses: { shape: 'round', color: '#2f9d8f' } }, // prettier-ignore
      hair: { style: 'cloud', color: '#ece4ea', color2: '#ffffff' },
      body: { skin: SKIN.light, height: 1.56, weight: -0.5, shoulders: -0.2, age: 76, head: 1.03 },
      wear: {
        hat: null,
        top: { id: 'wind', colors: { main: '#e8649a', band: '#fff1d6', rib: '#c94a80', zip: '#fff1d6', lapel: '#fff1d6', tee: '#fff1d6', collar: '#c94a80' } }, // prettier-ignore
        bottom: { id: 'track', colors: { main: '#e8649a', stripe: '#fff1d6', seam: '#c94a80' } },
        shoes: { id: 'runner' },
        extra: ['hipbag'],
      },
    },
  },
  {
    // studies rocks at the university, and climbs them. In winter she climbs here
    id: 'orem-4',
    name: 'Asha',
    hand: 'right',
    moves: 'careful',
    spot: 'climb-look',
    rival: { cord: 'crank', skill: 0.3, style: 'mirror', shout: 'p03', ripper: rip('orem-4', 'Chalk', 'colibri hook feather wheel', ['#f2a63f', '#2f55c8', '#fff1d6'], 'checks', 'eye', 20), says: { hi: ['Sandstone holds. Do you?', 'One hold at a time.'], won: ['Read the wall first.'], lost: ['Nice line! Again?'] } }, // prettier-ignore
    look: {
      face: { shape: 'oval', cheeks: 0.3, rest: 'easy', eyes: 'almond', eyeSize: 1.02, brows: 'thick', browSize: 0.95, nose: 'straight', noseSize: 0.4, mouth: 'full', lashes: 0.9, blush: 0.42, brow: '#1f1620' }, // prettier-ignore
      hair: { style: 'braid', color: '#231820', color2: '#4d3a48', tie: '#f2a63f' },
      body: { skin: SKIN.brown, height: 1.69, weight: -0.2, shoulders: 0.4, age: 21 },
      wear: {
        hat: { id: 'woolly', colors: { main: '#f2a63f', cuff: '#fff1d6' } },
        top: { id: 'shell', colors: { main: '#2f55c8', trim: '#ffd56b', zip: '#fff1d6' } },
        bottom: { id: 'worker', colors: { main: '#8a6a52', seam: '#6f543f' } },
        shoes: { id: 'boot' },
        extra: [],
      },
    },
  },
  {
    // sews quilts in the armchair by the bowl. Every pattern has a name, and somebody it is for
    id: 'orem-5',
    name: 'Walt',
    hand: 'left',
    moves: 'steady',
    spot: 'bowl-1',
    rival: { cord: 'string', skill: 0.42, style: 'waiter', shout: 'p06', ripper: rip('orem-5', 'Nine Patch', 'octopus trio gyro wheel', ['#2f6f8f', '#e8765a', '#fff1d6'], 'checks', 'star', 40), says: { hi: ['Let me finish this seam.', 'Small stitches. No rush.'], won: ['Patience, and good thread.'], lost: ['Well! That goes in a quilt.'] } }, // prettier-ignore
    look: {
      face: { shape: 'long', cheeks: 0.3, jowl: 0.4, rest: 'kind', eyes: 'gentle', eyeSize: 0.95, brows: 'thick', browSize: 1.05, browY: 0.1, nose: 'long', noseSize: 0.6, mouth: 'plain', lashes: 0.2, blush: 0.44, creases: 0.45, brow: '#8f8790', beard: { style: 'full', color: '#cfc6c8', amount: 0.8 }, glasses: { shape: 'square', color: '#5a4a6a' } }, // prettier-ignore
      hair: { style: 'comb', color: '#b9b0b4', color2: '#ece6e8' },
      body: { skin: SKIN.sand, height: 1.82, weight: 0.4, shoulders: 0.3, age: 63 },
      wear: {
        hat: null,
        top: { id: 'cardigan', colors: { main: '#2f6f8f', blouse: '#fff1dc', trim: '#e8765a' } },
        bottom: { id: 'cords', colors: { main: '#8a5a44' } },
        shoes: shoe('#5a3a34'),
        extra: [],
      },
    },
  },
];
/** digs for dinosaurs all summer, and has brought one along for the winter */
export const HERO = {
  id: 'orem-hero',
  name: 'Wren',
  hand: 'right',
  moves: 'loose',
  spot: 'hero',
  rival: { cord: 'crank', skill: 0.53, style: 'leaper', shout: 'p10', ripper: rip('orem-hero', 'Old Claw', 'raptor hook gyro wheel', ['#c9743a', '#2f8f73', '#ffe6b0'], 'rays', 'bolt', 90), says: { hi: ['You woke her! She leaps.', 'No waiting. She leaps!'], won: ['Still the fastest here!'], lost: ['Now that is a find!'] } }, // prettier-ignore
  look: {
    face: { shape: 'round', cheeks: 0.5, rest: 'grin', eyes: 'round', eyeSize: 1, brows: 'thick', browSize: 0.9, nose: 'soft', noseSize: 0.4, mouth: 'wide', lashes: 0.9, blush: 0.5, brow: '#2a1c1c' }, // prettier-ignore
    hair: { style: 'cloud', color: '#3a2624', color2: '#7a4a38' },
    body: { skin: SKIN.deep, height: 1.72, weight: 0.3, shoulders: 0.4, age: 25 },
    wear: {
      hat: null,
      top: { id: 'chore', colors: { main: '#6f8f5a', trim: '#5a7548', button: '#ffe6b0' } },
      bottom: { id: 'cargo', colors: { main: '#d9b98a', pocket: '#c9a676', seam: '#b8946a' } },
      shoes: { id: 'boot' },
      extra: ['sling'],
    },
  },
  wears: ({ head }) => brim(head, '#e0bd8a', '#e8765a'),
};
/** who else is about: they talk, and cheer */
export const OTHERS = [
  {
    // Junie's brother. Knows every dinosaur by name, and is one today
    id: 'orem-theo',
    name: 'Theo',
    hand: 'right',
    moves: 'eager',
    rival: { cord: 'string', skill: 0.07, style: 'dancer', shout: 'p07', ripper: rip('orem-theo', 'Stompy', 'crab trio washer marble', ['#6fae5a', '#ffd56b', '#fff1d6'], 'dots', 'eye'), says: { hi: ['Rawr! That is hello.', 'Junie lets me first!'], won: ['Rawr! I won!'], lost: ['Rawr. Again?'] } }, // prettier-ignore
    look: {
      face: { shape: 'round', cheeks: 1, chub: 0.45, long: -0.04, rest: 'smile', eyes: 'round', eyeSize: 1.02, gap: 1.06, brows: 'soft', browSize: 0.8, nose: 'child', mouth: 'small', lashes: 0.6, blush: 0.62, brow: '#a5603a', freckles: 1 }, // prettier-ignore
      hair: { style: 'mop', color: '#b85f34', color2: '#e08a52' },
      body: { skin: SKIN.light, height: 1.14, weight: 0.25, shoulders: -0.3, age: 6, limbs: { leg: 0.92, arm: 0.95, hand: 0.95 } }, // prettier-ignore
      wear: {
        hat: null,
        top: { id: 'hoodie', colors: { main: '#6fae5a', trim: '#ffd56b', cord: '#ffd56b' }, print: 'none' },
        bottom: { id: 'taper', colors: { main: '#6fae5a', seam: '#579048' } },
        shoes: shoe('#ffb347'),
        extra: [],
      },
    },
  },
  {
    // first job. Has twisted four thousand pretzels, and counted them
    id: 'orem-milo',
    name: 'Milo',
    hand: 'right',
    moves: 'loose',
    rival: { cord: 'string', skill: 0.15, style: 'dancer', shout: 'p11', ripper: rip('orem-milo', 'Salty', 'puffer ring cog rubber', ['#c9743a', '#fff1d6', '#3f4bd1'], 'swirl', 'heart'), says: { hi: ['Quick, no queue!', 'Hands are clean. Go!'], won: ['Twisted!'], lost: ['Ah, back to the dough.'] } }, // prettier-ignore
    look: {
      face: { shape: 'long', cheeks: 0.2, rest: 'easy', eyes: 'natural', eyeSize: 1, brows: 'soft', browSize: 1.05, nose: 'button', noseSize: 0.3, mouth: 'wide', lashes: 0.6, blush: 0.5, brow: '#241a24' }, // prettier-ignore
      hair: { style: 'gust', color: '#2a2030', color2: '#5a4a68' },
      body: { skin: SKIN.sand, height: 1.76, weight: -0.7, shoulders: 0.1, age: 17 },
      wear: {
        hat: { id: 'cap', colors: { main: '#c2502f', brim: '#a84022', logo: '#c2502f', wave: '#c2502f', button: '#ffd56b', seam: '#a84022' } }, // prettier-ignore
        top: { id: 'checkshirt', colors: { main: '#ffd56b', pale: '#ffe6a0', cream: '#fff6e0', apron: '#c2502f', trim: '#f2b84a' } }, // prettier-ignore
        bottom: { id: 'jeans', colors: { main: '#3f5f9f' } },
        shoes: shoe('#fff4e4'),
        extra: [],
      },
    },
  },
  {
    // the cocoa cart. Three marshmallows, always
    id: 'orem-ama',
    name: 'Ama',
    hand: 'right',
    moves: 'flowing',
    look: {
      face: { shape: 'soft', cheeks: 0.8, chub: 0.5, rest: 'warm', eyes: 'bean', eyeSize: 1, brows: 'arch', nose: 'broad', noseSize: 0.4, mouth: 'full', lashes: 0.9, blush: 0.5, brow: '#231820', creases: 0.15 }, // prettier-ignore
      hair: { style: 'cloud', color: '#2c1f26', color2: '#5a4048' },
      body: { skin: SKIN.deep, height: 1.64, weight: 1.0, shoulders: 0.2, age: 47 },
      wear: {
        hat: { id: 'kerchief', colors: { main: '#ffd56b', dot: '#e8447a' } },
        top: { id: 'blouse', colors: { main: '#e8447a', dot: '#ffd56b', apron: '#fff1dc', pin: '#2f9d8f', trim: '#e8447a' } }, // prettier-ignore
        bottom: { id: 'apronskirt', colors: { main: '#5a4a8f', apron: '#fff1dc', pin: '#2f9d8f' } },
        shoes: shoe('#6d3a4a'),
        extra: [],
      },
    },
  },
  {
    // came for one thing, two hours ago. Junie and Theo know why
    id: 'orem-elena',
    name: 'Elena',
    hand: 'right',
    moves: 'flowing',
    look: {
      face: { shape: 'oval', cheeks: 0.4, rest: 'smile', eyes: 'natural', eyeSize: 1, brows: 'soft', nose: 'soft', noseSize: 0.3, mouth: 'plain', lashes: 0.8, blush: 0.5, brow: '#8a4a30', freckles: 1 }, // prettier-ignore
      hair: { style: 'lob', color: '#b0603a', color2: '#d98a5a' },
      body: { skin: SKIN.light, height: 1.71, weight: 0.3, shoulders: 0.1, age: 38 },
      wear: {
        hat: null,
        top: { id: 'rollneck', colors: { main: '#fff1dc', trim: '#ecd9b8' } },
        bottom: { id: 'jeans', colors: { main: '#4a6aa8' } },
        shoes: { id: 'boot' },
        extra: [],
      },
    },
    wears: ({ chest }) => (coat(chest, '#e0a83a', '#c98f2a', '#fff1dc'), scarf(chest, '#2f9d8f', '#fff1dc')),
  },
  {
    // guards six bags that are not his
    id: 'orem-marcos',
    name: 'Marcos',
    hand: 'right',
    moves: 'steady',
    look: {
      face: {
        shape: 'square',
        cheeks: 0.5,
        chub: 0.3,
        rest: 'easy',
        eyes: 'gentle',
        eyeSize: 0.95,
        brows: 'thick',
        browSize: 1,
        nose: 'broad',
        noseSize: 0.5,
        mouth: 'plain',
        lashes: 0.3,
        blush: 0.45,
        brow: '#2a1c22',
        beard: { style: 'stubble', color: '#2a1c22', amount: 0.6 },
      },
      hair: { style: 'crew', color: '#2a1c22', color2: '#5a4048' },
      body: { skin: SKIN.warm, height: 1.78, weight: 0.8, shoulders: 0.6, age: 42 },
      wear: {
        hat: { id: 'trucker', colors: { main: '#2f6f78', brim: '#1f5058', logo: '#ffd56b' } },
        top: { id: 'pushed', colors: { main: '#d8783f', trim: '#fff1d6' } },
        bottom: { id: 'jeans', colors: { main: '#3f4f7f' } },
        shoes: { id: 'boot' },
        extra: [],
      },
    },
  },
  {
    // four and three quarters. The bison is called Kevin
    id: 'orem-posy',
    name: 'Posy',
    hand: 'left',
    moves: 'eager',
    look: {
      face: {
        shape: 'round',
        cheeks: 1,
        chub: 0.5,
        long: -0.05,
        rest: 'grin',
        eyes: 'round',
        eyeSize: 1.02,
        gap: 1.06,
        brows: 'soft',
        browSize: 0.8,
        nose: 'child',
        mouth: 'wide',
        lashes: 0.8,
        blush: 0.62,
        brow: '#241820',
      },
      hair: { style: 'bob', color: '#241820', color2: '#4d3a48' },
      body: {
        skin: SKIN.warm,
        height: 1.06,
        weight: 0.2,
        shoulders: -0.3,
        age: 5,
        limbs: { leg: 0.9, arm: 0.94, hand: 0.95 },
      },
      wear: {
        hat: { id: 'woolly', colors: { main: '#ffd56b', cuff: '#e8447a' } },
        top: { id: 'hoodie', colors: { main: '#e8447a', trim: '#fff1d6', cord: '#fff1d6' }, print: 'none' },
        bottom: { id: 'taper', colors: { main: '#3f8f8a', seam: '#2f7570' } },
        shoes: { id: 'boot', colors: { main: '#ffd56b', sole: '#fff1d6' } },
        extra: [],
      },
    },
  },
  {
    // has the coins for the bison. Many coins
    id: 'orem-ines',
    name: 'Ines',
    hand: 'right',
    moves: 'careful',
    look: {
      face: {
        shape: 'soft',
        cheeks: 0.6,
        jowl: 0.4,
        rest: 'warm',
        eyes: 'gentle',
        eyeSize: 0.96,
        brows: 'thin',
        browSize: 0.85,
        nose: 'soft',
        noseSize: 0.5,
        mouth: 'plain',
        lashes: 0.6,
        blush: 0.5,
        creases: 0.45,
        brow: '#6a5a68',
        glasses: { shape: 'round', color: '#8a3f5a' },
      },
      hair: { style: 'lowbun', color: '#a89aa8', color2: '#e0d6de' },
      body: { skin: SKIN.warm, height: 1.55, weight: 0.6, shoulders: 0, age: 71 },
      wear: {
        hat: null,
        top: { id: 'breton', colors: { main: '#fff1dc', stripe: '#3f4f9f' } },
        bottom: { id: 'longskirt', colors: { main: '#8a3f5a' } },
        shoes: shoe('#4a3a5f'),
        extra: ['sling'],
      },
    },
  },
  {
    // keeps the floor shining. Knows where every mitten was found
    id: 'orem-gus',
    name: 'Gus',
    hand: 'right',
    moves: 'steady',
    look: {
      face: {
        shape: 'long',
        cheeks: 0.2,
        rest: 'kind',
        eyes: 'bean',
        eyeSize: 0.95,
        brows: 'thick',
        browSize: 1,
        nose: 'long',
        noseSize: 0.5,
        mouth: 'wide',
        lashes: 0.2,
        blush: 0.4,
        creases: 0.3,
        brow: '#4a3f48',
        beard: { style: 'goatee', color: '#7a6c74', amount: 0.7 },
      },
      hair: { style: 'none', color: '#4a3f48', color2: '#7a6c74' },
      body: { skin: SKIN.deep, height: 1.9, weight: -0.3, shoulders: 0.5, age: 55 },
      wear: {
        hat: { id: 'flatcap', colors: { main: '#c94a3a' } },
        top: { id: 'chore', colors: { main: '#3f5fa8', trim: '#2f4a88', button: '#ffd56b' } },
        bottom: { id: 'worker', colors: { main: '#3f5fa8', seam: '#2f4a88' } },
        shoes: { id: 'boot' },
        extra: [],
      },
    },
  },
  {
    // two friends with one bag of sweets, and no plan
    id: 'orem-jae',
    name: 'Jae',
    hand: 'right',
    moves: 'loose',
    look: {
      face: {
        shape: 'oval',
        cheeks: 0.3,
        rest: 'easy',
        eyes: 'almond',
        eyeSize: 1,
        brows: 'soft',
        browSize: 1,
        nose: 'button',
        noseSize: 0.3,
        mouth: 'plain',
        lashes: 0.5,
        blush: 0.5,
        brow: '#241a24',
      },
      hair: { style: 'curtain', color: '#2a2030', color2: '#5f8fd0' },
      body: { skin: SKIN.sand, height: 1.72, weight: -0.5, shoulders: 0.1, age: 16 },
      wear: {
        hat: null,
        top: { id: 'bomber', colors: { main: '#ffc24a', trim: '#2f2a55' } },
        bottom: { id: 'barrel', colors: { main: '#2f2a55' } },
        shoes: { id: 'fat' },
        extra: [],
      },
    },
  },
  {
    id: 'orem-lena',
    name: 'Lena',
    hand: 'left',
    moves: 'dancer',
    look: {
      face: {
        shape: 'heart',
        cheeks: 0.6,
        rest: 'smile',
        eyes: 'round',
        eyeSize: 1,
        brows: 'arch',
        nose: 'soft',
        noseSize: 0.35,
        mouth: 'full',
        lashes: 0.9,
        blush: 0.55,
        brow: '#2c1c22',
      },
      hair: { style: 'braid', color: '#3a2228', color2: '#6a3a40', tie: '#8fe3cf' },
      body: { skin: SKIN.deep, height: 1.63, weight: 0.4, shoulders: 0, age: 16 },
      wear: {
        hat: { id: 'woolly', colors: { main: '#8fe3cf', cuff: '#fff1d6' } },
        top: { id: 'short', colors: { main: '#8a5fc0', trim: '#fff1d6' } },
        bottom: { id: 'checkskirt', colors: { main: '#e8447a', check: '#fff1d6' } },
        shoes: shoe('#fff4e4'),
        extra: ['stocking'],
      },
    },
  },
  {
    // has an exam on Monday, and a slice of pizza now
    id: 'orem-kai',
    name: 'Kai',
    hand: 'right',
    moves: 'steady',
    look: {
      face: {
        shape: 'square',
        cheeks: 0.7,
        chub: 0.5,
        rest: 'smile',
        eyes: 'natural',
        eyeSize: 1,
        brows: 'thick',
        browSize: 0.95,
        nose: 'broad',
        noseSize: 0.4,
        mouth: 'wide',
        lashes: 0.6,
        blush: 0.5,
        brow: '#1f171c',
        glasses: { shape: 'square', color: '#e8447a' },
      },
      hair: { style: 'bun', color: '#241a20', color2: '#54414a' },
      body: { skin: SKIN.brown, height: 1.74, weight: 1.0, shoulders: 0.6, age: 20 },
      wear: {
        hat: null,
        top: { id: 'rugby', colors: { main: '#2f8f73', stripe: '#fff1d6' } },
        bottom: { id: 'cargo', colors: { main: '#8a6a52' } },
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
    'orem-1': [
      ['watch-4', 'cheer', 40, { run: 1 }],
      ['slide-foot', 'practise', 90],
      ['pretzel-queue', 'peer', 24, { run: 1 }],
    ],
    'orem-2': [
      ['fries-front', 'tidy', 70],
      ['fries-front', 'keep', 80],
      ['window-row', 'tidy', 30],
    ],
    'orem-3': [
      ['warm-up', 'stretch', 60],
      ['stream-look', 'idle', 12],
      ['tops-look', 'peer', 12],
      ['warm-up', 'groove', 40],
      ['window-row', 'idle', 12],
    ],
    'orem-4': [
      ['climb-look', 'watch', 80],
      ['climb-look', 'stretch', 50],
      ['violins-look', 'peer', 26],
    ],
    'orem-5': [
      ['bowl-1', 'read', 170],
      ['bowl-1', 'calm', 40],
    ],
    'orem-theo': [
      ['watch-3', 'cheer', 60],
      ['bones-look', 'peer', 50, { run: 1 }],
      ['ball-look', 'peer', 26, { run: 1 }],
    ],
    'orem-milo': [
      ['pretzel-seller', 'keep', 120],
      ['pretzel-seller', 'tidy', 50],
    ],
    'orem-ama': [
      ['cocoa-seller', 'keep', 120],
      ['cocoa-seller', 'tidy', 40],
    ],
    'orem-marcos': [
      ['bowl-3', 'sit', 160],
      ['bowl-3', 'doze', 50],
    ],
    'orem-posy': [['ride', 'sit', 200]],
    'orem-ines': [
      ['ride-look', 'watch', 200],
      ['bench-2a', 'sit', 40],
    ],
    'orem-gus': [
      ['west-b', 'sweep', 60],
      ['tops-look', 'sweep', 40],
      ['doors-idle', 'sweep', 40],
      ['stream-look', 'lean', 20],
    ],
    'orem-jae': [
      ['west-a', 'idle', 30],
      ['sweets-look', 'peer', 24],
      ['bridge-look', 'lean', 30],
      ['watch-1', 'cheer', 40],
    ],
    'orem-lena': [
      ['sweets-look', 'peer', 26],
      ['west-a', 'groove', 34],
      ['watch-1', 'cheer', 40],
      ['bench-4a', 'sit', 30],
    ],
    'orem-kai': [
      ['food-4a', 'eatsit', 90],
      ['food-4a', 'draw', 120],
    ],
    'orem-elena': [
      ['cocoa-queue', 'slurp', 40],
      ['books-look', 'peer', 40],
      ['bench-1a', 'sit', 50],
      ['food-6a', 'eatsit', 60],
    ],
  },
  chats: [
    ['orem-jae', 'orem-lena', 'west-a', 34],
    ['orem-ines', 'orem-marcos', 'ride-look', 24],
    ['orem-elena', 'orem-ama', 'cocoa-queue', 30],
    ['orem-3', 'orem-4', 'climb-look', 28],
  ],
  duelists: ['orem-1', 'orem-theo', 'orem-milo', 'orem-2'],
  every: 2, // half the time the bowl is free for you
  tight: true, // tubs, tables and carts: they go round them
  kids: ['orem-1', 'orem-theo', 'orem-posy'],
  pace: { 'orem-1': [1.2, 2.6], 'orem-3': [1.35, 1.9], 'orem-5': [0.8, 1.2], 'orem-theo': [1.0, 2.3] },
  skip: [],
  front: { cafe: [-0.75, 0] },
  words: {
    'orem-1': [['One mitten is plenty.'], ['The slide is faster in socks!']],
    'orem-2': [['Fry sauce goes on everything.'], ['Sit by the window. Trust me.']],
    'orem-3': [['Lap six. Out of the way!'], ['Cocoa after lap eight.']],
    'orem-4': [['That red hold is the hard one.'], ['The mountain is out today!']],
    'orem-5': [['This one is for my sister.'], ['Nine patches, one mistake.']],
    'orem-theo': [['Rawr!'], ['She has forty-one teeth.'], ['Something hums in the log.']],
    'orem-milo': [['Salt or sugar?'], ['Somebody keeps spilling sugar.'], ['Follow it, I dare you.']],
    'orem-ama': [['Three marshmallows. Always.'], ['Warm your hands first.']],
    'orem-marcos': [['Six bags. None are mine.'], ['Best chair in the valley.']],
    'orem-posy': [['His name is Kevin!'], ['Giddy up, Kevin!']],
    'orem-ines': [['One more ride. Then one more.']],
    'orem-gus': [['Mind the wet bit.'], ['Nineteen mittens this week.']],
    'orem-jae': [['Sour or sweet?'], ['We are only looking.']],
    'orem-lena': [['I saw a fish wave back!'], ['Hold my scarf?']],
    'orem-kai': [['Exam on Monday. Pizza now.']],
    'orem-elena': [['I came for one thing.'], ['It was warmer in the car.']],
  },
};
