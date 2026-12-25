// Painted snow. Large clean shapes: warm where the low sun lies on it, blue-violet out of it, one brighter tone on slopes that face the sun.
// No grain, no glints. What people and cars did to it (tracks.js) is cut out of it as shapes with one hard edge, and the sun decides which
// side of a footprint is dark: the wall towards the sun throws its shadow into it, the rest of the floor is lit.
//   paint({ kind: 'snow', vertexColors: true })     the colour given only tints it: white is fresh snow, a cooler one is trodden or icy snow
import * as THREE from 'three';
import { define, T, onTune } from '../tuning.js';
import { hex } from './palette.js';

define(
  'snow',
  'Snow',
  {
    lit: ['#f5f0f8', 'color', 'In the sun'],
    slab: ['#fff9f0', 'color', 'Slopes that face the sun'],
    edge: ['#ffe6d8', 'color', 'Where the sun just ends'],
    shade: ['#a8b8f5', 'color', 'Out of the sun'],
    deep: ['#747ad6', 'color', 'Closed in'],
    press: ['#e6daf0', 'color', 'Bottom of a footprint, in the sun'],
    bare: ['#a2a4b0', 'color', 'Paving and road where the snow is gone, in the sun'],
    ice: ['#d3ecfa', 'color', 'Packed snow, in the sun'],
    iceShade: ['#8aa7ef', 'color', 'Packed snow, out of the sun'],
    shine: ['#f7fdff', 'color', 'Gloss on packed snow'],
    lip: [0.07, 0, 0.25, 'How deep tracks look', 'm'],
  },
  { note: 'Never whiter than this on a large area: it is most of the picture.' },
);
const v3 = () => ({ value: new THREE.Vector3() }),
  none = () => {
    const t = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    t.needsUpdate = true;
    return t;
  };
export const SNOW = {
  uSnA: v3(),
  uSnB: v3(),
  uSnC: v3(),
  uSnD: v3(),
  uSnP: v3(),
  uSnE: v3(),
  uSnI: v3(),
  uSnJ: v3(),
  uSnH: v3(),
  // packed snow, see packed(): r the shape, g the gloss on it, b where it runs down a hill
  uIce: { value: none() },
  uIceA: { value: new THREE.Vector4(1e6, 1e6, 0, 0) },
  uSnLip: { value: 0.07 },
  // two drawings of the ground, see Tracks.done(): r pressed in, g heaped up, b wheels went here, a bare ground
  uTr0: { value: none() },
  uTr1: { value: none() },
  uTa0: { value: new THREE.Vector4(1e6, 1e6, 0, 0) },
  uTa1: { value: new THREE.Vector4(1e6, 1e6, 0, 0) },
  uTg0: v3(),
  uTg1: v3(),
};
const tune = () => {
  for (const [u, k] of [['uSnA', 'lit'], ['uSnB', 'slab'], ['uSnC', 'shade'], ['uSnD', 'deep'], ['uSnP', 'press'], ['uSnE', 'edge'], ['uSnI', 'ice'], ['uSnJ', 'iceShade'], ['uSnH', 'shine'], ['uTg0', 'bare'], ['uTg1', 'bare']]) SNOW[u].value.set(...hex(T.snow[k])); // prettier-ignore
  SNOW.uSnLip.value = T.snow.lip;
};
tune();
onTune(tune);
/** another place: whatever was drawn on the last one's ground is gone */
export function clearTracks() {
  for (const i of [0, 1]) {
    SNOW['uTr' + i].value.dispose();
    SNOW['uTr' + i].value = none();
    SNOW['uTa' + i].value.set(1e6, 1e6, 0, 0);
  }
  SNOW.uIce.value.dispose();
  SNOW.uIce.value = none();
  SNOW.uIceA.value.set(1e6, 1e6, 0, 0);
}
/** Packed snow is slippery, so it must be seen: every solid whose surface is made of `ice` (physics.js) becomes one pale blue shape on the snow
 *  over it, with a trodden edge and a few long clean gloss strokes. d: a loaded place, { col, more, surf }; cf: its entry in places.js, which may
 *  make a surface ice (skins) or lay deep snow over it (patches) */
