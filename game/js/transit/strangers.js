// Who may have picked up your ball: five travellers. Kind, curious, and not thieves: it went round and nobody took it. Plain data.
// look: as in cast/, in the townsfolk's clothes (body/town.js). stats, sig: how they play. seen: about the ball in their hand, if you two knew each other, and if you hardly did.
// stake: about the one you hold up. won, lost, even, walk: how it ended for you
/* a person as the files in cast/ describe them, but they are nobody you can play as. x: what is theirs alone */
const who = (id, name, stand, stats, sig, look, lines) => ({
  id: 'x_' + id,
  name,
  stand,
  stats,
  sig,
  look,
  lines,
  moves: 'springy',
  colour: '#f0569a',
});
const look = (face, hair, body, wear) => ({
  face,
  hair,
  body,
  wear: { hat: null, extra: [], shoes: { id: 'ankleshoe' }, ...wear },
});
export const STRANGERS = [
  {
    name: 'Ines',
    look: look(
      {
        shape: 'oval',
        rest: 'warm',
        eyes: 'almond',
        brows: 'thick',
        nose: 'soft',
        mouth: 'full',
        lashes: 1,
        glasses: { shape: 'round', color: '#d4ac47' },
      },
      { style: 'braid', color: '#1e1918', color2: '#4a342a', tie: '#e2413a' },
      { skin: '#a8704a', height: 1.68, weight: 0, age: 34 },
      {
        top: { id: 'buttoned', colors: { main: '#ffc928' } },
        bottom: { id: 'slacks', colors: { main: '#2f456e' } },
        shoes: { id: 'ankleshoe', colors: { main: '#355c42' } },
      },
    ),
    stats: { arm: 5, aim: 8, hands: 7, speed: 5, jump: 5 },
    sig: 'freeze',

    hello: 'I am four hours early. I am always four hours early. You meet people that way. You meet balls.',
    seen: [
      'This one has been somebody’s. It leans a little when you walk past, look. Like it knows the shoes.',
      'It went round eleven times. I counted. Nobody put out a hand, so I did.',
    ],
    stake: 'Yes. That one looks at you before you look at it.',
    lines: {
      call: [
        'Let me show you what I found out while I was waiting.',
        'I have had time to think about this one.',
        'I measured it. With my feet.',
      ],
      made: ['Oh! It listens.', 'You taught it that, didn’t you?', 'Four hours well spent.'],
      miss: [
        'It wanted to go to you. Did you see?',
        'No. That was my wrist, not the ball.',
        'I had that one an hour ago.',
      ],
      you: [
        'Lovely. Do people come and watch you?',
        'You two have done that before.',
        'I should have come five hours early.',
      ],
      youmiss: [
        'Take your time. I have plenty.',
        'It was nearly rude, how close that was.',
        'Your ball is not cross. I looked.',
      ],
    },
    won: 'Then it goes home. I only wanted somebody to put out a hand.',
    lost: 'I will tell them both about you. Four hours is long enough for all of it.',
    even: 'Then nobody has to be sad for long. That is quite rare in an airport.',
    walk: 'That is all right. I will be careful with it. I am careful with everything, it is why I am early.',
  },
  {
    name: 'Tomasz',
    look: look(
      {
        shape: 'long',
        rest: 'easy',
        eyes: 'gentle',
        brows: 'soft',
        nose: 'long',
        mouth: 'plain',
        freckles: 1,
        brow: '#a8683a',
      },
      { style: 'crew', color: '#b5793c', color2: '#d99a5c' },
      { skin: '#f6cdb0', height: 1.84, weight: 0.1, shoulders: 0.6, age: 41 },
      {
        hat: { id: 'woolly', colors: { main: '#88ab91', cuff: '#6f927a' } },
        top: { id: 'rollneck', colors: { main: '#6f7f4a', trim: '#5d6b4a' } },
        bottom: { id: 'cords', colors: { main: '#8a4f30' } },
      },
    ),
    stats: { arm: 8, aim: 5, hands: 7, speed: 5, jump: 5 },
    sig: 'wall',

    hello: 'I am moving house. My cactus has its own seat. I thought it could use a friend who gets about more.',
    seen: [
      'You can always tell. A ball nobody loved is the same all over. This one has a front.',
      'It was going round between a pram and a box of cheese. It did not look worried. It should have.',
    ],
    stake: 'Ah. No, that is a real one. Look how it sits in your hand.',
    lines: {
      call: [
        'For the cactus.',
        'Slowly. Everything goes better slowly. Except this.',
        'At home there was a wall just like it.',
      ],
      made: ['There. The new flat has a wall too.', 'I felt that in my boxes.', 'It is a very polite ball.'],
      miss: ['I pack better than I throw.', 'Fragile. This side up.', 'That is what the bubble wrap is for.'],
      you: ['I would like that on the wall. Framed.', 'The cactus would clap.', 'Well. I will carry that with me.'],
      youmiss: [
        'It happens. I once posted myself my own keys.',
        'You had the right idea and the wrong wall.',
        'Good arm. Wrong country.',
      ],
    },
    won: 'Good. The cactus does not really play. I was going to feel bad about it.',
    lost: 'There is a window that gets the sun until four. They can have it. The cactus will move up.',
    even: 'Then we both carry what we came with, and nobody has to repack.',
    walk: 'Of course. It gets the window seat. The cactus has had it long enough.',
  },
  {
    name: 'Oluchi',
    look: look(
      { shape: 'heart', rest: 'smile', eyes: 'tall', brows: 'arch', nose: 'broad', mouth: 'full', lashes: 1.2 },
      { style: 'cloud', color: '#1e1918', color2: '#4a3a34' },
      { skin: '#7a4a32', height: 1.7, weight: 0.3, age: 29 },
      {
        hat: { id: 'kerchief', colors: { main: '#e4572e', dot: '#ffd23f' } },
        top: { id: 'breton', colors: { stripe: '#2f456e', trim: '#2f456e' } },
        bottom: { id: 'flares', colors: { main: '#86a6d8' } },
        shoes: { id: 'ankleshoe', colors: { main: '#8c72b8' } },
      },
    ),
    stats: { arm: 6, aim: 6, hands: 6, speed: 6, jump: 6 },
    sig: 'swap',

    hello: 'I read the tags. It is the best book in the building. This one had no tag, so I had to guess.',
    seen: [
      'My guess was: somebody had a hard time leaving it. Am I warm?',
      'My guess was: somebody was in a hurry. Am I warm?',
    ],
    stake: 'That one needs no tag. It says your name all over.',
    lines: {
      call: ['Chapter one.', 'You will like this one. It has a twist.', 'I read about this on somebody’s suitcase.'],
      made: ['And they all lived bouncily.', 'I did not know it would end like that!', 'Turn the page.'],
      miss: ['Hm. A sad chapter.', 'That was only the foreword.', 'The author apologises.'],
      you: ['Oh, that is going in the book.', 'Read me that one again.', 'You skipped straight to the good part.'],
      youmiss: [
        'Do not stop there. Nobody stops there.',
        'The hero always drops it once.',
        'It gets better. I peeked.',
      ],
    },
    won: 'Warm. I knew it. Take it home, that is the only ending I would have written.',
    lost: 'I will write them each a tag. With your name on it, so that everybody knows who they were with first.',
    even: 'An open ending. I pretend to hate those.',
    walk: 'Then I will write it a tag. Your name goes first.',
  },
  {
    name: 'Bea',
    look: look(
      {
        shape: 'soft',
        rest: 'kind',
        eyes: 'gentle',
        eyeSize: 0.9,
        brows: 'thin',
        nose: 'button',
        mouth: 'small',
        jowl: 0.9,
        brow: '#a8a29c',
        glasses: { shape: 'round', color: '#5c341d' },
      },
      { style: 'bun', color: '#c9c4bd', color2: '#f4f0ea' },
      { skin: '#f6d0b2', height: 1.58, weight: 0.4, age: 74 },
      {
        top: { id: 'cardigan', colors: { main: '#c92e3b', trim: '#f09bb7' } },
        bottom: { id: 'longskirt', colors: { main: '#3a3540' } },
        shoes: { id: 'ankleshoe', colors: { main: '#f09bb7' } },
      },
    ),
    stats: { arm: 5, aim: 9, hands: 9, speed: 3, jump: 4 },
    sig: 'anchor',

    hello: 'I collect single gloves. I have forty-one. The idea is that one day I meet the other half.',
    seen: [
      'This is the first thing I have found that is missing a person instead of a glove.',
      'I thought it was a very small glove. Then it bounced.',
    ],
    stake: 'Now that is a pair. You and that one. I have an eye for pairs.',
    lines: {
      call: [
        'Watch the hand. The left one. It is always the left one.',
        'This is for number seventeen, a green mitten.',
        'If this works I will knit something.',
      ],
      made: ['A perfect fit!', 'Somebody hold my gloves.', 'It goes on like a sock.'],
      miss: ['Wrong hand.', 'All thumbs. That is a glove joke.', 'It slipped. I blame wool.'],
      you: ['Look at that. A matching pair.', 'I would lose a glove for that shot.', 'Oh, well held.'],
      youmiss: [
        'Cold fingers? I have forty-one solutions.',
        'You will find the other half of that shot.',
        'Do not be sad. I once dropped a whole coat.',
      ],
    },
    won: 'You came back for it. Do you know how many people come back for a glove? You are the first.',
    lost: 'They will not be single. That is the main thing. They have each other, and forty-one gloves.',
    even: 'I came for one ball and I leave with one ball. That almost never works with gloves.',
    walk: 'I will keep it warm. I have what it takes.',
  },
  {
    name: 'Kaito',
    look: look(
      { shape: 'round', rest: 'easy', eyes: 'almond', brows: 'straight', nose: 'button', mouth: 'small' },
      { style: 'mop', color: '#2d1f18', color2: '#5a4034' },
      { skin: '#ecbd98', height: 1.72, weight: -0.3, age: 23 },
      {
        hat: { id: 'trucker', colors: { main: '#86a6d8' } },
        top: { id: 'pushed', colors: { stripe: '#2e5eb8' } },
        bottom: { id: 'slacks', colors: { main: '#3a3a48' } },
        extra: ['backpack'],
        shoes: { id: 'ankleshoe', colors: { main: '#ffd23f' } },
      },
    ),
    stats: { arm: 6, aim: 5, hands: 5, speed: 8, jump: 6 },
    sig: 'bubble',

    hello: 'I am on my way to see snow. For the first time. I wanted to bring somebody who has not seen it either.',
    seen: [
      'It was cold when I picked it up. It got warm at once. Somebody taught it that.',
      'It was cold when I picked it up. I do not think it has been held much.',
    ],
    stake: 'You should not bet that one. I can see that you know. All right.',
    lines: {
      call: [
        'I practised this one in my head, between two flights.',
        'Softly. Like snow. I think.',
        'It said it could do this. I believe it.',
      ],
      made: ['It is laughing. Can you hear that?', 'Was that how you do it?', 'I am telling the snow about this.'],
      miss: [
        'I fell asleep for a moment. In the middle.',
        'It looked at you, and forgot what it was doing.',
        'Sorry. Sorry, ball.',
      ],
      you: ['I did not know they could do that.', 'Oh. Oh, that was beautiful.', 'It missed you. It just told me.'],
      youmiss: [
        'It is still a nice sound, when it lands.',
        'That is how I skate, I think.',
        'You looked at the ceiling. It is a good ceiling.',
      ],
    },
    won: 'Take it. It was looking at the door the whole time. I will send you both some snow.',
    lost: 'I will hold them up to the window when it starts. Both of them. I promise.',
    even: 'Then we each go on with one. Think of us when it snows.',
    walk: 'We will write. I will hold the pen.',
  },
];

/** somebody who can stand in for one of the kids (Kid.be in game.js) */
export const asPerson = (q) => (q.who ||= who(q.name.toLowerCase(), q.name, 'juno', q.stats, q.sig, q.look, q.lines));

/** the same ball always meets the same person */
export const strangerFor = (d) =>
  STRANGERS[[...String(d.id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % STRANGERS.length];
