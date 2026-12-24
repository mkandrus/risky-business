// Can the player's camera get into the funicular car or the bus? The real camera, from many places round each and on the roof,
// turned all the way round at three slopes:   ONLY=car (or bus) node tools/look.mjs tools/scenes/ride-camera.mjs --out previews/wear/bus
export default async ({ page, shot, log }) => {
  await page.play();
  log(
    await page.eval(`(() => { const g = game, W = g.world, f = g.frame, out = []; let on = 0; g.ui.say = () => {};
    g.frame = function (dt) { if (on) f.call(this, dt); };
    const step = (s) => { on = 1; try { run(s); } finally { on = 0; } };
    // both stand still, where they are easy to reach
    const c0 = W.carPose(4), v = W.car.position.clone();
    for (const [name, o, half, y0, y1, L] of [['car', W.car, [1.0, 1.4], 0.55, 2.7, 1.45], ['bus', W.bus, [1.12, 4.1], 0.5, 2.85, 4.2]].filter((q) => q[0] === '${process.env.ONLY || 'car'}')) {
      let n = 0, inside = 0, near = 9; const where = [], spots = [];
      for (const x of [-1.6, -1.3, 0, 1.3, 1.6]) for (const z of [-L - 0.45, -L * 0.5, 0, L * 0.5, L + 0.45]) if (Math.abs(x) > 1.2 || Math.abs(z) > L) spots.push([x, 0, z]);
      if (name === 'car') spots.push([0, 3.0, 0], [0.8, 3.0, 1.1], [-0.8, 3.0, -1.1]);
      for (const s of spots) for (let k = 0; k < 8; k++) for (const pitch of [-0.6, 0, 0.5]) {
        o.updateWorldMatrix(true, true); const p = o.localToWorld(v.clone().set(...s)); if (!s[1]) p.y = Math.max(p.y, g.phys.ground?.(p.x, p.y + 1.5, p.z, g.t ?? 0, 'crew') ?? p.y);
        const yaw = (k / 8) * Math.PI * 2; Object.assign(g.me.p, { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, yaw, look: yaw }); g.me.a.pos.copy(p); g.yaw = yaw; g.pitch = pitch; g.keys = {}; g.session.cut(0); g.rig?.snap?.();
        step(0.05); o.updateWorldMatrix(true, true); const c = o.worldToLocal(g.R.cam.position.clone()); n++;
        const d = Math.max(Math.abs(c.x) - half[0], Math.abs(c.z) - half[1], y0 - c.y, c.y - y1); near = Math.min(near, d);
        if (d < 0) { inside++; if (where.length < 6) where.push([...s, k, pitch, ...c.toArray().map((q) => +q.toFixed(2))].join(' ')); } }
      out.push(name + ': ' + n + ' views, inside ' + inside + ', closest ' + (near * 100).toFixed(0) + ' cm' + (where.length ? ' e.g. ' + where.join(' | ') : ''));
    }
    return out.join('\\n'); })()`),
  );
  log(JSON.stringify(page.errors).slice(0, 300));
};
