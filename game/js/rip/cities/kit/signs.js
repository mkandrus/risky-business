// The sign painter. A city's own signs.js holds a list; all of it is painted onto one sheet, so all lettering of a city is one draw.
//
//   export const SIGNS = {
//     bakery: { w: 3, h: 0.6, k: 200, draw(x, W, H) { fill(x, W, H, '#fff1d6'); word(x, 'Panadería', W / 2, H / 2, H * 0.7, '#d13048', { max: W * 0.9 }); } },
//   }
//   w, h: metres      k: pixels for a metre (160 to 260 is sharp enough)      draw: only ever called in a browser. x is a 2d canvas context
// What draw leaves empty is cut out: letters on their own on a wall need no board.
// Without a browser only the sizes are read, so SIGNS may be imported anywhere.
/** the game's own round letters: all of western Europe, so Spanish too. Not ş ğ ı İ: give those a FACE of the computer's */
export const FACE = '"Risky Split",Risky,"Trebuchet MS",sans-serif',
  PLAIN = '"Trebuchet MS","Segoe UI","Noto Sans",Verdana,sans-serif',
  SERIF = 'Georgia,"Palatino Linotype","Noto Serif",serif';
const INK = '#1e1b45',
  { sin, cos, PI } = Math;
/**
 * Lettering of a sign painter. o: face, weight, fat: how much a round brush thickens it (share of size), edge: colour round it, side: colour of
 * its thickness, max: never wider than that, space: between letters (share of size), roll, align
 */
export function word(x, text, cx, cy, size, c, o = {}) {
  x.save();
  const face = (s) => (x.font = `${o.style || ''} ${o.weight || 400} ${s}px ${o.face || FACE}`);
  if ('letterSpacing' in x) x.letterSpacing = (o.space || 0) * size + 'px';
  face(size);
  const w = x.measureText(text).width;
  if (o.max && w > o.max)
    face((size *= o.max / w)), 'letterSpacing' in x && (x.letterSpacing = (o.space || 0) * size + 'px');
  x.textAlign = o.align || 'center';
  x.textBaseline = 'alphabetic';
  x.lineJoin = x.lineCap = 'round';
  x.translate(cx, cy);
  if (o.roll) x.rotate(o.roll);
  // the middle of the capitals, whatever the font thinks its own middle is
  const q = x.measureText('H'),
    dy = (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2,
    put = (a, b, col, t) => {
      x.fillStyle = x.strokeStyle = col;
      x.lineWidth = t;
      if (t) x.strokeText(text, a, b + dy);
      x.fillText(text, a, b + dy);
    },
    fat = size * (o.fat || 0);
  if (o.side) for (let i = 6; i > 0; i--) put(size * 0.012 * i, size * 0.015 * i, o.side, fat);
  if (o.edge) put(0, 0, o.edge, fat + size * (o.rim || 0.16));
  put(0, 0, c, fat);
  x.restore();
  return size;
}
/** letters along a bow. r: its radius in pixels, over the point cx, cy + r. down: 1 hangs like a smile */
export function bow(x, text, cx, cy, size, c, r, o = {}) {
  x.save();
  x.font = `${o.weight || 400} ${size}px ${o.face || FACE}`;
  const L = [...text],
    gap = (o.space || 0.02) * size,
    W = L.map((l) => x.measureText(l).width + gap),
    all = W.reduce((a, b) => a + b, 0),
    s = o.down ? -1 : 1;
  let a = -all / 2;
  L.forEach((l, i) => {
    const t = ((a + W[i] / 2) / r) * s;
    a += W[i];
    word(x, l, cx + sin(t) * r * s, cy + s * (r - cos(t) * r), size, c, { ...o, roll: t, max: 0 });
  });
  x.restore();
}
export const oval = (x, a, b, r, q, c, t = 0) => (
    (x.fillStyle = c), x.beginPath(), x.ellipse(a, b, r, q, t, 0, 7), x.fill()
  ),
  poly = (x, P, c) => ((x.fillStyle = c), x.beginPath(), P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))), x.closePath(), x.fill()), // prettier-ignore
  line = (x, P, c, t) => ((x.strokeStyle = c), (x.lineWidth = t), (x.lineCap = x.lineJoin = 'round'), x.beginPath(), P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))), x.stroke()), // prettier-ignore
  fill = (x, W, H, c) => ((x.fillStyle = c), x.fillRect(0, 0, W, H)),
  /** a board with round corners, r: share of its height, t: a line round it inside */
  plate = (x, W, H, c, r = 0.2, c2, t = 0.04) => {
    const R = r * H,
      q = (e, k) => (x.beginPath(), x.roundRect(e, e, W - 2 * e, H - 2 * e, Math.max(0, R - e)), (x.fillStyle = k), x.fill()); // prettier-ignore
    q(0, c2 || c);
    if (c2) q(H * t, c);
  },
  border = (x, W, H, c, t) => (
    (x.strokeStyle = c), (x.lineWidth = t), x.strokeRect(t * 1.3, t * 1.3, W - t * 2.6, H - t * 2.6)
  ),
  rays = (x, cx, cy, n, c, R) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        s = (PI / n) * 0.5;
      poly(x, [[cx, cy], [cx + cos(a - s) * R, cy + sin(a - s) * R], [cx + cos(a + s) * R, cy + sin(a + s) * R]], c); // prettier-ignore
    }
  };
