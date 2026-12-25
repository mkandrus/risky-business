// Which body the actors wear: the sculpted one. The stand-in it was animated on is ./mannequin.js, the same from outside
import { makeBody as real } from '../body/body.js';
import { LOOKS } from '../body/wardrobe.js';
/** look: a full look, or { id } for one of the named ones */
export const makeBody = (look) => real(LOOKS[look.id] || look);
