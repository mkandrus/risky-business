// The airport between all cities: which of your balls you see there on a trip, and what became of the ones you left. Plain data, no drawing.
// terminal.js is the room it happens in. node assets-src/transit/baggage.mjs prints how often things happen.
import { story } from '../goodbyes.js';
import { dreamOf, isRelic } from '../secrets.js';
import { storyOf } from '../bond.js';
import { level } from '../ui.js';
import { PLACES } from '../places.js';
export const STAYS = 0.7 /* how often a ball is still where you left it, each time you go back there */,
  KEEPS = 0.4 /* how often somebody stands at the carousel with one of yours, on a trip while you have a ball lying anywhere */,
  PASSING = 2; /* most balls that were lost for good you come across on one trip */

/** balls: { id, name, state, wait: { at, grate, office } }, as in the save. to: where you are flying. lost(b): is it lost for good? rnd: seeded, please.
 *  stays, moved: the balls in the town you fly to, still there or missing for this visit. claimed: at most one, from any town, in somebody's hand.
 *  In the town you fly to it is always one of the missing, or STAYS would not be true. So with a single ball left, and left exactly there, it happens
 *  as often as that ball is missing: 30%. Under a grate nobody can take it, one you left just before this trip (fresh) nobody has found yet, and what a station keeps in its lost property (office) is no business of ours */
export function terminal(balls, to, lost, rnd) {
  const seen = { stays: [], moved: [], claimed: [], passing: [] },
    out = balls.filter((b) => b.state === 'left' && b.wait && !b.wait.office),
    here = out.filter((b) => b.wait.at === to),
    free = here.filter((b) => !b.wait.grate).length,
    away = out.filter((b) => b.wait.at !== to && !b.wait.grate && !b.wait.fresh);
  for (const b of here) seen[b.wait.grate || rnd() < STAYS ? 'stays' : 'moved'].push(b);
  const pool = seen.moved.length ? seen.moved : away,
    /* balls elsewhere can always be the one. Without any, only the trips on which something is missing count, so it must happen more often on those */
    odds = away.length ? KEEPS : Math.min(1, KEEPS / (1 - STAYS ** free || 1));
  if (pool.length && rnd() < odds) {
    const b = pool[Math.floor(rnd() * pool.length)];
    seen.claimed.push(b);
    seen.moved = seen.moved.filter((q) => q !== b);
  }
  const l = balls.filter(lost);
  while (l.length && seen.passing.length < PASSING && rnd() < 0.5)
    seen.passing.push(l.splice(Math.floor(rnd() * l.length), 1)[0]);
  return seen;
}

const knows = (b) => level(b.bond) >= 1,
  town = (id) => PLACES[id]?.title || 'somewhere',
  cap = (s) => s[0].toUpperCase() + s.slice(1),
  pick = (l, rnd) => l[Math.floor(rnd() * l.length)];
/** gone for good, and you would know it if you saw it. Relics stay in Rome, abandoned ones are in the office, and what a tire did can't be on a carousel */
export const lostForGood = (b) =>
  knows(b) &&
  !['pocket', 'left', 'relic', 'abandoned', 'chapel', 'crushed'].includes(b.state) &&
  !b.puddle &&
  !isRelic(b);

/** You set off for a town: decide what became of the balls you left, and note it down. { stays, moved, claimed, passing }
 *  wait.away: missing for this visit. It is decided again on every trip, and forgotten as soon as you go anywhere else.
 *  The one somebody has is not gone yet: that is up to you, in the hall (terminal.js) */
export function setOut(save, to, rnd = Math.random) {
  comeBack(save);
  const seen = terminal(save.balls, to, lostForGood, rnd);
  for (const b of seen.moved) b.wait.away = true;
  for (const b of save.balls) if (b.wait) delete b.wait.fresh;
  return seen;
}
/** what somebody moved is back where it was */
export const comeBack = (save) => save.balls.forEach((b) => b.wait?.away && delete b.wait.away);
/** somebody else has it now. how: how that came about, if it didn't just go round until somebody took it */
export function claim(save, b, how = 'You had left it, and it went round on the belt until somebody picked it up.') {
  b.lostAt = b.wait?.at || save.at;
  const w = !b.dreamed && dreamOf(b);
  b.bye = `${how} ${story(b, {
    how: 'claimed',
    heard: (save.heard ||= []),
    place: b.lostAt,
    dream: w ? w.t : null,
    fav: save.fav === b.id,
    parent: (b.parent && save.balls.find((q) => q.id === b.parent.id)) || b.parent || null,
  })}`;
  b.state = 'claimed';
  b.left = Date.now();
  delete b.wait;
  if (save.fav === b.id) save.fav = null;
}
/** the balls you may put up against somebody: only one that knows you */
export const stakes = (save) => save.balls.filter((b) => b.state === 'pocket' && !b.house && knows(b));

