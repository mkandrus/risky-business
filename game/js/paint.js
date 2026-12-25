// The one way to make a material. Everything new (map, people, props, gacha, editor gizmos that sit in the world) asks here, so the
// whole game shares one light, one brush and one palette.
//
//   paint({ color: '#e8562f' })                          flat paint
//   paint({ vertexColors: true, kind: 'wall' })          colour from the geometry (sRGB values converted to linear by you)
//   kind: 'wall' | 'ground' | 'leaf' | 'skin' | 'cloth' | 'hair' | 'metal' | 'glass' | 'water' | 'snow' | 'glow' | 'prop'
//   o: { color, map, vertexColors, kind = 'prop', brush = 1 (0: clean, 1: full brushwork), side, transparent, opacity, alphaTest }
//   more, all optional: { stroke: metres one sheet of strokes covers, gloss 0..1, wet: how much is under water 0..1 or true, metal 0..1, drift 0..2, rim 0..2,
//                         glow: '#..' light it gives by itself, crease: true a thin warm line on rounded edges between planes,
//                         pale: true white stays white out of the sun, one step lighter than other things,
//                         alone: true for something small and round: it throws no shadow on itself, only its form shades it }
// Geometry may carry an optional float attribute `ao` (0 dark .. 1 open).
//
// What it does: the colour you give is the colour in the sun. In shade it becomes another colour, not a darker one (paint/palette.js).
// The border between the two, and every highlight, is cut by brush strokes that sit on the object (paint/brush.js, paint/glsl.js).
// Old MeshStandard/Physical/Lambert/Phong/Toon materials are painted the same way by themselves: see "old materials" below.
import * as THREE from 'three';
import { SLIM, SLIM_PARS } from './paint/slim.js';
import { SNOW, SNOW_PARS } from './paint/snow.js';
import { L, NEAR_N, FAR_N, OVER_N, LUT_N, OVER_FAR } from './paint/light.js';
import { VERT_PARS, VERT, LIGHT, BRUSH, FRAG_PARS, FRAG } from './paint/glsl.js';

/** stroke: metres per sheet. edge: how broken. drift: colour variation. cast: shadow wobble. gloss, metal, slab size, rim */
const KIND = {
  wall: { stroke: 3.4, edge: 0, drift: 0.7, cast: 0, gloss: 0, metal: 0, slab: 1, rim: 0.4 },
  ground: { stroke: 4.6, edge: 0, drift: 0.8, cast: 0, gloss: 0, metal: 0, slab: 1, rim: 0 },
  leaf: { stroke: 1.5, edge: 0, drift: 0, cast: 0, gloss: 0, metal: 0, slab: 1, rim: 0.6, def: 'K_LEAF' },
  skin: {
    stroke: 0.62,
    edge: 0,
    drift: 0,
    cast: 0,
    gloss: 0,
    metal: 0,
    slab: 1,
    rim: 1,
    def: 'K_SKIN',
    people: 1,
  },
  cloth: { stroke: 1.5, edge: 0, drift: 0, cast: 0, gloss: 0, metal: 0, slab: 1, rim: 0.9, people: 1 },
  hair: {
    stroke: 0.55,
    edge: 0,
    drift: 0,
    cast: 0,
    gloss: 0, // haircuts have their shine drawn on as strands; a ring on top of that looks like pale patches
    metal: 0,
    slab: 1,
    rim: 0.9,
    def: 'K_HAIR',
    people: 1,
  },
  metal: { stroke: 0.8, edge: 0, drift: 0, cast: 0, gloss: 1, metal: 0.9, slab: 1, rim: 0.6, def: 'K_METAL' },
  glass: { stroke: 1.8, edge: 0, drift: 0, cast: 0, gloss: 1, metal: 0, slab: 1, rim: 0.5, def: 'K_GLASS' },
  water: { stroke: 7, edge: 0, drift: 0, cast: 0, gloss: 1, metal: 0, slab: 1, rim: 0, def: 'K_WATER' },
  snow: { stroke: 6, edge: 0, drift: 0, cast: 0, gloss: 0, metal: 0, slab: 1, rim: 0, def: 'K_SNOW' },
  prop: { stroke: 1.15, edge: 0, drift: 0, cast: 0, gloss: 0.55, metal: 0, slab: 1, rim: 0.8 },
};
export const KINDS = [...Object.keys(KIND), 'glow'];
const ONE = { ao: [1] },
  own = new WeakMap(),
  photos = new Map(); // photographs, and the one colour each of them becomes

