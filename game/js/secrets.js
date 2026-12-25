// What balls dream of. A dream is put together from small parts: a deed (touch, fly, be walked, go back...), a thing or place out of
// this ball's own history, sometimes a twist, and a reason. What it is called and what kind of ball it is pull it one way or another.
// No drawing in here: story.js asks for a dream and tells it, and hands every event to `met`.
//   A dream: { deed, ..., t: 'to ...', why, hints: [first, second], cost?: 'sea' | 'bus' | 'chapel', place? }
import { PLACES } from './places.js';
import { covers, parent } from './parts.js';
import { storyOf, natureOf } from './bond.js';
const town = (id) => PLACES[id]?.title || 'that place',
  BELLS = ['bell', 'shipbell', 'harbell', 'lanebell', 'campana', 'squilla', 'chime'],
  FOOD = ['kiosk', 'noodle', 'cart', 'sampan', 'cafe', 'mart', 'fridge', 'pans', 'dryfish', 'orto', 'barrel'],
  LOOK = ['mural', 'whale', 'catfish', 'griffin', 'elephant', 'naga', 'gull', 'cat', 'gallo', 'clock', 'fish'];
/** ways to go that cost you the ball: [what it wants, first hint, second hint] */
const RIDES = {
  gutter: [
    'to find out what is under the city',
    'It listens at every drain you pass.',
    'It asked where the rain goes.',
  ],
  bus: ['to ride the 802 to the last stop', 'It always hears the bus before you do.', 'It asked where the 802 sleeps.'],
  larder: [
    'to find out what is inside an empanada',
    'It gets restless when the snack stand opens.',
    'It asked what Rosa puts in them, and who taught her.',
  ],
  chute: [
    'to go through the wash, just once',
    'It likes to lie on something warm.',
    'It asked who all the socks belong to.',
  ],
  tuk: [
    'to get into a tuk-tuk and go as far as it goes',
    'It turns towards small engines.',
    'It asked how far a tuk-tuk goes before it comes back.',
  ],
  boat: [
    'to take the longtail up the river',
    'It can tell the boats apart by their engines.',
    'It asked where the river was before it got here.',
  ],
  pond: [
    'to live with the temple turtles',
    'It likes to be put down in the shade.',
    'It asked how old the biggest turtle is.',
  ],
  soup: [
    'to end up in the noodle soup',
    'It rolls towards the kitchen when it can.',
    'It asked who comes to eat here so late.',
  ],
  cellar: [
    'to spend a hundred years in a wine cellar',
    'It likes the dark at the bottom of your pocket.',
    'It asked how long wine has to wait.',
  ],
  mobile: [
    'to take the escalator and see where it stops',
    'It watches the people who come up the escalator.',
    'It asked what is down there.',
  ],
  cat: ["to be the cat's", 'It lies very still when the cat walks by.', 'It asked if the cat has anybody.'],
};
/** things in the other towns a ball can have heard about: [surface, what it calls it, why, first hint, second hint].
 *  The other towns aren't loaded, so this is a short list by hand. secrets.test.mjs checks that everything on it is really there */
