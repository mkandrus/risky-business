// Rendering: the frame. Shadows, one painted scene, a little glow, a fisheye "filmer" lens. How things are painted is in paint.js.
import * as THREE from 'three';
import { growTwigs } from './twigs.js';
import { T, define } from './tuning.js';
import { filesOf } from './local.js';
import { photo, writtenDown } from './paint.js';
import { hex } from './paint/palette.js';
import { L, refresh } from './paint/light.js';
import { Shadows } from './paint/shadows.js';
import { Sky, PLACE_SKY } from './paint/sky.js';
import { gather } from './paint/foliage.js';
import { slim } from './paint/slim.js';
import { OWN, drawn } from './paint/drawn.js';
import { clearTracks } from './paint/snow.js';
import { fsv, blurF, finalF, smoothF } from './paint/post.js';
import { D } from './detail.js';
import { lighten } from './lod.js';
import { Sharp } from './sharp.js';
export { THREE };
const V3 = new THREE.Vector3(),
  srgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const LIN = new Uint16Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  LIN[i] = Math.round((c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 65535);
}
export const G = {
  // shared uniforms
  time: { value: 0 },
  noise: { value: null },
  sun: { value: new THREE.Vector3(0, 1, 0) },
  sunCol: { value: new THREE.Color(1, 0.94, 0.84) },
  /* what has been done to the snow on the ground: see tracks.js */
  track: [{ value: null }, { value: null }],
  trackAt: [{ value: new THREE.Vector4(1e6, 1e6, 0, 0) }, { value: new THREE.Vector4(1e6, 1e6, 0, 0) }],
  trackOf: [{ value: new THREE.Vector3() }, { value: new THREE.Vector3() }],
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
/** what setGrade() may hold, and what each goes back to */
const REST = { sat: 1, contrast: 0, lift: 0, exposure: 1, tint: '#ffffff', vignette: 0, streaks: 0, streakColor: '#fff3d8', impact: 0, impactAt: 0.42, impactColors: ['#1e1b45', '#ff7a59'], center: [0, 0] }; // prettier-ignore
define(
  'grade',
  'Finish',
  {
    contrast: [0.24, 0, 1, 'Contrast'],
    sat: [1.12, 0, 1.6, 'Colour strength'],
    lift: [0, -1, 1, 'Lift the darks'],
    ink: ['#0d0a1c', 'color', 'Darkest colour'],
    touch: [0.85, 0, 1, 'Dark line where forms overlap'],
    bloom: [0.5, 0, 2, 'Glow on highlights'],
    vignette: [0.22, 0, 1, 'Darker corners'],
    sharp: [1.2, 0.6, 1.6, 'Picture size (1 = screen)'],
  },
  { note: 'After everything is drawn.' },
);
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
    this.scale = 1;
    this.sharpness = D.tries ? new Sharp(devicePixelRatio || 1) : null;
    this.look_ = 0;
    this.fps = 60;
    this.lens = { fov: 62, fish: 0.35 };
    G.noise.value = noiseTex();
    const hf = THREE.HalfFloatType,
      opt = { type: hf, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(4, 4, { ...opt, samples: D.samples, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); // prettier-ignore
    this.b1 = new THREE.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false });
    this.b2 = this.b1.clone();
    this.last = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); // prettier-ignore
    this.cube = new THREE.WebGLCubeRenderTarget(160, {
      type: hf,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    this.cubeCam = new THREE.CubeCamera(0.03, 900, this.cube);
    this.cubeFace = 6;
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
        }),
      f = (v) => ({ value: v }),
      col = () => f(new THREE.Vector3(1, 1, 1));
    this.blur = m(blurF, { tA: f(null), uD: f(new THREE.Vector2()), uT: f(0) });
    this.fin = m(finalF, {
      tA: f(this.rt.texture),
      tB: f(this.b1.texture),
      tD: f(this.rt.depthTexture),
      uCam: f(new THREE.Vector4()),
      uTouch: L.uTouch,
      uRes: f(new THREE.Vector2()),
      uTime: G.time,
      uTape: f(0),
      uSlow: f(0),
      uExpo: f(1),
      uBase: f(1),
      uSat: f(1.12),
      uFish: f(0.35),
      uAsp: f(1),
      uFade: f(0),
      uFadeC: f(new THREE.Color(0, 0, 0)),
      uFocus: f(0),
      uPunch: f(0),
      uBloom: f(0.5),
      uCon: f(0),
      uLift: f(0),
      uVig: f(0),
      uStreak: f(0),
      uStreakC: col(),
      uImp: f(0),
      uImpT: f(0.42),
      uImpA: col(),
      uImpB: col(),
      uInk: col(),
      uTint: col(),
      uMid: f(new THREE.Vector2()),
    });
    this.u = this.fin.uniforms;
    if (D.crisp) this.fin.defines = { CRISP: D.crisp.toFixed(2) };
    this.smooth = m(smoothF, { tA: f(this.last.texture), uPx: f(new THREE.Vector2()) });
    this.shadows = new Shadows(this.scene);
    this.sun = this.shadows.sun;
    this.scene.add(this.sun, this.sun.target);
    this.dome = new Sky();
    this.env = { texture: null, dispose() {} }; // older code asks for it; painted things don't mirror a photograph
    this.rich = 0;
    this.inks = new Map();
    this.grades = [];
    this.at = new THREE.Vector3();
    addEventListener('resize', () => (this.stale = true));
    this.size();
  }
  /** somebody stands close, to be looked at: every pixel this screen has, until sharpen(false). Slow computers get less, but never under
   *  one for one (two on a phone) */
  sharpen(on) {
    if (on === !!this.full) return;
    if (on) this.wasScale = this.scale;
    this.scale = on ? 1 : this.wasScale;
    this.full = on;
    this.adapt = 0;
    this.stale = true;
  }
  size() {
    const w = innerWidth || 1280,
      h = innerHeight || 720,
      [draw, fill] = this.sharpness?.step || [D.dpr, D.out],
      d = Math.min(devicePixelRatio || 1, this.full ? Math.max(D.close, draw) : draw) * this.scale,
      k = D.light ? 1 : this.full ? (d > 1.4 ? 1 : 1.5) : T.grade.sharp * (d > 1.4 ? 0.8 : 1);
    /* a phone: the last pass fills more of the screen's own pixels than the scene is drawn with, and sharpens on the way. It stays
       that size when the scene shrinks on a slow one */
    const o = D.out ? Math.max(d, Math.min(devicePixelRatio || 1, this.full ? Math.max(D.close, fill) : fill)) : d,
      sw = Math.max(2, Math.round(w * d * k)),
      sh = Math.max(2, Math.round(h * d * k));
    this.r.setPixelRatio(1);
    this.W = Math.max(2, Math.round(w * o));
    this.H = Math.max(2, Math.round(h * o));
    this.r.setSize(this.W, this.H, false);
    this.sharp = T.grade.sharp;
    this.stale = false;
    this.rt.setSize(sw, sh);
    this.last.setSize(D.smooth ? this.W : 1, D.smooth ? this.H : 1);
    this.smooth.uniforms.uPx.value.set(1 / this.W, 1 / this.H);
    /* the glow is as wide as it was: an eighth of what the scene is drawn with */
    const g = D.out ? d / o : 1;
    this.b1.setSize(Math.round(this.W * g) >> 3 || 1, Math.round(this.H * g) >> 3 || 1);
    this.b2.setSize(this.b1.width, this.b1.height);
    this.u.uRes.value.set(D.out ? sw : this.W, D.out ? sh : this.H); // how far the last pass looks is counted in these
    this.asp = w / h;
    this.u.uAsp.value = this.asp;
  }
  /** Sky, sun, light and haze of a place, from plain JSON (see paint/sky.js). sun: only for the old places, a direction */
  setSky(json, sun) {
    const d = this.dome.set(json, sun);
    this.scene.background = null;
    this.scene.environment = null;
    if (!this.dome.mesh.parent) this.scene.add(this.dome.mesh);
    this.rich = d.rich ?? 0;
    this.u.uBase.value = d.expo || this.u.uExpo.value;
    this.skyExpo = json === 'winter' ? d.expo : 0;
    this.shadows.reach(d.reach); // `reach` in a sky: metres of shadow round the player, 60 if it says nothing
    this.shadows.attach(); // before anything is compiled: materials are built for the number of lights they meet
    this.sharpness?.again(); // another place is another amount of work
    this.cubeAt = null;
    G.sunCol.value.setRGB(1.3, 1.22, 1.06);
    refresh(G.time.value, G.sun.value);
    return d;
  }
  /** How bright a place is. A place made from photographs also brings numbers for developing its picture like the phone did (white, punch, sat,
   *  ambient, snowlight). They belong to the older, realistic picture: here the sky decides, and a snowy place gets the winter one */
  look({ expo }) {
    this.u.uExpo.value = this.skyExpo || expo || 1.75;
  }
  /** A look for a moment: { sat, contrast, lift, exposure, bloom, tint, vignette 0..1, streaks 0..1, streakColor, impact 0..1,
   *  impactColors: [dark, light], impactAt 0..1, center: [x, y] -1..1, in: seconds, hold: seconds, out: seconds }.
   *  It comes in, holds and fades by itself. Returns { stop() }. Several can run at once */
  setGrade(o = {}) {
    const g = { in: 0.06, hold: 0.25, out: 0.4, ...o, t: 0, stop: () => (g.t = Math.max(g.t, g.in + g.hold)) };
    this.grades.push(g);
    if (this.grades.length > 12) this.grades.shift();
    return g;
  }
  grade(dt) {
    const u = this.u,
      q = T.grade,
      n = {
        sat: q.sat,
        contrast: q.contrast,
        lift: q.lift - this.rich,
        exposure: 1,
        bloom: q.bloom,
        vignette: q.vignette,
        streaks: 0,
        impact: 0,
      };
    let tint = 0;
    u.uTint.value.set(1, 1, 1);
    for (let i = this.grades.length - 1; i >= 0; i--) {
      const g = this.grades[i];
      g.t += dt;
      const k = g.t < g.in ? g.t / Math.max(g.in, 1e-3) : 1 - (g.t - g.in - g.hold) / Math.max(g.out, 1e-3),
        a = Math.min(1, k) * Math.min(1, k) * (3 - 2 * Math.min(1, k));
      if (k <= 0) {
        this.grades.splice(i, 1);
        continue;
      }
      if (g.sat !== undefined) n.sat *= 1 + (g.sat - 1) * a;
      if (g.exposure !== undefined) n.exposure *= 1 + (g.exposure - 1) * a;
      if (g.bloom !== undefined) n.bloom *= 1 + (g.bloom - 1) * a;
      for (const f of ['contrast', 'lift']) if (g[f] !== undefined) n[f] += g[f] * a;
      for (const f of ['vignette', 'streaks', 'impact']) if (g[f]) n[f] = Math.max(n[f], g[f] * a);
      if (g.tint) {
        tint = Math.max(tint, a);
        V3.set(...hex(g.tint));
        u.uTint.value.lerp(V3, a);
      }
      if (g.streaks) u.uStreakC.value.set(...srgb(g.streakColor || REST.streakColor));
      if (g.impact) {
        const c = g.impactColors || REST.impactColors;
        u.uImpA.value.set(...srgb(c[0]));
        u.uImpB.value.set(...srgb(c[1]));
        u.uImpT.value = g.impactAt ?? REST.impactAt;
      }
      if (g.streaks || g.impact) u.uMid.value.set(...(g.center || REST.center));
    }
    u.uCon.value = n.contrast;
    u.uLift.value = n.lift;
    u.uVig.value = n.vignette;
    u.uStreak.value = n.streaks;
    u.uImp.value = n.impact;
    u.uBloom.value = n.bloom;
    u.uTint.value.multiplyScalar(n.exposure);
    this.satWas = u.uSat.value;
    u.uSat.value *= n.sat;
    const key = [q.contrast, q.sat, q.ink, q.lift - this.rich].join();
    if (key !== this.inkKey) {
      this.inkKey = key;
      u.uInk.value.set(...srgb(q.ink));
      for (const [h, c] of this.inks) this.mix(h, c);
    }
  }
  /** What to draw in the scene so that it is seen as this colour (#rrggbb): the last touch of paint/post.js, backwards, without
   *  looks from setGrade(). The very brightest come out a little softer. Shared, and kept right when the place changes: don't change it */
  ink(h) {
    let c = this.inks.get(h);
    if (!c) this.inks.set(h, this.mix(h, (c = new THREE.Color())));
    return c;
  }
  mix(h, c) {
    const q = T.grade,
      rich = this.rich - q.lift,
      dark = srgb(q.ink),
      tone = (v) => {
        v += (v * v * (3 - 2 * v) - v) * q.contrast;
        return v + (v * Math.sqrt(v) - v) * rich;
      };
    let p = srgb(h).map((v, i) => {
      const to = (v - dark[i]) / (1 - dark[i]);
      let lo = 0,
        hi = 1;
      for (let n = 0; n < 24; n++) tone((lo + hi) / 2) < to ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
      return (lo + hi) / 2;
    });
    const l = p[0] * 0.3 + p[1] * 0.55 + p[2] * 0.15;
    p = p.map((v) => Math.min(1, Math.max(0, l + (v - l) / Math.max(q.sat, 0.1))));
    p = p.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    const m = Math.max(...p),
      up = m > 0.92 ? Math.min(1.3, 0.92 - Math.log(Math.max(1e-3, 1 - (m - 0.92) / 0.08)) / 2.2) / m : 1;
    return c.setRGB(...p.map((v) => v * up));
  }
  /** the other way round: the direction in the world of a point on the screen (0..1), fisheye and all */
  through(x, y, out = new THREE.Vector3()) {
    const f = this.u.uFish.value,
      m = Math.hypot(this.asp, 1);
    let a = ((x * 2 - 1) * this.asp) / m,
      b = (1 - y * 2) / m;
    if (f > 0.01) {
      const r = Math.hypot(a, b) || 1e-5,
        s = Math.tan(r * f) / Math.tan(f) / r;
      a *= s;
      b *= s;
    }
    this.cam.updateMatrixWorld();
    out.set((a * m) / this.asp, b * m, 0.5).unproject(this.cam);
    return out.sub(new THREE.Vector3().setFromMatrixPosition(this.cam.matrixWorld)).normalize();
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
  /** older code: photograph the street to light people with. Painted people take their light from the sky and the lamps */
  captureEnv() {
    this.cubeAt = null;
  }
  setLens(fov, fish) {
    this.lens.fov = fov;
    this.lens.fish = fish;
  }
  /** what the ball mirrors. The street stands still, so one picture is enough until you have gone somewhere else */
  mirror(ball) {
    const { r } = this;
    if (!this.cubeAt || (this.cubeFace > 5 && this.cubeAt.distanceTo(ball.position) > D.mirror)) {
      this.cubeFace = this.cubeAt ? 0 : -1;
      (this.cubeAt ||= new THREE.Vector3()).copy(ball.position);
      this.cubeCam.position.copy(ball.position);
      this.cubeCam.updateMatrixWorld(true);
      this.cubeCam.coordinateSystem = r.coordinateSystem;
    }
    if (this.cubeFace > 5) return;
    const vis = ball.visible,
      sky = this.dome.mesh.position.clone();
    ball.visible = false;
    if (this.cubeFace < 0) {
      this.cubeCam.update(r, this.scene);
      this.cubeFace = 6;
    } else {
      const k = this.cubeFace++,
        gm = this.cube.texture.generateMipmaps;
      this.cube.texture.generateMipmaps = k === 5;
      r.setRenderTarget(this.cube, k);
      r.render(this.scene, this.cubeCam.children[k]);
      this.cube.texture.generateMipmaps = gm;
    }
    this.dome.mesh.position.copy(sky);
    ball.visible = vis;
  }
  render(dt, ball) {
    const { r, u, cam } = this,
      f = Math.max(this.lens.fish, 0.0101);
    // a new size wipes the canvas, so it only ever happens here, just before drawing: done after, it shows one black frame
    if (this.stale || this.sharp !== T.grade.sharp) this.size();
    r.info.reset();
    // the scene is drawn wide and flat, then bent; fov is what you see top to bottom through the middle
    const m = Math.hypot(this.asp, 1),
      half = Math.tan((this.lens.fov * Math.PI) / 360),
      grow = 1 / ((Math.tan(f / m) / Math.tan(f)) * m);
    cam.fov = (Math.atan(half * (this.lens.fish > 0.01 ? grow : 1)) * 360) / Math.PI;
    cam.fov = Math.min(cam.fov, 135);
    cam.aspect = this.asp;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    u.uFish.value = this.lens.fish;
    L.uPix.value = (2 * half) / (D.out ? this.rt.height : this.H); // a pixel of the scene: thin things are widened to it
    G.time.value += dt;
    refresh(G.time.value, G.sun.value);
    this.grade(dt);
    u.uCam.value.set(1 / cam.near, 1 / cam.near - 1 / cam.far, Math.tan((cam.fov * Math.PI) / 360), T.grade.touch);
    if (D.light && this.look_++ % 90 === 0) lighten(this.scene); // also whoever came in since
    this.shadows.update(this.at.copy(ball ? ball.position : cam.position), cam);
    r.shadowMap.needsUpdate = true;
    r.setRenderTarget(this.rt);
    r.render(this.scene, cam);
    this.shadows.show();
    if (ball && (!this.shadows.full || !(this.cubeFace >= 0))) this.mirror(ball);
    const q = this.quad,
      B = this.blur.uniforms;
    q.material = this.blur;
    B.tA.value = this.rt.texture;
    B.uD.value.set(1.6 / this.b1.width, 0);
    B.uT.value = 1.02;
    r.setRenderTarget(this.b2);
    r.render(this.fsScene, this.fsCam);
    B.tA.value = this.b2.texture;
    B.uD.value.set(0, 1.6 / this.b1.height);
    B.uT.value = 0;
    r.setRenderTarget(this.b1);
    r.render(this.fsScene, this.fsCam);
    q.material = this.fin;
    r.setRenderTarget(D.smooth ? this.last : null);
    r.render(this.fsScene, this.fsCam);
    if (D.smooth) {
      q.material = this.smooth;
      r.setRenderTarget(null);
      r.render(this.fsScene, this.fsCam);
    }
    u.uSat.value = this.satWas;
    if (this.sharpness) {
      if (dt > 0 && dt < 0.2 && !this.full && !this.held && document.visibilityState === 'visible')
        this.stale = this.sharpness.tick(dt) || this.stale;
    } else if (dt > 0 && dt < 0.2 && document.visibilityState === 'visible') {
      this.fps += (1 / dt - this.fps) * 0.04;
      this.adapt = (this.adapt || 0) + dt;
      if (this.adapt > 2.5) {
        this.adapt = 0;
        // never blockier than three quarters of the screen
        const least = this.full ? Math.min(1, D.close / (devicePixelRatio || 1)) : D.least;
        if (this.fps < 42 && this.scale > least) {
          this.scale = Math.max(least, this.scale * 0.85);
          this.stale = true;
        } else if (this.fps > 58 && this.scale < 1 && !this.settled) {
          this.scale = Math.min(1, this.scale * 1.08);
          this.stale = true;
          this.settled = this.fps < 59;
        }
      }
    }
  }
}
/* every photograph only lends its average colour, and those are written down: the pictures (13 MB of them) are never fetched */
export async function loadTextures() {
  const r = await fetch('data/colours.json');
  if (!r.ok) throw new Error('could not load colours');
  writtenDown(await r.json());
}
export const loadImage = (url) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error('could not load ' + url));
    i.src = url;
  });
