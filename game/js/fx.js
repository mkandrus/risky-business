// Small change: chips, dust, bursts and rings anywhere in the game, camera springs and shake, and words that pop up over things.
// The marks are the same painted ones the throw uses (throwfx/marks.js). Nothing here is created after the start.
import { THREE } from './render.js';
import { buzz } from './pads.js';
import { clamp, lerp, TAU, pick } from './util.js';
import { ink } from './throwfx/ink.js';
import { Marks, S } from './throwfx/marks.js';
import { T } from './tuning.js';
const V = () => new THREE.Vector3(),
  A = V(),
  B = V(),
  UP = new THREE.Vector3(0, 1, 0),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  // enough colours are known by name that this never grows past a handful
  darker = new Map(),
  rnd = () => Math.random() - 0.5;
/** the shadow side of a colour: deeper, and turned towards violet rather than towards black */
function shade(h) {
  let c = darker.get(h);
  if (!c) {
    const n = parseInt(h.slice(1), 16),
      f = (v, k, t) => Math.round(lerp(v * k, t, 0.22)),
      r = f((n >> 16) & 255, 0.86, 120),
      g = f((n >> 8) & 255, 0.7, 60),
      b = f(n & 255, 0.92, 190);
    c = '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
    darker.set(h, c);
  }
  return c;
}
const pufft = (m, a, dt) => {
    m.p.addScaledVector(m.vel, dt * (1 - a));
    m.size = m.x0 * (0.4 + 0.75 * (1 - (1 - a) ** 3));
    m.dry = a < 0.3 ? 0 : ((a - 0.3) / 0.7) * 0.98;
  },
  burstt = (m, a) => {
    m.grow = lerp(0.5, 1, 1 - (1 - Math.min(1, a * 2.4)) ** 3);
    m.dry = a < 0.35 ? 0 : (a - 0.35) / 0.65;
  },
  ringt = (m, a) => {
    m.grow = lerp(0.15, 1, 1 - (1 - a) ** 2.6);
    m.k0 = 0.2 * (1 - a) + 0.01;
    m.alpha = 1 - a * a;
  };
