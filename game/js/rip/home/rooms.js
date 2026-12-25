// What stands in which room, and the places for people. Pure: runs in node (tests/home.test.mjs).
import { Out } from '../../map/shape.js';
import { ROOMS, F, over, holes } from './plan.js';
import { shell } from './shell.js';
import { living } from './living.js';
import { porch, entry, stairs, music, dining, kitchen } from './ground.js';
import { hall, corridor, den, craft, bedroom, dress, bath } from './upstairs.js';
import { loft, mud, wash } from './back.js';
const { PI } = Math;
/** what everything is called, and what it sounds like underfoot */
export const SURF = {
  carpet: { label: 'the carpet', mat: 'cloth', floor: 'carpet', call: false },
  planks: { label: 'the floor', mat: 'wood', floor: 'wood', call: false },
  slate: { label: 'the slate', mat: 'stone', floor: 'slate', call: false },
  tiles: { label: 'the tiles', mat: 'stone', floor: 'tile', call: false },
  wall: { label: 'the wall', mat: 'plaster', call: false },
  ceiling: { label: 'the ceiling', mat: 'plaster', call: false },
  glass: { label: 'a window', mat: 'glass', call: false },
  wood: { label: 'wood', mat: 'wood', call: false },
  soft: { label: 'something soft', mat: 'cloth', floor: 'carpet', call: false },
  metal: { label: 'metal', mat: 'metal', call: false },
  misc: { label: 'something', mat: 'wood', call: false },
};
const FILL = {
  living,
  porch,
  entry,
  stairs,
  piano: music,
  dining,
  kitchen,
  hall,
  corridor,
  den,
  craft,
  bedroom,
  dress,
  bath,
  loft,
  mud,
  wash,
};
/** how high the lowest corner of a piece is */
const lowest = (o) => {
  let y = 99;
  for (const g of Object.values(o.geo)) for (let i = 1; i < g.p.length; i += 3) if (g.p[i] < y) y = g.p[i];
  return y;
};
/** What hangs higher than this throws no shadow: the sun of a room comes through its walls, and nobody could tell what the spots on the floor belong to */
const HUNG = 1.1;
/** a body (sim/mover.js) needs this much */
const TALL = 1.76;
/** Nobody fits between the top of a tall cupboard and the ceiling: there it is solid up to the ceiling, or somebody stands up there with the head in the roof */
function toTheCeiling(r, c) {
  if ((c.t !== 'box' && c.t !== 'cyl') || (c.t === 'box' && c.r && (c.r[1] || c.r[2]))) return;
  const h = c.t === 'box' ? c.h[1] : c.h, top = c.c[1] + h - r.y, lid = over(r, c.c[0], c.c[2]); // prettier-ignore
  if (top < 0.6 || top > lid - 0.02 || lid - top > TALL) return;
  const up = (lid - top) / 2;
  c.c = [c.c[0], c.c[1] + up, c.c[2]];
  if (c.t === 'box') c.h = [c.h[0], h + up, c.h[2]];
  else c.h = h + up;
}
/**
 * What lies flat against a wall or on the floor with its back is never seen, and it would share its plane with the wall, the skirting and its
 * neighbours: it is not drawn. In a hole of the wall it stays
 */
function trim(id, r, out) {
  const P = [], e = 0.002, U = (k) => [0, 1, 2].filter((i) => i !== k); // prettier-ignore
  for (const [k, side, at, s] of [[0, 'x0', r.x[0], -1], [0, 'x1', r.x[1], 1], [2, 'z0', r.z[0], -1], [2, 'z1', r.z[1], 1]]) P.push({ k, at, s, h: holes(id, side), u: k ? 0 : 2 }); // prettier-ignore
  P.push({ k: 1, at: r.y, s: -1, h: [], u: 0 });
  for (const g of Object.values(out.geo)) {
    const keep = [];
    for (let i = 0; i < g.i.length; i += 3) {
      const t = [g.i[i] * 3, g.i[i + 1] * 3, g.i[i + 2] * 3];
      const back = P.some(({ k, at, s, h, u }) => {
        if (t.some((q) => Math.abs(g.p[q + k] - at) > e)) return false;
        const [a, b] = U(k), [A, B, C] = t, n = (g.p[B + a] - g.p[A + a]) * (g.p[C + b] - g.p[A + b]) - (g.p[B + b] - g.p[A + b]) * (g.p[C + a] - g.p[A + a]); // prettier-ignore
        if ((k === 1 ? -n : n) * s <= 0) return false;
        const x = (g.p[A + u] + g.p[B + u] + g.p[C + u]) / 3, y = (g.p[A + 1] + g.p[B + 1] + g.p[C + 1]) / 3 - r.y; // prettier-ignore
        return !h.some((q) => x > q[0] && x < q[1] && y > q[2] && y < q[3]);
      });
      if (!back) keep.push(g.i[i], g.i[i + 1], g.i[i + 2]);
    }
    g.i = keep;
  }
}
export function furnish() {
  const rooms = {},
    col = [],
    more = [];
  for (const id in ROOMS) {
    const things = [],
      live = [],
      r = ROOMS[id],
      /** put(piece, [x, y, z], turned by degrees, more words for it): one piece of the kit. y is above the floor of the room */
      put = (f, at, rot = 0, o = {}) => {
        if (o.live) {
          // it moves: made round its own origin, in a group of its own (house.rooms[id].live[name])
          const out = new Out({ id: `${id} ${o.live}`, at: [0, 0, 0], surf: 'wood' });
          f(out, o);
          live.push({
            name: o.live,
            calm: o.calm || at[1] + lowest(out) > HUNG,
            out,
            at: [at[0], at[1] + r.y, at[2]],
            yaw: (rot * PI) / 180,
          });
          return out;
        }
        const out = new Out({ id: `${id} ${things.length}`, at: [at[0], at[1] + r.y, at[2]], rot, surf: o.surf || 'wood' }); // prettier-ignore
        f(out, o);
        out.hung = lowest(out) - r.y > HUNG;
        things.push(out);
        return out;
      };
    FILL[id]?.(put, r);
    const s = shell(id);
    rooms[id] = { shell: s, things, live };
    for (const o of things) for (const c of [...o.col, ...o.more]) toTheCeiling(r, c);
    if (id !== 'stairs') for (const o of [s, ...things]) trim(id, r, o);
    for (const o of [s, ...things]) {
      for (const c of [...o.col, ...o.more]) c.of = o.item.id;
      col.push(...o.col);
      more.push(...o.more);
    }
  }
  return { rooms, col, more };
}
export const SPAWN = { x: -3.4, y: 0, z: 11.8, yaw: PI / 2 };
export const DOORS = {
  alley: { x: -6.75, y: 0, z: 11.85, yaw: PI / 2, r: 1.3, name: 'Out', go: ['roam', { at: 'alley', door: 'home' }] },
  bench: { x: 5.2, y: F, z: 8.6, yaw: -PI / 2, r: 1.35, name: 'Bench', go: ['bench', { from: 'roam' }], thing: true },
  box: { x: -6.7, y: F, z: 14.0, yaw: PI, r: 1.25, name: 'Box', go: ['box', {}], thing: true },
};
export { SEATS, STANDS, PATHS } from './places.js';
