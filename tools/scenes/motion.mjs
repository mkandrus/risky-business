// The new bodies in the real game: sheets of standing, running, throwing (three ways), catching, jumping, feelings. Rows are cameras.
const setup = () => {
  const V = game.you.a.pos.constructor;
  document.querySelectorAll('body > *:not(canvas):not(script)').forEach((e) => (e.style.visibility = 'hidden'));
  /** o: { n, every (s), at: [x, z], yaw, cams: [degrees from the front], dist, w, h, kid, before(), each(i, tick), face } */
  window.sheet = (o) => {
    const g = window.game,
      R = g.R,
      k = o.kid ? g[o.kid] : g.you,
      { n = 10, every = 0.1, cams = [90, 25], w = 128, h = 220, dist = 3 } = o;
    g.keys = {};
    if (o.at) {
      k.a.pos.set(o.at[0], 0, o.at[1]);
      g.yaw = k.a.yaw = k.a.face = o.yaw || 0;
      run(0.6);
    }
    if (o.ball !== false && k.st !== 'hand') (k.st = 'hand'), (k.sim = null), (k.a.hold = 1);
    o.before?.(k);
    let c =
      document.querySelector('#film') ||
      document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'film' }));
    c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;background:#222;visibility:visible';
    c.width = w * n;
    c.height = h * cams.length;
    const x = c.getContext('2d'),
      save = [R.cam.position.clone(), R.cam.quaternion.clone(), R.lens.fov, R.lens.fish];
    for (let i = 0; i < n; i++) {
      const ticks = Math.round(every * 60);
      for (let j = 0; j < ticks; j++) {
        o.each?.(i, j, k);
        g.frame(1 / 60);
      }
      const a = k.a;
      cams.forEach((deg, r) => {
        const ang = (deg / 180) * Math.PI + (o.world ? o.yaw || 0 : a.face),
          y = a.pos.y + (o.face ? 1.5 : 0.92),
          d = o.face ? 0.8 : dist;
        const keep = [R.cam.position.clone(), R.cam.quaternion.clone(), R.lens.fov, R.lens.fish];
        // hips: the body can step away from where the simulation has it
        const at = o.hips ? a.hips.getWorldPosition(new V()) : a.pos;
        R.cam.position.set(at.x + Math.sin(ang) * d, y + 0.12, at.z + Math.cos(ang) * d);
        R.cam.lookAt(new V(at.x, y, at.z));
        R.lens.fov = 38;
        R.lens.fish = 0;
        R.cam.updateMatrixWorld();
        for (const q of g.kids) q.ball.visible && q.ball.frame(0.001, R.cam, R.H);
        R.render(0.001, g.focusBall);
        const src = R.r.domElement,
          sh = src.height,
          sw = (sh * w) / h;
        x.drawImage(src, (src.width - sw) / 2, 0, sw, sh, i * w, r * h, w - 1, h - 1);
        R.cam.position.copy(keep[0]);
        R.cam.quaternion.copy(keep[1]);
        R.lens.fov = keep[2];
        R.lens.fish = keep[3];
      });
      x.fillStyle = '#fff';
      x.font = '11px sans-serif';
      x.fillText((i * every).toFixed(2), i * w + 4, 12);
    }
    void save;
    return [k.st, k.a.speed.toFixed(1), k.a.pos.x.toFixed(1), k.a.pos.z.toFixed(1)].join(' ');
  };
};
const ACT = `{ code: 'Act' }`;
const thr = (extra = '', n0 = 1, n1 = 6) =>
  `(i, j) => { if (i === ${n0} && j === 0) game.press(${ACT}); if (i === ${n0} && j === 2) { ${extra} } if (i === ${n1} && j === 0) game.unpress(${ACT}) }`;
export const SHEETS = {
  idle: `{ at: [0, 2], yaw: 0, n: 10, every: 0.35, cams: [20, 90] }`,
  run: `{ at: [0, -5], yaw: 0, n: 10, every: 0.07, cams: [90, 20], before: () => { game.keys.KeyW = 1; run(.7) } }`,
  sprint: `{ at: [0, -5], yaw: 0, n: 10, every: 0.05, cams: [90, 20], before: () => { game.keys.KeyW = 1; game.keys.ShiftLeft = 1; run(.7) } }`,
  throw: `{ at: [0, -1], yaw: 0, n: 14, every: 0.067, cams: [-90, 25], each: ${thr()} }`,
  lob: `{ at: [0, -1], yaw: 0, n: 14, every: 0.067, cams: [-90, 25], before: () => { game.lob = true }, each: ${thr()} }`,
  back: `{ at: [0, -1], yaw: 0, n: 14, every: 0.067, cams: [-90, 25], before: () => { game.lob = false; }, each: ${thr(`game.press({ code: 'KeyF' })`)} }`,
  jump: `{ at: [0, -5], yaw: 0, n: 14, every: 0.067, cams: [90, 20], before: () => { game.back = false; game.keys.KeyW = 1; run(.6) }, each: (i, j) => { if (i === 1 && !j) game.hop() } }`,
  happy: `{ at: [0, -1], yaw: 0, n: 14, every: 0.1, cams: [90, 20], before: (k) => k.a.emote('big', 1.6) }`,
  bail: `{ at: [0, -1], yaw: 0, n: 14, every: 0.1, cams: [90, 20], before: (k) => k.a.emote('bail', 1.6) }`,
  juno: `{ kid: 'juno', at: [2, 2], yaw: 0, n: 12, every: 0.3, cams: [20], ball: false }`,
  teo: `{ kid: 'teo', at: [-2, 2], yaw: 0, n: 12, every: 0.3, cams: [20], ball: false }`,
  faces: `{ at: [0, 2], yaw: 0, n: 9, every: 0.5, cams: [20], face: 1, before: () => {}, each: (i, j, k) => { k.a.mood = ['neutral', 'happy', 'grin', 'focus', 'wow', 'sad', 'smug', 'wince', 'sleepy'][i] } }`,
};
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(setup);
  const want = (process.env.ONLY || Object.keys(SHEETS).join()).split(',');
  for (const n of want) {
    log(n + ': ' + (await page.eval(`sheet(${SHEETS[n]})`)));
    await shot(n);
  }
  log('errors: ' + JSON.stringify(page.errors));
};
