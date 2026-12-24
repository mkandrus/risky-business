// The stand-in body: the mannequin of shape.js as a painted, skinned mesh, with a face that is just enough to read a mood.
// Same outside as body/body.js will have: makeBody(look) -> { root, bones, look, set, face, dispose }
import { THREE } from '../render.js';
import { paint } from '../paint.js';
import { makeBones } from './skeleton.js';
import { BODY } from './rig.js';
import { mannequin, COLORS } from './shape.js';
/** per mood: eyes wide, eyes tall, brow height mm, brow tilt (inner ends down is +), mouth width, mouth height, corners up */
const FACES = {
  neutral: [1, 1, 0, 0, 0.8, 0.7, 0.1],
  happy: [1, 1, 1, -0.05, 1.1, 1, 0.5],
  grin: [1.05, 0.55, 3, -0.1, 1.5, 2.6, 0.6],
  focus: [1, 0.78, -4, 0.3, 0.7, 0.6, 0],
  wow: [1.12, 1.25, 7, -0.12, 0.7, 3, 0],
  sad: [1, 0.8, 2, -0.38, 0.7, 0.7, -0.6],
  smug: [1, 0.66, 1, 0.12, 0.9, 0.7, 0.45],
  wince: [1.1, 0.24, -4, 0.34, 1.2, 1.2, -0.3],
  sleepy: [1.1, 0.12, 1, -0.16, 0.6, 0.7, 0],
};
const N = 7,
  HEAD_Y = 1.472;
/** plain toon paint is black in the shade. Until paint() brings its own shadows, the stand-in's are plum */
const shade = (m) => {
  if (Object.hasOwn(m, 'onBeforeCompile')) return m;
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(.34, .2, .36);',
    );
  };
  m.customProgramCacheKey = () => 'mannequin';
  return m;
};
class Face {
  constructor(head, col) {
    // drawn for a head of one size, worn by a head of any
    const holder = new THREE.Group();
    holder.scale.setScalar(BODY.head);
    head.add(holder);
    head = holder;
    const at = (g, x, y, z) => (g.position.set(x, y - HEAD_Y, z - 0.004), g),
      ink = shade(paint({ kind: 'skin', color: col.eye })),
      ball = new THREE.SphereGeometry(1, 10, 8),
      bar = new THREE.CapsuleGeometry(1, 3, 3, 6);
    this.mats = [ink];
    this.geos = [ball, bar];
    const mk = (g) => {
      const m = new THREE.Mesh(g, ink);
      head.add(m);
      return m;
    };
    this.eyes = [1, -1].map((s) => at(mk(ball), s * 0.036, 1.552, 0.099));
    this.brows = [1, -1].map((s) => at(mk(bar), s * 0.037, 1.586, 0.099));
    this.lips = [1, -1].map((s) => at(mk(bar), s * 0.009, 1.478, 0.0965));
    this.now = Float64Array.from(FACES.neutral);
    this.to = Float64Array.from(FACES.neutral);
    this.gx = this.gy = this.shut = this.say = 0;
    this.mood = 'neutral';
    this.draw();
  }
  set(name, k = 1) {
    this.mood = FACES[name] ? name : 'neutral';
    const a = FACES.neutral,
      b = FACES[this.mood];
    for (let i = 0; i < N; i++) this.to[i] = a[i] + (b[i] - a[i]) * k;
  }
  look(x, y) {
    this.gx = x;
    this.gy = y;
  }
  blink(k) {
    this.shut = k;
  }
  talk(k) {
    this.say = k;
  }
  update(dt) {
    const e = 1 - Math.exp(-22 * dt);
    for (let i = 0; i < N; i++) this.now[i] += (this.to[i] - this.now[i]) * e;
    this.draw();
  }
  draw() {
    const [wide, tall, up, tilt, mw, mh, curl] = this.now,
      open = Math.max(0.1, tall * (1 - this.shut));
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1,
        e = this.eyes[i],
        b = this.brows[i],
        l = this.lips[i];
      e.scale.set(0.0125 * wide, 0.0205 * open, 0.006);
      e.position.x = s * 0.036 + this.gx * 0.006;
      e.position.y = 1.552 - HEAD_Y + this.gy * 0.005 - (1 - open) * 0.003;
      b.scale.set(0.0028, 0.0052, 0.003);
      b.position.y = 1.587 - HEAD_Y + up / 1000;
      b.rotation.set(0, s * 0.3, Math.PI / 2 + s * tilt);
      const h = 0.0022 * (mh + this.say * 2.4);
      l.scale.set(h, 0.0034 * mw, 0.003);
      l.position.x = s * 0.0085 * mw;
      l.position.y = 1.478 - HEAD_Y + curl * 0.0015;
      l.rotation.set(0, s * 0.12, Math.PI / 2 + s * curl * 0.7);
    }
  }
}
export function makeBody(look = {}) {
  if (typeof look === 'string') look = { id: look };
  const id = COLORS[look.id] ? look.id : 'you',
    bones = makeBones(THREE),
    root = new THREE.Group(),
    M = mannequin({ hat: id === 'guard' }),
    n = M.part.length,
    col = new Float32Array(n * 3),
    J = new Uint16Array(n * 4),
    W = new Float32Array(n * 4),
    c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    c.set(COLORS[id][M.part[i]] || '#ffffff').toArray(col, i * 3);
    J[i * 4] = M.bone[i * 2];
    J[i * 4 + 1] = M.bone[i * 2 + 1];
    W[i * 4] = M.wt[i * 2];
    W[i * 4 + 1] = M.wt[i * 2 + 1];
  }
  const g = new THREE.BufferGeometry(),
    // the eyes move by themselves
    idx = M.idx.filter((_, i) => M.part[M.idx[i - (i % 3)]] !== 'eye');
  g.setAttribute('position', new THREE.BufferAttribute(M.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(M.nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
  g.setIndex(idx);
  const mat = shade(paint({ kind: 'cloth', vertexColors: true })),
    mesh = new THREE.SkinnedMesh(g, mat);
  root.add(bones.root, mesh);
  root.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones.list), new THREE.Matrix4());
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const face = new Face(bones.by.head, COLORS[id]);
  return {
    root,
    bones,
    look: { id },
    set() {},
    face,
    dispose() {
      g.dispose();
      mat.dispose();
      mesh.skeleton.dispose();
      for (const x of [...face.mats, ...face.geos]) x.dispose();
      root.removeFromParent();
    },
  };
}
