// Long hair is drawn on the head's drawing board, where the head is larger than on the person. To lie on the shoulders it has to know
// where they will be: this turns a point beside the head into the matching point beside the body, and keeps hair out of the shirt.
import { smax } from '../sdf.js';
import { boardOf } from '../../../game/js/body/rig.js';
import { tops } from './tops.js';
import { jackets } from './jackets.js';
const SIZE = 0.8,
  of = (n) => [...tops, ...jackets].find((t) => t.name === n),
  outer = (n) => {
    const { solid, collar } = of(n);
    return collar ? (x, y, z) => Math.min(solid(x, y, z), y > 1.06 ? collar(x, y, z) : 1) : solid;
  },
  tee = outer('tee'),
  rugby = outer('rugby'),
  hoodie = outer('hoodie'),
  own = {};
export const toBody = (x, y, z) => boardOf([x, y, z]);
/** distance to the cloth on the shoulders, on the head's board. thick: a hoodie with its hood is under there as well, or the name of the
 * one top this hair is worn with */
export const cloth = (thick) => (x, y, z) => {
  const q = toBody(x, y, z),
    d =
      typeof thick === 'string'
        ? Math.min(tee(...q), (own[thick] ||= outer(thick))(...q))
        : thick
          ? Math.min(tee(...q), hoodie(...q))
          : Math.min(tee(...q), rugby(...q));
  return d / SIZE;
};
const thin = cloth(false);
/** d: the hair's own distance at that point */
export const lay = (d, x, y, z, on = thin, gap = 0.007) =>
  y > 1.33 || d > 0.05 ? d : smax(d, gap - on(x, y, z), 0.004);
