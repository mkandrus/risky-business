// Where the feet are. This is the only part of the animator that thinks in world space, because a foot on the ground belongs to the
// ground, not to the person: while it is planted nothing moves it, and the body has to deal with that.
//
// A foot is always in one of four states:
//   PLANT  on the ground, not moving. It may roll over its heel and toes
//   SWING  going through the air to its next place in a walk or run. How far along it is depends on the distance covered
//   STEP   one step by the clock, when standing: turning round, shifting weight, bracing
//   POSE   wherever the pose says: jumps, slides, kicks
// Whenever a foot changes state it keeps its place and its speed, and the difference to the new path is worked off on the way.
import { v3, set, cpy, clamp, lerp, ease, wrap, damp, RAD } from './math.js';
import { swingAt, stanceAngle } from './gait.js';
export const PLANT = 0,
  SWING = 1,
  STEP = 2,
  POSE = 3;
const out = v3();
const foot = (s, off) => ({
  s, // 1 left, -1 right
  off, // when in the stride it lands
  st: PLANT,
  p: v3(), // the ball of the foot, where it would be if the foot were flat
  v: v3(), // its speed
  yaw: 0,
  pitch: 0, // degrees, heel up
  vp: 0,
  nx: 0, // slope of the ground under it
  nz: 0,
  u0: 0,
  c: v3(), // what is left of the difference to its path
  cv: v3(),
  cp: 0,
  cpv: 0,
  rate: 20,
  cyaw: 0,
  a: v3(), // where a step began
  y0: 0,
  t: 0,
  T: 0.2,
  lift: 0.05,
  roll: 0, // angle a planted foot is asked to have
  old: v3(),
  path: v3(), // the path itself: where, how fast, and the angle
  path3: 0,
  pv: v3(),
  pp: 0,
  late: 0,
  leave: false, // the animator asks it to let go now
  short: 0, // metres the leg fell short of it in the last frame
  slid: 0, // how far it moved while planted: for the tests, always 0
  since: 9, // seconds in this state
  quick: 0,
});
export class Feet {
  constructor() {
    this.L = foot(1, 0);
    this.R = foot(-1, 0.5);
    this.both = [this.L, this.R];
    this.phase = 0;
    this.on = false; // walking or running
    this.first = true;
    this.landed = null; // called with (foot, speed) when one touches down
    this.rest = 9;
    this.fall = 0;
  }
  /** forget everything, stand at home */
  reset(m) {
    for (const f of this.both) {
      this.home(f, m, f.p);
      f.p[1] = m.ground(f.p[0], m.y, f.p[2]);
      f.st = PLANT;
      f.yaw = this.homeYaw(f, m);
      f.pitch = 0;
      set(f.v, 0, 0, 0);
      set(f.c, 0, 0, 0);
      set(f.cv, 0, 0, 0);
      f.cp = f.cyaw = f.vp = 0;
      f.since = 9;
    }
    this.on = false;
    this.first = false;
  }
  /** where the pose wants a foot, in the world */
  home(f, m, o) {
    const w = m.want[f.s > 0 ? 0 : 1],
      s = Math.sin(m.face),
      c = Math.cos(m.face),
      x = f.s * w.out,
      z = w.fwd;
    return set(o, m.x + x * c + z * s, m.y + w.up, m.z - x * s + z * c);
  }
  homeYaw(f, m) {
    return m.face + f.s * m.want[f.s > 0 ? 0 : 1].turn;
  }
  /** the ground may be sloped: lay the foot on it */
  slope(f, m, k) {
    let nx = 0,
      nz = 0;
    if (m.slopes) {
      const e = 0.09,
        [x, , z] = f.p,
        h = m.ground(x, m.y, z),
        a = m.ground(x + e, m.y, z),
        b = m.ground(x, m.y, z + e),
        c = m.ground(x - e, m.y, z),
        d = m.ground(x, m.y, z - e);
      // the edge of a step is not a slope
      if (Math.abs(a - h) < 0.07 && Math.abs(c - h) < 0.07) nx = (c - a) / (2 * e);
      if (Math.abs(b - h) < 0.07 && Math.abs(d - h) < 0.07) nz = (d - b) / (2 * e);
    }
    f.tx = clamp(nx, -0.6, 0.6);
    f.tz = clamp(nz, -0.6, 0.6);
    if (k) {
      f.nx = f.tx;
      f.nz = f.tz;
    }
  }
  plant(f, m, quiet) {
    f.leave = false;
    f.st = PLANT;
    f.since = 0;
    f.p[1] = m.ground(f.p[0], Math.max(m.y, f.p[1] - 0.1), f.p[2]);
    if (Math.abs(f.p[1] - m.y) > 0.5) f.p[1] = m.y;
    set(f.v, 0, 0, 0);
    set(f.c, 0, 0, 0);
    set(f.cv, 0, 0, 0);
    this.slope(f, m);
    if (!quiet && this.landed) this.landed(f, m);
  }
  /** begin a step by the clock */
  step(f, m, T, lift = 0.05) {
    f.leave = false;
    cpy(f.a, f.p);
    f.y0 = f.p[1];
    f.ay = f.yaw;
    f.ap = f.pitch;
    cpy(f.cv, f.v);
    f.cv[1] = clamp(f.v[1], -4, 0.6);
    f.cvp = clamp(f.vp, -700, 700);
    f.st = STEP;
    f.t = f.since = 0;
    f.T = T;
    f.lift = lift;
  }
  /** begin a swing u0 of the way through */
  swing(f, m, u0) {
    f.leave = false;
    f.y0 = f.st === PLANT ? f.p[1] : m.ground(f.p[0], m.y, f.p[2]);
    f.off0 = f.st === PLANT && u0 < (1.6 * this.dph) / (1 - m.g.duty) + 0.01;
    f.st = SWING;
    f.since = 0;
    f.u0 = f.u = u0;
    f.ay = f.yaw;
    f.late = 0;
    f.fresh = 1; // the difference to the path is measured on the first frame
  }
  /** the base of the path: under the hips, on this foot's side */
  under(f, m, o, ahead, wide) {
    const lx = Math.cos(m.face + m.hip),
      lz = -Math.sin(m.face + m.hip);
    // (ux, uz): the way it goes, shorter than 1 while it is turning back, so that a change of mind passes through the middle
    return set(o, m.x + m.ux * ahead + lx * f.s * wide + m.ox, m.y, m.z + m.uz * ahead + lz * f.s * wide + m.oz);
  }
  /**
   * Call begin() first: it moves the stride on.
   * m: x y z face        the body, in the world
   *    vx vz speed        how it moves. dx dz: the way it goes (unit). hip: the hips are turned this far from the face, radians
   *    ox oz              the hips are this far from the middle of the body
   *    g, back            the gait, and whether it goes backwards
   *    want: [{ out up fwd heel turn } x2]   the pose's own feet, metres and radians (heel in degrees)
   *    free               no ground under the feet: do as the pose says
   *    quick              seconds a step may take
   *    ground(x, y, z)    height of the ground
   */
  begin(dt, m) {
    if (this.first) this.reset(m);
    const go = !m.free && m.go;
    // ---- does the body walk? ----
    if (go && !this.on) this.start(m);
    if (!go && this.on && !m.free) this.stop(m);
    this.on = go;
    this.rest = go ? 0 : this.rest + dt;
    this.dph = go ? (m.speed * dt) / m.g.stride : 0;
    // how steeply it goes down, metres per metre: flat is 0. Smooth, though the ground is steps
    const was = this.lastY ?? m.y,
      way = m.speed * dt;
    this.lastY = m.y;
    if (dt > 0) this.fall = damp(this.fall, go && way > 0.004 ? clamp((m.y - was) / way, -1, 0) : 0, 14, dt);
    if (go) this.phase = (this.phase + this.dph) % 1;
  }
  /** after begin(), and after the pose has said what it wants of the feet */
  update(dt, m) {
    const g = m.g,
      go = this.on,
      dph = this.dph;
    for (const f of this.both) {
      cpy(f.old, f.p);
      const op = f.pitch,
        was = f.st;
      f.since += dt;
      if (m.free) this.posed(f, m, dt);
      else if (go) this.walk(f, m, dt, g, dph);
      else this.stand(f, m, dt);
      if (dt > 0) {
        const k = 1 / dt;
        for (let i = 0; i < 3; i++) f.v[i] = (f.p[i] - f.old[i]) * k;
        f.vp = (f.pitch - op) * k;
      }
      if (f.st === PLANT && was === PLANT) f.slid += Math.hypot(f.p[0] - f.old[0], f.p[2] - f.old[2]);
      f.nx = damp(f.nx, f.st === PLANT ? f.tx || 0 : 0, 22, dt);
      f.nz = damp(f.nz, f.st === PLANT ? f.tz || 0 : 0, 22, dt);
    }
  }
  start(m) {
    const g = m.g,
      along = (f) => (f.p[0] - m.x) * m.dx + (f.p[2] - m.z) * m.dz,
      [a, b] = this.both;
    let f;
    // a foot already in the air goes first; else the one that is further behind
    if (a.st !== PLANT || b.st !== PLANT) {
      f = a.st !== PLANT ? a : b;
      const u = clamp(f.st === STEP ? f.t / f.T : 0.3, 0.05, 0.7);
      this.phase = (g.duty + (1 - g.duty) * u + f.off) % 1;
      this.swing(f, m, u);
    } else {
      f = along(a) < along(b) - 0.02 ? a : along(b) < along(a) - 0.02 ? b : m.lead > 0 ? a : b;
      this.phase = (g.duty + 0.02 + f.off) % 1;
      this.swing(f, m, 0);
    }
  }
  stop(m) {
    for (const f of this.both)
      if (f.st === SWING || f.st === POSE) this.step(f, m, clamp(0.26 * (1 - (f.u || 0)), 0.1, 0.24), 0.02);
  }
  walk(f, m, dt, g, dph) {
    const ph = (this.phase - f.off + 1) % 1;
    if (f.st === STEP || f.st === POSE) {
      // from a step or a landing into the stride
      const u = clamp((ph - g.duty) / (1 - g.duty), 0, 1);
      if (ph < g.duty && f.p[1] - m.ground(f.p[0], m.y, f.p[2]) < (f.st === POSE ? 0.17 : 0.05)) this.plant(f, m);
      else this.swing(f, m, ph < g.duty ? 0.75 : u);
    }
    if (f.st === PLANT) {
      const behind = -((f.p[0] - m.x) * m.dx + (f.p[2] - m.z) * m.dz),
        far = Math.hypot(f.p[0] - m.x, f.p[2] - m.z),
        k = Math.min(1, m.body.step), // short legs run out sooner
        other = f === this.L ? this.R : this.L;
      // the leg has run out, by its length or because the hips could not come down any further (f.short, from the animator)
      const over =
        f.leave ||
        (far > 0.6 * k && (behind > 0 || far > 0.75 * k)) ||
        (f.short > 0.004 && behind > 0.3 * k && f.since > 0.02 * k);
      if ((ph >= g.duty && ph < 0.93 && f.since > 0.03) || over) {
        let u = clamp((ph - g.duty) / (1 - g.duty), 0, 0.5);
        if (over && ph < g.duty) {
          // the ground ran out early: move the whole stride on, unless the other foot is in the air and nearly down
          if (other.st === PLANT) this.phase = (g.duty + f.off + 0.001) % 1;
          u = 0;
        }
        this.swing(f, m, u);
      } else {
        const q = ph > 0.9 ? 0 : clamp(ph / g.duty);
        // the heel comes up by the stride, and at the latest when the leg runs out
        const an = m.back ? backAngle(g, q) : stanceAngle(g, q);
        f.pitch = this.towards(
          f.pitch,
          Math.max(an, behind > 0.36 * k ? Math.min((behind - 0.36 * k) * 260, 70) : an),
          dt,
        );
        // twisting on the ball of a planted foot is allowed, but only when the hips insist
        const d = wrap(m.face + m.hip - f.yaw);
        if (Math.abs(d) > 0.6 && f.pitch > -0.5) f.yaw += (d - Math.sign(d) * 0.6) * (1 - Math.exp(-18 * dt));
        return;
      }
    }
    // ---- in the air ----
    f.u = Math.max(
      f.u + (f.fresh ? 0 : dph / (1 - g.duty)),
      (ph - g.duty) / (1 - g.duty) > f.u && ph > g.duty ? (ph - g.duty) / (1 - g.duty) : 0,
    );
    // if its own clock runs late (it was lifted out of turn), hurry
    if (ph < g.duty && f.u < 1 && !f.fresh) f.u += dph * 1.4 + dt * 1.2;
    const u = Math.min(f.u, 1);
    swingAt(out, g, m.back ? 1 - u : u);
    const lift = out[1] * (m.back ? 0.55 : 1),
      p = f.p,
      left = Math.max(0, 1 - u) * (1 - g.duty) * g.stride; // metres the body still covers before this foot lands
    let ahead = m.back ? -out[0] : out[0],
      pitch = m.back ? backAir(u, g) : out[2];
    if (m.back) ahead = lerp(-(g.duty * g.stride - g.lead), g.lead, swingBack(u, g));
    // frames do not fall on the moment of landing: what is beyond it, the body has covered and the foot has not
    if (f.u > 1) ahead -= Math.min(f.u - 1, 0.3) * (1 - g.duty) * g.stride;
    this.under(f, m, set2, ahead, g.wide);
    // height of the ground: up early, down late
    this.under(f, m, set3, g.lead + left, g.wide);
    let gl = m.ground(set3[0], m.y, set3[2]);
    if (Math.abs(gl - m.y) > 0.55) gl = m.y;
    if (f.fresh) f.y1 = gl;
    f.y1 = damp(f.y1, gl, 25, dt);
    let base = f.y1 > f.y0 ? lerp(f.y0, f.y1, ease(0, 0.55, u)) : lerp(f.y0, f.y1, ease(0.35, 1, u));
    // down a stair at a run the body sinks a metre and more during one stride. A foot that waited up there, as it does for a kerb, ended
    // above the hips with its knee through the back: it keeps to the slope, and is not carried so high
    const steep = ease(0.08, 0.3, -this.fall);
    if (steep > 0) base = lerp(base, Math.min(base, m.y + this.fall * ahead * 0.75 + 0.02), steep);
    const y =
      base + lift * (1 - 0.55 * steep) + Math.max(0, f.y1 - f.y0) * 0.35 * Math.sin(Math.PI * Math.min(1, u * 1.15));
    if (f.fresh) {
      f.fresh = 0;
      f.u0 = u;
      if (f.off0) {
        // it left the ground between two frames: compare with the path at the moment it left, not with where the path is now
        const gone = u * (1 - g.duty) * g.stride,
          at = m.back ? swing0(g) : g.lead - g.duty * g.stride,
          q = clamp((ph - dph) / g.duty);
        this.under(f, m, set3, at - gone, g.wide);
        set(f.c, f.old[0] - set3[0], f.old[1] - f.y0, f.old[2] - set3[2]);
        set(f.cv, 0, 0, 0);
        f.cp = f.pitch - (m.back ? backAngle(g, q) : stanceAngle(g, q));
        f.cpv = 0;
      } else {
        // go on as it was going, against the way the path goes here
        const du = dph / (1 - g.duty),
          a0 = ahead,
          y0 = out[1],
          p0 = out[2];
        swingAt(out, g, m.back ? 1 - Math.max(0, u - du) : Math.max(0, u - du));
        const da = m.back ? 0 : (a0 - out[0]) / dt;
        set(f.cv, f.v[0] - m.vx - m.ux * da, f.v[1] - (m.back ? 0 : (y0 - out[1]) / dt), f.v[2] - m.vz - m.uz * da);
        set(f.c, f.old[0] + f.v[0] * dt - set2[0], f.old[1] + f.v[1] * dt - y, f.old[2] + f.v[2] * dt - set2[2]);
        f.cpv = f.vp - (m.back ? 0 : (p0 - out[2]) / dt);
        f.cp = f.pitch + f.vp * dt - pitch;
      }
      // gone by the time it lands, if that leaves any time at all
      f.rate = 5 / Math.max(0.11, ((1 - u) * (1 - g.duty) * g.stride) / Math.max(m.speed, 0.4));
      this.leaving(f, m, g, u, dph, dt);
    } else {
      decay(f.c, f.cv, f.rate, dt);
      const e = Math.exp(-f.rate * dt),
        j = f.cpv + f.rate * f.cp;
      f.cp = (f.cp + j * dt) * e;
      f.cpv = (f.cpv - f.rate * j * dt) * e;
      // should the path itself jump (the gait changes from forwards to backwards, say), take the jump up into the difference
      const jx = f.path[0] + f.pv[0] * dt - set2[0],
        jy = f.path[1] + f.pv[1] * dt - y,
        jz = f.path[2] + f.pv[2] * dt - set2[2],
        jp = f.path3 + f.pp * dt - pitch;
      // short legs at a sprint cover a good part of the path in one frame, and it bends on the way
      const fast = Math.max(0, m.speed - 9) * dt;
      if (Math.hypot(jx, jy, jz) > 0.07 + 2 * dt + 1.2 * fast || Math.abs(jp) > 26 + 900 * dt + 260 * fast) {
        set(f.c, f.c[0] + jx, f.c[1] + jy, f.c[2] + jz);
        f.cp += jp;
        f.rate = Math.min(f.rate, 30);
        this.leaving(f, m, g, u, dph, dt);
        if (u > 0.55) f.late = 0.1;
      } else {
        set(f.pv, (set2[0] - f.path[0]) / dt, (y - f.path[1]) / dt, (set2[2] - f.path[2]) / dt);
        f.pp = (pitch - f.path3) / dt;
      }
    }
    set(f.path, set2[0], y, set2[2]);
    f.path3 = pitch;
    // a leg is only so long: whatever is left of the old path, the foot comes along with the body
    const far = Math.hypot(f.c[0], f.c[2]),
      keep = far > 0.3 ? 1 - (1 - 0.3 / far) * (1 - Math.exp(-22 * dt)) : 1;
    f.c[0] *= keep;
    f.c[2] *= keep;
    // and never up at the hips, where the knee has nowhere to go but backwards: on a steep stair up, height and lift add up to that
    const size = m.body.hip / 0.95,
      top = m.y + 0.42 * size,
      up = Math.max(y + f.c[1], Math.min(f.y0, f.y1, base)),
      high = up > top ? top + 0.1 * size * (1 - Math.exp((top - up) / (0.1 * size))) : up;
    set(p, set2[0] + f.c[0], high, set2[2] + f.c[2]);
    f.pitch = clamp(pitch + f.cp, -35, 115);
    f.yaw = f.ay + wrap(m.face + m.hip + f.s * 0.09 - f.ay) * ease(0, 0.75, u);
    f.late = Math.max(0, f.late - dt);
    if (f.u >= 1 && !f.late) this.plant(f, m);
  }
  /** how fast the path goes from here, so that the next frame can tell a jump in it from the foot simply moving on */
  leaving(f, m, g, u, dph, dt) {
    set(f.pv, m.vx, 0, m.vz);
    f.pp = 0;
    if (m.back) return;
    swingAt(out, g, u);
    const a = out[0],
      y = out[1],
      p = out[2];
    swingAt(out, g, Math.min(1, u + dph / (1 - g.duty)));
    const da = (out[0] - a) / dt;
    set(f.pv, m.vx + m.ux * da, (out[1] - y) / dt, m.vz + m.uz * da);
    f.pp = (out[2] - p) / dt;
  }
  towards(a, b, dt) {
    return b + (a - b) * Math.exp(-55 * dt);
  }
  /** where this foot wants to stand, but not up on a ledge or down a hole: then closer to the body */
  footing(f, m, o) {
    this.home(f, m, o);
    if (m.slopes)
      for (let i = 0; i < 3 && Math.abs(m.ground(o[0], m.y, o[2]) - m.y) > 0.27; i++) {
        o[0] = m.x + (o[0] - m.x) * 0.62;
        o[2] = m.z + (o[2] - m.z) * 0.62;
      }
    return o;
  }
  stand(f, m, dt) {
    const w = m.want[f.s > 0 ? 0 : 1],
      o = f === this.L ? this.R : this.L;
    if (f.st === SWING) this.step(f, m, 0.18, 0.02);
    if (w.up > (f.st === STEP ? 0.03 : 0.012)) return this.posed(f, m, dt, true);
    if (f.st === POSE) {
      // coming down. Right above the ground it simply stands
      const h = f.p[1] - m.ground(f.p[0], m.y, f.p[2]);
      if (h < 0.045) this.plant(f, m);
      else this.step(f, m, clamp(h * 0.6, 0.07, 0.16), 0);
    }
    this.footing(f, m, set2);
    const hy = this.homeYaw(f, m),
      d = Math.hypot(set2[0] - f.p[0], set2[2] - f.p[2]);
    if (f.st === PLANT) {
      // a heel comes up at once and goes down slowly: slapped down, it would pull the hips after it
      f.pitch = w.heel < f.pitch ? w.heel + (f.pitch - w.heel) * Math.exp(-13 * dt) : this.towards(f.pitch, w.heel, dt);
      const da = Math.abs(wrap(hy - f.yaw)),
        urge = d / 0.1 + da / 0.42,
        od =
          Math.hypot(this.footing(o, m, set3)[0] - o.p[0], set3[2] - o.p[2]) / 0.1 +
          Math.abs(wrap(this.homeYaw(o, m) - o.yaw)) / 0.42;
      if (
        urge > (m.quick ? 0.8 : 1) &&
        (o.st === PLANT || (m.quick && o.t > o.T * 0.6)) &&
        !(od > urge && o.st === PLANT) &&
        this.rest > (m.quick ? 0 : 0.1)
      )
        this.step(
          f,
          m,
          m.quick || clamp(0.2 + d * 0.16, 0.2, 0.34) / (1 + Math.min(1.2, Math.abs(m.spin) * 0.25)),
          clamp(0.025 + d * 0.13 + da * 0.02, 0.03, 0.12),
        );
      return;
    }
    // STEP
    f.t += dt;
    const u = clamp(f.t / f.T),
      u2 = u * u,
      u3 = u2 * u,
      e = 3 * u2 - 2 * u3,
      k = (u3 - 2 * u2 + u) * f.T * 0.6; // keeps the speed it began with
    let gy = m.ground(set2[0], m.y, set2[2]);
    if (Math.abs(gy - m.y) > 0.5) gy = m.y;
    const arc = Math.sin(Math.PI * Math.pow(u, 0.85));
    f.p[0] = f.a[0] + (set2[0] - f.a[0]) * e + f.cv[0] * k;
    f.p[2] = f.a[2] + (set2[2] - f.a[2]) * e + f.cv[2] * k;
    // a foot on its way down goes on down, and the ankle goes on turning: a step takes over the speed, not only the place
    const on = (u3 - 2 * u2 + u) * f.T;
    f.p[1] = Math.max(
      Math.min(f.y0, gy),
      lerp(f.y0, gy, gy > f.y0 ? ease(0, 0.6, u) : ease(0.2, 1, u)) + f.lift * arc + f.cv[1] * on,
    );
    f.pitch =
      f.ap * (1 - ease(0, 0.6, u)) +
      f.cvp * on +
      260 * f.lift * Math.sin(Math.PI * clamp(u * 1.5)) * (u < 0.67 ? 1 : 0) -
      70 * f.lift * Math.sin(Math.PI * clamp(u * 2 - 1)) +
      // on tiptoe it lands on tiptoe
      Math.max(0, w.heel) * ease(0.3, 1, u);
    f.yaw = f.ay + wrap(hy - f.ay) * ease(0, 0.9, u);
    if (u >= 1) this.plant(f, m, f.lift < 0.03);
  }
  /** no ground, or not on it: the foot is part of the pose */
  posed(f, m, dt, near) {
    const w = m.want[f.s > 0 ? 0 : 1];
    if (f.st !== POSE) {
      // pushing off: the toes stay on the ground until the leg runs out
      if (f.st === PLANT && m.push > 0 && !near) {
        const reach = Math.hypot(f.p[0] - m.x, m.y + m.body.hip - 0.03 - f.p[1], f.p[2] - m.z);
        if (reach < 0.98 * m.body.leg) {
          f.pitch = Math.min(78, f.pitch + 900 * dt);
          return;
        }
      }
      this.home(f, m, set2);
      set(f.c, f.p[0] - set2[0], f.p[1] - set2[1], f.p[2] - set2[2]);
      set(f.cv, f.v[0] - m.vx, f.v[1] - (m.vy || 0), f.v[2] - m.vz);
      f.cp = f.pitch - w.heel;
      f.cyaw = wrap(f.yaw - this.homeYaw(f, m));
      f.cpv = f.vp;
      f.st = POSE;
      f.since = 0;
      // where it would be by now, had nothing changed
      for (let i = 0; i < 3; i++) f.c[i] += f.v[i] * dt;
      f.cp += f.vp * dt;
    } else {
      // what is left of the old movement dies away
      const W = m.follow || 17,
        E = Math.exp(-W * dt),
        j = f.cpv + W * f.cp;
      decay(f.c, f.cv, W, dt);
      f.cp = (f.cp + j * dt) * E;
      f.cpv = (f.cpv - W * j * dt) * E;
      f.cyaw *= E;
    }
    this.home(f, m, f.p);
    f.p[0] += f.c[0];
    f.p[1] += f.c[1];
    f.p[2] += f.c[2];
    if (near || m.floor) f.p[1] = Math.max(f.p[1], m.ground(f.p[0], m.y, f.p[2]));
    f.pitch = w.heel + f.cp;
    f.yaw = this.homeYaw(f, m) + f.cyaw;
  }
}
/** a difference and its speed, dying away as fast as it can without swinging past */
const decay = (c, v, W, dt) => {
  const E = Math.exp(-W * dt);
  for (let i = 0; i < 3; i++) {
    const j = v[i] + W * c[i];
    c[i] = (c[i] + j * dt) * E;
    v[i] = (v[i] - W * j * dt) * E;
  }
};
const set2 = v3(),
  set3 = v3();
/** going backwards: toes first, then the heel comes down, then the toes let go */
const swing0 = (g) => -(g.duty * g.stride - g.lead),
  backAngle = (g, q) => (q < 0.4 ? 26 * (1 - q / 0.4) ** 2 : q > 0.8 ? -14 * ((q - 0.8) / 0.2) : 0),
  backAir = (u, g) => lerp(-14, 26, ease(0.05, 0.9, u)) + 14 * Math.sin(Math.PI * u) * Math.min(1, g.k + 0.3),
  /** 0..1 along the way, leaving and landing at the speed of the ground */
  swingBack = (u, g) => {
    const r = ((1 - g.duty) * g.stride) / (g.duty * g.stride), // speed at the ends against the way to go
      s2 = u * u,
      s3 = s2 * u;
    return 3 * s2 - 2 * s3 - r * (s3 - 2 * s2 + u) - r * (s3 - s2);
  };
export { RAD };