export const ELSEWHERE = {
  valparaiso: [
    [
      'bus',
      'the 802',
      'It has gone up and down the same street for more than seventy years. I want to have touched it.',
      'It listens when something big drives past.',
      'It asked what a trolleybus holds on to.',
    ],
    [
      'ascensor',
      'the cable car',
      'People ride it home when the hill is too steep for them. I like that somebody built that.',
      'It gets heavier in your hand when you walk uphill.',
      'It asked how old people get home up a hill.',
    ],
    [
      'gull',
      'the concrete gull',
      'It has sat out there in all that wind. Somebody should go and see it.',
      'It watches birds until they are gone.',
      'It asked if any of them stay.',
    ],
    [
      'whale',
      'the whale wall',
      'I want to see how small you look next to it.',
      'It likes it when you stand next to something tall.',
      'It asked how many steps long a whale is.',
    ],
    [
      'hull',
      'an upturned boat',
      'It took people out and brought them home, and now it lies in the sun. I want to say hello to it.',
      'It likes to be set down on old wood.',
      'It asked what happens to a boat that is too old to go out.',
    ],
  ],
  bangkok: [
    [
      'tuk',
      'a tuk-tuk',
      'Whole families go by in them, laughing. I want to touch one while it goes past.',
      'It turns towards small engines.',
      'It asked how many people fit on three wheels.',
    ],
    [
      'boat',
      'a longtail boat',
      'Somebody ties fresh flowers to the front of every one. I want to see that from close by.',
      'It asks which way a river goes.',
      'It asked who the flowers on a boat are for.',
    ],
    [
      'elephant',
      'a stone elephant',
      'They say elephants remember everybody. I would like to be one of the ones it remembers.',
      'It likes things that a lot of hands have touched.',
      'It asked if you can wear out a stone by stroking it.',
    ],
    [
      'drum',
      'a temple drum',
      'You feel it in your stomach before you hear it. I want to be the one who does that.',
      'It taps on things and waits.',
      'It asked how far away you can hear a drum.',
    ],
    [
      'cart',
      'a pad thai cart',
      'They throw it up and catch it, all night long. I know somebody like that.',
      'It wakes up when something is frying.',
      'It asked what tamarind tastes like.',
    ],
  ],
  perugia: [
    [
      'fountain',
      'a fountain',
      'People sit there when they are waiting for somebody. I want to sit there with you.',
      'It likes it when you sit down.',
      'It asked where people wait for each other.',
    ],
    [
      'griffin',
      'a griffin',
      'It has watched over that town for hundreds of years. I want to see its face.',
      'It holds still when somebody walks past at night.',
      'It asked who looks after a town when everybody is asleep.',
    ],
    [
      'vespa',
      'a scooter',
      'Somebody rides it to work, and it waits for them all day in the same spot.',
      'It looks at scooters that are parked by themselves.',
      'It asked what a scooter does all day.',
    ],
    [
      'olive',
      'an olive tree',
      'It was there before the road. I want to lie under it for a bit, with you next to me.',
      'It gets quiet near trees.',
      'It asked how old a tree can get.',
    ],
    [
      'clock',
      'a town clock',
      'The whole town looks up at it. I want to look up at it with you.',
      'It asks what time it is when you put it away.',
      'It asked who climbs up there to wind it.',
    ],
  ],
};
/** going somewhere on board, together. Met by { type: 'rode', place }, sent when a ride ends with the ball still yours */
export const RIDE = {
  valparaiso: ['the 802', 'It likes to be near the window.', 'It asked where everybody is going with those bags.'],
  bangkok: ['the skytrain', 'It wants to see over the wires.', 'It asked what the street looks like from above.'],
  perugia: ['the MiniMetrò', 'It likes a small room with you in it.', 'It asked who is driving when nobody is.'],
};
/** a name that means something: [pattern, deeds or rides it pulls towards, what the ball says about it] */
const NAMES = [
  [
    /michel|sistin|leonard|raphael|raffael|botticel|donatel|pope|papa\b/i,
    ['chapel'],
    'Somebody with my name has been there. I want to see what they saw.',
  ],
  [
    /sea|wave|nemo|moby|marin|ocean|\bmar\b|fish|splash|titanic|river|swim|sail/i,
    ['sea', 'boat', 'ocean'],
    'You named me after water, and I have only ever looked at it.',
  ],
  [
    /moon|star|luna|\bsol\b|planet|cosm|rocket|space|astro|jupiter|saturn|sky|cloud|bird/i,
    ['high', 'far'],
    'You named me after something up there. I want to be nearer to it, for once.',
  ],
  [
    /pickle|empanad|plum|tofu|bun\b|taco|noodle|bean|loaf|biscuit|crumb|olive|avocad|dumpling|berry|melon|tangerine|mango|cookie|potato|cheese|egg|soup|pepper/i,
    ['food', 'larder', 'soup'],
    'I think you were hungry when you named me. I have been curious ever since.',
  ],
  [
    /captain|capit|pirate|sailor|admiral/i,
    ['bell', 'sea', 'boat'],
    'You called me a captain. I want to do one thing a captain does.',
  ],
  [
    /jefa|contessa|king|queen|duke|\bsir\b|se[ñn]or|princ|lady|baron|empress|royal/i,
    ['bell', 'look'],
    'You gave me a big name. I want to stand up straight in front of somebody with it.',
  ],
  [
    /speed|flash|turbo|zoom|bolt|rapid|racer|vroom|taxi|driver|bus\b/i,
    ['moving', 'far', 'bus', 'tuk', 'rode'],
    'You named me after something fast. I want to show you.',
  ],
  [
    /ghost|casper|shadow|ninja|houdini|spy|secret|waldo|wally/i,
    ['found', 'cellar'],
    'You named me after somebody who hides. I want to know if you would still find me.',
  ],
  [
    /tiny|mini|peque|little|small|pip\b|dot\b|speck/i,
    ['far', 'high', 'count'],
    'You gave me a small name. I want to do something big with it while you watch.',
  ],
  [
    /marco|polo|magellan|gulliver|travel|passport|columb|amelia/i,
    ['see', 'back', 'mobile', 'there', 'rode'],
    'The one you named me after went everywhere. I have been as far as your pocket.',
  ],
  [
    /sleep|nap|lazy|zen|calm|dozy|pillow/i,
    ['walk', 'stroll', 'home'],
    'You gave me a slow name, and it fits. I want a slow day with you.',
  ],
  [/whisker|gato|kitty|\bcat\b|paws|meow/i, ['look', 'cat'], 'You named me after a cat. I want to meet one.'],
  [/sock|soap|bubble|wash/i, ['chute'], 'You named me after washing. I want to know what it is like in there.'],
  [
    /elvis|disco|mozart|\bdj\b|bach|beyonc|music|song|melod|bell/i,
    ['bell', 'noise'],
    'You named me after music. I want to make some.',
  ],
  [
    /champ|winner|ali\b|rocky|pel[eé]|messi|ace\b|lucky|lucero/i,
    ['win', 'again'],
    'You named me after somebody who wins. I want to try it with you.',
  ],
  [
    /shy|quiet|silent|hush/i,
    ['stroll', 'home', 'back'],
    'You saw that I am quiet, and you called me that. I liked it.',
  ],
  [/turtle|slow|snail/i, ['pond', 'walk'], 'You named me after somebody slow. I have time, if you do.'],
];
const KINDS = {
  eyeball: ['look', 'high', 'chapel'],
  planet: ['high', 'far'],
  galaxy: ['high', 'far'],
  baseball: ['far', 'win'],
  bball: ['into', 'win'],
  soccer: ['win', 'count'],
  vball: ['high', 'win'],
  tennis: ['walk', 'win'],
  melon: ['food'],
  skull: ['found', 'cellar'],
  heart: ['home', 'back'],
  critter: ['found', 'pond'],
  starry: ['high'],
};
const QUIET = ['walk', 'stroll', 'home', 'back', 'found', 'see', 'mark', 'parent', 'ocean', 'rode'];

