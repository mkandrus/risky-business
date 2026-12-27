// The ball machine itself. It has a face: the crank is its nose and the flap is its mouth, so it can hold its breath, squint,
// and be more surprised than you are. Built by code to the size of the old one, because the world still bounces off that.
//
//   const c = new Cabinet(disp, paint)       disp: where it stands. Front is +z. Metres
//   c.frame(dt, cam)                         every frame. Cheap when nothing happens: 8 draws
//   c.mood('sleepy' | 'awake' | 'strain' | 'hold' | 'wow' | 'star' | 'happy')
//   c.leak(color, k)                         light through the cracks
//   c.jolt(k) c.stir(k)                      a kick; shake the balls in the globe
//   c.crank (radians)  c.mouth (0 shut .. 1 open)  c.lamps (0..3 coins in)
//   c.card(odds, luck)                       redraw the card with the real chances
import { THREE, G } from '../render.js';
import { paint } from '../paint.js';
import { rng, damp, TAU, hex01 } from '../util.js';
import { NOISE } from '../balls/looks.js';
import { noise, rolled } from '../balls/look.js';
import { INK, INKF } from '../balls/ink.js';
import { RARITIES } from '../balls/catalogue.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lin = (h) => new THREE.Color().setStyle(h, THREE.SRGBColorSpace);
/** many simple shapes, one draw */
export function merge(list) {
  const p = [],
    n = [],
    c = [];
  for (const [g0, color, m] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0,
      q = lin(color),
      M = m || new THREE.Matrix4(),
      N = new THREE.Matrix3().getNormalMatrix(M),
      a = V();
    for (let i = 0; i < g.attributes.position.count; i++) {
      a.fromBufferAttribute(g.attributes.position, i).applyMatrix4(M);
      p.push(a.x, a.y, a.z);
      a.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(N).normalize();
      n.push(a.x, a.y, a.z);
      c.push(q.r, q.g, q.b);
    }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  o.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return o;
}
export const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(
    V(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    s.isVector3 ? s : V(s, s, s),
  );
/** a box with soft corners */
export function rbox(w, h, d, r) {
  const g = new THREE.BoxGeometry(w, h, d, 6, 6, 6),
    p = g.attributes.position,
    nn = g.attributes.normal,
    a = V(),
    q = V();
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i);
    // spread the inner rows out to the corners, where the bending is
    for (const [k, s] of [
      ['x', w],
      ['y', h],
      ['z', d],
    ]) {
      const u = (a[k] / s) * 2,
        t = Math.abs(u),
        flat = s / 2 - r; // the middle rows stay on the flat part, the outer two do the bending
      a[k] = Math.sign(u) * (t < 0.34 ? t * 3 * flat : flat + (t - 1 / 3) * 1.5 * r);
    }
    q.set(
      Math.max(-w / 2 + r, Math.min(w / 2 - r, a.x)),
      Math.max(-h / 2 + r, Math.min(h / 2 - r, a.y)),
      Math.max(-d / 2 + r, Math.min(d / 2 - r, a.z)),
    );
    a.sub(q);
    if (a.lengthSq() < 1e-12) a.fromBufferAttribute(nn, i);
    a.normalize();
    nn.setXYZ(i, a.x, a.y, a.z);
    a.multiplyScalar(r).add(q);
    p.setXYZ(i, a.x, a.y, a.z);
  }
  return g;
}
const lathe = (pts, n = 56) => {
  // a smooth line through the points: the brim is seen edge-on, and there every corner shows
  const line = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(pts.length * 5);
  for (const q of line) q.x = Math.max(0, q.x);
  const g = new THREE.LatheGeometry(line, n);
  g.computeVertexNormals();
  return g;
};
const cyl = (r, h, n = 24) => new THREE.CylinderGeometry(r, r, h, n);
const C = {
  red: '#f2452c',
  dark: '#b8283f',
  cream: '#fff1d6',
  butter: '#ffc94d',
  navy: '#2a2766',
  cobalt: '#3f4bd1',
  plum: '#4a2747',
};
/** flat paint that needs no lamps: for the face, the seams and the glass */
export const flat = (frag, uniforms = {}, o = {}) =>
  new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader:
      o.vertex ||
      `out vec2 vP; out vec3 vN,vW,vL; void main(){ vP=uv*2.-1.; vL=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:
      rolled(`${frag.startsWith('#define') ? frag.slice(0, frag.indexOf('\n') + 1) : ''}in vec2 vP; in vec3 vN,vW,vL; out vec4 o; uniform vec3 uKey,uSun; uniform float uT; ${NOISE}
