// The house as numbers: rooms, doors, windows, stairs. Everything else is made from them: what you see, what is solid, which rooms you can see.
// Metres. The front of the house (the alley) lies towards -x, the garden towards +x, the fire in the living room towards -z.
//   north is +x, east is +z. So the camera of a battle looks at the fire, and the other side sees the nine frames
/** height of the upper floor and of one step; the landing half way up */
export const F = 3.36,
  RISE = F / 18,
  TREAD = 0.29,
  LAND = RISE * 10;
/** thickness of a wall between two rooms */
export const WALL = 0.16;
/** where the light on people and things comes from: compass degrees and height. The patches of sun have ways of their own (WINDOWS) */
export const SUN = [-24, 58];
const C = {
  white: '#fdf8ee', // ceilings
  cream: '#f3eee6',
  warm: '#f3e6cc',
  sage: '#b3beb0',
  dove: '#cbcdd2',
  carpet: '#cdc4b6',
  slate: '#5f6472',
  linen: '#e8dcc8', // entry, stairs, hall: a step darker, so that the small lamps can throw their light on it
};
/**
 * x, z: from, to.   y: floor.   h: how high.   walls: one colour, or { x0, x1, z0, z1, all }.   floor: a colour and how it is laid.
 * ridge: [along which axis, height of the ridge].   zone: rooms that are always seen together share one
 */
export const ROOMS = {
  living: { x: [-4.6, 4.6], z: [-4.4, 4.7], y: 0, h: 3, ridge: ['z', 6.2], walls: { all: C.cream, z0: '#edeaf2', z1: C.sage }, floor: [C.carpet, 'carpet'], ceil: '#ecbb74' },
  dining: { x: [1.3, 5.75], z: [4.86, 9.7], y: 0, h: 3, walls: { all: C.cream }, floor: [C.carpet, 'carpet'], ceil: C.white },
  kitchen: { x: [1.3, 5.75], z: [9.7, 14.6], y: 0, h: 3, walls: { all: C.cream, x0: C.sage }, floor: ['#c4946a', 'planks'], ceil: C.white },
  stairs: { x: [-1.9, 1.14], z: [4.86, 8.86], y: 0, h: F + 2.9, walls: { all: C.linen }, floor: ['#b99a76', 'none'], ceil: C.white, own: true },
  entry: { x: [-1.9, 1.14], z: [8.86, 13.2], y: 0, h: 3, walls: { all: C.linen }, floor: ['#80848a', 'slate'], ceil: C.white, zone: 'entry' },
  porch: { x: [-6.9, -1.9], z: [10.46, 13.2], y: 0, h: 3, walls: { all: C.linen, z1: '#cdc6ba' }, floor: ['#80848a', 'slate'], ceil: C.white, zone: 'entry' },
  piano: { x: [-6.9, -2.06], z: [4.86, 10.3], y: 0, h: 3, walls: { all: C.dove }, floor: [C.carpet, 'carpet'], ceil: C.white },
  loft: { x: [-4.2, 0.6], z: [13.36, 18.4], y: 0, h: 3, walls: { all: '#b4b8a8' }, floor: [C.carpet, 'carpet'], ceil: C.white },
  mud: { x: [0.76, 3.4], z: [14.76, 18.2], y: 0, h: 3, walls: { all: C.warm }, floor: ['#bfb09c', 'tiles'], ceil: C.white },
  wash: { x: [3.56, 6.2], z: [14.76, 17.3], y: 0, h: 3, walls: { all: C.cream }, floor: ['#bfb09c', 'tiles'], ceil: C.white },
  // upstairs a hallway round a corner: a closed room (CLOSED) stands beside the top of the stairs like a block. Past its corner a narrow corridor
  // leads to the den at its far end; the bedroom is at the other end, the DIRECTORS ROOM in the middle, opposite the block's corner
  hall: { x: [-1.9, 1.14], z: [8.28, 13.21], y: F, h: 2.9, walls: { all: C.linen }, floor: ['#c3a988', 'carpet'], ceil: C.white },
  corridor: { x: [-4.6, -1.9], z: [11.71, 13.21], y: F, h: 2.9, walls: { all: C.linen }, floor: ['#c3a988', 'carpet'], ceil: C.white },
  den: { x: [-9.6, -4.76], z: [9.75, 14.15], y: F, h: 2.5, ridge: ['x', 3.7], walls: { all: C.cream, x0: '#f2c14e', z1: '#ee9650', z0: '#a9b8a0' }, floor: [C.carpet, 'carpet'], ceil: C.white },
  craft: { x: [1.3, 5.75], z: [5.2, 10.5], y: F, h: 2.9, walls: { all: C.warm }, floor: [C.carpet, 'carpet'], ceil: C.white },
  bedroom: { x: [1.3, 5.75], z: [11.81, 16.45], y: F, h: 2.9, walls: { all: '#ecedeb', x1: '#e3e6e8' }, floor: ['#c6b9a8', 'carpet'], ceil: C.white },
  dress: { x: [1.3, 2.8], z: [16.61, 18.35], y: F, h: 2.5, walls: { all: '#ecedeb' }, floor: ['#c6b9a8', 'carpet'], ceil: C.white },
  bath: { x: [0.3, 4.7], z: [18.51, 21.95], y: F, h: 2.9, walls: { all: '#dfd8ce', z1: C.slate }, floor: ['#a08d7c', 'planks'], ceil: C.white },
}; // prettier-ignore
/**
 * Ways from one room to the next: [room, its wall, the other room, middle along the wall, width, height, how it looks].
 * wide: plain edges. white, honey: a wooden frame. open: no wall at all there. y: how high it starts above the floor
 */
