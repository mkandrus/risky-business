// A painted sky. Plain JSON goes in (time of day as colours, a sun, some clouds); a few thousand strokes come out, painted once onto a
// dome when a place loads. It also says what light and what haze the place has, so ground, people and sky always agree.
//
//   R.setSky('gold')                       one of SKIES
//   R.setSky({ ...SKIES.gold, sun: [-38, 35], clouds: { ...SKIES.gold.clouds, seed: 4 } })
import * as THREE from 'three';
import { dice, stroke } from './brush.js';
import { SKY, L, relight } from './light.js';

/** sun: [compass degrees, height]. bands: from the horizon up, [height in degrees, colour]. Everything is optional: gold fills the gaps */
export const SKIES = {
  gold: {
    sun: [-38, 35],
    bands: [
      [-4, '#e9b48d'],
      [3, '#f6cfa0'],
      [10, '#f3dcb6'],
      [20, '#b9dcd8'],
      [36, '#7cc0dc'],
      [58, '#4a9ccb'],
      [90, '#3580b8'],
    ],
    disc: '#fffbe6',
    glow: '#ffdf9c',
    clouds: {
      n: 7,
      low: 7,
      high: 24,
      size: 1.25,
      seed: 11,
      lit: '#fff3d8',
      mid: '#f9dcbd',
      shade: '#c9bcd2',
      deep: '#a5a6ca',
    },
    lit: '#ffffff',
    shade: '#ffffff',
    hazeNear: '#322f26',
    hazeFar: '#a3b4c4',
    hazeSun: '#f4c795',
    haze: 1,
    lamps: 0, // lamps baked into an old place's light picture count as light above this (0: day)
    lampTint: '#ffd9b8',
    open: 0.05, // and below this it counts as closed in
    snowlight: 0,
    snowTint: '#ffffff',
    expo: 1.75,
    rich: 0.75, // how deep the middle tones sit, 0..1
  },
  noon: {
    sun: [12, 35],
    bands: [
      [-4, '#dcd6b8'],
      [4, '#e9ecd0'],
      [16, '#a9dbe2'],
      [36, '#68b8de'],
      [90, '#2f7fc0'],
    ],
    clouds: {
      n: 8,
      low: 8,
      high: 30,
      size: 0.9,
      seed: 5,
      lit: '#ffffff',
      mid: '#e6e2f0',
      shade: '#a8b2dc',
      deep: '#7f8fc6',
    },
    lit: '#fffaf0',
    hazeNear: '#647365',
    hazeFar: '#a8bfcd',
    hazeSun: '#efe0b8',
    expo: 1.8,
    rich: 0.6,
  },
  night: {
    sun: [-115, 42],
    bands: [
      [-4, '#5b2a5c'],
      [8, '#452a63'],
      [24, '#2b2458'],
      [52, '#1a1b45'],
      [90, '#121436'],
    ],
    disc: '#fff6da',
    glow: '#6a5aa8',
    stars: 260,
    clouds: {
      n: 7,
      low: 8,
      high: 28,
      size: 1,
      seed: 3,
      lit: '#7b5a9c',
      mid: '#573f82',
      shade: '#3a2f6a',
      deep: '#2a2556',
    },
    lit: '#b9b4ff',
    shade: '#cfc6f2',
    hazeNear: '#2a2450',
    hazeFar: '#46305f',
    hazeSun: '#6b3f6d',
    haze: 1.5,
    lamps: 0.07,
    lampTint: '#ffb9a8',
    open: 0.012,
    expo: 2.1,
    rich: 0.1,
  },
  /** a clear cold afternoon: the sun low and warm, everything out of it blue */
  winter: {
    sun: [-52, 17],
    bands: [
      [-4, '#f6cdb8'],
      [3, '#fbdcc0'],
      [9, '#f6e8d6'],
      [17, '#cfe7ee'],
      [34, '#9ad3ec'],
      [58, '#68b4e4'],
      [90, '#4a97d2'],
    ],
    disc: '#fffdf0',
    glow: '#fff0cf',
    halo: 0.1,
    round: true, // one clean sun: a disc and two pale rings, no strokes round it
    clouds: {
      n: 4,
      low: 5,
      high: 13,
      size: 0.75,
      seed: 23,
      clear: 38, // degrees round the sun without a cloud
      lit: '#fffaf2',
      mid: '#fbe0d6',
      shade: '#c3c4e8',
      deep: '#a3afe0',
    },
    lit: '#fffaf0',
    shade: '#d4daff',
    hazeNear: '#5b6188',
    hazeFar: '#a9b6e0',
    hazeSun: '#ffd0a4',
    haze: 1.1,
    lamps: 0,
    open: 0.05,
    snowlight: 0.88, // how much the snow lights up what is out of the sun
    snowTint: '#c6ced0',
    expo: 1.75,
    rich: 0.62,
  },
  inside: {
    sun: [-65, 48],
    bands: [
      [-4, '#e6d3ae'],
      [12, '#d8e2cf'],
      [30, '#8fcbe0'],
      [90, '#3c86bd'],
    ],
    clouds: {
      n: 6,
      low: 10,
      high: 30,
      size: 0.9,
      seed: 8,
      lit: '#fff7e2',
      mid: '#f3d6bf',
      shade: '#b7a8d6',
      deep: '#8d90c8',
    },
    shade: '#ffeeda',
    hazeNear: '#6a5a48',
    hazeFar: '#b79a72',
    hazeSun: '#e8c48a',
    haze: 0.6,
    lamps: 0.13,
    lampTint: '#ffe2c0',
    open: 0.06,
    expo: 2.6,
    rich: 0.5,
  },
};
/** which sky the old places get, until their own data says so */
export const PLACE_SKY = {
  valparaiso: 'gold',
  snowhouse: 'winter',
  perugia: { ...SKIES.noon, open: 0.12 },
  bangkok: 'night',
  chapel: 'inside',
};
const W = 4096,
  H = 1024,
  LOW = -4,
  PX = W / 360; // pixels in a degree, both ways
