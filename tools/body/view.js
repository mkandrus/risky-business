// Look at people without a browser:  node tools/body/view.js <out.png> <sheet> [names...]
//   turn you juno      turnarounds of named looks        pose you      deformation tests
//   face you           every expression, close           hands you     hands, close
//   try '{"top":"hoodie"}'  a look written as JSON
import fs from 'node:fs';
import zlib from 'node:zlib';
import { open, twin } from '../../game/js/body/store.js';
import { assemble, makeFace } from '../../game/js/body/assemble.js';
import { LOOKS, WARDROBE, sizeOf } from '../../game/js/body/wardrobe.js';
import { MOODS, Relief } from '../../game/js/body/face.js';
import { Sheet, readPng } from './raster.js';
import { move, solve, skin } from './pose.js';
import { POSES } from './poses.js';
import { relief } from './relief.js';
import { down } from './parts/skin.js';
import { ARM, INDEX, settle } from '../../game/js/anim/skeleton.js';
import { CACHE } from './bake.js';
import { artOf } from './canvas.js';
import { privatePrint } from '../../game/js/body/prints.js';
import { build } from '../../game/js/body/rig.js';
import { LOCALS } from '../../game/js/cast/locals.js';
await privatePrint;
const gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
/** straight from the sculptor's cache, so nothing needs packing to be seen */
export async function fromCache() {
  const { PIECES, covers } = await import('./parts/index.js'),
    pieces = {};
  for (const f of fs.readdirSync(CACHE)) {
    const m = JSON.parse(fs.readFileSync(CACHE + '/' + f)),
      n = m.P.length / 3;
    pieces[m.name] = {
      ...m,
      n,
      P: Float32Array.from(m.P),
      N: Float32Array.from(m.N),
      F: Uint32Array.from(m.F),
      AO: Uint8Array.from(m.AO, (v) => v * 255),
      T: Uint8Array.from(m.T, (v) => v * 255),
      A: Uint8Array.from(m.A),
    };
    // worked out only when asked for
    const mine = PIECES.find((p) => p.name === m.name),
      h = {};
    pieces[m.name].hidden = new Proxy(h, {
      get(_, by) {
        if (by in h || typeof by !== 'string') return h[by];
        const a = PIECES.find((p) => p.name === by);
        if (!a?.cover || !mine || !covers(a, mine)) return (h[by] = null);
        const p = pieces[m.name],
          b = new Uint8Array(Math.ceil(p.n / 8));
        for (let i = 0; i < p.n; i++)
          if (
            a.cover(
              Math.abs(p.P[i * 3]) * (m.meta?.twin ? 1 : Math.sign(p.P[i * 3]) || 1),
              p.P[i * 3 + 1],
              p.P[i * 3 + 2],
              mine,
            )
          )
            b[i >> 3] |= 1 << (i & 7);
        return (h[by] = b);
      },
    });
  }
  for (const n of ['hand', 'hand~']) if (pieces[n]) twin(pieces[n]);
  return { pieces, relief: new Relief(relief()) };
}
export const fromPack = () =>
  open(
    new Uint8Array(zlib.inflateRawSync(fs.readFileSync(new URL('../../game/data/body/people.bin', import.meta.url)))),
  );