// ---------- the departures board ----------
const WENT = {
  gutter: 'Under the city',
  bus: 'The last stop of the 802',
  larder: 'The inside of an empanada',
  chute: 'The wash',
  tuk: 'Away, by tuk-tuk',
  boat: 'Up the river',
  pond: 'The temple turtles',
  soup: 'The noodle soup',
  cellar: 'A wine cellar',
  mobile: 'The end of the escalator',
  cat: 'The cat',
  drain: 'Down the drain',
  claimed: 'Somebody else’s home',
};
/** a dream as a place you could fly to */
export function destination(w) {
  if (w.cost === 'sea') return 'The sea';
  if (w.cost === 'chapel') return 'The Sistine Chapel';
  if (w.cost) return WENT[w.ride] || 'Away, and never look back';
  const at = w.place && town(w.place),
    /* the thing itself, out of the sentence the ball told you */
    it = at && w.t.match(new RegExp(`(?:off|what|hello to|into|ride) (.+?),? (?:with you, )?in ${at}`))?.[1];
  if (['touch', 'into', 'rode'].includes(w.deed) && it) return `${cap(it)}, ${at}`;
  switch (w.deed) {
    case 'ocean':
      return 'The ocean, and back';
    case 'see':
      return at;
    case 'home':
      return `The machine in ${at}`;
    case 'again':
      return `That day in ${at}`;
    case 'mark':
      return `A certain spot in ${at}`;
    case 'parent':
      return 'Rome, family visit';
    case 'far':
      return `${w.n} metres away, and back`;
    case 'high':
      return 'Up on a roof';
    case 'steps':
      return 'The bottom of the steps';
    case 'walk':
    case 'stroll':
      return 'A long walk';
    case 'found':
      return 'Lost, and found';
    case 'win':
      return 'Victory';
    case 'moving':
      return 'Something that moves';
    case 'pair':
      return 'Two things at once';
    case 'count':
      return `${w.n > 3 ? 'Four' : 'Three'} different things`;
  }
  return w.key === 'bell' ? 'Something loud' : w.key === 'noise' ? 'The boombox' : 'Something that moves';
}
const LATE = ['Delayed', 'Delayed again', 'One missing', 'Not today', 'Delayed'];
/** the board: your flight, then flights to where your balls dream of going, and one that has left. { time, to, who, status, kind }.
 *  now: { h, m }. The dreams fly after midnight, at hours that don't exist */
export function flights(save, to, rnd = Math.random, now = { h: 9, m: 25 }) {
  const two = (n) => String(n).padStart(2, '0'),
    mix = (l) =>
      l
        .map((b) => [rnd(), b])
        .sort((a, b) => a[0] - b[0])
        .map((q) => q[1]),
    rows = [{ time: `${two(now.h)}:${two(now.m)}`, to: town(to), who: 'You', status: 'Now boarding', kind: 'real' }],
    bag = mix(save.balls.filter((b) => b.state === 'pocket' || b.state === 'left')),
    told = bag.filter((b) => dreamOf(b)),
    shy = bag.filter((b) => !b.dream && knows(b) && storyOf(b).said),
    gone = mix(save.balls.filter(lostForGood)).slice(0, 1);
  const dreams = [
    ...told.map((b) => ({
      to: destination(dreamOf(b)),
      who: b.name,
      status: b.dreamed ? 'Landed' : pick(LATE, rnd),
      kind: b.dreamed ? 'true' : 'dream',
    })),
    /* you have only noticed something. The board doesn't tell either */
    ...shy.map((b) => ({ to: 'Somewhere', who: b.name, status: 'It won’t say', kind: 'dream' })),
  ].slice(0, 5 - gone.length);
  for (const b of gone)
    dreams.push({
      to: b.state === 'sea' ? cap(PLACES[b.lostAt]?.sea || 'the sea') : WENT[b.state] || 'Out there somewhere',
      who: b.name,
      status: 'Departed',
      kind: 'gone',
    });
  dreams.forEach((r, i) => (r.time = `${25 + i * 2}:${two(5 * Math.floor(rnd() * 12))}`));
  return [...rows, ...dreams];
}

/** One line over the loudspeaker. It pages a ball, never you */
export function announcement(save, seen, rnd = Math.random) {
  const by = (s) =>
      pick(
        save.balls.filter((b) => b.state === s),
        rnd,
      )?.name,
    bag = by('pocket'),
    past = pick(seen?.passing || [], rnd)?.name,
    old = by('abandoned');
  if (past && rnd() < 0.6)
    return pick(
      [
        `Last call for ${past}. Last call for ${past}.`,
        `Would ${past} please come to the information desk. There is nobody there. We only like saying it.`,
      ],
      rnd,
    );
  if (old && rnd() < 0.3) return `${old} is still at unclaimed baggage. This is not an announcement. It is just true.`;
  if (bag)
    return pick(
      [
        `Would ${bag} please stop rolling. This is a moving walkway, not a dare.`,
        `Paging ${bag}. Your passenger is ready.`,
        `${bag} is requested at gate 25, and is asked to bring its own person.`,
        `Would ${bag} please report to security. They only want to hold it for a second.`,
        `A message for ${bag}: the floor here is polished stone. Please don’t get ideas.`,
      ],
      rnd,
    );
  return 'Would a small red ball please come to gate 25. Any small red ball.';
}

// ---------- looking at a ball ----------
/** what it is marked by, in words */
export function scuffs(b) {
  const l = [...new Set((b.scuffs || []).map((q) => q.s))].filter((q) => q && q !== 'something').slice(-4);
  if (!l.length) return 'Not a mark on it yet.';
  return `Scuffed by ${l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0]}.`;
}
/** things you two did, the ones worth telling first: [{ t, place, at }] */
export function memories(b, most = 2) {
  const s = b.story || {},
    shots = (s.shots || []).slice(0, 2).map((q) => ({ ...q, t: `${cap(q.t)}.` })),
    close = [...(s.close || [])].reverse().map((q) => ({ ...q, t: `${q.t}.` })),
    quiet = Object.values(s.quiet || {}).reverse(),
    l = [];
  for (let i = 0; l.length < most && i < 3; i++) l.push(...[shots[i], close[i], quiet[i]].filter(Boolean));
  return l.slice(0, most).map((q) => ({ t: q.t, place: town(q.place), at: q.at }));
}
