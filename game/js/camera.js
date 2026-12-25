// The camera that follows you, and the replay tape.
// Mixed into Game.prototype by game.js, so `this` is the game.
import { THREE } from './render.js';
import * as Snd from './audio.js';
import { clamp, lerp, damp, smooth, angleDiff } from './util.js';
import { Rig, lookPast, veils, gone } from './camrig.js';
import { launchFrom } from './sim/throw.js';
import { k as stat } from './sim/stats.js';
import { veil, fade } from './veil.js';
import { loose, finder, covers } from './loose.js';
import { MOVE } from './sim/state.js';
import { SIGS } from './sim/signature.js';
import { airborne } from './sim/mover.js';
import { T } from './tuning.js';
import { stageCam } from './ui/stage.js';
let live = null;
/**
 * For anybody who wants to show something: import { camera } from './camera.js'
 *   const shot = camera.request({ from, to, look, fov, priority, blend, maxTime, slot })   see Rig.request in camrig.js
 *   shot.end(0.2)      blend back early.      shot.alive     still on screen?
 *   camera.yield()     everybody out
 */
export const camera = {
  request: (o) => live?.request(o) || { alive: false, end() {} },
  yield: (s) => live?.yield(s),
  get rig() {
    return live;
  },
};
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const Camera = {
  // ---------- camera ----------
  camera(dt, rdt) {
    const c = this.R.cam,
      a = this.me.a,
      L = this.R;
    if (this.stage) {
      this.rigOff = 'cut';
      return stageCam(this, c, rdt);
    }
    if (this.mode === 'title') {
      this.rigOff = 'glide';
      const t = this.t * 0.06;
      const [tp, tl, out] = this.cf.title_ || [
        [0, 1, 5],
        [0, 1, 0],
      ];
      c.position.set(tp[0] + Math.sin(t) * 0.35, tp[1], tp[2] + Math.cos(t * 0.8) * 0.25);
      c.lookAt(...tl);
      // only what has been drawn before can fade, so not in the first pictures
      if (out && (this.shots = (this.shots || 0) + 1) > 3) {
        this.posts ||= this.ready();
        veil.show((this.loose || []).filter((t) => t.name === out && (t.w = 1)));
      }
      L.setLens(66, 0.62);
      L.u.uTape.value = 0.0;
      return;
    }
    if (this.mode === 'crank' || this.mode === 'meet') {
      this.rigOff = 'glide';
      const D = this.world.disp,
        p = D.localToWorld(V(this.mode === 'meet' ? 0.1 : 0.35, 0.98, 0.98)),
        q = D.localToWorld(V(0.03, this.mode === 'meet' ? 0.74 : 0.82, 0.1));
      this.cp.lerp(p, 1 - Math.exp(-5 * rdt));
      this.ct.lerp(q, 1 - Math.exp(-6 * rdt));
      c.position.copy(this.cp);
      c.lookAt(this.ct);
      L.setLens(damp(L.lens.fov, 44, 4, rdt), damp(L.lens.fish, 0.12, 4, rdt));
      return;
    }
    if (this.cine) {
      this.rigOff = 'cut';
      this.cineCam(c);
      return;
    }
    if (this.sneak?.done > 0) {
      this.rigOff = 'cut';
      this.sneak.camera(c);
      L.setLens(48, 0.1);
      return;
    }
    this.lookT = (this.lookT || 0) + rdt;
    const mb = this.me;
    if (this.auto('cam') && mb.st === 'sea' && this.lookT > 0.6 && (this.bird || mb.a.speed < 1)) {
      const q = mb.ball.position;
      this.yaw += angleDiff(this.yaw, Math.atan2(q.x - a.pos.x, q.z - a.pos.z)) * (1 - Math.exp(-3 * rdt));
      this.pitch = damp(
        this.pitch,
        clamp(Math.atan2(q.y - a.pos.y - 0.8 * mb.p.tall, Math.hypot(q.x - a.pos.x, q.z - a.pos.z)), -0.6, 0.9),
        3,
        rdt,
      );
    }
    if (this.auto('cam') && (mb.st === 'fly' || mb.st === 'loose') && this.lookT > 0.22 && mb.sim && mb.tt > 0.15) {
      const q = mb.ball.position,
        dx = q.x - a.pos.x,
        dz = q.z - a.pos.z,
        D = Math.hypot(dx, dz);
      if (D > 0.9) {
        const w = smooth(0.9, 3, D);
        this.yaw += angleDiff(this.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-4.2 * w * rdt));
        this.pitch = damp(
          this.pitch,
          clamp(Math.atan2(q.y - a.pos.y - 0.86 * mb.p.tall, D + 2.4) * 0.75, -0.42, 0.6),
          3.2 * w,
          rdt,
        );
      }
    } else if (
      (this.match?.last || this.save.auto)?.watch &&
      this.match &&
      this.match.cur !== mb &&
      this.lookT > 0.9 &&
      mb.st === 'hand'
    ) {
      const q = this.match.cur,
        t = q.st === 'fly' ? q.ball.position : q.a.pos,
        b = q.a.pos,
        x = lerp(b.x, t.x, 0.4) - a.pos.x,
        z = lerp(b.z, t.z, 0.4) - a.pos.z;
      if (Math.hypot(x, z) > 0.8) this.yaw += angleDiff(this.yaw, Math.atan2(x, z)) * (1 - Math.exp(-2.6 * rdt));
      this.pitch = damp(this.pitch, 0.06, 3, rdt);
    } else if (this.auto('cam') && mb.st === 'hand' && mb.a.grab < 1.2 && this.charge < 0 && this.lookT > 0.3)
      // level again after following a ball up. Only for those who asked for the camera to be turned for them
      this.pitch = damp(this.pitch, 0.02, 3, rdt);
    this.follow(c, dt, rdt);
  },
  /** the everyday camera: see camrig.js for what it does and why */
  follow(c, dt, rdt) {
    const L = this.R,
      p = this.me.p,
      a = this.me.a.pos,
      b = this.me.b,
      rig =
        (live =
        this.rig ||=
          new Rig(...['view', 'sight'].map((m) => (x, y, z) => this.phys.near(x, y, z, this.phys.now, m, true)))),
      k = rdt > 0 ? dt / rdt : 0, // slow motion slows the body, not the camera
      air = airborne(p),
      ground = p.mode === MOVE.GROUND || p.mode === MOVE.SLIDE || p.mode === MOVE.LAND || p.mode === MOVE.ROLL,
      posts = (this.posts ||= this.ready()),
      s = (this.rigIn ||= { wall: null, ball: null, w: {} });
    s.x = a.x;
    s.y = a.y;
    s.z = a.z;
    s.vx = (p.vx + p.mvx) * k;
    s.vz = (p.vz + p.mvz) * k;
    s.vy = (ground ? p.slope * Math.hypot(p.vx, p.vz) : p.vy) * k;
    s.yaw = this.yaw;
    s.pitch = this.pitch;
    s.aim = this.charge >= 0 || this.editing;
    s.power = this.charge >= 0 ? this.pw : 0;
    s.speed = Math.hypot(p.vx, p.vz);
    s.run = T.move.run * stat(p.sSpeed, 'speed');
    s.sprint = T.move.sprint * stat(p.sSpeed, 'speed');
    // hanging and pulling yourself up you really go somewhere: the picture comes along, or it would be left behind inside the wall
    s.air = air && p.mode !== MOVE.HANG && p.mode !== MOVE.MANTLE;
    s.top = s.aim && !this.editing && this.charge > 0.03 && this.aim ? this.apex() : null;
    s.hand = this.save.shoulder === 'left' ? -1 : 1;
    s.low = p.low;
    s.tall = p.tall;
    s.arm = this.me.a.an?.fit.left ? -1 : 1;
    s.wall = p.mode === MOVE.WALLRUN ? s.w : null;
    s.w.nx = p.wx;
    s.w.nz = p.wz;
    // a ball on a rope goes up over the top of the picture: it is followed
    s.up = this.me.st === 'fly' && SIGS[b.sig]?.id === 'anchor' ? this.me.ball.position : null;
    s.ball = this.me.st === 'fly' && b.tt > 0.2 && !this.editing ? this.me.ball.position : null;
    // coming back from the ball machine, a guard or the title: glide from wherever the picture was
    if (this.rigOff) {
      const f = c.getWorldDirection(V());
      Object.assign(rig.out, { x: c.position.x, y: c.position.y, z: c.position.z });
      rig.snap();
      const from = c.position.clone(),
        look = from.clone().addScaledVector(f, 2.5);
      if (this.rigOff === 'glide')
        rig.request({
          from,
          look,
          fov: L.lens.fov,
          fish: L.lens.fish,
          blend: { in: 0.001, out: 0.55 },
          maxTime: 0.56,
          priority: -1,
        }).k = 1;
      this.rigOff = null;
    }
    const o = rig.update(rdt, s);
    c.position.set(o.x, o.y, o.z);
    const cp = Math.cos(o.pitch);
    c.lookAt(o.x + Math.sin(o.yaw) * cp, o.y + Math.sin(o.pitch), o.z + Math.cos(o.yaw) * cp);
    if (o.roll) c.rotateZ(o.roll);
    this.clearView(o, rig.asks.length > 0, rdt);
    const body = [a.x, rig.py.x + 0.6 * p.tall, a.z];
    const l = covers(this.loose, o, body, rdt, posts); // first: it tells the posts about each other
    veil.show([...l, ...veils(posts, o, body, rdt)]);
    this.cp.copy(c.position);
    this.ct.set(o.x + Math.sin(o.yaw) * cp * 2, o.y + Math.sin(o.pitch) * 2, o.z + Math.cos(o.yaw) * cp * 2);
    const ff = this.fx.camera(c, this.t);
    L.setLens(clamp(o.fov + ff, 30, 100), o.fish);
  },
  /** once for each place: everybody and everything that may have to fade gets ready for it */
  ready() {
    for (const k of this.kids) for (const r of [k.a.root, k.ball]) r.userData.actor = true;
    this.loose = loose(this.phys); // first: posts are what is left
    return veil(this.R.r, this.R.scene, lookPast(this.phys), this.loose, finder(this.phys, this.loose));
  },
  /** nobody but you is ever inside the lens, or between it and you */
  clearView(cam, tight, dt) {
    for (const k of this.kids) {
      if (k === this.me) {
        if (k.gone) this.shown(k);
        continue;
      }
      const at = k.a.pos,
        to = gone(at, cam, this.me.a.pos, tight),
        was = k.gone || 0;
      // eased, but never late for the glass itself
      k.gone = Math.max(gone(at, cam, null, tight), damp(was, to, to > was ? 26 : 9, dt));
      const far = Math.hypot(at.x - cam.x, at.z - cam.z);
      fade(k.a.root, k.gone, far);
      // their ball goes with them only while it is in their hand
      fade(k.ball, /fly|loose|sea|mouth/.test(k.st) ? 0 : k.gone, far);
    }
  },
  /** as if nobody had ever been in the way */
  shown(k) {
    k.gone = 0;
    fade(k.a.root, 0);
    fade(k.ball, 0);
  },
  allShown() {
    for (const k of this.kids) this.shown(k);
    veil.show([]);
  },
  /** the highest point of the throw being wound up */
  apex() {
    const b = launchFrom({ ...this.me.b }, this.aimHand(), this.aim.p, this.pw, this.lob || this.back, 0),
      g = 9.81 * (b.grav || 1);
    if (!(b.vy > 0)) return null;
    const t = b.vy / g;
    return { x: b.x + b.vx * t, y: b.y + (b.vy * t) / 2, z: b.z + b.vz * t };
  },
  // ---------- replay: like handing the tape to a friend ----------
  record() {
    if (!this.recK) return;
    const w = this.world;
    this.rec.push({
      t: this.t,
      wt: w.t,
      b: this.kids.map((k) => [
        k.ball.position.x,
        k.ball.position.y,
        k.ball.position.z,
        k.ball.quaternion.x,
        k.ball.quaternion.y,
        k.ball.quaternion.z,
        k.ball.quaternion.w,
        k.ball.visible ? 1 : 0,
      ]),
      a: this.kids.map((k) => k.a.snapshot()),
      hit: this.recK.hitAt,
    });
    this.recK.hitAt = null;
    if (this.rec.length > 720) this.rec.shift();
  },
  /** keep: a label from tapeLabel(), if this one goes on the shelf */
  replay(keep) {
    if (this.rec.length < 40 || this.charge >= 0 || this.editing || this.ui.open || this.me.pend) return;
    this.keys = {};
    const R = this.rec,
      k = this.kids.indexOf(this.recK);
    this.mode = 'replay';
    this.rigOff = 'cut';
    this.allShown();
    const h = R.map((f, i) => (f.hit ? { i, p: f.hit } : null)).filter(Boolean),
      end = R.length - 1;
    const cuts = [{ a: 0, k: 'hand' }];
    h.slice(0, 3).forEach((q) => {
      const s = Math.max(0, q.i - 26);
      /* always leave room to end on the catch */ if (s > cuts[cuts.length - 1].a + 30 && s < end - 100)
        cuts.push({ a: s, k: 'wall', p: q.p });
    });
    if (end - 75 > cuts[cuts.length - 1].a + 25) cuts.push({ a: end - 75, k: 'catch' });
    // the still for the label is the catch
    this.rp = { f: 0, cuts, k, end, wt: this.world.t, shotAt: end - 26 };
    if (keep) this.keepTape(keep);
    Snd.sfx.tape();
    this.ui.tape(true);
    this.world.highlight({});
    this.world.ring.visible = this.world.pin.visible = false;
  },
  /**
   * for one cut of the tape: the angle nearest to `want` with nobody and nothing between the camera and the thrower. The camera keeps
   * its side for the whole cut, so everybody's way until its end counts. A short time in the way is allowed
   */
  clearSide(cut, f, who, want, dist) {
    if (cut.side !== undefined) return cut.side;
    const film = [f],
      p = this.rp;
    if (p?.cuts?.includes(cut)) {
      const to = p.cuts[p.cuts.indexOf(cut) + 1]?.a ?? p.end;
      for (let i = cut.a; i < to; i += 6) film.push(this.rec[i]);
    }
    const free = (w, f) => {
      const A = f.a[who],
        sx = Math.sin(A[3] + w),
        sz = Math.cos(A[3] + w);
      if (this.phys.ray(A[0], A[1] + 1.1, A[2], sx, 0, sz, dist + 0.2, 0, 0, 'view') < dist + 0.1) return false;
      return f.a.every((q, i) => {
        if (i === who || !f.b[i]) return true;
        const x = q[0] - A[0],
          z = q[2] - A[2],
          on = x * sx + z * sz; // how far along the view they stand, and how far beside it
        return on < -0.3 || on > dist + 0.6 || Math.abs(x * sz - z * sx) > 0.55;
      });
    };
    let least = Infinity;
    for (const d of [0, -0.7, 0.7, -1.4, 1.4, 2.2, -2.2]) {
      // a face for most of the cut is better than a back for all of it
      const n = film.filter((q) => !free(want + d, q)).length / film.length + Math.abs(d) * 0.2;
      if (n < least) {
        least = n;
        cut.side = want + d;
      }
    }
    return cut.side;
  },
  replayStep(dt) {
    const p = this.rp,
      R = this.rec,
      c = this.R.cam;
    let q = p.cuts[0];
    for (const x of p.cuts) if (p.f >= x.a) q = x;
    const near = p.cuts.some((x) => x.k === 'wall' && Math.abs(p.f - x.a - 26) < 12) || p.f > p.end - 28;
    p.f += dt * 60 * (near ? 0.32 : 0.8);
    if (p.f >= p.end) return this.endReplay();
    const f = R[Math.floor(p.f)],
      n = R[Math.min(p.end, Math.floor(p.f) + 1)],
      u = p.f % 1;
    this.world.t = f.wt;
    this.world.update(0);
    this.kids.forEach((k, i) => {
      k.a.restore(f.a[i]);
      const a = f.b[i],
        b = n.b[i];
      k.ball.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u));
      k.ball.quaternion.set(a[3], a[4], a[5], a[6]);
      k.ball.visible = !!a[7];
    });
    const B = this.kids[p.k].ball.position,
      A = f.a[p.k],
      look = V();
    if (q.k === 'hand') {
      const y = A[3] + this.clearSide(q, f, p.k, 0.9, 1.5);
      c.position.set(A[0] + Math.sin(y) * 1.5, A[1] + 0.38, A[2] + Math.cos(y) * 1.5);
      look.set(lerp(A[0], B.x, 0.45), lerp(A[1] + 1.25, B.y, 0.45), lerp(A[2], B.z, 0.45));
      this.R.setLens(84, 0.92);
    } else if (q.k === 'wall') {
      const d = V(A[0] - q.p[0], 0, A[2] - q.p[2]).normalize(),
        s = V(-d.z, 0, d.x);
      c.position
        .set(q.p[0], Math.max(q.p[1] - 0.5, A[1] + 0.28), q.p[2])
        .addScaledVector(d, 0.75)
        .addScaledVector(s, 0.65);
      look.copy(B);
      this.R.setLens(82, 0.9);
    } else {
      const y = A[3] + this.clearSide(q, f, p.k, 0.35, 1.35);
      c.position.set(A[0] + Math.sin(y) * 1.35, A[1] + 0.32, A[2] + Math.cos(y) * 1.35);
      look.set(lerp(A[0], B.x, 0.3), lerp(A[1] + 1.2, B.y, 0.35), lerp(A[2], B.z, 0.3));
      this.R.setLens(88, 0.96);
    }
    const m = this.phys.near(c.position.x, c.position.y, c.position.z);
    if (m.d < 0.2) c.position.add(V(m.nx, m.ny, m.nz).multiplyScalar(0.2 - m.d));
    if (this.rq === q) {
      this.rl.lerp(look, 1 - Math.exp(-14 * dt));
    } else {
      this.rq = q;
      this.rl = look.clone();
    }
    c.lookAt(this.rl);
    this.R.u.uTape.value = 1;
    const s = p.f / 60;
    this.ui.tape(
      true,
      `${new Date(p.old ? p.tape.id : Date.now()).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()}  0:0${Math.floor(s)}:${String(Math.floor((s % 1) * 30)).padStart(2, '0')}${p.old ? `\n${p.tape.title}` : ''}`,
    );
  },
  endReplay() {
    this.mode = 'play';
    this.world.t = this.rp.wt;
    this.R.u.uTape.value = 0;
    this.ui.tape(false);
    Snd.sfx.tape();
    for (const k of this.kids) k.ball.visible = k.st !== 'none';
    this.rq = null;
    if (this.rp.old) {
      this.tapeOver(this.kids[this.rp.k]);
      this.shelf();
    }
  },
};
