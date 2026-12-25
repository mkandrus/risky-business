// A dog's body: flat painted colours, bones and gaits. What it wants is decided in the simulation; this only draws. Nothing is a recorded
// clip. A planted paw stays where it is on the ground until it lifts, and the legs reach for it, so no dog slides.
//
//   await dogsReady            the sculpted dogs (game/data/dogs.bin, made by tools/dog/bake.js)
//   d = new DogBody('ichi')    d.root is what to add to the scene
//   d.place(x, y, z, yaw)      put it there at once; then every picture: d.pos, d.yaw, d.v (metres a second), d.pose, d.update(dt)
import { THREE } from '../render.js';
import { clamp, damp, lerp, smooth, angleDiff, TAU } from '../util.js';
import { paint } from '../paint.js';
import { LOOKS } from './looks.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  Q = () => new THREE.Quaternion(),
  X = V(1, 0, 0),
  Y = V(0, 1, 0),
  Z = V(0, 0, 1);
const LEGS = ['HL', 'FL', 'HR', 'FR'];
/* where in the stride each paw comes down (hind left, front left, hind right, front right), and how much of the stride it stays down */
const GAITS = {
  walk: { off: [0, 0.25, 0.5, 0.75], duty: 0.64 },
  trot: { off: [0, 0.5, 0.5, 0], duty: 0.45 },
  gallop: { off: [0, 0.58, 0.1, 0.48], duty: 0.29 },
  bound: { off: [0, 0.47, 0.03, 0.51], duty: 0.31 },
};
let shapes = null;
/** the file is small and the same for every place: fetched once */
export const dogsReady = (async () => {
  try {
    const s = (await fetch(new URL('../../data/dogs.bin', import.meta.url))).body.pipeThrough(
        new DecompressionStream('deflate-raw'),
      ),
      buf = await new Response(s).arrayBuffer(),
      n = new DataView(buf).getUint32(0, true),
      head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))),
      from = Math.ceil((4 + n) / 4) * 4,
      get = (T, [at, len]) => new T(buf, from + at, len);
    shapes = {};
    for (const d of head.dogs) {
      const look = LOOKS[d.id],
        C = head.parts.map((p) => new THREE.Color(look[p])),
        /* from 64 on: 64 steps through a row of colours, for a stain that fades */
        fade = (a) => {
          const R = look[head.ramps[(a >> 6) - 1]],
            t = ((a & 63) / 63) * (R.length - 1),
            i = Math.min(R.length - 2, Math.floor(t));
          return new THREE.Color(R[i]).lerp(new THREE.Color(R[i + 1]), t - i);
        },
        A = get(Uint8Array, d.A),
        c = new Float32Array(A.length * 3),
        g = new THREE.BufferGeometry(),
        set = (k, a, size, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, size, norm));
      A.forEach((a, i) => (C[a] ||= fade(a)).toArray(c, i * 3));
      set(
        'position',
        Float32Array.from(get(Int16Array, d.P), (v) => v / 1e4),
        3,
      );
      set('normal', get(Int8Array, d.N), 3, true);
      set('color', c, 3);
      set(
        'ao',
        Float32Array.from(get(Uint8Array, d.AO), (v) => v / 255),
        1,
      );
      set('skinIndex', get(Uint8Array, d.J), 4);
      set('skinWeight', get(Uint8Array, d.K), 4, true);
      g.setIndex(new THREE.BufferAttribute(get(Uint16Array, d.F), 1));
      shapes[d.id] = { g, joints: d.joints, lid: d.lid, bones: head.bones };
    }
    return shapes;
  } catch (e) {
    console.warn('The dogs could not be loaded', e);
    return null;
  }
})();
let coat = null; // one material for both: the colours are in the corners
const HEAD = new Set('head jaw tongue lidL lidR foldL foldR eyeL eyeR earL earL2 earR earR2 browL browR'.split(' '));
const STAND = {
  hy: 0,
  cy: 0,
  hz: 0,
  cz: 0,
  roll: 0,
  curl: 0,
  arch: 0,
  np: 0,
  hp: 0,
  hr: 0,
  jaw: 0,
  tongue: 0,
  tail: 0,
  wag: 0.25,
  wf: 1.2,
  ear: 0,
  lid: 0,
  sink: 0,
};
/* poses in shares of the leg length. feet: where each paw goes from its place under the body, [out, up, ahead], and up only counts when it is lifted */
const POSES = {
  stand: {},
  sit: {
    hy: -0.62,
    cy: 0.03,
    hz: 0.16,
    np: -0.12,
    feet: { HL: [0.12, 0, 0.62], HR: [0.12, 0, 0.62], FL: [0, 0, -0.05], FR: [0, 0, -0.05] },
  },
  lie: { hy: -0.63, cy: -0.6, feet: { HL: [0.18, 0, 0.45], HR: [0.18, 0, 0.45], FL: [0, 0, 0.8], FR: [0, 0, 0.8] } },
  belly: {
    roll: Math.PI,
    np: 0.75,
    jaw: 0.5,
    tongue: 0.8,
    wag: 0.8,
    wf: 2.4,
    ear: -0.4,
    air: { HL: [0.35, 0.42, 0.15], HR: [0.35, 0.42, 0.15], FL: [0.05, 0.5, 0.15], FR: [0.05, 0.42, 0.25] },
  },
  bow: {
    cy: -0.55,
    hy: 0.06,
    np: -0.5,
    jaw: 0.5,
    tongue: 0.6,
    wag: 1.1,
    wf: 3.4,
    ear: 0.6,
    feet: { FL: [0.1, 0, 0.75], FR: [0.1, 0, 0.75], HL: [0, 0, -0.1], HR: [0, 0, -0.1] },
  },
  stretch: {
    cy: -0.5,
    hy: 0.1,
    np: -0.9,
    jaw: 0.9,
    lid: 0.8,
    ear: -0.7,
    wag: 0.1,
    feet: { FL: [0, 0, 1.0], FR: [0, 0, 0.9], HL: [0, 0, -0.25], HR: [0, 0, -0.2] },
  },
  sniff: { np: 1.0, cy: -0.08, tail: -0.1, ear: 0.3, wag: 0.35, wf: 1.6 },
  dig: { cy: -0.3, hy: 0.05, np: 0.75, tail: 0.5, wag: 0.8, wf: 3, ear: 0.4 },
  point: { np: 0.25, tail: 0.35, wag: 0, ear: 1, cz: 0.08, air: { FR: [0, 0.42, 0.12] } },
  guilty: { cy: -0.1, hy: -0.12, np: 0.55, ear: -1, tail: -1, wag: 0.12, wf: 1.8, lid: 0.35 },
  scratch: {
    hy: -0.62,
    hz: 0.16,
    np: -0.1,
    hr: 0.5,
    lid: 0.6,
    feet: { HR: [0.12, 0, 0.62], FL: [0, 0, 0], FR: [0.1, 0, 0] },
    air: { HL: [0.5, 0.75, 0.75] },
  },
  timid: { cy: -0.12, hy: -0.2, np: 0.3, ear: -1, tail: -1, wag: 0, air: { FR: [0, 0.4, 0.1] } },
  tug: {
    cy: -0.32,
    hy: -0.12,
    hz: -0.25,
    cz: -0.2,
    np: -0.1,
    jaw: 0.25,
    wag: 1,
    wf: 3.6,
    ear: 0.3,
    feet: { FL: [0.1, 0, 0.5], FR: [0.1, 0, 0.5], HL: [0.1, 0, 0.1], HR: [0.1, 0, 0.1] },
  },
  pant: {
    hy: -0.63,
    cy: -0.6,
    jaw: 0.95,
    tongue: 1,
    wag: 0.5,
    wf: 1.6,
    feet: { HL: [0.3, 0, 0.35], HR: [0.3, 0, 0.35], FL: [0.05, 0, 0.8], FR: [0.05, 0, 0.8] },
  },
  lean: { np: -0.15, lid: 0.75, ear: -0.6, wag: 0.9, wf: 2.4, jaw: 0.35, tongue: 0.5, curl: 0.2 },
};
const _m = new THREE.Matrix4(),
  _v = V(),
  _q = Q();
