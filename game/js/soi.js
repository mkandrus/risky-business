// Bangkok's roofs and back streets: their paintings and neon signs, and the takraw ball that two neighbours keep in the air. world.js calls this.
import { THREE } from './render.js';
import { TAU, clamp, rng } from './util.js';
import { TOKAY } from './parts.js';
/** the signs, drawn with world.js's own brushes: TH writes glowing Thai, tubeBox bends a glass tube round the edge */
export const soiSigns = ({ TH, tubeBox }) => {
  const line = (x, c, w, f, blur = 26) => {
      x.save();
      x.strokeStyle = c;
      x.lineWidth = w;
      x.lineCap = x.lineJoin = 'round';
      x.shadowColor = c;
      x.shadowBlur = blur;
      x.beginPath();
      f();
      x.stroke();
      x.stroke();
      x.restore();
    },
    soda = (x, W, H) => {
      /* a bottle on its side pours out bouncing balls */
      x.save();
      x.translate(W * 0.22, H * 0.55);
      x.rotate(-0.42);
      const s = H * 0.36;
      line(x, '#38e0a0', H * 0.03, () => {
        x.moveTo(-s, -s * 0.36);
        x.lineTo(s * 0.3, -s * 0.36);
        x.quadraticCurveTo(s * 0.62, -s * 0.3, s * 0.74, -s * 0.13);
        x.lineTo(s * 1.15, -s * 0.13);
        x.lineTo(s * 1.15, s * 0.13);
        x.lineTo(s * 0.74, s * 0.13);
        x.quadraticCurveTo(s * 0.62, s * 0.3, s * 0.3, s * 0.36);
        x.lineTo(-s, s * 0.36);
        x.closePath();
      });
      line(x, '#ffd23f', H * 0.022, () => x.rect(-s * 0.72, -s * 0.24, s * 0.82, s * 0.48));
      x.restore();
      [
        [0.47, 0.3, 0.05, '#ff5d6e'],
        [0.56, 0.17, 0.038, '#43e0ff'],
        [0.65, 0.24, 0.045, '#ffd23f'],
        [0.74, 0.13, 0.034, '#ff5dc8'],
        [0.84, 0.22, 0.05, '#43e0ff'],
      ].forEach(([a, b, r, c]) => line(x, c, H * 0.022, () => x.arc(W * a, H * b, W * r * 0.62, 0, TAU)));
      TH(x, 'โซดา', H * 0.25, W * 0.7, H * 0.51, '#ff5a1f');
      TH(x, 'เด้งดึ๋ง', H * 0.27, W * 0.69, H * 0.8, '#ff3d9a');
    };
  return {
    n_soda: soda,
    /** the same tubes from behind, for whoever climbs up there */
    n_sodaback(x, W, H) {
      x.translate(W, 0);
      x.scale(-1, 1);
      x.globalAlpha = 0.8;
      soda(x, W, H);
    },
    n_soi(x, W, H) {
      TH(x, 'ซอยเด้งดึ๋ง ๘', H * 0.46, W * 0.5, H * 0.36, '#9affd0');
      x.save();
      x.font = `${H * 0.24}px "Dela Gothic One", sans-serif`;
      x.textAlign = 'center';
      x.fillStyle = '#d8efe0';
      x.fillText('SOI DENG DUENG 8', W * 0.5, H * 0.86);
      x.restore();
    },
    n_massage(x, W, H) {
      tubeBox(x, W, H, '#38e08a', H * 0.09);
      TH(x, 'นวดไทย', H * 0.5, W * 0.4, H * 0.52, '#38e08a');
      TH(x, 'เท้า', H * 0.4, W * 0.8, H * 0.52, '#ffd23f');
    },
    n_tea(x, W, H) {
      TH(x, 'ชาเย็น', H * 0.54, W * 0.36, H * 0.52, '#ff8a2e');
      line(x, '#ffd9a0', H * 0.05, () => {
        x.moveTo(W * 0.72, H * 0.24);
        x.lineTo(W * 0.75, H * 0.82);
        x.lineTo(W * 0.87, H * 0.82);
        x.lineTo(W * 0.9, H * 0.24);
        x.closePath();
        x.moveTo(W * 0.81, H * 0.55);
        x.lineTo(W * 0.86, H * 0.08);
      });
    },
    n_muay(x, W, H) {
      tubeBox(x, W, H, '#ff3a3a', H * 0.08);
      TH(x, 'มวยไทย', H * 0.52, W * 0.42, H * 0.52, '#ff5a3a');
      line(x, '#43e0ff', H * 0.05, () => {
        x.arc(W * 0.82, H * 0.44, H * 0.2, 2.2, 6.6);
        x.lineTo(W * 0.86, H * 0.76);
        x.lineTo(W * 0.78, H * 0.76);
        x.closePath();
      });
    },
    n_roof(x, W, H) {
      TH(x, 'ดาดฟ้า', H * 0.6, W * 0.4, H * 0.54, '#ff9ad0');
      TH(x, '★', H * 0.5, W * 0.84, H * 0.5, '#ffd23f');
    },
    n_note(x, W, H) {
      line(x, '#43e0ff', H * 0.06, () => {
        x.ellipse(W * 0.3, H * 0.76, W * 0.11, H * 0.08, -0.3, 0, TAU);
        x.moveTo(W * 0.41, H * 0.74);
        x.lineTo(W * 0.41, H * 0.24);
        x.lineTo(W * 0.77, H * 0.16);
        x.lineTo(W * 0.77, H * 0.64);
        x.ellipse(W * 0.66, H * 0.66, W * 0.11, H * 0.08, -0.3, 0, TAU);
      });
    },
    /** the next street, seen through the passage: small, warm and going on for ever */
    n_street(x, W, H) {
      const r = rng(9),
        cx = W * 0.52,
        cy = H * 0.63,
        P = (u, v, d) => [cx + ((u - 0.5) * W * 1.15) / d, cy + ((v - 0.63) * H * 1.15) / d],
        quad = (c, ...q) => {
          x.fillStyle = c;
          x.beginPath();
          q.forEach((p) => x.lineTo(...p));
          x.closePath();
          x.fill();
        };
      const sky = x.createLinearGradient(0, 0, 0, cy);
      sky.addColorStop(0, '#15131f');
      sky.addColorStop(1, '#3a2a3c');
      x.fillStyle = sky;
      x.fillRect(0, 0, W, H);
      quad('#1a171c', P(0, 1, 1), P(1, 1, 1), P(1, 1, 14), P(0, 1, 14));
      for (let i = 13; i >= 1; i--) {
        const a = 1 + i * 0.9,
          b = a + 0.88;
        for (const s of [0, 1]) {
          const top = 0.02 + r() * 0.22,
            c = ['#2c2226', '#33282a', '#2a2630', '#352a22'][(i + s) % 4],
            at = (d, v) => P(s, v, d);
          quad(c, at(a, top), at(b, top), at(b, 1), at(a, 1));
          quad(['#7a4a1c', '#6a5a2a', '#2f5a5a', '#6a2a48'][(i * 3 + s) % 4], at(a + 0.12, 0.62), at(b - 0.12, 0.62), at(b - 0.12, 0.97), at(a + 0.12, 0.97)); // prettier-ignore
          for (let k = 0; k < 2; k++)
            if (r() < 0.75)
              quad(['#6a4420', '#3a4a5a', '#5a3a2a'][(i + k) % 3], at(a + 0.2, top + 0.09 + k * 0.17), at(b - 0.35, top + 0.09 + k * 0.17), at(b - 0.35, top + 0.18 + k * 0.17), at(a + 0.2, top + 0.18 + k * 0.17)); // prettier-ignore
          if (i % 2 === s) {
            const m = a + 0.4,
              q = (u, v) => P(s ? 1 - u : u, v, m);
            quad(['#b0304a', '#2a8a7a', '#b0782a'][i % 3], q(0.02, 0.36), q(0.13, 0.36), q(0.13, 0.6), q(0.02, 0.6));
          }
        }
        /* wet road: a smear of light in front of every shop */
        x.globalAlpha = 0.35;
        quad('#6a4424', P(0.12, 1, a), P(0.3, 1, a), P(0.3, 1, b), P(0.12, 1, b));
        quad('#4a2a3a', P(0.74, 1, a), P(0.9, 1, a), P(0.9, 1, b), P(0.74, 1, b));
        x.globalAlpha = 1;
      }
      for (let i = 0; i < 5; i++) {
        const d = 1.6 + i * 1.1,
          [a, b] = P(0.02, 0.2 + 0.02 * i, d),
          [c, e] = P(0.98, 0.18, d);
        x.strokeStyle = '#0c0b10';
        x.lineWidth = 5 / d;
        x.beginPath();
        x.moveTo(a, b);
        x.quadraticCurveTo((a + c) / 2, b + (H * 0.16) / d, c, e);
        x.stroke();
        for (let k = 1; k < 7; k++) {
          const t = k / 7;
          x.fillStyle = ['#c0562a', '#c08a2a', '#b03a5a'][k % 3];
          x.beginPath();
          x.arc(a + (c - a) * t, b + (e - b) * t + ((H * 0.16) / d) * 2 * t * (1 - t) + 7 / d, 12 / d, 0, TAU);
          x.fill();
        }
      }
      /* people going home, dark against the shops */
      for (const [u, d, h] of [
        [0.33, 3.4, 0.5],
        [0.38, 3.5, 0.46],
        [0.68, 4.6, 0.5],
        [0.45, 6.5, 0.48],
        [0.6, 8, 0.5],
      ]) {
        const [a, b] = P(u, 1, d),
          k = (H * h) / d;
        x.fillStyle = '#0d0b10';
        x.beginPath();
        x.ellipse(a, b - k * 0.42, k * 0.12, k * 0.42, 0, 0, TAU);
        x.arc(a, b - k * 0.92, k * 0.09, 0, TAU);
        x.fill();
      }
      x.globalCompositeOperation = 'multiply';
      x.fillStyle = '#9a8c86';
      x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'source-over';
    },
  };
};
export const soiPaint = {
  /** the temple's own painting: a pond at night, lotus, a gold line of waves and two herons. Calm */
  lotus(x, W, H) {
    const r = rng(17),
      P = (c, f) => {
        x.fillStyle = c;
        x.beginPath();
        f();
        x.fill();
      },
      gold = '#d9a53a',
      sky = x.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1f3f63');
    sky.addColorStop(0.55, '#3f7a8a');
    sky.addColorStop(1, '#1d5a5e');
    x.fillStyle = sky;
    x.fillRect(0, 0, W, H);
    P('#f6e6b8', () => x.arc(W * 0.72, H * 0.27, H * 0.14, 0, TAU));
    for (let i = 0; i < 40; i++) P('#f6e6b8', () => x.arc(r() * W, r() * H * 0.45, 1 + r() * 3, 0, TAU));
    x.strokeStyle = gold;
    x.lineWidth = H * 0.008;
    for (let j = 0; j < 7; j++)
      for (let i = -1; i < 26; i++) {
        x.globalAlpha = 0.75 - j * 0.06;
        for (const q of [1, 0.62, 0.3]) {
          x.beginPath();
          x.arc(W * ((i + (j % 2) * 0.5) / 24), H * (0.62 + j * 0.065), W * 0.021 * q, Math.PI, TAU);
          x.stroke();
        }
      }
    x.globalAlpha = 1;
    for (let i = 0; i < 9; i++) {
      const X = W * (0.06 + i * 0.112 + r() * 0.03),
        Y = H * (0.62 + (i % 3) * 0.11),
        k = H * (0.11 + r() * 0.05);
      P('#2f7a4a', () => x.ellipse(X + k, Y + k * 0.5, k * 1.25, k * 0.36, 0, 0.25, TAU - 0.1));
      P('#1f5a38', () => x.ellipse(X - k * 0.8, Y + k * 0.62, k * 0.9, k * 0.26, 0, 0, TAU));
      for (const a of [-1.1, 1.1, -0.75, 0.75, -0.38, 0.38, 0]) {
        x.save();
        x.translate(X, Y + k * 0.35);
        x.rotate(a);
        P(['#f7c6d8', '#f0a0bf', '#fbe3ec'][Math.abs(Math.round(a * 3)) % 3], () => {
          x.moveTo(0, 0);
          x.quadraticCurveTo(-k * 0.34, -k * 0.6, 0, -k * 1.1);
          x.quadraticCurveTo(k * 0.34, -k * 0.6, 0, 0);
        });
        x.strokeStyle = gold;
        x.lineWidth = H * 0.004;
        x.stroke();
        x.restore();
      }
    }
    for (const [X, Y, k, s] of [
      [0.3, 0.6, 0.42, 1],
      [0.47, 0.62, 0.36, -1],
    ]) {
      x.save();
      x.translate(W * X, H * Y);
      x.scale(s * H * k, H * k);
      P('#fbf6ea', () => {
        x.ellipse(0, -0.42, 0.3, 0.15, 0.25, 0, TAU);
        x.moveTo(-0.2, -0.48);
        x.lineTo(-0.52, -0.28);
        x.lineTo(-0.16, -0.32);
      });
      x.strokeStyle = '#fbf6ea';
      x.lineCap = 'round';
      x.lineWidth = 0.075;
      x.beginPath();
      x.moveTo(0.22, -0.5);
      x.bezierCurveTo(0.5, -0.7, 0.1, -0.95, 0.32, -1.16);
      x.stroke();
      P('#fbf6ea', () => x.ellipse(0.36, -1.16, 0.09, 0.06, 0, 0, TAU));
      P(gold, () => {
        x.moveTo(0.42, -1.19);
        x.lineTo(0.72, -1.12);
        x.lineTo(0.42, -1.11);
      });
      P('#1b2440', () => x.arc(0.38, -1.17, 0.014, 0, TAU));
      x.strokeStyle = '#2b2a30';
      x.lineWidth = 0.024;
      for (const q of [-0.04, 0.08]) {
        x.beginPath();
        x.moveTo(q, -0.3);
        x.lineTo(q + 0.02, 0.12);
        x.stroke();
      }
      x.restore();
    }
    x.strokeStyle = gold;
    x.lineWidth = H * 0.03;
    x.strokeRect(H * 0.015, H * 0.015, W - H * 0.03, H * 0.97);
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 260; i++) {
      x.globalAlpha = r() * 0.45;
      x.beginPath();
      x.ellipse(r() * W, r() * H, 2 + r() ** 6 * 30, 1 + r() ** 6 * 18, r() * 3, 0, TAU);
      x.fill();
    }
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
  },
  /** a tokay gecko over the takraw court, about to jump at a ball */
  tokay(x, W, H) {
    const r = rng(31),
      ink = '#1b2440',
      P = (c, w, f) => {
        x.beginPath();
        f();
        if (w) {
          x.strokeStyle = c;
          x.lineWidth = W * w;
          x.stroke();
        } else {
          x.fillStyle = c;
          x.fill();
        }
      };
    x.lineCap = x.lineJoin = 'round';
    x.fillStyle = '#f2b13a';
    x.fillRect(0, 0, W, H);
    /* a sun, with rays */
    P('#f6cf62', 0, () => x.arc(W * 0.72, H * 0.4, W * 0.24, 0, TAU));
    for (let i = 0; i < 20; i++)
      P(i % 2 ? '#e8923a' : '#f2b13a', 0, () => {
        const a = (i / 20) * TAU;
        x.moveTo(W * 0.72 + Math.cos(a) * W * 0.26, H * 0.4 + Math.sin(a) * W * 0.26);
        x.lineTo(W * 0.72 + Math.cos(a - 0.12) * W, H * 0.4 + Math.sin(a - 0.12) * W);
        x.lineTo(W * 0.72 + Math.cos(a + 0.12) * W, H * 0.4 + Math.sin(a + 0.12) * W);
      });
    P('#f6ead0', 0, () => x.arc(W * 0.72, H * 0.4, W * 0.21, 0, TAU));
    const spine = [
        [0.2, 0.36, 0.105],
        [0.3, 0.37, 0.115],
        [0.4, 0.45, 0.075],
        [0.52, 0.58, 0.1],
        [0.64, 0.68, 0.095],
        [0.74, 0.72, 0.06],
        [0.84, 0.66, 0.04],
        [0.92, 0.5, 0.026],
        [0.94, 0.32, 0.014],
        [0.89, 0.2, 0.006],
      ],
      at = (t) => {
        const k = Math.min(spine.length - 1.001, t * (spine.length - 1)),
          i = Math.floor(k),
          f = k - i,
          g = (n) => {
            const q = (j) => spine[Math.max(0, Math.min(spine.length - 1, j))][n];
            return 0.5 * (2 * q(i) + (q(i + 1) - q(i - 1)) * f + (2 * q(i - 1) - 5 * q(i) + 4 * q(i + 1) - q(i + 2)) * f * f + (3 * q(i) - q(i - 1) - 3 * q(i + 1) + q(i + 2)) * f ** 3); // prettier-ignore
          };
        return [g(0) * W, g(1) * H, g(2) * W * 0.78];
      },
      body = (c, k) => {
        for (let i = 0; i <= 150; i++) {
          const [a, b, w] = at(i / 150);
          P(c, 0, () => x.arc(a, b, Math.max(2, w + W * k), 0, TAU));
        }
      },
      leg = (a, b, c, d, e, f) => {
        for (const [col, w] of [
          [ink, 0.05],
          ['#4aa6a0', 0.034],
        ]) {
          P(col, w, () => {
            x.moveTo(W * a, H * b);
            x.quadraticCurveTo(W * c, H * d, W * e, H * f);
          });
          for (let i = 0; i < 5; i++) {
            const q = -0.9 + i * 0.45 + Math.atan2(H * (f - d), W * (e - c)),
              u = W * e + Math.cos(q) * W * 0.045,
              v = H * f + Math.sin(q) * W * 0.045;
            P(col, w * 0.45, () => {
              x.moveTo(W * e, H * f);
              x.lineTo(u, v);
            });
            P(col, 0, () => x.arc(u, v, W * w * 0.34, 0, TAU));
          }
        }
      };
    leg(0.42, 0.42, 0.44, 0.2, 0.56, 0.16);
    leg(0.62, 0.6, 0.76, 0.5, 0.7, 0.3);
    body(ink, 0.009);
    leg(0.42, 0.52, 0.32, 0.66, 0.36, 0.84);
    leg(0.62, 0.76, 0.56, 0.92, 0.7, 0.9);
    body('#5ab8b0', 0);
    for (let i = 0; i < 130; i++) {
      const t = 0.03 + r() * 0.9,
        [a, b, w] = at(t),
        q = r() * TAU,
        d = Math.sqrt(r()) * w * 0.86;
      P(r() < 0.7 ? '#e8623a' : '#d8efe0', 0, () => x.arc(a + Math.cos(q) * d, b + Math.sin(q) * d, W * (0.004 + r() * 0.007), 0, TAU)); // prettier-ignore
    }
    /* the face */
    P('#c8303a', 0, () => {
      x.moveTo(W * 0.115, H * 0.44);
      x.quadraticCurveTo(W * 0.2, H * 0.6, W * 0.33, H * 0.5);
      x.quadraticCurveTo(W * 0.2, H * 0.52, W * 0.115, H * 0.44);
    });
    P(ink, 0.008, () => {
      x.moveTo(W * 0.112, H * 0.43);
      x.quadraticCurveTo(W * 0.2, H * 0.53, W * 0.335, H * 0.49);
    });
    const [a, b, e] = TOKAY;
    P('#ffd23f', 0, () => x.arc(W * a, H * b, W * e, 0, TAU));
    P(ink, 0.009, () => x.arc(W * a, H * b, W * e, 0, TAU));
    P(ink, 0, () => x.ellipse(W * a, H * b, W * e * 0.24, W * e * 0.8, 0.12, 0, TAU));
    P('#fff', 0, () => x.arc(W * (a - 0.018), H * (b - 0.035), W * 0.009, 0, TAU));
    P(ink, 0, () => x.arc(W * 0.14, H * 0.33, W * 0.006, 0, TAU));
    /* the ball it is after */
    P('#d1473c', 0, () => x.arc(W * 0.075, H * 0.16, W * 0.042, 0, TAU));
    P('#ffd23f', 0.012, () => x.arc(W * 0.075, H * 0.16, W * 0.028, 0.4, 3.2));
    P(ink, 0.007, () => x.arc(W * 0.075, H * 0.16, W * 0.042, 0, TAU));
    x.font = `900 ${H * 0.15}px Kanit, Thonburi, sans-serif`;
    x.textAlign = 'center';
    x.lineJoin = 'round';
    x.strokeStyle = ink;
    x.lineWidth = H * 0.05;
    x.strokeText('ตุ๊กแก!', W * 0.17, H * 0.93);
    x.fillStyle = '#f6ead0';
    x.fillText('ตุ๊กแก!', W * 0.17, H * 0.93);
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 420; i++) {
      x.globalAlpha = r() * 0.55;
      x.beginPath();
      x.ellipse(r() * W, r() * H, 2 + r() ** 6 * 38, 1 + r() ** 6 * 24, r() * 3, 0, TAU);
      x.fill();
    }
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
  },
};
const T = 3,
  HIT = 0.46; /* seconds into the kick that the foot meets the ball */
