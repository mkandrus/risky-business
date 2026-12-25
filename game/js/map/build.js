// From a map document to a place you can see and play in.
//   buildMap(doc) -> { visual, place, update(item), remove(id), dress(world), doc, stats }
//   loadMap(R, id, onProgress) -> the place, ready for the game: what loadPlace gives for the older towns
// Everything drawn goes through paint(), merged by material, so a whole town is a few dozen draw calls.
import * as THREE from 'three';
import { paint } from '../paint.js';
import { make, placeOf, shadeFor } from './core.js';
import { dress } from './life.js';
import { drawn } from './pictures.js';
import { plant } from '../paint/foliage.js';
import { limbsOf, lumpMesh } from './plants.js';
import { D } from '../detail.js';
import { SKIES } from '../paint/sky.js';
import * as exact from '../sim/dmath.js'; // the same to the last bit in every browser
const MARK = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 },
  // no shadow. thin: wires, flags, rails and poles, whose shadows would only be scribbles
  QUIET = { leaf: 1, water: 0.5, glow: 0, mark: 1, thin: 1 };
/** The far shadow picture is 9 cm to a dot: anything smaller than this, in square metres, cannot be seen in it */
const SPECK = 0.03;
/** draw only these corners in the far shadow picture, whose camera is the widest, and everything in the other pictures */
const lightly = (mesh, big) => {
  mesh.onBeforeShadow = (r, o, c, cam, g) => cam.right > 50 && g.setDrawRange(0, big);
  mesh.onAfterShadow = (r, o, c, cam, g) => g.setDrawRange(0, Infinity);
};
/** the numbers of every piece are kept, so that one can be changed and its batch put together again. In packed arrays they take half
 *  the room, and a phone has little. p, n, c are only ever copied into packed arrays anyway */
