// A person: one skeleton, four skinned meshes (skin, cloth, hair, face) built from a look, which is plain JSON.
//
//   const b = makeBody(LOOKS.juno); scene.add(b.root);
//   b.bones.by.head.rotation.y = .3; b.face.set('happy', .8); b.face.look(.5, 0); b.set({ ...b.look, hat: { id: 'cap' } });
//
// makeBody never waits. The sculpted pieces come from data/body/people.bin (loaded once, `bodyReady`); until they are here the
// person has bones and no meshes, and everything asked of the face is remembered.
import * as THREE from 'three';
import { makeBones, BONES, INDEX } from '../anim/skeleton.js';
import { paint } from '../paint.js';
import { build, HELPERS, JOINT, PARTS, share } from './rig.js';
import { HEAD } from './face.js';
import { drawPrint, privatePrint, SIZE } from './prints.js';
import { assemble, makeFace } from './assemble.js';
import { open, unzip } from './store.js';
import { fill, sizeOf } from './wardrobe.js';

let store = null;
export const bodyReady = (async () => {
  const r = await fetch(new URL('../../data/body/people.bin', import.meta.url));
  await privatePrint;
  if (!r.ok) throw new Error('people.bin: ' + r.status);
  store = open(await unzip(await r.arrayBuffer()));
  return true;
})().catch((e) => (console.warn('No people today:', e.message), false));

// ---- bones
const SHARED = BONES.map((b) => b.at),
  /** undoes the rest pose: one matrix per joint, from where the bones are at rest */
  undo = (rest) =>
    [...rest, ...HELPERS.map((h) => rest[INDEX[h.child]])].map((at) =>
      new THREE.Matrix4().makeTranslation(-at[0], -at[1], -at[2]),
    ),
  restInverse = undo(SHARED);
const q0 = new THREE.Quaternion(),
  turn = [0, 0, 0, 1],
  one = new THREE.Vector3(1, 1, 1),
  local = new THREE.Matrix4();
/** the shared skeleton plus the half-way bones, which are worked out here from the real ones each time it is drawn */
class Rig extends THREE.Skeleton {
  constructor(bones, before) {
    const half = HELPERS.map((h) => ({
      matrixWorld: new THREE.Matrix4(),
      h,
      parent: bones.by[h.parent],
      child: bones.by[h.child],
      was: {},
    }));
    super([...bones.list, ...half], restInverse);
    this.half = half;
    this.before = before;
  }
  update() {
    this.before();
    for (const { matrixWorld, h, parent, child, was } of this.half) {
      q0.fromArray(share(turn, child.quaternion.toArray(turn), h, was));
      matrixWorld.multiplyMatrices(parent.matrixWorld, local.compose(child.position, q0, one));
    }
    super.update();
  }
}

// ---- materials: one each for everybody, except cloth with a drawing on it
const mats = [];
/** own: 1 for the people of a town, whose colours must be known again out of the sun too */
function materials(own = 0) {
  if (mats[own]) return mats[own];
  const turn = [JOINT.neck, JOINT.nk, JOINT.head]; // the bones that say whether a face is seen from the front or from the side
  const face = paint({ vertexColors: true, kind: 'skin', brush: 0, own, turn });
  face.side = THREE.DoubleSide;
  face.depthWrite = false; // features lie on the skin in the order they are drawn
  face.polygonOffset = true;
  face.polygonOffsetFactor = -2;
  face.polygonOffsetUnits = -4;
  return (mats[own] = {
    skin: paint({ vertexColors: true, kind: 'skin', brush: 0, own, turn }),
    cloth: paint({ vertexColors: true, kind: 'cloth', brush: 0, own, ...(own && { rim: 0 }) }),
    // every haircut has its shine drawn on already: the paint's own on top of it is ragged pale patches
    hair: paint({ vertexColors: true, kind: 'hair', brush: 0, gloss: 0, own }),
    face,
  });
}
/**
 * The shadow the skin throws comes from a head without a nose: on a face this clean a nose's own shadow reads as a stain. Chin,
 * fringe, hat and ears still throw theirs
 */
