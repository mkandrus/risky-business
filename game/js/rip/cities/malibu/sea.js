// The sand and the sea: one skin and one draw, from the foot of the wall to the horizon. Everything on it is a flat shape with a clean edge that the
// shader cuts for every pixel: tones of the sand, the wet strip, the edge of foam that runs up and back, three rows of breakers, bands of blue.
// On a phone (paint/ease.js, the setting everything else goes by) it is the same picture with less in it: no footprints, no net of light on the
// ground, the light on the water from one pattern instead of two. Noise, foam and the net of light are small pictures, drawn once: a program that works them
// out for every point takes the graphics driver five seconds to build, and then nobody arrives.
// It takes light, shade and air from paint() like everything else, so a shadow falls on foam as it falls on a wall.
//
//   const S = beach()   S.mesh   S.tick(t)      S.me(x, z)  somebody wades there      S.high(x, z, t)  the height of the water, for what floats
import { THREE } from '../../../render.js';
import { paint } from '../../../paint.js';
import { lin, dice } from '../../../map/shape.js';
import { sandAt, SHORE } from './ground.js';
import { C } from './look.js';
import { EASY } from '../../../paint/ease.js';
const { sin, exp, max, min, hypot } = Math,
  fract = (v) => v - Math.floor(v),
  step = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v)),
  v3 = (h) => `vec3(${lin(h).map((v) => v.toFixed(4))})`,
  /** seconds from one breaker to the same one again, how far out they rise, where they end */
  ROLL = { t: 27, far: -45, near: -13.6 };
