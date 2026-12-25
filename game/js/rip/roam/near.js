// Where things are, and which one is meant. Plain maths, no page.
const { sin, cos, sqrt, abs, min, max } = Math;
/** a point outside a ring of corners [[x, z], ..] goes to the nearest place inside it */
export function inside(ring, p) {
  let odd = false,
    best = Infinity,
    bx = p.x,
    bz = p.z;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = ring[j][0],
      az = ring[j][1],
      dx = ring[i][0] - ax,
      dz = ring[i][1] - az;
    if (az > p.z !== az + dz > p.z && p.x < ax + (dx * (p.z - az)) / dz) odd = !odd;
    const k = max(0, min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1))),
      x = ax + dx * k,
      z = az + dz * k,
      d = (x - p.x) ** 2 + (z - p.z) ** 2;
    if (d < best) (best = d), (bx = x), (bz = z);
  }
  if (!odd) (p.x = bx), (p.z = bz);
  return odd;
}
/** the soft way past people: out of each circle a little in every step, never with a jerk. body: how thick you are */
export function apart(p, solid, dt, body = 0.27) {
  const k = min(1, dt * 14);
  for (let i = 0; i < solid.length; i++) {
    const o = solid[i],
      dx = p.x - o.x,
      dz = p.z - o.z,
      r = (o.r ?? 0.25) + body,
      d2 = dx * dx + dz * dz;
    if (d2 >= r * r || abs((o.y ?? p.y) - p.y) > 1.3) continue;
    const l = sqrt(d2),
      // straight on top of each other: any way out will do
      ux = l > 1e-3 ? dx / l : 1,
      uz = l > 1e-3 ? dz / l : 0;
    p.x += ux * (r - l) * k;
    p.z += uz * (r - l) * k;
    const v = p.vx * ux + p.vz * uz;
    if (v < 0) (p.vx -= v * ux * k), (p.vz -= v * uz * k);
  }
}
/**
 * How well something fits what you mean: smaller is better, Infinity is out of reach. In front of you counts for more than behind you, and
 * what is behind you only when you nearly stand on it. was: it is the one that is on the screen already, so it does not flicker between two
 */
export function fit(me, x, y, z, r, was) {
  const dx = x - me.x,
    dz = z - me.z,
    d = sqrt(dx * dx + dz * dz),
    R = was ? r * 1.15 : r;
  if (d > R || y - me.y > 1.9 || me.y - y > 1) return Infinity;
  const ahead = d > 1e-3 ? (dx * sin(me.yaw) + dz * cos(me.yaw)) / d : 1;
  if (d > 0.55 && ahead < (was ? -0.3 : -0.05)) return Infinity;
  return d / r - ahead * 0.35 - (was ? 0.15 : 0);
}
/** doors that are in the home. The other ones everybody knows (shop, cup, online, home) are in the alley */
const INDOORS = new Set(['alley', 'bench', 'box']);
/**
 * The place to enter. o: what app.go was given. last: { at, door } where you were, and the door you went through there, if it was one.
 * A door leads back to where you used it, in any place. Opened from the menu, box and bench are at home and the others in the alley, but
 * somebody who is travelling stays where they are
 */
export function whereTo(o, last) {
  if (o.at) return o.at;
  if (!o.door || (last.at && last.door === o.door)) return last.at || 'home'; // the home is where the player begins
  if (last.at && last.at !== 'alley' && last.at !== 'home') return last.at;
  return INDOORS.has(o.door) ? 'home' : 'alley';
}
/** You came out of this door, looking away from it. It speaks again once you are away from it, or have turned round to it */
export function awake(me, d) {
  const x = d.x - me.x,
    z = d.z - me.z,
    l = sqrt(x * x + z * z);
  return l > (d.r || 1.3) + 0.35 || x * sin(me.yaw) + z * cos(me.yaw) > 0.5 * l;
}
/** where somebody stands who has just come out of a door: in front of it, looking the way it looks */
export const before = (door, far = 1.7) => ({ x: door.x + sin(door.yaw) * far, y: door.y || 0, z: door.z + cos(door.yaw) * far, yaw: door.yaw }); // prettier-ignore
/**
 * Which way the picture looks when it opens there: the way they look themselves, or further round to where there is more to see, and room for
 * the camera behind. free(yaw): metres one can see that way
 */
export function openView(yaw, free) {
  let best = -Infinity,
    way = yaw;
  for (const t of [0, 0.45, -0.45, 0.9, -0.9, 1.25, -1.25]) {
    const s = min(9, free(yaw + t)) + min(2.6, free(yaw + t + Math.PI)) * 1.1 - abs(t) * 2.6;
    if (s > best + 1e-6) (best = s), (way = yaw + t);
  }
  return way;
}
