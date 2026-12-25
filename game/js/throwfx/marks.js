// Every flat painted shape the effects use, all drawn in one go: strokes, blots, rings, bursts, puffs and lettering.
//
// Two ways to use one Marks: spawn(kind, life) for something with a life of its own, and put(kind) for something that is there only
// this frame (aim markers, rings that follow a ball). Nothing is created after the constructor. Positions are in the world, or in
// pixels if the Marks was made with { flat: true } for the layer drawn over the finished picture.
import { THREE } from '../render.js';
import { bristles, sheet, cell, isWord, MOODS, ink, flat } from './ink.js';
import { RECIPE } from '../ui/shout.js';
export const LAYER = 3; // drawn by the player's camera only: not in the ball's reflections, not in the close-up cameras
/**
 * LINE is the one line every quiet cue is made of: a ring and a dot in it, as thin on the screen near by as far away. grow: the ring's
 * radius, k1: the dot's, both as a part of the mark's size; k0: how wide the line is, in pixels of a 720 picture. a: line, b: its edge
 */
export const S = { STROKE: 0, DISC: 1, LINE: 2, STAR: 3, SIGN: 4, PUFF: 5 };
export const BRUSH = /* glsl */ `
uniform sampler2D tN;
float edge(float d){ float w=fwidth(d)*.75+1e-5; return smoothstep(-w,w,d); }
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }`;
const vert = /* glsl */ `
in vec3 iP,iU,iV,iA,iB; in vec4 iS,iT,iC;
out vec2 vP; flat out vec3 vA,vB; flat out vec4 vS,vT,vC; flat out float vAsp;
uniform float uFlat;
void main(){ vP=position.xy; vA=iA; vB=iB; vS=iS; vT=iT; vC=iC; vAsp=length(iU)/max(length(iV),1e-6);
 vec3 w=iP+iU*position.x+iV*position.y;
 if(uFlat>.5){ gl_Position=projectionMatrix*vec4(w,1.); return; }
 vec4 m=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*m;
 // sit a little nearer than the wall it is painted on
 vec4 q=projectionMatrix*(m+vec4(0.,0.,min(iT.y,-m.z*.5),0.)); if(q.w>.06&&gl_Position.w>.06) gl_Position.z=q.z/q.w*gl_Position.w; }`;
