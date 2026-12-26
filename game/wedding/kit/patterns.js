// Printed, woven and stitched cloth: one square tile each, that repeats. Only ever drawn in a page; the names and sizes may be read anywhere.
//   name: [metres one tile is wide, draw(x, N)]      x: a 2d canvas context, N: pixels of its side. What is drawn must fit at its edges
// A new one: add a line. It is on the sheet by itself, and every maker in cloth.js takes its name
const { PI, sin, cos } = Math;
const all = (x, N, c) => ((x.fillStyle = c), x.fillRect(0, 0, N, N)),
  rect = (x, c, a, b, w, h) => ((x.fillStyle = c), x.fillRect(a, b, w, h)),
  /** drawn nine times, so that it goes on over the edges */
  round = (x, N, f) => {
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) (x.save(), x.translate(a * N, b * N), f(), x.restore()); // prettier-ignore
  },
  oval = (x, c, a, b, r, q = r, t = 0) => ((x.fillStyle = c), x.beginPath(), x.ellipse(a, b, r, q, t, 0, 7), x.fill()),
  gingham =
    (c, half, back = '#fbf7ee') =>
    (x, N) => {
      all(x, N, back);
      const n = 4,
        s = N / n / 2;
      for (let i = 0; i < n; i++) rect(x, half, i * 2 * s, 0, s, N), rect(x, half, 0, i * 2 * s, N, s);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) rect(x, c, i * 2 * s, j * 2 * s, s, s);
    },
  flower = (x, a, b, r, c, c2, n = 5) => {
    for (let i = 0; i < n; i++) oval(x, c, a + cos((i / n) * 2 * PI) * r * 0.6, b + sin((i / n) * 2 * PI) * r * 0.6, r * 0.46, r * 0.34, (i / n) * 2 * PI); // prettier-ignore
    oval(x, c2, a, b, r * 0.3);
  },
  leaf = (x, c, a, b, l, t) => oval(x, c, a, b, l, l * 0.38, t),
  paisley = (x, a, b, s, c, c2, t = 0) => {
    x.save();
    x.translate(a, b);
    x.rotate(t);
    for (const [k, q] of [
      [1, c],
      [0.62, c2],
      [0.3, c],
    ]) {
      // prettier-ignore
      x.fillStyle = q;
      x.beginPath();
      x.moveTo(0, -s * k);
      x.bezierCurveTo(s * 0.95 * k, -s * 0.4 * k, s * 0.75 * k, s * 0.75 * k, 0, s * 0.72 * k);
      x.bezierCurveTo(-s * 0.7 * k, s * 0.7 * k, -s * 0.62 * k, -s * 0.05 * k, s * 0.22 * k, -s * 0.12 * k);
      x.bezierCurveTo(s * 0.2 * k, -s * 0.5 * k, s * 0.1 * k, -s * 0.8 * k, 0, -s * k);
      x.fill();
    }
    x.restore();
  },
  /** rows of small running stitches: what makes an old quilt */
  kantha = (x, N, c = '#fff4dc', rows = 16) => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < 16; i++) rect(x, c, ((i + (j % 2) / 2) / 16) * N, ((j + 0.5) / rows) * N, N / 34, N / 170); // prettier-ignore
  },
  block = (back, c, c2, c3) => (x, N) => {
    all(x, N, back);
    round(x, N, () => {
      for (const [a, b] of [[0.25, 0.25], [0.75, 0.75]]) flower(x, a * N, b * N, N * 0.15, c, c2, 6); // prettier-ignore
      for (const [a, b] of [[0.75, 0.25], [0.25, 0.75]]) for (let i = 0; i < 4; i++) leaf(x, c3, a * N + cos(i * 1.57 + 0.78) * N * 0.09, b * N + sin(i * 1.57 + 0.78) * N * 0.09, N * 0.075, i * 1.57 + 0.78); // prettier-ignore
    });
    kantha(x, N);
  };
