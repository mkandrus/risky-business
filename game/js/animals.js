// Cats and gulls. A cat watches your ball like it is a pigeon. A gull sits on its post until you come too close. Who is where: ANIMALS below.
import { LOCAL } from './local.js';
import { THREE, G } from './render.js';
import { Sew } from './sew.js';
import { clamp, smooth, angleDiff, TAU } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const on = [[0, 1]];
const mesh = (f, side = THREE.FrontSide) => {
  const s = new Sew();
  f(s);
  const m = new THREE.Mesh(s.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side }));
  m.castShadow = m.receiveShadow = true;
  return m;
};
class Cat {
  constructor(g, d) {
    Object.assign(this, { g, d, t: Math.random() * 9, turn: 0, up: 0, low: 0, wait: 0 });
    const [a, b] = d.col,
      root = (this.root = new THREE.Group()),
      sit = d.pose !== 'loaf',
      egg = (s, c, r, col = a, seg = 12) => s.egg(c, r, on, { col, seg, rows: 7 });
    root.add(
      mesh((s) => {
        if (sit) {
          egg(s, [0, 0.12, -0.05], [0.095, 0.125, 0.12]);
          egg(s, [0, 0.21, 0.02], [0.072, 0.13, 0.078]);
          egg(s, [0, 0.19, 0.055], [0.045, 0.09, 0.05], b);
          for (const x of [-0.042, 0.042]) {
            s.tube(
              [V(x, 0.2, 0.06), V(x, 0.1, 0.085), V(x, 0.012, 0.09)].map((v) => v.toArray()),
              [0.028, 0.022, 0.02],
              7,
              on,
              { col: a },
            );
            egg(s, [x, 0.014, 0.105], [0.023, 0.016, 0.032], b, 8);
            egg(s, [x * 2.1, 0.05, -0.02], [0.038, 0.06, 0.08]);
          }
        } else {
          egg(s, [0, 0.085, -0.02], [0.1, 0.088, 0.17]);
          egg(s, [0, 0.07, 0.11], [0.075, 0.065, 0.07], b);
          for (const x of [-0.04, 0.04]) egg(s, [x, 0.018, 0.165], [0.025, 0.017, 0.035], b, 8);
        }
      }),
    );
    this.head = mesh((s) => {
      egg(s, [0, 0.03, 0.012], [0.066, 0.056, 0.058], a, 14);
      egg(s, [0, 0.012, 0.055], [0.034, 0.024, 0.024], b, 9);
      egg(s, [0, 0.022, 0.079], [0.008, 0.006, 0.006], '#c9707a', 6);
      for (const x of [-1, 1]) {
        egg(s, [x * 0.027, 0.04, 0.058], [0.0135, 0.014, 0.009], '#d9c24a', 8);
        egg(s, [x * 0.027, 0.04, 0.0655], [0.004, 0.011, 0.004], '#101014', 6);
        s.tube(
          [
            [x * 0.04, 0.066, 0],
            [x * 0.046, 0.09, 0],
            [x * 0.05, 0.112, 0.004],
          ],
          [
            [0.026, 0.012],
            [0.017, 0.008],
            [0.002, 0.002],
          ],
          6,
          on,
          { col: a },
        );
      }
    });
    this.head.position.set(0, sit ? 0.335 : 0.15, sit ? 0.045 : 0.13);
    this.tail = mesh((s) => {
      const p = [];
      for (let i = 0; i < 9; i++) p.push([0.02 * i * i * 0.1, 0.0 + 0.001 * i, -i * 0.036]);
      s.tube(
        p,
        p.map((_, i) => (i > 7 ? 0.008 : 0.019)),
        7,
        on,
        { col: a, up: [0, 1, 0] },
      );
    });
    this.tail.position.set(0, 0.03, sit ? -0.13 : -0.16);
    root.add(this.head, this.tail);
    root.position.set(...d.at);
    root.rotation.y = d.yaw || 0;
    root.scale.setScalar(d.size || 1.15);
    g.R.scene.add(root);
    g.phys.surf.gato ||= { label: 'a cat', mat: 'cloth', call: false, risk: 0 };
    this.at = { x: d.at[0], y: d.at[1], z: d.at[2], yaw: 0, vx: 0, vy: 0, vz: 0 };
    g.phys.addMover({
      id: 'gato',
      crew: true,
      pose: () => ((this.at.y = d.at[1] + this.up), this.at),
      col: [{ t: 'cyl', s: 'gato', c: [0, 0.2, 0], r: 0.13, h: 0.2 }],
    });
  }
  step(dt) {
    const g = this.g,
      p = this.root.position,
      d = this.d;
    this.t += dt;
    let near = 1e9,
      o = null;
    for (const k of g.kids) {
      const s = k.sim;
      if (!s || (k.st !== 'fly' && k.st !== 'loose')) continue;
      const l = Math.hypot(s.x - p.x, s.y - p.y, s.z - p.z);
      if (l < near && l < 12) (near = l), (o = s);
    }
    const me = g.me.a.pos;
    if (!o && Math.hypot(me.x - p.x, me.z - p.z) < 4 && Math.abs(me.y - p.y) < 3)
      o = { x: me.x, y: me.y + 1.4, z: me.z };
    let y = Math.sin(this.t * 0.31) * 0.5,
      x = 0;
    if (o) {
      y = clamp(angleDiff(d.yaw || 0, Math.atan2(o.x - p.x, o.z - p.z)), -1.5, 1.5);
      x = -Math.atan2(o.y - p.y - 0.4, Math.hypot(o.x - p.x, o.z - p.z)) * 0.8;
    }
    const k = 1 - Math.exp(-(o ? 11 : 3) * dt);
    this.turn += (y - this.turn) * k;
    this.head.rotation.set(
      this.head.rotation.x + (clamp(x, -0.8, 0.5) - this.head.rotation.x) * k,
      this.turn,
      0,
      'YXZ',
    );
    /* flat ears and a low back when one comes close, and a small hop if it lands on them */
    this.low += ((near < 0.9 ? 1 : 0) - this.low) * (1 - Math.exp(-14 * dt));
    if (near < 0.3 && this.wait <= 0) (this.v = 2.2), (this.wait = 1.5);
    this.wait -= dt;
    if (this.v || this.up > 0) {
      this.v -= 9.8 * dt;
      this.up = Math.max(0, this.up + this.v * dt);
      if (!this.up) this.v = 0;
    }
    p.y = d.at[1] + this.up;
    this.root.scale.y = (d.size || 1.15) * (1 - 0.22 * this.low);
    this.tail.rotation.set(0.12, Math.sin(this.t * (o ? 5 : 1.1)) * (o ? 0.5 : 0.35) + 0.5, 0);
  }
}
const wing = (s, x) => {
  /* a long bent wing with a grey back and a dark tip */
  const P = [
      [0, 0.02, 0.09],
      [0.22, 0.05, 0.12],
      [0.52, 0.02, 0.0],
      [0.22, 0.045, -0.05],
      [0, 0.02, -0.07],
    ].map((q) => [q[0] * x, q[1], q[2]]),
    c = ['#dfe3e4', '#b7bfc4', '#2a2c30', '#b7bfc4', '#dfe3e4'].map((h) => new THREE.Color(h).toArray()),
    b = s.count;
  P.forEach((p, i) => s.vert(p, [0, 1, 0], c[i], on));
  for (const t of [
    [0, 1, 3],
    [0, 3, 4],
    [1, 2, 3],
  ])
    s.i.push(...t.map((i) => b + i));
};
class Gull {
  constructor(g, at, i) {
    Object.assign(this, { g, at: V(...at), t: i * 2.7, away: 0, i });
    const root = (this.root = new THREE.Group());
    root.add(
      mesh((s) => {
        s.egg([0, 0.13, -0.01], [0.062, 0.062, 0.15], on, { col: '#f4f2ea', seg: 10, rows: 7 });
        s.egg([0, 0.15, -0.06], [0.064, 0.05, 0.13], on, { col: '#aeb7bd', seg: 10, rows: 6 });
        s.egg([0, 0.145, -0.19], [0.03, 0.014, 0.06], on, { col: '#2a2c30', seg: 7, rows: 4 });
        s.egg([0, 0.225, 0.105], [0.042, 0.044, 0.05], on, { col: '#f7f5ee', seg: 10, rows: 6 });
        s.tube(
          [
            [0, 0.18, 0.08],
            [0, 0.22, 0.1],
          ],
          [0.042, 0.038],
          8,
          on,
          { col: '#f7f5ee' },
        );
        s.tube(
          [
            [0, 0.22, 0.145],
            [0, 0.212, 0.2],
          ],
          [0.013, 0.005],
          6,
          on,
          { col: '#e8a63a', up: [1, 0, 0] },
        );
        for (const x of [-1, 1]) {
          s.egg([x * 0.034, 0.234, 0.125], [0.007, 0.008, 0.008], on, { col: '#15161a', seg: 6, rows: 4 });
          s.tube(
            [
              [x * 0.026, 0.08, 0.005],
              [x * 0.026, 0, 0.01],
            ],
            [0.007, 0.006],
            5,
            on,
            { col: '#e8a63a' },
          );
        }
      }),
    );
    this.wings = [1, -1].map((x) => {
      const w = mesh((s) => wing(s, x), THREE.DoubleSide);
      w.position.set(x * 0.045, 0.15, 0);
      root.add(w);
      return w;
    });
    root.position.copy(this.at);
    root.scale.setScalar(1.25);
    this.yaw = root.rotation.y = i * 1.9;
    g.R.scene.add(root);
  }
  step(dt) {
    const g = this.g,
      r = this.root,
      a = this.at;
    this.t += dt;
    const close = (q, d) => Math.hypot(q.x - a.x, q.y - a.y, q.z - a.z) < d;
    const scared = g.kids.some((k) => close(k.a.pos, 2.6) || (k.sim && k.st === 'fly' && close(k.sim, 1.5)));
    if (!this.away) {
      const fold = 1;
      for (const [k, w] of this.wings.entries()) {
        w.rotation.set(0, (k ? -1 : 1) * 1.32 * fold, (k ? 1 : -1) * 0.25);
        w.scale.set(0.62, 1, 0.8);
      }
      r.rotation.y = this.yaw + (Math.sin(this.t * 0.4) > 0.55 ? 0.5 : 0) * Math.sin(this.t * 0.9);
      if (scared) {
        this.away = 0.001;
        this.turn = Math.random() * TAU;
      }
      return;
    }
    /* up, once or twice round the bay, and back when the coast is clear */
    this.away += dt;
    const T = 15 + this.i * 1.5,
      u = this.away / T;
    if (u >= 1) {
      if (scared) this.away = T * 0.55;
      else {
        this.away = 0;
        r.position.copy(a);
        r.rotation.set(0, this.yaw, 0);
        return;
      }
    }
    const w = Math.min(this.away / T, 1),
      k = smooth(0, 0.16, w) * (1 - smooth(0.82, 1, w)),
      ang = this.turn + w * TAU * 2,
      R = 7 + this.i,
      x = a.x + (Math.cos(ang) * R + 4) * k,
      y = a.y + (4.5 + this.i * 0.6 + Math.sin(ang * 1.3) * 0.9) * k,
      z = a.z + (Math.sin(ang) * R + 9) * k,
      dx = x - r.position.x,
      dz = z - r.position.z;
    if (Math.hypot(dx, dz) > 1e-4) r.rotation.y += angleDiff(r.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 6);
    r.rotation.z = 0.3 * k;
    r.position.set(x, y, z);
    const flap =
      Math.sin(this.t * (w < 0.2 || w > 0.85 ? 19 : 11)) *
      (w < 0.2 || w > 0.85 || Math.sin(this.t * 0.9) > 0 ? 0.6 : 0.07);
    for (const [j, q] of this.wings.entries()) {
      q.rotation.set(0, 0, (j ? -1 : 1) * (flap + 0.12));
      q.scale.set(1.15, 1, 1);
    }
  }
}
/** gulls far out, going round and round: one draw for all of them */
function flock(g, { n = 9, at = [8, 6, 70], r = 16 }) {
  const m = new THREE.InstancedMesh(
      mesh(
        (s) => (
          wing(s, 1), wing(s, -1), s.egg([0, 0.01, 0], [0.05, 0.05, 0.16], on, { col: '#f4f2ea', seg: 6, rows: 4 })
        ),
      ).geometry,
      new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }),
      n,
    ),
    o = new THREE.Object3D(),
    where = (i, t) => {
      const a = t * (0.2 + (i % 4) * 0.025) * (i % 3 ? 1 : -1) + i * 2.4;
      return [
        at[0] + Math.cos(a) * (r + (i % 5) * 4) + Math.sin(a * 2.1 + i) * 3,
        at[1] + (i % 4) * 2 + Math.sin(a * 1.7 + i) * 1.8,
        at[2] + Math.sin(a) * (r * 0.8 + (i % 3) * 5),
      ];
    };
  m.frustumCulled = false;
  g.R.scene.add(m);
  m.onBeforeRender = () => {
    const t = G.time.value;
    for (let i = 0; i < n; i++) {
      o.position.set(...where(i, t));
      o.lookAt(...where(i, t + 0.2));
      o.rotateZ((i % 3 ? -1 : 1) * 0.3);
      const f = Math.sin(t * 8 + i) * clamp(Math.sin(t * 0.6 + i * 2) * 2);
      o.scale.set(1.7, 1.7 + f * 6, 1.7);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  };
}
export class Animals {
  constructor(g) {
    const A = ANIMALS[g.place.name] || LOCAL[g.place.name]?.animals;
    this.all = [];
    if (!A) return;
    for (const d of A.cats || []) this.all.push(new Cat(g, d));
    (A.gulls || []).forEach((p, i) => this.all.push(new Gull(g, p, i)));
    for (const f of A.flocks || []) flock(g, f);
    this.g = g;
  }
  step(dt) {
    if (!this.all.length || dt <= 0) return;
    const c = this.g.R.cam.position;
    this.n = (this.n || 0) + 1;
    this.all.forEach((a, i) => {
      const far = a.root.position.distanceToSquared(c) > 700;
      if (!far) a.step(dt);
      else if ((this.n + i) % 6 === 0) a.step(dt * 6);
    });
  }
}
// cats: at (x, y of what they sit on, z), yaw, col [fur, chest], pose 'sit' or 'loaf'.  gulls: the posts they sit on.  flocks: far out
const ANIMALS = {
  bangkok: {
    cats: [
      { at: [9.2, 7.89, -11.2], yaw: 0.4, col: ['#d9b48c', '#3a2a22'], pose: 'loaf' } /* on the warm fan */,
      { at: [16.2, 0.62, -5.75], yaw: 0.5, col: ['#c9772f', '#f1dcc0'] } /* on the temple porch */,
      { at: [-24.35, 0.06, -4.6], yaw: 1.3, col: ['#2a2a30', '#e8e4da'], pose: 'loaf' } /* in the tyre shop */,
      { at: [-13.4, 6.62, -17.9], yaw: 2.4, col: ['#e8e4da', '#8d8a86'] } /* behind the washing */,
    ],
  },
  valparaiso: {
    cats: [
      { at: [-9.3, 0.735, 17.4], yaw: -1.2, col: ['#c9772f', '#f1dcc0'] },
      { at: [-2.95, -10.2, 31.95], yaw: 1.9, col: ['#2a2a30', '#e8e4da'] },
      { at: [-7.6, 7.4, -7.12], yaw: 0.1, col: ['#8d8a86', '#d8d4cc'], pose: 'loaf' },
    ],
    gulls: [
      [-1.6, -9.375, 36.05],
      [14.2, -9.375, 36.05],
      [20.2, -9.375, 36.05],
      [10.8, -9.3, 38.5],
    ],
    flocks: [{ n: 10, at: [10, 5, 66], r: 15 }],
  },
  /* the big ginger one on the balcony is part of the town. These two only visit */
  perugia: {
    cats: [
      { at: [5.2, 7.36, 11.6], yaw: 0.4, col: ['#2a2a30', '#e8e4da'], pose: 'loaf' },
      { at: [-12.3, -2.98, 24.2], yaw: -2.9, col: ['#8d8a86', '#d8d4cc'] },
    ],
  },
};
