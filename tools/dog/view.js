// Look at the dogs without a browser, the original above, ours below, from the same side:  node tools/dog/view.js <out.png> [ichi|luna]
import fs from 'node:fs';
import path from 'node:path';
import { Sheet, hex } from '../body/raster.js';
import { CACHE, tint } from './bake.js';
import { original } from './original.js';
import { LOOKS } from '../../game/js/dogs/looks.js';
const [out, only] = process.argv.slice(2),
  names = only ? [only] : ['ichi', 'luna'],
  W = 384,
  H = 400,
  s = new Sheet(W * 5, H * 2 * names.length, '#9db2d8'),
  // the bones of the head are drawn a little larger: the same here
  sized = (m, k, head, w) => {
    const h = m.joints.head;
    return m.P.map((v, i) => (v + (v - h[i % 3]) * (head - 1) * w[(i / 3) | 0]) * k);
  };
names.forEach((n, j) => {
  const o = original(n),
    top = { ...o, P: sized(o, o.size, o.head, o.W), kind: 'cloth' },
    file = path.join(CACHE, n + '.json'),
    list = [top];
  if (fs.existsSync(file)) {
    const m = JSON.parse(fs.readFileSync(file)),
      look = LOOKS[n],
      w = m.P.filter((_, i) => !(i % 3)).map((_, i) =>
        [0, 1, 2, 3].reduce((a, q) => a + (m.heads?.includes(m.J[i * 4 + q]) ? m.K[i * 4 + q] : 0), 0),
      );
    list.push({
      ...m,
      P: sized(m, look.size, look.head || 1, w),
      C: m.A.flatMap((a) => hex(tint(look, a))),
      kind: 'cloth',
    });
    console.log(n, m.F.length / 3, 'triangles, original', o.F.length / 3);
  }
  const k = o.size,
    J = o.joints,
    mid = [0, 0.27 * k, 0],
    face = [0, (J.head[1] + (n === 'ichi' ? 0.03 : 0)) * k, (J.head[2] + 0.02) * k];
  list.forEach((q, r) => {
    const y = (j * 2 + r) * H,
      sun = { mid: [0, 0.3, 0], ext: 0.6, dist: 3 };
    [1.571, 0.75, 0.05, 2.5].forEach((yaw, i) =>
      s.draw(
        [i * W, y, W, H],
        [q],
        { ...sun, pitch: 0.1, at: mid, yaw, fov: (n === 'ichi' ? 14.6 : 15.5) * k },
        { sun: [0.7, 0.75, 0.45] },
      ),
    );
    s.draw(
      [4 * W, y, W, H],
      [q],
      { ...sun, pitch: 0.06, at: face, yaw: 0.5, fov: 7.2 * k },
      { sun: [0.7, 0.75, 0.45] },
    );
  });
});
s.save(out);
