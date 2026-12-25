// What lives in the alley: two cats, a few birds high up, the great top on the toy shop, and the things you can touch.
//   const life = new Life(map, app)     life.group   life.touch   life.update(dt, eye)
import { THREE } from '../../render.js';
import { HUNG } from './map.js';
import { C } from './look.js';
import { before, SEATS, BOWL_AT } from './plan.js';
import { Bowl } from '../arena/bowl.js';
import { Sounds } from './sound.js';
const { sin, cos, atan2, hypot, max, min, exp, PI } = Math,
  damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)),
  wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));
export class Life {
  constructor(map, app) {
    const g = (this.group = new THREE.Group()),
      put = (item, at, yaw = 0) => {
        const m = map.model(item);
        m.position.set(...at);
        m.rotation.y = yaw;
        g.add(m);
        return m;
      };
    this.app = app;
    this.t = 0;
    this.top = put({ kind: 'jtop' }, HUNG.top);
    this.top.scale.setScalar(1.05);
    this.bell = { m: put({ kind: 'jbell' }, HUNG.bell), v: 0, a: 0 };
    this.chimes = HUNG.chimes.map((at, i) => ({ m: put({ kind: 'jchime', c: ['#a9e0e6', '#ffd9e4', '#cfeccf'][i], paper: [C.pink, C.butter, C.mint][i] }, at), v: 0, a: 0, i })); // prettier-ignore
    this.balls = [C.pink, C.butter, C.mint].map((c) => {
      const m = put({ kind: 'jball', c }, HUNG.capsule);
      m.visible = false;
      return m;
    });
    this.ball = null;
    this.cats = HUNG.cats.map((d, i) => {
      const o = { color: d.col[0], color2: d.col[1], dark: d.col[2], loaf: d.loaf, collar: d.collar },
        m = put({ kind: 'catbody', ...o }, d.at, d.yaw),
        head = map.model({ kind: 'cathead', ...o }),
        tail = map.model({ kind: 'cattail', ...o });
      head.position.set(0, d.loaf ? 0.115 : 0.29, d.loaf ? 0.165 : 0.055);
      tail.position.set(0, 0, d.loaf ? -0.18 : -0.13);
      m.add(head, tail);
      return { d, m, head, tail, t: i * 2.3, turn: 0, happy: 0 };
    });
    // somebody is at home: a shadow behind the paper upstairs
    this.who = figure();
    const w = before('home', 0, -0.4765, 2.85 + 0.72);
    this.who.position.set(w.x, w.y, w.z);
    this.who.rotation.y = PI;
    this.home = w.x;
    g.add(this.who);
    // the public bowl stands there, unless a battle has brought its own
    this.bowl = new Bowl({ colours: [C.red, '#3f4bd1'] });
    this.bowl.root.position.set(BOWL_AT.x, 0, BOWL_AT.z);
    this.bowl.root.rotation.y = BOWL_AT.yaw;
    this.bowl.root.traverse((m) => m.isMesh && (m.castShadow = m.receiveShadow = true));
    g.add(this.bowl.root);
    g.add((this.birds = birds()));
    const [bx, by, bz] = HUNG.bell,
      caps = before('shop', 1.95, 1.05),
      seat = SEATS.find((s) => s.id === 'deck-bench'),
      cat = HUNG.cats[1].at,
      eye = () => app?.cam?.position;
    this.touch = [
      { id: 'bell', words: 'Ring the bell', x: bx, y: by - 0.7, z: bz, r: 1.25, act: () => ((this.bell.v += 4.5), this.sounds.play('bell', [bx, by, bz], eye(), 24)) }, // prettier-ignore
      { id: 'capsules', words: 'Turn the handle', x: caps.x, y: 0.9, z: caps.z, r: 1.2, act: () => this.turn(eye()) },
      { id: 'chime', words: 'Touch the wind chime', x: HUNG.chimes[1][0], y: seat.y + 1.45, z: HUNG.chimes[1][2], r: 1.4, act: () => this.ring(eye(), 3.2) }, // prettier-ignore
      { id: 'cat', words: 'Stroke the cat', x: cat[0], y: 0.6, z: cat[2], r: 1.2, act: () => ((this.cats[1].happy = 3), this.sounds.play('purr', cat, eye(), 9)) }, // prettier-ignore
    ];
    const at = (id, r, o, y) => Object.values(before(id, r, o, y)).slice(0, 3);
    this.sounds = new Sounds([
      { kind: 'fry', at: at('noodles', 1.2, 0, 1.2), r: 7, vol: 0.35 },
      { kind: 'fry', at: at('cakes', 0.6, 0, 1.2), r: 6, vol: 0.25 },
      { kind: 'chime', at: HUNG.chimes[1], r: 13, vol: 0.28 },
      { kind: 'tops', at: at('shop', 0, -1, 1), r: 13, vol: 0.3 },
      { kind: 'tops', at: at('hall', 0, -1, 1), r: 12, vol: 0.25 },
      { kind: 'insect', at: [0.2, 1, -5], r: 12, vol: 0.5 },
      { kind: 'insect', at: [5.2, 2, 18.5], r: 11, vol: 0.4 },
      { kind: 'insect', at: [11.5, 5, -3.6], r: 9, vol: 0.35 },
      { kind: 'drip', at: [-0.7, 0.5, -5.4], r: 6, vol: 0.6 },
    ]);
  }
  ring(eye, v) {
    for (const c of this.chimes) c.v += v * (0.7 + 0.3 * c.i);
    this.sounds.play('chime', HUNG.chimes[1], eye, 14);
    setTimeout(() => this.sounds.play('chime', HUNG.chimes[1], eye, 14), 140);
  }
  /** the handle turns, and a ball rolls out */
  turn(eye) {
    if (this.ball && this.ball.t < 1.2) return;
    if (this.ball) this.ball.m.visible = false;
    this.n = ((this.n ?? -1) + 1) % this.balls.length;
    this.ball = { m: this.balls[this.n], t: 0 };
    this.sounds.play('capsule', HUNG.capsule, eye, 10);
  }
  update(dt, eye) {
    if (!(dt > 0)) return;
    this.bowl.root.visible = !this.app?.bowl?.children.length;
    const t = (this.t += dt),
      swing = (o, k, c) => {
        o.v += (-k * o.a - c * o.v) * min(dt, 0.04);
        o.a += o.v * min(dt, 0.04);
      };
    // it leans a little and goes round, slow enough to read its wings
    this.top.rotation.set(0.07 * sin(t * 0.7), 0, 0.07 * cos(t * 0.7));
    this.top.rotateY(t * 0.9);
    swing(this.bell, 26, 0.9);
    this.bell.m.rotation.x = this.bell.a * 0.5;
    for (const c of this.chimes) {
      swing(c, 18, 1.1);
      c.m.rotation.set(
        c.a * 0.5 + 0.06 * sin(t * 1.9 + c.i),
        0.5 * sin(t * 0.8 + c.i * 2),
        0.05 * sin(t * 1.3 + c.i * 1.4),
      );
    }
    const b = this.ball;
    if (b) {
      b.t += dt;
      const [x, y, z] = HUNG.capsule,
        u = max(0, b.t - 0.45),
        k = min(1, u / 0.9),
        to = before('shop', 1.62, 1.12),
        hop = Math.abs(sin(k * PI * 2.5)) * (1 - k) * 0.16;
      b.m.visible = u > 0 && u < 14;
      b.m.position.set(
        x + (to.x - x) * (1 - (1 - k) ** 2),
        0.066 + max(0, y - 0.066) * max(0, 1 - k * 5) + hop,
        z + (to.z - z) * (1 - (1 - k) ** 2),
      );
      b.m.rotation.set(k * 9, 0.4, k * 5);
      b.m.scale.setScalar(1.25 * min(1, max(0.001, 14 - u)));
    }
    for (const c of this.cats) {
      c.t += dt;
      c.happy = max(0, c.happy - dt);
      let y = 0.5 * sin(c.t * 0.31),
        close = 0;
      if (eye) {
        const dx = eye.x - c.d.at[0],
          dz = eye.z - c.d.at[2];
        if (hypot(dx, dz) < 6) (y = max(-1.2, min(1.2, wrap(atan2(dx, dz) - c.d.yaw)))), (close = 1);
      }
      c.turn = damp(c.turn, y, 3, dt);
      c.head.rotation.set(c.happy ? -0.22 : 0.05 * sin(c.t * 0.7), c.turn, c.happy ? 0.2 * sin(c.t * 3) : 0, 'YXZ');
      c.tail.rotation.y = sin(c.t * (c.happy ? 3 : 1.1)) * (0.22 + 0.12 * close);
      c.m.scale.y = 1 + 0.015 * sin(c.t * 1.8);
    }
    // to and fro, with long rests, and sometimes sitting down out of sight
    this.who.position.x = this.home + 1.12 * sin(1.5 * sin(t * 0.11) + 0.8 * sin(t * 0.047 + 1));
    this.who.scale.y = 0.985 + 0.015 * sin(t * 2.2);
    this.who.visible = sin(t * 0.06 + 0.6) > -0.45;
    this.birds.material.uniforms.uT.value = t;
    this.sounds.update(dt, eye);
  }
}
/** head and shoulders, as lamplight throws them on paper */
function figure() {
  const s = new THREE.Shape();
  s.moveTo(-0.2, 0.01);
  s.lineTo(0.2, 0.01);
  s.bezierCurveTo(0.2, 0.2, 0.17, 0.27, 0.05, 0.31);
  s.absarc(0, 0.43, 0.125, -1.15, PI + 1.15, false);
  s.bezierCurveTo(-0.17, 0.27, -0.2, 0.2, -0.2, 0.01);
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 8), new THREE.MeshBasicMaterial({ color: '#d9964e', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); // prettier-ignore
  m.name = 'somebody at home';
  return m;
}
/** five birds on a wide round over the roofs, on their way home and in no hurry */
function birds(n = 5) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [0, 0, 0.3, -0.55, 0, -0.08, 0, 0, -0.16, 0, 0, 0.3, 0, 0, -0.16, 0.55, 0, -0.08],
      3,
    ),
  );
  g.setAttribute(
    'id',
    new THREE.InstancedBufferAttribute(
      Float32Array.from({ length: n }, (_, i) => i),
      1,
    ),
  );
  g.instanceCount = n;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color('#6d4a72') } },
      side: THREE.DoubleSide,
      vertexShader: `uniform float uT; attribute float id;
        void main() { float a = uT * .11 - id * .075 - step(3., id) * .05, r = 34. + 2.2 * mod(id, 2.) + id;
          vec3 c = vec3(4. + cos(a) * r, 19. + sin(a * 2.) * 2. + id * .5, -8. + sin(a) * r), f = vec3(-sin(a), 0., cos(a)), s = vec3(f.z, 0., -f.x);
          float flap = sin(uT * 7. + id * 1.7) * smoothstep(-.3, .4, sin(uT * .7 + id));
          vec3 p = c + 1.5 * (f * position.z + s * position.x + vec3(0., abs(position.x) * (.18 + .7 * flap), 0.));
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `uniform vec3 uC; void main() { gl_FragColor = vec4(uC, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  m.name = 'birds';
  m.frustumCulled = false;
  return m;
}
