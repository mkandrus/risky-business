// In Adventure you begin in Valparaíso, and every other town has to be earned: you pay for the way there once, and from then on it is open.
// Freeplay and playing online ask nothing (the rule `fares` in modes.js). Rome has no price in coins: it takes the ball you bring.
//
//   isOpen(save, id)     may you go there?          openTown(save, id)   pays. False: not enough coins
//   within(save, was)    a town the coins have just become enough for, or undefined
import { PLACES, TOWNS } from './places.js';
export const HOME = 'valparaiso',
  FARE = {
    bangkok: 20,
    alley: 25,
    mexico: 30,
    perugia: 35,
    malibu: 40,
    orem: 45,
    snowhouse: 50,
    wedding: 50,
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
      s.balls.some((b) => b.born === id || b.wait?.at === id || b.lostAt === id || b.story?.places?.[id]),
  );
export const opened = (s) => (s.open ||= been(s));
export const fareOf = (id) => (TOWNS.includes(id) ? (FARE[id] ?? 0) : 0);
export const isOpen = (s, id) => {
  id = PLACES[id]?.inside || id; // whoever may be in the garden may go into the house
  return s.free || !fareOf(id) || opened(s).includes(id);
};
export function openTown(s, id) {
  if (isOpen(s, id)) return true;
  if (s.coins < fareOf(id)) return false;
  s.coins -= fareOf(id);
  opened(s).push(id);
  return true;
}
export const within = (s, was) =>
  TOWNS.find((id) => !PLACES[id].wip && !isOpen(s, id) && was < fareOf(id) && s.coins >= fareOf(id));