/** Every dream this ball could have right now.
 *  c: { place, surf, here: surfaces of this town, moving, cups, roofs, stairs, marks, parent, balls, wins } */
export function options(d, c) {
  const s = storyOf(d),
    P = c.place,
    T = town(P),
    seen = s.seen?.[P] || {},
    L = (id) => c.surf[id]?.label || 'something',
    out = [],
    add = (key, w, o) => out.push({ key, w, ...o }),
    ok = (id) =>
      c.surf[id]?.call &&
      !c.surf[id].shy &&
      !id.includes('.') &&
      !['ground', 'road', 'dispenser', 'juno', 'teo', 'you'].includes(id),
    known = Object.keys(seen).filter((id) => ok(id) && c.here.includes(id)),
    fresh = c.here.filter((id) => ok(id) && !seen[id] && (c.surf[id].risk ?? 1) <= 3.5);
  for (const id of known) {
    const n = seen[id];
    if (n <= 2 && !BELLS.includes(id))
      add('touch', 0.7, {
        deed: 'touch',
        id,
        place: P,
        t: `to bounce off ${L(id)} in ${T} once more`,
        why: `It happened ${n === 1 ? 'once' : 'twice'}, and you were there, and it went by so fast. I want another one while we are still here.`,
        hints: ['It keeps turning towards something behind you.', `It keeps turning towards ${L(id)}.`],
      });
    add('back1', 0.35, {
      deed: 'touch',
      id,
      back: 1,
      place: P,
      t: `to go off ${L(id)} in ${T}, thrown behind your back`,
      why: 'You would not be able to see where I went. I would have to come back to a hand that is not looking, and I think it would be there.',
      hints: ['It likes it behind your back.', `It asked if you could find ${L(id)} without looking.`],
    });
    add('air', 0.3, {
      deed: 'touch',
      id,
      air: 1,
      prove: { hits: [id], air: true },
      place: P,
      t: `to go off ${L(id)} in ${T} and be caught before touching the ground`,
      why: `I want to go off ${L(id)} and come straight back to you, without the ground getting in between.`,
      hints: [
        'It likes the part before it comes down.',
        `It asked if there is a way from ${L(id)} straight back to you.`,
      ],
    });
  }
  for (const id of fresh
    .slice()
    .sort(() => Math.random() - 0.5)
    .slice(0, 4))
    add('touch', 0.8, {
      deed: 'touch',
      id,
      place: P,
      t: `to find out what ${L(id)} in ${T} feels like`,
      why: 'We walk past it every time, on our way to something else.',
      hints: ['It looks at something you always walk past.', `It asked what ${L(id)} feels like.`],
    });
  for (let i = 0; i < Math.min(4, known.length); i++) {
    const [a, b] = known.slice().sort(() => Math.random() - 0.5);
    if (b)
      add('pair', 0.4, {
        deed: 'pair',
        ids: [a, b],
        prove: { hits: [a, b] },
        place: P,
        t: `to touch ${L(a)} and ${L(b)} in one throw`,
        why: 'When we are somewhere else, I want to remember them together.',
        hints: ['There are two things here it likes, and it can not choose.', `It asked if ${L(a)} can see ${L(b)}.`],
      });
  }
  const best = s.shots.find((q) => q.h?.length && q.place && q.danger >= 3);
  if (best)
    add('again', 1.6, {
      deed: 'again',
      ids: best.h,
      place: best.place,
      t: `to do it one more time in ${town(best.place)}: ${best.t}`,
      why: 'It took four seconds, and I still know all of it.',
      hints: [
        'It goes back to one of your throws, again and again.',
        `It asked if you remember that throw in ${town(best.place)}.`,
      ],
    });
  const bells = c.here.filter((id) => BELLS.includes(id));
  if (bells.length)
    add('bell', 1, {
      deed: 'thing',
      ids: BELLS,
      t: 'to ring something so loud the whole street looks up',
      why: 'I am small and nobody looks. Just once I want them all to look up, and there we are, you and me.',
      hints: ['It goes very still when a bell rings.', 'It asked who the bells are for.'],
    });
  if (c.here.includes('boombox'))
    add('noise', 0.4, {
      deed: 'thing',
      ids: ['boombox'],
      t: 'to hit the boombox right on the beat',
      why: 'I have heard that song so often. I want to be in it once.',
      hints: ['It bounces in time with the music.', 'It asked who chooses the songs.'],
    });
  const food = c.here.filter((id) => ok(id) && FOOD.includes(id)),
    look = c.here.filter((id) => ok(id) && LOOK.includes(id));
  if (food.length)
    add('food', 0.45, {
      deed: 'touch',
      id: food[0],
      place: P,
      t: `to bounce off ${L(food[0])} in ${T} and smell of it for a week`,
      why: 'I smell it from your pocket every time we go by.',
      hints: ['It gets restless before lunch.', `It asked what they are making at ${L(food[0])}.`],
    });
  if (look.length) {
    const id = look[Math.floor(Math.random() * look.length)];
    add('look', 0.6, {
      deed: 'touch',
      id,
      place: P,
      t: `to say hello to ${L(id)} in ${T}, up close`,
      why: 'We see each other every day, and nobody has said anything yet.',
      hints: ['It thinks somebody is watching the two of you.', `It asked if ${L(id)} can see it from there.`],
    });
  }
  for (const id of c.moving)
    add('moving', 0.9 / c.moving.length, {
      deed: 'thing',
      ids: [id],
      t: `to bounce off ${L(id)} while it is moving`,
      why: 'It never stops for anybody. I want it to notice me, just once.',
      hints: ['It watches everything that drives past.', `It asked where ${L(id)} is always going.`],
    });
  for (const id of c.cups.filter(ok))
    add('into', 0.5 / c.cups.length, {
      deed: 'into',
      id,
      place: P,
      t: `to drop into ${L(id)} in ${T} and be fished out again`,
      why: 'I like the moment when your hand comes in to get me.',
      hints: ['It looks into everything that is open at the top.', `It asked if your arm is long enough for ${L(id)}.`],
    });
  const far = Math.min(24, Math.max(14, Math.round((s.far || 0) * 1.25)));
  add('far', 0.9, {
    deed: 'far',
    n: far,
    t: `to fly ${far} metres and come home`,
    why:
      s.far > 5
        ? `${Math.round(s.far)} metres is the farthest I have been from you. I want to know if I can come back from more.`
        : 'I have never been far away from you. I want to know what coming back is like.',
    hints: ['It likes a long street.', `It asked if you could still see it from ${far} metres.`],
  });
  add('count', 0.6, {
    deed: 'count',
    n: known.length > 7 ? 4 : 3,
    t: `to touch ${known.length > 7 ? 'four' : 'three'} different things before being caught`,
    why: 'I want to have met them all by the time I get back to you.',
    hints: ['It never wants to stop at one wall.', 'It remembers everything it has touched today.'],
  });
  if (c.stairs)
    add('steps', 0.6, {
      deed: 'steps',
      n: 12,
      t: 'to go down twelve steps in one throw, and still be caught',
      why: 'You always carry me down. I want to go by myself once, and find you waiting at the bottom.',
      hints: ['It keeps looking at the stairs.', 'It counted the steps while you walked up.'],
    });
  if (c.roofs)
    add('high', 0.9, {
      deed: 'high',
      y: 4,
      t: 'to be thrown from up on a roof, and caught',
      why: 'I know this street from as high as your hand. I want to see the whole of it, with you in the middle looking up.',
      hints: ['It looks up a lot.', 'It asked what you can see from the roofs.'],
    });
  /* quiet ones */
  const row = Math.min(120, Math.max(25, Math.round((s.rhythm || 0) * 1.3)));
  add('walk', 0.7, {
    deed: 'walk',
    n: row,
    t: `to be bounced ${row} times in a row, on a walk`,
    why:
      s.rhythm > 9
        ? `We did ${s.rhythm} once. I didn't want you to stop.`
        : 'When you walk and bounce me I always know where you are.',
    hints: ['It likes it when nothing much happens.', 'It taps along when you walk.'],
  });
  const way = Math.max(80, Math.min(200, Math.round(((s.stroll || 0) * 1.4) / 10) * 10));
  add('stroll', 0.7, {
    deed: 'stroll',
    m: way,
    t: `to be walked ${way} metres without once getting away`,
    why: 'No walls, no tricks, nobody clapping. You going somewhere, and me going too.',
    hints: ['It asked if the two of you could just walk.', 'It is calm when you have nowhere to be.'],
  });
  const born = d.born && PLACES[d.born]?.disp ? d.born : null;
  if (born)
    add('home', 0.7, {
      deed: 'home',
      place: born,
      t: `to go back to the machine in ${town(born)}, where it all began`,
      why: 'There were so many of us in there, waiting. I want them to see that somebody took me out and kept me.',
      hints: ['It remembers being one of many.', 'It asked who has its place in the machine now.'],
    });
  const unseen = ['valparaiso', 'bangkok', 'perugia'].filter((p) => !s.places[p]);
  for (const p of unseen)
    add('see', 0.6 / unseen.length, {
      deed: 'see',
      place: p,
      t: `to bounce in ${town(p)}`,
      why: 'Somebody in the machine came from there. They told us about it when it was dark.',
      hints: ['It asks what comes after the last street.', `It says "${town(p)}" to itself, to hear how it sounds.`],
    });
  /* things it has only heard about, in towns you would have to go to */
  for (const [p, things] of Object.entries(ELSEWHERE).filter(([p]) => p !== P))
    for (const [id, it, why, ...hints] of things)
      if (!s.seen?.[p]?.[id])
        add('there', 4 / things.length, {
          deed: 'touch',
          id,
          place: p,
          t: `to bounce off ${it}, in ${town(p)}`,
          why,
          hints,
        });
  if (P !== 'valparaiso')
    add('ocean', 0.9, {
      deed: 'ocean',
      place: 'valparaiso',
      t: `to see the ocean, in ${town('valparaiso')}, and come home again`,
      why: 'Everybody who goes to look at it stays there. I want to look, and then go home with you.',
      hints: ['It stops at every puddle.', 'It asked how much water there is, all together.'],
    });
  for (const [p, [it, ...hints]] of Object.entries(RIDE))
    add('rode', 0.45, {
      deed: 'rode',
      place: p,
      t: `to ride ${it} with you, in ${town(p)}`,
      why: 'I want us to sit next to each other while something takes us somewhere, and not have to say much.',
      hints,
    });
  add('found', 0.5, {
    deed: 'found',
    secs: 30,
    t: 'to be lost properly, and found by you',
    why:
      s.long > 10
        ? `The last time, you looked for ${Math.round(s.long)} seconds. I lay very still and heard your feet, and I was so glad.`
        : 'When I roll off behind something, it is very quiet. I want to hear your feet coming.',
    hints: ['It likes to lie behind things.', 'It asked how long you would look.'],
  });
  const marks = (c.marks || []).filter((m) => m.kind === 'lost' && m.id !== d.id && m.name);
  if (marks.length) {
    const m = marks[Math.floor(Math.random() * marks.length)];
    add('mark', 1.2, {
      deed: 'mark',
      mark: m.id,
      place: m.place,
      t: `to stand for a while where ${m.name} was lost, in ${town(m.place)}`,
      why: `Somebody was in that pocket before me. I want to stand where you lost ${m.name}, and stay while you remember.`,
      hints: ['It asked who was in your pocket before.', `It asked what ${m.name} was like.`],
    });
  }
  const old = (c.marks || []).find((m) => m.kind === 'left' && m.id === d.id);
  if (old)
    add('back', 1.2, {
      deed: 'mark',
      mark: old.id,
      kind: 'left',
      place: old.place,
      t: `to go back to the spot in ${town(old.place)} where it waited for you`,
      why: 'I lay there and did not know if you were coming. I want to stand there with you.',
      hints: [
        'There is one place it remembers better than the others.',
        `It asked if you still know the spot in ${town(old.place)}.`,
      ],
    });
  if (c.parent)
    add('parent', 3, {
      deed: 'parent',
      id: c.parent.id,
      t: `to meet ${c.parent.name}, in Rome`,
      why: 'Everybody says I bounce like somebody I have never met.',
      hints: ['It asked who it looks like.', `It asked what ${c.parent.name} was like.`],
    });
  add('win', 0.5, {
    deed: 'win',
    t: 'to win a match with you',
    why: c.wins
      ? 'You have won before, without me. I want to be the one in your hand.'
      : 'I want to be in your hand when you win.',
    hints: ['It goes quiet when somebody gets a letter.', 'It asked what you do when you win.'],
  });
  /* and the ones that cost you the ball */
  if (c.water)
    add('sea', 0.8, {
      cost: 'sea',
      t: 'to float away and find out where the water goes',
      why: s.saved
        ? 'I have been as good as gone, and I came back to you. I keep wondering what is further on.'
        : 'I hear it all day long. I want to go where it goes.',
      hints: ['It listens to the water.', 'It asked where the water goes.'],
    });
  for (const r of c.rides.filter((q) => RIDES[q]))
    add(r, 0.7 / c.rides.length, {
      cost: 'bus',
      ride: r,
      place: P,
      t: `${RIDES[r][0]}, in ${T}`,
      why: 'You would have to let me go. I know it is a lot to ask, and you are the one I can ask.',
      hints: RIDES[r].slice(1),
    });
  add('chapel', 0.08, {
    cost: 'chapel',
    t: 'to be left in the Sistine Chapel',
    why: 'Somebody stood up there with their head back and painted for four years. I want to stay and look at it.',
    hints: ['It keeps looking up.', 'It asked how you paint a ceiling.'],
  });
  return out;
}
/** pick one. taken: keys other balls already have, so a bag full of balls doesn't dream the same thing */
export function dreamUp(d, c, { taken = [], rnd = Math.random, proven = true } = {}) {
  const pull = NAMES.find((n) => n[0].test(d.name || '')),
    nature = natureOf(d).id,
    L = options(d, c).filter((o) => proven || !o.prove);
  let sum = 0;
  for (const o of L) {
    o.named = !!pull && pull[1].includes(o.key);
    if (o.named) o.w = Math.max(o.w, 0.5) * 9;
    if (KINDS[d.kind]?.includes(o.key)) o.w *= 2.2;
    const quiet = QUIET.includes(o.key);
    if (nature === 'homely') o.w *= quiet ? 1.8 : 0.7;
    if (nature === 'daring') o.w *= quiet ? 0.5 : 1.3;
    if (taken.includes(o.key)) o.w *= 0.2;
    sum += o.w;
  }
  let x = rnd() * sum,
    o = L.find((q) => (x -= q.w) < 0) || L[L.length - 1];
  o = { ...o };
  if (o.named) o.why = pull[2];
  delete o.w;
  delete o.named;
  return o;
}

