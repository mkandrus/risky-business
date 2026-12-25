// A resident in one of our bodies. Everything they do comes from locals.js and its clips, made for a simpler skeleton of 21 bones;
// here each of those turns is carried over to ours, frame by frame, so no movement has to be made twice.
//
//   const r = new Resident(LOCALS.rosa);  scene.add(r.root)
//   r.follow(now)                   now: 21 turns and where the hips are, as Clips.at() writes them
//   r.face.set('joy'), r.face.update(dt, x, y), r.palm(v, 'R')
import * as THREE from 'three';
import { makeBody } from './body.js';
import { BONES, INDEX } from '../anim/skeleton.js';
import { paint } from '../paint.js';
const Q = (...a) => new THREE.Quaternion(...a),
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  clamp = (v) => Math.max(0, Math.min(1, v));
// ours, and which of theirs it follows. In this order every parent comes before its children
const PAIRS = [
    ['hips', 0],
    ['spine', 1],
    ['chest', 2],
    ['neck', 3],
    ['head', 4],
    ...['L', 'R'].flatMap((s, i) => [
      ['clav' + s, 5 + i * 4],
      ['uparm' + s, 6 + i * 4],
      ['forearm' + s, 7 + i * 4],
      ['hand' + s, 8 + i * 4],
      ['thigh' + s, 13 + i * 4],
      ['shin' + s, 14 + i * 4],
      ['foot' + s, 15 + i * 4],
      ['toe' + s, 16 + i * 4],
    ]),
  ],
  PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 15, 0, 17, 18, 19],
  // where their shoulder, elbow and wrist are at rest
  ARM = [V(0.18, 1.425, -0.008), V(0.362, 1.2, -0.012), V(0.52, 1.005, 0.022)],
  HIPS = 0.95,
  ANKLE = 0.095,
  at = (n) => V(...BONES[INDEX[n]].at);
/** what turns our arm at rest into theirs at rest */
const REST = {};
for (const [s, k] of [
  ['L', 1],
  ['R', -1],
]) {
  const flip = (v) => v.clone().multiply(V(k, 1, 1)),
    a = at('uparm' + s),
    b = at('forearm' + s),
    c = at('hand' + s),
    [A, B, C] = ARM.map(flip);
  REST['uparm' + s] = Q().setFromUnitVectors(b.clone().sub(a).normalize(), B.clone().sub(A).normalize());
  REST['forearm' + s] = REST['hand' + s] = Q().setFromUnitVectors(
    c.clone().sub(b).normalize(),
    C.clone().sub(B).normalize(),
  );
}
const LEG = (at('thighL').y - at('footL').y) / (0.93 - ANKLE),
  world = Array.from({ length: 21 }, () => Q()),
  mine = {},
  q0 = Q(),
  v0 = V(),
  MOOD = {
    calm: null,
    happy: { happy: 1 },
    joy: { happy: 0.7, wow: 0.3 },
    shock: { wow: 1 },
    pain: { wince: 1 },
    stern: { focus: 0.8, smug: 0.2 },
    smirk: { smug: 1 },
  };
for (const [n] of PAIRS) mine[n] = Q();
const q1 = Q(),
  [v1, shoulder, wrist, tip, out, axis] = Array.from({ length: 6 }, () => V()),
  /** from each bone's parent to the bone, at rest */
  STEP = Object.fromEntries(
    PAIRS.map(([n]) => [n, at(n).sub(V(...(BONES[INDEX[BONES[INDEX[n]].parent]]?.at || [0, 0, 0])))]),
  );
