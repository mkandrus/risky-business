// Posts, plants, cloth and people in front of the camera turn see-through: smooth, in one flat piece, no dots. camrig.js (posts, people)
// and loose.js (the rest) say which ones and how much.
//
// A body is drawn twice, after everything else: first only its depth, then its colour, blended by one number for the whole of it. So you
// never see a cheek through a hand. A post is part of one big mesh of the street, so its triangles are found once, when the place opens.
// While it fades they are left out of the big mesh and drawn by themselves in the same way.
//
// Nothing is compiled for this and no shader is touched, so it works with any paint: the see-through copy of a material is the material
// itself with other blending, and shares its finished program.
import * as THREE from 'three';
import { whose } from './loose.js';
const ORDER = 20, // after glass, marks and the dots of the aim, so those show through. Before what is held up to the lens
  faded = new Map(); // root -> { list: what has to be put back, own: material -> its two copies }
let gl = null,
  ids = 1e9;
/** m, but with some of its settings replaced. Whatever is changed on the copy or read from it is the material's own */
const like = (m, over) => {
  over.id = ids++; // or three.js thinks nothing has changed since the last one
  over.uuid = `${m.uuid}-${over.id}`;
  over.dispose = () => m.dispose(); // three.js only knows the real one, and stumbles over a copy
  const p = new Proxy(Object.create(Object.getPrototypeOf(m)), {
    get: (t, k) => (Object.hasOwn(over, k) ? over[k] : Reflect.get(m, k, m)),
    set: (t, k, v) => Reflect.set(m, k, v, m),
    has: (t, k) => k in m,
  });
  return { p, over };
};
function copies(m) {
  const base = { transparent: true, forceSinglePass: true };
  const c = { depth: like(m, { ...base, colorWrite: false, depthWrite: true, blending: THREE.NoBlending }) };
  // glass, or lines thinner than a pixel, already mix by themselves: they only get fainter
  c.colour = m.transparent
    ? like(m, { ...base, opacity: m.opacity, depthWrite: false })
    : like(m, {
        ...base,
        depthWrite: false,
        depthFunc: THREE.LessEqualDepth,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.ConstantAlphaFactor,
        blendDst: THREE.OneMinusConstantAlphaFactor,
        blendEquationAlpha: null,
        blendSrcAlpha: null,
        blendDstAlpha: null,
        blendAlpha: 1,
      });
  return c;
}
/** let the copies use what has been prepared for the material. False if it has never been drawn: then it cannot fade yet */
function lend(m, c) {
  const has = gl.properties.get(m);
  if (!has.currentProgram) return false;
  Object.assign(gl.properties.get(c.depth.p), has);
  Object.assign(gl.properties.get(c.colour.p), has);
  return true;
}
const each = (m, f) => (Array.isArray(m) ? m.map(f) : f(m));
function start(root) {
  const l = [];
  root.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && !o.userData.veil) l.push(o);
  });
  const list = [],
    own = new Map(), // materials may be shared with somebody who fades by another amount, so nobody shares the copies
    of = (q) => own.get(q) || own.set(q, copies(q)).get(q);
  for (const o of l) {
    const m = o.material;
    if ([m].flat().some((q) => q.visible === false || !lend(q, of(q)))) continue;
    // its own twin for the depth. Same shape, same bones, same face
    let d = null;
    if (![m].flat().every((q) => q.transparent)) {
      const dm = each(m, (q) => of(q).depth.p);
      d = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, dm) : new THREE.Mesh(o.geometry, dm);
      if (o.isSkinnedMesh) {
        d.skeleton = o.skeleton;
        d.bindMode = o.bindMode;
        d.bindMatrix = o.bindMatrix;
        d.bindMatrixInverse.copy(o.bindMatrixInverse);
      }
      d.morphTargetInfluences = o.morphTargetInfluences;
      d.morphTargetDictionary = o.morphTargetDictionary;
      d.frustumCulled = o.frustumCulled;
      d.boundingSphere = o.boundingSphere;
      d.layers = o.layers;
      d.matrixAutoUpdate = false;
      d.userData.veil = true;
      d.raycast = () => {};
      o.add(d);
      d.matrixWorld.copy(o.matrixWorld);
    }
    const on = each(m, (q) => of(q).colour.p);
    list.push({ o, d, m, on, order: o.renderOrder });
    o.material = on;
  }
  const f = { list, own };
  faded.set(root, f);
  return f;
}
function stop(root) {
  for (const { o, d, m, on, order } of faded.get(root).list) {
    if (o.material === on) o.material = m; // or they put on something else meanwhile
    o.renderOrder = order;
    if (d) o.remove(d);
  }
  faded.delete(root);
}
/** everything back as it was, before a place is cleared away */
export const unveil = () => [...faded.keys()].forEach(stop);
/**
 * How far gone something is: 0 all there, 1 not to be seen. far: metres from the camera. The far ones are drawn first, or the near ones
 * would hide them. What belongs together (a body and the ball in its hand) must have the same
 * Call it for every picture while w is above 0, and once with 0
 */
