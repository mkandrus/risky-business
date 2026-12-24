// The crew. Skinned bodies driven entirely by code: walk cycles, wind-ups and catches are solved with IK every frame.
import { THREE, decodeGeo, tex, G } from './render.js';
import { clamp, lerp, damp, smooth, TAU, angleDiff } from './util.js';
import { Face, MOODS } from './face.js';
import { Outfit, onTop, WRAP } from './cloth.js';
import { Mover } from './moves.js';
import {
  faceConfig,
  drawTeeArt,
  recolorSkin,
  recolorSolid,
  recolorShoes,
  buildSewHair,
  buildSewHat,
  buildSewGlasses,
} from './wardrobe.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  Q = () => new THREE.Quaternion();
const tmp = V(),
  tmp2 = V(),
  q1 = Q(),
  q2 = Q(),
  q3 = Q(),
  UP = V(0, 1, 0);

/** Tee graphics, drawn on canvas: left half is the front, right half the back. */
function teeArt(id) {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1024;
  const x = c.getContext('2d');
  const S = {
    you: ['#ece6d8', '#1d1c22', '#ef5a2a'],
    juno: ['#26242b', '#f7f3ea', '#ff5d8f'],
    teo: ['#e4572e', '#fff3d6', '#22305a'],
    guard: ['#1d2740', '#d9b24a', '#0c0f1a'],
  }[id];
  x.fillStyle = S[0];
  x.fillRect(0, 0, 2048, 1024);
  const T = (t, px, X, Y, col, font = 'Dela Gothic One', rot = 0) => {
    x.save();
    x.translate(X, Y);
    x.rotate(rot);
    x.font = `${px}px "${font}", sans-serif`;
    x.fillStyle = col;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(t, 0, 0);
    x.restore();
  };
  const ball = (X, Y, r, a, b) => {
    x.fillStyle = a;
    x.beginPath();
    x.arc(X, Y, r, 0, TAU);
    x.fill();
    x.save();
    x.clip();
    x.strokeStyle = b;
    x.lineWidth = r * 0.26;
    for (let i = -2; i < 3; i++) {
      x.beginPath();
      for (let k = -20; k <= 20; k++)
        x.lineTo(X + (k / 20) * r * 1.1, Y + i * r * 0.52 + Math.sin(k * 0.22 + i) * r * 0.22);
      x.stroke();
    }
    x.restore();
  };
  if (id === 'you') {
    T('弾', 60, 640, 330, S[2]);
    x.strokeStyle = S[1];
    x.lineWidth = 9;
    ball(1536, 470, 126, S[2], '#ffd166');
    T('RISKY', 78, 1488, 296, S[1]);
    T('BUSINESS', 52, 1530, 648, S[1]);
    T('ボールに命を', 37, 1536, 720, S[2]);
  }
  if (id === 'juno') {
    T('ばうんど', 70, 512, 415, S[1]);
    T('BOUNCE CLUB', 26, 512, 474, S[2]);
    x.fillStyle = S[2];
    x.beginPath();
    x.arc(1536, 450, 200, 0, TAU);
    x.fill();
    T('跳', 270, 1536, 455, S[0]);
    T('NEVER LET IT ROLL', 28, 1536, 700, S[1]);
  }
  if (id === 'guard') {
    x.fillStyle = '#0c0f1a';
    x.beginPath();
    x.moveTo(494, 128);
    x.lineTo(530, 128);
    x.lineTo(524, 168);
    x.lineTo(500, 168);
    x.fill();
    x.beginPath();
    x.moveTo(500, 168);
    x.lineTo(524, 168);
    x.lineTo(538, 420);
    x.lineTo(512, 452);
    x.lineTo(486, 420);
    x.fill();
    x.fillStyle = S[1];
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 13 : 28,
        q = (i * Math.PI) / 5 - Math.PI / 2;
      x.lineTo(660 + Math.cos(q) * r, 300 + Math.sin(q) * r);
    }
    x.fill();
    x.strokeStyle = S[2];
    x.lineWidth = 5;
    x.strokeRect(300, 380, 130, 120);
    x.strokeRect(594, 380, 130, 120);
    T('SILENZIO', 78, 1536, 300, S[1]);
  }
  if (id === 'teo') {
    // a football shirt for a ball
    for (let i = 0; i < 2; i++)
      for (let k = 0; k < 9; k++)
        if (k % 2) {
          x.fillStyle = '#f0703f';
          x.fillRect(i * 1024 + k * 114, 0, 114, 1024);
        }
    x.fillStyle = S[2];
    for (const X of [0, 1024]) {
      x.fillRect(X, 930, 1024, 26);
    }
    T('カプセル', 74, 512, 470, S[1]);
    T('F.C.', 38, 512, 540, S[1]);
    ball(650, 320, 36, S[2], '#ffd23f');
    const O = (t, p, X, Y) => {
      x.save();
      x.font = `${p}px "Dela Gothic One"`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.lineJoin = 'round';
      x.lineWidth = p * 0.14;
      x.strokeStyle = S[2];
      x.strokeText(t, X, Y);
      x.fillStyle = S[1];
      x.fillText(t, X, Y);
      x.restore();
    };
    O('KEVIN', 90, 1536, 285);
    O('8', 340, 1536, 555);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
// Folds, drawn where the cloth is squashed: fanning out from the armpit on a shirt, stacking at the knee and ankle on trousers.
const FOLDS = `float fh(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
  float fn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float ridge(float a){ float s=.5+.5*sin(a); return s*s*(3.-2.*s); }\n`;
const SKIN =
  '#include <lights_fragment_end>\n reflectedLight.directDiffuse += clamp((diffuseColor.r-diffuseColor.b)*5.,0.,1.)*diffuseColor.rgb*vec3(.55,.16,.09)*directionalLights[0].color*.09*smoothstep(-.45,.35,dot(normal,directionalLights[0].direction))*(1.-smoothstep(.0,.7,dot(normal,directionalLights[0].direction)));';
const wrapSkin = (m) => {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', SKIN);
  };
  m.customProgramCacheKey = () => 'skin';
  return m;
};
/** Second-order spring (after t3ssel8r): f = speed, z = damping, r = eagerness. Gives overshoot and settle for free. */
class Spring {
  constructor(n, f, z, r = 0) {
    this.n = n;
    this.y = new Float64Array(n);
    this.v = new Float64Array(n);
    this.px = null;
    this.tune(f, z, r);
  }
  tune(f, z, r = 0) {
    const w = TAU * f;
    this.k1 = z / (Math.PI * f);
    this.k2 = 1 / (w * w);
    this.k3 = (r * z) / w;
  }
  snap(x) {
    for (let i = 0; i < this.n; i++) {
      this.y[i] = x[i];
      this.v[i] = 0;
    }
    this.px = [...x];
  }
  to(x, dt) {
    if (!this.px) this.snap(x);
    const k2 = Math.max(this.k2, (dt * dt) / 2 + (dt * this.k1) / 2, dt * this.k1);
    for (let i = 0; i < this.n; i++) {
      const dx = dt > 0 ? clamp((x[i] - this.px[i]) / dt, -5, 5) : 0;
      this.px[i] = x[i];
      this.y[i] += dt * this.v[i];
      this.v[i] += (dt * (x[i] + this.k3 * dx - this.y[i] - this.k1 * this.v[i])) / k2;
    }
    return this.y;
  }
  kick(v) {
    for (let i = 0; i < this.n; i++) this.v[i] += v[i];
  }
}
// A pose, in the actor's own space (x left, y up, z forward): hips offset, hip + torso rotation, then each hand's place, finger direction and palm direction.
const POSE = (hip, hr, cr, L, Lf, Lp, R, Rf, Rp, cl = 0.3, cR = 0.3) => [
  ...hip,
  ...hr,
  ...cr,
  ...L,
  ...Lf,
  ...Lp,
  ...R,
  ...Rf,
  ...Rp,
  cl,
  cR,
];
const P = {
  idle: POSE(
    [-0.04, -0.025, 0],
    [0, -0.12, -0.075],
    [0.0, 0.1, 0.085],
    [0.268, 0.93, 0.045],
    [-0.05, -0.95, 0.3],
    [-1, 0, -0.15],
    [-0.29, 0.92, 0.1],
    [0.05, -0.95, 0.3],
    [0.95, 0.1, 0.2],
    0.35,
    0.42,
  ),
  empty: POSE(
    [0, -0.015, 0],
    [0, 0, 0],
    [0.03, 0, 0],
    [0.285, 0.86, 0.06],
    [0.05, -1, 0.12],
    [-1, 0, -0.1],
    [-0.285, 0.86, 0.06],
    [-0.05, -1, 0.12],
    [1, 0, -0.1],
    0.35,
    0.35,
  ),
  hip: POSE(
    [0.03, -0.02, 0],
    [0, 0.12, 0.05],
    [0.0, -0.1, -0.06],
    [0.3, 0.885, -0.015],
    [0.02, -1, 0.1],
    [-1, 0, -0.2],
    [-0.2, 1.13, 0.3],
    [0.12, 0.05, 1],
    [0.1, 1, 0],
    0.3,
    0.55,
  ),
  ready: POSE(
    [0, -0.115, 0.02],
    [0.1, 0, 0],
    [0.2, 0, 0],
    [0.225, 1.17, 0.37],
    [0.08, 0.45, 0.9],
    [-0.45, 0.15, 0.85],
    [-0.225, 1.17, 0.37],
    [-0.08, 0.45, 0.9],
    [0.45, 0.15, 0.85],
    -0.02,
    -0.02,
  ),
  wind: POSE(
    [-0.045, -0.085, -0.11],
    [-0.06, -0.5, 0.05],
    [-0.2, -0.55, 0.1],
    [0.17, 1.27, 0.53],
    [0, 0.12, 1],
    [-0.35, -0.9, 0.1],
    [-0.36, 1.53, -0.27],
    [-0.05, 0.85, -0.5],
    [0.1, 0.5, 0.85],
    -0.3,
    0.75,
  ),
  whip: POSE(
    [0.03, -0.07, 0.16],
    [0.12, 0.34, 0],
    [0.2, 0.36, 0.06],
    [0.27, 1.14, 0.1],
    [-0.1, 0.15, 0.95],
    [-0.9, -0.2, 0],
    [-0.2, 1.68, 0.47],
    [0, 0.25, 1],
    [0, -1, 0.3],
    0.7,
    -0.05,
  ),
  follow: POSE(
    [0.05, -0.15, 0.27],
    [0.18, 0.46, -0.06],
    [0.3, 0.44, 0.1],
    [0.27, 1.24, 0.13],
    [-0.35, 0.55, 0.75],
    [-0.75, 0.2, -0.6],
    [0.33, 0.8, 0.4],
    [0.4, -0.88, 0.1],
    [-0.6, -0.1, -0.75],
    0.85,
    0.35,
  ),
  bwind: POSE(
    [0, -0.17, 0.04],
    [0.22, 0, 0],
    [0.42, 0, 0],
    [0.24, 0.84, 0.32],
    [0, -0.5, 0.85],
    [-0.9, 0.3, 0],
    [-0.13, 0.76, 0.38],
    [0, -0.6, 0.8],
    [0.1, 0.9, 0.4],
    0.3,
    0.7,
  ),
  bwhip: POSE(
    [0, 0.03, -0.06],
    [-0.1, 0, 0],
    [-0.34, 0, 0],
    [0.3, 1.66, 0.02],
    [0, 1, -0.2],
    [-0.8, 0, 0.4],
    [-0.15, 1.88, -0.2],
    [0, 0.7, -0.8],
    [0, 0.8, 0.5],
    0.1,
    -0.05,
  ),
  bfollow: POSE(
    [0, -0.03, 0.07],
    [-0.14, 0, 0],
    [-0.34, 0, 0],
    [0.42, 1.55, 0.05],
    [0.3, 0.9, 0],
    [-0.8, 0, 0.4],
    [-0.34, 1.62, -0.1],
    [-0.3, 0.9, -0.2],
    [0.8, 0, 0.4],
    0.1,
    0.1,
  ),
  hug: POSE(
    [0, -0.13, -0.06],
    [0.05, 0, 0],
    [0.16, 0.1, 0],
    [0.05, 1.2, 0.27],
    [-0.8, 0.1, 0.5],
    [-0.2, 0.3, -0.9],
    [-0.07, 1.17, 0.27],
    [0.6, 0.2, 0.7],
    [0.3, 0.7, -0.6],
    0.6,
    0.8,
  ),
  pumpA: POSE(
    [0, -0.12, 0],
    [0, -0.1, 0],
    [0.2, -0.15, 0],
    [0.2, 1.1, 0.27],
    [-0.2, 0.3, 0.9],
    [-0.8, 0.4, 0],
    [-0.17, 1.18, 0.3],
    [0, 0.7, 0.7],
    [0.6, 0, -0.7],
    0.9,
    0.9,
  ),
  pumpB: POSE(
    [0.05, 0.03, 0.02],
    [0, 0.16, 0.07],
    [-0.12, 0.24, 0.05],
    [0.29, 1.04, 0.16],
    [-0.2, 0.2, 0.9],
    [-0.8, 0.4, 0],
    [-0.37, 1.76, 0.14],
    [-0.12, 1, 0.1],
    [0.7, 0, -0.7],
    0.9,
    0.9,
  ),
  bigA: POSE(
    [0, -0.16, 0],
    [0.05, 0, 0],
    [0.22, 0, 0],
    [0.2, 1.16, 0.26],
    [0.1, 0.5, 0.8],
    [-0.9, 0, 0],
    [-0.2, 1.18, 0.28],
    [-0.1, 0.5, 0.8],
    [0.9, 0, 0],
    0.4,
    0.7,
  ),
  bigB: POSE(
    [0, 0.07, 0],
    [0, 0, 0],
    [-0.2, 0, 0],
    [0.44, 1.8, 0.08],
    [0.35, 1, 0],
    [-0.2, 0, 1],
    [-0.44, 1.8, 0.08],
    [-0.35, 1, 0],
    [0.2, 0, 1],
    -0.05,
    0.6,
  ),
  bail: POSE(
    [0, -0.14, -0.05],
    [0.1, 0, 0],
    [0.34, 0, 0],
    [0.172, 1.665, 0.035],
    [-0.35, 0.75, -0.5],
    [-0.9, -0.1, 0.1],
    [-0.172, 1.665, 0.035],
    [0.35, 0.75, -0.5],
    [0.9, -0.1, 0.1],
    0.35,
    0.35,
  ),
  clapA: POSE(
    [0, -0.03, 0],
    [0, 0, 0],
    [0.1, 0, 0],
    [0.3, 1.24, 0.32],
    [-0.15, 0.6, 0.75],
    [-1, 0, 0],
    [-0.22, 1.24, 0.34],
    [0.25, 0.6, 0.75],
    [1, 0, 0],
    0.12,
    0.3,
  ),
  clapB: POSE(
    [0, -0.05, 0],
    [0, 0, 0],
    [0.13, 0, 0],
    [0.03, 1.24, 0.36],
    [-0.05, 0.6, 0.8],
    [-1, 0, 0],
    [-0.045, 1.24, 0.36],
    [0.05, 0.6, 0.8],
    [1, 0, 0],
    0,
    0.25,
  ),
};
P.idle_juno = POSE(
  [0.045, -0.025, 0],
  [0, 0.16, 0.075],
  [-0.04, -0.14, -0.09],
  [0.3, 0.885, -0.015],
  [0.02, -1, 0.1],
  [-1, 0, -0.2],
  [-0.3, 0.9, 0.08],
  [0.1, -0.95, 0.28],
  [0.95, 0.1, 0.25],
  0.3,
  0.42,
);
P.idle_teo = POSE(
  [0, -0.035, 0.01],
  [0.03, -0.06, 0],
  [0.06, 0.05, 0],
  [0.292, 1.015, -0.035],
  [-0.5, -0.22, 0.84],
  [-0.84, -0.05, -0.5],
  [-0.3, 0.93, 0.12],
  [0.1, -0.93, 0.35],
  [0.95, 0.1, 0.25],
  0.35,
  0.42,
);
/* little habits, left hand only: [wrist, fingers, palm, curl, head tilt, head nod] */
const HABIT = {
  you: [[0.135, 1.665, 0.055], [-0.55, 0.7, -0.3], [-0.75, -0.45, -0.1], 0.3, 0.1, 0.1],
  juno: [[0.115, 1.235, 0.215], [-0.86, 0.42, 0.16], [-0.05, -0.15, -1], 0.85, -0.14, 0.02],
  teo: [[0.165, 1.485, 0.105], [-0.48, 0.86, 0.02], [-0.55, -0.2, -0.8], 0.45, 0.06, 0.12],
};
const mixP = (a, b, w) => {
  const o = new Array(a.length);
  for (let i = 0; i < a.length; i++) o[i] = a[i] + (b[i] - a[i]) * w;
  return o;
};
const ease = (a, b, x) => smooth(a, b, x),
  outBack = (t) => {
    const c = 1.9;
    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
  };

