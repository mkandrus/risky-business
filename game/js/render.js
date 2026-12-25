// Rendering: PBR street with baked sky light, live sun, a fisheye "filmer" lens and tape-style replays.
import { filesOf } from './local.js';
import { PLACES } from './places.js';
import * as THREE from 'three';
import { growTwigs } from './twigs.js';
/* where pictures called own:<name> come from: the folder of the place that is being loaded */
let ownDir = 'local/';
export { THREE };
const LIN = new Uint16Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  LIN[i] = Math.round((c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 65535);
}
export const G = {
  amb: { value: new THREE.Vector3(1, 1, 1) },
  /* what has been done to the snow on the ground: see tracks.js */
  track: [{ value: null }, { value: null }],
  trackAt: [{ value: new THREE.Vector4(1e6, 1e6, 0, 0) }, { value: new THREE.Vector4(1e6, 1e6, 0, 0) }],
  trackOf: [{ value: new THREE.Vector3() }, { value: new THREE.Vector3() }],
  ambSnow: { value: new THREE.Vector3(1, 1, 1) },
  // shared uniforms
  time: { value: 0 },
  noise: { value: null },
  sun: { value: new THREE.Vector3(0, 1, 0) },
  sunCol: { value: new THREE.Color(1, 0.94, 0.84) },
};
function raw(b64, T) {
  const s = atob(b64),
    u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return new T(u.buffer);
}
export function decodeGeo(d) {
  const g = new THREE.BufferGeometry(),
    q = raw(d.p, Uint16Array),
    n = d.n,
    P = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = (q[i * 3 + k] / 65535) * d.ext[k] + d.min[k];
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const nr = raw(d.nr, Int8Array),
    N = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) {
    N[i * 4] = nr[i * 3];
    N[i * 4 + 1] = nr[i * 3 + 1];
    N[i * 4 + 2] = nr[i * 3 + 2];
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
  g.attributes.normal.itemSize = 4;
  const c = raw(d.c, Uint8Array),
    st = c.length / n,
    C = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) C[i * 4 + k] = LIN[c[i * st + k]];
    C[i * 4 + 3] = 65535;
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
  g.glow = st === 4 ? c.filter((v, i) => i % 4 === 3) : null;
  if (d.uv) g.setAttribute('uv', new THREE.BufferAttribute(raw(d.uv, Float32Array), 2));
  if (d.uv1) g.setAttribute('uv1', new THREE.BufferAttribute(raw(d.uv1, Uint16Array), 2, true));
  if (d.j) {
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(raw(d.j, Uint8Array)), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(raw(d.w, Uint8Array), 4, true));
  }
  g.setIndex(new THREE.BufferAttribute(raw(d.i, d.wide ? Uint32Array : Uint16Array), 1));
  return g;
}
function noiseTex() {
  // tileable fbm in r,g; grain in b; white in a
  const n = 256,
    d = new Uint8Array(n * n * 4),
    lat = (s, p) => {
      const r = new Float32Array(p * p);
      let x = s;
      for (let i = 0; i < r.length; i++) {
        x = (x * 16807) % 2147483647;
        r[i] = x / 2147483647;
      }
      return r;
    };
  const fb = (s, p0, oct) => {
    const o = new Float32Array(n * n);
    let a = 0.5,
      p = p0,
      tot = 0;
    for (let k = 0; k < oct; k++) {
      const L = lat(s + k * 97, p);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const u = (x / n) * p,
            v = (y / n) * p,
            i = u | 0,
            j = v | 0;
          let f = u - i,
            h = v - j;
          f = f * f * (3 - 2 * f);
          h = h * h * (3 - 2 * h);
          const I = (i + 1) % p,
            J = (j + 1) % p;
          o[y * n + x] +=
            a *
            ((L[j * p + i] * (1 - f) + L[j * p + I] * f) * (1 - h) + (L[J * p + i] * (1 - f) + L[J * p + I] * f) * h);
        }
      tot += a;
      a *= 0.5;
      p *= 2;
    }
    let mn = 9,
      mx = 0;
    for (const q of o) {
      mn = Math.min(mn, q);
      mx = Math.max(mx, q);
    }
    return o.map((q) => (q - mn) / (mx - mn));
  };
  const a = fb(11, 4, 5),
    b = fb(37, 8, 5),
    c = fb(71, 64, 2);
  for (let i = 0; i < n * n; i++) {
    d[i * 4] = a[i] * 255;
    d[i * 4 + 1] = b[i] * 255;
    d[i * 4 + 2] = c[i] * 255;
    d[i * 4 + 3] = Math.random() * 255;
  }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
const fsv = 'out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const lens = /* glsl */ `
uniform float uFish, uAsp; // uFish: half-angle bend, 0 = rectilinear
vec2 bend(vec2 p){ if(uFish<.01) return p; float m=length(vec2(uAsp,1.)); vec2 q=vec2(p.x*uAsp,p.y)/m; float r=length(q); float s=tan(r*uFish)/tan(uFish); q*=s/max(r,1e-4); return vec2(q.x/uAsp,q.y)*m; }`;
const finalF = /* glsl */ `
precision highp float; in vec2 v; out vec4 o; uniform sampler2D tA,tB,tN; uniform vec2 uRes; uniform vec2 uLook; uniform float uTime,uTape,uSlow,uExpo,uSat,uFade,uFocus,uPunch; uniform vec3 uFadeC; ${lens}
vec3 agx(vec3 c){ const mat3 a=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
 const mat3 b=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
 c=a*max(c,vec3(1e-6)); c=clamp((log2(c)+12.47393)/(4.026069+12.47393),0.,1.); vec3 x2=c*c,x4=x2*x2; c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
 float l=dot(c,vec3(.2126,.7152,.0722)); c=pow(c,vec3(1.16)); c=l+uSat*(c-l); return b*c; }
