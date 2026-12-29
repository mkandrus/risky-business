// The ball in the air: a thin trail, and one mark that says how to catch it.
//
// The mark lies on the ground. The dot is where to stand. The ring closes on the dot; when it is there, close your hands. In the good
// moment both turn mint. When the mark is out of the picture there is one arrow at the edge of the screen instead, and when there is
// nothing to catch yet and the ball itself is out of the picture, that arrow points at the ball. Never more than the trail and one
// of these at a time.
import { THREE } from '../render.js';
import { stepBall, catchDist } from '../sim/throw.js';
import { ABILITIES } from '../sim/abilities.js';
import { BALL } from '../sim/state.js';
import { T } from '../tuning.js';
import { Judge } from '../shots.js';
import { clamp, damp, lerp, smooth } from '../util.js';
import { ink, P } from './ink.js';
import { S, BRUSH } from './marks.js';
import { Strip } from './path.js';
import { MOST } from '../net/clean.js';
const V = () => new THREE.Vector3(),
  A = V(),
  B = V(),
  C = V(),
  D = V(),
  E = V(),
  F = V(),
  N = V(),
  UP = new THREE.Vector3(0, 1, 0),
  LONG = 34, // points in the trail of a signature throw
  SHORT = 20, // and of any other
  LEAD = 1.0; // seconds before the catch that the ring starts to close
/** what a special ball leaves behind it: [light, dark] */
export const TINT = {
  boomerang: [P.mint, P.jade],
  sticky: [P.mint, P.olive],
  feather: [P.white, P.lilac],
  comet: [P.sky, P.cobalt],
  slam: [P.pink, P.plum],
  hop: [P.butter, P.jade],
  magnet: [P.lilac, P.pink],
  mirror: [P.white, P.sky],
};
// vD: side, metres, which colour (0 slow .. 2 fast), 1 at the ball .. 0 at the end
const trailF = /* glsl */ `precision highp float; in vec4 vD; out vec4 o; ${BRUSH}
uniform vec3 uC[6],uInk; uniform float uAlpha,uSeed,uRim;
void main(){ float k=vD.w,s=vD.x; float st=texture(tN,vec2(vD.y*.10+uSeed,s*.16+uSeed)).g; float d=1.-abs(s)+(st-.5)*.3; d-=smoothstep(.75,0.,k)*(st*1.35+.15); 
 float q=clamp(vD.z+(st-.5)*.5,0.,2.); int i=int(q+.5); vec3 c=mix(uC[i+3],uC[i],edge(s+(uRim>0.?.62:.15)+(st-.5)*(uRim>0.?.4:.9))); if(uRim>0.) c=mix(uInk,c,edge(d-uRim)); o=vec4(c,uAlpha*edge(d)); if(o.a<.01) discard; }`;
