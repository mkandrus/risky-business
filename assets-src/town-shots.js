// Pictures for looking at a town and the people in it, taken in the running game. In the console, after review-boot.js go():
//   await import('/town-shots.js')
//   await shots('name', [[x, y, z, tx, ty, tz, fov], ...])         a camera at a point, looking at another. Saved to previews/review/name.jpg
//   await shots('name', [me(x, z, deg, y, pitch), ...])             the player's own camera, standing there
//   await shots('name', game.locals.list.map((p) => at(p, 2.4)))    portraits of the townspeople
window.shots = async (name, L, { w = 480, h = 300, cols = 4 } = {}) => {
  const G = game,
    R = G.R,
    c = document.createElement('canvas');
  c.width = Math.min(cols, L.length) * w;
  c.height = Math.ceil(L.length / cols) * h;
  const x = c.getContext('2d');
  for (let i = 0; i < L.length; i++) {
    const q = L[i];
    q.pre?.();
    const a = q.v || q,
      put = () => {
        R.cam.position.set(a[0], a[1], a[2]);
        R.cam.lookAt(a[3], a[4], a[5]);
        R.cam.updateMatrixWorld();
      };
    if (!q.me) G.camera = put;
    for (let k = 0; k < (q.n ?? (q.me ? 24 : 6)); k++) {
      if (G.ui.open) G.closeSheet();
      if (q.me) Object.assign(G, { yaw: (q.me[0] * Math.PI) / 180, pitch: q.me[1], lookT: 0 });
      q.each?.(k);
      G.frame(1 / 30);
    }
    if (!q.me) {
      R.setLens(a[6] || 50, 0);
      put();
    }
    R.render(1 / 60, G.focusBall);
    delete G.camera;
    const s = R.r.domElement,
      sh = Math.min(s.height, (s.width * h) / w),
      sw = (sh * w) / h;
    x.drawImage(
      s,
      (s.width - sw) / 2,
      (s.height - sh) / 2,
      sw,
      sh,
      (i % cols) * w,
      Math.floor(i / cols) * h,
      w - 2,
      h - 2,
    );
    if (q.t) {
      x.font = '700 14px sans-serif';
      x.fillStyle = '#ffd23f';
      x.fillText(q.t, (i % cols) * w + 6, Math.floor(i / cols) * h + 16);
    }
    if (i % 4 === 3) await new Promise((r) => setTimeout(r));
  }
  await fetch('/shot/' + name, { method: 'POST', body: await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85)) });
  return name;
};
window.me = (x, z, deg, y, pitch = 0.04) => ({
  me: [deg, pitch],
  t: `${x}, ${y ?? ''}, ${z}  ${deg}`,
  pre: () => {
    const a = game.you.a;
    game.keys = {};
    game.you.pk = null;
    a.pos.set(x, y ?? game.phys.ground(x, 2.2, z, 0, 'crew'), z);
  },
});
window.at = (p, d = 1.9, h = 1.35, yaw = 0.35, fov = 48) => {
  const q = p.root.getWorldPosition(p.pos.clone()),
    y = p.yaw + (p.ride ? p.ride.rotation.y : 0) + yaw;
  return [q.x + Math.sin(y) * d, q.y + h, q.z + Math.cos(y) * d, q.x, q.y + (p.d.sits ? 0.75 : 1.0), q.z, fov];
};
window.boot = async (town = 'valparaiso') => {
  const m = await import('/review-boot.js'),
    r = await m.go(town, []);
  game.noReplay = true;
  window.scoutTest = m.scoutTest;
  window.S = await import('/town-survey.js');
  if (game.ui.open) game.closeSheet();
  return r.load;
};
/** let the game run for s seconds */
window.stepG = (s, f) => {
  for (let i = 0; i < s * 60; i++) {
    if (game.ui.open) game.closeSheet();
    if (f?.(i) === false) return;
    game.frame(1 / 60);
  }
};
/** throw the player's ball at one of the townspeople from 3 m in front of them (off: metres to the side) */
window.pelt = (p, off = 0, v = 10) => {
  const k = game.you,
    y = p.yaw,
    q = p.pos,
    S = p.d.size || 1,
    d = 3.2;
  k.st = 'hand';
  k.call = null;
  k.done = false;
  k.sim = {
    ...k.spec(),
    x: q.x + Math.sin(y) * d + Math.cos(y) * off,
    y: q.y + (p.d.window ? 1.35 : p.d.sits ? 0.95 : 1.25) * S,
    z: q.z + Math.cos(y) * d - Math.sin(y) * off,
    vx: -Math.sin(y) * v,
    vy: 1.3,
    vz: -Math.cos(y) * v,
    wx: 0,
    wy: 0,
    wz: 0,
    t: game.phys.now,
    wet: false,
  };
  game.release(k);
  k.offT = 0;
};
/** everything anybody says is kept in window.said */
window.listen = () => {
  window.said = [];
  const say = game.ui.say.bind(game.ui);
  game.ui.say = (w, t, s) => (said.push(w + ': ' + t), say(w, t, s));
};
/** hit every one of the townspeople once: [who, hits, ducked, looked at the ball, last thing the ball touched] */
window.peltAll = () => {
  const out = [];
  for (const p of game.locals.list) {
    if (p.d.in) continue;
    const h = p.hits;
    let d = 0,
      s = 0;
    pelt(p);
    stepG(1.2, () => {
      if (p.duckT > 0) d = 1;
      if (p.sees === game.you.ball) s = 1;
    });
    out.push([p.d.id, p.hits - h, d, s, game.you.lastS]);
    game.you.st = 'hand';
    game.you.sim = null;
    game.you.a.hold = 1;
    stepG(1.5);
  }
  return out;
};