let shade = null;
function plainShadow() {
  if (shade) return shade;
  shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  shade.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nif (position.y > 1.475 && abs(position.x) < .05) transformed.z = min(transformed.z, .058);',
    );
  };
  shade.customProgramCacheKey = () => 'plain-face';
  return shade;
}
/** the drawing on a top, both sides on one sheet */
function art({ boxes, print: { top, look } }) {
  const [w, h] = SIZE,
    c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = w;
  c.height = h;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  const any = drawPrint(top, look.top, boxes, (side, hw, hh, base) => {
    const back = side === 'back',
      cx = (back ? 0.75 : 0.25) * w,
      sx = (0.24 * w) / hw,
      sy = (0.48 * h) / hh,
      x0 = back ? w / 2 : 6;
    const inside = (color, draw) => {
      g.save();
      g.beginPath();
      g.rect(x0, 0, (back ? w : w / 2) - x0, h);
      g.clip();
      g.fillStyle = color;
      g.beginPath();
      draw();
      g.fill();
      g.restore();
    };
    inside(base, () => g.rect(x0, 0, w, h));
    return {
      poly: (color, p) =>
        inside(color, () => p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](cx + x * sx, h / 2 - y * sy))),
      disc: (color, x, y, rx, ry = rx, t = 0) =>
        inside(color, () => {
          for (let i = 0; i < 48; i++) {
            const a = (i / 48) * Math.PI * 2,
              u = Math.cos(a) * rx,
              v = Math.sin(a) * ry;
            g[i ? 'lineTo' : 'moveTo'](
              cx + (x + u * Math.cos(t) - v * Math.sin(t)) * sx,
              h / 2 - (y + u * Math.sin(t) + v * Math.cos(t)) * sy,
            );
          }
        }),
    };
  });
  if (!any) return null;
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---- finished outfits, shared by everybody who wears exactly the same
const outfits = new Map();
const u16 = (a) => Uint16Array.from(a, (v) => Math.max(0, Math.min(1, v)) * 65535),
  ball = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.7);
function geometry(m) {
  const g = new THREE.BufferGeometry(),
    set = (n, a, size, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, size, norm));
  set('position', m.P, 3);
  set('normal', m.N, 3);
  set('color', u16(m.C), 3, true);
  set('ao', m.AO, 1);
  set('skinIndex', m.J, 4);
  set('skinWeight', m.K, 4);
  if (m.UV) set('uv', m.UV, 2);
  g.setIndex(new THREE.BufferAttribute(m.F, 1));
  g.boundingSphere = ball;
  return g;
}
function wear(look) {
  // height is a scale and the face is drawn per person: neither makes a different outfit, except that the jaw shapes the head
  const key = JSON.stringify({
    ...look,
    seed: 0,
    height: 0,
    face: Object.fromEntries(
      ['shape', 'nose', 'noseSize', 'blush', 'beard', 'stache', 'glasses', ...PARTS].map((k) => [k, look.face[k]]),
    ),
  });
  let o = outfits.get(key);
  if (!o) {
    const a = assemble(store, look),
      map = art(a);
    o = {
      key,
      users: 0,
      map,
      geo: { skin: geometry(a.skin), cloth: geometry(a.cloth), hair: a.hair && geometry(a.hair) },
      cloth: map ? paint({ vertexColors: true, kind: 'cloth', brush: 0, map }) : materials(look.light ? 1 : 0).cloth,
    };
    outfits.set(key, o);
  }
  o.users++;
  return o;
}
function drop(o) {
  if (!o || --o.users) return;
  outfits.delete(o.key);
  for (const k in o.geo) o.geo[k]?.dispose();
  o.map?.dispose();
  if (o.map) o.cloth.dispose();
}

