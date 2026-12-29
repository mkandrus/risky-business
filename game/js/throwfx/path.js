// Where a throw will go: a brush line to the first bounce, dabs after that, and a numbered spot painted on whatever it hits.
//
// Everything here is drawn from sim/preview.js, which runs the real throw on a copy of the ball, so it cannot be wrong. The soft
// patch round a spot is honest too: it is as wide as two more real throws land apart, one let go a moment earlier and a hair to the
// left, one a moment later and a hair to the right.
import { takes } from '../tires.js';
import { THREE } from '../render.js';
import { preview } from '../sim/preview.js';
import { leaveHand, swingOf } from '../sim/throw.js';
import { T } from '../tuning.js';
import { Judge } from '../shots.js';
import { clamp, lerp, smooth } from '../util.js';
import { bristles, ink, P } from './ink.js';
import { S, LAYER, BRUSH } from './marks.js';
const V = () => new THREE.Vector3(),
  A = V(),
  B = V(),
  C = V(),
  D = V(),
  N = V(),
  UP = new THREE.Vector3(0, 1, 0),
  WIDE = [2.3, 2, 1.8, 1.6], // half the line and its edge, in pixels of a 720 picture: before the first bounce, after it, ...
  BIG = [15, 13, 12], // half a number
  FAINT = [1, 0.7, 0.5];
const vert = /* glsl */ `in vec4 aD; out vec4 vD; uniform float uBias;
void main(){ vD=aD; vec4 m=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; vec4 q=projectionMatrix*(m+vec4(0.,0.,min(uBias,-m.z*.5),0.)); if(q.w>.06&&gl_Position.w>.06) gl_Position.z=q.z/q.w*gl_Position.w; }`;
// aD: side -1..1, metres along, which stretch (0 before the first bounce), strength
const lineF = /* glsl */ `precision highp float; in vec4 vD; out vec4 o; ${BRUSH}
uniform vec3 uC[4],uInk,uLight; uniform float uAlpha,uHead,uGhost,uDab;
void main(){ float s=vD.x,m=vD.y,seg=floor(vD.z+.5); float st=texture(tN,vec2(m*.16,s*.19+seg*.31)).g;
 float d=1.-abs(s); vec3 c=uC[int(min(seg,3.))]; float al=uAlpha*vD.w;
 if(seg>.5||uGhost>.5){ float L=uDab*(1.+seg*.12),f=fract(m/L)-.5,fill=uGhost>.5?.2:mix(.34,.2,min(seg-1.,2.)*.5); d=min(d,(fill-abs(f))*L*22.+.2); }
 if(uGhost>.5){ o=vec4(uInk,al*edge(d)*.5); if(o.a<.01) discard; return; }
 float rim=edge(d-mix(.43,.5,min(seg,1.))); c=mix(c,uLight,edge(d-.66-.12*st)*.55); 
 float g=smoothstep(.55,0.,abs(m-uHead)); c=mix(c,uLight,g*.9);
 o=vec4(mix(uInk,c,rim),al*edge(d)); if(o.a<.01) discard; }`;
