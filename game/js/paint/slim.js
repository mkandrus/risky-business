// Wires, rails, window bars, painted lines: whatever is too thin for the screen. Drawn as it is, a wire half a pixel wide comes out as
// a row of dashes that crawl. Here it is never drawn thinner than a pixel and a half, and turns see-through by the same amount instead.
//   const fine = slim(geometry)   takes the thin pieces out of `geometry` and gives them back as their own (or null)
//   (flags and petals come along, and flakes of paint are dropped.) Let the result cast no shadow: it would be dashes or spots
//   new THREE.Mesh(fine, paint({ kind: 'wall', color, thin: true }))
import * as THREE from 'three';

const TUBE = 0.05, // half as thick as this, or less
  STRIP = 0.09,
  FLECK = 0.16, // loose flakes smaller than this are left out
  BIT = 0.75,
  TRIM = 0.14, // sills, ledges, frames: marked, so their shaded side keeps their own colour
  NONE = new THREE.Vector3();
export function slim(geo) {
  const P = geo.attributes.position,
    N = geo.attributes.normal,
    col = geo.attributes.color,
    ix = geo.index?.array || Uint32Array.from({ length: P.count }, (_, i) => i),
    seen = new Map(),
    at = new Uint32Array(P.count),
    up = [];
  for (let i = 0; i < P.count; i++) {
    const k = `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`;
    let w = seen.get(k);
    if (w === undefined) seen.set(k, (w = up.push(up.length) - 1));
    at[i] = w;
  }
  const top = (i) => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  for (let t = 0; t < ix.length; t += 3)
    for (const j of [1, 2]) {
      const a = top(at[ix[t]]),
        b = top(at[ix[t + j]]);
      if (a !== b) up[a] = b;
    }
  const parts = new Map();
  for (let t = 0; t < ix.length; t += 3) {
    const k = top(at[ix[t]]);
    if (!parts.has(k)) parts.set(k, []);
    parts.get(k).push(t);
  }
  const A = new THREE.Vector3(),
    B = new THREE.Vector3(),
    C = new THREE.Vector3(),
    n = new THREE.Vector3(),
    m = new THREE.Vector3(),
    keep = [],
    out = []; // [old vertex, direction, half thickness]
  for (const tris of parts.values()) {
    const box = new THREE.Box3(),
      first = new THREE.Vector3().fromBufferAttribute(P, ix[tris[0]]),
      axis = new THREE.Vector3();
    let area = 0,
      vol = 0,
      tall = 0,
      long = 0,
      flat = true;
    const face = new THREE.Vector3();
    for (const t of tris) {
      A.fromBufferAttribute(P, ix[t]).sub(first);
      B.fromBufferAttribute(P, ix[t + 1]).sub(first);
      C.fromBufferAttribute(P, ix[t + 2]).sub(first);
      for (const q of [A, B, C]) box.expandByPoint(q);
      n.subVectors(B, A).cross(m.subVectors(C, A));
      const a = n.length() / 2,
        e = Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A));
      area += a;
      vol += A.dot(n) / 6;
      tall = Math.max(tall, (2 * a) / Math.max(e, 1e-6));
      if (e > long) {
        long = e;
        axis.subVectors(...(A.distanceTo(B) === e ? [A, B] : B.distanceTo(C) === e ? [B, C] : [C, A])).normalize();
      }
      if (a > 1e-9) {
        n.divideScalar(a * 2);
        if (!face.lengthSq()) face.copy(n);
        else if (Math.abs(face.dot(n)) < 0.99) flat = false;
      }
    }
    const span = box.getSize(m).length(),
      r = flat ? tall / 2 : (2 * Math.abs(vol)) / Math.max(area, 1e-9),
      thin = flat
        ? r < STRIP && span > 12 * r && tris.length <= 2
        : r > 1e-4 && r < TUBE && span > 12 * r && tall < 6 * r;
    if (flat && tris.length < 5 && span < FLECK) continue; // dust
    // a flag, a petal, a sheet of paper: drawn as it is, but its shadow would be a spot on the wall
    if (flat && !thin && span < BIT && tris.length < 9) {
      for (const t of tris) for (let j = 0; j < 3; j++) out.push([ix[t + j], NONE, 9]);
      continue;
    }
    if (!thin || span < 0.2) {
      if (!flat && r > 1e-4 && r < TRIM && span > 6 * r && col?.itemSize === 4)
        for (const t of tris) for (let j = 0; j < 3; j++) col.array[ix[t + j] * 4 + 3] = 32768;
      for (const t of tris) keep.push(ix[t], ix[t + 1], ix[t + 2]);
      continue;
    }
    const dir = new Map();
    if (flat) {
      // the diagonal leans a little; square it up against the longest side
      let best = 0;
      for (const t of tris)
        for (let j = 0; j < 3; j++) {
          A.fromBufferAttribute(P, ix[t + j]);
          B.fromBufferAttribute(P, ix[t + ((j + 1) % 3)]);
          const l = A.distanceTo(B);
          if (l > best && l < long - 1e-5) {
            best = l;
            axis.subVectors(B, A).normalize();
          }
        }
      const side = new THREE.Vector3().crossVectors(face, axis).normalize();
      box.getCenter(C).add(first);
      for (const t of tris)
        for (let j = 0; j < 3; j++) {
          const i = ix[t + j];
          dir.set(at[i], side.clone().multiplyScalar(Math.sign(A.fromBufferAttribute(P, i).sub(C).dot(side)) || 1));
        }
    } else {
      for (const t of tris)
        for (let j = 0; j < 3; j++) {
          const i = ix[t + j],
            v = dir.get(at[i]) || dir.set(at[i], new THREE.Vector3()).get(at[i]);
          v.add(n.fromBufferAttribute(N, i));
        }
      for (const v of dir.values()) v.normalize();
    }
    for (const t of tris) for (let j = 0; j < 3; j++) out.push([ix[t + j], dir.get(at[ix[t + j]]), flat ? -r : r]);
  }
  if (!out.length) return null;
  geo.setIndex(P.count > 65535 ? new THREE.Uint32BufferAttribute(keep, 1) : new THREE.Uint16BufferAttribute(keep, 1));
  const g = new THREE.BufferGeometry(),
    S = new Float32Array(out.length * 4);
  for (const [name, a] of Object.entries(geo.attributes)) {
    const size = a.array.length / a.count,
      q = new a.array.constructor(out.length * size);
    out.forEach(([i], k) => q.set(a.array.subarray(i * size, i * size + size), k * size));
    const b = new THREE.BufferAttribute(q, size, a.normalized);
    b.itemSize = a.itemSize;
    g.setAttribute(name, b);
  }
  out.forEach(([, d, r], k) => S.set([d.x, d.y, d.z, r], k * 4));
  g.setAttribute('aSlim', new THREE.BufferAttribute(S, 4));
  return g;
}
/** in the vertex shader, once the shape is known: as wide as it must be to be seen, and as faint as that is too wide */
export const SLIM_PARS = 'attribute vec4 aSlim; varying float rbFade; uniform float uPix;\n';
export const SLIM = /* glsl */ `
{
  vec3 sw = (modelMatrix * vec4(transformed, 1.)).xyz; float sr = abs(aSlim.w), see = sr, need = .8 * uPix * max(-(viewMatrix * vec4(sw, 1.)).z, .05);
  if (aSlim.w < 0.) { float sd = dot(normalize(mat3(modelMatrix) * aSlim.xyz), normalize(cameraPosition - sw)); see *= sqrt(max(1. - sd * sd, 1e-4)); }
  float sk = clamp(need / see, 1., 16.); rbFade = min(1., see / need); transformed += aSlim.xyz * sr * (sk - 1.);
}
`;
