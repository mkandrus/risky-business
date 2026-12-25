// What moves and answers in the mall: the water, the fish, the stone ball, the skull, the photo booth, the arcade, the bell of the tree house, two
// sparrows' worth of crumbs, and whoever lives at the end of the sugar.
import { THREE } from '../../../render.js';
import { HUE, disc, rect, flat } from '../kit/draw.js';
import { whole, lump, soft, patch } from '../kit/pets.js';

import { polish } from './polish.js';
import { twist } from './things.js';
import { skull, DECK, DROPS } from './wild.js';
import { C } from './look.js';
import { G, STREAM as S, MACHINES } from './plan.js';
const { sin, cos, PI, min, max, exp, abs, hypot } = Math,
  R = PI / 180,
  glow = (c, o) => ({ m: 'glow', c, s: null, ...o }),
  damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)),
  one = (t) => max(0, min(1, t)),
  ease = (t) => one(t) ** 2 * (3 - 2 * one(t));
/** all the water that moves, in one draw: strands that fall, spray where they land, and light that drifts down the stream */
function water(L) {
  const m = (S.w0 + S.w1) / 2,
    A = [],
    B = [],
    put = (x, y, z, foot, kind, w, l, p) => (A.push(x, y, z, foot), B.push(kind, w, l, p));
  let q = 0;
  const r = () => (q = (q * 16807 + 11) % 2147483647) / 2147483647;
  q = 77;
  for (const D of DROPS) {
    for (let i = 0; i < 9; i++) put(m + (r() - 0.5) * D.w * 0.92, D.y - 0.05, D.z + 0.17 + r() * 0.03, D.foot, 0, 0.022 + r() * 0.02, 0.16 + r() * 0.16, r()); // prettier-ignore
    for (let i = 0; i < 9; i++) put(m + (r() - 0.5) * D.w, D.foot, D.z + 0.2, 0.1 + r() * 0.16, 1, 0.022 + r() * 0.016, 0, r()); // prettier-ignore
  }
  for (let i = 0; i < 22; i++) put(m + (r() - 0.5) * 2.0, S.water + 0.014, -2.7, 5.3, 2, 0.03 + r() * 0.025, 0.3 + r() * 0.4, r()); // prettier-ignore
  const g = new THREE.InstancedBufferGeometry(),
    T = { value: 0 };
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 0.6, 1, 0, -0.6, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(A), 4));
  g.setAttribute('b', new THREE.InstancedBufferAttribute(new Float32Array(B), 4));
  g.instanceCount = A.length / 4;
  const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uT: T },
      vertexShader: `uniform float uT; attribute vec4 a, b; varying float vK;
      void main() { vec3 p; vK = .5;
        if (b.x < .5) { float h = a.y - a.w, t = fract(uT * .95 / sqrt(max(h, .3)) + b.w), y = a.y - h * t * t; // falls faster and faster
          p = vec3(a.x + position.x * b.y, clamp(y + position.y * b.z * (.35 + t), a.w, a.y), a.z + .03 * t); vK = b.w; }
        else if (b.x < 1.5) { float t = fract(uT * (1.3 + b.w * .5) + b.w), s = b.y * (1.3 - t); // a drop jumps up
          vec3 c = vec3(a.x + (b.w - .5) * .3 * t, a.y + 4. * a.w * t * (1. - t), a.z + .16 * t);
          vec4 v = viewMatrix * vec4(c, 1.); v.xy += position.xy * s; gl_Position = projectionMatrix * v; vK = 1.; return; }
        else { float t = fract(uT * .055 + b.w), k = sin(3.1416 * t); // drifts away
          p = vec3(a.x + .16 * sin(t * 9. + b.w * 20.) + position.x * b.y * k, a.y, mix(a.z, a.w, t) + position.y * b.z * k); vK = .75; }
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `varying float vK; void main() { gl_FragColor = vec4(mix(vec3(.55, .83, .90), vec3(.95, .99, 1.), step(.4, vK)), 1.);
      #include <colorspace_fragment>
    }`,
    }), // prettier-ignore
    mesh = new THREE.Mesh(g, mat);
  mesh.name = 'water';
  mesh.frustumCulled = false;
  L.group.add(mesh);
  L.each((_, t) => (T.value = t));
  L.done.push(() => (g.dispose(), mat.dispose()));
}
/** small, round, in a coat of honey and plum. It carries one grain of sugar as if it were gold. +z its nose */
function bee(out) {
  const H = '#ffc23c',
    D = '#5a3350',
    B = lump([0, 0, -0.07], [0.105, 0.1, 0.135], 0.96),
    F = lump([0, 0.035, 0.1], [0.092, 0.088, 0.08], 0.95);
  whole(out, B, H, 20, 14);
  // two broad bands round it
  for (const z of [-0.07, -0.145]) {
    const k = Math.sqrt(1 - ((z + 0.07) / 0.135) ** 2);
    for (let i = 0; i < 22; i++) {
      const p = (t, e, u) => [cos(t) * (0.105 * k + u), sin(t) * (0.1 * k + u), z + e],
        [a, b] = [(i / 22) * 2 * PI, ((i + 1) / 22) * 2 * PI];
      out.poly([p(a, -0.018, -0.002), p(b, -0.018, -0.002), p(b, 0.018, 0.004), p(a, 0.018, 0.004)], { m: 'prop', c: D, s: null, two: 1 }); // prettier-ignore
    }
  }
  out.ball([0, 0, -0.208], 0.02, { m: 'prop', c: D, s: null, seg: 8, rings: 6 });
  whole(out, F, '#ffd469', 20, 14);
  for (const s of [-1, 1]) {
    patch(out, F, s * 0.46, 1.5, 0.17, 0.24, '#3a2240', 0.003);
    patch(out, F, s * 0.46 - 0.05, 1.4, 0.055, 0.08, '#ffffff', 0.006);
    patch(out, F, s * 0.86, 1.86, 0.17, 0.11, '#ff9a6e', 0.003);
    soft(out, [[s * 0.03, 0.115, 0.12], [s * 0.05, 0.17, 0.14], [s * 0.075, 0.185, 0.17]], [0.008, 0.007], D, 6, 8); // prettier-ignore
    out.ball([s * 0.077, 0.187, 0.174], 0.015, { m: 'prop', c: D, s: null, seg: 8, rings: 6 });
    // two hands round the sugar
    soft(out, [[s * 0.06, -0.05, 0.07], [s * 0.055, -0.075, 0.13], [s * 0.024, -0.07, 0.165]], [0.013, 0.012], D, 6, 7); // prettier-ignore
  }
  const smile = Array.from({ length: 7 }, (_, i) => F(-0.24 + i * 0.08, 1.93 - ((i - 3) / 3) ** 2 * 0.13, 0.004));
  soft(out, smile, [0.0065, 0.0065], '#8a2f4a', 6, 12);
  out.box([0, -0.062, 0.18], [0.045, 0.045, 0.045], { m: 'glow', c: '#ffffff', s: null, yaw: 0.6 });
}
/** a small fish of three flat shapes. +x where it swims */
const fish = (out, c, d) => {
  const two = { two: 1, m: 'glow' };
  flat(out, disc(0, 0, 0.1, 10, 0.06), 0, c, two);
  flat(out, [[-0.07, 0], [-0.17, 0.06], [-0.15, 0], [-0.17, -0.06]].slice(0, 4), 0.001, d, two); // prettier-ignore
  flat(out, rect(-0.015, -0.053, 0.02, 0.053), 0.003, d, two), flat(out, disc(0.055, 0.014, 0.012, 7), 0.004, '#2b2458', two); // prettier-ignore
};
export function life(L) {
  polish(L);
  water(L);
  const at = (id, r, o, y = 0) => G.at(id, r, o, y),
    yaw = (id) => (G[id].rot || 0) * R;
  // ---- the pretzel on the roof of its stand turns, as slowly as the afternoon
  const big = L.put((out) => (twist(out, 0, 0.72, 0, 1.15, '#d98a45', { seg: 9 }), out.rod([0, 0, 0], [0, 0.42, 0], 0.045, { m: 'metal', c: C.plate, s: null, seg: 7 })), at('pretzel', 0, 0, 2.42)); // prettier-ignore
  L.each((_, t) => (big.rotation.y = t * 0.35));
  // ---- shake the sugar: it goes everywhere. Somebody will be glad
  const J = at('pretzel', 1.02, 0.86, 1.24),
    jar = L.put((out) => out.lathe([0, -0.1, 0], [[0.05, 0], [0.06, 0.13], [0.05, 0.14, '#c9c3ea'], [0.03, 0.2, '#c9c3ea'], [0, 0.2]], { m: 'prop', c: '#fff6e8', s: null, seg: 12 }), J), // prettier-ignore
    grain = L.put((out) => { for (let i = 0; i < 22; i++) out.box([sin(i * 2.4) * 0.02 * (i % 7), -0.03 * (i % 9), cos(i * 2.4) * 0.02 * (i % 6)], [0.014, 0.014, 0.014], glow(i % 4 ? '#ffffff' : '#ffc4d8')); }, J); // prettier-ignore
  let shake = 0;
  grain.visible = false;
  L.touch('sugar', 'Shake the sugar', at('pretzel', 1.05, 1.15, 1.1), 0.95, () => ((shake = 1.6), L.play('cups', J, 9, 1))); // prettier-ignore
  L.each((dt, t) => {
    shake = max(0, shake - dt);
    const k = min(1, shake * 3);
    jar.rotation.z = k * (2.2 + 0.25 * sin(t * 34));
    jar.position.y = J[1] + k * (0.26 + 0.03 * sin(t * 34));
    grain.visible = shake > 0;
    const f = (1.6 - shake) % 0.4;
    grain.position.y = J[1] + 0.2 - f * 2.4 * f - f * 0.6;
    grain.rotation.y = t * 3;
    grain.scale.setScalar(1 + f * 2.2);
  });
  // ---- a coin into the old basin
  const K = at('coins', 0.1, 0.5, 0.43),
    from = at('coins', 0.1, 1.6, 1.15),
    coin = L.put((out) => out.lathe([0, -0.008, 0], [[0.05, 0], [0.05, 0.016], [0, 0.016]], { m: 'metal', c: '#ffcf5a', s: null, seg: 12 }), K), // prettier-ignore
    ring = L.put((out) => { for (let i = 0; i < 20; i++) { const [a, b] = [(i / 20) * 2 * PI, ((i + 1) / 20) * 2 * PI]; out.poly([[cos(b), 0, sin(b)], [cos(a), 0, sin(a)], [cos(a) * 0.86, 0, sin(a) * 0.86], [cos(b) * 0.86, 0, sin(b) * 0.86]], glow('#e6fafa', { two: 1 })); } }, [K[0], K[1] + 0.012, K[2]]); // prettier-ignore
  let fly = 9;
  L.touch('coins', 'Throw in a coin', at('coins', 0.1, 1.25, 0.9), 1.15, () => {
    if (fly > 1.6) fly = 0;
  });
  L.each((dt, t) => {
    const was = fly;
    fly = min(9, fly + dt);
    const k = one(fly / 0.7);
    coin.visible = fly < 6;
    coin.position.set(from[0] + (K[0] - from[0]) * k, from[1] + (K[1] - from[1]) * k + 1.7 * k * (1 - k), from[2] + (K[2] - from[2]) * k); // prettier-ignore
    coin.rotation.x = k < 1 ? t * 19 : 0;
    if (was < 0.7 && fly >= 0.7) L.play('splash', K, 9, 0.45);
    ring.visible = fly > 0.7 && fly < 2;
    if (ring.visible) ring.scale.setScalar(0.08 + (fly - 0.7) * 0.42);
  });
  // ---- the heavy ball that floats on a film of water
  const b = at('ball', 0, 0, 0.95),
    ball = L.put((out) => { out.ball([0, 0, 0], 0.5, { m: 'prop', c: '#c9bcc6', s: null, seg: 26, rings: 16 }); const Q = lump([0, 0, 0], [0.5, 0.5, 0.5]); for (let i = 0; i < 13; i++) patch(out, Q, i * 2.4, 0.35 + (i / 13) * 2.4, 0.2 + (i % 3) * 0.09, 0.17 + (i % 4) * 0.05, ['#a898ac', '#e2d6d8', '#93839c'][i % 3], 0.003, i); }, b), // prettier-ignore
    spin = { x: 0.2, z: 0 };
  L.touch('ball', 'Push the ball', [b[0], 0.9, b[2] + 0.1], 1.3, () => {
    const e = L.me(),
      l = hypot(b[0] - e.x, b[2] - e.z) || 1;
    // it turns away from your hand
    (spin.x = ((b[2] - e.z) / l) * 5), (spin.z = (-(b[0] - e.x) / l) * 5), L.play('water', b, 9, 1);
  });
  L.each((dt) => {
    const v = hypot(spin.x, spin.z);
    if (v > 0.22) (spin.x *= exp(-0.5 * dt)), (spin.z *= exp(-0.5 * dt));
    if (v > 1e-3) ball.quaternion.premultiply(TURN.setFromAxisAngle(AX.set(spin.x / v, 0, spin.z / v), v * dt));
  });
  // ---- the skull says yes
  const head = L.put((out) => skull(out), at('bones', -0.75, -2.35, 0.2), yaw('bones') - 0.5),
    nod = { a: 0, v: 0 };
  L.touch('skull', 'Pat the dinosaur', at('bones', -1.75, -1.75, 0.8), 1.35, () => ((nod.v = -2.6), L.play('cups', at('bones', -0.75, -2.35, 0.6), 9, 0.8))); // prettier-ignore
  L.each((dt) => (L.swing(nod, dt, 42, 1.5), (head.rotation.z = nod.a < 0 ? nod.a : nod.a * 0.25)));
  // ---- the photo booth
  const Z = 0.55,
    flash = L.put((out) => out.poly([[-0.2, 0.02, 0], [0.87, 0.02, 0], [0.87, 1.83, 0], [-0.2, 1.83, 0]], glow('#ffffff')), at('booth', 0, 0.012, 0), yaw('booth')), // prettier-ignore
    strip = L.put((out) => { flat(out, rect(-0.075, 0, 0.075, 0.6), 0, '#fffaf0', { two: 1 }); for (let j = 0; j < 4; j++) { const y = 0.02 + j * 0.145; flat(out, rect(-0.06, y, 0.06, y + 0.125), 0.003, ['#8fd0ee', '#ffb4c8', '#ffd56b', '#b9a5e8'][j]); flat(out, disc((j % 2) * 0.02 - 0.01, y + 0.055, 0.034, 10), 0.006, '#ecbd94'); flat(out, disc((j % 2) * 0.02 - 0.01, y + 0.08, 0.036, 10, 0.02), 0.008, '#4a2747'); } }, at('booth', -0.6, Z + 0.07, 0.6), yaw('booth')); // prettier-ignore
  let shot = 99;
  L.touch('booth', 'Take a photo', at('booth', 0.1, 0.95, 1.1), 1.1, () => {
    if (shot > 6) shot = 0;
  });
  L.each((dt) => {
    const was = shot;
    shot = min(99, shot + dt);
    flash.visible = shot < 3.2 && shot % 0.8 < 0.12;
    strip.visible = shot > 3.4 && shot < 14;
    if (strip.visible) strip.position.y = 1.0 - 0.72 * ease((shot - 3.4) / 1.2);
    if (was < 3.4 && shot >= 3.4 && shot < 9) L.play('shopbell', at('booth', 0, 0.6, 1), 9, 0.8);
  });
  // ---- the arcade: every screen plays by itself, and one plays with you
  const M = MACHINES.slice(0, 7).map(([x, z, a], i) => {
    const g = L.put((out) => { const s = (v) => 0.125 - (v * 0.1) / 0.48; for (const [k, p] of [[0, [-0.24, 0.12]], [1, [0.02, 0.2]], [2, [0.22, 0.1]]]) { const q = disc(p[0], p[1], 0.03 + k * 0.008, 6); out.poly(q.map(([u, v]) => [u, 1.02 + v, s(v) + 0.006]), glow(['#8fe3cf', '#ffd56b', '#ff8fb4'][(k + i) % 3])); } }, [x, 0, z], a); // prettier-ignore
    return { g, i, w: 1.2 + i * 0.23 };
  });
  const [mx, mz] = MACHINES[1],
    stars = L.put((out) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI, q = Array.from({ length: 8 }, (_, k) => { const t = (k / 8) * 2 * PI, r = k % 2 ? 0.028 : 0.07; return [0, sin(a) * 0.5 + sin(t) * r, cos(a) * 0.5 + cos(t) * r]; }); for (let k = 0; k < 8; k++) out.poly([[0, sin(a) * 0.5, cos(a) * 0.5], q[k], q[(k + 1) % 8]], glow(['#ffd56b', '#ff8fb4', '#8fe3cf'][i % 3], { two: 1 })); } }, [mx - 0.5, 1.75, mz]); // prettier-ignore
  let play = 0;
  L.touch(
    'arcade',
    'Play a round',
    [mx - 0.7, 1.1, mz],
    1.15,
    () => ((play = 3), L.play('tops', [mx, 1.2, mz], 10, 1)),
  );
  L.each((dt, t) => {
    play = max(0, play - dt);
    for (const m of M) {
      const k = m.i === 1 && play > 0 ? 5 : 1;
      m.g.position.y = 0.05 + 0.07 * sin(t * m.w * k);
    }
    stars.visible = play > 0;
    if (!stars.visible) return;
    const k = 1 - play / 3;
    stars.scale.setScalar(max(0.01, sin(one(k * 1.05) * PI) * 1.1));
    stars.rotation.x = t * 2.4;
  });
  // ---- up in the tree house: a bell, and three rings of smoke from its chimney
  const TB = at('tree', cos(1.98) * 1.52, sin(1.98) * 1.52, DECK.y + 1.42),
    bell = L.put((out) => { out.lathe([0, -0.22, 0], [[0.1, 0], [0.07, 0.07], [0.05, 0.15], [0, 0.18]], { m: 'metal', c: '#ffc94a', s: null, seg: 12 }); out.ball([0, -0.23, 0], 0.026, { m: 'metal', c: '#c98a34', s: null, seg: 7, rings: 5 }); out.rod([0, -0.23, 0], [0, -0.42, 0], 0.008, { m: 'prop', c: HUE.red, s: null, seg: 4 }); }, TB), // prettier-ignore
    sw = { a: 0, v: 0 },
    top = at('tree', -0.98, 0.52, DECK.y + 1.62 + 2.0),
    puffs = [0, 1, 2].map(() => L.put((out) => { for (let i = 0; i < 14; i++) { const [a, c] = [(i / 14) * 2 * PI, ((i + 1) / 14) * 2 * PI]; out.rod([cos(a) * 0.17, 0, sin(a) * 0.17], [cos(c) * 0.17, 0, sin(c) * 0.17], 0.055, glow(i % 2 ? '#ffffff' : '#eee8f6', { seg: 7 })); } }, top)); // prettier-ignore
  let smoke = 9;
  L.touch('treebell', 'Ring the bell', [TB[0], DECK.y + 0.9, TB[2]], 1.2, () => ((sw.v = 7), (smoke = 0), L.play('bell', TB, 22, 0.8))); // prettier-ignore
  L.each((dt) => {
    bell.rotation.x = L.swing(sw, dt, 60, 1.5);
    smoke = min(9, smoke + dt);
    for (let i = 0; i < 3; i++) {
      const k = (smoke - i * 0.55) / 2.4,
        p = puffs[i];
      p.visible = k > 0 && k < 1;
      if (!p.visible) continue;
      p.position.y = top[1] + k * 0.85;
      const s = (0.5 + k * 1.3) * min(1, (1 - k) * 3);
      p.scale.set(s, max(0.05, s), s);
    }
  });
  // ---- the fish. Whoever waves is looked at by all of them
  const F = [[-1.25, -0.5, 1.0, '#ff8f5e', '#fff1d6'], [-1.2, -0.5, 0.82, '#ffd56b', '#f2552c'], [0.05, 0.75, 1.12, '#ff7ac0', '#fff1d6'], [0.1, 0.7, 0.86, '#ffb347', '#e8447a'], [-1.2, -0.55, 1.92, '#fff1d6', '#f2552c'], [-1.2, -0.6, 1.78, '#ffe08a', '#e8447a'], [0.0, 0.75, 1.94, '#ff8fb4', '#fff1d6']] // prettier-ignore
    .map(([x0, x1, y, c, d], i) => ({ x0, x1, y, i, w: 0.35 + (i % 3) * 0.13, m: L.put((out) => fish(out, c, d), at('fish', x0, -0.93, y), yaw('fish')) })); // prettier-ignore
  let hello = 0;
  L.touch('fish', 'Wave to the fish', at('fish', -0.2, 0.55, 1.1), 1.0, () => ((hello = 4), L.play('water', at('fish', -0.2, -0.5, 1), 9, 1))); // prettier-ignore
  const fc = cos(yaw('fish')),
    fs = sin(yaw('fish')),
    [ox, , oz] = G.fish.at;
  L.each((dt, t) => {
    hello = max(0, hello - dt);
    const e = L.me(),
      u = e ? (e.x - ox) * fc - (e.z - oz) * fs : 0;
    for (const f of F) {
      const a = t * f.w + f.i * 2,
        mid = (f.x0 + f.x1) / 2,
        half = (f.x1 - f.x0) / 2,
        x = hello > 0 ? max(f.x0, min(f.x1, u + ((f.i % 3) - 1) * 0.16)) : mid + half * sin(a);
      f.p = damp(f.p ?? x, x, 4, dt);
      const y = f.y + 0.03 * sin(t * 1.7 + f.i) + (hello > 0 ? 0.05 * abs(sin(t * 7 + f.i)) : 0);
      f.m.position.set(ox + f.p * fc - 0.93 * fs, y, oz - f.p * fs - 0.93 * fc);
      f.m.scale.x = damp(f.m.scale.x, (hello > 0 ? u - f.p + 0.01 : cos(a)) > 0 ? 1 : -1, 9, dt) || 0.01;
    }
  });
  // ---- sparrows that have found their way in, and know the hours of the food court
  L.flock({ at: [15.1, 0.1], r: 0.8, n: 5, k: 0.62, c: '#b98a64', c2: '#f0dcc0', sound: 'chirp', perch: [[17.1, 3.98, 3.3], [15.7, 3.98, -3.3], [16.4, 3.72, 3.75]] }); // prettier-ignore
  // ---- the end of the sugar
  const X = [3.22, 0.6, -16.28],
    B = L.put(bee, X, -PI / 2),
    wing = [-1, 1].map((s) => {
      const w = L.put((out) => { for (const [x, z, a, c] of [[0.1, -0.05, 0.1, '#e8f6ff'], [0.075, -0.13, 0.07, '#cfe6f8']]) out.poly(disc(s * x, z, a, 12, a * 0.62).map(([u, v]) => [u, 0, v]), { m: 'prop', c, s: null, two: 1 }); }); // prettier-ignore
      w.position.set(s * 0.02, 0.1, -0.03);
      B.add(w);
      return w;
    });
  let out = 9;
  L.hide(() => {
    if (out > 6.5) out = 0;
    L.play('wings', X, 9, 0.5);
  });
  const goal = [0, 0, 0];
  L.each((dt, t) => {
    out = min(9, out + dt);
    // comes to the end of the log, up into the light, once round, and home
    const k = ease(out / 0.9) * (1 - ease((out - 5.4) / 1.1)),
      a = max(0, out - 0.9) * 1.7,
      peep = 0.12 * max(0, sin(t * 0.6) - 0.6) * 2.5;
    goal[0] = X[0] - peep - k * (0.75 + 0.42 * (1 - cos(a)));
    goal[1] = X[1] + 0.015 * sin(t * 5) + k * (0.55 + 0.1 * sin(t * 3.1));
    goal[2] = X[2] + k * (0.25 + 0.5 * sin(a));
    const dx = goal[0] - B.position.x,
      dz = goal[2] - B.position.z,
      e = L.me();
    B.position.set(...goal);
    // it looks where it flies, and at you while it stays
    const to = k > 0.05 && e && hypot(dx, dz) < 0.02 ? Math.atan2(e.x - goal[0], e.z - goal[2]) : k > 0.05 ? Math.atan2(dx, dz) : -PI / 2; // prettier-ignore
    let d = to - B.rotation.y;
    d -= 2 * PI * Math.round(d / (2 * PI));
    B.rotation.y += d * (1 - exp(-7 * dt));
    B.rotation.z = 0.12 * sin(t * 2.3) * k;
    const f = k > 0.05 || peep > 0.02 ? 0.35 + 0.7 * abs(sin(t * 41)) : 0.2;
    (wing[0].rotation.z = -f), (wing[1].rotation.z = f);
  });
  // ---- what you hear. More of it is wanted: docs/notes/orem-sound.md
  L.hear([
    { kind: 'water', at: [-17.8, 0.4, -4], r: 13, vol: 1 },
    { kind: 'water', at: [-17.8, 0.4, -2.5], r: 9, vol: 0.8 },
    { kind: 'water', at: b, r: 5, vol: 0.5 },
    { kind: 'cups', at: [14.4, 1, -6.8], r: 10 },
    { kind: 'cups', at: [14.4, 1, 6.8], r: 10, vol: 0.8 },
    { kind: 'cups', at: at('cocoa', 0, 0, 1.2), r: 7, vol: 0.7 },
    { kind: 'chirp', at: [16.4, 4, 3.4], r: 10, vol: 0.5 },
    { kind: 'tops', at: at('tops', 0, -0.4, 1), r: 9 },
    { kind: 'shopbell', at: at('books', 1.6, 0, 2.2), r: 9, vol: 0.4, wait: [25, 60] },
    { kind: 'shopbell', at: at('store', 0, 0.4, 2.6), r: 11, vol: 0.4, wait: [20, 50] },
  ]); // prettier-ignore
}
const AX = new THREE.Vector3(),
  TURN = new THREE.Quaternion();