export function makeBody(look = {}) {
  const bones = makeBones(THREE),
    root = new THREE.Group(),
    said = { mood: ['neutral', 1], gaze: [0, 0], blink: 0, talk: 0 };
  let F = null, // the drawn face
    outfit = null,
    gone = false;
  root.name = 'person';
  root.add(bones.root);
  const rig = new Rig(bones, () => {
    if (F?.update()) parts.face.geometry.attributes.position.needsUpdate = true;
  });
  const empty = new THREE.BufferGeometry(),
    parts = {},
    I = new THREE.Matrix4();
  for (const k of ['skin', 'cloth', 'hair', 'face']) {
    const m = (parts[k] = new THREE.SkinnedMesh(empty, materials()[k]));
    m.name = k;
    m.visible = false;
    m.castShadow = k !== 'face';
    m.receiveShadow = true;
    if (k === 'skin') m.customDepthMaterial = plainShadow();
    m.bind(rig, I);
    m.boundingSphere = ball; // three would measure every corner to find it
    root.add(m);
  }
  parts.face.renderOrder = 1;

  function drawFace(l) {
    parts.face.geometry.dispose();
    F = makeFace(store, l);
    recall();
    F.update();
    const n = F.count,
      J = new Uint8Array(n * 4),
      K = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) (J[i * 4] = HEAD), (K[i * 4] = 1);
    parts.face.geometry = geometry({ P: F.P, N: F.N, C: F.C, AO: new Float32Array(n).fill(1), J, K, F: F.F });
    parts.face.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
  }
  function recall() {
    Array.isArray(said.mood) ? F.set(...said.mood) : F.blend(said.mood);
    F.look(...said.gaze);
    F.blink(said.blink);
    F.talk(said.talk);
  }
  const body = {
    root,
    bones,
    look: fill(look),
    /** where each bone is at rest, [x, y, z] in the order of BONES, before scaling. Only for somebody with other proportions */
    rest: undefined,
    /** a new look, complete or partial: what is left out goes back to the look of `you` */
    set(l) {
      body.look = fill(l);
      body.size = sizeOf(body.look);
      bones.root.scale.setScalar(body.size);
      bones.by.head.scale.setScalar(body.look.head);
      const own = build(body.look),
        rest = own?.rest || SHARED;
      body.rest = own?.rest;
      BONES.forEach((b, i) => {
        const p = b.parent && rest[INDEX[b.parent]];
        bones.list[i].position.set(...rest[i].map((v, k) => v - (p ? p[k] : 0)));
      });
      rig.boneInverses = own ? undo(rest) : restInverse;
      // the face is drawn where the head is on the shared body
      parts.face.bindMatrix.makeTranslation(0, -(own?.drop || 0), 0);
      if (!store || gone) return;
      const old = outfit;
      outfit = wear(body.look);
      drop(old);
      for (const k of ['skin', 'cloth', 'hair']) {
        parts[k].geometry = outfit.geo[k] || empty;
        parts[k].visible = !!outfit.geo[k];
      }
      const mat = materials(body.look.light ? 1 : 0);
      for (const k of ['skin', 'hair', 'face']) parts[k].material = mat[k];
      parts.cloth.material = outfit.cloth;
      drawFace(body.look);
      parts.face.visible = true;
    },
    face: {
      set(name, amount = 1) {
        if (said.mood[0] === name && said.mood[1] === amount) return;
        said.mood = [name, amount];
        F?.set(name, amount);
      },
      /** several moods at once: { happy: .6, wow: .4 } */
      blend(o) {
        said.mood = { ...o };
        F?.blend(o);
      },
      look(x, y) {
        said.gaze = [x, y];
        F?.look(x, y);
      },
      blink(k) {
        said.blink = k;
        F?.blink(k);
      },
      talk(k) {
        said.talk = k;
        F?.talk(k);
      },
    },
    dispose() {
      gone = true;
      drop(outfit);
      outfit = null;
      parts.face.geometry.dispose();
      rig.dispose();
      root.removeFromParent();
    },
  };
  body.set(look);
  if (!store) bodyReady.then((ok) => ok && !gone && body.set(body.look));
  return body;
}
