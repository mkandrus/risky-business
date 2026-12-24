// People on a plain floor: turnarounds, faces, hands, and the poses that break bad skinning.
//   node tools/look.mjs tools/scenes/body.mjs --size 1600x1000 [--out previews/look]
//   PICK=turn,faces,hands,poses,wardrobe,combos  only some sheets        LOOKS=juno,teo  only some people
import { POSES } from '../body/poses.js';
const pick = (process.env.PICK || 'turn,cast,faces,hands,poses,wardrobe,combos').split(','),
  who = (process.env.LOOKS || 'you,juno,teo,guard').split(',');
export default async ({ page, shot, log }) => {
  await page.eval(`(async () => {
    const THREE = await import('three'), B = await import('/js/body/body.js'), W = await import('/js/body/wardrobe.js'), { MOODS } = await import('/js/body/face.js'), REST = (await import('/js/anim/skeleton.js')).BONES[1].at;
    const t0 = performance.now(); await B.bodyReady; const loaded = performance.now() - t0;
    const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;background:#a9b7a2'; document.body.append(c);
    const R = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true });
    R.setPixelRatio(1); R.setSize(innerWidth, innerHeight, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.autoClear = false;
    const S = new THREE.Scene(); S.background = new THREE.Color('#b9c4a4');
    const sun = new THREE.DirectionalLight('#ffe2b8', 2.6); sun.position.set(2.4, 4.2, 3.2); sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 2.2, bottom: -1, near: .5, far: 10 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .012; sun.shadow.bias = -.0004;
    S.add(sun, new THREE.HemisphereLight('#cfd8ff', '#c79a86', 1.5));
    const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshLambertMaterial({ color: '#a8b48f' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
    const cam = new THREE.PerspectiveCamera(16, 1, .1, 50), P = ${JSON.stringify(POSES)};
    const pose = (b, name) => { const p = P[name] || {}; for (const o of b.bones.list) { o.quaternion.set(...(p[o.name] || [0, 0, 0, 1])); } b.bones.by.hips.position.set(...REST.map((v, k) => v + (p.at?.[k] || 0))); };
    window.stage = { THREE, B, W, MOODS, R, S, cam, pose, loaded, info: [],
      people: {}, body(l) { const k = JSON.stringify(l); return this.people[k] ||= B.makeBody(l); },
      clear() { R.setScissorTest(false); R.clear(); R.setScissorTest(true); },
      cell(n, cols, rows, b, o) { const w = innerWidth / cols, h = innerHeight / rows, x = (n % cols) * w, y = innerHeight - h * (((n / cols) | 0) + 1);
        R.setViewport(x, y, w, h); R.setScissor(x, y, w, h); R.clearDepth(); pose(b, o.pose || 'stand'); b.root.rotation.y = -(o.yaw || 0); S.add(b.root);
        const at = o.at || [0, .87, 0], d = o.dist || 7, a = o.pitch ?? .06; cam.fov = o.fov || 15.6; cam.aspect = w / h; cam.position.set(at[0], at[1] + Math.sin(a) * d, at[2] + Math.cos(a) * d); cam.lookAt(...at); cam.updateProjectionMatrix();
        S.updateMatrixWorld(true); if (o.follow) { const v = b.bones.by[o.follow].getWorldPosition(new THREE.Vector3()); v.y += o.up || 0; cam.position.sub(new THREE.Vector3(...at)).add(v); cam.lookAt(v); }
        R.render(S, cam); this.info = [R.info.render.calls, R.info.render.triangles]; S.remove(b.root); } };
  })()`);
  log('pieces loaded in ' + Math.round(await page.eval('stage.loaded')) + ' ms');
  const L = JSON.stringify(who);
  if (pick.includes('turn'))
    for (let i = 0; i < who.length; i += 2) {
      await page.eval(
        `stage.clear(); ${L}.slice(${i}, ${i + 2}).forEach((n, j) => [0, .75, 1.57, Math.PI + .3].forEach((yaw, k) => stage.cell(j * 4 + k, 4, 2, stage.body(stage.W.LOOKS[n]), { yaw })))`,
      );
      await shot('body-turn-' + who.slice(i, i + 2).join('-'));
    }
  if (pick.includes('swagger'))
    for (const n of who) {
      await page.eval(
        `{ stage.clear(); const b = stage.body(stage.W.LOOKS.${n}); [0, -.6, -1.5, Math.PI].forEach((yaw, k) => stage.cell(k, 4, 1, b, { pose: 'swagger', yaw, fov: 15.6 })); }`,
      );
      await shot('body-swagger-' + n);
    }
  if (pick.includes('cast')) {
    await page.eval(
      `stage.clear(); ${L}.forEach((n, k) => stage.cell(k, ${who.length}, 1, stage.body(stage.W.LOOKS[n]), { yaw: [-.35, .3, -.2, .35][k % 4], fov: 15.4 }))`,
    );
    await shot('body-cast');
  }
  if (pick.includes('faces'))
    for (const n of who) {
      await page.eval(`{ stage.clear(); const b = stage.body(stage.W.LOOKS.${n}), f = b.face, V = { follow: 'head', up: .08, fov: 5.6, dist: 3, pitch: .03 };
        const L = [[0,'neutral'],[.7,'neutral'],[1.45,'neutral'], ...Object.keys(stage.MOODS).filter((k) => k !== 'neutral').map((k, i) => [i % 2 ? .4 : -.3, k])];
        L.slice(0, 12).forEach(([yaw, k], i) => { f.set(k); f.look(k === 'smug' ? .7 : 0, 0); stage.cell(i, 4, 3, b, { ...V, yaw }); }); f.set('neutral'); f.look(0, 0); }`);
      await shot('body-face-' + n);
    }
  if (pick.includes('hands')) {
    await page.eval(
      `{ stage.clear(); const b = stage.body(stage.W.LOOKS[${L}[0]]); [['open',0],['open',1.4],['open',-1.3],['hold',.2],['hold',-1.2],['fist',1.3],['fist',-1],['point',1.2]].forEach(([k, yaw], i) => stage.cell(i, 4, 2, b, { pose: 'hand_' + k, yaw, follow: 'handL', up: -.05, fov: 5, dist: 3, pitch: .15 })); }`,
    );
    await shot('body-hands');
  }
  if (pick.includes('poses'))
    for (const n of who) {
      await page.eval(
        `{ stage.clear(); const b = stage.body(stage.W.LOOKS.${n}); ['overhead','windup','release','crouch','stride','sit'].forEach((k, i) => [.5, 2.3].forEach((yaw, j) => stage.cell(i * 2 + j, 4, 3, b, { pose: k, yaw, at: [0, .95, 0], fov: 18, pitch: .08 }))); }`,
      );
      await shot('body-pose-' + n);
    }
  if (pick.includes('wardrobe'))
    for (const slot of ['hair', 'top', 'bottom', 'shoes', 'hat', 'extra']) {
      const n = await page.eval(`stage.W.WARDROBE.${slot}.length`);
      await page.eval(`{ stage.clear(); const near = { hair: { at: [0, 1.5, 0], fov: 5 }, hat: { at: [0, 1.52, 0], fov: 5 }, top: { at: [0, 1.2, 0], fov: 8.6 }, shoes: { at: [0, .16, .04], fov: 4.4, pitch: .3 }, bottom: { at: [0, .55, 0], fov: 10.5 } }['${slot}'] || {};
        const base = stage.W.LOOKS.you; stage.W.WARDROBE.${slot}.forEach((it, i) => { const l = { ...base, extra: [], [ '${slot}' ]: '${slot}' === 'hair' ? { style: it.id, color: ['#4a2c36','#2f2748','#3a2030','#8a4a2a','#d9b27a','#c9713a','#6a5a5e','#432a36'][i] } : '${slot}' === 'extra' ? [{ id: it.id }] : { id: it.id } };
          if ('${slot}' === 'top') l.bottom = { id: 'track' }; if ('${slot}' === 'shoes') l.bottom = { id: 'shorts' };
          const b = stage.body(l); stage.cell(i * 2, ${Math.ceil(n / 2) * 2}, 2, b, { ...near, yaw: .45 }); stage.cell(i * 2 + 1, ${Math.ceil(n / 2) * 2}, 2, b, { ...near, yaw: 2.6 }); }); }`);
      await shot('body-all-' + slot);
    }
  if (pick.includes('combos'))
    for (let s = 0; s < 2; s++) {
      await page.eval(`{ stage.clear(); let q = ${s * 77 + 5}; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647), one = (a) => a[Math.floor(r() * a.length)], W = stage.W.WARDROBE;
        for (let i = 0; i < 20; i++) { for (let k = 0; k < 3; k++) r(); const tint = (it) => ({ id: it.id, colors: r() < .5 ? { main: one(W.colors) } : undefined });
          const l = { skin: one(W.skin), build: r() * 1.6 - .8, height: r() * 2 - 1, face: { eyes: one(W.face.eyes), brows: one(W.face.brows), nose: one(W.face.nose), mouth: one(W.face.mouth), iris: one(W.face.iris), jaw: r() * 2 - 1, freckles: r() < .3 }, hair: { style: one(W.hair).id, color: one(W.hairColors) }, top: tint(one(W.top)), bottom: tint(one(W.bottom)), shoes: tint(one(W.shoes)), hat: r() < .45 ? tint(one(W.hat)) : null, extra: W.extra.slice(0, 6).filter(() => r() < .25).map(tint) };
          stage.cell(i, 10, 2, stage.body(l), { yaw: r() * 1.6 - .8, fov: 16 }); } }`);
      await shot('body-combo-' + s);
    }
  log(
    'draw calls and triangles of the last cell, shadows and floor included: ' +
      (await page.eval('stage.info.join(" / ")')),
  );
  log(
    JSON.stringify(
      await page.eval(
        `(() => { const out = {}; for (const n of ${L}) { const b = stage.body(stage.W.LOOKS[n]), t = performance.now(); b.set({ ...stage.W.LOOKS[n], build: .01 }); out[n] = { ms: +(performance.now() - t).toFixed(1), meshes: b.root.children.filter((m) => m.isMesh && m.visible).length, triangles: Math.round(b.root.children.reduce((s, m) => s + (m.isMesh ? (m.geometry.index?.count || 0) / 3 : 0), 0)) }; } return out; })()`,
      ),
    ),
  );
};
