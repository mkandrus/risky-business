// A ball you can see. One mesh, one small shader of its own, no textures: cheap enough for everybody in the game to carry one.
//
//   new BallMesh(R, ball)    a mesh. .dress(ball) .scars() .squash(n, k) .spin(b, dt) .frame(dt, cam, H) as always
//     .flash(color, k)       paint it one flat colour for a moment (abilities, the pull). It fades by itself
//     .studio(on)            its own light, always the same: for cards and thumbnails
//     .aura                  the little dabs that circle a rare ball. .aura.visible = false hides them
//   thumbOf(R, ball, size)   a picture of it as a data URL, about 8 kB
//   warm(R, balls, cam)      get their shaders ready ahead of time, so meeting one never stutters
import { THREE, G } from '../render.js';
import { hex01, rng } from '../util.js';
import { define, T } from '../tuning.js';
import { NOISE, LIB, MAIN, VERT, LOOKS } from './looks.js';
import { INK, INKF, inkFor } from './ink.js';
import { colsOf, entryOf, specOf, fxOf } from './catalogue.js';
define('ballLook', 'Balls: how they look', {
  gain: [1, 0.2, 4, 'Brightness', 'x'],
  night: [0.62, 0, 1, 'How bright they stay in the dark'],
  tint: [0.35, 0, 1, 'How much they take the colour of the light'],
  aura: [true, 'bool', 'Dabs circling rare balls'],
  dab: [0.06, 0.02, 0.3, 'Size of those dabs', 'balls'],
});
const C = (h, o = new THREE.Color()) => o.setRGB(...hex01(h));
const geos = {};
const geo = (n) => (geos[n] ||= new THREE.IcosahedronGeometry(1, n));
const deep = (h) => {
  const [r, g, b] = hex01(h);
  return new THREE.Color(r * 0.42 + 0.04, g * 0.22, b * 0.45 + 0.12);
};
// Windows unrolls every loop of known length, and then takes seconds over it. A length it cannot know keeps the shaders small
export const rolled = (g) =>
  'precision highp float; precision highp int; uniform int uZ;\n' +
  g.replace(/(for\(int \w+=[^;]+;\w+<)(\d+)/g, '$1$2+uZ');
/** the noise table: x is random, y is x again one floor up (that makes it work in 3D), z and w are two more */
let table;
export function noise() {
  if (table) return table;
  const n = 256,
    d = new Uint8Array(n * n * 4),
    r = rng(4711);
  for (let i = 0; i < n * n * 4; i++) d[i] = r() * 256;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) d[(y * n + x) * 4 + 1] = d[(((y + 17) % n) * n + ((x + 37) % n)) * 4];
  table = new THREE.DataTexture(d, n, n);
  table.wrapS = table.wrapT = THREE.RepeatWrapping;
  table.magFilter = table.minFilter = THREE.LinearFilter;
  table.needsUpdate = true;
  return table;
}
const cooked = new Map();
const source = (id) => {
  if (!cooked.has(id)) {
    const L = LOOKS[id] || LOOKS['old-swirl'];
    cooked.set(id, {
      v: rolled(VERT(L.v)),
      f: rolled(`${NOISE}${INKF}${LIB}\nvoid look(inout M m){ ${L.f} }\n${MAIN}`),
      sheer: !!L.sheer,
      shaped: !!L.v,
    });
  }
  return cooked.get(id);
};
const M3 = new THREE.Matrix3(),
  M4 = new THREE.Matrix4(),
  V1 = new THREE.Vector3(),
  V2 = new THREE.Vector3(),
  Q1 = new THREE.Quaternion();