${INKF}vec3 li(vec3 c){ return ink(c); }
float ell(vec2 p,vec2 r){ float k=length(p/r),g=length(p/(r*r)); return k*(k-1.)/max(g,1e-4); }
float aa(float d){ float w=fwidth(d)*.8+1e-5; return smoothstep(w,-w,d); }
${frag.replace(/^#define.*\n/, '')}`),
    uniforms: {
      uZ: { value: 0 },
      uKey: KEY,
      uInk: INK,
      uSun: G.sun,
      uT: { value: 0 },
      uN: { value: noise() },
      ...uniforms,
    },
    transparent: !!o.transparent,
    depthWrite: o.depthWrite ?? !o.transparent,
    depthTest: o.depthTest ?? true,
    side: o.side ?? THREE.FrontSide,
  });
/** the light of the place, as one gentle tint. Same sum as the balls use */
export const KEY = { value: new THREE.Color(1, 1, 1) };
export function keyLight() {
  const s = G.sunCol.value,
    l = s.r * 0.3 + s.g * 0.59 + s.b * 0.11,
    m = Math.max(s.r, s.g, s.b, 1e-3),
    k = 0.62 + 0.38 * Math.min(1, l / 1.25);
  KEY.value.setRGB(k * (0.65 + (0.35 * s.r) / m), k * (0.65 + (0.35 * s.g) / m), k * (0.65 + (0.35 * s.b) / m));
}
const NB = 46,
  RG = 0.196,
  RB = 0.0345,
  GY = 1.172;
