// Does every kind of paint build? Each one plain, see-through, with its extras, skinned, instanced, with vertex colours and with ao
const HTML = `<!DOCTYPE html><html><head><style>body{margin:0;overflow:hidden}</style>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js"}}</script></head><body></body></html>`;
export default async ({ page, log, shot }) => {
  await page.goto('/css/style.css');
  const { frameTree } = await page.send('Page.getFrameTree');
  await page.send('Page.setDocumentContent', { frameId: frameTree.frame.id, html: HTML });
  await page.eval(`(async () => {
    const THREE = await import('three'), { Renderer } = await import('/js/render.js'), { paint, KINDS } = await import('/js/paint.js'), { plant, PLANTS } = await import('/js/paint/foliage.js');
    const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99999'; document.body.append(c);
    const R = (window.R = new Renderer(c)); R.setSky('gold'); window.bad = []; const gl = R.r.getContext();
    R.r.debug.onShaderError = (g, p, v, f) => bad.push((g.getShaderInfoLog(f) || g.getShaderInfoLog(v) || g.getProgramInfoLog(p) || '?').trim().split('\\n')[0]);
    const extra = { plain: {}, clear: { transparent: true, opacity: 0.6 }, wet: { wet: 0.5 }, crease: { crease: true, gloss: 1 }, double: { side: THREE.DoubleSide } }; let n = 0; window.names = [];
    KINDS.forEach((kind, y) => { const go = (m, x) => { m.position.set(x * 0.8 - 3, 6.2 - y * 0.55, 0); m.castShadow = m.receiveShadow = true; R.scene.add(m); n++; };
      const geo = () => { const g = new THREE.SphereGeometry(0.24, 20, 14), k = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(k * 3).fill(0.6), 3)); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(k).fill(1), 1)); return g; };
      Object.values(extra).forEach((e, x) => go(new THREE.Mesh(geo(), paint({ color: '#e8562f', kind, ...e })), x));
      go(new THREE.Mesh(geo(), paint({ vertexColors: true, kind })), 5);
      const im = new THREE.InstancedMesh(geo(), paint({ color: '#3f8a55', kind }), 1); im.setMatrixAt(0, new THREE.Matrix4()); go(im, 6);
      const g = geo(), k = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(k * 4), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(k * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
      const sm = new THREE.SkinnedMesh(g, paint({ color: '#ffc49c', kind })), bone = new THREE.Bone(); sm.add(bone); go(sm, 7); sm.updateMatrixWorld(true); sm.bind(new THREE.Skeleton([bone])); });
    R.scene.add(plant(PLANTS.map((kind, i) => ({ kind, at: [4.2, 0.2 + i * 1.2, 0], size: [0.9, 1, 0.9], color: '#7f9a3c', seed: i + 1 }))));
    R.cam.position.set(0.6, 3.4, 9); R.cam.lookAt(0.6, 3.4, 0); R.setLens(48, 0); for (let i = 0; i < 4; i++) R.render(0.016, null);
    window.kinds = KINDS.length + ' kinds, ' + n + ' surfaces, ' + R.r.info.programs.length + ' programs, gl error ' + gl.getError() + ', shader errors: ' + bad.length + (bad.length ? ' ' + JSON.stringify([...new Set(bad)]) : ''); })()`);
  log(await page.eval('window.kinds'));
  await shot('kinds');
};