/** little pictures, s: about how large */
export const PIC = {
  top(x, a, b, s, c = '#e8452c', c2 = '#ffd56b', c3 = INK) {
    poly(x, [[a - s * 0.07, b + s * 0.14], [a + s * 0.07, b + s * 0.14], [a, b + s * 0.42]], c3); // prettier-ignore
    oval(x, a, b + s * 0.08, s * 0.42, s * 0.16, c3);
    oval(x, a, b, s * 0.42, s * 0.16, c);
    oval(x, a, b - s * 0.03, s * 0.24, s * 0.085, c2);
    x.fillStyle = c3;
    x.fillRect(a - s * 0.035, b - s * 0.28, s * 0.07, s * 0.25);
  },
  cup(x, a, b, s, c = '#fff1d6', c2 = '#7a4a3c') {
    x.strokeStyle = c;
    x.lineWidth = s * 0.07;
    x.beginPath();
    x.ellipse(a + s * 0.32, b, s * 0.12, s * 0.13, 0, -1.7, 1.7);
    x.stroke();
    poly(x, [[a - s * 0.32, b - s * 0.2], [a + s * 0.32, b - s * 0.2], [a + s * 0.22, b + s * 0.24], [a - s * 0.22, b + s * 0.24]], c); // prettier-ignore
    oval(x, a, b - s * 0.2, s * 0.32, s * 0.08, c2);
    oval(x, a, b + s * 0.3, s * 0.42, s * 0.06, c);
  },
  flower(x, a, b, s, c = '#e8447a', c2 = '#ffd56b', n = 6) {
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 2 * PI;
      oval(x, a + cos(t) * s * 0.24, b + sin(t) * s * 0.24, s * 0.19, s * 0.13, c, t);
    }
    oval(x, a, b, s * 0.13, s * 0.13, c2);
  },
  leaf(x, a, b, s, c = '#6f8f45', t = 0) {
    x.save();
    x.translate(a, b);
    x.rotate(t);
    x.fillStyle = c;
    x.beginPath();
    x.moveTo(0, s * 0.5);
    x.quadraticCurveTo(s * 0.36, 0, 0, -s * 0.5);
    x.quadraticCurveTo(-s * 0.36, 0, 0, s * 0.5);
    x.fill();
    x.restore();
  },
  book(x, a, b, s, c = '#e8452c', c2 = '#fff1d6') {
    poly(x, [[a, b - s * 0.18], [a - s * 0.42, b - s * 0.28], [a - s * 0.42, b + s * 0.2], [a, b + s * 0.3]], c); // prettier-ignore
    poly(x, [[a, b - s * 0.18], [a + s * 0.42, b - s * 0.28], [a + s * 0.42, b + s * 0.2], [a, b + s * 0.3]], c); // prettier-ignore
    poly(x, [[a, b - s * 0.22], [a - s * 0.36, b - s * 0.31], [a - s * 0.36, b + s * 0.12], [a, b + s * 0.23]], c2); // prettier-ignore
    poly(x, [[a, b - s * 0.22], [a + s * 0.36, b - s * 0.31], [a + s * 0.36, b + s * 0.12], [a, b + s * 0.23]], c2); // prettier-ignore
  },
};
/** packs a list of signs onto one canvas. Gives { canvas, at: { name: [u0, v0, u1, v1] } } with v up, as textures have it */
export function sheet(SIGNS, size = 2048) {
  const c = document.createElement('canvas'),
    x = c.getContext('2d'),
    at = {},
    L = Object.entries({ white: { w: 0.1, h: 0.1, k: 160, draw: (x, W, H) => fill(x, W, H, '#ffffff') }, ...SIGNS })
      .map(([n, s]) => ({ n, s, w: Math.round(s.w * s.k), h: Math.round(s.h * s.k) }))
      .sort((a, b) => b.h - a.h),
    gap = 6;
  c.width = c.height = size;
  let px = gap,
    py = gap,
    row = 0;
  for (const q of L) {
    if (px + q.w + gap > size) (px = gap), (py += row + gap), (row = 0);
    row = Math.max(row, q.h);
    if (py + q.h > size || q.w > size) throw new Error('the sheet of signs is full at ' + q.n + ': fewer pixels, k');
    const o = document.createElement('canvas');
    o.width = q.w;
    o.height = q.h;
    q.s.draw(o.getContext('2d'), q.w, q.h);
    // its own edge once more all round, so that nothing of a neighbour shines in from far away
    x.drawImage(o, px - 3, py - 3, q.w + 6, q.h + 6);
    x.clearRect(px, py, q.w, q.h);
    x.drawImage(o, px, py);
    at[q.n] = [px / size, 1 - (py + q.h) / size, (px + q.w) / size, 1 - py / size];
    px += q.w + gap;
  }
  return { canvas: c, at };
}
