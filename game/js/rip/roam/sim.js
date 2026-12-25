// One person in one place, for the engine's simulation, and nothing to throw. No page and no picture: node can run it.
import { Sim } from '../../sim/sim.js';
import { BTN } from '../../sim/input.js';
import { become, use } from '../../net/cast.js';
import { CAST } from '../../cast/index.js';
import { inside } from './near.js';
use(CAST);
/** the buttons that get through */
export const MAY = BTN.JUMP | BTN.SLIDE | BTN.SPRINT | BTN.FACE;
/** the simulation of one place with one person in it. Runs without a page */
export function simOf(place, phys, { person } = {}) {
  const s = place.spawn || place.spots?.main || { x: 0, z: 0 },
    sim = new Sim(phys, {
      respawn: [s.x, s.y ?? 0, s.z],
      floorY: (place.low ?? 0) - 6,
      clamp: place.edge ? (p) => inside(place.edge, p) : null, // the edge of the place, for whoever finds a way over the last roof
    });
  sim.join(0, s.x, s.y ?? 0, s.z, s.yaw || 0);
  if (person) become(sim, 0, person);
  return sim;
}
/** takes out of a place's walls what a simulation has put in */
export function forget(sim) {
  const m = sim.phys.movers;
  for (let i = m.length; i--; ) if (sim.bodies.includes(m[i])) m.splice(i, 1);
}
