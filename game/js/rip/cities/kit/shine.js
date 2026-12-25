// A polished floor: what is bright in a hall lies on it upside down, and moves as you do. One quad, no second picture of the place: the hall is a
// box, and what its sides and its ceiling look like comes as a few flat shapes. For halls, not for streets. life.js: L.shine({ ... })
//
//   y          height of the floor                      floor   [x0, z0, x1, z1] the part of it that shines
//   box        { min, max } the hall                    a       how strongly, 0..1 (.5)
//   west east north south top     lists of [colour, how strong 0..1, [[u, v], ..]]    west, east: u is z, v is y · north, south: u is x, v is y · top: u is x, v is z
import { THREE } from '../../../render.js';
const S = 1024;
export function shine(o) {
  const [X0, Y0, Z0] = o.box.min,
    [X1, Y1, Z1] = o.box.max,
    long = Z1 - Z0,
    wide = X1 - X0,
    high = Y1 - Y0,
    k = Math.min(S / Math.max(long, wide * 2 + 1), S / (high * 3 + wide + 2)), // pixels in a metre
    c = document.createElement('canvas'),
    x = c.getContext('2d'),
    // where each side begins on the sheet, in metres
    at = { west: [0, 0], east: [0, high + 0.5], top: [0, high * 2 + 1], north: [0, high * 2 + wide + 1.5], south: [wide + 0.5, high * 2 + wide + 1.5] }; // prettier-ignore
  c.width = c.height = S;
  for (const [n, [a, b]] of Object.entries(at)) {
    const side = n === 'west' || n === 'east',
      [w, h] = n === 'top' ? [long, wide] : [side ? long : wide, high],
      to = n === 'top' ? ([u, v]) => [v - Z0, u - X0] : side ? ([u, v]) => [u - Z0, v - Y0] : ([u, v]) => [u - X0, v - Y0]; // prettier-ignore
    x.save();
    x.scale(k, k);
    x.beginPath();
    x.rect(a, b, w, h);
    x.clip();
    for (const [col, s, pts] of o[n] || []) {
      x.globalAlpha = s;
      x.fillStyle = col;
      x.beginPath();
      for (const p of pts) x.lineTo(...to(p).map((q, i) => q + (i ? b : a)));
      x.fill();
    }
    x.restore();
  }
  const map = new THREE.CanvasTexture(c);
  map.flipY = false;
  map.colorSpace = THREE.SRGBColorSpace;
  map.premultiplyAlpha = true;
  const [a0, b0, a1, b1] = o.floor,
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([a0, o.y, b0, a0, o.y, b1, a1, o.y, b1, a1, o.y, b0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const V = (a) => new THREE.Vector2(...a),
    m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      uniforms: { uMap: { value: map }, uK: { value: k / S }, uA: { value: o.a ?? 0.5 }, uLo: { value: new THREE.Vector3(X0, Y0, Z0) }, uHi: { value: new THREE.Vector3(X1, Y1, Z1) }, uW: { value: V(at.west) }, uE: { value: V(at.east) }, uT: { value: V(at.top) }, uN: { value: V(at.north) }, uS: { value: V(at.south) } }, // prettier-ignore
      vertexShader:
        'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D uMap; uniform float uK, uA; uniform vec3 uLo, uHi; uniform vec2 uW, uE, uT, uN, uS; varying vec3 vP;
        void main() {
          vec3 d = vP - cameraPosition; float far = length(d); d /= far;
          vec3 r = vec3(d.x, max(-d.y, 1e-4), d.z), q = vec3(abs(r.x) < 1e-4 ? 1e-4 : r.x, r.y, abs(r.z) < 1e-4 ? 1e-4 : r.z);
          float tx = ((q.x > 0. ? uHi.x : uLo.x) - vP.x) / q.x, tz = ((q.z > 0. ? uHi.z : uLo.z) - vP.z) / q.z, ty = (uHi.y - vP.y) / q.y, t = min(ty, min(tx, tz));
          vec3 h = vP + q * t - uLo; vec2 uv;
          if (t == ty) uv = uT + h.zx; else if (t == tx) uv = (q.x > 0. ? uE : uW) + h.zy; else uv = (q.z > 0. ? uS : uN) + h.xy;
          vec4 c = textureLod(uMap, uv * uK, clamp(log2((far + t) * .05), 0., 3.));
          float f = uA * (.22 + .78 * pow(1. - r.y, 2.5));
          gl_FragColor = c.a > 0. ? vec4(c.rgb / c.a, 1.) : vec4(0.);
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb, 1.) * c.a * f;
        }`,
    }),
    mesh = new THREE.Mesh(g, m);
  mesh.name = 'polished floor';
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  return { mesh, drop: () => (g.dispose(), m.dispose(), map.dispose()) };
}