const STUDIO = {
  sun: { value: new THREE.Vector3(-0.5, 0.75, 0.62).normalize() },
  key: { value: new THREE.Color(1, 1, 1) },
};
export class BallMesh extends THREE.Mesh {
  constructor(R, d) {
    super(geo(12), undefined);
    this.R = R;
    this.uniforms = {
      uA: { value: new THREE.Color() },
      uB: { value: new THREE.Color() },
      uC: { value: new THREE.Color() },
      uD: { value: new THREE.Color() },
      uSun: G.sun,
      uKey: { value: new THREE.Color(1, 1, 1) },
      uMid: { value: new THREE.Vector3() },
      uGaze: { value: new THREE.Vector3(0, 0, 1) },
      uInv: { value: new THREE.Matrix3() },
      uT: { value: 0 },
      uS: { value: 0 },
      uVis: { value: 1 },
      uDamp: { value: 0 },
      uGain: { value: 1 },
      uZ: { value: 0 },
      uN: { value: noise() },
      uInk: INK,
      uRaw: { value: 0 },
      uFlash: { value: 0 },
      uFlashC: { value: new THREE.Color(1, 1, 1) },
      uSq: { value: new THREE.Vector4(0, 1, 0, 0) },
      uWob: { value: 0 },
      uGrow: { value: 1 },
      uSc: { value: Array.from({ length: 24 }, () => new THREE.Vector4()) },
    };
    this.castShadow = true;
    this.frustumCulled = false;
    this.sq = 0;
    this.t0 = Math.random() * 60;
    this.gaze = new THREE.Vector3(0, 0, 1);
    this.aura = new Aura(this);
    this.add(this.aura);
    this.mats = {};
    if (d) this.dress(d);
    else this.material = this.paintOf('old-swirl');
  }
  paintOf(id) {
    const s = source(id);
    return (this.mats[id] ||= new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: s.v,
      fragmentShader: s.f,
      uniforms: this.uniforms,
      transparent: s.sheer,
    }));
  }
  dress(d) {
    this.data = d;
    const e = entryOf(d),
      u = this.uniforms,
      c = colsOf(d) || ['#f2552c', '#fff1d6', '#ffffff'],
      id = e.look.id;
    this.entry = e;
    this.look = id;
    this.material = this.paintOf(id);
    this.shaped = source(id).shaped;
    C(c[0], u.uA.value);
    C(c[1], u.uB.value);
    C(c[2] || c[1], u.uC.value);
    if (c[3]) C(c[3], u.uD.value);
    else u.uD.value.copy(deep(id === 'old-eyeball' ? '#ff5a5a' : c[0]));
    if (id === 'old-eyeball') C('#fff4e6', u.uC.value);
    u.uS.value = ((d.seed || 0) % 997) / 997;
    this.scale.setScalar(specOf(d).r);
    this.aura.dress(fxOf(d));
    this.scars();
  }
  scars() {
    const a = this.data.scuffs || [],
      u = this.uniforms.uSc.value;
    for (let i = 0; i < 24; i++) {
      const s = a[a.length - 1 - i];
      if (s) u[i].set(s.p[0], s.p[1], s.p[2], s.r);
      else u[i].set(0, 0, 0, 0);
    }
  }
  squash(n, k) {
    this.uniforms.uSq.value.set(...n, k);
    this.sq = k;
    if (this.entry?.look.wobble) this.uniforms.uWob.value = Math.min(0.16, k * 0.5 + this.uniforms.uWob.value);
  }
  flash(color, k = 1) {
    C(color, this.uniforms.uFlashC.value);
    this.uniforms.uFlash.value = k;
  }
  studio(on = true) {
    this.lit = on;
    this.uniforms.uSun = on ? STUDIO.sun : G.sun;
    this.uniforms.uRaw.value = on === 'raw' ? 1 : 0;
    this.uniforms.uKey.value.setRGB(1, 1, 1);
    this.uniforms.uVis.value = 1;
    return this;
  }
  frame(dt, cam, H) {
    const u = this.uniforms,
      q = T.ballLook;
    this.sq *= Math.exp(-26 * dt);
    u.uSq.value.w = this.sq * Math.cos(this.sq * 9);
    u.uWob.value *= Math.exp(-2.6 * dt);
    u.uFlash.value *= Math.exp(-9 * dt);
    if (u.uFlash.value < 0.01) u.uFlash.value = 0;
    this.t0 += dt;
    u.uT.value = this.t0;
    this.updateMatrixWorld();
    const W = this.matrixWorld;
    u.uMid.value.setFromMatrixPosition(W);
    // from the world to the ball
    M3.setFromMatrix4(M4.extractRotation(W)).transpose();
    u.uInv.value.copy(M3);
    inkFor(this.R);
    u.uGain.value = q.gain;
    if (!this.lit) {
      const s = G.sunCol.value,
        l = s.r * 0.3 + s.g * 0.59 + s.b * 0.11,
        m = Math.max(s.r, s.g, s.b, 1e-3),
        k = q.night + (1 - q.night) * Math.min(1, l / 1.25);
      u.uKey.value.setRGB(
        k * (1 - q.tint + (q.tint * s.r) / m),
        k * (1 - q.tint + (q.tint * s.g) / m),
        k * (1 - q.tint + (q.tint * s.b) / m),
      );
    }
    const d = u.uMid.value.distanceTo(cam.position),
      px = (this.scale.x / (d * Math.tan((cam.fov * Math.PI) / 360))) * H * 0.5;
    const g = geo(px < 14 ? 6 : this.shaped && px > 40 ? 30 : 14);
    if (this.geometry !== g) this.geometry = g;
    if (this.look === 'eyeball' || this.look === 'old-eyeball') this.peek(dt, cam);
    this.aura.frame(this, q.aura && px > (this.aura.crown ? 1.5 : 5) ? q.dab : 0);
  }
  /** an eyeball looks at you, then at something more interesting, then back. When it spins it gets dizzy */
  peek(dt, cam) {
    const t = this.t0,
      n = Math.floor(t * 0.7),
      h = (k) => (Math.sin(n * 12.9898 + k * 78.233) * 43758.5453) % 1,
      off = h(1) > -0.1 ? 0 : 0.75;
    V1.copy(cam.position).sub(this.uniforms.uMid.value).normalize();
    V1.x += h(2) * off;
    V1.y += h(3) * off * 0.6;
    V1.z += h(4) * off;
    V1.normalize().applyMatrix3(this.uniforms.uInv.value);
    this.gaze.lerp(V1, 1 - Math.exp(-14 * dt));
    if (this.gaze.lengthSq() < 0.05) this.gaze.copy(V1);
    this.uniforms.uGaze.value.copy(this.gaze).normalize();
  }
  spin(b, dt) {
    const w = Math.hypot(b.wx, b.wy, b.wz);
    if (w > 0.01) this.quaternion.premultiply(Q1.setFromAxisAngle(V2.set(b.wx / w, b.wy / w, b.wz / w), w * dt));
  }
}
// ---- the dabs of paint that circle a rare ball ----
const KIND = {
  stroke: 0,
  ribbon: 0,
  ink: 0,
  bubbles: 1,
  snow: 1,
  petals: 2,
  leaves: 2,
  embers: 2,
  stars: 3,
  sparks: 3,
};
const auraV = `uniform float uGrow; out vec2 vP; void main(){ vec3 c=modelMatrix[3].xyz; float r=length(modelMatrix[0].xyz)*uGrow; vec3 f=normalize(cameraPosition-c),x=normalize(cross(vec3(0,1,0)+f.zxy*.001,f)),y=cross(f,x); vP=position.xy*3.4; gl_Position=projectionMatrix*viewMatrix*vec4(c+f*r*1.15+(x*vP.x+y*vP.y)*r,1.); }`;
const auraF = `precision highp float; ${INKF}in vec2 vP; out vec4 o; uniform vec3 uCol,uDeep,uKey; uniform float uT,uN,uSize,uDab,uGain,uRaw,uCrown; uniform int uKind;
float ell(vec2 p,vec2 r){ float k=length(p/r),g=length(p/(r*r)); return k*(k-1.)/max(g,1e-4); }
float star(vec2 p,float r){ return min(ell(p,vec2(r*1.5,r*.36)),ell(p,vec2(r*.36,r*1.5))); }
void main(){ float px=length(fwidth(vP))*.8,a=0.; vec3 c=uCol; float R=length(vP);
 for(int i=0;i<8;i++){ float f=float(i); if(f>=uN) break; float od=mod(f,2.),ti=mix(.36,.30,od),ph=uT*mix(1.15,-.95,od)+f*6.2831853/max(uN,1.); vec2 q=vec2(cos(ph)*uSize,sin(ph)*uSize*ti); float tl=mix(.42,-.62,od); q=mat2(cos(tl),-sin(tl),sin(tl),cos(tl))*q; if(sin(ph)>0.&&R<1.) continue; vec2 w=vP-q; float s=uDab*(1.+.18*sin(uT*2.+f*1.9))*(.8+.25*mod(f,3.)),d; vec2 t=normalize(vec2(-sin(ph),cos(ph)*ti)+1e-4); vec2 l=vec2(dot(w,t),dot(w,vec2(-t.y,t.x))); if(uKind==0) d=ell(l-vec2(0.,l.x*l.x*.6),vec2(s*2.1,s*.55)); else if(uKind==1) d=abs(length(w)-s*.8)-s*.26; else if(uKind==2) d=ell(mat2(cos(uT+f),-sin(uT+f),sin(uT+f),cos(uT+f))*w,vec2(s*1.15,s*.62)); else d=star(w,s*1.15); float k=smoothstep(px,-px,d); if(k>a){ a=k; c=mod(f,3.)<.5?mix(uCol,vec3(1.),.6):mod(f,3.)<1.5?uCol:mix(uCol,uDeep,.45); } }
 if(uCrown>.0){ float an=atan(vP.y,vP.x),ro=an*1.5/3.14159265+uT*.55,ar=fract(ro),th=.17*uCrown*sin(ar*3.14159)*(1.-.6*ar),rr=1.30+.10*ar+.03*sin(uT*3.); float d=max(abs(R-rr)-th,ar-.86); float k=smoothstep(px,-px,d); if(k>a){ a=k; c=mix(uCol,vec3(1.,.98,.88),step(ar,.42)); c=mix(c,uDeep,step(.70,ar)*.6); } float wa=(mod(an*4.+uT*.9+3.14159265,6.2831853)-3.14159265)/4.; d=ell(vec2(R*sin(wa),R*cos(wa)-1.76),vec2(.078,.2)*max(uCrown,.01)); k=smoothstep(px,-px,d)*step(.05,uCrown); if(k>a){ a=k; c=vec3(1.,.97,.84); } }
 if(a<.02) discard; o=uRaw>.5?vec4(c,a):vec4(ink(c)*mix(vec3(1.),uKey,.5)*uGain,a); }`;
