// When does a tire crush a ball instead of pushing it? The rule and the words. What it looks like is in traffic.js.
import { PLACES } from './places.js';
const CREW = ['juno', 'teo', 'you'],
  SLOW = 0.8; /* metres a second: a wheel slower than this only nudges */
const LINES = {
  valparaiso: [
    'was run over by the 802',
    "There was a pop, which is a silly noise, and you're allowed to think so. The driver didn't hear it. The bus went on up the street.",
  ],
  bangkok: [
    'was run over by a tuk-tuk',
    "There was a pop, which is a silly noise, and you're allowed to think so. The tuk-tuk drove on.",
  ],
};
/* one more way to go. Like the gutter it never starts by itself */
for (const [id, l] of Object.entries(LINES)) if (PLACES[id]?.ride) PLACES[id].ride.crushed ||= [...l, 'x', 1e9];
export const speed = (m) => Math.hypot(m.vx || 0, m.vz || 0);
/** A tire rolls over a ball if it comes down on it from above while the ball is on the road: the two pull it in between them. Anything
 *  that hits it lower or from the side only pushes. e: a contact from physics.js. b: the ball */
export const pinched = (e, b) =>
  !!e.m && !CREW.includes(e.s) && speed(e.m) > SLOW && e.n[1] < -0.6 && b.y - b.r - (e.m.y ?? -99) < 0.06;
/** does touching this lose you the ball? Something that drives off does, and a road where tires crush. Most others only keep a ball that
 *  comes to rest in the wrong spot (the condition, fifth in the list): ask that of the ball as the path leaves it, never of a mere bounce */
export function takes(cf, s, b) {
  if (s === 'road') return !!cf.ride?.crushed;
  const r = cf.ride?.[s];
  return !!r && (!r[4] || !!(b && Math.abs(b[r[2]]) > r[3] && r[4](b)));
}