/** two neighbours and a rattan ball over the net. The ball sets the beat, their kicks follow it */
export function takraw(world, a, b) {
  const m = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.085, 2),
    new THREE.MeshStandardMaterial({ color: '#d9a04a', roughness: 0.6, flatShading: true }),
  );
  m.castShadow = true;
  world.g.add(m);
  const wire = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.068, 0.011, 60, 5, 3, 4),
    new THREE.MeshStandardMaterial({ color: '#8a5a24', roughness: 0.7 }),
  );
  m.add(wire);
  let who = null;
  const foot = [a, b];
  m.pose = (t) => {
    const k = (((t - HIT) % T) + T) % T,
      h = T / 2,
      s = k < h ? 0 : 1,
      u = (k % h) / h,
      p = foot[s],
      q = foot[1 - s],
      L = globalThis.game?.locals?.list;
    if (L && !who?.length) who = ['tak1', 'tak2'].map((id) => L.find((o) => o.d.id === id)).filter(Boolean);
    who?.forEach((o, i) => {
      if (o.bn === 'kick') o.f = ((((t + (i * T) / 2) % T) + T) % T) * o.bc[1].fps;
    });
    return {
      x: p[0] + (q[0] - p[0]) * u,
      y: p[1] + (q[1] - p[1]) * u + 4 * 2.35 * u * (1 - u),
      z: p[2] + (q[2] - p[2]) * u,
      yaw: t * 4,
    };
  };
  world.riders.push(m);
}
/** soft white puffs over anything that cooks: [x, y, z, size] */
export function steam(world, at) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'),
    q = x.createRadialGradient(32, 32, 2, 32, 32, 31);
  q.addColorStop(0, 'rgba(255,244,230,.5)');
  q.addColorStop(0.5, 'rgba(255,240,224,.18)');
  q.addColorStop(1, 'rgba(255,240,224,0)');
  x.fillStyle = q;
  x.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(c),
    n = 4;
  for (const [X, Y, Z, k] of at)
    for (let i = 0; i < n; i++) {
      const m = new THREE.Sprite(
        new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0, color: '#d8c8b8' }),
      );
      world.g.add(m);
      m.raycast = () => {};
      world.riders.push({
        pose: (t) => {
          const u = (((t * 0.22 + i / n) % 1) + 1) % 1;
          m.position.set(
            X + Math.sin(t * 0.5 + i * 2.1) * 0.16 * u * k,
            Y + u * 1.5 * k,
            Z + Math.cos(t * 0.4 + i) * 0.1 * u * k,
          );
          m.scale.setScalar(k * (0.35 + u * 0.95));
          /* never a white sheet right in front of the camera */
          m.material.opacity =
            0.42 * Math.sin(Math.PI * u) ** 1.3 * clamp((m.position.distanceTo(world.R.cam.position) - 1.6) / 2);
          return null;
        },
      });
    }
}
