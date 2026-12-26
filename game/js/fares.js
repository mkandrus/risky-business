// In Adventure you begin in Valparaíso, and every other town has to be earned: you pay for the way there once, and from then on it is open.
// Freeplay and playing online ask nothing (the rule `fares` in modes.js). Rome has no price in coins: it takes the ball you bring.
//
// Another season of a town (`version` in its entry) costs a little more, once, and only for whoever has the town itself.
//
//   isOpen(save, id)     may you go there?          openTown(save, id)   pays. False: not enough coins
//   within(save, was)    a town the coins have just become enough for, or undefined
import { PLACES, TOWNS, sameAs, seasonOf, versionsOf } from './places.js';
export const HOME = 'valparaiso',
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
export function openTown(s, id) {
  if (isOpen(s, id)) return true;
  if (s.coins < fareOf(id) || (version(id) && !isOpen(s, sameAs(id)))) return false;
  s.coins -= fareOf(id);
  opened(s).push(id);
  return true;
}
export const within = (s, was) =>
  [...TOWNS, ...TOWNS.filter((id) => isOpen(s, id)).flatMap((id) => versionsOf(id).slice(1))].find(
    (id) => !PLACES[id].wip && !isOpen(s, id) && was < fareOf(id) && s.coins >= fareOf(id),
  );