/** a dream of seeing a town, told after you have been there, or one of going home told at the machine, would be over before it began */
export function notYetDone(w, d, place) {
  const s = storyOf(d);
  /* you may have got better since it first thought of this: always a bit further than your best */
  const more = (best, k, top, step = 1) => Math.min(top, Math.ceil((best * k) / step) * step);
  if (w.deed === 'walk' && (s.rhythm || 0) >= w.n) {
    const n = more(s.rhythm, 1.25, 120, 5);
    return {
      ...w,
      n,
      t: `to be bounced ${n} times in a row, on a walk`,
      why: `We did ${s.rhythm} once. I didn't want you to stop.`,
    };
  }
  if (w.deed === 'stroll' && (s.stroll || 0) >= w.m) {
    const m = more(s.stroll, 1.25, 300, 10);
    return { ...w, m, t: `to be walked ${m} metres without once getting away` };
  }
  if (w.deed === 'far' && (s.far || 0) >= w.n) {
    const n = more(s.far, 1.15, 26);
    return {
      ...w,
      n,
      t: `to fly ${n} metres and come home`,
      why: `${Math.round(s.far)} metres is the farthest I have been from you. I want to know if I can come back from more.`,
    };
  }
  if (w.deed === 'found' && (s.long || 0) >= w.secs)
    return {
      ...w,
      secs: more(s.long, 1.2, 90, 5),
      why: `The last time, you looked for ${Math.round(s.long)} seconds. I could hear your feet.`,
    };
  if (w.deed === 'see' && s.places[w.place]) {
    const other = ['valparaiso', 'bangkok', 'perugia'].find((p) => !s.places[p]);
    if (other) return { ...w, place: other, t: `to bounce in ${town(other)}` };
    if (d.born && d.born !== place && PLACES[d.born]?.disp)
      return {
        ...w,
        key: 'home',
        deed: 'home',
        place: d.born,
        t: `to go back to the machine in ${town(d.born)}, where it all began`,
        why: 'We have been everywhere now. I want to see where it started.',
      };
    return {
      ...w,
      key: 'stroll',
      deed: 'stroll',
      m: 100,
      place: undefined,
      t: 'to be walked 100 metres without once getting away',
      why: 'We went everywhere so fast. I want to go slowly now, with you.',
    };
  }
  return w;
}
/** dreams from before they were put together: only a word was kept */
const OLD = {
  bell: { deed: 'thing', ids: BELLS, t: 'to ring something so loud the whole street looks up' },
  steps: { deed: 'steps', n: 15, t: 'to go down fifteen steps in one throw, and still be caught' },
  far: { deed: 'far', n: 20, t: 'to fly twenty metres and come home' },
  funi: { deed: 'moving', t: 'to bounce off something while it is moving' },
  three: { deed: 'count', n: 4, t: 'to touch four different things before being caught' },
  sea: { cost: 'sea', t: 'to float away and find out where the water goes' },
  bus: { cost: 'bus', t: 'to hitch a ride and never look back' },
  chapel: { cost: 'chapel', t: 'to be left in the Sistine Chapel' },
};
/** the dream it has told you, or null */
export const dreamOf = (d) => (d.dream ? d.wish || OLD[d.dream] || null : null);
/** a dream that costs you the ball makes it a relic. Somebody picking it up from a carousel is not what it dreamed of */
export const isRelic = (d) =>
  d.state === 'relic' ||
  (!!d.dreamed &&
    (['sea', 'chapel'].includes(dreamOf(d)?.cost)
      ? d.state === dreamOf(d).cost
      : dreamOf(d)?.cost === 'bus' && !['pocket', 'left', 'abandoned', 'claimed', 'sea', 'chapel'].includes(d.state)));
