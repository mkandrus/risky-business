// Paintings for the chapel, made up on the spot: clouds, draped figures, a floor, and one very important hand.
// world.js decal() finds them by name; a digit at the end is the version. Heights in here are the ones in assets-src/chapel.py.
import { rng, TAU } from './util.js';
const SK = ['#d9a07a', '#c98a63', '#e6b893', '#a86a48'],
  RB = ['#c2574a', '#7b9a70', '#dc9a4c', '#7892b8', '#a07096', '#d6b45a', '#ebdfc4'],
  HR = ['#4a3224', '#2e2420', '#8a5a34', '#b98a4e', '#cfc6b8'];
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
/** a little fresco person in a heavy robe, about h tall. Everybody up here has a face and is having a nice day */
export function figure(x, X, Y, h, r, o = {}) {
  const sk = SK[(r() * 4) | 0],
    c = o.c || RB[(r() * RB.length) | 0],
    c2 = o.c2 || RB[(r() * RB.length) | 0],
    hair = HR[(r() * HR.length) | 0],
    kind = (r() * 5) | 0,
    d = o.d || (r() < 0.5 ? -1 : 1),
    up = o.up ?? r() * 1.7 - 0.8,
    sw = (r() - 0.5) * 0.1;
  x.save();
  x.translate(X, Y);
  x.rotate((o.rot || 0) + (r() - 0.5) * 0.16);
  x.scale(d * h, h);
  x.lineCap = x.lineJoin = 'round';
  const line = 'rgba(70,38,28,.55)',
    limb = (a, b, e, w) => {
      for (const [q, t] of [
        [line, w + 0.014],
        [sk, w],
      ]) {
        x.strokeStyle = q;
        x.lineWidth = t;
        x.beginPath();
        x.moveTo(...a);
        x.quadraticCurveTo(...b, ...e);
        x.stroke();
      }
    },
    shape = (pts, f) => {
      blob(x, pts, f);
      x.strokeStyle = line;
      x.lineWidth = 0.009;
      x.stroke();
    };
  // feet
  for (const q of [-0.06, 0.07]) limb([q + sw, 0.44], [q + sw, 0.55], [q + sw + 0.05, 0.6], 0.042);
  // the arm behind
  limb([-0.1, 0.06], [-0.23, 0.14], [-0.17, 0.27], 0.05);
  // robe: narrow shoulders, long, swinging out at the hem
  shape(
    [
      [-0.1, 0.0],
      [0.02, -0.055],
      [0.12, 0.0],
      [0.13, 0.2],
      [0.2 + sw, 0.42],
      [0.17 + sw, 0.54],
      [0.0 + sw, 0.51],
      [-0.17 + sw, 0.54],
      [-0.19 + sw, 0.42],
      [-0.12, 0.2],
    ],
    c,
  );
  x.save();
  x.clip();
  for (let i = 0; i < 5; i++) {
    const q = -0.13 + i * 0.065;
    x.strokeStyle = i % 2 ? 'rgba(60,25,30,.22)' : 'rgba(255,246,222,.34)';
    x.lineWidth = 0.024;
    x.beginPath();
    x.moveTo(q * 0.6, 0.02);
    x.quadraticCurveTo(q * 0.8 + 0.03, 0.26, q * 1.5 + sw, 0.56);
    x.stroke();
  }
  // the cloak: over one shoulder and across
  blob(
    x,
    [
      [-0.16, -0.06],
      [0.0, -0.05],
      [0.1, 0.16],
      [0.24 + sw, 0.32],
      [0.2 + sw, 0.42],
      [-0.02, 0.33],
      [-0.2, 0.3],
    ],
    c2,
  );
  x.strokeStyle = 'rgba(70,38,28,.3)';
  x.lineWidth = 0.01;
  for (let i = 0; i < 3; i++) {
    x.beginPath();
    x.moveTo(-0.13 + i * 0.03, 0.03 + i * 0.07);
    x.quadraticCurveTo(0.02, 0.17 + i * 0.05, 0.19 + sw, 0.31 + i * 0.045);
    x.stroke();
  }
  x.restore();
  // the arm in front
  limb([0.1, 0.05], [0.23, 0.07 - up * 0.05], [0.31, 0.02 - up * 0.17], 0.052);
  // head
  const hx = 0.015,
    hy = -0.155;
  x.fillStyle = hair;
  if (kind === 1 || kind === 3) {
    x.beginPath();
    x.ellipse(hx - 0.02, hy + 0.05, 0.105, 0.13, 0.1, 0, TAU);
    x.fill();
  }
  x.fillStyle = sk;
  x.beginPath();
  x.ellipse(hx, hy, 0.083, 0.093, 0, 0, TAU);
  x.fill();
  x.strokeStyle = line;
  x.lineWidth = 0.009;
  x.stroke();
  x.fillStyle = hair;
  if (kind === 2) {
    // bald on top, a fine beard
    x.beginPath();
    x.ellipse(hx + 0.02, hy + 0.07, 0.07, 0.065, 0, 0, TAU);
    x.fill();
    x.fillStyle = sk;
    x.beginPath();
    x.ellipse(hx + 0.02, hy + 0.02, 0.06, 0.045, 0, 0, TAU);
    x.fill();
  } else if (kind === 0) {
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.95 + i * 0.135);
      x.beginPath();
      x.arc(hx + Math.cos(a) * 0.075, hy - 0.02 + Math.sin(a) * 0.075, 0.034, 0, TAU);
      x.fill();
    }
  } else {
    x.beginPath();
    x.ellipse(hx - 0.012, hy - 0.052, 0.09, 0.056, -0.12, 0, TAU);
    x.fill();
    if (kind === 4) {
      x.beginPath();
      x.arc(hx - 0.05, hy - 0.115, 0.036, 0, TAU);
      x.fill();
    }
  }
  x.fillStyle = 'rgba(214,96,80,.38)';
  for (const q of [-0.028, 0.066]) {
    x.beginPath();
    x.arc(hx + q, hy + 0.03, 0.017, 0, TAU);
    x.fill();
  }
  x.fillStyle = '#33211c';
  for (const q of [-0.008, 0.048]) {
    x.beginPath();
    x.ellipse(hx + q, hy + 0.006, 0.009, 0.013, 0, 0, TAU);
    x.fill();
  }
  x.strokeStyle = '#7a3a30';
  x.lineWidth = 0.009;
  x.beginPath();
  x.arc(hx + 0.02, hy + 0.028, 0.02, 0.25, Math.PI - 0.25);
  x.stroke();
  x.restore();
}
/** a bouncy ball, painted with great respect */
function holyBall(x, X, Y, R, a = '#ef3e5b', b = '#ffd23f') {
  x.save();
  x.translate(X, Y);
  x.fillStyle = a;
  x.beginPath();
  x.arc(0, 0, R, 0, TAU);
  x.fill();
  x.clip();
  x.strokeStyle = b;
  x.lineWidth = R * 0.3;
  for (let i = -2; i < 3; i++) {
    x.beginPath();
    for (let q = -10; q <= 10; q++) x.lineTo((q / 10) * R * 1.1, i * R * 0.55 + Math.sin(q * 0.5 + i) * R * 0.2);
    x.stroke();
  }
  x.fillStyle = 'rgba(255,255,255,.8)';
  x.beginPath();
  x.ellipse(-R * 0.35, -R * 0.45, R * 0.2, R * 0.12, -0.6, 0, TAU);
  x.fill();
  x.restore();
}
/** golden rays behind something important */
function rays(x, X, Y, R, n = 24) {
  x.fillStyle = 'rgba(255,226,140,.55)';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      w = (TAU / n) * 0.24,
      l = R * (i % 2 ? 0.75 : 1);
    x.beginPath();
    x.moveTo(X, Y);
    x.lineTo(X + Math.cos(a - w) * l, Y + Math.sin(a - w) * l);
    x.lineTo(X + Math.cos(a + w) * l, Y + Math.sin(a + w) * l);
    x.fill();
  }
}
const clouds = (x, W, H, n, r, c = 'rgba(240,228,205,.5)') => {
  for (let i = 0; i < n; i++) {
    x.fillStyle = c;
    x.beginPath();
    x.ellipse(r() * W, r() * H, W * (0.05 + r() * 0.12), H * (0.02 + r() * 0.05), (r() - 0.5) * 0.5, 0, TAU);
    x.fill();
  }
};
/** a few hundred years of candle smoke, and some fine cracks */
export function age(x, W, H, seed, k = 1) {
  const r = rng(seed);
  x.save();
  x.globalCompositeOperation = 'multiply';
  for (let i = 0; i < 22 * k; i++) {
    const X = r() * W,
      Y = r() * H,
      R = Math.min(W, H) * (0.15 + r() * 0.4),
      g = x.createRadialGradient(X, Y, 0, X, Y, R);
    g.addColorStop(0, `rgba(190,155,110,${0.05 + r() * 0.08})`);
    g.addColorStop(1, 'rgba(190,155,110,0)');
    x.fillStyle = g;
    x.fillRect(X - R, Y - R, R * 2, R * 2);
  }
  x.globalCompositeOperation = 'source-over';
  x.strokeStyle = 'rgba(80,55,35,.2)';
  for (let i = 0; i < 9 * k; i++) {
    x.lineWidth = 0.5 + r() * 0.6;
    x.beginPath();
    let X = r() * W,
      Y = r() * H,
      a = r() * TAU;
    x.moveTo(X, Y);
    for (let j = 0; j < 22; j++) {
      a += (r() - 0.5) * 0.9;
      x.lineTo((X += Math.cos(a) * 9), (Y += Math.sin(a) * 9));
    }
    x.stroke();
  }
  x.restore();
}
/** cut the picture to the shape of the end wall: the top follows the ceiling. y0: height of its foot, as in assets-src/chapel.py */
function underVault(x, W, H, y0, hm) {
  x.beginPath();
  x.moveTo(0, H);
  for (let i = 0; i <= 60; i++) {
    const u = (i / 30 - 1) * 0.997,
      y = 9.5 + 3.3 * Math.sqrt(Math.max(0, 1 - u * u)) - 0.03;
    x.lineTo((i / 60) * W, H * (1 - (y - y0) / hm));
  }
  x.lineTo(W, H);
  x.closePath();
  x.clip();
}
const BALLS = [
  ['#ef3e5b', '#ffd23f'],
  ['#3f8fd0', '#f4ecdc'],
  ['#7bc96f', '#ff7fb2'],
  ['#ff8a3d', '#5b3f8f'],
  ['#b06fd0', '#8fe3cf'],
  ['#f4ecdc', '#e4572e'],
];
const hexA = (h, a) => {
  const n = parseInt(h.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a.toFixed(3)})`;
};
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
  /** six stories along the walls. Every one has a bouncy ball in it somewhere */
  panel(x, W, H, i) {
    const r = rng(40 + i * 7),
      base = 0.56,
      R = (a, b, c, d, f) => {
        x.fillStyle = f;
        x.fillRect(a * W, b * H, c * W, d * H);
      },
      poly = (f, ...p) => {
        x.fillStyle = f;
        x.beginPath();
        p.forEach(([a, b]) => x.lineTo(a * W, b * H));
        x.fill();
      };
    sky(x, W, H, ['#86aebf', '#9dbab4', '#c9b48e', '#93abc4', '#a9c0b0', '#d0a988'][i], '#f0dfba');
    clouds(x, W, H * 0.5, 9, r, 'rgba(255,248,230,.5)');
    for (let k = 0; k < 4; k++) {
      x.fillStyle = ['#a3b592', '#8fa67c', '#b5a878', '#c9b68e'][k];
      x.beginPath();
      x.moveTo(0, H);
      for (let q = 0; q <= 24; q++)
        x.lineTo((q / 24) * W, H * (0.42 + k * 0.07 + Math.sin(q * 0.45 + k * 2 + i * 1.7) * 0.045 * (1 - k * 0.2)));
      x.lineTo(W, H);
      x.fill();
    }
    R(0, 0.7, 1, 0.3, '#d3c19c');
    for (let q = -9; q < 20; q++) poly('rgba(120,90,60,.13)', [0.5, 0.62], [q / 10, 1], [q / 10 + 0.012, 1]);
    if (i === 0 || i === 3) {
      // a round temple, or a triumphal arch
      R(0.4, 0.2, 0.2, 0.42, '#e8dcc4');
      for (let k = 0; k < 5; k++) R(0.41 + k * 0.042, 0.24, 0.017, 0.38, '#c3b394');
      i ? poly('#d9c9a8', [0.37, 0.21], [0.5, 0.06], [0.63, 0.21]) : 0;
      if (!i) {
        x.fillStyle = '#9fb3b0';
        x.beginPath();
        x.ellipse(W * 0.5, H * 0.2, W * 0.085, H * 0.13, 0, Math.PI, 0);
        x.fill();
      }
      R(0.38, 0.6, 0.24, 0.03, '#d9c9a8');
      R(0.476, 0.36, 0.048, 0.25, '#6b5642');
    } else if (i === 1) {
      // a lake and a boat
      R(0, 0.5, 1, 0.16, '#8fb4bd');
      for (let k = 0; k < 14; k++) R(r(), 0.52 + r() * 0.12, 0.05, 0.006, 'rgba(255,255,255,.45)');
      poly('#8a5a34', [0.54, 0.52], [0.84, 0.52], [0.79, 0.62], [0.59, 0.62]);
      poly('#f0e6d0', [0.69, 0.12], [0.69, 0.48], [0.83, 0.48]);
      R(0.684, 0.1, 0.008, 0.42, '#6b4a30');
      for (let k = 0; k < 4; k++) figure(x, W * (0.6 + k * 0.055), H * 0.42, H * 0.2, r);
    } else if (i === 2) {
      // tents and a mountain
      poly('#a88f6c', [0.1, 0.52], [0.3, 0.08], [0.5, 0.52]);
      poly('#c2ab84', [0.3, 0.08], [0.5, 0.52], [0.33, 0.52]);
      for (const [q, c] of [
        [0.62, '#c2574a'],
        [0.75, '#ebdfc4'],
        [0.88, '#7892b8'],
      ]) {
        poly(c, [q - 0.07, 0.64], [q, 0.32], [q + 0.07, 0.64]);
        poly('rgba(60,30,20,.45)', [q - 0.02, 0.64], [q, 0.42], [q + 0.02, 0.64]);
      }
    } else if (i === 4) {
      // a city wall with towers
      R(0, 0.34, 1, 0.26, '#dcc6a2');
      for (let k = 0; k < 6; k++) {
        const q = 0.03 + k * 0.17;
        R(q, 0.2 + (k % 3) * 0.04, 0.08, 0.42, '#cbb28a');
        poly(
          '#c2724e',
          [q - 0.012, 0.2 + (k % 3) * 0.04],
          [q + 0.04, 0.08 + (k % 3) * 0.04],
          [q + 0.092, 0.2 + (k % 3) * 0.04],
        );
        R(q + 0.028, 0.32, 0.024, 0.09, '#6b5642');
      }
    } else {
      // an orange grove
      for (let k = 0; k < 9; k++) {
        const q = 0.05 + k * 0.112;
        R(q - 0.005, 0.38, 0.01, 0.24, '#7a5a3c');
        x.fillStyle = k % 2 ? '#6f8f5c' : '#7f9f66';
        x.beginPath();
        x.ellipse(q * W, H * 0.33, W * 0.045, H * 0.13, 0, 0, TAU);
        x.fill();
        for (let e = 0; e < 7; e++)
          holyBall(x, (q + (r() - 0.5) * 0.07) * W, H * (0.24 + r() * 0.17), H * 0.011, '#e88a3a', '#f0a050');
      }
    }
    // the crowd behind, then the people in front, in two groups with room for the story in the middle
    const back = [],
      n = 16;
    for (let k = 0; k < n; k++) back.push((k + 0.5) / n + (r() - 0.5) * 0.03);
    for (const q of back) if (Math.abs(q - 0.5) > 0.1) figure(x, W * q, H * (base + r() * 0.03), H * 0.3, r);
    const front = [0.06, 0.15, 0.24, 0.33, 0.67, 0.76, 0.85, 0.94];
    for (const q of front)
      figure(x, W * (q + (r() - 0.5) * 0.02), H * (0.6 + r() * 0.05), H * (0.44 + r() * 0.05), r, {
        d: q < 0.5 ? 1 : -1,
      });
    figure(x, W * 0.45, H * 0.6, H * 0.5, r, { c: '#c2574a', c2: '#d6b45a', d: 1, up: 0.5 });
    figure(x, W * 0.58, H * 0.62, H * 0.48, r, { c: '#7892b8', c2: '#ebdfc4', d: -1, up: 0.2 });
    rays(x, W * 0.513, H * 0.5, H * 0.13, 20);
    holyBall(x, W * 0.513, H * 0.5, H * 0.042, ...BALLS[i]);
    age(x, W, H, i + 3);
    frame(x, W, H, W * 0.022);
  },
  /** painted curtains, hung from a painted rail. 0 silver, 1 gold, 2 crimson behind the altar */
  drape(x, W, H, i) {
    const r = rng(300 + i),
      C = [
        ['#d3d6d2', '#8f98a0', '#f6f4ea', '#7e94ac'],
        ['#dfbf72', '#a87c34', '#f7e4ab', '#a8483c'],
        ['#a63f42', '#6a2230', '#d47a68', '#e0b85c'],
      ][i],
      top = H * 0.07,
      n = Math.round(W / 105),
      sw = W / n;
    x.fillStyle = '#e9dcc0';
    x.fillRect(0, 0, W, H);
    const dip = (X) => top + Math.abs(Math.sin((X / sw) * Math.PI)) * H * 0.055,
      hem = (X) => H * (0.93 + 0.012 * Math.sin((X / W) * 60));
    // cloth, one thin strip at a time: wide soft folds that open towards the hem
    x.save();
    x.beginPath();
    x.moveTo(0, hem(0));
    for (let q = 0; q <= W; q += 4) x.lineTo(q, dip(q));
    for (let q = W; q >= 0; q -= 4) x.lineTo(q, hem(q));
    x.clip();
    x.fillStyle = C[0];
    x.fillRect(0, 0, W, H);
    // pattern under the shading: a ball with a small crown of leaves
    x.fillStyle = C[3];
    const cx = W / Math.round(W / 175),
      cy = H / 3.4;
    for (let a = 0; a * cx < W + cx; a++)
      for (let b = 0; b < 4; b++) {
        const X = (a + (b % 2) * 0.5) * cx,
          Y = top + (b + 0.75) * cy * 0.86,
          R = cx * 0.115;
        x.globalAlpha = 0.75;
        x.beginPath();
        x.arc(X, Y, R, 0, TAU);
        x.arc(X, Y, R * 0.62, 0, TAU, true);
        x.fill();
        x.beginPath();
        x.arc(X, Y, R * 0.3, 0, TAU);
        x.fill();
        for (let q = 0; q < 5; q++) {
          const t = -Math.PI / 2 + (q - 2) * 0.52;
          x.beginPath();
          x.ellipse(X + Math.cos(t) * R * 1.75, Y + Math.sin(t) * R * 1.75, R * 0.5, R * 0.2, t, 0, TAU);
          x.fill();
        }
        x.fillRect(X - R * 0.9, Y + R * 1.35, R * 1.8, R * 0.18);
      }
    x.globalAlpha = 1;
    const ph = [r() * 6, r() * 6, r() * 6];
    for (let X = 0; X < W; X += 2) {
      const u = X / sw,
        f =
          Math.sin(u * TAU + 0.6 * Math.sin(u * 1.3 + ph[0])) * 0.55 +
          Math.sin(u * TAU * 2 + ph[1]) * 0.25 +
          Math.sin(u * 2.1 + ph[2]) * 0.2;
      const g = x.createLinearGradient(0, top, 0, H);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0, f > 0 ? hexA(C[2], f * 0.62) : hexA(C[1], -f * 0.8));
      g.addColorStop(1, f > 0 ? hexA(C[2], f * 0.4) : hexA(C[1], -f * 0.62));
      x.fillStyle = g;
      x.fillRect(X, 0, 2, H);
    }
    // the hem: a gold band and a fringe
    x.fillStyle = hexA(C[3], 0.85);
    x.fillRect(0, H * 0.865, W, H * 0.022);
    x.fillStyle = hexA('#7a5320', 0.35);
    for (let q = 0; q < W; q += 7) x.fillRect(q, H * 0.9, 2.5, H * 0.05);
    x.restore();
    const sh = x.createLinearGradient(0, H * 0.925, 0, H);
    sh.addColorStop(0, 'rgba(70,45,25,.5)');
    sh.addColorStop(1, 'rgba(70,45,25,.05)');
    x.fillStyle = sh;
    x.fillRect(0, H * 0.945, W, H * 0.055);
    // the rail and its rings
    x.fillStyle = '#a87d3a';
    x.fillRect(0, H * 0.03, W, H * 0.026);
    x.fillStyle = '#f0d999';
    x.fillRect(0, H * 0.034, W, H * 0.007);
    for (let q = 0; q <= n; q++) {
      x.strokeStyle = '#8a6228';
      x.lineWidth = H * 0.008;
      x.beginPath();
      x.arc(q * sw, H * 0.055, H * 0.022, 0, TAU);
      x.stroke();
    }
    age(x, W, H, i + 9, 0.5);
  },
  /** the whole wall behind the altar: everybody floating round one enormous happy fellow */
  judgment(x, W, H) {
    const r = rng(77),
      cx = W / 2,
      cy = H * 0.37;
    underVault(x, W, H, 2.6, 10.2);
    sky(x, W, H, '#2f62a4', '#8fb4c8');
    clouds(x, W, H * 0.85, 46, r, 'rgba(235,228,212,.2)');
    const g = x.createRadialGradient(cx, cy, 10, cx, cy, W * 0.3);
    g.addColorStop(0, '#fff0b8');
    g.addColorStop(0.35, 'rgba(255,224,140,.75)');
    g.addColorStop(1, 'rgba(255,220,130,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    rays(x, cx, cy, W * 0.2, 28);
    const cloud = (X, Y, w) => {
      for (const [c, d] of [
        ['rgba(120,130,150,.5)', w * 0.035],
        ['#efe6d4', 0],
      ])
        for (let q = -4; q <= 4; q++) {
          x.fillStyle = c;
          x.beginPath();
          x.arc(
            X + (q * w) / 8.5,
            Y + d - Math.cos(q * 0.36) * w * 0.045,
            w * (0.075 + 0.03 * Math.cos(q * 1.9)),
            0,
            TAU,
          );
          x.fill();
        }
    };
    // back to front: small far people high up, clouds of friends, bigger ones low down
    for (let k = 0; k < 18; k++) {
      const u = (k / 17) * 2 - 1;
      figure(x, cx + u * W * 0.4, H * (0.15 + 0.13 * u * u + (k % 2) * 0.055), H * 0.115, r, { rot: u * 0.5 });
    }
    for (const [X, Y, w, n] of [
      [0.15, 0.4, 0.27, 5],
      [0.85, 0.4, 0.27, 5],
      [0.12, 0.6, 0.23, 4],
      [0.88, 0.6, 0.23, 4],
      [0.33, 0.6, 0.24, 4],
      [0.67, 0.6, 0.24, 4],
      [0.5, 0.68, 0.22, 3],
    ]) {
      for (let k = 0; k < n; k++)
        figure(x, W * (X + ((k + 0.5) / n - 0.5) * w * 0.92), H * (Y - 0.075 - (k % 2) * 0.012), H * 0.155, r, {
          d: X < 0.5 ? 1 : -1,
        });
      cloud(W * X, H * (Y + 0.02), W * w);
    }
    // the big fellow, juggling. Parts of him can be called: PICTURES.judgment in parts.js
    figure(x, cx, H * 0.355, H * 0.3, r, { c: '#c2574a', c2: '#e8b84e', d: 1, up: 1.3 });
    [-2, -1, 0, 1, 2].forEach((q, k) =>
      holyBall(x, cx + q * W * 0.04, H * (0.2 + q * q * 0.011), H * 0.015, ...BALLS[k]),
    );
    // below: the green hills, a boat of latecomers, people climbing up
    x.fillStyle = '#7f9f6c';
    x.beginPath();
    x.moveTo(0, H);
    for (let q = 0; q <= 40; q++) x.lineTo((q / 40) * W, H * (0.86 + Math.sin(q * 0.5) * 0.018));
    x.lineTo(W, H);
    x.fill();
    x.fillStyle = '#6b8a5c';
    x.fillRect(0, H * 0.965, W, H * 0.035);
    for (let k = 0; k < 13; k++)
      figure(x, W * (0.045 + k * 0.076), H * (0.845 + r() * 0.035), H * 0.17, r, {
        up: 0.6 + r() * 0.8,
        d: k < 6 ? 1 : -1,
      });
    age(x, W, H, 5, 1);
  },
  /** over the entrance: how it all began, one coin at a time */
  entry(x, W, H) {
    const r = rng(211);
    underVault(x, W, H, 3.6, 9.18);
    sky(x, W, H, '#6f9fc4', '#f2dfb6');
    clouds(x, W, H * 0.6, 26, r, 'rgba(255,248,232,.5)');
    const L = (a, b, c, d, f) => {
      x.fillStyle = f;
      x.fillRect(a * W, b * H, c * W, d * H);
    };
    // a painted arcade on both sides, going back
    for (const s of [0, 1])
      for (let k = 0; k < 4; k++) {
        const q = 0.02 + k * 0.095,
          h = 0.56 - k * 0.07,
          w = 0.07 - k * 0.008,
          X = s ? 1 - q - w : q;
        L(X - 0.008, 0.9 - h, w + 0.016, 0.03, '#efe4cc');
        L(X, 0.92 - h, w, h, k % 2 ? '#dccdae' : '#e6d9bd');
        x.fillStyle = '#8fa8b0';
        x.beginPath();
        x.arc((X + w / 2) * W, (1.0 - h) * H, w * 0.33 * W, Math.PI, 0);
        x.lineTo((X + w * 0.83) * W, 0.9 * H);
        x.lineTo((X + w * 0.17) * W, 0.9 * H);
        x.fill();
      }
    L(0, 0.88, 1, 0.12, '#d3c19c');
    for (let q = -9; q < 20; q++) {
      x.fillStyle = 'rgba(120,90,60,.16)';
      x.beginPath();
      x.moveTo(W / 2, H * 0.8);
      x.lineTo((q / 10) * W, H);
      x.lineTo((q / 10 + 0.01) * W, H);
      x.fill();
    }
    // the machine, on steps like a temple. PICTURES.entry in parts.js has its numbers
    rays(x, W / 2, H * 0.47, W * 0.2, 32);
    for (let k = 0; k < 3; k++)
      L(0.4 + k * 0.012, 0.9 - k * 0.022, 0.2 - k * 0.024, 0.024, ['#d9c9a8', '#e6d9bd', '#f0e6d0'][k]);
    L(0.445, 0.615, 0.11, 0.24, '#c2574a');
    L(0.452, 0.625, 0.096, 0.22, '#d46a58');
    L(0.478, 0.665, 0.044, 0.05, '#d6b45a');
    L(0.484, 0.77, 0.032, 0.055, '#5a2a26');
    L(0.436, 0.6, 0.128, 0.022, '#d6b45a');
    x.fillStyle = 'rgba(235,246,250,.92)';
    x.beginPath();
    x.arc(W / 2, H * 0.47, W * 0.068, 0, TAU);
    x.fill();
    x.save();
    x.clip();
    for (let k = 0; k < 40; k++) {
      const q = BALLS[k % 6];
      holyBall(
        x,
        W * (0.444 + (k % 8) * 0.0162 + ((k >> 3) % 2) * 0.008),
        H * (0.552 - (k >> 3) * 0.0205),
        W * 0.0088,
        ...q,
      );
    }
    x.restore();
    x.lineWidth = W * 0.004;
    x.strokeStyle = '#a87d3a';
    x.stroke();
    L(0.468, 0.365, 0.064, 0.02, '#c2574a');
    // everybody waits their turn, more or less
    for (let k = 0; k < 14; k++) {
      const s = k % 2 ? 1 : -1,
        q = 0.5 + s * (0.13 + (k >> 1) * 0.055);
      figure(x, W * q, H * (0.7 + (k % 4) * 0.012), H * (0.25 + (k % 3) * 0.012), r, { d: -s, up: r() * 0.9 });
      if (k % 3 === 0) holyBall(x, W * (q - s * 0.03), H * 0.695, W * 0.0075, ...BALLS[k % 6]);
    }
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++)
        figure(x, W * (0.5 + s * (0.09 + k * 0.075)), H * (0.2 + k * 0.045 + (k % 2) * 0.03), H * 0.15, r, {
          rot: s * 0.45,
          d: -s,
        });
    age(x, W, H, 15, 1);
    // painted ledge
    L(0, 0.975, 1, 0.025, '#a87d3a');
    L(0, 0.98, 1, 0.006, '#f0d999');
  },
  /** two woven pictures by the door. The ball in the middle of each is a target */
  tapestry(x, W, H, i) {
    const r = rng(500 + i),
      b = W * 0.09;
    x.fillStyle = '#7a2a30';
    x.fillRect(0, 0, W, H);
    x.strokeStyle = '#d6b45a';
    x.lineWidth = W * 0.012;
    x.strokeRect(b * 0.25, b * 0.25, W - b * 0.5, H - b * 0.5);
    for (let q = 0; q < 40; q++) {
      const t = q / 40,
        p = t * 4,
        e = p % 1,
        X = [e, 1, 1 - e, 0][p | 0],
        Y = [0, e, 1, 1 - e][p | 0];
      holyBall(x, b * 0.55 + X * (W - b * 1.1), b * 0.55 + Y * (H - b * 1.1), b * 0.2, ...BALLS[q % 6]);
    }
    x.save();
    x.beginPath();
    x.rect(b, b, W - 2 * b, H - 2 * b);
    x.clip();
    sky(x, W, H, i ? '#c9b48e' : '#86a6b4', '#efdcb4');
    for (let k = 0; k < 4; k++) {
      x.fillStyle = ['#93a87c', '#7b9468', '#aa9a62', '#8a7a4e'][k];
      x.beginPath();
      x.moveTo(0, H);
      for (let q = 0; q <= 16; q++) x.lineTo((q / 16) * W, H * (0.5 + k * 0.1 + Math.sin(q * 0.6 + k * 2 + i) * 0.03));
      x.lineTo(W, H);
      x.fill();
    }
    for (let k = 0; k < 60; k++) {
      x.fillStyle = ['#ebdfc4', '#c2574a', '#d6b45a'][k % 3];
      x.beginPath();
      x.arc(r() * W, H * (0.82 + r() * 0.12), W * 0.008, 0, TAU);
      x.fill();
    }
    rays(x, W / 2, H * 0.4, W * 0.36, 28);
    holyBall(x, W / 2, H * 0.4, W * 0.15, ...BALLS[i ? 1 : 0]);
    for (const s of [-1, 1]) figure(x, W * (0.5 + s * 0.27), H * 0.62, H * 0.36, r, { d: -s, up: 1.2 });
    figure(x, W * 0.5, H * 0.72, H * 0.3, r, { up: 1.4 });
    x.restore();
    // woven: fine threads both ways
    x.globalAlpha = 0.1;
    for (let q = 0; q < H; q += 4) {
      x.fillStyle = q % 8 ? '#fff' : '#2a1510';
      x.fillRect(0, q, W, 2);
    }
    for (let q = 0; q < W; q += 5) x.fillRect(q, 0, 1.5, H);
    x.globalAlpha = 1;
  },
  noballs(x, W, H) {
    x.fillStyle = '#f7efdb';
    x.fillRect(0, 0, W, H);
    x.lineWidth = W * 0.02;
    x.strokeStyle = '#8a2430';
    x.strokeRect(W * 0.04, W * 0.04, W * 0.92, H - W * 0.08);
    holyBall(x, W / 2, H * 0.4, W * 0.21);
    x.strokeStyle = '#c0392f';
    x.lineWidth = W * 0.075;
    x.beginPath();
    x.arc(W / 2, H * 0.4, W * 0.33, 0, TAU);
    x.moveTo(W * 0.27, H * 0.245);
    x.lineTo(W * 0.73, H * 0.555);
    x.stroke();
    x.fillStyle = '#8a2430';
    x.textAlign = 'center';
    x.font = `900 ${W * 0.135}px Georgia, serif`;
    x.fillText('NO PALLINE', W / 2, H * 0.79);
    x.font = `italic 700 ${W * 0.082}px Georgia, serif`;
    x.fillText('No balls. Not even one.', W / 2, H * 0.875);
  },
  guardia(x, W, H) {
    x.fillStyle = '#26397a';
    x.fillRect(0, 0, W, H);
    x.strokeStyle = '#e8b83a';
    x.lineWidth = H * 0.05;
    x.strokeRect(H * 0.07, H * 0.07, W - H * 0.14, H - H * 0.14);
    x.fillStyle = '#f4ecdc';
    x.textAlign = 'center';
    x.font = `900 ${H * 0.42}px Georgia, serif`;
    x.fillText('GUARDIA', W / 2, H * 0.55);
    x.font = `italic 700 ${H * 0.19}px Georgia, serif`;
    x.fillText('back in five minutes', W / 2, H * 0.8);
  },
  /** half of the inlaid floor, from the middle (left) to the wall (right). The other half is its mirror: see world.js */
  floor(x, W, H) {
    const r = rng(61),
      S = W / 6.7 /* pixels a metre */,
      P = ['#8e3b3f', '#4f7560', '#d9a94e', '#f1e8d6', '#5d6f86', '#b9785a'];
    x.fillStyle = '#e6dcc8';
    x.fillRect(0, 0, W, H);
    for (let k = 0; k < 260; k++) {
      // veins
      x.strokeStyle = `rgba(150,128,104,${0.05 + r() * 0.1})`;
      x.lineWidth = 1 + r() * 3;
      x.beginPath();
      let X = r() * W,
        Y = r() * H;
      x.moveTo(X, Y);
      for (let j = 0; j < 6; j++) x.lineTo((X += (r() - 0.4) * 60), (Y += (r() - 0.5) * 60));
      x.stroke();
    }
    const tri = (X, Y, w, h, n, a, b) => {
        // little triangles, the way Roman floors are made of old Roman floors
        const m = Math.max(1, Math.round((n * h) / w));
        x.fillStyle = a;
        x.fillRect(X, Y, w, h);
        x.fillStyle = b;
        for (let i = 0; i < n; i++)
          for (let j = 0; j < m; j++) {
            const p = X + (i * w) / n,
              q = Y + (j * h) / m;
            x.beginPath();
            x.moveTo(p, q + h / m);
            x.lineTo(p + w / n, q + h / m);
            x.lineTo(p + w / n / 2, q);
            x.fill();
          }
      },
      dia = (X, Y, w, h, n, a, b, c) => {
        const m = Math.max(1, Math.round((n * h) / w));
        x.fillStyle = a;
        x.fillRect(X, Y, w, h);
        for (let i = 0; i < n; i++)
          for (let j = 0; j < m; j++) {
            const p = X + ((i + 0.5) * w) / n,
              q = Y + ((j + 0.5) * h) / m,
              u = w / n / 2,
              v = h / m / 2;
            x.fillStyle = (i + j) % 2 ? b : c;
            x.beginPath();
            x.moveTo(p, q - v);
            x.lineTo(p + u, q);
            x.lineTo(p, q + v);
            x.lineTo(p - u, q);
            x.fill();
          }
      },
      disc = (X, Y, R, c) => {
        x.fillStyle = c;
        x.beginPath();
        x.arc(X, Y, R, 0, TAU);
        x.fill();
      },
      wheel = (X, Y, R, a, b, c) => {
        disc(X, Y, R, '#b9a88c');
        disc(X, Y, R * 0.985, '#f1e8d6');
        disc(X, Y, R * 0.86, a);
        const n = 24;
        for (let i = 0; i < n; i++)
          for (const [u, v, f] of [
            [0.86, 0.7, b],
            [0.7, 0.54, c],
          ]) {
            const t = (i / n) * TAU,
              w = TAU / n / 2;
            x.fillStyle = f;
            x.beginPath();
            x.moveTo(X + Math.cos(t) * R * u, Y + Math.sin(t) * R * u);
            x.lineTo(X + Math.cos(t - w) * R * v, Y + Math.sin(t - w) * R * v);
            x.lineTo(X + Math.cos(t + w) * R * v, Y + Math.sin(t + w) * R * v);
            x.fill();
          }
        disc(X, Y, R * 0.52, '#f1e8d6');
        disc(X, Y, R * 0.44, b);
        const g = x.createRadialGradient(X - R * 0.1, Y - R * 0.1, 0, X, Y, R * 0.44);
        g.addColorStop(0, 'rgba(255,255,255,.22)');
        g.addColorStop(1, 'rgba(0,0,0,.12)');
        disc(X, Y, R * 0.44, g);
      };
    // side fields: framed panels, each its own pattern
    const x0 = 1.95 * S,
      cols = [
        [x0, 1.95 * S],
        [x0 + 2.2 * S, 1.95 * S],
      ];
    let n = 0;
    for (const [X, w] of cols)
      for (let j = 0; j < 4; j++) {
        const Y = ((j + 0.06) * H) / 4,
          h = (H / 4) * 0.88,
          a = P[(n * 2) % 6],
          b = P[(n * 2 + 1 + (n >> 1)) % 6 === (n * 2) % 6 ? (n + 3) % 6 : (n * 2 + 1 + (n >> 1)) % 6];
        x.fillStyle = '#b9a88c';
        x.fillRect(X - 3, Y - 3, w + 6, h + 6);
        n % 3 === 0
          ? tri(X, Y, w, h, 7, a, b)
          : n % 3 === 1
            ? dia(X, Y, w, h, 6, '#f1e8d6', a, b)
            : tri(X, Y, w, h, 5, '#f1e8d6', a);
        const m = 0.2 * S;
        x.fillStyle = '#efe5d2';
        x.fillRect(X + m, Y + m, w - 2 * m, h - 2 * m);
        n % 2
          ? wheel(X + w / 2, Y + h / 2, w * 0.33, '#f1e8d6', a, b)
          : dia(X + m * 1.7, Y + m * 1.7, w - m * 3.4, h - m * 3.4, 4, '#f1e8d6', b, a);
        n++;
      }
    // the middle: a chain of great wheels, with a band winding round them
    x.fillStyle = '#f1e8d6';
    x.fillRect(0, 0, 1.7 * S, H);
    x.fillStyle = '#b9a88c';
    x.fillRect(1.7 * S, 0, 3, H);
    tri(1.5 * S, 0, 0.16 * S, H, 1, '#f1e8d6', '#8e3b3f');
    for (let k = 0; k <= 4; k++)
      wheel(
        0,
        (k * H) / 4,
        (k % 2 ? 0.98 : 1.32) * S,
        '#f1e8d6',
        ['#8e3b3f', '#4f7560', '#5d6f86'][k === 2 ? 2 : k % 2],
        '#d9a94e',
      );
    // joints between slabs, and four hundred years of shoes
    x.strokeStyle = 'rgba(90,70,50,.35)';
    x.lineWidth = 2;
    for (let k = 0; k <= 8; k++) {
      x.beginPath();
      x.moveTo(1.7 * S, (k * H) / 8);
      x.lineTo(W, (k * H) / 8);
      x.stroke();
    }
    for (const q of [1.85, 4.05, 6.3]) {
      x.beginPath();
      x.moveTo(q * S, 0);
      x.lineTo(q * S, H);
      x.stroke();
    }
    age(x, W, H, 71, 1.5);
  },
  /** barrel vault: painted architecture with scenes, and in the very middle, the reach */
  vault(x, W, H) {
    const r = rng(123);
    x.fillStyle = '#d9ccae';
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
        rays(x, 0, 0, h * 0.2, 24);
        holyBall(x, 0, 0, h * 0.062);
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
    age(x, W, H, 8, 2);
  },
};
