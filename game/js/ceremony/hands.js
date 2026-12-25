// Your own two hands, seen the way you see them: from behind, sleeves running out of the bottom of the picture. While you pull a
// ball nobody's body is on screen, only these. Mitten-simple with tapered fingers, one drawing per pose, so a hand is one draw.
//
//   const h = new Hands()        h.g goes in the scene
//   h.hold(i, pose, at)          i: 0 right, 1 left. pose: 'grip' a knob, 'pinch' a coin, 'press' the side of something round.
//                                at: where the fingers meet the thing. Call it every frame it should be there
//   h.wear({ skin, sleeve, cuff })   colours of whoever you are. Any of them may be left out
//   h.frame(dt, cam)             a hand nobody asked for slides back out of the picture
import { THREE } from '../render.js';
import { paint } from '../paint.js';
import { merge, at } from './cabinet.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// what you wear at first: a grey long sleeve, bunched at the wrist
const L = { skin: '#fbbf97', sleeve: '#b4afc6', cuff: '#8d86a8' },
  Y = V(0, 1, 0);
/** a tapered finger bone from a to b */
const bone = (a, b, r1, r2, c = L.skin) => {
  const d = b.clone().sub(a),
    q = new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize());
  return [
    [
      new THREE.CylinderGeometry(r2, r1, d.length(), 12, 1),
      c,
      new THREE.Matrix4().compose(a.clone().lerp(b, 0.5), q, V(1, 1, 1)),
    ],
    [new THREE.SphereGeometry(r2, 12, 8), c, at(b.x, b.y, b.z)],
    [new THREE.SphereGeometry(r1, 12, 8), c, at(a.x, a.y, a.z)],
  ];
};
const chain = (pts, r) =>
  pts.slice(1).flatMap((p, i) => bone(V(...pts[i]), V(...p), r[i], r[i + 1] * (i === pts.length - 2 ? 0.86 : 1)));