export const DOORWAYS = [
  { id: 'dining', a: 'living', side: 'z1', b: 'dining', at: 2.85, w: 2.9, h: 2.6, look: 'wide' },
  { id: 'music', a: 'living', side: 'z1', b: 'piano', at: -2.9, w: 1.3, h: 2.2, look: 'white' },
  { id: 'lattice', a: 'living', side: 'z1', b: 'stairs', at: 0.12, w: 1.3, h: 1.3, y: 2.66, look: 'lattice' },
  { id: 'pocket', a: 'piano', side: 'z1', b: 'porch', at: -4.3, w: 2.4, h: 2.35, look: 'white' },
  { id: 'cook', a: 'entry', side: 'x1', b: 'kitchen', at: 10.65, w: 1.5, h: 2.25, look: 'white' },
  { id: 'corner', a: 'entry', side: 'x0', b: 'porch', at: 11.83, w: 2.74, h: 3, look: 'open' },
  { id: 'meal', a: 'dining', side: 'z1', b: 'kitchen', at: 3.525, w: 4.45, h: 3, look: 'open' },
  { id: 'side', a: 'kitchen', side: 'z1', b: 'mud', at: 2.1, w: 1.3, h: 2.2, look: 'white' },
  { id: 'wash', a: 'mud', side: 'x1', b: 'wash', at: 15.7, w: 1.3, h: 2.2, look: 'white' },
  { id: 'loft', a: 'mud', side: 'x0', b: 'loft', at: 16, w: 1.3, h: 2.2, look: 'white' },
  { id: 'up', a: 'entry', side: 'z0', b: 'stairs', at: -0.38, w: 3.04, h: 3, look: 'open' },
  { id: 'top', a: 'hall', side: 'z0', b: 'stairs', at: -0.38, w: 3.04, h: 2.9, look: 'open' },
  { id: 'bend', a: 'hall', side: 'x0', b: 'corridor', at: 12.46, w: 1.5, h: 2.9, look: 'open' },
  { id: 'den', a: 'corridor', side: 'x0', b: 'den', at: 12.5, w: 1.3, h: 2.15, look: 'white' },
  { id: 'craft', a: 'hall', side: 'x1', b: 'craft', at: 9.35, w: 1.3, h: 2.2, look: 'white' },
  { id: 'sleep', a: 'hall', side: 'x1', b: 'bedroom', at: 12.5, w: 1.3, h: 2.2, look: 'white' },
  { id: 'dress', a: 'bedroom', side: 'z1', b: 'dress', at: 2.05, w: 1.3, h: 2.5, look: 'wide' },
  { id: 'bath', a: 'dress', side: 'z1', b: 'bath', at: 2.05, w: 1.3, h: 2.2, look: 'white' },
]; // prettier-ignore
/** windows: [room, wall, middle, width, from, to (above the floor)]. look: white or honey frame. sun: the way its light falls into the room, x y z */
export const WINDOWS = [
  { room: 'living', side: 'z0', at: -1.28, w: 1.08, y: [3.2, 4.3], look: 'plain', sun: [0.8, -0.42, 0.42] },
  { room: 'living', side: 'z0', at: 0, w: 1.08, y: [3.2, 4.3], look: 'plain', sun: [0.8, -0.42, 0.42] },
  { room: 'living', side: 'z0', at: 1.28, w: 1.08, y: [3.2, 4.3], look: 'plain', sun: [0.8, -0.42, 0.42] },
  { room: 'living', side: 'z0', at: -3.1, w: 0.85, y: [0.95, 2.3], look: 'honey', blind: 0.45 },
  { room: 'living', side: 'z0', at: 3.55, w: 0.95, y: [0.95, 2.3], look: 'honey', blind: 0.45 },
  { room: 'living', side: 'x0', at: 2.75, w: 0.95, y: [0.95, 2.3], look: 'honey', blind: 0.45, sun: [0.8, -0.56, 0.08] },
  { room: 'dining', side: 'x1', at: 7.6, w: 1.9, y: [0.02, 2.35], look: 'french', sun: [-0.75, -0.6, -0.12] },
  { room: 'dining', side: 'x1', at: 5.75, w: 0.7, y: [0.9, 2.3], look: 'honey', blind: 0.5, sun: [-0.75, -0.6, -0.12] },
  { room: 'kitchen', side: 'x1', at: 12.1, w: 1.5, y: [1.15, 2.25], look: 'white', sun: [-0.7, -0.6, -0.12] },
  { room: 'piano', side: 'x0', at: 8, w: 1.3, y: [0.8, 2.35], look: 'white', sun: [0.75, -0.55, 0.15] },
  { room: 'piano', side: 'z0', at: -6.1, w: 0.7, y: [1.6, 2.35], look: 'white', sun: [0.75, -0.55, 0.3] },
  { room: 'porch', side: 'x0', at: 11.85, w: 1.4, y: [2.24, 2.62], look: 'strip' },
  { room: 'loft', side: 'x0', at: 16.9, w: 1.1, y: [0.95, 2.2], look: 'white', blind: 0.35, sun: [0.75, -0.55, -0.15] },
  { room: 'wash', side: 'x1', at: 16.8, w: 0.6, y: [1.5, 2.2], look: 'white' },
  { room: 'den', side: 'x0', at: 11.95, w: 1.15, y: [0.95, 2.15], look: 'white', sun: [0.75, -0.55, 0.1] },
  { room: 'craft', side: 'x1', at: 7.2, w: 1.05, y: [0.02, 2.2], look: 'white', sun: [-0.7, -0.6, -0.15] },
  { room: 'craft', side: 'z0', at: 5.05, w: 0.7, y: [1.3, 2.15], look: 'white' },
  { room: 'bedroom', side: 'x1', at: 14.55, w: 1.6, y: [0.75, 2.2], look: 'white', sun: [-0.7, -0.6, -0.2] },
  { room: 'bedroom', side: 'z1', at: 5.4, w: 0.42, y: [1.42, 2.15], look: 'white' },
  { room: 'bath', side: 'z1', at: 2.3, w: 1.6, y: [1.05, 2.05], look: 'white', sun: [0.12, -0.65, -0.7] },
]; // prettier-ignore
/** leaves of doors that stay shut: [room, wall, middle, width, height, which] */
export const SHUT = [
  { id: 'front', room: 'porch', side: 'x0', at: 11.85, w: 1.4, h: 2.14, look: 'front' },
  { id: 'director', room: 'hall', side: 'z1', at: -1.25, w: 0.95, h: 2.15, look: 'director' },
  { id: 'yard', room: 'mud', side: 'z1', at: 2.2, w: 1.05, h: 2.15, look: 'panel' },
  // the closed room beside the stairs: this door is all one ever sees of it
  { id: 'spare', room: 'hall', side: 'x0', at: 9.12, w: 0.95, h: 2.1, look: 'panel' },
  { id: 'side', room: 'entry', side: 'z1', at: 0.45, w: 0.95, h: 2.1, look: 'panel' },
  { id: 'closet', room: 'den', side: 'z1', at: -9.03, w: 0.8, h: 2, look: 'panel' },
  { id: 'cupboard', room: 'dress', side: 'x0', at: 17.5, w: 0.85, h: 2.05, look: 'panel' },
  { id: 'closet2', room: 'den', side: 'z0', at: -9.03, w: 0.8, h: 2, look: 'panel' },
];
/** the two beds in the walls of the den: along x, from the wall into the slope */
export const NOOKS = [
  { side: 'z1', x: [-7.85, -5.6], deep: 1.1, y: 0.52, top: 1.72 },
  { side: 'z0', x: [-7.85, -5.6], deep: 1.1, y: 0.52, top: 1.72 },
];
/** the closed room: nothing in it, never seen. Its corner is what the hallway turns round. For drawings of the plan */
export const CLOSED = { x: [-4.6, -2.06], z: [5.2, 11.55] };
/** the short wall between the top of the stairs and the corridor: from, to */
export const SCREEN = { x: [0.3, 1.14], z: [11.29, 11.45] };
export const STAIR = {
  mid: [-0.45, -0.35], // the wall between the two flights
  back: 6.25, // edge of the landing
  top: 8.28, // edge of the upper floor
  rail: 0.95, // height of the wall beside the upper flight and of the ledge
  gate: 8.98, // the little gate to the cellar
};
/** the outline of the house: nobody gets past it, whatever they climb */
export const EDGE = [
  [-4.6, -4.4], [4.6, -4.4], [4.6, 4.78], [5.75, 4.78], [5.75, 14.68], [6.2, 14.68], [6.2, 21.95], [-4.2, 21.95], [-4.2, 15.26], [-9.6, 15.26], [-9.6, 8.6], [-6.9, 8.6], [-6.9, 4.78], [-4.6, 4.78],
]; // prettier-ignore
/** where a dog likes to lie: beside the fire */
export const SPOTS = { dog: [2.62, -2.9] };
/** in the middle of the living room stands the bowl. A camera of a battle may be anywhere in here */
export const BOWL_AT = { x: 0, z: 0, yaw: Math.PI / 2 };
export const BOWL_ROOM = { min: [-4.6, 0, -4.4], max: [4.6, 3, 4.7] };
export const BOUNDS = { min: [-9.6, -2, -4.4], max: [6.2, F + 3.5, 21.95] };
// ---- worked out from the lists above
const OTHER = { x0: 'x1', x1: 'x0', z0: 'z1', z1: 'z0' };
/** height of the ceiling over a point, above the room's floor */
export function over(r, x, z) {
  if (!r.ridge) return r.h;
  const [axis, top] = r.ridge,
    [a, b] = axis === 'z' ? r.x : r.z,
    u = axis === 'z' ? x : z,
    m = (a + b) / 2;
  return r.h + (top - r.h) * Math.max(0, 1 - Math.abs(u - m) / ((b - a) / 2));
}
/** the holes in one wall: [from, to, bottom, top], along the wall and above the floor */
export function holes(id, side) {
  const r = ROOMS[id],
    out = [];
  for (const d of DOORWAYS) {
    const mine = d.a === id && d.side === side,
      theirs = d.b === id && OTHER[d.side] === side;
    if (!mine && !theirs) continue;
    if (id === 'stairs' && d.look === 'open') continue;
    const y = (d.y || 0) + ROOMS[d.a].y - r.y;
    out.push([d.at - d.w / 2, d.at + d.w / 2, y, y + d.h, d]);
  }
  for (const w of WINDOWS) if (w.room === id && w.side === side) out.push([w.at - w.w / 2, w.at + w.w / 2, w.y[0], w.y[1], w]); // prettier-ignore
  if (id === 'den') for (const n of NOOKS) if (n.side === side) out.push([n.x[0], n.x[1], n.y, n.top, n]);
  return out;
}
/** which room a point is in. Between two rooms, in a doorway, it is the nearer one */
export function roomAt(x, y, z, near = 0.3) {
  let best = null,
    d = near;
  for (const id in ROOMS) {
    const r = ROOMS[id],
      lo = id === 'stairs' ? -2.2 : r.y - 0.25,
      hi = r.y + (r.ridge ? r.ridge[1] : r.h) + 0.1;
    if (y < lo || y > hi) continue;
    if (id === 'stairs' && y > F - 0.1 && z > STAIR.top) continue;
    const q = Math.max(r.x[0] - x, x - r.x[1], r.z[0] - z, z - r.z[1]);
    if (q < d) (d = q), (best = id);
  }
  return best;
}
/** out of a wall into the room: [x, z] */
export const INTO = { x0: [1, 0], x1: [-1, 0], z0: [0, 1], z1: [0, -1] };
