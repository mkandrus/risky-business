// The ball: real rubber you can see into. The interior is ray-marched (after Rossman's "Magical Marbles"), with true
// refraction in and out, reflections from a live cube map of the street, and scuffs that stay where they happened.
import { THREE, G } from './render.js';
import { TAU, rng, hex01 } from './util.js';
export const KINDS = [
  { id: 'swirl', n: 0, name: 'ribbon swirl' },
  { id: 'cloud', n: 1, name: 'marbled' },
  { id: 'glitter', n: 2, name: 'glitter' },
  { id: 'confetti', n: 3, name: 'confetti' },
  { id: 'cateye', n: 4, name: "cat's eye" },
  { id: 'planet', n: 5, name: 'banded planet' },
  { id: 'half', n: 6, name: 'two-tone' },
  { id: 'eyeball', n: 7, name: 'eyeball' },
  { id: 'galaxy', n: 8, name: 'galaxy' },
];
const PAL = [
  ['#ff3d6e', '#ffd23f', '#e8fbff'],
  ['#1fa2ff', '#f7f7ff', '#c9f0ff'],
  ['#ff7a1a', '#2b1a5e', '#ffe9c9'],
  ['#29c98a', '#f4ff61', '#e4fff2'],
  ['#8a4dff', '#ff8ad8', '#efe0ff'],
  ['#e02f2f', '#ffffff', '#ffe0dc'],
  ['#00b8a9', '#f8485e', '#e5fff9'],
  ['#ffb400', '#0f4c81', '#fff3cf'],
  ['#ff5da2', '#3ddbd9', '#ffe6f3'],
  ['#22306e', '#ffcf5c', '#cfd9ff'],
];
const TRAITS = [
  { id: 'true', label: 'bounces true', e: 0.885, ex: 0.6, r: 0.032 },
  { id: 'lively', label: 'way too bouncy', e: 0.925, ex: 0.66, r: 0.03 },
  { id: 'big', label: 'big and heavy', e: 0.865, ex: 0.55, r: 0.041 },
  { id: 'tiny', label: 'tiny and quick', e: 0.905, ex: 0.62, r: 0.0255 },
  { id: 'lop', label: 'slightly lopsided', e: 0.88, ex: 0.6, r: 0.033, lop: 0.035 },
  { id: 'grippy', label: 'grips like crazy', e: 0.87, ex: 0.78, r: 0.033, curve: 1.8 },
  { id: 'tired', label: 'a bit dead, honestly', e: 0.82, ex: 0.5, r: 0.034 },
];
export function rollBall(seed, place) {
  const r = rng(seed),
    k = KINDS[Math.floor(r() * KINDS.length)],
    p = PAL[Math.floor(r() * PAL.length)],
    t = TRAITS[Math.floor(r() * TRAITS.length)];
  return {
    seed,
    kind: k.id,
    col: p,
    trait: t.id,
    from: place,
    name: '',
    bond: 0,
    scuffs: [],
    log: [],
    best: 0,
    landed: 0,
    dropped: 0,
    dream: null,
    state: 'pocket',
    got: Date.now(),
  };
}
export const kindOf = (b) => KINDS.find((k) => k.id === b.kind);
export const traitOf = (b) => TRAITS.find((k) => k.id === b.trait);

const vert =
  'uniform vec4 uSq; uniform float uGrow; out vec3 vL,vW,vN; void main(){ vL=position; mat3 R=mat3(modelMatrix); vec3 n=normalize(R*position); vec3 p=(R*position)*uGrow; float k=uSq.w; float d=dot(p,uSq.xyz); p-=uSq.xyz*d*k; p+=(p-uSq.xyz*dot(p,uSq.xyz))*k*.45; vec4 w=vec4(modelMatrix[3].xyz+p,1.); vW=w.xyz; vN=n; gl_Position=projectionMatrix*viewMatrix*w; }';
