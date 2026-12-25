// What moves and answers in the cave hotels.
import { THREE } from '../../../render.js';
import { lin } from '../../../map/shape.js';
import { whole, lump, soft, patch } from '../kit/pets.js';
import { COATS, SHAPE } from './balloon.js';
import { glassLamp } from './things.js';
import { DOVES, G, HANG, HIDE, POT, ROOM_IN, Y } from './plan.js';
const { sin, cos, abs, max, min, exp, PI } = Math;
/** over the valley: [x, z, height, radius, coat]. They go up slowly all the time, as if it were always the same first quarter of an hour */
const SKYFUL = [
  [13, -40, -5.5, 3.6, 4], [-14, -46, 10, 3.2, 2], [30, -47, 5, 3.4, 5], [52, -34, -6, 3.6, 3], [2, -66, 25, 4.6, 0], [40, -70, 19, 3.6, 1],
  [-40, -66, 22, 4.4, 4], [22, -98, 36, 4.2, 2], [-16, -92, 13, 3.4, 1], [66, -62, 30, 4.6, 5], [74, -22, 14, 3.8, 0], [60, 8, 26, 4.2, 1], [-58, -84, 36, 3.6, 3],
  [-34, -120, 27, 4, 5], [58, -112, 17, 3.8, 4], [96, -56, 44, 4.4, 2], [4, -134, 20, 3.6, 3], [100, -8, 34, 4, 4],
]; // prettier-ignore
function balloons(L) {
  const P = [], K = [], N = [], B = [], G = [], ix = [], n = 12; // prettier-ignore
  SKYFUL.forEach(([x, z, y, r, coat], b) => {
    const at = (i, [h, q]) => { const a = (i / n) * 2 * PI; return [sin(a) * q * r, h * r, cos(a) * q * r, sin(a), cos(a)]; }, // prettier-ignore
      put = (p, c, up, g = 0) => { P.push(p[0], p[1], p[2]); N.push(p[3] || 0, up, p[4] || 0); K.push(...lin(c)); B.push(x, y, z, b * 0.61); G.push(g); }, // prettier-ignore
      quad = (q, c, ups, g) => { const e = P.length / 3; q.forEach((p, i) => put(p, c, ups[i], g)); ix.push(e, e + 1, e + 2, e, e + 2, e + 3); }; // prettier-ignore
    for (let k = 0; k < SHAPE.length - 1; k++) for (let i = 0; i < n; i++) quad([at(i, SHAPE[k]), at(i + 1, SHAPE[k]), at(i + 1, SHAPE[k + 1]), at(i, SHAPE[k + 1])], COATS[coat](i, k), [SHAPE[k][0], SHAPE[k][0], SHAPE[k + 1][0], SHAPE[k + 1][0]].map((v) => v * 1.1)); // prettier-ignore
    // the flame's light in its mouth, and the basket
    quad([0, 3, 6, 9].map((i) => at(i, [-1.36, 0.21])).reverse(), '#ffd27a', [0, 0, 0, 0], 1);
    const w = 0.2 * r, h = [-1.98 * r, -1.72 * r]; // prettier-ignore
    for (let i = 0; i < 4; i++) { const a = (i * PI) / 2, c = (s, v) => [cos(a) * s * w + sin(a) * w, h[v], -sin(a) * s * w + cos(a) * w, sin(a), cos(a)]; quad([c(-1, 0), c(1, 0), c(1, 1), c(-1, 1)], '#a5603f', [0, 0, 0, 0]); const l = [-1, 1].map((s) => [cos(a) * s * w + sin(a) * w, h[1], -sin(a) * s * w + cos(a) * w, sin(a), cos(a)])[0], t = 0.02 * r; quad([l, [l[0] + t, l[1], l[2]], [l[0] * 0.9 + t, -1.4 * r, l[2] * 0.9], [l[0] * 0.9, -1.4 * r, l[2] * 0.9]], '#6b3a57', [0, 0, 0, 0]); } // prettier-ignore
  });
  const g = new THREE.BufferGeometry(),
    set = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)),
    T = { value: 0 };
  set('position', P, 3), set('normal', N, 3), set('color', K, 3), set('base', B, 4), set('own', G, 1);
  g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uT: T, uSun: { value: new THREE.Vector3(0.8, 0.41, -0.43) }, uAir: { value: new THREE.Color('#f0c0c4') }, uShade: { value: new THREE.Color('#a884c8') } },
    vertexShader: `uniform float uT; attribute vec4 base; attribute vec3 color; attribute float own; varying vec3 vC, vN; varying float vD, vO, vS;
      void main() { float s = base.w * 7.; vec3 c = base.xyz + vec3(sin(uT * .05 + s) * 3., sin(uT * .083 + s * 1.7) * 2.2 + sin(uT * .31 + s) * .12, cos(uT * .041 + s * 1.3) * 2.);
        float a = sin(uT * .06 + s) * .5, ca = cos(a), sa = sin(a); mat2 R = mat2(ca, -sa, sa, ca); vec3 p = position; p.xz = R * p.xz; vN = normal; vN.xz = R * vN.xz;
        vC = color; vO = own; vS = s; vec4 w = viewMatrix * vec4(c + p, 1.); vD = -w.z; gl_Position = projectionMatrix * w; }`,
    fragmentShader: `uniform vec3 uSun, uAir, uShade; uniform float uT; varying vec3 vC, vN; varying float vD, vO, vS;
      void main() { float l = dot(normalize(vN), uSun), k = smoothstep(-.02, .02, l - .02);
        vec3 c = mix(vC * uShade * 1.15, vC, k); c = mix(c, min(vec3(1.), vC * 1.12 + .05), smoothstep(.01, .03, l - .72));
        float f = smoothstep(.8, .95, sin(uT * .7 + vS * 3.)); c = mix(c, vC * (1. + .6 * f), vO);
        gl_FragColor = vec4(mix(c, uAir, clamp((vD - 22.) / 175., 0., .62)), 1.);
        #include <colorspace_fragment>
      }`,
  })); // prettier-ignore
  m.name = 'balloons';
  m.frustumCulled = false;
  L.group.add(m);
  L.each((dt, t) => (T.value = t));
  L.done.push(() => m.material.dispose());
}
/** the tortoise: a high shell with plates, a wrinkled neck, in no hurry. head: apart, so that it can look out */
function shellOf(out) {
  const S = lump([0, 0.105, 0], [0.155, 0.125, 0.2], 0.95),
    Q = '#d9a94e',
    K = '#7a5638';
  whole(out, S, K, 20, 12);
  // plates: one row along the back, one on each side, each with a lighter heart
  for (const [t, e, a, b] of [[0, 0.12, 0.42, 0.3], [0, 0.78, 0.4, 0.26], [PI, 0.72, 0.4, 0.26], [1.05, 0.95, 0.34, 0.32], [2.1, 0.95, 0.34, 0.32], [-1.05, 0.95, 0.34, 0.32], [-2.1, 0.95, 0.34, 0.32]]) patch(out, S, t, e, a, b, Q, 0.004), patch(out, S, t, e, a * 0.45, b * 0.45, '#f0cd7c', 0.007); // prettier-ignore
  whole(out, lump([0, 0.05, 0], [0.165, 0.03, 0.21], 0.95), '#c48f4a', 18, 6);
  for (const [x, z] of [[-0.12, 0.13], [0.12, 0.13], [-0.12, -0.13], [0.12, -0.13]]) soft(out, [[x, 0.07, z], [x * 1.25, 0.04, z * 1.12], [x * 1.3, 0.012, z * 1.22]], [0.036, 0.034], '#a8a05e', 8, 6); // prettier-ignore
  soft(
    out,
    [
      [0, 0.05, -0.19],
      [0, 0.03, -0.245],
    ],
    [0.018, 0.006],
    '#a8a05e',
    6,
    5,
  );
}
function headOf(out) {
  const H = lump([0, 0.052, 0.135], [0.043, 0.04, 0.056], 0.95),
    G = '#b8b06a';
  soft(
    out,
    [
      [0, 0, 0],
      [0, 0.012, 0.06],
      [0, 0.045, 0.12],
    ],
    [0.034, 0.03],
    '#a8a05e',
    9,
    8,
  );
  whole(out, H, G, 16, 10);
  for (const s of [-1, 1]) {
    patch(out, H, s * 0.95, 1.22, 0.3, 0.32, '#2b2547', 0.002);
    patch(out, H, s * 0.95 - 0.09, 1.1, 0.1, 0.11, '#ffffff', 0.004);
    patch(out, H, s * 0.7, 1.82, 0.2, 0.14, '#e8a07a', 0.002);
  }
  soft(out, Array.from({ length: 7 }, (_, i) => { const t = -0.6 + i * 0.2; return H(t * 1.25, 1.86 - (t / 0.6) ** 2 * 0.16, 0.002); }), [0.0035, 0.0035], '#7a5a3a', 5, 12); // prettier-ignore
}
/** a flame that breathes: for the balloons that have a burner one can see */
const flame = (out) => {
  for (const [r, h, c] of [[0.14, 0.62, '#ff9a3e'], [0.095, 0.44, '#ffd062'], [0.05, 0.26, '#fff6d8']]) out.lathe([0, 0, 0], [[r * 0.5, 0], [r, h * 0.22], [r * 0.72, h * 0.55], [r * 0.25, h * 0.85], [0, h]], { m: 'glow', c, s: null, seg: 9 }); // prettier-ignore
};
export function life(L) {
  balloons(L);
  L.sky({ n: 6, r: 32, y: 15, at: [0, -14], c: '#8a5f90' });
  // ---- the burners of the two balloons: a breath every now and then, or when you pull the handle
  const [bx, by, bz] = G.balloon.at,
    fires = [[bx, by + 2.72, bz], [HANG.x, HANG.y + 2.72, HANG.z]].map((p, i) => ({ m: L.put(flame, p), on: 0, next: 5 + i * 4 })), // prettier-ignore
    burn = (f, s = 2.4) => (f.on = s);
  L.touch('burner', 'Pull the burner', [bx - 0.75, by + 1.25, bz - 0.5], 1.25, () => burn(fires[0], 3.2));
  L.each((dt, t) => {
    for (const f of fires) {
      if ((f.next -= dt) < 0) burn(f), (f.next = 11 + 9 * abs(sin(t)));
      f.on = max(0, f.on - dt);
      f.m.visible = f.on > 0;
      if (f.on) f.m.scale.set(1 + 0.12 * sin(t * 37), min(1, f.on * 2.5) * (1.25 + 0.2 * sin(t * 29)), 1 + 0.12 * cos(t * 33)); // prettier-ignore
    }
  });
  // ---- the potter's wheel: a pot that is never quite finished
  const W = [(POT.x0 + POT.x1) / 2 + 0.3, Y.g + 0.685, -7.75],
    pot = L.put((out) => {
      out.lathe([0, 0, 0], [[0.1, 0], [0.17, 0.09], [0.16, 0.2], [0.1, 0.27], [0.13, 0.31, '#e08a66'], [0.09, 0.3, '#8a4a40'], [0, 0.28, '#8a4a40']], { m: 'prop', c: '#cf7452', s: null, seg: 16 }); // prettier-ignore
      // the mark of a thumb, and a line of white clay: one sees that it turns
      for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * PI; out.ball([sin(a) * 0.168, 0.12, cos(a) * 0.168], 0.017, { m: 'prop', c: i ? '#fff1d6' : '#3f6aa3', s: null, seg: 6, rings: 4 }); } // prettier-ignore
    }, W); // prettier-ignore
  let wheel = 2;
  L.touch('wheel', 'Spin the wheel', [W[0], W[1], W[2]], 1.35, () => ((wheel = 16), L.play('tops', W, 9, 0.8)));
  L.each((dt, t) => {
    wheel = max(1.5, wheel - dt * 2.4);
    pot.rotation.y += dt * wheel;
    // wet clay goes up and down under two hands
    const k = wheel > 3 ? 0.1 * sin(t * 2.1) * min(1, (wheel - 3) / 4) : 0;
    pot.scale.set(1 - k * 0.6, 1 + k, 1 - k * 0.6);
  });
  // ---- the large lamp in the room: push it, and its colours swing
  const A = [(ROOM_IN.x0 + ROOM_IN.x1) / 2, ROOM_IN.h - 0.06, ROOM_IN.z0 + 2.35],
    lamp = L.put((out) => glassLamp(out, 0, 0, 0, 0.27, ['#e8485a', '#4fc0bc', '#ffb347', '#6f7fe0'], 0.3), A),
    s = { a: 0, v: 0 },
    s2 = { a: 0, v: 0 };
  L.touch('lamp', 'Nudge the lamp', [A[0], 1.5, A[2]], 1.35, () => ((s.v = 2.6), (s2.v = 1.5), L.play('cups', [A[0], 2, A[2]], 9, 1))); // prettier-ignore
  L.each((dt, t) => {
    lamp.rotation.set(L.swing(s, dt, 16, 0.7), sin(t * 0.3) * 0.5, L.swing(s2, dt, 14, 0.6));
  });
  // ---- tea by the bowl: it steams more when somebody lifts the lid
  const T = [-5.5, 0.42, -4.2],
    cloud = L.put((out) => { for (let i = 0; i < 4; i++) out.ball([cos(i * 2.4) * 0.05, i * 0.1, sin(i * 2.4) * 0.05], 0.06 + (i % 3) * 0.018, { m: 'glow', c: i % 2 ? '#ffffff' : '#fff1e4', s: null, seg: 8, rings: 6 }); }, [T[0], T[1] + 0.42, T[2]]); // prettier-ignore
  let hot = 0;
  L.touch('tea', 'Pour some tea', T, 1.25, () => ((hot = 2.6), L.play('cups', T, 9, 1)));
  L.each((dt, t) => {
    hot = max(0, hot - dt);
    cloud.visible = hot > 0;
    if (!hot) return;
    const k = min(1, (2.6 - hot) * 3) * min(1, hot * 1.2);
    cloud.scale.set(k, k * (1.2 + 0.1 * sin(t * 6)), k);
    cloud.position.y = T[1] + 0.4 + (2.6 - hot) * 0.12;
  });
  // ---- the fountain: cold, straight out of the rock
  const F = [8.3, 0.45, -1.35],
    drops = L.put((out) => { for (let i = 0; i < 9; i++) { const a = i * 2.4; out.ball([sin(a) * (0.1 + (i % 3) * 0.06), 0.05 * (i % 4), cos(a) * (0.1 + (i % 3) * 0.06)], 0.02 + (i % 2) * 0.008, { m: 'glow', c: i % 2 ? '#ffffff' : '#bdeef2', s: null, seg: 5, rings: 4 }); } }, F); // prettier-ignore
  let wet = 9;
  L.touch('fountain', 'Splash your face', F, 1.4, () => ((wet = 0), L.play('splash', F, 9, 1)));
  L.each((dt) => {
    wet += dt;
    drops.visible = wet < 0.75;
    if (drops.visible) drops.scale.set(0.5 + wet * 2.2, 1 + wet, 0.5 + wet * 2.2), (drops.position.y = F[1] + 1.5 * wet - 2.6 * wet * wet); // prettier-ignore
  });
  // ---- the bell that calls everybody to breakfast: it hangs from the frame over the table
  const B = [-11.25, Y.b + 2.2, -0.35],
    bell = L.put((out) => { out.lathe([0, -0.25, 0], [[0.12, 0], [0.088, 0.07], [0.058, 0.17], [0, 0.2]], { m: 'metal', c: '#e2b04a', s: null, seg: 14 }); out.rod([0, -0.06, 0], [0, 0.1, 0], 0.012, { m: 'metal', c: '#c98a34', s: null }); out.ball([0, -0.26, 0], 0.03, { m: 'metal', c: '#c98a34', s: null, seg: 8, rings: 5 }); }, B), // prettier-ignore
    b = { a: 0, v: 0 };
  L.touch('bell', 'Ring for breakfast', [B[0], B[1] - 0.8, B[2]], 1.3, () => ((b.v = 7), L.play('bell', B, 24, 0.9)));
  L.each((dt) => (bell.rotation.x = L.swing(b, dt, 60, 1.3)));
  // ---- animals: a large sheepdog who has seen every balloon there is, a cat in the first sun, one on the wall of the upper terrace
  const dog = L.dog({ at: [10.6, Y.d, 7.7], yaw: 0.9, c: '#ecd3a8', c2: '#fff4e2', c3: '#5a4048', collar: '#b8323f', lie: 1, k: 1.45 }); // prettier-ignore
  L.touch('dog', 'Stroke the dog', [10.6, Y.d + 0.45, 7.7], 1.4, () => ((dog.happy = 3), L.play('pant', [10.6, Y.d + 0.4, 7.7], 9, 1))); // prettier-ignore
  const calm = (draw) => { const n = L.group.children.length, a = draw(); L.group.children.slice(n).forEach((g) => g.traverse((m) => (m.castShadow = false))); return a; }; // prettier-ignore
  const cat = calm(() => L.cat({ at: [-6.0, 0.41, -5.92], yaw: 0.5, c: '#f0a25a', c2: '#fff4e2', dark: '#c9713a', loaf: 1, collar: '#2f9aa0' })); // prettier-ignore
  L.touch(
    'cat',
    'Stroke the cat',
    [-6.0, 0.6, -5.7],
    1.2,
    () => ((cat.happy = 3), L.play('purr', [-6, 0.5, -5.9], 7, 1)),
  );
  const cat2 = calm(() =>
    L.cat({
      at: [2.6, Y.c + 0.52, 6.5],
      yaw: PI - 0.4,
      c: '#8a7f98',
      c2: '#fff4e2',
      dark: '#5f5672',
      collar: '#f2b03d',
    }),
  );
  // small things far away are not drawn at all: nobody can see a cat of ten dots
  const near = (o, r) => L.each(() => { const e = L.me(); o.visible = !e || (e.x - o.position.x) ** 2 + (e.z - o.position.z) ** 2 < (o.visible ? r + 1 : r) ** 2; }); // prettier-ignore
  near(cat.m, 17), near(cat2.m, 17), near(pot, 19);
  // ---- pigeons: on the roofs of their houses, and on the bowl's terrace
  DOVES.forEach(([x, z, y], i) => i % 2 || L.flock({ at: [x, z], r: 0.62, n: 4, y: y + 0.075, shy: 2.6, c: '#f3ead8', perch: [[-9.9, Y.b + 2.72, -1.2, 2.2, 1.6], [14.6, Y.d + 2.78, -4.3, 3.4, 1.2]] })); // prettier-ignore
  L.flock({ at: [4.7, -2.4], r: 0.9, n: 7, perch: [[3.4, Y.c + 0.5, 6.5, 2.6, 0.1], [0.0, 0.43, -6.62, 3.6, 0.1]] }); // prettier-ignore
  // ---- who lives under the vine
  const H = [HIDE.x + 0.1, Y.g + 0.005, HIDE.z - 0.2],
    shell = L.put(shellOf, H, 0.5),
    head = L.put(headOf);
  shell.add(head);
  head.position.set(0, 0.075, 0.13);
  near(shell, 10);
  let out = 0,
    walk = 0;
  L.hide(() => ((out = 8), L.play('leaves', H, 9, 1)));
  L.each((dt, t) => {
    out = max(0, out - dt);
    const on = out > 0;
    walk += ((on ? 1 : 0) - walk) * (1 - exp(-dt * (on ? 0.8 : 0.5)));
    shell.position.set(H[0] + 0.32 * walk, H[1] + (on ? 0.006 * abs(sin(t * 4)) * (1 - walk) : 0), H[2] + 0.62 * walk);
    shell.rotation.z = on ? 0.05 * sin(t * 4) * (1 - walk) : 0;
    // asleep it keeps its head in, and only sometimes has a look
    const peep = on ? 1 : max(0, sin(t * 0.45) - 0.8) * 3.5;
    head.position.z = 0.03 + 0.12 * peep;
    head.rotation.set(on ? -0.12 + 0.08 * sin(t * 2.2) : 0, on ? 0.35 * sin(t * 1.1) : 0, 0);
  });
  // ---- what you hear. The rest is on the list in docs/notes/anatolia-sound.md
  L.hear([
    ...DOVES.map(([x, z, y]) => ({ kind: 'coo', at: [x, y, z], r: 9, vol: 0.7 })),
    { kind: 'coo', at: [4.7, 0.3, -2.4], r: 7, vol: 0.5 },
    { kind: 'cups', at: [-9.9, Y.b + 0.9, -3], r: 9 },
    { kind: 'cups', at: [14.5, Y.d + 0.5, -4.4], r: 7, vol: 0.7 },
    { kind: 'chirp', at: [-2.6, 1.6, -12.9], r: 14, vol: 0.8 },
    { kind: 'chirp', at: [7.2, 1.8, -12.4], r: 14, vol: 0.8 },
    { kind: 'chirp', at: [-0.75, Y.c + 2.4, 12.8], r: 12, vol: 0.7 },
    { kind: 'leaves', at: [16.4, Y.d + 2.4, -2.2], r: 11 },
    { kind: 'leaves', at: [-8.2, 1.4, -13], r: 11 },
  ]); // prettier-ignore
}
