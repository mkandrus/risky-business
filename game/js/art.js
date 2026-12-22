// Paintings for the chapel, made up on the spot: clouds, draped figures, and one very important hand.
import { rng, TAU } from './util.js';
const SK = ['#d9a07a', '#c98a63', '#e6b893', '#a86a48'],
  RB = ['#b5483a', '#5d7f5c', '#d08a3c', '#6a7fa8', '#8b5a86', '#c9a24a', '#e2d4b4'];
function sky(x, W, H, a, b) {
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
}
function blob(x, pts, c) {
  x.fillStyle = c;
  x.beginPath();
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length],
      m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    i ? x.quadraticCurveTo(p[0], p[1], m[0], m[1]) : x.moveTo(m[0], m[1]);
  });
  x.quadraticCurveTo(pts[0][0], pts[0][1], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
  x.fill();
}
/** a heavily draped figure, about h tall, seen as a fresco painter would block it in */
export function figure(x, X, Y, h, r, o = {}) {
  const sk = SK[(r() * 4) | 0],
    c = o.c || RB[(r() * RB.length) | 0],
    c2 = RB[(r() * RB.length) | 0],
    d = r() < 0.5 ? -1 : 1,
    lean = (r() - 0.5) * h * 0.3;
  x.save();
  x.translate(X, Y);
  x.rotate((o.rot || 0) + (r() - 0.5) * 0.3);
  x.scale(d, 1);
  x.lineCap = 'round';
  x.lineJoin = 'round';
  const L = (p, w, c) => {
    x.strokeStyle = c;
    x.lineWidth = w;
    x.beginPath();
    x.moveTo(...p[0]);
    x.quadraticCurveTo(...p[1], ...p[2]);
    x.stroke();
  };
  const a = r() * 1.6 - 0.9;
  L(
    [
      [-h * 0.05, h * 0.3],
      [h * 0.16, h * 0.42],
      [h * 0.1, h * 0.6],
    ],
    h * 0.085,
    sk,
  );
  L(
    [
      [h * 0.02, h * 0.3],
      [h * 0.24, h * 0.38],
      [h * 0.28, h * 0.56],
    ],
    h * 0.085,
    sk,
  );
  blob(
    x,
    [
      [-h * 0.17, h * 0.06],
      [-h * 0.02, -h * 0.02],
      [h * 0.16, h * 0.05],
      [h * 0.25, h * 0.3],
      [h * 0.2, h * 0.46],
      [0, h * 0.5],
      [-h * 0.2, h * 0.44],
      [-h * 0.24, h * 0.24],
    ],
    c,
  );
  blob(
    x,
    [
      [-h * 0.15, h * 0.02],
      [h * 0.03, -h * 0.1],
      [h * 0.13, h * 0.04],
      [h * 0.02, h * 0.24],
      [-h * 0.13, h * 0.2],
    ],
    c2,
  );
  for (let i = 0; i < 6; i++) {
    x.strokeStyle = i % 2 ? 'rgba(40,20,20,.30)' : 'rgba(255,240,210,.32)';
    x.lineWidth = h * 0.012;
    x.beginPath();
    const q = -h * 0.14 + i * h * 0.055;
    x.moveTo(q, h * 0.06);
    x.quadraticCurveTo(q + h * 0.07, h * 0.24, q - h * 0.02 + r() * h * 0.08, h * 0.45);
    x.stroke();
  }
  L(
    [
      [h * 0.1, 0],
      [h * 0.26, -h * 0.02 + a * h * 0.06],
      [h * 0.36, -h * 0.1 + a * h * 0.16],
    ],
    h * 0.058,
    sk,
  );
  L(
    [
      [-h * 0.12, h * 0.02],
      [-h * 0.22, h * 0.12],
      [-h * 0.1, h * 0.2],
    ],
    h * 0.055,
    sk,
  );
  x.fillStyle = sk;
  x.beginPath();
  x.ellipse(h * 0.02 + lean * 0.1, -h * 0.17, h * 0.062, h * 0.078, 0.2, 0, TAU);
  x.fill();
  x.fillStyle = 'rgba(60,30,20,.75)';
  x.beginPath();
  x.ellipse(h * 0.005 + lean * 0.1, -h * 0.205, h * 0.064, h * 0.052, 0.1, 0, TAU);
  x.fill();
  x.fillStyle = 'rgba(70,35,25,.25)';
  x.beginPath();
  x.ellipse(h * 0.045 + lean * 0.1, -h * 0.16, h * 0.025, h * 0.05, 0, 0, TAU);
  x.fill();
  x.restore();
}
const clouds = (x, W, H, n, r, c = 'rgba(240,228,205,.5)') => {
  for (let i = 0; i < n; i++) {
    x.fillStyle = c;
    x.beginPath();
    x.ellipse(r() * W, r() * H, W * (0.05 + r() * 0.12), H * (0.02 + r() * 0.05), (r() - 0.5) * 0.5, 0, TAU);
    x.fill();
  }
};
export function age(x, W, H, seed, k = 1) {
  const r = rng(seed);
  x.globalCompositeOperation = 'multiply';
  for (let i = 0; i < 40 * k; i++) {
    const X = r() * W,
      Y = r() * H,
      R = W * (0.03 + r() * 0.14),
      g = x.createRadialGradient(X, Y, 0, X, Y, R);
    g.addColorStop(0, `rgba(150,110,70,${0.1 + r() * 0.12})`);
    g.addColorStop(1, 'rgba(150,110,70,0)');
    x.fillStyle = g;
    x.fillRect(X - R, Y - R, R * 2, R * 2);
  }
  x.globalCompositeOperation = 'source-over';
  x.strokeStyle = 'rgba(60,40,25,.28)';
  for (let i = 0; i < 26 * k; i++) {
    x.lineWidth = 0.6 + r();
    x.beginPath();
    let X = r() * W,
      Y = r() * H;
    x.moveTo(X, Y);
    for (let j = 0; j < 9; j++) x.lineTo((X += (r() - 0.5) * W * 0.05), (Y += (r() - 0.4) * H * 0.06));
    x.stroke();
  }
}
const frame = (x, W, H, w) => {
  x.lineWidth = w;
  x.strokeStyle = '#a87d3a';
  x.strokeRect(w / 2, w / 2, W - w, H - w);
  x.lineWidth = w * 0.3;
  x.strokeStyle = '#f0d999';
  x.strokeRect(w * 0.5, w * 0.5, W - w, H - w);
  x.strokeStyle = '#4d3418';
  x.lineWidth = w * 0.12;
  x.strokeRect(w, w, W - w * 2, H - w * 2);
};
export const FRESCO = {
  panel(x, W, H, i) {
    const r = rng(40 + i * 7);
    sky(x, W, H, ['#7ea3b8', '#8fb0b0', '#a9b7a3', '#88a0bd'][i], '#e0cba0');
    for (let k = 0; k < 5; k++) {
      x.fillStyle = ['#8a9a72', '#a89a68', '#6d8468', '#c0a878', '#93806a'][k];
      x.beginPath();
      x.moveTo(0, H);
      for (let q = 0; q <= 12; q++)
        x.lineTo((q / 12) * W, H * (0.5 + k * 0.07) + Math.sin(q * 0.9 + k * 2 + i) * H * 0.045);
      x.lineTo(W, H);
      x.fill();
    }
    if (i % 2) {
      x.fillStyle = '#d8cdb8';
      x.fillRect(W * 0.62, H * 0.22, W * 0.24, H * 0.42);
      x.fillStyle = '#b9ac94';
      for (let k = 0; k < 4; k++) x.fillRect(W * (0.635 + k * 0.06), H * 0.27, W * 0.025, H * 0.36);
      x.fillStyle = '#c4b69c';
      x.beginPath();
      x.moveTo(W * 0.6, H * 0.22);
      x.lineTo(W * 0.74, H * 0.12);
      x.lineTo(W * 0.88, H * 0.22);
      x.fill();
    }
    for (let k = 0; k < 15; k++) figure(x, W * (0.05 + k * 0.064), H * (0.58 + r() * 0.16), H * (0.32 + r() * 0.1), r);
    age(x, W, H, i + 3);
    frame(x, W, H, W * 0.028);
  },
  drape(x, W, H, i) {
    x.fillStyle = i ? '#c8a75a' : '#b9b6ac';
    x.fillRect(0, 0, W, H);
    for (let k = 0; k < 60; k++) {
      const g = x.createLinearGradient((k * W) / 60, 0, ((k + 1) * W) / 60, 0);
      g.addColorStop(0, 'rgba(60,40,20,.34)');
      g.addColorStop(0.45, 'rgba(255,245,215,.28)');
      g.addColorStop(1, 'rgba(60,40,20,.10)');
      x.fillStyle = g;
      x.fillRect((k * W) / 60, 0, W / 60, H);
    }
    x.fillStyle = i ? '#8c5f2a' : '#8a7f68';
    for (let a = 0; a < 7; a++)
      for (let b = 0; b < 4; b++) {
        x.save();
        x.translate(((a + 0.5 + (b % 2) * 0.5) * W) / 7, ((b + 0.6) * H) / 4);
        x.globalAlpha = 0.6;
        for (let q = 0; q < 4; q++) {
          x.rotate(TAU / 4);
          x.beginPath();
          x.ellipse(0, H * 0.045, H * 0.017, H * 0.04, 0, 0, TAU);
          x.fill();
        }
        x.restore();
      }
    x.globalAlpha = 1;
    age(x, W, H, i + 9);
  },
  judgment(x, W, H) {
    const r = rng(77);
    sky(x, W, H, '#2f64a0', '#6f93ad');
    clouds(x, W, H * 0.8, 60, r, 'rgba(225,215,195,.28)');
    const g = x.createRadialGradient(W / 2, H * 0.3, 10, W / 2, H * 0.3, W * 0.24);
    g.addColorStop(0, '#ffe9a6');
    g.addColorStop(1, 'rgba(255,220,130,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    for (let ring = 0; ring < 4; ring++) {
      const n = 14 + ring * 9;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU + ring * 0.3,
          R = W * (0.17 + ring * 0.095);
        const X = W / 2 + Math.cos(a) * R * 1.05,
          Y = H * 0.34 + Math.sin(a) * R * 0.78 + ring * H * 0.035;
        if (Y > H * 0.95) continue;
        figure(x, X, Y, H * (0.115 + r() * 0.03), r, { rot: (r() - 0.5) * 0.9 });
      }
    }
    figure(x, W / 2, H * 0.3, H * 0.24, r, { c: '#b5483a' });
    for (let k = 0; k < 24; k++) figure(x, r() * W, H * (0.8 + r() * 0.15), H * 0.12, r, { rot: (r() - 0.5) * 1.4 });
    x.fillStyle = '#5b7a52';
    x.fillRect(0, H * 0.965, W, H * 0.035);
    age(x, W, H, 5, 2);
  },
  /** barrel vault: painted architecture with scenes, and in the very middle, the reach */
  vault(x, W, H) {
    const r = rng(123);
    x.fillStyle = '#cbbd9e';
    x.fillRect(0, 0, W, H);
    const rows = 9,
      rh = H / rows;
    for (let k = 0; k < rows; k++) {
      const y = k * rh,
        big = k % 2 === 0,
        m = big ? 0.24 : 0.3;
      x.save();
      x.beginPath();
      x.rect(W * m, y + rh * 0.1, W * (1 - 2 * m), rh * 0.8);
      x.clip();
      x.translate(W * m, y + rh * 0.1);
      const w = W * (1 - 2 * m),
        h = rh * 0.8;
      sky(x, w, h, '#8fb1c4', '#e8d9b4');
      clouds(x, w, h, 14, r);
      if (k === 4) {
        x.save();
        x.translate(w / 2, h / 2);
        x.lineCap = 'round';
        for (const s of [-1, 1]) {
          x.save();
          x.scale(s, 1);
          const sk = s < 0 ? '#c98a63' : '#e2b08a';
          const L = (p, q, c, W2) => {
            x.strokeStyle = c;
            x.lineWidth = W2;
            x.beginPath();
            x.moveTo(...p);
            x.lineTo(...q);
            x.stroke();
          };
          blob(
            x,
            [
              [w * 0.62, -h * 0.55],
              [w * 0.33, -h * 0.22],
              [w * 0.36, h * 0.2],
              [w * 0.62, h * 0.55],
            ],
            s < 0 ? '#5d7f5c' : '#b5483a',
          );
          L([w * 0.5, h * 0.04], [w * 0.22, -h * 0.01], sk, h * 0.2);
          L([w * 0.22, -h * 0.01], [w * 0.145, s * h * 0.01], sk, h * 0.16);
          L([w * 0.14, 0], [w * 0.062, s < 0 ? h * 0.02 : -h * 0.01], sk, h * 0.05);
          L([w * 0.14, h * 0.035], [w * 0.085, h * 0.085], sk, h * 0.046);
          L([w * 0.145, h * 0.06], [w * 0.1, h * 0.125], sk, h * 0.042);
          L([w * 0.15, -h * 0.05], [w * 0.1, -h * 0.1], sk, h * 0.046);
          x.restore();
        }
        const R = h * 0.062;
        x.fillStyle = '#ef3e5b';
        x.beginPath();
        x.arc(0, 0, R, 0, TAU);
        x.fill();
        x.save();
        x.clip();
        x.strokeStyle = '#ffd23f';
        x.lineWidth = R * 0.3;
        for (let i = -2; i < 3; i++) {
          x.beginPath();
          for (let q = -10; q <= 10; q++) x.lineTo((q / 10) * R * 1.1, i * R * 0.55 + Math.sin(q * 0.5 + i) * R * 0.2);
          x.stroke();
        }
        x.restore();
        x.fillStyle = 'rgba(255,255,255,.8)';
        x.beginPath();
        x.ellipse(-R * 0.3, -R * 0.4, R * 0.2, R * 0.12, -0.6, 0, TAU);
        x.fill();
        x.restore();
      } else
        for (let i = 0; i < (big ? 7 : 4); i++)
          figure(x, w * (0.12 + i * (big ? 0.127 : 0.24)), h * (0.4 + r() * 0.2), h * (0.55 + r() * 0.2), r);
      x.restore();
      x.save();
      x.translate(W * m - 14, y + rh * 0.1 - 14);
      frame(x, W * (1 - 2 * m) + 28, rh * 0.8 + 28, 26);
      x.restore();
      for (const s of [0, 1]) {
        const X = s ? W * 0.885 : W * 0.115;
        x.save();
        x.translate(X, y + rh * 0.5);
        x.rotate(s ? -Math.PI / 2 : Math.PI / 2);
        x.fillStyle = k % 2 ? '#9fb0a0' : '#b7a27c';
        x.fillRect(-rh * 0.4, -W * 0.075, rh * 0.8, W * 0.15);
        x.fillStyle = '#e6dcc2';
        x.fillRect(-rh * 0.4, W * 0.055, rh * 0.8, W * 0.02);
        x.fillRect(-rh * 0.42, -W * 0.08, rh * 0.06, W * 0.16);
        x.fillRect(rh * 0.36, -W * 0.08, rh * 0.06, W * 0.16);
        figure(x, 0, -W * 0.008, W * 0.125, r, { c: RB[k % 6] });
        x.restore();
      }
    }
    age(x, W, H, 8, 3);
  },
};
