// The close-up inside the cut-in: the thrower's own head, the one that runs about in the street, photographed once from close by.
//
//   const p = new Portrait(R);
//   p.prepare([[look, flip]..])  one small step towards having the pictures of all of these. Between throws, once a frame
//   p.draw(look, t, flip)        choose the picture for t seconds after it opened. p.tex, p.row and p.shake are what to show
//
// Three stills to a strip, painted with the paint and the sun of the place: squeezed shut with the effort, snapped open, and the hard
// look (somebody small is delighted instead). They are kept until the light changes, so a throw only picks a row.
import { THREE, G } from '../render.js';
import { makeBody, bodyReady } from '../body/body.js';
import { BONES, INDEX, settle } from '../anim/skeleton.js';
import { clamp, smooth } from '../util.js';
const W = 800,
  H = 224,
  KEEP = 16, // strips, 2 MB each: a street of eight, looking either way
  HIGH = 300, // metres over the town, where nothing throws a shadow on them
  TURN = 0.62, // how far the face is turned from us
  SUN = 0.5, // and how much further round the sun stands: the near side of the head falls in the shade
  ROLL = -0.08,
  TALL = 0.18; // how much of a grown-up's head the strip is high, in metres before scaling
/** how high the eyes are over the joint of the head */
const EYES = [0, 1.4685, 0.09];
settle(EYES, 0, 1);
EYES[1] -= BONES[INDEX.head].at[1];
export const ROWS = 3;
/** what goes with the hard look, by the face they have at rest: nobody frowns the way somebody else does */
const OWN = {
  smile: { focus: 0.72, happy: 0.22 },
  grin: { focus: 0.62, happy: 0.36 },
  smirk: { focus: 0.72, smug: 0.4 },
  easy: { focus: 0.7, smug: 0.24 },
  level: { focus: 0.88 },
  deadpan: { focus: 1 },
};
const stills = (look) =>
  look.height < 1.3
    ? [
        [{ grin: 1 }, 0],
        [{ wow: 1 }, 0],
        [{ happy: 1 }, 0],
      ]
    : [
        [{ wince: 0.55, focus: 0.75 }, 1],
        [{ focus: 0.4, wow: 0.55 }, 0],
        [OWN[look.face.rest] || { focus: 0.8 }, 0],
      ];
// The effort blows long hair back: from the jaw down it bends away from the face, the ends highest. WIND[i]: how far down and how far
// back a strand has come after i steps of STEP metres
const JAW = [0, 1.405, 0],
  STEP = 0.01,
  WIND = [[0, 0, 0]];
settle(JAW, 0, 1);
for (let i = 1; i < 60; i++) {
  const [y, z] = WIND[i - 1],
    a = 1.62 * smooth(0, 0.17, i * STEP) - 0.35 * smooth(0.2, 0.36, i * STEP);
  WIND.push([y + Math.cos(a) * STEP, z + Math.sin(a) * STEP, a]);
}
/** g: the hair, changed on the spot. jaw: how high that is on this body */
function blow(g, jaw) {
  const { position: P, normal: N } = g.attributes;
  for (let i = 0; i < P.count; i++) {
    const d = (jaw - P.getY(i)) / STEP;
    if (d <= 0) continue;
    const k = Math.min(58, d | 0),
      f = Math.min(1, d - k),
      [a, b] = [WIND[k], WIND[k + 1]],
      x = P.getX(i),
      c = Math.cos(a[2]),
      s = Math.sin(a[2]),
      // no two locks are lifted the same
      own = 1 + 0.12 * Math.sin(x * 60 + 1) * smooth(4, 14, d),
      z = P.getZ(i) * (1 - 0.72 * smooth(0, 13, d));
    // bent, not pushed: what was in front of a strand is under it afterwards, so a thick head of hair stays thick
    P.setY(i, jaw - (a[0] + (b[0] - a[0]) * f) * own - z * s);
    P.setZ(i, z * c - (a[1] + (b[1] - a[1]) * f) * own);
    N.setXYZ(i, N.getX(i), N.getY(i) * c - N.getZ(i) * s, N.getY(i) * s + N.getZ(i) * c);
  }
  return g;
}
let studio = null;
function build() {
  const scene = new THREE.Scene(),
    flat = new THREE.Scene(),
    u = { tC: { value: null }, tM: { value: null } };
  scene.add(new THREE.DirectionalLight('#fff', 2));
  // colour over how much of the pixel is them, squeezed into 8 bits: the picture goes through the light of the world later
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `precision highp float; in vec2 v; out vec4 o; uniform sampler2D tC,tM;
void main(){ float a=texture(tM,v).r; o=vec4(sqrt(clamp(texture(tC,v).rgb/max(a,.004)*.5,0.,1.)),a); }`,
    }),
  );
  quad.frustumCulled = false;
  flat.add(quad);
  return {
    scene,
    flat,
    u,
    cam: new THREE.PerspectiveCamera(12, W / H, 0.1, 12),
    lens: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    mask: new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide }),
    clear: new THREE.Color(),
  };
}
const at = new THREE.Vector3(),
  turn = new THREE.Quaternion(),
  angles = new THREE.Euler();
