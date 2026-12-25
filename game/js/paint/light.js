// The one light everything is painted in, as uniforms shared by every material, refreshed once a frame from tuning.js.
import * as THREE from 'three';
import { T, define, onTune } from '../tuning.js';
import { strokeTexture, dabTexture } from './brush.js';
import { hex, table, repair } from './palette.js';
import { D } from '../detail.js';

define(
  'light',
  'Light',
  {
    turn: [0, -180, 180, 'Turn the sun', '°'],
    rise: [0, -40, 40, 'Raise the sun', '°'],
    edge: [0.1, -0.2, 0.5, 'Where the light ends'],
    contact: [1, 0, 2, 'Contact shade'],
    depth: [1, 0.4, 1.8, 'Shadow depth'],
    hue: [1, 0, 1.8, 'Shadow hue shift'],
    bounce: [1, 0, 2, 'Warm bounce from below'],
    rim: [1, 0, 2, 'Lit silhouettes'],
    lit: ['#fff6e2', 'color', 'Sunlight'],
    slab: ['#fff3cf', 'color', 'Highlights'],
    ground: ['#e0683a', 'color', 'Bounced light'],
  },
  { note: 'Sun and shadow. Moves live.' },
);
define(
  'skin',
  'Skin',
  {
    light: ['#efaa9f', 'color', 'Light skin in shade'],
    tan: ['#b9775f', 'color', 'Tan skin in shade'],
    dark: ['#8b4a48', 'color', 'Dark skin in shade'],
    slab: ['#ffe3b4', 'color', 'Sunlit slab'],
    touch: ['#8a1c2c', 'color', 'Line where forms touch'],
    sun: [0.3, 0, 0.7, 'How thin the sunlit slab is'],
  },
  { note: 'Rose out of the sun, one step from the lit skin; a pale butter slab in it.' },
);
define(
  'brush',
  'Brush',
  {
    patch: [1, 0, 2, 'Second tone on walls and floors'],
    slabs: [1, 0, 3, 'Highlight size'],
    wind: [1, 0, 3, 'Wind in the leaves'],
  },
  { note: 'What the strokes look like.' },
);
define(
  'air',
  'Air and distance',
  {
    start: [9, 0, 60, 'Clear up to', 'm'],
    quiet: [48, 10, 400, 'Colours go quiet over', 'm'],
    far: [260, 40, 1500, 'Turn to air over', 'm'],
    most: [0.86, 0, 1, 'At most'],
    strength: [1, 0, 2, 'Haze strength'],
  },
  { note: 'Pushes the background back.' },
);

export const NEAR_N = D.near,
  FAR_N = D.far,
  OVER_N = D.over,
  LUT_N = 20,
  OVER_FAR = 60;
const c3 = (h) => new THREE.Vector3(...hex(h)),
  U = (v) => ({ value: v });