const compact = (outs) => {
  for (const o of outs)
    for (const g of Object.values(o.geo)) {
      if (!g.p) continue;
      for (const k of ['p', 'n', 'c']) if (Array.isArray(g[k])) g[k] = new Float32Array(g[k]);
    }
};
const SPLIT = /^near.(wall|metal|prop|leaf)$/;
export function buildMap(doc) {
  const t0 = performance.now(),
    outs = doc.items.map((d) => {
      const o = make(d);
      compact([o]); // one by one: all of them as plain lists is more than an old phone can hold
      return o;
    }),
    visual = new THREE.Group(),
    shade = shadeFor(doc),
    batch = new Map(),
    pics = new Map();
  shade.fill(outs);
  const mats = new Map(),
    matOf = (k) => mats.get(k) || (mats.set(k, matFor(k)), mats.get(k));
  const matFor = (k) => {
    const [zone, m] = k.split('|'),
      kind = m === 'mark' ? 'wall' : m === 'thin' ? 'prop' : m === 'pane' ? 'glass' : m,
      // rim 0: the light along an edge is for round things. On a flat wall seen from the side it turned all of it grey
      q = paint({
        vertexColors: true,
        kind,
        rim: kind === 'wall' ? 0 : undefined,
        brush: m === 'mark' ? 0.5 : zone === 'far' ? 0.6 : 1,
      });
    if (m === 'mark') Object.assign(q, MARK);
    // a pane somebody sits behind: about half as dense as other glass, so that skin and clothes keep their colour
    if (m === 'pane') (q.opacity = 0.36), (q.userData.clear = 0.5);
    return q;
  };
  /** the openness of an item's corners, kept with the item */
  const airOf = (o) => {
    for (const [k, g] of Object.entries(o.geo)) {
      if (k.endsWith('pic')) continue;
      const n = g.p.length / 3,
        a = (g.a = new Float32Array(n));
      if (!k.startsWith('near')) a.fill(1);
      else
        for (let i = 0; i < n; i++)
          a[i] = shade.open(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2], g.n[i * 3], g.n[i * 3 + 1], g.n[i * 3 + 2]);
    }
  };
  outs.forEach(airOf);
  /** a piece's corners, large triangles first. g.big: how many corners those are */
  const sorted = (g) => {
    if (g.big !== undefined) return g;
    const { p, i } = g,
      big = [],
      small = [];
    for (let k = 0; k < i.length; k += 3) {
      const [a, b, c] = [i[k] * 3, i[k + 1] * 3, i[k + 2] * 3],
        ux = p[b] - p[a],
        uy = p[b + 1] - p[a + 1],
        uz = p[b + 2] - p[a + 2],
        vx = p[c] - p[a],
        vy = p[c + 1] - p[a + 1],
        vz = p[c + 2] - p[a + 2],
        A = exact.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
      (A > SPECK ? big : small).push(i[k], i[k + 1], i[k + 2]);
    }
    g.big = big.length;
    g.i = big.concat(small);
    return g;
  };
  /** the heavy materials are kept in squares, so that what is behind you, and what the shadow pictures cannot see, is not drawn */
  const cellOf = (o) =>
    o.item.cell || Math.floor((o.item.at[0] + 21) / 24) + ',' + Math.floor((o.item.at[2] + 47) / 26);
  /** put one batch together again from all the items that are in it */
  const merge = (k) => {
    let nv = 0,
      ni = 0;
    const [zone, m, cell] = k.split('|'),
      L = outs
        .filter((o) => !cell || cellOf(o) === cell)
        .map((o) => o.geo[zone + '|' + m])
        .filter(Boolean),
      cast = zone === 'near' && (QUIET[m] === undefined || m === 'leaf');
    let nb = 0;
    if (cast) for (const g of L) nb += sorted(g).big;
    for (const g of L) (nv += g.p.length / 3), (ni += g.i.length);
    let mesh = batch.get(k);
    if (!nv) return mesh && (mesh.visible = false);
    const P = new Float32Array(nv * 3),
      N = new Float32Array(nv * 3),
      C = new Float32Array(nv * 3),
      A = new Float32Array(nv),
      I = new Uint32Array(ni);
    let v = 0,
      e = 0,
      s = nb;
    for (const g of L) {
      P.set(g.p, v * 3);
      N.set(g.n, v * 3);
      C.set(g.c, v * 3);
      A.set(g.a, v);
      const nl = cast ? g.big : g.i.length;
      for (let i = 0; i < nl; i++) I[e++] = g.i[i] + v;
      for (let i = nl; i < g.i.length; i++) I[s++] = g.i[i] + v;
      v += g.p.length / 3;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    geo.setAttribute('ao', new THREE.BufferAttribute(A, 1));
    geo.setIndex(new THREE.BufferAttribute(I, 1));
    if (!mesh) {
      mesh = new THREE.Mesh(geo, matOf(zone + '|' + m));
      mesh.name = k;
      mesh.matrixAutoUpdate = false;
      mesh.castShadow = cast;
      mesh.receiveShadow = zone === 'near' && m !== 'glow' && m !== 'water';
      if (m === 'mark') mesh.renderOrder = 1;
      batch.set(k, mesh);
      visual.add(mesh);
    } else {
      mesh.geometry.dispose();
      mesh.geometry = geo;
      mesh.visible = true;
    }
    if (cast) lightly(mesh, nb);
  };
  const keys = (o) =>
    Object.keys(o.geo)
      .filter((k) => !k.endsWith('pic'))
      .map((k) => (SPLIT.test(k) ? k + '|' + cellOf(o) : k));
  for (const k of new Set(outs.flatMap(keys))) merge(k);
  /** the leaves: one bed for the whole town, in a few large squares */
  let green = null;
  const dark = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  const grow = () => {
    if (green) visual.remove(green), green.dispose();
    const all = outs.flatMap((o) => o.plants);
    visual.add((green = plant(all, { chunk: 26 })));
    for (const m of green.children) m.castShadow = false;
    // their shadows come from the same few plain lumps that a ball hits: a tenth of the triangles, and calmer edges
    const beds = new Map();
    for (const q of all) {
      const k = Math.floor(q.at[0] / 26) + ',' + Math.floor(q.at[2] / 26),
        b = beds.get(k) || beds.set(k, { p: [], i: [] }).get(k),
        { lumps, limbs } = limbsOf(q),
        add = (v, i) => {
          const n = b.p.length / 3;
          for (const c of v) b.p.push(...c);
          for (const c of i) b.i.push(c + n);
        };
      for (const l of lumps) {
        const { v, i } = lumpMesh(l, q.far || D.plain);
        add(v, i);
      }
      for (const [a, c, r0, r1] of limbs) {
        const ring = (e, r) =>
          [0, 1, 2, 3].map((j) => [e[0] + r * [1, 0, -1, 0][j], e[1], e[2] + r * [0, 1, 0, -1][j]]);
        add(
          [...ring(a, r0), ...ring(c, r1)],
          [0, 1, 2, 3].flatMap((j) => [j, j + 4, (j + 1) % 4, (j + 1) % 4, j + 4, ((j + 1) % 4) + 4]),
        );
      }
    }
    for (const b of beds.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      g.setIndex(b.i);
      g.setDrawRange(0, -1); // nothing for the eye, everything for the shadow pictures. Below zero: with 0 an empty draw is still sent
      const m = new THREE.Mesh(g, dark);
      m.name = 'plant shadows';
      m.castShadow = true;
      m.onBeforeShadow = () => g.setDrawRange(0, Infinity);
      m.onAfterShadow = () => g.setDrawRange(0, -1);
      green.add(m);
    }
  };
  grow();
  /** pictures: one quad each, with its own canvas, drawn when the lettering has loaded */
  const picture = (d) => {
    const c = drawn(d.name, d.w, d.h),
      map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const m = paint({ map, kind: 'wall', rim: 0, brush: 0.6, alphaTest: 0.5 }),
      q = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h).translate(d.w / 2, d.h / 2, 0), m);
    Object.assign(m, MARK, { polygonOffsetFactor: -2 });
    q.receiveShadow = true;
    q.position.set(...d.o);
    q.rotation.y = d.yaw;
    q.renderOrder = 2;
    q.name = 'picture ' + d.name;
    return q;
  };
  const showPics = (o) => {
    for (const q of pics.get(o) || [])
      visual.remove(q), q.material.map?.dispose(), q.material.dispose(), q.geometry.dispose();
    pics.set(
      o,
      o.pics.map((d) => visual.add(picture(d)) && visual.children.at(-1)),
    );
  };
  /** one piece as a group of its own, for things that move */
  const model = (item) => {
    const o = make({ at: [0, 0, 0], ...item }),
      g = new THREE.Group();
    for (const k of Object.keys(o.geo)) {
      if (k.endsWith('pic')) continue;
      const q = o.geo[k],
        geo = new THREE.BufferGeometry(),
        n = q.p.length / 3;
      geo.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3));
      geo.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
      geo.setIndex(q.i);
      const m = new THREE.Mesh(geo, matOf(k));
      m.castShadow = !/mark|thin/.test(k);
      m.receiveShadow = true;
      if (k.endsWith('mark')) m.renderOrder = 1;
      g.add(m);
    }
    for (const d of o.pics) g.add(picture(d));
    return g;
  };
  let place = placeOf(doc, outs);
  const map = {
    doc,
    visual,
    get place() {
      return place;
    },
    outs,
    model,
    /** change or add one item and rebuild only what it touches. Gives back the milliseconds it took. The physics wants a new Physics(place) after */
    update(item) {
      const t = performance.now(),
        i = doc.items.findIndex((q) => q.id === item.id),
        old = i < 0 ? null : outs[i],
        o = make(item, i < 0 ? doc.items.length : i);
      airOf(o);
      if (i < 0) doc.items.push(item), outs.push(o);
      else (doc.items[i] = item), (outs[i] = o);
      for (const k of new Set([...(old ? keys(old) : []), ...keys(o)])) merge(k);
      if (old && pics.has(old)) {
        const g = pics.get(old);
        pics.delete(old);
        for (const q of g) visual.remove(q), q.material.map?.dispose(), q.material.dispose(), q.geometry.dispose();
      }
      if (o.plants.length || old?.plants.length) grow();
      if (map.painted) showPics(o);
      place = placeOf(doc, outs);
      return performance.now() - t;
    },
    remove(id) {
      const i = doc.items.findIndex((q) => q.id === id);
      if (i < 0) return;
      const [o] = outs.splice(i, 1);
      doc.items.splice(i, 1);
      for (const k of keys(o)) merge(k);
      if (o.plants.length) grow();
      for (const q of pics.get(o) || []) visual.remove(q);
      place = placeOf(doc, outs);
    },
    /** the pictures, and everything that moves. Called by World once the fonts are there */
    dress(world) {
      map.painted = 1;
      outs.forEach(showPics);
      if (doc.ends) dress(world, doc, model); // what moves in Valparaíso. A place of its own has its own (transit/stage.js)
    },
  };
  compact(outs);
  map.stats = {
    ms: performance.now() - t0,
    triangles: [...batch.values()].reduce((a, m) => a + m.geometry.index.count / 3, 0),
    batches: batch.size,
  };
  return map;
}
export async function loadMap(R, id, look = '', onProgress = () => {}) {
  // the map, and where hands can hold on (made by assets-src/holds.mjs)
  const [r, h] = await Promise.all([fetch(`data/maps/${id}.json`), fetch(`data/holds_${id}.json`)]);
  if (!r.ok) throw new Error('could not load the map of ' + id);
  const doc = await r.json(),
    L = doc.light;
  onProgress(0.3);
  R.setSky({ ...(SKIES[doc.sky] || SKIES.gold), ...L });
  onProgress(0.6);
  const map = buildMap(doc),
    place = map.place;
  R.scene.add(map.visual);
  place.group = map.visual;
  place.map = map;
  if (h.ok) place.holds = await h.json();
  else console.error('no edges to climb in ' + id);
  place.dress = (world) => map.dress(world);
  return place;
}