const texCache = new Map(),
  DOT = document.createElement('canvas');
DOT.width = DOT.height = 1;
let maxAni = 8;
export function tex(url, srgb = false) {
  if (texCache.has(url)) return texCache.get(url);
  const t = new THREE.Texture();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = maxAni;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  // every file is a photograph, and photographs only lend their average colour. The pictures themselves never reach the graphics card
  const flat = srgb && photo(t, url);
  const dot = () => {
    t.image = DOT;
    t.needsUpdate = true;
  };
  if (srgb && !flat) dot();
  t.ready = !flat
    ? Promise.resolve()
    : loadImage(url).then((i) => {
        flat(i);
        dot();
      });
  texCache.set(url, t);
  return t;
}
/** a picture that is missing leaves its thing grey; it never stops the game */
export const texturesReady = () => Promise.allSettled([...texCache.values()].map((t) => t.ready));

/** what the old streets are made of, in paint: [kind, more] */
const STREET = {
  metal: ['metal', { metal: 0.35, gloss: 0.5 }],
  chrome: ['metal', { metal: 0.95 }],
  chain: ['metal', { metal: 0.2, gloss: 0 }],
  glass: ['prop', { gloss: 0.9, drift: 0.5, stroke: 2.2 }],
  leaf: ['leaf', {}],
  glow: ['prop', {}],
  plastic: ['prop', { gloss: 0.5 }],
  paint: ['wall', { gloss: 0.15, stroke: 2.4 }],
  matte: ['wall', {}],
  linen: ['wall', { gloss: 0 }],
  snow: ['ground', { gloss: 0 }],
  vault: ['wall', { drift: 0 }],
  wet: ['ground', { wet: true }],
  marble: ['ground', { gloss: 0.4 }],
  wood: ['prop', { gloss: 0, drift: 0.5 }],
  snow: ['snow', {}],
  linen: ['prop', { gloss: 0 }],
  banner: ['prop', { gloss: 0 }],
};
const GROUND = /asphalt|floor|pave|cobble|slabs|cotto|conc$|marble|wet/;
/** small painted things: signs, flags. The second number of uv says how freely a corner moves in the wind (0 = nailed down). A few
 *  centimetres at most, so the still shape that balls bounce off stays true */
