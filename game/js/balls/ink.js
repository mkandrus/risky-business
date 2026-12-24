// Colours that come out as asked for, also after a shader has mixed them. R.ink(hex) in render.js answers for one colour; this is a
// small table of its answers for all colours, so a shader can work in the colours you see and turn them over at the very end.
//
//   uniforms: { uInk: INK }     GLSL (INKF): vec3 ink(vec3 c)   c is what you want to see (sRGB 0..1), it returns what to draw
//   inkFor(R)                   call it every frame: makes the table again when the place or the Finish settings change
import { THREE } from '../render.js';
const N = 16, // 0, 17, 34 .. 255: every step is a whole hex colour
  half = THREE.DataUtils.toHalfFloat,
  data = new Uint16Array(N * N * N * 4),
  c = new THREE.Color(),
  two = (v) => (v * 17).toString(16).padStart(2, '0');
/** the table holds square roots, so the steps between its entries are even to the eye */
const fill = (f) => {
  for (let b = 0, i = 0; b < N; b++)
    for (let g = 0; g < N; g++)
      for (let r = 0; r < N; r++, i += 4) {
        f(r, g, b);
        data[i] = half(Math.sqrt(c.r));
        data[i + 1] = half(Math.sqrt(c.g));
        data[i + 2] = half(Math.sqrt(c.b));
        data[i + 3] = half(1);
      }
};
const lin = (v) => (v / (N - 1)) ** 2.2;
fill((r, g, b) => c.setRGB(lin(r), lin(g), lin(b)));
const table = new THREE.Data3DTexture(data, N, N, N);
table.type = THREE.HalfFloatType;
table.minFilter = table.magFilter = THREE.LinearFilter;
table.needsUpdate = true;
export const INK = { value: table };
export const INKF = `uniform highp sampler3D uInk; vec3 ink(vec3 c){ vec3 q=texture(uInk,clamp(c,0.,1.)*${((N - 1) / N).toFixed(5)}+${(0.5 / N).toFixed(5)}).rgb; return q*q; }\n`;
let was;
export function inkFor(R) {
  // inkKey is empty until the first picture has been drawn
  if (!R?.mix || !R.inkKey) return;
  const key = `${R.inkKey},${R.rich}`;
  if (key === was) return;
  was = key;
  fill((r, g, b) => R.mix('#' + two(r) + two(g) + two(b), c));
  table.needsUpdate = true;
}
