// In Adventure you begin in Valparaíso, and every other town has to be earned along a braided 5-tier path:
// stamp a town (beat its boss, or finish 60% of its dares) to open the route beyond it, then pay its fare once.
// Freeplay and playing online ask nothing (the rule `fares` in modes.js). Rome has no price in coins: it takes the ball you bring.
//
// Another season of a town (`version` in its entry) costs a little more, once, and only for whoever has the town itself.
//
//   tierOf(id)           0..4 tier along the world trajectory
//   isStamped(save, id)  boss beaten or >=60% of town dares finished
//   isReachable(save, id) may you unlock this town now?
//   isOpen(save, id)     may you go there?          openTown(save, id)   pays. False: unreachable or not enough coins
//   within(save, was)    a reachable town the coins have just become enough for, or undefined
import { PLACES, TOWNS, sameAs, seasonOf, townOf, versionsOf } from './places.js';
export const HOME = 'valparaiso',
  TIER = {
    valparaiso: 0,
    bangkok: 1,
    alley: 1,
    mexico: 2,
    perugia: 2,
    malibu: 3,
    orem: 3,
    snowhouse: 4,
    anatolia: 4,
  },
  REQUIRES = {
    valparaiso: [],
    bangkok: [],
    alley: [],
    mexico: ['bangkok'],
    perugia: ['alley'],
    malibu: ['mexico'],
    orem: ['perugia'],
    snowhouse: ['orem'],
    anatolia: ['malibu', 'snowhouse'],
  },
  FARE = {
    bangkok: 20,
    alley: 25,
    mexico: 30,
    perugia: 35,
    malibu: 40,
    orem: 45,
    snowhouse: 50,
    wedding: 15 /* a version of the snow house: only on top of the snow house itself */,
    anatolia: 55,
  };
const keyOf = (id) => sameAs(townOf(id));
export const tierOf = (id) => {
  const t = keyOf(id);
  return Object.hasOwn(TIER, t) ? TIER[t] : 0;
};
/** saves from before this: wherever you have been stays open */
const been = (s) =>
  TOWNS.filter(
    (id) =>
      id === HOME ||
      s.at === id ||
      s.scouted?.[id] ||
      s.found?.[id]?.length ||
      s.balls.some((b) => [b.born, b.wait?.at, b.lostAt].some((q) => q && sameAs(q) === id) || b.story?.places?.[id]),
  );
export const opened = (s) => (s.open ||= been(s));
const version = (id) => !!PLACES[id]?.version && !PLACES[id].inside;
export const fareOf = (id) => (TOWNS.includes(id) || version(id) ? (FARE[id] ?? 0) : 0);
export const isOpen = (s, id) => {
  id = seasonOf(id) || PLACES[id]?.inside || id; // whoever may be in the garden may go into the house
  if (s.free) return true;
  if (version(id) && !isOpen(s, sameAs(id))) return false;
  return !fareOf(id) || opened(s).includes(id);
};
export function isStamped(s, id) {
  const t = keyOf(id);
  if (s?.adv?.towns?.[t]?.boss?.done) return true;
  const dares = PLACES[t]?.dares || [];
  if (!dares.length) return false;
  const need = Math.ceil(dares.length * 0.6);
  let done = 0;
  for (const d of dares) if (s?.dares?.[d[0]]) done++;
  return done >= need;
}
export function isReachable(s, id) {
  if (s?.free) return true;
  if (isOpen(s, id)) return true;
  if (version(id)) return isOpen(s, sameAs(id));
  const req = REQUIRES[keyOf(id)];
  if (!req || !req.length) return true;
  return req.some((p) => isStamped(s, p));
}
export function missingParents(s, id) {
  if (isReachable(s, id)) return [];
  if (version(id) && !isOpen(s, sameAs(id))) return [sameAs(id)];
  return (REQUIRES[keyOf(id)] || []).filter((p) => !isStamped(s, p));
}
export const maxOpenedTier = (s) => TOWNS.reduce((m, id) => (isOpen(s, id) ? Math.max(m, tierOf(id)) : m), 0);
export function openTown(s, id) {
  if (isOpen(s, id)) return true;
  if (!isReachable(s, id)) return false;
  if (s.coins < fareOf(id) || (version(id) && !isOpen(s, sameAs(id)))) return false;
  s.coins -= fareOf(id);
  opened(s).push(id);
  return true;
}
export const within = (s, was) =>
  [...TOWNS, ...TOWNS.filter((id) => isOpen(s, id)).flatMap((id) => versionsOf(id).slice(1))].find(
    (id) => !PLACES[id].wip && !isOpen(s, id) && isReachable(s, id) && was < fareOf(id) && s.coins >= fareOf(id),
  );