const mix = (a, b, k) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
    A = p(a),
    B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); // prettier-ignore
};
const bandAt = (b, e) => {
  if (e <= b[0][0]) return b[0][1];
  for (let i = 1; i < b.length; i++)
    if (e <= b[i][0]) return mix(b[i - 1][1], b[i][1], (e - b[i - 1][0]) / (b[i][0] - b[i - 1][0]));
  return b.at(-1)[1];
};
/** paints onto a canvas. az 0..360 left to right, height LOW..90 bottom to top */
function painting(d) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d'),
    r = dice((d.clouds?.seed || 1) * 77 + 5),
    Y = (e) => H - (e - LOW) * PX,
    X = (a) => (((a % 360) + 360) % 360) * PX;
  /** a stroke in degrees, repeated where the picture joins up */
  const dab = (a, e, len, wide, ang, color, o = {}) => {
    const k = 1 / Math.max(0.25, Math.cos((e * Math.PI) / 180)),
      px = X(a),
      R = len * PX * k,
      s = (r() * 1e9) | 0;
    for (const q of [0, -W, W]) {
      if (px + q < -R || px + q > W + R) continue;
      x.save();
      x.translate(px + q, Y(e));
      x.scale(k, 1);
      x.strokeStyle = color;
      stroke(x, dice(s), 0, 0, len * PX, wide * PX, ang, o);
      x.restore();
    }
  };
  const [sa, se] = d.sun;
  for (let y = 0; y < H; y++) {
    x.fillStyle = bandAt(d.bands, 90 - (y / H) * (90 - LOW));
    x.fillRect(0, y, W, 1);
  }
  // the air: wide, lazy strokes that pull neighbouring colours into each other
  for (let i = 0; i < 1500; i++) {
    const e = LOW + r() ** 1.25 * (88 - LOW),
      a = r() * 360,
      da = Math.abs(((a - sa + 540) % 360) - 180),
      g = Math.max(0, 1 - Math.hypot(da * Math.cos((e * Math.PI) / 180), e - se) / (d.halo || 34));
    dab(
      a,
      e,
      9 + r() * 15,
      1.1 + r() * 2.2,
      (r() - 0.5) * 0.3,
      mix(bandAt(d.bands, e + (r() - 0.5) * 9), d.glow, g * g * 0.75),
      { dry: 0.08 },
    );
  }
  if (d.stars)
    for (let i = 0; i < d.stars; i++) {
      const e = 14 + r() * 74;
      dab(r() * 360, e, 0.12 + r() ** 3 * 0.4, 0.14 + r() * 0.12, r() * 3, mix('#cfc8ff', '#fff4d8', r()), {
        dry: 0,
        hairs: 3,
      });
    }
  // sun
  if (d.round)
    for (const [R, k] of [
      [6.4, 0.45],
      [4, 0.8],
      [2.1, 0],
    ]) {
      // prettier-ignore
      x.fillStyle = k ? mix(bandAt(d.bands, se), d.glow, k) : d.disc;
      for (const q of [0, -W, W]) {
        x.beginPath();
        x.ellipse(X(sa) + q, Y(se), (R * PX) / Math.cos((se * Math.PI) / 180), R * PX, 0, 0, 7);
        x.fill();
      }
    }
  for (const [R, k] of d.round ? [] : [[7.5, 0.35], [5, 0.62], [3.4, 0.85]]) // prettier-ignore
    for (let i = 0; i < 22; i++) {
      const a = r() * 6.283,
        q = Math.sqrt(r()) * R;
      dab(sa + Math.cos(a) * q / Math.cos((se * Math.PI) / 180), se + Math.sin(a) * q, R * 0.8, R * 0.24, a + 1.57, mix(bandAt(d.bands, se), d.glow, k), { dry: 0.1 }); // prettier-ignore
    }
  for (let i = 0; i < (d.round ? 0 : 14); i++)
    dab(sa + (r() - 0.5) * 0.5, se + (r() - 0.5) * 1.6, 2.3, 0.7, (r() - 0.5) * 0.4, d.disc, { dry: 0.15, taper: 1 });
  // clouds: far ones first, each a heap of puffs on a flat floor
  const C = d.clouds;
  for (let i = 0; i < (C?.n || 0); i++) {
    let a = (i + 0.2 + r() * 0.6) * (360 / C.n);
    const off = ((a - sa + 540) % 360) - 180;
    if (C.clear && Math.abs(off) < C.clear) a += Math.sign(off) * (C.clear - Math.abs(off));
    const t = r(),
      base = C.low + (C.high - C.low) * t * t,
      S = C.size * (0.75 + r() * 0.8),
      wide = (15 + r() * 15) * S,
      tall = (7 + r() * 9) * S,
      side = ((sa - a + 540) % 360) - 180 > 0 ? 1 : -1,
      far = 0.24 + 0.3 * (1 - t);
    const tone = (k) => mix(k, bandAt(d.bands, base), far),
      ps = [];
    const n = 7 + Math.round(r() * 6);
    for (let k = 0; k < n; k++) {
      const u = ((k + 0.5) / n) * 2 - 1,
        h = Math.sqrt(Math.max(0, 1 - Math.abs(u + side * 0.12) ** 2.2)) * (0.55 + r() * 0.5);
      ps.push([a + (u * wide) / 2, base + tall * h * 0.52, Math.max(1.4, tall * (0.2 + 0.28 * h))]);
    }
    ps.sort((p, q) => q[1] - p[1]);
    for (const [pa, pe, R] of ps) {
      const put = (m, dx, dy, size, col, ln) => {
        for (let q = 0; q < m; q++) {
          const g = r() * 6.283,
            f = Math.sqrt(r()) * size * R,
            ax = Math.cos(g) * f + dx * R,
            ay = Math.sin(g) * f + dy * R,
            e = Math.max(base - 0.2 + r() * 0.5, pe + ay);
          dab(pa + ax, e, R * ln, R * ln * 0.42, (r() - 0.5) * 1.1 - ax * 0.08, tone(col), { dry: 0.08, taper: 0.8 });
        }
      };
      put(16, 0, 0, 0.72, C.shade, 0.95);
      put(12, side * 0.16, 0.24, 0.56, C.mid, 0.8);
      put(11, side * 0.3, 0.46, 0.4, C.lit, 0.66);
    }
    // the floor: long, quiet, cool
    for (let q = 0; q < 9; q++)
      dab(a + (r() - 0.5) * wide * 0.95, base - 0.3 + r() * tall * 0.16, wide * (0.16 + r() * 0.2), 0.5 + r() * 0.8, 0, tone(r() < 0.6 ? C.shade : C.deep), { dry: 0.1 }); // prettier-ignore
    for (let q = 0; q < 3; q++) dab(a + (r() - 0.5) * wide * 1.7, base + (r() - 0.6) * tall * 0.5, wide * 0.3, 0.45, 0, tone(C.mid), { dry: 0.12 }); // prettier-ignore
  }
  return c;
}
const vert =
    'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 800., 1.); gl_Position = p.xyww; gl_Position.z *= .99999; }',
  frag = /* glsl */ `uniform sampler2D uSky; varying vec3 vD;
void main() { vec3 d = normalize(vD); float e = asin(clamp(d.y, -1., 1.)) * 57.29578, a = atan(d.x, d.z) / 6.2831853;
  vec2 g = vec2(fract(a), 0.); float v = (max(e, ${LOW}.) + ${-LOW}.) / ${90 - LOW}.;
  vec2 dx = vec2(dFdx(d.x * d.z), dFdx(v)), dy = vec2(dFdy(d.x * d.z), dFdy(v)); float k = max(length(dFdx(d)), length(dFdy(d))) / 6.2832;
  gl_FragColor = vec4(textureGrad(uSky, vec2(g.x, v), vec2(k, 0.), vec2(0., k * 4.)).rgb, 1.); }`;
