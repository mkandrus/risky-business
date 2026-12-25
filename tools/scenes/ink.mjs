// Does a colour asked for with R.ink() reach the screen as that colour? Draws the palette on a board in front of the camera and reads it back.
import { setup } from './throwfx-lib.mjs';
export default async ({ page, shot, log }) => {
  await setup(page);
  const worst = await page.eval(`(async () => {
    const { THREE } = await import('/js/render.js'), { P } = await import('/js/throwfx/ink.js'), R = game.R, all = Object.entries(P), G = new THREE.Group(), out = [];
    all.forEach(([, h], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.2, .2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { c: { value: R.ink(h) } },
      vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor=vec4(c,1.); }' }));
      m.renderOrder = 1e6; m.position.set((i % 5 - 2) * .22, ((i / 5 | 0) - 1) * -.22, 0); m.frustumCulled = false; G.add(m); });
    R.scene.add(G); R.cam.updateMatrixWorld(); G.position.set(0, 0, -1.6).applyMatrix4(R.cam.matrixWorld); G.quaternion.copy(R.cam.quaternion); G.updateMatrixWorld(true);
    R.render(0, game.focusBall);
    const gl = R.r.getContext(), px = new Uint8Array(4), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, v = new THREE.Vector3();
    all.forEach(([n, h], i) => { R.project(G.children[i].getWorldPosition(v), v); gl.readPixels(v.x * W | 0, (1 - v.y) * H | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const to = [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)); out.push([n, to.join(), [...px].slice(0, 3).join(), Math.max(...to.map((t, k) => Math.abs(t - px[k])))]); });
    return out; })()`);
  await shot('ink');
  for (const q of worst) log(q.join('  '));
  log('ERRORS ' + page.errors.length);
};