function sway(s) {
  s.vertexShader = s.vertexShader
    .replace(
      '#include <common>',
      '#include <common>\nuniform vec4 uWind; vec2 swayAt(){ float a=uWind.y*2.3+position.y*3.2-position.x*5.5, b=uWind.y*3.7+position.x*9.; return vec2(sin(a)*.7+sin(b)*.3, cos(a))*uv.y*uWind.z; }',
    )
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal.x += swayAt().y*.55;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += vec3(.35,0.,1.)*(swayAt().x*.045);');
}
/** where pictures called own:<name> come from: the folder of the place that is being loaded */
let ownDir = 'local/';
/** One material of an old street: its photograph becomes a flat colour, its baked light says where it is closed in or lit by lamps */
export function streetMat(name, lm, lmRange, thin) {
  if (name === 'neon') {
    const m = new THREE.MeshBasicMaterial({ vertexColors: true });
    m.color.setScalar(1.5);
    return m;
  }
  if (OWN[name.slice(4)] && name.startsWith('own:')) return ownMat(name.slice(4), lm, lmRange, thin);
  const ph = name.startsWith('ph:'),
    own = name.startsWith('own:'),
    base = ph ? name.slice(3).split('/')[1] : name,
    [kind, more] = STREET[name] || [ph ? 'prop' : GROUND.test(name) ? 'ground' : 'wall', ph ? { gloss: 0.1 } : {}],
    o = { vertexColors: true };
  if (ph) o.map = tex(`data/ph/${base}_c.jpg`, true);
  else if (own) o.map = tex(`${ownDir}tex/${name.slice(4)}_c.jpg`, true);
  else if (!STREET[name] || /wood|wet|marble/.test(name))
    o.map = tex(`data/tex/${{ marble: 'plaster', wet: 'asphalt', wet2: 'asphalt' }[name] || name}_c.jpg`, true);
  o.map?.ready?.catch(() => console.warn('no picture for ' + name));
  if (name === 'leaf' || name === 'linen' || name === 'banner') o.side = THREE.DoubleSide;
  if (name === 'chain') {
    o.alphaTest = 0.4;
    o.side = THREE.DoubleSide;
  }
  const m = new THREE.MeshLambertMaterial(o);
  m.userData = { kind, brush: 1, ...more };
  if (thin) m.userData.thin = m.transparent = true;
  if (name === 'glow') m.emissive.set(0xffd58a);
  if (name === 'banner') m.onBeforeCompile = sway;
  if (lm) {
    m.lightMap = lm;
    lm.channel = 1;
    m.lightMapIntensity = lmRange;
  }
  return m;
}
/** What a place brought its own photograph for (own:<name>): a flat colour, and lines where they say what it is. The photographs stay unused */
function ownMat(name, lm, lmRange, thin) {
  const [color, lines] = OWN[name] || ['#c9c0c4'],
    m = new THREE.MeshLambertMaterial({ vertexColors: true, map: drawn(lines), color });
  m.userData = { kind: 'wall', brush: 1, drift: name === 'stucco' ? 0 : 0.5, stucco: name === 'stucco' };
  if (thin) m.userData.thin = m.transparent = true;
  if (lm) {
    m.lightMap = lm;
    lm.channel = 1;
    m.lightMapIntensity = lmRange;
  }
  return m;
}
/** without the faces of one exact colour: the dark cones that stood inside the older firs would show through the new ones */
function without(geo, [r, g, b]) {
  const c = geo.attributes.color.array,
    k = geo.attributes.color.itemSize,
    I = geo.index.array,
    q = [LIN[r], LIN[g], LIN[b]],
    on = (i) => q.every((v, j) => c[i * k + j] === v);
  const keep = [];
  for (let i = 0; i < I.length; i += 3) if (!on(I[i])) keep.push(I[i], I[i + 1], I[i + 2]);
  geo.setIndex(keep);
  return geo;
}
/** pale plaster with dirt baked into its corners (the birches of the snow house): one flat tone */
function flat(geo) {
  const c = geo.attributes.color;
  for (let i = 0; i < c.count; i++) if (Math.min(c.getX(i), c.getY(i), c.getZ(i)) > 0.4) c.setXYZ(i, 0.86, 0.81, 0.76);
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
  const d = await get(`${filesOf(id)}${file}.json`, 0.3);
  /* where hands can hold on. A place without the file has no holds, and is otherwise the same */
  d.holds = await get(`${filesOf(id)}holds_${id}.json`, 0.3).catch(() => null);
  const g = new THREE.Group();
  const lm = d.lm ? new THREE.Texture(await loadImage(`${filesOf(id)}lm_${file}.jpg`)) : null;
  if (lm) {
    lm.colorSpace = THREE.SRGBColorSpace;
    lm.flipY = true;
    lm.anisotropy = 4;
    lm.needsUpdate = true;
  }
  onProgress(0.5);
  R.setSky(d.look || PLACE_SKY[d.name] || (d.mesh.snow ? 'winter' : 'gold'), d.sun);
  clearTracks();
  onProgress(0.65);
  for (const [k, m] of Object.entries(d.mesh)) {
    const far = k.startsWith('far:'),
      name = far ? k.slice(4) : k,
      geo = name === 'matte' && d.cards ? without(decodeGeo(m), [34, 48, 29]) : decodeGeo(m),
      light = far || !m.uv1 ? null : lm,
      fine = /^(ph:|neon|glow|leaf|chain|glass|snow|banner)/.test(name) ? null : slim(geo);
    if (d.cards && name === 'plaster') flat(geo);
    const bush = name === 'leaf' && gather(geo);
    if (bush) g.add(bush);
    if (fine) {
      const w = new THREE.Mesh(fine, streetMat(name, light, d.lm, true));
      w.name = k + ' lines';
      w.matrixAutoUpdate = false;
      g.add(w);
    }
    const o = new THREE.Mesh(geo, streetMat(name, light, d.lm));
    if (name === 'neon') o.castShadow = o.receiveShadow = false;
    o.castShadow = !far && name !== 'leaf';
    o.receiveShadow = !far;
    o.name = k;
    o.matrixAutoUpdate = false;
    if (name === 'chain') o.castShadow = false;
    g.add(o);
  }
  if (d.cards) growTwigs(d.cards, g);
  // the packed geometry has been unpacked: a phone needs the memory. Which kinds there were stays (world.js asks about snow)
  if (D.light) for (const k of Object.keys(d.mesh)) d.mesh[k] = true;
  R.scene.add(g);
  d.group = g;
  return d;
}
