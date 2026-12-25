// New bodies or the old ones: add ?oldbody to the address to play with the old ones and compare
import { Actor as Old } from '../people.js';
import { Actor } from './actor.js';
import { WAYS } from './poses.js';
export const OLD = new URLSearchParams(location.search).has('oldbody');
/** data: what the old body is made from. phys: the place, so feet and hands can find it. who: their file in cast/ (look, moves, hand) */
export const newActor = (data, id, phys, who) => {
  if (OLD) return new Old(data, id);
  const a = new Actor({ look: who?.look || id, id, moves: WAYS[who?.id] || who?.moves, hand: who?.hand });
  a.phys = phys;
  return a;
};
