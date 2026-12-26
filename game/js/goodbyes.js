// What is said when a ball is gone, and the ball is the one saying it. The words are in goodbye-lines.js.
// A ball gets one of six voices from its name and its body. A page is: where it finds itself, then something it remembers,
// then what it has to say about its dream, and now and then its star or its name. The same ball with the same history says the
// same thing (no dice), and what was said lately is left alone while there is anything else to say.
// Watch out: story.saved counts every time it came back when it looked gone (somebody else may have done the saving).
// No drawing in here. catching.js shows the page.
import { storyOf } from './bond.js';
import { level } from './ui.js';
import { PLACES } from './places.js';
import { dreamOf } from './secrets.js';
import { entryOf } from './balls/catalogue.js';
import { VOICES, NAMED, FAV } from './goodbye-lines.js';

const WORD = ['', 'once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times', 'nine times'], // prettier-ignore
  SMALL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'],
  KEPT = 60 /* lines remembered as heard */,
  LONG = 110 /* words on a page, about */,
  town = (id) => PLACES[id]?.title || 'this place';
const words = {
  times: (n) => WORD[n] || `${n} times`,
  num: (n) => SMALL[n] || String(n),
  cap: (t) => t[0].toUpperCase() + t.slice(1),
  list: (l) => (l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`),
};

/* a name that says who is talking, before the body does */
const BY_NAME = [
  ['grand', /\b(jefa|jefe|contessa|king|queen|duke|sir|se[ñn]ora?|princess|prince|lady|baron|empress|royal|boss|captain|majesty)\b/i], // prettier-ignore
  ['quick', /(speed|flash|turbo|zoom|bolt|rapid|racer|vroom|dash|quick)/i],
  ['heavy', /\b(rock|rocky|boulder|tank|brick|chunk|chonk|anvil)\b/i],
  ['light', /(bubble|feather|cloud|fluff)/i],
  ['old', /\b(grandma|grandpa|granny|nana|abuela|abuelo|old)\b/i],
];
/** which of the six a ball talks in */
export function voiceOf(d) {
  const named = BY_NAME.find(([, r]) => r.test(d.name || ''));
  if (named) return named[0];
  const e = entryOf(d),
    { weight, size } = e.stats;
  if (d.kind === 'mended' || d.trait === 'tired') return 'old';
  if (weight >= 70 || d.trait === 'big') return 'heavy';
  if (weight <= 24) return 'light';
  if (size <= 30 || d.trait === 'tiny' || d.trait === 'lively') return 'quick';
  return 'plain';
}
const FAMILY = [
  ['royal', BY_NAME[0][1]],
  ['painter', /(michel|leonard|raphael|raffael|botticel|donatel|picasso|frida|gogh|monet)/i],
  ['sport', /(messi|neymar|ronaldo|pel[eé]\b|champ|jordan)/i],
  ['wheels', /\b(truck|tank|bus|car|tractor|train|taxi|bike|lorry)\b/i],
  ['animal', /\b(cat|kitty|dog|puppy|frog|bear|fish|bird|bluebird|turtle|dino|dinosaur|shark|bunny|elephant|tiger|lion|whale|duck|pig|snail)\b/i], // prettier-ignore
  ['sky', /\b(moon|star|luna|sol|planet|mercury|venus|callisto|mars|jupiter|saturn|comet|sun)\b/i],
  ['water', /\b(sea|wave|nemo|splash|river|ocean|marina)\b/i],
  ['food', /(pickle|empanad|plum|tofu|bun\b|taco|noodle|bean|loaf|biscuit|crumb|olive|avocad|dumpling|berry|melon|tangerine|mango|cookie|potato|cheese|egg|soup|pepper)/i], // prettier-ignore
  ['person', /\b(gerald|kevin|steve|bob|susan|doug|carol|gary|linda|dave|frank|nancy|bill|larry|brenda)\b/i],
];
export const familyOf = (d) => FAMILY.find(([, r]) => r.test(d.name || ''))?.[0];

/* where a ball finds itself: [which kind of where, how to say it] */
const WAYS = {
  gutter: ['under', 'down the gutter'],
  drain: ['under', 'down the drain'],
  cellar: ['under', 'down in a cellar'],
  well: ['under', 'down the window well'],
  over: ['high', 'up over the houses'],
  bus: ['moving', 'on the roof of the 802'],
  tuk: ['moving', 'on the back seat of a tuk-tuk'],
  boat: ['moving', 'on a longtail boat'],
  mobile: ['moving', 'on the escalator'],
  larder: ['among', 'in with the empanadas'],
  soup: ['among', 'in the noodle soup'],
  fumo: ['among', 'in the soup'],
  pond: ['among', 'with the temple turtles'],
  cat: ['among', 'with the cat'],
  chute: ['among', 'in the wash'],
  laundry: ['among', 'in a basket of washing'],
  crushed: ['flat', 'in the road'],
  abandoned: ['left', ''],
  claimed: ['taken', ''],
  relic: ['rome', 'on a cushion in the courtyard by the Sistine Chapel'],
};
export function whereIs(d, c) {
  if (c.gift) return ['gift', ''];
  if (c.how === 'sea')
    return c.place === 'valparaiso'
      ? ['water', 'out in the sea']
      : c.place === 'bangkok'
        ? ['water', 'in the canal']
        : ['gone', ''];
  if (c.how === 'chapel')
    return ['rome', (c.yard ?? d.yard) ? 'in the courtyard, by the orange trees' : 'behind a post, under a painted ceiling']; // prettier-ignore
  return WAYS[c.how] || ['gone', ''];
}

const hash = (t) => {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return h >>> 0;
};
/** one line out of a pool: true of this ball, not heard lately, and always the same one for the same ball.
 *  heard: ids already used, oldest first. Returns [id, text], or null. Nothing is marked as heard here: see heardNow */
export function pick(pool, x, d, slot, heard) {
  const fits = pool.filter((l) => !l[2] || l[2](x));
  if (!fits.length) return null;
  const fresh = heard ? fits.filter((l) => !heard.includes(l[0])) : fits,
    line = fresh.length
      ? fresh[hash(`${d.id ?? `${d.name}/${d.seed}`}/${slot}`) % fresh.length]
      : /* all heard: the one heard longest ago */
        fits.reduce((a, b) => (heard.lastIndexOf(b[0]) < heard.lastIndexOf(a[0]) ? b : a));
  return [line[0], line[1](x)];
}
const heardNow = (heard, id) => {
  if (!heard) return;
  heard.push(id);
  if (heard.length > KEPT) heard.splice(0, heard.length - KEPT);
};

/** what the lines may know. c: see story() */
export function facts(d, c) {
  const s = storyOf(d),
    towns = Object.entries(s.places)
      .sort((a, b) => (a[1].first || 0) - (b[1].first || 0))
      .map(([id]) => town(id)),
    best = s.shots.find((q) => q.danger >= 5);
  return {
    ...words,
    name: d.name || '',
    at: whereIs(d, c)[1],
    town: town(c.place),
    n: s.bounces,
    days: s.days || 0,
    saved: s.saved || 0,
    search: s.long > 25 ? Math.round(s.long) : 0,
    grate: !!s.quiet?.grate,
    walked: s.stroll > 60 ? Math.round(s.stroll) : 0,
    towns,
    shot: best && { t: best.t, town: town(best.place) },
    wish: c.dream && !d.dreamed ? c.dream : d.dreamed || c.gift ? dreamOf(d)?.t || '' : '',
    secret: s.secret?.t || '',
    tries: s.tries || 0,
  };
}

/** which things it can remember, by how well it knew you */
export function memories(d, x) {
  if (level(d.bond) < 1) return ['short'];
  const k = ['days'];
  if (x.saved || x.grate || x.search) k.push('rescued');
  if (x.walked) k.push('walked');
  if (x.shot) k.push('dared');
  if (x.towns.length > 1) k.push('travelled');
  return k;
}

const count = (t) => t.split(/\s+/).length;
/** the whole of what the ball says.
 *  c: { how, place, dream (told and not come true, or null), fav, gift: it went where it wanted to, yard, heard } */
export function story(d, c) {
  const s = storyOf(d),
    x = facts(d, c),
    voice = VOICES[voiceOf(d)],
    [where] = whereIs(d, c),
    close = level(d.bond),
    used = [];
  const take = (pool, slot, most) => {
    const p = pick(pool, x, d, slot, c.heard);
    if (!p || (most && used.join(' ').length && count(used.join(' ')) + count(p[1]) > most)) return '';
    heardNow(c.heard, p[0]);
    used.push(p[1]);
    return p[1];
  };
  const open = take(voice[where], 'open'),
    dream =
      c.dream && !d.dreamed
        ? 'told'
        : d.dreamed && x.wish && where !== 'gift'
          ? 'reached'
          : !d.dream && s.said && x.secret && close >= 3
            ? 'secret'
            : null,
    token = where === 'gift' || c.how === 'relic' ? voice.token.trim() : '',
    wish = dream ? pick(voice[dream], x, d, 'dream', c.heard) : null,
    room = LONG - count(open) - (wish ? count(wish[1]) : 0) - (token ? count(token) : 0),
    /* a ball that knew you remembers the thing that happened less often, if it has one */
    kinds = memories(d, x),
    rare = kinds.filter((k) => k !== 'days'),
    pool = (rare.length ? rare : kinds).flatMap((k) => voice[k]),
    past = pick(pool, x, d, 'past', c.heard) || pick(voice.days, x, d, 'past', c.heard);
  const out = [open];
  if (past && count(past[1]) <= room) heardNow(c.heard, past[0]), out.push(past[1]);
  if (wish) heardNow(c.heard, wish[0]), out.push(wish[1]);
  used.length = 0;
  used.push(...out);
  const family = familyOf(d),
    extra =
      (c.fav && take(FAV, 'fav', LONG - count(token || 'a'))) ||
      /* there is one line for each kind of name, so not again until it has been a while */
      (family && !c.heard?.includes(NAMED[family][0][0]) && take(NAMED[family], 'name', LONG - count(token || 'a'))) ||
      '';
  return [...out, extra, token].filter(Boolean).join(' ');
}