export class FX {
  constructor(R, scene) {
    this.R = R;
    this.trauma = 0;
    this.stop = 0;
    this.punch = 0;
    this.sat = 0;
    this.i = [0, 0, 0, 0, 0];
    this.v = [0, 0, 0, 0, 0]; // pitch, yaw, roll, fov, dolly
    const g = (this.g = new THREE.Group());
    scene.add(g);
    const N = (this.N = 220);
    // flecks of dry paint: flat, unlit, two-sided
    this.chips = new THREE.InstancedMesh(
      new THREE.CircleGeometry(0.62, 5),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }),
      N,
    );
    this.chips.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    this.chips.frustumCulled = false;
    M.makeScale(0, 0, 0);
    for (let i = 0; i < N; i++) this.chips.setMatrixAt(i, M);
    this.chips.visible = false;
    g.add(this.chips);
    this.c = Array.from({ length: N }, () => ({
      l: 0,
      L: 1,
      on: false,
      s: 0,
      floor: 0,
      p: V(),
      v: V(),
      w: V(),
      r: V(),
    }));
    this.ci = 0;
    this.marks = new Marks({ cap: 60, now: 1, order: 7 });
    g.add(this.marks.mesh);
    R.cam.layers.enable(3);
    this.pops = [];
    this.host = document.querySelector('#pops');
    this.still = matchMedia('(prefers-reduced-motion:reduce)');
  }
  /** how much the camera may be thrown about */
  get calm() {
    const c = T.throwfx?.calm;
    return c === 'on' || (c !== 'off' && this.still.matches) ? 0.2 : 1;
  }
  kick(p = 0, y = 0, r = 0, f = 0, z = 0) {
    const k = this.calm;
    this.v[0] += p * k;
    this.v[1] += y * k;
    this.v[2] += r * k;
    this.v[3] += f * k;
    this.v[4] += z * k;
  }
  shake(t) {
    this.trauma = Math.min(1, this.trauma + t * this.calm);
  }
  /** the picture holds for a moment. The game underneath never waits */
  freeze(s) {
    this.R.tfx?.pause(s);
  }
  rumble(a, b, ms) {
    buzz(Math.max(a, b));
    try {
      for (const p of navigator.getGamepads?.() || [])
        p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: a, weakMagnitude: b });
      if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(Math.min(60, ms * 0.5));
    } catch {}
  }
  spray(p, n, count, speed, colors, size = 0.018, spread = 0.9, life = 0.8) {
    const floor = this.floor?.(p.x, p.y + 0.1, p.z) ?? p.y - 9,
      far = Math.hypot(p.x - this.R.cam.position.x, p.y - this.R.cam.position.y, p.z - this.R.cam.position.z),
      // never smaller on the screen than about ten pixels across: below that it is only noise
      least = far * (this.R.tfx?.px || 0.0015) * 8;
    count = Math.min(9, Math.ceil(count * 0.4));
    size = Math.max(size * 1.9, least);
    for (let i = 0; i < count; i++) {
      const j = this.ci++ % this.N,
        q = this.c[j];
      q.p.set(p.x, p.y, p.z).addScaledVector(n, 0.02);
      q.v
        .set(rnd(), rnd(), rnd())
        .multiplyScalar(2 * spread)
        .add(n)
        .normalize()
        .multiplyScalar(speed * (0.35 + Math.random() * 0.9));
      q.w.set(rnd(), rnd(), rnd()).multiplyScalar(30);
      q.r.set(Math.random() * 6, Math.random() * 6, 0);
      q.s = size * (0.9 + Math.random() * 0.7);
      q.l = q.L = life * (0.6 + Math.random() * 0.7);
      q.on = true;
      q.floor = floor;
      this.chips.setColorAt(j, ink(pick(colors)));
    }
    this.chips.instanceColor.needsUpdate = true;
  }
  puff(p, n, count, size, c = '#cfc6b4') {
    for (let i = 0; i < count; i++) {
      const m = this.marks.spawn(S.PUFF, 0.4 + Math.random() * 0.25).col(c, shade(c));
      m.p.set(p.x, p.y, p.z).addScaledVector(n, 0.06);
      m.face = 1;
      m.x0 = size * (0.32 + Math.random() * 0.34);
      m.turn = Math.random() * TAU;
      m.vel
        .set(rnd(), Math.random() * 0.4, rnd())
        .multiplyScalar(1.1)
        .addScaledVector(n, 0.8);
      m.bias = 0.1;
      m.move = pufft;
    }
  }
  burst(p, size, c = '#ffffff', life = 0.2) {
    const m = this.marks.spawn(S.STAR, life * 1.5).col('#ffffff', c === '#ffffff' ? '#ffd9a8' : c);
    m.p.set(p.x, p.y, p.z);
    m.face = 1;
    m.size = size * 0.62;
    m.turn = Math.random() * TAU;
    m.k0 = 12;
    m.k1 = 0.55;
    m.bias = 0.6;
    m.move = burstt;
  }
  ring(p, n, size, c = '#ffffff', life = 0.38) {
    const m = this.marks.spawn(S.DISC, life).col(c, shade(c)),
      eye = this.R.cam.position;
    m.p.set(p.x, p.y, p.z).addScaledVector(n, 0.015);
    if (Math.abs(n.y) > 0.7) B.set(p.x - eye.x, 0, p.z - eye.z).normalize();
    else B.copy(UP);
    m.on_(n, size * 1.1, size * 1.1, B);
    m.bias = 0.08;
    m.move = ringt;
  }
  pop(p, text, cls = '', life = 0.95) {
    const d = document.createElement('div');
    d.className = cls;
    d.textContent = text;
    this.host.append(d);
    this.pops.push({ d, p: V().set(p.x, p.y, p.z), t: 0, l: life, r: rnd() * 14 });
    if (this.pops.length > 8) this.pops.shift().d.remove();
  }
  /** dt: the picture's clock. gdt: the game's */
  update(dt, gdt) {
    const k = 210,
      c = 17;
    for (let i = 0; i < 5; i++) {
      this.v[i] += (-k * this.i[i] - c * this.v[i]) * dt;
      this.i[i] += this.v[i] * dt;
    }
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    this.punch = Math.max(0, this.punch - dt * 4.2);
    this.sat = Math.max(0, this.sat - dt * 1.3);
    const u = this.R.u;
    if (u.uPunch) u.uPunch.value = this.punch;
    if (u.uSat) u.uSat.value = 1.12 - this.sat * 0.75;
    let any = false;
    const drag = Math.exp(-1.2 * gdt);
    for (let i = 0; i < this.N; i++) {
      const q = this.c[i];
      if (!q.on) continue;
      any = true;
      q.l -= gdt;
      if (q.l <= 0) {
        q.on = false;
        this.chips.setMatrixAt(i, M.makeScale(0, 0, 0));
        continue;
      }
      q.v.y -= 9.8 * gdt;
      q.v.multiplyScalar(drag);
      q.p.addScaledVector(q.v, gdt);
      if (q.p.y < q.floor + 0.012 && q.v.y < 0) {
        q.p.y = q.floor + 0.012;
        q.v.y *= -0.3;
        q.v.x *= 0.6;
        q.v.z *= 0.6;
        q.w.multiplyScalar(0.5);
      }
      q.r.addScaledVector(q.w, gdt);
      A.setScalar(q.s * clamp((q.l / q.L) * 3));
      this.chips.setMatrixAt(i, M.compose(q.p, Q.setFromEuler(E.set(q.r.x, q.r.y, q.r.z)), A));
    }
    this.chips.visible = any;
    if (any) this.chips.instanceMatrix.needsUpdate = true;
    this.marks.update(dt, this.R.cam);
    for (let i = this.pops.length - 1; i >= 0; i--) {
      const q = this.pops[i];
      q.t += dt;
      const a = q.t / q.l;
      if (a >= 1) {
        q.d.remove();
        this.pops.splice(i, 1);
        continue;
      }
      const s = this.R.project(q.p),
        o = q.t < 0.13 ? 1.9 - 0.9 * (q.t / 0.13) : 1;
      q.d.style.opacity = s.z < 0 ? 0 : a > 0.75 ? (1 - a) * 4 : 1;
      q.d.style.transform = `translate(${clamp(s.x, 0.08, 0.92) * innerWidth}px,${clamp(s.y, 0.1, 0.86) * innerHeight - a * 46}px) translate(-50%,-50%) rotate(${q.r}deg) scale(${o})`;
    }
  }
  /** add the springs and shake onto a camera that has already been placed */
  camera(c, t) {
    const s = this.trauma ** 2,
      n = (f) => Math.sin(t * f) * 0.6 + Math.sin(t * f * 1.73 + 2) * 0.4;
    c.rotateX(this.i[0] + n(47) * s * 0.035);
    c.rotateY(this.i[1] + n(53) * s * 0.035);
    c.rotateZ(this.i[2] + n(41) * s * 0.05);
    c.translateZ(this.i[4]);
    return this.i[3];
  }
}