const cut = (s, a, b) => {
  const i = s.indexOf(a),
    j = s.indexOf(b);
  return i < 0 || j < i ? s : s.slice(0, i) + s.slice(j);
};
/** Rewrites the shader of any of three.js's lit materials. m.userData says what it is; without that, it is guessed */
function dress(m, s) {
  m.shadowSide ??= THREE.DoubleSide; // both sides cast: with the far side alone, light leaks out in a comb under every ledge
  const d = m.userData,
    k = KIND[d.kind] || KIND.prop,
    v = own.get(m) || { a: { value: new THREE.Vector4() }, b: { value: new THREE.Vector4() } },
    b = d.brush ?? 1;
  own.set(m, v);
  v.a.value.set(d.stroke || k.stroke, d.clear ?? k.edge * b, (d.drift ?? k.drift) * Math.min(1, b), k.cast * b);
  v.b.value.set(
    d.gloss ?? k.gloss,
    d.wet ? (d.wet === true ? 0.55 : d.wet) : (d.metal ?? k.metal),
    d.slab ?? k.slab,
    d.rim ?? k.rim,
  );
  Object.assign(s.uniforms, L, { uKind: v.a, uKind2: v.b });
  if (d.kind === 'snow') Object.assign(s.uniforms, SNOW);
  const def = [
    k.def,
    k.people && 'K_PEOPLE',
    d.wet && 'K_WET',
    d.crease && 'K_CREASE',
    d.thin && 'K_THIN',
    d.trim && 'K_TRIM',
    d.pale && 'K_PALE',
    d.alone && 'K_ALONE',
    d.own && 'K_OWN',
    d.stucco && 'K_STUCCO',
  ]
    .filter(Boolean)
    .map((q) => `#define ${q}\n`);
  s.vertexShader = s.vertexShader
    .replace(
      '#include <common>',
      '#include <common>\n' +
        (d.kind === 'skin' ? '#define K_SKIN\n' : '') +
        (d.turn ? `#define TURN vec3(${d.turn})\n` : '') +
        (d.thin ? SLIM_PARS : '') +
        VERT_PARS,
    )
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (d.thin ? SLIM : ''))
    .replace('#include <shadowmap_pars_vertex>', '')
    .replace('#include <shadowmap_vertex>', '')
    .replace('#include <fog_vertex>', '#include <fog_vertex>\n' + VERT);
  let f = s.fragmentShader;
  const ph = m.map && photos.get(m.map.userData.photo);
  if (ph) {
    s.uniforms.uFlat = ph;
    f = f.replace('#include <map_fragment>', 'diffuseColor.rgb *= uFlat;');
  }
  f = f
    .replace(
      '#include <common>',
      `#include <common>\n${def.join('')}#define LUT_N ${LUT_N}\n#define NEAR_N ${NEAR_N}\n#define FAR_N ${FAR_N}\n#define OVER_N ${OVER_N}\n#define OVER_FAR ${OVER_FAR}.\n${ph ? 'uniform vec3 uFlat;' : ''}`,
    )
    .replace('#include <shadowmap_pars_fragment>', LIGHT + BRUSH + (d.kind === 'snow' ? SNOW_PARS : '') + FRAG_PARS)
    .replace(
      '#include <normal_fragment_begin>',
      `float faceDirection = gl_FrontFacing ? 1. : -1.;
#ifdef FLAT_SHADED
  vec3 normal = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
#else
  vec3 normal = normalize(vNormal + 1e-6);
  #ifdef DOUBLE_SIDED
    #ifdef K_SKIN
      if (dot(normal, (viewMatrix * vec4(normalize(cameraPosition - rbVw), 0.)).xyz) < -.25) normal = -normal; // drawn features (an eye, its mirror) are wound either way: what counts is that they face you
    #else
      normal *= faceDirection;
    #endif
  #endif
#endif
vec3 nonPerturbedNormal = normal;`,
    )
    .replace('#include <normal_fragment_maps>', '')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness;')
    .replace(/#include <(clearcoat_normal_fragment_begin|clearcoat_normal_fragment_maps|fog_fragment)>/g, '');
  // none of three.js's own lighting is used, and leaving it out makes a material twice as quick to prepare
  f = f.replace(
    /#include <(lights_pars_begin|lights_physical_pars_fragment|lights_lambert_pars_fragment|lights_phong_pars_fragment|lights_toon_pars_fragment|bsdfs|envmap\w*pars_fragment|gradientmap_pars_fragment|transmission_pars_fragment|iridescence\w*fragment|clearcoat_pars_fragment|normalmap_pars_fragment|bumpmap_pars_fragment|roughnessmap_pars_fragment|metalnessmap_pars_fragment|specularmap_pars_fragment|aomap_pars_fragment|fog_pars_fragment)>/g,
    '',
  );
  // everything between "gather the light" and "write the pixel" is ours
  const a = ['#include <lights_physical_fragment>', '#include <lights_lambert_fragment>', '#include <lights_phong_fragment>', '#include <lights_toon_fragment>'].find((q) => f.includes(q)); // prettier-ignore
  if (a)
    f = cut(f, a, '#include <opaque_fragment>').replace(
      '#include <opaque_fragment>',
      FRAG +
        '#include <opaque_fragment>\n#ifdef OPAQUE\n// a note for the last pass: 1 to .75 how far in the shade, .5 to .25 the same for skin, .18 to .04 for a head seen from the side\n#ifdef K_SKIN\ngl_FragColor.a = rbTurn < .8 + .1 * normal.x ? .18 - .14 * rbDark : .5 - .25 * rbDark;\n#else\ngl_FragColor.a = 1. - .25 * rbDark;\n#endif\n#endif\n',
    );
  s.fragmentShader = f;
}
/** Old materials. The game has hundreds, many with their own shader patches (cloth, faces). They keep those: we only take over at the
 *  end, where light is added up. So nothing in the game can look photographic, whoever made it. */
