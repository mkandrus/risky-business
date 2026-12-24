// Everything the pull paints around the machine: light through the cracks, columns, a trail, paper and petals, the capsule, and,
// for the rare ones, the whole world painted over. Big flat shapes with smooth edges, nothing small, nothing that crawls:
// people look at this for an hour. No glow, no additive light.
//
//   const s = new Stage(R)
//   s.world.show(theme, colors, { k })     paint over everything except what s.keep([...]) was given. k: how far the paint has run
//   s.rays s.beams s.trail s.bits s.capsules
//   s.frame(dt, cam)     s.clear()
import { THREE } from '../render.js';
import { flat, merge, at, rbox } from './cabinet.js';
import { hex01, TAU, clamp } from '../util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const setC = (u, h) => u.value.setRGB(...hex01(h));
const col = (h) => ({ value: new THREE.Color(...hex01(h)) });
// ---------- the world, painted over ----------
const WORLD = `uniform vec4 uCam; uniform vec3 uA,uB,uD,uE; uniform float uK,uRays,uSpin,uSunR,uLines,uCalm,uFar,uAsp,uTier;
vec2 rot2(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }
float st4(vec2 p,float r){ return min(ell(p,vec2(r*1.5,r*.30)),ell(p,vec2(r*.30,r*1.5))); }
void main(){ vec2 p=(vP-uCam.xy)*vec2(uAsp,1.); float r=length(p),a=atan(p.y,p.x),px=fwidth(p.y);
 // the paint runs outwards from the ball. Every rarity has its own outline, so you could tell them apart in grey:
 // 0 one big easy curve, 1 a little cloud, 2 a flower, 3 a tall four-pointed star, 4 a comic burst
 vec2 dr=vec2(cos(a),sin(a)); float wob=n2(dr*1.5+vec2(9.,uT*.12))-.5,sh=1.+.34*wob;
 if(uTier>3.5){ float q=(a/6.2831853+.5)*13.; sh=.74+(.34+.20*n2(vec2(floor(q)*3.1+.5,2.5)))*(1.-abs(fract(q)-.5)*2.); }
 else if(uTier>2.5) sh=1.45*pow(pow(abs(dr.x)*1.25+.001,.72)+pow(abs(dr.y)*.78+.001,.72),-1.389);
 else if(uTier>1.5) sh=.66+.42*sqrt(abs(cos(a*2.5)));
 else if(uTier>.5) sh=.80+.20*sqrt(abs(sin(a*3.5)));
 if(r>uK*sh) discard;
 float br=.5;
 // rays, no two the same width
 // and its own pattern: dots, a pinwheel, straight light, bent light
 float bend=uTier<1.5?0.:uTier<2.5?r*1.5:uTier<3.5?0.:.62*abs(fract(r*1.35)-.5); float w=(a/6.2831853+.5)*uRays+uSpin+bend,id=mod(floor(w),uRays),f=fract(w),h=n2(vec2(id*3.7+.5,2.5)); float hw=.16+.20*h; float pw=uRays/6.2831853/max(r,.02)*px*1.3;
 float ray=smoothstep(pw,-pw,abs(f-.5)-hw+(br-.5)*.05);
 if(uTier>.5&&uTier<1.5){ vec2 g=rot2(p,.35)*3.6; g.x+=.5*mod(floor(g.y),2.); float dd=length(fract(g)-.5)-.27; ray=smoothstep(4.*px,-4.*px,dd); }
 vec3 c=mix(uA,uB,ray*(TH==0?1.:.75));
 // three flat steps darker towards the edge
 float s1=r+.16*wob; c=mix(c,mix(c,uE,.30),aa(1.02-s1)); c=mix(c,mix(c,uE,.42),aa(1.46-s1));
 // a sun behind the ball. Stars, rain and fireworks stay behind it (oM), so nothing busy is next to the ball
 float oM=1.; if(uSunR>.0){ float q=r*(1.+.07*wob); oM=1.-aa(q-uSunR*1.30); c=mix(c,mix(uB,vec3(1.,.95,.86),.28),aa(q-uSunR*1.30)); c=mix(c,uD,aa(q-uSunR)); c=mix(c,mix(uD,vec3(1.,.99,.94),.4),aa(q-uSunR*.72)); }
 // speed lines: thin wedges that point at it
 if(uLines>.01){ float n=34.,lw=(a/6.2831853+.5)*n,li_=floor(lw),lh=n2(vec2(li_*5.3+.5,floor(uT*3.)*7.+.5)); float len=1.25-.85*lh*uLines; float t=(r-len)/1.2; float d=abs(fract(lw)-.5)-.40*clamp(t,0.,1.)*step(.45,lh); float lpw=n/6.2831853/max(r,.02)*px; c=mix(c,vec3(1.,.98,.92),smoothstep(lpw,-lpw,d)*step(.0,t)*uLines); }
 float y=vP.y,x=vP.x*uAsp;
#if TH==1
 { // the sea: rolling scallops, back to front
  for(int i=0;i<4+0;i++){ float fi=float(i),sc=.62-.05*fi; float X=x+uT*(.10+.05*fi)*(mod(fi,2.)<.5?1.:-1.)+fi*.37; float by=-.34-fi*.20+.03*sin(uT*1.1+fi*1.7); float u=fract(X/sc)-.5; float hy=by+sc*.36*sqrt(max(0.,1.-4.*u*u)); float d=y-hy; vec3 k=mix(uB,uE,fi*.27+.10); if(d<0.){ vec2 o_=vec2(u*sc,(y-by)); float rr=length(o_/vec2(1.,.72)); c=k; float b=fract(rr*9.5/sc*.62); c=mix(c,mix(k,vec3(1.,.98,.92),.75),aa(abs(b-.5)-.13)*step(.05,rr)*step(by-.05,y)); } c=mix(c,vec3(1.,.99,.94),aa(abs(d+.008)-.014-.010*br)); } }
#endif
#if TH==2
 { // space, very small: stars, and other people's planets
  for(int i=0;i<3+0;i++){ float fi=float(i); vec2 q=p*(5.+fi*3.)+vec2(uT*(.05+.04*fi),fi*7.); vec2 ce=floor(q); float hh=n2(ce*3.1+.5+fi*9.); vec2 l=fract(q)-.5-(vec2(hh,n2(ce*5.3+.5))-.5)*.5; if(hh>.8) c=mix(c,vec3(1.,.97,.86),aa(st4(l,.17+.05*sin(uT*1.2+hh*40.)))*oM); }
  vec2 q=p-vec2(-1.02,.46); float d=length(q)-.20; c=mix(c,uD,aa(d)); c=mix(c,mix(uD,uE,.45),aa(max(d,.12-length(q-vec2(-.07,.08))))); vec2 e=rot2(q,.4); float rg=abs(length(e*vec2(1.,3.6))-.33)-.022; c=mix(c,vec3(1.,.96,.84),aa(max(rg,-max(d,-e.y)))*1.);
  q=p-vec2(1.10,-.10); d=length(q)-.13; c=mix(c,vec3(.56,.89,.81),aa(d)); c=mix(c,vec3(.24,.55,.62),aa(max(d,.09-length(q-vec2(-.045,.05))))); }
#endif
#if TH==3
 { // a dragon's sky: curled clouds at the sides, embers going up
  for(int i=0;i<10;i++){ float fi=float(i),sd=mod(fi,2.)<.5?-1.:1.; vec2 q=p-vec2(sd*(1.42-.10*mod(fi*3.,4.)),-.85+fi*.17+.02*sin(uT*.8+fi)); float R_=.30-.02*mod(fi,3.),l=length(q); vec3 k=mix(vec3(1.,.95,.82),uD,mod(fi,3.)*.28); if(l<R_){ c=k; float sp=fract(l*13.-atan(q.y,q.x*sd)/6.2831853+.1); c=mix(c,uE,aa(abs(sp-.5)-.10)*.85); } c=mix(c,uE,aa(abs(l-R_)-.010)); }
  for(int i=0;i<16;i++){ float fi=float(i),t=fract(uT*.22+fi*.37); vec2 q=p-vec2((n2(vec2(fi*4.1+.5,1.5))-.5)*3.2+.08*sin(uT*3.+fi),-1.1+t*2.3); c=mix(c,mix(uD,vec3(1.),.4),aa(ell(q,vec2(.026,.044)*(1.2-t)))); } }
#endif
#if TH==4
 { // the last night of summer: fireworks over a field
  for(int i=0;i<5;i++){ float fi=float(i),t=fract(uT*.33+fi*.217),sd=floor(uT*.33+fi*.217); vec2 o_=vec2((n2(vec2(fi*3.3+.5,sd*2.7+.5))-.5)*2.9,.28+.62*n2(vec2(fi*5.7+.5,sd+.5))); vec2 q=p-o_; q.y+=t*t*.14; float R_=.40*(1.-pow(1.-t,4.)),an=atan(q.y,q.x),l=length(q); float n=14.,ww=abs(fract((an/6.2831853+.5)*n)-.5)/n*6.2831853*l; float th=.021*(1.-t); float d=max(ww-th,abs(l-R_*.72)-R_*.28*(1.-t*.8)); vec3 k=fi<.5?vec3(1.,.48,.35):fi<1.5?vec3(1.,.84,.42):fi<2.5?vec3(.56,.89,.81):fi<3.5?vec3(.91,.27,.48):vec3(1.,.95,.84); if(t<.85) c=mix(c,k,aa(d)*oM); c=mix(c,vec3(1.,.98,.9),aa(max(length(vec2(ww,l-R_))-.02*(1.-t),l-R_*1.1))*step(t,.8)*oM); }
  for(int i=0;i<3+0;i++){ float fi=float(i); float hy=-.56-.15*fi+.05*sin(x*1.7+fi*2.)-.0+.09*pow(abs(sin(x*(17.+fi*5.)+fi+.3*sin(uT*1.2+x*3.))),4.); float d=y-hy; c=mix(c,mix(mix(uA,uE,.7),vec3(.09,.07,.24),fi*.4),aa(d)); } }
#endif
#if TH==5
 { // weather: slanted rain, lightning, steep seas, and one very calm little boat
  vec2 q=rot2(p,.20); float cx=q.x*11.,ci=floor(cx),hh=n2(vec2(ci*3.3+.5,1.5)),yy=fract(q.y*.7+uT*(1.3+hh)+hh*7.),e1=11.*px; float d=max(abs(fract(cx)-.5)-.09,(abs(yy-.5)-.07-.13*hh)*24.); c=mix(c,mix(uB,vec3(1.),.45),smoothstep(e1,-e1,d)*oM);
  float bt=uT*.55,sd=floor(bt),t=fract(bt); if(t<.34){ float s=(p.y+1.)*4.6,z0=n2(vec2(floor(s)*2.3+.5,sd*3.7+.5)),z1=n2(vec2(floor(s)*2.3+2.8,sd*3.7+.5)); float bx=(n2(vec2(sd*7.1+.5,9.5))<.5?-1.:1.)*1.05+(mix(z0,z1,fract(s))-.5)*.62; float ww=.052*clamp(p.y+.55,0.,1.)*(1.-t*1.8); d=abs(p.x-bx)-ww; if(p.y>-.45){ c=mix(c,vec3(1.,.84,.42),aa(d-.022)); c=mix(c,vec3(1.,.99,.92),aa(d)); } c=mix(c,mix(c,vec3(1.,.97,.86),.35),step(t,.035)); }
  for(int i=0;i<3+0;i++){ float fi=float(i); float X=x*(1.55-.2*fi)+uT*(.22+.10*fi)*(mod(fi,2.)<.5?1.:-1.)+fi*1.9; float w=1.-pow(abs(sin(X)),.62); float hy=-.52-.19*fi+.30*w; d=y-hy;
   if(i==1){ float BX=-1.30,Xb=BX*1.35+uT*.32*-1.+1.9; float yb=-.71+.30*(1.-pow(abs(sin(Xb)),.62)); vec2 b=rot2(vec2(x-BX,y-yb-.03),.10*sin(uT*1.3)); float hull=max(length(b*vec2(1.,1.7))-.13,b.y); float sail=max(max(-b.x+.008,-(b.y-.03)),b.x*1.45+(b.y-.03)*.62-.17); float mast=max(abs(b.x)-.006,abs(b.y-.15)-.16); c=mix(c,vec3(.20,.12,.34),aa(mast)); c=mix(c,vec3(1.,.97,.88),aa(sail)); c=mix(c,vec3(.95,.33,.20),aa(hull)); }
   vec3 k=mix(mix(uB,uE,.18+.27*fi),vec3(1.),.02); c=mix(c,k,aa(d)); c=mix(c,vec3(1.,.98,.92),aa(max(abs(d+.022)-.014-.03*w*w,d))); c=mix(c,mix(k,vec3(1.),.22),aa(max(abs(d+.10+.05*w)-.010,.35-w))); } }
#endif
 c=mix(c,mix(c,uE,.35),uCalm*smoothstep(-.1,.9,-p.y+.25*(br-.5))*.0+uCalm*.12);
 o=vec4(li(c),1.); gl_FragDepth=uFar; }`;