export class Person {
  constructor(S, look) {
    this.a = assemble(S, look);
    this.face = makeFace(S, this.a.look);
    this.tex = artOf(this.a);
    this.tris =
      ['skin', 'cloth', 'hair'].reduce((s, k) => s + (this.a[k]?.F.length || 0) / 3, 0) + this.face.F.length / 3;
  }
  meshes(pose) {
    const J = solve(pose, this.a.look),
      drop = build(this.a.look)?.drop || 0,
      out = [];
    for (const k of ['skin', 'cloth', 'hair']) {
      const m = this.a[k];
      if (m) out.push({ ...skin(m, J), C: Array.from(m.C, gam), kind: k, tex: k === 'cloth' ? this.tex : null });
    }
    const f = this.face;
    f.update();
    const n = f.P.length / 3,
      J4 = new Uint8Array(n * 4),
      K4 = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) (J4[i * 4] = 5), (K4[i * 4] = 1);
    out.push({
      ...skin({ P: drop ? f.P.map((v, i) => (i % 3 === 1 ? v - drop : v)) : f.P, N: f.N, J: J4, K: K4, F: f.F }, J),
      C: Array.from(f.C, gam),
      late: 1,
      both: 1,
      kind: 'face',
    });
    return out;
  }
}
/** the same meshes at the person's real height, for sheets that show people side by side */
const tall = (p, m) => {
  const k = sizeOf(p.a.look);
  return m.map((q) => ({ ...q, P: q.P.map((v) => v * k) }));
};
/** a bouncy ball in their left hand, so that a pose can be about something */
function toy(J) {
  const at = move(J[INDEX.handL], HOLD),
    m = { P: [], N: [], C: [], F: [], kind: 'ball', both: 1 },
    n = 28;
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n; j++) {
      const u = (i / n) * Math.PI,
        v = (j / n) * Math.PI * 2,
        k = [Math.sin(u) * Math.cos(v), Math.cos(u), Math.sin(u) * Math.sin(v)];
      m.P.push(...k.map((e, h) => at[h] + e * 0.031));
      m.N.push(...k);
      m.C.push(...(Math.sin(k[1] * 7 + Math.sin(k[0] * 4)) > 0 ? [0.95, 0.33, 0.17] : [1, 0.76, 0.24]));
      if (i < n && j < n) {
        const o = i * (n + 1) + j;
        m.F.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1);
      }
    }
  return m;
}
/** in the hollow of the palm */
const HOLD = down(ARM.wrist + 0.1, -0.05, 0.004);
settle(HOLD, 0);
const named = (n) => LOOKS[n] || LOCALS[n] || JSON.parse(n);
if (process.argv[1]?.endsWith('view.js')) {
  let [out, sheet, ...names] = process.argv.slice(2);
  const S = process.env.PACK ? fromPack() : await fromCache();
  if (!names.length) names = ['you'];
  for (const n of names) if (/^(?:p\d\d|luke)$/.test(n)) LOOKS[n] = (await import(`../../game/js/cast/${n}.js`)).default.look;
  // BALD=1: faces without hair or hats, the hardest test of whether two people look alike
  const plain = (l) =>
      process.env.BALD ? { ...l, hair: { ...l.hair, style: 'none' }, wear: { ...l.wear, hat: null } } : l,
    who = names.map((n) => new Person(S, plain(named(n))));
  who.forEach((w, i) => console.log(names[i].slice(0, 60), Math.round(w.tris), 'triangles'));
  if (sheet === 'turn' || sheet === 'try') {
    const w = 380,
      h = 760,
      s = new Sheet(w * 4, h * who.length);
    who.forEach((p, j) => {
      const m = p.meshes(POSES[process.env.POSE || 'stand']);
      [0, 0.75, 1.57, Math.PI + 0.3].forEach((yaw, i) =>
        s.draw([i * w, j * h, w, h], m, { at: [0, 0.87, 0], yaw, pitch: 0.05, dist: 7, fov: 15.6 }),
      );
    });
    s.save(out);
  } else if (sheet === 'cast') {
    // everybody's face at once, two views each
    const n = +(process.env.N || 300),
      c = 4,
      s = new Sheet(n * c * 2, n * Math.ceil(who.length / c), '#cfc6bb');
    who.forEach((p, j) => {
      const m = p.meshes({});
      [0, 0.75].forEach((yaw, i) =>
        s.draw([((j % c) * 2 + i) * n, ((j / c) | 0) * n, n, n], m, {
          at: [0, 1.53, 0],
          yaw,
          pitch: 0.04,
          dist: 3,
          fov: 6.4,
          mid: [0, 1.5, 0],
          ext: 0.5,
        }),
      );
    });
    s.save(out);
  } else if (sheet === 'row') {
    const w = 300,
      h = 600,
      c = Math.min(6, who.length),
      s = new Sheet(w * c, h * Math.ceil(who.length / c));
    who.forEach((p, j) =>
      s.draw(
        [(j % c) * w, ((j / c) | 0) * h, w, h],
        tall(p, p.meshes(POSES[process.env.POSE || 'stand'])),
        {
          at: [0, 0.98, 0],
          yaw: +(process.env.YAW || 0.6),
          pitch: 0.06,
          dist: 7,
          fov: 17.6,
        },
        process.env.BLACK ? { shade: () => [0.02, 0.01, 0.03] } : {},
      ),
    );
    s.save(out);
  } else if (sheet === 'proof') {
    // ear and chin beside Woon's driver, same angle and size, her outline (traced) laid over ours; then profile and front
    const s = new Sheet(1600, 1600, '#8a8a62'),
      p = who[0],
      n = (k, d) => +(process.env[k] || d),
      jaw = [
        [640, 180], [690, 222], [722, 268], [727, 300], [722, 350], [706, 405], [692, 450], [676, 492], [645, 514], [600, 522],
        [530, 521], [430, 520],
      ], // prettier-ignore
      ear = [
        [245, 378], [238, 342], [205, 306], [165, 286], [112, 281], [73, 296], [66, 330], [82, 368], [112, 402], [152, 431],
        [200, 450], [226, 456], [230, 485], [215, 535],
      ], // prettier-ignore
      put = (P, X, Y) => P.map(([x, y]) => [x + X, y + Y]),
      cam = {
        at: [n('AX', 0), n('AY', 1.535), 0],
        yaw: n('YAW', -1.05),
        pitch: 0,
        dist: 3,
        fov: n('FOV', 4.6),
        mid: [0, 1.5, 0],
        ext: 0.5,
      };
    s.paste(
      [0, 0, 800, 800],
      readPng(new URL('../../../../../previews/swarm/progress/ear-chin.png', import.meta.url)),
      [0, 0, 800, 800],
    );
    p.face.set('happy');
    p.face.look(0.6, 0);
    s.draw([800, 0, 800, 800], p.meshes(POSES.driver), cam);
    for (const X of process.env.BARE ? [] : [0, 800]) for (const l of [jaw, ear]) s.line(put(l, X, 0), '#20f0ff', 4);
    p.face.set('neutral');
    p.face.look(0, 0);
    const m = p.meshes({});
    s.draw([0, 800, 800, 800], m, { ...cam, at: [0, 1.56, 0.01], yaw: -1.5708, fov: 5.6 });
    s.draw([800, 800, 800, 800], m, { ...cam, at: [0, 1.56, 0], yaw: 0, fov: 5.6 });
    s.save(out);
  } else if (sheet === 'heads') {
    // one head from five sides, at rest and laughing, large: how a face holds together
    const n = +(process.env.N || 620),
      L = [[0, 0.02], [0.7, 0.02], [1.5708, 0], [0.55, -0.42], [-0.6, 0.5]], // prettier-ignore
      s = new Sheet(n * L.length, n * 2, process.env.BG || '#cfc6bb');
    ['neutral', process.env.MOOD || 'happy'].forEach((k, j) => {
      who[0].face.set(k);
      who[0].face.look(0, 0);
      const m = who[0].meshes();
      L.forEach(([yaw, pitch], i) =>
        s.draw([i * n, j * n, n, n], m, {
          at: [0, 1.51, 0],
          yaw,
          pitch,
          dist: 3,
          fov: 6.4,
          mid: [0, 1.5, 0],
          ext: 0.5,
        }),
      );
    });
    s.save(out);
  } else if (sheet === 'like') {
    // somebody beside a picture of them: REF, then the same angle, the front, the other side. N: size of one
    const N = +(process.env.N || 600),
      s = new Sheet(N * 4, N, '#cfc6bb'),
      p = who[0],
      n = (k, d) => +(process.env[k] || d),
      yaw = n('YAW', 0.6),
      q = (i, yaw, pitch) =>
        s.draw([i * N, 0, N, N], p.meshes({}), {
          at: [n('AX', 0), n('AY', 1.535), 0],
          yaw,
          pitch,
          dist: 3,
          fov: n('FOV', 6.6),
          mid: [0, 1.5, 0],
          ext: 0.5,
        });
    s.paste([0, 0, N, N], readPng(process.env.REF));
    p.face.set(process.env.MOOD || 'neutral');
    p.face.look(n('LX', 0), 0);
    q(1, yaw, n('PITCH', 0.05));
    p.face.look(0, 0);
    q(2, 0, 0.03);
    q(3, -1.1 * Math.sign(yaw), 0.03);
    s.save(out);
  } else if (sheet === 'at') {
    // one place, close: AT=x,y,z FOV=4 YAW=..
    const s = new Sheet(1500, 750),
      m = who[0].meshes(POSES[process.env.POSE || 'stand']),
      at = process.env.AT.split(',').map(Number);
    [+(process.env.YAW || 0), +(process.env.YAW2 || 0.9)].forEach((yaw, i) =>
      s.draw([i * 750, 0, 750, 750], m, {
        at,
        yaw,
        pitch: +(process.env.PITCH || 0.1),
        dist: 3,
        fov: +(process.env.FOV || 5),
      }),
    );
    s.save(out);
  } else if (sheet === 'zoom') {
    const [x, y, z, size] = (process.env.AT || '0,1.2,0,.5').split(',').map(Number),
      n = 500,
      s = new Sheet(n * 4, n * who.length);
    who.forEach((p, j) =>
      [0, 0.8, 1.7, Math.PI].forEach((yaw, i) =>
        s.draw([i * n, j * n, n, n], p.meshes(POSES[process.env.POSE || 'stand']), {
          at: [x, y, z],
          yaw,
          pitch: +(process.env.PITCH || 0.08),
          dist: 6,
          fov: (size / 6) * 57.3,
        }),
      ),
    );
    s.save(out);
  } else if (sheet === 'face') {
    const n = 420,
      cam = { at: [0, 1.585, 0], pitch: 0.04, dist: 3, fov: 5.7, mid: [0, 1.55, 0], ext: 0.3 },
      L = [
        [0, 'neutral'],
        [0.65, 'neutral'],
        [1.45, 'neutral'],
        ...Object.keys(MOODS)
          .slice(1)
          .map((k, i) => [i % 2 ? 0.35 : -0.3, k]),
      ],
      s = new Sheet(n * 4, n * 3 * who.length);
    who.forEach((p, j) =>
      L.forEach(([yaw, k], i) => {
        p.face.set(k);
        p.face.look(k === 'smug' ? 0.7 : 0, 0);
        s.draw([(i % 4) * n, ((i / 4) | 0) * n + j * n * 3, n, n], p.meshes(), { ...cam, yaw });
      }),
    );
    s.save(out);
  } else if (sheet === 'woon') {
    // ours beside the reference at one height, then black shapes, then the face. CREW: our first model, as a PNG
    const ref = process.env.REF || new URL('../../../../../previews/ref/', import.meta.url),
      pic = (n) => readPng(new URL(n, ref)),
      p = who[0],
      s = new Sheet(2000, 1420, '#8a8a62'),
      pose = POSES[process.env.POSE || 'swagger'],
      full = { at: [0, 0.86, 0], pitch: 0.03, dist: 7, fov: 15 };
    p.face.set('neutral');
    p.face.look(0.2, 0);
    const m = p.meshes(pose),
      dark = () => [0.02, 0.01, 0.03];
    m.push(toy(solve(pose)));
    if (process.env.CREW) s.paste([0, 0, 300, 700], readPng(process.env.CREW), [70, 40, 230, 537]);
    s.paste([300, 0, 300, 700], pic('woon-farm-road.png'), [170, 326, 95, 192]);
    [0, -0.6, -1.5, Math.PI].forEach((yaw, i) => s.draw([600 + i * 350, 0, 350, 700], m, { ...full, yaw }));
    // Woon's figure, traced by hand from the enlarged crop. One leg is behind the cat there, so that one is a guess
    const T = [
      268, 30, 300, 228, 400, 250, 465, 312, 400, 368, 300, 376, 296, 400, 352, 440, 438, 560, 345, 608, 378, 680, 428,
      880, 464, 1000, 490, 1130, 470, 1152, 440, 1146, 414, 1010, 386, 930, 290, 712, 262, 712, 215, 850, 205, 1000,
      200, 1130, 150, 1146, 158, 1000, 150, 840, 190, 660, 205, 605, 130, 560, 50, 500, 140, 405, 205, 388, 196, 370,
      110, 362, 44, 300, 110, 245, 222, 228,
    ];
    const P = [];
    for (let i = 0; i < T.length; i += 2) P.push([140 + (T[i] - 262) * 0.55, 765 + T[i + 1] * 0.55]);
    s.poly(P, '#22152c');
    [0, -0.6, -1.5].forEach((yaw, i) =>
      s.draw(
        [[255, 540, 790][i], 720, [285, 250, 210][i], 700],
        m,
        { ...full, at: [i < 2 ? 0.07 : 0, 0.86, 0], yaw, fov: 16.6 },
        { shade: dark },
      ),
    );
    s.paste([1000, 720, 480, 700], pic('crops/girl.png'), [215, 400, 400, 583]);
    p.face.set('happy');
    p.face.look(0.6, 0);
    s.draw([1480, 720, 520, 700], p.meshes(), {
      at: [0, 1.56, 0],
      yaw: -0.7,
      pitch: 0.02,
      dist: 3,
      fov: 7.8,
      mid: [0, 1.5, 0],
      ext: 0.5,
    });
    s.save(out);
  } else if (sheet === 'pose') {
    const w = 330,
      h = 420,
      K = Object.keys(POSES).filter((k) => !/hand_|rest/.test(k)),
      s = new Sheet(w * 6, h * Math.ceil((K.length * 2) / 6) * who.length);
    who.forEach((p, j) =>
      K.forEach((k, i) =>
        [0.5, 2.3].forEach((yaw, e) => {
          const q = i * 2 + e;
          s.draw([(q % 6) * w, ((q / 6) | 0) * h + j * h * Math.ceil((K.length * 2) / 6), w, h], p.meshes(POSES[k]), {
            at: [0, 0.95, 0],
            yaw,
            pitch: 0.08,
            dist: 7,
            fov: 17.5,
            ext: 1.3,
          });
        }),
      ),
    );
    s.save(out);
  } else if (sheet === 'hands') {
    const n = 420,
      s = new Sheet(n * 4, n * 2);
    [
      ['open', 0],
      ['open', 1.4],
      ['open', -1.3],
      ['hold', 0.2],
      ['hold', -1.2],
      ['fist', 1.3],
      ['fist', -1.0],
      ['point', 1.2],
    ].forEach(([k, yaw], i) =>
      s.draw([(i % 4) * n, ((i / 4) | 0) * n, n, n], who[0].meshes(POSES['hand_' + k] || {}), {
        at: [0.49, 0.95, 0.01],
        yaw,
        pitch: 0.15,
        dist: 3,
        fov: 4.6,
        mid: [0.45, 1, 0],
        ext: 0.35,
      }),
    );
    s.save(out);
  }
}
void WARDROBE;