/** what the sky says about the light. setSky() fills it; colours from the sky are multiplied with the tuning */
export const SKY = {
  sun: new THREE.Vector3(-0.5, 0.57, 0.64).normalize(),
  lit: '#ffffff',
  shade: '#ffffff',
  hazeNear: '#5a6660',
  hazeFar: '#a9b7c9',
  hazeSun: '#ffcf9a',
  hi: '#5aa7dc',
  mid: '#9fd6ee',
  lo: '#ffe0b8',
  haze: 1,
  lamps: 0,
  lampTint: '#ffd9b8',
  open: 0.05,
  snowlight: 0,
  snowTint: '#ffffff',
  depth: 1,
  hue: 1,
};
let stroke, dabs, lut, baked;
export const L = {
  uStroke: { get value() { return (stroke ||= strokeTexture()); } }, // prettier-ignore
  uShade: { get value() { return (lut ||= bake()); } }, // prettier-ignore
  uNear: U(null),
  uFar: U(null),
  uOver: U(null),
  uNearM: U(new THREE.Matrix4()),
  uFarM: U(new THREE.Matrix4()),
  uOverM: U(new THREE.Matrix4()),
  uSunDir: U(new THREE.Vector3(0, 1, 0)),
  uLit: U(new THREE.Vector3(1, 1, 1)),
  uHalf: U(new THREE.Vector3(1, 0.96, 0.95)),
  uLampC: U(new THREE.Vector3(1, 1, 1)),
  // one lit room: its corners, the lamp's colour and where it hangs. Empty until lampRoom() is called
  uRoomA: U(new THREE.Vector3(0, 1, 0)),
  uRoomB: U(new THREE.Vector3(0, 0, 0)),
  uRoomC: U(new THREE.Vector3(1, 0.8, 0.55)),
  uRoomL: U(new THREE.Vector3()),
  uDim: U(new THREE.Vector3(1, 1, 1)),
  uThrow: U(new THREE.Vector4()), // light that comes back up from snow: its colour, and how much of it
  uRimC: U(new THREE.Vector3(1, 1, 1)),
  uBounce: U(new THREE.Vector3()),
  uHazeA: U(new THREE.Vector3()),
  uHazeB: U(new THREE.Vector3()),
  uHazeSun: U(new THREE.Vector3()),
  uSkyHi: U(new THREE.Vector3()),
  uSkyMid: U(new THREE.Vector3()),
  uSkyLo: U(new THREE.Vector3()),
  uEdge: U(new THREE.Vector4()),
  uBrush: U(new THREE.Vector4()),
  uFog: U(new THREE.Vector4()),
  uPix: U(0.0016), // how much of the world one pixel covers, a metre away
  uShBox: U(new THREE.Vector4(0.014, 0.07, 0.034, 34)),
  uClock: U(0),
  uSkinA: U(new THREE.Vector3()),
  uSkinB: U(new THREE.Vector3()),
  uSkinC: U(new THREE.Vector3()),
  uTouch: U(new THREE.Vector3()),
  uButter: U(new THREE.Vector3()),
  uSkinSun: U(0),
  uLamp: U(new THREE.Vector2()),
  uWind: U(new THREE.Vector4()),
};
export const dabTex = () => (dabs ||= dabTexture());
function bake() {
  const o = { depth: T.light.depth * SKY.depth, hue: T.light.hue * SKY.hue },
    d = ((baked = SKY.depth + ' ' + SKY.hue), table(LUT_N, o)),
    h = new Uint16Array(d.length);
  for (let i = 0; i < d.length; i++) h[i] = THREE.DataUtils.toHalfFloat(d[i]);
  if (lut) {
    lut.image.data.set(h);
    lut.needsUpdate = true;
    return lut;
  }
  const t = new THREE.Data3DTexture(h, LUT_N, LUT_N, LUT_N);
  t.type = THREE.HalfFloatType;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
let stale = true,
  relut = false;
onTune((p) => {
  stale = true;
  if (p.startsWith('shade.') || p === 'light.depth' || p === 'light.hue') relut = true;
});
/** light one small room. o: { from, to, at } in metres, or nothing for none */
export function lampRoom(o) {
  L.uRoomA.value.set(...(o?.from || [0, 1, 0]));
  L.uRoomB.value.set(...(o?.to || [0, 0, 0]));
  L.uRoomL.value.set(...(o?.at || [0, 0, 0]));
}
/** the sky changed */
export const relight = () => (stale = true);
const UP = new THREE.Vector3(0, 1, 0),
  tmp = new THREE.Vector3();
/** once a frame. Costs nothing when nothing changed */
export function refresh(time, sunOut) {
  L.uClock.value = time;
  const w = T.brush.wind;
  L.uWind.value.set(Math.sin(time * 0.31) * 0.25 + 0.9, time, w * (0.75 + 0.25 * Math.sin(time * 0.7)), 0);
  if (!stale) return;
  stale = false;
  if (relut || (lut && baked !== SKY.depth + ' ' + SKY.hue)) {
    relut = false;
    repair();
    if (lut) bake();
  }
  const l = T.light,
    b = T.brush,
    a = T.air,
    v = L.uSunDir.value.copy(SKY.sun).applyAxisAngle(UP, (l.turn * Math.PI) / 180);
  if (l.rise) {
    tmp.crossVectors(v, UP).normalize();
    v.applyAxisAngle(tmp, (l.rise * Math.PI) / 180);
    if (v.y < 0.08) v.setY(0.08);
  }
  v.normalize();
  sunOut?.copy(v);
  L.uLit.value.copy(c3(l.lit)).multiply(c3(SKY.lit));
  L.uHalf.value.set(1, 0.95, 0.95).multiply(tmp.copy(c3(SKY.lit)).addScalar(1).multiplyScalar(0.5));
  L.uDim.value.copy(c3(SKY.shade));
  L.uThrow.value.set(...hex(SKY.snowTint), SKY.snowlight);
  L.uRimC.value.copy(c3(l.slab)).multiply(c3(SKY.lit)).multiplyScalar(1.04);
  L.uBounce.value.copy(c3(l.ground)).multiplyScalar(l.bounce);
  for (const [u, k] of [
    ['uLampC', 'lampTint'],
    ['uHazeA', 'hazeNear'],
    ['uHazeB', 'hazeFar'],
    ['uHazeSun', 'hazeSun'],
    ['uSkyHi', 'hi'],
    ['uSkyMid', 'mid'],
    ['uSkyLo', 'lo'],
  ])
    L[u].value.copy(c3(SKY[k]));
  L.uSkinA.value.copy(c3(T.skin.light));
  L.uSkinB.value.copy(c3(T.skin.tan));
  L.uSkinC.value.copy(c3(T.skin.dark));
  L.uTouch.value.copy(c3(T.skin.touch));
  L.uButter.value.copy(c3(T.skin.slab)).multiply(c3(SKY.lit));
  L.uSkinSun.value = T.skin.sun;
  L.uEdge.value.set(l.edge, 0, 0, l.contact);
  L.uBrush.value.set(1, 0, b.patch, b.slabs);
  const k = Math.max(0.001, a.strength * SKY.haze);
  L.uFog.value.set(a.start, a.quiet / k, a.far / k, a.most);
  L.uLamp.value.set(SKY.lamps, SKY.open);
}
