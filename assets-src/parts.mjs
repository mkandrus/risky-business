// How hittable is every exact part? For each one: from how many ordinary standing spots it can be hit and caught, and how wide the green on the meter is.
//   node assets-src/parts.mjs [town] [part]        for example: node assets-src/parts.mjs valparaiso mural.eye
// Uses the game's own solver and the game's own meter (Loop.rating in loop.js), with the drawing left out.
// Things that move or are made while the game runs (wheels, the gong, a guard's hat) are not in here: check those in the browser.
import { filesOf } from '../game/js/local.js';
import fs from 'node:fs';
import { register } from 'node:module';
const V3 = `class Vector3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}length(){return Math.hypot(this.x,this.y,this.z)}normalize(){const l=this.length()||1;this.x/=l;this.y/=l;this.z/=l;return this}}`;
/* three.js is not installed here: its classes as things that swallow every call. Enough for files that only make something with it when they load */
const names = 'Vector2 Vector3 Vector4 Quaternion Euler Matrix3 Matrix4 Color Box3 Sphere Ray Raycaster Plane Object3D Group Mesh InstancedMesh SkinnedMesh Points Line LineSegments Sprite Scene BufferGeometry BufferAttribute Float32BufferAttribute InstancedBufferAttribute InstancedBufferGeometry PlaneGeometry BoxGeometry SphereGeometry CylinderGeometry RingGeometry TorusGeometry CircleGeometry Material MeshBasicMaterial MeshStandardMaterial MeshPhysicalMaterial MeshLambertMaterial MeshPhongMaterial MeshToonMaterial MeshDepthMaterial MeshMatcapMaterial ShaderMaterial RawShaderMaterial PointsMaterial LineBasicMaterial SpriteMaterial Texture CanvasTexture DataTexture WebGLRenderTarget DepthTexture PerspectiveCamera OrthographicCamera ShaderChunk ShaderLib UniformsUtils DoubleSide MathUtils'.split(' ');
const three = `const f=function(){};const P=new Proxy(f,{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?function*(){}:k==='prototype'?f.prototype:P,set:()=>true,apply:()=>P,construct:()=>P,defineProperty:()=>true});export default P;${names.map((n) => `export const ${n}=P;`).join('')}`;
const stub = {
  three,
  './render.js': `${V3} export const THREE={Vector3}`,
  './audio.js': 'export const sfx=new Proxy({},{get:()=>()=>{}}),heat=0,tension=0,bounce=0',
  './ui.js': 'export const esc=0,level=0,LEVELS=[]',
};
register(
  'data:text/javascript,' +
    encodeURIComponent(
      `const S=${JSON.stringify(stub)};export async function resolve(s,c,n){const k=s==='three'?s:'./'+s.split('/').pop();return S[k]&&(k===s||/^\\.\\.?\\//.test(s)&&!/map|rip/.test(s))?{url:'data:text/javascript,'+encodeURIComponent(S[k]),shortCircuit:true}:n(s,c)}`,
    ),
);
const { Loop, newCall } = await import('../game/js/loop.js');
const { Physics } = await import('../game/js/physics.js');
const { PLACES } = await import('../game/js/places.js');
const { solve } = await import('../game/js/shots.js');
const { hangSign, parent, spots } = await import('../game/js/parts.js');
const ball = { r: 0.033, e: 0.88, ex: 0.6 },
  done = (g) => {
    let r;
    do r = g.next();
    while (!r.done);
    return r.value;
  };
export async function town(name) {
  const place =
      (await PLACES[name].make?.()) ||
      JSON.parse(fs.readFileSync(new URL(`../game/${filesOf(name)}${name}.json`, import.meta.url))),
    phys = new Physics(place, PLACES[name]);
  phys.now = 0;
  for (const d of place.dyn) if (d.kind === 'neon') hangSign(phys, place, d);
  return { name, place, phys, cf: PLACES[name] };
}
/** open, level places to stand, about 1.7 m apart */
export function stands({ phys, cf }) {
  const [x0, x1, z0, z1] = cf.play,
    y0 = phys.ground(cf.spots[0][0], 1.5, cf.spots[0][1]),
    out = [];
  for (let x = x0 + 0.9; x < x1 - 0.5; x += 1.7)
    for (let z = z0 + 0.9; z < z1 - 0.5; z += 1.7) {
      const y = phys.ground(x, 1.5, z);
      if (Math.abs(y - y0) < 0.25 && [0.6, 1.2, 1.7].every((h) => phys.near(x, y + h, z).d > 0.35)) out.push({ x, y, z });
    }
  return out;
}
export function measure(t, id, S, tries = 500) {
  const g = Object.assign(Object.defineProperties({}, Object.getOwnPropertyDescriptors(Loop)), { me: { spec: () => ball, a: { pos: S[0] }, p: { tall: 1.7 } }, phys: t.phys, place: t.place, spin: 0, surf: (s) => t.phys.surf[s] || {} }),
    call = { ...newCall(), hits: [id] },
    open = [];
  let n = 0;
  for (const p of S) {
    const L = done(solve(t.phys, t.place, {}, p, { x: p.x, y: p.y + 1.6, z: p.z }, ball, { call, tries, enough: 6 }));
    if (!L.length) continue;
    n++;
    open.push(Math.max(...L.map((q) => g.rateDare(q, p, 9, 5).open || 0)));
  }
  const seen = open.filter((o) => o > 0).sort((a, b) => a - b);
  return { id, n, of: S.length, clear: seen.length, mid: seen[seen.length >> 1] || 0, best: seen.at(-1) || 0 };
}
if (process.argv[1]?.endsWith('parts.mjs')) {
  const [only, part] = process.argv.slice(2);
  for (const name of only ? [only] : ['valparaiso', 'bangkok', 'perugia', 'chapel']) {
    const t = await town(name),
      S = stands(t);
    console.log(`${name}: ${S.length} places to stand.  hit and caught from | meter green from | usual green, best green | size, risk`);
    for (const [id, f] of Object.entries(t.phys.surf)) {
      if (!id.includes('.') || !f.call || (part && id !== part) || !t.phys.surf[parent(id)]) continue;
      const r = measure(t, id, S);
      console.log(
        `  ${id.padEnd(18)} ${String(r.n).padStart(3)} | ${String(r.clear).padStart(3)} | ${(r.mid * 100).toFixed(0).padStart(3)}% ${(r.best * 100).toFixed(0).padStart(3)}% | ${(f.size || 0).toFixed(2)} m, ${f.risk}  x${spots(t.phys, t.place, id).length}  ${f.label}`,
      );
    }
  }
}
