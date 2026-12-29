// The two sides of knowing a ball: risk (what you dared together) and familiarity (bouncing it every day, countries shared).
// `bond` is both added up. Only the risk half is stored (story.risk); the rest of `bond` is familiarity, so a plain `d.bond += 1`
// anywhere in the game means "a little more familiar". Nothing in here draws or needs the game.
import { level } from './ui.js';
import { PLACES } from './places.js';
import { perkEffects } from './balls/perks.js';

/** the ball's own history. Balls from before there was one start theirs now */
export const storyOf = (d) =>
  (d.story ||= { since: Date.now(), bounces: 0, secs: 0, brave: 0, places: {}, shots: [], close: [], recent: [] });
/** { risk, known }. A ball from before the split was given half of each */
export function sides(d) {
  const s = storyOf(d);
  s.risk = Math.min(d.bond, s.risk ?? d.bond / 2);
  return { risk: s.risk, known: d.bond - s.risk };
}
/** balls want different things from you. It is in how they were made, so it never changes */
export const NATURES = [
  { id: 'easy', t: 'Comes along, whatever you two do', risk: 1, known: 1 },
  { id: 'daring', t: 'Wants to be thrown where it matters', risk: 1.35, known: 0.65 },
  { id: 'homely', t: 'Would rather walk with you than be thrown', risk: 0.65, known: 1.35 },
];
export const natureOf = (d) => NATURES[Math.abs(Math.floor(d.seed || 0)) % NATURES.length];
export function grow(d, { risk = 0, known = 0 }) {
  if (d.house) return; // borrowed from the family: the same for everybody, always
  const n = natureOf(d),
    was = level(d.bond);
  sides(d);
  d.story.risk += risk * n.risk;
  d.bond += risk * n.risk + known * n.known;
  const now = level(d.bond);
  if (now > was) {
    const part = d.bond > 0 ? d.story.risk / d.bond : 0.5,
      lean = part > 0.67 ? 2 : part < 0.33 ? 0 : 1;
    d.story.lvlLean ||= {};
    for (let k = was + 1; k <= now; k++) d.story.lvlLean[k] ??= lean;
  }
}

/** how far you see into its bounces comes from familiarity, and how often the world gives it back from risk. 0 to 4 each */
export const seeing = (d) => Math.min(4, level(2 * sides(d).known) + (perkEffects(d).sight || 0));
export const luckOf = (d) => Math.min(4, level(2 * sides(d).risk) + (perkEffects(d).grit || 0));
const NAMES = [
  /* mostly familiar, both, mostly risk */
  ['Just met', 'Just met', 'Just met'],
  ['A familiar face', 'Getting to know each other', 'A wild fling'],
  ['Daily driver', 'Travel buddies', 'Partners in crime'],
  ['Old friends', 'Best friends', 'Thick as thieves'],
  ['Part of you', 'Family', 'Ride or die'],
];
export function relation(d) {
  const s = storyOf(d),
    { risk } = sides(d),
    part = d.bond > 0 ? risk / d.bond : 0.5;
  /* a name you were given holds until the balance has clearly changed */
  if (s.lean === undefined || (s.lean === 2 ? part < 0.58 : s.lean === 0 ? part > 0.42 : part > 0.72 || part < 0.28))
    s.lean = part > 0.67 ? 2 : part < 0.33 ? 0 : 1;
  return NAMES[level(d.bond)][s.lean];
}

/** the same trick again and again means less each time */
export function freshness(st, key) {
  const n = st.recent.filter((q) => q === key).length;
  st.recent = [...st.recent, key].slice(-12);
  return 1 / (1 + 0.6 * n);
}
/** what one throw is worth. Danger is risk, style makes you familiar, and a brave miss still counts. Most throws are not dangerous at all
 *  (danger.js), so every catch brings the two of you a little closer by itself */
export const worth = ({ style = 0, danger = 0, called = false, ok = true, fresh = 1 }) =>
  ok
    ? { risk: 0.5 * danger * fresh, known: ((called ? 0.4 : 0.16) * style + 0.6) * fresh }
    : { risk: danger >= 3 ? 0.25 * danger * fresh : 0, known: 0 };
/** familiarity from simply being around: a bounce, one of a walking pattern (tap standing still, step on the move; less as the day goes on), a minute in your hand, another day, another country */
export const EVERYDAY = { bounce: 0.12, tap: 0.05, step: 0.13, throwMost: 1, minute: 0.5, day: 3, country: 6 };
/** the first catch this dangerous (dangerStep 3) is something neither of you forgets */
export const BRAVE = 5,
  FIRST = 5;

const countryOf = (id) => (PLACES[id]?.from || id).split(', ').pop();
export const countries = (d) => [
  ...new Set(
    Object.keys(storyOf(d).places)
      .filter((id) => !PLACES[id]?.through)
      .map(countryOf),
  ),
];

/** what still has to happen before it trusts you with its dream. Empty: it is ready to tell.
 *  Danger opens it, and so do two quiet things that take care: see `quiet` in story.js */
export function untold(d) {
  const s = storyOf(d),
    l = [],
    calm = Object.keys(s.quiet || {}).length;
  if (level(d.bond) < 2) l.push('get to know it better');
  if (countries(d).length < 2) l.push('bounce it in a second country');
  if ((s.top || 0) < BRAVE && calm < 2)
    l.push(
      calm
        ? 'share one more quiet thing, or dare something very risky together'
        : 'dare something very risky together, or share two quiet things: a long walk without it getting away, going back for it, looking until you find it',
    );
  return l;
}