export const THEMES = {
  none: 0,
  sea: 1,
  space: 2,
  dragon: 3,
  summer: 4,
  storm: 5,
};
class World {
  constructor(R) {
    this.R = R;
    this.u = {
      uCam: { value: new THREE.Vector4() },
      uA: col('#5b8cff'),
      uB: col('#3427a8'),
      uD: col('#fff1d6'),
      uE: col('#1e1b45'),
      uK: { value: 0 },
      uRays: { value: 22 },
      uSpin: { value: 0 },
      uSunR: { value: 0 },
      uLines: { value: 0 },
      uCalm: { value: 0 },
      uFar: { value: 0.99 },
      uAsp: { value: 1 },
      uTier: { value: 0 },
    };
    this.mats = {};
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.paintOf('none'));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 50;
    this.mesh.visible = false;
    this.at = V();
    this.turn = 0.35;
    this.back = 0.75;
    this.t = 0;
  }
  /** one small program per theme, made when it is first needed */
  paintOf(theme) {
    if (!this.mats[theme]) {
      const m = (this.mats[theme] = flat(`#define TH ${THEMES[theme] || 0}\n${WORLD}`, this.u, {
        vertex: `out vec2 vP; out vec3 vN,vW,vL; void main(){ vP=position.xy; vN=vec3(0.,0.,1.); vW=vL=position; gl_Position=vec4(position.xy,0.,1.); }`,
      }));
      m.depthFunc = THREE.AlwaysDepth;
    }
    return this.mats[theme];
  }
  /** tier 1..4: the outline and pattern of common .. epic. 0 for everything else */
  show(theme, a, b, d, e, rays = 22, tier = 0) {
    this.u.uTier.value = tier;
    setC(this.u.uA, a);
    setC(this.u.uB, b);
    setC(this.u.uD, d);
    setC(this.u.uE, e);
    this.mesh.material = this.paintOf(theme);
    this.u.uRays.value = rays;
    this.u.uSunR.value = this.u.uLines.value = this.u.uCalm.value = 0;
    this.mesh.visible = true;
  }
  set k(v) {
    this.u.uK.value = v;
    this.mesh.visible = v > 0.01;
  }
  get k() {
    return this.u.uK.value;
  }
  frame(dt, cam) {
    if (!this.mesh.visible) return;
    this.mesh.material.uniforms.uT.value = this.t += dt;
    this.u.uSpin.value += dt * this.turn;
    this.u.uAsp.value = cam.aspect;
    const q = P.copy(this.at).project(cam);
    this.u.uCam.value.set(q.x, q.y, 0, 0);
    // just behind the machine, so things of the street further back stay hidden
    cam.getWorldDirection(P2);
    const z = -(P.copy(this.at).sub(cam.position).dot(P2) + this.back),
      e = cam.projectionMatrix.elements;
    this.u.uFar.value = clamp(((e[10] * z + e[14]) / -z) * 0.5 + 0.5, 0, 1);
  }
}
const P = V(),
  P2 = V(),
  P3 = V(),
  Q = new THREE.Quaternion(),
  M = new THREE.Matrix4(),
  S = V();
