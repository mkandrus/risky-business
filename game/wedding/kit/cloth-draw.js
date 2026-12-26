// Draws all cloth of cloth.js: one mesh for every 20 m of the place, one sheet of patterns, one material that lets the hems move. Only in a page
import { THREE } from '../../js/render.js';
import { paint } from '../../js/paint.js';
import { L } from '../../js/paint/light.js';
import { D } from '../../js/detail.js';
import { PATTERNS } from './patterns.js';
function sheet() {
  const N = D.light ? 128 : 256,
    list = Object.values(PATTERNS),
    data = new Uint8Array(N * N * 4 * list.length),
    c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d', { willReadFrequently: true });
  list.forEach(([, draw], i) => {
    x.reset?.();
    draw(x, N);
    data.set(x.getImageData(0, 0, N, N).data, i * N * N * 4);
  });
  const t = new THREE.DataArrayTexture(data, N, N, list.length);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
export function clothOf(outs) {
  const group = new THREE.Group(),
    cells = new Map();
  group.name = 'cloth of the party';
  for (const o of outs)
    for (const q of o.quilt || []) {
      const k = Math.floor(q.p[0] / 20) + ',' + Math.floor(q.p[2] / 20);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(q);
    }
  if (!cells.size) return { group };
  const map = sheet(),
    m = paint({ kind: 'wall', vertexColors: true, rim: 0, drift: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uCloth = { value: map };
    s.uniforms.uWind = L.uWind;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 cl; attribute vec2 sway; varying vec3 vCl; uniform vec4 uWind;') // prettier-ignore
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vCl = cl; transformed += normal * sway.x * (sin(uWind.y * 1.7 + sway.y + position.y) + .5 * sin(uWind.y * 3.1 + sway.y * 2.3) + .4) * uWind.z;'); // prettier-ignore
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCl; uniform highp sampler2DArray uCloth;')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n diffuseColor.rgb *= texture(uCloth, vCl).rgb;',
      );
  };
  m.customProgramCacheKey = () => 'wedding cloth';
  // flags high over the grass throw no shadow: a row of dots on the lawn looked like stepping stones
  const high = (q) => {
      for (let i = 1; i < q.p.length; i += 3) if (q.p[i] < 2.2) return false;
      return true;
    },
    both = [...cells.values()].flatMap((l) => [l.filter((q) => !high(q)), l.filter(high)]).filter((l) => l.length);
  for (const list of both) {
    const P = [], N = [], C = [], U = [], W = [], I = []; // prettier-ignore
    for (const q of list) {
      const b = P.length / 3,
        n = q.p.length / 3,
        nr = new Float32Array(n * 3);
      for (let i = 0; i < q.i.length; i += 3) {
        const [e, f, g] = [q.i[i] * 3, q.i[i + 1] * 3, q.i[i + 2] * 3],
          u = [0, 1, 2].map((k) => q.p[f + k] - q.p[e + k]),
          v = [0, 1, 2].map((k) => q.p[g + k] - q.p[e + k]),
          c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        for (const j of [e, f, g]) for (let k = 0; k < 3; k++) nr[j + k] += c[k];
      }
      for (let i = 0; i < n; i++) {
        const l = Math.hypot(nr[i * 3], nr[i * 3 + 1], nr[i * 3 + 2]) || 1;
        N.push(nr[i * 3] / l, nr[i * 3 + 1] / l, nr[i * 3 + 2] / l);
        C.push(...q.tint);
        U.push(q.uv[i * 2], q.uv[i * 2 + 1], q.layer);
        W.push(q.sway[i * 2], q.sway[i * 2 + 1]);
      }
      for (const v of q.p) P.push(v);
      for (const i of q.i) I.push(i + b);
    }
    const g = new THREE.BufferGeometry(),
      a = (k, v, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
    a('position', P, 3);
    a('normal', N, 3);
    a('color', C, 3);
    a('cl', U, 3);
    a('sway', W, 2);
    g.setIndex(I);
    const mesh = new THREE.Mesh(g, m);
    mesh.name = 'cloth of the party';
    mesh.castShadow = !high(list[0]);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return { group };
}