// Where every breaker is and how far the water has run up is the same for a whole column of the picture's sand: it is worked out here, once for every
// frame, at COLS places along the beach, and the graphics card looks it up in a strip of COLS by 4 points. Fine near you, coarse far off: x = 40 u / (1 - |u|)
const COLS = 384,
  bend = (x) => 1.3 * sin(x * 0.085 + 0.6) + 0.9 * sin(x * 0.031 + 2),
  XS = Array.from({ length: COLS }, (_, i) => { const u = min(0.94, max(-0.94, ((i + 0.5) / COLS) * 2 - 1)); return (40 * u) / (1 - Math.abs(u)); }), // prettier-ignore
  /** breaker k at x and time t: [its crest, how high, how far on its way 0..1, how much of it has broken] */
  wave = (x, k, t, to = [], i = 0) => {
    const q = t / ROLL.t + k / 3,
      f = fract(q),
      n = Math.floor(q) + k * 7,
      side = 0.62 + 0.38 * sin(x * 0.055 + n * 2.4);
    to[i] = ROLL.far + (ROLL.near - ROLL.far) * f + bend(x) + 0.7 * sin(x * 0.21 + n * 1.7);
    to[i + 1] = 1.25 * side * step(0, 0.42, f) * (1 - step(0.74, 1, f));
    to[i + 2] = f;
    to[i + 3] = step(0.46, 0.66, f + 0.2 * sin(x * 0.075 + n * 3.1));
    return to;
  },
  /** how far up the beach the water has run at x: [its edge, the edge of the wet sand it left behind] */
  run = (x, t, to, i) => {
    let up = 0,
      wet = 0;
    for (let k = 0; k < 3; k++) {
      const q = t / ROLL.t + k / 3 - 0.93,
        f = fract(q),
        n = Math.floor(q) + k * 7,
        r = (0.75 + 0.25 * sin(n * 2.3 + x * 0.06)) * (1 + 0.16 * sin(x * 0.34 + n) + 0.1 * sin(x * 0.83 + n * 2)) * step(0, 0.075, f) * (0.45 + 0.55 * step(-19, -9, x)); // little of it comes into the cove
      up = max(up, r * (1 - step(0.09, 0.31, f)));
      wet = max(wet, r * (1 - 0.55 * step(0.12, 0.8, f)));
    }
    const s = -12.7 + 0.45 * bend(x);
    (to[i] = s + 2.9 * up), (to[i + 1] = s + 0.35 + 2.9 * wet), (to[i + 2] = bend(x)), (to[i + 3] = 0);
  },
  WAVE = /* glsl */ `
uniform float uSea; uniform vec3 uMe; uniform sampler2D uRoll;
// the bay under the point lies in the lee: no breakers there
float sLee(vec2 p) { return smoothstep(0., 13., p.x + 19. + .6 * max(0., -28. - p.y)); }
vec4 sLook(float x, float row) { return textureLod(uRoll, vec2(.5 * x / (40. + abs(x)) + .5, (row + .5) / 4.), 0.); }
// one breaker: x how far in front of its crest you are (towards the beach), y how high it is, z how far on its way 0..1, w how much of it has broken
vec4 sWave(vec2 p, float k) { vec4 w = sLook(p.x, k); return vec4(p.y + 30. - w.x, w.y * sLee(p), w.zw); }
`,
  NOISE = /* glsl */ `
float sHash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
uniform sampler2D uNoise;
float sNoise(vec2 p) { vec2 i = floor(p), f = p - i; return textureLod(uNoise, (i + f * f * (3. - 2. * f) + .5) / 128., 0.).r; }
float sCut(float k) { return clamp(k / max(fwidth(k), 1e-5) + .5, 0., 1.); }
// the same where the width of one point is known. Inside a loop or an if nothing may be measured with fwidth: the compiler then writes the whole loop
// out and works for seconds, and nobody arrives
float sCutW(float k, float w) { return clamp(k / w + .5, 0., 1.); }
uniform sampler2D uCells;
// what lies between round cells. x: how far the middle of the nearest cell is, 0 to about .9: foam is what is left between round holes, and they grow
// until only threads are left. y: 1 where two cells meet, the net of light on a shallow floor. Drawn once, see cells(); here it only sways
vec2 sCells(vec2 p) { p += .22 * sin(p.yx * 1.7 + uSea * vec2(.35, .3)) + .35 * sNoise(p * .9); return textureLod(uCells, p / 16., 0.).xy; }
// long lens shapes that keep about the same size in the picture, however far off they are: near and far come from two sizes of the same pattern
float sLens(vec2 p, float far) { ${EASY ? 'float s = exp2(-floor(log2(max(far, 14.) / 14.) + .5)); return sNoise(p * s + s * 7.3);' : ''} float l = log2(max(far, 14.) / 14.), i = floor(l), m = smoothstep(.25, .75, l - i), a = exp2(-i);
  return mix(sNoise(p * a + i * 7.3), sNoise(p * a * .5 + i * 7.3 + 7.3), m); }
`;
/** 128 by 128 numbers between 0 and 1, the same every time. Fine enough that a clean edge cut out of it stays clean */
function grain() {
  const n = 128,
    d = new Uint16Array(n * n);
  let s = 7;
  for (let i = 0; i < d.length; i++) (s = (Math.imul(s, 1103515245) + 12345) >>> 0), (d[i] = THREE.DataUtils.toHalfFloat((s >>> 8) / 16777216));
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
/** 16 by 16 round cells, each somewhere else in its square and of another size, drawn so that the picture fits to itself on all sides */
function cells() {
  const n = 256,
    m = 16,
    d = new Uint16Array(n * n * 2),
    r = dice(5),
    P = Array.from({ length: m * m }, () => [0.5 + 0.36 * sin(r() * 40), 0.5 + 0.36 * sin(r() * 60), r.in(0.75, 1.65)]);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * m,
        y = ((j + 0.5) / n) * m,
        [u, v] = [Math.floor(x), Math.floor(y)];
      let a = 9,
        b = 9,
        hole = 9;
      for (let q = -1; q <= 1; q++)
        for (let p = -1; p <= 1; p++) {
          const c = P[((v + q + m) % m) * m + ((u + p + m) % m)],
            e = (u + p + c[0] - x) ** 2 + (v + q + c[1] - y) ** 2;
          hole = min(hole, e * c[2]);
          if (e < a) (b = a), (a = e);
          else if (e < b) b = e;
        }
      d[(j * n + i) * 2] = THREE.DataUtils.toHalfFloat(Math.sqrt(hole));
      d[(j * n + i) * 2 + 1] = THREE.DataUtils.toHalfFloat(1 - Math.sqrt(b) + Math.sqrt(a));
    }
  const t = new THREE.DataTexture(d, n, n, THREE.RGFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
export function beach() {
  // a net that is fine where people walk and where waves break, and coarse out to the horizon
  const far = [30, 38, 50, 70, 100, 150, 230, 360, 620],
    X = [...far.map((v) => -v).reverse()],
    Z = [];
  for (let x = -26; x <= 26.01; x += 0.8125) X.push(x);
  X.push(...far);
  for (let z = 15; z > -10; z -= 0.8) Z.push(z);
  for (let z = -10; z > -20; z -= 0.4) Z.push(z);
  for (let z = -20; z > -52; z -= 0.8) Z.push(z);
  Z.push(-52, -58, -68, -85, -120, -200, -360, -760);
  const P = [],
    N = [],
    I = [],
    nx = X.length;
  for (const z of Z)
    for (const x of X) {
      const y = sandAt(x, z),
        a = sandAt(x + 0.2, z) - sandAt(x - 0.2, z),
        b = z < -12 ? 0 : sandAt(x, z + 0.2) - sandAt(x, z - 0.2),
        l = hypot(a, 0.4, b);
      P.push(x, y, z);
      N.push(-a / l, 0.4 / l, -b / l);
    }
  for (let j = 0; j < Z.length - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      I.push(a, a + 1, a + nx + 1, a, a + nx + 1, a + nx);
    }
  const g = new THREE.BufferGeometry(),
    noise = grain(),
    net = cells(),
    strip = new Float32Array(COLS * 16),
    bits = new Uint16Array(COLS * 16),
    roll = new THREE.DataTexture(bits, COLS, 4, THREE.RGBAFormat, THREE.HalfFloatType),
    U = { uSea: { value: 0 }, uRoll: { value: roll }, uMe: { value: new THREE.Vector3(0, 99, 0) }, uNoise: { value: noise }, uCells: { value: net } },
    m = paint({ kind: 'ground', drift: 0, color: '#ffffff' });
  roll.minFilter = roll.magFilter = THREE.LinearFilter;
  const tick = (t) => {
    U.uSea.value = t;
    for (let i = 0; i < COLS; i++) {
      for (let k = 0; k < 3; k++) wave(XS[i], k, t, strip, (k * COLS + i) * 4), (strip[(k * COLS + i) * 4] += 30);
      run(XS[i], t, strip, (3 * COLS + i) * 4), (strip[(3 * COLS + i) * 4] += 30), (strip[(3 * COLS + i) * 4 + 1] += 30);
    }
    for (let i = 0; i < strip.length; i++) bits[i] = THREE.DataUtils.toHalfFloat(strip[i]);
    roll.needsUpdate = true;
  };
  tick(0);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(I);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 sP; varying float sTilt;\n' + WAVE)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n sTilt = dot(normal.xz, vec2(-.85, -.53)); if (position.z < ${(SHORE.z - 0.5).toFixed(1)}) objectNormal = vec3(0., 1., 0.);`) // prettier-ignore
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (position.z < ${SHORE.z.toFixed(1)}) {
          float y = ${SHORE.sea.toFixed(2)};
          for (int k = 0; k < 3; k++) { vec4 w = sWave(position.xz, float(k)); float r = w.x > 0. ? w.x / .75 : w.x / 2.6; y += w.y * exp(-r * r); }
          y += .05 * sin(position.x * .3 + uSea * .7) * smoothstep(-16., -30., position.z);
          transformed.y = max(position.y + .004, y);
        }
        sP = vec3(position.x, transformed.y, position.z);`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 sP; varying float sTilt;\n' + WAVE + NOISE)
      .replace('#include <color_fragment>', `
      {
        vec2 p = sP.xz; float far = distance(cameraPosition, sP), px = max(length(fwidth(p)) * .8, 1e-5), lw = clamp(px * exp2(-floor(log2(max(far, 14.) / 14.) + .5)), .004, .3), calm = 1. - smoothstep(.05, .3, px);
        vec4 run = sLook(p.x, 3.) - vec4(30., 30., 0., 0.);
        float wob = (sNoise(p * 1.1) - .5) * .5 * calm;
        // ---- dry sand: one colour, a second in large calm patches, a third on the side of a dune that looks away from the sun
        vec3 c = ${v3(C.sand)};
        float b = sNoise(p * vec2(.10, .19) + 3.) * .7 + sNoise(p * vec2(.31, .52) + 11.) * .3;
        c = mix(c, ${v3(C.sand2)}, sCut(b - .57) * .8);
        c = mix(c, ${v3(C.sand3)}, sCut(sTilt - .13 + (b - .5) * .12) * .75);
        // what the wind has drawn: a few long bows, close by only
        float rip = sin((p.y + .8 * sin(p.x * .55 + 1.) + .35 * sin(p.x * 1.3)) * 7.5), in1 = smoothstep(.62, .7, sNoise(p * vec2(.17, .23) + 31.));
        c = mix(c, ${v3(C.sand2)}, sCut(rip - .72) * in1 * (1. - smoothstep(.02, .06, px)) * .8);
        // the prints of many feet: small soft hollows, a darker side and a lighter one, only near you and only where people walk
        if (${!EASY} && px < .05) { vec2 f = p * vec2(2.3, 2.0); f += .5 * vec2(sNoise(p * .8), sNoise(p * .8 + 5.)); vec2 i = floor(f), u = fract(f) - .5; float h = sHash(i + 3.), a = h * 6.28;
          u += (vec2(sHash(i + 7.), h) - .5) * .4; u = mat2(cos(a), -sin(a), sin(a), cos(a)) * u; float r = length(u * vec2(1., 1.9)), on = step(.42, sNoise(p * .22 + 40.) + .5 * h - .2) * (1. - smoothstep(.022, .05, px));
          c = mix(c, ${v3(C.sand3)}, sCutW(.27 - r, px * 3.) * on * .55); c = mix(c, ${v3('#fbf1de')}, sCutW(.2 - length((u - vec2(.05, .1)) * vec2(1., 2.1)), px * 3.) * on * .7); }
        // ---- wet sand: darker, and the sky lies on it
        float wet = run.y + wob * .5 - p.y;
        if (wet > -.5) {
          vec3 w = mix(${v3(C.wet)}, ${v3('#dcc3ae')}, sCutW(sNoise(p * vec2(.12, .5) + uSea * .02) - .6, px * .6));
          w = mix(w, ${v3('#bfe0e4')}, sCutW(sNoise(p * vec2(.16, .9) + 5.) - .56 - .35 * smoothstep(3., 0., wet), px * .9) * .62);
          c = mix(mix(c, ${v3(C.sand3)}, sCutW(wet + .22, px) * .6), w, sCutW(wet, px));
        }
        // ---- water
        float in0 = run.x + wob * .7 - p.y;
        if (in0 > -.2) {
          float d = -11.8 + .45 * run.z - p.y; // how far out, whatever the last wave does
          float e = (sNoise(p * vec2(.09, .16) + vec2(uSea * .02, 0.)) - .5) * 2.;
          vec3 film = mix(${v3(C.wet)}, ${v3(C.sea[0])}, .72), w = mix(film, ${v3(C.sea[0])}, sCutW(d - 0.1 + e * .5, px));
          w = mix(w, ${v3(C.sea[1])}, sCutW(d - 2.2 + e * 1.2, px));
          w = mix(w, ${v3(C.sea[2])}, sCutW(d - 5.5 + e * 2.6, px * 1.2));
          w = mix(w, ${v3(C.sea[3])}, sCutW(d - 13. + e * 5., px * 1.4));
          w = mix(w, ${v3(C.sea[4])}, sCutW(d - 40. + (sNoise(p * vec2(.016, .05)) - .5) * 40., px * 1.6));
          w = mix(w, ${v3(C.sea[5])}, sCutW(d - 130. + (sNoise(p * vec2(.004, .012)) - .5) * 160., px * 1.6));
          // the back of every swell, one tone deeper, and light that lies on the water in long thin shapes
          float out0 = smoothstep(4., 14., d), s1 = sLens(p * vec2(.13, .62) + vec2(uSea * .05, uSea * .11), far), s2 = sLens(p * vec2(.21, 1.15) + vec2(-uSea * .06, uSea * .09) + 40., far);
          w = mix(w, w * vec3(.74, .86, .93), sCutW(s1 - .68, lw * .7) * out0 * .75);
          w = mix(w, ${v3('#d9f6f2')}, sCutW(s2 - .845, lw) * out0 * .85);
          // net of light on the shallow floor
          float near = 1. - smoothstep(.03, .09, px);
          if (${!EASY} && near > 0. && d < 8.) w = mix(w, ${v3('#dcf8ec')}, sCutW(sCells(p * vec2(1.1, 1.5)).y - .955, px * 2.) * near * .11 * (1. - smoothstep(4., 8., d)));
          // ---- the breakers
          float foam = 0., shade = 0., open = 9.;
          // they come ten metres apart: only the one you are nearest to counts
          vec4 q = sWave(p, 0.), q1 = sWave(p, 1.), q2 = sWave(p, 2.); float kk = 0.;
          if (abs(q1.x + 3.2) < abs(q.x + 3.2)) q = q1, kk = 1.;
          if (abs(q2.x + 3.2) < abs(q.x + 3.2)) q = q2, kk = 2.;
          {
            float n = sNoise(vec2(p.x * 1.1 + kk * 9., q.x * .8 - uSea * .5)) - .5, n2 = sNoise(vec2(p.x * .42 + kk * 5., uSea * .12)) - .5, up = smoothstep(.12, .5, q.y);
            // the clear wall of water under the crest
            float face = sCutW(q.x + .15, px) * sCutW(.95 * up + .1 - q.x, px) * step(.1, up);
            w = mix(w, ${v3('#4fb0ae')}, face * (1. - q.w * .6)); w = mix(w, ${v3('#9adbc8')}, face * sCutW(.42 * up - q.x + n * .25, px) * (1. - q.w * .6));
            w = mix(w, w * vec3(.7, .86, .93), sCutW(q.x + 2.6 + n2 * 1.4, px) * sCutW(-.5 - q.x, px) * up * .7);
            // its crest turns white, then all of it, and it leaves a trail behind that opens into lace
            float white = q.w * (.35 + .65 * up) * smoothstep(1., .93, q.z), top = sCutW(q.x + .18 + .3 * white + n * .5, px * 1.2) * sCutW(.12 + 1.25 * white + n * .55 + n2 * .5 - q.x, px * 1.2) * step(.16, up + n2 * .5 + white);
            foam = max(foam, top * smoothstep(.1, .2, up)); shade = max(shade, top * sCutW(q.x - .15 - .5 * white - n * .5, px * 1.2) * white);
            float back = -q.x, tail = 8.2 * q.w;
            if (back > 0. && back < tail && q.w > .3) open = min(open, .27 + .58 * back / tail + n2 * .15);
          }
          if (open < 2. && px < .5) foam = max(foam, sCutW(sCells(p * vec2(.75, 1.15)).x - open, px * 1.4) * (1. - smoothstep(.2, .5, px)));
          // the last of it on the sand: a white edge, and lace that is left where it runs back
          foam = max(foam, sCutW(.24 + .2 * sNoise(vec2(p.x * 1.6, uSea * .3)) - in0, px));
          if (d < 3.2 && px < .3) foam = max(foam, sCutW(sCells(p * vec2(1.0, 1.7) + 9.).x - .5 - .36 * smoothstep(0., 3., in0), px * 1.7) * (1. - smoothstep(.1, .3, px)));
          // rings round whoever wades
          float r = distance(p, uMe.xy); if (r < 1.6) foam = max(foam, uMe.z * sCutW(.035 * (1.7 - r) - abs(fract(r * 1.5 - uSea * .8) - .5) * .5, px) * step(.24, r));
          w = mix(w, mix(vec3(1.), ${v3('#c4ecf0')}, shade), foam);
          c = mix(c, w, sCutW(in0, px));
        }
        diffuseColor.rgb = c;
      }`); // prettier-ignore
  };
  m.customProgramCacheKey = () => 'malibu beach';
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'sand and sea';
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return {
    mesh,
    tick,
    /** k: how much of a ring there is, 0 none */
    me: (x, z, k) => U.uMe.value.set(x, z, k),
    high(x, z, t) {
      let y = SHORE.sea;
      const lee = step(0, 13, x + 19 + 0.6 * max(0, -28 - z));
      for (let k = 0; k < 3; k++) {
        const [c, h] = wave(x, k, t),
          r = z > c ? (z - c) / 0.75 : (z - c) / 2.6;
        y += h * lee * exp(-r * r);
      }
      return y + 0.05 * sin(x * 0.3 + t * 0.7) * (1 - step(-30, -16, z));
    },
    drop: () => (g.dispose(), m.dispose(), noise.dispose(), net.dispose(), roll.dispose()),
  };
}
