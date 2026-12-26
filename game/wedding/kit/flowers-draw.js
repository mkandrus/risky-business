// Draws what flowers.js has planted: one mesh for each kind in every 16 m of the place. The colour of a flower belongs to the plant, its leaves
// keep theirs. The wind bends the tops. Only in a page
import { THREE } from '../../js/render.js';
import { paint } from '../../js/paint.js';
import { L } from '../../js/paint/light.js';
import { D } from '../../js/detail.js';
import { lin } from '../../js/map/shape.js';
import { shapeOf } from './flowers.js';
export function flowersOf(outs) {
  const group = new THREE.Group(),
    cells = new Map();
  group.name = 'flowers';
  let n = 0;
  for (const o of outs)
    for (const q of o.flowers || []) {
      if (D.plain && n++ % 5 > 2) continue; // a phone: three of five
      const k = q.kind + '|' + Math.floor(q.at[0] / 16) + ',' + Math.floor(q.at[2] / 16);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(q);
    }
  if (!cells.size) return { group };
  const m = paint({ kind: 'leaf', vertexColors: true, rim: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uWind = L.uWind;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float own; attribute vec3 tint; uniform vec4 uWind;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb = mix(vColor.rgb, tint, own);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float b = min(position.y * position.y * .09, .1) * uWind.z, a = uWind.y * 1.6 + instanceMatrix[3].x * .8 + instanceMatrix[3].z * .6; transformed.xz += vec2(sin(a) + .4 * sin(a * 2.3), cos(a * .8)) * b; }`); // prettier-ignore
  };
  m.customProgramCacheKey = () => 'wedding flowers';
  const M = new THREE.Matrix4(),
    P = new THREE.Vector3(),
    Q = new THREE.Quaternion(),
    T = new THREE.Quaternion(),
    K = new THREE.Vector3(),
    Y = new THREE.Vector3(0, 1, 0),
    U = new THREE.Vector3();
  for (const [key, list] of cells) {
    const f = shapeOf(key.split('|')[0]),
      g = new THREE.BufferGeometry(),
      a = (k, v, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
    a('position', f.p, 3);
    a('normal', f.n, 3);
    a('color', f.c, 3);
    a('own', f.own, 1);
    g.setIndex(f.i);
    const mesh = new THREE.InstancedMesh(g, m, list.length),
      tint = [];
    list.forEach((q, i) => {
      Q.setFromAxisAngle(Y, q.yaw);
      if (q.up) Q.premultiply(T.setFromUnitVectors(Y, U.set(...q.up)));
      mesh.setMatrixAt(i, M.compose(P.set(...q.at), Q, K.setScalar(q.k)));
      tint.push(...lin(q.color));
    });
    g.setAttribute('tint', new THREE.InstancedBufferAttribute(new Float32Array(tint), 3));
    mesh.computeBoundingSphere();
    mesh.name = 'flowers ' + key;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return { group };
}
