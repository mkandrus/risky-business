// Everything that makes a hit feel like a hit.
import { THREE } from './render.js';
import { buzz } from './pads.js';
import { clamp, TAU, hex01, pick } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  col = (h, k = 1) => new THREE.Color().setRGB(...hex01(h), THREE.SRGBColorSpace).multiplyScalar(k);
function burstTex(n, inner, sd) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  let s = sd;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.translate(128, 128);
  x.fillStyle = '#fff';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r() * 0.25,
      L = 78 + r() * 46,
      w = 0.05 + r() * 0.06,
      q = inner + r() * 16;
    x.beginPath();
    x.moveTo(Math.cos(a - w) * q, Math.sin(a - w) * q);
    x.lineTo(Math.cos(a) * L, Math.sin(a) * L);
    x.lineTo(Math.cos(a + w) * q, Math.sin(a + w) * q);
    x.fill();
  }
  return new THREE.CanvasTexture(c);
}
function softTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,.9)');
  g.addColorStop(0.6, 'rgba(255,255,255,.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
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
    this.chips = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 0.28),
      new THREE.MeshStandardMaterial({ roughness: 0.7 }),
      N,
    );
    this.chips.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    this.chips.frustumCulled = false;
    this.chips.castShadow = true;
    for (let i = 0; i < N; i++) this.chips.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
    g.add(this.chips);
    this.c = Array.from({ length: N }, () => ({ l: 0 }));
    this.ci = 0;
    const st = softTex();
    this.puffs = Array.from({ length: 26 }, () => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: st, transparent: true, depthWrite: false, opacity: 0 }),
      );
      s.visible = false;
      g.add(s);
      return s;
    });
    this.pi = 0;
    const bt = [burstTex(15, 40, 7), burstTex(22, 52, 91), burstTex(11, 30, 33)];
    this.bursts = Array.from({ length: 10 }, (_, i) => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: bt[i % 3], transparent: true, depthWrite: false, depthTest: false }),
      );
      s.visible = false;
      s.renderOrder = 8;
      g.add(s);
      return s;
    });
    this.bi = 0;
    this.rings = Array.from({ length: 14 }, () => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.8, 1, 48),
        new THREE.MeshBasicMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -5,
        }),
      );
      m.visible = false;
      m.renderOrder = 4;
      g.add(m);
      return m;
    });
    this.ri = 0;
    this.pops = [];
    this.M = new THREE.Matrix4();
    this.Q = new THREE.Quaternion();
    this.host = document.querySelector('#pops');
    this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0.25 : 1;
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
  freeze(s) {
    this.stop = Math.max(this.stop, s);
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
    for (let i = 0; i < count; i++) {
      const q = this.c[this.ci++ % this.N],
        d = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
          .multiplyScalar(2 * spread)
          .add(n)
          .normalize();
      q.p = V(p.x, p.y, p.z).addScaledVector(n, 0.02);
      q.v = d.multiplyScalar(speed * (0.35 + Math.random() * 0.9));
      q.w = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(30);
      q.r = V(Math.random() * 6, Math.random() * 6, 0);
      q.s = size * (0.5 + Math.random());
      q.l = q.L = life * (0.6 + Math.random() * 0.7);
      q.g = p.y - 3;
      q.floor = this.floor?.(p.x, p.y + 0.1, p.z) ?? p.y - 9;
      this.chips.setColorAt((this.ci - 1) % this.N, col(pick(colors)));
    }
    this.chips.instanceColor.needsUpdate = true;
  }
  puff(p, n, count, size, c = '#cfc6b4', op = 0.5) {
    for (let i = 0; i < count; i++) {
      const s = this.puffs[this.pi++ % this.puffs.length];
      s.position.set(p.x, p.y, p.z).addScaledVector(n, 0.06);
      s.u = {
        v: V(Math.random() - 0.5, Math.random() * 0.4, Math.random() - 0.5)
          .multiplyScalar(1.1)
          .addScaledVector(n, 0.8),
        l: 0.42 + Math.random() * 0.25,
        t: 0,
        s: size * (0.6 + Math.random() * 0.7),
        o: op,
      };
      s.material.color.copy(col(c));
      s.visible = true;
    }
  }
  burst(p, size, c = '#ffffff', life = 0.2) {
    const s = this.bursts[this.bi++ % this.bursts.length];
    s.position.set(p.x, p.y, p.z);
    s.material.rotation = Math.random() * TAU;
    s.material.color.copy(col(c, 1.4));
    s.u = { t: 0, l: life, s: size };
    s.visible = true;
  }
  ring(p, n, size, c = '#ffffff', life = 0.38) {
    const m = this.rings[this.ri++ % this.rings.length];
    m.position.set(p.x, p.y, p.z).addScaledVector(n, 0.015);
    m.quaternion.setFromUnitVectors(V(0, 0, 1), n);
    m.material.color.copy(col(c, 1.3));
    m.u = { t: 0, l: life, s: size };
    m.visible = true;
  }
  pop(p, text, cls = '', life = 0.95) {
    const d = document.createElement('div');
    d.className = cls;
    d.textContent = text;
    this.host.append(d);
    this.pops.push({ d, p: V(p.x, p.y, p.z), t: 0, l: life, r: (Math.random() - 0.5) * 14 });
    if (this.pops.length > 8) this.pops.shift().d.remove();
  }
  /** real time, so effects keep moving through hit-stop and slow motion */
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
    u.uSat.value = 1.12 - this.sat * 0.75;
    for (let i = 0; i < this.N; i++) {
      const q = this.c[i];
      if (q.l > 0) {
        q.l -= gdt;
        q.v.y -= 9.8 * gdt;
        q.v.multiplyScalar(Math.exp(-1.2 * gdt));
        q.p.addScaledVector(q.v, gdt);
        if (q.p.y < q.floor + q.s * 0.3 && q.v.y < 0) {
          q.p.y = q.floor + q.s * 0.3;
          q.v.y *= -0.35;
          q.v.x *= 0.6;
          q.v.z *= 0.6;
          q.w.multiplyScalar(0.5);
        }
        q.r.addScaledVector(q.w, gdt);
        const s = q.s * clamp((q.l / q.L) * 3);
        this.Q.setFromEuler(new THREE.Euler(q.r.x, q.r.y, q.r.z));
        this.M.compose(q.p, this.Q, V(s, s, s));
      } else if (q.p) {
        this.M.makeScale(0, 0, 0);
        q.p = null;
      } else continue;
      this.chips.setMatrixAt(i, this.M);
    }
    this.chips.instanceMatrix.needsUpdate = true;
    for (const s of this.puffs)
      if (s.visible) {
        const q = s.u;
        q.t += gdt;
        const a = q.t / q.l;
        if (a >= 1) {
          s.visible = false;
          continue;
        }
        s.position.addScaledVector(q.v, gdt * (1 - a));
        s.scale.setScalar(q.s * (0.35 + a * 1.1));
        s.material.opacity = q.o * (1 - a) ** 1.4;
      }
    for (const s of this.bursts)
      if (s.visible) {
        const q = s.u;
        q.t += dt;
        const a = q.t / q.l;
        if (a >= 1) {
          s.visible = false;
          continue;
        }
        s.scale.setScalar(q.s * (0.45 + 0.75 * (1 - (1 - a) ** 3)));
        s.material.opacity = a < 0.5 ? 1 : 1 - (a - 0.5) * 2;
      }
    for (const m of this.rings)
      if (m.visible) {
        const q = m.u;
        q.t += dt;
        const a = q.t / q.l;
        if (a >= 1) {
          m.visible = false;
          continue;
        }
        m.scale.setScalar(q.s * (0.15 + 0.85 * (1 - (1 - a) ** 2.6)));
        m.material.opacity = (1 - a) ** 1.3;
      }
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
