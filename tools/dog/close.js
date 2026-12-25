// The head from the side and the front with a grid of centimetres over it, to read places off:  node tools/dog/close.js <out.png> ichi|luna [z y size]
import fs from 'node:fs';
import path from 'node:path';
import { Sheet, hex } from '../body/raster.js';
import { CACHE, tint } from './bake.js';
import { original } from './original.js';
import { LOOKS } from '../../game/js/dogs/looks.js';
const [out, n, z = '0.26', y = '0.4', size = '0.3'] = process.argv.slice(2),
  W = 900,
  s = new Sheet(W * 2, W * 2, '#9db2d8'),
  m = JSON.parse(fs.readFileSync(path.join(CACHE, n + '.json'))),
  list = [original(n), { ...m, C: m.A.flatMap((a) => hex(tint(LOOKS[n], a))) }],
  at = [0, +y, +z],
  D = 30,
  fov = (2 * Math.atan(+size / 2 / D) * 180) / Math.PI;
list.forEach((q, r) =>
  [Math.PI / 2, 0].forEach((yaw, c) =>
    s.draw(
      [c * W, r * W, W, W],
      [{ ...q, kind: 'cloth' }],
      { mid: at, ext: 0.6, dist: D, pitch: 0, at, yaw, fov },
      { sun: [0.7, 0.75, 0.6] },
    ),
  ),
);
s.save(out);
