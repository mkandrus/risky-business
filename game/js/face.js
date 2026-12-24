// Drawn faces, redrawn live. Every number eases toward the current mood, so expressions melt into each other.
import { THREE } from './render.js';
import { damp, clamp, lerp, TAU } from './util.js';
//            open  low  browY browA  mouth      w    o
const MOOD = {
  calm: [0.82, 0, 0, 0, 'line', 0.34, 0],
  happy: [0.85, 0.25, 0.1, -0.05, 'smile', 0.52, 0],
  smirk: [0.66, 0.15, 0.05, 0.12, 'smirk', 0.42, 0],
  focus: [0.58, 0.3, -0.55, 0.42, 'tongue', 0.3, 0.3],
  ready: [1.0, 0, 0.25, 0.1, 'small', 0.22, 0.2],
  chase: [1.02, 0, -0.25, 0.45, 'teeth', 0.56, 0.55],
  wow: [1.22, 0, 0.85, -0.1, 'o', 0.3, 1],
  joy: [0, 0, 0.55, -0.15, 'grin', 0.72, 1],
  sad: [0.7, 0.1, 0.2, -0.75, 'frown', 0.4, 0],
  pain: [0, 0, -0.35, 0.6, 'teeth', 0.46, 0.35],
  shock: [1.28, 0, 1, -0.35, 'o', 0.4, 1.3],
  stern: [0.62, 0.15, -0.35, 0.5, 'frown', 0.32, 0],
};
export const MOODS = Object.keys(MOOD);
const WHO = {
  you: {
    iris: '#5b3a22',
    lash: '#1d1412',
    brow: '#241815',
    lip: '#7a3b30',
    bw: 13,
    sleepy: 0.14,
    skin: '#d79c74',
    plaster: 1,
  },
  juno: {
    iris: '#2f7f86',
    lash: '#1b1220',
    brow: '#a8587a',
    lip: '#a53d4c',
    bw: 8,
    liner: '#ff5d9a',
    wing: 1,
    big: 1.08,
    mole: 1,
    skin: '#e8b591',
  },
  teo: {
    iris: '#4a2d16',
    lash: '#160e0b',
    brow: '#1f1411',
    lip: '#5e2c22',
    bw: 14,
    gap: 1,
    big: 0.98,
    skin: '#b9794f',
    tash: 1,
  },
  guard: {
    iris: '#4a6470',
    lash: '#241c18',
    brow: '#4a3b32',
    lip: '#7c4538',
    bw: 16,
    sleepy: 0.12,
    big: 0.82,
    skin: '#e2ae88',
    stache: 1,
  },
};
export class Face {
  /** id: one of the crew, or a whole description for somebody else (see locals.js), drawn smaller */
  constructor(id) {
    this.w = typeof id === 'object' ? id : WHO[id];
    const c = (this.c = document.createElement('canvas'));
    c.width = c.height = typeof id === 'object' && !id.hiRes ? 256 : 512;
    this.x = c.getContext('2d');
    this.x.scale(c.width / 512, c.width / 512);
    this.tex = new THREE.CanvasTexture(c);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
    this.p = [...MOOD.calm];
    this.mood = 'calm';
    this.gx = 0;
    this.gy = 0;
    this.blink = 1 + Math.random() * 3;
    this.bk = 0;
    this.acc = 0;
    this.t = Math.random() * 9;
    this.draw();
  }
  set(m) {
    if (MOOD[m]) this.mood = m;
  }
  update(dt, gx, gy) {
    const T = MOOD[this.mood],
      p = this.p,
      k = this.mood === 'joy' || this.mood === 'shock' || this.mood === 'pain' ? 26 : 15;
    this.t += dt;
    for (const i of [0, 1, 2, 3, 5, 6]) p[i] = damp(p[i], T[i], k, dt);
    p[4] = T[4];
    this.gx = damp(this.gx, clamp(gx, -1, 1), 22, dt);
    this.gy = damp(this.gy, clamp(gy, -1, 1), 22, dt);
    this.blink -= dt;
    if (this.blink < 0) {
      this.bk = 1;
      this.blink = 0.12 + (Math.random() < 0.2 ? 0.15 : 1.6 + Math.random() * 3.4);
    }
    this.bk = Math.max(0, this.bk - dt * 8.5);
    this.acc += dt;
    if (this.acc < 1 / 30) return;
    this.acc = 0;
    const key = [p[0], p[1], p[2], p[3], p[5], p[6], this.gx, this.gy, this.bk].map((v) => (v * 40) | 0).join() + p[4];
    if (key !== this.key) {
      this.key = key;
      this.draw();
    }
  }
  draw() {
    const { x, w, p } = this,
      big = (w.big || 1) * 1.12;
    x.clearRect(0, 0, 512, 512);
    x.lineCap = x.lineJoin = 'round';
    const joy = this.mood === 'joy',
      pain = this.mood === 'pain';
    const bl = Math.sin(Math.min(1, this.bk) * Math.PI);
    const open = Math.max(0, p[0] - (w.sleepy || 0)) * (1 - bl);
    // warm cheeks
    for (const s of [-1, 1]) {
      const g = x.createRadialGradient(256 + s * 128, 300, 2, 256 + s * 128, 300, 52);
      g.addColorStop(0, `rgba(225,80,70,${0.34 + (joy ? 0.16 : 0)})`);
      g.addColorStop(1, 'rgba(225,80,70,0)');
      x.fillStyle = g;
      x.fillRect(256 + s * 128 - 60, 240, 120, 120);
    }
    for (const s of [-1, 1]) {
      const X = 256 + s * 100,
        Y = 214,
        W = 41 * big,
        H = 45 * big * open,
        lo = 36 * big * open * (1 - p[1] * 0.7);
      if (open < 0.1) {
        x.strokeStyle = w.lash;
        x.lineWidth = 11;
        x.beginPath();
        if (joy) {
          x.moveTo(X - W, Y + 13);
          x.quadraticCurveTo(X, Y - 32, X + W, Y + 13);
        } else if (pain) {
          x.lineWidth = 14;
          x.moveTo(X + s * W * 1.05, Y - 24);
          x.lineTo(X - s * W * 0.75, Y + 3);
          x.lineTo(X + s * W * 1.05, Y + 27);
        } else {
          x.moveTo(X - W, Y + 6);
          x.quadraticCurveTo(X, Y + 22, X + W, Y + 6);
        }
        x.stroke();
      } else {
        const eye = () => {
          x.beginPath();
          x.moveTo(X - W, Y + 5);
          x.bezierCurveTo(X - W * 0.92, Y - H * 1.22, X + W * 0.92, Y - H * 1.22, X + W, Y + 5);
          x.bezierCurveTo(X + W * 0.8, Y + lo * 1.18, X - W * 0.8, Y + lo * 1.18, X - W, Y + 5);
        };
        if (w.liner) {
          x.strokeStyle = w.liner;
          x.lineWidth = 21;
          x.beginPath();
          x.moveTo(X - W, Y);
          x.bezierCurveTo(X - W * 0.92, Y - H * 1.34, X + W * 0.92, Y - H * 1.34, X + W, Y);
          x.stroke();
        }
        x.save();
        eye();
        x.fillStyle = '#fcf8f1';
        x.fill();
        x.clip();
        const ix = X + this.gx * 15,
          iy = Y - 3 - this.gy * 13,
          r = 29 * big * (this.mood === 'shock' ? 0.72 : 1);
        x.fillStyle = w.lash;
        x.beginPath();
        x.arc(ix, iy, r + 3, 0, TAU);
        x.fill();
        const g = x.createRadialGradient(ix, iy + 10, 3, ix, iy, r);
        g.addColorStop(0, '#fff4c8');
        g.addColorStop(0.35, w.iris);
        g.addColorStop(1, w.iris);
        x.fillStyle = g;
        x.beginPath();
        x.arc(ix, iy, r, 0, TAU);
        x.fill();
        x.fillStyle = '#0d0809';
        x.beginPath();
        x.arc(ix, iy, r * 0.52, 0, TAU);
        x.fill();
        x.fillStyle = 'rgba(30,15,20,.22)';
        x.fillRect(X - 60, Y - H * 1.2, 120, H * 0.52);
        x.fillStyle = '#fff';
        x.beginPath();
        x.arc(ix - 10, iy - 12, 8.5, 0, TAU);
        x.fill();
        x.beginPath();
        x.arc(ix + 9, iy + 11, 4, 0, TAU);
        x.fill();
        x.restore();
        x.strokeStyle = w.lash;
        x.lineWidth = 12;
        x.beginPath();
        x.moveTo(X - W, Y + 5);
        x.bezierCurveTo(X - W * 0.92, Y - H * 1.22, X + W * 0.92, Y - H * 1.22, X + W, Y + 5);
        x.stroke();
        if (w.wing) {
          x.lineWidth = 9;
          x.beginPath();
          x.moveTo(X + s * W, Y + 3);
          x.lineTo(X + s * (W + 17), Y - 13);
          x.stroke();
        }
        x.lineWidth = 3;
        x.beginPath();
        x.moveTo(X - W * 0.55, Y + 4 + lo * 0.78);
        x.quadraticCurveTo(X, Y + 5 + lo * 0.98, X + W * 0.55, Y + 4 + lo * 0.78);
        x.stroke();
      }
      const by = Y - 66 * big - p[2] * 24 + (joy ? -4 : 0),
        ba = p[3] * 25;
      x.strokeStyle = w.brow;
      x.lineWidth = w.bw;
      x.beginPath();
      x.moveTo(X - s * 42, by + ba);
      x.quadraticCurveTo(X - s * 2, by - 15 + ba * 0.1, X + s * 42, by + 2 - ba * 0.5);
      x.stroke();
    }
    const my = 372,
      mw = 100 * p[5],
      o = clamp(p[6], 0, 1.4),
      M = p[4];
    x.strokeStyle = w.lip;
    x.lineWidth = 8;
    const inside = (f, teeth = 1, tongue = 1) => {
      x.save();
      x.beginPath();
      f();
      x.closePath();
      x.fillStyle = '#47161d';
      x.fill();
      x.clip();
      if (tongue) {
        x.fillStyle = '#e8717a';
        x.beginPath();
        x.ellipse(256, my + 34 + 16 * o, mw * 0.62, 22, 0, 0, TAU);
        x.fill();
      }
      if (teeth) {
        x.fillStyle = '#fffaf0';
        x.fillRect(256 - mw - 8, my - 30, mw * 2 + 16, 30 + 9 * o);
        if (w.gap) {
          x.fillStyle = '#47161d';
          x.fillRect(252, my - 30, 7, 30 + 9 * o);
        }
      }
      x.restore();
      x.beginPath();
      f();
      x.closePath();
      x.stroke();
    };
    if (M === 'line') {
      x.beginPath();
      x.moveTo(256 - mw, my);
      x.quadraticCurveTo(256, my + 7, 256 + mw, my - 2);
      x.stroke();
    }
    if (M === 'small') {
      x.fillStyle = '#47161d';
      x.beginPath();
      x.ellipse(256, my, 13, 9, 0, 0, TAU);
      x.fill();
      x.stroke();
    }
    if (M === 'smile') {
      x.beginPath();
      x.moveTo(256 - mw, my - 8);
      x.quadraticCurveTo(256, my + 30, 256 + mw, my - 8);
      x.stroke();
    }
    if (M === 'smirk') {
      x.beginPath();
      x.moveTo(256 - mw, my + 4);
      x.quadraticCurveTo(256 + 10, my + 16, 256 + mw * 1.1, my - 16);
      x.stroke();
    }
    if (M === 'frown') {
      x.beginPath();
      x.moveTo(256 - mw, my + 11);
      x.quadraticCurveTo(256, my - 16, 256 + mw, my + 11);
      x.stroke();
    }
    if (M === 'grin')
      inside(() => {
        x.moveTo(256 - mw, my - 14);
        x.quadraticCurveTo(256, my + 2, 256 + mw, my - 14);
        x.quadraticCurveTo(256 + mw * 0.72, my + 62 * o, 256, my + 62 * o);
        x.quadraticCurveTo(256 - mw * 0.72, my + 62 * o, 256 - mw, my - 14);
      });
    if (M === 'o') inside(() => x.ellipse(256, my + 6, 24 + 6 * o, 14 + 21 * o, 0, 0, TAU), 0);
    if (M === 'teeth') {
      const h = 15 + 9 * o;
      x.save();
      x.beginPath();
      x.roundRect(256 - mw, my - h, mw * 2, h * 2, 12);
      x.fillStyle = '#fffaf0';
      x.fill();
      x.clip();
      x.lineWidth = 3;
      x.strokeStyle = '#b98a80';
      for (let i = -4; i < 5; i++) {
        x.beginPath();
        x.moveTo(256 + i * 16, my - h);
        x.lineTo(256 + i * 16, my + h);
        x.stroke();
      }
      x.beginPath();
      x.moveTo(256 - mw, my);
      x.lineTo(256 + mw, my);
      x.stroke();
      x.restore();
      x.beginPath();
      x.roundRect(256 - mw, my - h, mw * 2, h * 2, 12);
      x.stroke();
    }
    if (M === 'tongue') {
      x.beginPath();
      x.moveTo(256 - mw, my);
      x.quadraticCurveTo(256, my + 6, 256 + mw * 1.2, my - 6);
      x.stroke();
      x.fillStyle = '#ec7681';
      x.beginPath();
      x.ellipse(256 + mw * 0.72, my + 11, 14, 17, -0.25, 0, TAU);
      x.fill();
      x.lineWidth = 5;
      x.stroke();
    }
    if (w.mole) {
      x.fillStyle = '#5b2f28';
      x.beginPath();
      x.arc(330, 330, 5.5, 0, TAU);
      x.fill();
    }
    if (w.freckles) {
      x.fillStyle = 'rgba(122,64,42,.52)';
      for (const [fx, fy, fr] of [
        [152, 286, 3.6],
        [170, 296, 3.2],
        [186, 284, 3.4],
        [204, 294, 2.8],
        [238, 286, 2.6],
        [274, 288, 2.6],
        [308, 294, 2.8],
        [326, 284, 3.4],
        [342, 296, 3.2],
        [360, 286, 3.6],
      ]) {
        x.beginPath();
        x.arc(fx, fy, fr, 0, TAU);
        x.fill();
      }
    }
    if (w.tash) {
      x.strokeStyle = 'rgba(31,20,17,.55)';
      x.lineWidth = 5;
      for (let i = -5; i <= 5; i++) {
        x.beginPath();
        x.moveTo(256 + i * 9, my - 31);
        x.lineTo(256 + i * 10, my - 23);
        x.stroke();
      }
    }
    if (w.stache) {
      x.fillStyle = w.stache === 1 ? '#4a3b32' : w.stache;
      x.beginPath();
      x.moveTo(256, my - 40);
      x.bezierCurveTo(300, my - 44, 336, my - 14, 344, my - 26);
      x.bezierCurveTo(334, my + 4, 286, my - 6, 256, my - 16);
      x.bezierCurveTo(226, my - 6, 178, my + 4, 168, my - 26);
      x.bezierCurveTo(176, my - 14, 212, my - 44, 256, my - 40);
      x.fill();
    }
    if (w.old) {
      /* laughter lines, and the ones thinking leaves */
      x.strokeStyle = `rgba(92,48,34,${0.42 * w.old})`;
      x.lineWidth = 5;
      for (const s of [-1, 1]) {
        for (const [a, b, c, d] of [
          [150, 196, 172, 188],
          [152, 214, 176, 216],
          [150, 232, 170, 242],
        ]) {
          x.beginPath();
          x.moveTo(256 + s * a, b);
          x.lineTo(256 + s * c, d);
          x.stroke();
        }
        x.beginPath();
        x.moveTo(256 + s * 62, 306);
        x.quadraticCurveTo(256 + s * 100, 330, 256 + s * 100, 372);
        x.stroke();
        x.beginPath();
        x.moveTo(256 + s * 66, 268);
        x.quadraticCurveTo(256 + s * 100, 286, 256 + s * 134, 266);
        x.stroke();
      }
      for (const y of [96, 116]) {
        x.beginPath();
        x.moveTo(190, y);
        x.quadraticCurveTo(256, y - 10, 322, y);
        x.stroke();
      }
    }
    if (w.plaster) {
      x.save();
      x.translate(148, 318);
      x.rotate(-0.45);
      x.fillStyle = '#f7c9a4';
      x.beginPath();
      x.roundRect(-36, -12, 72, 24, 10);
      x.fill();
      x.fillStyle = '#e9a97c';
      x.fillRect(-13, -12, 26, 24);
      x.restore();
    }
    this.tex.needsUpdate = true;
  }
}
