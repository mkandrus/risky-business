// What the map kit does not draw: cloth that moves, lettering, paper lanterns, lamplight on the ground, steam and falling leaves.
// Each is one mesh for the whole alley, moved by its shader, so all of it together is seven draws and nothing to do for the processor.
//
//   const layer = dress(outs, extra)    outs: what the pieces left on their lists (see wood.js)
//   layer.group     layer.tick(dt)      the wind and the lamps
import { THREE } from '../../render.js';
import { paint } from '../../paint.js';
import { lin, tone } from '../../map/shape.js';
import { sheet, SIGNS } from './signs.js';
import { C } from './look.js';
const WIND = { uT: { value: 0 }, uGust: { value: 1 } },
  geoOf = (o) => {
    const g = new THREE.BufferGeometry();
    for (const [k, [n, a]] of Object.entries(o.at)) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    if (o.i) g.setIndex(o.i);
    return g;
  },
  patch = (m, key, head, body, tail) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, WIND);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uT, uGust;\n' + head)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + body);
      if (tail) s.fragmentShader = tail(s.fragmentShader);
    };
    m.customProgramCacheKey = () => 'alley ' + key;
    return m;
  };
/** cloth and signs. Every quad is cut into n pieces; its lower edge moves most */
function cloths(list) {
  const { canvas, at } = sheet(),
    map = new THREE.CanvasTexture(canvas),
    A = { position: [3, []], normal: [3, []], uv: [2, []], color: [3, []], ao: [1, []], sway: [3, []] },
    ix = [],
    [w0, w1, w2, w3] = at.white,
    white = [(w0 + w2) / 2, (w1 + w3) / 2],
    L3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  for (const q of list) {
    const [a, b, c, d] = q.P,
      [nu, nv] = q.n,
      S = q.sign && at[q.sign],
      col = lin(S ? '#ffffff' : q.c),
      u = b.map((v, i) => v - a[i]),
      w = d.map((v, i) => v - a[i]),
      n = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]],
      l = Math.hypot(...n) || 1,
      first = A.ao[1].length;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const s = i / nu,
          t = j / nv,
          k = q.uv ? q.uv[0] + (q.uv[1] - q.uv[0]) * s : s;
        A.position[1].push(...L3(L3(a, b, s), L3(d, c, s), t));
        A.normal[1].push(n[0] / l, n[1] / l, n[2] / l);
        A.uv[1].push(...(S ? [S[0] + (S[2] - S[0]) * k, S[3] + (S[1] - S[3]) * t] : white));
        A.color[1].push(...col);
        A.ao[1].push(1);
        A.sway[1].push(q.amp * t ** 1.3, q.ph + s * (q.lag ?? 0.9), q.lift ?? 1);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const e = first + j * (nu + 1) + i,
          f = e + nu + 1;
        ix.push(e, f, f + 1, e, f + 1, e + 1);
      }
  }
  const m = patch(
      paint({
        map,
        vertexColors: true,
        kind: 'wall',
        rim: 0,
        drift: 0,
        brush: 0.4,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
      }),
      'cloth',
      'attribute vec3 sway;\n',
      'transformed += normal * sway.x * (sin(uT * 1.7 + sway.y + position.y) + .5 * sin(uT * 3.1 + sway.y * 2.3) + .5) * uGust;',
    ),
    mesh = new THREE.Mesh(geoOf({ at: A, i: ix }), m);
  mesh.name = 'cloth and signs';
  mesh.castShadow = mesh.receiveShadow = true;
  // a sign lies a centimetre in front of its board: its own shadow there is only a dark line
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  return mesh;
}
/** paper lanterns: one shape, many times, each hanging from its own point */
function lamps(list) {
  const R = [[0.07, -0.1, C.navy], [0.075, -0.145, C.navy], [0.135, -0.2, 0.75], [0.175, -0.29, 0.92], [0.185, -0.36, 1.12], [0.175, -0.43, 1.05], [0.135, -0.52, 0.86], [0.075, -0.575, C.navy], [0.07, -0.61, C.navy], [0, -0.61, C.navy]], // prettier-ignore
    N = 12,
    A = { position: [3, []], color: [3, []], own: [1, []] },
    ix = [],
    put = (x, y, z, c, own) => A.own[1].push(own) && A.position[1].push(x, y, z) && A.color[1].push(...c);
  R.slice(0, -1).forEach((r, k) => {
    const q = R[k + 1],
      dark = typeof r[2] === 'string',
      e = A.own[1].length;
    for (const [s, p] of [[0, r], [1, q]]) // prettier-ignore
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * 6.2832,
          v = dark ? 1 : typeof p[2] === 'string' ? (s ? 0.8 : 0.7) : p[2];
        put(Math.sin(a) * p[0], p[1], Math.cos(a) * p[0], dark ? lin(r[2]) : [v, v, v], dark ? 0 : 1);
      }
    for (let i = 0; i < N; i++) ix.push(e + i, e + i + N + 1, e + i + 1, e + i + 1, e + i + N + 1, e + i + N + 2);
  });
  // the string it hangs from
  const e = A.own[1].length;
  for (const [x, y] of [[-0.008, 0], [0.008, 0], [0.008, -0.1], [-0.008, -0.1]]) put(x, y, 0, lin(C.navy), 0); // prettier-ignore
  ix.push(e, e + 2, e + 1, e, e + 3, e + 2);
  const m = patch(
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      'lamp',
      'attribute float own; attribute vec3 tint; varying vec3 vTint;\n',
      `vTint = mix(vec3(1.), tint, own);
       { float p = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3, a = (sin(uT * 1.3 + p) * .06 + sin(uT * 2.1 + p * 1.4) * .025) * uGust;
         transformed.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * transformed.xy; }`,
      (f) => f.replace('#include <common>', '#include <common>\nvarying vec3 vTint;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTint;'), // prettier-ignore
    ),
    g = geoOf({ at: A, i: ix }),
    mesh = new THREE.InstancedMesh(g, m, list.length),
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0),
    T = [];
  list.forEach((q, i) => {
    M.compose(
      new THREE.Vector3(...q.at),
      Q.setFromAxisAngle(up, q.yaw || 0),
      new THREE.Vector3(q.k * q.w, q.k, q.k * q.w),
    );
    mesh.setMatrixAt(i, M);
    T.push(...lin(q.c).map((v) => Math.min(1, v * 1.12 + 0.02)));
  });
  g.setAttribute('tint', new THREE.InstancedBufferAttribute(new Float32Array(T), 3));
  mesh.name = 'lanterns';
  mesh.frustumCulled = false;
  return mesh;
}
/** warm light on floors and walls: a flat patch with one softer step round it */
function pools(list) {
  const P = [],
    K = [],
    ix = [];
  for (const q of list) {
    const c = lin(q.c),
      n = q.P.length,
      m = [0, 1, 2].map((i) => q.P.reduce((a, p) => a + p[i], 0) / n),
      e = P.length / 3;
    P.push(...m);
    K.push(...c, q.a);
    for (const [k, a] of [[0.62, 1], [0.66, 0.5], [0.97, 0.42], [1, 0]]) // prettier-ignore
      for (const p of q.P) P.push(...p.map((v, i) => m[i] + (v - m[i]) * k)), K.push(...c, q.a * a);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      ix.push(e, e + 1 + i, e + 1 + j);
      for (let r = 0; r < 3; r++) {
        const a = e + 1 + r * n;
        ix.push(a + i, a + n + i, a + n + j, a + i, a + n + j, a + j);
      }
    }
  }
  const mesh = new THREE.Mesh(
    geoOf({ at: { position: [3, P], color: [4, K] }, i: ix }),
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), // prettier-ignore
  );
  mesh.name = 'lamplight';
  mesh.renderOrder = 3;
  return mesh;
}
/** steam: round puffs that rise, grow and thin out. list: [x, y, z, how much, how high] */
function steam(list) {
  const each = 7,
    n = list.length * each,
    B = [],
    g = new THREE.InstancedBufferGeometry();
  list.forEach(([x, y, z, k, h], j) => {
    for (let i = 0; i < each; i++) B.push(x, y, z, k, h, (i + ((j * 0.37) % 1)) / each);
  });
  const d = new THREE.InstancedInterleavedBuffer(new Float32Array(B), 6);
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setAttribute('from', new THREE.InterleavedBufferAttribute(d, 4, 0));
  g.setAttribute('how', new THREE.InterleavedBufferAttribute(d, 2, 4));
  g.instanceCount = n;
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...WIND, uC: { value: new THREE.Color('#fff1d6') } },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float uT; attribute vec4 from; attribute vec2 how; varying vec2 vP; varying float vA;
        void main() { float t = fract(uT * .16 + how.y), r = from.w * (.35 + t * .9);
          vec4 p = viewMatrix * vec4(from.xyz + vec3(sin(t * 5. + how.y * 9.) * .12 * how.x * t + t * t * .3 * how.x, t * how.x, cos(t * 4. + how.y * 7.) * .06), 1.);
          p.xy += position.xy * r; vP = position.xy; vA = smoothstep(0., .15, t) * (1. - t) * (1. - t);
          gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform vec3 uC; varying vec2 vP; varying float vA;
        void main() { float d = length(vP); gl_FragColor = vec4(uC, vA * .34 * (1. - smoothstep(.72, 1., d))); 
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.name = 'steam';
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return mesh;
}
/** a leaf now and then from the tree. at: the middle of its crown */
function leaves([x, y, z], n = 14) {
  const g = new THREE.InstancedBufferGeometry(),
    B = [];
  for (let i = 0; i < n; i++)
    B.push(x + Math.sin(i * 2.4) * (0.6 + (i % 5) * 0.55), y, z + Math.cos(i * 2.4) * (0.6 + (i % 5) * 0.55), i / n);
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-0.075, 0, 0, 0, -0.035, 0, 0.075, 0, 0, 0, 0.035, 0], 3),
  );
  g.setAttribute('from', new THREE.InstancedBufferAttribute(new Float32Array(B), 4));
  g.instanceCount = n;
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...WIND, uC: { value: new THREE.Color('#e0a83c') }, uD: { value: new THREE.Color('#c9702f') } },
      side: THREE.DoubleSide,
      vertexShader: `uniform float uT; attribute vec4 from; varying float vK;
        void main() { float q = uT * .045 + from.w, t = fract(q) * 2.2, a = uT * 2.1 + from.w * 40.; vK = step(.5, fract(from.w * 7.3));
          vec3 p = from.xyz; float f = min(t, 1.); p.y = mix(from.y, .02, f); p.x += (sin(f * 14. + from.w * 9.) * .3 - f * .8) ; p.z += cos(f * 11. + from.w * 5.) * .25;
          float air = 1. - step(1., t); vec3 v = position; float s = sin(a) * air, c = mix(1., cos(a), air);
          v = vec3(v.x * c, v.x * s + v.y * .5 * air, mix(v.y, v.y * c, air)); v *= 1. - smoothstep(2., 2.2, t);
          gl_Position = projectionMatrix * viewMatrix * vec4(p + v, 1.); }`,
      fragmentShader: `uniform vec3 uC, uD; varying float vK; void main() { gl_FragColor = vec4(mix(uC, uD, vK), 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.name = 'leaves';
  mesh.frustumCulled = false;
  return mesh;
}
export function dress(outs, { crown } = {}) {
  const group = new THREE.Group(),
    all = (k) => outs.flatMap((o) => o[k] || []),
    add = (L, f) => L.length && group.add(f(L));
  group.name = 'cloth, lamps, steam';
  add(all('soft'), cloths);
  add(all('lamps'), lamps);
  add(all('pools'), pools);
  add(all('steam'), steam);
  if (crown) group.add(leaves(crown));
  let t = 0;
  return {
    group,
    tick(dt) {
      t += dt;
      WIND.uT.value = t;
      WIND.uGust.value = 0.55 + 0.35 * Math.sin(t * 0.23) + 0.25 * Math.sin(t * 0.61 + 1);
    },
  };
}
export { SIGNS, tone };
