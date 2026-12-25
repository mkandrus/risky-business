// Every picture in the house on one sheet, drawn by us: rugs, framed landscapes and tops, the old map, the sign on the door.
//   atlas()  the sheet as a texture, drawn once      sheet.js  where each one lies      paintings.js  what is on them
import { THREE } from '../../render.js';
import { SIZE, PICS } from './sheet.js';
import { DRAW } from './paintings.js';
let tex;
export function atlas() {
  if (tex) return tex;
  const c = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }),
    g = c.getContext('2d');
  g.fillStyle = '#f3e4c8';
  g.fillRect(0, 0, SIZE, SIZE);
  for (const [k, [x, y, w, h]] of Object.entries(PICS)) {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    (DRAW[k] || DRAW.plain)(g, w, h, k);
    g.restore();
  }
  tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
