// What happens to the finished picture: impact frames, the held catch, and the layer drawn on top (gauge, rings, pointers).
//
// It works on a copy of the canvas after the renderer is done, so it needs to know nothing about how the renderer works, and costs
// nothing when nothing is going on.
import { THREE } from '../render.js';
import { clamp } from '../util.js';
import { bristles, flat, P } from './ink.js';
import { BRUSH } from './marks.js';
const frag = /* glsl */ `precision highp float; in vec2 v; out vec4 o; uniform sampler2D tC; ${BRUSH}
uniform vec2 uAt; uniform float uAsp,uTwo,uRad,uSeed,uDrain,uPop,uZoom,uThin; uniform vec3 uDark,uLight,uHot,uCool;
void main(){ vec2 c=v; if(uZoom>0.) c=uAt+(v-uAt)*(1.-uZoom); vec3 s=texture(tC,c).rgb; float l=dot(s,vec3(.3,.59,.11));
 vec2 q=(v-uAt)*vec2(uAsp,1.); float r=length(q),a=atan(q.y,q.x)/6.2831853; float st=texture(tN,vec2(r*.10+uSeed,a*3.+uSeed)).g; float big=texture(tN,vec2(uSeed*1.7,a*1.+uSeed)).r;
 vec3 col=s;
 // the colour runs out of the edges of the world while the ball comes to you, and snaps back when you have it
 if(uDrain>0.){ float k=uDrain*smoothstep(.16,.62,r); vec3 g=mix(uDark,uLight,smoothstep(.02,.85,l)); g=mix(vec3(l),g,.35); col=mix(col,g,k*.7); }
 // stronger colour, but never so strong that one of the three runs out and the hue turns
 if(uPop>0.){ vec3 d=col-l,e=mix(vec3(l),vec3(1.-l),step(0.,d))/max(abs(d),1e-4); col=l+d*min(1.+uPop*.45,max(1.,min(e.x,min(e.y,e.z)))); }
 if(uTwo>0.){ float in1=uRad*(.72+.45*big+.75*(st-.5))-r; float m=edge(in1);
  float ray=edge((st-.70)+(r/max(uRad,.01)-.70)*.5);           // hairs of the brush, thicker towards the outside
  vec2 px=vec2(1./uAsp,1.)*.0075; float l2=0.; for(int i=0;i<12;i++){ float f=float(i),g=f*2.39996; l2+=dot(texture(tC,c+px*vec2(cos(g),sin(g))*sqrt((f+.5)/12.)*1.6).rgb,vec3(.3,.59,.11)); } l=l2/12.;
  float t=smoothstep(-.012,.012,l-.40+(texture(tN,v*vec2(uAsp,1.)*1.3+uSeed).g-.5)*.10);
  vec3 g=mix(uDark,uLight,t); g=mix(g,uHot,ray*uThin); float mid=smoothstep(-.012,.012,l-.30)*(1.-t); g=mix(g,uHot,mid*.85); 
  float rim=edge(in1)*edge(.018-in1); g=mix(g,uHot,rim);
  col=mix(col,g,m*uTwo); }
 o=vec4(col,1.); }`;
export class Post {
  constructor(fx) {
    this.fx = fx;
    const u = (v) => ({ value: v });
    this.u = {
      tC: u(null),
      tN: u(bristles()),
      uAt: u(new THREE.Vector2(0.5, 0.5)),
      uAsp: u(1.78),
      uTwo: u(0),
      uRad: u(0.4),
      uSeed: u(0),
      uThin: u(1),
      uDrain: u(0),
      uPop: u(0),
      uZoom: u(0),
      uDark: u(new THREE.Color().copy(flat(P.ink))),
      uLight: u(new THREE.Color().copy(flat(P.cream))),
      uHot: u(new THREE.Color().copy(flat(P.vermilion))),
      uCool: u(new THREE.Color().copy(flat(P.lilac))),
    };
    this.scene = new THREE.Scene();
    this.quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: 'out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: frag,
        uniforms: this.u,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    this.top = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
    this.copy = null;
    this.held = 0; // seconds the picture stays as it is
    this.two = 0; // seconds left of the two-tone frames
    this.last = -9;
    this.pop = 0;
    this.drain = 0;
    this.zoom = 0;
  }
  /**
   * Three frames in two colours, in a burst around a place on the screen. rad: 0.2 a patch, 2 the whole picture.
   * On and off again is two jumps in brightness, and there is a second between them: never more than three jumps in any second
   */
  impact(x, y, rad, time, dark = P.ink, light = P.cream, hot = P.vermilion) {
    const now = this.fx.t;
    if (now - this.last < 1.05) return false;
    this.last = now;
    this.two = this.len = time;
    this.fresh = true;
    this.u.uAt.value.set(x, 1 - y);
    this.rad = rad;
    this.u.uSeed.value = (now * 7.77) % 1;
    this.a = dark;
    this.b = light;
    this.c = hot;
    return true;
  }
  /** the picture holds still for a few frames. The game does not */
  hold(s, x, y) {
    this.held = s;
    this.fresh = true;
    this.took = false;
    this.u.uAt.value.set(x, 1 - y);
  }
  stop() {
    this.held = this.two = this.pop = this.zoom = this.drain = 0;
  }
  dispose() {
    this.copy?.dispose();
    this.quad.geometry.dispose();
    this.quad.material.dispose();
  }
  get busy() {
    return this.held > 0 || this.two > 0 || this.pop > 0.01 || this.drain > 0.01 || this.zoom > 0.001;
  }
  grab(r) {
    const w = r.domElement.width,
      h = r.domElement.height;
    if (!this.copy || this.copy.image.width !== w || this.copy.image.height !== h) {
      this.copy?.dispose();
      this.copy = new THREE.FramebufferTexture(w, h);
      this.copy.minFilter = this.copy.magFilter = THREE.LinearFilter;
      this.u.tC.value = this.copy;
    }
    r.copyFramebufferToTexture(this.copy);
  }
  update(dt) {
    // shown at least once, however slow the machine
    if (this.fresh) return void (this.fresh = false);
    this.held = Math.max(0, this.held - dt);
    this.two = Math.max(0, this.two - dt);
    this.pop = Math.max(0, this.pop - dt * 3.2);
    this.zoom = clamp(this.zoom - dt * 0.5, 0, 0.2);
  }
  /** after the renderer has put its picture on the canvas */
  draw() {
    const r = this.fx.R.r,
      u = this.u,
      auto = r.autoClear;
    r.setRenderTarget(null);
    r.autoClear = false;
    if (this.busy) {
      // while the picture is held, keep the copy taken when it began
      if (!(this.held > 0 && this.took)) this.grab(r);
      this.took = this.held > 0;
      const k = this.two > 0 ? this.two / this.len : 0;
      u.uTwo.value = this.two > 0 ? 1 : 0;
      if (this.two > 0) {
        u.uDark.value.copy(flat(this.a));
        u.uLight.value.copy(flat(this.b));
        u.uHot.value.copy(flat(this.c));
        u.uRad.value = this.rad * (1.12 - 0.3 * k);
      } else {
        u.uDark.value.copy(flat(P.plum));
        u.uLight.value.copy(flat(P.lilac));
      }
      u.uAsp.value = this.fx.W / this.fx.H;
      u.uPop.value = this.pop;
      u.uDrain.value = this.drain;
      u.uZoom.value = this.zoom;
      r.render(this.scene, this.cam);
    }
    this.cam.right = this.fx.W;
    this.cam.top = this.fx.H;
    this.cam.updateProjectionMatrix();
    r.render(this.top, this.cam);
    r.autoClear = auto;
  }
}