export class Actor {
  /** the recorded moves, set once at load. Without them people fall back to the old formulas, which climbing still uses */
  static clips = null;
  constructor(d, id, look = null, crewAll = null) {
    this.id = id;
    this.style = look;
    const fitId = look ? look.fit : id;
    this.root = new THREE.Group();
    this.bones = d.bones.map((b) => {
      const o = new THREE.Bone();
      o.name = b.n;
      return o;
    });
    this.B = {};
    this.rest = {};
    this.dir = {};
    this.len = {};
    d.bones.forEach((b, i) => {
      const o = this.bones[i],
        h = V(...b.h),
        t = V(...b.t);
      this.B[b.n] = o;
      this.rest[b.n] = h;
      this.dir[b.n] = t.clone().sub(h).normalize();
      this.len[b.n] = t.distanceTo(h);
      if (b.p >= 0) {
        this.bones[b.p].add(o);
        o.position.copy(h).sub(V(...d.bones[b.p].h));
      } else {
        this.root.add(o);
        o.position.copy(h);
      }
    });
    this.root.updateMatrixWorld(true);
    this.skel = new THREE.Skeleton(this.bones);
    this.sway = { value: V() };
    this.flut = { value: 0 };
    this.face_ = new Face(look ? { ...faceConfig(look), hiRes: 1 } : id);
    const cloth = (m, a, b, amp) => {
      m.onBeforeCompile = (s) => {
        s.uniforms.uSway = this.sway;
        s.uniforms.uFl = this.flut;
        s.uniforms.uT = G.time;
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nuniform vec3 uSway; uniform float uFl,uT;')
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>\n { float k=smoothstep(${a.toFixed(3)},${b.toFixed(3)},position.y); transformed+=uSway*k*${amp.toFixed(2)}; transformed+=normal*k*uFl*(sin(uT*17.+position.x*19.+position.y*13.)*.6+sin(uT*27.+position.z*23.-position.y*21.)*.4); }`,
          );
        if (m.userData.under)
          s.vertexShader = s.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\n { vec4 q=projectionMatrix*(mvPosition-vec4(0.,0.,.10*smoothstep(.62,.76,position.y),0.)); gl_Position.z=q.z/q.w*gl_Position.w; }',
          );
        if (m.userData.print) {
          // choose front or back graphic per pixel, so the side seam never smears one across the other
          s.vertexShader = s.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vTp,vTn;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n vTp=position; vTn=normal;');
          s.fragmentShader = s.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vTp,vTn;')
            .replace(
              '#include <map_fragment>',
              `float bk=step(vTp.z,-.008); float su=clamp((vTp.x*(1.-2.*bk)+.46)/.92,.002,.998); vec2 tu=vec2((su+bk)*.5,clamp((vTp.y-.72)/.85,.002,.998)); vec4 tc=textureGrad(map,tu,vec2(dFdx(vTp.x)*.543,dFdx(vTp.y)*1.176),vec2(dFdy(vTp.x)*.543,dFdy(vTp.y)*1.176)); diffuseColor.rgb*=mix(textureGrad(map,vec2(.004,tu.y),vec2(0.),vec2(0.)).rgb,tc.rgb,smoothstep(.12,.34,vTn.z*(1.-2.*bk)));`,
            );
        }
      };
      m.customProgramCacheKey = () => 'cl' + a + b + amp + (m.userData.print || '') + (m.userData.under ? 'u' : '');
      return m;
    };
    const plain = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...o }),
      ink = (m) => {
        m.onBeforeCompile = (s) => {
          s.uniforms.uFace = { value: this.face_.tex };
          s.vertexShader = s.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vRp,vRn;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRp=position; vRn=normal;');
          s.fragmentShader = s.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vRp,vRn; uniform sampler2D uFace;')
            .replace(
              '#include <color_fragment>',
              '#include <color_fragment>\n vec2 fu=vec2((vRp.x+.085)/.17,(vRp.y-1.53)/.17); vec4 fc=(fu.x>0.&&fu.x<1.&&fu.y>0.&&fu.y<1.&&vRp.z>.0)?texture2D(uFace,fu):vec4(0.); float fk=fc.a*smoothstep(.05,.28,vRn.z); diffuseColor.rgb=mix(diffuseColor.rgb,fc.rgb,fk);',
            )
            .replace('#include <lights_fragment_end>', SKIN);
        };
        m.customProgramCacheKey = () => 'face';
        return m;
      };
    const knit = (m) => {
      const h = this.rest.armL,
        D = this.dir.armL,
        L = this.len.armL,
        W = L + this.len.foreL;
      m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vTp;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n vTp=position;');
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nvarying vec3 vTp;\n' +
              FOLDS +
              `
      vec4 slv(){ vec3 q=vec3(abs(vTp.x),vTp.yz)-vec3(${h.x.toFixed(4)},${h.y.toFixed(4)},${h.z.toFixed(4)}), d=vec3(${D.x.toFixed(4)},${D.y.toFixed(4)},${D.z.toFixed(4)}); float u=dot(q,d); vec3 r=q-d*u; return vec4(u,atan(r.z,dot(r,normalize(vec3(-d.y,d.x,0.)))),0.,0.); }`,
          )
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
        { vec4 a=slv(); float cu=a.x-${(W - 0.04).toFixed(4)}, px=max(fwidth(a.x),1e-5); float rib=smoothstep(-px,px,cu); diffuseColor.rgb*=1.-rib*(.07+.16*smoothstep(-.2,.8,sin(a.y*34.))*smoothstep(.006,.0015,px)); diffuseColor.rgb*=1.-.28*smoothstep(.0035+px,.0,abs(cu)); }`,
          )
          .replace(
            '#include <normal_fragment_maps>',
            `#include <normal_fragment_maps>
        { vec4 a=slv(); float el=exp(-pow((a.x-${L.toFixed(4)})/.052,2.)), wr=exp(-pow((a.x-${(W - 0.085).toFixed(4)})/.040,2.))*step(a.x,${(W - 0.04).toFixed(4)}); float n1=fn(vTp*9.), n2=fn(vTp*22.); float inner=.45+.55*smoothstep(-.6,.9,sin(a.y)); float H=ridge(a.x*150.+sin(a.y)*1.6+n1*9.)*(.35+.9*n2), amt=.0070*(el*inner*1.2+wr*1.1+.10); vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1)*faceDirection; vec3 gr=sign(dt)*amt*(dFdx(H)*r1+dFdy(H)*r2); normal=normalize(abs(dt)*normal-gr); }`,
          );
      };
      m.customProgramCacheKey = () => 'knit';
      return m;
    };
    const M = {
      tee: () =>
        cloth(
          new THREE.MeshStandardMaterial({
            map: teeArt(id),
            normalMap: rep('jersey_n', 7),
            roughness: 0.92,
            side: THREE.DoubleSide,
            userData: { print: 1 },
          }),
          1.3,
          0.74,
          1,
        ),
      pants: () =>
        cloth(
          plain({
            map: id === 'juno' ? rep('denim_c', 4, true) : rep('cord_c', 3, true),
            normalMap: rep(id === 'juno' ? 'denim_n' : 'cord_n', 3),
            normalScale: new THREE.Vector2(0.6, 0.6),
            roughness: 0.95,
            side: THREE.DoubleSide,
            userData: { under: 1 },
          }),
          0.62,
          0.18,
          0.55,
        ),
      sleeve: () =>
        knit(
          plain({
            normalMap: rep('jersey_n', 8),
            roughness: 0.92,
            color: look ? '#ffffff' : id === 'you' ? '#b4b9c4' : '#ffffff',
          }),
        ),
      socks: () => plain({ roughness: 0.95 }),
      hat: () =>
        plain({
          normalMap: rep(
            (look ? look.hat === 'beanie' || look.hat === 'pom' : id === 'you') ? 'jersey_n' : 'denim_n',
            9,
          ),
          roughness: 0.95,
          side: THREE.DoubleSide,
        }),
      hair: () => cloth(plain({ roughness: 0.5, side: THREE.DoubleSide }), 1.68, 1.5, 0.8),
      shoes: () => plain({ roughness: 0.55 }),
      bag: () => plain({ roughness: 0.6 }),
      glasses: () =>
        plain({
          roughness: look?.glasses === 'bold' ? 0.36 : 0.18,
          metalness: look?.glasses === 'bold' ? 0.05 : 0.3,
        }),
      lens: () =>
        look?.glasses === 'shades'
          ? plain({
              vertexColors: false,
              color: '#14161e',
              roughness: 0.08,
              metalness: 0.35,
              transparent: true,
              opacity: 0.88,
              depthWrite: false,
            })
          : plain({ roughness: 0.06, transparent: true, opacity: 0.26, depthWrite: false }),
      limbs: () => wrapSkin(plain({ roughness: 0.52 })),
      head: () => ink(plain({ roughness: 0.5 })),
      neck: () => wrapSkin(plain({ roughness: 0.52 })),
    };
    const sewn = (m, print, cord, trim) => {
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, m.userData.cloth);
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vTp,vTn; varying float vE,vC;\n' + WRAP)
          .replace('#include <beginnormal_vertex>', 'vec3 cP_,objectNormal; float cC_; cloth(cP_,objectNormal,cC_);')
          .replace(
            '#include <begin_vertex>',
            'vec3 transformed=cP_; vTp=rest; vTn=vec3(0.,0.,rest.z<-.004?-1.:1.); vE=edge; vC=cC_;',
          );
        if (!print)
          s.vertexShader = s.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\n { vec4 q=projectionMatrix*(mvPosition-vec4(0.,0.,.085*smoothstep(.60,.76,rest.y),0.)); gl_Position.z=q.z/q.w*gl_Position.w; }',
          );
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vTp,vTn; varying float vE,vC;\n')
          .replace(
            '#include <normal_fragment_maps>',
            `#include <normal_fragment_maps>
        `,
          )
          .replace(
            '#include <map_fragment>',
            (print
              ? `float bk=step(vTp.z,-.008); float su=clamp((vTp.x*(1.-2.*bk)+.46)/.92,.002,.998); vec2 tu=vec2((su+bk)*.5,clamp((vTp.y-.72)/.85,.002,.998)); vec4 tc=textureGrad(map,tu,vec2(dFdx(vTp.x)*.543,dFdx(vTp.y)*1.176),vec2(dFdy(vTp.x)*.543,dFdy(vTp.y)*1.176)); diffuseColor.rgb*=mix(textureGrad(map,vec2(.004,tu.y),vec2(0.),vec2(0.)).rgb,tc.rgb,max(gl_FrontFacing&&vE>=0.?smoothstep(.10,.30,vTn.z*(1.-2.*bk)):0.,smoothstep(.235,.25,abs(vTp.x))));`
              : '#include <map_fragment>' +
                (cord
                  ? '\n { float a=vTp.x*430., f=fwidth(a); float r=sin(a)*(1.-smoothstep(.8,2.2,f)); diffuseColor.rgb*=1.+.10*r; }'
                  : '')) +
              `
        ${trim ? `if(vTp.y<1.38&&vE<.0235) diffuseColor.rgb=vec3(${new THREE.Color(trim).toArray().map((v) => v.toFixed(4))});` : ''}
        { float px=max(fwidth(vE),1e-5), rib=${print ? 'step(1.385,vTp.y)*(1.-smoothstep(.17,.19,abs(vTp.x)))' : '0.'}; // collar ribbing, a turned hem and its stitching
          float an=atan(vTp.x,vTp.z+.01); diffuseColor.rgb*=1.-rib*smoothstep(.0255,.0245,vE)*(.10+.12*smoothstep(.0,1.,sin(an*150.))*smoothstep(.004,.001,px)); float ln=smoothstep(max(px,.0011),0.,abs(vE-.0235))*step(.35,fract((vTp.x*1.+vTp.y*1.3+vTp.z)*95.)); diffuseColor.rgb*=1.-ln*.30*smoothstep(.006,.001,px); diffuseColor.rgb*=1.-.07*smoothstep(.027,.0235,vE); if(vE<-.5e-3) diffuseColor.rgb*=.80; if(!gl_FrontFacing){ vec2 ap=vec2(abs(vTp.x)-.215,vTp.y-1.235); diffuseColor.rgb*=mix(.50,.82,${print ? 'smoothstep(.17,.10,length(ap))*step(.02,vE)' : '0.'}); } }`,
          );
      };
      m.customProgramCacheKey = () => 'sewn' + print + !!cord + (trim || '');
      return m;
    };
    if (d.wear) {
      this.cuff = {};
      const T = d.wear.tee;
      for (const [n, tg] of [
        ['L', 2],
        ['R', 3],
      ]) {
        const h = this.rest['arm' + n],
          D = this.dir['arm' + n];
        let s = 0,
          c = 0;
        T.b.forEach((b, i) => {
          if (b === tg) {
            s += (T.p[i * 3] - h.x) * D.x + (T.p[i * 3 + 1] - h.y) * D.y + (T.p[i * 3 + 2] - h.z) * D.z;
            c++;
          }
        });
        this.cuff[n] = s / c;
      }
    }
    const wear = d.wear,
      skip = new Set(wear ? ['tee', 'pants', 'bag'] : []);
    /* Assemble part list: when customizing a character, mix sculpted & procedural hair/hats/glasses/shoes seamlessly! */
    const rawParts = { ...d.parts };
    let headGeoRef = null;
    if (look && crewAll) {
      delete rawParts.hair;
      delete rawParts.hat;
      delete rawParts.glasses;
      delete rawParts.lens;
      if (crewAll.teo?.parts?.shoes) rawParts.shoes = crewAll.teo.parts.shoes;
      const hMap = { shaggy: 'you', bob: 'juno', bowl: 'teo' };
      if (hMap[look.hair] && crewAll[hMap[look.hair]]?.parts?.hair) rawParts.hair = crewAll[hMap[look.hair]].parts.hair;
      const hatMap = { beanie: 'you', bucket: 'juno' };
      if (hatMap[look.hat] && crewAll[hatMap[look.hat]]?.parts?.hat) rawParts.hat = crewAll[hatMap[look.hat]].parts.hat;
      if ((look.glasses === 'round' || look.glasses === 'shades') && crewAll.teo?.parts?.glasses) {
        rawParts.glasses = crewAll.teo.parts.glasses;
        if (crewAll.teo.parts.lens) rawParts.lens = crewAll.teo.parts.lens;
      } else if (look.glasses === 'bold' && crewAll.teo?.parts?.lens) {
        rawParts.lens = crewAll.teo.parts.lens;
      }
    }
    for (const [k, p] of Object.entries(rawParts)) {
      if (skip.has(k)) continue;
      const g = decodeGeo(p),
        Q0 = g.attributes.position,
        uv = new Float32Array(Q0.count * 2);
      if (k === 'head') headGeoRef = g;
      if (look) {
        if (k === 'head' || k === 'neck') recolorSkin(g, look.skin, false);
        else if (k === 'limbs') recolorSkin(g, look.skin, true);
        else if (k === 'hair') recolorSolid(g, look.hairCol, 0.52, 1.18);
        else if (k === 'hat') recolorSolid(g, look.hatCol, 0.62, 1.15);
        else if (k === 'sleeve') recolorSolid(g, look.sleeveCol, 0.72, 1.12);
        else if (k === 'glasses') recolorSolid(g, look.glassCol, 0.7, 1.12);
        else if (k === 'shoes') recolorShoes(g, look.shoeCol, look.shoeAcc);
      }
      for (let i = 0; i < Q0.count; i++) {
        const x = Q0.getX(i),
          y = Q0.getY(i),
          b = Q0.getZ(i) < -0.008;
        uv[i * 2] =
          k === 'tee'
            ? b
              ? 0.5 + ((0.46 - x) / 0.92) * 0.5
              : ((x + 0.46) / 0.92) * 0.5
            : (b ? -x : x) + Q0.getZ(i) * 0.6;
        uv[i * 2 + 1] = k === 'tee' ? (y - 0.72) / 0.85 : y;
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      if (k === 'tee') g.deleteAttribute('color');
      if (wear && /sleeve|limbs/.test(k)) {
        // the arm inside a sleeve follows the arm and nothing else
        const J = g.attributes.skinIndex,
          W = g.attributes.skinWeight,
          nm = d.bones.map((b) => b.n);
        for (let i = 0; i < Q0.count; i++) {
          const x = Q0.getX(i);
          if (Math.abs(x) < 0.24 || Q0.getY(i) < 1.05) continue;
          const n = x > 0 ? 'L' : 'R',
            up = nm.indexOf('arm' + n);
          for (let c = 0; c < 4; c++)
            if (W.getComponent(i, c) > 0 && !/^(arm|fore|hand|fing|tips|thumb)/.test(nm[J.getComponent(i, c)]))
              J.setComponent(i, c, up);
        }
      }
      let mt = (M[k] || plain)();
      if (wear && /sleeve|limbs|socks|shoes|neck|head/.test(k)) {
        // whatever is inside a cuff or a trouser hem is drawn a few centimetres further away, so it can't show through the cloth
        const hem = Math.min(...wear.pants.p.filter((v, i) => i % 3 === 1)),
          dz = new Float32Array(Q0.count),
          z01 = (a, b, x) => {
            const t = clamp((x - a) / (b - a));
            return t * t * (3 - 2 * t);
          };
        for (let i = 0; i < Q0.count; i++) {
          const x = Q0.getX(i),
            y = Q0.getY(i),
            z = Q0.getZ(i),
            n = x > 0 ? 'L' : 'R';
          if (k === 'head') dz[i] = 0;
          else if (k === 'neck') dz[i] = 0.095 * z01(0.062, 0.08, Math.abs(x));
          else if (Math.abs(x) < 0.24 && y < 0.6)
            dz[i] = 0.1 * (k === 'shoes' ? 0 : hem > 0.15 ? z01(hem - 0.06, hem + 0.01, y) : z01(0.16, 0.22, y));
          else if (k === 'limbs' && fitId !== 'juno' && y > 0.99) dz[i] = 0.022 * z01(0.995, 1.025, y);
          else if (y > 0.9) {
            const h = this.rest['arm' + n],
              D = this.dir['arm' + n],
              u = (x - h.x) * D.x + (y - h.y) * D.y + (z - h.z) * D.z;
            dz[i] = 0.018 * (1 - z01(this.cuff[n] - 0.02, this.cuff[n] + 0.004, u)) + 0.05 * (1 - z01(0.07, 0.16, u));
          }
        }
        g.setAttribute('dz', new THREE.BufferAttribute(dz, 1));
        const old = mt.onBeforeCompile,
          key = mt.customProgramCacheKey?.() || '';
        mt.onBeforeCompile = (s) => {
          old?.call(mt, s);
          s.vertexShader = s.vertexShader
            .replace('#include <common>', '#include <common>\nattribute float dz;')
            .replace(
              '#include <project_vertex>',
              '#include <project_vertex>\n { vec4 q=projectionMatrix*(mvPosition-vec4(0.,0.,dz,0.)); gl_Position.z=q.z/q.w*gl_Position.w; }',
            );
        };
        mt.customProgramCacheKey = () => 'dz' + k;
      }
      const m = new THREE.SkinnedMesh(g, mt);
      m.bind(this.skel, new THREE.Matrix4());
      m.castShadow = k !== 'lens';
      m.receiveShadow = true;
      m.frustumCulled = false;
      if (k === 'lens') m.renderOrder = 3;
      this.root.add(m);
      if (!look && (fitId === 'teo' || fitId === 'you') && k === 'limbs') {
        const C = g.attributes.color;
        for (let i = 0; i < Q0.count; i++)
          if (Math.abs(Q0.getX(i)) < 0.24 && Q0.getY(i) > 0.07 && Q0.getY(i) < 0.62)
            C.setXYZW(i, 0.93, 0.896, 0.814, 1);
      } /* tall white socks */
      if (wear && k === 'limbs') {
        const hem = Math.min(...wear.pants.p.filter((v, i) => i % 3 === 1));
        for (let i = 0; i < Q0.count; i++) {
          const x = Q0.getX(i),
            y = Q0.getY(i);
          if (Math.abs(x) < 0.24 && y < 0.75) {
            const f = 1 - 0.52 * smooth(hem - 0.085, hem - 0.02, y),
              cx = Math.sign(x) * 0.101;
            Q0.setX(i, cx + (x - cx) * f);
            Q0.setZ(i, Q0.getZ(i) * f);
          }
        }
      } /* the leg is slimmer where nobody can see it */
      if (wear && k === 'neck') {
        const I = g.index.array,
          keep = [];
        for (let i = 0; i < I.length; i += 3)
          if (Math.min(Math.abs(Q0.getX(I[i])), Math.abs(Q0.getX(I[i + 1])), Math.abs(Q0.getX(I[i + 2]))) < 0.11)
            keep.push(I[i], I[i + 1], I[i + 2]);
        g.setIndex(keep);
      }
      if (wear && k === 'limbs') {
        // no need to draw legs inside trousers; they could only poke through
        const hem = Math.min(...wear.pants.p.filter((v, i) => i % 3 === 1)),
          I = g.index.array,
          keep = [];
        for (let i = 0; i < I.length; i += 3) {
          let hid = true;
          for (let j = 0; j < 3; j++) {
            const v = I[i + j],
              y = Q0.getY(v);
            if (Math.abs(Q0.getX(v)) > 0.24 || y < hem + (fitId === 'teo' ? 0.004 : 0.15)) hid = false;
          }
          if (fitId === 'teo' && !hid)
            for (let j = 0; j < 3; j++) {
              const v = I[i + j];
              if (Math.abs(Q0.getX(v)) < 0.24 && Q0.getY(v) > hem + 0.012) hid = true;
            }
          if (!hid) keep.push(I[i], I[i + 1], I[i + 2]);
        }
        g.setIndex(keep);
      }
    }
    /* Add procedural Sew hair/hat/glasses when a custom look selects one of them */
    if (look && headGeoRef) {
      const addExtra = (geo, kind) => {
        if (!geo) return;
        const m = new THREE.SkinnedMesh(geo, (M[kind] || plain)());
        m.bind(this.skel, new THREE.Matrix4());
        m.castShadow = true;
        m.receiveShadow = true;
        m.frustumCulled = false;
        this.root.add(m);
      };
      addExtra(buildSewHair(look, headGeoRef), 'hair');
      addExtra(buildSewHat(look, headGeoRef), 'hat');
      addExtra(buildSewGlasses(look), 'glasses');
    }
    if (wear) {
      const c0 = look ? look.strapCol : { you: '#4d5a3c', juno: '#e9e4d8', guard: '#000' }[id],
        pc = look ? look.pantsCol : { you: '#5d6b4a', juno: '#86a6d8', teo: '#d9cfb8', guard: '#1d2740' }[id],
        isDenim = look ? look.pantsMat === 'denim' : id === 'juno',
        isCord = look ? look.pantsMat === 'cord' : id !== 'juno' && id !== 'guard',
        teeTrim = look
          ? look.teeStyle === 'fc' || look.teeStyle === 'ringer'
            ? look.teeAcc
            : null
          : id === 'teo' && '#22305a',
        solid = (o, tint) =>
          new THREE.MeshStandardMaterial({ color: tint, side: THREE.DoubleSide, roughness: 0.92, ...o });
      let bag = null;
      if (wear.bag) {
        const bg = decodeGeo(wear.bag);
        if (look) recolorSolid(bg, look.bagCol, 0.68, 1.14);
        bag = new THREE.Mesh(bg, onTop(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), 0.014));
        bag.castShadow = bag.receiveShadow = true;
      }
      this.addUndershirt(d.bones);
      this.outfit = new Outfit(
        this,
        d.bones,
        wear,
        {
          tee: sewn(
            solid({ map: look ? drawTeeArt(look) : teeArt(id), normalMap: rep('jersey_n', 5) }, '#ffffff'),
            1,
            0,
            teeTrim,
          ),
          pants: sewn(
            solid(
              {
                ...(isDenim
                  ? { map: rep('denim_c', 4, true), normalMap: rep('denim_n', 3) }
                  : { normalMap: rep('jersey_n', 4) }),
                normalScale: new THREE.Vector2(0.35, 0.35),
                roughness: 0.95,
              },
              pc,
            ),
            0,
            isCord,
          ),
          bag,
        },
        { side: fitId === 'juno' ? -1 : 1, strap: c0 },
      );
    }
    this.pal = {};
    for (const [n, s] of [
      ['R', 1],
      ['L', -1],
    ]) {
      const F = this.dir['hand' + n],
        T = V(0, 0, 1).addScaledVector(F, -F.z).normalize();
      const N = T.clone().cross(F).multiplyScalar(s).normalize();
      this.pal[n] = {
        F,
        N,
        inv: new THREE.Quaternion()
          .setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, N, F.clone().cross(N)))
          .invert(),
        ax: F.clone().cross(N).normalize(),
      };
    }
    this.sp = {
      body: new Spring(9, 3.4, 0.72, 0.3),
      L: new Spring(3, 4.2, 0.78, 0),
      R: new Spring(3, 5.2, 0.82, 0),
      look: new Spring(2, 4.4, 0.75, 0.5),
      lean: new Spring(2, 2.6, 0.7, 0.2),
      sway: new Spring(3, 2.7, 0.3, 0),
    };
    this.foot = { L: { p: V(), sw: 1, a: V(), b: V(), q: 0 }, R: { p: V(), sw: 1, a: V(), b: V(), q: 0 } };
    this.lv = V();
    this.lp = V();
    Object.assign(this, {
      pos: V(),
      yaw: 0,
      face: 0,
      vel: V(),
      phase: 0,
      speed: 0,
      vy: 0,
      wind: 0,
      swing: 9,
      reach: null,
      look: null,
      hold: 1,
      t: Math.random() * 9,
      spinT: 0,
      sad: 0,
      cheer: 0,
      back: 0,
      hand: V(),
      crouch: 0,
      ready: 0,
      rw: 0,
      grab: 9,
      em: null,
      emT: 0,
      full: 0,
      mood: null,
      tossH: 0,
      tossT: 1 + Math.random() * 2,
      land: 9,
      wasAir: 0,
      init: 0,
    });
    if (Actor.clips) this.mover = new Mover(this, Actor.clips);
  }
  limb(a, b, target, pole) {
    const A = this.B[a],
      sh = A.getWorldPosition(V()),
      l1 = this.len[a],
      l2 = this.len[b],
      d = tmp.copy(target).sub(sh);
    let L = clamp(d.length(), 0.06, (l1 + l2) * 0.998);
    d.normalize();
    const c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1),
      pl = tmp2.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(),
      el = sh
        .clone()
        .addScaledVector(d, l1 * c)
        .addScaledVector(pl, l1 * Math.sqrt(1 - c * c)),
      en = sh.clone().addScaledVector(d, L);
    this.point(a, el.clone().sub(sh));
    this.point(b, en.sub(el));
  }
  point(n, w) {
    const o = this.B[n];
    this.root.getWorldQuaternion(q3);
    const lw = w.normalize().applyQuaternion(q1.copy(q3).invert());
    q2.setFromUnitVectors(this.dir[n], lw).premultiply(q3);
    o.parent.getWorldQuaternion(q1).invert();
    o.quaternion.copy(q1.multiply(q2));
    o.updateWorldMatrix(false, true);
  }
  /** Arm IK with a real elbow hinge. Every bone is set from two axes (its direction and the hinge), so there is no pose where it can flip. */
  arm(n, target, pole, dt, noPush = false) {
    const s = n === 'R' ? -1 : 1,
      K = this.pal[n],
      up = this.B['arm' + n],
      fo = this.B['fore' + n],
      l1 = this.len['arm' + n],
      l2 = this.len['fore' + n],
      sh = up.getWorldPosition(V());
    this.root.getWorldQuaternion(q3);
    const inv = q3.clone().invert(),
      d = target.clone().sub(sh).applyQuaternion(inv);
    let L = d.length();
    if (!noPush && L < 0.36) {
      const u = 1 - L / 0.36;
      d.addScaledVector(V(s * 0.55, -0.1, 0.85).normalize(), u * 0.34);
      L = Math.max(0.2, d.length());
    } else if (noPush && L < 0.16) {
      L = 0.16;
    }
    L = Math.min(L, (l1 + l2) * (this.rw > 0.3 ? 0.955 : 0.985));
    d.normalize();
    // the elbow direction glides; it never jumps, and never lines up with the arm
    const want = V(pole[0], pole[1], pole[2]).normalize(),
      pp = (this['pole' + n] ||= want.clone());
    pp.lerp(want, 1 - Math.exp(-13 * dt)).normalize();
    let pl = pp.clone().addScaledVector(d, -pp.dot(d));
    const m = pl.length();
    if (m < 0.35) {
      const alt = V(s * 0.5, -1, -0.25);
      alt.addScaledVector(d, -alt.dot(d)).normalize();
      pl.lerp(alt.multiplyScalar(0.35), 1 - m / 0.35);
    }
    pl.normalize();
    const pv = this['pv' + n];
    if (pv) {
      const q = pv.clone().addScaledVector(d, -pv.dot(d));
      if (q.lengthSq() > 0.01) {
        q.normalize();
        const an = q.angleTo(pl),
          mx = 15 * dt;
        if (an > mx) {
          const out = V(s, -0.6, 0),
            way =
              an > 2.6
                ? Math.sign(out.dot(q.clone().cross(d).negate())) || 1
                : Math.sign(d.dot(q.clone().cross(pl))) || 1;
          pl.copy(q.applyAxisAngle(d, way * mx));
        }
      }
    }
    this['pv' + n] = pl.clone();
    const c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1),
      ud = d
        .clone()
        .multiplyScalar(c)
        .addScaledVector(pl, Math.sqrt(1 - c * c))
        .normalize(),
      fd = d.clone().multiplyScalar(L).addScaledVector(ud, -l1).normalize(),
      h = ud.clone().cross(pl.clone().negate()).normalize();
    const F = (x, y) =>
      new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
    const h2 = h.clone().addScaledVector(fd, -h.dot(fd)).normalize();
    const set = (o, w) => {
      o.parent.getWorldQuaternion(q1).invert();
      o.quaternion.copy(q1.multiply(q2.copy(q3).multiply(w)));
      o.updateWorldMatrix(false, true);
    };
    const R = (this.hinge ||= {});
    R[n] ||= (() => {
      const mk = (b) => {
        const D = this.dir[b],
          H = D.clone()
            .cross(V(0, 0, 1))
            .normalize();
        return F(D, H).invert();
      };
      return { u: mk('arm' + n), f: mk('fore' + n) };
    })();
    const q = this.swing < 0.26 && n === 'R' ? 60 : 17;
    set(up, F(ud, h).multiply(R[n].u));
    this.calm('arm' + n, q, dt);
    set(fo, F(fd, h2).multiply(R[n].f));
    this.calm('fore' + n, q * 1.35, dt);
  }
  /** nobody's joints move faster than this */
  calm(n, max, dt) {
    const o = this.B[n],
      k = 'c_' + n,
      p = this[k];
    if (p) {
      const d = p.angleTo(o.quaternion),
        m = max * dt;
      if (d > m) {
        o.quaternion.copy(p.slerp(o.quaternion, m / d));
        o.updateWorldMatrix(false, true);
      }
    }
    this[k] = o.quaternion.clone();
  }
  /** point the fingers and palm where the pose asks, easing there, and never further than a wrist can bend */
  orient(n, f, p, dt, k) {
    const K = this.pal[n],
      o = this.B['hand' + n],
      F = V(f[0], f[1], f[2]).normalize(),
      N = V(p[0], p[1], p[2]);
    N.addScaledVector(F, -N.dot(F));
    if (N.lengthSq() < 0.02 || !isFinite(N.x)) {
      /* fingers and palm asked to point the same way: hold the last wrist, don't snap straight */
      if (this['lq' + n]) o.quaternion.copy(this['lq' + n]);
      return;
    }
    N.normalize();
    q2.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, N, F.clone().cross(N))).multiply(K.inv);
    const g = (this['hq' + n] ||= q2.clone());
    g.slerp(q2, 1 - Math.exp(-k * dt));
    this.root.getWorldQuaternion(q3);
    o.parent.getWorldQuaternion(q1).invert();
    const loc = q1.multiply(q3.multiply(g)),
      an = 2 * Math.acos(Math.min(1, Math.abs(loc.w))),
      mx = 1.75;
    o.quaternion.identity().slerp(loc, an > mx ? mx / an : 1);
    const pl = this['lq' + n];
    if (pl) {
      const d = pl.angleTo(o.quaternion),
        lim = 14 * dt;
      if (d > lim) o.quaternion.copy(pl.clone().slerp(o.quaternion, lim / d));
    }
    this['lq' + n] = o.quaternion.clone();
    o.updateWorldMatrix(false, true);
  }
  throwNow() {
    this.swing = 0;
    this.swBack = this.back > 0.5;
    this.tossH = 0;
  }
  /** ball meets hand: v is the ball's velocity, so the arms give with it */
  catchNow(v, q = 1) {
    this.grab = 0;
    this.reach = null;
    this.rw = 0;
    this.mover?.caught(v);
    const c = Math.cos(-this.face),
      s = Math.sin(-this.face),
      lx = v.x * c + v.z * s,
      lz = -v.x * s + v.z * c;
    const m = clamp(9 / (Math.hypot(v.x, v.y, v.z) || 1), 0, 1);
    this.sp.R.kick([lx * 0.22 * m, v.y * 0.2 * m, lz * 0.22 * m]);
    this.sp.L.kick([lx * 0.15 * m, v.y * 0.14 * m, lz * 0.15 * m]);
    this.sp.body.kick([lx * 0.05, -0.5, lz * 0.06, lz * -0.1, 0, 0, lz * -0.16, lx * 0.1, 0]);
  }
  /** a ball comes past too close: pull away, hands up. from: where it is */
  flinch(from) {
    if (this.pk || this.wind > 0.05 || (this.flT || 0) > this.t) return;
    this.flT = this.t + 1.2;
    const C = Math.cos(this.face),
      S = Math.sin(this.face),
      x = (from.x - this.pos.x) * C - (from.z - this.pos.z) * S,
      z = (from.x - this.pos.x) * S + (from.z - this.pos.z) * C,
      l = Math.hypot(x, z) || 1,
      k = 1 / l;
    this.sp.body.kick([
      -x * k * 0.9,
      -0.8,
      -z * k * 0.8,
      z * k * 0.5,
      0,
      x * k * 0.9,
      z * k * -1.4,
      x * k * -2.2,
      x * k * 1.6,
    ]);
    this.sp.L.kick([0.4, 5.5, 3.2]);
    this.sp.R.kick([-0.4, 5, 3]);
  }
  emote(n, t) {
    if (this.em && this.emT < 0.25) return;
    this.em = n;
    this.emT = n === 'bail' || n === 'clap' ? 0 : -Math.max(0, 0.3 - this.grab);
    this.emD = t;
  }
  /** jerk the whole body, e.g. when a shot misses */
  jolt(k) {
    this.sp.body.kick([0, -k, 0, k * 0.6, 0, 0, k * 1.6, 0, 0]);
  }
  step(f, to, dur) {
    const o = this.foot[f];
    o.a.copy(o.p);
    o.b.copy(to);
    o.sw = 0;
    o.d = dur;
  }
  update(dt, groundY) {
    if (dt <= 0) return;
    this.t += dt;
    const B = this.B,
      r = this.root,
      want = Math.hypot(this.vel.x, this.vel.z),
      gone = Math.hypot(this.pos.x - this.lp.x, this.pos.z - this.lp.z) / dt;
    /* how fast the body really travels: against a wall the feet must not run on the spot */
    this.went = !this.init || gone > 25 ? want : damp(this.went ?? want, Math.min(gone, want), 22, dt);
    const sp = Math.min(want, this.went + 0.25);
    this.speed = damp(this.speed, sp, 14, dt);
    this.swing += dt;
    this.grab += dt;
    this.land += dt;
    if (this.spinT > 0) this.spinT = Math.max(0, this.spinT - dt);
    const spin = this.spinT > 0 ? (1 - ease(0, 0.55, this.spinT)) * TAU : 0;
    /* heading: which way the body points while it runs under a ball. yaw stays on the ball: the rules use it */
    this.face += angleDiff(this.face, (this.heading ?? this.yaw) + this.back * Math.PI) * (1 - Math.exp(-15 * dt));
    const yaw = this.face + spin;
    r.position.copy(this.pos);
    r.rotation.set(0, yaw, 0);
    const S = Math.sin(yaw),
      C = Math.cos(yaw),
      W = (x, y, z) => V(this.pos.x + x * C + z * S, this.pos.y + y, this.pos.z - x * S + z * C),
      run = clamp(this.speed / 5.2),
      mov = this.speed > 0.35 && sp > 0.55;
    const airH = this.pos.y - groundY,
      air = !this.pk && airH > 0.05 ? 1 : 0;
    if (this.wasAir && !air && !this.pk) {
      this.land = 0;
      const lm = this.landMag || 0.7;
      if (!this.mover) this.sp.body.kick([0, -1.5 * lm, 0, 0, 0, 0, 0.6 * lm, 0, 0]);
    }
    this.wasAir = air;
    // acceleration drives lean, cloth and hair
    const ax = (this.vel.x - this.lv.x) / dt,
      az = (this.vel.z - this.lv.z) / dt;
    this.lv.copy(this.vel);
    const la = clamp((ax * S + az * C) * 0.012, -0.15, 0.3),
      ls = clamp((ax * C - az * S) * 0.01, -0.22, 0.22),
      fv = (this.vel.x * S + this.vel.z * C) / 5.2,
      sv = (this.vel.x * C - this.vel.z * S) / 5.2,
      /* the recorded runs already lean into it; the formulas need telling */
      ln = this.sp.lean.to([la + fv * (this.mover && !this.pk ? 0.03 : 0.2), -ls - sv * 0.12], dt);
    if (this.mover && !this.pk) {
      const M = this.mover;
      if (this.wasPk) M.takeOver();
      this.wasPk = false;
      if (this.init && this.lp.distanceTo(this.pos) > 1.5) M.fresh = true;
      this.init = 1;
      this.ready = damp(this.ready, this.wantReady ? 1 : 0, 9, dt);
      this.feel(dt);
      const vy = clamp((this.pos.y - (this.py0 ?? this.pos.y)) / dt, -20, 20);
      this.py0 = this.pos.y;
      this.lp.copy(this.pos);
      if (this.land < 0.05 && this.landMag !== 0) {
        this.landMag = 0; /* the knees do this now: Mover.step */
      } else if (this.land > 0.1) this.landMag = 0.75;
      M.step(dt, groundY, { S, C, sp, air, lean: ln, vy });
      r.updateMatrixWorld(true);
      return this.finish(dt, { run, air, yaw, S, C, gx: M.gx, gy: M.gyy, cL: M.cL, cR: M.cR });
    }
    if (this.mover && !this.wasPk) this.grabOn();
    this.wasPk = !!this.pk;
    this.py0 = this.pos.y;
    // ---- feet: planted in the world, stepping when the body leaves them behind ----
    const w = this.wind,
      W0 = this.swing < 0.55,
      rd = (this.ready = damp(this.ready, this.wantReady ? 1 : 0, 9, dt)),
      wide =
        0.1 +
        0.055 * (1 - run) +
        0.05 * Math.max(rd, w) +
        (W0 ? (this.swBack ? 0.07 : 0.03) : 0) +
        (this.em === 'bail' || this.em === 'big' ? 0.07 : this.em === 'pump' ? 0.04 : 0),
      md = mov ? V(this.vel.x, 0, this.vel.z).normalize() : V(S, 0, C);
    const lat = (this.lat = damp(this.lat || 0, mov ? Math.abs(md.x * C - md.z * S) : 0, 10, dt)),
      cyc = lerp(0.95, 2.75, run) * (1 - 0.48 * lat),
      duty = lerp(0.62, 0.36, run);
    if (mov && !air)
      this.phase = (this.phase + ((sp < this.speed * 0.88 ? Math.max(this.speed, 3.4) : this.speed) / cyc) * dt) % 1;
    const F = this.foot;
    if (!this.init || this.lp.distanceTo(this.pos) > 1.5) {
      this.init = 1;
      for (const [n, s] of [
        ['L', 1],
        ['R', -1],
      ])
        F[n].p.copy(W(s * wide, 0, 0));
      for (const k of Object.values(this.sp)) k.px = null;
    }
    this.lp.copy(this.pos);
    {
      const fo = (this.fo ||= { L: [0, 0], R: [0, 0], t: 1 + Math.random() * 4 });
      if (mov || w > 0.05 || rd > 0.1 || this.em || this.id === 'guard') {
        fo.L = [0, 0];
        fo.R = [0, 0];
        fo.t = Math.max(fo.t, 1.2);
      } else if ((fo.t -= dt) < 0) {
        const k = Math.random() < 0.5 ? 'L' : 'R';
        fo[k] = [Math.random() * 0.07, (Math.random() - 0.45) * 0.2];
        fo.t = 2 + Math.random() * 4.5;
      }
    }
    for (const [n, s, off] of [
      ['L', 1, 0],
      ['R', -1, 0.5],
    ]) {
      const f = F[n],
        home = W(
          s * (wide + this.fo[n][0]),
          0,
          this.fo[n][1] +
            (n === 'L' ? 0.05 : -0.05) * (1 - run) +
            (n === 'L' ? 0.17 : -0.15) * w * (this.back > 0.5 ? 0 : 1) +
            (W0 && !this.swBack ? (n === 'L' ? 0.26 : -0.02) : 0) +
            (this.sk > 0.02 ? (this.ahead === n ? 0.27 : -0.12) : 0),
        );
      if (mov) {
        const o = F[n === 'L' ? 'R' : 'L'];
        if ((f.p.x - o.p.x) * S + (f.p.z - o.p.z) * C > 0.05) this.ahead = n;
      }
      home.y = groundY;
      f.lift = 0;
      f.pitch = 0;
      if (air) {
        const t = W(s * (wide + 0.02), 0, n === 'L' ? 0.1 : -0.2);
        t.y = this.pos.y + (n === 'L' ? 0.22 : 0.1);
        f.p.lerp(t, 1 - Math.exp(-14 * dt));
        f.pitch = n === 'L' ? 0.3 : 0.8;
        f.sw = 1;
        f.air = 1;
        continue;
      }
      if (f.air) {
        f.air = 0;
        f.p.copy(home);
      }
      if (this.spinT > 0) {
        f.sw = 1;
        f.st = 2;
        f.p.lerp(home, 1 - Math.exp(-30 * dt));
        const u = Math.sin(spin * 2 + (n === 'L' ? 0 : Math.PI));
        f.p.y = groundY + Math.max(0, u) * 0.055;
        f.pitch = 0.35;
        continue;
      } /* turning on the balls of the feet */
      if (mov) {
        const p = (this.phase + off) % 1;
        if (p < duty) {
          if (f.st !== 1) {
            f.st = 1;
            f.p.y = groundY;
          }
          const ahead = V(this.pos.x, 0, this.pos.z)
            .addScaledVector(md, cyc * (duty * 0.5 - p) * 0.98)
            .add(V(C * s * wide * 0.8, 0, -S * s * wide * 0.8));
          {
            const far = Math.hypot(ahead.x - f.p.x, ahead.z - f.p.z),
              e = (this.brake > 0.12 ? 0 : 0.015) + 0.28 * smooth(this.brake > 0.12 ? 0.55 : 0.3, 0.85, far);
            f.p.x = lerp(f.p.x, ahead.x, e);
            f.p.z = lerp(f.p.z, ahead.z, e);
          }
          f.p.y = groundY;
          f.pitch = p > duty * 0.68 ? ease(duty * 0.68, duty, p) * 0.75 : -0.22 * (1 - ease(0, duty * 0.22, p));
        } else {
          if (f.st !== 0) {
            f.st = 0;
            f.a.copy(f.p);
          }
          const q = (p - duty) / (1 - duty),
            e = q * q * (3 - 2 * q),
            land = V(this.pos.x, groundY, this.pos.z)
              .addScaledVector(md, cyc * (duty * 0.5 + (1 - p) * 1))
              .add(V(C * s * wide * 0.8, 0, -S * s * wide * 0.8));
          f.p.lerpVectors(f.a, land, e);
          f.p.y = groundY + Math.sin(Math.PI * Math.pow(q, 0.8)) * lerp(0.05, 0.4, Math.pow(run, 1.5));
          f.pitch = lerp(0.95 * run + 0.25, -0.25, ease(0.15, 0.95, q));
        }
        f.sw = 1;
      } else {
        f.st = 2;
        if (f.sw < 1) {
          f.sw = Math.min(1, f.sw + dt / f.d);
          const e = ease(0, 1, f.sw);
          f.p.lerpVectors(f.a, f.b, e);
          f.p.y = groundY + Math.sin(Math.PI * f.sw) * 0.055;
          f.pitch = Math.sin(Math.PI * f.sw) * 0.25;
        } else {
          f.p.y = damp(f.p.y, groundY, 20, dt);
          const o = F[n === 'L' ? 'R' : 'L'],
            d = Math.hypot(home.x - f.p.x, home.z - f.p.z);
          if (W0 && n === 'R' && !this.swBack)
            f.pitch = 0.75 * ease(0.1, 0.24, this.swing) * (1 - ease(0.42, 0.55, this.swing));
          if (o.sw >= 1 && !(this.stopT < 0.2) && d > (W0 ? 0.07 : 0.105))
            this.step(n, home.clone().addScaledVector(this.vel, 0.08), W0 || w > 0.2 ? 0.13 : 0.21);
        }
      }
    }
    if (!air) {
      const g = (F.L.p.x - F.R.p.x) * C - (F.L.p.z - F.R.p.z) * S,
        need = lerp(0.215, 0.188, run * (1 - lat)) - g;
      if (need > 0) {
        const L = F.L.sw < 1 || F.L.st === 0,
          Rr = F.R.sw < 1 || F.R.st === 0,
          kl = L === Rr ? 0.5 : L ? 1 : 0;
        F.L.p.x += C * need * kl;
        F.L.p.z -= S * need * kl;
        F.R.p.x -= C * need * (1 - kl);
        F.R.p.z += S * need * (1 - kl);
      }
    } // legs never pass through each other
    // ---- pose: layers from calm to loud ----
    /* a walker is highest over the standing foot, a runner lowest */
    const bob =
        mov && !air ? Math.cos(TAU * 2 * (this.phase - duty * 0.5)) * lerp(0.02, -0.045, smooth(0.2, 0.5, run)) : 0,
      /* left foot is furthest forward at phase 0, so the left arm must be furthest back there. The lead makes up for the lag of the hand springs */
      sw0 = Math.cos(TAU * (this.phase + lerp(0.05, 0.12, run)));
    let p = this.hold ? P['idle_' + this.id] || P.idle : P.empty;
    if (this.id === 'guard') p = P.empty;
    p = [...p];
    const br = Math.sin(this.t * 1.9);
    p[1] += br * 0.004;
    p[6] += br * 0.012;
    {
      const st = (1 - run) * (1 - rd) * (mov ? 0 : 1),
        a = Math.sin(this.t * 1.05),
        sh = Math.sign(a) * Math.pow(Math.abs(a), 0.35),
        W = (this.shift = damp(this.shift || 0, sh * st, 3.2, dt));
      p[0] += W * 0.05;
      p[5] += W * 0.055;
      p[8] -= W * 0.075;
      p[1] -= Math.abs(W) * 0.01;
      p[4] += (W * 0.07 + Math.sin(this.t * 0.41) * 0.05) * st;
      p[7] += Math.sin(this.t * 0.53 + 1) * 0.11 * st;
      p[9] += W * 0.025;
      p[11] += Math.sin(this.t * 0.8) * 0.03 * st;
      p[10] -= Math.abs(W) * 0.01;
    }
    p[10] += br * 0.006;
    p[19] += br * 0.006;
    {
      const calm =
          !mov && rd < 0.05 && w < 0.02 && !this.em && this.rw < 0.05 && this.swing > 1.2 && this.grab > 1.2 && !air,
        hb = HABIT[this.id];
      this.nextHabit ??= 1.5 + Math.random() * 5;
      if (!calm || !hb) {
        if (this.hab !== undefined) this.hab = undefined;
      } else if (this.hab === undefined) {
        if ((this.nextHabit -= dt) < 0) {
          this.hab = 0;
          this.nextHabit = 5 + Math.random() * 7;
        }
      } else if ((this.hab += dt) > 1.7) this.hab = undefined;
      const u = this.hab === undefined ? 0 : ease(0, 0.34, this.hab) * (1 - ease(1.25, 1.65, this.hab));
      this.hk = damp(this.hk || 0, u, 16, dt);
      if (this.hk > 0.01 && hb) {
        const h = this.hk,
          rub = Math.sin((this.hab ?? 0) * 15) * 0.014 * h;
        hb[0].forEach((v, i) => (p[9 + i] += (v + (i === 1 ? rub : 0) - p[9 + i]) * h));
        hb[1].forEach((v, i) => (p[12 + i] += (v - p[12 + i]) * h));
        hb[2].forEach((v, i) => (p[15 + i] += (v - p[15 + i]) * h));
        p[27] += (hb[3] - p[27]) * h;
        p[8] += hb[4] * 0.5 * h;
        p[5] -= hb[4] * 0.3 * h;
        const beat = Math.sin((this.hab ?? 0) * 7.4);
        if (this.id === 'juno') {
          p[0] += 0.035 * h;
          p[5] += 0.06 * h;
          p[7] += 0.12 * beat * h;
        } else if (this.id === 'teo') {
          p[1] += Math.abs(beat) * 0.022 * h;
          p[6] += 0.05 * h;
          p[4] += 0.08 * beat * h;
        } else {
          p[1] -= 0.03 * h;
          p[6] -= 0.07 * h;
          p[4] += 0.1 * h;
        }
      }
    }
    if (rd > 0.01) {
      const q = [...P.ready];
      q[1] += Math.sin(this.t * 9) * 0.008;
      p = mixP(p, q, rd * (1 - run * 0.55));
    }
    if ((run > 0.02 && this.id !== 'guard') || mov) {
      const a = sw0 * lerp(0.16, 0.34, run),
        ch = { juno: [-0.05, 0.045, 0.03, -0.05, 0.07], teo: [0.0, 0.025, 0.055, 0.04] }[this.id] || [0, 0, 0, 0],
        easy = 1 - smooth(0.45, 0.85, run),
        up = lerp(0.86, 1.1, Math.pow(run, 1.5)) + ch[0] * easy,
        q = [...p];
      q[0] = sw0 * ch[1] * easy;
      q[1] = -0.02 - run * 0.05;
      q[3] = run * 0.08;
      q[4] = sw0 * -0.22 * run;
      q[5] = Math.cos(TAU * this.phase) * (0.05 * run + ch[2] * easy);
      q[8] = -Math.cos(TAU * this.phase) * ch[2] * 1.3 * easy;
      q[6] = 0.05 + run * 0.1 + ch[3] * easy;
      q[7] = sw0 * 0.38 * run;
      const A = a * 1.18;
      q.splice(
        9,
        9,
        0.25 + (ch[4] || 0) + A * (A > 0 ? 0.1 : 0.3) * run,
        up - A * 0.42 + run * 0.03,
        -(A > 0 ? A * 0.62 : A) + 0.12,
        -0.12 + A * 0.3,
        0.15 - A * 0.9 * run,
        1,
        -1,
        0,
        0.1,
      );
      if (!this.hold || run > 0.22)
        q.splice(
          18,
          9,
          -0.25 + A * (A > 0 ? 0.3 : 0.1) * run,
          up + A * 0.42 + run * 0.03,
          (A < 0 ? A * 0.62 : A) + 0.12,
          0.12 + A * 0.3,
          0.15 + A * 0.9 * run,
          1,
          1,
          0,
          0.1,
        );
      q[27] = 0.75;
      p = mixP(p, q, Math.min(1, run * 1.25 + 0.12));
    }
    if (this.sad > 0.01) p = mixP(p, P.bail, clamp(this.sad) * 0.45);
    if (this.crouch > 0.05) p[1] -= this.crouch;
    {
      const br = (this.brake = damp(
        this.brake || 0,
        clamp((this.speed - sp) / 1.5) * (sp < this.speed ? 1 : 0),
        11,
        dt,
      ));
      p[1] -= br * 0.1;
      p[3] -= br * 0.1;
      p[6] -= br * 0.2;
      p[2] -= br * 0.02;
      p[9] += br * 0.1;
      p[10] += br * 0.1;
      p[11] += br * 0.22;
      p[18] -= br * 0.08;
      p[19] += br * 0.06;
      p[20] += br * 0.14;
      p[4] += br * 0.1;
      const L = this.land;
      if (L < 0.52) {
        const lm = this.landMag || 0.75,
          k = (L < 0.09 ? ease(0, 0.09, L) : 1 - ease(0.14, 0.52, L)) * lm;
        p[1] -= 0.245 * k;
        p[2] -= 0.03 * k;
        p[6] += 0.3 * k;
        p[3] += 0.1 * k;
        p[10] -= 0.1 * k;
        p[19] -= 0.08 * k;
      } else this.landMag = 0.75;
    }
    if (mov && this.speed > 3) this.stopT = 0;
    else if (this.stopT !== undefined) this.stopT += dt;
    if (mov) this.stopT = this.speed > 3 ? 0 : undefined;
    const st = this.stopT > 0 && this.stopT < 0.75 && !air ? this.stopT : 0,
      sk = (this.sk = st ? ease(0, 0.1, st) * (1 - ease(0.26, 0.75, st)) : 0);
    if (sk > 0.001) {
      const over = ease(0.04, 0.17, st) * (1 - ease(0.2, 0.6, st));
      const back = ease(0, 0.07, st) * (1 - ease(0.09, 0.22, st));
      p[1] -= 0.14 * sk;
      p[2] -= 0.06 * sk;
      p[3] += 0.06 * sk - 0.13 * back;
      p[6] -= 0.16 * back;
      p[6] += 0.34 * over - 0.1 * sk * (1 - over);
      const h = 1 - this.rw;
      p[9] += 0.1 * sk * h;
      p[10] += (0.17 * over + 0.05 * sk) * h;
      p[11] += (0.3 * over + 0.04 * sk) * h;
      p[18] -= 0.06 * sk * h;
      p[19] += 0.06 * over * h;
      p[20] += 0.1 * over * h;
    }
    this.airT = air ? (this.airT || 0) + dt : 0;
    if (air) {
      const up = ease(0, 0.12, this.airT),
        dn = ease(0.26, 0.55, this.airT),
        k = up * (1 - dn * 0.55);
      p[1] += 0.03;
      p[6] -= 0.1 * k;
      p[8] += 0.05 * k;
      p = mixP(
        p,
        [
          ...p.slice(0, 9),
          0.42,
          1.5,
          0.06,
          0.35,
          0.85,
          0.2,
          -0.7,
          0.1,
          0.7,
          -0.33,
          1.42,
          0.24,
          -0.1,
          0.6,
          0.8,
          0.2,
          0.8,
          -0.5,
          0.1,
          0.55,
        ],
        k * 0.85,
      );
    }
    if (w > 0.01) {
      const q = [...(this.back > 0.5 ? P.bwind : P.wind)],
        sh = this.full * 0.006;
      for (const i of [18, 19, 20]) q[i] += (Math.random() - 0.5) * sh;
      const H = (this.windT = (this.windT || 0) + dt),
        b1 = Math.sin(H * 4.2),
        b2 = Math.sin(H * 2.1 + 0.5);
      q[1] += b1 * 0.014 - 0.02 * this.full;
      q[0] += b2 * 0.014;
      q[4] -= 0.1 * this.full + b2 * 0.02;
      q[7] -= 0.1 * this.full;
      const co = ease(0.05, 1.3, H);
      q[4] -= 0.16 * co;
      q[7] -= 0.1 * co;
      q[1] -= 0.035 * co;
      q[2] -= 0.03 * co;
      q[19] += 0.03 * co;
      q[20] -= 0.04 * co;
      q[18] += b2 * 0.012;
      q[19] += b1 * 0.012;
      q[20] -= 0.04 * this.full;
      q[10] += b1 * 0.01;
      p = mixP(p, q, ease(0, 1, w));
    } else this.windT = 0;
    const hold = mov ? 0.3 : 0.5;
    let direct = 0;
    if (this.swing < hold + 0.32) {
      const t = this.swing,
        [A, H, Z] = this.swBack ? [P.bwind, P.bwhip, P.bfollow] : [P.wind, P.whip, P.follow];
      const q =
        t < 0.075 ? mixP(A, H, ease(0, 0.075, t)) : t < 0.24 ? mixP(H, Z, 1 - (1 - (t - 0.075) / 0.165) ** 2.2) : Z;
      p = mixP(p, q, 1 - ease(hold, hold + 0.32, t));
      direct = t < 0.26 ? 1 : 0;
    }
    if (this.reach) this.rw = damp(this.rw, 1, 20, dt);
    else this.rw = damp(this.rw, 0, 9, dt);
    if (this.rw > 0.02 && (this.reach || this.lr)) {
      const g = this.reach
        ? this.lr
          ? this.lr.lerp(this.reach, 1 - Math.exp(-28 * dt))
          : (this.lr = this.reach.clone())
        : this.lr;
      const lx = (g.x - this.pos.x) * C - (g.z - this.pos.z) * S,
        lz = (g.x - this.pos.x) * S + (g.z - this.pos.z) * C,
        ly = g.y - this.pos.y,
        d = V(lx + 0.15, ly - 1.38, lz).normalize();
      const q = [...p],
        low = clamp((1.0 - ly) * 1.1, 0, 0.8),
        cy = clamp(lx * -0.4, -0.35, 0.35);
      q[0] = clamp(lx * 0.22, -0.14, 0.14);
      q[1] = -0.06 - low * 0.3 + clamp(ly - 1.75, 0, 0.2) * 0.4;
      q[2] = clamp(lz * 0.12, -0.04, 0.12);
      q[6] = 0.1 + low * 0.75 - clamp(ly - 1.5, 0, 0.5) * 0.4;
      q[7] = cy;
      q[8] = clamp(lx * -0.35, -0.3, 0.3);
      const f = [d.x * 0.6, d.y * 0.6 + (ly > 1.1 ? 0.55 : -0.35), d.z * 0.8],
        pm = [d.x * -0.2 + 0.15, ly > 1.1 ? 0.25 : 0.9, ly > 1.1 ? 0.9 : 0.35];
      q.splice(18, 9, lx - 0.035, ly - 0.02, lz - 0.07, ...f, ...pm);
      if (this.two) q.splice(9, 9, lx + 0.085, ly - 0.02, lz - 0.07, ...f, -pm[0], pm[1], pm[2]);
      q[28] = -0.08;
      q[27] = -0.08;
      p = mixP(p, q, this.rw);
    }
    if (this.rw < 0.02) this.lr = null;
    if (this.grab < 0.5) p = mixP(p, P.hug, (1 - ease(0.26, 0.5, this.grab)) * ease(0, 0.05, this.grab));
    if (this.cheer > 0 && !this.em)
      this.emote(this.cheer > 1.7 ? 'big' : Math.random() < 0.5 ? 'pump' : 'big', Math.min(1.5, this.cheer));
    this.cheer = 0;
    if (this.em) {
      this.emT += dt;
      const t = this.emT,
        D = this.emD,
        k = ease(0, 0.14, t) * (1 - ease(D - 0.34, D, t));
      if (t >= D) this.em = null;
      else if (t > 0) {
        let q;
        if (this.em === 'pump') {
          const u =
            t < 0.06
              ? 0
              : t < 0.3
                ? outBack((t - 0.06) / 0.24)
                : 1 - 0.1 * (1 - Math.cos((t - 0.3) * 9)) * (1 - ease(0.3, D, t));
          q = mixP(P.pumpA, P.pumpB, u);
        } else if (this.em === 'big') {
          const u = t < 0.08 ? 0 : t < 0.36 ? outBack((t - 0.08) / 0.28) : 1;
          q = mixP(P.bigA, P.bigB, u);
          if (t > 0.3) {
            const s = Math.sin(t * 9.5) * ease(0.28, 0.46, t);
            q[9] += s * 0.05;
            q[18] += s * 0.05;
            q[10] -= (0.5 + 0.5 * s) * 0.3;
            q[19] -= (0.5 - 0.5 * s) * 0.3;
            q[8] += s * 0.1;
            q[0] += s * 0.035;
            q[1] += Math.abs(Math.sin(t * 8.5)) * 0.05 - 0.03;
            q[5] += s * 0.06;
          }
        } else if (this.em === 'bail') {
          q = [...P.bail];
          const w = 1 - ease(0.6, D, t);
          q[7] += Math.sin(t * 7.5) * 0.24 * w;
          q[6] += 0.1 * Math.sin(t * 5.2 + 0.6);
          q[1] -= 0.045 * (0.5 - 0.5 * Math.cos(t * 5.2));
          q[5] += 0.05 * Math.sin(t * 7.5 + 0.8) * w;
        } else if (this.em === 'clap') {
          q = mixP(P.clapA, P.clapB, smooth(0.1, 0.62, 0.5 + 0.5 * Math.sin(t * 13)));
          q[1] -= Math.abs(Math.sin(t * 8.5)) * 0.035;
          q[8] += Math.sin(t * 5.5) * 0.06;
          q[5] += Math.sin(t * 5.5) * 0.05;
        } else q = p;
        p = mixP(p, q, k);
      }
    }
    // the ball gets flipped while standing around
    this.tossH = 0;
    if (
      this.hold &&
      !mov &&
      w < 0.02 &&
      this.swing > 0.7 &&
      this.grab > 0.7 &&
      !this.em &&
      this.rw < 0.05 &&
      this.id !== 'guard'
    ) {
      this.tossT -= dt;
      if (this.tossT < 0) {
        const T = 0.62,
          u = 1 + this.tossT / T;
        if (u <= 0) {
          this.tossT = 1.6 + Math.random() * 3;
        } else {
          const k = 1 - u;
          this.tossH = 4 * k * (1 - k) * 0.3;
          p[19] +=
            k < 0.12 ? (0.06 * k) / 0.12 : k > 0.88 ? -0.05 * Math.sin(((k - 0.88) / 0.12) * Math.PI) : 0.05 * (1 - k);
        }
      }
    } else this.tossT = Math.max(this.tossT, 0.6);
    const pk = this.pk;
    let pkLockL = null,
      pkLockR = null,
      pkFootL = null,
      pkFootR = null,
      pkWall = false,
      pkRunLeg = false,
      kneeOut = null,
      footTipL = 0.55,
      footTipR = 0.55;
    const toLoc = (v) => {
      const dx = v.x - this.pos.x,
        dy = v.y - this.pos.y,
        dz = v.z - this.pos.z;
      return [dx * C - dz * S, dy, dx * S + dz * C];
    };
    if (pk) {
      direct = 1;
      const u = pk.dur ? clamp(pk.t / pk.dur) : 0;
      if (pk.mode === 'climb' && pk.holds) {
        pkWall = true;
        const lh = toLoc(pk.holds.LH.p),
          rh = toLoc(pk.holds.RH.p);
        const reachDiff = clamp((lh[1] - rh[1]) * 0.6, -0.25, 0.25);
        const shiver = (this.pkGrip ?? 1) < 0.25 ? Math.sin(this.t * 38) * 0.012 : 0;
        p[0] = clamp((lh[0] + rh[0]) * 0.35, -0.09, 0.09) + shiver;
        /* like a ladder: hips off the wall so there is room for the knees, over the foot that is standing */
        const lf = toLoc(pk.holds.LF.p),
          rf = toLoc(pk.holds.RF.p),
          up = clamp((lf[1] - rf[1]) * 1.6, -1, 1);
        p[0] -= up * 0.045;
        p[1] = 0.0 + Math.sin(this.t * 1.9) * 0.006;
        p[2] = -0.13;
        p[3] = 0.16;
        kneeOut = 0.5;
        footTipL = footTipR = 0.2;
        p[4] = -reachDiff * 0.45;
        p[5] = reachDiff * 0.35 + up * 0.09;
        p[6] = 0.1;
        p[7] = -reachDiff * 0.65;
        p[8] = -reachDiff * 0.25;
        pkLockL = [...lh, 0, 0.94, 0.34, 0, -0.34, 0.94];
        pkLockR = [...rh, 0, 0.94, 0.34, 0, -0.34, 0.94];
        pkFootL = pk.holds.LF.p;
        pkFootR = pk.holds.RF.p;
        p[27] = 0.62;
        p[28] = 0.62;
      } else if (pk.mode === 'hang') {
        pkWall = true;
        const lh = toLoc(pk.handL),
          rh = toLoc(pk.handR);
        const dip = pk.struggleT > 0 ? Math.sin((pk.struggleT / 0.24) * Math.PI) * 0.05 : 0;
        const shiver = !pk.clear && (this.pkGrip ?? 1) < 0.28 ? Math.sin(this.t * 38) * 0.014 : 0;
        const h = this.dangle(dt, S, C),
          low = h.low,
          m = clamp(Math.abs(pk.shimmy || 0) * 1.4),
          ph = pk.shimmyPhase * Math.PI;
        /* long arms: the bones carry the weight. Everything below the hands swings a little, always */
        p[0] = h.x + shiver;
        p[1] = -low + h.up - dip;
        p[2] = h.back + h.z;
        p[3] = 0.1 + h.z * 0.9 + dip * 0.7;
        p[4] = h.x * 1.2 + h.turn;
        p[5] = h.x * 1.6;
        p[6] = -0.05 + h.up * 2 + dip * 0.6;
        p[7] = h.turn * 1.3;
        p[8] = -h.x * 1.1;
        /* one hand at a time comes off, along, and down again */
        const lf = (q) => Math.max(0, q) * 0.075 * m;
        pkLockL = [lh[0], lh[1] + lf(Math.cos(ph)) + h.gripL, lh[2], 0, 0.22, 0.96, 0, -0.92, 0.38];
        pkLockR = [rh[0], rh[1] + lf(-Math.cos(ph)) + h.gripR, rh[2], 0, 0.22, 0.96, 0, -0.92, 0.38];
        const hip = 0.95 - low - dip;
        [pkFootL, pkFootR] = ['L', 'R'].map((n, i) => {
          const s = i ? -1 : 1,
            wall = h.wall[n],
            st = m * 0.09 * Math.sin(ph + (i ? 0 : Math.PI));
          if (wall < 0.72)
            /* braced: soles on the wall, one a little higher */
            return W(
              s * 0.13 + st + h.x * 0.4,
              hip - (i ? 0.76 : 0.68) + h['kick' + n],
              wall - 0.13 - h['kick' + n] * 0.8,
            );
          /* nothing there: the legs just hang, and follow late */
          return W(
            s * 0.1 + h.lx * 1.5,
            hip - (i ? 0.8 : 0.76) + h['kick' + n] * 0.6,
            h.back + h.lz * 1.7 - (i ? 0.16 : 0.06),
          );
        });
        kneeOut = 0.42;
        footTipL = h.wall.L < 0.72 ? -0.35 : 0.75;
        footTipR = h.wall.R < 0.72 ? -0.35 : 0.75;
        p[27] = 0.85;
        p[28] = 0.85;
      } else if (pk.mode === 'wallrun') {
        pkWall = true;
        pkRunLeg = true;
        const st = Math.sin(pk.stepPhase * Math.PI),
          ct = Math.cos(pk.stepPhase * Math.PI),
          /* at the top the run is over: both hands go for the edge */
          grab = smooth(2.4, 0.9, pk.vy);
        p[0] = st * 0.04;
        p[1] = 0.02 + Math.abs(ct) * 0.03;
        p[2] = -0.12;
        p[3] = 0.3;
        p[4] = ct * 0.2;
        p[5] = -st * 0.07;
        p[6] = 0.12;
        p[7] = -ct * 0.3;
        p[8] = st * 0.06;
        /* like running, turned on its back: a foot pushes down the wall while the other knee comes up, the arms go against the legs */
        const hand = (s, up) => {
          const u = Math.max(grab, 0.5 + 0.5 * up);
          return [s * 0.23, lerp(1.12, 1.9, u), lerp(0.08, 0.24, Math.min(1, u * 1.5)), 0, 0.96, 0.26, 0, -0.26, 0.96];
        };
        pkLockL = hand(1, -ct);
        pkLockR = hand(-1, ct);
        const foot = (s, q) => {
          q = ((q % 2) + 2) % 2;
          const push = q < 1,
            u = push ? q : q - 1,
            e = push ? u : smooth(0, 1, u);
          return W(
            s * 0.11,
            push ? lerp(0.62, 0.02, e) : lerp(0.02, 0.62, e),
            push ? 0.26 : 0.26 - Math.sin(Math.PI * u) * 0.34,
          );
        };
        pkFootL = foot(1, pk.stepPhase);
        pkFootR = foot(-1, pk.stepPhase + 1);
        footTipL = footTipR = 0.1;
        p[27] = 0.3;
        p[28] = 0.3;
      } else if (pk.mode === 'lunge') {
        pkWall = true;
        if (pk.t < pk.coilT) {
          /* Anticipation coil: crouch down & load knees/elbows before exploding upward! */
          const cu = ease(0, pk.coilT, pk.t);
          const lh = toLoc(pk.handL),
            rh = toLoc(pk.handR);
          /* sinks from the long hang, hips out, feet high under it */
          p[1] = -0.3 - cu * 0.05;
          p[2] = -0.08 - cu * 0.1;
          p[3] = 0.1 + 0.12 * cu;
          p[6] = 0.16 * cu;
          kneeOut = 0.45;
          footTipL = footTipR = -0.2;
          pkLockL = [...lh, 0, 0.22, 0.96, 0, -0.92, 0.38];
          pkLockR = [...rh, 0, 0.22, 0.96, 0, -0.92, 0.38];
          pkFootL = W(0.14, 0.04 + cu * 0.14, 0.24);
          pkFootR = W(-0.14, -0.04 + cu * 0.14, 0.24);
          p[27] = 0.85;
          p[28] = 0.85;
        } else {
          /* Ballistic dyno stretch: athletic high-knee launch reaching upward/sideways for the next handhold! */
          pkRunLeg = true;
          const airU = smooth(0, 0.16, pk.t - pk.coilT);
          const ls = pk.latSign || 0;
          p[0] = ls * 0.08 * airU;
          p[1] = 0.06 * airU;
          p[2] = 0.02;
          p[3] = -0.08 * airU;
          p[5] = -ls * 0.18 * airU;
          p[6] = -0.1 * airU;
          p[7] = ls * 0.22 * airU;
          pkLockL = [0.22 + ls * 0.14, 1.82 + (ls > 0 ? 0.08 : 0), 0.2, 0, 0.96, 0.26, 0, -0.26, 0.96];
          pkLockR = [-0.22 + ls * 0.14, 1.82 + (ls < 0 ? 0.08 : 0), 0.2, 0, 0.96, 0.26, 0, -0.26, 0.96];
          /* one knee drives, the other leg trails from the push; they never fold up together */
          const f = (d) => (d ? [0.42 * airU, 0.16] : [0.02, -0.14 * airU]),
            fl = f(ls >= 0),
            fr = f(ls < 0);
          pkFootL = W(0.12 - ls * 0.1, fl[0], fl[1]);
          pkFootR = W(-0.12 - ls * 0.1, fr[0], fr[1]);
          p[27] = 0.22;
          p[28] = 0.22;
        }
      } else if (pk.mode === 'mantle') {
        pkWall = u < 0.78;
        const lh = toLoc(pk.handL),
          rh = toLoc(pk.handR);
        const press = smooth(0.36, 0.74, u),
          stand = smooth(0.72, 1, u);
        /* Start seamlessly from the long hang (no upward hip snap), press chest over ledge, then rise cleanly */
        const startDrop = pk.fromHang ? -0.28 : -0.1;
        p[0] = Math.sin(u * Math.PI) * 0.04;
        p[1] = lerp(lerp(startDrop, -0.22, press), 0, stand);
        p[2] = lerp(lerp(-0.08, 0.12, press), 0, stand);
        p[3] = lerp(lerp(0.1, 0.26, press), 0, stand);
        p[5] = Math.sin(u * Math.PI) * -0.08;
        p[6] = lerp(lerp(0.06, 0.56, press), 0, stand);
        p[7] = lerp(0.14 * (1 - press) - 0.1 * press, 0, stand);
        if (u < 0.82) {
          const wH = 1 - smooth(0.68, 0.82, u);
          /* Rotate smoothly from edge-grip during pull to flat palm-down press on top of the ledge */
          const fy = lerp(0.22, -0.32, press),
            fz = lerp(0.96, 0.94, press),
            py = lerp(-0.92, -0.96, press),
            pz = lerp(0.38, 0.26, press);
          pkLockL = [lerp(p[9], lh[0], wH), lerp(p[10], lh[1], wH), lerp(p[11], lh[2], wH), 0, fy, fz, 0, py, pz];
          pkLockR = [lerp(p[18], rh[0], wH), lerp(p[19], rh[1], wH), lerp(p[20], rh[2], wH), 0, fy, fz, 0, py, pz];
        }
        /* Drive foot pushes wall during pull, then BOTH feet lift cleanly above the ledge lip before stepping onto the roof */
        const topLocY = (pk.topY ?? pk.end.y) - this.pos.y;
        const stepOn = smooth(0.36, 0.68, u);
        const trailLift = smooth(0.42, 0.76, u);
        const leadY = lerp(lerp(0.16, Math.max(0.28, topLocY + 0.04), stepOn), 0.02, stand);
        /* Keep pull-phase feet clear of protruding counters/sills below the lip via wallAhead */
        let maxPullZ = 0.16;
        if (u < 0.46 && this.wallAhead) {
          const wL =
            this.wallAhead(
              this.pos.x + 0.14 * C - S * 0.12,
              this.pos.y + Math.max(0.16, leadY),
              this.pos.z - 0.14 * S - C * 0.12,
              S,
              C,
            ) - 0.12;
          maxPullZ = clamp(wL - 0.16, -0.24, 0.16);
        }
        const leadZ = lerp(lerp(maxPullZ, 0.22, stepOn), 0.06, stand);
        const trailY = lerp(lerp(0.08, Math.max(0.26, topLocY + 0.06), trailLift), 0.02, stand);
        /* Keep trailing foot outside the fascia (-0.22) until it has lifted above topY, then swing smoothly onto the roof */
        const trailZ = lerp(lerp(Math.min(0.1, maxPullZ), -0.22, smooth(0.28, 0.56, u)), -0.04, smooth(0.62, 0.95, u));
        pkFootL = W(0.16, leadY, leadZ);
        pkFootR = W(-0.15, trailY, trailZ);
        kneeOut = 0.44 * (1 - stand);
        footTipL = footTipR = lerp(-0.25, 0.15, stepOn) * (1 - stand);
        p[27] = 0.8 * (1 - stand);
        p[28] = 0.8 * (1 - stand);
      } else if (pk.mode === 'vault') {
        const arc = Math.sin(u * Math.PI),
          s = pk.side || 1;
        const pl = toLoc(pk.plant);
        const gripW = ease(0.02, 0.1, u) * (1 - ease(0.68, 0.86, u));
        /* Drop hips & pitch chest forward toward the planting hand so the palm presses flush on the obstacle top */
        const needDip = clamp(pl[1] - 0.78, -0.48, -0.16);
        p[0] = s * 0.12 * arc;
        p[1] = lerp(-0.16 * arc, needDip, gripW);
        p[2] = 0.14 * arc;
        p[3] = 0.3 * arc;
        p[4] = -s * 0.24 * arc;
        p[5] = s * 0.28 * arc;
        p[6] = lerp(0.5, 0.84, gripW) * arc;
        p[7] = -s * 0.28 * arc;
        p[8] = s * 0.22 * arc;
        if (gripW > 0.02) {
          const base = s > 0 ? p.slice(9, 12) : p.slice(18, 21);
          const plArr = [
            lerp(base[0], pl[0], gripW),
            lerp(base[1], pl[1], gripW),
            lerp(base[2], pl[2], gripW),
            0,
            -0.18,
            0.98,
            0,
            -0.98,
            -0.18,
          ];
          if (s > 0) pkLockL = plArr;
          else pkLockR = plArr;
        }
        /* Free arm sweeps wide & slightly up for athletic balance */
        if (s > 0) p.splice(18, 9, -0.48, 1.24, -0.06, -0.4, 0.5, 0.5, 0.5, 0.5, 0.5);
        else p.splice(9, 9, 0.48, 1.24, -0.06, 0.4, 0.5, 0.5, -0.5, 0.5, 0.5);
        /* Tuck and sweep both legs high and clear opposite the planting hand */
        const clearanceY = Math.max(0.52, pk.topY !== undefined ? pk.topY - this.pos.y + 0.18 : 0.56) * arc;
        pkFootL = W(-s * 0.36 * arc + 0.09, clearanceY + 0.06, -0.12 * arc);
        pkFootR = W(-s * 0.46 * arc - 0.09, clearanceY - 0.02, -0.22 * arc);
        p[27] = s > 0 ? 0.15 : 0.35;
        p[28] = s < 0 ? 0.15 : 0.35;
      }
    } else if (this.pkKick > 0) {
      const ku = smooth(0, 0.12, 0.34 - this.pkKick) * smooth(0, 0.15, this.pkKick);
      p[1] += 0.06 * ku;
      p[6] -= 0.18 * ku;
      p[7] += 0.22 * ku;
      p.splice(9, 9, 0.46, 1.48, 0.18, 0.3, 0.7, 0.6, -0.6, 0.4, 0.4);
      p.splice(18, 9, -0.42, 1.38, -0.1, -0.3, 0.6, 0.6, 0.6, 0.4, 0.4);
    }
    this.sp.body.tune(pk?.mode === 'vault' ? 14 : pk ? 7.5 : 3.4, pk ? 0.92 : 0.72, pk ? 0.1 : 0.3);
    const b = this.sp.body.to(p.slice(0, 9), dt);
    const clp = this.em === 'clap' && this.emT > 0.12;
    this.fR = damp(this.fR || 4.4, direct ? 16 : clp ? 13 : this.rw > 0.3 ? 7 : 4.6, direct ? 60 : 9, dt);
    this.sp.R.tune(this.fR, direct ? 1 : 0.8, 0);
    this.fL = damp(this.fL || 3.8, direct ? 16 : clp ? 13 : this.rw > 0.3 ? 6.2 : 4, direct ? 60 : 9, dt);
    this.sp.L.tune(this.fL, direct ? 1 : 0.78, 0);
    const Lh = pkLockL || [...this.sp.L.to(p.slice(9, 12), dt), ...p.slice(12, 18)],
      Rh = pkLockR || [...this.sp.R.to(p.slice(18, 21), dt), ...p.slice(21, 27)];
    for (const o of this.bones) o.quaternion.identity();
    const up = b[1] + bob; /* after the spring, which is too slow to follow a run's bounce */
    B.hips.position.set(this.rest.hips.x + b[0], this.rest.hips.y + up - 0.012, this.rest.hips.z + b[2]);
    B.hips.rotation.set(b[3] + ln[0] * 0.45, b[4], b[5] + ln[1] * 0.5);
    B.spine.rotation.set(b[6] * 0.45 + ln[0] * 0.35, b[7] * 0.42, b[8] * 0.5 + ln[1] * 0.3);
    B.chest.rotation.set(b[6] * 0.55 + ln[0] * 0.2, b[7] * 0.58, b[8] * 0.5);
    r.updateMatrixWorld(true);
    // head and eyes follow the ball; eyes lead, head catches up
    let hy = 0,
      hp = 0.02,
      gx = Math.sin(this.t * 0.7) * 0.25,
      gy = 0;
    if (this.look) {
      const h = B.head.getWorldPosition(V()),
        d = tmp.copy(this.look).sub(h);
      d.y -= 0.08;
      B.chest.getWorldQuaternion(q2).invert();
      d.applyQuaternion(q2);
      const y = Math.atan2(d.x, d.z),
        e = -Math.atan2(d.y, Math.hypot(d.x, d.z));
      if (Math.abs(y) < 2.2) {
        hy = clamp(y, -1.15, 1.15);
        hp = clamp(e, -0.9, 0.75);
        gx = clamp((y - this.sp.look.y[0]) * 1.8, -1, 1);
        gy = clamp(-(e - this.sp.look.y[1]) * 2, -1, 1);
      }
    }
    if (this.sad > 0.3 || this.em === 'bail') hp = 0.45;
    if (this.em === 'bail') hy = Math.sin(this.emT * 8) * 0.42;
    if (this.swing < 1) hp = Math.max(hp, -0.3);
    const lk = this.sp.look.to([hy, hp], dt);
    B.neck.rotation.set(lk[1] * 0.4, lk[0] * 0.38, 0);
    B.head.rotation.set(
      lk[1] * 0.6 - ln[0] * 0.7 - b[6] * 0.35,
      lk[0] * 0.62 - b[7] * 0.3,
      -lk[0] * 0.08 + Math.sin(this.t * 0.6) * 0.03 + (HABIT[this.id]?.[4] || 0) * (this.hk || 0),
    );
    B.head.scale.setScalar(1.07);
    B.neck.updateWorldMatrix(false, true);
    this.show(dt, run, gx, gy);
    const fwd = V(S, 0, C),
      side = V(C, 0, -S);
    for (const [n, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const f = F[n],
        pkF = n === 'L' ? pkFootL : pkFootR,
        t = pkF ? V(pkF.x, pkF.y, pkF.z) : f.p.clone();
      if (!pkF) {
        t.y += 0.095 + Math.sin(Math.max(0, f.pitch)) * 0.1;
        t.addScaledVector(fwd, Math.max(0, f.pitch) * 0.03);
      } else {
        t.y += 0.06;
        f.p.copy(pkF);
      }
      const kneePole = kneeOut
        ? fwd
            .clone()
            .addScaledVector(side, s * kneeOut)
            .addScaledVector(UP, 0.45)
        : pkRunLeg
          ? fwd
              .clone()
              .multiplyScalar(0.85)
              .addScaledVector(side, s * 0.22)
          : pkWall
            ? side
                .clone()
                .multiplyScalar(s * 0.88)
                .addScaledVector(fwd, 0.3)
            : fwd.clone().addScaledVector(side, s * (0.24 + 0.12 * rd));
      this.limb('leg' + n, 'shin' + n, t, kneePole);
      this.calm('leg' + n, pk ? 28 : 19, dt);
      this.calm('shin' + n, pk ? 32 : 24, dt);
      this.point(
        'foot' + n,
        this.dir['foot' + n]
          .clone()
          .applyAxisAngle(V(1, 0, 0), pkWall ? (n === 'L' ? footTipL : footTipR) : f.pitch)
          .applyAxisAngle(UP, s * (pkWall ? 0.35 : 0.2 - 0.13 * run))
          .applyQuaternion(r.quaternion),
      );
      /* on the ball of the foot the toes stay flat on the ground */
      const bend = pkF || air ? 0 : clamp(f.pitch, 0, 0.75) * (f.p.y < groundY + 0.06 ? 1 : 0.25);
      this['tb' + n] = damp(this['tb' + n] || 0, bend, 30, dt);
      B['toe' + n].quaternion.setFromAxisAngle(tmp.set(1, 0, 0), -this['tb' + n]);
    }
    this.hh = damp(this.hh || 0, this.em === 'bail' || this.sad > 0.3 ? 1 : 0, 9, dt);
    if (this.hh > 0.01) {
      const h = r.worldToLocal(B.head.getWorldPosition(V())).sub(this.rest.head).multiplyScalar(this.hh);
      for (const H of [Rh, Lh]) {
        H[0] += h.x;
        H[1] += h.y - 0.035 * this.hh;
        H[2] += h.z;
      }
    }
    const aki = (this.aki = damp(
      this.aki || 0,
      this.id === 'teo' &&
        !mov &&
        w < 0.05 &&
        rd < 0.1 &&
        !this.em &&
        this.rw < 0.05 &&
        this.swing > 0.8 &&
        this.grab > 0.8 &&
        this.hab === undefined
        ? 1
        : 0,
      7,
      dt,
    ));
    const cock = (this.ck = damp(this.ck || 0, (w > 0.1 || this.swing < 0.16) && !(this.back > 0.5) ? 1 : 0, 16, dt)),
      hi = (z) => clamp((z - 1.35) * 2.2, 0, 1);
    for (const [n, s, H] of [
      ['R', -1, Rh],
      ['L', 1, Lh],
    ]) {
      const u = hi(H[1]),
        c = n === 'R' ? cock : 0,
        ak = n === 'L' ? aki : 0;
      {
        const cl = (this.sp['cl' + n] ||= new Spring(2, 5, 0.9, 0)),
          g = cl.to([smooth(1.15, 1.8, H[1]) * 0.3 - 0.03, clamp((H[2] - 0.12) * 0.55, -0.22, 0.3)], dt),
          o = B['clav' + n];
        o.rotation.set(0, -s * g[1], s * g[0]);
        o.updateWorldMatrix(false, true);
      }
      const isVaultPlant = pk?.mode === 'vault' && ((pk.side || 1) > 0 ? n === 'L' : n === 'R');
      /* the shoulder blade joins in: up when reaching up, forward when reaching forward */ this.arm(
        n,
        W(H[0], H[1], H[2]),
        pkWall
          ? [s * 0.95, -0.5, -0.68]
          : isVaultPlant
            ? [s * 0.35, 0.45, -0.85]
            : [
                s * lerp(lerp(lerp(lerp(0.55, 0.14, run * (1 - w)), 0.95, u), 1, c), 1.2, ak),
                lerp(lerp(lerp(-0.85, -0.8, run * (1 - w)), -0.25, u), -0.62, c),
                lerp(lerp(lerp(-0.45, -0.95, run * (1 - w)), -0.1, u), 0.35, c),
              ],
        dt,
        pkWall || isVaultPlant,
      );
    }
    const hk = direct ? 40 : this.rw > 0.3 ? 22 : 14;
    this.orient('R', Rh.slice(3, 6), Rh.slice(6, 9), dt, hk);
    this.orient('L', Lh.slice(3, 6), Lh.slice(6, 9), dt, hk);
    this.loosen(dt);
    this.finish(dt, { run, air, yaw, S, C, cL: p[27], cR: p[28] });
  }
  /** the face */
  show(dt, run, gx, gy) {
    const pk = this.pk,
      w = this.wind,
      rd = this.ready;
    const mood =
      this.mood ||
      (pk
        ? (this.pkGrip ?? 1) < 0.25 || (pk.mode === 'hang' && pk.struggleT > 0.05)
          ? 'pain'
          : pk.mode === 'vault'
            ? 'joy'
            : pk.mode === 'lunge' || pk.mode === 'wallrun'
              ? 'chase'
              : 'focus'
        : this.pkKick > 0
          ? 'chase'
          : this.em === 'big' || this.em === 'pump' || this.em === 'clap'
            ? 'joy'
            : this.em === 'bail'
              ? 'pain'
              : this.sad > 0.3
                ? 'sad'
                : this.swing < 0.3
                  ? 'pain'
                  : w > 0.05
                    ? 'focus'
                    : this.grab < 0.5
                      ? 'wow'
                      : rd > 0.4
                        ? run > 0.45
                          ? 'chase'
                          : 'ready'
                        : this.id === 'guard'
                          ? 'stern'
                          : this.id === 'juno'
                            ? 'smirk'
                            : this.id === 'teo'
                              ? 'happy'
                              : 'calm');
    this.face_.set(mood);
    this.face_.update(dt, gx, gy);
  }
  /** keeps count of how long a feeling has lasted */
  feel(dt) {
    if (this.cheer > 0 && !this.em)
      this.emote(this.cheer > 1.7 ? 'big' : Math.random() < 0.5 ? 'pump' : 'big', Math.min(1.5, this.cheer));
    this.cheer = 0;
    if (this.em && !this.meet && (this.emT += dt) >= this.emD) this.em = null;
  }
  /** hanging from the hands: a pendulum that never quite stops, with legs that follow late, small regrips and kicks */
  dangle(dt, S, C) {
    const pk = this.pk,
      h =
        pk.h ||
        (pk.h = {
          x: 0,
          z: 0,
          vx: (Math.random() - 0.5) * 0.7,
          vz: -0.9,
          lx: 0,
          lz: 0,
          lvx: 0,
          lvz: 0,
          n: 1.2,
          wall: {},
          back: 0,
          low: clamp(1.78 - ((pk.handL?.y ?? this.pos.y + 1.58) - this.pos.y), 0.04, 0.24),
          px: this.pos.x,
          pz: this.pos.z,
          kickL: 0,
          kickR: 0,
          gripL: 0,
          gripR: 0,
        }),
      t = this.t,
      side = (this.pos.x - h.px) * C - (this.pos.z - h.pz) * S,
      kick = clamp(side / dt, -3, 3);
    h.px = this.pos.x;
    h.pz = this.pos.z;
    h.vx -= (kick - (h.k0 || 0)) * 0.22;
    h.k0 = kick;
    /* a breath of its own, so it never looks parked */
    h.vx += (Math.sin(t * 1.15) * 0.16 + Math.sin(t * 0.53 + 1) * 0.12) * dt * 3;
    h.vz += Math.sin(t * 0.83 + 2) * 0.12 * dt * 3;
    for (const [a, v, w, d] of [
      ['x', 'vx', 21, 1.5],
      ['z', 'vz', 26, 2.2],
    ]) {
      h[v] += (-w * h[a] - d * h[v]) * dt;
      h[a] = clamp(h[a] + h[v] * dt, -0.13, 0.13);
      const l = 'l' + a,
        lv = 'l' + v;
      h[lv] += (60 * (h[a] - h[l]) - 6 * h[lv]) * dt;
      h[l] += h[lv] * dt;
    }
    h.up = Math.sin(t * 2.3) * 0.012;
    h.turn = Math.sin(t * 0.71 + 1) * 0.07 + h.x * 0.5;
    /* what is in front of the hips, knees and feet? Stay off all of it: window sills & door frames stick out */
    if ((h.look = (h.look ?? 0) - dt) <= 0 && this.wallAhead) {
      h.look = 0.1;
      const at = (sx, y) =>
          this.wallAhead(this.pos.x + sx * C - S * 0.12, this.pos.y + y, this.pos.z - sx * S - C * 0.12, S, C) - 0.12,
        hip = 0.95 - h.low;
      let near = 9;
      for (const y of [hip, hip - 0.22, hip - 0.42]) near = Math.min(near, at(-0.18, y), at(0, y), at(0.18, y));
      h.wantBack = clamp(near - 0.44, -0.36, -0.02);
      for (const [n, s] of [
        ['L', 1],
        ['R', -1],
      ]) {
        let wMin = 9;
        for (const sx of [s * 0.06, s * 0.14, s * 0.22])
          for (const y of [hip - 0.6, hip - 0.78]) wMin = Math.min(wMin, at(sx, y));
        h['w' + n] = wMin - 0.03;
      }
      h.wantLow = clamp(this.pos.y - (this.gy ?? -9) + 0.1, 0.06, 0.33);
    }
    h.back = damp(h.back, h.wantBack ?? -0.05, 9, dt);
    h.low = damp(h.low, h.wantLow ?? 0.3, 4, dt);
    for (const n of ['L', 'R']) h.wall[n] = damp(h.wall[n] ?? h['w' + n] ?? 1, h['w' + n] ?? 1, 12, dt);
    /* every few seconds: a better grip, or a foot tries another spot */
    if ((h.n -= dt) < 0 && !h.do) {
      h.do = Math.random() < 0.5 ? 'grip' : 'kick';
      h.do += Math.random() < 0.5 ? 'L' : 'R';
      h.dt = 0;
      h.n = 1.1 + Math.random() * 2;
      h.vx += (h.do.endsWith('L') ? -1 : 1) * 0.18;
    }
    if (h.do) {
      h.dt += dt / 0.34;
      h[h.do] = h.dt < 1 ? Math.sin(Math.PI * h.dt) * (h.do.startsWith('grip') ? 0.055 : 0.1) : 0;
      if (h.dt >= 1) h.do = null;
    }
    return h;
  }
  /** starting to climb: ease from the pose the clips left, so no joint jumps */
  grabOn() {
    this.ease = { t: 0, q: this.bones.map((o) => o.quaternion.clone()) };
    for (const k of ['body', 'L', 'R']) this.sp[k].px = null;
    for (const n of ['L', 'R']) this['c_arm' + n] = this['c_fore' + n] = this['lq' + n] = this['hq' + n] = null;
  }
  loosen(dt) {
    const e = this.ease;
    if (!e) return;
    e.t += dt;
    const dur = this.pk?.mode === 'vault' ? 0.06 : 0.14;
    const k = 1 - smooth(0, dur, e.t);
    if (k <= 0) this.ease = null;
    else this.bones.forEach((o, i) => o.quaternion.slerp(e.q[i], k));
  }
  /** what every way of moving ends with: fingers, the ball's place in the hand, cloth */
  finish(dt, { run, air, yaw, S, C, gx, gy, cL, cR }) {
    const r = this.root,
      B = this.B,
      w = this.wind;
    if (gx !== undefined) this.show(dt, run, gx, gy);
    this.cL = damp(this.cL ?? 0.3, cL, 18, dt);
    this.cR = damp(this.cR ?? 0.3, this.tossH > 0.03 ? 0.1 : cR, 24, dt);
    for (const [n, c] of [
      ['R', this.cR],
      ['L', this.cL],
    ]) {
      const x = this.pal[n].ax;
      B['fing' + n].quaternion.setFromAxisAngle(x, c * 1.15);
      B['tips' + n].quaternion.setFromAxisAngle(x, c * 1.25);
      B['thumb' + n].quaternion.setFromAxisAngle(this.dir['hand' + n], (n === 'R' ? -1 : 1) * c * 0.35);
    }
    r.updateMatrixWorld(true);
    this.holdPoint();
    const gv = this.sp.sway.to(
      [
        -(this.vel.x * C - this.vel.z * S) * 0.016 - ((yaw - (this.py ?? yaw)) / dt) * 0.004,
        (air ? 0.03 : 0) - this.sp.body.v[1] * 0.012,
        -(this.vel.x * S + this.vel.z * C) * 0.017,
      ],
      dt,
    );
    this.py = yaw;
    this.sway.value.set(clamp(gv[0], -0.09, 0.09), clamp(gv[1], -0.05, 0.06), clamp(gv[2], -0.1, 0.1));
    this.flut.value = clamp(this.speed * 0.0011 + (air ? 0.004 : 0), 0, 0.008);
    this.outfit?.update(
      dt,
      this.pk || this.pkKick > 0 || this.em || this.swing < 0.7 || w > 0.05 || this.rw > 0.1 ? 1 : this.far || 1,
    ); /* big gestures need clothes that keep up, even far away */
  }
  /** where in the hand the ball sits */
  holdPoint() {
    const at = (n, o) => {
      const K = this.pal[n];
      return this.B['hand' + n].localToWorld(o.copy(K.F).multiplyScalar(0.088).addScaledVector(K.N, 0.046));
    };
    at('R', this.hand);
    this.hand.y += this.tossH;
    /* caught with the left: the ball stays there until the hands come together */
    if (this.holdL > 0) this.hand.lerp(at('L', tmp), smooth(0, 1, this.holdL));
  }
  snapshot(o = new Float32Array(16 + this.bones.length * 4)) {
    const r = this.root,
      s = this.sway.value;
    o[0] = r.position.x;
    o[1] = r.position.y;
    o[2] = r.position.z;
    o[3] = r.rotation.y;
    o[4] = this.B.hips.position.x;
    o[5] = this.B.hips.position.y;
    o[6] = this.B.hips.position.z;
    o[7] = s.x;
    o[8] = s.y;
    o[9] = s.z;
    o[10] = MOODS.indexOf(this.face_.mood);
    let k = 16;
    for (const b of this.bones) {
      o[k++] = b.quaternion.x;
      o[k++] = b.quaternion.y;
      o[k++] = b.quaternion.z;
      o[k++] = b.quaternion.w;
    }
    return o;
  }
  restore(o, dt = 0.016) {
    const r = this.root;
    r.position.set(o[0], o[1], o[2]);
    r.rotation.set(0, o[3], 0);
    this.B.hips.position.set(o[4], o[5], o[6]);
    this.sway.value.set(o[7], o[8], o[9]);
    this.face_.set(MOODS[o[10]]);
    this.face_.update(dt, 0, 0.1);
    let k = 16;
    for (const b of this.bones) b.quaternion.set(o[k++], o[k++], o[k++], o[k++]);
    r.updateMatrixWorld(true);
    this.outfit?.update(dt);
  }
  /** Cleanly free GPU geometries, materials, and per-actor canvas textures when swapping character looks. */
  /** a plain body under the clothes, so a shirt that flies up in a jump doesn't show straight through */
  addUndershirt(bones) {
    const m = new THREE.SkinnedMesh(
      undershirtGeo(bones.map((b) => b.n)),
      new THREE.MeshStandardMaterial({ color: '#ece6d8', roughness: 0.95 }),
    );
    m.name = 'undershirt';
    m.material.onBeforeCompile = (s) => {
      // drawn a little further away, so it never wins against the cloth lying on it
      s.vertexShader = s.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n { vec4 q=projectionMatrix*(mvPosition-vec4(0.,0.,.02,0.)); gl_Position.z=q.z/q.w*gl_Position.w; }',
      );
    };
    m.material.customProgramCacheKey = () => 'undershirt';
    m.bind(this.skel, new THREE.Matrix4());
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    this.root.add(m);
  }
  dispose() {
    this.face_?.tex?.dispose?.();
    this.root.traverse((o) => {
      o.geometry?.dispose?.();
      for (const m of [].concat(o.material || [])) {
        if (m.map && m.map.isCanvasTexture) m.map.dispose();
        if (m.userData?.cloth?.tM?.value) m.userData.cloth.tM.value.dispose();
        m.dispose?.();
      }
    });
  }
}
/* rings from the bottom up: height, half width, depth behind the centre, centre front to back, depth in front of it. Each stays at least 1 cm inside the body the cloth collides with (BODY in refine.js).
   The belly is flatter than that body because the front of the trousers is drawn well inside it when the knees come up */
