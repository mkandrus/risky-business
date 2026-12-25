// From the pieces of plan, shell and kit to something you can see: one group for each room, few draws, and only the rooms you can look into.
//   const D = new House(R, rooms)     rooms: { id: { shell: Out, things: [Out] } }
//   D.look(cam)          before every picture: which rooms are to be seen from here
//   D.rooms[id].g        the group of one room, for things that move
import { THREE } from '../../render.js';
import { paint } from '../../paint.js';
import { plant } from '../../paint/foliage.js';
import { L } from '../../paint/light.js';
import { lin } from '../../map/shape.js';
import { ROOMS, DOORWAYS, STAIR, SCREEN, LAND, roomAt } from './plan.js';
import { onWall } from './shell.js';
import { atlas } from './pictures.js';
const MARK = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 },
  flat = { vertexColors: true, rim: 0 };
const cloth = () => {
  const m = paint({ ...flat, kind: 'wall', brush: 0.4, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uClock = L.uClock;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uClock; attribute vec2 sway;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normal * sway.x * (sin(uClock * 1.1 + sway.y + position.y) + .5 * sin(uClock * 2.3 + sway.y * 2.1) + .4);'); // prettier-ignore
  };
  m.customProgramCacheKey = () => 'home cloth';
  return m;
};
const flame = () => {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uClock = L.uClock;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uClock; attribute vec4 lick;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 vec3 to = cameraPosition - position; to.y = 0.; to = normalize(to + vec3(1e-4)); vec3 side = vec3(to.z, 0., -to.x);
 float t = uClock * 7. + lick.w * 3., up = max(lick.y, 0.);
 transformed += side * (lick.x * (.92 + .12 * sin(t * 1.3)) + up * .22 * sin(t + up * 9.)) + to * lick.z + vec3(0., lick.y * (.86 + .2 * sin(t * .8 + lick.w)), 0.);`,
      );
  };
  m.customProgramCacheKey = () => 'home flame';
  return m;
};
/** what the letters after `m:` mean here */
const MATERIAL = {
  wall: () => paint({ ...flat, kind: 'wall', brush: 0.5 }),
  ground: () => paint({ ...flat, kind: 'ground', brush: 0.6 }),
  soft: () => paint({ ...flat, kind: 'wall', brush: 0.4, rim: 0.35 }),
  prop: () => paint({ ...flat, kind: 'prop', brush: 0.5, gloss: 0.5, rim: 0.4 }),
  metal: () => paint({ vertexColors: true, kind: 'metal' }),
  glass: () => paint({ vertexColors: true, kind: 'glass' }),
  pane: () => {
    const m = paint({ vertexColors: true, kind: 'glass' });
    m.opacity = 0.16;
    m.userData.clear = 0.5;
    return m;
  },
  glow: () => paint({ vertexColors: true, kind: 'glow' }),
  water: () => paint({ vertexColors: true, kind: 'water' }),
  mark: () => Object.assign(paint({ ...flat, kind: 'wall', brush: 0.4 }), MARK),
  pic: () => Object.assign(paint({ map: atlas(), kind: 'wall', rim: 0, brush: 0.4 }), MARK),
  // a patch of sun: light on top of whatever lies there
  beam: () =>
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...MARK }), // prettier-ignore
  // lets a little through of what it lies on
  veil: () => Object.assign(paint({ ...flat, kind: 'wall', brush: 0.4 }), { transparent: true, opacity: 0.8, depthWrite: false }, MARK), // prettier-ignore
  thin: () => paint({ ...flat, kind: 'wall', brush: 0.5 }),
  cloth,
  flame,
};
const CALM = { mark: 1, glow: 1, water: 1, thin: 1, pic: 1, pane: 1, beam: 1, veil: 1 }; // no shadow
const ORDER = { mark: 1, pic: 2, veil: 3, beam: 4 };
const attr = (g, name, a, n) => g.setAttribute(name, new THREE.BufferAttribute(a, n));
/** many pieces of one material in one mesh */
function merge(list) {
  let nv = 0,
    ni = 0;
  for (const g of list) (nv += g.p.length / 3), (ni += g.i.length);
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni), T = list[0].uv && new Float32Array(nv * 2); // prettier-ignore
  let v = 0,
    e = 0;
  for (const g of list) {
    P.set(g.p, v * 3);
    N.set(g.n, v * 3);
    C.set(g.c, v * 3);
    if (T) T.set(g.uv, v * 2);
    for (let i = 0; i < g.i.length; i++) I[e++] = g.i[i] + v;
    v += g.p.length / 3;
  }
  const geo = new THREE.BufferGeometry();
  attr(geo, 'position', P, 3);
  attr(geo, 'normal', N, 3);
  attr(geo, 'color', C, 3);
  if (T) attr(geo, 'uv', T, 2);
  geo.setIndex(new THREE.BufferAttribute(I, 1));
  geo.computeBoundingSphere();
  return geo;
}
/** cloth that moves in the draught: curtains with folds, flags, ribbons. One mesh for a room */
function cloths(list, mat) {
  const P = [], N = [], C = [], S = [], I = []; // prettier-ignore
  for (const q of list) {
    const [a, b, c, d] = q.P,
      [nu, nv] = q.n,
      col = lin(q.c),
      u = b.map((v, i) => v - a[i]),
      w = d.map((v, i) => v - a[i]),
      n = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]],
      l = Math.hypot(...n) || 1,
      U = Math.hypot(...u) || 1,
      first = P.length / 3,
      deep = q.folds ? Math.min(0.045, (U / q.folds) * 0.28) : 0;
    n.forEach((v, i) => (n[i] = v / l));
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const s = i / nu,
          t = j / nv,
          f = s * (q.folds || 0) * 6.2832,
          k = Math.sin(f) * deep * (0.55 + 0.45 * t),
          tilt = deep ? Math.cos(f) * 0.75 : 0;
        for (let e = 0; e < 3; e++) {
          const top = a[e] + (b[e] - a[e]) * s,
            low = d[e] + (c[e] - d[e]) * s;
          P.push(top + (low - top) * t + n[e] * k);
          N.push(n[e] - (u[e] / U) * tilt);
        }
        C.push(...col);
        S.push(q.amp * t ** 1.4, (q.ph || 0) + s * 1.6);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const e = first + j * (nu + 1) + i,
          f = e + nu + 1;
        I.push(e, f, f + 1, e, f + 1, e + 1);
      }
  }
  const g = new THREE.BufferGeometry();
  attr(g, 'position', new Float32Array(P), 3);
  attr(g, 'normal', new Float32Array(N), 3);
  attr(g, 'color', new Float32Array(C), 3);
  attr(g, 'sway', new Float32Array(S), 2);
  g.setIndex(I);
  const m = new THREE.Mesh(g, mat);
  m.name = 'cloth';
  return m;
}
/** flames that lick upwards and always turn to you: a big soft one, a bright one in it. list: [x, y, z, height] */
function flames(list, mat) {
  const P = [], C = [], A = [], I = [], S = [[0, -0.04], [0.3, 0.1], [0.36, 0.3], [0.2, 0.62], [0, 1], [-0.24, 0.6], [-0.36, 0.3], [-0.3, 0.1]]; // prettier-ignore
  list.forEach(([x, y, z, h], i) => {
    for (const [k, c, f] of [[1, lin(h > 0.15 ? '#ff8b2e' : '#ffc45a'), 0], [0.58, lin('#ffe58c'), 0.004]]) {
      const e = P.length / 3;
      for (const [u, v] of S) P.push(x, y, z), C.push(...c), A.push(u * h * k, v * h * k, f, i * 1.7);
      for (let j = 1; j < 7; j++) I.push(e, e + j, e + j + 1);
    }
  }); // prettier-ignore
  const g = new THREE.BufferGeometry();
  attr(g, 'position', new Float32Array(P), 3);
  attr(g, 'color', new Float32Array(C), 3);
  attr(g, 'lick', new Float32Array(A), 4);
  g.setIndex(I);
  g.computeBoundingSphere();
  g.boundingSphere.radius += 0.5;
  const m = new THREE.Mesh(g, mat);
  m.name = 'flames';
  return m;
}
// ---------- which rooms can be seen
const V = new THREE.Vector4(),
  M = new THREE.Matrix4();
/** the four corners of every way from room to room, in the world */
const GATES = DOORWAYS.flatMap((d) => {
  // both ends of the stairs count as two ways, one for each flight: upstairs one sees over the lower flight only above the ledge
  if (d.id !== 'top' && d.id !== 'up') return d;
  const [x0, x1] = ROOMS.stairs.x, m = STAIR.mid[1], up = d.id === 'top' ? STAIR.rail + 0.045 : 0; // prettier-ignore
  return [
    { ...d, at: (m + x1) / 2, w: x1 - m, under: d.id === 'up' },
    { ...d, at: (x0 + m) / 2, w: m - x0, y: up, h: d.h - up },
  ];
}).map((d) => {
  const r = ROOMS[d.a],
    y = d.y || 0,
    P = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([s, k]) => onWall(r, d.side, d.at + (s * d.w) / 2, y + k * d.h, -0.08)); // prettier-ignore
  // which way one looks through it from a: along x or z, up or down
  return {
    id: d.id,
    a: d.a,
    b: d.b,
    P,
    under: d.under,
    k: d.side[0] === 'x' ? 0 : 2,
    s: d.side[1] === '1' ? 1 : -1,
    mid: P[0].map((v, i) => (v + P[2][i]) / 2),
  };
});
/** the short wall of the hall stands before the bedroom's door: is all of the door behind it for an eye at p? */
function behindScreen(p, g) {
  const x = SCREEN.x[0], z = SCREEN.z[1], far = g.P[1]; // prettier-ignore
  return p.z < z && p.x > x - ((far[0] - x) * (z - p.z)) / (Math.max(g.P[0][2], far[2]) - z);
}
export class House {
  constructor(R, rooms) {
    this.group = new THREE.Group();
    this.group.name = 'home';
    this.rooms = {};
    this.mats = {};
    this.seen = new Set();
    this.deep = {}; // how many doorways away a room is that can be seen
    this.full = {}; // and whether its furniture is worth drawing
    this.here = null;
    for (const id in ROOMS) {
      const g = new THREE.Group();
      g.name = id;
      this.rooms[id] = { g, parts: rooms[id], done: false };
      this.group.add(g);
    }
  }
  mat(k) {
    return (this.mats[k] ||= (MATERIAL[k] || MATERIAL.wall)());
  }
  /** makes the meshes of one room: the first time somebody could see it, or when there is time */
  make(id) {
    const q = this.rooms[id];
    if (q.done) return;
    q.done = true;
    this.build(q.g, id, [q.parts.shell, ...q.parts.things.filter((o) => o.hung)], false);
    for (const m of q.g.children) m.userData.shell = true;
    this.build(q.g, id, q.parts.things.filter((o) => !o.hung), true); // prettier-ignore
    q.live = {};
    for (const l of q.parts.live) {
      const g = (q.live[l.name] = new THREE.Group());
      g.position.set(...l.at);
      g.rotation.set(0, l.yaw, 0, 'YXZ');
      g.name = l.name;
      g.userData.live = true;
      this.build(g, l.name, [l.out], !l.calm);
      q.g.add(g);
    }
    q.parts = null;
  }
  /** pieces of furniture as meshes in group g, one for each material */
  build(g, name, outs, cast) {
    const by = new Map();
    for (const o of outs)
      for (const [k, geo] of Object.entries(o.geo)) {
        const m = k.split('|')[1];
        (by.get(m) || by.set(m, []).get(m)).push(geo);
      }
    for (const [m, l] of by) {
      const mesh = new THREE.Mesh(merge(l), this.mat(m));
      mesh.name = name + ' ' + m;
      mesh.matrixAutoUpdate = false;
      mesh.castShadow = cast && !CALM[m];
      mesh.userData.cast = mesh.castShadow;
      mesh.receiveShadow = m !== 'glow';
      mesh.renderOrder = ORDER[m] || 0;
      g.add(mesh);
    }
    const soft = outs.flatMap((o) => o.soft || []),
      fire = outs.flatMap((o) => o.flames || []),
      green = outs.flatMap((o) => o.plants);
    if (soft.length) {
      const m = cloths(soft, this.mat('cloth'));
      m.receiveShadow = true;
      g.add(m);
    }
    if (fire.length) g.add(flames(fire, this.mat('flame')));
    if (green.length) {
      const p = plant(green, { chunk: 40 });
      for (const m of p.children) m.castShadow = false;
      g.add(p);
    }
  }
  /** one more room that has no meshes yet. False when all are there */
  more() {
    for (const id in this.rooms) if (!this.rooms[id].done) return this.make(id), true;
    return false;
  }
  look(cam) {
    const p = cam.position,
      here = roomAt(p.x, p.y, p.z, 0.5);
    this.seen.clear();
    for (const id in this.rooms) (this.deep[id] = 9), (this.full[id] = false);
    if (here) {
      M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      this.through(here, null, -1, -1, 1, 1, p, 0, false);
      this.here = here;
    }
    for (const id in this.rooms) {
      const q = this.rooms[id],
        on = !here || this.seen.has(id);
      if (on && !q.done) this.make(id);
      q.g.visible = on;
      const full = !here || this.full[id],
        small = full && (!here || this.deep[id] < 3);
      if (on && (full !== q.full || small !== q.small)) {
        q.full = full;
        q.small = small;
        for (const m of q.g.children) m.visible = m.userData.shell || (m.userData.live ? small : full);
      }
      // what stands on another floor, or far down the line of rooms, throws no shadow into this one
      const near = on && (!here || (ROOMS[id].y === ROOMS[here].y && this.deep[id] < 3));
      if (on && near !== q.near) (q.near = near), q.g.traverse((m) => m.userData.cast && (m.castShadow = near));
    }
  }
  /** on into the next rooms, through the part of the picture that the ways so far leave open */
  through(id, from, x0, y0, x1, y1, p, deep, lattice) {
    this.seen.add(id);
    if (deep < this.deep[id]) this.deep[id] = deep;
    // through the lattice one sees the upper hall, and of the rooms behind it only a bit of wall
    if (deep < 3 && (!lattice || id === 'stairs' || id === 'hall')) this.full[id] = true;
    if (deep > 6 || (lattice && id !== 'stairs' && id !== 'hall')) return;
    for (const g of GATES) {
      if (g === from || (g.a !== id && g.b !== id)) continue;
      // from behind nobody sees through a doorway: the eye is on the side of the room it leads out of
      const e = ((g.k ? p.z : p.x) - g.mid[g.k]) * g.s * (g.a === id ? 1 : -1);
      if (e > 0.35) continue;
      // up through the lattice nobody sees down again into the rooms below
      if (lattice && id === 'stairs' && g.id !== 'top') continue;
      if (g.id === 'sleep' && id === 'hall' && behindScreen(p, g)) continue;
      // the upper flight hides what is under it from everybody who stands on it
      if (g.under && id === 'stairs' && p.y > LAND) continue;
      let a = 2,
        b = 2,
        c = -2,
        d = -2,
        behind = 0;
      for (const q of g.P) {
        V.set(q[0], q[1], q[2], 1).applyMatrix4(M);
        if (V.w < 0.05) behind++;
        else {
          const x = V.x / V.w,
            y = V.y / V.w;
          if (x < a) a = x;
          if (x > c) c = x;
          if (y < b) b = y;
          if (y > d) d = y;
        }
      }
      // wholly behind us there is nothing to see through it, unless we stand on the threshold
      if (behind === 4 && (deep || e < -0.35)) continue;
      if (behind) (a = b = -1), (c = d = 1);
      a = Math.max(a, x0);
      b = Math.max(b, y0);
      c = Math.min(c, x1);
      d = Math.min(d, y1);
      if (c - a > 0.012 && d - b > 0.012)
        this.through(
          g.a === id ? g.b : g.a,
          g,
          a,
          b,
          c,
          d,
          p,
          // round the corner of the hallway one is still in the same room
          deep + (g.id === 'bend' ? 0 : 1),
          lattice || (g.id === 'lattice' && id === 'living'),
        );
    }
  }
}
