// What is on the pictures: our own landscapes, creatures, tops and patterns. Each draws itself into g, w by h pixels, in flat clear shapes.
import { dice } from '../../map/shape.js';
const { PI, sin, cos, max } = Math;
const T = PI * 2;
/** pencils: everything takes a colour first */
const pen = (g) => {
  const P = {
    box: (c, x, y, w, h, r = 0) => {
      g.fillStyle = c;
      g.beginPath();
      if (r) g.roundRect(x, y, w, h, r);
      else g.rect(x, y, w, h);
      g.fill();
    },
    dot: (c, x, y, r, ry = r, a = 0) => {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(x, y, r, ry, a, 0, T);
      g.fill();
    },
    ring: (c, x, y, r, w) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.arc(x, y, r, 0, T);
      g.stroke();
    },
    /** a closed shape: [[x, y], ..] with straight sides */
    poly: (c, q) => {
      g.fillStyle = c;
      g.beginPath();
      q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.fill();
    },
    /** a closed shape with a soft outline through the middles of its sides */
    blob: (c, q) => {
      const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        n = q.length;
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(...m(q[n - 1], q[0]));
      q.forEach((p, i) => g.quadraticCurveTo(...p, ...m(p, q[(i + 1) % n])));
      g.fill();
    },
    line: (c, w, q, dash) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineCap = dash ? 'butt' : 'round';
      g.lineJoin = 'round';
      g.setLineDash(dash || []);
      g.beginPath();
      q.forEach((p, i) => (p.length === 6 ? g.bezierCurveTo(...p) : i ? g.lineTo(...p) : g.moveTo(...p)));
      g.stroke();
      g.setLineDash([]);
    },
  };
  return P;
};
/** a band of hills from one side to the other */
const hills = (p, c, w, h, y, up, n, k) => {
  const q = [[-9, h + 9], [-9, y]]; // prettier-ignore
  for (let i = 0; i <= n; i++) q.push([(w * i) / n, y - up * (0.5 + 0.5 * sin(i * 2.1 + k))]);
  q.push([w + 9, y], [w + 9, h + 9]);
  p.blob(c, q);
};
const tree = (p, x, y, r, c = '#5f8a5c') => (p.box('#7a5238', x - r * 0.12, y - r * 0.4, r * 0.24, r * 0.9), p.dot(c, x, y - r, r), p.dot('#7ba56f', x - r * 0.25, y - r * 1.25, r * 0.5)); // prettier-ignore
/** a spinning top seen from the side */
const top = (p, x, y, r, a, b, c) => {
  p.poly(c, [[x - r * 0.3, y + r * 0.35], [x + r * 0.3, y + r * 0.35], [x, y + r * 0.95]]); // prettier-ignore
  p.dot(b, x, y + r * 0.18, r * 0.72, r * 0.26);
  p.dot(a, x, y, r, r * 0.32);
  p.dot(b, x, y - r * 0.08, r * 0.62, r * 0.18);
  p.box(c, x - r * 0.13, y - r * 0.62, r * 0.26, r * 0.55, r * 0.1);
  p.dot(a, x, y - r * 0.64, r * 0.2, r * 0.13);
};
const face = (p, x, y, r) => {
  for (const s of [-1, 1]) p.dot('#33283f', x + s * r * 0.36, y, r * 0.13, r * 0.18), p.dot('#fff', x + s * r * 0.36 + r * 0.05, y - r * 0.07, r * 0.05); // prettier-ignore
};
const smile = (g, x, y, r) => {
  g.strokeStyle = '#33283f';
  g.lineWidth = max(2, r * 0.08);
  g.lineCap = 'round';
  g.beginPath();
  g.arc(x, y, r * 0.2, 0.25, PI - 0.25);
  g.stroke();
};
const SMALL = {
  hills(g, w, h, p) {
    p.box('#f6d9a4', 0, 0, w, h);
    p.dot('#fff3cf', w * 0.68, h * 0.3, w * 0.13);
    hills(p, '#d9a0a0', w, h, h * 0.6, h * 0.16, 5, 1);
    hills(p, '#8fae8c', w, h, h * 0.75, h * 0.14, 4, 3);
    hills(p, '#55795f', w, h, h * 0.92, h * 0.12, 5, 5);
  },
  sea(g, w, h, p) {
    p.box('#bfe3e4', 0, 0, w, h);
    p.box('#5aa3ad', 0, h * 0.5, w, h);
    p.box('#3e8292', 0, h * 0.72, w, h);
    p.poly('#fff4dc', [[w * 0.46, h * 0.2], [w * 0.46, h * 0.52], [w * 0.2, h * 0.52]]); // prettier-ignore
    p.poly('#ef8a5b', [[w * 0.5, h * 0.26], [w * 0.5, h * 0.52], [w * 0.72, h * 0.52]]); // prettier-ignore
    p.poly('#7a4a3a', [[w * 0.18, h * 0.56], [w * 0.78, h * 0.56], [w * 0.66, h * 0.66], [w * 0.28, h * 0.66]]); // prettier-ignore
  },
  peaks(g, w, h, p) {
    p.box('#cfe2ea', 0, 0, w, h);
    p.poly('#8c9cbc', [[-5, h], [w * 0.36, h * 0.24], [w * 0.8, h]]);
    p.poly('#fff', [[w * 0.36, h * 0.24], [w * 0.24, h * 0.44], [w * 0.36, h * 0.4], [w * 0.47, h * 0.43]]); // prettier-ignore
    p.poly('#6d7da3', [[w * 0.3, h], [w * 0.74, h * 0.42], [w * 1.2, h]]);
    hills(p, '#6f9a78', w, h, h * 0.86, h * 0.08, 4, 2);
  },
  wood(g, w, h, p) {
    p.box('#f3e2b8', 0, 0, w, h);
    p.box('#a7bf86', 0, h * 0.74, w, h);
    for (const [x, k] of [[0.18, 1], [0.42, 1.25], [0.66, 0.9], [0.88, 1.15]]) p.poly(k > 1.1 ? '#3f6b58' : '#5b8a68', [[w * x, h * (0.72 - 0.4 * k)], [w * (x + 0.14), h * 0.78], [w * (x - 0.14), h * 0.78]]), p.box('#7a5238', w * x - 3, h * 0.78, 6, h * 0.07); // prettier-ignore
  },
  moon(g, w, h, p) {
    p.box('#33406e', 0, 0, w, h);
    p.dot('#fbeab2', w * 0.6, h * 0.32, w * 0.2);
    p.dot('#33406e', w * 0.5, h * 0.28, w * 0.17);
    for (const [x, y] of [[0.2, 0.2], [0.3, 0.45], [0.82, 0.56], [0.14, 0.6]]) p.dot('#fbeab2', w * x, h * y, 2.4); // prettier-ignore
    hills(p, '#222c52', w, h, h * 0.84, h * 0.14, 4, 1);
  },
  boat(g, w, h, p) {
    p.box('#f7c9a0', 0, 0, w, h);
    p.dot('#fff0c8', w * 0.5, h * 0.42, w * 0.2);
    p.box('#d9785a', 0, h * 0.56, w, h);
    p.box('#f3a77c', w * 0.38, h * 0.62, w * 0.24, 4);
    p.box('#f3a77c', w * 0.32, h * 0.7, w * 0.36, 4);
    p.poly('#4a3350', [[w * 0.2, h * 0.76], [w * 0.8, h * 0.76], [w * 0.68, h * 0.86], [w * 0.32, h * 0.86]]); // prettier-ignore
    p.box('#4a3350', w * 0.49, h * 0.52, 4, h * 0.26);
  },
  cat(g, w, h, p) {
    p.box('#9fd3c4', 0, 0, w, h);
    const x = w / 2, y = h * 0.56, r = w * 0.32; // prettier-ignore
    for (const s of [-1, 1]) p.poly('#ea7a3c', [[x + s * r * 0.95, y - r * 1.15], [x + s * r * 0.15, y - r * 0.75], [x + s * r * 0.95, y - r * 0.1]]); // prettier-ignore
    p.dot('#ea7a3c', x, y, r, r * 0.86);
    p.dot('#fff1d6', x, y + r * 0.4, r * 0.5, r * 0.36);
    face(p, x, y, r);
    smile(g, x, y + r * 0.3, r);
  },
  gull(g, w, h, p) {
    p.box('#f3c56a', 0, 0, w, h);
    const x = w / 2, y = h * 0.52, r = w * 0.3; // prettier-ignore
    p.dot('#fffaf0', x, y + r * 0.9, r * 1.05, r * 0.9);
    p.dot('#fffaf0', x, y, r, r * 0.95);
    face(p, x, y - r * 0.1, r);
    p.poly('#ef8a3c', [[x - r * 0.26, y + r * 0.16], [x + r * 0.26, y + r * 0.16], [x, y + r * 0.55]]); // prettier-ignore
  },
  crab(g, w, h, p) {
    p.box('#fbe3b6', 0, 0, w, h);
    const x = w / 2, y = h * 0.6, r = w * 0.32; // prettier-ignore
    for (const s of [-1, 1]) p.dot('#4c68b0', x + s * r * 1.05, y - r * 0.75, r * 0.34), p.poly('#fbe3b6', [[x + s * r * 1.05, y - r * 0.7], [x + s * r * 0.9, y - r * 1.2], [x + s * r * 1.25, y - r * 1.2]]); // prettier-ignore
    p.dot('#5a7bcb', x, y, r, r * 0.72);
    face(p, x, y - r * 0.2, r);
    smile(g, x, y + r * 0.08, r);
  },
  frog(g, w, h, p) {
    p.box('#e9a9b0', 0, 0, w, h);
    const x = w / 2, y = h * 0.58, r = w * 0.32; // prettier-ignore
    for (const s of [-1, 1]) p.dot('#5f9a62', x + s * r * 0.5, y - r * 0.7, r * 0.34);
    p.dot('#5f9a62', x, y, r, r * 0.8);
    for (const s of [-1, 1]) p.dot('#fff', x + s * r * 0.5, y - r * 0.74, r * 0.2), p.dot('#33283f', x + s * r * 0.5, y - r * 0.72, r * 0.11); // prettier-ignore
    smile(g, x, y + r * 0.02, r * 1.8);
  },
  top1: (g, w, h, p) => (p.box('#fff1d6', 0, 0, w, h), top(p, w / 2, h * 0.5, w * 0.36, '#e2543a', '#f7c95c', '#3f4bd1')),
  top2: (g, w, h, p) => (p.box('#3d5a80', 0, 0, w, h), p.dot('#54759d', w / 2, h / 2, w * 0.42), top(p, w / 2, h * 0.5, w * 0.34, '#f7c95c', '#fff1d6', '#e2543a')),
  top3: (g, w, h, p) => (p.box('#e8b45a', 0, 0, w, h), top(p, w / 2, h * 0.5, w * 0.36, '#4f9a8a', '#fff1d6', '#6a3f5c')),
  house(g, w, h, p) {
    p.box('#f8dfae', 0, 0, w, h);
    hills(p, '#9cbd85', w, h, h * 0.78, h * 0.1, 4, 2);
    p.box('#fff6e6', w * 0.28, h * 0.46, w * 0.44, h * 0.32);
    p.poly('#c8583c', [[w * 0.2, h * 0.48], [w * 0.5, h * 0.24], [w * 0.8, h * 0.48]]);
    p.box('#c98a4b', w * 0.44, h * 0.6, w * 0.13, h * 0.18);
    p.box('#f7c95c', w * 0.32, h * 0.54, w * 0.09, h * 0.08);
    p.box('#f7c95c', w * 0.6, h * 0.54, w * 0.09, h * 0.08);
  },
  bridge(g, w, h, p) {
    p.box('#d8ead9', 0, 0, w, h);
    p.box('#7fb8c4', 0, h * 0.62, w, h);
    g.strokeStyle = '#c8402f';
    g.lineWidth = 9;
    g.beginPath();
    g.arc(w / 2, h * 1.02, w * 0.62, PI * 1.2, PI * 1.8);
    g.stroke();
    tree(p, w * 0.16, h * 0.5, w * 0.13);
    tree(p, w * 0.86, h * 0.46, w * 0.15, '#d98a9a');
  },
  nest(g, w, h, p) {
    p.box('#a9bfd0', 0, 0, w, h);
    p.line('#6b4c3c', 7, [[0, h * 0.72], [w, h * 0.6]]); // prettier-ignore
    p.dot('#8a6242', w / 2, h * 0.58, w * 0.32, h * 0.14);
    for (const s of [-0.13, 0.02, 0.16]) p.dot('#e8f1ea', w * (0.5 + s), h * 0.49, w * 0.08, w * 0.1);
    p.poly('#a77a50', [[w * 0.18, h * 0.55], [w * 0.82, h * 0.55], [w * 0.7, h * 0.7], [w * 0.3, h * 0.7]]); // prettier-ignore
  },
}; // prettier-ignore
/** crossing bands of colour, thick and thin */
const tartan = (g, w, h, p, base, a, b, c) => {
  p.box(base, 0, 0, w, h);
  for (const [k, u, col, o] of [
    [0.12, 0.2, a, 0.6],
    [0.62, 0.2, a, 0.6],
    [0.42, 0.05, b, 0.9],
    [0.92, 0.05, b, 0.9],
    [0.2, 0.025, c, 0.9],
    [0.7, 0.025, c, 0.9],
  ]) {
    // prettier-ignore
    g.globalAlpha = o;
    p.box(col, w * k, 0, w * u, h);
    p.box(col, 0, h * k, w, h * u);
  }
  g.globalAlpha = 1;
};
/** the edge of a carpet: bands inwards */
const border = (p, w, h, list) => {
  let e = 0;
  for (const [c, t] of list) p.box(c, e, e, w - e * 2, h - e * 2), (e += t);
  return e;
};
export const DRAW = {
  ...Object.fromEntries(Object.entries(SMALL).map(([k, f]) => [k, (g, w, h) => f(g, w, h, pen(g))])),
  plain(g, w, h) {
    pen(g).box('#efe0c2', 0, 0, w, h);
  },
  /** a little town with roads. Quiet colours: a battle is fought on top of it */
  town(g, w, h) {
    const p = pen(g),
      road = '#8f959f',
      e = dice(8);
    border(p, w, h, [['#5d6673', 14], ['#93b189', 0]]); // prettier-ignore
    p.blob('#a3bd94', [[60, 60], [420, 40], [500, 260], [300, 330], [40, 300]]); // prettier-ignore
    p.blob('#a3bd94', [[620, 560], [990, 520], [990, 840], [640, 830]]); // prettier-ignore
    p.blob('#ecc873', [[640, 30], [1000, 30], [1000, 300], [830, 270], [700, 200]]); // prettier-ignore
    p.blob('#ecc873', [[20, 560], [220, 540], [330, 700], [260, 860], [20, 860]]); // prettier-ignore
    const ways = [
      [[14, 380], [200, 380, 260, 170, 470, 170], [700, 170, 640, 380, 800, 380], [900, 380, 930, 380, 1010, 380]],
      [[470, 14], [470, 170, 470, 170, 470, 170]],
      [[14, 520], [140, 520, 240, 380, 340, 500], [440, 640, 420, 700, 600, 700], [820, 700, 700, 480, 1010, 480]],
      [[600, 700], [600, 780, 600, 800, 600, 860]],
      [[800, 380], [860, 380, 850, 480, 850, 520]],
    ]; // prettier-ignore
    for (const q of ways) p.line('#a9aeb6', 74, q);
    for (const q of ways) p.line(road, 62, q);
    for (const q of ways) p.line('#f3ead2', 5, q, [22, 20]);
    p.dot('#a9aeb6', 470, 170, 78);
    p.dot(road, 470, 170, 72);
    p.dot('#93b189', 470, 170, 36);
    tree(p, 470, 186, 20);
    for (const [x, y, a] of [[250, 300, 0], [700, 270, 0], [600, 790, 1], [930, 380, 1], [120, 380, 1]]) for (let i = -2; i < 3; i++) a ? p.box('#f3ead2', x + i * 12 - 4, y - 28, 7, 56) : p.box('#f3ead2', x + i * 12 - 4, y - 24, 7, 48); // prettier-ignore
    p.blob('#6fb0bd', [[70, 640], [190, 620], [230, 740], [150, 800], [60, 760]]); // prettier-ignore
    p.blob('#8cc6cc', [[95, 660], [170, 650], [190, 720], [120, 750]]); // prettier-ignore
    const home = (x, y, w, h, wall, roof, n = 2) => {
      p.box('#7f9a78', x + 6, y + 8, w, h);
      p.box(wall, x, y, w, h);
      p.poly(roof, [[x - 8, y], [x + w * 0.2, y - h * 0.5], [x + w * 0.8, y - h * 0.5], [x + w + 8, y]]); // prettier-ignore
      for (let i = 0; i < n; i++) p.box('#6b7f96', x + (w * (i + 0.5)) / n - 9, y + h * 0.22, 18, 20);
      p.box('#8a5a3c', x + w / 2 - 8, y + h - 26, 16, 26);
    };
    home(80, 130, 130, 80, '#f6e6c4', '#c8674c');
    home(280, 60, 100, 60, '#e9b7a0', '#5f7896');
    home(700, 90, 120, 74, '#fbf0dc', '#b85a48', 3);
    home(880, 140, 90, 70, '#cddbe0', '#5f7896');
    home(470, 390, 120, 76, '#f6e6c4', '#c8674c', 3);
    home(680, 590, 110, 70, '#fbf0dc', '#b85a48');
    home(870, 640, 110, 80, '#e9b7a0', '#5f7896');
    home(330, 760, 130, 70, '#cddbe0', '#c8674c', 3);
    for (const [x, y] of [[60, 280], [150, 290], [390, 300], [600, 60], [620, 320], [560, 560], [260, 610], [500, 820], [720, 800], [800, 790], [960, 790], [940, 580], [60, 470], [390, 560], [700, 440], [960, 260]]) tree(p, x, y + 18, e.in(17, 25)); // prettier-ignore
    for (const [x, y, c, a] of [[330, 206, '#d9604a', -0.9], [960, 366, '#f2c14e', 0], [505, 676, '#4c78a8', 0.35], [890, 497, '#d9604a', -0.1]]) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      p.box(c, -20, -11, 40, 22, 7);
      p.box('#dfeef0', -8, -8, 16, 16, 3);
      g.restore();
    } // prettier-ignore
  },
  /** dark, with rows of circles */
  rings(g, w, h) {
    const p = pen(g),
      e = border(p, w, h, [['#3b3340', 12], ['#8f5148', 7], ['#463c4a', 0]]), // prettier-ignore
      cols = ['#a9604c', '#c79a5c', '#7d8f7a', '#b9a88c', '#7b6484'];
    const s = 47;
    for (let j = 0; e + s * (j + 0.5) < h - e; j++)
      for (let i = 0; e + s * (i + 0.5) < w - e; i++) {
        const x = e + s * (i + 0.55), y = e + s * (j + 0.6), c = cols[(i * 2 + j * 3) % 5]; // prettier-ignore
        p.dot(c, x, y, s * 0.37);
        p.dot('#463c4a', x, y, s * 0.25);
        p.dot(cols[(i + j) % 5], x, y, s * 0.14);
      }
  },
  /** night blue with big diamonds and a red edge */
  diamonds(g, w, h) {
    const p = pen(g),
      e = border(p, w, h, [['#28304f', 10], ['#b2473c', 22], ['#e6c07a', 5], ['#2f3a63', 0]]), // prettier-ignore
      cols = ['#c9594a', '#e2b45c', '#5c9a94', '#8f6aa0', '#dfd0ae'],
      nx = 6,
      ny = 5,
      W = (w - e * 2) / nx,
      H = (h - e * 2) / ny;
    const dia = (c, x, y, k) => p.poly(c, [[x, y - (H / 2) * k], [x + (W / 2) * k, y], [x, y + (H / 2) * k], [x - (W / 2) * k, y]]); // prettier-ignore
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = e + W * (i + 0.5), y = e + H * (j + 0.5); // prettier-ignore
        dia(cols[(i + j * 2) % 5], x, y, 0.86);
        dia('#2f3a63', x, y, 0.56);
        dia(cols[(i * 3 + j + 1) % 5], x, y, 0.32);
      }
  },
  /** nearly black with large pale flowers */
  flowers(g, w, h) {
    const p = pen(g);
    border(p, w, h, [['#2f2a38', 12], ['#d8b06a', 4], ['#3a3444', 0]]); // prettier-ignore
    const fl = (x, y, r, c, a) => {
      for (let i = 0; i < 6; i++) p.dot(c, x + cos(a + (i / 6) * T) * r * 0.62, y + sin(a + (i / 6) * T) * r * 0.62, r * 0.42, r * 0.27, a + (i / 6) * T); // prettier-ignore
      p.dot('#e8b85a', x, y, r * 0.26);
    };
    const leaf = (x, y, a, r) => p.dot('#6f8f6c', x + cos(a) * r, y + sin(a) * r, r * 0.6, r * 0.2, a);
    for (const [x, y, r, c, a] of [
      [90, 90, 56, '#e9d3bf', 0],
      [256, 185, 80, '#d98478', 0.3],
      [420, 280, 58, '#e9d3bf', 0.2],
      [420, 90, 50, '#c9a3bd', 0.1],
      [92, 285, 52, '#c9a3bd', 0.5],
      [256, 50, 30, '#e9b56a', 0],
      [256, 325, 30, '#e9b56a', 0],
    ]) {
      // prettier-ignore
      for (let i = 0; i < 4; i++) leaf(x, y, a + 0.5 + (i / 4) * T, r * 1.2);
      fl(x, y, r, c, a);
    }
  },
  /** black with coloured loops and a red edge */
  loops(g, w, h) {
    const p = pen(g),
      e = border(p, w, h, [['#c2453a', 20], ['#2f2b36', 0]]), // prettier-ignore
      cols = ['#e2b23f', '#4f9a8a', '#d9604a', '#5a7bcb', '#e8dcc0', '#8f6aa0'];
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++) {
        const x = e + ((w - e * 2) * (i + 0.5)) / 4, y = e + ((h - e * 2) * (j + 0.5)) / 3; // prettier-ignore
        p.ring(cols[(i + j * 2) % 6], x, y, 44, 11);
        p.ring(cols[(i * 2 + j + 3) % 6], x, y, 23, 9);
      }
  },
  /** an old map of a world that is not ours, with small pictures along its edge */
  world(g, w, h) {
    const p = pen(g);
    border(p, w, h, [['#a9743c', 8], ['#f0dcae', 0]]); // prettier-ignore
    const m = 86,
      X = m, Y = m * 0.86, W = w - m * 2, H = h - m * 1.72, R = H / 2; // prettier-ignore
    p.box('#cfa866', X - 5, Y - 5, W + 10, H + 10);
    p.box('#efd9a4', X, Y, W, H);
    const names = Object.keys(SMALL);
    const pic = (x, y, i) => {
      g.save();
      g.translate(x, y);
      g.beginPath();
      g.rect(0, 0, 66, 58);
      g.clip();
      g.scale(66 / 128, 66 / 128);
      g.translate(0, -30);
      SMALL[names[i % 16]](g, 128, 160, pen(g));
      g.restore();
    };
    for (let i = 0; i < 12; i++) pic(14 + i * 77.5, 10, i * 3 + 1), pic(14 + i * 77.5, h - 68, i * 5 + 4);
    for (let i = 0; i < 5; i++) pic(14, 82 + i * 82, i * 7 + 2), pic(w - 80, 82 + i * 82, i * 3 + 6);
    for (const s of [-1, 1]) {
      const cx = w / 2 + s * W * 0.245, cy = h / 2; // prettier-ignore
      p.dot('#b98a4a', cx, cy, R * 0.98);
      g.save();
      g.beginPath();
      g.arc(cx, cy, R * 0.94, 0, T);
      g.clip();
      p.dot('#8fc0bd', cx, cy, R);
      const land = (c, q) => p.blob(c, q.map(([x, y]) => [cx + x * R, cy + y * R])); // prettier-ignore
      if (s < 0) {
        land('#e0a45e', [[-0.7, -0.6], [-0.1, -0.8], [0.3, -0.5], [0.05, -0.2], [-0.2, 0.05], [-0.6, -0.1]]); // prettier-ignore
        land('#a9bd7c', [[-0.1, 0.1], [0.4, 0.1], [0.45, 0.5], [0.1, 0.9], [-0.1, 0.5]]); // prettier-ignore
        land('#d98a7a', [[0.55, -0.3], [0.8, -0.3], [0.8, 0], [0.6, 0]]); // prettier-ignore
      } else {
        land('#a9bd7c', [[-0.6, -0.7], [0.2, -0.9], [0.75, -0.5], [0.5, -0.1], [0, -0.15], [-0.5, -0.2]]); // prettier-ignore
        land('#d98a7a', [[-0.5, 0], [0, -0.05], [0.1, 0.3], [-0.2, 0.75], [-0.4, 0.4]]); // prettier-ignore
        land('#e0a45e', [[0.35, 0.3], [0.75, 0.3], [0.7, 0.65], [0.35, 0.6]]); // prettier-ignore
      }
      for (const k of [0.33, 0.66]) {
        g.strokeStyle = '#ffffff55';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(cx, cy, R * k, R * 0.94, 0, 0, T);
        g.stroke();
      }
      p.box('#ffffff55', cx - R, cy - 1, R * 2, 2);
      g.restore();
    }
    top(p, w / 2, Y + H * 0.16, 30, '#c8583c', '#f7c95c', '#3d5a80');
    top(p, w / 2, Y + H * 0.88, 24, '#4f9a8a', '#fff1d6', '#c8583c');
  },
  /** a board full of our own pictures, pinned in rows */
  board(g, w, h) {
    const p = pen(g);
    p.box('#d5ab72', 0, 0, w, h);
    const names = Object.keys(SMALL),
      e = dice(12);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 7; i++) {
        const k = names[(i * 5 + j * 3) % 16];
        g.save();
        g.translate(14 + i * 71 + e.in(0, 6), 12 + j * 97 + e.in(0, 5));
        g.rotate(e.in(-0.05, 0.05));
        p.box('#fffaf0', 0, 0, 60, 82);
        g.translate(4, 4);
        g.beginPath();
        g.rect(0, 0, 52, 65);
        g.clip();
        g.scale(52 / 128, 52 / 128);
        SMALL[k](g, 128, 160, pen(g));
        g.restore();
        p.dot(e.of(['#d9573a', '#4c68b0', '#f2c14e']), 44 + i * 71, 16 + j * 97, 4);
      }
  },
  tartan: (g, w, h) => tartan(g, w, h, pen(g), '#c03a35', '#8a2733', '#2f4a4a', '#f3d98c'),
  tartan2: (g, w, h) => tartan(g, w, h, pen(g), '#3f6a56', '#2c4a4a', '#b8433a', '#f0dcae'),
  check(g, w, h) {
    const p = pen(g);
    p.box('#fbf3e2', 0, 0, w, h);
    for (let i = 0; i < 64; i++) if ((i + ((i / 8) | 0)) % 2) p.box('#3a3540', ((i % 8) * w) / 8, (((i / 8) | 0) * h) / 8, w / 8, h / 8); // prettier-ignore
  },
  stripe(g, w, h) {
    const p = pen(g);
    ['#e9d6b2', '#b9604a', '#e9d6b2', '#5f7a72', '#e9d6b2', '#d9a45a', '#e9d6b2', '#b9604a'].forEach((c, i) => p.box(c, (i * w) / 8, 0, w / 8 + 1, h)); // prettier-ignore
  },
  lavender(g, w, h) {
    const p = pen(g);
    p.box('#b9a6d3', 0, 0, w, h);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) p.dot('#d8cbe8', w * (0.14 + i * 0.25 + (j % 2) * 0.06), h * (0.13 + j * 0.25), w * 0.05); // prettier-ignore
  },
  /** a blue charm: rings with a dark middle */
  eye(g, w, h) {
    const p = pen(g);
    p.box('#f3ead6', 0, 0, w, h);
    for (const [c, r] of [['#2c4fa8', 0.4], ['#fbfaf4', 0.27], ['#6fbfe0', 0.2], ['#22304f', 0.1]]) p.dot(c, w / 2, h / 2, w * r); // prettier-ignore
  },
  runner(g, w, h) {
    const p = pen(g);
    p.box('#b8332f', 0, 0, w, h);
    p.box('#f3d98c', 0, h * 0.08, w, h * 0.05);
    p.box('#f3d98c', 0, h * 0.87, w, h * 0.05);
    for (let i = 0; i < 4; i++) p.poly('#d9604a', [[w * (0.125 + i * 0.25), h * 0.3], [w * (0.2 + i * 0.25), h * 0.5], [w * (0.125 + i * 0.25), h * 0.7], [w * (0.05 + i * 0.25), h * 0.5]]); // prettier-ignore
  },
  lace(g, w, h) {
    const p = pen(g);
    p.box('#b8332f', 0, 0, w, h);
    p.box('#fff6e6', 0, h * 0.16, w, h * 0.68);
    for (let i = 0; i < 8; i++) p.dot('#fff6e6', w * (i / 7), h * 0.16, w * 0.06), p.dot('#fff6e6', w * (i / 7), h * 0.84, w * 0.06), p.dot('#d98a80', w * (i / 7), h * 0.5, w * 0.03), p.dot('#e9b8ac', w * (i / 7), h * 0.28, w * 0.018), p.dot('#e9b8ac', w * (i / 7), h * 0.72, w * 0.018); // prettier-ignore
  },
  /** red hills under a pale sun */
  red(g, w, h) {
    const p = pen(g);
    p.box('#d64a34', 0, 0, w, h);
    p.dot('#f9d9a0', w * 0.6, h * 0.3, w * 0.16);
    hills(p, '#b2342f', w, h, h * 0.62, h * 0.14, 5, 2);
    hills(p, '#862838', w, h, h * 0.8, h * 0.12, 4, 4);
    top(p, w * 0.34, h * 0.8, w * 0.13, '#f7c95c', '#fff1d6', '#4a2747');
  },
  sign(g, w, h) {
    const p = pen(g);
    p.box('#fff3da', 0, 0, w, h);
    g.fillStyle = '#6a3a2c';
    g.font = `700 ${h * 0.5}px "Trebuchet MS", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('DIRECTORS ROOM', w / 2, h * 0.54, w * 0.92);
  },
  /** what a mirror shows: a pale room with two slanted gleams */
  mirror(g, w, h) {
    const p = pen(g);
    p.box('#c9dbe0', 0, 0, w, h);
    p.poly('#dfecee', [[w * 0.05, h * 0.62], [w * 0.7, 0], [w, 0], [w * 0.05, h * 0.92]]); // prettier-ignore
    p.poly('#eef6f5', [[w * 0.2, h], [w, h * 0.24], [w, h * 0.36], [w * 0.34, h]]); // prettier-ignore
  },
};
