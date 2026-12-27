// The parts of the party, one file each, so that several people can build side by side. Each is a pure list: { items, surf, signs, falls, life }, all optional.
//   items   pieces: piece(id, [x, y, z], degrees, (out) => ..., { surf: 'name of what it is' })     draws and makes solid in one go
//   surf    names: { name: { label, mat, call: true, risk } }                                        what a ball meets, see MATS in js/physics.js
//   signs   pictures drawn on a canvas, see js/rip/cities/kit/signs.js. Used with sign() from ../kit/index.js
//   falls   leaves that fall: { at: [x, y, z], r, n, c, c2 }
//   life    (L) => {}   things that move, in the page only: L.put(draw, at, yaw), L.each((dt, t) => ..), L.swing(s, dt)
import * as garden from './garden.js';
import * as patio from './patio.js';
import * as flags from './flags.js';
import * as lawn from './lawn.js';
import * as lower from './lower.js';
import * as front from './front.js';
import { life } from './people.js';
export const PARTS = { garden, patio, flags, lawn, lower, front, people: { life } };