/** the sleeve and the back of the hand. +z runs along the arm to the elbow. o: wrist, how far the hand is turned */
const arm = (w, palm, rot = [0, 0, 0]) => {
  // the sleeve in profile, wrist to elbow: a ribbed cuff, two fat rolls where it has slid down, then a long soft sag
  const line = new THREE.SplineCurve(
    [
      [0.0315, 0.03],
      [0.044, 0.046],
      [0.0455, 0.066],
      [0.0365, 0.084],
      [0.0475, 0.106],
      [0.048, 0.13],
      [0.0395, 0.152],
      [0.051, 0.19],
      [0.06, 0.28],
      [0.062, 0.45],
      [0.072, 1.1],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
  ).getPoints(66);
  const M = at(w[0], w[1], w[2], Math.PI / 2),
    dent = (y, r, a, l) => [
      new THREE.TorusGeometry(r, 0.0052, 6, 26, l),
      L.cuff,
      at(w[0], w[1], w[2] + y, 0.12 * Math.cos(a * 3), 0.1, a, V(1, 1, 0.7)),
    ];
  return [
    [new THREE.SphereGeometry(1, 20, 14), L.skin, at(...palm, ...rot, V(0.039, 0.02, 0.043))],
    ...bone(V(...palm), V(...w), 0.024, 0.0195),
    [new THREE.CylinderGeometry(0.0305, 0.0275, 0.034, 22), L.cuff, at(w[0], w[1], w[2] + 0.018, Math.PI / 2)],
    [new THREE.LatheGeometry(line, 26), L.sleeve, M],
    // the folds between the rolls, each drawn only part of the way round
    dent(0.084, 0.0355, 0.4, 3.4),
    dent(0.152, 0.0385, 2.1, 3.1),
    dent(0.215, 0.0515, 0.9, 1.5),
    dent(0.3, 0.0585, 1.9, 1.1),
  ];
};
const POSE = {
  // four fingers over the top of the knob and down its front, the thumb under it
  grip: () => [
    ...arm([0.006, 0.022, 0.1], [0.002, 0.026, 0.044], [0.25, 0, 0]),
    ...[-0.027, -0.009, 0.0095, 0.027].flatMap((x, i) => {
      const l = [0.92, 1, 0.97, 0.82][i];
      return chain(
        [
          [x, 0.034, 0.018],
          [x * 0.92, 0.031, -0.022 * l],
          [x * 0.86, 0.006, -0.036 * l],
          [x * 0.8, -0.014, -0.027 * l],
        ],
        [0.0115, 0.0105, 0.0092, 0.0066],
      );
    }),
    ...chain(
      [
        [-0.03, 0.016, 0.05],
        [-0.036, -0.008, 0.022],
        [-0.02, -0.022, 0.002],
      ],
      [0.014, 0.0115, 0.0085],
    ),
  ],
  // finger and thumb on the coin, the others tucked away
  pinch: () => [
    ...arm([0.028, -0.052, 0.112], [0.022, -0.03, 0.062], [0.5, 0, 0.35]),
    ...chain(
      [
        [0.0, -0.004, 0.036],
        [-0.008, 0.016, 0.016],
        [-0.003, 0.004, 0.001],
      ],
      [0.0118, 0.0102, 0.007],
    ),
    ...chain(
      [
        [-0.006, -0.036, 0.054],
        [-0.014, -0.026, 0.024],
        [-0.004, -0.013, 0.003],
      ],
      [0.014, 0.0115, 0.0085],
    ),
    ...[0.016, 0.031, 0.045].flatMap((x, i) =>
      chain(
        [
          [x, -0.008 - i * 0.007, 0.034],
          [x + 0.002, -0.006 - i * 0.008, 0.008 + i * 0.003],
          [x - 0.004, -0.03 - i * 0.006, 0.008 + i * 0.003],
          [x - 0.004, -0.036 - i * 0.005, 0.026],
        ],
        [0.0118, 0.0108, 0.0096, 0.0075],
      ),
    ),
  ],
  // the right hand flat against the right side of something round, fingers curling round the back of it
  press: () => [
    ...arm([0.036, -0.02, 0.098], [0.021, -0.004, 0.036], [0, -0.25, -1.45]),
    ...[0.03, 0.0115, -0.007, -0.025].flatMap((y, i) => {
      const l = [0.94, 1, 0.96, 0.8][i];
      return chain(
        [
          [0.021, y, 0.012],
          [0.014, y * 1.08, -0.03 * l],
          [-0.004, y * 1.1, -0.058 * l],
          [-0.022, y * 1.05, -0.07 * l],
        ],
        [0.0118, 0.0106, 0.0092, 0.0066],
      );
    }),
    ...chain(
      [
        [0.016, 0.026, 0.05],
        [0.004, 0.046, 0.032],
        [-0.014, 0.053, 0.016],
      ],
      [0.0145, 0.0115, 0.0082],
    ),
  ],
};
const A = V(),
  B = V(),
  C = V(),
  M = new THREE.Matrix4();
export class Hands {
  constructor() {
    this.g = new THREE.Group();
    this.geo = {};
    const mat = paint({ vertexColors: true, kind: 'skin' });
    this.h = [0, 1].map((i) => {
      const m = new THREE.Mesh(this.pose('grip'), mat);
      m.visible = false;
      m.castShadow = false;
      m.receiveShadow = false;
      m.frustumCulled = false;
      m.renderOrder = 64;
      this.g.add(m);
      return { m, k: 0, want: 0, at: V(), side: i ? -1 : 1, size: 1 };
    });
  }
  wear(o) {
    for (const k in L) if (o?.[k]) L[k] = o[k];
    for (const h of this.h) h.m.geometry = null;
    for (const k in this.geo) this.geo[k].dispose();
    this.geo = {};
    for (const h of this.h) h.m.geometry = this.pose('grip');
  }
  pose(n) {
    return (this.geo[n] ||= merge(POSE[n]()));
  }
  hold(i, pose, p, size = 1) {
    const h = this.h[i];
    h.m.geometry = this.pose(pose);
    h.at.copy(p);
    h.size = size;
    h.want = 2; // frames
  }
  /** gone at once */
  clear() {
    for (const h of this.h) {
      h.k = h.want = 0;
      h.m.visible = false;
    }
  }
  frame(dt, cam) {
    for (const h of this.h) {
      const on = h.want > 0;
      h.want--;
      h.k += ((on ? 1 : 0) - h.k) * (1 - Math.exp(-(on ? 17 : 11) * dt));
      h.m.visible = h.k > 0.02;
      if (!h.m.visible) continue;
      // the elbow is below the picture on its own side, so the sleeve always leaves by the bottom corner
      cam.matrixWorld.extractBasis(A, B, C);
      const e = E.copy(cam.position)
        .addScaledVector(A, h.side * 0.36)
        .addScaledVector(B, -0.66);
      // out of the picture means back towards the elbow
      h.m.position.copy(h.at).lerp(e, (1 - h.k) * 0.6);
      Z.copy(e).sub(h.at).normalize();
      X.crossVectors(B, Z).normalize();
      U.crossVectors(Z, X);
      M.makeBasis(X, U, Z);
      h.m.quaternion.setFromRotationMatrix(M);
      h.m.scale.set(h.side * h.size, h.size, h.size);
    }
  }
}
const E = V(),
  X = V(),
  U = V(),
  Z = V();
