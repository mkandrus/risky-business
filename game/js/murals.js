// More painted walls and signs for Valparaiso, drawn in code. world.js adds them to its own list, so a town asks for them by name.
import { TAU, rng } from './util.js';
const fill = (x, c, a, b, w, h) => {
    x.fillStyle = c;
    x.fillRect(a, b, w, h);
  },
  dot = (x, c, a, b, r, q = r) => {
    x.fillStyle = c;
    x.beginPath();
    x.ellipse(a, b, r, q, 0, 0, TAU);
    x.fill();
  },
  words = (x, t, X, Y, max, px, c) => {
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `${px}px "Dela Gothic One", sans-serif`;
    const k = Math.min(1, max / x.measureText(t).width);
    x.font = `${px * k}px "Dela Gothic One", sans-serif`;
    x.fillStyle = c;
    x.fillText(t, X, Y);
  },
  /* years of sun: small scratches where the wall shows through */
  worn = (x, W, H, seed, n = 220) => {
    const r = rng(seed);
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < n; i++) {
      x.fillStyle = `rgba(0,0,0,${0.15 + r() * 0.5})`;
      x.beginPath();
      x.ellipse(r() * W, r() * H, 1 + r() * W * 0.004, 1 + r() * H * 0.012, r() * 3, 0, TAU);
      x.fill();
    }
    x.globalCompositeOperation = 'source-over';
  };