const TORSO = [
  [0.93, 0.115, 0.082, -0.005, 0.045],
  [0.975, 0.134, 0.094, -0.005, 0.052],
  [1.035, 0.108, 0.098, -0.004, 0.056],
  [1.105, 0.102, 0.098, -0.005, 0.072],
  [1.18, 0.102, 0.097, -0.006, 0.089],
  [1.255, 0.105, 0.099, -0.008, 0.099],
  [1.325, 0.114, 0.097, -0.009, 0.097],
  [1.385, 0.132, 0.066, -0.008, 0.066],
  [1.425, 0.09, 0.052, -0.012, 0.052],
  [1.46, 0.045, 0.042, -0.015, 0.042],
];
/** a closed, smooth tube of oval rings, skinned to hips, spine, chest and neck by height */
function undershirtGeo(names) {
  const N = 16,
    pos = [],
    J = [],
    W = [],
    idx = [];
  const vert = (x, y, z) => {
    pos.push(x, y, z);
    const up = [
        ['hips', 'spine', smooth(0.99, 1.11, y)],
        ['spine', 'chest', smooth(1.14, 1.27, y)],
        ['chest', 'neck', 0.5 * smooth(1.4, 1.47, y)],
      ],
      [a, b, t] = up[y < 1.125 ? 0 : y < 1.335 ? 1 : 2];
    J.push(names.indexOf(a), names.indexOf(b), 0, 0);
    W.push(1 - t, t, 0, 0);
  };
  for (const [y, a, back, z, front] of TORSO)
    for (let i = 0; i < N; i++) {
      const s = Math.sin((i / N) * TAU);
      vert(Math.cos((i / N) * TAU) * a, y, z + s * (s > 0 ? front : back));
    }
  for (let r = 0; r < TORSO.length - 1; r++)
    for (let i = 0; i < N; i++) {
      const a = r * N + i,
        b = r * N + ((i + 1) % N);
      idx.push(a, a + N, b, b, a + N, b + N);
    }
  const top = TORSO.length - 1,
    low = TORSO.length * N;
  vert(0, TORSO[0][0] - 0.012, TORSO[0][3]);
  vert(0, TORSO[top][0] + 0.008, TORSO[top][3]);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    idx.push(low, i, j, low + 1, top * N + j, top * N + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(J, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const reps = new Map();
function rep(n, k, srgb = false) {
  const key = n + k;
  if (reps.has(key)) return reps.get(key);
  const s = tex(`data/tex/${n}.jpg`, srgb),
    t = s.clone();
  t.repeat.set(k, k);
  s.ready.then(() => {
    t.image = s.image;
    t.needsUpdate = true;
  });
  reps.set(key, t);
  return t;
}

/** one of our own props as a moving object */
export function makeProp(d, o = {}) {
  const g = new THREE.Group();
  g.parts = {};
  for (const [k, p] of Object.entries(d.parts)) {
    const geo = decodeGeo(p),
      m = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? 0.38, metalness: o.metal ?? 0.05 }),
      );
    m.castShadow = m.receiveShadow = true;
    if (p.pivot) m.position.set(...p.pivot);
    g.add(m);
    g.parts[k] = m;
  }
  return g;
}
