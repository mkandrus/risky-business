// The family's own balls, from their photos of the 2015 trip: 24 of the kinds in the catalogue, each with the name its first owner gave it.
// And Mercury, Callisto and Grandma's Bluebird, who joined at Christmas 2026.
// Whoever plays with others may borrow any of them. A borrowed one is `house: true`: it is in nobody's save, can't be lost and doesn't change.
//
//   family()        all of them, always the same objects
//   familyBall(id)  one of them, or undefined
import { BALLS } from './catalogue.js';
import { makeBall } from './odds.js';
let all = null;
export const family = () =>
  (all ||= BALLS.filter((e) => e.names)
    .sort((a, b) => (a.joined || 0) - (b.joined || 0)) // whoever came later stands at the end: the others keep their numbers, and so their looks
    .map((e, i) => ({
      ...makeBall(e, { seed: 2015 + i, from: 'The family' }),
      id: 'fam-' + e.id,
      name: e.names[0],
      house: true,
      got: 0,
    })));
export const familyBall = (id) => (typeof id === 'string' ? family().find((b) => b.id === id) : undefined);
