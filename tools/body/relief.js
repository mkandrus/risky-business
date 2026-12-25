import { head } from './parts/head.js';
import { NOSES, rooted } from './parts/noses.js';
/** the face seen from the front as a table of depths, and a finer little table for each nose */
export function relief() {
  const r = table(head, -0.09, 1.34, 0.0025, 73, 85);
  r.noses = Object.fromEntries(
    Object.entries(NOSES).map(([id, f]) => [
      id,
      table((x, y, z) => Math.min(head(x, y, z), rooted(f)(x, y, z)), -0.0306, 1.4, 0.0018, 35, 50),
    ]),
  );
  return r;
}
function table(f, x0, y0, step, nx, ny) {
  const data = new Int16Array(nx * ny);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * step,
        y = y0 + j * step;
      let z = 0.145;
      for (let n = 0; n < 60 && z > -0.02; n++) {
        const d = f(x, y, z);
        if (d < 1e-5) break;
        z -= d * 0.7;
      }
      data[j * nx + i] = Math.round(z * 1e5);
    }
  return { x0, y0, step, nx, ny, data };
}