export class Sky {
  constructor() {
    this.mesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1, 3),
      new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { uSky: { value: null } }, side: THREE.BackSide, depthWrite: false }), // prettier-ignore
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
    this.mesh.name = 'sky';
  }
  /** json: a name from SKIES, or an object like one of them */
  set(json, sun) {
    const g = SKIES.gold,
      d = typeof json === 'string' ? { ...g, ...SKIES[json] } : { ...g, ...json };
    d.clouds = d.clouds && { ...g.clouds, ...d.clouds };
    if (sun)
      d.sun = [(Math.atan2(sun[0], sun[2]) * 180) / Math.PI, (Math.asin(sun[1] / Math.hypot(...sun)) * 180) / Math.PI];
    this.data = d;
    const u = this.mesh.material.uniforms.uSky,
      key = JSON.stringify([d.sun, d.bands, d.clouds, d.disc, d.glow, d.stars]);
    if (key !== this.key || !u.value) {
      this.key = key;
      u.value?.dispose();
      const t = (u.value = new THREE.CanvasTexture(painting(d)));
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      t.onUpdate = () => {
        t.image.width = t.image.height = 1; // it lives on the graphics card now
        t.onUpdate = null;
      };
    }
    const [a, e] = d.sun.map((v) => (v * Math.PI) / 180);
    SKY.sun.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    for (const k of [
      'lit',
      'shade',
      'hazeNear',
      'hazeFar',
      'hazeSun',
      'haze',
      'lamps',
      'lampTint',
      'open',
      'snowlight',
      'snowTint',
      'depth',
      'hue',
    ])
      SKY[k] = d[k] ?? (k === 'depth' || k === 'hue' ? 1 : undefined); // how deep and how violet the shade is here
    SKY.lo = bandAt(d.bands, 6);
    SKY.mid = bandAt(d.bands, 24);
    SKY.hi = bandAt(d.bands, 60);
    relight();
    return d;
  }
}
export const skyLight = L;