const SKINNY = /skin|face|limbs|head|neck/;
function guess(m, key) {
  const d = m.userData;
  if (d.kind) return;
  if (SKINNY.test(key)) d.kind = 'skin';
  else if (/^(cl|knit|sewn|dz(sleeve|socks))/.test(key)) d.kind = 'cloth';
  else if (m.transparent && m.opacity < 0.5 && m.roughness < 0.2) d.kind = 'glass';
  else if (m.metalness > 0.5) d.kind = 'metal';
  else d.kind = 'prop';
  if (d.kind === 'prop') d.gloss = m.roughness < 0.45 ? 0.6 : 0;
}
for (const C of [
  THREE.MeshStandardMaterial,
  THREE.MeshPhysicalMaterial,
  THREE.MeshLambertMaterial,
  THREE.MeshPhongMaterial,
  THREE.MeshToonMaterial,
]) {
  if (C === THREE.MeshPhysicalMaterial) continue; // inherits from Standard
  const mine = new WeakMap(),
    busy = new WeakSet(),
    keys = new WeakMap();
  Object.defineProperty(C.prototype, 'defaultAttributeValues', { value: ONE, configurable: true });
  Object.defineProperty(C.prototype, 'onBeforeCompile', {
    configurable: true,
    get() {
      const m = this;
      const own = mine.get(m);
      // patches are often stacked (the new one calls the old one), so only the outermost call paints
      return (s, r) => {
        const first = !busy.has(m);
        busy.add(m);
        try {
          own?.call(m, s, r);
        } finally {
          if (first) busy.delete(m);
        }
        if (first) dress(m, s);
      };
    },
    set(f) {
      mine.set(this, f);
    },
  });
  Object.defineProperty(C.prototype, 'customProgramCacheKey', {
    configurable: true,
    get() {
      const m = this,
        own = keys.get(m);
      return () => {
        const mark = own?.call(m) ?? mine.get(m)?.toString() ?? '';
        guess(m, mark);
        const d = m.userData;
        return `paint ${d.kind} ${d.wet ? 'w' : ''}${d.crease ? 'c' : ''}${d.thin ? 't' : ''}${d.trim ? 'r' : ''}${d.own ? 'o' : ''}${d.turn ? 'n' : ''}${d.pale ? 'l' : ''}${d.alone ? 'a' : ''}${d.stucco ? 's' : ''} ${m.map && photos.has(m.map.userData.photo) ? 'p' : ''} ${mark}`;
      };
    },
    set(f) {
      keys.set(this, f);
    },
  });
}
/** the one colour of a photograph before it is made into paint: the average of the picture, in light. assets-src/colours.js writes these
 *  down ahead of time (data/colours.json), so that nobody has to fetch and unpack the pictures themselves */
