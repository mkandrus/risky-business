// Drawn patterns for things whose picture was a photograph: boards, blocks, a garage door, bark. White with a few darker lines, so the colour still
// comes from the thing itself. As many boards and blocks as in the photograph, so everything keeps its size. From far off the lines melt into the
// colour by themselves (mipmaps).
import * as THREE from 'three';
const N = 1024,
  LINE = '#8f7f98',
  SOFT = '#d5cbdc';
const line = (x, w, col, ...p) => {
  x.strokeStyle = col;
  x.lineWidth = w;
  x.beginPath();
  p.forEach(([a, b], i) => (i ? x.lineTo(a * N, b * N) : x.moveTo(a * N, b * N)));
  x.stroke();
};
const DRAW = {
  /** a wide garage door, one picture for the whole of it: five rows, narrow and wide panels */
  door(x) {
    for (let j = 0; j < 5; j++) {
      line(x, 12, LINE, [0, j / 5], [1, j / 5]);
      for (const [a, b] of [
        [0.015, 0.225],
        [0.25, 0.345],
        [0.365, 0.635],
        [0.655, 0.75],
        [0.775, 0.985],
      ]) {
        // prettier-ignore
        x.fillStyle = LINE;
        x.fillRect(a * N, (j / 5 + 0.036) * N, (b - a) * N, 0.128 * N);
        x.fillStyle = '#f4eef8';
        x.fillRect((a + 0.004) * N, (j / 5 + 0.05) * N, (b - a - 0.004) * N, 0.114 * N);
      }
    }
  },
  siding(x) {
    for (let j = 0; j < 16; j++) line(x, 9, LINE, [0, j / 16], [1, j / 16]);
  },
  block(x) {
    for (let j = 0; j < 12; j++) {
      // now and then a block of a second tone, flat
      for (let i = 0; i < 3; i++) if ((i * 5 + j * 7) % 11 < 2) (x.fillStyle = '#e4dce8'), x.fillRect(((i + (j % 2) / 2) / 3) * N, (j / 12) * N, N / 3, N / 12); // prettier-ignore
      line(x, 7, LINE, [0, j / 12], [1, j / 12]);
      for (let i = 0; i < 3; i++)
        line(x, 7, LINE, [(i + (j % 2) / 2) / 3, j / 12], [(i + (j % 2) / 2) / 3, (j + 1) / 12]);
    }
  },
  bark(x) {
    for (let i = 0; i < 6; i++) {
      const u = (i + 0.3 + ((i * 7) % 3) * 0.13) / 6,
        v = ((i * 5) % 6) / 6;
      line(x, 26, SOFT, [u + 0.05, 0], [u + 0.07, 0.3], [u + 0.04, 0.6], [u + 0.05, 1]);
      for (const o of [-1, 0]) line(x, 20, LINE, [u, v + o], [u + 0.02, v + o + 0.2], [u - 0.01, v + o + 0.45], [u + 0.01, v + o + 0.72]); // prettier-ignore
    }
  },
};
/** [colour, pattern] of the pictures that came with the snow house. The tint in the geometry is on top of it */
export const OWN = {
  bark: ['#a8806c', 'bark'],
  block: ['#d6c6cc', 'block'],
  boulder: ['#b79c94'],
  door: ['#6a769c', 'door'],
  sandstone: ['#e6b483'],
  siding: ['#d8d0d2', 'siding'],
  stucco: ['#fffaf0'],
};
const made = {};
/** the pattern on its own */
export function drawn(k) {
  if (!DRAW[k]) return null;
  if (made[k]) return made[k];
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff';
  x.fillRect(0, 0, N, N);
  DRAW[k](x);
  const t = (made[k] = new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
