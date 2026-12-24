// Paint for effects: the palette, one small bristle texture, the lettering sheet, and colours that survive the camera.
//
// The picture goes through a film curve after it is drawn, which turns a flat vermilion into a dusty one. ink('#f2552c') gives the
// colour to draw so that it comes out as #f2552c. The renderer knows how (R.ink in render.js).
import { THREE } from '../render.js';
import { RECIPE } from '../ui/shout.js';
import { hex01 } from '../util.js';
export const P = {
  ink: '#1e1b45',
  plum: '#4a2747',
  cream: '#fff1d6',
  white: '#fffaf0',
  butter: '#ffd56b',
  orange: '#ff9a3d',
  vermilion: '#f2552c',
  coral: '#ff7a59',
  pink: '#e8447a',
  lilac: '#b9a5e8',
  cobalt: '#3f4bd1',
  sky: '#8fd0ee',
  mint: '#8fe3cf',
  jade: '#1fae86',
  olive: '#6b6428',
};
/** first, second and third bounce. Told apart by lightness as well as hue, and always with their number */
export const ORDER = [P.vermilion, P.butter, P.lilac];
export const SHADE = [P.pink, P.orange, P.cobalt];
let R = null;
const raw = new Map(),
  done = new Map();
export function useRenderer(r) {
  R = r;
  done.clear();
}
/** exactly this colour, for things drawn after the film curve. Shared: never change what it returns */
export function flat(h) {
  let c = raw.get(h);
  if (!c) raw.set(h, (c = new THREE.Color().setRGB(...hex01(h))));
  return c;
}
/** what to draw in the scene so that it is seen as this colour. Shared: never change what it returns */
export function ink(h) {
  if (R) return R.ink(h);
  let c = done.get(h);
  if (!c) done.set(h, (c = new THREE.Color().setRGB(...hex01(h), THREE.SRGBColorSpace)));
  return c;
}
const lifted = new Map();
/** a player's colour the way it is shouted: the same hue, strong and bright, however dark or dull their own is. Greys stay grey */
export function lift(h) {
  let v = lifted.get(h);
  if (v) return v;
  const c = new THREE.Color(h),
    q = c.getHSL({}, THREE.SRGBColorSpace),
    s = q.s < 0.08 ? q.s : Math.max(q.s, 0.86);
  let l = Math.max(q.l, 0.5);
  // blue and violet need more light than yellow to look as bright
  for (; l < 0.8; l += 0.01) {
    c.setHSL(q.h, s, l, THREE.SRGBColorSpace);
    if (c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722 >= 0.24) break;
  }
  lifted.set(h, (v = '#' + c.getHexString()));
  return v;
}
// ---------- bristles ----------
let bris = null;
/** what makes an edge look cut by hand. r: a slow wander. g: a few straight cuts, longer along u. Tiles. Nothing fine is in here, on purpose */
export function bristles() {
  if (bris) return bris;
  const n = 256,
    d = new Uint8Array(n * n * 4),
    lat = (seed, a, b, straight = false) => {
      const r = new Float32Array(a * b);
      let x = seed;
      for (let i = 0; i < r.length; i++) r[i] = (x = (x * 16807) % 2147483647) / 2147483647;
      return (u, v) => {
        const X = u * a,
          Y = v * b,
          i = X | 0,
          j = Y | 0,
          f = X - i,
          h = Y - j,
          s = straight ? f : f * f * (3 - 2 * f),
          t = straight ? h : h * h * (3 - 2 * h),
          I = (i + 1) % a,
          J = (j + 1) % b;
        return (
          (r[(j % b) * a + (i % a)] * (1 - s) + r[(j % b) * a + I] * s) * (1 - t) +
          (r[J * a + (i % a)] * (1 - s) + r[J * a + I] * s) * t
        );
      };
    },
    layers = (L) => {
      const o = new Float32Array(n * n);
      let lo = 9,
        hi = -9;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          let v = 0;
          for (const [f, k] of L) v += f(x / n, y / n) * k;
          o[y * n + x] = v;
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
      return o.map((v) => (v - lo) / (hi - lo));
    };
  const a = layers([[lat(11, 4, 4), 1]]),
    b = layers([[lat(21, 3, 9, true), 1]]);
  for (let i = 0; i < n * n; i++) {
    d[i * 4] = a[i] * 255;
    d[i * 4 + 1] = b[i] * 255;
    d[i * 4 + 3] = 255;
  }
  bris = new THREE.DataTexture(d, n, n);
  bris.wrapS = bris.wrapT = THREE.RepeatWrapping;
  bris.magFilter = bris.minFilter = THREE.LinearFilter;
  bris.needsUpdate = true;
  return bris;
}
// ---------- lettering ----------
// Cells of a sheet, 4 across and 8 down, each twice as wide as high. Red: the letter. Green: the letter and its thick backing.
export const WORDS = ['Early', 'Late'];
export const SIGNS = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  'cross',
  'drop',
  'hand',
  'star',
  'flat',
  'high',
  'lock',
  'road',
  'chev',
  'sweat',
  '0',
  '7',
  '8',
  '9',
  'm',
  'loop',
  'goo',
  'chute',
  'arrow',
  'magnet',
  'crack',
  'swap',
  'back',
  'anchor',
  'spiral',
];
const COLS = 8,
  ROWS = 12; // words take two cells side by side in the first 4 rows... see cell()
