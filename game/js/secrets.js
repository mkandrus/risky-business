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
  gutter: ['to find out what is under the city', 'It likes the sound of dripping.', 'It asked where the gutters go.'],
  bus: ['to ride the 802 to the last stop', 'It waves at drivers.', 'It asked where the 802 goes at night.'],
  larder: [
    'to find out what is inside an empanada',
    'It sniffs at lunchtime.',
    'It keeps asking what Rosa puts in them.',
  ],
  chute: ['to go through the wash, just once', 'It likes warm socks.', 'It asked where the laundry chute comes out.'],
  tuk: [
    'to leave in a tuk-tuk and never look back',
    'It hums like a small engine.',
    'It asked if the tuk-tuk takes passengers this size.',
  ],
  boat: ['to take the longtail up the river', 'It listens to outboard motors.', 'It asked how far the longtail goes.'],
  pond: ['to live with the temple turtles', 'It admires anybody slow.', 'It asked what turtles do all day.'],
  soup: ['to be mistaken for a fish ball', 'It says it feels at home in soup.', 'It asked how hot the noodle soup is.'],
  cellar: [
    'to spend a hundred years in a wine cellar',
    'It likes the dark.',
    'It asked what happens to things in cellars.',
  ],
  mobile: [
    'to take the escalator and see where it stops',
    'It stares at stairs that move.',
    'It asked where the escalator ends.',
  ],
  cat: ["to be the cat's", 'It goes quiet when something purrs.', 'It asked what the cat does with balls.'],
};
/** things in the other towns a ball can have heard about: [surface, what it calls it, why, first hint, second hint].
 *  The other towns aren't loaded, so this is a short list by hand. secrets.test.mjs checks that everything on it is really there */