/** fingers bent by degrees */
function grip(by, s, d) {
  const k = s === 'L' ? 1 : -1,
    set = (n, x, y, z, a) => by[n + s].quaternion.setFromAxisAngle(v0.set(x, y, z).normalize(), (a * Math.PI) / 180);
  set('index1', 0, 0, -k, d * 0.88);
  set('index2', 0, 0, -k, d);
  set('fing1', 0, 0, -k, d);
  set('fing2', 0, 0, -k, d * 1.15);
  set('thumb1', k, -1, -k * 0.6, -k * d * 0.35);
  set('thumb2', 0, 0, -k, d * 0.35);
}
/** the things they hold, one small mesh a hand. o: { hand, col, box: half sizes, at } or { hand, col, rod: points, r: thickness } */
function thing(o) {
  const g = new THREE.Group(),
    m = paint({ color: o.col, kind: 'prop', brush: 0 }),
    put = (geo) => {
      const q = new THREE.Mesh(geo, m);
      q.castShadow = q.receiveShadow = true;
      g.add(q);
      return q;
    };
  if (o.box) put(new THREE.BoxGeometry(...o.box.map((v) => v * 2))).position.set(...o.at);
  o.rod?.slice(1).forEach((p, i) => {
    const a = V(...o.rod[i]),
      b = V(...p),
      q = put(new THREE.CylinderGeometry(o.r[i + 1], o.r[i], a.distanceTo(b) + 0.004, 7, 1));
    q.position.copy(a).lerp(b, 0.5);
    q.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize());
  });
  return g;
}
/** a washing basket, full */
function basket() {
  const g = new THREE.Group(),
    put = (geo, col, x = 0, y = 0, z = 0) => {
      const q = new THREE.Mesh(geo, paint({ color: col, kind: 'prop', brush: 0 }));
      q.position.set(x, y, z);
      q.castShadow = q.receiveShadow = true;
      g.add(q);
      return q;
    };
  put(new THREE.CylinderGeometry(0.17, 0.125, 0.15, 12, 1), '#c98f4c');
  put(new THREE.TorusGeometry(0.17, 0.014, 5, 14), '#a86f35', 0, 0.075).rotation.x = Math.PI / 2;
  for (const [x, z, r, c] of [
    [-0.06, 0.05, 0.09, '#fff6e8'],
    [0.07, 0.03, 0.085, '#f2e4d0'],
    [0, -0.07, 0.09, '#8fb8dc'],
    [0.02, 0.09, 0.05, '#e2553a'],
  ])
    put(new THREE.SphereGeometry(r, 8, 5), c, x, 0.085, z).scale.y = 0.62;
  g.scale.set(1.12, 1, 0.92);
  return g;
}
// an arm round a basket on the hip: where the upper arm, the forearm and the hand point, on the left side of the chest
const HOLD = Object.fromEntries(
  Object.entries({ uparmL: [0.62, -0.76, -0.2], forearmL: [0.42, -0.42, 0.8], handL: [-0.1, -0.35, 0.93] }).map(
    ([n, d]) => [n, Q().setFromUnitVectors(V(1, -1, 0).normalize(), V(...d).normalize())],
  ),
);
export class Resident {
  /** o.holds, o.grip: as in LOCALS of locals.js. o.sits: the seat decides how high the hips are, not the legs */
  constructor(look, o = {}) {
    this.body = makeBody(look);
    this.root = this.body.root;
    this.by = this.body.bones.by;
    this.sits = o.sits;
    // how far wide clothes keep the arms away from the body, degrees
    this.wide = ((o.arms ?? 10) * Math.PI) / 180;
    this.girth = o.girth || [0.14, 0.145, 0.19];
    this.lift = this.body.rest?.[INDEX.hips][1] ?? at('hips').y;
    for (const s of ['L', 'R']) grip(this.by, s, 22 + 62 * (o.grip?.[s] ?? 0));
    for (const h of o.holds || []) {
      const g = thing(h);
      g.quaternion.copy(REST['hand' + h.hand]).invert();
      g.scale.setScalar(1 / this.body.size);
      this.by['hand' + h.hand].add(g);
    }
    this.carries = o.basket;
    if (o.basket) {
      const g = basket();
      g.position.set(0.27, 0.03, 0.06);
      g.rotation.z = -0.16;
      this.by.hips.add(g);
    }
    const F = this.body.face;
    let wink = 2,
      mood = '';
    this.face = {
      set(m) {
        if (m === mood) return;
        mood = m;
        MOOD[m] ? F.blend(MOOD[m]) : F.set('neutral');
      },
      update(dt, x, y) {
        F.look(x, y);
        wink -= dt;
        if (wink < -0.16) wink = 1.6 + Math.random() * 4;
        F.blink(wink < 0 ? 1 : 0);
      },
      /** asleep */
      shut() {
        F.blink(1);
      },
    };
  }
  follow(now) {
    const by = this.by,
      z = this.body.size;
    for (let k = 0; k < 21; k++) {
      world[k].set(now[k * 4], now[k * 4 + 1], now[k * 4 + 2], now[k * 4 + 3]);
      if (PARENT[k] >= 0) world[k].premultiply(world[PARENT[k]]);
    }
    for (const [n, k] of PAIRS) {
      mine[n].copy(world[k]);
      if (REST[n]) mine[n].multiply(REST[n]);
      if (this.carries && HOLD[n]) mine[n].copy(mine.chest).multiply(HOLD[n]);
      // a clothed arm hangs a little further out, and the forearm comes back in
      if (n.startsWith('uparm') && this.wide && !(this.carries && HOLD[n])) {
        const side = n === 'uparmL' ? 1 : -1,
          down = clamp(-v0.set(side, -1, 0).applyQuaternion(mine[n]).y - 0.6);
        q0.setFromAxisAngle(v0.set(0, 0, 1).applyQuaternion(mine.chest), side * this.wide * down * 2.2);
        mine[n].premultiply(q0);
      }
    }
    for (const s of ['L', 'R']) if (!(this.carries && HOLD['uparm' + s])) this.clear(s);
    for (const [n] of PAIRS) {
      const p = BONES[INDEX[n]].parent;
      by[n].quaternion.copy(mine[n]);
      if (mine[p]) by[n].quaternion.premultiply(q0.copy(mine[p]).invert());
    }
    const y = now[85];
    by.hips.position.set(now[84] * LEG, this.sits ? y / z : this.lift + (y - HIPS) * LEG, now[86] * LEG);
  }
  /** a hand never goes into the hip: where it would, the whole arm turns out from the shoulder until the hand lies on the cloth */
  clear(s) {
    const [front, back, side] = this.girth,
      reach = (n, from) => v1.copy(STEP[n]).applyQuaternion(mine[from]);
    shoulder.set(0, 0, 0);
    for (const [n, from] of [
      ['spine', 'hips'],
      ['chest', 'spine'],
      ['clav' + s, 'chest'],
      ['uparm' + s, 'clav' + s],
    ])
      shoulder.add(reach(n, from));
    q1.copy(mine.hips).invert();
    for (let turn = 0; turn < 3; turn++) {
      let worst = 0.002;
      wrist
        .copy(shoulder)
        .add(reach('forearm' + s, 'uparm' + s))
        .add(reach('hand' + s, 'forearm' + s));
      for (const far of [-0.14, -0.07, 0, 0.05, 0.1, 0.15]) {
        v0.set(s === 'L' ? 1 : -1, -1, 0)
          .normalize()
          .multiplyScalar(far)
          .applyQuaternion(mine[(far < 0 ? 'forearm' : 'hand') + s])
          .add(wrist);
        v1.copy(v0).applyQuaternion(q1);
        if (v1.y < -0.24 || v1.y > 0.3) continue;
        const room = far < 0 ? 0.034 : 0.024,
          a = side + room,
          b = (v1.z > 0 ? front : back) + room,
          d = Math.hypot(v1.x / a, v1.z / b),
          l = Math.hypot(v1.x, v1.z) || 1,
          deep = d < 1 ? l / Math.max(d, 0.05) - l : 0;
        if (deep > worst) {
          worst = deep;
          out
            .set(v1.x / (a * a), 0, v1.z / (b * b))
            .normalize()
            .applyQuaternion(mine.hips);
          tip.copy(v0).sub(shoulder);
        }
      }
      if (worst <= 0.002) return;
      const len = tip.length();
      axis.crossVectors(tip, out);
      if (axis.lengthSq() < 1e-8) return;
      q0.setFromAxisAngle(axis.normalize(), Math.min(0.5, worst / len));
      for (const n of ['uparm', 'forearm', 'hand']) mine[n + s].premultiply(q0);
    }
  }
  /** a point in one of their hands */
  palm(o, s = 'R') {
    this.root.updateWorldMatrix(true, true);
    return o.set(s === 'L' ? 0.03 : -0.03, -0.09, 0.03).applyMatrix4(this.by['hand' + s].matrixWorld);
  }
}
