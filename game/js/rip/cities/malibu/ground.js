// How high the sand lies, for the eye and the feet alike. Pure, runs in node. The beach is level round the bowl, dunes lie at its sides, and north of
// SHORE it goes down under the water.
const { cos, PI, max, hypot } = Math;
/** z where the sand begins to fall, how steeply, and how high the water stands */
export const SHORE = { z: -10, fall: 0.055, sea: -0.1 };
/** the way the dunes lie: [x, z, half width, half depth, height] */
const DUNES = [
  [17.8, -7.6, 4.6, 5.2, 0.55],
  [15.2, -11.2, 3.4, 3.2, 0.12],
  [-11.6, 12.9, 3.0, 2.4, 0.3],
  [-17.4, 11.9, 3.2, 3.2, 0.5],
  [4.3, 14.2, 2.1, 1.9, 0.3],
  [-11.4, 0.6, 2.2, 3.2, 0.26],
  [4.6, -11.0, 2.6, 1.0, 0.05],
  [-2.8, -8.9, 2.4, 1.0, 0.1],
  [17.6, 9.0, 3.4, 2.6, 0.3],
];
export function sandAt(x, z) {
  let y = z < SHORE.z ? -(SHORE.z - z) * SHORE.fall : 0;
  for (const [a, b, w, d, h] of DUNES) {
    const q = hypot((x - a) / w, (z - b) / d);
    if (q < 1) y += h * (0.5 + 0.5 * cos(PI * q));
  }
  return max(y, -3);
}
/** the solid skin of the sand: where it is not level a net of triangles, elsewhere one large plate */
export function bed(out, x0, x1, z0, z1, s = 'sand') {
  const k = 1,
    flat = (x, z) => [0, 0.5, 1].every((u) => [0, 0.5, 1].every((v) => Math.abs(sandAt(x + u * k, z + v * k)) < 1e-3)),
    v = [],
    ix = [];
  for (let z = z0; z < z1; z += k) {
    let run = null;
    const end = (x) => run !== null && (out.hardBox([(run + x) / 2, -0.25, z + k / 2], [x - run, 0.5, k], { s }), (run = null)); // prettier-ignore
    for (let x = x0; x < x1; x += k) {
      if (flat(x, z)) {
        run ??= x;
        continue;
      }
      end(x);
      const n = v.length;
      for (const [a, b] of [[x, z], [x + k, z], [x + k, z + k], [x, z + k]]) v.push([a, sandAt(a, b), b]); // prettier-ignore
      ix.push(n, n + 2, n + 1, n, n + 3, n + 2);
    }
    end(x1);
  }
  out.skin(v, ix, { s });
}