class Trail {
  constructor() {
    this.h = new Float32Array(LONG * 4);
    this.n = 0;
    this.on = 0;
  }
  make(fx, slot) {
    this.C = { value: [0, 1, 2, 3, 4, 5].map(() => ink(P.cream)) };
    this.strip = new Strip(
      trailF,
      6,
      { uC: this.C, uSeed: { value: slot * 0.37 }, uInk: { value: ink(P.ink) }, uRim: { value: 0 } },
      {},
      LONG,
    );
    this.strip.mesh.material.uniforms.uBias.value = 0;
    fx.group.add(this.strip.mesh);
  }
  /** cream, or the colour of a special ball. colour: a signature throw leaves its thrower's behind it */
  dye(kind, colour) {
    this.strip.mesh.material.uniforms.uRim.value = colour ? 0.15 : 0.4;
    if (colour) {
      const c = this.C.value;
      for (let i = 0; i < 6; i++) c[i] = ink(i < 3 ? colour : P.white);
      return;
    }
    const t = TINT[ABILITIES[kind]?.id],
      c = this.C.value;
    for (let i = 0; i < 6; i++) c[i] = ink(t ? t[0] : P.white);
  }
}
export class Flight {
  constructor(fx) {
    this.fx = fx;
    this.trails = Array.from({ length: MOST }, () => new Trail());
    this.b = {};
    this.j = new Judge({ hits: [] });
    this.at = -1; // the tick of the catch being pointed at, so it does not wander while you run to it
    this.spot = V();
    this.shown = 0;
    // for you: is there a catch, where, in how many seconds; and if you stay where you are, from when until when you could
    this.plan = { on: false, x: 0, y: 0, z: 0, t: 0, d: 0, v: 0, in: -1, out: -1, need: 0, dead: null };
    this.hot = false;
    this.edge = Array.from({ length: MOST }, () => ({ on: false, x: 0, y: 0 }));
  }
  reset(slot) {
    const t = this.trails[slot];
    t.n = 0;
    if (slot === this.fx.me?.slot) {
      this.at = -1;
    }
  }
  /**
   * Follow the ball ahead with the real throw code. ready: called targets still to hit come first. The answer has the shape the
   * footwork help in loop.js expects: { x, y, z, t, d, v }
   */
  look(k) {
    const g = this.fx.game,
      phys = g.sim.phys,
      p = k.p,
      b = Object.assign(this.b, k.b),
      o = this.plan,
      j = Object.assign(this.j, {
        call: k.judge?.call || this.none,
        i: k.judge?.i || 0,
        ground: k.judge?.ground || 0,
        fail: null,
        last: null,
        strict: !!k.judge?.strict,
      }),
      tick = g.sim.tick,
      loose = b.mode === BALL.LOOSE;
    j.events.length = j.nears.length = 0;
    o.on = false;
    o.in = o.out = -1;
    o.dead = null;
    if (!this.hit) this.hit = (e) => void this.j.feed(e);
    let first = -1,
      keep = false;
    const x0 = p.x,
      z0 = p.z;
    for (let i = 1; i <= 210; i++) {
      stepBall(phys, b, 1 / 60, this.hit, null, p);
      if (b.wet) {
        o.dead = 'drop';
        break;
      }
      if (j.fail) break;
      const t = i / 60,
        ok = loose || (j.ready && (b.n > 0 || (b.tt > 1.2 && !j.call.hits.length)));
      if (!ok) continue;
      const near = catchDist(p, b) <= (loose ? T.catch.loose : T.catch.sure);
      if (near && o.in < 0) o.in = t;
      if (!near && o.in >= 0 && o.out < 0) o.out = t;
      const h = b.y - p.y;
      if (keep || h < 0.4 || h > 1.75 || b.vy > 2.6) {
        if (keep && o.out > 0) break;
        continue;
      }
      const d = Math.hypot(b.x - x0, b.z - z0);
      if (d > 0.5 + 4.6 * Math.max(0, t - 0.05)) continue;
      const mine = Math.abs(tick + i - this.at) < 2;
      if (first < 0 || mine) {
        first = i;
        o.on = true;
        o.x = b.x;
        o.y = b.y;
        o.z = b.z;
        o.t = t;
        o.d = d;
        o.v = Math.hypot(b.vx, b.vy, b.vz);
        // nothing better will come if this is the one already on the ground, or if there was none
        if (mine || this.at < tick) keep = true;
      }
      if (i > this.at - tick + 2 && first > 0) keep = true;
    }
    this.at = o.on ? tick + first : -1;
    if (o.in >= 0 && o.out < 0) o.out = 9;
    return o.on ? o : null;
  }
  /** the ribbon of paint behind a ball */
  trail(k, dt, power) {
    const fx = this.fx,
      t = this.trails[k.slot],
      b = k.b,
      p = k.ball.position,
      fly = b.mode === BALL.FLY || (b.mode === BALL.LOOSE && Math.hypot(b.vx, b.vy, b.vz) > 2.5),
      h = t.h;
    if (t.leaps !== (t.leaps = k.put?.leaps)) t.n = 0; // they changed places: no ribbon from here to there
    if (fly && k.ball.visible) {
      if (!t.strip) t.make(fx, k.slot);
      const sig = fx.sig.loud(k);
      if (!t.n || sig !== t.sig) t.dye(b.kind, sig ? fx.sig.colour(k, fx.sig.move(k)) : null);
      t.sig = sig;
      const v = Math.hypot(b.vx, b.vy, b.vz);
      // out of one place and into another (portal): the paint does not cross the gap
      if (t.n && Math.hypot(p.x - h[0], p.y - h[1], p.z - h[2]) > 2) t.n = 0;
      if (!t.n || Math.hypot(p.x - h[0], p.y - h[1], p.z - h[2]) > 0.012) {
        h.copyWithin(4, 0, (LONG - 1) * 4);
        h[0] = p.x;
        h[1] = p.y;
        h[2] = p.z;
        h[3] = clamp((v - 5) / 5, 0, 2);
        t.n = Math.min(sig ? LONG : SHORT, t.n + 1);
      }
      t.on = 1;
    } else if (t.n) {
      t.n = Math.max(0, t.n - Math.max(1, Math.round(dt * 150)));
    }
    if (!t.strip) return;
    const s = t.strip,
      eye = fx.R.cam.position;
    s.start();
    let m = 0;
    N.set(0, 1, 0);
    // nothing of it is painted where the ball is on the picture, also when it flies straight away from you
    const ballFar = E.copy(p).sub(eye).length(),
      big = k.ball.scale.x,
      // it begins at the edge of the ball as it is drawn
      clear = t.sig ? Math.max(big * 1.1, ballFar * fx.px * 3.5) : big;
    E.divideScalar(ballFar);
    for (let i = 0; i < t.n; i++) {
      const a = Math.max(0, i - 1) * 4,
        c = Math.min(t.n - 1, i + 1) * 4,
        x = h[i * 4],
        y = h[i * 4 + 1],
        z = h[i * 4 + 2];
      D.set(h[a] - h[c], h[a + 1] - h[c + 1], h[a + 2] - h[c + 2]);
      C.set(x, y, z).sub(eye);
      const far = C.length(),
        L = D.length(),
        aside = E.distanceTo(F.copy(C).divideScalar(far)) * ballFar;
      B.crossVectors(D, C);
      // seen end-on the ribbon has no side: keep the last one
      if (B.length() > 0.12 * L * far) N.copy(B).normalize();
      if (i) m += Math.hypot(x - h[a], y - h[a + 1], z - h[a + 2]);
      const f = 1 - i / (t.sig ? LONG : SHORT),
        w =
          (t.sig ? Math.max(Math.min(big * 0.8, 0.36), far * fx.px * 15) : Math.max(b.r * 0.4, far * fx.px * 3)) *
          Math.pow(f, t.sig ? 0.6 : 0.8) *
          smooth(clear, clear * (t.sig ? 1.7 : 1.25), aside) *
          lerp(0.6, 1, power) *
          (t.fat || 1);
      s.add(x - N.x * w, y - N.y * w, z - N.z * w, x + N.x * w, y + N.y * w, z + N.z * w, m, h[i * 4 + 3], f);
    }
    s.end();
  }
  update(dt, k, on) {
    const fx = this.fx,
      o = this.plan,
      ball = k.ball.position,
      p = k.p;
    const fly = on && (k.st === 'fly' || k.st === 'loose') && k.sim && !k.gift && !k.tossed,
      // a signature throw: the name, the person, the ball, and nothing else to look at. The ring comes back for the catch itself
      calm = fly && fx.sig.busy(k),
      go = fly && !calm && o.on && !k.judge?.call.sac && (k.st === 'fly' || Math.hypot(k.b.vx, k.b.vy, k.b.vz) > 2);
    this.shown = calm ? 0 : clamp(this.shown + (go ? dt * 8 : -dt * 9));
    // how long until your hands should close, standing where you are; or if that never works, at the spot
    const t = o.in >= 0 ? o.in : o.t,
      hot = fly && k.st === 'fly' && o.in >= 0 && o.in <= T.catch.buffer && p.catchCd <= 0;
    if (hot && !this.hot) fx.sound?.ready();
    this.hot = hot;
    this.t = t;
    const there = Math.hypot(o.x - p.x, o.z - p.z) < 0.62;
    if (this.shown > 0) {
      const gy = fx.game.phys.ground(o.x, Math.max(o.y, p.y + 0.5), o.z, fx.game.phys.now, 'crew'),
        y = Math.max(gy, -90) + 0.02;
      if (go) {
        if (this.spot.distanceToSquared(A.set(o.x, y, o.z)) > 2.2 || this.shown < 0.2) this.spot.copy(A);
        else this.spot.lerp(A, 1 - Math.exp(-14 * dt));
      }
      this.mark(dt, there);
    } else if (fly) {
      // nothing to run to yet
      const u = fx.spot(ball);
      if (this.outside(u, 0.02)) this.pointer(k, u, dt, hot);
      else this.edge[k.slot].on = false;
    }
  }
  /** beyond the edge of the picture, or so close to it that you would not see it. u: from fx.spot */
  outside(u, m) {
    return u.z < 0 || u.x < m || u.x > 1 - m || u.y < m || u.y > 1 - m;
  }
  /** the one mark: a dot where to stand, a ring that closes on it. No wider than it must be to be read */
  mark(dt, there) {
    const fx = this.fx,
      at = this.spot,
      eye = fx.R.cam.position,
      k = fx.me,
      s = fx.s,
      u = fx.spot(at),
      hot = this.hot,
      px = eye.distanceTo(at) * fx.px, // metres in one pixel of a 720 picture, over there
      dot = Math.max(0.045, px * 5),
      open = Math.max(0.26, px * 30),
      r = lerp(dot * 1.9, open, clamp(this.t / LEAD)),
      size = open * 1.2;
    if (!there && this.outside(u, 0.03)) return void this.pointer(k, u, dt, hot);
    this.edge[k.slot].on = false;
    const q = (there ? fx.over : fx.world).put(S.LINE).col(hot ? P.mint : P.white, P.ink);
    q.grow = r / size;
    q.k0 = hot ? 4 : 2.5;
    q.k1 = (hot ? dot * 1.3 : dot) / size;
    q.see = this.shown;
    if (there) {
      // you stand on it: over your shoes, and never below the picture when you look up at the ball
      let x = u.x * fx.W,
        y = (1 - u.y) * fx.H;
      const low = (30 + (0.5 * open) / px) * s;
      if (u.z < 0 || y < low) {
        x = fx.spot(A.set(k.p.x, k.p.y + 1, k.p.z)).x * fx.W;
        y = low;
      }
      q.at(x, y, (size / px) * s, (size / px) * s * 0.5);
    } else {
      // from low down a ring on the ground is only a line: it leans towards you a little
      C.copy(eye).sub(at).normalize();
      N.copy(UP).lerp(C, 0.3).normalize();
      q.p.copy(at);
      q.on_(N, size, size, B.set(-C.x, 0, -C.z).normalize());
      q.bias = 0.3;
    }
  }
  /** a ball you cannot see: an arrow at the edge of the screen, the shortest way to turn. Slides round the edge, never jumps */
  pointer(k, u, dt, hot = false) {
    const fx = this.fx,
      s = fx.s,
      e = this.edge[k.slot],
      dx = (u.x - 0.5) * fx.W * u.z,
      dy = (0.5 - u.y) * fx.H * u.z,
      an = u.z < 0 && Math.abs(dy) < Math.abs(dx) * 0.2 ? Math.atan2(-0.25 * Math.abs(dx), dx) : Math.atan2(dy, dx),
      // along the edge of a box, not a circle: as far out of the way as it can be
      f = Math.min(
        (fx.W / 2 - 40 * s) / Math.max(1e-3, Math.abs(Math.cos(an))),
        (fx.H / 2 - 40 * s) / Math.max(1e-3, Math.abs(Math.sin(an))),
      ),
      tx = fx.W / 2 + Math.cos(an) * f,
      ty = fx.H / 2 + Math.sin(an) * f;
    e.x = e.on ? damp(e.x, tx, 18, dt) : tx;
    e.y = e.on ? damp(e.y, ty, 18, dt) : ty;
    e.on = true;
    const q = fx.over.put(S.SIGN).col(hot ? P.mint : P.white, P.ink);
    q.cell = 'chev';
    q.at(e.x, e.y, 13 * s, 13 * s, Math.atan2(e.y - fx.H / 2, e.x - fx.W / 2));
  }
  /** somebody else's throw, on their turn: only where it is */
  other(k, dt) {
    const u = this.fx.spot(k.ball.position);
    if (this.outside(u, 0.02)) this.pointer(k, u, dt);
    else this.edge[k.slot].on = false;
  }
}
Flight.prototype.none = {
  hits: [],
  back: false,
  spin: false,
  air: false,
  jump: false,
  into: null,
  sac: false,
  free: false,
};