export class DogBody {
  constructor(id) {
    const d = shapes[id],
      c = LOOKS[id];
    Object.assign(this, {
      id,
      c,
      t: Math.random() * 9,
      ph: Math.random(),
      pos: V(),
      vis: true,
      yaw: 0,
      spin: 0,
      v: 0,
      body: { ...STAND },
      pose: 'stand',
      extra: {},
      gait: 'walk',
      off: [...GAITS.walk.off],
      duty: 0.64,
      gz: [0, 0],
      look: null,
      gaze: [0, 0],
      blink: 1,
      bark: 0,
      shake: 0,
      lift: 0,
      deep: 0,
      acc: V(),
      last: V(),
      sway: V(),
      tilt: 0,
      size: c.size || 1,
      lap: 0,
      shut: 0,
      foot: null,
    });
    const J = (this.J = Object.fromEntries(Object.entries(d.joints).map(([k, v]) => [k, V(...v)])));
    this.eye = d.lid;
    this.root = new THREE.Group();
    this.flip = new THREE.Group();
    this.root.add(this.flip);
    this.root.scale.setScalar(this.size);
    this.b = d.bones.map((n) => {
      const b = new THREE.Bone();
      b.name = n;
      b.matrixAutoUpdate = false;
      this.flip.add(b);
      return b;
    });
    this.i = Object.fromEntries(d.bones.map((n, i) => [n, i]));
    this.rest = d.bones.map((n) => (J[n] || J.head).clone());
    const sk = new THREE.Skeleton(
      this.b,
      this.rest.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)),
    );
    this.sphere = new THREE.Sphere(V(), 0.75);
    const m = (this.mesh = new THREE.SkinnedMesh(
      d.g,
      (coat ||= paint({ vertexColors: true, kind: 'hair', brush: 0, rim: 0, pale: true, alone: true })),
    ));
    m.name = 'dog-' + id;
    m.bind(sk, new THREE.Matrix4());
    m.castShadow = m.receiveShadow = true;
    m.boundingSphere = this.sphere;
    m.computeBoundingSphere = () => {};
    this.flip.add(m);
    this.sk = sk;
    /* leg lengths, and where each paw stands under the body */
    this.leg = {};
    for (const n of LEGS) {
      const [a, b, k, p] = [...'abcd'].map((q) => J[n + q]);
      this.leg[n] = {
        a: b.distanceTo(a),
        b: k.distanceTo(b),
        m: p.clone().sub(k),
        home: V(p.x, 0, p.z),
        up: p.y,
        reach: b.distanceTo(a) + k.distanceTo(b),
        front: n[0] === 'F',
        s: Math.sign(p.x),
      };
    }
    this.H = J.FLa.y; /* leg length, the yardstick for speed and poses */
    this.span = J.FLa.z - J.HLa.z;
    this.feet = Object.fromEntries(
      LEGS.map((n) => [n, { at: V(), from: V(), to: V(), u: 1, up: 0, stance: true, g: 0, air: V(), aw: 0 }]),
    );
    this.ears = ['L', 'R'].map(() => ({ x: 0, z: 0, vx: 0, vz: 0 }));
    this.tl = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  }
  toWorld(v, o = v) {
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      k = this.size,
      x = v.x * k,
      z = v.z * k;
    return o.set(this.pos.x + x * c + z * s, this.pos.y + v.y * k, this.pos.z - x * s + z * c);
  }
  toLocal(v, o = v) {
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      k = 1 / this.size,
      x = (v.x - this.pos.x) * k,
      z = (v.z - this.pos.z) * k;
    return o.set(x * c - z * s, (v.y - this.pos.y) * k, x * s + z * c);
  }
  /** put it somewhere at once */
  place(x, y, z, yaw) {
    this.pos.set(x, y, z);
    this.last.copy(this.pos);
    this.yaw = yaw;
    for (const n of LEGS) {
      const f = this.feet[n];
      this.toWorld(this.leg[n].home, f.at);
      f.at.y = f.g = this.ground(f.at.x, f.at.z);
      f.u = 1;
      f.stance = true;
    }
  }
  ground(x, z) {
    const y = this.floor ? this.floor(x, this.pos.y, z) : this.pos.y;
    return Math.abs(y - this.pos.y) < 0.5 ? y : this.pos.y;
  }
  home(n, o) {
    const l = this.leg[n],
      p = POSES[this.pose].feet?.[n];
    o.copy(l.home);
    if (p) (o.x += p[0] * this.H * l.s), (o.z += p[2] * this.H);
    return o;
  }
  // ---------- paws ----------
  gaits(dt) {
    const v = this.v,
      H = this.H * this.size,
      go = v > 0.06,
      k = v / Math.sqrt(9.8 * H),
      deep = this.deep > 0.4;
    /* the change of gait comes at the same Froude number in every dog, so short legs hurry */
    const G = (this.gait =
        deep && k > 0.75
          ? 'bound'
          : k > (this.gait === 'gallop' ? 1.65 : 1.9)
            ? 'gallop'
            : k > (this.gait === 'trot' ? 0.6 : 0.72)
              ? 'trot'
              : 'walk'),
      g = GAITS[G];
    const T =
      (G === 'walk'
        ? 0.62 - 0.2 * clamp(k / 0.7)
        : G === 'trot'
          ? 0.44 - 0.1 * clamp((k - 0.6) / 1.2)
          : G === 'bound'
            ? 0.46
            : 0.4 - 0.05 * clamp((k - 1.7) / 1.5)) * Math.sqrt(H / 0.24);
    this.T = T;
    this.duty = damp(this.duty, g.duty, 7, dt);
    for (let i = 0; i < 4; i++)
      this.off[i] = (this.off[i] + (((g.off[i] - this.off[i] + 1.5) % 1) - 0.5) * (1 - Math.exp(-7 * dt)) + 1) % 1;
    if (go) this.ph = (this.ph + dt / T) % 1;
    this.go = damp(this.go || 0, go ? 1 : 0, 9, dt);
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      P = POSES[this.pose];
    let moving = 0;
    for (const n of LEGS) moving += this.feet[n].u < 1 ? 1 : 0;
    LEGS.forEach((n, i) => {
      const f = this.feet[n],
        l = this.leg[n],
        air = this.airOf?.[n] || P.air?.[n];
      f.aw = damp(f.aw, air ? 1 : 0, 9, dt);
      if (air) {
        /* a lifted paw goes with the body */
        const y =
          (this.pose === 'belly' ? this.J.root.y * 0.9 - (air[1] * H) / this.size : air[1] * this.H) +
          (air[3] || 0) * this.H;
        _v.set(l.home.x + air[0] * this.H * l.s, y, l.home.z + air[2] * this.H);
        (f.air.x = damp(f.air.x, _v.x, 14, dt)),
          (f.air.y = damp(f.air.y, _v.y, 14, dt)),
          (f.air.z = damp(f.air.z, _v.z, 14, dt));
        if (this.pose === 'belly') return;
      } else if (f.aw < 0.02) this.toLocal(_v.copy(f.at), f.air);
      if (go) {
        const p = (this.ph + this.off[i]) % 1,
          st = p < this.duty;
        if (st) {
          if (!f.stance) {
            f.stance = true;
            f.u = 1;
            f.at.set(f.to.x, f.g, f.to.z);
            this.onstep?.(f.at, l, this.yaw);
          }
        } else {
          if (f.stance || f.free) {
            f.stance = f.free = false;
            f.from.copy(f.at);
          }
          const u = (p - this.duty) / (1 - this.duty),
            left = (1 - u) * (1 - this.duty) * T,
            yw = this.yaw + this.spin * left,
            q = this.home(n, _v).multiplyScalar(this.size),
            ahead = v * (left + this.duty * T * 0.5);
          /* where it will come down: under the shoulder as that will be half way through the next step */
          const mx = this.pos.x + Math.sin(this.yaw + this.spin * left * 0.5) * ahead,
            mz = this.pos.z + Math.cos(this.yaw + this.spin * left * 0.5) * ahead,
            x = mx + q.x * Math.cos(yw) + q.z * Math.sin(yw),
            z = mz - q.x * Math.sin(yw) + q.z * Math.cos(yw);
          if (u < 0.7 || !f.known) {
            f.to.set(x, 0, z);
            if (((this.tick = (this.tick || 0) + 1) & 3) === 0 || !f.known || u > 0.55) f.g = this.ground(x, z);
            f.known = 1;
          }
          f.u = Math.min(0.999, u);
          const e = smooth(0, 1, u);
          f.at.lerpVectors(f.from, f.to, e);
          f.at.y =
            lerp(f.from.y, f.g, e) +
            Math.sin(Math.PI * Math.pow(u, 0.85)) *
              H *
              (G === 'walk' ? 0.2 : G === 'trot' ? 0.27 : 0.34) *
              (deep ? 1.5 : 1) +
            Math.max(0, f.g - f.from.y) * Math.sin(Math.PI * u) * 0.6;
        }
        return;
      }
      /* standing: a paw that is no longer where it should be takes a small step, one or two at a time */
      const h = this.toWorld(this.home(n, _v));
      if (f.u >= 1) {
        const far = Math.hypot(h.x - f.at.x, h.z - f.at.z);
        f.stance = true;
        if (far > H * (this.settle > 0 ? 0.08 : 0.24) && moving < 2) {
          moving++;
          f.u = 0;
          f.from.copy(f.at);
        }
      }
      if (f.u < 1) {
        if (!f.stance && !f.idle) f.from.copy(f.at), (f.u = 0);
        f.idle = f.stance = true;
        f.u = Math.min(1, f.u + dt / 0.2);
        f.to.copy(h);
        f.g = this.ground(h.x, h.z);
        const e = smooth(0, 1, f.u);
        f.at.lerpVectors(f.from, f.to, e);
        f.at.y = lerp(f.from.y, f.g, e) + Math.sin(Math.PI * f.u) * H * 0.16;
        if (f.u === 1) (f.idle = false), this.onstep?.(f.at, l, this.yaw);
      }
      f.free = true;
    });
  }
  bone(n, p, q, k = 1) {
    const i = this.i[n];
    this.b[i].matrix.compose(p, q, _v.setScalar((HEAD.has(n) ? this.c.head || 1 : 1) * k));
    return i;
  }
  /** the lids come down like real ones, about the line between the corners of the eye, and the eye gets flat behind their edge */
  lids(u, at, q) {
    const { r, out, roll, edge } = this.eye,
      flat = smooth(0.45, 1, u),
      k = u < 0.01 ? 1e-3 : 1;
    for (const [e, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const i = this.bone('lid' + e, at('lid' + e), q),
        c = Math.cos(roll),
        ax = V(Math.cos(out) * c, -Math.sin(roll) * s, -Math.sin(out) * s * c),
        m = this.b[i].matrix;
      m.multiply(_m.makeScale(r[0] * k, r[1] * k, r[2] * k * (1 - 0.35 * flat)))
        .multiply(_m.makeRotationAxis(ax, edge - lerp(1.25, edge, u)))
        .multiply(_m.makeScale(1 / r[0], 1 / r[1], 1 / r[2]));
      this.b[this.bone('eye' + e, at('eye' + e), q)].matrix.multiply(_m.makeScale(1, 1 - 0.95 * flat, 1 - 0.6 * flat));
    }
  }
  limb(n, hipP, bodyQ, restBody) {
    const L = this.leg[n],
      f = this.feet[n],
      J = this.J,
      sw = f.stance ? 0 : Math.sin(Math.PI * clamp(f.u)) * this.go,
      fr = L.front;
    const t = this.toLocal(f.at, (this._t ||= V()));
    t.lerp(f.air, f.aw);
    const lifted = Math.max(sw, f.aw),
      a = (this._a ||= V())
        .copy(J[n + 'a'])
        .sub(restBody)
        .applyQuaternion(bodyQ)
        .add(hipP);
    /* the shoulder blade swings with the leg and gives the front legs half their reach */
    const rel = clamp((t.z - a.z) / this.H, -1.2, 1.4),
      home = (L.home.z - J[n + 'a'].z) / this.H;
    if (fr) (a.z += (rel - home) * this.H * 0.17), (a.y -= Math.abs(rel - home) * this.H * 0.03);
    const d = (this._d ||= V()).set(t.x, t.y + L.up, t.z);
    /* the part above the paw: upright under load, tipped forward as the leg trails, folded in the air */
    const tip = fr
        ? clamp(-(rel - home) * 0.75, -0.35, 0.7) + sw * 1.15 + f.aw * (this.pose === 'belly' ? 1.6 : 1)
        : clamp(-(rel - home) * 0.55, -0.55, 0.45) -
          sw * 0.25 +
          (this.pose === 'sit' || this.pose === 'lie' ? 1.05 * (1 - f.aw) : 0) * clamp(-this.body.hy / this.H / 0.5),
      mq = (this._mq ||= Q()).setFromAxisAngle(X, tip),
      c = (this._c ||= V()).copy(L.m).negate().applyQuaternion(mq).add(d);
    const max = (L.a + L.b) * 0.995,
      ac = (this._ac ||= V()).copy(c).sub(a);
    let D = ac.length();
    if (D > max) {
      c.copy(a).addScaledVector(ac, max / D);
      ac.setLength((D = max));
    }
    ac.divideScalar(D || 1);
    const ca = clamp((L.a * L.a + D * D - L.b * L.b) / (2 * L.a * D), -1, 1),
      pole = (this._p ||= V()).set(L.s * 0.18, 0.1, fr ? -1 : 1);
    pole.addScaledVector(ac, -pole.dot(ac)).normalize();
    const b = (this._b ||= V())
      .copy(a)
      .addScaledVector(ac, L.a * ca)
      .addScaledVector(pole, L.a * Math.sqrt(1 - ca * ca));
    /* folded in a gallop: the knee and the elbow stay down at the belly, they do not come up through the flank */
    b.y -= Math.max(0, b.y - a.y + L.a * (fr ? 0.7 : 0.62)) * (this.fly || 0);
    const seg = (name, r0, r1, p0, p1) => {
      const u = (this._u ||= V()).copy(r1).sub(r0).normalize().applyQuaternion(bodyQ),
        w = (this._w ||= V()).copy(p1).sub(p0).normalize();
      this.bone(name, p0, _q.setFromUnitVectors(u, w).multiply(bodyQ));
    };
    seg(n + 'a', J[n + 'a'], J[n + 'b'], a, b);
    seg(n + 'b', J[n + 'b'], J[n + 'c'], b, c);
    seg(n + 'c', J[n + 'c'], J[n + 'd'], c, d);
    const toe = (this._e ||= Q()).setFromAxisAngle(
      X,
      sw * (fr ? 1.25 : 0.9) + f.aw * 0.9 + (f.stance && this.go > 0.5 ? clamp(-(rel - home) - 0.35, 0, 0.5) * 0.7 : 0),
    );
    this.bone(n + 'd', d, toe);
    /* how far this leg falls short: the body comes down to it */
    return f.stance && f.aw < 0.1 ? D : 0;
  }
  update(dt) {
    const B = this.body,
      J = this.J,
      H = this.H,
      P = POSES[this.pose];
    this.t += dt;
    this.settle = this.pose !== this.was ? 0.8 : (this.settle || 0) - dt;
    this.was = this.pose;
    const k = this.pose === 'belly' || B.roll > 0.3 ? 5.5 : 8;
    for (const n in STAND) {
      let v = (P[n] ?? STAND[n]) + (this.extra[n] || 0);
      /* never lower than until the belly is on the ground */
      if (n === 'hy' || n === 'cy') v = Math.max(v, -this.c.room[n === 'hy' ? 0 : 1]);
      if (n === 'hy' || n === 'cy' || n === 'hz' || n === 'cz') v *= H;
      B[n] = damp(B[n], v, n === 'jaw' ? 16 : n === 'ear' ? 12 : k, dt);
    }
    this.gaits(dt);
    const go = this.go,
      fast = this.gait === 'gallop' || this.gait === 'bound' ? 1 : 0;
    this.fly = damp(this.fly || 0, fast * go, 7, dt);
    const fl = this.fly,
      w = this.ph * TAU,
      jog = this.gait === 'trot' ? 1 : 0.45;
    /* slopes and steps: the front and the back stand at their own height */
    let gf = 0,
      gh = 0;
    for (const n of LEGS) this.leg[n].front ? (gf += this.feet[n].g / 2) : (gh += this.feet[n].g / 2);
    this.gz[0] = damp(this.gz[0], (gh - this.pos.y) / this.size, 12, dt);
    this.gz[1] = damp(this.gz[1], (gf - this.pos.y) / this.size, 12, dt);
    const bob = Math.cos(w * 2 + 0.6) * H * 0.028 * go * jog * (1 - fl),
      lope = Math.sin(w - 0.9),
      breathe = Math.sin(this.t * (2 + 9 * (this.pant || 0))) * 0.002;
    this.crouch = damp(this.crouch || 0, go * (0.025 + 0.055 * fl) * H, 6, dt);
    const hp = (this._hp ||= V()).copy(J.hips),
      cp = (this._cp ||= V()).copy(J.chest);
    hp.y +=
      B.hy +
      this.gz[0] +
      bob -
      this.crouch +
      fl * H * (0.1 * Math.sin(w + 0.5) + 0.05 * (this.deep > 0.4 ? 1 : 0)) -
      (this.dropH || 0) -
      B.sink;
    cp.y +=
      B.cy +
      this.gz[1] -
      bob * 0.6 -
      this.crouch +
      fl * H * 0.12 * Math.sin(w - 2.3) -
      (this.dropF || 0) -
      B.sink +
      breathe;
    hp.z += B.hz + fl * H * 0.1 * lope;
    cp.z += B.cz - fl * H * 0.07 * lope;
    hp.x += Math.sin(w) * H * 0.02 * go * (1 - fl);
    const pit = -(Math.atan2(cp.y - hp.y, cp.z - hp.z) - Math.atan2(J.chest.y - J.hips.y, J.chest.z - J.hips.z)),
      bend = clamp(this.spin * 0.16, -0.5, 0.5) * go + B.curl,
      flex = fl * 0.3 * lope,
      sh = this.shake > 0 ? Math.sin(this.t * 47) * 0.42 * smooth(0, 0.25, this.shake) : 0,
      roll = Math.sin(w) * 0.035 * go * (1 - fl) + (this.lean || 0);
    const E = new THREE.Euler(0, 0, 0, 'YXZ'),
      hq = (this._hq ||= Q()).setFromEuler(
        E.set(pit - flex - (this.pose === 'sit' || this.pose === 'scratch' ? 0.12 : 0), -bend, sh * 0.9 + roll),
      ),
      cq = (this._cq ||= Q()).setFromEuler(E.set(pit + flex * 0.8, bend * 0.6, sh - roll * 0.5)),
      wq = (this._wq ||= Q()).slerpQuaternions(hq, cq, 0.5),
      wp = (this._wp ||= V()).copy(J.waist).sub(J.chest).applyQuaternion(cq).add(cp);
    const w2 = V().copy(J.waist).sub(J.hips).applyQuaternion(hq).add(hp);
    wp.lerp(w2, 0.5);
    wp.y += fl * H * 0.07 * -lope + B.arch * H;
    this.bone('root', wp, wq);
    this.bone('hips', hp, hq);
    this.bone('waist', wp, wq);
    this.bone('chest', cp, cq);
    // ---------- neck and head: the head keeps still while the body moves ----------
    const np = (this._np ||= V()).copy(J.neck).sub(J.chest).applyQuaternion(cq).add(cp);
    let gy = 0,
      gp = 0;
    if (this.look) {
      const l = this.toLocal(_v.copy(this.look));
      if (B.roll > 1.5) (l.x *= -1), (l.y = 0.1 - l.y);
      gy = clamp(Math.atan2(l.x - np.x, l.z - np.z), -1.35, 1.35);
      gp = clamp(-Math.atan2(l.y - np.y - 0.1, Math.hypot(l.x - np.x, l.z - np.z)), -0.75, 0.75);
      if (Math.abs(Math.atan2(l.x, l.z)) > 2.4) gy *= 0.4;
    }
    this.gaze[0] = damp(this.gaze[0], gy, 8, dt);
    this.gaze[1] = damp(this.gaze[1], gp, 8, dt);
    const nq = (this._nq ||= Q()).setFromEuler(
      E.set(
        pit * 0.35 + B.np * 0.95 + this.gaze[1] * 0.35 + go * (0.12 + 0.18 * fl) - this.bark * 0.12,
        this.gaze[0] * 0.45 + bend * 0.7,
        sh * 0.6,
      ),
    );
    const hd = (this._hd ||= V()).copy(J.head).sub(J.neck).applyQuaternion(nq).add(np);
    hd.z -= Math.max(0, B.np) * 0.02;
    const q = (this._q ||= Q()).setFromEuler(
      E.set(
        B.np * 0.45 + B.hp + this.gaze[1] * 0.9 - this.bark * 0.3 + Math.sin(w * 2) * 0.02 * go,
        this.gaze[0] * 0.95 + bend * 0.8,
        B.hr - sh * 1.5,
      ),
    );
    this.bone('neck', np, nq);
    this.bone('head', hd, q);
    const hs = this.c.head || 1,
      at = (n, o = V()) => o.copy(J[n]).sub(J.head).multiplyScalar(hs).applyQuaternion(q).add(hd);
    this.headAt = hd;
    this.headQ = q;
    /* the mouth was modelled a little open */
    const open = clamp(
        Math.max(
          B.jaw * 0.95 + (B.jaw > 0.2 ? Math.sin(this.t * 13) * 0.05 * (this.pant || 0) : 0),
          this.bark * 0.75,
          this.mouth || 0,
        ),
      ),
      jq = Q()
        .setFromAxisAngle(X, lerp(this.c.shut ?? -0.13, this.c.gape || 0.42, open))
        .premultiply(q);
    this.bone('jaw', at('jaw'), jq);
    const tg = clamp(B.tongue) * clamp(open * 3),
      tp = V().copy(J.tongue).sub(J.jaw).multiplyScalar(hs).applyQuaternion(jq).add(at('jaw'));
    /* it slides out over the lip */
    tp.add(_v.set(0, -0.006 + 0.002 * tg, -0.022 + 0.056 * tg).applyQuaternion(jq));
    this.bone(
      'tongue',
      tp,
      Q()
        .setFromAxisAngle(X, 0.1 + tg * 0.6 + Math.sin(this.t * 13) * 0.06 * tg)
        .premultiply(jq),
    );
    this.blink -= dt;
    if (this.blink < -0.14) this.blink = 1.6 + Math.random() * 4;
    /* the eyes: 0 open, 1 shut. A blink is quick, and quicker to shut than to open */
    this.shut += clamp(
      clamp(Math.max(B.lid, this.blink < 0 ? 1 : 0, this.shake > 0 ? 1 : 0, this.c.droop || 0)) - this.shut,
      -dt * 9,
      dt * 18,
    );
    const u = this.shut,
      lid = u * 2.3 + this.gaze[1] * 0.12;
    this.lids(u, at, q);
    for (const n of ['foldL', 'foldR'])
      this.bone(
        n,
        at(n),
        Q()
          .setFromAxisAngle(X, (this.c.lidUp || 0) + (lid / 2.3) * ((this.c.lidShut || 2.3) - (this.c.lidUp || 0)))
          .premultiply(q),
        /* what shows of the lid of an open eye sinks away under the one that closes */
        Math.max(1e-3, 1 - smooth(0.02, 0.3, u)),
      );
    /* brows: up when it listens, sad when it is sorry */
    if (this.i.browL !== undefined) {
      this.brow = damp(this.brow || 0, clamp(B.ear, -1, 1) * 0.8 + this.gaze[1] * -0.5, 9, dt);
      for (const n of ['browL', 'browR'])
        this.bone(
          n,
          at(n).add(_v.set(0, Math.abs(this.brow) * 0.0035 - lid * (this.c.lidSlide ?? 0.0012), 0).applyQuaternion(q)),
          Q()
            .setFromAxisAngle(Z, (n === 'browL' ? -1 : 1) * Math.max(0, -this.brow) * 0.22)
            .premultiply(q),
        );
    }
    // ---------- ears and tail on springs ----------
    const hw = this.toWorld(V().copy(hd)),
      vel = V().copy(hw).sub(this.last).divideScalar(Math.max(dt, 1e-3));
    this.last.copy(hw);
    if (vel.length() > 12) vel.set(0, 0, 0);
    this.acc
      .lerp(
        V()
          .copy(vel)
          .sub(this.lv || vel)
          .divideScalar(Math.max(dt, 1e-3)),
        0.35,
      )
      .clampLength(0, 60);
    this.lv = vel;
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      al = V(this.acc.x * c - this.acc.z * s, this.acc.y, this.acc.x * s + this.acc.z * c),
      fv = this.v,
      up = this.c.ears !== 'drop',
      st = up ? 260 : 60,
      dm = up ? 17 : 8,
      /* which way is down for the head: long ears hang there, whatever the head does */
      dn = V(-Math.sin(B.roll), -Math.cos(B.roll), 0).applyQuaternion(_q.copy(q).invert()),
      plumb = Math.max(0.3, -dn.y);
    this.ears.forEach((e, i) => {
      const sg = i ? -1 : 1;
      let out = 0;
      if (!up) {
        const l = 0.2 * hs,
          r = at(i ? 'earR' : 'earL');
        out = dn.y > -0.2 ? 1 : clamp(sg * Math.atan2(dn.x, plumb), -0.04, 0.9);
        /* never into the ground: there they spread to the sides. And never into the shoulders */
        if (B.roll < 0.3) out = Math.max(out, Math.acos(clamp((r.y - this.gz[1] - 0.01) / l, 0.2, 1)));
        out = Math.max(out, e.push || 0);
      }
      const /* pricked: fold back flat when guilty or fast. Hanging: swing, and fly out in a gallop */
        tx = up
          ? -Math.min(0, B.ear) * -1.0 -
            0.1 * Math.max(0, B.ear) -
            clamp(fv / 5) * 0.35 +
            (this.twitch?.[i] || 0) +
            (i ? (this.c.flop || 0) * (1 - Math.max(0, B.ear)) : 0)
          : -clamp(fv / 6) * 0.35 - B.ear * 0.12 + clamp(Math.atan2(-dn.z, plumb), -1.1, 1.1) * 0.8,
        tz = up
          ? (Math.min(0, B.ear) * -0.55 - (i ? (this.c.flop || 0) * 0.8 * (1 - Math.max(0, B.ear)) : 0)) * sg
          : (clamp(fv / 6) * 0.35 + Math.max(0, B.ear) * 0.12 + out * 0.8) * sg,
        gx = up ? 0.35 : 1.5;
      e.vx += ((tx - e.x) * st + clamp(up ? al.y * 0.5 - al.z : al.z, -50, 50) * gx + sh * 60) * dt;
      e.vz += ((tz - e.z) * st + clamp(up ? al.x : -al.x + al.y * sg * 0.7, -50, 50) * gx * sg * sg - sh * 130) * dt;
      e.vx *= Math.exp(-dm * dt);
      e.vz *= Math.exp(-dm * dt);
      e.x = clamp(e.x + e.vx * dt, -1.2, 1.2);
      e.z = clamp(e.z + e.vz * dt, -1.1, 1.1);
      const n = i ? 'earR' : 'earL',
        q1 = Q()
          .setFromEuler(E.set(e.x * 0.6, 0, e.z * 0.6))
          .premultiply(q),
        p1 = at(n);
      this.bone(n, p1, q1);
      if (!up) {
        /* how deep the middle and the tip of the ear are in the shoulders: that far it is held off them */
        let deep = 0;
        for (const k of [0.11, 0.2]) {
          const t = V(k * 0.17 * sg, -k, 0)
              .multiplyScalar(hs)
              .applyQuaternion(q1)
              .add(p1),
            m = _v.copy(cp);
          m.y += 0.005;
          m.z += 0.03;
          deep = Math.max(deep, 0.148 - t.distanceTo(m));
        }
        e.push = damp(e.push || 0, clamp(((e.push || 0) + deep * 4) * (deep > 0 ? 1 : 0.9), 0, 1), 14, dt);
      }
      this.bone(
        n + '2',
        V()
          .copy(J[n + '2'])
          .sub(J[n])
          .multiplyScalar(hs)
          .applyQuaternion(q1)
          .add(p1),
        Q()
          .setFromEuler(E.set(e.x * (this.c.tip ?? 0.7), 0, e.z * (this.c.tip ?? 0.7)))
          .multiply(q1),
      );
    });
    this.wt = (this.wt || 0) + dt * B.wf * TAU;
    let tq = Q().copy(hq),
      tpz = V().copy(J.tail).sub(J.hips).applyQuaternion(hq).add(hp);
    ['tail', 'tail2', 'tail3', 'tail4'].forEach((n, i) => {
      const e = this.tl[i],
        ty = Math.sin(this.wt - i * 0.75) * B.wag * (up ? 0.5 : 0.36),
        tx = (B.tail > 0 ? B.tail * 0.16 : B.tail * -0.55 * -1) * (up ? 0.4 : 1) - clamp(fv / 6) * 0.22;
      e.vy += ((ty - e.y) * 190 - al.x * 0.35) * dt;
      e.vx += ((tx - e.x) * 120 + al.y * 0.25) * dt;
      e.vy *= Math.exp(-13 * dt);
      e.vx *= Math.exp(-11 * dt);
      e.x = clamp(e.x + e.vx * dt, -0.9, 0.9);
      e.y = clamp(e.y + e.vy * dt, -0.8, 0.8);
      tq = Q()
        .setFromEuler(E.set(e.x, 0, 0))
        .premultiply(Q().setFromAxisAngle(Y, e.y))
        .premultiply(tq);
      this.bone(n, tpz, tq);
      const nx = ['tail2', 'tail3', 'tail4', 'end'][i];
      tpz = V().copy(J[nx]).sub(J[n]).applyQuaternion(tq).add(tpz);
    });
    // ---------- legs ----------
    let nf = 0,
      nh = 0;
    for (const n of LEGS) {
      const fr = this.leg[n].front,
        l = this.limb(n, fr ? cp : hp, fr ? cq : hq, fr ? J.chest : J.hips),
        over = Math.max(0, l - this.leg[n].reach * 0.985);
      if (fr) nf = Math.max(nf, over);
      else nh = Math.max(nh, over);
    }
    this.dropF = damp(this.dropF || 0, clamp((this.dropF || 0) * 0.9 + nf * 1.5, 0, H * 0.3), 14, dt);
    this.dropH = damp(this.dropH || 0, clamp((this.dropH || 0) * 0.9 + nh * 1.5, 0, H * 0.3), 14, dt);
    // ---------- all of it: over on its back, down in the snow ----------
    const r = B.roll + (this.pose === 'belly' ? Math.sin(this.t * 2.2) * 0.22 * smooth(2.4, 3, B.roll) : 0),
      cy = J.waist.y,
      low = lerp(cy, cy * (this.c.back || 0.45), smooth(0.3, 2.6, r));
    this.flip.quaternion.setFromAxisAngle(Z, r);
    this.flip.position.set(0, -cy, 0).applyQuaternion(this.flip.quaternion);
    this.flip.position.y += low;
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    if (this.shake > 0) this.shake -= dt;
    this.bark = damp(this.bark, 0, 13, dt);
    this.root.updateMatrixWorld(true);
    this.sphere.center.set(0, cy, 0);
  }
  /** a point on the head, in the world */
  headPoint(x, y, z, o = V()) {
    o.set(x, y, z)
      .multiplyScalar(this.c.head || 1)
      .applyQuaternion(this.headQ || Q())
      .add(this.headAt || this.J.head);
    return o.applyMatrix4(this.flip.matrixWorld);
  }
  /** which way the head is turned, in the world */
  headTurn(o) {
    return this.flip.getWorldQuaternion(o).multiply(this.headQ || Q());
  }
  dispose() {
    this.root.removeFromParent();
    this.sk.dispose();
  }
}
