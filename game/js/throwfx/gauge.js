// How hard. An open ring round the dot you aim with: your eyes stay on the target, and you look through the middle, which is always empty.
//
//   the cream paint    how hard it would go if you let go now. It fills clockwise from the lower left
//   the mint block     stop here. When the paint is in it, all of the paint turns mint and the ring gives one small pulse. The paler
//                      stretch round it works as well, less well
//   the gap below      a small sign, only when there is something to say: an arrow for a high throw; a drop or a car, with orange paint,
//                      when the ball would be lost
//
// Drawn over the finished picture, so it is as bright in fog or at night. It stands still: it is where the dot is, always.
import { THREE } from '../render.js';
import { clamp, damp, smooth } from '../util.js';
import { fade } from '../veil.js';
import { T } from '../tuning.js';
import { bristles, flat, P } from './ink.js';
import { S, BRUSH } from './marks.js';
const N = 30;
/** the ring in pixels of a 720 picture: to the middle of the band, how broad the band is, and the edge round it */
export const RING = { r: 44, phone: 56, band: 7, edge: 1.5 };
const vert = /* glsl */ `uniform vec4 uAt; out vec2 v; // uAt: x, y of the dot, pixels per unit, how far the band is from it
void main(){ v=position.xy*(uAt.w+12.); gl_Position=projectionMatrix*vec4(uAt.xy+v*uAt.z,0.,1.); }`;
// a: how far round, 0 at the lower left end .. 1 at the lower right one. The gap is the quarter in between
const frag = /* glsl */ `precision highp float; in vec2 v; out vec4 o; ${BRUSH}
uniform vec4 uAt,uZone; uniform float uP,uAlpha,uLost; uniform vec3 uB,uInk,uMint;
vec4 over(vec4 a,vec3 c,float k){ float t=k+a.a*(1.-k); return vec4(t>0.?(c*k+a.rgb*a.a*(1.-k))/t:c,t); }
void main(){ float R=uAt.w,r=length(v),a=(fract(atan(-v.x,-v.y)/6.2831853)-.125)/.75,L=4.712389*R; // L: the length of the band
 float m=a*L, st=texture(tN,vec2(m*.012,(r-R)*.03)).g-.5, half_=${(RING.band / 2).toFixed(2)};
 float w=half_-abs(r-R), ends=min(m,L-m), e=${RING.edge.toFixed(2)};
 float track=min(w,ends), z=min(m-uZone.z*L,uZone.w*L-m), zone=min(m-uZone.x*L,uZone.y*L-m), top=uP*L-m;
 o=vec4(uInk,0.);
 // nothing yet: only a breath of ink, the picture shows through. A little mint in it where it works at all
 o=over(o,uInk,edge(track+e)*.35);
 // lost: the whole ring gets its edge, so it holds on red and white stripes too
 if(uLost>.5) o=over(o,uInk,edge(min(track+e,.5-track)));
 if(uZone.w>uZone.z) o=over(o,uMint,edge(min(track,z))*.45);
 // where to stop: broader than the band, so its ends still show when the paint has come this far
 if(uZone.y>uZone.x){ float b=min(zone,w+2.); o=over(o,uInk,edge(b+e)); o=over(o,uMint,edge(b)); }
 // the paint, with a dry brush end
 float d=min(track,top+st*5.); o=over(o,uInk,edge(min(track+e,top+st*5.+e))); o=over(o,uB,edge(d));
 o.a*=uAlpha; if(o.a<.01) discard; }`;