const frag = /* glsl */ `precision highp float; precision highp int; in vec3 vL,vW,vN; out vec4 o;
uniform samplerCube uEnv; uniform vec3 uA,uB,uC,uSun,uSunC; uniform mat3 uInv; uniform int uType; uniform float uSeed,uVis,uDamp; uniform vec4 uSc[24];
vec3 env(vec3 d,float l){ return textureLod(uEnv,d,l).rgb; }
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
vec4 inside(vec3 p){ float s=uSeed*17.,r=length(p);
 if(uType==0){ vec3 q=p; q.xz=rot(q.y*3.4+s)*q.xz; float b=abs(q.x+.16*sin(q.y*5.+s)),k=smoothstep(.12,.03,b)*smoothstep(1.,.86,r),b2=abs(q.z-.10*sin(q.y*4.)),k2=smoothstep(.08,.02,b2)*smoothstep(.95,.8,r); return k>k2?vec4(uA,k*10.):vec4(uB,k2*8.); }
 if(uType==1){ float n=vn(p*2.1+s)+.5*vn(p*4.6-s)+.25*vn(p*9.),k=smoothstep(.62,1.05,n); return vec4(mix(mix(uA,uB,k),uC,smoothstep(1.02,1.22,n)),4.+9.*k); }
 if(uType==3){ vec3 g=p*4.6+s,i=floor(g),f=fract(g)-.5; float h=h13(i); f-=(vec3(h13(i+7.),h13(i+13.),h13(i+19.))-.5)*.3; f.xy=rot(h*6.)*f.xy; f.yz=rot(h*4.)*f.yz; float d=max(max(abs(f.x)-.27,abs(f.y)-.17),abs(f.z)-.05); return vec4(h<.33?uA:h<.66?uB:vec3(.95),step(.42,h13(i+3.))*smoothstep(.02,-.01,d)*28.*smoothstep(1.,.93,r)); }
 if(uType==4){ vec3 q=p; q.xz=rot(q.y*1.3+s)*q.xz; float w=.60*sqrt(max(1.-q.y*q.y,0.)),k=smoothstep(.11,.02,abs(q.x)-.03*cos(q.z*3.))*smoothstep(w,w-.08,abs(q.z)); return vec4(mix(mix(uA,uB,smoothstep(-.2,.2,q.z)),vec3(1.),smoothstep(.10,.02,abs(q.z))),k*15.); }
 if(uType==8){ float n=vn(p*3.+s)+.5*vn(p*7.),c=exp(-r*r*3.); return vec4(mix(uB,uA,c)+uC*smoothstep(1.05,1.3,n)*.8,smoothstep(.5,1.2,n)*3.4+c*3.8); }
 return vec4(uA,0.); }
vec3 paint(vec3 p){ if(uType==5){ float b=p.y+.07*sin(p.x*5.+uSeed*9.)+.10*(vn(p*3.+uSeed*9.)-.5),k=fract(b*2.6+.2); return k<.38?uA:k<.68?uB:uC; } if(uType==6) return mix(uA,uB,smoothstep(-.012,.012,p.x+.10*sin(p.y*4.+uSeed*6.)));
 float d=acos(clamp(p.z,-1.,1.)); vec3 c=vec3(.93,.90,.84); float ve=vn(p*7.+uSeed*5.); c=mix(c,vec3(.72,.10,.08),smoothstep(.04,.0,abs(ve-.5))*smoothstep(.7,1.6,d)*.8); if(d<.62) c=mix(uA,uB,vn(vec3(atan(p.y,p.x)*6.,d*4.,1.)))*(d>.55?.5:1.); if(d<.27) c=vec3(.01); return c; }
void main(){ vec3 V=normalize(vW-cameraPosition),N=normalize(vN),P=normalize(vL); float seam=1.-smoothstep(.008,.02,abs(P.y)); float sc=0.,dust=0.;
 for(int i=0;i<24;i++){ float r=uSc[i].w; if(r<=0.) continue; vec3 d=P-uSc[i].xyz; float l=length(d)/r; if(l<1.7){ float n=vn(P*26.+float(i)*3.1),n2=vn(P*vec3(70.,18.,44.)+float(i)),k=1.-smoothstep(.5,1.05,l+(n-.5)*.9); sc=max(sc,k*(.35+.65*smoothstep(.38,.62,n2))); } }
 vec3 Nn=normalize(N+(vec3(vn(P*60.),vn(P*60.+9.),vn(P*60.+21.))-.5)*(.015+.5*sc)); float ci=clamp(dot(-V,Nn),0.,1.),F=.04+.96*pow(1.-ci,5.); vec3 R=reflect(V,Nn),body,ls=normalize(uInv*uSun),S=uSunC*uVis; bool op=uType==5||uType==6||uType==7;
 if(!op){ vec3 rl=normalize(uInv*refract(V,N,1./1.48)); float len=max(-2.*dot(P,rl),.001); const int NS=20; float dt=len/float(NS); vec3 acc=vec3(0.),am=env(N,5.)*.55+env(vec3(0.,1.,0.),6.)*.45; float T=1.,j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);
  for(int i=0;i<NS;i++){ vec3 p=P+rl*(float(i)+j)*dt; vec4 m=inside(p); if(m.a>.01){ float a=1.-exp(-m.a*dt),sh=.45+.55*dot(normalize(p+1e-4),ls); acc+=T*a*m.rgb*(max(sh,.08)*S*.95+am); T*=1.-a; if(T<.02) break; } }
  if(uType==2) for(int k=0;k<5;k++){ float rs=.93-.15*float(k),b=dot(P,rl),di=b*b-(1.-rs*rs); if(di<0.) break; vec3 p=P+rl*(-b-sqrt(di)),g=p*(15.+3.*float(k)),c=floor(g); float h=h13(c+float(k)*11.); vec3 f=fract(g)-.5,fn=normalize(vec3(h13(c+1.),h13(c+2.),h13(c+3.))-.5); float sp=pow(abs(dot(fn,normalize(ls-rl))),22.)*9.; float a=step(.48,h)*step(length(f),.40)*.85; vec3 fc=h<.66?uB:h<.86?uC:vec3(1.,.95,.8); acc+=T*a*fc*(sp*S+am); T*=1.-a*.85; }
  vec3 ex=normalize(P+rl*len),od=refract(rl,-ex,1.48); if(dot(od,od)<.01) od=reflect(rl,-ex); vec3 tint=uType==2?uA:mix(vec3(1.),uC,.7); vec3 ab=pow(max(tint,.02),vec3(len*(uType==2?1.6:.9))); body=acc+T*env(normalize(transpose(uInv)*od),.6)*ab; body+=pow(max(dot(ex,-ls),0.),16.)*T*tint*S*1.3; }
 else { vec3 c=paint(P); body=c*(S*max(dot(N,uSun)*.92+.08,0.)+env(N,5.)*1.05); }
 body*=1.-seam*.25; vec3 chalk=vec3(.62,.58,.52)*(S*max(dot(N,uSun),0.)*.8+env(N,5.)); body=mix(body,chalk,sc*.78); body=mix(body,body*vec3(.72,.68,.62),uDamp);
 vec3 c=mix(body,env(R,.4+4.5*sc),F*(1.-.8*sc)); float s2=pow(max(dot(Nn,normalize(uSun-V)),0.),mix(1400.,40.,sc)); c+=S*s2*mix(14.,.10,sc); o=vec4(c,1.); }`;
