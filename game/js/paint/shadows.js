// Three shadow pictures, all taken along the sun or straight down, never from the camera, so nothing shimmers when you look around:
//   near   crisp, 34 m around the player, every frame, moved in whole texels
//   far    the rest of the town, retaken only when you have walked a while
//   over   from straight above: how close is the thing on top of me? That is the dark under a car, a bench or a shoe
import * as THREE from 'three';
import { L, NEAR_N, FAR_N, OVER_N, OVER_FAR } from './light.js';
import { D } from '../detail.js';

const NEAR = 17,
  FAR = 60,
  OVER = 17;
const map = (n) => {
  const t = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(n, n, THREE.UnsignedIntType) }), // prettier-ignore
    d = t.depthTexture;
  d.format = THREE.DepthFormat;
  d.compareFunction = THREE.LessEqualCompare;
  d.minFilter = d.magFilter = THREE.LinearFilter;
  return t;
};
const lamp = (n, half, far) => {
  const l = new THREE.DirectionalLight(0xffffff, 0),
    s = l.shadow;
  l.castShadow = true;
  s.mapSize.set(n, n);
  s.map = map(n);
  Object.assign(s.camera, { left: -half, right: half, top: half, bottom: -half, near: 0.1, far });
  s.camera.updateProjectionMatrix();
  s.autoUpdate = false;
  l.matrixAutoUpdate = true;
  return l;
};
const R = new THREE.Vector3(),
  U = new THREE.Vector3(),
  C = new THREE.Vector3(),
  Z = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0);
export class Shadows {
  constructor(scene) {
    this.scene = scene;
    this.sun = lamp(NEAR_N, NEAR, 120);
    this.farSun = lamp(FAR_N, FAR, 420);
    this.over = lamp(OVER_N, OVER, OVER_FAR + 0.1);
    this.all = [this.sun, this.farSun, this.over];
    L.uNear.value = this.sun.shadow.map.depthTexture;
    L.uFar.value = this.farSun.shadow.map.depthTexture;
    L.uOver.value = this.over.shadow.map.depthTexture;
    L.uNearM.value = this.sun.shadow.matrix;
    L.uFarM.value = this.farSun.shadow.matrix;
    L.uOverM.value = this.over.shadow.matrix;
    L.uShBox.value.set((NEAR * 2) / NEAR_N, (FAR * 2) / FAR_N, 0, OVER * 2);
    this.n = 0;
    this.farAt = new THREE.Vector3(1e9, 0, 0);
    this.farDir = new THREE.Vector3();
    this.far = FAR;
    this.fresh = 0;
    // people stay out of the far picture: it is kept for minutes, and they would leave their shadow behind
    const matrices = this.farSun.shadow.updateMatrices;
    this.farSun.shadow.updateMatrices = (...q) => {
      this.hide();
      matrices.apply(this.farSun.shadow, q);
    };
    const back = this.over.shadow.updateMatrices;
    this.over.shadow.updateMatrices = (...q) => {
      this.show();
      back.apply(this.over.shadow, q);
    };
    this.hidden = [];
  }
  hide() {
    for (const o of this.scene.children) {
      if (!o.visible) continue;
      let person = false;
      o.traverse((q) => (person ||= q.isSkinnedMesh));
      if (person) this.hidden.push(o);
    }
    for (const o of this.hidden) o.visible = false;
  }
  /** also called after every frame, for when nothing came after the far picture */
  show() {
    for (const o of this.hidden) o.visible = true;
    this.hidden.length = 0;
  }
  /** another place: things still arrive for a moment, so the far picture is taken a few times, not on every frame */
  again() {
    this.fresh = 40;
    this.farAt.setX(1e9);
  }
  /** how far round the player the far picture goes, in metres. A wide town needs more, and its outlines get as much coarser */
  reach(half = FAR) {
    this.far = half;
    Object.assign(this.farSun.shadow.camera, { left: -half, right: half, top: half, bottom: -half });
    this.farSun.shadow.camera.updateProjectionMatrix();
    L.uShBox.value.y = (half * 2) / FAR_N;
    this.again();
  }
  /** put the middle of a picture on a whole texel of itself */
  aim(l, at, dir, dist, texel) {
    Z.copy(dir);
    R.crossVectors(Math.abs(Z.y) > 0.999 ? U.set(0, 0, 1) : UP, Z).normalize();
    U.crossVectors(Z, R);
    const a = Math.round(at.dot(R) / texel) * texel,
      b = Math.round(at.dot(U) / texel) * texel,
      c = Math.round(at.dot(Z));
    C.set(0, 0, 0).addScaledVector(R, a).addScaledVector(U, b).addScaledVector(Z, c);
    l.target.position.copy(C);
    l.position.copy(C).addScaledVector(Z, dist);
    l.updateMatrixWorld();
    l.target.updateMatrixWorld();
    l.shadow.needsUpdate = true;
  }
  attach() {
    for (const l of this.all) if (!l.parent) this.scene.add(l, l.target);
  }
  /** at: the player. cam: looks where the picture is needed most */
  update(at, cam) {
    this.attach();
    const d = L.uSunDir.value;
    cam.getWorldDirection(R);
    const m = Math.hypot(R.x, R.z) || 1;
    this.mid ||= new THREE.Vector3();
    this.mid.set(at.x + (R.x / m) * 9, at.y, at.z + (R.z / m) * 9);
    const late = this.fresh > 0 && this.fresh-- % 8 === 1,
      far = late || this.farAt.distanceTo(at) > 24 || this.farDir.dot(d) < 0.99999;
    // never all three in one frame: the one from above waits
    const above = !this.taken || (!far && this.n++ % (D.stagger ? 6 : 2) === 0),
      rest = D.stagger && this.taken && this.n % 2 === 1; // a phone: every other frame keeps the near picture it has
    if (above) this.aim(this.over, this.mid, UP, 40, (OVER * 2) / OVER_N);
    /* so on a phone who moves casts a frame late, at most */
    if (!rest) this.aim(this.sun, this.mid, d, 60, (NEAR * 2) / NEAR_N);
    this.taken = true;
    this.full = above || far; // this frame has its one extra picture: the ball's mirror waits for the next
    if (far) {
      this.farAt.copy(at);
      this.farDir.copy(d);
      this.aim(this.farSun, at, d, 200, (this.far * 2) / FAR_N);
    }
  }
}
