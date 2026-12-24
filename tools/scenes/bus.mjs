// The 802 from the pavement on both sides, from the front, and close to each window:
//   node tools/look.mjs tools/scenes/bus.mjs --out previews/wear/bus
export default async ({ page, shot, log, wait }) => {
  await page.play();
  await page.eval(`(() => { const R = game.R, real = R.render.bind(R); document.querySelector('#ui').style.display = 'none'; window.cam = null;
    // the bus stands still in front of the camera: everything else goes on
    const W = game.world, pose = W.busPose; W.busPose = W.poses.bus = (t) => window.stand || pose(t);
    R.render = (...q) => { const b = W.bus; if (cam) { b.updateWorldMatrix(true, true); const at = (o) => b.localToWorld(R.cam.position.clone().set(...o)), e = at(cam[0]), a = at(cam[1]); R.setLens(cam[2], 0); R.cam.position.copy(e); R.cam.lookAt(a); R.cam.updateMatrixWorld(); } real(...q); }; })()`);
  await page.until('game.world.bus.visible && Math.abs(game.world.bus.position.z - 8) < 9', 60000);
  await page.eval(
    `(() => { const b = game.world.bus; window.stand = { x: b.position.x, y: b.position.y, z: b.position.z, yaw: b.rotation.y, vx: 0, vy: 0, vz: 0 }; })()`,
  );
  log(await page.eval(`JSON.stringify(window.stand)`));
  const S = {
    kerb: [[3.6, 1.6, 6.2], [0.3, 1.5, 2], 46],
    right: [[3.3, 1.6, 3.4], [0, 1.6, 2.6], 46],
    rider: [[3.2, 1.6, -0.4], [0, 1.6, -0.6], 40],
    left: [[-3.4, 1.6, 2.2], [0, 1.5, 0.6], 60],
    back: [[-3.2, 1.6, -5.2], [0, 1.5, -2], 50],
    nose: [[1.3, 1.65, 7.2], [0.3, 1.6, 3], 36],
    driver: [[1.9, 1.7, 4.9], [0.5, 1.6, 3.1], 40],
  };
  for (const k in S) {
    await page.eval(`(() => { window.cam = ${JSON.stringify(S[k])}; })()`);
    await wait(500);
    await shot('bus-' + k);
  }
  log(JSON.stringify(page.errors).slice(0, 300));
};
