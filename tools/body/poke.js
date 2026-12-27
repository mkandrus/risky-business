// Does anything show through that should be covered?   node tools/body/poke.js p01 p02 ... [--save dir]
// Every pose from eight sides. "skin": pixels of skin that belongs under cloth (the trunk, the legs, the arms down to the cuff).
// TOWN=1: the townspeople in their own movements, as tools/scenes/town-poses.mjs wrote them down.
// "shirt": corners of the top that lie under long hair in the rest pose and come out through it in this one.
import fs from 'node:fs';
import { POSES as DRAWN } from './poses.js';
import { Sheet } from './raster.js';
import { solve } from './pose.js';
import { Person, fromCache } from './view.js';
import { ARM, LEGS } from '../../game/js/anim/skeleton.js';
import { LOCALS } from '../../game/js/cast/locals.js';
const args = process.argv.slice(2),
  at = args.indexOf('--save'),
  dir = at < 0 ? null : args.splice(at, 2)[1],
  S = await fromCache(),
  N = 420,
  /** skin nobody should ever see on somebody with long sleeves and long trousers. Rest pose, on the person */
  // how far down the arm a top hides it, where that is less than the wrist
  SHORT = {
    bowl: 0.19,
    short: 0.125,
    dye: 0.19,
    jersey: 0.19,
    romper: 0.14,
    chore: 0.37,
    // the townspeople: bare from here down on purpose
    blouse: 0.15,
    checkshirt: 0.29,
    pushed: 0.27,
    buttoned: 0.25,
    // long, and wide at the wrist: you look a finger's breadth into the cuff
    breton: 0.415,
    driver: 0.4,
    tunic: 0.4,
    cardigan: 0.415,
    rollneck: 0.415,
    boiler: 0.145,
    overshirt: 0.375,
    airy: 0.345,
    oxford: 0.215,
    tank: 0.001,
  },
  // skirts and shorts, and how high the leg shows under them
  SKIRT = { apronskirt: 0.42, longskirt: 0.42, checkskirt: 0.21, dotted: 0.3, kneeskirt: 0.51, shorts: 0.49 },
  // tops with an open neck, and how low it stands open
  VEE = { chore: 1.2, wind: 1.165, bomber: 1.142, polo: 1.184, airy: 1.142, oxford: 1.2, tank: 1.14 },
  hidden = (x, y, z, sleeve, vee = 9, leg = 0.21) => {
    const b = y > 0.84 ? y - LEGS : y,
      s = (Math.abs(x) - ARM.x) * Math.SQRT1_2 - (b - ARM.y) * Math.SQRT1_2;
    if (Math.abs(x) > 0.18 && b > 0.7) return s > 0 && s < sleeve;
    return b < 1.215 && y > leg && !(z > 0 && b > vee - 0.006 && Math.abs(x) < 0.035);
  };
const TOWN = process.env.TOWN && JSON.parse(fs.readFileSync('previews/wear/town-poses.json', 'utf8'));
for (const n of args) {
  const POSES = TOWN ? TOWN[n] : DRAWN;
  const look = LOCALS[n] || (await import(`../../game/js/cast/${n}.js`)).default.look,
    p = new Person(S, look),
    skin = p.a.skin,
    // asked on the shared body: somebody with other proportions has the same corners there
    flat = new Person(S, { ...look, body: { ...look.body, limbs: null, sink: 0 } }).a.skin.P,
    bad = Uint8Array.from({ length: skin.P.length / 3 }, (_, i) =>
      hidden(
        ...flat.subarray(i * 3, i * 3 + 3),
        SHORT[p.a.look.top.id] || 0.43,
        VEE[p.a.look.top.id],
        SKIRT[p.a.look.bottom.id],
      )
        ? 1
        : 0,
    ),
    out = [];
  // pairs of a shirt corner and the outer face of the hair right over it
  const { hair, cloth } = p.a,
    pairs = [];
  if (hair) {
    const H = [];
    for (let i = 0; i < hair.P.length / 3; i++) if (hair.P[i * 3 + 1] < 1.38) H.push(i);
    for (let i = 0; i < cloth.P.length / 3; i++) {
      const q = cloth.P.subarray(i * 3, i * 3 + 3),
        m = cloth.N.subarray(i * 3, i * 3 + 3);
      if (q[1] < 1.05 || q[1] > 1.4 || !H.length) continue;
      let best = 0.03 ** 2,
        w = -1;
      for (const h of H) {
        const d = (hair.P[h * 3] - q[0]) ** 2 + (hair.P[h * 3 + 1] - q[1]) ** 2 + (hair.P[h * 3 + 2] - q[2]) ** 2;
        if (d < best && hair.N[h * 3] * m[0] + hair.N[h * 3 + 1] * m[1] + hair.N[h * 3 + 2] * m[2] > 0.6)
          (best = d), (w = h);
      }
      if (w < 0) continue;
      const out = [0, 1, 2].reduce((s, c) => s + (q[c] - hair.P[w * 3 + c]) * hair.N[w * 3 + c], 0);
      if (out < -0.004) pairs.push([i, w]);
    }
  }
  // POSE=a,b: only these. WHERE=1: say where the shirt comes through
  for (const k of process.env.POSE?.split(',') || Object.keys(POSES).filter((k) => TOWN || !/^hand_/.test(k))) {
    const M = p.meshes(POSES[k]),
      // the head may turn far; the pose may sink: look at the middle of what is there
      hips = solve(POSES[k])[1].p,
      sh = new Sheet(N * 4, N * 2);
    for (const m of M) {
      const c = m.kind === 'skin' ? (i) => (bad[i] ? [1, 0, 1] : [0.3, 0.3, 0.3]) : () => [0.3, 0.3, 0.3];
      m.C = Array.from({ length: m.P.length / 3 }, (_, i) => c(i)).flat();
      m.tex = null;
    }
    for (let i = 0; i < 8; i++)
      sh.draw(
        [(i % 4) * N, (i >> 2) * N, N, N],
        M,
        { at: [hips[0], hips[1] + 0.05, hips[2]], yaw: (i * Math.PI) / 4, pitch: 0.1, dist: 7, fov: 17 },
        { ss: 2, shade: (c) => c },
      );
    let px = 0;
    for (let i = 0; i < sh.px.length; i += 3) if (sh.px[i] - sh.px[i + 1] > 60) px++;
    let shirt = 0,
      deep = 0;
    const hm = M.find((m) => m.kind === 'hair'),
      cm = M.find((m) => m.kind === 'cloth');
    for (const [i, w] of pairs) {
      const o = [0, 1, 2].reduce((s, c) => s + (cm.P[i * 3 + c] - hm.P[w * 3 + c]) * hm.N[w * 3 + c], 0);
      if (o > 0.001) shirt++, (deep = Math.max(deep, o));
      if (o > 0.006 && process.env.WHERE)
        console.log(
          k,
          (o * 1000) | 0,
          'shirt',
          [...cloth.P.subarray(i * 3, i * 3 + 3)].map((v) => v.toFixed(3)).join(' '),
          'hair',
          [...hair.P.subarray(w * 3, w * 3 + 3)].map((v) => v.toFixed(3)).join(' '),
        );
    }
    out.push(`${k} ${px}/${shirt}${shirt ? ` (${(deep * 1000).toFixed(0)} mm)` : ''}`);
    if (dir && px) sh.save(`${dir}/poke-${n}-${k}.png`);
  }
  console.log(`${n}  skin/shirt of ${pairs.length}:  ${out.join('  ')}`);
}