let auraGeo;
class Aura extends THREE.Mesh {
  constructor(ball) {
    const b = ball.uniforms;
    super(
      (auraGeo ||= new THREE.PlaneGeometry(2, 2)),
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: auraV,
        fragmentShader: auraF,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uCol: { value: new THREE.Color() },
          uDeep: { value: new THREE.Color() },
          uN: { value: 0 },
          uSize: { value: 1.5 },
          uDab: { value: 0.13 },
          uKind: { value: 0 },
          uCrown: { value: 0 },
          uT: b.uT,
          uKey: b.uKey,
          uGain: b.uGain,
          uGrow: b.uGrow,
          uRaw: b.uRaw,
          uInk: INK,
        },
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 3;
    this.on = true;
    this.k = 1;
  }
  dress(fx) {
    const u = this.material.uniforms;
    C(fx.aura.color, u.uCol.value);
    C(fx.aura.deep, u.uDeep.value);
    this.n = fx.aura.dabs;
    this.crown = fx.step === 4 ? 1 : 0;
    this.size = fx.aura.size;
    u.uKind.value = KIND[fx.trail.kind] ?? 0;
  }
  frame(ball, dab) {
    const u = this.material.uniforms;
    this.visible = this.on && this.n > 0 && dab > 0;
    u.uN.value = this.n * this.k;
    u.uCrown.value = this.crown * this.k;
    u.uSize.value = this.size;
    u.uDab.value = dab;
  }
}
// ---- pictures for cards and bags ----
let stage;
export function thumbOf(R, d, n = 192) {
  const r = R.r,
    s = n * 2;
  // Render to a non-multisampled 2x supersampled target and downscale: crisp anti-aliasing
  // without WebGL2 MSAA readRenderTargetPixels quirks on Safari/iOS.
  if (!stage || stage.n !== n || stage.r !== r) {
    stage?.rt.dispose();
    const cam = new THREE.PerspectiveCamera(20, 1, 0.1, 20);
    cam.position.set(0, 0.55, 7.2);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld();
    stage = {
      n,
      s,
      r,
      cam,
      rt: new THREE.WebGLRenderTarget(s, s),
      sc: new THREE.Scene(),
      m: new BallMesh(R, d).studio('raw'),
      c: document.createElement('canvas'),
      hi: document.createElement('canvas'),
    };
    stage.c.width = stage.c.height = n;
    stage.hi.width = stage.hi.height = s;
    stage.sc.add(stage.m);
  }
  const { m, cam, rt, sc, c, hi } = stage;
  m.dress(d);
  m.scale.setScalar(1);
  m.rotation.set(0.12, m.look === 'cloud' || m.look === 'disco' ? 0.15 : -0.22, 0.06);
  m.t0 = 2.2;
  m.gaze.set(0, 0, 1);
  m.aura.on = false;
  m.frame(0.4, cam, 1440);
  m.geometry = geo(m.shaped ? 30 : 14);
  const cc = r.getClearColor(new THREE.Color()),
    ca = r.getClearAlpha(),
    was = r.getRenderTarget(),
    sh = r.shadowMap.needsUpdate;
  r.setRenderTarget(rt);
  r.setClearColor(0, 0);
  r.clear();
  r.render(sc, cam);
  const p = new Uint8Array(s * s * 4);
  r.readRenderTargetPixels(rt, 0, 0, s, s, p);
  r.setRenderTarget(was);
  r.setClearColor(cc, ca);
  r.shadowMap.needsUpdate = sh;
  const hx = hi.getContext('2d'),
    im = hx.createImageData(s, s);
  for (let y = 0; y < s; y++) im.data.set(p.subarray((s - 1 - y) * s * 4, (s - y) * s * 4), y * s * 4);
  hx.putImageData(im, 0, 0);
  const x = c.getContext('2d');
  x.clearRect(0, 0, n, n);
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(hi, 0, 0, n, n);
  return c.toDataURL('image/webp', 0.86);
}
/** compile ahead of time. Resolves when they are ready; never blocks a frame */
let pre;
export async function warm(R, balls, cam) {
  pre ||= { sc: new THREE.Scene(), done: new Set() };
  const todo = balls.filter((d) => !pre.done.has(entryOf(d).look.id));
  if (!todo.length) return;
  const g = new THREE.Group();
  for (const d of todo) {
    pre.done.add(entryOf(d).look.id);
    const m = new BallMesh(R, d);
    g.add(m);
    if (entryOf(d).rarity !== 'common') m.aura.visible = true;
  }
  pre.sc.add(g);
  const was = R.r.getRenderTarget();
  R.r.setRenderTarget(R.rt || null); // the program depends on where it will be drawn
  const p = R.r.compileAsync(pre.sc, cam || R.cam);
  R.r.setRenderTarget(was);
  await p;
  pre.keep = g; // while something still uses a program, three.js keeps it
}