const frag = /* glsl */ `precision highp float;
in vec2 vP; flat in vec3 vA,vB; flat in vec4 vS,vT,vC; flat in float vAsp; out vec4 o; uniform sampler2D tG; uniform vec3 uW[18]; uniform float uPx; ${BRUSH}
void main(){ int k=int(vS.x+.5); vec2 p=vP; float grow=vS.y,tail=min(vS.z,1.),gone=max(vS.z-1.,0.),sd=vS.w,d=1.; vec3 c=vA; float al=vT.x;
 if(k==0){ float x=p.x*.5+.5,y=p.y; y+=(texture(tN,vec2(x*vAsp*.05+sd*.37,sd)).r-.5)*.22;
  float st=texture(tN,vec2(x*vAsp*.045+sd,y*.21+sd*3.1)).g; float en=min(x,1.-x)*vAsp*2.,w=mix(vT.z,vT.w,x)*sqrt(clamp(en*.8,0.,1.));
  d=w*.9-abs(y)+(st-.5)*.3*min(w*2.,1.); d-=smoothstep(1.-tail*.8,1.15,x)*(st*1.5+.1)*tail*w*1.4; d=min(d,(grow-x)*vAsp+(st-.5)*.8); d-=gone*(st*1.3+.25);
  c=mix(vB,vA,edge(y+w*.38+(st-.5)*.7)); }
 else if(k==1){ float r=length(p),a=atan(p.y,p.x)/6.2831853,st=texture(tN,vec2(a*2.+sd,r*.45+sd*2.3)).g,b=texture(tN,p*.16+sd).r-.5;
  d=grow*.9-r+b*.05; if(vT.z>0.) d=min(d,r-(grow*.9-vT.z)+b*.03);
  if(vT.w>0.) d=min(d,.26-abs(fract(a*vT.w+sd)-.5)+(st-.5)*.1); d-=gone*(st*1.1+.25)+tail*smoothstep(-.2,.9,sin((a+sd)*6.2831853))*st*.8;
  c=mix(vB,vA,edge(dot(p,vec2(-.35,.8))/max(grow,.01)+.42+(st-.5)*.2)); }
 else if(k==2){ float r=length(p),x=max(length(vec2(dFdx(r),dFdy(r))),1e-6); d=max(vT.z>0.?vT.z*.5*uPx-abs(r-grow)/x:-99.,vT.w>0.?(vT.w-r)/x:-99.);
  al*=clamp(d+uPx*1.2+.5,0.,1.); if(al<.01) discard; o=vec4(mix(vB,vA,clamp(d+.5,0.,1.)),al); return; }
 else if(k==3){ float n=vT.z,a=atan(p.y,p.x)/6.2831853+.5,q=a*n,i=floor(q),f=abs(fract(q)-.5)*2.; float h=h1(mod(i,n)+sd*13.); float r=length(p);
  float R=mix(mix(.62,1.,h),vT.w*(.85+.3*h1(i+sd*7.)),pow(f,.62))*grow; float st=texture(tN,vec2(r*.3+sd,a*4.)).g; d=(R-r)*.9+(st-.5)*.05; d=min(d,r-tail*R*1.04+(st-.5)*.08*step(.01,tail)+step(tail,.005)); d-=gone*(st+.2);
  c=mix(vB,vA,edge(r-R*mix(.62,.5,h))); }
 else if(k==4){ vec2 g=(p*vec2(.5,-.5)+.5); vec3 e=texture(tG,vC.xy+g*vC.zw).rgb; float st=texture(tN,vec2(p.x*.12+sd,p.y*.3+sd)).g; float m=1.-gone*(st*1.3+.2)*1.2;
  float w0=.02+fwidth(e.g)*.6; al*=smoothstep(.5-w0,.5+w0,e.g*m); float fr=smoothstep(.4,.6,e.r); if(vT.z>.5){ int j=int(vT.z-.5)*6; vec3 h=smoothstep(.4,.6,texture(tG,vC.xy+g*vC.zw+vec2(0.,8./12.)).rgb);
   c=mix(mix(uW[j+4],uW[j+5],h.g),mix(mix(uW[j],uW[j+1],h.r),mix(uW[j+2],uW[j+3],h.r),h.b),fr); } else c=mix(vB,vA,fr); if(al<.01) discard; o=vec4(c,al); return; }
 else { float r=9.; for(int i=0;i<6;i++){ float f=float(i),a=f*1.0472+h1(sd+f)*.9; vec2 q=vec2(cos(a),sin(a))*(.34+.16*h1(sd+f*3.)); r=min(r,length(p-q)-(.27+.2*h1(sd+f*5.))); } r=min(r,length(p)-.4);
  float b=texture(tN,p*.2+sd).r-.5,st=texture(tN,vec2(p.x*.2+sd,p.y*.5)).g-.5; d=-r*1.2+b*.16+st*.08-(1.-grow)*.5; float a0=sd*6.283; vec2 off=vec2(cos(a0),sin(a0))*.35; d=min(d,length(p-off*(1.-tail*.6))-tail*1.35+step(tail,.005)*9.);
  c=mix(vB,vA,edge(dot(p,vec2(-.4,.75))+.12+b*.9+st*.4)); }
 al*=edge(d); if(al<.01) discard; o=vec4(c,al); }`;
const KEYS = { iP: 3, iU: 3, iV: 3, iA: 3, iB: 3, iS: 4, iT: 4, iC: 4 };
const X = new THREE.Vector3(),
  Y = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0);
