// Rougher shapes for a phone, made from the fine ones as the page loads: one for the shadow pictures, and two for people and dogs further away.
// Corners that lie close together become one, and what collapses is left out. The corners themselves stay where they are: only the list of
// triangles gets more parts, and each drawing uses the part it needs. Only what is drawn: nothing here is ever asked by a ball.
//
//   lighten(scene)     look for shapes that haven't got theirs. Phones only (detail.js). Cheap when there is nothing new
import * as THREE from 'three';
import { D } from './detail.js';
const DARK = 0.03, // metres: a texel of the near shadow picture is 3.3 cm
  // people and dogs: from how many metres away, and how far apart corners stay. A phone draws about 1 cm to a dot at 3 m, and 2 cm at 6
  STEPS = [
    [6, 0.02],
    [2.8, 0.009],
  ],
  FEW = 3000; // triangles: below that it isn't worth it, and faces stay whole
/** the triangles that are left when corners within `cell` of each other are one. fine: corners of another colour, or on another side, stay apart */
export function coarser(geo, cell, fine) {
  const P = geo.attributes.position,
    N = fine && geo.attributes.normal,
    C = fine && geo.attributes.color,
    I = geo.index,
    first = new Map(),
    to = new Int32Array(P.count).fill(-1),
    of = (i) => {
      if (to[i] >= 0) return to[i];
      let k = `${Math.round(P.getX(i) / cell)},${Math.round(P.getY(i) / cell)},${Math.round(P.getZ(i) / cell)}`;
      if (N) k += `,${Math.round(N.getX(i))}${Math.round(N.getY(i))}${Math.round(N.getZ(i))}`;
      if (C) k += `,${Math.round(C.getX(i) * 6)},${Math.round(C.getY(i) * 6)},${Math.round(C.getZ(i) * 6)}`;
      if (!first.has(k)) first.set(k, i);
      return (to[i] = first.get(k));
    },
    out = [];
  for (let t = 0; t < I.count; t += 3) {
    const a = of(I.getX(t)),
      b = of(I.getX(t + 1)),
      c = of(I.getX(t + 2));
    if (a !== b && b !== c && a !== c) out.push(a, b, c);
  }
  return out;
}
const eye = new THREE.Vector3(),
  at = new THREE.Vector3();
/** give one shape its two rougher lists. moves: it is somebody, who can be far away or close by */
function parts(geo, moves) {
  if (geo.userData.lod) return geo.userData.lod;
  const n = geo.index.count,
    lists = [coarser(geo, DARK, false), ...(moves ? STEPS.map(([, cell]) => coarser(geo, cell, true)) : [])];
  /* a wall is large triangles already: nothing to gain */
  if (!moves && lists[0].length > n * 0.7) return (geo.userData.lod = {});
  const all = new geo.index.array.constructor(lists.reduce((a, l) => a + l.length, n)),
    where = [];
  all.set(geo.index.array);
  let k = n;
  for (const l of lists) {
    all.set(l, k);
    where.push([k, l.length]);
    k += l.length;
  }
  geo.setIndex(new THREE.BufferAttribute(all, 1));
  geo.setDrawRange(0, n);
  const [dark, ...away] = where;
  return (geo.userData.lod = { n, dark, away });
}
const seen = new WeakSet();
export function lighten(scene) {
  if (!D.light) return;
  scene.traverse((o) => {
    if (!o.isMesh || seen.has(o)) return;
    seen.add(o);
    const g = o.geometry;
    /* whoever draws only a part of itself already, or in several paints, knows better */
    if (!g.index || g.index.count < FEW * 3 || g.groups.length || Array.isArray(o.material) || o.isInstancedMesh)
      return;
    if (g.isInstancedBufferGeometry || Object.keys(g.morphAttributes).length) return;
    if (o.onBeforeShadow !== THREE.Object3D.prototype.onBeforeShadow || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return; // prettier-ignore
    if (!g.userData.lod && g.drawRange.count !== Infinity) return;
    const moves = o.isSkinnedMesh;
    if (!moves && !o.castShadow) return;
    const L = parts(g, moves);
    if (!L.n) return;
    if (moves)
      o.onBeforeRender = (r, s, cam) => {
        const root = o.skeleton?.bones[0] || o,
          d = at.setFromMatrixPosition(root.matrixWorld).distanceTo(eye.setFromMatrixPosition(cam.matrixWorld)),
          i = STEPS.findIndex(([m]) => d > m);
        if (i < 0) g.setDrawRange(0, L.n);
        else g.setDrawRange(...L.away[i]);
      };
    if (o.castShadow) {
      o.onBeforeShadow = () => g.setDrawRange(...L.dark);
      o.onAfterShadow = () => g.setDrawRange(0, L.n);
    }
  });
}
