// Everything in the street that moves or gets drawn on.
import { Tracks, glitter, sprout } from './tracks.js';
import { packed } from './paint/snow.js';
import { growTwigs } from './twigs.js';
import { THREE, G, tex } from './render.js';
import { makeProp } from './people.js';
import { loudness } from './audio.js';
import { TAU, rng, clamp, hex01 } from './util.js';
import { FRESCO } from './art.js';
import { Patience, ding } from './patience.js';
import { MURALS } from './murals.js';
import { PLACES } from './places.js';
import { soiSigns, soiPaint, steam, takraw } from './soi.js';
import { LOCAL } from './local.js';
import { BOUNCES, BOWL, CAT, FISH, PEZ, STICKS, WHALE, covers, hangSign, neonSize, size, spots } from './parts.js';
import { AdventureProps } from './adventure/props.js';
import { sin as dsin, cos as dcos } from './sim/dmath.js'; // moving things are part of the simulation: the same on every computer
/** the solid shapes of one of our own models (assets-src/solids.py makes them), named and put where the model stands. */
const solids = (prop, s, at = [0, 0, 0], yaw = 0, k = 1) => {
  const c = dcos(yaw),
    n = dsin(yaw),
    P = (p) => {
      const x = p[0] * k,
        y = p[1] * k,
        z = p[2] * k;
      return [at[0] + x * c + z * n, at[1] + y, at[2] - x * n + z * c];
    };
  return (prop.solid || []).map((q) => {
    const o = { ...q, s, c: P(q.c) };
    if (q.t === 'mesh') {
      o.v = [];
      for (let i = 0; i < q.v.length; i += 3) o.v.push(...P(q.v.slice(i, i + 3)));
    }
    if (q.a) {
      o.a = P(q.a);
      o.b = P(q.b);
    }
    if (q.t !== 'box' && q.r) o.r = q.r * k;
    else if (q.t === 'box') o.r = [q.r[0] + yaw, q.r[1], q.r[2]];
    o.h = Array.isArray(q.h) ? q.h.map((v) => v * k) : q.h && q.h * k;
    return o;
  });
};
const wheel = (s, x, y, z, r, w, p) => ({
  t: 'rod',
  s,
  p,
  c: [x, y, z],
  h: [w, r, r],
  a: [x - w, y, z],
  b: [x + w, y, z],
  r,
});
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const col = (h) => new THREE.Color().setRGB(...hex01(h), THREE.SRGBColorSpace);
// ---- street art, painted on canvas ----
function graffiti(x, W, H, text, o) {
  x.save();
  x.translate(W / 2, H / 2);
  x.rotate(o.rot || 0);
  x.font = `${o.px}px "Dela Gothic One", sans-serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  const chars = [...text],
    w = chars.map((c) => x.measureText(c).width * (o.tight || 0.82)),
    tot = w.reduce((a, b) => a + b, 0);
  let p = -tot / 2;
  const each = (f) => {
    p = -tot / 2;
    chars.forEach((c, i) => {
      x.save();
      x.translate(p + w[i] / 2, Math.sin(i * 2.1 + 1) * o.px * 0.07);
      x.rotate(Math.sin(i * 1.7) * 0.11);
      x.scale(1, 1.12 + 0.1 * Math.sin(i * 3));
      f(c, i);
      x.restore();
      p += w[i];
    });
  };
  each((c) => {
    x.strokeStyle = o.halo;
    x.lineWidth = o.px * 0.34;
    x.strokeText(c, 0, 0);
  });
  each((c) => {
    x.strokeStyle = o.line;
    x.lineWidth = o.px * 0.22;
    x.strokeText(c, o.px * 0.03, o.px * 0.04);
  });
  each((c, i) => {
    const g = x.createLinearGradient(0, -o.px * 0.5, 0, o.px * 0.5);
    o.fill.forEach((q, k) => g.addColorStop(k / (o.fill.length - 1), q));
    x.strokeStyle = g;
    x.lineWidth = o.px * 0.07;
    x.strokeText(c, 0, 0);
    x.fillStyle = g;
    x.fillText(c, 0, 0);
  });
  each((c, i) => {
    x.save();
    x.beginPath();
    x.rect(-o.px, -o.px, o.px * 2, o.px * 0.72);
    x.clip();
    x.fillStyle = 'rgba(255,255,255,.35)';
    x.fillText(c, -o.px * 0.015, -o.px * 0.02);
    x.restore();
  });
  const r = rng(5);
  for (let i = 0; i < 9; i++) {
    const q = (r() - 0.5) * tot;
    x.fillStyle = o.line;
    const l = o.px * (0.2 + r() * 0.5);
    x.fillRect(q, o.px * 0.45, o.px * 0.018, l);
    x.beginPath();
    x.arc(q + o.px * 0.009, o.px * 0.45 + l, o.px * 0.016, 0, TAU);
    x.fill();
  }
  x.restore();
}
function spray(x, W, H, n, c, seed) {
  const r = rng(seed);
  x.fillStyle = c;
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      d = r() ** 0.5;
    x.globalAlpha = r() * 0.5;
    x.fillRect(W / 2 + Math.cos(a) * d * W * 0.5, H / 2 + Math.sin(a) * d * H * 0.5, 2, 2);
  }
  x.globalAlpha = 1;
}
const ART = {
  mural(x, W, H) {
    // a street cat the size of a house, eyes on the ball
    x.fillStyle = '#f26b4e';
    x.fillRect(0, 0, W, H);
    const R = (i, c) => {
      x.fillStyle = c;
      x.beginPath();
      x.arc(W * 0.8, H * 0.3, W * (0.52 - i * 0.075), 0, TAU);
      x.fill();
    };
    ['#f7915a', '#fbb35f', '#fdd27a', '#fff0c2'].forEach((c, i) => R(i, c));
    const hs = ['#1f7a8c', '#e8b13a', '#d64560', '#f4e9d0', '#4f9d8b', '#7b4f9e', '#3f7fb0'];
    const r = rng(9);
    for (let row = 0; row < 3; row++)
      for (let i = -1; i < 12; i++) {
        const w = W / 9.5,
          X = i * w + row * 34,
          y = H * (0.6 + row * 0.1) + Math.sin(i * 1.3 + row) * 34,
          h = H * 0.5;
        x.fillStyle = hs[(i + 9 + row * 3) % 7];
        x.fillRect(X, y, w * 0.96, h);
        x.beginPath();
        x.moveTo(X - 6, y);
        x.lineTo(X + w * 0.48, y - 58);
        x.lineTo(X + w + 2, y);
        x.fill();
        x.fillStyle = '#1b2440';
        for (let k = 0; k < 2; k++) x.fillRect(X + w * (0.2 + k * 0.38), y + 28, w * 0.2, 40);
      }
    x.fillStyle = '#1b2440';
    x.beginPath();
    x.moveTo(W * 0.02, H);
    x.bezierCurveTo(W * 0.02, H * 0.52, W * 0.1, H * 0.42, W * 0.13, H * 0.13);
    x.lineTo(W * 0.235, H * 0.29);
    x.quadraticCurveTo(W * 0.31, H * 0.26, W * 0.385, H * 0.29);
    x.lineTo(W * 0.49, H * 0.13);
    x.bezierCurveTo(W * 0.53, H * 0.42, W * 0.66, H * 0.6, W * 0.64, H);
    x.fill();
    /* eyes, nose and ball come from parts.js, because people call them */
    const oval = ([a, b, rx, ry], c) => {
      x.fillStyle = c;
      x.beginPath();
      x.ellipse(W * a, H * b, W * rx, W * ry, 0, 0, TAU);
      x.fill();
    };
    CAT.eyes.forEach((q, i) => {
      const p = CAT.pupils[i];
      oval(q, '#ffe07a');
      oval(p, '#ef3e5b');
      oval([p[0] - 0.008, p[1] - 0.012, 0.008, 0.008], '#fff');
    });
    x.fillStyle = '#f59ab5';
    x.beginPath();
    for (const [a, b] of CAT.nose) x.lineTo(W * a, H * b);
    x.fill();
    x.strokeStyle = '#f4e9d0';
    x.lineWidth = 9;
    x.lineCap = 'round';
    for (const s of [-1, 1]) {
      x.beginPath();
      x.moveTo(W * 0.31, H * 0.56);
      x.quadraticCurveTo(W * (0.31 + s * 0.02), H * 0.6, W * (0.31 + s * 0.05), H * 0.585);
      x.stroke();
      for (let i = 0; i < 3; i++) {
        x.beginPath();
        x.moveTo(W * (0.31 + s * 0.09), H * (0.55 + i * 0.022));
        x.lineTo(W * (0.31 + s * 0.23), H * (0.52 + i * 0.042));
        x.stroke();
      }
    }
    x.setLineDash([34, 26]);
    x.lineWidth = 13;
    x.strokeStyle = '#fff';
    x.beginPath();
    x.moveTo(W * 0.56, H * 0.92);
    x.quadraticCurveTo(W * 0.64, H * 0.2, W * 0.725, H * 0.74);
    x.quadraticCurveTo(W * 0.79, H * 0.22, W * 0.845, H * 0.3);
    x.stroke();
    x.setLineDash([]);
    const B = W * CAT.ball[2],
      X = W * CAT.ball[0],
      Y = H * CAT.ball[1];
    x.fillStyle = '#ef3e5b';
    x.beginPath();
    x.arc(X, Y, B, 0, TAU);
    x.fill();
    x.save();
    x.clip();
    x.strokeStyle = '#ffe07a';
    x.lineWidth = B * 0.24;
    for (let i = -2; i < 3; i++) {
      x.beginPath();
      for (let k = -20; k <= 20; k++)
        x.lineTo(X + (k / 20) * B * 1.1, Y + i * B * 0.5 + Math.sin(k * 0.24 + i) * B * 0.2);
      x.stroke();
    }
    x.restore();
    x.fillStyle = 'rgba(255,255,255,.75)';
    x.beginPath();
    x.ellipse(X - B * 0.35, Y - B * 0.42, B * 0.22, B * 0.13, -0.6, 0, TAU);
    x.fill();
    x.fillStyle = '#fff6e0';
    x.font = `${W * 0.03}px "Dela Gothic One"`;
    x.fillText('que no se caiga', W * 0.035, H * 0.075);
    x.globalCompositeOperation = 'destination-out';
    const q = rng(3);
    for (let i = 0; i < 420; i++) {
      x.globalAlpha = q() * 0.7;
      x.beginPath();
      x.ellipse(q() * W, q() * H, 2 + q() ** 6 * 46, 1 + q() ** 6 * 28, q() * 3, 0, TAU);
      x.fill();
    }
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
  },
  throwup(x, W, H) {
    spray(x, W, H, 5000, '#fff', 4);
    graffiti(x, W, H, 'REBOTE', {
      px: H * 0.46,
      halo: '#f7f3ea',
      line: '#1c1b2e',
      fill: ['#7df0d2', '#1fb6c9', '#2a56c6'],
      rot: -0.05,
    });
  },
  tagA(x, W, H) {
    graffiti(x, W, H * 0.92, 'ピョン', {
      px: H * 0.4,
      halo: '#22242b',
      line: '#fff3d6',
      fill: ['#ffd23f', '#ff7a3d', '#ef3e5b'],
      rot: 0.06,
      tight: 0.9,
    });
  },
};
const TH = (x, t, px, X, Y, c, o = {}) => {
  x.save();
  x.translate(X, Y);
  x.font = `${o.w || 800} ${px}px Kanit, "Noto Sans Thai", Thonburi, sans-serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  x.shadowColor = c;
  x.shadowBlur = px * 0.22;
  x.strokeStyle = c;
  x.lineWidth = px * 0.13;
  x.strokeText(t, 0, 0);
  x.shadowBlur = px * 0.1;
  x.fillStyle = o.f || '#fff6e8';
  x.fillText(t, 0, 0);
  x.restore();
};
const tubeBox = (x, W, H, c, m) => {
  x.save();
  x.strokeStyle = c;
  x.lineWidth = m * 0.32;
  x.shadowColor = c;
  x.shadowBlur = m * 0.7;
  x.beginPath();
  x.roundRect(m, m, W - m * 2, H - m * 2, m * 1.6);
  x.stroke();
  x.stroke();
  x.restore();
};
const NEON = {
  n_noodle(x, W, H) {
    tubeBox(x, W, H, '#ff9a2e', W * 0.07);
    TH(x, 'ก๋วย', W * 0.36, W / 2, H * 0.16, '#ff5a1f');
    TH(x, 'เตี๋ยว', W * 0.36, W / 2, H * 0.34, '#ff5a1f');
    x.lineCap = 'round';
    x.strokeStyle = '#ffd98a';
    x.lineWidth = W * 0.045;
    x.shadowColor = '#ff9a2e';
    x.shadowBlur = 24;
    x.beginPath();
    x.arc(W * BOWL[0], H * BOWL[1], W * BOWL[2], 0.08, Math.PI - 0.08);
    x.closePath();
    x.stroke();
    for (let i = 0; i < 3; i++) {
      x.beginPath();
      for (let k = 0; k <= 12; k++)
        x.lineTo(W * (0.36 + i * 0.14) + Math.sin(k * 0.9) * W * 0.035, H * 0.575 - k * H * 0.009);
      x.stroke();
    }
    x.strokeStyle = '#ff5a6e';
    x.beginPath();
    for (const [a, b, c, d] of STICKS) {
      x.moveTo(W * a, H * b);
      x.lineTo(W * c, H * d);
    }
    x.stroke();
    TH(x, 'อร่อย', W * 0.27, W / 2, H * 0.86, '#ffc23a');
  },
  n_hotel(x, W, H) {
    tubeBox(x, W, H, '#ff3d9a', W * 0.07);
    TH(x, 'โรง', W * 0.4, W / 2, H * 0.12, '#ff3d9a');
    TH(x, 'แรม', W * 0.4, W / 2, H * 0.245, '#ff3d9a');
    [...'HOTEL'].forEach((c, i) => {
      x.save();
      x.font = `${W * 0.5}px "Dela Gothic One"`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.shadowColor = '#43e0ff';
      x.shadowBlur = 34;
      x.strokeStyle = '#43e0ff';
      x.lineWidth = W * 0.05;
      x.strokeText(c, W / 2, H * (0.4 + i * 0.122));
      x.fillStyle = '#eafcff';
      x.fillText(c, W / 2, H * (0.4 + i * 0.122));
      x.restore();
    });
  },
  n_padthai(x, W, H) {
    TH(x, 'ผัดไทย', H * 0.62, W * 0.3, H * 0.52, '#ffb020');
    TH(x, 'อร่อยมาก', H * 0.42, W * 0.76, H * 0.54, '#ff4a3a');
  },
  n_karaoke(x, W, H) {
    TH(x, 'คาราโอเกะ', H * 0.56, W * 0.42, H * 0.52, '#ff3d9a');
    TH(x, '♪', H * 0.7, W * 0.88, H * 0.5, '#43e0ff');
  },
  n_24(x, W, H) {
    TH(x, 'เปิด', H * 0.32, W * 0.2, H * 0.55, '#38e08a');
    TH(x, '24 ชม.', H * 0.5, W * 0.62, H * 0.52, '#ff8a2e');
  },
  n_ball(x, W, H) {
    TH(x, 'เด้งดึ๋ง', H * 0.74, W * 0.36, H * 0.52, '#ff5dc8');
    for (let i = 0; i < 3; i++) {
      const X = W * BOUNCES[i][0],
        Y = H * BOUNCES[i][1],
        c = ['#43e0ff', '#ffd23f', '#ff5d6e'][i];
      x.save();
      x.shadowColor = c;
      x.shadowBlur = 26;
      x.strokeStyle = c;
      x.lineWidth = H * 0.07;
      x.beginPath();
      x.arc(X, Y, H * 0.15, 0, TAU);
      x.stroke();
      x.restore();
    }
  },
};
/* Valparaíso: the paintings by the mirador, the sea steps and the cable car */
const sign = (x, W, H, text, back, ink, line) => {
  x.fillStyle = back;
  x.fillRect(0, 0, W, H);
  if (line) {
    x.strokeStyle = line;
    x.lineWidth = H * 0.06;
    x.strokeRect(H * 0.09, H * 0.09, W - H * 0.18, H * 0.82);
  }
  x.fillStyle = ink;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  let px = H * 0.62;
  x.font = `${px}px "Dela Gothic One", sans-serif`;
  px *= Math.min(1, (W * 0.88) / x.measureText(text).width);
  x.font = `${px}px "Dela Gothic One", sans-serif`;
  x.fillText(text, W / 2, H * 0.54);
};
const blob = (x, c, X, Y, rx, ry = rx) => {
  x.fillStyle = c;
  x.beginPath();
  x.ellipse(X, Y, rx, ry, 0, 0, TAU);
  x.fill();
};
const wear = (x, W, H, seed, n = 260) => {
  x.save();
  x.globalCompositeOperation = 'destination-out';
  const q = rng(seed);
  for (let i = 0; i < n; i++) {
    x.globalAlpha = q() * 0.6;
    x.beginPath();
    x.ellipse(q() * W, q() * H, 2 + q() ** 6 * 34, 1 + q() ** 6 * 20, q() * 3, 0, TAU);
    x.fill();
  }
  x.restore();
};
Object.assign(ART, {
  v_empanadas: (x, W, H) => sign(x, W, H, 'EMPANADAS ROSA', '#f4e9d0', '#c5342f', '#2a9d8f'),
  v_caleta: (x, W, H) => sign(x, W, H, 'CALETA EL REBOTE', '#f4e9d0', '#1f4f73'),
  v_tunel: (x, W, H) => sign(x, W, H, 'TÚNEL DEL GATO', '#234a5e', '#f4e9d0', '#f2b134'),
  v_pan: (x, W, H) => sign(x, W, H, 'PANADERÍA', '#f2b134', '#7a2b1f'),
  v_lavanderia: (x, W, H) => sign(x, W, H, 'LAVANDERÍA EL CALCETÍN', '#f4e9d0', '#355c7d', '#7fc3c8'),
  v_ascensor: (x, W, H) => sign(x, W, H, 'ASCENSOR REBOTE', '#1f4f73', '#f4e9d0', '#f2b134'),
  /** a hummingbird on the side of the mural house, drinking from a flower that is a ball */
  v_colibri(x, W, H) {
    const wing = (c, a, l, w) => {
      x.save();
      x.translate(W * 0.52, H * 0.46);
      x.rotate(a);
      for (let i = 0; i < 6; i++) {
        x.fillStyle = c[i % c.length];
        x.beginPath();
        x.ellipse(l * (0.52 - i * 0.055), w * i * 0.34, l * (0.5 - i * 0.05), w * 0.34, 0.1 * i, 0, TAU);
        x.fill();
      }
      x.restore();
    };
    blob(x, '#f2b134', W * 0.6, H * 0.4, W * 0.36);
    blob(x, '#f7cf6b', W * 0.6, H * 0.4, W * 0.29);
    for (let i = 0; i < 7; i++)
      blob(x, i % 2 ? '#2a9d8f' : '#5fa392', W * (0.06 + i * 0.03), H * (0.95 - i * 0.05), W * 0.1, H * 0.035);
    wing(['#355c7d', '#2a6f97', '#7fc3c8'], -1.05, W * 0.44, H * 0.1);
    x.fillStyle = '#2a9d8f';
    x.beginPath();
    x.moveTo(W * 0.4, H * 0.36);
    x.quadraticCurveTo(W * 0.62, H * 0.42, W * 0.72, H * 0.68);
    x.lineTo(W * 0.93, H * 0.9);
    x.lineTo(W * 0.74, H * 0.85);
    x.lineTo(W * 0.7, H * 0.95);
    x.quadraticCurveTo(W * 0.42, H * 0.76, W * 0.35, H * 0.46);
    x.fill();
    wing(['#e07a9a', '#e4572e', '#f2b134'], -0.5, W * 0.42, H * 0.09);
    blob(x, '#e4572e', W * 0.41, H * 0.47, W * 0.085, H * 0.09);
    blob(x, '#2a9d8f', W * 0.35, H * 0.36, W * 0.1);
    x.strokeStyle = '#1c2b36';
    x.lineWidth = W * 0.018;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(W * 0.26, H * 0.37);
    x.quadraticCurveTo(W * 0.17, H * 0.38, W * 0.11, H * 0.44);
    x.stroke();
    blob(x, '#ffffff', W * 0.33, H * 0.345, W * 0.026);
    blob(x, '#1c1b2e', W * 0.325, H * 0.347, W * 0.016);
    blob(x, '#e4572e', W * 0.09, H * 0.5, W * 0.075);
    blob(x, '#f4e9d0', W * 0.07, H * 0.48, W * 0.02);
    wear(x, W, H, 12, 320);
  },
  /** the whale in the back lane. It balances a ball on its spout. Its eye comes from parts.js */
  v_ballena(x, W, H) {
    x.fillStyle = '#7fc3c8';
    x.fillRect(0, 0, W, H);
    for (let r = 0; r < 5; r++) {
      x.fillStyle = ['#a8dadb', '#5fb0bd', '#3d93a8', '#2a7590', '#1f5c78'][r];
      x.beginPath();
      x.moveTo(0, H);
      for (let i = 0; i <= 40; i++)
        x.lineTo((i / 40) * W, H * (0.3 + r * 0.155) + Math.sin(i * 0.75 + r * 1.9) * H * 0.028);
      x.lineTo(W, H);
      x.fill();
    }
    x.fillStyle = '#23415f';
    x.beginPath();
    x.moveTo(W * 0.1, H * 0.66);
    x.bezierCurveTo(W * 0.08, H * 0.28, W * 0.42, H * 0.26, W * 0.62, H * 0.44);
    x.bezierCurveTo(W * 0.74, H * 0.54, W * 0.82, H * 0.5, W * 0.85, H * 0.34);
    x.bezierCurveTo(W * 0.78, H * 0.3, W * 0.76, H * 0.2, W * 0.79, H * 0.13);
    x.bezierCurveTo(W * 0.84, H * 0.16, W * 0.87, H * 0.2, W * 0.885, H * 0.27);
    x.bezierCurveTo(W * 0.91, H * 0.2, W * 0.95, H * 0.17, W * 0.985, H * 0.16);
    x.bezierCurveTo(W * 0.98, H * 0.27, W * 0.94, H * 0.34, W * 0.91, H * 0.37);
    x.bezierCurveTo(W * 0.9, H * 0.72, W * 0.68, H * 0.86, W * 0.4, H * 0.86);
    x.bezierCurveTo(W * 0.2, H * 0.86, W * 0.11, H * 0.8, W * 0.1, H * 0.66);
    x.fill();
    x.fillStyle = '#f4e9d0';
    x.beginPath();
    x.moveTo(W * 0.105, H * 0.67);
    x.bezierCurveTo(W * 0.25, H * 0.74, W * 0.38, H * 0.68, W * 0.5, H * 0.72);
    x.bezierCurveTo(W * 0.56, H * 0.78, W * 0.5, H * 0.86, W * 0.4, H * 0.86);
    x.bezierCurveTo(W * 0.2, H * 0.86, W * 0.12, H * 0.8, W * 0.105, H * 0.67);
    x.fill();
    x.strokeStyle = '#c9b99a';
    x.lineWidth = H * 0.008;
    for (let i = 0; i < 5; i++) {
      x.beginPath();
      x.moveTo(W * (0.15 + i * 0.015), H * (0.72 + i * 0.026));
      x.quadraticCurveTo(W * 0.32, H * (0.755 + i * 0.022), W * 0.47, H * (0.745 + i * 0.022));
      x.stroke();
    }
    x.strokeStyle = '#eaf6f4';
    x.lineWidth = H * 0.022;
    x.lineCap = 'round';
    for (const q of [-1, 1]) {
      x.beginPath();
      x.moveTo(W * 0.31, H * 0.34);
      x.quadraticCurveTo(W * 0.31, H * 0.17, W * (0.31 + q * 0.05), H * 0.2);
      x.stroke();
    }
    blob(x, '#e4572e', W * 0.31, H * 0.12, W * 0.036);
    blob(x, '#ffb199', W * 0.3, H * 0.1, W * 0.01);
    const [a, b, r] = WHALE;
    blob(x, '#fff6e0', W * a, H * b, W * r);
    blob(x, '#1c1b2e', W * (a - 0.006), H * b, W * r * 0.6);
    blob(x, '#ffffff', W * (a - 0.013), H * b - W * 0.009, W * r * 0.2);
    wear(x, W, H, 33, 420);
  },
  /** what the fish shop has today */
  v_pescado(x, W, H) {
    x.fillStyle = '#1f4f73';
    x.fillRect(0, 0, W, H);
    x.strokeStyle = '#f4e9d0';
    x.lineWidth = W * 0.035;
    x.strokeRect(W * 0.05, W * 0.05, W * 0.9, H - W * 0.1);
    x.textAlign = 'center';
    x.fillStyle = '#f2b134';
    x.font = `${W * 0.15}px "Dela Gothic One", sans-serif`;
    x.fillText('PESCADO', W / 2, H * 0.17);
    x.fillStyle = '#f4e9d0';
    x.font = `${W * 0.085}px "Dela Gothic One", sans-serif`;
    ['fresco', 'muy fresco', 'todavía vivo'].forEach((q, i) => x.fillText(q, W / 2, H * (0.76 + i * 0.075)));
    x.fillStyle = '#ff8a4c';
    x.beginPath();
    x.moveTo(W * 0.66, H * 0.42);
    x.lineTo(W * 0.88, H * 0.3);
    x.lineTo(W * 0.88, H * 0.54);
    x.fill();
    blob(x, '#ff8a4c', W * 0.43, H * 0.42, W * 0.29, H * 0.13);
    blob(x, '#fff6e0', W * 0.27, H * 0.39, W * 0.05);
    blob(x, '#1c1b2e', W * 0.265, H * 0.392, W * 0.026);
    wear(x, W, H, 17, 160);
  },
  /** a crab on the red container, with a ball in each claw */
  v_cangrejo(x, W, H) {
    x.lineCap = 'round';
    x.strokeStyle = '#f2b134';
    x.lineWidth = H * 0.05;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        x.beginPath();
        x.moveTo(W * (0.5 + s * 0.13), H * (0.62 + i * 0.05));
        x.lineTo(W * (0.5 + s * (0.26 - i * 0.02)), H * (0.6 + i * 0.1));
        x.lineTo(W * (0.5 + s * (0.31 - i * 0.03)), H * (0.76 + i * 0.09));
        x.stroke();
      }
      x.beginPath();
      x.moveTo(W * (0.5 + s * 0.13), H * 0.52);
      x.quadraticCurveTo(W * (0.5 + s * 0.27), H * 0.5, W * (0.5 + s * 0.28), H * 0.36);
      x.stroke();
      x.fillStyle = '#f2b134';
      x.beginPath();
      x.arc(W * (0.5 + s * 0.29), H * 0.25, H * 0.17, -Math.PI / 2 + 0.55, Math.PI * 1.5 - 0.55);
      x.lineTo(W * (0.5 + s * 0.29), H * 0.27);
      x.fill();
      blob(x, s < 0 ? '#7fc3c8' : '#f4e9d0', W * (0.5 + s * 0.29), H * 0.1, H * 0.075);
    }
    blob(x, '#f2b134', W * 0.5, H * 0.6, W * 0.16, H * 0.22);
    blob(x, '#ffd36a', W * 0.5, H * 0.56, W * 0.12, H * 0.12);
    for (const s of [-1, 1]) {
      x.lineWidth = H * 0.025;
      x.beginPath();
      x.moveTo(W * (0.5 + s * 0.04), H * 0.45);
      x.lineTo(W * (0.5 + s * 0.045), H * 0.33);
      x.stroke();
      blob(x, '#f4e9d0', W * (0.5 + s * 0.045), H * 0.3, H * 0.06);
      blob(x, '#1c1b2e', W * (0.5 + s * 0.043), H * 0.305, H * 0.032);
    }
    x.strokeStyle = '#7a2b1f';
    x.lineWidth = H * 0.02;
    x.beginPath();
    x.arc(W * 0.5, H * 0.6, W * 0.04, 0.3, Math.PI - 0.3);
    x.stroke();
    wear(x, W, H, 41, 380);
  },
  v_relojes: (x, W, H) => sign(x, W, H, 'SE ARREGLAN PELOTAS', '#f4e9d0', '#1f4f73', '#e4572e'),
  /** what the snack stand sells */
  v_menu(x, W, H) {
    x.fillStyle = '#22332f';
    x.fillRect(0, 0, W, H);
    x.strokeStyle = '#c98f52';
    x.lineWidth = W * 0.05;
    x.strokeRect(0, 0, W, H);
    x.fillStyle = '#f2b134';
    x.textAlign = 'center';
    x.font = `${W * 0.15}px "Dela Gothic One", sans-serif`;
    x.fillText('HOY', W / 2, H * 0.13);
    x.font = `${W * 0.078}px "Dela Gothic One", sans-serif`;
    ['pino', 'queso', 'marisco', 'pelota (no)'].forEach((t, i) => {
      x.fillStyle = i === 3 ? '#e07a9a' : '#f4e9d0';
      x.textAlign = 'left';
      x.fillText(t, W * 0.11, H * (0.24 + i * 0.075));
      x.textAlign = 'right';
      x.fillText(i === 3 ? '—' : ['25', '25', '50'][i], W * 0.89, H * (0.24 + i * 0.075));
    });
    x.fillStyle = '#e9a850';
    x.beginPath();
    x.arc(W * 0.5, H * 0.8, W * 0.31, Math.PI, 0);
    x.closePath();
    x.fill();
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      blob(x, '#d18a34', W * 0.5 + Math.cos(a) * W * 0.31, H * 0.8 + Math.sin(a) * W * 0.31, W * 0.045);
    }
    for (const s of [-1, 1]) blob(x, '#4a2a18', W * (0.5 + s * 0.09), H * 0.75, W * 0.022);
    x.strokeStyle = '#4a2a18';
    x.lineWidth = W * 0.015;
    x.beginPath();
    x.arc(W * 0.5, H * 0.76, W * 0.05, 0.3, Math.PI - 0.3);
    x.stroke();
  },
  /** a kite by the chapel stairs */
  v_volantin(x, W, H) {
    x.save();
    x.translate(W / 2, H * 0.42);
    for (const [a, b, c] of [
      [0, -1, '#e4572e'],
      [1, 0, '#f4e9d0'],
      [0, 1, '#355c7d'],
      [-1, 0, '#f2b134'],
    ]) {
      x.fillStyle = c;
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo((a - b) * W * 0.2, (b + a) * W * 0.2);
      x.lineTo((a + b) * W * 0.2, (b - a) * W * 0.2);
      x.fill();
    }
    x.strokeStyle = '#f4e9d0';
    x.lineWidth = W * 0.012;
    x.beginPath();
    x.moveTo(0, W * 0.2);
    for (let i = 0; i < 20; i++) x.lineTo(Math.sin(i * 0.8) * W * 0.05, W * (0.2 + i * 0.018));
    x.stroke();
    x.restore();
    wear(x, W, H, 8, 60);
  },
  /** the fish on the landing. Its eye comes from parts.js */
  v_pez(x, W, H) {
    x.fillStyle = '#1f6f86';
    x.fillRect(0, 0, W, H);
    x.lineWidth = W * 0.022;
    x.strokeStyle = '#7fc3c8';
    for (let r = 0; r < 14; r++)
      for (let i = -1; i < 7; i++) {
        x.beginPath();
        x.arc(W * (i * 0.2 + (r % 2) * 0.1), H * (r * 0.08 + 0.02), W * 0.095, 0, Math.PI);
        x.stroke();
      }
    x.save();
    x.translate(W * 0.5, H * 0.5);
    x.rotate(-0.12);
    x.fillStyle = '#e4572e';
    x.beginPath();
    x.moveTo(W * 0.24, 0);
    x.lineTo(W * 0.47, -W * 0.26);
    x.quadraticCurveTo(W * 0.38, 0, W * 0.47, W * 0.26);
    x.fill();
    x.beginPath();
    x.moveTo(-W * 0.12, -W * 0.2);
    x.quadraticCurveTo(W * 0.1, -W * 0.46, W * 0.2, -W * 0.1);
    x.fill();
    blob(x, '#ff8a4c', -W * 0.06, 0, W * 0.38, W * 0.25);
    x.lineWidth = W * 0.045;
    x.strokeStyle = '#f4e9d0';
    for (const k of [0.02, 0.14]) {
      x.beginPath();
      x.arc(W * (k - 0.22), 0, W * 0.24, -0.72, 0.72);
      x.stroke();
    }
    x.strokeStyle = '#8c2f28';
    x.lineWidth = W * 0.022;
    x.beginPath();
    x.arc(-W * 0.4, W * 0.02, W * 0.09, -0.2, 1.1);
    x.stroke();
    x.restore();
    const [a, b, r] = PEZ;
    blob(x, '#fff6e0', W * a, H * b, W * r);
    blob(x, '#1c1b2e', W * (a - 0.018), H * b, W * r * 0.56);
    blob(x, '#ffffff', W * (a - 0.035), H * b - W * 0.022, W * r * 0.2);
    for (const [u, v, q] of [
      [0.16, 0.2, 0.045],
      [0.23, 0.11, 0.03],
      [0.11, 0.07, 0.05],
    ])
      blob(x, '#bfe9ee', W * u, H * v, W * q);
    x.fillStyle = '#f4e9d0';
    x.textAlign = 'center';
    x.font = `${W * 0.092}px "Dela Gothic One", sans-serif`;
    x.fillText('no me la botes', W * 0.5, H * 0.91);
    wear(x, W, H, 11, 160);
  },
  /** an octopus who has all the balls, across from the square */
  v_pulpo(x, W, H) {
    x.fillStyle = '#ffd9a0';
    x.fillRect(0, 0, W, H);
    blob(x, '#f59a5c', W * 0.5, H * 0.52, H * 0.52);
    blob(x, '#f27a4e', W * 0.5, H * 0.52, H * 0.4);
    x.fillStyle = '#2a9d8f';
    x.beginPath();
    x.moveTo(0, H);
    for (let i = 0; i <= 40; i++) x.lineTo((W * i) / 40, H * (0.86 + 0.03 * Math.sin(i * 0.9)));
    x.lineTo(W, H);
    x.fill();
    const balls = ['#e4572e', '#f2b134', '#7fc3c8', '#e07a9a', '#5fa392', '#355c7d', '#ffd23f', '#ef3e5b'];
    x.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const s = i < 4 ? -1 : 1,
        k = i % 4,
        X = W * (0.5 + s * (0.17 + k * 0.095)),
        Y = H * [0.8, 0.62, 0.4, 0.17][k];
      x.strokeStyle = '#5b3f8c';
      for (let j = 0; j < 26; j++) {
        const t = j / 26,
          n = (j + 1) / 26,
          at = (u) => [
            W * 0.5 + s * H * 0.12 + (X - W * 0.5 - s * H * 0.12) * u,
            H * 0.6 + (Y - H * 0.6) * u + Math.sin(u * Math.PI) * H * (0.2 - k * 0.02),
          ];
        x.lineWidth = H * (0.1 - 0.065 * t);
        x.beginPath();
        x.moveTo(...at(t));
        x.lineTo(...at(n));
        x.stroke();
      }
      blob(x, balls[i], X, Y - H * 0.075, H * 0.066);
      blob(x, 'rgba(255,255,255,.8)', X - H * 0.02, Y - H * 0.1, H * 0.016);
    }
    blob(x, '#6b4aa3', W * 0.5, H * 0.4, H * 0.23, H * 0.28);
    for (const s of [-1, 1]) {
      blob(x, '#fff6e0', W * 0.5 + s * H * 0.085, H * 0.45, H * 0.06);
      blob(x, '#1c1b2e', W * 0.5 + s * H * 0.075, H * 0.44, H * 0.03);
      blob(x, '#f59ab5', W * 0.5 + s * H * 0.14, H * 0.54, H * 0.03, H * 0.018);
    }
    x.strokeStyle = '#1c1b2e';
    x.lineWidth = H * 0.012;
    x.beginPath();
    x.arc(W * 0.5, H * 0.52, H * 0.045, 0.2, Math.PI - 0.2);
    x.stroke();
    wear(x, W, H, 5);
  },
});
Object.assign(ART, soiPaint);
Object.assign(NEON, soiSigns({ TH, tubeBox }));
/* Bangkok, on the blank end wall of the noodle shop: the giant catfish of the canal, going for a ball. Its eye, mouth and whiskers are in parts.js */
ART.catfish = (x, W, H) => {
  const r = rng(12),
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
  x.fillStyle = '#0f6b7a';
  x.fillRect(0, 0, W, H);
  ['#148a94', '#1ba6a6', '#4cc4b4'].forEach((c, i) =>
    P(c, 0, () => {
      x.moveTo(0, H * (0.3 - i * 0.1));
      for (let k = 0; k <= 40; k++) x.lineTo((W * k) / 40, H * (0.3 - i * 0.1 + Math.sin(k * 0.55 + i) * 0.022));
      x.lineTo(W, 0);
      x.lineTo(0, 0);
    }),
  );
  /* Thai waves along the bottom */
  for (let q = 0; q < 3; q++)
    for (let i = -1; i < 11; i++)
      for (let k = 3; k > 0; k--)
        P(['#f6ead0', '#1ba6a6', '#0b4a5c'][k - 1], 0, () =>
          x.arc(W * (i * 0.1 + (q % 2) * 0.05), H * (0.86 + q * 0.09), W * 0.02 * k, Math.PI, TAU),
        );
  const body = () => {
    x.moveTo(W * 0.03, H * 0.3);
    x.quadraticCurveTo(W * 0.1, H * 0.52, W * 0.05, H * 0.8);
    x.quadraticCurveTo(W * 0.17, H * 0.7, W * 0.24, H * 0.62);
    x.bezierCurveTo(W * 0.4, H * 0.86, W * 0.62, H * 0.86, W * 0.78, H * 0.7);
    x.quadraticCurveTo(W * 0.7, H * 0.6, W * 0.8, H * 0.4);
    x.bezierCurveTo(W * 0.66, H * 0.16, W * 0.4, H * 0.24, W * 0.24, H * 0.52);
    x.quadraticCurveTo(W * 0.14, H * 0.44, W * 0.03, H * 0.3);
  };
  P('#f6ead0', 0.028, body);
  P('#f2a33a', 0, body);
  x.save();
  x.beginPath();
  body();
  x.clip();
  P('#f6d98a', 0, () => x.ellipse(W * 0.56, H * 0.84, W * 0.34, H * 0.17, 0, 0, TAU));
  for (let i = 0; i < 46; i++)
    P('#c4543a', 0, () => {
      const a = 0.12 + r() * 0.5;
      x.ellipse(W * a, H * (0.3 + r() * 0.32), W * (0.008 + r() * 0.016), H * 0.018, r() * 3, 0, TAU);
    });
  x.restore();
  P('#1b2440', 0.009, body);
  for (const [a, b, c, d, e, f] of [
    [0.42, 0.25, 0.46, 0.06, 0.6, 0.24],
    [0.46, 0.74, 0.42, 0.95, 0.58, 0.77],
  ]) {
    const fin = () => {
      x.moveTo(W * a, H * b);
      x.quadraticCurveTo(W * c, H * d, W * e, H * f);
    };
    P('#d1473c', 0, fin);
    P('#1b2440', 0.008, fin);
  }
  const oval = ([a, b, rx, ry], c, w) => P(c, w, () => x.ellipse(W * a, H * b, W * rx, W * ry, 0, 0, TAU));
  oval(FISH.mouth, '#8c1f3a');
  oval(FISH.mouth, '#1b2440', 0.012);
  P('#f59ab5', 0, () =>
    x.ellipse(W * (FISH.mouth[0] - 0.012), H * (FISH.mouth[1] + 0.07), W * 0.035, W * 0.026, 0, 0, TAU),
  );
  oval(FISH.eye, '#fffbe8');
  oval(FISH.eye, '#1b2440', 0.008);
  oval([FISH.eye[0] + 0.012, FISH.eye[1] - 0.01, 0.022, 0.022], '#1b2440');
  oval([FISH.eye[0] + 0.02, FISH.eye[1] - 0.026, 0.007, 0.007], '#fff');
  for (const [a, b, c, d] of FISH.whiskers) {
    P('#1b2440', 0.022, () => {
      x.moveTo(W * a, H * b);
      x.lineTo(W * c, H * d);
    });
    P('#f6ead0', 0.011, () => {
      x.moveTo(W * a, H * b);
      x.lineTo(W * c, H * d);
    });
  }
  TH(x, 'หม่ำ!', H * 0.13, W * 0.2, H * 0.14, '#1b2440', { f: '#ffd23f' });
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 380; i++) {
    x.globalAlpha = r() * 0.6;
    x.beginPath();
    x.ellipse(r() * W, r() * H, 2 + r() ** 6 * 40, 1 + r() ** 6 * 26, r() * 3, 0, TAU);
    x.fill();
  }
  x.globalAlpha = 1;
  x.globalCompositeOperation = 'source-over';
};
ART.deng = (x, W, H) => {
  x.save();
  x.translate(W / 2, H / 2);
  x.rotate(-0.05);
  x.font = `900 ${H * 0.66}px Kanit, Thonburi, sans-serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  {
    const k = Math.min(1, (W * 0.8) / x.measureText('เด้ง! เด้ง!').width);
    x.scale(k, k);
  }
  for (const [c, w, dx, dy] of [
    ['#f7f3ea', 0.24, 0, 0],
    ['#1c1b2e', 0.155, 6, 8],
  ]) {
    x.strokeStyle = c;
    x.lineWidth = H * w;
    x.strokeText('เด้ง! เด้ง!', dx, dy);
  }
  const g = x.createLinearGradient(0, -H * 0.4, 0, H * 0.4);
  g.addColorStop(0, '#ffe45c');
  g.addColorStop(0.5, '#ff6db0');
  g.addColorStop(1, '#6a4dff');
  x.fillStyle = g;
  x.fillText('เด้ง! เด้ง!', 0, 0);
  x.restore();
  const r = rng(4);
  x.fillStyle = '#1c1b2e';
  for (let i = 0; i < 7; i++) x.fillRect(W * (0.12 + r() * 0.76), H * 0.74, 5, H * (0.05 + r() * 0.18));
};
function neon(name, w, h) {
  const c = document.createElement('canvas');
  [c.width, c.height] = neonSize(w, h);
  const x = c.getContext('2d');
  NEON[name](x, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({
      map: t,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  m.material.color.setScalar(4.2);
  return m;
}
/* Perugia: painted walls and signs. All the names are made up */
const faded = (x, W, H, text, ink, seed) => {
  let px = H * 0.7;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = `${px}px "Dela Gothic One", sans-serif`;
  px *= Math.min(1, (W * 0.92) / x.measureText(text).width);
  x.font = `${px}px "Dela Gothic One", sans-serif`;
  x.fillStyle = ink;
  x.fillText(text, W / 2, H * 0.55);
  wear(x, W, H, seed, 420);
};
Object.assign(ART, {
  p_bar(x, W, H) {
    sign(x, W, H, 'BAR RIMBALZO', '#b3362c', '#fbeed3', '#fbeed3');
  },
  p_caffe: (x, W, H) => faded(x, W, H, 'CAFFÈ BOING', '#8c4a35', 5),
  p_bottega(x, W, H) {
    x.fillStyle = '#f8d79e';
    x.fillRect(0, 0, W, H);
    faded(x, W, H, 'BOTTEGA TONDA', '#4f6a5c', 9);
  },
  p_cantina(x, W, H) {
    x.fillStyle = '#f8d79e';
    x.fillRect(0, 0, W, H);
    faded(x, W, H, 'CANTINA', '#7c3a32', 3);
  },
  p_scala: (x, W, H) => sign(x, W, H, 'SCALA MOBILE ↓', '#2f5f86', '#ffffff'),
  /** a marble street name */
  p_via(x, W, H) {
    x.fillStyle = '#f6e8cf';
    x.fillRect(0, 0, W, H);
    x.strokeStyle = '#6b6258';
    x.lineWidth = H * 0.03;
    x.strokeRect(H * 0.07, H * 0.07, W - H * 0.14, H * 0.86);
    x.fillStyle = '#3b3630';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `${H * 0.2}px Georgia, serif`;
    x.fillText('VICOLO', W / 2, H * 0.34);
    x.font = `${H * 0.23}px Georgia, serif`;
    x.fillText('DELLA PALLA', W / 2, H * 0.64);
  },
  /** a sundial seen through the big arch. Its pointer throws a ball. "I fall, but I come back" */
  p_meridiana(x, W, H) {
    const R = W * 0.44,
      X = W / 2,
      Y = H * 0.38;
    x.save();
    x.beginPath();
    x.roundRect(W * 0.03, H * 0.03, W * 0.94, H * 0.94, W * 0.03);
    x.fillStyle = '#fbdfa8';
    x.fill();
    x.lineWidth = W * 0.012;
    x.strokeStyle = '#9c5a3c';
    x.stroke();
    x.beginPath();
    x.roundRect(W * 0.055, H * 0.055, W * 0.89, H * 0.89, W * 0.02);
    x.stroke();
    x.beginPath();
    x.arc(X, Y, R, 0, Math.PI);
    x.closePath();
    x.fillStyle = '#e8c98c';
    x.fill();
    x.lineWidth = W * 0.008;
    x.stroke();
    x.beginPath();
    x.arc(X, Y, R * 0.78, 0, Math.PI);
    x.stroke();
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    ['VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'I', 'II', 'III', 'IV', 'V', 'VI'].forEach((t, i) => {
      const a = Math.PI - (i / 12) * Math.PI;
      x.strokeStyle = '#9c5a3c';
      x.beginPath();
      x.moveTo(X + Math.cos(a) * R * 0.2, Y + Math.sin(a) * R * 0.2);
      x.lineTo(X + Math.cos(a) * R * 0.78, Y + Math.sin(a) * R * 0.78);
      x.stroke();
      if (i % 12 === 0) return;
      x.save();
      x.translate(X + Math.cos(a) * R * 0.89, Y + Math.sin(a) * R * 0.89);
      x.rotate(a - Math.PI / 2);
      x.fillStyle = '#6e3526';
      x.font = `${W * 0.045}px Georgia, serif`;
      x.fillText(t, 0, 0);
      x.restore();
    });
    /* half a sun above, and the ball on its way down */
    x.fillStyle = '#c8603c';
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI + (i / 12) * Math.PI,
        l = i % 2 ? 0.27 : 0.33;
      x.beginPath();
      x.moveTo(X + Math.cos(a - 0.09) * W * 0.17, Y + Math.sin(a - 0.09) * W * 0.17);
      x.lineTo(X + Math.cos(a) * W * l, Y + Math.sin(a) * W * l);
      x.lineTo(X + Math.cos(a + 0.09) * W * 0.17, Y + Math.sin(a + 0.09) * W * 0.17);
      x.fill();
    }
    x.beginPath();
    x.arc(X, Y, W * 0.16, Math.PI, 0);
    x.fillStyle = '#e0934c';
    x.fill();
    for (const s of [-1, 1]) blob(x, '#6e3526', X + s * W * 0.055, Y - W * 0.06, W * 0.013, W * 0.018);
    x.strokeStyle = '#6e3526';
    x.lineWidth = W * 0.008;
    x.beginPath();
    x.arc(X, Y - W * 0.045, W * 0.045, 0.3, Math.PI - 0.3);
    x.stroke();
    x.setLineDash([W * 0.016, W * 0.016]);
    x.beginPath();
    x.arc(X + W * 0.02, Y + W * 0.24, W * 0.2, -2.4, -0.2);
    x.stroke();
    x.setLineDash([]);
    blob(x, '#c8503c', X + W * 0.215, Y + W * 0.215, W * 0.045);
    blob(x, '#f4e3bd', X + W * 0.2, Y + W * 0.2, W * 0.012);
    x.fillStyle = '#6e3526';
    x.font = `${W * 0.062}px Georgia, serif`;
    x.fillText('CADO · MA · TORNO', X, H * 0.895);
    x.restore();
    wear(x, W, H, 21, 420);
  },
  /** two old frescoes in the loggia: a griffin's ball, and a saint of lost things */
  p_fresco(x, W, H) {
    x.fillStyle = '#8fa9b4';
    x.fillRect(0, 0, W, H);
    blob(x, '#e9c46f', W * 0.5, H * 0.36, W * 0.2);
    blob(x, '#e6bf9c', W * 0.5, H * 0.38, W * 0.115, W * 0.145);
    x.fillStyle = '#a4503f';
    x.beginPath();
    x.moveTo(W * 0.16, H);
    x.quadraticCurveTo(W * 0.22, H * 0.56, W * 0.5, H * 0.53);
    x.quadraticCurveTo(W * 0.78, H * 0.56, W * 0.84, H);
    x.fill();
    blob(x, '#5b3a2c', W * 0.5, H * 0.27, W * 0.115, W * 0.07);
    for (const s of [-1, 1]) blob(x, '#4a3024', W * (0.5 + s * 0.045), H * 0.385, W * 0.012, W * 0.009);
    x.strokeStyle = '#4a3024';
    x.lineWidth = W * 0.007;
    x.beginPath();
    x.arc(W * 0.5, H * 0.425, W * 0.03, 0.2, Math.PI - 0.2);
    x.stroke();
    blob(x, '#e6bf9c', W * 0.4, H * 0.77, W * 0.05);
    blob(x, '#e6bf9c', W * 0.6, H * 0.77, W * 0.05);
    ['#d9b04a', '#5f86a8', '#c86a4a', '#7f9a6a'].forEach((c, i) =>
      blob(x, c, W * (0.41 + (i % 3) * 0.09), H * (i === 3 ? 0.64 : 0.715), W * 0.045),
    );
    wear(x, W, H, 14, 520);
  },
  p_fresco2(x, W, H) {
    x.fillStyle = '#dcc79c';
    x.fillRect(0, 0, W, H);
    x.fillStyle = '#93a07a';
    for (let i = 0; i < 4; i++) {
      x.beginPath();
      x.ellipse(W * (0.1 + i * 0.28), H * 0.98, W * 0.26, H * (0.2 + (i % 2) * 0.1), 0, Math.PI, 0);
      x.fill();
    }
    ['#cf8a6c', '#e6cfa4', '#b9674e', '#e6cfa4', '#cf8a6c'].forEach((c, i) => {
      const X = W * (0.2 + i * 0.125),
        h = H * [0.24, 0.36, 0.5, 0.31, 0.22][i];
      x.fillStyle = c;
      x.fillRect(X, H * 0.8 - h, W * 0.11, h);
      x.fillStyle = '#6e4636';
      for (let k = 0; k < h / (H * 0.1) - 1; k++)
        x.fillRect(X + W * 0.04, H * 0.84 - h + k * H * 0.09, W * 0.025, H * 0.04);
    });
    blob(x, '#c8503c', W * 0.72, H * 0.24, W * 0.085);
    blob(x, '#f1d9a8', W * 0.7, H * 0.215, W * 0.02);
    wear(x, W, H, 31, 520);
  },
  /** a lost ball */
  p_cercasi(x, W, H) {
    x.fillStyle = '#f5f0e2';
    x.fillRect(0, 0, W, H);
    x.fillStyle = '#2b2622';
    x.textAlign = 'center';
    x.font = `${W * 0.15}px "Dela Gothic One", sans-serif`;
    x.fillText('CERCASI', W / 2, H * 0.16);
    blob(x, '#e07a9a', W / 2, H * 0.45, W * 0.25);
    blob(x, '#f7d6df', W * 0.42, H * 0.39, W * 0.05);
    x.fillStyle = '#2b2622';
    x.font = `${W * 0.085}px Georgia, serif`;
    x.fillText('Risponde al nome', W / 2, H * 0.74);
    x.fillText('di Ciambella', W / 2, H * 0.82);
    x.font = `${W * 0.065}px Georgia, serif`;
    x.fillText('(non risponde)', W / 2, H * 0.92);
  },
  /** the town is famous for chocolate. A big old advertisement, seen from the roofs */
  p_ciocco(x, W, H) {
    x.beginPath();
    x.roundRect(W * 0.01, H * 0.02, W * 0.98, H * 0.96, W * 0.02);
    x.fillStyle = '#f2ddb0';
    x.fill();
    x.lineWidth = W * 0.012;
    x.strokeStyle = '#7c3a32';
    x.stroke();
    for (let i = 0; i < 3; i++) {
      /* three chocolates in foil. The middle one is a ball, and has noticed you */
      const X = W * (0.24 + i * 0.26),
        Y = H * (0.36 - (i === 1 ? 0.05 : 0)),
        r = H * (i === 1 ? 0.21 : 0.17);
      blob(x, 'rgba(90,40,30,.25)', X + r * 0.1, Y + r * 1.05, r * 1.1, r * 0.2);
      blob(x, ['#4f7f9a', '#c5473c', '#d9a53a'][i], X, Y, r);
      x.strokeStyle = 'rgba(255,245,220,.65)';
      x.lineWidth = r * 0.07;
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * TAU + i;
        x.beginPath();
        x.moveTo(X + Math.cos(a) * r * 0.35, Y + Math.sin(a) * r * 0.35);
        x.lineTo(X + Math.cos(a + 0.35) * r * 0.9, Y + Math.sin(a + 0.35) * r * 0.9);
        x.stroke();
      }
      if (i === 1)
        for (const q of [-1, 1]) {
          blob(x, '#fff8ea', X + q * r * 0.33, Y - r * 0.12, r * 0.2, r * 0.25);
          blob(x, '#33211b', X + q * r * 0.33 + r * 0.06, Y - r * 0.06, r * 0.1, r * 0.13);
        }
    }
    x.save();
    x.translate(0, H * 0.56);
    faded(x, W, H * 0.3, 'CIOCCOLATO RIMBALZO', '#7c3a32', 21);
    x.restore();
    x.fillStyle = '#7c3a32';
    x.font = `italic ${H * 0.085}px Georgia, serif`;
    x.fillText('non cade mai lontano dalla bocca', W / 2, H * 0.89);
    wear(x, W, H, 12, 700);
  },
  p_trovati: (x, W, H) => sign(x, W, H, 'PALLE TROVATE', '#f4e9d0', '#5b4a3a', '#5b4a3a'),
  p_convento(x, W, H) {
    x.fillStyle = '#f6ecd8';
    x.fillRect(0, 0, W, H);
    x.strokeStyle = '#5f86a8';
    x.lineWidth = H * 0.05;
    x.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H * 0.84);
    x.fillStyle = '#33485c';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `${H * 0.17}px Georgia, serif`;
    x.fillText('SANTA PALLA', W / 2, H * 0.32);
    x.font = `italic ${H * 0.125}px Georgia, serif`;
    x.fillText('Silenzio, per favore.', W / 2, H * 0.55);
    x.fillText('I pomodori dormono.', W / 2, H * 0.74);
  },
  /** in the lane: a snail that has all the time in the world, with a ball for a house */
  p_muro(x, W, H) {
    const g = H * 0.84;
    x.beginPath();
    x.roundRect(0, 0, W, H, W * 0.03);
    x.fillStyle = '#bcd6cf';
    x.fill();
    x.save();
    x.clip();
    blob(x, '#f7e3a6', W * 0.8, H * 0.2, W * 0.1);
    x.fillStyle = '#d98d63';
    [0.02, 0.17, 0.3, 0.52, 0.68, 0.86].forEach((q, i) => {
      const h = H * [0.24, 0.34, 0.2, 0.28, 0.4, 0.22][i],
        w = W * 0.15,
        X = W * q;
      x.fillStyle = ['#e8b98c', '#d98f78', '#efd09a'][i % 3];
      x.fillRect(X, g - h, w, h);
      x.fillStyle = '#b8593f';
      x.beginPath();
      x.moveTo(X - w * 0.1, g - h);
      x.lineTo(X + w / 2, g - h - w * 0.32);
      x.lineTo(X + w * 1.1, g - h);
      x.fill();
      x.fillStyle = '#6d5a55';
      for (const k of [0.25, 0.6]) x.fillRect(X + w * k, g - h * 0.75, w * 0.16, w * 0.24);
    });
    x.fillStyle = '#7f9a6a';
    x.fillRect(0, g, W, H);
    /* body, shell, eyes on stalks */
    x.fillStyle = '#f4e3c4';
    x.beginPath();
    x.moveTo(W * 0.12, H * 0.92);
    x.quadraticCurveTo(W * 0.3, H * 0.76, W * 0.56, H * 0.8);
    x.quadraticCurveTo(W * 0.72, H * 0.8, W * 0.72, H * 0.6);
    x.quadraticCurveTo(W * 0.76, H * 0.5, W * 0.85, H * 0.54);
    x.quadraticCurveTo(W * 0.93, H * 0.6, W * 0.89, H * 0.74);
    x.quadraticCurveTo(W * 0.85, H * 0.92, W * 0.7, H * 0.93);
    x.closePath();
    x.fill();
    const X = W * 0.43,
      Y = H * 0.58,
      r = H * 0.29;
    blob(x, '#c8503c', X, Y, r);
    x.strokeStyle = '#f7e6cf';
    x.lineWidth = r * 0.15;
    x.lineCap = 'round';
    x.beginPath();
    for (let i = 0; i <= 70; i++) {
      const a = i * 0.19,
        q = r * (0.06 + (0.78 * i) / 70);
      x[i ? 'lineTo' : 'moveTo'](X + Math.cos(a) * q, Y + Math.sin(a) * q);
    }
    x.stroke();
    x.strokeStyle = '#f4e3c4';
    x.lineWidth = W * 0.016;
    for (const [a, b] of [
      [0.79, 0.36],
      [0.89, 0.38],
    ]) {
      x.beginPath();
      x.moveTo(W * (a + (a < 0.85 ? 0.02 : -0.02)), H * 0.58);
      x.lineTo(W * a, H * b);
      x.stroke();
      blob(x, '#fffaf0', W * a, H * b, W * 0.028);
      blob(x, '#33302a', W * a + W * 0.007, H * b, W * 0.013);
    }
    x.strokeStyle = '#8a4a3a';
    x.lineWidth = W * 0.008;
    x.beginPath();
    x.arc(W * 0.86, H * 0.66, W * 0.03, 0.2, 2.2);
    x.stroke();
    x.restore();
    x.fillStyle = '#4b5f56';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `${H * 0.075}px "Dela Gothic One", sans-serif`;
    x.fillText('PIANO PIANO', W * 0.3, H * 0.1);
    wear(x, W, H, 44, 420);
  },
  p_jazz(x, W, H) {
    x.fillStyle = '#234a5e';
    x.fillRect(0, 0, W, H);
    blob(x, '#f2b134', W * 0.5, H * 0.52, W * 0.36);
    x.strokeStyle = '#f4e9d0';
    x.lineWidth = W * 0.07;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(W * 0.38, H * 0.34);
    x.quadraticCurveTo(W * 0.52, H * 0.36, W * 0.5, H * 0.52);
    x.quadraticCurveTo(W * 0.48, H * 0.72, W * 0.64, H * 0.68);
    x.lineTo(W * 0.72, H * 0.54);
    x.stroke();
    for (const [a, b] of [
      [0.74, 0.44],
      [0.66, 0.34],
      [0.8, 0.32],
    ])
      blob(x, '#c5473c', W * a, H * b, W * 0.045);
    x.fillStyle = '#f4e9d0';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `${W * 0.17}px "Dela Gothic One", sans-serif`;
    x.fillText('BOING', W / 2, H * 0.09);
    x.fillText('JAZZ', W / 2, H * 0.2);
    x.font = `${W * 0.075}px Georgia, serif`;
    x.fillText('ogni sera, sulle scale', W / 2, H * 0.89);
  },
});
Object.assign(ART, MURALS);
function decal(name, w, h) {
  const c = document.createElement('canvas');
  c.width = Math.min(2048, Math.round(w * (name === 'judgment' ? 150 : /^(panel|drape)/.test(name) ? 200 : 340)));
  c.height = Math.round((c.width * h) / w);
  const x = c.getContext('2d');
  const m_ = name.match(/^(panel|drape|tapestry)(\d)$/);
  if (m_) FRESCO[m_[1]](x, c.width, c.height, +m_[2]);
  else if (FRESCO[name]) FRESCO[name](x, c.width, c.height);
  else ART[name](x, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const n = tex('data/tex/plaster_n.jpg').clone();
  n.repeat.set(w / 3.2, h / 3.2);
  tex('data/tex/plaster_n.jpg').ready.then(() => {
    n.image = tex('data/tex/plaster_n.jpg').image;
    n.needsUpdate = true;
  });
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({
      map: t,
      normalMap: n,
      transparent: true,
      roughness: 0.85,
      envMapIntensity: 0.75,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      depthWrite: false,
    }),
  );
}
const DAB = { time: 8, wall: 6 }; // seconds a mark stays, and how many on one wall
function smudge() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'),
    r = rng(21);
  // one flat dab of paint: a clean edge, not quite round
  const n = 14,
    at = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU,
        d = 50 + r() * 12;
      return [64 + Math.cos(a) * d, 64 + Math.sin(a) * d];
    });
  x.fillStyle = '#fff';
  x.beginPath();
  for (let i = 0; i <= n; i++) {
    const [p, q] = [at[i % n], at[(i + 1) % n]],
      m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    i ? x.quadraticCurveTo(p[0], p[1], m[0], m[1]) : x.moveTo(m[0], m[1]);
  }
  x.fill();
  return new THREE.CanvasTexture(c);
}
function chalkX() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d'),
    r = rng(8);
  x.strokeStyle = '#fff';
  x.lineWidth = 24;
  x.lineCap = 'round';
  x.beginPath();
  x.moveTo(50, 46);
  x.lineTo(210, 214);
  x.moveTo(206, 50);
  x.lineTo(44, 206);
  x.stroke();
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 2600; i++) {
    x.globalAlpha = r() * 0.9;
    x.fillRect(r() * 256, r() * 256, r() * 6, r() * 3);
  }
  return new THREE.CanvasTexture(c);
}
function chainTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.strokeStyle = '#fff';
  x.lineWidth = 11;
  for (const o of [-128, 0, 128]) {
    x.beginPath();
    x.moveTo(o, 0);
    x.lineTo(o + 128, 128);
    x.moveTo(o + 128, 0);
    x.lineTo(o, 128);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** two short notes from the 802. Its own small sound, so audio.js can stay as it is */
let horn;
function honk(dist) {
  if (!loudness() || dist > 45 || !navigator.userActivation?.hasBeenActive) return;
  horn ||= new AudioContext();
  const v = (0.16 * loudness()) / (1 + dist * 0.12),
    t0 = horn.currentTime + 0.02;
  for (const [at, len] of [
    [0, 0.12],
    [0.2, 0.34],
  ])
    for (const f of [349, 440]) {
      const o = horn.createOscillator(),
        e = horn.createGain(),
        lp = horn.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.value = f;
      lp.type = 'lowpass';
      lp.frequency.value = 1500;
      e.gain.setValueAtTime(0, t0 + at);
      e.gain.linearRampToValueAtTime(v, t0 + at + 0.02);
      e.gain.setValueAtTime(v, t0 + at + len);
      e.gain.linearRampToValueAtTime(0, t0 + at + len + 0.06);
      o.connect(lp).connect(e).connect(horn.destination);
      o.start(t0 + at);
      o.stop(t0 + at + len + 0.1);
    }
}

/** the window panes of a vehicle become real glass, so you can see who is inside */
const glaze = (v) => {
  const m = v.parts.glass;
  if (!m) return v;
  m.material = new THREE.MeshStandardMaterial({
    color: '#9fc0c8',
    transparent: true,
    opacity: 0.2,
    roughness: 0.05,
    metalness: 0.1,
    envMapIntensity: 1.6,
    depthWrite: false,
  });
  m.castShadow = m.receiveShadow = false;
  return v;
};
export class World {
  constructor(R, place, phys, props, save = null) {
    Object.assign(this, { R, place, phys, props, t: 0, marks: [], bells: [], neons: [], poses: {}, riders: [] });
    const g = (this.g = new THREE.Group());
    R.scene.add(g);
    for (const m of place.group.children)
      if (m.name === 'chain') {
        m.material.alphaMap = chainTex();
        m.material.needsUpdate = true;
        m.material.metalness = 0.7;
        m.material.roughness = 0.45;
      }
    for (const d of place.dyn) {
      if (d.kind === 'decal') {
        const m = decal(d.name, d.w, d.h),
          y = d.yaw || 0,
          n = V(Math.sin(y), 0, Math.cos(y)),
          r = V(Math.cos(y), 0, -Math.sin(y));
        m.position
          .set(...d.o)
          .addScaledVector(r, d.w / 2)
          .addScaledVector(n, 0.006 + (d.d || 0));
        m.position.y += d.h / 2;
        m.rotation.y = y;
        m.receiveShadow = true;
        g.add(m);
      }
      if (d.kind === 'neon') {
        const m = neon(d.name, d.w, d.h),
          y = d.yaw || 0,
          r = V(Math.cos(y), 0, -Math.sin(y)),
          n = V(Math.sin(y), 0, Math.cos(y));
        m.position
          .set(...d.o)
          .addScaledVector(r, d.w / 2)
          .addScaledVector(n, 0.012);
        m.position.y += d.h / 2;
        m.rotation.y = y;
        m.flick = d.name === 'n_hotel' ? 1 : d.name === 'n_ball' ? 2 : 0;
        g.add(m);
        this.neons.push(m);
        hangSign(phys, place, d);
      }
      if (d.kind === 'bell' && d.gong) {
        const b = new THREE.Group(),
          br = new THREE.MeshStandardMaterial({ color: '#b98a3a', roughness: 0.34, metalness: 0.9 }),
          disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.09, 44), br),
          boss = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 14), br);
        for (const q of [disc, boss]) {
          q.position.y = -0.92;
          q.castShadow = q.receiveShadow = true;
          b.add(q);
        }
        disc.rotation.z = Math.PI / 2;
        boss.position.x = -0.03;
        boss.scale.x = 0.7;
        b.position.set(...d.pos);
        b.a = 0;
        b.v = 0;
        b.axis = 'z';
        g.add(b);
        this.bells.push(b);
        phys.surf.bell = { label: 'the temple gong', mat: 'gong', call: true, risk: 3 };
        phys.surf['bell.boss'] = { label: 'the bullseye of the gong', call: true };
        const [x, y, z] = d.pos;
        for (const c of [
          wheel('bell', x, y - 0.92, z, 0.64, 0.045),
          { t: 'ball', s: 'bell', p: 'bell.boss', c: [x - 0.03, y - 0.92, z], h: [0.13, 0.13, 0.13], r: 0.13 },
        ]) {
          phys.add(c);
          place.col.push(c);
        }
      } else if (d.kind === 'bell') {
        const b = makeProp(props.bell, { rough: 0.28, metal: 0.85 });
        b.parts.body.position.set(0, 0, 0);
        b.position.set(...d.pos);
        b.scale.setScalar(1.35);
        b.a = 0;
        b.v = 0;
        g.add(b);
        this.bells.push(b);
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, 1.5, 10),
          new THREE.MeshStandardMaterial({ color: '#4a4038', roughness: 0.6 }),
        );
        beam.rotation.z = Math.PI / 2;
        beam.position.copy(b.position);
        beam.castShadow = true;
        g.add(beam);
        phys.surf.bell = { label: 'the church bell', mat: 'bell', call: true, risk: 4 };
        const [x, y, z] = d.pos;
        for (const c of solids(props.bell, 'bell', [x, y - 0.64 * 1.35, z], 0, 1.35)) {
          phys.add(c);
          if (c.t === 'mesh') place.col.push(c); /* aim for the bell, not its clapper */
        }
        phys.add({ ...wheel('misc', x, y, z, 0.035, 0.75) });
      }
    }
    if (this[place.name]) this[place.name]();
    else (place.dress || LOCAL[place.name]?.dress)?.(this, THREE, { Tracks, growTwigs, glitter });
    /* a town built from a map has no snow of this kind, and asking it makes it list every triangle first */
    if (!place.map && place.mesh?.snow) {
      packed(place, PLACES[place.name]);
      sprout(g, place.group, PLACES[place.name]?.patches?.ground);
    }
    if (save && !save.free && !PLACES[place.name]?.through && place.name !== 'chapel' && !PLACES[place.name]?.inside)
      this.adventureProps = new AdventureProps(this, place, phys, save);
    size(phys, place);
    if (PLACES[place.name].disp) this.machine(...PLACES[place.name].disp);
    // paint the ball leaves behind
    this.mk = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshStandardMaterial({
        map: smudge(),
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        roughness: 0.9,
        envMapIntensity: 0.7,
      }),
      96,
    );
    this.mk.count = 0;
    this.mk.frustumCulled = false;
    this.mk.receiveShadow = true;
    this.mk.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(96 * 3), 3);
    g.add(this.mk);
    this.mi = 0;
    // aim dots, catch ring, chalk mark, trail, target outlines
    this.dots = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false }),
      90,
    );
    this.dots.count = 0;
    this.dots.frustumCulled = false;
    this.dots.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(270), 3);
    this.dots.renderOrder = 6;
    g.add(this.dots);
    this.halo = new THREE.InstancedMesh(
      this.dots.geometry,
      new THREE.MeshBasicMaterial({ color: 0x14121a, transparent: true, opacity: 0.55, depthWrite: false }),
      90,
    );
    this.halo.count = 0;
    this.halo.frustumCulled = false;
    this.halo.renderOrder = 5;
    g.add(this.halo);
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1, 56),
      new THREE.MeshBasicMaterial({
        color: 0xff5a1f,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.visible = false;
    g.add(this.ring);
    this.pin = new THREE.Mesh(new THREE.CircleGeometry(0.09, 24), this.ring.material);
    this.pin.rotation.x = -Math.PI / 2;
    this.pin.visible = false;
    g.add(this.pin);
    this.x = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.75),
      new THREE.MeshBasicMaterial({
        map: chalkX(),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      }),
    );
    this.x.rotation.x = -Math.PI / 2;
    this.x.visible = false;
    g.add(this.x);
    this.trailN = 46;
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.trailN * 6), 3));
    tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.trailN * 8), 4));
    const ix = [];
    for (let i = 0; i < this.trailN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    tg.setIndex(ix);
    this.trail = new THREE.Mesh(
      tg,
      new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.trail.frustumCulled = false;
    this.tp = [];
    g.add(this.trail);
    this.hl = new Map();
  }
  machine(x, y, z, yaw) {
    const { phys, props, g, place } = this;
    const dp = (this.disp = makeProp(props.dispenser, { rough: 0.25 }));
    dp.position.set(x, y, z);
    dp.rotation.y = yaw;
    g.add(dp);
    const gl = new THREE.Mesh(
      new THREE.SphereGeometry(0.212, 40, 28),
      new THREE.MeshPhysicalMaterial({
        transparent: true,
        opacity: 0.16,
        roughness: 0.03,
        metalness: 0,
        clearcoat: 1,
        envMapIntensity: 2.2,
        depthWrite: false,
      }),
    );
    gl.position.y = 1.172;
    dp.add(gl);
    phys.surf.dispenser = { label: 'the ball machine', mat: 'metal', call: true, risk: 2 };
    for (const c of solids(props.dispenser, 'dispenser', [x, y, z], yaw)) {
      phys.add(c);
      place.col.push(c);
    }
  }
  loudest(p) {
    let b = null,
      d = 60;
    for (const r of this.riders)
      if (r.visible && r.loud) {
        const q = Math.hypot(r.position.x - p.x, r.position.z - p.z);
        if (q < d) {
          d = q;
          b = r.position;
        }
      }
    return b;
  }
  water(y, x, z, w, h, color) {
    const sea = (this.sea = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h, 1, 1),
      new THREE.MeshStandardMaterial({ color, roughness: 0.16, metalness: 0, envMapIntensity: 1.1 }),
    ));
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(x, y, z);
    sea.material.onBeforeCompile = (s) => {
      s.uniforms.uNz = G.noise;
      s.uniforms.uT = G.time;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vWp; uniform sampler2D uNz; uniform float uT;\nfloat wh(vec2 p){ return texture2D(uNz,p*.021+uT*vec2(.006,.004)).r*1.6+texture2D(uNz,p*.07-uT*vec2(.011,.006)).g*.6+texture2D(uNz,p*.23+uT*vec2(-.02,.03)).r*.16; }',
        )
        .replace(
          '#include <normal_fragment_maps>',
          '{ float e=.35; vec2 p=vWp.xz; float d=length(cameraPosition-vWp); float a=wh(p),b=wh(p+vec2(e,0.)),c=wh(p+vec2(0.,e)); vec3 wn=normalize(vec3((a-b)*1.1,1.,(a-c)*1.1)); wn=normalize(mix(wn,vec3(0.,1.,0.),smoothstep(30.,420.,d)*.75)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }',
        )
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.19,.20),smoothstep(1.1,1.7,wh(vWp.xz)));',
        );
    };
    this.g.add(sea);
  }
  bangkok() {
    const { phys, props, g, R, place } = this;
    phys.surf['tuk.wheel'] = { label: 'a wheel of the tuk-tuk', call: true, risk: 6, size: 0.5 };
    phys.surf.tuk = { label: 'the tuk-tuk', mat: 'tin', call: true, risk: 4 };
    phys.surf.boat = { label: 'the longtail boat', mat: 'wood', call: true, risk: 5 };
    const tk = makeProp(props.tuktuk, { rough: 0.3 }),
      wh = tk.parts.wheel;
    tk.wheels = [];
    for (const [x, z, k] of [
      [0.58, -0.62, 1],
      [-0.58, -0.62, 1],
      [0, 1.02, 0.9],
    ]) {
      const w = wh.clone();
      w.position.set(x, 0.25, z);
      w.scale.setScalar(k);
      tk.add(w);
      tk.wheels.push(w);
    }
    tk.remove(wh);
    tk.scale.setScalar(1.12);
    g.add(tk);
    const hl = new THREE.PointLight(0xffe2b0, 5, 9, 2);
    hl.position.set(0, 0.8, 1.9);
    tk.add(hl);
    const T1 = 15,
      s1 = 7.2,
      wait = (this.tukRope = new Patience(this));
    this.tuk = tk;
    this.poses.tuk = Object.assign(
      (t) => {
        const k = ((wait.at(t) % T1) + T1) % T1,
          z = 37.5 - s1 * k,
          h = z - 8.5; /* the hump bridge: the same sum is in assets-src/bangkok.py */
        return z < -37.5
          ? null
          : {
              x: -18.3,
              y: -0.06 + (Math.abs(h) < 4.9 ? 0.96 * dcos((Math.PI * h) / 9.8) * dcos((Math.PI * h) / 9.8) : 0),
              z,
              yaw: Math.PI,
              vx: 0,
              vy: 0,
              vz: -s1 * (t >= this.t ? wait.go : 1),
            };
      },
      { h: 1.1, box: [0.6, 0.9, 1.2] },
    );
    phys.addMover({
      id: 'tuk',
      pose: this.poses.tuk,
      col: [
        ...solids(props.tuktuk, 'tuk', [0, 0, 0], 0, 1.12),
        ...[
          [0.58, -0.62, 1],
          [-0.58, -0.62, 1],
          [0, 1.02, 0.9],
        ].map(([x, z, k]) => wheel('tuk', x * 1.12, 0.28, z * 1.12, 0.28 * k, 0.075, 'tuk.wheel')),
      ],
    });
    tk.pose = this.poses.tuk;
    tk.loud = 1;
    this.riders.push(tk);
    const bo = (this.longtail = makeProp(props.longtail, { rough: 0.55 }));
    g.add(bo);
    const lp = new THREE.PointLight(0xffb060, 6, 9, 2);
    lp.position.set(0, 1.7, 1);
    bo.add(lp);
    const T2 = 24,
      s2 = 4.3;
    this.poses.boat = Object.assign(
      (t) => {
        const k = (t + 9) % T2,
          x = -51 + s2 * k;
        return x > 51 ? null : { x, y: -1.75 + dsin(t * 1.3) * 0.03, z: 8.8, yaw: Math.PI / 2, vx: s2, vy: 0, vz: 0 };
      },
      { h: 1.6, box: [2, 0.3, 0.6] },
    );
    phys.addMover({ id: 'boat', pose: this.poses.boat, col: solids(props.longtail, 'boat') });
    bo.pose = this.poses.boat;
    bo.loud = 1;
    this.riders.push(bo);
    /* somebody in its lane? It brakes, honks, and goes on when they step aside */
    let was = 0;
    this.riders.push({
      pose: (t) => {
        const dt = clamp(t - was, 0, 0.05),
          p = this.poses.tuk(t);
        was = t;
        const near =
          !globalThis.game?.net &&
          (globalThis.game?.kids || []).some(({ a: { pos: q } }) => {
            const d = p ? p.z - q.z : 99;
            return Math.abs(q.x + 18.3) < 1.15 && q.y < 3 && d > -1.6 && d < 3.9;
          });
        if (dt) wait.step(dt, near, 5);
        if (near && !wait.bellT) {
          honk(3);
          wait.bellT = 2.6;
        }
        return null;
      },
    });
    // the skytrain, far side of the canal
    const tr = (this.train = new THREE.Group()),
      bd = new THREE.MeshStandardMaterial({ color: '#c8ccd4', roughness: 0.35, metalness: 0.3 }),
      wn = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.3, 1.7) });
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(21, 3.1, 2.9), bd),
        w = new THREE.Mesh(new THREE.BoxGeometry(19.4, 0.95, 2.96), wn);
      b.position.set(i * 21.6, 13.6, 27);
      w.position.set(i * 21.6, 13.9, 27);
      tr.add(b, w);
    }
    g.add(tr);
    phys.surf.train = { label: 'the skytrain', mat: 'metal', call: true, risk: 5 };
    phys.addMover({
      id: 'train',
      pose: (t) => ({ x: ((t * 17) % 420) - 260, y: 0, z: 0, yaw: 0, vx: 17, vy: 0, vz: 0 }),
      col: [0, 1, 2, 3].map((i) => ({
        t: 'box',
        s: 'train',
        c: [i * 21.6, 13.6, 27],
        h: [10.5, 1.55, 1.48],
        r: [0, 0, 0],
      })),
    });
    this.water(-1.55, 0, 38, 260, 66, 0x050f0e);
    R.scene.fog = new THREE.FogExp2(new THREE.Color(0.05, 0.04, 0.075), 0.01);
    /* the barrier arms swing out of the tuk-tuk's way, one at each end of the crossing */
    const stripes = ['#d1473c', '#f2ece0'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
    phys.surf.arm = { label: 'the swinging barrier', mat: 'metal', call: true, risk: 4 };
    for (const d of place.dyn.filter((q) => q.kind === 'arm')) {
      const m = new THREE.Group(),
        [x, y, z] = d.pos;
      for (let i = 0; i < 8; i++) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, d.l / 8, 10), stripes[i % 2]);
        c.rotation.z = Math.PI / 2;
        c.position.x = (-d.l * (i + 0.5)) / 8;
        c.castShadow = true;
        m.add(c);
      }
      g.add(m);
      m.pose = (t) => {
        const p = this.poses.tuk(t),
          k = p ? clamp((9 - Math.abs(p.z - z)) / 4.5) : 0;
        return { x, y, z, yaw: d.out * Math.PI * 0.47 * k * k * (3 - 2 * k), vx: 0, vy: 0, vz: 0 };
      };
      phys.addMover({
        id: 'arm',
        pose: m.pose,
        col: [
          {
            t: 'rod',
            s: 'arm',
            c: [-d.l / 2, 0, 0],
            h: [d.l / 2, 0.045, 0.045],
            a: [-d.l, 0, 0],
            b: [0, 0, 0],
            r: 0.045,
          },
        ],
      });
      if (d.out < 0)
        this.poses.arm = Object.assign(() => ({ x: x - d.l / 2, y: y, z, yaw: 0 }), {
          h: 0.001,
          box: [d.l / 2, 0.04, 0.04],
        });
      this.riders.push(m);
    }
    takraw(this, [-6.35, 7.15, -9.2], [-3.05, 7.15, -8.8]);
    steam(this, [
      [-9.9, 7.35, -7.5, 1.1],
      [-12.35, 1.15, -2.0, 0.6],
    ]);
    /* the row of temple bells. Their solid shapes come with the town; the one that is struck swings by itself */
    const row = place.dyn
      .filter((d) => d.kind === 'chime')
      .map((d) => {
        const b = makeProp(props.bell, { rough: 0.28, metal: 0.85 });
        b.parts.body.position.set(0, 0, 0);
        b.position.set(...d.pos);
        b.scale.setScalar(0.92);
        b.a = b.v = 0;
        g.add(b);
        return b;
      });
    let last = 0;
    const paint = this.mark;
    this.mark = (e, c, r) => {
      if (e.s === 'chime') {
        const n = row.reduce((p, q) => (Math.abs(q.position.z - e.z) < Math.abs(p.position.z - e.z) ? q : p));
        n.v += e.v * 0.3;
      } else if (e.s !== 'pond') paint.call(this, e, c, r);
    };
    this.riders.push({
      pose: (t) => {
        const dt = clamp(t - last, 0, 0.05);
        last = t;
        for (const b of row) {
          b.v = (b.v - b.a * 30 * dt) * Math.exp(-0.7 * dt);
          b.a += b.v * dt;
          b.rotation.z = b.a;
        }
        return null;
      },
    });
    /* only seven lamps can shine on people and balls at once. They go to the ones around you, and fade as you walk away */
    const lamps = (place.lights || []).map((l) => ({ ...l, w: 0 })),
      pool = lamps.slice(0, 7).map(() => {
        const q = new THREE.PointLight(0xffffff, 0, 13, 1.9);
        g.add(q);
        return q;
      });
    this.riders.push({
      pose: () => {
        const p = R.cam.position;
        for (const l of lamps)
          l.w = Math.min(l.e, 190) * clamp((19 - Math.hypot(l.p[0] - p.x, l.p[2] - p.z)) / 7) * (l.e < 60 ? 0.6 : 1);
        lamps.sort((a, b) => b.w - a.w);
        const cut = lamps[pool.length]?.w || 0; /* the first one left out: fading by it means a swap is never seen */
        pool.forEach((q, i) => {
          const l = lamps[i];
          q.position.set(...l.p);
          q.color.setRGB(...l.c);
          q.intensity = Math.max(0, l.w - cut * 0.85) * 0.085;
        });
        return null;
      },
    });
  }
  valparaiso() {
    if (this.place.dress) return this.place.dress(this); /* the painted map: map/life.js */
    const { phys, props, g } = this;
    phys.surf['bus.wheel'] = { label: 'a wheel of the 802', call: true, risk: 5.5, size: 0.9 };
    phys.surf.bus = { label: 'the 802', mat: 'tin', call: true, risk: 4 };
    phys.surf.ascensor = { label: 'the funicular', mat: 'tin', call: true, risk: 4 };
    const bus = (this.bus = glaze(makeProp(props.bus, { rough: 0.32 }))),
      wh = bus.parts.wheel;
    bus.wheels = [];
    for (const [x, z] of [
      [1.06, 2.65],
      [-1.06, 2.65],
      [1.06, -2.55],
      [-1.06, -2.55],
    ]) {
      const w = wh.clone();
      w.position.set(x, 0.42, z);
      bus.add(w);
      bus.wheels.push(w);
    }
    bus.remove(wh);
    g.add(bus);
    bus.loud = 1;
    this.riders.push(bus);
    const P = 34,
      sp = 8.6,
      L = 52;
    /* The 802 has its own clock, which slows down and stops while somebody stands in its way: see busStep. `late` is how far that clock is
       behind, `go` how fast it runs now. Where it will be depends only on t, as long as nobody moves, so shots can still be tried ahead */
    this.late = [[-1e9, 0]];
    this.go = 1;
    this.busClock = (t) => {
      const d = t - this.t;
      let i = this.late.length - 1;
      if (d >= 0) return this.t - this.late[i][1] + d * this.go;
      while (i > 0 && this.late[i][0] > t) i--;
      return t - this.late[i][1];
    };
    this.busPose = this.poses.bus = (t) => {
      const k = ((this.busClock(t) % P) + P) % P,
        z = L - sp * k;
      return z < -L
        ? null
        : { x: -11.0, y: -0.15, z, yaw: Math.PI, vx: 0, vy: 0, vz: -sp * (t >= this.t ? this.go : 1) };
    };
    phys.addMover({
      id: 'bus',
      pose: this.busPose,
      col: [
        ...solids(props.bus, 'bus'),
        ...[
          [1.06, 2.65],
          [-1.06, 2.65],
          [1.06, -2.55],
          [-1.06, -2.55],
        ].map(([x, z]) => wheel('bus', x, 0.42, z, 0.44, 0.16, 'bus.wheel')),
      ],
    });
    const car = (this.car = glaze(makeProp(props.funicular, { rough: 0.5 })));
    g.add(car);
    this.rope = new Patience(this);
    const A = V(13.4, -10.0, 30),
      B = V(13.4, 8.3, -25.5),
      T = 46;
    this.carPose = this.poses.ascensor = (t) => {
      const k = ((((this.rope.at(t) % T) + T) % T) / T) * 2,
        go = t >= this.t ? this.rope.go : 1,
        m = k < 1 ? k : 2 - k,
        e = clamp((m - 0.12) / 0.76),
        s = e * e * (3 - 2 * e),
        ds = ((e > 0 && e < 1 ? (6 * e * (1 - e)) / 0.76 : 0) * (k < 1 ? 1 : -1) * 2) / T;
      return {
        x: 13.4,
        y: A.y + (B.y - A.y) * s,
        z: A.z + (B.z - A.z) * s,
        yaw: 0,
        vx: 0,
        vy: (B.y - A.y) * ds * go,
        vz: (B.z - A.z) * ds * go,
      };
    };
    /* boards round its underframe, down to the rails, so nobody can walk in underneath */
    const boards = [
      [0, 0.42, 1.38, 0.98, 0.72, 0.04],
      [0, 0.7, -1.38, 0.98, 0.44, 0.04],
      [0.96, 0.72, 0, 0.04, 0.42, 1.38],
      [-0.96, 0.72, 0, 0.04, 0.42, 1.38],
    ];
    for (const [x, y, z, a, b, c] of boards) {
      const n = Math.max(1, Math.round((b * 2) / 0.22));
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(a * 2, (b * 2) / n - 0.012, c * 2),
          new THREE.MeshStandardMaterial({ color: i % 2 ? '#c8443a' : '#e9dcc0', roughness: 0.6 }),
        );
        m.position.set(x, y - b + ((i + 0.5) * b * 2) / n, z);
        m.castShadow = m.receiveShadow = true;
        car.add(m);
      }
    }
    phys.addMover({
      id: 'car',
      pose: this.carPose,
      col: [
        ...solids(props.funicular, 'ascensor', [0, -0.2, 0]),
        ...boards.map(([x, y, z, ...h]) => ({ t: 'box', s: 'ascensor', c: [x, y - 0.2, z], h, r: [0, 0, 0] })),
      ],
    });
    /* the same kind of gate across the rails, where the cable car goes into its station at the top */
    phys.surf.gate = { label: 'the bus gate', mat: 'metal', call: false, risk: 3 };
    {
      const g3 = new THREE.Group(),
        w = 3.1,
        y = 5.42;
      for (let i = 0; i < 6; i++)
        for (const v of [0.5, 1.0]) {
          const m = new THREE.Mesh(
            new THREE.BoxGeometry(w / 6, 0.12, 0.05),
            new THREE.MeshStandardMaterial({ color: i % 2 ? '#f4e9d0' : '#d8412f', roughness: 0.5 }),
          );
          m.position.set((i + 0.5) * (w / 6), v, 0);
          m.castShadow = m.receiveShadow = true;
          g3.add(m);
        }
      const pose = (t) => {
        const k = clamp((6.5 - Math.abs(this.carPose(t).z + 17)) / 3);
        return { x: 11.86, y, z: -16.92, yaw: k * k * (3 - 2 * k) * 1.5, vx: 0, vy: 0, vz: 0 };
      };
      g3.pose = pose;
      g.add(g3);
      this.riders.push(g3);
      const bar = (v) => ({ t: 'box', s: 'gate', c: [w / 2, v, 0], h: [w / 2, 0.06, 0.025], r: [0, 0, 0] });
      phys.addMover({ id: 'gate3', pose, col: [bar(0.5), bar(1.0)] });
    }
    /* a gate over the bus lane at each end of the street. It swings away from the square when the 802 comes */
    for (const [id, z, out] of [
      ['gate', -17.2, -1],
      ['gate2', 36.2, 1],
    ]) {
      const w = 2.75,
        g2 = new THREE.Group(),
        add = (geo, color, x, y) => {
          const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
          m.position.set(x, y, 0);
          m.castShadow = m.receiveShadow = true;
          g2.add(m);
        };
      for (let i = 0; i < 6; i++)
        for (const y of [0.55, 1.05, 1.55, 2.05, 2.55])
          add(new THREE.BoxGeometry(w / 6, 0.12, 0.05), i % 2 ? '#f4e9d0' : '#d8412f', -(i + 0.5) * (w / 6), y);
      for (const x of [-w + 0.03, -w / 2, -0.04]) add(new THREE.BoxGeometry(0.06, 2.5, 0.06), '#2f4858', x, 1.42);
      const pose = (t) => {
        const b = this.busPose(t),
          d = b ? Math.abs(b.z - z) : 99,
          k = clamp((13 - d) / 5),
          yaw = -out * k * k * (3 - 2 * k) * 1.5;
        return { x: -9.72, y: -0.15, z, yaw, vx: 0, vy: 0, vz: 0 };
      };
      g2.pose = pose;
      g.add(g2);
      this.riders.push(g2);
      const bar = (y) => ({ t: 'box', s: 'gate', c: [-w / 2, y, 0], h: [w / 2, 0.06, 0.025], r: [0, 0, 0] });
      phys.addMover({
        id,
        pose,
        col: [
          ...[0.55, 1.05, 1.55, 2.05, 2.55].map(bar),
          ...[-w + 0.03, -w / 2, -0.04].map((x) => ({
            t: 'box',
            s: 'gate',
            c: [x, 1.42, 0],
            h: [0.03, 1.25, 0.03],
            r: [0, 0, 0],
          })),
        ],
      });
    }
    this.water(-11.9, 0, 484, 1800, 900, 0x0a2a33);
    this.R.scene.fog = new THREE.FogExp2(new THREE.Color(0.42, 0.48, 0.58), 0.0021);
  }
  /** the driver looks ahead: slow down, stop, honk and wait for anybody in the lane. Never pushes, never drives through */
  busStep(dt) {
    const p = this.busPose(this.t),
      kids = globalThis.game?.kids || [];
    let want = 1;
    this.waits = false;
    if (p)
      for (const { a } of kids) {
        const q = a.pos,
          ahead = p.z - 4.42 - q.z; /* metres between them and its bumper */
        if (Math.abs(q.x - p.x) > 1.68 || q.y > 1.9 || q.y < -1.5 || ahead > 5.4 || ahead < -9.4) continue;
        this.waits = true;
        want = Math.min(want, ahead < 1.6 ? -1 : 0);
      }
    /* the brakes are good: from full speed to nothing in about a metre and a half */
    this.go = want < 0 ? 0 : want ? Math.min(1, this.go + dt * 0.55) : Math.max(0, this.go - dt * 4.2);
    if (this.go < 1) {
      this.late.push([this.t, this.late.at(-1)[1] + dt * (1 - this.go)]);
      if (this.late.length > 1500) this.late.splice(1, 500);
    }
    this.honkT = Math.max(0, (this.honkT ?? 0) - dt);
    if (this.waits && !this.honkT) {
      const me = globalThis.game?.me?.a.pos;
      honk(me ? Math.hypot(p.x - me.x, p.z - me.z) : 20);
      this.honkT = 2.2 + Math.random() * 1.6;
    }
  }
  /** the cable car stops and rings for anybody on the rails, and takes along whoever stands on its roof */
  carStep(dt) {
    const c = this.carPose(this.t),
      was = this.carPose(this.t - dt),
      kids = globalThis.game?.kids || [];
    let stop = false,
      who = null;
    for (const { a } of kids) {
      const q = a.pos,
        z = q.z - c.z,
        up = q.y - c.y;
      if (Math.abs(q.x - c.x) > 1.5 || Math.abs(z) > 5) continue;
      if (up > 2.75 && up < 3.6 && Math.abs(z) < 1.6 && Math.abs(q.x - c.x) < 1.25) {
        /* on the roof */
        q.y += c.y - was.y;
        q.z += c.z - was.z;
        continue;
      }
      const track = up + z / 3; /* how high above the rails their feet are: the slope is 1 in 3 */
      if (track > 2.9 || track < -1.4) continue;
      const ahead = z * Math.sign(c.vz || this.carWay || 1);
      if (ahead > -1.75 && ahead < 3.4) {
        stop = true;
        who = q;
      }
    }
    if (c.vz) this.carWay = Math.sign(c.vz);
    this.rope.step(dt, stop);
    if (who && this.rope.waited > 0.15 && !this.rope.bellT && Math.abs(c.vz) + Math.abs(this.rope.go - 1) > 0.01) {
      this.rope.bellT = 2.6 + Math.random() * 1.6;
      const me = globalThis.game.me.a.pos;
      ding(Math.hypot(c.x - me.x, c.z - me.z));
      if (this.rope.waited > 2.5) globalThis.game.locals?.speak('pilar', 'track');
    }
  }
  perugia() {
    const { g, R } = this;
    R.scene.fog = new THREE.FogExp2(new THREE.Color(0.58, 0.54, 0.49), 0.0024);
    if (!this.place.dyn.length) return; /* the block look has no signs and no birds */
    /* swallows over the roofs, far above any throw. Two wings and a tail each, all in one draw */
    const N = 9,
      shape = new THREE.BufferGeometry();
    /* prettier-ignore */
    shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
      0, 0, 0.1, 0.05, 0, -0.06, 0.2, 0.05, 0.02,   0.05, 0, -0.06, 0.36, 0.02, -0.14, 0.2, 0.05, 0.02,
      0, 0, 0.1, -0.2, 0.05, 0.02, -0.05, 0, -0.06, -0.05, 0, -0.06, -0.2, 0.05, 0.02, -0.36, 0.02, -0.14,
      0, 0, 0.1, -0.05, 0, -0.06, 0.05, 0, -0.06,   0.03, 0, -0.06, 0, 0, -0.08, 0.06, 0, -0.24, -0.03, 0, -0.06, -0.06, 0, -0.24, 0, 0, -0.08,
    ]), 3));
    const m = new THREE.InstancedMesh(
        shape,
        new THREE.MeshBasicMaterial({ color: '#23262e', side: THREE.DoubleSide }),
        N,
      ),
      o = new THREE.Object3D(),
      at = (i, t) => {
        const w = 0.42 + (i % 4) * 0.05,
          a = t * w + i * 2.4,
          r = 9 + (i % 5) * 2.6;
        return [
          -4 + Math.cos(a) * r * 1.3 + Math.sin(a * 2.3 + i) * 2.5,
          17 + (i % 3) * 1.8 + Math.sin(a * 1.7 + i) * 1.6,
          3 + Math.sin(a) * r,
        ];
      };
    m.frustumCulled = false;
    g.add(m);
    m.onBeforeRender = () => {
      const t = G.time.value;
      for (let i = 0; i < N; i++) {
        o.position.set(...at(i, t));
        o.lookAt(...at(i, t + 0.15));
        o.rotateZ(Math.sin(t * 0.9 + i) * 0.5);
        const flap = Math.sin(t * 17 + i) * clamp(Math.sin(t * 0.8 + i * 2) * 2);
        o.scale.set(1 - Math.abs(flap) * 0.25, 1 + flap * 5, 1);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    };
  }
  chapel() {
    const m = this.place.group.children.find((o) => o.name === 'vault');
    if (m) {
      const c = document.createElement('canvas');
      c.width = 1536;
      c.height = 3072;
      FRESCO.vault(c.getContext('2d'), c.width, c.height);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      m.material.map = t;
      m.material.side = THREE.DoubleSide;
      m.material.needsUpdate = true;
    }
    const fl = this.place.group.children.find(
      (o) => o.name === 'plastic',
    ); /* the floor: painted for half the width, then mirrored */
    if (fl) {
      const c = document.createElement('canvas');
      c.width = 2048;
      c.height = 2904;
      FRESCO.floor(c.getContext('2d'), c.width, c.height);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
      t.anisotropy = 8;
      fl.material.map = t;
      fl.material.needsUpdate = true;
    }
    for (const o of this.g.children) if (o.material?.map) o.material.envMapIntensity = 0.55;
    this.R.scene.fog = new THREE.FogExp2(new THREE.Color(0.3, 0.24, 0.17), 0.006);
    const sk = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.1, 1.35, 1.75),
      side: THREE.DoubleSide,
      fog: false,
    });
    for (const x of [-7.5, 7.5]) {
      const q = new THREE.Mesh(new THREE.PlaneGeometry(37.6, 3.6), sk);
      q.rotation.y = Math.PI / 2;
      q.position.set(x, 7.5, -1);
      this.g.add(q);
    }
  }
  /** timing halo: closes onto the ball as it comes within reach */
  halo2(b, d, p = 1) {
    const h = (this.hal ||= (() => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.9, 1, 56),
        new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide }),
      );
      m.renderOrder = 7;
      this.g.add(m);
      return m;
    })());
    h.visible = !!b && d < 4.2;
    if (!h.visible) return;
    h.position.set(b.x, b.y, b.z);
    h.quaternion.copy(this.R.cam.quaternion);
    const k = clamp((d - 0.55) / 3.4);
    h.scale.setScalar(0.1 + k * 0.82);
    const c = h.material.color;
    if (p >= 0.99) {
      c.copy(col('#5dffb0')).multiplyScalar(1.65);
      h.material.opacity = 1;
    } else if (p > 0) {
      const lo = col('#ff8a3d'),
        mid = col('#ffd23f'),
        hi = col('#5dffb0');
      c.copy(p < 0.5 ? lo.lerp(mid, p * 2) : mid.lerp(hi, (p - 0.5) * 2)).multiplyScalar(1.15 + 0.45 * p);
      h.material.opacity = 0.62 + 0.38 * p;
    } else {
      c.copy(col('#ffffff'));
      h.material.opacity = 0.26 + 0.32 * (1 - k);
    }
  }
  ringBell(k = 3) {
    for (const b of this.bells) b.v += k;
  }
  /** the paint a ball leaves where it hits. It shrinks away after some seconds, and a wall never holds more than a few */
  mark(e, c, r) {
    const m = this.mk,
      l = (this.dabs ||= []),
      n = V(...e.n),
      p = V(e.x, e.y, e.z),
      // the same wall: it looks the same way and lies in the same plane
      wall = l.filter((q) => q.t < DAB.time && q.n.dot(n) > 0.95 && Math.abs(p.clone().sub(q.p).dot(n)) < 0.3);
    if (wall.length >= DAB.wall) wall.reduce((a, b) => (a.t > b.t ? a : b)).t = DAB.time;
    const i = this.mi++ % 96,
      q = new THREE.Quaternion()
        .setFromUnitVectors(V(0, 0, 1), n)
        .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.random() * TAU));
    l[i] = {
      n,
      p,
      q,
      s: r * (1.45 + Math.min(e.v, 14) * 0.2),
      t: 0,
      at: p.clone().addScaledVector(n, 0.004 + i * 2e-5),
    };
    this.dab(i);
    m.setColorAt(i, col(c));
    m.count = Math.min(96, this.mi);
    m.instanceColor.needsUpdate = true;
  }
  dab(i) {
    const d = this.dabs[i],
      s = d.s * clamp((DAB.time + 0.4 - d.t) / 0.4);
    this.mk.setMatrixAt(i, new THREE.Matrix4().compose(d.at, d.q, V(s, s, s)));
    this.mk.instanceMatrix.needsUpdate = true;
  }
  dry(dt) {
    this.dabs?.forEach((d, i) => {
      if (d.t > DAB.time + 0.4) return;
      d.t += dt;
      if (d.t > DAB.time) this.dab(i);
    });
  }
  setDots(path, color = '#ffffff', size = 0.02) {
    const d = this.dots,
      m = new THREE.Matrix4(),
      cam = this.R.cam.position;
    const n = Math.min(90, path.length);
    for (let i = 0; i < n; i++) {
      const p = path[i],
        k =
          Math.max(size, Math.hypot(p[0] - cam.x, p[1] - cam.y, p[2] - cam.z) * 0.0042) *
          (p[3] ? 2.1 : 1) *
          (1 - (0.5 * i) / n);
      m.makeScale(k, k, k).setPosition(p[0], p[1], p[2]);
      d.setMatrixAt(i, m);
      const j = k * 1.5;
      this.halo.setMatrixAt(i, (this.hm ||= new THREE.Matrix4()));
      this.hm.makeScale(j, j, j).setPosition(p[0], p[1], p[2]);
      this.halo.setMatrixAt(i, this.hm);
      d.setColorAt(i, p[3] ? col('#ff5a1f') : col(color));
    }
    this.halo.count = n;
    this.halo.instanceMatrix.needsUpdate = true;
    d.count = n;
    d.instanceMatrix.needsUpdate = true;
    d.instanceColor.needsUpdate = true;
  }
  highlight(ids) {
    // spray-paint outlines on called targets: {surfId: colour}
    for (const [k, o] of this.hl)
      if (!ids[k]) {
        this.g.remove(o);
        this.hl.delete(k);
      }
    for (const [k, c] of Object.entries(ids)) {
      let o = this.hl.get(k);
      if (!o) {
        o = new THREE.Group();
        const big = k === 'ground' || k === 'road';
        const add = (q, par) => {
          const geo =
            q.t === 'box'
              ? new THREE.BoxGeometry(q.h[0] * 2 + 0.03, q.h[1] * 2 + 0.03, q.h[2] * 2 + 0.03)
              : q.t === 'ball'
                ? new THREE.SphereGeometry(q.r + 0.015, 14, 10)
                : q.t === 'mesh'
                  ? new THREE.BufferGeometry()
                      .setAttribute(
                        'position',
                        new THREE.Float32BufferAttribute(
                          q.v.map((v, i) => v - q.c[i % 3]),
                          3,
                        ),
                      )
                      .setIndex(q.i)
                  : q.t === 'rod'
                    ? new THREE.CylinderGeometry(
                        q.r + 0.015,
                        q.r + 0.015,
                        Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]) + 0.02,
                        12,
                        1,
                      ).applyQuaternion(
                        new THREE.Quaternion().setFromUnitVectors(
                          V(0, 1, 0),
                          V(q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]).normalize(),
                        ),
                      )
                    : new THREE.CylinderGeometry(q.r + 0.02, q.r + 0.02, q.h * 2 + 0.03, 20, 1);
          const s = new THREE.Mesh(
              geo,
              (o.fill ||= new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.07, depthWrite: false })),
            ),
            l = new THREE.LineSegments(
              new THREE.EdgesGeometry(geo, 30),
              (o.line ||= new THREE.LineBasicMaterial({ transparent: true, opacity: 0.95 })),
            );
          const h = new THREE.Group();
          h.add(s, l);
          h.position.set(...q.c);
          if (q.r && q.t === 'box') h.rotation.set(q.r[1], q.r[0], q.r[2], 'YXZ');
          par.add(h);
        };
        if (k.includes('.')) this.point(o, k, add);
        const own = k.includes('.') ? [] : this.place.col.filter((q) => q.s === k),
          parts = own.length
            ? own
            : k.includes('.')
              ? []
              : (this.place.more || []).filter((q) => q.s === k).slice(0, 80);
        if (!big) for (const q of parts) add(q, o);
        if (big) {
          o.fill = new THREE.MeshBasicMaterial();
          o.line = o.fill;
        }
        const mv = {
          bus: [this.bus, { t: 'box', c: [0, 1.6, 0], h: [1.17, 1.16, 4.18] }],
          ascensor: [this.car, { t: 'box', c: [0, 2.2, 0], h: [1.05, 1, 1.4] }],
          tuk: [this.riders[0], { t: 'box', c: [0, 1.1, -0.2], h: [0.72, 1.1, 1.3] }],
          boat: [this.riders[1], { t: 'box', c: [0, 1.1, 0], h: [0.7, 0.95, 3.9] }],
        }[k];
        if (mv) {
          add(mv[1], o);
          o.follow = mv[0];
        } else if (!o.children.length && !big) this.ride(o, k, add); /* somebody walking about, like a guard */
        this.g.add(o);
        this.hl.set(k, o);
      }
      for (const m of [o.fill, o.line, o.edge, o.wash]) m?.color.copy(col(c));
    }
  }
  /** show one exact part: light up the shape itself, or draw a line round the painted thing. Small ones also get a ring, so they can be found */
  point(o, id, add) {
    const L = spots(this.phys, this.place, id, this.t);
    o.fill = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      side: THREE.DoubleSide,
    });
    o.edge = new THREE.MeshBasicMaterial({ transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide });
    /* a dark rim, so the line reads on any paint */
    o.ink = new THREE.MeshBasicMaterial({
      color: 0x16151b,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    o.rings = [];
    for (const q of L) {
      if (q.mover) continue;
      const w = Math.max(...q.h);
      if (q.pic) {
        /* a painted line just off the wall, exactly where the ball starts to count */
        const P = q.pic.pts,
          c = [0, 1].map((k) => (q.pic.lo[k] + q.pic.hi[k]) / 2),
          turn =
            P.reduce((a, p, i) => a + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) < 0
              ? -1
              : 1,
          off = P.map((p, i) => {
            const a = P[(i + P.length - 1) % P.length],
              b = P[(i + 1) % P.length],
              u = [p[1] - a[1], a[0] - p[0]],
              v = [b[1] - p[1], p[0] - b[0]],
              lu = Math.hypot(...u) || 1,
              lv = Math.hypot(...v) || 1,
              n = [u[0] / lu + v[0] / lv, u[1] / lu + v[1] / lv],
              ln = Math.hypot(...n) || 1;
            return [(n[0] / ln) * turn, (n[1] / ln) * turn];
          }),
          at = (k, lift = 0) => P.map((p, i) => q.pic.out(p[0] + off[i][0] * k, p[1] + off[i][1] * k, 0.018 + lift)),
          mesh = (pos, ix, m) => {
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(pos.flat(), 3));
            g.setIndex(ix);
            const s = new THREE.Mesh(g, m);
            s.renderOrder = m === o.ink ? 3 : 4;
            o.add(s);
          },
          n = P.length,
          ix = [];
        for (let i = 0; i < n; i++) ix.push(i, (i + 1) % n, n + i, (i + 1) % n, n + ((i + 1) % n), n + i);
        const t = 0.03 + Math.min(0.05, 0.022 + w * 0.08);
        mesh([...at(0.018), ...at(t + 0.018)], ix, o.ink);
        mesh([...at(0.03, 0.005), ...at(t, 0.005)], ix, o.edge);
        const s = new THREE.Mesh(
          new THREE.ShapeGeometry(new THREE.Shape(P.map((p) => new THREE.Vector2(p[0] - c[0], p[1] - c[1])))),
          (o.wash ||= new THREE.MeshBasicMaterial({
            transparent: true,
            opacity: 0.18,
            depthWrite: false,
            side: THREE.DoubleSide,
          })),
        );
        const g = s.geometry.attributes.position;
        for (let i = 0; i < g.count; i++) g.setXYZ(i, ...q.pic.out(g.getX(i) + c[0], g.getY(i) + c[1], 0.014));
        s.renderOrder = 3;
        o.add(s);
      } else add(q.col, o);
      if (w < 0.45 && !q.pic) {
        const r = new THREE.Mesh((this.ringGeo ||= new THREE.RingGeometry(0.86, 1, 48)), o.edge);
        r.position.set(...q.c);
        r.big = Math.hypot(...q.h) * 1.25;
        r.renderOrder = 7;
        const k = new THREE.Mesh((this.rimGeo ||= new THREE.RingGeometry(0.8, 1.06, 48)), o.ink);
        k.renderOrder = 6;
        r.add(k);
        o.rings.push(r);
        o.add(r);
      }
    }
    this.ride(o, id, add);
  }
  /** outlines that travel with whoever or whatever carries the shape */
  ride(o, id, add) {
    for (const m of this.phys.movers) {
      const L = m.col.filter((q) => (id.includes('.') ? covers(id, q.p) : q.s === id));
      if (!L.length) continue;
      const g = new THREE.Group();
      for (const q of L) add(q, g);
      g.mover = m;
      (o.riding ||= []).push(g);
      o.add(g);
    }
  }
  pushTrail(p, on, c, r) {
    this.tc = c;
    if (on) this.tp.unshift([p.x, p.y, p.z, r]);
    else this.tp.pop();
    if (this.tp.length > this.trailN) this.tp.pop();
  }
  update(dt) {
    this.t += dt;
    this.dry(dt);
    const t = this.t;
    if (this.bus) {
      // they wait for people who stand in the way. Not online yet: how long they waited would have to be the same for everybody
      if (dt > 0 && this.busClock && !globalThis.game?.net) {
        this.busStep(dt);
        this.carStep(dt);
      }
      const p = this.busPose(t);
      this.bus.visible = !!p;
      if (p) {
        this.bus.position.set(p.x, p.y, p.z);
        this.bus.rotation.y = p.yaw;
        for (const w of this.bus.wheels)
          w.rotation.x = (-(this.lane ? this.lane.at(t) : this.busClock ? this.busClock(t) : t) * 8.6) / 0.44;
      }
      const c = this.carPose(t);
      this.car.position.set(c.x, c.y - 0.2, c.z);
    }
    for (const r of this.riders)
      if (r.pose) {
        const p = r.pose(t);
        r.visible = !!p;
        if (p) {
          r.position.set(p.x, p.y, p.z);
          r.rotation.y = p.yaw;
          for (const w of r.wheels || []) w.rotation.x = ((r === this.tuk ? this.tukRope.at(t) : t) * 7.2) / 0.28;
        }
      }
    if (this.train) this.train.position.x = ((t * 17) % 420) - 260;
    for (const n of this.neons)
      if (n.flick)
        n.material.color.setScalar(
          n.flick === 1 ? 4.2 * (Math.sin(t * 31) * Math.sin(t * 7.3) > 0.86 ? 0.25 : 1) : 3.4 + Math.sin(t * 5) * 1.0,
        );
    this.adventureProps?.update(dt, t);
    for (const b of this.bells) {
      b.v += -b.a * 26 * dt;
      b.v *= Math.exp(-0.55 * dt);
      b.a += b.v * dt;
      b.rotation[b.axis || 'x'] = b.a;
    }
    for (const [, o] of this.hl)
      if (o.follow) {
        o.position.copy(o.follow.position);
        o.rotation.copy(o.follow.rotation);
        o.visible = o.follow.visible;
      } else {
        for (const g of o.riding || []) {
          const p = g.mover.pose(t);
          g.visible = !!p;
          if (p) {
            g.position.set(p.x, p.y, p.z);
            g.rotation.y = p.yaw;
          }
        }
        for (const r of o.rings || []) {
          const d = r.position.distanceTo(this.R.cam.position);
          r.quaternion.copy(this.R.cam.quaternion);
          r.scale.setScalar(Math.max(r.big, d * 0.028) * (1 + 0.06 * Math.sin(performance.now() / 160)));
          r.visible = d < 24;
        }
      }
    const a = this.trail.geometry.attributes.position,
      c = this.trail.geometry.attributes.color,
      n = this.tp.length,
      cam = this.R.cam.position,
      q = col(this.tc || '#fff');
    for (let i = 0; i < this.trailN; i++) {
      const p = this.tp[Math.min(i, n - 1)] || [0, -99, 0, 0],
        u = this.tp[Math.min(i + 1, n - 1)] || p,
        w = this.tp[Math.max(0, Math.min(i, n - 1) - 1)] || p;
      const d = V(u[0] - w[0], u[1] - w[1], u[2] - w[2]),
        s = d
          .cross(V(cam.x - p[0], cam.y - p[1], cam.z - p[2]))
          .normalize()
          .multiplyScalar((p[3] || 0) * 0.8 * (1 - i / this.trailN));
      if (!isFinite(s.x)) s.set(0, 0, 0);
      a.setXYZ(i * 2, p[0] + s.x, p[1] + s.y, p[2] + s.z);
      a.setXYZ(i * 2 + 1, p[0] - s.x, p[1] - s.y, p[2] - s.z);
      const k = i < n ? 0.42 * (1 - i / n) : 0;
      c.setXYZW(i * 2, q.r, q.g, q.b, k);
      c.setXYZW(i * 2 + 1, q.r, q.g, q.b, k);
    }
    a.needsUpdate = c.needsUpdate = true;
  }
}
