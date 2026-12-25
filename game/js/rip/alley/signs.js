// Every painted word and picture of the alley, on one sheet, so that all of them together are one draw.
// SIGNS: name -> { w, h: metres, k: pixels for each metre, draw(x, W, H) }. The sizes are plain numbers (node reads them); draw needs a browser.
//
// The words, as such shops write them:
//   おもちゃ toys  だがし penny sweets  氷 shaved ice  ラムネ lemonade  たいやき fish cakes  うどん noodles  かけ きつね たぬき 月見 four kinds of it
//   自転車 bicycles  パンク修理 punctures mended  ゆ hot water (a bath house)  公民館 community hall  こま大会 a contest of tops
//   掲示板 notice board  でんわ telephone  本日休業 closed today
const INK = '#1e1b45',
  CREAM = '#fff1d6',
  RED = '#e8452c',
  RED2 = '#c22f45',
  BUTTER = '#ffd56b',
  MINT = '#8fe3cf',
  PINK = '#e8447a',
  BLUE = '#3f4bd1',
  FACE = '"Yu Gothic","Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP","Noto Sans CJK JP","Meiryo","MS Gothic",sans-serif'; // prettier-ignore
let knows;
/** can this computer write Japanese? Without such a font every letter is the same empty box */
const canWrite = () => {
  if (knows !== undefined) return knows;
  const c = document.createElement('canvas');
  c.width = c.height = 24;
  const x = c.getContext('2d', { willReadFrequently: true }),
    of = (t) => {
      x.clearRect(0, 0, 24, 24);
      x.font = `700 20px ${FACE}`;
      x.fillText(t, 2, 20);
      return x.getImageData(0, 0, 24, 24).data.join();
    };
  return (knows = of('お') !== of('ゆ') && of('館') !== of('自'));
};
/**
 * Lettering of a sign painter: a plain face made fat with a round brush. o: down: written from the top down, fat, edge: colour round it,
 * side: colour of its thickness, pic: what to paint instead where the letters are missing
 */
