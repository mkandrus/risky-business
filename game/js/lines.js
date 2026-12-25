// Words and lists several files share: what Juno and Teo say, what balls dream of, and the dares.
import { covers } from './parts.js';
import { PLACES } from './places.js';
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
