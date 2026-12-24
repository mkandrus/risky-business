// Holes in the street. A gutter swallows a ball for good. Under a grate you can still see it, but no hand and no net fits between the bars:
// that takes a drain hook, and one of those lies about somewhere in every town. Where they are, and when a ball goes in. No drawing: drains.js.
import { PLACES } from './places.js';
/* at: [x, z, height to look down from], long: along z (yaw 0) or turned. Sizes are half ones */
const SIZE = { gutter: [0.17, 0.75], grate: [0.36, 0.36] };
export const HOLES = {
  valparaiso: [
    { id: 'g1', kind: 'gutter', at: [-10, 7.6, 1] },
    { id: 'g2', kind: 'gutter', at: [-15.3, -6.5, 1] },
    { id: 'g3', kind: 'gutter', at: [-10, -12.4, 1] },
    { id: 'g4', kind: 'gutter', at: [8.6, 31, -9], yaw: 1.5708 },
    { id: 'r1', kind: 'grate', at: [-6.9, 3.4, 1] },
    { id: 'r2', kind: 'grate', at: [5, 31.4, -9] },
  ],
  bangkok: [
    { id: 'g1', kind: 'gutter', at: [-15.7, -9.5, 1] },
    { id: 'g2', kind: 'gutter', at: [-22.6, -1, 1] },
    { id: 'g3', kind: 'gutter', at: [4.4, -3.3, 1], yaw: 1.5708 },
    { id: 'r1', kind: 'grate', at: [-10.2, 1.4, 1] },
    { id: 'r2', kind: 'grate', at: [9.4, 2.3, 1] },
  ],
  perugia: [
    { id: 'g1', kind: 'gutter', at: [3.4, -20.6, 3] },
    { id: 'g2', kind: 'gutter', at: [-11.1, -3, 3] },
    { id: 'r1', kind: 'grate', at: [2.6, 4.5, 1] },
    { id: 'r2', kind: 'grate', at: [9.6, -15.4, 3] },
  ],
};
/** where to look for the hook: [x, y, z]. It leans on the nearest wall */
export const HOOK = { valparaiso: [23.6, -3.7, 7.5], bangkok: [22.6, 0, -6.4], perugia: [-17.6, -4, 17] };
const LINES = {
  valparaiso: [
    'went down the gutter',
    'One hollow little sound, and then running water. Everything down there ends up in the bay, sooner or later. Mostly later.',
  ],
  bangkok: [
    'went down the gutter',
    'Plop. There is a second city under this one, for frogs and lost things. It is there now.',
  ],
  perugia: [
    'went down the gutter',
    'The Etruscans dug these. Nobody has a map. You could hear it roll for longer than you would think.',
  ],
};
/* going down a gutter is one more way to leave a town. It never starts by itself like a bus does: drains.js decides */
for (const [id, l] of Object.entries(LINES)) if (PLACES[id]?.ride) PLACES[id].ride.gutter ||= [...l, 'x', 1e9];

/** the holes of a town, set down on its ground */
export function holesOf(name, phys) {
  return (HOLES[name] || []).map((h) => {
    const [x, z, from] = h.at,
      yaw = h.yaw || 0;
    return {
      ...h,
      x,
      z,
      y: phys.ground(x, from, z, 0, 'crew'),
      w: SIZE[h.kind][0],
      l: SIZE[h.kind][1],
      c: Math.cos(yaw),
      s: Math.sin(yaw),
      yaw,
    };
  });
}
/** how far inside its edge a point is, along the side that is nearest: over 0 is inside */
export function inside(h, x, z) {
  const dx = x - h.x,
    dz = z - h.z,
    a = Math.abs(dx * h.c - dz * h.s),
    b = Math.abs(dx * h.s + dz * h.c);
  return Math.min(h.w - a, h.l - b);
}
/** does the ball go in here? b touches the ground (or nearly). A fast one skips over, and only a gutter takes one that drops from high up */
export function swallowed(holes, b) {
  for (const h of holes || []) {
    if (Math.abs(b.y - b.r - h.y) > 0.05 || inside(h, b.x, b.z) < b.r * 0.4) continue;
    const v = Math.hypot(b.vx, b.vz);
    if (h.kind === 'gutter' ? v < 6 : v < 3.2 && Math.abs(b.vy) < 1.5) return h;
  }
  return null;
}
/** streets are built to run towards their drains: a slow ball close by drifts that way */
export function camber(holes, b, dt) {
  for (const h of holes || []) {
    if (Math.abs(b.y - b.r - h.y) > 0.03 || Math.abs(b.vy) > 0.3) continue;
    const i = inside(h, b.x, b.z);
    if (i > 0 || i < -0.9) continue;
    const dx = h.x - b.x,
      dz = h.z - b.z,
      /* towards the slot, not towards its middle */
      along = Math.max(-h.l + 0.1, Math.min(h.l - 0.1, -(dx * h.s + dz * h.c))),
      tx = h.x + along * h.s - b.x,
      tz = h.z + along * h.c - b.z,
      d = Math.hypot(tx, tz) || 1;
    b.vx += (tx / d) * 0.9 * dt;
    b.vz += (tz / d) * 0.9 * dt;
  }
}
