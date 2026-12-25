// The kit: every piece a map can be made of, by name. A piece is { label, defaults, options: { key: [default, min, max, label] }, build(item, out) }.
// build draws and makes solid at once, see shape.js. A colour option is [default, 'color', label]; a choice is [default, [choices], label].
// Every piece also understands: at [x, y, z], rot (degrees about y), size [w, h, d], surf (what the ball calls it), color, zone ('far': never casts
// a shadow and is not looked at closely).
import { HOUSES } from './houses.js';
import { STREET } from './street.js';
import { TOYS } from './toys.js';
import { VEHICLES } from './vehicles.js';
import { LAND } from './land.js';
import { WORKS } from './works.js';
import { ANIMALS } from './animals.js';
import { BIG } from './big.js';
import { HARBOUR } from './harbour.js';
export const KIT = { ...HOUSES, ...STREET, ...TOYS, ...VEHICLES, ...LAND, ...WORKS, ...ANIMALS, ...BIG, ...HARBOUR };
