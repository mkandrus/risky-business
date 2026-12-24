// The camera that follows you, and the replay tape.
// Mixed into Game.prototype by game.js, so `this` is the game.
import { THREE } from './render.js';
import * as Snd from './audio.js';
import { clamp, lerp, damp, smooth, angleDiff } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const Camera = {
  // ---------- camera ----------
  camera(dt, rdt) {
    const c = this.R.cam,
      a = this.me.a,
      L = this.R;
    if (this.mode === 'title') {
      const t = this.t * 0.06;
      const [tp, tl] = this.cf.title_ || [
        [0, 1, 5],
        [0, 1, 0],
      ];
      c.position.set(tp[0] + Math.sin(t) * 0.35, tp[1], tp[2] + Math.cos(t * 0.8) * 0.25);
      c.lookAt(...tl);
      L.setLens(66, 0.62);
      L.u.uTape.value = 0.0;
      return;
    }
    if (this.mode === 'studio' && this.studio) {
      const st = this.studio;
      if (st.baseYaw === undefined) {
        /* Pick the clearest sunlit camera direction around the player so alleys/walls never block the portrait */
        const bestDir = [0, 0.7, -0.7, 1.57, -1.57, Math.PI].reduce(
          (best, ang) => {
            const d = this.phys.ray(
              a.pos.x,
              a.pos.y + 1.2,
              a.pos.z,
              Math.sin(ang),
              0,
              Math.cos(ang),
              3.4,
              this.phys.now,
              0.22,
              'view',
            );
            return d > best.d ? { ang, d } : best;
          },
          { ang: 0, d: -1 },
        );
        st.camAng = bestDir.ang;
        st.baseYaw = bestDir.ang;
      }
      st.yaw = damp(st.yaw, st.targetYaw, 10, rdt);
      a.yaw = a.face = a.heading = st.baseYaw + st.yaw;
      const close = st.view === 'face',
        ang = st.camAng,
        fx = Math.sin(ang),
        fz = Math.cos(ang),
        /* Right vector of camera looking back toward player along (-fx, 0, -fz) is F x Up = (+fz, 0, -fx) */
        rx = fz,
        rz = -fx,
        wantDist = close ? 1.15 : 2.65,
        clear = Math.max(
          0.95,
          this.phys.ray(a.pos.x, a.pos.y + 1.2, a.pos.z, fx, 0, fz, wantDist + 0.35, this.phys.now, 0.22, 'view') -
            0.22,
        ),
        dist = Math.min(wantDist, clear),
        /* Shift camera & target right so the character stands cleanly centered in the clear left half beside #sheet.right */
        shiftR = close ? 0.26 : 0.66 * (dist / wantDist),
        ty = a.pos.y + (close ? 1.56 : 0.96),
        cy = a.pos.y + (close ? 1.6 : 1.16),
        p = V(a.pos.x + fx * dist + rx * shiftR, cy, a.pos.z + fz * dist + rz * shiftR),
        q = V(a.pos.x + rx * shiftR, ty, a.pos.z + rz * shiftR);
      if (!st.camReady) {
        this.cp.copy(p);
        this.ct.copy(q);
        st.camReady = true;
      } else {
        this.cp.lerp(p, 1 - Math.exp(-10 * rdt));
        this.ct.lerp(q, 1 - Math.exp(-11 * rdt));
      }
      c.position.copy(this.cp);
      c.lookAt(this.ct);
      L.setLens(damp(L.lens.fov, close ? 38 : 44, 6, rdt), damp(L.lens.fish, close ? 0.06 : 0.1, 6, rdt));
      return;
    }
    if (this.mode === 'crank' || this.mode === 'meet') {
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
      this.cineCam(c);
      return;
    }
    if (this.sneak?.done > 0) {
      this.sneak.camera(c);
      L.setLens(48, 0.1);
      return;
    }
    if (this.isSpectating?.() && this.match?.cur) {
      const tk = this.match.cur,
        ta = tk.a,
        yaw = (ta.yaw || 0) + (this.net.specYaw ?? 0.45),
        pitch = clamp(this.net.specPitch ?? 0.18, -0.25, 0.9),
        dist = 4.2,
        fx = Math.sin(yaw) * Math.cos(pitch),
        fy = Math.sin(pitch),
        fz = Math.cos(yaw) * Math.cos(pitch),
        focus = V(ta.pos.x, ta.pos.y + 1.25, ta.pos.z);
      if ((tk.st === 'fly' || tk.st === 'loose') && tk.ball.visible) {
        focus.lerp(tk.ball.position, 0.35);
      }
      const rayD = this.phys.ray(focus.x, focus.y, focus.z, fx, fy, fz, dist + 0.3, this.phys.now, 0.2, 'view');
      const d = Math.max(1.2, Math.min(dist, rayD - 0.25));
      const want = V(focus.x + fx * d, Math.max(focus.y + fy * d, ta.pos.y + 0.45), focus.z + fz * d);
      this.cp.lerp(want, 1 - Math.exp(-7 * rdt));
      this.ct.lerp(focus, 1 - Math.exp(-9 * rdt));
      c.position.copy(this.cp);
      c.lookAt(this.ct);
      L.setLens(damp(L.lens.fov, 54, 6, rdt), damp(L.lens.fish, 0.28, 6, rdt));
      return;
    }
    this.lookT = (this.lookT || 0) + rdt;
    const mb = this.me;
    if (this.auto('cam') && mb.st === 'sea' && this.lookT > 0.6 && (this.bird || mb.a.speed < 1)) {
      const q = mb.ball.position;
      this.yaw += angleDiff(this.yaw, Math.atan2(q.x - a.pos.x, q.z - a.pos.z)) * (1 - Math.exp(-3 * rdt));
      this.pitch = damp(
        this.pitch,
        clamp(Math.atan2(q.y - a.pos.y - 1.4, Math.hypot(q.x - a.pos.x, q.z - a.pos.z)), -0.6, 0.9),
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
        this.pitch = damp(this.pitch, clamp(Math.atan2(q.y - a.pos.y - 1.5, D + 2.4) * 0.75, -0.42, 0.6), 3.2 * w, rdt);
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
    } else if (mb.st === 'hand' && mb.a.grab < 1.2 && this.charge < 0 && this.lookT > 0.3)
      this.pitch = damp(this.pitch, 0.02, 3, rdt);
    const aim = this.charge >= 0 || this.editing,
      pk = mb.pk,
      onWall = pk && (pk.mode === 'climb' || pk.mode === 'hang' || pk.mode === 'wallrun' || pk.mode === 'lunge'),
      f = V(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)),
      r = V(-Math.cos(this.yaw), 0, Math.sin(this.yaw)),
      up = V().crossVectors(r, f).normalize(),
      into = onWall && pk.nx !== undefined ? clamp(f.x * pk.nx + f.z * pk.nz, 0, 1) : 0,
      lookAway = smooth(0.25, 0.85, into),
      d = aim ? 1.75 : onWall ? (pk.mode === 'lunge' || pk.mode === 'wallrun' ? 3.5 : 3.25) : pk ? 2.95 : 2.75,
      hh = aim ? 1.6 : onWall ? 1.52 + lookAway * 0.22 : pk ? 1.38 : 1.32,
      side = aim ? 0.52 : onWall ? lerp(0.24, 0.66, lookAway) : pk ? 0.26 : 0.4;
    const o = V(a.pos.x, a.pos.y + hh, a.pos.z).addScaledVector(r, side);
    if (onWall && pk.nx !== undefined) {
      /* Keep pivot clear of wall while allowing over-the-shoulder look-away framing without landing inside the head */
      const off = 0.26 + lookAway * 0.14;
      o.x += pk.nx * off;
      o.z += pk.nz * off;
    }
    /* Keep camera pivot well outside solid geometry (>=0.28m) so r=0.20 sphere-casts never start overlapping a wall */
    const now = this.phys.now;
    const on = this.phys.near(o.x, o.y, o.z, now, 'view');
    if (on.d < 0.28) {
      const push = 0.28 - on.d;
      o.x += on.nx * push;
      o.y += on.ny * push;
      o.z += on.nz * push;
    }
    this.ct.x = damp(this.ct.x, o.x, 16, rdt);
    this.ct.z = damp(this.ct.z, o.z, 16, rdt);
    this.ct.y = damp(this.ct.y, o.y, pk ? 13 : 9, rdt);
    /* Also keep the damped pivot outside walls before sphere-casting (eliminates bStartPenetrating=0 collapses) */
    const cn0 = this.phys.near(this.ct.x, this.ct.y, this.ct.z, now, 'view');
    if (cn0.d < 0.26) {
      const push = 0.26 - cn0.d;
      this.ct.x += cn0.nx * push;
      this.ct.y += cn0.ny * push;
      this.ct.z += cn0.nz * push;
    }
    this.cd = damp(this.cd ?? d, d, 9, rdt);
    /* Primary sphere-cast + 4 frustum whiskers (GDC third-person camera collision) */
    const maxArm = this.cd + 0.22;
    let castX = this.ct.x,
      castY = this.ct.y,
      castZ = this.ct.z,
      castLead = 0;
    const cn1 = this.phys.near(castX, castY, castZ, now, 'view');
    if (cn1.d < 0.24 && cn1.nx * -f.x + cn1.ny * -f.y + cn1.nz * -f.z > 0.05) {
      castLead = 0.08;
      castX -= f.x * castLead;
      castY -= f.y * castLead;
      castZ -= f.z * castLead;
    }
    let bestHit = castLead + this.phys.ray(castX, castY, castZ, -f.x, -f.y, -f.z, maxArm - castLead, now, 0.2, 'view');
    for (const [rx, uy] of [
      [0.22, 0],
      [-0.22, 0],
      [0, 0.16],
      [0, -0.14],
    ]) {
      const wx = castX + r.x * rx + up.x * uy,
        wy = castY + r.y * rx + up.y * uy,
        wz = castZ + r.z * rx + up.z * uy;
      if (this.phys.near(wx, wy, wz, now, 'view').d < 0.16) continue;
      const wh = castLead + this.phys.ray(wx, wy, wz, -f.x, -f.y, -f.z, bestHit - castLead, now, 0.12, 'view');
      if (wh < bestHit) bestHit = wh;
    }
    /* Never clamp above actual ray hit (prevents punching through masonry when orbiting on walls) */
    const safeArm = clamp(bestHit - 0.16, 0.08, this.cd);
    /* Snap in quickly when obstructed, recover smoothly when open */
    this.cArm =
      this.cArm === undefined
        ? safeArm
        : safeArm < this.cArm
          ? damp(this.cArm, safeArm, 36, rdt)
          : damp(this.cArm, safeArm, 9, rdt);
    const arm = Math.min(this.cArm, safeArm);
    this.cp.copy(this.ct).addScaledVector(f, -arm);
    /* Enforce head-sphere clearance during wall-orbit look-away so camera never nests inside character's head */
    if (onWall) {
      const hx = a.pos.x,
        hy = a.pos.y + 1.54,
        hz = a.pos.z;
      const dx = this.cp.x - hx,
        dy = this.cp.y - hy,
        dz = this.cp.z - hz;
      const hd = Math.hypot(dx, dy, dz);
      if (hd < 0.62) {
        const push = 0.62 - hd;
        const rDotN = r.x * pk.nx + r.z * pk.nz;
        const sideSign = Math.abs(rDotN) > 0.12 ? (rDotN >= 0 ? 1 : -1) : dx * r.x + dz * r.z >= 0 ? 1 : -1;
        this.cp.x += (r.x * sideSign * 0.72 + pk.nx * 0.58) * push;
        this.cp.y += 0.25 * push;
        this.cp.z += (r.z * sideSign * 0.72 + pk.nz * 0.58) * push;
      }
    }
    /* No room behind you: look over your head instead of through your shirt */
    this.lift = damp(this.lift || 0, onWall ? 0 : smooth(1.3, 0.55, arm), 14, rdt);
    if (this.lift > 0.01) {
      const top = a.pos.y + 2.02 + Math.max(0, -f.y) * 0.2,
        up = Math.max(0, top - this.cp.y) * this.lift;
      this.cp.y += Math.min(
        up,
        Math.max(0, this.phys.ray(this.cp.x, this.cp.y, this.cp.z, 0, 1, 0, up + 0.3, now, 0, 'view') - 0.24),
      );
    }
    const gy = this.phys.ground(this.cp.x, this.cp.y + 0.3, this.cp.z, now, 'crew');
    this.cp.y = Math.max(this.cp.y, gy + 0.16);
    /* Multi-pass SDF sphere push-out AFTER floor clamp guarantees zero wall/corner/stair-soffit clipping */
    for (let i = 0; i < 4; i++) {
      const cn = this.phys.near(this.cp.x, this.cp.y, this.cp.z, now, 'view');
      if (cn.d >= 0.22) break;
      const push = 0.22 - cn.d;
      this.cp.x += cn.nx * push;
      this.cp.y += cn.ny * push;
      this.cp.z += cn.nz * push;
    }
    c.position.copy(this.cp);
    /* and where even that does not fit, under a low roof: better nobody than the inside of a shirt */
    const by = this.cp.y - a.pos.y,
      inside = !onWall && by > 0.2 && by < 1.8 && Math.hypot(this.cp.x - a.pos.x, this.cp.z - a.pos.z) < 0.34;
    if (inside !== !!this.hidden) a.root.visible = !(this.hidden = inside);
    const t = this.t;
    c.position.x += Math.sin(t * 0.9) * 0.006;
    c.position.y += Math.sin(t * 1.3) * 0.005;
    c.lookAt(c.position.clone().add(f));
    const ff = this.fx.camera(c, t);
    this.fb = damp(this.fb ?? 66, aim ? 56 - this.pw * 4 : 66 + clamp(a.speed - 5) * 4, 9, rdt);
    L.setLens(clamp(this.fb + ff, 30, 100), damp(L.lens.fish, aim ? 0.3 : 0.46, 6, rdt));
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
  /** for one cut of the tape: the angle nearest to `want` with nobody and nothing between the camera and the thrower */
  clearSide(cut, f, who, want, dist) {
    if (cut.side !== undefined) return cut.side;
    const A = f.a[who];
    return (cut.side =
      [0, -0.7, 0.7, -1.4, 1.4, 2.2, -2.2]
        .map((d) => want + d)
        .find((w) => {
          const sx = Math.sin(A[3] + w),
            sz = Math.cos(A[3] + w);
          if (this.phys.ray(A[0], A[1] + 1.1, A[2], sx, 0, sz, dist + 0.2, 0, 0, 'view') < dist + 0.1) return false;
          return f.a.every((q, i) => {
            if (i === who || !f.b[i]) return true;
            const x = q[0] - A[0],
              z = q[2] - A[2],
              on = x * sx + z * sz; // how far along the view they stand, and how far beside it
            return on < -0.3 || on > dist + 0.6 || Math.abs(x * sz - z * sx) > 0.55;
          });
        }) ?? want);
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
