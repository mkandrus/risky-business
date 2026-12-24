// Words and lists several files share: what Juno and Teo say, what balls dream of, and the dares.
import { covers } from './parts.js';
import { PLACES } from './places.js';
/** what a ball can wish for. Its trick wakes up when the dream comes true. The last three it does not come
 * home from, so that one never gets to use it. That is meant to be so */
export const DREAMS = [
  { id: 'bell', t: 'to ring a bell' },
  { id: 'steps', t: 'to bounce down fifteen steps' },
  { id: 'far', t: 'to fly twenty metres' },
  { id: 'funi', t: 'to hit something moving' },
  { id: 'three', t: 'to touch four things' },
  { id: 'sea', t: 'to float away' },
  { id: 'bus', t: 'to hitch a ride' },
  { id: 'chapel', t: 'to live in Rome' },
];
export const dreamText = (d) => DREAMS.find((q) => q.id === d?.dream)?.t || '';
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
