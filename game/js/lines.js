// Words and lists several files share: what Juno and Teo say, what balls dream of, and the dares.
import { covers } from './parts.js';
import { PLACES } from './places.js';
export const LINES = {
  juno: {
    idle: [
      'The wall is not your enemy. The wall is information.',
      'I dreamt about the lamp post again.',
      'Doctor Bounce is feeling dangerous today.',
    ],
    call: ['Okay. Watch my wrists.', 'Nobody breathe.', 'I have been thinking about this one since breakfast.'],
    made: ['Clean. So clean.', 'Write that down.', 'Doctor Bounce, you beautiful sphere.'],
    miss: ['The wind. Obviously the wind.', 'He was tired. We move on.', 'That was a warm-up. Legally.'],
    you: ['Okay, that was actually sick.', 'I felt that in my knees.', 'Who taught you that?'],
    youmiss: [
      'It happens to the greats. And to you.',
      'The ball forgives you. I might not.',
      'So close to being cool.',
    ],
  },
  teo: {
    idle: [
      'A bouncy ball is just a planet that believes in itself.',
      'Kevin wants to see the ocean. Kevin does not know about the ocean.',
      'I only play for the love. And for winning.',
    ],
    call: ['This one is for the grandmas on the balcony.', 'I will now do physics.', 'Kevin. Buddy. Trust me.'],
    made: ['Poetry.', 'Kevin! KEVIN!', 'And they said get a real hobby.'],
    miss: ['Kevin has free will.', 'I regret nothing.', 'That shot was ahead of its time.'],
    you: ['My heart. My actual heart.', 'Frame it.', 'Ridiculous. Do it again never.'],
    youmiss: ['A brave shape, though.', 'The street said no.', 'We have all been that throw.'],
  },
};
export const DREAMS = [
  { id: 'bell', t: 'to ring something so loud the whole street looks up', deed: 1 },
  { id: 'steps', t: 'to go down fifteen steps in one throw, and still be caught', deed: 1 },
  { id: 'far', t: 'to fly twenty metres and come home', deed: 1 },
  { id: 'funi', t: 'to bounce off something while it is moving', deed: 1 },
  { id: 'three', t: 'to touch four different things before being caught', deed: 1 },
  { id: 'sea', t: 'to float away and find out where the water goes', deed: 0 },
  { id: 'bus', t: 'to hitch a ride and never look back', deed: 0 },
  { id: 'chapel', t: 'to be left in the Sistine Chapel', deed: 0 },
];
export const DARES = Object.values(PLACES).flatMap((p) => p.dares.map(([id, t, c, pay]) => ({ id, t, c, pay })));
export const NAMES = [
  'Michelangelo',
  'Señor Rebote',
  'Empanada',
  'Gerald',
  'Moon Two',
  'La Jefa',
  'Pickle',
  'Contessa',
  'Bruno',
  'Tiny Tim',
  'Avocado',
  'Hiroshi',
  'Beatriz',
  'Plum',
  'Captain',
];
/** c: the shot, d: the dare, did: how it was thrown and caught, for dares from a certain spot (from, leap, off) */
export const has = (c, d, did = {}) =>
  d.c.hits.every((h, i) => covers(h, c.hits[i])) &&
  c.hits.length >= d.c.hits.length &&
  (!d.c.into || c.into === d.c.into) &&
  (!d.c.from || did.from === d.c.from) &&
  (!d.c.leap || did.leap) &&
  (!d.c.off || did.off === d.c.off) &&
  (!d.c.back || c.back);
