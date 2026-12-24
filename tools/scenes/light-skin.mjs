// Six skin tones side by side, from very light to deep, half in the sun: heads with a nose, ears, a neck and an arm. Nobody may turn neon.
export default async ({ page, shot }) => {
  await page.play();
  await page.eval(`(async () => {
    const THREE = await import('three'), { paint } = await import('/js/paint.js'), R = game.R; R.real ||= R.render.bind(R); R.render = () => {}; R.scale = 1; R.size(); document.querySelector('#ui').style.display = 'none';
    const at = new THREE.Vector3(0, 0, 1), g = new THREE.Group(); window.TONES = ['#ffe2cf', '#f6c9a4', '#e0ac82', '#c68958', '#96603f', '#5e3a29'];
    const part = (geo, m, x, y, z, s = [1, 1, 1], rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(...s); o.rotation.z = rz; o.castShadow = true; g.add(o); return o; };
    window.HEADS = TONES.map((color, i) => { const m = paint({ kind: 'skin', color }), h = paint({ kind: 'hair', color: '#2a1c22' }), c = paint({ kind: 'cloth', color: '#f4ead8' }), x = (i - 3.4) * .56, S = new THREE.SphereGeometry(1, 48, 32);
      const head = part(S, m, x, 1.6, 0, [.125, .15, .135]); part(S, m, x, 1.585, .13, [.018, .026, .028]); part(S, m, x - .125, 1.59, 0, [.02, .035, .03]); part(S, m, x + .125, 1.59, 0, [.02, .035, .03]);
      part(S, h, x, 1.665, -.03, [.14, .115, .14]); part(new THREE.CylinderGeometry(.055, .06, .16, 32), m, x, 1.42, -.01); part(S, c, x, 1.18, 0, [.2, .2, .13]); part(new THREE.CapsuleGeometry(.042, .3, 12, 32), m, x + .23, 1.08, .06, [1, 1, 1], .25); return head; });
    g.position.copy(at); R.scene.add(g); R.setLens(40, 0); R.cam.position.set(at.x, 1.5, at.z + 3.6); R.cam.lookAt(at.x, 1.4, at.z);
    for (let i = 0; i < 4; i++) R.real(0.016, null);
  })()`);
  await shot('skin-line');
};