vec3 src(vec2 p){ return texture(tA,p*.5+.5).rgb+texture(tB,p*.5+.5).rgb*.75; }
void main(){ vec2 p=v*2.-1.; vec2 pp=p;
 if(uTape>.0){ float ln=floor(v.y*480.); float j=texture(tN,vec2(ln*.013,uTime*1.3)).a-.5; float tr=smoothstep(.985,1.,sin(v.y*3.+uTime*.7)); p.x+=uTape*(j*.0016+tr*j*.03); }
 vec2 q=bend(p); float r=length(vec2(p.x*uAsp,p.y))/length(vec2(uAsp,1.)); float ca=(.0012+uTape*.0035+uSlow*.0025+uPunch*.011)*r; vec3 c=vec3(src(bend(p*(1.+ca))).r,src(q).g,src(bend(p*(1.-ca))).b);
 if(uPunch>.02){ vec3 zz=c; for(int i=1;i<6;i++) zz+=src(bend(p*(1.-uPunch*.018*float(i)*smoothstep(.15,.9,r)))); c=mix(c,zz/6.,.85); } vec2 t=1.6/uRes; vec3 bl=(src(q+vec2(t.x,t.y))+src(q+vec2(-t.x,t.y))+src(q+vec2(t.x,-t.y))+src(q-t))*.25; c=max(c+(c-bl)*mix(.35,.9,uTape),0.);
 if(uTape>0.){ vec3 y=vec3(0.); for(int i=-3;i<=3;i++) y+=src(q+vec2(float(i)*.006,0.)); y/=7.; float l=dot(c,vec3(.3,.59,.11)); vec3 ch=y-dot(y,vec3(.3,.59,.11)); c=mix(c,l+ch*1.15,uTape*.75); }
 c*=uExpo; c*=mix(1.,.42,smoothstep(.62,1.12,r*(1.+.12*uFish))*(.55+.45*uTape+.5*uSlow)); c=agx(c); c=pow(max(c,0.),vec3(1.)); 
 c=min(c*uLook.x,vec3(1.)); c=mix(c,c*c*(3.-2.*c),uLook.y); c*=mix(vec3(1.),vec3(1.03,1.,.965),.8); 
 float g=texture(tN,gl_FragCoord.xy/256.+fract(uTime*vec2(13.7,7.3))).a-.5; c+=g*(.028+.05*uTape); if(uTape>0.){ c=mix(c,floor(c*48.+.5)/48.,uTape*.25); c*=1.-uTape*.05*sin(v.y*960.*3.1416); }
 float lensR=length(vec2(pp.x*uAsp,pp.y)); if(uTape>.5) c*=1.-smoothstep(1.86,1.93,lensR);
 c=mix(c,uFadeC,uFade); o=vec4(clamp(c,0.,1.),1.); }`;
const blurF =
  'precision highp float; in vec2 v; out vec4 o; uniform sampler2D tA; uniform vec2 uD; uniform float uT; void main(){ vec3 s=vec3(0.); float k=0.; for(int i=-5;i<=5;i++){ float w=exp(-float(i*i)/11.); vec3 c=texture(tA,v+uD*float(i)).rgb; c=min(max(c-uT,0.),vec3(12.)); s+=c*w; k+=w; } o=vec4(s/k,1.); }';

export class Renderer {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
    }));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NoToneMapping;
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.info.autoReset = false;
    r.shadowMap.autoUpdate = false;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(60, 1, 0.05, 1200);
    this.cam.layers.enable(1); /* see twigs.js */
    this.scale = 1;
    this.fps = 60;
    this.lens = { fov: 62, fish: 0.35 };
    G.noise.value = noiseTex();
    const hf = THREE.HalfFloatType,
      opt = { type: hf, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(4, 4, { ...opt, samples: 4 });
    this.b1 = new THREE.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false });
    this.b2 = this.b1.clone();
    this.cube = new THREE.WebGLCubeRenderTarget(160, {
      type: hf,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    this.cubeCam = new THREE.CubeCamera(0.03, 900, this.cube);
    this.cubeFace = 0;
    this.scene.add(this.cubeCam);
    this.fsScene = new THREE.Scene();
    this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.fsScene.add(this.quad);
    const m = (f, u) =>
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: fsv,
        fragmentShader: f,
        uniforms: u,
        depthTest: false,
        depthWrite: false,
      });
    this.blur = m(blurF, { tA: { value: null }, uD: { value: new THREE.Vector2() }, uT: { value: 0 } });
    this.fin = m(finalF, {
      tA: { value: this.rt.texture },
      tB: { value: this.b1.texture },
      tN: G.noise,
      uRes: { value: new THREE.Vector2() },
      uTime: G.time,
      uTape: { value: 0 },
      uSlow: { value: 0 },
      uExpo: { value: 1 },
      uSat: { value: 1.12 },
      uLook: { value: new THREE.Vector2(1, 0.22) },
      uFish: { value: 0.35 },
      uAsp: { value: 1 },
      uFade: { value: 0 },
      uFadeC: { value: new THREE.Color(0, 0, 0) },
      uFocus: { value: 0 },
      uPunch: { value: 0 },
    });
    this.u = this.fin.uniforms;
    this.sun = new THREE.DirectionalLight(0xffffff, 4);
    this.sun.castShadow = true;
    const s = this.sun.shadow;
    s.mapSize.set(4096, 4096);
    s.camera.near = 1;
    s.camera.far = 90;
    Object.assign(s.camera, { left: -21, right: 21, top: 21, bottom: -21 });
    s.bias = -0.00035;
    s.normalBias = 0.018;
    s.radius = 1.4;
    this.scene.add(this.sun, this.sun.target);
    this.pmrem = new THREE.PMREMGenerator(r);
    addEventListener('resize', () => this.size());
    this.size();
  }
  size() {
    const w = innerWidth || 1280,
      h = innerHeight || 720,
      d = Math.min(devicePixelRatio || 1, 2) * this.scale;
    this.r.setPixelRatio(1);
    this.W = Math.max(2, Math.round(w * d));
    this.H = Math.max(2, Math.round(h * d));
    this.r.setSize(this.W, this.H, false);
    this.rt.setSize(this.W, this.H);
    this.b1.setSize(this.W >> 3 || 1, this.H >> 3 || 1);
    this.b2.setSize(this.W >> 3 || 1, this.H >> 3 || 1);
    this.u.uRes.value.set(this.W, this.H);
    this.asp = w / h;
    this.u.uAsp.value = this.asp;
  }
  /** How a place's picture is developed. All optional: expo, sat (colour), white (gain after the film curve), punch (contrast),
   *  ambient and snowlight (what the baked light is multiplied by, on everything and on snow) */
  look({ expo = 1, sat = 1.12, white = 1, punch = 0.22, ambient = [1, 1, 1], snowlight = ambient }) {
    this.u.uExpo.value = expo;
    this.u.uSat.value = sat;
    this.u.uLook.value.set(white, punch);
    G.amb.value.set(...ambient);
    G.ambSnow.value.set(...snowlight);
  }
  /** Sky from a cube-root encoded panorama: background, reflections and ambient all come from it. */
  async sky(url, range, sun, power = 4.4, color = [1, 0.93, 0.82]) {
    const im = await loadImage(url),
      c = document.createElement('canvas');
    c.width = im.width;
    c.height = im.height;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data,
      o = new Uint16Array(c.width * c.height * 4),
      lut = new Uint16Array(256);
    for (let i = 0; i < 256; i++) lut[i] = THREE.DataUtils.toHalfFloat((i / 255) ** 3 * range);
    const one = THREE.DataUtils.toHalfFloat(1),
      H = c.height,
      W = c.width;
    for (let y = 0; y < H; y++)
      for (let q = 0; q < W; q++) {
        const a = (y * W + q) * 4,
          b = ((H - 1 - y) * W + q) * 4;
        o[b] = lut[d[a]];
        o[b + 1] = lut[d[a + 1]];
        o[b + 2] = lut[d[a + 2]];
        o[b + 3] = one;
      }
    const t = new THREE.DataTexture(o, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    this.scene.background = t;
    this.env?.dispose();
    this.env = this.pmrem.fromEquirectangular(t);
    this.scene.environment = this.env.texture;
    G.sun.value.set(...sun).normalize();
    this.sun.color.setRGB(...color);
    this.sun.intensity = power;
    G.sunCol.value.setRGB(...color).multiplyScalar(power / 3.14);
  }
  /** Screen position (0..1) of a world point, accounting for the fisheye. z<0 when behind. */
  project(p, out = new THREE.Vector3()) {
    out.copy(p).project(this.cam);
    const beh = out.z > 1 ? -1 : 1,
      f = this.u.uFish.value;
    if (f > 0.01) {
      const m = Math.hypot(this.asp, 1),
        x = (out.x * this.asp) / m,
        y = out.y / m,
        r = Math.hypot(x, y) || 1e-5,
        s = Math.atan(r * Math.tan(f)) / f / r;
      out.x = (x * s * m) / this.asp;
      out.y = y * s * m;
    }
    out.set(out.x * 0.5 + 0.5, 0.5 - out.y * 0.5, beh);
    return out;
  }
  /** Photograph the finished street once, and light people and puddles with it. */
  captureEnv(p, hide = []) {
    const e = this.photo(p, hide);
    this.env?.dispose();
    this.env = e;
    this.scene.environment = e.texture;
    /* streets round the corner have a photograph of their own for their puddles: see NOOKS */
    this.nookEnv?.forEach((q) => q.dispose());
    this.nookEnv = [];
    this.scene.traverse((o) => {
      const at = o.isMesh && o.name.includes('wet') && NOOKS[o.name]?.[2];
      if (!at) return;
      const q = this.photo(at, hide);
      this.nookEnv.push(q);
      o.material.envMap = q.texture;
      o.material.needsUpdate = true;
    });
  }
  photo(p, hide) {
    const v = hide.map((o) => o.visible);
    hide.forEach((o) => (o.visible = false));
    const rt = new THREE.WebGLCubeRenderTarget(512, {
        type: THREE.HalfFloatType,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
      }),
      cc = new THREE.CubeCamera(0.1, 900, rt);
    cc.position.set(...p);
    this.scene.add(cc);
    cc.updateMatrixWorld(true);
    this.r.shadowMap.needsUpdate = true;
    cc.update(this.r, this.scene);
    this.scene.remove(cc);
    const e = this.pmrem.fromCubemap(rt.texture);
    rt.dispose();
    hide.forEach((o, i) => (o.visible = v[i]));
    return e;
  }
  setLens(fov, fish) {
    this.lens.fov = fov;
    this.lens.fish = fish;
  }
  render(dt, ball) {
    const { r, u, cam } = this,
      f = Math.max(this.lens.fish, 0.0101);
    r.info.reset();
    // the scene is drawn wide and flat, then bent; fov is what you see top to bottom through the middle
    const m = Math.hypot(this.asp, 1),
      half = Math.tan((this.lens.fov * Math.PI) / 360),
      grow = 1 / ((Math.tan(f / m) / Math.tan(f)) * m);
    cam.fov = (Math.atan(half * (this.lens.fish > 0.01 ? grow : 1)) * 360) / Math.PI;
    cam.fov = Math.min(cam.fov, 135);
    cam.aspect = this.asp;
    cam.updateProjectionMatrix();
    u.uFish.value = this.lens.fish;
    G.time.value += dt;
    r.shadowMap.needsUpdate = true;
    const vis = ball?.visible;
    r.setRenderTarget(this.rt);
    r.render(this.scene, cam);
    if (ball) {
      ball.visible = false;
      this.cubeCam.position.copy(ball.position);
      this.cubeCam.updateMatrixWorld(true);
      this.cubeCam.coordinateSystem = r.coordinateSystem;
      if (!this.cubeInit) {
        this.cubeInit = true;
        this.cubeCam.update(r, this.scene);
      } else {
        const k = (this.cubeFace = (this.cubeFace + 1) % 6);
        const gm = this.cube.texture.generateMipmaps;
        this.cube.texture.generateMipmaps = k === 5;
        r.setRenderTarget(this.cube, k);
        r.render(this.scene, this.cubeCam.children[k]);
        this.cube.texture.generateMipmaps = gm;
      }
      ball.visible = vis;
    }
    const q = this.quad,
      B = this.blur.uniforms;
    q.material = this.blur;
    B.tA.value = this.rt.texture;
    B.uD.value.set(1.6 / this.b1.width, 0);
    B.uT.value = 1.5;
    r.setRenderTarget(this.b2);
    r.render(this.fsScene, this.fsCam);
    B.tA.value = this.b2.texture;
    B.uD.value.set(0, 1.6 / this.b1.height);
    B.uT.value = 0;
    r.setRenderTarget(this.b1);
    r.render(this.fsScene, this.fsCam);
    q.material = this.fin;
    r.setRenderTarget(null);
    r.render(this.fsScene, this.fsCam);
    if (dt > 0 && dt < 0.2 && document.visibilityState === 'visible') {
      this.fps += (1 / dt - this.fps) * 0.04;
      this.adapt = (this.adapt || 0) + dt;
      if (this.adapt > 2.5) {
        this.adapt = 0;
        if (this.fps < 42 && this.scale > 0.5) {
          this.scale *= 0.85;
          this.size();
        } else if (this.fps > 58 && this.scale < 1 && !this.settled) {
          this.scale = Math.min(1, this.scale * 1.08);
          this.size();
          this.settled = this.fps < 59;
        }
      }
    }
  }
}
const pack = new Map(); // small textures arrive together in one file
export async function loadTextures() {
  const r = await fetch('data/textures.json');
  if (!r.ok) throw new Error('could not load textures');
  for (const t of await r.json()) {
    const s = atob(t.jpg),
      u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    pack.set(t.name, URL.createObjectURL(new Blob([u], { type: 'image/jpeg' })));
  }
}
export const loadImage = (url) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error('could not load ' + url));
    i.src = pack.get(url) || url;
  });
const texCache = new Map();
let maxAni = 8;
export function tex(url, srgb = false) {
  if (texCache.has(url)) return texCache.get(url);
  const t = new THREE.Texture();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = maxAni;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.ready = loadImage(url).then((i) => {
    t.image = i;
    t.needsUpdate = true;
  });
  texCache.set(url, t);
  return t;
}
export const texturesReady = () => Promise.all([...texCache.values()].map((t) => t.ready));

const FLAT = {
  neon: [1, 0],
  metal: [0.42, 0.85],
  paint: [0.5, 0],
  glass: [0.06, 0],
  plastic: [0.4, 0],
  matte: [0.9, 0],
  chrome: [0.18, 1],
  leaf: [0.8, 0],
  snow: [0.82, 0],
  glow: [1, 0],
  linen: [0.92, 0],
  vault: [0.9, 0],
  chain: [0.45, 0.7],
};
/* materials with stripes: which way they are counted, and how many there are in one picture */
const RIBS = { corr: ['x', 28], wcorr: ['x', 16], shutter: ['y', 30], roof: ['x', 23] };
const METALLIC = new Set(['rust', 'corr', 'wcorr', 'shutter']);
/** What is behind the windows, drawn per pixel: a dark room you can see into, and in front of it curtains, a blind, plants or a cat. No two in a row
 *  are the same, and it costs no triangles. Panes carry their number in uv.x: 1000 + number + how far across. See pane() in assets-src/place.py */
const glassy = (s, night) => {
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vPu;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPu=uv;');
  s.fragmentShader = s.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
      varying vec2 vPu; ${night ? 'uniform float uT;' : ''}
      float ph(float n){ return fract(sin(n*12.9898)*43758.5453); }
      vec3 dye(float h){ return h<.2?vec3(.62,.16,.09):h<.4?vec3(.75,.50,.13):h<.6?vec3(.13,.38,.36):h<.8?vec3(.72,.66,.54):vec3(.42,.20,.33); }`,
    )
    .replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      if(vPu.x>999.){
        float id=floor(vPu.x), a=ph(id), b=ph(id+.37), c=ph(id+.71), px=fwidth(vPu.y)*2.;
        vec2 w=vec2(vPu.x-id,vPu.y);
        vec3 V=normalize(vWp-cameraPosition), N=normalize(cross(dFdx(vWp),dFdy(vWp))); if(dot(N,V)>0.) N=-N;
        vec3 T=normalize(cross(vec3(0.,1.,0.),N)), d=vec3(dot(V,T),V.y/1.5,max(.04,-dot(V,N)));
        /* the room: a back wall, side walls, a floor and a ceiling */
        vec3 r=vec3((d.x>0.?1.7-w.x:-.7-w.x)/(abs(d.x)<1e-4?1e-4:d.x),((d.y>0.?1.2:-.55)-w.y)/(abs(d.y)<1e-4?1e-4:d.y),1.5/d.z);
        float t=min(r.x,min(r.y,r.z)); vec3 q=vec3(w,0.)+d*t, wall=mix(dye(b),vec3(.55,.5,.42),.55), col;
        if(t==r.z){ col=wall; vec2 f=abs(q.xy-vec2(.2+.6*c,.62)); if(f.x<.2&&f.y<.14) col=f.x<.17&&f.y<.115?dye(fract(c*7.)):vec3(.3,.2,.12); if(a>.6&&abs(q.x-1.25)<.24&&q.y<.75) col=vec3(.9,.75,.5); }
        else if(t==r.x) col=wall*.75; else col=q.y<.3?vec3(.20,.13,.09):vec3(.62,.6,.55);
        float lamp=step(${night ? '.40' : '.80'},b); col*=mix(${night ? '.05' : '.13'},.42,lamp)*(1.-.35*q.z/1.5); vec3 glow=lamp*col*vec3(1.,.72,.38)*1.1;
        ${
          night
            ? `vec3 bulb=c<.55?vec3(1.,.66,.32):c<.78?vec3(.70,.95,1.):c<.9?vec3(1.,.38,.62):vec3(.45,.6,1.)*(.7+.3*sin(uT*7.+id)*sin(uT*3.1)); glow=lamp*col*bulb*2.4;`
            : ''
        }
        /* what hangs or stands right behind the glass */
        float k=floor(a*12.), on=0.; if(id>1999.) k=id>2999.?5.:b<.62?5.:99.; /* from 2000: only blinds or nothing. From 3000: blinds built into the glass, let down */ vec3 m=vec3(0.); float fold=.82+.18*sin(w.x*62.+3.*sin(w.y*3.+id))*smoothstep(.05,.015,px);
        if(k>50.) on=0.; else if(k<3.){ float e=.17+.13*c+.02*sin(w.y*9.+id); on=max(smoothstep(e+px,e-px,w.x),smoothstep(e+px,e-px,1.-w.x)); m=dye(c)*fold; }
        else if(k<5.){ on=.62+.2*smoothstep(.16,.10,abs(fract(w.x*7.)-.5)+max(0.,w.y-.12)*3.); m=vec3(.80,.78,.72)*fold; }
        else if(k<7.){ float e=id>2999.?.02:id>1999.?.08+.6*c*c:.30+.45*c, sl=id>1999.?34.:13.; vec3 bc=id>1999.?vec3(1.32,1.31,1.26):mix(vec3(.76,.70,.56),dye(c),.35); on=smoothstep(e-px,e+px,w.y); m=bc*(id>1999.?mix(.80,.62+.38*smoothstep(.02,.34,abs(fract(w.y*sl)-.5)),smoothstep(.5,.2,px*sl*.5)):.9+.1*smoothstep(.0,.1,abs(fract(w.y*13.)-.5)))*(w.y<e+.035?.6:1.); }
        else if(k<8.){ on=1.; m=dye(c)*fold; if(abs(w.x-.5)<.012) m*=.3; }
        else if(k<9.){ on=smoothstep(.46+px,.46-px,w.y+.012*cos(w.x*50.)); m=mix(vec3(.82,.78,.7),dye(c),.5*step(.5,fract(w.x*9.))+.5*step(.5,fract(w.y*13.)))*fold; }
        else if(k<11.){ for(int i=0;i<3;i++){ float x=.2+.3*float(i), h=ph(id+float(i)*.13); vec2 g=w-vec2(x,.13); if(abs(g.x)<.07-.02*g.y&&w.y<.13){ on=1.; m=vec3(.45,.17,.09); }
            float l=atan(g.x,g.y+.02), rr=length(g*vec2(1.,1.4)); if(g.y>-.02&&rr<(.14+.16*h)*(.55+.45*abs(sin(l*6.+h*9.)))){ on=1.; m=mix(vec3(.10,.22,.06),vec3(.24,.38,.12),h); if(h>.55&&rr>.12+.1*h) m=vec3(.72,.16,.24); } } }
        else { vec2 g=(w-vec2(.3+.4*c,.0))*vec2(1.,1.5); float cat=min(length((g-vec2(0.,.15))*vec2(1.25,.85))-.13,length(g-vec2(.0,.34))-.085); cat=min(cat,max(abs(abs(g.x)-.052)-.03+(g.y-.40)*.55,abs(g.y-.415)-.045)); cat=min(cat,length(vec2(max(abs(g.x-.16)-.10,0.),g.y-.03))-.028);
          on=smoothstep(px,-px,cat); m=b<.5?vec3(.045,.04,.05):vec3(.62,.32,.11); if(length(vec2(abs(g.x)-.034,g.y-.35))<.013) m=vec3(.75,.75,.25); }
        ${
          night
            ? `/* after dark: somebody at home, against the light. They shift from foot to foot */
        if(lamp>.5&&k>4.&&fract(a*37.)<.55){ float sx=w.x-(.25+.5*fract(c*13.))-.035*sin(uT*.6+id), hd=length(vec2(sx,(w.y-.56)*1.3))-.082, bd=min(max(abs(sx)-.21+.13*smoothstep(.36,.47,w.y)+.05*smoothstep(.30,.0,w.y),w.y-.475),max(abs(sx)-.035,abs(w.y-.48)-.05)); float who=smoothstep(px,-px,min(hd,bd)); m=mix(m,dye(fract(c*5.))*.10,who); on=max(on,who); bulb*=1.-who; }
        totalEmissiveRadiance+=lamp*m*bulb*on*.42;`
            : ''
        }
        diffuseColor.rgb=mix(col,m*.62,on); totalEmissiveRadiance+=glow*(1.-on);
      }`,
    );
};
/** wet ground round a corner: the box it reflects, two corners and where its photograph is taken. 'wet2' is Bangkok's crossing */
const NOOKS = {
  wet2: [
    [-24, 0, -33],
    [-15, 9, 33],
    [-19.4, 2, -5],
  ],
};
/** Street materials: tiled PBR + vertex tint + baked light, with large-scale staining so tiling never shows. */
export function streetMat(name, lm, lmRange, clean = false, box = null, panes = 0) {
  if (name === 'neon') {
    const m = new THREE.MeshBasicMaterial({ vertexColors: true });
    m.color.setScalar(box ? 3.1 : 1.6);
    return m;
  }
  const ph = name.startsWith('ph:'),
    own = name.startsWith('own:') /* a picture that belongs to one place, next to its other files */,
    base = ph ? name.slice(3).split('/')[1] : name;
  let o = { vertexColors: true, envMapIntensity: 1 };
  if (ph) {
    const p = `data/ph/${base}`;
    Object.assign(o, {
      map: tex(p + '_c.jpg', true),
      normalMap: tex(p + '_n.jpg'),
      roughnessMap: tex(p + '_r.jpg'),
      roughness: 1,
      metalness: 1,
    });
    o.metalnessMap = o.roughnessMap;
    o.aoMap = o.roughnessMap;
  } else if (own) {
    const p = `${ownDir}tex/${name.slice(4)}`;
    Object.assign(o, {
      map: tex(p + '_c.jpg', true),
      normalMap: tex(p + '_n.jpg'),
      roughnessMap: tex(p + '_r.jpg'),
      roughness: 1,
      metalness: 0,
    });
    o.aoMap = o.roughnessMap;
  } else if (FLAT[name]) {
    [o.roughness, o.metalness] = FLAT[name];
  } else {
    const p = `data/tex/${{ marble: 'plaster', wet: 'asphalt', wet2: 'asphalt' }[name] || name}`;
    Object.assign(o, {
      map: tex(p + '_c.jpg', true),
      normalMap: tex(p + '_n.jpg'),
      roughnessMap: tex(p + '_r.jpg'),
      roughness: name === 'marble' ? 0.42 : 1,
      metalness: METALLIC.has(name) ? 0.25 : 0,
    });
    o.aoMap = o.roughnessMap;
    if (METALLIC.has(name)) o.metalnessMap = null;
  }
  if (name === 'leaf' || name === 'linen') o.side = THREE.DoubleSide;
  if (name === 'chain') {
    o.alphaTest = 0.4;
    o.side = THREE.DoubleSide;
  }
  const m = new THREE.MeshStandardMaterial(o);
  if (name === 'glow') {
    m.emissive.set(0xffe2a8);
    m.emissiveIntensity = 1.2;
  }
  if (lm) {
    m.lightMap = lm;
    lm.channel = 1;
    m.lightMapIntensity = lmRange * Math.PI;
  }
  m.onBeforeCompile = (s) => {
    s.uniforms.uNz = G.noise;
    s.uniforms.uAmb = name === 'snow' ? G.ambSnow : G.amb;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform sampler2D uNz; uniform vec3 uAmb;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        { vec2 q=abs(vWp.x*.7+vWp.z*.7)*vec2(.0)+vec2(vWp.x+vWp.y*.37,vWp.z-vWp.y*.73); vec4 a=texture2D(uNz,q*.031),b=texture2D(uNz,q*.13+.4); float st=a.r*.62+b.g*.38; ${own ? 'diffuseColor.rgb*=mix(.86,1.10,smoothstep(.2,.8,st)); diffuseColor.rgb*=1.-.05*smoothstep(.58,.80,texture2D(uNz,vec2(vWp.x*.9+vWp.z*.9,vWp.y*.045)).g);' : ph || clean || FLAT[name] ? '' : 'diffuseColor.rgb*=mix(.70,1.16,smoothstep(.22,.74,st)); float drip=texture2D(uNz,vec2(vWp.x*.9+vWp.z*.9,vWp.y*.045)).g; diffuseColor.rgb*=1.-.22*smoothstep(.58,.80,drip)*smoothstep(.5,2.5,vWp.y);'} }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>\n ${ph || clean || FLAT[name] ? '' : 'roughnessFactor*=mix(.80,1.08,texture2D(uNz,vWp.xz*.09+vWp.y*.05).g);'}`,
      );
    if (name === 'snow') {
      /* soft lumps, a grain you can see up close, blue hollows, glints that come and go as you move, light that seeps through thin edges.
         On level ground also what people and cars have done to it, and wet ground where it is gone (tracks.js) */
      for (const i of [0, 1])
        Object.assign(s.uniforms, { ['uTr' + i]: G.track[i], ['uTa' + i]: G.trackAt[i], ['uTg' + i]: G.trackOf[i] });
      s.fragmentShader = s.fragmentShader
        .replace(
          'uniform sampler2D uNz;',
          `uniform sampler2D uNz,uTr0,uTr1; uniform vec4 uTa0,uTa1; uniform vec3 uTg0,uTg1;
          float lumps(vec2 p){ return texture2D(uNz,p*.043).r*.5+texture2D(uNz,p*.21+.3).g*.13+texture2D(uNz,p*.83).r*.045+texture2D(uNz,p*3.1).g*.012; }
          vec4 tr_; float bare_, near_, up_, press_; vec2 slope_;`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          { near_=1.-smoothstep(5.,38.,length(cameraPosition-vWp)); vec3 fn=normalize(cross(dFdx(vWp),dFdy(vWp))); up_=smoothstep(.3,.75,abs(fn.y)); float flat_=smoothstep(.985,.998,abs(fn.y)), slope_ok=smoothstep(.84,.90,abs(fn.y));
            vec2 a=(vWp.xz-uTa0.xy)*uTa0.zw, b=(vWp.xz-uTa1.xy)*uTa1.zw; vec3 of=uTg0; tr_=vec4(.502,.502,.627,0.);
            if(vWp.y<.35){ if(all(greaterThan(a,vec2(.001)))&&all(lessThan(a,vec2(.999)))) tr_=texture2D(uTr0,a); else if(all(greaterThan(b,vec2(.001)))&&all(lessThan(b,vec2(.999)))){ tr_=texture2D(uTr1,b); of=uTg1; } }
            /* tracks also run down a hill, but it stays white */ tr_.a*=flat_*smoothstep(.9988,.9996,abs((vec4(normalize(vNormal),0.)*viewMatrix).y)); /* only the ground itself: snow lying on things has normals that lean */ tr_=mix(vec4(.502,.502,.627,0.),tr_,slope_ok);
            vec4 n1=texture2D(uNz,vWp.xz*.37), n2=texture2D(uNz,vWp.xz*1.9+.3), n3=texture2D(uNz,vWp.xz*7.3);
            float e=tr_.a+((n1.r-.5)*.20+(n2.g-.5)*.26+(n3.r-.5)*.16)*step(.02,tr_.a)*(.3+.7*near_); bare_=smoothstep(.44,.52,e); press_=(.627-tr_.b)*1.6; slope_=(tr_.rg-.502)*5.*(1.-bare_*.8);
            float rim=smoothstep(.30,.46,e)*(1.-bare_), wet=smoothstep(.46,.86,e+(n1.g-.5)*.5); /* slush at the edge, wet next to it, drying further in */
            float l=lumps(vWp.xz); vec3 sn=diffuseColor.rgb*mix(vec3(.82,.89,1.),vec3(1.),smoothstep(.18,.44,l))*(1.-.10*clamp(press_,0.,1.))*mix(vec3(1.),vec3(.80,.86,.95),clamp(press_*.8,0.,1.)); sn*=mix(vec3(1.),vec3(.66,.70,.76),rim); sn*=.96+.08*(n3.g-.5)*near_*2.;
            vec3 gd=of*(.72+.5*n1.r+.34*(n2.r-.5)+.30*(n3.g-.5)+.16*(texture2D(uNz,vWp.xz*17.).b-.5)); gd*=mix(.42,1.05,wet*wet);
            diffuseColor.rgb=mix(sn,gd,bare_); }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          { float e=.02, k=up_*4.6*(.35+.65*near_)*(1.-bare_*.85); vec2 p=vWp.xz; float a=lumps(p); vec2 g=vec2(a-lumps(p+vec2(e,0.)),a-lumps(p+vec2(0.,e)))*k; vec4 q1=texture2D(uNz,p*11.), q2=texture2D(uNz,p*11.+vec2(.021,0.)), q3=texture2D(uNz,p*11.+vec2(0.,.021));
            g+=vec2(q1.r-q2.r,q1.r-q3.r)*.55*near_*up_; g-=slope_; normal=normalize(normal+(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz); }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor,mix(.42,.92,smoothstep(.5,.9,tr_.a)),bare_);`,
        )
        .replace(
          '#include <opaque_fragment>',
          `{ /* glints: single grains that catch the sun, each for one direction only */
            float d=length(cameraPosition-vWp); vec3 v=normalize(cameraPosition-vWp); float cell=mix(85.,34.,smoothstep(2.,14.,d)); vec3 g=floor(vWp*cell); float r=fract(sin(dot(g,vec3(12.99,78.23,37.7)))*43758.5), h=fract(r*917.3);
            float tw=smoothstep(.93,1.,sin(h*400.+dot(v,vec3(61.,47.,53.))*(3.+h*4.))); outgoingLight+=(1.-bare_)*step(.986,r)*tw*(1.-smoothstep(9.,26.,d))*min(length(reflectedLight.directDiffuse),1.)*vec3(3.2,3.3,3.6);
            outgoingLight-=bare_*.55*totalSpecular; /* thin edges and the far side of heaps glow a little */
            outgoingLight+=(1.-bare_)*pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.)*vec3(.018,.035,.075)*uAmb; }
          #include <opaque_fragment>`,
        );
    }
    if (RIBS[name])
      /* Corrugated iron and shutters are fine even stripes. Once a stripe is only a few pixels wide it beats against the pixels, and again when the
         finished picture is bent like a lens and sharpened: that drew the false rings. So stripes fade to their own average before they get that thin */
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `float ribs=1.-.9*smoothstep(.06,.16,length(vec2(dFdx(vMapUv.${RIBS[name][0]}),dFdy(vMapUv.${RIBS[name][0]})))*${RIBS[name][1].toFixed(1)});
          { vec4 fine=texture2D(map,vMapUv), flat_=textureLod(map,vMapUv,6.5); diffuseColor*=mix(flat_,fine,ribs); }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          THREE.ShaderChunk.normal_fragment_maps.replace(
            /vec3 mapN = [^;]+;/,
            (q) => q + ' mapN=mix(vec3(0.,0.,1.),mapN,ribs);',
          ),
        );
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_fragment_begin>',
      THREE.ShaderChunk.lights_fragment_begin.replace(/#if \( NUM_POINT_LIGHTS > 0 \)[^\n]*/, '#if 0'),
    ); // lamps are already baked in
    if (name === 'glass' && panes) {
      s.uniforms.uT = G.time;
      glassy(s, panes > 1);
    }
    if (name === 'linen') {
      /* washing: it moves in the wind, more the further it hangs down (uv.y, in metres), and the sun shines through it */
      s.uniforms.uT = G.time;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
          { float w=.55+.45*sin(uT*.43+position.x*.21+position.z*.17); transformed+=vec3(normal.x,0.,normal.z)*uv.y*w*(.05+.055*sin(uT*2.1+position.x*2.3+position.z*2.9)+.022*sin(uT*4.7+uv.x*6.+uv.y*5.)); }`,
      );
      s.fragmentShader = s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*.24;',
      );
    }
    if (name === 'wet' || name === 'wet2')
      s.fragmentShader = s.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n { float w=texture2D(uNz,vWp.xz*.085).r*.7+texture2D(uNz,vWp.xz*.31+.2).g*.3; float pud=smoothstep(.50,.60,w); roughnessFactor=mix(.46,.045,pud); diffuseColor.rgb*=mix(.62,.34,pud); normal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),mix(.35,.97,pud))); }',
      );
    if (box)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <envmap_physical_pars_fragment>',
        THREE.ShaderChunk.envmap_physical_pars_fragment.replace(
          'reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',
          `reflectVec = inverseTransformDirection( reflectVec, viewMatrix ); { vec3 rr=reflectVec+vec3(1e-5), t1=(vec3(${box[1].map((v) => v.toFixed(2))})-vWp)/rr, t2=(vec3(${box[0].map((v) => v.toFixed(2))})-vWp)/rr, tm=max(t1,t2); float f=max(min(min(tm.x,tm.y),tm.z),0.); reflectVec=normalize(vWp+rr*f-vec3(${box[2].map((v) => v.toFixed(2))})); }`,
        ),
      );
    if (lm)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <lights_fragment_maps>',
        THREE.ShaderChunk.lights_fragment_maps
          .replace(/iblIrradiance \+= getIBLIrradiance\([^)]*\);/, '')
          .replace('lightMapTexel.rgb * lightMapIntensity', 'lightMapTexel.rgb * lightMapIntensity * uAmb') +
          `\n { float occ=clamp(dot(texture2D(lightMap,vLightMapUv).rgb*lightMapIntensity,vec3(.33))*1.5,0.,1.); radiance*=${name.startsWith('wet') ? 'mix(1.,occ,.25)' : 'occ'}; }`,
      );
  };
  m.customProgramCacheKey = () => name + (lm ? 1 : 0) + clean + (box ? 'b' : '') + (panes ? 'p' + panes : '');
  return m;
}
/** look: another set of files for the same place, such as data/perugia_blocks.json. The sky is shared */
export async function loadPlace(R, id, look = '', onProgress = () => {}) {
  const file = look ? `${id}_${look}` : id;
  const get = async (u, k) => {
    const r = await fetch(u);
    if (!r.ok) throw new Error('could not load ' + u);
    const j = await r.json();
    onProgress(k);
    return j;
  };
  ownDir = filesOf(id);
  /* a place made in code brings no files: see transit/box.js */
  const made = PLACES[id]?.make?.();
  const d = made || (await get(`${filesOf(id)}${file}.json`, 0.3));
  const g = new THREE.Group();
  const lm = new THREE.Texture(made ? null : await loadImage(`${filesOf(id)}lm_${file}.jpg`));
  lm.colorSpace = THREE.SRGBColorSpace;
  lm.flipY = true;
  lm.anisotropy = 4;
  if (!made) lm.needsUpdate = true;
  onProgress(0.5);
  await R.sky(`${d.sky ? 'data/' : filesOf(id)}sky_${d.sky || id}.jpg`, d.skyRange || 8, d.sun, d.sunPower, d.sunColor);
  onProgress(0.65);
  for (const [k, m] of Object.entries(d.mesh)) {
    const far = k.startsWith('far:'),
      name = far ? k.slice(4) : k,
      geo = decodeGeo(m);
    const o = new THREE.Mesh(
      geo,
      streetMat(
        name,
        far || !m.uv1 ? null : lm,
        d.lm,
        id === 'chapel',
        NOOKS[name] && d.lights
          ? NOOKS[name]
          : d.lights
            ? [
                [-15.2, 0, -5.4],
                [13.6, 13, 12.9],
                [-0.8, 2.0, 0.4],
              ]
            : null,
        d.panes,
      ),
    );
    if (name === 'neon') o.castShadow = o.receiveShadow = false;
    o.castShadow = (!far && name !== 'leaf') || name === 'linen';
    o.receiveShadow = !far || name === 'linen';
    o.name = k;
    o.matrixAutoUpdate = false;
    if (name === 'chain') o.castShadow = false;
    g.add(o);
  }
  if (d.cards) growTwigs(d.cards, g);
  R.scene.add(g);
  d.group = g;
  return d;
}