export const PATTERNS = {
  plain: [1, (x, N) => all(x, N, '#ffffff')],
  'gingham red': [0.4, gingham('#c4202c', '#e58a86')],
  'gingham teal': [0.4, gingham('#1f8f96', '#86c5c6')],
  'check blue': [0.44, (x, N) => { gingham('#274a9c', '#8ea5d6', '#f2f4fa')(x, N); for (let i = 0; i < 4; i++) rect(x, '#e8edf8', 0, (i / 4 + 0.0625 - 0.008) * N, N, N * 0.016), rect(x, '#e8edf8', (i / 4 + 0.0625 - 0.008) * N, 0, N * 0.016, N); }], // prettier-ignore
  /** the dessert table: broad red and cream with small diamonds */
  'sari stripe': [0.8, (x, N) => {
    all(x, N, '#b8232e');
    rect(x, '#f4e3c0', 0, 0, N, N * 0.36);
    for (const y of [0.0, 0.36, 0.44, 0.92]) rect(x, '#e2a13a', 0, y * N, N, N * 0.022);
    for (let i = 0; i < 8; i++) for (const [y, c, d] of [[0.18, '#b8232e', '#e2a13a'], [0.68, '#f4e3c0', '#e2a13a']]) { // prettier-ignore
      const a = ((i + 0.5) / 8) * N, b = y * N, s = N * 0.042; // prettier-ignore
      for (const [k, q] of [[1, c], [0.5, d]]) (x.fillStyle = q), x.beginPath(), x.moveTo(a, b - s * 1.5 * k), x.lineTo(a + s * k, b), x.lineTo(a, b + s * 1.5 * k), x.lineTo(a - s * k, b), x.fill(); // prettier-ignore
    }
  }], // prettier-ignore
  'block pink': [0.5, block('#e8609a', '#fff0e0', '#b8232e', '#8f1f55')],
  crimson: [0.8, block('#a81e34', '#f6e2bd', '#dba04a', '#e8b9a0')],
  coral: [0.7, block('#ef7a5c', '#ffe9d0', '#c8372f', '#7f9a4a')],
  'green quilt': [0.7, block('#3f8a5c', '#f4e6b4', '#e8883a', '#8fc07a')],
  paisley: [0.7, (x, N) => {
    all(x, N, '#e8762f');
    round(x, N, () => [[0.25, 0.25, 0.4], [0.75, 0.7, 3.5]].forEach(([a, b, t]) => paisley(x, a * N, b * N, N * 0.2, '#e84a86', '#ffe2a8', t))); // prettier-ignore
    round(x, N, () => [[0.75, 0.2], [0.25, 0.75]].forEach(([a, b]) => flower(x, a * N, b * N, N * 0.07, '#fff0d0', '#c8372f'))); // prettier-ignore
    kantha(x, N, '#ffd28a');
  }], // prettier-ignore
  strawberry: [0.5, (x, N) => {
    all(x, N, '#fdf3e4');
    for (let i = 0; i < 4; i++) rect(x, '#a9c6ea', (i / 4) * N, 0, N / 30, N), rect(x, '#a9c6ea', 0, (i / 4) * N, N, N / 30);
    for (const [a, b] of [[0.27, 0.27], [0.77, 0.77]]) { // prettier-ignore
      oval(x, '#dd2f3e', a * N, b * N, N * 0.085, N * 0.1);
      for (let i = 0; i < 6; i++) oval(x, '#ffe08a', (a - 0.04 + (i % 3) * 0.04) * N, (b - 0.02 + Math.floor(i / 3) * 0.05) * N, N * 0.008);
      for (const t of [-0.7, 0, 0.7]) leaf(x, '#4a9a4a', (a + t * 0.05) * N, (b - 0.1) * N, N * 0.045, 1.57 + t);
    }
    for (const [a, b] of [[0.77, 0.27], [0.27, 0.77]]) oval(x, '#ea5f8f', (a - 0.028) * N, b * N, N * 0.036), oval(x, '#ea5f8f', (a + 0.028) * N, b * N, N * 0.036), (x.fillStyle = '#ea5f8f'), x.beginPath(), x.moveTo((a - 0.062) * N, (b + 0.012) * N), x.lineTo((a + 0.062) * N, (b + 0.012) * N), x.lineTo(a * N, (b + 0.085) * N), x.fill(); // prettier-ignore
  }], // prettier-ignore
  /** squares of old saris sewn together */
  patchwork: [1.2, (x, N) => {
    const C = ['#c8372f', '#e8a63a', '#2f7f8a', '#e0568a', '#6f8f3a', '#f1dcae', '#3a4a94', '#d9702f', '#8a3a6a'], n = 6, s = N / n; // prettier-ignore
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { // prettier-ignore
      const c = C[(i * 4 + j * 7 + ((i * j) % 3)) % 9], d = C[(i * 5 + j * 2 + 4) % 9]; // prettier-ignore
      rect(x, c, i * s, j * s, s + 1, s + 1);
      if ((i + j) % 3 === 0) flower(x, (i + 0.5) * s, (j + 0.5) * s, s * 0.32, d, '#fff0d0', 6);
      else if ((i + j) % 3 === 1) for (let k = 0; k < 3; k++) rect(x, d, i * s, (j + (k + 0.35) / 3) * s, s, s * 0.09);
      else for (let k = 0; k < 9; k++) oval(x, d, (i + ((k % 3) + 0.5) / 3) * s, (j + (Math.floor(k / 3) + 0.5) / 3) * s, s * 0.06);
    }
    kantha(x, N, '#fff4dc', 24);
  }], // prettier-ignore
  lattice: [0.3, (x, N) => { all(x, N, '#f4f1e2'); for (const a of [-1, 0, 1, 2]) for (const s of [1, -1]) (x.strokeStyle = '#4a8a4f'), (x.lineWidth = N * 0.07), x.beginPath(), x.moveTo((a - 0.5) * N, s > 0 ? -0.5 * N : 1.5 * N), x.lineTo((a + 1.5) * N, s > 0 ? 1.5 * N : -0.5 * N), x.stroke(); }], // prettier-ignore
  // the pennants: small prints. The colour comes from the tint
  dots: [0.12, (x, N) => { all(x, N, '#ffffff'); for (const [a, b] of [[0.25, 0.25], [0.75, 0.75]]) oval(x, '#6f3a4a', a * N, b * N, N * 0.13); }], // prettier-ignore
  stripes: [0.1, (x, N) => { all(x, N, '#ffffff'); rect(x, '#7a4660', 0, 0, N * 0.3, N); rect(x, '#fff0b0', N * 0.52, 0, N * 0.12, N); }], // prettier-ignore
  sprig: [0.16, (x, N) => { all(x, N, '#ffffff'); round(x, N, () => { flower(x, 0.3 * N, 0.3 * N, N * 0.17, '#fff6c8', '#8a3040'); leaf(x, '#5a5a3a', 0.75 * N, 0.72 * N, N * 0.14, 0.6); }); }], // prettier-ignore
  buti: [0.2, (x, N) => { all(x, N, '#ffffff'); round(x, N, () => paisley(x, 0.5 * N, 0.52 * N, N * 0.3, '#6a3350', '#ffe9b0', 0.4)); }], // prettier-ignore
  zigzag: [0.14, (x, N) => { all(x, N, '#ffffff'); x.lineWidth = N * 0.13; for (const y of [0, 0.5, 1]) for (const [c, d] of [['#7a4660', 0], ['#ffe9a8', 0.22]]) { x.strokeStyle = c; x.beginPath(); for (let i = -1; i < 6; i++) x.lineTo((i / 4) * N, (y + d + (i % 2 ? 0.1 : -0.1)) * N); x.stroke(); } }], // prettier-ignore
  scallop: [0.24, (x, N) => { all(x, N, '#f29ab8'); rect(x, '#3f7fc4', 0, 0, N, N * 0.1); for (let i = 0; i < 4; i++) oval(x, '#3f7fc4', ((i + 0.5) / 4) * N, N * 0.1, N * 0.125, N * 0.12); }], // prettier-ignore
};
export const NAMES = Object.keys(PATTERNS);
/** what a pennant may be made of */
export const PRINTS = ['plain', 'dots', 'stripes', 'sprig', 'buti', 'zigzag'];
export const DYES = ['#1fa6a8', '#d92f7c', '#f0a11f', '#b8492a', '#f3e6c4', '#27407f', '#7d8a2e', '#f08fb0', '#d8352f', '#5f3f8f', '#2f8f5a', '#e86a2a', '#6fb3dd']; // prettier-ignore
