// What moves in a city, and what answers when you touch it. A city gives city() a function life(L), called once when it is built:
//
//   L.put((out) => { ... }, [x, y, z], yaw)     a thing of its own that can move: a Group, drawn with the same clay as everything else
//   L.touch(id, 'Ring the bell', [x, y, z], r, act)      something to touch, x y z about where the hand goes, r how near. act() is called
//   L.hide(act)                                  what the hiding place shows. tour calls it (city.hide has the numbers)
//   L.each((dt, t) => { ... })                   every picture. No new objects in here
//   L.swing(s, dt, stiff, calm)                  s = { a: 0, v: 0 }: something that swings back to 0. Push it with s.v += 3
//   L.dog({ at, yaw, c, c2, c3, lie, collar }), L.cat({ at, yaw, c, c2, dark, loaf, collar })    look at whoever comes. d.happy = 3 pleases them
//   L.flock({ at: [x, z], r, n, y, c, perch: [[x, y, z], ..] })   birds on the ground. They fly up when you run at them, and come back
//   L.sky({ n, r, y, at: [x, z], c, size })      birds far up on a wide round
//   L.shine({ .. })                              a polished floor in a hall, see shine.js
//   L.hear([{ kind, at, r, vol }], MAKE)         sounds of the place, see sound.js.      L.play(kind, at, reach, vol)   one now
//   L.me()                                       where the player is: { x, y, z }, or the camera when nobody walks
//   L.app, L.map, L.group, L.bowl
import { THREE } from '../../../render.js';
import { Bowl } from '../../arena/bowl.js';
import { Sounds } from './sound.js';
import { DOG, birdShape } from './pets.js';
import { shine } from './shine.js';
import { HUE } from './draw.js';
const { sin, cos, atan2, hypot, max, min, exp, abs, PI, random } = Math,
  damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)),
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));
export class Life {
  constructor(map, app, city) {
    this.group = new THREE.Group();
    this.group.name = 'life';
    this.map = map;
    this.app = app;
    this.city = city;
    this.t = 0;
    this.list = [];
    this.touches = [];
    this.eye = app?.cam?.position;
    this.sounds = new Sounds([]);
    this.done = [];
    // the public bowl, unless a battle has brought its own
    this.bowl = new Bowl({ arena: city.arena, colours: city.colours || [HUE.red, HUE.cobalt] });
    this.bowl.root.position.set(city.bowl.x, city.bowl.y || 0, city.bowl.z);
    this.bowl.root.rotation.y = city.bowl.yaw;
    this.bowl.root.traverse((m) => m.isMesh && ((m.receiveShadow = true), (m.castShadow = false)));
    // its shadow comes from a plain drum: the real one has many small parts
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.08, 0.38, 20), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); // prettier-ignore
    drum.position.y = 0.19;
    drum.castShadow = true;
    drum.name = 'shadow of the bowl';
    this.bowl.root.add(drum);
    this.done.push(() => (drum.geometry.dispose(), drum.material.dispose()));
    this.group.add(this.bowl.root);
    city.life?.(this);
  }
  put(draw, at = [0, 0, 0], yaw = 0, o = {}) {
    const g = this.map.model({ kind: 'c.piece', draw, ...o });
    g.position.set(...at);
    g.rotation.y = yaw;
    this.group.add(g);
    return g;
  }
  touch(id, words, [x, y, z], r, act) {
    this.touches.push({ id, words, x, y, z, r, act });
  }
  hide(act) {
    this.city.hide.act = act;
  }
  each(f) {
    this.list.push(f);
  }
  swing(s, dt, stiff = 18, calm = 1.1) {
    const d = min(dt, 0.04);
    s.v += (-stiff * s.a - calm * s.v) * d;
    return (s.a += s.v * d);
  }
  shine(o) {
    const s = shine(o);
    this.group.add(s.mesh);
    this.done.push(s.drop);
    return s.mesh;
  }
  hear(list, make) {
    this.sounds = new Sounds(list, make);
  }
  play(kind, at, reach = 12, vol = 1) {
    this.sounds.play(kind, at, this.eye, reach, vol);
  }
  me() {
    return this.app?.screen?.me || this.eye;
  }
  /** turns its head towards you, breathes, wags */
  animal(d, m, head, tail, o) {
    const s = { m, head, tail, happy: 0, turn: 0, t: random() * 9, d, near: false };
    m.position.set(...d.at);
    m.rotation.y = d.yaw || 0;
    this.group.add(m);
    this.each((dt) => {
      s.t += dt;
      s.happy = max(0, s.happy - dt);
      const e = this.me();
      let y = 0.5 * sin(s.t * 0.31) + 0.25 * sin(s.t * 0.83);
      s.near = false;
      if (e) {
        const dx = e.x - m.position.x,
          dz = e.z - m.position.z;
        if (hypot(dx, dz) < (d.sees || 6)) (y = max(-1.2, min(1.2, wrap(atan2(dx, dz) - m.rotation.y)))), (s.near = true); // prettier-ignore
      }
      s.turn = damp(s.turn, y, 3.5, dt);
      const h = s.happy > 0 ? 1 : 0;
      head.rotation.set(h ? -0.2 : (d.look || 0) + 0.05 * sin(s.t * 0.7), s.turn, h * 0.2 * sin(s.t * 3) + (s.near ? o.tilt * sin(s.t * 0.9) : 0), 'YXZ'); // prettier-ignore
      tail.rotation.y = sin(s.t * (h ? o.fast : s.near ? o.glad : 1.1)) * (h || s.near ? o.wide : 0.15);
      m.scale.y = 1 + 0.012 * sin(s.t * 1.9);
    });
    return s;
  }
  dog(d) {
    const at = DOG.at(d),
      part = (f) => this.map.model({ kind: 'c.piece', draw: (out) => f(out, d) }),
      m = part(DOG.body),
      head = part(DOG.head),
      tail = part(DOG.tail);
    head.position.set(...at.head);
    tail.position.set(...at.tail);
    m.add(head, tail);
    m.scale.setScalar(d.k || 1);
    const s = this.animal(d, m, head, tail, { fast: 17, glad: 9, wide: 0.6, tilt: 0.12 });
    if (d.k) this.each(() => (m.scale.y *= d.k));
    return s;
  }
  cat(d) {
    const o = { color: d.c || '#f0924a', color2: d.c2 || HUE.cream, dark: d.dark, loaf: d.loaf, collar: d.collar },
      m = this.map.model({ kind: 'catbody', ...o }),
      head = this.map.model({ kind: 'cathead', ...o }),
      tail = this.map.model({ kind: 'cattail', ...o });
    head.position.set(0, d.loaf ? 0.115 : 0.29, d.loaf ? 0.165 : 0.055);
    tail.position.set(0, 0, d.loaf ? -0.18 : -0.13);
    m.add(head, tail);
    return this.animal(d, m, head, tail, { fast: 3, glad: 1.6, wide: 0.32, tilt: 0 });
  }
  flock({ at: [ax, az], r = 1.4, n = 8, y = 0, perch = [], shy = 2.4, k = 1, sound = 'wings', ...look }) {
    const S = birdShape(look),
      g = new THREE.BufferGeometry(),
      flap = new THREE.InstancedBufferAttribute(new Float32Array(n), 1),
      T = { value: 0 };
    g.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(S.c, 3));
    g.setAttribute('wing', new THREE.Float32BufferAttribute(S.w, 1));
    g.setAttribute('flap', flap);
    g.setIndex(S.i);
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    // wings: folded along the back on the ground, beating in the air
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = T;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float wing, flap; uniform float uT;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          if (wing != 0.) { float x = abs(transformed.x) - .045; float a = sin(uT * 26. + instanceMatrix[3].x * 9.) * 1.1 * flap;
            transformed = mix(vec3(wing * (.05 + x * .1), .125 - x * .12, transformed.z - x * .75), vec3(wing * (.045 + x * cos(a)), .125 + x * sin(a), transformed.z), smoothstep(0., .3, flap)); }`); // prettier-ignore
    };
    m.customProgramCacheKey = () => 'city bird';
    const mesh = new THREE.InstancedMesh(g, m, n),
      M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      E = new THREE.Euler(0, 0, 0, 'YXZ'),
      P = new THREE.Vector3(),
      K = new THREE.Vector3(k, k, k),
      B = Array.from({ length: n }, (_, i) => {
        const a = i * 2.4 + 1,
          q = r * Math.sqrt((i + 0.5) / n),
          x = ax + sin(a) * q,
          z = az + cos(a) * q;
        return { x, y, z, hx: x, hz: z, yaw: a * 3, t: random() * 4, act: 0, up: 0, fx: x, fy: y, fz: z, tx: x, ty: y, tz: z, long: 1, wait: 0, peck: 0, on: 0 }; // prettier-ignore
      }),
      go = (b, x, q, z) => {
        (b.fx = b.x), (b.fy = b.y), (b.fz = b.z), (b.tx = x), (b.ty = q), (b.tz = z);
        b.long = 0.5 + hypot(x - b.x, q - b.y, z - b.z) / 5.5;
        b.up = 0;
        b.act = 1;
        b.yaw = atan2(x - b.x, z - b.z);
      };
    mesh.name = 'birds';
    mesh.frustumCulled = false;
    this.group.add(mesh);
    let last = 0;
    this.each((dt, t) => {
      T.value = t;
      const e = this.me();
      let scared = false;
      for (let i = 0; i < n; i++) {
        const b = B[i];
        b.t -= dt;
        if (b.act === 1) {
          b.up = min(1, b.up + dt / b.long);
          const s = b.up * b.up * (3 - 2 * b.up);
          b.x = b.fx + (b.tx - b.fx) * s + sin(i * 2 + b.up * 5) * 0.4 * sin(b.up * PI);
          b.z = b.fz + (b.tz - b.fz) * s;
          b.y = b.fy + (b.ty - b.fy) * s + sin(b.up * PI) * (0.5 + 0.12 * b.long);
          flap.array[i] = min(1, (1 - b.up) * 6 + 0.25, b.up * 12 + 0.3);
          if (b.up >= 1)
            (b.act = 0), (b.on = b.ty > y + 0.5 ? 1 : 0), (b.t = b.on ? 6 + random() * 8 : 1 + random() * 3);
        } else {
          flap.array[i] = 0;
          const d = e ? hypot(e.x - b.x, e.z - b.z) : 99,
            level = e ? abs((e.y || 0) - b.y) < 2.6 : false;
          if (!b.on && perch.length && d < shy && level) {
            b.wait += dt;
            if (b.wait > 0.03 + (i % 5) * 0.05 || d < 0.9) {
              const p = perch[(i + ((t * 3) | 0)) % perch.length];
              go(b, p[0] + (random() - 0.5) * (p[3] || 0.8), p[1], p[2] + (random() - 0.5) * (p[4] || 0.2));
              b.wait = 0;
              scared = true;
            }
          } else if (b.on && b.t < 0) {
            if (e && hypot(e.x - b.hx, e.z - b.hz) < shy + 1.5) b.t = 2 + random() * 3;
            else go(b, b.hx, y, b.hz);
          } else if (!b.on) {
            // a few steps, some pecking, a look round
            if (b.t < 0) (b.peck = random() < 0.6 ? 1 : 0), (b.t = 0.7 + random() * 2.2), (b.tx = b.hx + (random() - 0.5) * 0.9), (b.tz = b.hz + (random() - 0.5) * 0.9); // prettier-ignore
            if (!b.peck) {
              const dx = b.tx - b.x,
                dz = b.tz - b.z,
                l = hypot(dx, dz);
              if (l > 0.05) (b.x += (dx / l) * dt * 0.35), (b.z += (dz / l) * dt * 0.35), (b.yaw += wrap(atan2(dx, dz) - b.yaw) * min(1, dt * 7)); // prettier-ignore
            }
          }
        }
        E.set(b.act ? -0.25 * cos(b.up * PI) : b.peck && !b.on ? max(0, sin(t * 7 + i)) * 0.75 : 0.03 * sin(t * 2 + i), b.yaw, 0); // prettier-ignore
        mesh.setMatrixAt(i, M.compose(P.set(b.x, b.y, b.z), Q.setFromEuler(E), K));
      }
      if (scared && t - last > 0.5) (last = t), this.play(sound, [ax, y, az], 12, 0.7);
      mesh.instanceMatrix.needsUpdate = true;
      flap.needsUpdate = true;
    });
    this.done.push(() => (m.dispose(), mesh.dispose()));
    return { birds: B, mesh };
  }
  sky({ n = 5, r = 34, y = 19, at: [cx, cz] = [0, 0], c = '#5d5a8a', size = 1.5, speed = 0.11 } = {}) {
    const g = new THREE.InstancedBufferGeometry(),
      T = { value: 0 };
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.3, -0.55, 0, -0.08, 0, 0, -0.16, 0, 0, 0.3, 0, 0, -0.16, 0.55, 0, -0.08], 3)); // prettier-ignore
    g.setAttribute('id', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1)); // prettier-ignore
    g.instanceCount = n;
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { uT: T, uC: { value: new THREE.Color(c) }, uA: { value: new THREE.Vector4(cx, y, cz, r) }, uB: { value: new THREE.Vector2(size, speed) } }, // prettier-ignore
        side: THREE.DoubleSide,
        vertexShader: `uniform float uT; uniform vec4 uA; uniform vec2 uB; attribute float id;
          void main() { float a = uT * uB.y - id * .075 - step(3., id) * .05, r = uA.w + 2.2 * mod(id, 2.) + id;
            vec3 c = vec3(uA.x + cos(a) * r, uA.y + sin(a * 2.) * 2. + id * .5, uA.z + sin(a) * r), f = vec3(-sin(a), 0., cos(a)), s = vec3(f.z, 0., -f.x);
            float flap = sin(uT * 7. + id * 1.7) * smoothstep(-.3, .4, sin(uT * .7 + id));
            vec3 p = c + uB.x * (f * position.z + s * position.x + vec3(0., abs(position.x) * (.18 + .7 * flap), 0.));
            gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
        fragmentShader: `uniform vec3 uC; void main() { gl_FragColor = vec4(uC, 1.);
            #include <colorspace_fragment>
          }`,
      }),
    );
    m.name = 'birds far up';
    m.frustumCulled = false;
    this.group.add(m);
    this.each((dt, t) => (T.value = t));
    this.done.push(() => m.material.dispose());
    return m;
  }
  update(dt, eye) {
    if (!(dt > 0)) return;
    if (eye) this.eye = eye;
    this.bowl.root.visible = !this.app?.bowl?.children.length;
    this.t += dt;
    for (let i = 0; i < this.list.length; i++) this.list[i](dt, this.t);
    this.sounds.update(dt, this.eye);
  }
  drop() {
    this.bowl.dispose();
    for (const f of this.done) f();
  }
}