export function fade(root, w, far = 0) {
  if (!(w > 0.004)) return faded.has(root) && stop(root);
  if (!gl) return;
  const { list, own } = faded.get(root) || start(root),
    at = ORDER + 10 * (1 - Math.min(far, 40) / 40);
  for (const [q, c] of own) {
    lend(q, c);
    if (q.transparent) c.colour.over.opacity = q.opacity * (1 - w);
    else c.colour.over.blendAlpha = 1 - w;
  }
  for (const { o, d, order } of list) {
    if (d) {
      d.renderOrder = at;
      d.visible = w < 0.985; // nothing left to see: leave no hole in the depth either. The shadow stays
    }
    o.renderOrder = at + 1e-3 + Math.min(9, Math.max(0, order)) * 1e-5;
  }
}
// ---------- the street ----------
const FAR = 2; // metres to a square of the map in which the posts are looked up
let posts = [];
/**
 * Find the triangles of everything that may fade; each gets `parts`. l: from lookPast() in camrig.js.
 * things, find: from loose() and finder() in loose.js
 */
export function veil(renderer, scene, l, things = [], find = () => null) {
  gl = renderer;
  for (const k of posts) for (const q of k.parts || []) q.show(false);
  unveil(); // whoever was fading in the last place
  posts = [...l, ...things];
  for (const k of things) k.parts = [];
  const map = new Map();
  for (const k of l) {
    k.parts = [];
    k.r2 = (k.r + 0.06) ** 2;
    const [a, b] = k.ends,
      n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / FAR) + 1,
      e = k.r + 0.1;
    for (let i = 0; i <= n; i++)
      for (const [ex, ez] of [
        [-e, -e],
        [-e, e],
        [e, -e],
        [e, e],
      ]) {
        const x = a[0] + ((b[0] - a[0]) * i) / n + ex,
          z = a[2] + ((b[2] - a[2]) * i) / n + ez,
          c = `${Math.floor(x / FAR)},${Math.floor(z / FAR)}`;
        if (!map.has(c)) map.set(c, new Set());
        map.get(c).add(k);
      }
  }
  // small numbers as keys: this is asked a million times
  const near = new Map([...map].map(([c, s]) => [key(...c.split(',').map(Number)), [...s]])),
    users = new Map(),
    v = new THREE.Vector3(),
    meshes = [];
  scene.updateMatrixWorld();
  scene.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.isSprite || !o.visible || Array.isArray(o.material))
      return;
    for (let p = o; p; p = p.parent) if (p.userData.actor || p.userData.ball) return;
    users.set(o.geometry, (users.get(o.geometry) || 0) + 1);
    meshes.push(o);
  });
  for (const o of meshes) {
    const P = o.geometry.attributes.position,
      W = o.geometry.attributes.iPos,
      reach = LEAFY.test(o.name) ? 0.5 : 0.12; // leaves stand out round what a ball hits
    if (W) {
      // the leaves of the painted plants: one card, drawn at many places
      const got = new Map();
      for (let i = 0; i < W.count; i++) {
        const k = find(W.getX(i), W.getY(i), W.getZ(i), reach);
        if (k) (got.get(k) || got.set(k, []).get(k)).push(i);
      }
      for (const [k, i] of got) k.parts.push(new Leaves(o, i));
      continue;
    }
    if (!P || o.geometry.drawRange.count <= 0) continue; // below zero: only casts shadows (map/build.js), and shadows stay
    const I = o.geometry.index?.array,
      n = I ? I.length : P.count,
      M = o.matrixWorld,
      got = new Map(),
      xyz = new Float32Array(9);
    for (let t = 0; t + 2 < n; t += 3) {
      v.fromBufferAttribute(P, I ? I[t] : t).applyMatrix4(M);
      const c = near.get(key(Math.floor(v.x / FAR), Math.floor(v.z / FAR))),
        x = find(v.x, v.y, v.z, reach);
      if (!c && !x) continue;
      const p = c?.filter((k) => inside(k, [v.x, v.y, v.z], 0));
      if (!x && !p.length) continue;
      for (let j = 0; j < 3; j++) {
        if (j) v.fromBufferAttribute(P, I ? I[t + j] : t + j).applyMatrix4(M);
        xyz[j * 3] = v.x, xyz[j * 3 + 1] = v.y, xyz[j * 3 + 2] = v.z; // prettier-ignore
      }
      const k = p?.find((k) => inside(k, xyz, 3) && inside(k, xyz, 6)) || (x && whose(find, xyz, reach));
      if (k) {
        if (!got.has(k)) got.set(k, []);
        got.get(k).push(t);
      }
    }
    if (!got.size) continue;
    // the same shape used in several places: leaving a post out of one must not take it from the others
    if (users.get(o.geometry) > 1 || !I) {
      const g = new THREE.BufferGeometry().copy(o.geometry);
      for (const [name, a] of Object.entries(o.geometry.attributes)) g.setAttribute(name, a);
      if (!I) g.setIndex(Array.from({ length: P.count }, (_, i) => i));
      o.geometry = g;
    }
    for (const [k, tris] of got) k.parts.push(new Part(o, tris));
  }
  return l;
}
const key = (x, z) => (x + 5000) * 10000 + z + 5000;
/** is the corner at p[i] on this post? It may go on a little at either end */
function inside(k, p, i) {
  const [a, b] = k.ends,
    dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2],
    x = p[i] - a[0],
    y = p[i + 1] - a[1],
    z = p[i + 2] - a[2],
    l2 = dx * dx + dy * dy + dz * dz || 1,
    t = (x * dx + y * dy + z * dz) / l2,
    e = 0.35 / Math.sqrt(l2);
  if (t < -e || t > 1 + e) return false;
  return (x - dx * t) ** 2 + (y - dy * t) ** 2 + (z - dz * t) ** 2 < k.r2;
}
const LEAFY = /leaf|leaves|boughs/;
/** a mesh with a piece of another one in it */
function own(o, g) {
  const m = new THREE.Mesh(g, o.material);
  m.castShadow = o.castShadow;
  m.receiveShadow = o.receiveShadow;
  m.renderOrder = o.renderOrder;
  m.layers.mask = o.layers.mask;
  m.matrixAutoUpdate = false;
  m.frustumCulled = false;
  m.name = 'post';
  return m;
}
/** what one post has in one mesh of the street */
class Part {
  constructor(o, tris) {
    this.from = o;
    this.geo = o.geometry;
    this.tris = tris;
    this.on = false;
  }
  /** made the first time it is needed: most posts and plants never get in the way */
  make() {
    const { from: o, tris } = this,
      I = o.geometry.index.array,
      g = new THREE.BufferGeometry(),
      ix = new I.constructor(tris.length * 3);
    tris.forEach((t, i) => ix.set(I.subarray(t, t + 3), i * 3));
    for (const [name, a] of Object.entries(o.geometry.attributes)) g.setAttribute(name, a);
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    this.ix = ix;
    this.mesh = own(o, g);
  }
  show(on) {
    if (on === this.on) return;
    this.on = on;
    if (!this.mesh) this.make();
    const { from, geo, mesh, tris, ix } = this;
    if (on) from.add(mesh);
    else {
      fade(mesh, 0);
      from.remove(mesh);
    }
    if (from.geometry !== geo) return; // rebuilt since, by the editor
    const I = geo.index,
      a = I.array;
    for (let i = 0; i < tris.length; ) {
      const s = tris[i];
      let n = 0;
      // in runs, so little has to be sent to the graphics card
      for (; i < tris.length && tris[i] === s + n; i++, n += 3)
        for (let j = 0; j < 3; j++) a[s + n + j] = on ? ix[i * 3] : ix[i * 3 + j];
      I.addUpdateRange(s, n);
    }
    I.needsUpdate = true;
  }
}
/** the leaves of one plant, out of a bed of them (paint/foliage.js). In the bed they shrink to nothing meanwhile */
class Leaves {
  constructor(o, list) {
    this.from = o;
    this.geo = o.geometry;
    this.list = list;
    this.on = false;
  }
  make() {
    const { from: o, geo, list } = this,
      g = new THREE.InstancedBufferGeometry();
    for (const [name, a] of Object.entries(geo.attributes)) {
      if (!a.isInstancedBufferAttribute) {
        g.setAttribute(name, a);
        continue;
      }
      const n = a.itemSize,
        b = new a.array.constructor(list.length * n);
      list.forEach((q, i) => b.set(a.array.subarray(q * n, q * n + n), i * n));
      g.setAttribute(name, new THREE.InstancedBufferAttribute(b, n));
    }
    g.setIndex(geo.index);
    g.instanceCount = list.length;
    this.size = g.attributes.iPos.array;
    this.mesh = own(o, g);
  }
  show(on) {
    if (on === this.on) return;
    this.on = on;
    if (!this.mesh) this.make();
    const { from, geo, mesh, list, size } = this;
    if (on) from.add(mesh);
    else {
      fade(mesh, 0);
      from.remove(mesh);
    }
    const a = geo.attributes.iPos;
    for (let i = 0; i < list.length; ) {
      const s = list[i];
      let n = 0;
      for (; i < list.length && list[i] === s + n; i++, n++) a.array[(s + n) * 4 + 3] = on ? 0 : size[i * 4 + 3];
      a.addUpdateRange(s * 4, n * 4);
    }
    a.needsUpdate = true;
  }
}
/** l: from veils() in camrig.js and covers() in loose.js, w: how far gone */
veil.show = (l) => {
  for (const k of posts) {
    if (!k.shown && !l.includes(k)) continue;
    const w = l.includes(k) ? k.w : 0;
    k.shown = w > 0.004;
    for (const q of k.parts || []) {
      q.show(k.shown);
      if (k.shown) fade(q.mesh, w, k.far);
    }
  }
};