/** one shape. Everything about it may be changed by its owner while it lives */
class Mark {
  constructor() {
    this.p = new THREE.Vector3();
    this.u = new THREE.Vector3();
    this.v = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.on = false;
    this.clear();
  }
  clear() {
    Object.assign(this, {
      k: 0,
      a: null,
      b: null,
      grow: 1,
      dry: 0,
      sd: 0,
      alpha: 1,
      see: 1, // really see-through. Only for thin things in cream: over strong colours paint turns to mud
      bias: 0.04,
      k0: 0,
      k1: 0,
      cell: null,
      mood: 1, // words only: 1 good, 2 big, 3 bad. See RECIPE in ui/shout.js
      t: 0,
      wait: 0,
      life: 1,
      move: null,
      key: '',
      slot: 0,
      x0: 0,
      x1: 0,
      size: 1,
      wide: 1,
      turn: 0,
      face: 0, // 1: always turned to the camera, using size, wide and turn
    });
    this.vel.set(0, 0, 0);
    return this;
  }
  /** colours by name of the palette or hex */
  col(a, b = a) {
    this.a = a;
    this.b = b;
    return this;
  }
  /** lie on a surface. n: its normal. up: which way is up on it. half sizes in metres */
  on_(n, w, h, up = UP, turn = 0) {
    Y.copy(up).addScaledVector(n, -up.dot(n));
    if (Y.lengthSq() < 1e-4) Y.set(n.y, 0, 0.001);
    Y.normalize();
    X.crossVectors(Y, n);
    const c = Math.cos(turn),
      s = Math.sin(turn);
    this.u.copy(X).multiplyScalar(c).addScaledVector(Y, s).multiplyScalar(w);
    this.v.copy(Y).multiplyScalar(c).addScaledVector(X, -s).multiplyScalar(h);
    return this;
  }
  /** stretch from a to b, `w` metres half wide, turned so its flat side faces `eye` */
  span(a, b, w, eye) {
    this.p.addVectors(a, b).multiplyScalar(0.5);
    this.u.subVectors(b, a).multiplyScalar(0.5);
    X.subVectors(eye, this.p);
    this.v.crossVectors(this.u, X);
    this.v.multiplyScalar(-w / (this.v.length() || 1));
    return this;
  }
  /** on the flat layer: pixels */
  at(x, y, w, h = w, turn = 0) {
    this.p.set(x, y, 0);
    const c = Math.cos(turn),
      s = Math.sin(turn);
    this.u.set(c * w, s * w, 0);
    this.v.set(-s * h, c * h, 0);
    return this;
  }
}
export class Marks {
  constructor({ cap = 160, now = 60, flat: f = false, order = 6 } = {}) {
    this.flat = f;
    this.pool = Array.from({ length: cap }, () => new Mark());
    this.tmp = Array.from({ length: now }, () => new Mark());
    this.nt = this.i = 0;
    const N = cap + now,
      g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.at = {};
    for (const [k, n] of Object.entries(KEYS)) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(N * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(k, (this.at[k] = a));
    }
    g.instanceCount = 0;
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: {
          tN: { value: bristles() },
          tG: { value: sheet() },
          uFlat: { value: f ? 1 : 0 },
          uPx: { value: 1 },
          uW: { value: Array.from({ length: 18 }, () => null) },
        },
        transparent: true,
        depthWrite: false,
        depthTest: !f,
        side: THREE.DoubleSide,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    // how many real pixels one pixel of a 720 picture is
    this.mesh.onBeforeRender = (r) => {
      const t = r.getRenderTarget() || r.domElement;
      this.mesh.material.uniforms.uPx.value = Math.min(t.width, t.height) / 720;
    };
    if (!f) this.mesh.layers.set(LAYER);
  }
  /** something with a life. move(mark, 0..1, dt) is called every frame until it ends: pass a shared function, not a new one */
  spawn(k, life, key = '', slot = 0) {
    let m = null;
    for (let n = this.pool.length; n-- && !m; ) {
      const q = this.pool[this.i++ % this.pool.length];
      if (!q.on) m = q;
    }
    m ||= this.pool[this.i++ % this.pool.length];
    m.clear();
    m.on = true;
    m.k = k;
    m.life = life;
    m.key = key;
    m.slot = slot;
    m.sd = (this.i * 0.618) % 1;
    return m;
  }
  /** something for this frame only */
  put(k) {
    const m = this.tmp[Math.min(this.nt++, this.tmp.length - 1)].clear();
    m.k = k;
    return m;
  }
  /** fade out quickly everything that belongs to this key */
  drop(key) {
    for (const m of this.pool) {
      if (!m.on || m.key !== key) continue;
      if (m.wait > 0) m.on = false;
      else if (m.life - m.t > 0.08) m.life = m.t + 0.08;
    }
  }
  /** lettering of this player leaves quickly */
  hush(slot) {
    for (const m of this.pool)
      if (m.on && m.k === S.SIGN && m.slot === slot && m.life - m.t > 0.12) m.life = m.t / 0.86 + 0.02;
  }
  clear() {
    for (const m of this.pool) m.on = false;
    this.nt = 0;
  }
  write(m, i, cam) {
    const A = this.at,
      col = this.flat ? flat : ink,
      a = typeof m.a === 'string' ? col(m.a) : m.a,
      b = typeof m.b === 'string' ? col(m.b) : m.b || a;
    if (m.face) {
      const c = Math.cos(m.turn) * m.size,
        s = Math.sin(m.turn) * m.size,
        e = cam.matrixWorld.elements;
      m.u.set(e[0] * c + e[4] * s, e[1] * c + e[5] * s, e[2] * c + e[6] * s).multiplyScalar(m.wide);
      m.v.set(e[4] * c - e[0] * s, e[5] * c - e[1] * s, e[6] * c - e[2] * s);
    }
    // see-through paint turns to mud over a strong colour or in the shade. So nothing fades: a ring gets thinner, the rest smaller
    const ring = m.k === S.DISC && m.k0 > 0,
      al = Math.min(1, Math.max(0, m.alpha)),
      z = ring ? 1 : Math.sqrt(al);
    m.p.toArray(A.iP.array, i * 3);
    for (let n = 0; n < 3; n++) {
      A.iU.array[i * 3 + n] = m.u.getComponent(n) * z;
      A.iV.array[i * 3 + n] = m.v.getComponent(n) * z;
    }
    A.iA.array[i * 3] = a.r;
    A.iA.array[i * 3 + 1] = a.g;
    A.iA.array[i * 3 + 2] = a.b;
    A.iB.array[i * 3] = b.r;
    A.iB.array[i * 3 + 1] = b.g;
    A.iB.array[i * 3 + 2] = b.b;
    const s = A.iS.array,
      t = A.iT.array,
      c = A.iC.array,
      j = i * 4;
    s[j] = m.k;
    s[j + 1] = m.grow;
    s[j + 2] = m.dry;
    s[j + 3] = m.sd;
    t[j] = al > 0.01 ? m.see : 0;
    t[j + 1] = m.bias;
    t[j + 2] = ring ? m.k0 * al : m.k0;
    t[j + 3] = m.k1;
    if (m.k === S.SIGN) {
      const q = cell(m.cell);
      // words bring their own colours
      if (isWord(m.cell)) {
        t[j + 2] = m.mood;
        this.words = true;
      } else t[j + 2] = 0;
      c[j] = q[0];
      c[j + 1] = q[1];
      c[j + 2] = q[2];
      c[j + 3] = q[3];
    }
  }
  /** dt: seconds on the picture's own clock */
  update(dt, cam) {
    let n = 0;
    for (const m of this.pool) {
      if (!m.on) continue;
      if (m.wait > 0) {
        m.wait -= dt;
        continue;
      }
      m.t += dt;
      const a = m.t / m.life;
      if (a >= 1) {
        m.on = false;
        continue;
      }
      m.move?.(m, a, dt);
      this.write(m, n++, cam);
    }
    for (let i = 0; i < Math.min(this.nt, this.tmp.length); i++) this.write(this.tmp[i], n++, cam);
    this.nt = 0;
    this.mesh.geometry.instanceCount = n;
    this.mesh.visible = n > 0;
    if (this.words) {
      const w = this.mesh.material.uniforms.uW.value,
        col = this.flat ? flat : ink;
      for (let i = 0; i < 18; i++) w[i] = col(RECIPE[MOODS[(i / 6) | 0]][i % 6]);
    }
    if (n) for (const k in KEYS) this.at[k].needsUpdate = true;
  }
}