const C = (h) => new THREE.Color().setRGB(...hex01(h), THREE.SRGBColorSpace);
let GEO;
export class BallMesh extends THREE.Mesh {
  constructor(R, d) {
    super(
      (GEO ||= new THREE.IcosahedronGeometry(1, 12)),
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: {
          uEnv: { value: R.cube.texture },
          uA: { value: new THREE.Color() },
          uB: { value: new THREE.Color() },
          uC: { value: new THREE.Color() },
          uSun: G.sun,
          uSunC: G.sunCol,
          uInv: { value: new THREE.Matrix3() },
          uType: { value: 0 },
          uSeed: { value: 0 },
          uVis: { value: 1 },
          uDamp: { value: 0 },
          uSq: { value: new THREE.Vector4(0, 1, 0, 0) },
          uGrow: { value: 1 },
          uSc: { value: Array.from({ length: 24 }, () => new THREE.Vector4()) },
        },
      }),
    );
    this.castShadow = true;
    this.frustumCulled = false;
    this.sq = 0;
    this.sqv = 0;
    if (d) this.dress(d);
  }
  dress(d) {
    this.data = d;
    const u = this.material.uniforms;
    u.uA.value.copy(C(d.col[0]));
    u.uB.value.copy(C(d.col[1]));
    u.uC.value.copy(C(d.col[2]));
    u.uType.value = kindOf(d).n;
    u.uSeed.value = (d.seed % 997) / 997;
    this.scale.setScalar(traitOf(d).r);
    this.scars();
  }
  scars() {
    const a = this.data.scuffs,
      u = this.material.uniforms.uSc.value;
    for (let i = 0; i < 24; i++) {
      const s = a[a.length - 1 - i];
      if (s) u[i].set(s.p[0], s.p[1], s.p[2], s.r);
      else u[i].set(0, 0, 0, 0);
    }
  }
  squash(n, k) {
    this.material.uniforms.uSq.value.set(...n, k);
    this.sq = k;
  }
  frame(dt, cam, H) {
    const u = this.material.uniforms;
    this.sq *= Math.exp(-26 * dt);
    u.uSq.value.w = this.sq * Math.cos(this.sq * 9);
    this.updateMatrixWorld();
    const m = new THREE.Matrix3()
      .setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(this.quaternion))
      .transpose();
    u.uInv.value.copy(m);
    const d = this.position.distanceTo(cam.position),
      px = (this.scale.x / (d * Math.tan((cam.fov * Math.PI) / 360))) * H * 0.5;
    u.uGrow.value = this.noGrow ? 1 : Math.max(1, Math.min(2.6, 5.2 / Math.max(px * (1440 / H), 0.5)));
  }
  spin(b, dt) {
    const w = Math.hypot(b.wx, b.wy, b.wz);
    if (w > 0.01)
      this.quaternion.premultiply(
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(b.wx / w, b.wy / w, b.wz / w), w * dt),
      );
  }
}