export function packed(d, cf = {}) {
  const T = [],
    ice = (c) => (cf.skins?.[c.s] || d.surf?.[c.s]?.mat) === 'ice';
  for (const c of [...(d.col || []), ...(d.more || [])]) {
    if (!ice(c)) continue;
    if (c.t === 'box') {
      const [x, , z] = c.c,
        k = Math.cos(c.r?.[0] || 0),
        s = Math.sin(c.r?.[0] || 0),
        q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * c.h[0] * k + b * c.h[2] * s, z - a * c.h[0] * s + b * c.h[2] * k]); // prettier-ignore
      q.lean = Math.abs(c.r?.[1] || 0) + Math.abs(c.r?.[2] || 0) > 0.03;
      T.push(q);
    } else if (c.t === 'mesh') {
      const P = (i) => [c.v[i * 3], c.v[i * 3 + 2]];
      for (let i = 0; i < c.i.length; i += 3) {
        const t = [P(c.i[i]), P(c.i[i + 1]), P(c.i[i + 2])],
          y = [0, 1, 2].map((k) => c.v[c.i[i + k] * 3 + 1]);
        t.lean = Math.max(...y) - Math.min(...y) > 0.04;
        T.push(t);
      }
    }
  }
  if (!T.length) return;
  const X = T.flat().map((p) => p[0]),
    Z = T.flat().map((p) => p[1]),
    low = (a) => a.reduce((m, v) => Math.min(m, v), 1e9),
    high = (a) => a.reduce((m, v) => Math.max(m, v), -1e9),
    x0 = low(X) - 1,
    z0 = low(Z) - 1,
    w = high(X) + 1 - x0,
    h = high(Z) + 1 - z0,
    px = Math.min(32, 2048 / Math.max(w, h)),
    W = Math.ceil(w * px),
    H = Math.ceil(h * px),
    sheet = () => {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, H);
      return g;
    },
    a = sheet(),
    b = sheet();
  a.fillStyle = a.strokeStyle = '#fff';
  a.lineWidth = 2;
  for (const t of T) {
    a.beginPath();
    t.forEach((p, i) => (i ? a.lineTo : a.moveTo).call(a, (p[0] - x0) * px, (p[1] - z0) * px));
    a.closePath();
    a.fill();
    a.stroke();
  }
  // deep snow lies on top of it again
  a.fillStyle = '#000';
  for (const p of cf.patches?.ground || []) if (p[4] === 'powder') a.fillRect((p[0] - x0) * px, (p[1] - z0) * px, (p[2] - p[0]) * px, (p[3] - p[1]) * px); // prettier-ignore
  // a soft copy of it, cut again where a slow wave says: a straight edge becomes bays and tongues as long as a step
  b.filter = `blur(${(0.3 * px).toFixed(1)}px)`;
  b.drawImage(a.canvas, 0, 0);
  b.filter = 'none';
  const A = b.getImageData(0, 0, W, H).data,
    o = new Uint8Array(W * H * 4),
    wave = (x, z) =>
      Math.sin(x * 2.1 + Math.sin(z * 1.3) * 1.7) * 0.5 + Math.sin(z * 2.7 + x * 0.9 + Math.sin(x * 1.9) * 1.2) * 0.5;
  for (let j = 0, k = 0; j < H; j++)
    for (let i = 0; i < W; i++, k += 4) {
      const v = A[k] / 255;
      o[k] = v < 0.02 || v > 0.98 ? v * 255 : Math.max(0, Math.min(1, 0.5 + (v - 0.5) * 1.6 + wave(x0 + i / px, z0 + j / px) * 0.42 * (1 - Math.abs(v * 2 - 1)))) * 255; // prettier-ignore
    }
  // where it runs down a hill
  a.fillStyle = '#000';
  a.fillRect(0, 0, W, H);
  a.fillStyle = '#fff';
  a.lineWidth = 0.8 * px; // over the seam between the slope and the flat
  for (const t of T) {
    if (!t.lean) continue;
    a.beginPath();
    t.forEach((p, i) => (i ? a.lineTo : a.moveTo).call(a, (p[0] - x0) * px, (p[1] - z0) * px));
    a.closePath();
    a.fill();
    a.stroke();
  }
  const D = a.getImageData(0, 0, W, H).data;
  for (let k = 0; k < o.length; k += 4) o[k + 2] = D[k];
  // gloss: a long stroke and a short one next to it, all the same way, far apart
  a.fillStyle = '#000';
  a.fillRect(0, 0, W, H);
  a.lineCap = 'round';
  let n = 0,
    s = 11;
  const r = () => ((s = (s * 16807) % 2147483647), s / 2147483647),
    at = [],
    free = (x, z) => {
      const i = ((z * px) | 0) * W + ((x * px) | 0);
      return x > 0 && z > 0 && x < w && z < h && o[i * 4] > 200;
    };
  for (let t = 0; t < 1500 && n < 40; t++) {
    const x = r() * w,
      z = r() * h,
      l = 0.7 + r() * 0.5,
      ux = 0.83,
      uz = -0.56;
    if (![-1, 0, 1].every((q) => free(x + ux * l * q, z + uz * l * q)) || at.some((p) => Math.hypot(p[0] - x, p[1] - z) < 4.2)) continue; // prettier-ignore
    at.push([x, z]);
    n++;
    for (const [q, e, c] of [
      [0, l, 0.17],
      [0.34, l * 0.45, 0.09],
    ]) {
      // prettier-ignore
      const X_ = x - uz * q,
        Z_ = z + ux * q;
      a.lineWidth = c * px;
      a.beginPath();
      a.moveTo((X_ - ux * e) * px, (Z_ - uz * e) * px);
      a.lineTo((X_ + ux * e) * px, (Z_ + uz * e) * px);
      a.stroke();
    }
  }
  const B = a.getImageData(0, 0, W, H).data;
  for (let k = 0; k < o.length; k += 4) o[k + 1] = B[k];
  const t = new THREE.DataTexture(o, W, H);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  SNOW.uIce.value.dispose();
  SNOW.uIce.value = t;
  SNOW.uIceA.value.set(x0, z0, px / W, px / H);
}
export const SNOW_PARS = /* glsl */ `
#ifdef K_SNOW
uniform vec3 uSnA, uSnB, uSnC, uSnD, uSnP, uSnE, uSnI, uSnJ, uSnH, uTg0, uTg1; uniform float uSnLip; uniform sampler2D uTr0, uTr1, uIce; uniform vec4 uTa0, uTa1, uIceA;
bool rbIn(vec2 a) { return min(a.x, a.y) > .002 && max(a.x, a.y) < .998; }
vec4 rbTrack(vec2 p, vec2 dx, vec2 dy) {
  vec2 a = (p - uTa0.xy) * uTa0.zw, b = (p - uTa1.xy) * uTa1.zw;
  if (rbIn(a)) return textureGrad(uTr0, a, dx * uTa0.zw, dy * uTa0.zw);
  if (rbIn(b)) return textureGrad(uTr1, b, dx * uTa1.zw, dy * uTa1.zw);
  return vec4(0.);
}
// one hard edge up close; once a print is only a few pixels long it melts into a tint
vec4 rbCut4(vec4 m, float far) { return mix(clamp((m - .5) / max(fwidth(m), vec4(.02)) + .5, 0., 1.), m * .75, far); }
// the whole of snow, and of the ground where it is gone. soft: how much sun arrives, as blurred as it comes; occ: how closed in
vec3 rbSnow(vec3 tint, vec3 P, vec3 N, float ndl, float sun, float soft, float occ, float over, float calm, out float dark) {
  vec2 p = P.xz, dx = dFdx(p), dy = dFdy(p), way = normalize(uSunDir.xz + 1e-5), to = way * uSnLip; float px = max(length(dx), length(dy)), far = smoothstep(.02, .07, sqrt(px * min(length(dx), length(dy))));
  float level = smoothstep(.80, .88, N.y), ground = smoothstep(.9985, .9994, N.y); // snow lying on things leans a little: nobody walked there
  vec4 m0 = rbTrack(p, dx, dy) * level, m1 = rbTrack(p + to, dx, dy) * level, m2 = rbTrack(p - to * .45, dx, dy) * level;
  vec4 a = rbCut4(m0, far), b = rbCut4(m1, far), c = rbCut4(m2, far);
  vec2 iu = (p - uIceA.xy) * uIceA.zw; vec4 im = rbIn(iu) ? textureGrad(uIce, iu, dx * uIceA.zw, dy * uIceA.zw) : vec4(0.);
  ground = mix(ground, smoothstep(.86, .93, N.y), step(.5, im.b)); // where people walk on a slope, the slope is ground
  // bare ground is a large shape: its edge stays hard however far away it is. The snow round it ends in a thin lip
  float wa = max(fwidth(m0.a), .02), lm = rbTrack(p + way * .05, dx, dy).a, lip = clamp((rbTrack(p - way * .07, dx, dy).a - .5) / wa + .5, 0., 1.) * ground;
  a.a = clamp((m0.a - .5) / wa + .5, 0., 1.) * ground; b.a = clamp((lm - .5) / wa + .5, 0., 1.) * ground; lip *= 1. - a.a;
  vec2 ic = clamp((im.rg - .5) / max(fwidth(im.rg), vec2(.03)) + .5, 0., 1.) * ground;
  float ice = ic.x, gloss = ic.x * mix(ic.y, im.g, smoothstep(.03, .08, px)) * (1. - max(a.r, a.g));
  tint = mix(vec3(1.), tint, 1. - smoothstep(.3, .6, tint.g)); // snow is snow: small differences between corners are only a stain here
  float hole = a.r * (1. - b.r), lee = b.g * (1. - a.g), wall = a.r * (1. - c.r); // the dark side of a print, the shadow behind a heap, the lit wall
  float t = ndl - .07, face = mix(clamp(t * 3. + .5, 0., 1.), rbAA(t), calm), on = min(face, sun) * (1. - smoothstep(.42, .58, over));
  vec3 key = mix(vec3(max(uLit.r, max(uLit.g, uLit.b))), uLit, .15); // sunlight, but hardly its yellow: that would be sand
  vec3 L = mix(uSnA, uSnB, max(mix(smoothstep(.4, .75, ndl), rbAA(ndl - .56), calm), max(max(wall, a.g * .7), lip)));
  L = mix(L, uSnI, ice * (1. - lip)); L = mix(L, uSnH, gloss);
  // warm only where the light ends: a narrow band along a shadow
  float rim = 1. - clamp((soft - .82) / max(fwidth(soft), .02) + .5, 0., 1.);
  L = mix(L, uSnE, rim * (1. - smoothstep(.01, .04, px)) * (1. - .6 * ice));
  L = mix(L, mix(uSnP, uSnI * uSnP, ice), a.r * (1. - wall));
  float under = smoothstep(.38, .62, occ);
  vec3 S = mix(uSnC, uSnD, max(under * .8, mix(.35, 1. - rbAA(N.y * .7 + ndl * .5 - .2), calm) * .45 * (1. - .75 * smoothstep(.55, .8, N.y))));
  S = mix(S, uSnJ * (1. - .25 * under), ice); S = mix(S, mix(uSnJ, uSnH, .45), gloss * (1. - under)); S = mix(S, mix(uSnC, uSnD, .55), a.r * .8);
  on *= 1. - max(hole, lee) * (1. - a.a);
  vec3 q = mix(S, L * key, on) * tint;
  // bare ground: one flat warm colour. The lip of the snow on the sun side throws a thin shadow on it
  vec3 of = rbIn((p - uTa0.xy) * uTa0.zw) ? uTg0 : uTg1;
  float og = min(sun, clamp(t * 8. + .5, 0., 1.)) * (1. - smoothstep(.42, .58, over)), thin = a.a * (1. - b.a) * og;
  // a few large damp shapes, and the streaks wheels left: one step darker, never more
  of *= mix(vec3(1.), vec3(.76, .79, .87), rbAA(rbBlob(p * .3 + 2.) - .56)) * mix(vec3(1.), vec3(.76, .79, .87), clamp((m0.b - .5) / max(fwidth(m0.b), .02) + .5, 0., 1.));
  vec3 g = mix(of * uSnC * mix(1., .6, under), of * mix(vec3(max(uLit.r, max(uLit.g, uLit.b))), uLit, .5) * mix(vec3(1.), vec3(.60, .62, .78), thin), og);
  dark = 1. - mix(on, og, a.a);
  return mix(q, g, a.a);
}
#endif
`;