/**
 * The three stills of one person as one texture. flip: 1 looks to the right, -1 to the left. In four steps, so that it can be spread
 * over as many frames: getting dressed, then one still at a time. Returns the strip
 */
function* shoot(r, look, flip) {
  const { scene, flat, u, cam, lens, mask, clear } = (studio ||= build()),
    rt = (type, w = W, h = H, samples = 4) =>
      new THREE.WebGLRenderTarget(w, h, { type, samples, depthBuffer: samples > 0 }),
    colour = rt(THREE.HalfFloatType),
    white = rt(THREE.UnsignedByteType),
    strip = rt(THREE.UnsignedByteType, W, H * ROWS, 0),
    body = makeBody(look),
    by = body.bones.by,
    size = body.size * body.look.head,
    tall = TALL * size,
    // the face, then us on one side of it and the sun on the other
    face = Math.atan2(G.sun.value.x, G.sun.value.z) - flip * SUN,
    from = face - flip * TURN,
    far = 3.2 * size,
    hair = body.root.getObjectByName('hair'),
    // a child's head sits lower on the body
    low = body.rest ? BONES[INDEX.head].at[1] - body.rest[INDEX.head][1] : 0,
    blown = hair.visible && (hair.geometry = blow(hair.geometry.clone(), JAW[1] - low));
  let done = false;
  try {
    strip.texture.generateMipmaps = false;
    body.root.position.set(0, HIGH, 0);
    body.root.rotation.y = face;
    const bend = (bone, x, y, z) => bone.quaternion.multiply(turn.setFromEuler(angles.set(x, y, z)));
    bend(by.neck, 0.1, 0, 0);
    bend(by.head, 0.04, -flip * 0.06, flip * 0.05);
    body.face.look(flip * 0.35, 0);
    const list = stills(body.look);
    for (let i = 0; i < ROWS; i++) {
      yield;
      const old = [r.getRenderTarget(), r.getClearAlpha(), r.shadowMap.needsUpdate, r.autoClear],
        was = r.getClearColor(clear).getHex();
      scene.add(body.root);
      scene.updateMatrixWorld(true);
      // between the eyes, which stand in the upper third, the face a little ahead of the middle: what flies behind it needs the room
      by.head.getWorldPosition(at);
      at.x -= Math.sin(face) * tall * 0.3;
      at.y += EYES[1] * size - tall * 0.26;
      at.z -= Math.cos(face) * tall * 0.3;
      cam.fov = (Math.atan(tall / 2 / far) * 360) / Math.PI;
      cam.position.set(at.x + Math.sin(from) * far, at.y + 0.04 * far, at.z + Math.cos(from) * far);
      cam.up.set(Math.cos(from) * flip * ROLL, 1, -Math.sin(from) * flip * ROLL);
      cam.lookAt(at);
      cam.updateProjectionMatrix();
      body.face.blend(list[i][0]);
      body.face.blink(list[i][1]);
      r.setClearColor(0, 0);
      r.shadowMap.needsUpdate = false;
      r.autoClear = false;
      // once in colour and once in plain white: the second says where they are, whatever the paint does with the fourth number
      for (const [t, m] of [
        [colour, null],
        [white, mask],
      ]) {
        scene.overrideMaterial = m;
        r.setRenderTarget(t);
        r.clear();
        r.render(scene, cam);
      }
      scene.overrideMaterial = null;
      u.tC.value = colour.texture;
      u.tM.value = white.texture;
      strip.viewport.set(0, i * H, W, H);
      r.setRenderTarget(strip);
      r.render(flat, lens);
      body.root.removeFromParent();
      r.setRenderTarget(old[0]);
      r.setClearColor(was, old[1]);
      r.shadowMap.needsUpdate = old[2];
      r.autoClear = old[3];
    }
    done = true;
    return strip;
  } finally {
    body.dispose();
    blown && blown.dispose();
    colour.dispose();
    white.dispose();
    if (!done) strip.dispose();
  }
}
/** builds the paint for this small scene while nobody is waiting for it, then takes one strip for nobody, so that all is in place */
async function warm(r) {
  const { scene, flat, cam, lens, mask } = (studio ||= build()),
    t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }),
    // cloth with a drawing on it and cloth without are two kinds of paint. Both stay: with the last one who wears it, a paint is gone
    bodies = (studio.keep = ['risky', 'none'].map((print) => makeBody({ top: { id: 'tee', print } }))),
    /** the target decides which version of a material is built */
    ask = (s, c) => {
      const old = r.getRenderTarget();
      r.setRenderTarget(t);
      const done = r.compileAsync(s, c);
      r.setRenderTarget(old);
      return done;
    };
  try {
    for (const b of bodies) scene.add(b.root);
    const own = ask(scene, cam);
    for (const b of bodies) b.root.traverse((o) => o.isMesh && (o.material = mask));
    const plain = ask(scene, cam);
    for (const b of bodies) b.root.removeFromParent();
    await Promise.all([own, plain, ask(flat, lens)]);
    for (const it = shoot(r, NOBODY, 1); ; ) {
      const q = it.next();
      if (q.done) return void q.value.dispose();
      await new Promise((ok) => setTimeout(ok, 30));
    }
  } finally {
    t.dispose();
  }
}
export class Portrait {
  constructor(R) {
    this.R = R;
    this.strips = new Map(); // the one used last stands last
    this.names = new WeakMap();
    this.none = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    this.none.needsUpdate = true;
    this.tex = this.none;
    this.row = this.shake = 0;
    bodyReady.then((ok) => ok && warm(R.r).finally(() => (this.open = true)));
  }
  dispose() {
    this.forget();
    this.none.dispose();
  }
  forget() {
    this.job?.it.return();
    this.job = null;
    for (const s of this.strips.values()) s.dispose();
    this.strips.clear();
    this.tex = this.none;
  }
  /** what the strip of somebody looking that way is kept under */
  name(look, flip) {
    // another place, another light
    const s = G.sun.value,
      light = [s.x, s.y, s.z].map((v) => v.toFixed(2)).join();
    if (light !== this.light) this.forget();
    this.light = light;
    let id = this.names.get(look);
    if (!id) this.names.set(look, (id = JSON.stringify(look)));
    return flip + id;
  }
  keep(id, strip) {
    this.strips.delete(id);
    this.strips.set(id, strip);
    if (this.strips.size <= KEEP) return strip;
    const [first, gone] = this.strips.entries().next().value;
    gone.dispose();
    this.strips.delete(first);
    return strip;
  }
  /** the strip of somebody looking that way, taken now if it has to be. look: anything makeBody understands */
  ready(look, flip) {
    if (!this.open) return null;
    const id = this.name((look ||= NOBODY), flip),
      job = this.job?.id === id ? this.job : { id, it: this.strips.has(id) ? null : shoot(this.R.r, look, flip) };
    if (job === this.job) this.job = null;
    let strip = this.strips.get(id);
    for (let q; !strip; ) if ((q = job.it.next()).done) strip = q.value;
    return this.keep(id, strip);
  }
  /** one small step towards having everybody in the list, [look, flip], most urgent first. Returns whether there was anything to do */
  prepare(list) {
    if (!this.open) return false;
    for (const [look, flip] of list.slice(0, KEEP)) {
      const id = this.name(look, flip);
      if (this.strips.has(id)) continue;
      if (this.job?.id !== id) {
        this.job?.it.return();
        this.job = { id, it: shoot(this.R.r, look, flip) };
      }
      const q = this.job.it.next();
      if (q.done) {
        this.job = null;
        this.keep(id, q.value);
      }
      return true;
    }
    return false;
  }
  /** look: who. t: seconds since it opened. flip: which way the face looks */
  draw(look, t, flip) {
    this.tex = this.ready(look, flip)?.texture || this.none;
    // effort, then the eyes snap open, too wide for one drawing, then settle into the look they mean it with
    this.row = t < 0.16 ? 0 : t < 0.27 ? 1 : 2;
    // twelve times a second, the way it would be if somebody had to paint every one
    this.shake = Math.floor(t * 12) % 2 && t < 0.2 ? 0.012 : 0;
    this.near = 1 + 0.05 * clamp(t / 0.9);
  }
}
/** somebody without a look yet */
const NOBODY = {};