/** [u, v, w, h] of a word or a sign on the sheet, 0..1 */
const cells = new Map();
WORDS.forEach((w, i) => cells.set(w, [((i % 4) * 2) / COLS, Math.floor(i / 4) / ROWS, 2 / COLS, 1 / ROWS]));
SIGNS.forEach((w, i) => cells.set(w, [(i % 8) / COLS, (4 + Math.floor(i / 8)) / ROWS, 1 / COLS, 1 / ROWS]));
export const cell = (w) => cells.get(w) || cells.get('star');
export const isWord = (w) => WORDS.includes(w);
/** the six colours of each mood, one after the other */
export const MOODS = ['good', 'big', 'bad'];
const FONT = `"${RECIPE.font}","Dela Gothic One",Impact,sans-serif`;
let sheetT = null;
export function sheet() {
  if (sheetT) return sheetT;
  const S = 256,
    c = document.createElement('canvas');
  c.width = S * COLS;
  c.height = S * ROWS;
  sheetT = new THREE.CanvasTexture(c);
  sheetT.generateMipmaps = true;
  sheetT.minFilter = THREE.LinearMipmapLinearFilter;
  sheetT.anisotropy = 8;
  sheetT.flipY = false;
  const draw = () => {
    const x = c.getContext('2d', { willReadFrequently: false });
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#000';
    x.fillRect(0, 0, c.width, c.height);
    x.lineJoin = 'round';
    x.lineCap = 'round';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    let sd = 5;
    const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647 - 0.5;
    // two passes: backing in green, then the letter in yellow (red and green)
    const both = (f) => {
      f('#0f0', true);
      f('#ff0', false);
    };
    for (const w of WORDS) {
      const [u, v, W, H] = cells.get(w),
        X = u * c.width,
        Y = v * c.height,
        cw = W * c.width,
        ch = H * c.height,
        soft = true;
      x.save();
      x.beginPath();
      x.rect(X, Y, cw, ch);
      x.clip();
      x.font = `400 100px ${FONT}`;
      // the one way we shout: ui/shout.js says how. Its six colours do not fit in one cell, so every word has a second one, eight rows
      // further down. First cell: red the face, green face and side. Second: red the shaded foot of the face, green the foot of the
      // side, blue the letters in the second colour. marks.js puts the colours in
      const L = [...w].map((t) => ({ t, w: x.measureText(t).width })),
        n = Math.max(1, L.length - 1);
      L.forEach((q, i) => {
        const m = i / n;
        q.k = soft ? 1.06 - 0.16 * Math.abs(m - 0.4) : RECIPE.grow[0] + (RECIPE.grow[1] - RECIPE.grow[0]) * m;
        q.y = soft ? (m - 0.3) * 0.14 + (i % 3 ? 0 : 0.05) : i % 2 ? RECIPE.lift : -RECIPE.lift;
        q.a = (((((i * 37) % 11) - 5) / 5) * RECIPE.twist * (soft ? 1.7 : 1) * Math.PI) / 180;
      });
      const tot = L.reduce((a, q) => a + q.w + 2, 0),
        k = Math.min((cw - 56) / tot, 1.5);
      let at = -tot / 2;
      for (const q of L) {
        q.x = at + q.w / 2 + 1;
        at += q.w + 2;
      }
      x.restore();
      for (const deep of [0, 1]) {
        x.save();
        x.beginPath();
        x.rect(X, Y + deep * 8 * S, cw, ch);
        x.clip();
        x.translate(X + cw / 2 - 4 * k, Y + deep * 8 * S + ch / 2 - 6 * k);
        x.rotate((RECIPE.lean * Math.PI) / 180);
        x.scale(k, k);
        L.forEach((q, i) => {
          x.save();
          x.translate(q.x, q.y * 100);
          x.rotate(q.a);
          x.scale(q.k, q.k);
          x.lineWidth = 17;
          x.fillStyle = x.strokeStyle = '#0f0';
          for (let e = 1; e <= 5; e++) {
            x.strokeText(q.t, e * 1.6, e * 3.5);
            x.fillText(q.t, e * 1.6, e * 3.5);
          }
          if (deep) x.fillStyle = x.strokeStyle = '#000';
          x.strokeText(q.t, 0, 0);
          x.fillText(q.t, 0, 0);
          x.fillStyle = deep ? (i % 2 ? '#00f' : '#000') : '#ff0';
          x.fillText(q.t, 0, 0);
          if (deep) {
            // lit from above: the lower half is in shade, cut on a slant
            x.beginPath();
            x.moveTo(-q.w * 0.6, 10);
            x.lineTo(q.w * 0.6, -3);
            x.lineTo(q.w * 0.6, 80);
            x.lineTo(-q.w * 0.6, 80);
            x.clip();
            x.fillStyle = i % 2 ? '#f0f' : '#f00';
            x.fillText(q.t, 0, 0);
          }
          x.restore();
        });
        x.restore();
      }
    }
    const line = (pts, close) => {
      x.beginPath();
      pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
      if (close) x.closePath();
    };
    const sign = {
      // the font's own 1 has a slab under it and reads as an i when it is small
      1: () => {
        line(
          [
            [-46, -34],
            [-2, -74],
            [34, -74],
            [34, 76],
            [-12, 76],
            [-12, -20],
            [-46, 2],
          ],
          true,
        );
        x.fill();
      },
      cross: () => {
        line([
          [-52, -56],
          [50, 54],
        ]);
        x.stroke();
        line([
          [54, -50],
          [-50, 50],
        ]);
        x.stroke();
      },
      drop: () => {
        x.beginPath();
        x.moveTo(4, -84);
        x.bezierCurveTo(26, -34, 62, -6, 58, 34);
        x.bezierCurveTo(54, 86, -54, 86, -58, 34);
        x.bezierCurveTo(-60, -4, -18, -34, 4, -84);
        x.fill();
      },
      star: () => {
        const p = [];
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5 - Math.PI / 2,
            q = i % 2 ? 42 : 92;
          p.push([Math.cos(a) * q, Math.sin(a) * q + 6]);
        }
        line(p, true);
        x.fill();
      },
      hand: () => {
        // an open glove: four fat fingers' worth in three strokes, a thumb, a palm
        x.lineWidth *= 1;
        const w = x.lineWidth;
        x.lineWidth = w + 6;
        for (const [a, b, d, e] of [
          [-34, -4, -44, -58],
          [0, -8, 0, -76],
          [34, -4, 42, -58],
          [44, 34, 80, 2],
        ]) {
          line([
            [a, b],
            [d, e],
          ]);
          x.stroke();
        }
        x.beginPath();
        x.ellipse(2, 30, 50, 48, 0, 0, 7);
        x.fill();
        x.lineWidth = w;
      },
      flat: () => {
        line([
          [-78, 26],
          [-10, 0],
          [50, -14],
        ]);
        x.stroke();
        line(
          [
            [26, -58],
            [86, -22],
            [40, 32],
          ],
          true,
        );
        x.fill();
      },
      high: () => {
        x.beginPath();
        x.moveTo(-76, 70);
        x.bezierCurveTo(-58, -92, 30, -92, 52, 6);
        x.stroke();
        line(
          [
            [14, 6],
            [92, -6],
            [62, 74],
          ],
          true,
        );
        x.fill();
      },
      lock: () => {
        x.beginPath();
        x.arc(0, -22, 34, Math.PI, 0);
        x.stroke();
        line([
          [-34, -22],
          [-34, 0],
        ]);
        x.stroke();
        line([
          [34, -22],
          [34, 0],
        ]);
        x.stroke();
        x.beginPath();
        x.roundRect(-58, -4, 116, 80, 16);
        x.fill();
      },
      road: () => {
        // two wheels and a bonnet: something will drive off with it
        x.beginPath();
        x.roundRect(-84, -10, 168, 52, 20);
        x.fill();
        x.beginPath();
        x.roundRect(-46, -56, 88, 66, 24);
        x.fill();
        for (const q of [-44, 44]) {
          x.beginPath();
          x.arc(q, 46, 24, 0, 7);
          x.fill();
        }
      },
      chev: () => {
        line(
          [
            [-40, -70],
            [66, 0],
            [-40, 70],
            [-10, 0],
          ],
          true,
        );
        x.fill();
      },
      sweat: () => sign.drop(),
      // turns round and comes home
      loop: () => {
        x.beginPath();
        x.moveTo(-70, 58);
        x.lineTo(14, 58);
        x.bezierCurveTo(92, 58, 92, -44, 14, -44);
        x.lineTo(-14, -44);
        x.stroke();
        line(
          [
            [-10, -92],
            [-10, 6],
            [-84, -44],
          ],
          true,
        );
        x.fill();
      },
      // a gob of something, running down
      goo: () => {
        x.beginPath();
        x.ellipse(0, -26, 74, 48, 0, 0, 7);
        x.fill();
        for (const [a, b] of [
          [-48, 34],
          [-10, 78],
          [30, 20],
          [56, 52],
        ]) {
          line([
            [a, -20],
            [a, b],
          ]);
          x.stroke();
        }
      },
      chute: () => {
        x.beginPath();
        x.moveTo(-84, -4);
        x.bezierCurveTo(-84, -104, 84, -104, 84, -4);
        x.quadraticCurveTo(56, -30, 28, -4);
        x.quadraticCurveTo(0, -30, -28, -4);
        x.quadraticCurveTo(-56, -30, -84, -4);
        x.fill();
        const w = x.lineWidth;
        x.lineWidth = w * 0.42;
        for (const q of [-74, -26, 26, 74]) {
          line([
            [q, -8],
            [0, 82],
          ]);
          x.stroke();
        }
        x.lineWidth = w;
      },
      arrow: () => {
        line(
          [
            [-84, -26],
            [2, -26],
            [2, -74],
            [88, 0],
            [2, 74],
            [2, 26],
            [-84, 26],
          ],
          true,
        );
        x.fill();
      },
      magnet: () => {
        const w = x.lineWidth;
        x.lineWidth = w + 18;
        x.lineCap = 'butt';
        x.beginPath();
        x.moveTo(-46, 30);
        x.lineTo(-46, -12);
        x.arc(0, -12, 46, Math.PI, 0);
        x.lineTo(46, 30);
        x.stroke();
        // its two shoes, with a gap
        for (const q of [-46, 46]) {
          line([
            [q, 44],
            [q, 76],
          ]);
          x.stroke();
        }
        x.lineCap = 'round';
        x.lineWidth = w;
      },
      // two places changing hands
      swap: () => {
        for (const q of [1, -1])
          line(
            [
              [-84 * q, -52 * q],
              [22 * q, -52 * q],
              [22 * q, -88 * q],
              [88 * q, -34 * q],
              [22 * q, 8 * q],
              [22 * q, -18 * q],
              [-84 * q, -18 * q],
            ],
            true,
          ),
            x.fill();
      },
      // two arrowheads backwards
      back: () => {
        for (const q of [0, 78]) {
          line(
            [
              [-86 + q, 0],
              [2 + q, -66],
              [2 + q, 66],
            ],
            true,
          );
          x.fill();
        }
      },
      // its ring is at the top: that is where the rope is tied
      anchor: () => {
        const w = x.lineWidth;
        x.lineWidth = w * 0.72;
        x.beginPath();
        x.arc(0, -68, 17, 0, 7);
        x.stroke();
        x.lineWidth = w * 0.95;
        line([
          [0, -46],
          [0, 66],
        ]);
        x.stroke();
        line([
          [-36, -24],
          [36, -24],
        ]);
        x.stroke();
        x.beginPath();
        x.arc(0, 4, 64, 0.22, Math.PI - 0.22);
        x.stroke();
        for (const q of [-1, 1]) {
          line(
            [
              [84 * q, 34],
              [66 * q, -14],
              [38 * q, 26],
            ],
            true,
          );
          x.fill();
        }
        x.lineWidth = w;
      },
      // paint going down a hole
      spiral: () => {
        const p = [];
        for (let i = 0; i <= 40; i++) {
          const a = i * 0.29,
            q = 6 + i * 1.95;
          p.push([Math.cos(a) * q, Math.sin(a) * q]);
        }
        line(p);
        x.stroke();
      },
      crack: () => {
        const w = x.lineWidth;
        x.lineWidth = w * 0.62;
        for (const q of [
          [0, 0, 22, -40, 4, -88],
          [0, 0, 48, -8, 86, -34],
          [0, 0, 34, 36, 78, 52],
          [0, 0, -8, 46, 12, 88],
          [0, 0, -46, 26, -78, 62],
          [0, 0, -38, -24, -86, -22],
          [0, 0, -30, -52, -52, -78],
        ]) {
          line([
            [q[0], q[1]],
            [q[2], q[3]],
            [q[4], q[5]],
          ]);
          x.stroke();
        }
        x.lineWidth = w;
      },
    };
    for (const w of SIGNS) {
      const [u, v] = cells.get(w);
      x.save();
      x.beginPath();
      x.rect(u * c.width, v * c.height, S, S);
      x.clip();
      x.translate((u + 0.5 / COLS) * c.width, (v + 0.5 / ROWS) * c.height);
      both((col, back) => {
        x.fillStyle = x.strokeStyle = col;
        if (sign[w]) {
          if (back) {
            // grow the shape by drawing it in a ring of places
            for (let i = 0; i < 16; i++) {
              x.save();
              x.translate(Math.cos((i * Math.PI) / 8) * 17 + 3, Math.sin((i * Math.PI) / 8) * 17 + 4);
              x.lineWidth = 27;
              sign[w]();
              x.restore();
            }
          } else {
            x.lineWidth = 27;
            sign[w]();
          }
        } else {
          x.font = `400 190px ${FONT}`;
          x.lineWidth = 40;
          x.rotate(-0.06);
          if (back) x.strokeText(w, 5, 10);
          else x.fillText(w, 0, 4);
        }
      });
      x.restore();
    }
    sheetT.needsUpdate = true;
  };
  draw();
  const face = new FontFace(RECIPE.font, `url(${new URL('../../data/ui/risky.ttf', import.meta.url).href})`);
  face
    .load()
    .then((f) => {
      document.fonts.add(f);
      draw();
    })
    .catch(() => {});
  return sheetT;
}
