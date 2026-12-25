// A ground plan in numbers. Pure: no three.js, runs in node, so a test can walk through it.
//
//   const G = plan({ bakery: wall([4, 11], [11, 4], 6), cart: { at: [3, 0, 9], rot: 20 } })
//   G.bakery                          { at: the middle of the front on the ground, rot: degrees, size: [w, h, d] }: goes straight into an item
//   G.before('bakery', 1, 2, 0)       { x, y, z }: 1 m to the right of its middle as you look at it, 2 m out into the street
//   G.at('bakery', 1, 2, 0)           the same as [x, y, z]
//   G.facing('bakery', 1, 2, { turn, y })   with the yaw of somebody who comes out of it. turn: PI looks at the front instead
//   G.door('bakery', 1, 1.3, ['shop', {}])  a door for place.doors
//   G.stand(id, tag, 'bakery', 1, 2, { turn, y, h })   a place for a person, for stands and seats (seats: h is how high one sits)
//   spot(id, tag, x, z, yaw, { y, h })                 the same, anywhere
//   paths([[x, z], ..], [[i, j], ..])                  for place.paths
// Metres. x to the east, z to the south, y up. yaw 0 looks along +z, yaw PI/2 along +x. rot is the same thing in degrees.
const R = Math.PI / 180,
  own = Object.create;
/** a front from its left end a to its right end b, both [x, z], as you look at it from the street. Going round a square: clockwise from above */
export const wall = (a, b, h = 4, d = 5) => ({
  at: [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2],
  rot: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) / R,
  size: [Math.hypot(b[0] - a[0], b[1] - a[1]), h, d],
});
export const spot = (id, tag, x, z, yaw = 0, o = {}) => ({
  id,
  tag,
  x,
  y: o.y || 0,
  z,
  yaw,
  ...(o.h === undefined ? {} : { h: o.h }),
});
export function plan(things) {
  const before = (id, right = 0, out = 0, y = 0) => {
      const { at, rot = 0 } = things[id],
        c = Math.cos(rot * R),
        s = Math.sin(rot * R);
      return { x: at[0] + right * c + out * s, y: (at[1] || 0) + y, z: at[2] - right * s + out * c };
    },
    yaw = (id, turn = 0) => (things[id].rot || 0) * R + turn,
    facing = (id, right, out, o = {}) => ({ ...before(id, right, out, o.y), yaw: yaw(id, o.turn) });
  return Object.assign(own({
    before,
    facing,
    at: (id, right, out, y) => Object.values(before(id, right, out, y)),
    door: (id, right, r, go, out = 0.12) => ({ ...facing(id, right, out), r, go }),
    stand: (id, tag, thing, right, out, o = {}) => ({ id, tag, ...facing(thing, right, out, o), ...(o.h === undefined ? {} : { h: o.h }) }),
  }), things); // prettier-ignore
}
export const paths = (points, links) => ({ points: points.map(([x, z, y = 0]) => [x, y, z]), links });
