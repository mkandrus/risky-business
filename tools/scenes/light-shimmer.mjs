// Does the picture crawl when you move? The camera pans at 10 degrees a second, then walks at 1.4 m/s, two seconds each, at 60 frames a
// second and full size. Every frame is laid over the one before it (each pixel is followed through the world), and what is left is change
// that movement does not explain: edges that jump, dashes, specks that come and go.
//   shimmer: how far a pixel falls outside everything in the 3 by 3 pixels it came from, averaged, in thousandths of the full range
//   pops: pixels in 10,000 where that is more than an eighth of the range
// The game itself stands still meanwhile: its loop would put the camera back behind the player.
// Works on any version of the renderer, so old and new can be compared: copy this file into the other version and run it there.
const N = +(process.env.N || 120);
export default async ({ page, log, shot }) => {
  await page.play();
  await page.eval(`(async () => {
    const THREE = await import('three'), R = game.R, f = (R.real ||= R.render.bind(R)), r = R.r; R.render = () => {}; game.frame = () => {}; R.scale = 1; R.size(); R.setLens(60, 0);
    document.querySelector('#ui').style.display = 'none';
    const tick = (dt) => { R.adapt = 0; R.scale = 1; f(dt, null); };
    tick(0); tick(0);
    const W = R.W, H = R.H, tex = () => { const t = new THREE.FramebufferTexture(W, H); t.minFilter = t.magFilter = THREE.NearestFilter; return t; };
    let A = tex(), B = tex();
    const dt_ = () => new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    let dA = dt_(), dB = dt_(); const out = new THREE.WebGLRenderTarget(W, H);
    const deep = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float z; void main(){ vec4 p = vec4(position,1.);\\n#ifdef USE_INSTANCING\\np = instanceMatrix*p;\\n#endif\\n p = modelViewMatrix*p; z=-p.z; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying float z; void main(){ gl_FragColor=vec4(z,0.,0.,1.); }' });
    const cmp = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: {}, b: {}, da: {}, db: {}, inv: { value: new THREE.Matrix4() }, wld: { value: new THREE.Matrix4() }, vp: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2(1 / W, 1 / H) } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: \`varying vec2 v; uniform sampler2D a,b,da,db; uniform mat4 inv,wld,vp; uniform vec2 px;
      void main(){ float z=texture2D(db,v).r; if(z<=0.) z=900.; vec4 q=inv*vec4(v*2.-1.,.5,1.); vec3 e=q.xyz/q.w; e*=z/-e.z; vec4 p=vp*(wld*vec4(e,1.)); vec2 u=p.xy/p.w*.5+.5; gl_FragColor=vec4(0.,0.,0.,1.);
        if(min(u.x,u.y)<.01||max(u.x,u.y)>.99) return; bool seen=false; vec3 lo=vec3(9.),hi=vec3(-9.),lb=vec3(9.),hb=vec3(-9.);
        for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ vec2 o=vec2(float(i),float(j))*px; vec3 c=texture2D(a,u+o).rgb; lo=min(lo,c); hi=max(hi,c); vec3 k=texture2D(b,v+o).rgb; lb=min(lb,k); hb=max(hb,k); float zz=texture2D(da,u+o).r; if(zz<=0.) zz=900.; if(abs(zz-p.w)<.03*p.w+.05) seen=true; }
        if(!seen) return; vec3 n=texture2D(b,v).rgb, w=texture2D(a,u).rgb, x=max(max(n-hi,lo-n),0.), y=max(max(w-hb,lb-w),0.); x=max(x,y);
        gl_FragColor=vec4(max(x.r,max(x.g,x.b)), 0., 1., 1.); }\` });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), cmp), sc = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; sc.add(quad);
    const buf = new Uint8Array(W * H * 4), vp = new THREE.Matrix4(), look = () => vp.multiplyMatrices(R.cam.projectionMatrix, R.cam.matrixWorldInverse);
    const depth = (t) => { const s = R.scene, hid = []; s.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.visible && (o.isSkinnedMesh || o === R.dome?.mesh || o.isInstancedBufferGeometry || o.renderOrder < -1 || o.material?.isShaderMaterial)) { o.visible = false; hid.push(o); } }); s.overrideMaterial = deep; const bg = s.background; s.background = null; r.shadowMap.needsUpdate = false; r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(); r.render(s, R.cam); s.overrideMaterial = null; s.background = bg; for (const o of hid) o.visible = true; };
    const grab = (dt, c, d) => { tick(dt); r.setRenderTarget(null); r.copyFramebufferToTexture(c); depth(d); };
    window.shim = async (at, to, mode, n) => {
      R.cam.position.set(...at); R.cam.lookAt(...to); for (let i = 0; i < 4; i++) tick(0); grab(1 / 60, A, dA); look(); let s = 0, pops = 0, m = 0;
      const was = new THREE.Vector3(), old = new THREE.Matrix4().copy(vp), sum = new Float32Array(W * H);
      for (let k = 0; k < n; k++) {
        if (mode === 'pan') R.cam.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), (-10 / 60) * (Math.PI / 180)); else R.cam.translateZ(-1.4 / 60);
        R.cam.updateMatrixWorld(); grab(1 / 60, B, dB); const u = cmp.uniforms; look(); u.a.value = A; u.b.value = B; u.da.value = dA.texture; u.db.value = dB.texture; u.inv.value.copy(R.cam.projectionMatrixInverse); u.wld.value.copy(R.cam.matrixWorld); u.vp.value.copy(old);
        r.setRenderTarget(out); r.render(sc, oc); r.readRenderTargetPixels(out, 0, 0, W, H, buf);
        for (let i = 0, j = 0; i < buf.length; i += 4, j++) if (buf[i + 2]) { const v = buf[i]; m++; s += v; sum[j] += v; if (v > 32) pops++; }
        old.copy(vp); [A, B] = [B, A]; [dA, dB] = [dB, dA]; if (k % 20 === 19) { was.copy(R.cam.position); await new Promise((q) => setTimeout(q, 40)); if (was.distanceTo(R.cam.position) > 1e-6) throw new Error('something else moved the camera: the number would be wrong'); }
      }
      r.setRenderTarget(null); return { shimmer: (s / m / 255) * 1000, pops: (pops / m) * 1e4, sum };
    };
    window.shimMap = (sum, n) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), d = x.createImageData(W, H); for (let j = 0; j < sum.length; j++) { const y = H - 1 - ((j / W) | 0), i = (y * W + (j % W)) * 4, v = Math.min(255, (sum[j] / n) * 14); d.data[i] = v; d.data[i + 1] = v * 0.7; d.data[i + 2] = 40; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99999'; c.id = 'shimmap'; document.querySelector('#shimmap')?.remove(); document.body.append(c); };
  })()`);
  const SPOTS = { square: [[0, 1.5, 6], [-1, 1.8, -8]], ground: [[5.5, 1.6, 3.5], [2, 0, -5]], street: [[6, 1.6, 2], [-8, 3, 6]] }; // prettier-ignore
  let all = 0,
    pops = 0,
    n = 0;
  for (const [name, [at, to]] of Object.entries(SPOTS))
    for (const mode of ['pan', 'walk']) {
      const r = JSON.parse(await page.eval(`(async () => { const q = await shim(${JSON.stringify(at)}, ${JSON.stringify(to)}, '${mode}', ${N}); ${process.env.MAPS ? `shimMap(q.sum, ${N});` : ''} return JSON.stringify({ shimmer: q.shimmer, pops: q.pops }); })()`)); // prettier-ignore
      log(`${name} ${mode}: shimmer ${r.shimmer.toFixed(2)}, pops ${r.pops.toFixed(1)}`);
      if (process.env.MAPS) await shot(`shimmer-${name}-${mode}`);
      all += r.shimmer;
      pops += r.pops;
      n++;
    }
  log(`ALL: shimmer ${(all / n).toFixed(2)}, pops ${(pops / n).toFixed(1)}`);
};
