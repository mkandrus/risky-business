// A still life to judge the paint by: a car, a house corner, bushes, a figure, a ball, chrome, glass, a wet patch. Only for looking
// (tools/scenes/light.mjs); the game never loads it.
//   const s = await import('/js/paint/stage.js'); s.stage(R)
import * as THREE from 'three';
import { paint } from '../paint.js';
import { plant } from './foliage.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function stage(R) {
  const g = new THREE.Group();
  const add = (geo, m, x = 0, y = 0, z = 0, p = g) => {
    const q = new THREE.Mesh(geo, m);
    q.position.set(x, y, z);
    q.castShadow = q.receiveShadow = true;
    p.add(q);
    return q;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // ground
  const road = add(new THREE.PlaneGeometry(80, 80), paint({ color: '#85685a', kind: 'ground' }));
  road.rotation.x = -Math.PI / 2;
  add(box(80, 0.14, 7), paint({ color: '#c9ab8c', kind: 'ground' }), 0, 0.07, -7.4);
  const line = add(
    new THREE.PlaneGeometry(30, 0.16),
    paint({ color: '#ffe3b8', kind: 'ground', drift: 0 }),
    0,
    0.006,
    2.3,
  );
  line.rotation.x = -Math.PI / 2;
  const wet = add(
    new THREE.CircleGeometry(1.5, 40),
    paint({ color: '#85685a', kind: 'ground', wet: 1.4 }),
    3.1,
    0.004,
    3.0,
  );
  wet.rotation.x = -Math.PI / 2;
  // car: a side outline with its wheel arches cut out, a bonnet of its own, a black nose, a dark sill
  const car = new THREE.Group(),
    red = paint({ color: '#ff7556', gloss: 0.7, drift: 0 }),
    dark = paint({ color: '#33263f', gloss: 0.1, drift: 0 }),
    black = paint({ color: '#1d1524', gloss: 0, drift: 0 });
  const push = (sh, half, m, inTop = 0, y0 = 0, y1 = 1, bevel = 0.04) => {
    const q = new THREE.ExtrudeGeometry(sh, { depth: half * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 20 }); // prettier-ignore
    q.translate(0, 0, -half);
    const p = q.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setZ(i, p.getZ(i) * (1 - Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0))) * inTop));
    q.computeVertexNormals();
    return add(q, m, 0, 0, 0, car);
  };
  const flat = (pts) => new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)));
  const hull = new THREE.Shape();
  hull.moveTo(-2.1, 0.42);
  hull.lineTo(-1.73, 0.36);
  hull.absarc(-1.3, 0.38, 0.43, Math.PI, 0, true);
  hull.lineTo(0.87, 0.3);
  hull.absarc(1.3, 0.38, 0.43, Math.PI, 0, true);
  hull.lineTo(2.1, 0.42);
  hull.lineTo(2.14, 0.86);
  hull.lineTo(1.9, 0.95);
  hull.lineTo(-0.8, 0.95);
  hull.lineTo(-2.12, 0.8);
  push(hull, 0.8, red, 0.04, 0.5, 1);
  push(flat([[-2.1, 0.8], [-0.8, 0.95], [-0.78, 1.0], [-2.08, 0.86]]), 0.6, red, 0.02, 0.8, 1); // prettier-ignore
  push(flat([[-1.95, 0.2], [1.95, 0.2], [1.95, 0.85], [-1.95, 0.75]]), 0.6, black, 0, 0, 1, 0); // prettier-ignore
  push(flat([[-0.8, 0.95], [-0.15, 1.45], [1.2, 1.47], [1.85, 0.95]]), 0.7, red, 0.2, 0.95, 1.5); // prettier-ignore
  const pane = paint({ color: '#31484f', kind: 'glass', opacity: 1, transparent: false, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    for (const [pts, m, o] of [
      [
        [
          [-0.62, 1.0],
          [-0.13, 1.39],
          [1.12, 1.41],
          [1.58, 1.0],
        ],
        black,
        0.757,
      ],
      [
        [
          [-0.5, 1.03],
          [-0.1, 1.36],
          [0.42, 1.365],
          [0.42, 1.03],
        ],
        pane,
        0.764,
      ],
      [
        [
          [0.5, 1.03],
          [0.5, 1.365],
          [1.08, 1.38],
          [1.46, 1.03],
        ],
        pane,
        0.764,
      ],
    ]) {
      // prettier-ignore
      const q = new THREE.ShapeGeometry(flat(pts)),
        p = q.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, s * (o * (1 - ((p.getY(i) - 0.95) / 0.55) * 0.2) + 0.004));
      q.computeVertexNormals();
      add(
        q,
        m === black ? paint({ color: '#1d1524', gloss: 0, drift: 0, side: THREE.DoubleSide }) : m,
        0,
        0,
        0,
        car,
      ).castShadow = false;
    }
    for (const x of [-1.3, 1.3]) {
      for (const [r, w, o, c] of [[0.36, 0.22, 0.72, '#5d4460'], [0.21, 0.24, 0.725, '#e8b9d8'], [0.07, 0.26, 0.73, '#4a2f4f']]) // prettier-ignore
        add(new THREE.CylinderGeometry(r, r, w, 32), paint({ color: c, gloss: 0, drift: 0 }), x, 0.36, s * o, car).rotation.x = Math.PI / 2; // prettier-ignore
    }
    for (const z of [0.42, 0.66]) {
      const l = add(new THREE.SphereGeometry(0.1, 24, 16), paint({ color: '#ffffff', kind: 'metal' }), -2.17, 0.68, s * z, car); // prettier-ignore
      l.scale.x = 0.35;
    }
  }
  const front = add(new THREE.PlaneGeometry(1.0, 0.4), pane, -0.52, 1.215, 0, car);
  front.rotation.set(0, -Math.PI / 2, 0);
  front.geometry.scale(1.22, 1.72, 1);
  front.geometry.rotateX(0.91);
  front.castShadow = false;
  add(box(0.06, 0.26, 1.56), black, -2.13, 0.68, 0, car);
  for (const y of [0.62, 0.68, 0.74]) add(box(0.07, 0.014, 0.66), dark, -2.135, y, 0, car);
  add(box(0.16, 0.13, 1.72), dark, -2.18, 0.47, 0, car);
  add(box(0.16, 0.13, 1.72), dark, 2.18, 0.5, 0, car);
  add(box(0.03, 0.12, 0.42), paint({ color: '#f2ecff', drift: 0 }), -2.275, 0.47, 0, car);
  car.position.set(-1.7, 0, -0.6);
  car.rotation.y = 0.32;
  g.add(car);
  // house corner
  const wall = paint({ color: '#f2b84a', kind: 'wall' }),
    house = add(box(5, 5.2, 4), wall, 6.2, 2.6, -6.6);
  house.rotation.y = 0;
  add(box(5.5, 0.22, 4.6), paint({ color: '#c04a35', kind: 'wall' }), 6.2, 5.2, -6.6);
  add(box(5.02, 0.7, 4.02), paint({ color: '#3f6fb0', kind: 'wall' }), 6.2, 0.35, -6.6);
  for (const [x, y] of [
    [5.0, 2.6],
    [7.3, 2.6],
  ]) {
    // prettier-ignore
    add(box(1.1, 1.4, 0.12), paint({ color: '#fff1d6' }), x, y, -4.58);
    add(box(0.86, 1.16, 0.04), paint({ color: '#35505c', kind: 'glass', opacity: 1, transparent: false }), x, y, -4.5);
    add(box(1.3, 0.1, 0.3), paint({ color: '#fff1d6' }), x, y - 0.76, -4.5);
  }
  add(box(0.98, 0.09, 0.9), paint({ color: '#3f6fb0' }), 3.2, 2.4, -5.4);
  // figure
  const f = new THREE.Group(),
    skin = paint({ color: '#ffc49c', kind: 'skin' }),
    top = paint({ color: '#4353d6', kind: 'cloth' }),
    pants = paint({ color: '#3a2c66', kind: 'cloth' }),
    white = paint({ color: '#fff6ea' });
  const limb = (a, b, r0, r1, m) => {
    const d = b.clone().sub(a),
      q = add(new THREE.CapsuleGeometry(1, d.length() / ((r0 + r1) / 2), 8, 20), m, 0, 0, 0, f),
      p = q.geometry.attributes.position,
      h = d.length() / (r0 + r1);
    for (let i = 0; i < p.count; i++) {
      const k = Math.min(1, Math.max(0, p.getY(i) / (2 * h) + 0.5)),
        r = r0 + (r1 - r0) * k;
      p.setXYZ(i, p.getX(i) * r, p.getY(i) * ((r0 + r1) / 2), p.getZ(i) * r);
    }
    q.geometry.computeVertexNormals();
    if (m === skin) q.geometry.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(p.count).map((_, i) => (p.getY(i) < -h * (r0 + r1) * 0.5 + 0.075 && r0 < 0.05 ? 0 : 1)), 1)); // prettier-ignore
    q.position.copy(a).addScaledVector(d, 0.5);
    q.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    return q;
  };
  for (const s of [-1, 1]) {
    limb(V(s * 0.1, 0.92, 0), V(s * 0.15, 0.12, s * 0.05), 0.115, 0.085, pants);
    const sh = add(new THREE.SphereGeometry(0.1, 20, 12), white, s * 0.16, 0.07, 0.07 + s * 0.05, f);
    sh.scale.set(0.8, 0.7, 1.6);
  }
  limb(V(0, 0.92, 0), V(0, 1.36, 0), 0.17, 0.185, top);
  limb(V(-0.2, 1.4, 0), V(-0.36, 1.14, 0.05), 0.085, 0.08, top);
  limb(V(-0.36, 1.14, 0.05), V(-0.3, 0.92, 0.22), 0.042, 0.032, skin);
  limb(V(0.2, 1.4, 0), V(0.42, 1.26, 0.12), 0.085, 0.08, top);
  limb(V(0.42, 1.26, 0.12), V(0.4, 1.5, 0.3), 0.042, 0.032, skin);
  add(new THREE.SphereGeometry(0.05, 16, 12), skin, 0.4, 1.55, 0.32, f);
  add(new THREE.SphereGeometry(0.05, 16, 12), skin, -0.29, 0.88, 0.24, f);
  limb(V(0, 1.45, 0), V(0, 1.58, 0.01), 0.055, 0.05, skin);
  const head = add(new THREE.SphereGeometry(0.125, 32, 24), skin, 0, 1.72, 0.02, f);
  head.scale.set(0.92, 1.12, 1);
  const hair = add(
    new THREE.SphereGeometry(0.145, 32, 24, 0, 6.3, 0, 1.75),
    paint({ color: '#5b2b45', kind: 'hair' }),
    0,
    1.75,
    -0.02,
    f,
  );
  hair.rotation.x = -0.45;
  f.position.set(1.7, 0, 0.9);
  f.rotation.y = 0.35;
  g.add(f);
  // ball, chrome, glass
  add(
    new THREE.SphereGeometry(0.16, 40, 28),
    paint({ color: '#ff3d7a', gloss: 1, drift: 0, stroke: 0.5 }),
    2.55,
    0.16,
    1.5,
  );
  add(new THREE.SphereGeometry(0.3, 48, 32), paint({ color: '#f4f2ff', kind: 'metal' }), 3.6, 0.3, 0.6);
  const pole = add(
    new THREE.CylinderGeometry(0.05, 0.05, 2.6, 16),
    paint({ color: '#d7dbe6', kind: 'metal' }),
    4.3,
    1.3,
    -1.2,
  );
  pole.castShadow = true;
  add(new THREE.BoxGeometry(0.9, 1.3, 0.06), paint({ color: '#4b7a80', kind: 'glass' }), 4.85, 0.85, -0.4).rotation.y =
    -0.5;
  add(box(0.7, 0.7, 0.7), paint({ color: '#fff4e4', gloss: 0 }), -5.0, 0.35, 1.4).rotation.y = 0.6;
  add(new THREE.CylinderGeometry(0.3, 0.24, 0.6, 28), paint({ color: '#c0603f', gloss: 0 }), 3.4, 0.44, -4.6);
  g.add(
    plant([
      { kind: 'bush', at: [-6.4, 0.1, -5.4], size: [3, 1.6, 2], color: '#8a9a3a', seed: 2 },
      { kind: 'bush', at: [-3.4, 0.1, -6.1], size: [2.2, 1.2, 1.6], color: '#a58a34', seed: 5 },
      {
        kind: 'bush',
        at: [3.4, 0.7, -4.6],
        size: [0.9, 0.8, 0.9],
        color: '#6fa04a',
        color2: '#ff5f8a',
        share: 0.25,
        seed: 9,
        dab: 0.17,
      },
      { kind: 'tree', at: [-0.6, 0.1, -8.6], size: [5, 6.5, 4.4], color: '#7d8a35', seed: 4 },
      { kind: 'tree', at: [-9.5, 0.1, -9.5], size: [6, 8, 5], color: '#5d7440', seed: 7 },
      { kind: 'pine', at: [-13, 0, -14], size: [4, 11, 4], color: '#2f5a4e', seed: 1 },
      { kind: 'pine', at: [-6, 0, -17], size: [4.4, 12, 4.4], color: '#33574c', seed: 3 },
      { kind: 'pine', at: [2, 0, -19], size: [4.4, 13, 4.4], color: '#2f5a4e', seed: 6 },
      {
        kind: 'vine',
        at: [7.0, 3.2, -4.56],
        size: [3.2, 1.9, 0.35],
        color: '#6f9446',
        color2: '#e8447a',
        share: 0.45,
        seed: 8,
      },
      {
        kind: 'grass',
        at: [-3, 0.14, -4.4],
        size: [9, 0.36, 0.9],
        color: '#a59a3c',
        color2: '#c98a3a',
        seed: 12,
        n: 60,
      },
    ]),
  );
  // the hill behind, for the air to work on
  for (const [x, z, w, h, c] of [
    [-30, -45, 60, 16, '#6b7a3f'],
    [20, -70, 90, 26, '#6f7a52'],
    [-60, -120, 180, 40, '#7a7f6a'],
  ]) {
    // prettier-ignore
    const q = add(new THREE.SphereGeometry(1, 40, 20), paint({ color: c, kind: 'leaf', stroke: 12 }), x, -2, z);
    q.scale.set(w / 2, h, 14);
    q.castShadow = false;
  }
  for (let i = 0; i < 16; i++)
    add(box(3, 3 + (i % 3), 3), paint({ color: ['#e2603f', '#f0c04a', '#4a8fb8', '#e8d9c0', '#b85a8a'][i % 5], kind: 'wall' }), -26 + i * 4.1, 3 + ((i * 7) % 5) * 1.6, -34 - ((i * 5) % 4) * 3); // prettier-ignore
  R.scene.add(g);
  return g;
}
