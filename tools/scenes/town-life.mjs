// The cats, the gulls and the funicular that waits, close up and from where you play.
//   node tools/look.mjs tools/scenes/town-life.mjs --out previews/map/life --size 1600x900
const SHOTS = [
  // name, eye, target, lens, first do this
  ['cat-sea', [-11.2, 1.45, 28.1], [-9.3, 1.05, 27.5], 40],
  ['cat-car', [-12.9, 1.8, 13.1], [-14.6, 1.25, 15], 40],
  ['cat-quay', [-1.5, -9.5, 32.2], [-3.3, -9.95, 32.7], 38],
  ['cat-back', [-7.7, 1.5, 28.7], [-9.3, 1.1, 27.5], 38],
  ['cat-digger', [-12.2, 1.7, -23.6], [-13.1, 1.25, -26.3], 34],
  ['gulls-sit', [9.7, -9, 34.2], [11, -9.3, 35.3], 40],
  ['gulls-fly', [9, -8.4, 31.5], [14, -5.5, 42], 62, 'fly(1.6)'],
  ['ball-cat', [-7.7, 1.6, 29.4], [-9.2, 1.3, 27.4], 48, 'ball(-8.9, 1.75, 27.9)'],
  ['quay', [9.6, -7.2, 21.6], [4, -8.6, 37], 70],
  ['waits', [10.4, 0.6, 1.2], [13.4, -2.4, 9.6], 66, 'rails()'],
];
export default async ({ page, shot, log }) => {
  await page.play();
  const only = process.env.ONLY?.split(',');
  await page.eval(`(() => { const R = game.R, w = game.world; run(.3); game.frame = () => {};
    const no = game.kids.map((k) => ({ a: { pos: k.a.pos }, st: 'none', sim: null }));
    const live = (g, s) => { for (let i = 0; i < s * 60; i++) w.live(g, 1 / 60) };
    const far = { kids: [], me: { a: { pos: { x: 0, y: 0, z: 0 } } } };
    window.fly = (s) => { const g = { kids: [{ a: { pos: { x: 11, y: -9.6, z: 34 } }, st: 'none' }], me: far.me }; live(g, 0.1); live(far, s); };
    window.ball = (x, y, z) => { const b = game.you.ball; b.visible = true; b.position.set(x, y, z); live({ kids: [{ a: { pos: { x: 0, y: 0, z: 0 } }, st: 'fly', sim: { x, y, z, vx: 0, vy: 0, vz: 0 } }], me: far.me }, 0.7); };
    // the car has come up to somebody on the rails and stands
    window.rails = () => { const s = game.sim, p = s.players[0], C = game.phys.clocks[0]; p.x = 13.4; p.z = 4.5; p.y = game.phys.ground(13.4, 12, 4.5, 0, 'crew'); p.vx = p.vy = p.vz = 0; p.on = 1;
      const keep = [p.x, p.y, p.z]; for (let i = 0; i < 60 * 60 && C.go > 0; i++) { s.step([]); [p.x, p.y, p.z] = keep; }
      w.t = s.t; w.update(0); const a = game.you.a; a.pos.set(...keep); a.yaw = a.face = 0; a.root.visible = true; a.update(1 / 60, p.y); a.root.visible = true; return { go: C.go, late: C.late, car: w.car.position.toArray() } };
    window.still = (e, t, f) => { for (const k of game.kids) k.a.root.visible = false, k.ball.visible = false; return () => {
      R.cam.position.set(...e); R.cam.up.set(0, 1, 0); R.cam.lookAt(...t); R.setLens(f, 0); R.sun.target.position.set(0, 0, 0); R.render(0.016, null); return R.r.info.render } };
    live(far, 0.5); window.calm = () => live(far, 0.4);
    document.querySelectorAll('body > *:not(canvas):not(script)').forEach((e) => (e.style.visibility = 'hidden')); document.querySelectorAll('canvas').forEach((c) => c !== R.r.domElement && (c.style.visibility = 'hidden')); return 1 })()`);
  for (const [name, e, t, f, first] of SHOTS) {
    if (only && !only.includes(name)) continue;
    const r = await page.eval(
      `(() => { const go = still(${JSON.stringify(e)}, ${JSON.stringify(t)}, ${f}); calm(); const did = ${first || 'null'}; const i = go(); return { did, calls: i.calls, tris: i.triangles } })()`,
    );
    log(
      name +
        ' ' +
        JSON.stringify(r) +
        (name === 'gulls-fly'
          ? JSON.stringify(
              await page.eval(
                `game.world.g.children.filter((o) => /^gull/.test(o.name)).map((o) => o.position.toArray().map((v) => +v.toFixed(1)))`,
              ),
            )
          : ''),
    );
    await shot(name);
  }
  log('page errors: ' + (page.errors.length ? page.errors.join(' | ') : 'none'));
};