export const MURALS = {
  /** night over the harbour, and a cat asleep on the moon */
  v_luna(x, W, H) {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1c2f57');
    g.addColorStop(0.7, '#355c8d');
    g.addColorStop(1, '#e07a5a');
    fill(x, g, 0, 0, W, H);
    const r = rng(4);
    for (let i = 0; i < 90; i++) dot(x, i % 5 ? '#f4e9d0' : '#ffd23f', r() * W, r() * H * 0.75, 1.5 + r() * W * 0.0035);
    dot(x, '#ffe9a8', W * 0.68, H * 0.44, H * 0.34);
    dot(x, '#f7d47a', W * 0.62, H * 0.5, H * 0.06);
    dot(x, '#f7d47a', W * 0.74, H * 0.6, H * 0.04);
    /* the cat */
    x.fillStyle = '#17213a';
    x.beginPath();
    x.ellipse(W * 0.68, H * 0.2, H * 0.24, H * 0.12, -0.04, 0, TAU);
    x.fill();
    dot(x, '#17213a', W * 0.605, H * 0.2, H * 0.1);
    for (const s of [-1, 1]) {
      x.beginPath();
      x.moveTo(W * 0.605 + s * H * 0.09, H * 0.17);
      x.lineTo(W * 0.605 + s * H * 0.075, H * 0.05);
      x.lineTo(W * 0.605 + s * H * 0.01, H * 0.11);
      x.fill();
    }
    x.strokeStyle = '#17213a';
    x.lineWidth = H * 0.045;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(W * 0.76, H * 0.2);
    x.bezierCurveTo(W * 0.84, H * 0.24, W * 0.8, H * 0.5, W * 0.85, H * 0.5);
    x.stroke();
    x.strokeStyle = '#ffd23f';
    x.lineWidth = H * 0.014;
    for (const s of [-1, 1]) {
      x.beginPath();
      x.arc(W * 0.605 + s * H * 0.04, H * 0.2, H * 0.02, 0.2, Math.PI - 0.2);
      x.stroke();
    }
    /* the hill, its windows lit */
    const cs = ['#c5473c', '#e4b13c', '#3f8f86', '#8a5a83', '#d98c5f'];
    for (let i = 0; i < 17; i++) {
      const w = W * (0.05 + 0.02 * r()),
        h = H * (0.13 + 0.2 * r()),
        X = (i / 17) * W;
      fill(x, cs[i % 5], X, H - h, w, h);
      for (let k = 0; k < 4; k++)
        fill(
          x,
          r() < 0.6 ? '#ffe2a0' : '#2b2440',
          X + w * (0.18 + 0.42 * (k % 2)),
          H - h * 0.86 + (k >> 1) * h * 0.38,
          w * 0.22,
          h * 0.2,
        );
    }
    worn(x, W, H, 6);
  },
  /** two old cable cars passing each other on a very steep line */
  v_carros(x, W, H) {
    fill(x, '#f4e9d0', 0, 0, W, H);
    for (let i = 0; i < 9; i++) {
      x.fillStyle = ['#e4572e', '#f2b134', '#2a9d8f', '#355c7d', '#e07a9a'][i % 5];
      x.beginPath();
      x.moveTo(W * (-0.25 + i * 0.16), H);
      x.lineTo(W * (0.1 + i * 0.16), 0);
      x.lineTo(W * (0.18 + i * 0.16), 0);
      x.lineTo(W * (-0.17 + i * 0.16), H);
      x.globalAlpha = 0.3;
      x.fill();
      x.globalAlpha = 1;
    }
    x.strokeStyle = '#3a3230';
    x.lineWidth = H * 0.03;
    for (const o of [0, 0.075]) {
      x.beginPath();
      x.moveTo(0, H * (0.97 - o));
      x.lineTo(W, H * (0.5 - o));
      x.stroke();
    }
    for (let i = 0; i < 22; i++) {
      x.lineWidth = H * 0.02;
      x.beginPath();
      x.moveTo((i / 22) * W, H * (0.99 - (i / 22) * 0.47));
      x.lineTo((i / 22) * W + W * 0.008, H * (0.86 - (i / 22) * 0.47));
      x.stroke();
    }
    const car = (X, Y, c, face) => {
      const s = H * 0.52;
      fill(x, '#2b2723', X - s * 0.5, Y - s * 0.16, s, s * 0.1);
      fill(x, c, X - s * 0.55, Y - s * 0.72, s * 1.1, s * 0.58);
      fill(x, '#f4e9d0', X - s * 0.55, Y - s * 0.36, s * 1.1, s * 0.05);
      fill(x, '#7a2f2a', X - s * 0.62, Y - s * 0.82, s * 1.24, s * 0.12);
      for (let i = 0; i < 3; i++) {
        fill(x, '#bfe0dc', X - s * 0.46 + i * s * 0.32, Y - s * 0.66, s * 0.26, s * 0.27);
        dot(x, face[i], X - s * 0.33 + i * s * 0.32, Y - s * 0.49, s * 0.085);
        dot(x, '#1c1b22', X - s * 0.355 + i * s * 0.32, Y - s * 0.5, s * 0.012);
        dot(x, '#1c1b22', X - s * 0.3 + i * s * 0.32, Y - s * 0.5, s * 0.012);
      }
    };
    car(W * 0.27, H * 0.86, '#e4b13c', ['#c98f6a', '#8c5a3c', '#e8b591']);
    car(W * 0.7, H * 0.62, '#c5473c', ['#e8b591', '#5fa392', '#b9794f']);
    words(x, 'SUBE Y BAJA', W * 0.2, H * 0.15, W * 0.36, H * 0.17, '#355c7d');
    worn(x, W, H, 8);
  },
  /** a shoal of sardines, one going the other way */
  v_sardinas(x, W, H) {
    fill(x, '#1f6f86', 0, 0, W, H);
    for (let i = 0; i < 7; i++) {
      x.strokeStyle = ['#2a8199', '#17586c'][i % 2];
      x.lineWidth = H * 0.05;
      x.beginPath();
      for (let k = 0; k <= 30; k++) x.lineTo((k / 30) * W, H * (0.08 + i * 0.15) + Math.sin(k * 0.7 + i) * H * 0.025);
      x.stroke();
    }
    const fish = (X, Y, s, d, c, e) => {
      x.save();
      x.translate(X, Y);
      x.scale(d * s, s);
      x.fillStyle = c;
      x.beginPath();
      x.moveTo(-0.5, 0);
      x.quadraticCurveTo(-0.1, -0.24, 0.42, -0.03);
      x.lineTo(0.62, -0.16);
      x.lineTo(0.58, 0.02);
      x.lineTo(0.62, 0.18);
      x.lineTo(0.42, 0.05);
      x.quadraticCurveTo(-0.1, 0.24, -0.5, 0);
      x.fill();
      x.fillStyle = e;
      x.beginPath();
      x.moveTo(-0.3, -0.06);
      x.quadraticCurveTo(0, -0.15, 0.36, -0.02);
      x.quadraticCurveTo(0, -0.04, -0.3, -0.06);
      x.fill();
      dot(x, '#fff', -0.36, -0.02, 0.045);
      dot(x, '#15161c', -0.37, -0.02, 0.022);
      x.restore();
    };
    const r = rng(12);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 9; i++) {
        const odd = j === 2 && i === 5;
        fish(
          W * (0.06 + i * 0.112 + (j % 2) * 0.05),
          H * (0.16 + j * 0.225) + r() * H * 0.05,
          W * 0.075,
          odd ? -1 : 1,
          odd ? '#f2b134' : ['#d3e0e4', '#b9cdd4', '#e6eef0'][(i + j) % 3],
          odd ? '#e4572e' : '#5f8ea0',
        );
      }
    worn(x, W, H, 14);
  },
  /** the stairs as a piano */
  v_escala(x, W, H) {
    fill(x, '#e07a9a', 0, 0, W, H);
    dot(x, '#f2b134', W * 0.76, H * 0.3, H * 0.2);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const X = (i / n) * W * 0.98 + W * 0.01,
        Y = H * (0.88 - i * 0.075);
      fill(x, '#f7f1e4', X, Y, W / n - 3, H - Y);
      fill(x, '#d8cfbd', X, Y, W / n - 3, H * 0.03);
      if (i % 7 !== 2 && i % 7 !== 6) fill(x, '#1f1d26', X + W / n - W * 0.028, Y - H * 0.01, W * 0.05, H * 0.17);
    }
    x.strokeStyle = '#355c7d';
    x.lineWidth = H * 0.018;
    for (const [a, b, s] of [
      [0.14, 0.36, 1],
      [0.3, 0.22, 1.2],
      [0.47, 0.32, 0.9],
    ]) {
      dot(x, '#355c7d', W * a, H * b, H * 0.045 * s, H * 0.034 * s);
      x.beginPath();
      x.moveTo(W * a + H * 0.04 * s, H * b);
      x.lineTo(W * a + H * 0.04 * s, H * (b - 0.17 * s));
      x.quadraticCurveTo(W * a + H * 0.1 * s, H * (b - 0.12 * s), W * a + H * 0.1 * s, H * (b - 0.05));
      x.stroke();
    }
    worn(x, W, H, 21);
  },
  /** a sun with a ball for a nose */
  v_sol(x, W, H) {
    const X = W / 2,
      Y = H * 0.52,
      R = H * 0.3;
    fill(x, '#355c7d', 0, 0, W, H);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU,
        l = R * (i % 2 ? 1.5 : 1.7);
      x.fillStyle = i % 2 ? '#f2b134' : '#e4572e';
      x.beginPath();
      x.moveTo(X + Math.cos(a - 0.17) * R * 0.98, Y + Math.sin(a - 0.17) * R * 0.98);
      x.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l);
      x.lineTo(X + Math.cos(a + 0.17) * R * 0.98, Y + Math.sin(a + 0.17) * R * 0.98);
      x.fill();
    }
    dot(x, '#ffd23f', X, Y, R);
    for (const s of [-1, 1]) {
      dot(x, '#f08a4e', X + s * R * 0.55, Y + R * 0.22, R * 0.17);
      dot(x, '#26222a', X + s * R * 0.34, Y - R * 0.2, R * 0.1, R * 0.15);
      dot(x, '#fff', X + s * R * 0.34 - R * 0.03, Y - R * 0.25, R * 0.035);
    }
    dot(x, '#e4572e', X, Y + R * 0.05, R * 0.15);
    dot(x, '#f4e9d0', X - R * 0.04, Y, R * 0.045);
    x.strokeStyle = '#26222a';
    x.lineWidth = R * 0.06;
    x.lineCap = 'round';
    x.beginPath();
    x.arc(X, Y + R * 0.12, R * 0.5, 0.35, Math.PI - 0.35);
    x.stroke();
    worn(x, W, H, 41);
  },
  /** five cats on a wire, waiting for somebody to drop something */
  v_gatos(x, W, H) {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#f7c56a');
    g.addColorStop(1, '#e4572e');
    fill(x, g, 0, 0, W, H);
    dot(x, '#ffe9a8', W * 0.24, H * 0.36, H * 0.2);
    x.strokeStyle = '#26222a';
    x.lineWidth = H * 0.012;
    x.beginPath();
    x.moveTo(0, H * 0.66);
    x.quadraticCurveTo(W / 2, H * 0.8, W, H * 0.64);
    x.stroke();
    for (let i = 0; i < 5; i++) {
      const X = W * (0.12 + i * 0.19),
        u = X / W,
        Y = H * (0.66 * (1 - u) ** 2 + 1.6 * u * (1 - u) + 0.64 * u * u),
        s = H * (0.2 + 0.03 * (i % 3)),
        c = ['#26222a', '#f4e9d0', '#8d5a3a', '#3f4f63', '#26222a'][i];
      dot(x, c, X, Y - s * 0.62, s * 0.42, s * 0.64);
      dot(x, c, X, Y - s * 1.42, s * 0.36, s * 0.32);
      x.fillStyle = c;
      for (const k of [-1, 1]) {
        x.beginPath();
        x.moveTo(X + k * s * 0.34, Y - s * 1.46);
        x.lineTo(X + k * s * 0.32, Y - s * 1.98);
        x.lineTo(X + k * s * 0.04, Y - s * 1.66);
        x.fill();
        dot(x, '#ffd23f', X + k * s * 0.14, Y - s * 1.45, s * 0.085);
        dot(x, '#15131a', X + k * s * 0.14 + s * 0.03 * (2 - i), Y - s * 1.43, s * 0.035, s * 0.06);
      }
      x.strokeStyle = c;
      x.lineWidth = s * 0.15;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(X + s * 0.2, Y - s * 0.08);
      x.bezierCurveTo(X + s * 0.5, Y + s * 0.3, X - s * 0.1, Y + s * 0.7, X + s * 0.25, Y + s * (0.9 + 0.12 * i));
      x.stroke();
    }
    worn(x, W, H, 51);
  },
  v_obras(x, W, H) {
    fill(x, '#f2c230', 0, 0, W, H);
    x.save();
    x.beginPath();
    x.rect(0, 0, W, H);
    x.clip();
    x.fillStyle = '#26222a';
    for (let i = -2; i < 16; i++)
      for (const y of [0, H * 0.88]) {
        x.beginPath();
        x.moveTo(i * W * 0.08, y + H * 0.12);
        x.lineTo(i * W * 0.08 + W * 0.04, y + H * 0.12);
        x.lineTo(i * W * 0.08 + W * 0.08, y);
        x.lineTo(i * W * 0.08 + W * 0.04, y);
        x.fill();
      }
    x.restore();
    words(x, 'OBRAS', W * 0.5, H * 0.38, W * 0.7, H * 0.32, '#26222a');
    words(x, 'desde 2011. disculpe.', W * 0.5, H * 0.67, W * 0.8, H * 0.15, '#26222a');
    worn(x, W, H, 31, 300);
  },
  v_parada(x, W, H) {
    fill(x, '#1f4f73', 0, 0, W, H);
    x.strokeStyle = '#f4e9d0';
    x.lineWidth = W * 0.03;
    x.strokeRect(W * 0.04, H * 0.04, W * 0.92, H * 0.92);
    words(x, 'PARADA', W * 0.5, H * 0.2, W * 0.76, H * 0.16, '#f4e9d0');
    words(x, '802', W * 0.5, H * 0.52, W * 0.8, H * 0.38, '#f2b134');
    words(x, 'a veces', W * 0.5, H * 0.82, W * 0.6, H * 0.13, '#f4e9d0');
  },
};
