// What is said when a ball is gone. The words are in goodbye-lines.js: a good many for each kind of time the two of you had.
// This picks one that is true of this ball. The same ball with the same history hears the same thing (no dice), and what was
// said lately is left alone while there is anything else to say.
// Watch out: story.saved counts every time it came back when it looked gone (somebody else may have done the saving), not only water,
// and story.grate counts falling in. Getting it up again is story.quiet.grate.
// No drawing in here. catching.js shows the page.
import { storyOf } from './bond.js';
import { level } from './ui.js';
import { PLACES } from './places.js';
import { dreamOf } from './secrets.js';
import { STORY, EXTRA, HOW, LAST } from './goodbye-lines.js';

const WORD = ['', 'once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times', 'nine times'], // prettier-ignore
  SMALL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'],
  KEPT = 60 /* lines remembered as heard */,
  town = (id) => PLACES[id]?.title || 'town';
const words = {
  times: (n) => WORD[n] || `${n} times`,
  num: (n) => SMALL[n] || String(n),
  cap: (t) => t[0].toUpperCase() + t.slice(1),
  list: (l) => (l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`),
};

const hash = (t) => {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return h >>> 0;
};
/** one line out of a pool: true of this ball, not heard lately, and always the same one for the same ball.
 *  heard: ids already used, oldest first. The one used is added to it */
export function pick(pool, x, d, slot, heard) {
  const fits = pool.filter((l) => !l[2] || l[2](x));
  if (!fits.length) return '';
  const fresh = heard ? fits.filter((l) => !heard.includes(l[0])) : fits,
    line = fresh.length
      ? fresh[hash(`${d.id ?? `${d.name}/${d.seed}`}/${slot}`) % fresh.length]
      : /* all heard: the one heard longest ago */
        fits.reduce((a, b) => (heard.lastIndexOf(b[0]) < heard.lastIndexOf(a[0]) ? b : a));
  if (heard) {
    heard.push(line[0]);
    if (heard.length > KEPT) heard.splice(0, heard.length - KEPT);
  }
  return line[1](x);
}

/** what the lines may know. c: see story() */
export function facts(d, c) {
  const s = storyOf(d),
    towns = Object.entries(s.places)
      .sort((a, b) => (a[1].first || 0) - (b[1].first || 0))
      .map(([id]) => town(id)),
    best = s.shots.find((q) => q.danger >= 5),
    x = {
      ...words,
      name: d.name,
      n: s.bounces,
      days: s.days || 0,
      saved: s.saved || 0,
      search: s.long > 25 ? Math.round(s.long) : 0,
      grate: !!s.quiet?.grate,
      waited: s.waited ? town(s.waited) : '',
      walked: s.stroll > 60 ? Math.round(s.stroll) : 0,
      row: s.rhythm || 0,
      shot: best && { t: best.t, town: town(best.place) },
      towns,
      marks: !!d.scuffs?.length,
      machine: !d.parent && !c.parent && !d.house,
      /* not left somewhere, taken home by somebody, or gone up */
      lost: !c.gift && !['abandoned', 'claimed', 'relic'].includes(c.how),
      hint: s.hint || '',
      wish: c.dream && !d.dreamed ? c.dream : d.dreamed ? dreamOf(d)?.t : '',
      tries: s.tries || 0,
      parent: c.parent?.name || '',
    };
  x.things = [
    x.days > 1 && `${x.num(x.days)} different days`,
    towns.length > 1 && `the streets of ${x.list(towns)}`,
    x.walked && `${x.walked} metres of walking without letting it get away`,
    x.shot && `“${x.shot.t}”, which you landed in ${x.shot.town}`,
    x.saved && (x.saved === 1 ? 'the time it looked gone and came back' : `the ${x.num(x.saved)} times it looked gone and came back`), // prettier-ignore
    x.waited && `the day you went back to ${x.waited} for it`,
  ].filter(Boolean);
  return x;
}

/** which kind of time it was. The same names as in STORY */
export function kind(d, c) {
  const x = facts(d, c),
    like = storyOf(d).like;
  if (level(d.bond) < 1) return like > 0.8 ? 'wanted' : x.n > 1 ? 'few' : 'hardly';
  if (level(d.bond) >= 2 && x.things.length >= 4) return 'great';
  if (x.saved || x.grate || x.search) return 'rescued';
  if (x.walked) return 'walked';
  if (x.shot) return 'dared';
  if (x.towns.length > 1) return 'travelled';
  return x.days > 1 ? 'days' : 'begun';
}

/** the passage about you two.
 *  c: { how, place, dream (told and not come true, or null), fav, parent: ball or null, gift: it went where it wanted to, heard } */
export function story(d, c) {
  const s = storyOf(d),
    x = facts(d, c),
    close = level(d.bond),
    out = [],
    say = (pool, slot) => out.push(pick(pool, x, d, slot, c.heard));
  const again = !!c.parent && c.parent.lostAt === c.place && c.parent.state === c.how;
  if (again) say(EXTRA.again, 'again');
  else if (c.parent) say(EXTRA.child, 'child');
  /* "lost here too" is the whole story for a ball that had one with you */
  if (close < 1 || !again) say(STORY[kind(d, c)], 'story');
  const dream =
    c.dream && !d.dreamed
      ? 'told'
      : d.dreamed && dreamOf(d)
        ? 'reached'
        : !d.dream && s.said && s.secret
          ? 'unsaid'
          : null;
  if (s.like !== undefined && s.like < 0.1 && close >= 2 && !dream && !again) say(EXTRA.shrug, 'shrug');
  if (dream) say(EXTRA[dream], 'dream');
  if (c.fav) say(EXTRA.fav, 'fav');
  if (c.how === 'abandoned') say(EXTRA.gaveup, 'gaveup');
  return out.filter(Boolean).join(' ');
}

/** what you were doing. k: { kind: 'stroll' | 'dare' | 'match' | 'throw', danger, shot, n, lay, heard } */
export function how(d, k = {}) {
  const which = k.lay
    ? 'lay'
    : ['stroll', 'dare', 'match'].includes(k.kind)
      ? k.kind
      : k.shot
        ? 'called'
        : k.danger >= 3
          ? 'danger'
          : 'plain';
  return pick(HOW[which], { ...words, n: storyOf(d).bounces, k: k.n || 0, shot: k.shot || '' }, d, 'how', k.heard);
}

/** one more line, or none. A ball that knew you needs nothing after its story. gift: it went where it had wanted to go */
export function last(d, k = {}, gift) {
  const close = level(d.bond);
  if (gift) return pick(close >= 3 ? LAST.giftClose : LAST.gift, words, d, 'last', k.heard);
  if (close >= 2 || !k.touched || k.touched === 'something') return '';
  return pick(LAST.touched, { ...words, touched: k.touched }, d, 'last', k.heard);
}