const MOODS = {
  //        lid  pupil  eyes (1 stars, 2 hearts)  brow  blush  puffed cheeks
  sleepy: [0.62, 0.8, 0, 0, 0.5, 0],
  awake: [0, 1, 0, 0, 0.6, 0],
  strain: [0.42, 0.62, 0, 1, 1, 0.7],
  hold: [-0.05, 0.4, 0, 0.5, 1, 1.25],
  happy: [1.4, 1, 0, -0.3, 1, 0.15],
  // one for each rarity. You learn to read them before the capsule tells you
  smug: [0.3, 1.05, 0, -0.25, 0.8, 0.25],
  oh: [-0.15, 1.3, 0, -0.5, 1, 0],
  wow: [-0.2, 0.4, 0, -0.9, 0.6, 0],
  heart: [-0.15, 1, 2, -0.7, 1, 0.35],
  star: [-0.15, 1, 1, -0.6, 1, 0],
};
export const TELL = ['smug', 'oh', 'wow', 'heart', 'star'];
export class Cabinet {
  constructor(disp) {
    this.disp = disp;
    disp.traverse((o) => o !== disp && o.isMesh && (o.visible = false));
    const g = (this.g = new THREE.Group());
    disp.add(g);
    this.t = Math.random() * 9;
    this.sq = this.sqv = this.lean = this.leanV = 0;
    this.crank = this.mouth = 0;
    this.lamps = 0;
    this.stirK = 0;
    this.tuck = false;
    this.leakK = 0;
    this.leakC = new THREE.Color(1, 0.95, 0.84);
    this.m = [...MOODS.sleepy];
    this.to = MOODS.sleepy;
    const add = (geo, mat, parent = g) => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true; // it takes no shadows: thin stripes of its own shade crawled over the brim
      parent.add(m);
      return m;
    };
    const body = paint({ vertexColors: true, gloss: 0 });
    // on its own stage it is as flat as everything there. The light comes from beside whoever is looking
    this.skins = [
      body,
      flat(
        `in vec3 vC; void main(){ vec3 V=normalize(cameraPosition-vW),r=normalize(cross(vec3(0.,1.,0.),V)); float n=dot(normalize(vN),normalize(V+vec3(0.,.75,0.)-r*.55)); vec3 c=vC; c=mix(c*vec3(.84,.60,.72)+vec3(.02,.0,.07),c,aa(.36-n)); o=vec4(li(c),1.); }`,
        {},
        {
          vertex: `in vec3 color; out vec2 vP; out vec3 vN,vW,vL,vC; void main(){ vC=pow(color,vec3(1./2.2)); vP=uv; vL=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        },
      ),
    ];
    this.staged = false;
    // ---- foot, pole, body, collar, hat
    const parts = [
      [
        lathe([
          [0, 0],
          [0.185, 0],
          [0.192, 0.022],
          [0.17, 0.045],
          [0.085, 0.075],
          [0.05, 0.12],
          [0.042, 0.16],
        ]),
        C.navy,
      ],
      [
        lathe([
          [0.043, 0.15],
          [0.041, 0.47],
          [0.055, 0.52],
          [0.12, 0.556],
          [0.13, 0.572],
          [0, 0.572],
        ]),
        C.navy,
      ],
      [rbox(0.336, 0.335, 0.336, 0.05), C.red, at(0, 0.735, 0)],
      [
        lathe([
          [0.13, 0.89],
          [0.168, 0.905],
          [0.205, 0.932],
          [0.216, 0.955],
          [0.212, 0.975],
          [0.17, 0.985],
          [0, 0.985],
        ]),
        C.butter,
      ],
      [
        lathe([
          [0, 1.365],
          [0.152, 1.365],
          [0.164, 1.378],
          [0.163, 1.398],
          [0.15, 1.408],
        ]),
        C.butter,
      ],
      [
        lathe([
          [0.15, 1.404],
          [0.128, 1.434],
          [0.08, 1.455],
          [0.03, 1.462],
          [0, 1.463],
        ]),
        C.red,
      ],
      [new THREE.SphereGeometry(0.03, 16, 12), C.butter, at(0, 1.48, 0)],
      // the coin slot, on its forehead's right
      [rbox(0.05, 0.062, 0.014, 0.006, 3), C.butter, at(0.118, 0.862, 0.168)],
      [rbox(0.007, 0.036, 0.006, 0.002, 2), C.plum, at(0.118, 0.866, 0.176)],
      // lips
      [new THREE.TorusGeometry(0.044, 0.0105, 10, 28), C.cream, at(0, 0.625, 0.168, 0, 0, 0, V(1.12, 0.8, 1))],
      // plate behind the nose
      [cyl(0.063, 0.012, 32), C.cream, at(0, 0.755, 0.17, Math.PI / 2)],
    ];
    // painted bands round the pole
    for (let i = 0; i < 4; i++) parts.push([cyl(0.0445, 0.026), i % 2 ? C.cream : C.red, at(0, 0.21 + i * 0.066, 0)]);
    // screws on the shoulders
    for (const x of [-1, 1])
      for (const y of [0.612, 0.862])
        if (y < 0.8)
          parts.push([
            new THREE.SphereGeometry(0.0085, 10, 8),
            C.butter,
            at(x * 0.138, y, 0.164, 0, 0, 0, V(1, 1, 0.5)),
          ]);
    this.body = add(merge(parts), body);
    // the rivet by its left eye. It has had enough
    this.rivet = add(
      merge([[new THREE.SphereGeometry(0.0095, 12, 8), C.butter, at(0, 0, 0, 0, 0, 0, V(1, 1, 0.5))]]),
      body,
    );
    this.rivet.position.set(-0.138, 0.862, 0.164);
    this.wink = this.up = this.side = 0;
    // ---- the nose turns
    this.nose = new THREE.Group();
    this.nose.position.set(0, 0.755, 0.18);
    g.add(this.nose);
    add(
      merge([
        [cyl(0.05, 0.02, 28), C.butter, at(0, 0, 0.004, Math.PI / 2)],
        [rbox(0.118, 0.03, 0.026, 0.0125), C.red, at(0, 0, 0.026)],
        [new THREE.SphereGeometry(0.0185, 14, 10), C.cream, at(0.052, 0, 0.044)],
        [new THREE.SphereGeometry(0.012, 12, 8), C.butter, at(0, 0, 0.04)],
      ]),
      body,
      this.nose,
    );
    // ---- the mouth: dark inside, and a flap that swings up into it
    const hole = add(
      new THREE.PlaneGeometry(0.1, 0.075),
      flat(
        `uniform vec3 uGlow; uniform float uK; void main(){ float d=ell(vP,vec2(.98,.94)); if(d>0.) discard; vec3 c=mix(vec3(.17,.09,.25),vec3(.35,.12,.30),step(vP.y,-.25+.12*sin(vP.x*3.))); c=mix(c,uGlow,uK*smoothstep(-.9,.5,-vP.y+.2)); o=vec4(li(c)*uKey,1.); }`,
        { uGlow: { value: new THREE.Color(1, 1, 1) }, uK: { value: 0 } },
      ),
    );
    hole.position.set(0, 0.625, 0.1695);
    hole.castShadow = false;
    this.hole = hole;
    this.flap = new THREE.Group();
    this.flap.position.set(0, 0.658, 0.173);
    g.add(this.flap);
    add(merge([[rbox(0.088, 0.062, 0.006, 0.003, 4), C.cream, at(0, -0.032, 0)]]), body, this.flap);
    // ---- cheeks, for holding its breath
    this.cheeks = add(
      merge(
        [-1, 1].map((x) => [
          new THREE.SphereGeometry(0.05, 24, 16),
          '#ff5b40',
          at(x * 0.106, 0, 0, 0, 0, 0, V(1.08, 0.92, 1)),
        ]),
      ),
      body,
    );
    this.cheeks.position.set(0, 0.688, 0.158);
    // ---- eyes
    this.face = add(
      new THREE.PlaneGeometry(0.2, 0.1),
      flat(
        `uniform vec4 uM; uniform vec2 uLook; uniform float uCheek,uWink;
float heart(vec2 p,float r){ p/=r; p.y+=.12; return (length(vec2(p.x,p.y*1.12-.62*sqrt(abs(p.x)+.004)))-.78)*r*.7; }
float star(vec2 p,float r){ float a=atan(p.x,p.y),n=.62831853; a=mod(a+n,2.*n)-n; p=length(p)*vec2(cos(a),abs(sin(a))); vec2 e=vec2(cos(n),sin(n))*r*.48-vec2(r,0.); vec2 q=p-vec2(r,0.); return (q.x*e.y-q.y*e.x)/length(e)*-1.; }
void main(){ vec2 p=vP*vec2(1.,.5); float sx=sign(p.x); vec2 e=vec2(abs(p.x)-.40,p.y-.06); vec3 c=vec3(0.); float a=0.;
 vec2 ch=vec2(abs(p.x)-.76,p.y+.30); float k=aa(ell(ch,vec2(.15,.085))); c=mix(c,vec3(1.,.62,.52),k); a=max(a,k*uCheek);
 float w=ell(e,vec2(.255,.34)); float lx=max(uM.x,uWink*step(0.,sx)*1.08); float lid=.36-lx*.66;
 if(uM.x>1.){ float y=e.y-.02+e.x*e.x*3.4-.10; k=aa(max(abs(y)-.045,abs(e.x)-.21)); c=mix(c,vec3(.16,.10,.30),k); a=max(a,k); }
 else { k=aa(w-.028); c=mix(c,vec3(.52,.10,.24),k); a=max(a,k); k=aa(w); c=mix(c,vec3(1.,.97,.90),k);
  c=mix(c,vec3(.80,.74,.93),k*step(e.y,-.12-.4*e.x*sx)); vec2 q=e-vec2(uLook.x*sx*.09,uLook.y*.10); float pu=ell(q,vec2(.135,.185)*uM.y);
  float pk=aa(max(pu,w)); c=mix(c,vec3(.15,.09,.32),pk*(1.-min(uM.z,1.))); c=mix(c,vec3(1.),aa(length(q-vec2(-.045*sx,.075)*uM.y)-.045*uM.y)*(1.-min(uM.z,1.))); float zs=step(.5,uM.z)*step(uM.z,1.5),zh=step(1.5,uM.z);
  float s=star(e,.27+.02*sin(uT*9.)); c=mix(c,vec3(1.,.72,.12),aa(s)*zs); c=mix(c,vec3(1.,.93,.55),aa(s+.07)*zs); s=heart(e,.235+.03*abs(sin(uT*7.))); c=mix(c,vec3(.93,.13,.36),aa(s)*zh); c=mix(c,vec3(1.,.80,.86),aa(length(e-vec2(-.075,.075))-.034)*zh);
  float ly=e.y-lid+e.x*sx*uM.w*-.55; float lk=aa(max(w-.01,-ly)); c=mix(c,vec3(.80,.17,.22),lk); lk=aa(max(w-.01,abs(ly)-.020)); c=mix(c,vec3(.42,.07,.24),lk*step(-.1,lx)); }
 float by=e.y-.43-.05*uM.w*-1.+e.x*sx*-uM.w*.35+e.x*e.x*1.2; k=aa(max(abs(by)-.034,abs(e.x)-.17))*step(.05,abs(uM.w)); c=mix(c,vec3(.42,.07,.24),k); a=max(a,k);
 if(a<.02) discard; o=vec4(li(c)*uKey,a); }`,
        {
          uM: { value: new THREE.Vector4() },
          uLook: { value: new THREE.Vector2() },
          uCheek: { value: 0.6 },
          uWink: { value: 0 },
        },
        { transparent: true },
      ),
    );
    this.face.position.set(0, 0.845, 0.1695);
    this.face.castShadow = this.face.receiveShadow = false;
    // ---- the cracks: thin rings that only show when there is light behind them
    this.seam = add(
      merge([
        [new THREE.TorusGeometry(0.2115, 0.0065, 6, 48), '#ffffff', at(0, 0.984, 0, Math.PI / 2)],
        [new THREE.TorusGeometry(0.163, 0.0065, 6, 40), '#ffffff', at(0, 1.364, 0, Math.PI / 2)],
        [rbox(0.341, 0.009, 0.341, 0.0045, 4), '#ffffff', at(0, 0.688, 0)],
        [rbox(0.341, 0.009, 0.341, 0.0045, 4), '#ffffff', at(0, 0.795, 0)],
        [new THREE.TorusGeometry(0.053, 0.004, 6, 32), '#ffffff', at(0, 0.755, 0.179)],
        [new THREE.TorusGeometry(0.044, 0.004, 6, 28), '#ffffff', at(0, 0.625, 0.176, 0, 0, 0, V(1.42, 1.1, 1))],
        [cyl(0.0455, 0.008), '#ffffff', at(0, 0.5, 0)],
      ]),
      flat(
        `uniform vec3 uC; uniform float uK; void main(){ float n=n2(vec2(atan(vL.z,vL.x)*1.7,vL.y*30.+uT*1.2)); if(n>uK*1.7-.12) discard; o=vec4(li(mix(uC,vec3(1.,.99,.94),.55+.45*step(n,uK*.8)))*(1.4+uK),1.); }`,
        { uC: { value: this.leakC }, uK: { value: 0 } },
      ),
    );
    this.seam.castShadow = this.seam.receiveShadow = false;
    // ---- the balls in the globe really tumble
    const r = rng(25);
    this.bp = new Float32Array(NB * 3);
    this.bv = new Float32Array(NB * 3);
    for (let i = 0; i < NB; i++) {
      const a = r() * TAU,
        q = Math.sqrt(r()) * 0.13;
      this.bp.set([Math.cos(a) * q, -0.1 + r() * 0.2, Math.sin(a) * q], i * 3);
    }
    const ball = new THREE.SphereGeometry(RB, 14, 10),
      pal = [C.red, C.butter, '#8fe3cf', C.cobalt, '#e8447a', C.cream, '#ff7a59', '#b9a5e8', '#8fd0ee', '#1f9c8a'],
      ca = new Float32Array(NB * 3),
      cb = new Float32Array(NB * 4);
    for (let i = 0; i < NB; i++) {
      const a = Math.floor(r() * pal.length),
        b = (a + 1 + Math.floor(r() * (pal.length - 1))) % pal.length;
      ca.set(hex01(pal[a]), i * 3);
      cb.set([...hex01(pal[b]), Math.floor(r() * 5)], i * 4);
    }
    ball.setAttribute('aA', new THREE.InstancedBufferAttribute(ca, 3));
    ball.setAttribute('aB', new THREE.InstancedBufferAttribute(cb, 4));
    this.balls = new THREE.InstancedMesh(
      ball,
      flat(
        `in vec3 vA; in vec4 vB; void main(){ vec3 N=normalize(vN),c=vA; float k=vB.w; float d=k<.5?1.:k<1.5?sin(vL.y*160.+sin(vL.x*70.)):k<2.5?vL.x*40.:k<3.5?.022-length(vL.xy-.012):sin(vL.x*110.)*sin(vL.y*110.)-.3; c=mix(vB.rgb,c,aa(-d)); float n=dot(N,normalize(uSun+vec3(0.,.6,0.))); c=mix(c*vec3(.78,.52,.80)+vec3(.05,.0,.10),c,aa(-n-.02)); vec3 H=normalize(normalize(cameraPosition-vW)+uSun); c=mix(c,vec3(1.,.99,.95),aa(.955-dot(N,H))); o=vec4(li(c)*uKey,1.); }`,
        {},
        {
          vertex: `in vec3 aA; in vec4 aB; out vec2 vP; out vec3 vN,vW,vL,vA; out vec4 vB; void main(){ vA=aA; vB=aB; vP=uv; vL=position; mat4 m=modelMatrix*instanceMatrix; vN=normalize(mat3(m)*normal); vec4 w=m*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        },
      ),
      NB,
    );
    this.balls.position.y = GY;
    this.balls.boundingSphere = new THREE.Sphere(V(), 0.24); // they all stay inside the globe
    g.add(this.balls);
    this.rot = Array.from({ length: NB }, () => new THREE.Quaternion().random());
    for (let i = 0; i < 260; i++) this.tumble(1 / 60);
    this.place();
    // ---- the globe
    this.glass = add(
      new THREE.SphereGeometry(0.21, 40, 28),
      flat(
        `uniform vec3 uGlow; uniform float uK; void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); float nv=dot(N,V); float w=0.; float rim=aa(nv+w-.40); vec3 c=mix(vec3(.80,.95,1.),vec3(.45,.68,.92),aa(nv+w-.22)); float a=rim*.55+.05;
 vec3 r=normalize(cross(vec3(0.,1.,0.),V)),u=cross(V,r); vec2 q=vec2(dot(N,r),dot(N,u)); float s=max(abs(length(q)-.74)-.055,abs(atan(q.y,-q.x)-.72)-.46); s=min(s,max(abs(length(q)-.74)-.055,abs(atan(q.y,-q.x)-.02)-.09)); float h=aa(s); c=mix(c,vec3(1.),h); a=max(a,h*.92);
 c=mix(c,uGlow,uK*.7*(1.-h)); a=max(a,uK*(.12+.38*(1.-nv))); o=vec4(li(c)*uKey*(1.+uK*.6),a); }`,
        { uGlow: { value: this.leakC }, uK: { value: 0 } },
        { transparent: true },
      ),
    );
    this.glass.position.y = GY;
    this.glass.castShadow = this.glass.receiveShadow = false;
    this.glass.renderOrder = 2;
    // ---- three lamps on its cheek: how many coins are in
    this.lampM = add(
      merge(
        [0, 1, 2].map((i) => [new THREE.SphereGeometry(0.0085, 12, 8), '#ffffff', at(0.148, 0.792 - i * 0.026, 0.166)]),
      ),
      flat(
        `uniform vec3 uK; void main(){ float k=vL.y>.779?uK.x:vL.y>.753?uK.y:uK.z; o=vec4(li(mix(vec3(.45,.10,.24),vec3(1.,.86,.40),k))*mix(uKey,vec3(1.6),k),1.); }`,
        { uK: { value: V() } },
      ),
    );
    // ---- the odds, on a card hung under its chin. Nobody has to ask
    this.cv = document.createElement('canvas');
    this.cv.width = 512;
    this.cv.height = 640;
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    this.paper = new THREE.Group();
    this.paper.position.set(0, 0.565, 0.13);
    g.add(this.paper);
    const cd = add(
      new THREE.PlaneGeometry(0.2, 0.25),
      paint({ map: this.tex, side: THREE.DoubleSide, kind: 'cloth' }),
      this.paper,
    );
    cd.position.y = -0.135;
    // the body and the balls make its shadow. The small parts lie inside that, and every one of them costs two more draws
    g.traverse((o) => (o.castShadow = o === this.body || o === this.balls));
    // between pulls nothing on it turns, so its loose parts are drawn as one with the body
    this.loose = [this.rivet, this.nose, this.flap];
    this.apart = this.body.geometry;
    this.whole = this.fuse([this.body, this.rivet, ...this.nose.children, ...this.flap.children]);
    this.settle(true);
  }
  /** pictures of the ones that got away, taped to its side. list: [{ thumb, name }], newest first, three at most */
  photos(list) {
    const key = list.map((q) => q.name).join('|');
    if (key === this.photoK) return;
    this.photoK = key;
    if (!this.wall) {
      this.pc = document.createElement('canvas');
      this.pc.width = this.pc.height = 512;
      this.pt = new THREE.CanvasTexture(this.pc);
      this.pt.colorSpace = THREE.SRGBColorSpace;
      this.pt.anisotropy = 8;
      const m = (this.wall = new THREE.Mesh(
        new THREE.PlaneGeometry(0.28, 0.28),
        paint({ map: this.pt, alphaTest: 0.5, kind: 'cloth' }),
      ));
      m.position.set(0.1695, 0.735, 0);
      m.rotation.y = Math.PI / 2;
      this.g.add(m);
    }
    this.wall.visible = list.length > 0;
    const x = this.pc.getContext('2d');
    x.clearRect(0, 0, 512, 512);
    this.pt.needsUpdate = true;
    [
      [150, 168, -0.12],
      [352, 236, 0.09],
      [190, 372, 0.05],
    ].forEach(([px, py, r], i) => {
      const q = list[i];
      if (!q?.thumb) return;
      const im = new Image();
      im.onload = () => {
        if (key !== this.photoK) return;
        x.save();
        x.translate(px, py);
        x.rotate(r);
        x.fillStyle = '#fffaf0';
        x.fillRect(-82, -92, 164, 196);
        x.fillStyle = '#8fd0ee';
        x.fillRect(-70, -80, 140, 138);
        x.drawImage(im, -68, -80, 136, 136);
        x.fillStyle = '#1e1b45';
        x.textAlign = 'center';
        x.font = '700 24px Bahnschrift,"DIN Alternate",Roboto,sans-serif';
        x.fillText(q.name.slice(0, 13), 0, 88);
        x.fillStyle = '#ffd56b';
        x.rotate(-0.1);
        x.fillRect(-34, -108, 68, 26);
        x.restore();
        this.pt.needsUpdate = true;
      };
      im.src = q.thumb;
    });
  }
  mood(n) {
    this.to = MOODS[n] || MOODS.awake;
    this.moodN = n;
  }
  leak(c, k) {
    this.leakC.setRGB(...hex01(c));
    this.leakK = k;
  }
  /** a kick from below */
  jolt(k = 1, side = 0) {
    this.sqv += 5.2 * k;
    this.leanV += side * 2.4 * k;
    this.stirK = Math.max(this.stirK, k);
  }
  stir(k) {
    this.stirK = Math.max(this.stirK, k);
  }
  /** where the crank's knob is, in the machine's own space */
  knob(o = V()) {
    return o.set(Math.cos(this.crank) * 0.052, 0.755 - Math.sin(this.crank) * 0.052, 0.226);
  }
  tumble(dt) {
    const p = this.bp,
      v = this.bv,
      R = RG - RB,
      D = RB * 2;
    for (let i = 0; i < NB; i++) {
      const a = i * 3;
      v[a + 1] -= 9.8 * dt;
      if (this.stirK > 0.02 && Math.random() < 0.3) {
        const k = this.stirK * 1.5;
        v[a] += (Math.random() - 0.5) * k * 1.4;
        v[a + 1] += Math.random() * k * 1.5;
        v[a + 2] += (Math.random() - 0.5) * k * 1.4;
      }
      for (let j = 0; j < 3; j++) p[a + j] += v[a + j] * dt;
    }
    for (let i = 0; i < NB; i++)
      for (let j = i + 1; j < NB; j++) {
        const a = i * 3,
          b = j * 3,
          x = p[b] - p[a],
          y = p[b + 1] - p[a + 1],
          z = p[b + 2] - p[a + 2],
          d2 = x * x + y * y + z * z;
        if (d2 > D * D || d2 < 1e-9) continue;
        const d = Math.sqrt(d2),
          m = ((D - d) / d) * 0.5;
        p[a] -= x * m;
        p[a + 1] -= y * m;
        p[a + 2] -= z * m;
        p[b] += x * m;
        p[b + 1] += y * m;
        p[b + 2] += z * m;
        const w = ((v[b] - v[a]) * x + (v[b + 1] - v[a + 1]) * y + (v[b + 2] - v[a + 2]) * z) / d2;
        if (w < 0) {
          const q = w * 0.62;
          v[a] += x * q;
          v[a + 1] += y * q;
          v[a + 2] += z * q;
          v[b] -= x * q;
          v[b + 1] -= y * q;
          v[b + 2] -= z * q;
        }
      }
    for (let i = 0; i < NB; i++) {
      const a = i * 3,
        l = Math.hypot(p[a], p[a + 1], p[a + 2]);
      if (l > R) {
        const x = p[a] / l,
          y = p[a + 1] / l,
          z = p[a + 2] / l,
          w = v[a] * x + v[a + 1] * y + v[a + 2] * z;
        p[a] = x * R;
        p[a + 1] = y * R;
        p[a + 2] = z * R;
        if (w > 0) {
          v[a] -= x * w * 1.5;
          v[a + 1] -= y * w * 1.5;
          v[a + 2] -= z * w * 1.5;
        }
      }
      for (let j = 0; j < 3; j++) v[a + j] *= 0.985;
    }
  }
  place() {
    for (let i = 0; i < NB; i++) {
      const a = i * 3;
      M1.compose(P1.set(this.bp[a], this.bp[a + 1], this.bp[a + 2]), this.rot[i], ONE);
      this.balls.setMatrixAt(i, M1);
    }
    this.balls.instanceMatrix.needsUpdate = true;
  }
  fuse(list) {
    const o = new THREE.BufferGeometry(),
      all = list.map((m) => {
        const q = m.geometry.clone();
        for (let p = m; p !== this.g; p = p.parent) p.updateMatrix(), q.applyMatrix4(p.matrix);
        return q;
      });
    for (const k of ['position', 'normal', 'color'])
      o.setAttribute(
        k,
        new THREE.Float32BufferAttribute(
          all.flatMap((q) => [...q.attributes[k].array]),
          3,
        ),
      );
    return o;
  }
  /** on: at rest, until the next pull */
  settle(on) {
    this.body.geometry = on ? this.whole : this.apart;
    for (const o of this.loose) o.visible = !on;
  }
  /** on: it stands on the pull's own stage, not in the street */
  stage(on) {
    const [a, b] = on ? this.skins : [this.skins[1], this.skins[0]];
    this.staged = on;
    this.g.traverse((o) => o.material === a && (o.material = b));
  }
  frame(dt, cam) {
    this.t += dt;
    if (this.staged) KEY.value.setRGB(1, 1, 1);
    else keyLight();
    const h = Math.min(dt, 1 / 30);
    this.sqv += (-420 * this.sq - 17 * this.sqv) * h;
    this.sq += this.sqv * h;
    this.leanV += (-300 * this.lean - 11 * this.leanV) * h;
    this.lean += this.leanV * h;
    const s = Math.max(-0.2, Math.min(0.2, this.sq));
    this.g.scale.set(1 - s * 0.55, 1 + s, 1 - s * 0.55);
    this.g.rotation.z = this.lean * 0.22 - this.side * 0.45;
    this.g.position.set(this.side, this.up, 0);
    this.nose.rotation.z = -this.crank;
    this.flap.rotation.x = -this.mouth * 1.9;
    this.stirK *= Math.exp(-7 * dt);
    if (this.stirK > 0.02) this.awakeT = 1.6;
    if ((this.awakeT = (this.awakeT || 0) - dt) > 0) {
      this.tumble(h);
      for (let i = 0; i < NB; i++) {
        const a = i * 3;
        Q1.setFromAxisAngle(
          P1.set(this.bv[a + 2], 0.01, -this.bv[a]).normalize(),
          Math.min(0.5, (Math.hypot(this.bv[a], this.bv[a + 2]) * h) / RB),
        );
        this.rot[i].premultiply(Q1);
      }
      this.place();
    }
    const e = 1 - Math.exp(-22 * dt);
    for (let i = 0; i < 6; i++) this.m[i] += (this.to[i] - this.m[i]) * e;
    // blink now and then
    const bl = this.m[0] < 0.5 && this.t % 3.7 < 0.12 ? 1 : this.m[0],
      u = this.face.material.uniforms;
    u.uM.value.set(this.moodN === 'happy' ? this.m[0] : Math.min(1, bl), this.m[1], this.to[2], this.m[3]);
    u.uCheek.value = this.m[4];
    u.uWink.value += (this.wink - u.uWink.value) * e;
    const pf = Math.max(0, this.m[5]);
    this.cheeks.visible = pf > 0.03;
    this.cheeks.scale.set(0.8 + pf * 0.25, 0.8 + pf * 0.25, Math.max(0.01, pf * (1 + s * -1.5)));
    u.uT.value = this.seam.material.uniforms.uT.value = this.t;
    if (this.eye) P1.copy(this.eye);
    else P1.copy(cam.position);
    this.g.worldToLocal(P1);
    const L = u.uLook.value,
      f = Math.max(0.3, P1.z - 0.17),
      e2 = 1 - Math.exp(-12 * dt);
    L.x += (Math.max(-1, Math.min(1, P1.x / f)) - L.x) * e2;
    L.y += (Math.max(-1, Math.min(1, (P1.y - 0.85) / f)) - L.y) * e2;
    this.seam.material.uniforms.uK.value = this.leakK;
    this.seam.visible = this.leakK > 0.02;
    this.glass.material.uniforms.uK.value = Math.min(1, this.leakK * 0.7);
    this.hole.material.uniforms.uGlow.value.copy(this.leakC);
    this.hole.material.uniforms.uK.value = Math.min(1, this.leakK);
    const lit = this.lampM.material.uniforms.uK.value;
    ['x', 'y', 'z'].forEach((q, i) => (lit[q] = damp(lit[q], i < this.lamps ? 1 : 0, 16, dt)));
    // the odds hang there until you turn the crank. Then they fold up under its chin
    this.cardS = damp(this.cardS ?? 1, this.tuck ? 0 : 1, 14, dt);
    this.paper.visible = this.cardS > 0.03;
    this.paper.scale.set(1, Math.max(0.01, this.cardS), 1);
    this.paper.rotation.x = Math.sin(this.t * 1.3) * 0.015 - 0.04 + s * 1.5;
    this.paper.rotation.z = Math.sin(this.t * 0.9) * 0.02 + this.lean * 1.2;
  }
  card(odds, luck, by, maxStep = 4) {
    const c = this.cv,
      x = c.getContext('2d'),
      W = c.width,
      H = c.height,
      key = Object.values(odds).map((v) => v.toFixed(4)) + '|' + by + '|' + maxStep;
    if (key === this.cardK) return;
    this.cardK = key;
    x.fillStyle = '#fff4dc';
    x.fillRect(0, 0, W, H);
    x.fillStyle = '#f2452c';
    x.fillRect(0, 0, W, 116);
    x.fillStyle = '#fff4dc';
    x.font = '400 58px "Dela Gothic One",sans-serif';
    x.textBaseline = 'middle';
    x.textAlign = 'left';
    x.fillText('1 coin', 34, 62);
    RARITIES.forEach((r, i) => {
      const y = 168 + i * 74,
        p = odds[r.id],
        locked = i > maxStep;
      x.fillStyle = locked ? '#d8ccb4' : i ? r.color : '#e9d3a6';
      x.beginPath();
      x.arc(58, y, 24, 0, 7);
      x.fill();
      x.fillStyle = locked ? '#8a7d8a' : '#1e1b45';
      x.textAlign = 'left';
      x.font = '700 40px Bahnschrift,"DIN Alternate",Roboto,sans-serif';
      x.fillText(r.name, 102, y + 2);
      x.textAlign = 'right';
      if (locked) {
        x.font = '700 32px Bahnschrift,"DIN Alternate",Roboto,sans-serif';
        x.fillText('Locked', W - 34, y + 2);
      } else {
        x.font = '400 40px "Dela Gothic One",sans-serif';
        const v = p * 100;
        x.fillText((v === 100 || v === 0 ? v.toFixed(0) : v < 10 ? v.toFixed(1) : Math.round(v)) + '%', W - 34, y + 2);
      }
    });
    x.fillStyle = '#4a2747';
    x.textAlign = 'center';
    x.font = '700 29px Bahnschrift,"DIN Alternate",Roboto,sans-serif';
    by.split('\n').forEach((t, i) => x.fillText(t, W / 2, 552 + i * 40));
    this.tex.needsUpdate = true;
  }
}
const M1 = new THREE.Matrix4(),
  P1 = V(),
  Q1 = new THREE.Quaternion(),
  ONE = V(1, 1, 1);