function word(x, text, cx, cy, size, c, o = {}) {
  if (!canWrite()) return (PIC[o.pic || 'top'] || PIC.top)(x, cx, cy, size * (o.down ? 1 : 1.1));
  x.save();
  x.font = `${o.weight || 700} ${size}px ${FACE}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = x.lineCap = 'round';
  const L = [...text],
    step = size * (o.step || (o.down ? 1.08 : 1.02)),
    n = L.length,
    put = (dx, dy, col, w) => {
      x.strokeStyle = x.fillStyle = col;
      x.lineWidth = w;
      L.forEach((t, i) => {
        const k = (i - (n - 1) / 2) * step,
          u = cx + (o.down ? 0 : k) + dx,
          v = cy + (o.down ? k : 0) + dy + size * 0.05;
        if (o.down && t === 'ー') {
          x.save();
          x.translate(u, v);
          x.rotate(Math.PI / 2);
          x.scale(1, -1);
          if (w) x.strokeText(t, 0, 0);
          x.fillText(t, 0, 0);
          x.restore();
          return;
        }
        if (w) x.strokeText(t, u, v);
        x.fillText(t, u, v);
      });
    },
    fat = size * (o.fat ?? 0.085);
  if (o.side) for (let i = 1; i <= 6; i++) put(size * 0.013 * i, size * 0.016 * i, o.side, fat);
  if (o.edge) put(0, 0, o.edge, fat + size * 0.16);
  put(0, 0, c, fat);
  x.restore();
}
const oval = (x, a, b, r, q, c, t = 0) => ((x.fillStyle = c), x.beginPath(), x.ellipse(a, b, r, q, t, 0, 7), x.fill()),
  poly = (x, P, c) => ((x.fillStyle = c), x.beginPath(), P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))), x.closePath(), x.fill()), // prettier-ignore
  fill = (x, W, H, c) => ((x.fillStyle = c), x.fillRect(0, 0, W, H)),
  border = (x, W, H, c, t) => (
    (x.strokeStyle = c), (x.lineWidth = t), x.strokeRect(t * 1.3, t * 1.3, W - t * 2.6, H - t * 2.6)
  ),
  rays = (x, cx, cy, n, c, R) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        s = (3.1416 / n) * 0.5;
      poly(x, [[cx, cy], [cx + Math.cos(a - s) * R, cy + Math.sin(a - s) * R], [cx + Math.cos(a + s) * R, cy + Math.sin(a + s) * R]], c); // prettier-ignore
    }
  };
const PIC = {
  top(x, a, b, s, c = RED, c2 = BUTTER, c3 = INK) {
    poly(x, [[a - s * 0.07, b + s * 0.14], [a + s * 0.07, b + s * 0.14], [a, b + s * 0.42]], c3); // prettier-ignore
    oval(x, a, b + s * 0.08, s * 0.42, s * 0.16, c3);
    oval(x, a, b, s * 0.42, s * 0.16, c);
    oval(x, a, b - s * 0.03, s * 0.24, s * 0.085, c2);
    x.fillStyle = c3;
    x.fillRect(a - s * 0.035, b - s * 0.28, s * 0.07, s * 0.25);
  },
  fish(x, a, b, s, c = '#d98a3c', c2 = '#9c5030') {
    oval(x, a - s * 0.06, b, s * 0.4, s * 0.26, c);
    poly(
      x,
      [
        [a + s * 0.24, b],
        [a + s * 0.5, b - s * 0.24],
        [a + s * 0.44, b],
        [a + s * 0.5, b + s * 0.24],
      ],
      c,
    );
    oval(x, a - s * 0.3, b - s * 0.05, s * 0.035, s * 0.035, INK);
    x.strokeStyle = c2;
    x.lineWidth = s * 0.028;
    x.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      x.beginPath();
      x.arc(a - s * 0.16 + i * s * 0.13, b, s * 0.13, -1.1, 1.1);
      x.stroke();
    }
  },
  steam(x, a, b, s, c = CREAM) {
    x.strokeStyle = c;
    x.lineWidth = s * 0.09;
    x.lineCap = 'round';
    for (const q of [-0.22, 0, 0.22]) {
      x.beginPath();
      x.moveTo(a + q * s, b + s * 0.05);
      x.bezierCurveTo(a + (q - 0.12) * s, b - s * 0.12, a + (q + 0.12) * s, b - s * 0.22, a + q * s, b - s * 0.4);
      x.stroke();
    }
    x.beginPath();
    x.ellipse(a, b + s * 0.12, s * 0.42, s * 0.2, 0, 0.15, 3);
    x.stroke();
  },
  wheel(x, a, b, s, c = INK) {
    x.strokeStyle = c;
    x.lineWidth = s * 0.09;
    x.beginPath();
    x.arc(a, b, s * 0.36, 0, 7);
    x.stroke();
    x.lineWidth = s * 0.03;
    for (let i = 0; i < 4; i++) {
      x.beginPath();
      x.moveTo(a + Math.cos(i * 0.785) * s * 0.36, b + Math.sin(i * 0.785) * s * 0.36);
      x.lineTo(a - Math.cos(i * 0.785) * s * 0.36, b - Math.sin(i * 0.785) * s * 0.36);
      x.stroke();
    }
  },
  home(x, a, b, s, c = INK) {
    poly(x, [[a - s * 0.42, b - s * 0.02], [a, b - s * 0.4], [a + s * 0.42, b - s * 0.02]], c); // prettier-ignore
    x.fillStyle = c;
    x.fillRect(a - s * 0.28, b - s * 0.02, s * 0.56, s * 0.38);
  },
};
const board = (w, h, k, bg, c, text, o = {}) => ({
  w,
  h,
  k,
  draw(x, W, H) {
    fill(x, W, H, bg);
    if (o.line) border(x, W, H, o.line, Math.min(W, H) * 0.035);
    word(
      x,
      text,
      W / 2,
      H / 2,
      Math.min((o.down ? H : W) / (text.length * 1.12 + 0.3), (o.down ? W : H) * (o.fill || 0.74)),
      c,
      o,
    );
  },
});
/** cloth with a word on it: the ground is the cloth's own colour */
export const SIGNS = {
  omocha: {
    w: 4.4,
    h: 0.92,
    k: 200,
    draw(x, W, H) {
      fill(x, W, H, RED);
      rays(x, W * 0.5, H * 0.62, 26, '#d8372f', W);
      border(x, W, H, BUTTER, H * 0.035);
      word(x, 'おもちゃ', W * 0.5, H * 0.5, H * 0.74, CREAM, { side: INK, step: 1.12, fat: 0.13 });
      PIC.top(x, W * 0.095, H * 0.53, H * 0.78, BLUE, BUTTER);
      PIC.top(x, W * 0.905, H * 0.53, H * 0.78, MINT, PINK);
    },
  },
  topshelf: {
    w: 1.5,
    h: 0.3,
    k: 260,
    draw(x, W, H) {
      fill(x, W, H, INK);
      x.font = `${H * 0.72}px Risky, "Arial Black", sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillStyle = BUTTER;
      const k = Math.min(1, (W * 0.9) / x.measureText('TOP SHELF').width);
      x.translate(W / 2, H * 0.54);
      x.scale(k, k);
      x.fillText('TOP SHELF', 0, 0);
    },
  },
  dagashi: board(2.3, 0.62, 200, '#f6dcb0', RED2, 'だがし', { step: 1.2, fat: 0.11, line: '#b26a45' }),
  dagashi2: board(1.36, 0.42, 200, RED2, CREAM, 'だがし', { step: 1.15, fill: 0.62 }),
  koori: {
    w: 0.62,
    h: 0.86,
    k: 230,
    draw(x, W, H) {
      fill(x, W, H, '#f7f3e4');
      for (const [y, c] of [
        [0.74, '#5fb7d8'],
        [0.82, '#3f7fc0'],
        [0.9, '#2f56a8'],
      ]) {
        // prettier-ignore
        x.fillStyle = c;
        x.beginPath();
        x.moveTo(0, H);
        x.lineTo(0, H * y);
        for (let i = 0; i <= 6; i++) x.quadraticCurveTo(W * ((i + 0.25) / 6), H * (y - 0.07), W * ((i + 0.5) / 6), H * y), x.quadraticCurveTo(W * ((i + 0.75) / 6), H * (y + 0.035), W * ((i + 1) / 6), H * y); // prettier-ignore
        x.lineTo(W, H);
        x.fill();
      }
      word(x, '氷', W / 2, H * 0.4, W * 0.72, RED, { fat: 0.1, pic: 'steam' });
    },
  },
  ramune: board(0.34, 1.0, 200, '#bfe6e2', '#2456a0', 'ラムネ', { down: 1, line: '#2456a0' }),
  taiyaki: board(0.42, 1.65, 180, RED, CREAM, 'たいやき', { down: 1, pic: 'fish', fat: 0.12 }),
  taiyaki2: {
    w: 2.3,
    h: 0.42,
    k: 200,
    draw(x, W, H) {
      fill(x, W, H, RED);
      word(x, 'たいやき', W / 2, H * 0.5, H * 0.72, CREAM, { step: 1.25, fat: 0.12, pic: 'fish' });
      PIC.fish(x, W * 0.1, H * 0.5, H * 0.95, BUTTER);
      PIC.fish(x, W * 0.9, H * 0.5, H * 0.95, BUTTER);
    },
  },
  udon: {
    w: 2.5,
    h: 0.55,
    k: 190,
    draw(x, W, H) {
      fill(x, W, H, '#343a86');
      word(x, 'うどん', W / 2, H * 0.5, H * 0.7, CREAM, { step: 1.75, fat: 0.1, pic: 'steam' });
    },
  },
  udon2: board(0.3, 0.72, 220, RED, INK, 'うどん', { down: 1, fat: 0.08, pic: 'steam' }),
  kake: board(0.13, 0.42, 300, '#f3dcae', INK, 'かけ', { down: 1, fat: 0.04 }),
  kitsune: board(0.13, 0.42, 300, '#f3dcae', INK, 'きつね', { down: 1, fat: 0.04 }),
  tanuki: board(0.13, 0.42, 300, '#f3dcae', INK, 'たぬき', { down: 1, fat: 0.04 }),
  tsukimi: board(0.13, 0.42, 300, '#f3dcae', RED2, '月見', { down: 1, fat: 0.04 }),
  jitensha: board(2.2, 0.56, 200, '#f2e3bd', '#2456a0', '自転車', {
    step: 1.3,
    fat: 0.09,
    line: '#2456a0',
    pic: 'wheel',
  }),
  punk: board(0.36, 1.7, 180, '#2f5aa0', CREAM, 'パンク修理', { down: 1, fat: 0.07, pic: 'wheel' }),
  yu: {
    w: 2.6,
    h: 0.95,
    k: 190,
    draw(x, W, H) {
      fill(x, W, H, '#343a86');
      word(x, 'ゆ', W / 2, H * 0.5, H * 0.95, CREAM, { fat: 0.055, pic: 'steam' });
    },
  },
  yu2: board(0.6, 0.6, 200, RED, CREAM, 'ゆ', { fill: 0.86, fat: 0.06, pic: 'steam' }),
  kominkan: board(0.38, 1.6, 200, '#e2b67c', INK, '公民館', { down: 1, fat: 0.05, step: 1.2, pic: 'home' }),
  taikai: {
    w: 3.4,
    h: 0.62,
    k: 180,
    draw(x, W, H) {
      fill(x, W, H, CREAM);
      x.fillStyle = RED;
      x.fillRect(0, 0, W, H * 0.09);
      x.fillRect(0, H * 0.91, W, H * 0.09);
      word(x, 'こま大会', W / 2, H * 0.5, H * 0.66, RED2, { step: 1.3, fat: 0.11 });
      PIC.top(x, W * 0.09, H * 0.54, H * 0.8, BLUE, BUTTER);
      PIC.top(x, W * 0.91, H * 0.54, H * 0.8, PINK, MINT);
    },
  },
  keijiban: board(1.2, 0.24, 240, '#4a2747', BUTTER, '掲示板', { step: 1.3, fat: 0.05, fill: 0.72, pic: 'home' }),
  denwa: board(0.56, 0.2, 260, '#3f7f5a', CREAM, 'でんわ', { fat: 0.07, fill: 0.72, pic: 'home' }),
  kyugyo: board(0.24, 0.6, 260, '#fbf0d4', INK, '本日休業', { down: 1, fat: 0.03, pic: 'home' }),
  // the plate by the home's door: no name yet, only a top burnt into the wood
  plate: {
    w: 0.15,
    h: 0.28,
    k: 420,
    draw(x, W, H) {
      fill(x, W, H, '#f0cf98');
      border(x, W, H, '#9c5030', W * 0.05);
      PIC.top(x, W / 2, H * 0.52, W * 0.86, '#9c5030', '#f0cf98', '#5b3140');
    },
  },
  white: { w: 0.1, h: 0.1, k: 300, draw: (x, W, H) => fill(x, W, H, '#ffffff') },
  // pictures
  mural: {
    w: 3.4,
    h: 2.6,
    k: 110,
    draw(x, W, H) {
      x.clearRect(0, 0, W, H);
      oval(x, W / 2, H * 0.5, H * 0.47, H * 0.47, '#e9b45c');
      x.save();
      x.beginPath();
      x.arc(W / 2, H * 0.5, H * 0.47, 0, 7);
      x.clip();
      rays(x, W / 2, H * 0.62, 16, '#f2c878', H);
      x.restore();
      PIC.top(x, W / 2, H * 0.52, H * 0.86, '#e0563c', '#fff1d6', '#2b2452');
      word(x, 'こ', W * 0.13, H * 0.5, H * 0.24, '#f4e3bd', { fat: 0.1 });
      word(x, 'ま', W * 0.87, H * 0.5, H * 0.24, '#f4e3bd', { fat: 0.1 });
    },
  },
  poster1: {
    w: 0.5,
    h: 0.7,
    k: 230,
    draw(x, W, H) {
      fill(x, W, H, BUTTER);
      rays(x, W / 2, H * 0.55, 14, '#f7b84a', H);
      PIC.top(x, W / 2, H * 0.56, W * 0.86, RED, CREAM);
      word(x, 'こま', W / 2, H * 0.16, W * 0.3, INK, { fat: 0.1 });
    },
  },
  poster2: {
    w: 0.5,
    h: 0.7,
    k: 230,
    draw(x, W, H) {
      fill(x, W, H, BLUE);
      rays(x, W / 2, H * 0.5, 12, '#2f38ac', H);
      PIC.top(x, W * 0.36, H * 0.42, W * 0.6, PINK, BUTTER, CREAM);
      PIC.top(x, W * 0.64, H * 0.62, W * 0.6, MINT, CREAM, INK);
      word(x, '大会', W / 2, H * 0.87, W * 0.27, CREAM, { fat: 0.1, step: 1.2 });
    },
  },
  poster3: {
    w: 0.5,
    h: 0.7,
    k: 230,
    draw(x, W, H) {
      fill(x, W, H, MINT);
      oval(x, W / 2, H * 1.0, W * 0.62, H * 0.32, '#59bdbb');
      oval(x, W / 2, H * 0.45, W * 0.28, W * 0.25, CREAM);
      poly(x, [[W * 0.25, H * 0.38], [W * 0.27, H * 0.2], [W * 0.44, H * 0.29]], CREAM); // prettier-ignore
      poly(x, [[W * 0.75, H * 0.38], [W * 0.73, H * 0.2], [W * 0.56, H * 0.29]], '#f7a63f'); // prettier-ignore
      oval(x, W * 0.4, H * 0.44, W * 0.03, W * 0.045, INK);
      oval(x, W * 0.6, H * 0.44, W * 0.03, W * 0.045, INK);
      PIC.top(x, W / 2, H * 0.76, W * 0.5, RED, BUTTER);
    },
  },
  note1: {
    w: 0.4,
    h: 0.3,
    k: 200,
    draw(x, W, H) {
      fill(x, W, H, CREAM);
      x.fillStyle = '#b9a5e8';
      for (let i = 0; i < 4; i++) x.fillRect(W * 0.12, H * (0.24 + i * 0.17), W * (i === 3 ? 0.4 : 0.74), H * 0.06);
    },
  },
  note2: {
    w: 0.3,
    h: 0.4,
    k: 200,
    draw(x, W, H) {
      fill(x, W, H, '#ffd0dc');
      PIC.top(x, W / 2, H * 0.36, W * 0.8, PINK, CREAM);
      x.fillStyle = INK;
      for (let i = 0; i < 2; i++) x.fillRect(W * 0.18, H * (0.72 + i * 0.12), W * 0.64, H * 0.045);
    },
  },
  clock: {
    w: 0.7,
    h: 0.7,
    k: 200,
    draw(x, W, H) {
      x.clearRect(0, 0, W, H);
      oval(x, W / 2, H / 2, W * 0.49, H * 0.49, INK);
      oval(x, W / 2, H / 2, W * 0.42, H * 0.42, CREAM);
      x.fillStyle = INK;
      for (let i = 0; i < 12; i++) oval(x, W / 2 + Math.sin(i * 0.5236) * W * 0.35, H / 2 - Math.cos(i * 0.5236) * H * 0.35, W * (i % 3 ? 0.012 : 0.028), W * (i % 3 ? 0.012 : 0.028), INK); // prettier-ignore
      x.strokeStyle = INK;
      x.lineCap = 'round';
      // ten past five: the hour school is long out and supper is not ready
      for (const [a, l, w] of [
        [5.17 / 12, 0.2, 0.05],
        [10 / 60, 0.3, 0.032],
      ]) {
        // prettier-ignore
        x.lineWidth = W * w;
        x.beginPath();
        x.moveTo(W / 2, H / 2);
        x.lineTo(W / 2 + Math.sin(a * 6.2832) * W * l, H / 2 - Math.cos(a * 6.2832) * H * l);
        x.stroke();
      }
    },
  },
  fishpic: {
    w: 1.3,
    h: 0.62,
    k: 180,
    draw(x, W, H) {
      fill(x, W, H, '#f6dcb0');
      PIC.fish(x, W * 0.5, H * 0.5, H * 1.45);
    },
  },
  mail: {
    w: 0.3,
    h: 0.3,
    k: 200,
    draw(x, W, H) {
      x.clearRect(0, 0, W, H);
      x.fillStyle = CREAM;
      x.fillRect(W * 0.14, H * 0.12, W * 0.72, H * 0.14);
      x.fillRect(W * 0.14, H * 0.4, W * 0.72, H * 0.14);
      x.fillRect(W * 0.43, H * 0.4, W * 0.14, H * 0.5);
    },
  },
};
/** packs all of them onto one canvas. Gives { canvas, at: { name: [u0, v0, u1, v1] } } with v up, as textures have it */
export function sheet(size = 2048) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d'),
    at = {},
    L = Object.entries(SIGNS)
      .map(([n, s]) => ({ n, s, w: Math.round(s.w * s.k), h: Math.round(s.h * s.k) }))
      .sort((a, b) => b.h - a.h),
    gap = 6;
  let px = gap,
    py = gap,
    row = 0;
  for (const q of L) {
    if (px + q.w + gap > size) (px = gap), (py += row + gap), (row = 0);
    row = Math.max(row, q.h);
    if (py + q.h > size) throw new Error('the sheet of signs is full at ' + q.n);
    const o = document.createElement('canvas');
    o.width = q.w;
    o.height = q.h;
    q.s.draw(o.getContext('2d'), q.w, q.h);
    // its own edge once more all round, so that nothing of a neighbour shines in from far away
    x.drawImage(o, px - 3, py - 3, q.w + 6, q.h + 6);
    x.drawImage(o, px, py);
    at[q.n] = [px / size, 1 - (py + q.h) / size, (px + q.w) / size, 1 - py / size];
    px += q.w + gap;
  }
  return { canvas: c, at };
}
