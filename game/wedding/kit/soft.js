// Two materials of the party that the game did not have. Pure: it only adds to MATS in js/physics.js, once, when the kit is loaded.
//   canopy  stretched cloth, such as a tent roof or a taut awning: a high bounce with the quiet sound of cloth
//   plush   cushions, rugs and soft walls: a ball gives up and rolls to a stop
import { MATS } from '../../js/physics.js';
export const SOFT = Object.assign(MATS, {
  canopy: { e: 0.93, mu: 0.75, tone: 'cloth', label: 'stretched cloth' },
  plush: { e: 0.16, mu: 0.9, scrub: 0.55, tone: 'cloth', label: 'something soft', roll: 9 },
});