class Strip {
  constructor(frag, order, uniforms, o = {}, MAX = 260) {
    this.max = MAX;
    const g = new THREE.BufferGeometry(),
      ix = [];
    g.setAttribute('position', (this.pos = new THREE.BufferAttribute(new Float32Array(MAX * 6), 3)));
    g.setAttribute('aD', (this.dat = new THREE.BufferAttribute(new Float32Array(MAX * 8), 4)));
    this.pos.setUsage(THREE.DynamicDrawUsage);
    this.dat.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < MAX - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(ix);
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: { tN: { value: bristles() }, uBias: { value: 0.03 }, uAlpha: { value: 1 }, ...uniforms },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        ...o,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    this.mesh.layers.set(LAYER);
    this.n = 0;
  }
  start() {
    this.n = 0;
  }
  add(x0, y0, z0, x1, y1, z1, m, seg, k) {
    if (this.n >= this.max) return;
    const i = this.n++,
      p = this.pos.array,
      d = this.dat.array;
    p[i * 6] = x0;
    p[i * 6 + 1] = y0;
    p[i * 6 + 2] = z0;
    p[i * 6 + 3] = x1;
    p[i * 6 + 4] = y1;
    p[i * 6 + 5] = z1;
    d[i * 8] = -1;
    d[i * 8 + 4] = 1;
    d[i * 8 + 1] = d[i * 8 + 5] = m;
    d[i * 8 + 2] = d[i * 8 + 6] = seg;
    d[i * 8 + 3] = d[i * 8 + 7] = k;
  }
  end() {
    this.mesh.visible = this.n > 1;
    this.mesh.geometry.setDrawRange(0, Math.max(0, this.n - 1) * 6);
    this.pos.needsUpdate = this.dat.needsUpdate = true;
  }
}
export { Strip };
const cols = (a) => a.map((h) => ink(h));
/** the least power (0..1, may be more than 1) that carries a ball from a to b at all */
export function needed(a, b, g) {
  const dy = b.y - a.y,
    v = Math.sqrt(Math.max(0, g * (dy + Math.hypot(b.x - a.x, dy, b.z - a.z))));
  if (v <= T.throw.slow) return 0;
  const q = (v - T.throw.slow) / (T.throw.fast - T.throw.slow);
  return q <= 0 ? 0 : Math.pow(q, 1 / T.throw.curve);
}
export class Path {
  constructor(fx) {
    this.fx = fx;
    const C4 = { value: cols([P.white, P.white, P.white, P.white]) };
    this.C4 = C4;
    const u = () => ({
      uC: C4,
      uInk: { value: ink(P.ink) },
      uLight: { value: ink(P.white) },
      uHead: { value: -9 },
      uGhost: { value: 0 },
      uDab: { value: 0.42 },
    });
    this.line = new Strip(lineF, 7, u());
    // the same line where something is in front of it: a few quiet dots, so you know it goes on
    this.ghost = new Strip(lineF, 3, u(), { depthFunc: THREE.GreaterDepth });
    this.ghost.mesh.material.uniforms.uGhost.value = 1;
    this.meshes = [this.line.mesh, this.ghost.mesh];
    this.judge = new Judge({ hits: [] });
    this.off = [V(), V(), V()]; // how far each badge moves to stay clear of the ones before it
    this.sat = []; // which called targets this throw would hit
    this.out = this.lo = this.hi = null;
    this.show = 0;
    this.flip = 0;
    this.dead = null; // how the throw ends badly: 'drop' in the water, 'road' carried off, null
    this.reach = 0; // power needed to get to the point under the reticle
    this.far = null; // 'blocked' or 'short' when the ball does not get to that point first
    this.end = V();
    this.clock = 0;
  }
  /** what would happen if slot let go right now */
  ask(k, dp = 0, dy = 0) {
    const p = k.p,
      g = this.fx.game,
      sim = g.sim,
      // where and when the ball really leaves: you keep moving while the arm swings
      wait = (p.thr || swingOf(p.back) + 1) / 60,
      h = leaveHand(p, p.look);
    const ax = p.aimx - h.x,
      az = p.aimz - h.z;
    return preview(sim.phys, {
      ball: k.b,
      hand: h,
      aim: { x: h.x + ax - az * dy, y: p.aimy, z: h.z + az + ax * dy },
      power: clamp(p.power + dp),
      lob: p.lob || p.back,
      t: sim.t + wait,
      p,
      bounces: 3,
      time: 3.6,
    });
  }
  /** work out the throw being aimed */
  plan(k) {
    const p = k.p,
      cf = this.fx.game.cf,
      o = (this.out = this.ask(k));
    const step = 0.045 / T.throw.fill; // about three ticks of holding on too long
    if ((this.flip ^= 1) || !this.lo) this.lo = this.ask(k, -step, -0.012);
    else this.hi = this.ask(k, step, 0.012);
    this.hi ||= this.lo;
    this.verdict(o, k, cf);
    const h = o.points[0],
      e = o.hits[0];
    this.reach = needed({ x: h[0], y: h[1], z: h[2] }, { x: p.aimx, y: p.aimy, z: p.aimz }, 9.81 * (k.b.grav || 1));
    this.far = null;
    const L = Math.hypot(p.aimx - h[0], p.aimy - h[1], p.aimz - h[2]),
      gap = e ? Math.hypot(p.aimx - e.x, p.aimy - e.y, p.aimz - e.z) : 9;
    if (gap > Math.max(0.7, L * 0.12)) this.far = o.short ? 'short' : 'blocked';
    if (e && this.far === 'blocked' && Math.hypot(e.x - h[0], e.z - h[2]) > L * 0.94) this.far = null; // a high arc coming down beside it
  }
  /** does it do what was called, and does it end somewhere bad? */
  verdict(o, k, cf) {
    const c = k.call,
      j = this.judge;
    this.sat.length = 0;
    if (c && (c.hits.length || c.into)) {
      Object.assign(j, { call: c, i: 0, ground: 0, fail: null, t0: null, last: null, extra: 0, home: false });
      j.strict = this.fx.game.twiceKills;
      j.events.length = j.nears.length = 0;
      for (const h of o.hits) this.sat.push(j.feed(h) === 'hit');
      this.all = j.ready;
    } else this.all = false;
    this.got = c ? j.i : 0;
    this.dead = null;
    const q = o.points[o.points.length - 1];
    if (o.b.wet || cf.danger?.(o.b)) this.dead = 'drop';
    this.deadAt = o.hits.length;
    o.hits.forEach((h, i) => {
      if (!this.dead && takes(cf, h.s, i === o.hits.length - 1 ? o.b : null)) {
        this.dead = 'road';
        this.deadAt = i;
      }
    });
    this.end.set(q[0], Math.max(q[1], (this.fx.game.phys.seaY ?? -99) + 0.05), q[2]);
  }
  update(dt, k, on) {
    const fx = this.fx,
      cam = fx.R.cam,
      eye = cam.position,
      W = fx.world,
      U = this.line.mesh.material.uniforms;
    this.clock += dt;
    this.show = on ? Math.min(1, this.show + dt / 0.14) : Math.max(0, this.show - dt / 0.12);
    if (on) this.plan(k);
    const o = this.out;
    if (!o || this.show <= 0) {
      this.line.n = 0;
      this.line.end();
      this.ghost.mesh.visible = false;
      this.lo = this.hi = null;
      if (!on) this.out = null;
      return;
    }
    // cream. Mint: it does what you called. Red: from here on it is lost
    for (let i = 0; i < 4; i++)
      this.C4.value[i] = ink(this.all ? P.mint : this.dead && i >= this.deadAt ? P.vermilion : P.white);
    // ---- the line. It grows out of the hand the moment you wind up
    const pts = o.points,
      n = Math.max(2, Math.round(pts.length * (on ? smooth(0, 1, this.show) : 1))),
      off = A.copy(k.ball.position).sub(B.set(pts[0][0], pts[0][1], pts[0][2]));
    if (off.lengthSq() > 1) off.set(0, 0, 0);
    let m = 0,
      seg = -1;
    this.line.start();
    const px = fx.px; // one pixel of a 720p picture, one metre away
    for (let i = 0; i < n; i++) {
      const p = pts[i],
        q = pts[Math.min(i + 1, pts.length - 1)],
        r = pts[Math.max(i - 1, 0)];
      const fade = Math.max(0, 1 - i / 9),
        x = p[0] + off.x * fade,
        y = p[1] + off.y * fade,
        z = p[2] + off.z * fade;
      if (i) m += Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]);
      if (p[4] !== seg) {
        seg = p[4];
      }
      D.set(q[0] - r[0], q[1] - r[1], q[2] - r[2]);
      C.set(x, y, z).sub(eye);
      const far = C.length();
      N.crossVectors(D, C).normalize();
      if (!(N.lengthSq() > 0.5)) continue;
      const w = far * px * WIDE[Math.min(seg, 3)] * T.throwfx.line;
      const al = smooth(0.02, 0.12, i / 60 + 0.03) * [1, 0.75, 0.5, 0.35][Math.min(seg, 3)];
      this.line.add(x - N.x * w, y - N.y * w, z - N.z * w, x + N.x * w, y + N.y * w, z + N.z * w, m, seg, al);
    }
    U.uAlpha.value = this.show;
    this.line.end();
    const g = this.ghost;
    g.mesh.geometry = this.line.mesh.geometry;
    g.mesh.visible = this.line.mesh.visible;
    g.mesh.material.uniforms.uAlpha.value = this.show;
    this.spots(o, W, eye);
    if (this.far === 'blocked' && this.show > 0.5) {
      // you pointed there, but something is in the way
      const p = k.p;
      A.set(p.aimx, p.aimy, p.aimz);
      const s = eye.distanceTo(A) * px * 10,
        q = W.put(S.SIGN).col(P.vermilion, P.ink);
      q.cell = 'cross';
      q.p.copy(A);
      q.face = 1;
      q.size = s;
      q.bias = 0.4;
    }
  }
  /** two bounces close together on the screen (a trim and the wall beside it): the later number moves aside, so both can be read */
  part(o, eye, n) {
    const e = this.fx.R.cam.matrixWorld.elements,
      px = this.fx.px * 11 * T.throwfx.spots;
    for (let i = 0; i < n; i++) {
      const p = this.off[i].set(0, 0, 0),
        h = o.hits[i],
        w = Math.hypot(h.x - eye.x, h.y - eye.y, h.z - eye.z) * px;
      for (let j = 0; j < i; j++) {
        const g = o.hits[j],
          q = this.off[j],
          x = h.x + p.x - g.x - q.x,
          y = h.y + p.y - g.y - q.y,
          z = h.z + p.z - g.z - q.z;
        let a = x * e[0] + y * e[1] + z * e[2],
          b = x * e[4] + y * e[5] + z * e[6];
        const d = Math.hypot(a, b),
          need = w * 1.3 * ([1, 0.84, 0.72][i] + [1, 0.84, 0.72][j]) - d;
        if (need <= 0) continue;
        // the way it already lies, or to the right if they are on the same spot
        if (d < w * 0.15) (a = 1), (b = 0);
        else (a /= d), (b /= d);
        p.x += (a * e[0] + b * e[4]) * need;
        p.y += (a * e[1] + b * e[5]) * need;
        p.z += (a * e[2] + b * e[6]) * need;
      }
    }
  }
  /** a number that would lie under the ring you aim with moves along its line until it can be read: the shortest way, forward or back */
  clear(p, pts, t, half) {
    const { fx } = this,
      free = (v) => {
        const u = fx.spot(v, B);
        return !fx.gauge.under(Math.hypot((u.x - 0.5) * fx.W, (u.y - 0.5) * fx.H) / fx.s, half);
      };
    if (free(p)) return;
    const at = pts.findIndex((q) => q[3] >= t);
    for (let n = 1; n < 40; n++)
      for (const i of [at - n, at + n]) {
        const q = pts[i];
        if (q && free(C.set(q[0], q[1], q[2]))) return void p.copy(C);
      }
  }
  /** a small number where it bounces. The first one counts, the ones after it are fainter */
  spots(o, W, eye) {
    const px = this.fx.px,
      n3 = Math.min(o.hits.length, 3);
    this.part(o, eye, n3);
    for (let i = n3 - 1; i >= 0; i--) {
      const h = o.hits[i],
        bad = this.dead === 'road' && i >= this.deadAt,
        born = clamp((this.show * o.points.length - h.t * 60) / 6 + 0.2);
      if (born <= 0) continue;
      A.set(h.x, h.y, h.z);
      const q = W.put(S.SIGN).col(bad ? P.vermilion : this.sat[i] ? P.mint : P.white, P.ink);
      q.cell = bad ? 'road' : String(i + 1);
      q.size = A.distanceTo(eye) * px * BIG[i] * T.throwfx.spots * born;
      q.p.copy(A).add(this.off[i]);
      this.clear(q.p, o.points, h.t, BIG[i] * 0.7);
      q.face = 1;
      q.see = FAINT[i];
      // well in front of its wall, or a window frame beside the spot cuts the number in half
      q.bias = 0.5;
    }
    // the end of a throw that goes in the water
    if (this.dead === 'drop' && this.show > 0.6) {
      const p = this.end,
        s = p.distanceTo(eye) * px * 15,
        q = W.put(S.SIGN).col(P.vermilion, P.ink);
      q.cell = 'drop';
      q.p.copy(p).addScaledVector(UP, s);
      q.face = 1;
      q.size = s;
      q.bias = 0.5;
    }
  }
}