/** the best part of a range of powers that work: what the gauge shows in solid green, and what counts as a pure throw */
export function sweet(a, b) {
  const h = Math.min((b - a) / 2, clamp((b - a) * 0.2, 0.05, 0.125)),
    m = (a + b) / 2;
  return { a: m - h, b: m + h };
}
export class Gauge {
  constructor(fx) {
    this.fx = fx;
    const u = (v) => ({ value: v });
    this.u = {
      tN: u(bristles()),
      uAt: u(new THREE.Vector4()),
      uP: u(0),
      uAlpha: u(0),
      uLost: u(0),
      uZone: u(new THREE.Vector4(0, -1, 0, -1)),
      uB: u(flat(P.white)),
      uInk: u(flat(P.ink)),
      uMint: u(flat(P.mint)),
    };
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: this.u,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.visible = false;
    this.on = 0;
    this.p = 0;
    this.lob = 0;
    this.best = null;
    this.pop = 0;
    this.thin = 0; // how far the ball in your hand is faded
    this.thinned = null; // the ball that is
    this.was = false;
    this.works = false;
    this.called = false;
  }
  /** from the dot to the middle of the band, in pixels of a 720 picture. On a phone it is a little bigger */
  get r() {
    const { W, H } = this.fx;
    return (Math.min(W, H) < 500 ? RING.phone : RING.r) * T.throwfx.gauge;
  }
  /** would something this big, this far from the dot, lie under the band? In pixels of a 720 picture */
  under(far, half) {
    return this.on > 0 && Math.abs(far - this.r) < RING.band / 2 + RING.edge + half;
  }
  /** some people swing the ball across the ring: while it is in front of it you see through the ball, down to a third of it */
  ball(dt, k, on) {
    const fx = this.fx,
      b = k.ball;
    let to = 0,
      far = 0;
    if (on && b.visible) {
      const u = fx.spot(b.position);
      far = b.position.distanceTo(fx.R.cam.position);
      const gap =
        Math.hypot((u.x - 0.5) * fx.W, (u.y - 0.5) * fx.H) / fx.s - b.scale.x / (Math.max(0.2, far) * fx.px) - this.r;
      if (u.z > 0) to = 0.67 * smooth(24, 6, gap);
    }
    if (k.st !== 'hand') this.thin = 0;
    else this.thin = damp(this.thin, to, 22, dt);
    if (this.thin < 0.005) this.thin = 0;
    if (this.thinned && this.thinned !== b) fade(this.thinned, 0);
    if (this.thin || this.thinned) fade(b, this.thin, far);
    this.thinned = this.thin ? b : null;
  }
  update(dt, k, on, zone, called, dead) {
    const fx = this.fx,
      u = this.u,
      s = fx.s,
      p = k.p;
    this.on = clamp(this.on + (on ? dt : -dt) / 0.08);
    this.ball(dt, k, on);
    this.mesh.visible = this.on > 0;
    if (!this.on) {
      this.was = false;
      this.pop = 0;
      this.best = null;
      this.pWas = -1;
      return;
    }
    if (on) {
      this.p = p.power;
      this.lob = p.lob;
      this.read(zone, called, p.power, dt);
      // mint wins: if it comes back to you, that it would roll into the sea after you missed it is for the line to tell
      this.dead = this.works ? null : dead;
    }
    const good = on && this.hot;
    // in the zone: it says so, once
    if (good && !this.was) {
      this.pop = 1;
      fx.sound.zone(called);
      fx.game.fx.rumble(0.25, 0.4, 40);
    }
    if (on) this.was = good;
    this.pop = Math.max(0, this.pop - dt * 5);
    // the exact middle of the picture, where the dot is
    const x = fx.W / 2,
      y = fx.H / 2,
      grow = s * (1 + 0.07 * Math.sin(this.pop * Math.PI));
    u.uAt.value.set(x, y, grow, this.r);
    u.uP.value = this.p;
    u.uB.value = flat(this.dead ? P.vermilion : this.was ? P.mint : P.white);
    u.uAlpha.value = this.on;
    u.uLost.value = this.dead ? 1 : 0;
    // ---- in the gap
    const both = this.dead && this.lob ? 9 * s : 0,
      sign = (cell, dx, a) => {
        const q = fx.over.put(S.SIGN).col(a, P.ink);
        q.cell = cell;
        q.at(x + dx, y - this.r * s, 10 * s);
        q.see = this.on;
      };
    if (this.dead) sign(this.dead, -both, P.vermilion);
    if (this.lob) sign('high', both, P.white);
  }
  /**
   * From the powers loop.js found to work, the one stretch to show: the widest, so it stays put while the paint moves. Once the
   * paint is past it, the next one in the way it goes, if there is one: up, and down again
   */
  read(zone, called, p, dt) {
    if (!(this.pWas >= 0) || p > this.pWas) this.up = true;
    else if (p < this.pWas) this.up = false;
    this.pWas = p;
    let lo = -1,
      hi = -1,
      best = -9;
    for (let i = 0; i < N; i++) {
      if (!zone?.[i]) continue;
      let b = i;
      while (b < N - 1 && zone[b + 1]) b++;
      const a = i / N,
        z = (b + 1) / N,
        v = z - a - ((this.up ? p > z : p < a) ? 2 : 0);
      // slivers are noise when it only has to come back to you
      if (v > best && (called || b > i)) {
        best = v;
        lo = a;
        hi = z;
      }
      i = b;
    }
    this.called = called;
    this.works = lo >= 0 && p >= lo && p <= hi;
    const z = this.u.uZone.value,
      had = this.best !== null;
    this.best = lo < 0 ? null : lo;
    if (lo < 0) {
      this.hot = false;
      return void z.set(0, -1, 0, -1);
    }
    const g = sweet(lo, hi),
      // never thinner than you can see
      pad = Math.max(0, 0.06 - (g.b - g.a)) / 2;
    this.hot = p >= g.a && p <= g.b;
    // it slides when the aim moves, it does not jump about
    const go = (v, w) => (had ? damp(v, w, 20, dt) : w);
    z.set(go(z.x, Math.max(0, g.a - pad)), go(z.y, Math.min(1, g.b + pad)), go(z.z, lo), go(z.w, hi));
  }
}