/** does going like this cost you the ball and make its dream come true? how: 'sea', or what it left on */
export const wantsToGo = (d, how) => {
  const w = !d.dreamed && dreamOf(d);
  return (
    !!w &&
    (how === 'sea'
      ? w.cost === 'sea'
      : w.cost === 'bus' && (w.ride ? w.ride === how : !['gutter', 'crushed'].includes(how)))
  );
};

/** did this make the dream come true?
 *  e: { type: 'shot', place, hits, back, air, far, steps, from, into, moving } | { type: 'walk', n, m } | { type: 'found', secs }
 *     | { type: 'rode', place }: you two came off a bus or a train together
 *     | { type: 'bounce', place } | { type: 'near', what: 'machine' | 'mark' | 'parent' | 'ocean', id, kind, place } | { type: 'win' } */
export function met(w, e) {
  if (!w || w.cost) return false;
  const has = (id) => e.hits.some((h) => covers(id, h) || parent(h) === id),
    here = !w.place || w.place === e.place;
  switch (w.deed) {
    case 'touch':
      return e.type === 'shot' && here && has(w.id) && (!w.back || !!e.back) && (!w.air || !!e.air);
    case 'thing':
      return e.type === 'shot' && w.ids.some(has);
    case 'moving':
      return e.type === 'shot' && !!e.moving;
    case 'pair':
      return e.type === 'shot' && here && w.ids.every(has);
    case 'again': {
      let i = 0;
      if (e.type === 'shot' && here)
        for (const h of e.hits) if (i < w.ids.length && (covers(w.ids[i], h) || parent(h) === parent(w.ids[i]))) i++;
      return i > 0 && i >= w.ids.length;
    }
    case 'into':
      return e.type === 'shot' && here && e.into === w.id;
    case 'far':
      return e.type === 'shot' && e.far >= w.n;
    case 'steps':
      return e.type === 'shot' && e.steps >= w.n;
    case 'count':
      return e.type === 'shot' && new Set(e.hits.map(parent)).size >= w.n;
    case 'high':
      return e.type === 'shot' && e.from >= w.y;
    case 'walk':
      return e.type === 'walk' && e.n >= w.n;
    case 'stroll':
      return e.type === 'walk' && e.m >= w.m;
    case 'found':
      return e.type === 'found' && e.secs >= w.secs;
    case 'see':
      return e.type === 'bounce' && here;
    case 'home':
      return e.type === 'near' && e.what === 'machine' && here;
    case 'mark':
      return e.type === 'near' && e.what === 'mark' && e.id === w.mark && e.kind === (w.kind || 'lost');
    case 'parent':
      return e.type === 'near' && e.what === 'parent' && e.id === w.id;
    case 'ocean':
      return e.type === 'near' && e.what === 'ocean' && here;
    case 'rode':
      return e.type === 'rode' && here;
    case 'win':
      return e.type === 'win';
  }
  return false;
}