// ---------- light through the cracks ----------
class Rays {
  constructor() {
    this.u = {
      uC: col('#fff1d6'),
      uC2: col('#e0893f'),
      uK: { value: 0 },
      uN2: { value: 7 },
      uIn: { value: 0.12 },
    };
    this.mat = flat(
      `uniform vec3 uC,uC2; uniform float uK,uN2,uIn; void main(){ float r=length(vP),w=(atan(vP.y,vP.x)/6.2831853+.5)*uN2+uT*.10,id=mod(floor(w),uN2),f=fract(w)-.5; float h=.5+.5*sin(uT*1.1+id*2.4); float L=uIn+(1.-uIn)*min(1.,uK*(.62+.5*h)); float t=(r-uIn)/(L-uIn); if(r<uIn*.6) discard;
 float hw=mix(.17,.36,.5+.5*sin(id*4.1+1.))*(.75+.25*t)*min(1.,.35+uK),x=f/hw; if(abs(x)>1.) discard;
 // a round end, with one big gap where the brush lifted
 if(t>1.-.16*x*x*x*x-.20*exp(-pow((x-.55*sin(id*3.7))*4.2,2.))) discard;
 float cv=.05*sin(x*2.2+id*1.7); vec3 c=mix(vec3(1.,.99,.93),uC,aa(.26-t-cv)); c=mix(c,mix(uC,uC2,.55),aa(.66-t+cv)); o=vec4(li(c),1.); }`,
      this.u,
      { side: THREE.DoubleSide, depthTest: false, depthWrite: false }, // painted on the dark, behind the machine and over the floor
    );
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    this.mesh.renderOrder = 1;
    this.mesh.visible = false;
    this.pos = V();
    this.size = 1.3;
    this.hole = 0.2; // metres kept clear in the middle
  }
  set(c, c2, k) {
    setC(this.u.uC, c);
    setC(this.u.uC2, c2);
    this.u.uK.value = k;
  }
  frame(dt, cam) {
    this.mat.uniforms.uT.value += dt;
    this.mesh.visible = this.u.uK.value > 0.02;
    this.mesh.position.copy(this.pos);
    this.mesh.quaternion.copy(cam.quaternion);
    this.mesh.scale.setScalar(this.size);
    this.u.uIn.value = Math.min(0.3, this.hole / this.size);
  }
}
// ---------- columns of light, for three at once ----------
class Beams {
  constructor() {
    this.g = new THREE.Group();
    this.list = [0, 1, 2, 3, 4].map((i) => {
      const u = { uC: col('#fff1d6'), uC2: col('#e0893f'), uK: { value: 0 }, uS: { value: i * 7.3 } },
        m = new THREE.Mesh(
          new THREE.PlaneGeometry(2, 2),
          flat(
            `uniform vec3 uC,uC2; uniform float uK,uS; void main(){ float y=vP.y*.5+.5; if(y>uK*1.02-.05*vP.x*vP.x) discard; float w=.07*sin(vP.y*2.6-uT*2.+uS); float x=abs(vP.x+w*.4)/(.62+.30*y); if(x>1.) discard; vec3 c=mix(uC2,uC,aa(x-.82-w)); c=mix(c,mix(uC,vec3(1.,.99,.93),.55),aa(x-.54-w)); c=mix(c,vec3(1.,.99,.94),aa(x-.25-w*.6)); o=vec4(li(c),1.); }`,
            u,
            { side: THREE.DoubleSide },
          ),
        );
      m.renderOrder = 1;
      m.visible = false;
      this.g.add(m);
      return { m, u, k: 0, w: 0.12, h: 2.6, pos: V() };
    });
  }
  frame(dt, cam) {
    for (const b of this.list) {
      b.m.visible = b.k > 0.01;
      if (!b.m.visible) continue;
      b.u.uK.value = b.k;
      b.m.material.uniforms.uT.value += dt;
      b.m.position.copy(b.pos);
      b.m.position.y += b.h / 2;
      b.m.rotation.y = Math.atan2(cam.position.x - b.pos.x, cam.position.z - b.pos.z);
      b.m.scale.set(b.w, b.h / 2, 1);
    }
  }
}
// ---------- one long brush stroke behind a moving ball ----------
const TN = 56;
class Trail {
  constructor() {
    const g = new THREE.BufferGeometry(),
      ix = [],
      uv = [];
    this.p = new Float32Array(TN * 6);
    for (let i = 0; i < TN; i++) {
      uv.push(i / (TN - 1), 0, i / (TN - 1), 1);
      if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(TN * 6), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    this.u = { uC: col('#8fe3cf'), uC2: col('#fff1d6'), uC3: col('#1c7f86'), uK: { value: 1 } };
    this.mesh = new THREE.Mesh(
      g,
      flat(
        `uniform vec3 uC,uC2,uC3; uniform float uK; void main(){ float t=vP.x*.5+.5,y=vP.y; float w=(1.-smoothstep(.0,.95,t)*.7)*uK; if(abs(y)>w||t>1.-.22*(.5+.5*cos(y*7.5))) discard; vec3 c=mix(uC,uC2,aa(.42*w-y+.04*sin(t*6.))); c=mix(c,uC3,aa(y+.40*w)); o=vec4(li(c),1.); }`,
        this.u,
        { side: THREE.DoubleSide },
      ),
    );
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.pts = Array.from({ length: TN }, () => V());
    this.width = 0.05;
    this.live = false;
  }
  start(p, c, c2, c3) {
    for (const q of this.pts) q.copy(p);
    setC(this.u.uC, c);
    setC(this.u.uC2, c2);
    setC(this.u.uC3, c3);
    this.u.uK.value = 1;
    this.live = this.mesh.visible = true;
  }
  /** add where the ball is now. Points are a fixed distance apart, so a slow ball draws a short stroke */
  add(p, step = 0.02) {
    let n = 0;
    P3.copy(this.pts[0]);
    const d = P3.distanceTo(p);
    n = Math.min(TN - 1, Math.floor(d / step));
    for (let i = 1; i <= n; i++) {
      const last = this.pts.pop();
      last.copy(P3).lerp(p, i / n);
      this.pts.unshift(last);
    }
  }
  frame(dt, cam) {
    if (!this.mesh.visible) return;
    if (!this.live && (this.u.uK.value -= dt * 4) <= 0) this.mesh.visible = false;
    for (let i = 0; i < TN; i++) {
      const a = this.pts[Math.max(0, i - 1)],
        b = this.pts[Math.min(TN - 1, i + 1)];
      P.copy(b).sub(a);
      P2.copy(cam.position).sub(this.pts[i]);
      P.cross(P2);
      const l = P.length();
      P.multiplyScalar(l > 1e-6 ? this.width / l : 0);
      const q = this.pts[i],
        o = i * 6;
      this.p[o] = q.x + P.x;
      this.p[o + 1] = q.y + P.y;
      this.p[o + 2] = q.z + P.z;
      this.p[o + 3] = q.x - P.x;
      this.p[o + 4] = q.y - P.y;
      this.p[o + 5] = q.z - P.z;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}
// ---------- paper, petals, stars, coins ----------
const BN = 260;
export const SHAPE = { paper: 0, petal: 1, star: 2, ring: 3, streak: 4, coin: 5, chunk: 6 };
class Bits {
  constructor() {
    const g = new THREE.PlaneGeometry(2, 2);
    this.c = new Float32Array(BN * 4);
    g.setAttribute('aC', (this.ca = new THREE.InstancedBufferAttribute(this.c, 4)));
    this.mesh = new THREE.InstancedMesh(
      g,
      flat(
        `in vec4 vC; float star5(vec2 p){ float a=atan(p.x,p.y),n=.62831853; a=mod(a+n,2.*n)-n; return length(p)*cos(a)-.40*(1.+.9*(1.-abs(a)/n)); }
void main(){ float s=vC.w,d; vec2 p=vP; vec3 c=vC.rgb; if(s<.5) d=max(abs(p.x)-.62,abs(p.y)-.92+.12*p.x); else if(s<1.5) d=ell(p-vec2(0.,p.x*p.x*.4-.1),vec2(.55,.92)); else if(s<2.5) d=star5(p); else if(s<3.5) d=abs(length(p)-.70)-.20; else if(s<4.5) d=ell(p,vec2(.13,1.)); else if(s<5.5) { d=length(p)-.92; c=mix(c,mix(c,vec3(1.),.6),aa(length(p)-.66)); c=mix(c,c*vec3(.86,.62,.5),aa(max(abs(p.x)-.10,abs(p.y)-.34))); } else d=max(max(abs(p.x)*.8+p.y*.5,abs(p.x*.6-p.y*.9)),-p.y*.9-p.x*.2)-.6; float a=aa(d); if(a<.3) discard; c=mix(c,mix(c,vec3(1.),.45),aa(p.x+p.y*.6-.9+.2*n2(p*5.)+.75)*step(s,2.5)); o=vec4(li(c),1.); }`,
        {},
        {
          side: THREE.DoubleSide,
          vertex: `in vec4 aC; out vec4 vC; out vec2 vP; out vec3 vN,vW,vL; void main(){ vC=aC; vP=position.xy; vL=position; mat4 m=modelMatrix*instanceMatrix; vN=vec3(0.,0.,1.); vec4 w=m*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        },
      ),
      BN,
    );
    this.mesh.frustumCulled = false;
    this.q = Array.from({ length: BN }, () => ({
      l: 0,
      p: V(),
      v: V(),
      ax: V(),
      a: 0,
      w: 0,
      s: 0,
      m: 1,
      g: 0,
      d: 0,
      f: -99,
    }));
    this.i = 0;
    this.any = 0;
    this.mesh.visible = false;
  }
  /** o: { p, v, spread, size, life, color, shape, g gravity, drag, floor, spin } */
  put(o) {
    const q = this.q[(this.i = (this.i + 1) % BN)],
      sp = o.spread ?? 0.4;
    q.p.copy(o.p);
    q.v.set((Math.random() - 0.5) * sp, (Math.random() - 0.5) * sp, (Math.random() - 0.5) * sp).add(o.v || ZERO);
    q.ax.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    q.a = Math.random() * TAU;
    q.w = (o.spin ?? 7) * (0.5 + Math.random());
    q.s = (o.size ?? 0.012) * (0.7 + Math.random() * 0.6);
    q.m = q.l = (o.life ?? 1.6) * (0.75 + Math.random() * 0.5);
    q.g = o.g ?? 2.2;
    q.d = o.drag ?? 1.6;
    q.f = o.floor ?? -99;
    q.face = o.shape === 'streak' || o.face;
    q.streak = o.shape === 'streak';
    const c = hex01(Array.isArray(o.color) ? o.color[Math.floor(Math.random() * o.color.length)] : o.color);
    this.c.set([...c, SHAPE[o.shape] ?? 0], this.q.indexOf(q) * 4);
    this.ca.needsUpdate = true;
  }
  burst(n, o, speed = 1.4, up = 0.4) {
    const v = V();
    for (let i = 0; i < n; i++) {
      const y = Math.random() * 2 - 1,
        a = Math.random() * TAU,
        r = Math.sqrt(1 - y * y);
      v.set(Math.cos(a) * r, y + up, Math.sin(a) * r).multiplyScalar(speed * (0.45 + Math.random() * 0.75));
      this.put({ ...o, v, spread: 0.1 });
    }
  }
  frame(dt, cam) {
    let any = 0;
    for (let i = 0; i < BN; i++) {
      const q = this.q[i];
      if (q.l > 0) {
        any = 1;
        q.l -= dt;
        q.v.multiplyScalar(Math.exp(-q.d * dt));
        q.v.y -= q.g * dt;
        q.p.addScaledVector(q.v, dt);
        q.a += q.w * dt;
        if (q.p.y < q.f + 0.004) {
          q.p.y = q.f + 0.004;
          q.v.set(0, 0, 0);
          q.w = 0;
        }
        const k = Math.min(1, (q.l / q.m) * 4, (1 - q.l / q.m) * 14 + 0.2) * q.s;
        if (q.streak) {
          // lies along its own path, flat to the camera
          P.copy(q.v).normalize();
          P2.copy(cam.position).sub(q.p).normalize();
          P3.crossVectors(P, P2).normalize();
          P2.crossVectors(P3, P);
          M.makeBasis(P3.multiplyScalar(k * 0.55), P.multiplyScalar(k * 3.2), P2);
          M.setPosition(q.p);
        } else {
          if (q.face) Q.copy(cam.quaternion).multiply(Q2.setFromAxisAngle(Z, q.a * 0.4));
          else Q.setFromAxisAngle(q.ax, q.a);
          M.compose(q.p, Q, S.setScalar(Math.max(1e-4, k)));
        }
      } else M.makeScale(0, 0, 0);
      this.mesh.setMatrixAt(i, M);
    }
    this.mesh.visible = !!any;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
const ZERO = V(),
  Z = V(0, 0, 1),
  Q2 = new THREE.Quaternion();
// ---------- the capsule: a clear lid, a coloured cup, and somebody inside ----------
const half = new THREE.SphereGeometry(1, 40, 18, 0, TAU, 0, Math.PI / 2),
  rim = new THREE.TorusGeometry(1.0, 0.07, 10, 48);
const CAP = `uniform vec3 uC,uC2; uniform float uClear,uK; void main(){ vec3 N=normalize(vN)*(gl_FrontFacing?1.:-1.),V=normalize(cameraPosition-vW); float nv=max(dot(N,V),0.); vec3 c=uC; float w=(n2(vL.xy*2.+vL.z)-.5)*.16; float n=dot(N,normalize(uSun+vec3(0.,.35,0.)))+w; c=mix(uC2,c,aa(-n-.05)); c=mix(c,mix(c,vec3(1.,.98,.9),.35),aa(.62-n)); float a=1.; if(uClear>.5){ float rm=aa(nv+w*.5-.42); a=.16+.62*rm; c=mix(mix(uC,vec3(1.),.75),mix(uC,vec3(.7,.9,1.),.4),rm); if(!gl_FrontFacing) a*=.4; }
 if(gl_FrontFacing){ vec3 r=normalize(cross(vec3(0.,1.,0.),V)),u=cross(V,r); vec2 q=vec2(dot(N,r),dot(N,u)); float s=max(abs(length(q)-.70)-.075,abs(atan(q.y,-q.x)-.85)-.38+0.); s=min(s,max(abs(length(q)-.70)-.075,abs(atan(q.y,-q.x)-.28)-.07)); float h=aa(s); c=mix(c,vec3(1.,.99,.95),h); a=max(a,h); }
 c=mix(c,vec3(1.,.99,.93),uK); a=max(a,uK*.8); o=vec4(li(c)*mix(uKey,vec3(1.15),uK),a); }`;
export class Capsule extends THREE.Group {
  constructor() {
    super();
    this.u = { uC: col('#ff7a59'), uC2: col('#8a1f5f'), uK: { value: 0 } };
    const cup = flat(CAP, { ...this.u, uClear: { value: 0 } }, { side: THREE.DoubleSide }),
      lid = flat(CAP, { ...this.u, uClear: { value: 1 } }, { transparent: true, side: THREE.DoubleSide });
    this.cup = new THREE.Group();
    this.lid = new THREE.Group();
    const a = new THREE.Mesh(half, cup),
      b = new THREE.Mesh(half, lid),
      r1 = new THREE.Mesh(rim, cup),
      r2 = new THREE.Mesh(rim, cup);
    a.rotation.x = Math.PI;
    r1.rotation.x = r2.rotation.x = Math.PI / 2;
    r1.position.y = -0.06;
    r2.position.y = 0.06;
    r2.scale.setScalar(0.985);
    a.castShadow = b.castShadow = true;
    b.renderOrder = 4;
    this.cup.add(a, r1);
    this.lid.add(b, r2);
    this.add(this.cup, this.lid);
    this.visible = false;
    this.r = 0.062;
    this.sq = 0;
  }
  dress(c, c2) {
    setC(this.u.uC, c);
    setC(this.u.uC2, c2);
    this.u.uK.value = 0;
    this.open = 0;
    this.sq = 0;
    this.cup.position.set(0, 0, 0);
    this.lid.position.set(0, 0, 0);
    this.cup.rotation.set(0, 0, 0);
    this.lid.rotation.set(0, 0, 0);
    this.vl = V();
    this.vc = V();
    this.split = false;
    this.gone = 0;
    this.visible = true;
  }
  /** sq: bulge -1..1. Halves that have been let go fly on their own, in capsule sizes */
  frame(dt, floor) {
    if (!this.visible) return;
    const s = this.sq;
    this.scale.set(this.r * (1 + s * 0.22), this.r * (1 - s * 0.3), this.r * (1 + s * 0.22));
    if (!this.split) return;
    // the halves have done their job. They do not hang about in front of the star
    this.gone += dt;
    if (this.gone > 0.5) this.scale.multiplyScalar(Math.max(0.001, 1 - (this.gone - 0.5) * 4));
    if (this.gone > 0.75) return void (this.visible = false);
    for (const [h, v, w] of [
      [this.lid, this.vl, 9],
      [this.cup, this.vc, -4],
    ]) {
      v.y -= 90 * dt;
      h.position.addScaledVector(v, dt);
      h.rotation.x += w * dt * Math.min(1, v.length() / 8);
      h.rotation.z += w * 0.6 * dt * Math.min(1, v.length() / 8);
      const f = (floor - this.position.y) / this.r + 0.25;
      if (h.position.y < f && v.y < 0) {
        h.position.y = f;
        v.y *= -0.45;
        v.x *= 0.6;
        v.z *= 0.6;
      }
    }
  }
  pop(side = 1) {
    this.split = true;
    this.vl.set(side * 14, 26, -6);
    this.vc.set(-side * 11, 6, -3);
  }
}
// ---------- a coin ----------
const coinGeo = merge([
  [new THREE.CylinderGeometry(1, 1, 0.16, 36), '#ffc62e', at(0, 0, 0, Math.PI / 2)],
  [new THREE.TorusGeometry(0.93, 0.09, 8, 36), '#ffe08a', at(0, 0, 0)],
  [rbox(0.3, 0.95, 0.24, 0.1, 3), '#e8892a', at(0, 0, 0)],
]);
export class Stage {
  constructor(R) {
    this.R = R;
    this.g = new THREE.Group();
    this.world = new World(R);
    this.night = new World(R); // the street goes dark, and stays dark under everything else that is painted
    this.night.mesh.renderOrder = 49;
    this.night.turn = 0.05;
    this.rays = new Rays();
    this.beams = new Beams();
    this.trail = new Trail();
    this.bits = new Bits();
    this.caps = [0, 1, 2, 3, 4].map(() => new Capsule());
    this.coin = new THREE.Mesh(
      coinGeo,
      flat(
        `in vec3 vC; void main(){ vec3 N=normalize(vN); float n=dot(N,normalize(uSun+vec3(0.,.4,0.))); vec3 c=sqrt(vC); c=mix(c*vec3(.86,.55,.55),c,aa(-n-.1)); vec3 H=normalize(normalize(cameraPosition-vW)+uSun); c=mix(c,vec3(1.,.99,.92),aa(.9-abs(dot(N,H)))); o=vec4(li(c)*uKey,1.); }`,
        {},
        {
          vertex: `in vec3 color; out vec3 vC; out vec2 vP; out vec3 vN,vW,vL; void main(){ vC=color; vP=uv; vL=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        },
      ),
    );
    this.coin.visible = false;
    this.coin.castShadow = true;
    this.g.add(
      this.night.mesh,
      this.world.mesh,
      this.rays.mesh,
      this.beams.g,
      this.trail.mesh,
      this.bits.mesh,
      this.coin,
      ...this.caps,
    );
    R.scene.add(this.g);
    // a painted floor to stand on once the street is gone
    this.rug = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      flat(
        `uniform vec3 uC,uC2; uniform float uK; void main(){ float a=atan(vP.y,vP.x),r=length(vP)/max(uK,.01),n=(n2(vec2(cos(a),sin(a))*1.4+3.)-.5)*.16; if(r+n>.94) discard; vec3 c=mix(uC2,uC,aa(r+n-.80)); float k=length((vP-vec2(0.,.30))*vec2(1.,1.25)); c=mix(c,mix(uC,uC2,.62),aa(k-.26+n)); o=vec4(li(c),1.); }`,
        { uC: col('#fff1d6'), uC2: col('#e0893f'), uK: { value: 0 } },
        { depthWrite: false }, // your elbows are lower than the floor
      ),
    );
    this.rug.rotation.x = -Math.PI / 2;
    this.rug.visible = false;
    this.g.add(this.rug);
    this.front(this.rug, 58);
    // shadows on the painted floor, one under each capsule and one under the ball
    this.blobs = [0, 1, 2, 3, 4, 5].map(() => {
      const m = new THREE.Mesh(
        this.rug.geometry,
        this.blobM ||
          (this.blobM = flat(
            `uniform vec3 uC; void main(){ if(length(vP)+(n2(vP*3.+4.)-.5)*.14>.9) discard; o=vec4(li(uC),1.); }`,
            { uC: col('#2b1f63') },
          )),
      );
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      m.renderOrder = 60;
      this.g.add(m);
      return m;
    });
    this.kept = [];
    this.floor = 0;
    // these stand in front of the painted world
    this.front(this.rays.mesh, 59);
    for (const b of this.beams.list) this.front(b.m, 61);
    for (const m of [this.trail.mesh, this.bits.mesh, this.coin]) this.front(m, 62);
    for (const c of this.caps) this.front(c, 62);
  }
  front(o, n) {
    o.traverse((q) => (q.renderOrder = q.isGroup ? 0 : n + (q.renderOrder > 1 ? 1 : 0)));
  }
  /** things that stay when the world is painted over */
  keep(list) {
    this.free();
    for (const o of list)
      o?.traverse((q) => {
        this.kept.push(q, q.renderOrder);
        q.renderOrder = q.isGroup ? 0 : 60 + Math.min(5, q.renderOrder);
      });
  }
  free() {
    for (let i = 0; i < this.kept.length; i += 2) this.kept[i].renderOrder = this.kept[i + 1];
    this.kept.length = 0;
  }
  frame(dt, cam) {
    this.night.frame(dt, cam);
    this.world.frame(dt, cam);
    this.rug.visible =
      (this.world.mesh.visible || this.night.mesh.visible) && this.rug.material.uniforms.uK.value > 0.02;
    this.rays.frame(dt, cam);
    this.beams.frame(dt, cam);
    this.trail.frame(dt, cam);
    this.bits.frame(dt, cam);
    for (const c of this.caps) c.frame(dt, this.floor);
    this.blobs.forEach((m, i) => {
      const o = i < 5 ? this.caps[i] : this.ball;
      m.visible = this.rug.visible && !!o?.visible && !o.split;
      if (!m.visible) return;
      const r = i < 5 ? o.r : o.scale.x,
        h = Math.max(0, o.position.y - r - this.floor);
      m.position.set(o.position.x, this.floor + 0.006, o.position.z);
      m.scale.set(1, 0.8, 1).multiplyScalar(r * clamp(1.05 - h * 0.9, 0.25, 1));
    });
  }
  clear() {
    this.free();
    this.world.k = this.night.k = 0;
    this.rug.material.uniforms.uK.value = 0;
    this.rays.u.uK.value = 0;
    this.trail.mesh.visible = this.trail.live = false;
    this.coin.visible = false;
    for (const b of this.beams.list) b.k = 0;
    for (const c of this.caps) c.visible = false;
    for (const q of this.bits.q) q.l = 0;
    this.bits.mesh.visible = false; // nobody moves them after the pull: what was still in the air would hang in the street
  }
}