export function average(img) {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, 32, 32);
  const p = x.getImageData(0, 0, 32, 32).data,
    s = [0, 0, 0];
  for (let i = 0; i < p.length; i += 4) for (let k = 0; k < 3; k++) s[k] += (p[i + k] / 255) ** 2.2;
  return s.map((q) => q / (p.length / 4));
}
let written = {};
/** data/colours.json has arrived */
export const writtenDown = (o) => (written = o);
/** Mark a texture as a photograph: every material that uses it as its colour gets the average instead, as flat paint. Returns what to
 *  do with the picture when it comes, or null when its colour is written down and the picture is not needed */
export function photo(t, url) {
  t.userData.photo = url;
  if (!photos.has(url)) photos.set(url, { value: new THREE.Vector3(0.5, 0.5, 0.5) });
  const set = (v) => {
    const top = Math.max(...v, 1e-3),
      l = (v[0] + v[1] + v[2]) / 3,
      gain = Math.min(2.4, 0.62 / top) ** 0.8; // photographs are darker and greyer than paint
    photos.get(url).value.set(...v.map((q) => Math.max(0, l + (q - l) * 1.35) * gain));
  };
  if (!written[url]) return (img) => set(average(img));
  set(written[url]);
  return null;
}
export function paint(o = {}) {
  const {
    kind = 'prop',
    brush = 1,
    stroke,
    gloss,
    wet,
    clear,
    turn,
    metal,
    drift,
    rim,
    slab,
    crease,
    glow,
    thin,
    trim,
    pale,
    alone,
    own,
    ...rest
  } = o;
  if (kind === 'glow') return new THREE.MeshBasicMaterial(rest);
  if (kind === 'glass') {
    rest.transparent ??= true;
    rest.opacity ??= 0.62;
    rest.depthWrite ??= false;
  }
  if (thin) rest.transparent = true;
  if (glow) rest.emissive = glow;
  const m = new THREE.MeshLambertMaterial(rest),
    d = { kind, brush };
  for (const [k, v] of Object.entries({
    stroke,
    gloss,
    wet,
    clear,
    turn,
    metal,
    drift,
    rim,
    slab,
    crease,
    thin,
    trim,
    own: own || undefined,
    pale,
    alone,
  }))
    if (v !== undefined) d[k] = v;
  m.userData = d;
  return m;
}
