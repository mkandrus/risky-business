// `you` in the real game: the game's own camera, close up, standing, running and throwing. Needs the animator (swarm/motion).
import * as motion from './motion.mjs';
/** the player from `deg` degrees off their front, d metres away, looking at height `up`, `rise` metres above it. The game gives up its camera */
const near = (deg, d, up, fov = 30, rise = 0.1) =>
  `(() => { const g = game, a = g.you.a, c = g.R.cam, s = a.face + ${(deg / 180) * Math.PI}; g.camera = () => {}; g.frame = () => {}; g.R.lens.fish = 0; g.R.lens.fov = ${fov}; c.position.set(a.pos.x + Math.sin(s) * ${d}, a.pos.y + ${up + rise}, a.pos.z + Math.cos(s) * ${d}); c.lookAt(a.pos.x, a.pos.y + ${up}, a.pos.z); c.updateMatrixWorld(); g.R.render(0.001, g.focusBall); })()`;
const back = 'delete game.camera; delete game.frame';
/** heads in the game, animated: one column per moment, one row per camera [degrees, metres above the face, metres away] */
const heads = (list, cams) => {
  const g = game,
    R = g.R,
    k = g.you,
    V = k.a.pos.constructor,
    w = 320,
    h = 320;
  document.querySelector('#film')?.remove();
  const c = document.body.appendChild(
      Object.assign(document.createElement('canvas'), { id: 'film', width: w * list.length, height: h * cams.length }),
    ),
    x = c.getContext('2d');
  c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;visibility:visible';
  list.forEach(([, act, t], i) => {
    g.keys = {};
    k.a.pos.set(0, 0, -3);
    g.yaw = k.a.yaw = k.a.face = 0;
    k.st = 'hand';
    k.sim = null;
    k.a.hold = 1;
    run(1);
    (0, eval)(act)(g, k);
    run(t);
    const keep = [R.cam.position.clone(), R.cam.quaternion.clone(), R.lens.fov, R.lens.fish],
      P = new V();
    (k.a.an.bones.by || k.a.an.by || k.a.body.bones.by).head.getWorldPosition(P);
    P.y += 0.07;
    cams.forEach(([deg, rise, d], r) => {
      const s = k.a.face + (deg / 180) * Math.PI;
      R.cam.position.set(P.x + Math.sin(s) * d, P.y + rise, P.z + Math.cos(s) * d);
      R.cam.lookAt(P);
      R.lens.fov = 38 / d / 1.6;
      R.lens.fish = 0;
      R.cam.updateMatrixWorld();
      R.render(0.001, g.focusBall);
      const e = R.r.domElement;
      x.drawImage(e, (e.width - e.height) / 2, 0, e.height, e.height, i * w, r * h, w - 1, h - 1);
    });
    [R.lens.fov, R.lens.fish] = keep.slice(2);
    R.cam.position.copy(keep[0]);
    R.cam.quaternion.copy(keep[1]);
    g.unpress({ code: 'Act' });
    run(1.5);
  });
};
export default async (o) => {
  const { page, shot, log } = o,
    want = (process.env.PICK || 'heads,stand,close,run,throw').split(',');
  process.env.ONLY = 'none'; // only its set-up
  await motion.default({ ...o, shot: async () => {}, log: () => {} }).catch(() => {});
  const js = async (c) => page.eval(c);
  if (want.includes('heads')) {
    const list = [
      ['rest', '() => {}', 1],
      ['run', '(g) => { g.keys.KeyW = 1 }', 0.9],
      ['wind-up', "(g) => g.press({ code: 'Act' })", 0.55],
      ['catch', '(g, k) => k.a.catchNow({ x: 0, y: -2, z: -4 })', 0.18],
      ['laugh', "(g, k) => k.a.emote('big', 1.6)", 0.6],
    ];
    await page
      .eval(heads, list, [
        [0, 0, 1.6],
        [38, 0.05, 1.6],
        [-38, -0.35, 1.6],
      ])
      .catch((e) => log('heads: ' + e.message));
    await shot('game-heads');
    await js("document.querySelector('#film')?.remove()");
  }
  if (want.includes('stand')) {
    await js(
      `(() => { document.querySelector('#film')?.remove(); game.keys = {}; game.you.a.pos.set(0, 0, 2); game.yaw = game.you.a.yaw = game.you.a.face = .4; run(1.2) })()`,
    );
    await shot('game-camera');
    await js(near(20, 4, 0.9));
    await shot('game-stand');
  }
  if (want.includes('close')) {
    await js(near(25, 1.5, 1.45));
    await shot('game-close');
    await js(near(160, 3, 0.95));
    await shot('game-back');
  }
  await js(back);
  const S = { run: { n: 6, every: 0.1 }, throw: { n: 6, every: 0.14 } };
  for (const k of ['run', 'throw'])
    if (want.includes(k)) {
      const extra = JSON.stringify({ ...S[k], w: 266, h: 500, dist: 3.2 });
      log(
        k +
          ': ' +
          (await js(`sheet({ ...${motion.SHEETS[k]}, ...${extra}, cams: [${k === 'run' ? '80, 20' : '-80, 25'}] })`)),
      );
      await shot('game-' + k);
    }
  log('errors: ' + JSON.stringify(page.errors));
};