export const ELSEWHERE = {
  valparaiso: [
    [
      'bus',
      'the 802',
      'I hear it stops for nobody. I would like to be nobody.',
      'It listens for engines.',
      'It asked what a trolleybus is.',
    ],
    [
      'ascensor',
      'the cable car',
      'A house that goes up and down all day. I have to see it.',
      'It leans when a street goes uphill.',
      'It asked if a house can be on rails.',
    ],
    [
      'gull',
      'the concrete gull',
      'A bird that stays. You can trust a bird like that.',
      'It is polite to pigeons.',
      'It asked if there are birds that never leave.',
    ],
    [
      'whale',
      'the whale wall',
      'I have only ever met small animals.',
      'It wants to know the biggest thing there is.',
      'It asked if a whale would notice.',
    ],
    [
      'hull',
      'an upturned boat',
      'It is having a rest. I would knock politely.',
      'It asks what boats do on their day off.',
      'It asked if a boat floats upside down.',
    ],
  ],
  bangkok: [
    [
      'tuk',
      'a tuk-tuk',
      'Three wheels. I have one side. We should talk.',
      'It hums like a small engine.',
      'It asked what has three wheels and never stops talking.',
    ],
    [
      'boat',
      'a longtail boat',
      'Somebody said they are louder than they are long.',
      'It asks which way a river goes.',
      'It asked if boats get out of the way.',
    ],
    [
      'elephant',
      'a stone elephant',
      'They say it never forgets. I would like somebody to not forget me.',
      'It is trying to remember everything.',
      'It asked if stone can have a trunk.',
    ],
    [
      'drum',
      'a temple drum',
      'One bounce, and everybody knows.',
      'It taps on things and waits.',
      'It asked what the deepest sound is.',
    ],
    [
      'cart',
      'a pad thai cart',
      'I hear everything there is thrown in the air and caught.',
      'It gets restless before dinner.',
      'It asked what tamarind is.',
    ],
  ],
  perugia: [
    [
      'fountain',
      'a fountain',
      'Water that stays where it is. That I would trust.',
      'It likes a square with nothing to do.',
      'It asked who left the water on.',
    ],
    [
      'griffin',
      'a griffin',
      'Half this and half that, and nobody asks which.',
      'It does not mind being two things.',
      'It asked what you get if a lion has wings.',
    ],
    [
      'vespa',
      'a scooter',
      'It is named after a wasp and nobody runs away.',
      'It makes a small noise going round corners.',
      'It asked if wasps can be parked.',
    ],
    [
      'olive',
      'an olive tree',
      'It is older than every ball there has ever been.',
      'It is quiet near anything old.',
      'It asked how long a tree remembers.',
    ],
    [
      'clock',
      'a town clock',
      'I want to be on time for once.',
      'It asks what time it is, and then why.',
      'It asked who winds up a whole town.',
    ],
  ],
};
/** going somewhere on board, together. Met by { type: 'rode', place }, sent when a ride ends with the ball still yours */
export const RIDE = {
  valparaiso: ['the 802', 'It likes to sit at the back.', 'It asked what one says to a bus driver.'],
  bangkok: ['the skytrain', 'It wants to see over the wires.', 'It asked if a train can be above the traffic.'],
  perugia: ['the MiniMetrò', 'It likes small rooms.', 'It asked who drives when nobody drives.'],
};
/** a name that means something: [pattern, deeds or rides it pulls towards, what the ball says about it] */
const NAMES = [
  [
    /michel|sistin|leonard|raphael|raffael|botticel|donatel|pope|papa\b/i,
    ['chapel'],
    'With a name like mine, where else?',
  ],
  [
    /sea|wave|nemo|moby|marin|ocean|\bmar\b|fish|splash|titanic|river|swim|sail/i,
    ['sea', 'boat', 'ocean'],
    'You named me after it, you know.',
  ],
  [
    /moon|star|luna|\bsol\b|planet|cosm|rocket|space|astro|jupiter|saturn|sky|cloud|bird/i,
    ['high', 'far'],
    'It is in the name.',
  ],
  [
    /pickle|empanad|plum|tofu|bun\b|taco|noodle|bean|loaf|biscuit|crumb|olive|avocad|dumpling|berry|melon|tangerine|mango|cookie|potato|cheese|egg|soup|pepper/i,
    ['food', 'larder', 'soup'],
    'You named me after food. What did you expect?',
  ],
  [/captain|capit|pirate|sailor|admiral/i, ['bell', 'sea', 'boat'], 'A captain needs one of those.'],
  [
    /jefa|contessa|king|queen|duke|\bsir\b|se[ñn]or|princ|lady|baron|empress|royal/i,
    ['bell', 'look'],
    'Somebody of my rank should be announced.',
  ],
  [
    /speed|flash|turbo|zoom|bolt|rapid|racer|vroom|taxi|driver|bus\b/i,
    ['moving', 'far', 'bus', 'tuk', 'rode'],
    'I have a name to live up to.',
  ],
  [
    /ghost|casper|shadow|ninja|houdini|spy|secret|waldo|wally/i,
    ['found', 'cellar'],
    'Somebody called that should be hard to find.',
  ],
  [/tiny|mini|peque|little|small|pip\b|dot\b|speck/i, ['far', 'high', 'count'], 'Small name. Big plans.'],
  [
    /marco|polo|magellan|gulliver|travel|passport|columb|amelia/i,
    ['see', 'back', 'mobile', 'there', 'rode'],
    'Guess who I am named after.',
  ],
  [/sleep|nap|lazy|zen|calm|dozy|pillow/i, ['walk', 'stroll', 'home'], 'I am not in a hurry. It is my whole name.'],
  [/whisker|gato|kitty|\bcat\b|paws|meow/i, ['look', 'cat'], 'Family matters.'],
  [/sock|soap|bubble|wash/i, ['chute'], 'It would be like going home.'],
  [/elvis|disco|mozart|\bdj\b|bach|beyonc|music|song|melod|bell/i, ['bell', 'noise'], 'I was made for a stage.'],
  [
    /champ|winner|ali\b|rocky|pel[eé]|messi|ace\b|lucky|lucero/i,
    ['win', 'again'],
    'Look at my name and tell me I am wrong.',
  ],
  [/shy|quiet|silent|hush/i, ['stroll', 'home', 'back'], 'I would rather not make a fuss about it.'],
  [/turtle|slow|snail/i, ['pond', 'walk'], 'You will understand when you are older.'],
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
        why: `It happened ${n === 1 ? 'once' : 'twice'}, and I still think about it.`,
        hints: ['It keeps looking back at something.', `It keeps looking at ${L(id)}.`],
      });
    add('back1', 0.35, {
      deed: 'touch',
      id,
      back: 1,
      place: P,
      t: `to go off ${L(id)} in ${T}, thrown behind your back`,
      why: `I have seen ${L(id)} from the front.`,
      hints: [
        'It wants to know what is behind you.',
        `It asked if ${L(id)} looks different when you can't see it coming.`,
      ],
    });
    add('air', 0.3, {
      deed: 'touch',
      id,
      air: 1,
      prove: { hits: [id], air: true },
      place: P,
      t: `to go off ${L(id)} in ${T} and be caught before touching the ground`,
      why: 'The ground gets all the credit.',
      hints: ['It holds its breath when it flies.', `It thinks ${L(id)} would be enough, without the ground.`],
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
      why: `We have thrown at everything in ${T}, and never once at that.`,
      hints: ['It says you keep missing something.', `It asked if ${L(id)} is hard or soft.`],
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
        why: 'I like them both. They should meet.',
        hints: ['It is trying to introduce two friends of it.', `It thinks ${L(a)} and ${L(b)} would get along.`],
      });
  }
  const best = s.shots.find((q) => q.h?.length && q.place && q.danger >= 3);
  if (best)
    add('again', 1.6, {
      deed: 'again',
      ids: best.h,
      place: best.place,
      t: `to do it one more time in ${town(best.place)}: ${best.t}`,
      why: 'That was the best day of my life, and it took four seconds.',
      hints: [
        'It hums when it thinks about one of your throws.',
        `It keeps saying "${town(best.place)}" in its sleep.`,
      ],
    });
  const bells = c.here.filter((id) => BELLS.includes(id));
  if (bells.length)
    add('bell', 1, {
      deed: 'thing',
      ids: BELLS,
      t: 'to ring something so loud the whole street looks up',
      why: 'Everybody should know I was here.',
      hints: ['It goes very still when a bell rings.', 'It asked what the loudest thing in town is.'],
    });
  if (c.here.includes('boombox'))
    add('noise', 0.4, {
      deed: 'thing',
      ids: ['boombox'],
      t: 'to hit the boombox right on the beat',
      why: 'I have been counting it in.',
      hints: ['It bounces in time with something.', 'It asked who chooses the music.'],
    });
  const food = c.here.filter((id) => ok(id) && FOOD.includes(id)),
    look = c.here.filter((id) => ok(id) && LOOK.includes(id));
  if (food.length)
    add('food', 0.45, {
      deed: 'touch',
      id: food[0],
      place: P,
      t: `to bounce off ${L(food[0])} in ${T} and smell of it for a week`,
      why: 'It smells wonderful from the pocket.',
      hints: ['It gets restless before lunch.', `It asked what they sell at ${L(food[0])}.`],
    });
  if (look.length) {
    const id = look[Math.floor(Math.random() * look.length)];
    add('look', 0.6, {
      deed: 'touch',
      id,
      place: P,
      t: `to say hello to ${L(id)} in ${T}, up close`,
      why: 'We have been looking at each other for days.',
      hints: ['It thinks somebody is watching you two.', `It is sure ${L(id)} winked.`],
    });
  }
  for (const id of c.moving)
    add('moving', 0.9 / c.moving.length, {
      deed: 'thing',
      ids: [id],
      t: `to bounce off ${L(id)} while it is moving`,
      why: 'Standing still is for walls.',
      hints: ['It watches everything that drives past.', `It asked if ${L(id)} ever stops.`],
    });
  for (const id of c.cups.filter(ok))
    add('into', 0.5 / c.cups.length, {
      deed: 'into',
      id,
      place: P,
      t: `to drop into ${L(id)} in ${T} and be fished out again`,
      why: 'I like it when you come and get me.',
      hints: ['It looks into everything that is open at the top.', `It asked how deep ${L(id)} is.`],
    });
  const far = Math.min(24, Math.max(14, Math.round((s.far || 0) * 1.25)));
  add('far', 0.9, {
    deed: 'far',
    n: far,
    t: `to fly ${far} metres and come home`,
    why:
      s.far > 5
        ? `${Math.round(s.far)} is my best so far. I can feel there is more.`
        : 'I have never been properly far away.',
    hints: ['It likes the long way round.', `It asked how far ${far} metres is.`],
  });
  add('count', 0.6, {
    deed: 'count',
    n: known.length > 7 ? 4 : 3,
    t: `to touch ${known.length > 7 ? 'four' : 'three'} different things before being caught`,
    why: 'One wall is just an appointment.',
    hints: ['It never wants to stop at one wall.', 'It is making a list of things to touch.'],
  });
  if (c.stairs)
    add('steps', 0.6, {
      deed: 'steps',
      n: 12,
      t: 'to go down twelve steps in one throw, and still be caught',
      why: 'I counted them on the way up.',
      hints: ['It keeps looking at the stairs.', 'It counted the steps. Twice.'],
    });
  if (c.roofs)
    add('high', 0.9, {
      deed: 'high',
      y: 4,
      t: 'to be thrown from up on a roof, and caught',
      why: 'Everything I know, I know from below.',
      hints: ['It looks up a lot, for a ball.', 'It asked who lives on the roofs.'],
    });
  /* quiet ones */
  const row = Math.min(120, Math.max(25, Math.round((s.rhythm || 0) * 1.3)));
  add('walk', 0.7, {
    deed: 'walk',
    n: row,
    t: `to be bounced ${row} times in a row, on a walk`,
    why:
      s.rhythm > 9
        ? `We did ${s.rhythm} once. I was so close to falling asleep.`
        : 'It is the only time I can hear myself think.',
    hints: ['It likes it when nothing much happens.', 'It taps along when you walk.'],
  });
  const way = Math.max(80, Math.min(200, Math.round(((s.stroll || 0) * 1.4) / 10) * 10));
  add('stroll', 0.7, {
    deed: 'stroll',
    m: way,
    t: `to be walked ${way} metres without once getting away`,
    why: 'Not everything has to be a throw.',
    hints: ['It asked if you two could just walk.', 'It knows a long street when it sees one.'],
  });
  const born = d.born && PLACES[d.born]?.disp ? d.born : null;
  if (born)
    add('home', 0.7, {
      deed: 'home',
      place: born,
      t: `to go back to the machine in ${town(born)}, where it all began`,
      why: 'I want to show the others how far one can get for a coin.',
      hints: ['It remembers being one of many.', 'It asked if the machine misses it.'],
    });
  const unseen = ['valparaiso', 'bangkok', 'perugia'].filter((p) => !s.places[p]);
  for (const p of unseen)
    add('see', 0.6 / unseen.length, {
      deed: 'see',
      place: p,
      t: `to bounce in ${town(p)}`,
      why: 'Somebody in the machine came from there. They never stopped talking about it.',
      hints: ['It asked what is behind the hills.', `It has started saying "${town(p)}" for no reason.`],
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
      why: 'Everybody who went to look stayed there. I only want to look.',
      hints: ['It thinks puddles are a start.', 'It asked how much water there is, all together.'],
    });
  for (const [p, [it, ...hints]] of Object.entries(RIDE))
    add('rode', 0.45, {
      deed: 'rode',
      place: p,
      t: `to ride ${it} with you, in ${town(p)}`,
      why: 'Sitting next to each other, going somewhere, not saying much.',
      hints,
    });
  add('found', 0.5, {
    deed: 'found',
    secs: 30,
    t: 'to be lost properly, and found by you',
    why:
      s.long > 10
        ? `The last time you looked for me, it took ${Math.round(s.long)} seconds. I counted.`
        : 'I would like to know if you would look.',
    hints: ['It rolls behind things on purpose.', 'It asked how long you would look for it.'],
  });
  const marks = (c.marks || []).filter((m) => m.kind === 'lost' && m.id !== d.id && m.name);
  if (marks.length) {
    const m = marks[Math.floor(Math.random() * marks.length)];
    add('mark', 1.2, {
      deed: 'mark',
      mark: m.id,
      place: m.place,
      t: `to stand for a while where ${m.name} was lost, in ${town(m.place)}`,
      why: `You never talk about ${m.name}.`,
      hints: ['It asked who had its place before.', `It asked what ${m.name} was like.`],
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
      why: 'I want to see it now that I know how it ends.',
      hints: ['It still knows how long it waited.', `It asked if the floor in ${town(old.place)} is still cold.`],
    });
  if (c.parent)
    add('parent', 3, {
      deed: 'parent',
      id: c.parent.id,
      t: `to meet ${c.parent.name}, in Rome`,
      why: 'Everybody says I bounce like somebody I have never met.',
      hints: ['It asked whose scuff it was born with.', `It asked what ${c.parent.name} was like.`],
    });
  add('win', 0.5, {
    deed: 'win',
    t: 'to win a match with you',
    why: c.wins ? 'You did it with somebody else. I heard.' : 'I want to see their faces.',
    hints: ['It has opinions about Juno.', 'It asked what the letters are for.'],
  });
  /* and the ones that cost you the ball */
  if (c.water)
    add('sea', 0.8, {
      cost: 'sea',
      t: 'to float away and find out where the water goes',
      why: s.saved
        ? `You pulled me out ${s.saved === 1 ? 'once' : `${s.saved} times`}. It was warm, you know.`
        : 'It never comes back. It must be good there.',
      hints: ['It listens to the water.', 'It asked where the water goes.'],
    });
  for (const r of c.rides.filter((q) => RIDES[q]))
    add(r, 0.7 / c.rides.length, {
      cost: 'bus',
      ride: r,
      place: P,
      t: `${RIDES[r][0]}, in ${T}`,
      why: 'You would know where I am. Mostly.',
      hints: RIDES[r].slice(1),
    });
  add('chapel', 0.08, {
    cost: 'chapel',
    t: 'to be left in the Sistine Chapel',
    why: 'I hear it has the best ceiling in the world.',
    hints: ['It keeps looking up.', 'It asked if ceilings can be famous.'],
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
      why: `We did ${s.rhythm} once. I was so close to falling asleep.`,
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
      why: `${Math.round(s.far)} is my best so far. I can feel there is more.`,
    };
  }
  if (w.deed === 'found' && (s.long || 0) >= w.secs)
    return {
      ...w,
      secs: more(s.long, 1.2, 90, 5),
      why: `The last time you looked for me, it took ${Math.round(s.long)} seconds. I counted. I can do better.`,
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
        why: 'I have seen the rest now.',
      };
    return {
      ...w,
      key: 'stroll',
      deed: 'stroll',
      m: 100,
      place: undefined,
      t: 'to be walked 100 metres without once getting away',
      why: 'I have seen everything. Now I would like to see it slowly.',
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
