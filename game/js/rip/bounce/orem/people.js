// Who is about in the mall. His people, with the faces and clothes he gave them (cities/orem/people.js), and new lines: here they
// are about balls. A town's locals are as in game/js/locals.js
import { LOCALS as his, OTHERS } from '../../cities/orem/people.js';
import { STANDS, SEATS } from '../../cities/orem/plan.js';
const NUM = { junie: 1, walt: 5 },
  all = [...his, ...OTHERS],
  look = (id) => all.find((q) => q.id === id).look,
  spot = (id) => {
    const q = STANDS.find((s) => s.id === id) || SEATS.find((s) => s.id === id);
    return { at: [+q.x.toFixed(2), 0, +q.z.toFixed(2)], yaw: +q.yaw.toFixed(2) };
  },
  who = (id, name, o) => ({ id: 'or-' + id, name, wear: look('orem-' + (NUM[id] || id)), ...o });
export const locals = [
  who('gus', 'Gus', {
    at: [-5.3, 0, 7.1],
    yaw: 2.2,
    returns: ['cartbag', 'stream'],
    does: [
      ['hand', 2.3],
      ['listen', 6],
      ['talk', 6],
    ],
    says: {
      hit: ['I just mopped, and now I am bruised.', 'That was my good knee.'],
      near: ['Mind the wet floor.', 'Not in the bag!'],
      clap: ['Twenty-six years I have swept this place. Never saw that.', 'Do that one again, I will lean on the mop.'],
      miss: ['I will probably sweep that up later.', 'The floor is shiny. It will not wait for you.'],
      hello: ['Whatever goes in my bag goes out with the bins.', 'Shop doors are open all day. Balls love that.'],
      keep: ['Lost and found. It is my pocket.'],
      back: ['Here. I wiped it.'],
    },
  }),
  who('ama', 'Ama', {
    ...spot('cocoa-seller'),
    returns: ['cocoapot'],
    does: [
      ['hand', 2.3],
      ['talk', 8, { mood: 'happy' }],
      ['listen', 5],
    ],
    says: {
      hit: ['Cocoa is hot. So am I, now.', 'Right in the marshmallows.'],
      near: ['Not my pot!', 'The lid is off, careful.'],
      clap: ['That deserves extra marshmallows.', 'Beautiful. The whole queue saw it.'],
      miss: ['You throw like your fingers are frozen.', 'Warm your hands and try again.'],
      hello: ['Cocoa? The pot is open, so aim somewhere else.', 'It is snowing on the mountain. Look, then drink.'],
      keep: ['It can sit by the mugs for a while.'],
      back: ['Here. Blow on it first.'],
    },
  }),
  who('milo', 'Milo', {
    ...spot('pretzel-seller'),
    does: [
      ['hand', 2.3],
      ['f_shake', 2.6],
      ['talk', 6],
    ],
    says: {
      hit: ['I am not a pretzel. Stop salting me.', 'Ow. That one had a twist on it.'],
      near: ['The sugar!', 'Over the counter is extra.'],
      clap: ['Cinnamon on the house.', 'Right off the big pretzel. Lovely.'],
      miss: ['My dough flies further than that.', 'You were close to something. Not sure what.'],
      hello: ['Big pretzel on the roof. People throw things at it.', 'Salt or cinnamon? Or are you just bouncing?'],
      keep: ['Now it is part of the display.'],
      back: ['Here. Slightly sugared.'],
    },
  }),
  who('junie', 'Junie', {
    ...spot('slide-foot'),
    size: 0.82,
    returns: ['claw', 'treedoor', 'dig'],
    does: [
      ['hand', 2.3],
      ['f_shake', 2.6],
      ['listen', 4],
    ],
    says: {
      hit: ['Hey! I only have one mitten and now one bruise.', 'Again! I was not looking!'],
      near: ['Whoa!', 'Not the little door!'],
      clap: ['Teach me! Teach me that!', 'It went all the way up!'],
      miss: ['I can do that. I am nine.', 'The dinosaur is laughing.'],
      hello: ['Somebody lives behind the round door. They keep stuff.', 'The claw machine has no lid. Do not tell.'],
      keep: ['It goes where my other mitten went.'],
      back: ['I was only borrowing.'],
    },
  }),
  who('walt', 'Walt', {
    ...spot('bowl-1'),
    sits: 1,
    does: [
      ['listen', 9],
      ['talk', 6],
      ['', 7],
    ],
    says: {
      hit: ['I was resting my eyes.', 'My wife is shopping and I am being pelted.'],
      near: ['Easy, champ.', 'I felt the wind of that.'],
      clap: ['Well, now. That was worth waking up for.', 'Do it when she comes back. She will not believe me.'],
      miss: ['Hard floor, soft throw.', 'These chairs catch most things. Not that.'],
      hello: ['Everything echoes in here. Throw one and listen.', 'Sit if you like. I have been here since October.'],
      keep: ['I will sit on it until you ask nicely.'],
      back: ['Here you are. Warm.'],
    },
  }),
  who('elena', 'Elena', {
    at: [11.3, 0, 4.2],
    yaw: 0.5,
    returns: ['wishes'],
    does: [
      ['listen', 7],
      ['talk', 5],
      ['phone', 6],
    ],
    says: {
      hit: ['I wished for a quiet afternoon.', 'That was my shoulder, and my good coat.'],
      near: ['Do not splash me.', 'The coins! Gently.'],
      clap: ['I would pay a penny to see that twice.', 'Make a wish on that one.'],
      miss: ['The basin keeps what falls in it.', 'So close to the coins.'],
      hello: ['What goes in the basin belongs to the basin.', 'I am waiting for the booth. It takes ages.'],
      keep: ['I will keep it until my pictures come out.'],
      back: ['Here. It was lucky for about a minute.'],
    },
  }),
  who('theo', 'Theo', {
    ...spot('bones-look'),
    size: 0.85,
    does: [
      ['hand', 2.3],
      ['listen', 6],
      ['talk', 5],
    ],
    says: {
      hit: ['I am doing science here!', 'Dinosaurs never threw things at me.'],
      near: ['The fossils!', 'You nearly woke him.'],
      clap: ['That is the best bounce of the whole Jurassic.', 'Off the bones! He felt that!'],
      miss: ['He has waited a very long time for a better throw.', 'The roof is high. Use it.'],
      hello: [
        'The sand in the square is soft. Things disappear in it.',
        'Off the roof and back down. I have tried it.',
      ],
      keep: ['Specimen number one.'],
      back: ['Fine. I drew it in my notebook anyway.'],
    },
  }),
];
